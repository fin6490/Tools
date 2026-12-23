"""A kit for modelling sea creatures (and a few things that aren't) in Blender.
Everything faces +X in the XZ plane, seen from -Y."""
import sys, os, random
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../vale/art"))
from lib import *
import numpy as np
from mathutils import noise as mnoise, Quaternion
Z0 = Vector((0, 0, 1)); ROOT = [None]; Rn = random.Random(1)
def lin(c): return tuple((v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4) for v in c)
def H(h): h = h.lstrip("#"); return lin(tuple(int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)))
def C(c): return H(c) if isinstance(c, str) else c
def mx(a, b, t): t = min(1, max(0, t)); a, b = C(a), C(b); return tuple(x + (y - x) * t for x, y in zip(a, b))
def ss(a, b, x): t = min(1, max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t)
def nz(p, s=1, o=0): return mnoise.noise(Vector(p) * s + Vector((o, o * 2.3, o * .7))) 
def fbm(p, s=1, o=0): return nz(p, s, o) + .5 * nz(p, s * 2.1, o + 5) + .25 * nz(p, s * 4.3, o + 9)

def skin(name="skin", rough=.35, sss=.25, coat=.4, bump=0, bs=40, scale=0, metal=0, alpha=1, trans=0, emit=0, rad=(.12, .05, .035)):
    """painted by the mesh's own colours; scale adds overlapping fish scales along the body"""
    key = f"{name}{rough}{sss}{coat}{bump}{bs}{scale}{metal}{alpha}{trans}{emit}"; m = bpy.data.materials.get(key)
    if m: return m
    m = bpy.data.materials.new(key); m.use_nodes = True; N = m.node_tree.nodes; K = m.node_tree.links; p = N["Principled BSDF"]; a = N.new("ShaderNodeVertexColor"); a.layer_name = "col"; K.new(a.outputs[0], p.inputs["Base Color"])
    p.inputs["Roughness"].default_value = rough; p.inputs["Subsurface Weight"].default_value = sss; p.inputs["Subsurface Radius"].default_value = rad; p.inputs["Coat Weight"].default_value = coat; p.inputs["Coat Roughness"].default_value = .12; p.inputs["Metallic"].default_value = metal; p.inputs["Alpha"].default_value = alpha; p.inputs["Transmission Weight"].default_value = trans
    if emit: K.new(a.outputs[0], p.inputs["Emission Color"]); p.inputs["Emission Strength"].default_value = emit
    tc = N.new("ShaderNodeTexCoord"); hh = None
    if scale:
        mp = N.new("ShaderNodeMapping"); mp.inputs["Scale"].default_value = (scale, scale * .42, 1); K.new(tc.outputs["UV"], mp.inputs[0]); v = N.new("ShaderNodeTexVoronoi"); v.inputs["Randomness"].default_value = .12; v.inputs["Scale"].default_value = 1; K.new(mp.outputs[0], v.inputs["Vector"]); hh = v.outputs["Distance"]
        b = N.new("ShaderNodeBump"); b.invert = True; b.inputs["Strength"].default_value = .32; b.inputs["Distance"].default_value = .02; K.new(hh, b.inputs["Height"]); last = b
        r = N.new("ShaderNodeMapRange"); r.inputs[1].default_value = .2; r.inputs[2].default_value = .75; r.inputs[3].default_value = rough * .8; r.inputs[4].default_value = min(1, rough + .3); K.new(hh, r.inputs[0]); K.new(r.outputs[0], p.inputs["Roughness"]); K.new(b.outputs[0], p.inputs["Normal"])
    if bump:
        no = N.new("ShaderNodeTexNoise"); no.inputs["Scale"].default_value = bs; no.inputs["Detail"].default_value = 5; K.new(tc.outputs["Object"], no.inputs["Vector"]); b2 = N.new("ShaderNodeBump"); b2.inputs["Strength"].default_value = bump; b2.inputs["Distance"].default_value = .03; K.new(no.outputs[0], b2.inputs["Height"])
        if scale: K.new(b.outputs[0], b2.inputs["Normal"])
        K.new(b2.outputs[0], p.inputs["Normal"])
    return m
def flat(name, col, **k): return mat(name, C(col), **k)
def glowm(col, k=6): c = C(col); return mat("glow%s%s" % (tuple(round(v, 2) for v in c), k), (0, 0, 0), emit=c, k=k)

def paint(o, cols, uv=None):
    me = o.data; a = me.color_attributes.new("col", "FLOAT_COLOR", "POINT"); a.data.foreach_set("color", np.concatenate([np.asarray(cols, "f4"), np.ones((len(cols), 1), "f4")], 1).ravel())
    if uv is not None:
        l = me.uv_layers.new(name="UVMap"); vi = np.empty(len(me.loops), "i4"); me.loops.foreach_get("vertex_index", vi); l.data.foreach_set("uv", np.asarray(uv, "f4")[vi].ravel())
