"""The Meridian's kit: surfaces and a slanted view from above, for the town and its rooms.
A map tile is one unit across. The camera looks down at 50 degrees, and the ground is stretched
north-south to make up for it, so a tile still comes out square and the game's grid fits exactly."""
import sys, os, json, math, random
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, "../../vale/art"))
import bpy, bmesh
from lib import *
T = radians(50); SY = 1 / cos(T); UP = sin(T)          # UP: how much of a tile one unit of height covers on the screen
W = lambda x, y, z=0: (x, -y * SY, z)                   # map tile (y down) to world
def hexc(h):
    h = h if len(h) > 4 else "#" + "".join(q * 2 for q in h[1:])                 # "#abc" too
    return tuple((int(h[i:i + 2], 16) / 255) ** 2.2 for i in (1, 3, 5))
def hsh(x, y, s=0):                                     # the game's own hash, so what's scattered lands where it did
    i32 = lambda n: (n & 0xffffffff) - (1 << 32) * ((n >> 31) & 1)
    n = i32(int(x) * 374761393 + int(y) * 668265263 + int(s) * 2147483647); n = i32((n ^ ((n & 0xffffffff) >> 13 if n >= 0 else n >> 13)) * 1274126177)
    return ((n ^ (n >> 16)) & 0xffffffff) / 4294967296

# ---- surfaces: laid by world position, so bricks line up from wall to wall ----
def _coords(nt, scale):
    N, K = nt.nodes, nt.links
    g = N.new("ShaderNodeNewGeometry"); s = N.new("ShaderNodeSeparateXYZ"); K.new(g.outputs["Position"], s.inputs[0]); n = N.new("ShaderNodeSeparateXYZ"); K.new(g.outputs["True Normal"], n.inputs[0])
    def over(sock, v): a = N.new("ShaderNodeMath"); a.operation = "ABSOLUTE"; K.new(sock, a.inputs[0]); b = N.new("ShaderNodeMath"); b.operation = "GREATER_THAN"; b.inputs[1].default_value = v; K.new(a.outputs[0], b.inputs[0]); return b.outputs[0]
    def pick(f, a, b): m = N.new("ShaderNodeMix"); m.data_type = "FLOAT"; K.new(f, m.inputs[0]); K.new(a, m.inputs[2]); K.new(b, m.inputs[3]); return m.outputs[0]
    fx, fz = over(n.outputs[0], .7), over(n.outputs[2], .55)
    u = pick(fx, s.outputs[0], s.outputs[1]); v = pick(fz, s.outputs[2], s.outputs[1])
    c = N.new("ShaderNodeCombineXYZ"); K.new(u, c.inputs[0]); K.new(v, c.inputs[1])
    m = N.new("ShaderNodeMapping"); m.inputs["Scale"].default_value = (scale, scale, 1); K.new(c.outputs[0], m.inputs[0]); return m.outputs[0], g
def surf(name, kind, a, b=None, rough=.8, scale=1, bump=.6, wear=.5, metal=0, night=None):
    """kind: brick, clap (boards lying down), plank (boards), tiles, stucco, stone, seam (metal roof), shingle, plain"""
    m = bpy.data.materials.get(name)
    if m: return m
    a = hexc(a) if isinstance(a, str) else a; b = (hexc(b) if isinstance(b, str) else b) or tuple(c * .55 for c in a)
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; N, K = nt.nodes, nt.links; p = N["Principled BSDF"]; p.inputs["Roughness"].default_value = rough; p.inputs["Metallic"].default_value = metal
    uv, g = _coords(nt, scale); h = None
    if kind in ("brick", "stone", "shingle", "tiles", "clap", "plank", "seam"):
        t = N.new("ShaderNodeTexBrick"); K.new(uv, t.inputs["Vector"])
        o, f, bw, rh, ms = {"brick": (.5, 2, .34, .125, .012), "stone": (.5, 2, .9, .42, .014), "shingle": (.5, 2, .26, .2, .012), "tiles": (0, 2, .5, .5, .012), "clap": (.37, 3, 5.0, .2, .014), "plank": (0, 2, .3, 60, .012), "seam": (0, 2, .5, 60, .03)}[kind]
        t.offset = o; t.offset_frequency = f; t.inputs["Scale"].default_value = 1; t.inputs["Brick Width"].default_value = bw; t.inputs["Row Height"].default_value = rh; t.inputs["Mortar Size"].default_value = ms; t.inputs["Mortar Smooth"].default_value = .25; t.inputs["Bias"].default_value = 0
        t.inputs["Color1"].default_value = (*a, 1); t.inputs["Color2"].default_value = (*(b if kind in ("tiles",) else tuple(x * .72 + y * .1 for x, y in zip(a, b))), 1); t.inputs["Mortar"].default_value = (*(tuple(min(1, x * .5 + .16) for x in a) if kind in ("brick", "stone") else tuple(x * .22 for x in a)), 1)
        col = t.outputs["Color"]; h = t.outputs["Fac"]
    else: r = N.new("ShaderNodeRGB"); r.outputs[0].default_value = (*a, 1); col = r.outputs[0]
    # weather: big soft patches, and streaks
    no = N.new("ShaderNodeTexNoise"); no.inputs["Scale"].default_value = .9; no.inputs["Detail"].default_value = 8; no.inputs["Roughness"].default_value = .7; K.new(g.outputs["Position"], no.inputs["Vector"])
    mr = N.new("ShaderNodeMapRange"); mr.inputs[1].default_value = .38; mr.inputs[2].default_value = .72; mr.inputs[3].default_value = 0; mr.inputs[4].default_value = wear; K.new(no.outputs[0], mr.inputs[0])
    mx = N.new("ShaderNodeMix"); mx.data_type = "RGBA"; K.new(mr.outputs[0], mx.inputs[0]); K.new(col, mx.inputs[6]); mx.inputs[7].default_value = (*b, 1); K.new(mx.outputs[2], p.inputs["Base Color"])
    fn = N.new("ShaderNodeTexNoise"); fn.inputs["Scale"].default_value = 26; fn.inputs["Detail"].default_value = 5; K.new(g.outputs["Position"], fn.inputs["Vector"]); hh = fn.outputs[0]
    if h: i = N.new("ShaderNodeMath"); i.operation = "MULTIPLY_ADD"; i.inputs[1].default_value = -2.2; K.new(h, i.inputs[0]); K.new(hh, i.inputs[2]); hh = i.outputs[0]
    bp = N.new("ShaderNodeBump"); bp.inputs["Strength"].default_value = bump; bp.inputs["Distance"].default_value = .02; K.new(hh, bp.inputs["Height"]); K.new(bp.outputs[0], p.inputs["Normal"]); return m
