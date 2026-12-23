"""someone.py — one of the Copies, sculpted: your face, cropped hair, a hospital gown, sitting very still.
The same skull as the man in The Meridian's bathroom mirror (the-meridian/art/man.py), years earlier and fed.
Centimetres, y up, z the way he faces, x his left; the floor under the middle of the chair is nought.
  python someone.py OUTDIR view   photographs him: OUTDIR/s_face.png, s_body.png
rooms.py calls seated(), which gives the pieces as numpy meshes, kept in OUTDIR/someone.npz between runs."""
import sys, os, math
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, "../../the-meridian/art"))
from man import V, mix, sat, ss, smin, cut, ell, cap, line, flip, noise, fbm, mesh, folds
EYE = V(0, 112, -8.9); NODE = V(0, 110, -13)                    # between his eyes; and where his head turns

def lips(q): return -6.05 - .030 * np.minimum(q[..., 0] ** 2, 9)
def head(p0):
    p = p0 - EYE; q = flip(p); x, y, z = q[..., 0], q[..., 1], q[..., 2]
    d = ell(q, (0, 4.0, -5.2), (7.5, 7.4, 9.3)); d = smin(d, ell(q, (0, -1.0, -1.2), (6.3, 8.2, 6.7)), 2.2)
    d = smin(d, ell(q, (0, -6.4, 1.9), (3.9, 3.6, 3.5)), 2.0)
    d = smin(d, line(q, [(6.0, -3.6, -2.6), (5.2, -7.4, -1.7), (1.9, -10.6, 3.1), (0, -10.9, 3.9)], [1.0, 1.05, 1.15, 1.3]), 2.2)      # jaw
    d = smin(d, line(q, [(.7, 1.15, 5.3), (3.0, 1.9, 4.7), (5.4, 1.0, 2.4)], [.5, .62, .5]), 1.7)
    d = smin(d, ell(q, (4.2, -2.7, 2.1), (2.0, 1.6, 2.1)), 2.2)                           # cheeks, still there
    d = cut(d, ell(q, (3.30, -.30, 5.5), (1.95, 1.30, 1.8)), 1.3)
    d = cut(d, ell(q, (8.1, 2.4, -.4), (1.1, 2.4, 2.7)), 1.6)
    nose = smin(line(q, [(0, .9, 5.2), (0, -1.1, 6.3), (0, -3.0, 7.35)], [.85, .80, .86]), ell(q, (1.0, -3.3, 6.0), (.85, .72, 1.05)), .6); d = smin(d, nose, 1.0)
    d = cut(d, ell(q, (.56, -3.95, 6.55), (.36, .34, .62)), .22)
    lid = np.maximum(np.abs(np.linalg.norm(q - V(3.15, -.15, 3.55), axis=-1) - 1.50) - .13, -(np.abs(y + .15 - .05 * (x - 3)) - .56 + .12 * (x - 3.15) ** 2)); d = smin(d, lid, .28)
    m = lips(q); arc = 5.72 - .15 * x * x                                                   # a full, shut mouth
    up = np.sqrt(((y - m - .42 + .10 * np.exp(-x * x * 6)) * 1.0) ** 2 + ((z - arc) * .85) ** 2) - .47 * np.sqrt(sat(1 - (x / 2.7) ** 2)); lo = np.sqrt((y - m + .55) ** 2 + ((z - arc + .10) * .85) ** 2) - .58 * np.sqrt(sat(1 - (x / 2.45) ** 2))
    d = smin(d, np.minimum(np.where(x < 2.7, up, 9), np.where(x < 2.45, lo, 9)), .28); d = cut(d, np.maximum(np.sqrt((y - m) ** 2 + (np.maximum(arc - .1 - z, 0)) ** 2) - .07, x - 2.75), .22)
    d = cut(d, line(q, [(0, -4.35, 6.7), (0, -5.2, 6.15)], .20), .35); d = cut(d, line(q, [(1.6, -7.9, 5.0), (0, -8.0, 5.55)], .30), .9)
    d = cut(d, line(q, [(1.7, -3.5, 5.6), (2.8, -4.8, 4.9), (3.2, -5.8, 4.1)], .04), .5)
    d = smin(d, line(q, [(0, -3, -8.2), (0, -11, -8.0), (0, -19, -8.6)], [5.4, 5.0, 5.3]), 1.8); d = smin(d, line(q, [(6.0, -5.0, -6.2), (4.2, -12, -5.0), (1.5, -19, -4.0)], [.9, .85, .7]), 1.3); d = smin(d, ell(q, (0, -13.2, -3.6), (1.0, 1.3, 1.0)), 1.1)
    e = ell(q, (7.55, -1.0, -4.3), (.75, 3.0, 1.9)); e = cut(e, ell(q, (8.25, -.7, -4.0), (.7, 2.0, 1.1)), .3); e = smin(e, line(q, [(7.9, 1.3, -3.4), (8.05, 1.6, -4.9), (8.05, -.4, -5.7)], .28), .3); d = smin(d, e, .5)
    return d - .10 * scalp(q) + .012 * noise(p, 2.4, 4)