def cr(P, n):
    """catmull-rom through rows of P, n samples"""
    P = np.asarray(P, float); m = len(P); 
    if m == 2: t = np.linspace(0, 1, n)[:, None]; return P[0] * (1 - t) + P[1] * t
    E = np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]]); t = np.linspace(0, m - 1, n); i = np.minimum(t.astype(int), m - 2); f = (t - i)[:, None]; a, b, c, d = E[i], E[i + 1], E[i + 2], E[i + 3]
    return .5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f ** 2 + (3 * b - a - 3 * c + d) * f ** 3)
def colf(c):
    if callable(c): return c
    c = C(c); return lambda u, s, p: c
def shade2(top, belly, at=-.1, w=.7, spots=None, sc=9, th=.25, noise=.12):
    """dark back, pale belly, optional blotches"""
    def f(u, s, p):
        c = mx(belly, top, ss(at - w / 2, at + w / 2, s + .12 * nz(p, 4)))
        if spots and nz(p, sc) > th: c = mx(c, spots, .85)
        k = 1 + noise * fbm(p, 6); return tuple(v * k for v in c)
    return f
def sweep(name, secs, col, m=None, seg=56, n=110, par=None, pw=2.0, cap=True, disp=None, yaw=None):
    """secs: (x, y, z, halfwidth, up, down) from tail to nose, skinned smooth; col(u, s, p) with s=1 on the back"""
    A = cr(secs, n); P = A[:, :3]; W = np.maximum(A[:, 3:], .0015); T = np.gradient(P, axis=0); T /= np.linalg.norm(T, axis=1)[:, None] + 1e-9; S = np.array([0, 1., 0]) - T * T[:, 1:2]; S /= np.linalg.norm(S, axis=1)[:, None] + 1e-9; U = np.cross(T, S); L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]); V = []; CC = []; UV = []; f = colf(col)
    for i in range(n):
        u = i / (n - 1); w, hu, hd = W[i] if W.shape[1] == 3 else (W[i][0],) * 3
        for j in range(seg):
            a = 2 * pi * j / seg; c, s = cos(a), sin(a); cc = math.copysign(abs(c) ** (2 / pw), c); sc = math.copysign(abs(s) ** (2 / pw), s); q = P[i] + S[i] * w * cc + U[i] * (hu if s > 0 else hd) * sc
            if disp: q = q + (S[i] * cc + U[i] * sc) * disp(u, s, q)
            V.append(tuple(q)); CC.append(f(u, s, q)); UV.append((L[i], j / seg * 2.4))
    F = [(i * seg + j, i * seg + (j + 1) % seg, (i + 1) * seg + (j + 1) % seg, (i + 1) * seg + j) for i in range(n - 1) for j in range(seg)]
    if cap: F += [tuple(reversed(range(seg))), tuple(range((n - 1) * seg, n * seg))]
    o = mesh(name, V, F, par or ROOT[0]); paint(o, CC, UV); return finish(o, m or skin())
def tent(pts, r0, r1, col, m=None, seg=16, n=48, suck=None, par=None, flat_=1, **k):
    p = [(*q, 0) for q in pts]; q = cr(p, 9); secs = [(*q[i][:3], (r0 + (r1 - r0) * (i / 8) ** .85), (r0 + (r1 - r0) * (i / 8) ** .85) * flat_, (r0 + (r1 - r0) * (i / 8) ** .85) * flat_) for i in range(9)]; o = sweep("tent", secs, col, m, seg, n, par, **k)
    if suck:
        d = cr(p, 40)
        for i in range(2, 38, 1): r = r0 + (r1 - r0) * (i / 39) ** .85; ball("su", r * .30, (d[i][0], d[i][1] - r * .84, d[i][2] + (r * .4 if i % 2 else -r * .4)), suck, par or ROOT[0], scale=(1, .5, 1), seg=10)
    return o
def orb(r, loc, col, m=None, scale=(1, 1, 1), seg=48, par=None, disp=None, rot=None):
    V = []; F = []; CC = []; UV = []; f = colf(col); n = seg // 2
    for i in range(n + 1):
        t = pi * i / n
        for j in range(seg):
            a = 2 * pi * j / seg; d = (sin(t) * cos(a), sin(t) * sin(a), cos(t)); k = 1 + (disp(d) if disp else 0); q = tuple(r * k * d[x] * scale[x] for x in range(3)); V.append(q); CC.append(f(i / n, d[2], (q[0] + loc[0], q[1] + loc[1], q[2] + loc[2]))); UV.append((j / seg * 3, i / n * 1.5))
    F = [(i * seg + j, (i + 1) * seg + j, (i + 1) * seg + (j + 1) % seg, i * seg + (j + 1) % seg) for i in range(n) for j in range(seg)]
    o = mesh("orb", V, F, par or ROOT[0]); paint(o, CC, UV); o.location = loc
    if rot: o.rotation_euler = rot
    return finish(o, m or skin())
