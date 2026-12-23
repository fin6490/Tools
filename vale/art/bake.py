"""Turns a Blender scene built from lib/props into what the game loads:
   NAME.bin   gzip: u32 json length, json, then raw vertex/index buffers
   NAME_l.webp / NAME_p.webp / NAME_u.webp   light on the shell, on the props, on the units
Every surface's light is worked out by Cycles and stored; the game only adds
reflections. Coordinates: the game is Y up, so blender (x, y, z) = game (x, -z, y)."""
from lib import *
import numpy as np, json, gzip, struct, time, sys, os
from PIL import Image

K = 4.0            # texture value 1.0 means this much light
T0 = time.time()
def say(*a): print(f"[{time.time() - T0:5.1f}s]", *a, flush=True)

SHELL = []         # (corner, edge u, edge v, texture, room, metres per repeat)
SOLIDS = []; ROOM = [None]
def set_room(r): ROOM[0] = r
def tag_new(room, seen):
    for o in bpy.data.objects:
        if o.name not in seen: o["room"] = o.get("room", room); seen.add(o.name)
def solid(x0, z0, x1, z1): SOLIDS.append([round(v, 3) for v in (min(x0, x1), min(z0, z1), max(x0, x1), max(z0, z1))])

def spec_of(m):
    """what the game needs to know about a surface besides its light: F0 colour and roughness"""
    p = m.node_tree.nodes["Principled BSDF"]; c = m.get("base") or p.inputs["Base Color"].default_value; me = m.get("metal", p.inputs["Metallic"].default_value); r = m.get("rough", p.inputs["Roughness"].default_value)
    f = [min(1, .045 * (1 - me) + c[i] * me) for i in range(3)]; coat = p.inputs["Coat Weight"].default_value
    if coat > .3: r = min(r, .16)
    return [int(255 * v ** .5) for v in f] + [int(255 * min(1, r))]
def kind_of(m):
    if m.get("bakeonly"): return None
    p = m.node_tree.nodes["Principled BSDF"]
    if p.inputs["Transmission Weight"].default_value > .5: return "glass"
    if p.inputs["Emission Strength"].default_value > 0 or p.inputs["Emission Strength"].is_linked: return "emit"
    return "lit"

def node_of(o):
    while o:
        if o.get("node"): return o
        o = o.parent
    return None

def is_unit(o):
    while o:
        if str(o.get("node", "")).startswith("unit"): return True
        o = o.parent
    return False

def gather():
    """evaluate every object; return per (node, room, kind) numpy soup"""
    dg = bpy.context.evaluated_depsgraph_get(); out = {}
    for o in list(bpy.context.scene.collection.all_objects):
        if o.type not in ("MESH", "CURVE") or o.get("skip") or o.get("occl"): continue   # "occl": only there to cast its shadow
        ev = o.evaluated_get(dg); me = ev.to_mesh()
        if not me or not len(me.polygons): continue
        me.calc_loop_triangles(); nt = len(me.loop_triangles); nl = len(me.loops)
        co = np.empty(len(me.vertices) * 3, "f4"); me.vertices.foreach_get("co", co); co = co.reshape(-1, 3)
        cn = np.empty(nl * 3, "f4"); me.corner_normals.foreach_get("vector", cn); cn = cn.reshape(-1, 3)
        tl = np.empty(nt * 3, "i4"); me.loop_triangles.foreach_get("loops", tl); tv = np.empty(nt * 3, "i4"); me.loop_triangles.foreach_get("vertices", tv); mi = np.empty(nt, "i4"); me.loop_triangles.foreach_get("material_index", mi)
        n = node_of(o); M = np.array(o.matrix_world if not n else n.matrix_world.inverted() @ o.matrix_world); W = np.array(o.matrix_world); N = np.linalg.inv(M[:3, :3]).T
        P = co[tv] @ M[:3, :3].T + M[:3, 3]; Q = cn[tl] @ N.T; Q /= np.linalg.norm(Q, axis=1, keepdims=True) + 1e-9; PW = co[tv] @ W[:3, :3].T + W[:3, 3]
        ca = me.color_attributes.get("c"); CO = None
        if ca and ca.domain == "POINT": CO = np.empty(len(me.vertices) * 4, "f4"); ca.data.foreach_get("color", CO); CO = CO.reshape(-1, 4)[tv]      # paint that's on the vertices goes along
        flip = np.linalg.det(M[:3, :3]) < 0; mats = [s.material for s in o.material_slots] or [None]
        for k, m in enumerate(mats):
            sel = np.repeat(mi == k, 3) if len(mats) > 1 else slice(None)
            if m is None: continue
            kd = kind_of(m)
            if kd is None or not len(P[sel]): continue
            key = (n.name if n else "", o.get("room") or "", kd); out.setdefault(key, []).append((P[sel], Q[sel], PW[sel], m, None if CO is None else CO[sel]))
        ev.to_mesh_clear()
    return out