def scalp(q):
    """where his hair is: clipped, everywhere the same"""
    x, y, z = q[..., 0], q[..., 1], q[..., 2]; n = noise(q, .9, 11) * .35; front = ss(4.6, 5.6, y + n - .055 * x * x + .75 * ss(3.5, 6, x) * 0 + np.where(z < 0, 9, 0) * ss(0, -3, z))
    side = ss(-3.6, -2.2, y + n) * ss(.6, -1.0, z + n - .10 * (y - 4)); return sat(np.maximum(front * ss(3.6, 4.6, y), side) * (1 - np.exp(-np.linalg.norm((q - V(7.7, -1, -4.2)) / V(1.2, 3.3, 2.2), axis=-1) ** 4)))
SH, EL, WR = (16.6, 90.5, -13.5), (21.6, 70.8, -4.5), (20.6, 72.0, 13.5)
def tube_(p, P, r):                                                                      # a hem: round a closed ring of points
    d = np.full(p.shape[:-1], 9., 'f4'); n = len(P)
    for i in range(n): d = np.minimum(d, cap(p, P[i], P[(i + 1) % n], r))
    return d
RIM = ((0, 99.8, -11.8), (7.4, 7.6, 7.6)); HEMS = {}
def hem(body):
    """where the neck of it leaves the cloth, all the way round"""
    c, r = V(*RIM[0]), V(*RIM[1]); el = np.linspace(-1.5, 1.2, 240); out = []
    for a in np.arange(0, 2 * np.pi, np.pi / 22): u = np.stack([np.cos(el) * math.sin(a), np.sin(el), np.cos(el) * math.cos(a)], 1); w = (c + u * r).astype('f4'); dd = body(w); i = int(np.nonzero(dd < 0)[0].max()) if (dd < 0).any() else 0; out.append(tuple(w[i]))
    return out
def gown(p):
    if 'n' not in HEMS: HEMS['n'] = hem(cloth_)
    d = cut(cloth_(p), ell(p, *RIM), .25); near = d < 3; e = np.full(d.shape, 9., 'f4'); k = near & (p[..., 1] > 88); e[k] = tube_(p[k], HEMS['n'], .46); return smin(d, e, .25)