GLOWS = []                                              # (material, strength by day, by night)
def glow(name, col, k, day=.0):
    c = hexc(col) if isinstance(col, str) else col; m = mat(name, tuple(x * .5 for x in c), .4, emit=c, k=k)
    if not any(g[0] == m for g in GLOWS): GLOWS.append((m, day, k))
    return m
def glass(name="glass", tint=(.02, .035, .05)): return mat(name, tint, .04, coat=1)
def inst(name, src, loc, rz=0, s=1, parent=None):
    o = bpy.data.objects.new(name, src.data); o.location = loc; o.rotation_euler = (0, 0, rz); o.scale = (s, s, s) if isinstance(s, (int, float)) else s
    for mo in src.modifiers: pass
    return link(o, parent)
def solid(objs, name="joined"):
    """bake modifiers and join a few objects into one mesh, ready to be copied about"""
    dg = bpy.context.evaluated_depsgraph_get(); bm = bmesh.new(); mats = []
    for o in objs:
        me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); me.transform(o.matrix_world); idx = []
        for m in me.materials: 
            if m not in mats: mats.append(m)
            idx.append(mats.index(m))
        n0 = len(bm.faces); bm.from_mesh(me); bm.faces.ensure_lookup_table()
        for f in bm.faces[n0:]: f.material_index = idx[f.material_index] if f.material_index < len(idx) else 0
        bpy.data.meshes.remove(me)
    for o in objs: bpy.data.objects.remove(o)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    for m in mats: me.materials.append(m)
    o = bpy.data.objects.new(name, me); return o

# ---- things that stand up: each is cut out afterwards, so people can walk behind it ----
TALL = []
class tall:
    """with tall(base_row): whatever's made inside is one cut-out, standing on that map row"""
    def __init__(s, y, name=""): s.y = y; s.name = name
    def __enter__(s): s.was = set(bpy.data.objects); return s
    def __exit__(s, *a):
        TALL.append((round(s.y, 2), s.name)); i = len(TALL)
        for o in bpy.data.objects:
            if o not in s.was: o.pass_index = i
def camera(w, h, px):
    sc = bpy.context.scene; c = bpy.data.cameras.new("c"); c.type = "ORTHO"; c.ortho_scale = max(w, h); o = link(bpy.data.objects.new("c", c)); o.rotation_euler = (T, 0, 0); c.clip_end = 400
    m = Vector(W(w / 2, h / 2)); d = Vector((0, sin(T), -cos(T))); o.location = m - d * 120; sc.camera = o; r = sc.render; r.resolution_x = int(w * px); r.resolution_y = int(h * px)
def render(path, samples=40, expo=0, look="AgX - Medium High Contrast", view="AgX"):
    sc = bpy.context.scene; r = sc.render; r.engine = "CYCLES"; cy = sc.cycles; cy.samples = samples; cy.use_denoising = True; cy.denoiser = "OPENIMAGEDENOISE"; cy.max_bounces = 5; cy.diffuse_bounces = 3; cy.transparent_max_bounces = 6; cy.adaptive_threshold = .04; cy.sample_clamp_indirect = 4; cy.caustics_reflective = cy.caustics_refractive = False
    sc.view_settings.view_transform = view; sc.view_settings.look = look if view == "AgX" else "None"; sc.view_settings.exposure = expo; r.filepath = path; r.image_settings.file_format = "PNG"; bpy.ops.render.render(write_still=True)