def eye(loc, r, d=(0, -1, 0), iris="#e8b040", white="#f0ead8", pupil=.42, ir=.80, slit=1, ring="#1a1210"):
    """an eyeball looking along d, wet"""
    d = Vector(d).normalized(); a = Vector((0, 0, 1)) - d * d.z; a.normalize()
    w_ = d.cross(a); V = []; CC = []; F = []; n, seg = 60, 72
    for i in range(n + 1):
        t = pi * (i / n) ** 1.35
        for j in range(seg):
            g = 2 * pi * j / seg; v, w = sin(t) * cos(g), sin(t) * sin(g); V.append(tuple((d * cos(t) + a * v + w_ * w) * r)); e = (v * v + (w / slit) ** 2) ** .5
            if t < 1.3 and e < math.sin(pupil): c = (.002, .002, .003)
            elif t < ir: c = mx(mx(iris, "#ffffff", .25), mx(iris, ring, .55), ss(pupil, ir, t) + .16 * sin(g * 23) * sin(g * 9))
            else: c = mx(ring, white, ss(ir, ir + .09, t))
            CC.append(c)
    F = [(i * seg + j, (i + 1) * seg + j, (i + 1) * seg + (j + 1) % seg, i * seg + (j + 1) % seg) for i in range(n) for j in range(seg)]; o = mesh("eye", V, F, ROOT[0]); paint(o, CC); o.location = loc; return finish(o, skin("eye", .06, .1, 1))
def eyes(x, y, z, r, iris="#e8b040", d=(.35, -1, .08), **k): [eye((x, s * y, z), r, (d[0], -s * d[1], d[2]), iris, **k) for s in (-1, 1)]
def fin(base, tip, col, n=9, m=None, seg=None, thick=.012, scal=.08, ridge=.010, curl=0, par=None, alpha=.94):
    """a rayed membrane from a base line to a tip line"""
    seg = seg or n * 8; k = 14; B = cr(base, seg + 1); T = cr(tip, seg + 1); V = []; CC = []; f = colf(col)
    for i in range(seg + 1):
        u = i / seg; ray = .5 + .5 * cos(2 * pi * u * n); D = T[i] - B[i]; L = 1 - scal * (1 - ray)
        for j in range(k + 1):
            v = j / k; q = B[i] + D * v * L; q = q + np.array([0, ridge * ray * (1 - v * .7) - curl * v * v, 0]); V.append(tuple(q)); c = f(u, v, q); CC.append(tuple(x * (.62 + .5 * (1 - ray) if ray > .75 else 1) for x in c))
    F = [(i * (k + 1) + j, i * (k + 1) + j + 1, (i + 1) * (k + 1) + j + 1, (i + 1) * (k + 1) + j) for i in range(seg) for j in range(k)]
    o = mesh("fin", V, F, par or ROOT[0]); paint(o, CC); return finish(o, m or skin("fin", .38, .35, .25, alpha=alpha, rad=(.3, .2, .16)), solid=thick)
def mouth(o, loc, size, rot=0, col="#3a0508", yaw=0):
    """carve an open mouth out of a body, lined in col"""
    c = orb(1, (0, 0, 0), col, skin("mouth", .3, .2, .7), seg=40); c.scale = size; c.location = loc; c.rotation_euler = (0, radians(rot), radians(yaw)); b = o.modifiers.new("m", "BOOLEAN"); b.object = c; b.operation = "DIFFERENCE"; b.solver = "EXACT"; b.material_mode = "TRANSFER"; c.hide_render = True; c["cut"] = 1; return c
def tooth(a, b, r, m=None): return rod("tooth", a, b, r, m or flat("ivory", "#f2ead2", rough=.2, coat=1, sss=.2), ROOT[0], r2=r * .08, seg=10, bevel=0)
def photophores(pts, r=.014, col="#7ae8ff", k=9): m = glowm(col, k); [ball("ph", r * (1 + .3 * sin(i * 7)), p, m, ROOT[0], seg=10) for i, p in enumerate(pts)]
def tail(x, z, h, l, col, n=11, fork=.45, y=0, w=.05, m=None, lo=1):
    """a caudal fin going back from x"""
    fin([(x, y, z - w), (x, y, z), (x, y, z + w)], [(x - l, y, z - h * lo), (x - l * .92, y, z - h * .62 * lo), (x - l * (1 - fork), y, z), (x - l * .92, y, z + h * .62), (x - l, y, z + h)], col, n, m)