def cloth_(p):
    q = flip(p); x, y, z = q[..., 0], q[..., 1], q[..., 2]
    d = ell(q, (0, 79, -12.8), (14.6, 18.0, 10.2)); d = smin(d, ell(q, (0, 60, -10), (16.8, 12, 13.0)), 6); d = smin(d, line(q, [(3, 94.0, -14.5), (15.8, 89.6, -13.8)], [4.8, 5.2]), 4)
    d = smin(d, line(q, [(8.6, 56.5, -4), (9.6, 55.6, 24.5)], [9.4, 8.0]), 5); web = ell(q, (0, 57.0, 10), (13, 5.0, 19)); d = smin(d, web, 6)       # the cloth goes across his lap
    hem = line(q, [(9.6, 54.5, 25.0), (9.8, 34, 27.0)], [8.0, 8.8]); hem = smin(hem, ell(q, (0, 44, 26.0), (9, 14, 4.4)), 5); d = smin(d, hem, 4)
    a = np.arctan2(p[..., 0], p[..., 2] + 12); top = ss(60, 72, y); lap = ss(64, 56, y) * ss(4, 14, z); drop = ss(52, 46, y)
    d = d - .42 * top * folds(p, a, 5, 30) - .5 * ss(74, 64, y) * ss(-14, 0, z) * np.sin(y * 1.05 + 1.8 * noise(p, .16, 31) + .05 * x * x) * ss(12, 5, z)         # rucked where he bends
    d = d - .55 * lap * (1 - drop) * np.sin(p[..., 0] * .55 + .22 * z + 2.2 * noise(p * V(1, 1, .4), .12, 32)) - .4 * drop * np.sin(p[..., 0] * .95 + 1.6 * noise(p * V(1, .3, 1), .15, 33)) - .16 * noise(p, .45, 34)
    s = line(q, [(15.9, 89.9, -13.6), (20.6, 76.0, -8.2)], [5.5, 6.1]); s = s - .38 * np.sin((q @ V(.35, .9, -.2)) * .75 + 1.8 * noise(p, .2, 35)); s = np.maximum(s, -((q - V(20.4, 75.6, -8.0)) @ V(-.22, .93, -.32))); s = np.maximum(s, -(line(q, [SH, EL], [4.35, 4.35])) - 6.6 * ss(77.5, 79, y))
    d = smin(d, s, 1.8); d = np.maximum(d, 36.5 + .35 * np.sin(p[..., 0] * .5) - y);
    return d
def chest(p): q = flip(p); d = ell(q, (0, 78, -14.0), (12.5, 15, 8.0)); d = smin(d, line(q, [(0, 88, -14), (0, 97.5, -16.2)], [7.6, 5.7]), 4); return smin(d, line(q, [(1.6, 91.6, -9.4), (6, 91.6, -11.2)], [.8, .7]), 1.6)
def arms(p):
    q = flip(p); d = line(q, [SH, EL], [4.7, 3.5]); d = smin(d, line(q, [EL, (21.6, 71.7, 3.5), WR], [3.5, 3.5, 2.35]), 1.6); d = smin(d, ell(q, (21.9, 70.2, -5.4), (2.9, 2.7, 3.0)), 1.0)
    d = smin(d, line(q, [WR, (20.6, 72.0, 16)], [2.35, 2.5]), 1); d = smin(d, ell(q, (20.4, 71.9, 19.0), (4.1, 1.55, 4.6)), 1.3)
    for i, (dx, L) in enumerate(((3.1, 6.2), (1.1, 7.6), (-.9, 8.2), (-2.9, 7.6))):          # fingers over the end of the arm
        k = (20.4 + dx, 72.1, 22.4 - abs(i - 1.8) * .5); f = line(q, [k, (20.4 + dx * 1.08, 72.3, k[2] + L * .45), (20.4 + dx * 1.08, 70.9, k[2] + L * .78), (20.4 + dx * 1.05, 69.0, k[2] + L * .92)], [.98, .84, .76, .62]); f = smin(f, ell(q, k, (1.05, 1.05, 1.2)), .4); d = smin(d, f, .45); d = smin(d, line(q, [(20.5, 73.3, 15.5), (20.4 + dx, 73.1, 22)], .16), .8)
    d = smin(d, line(q, [(17.8, 71.8, 16.6), (15.9, 71.4, 19.6), (15.5, 70.8, 23.2)], [1.4, 1.05, .82]), .9); return np.maximum(d, y_(q) - 84) + .02 * noise(p, 1.2, 8)