def bake_mats(target):
    """the same surfaces, matte: mirrors and coats are the game's job"""
    for m in bpy.data.materials:
        if not m.node_tree or "Principled BSDF" not in m.node_tree.nodes: continue
        p = m.node_tree.nodes["Principled BSDF"]
        if "metal" not in m:
            m["metal"] = p.inputs["Metallic"].default_value; m["rough"] = p.inputs["Roughness"].default_value; m["base"] = list(p.inputs["Base Color"].default_value)
            if m["metal"] > .3:
                p.inputs["Metallic"].default_value = 0; f = 1 - .6 * m["metal"]
                for n in m.node_tree.nodes:
                    if n.type == "MIX" and n.data_type == "RGBA" and not n.inputs[6].is_linked: n.inputs[6].default_value = [v * f for v in n.inputs[6].default_value[:3]] + [1]
                p.inputs["Base Color"].default_value = [v * f for v in p.inputs["Base Color"].default_value[:3]] + [1]
            p.inputs["Specular IOR Level"].default_value = 0; m["coat"] = p.inputs["Coat Weight"].default_value; p.inputs["Coat Weight"].default_value = 0

def soup_object(name, parts):
    """one big mesh from many pieces (world space), keeping materials, welded for sane UVs"""
    P = np.concatenate([p[2] for p in parts]); mats = []; idx = []
    for p in parts:
        if p[3] not in mats: mats.append(p[3])
        idx.append(np.full(len(p[2]) // 3, mats.index(p[3]), "i4"))
    n = len(P); me = bpy.data.meshes.new(name); me.vertices.add(n); me.vertices.foreach_set("co", P.astype("f4").ravel()); me.loops.add(n); me.loops.foreach_set("vertex_index", np.arange(n, dtype="i4")); me.polygons.add(n // 3); me.polygons.foreach_set("loop_start", np.arange(0, n, 3, dtype="i4")); me.polygons.foreach_set("material_index", np.concatenate(idx))
    for m in mats: me.materials.append(m)
    if any(p[4] is not None for p in parts): me.color_attributes.new("c", "FLOAT_COLOR", "CORNER").data.foreach_set("color", np.concatenate([p[4] if p[4] is not None else np.ones((len(p[2]), 4), "f4") for p in parts]).ravel())
    me.update(); me.validate(); o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); return o

def activate(o):
    for x in bpy.context.selected_objects: x.select_set(False)
    o.select_set(True); bpy.context.view_layer.objects.active = o

def unwrap(o, margin):
    """surfaces whose material asks for it ("dens") are blown up while the map is made, so they get more of the picture"""
    me = o.data; mult = [float(m.get("dens", 1)) if m else 1. for m in me.materials]; big = any(k != 1 for k in mult)
    if big:
        co = np.empty(len(me.vertices) * 3, "f4"); me.vertices.foreach_get("co", co); mi = np.empty(len(me.polygons), "i4"); me.polygons.foreach_get("material_index", mi); k = np.repeat(np.array(mult, "f4")[mi], 3); me.vertices.foreach_set("co", (co.reshape(-1, 3) * k[:, None]).ravel()); me.update()
    activate(o); bpy.ops.object.mode_set(mode="EDIT"); bpy.ops.mesh.select_all(action="SELECT"); bpy.ops.mesh.remove_doubles(threshold=.00005)
    bpy.ops.uv.smart_project(angle_limit=radians(72), island_margin=margin, area_weight=.0, correct_aspect=True, scale_to_bounds=False, rotate_method="AXIS_ALIGNED"); bpy.ops.object.mode_set(mode="OBJECT")
    if big:
        me = o.data; vi = np.empty(len(me.loops), "i4"); me.loops.foreach_get("vertex_index", vi); mi = np.empty(len(me.polygons), "i4"); me.polygons.foreach_get("material_index", mi); k = np.ones(len(me.vertices), "f4"); k[vi] = np.repeat(np.array(mult, "f4")[mi], 3); co = np.empty(len(me.vertices) * 3, "f4"); me.vertices.foreach_get("co", co); me.vertices.foreach_set("co", (co.reshape(-1, 3) / k[:, None]).ravel()); me.update()
    n = len(o.data.loops); uv = np.empty(n * 2, "f4"); o.data.uv_layers.active.data.foreach_get("uv", uv); return uv.reshape(-1, 2)

def simple(on):
    """for the light pass surfaces are plain colours: dirt and bumps cost a lot and light barely notices"""
    for m in bpy.data.materials:
        if not m.node_tree or "Principled BSDF" not in m.node_tree.nodes or m.name.startswith("S_"): continue
        nt = m.node_tree; p = nt.nodes["Principled BSDF"]
        if on:
            for k in ("Base Color", "Roughness", "Normal"):
                for l in list(p.inputs[k].links): m[k + "_n"] = l.from_node.name; m[k + "_s"] = list(l.from_node.outputs).index(l.from_socket); nt.links.remove(l)
            if MIX[0]: q = p.inputs["Base Color"].default_value; m["bc"] = list(q); g = .3 * q[0] + .5 * q[1] + .2 * q[2]; p.inputs["Base Color"].default_value = (g, g, g, 1)
        else:
            if MIX[0] and m.get("bc"): p.inputs["Base Color"].default_value = m["bc"]
            for k in ("Base Color", "Roughness", "Normal"):
                if m.get(k + "_n"): nt.links.new(nt.nodes[m[k + "_n"]].outputs[m[k + "_s"]], p.inputs[k])
def bake(o, size, samples, colour, name):
    """returns HxWx3 linear radiance (colour=True) or light alone"""
    sc = bpy.context.scene; sc.render.engine = "CYCLES"; sc.cycles.use_denoising = False; sc.cycles.max_bounces = 4; sc.cycles.diffuse_bounces = 3; sc.cycles.glossy_bounces = 0; sc.cycles.transmission_bounces = 1; sc.cycles.caustics_reflective = False; sc.cycles.caustics_refractive = False; sc.cycles.sample_clamp_indirect = 6; sc.cycles.use_adaptive_sampling = False
    b = sc.render.bake; b.margin = 6; b.margin_type = "EXTEND"; b.use_clear = True; res = []
    for step in (("light", samples), ("colour", 6)) if colour else (("light", samples),):
        img = bpy.data.images.new(name + step[0], size, size, float_buffer=True, alpha=False); img.colorspace_settings.name = "Non-Color"
        for m in o.data.materials:
            nt = m.node_tree; n = nt.nodes.get("BAKE") or nt.nodes.new("ShaderNodeTexImage"); n.name = "BAKE"; n.image = img; nt.nodes.active = n
            for q in nt.nodes: q.select = q == n
        activate(o); sc.cycles.samples = step[1]; simple(step[0] == "light")
        bpy.ops.object.bake(type="DIFFUSE", pass_filter={"DIRECT", "INDIRECT"} if step[0] == "light" else {"COLOR"})
        a = np.empty(size * size * 4, "f4"); img.pixels.foreach_get(a); a = a.reshape(size, size, 4)[..., :3].copy(); bpy.data.images.remove(img)
        simple(False)
        if step[0] == "light": a = denoise(a)
        res.append(a); say(name, step[0], "baked", size, "spp", step[1])
    if MIX[0] and colour: return res
    return res[0] * res[1] if colour else res[0]

def denoise(a):
    import pyoidn as oi
    a = np.ascontiguousarray(a.astype("f4"))
    try:
        d = oi.Device(); d.commit(); f = oi.Filter(d, "RTLightmap"); out = np.zeros_like(a); f.set_image("color", a, oi.OIDN_FORMAT_FLOAT3, a.shape[1], a.shape[0]); f.set_image("output", out, oi.OIDN_FORMAT_FLOAT3, a.shape[1], a.shape[0]); f.commit(); f.execute(); return out
    except Exception as e: say("DENOISE FAILED", repr(e)); return a

def save(a, path, q=86):
    a = np.clip(a / K, 0, 1); s = np.where(a <= .0031308, a * 12.92, 1.055 * np.power(np.maximum(a, 1e-9), 1 / 2.4) - .055)
    s = np.clip(s * 255 + np.random.default_rng(1).random(s.shape), 0, 255).astype("u1")[::-1]; Image.fromarray(s).save(path, quality=q, method=5); say(path.split("/")[-1], os.path.getsize(path) // 1024, "KB")

# ---- the shell: flat quads with a tiling texture and a place in the light map ----
def quad(corner, eu, ev, tex, room, rep=2.0, dens=1.0): SHELL.append((Vector(corner), Vector(eu), Vector(ev), tex, room, rep, dens))

def pack_rects(sizes, W, pad):
    """shelf packing; returns positions or None"""
    order = sorted(range(len(sizes)), key=lambda i: -sizes[i][1]); x = y = h = 0; pos = [None] * len(sizes)
    for i in order:
        w, q = sizes[i][0] + pad * 2, sizes[i][1] + pad * 2
        if w > W: return None
        if x + w > W: x = 0; y += h; h = 0
        if y + q > W: return None
        pos[i] = (x + pad, y + pad); x += w; h = max(h, q)
    return pos

def shell_object(size):
    qs = []   # long walls are cut so they pack
    for c, eu, ev, t, room, rep, dens in SHELL:
        n = max(1, math.ceil(eu.length / 8)); 
        for i in range(n): qs.append((c + eu * (i / n), eu / n, ev, t, room, rep, dens, eu.length * i / n))
    lo, hi = 5, 200
    for _ in range(18):
        mid = (lo + hi) / 2; s = [(max(4, round(q[1].length * mid * q[6])), max(4, round(q[2].length * mid * q[6]))) for q in qs]; p = pack_rects(s, size, 3)
        if p: lo = mid; best = (s, p)
        else: hi = mid
    s, p = best; say("shell", len(qs), "quads at", round(lo, 1), "px/m"); V = []; F = []; UV = []; U0 = []; mats = []; mi = []
    for q, (w, h), (x, y) in zip(qs, s, p):
        c, eu, ev, t, room, rep, dens, off = q; b = len(V); V += [c, c + eu, c + eu + ev, c + ev]; F.append((b, b + 1, b + 2, b + 3)); e = .5
        UV += [((x + e) / size, (y + e) / size), ((x + w - e) / size, (y + e) / size), ((x + w - e) / size, (y + h - e) / size), ((x + e) / size, (y + h - e) / size)]
        a, bb = off / rep, (off + eu.length) / rep; vv = ev.length / rep; U0 += [(a, 0), (bb, 0), (bb, vv), (a, vv)]
        m = shell_mat(t); 
        if m not in mats: mats.append(m)
        mi.append(mats.index(m))
    o = mesh("SHELL", [tuple(v) for v in V], F); o.data.uv_layers.new(name="lm"); o.data.uv_layers["lm"].data.foreach_set("uv", np.array(UV, "f4").ravel()); o.data.uv_layers.new(name="t"); o.data.uv_layers["t"].data.foreach_set("uv", np.array(U0, "f4").ravel())
    for m in mats: o.data.materials.append(m)
    o.data.polygons.foreach_set("material_index", np.array(mi, "i4")); o.data.uv_layers.active = o.data.uv_layers["lm"]; o["skip"] = 1; return o, qs, UV, U0

TEX = [None]; MIX = [False]   # MIX: three lights kept apart in red, green and blue, for the game to colour
def shell_mat(t):
    n = "S_" + t
    if n in bpy.data.materials: return bpy.data.materials[n]
    m = mat(n, (.5, .5, .5), .4); nt = m.node_tree; im = nt.nodes.new("ShaderNodeTexImage"); im.image = bpy.data.images.load(os.path.abspath(f"{TEX[0]}/{t}_c.webp")); uv = nt.nodes.new("ShaderNodeUVMap"); uv.uv_map = "t"; nt.links.new(uv.outputs[0], im.inputs[0]); nt.links.new(im.outputs[0], nt.nodes["Principled BSDF"].inputs["Base Color"]); return m

# ---- writing ----
G3 = lambda a: np.stack([a[:, 0], a[:, 2], -a[:, 1]], 1)   # blender to game axes
class Pack:
    def __init__(s): s.b = bytearray(); s.meshes = []; s.nodes = []; s.names = {}
    def put(s, a):
        while len(s.b) % 4: s.b.append(0)
        o = len(s.b); s.b += a.tobytes(); return o
    def add(s, node, room, kind, P, Q, uv=None, uv0=None, spec=None, tex=None):
        P = G3(P); Q = G3(Q); lo, hi = P.min(0), P.max(0); c = (lo + hi) / 2; r = float((hi - lo).max() / 2) or 1e-3
        pq = np.round((P - c) / r * 32767).astype("i2"); nq = np.round(Q * 127).astype("i1"); cols = [pq, np.zeros((len(P), 1), "i2"), nq, np.zeros((len(P), 1), "i1")]
        if uv is not None: cols.append(np.round(np.clip(uv, 0, 1) * 65535).astype("u2"))
        if spec is not None: cols.append(spec.astype("u1"))
        if uv0 is not None: cols.append(uv0.astype("f4"))
        raw = np.concatenate([x.reshape(len(P), -1).view("u1") if x.flags.c_contiguous else np.ascontiguousarray(x).view("u1").reshape(len(P), -1) for x in cols], 1)
        _, first, inv = np.unique(raw.view(np.dtype((np.void, raw.shape[1]))).ravel(), return_index=True, return_inverse=True); inv = inv.ravel()
        order = np.argsort(first); rank = np.empty_like(order); rank[order] = np.arange(len(order)); idx = rank[inv]; first = first[order]
        t = idx.reshape(-1, 3); t = t[(t[:, 0] != t[:, 1]) & (t[:, 1] != t[:, 2]) & (t[:, 0] != t[:, 2])]; nv = len(first)
        d = dict(n=s.names.get(node, -1), room=room, k=kind, c=[round(float(v), 5) for v in c], r=round(r, 6), nv=nv, ni=int(t.size), p=s.put(np.concatenate([pq[first], np.zeros((nv, 1), "i2")], 1)), q=s.put(np.concatenate([nq[first], np.zeros((nv, 1), "i1")], 1)), i=s.put(t.astype("u2" if nv < 65536 else "u4")))
        if uv is not None: d["u"] = s.put(np.round(np.clip(uv[first], 0, 1) * 65535).astype("u2"))
        if spec is not None: d["s"] = s.put(spec[first].astype("u1"))
        if uv0 is not None: d["u0"] = s.put(uv0[first].astype("f4"))
        if tex: d["tex"] = tex
        s.meshes.append(d)
    def node(s, o):
        if o.name in s.names: return s.names[o.name]
        pn = node_of(o.parent) if o.parent else None; pi = s.node(pn) if pn else -1
        M = (pn.matrix_world.inverted() if pn else Matrix()) @ o.matrix_world; l, q, sc = M.decompose()
        s.names[o.name] = len(s.nodes); s.nodes.append(dict(n=o["node"], p=pi, t=[round(l.x, 5), round(l.z, 5), round(-l.y, 5)], q=[round(q.x, 6), round(q.z, 6), round(-q.y, 6), round(q.w, 6)], s=[round(sc.x, 5), round(sc.z, 5), round(sc.y, 5)])); return s.names[o.name]
    def write(s, path, **extra):
        j = json.dumps(dict(nodes=s.nodes, meshes=s.meshes, **extra), separators=(",", ":")).encode(); j += b" " * (-len(j) % 4); d = gzip.compress(struct.pack("<I", len(j)) + j + bytes(s.b), 9, mtime=0); open(path, "wb").write(d); say(os.path.basename(path), len(d) // 1024, "KB", sum(m["ni"] for m in s.meshes) // 3, "tris", len(s.meshes), "meshes")

def corners(o, uv):
    me = o.data; me.calc_loop_triangles(); n = len(me.loop_triangles); tl = np.empty(n * 3, "i4"); me.loop_triangles.foreach_get("loops", tl); return uv[tl]

def export(name, outdir, shell=2048, props=2048, units=2048, spp=48, extra=None):
    bpy.context.view_layer.update(); parts = gather(); pk = Pack(); say("gathered", len(parts))
    for o in bpy.data.objects:
        if o.get("node") and not o.get("occl"): pk.node(o)
    U = lambda k: k[0] and is_unit(bpy.data.objects[k[0]]); lit_p = [(k, v) for k, v in parts.items() if k[2] == "lit" and not U(k)]; lit_u = [(k, v) for k, v in parts.items() if k[2] == "lit" and U(k)]
    bake_mats(None)
    for o in bpy.data.objects:   # glass doesn't stop the baked light
        if o.type in ("MESH", "CURVE") and o.material_slots and o.material_slots[0].material and kind_of(o.material_slots[0].material) == "glass": o.hide_render = True
    # originals go; the welded copies stand in for them, so nothing shadows itself twice
    todo = []
    for tag, lst, size in (("p", lit_p, props), ("u", lit_u, units)):
        if not lst: continue
        o = soup_object("BAKE_" + tag, [x for _, v in lst for x in v]); ntri = len(o.data.polygons); uv = unwrap(o, 1.6 / size); say(tag, ntri, "tris unwrapped"); todo.append((tag, lst, size, o, uv, ntri))
    for o in list(bpy.data.objects):
        if o.type in ("MESH", "CURVE") and o.material_slots and not o.name.startswith("BAKE_") and not o.get("occl") and all(s.material and kind_of(s.material) == "lit" for s in o.material_slots): o.hide_render = True
    sh = shell_object(shell) if SHELL else None
    for tag, lst, size, o, uv, ntri in todo:
        a = bake(o, size, spp, True, tag)
        if MIX[0]: save(a[0], f"{outdir}/{name}_{tag}l.webp", 88); save(a[1] * K, f"{outdir}/{name}_{tag}.webp", 88)
        else: save(a, f"{outdir}/{name}_{tag}.webp")
        # after welding, triangles that collapsed are gone: match by order
        me = o.data; keep = len(me.polygons); cu = corners(o, uv); me.calc_loop_triangles(); tv = np.empty(len(me.loop_triangles) * 3, "i4"); me.loop_triangles.foreach_get("vertices", tv); co = np.empty(len(me.vertices) * 3, "f4"); me.vertices.foreach_get("co", co); PW = co.reshape(-1, 3)[tv]
        allp = np.concatenate([x[2] for _, v in lst for x in v]); 
        if keep != ntri:
            # drop the collapsed ones from the source by walking both lists
            rc = PW.reshape(-1, 3, 3).mean(1).tolist(); sc_ = allp.reshape(-1, 3, 3).mean(1).tolist(); m = np.zeros(len(sc_), bool); j = 0
            for i, c in enumerate(sc_):
                if j < len(rc) and abs(c[0] - rc[j][0]) < 3e-4 and abs(c[1] - rc[j][1]) < 3e-4 and abs(c[2] - rc[j][2]) < 3e-4: m[i] = True; j += 1
            ref = rc
            say(tag, "collapsed", ntri - keep, "matched", j, "of", len(ref)); assert j == len(ref)
        else: m = np.ones(ntri, bool)
        m3 = np.repeat(m, 3); at = 0; got = 0
        for (node, room, kind), v in lst:
            P = np.concatenate([x[0] for x in v]); Q = np.concatenate([x[1] for x in v]); S = np.concatenate([np.tile(np.array(spec_of(x[3]), "u1"), (len(x[0]), 1)) for x in v]); q = m3[at:at + len(P)]; at += len(P); c = int(q.sum())
            pk.add(node, room, tag, P[q], Q[q], uv=cu[got:got + c], spec=S[q]); got += c
    if sh:
        o, qs, UV, U0 = sh; a = bake(o, shell, spp, False, "l"); save(a, f"{outdir}/{name}_l.webp", 88); groups = {}
        for i, q in enumerate(qs): groups.setdefault((q[4], q[3]), []).append(i)
        for (room, tex), ids in groups.items():
            P = []; Q = []; A = []; B = []
            for i in ids:
                c, eu, ev = qs[i][:3]; n = eu.cross(ev).normalized(); vs = [c, c + eu, c + eu + ev, c + ev]
                for k in (0, 1, 2, 0, 2, 3): P.append(vs[k]); Q.append(n); A.append(UV[i * 4 + k]); B.append(U0[i * 4 + k])
            pk.add("", room, "shell", np.array(P, "f4"), np.array(Q, "f4"), uv=np.array(A), uv0=np.array(B), tex=tex)
    for (node, room, kind), v in parts.items():
        if kind == "lit": continue
        P = np.concatenate([x[0] for x in v]); Q = np.concatenate([x[1] for x in v]); S = []
        for x in v:
            p = x[3].node_tree.nodes["Principled BSDF"]
            if kind == "emit":
                c = list(p.inputs["Emission Color"].default_value)[:3]; k = x[3].get("glow", p.inputs["Emission Strength"].default_value); q = [int(255 * min(1, max(0, v_)) ** .5) for v_ in c] + [int(min(255, k * 16))]
            else: c = p.inputs["Base Color"].default_value; q = [int(255 * c[i] ** .5) for i in range(3)] + [int(255 * p.inputs["Alpha"].default_value)]
            S.append(np.tile(np.array(q, "u1"), (len(x[0]), 1)))
        pk.add(node, room, kind, P, Q, spec=np.concatenate(S))
    pk.write(f"{outdir}/{name}.bin", solids=SOLIDS, **(extra or {})); say("done")