def indices(path):
    """a flat picture of which cut-out each pixel belongs to: red + green are its number"""
    sc = bpy.context.scene; m = bpy.data.materials.new("idx"); m.use_nodes = True; nt = m.node_tree; N, K = nt.nodes, nt.links; N.clear()
    oi = N.new("ShaderNodeObjectInfo"); mod = N.new("ShaderNodeMath"); mod.operation = "MODULO"; mod.inputs[1].default_value = 32; dv = N.new("ShaderNodeMath"); dv.operation = "DIVIDE"; dv.inputs[1].default_value = 32; fl = N.new("ShaderNodeMath"); fl.operation = "FLOOR"
    K.new(oi.outputs["Object Index"], mod.inputs[0]); K.new(oi.outputs["Object Index"], dv.inputs[0]); K.new(dv.outputs[0], fl.inputs[0]); c = N.new("ShaderNodeCombineColor")
    for s, i in ((mod, 0), (fl, 1)): q = N.new("ShaderNodeMath"); q.operation = "DIVIDE"; q.inputs[1].default_value = 31; K.new(s.outputs[0], q.inputs[0]); K.new(q.outputs[0], c.inputs[i])
    e = N.new("ShaderNodeEmission"); K.new(c.outputs[0], e.inputs[0]); out = N.new("ShaderNodeOutputMaterial"); K.new(e.outputs[0], out.inputs[0])
    vl = bpy.context.view_layer; vl.material_override = m; cy = sc.cycles; was = (cy.samples, cy.use_denoising, sc.render.filter_size if hasattr(sc.render, "filter_size") else 1.5, sc.cycles.pixel_filter_type)
    cy.samples = 1; cy.use_denoising = False; cy.pixel_filter_type = "BOX"; sc.cycles.filter_width = .01; cy.max_bounces = 0; hid = [o for o in bpy.data.objects if o.type == "LIGHT"]
    for o in hid: o.hide_render = True
    sc.view_settings.view_transform = "Raw"; sc.view_settings.look = "None"; sc.view_settings.exposure = 0; sc.render.filepath = path; bpy.ops.render.render(write_still=True); vl.material_override = None
    for o in hid: o.hide_render = False
    cy.samples, cy.use_denoising = was[0], was[1]; cy.pixel_filter_type = was[3]; sc.cycles.filter_width = 1.5
def cutouts(idx, pictures, out, px):
    """from the finished pictures: every standing thing on a sheet of its own, and where it goes"""
    import numpy as np; from PIL import Image, ImageFilter
    I = np.asarray(Image.open(idx).convert("RGB")).astype(float) / 255 * 31; n = np.rint(I[..., 0]).astype(int) + 32 * np.rint(I[..., 1]).astype(int); H, Wd = n.shape
    items = []; ys, xs = np.nonzero(n); ids = n[ys, xs]; order = np.argsort(ids, kind="stable"); ys, xs, ids = ys[order], xs[order], ids[order]; cut = np.flatnonzero(np.diff(ids)) + 1
    for yy, xx in zip(np.split(ys, cut), np.split(xs, cut)):
        k = n[yy[0], xx[0]]
        if k > len(TALL) or len(yy) < 20: continue
        y0, y1, x0, x1 = max(0, yy.min() - 2), min(H, yy.max() + 3), max(0, xx.min() - 2), min(Wd, xx.max() + 3); items.append((k, x0, y0, x1, y1))
    items.sort(key=lambda i: -(i[4] - i[2])); SW = 2048; x = y = rowh = 0; place = []
    for k, x0, y0, x1, y1 in items:
        w, h = x1 - x0, y1 - y0
        if x + w + 2 > SW: x = 0; y += rowh + 2; rowh = 0
        place.append((k, x0, y0, w, h, x, y)); x += w + 2; rowh = max(rowh, h)
    for src, dst in pictures:
        im = Image.open(src).convert("RGB"); sheet = Image.new("RGBA", (SW, y + rowh + 2))
        for k, x0, y0, w, h, sx, sy in place:
            a = Image.fromarray(((n[y0:y0 + h, x0:x0 + w] == k) * 255).astype("uint8")).filter(ImageFilter.GaussianBlur(.7)); c = im.crop((x0, y0, x0 + w, y0 + h)).convert("RGBA"); c.putalpha(a); sheet.paste(c, (sx, sy))
        sheet.save(dst, quality=86, method=6, exact=False)
    return [[round(TALL[k - 1][0], 2), int(x0), int(y0), int(w), int(h), int(sx), int(sy)] for k, x0, y0, w, h, sx, sy in place]