def y_(q): return q[..., 1]
def legs(p):
    q = flip(p); d = line(q, [(9.6, 52, 24.5), (9.7, 38, 26.2), (9.8, 24, 25.0), (9.9, 9.5, 24.8)], [5.6, 5.4, 4.7, 3.0]); d = smin(d, ell(q, (9.7, 47, 28.6), (3.6, 4.4, 2.8)), 2); d = smin(d, line(q, [(9.7, 42, 30.6), (9.8, 14, 27.4)], .8), 1.6)
    d = smin(d, line(q, [(9.9, 7.5, 24.4), (10.2, 4.4, 34), (10.5, 2.7, 41)], [3.6, 3.2, 2.1]), 2.2); d = smin(d, ell(q, (9.9, 3.8, 21.6), (3.0, 3.6, 3.4)), 1.6); [d := smin(d, ell(q, (10.5 + t, 2.0, 43.3 - abs(t + 1.6) * .9), (.95, 1.0, 1.7)), .35) for t in (-2.2, -.7, .6, 1.8, 2.9)]
    return np.maximum(np.maximum(d, .6 - q[..., 1]), q[..., 1] - 52)

def skin_c(v, n):
    c = np.ones((len(v), 3), "f4") * V(.50, .335, .255); c *= (1 + .10 * fbm(v, .30, 3, 50))[:, None]; c = mix(c, c * V(1.02, .72, .68), sat(noise(v, .5, 51) - .25)[:, None] * .6); return c
def head_c(v, n):
    c = skin_c(v, n); p = v - EYE; q = flip(p); x, y, z = q[:, 0], q[:, 1], q[:, 2]; D = lambda a, r: np.exp(-((x - a[0]) ** 2 + (y - a[1]) ** 2 + ((z - a[2]) * .6) ** 2) / r ** 2)[:, None]
    c = mix(c, c * V(.56, .40, .46), .75 * D((3.15, -1.0, 4.6), 1.5)); c = mix(c, c * V(1.04, .66, .62), .5 * D((.6, -3.3, 7), 1.6) + .28 * D((4.6, -3.0, 3), 2.0))
    l = np.exp(-((y - lips(q) + .08) / .78) ** 4) * ss(2.75, 2.2, x) * ss(4.0, 4.7, z); c = mix(c, V(.33, .125, .115), .72 * l[:, None]); seam = np.exp(-((y - lips(q)) / .12) ** 2) * ss(2.9, 2.5, x) * ss(4, 4.6, z); c = mix(c, V(.06, .015, .015), .85 * seam[:, None])
    c = mix(c, V(.010, .005, .005), np.exp(-(((x - .56) / .36) ** 2 + ((y + 4.0) / .28) ** 2))[:, None] * (z > 5)[:, None] * .9)
    brow = np.exp(-((y - (2.05 - .075 * (x - 3.0) ** 2 + .10 * (x - 3))) / .36) ** 2) * ss(.9, 1.7, x) * ss(5.7, 4.9, x) * (z > 1); c = mix(c, V(.045, .027, .018), sat(brow * (.75 + .4 * noise(v * V(1, .4, 1), 3.2, 52)))[:, None] * .92)
    lash = np.exp(-((np.linalg.norm(q - V(3.15, -.15, 3.55), axis=1) - 1.62) / .10) ** 2) * np.exp(-((y - .32 + .10 * (x - 3.15) ** 2) / .16) ** 2) * (np.abs(x - 3.15) < 1.7); c = mix(c, V(.02, .012, .010), .8 * lash[:, None])
    h = scalp(q); g = .5 + .5 * noise(v, 4.2, 53); c = mix(c, V(.050, .031, .021) * (.7 + .9 * g[:, None]), sat(h * (.86 + .25 * g))[:, None]); st = ss(-3.8, -5.4, y + .25 * np.maximum(x - 3, 0)) * ss(-12.4, -10.6, y) * ss(-2.5, 0, z); c = mix(c, c * V(.74, .74, .78), .5 * st[:, None]); return c