def fish(prof, col, m=None, w=.62, tailp=None, **k):
    """prof: (x, z, up, down[, halfwidth])"""
    return sweep("body", [(p[0], 0, p[1], p[4] if len(p) > 4 else (p[2] + p[3]) / 2 * w, p[2], p[3]) for p in prof], col, m or skin("fish", .30, .15, .5, scale=22), **k)
def bothfin(fn): [fn(s) for s in (-1, 1)]

def studio(path, w=608, h=448, spp=28, margin=1.07, key=(1, .95, .88), rim=(.45, .85, 1), turn=-24, tilt=8, expo=0, glow=.8):
    """lights, a fitted camera, a clear background"""
    sc = bpy.context.scene; r = ROOT[0]; r.rotation_euler = (0, 0, radians(turn)); bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); pts = []
    vd = Vector((0, cos(radians(tilt)), -sin(radians(tilt)))); up = Vector((0, sin(radians(tilt)), cos(radians(tilt)))); X = []; Y = []; 
    for o in bpy.data.objects:
        if o.type in ("MESH", "CURVE") and not o.hide_render and not o.get("nofit"):
            e = o.evaluated_get(dg); 
            for c in [v.co.copy() for v in e.to_mesh().vertices][::4]: q = o.matrix_world @ Vector(c); X.append(q.x); Y.append(q.dot(up))
    cx, cy = (min(X) + max(X)) / 2, (min(Y) + max(Y)) / 2; sx, sy = max(X) - min(X), max(Y) - min(Y); s = max(sx, sy * w / h) * margin; ctr = Vector((cx, 0, 0)) + up * cy; c = bpy.data.cameras.new("c"); c.type = "ORTHO"; c.ortho_scale = s; co = link(bpy.data.objects.new("c", c)); co.location = ctr - vd * 12; co.rotation_euler = vd.to_track_quat("-Z", "Y").to_euler(); sc.camera = co; k = s / 2.6
    L = lambda p, pw, col, z: area(tuple(ctr + Vector(p) * k), tuple(ctr), z * k, pw * k * k, col)
    L((-1.6, -3.2, 3.2), 250, key, 1.8); L((2.8, -2.4, .6), 70, (.75, .88, 1), 2.4); L((1.6, 2.8, 2.6), 330, rim, 1.6); L((-2.8, 2.0, -.6), 170, rim, 1.6); L((0, -1.5, -3), 34, (.5, .8, 1), 2.5)
    bg = sc.world.node_tree.nodes["Background"]; bg.inputs[0].default_value = (.06, .09, .11, 1); bg.inputs[1].default_value = 1
    R = sc.render; R.engine = "CYCLES"; R.film_transparent = True; sc.cycles.samples = spp; sc.cycles.use_denoising = True; sc.cycles.max_bounces = 6; sc.cycles.adaptive_threshold = .04; R.resolution_x = w; R.resolution_y = h; R.filepath = path; R.image_settings.file_format = "PNG"; R.image_settings.color_mode = "RGBA"; sc.view_settings.view_transform = "AgX"; sc.view_settings.look = "AgX - Medium High Contrast"; sc.view_settings.exposure = expo; bpy.ops.render.render(write_still=True)
def begin(): reset(); ROOT[0] = empty("root"); Rn.seed(7)
def post(src, out, w=304, h=224, glow=1):
    """small, crisp, with the light spilling from anything that glows"""
    from PIL import Image, ImageFilter
    im = Image.open(src).convert("RGBA"); a = np.asarray(im, "f4") / 255; rgb = a[..., :3]; al = a[..., 3:]; mxv = rgb.max(-1); sat = mxv - rgb.min(-1); hot = np.clip((mxv - .90) * 9, 0, 1)[..., None] * al
    if glow and glow is not True and hot.mean() > 0:
        g = Image.fromarray((np.concatenate([rgb * hot, hot], -1) * 255).astype("u1"), "RGBA"); G = sum(np.asarray(g.filter(ImageFilter.GaussianBlur(q)), "f4") / 255 * k for q, k in ((6, 1.0), (18, 1.1), (44, .9))) * glow; ga = np.clip(G[..., 3:], 0, .85); gc = G[..., :3] / np.maximum(G[..., 3:], 1e-4); na = al + ga * (1 - al); nc = (rgb * al + gc * ga * (1 - al)) / np.maximum(na, 1e-4) + G[..., :3] * .35 * al; a = np.concatenate([np.clip(nc, 0, 1), na], -1)
    im = Image.fromarray((a * 255 + .5).astype("u1"), "RGBA").resize((w, h), Image.LANCZOS).filter(ImageFilter.UnsharpMask(1.1, 55, 2)); im.save(out, quality=88, method=6, exact=False)