def gown_c(v, n):
    c = np.ones((len(v), 3), "f4") * V(.33, .45, .42) * (1 + .08 * fbm(v, .25, 3, 60) + .06 * noise(v, 2.2, 61))[:, None]; q = flip(v); e = np.abs(ell(q, (0, 99.8, -11.8), (7.4, 7.6, 7.6))); c = mix(c, V(.17, .27, .27), .8 * ss(.75, .5, e)[:, None])
    c = mix(c, c * V(.62, .60, .55), .35 * sat(noise(v, .12, 62) * 1.4)[:, None]); return c
def eye_c(s):
    def f(v, n):
        k = np.arccos(np.clip(((v - EYE - V(s * 3.15, -.15, 3.55)) / 1.36) @ (V(-s * .03, .01, 1) / np.linalg.norm(V(-s * .03, .01, 1))), -1, 1)); c = mix(V(.62, .59, .54), V(.42, .22, .18), ss(.55, 1.2, k)[:, None]); ir = mix(V(.095, .115, .10), V(.03, .04, .036), ss(.22, .42, k)[:, None]); c = np.where((k < .43)[:, None], ir, c); return np.where((k < .19)[:, None], V(.004, .004, .004), c)
    return f
def ball_(s): return lambda p: np.linalg.norm(p - EYE - V(s * 3.15, -.15, 3.55), axis=-1) - 1.36
def box(a, b): return tuple(EYE + V(*a)), tuple(EYE + V(*b))
# name, field, box, cell, triangles kept, colour, roughness, does it turn with the head
PARTS = [("head", head, *box((-9.4, -18, -16.5), (9.4, 13, 9.4)), .13, 11000, head_c, .46, 1), ("eyeR", ball_(1), *box((1.6, -1.7, 2), (4.7, 1.4, 5.2)), .07, 1500, eye_c(1), .06, 1), ("eyeL", ball_(-1), *box((-4.7, -1.7, 2), (-1.6, 1.4, 5.2)), .07, 1500, eye_c(-1), .06, 1),
    ("gown", gown, (-30, 34, -28), (30, 101, 40), .34, 9500, gown_c, .92, 0), ("chest", lambda p: np.maximum(chest(p), 84 - p[..., 1]), (-18, 82, -26), (18, 100, 0), .3, 1200, skin_c, .5, 0), ("arms", arms, (-28, 62, -22), (28, 86, 34), .20, 6200, skin_c, .5, 0), ("legs", legs, (-15, 0, 15), (15, 53, 47), .26, 3600, skin_c, .5, 0)]
def seated(cache=None, fine=True):
    """[(name, verts, tris, normals, colours, roughness, turns)] in centimetres"""
    import bpy
    if cache and os.path.exists(cache) and os.path.getmtime(cache) > os.path.getmtime(__file__): z = np.load(cache, allow_pickle=True)["g"]; return [tuple(x) for x in z]
    got = []
    for name, f, lo, hi, cell, keep, col, rough, turns in PARTS:
        v, t = mesh(f, lo, hi, cell); n0 = len(t); me = bpy.data.meshes.new(name); me.from_pydata(v.tolist(), [], t.tolist()); o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
        if n0 > keep: m = o.modifiers.new("d", "DECIMATE"); m.ratio = keep / n0; me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); me.calc_loop_triangles(); v = np.array([q.co for q in me.vertices], "f4"); t = np.array([q.vertices for q in me.loop_triangles], "i4")
        bpy.data.objects.remove(o); e = .07; g = np.stack([f(v + V(*(e if k == a else 0 for k in range(3)))) - f(v - V(*(e if k == a else 0 for k in range(3)))) for a in range(3)], 1); n = g / (np.linalg.norm(g, axis=1, keepdims=True) + 1e-9)
        fn = np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]]); t = t[:, ::-1] if (fn * n[t].mean(1)).sum(1).mean() < 0 else t; got.append((name, v, t, n, np.clip(col(v, n), 0, 1), rough, turns)); print("someone:", name, n0, "->", len(t), flush=True)
    if cache: a = np.empty(len(got), object); a[:] = got; np.savez(cache, g=a)
    return got
def material(name, rough):
    """paint that's on the vertices (bake.py carries the attribute "c" along)"""
    import bpy; m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; b = nt.nodes["Principled BSDF"]; x = nt.nodes.new("ShaderNodeVertexColor"); x.layer_name = "c"; nt.links.new(x.outputs[0], b.inputs["Base Color"]); b.inputs["Roughness"].default_value = rough; return m
def place(got, parent, about=V(0, 0, 0), turns=None, tag="so"):
    """into Blender: metres, z up, facing -y, hung on `parent`, measured from `about`"""
    import bpy; out = []
    for name, v, t, n, c, rough, tn in got:
        if turns is not None and bool(tn) != turns: continue
        w = v - about; w = np.stack([w[:, 0], -w[:, 2], w[:, 1]], 1) / 100; me = bpy.data.meshes.new(tag + name); me.from_pydata(w.tolist(), [], t.tolist()); me.polygons.foreach_set("use_smooth", [True] * len(t)); me.normals_split_custom_set_from_vertices(np.stack([n[:, 0], -n[:, 2], n[:, 1]], 1).tolist())
        me.color_attributes.new("c", "FLOAT_COLOR", "POINT").data.foreach_set("color", np.concatenate([c, np.ones((len(c), 1))], 1).astype("f4").ravel()); key = f"SO_{'eye' if 'eye' in name else 'head' if name == 'head' else 'gown' if name == 'gown' else 'skin'}"; m = bpy.data.materials.get(key)
        if not m: m = material(key, rough); m.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (*c.mean(0).tolist(), 1); m["dens"] = {"SO_eye": 4.0, "SO_head": 3.2, "SO_gown": 1.5, "SO_skin": 1.7}[key]
        me.materials.append(m); o = bpy.data.objects.new(tag + name, me); bpy.context.collection.objects.link(o); o.parent = parent; out.append(o)
    return out
if __name__ == "__main__":
    import bpy; from mathutils import Vector; OUT = sys.argv[1]; bpy.ops.wm.read_factory_settings(use_empty=True); got = seated(OUT + "/someone.npz"); e = bpy.data.objects.new("e", None); bpy.context.collection.objects.link(e); place(got, e)
    s = bpy.context.scene; s.world = bpy.data.worlds.new("w"); s.world.use_nodes = True; s.world.node_tree.nodes["Background"].inputs[0].default_value = (.05, .09, .08, 1)
    def area(p, t, size, en, c): l = bpy.data.lights.new("a", "AREA"); l.size = size; l.energy = en; l.color = c; o = bpy.data.objects.new("a", l); o.location = p; o.rotation_euler = (Vector(t) - Vector(p)).to_track_quat("-Z", "Y").to_euler(); bpy.context.collection.objects.link(o)
    area((.5, -1.0, 2.1), (0, 0, .9), .5, 26, (.95, 1, .95)); area((-1.2, -.6, 1.3), (0, 0, .9), .5, 9, (.6, .9, 1)); s.render.engine = "CYCLES"; s.cycles.samples = 16; s.cycles.use_denoising = True; s.view_settings.view_transform = "AgX"; s.view_settings.look = "AgX - Medium High Contrast"
    for nm, p, t, lens, w, h in (("face", (.12, -.62, 1.13), (0, .06, 1.085), 60, 560, 620), ("body", (.75, -1.9, 1.25), (0, -.1, .58), 38, 560, 760)):
        c = bpy.data.cameras.new("c"); c.lens = lens; o = bpy.data.objects.new("c", c); o.location = p; o.rotation_euler = (Vector(t) - Vector(p)).to_track_quat("-Z", "Y").to_euler(); bpy.context.collection.objects.link(o); s.camera = o; s.render.resolution_x = w; s.render.resolution_y = h; s.render.filepath = f"{OUT}/s_{nm}.png"; bpy.ops.render.render(write_still=True)
