"""hands.py — your own hands in the bedsit (The Meridian, level 3), as seen from behind your eyes, and the sleeve they come out of.
One right hand, sculpted open with its fingers spread, then weighted to the joints the game already moves (js/bedsit-fx.js);
the game mirrors it for the left. Centimetres, the wrist at the origin, fingers down -z, the back of the hand up +y.
  python hands.py OUTDIR [view]     writes OUTDIR/hands.bin"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from man import *
import man
RX = lambda a: np.array([[1, 0, 0], [0, math.cos(a), -math.sin(a)], [0, math.sin(a), math.cos(a)]]); RY = lambda a: np.array([[math.cos(a), 0, math.sin(a)], [0, 1, 0], [-math.sin(a), 0, math.cos(a)]])
FL = [3.6, 4.1, 3.8, 2.9]; FR = [.86, .90, .85, .72]
def chain(f):
    """where finger f's joints are while it's being sculpted: matches rest() in bedsit-fx.js"""
    M = RY(-.075 * (f - 1.4)) @ RX(-.10); p = np.array([-(3.1 - f * 2.05), .2, -9.4 + abs(f - 1.3) * .4]); out = [(p, M)]
    for L, a in ((FL[f], -.16), (FL[f] * .72, -.10)): p = p + M @ np.array([0, 0, -L]); M = M @ RX(a); out.append((p, M))
    return out + [(p + M @ np.array([0, 0, -FL[f] * .5]), M)]
def thumb(): M = RX(-.15) @ RY(.7); p = np.array([-3.6, -.4, -3.0]); q = p + M @ np.array([0, 0, -3.6]); N = M @ RX(-.1); return [(p, M), (q, N), (q + N @ np.array([0, 0, -2.7]), N)]
CH = [chain(f) for f in range(4)]; TH = thumb()
loc = lambda p, J: (p - J[0].astype("f4")) @ J[1].astype("f4")
def finger(p, C, r, last):
    n = len(C) - 1; rs = [r * k for k in ((1.10, .98, .90, .76) if n == 3 else (1.32, 1.12, .90))]; d = smin_all([cap(p, C[i][0], C[i + 1][0], rs[i], rs[i + 1]) for i in range(n)], .2)
    for i in range(1 if n == 3 else 1, n): d = smin(d, ell(loc(p, C[i]), (0, .05, 0), (rs[i] * 1.16, rs[i] * 1.13, rs[i] * 1.05)), .45); q = loc(p, C[i]); d = d + .035 * np.sin(q[..., 2] * 9) * ss(.8, .2, np.abs(q[..., 2])) * ss(0, .5, q[..., 1])      # knuckles, creased
    if n == 3: d = smin(d, ell(loc(p, C[0]), (0, .25, .1), (r * 1.25, r * 1.15, r * 1.35)), .5)
    q = loc(p, C[n - 1]); L = last; e = q - V(0, 0, -L); nail = np.maximum(np.sqrt((q[..., 0] / 1.0) ** 2 + ((q[..., 1] + r * .40) / 1.0) ** 2) - r * 1.17, np.maximum(np.abs(q[..., 0]) - r * .68, np.abs(q[..., 2] + L * .80) - L * .36))
    d = cut(d, np.maximum(np.maximum(np.abs(q[..., 0]) - r * .76, np.abs(q[..., 2] + L * .82) - L * .44), r * .66 - q[..., 1]), .10); return np.minimum(d, np.maximum(nail, r * .30 - q[..., 1]))
def hand(p):
    x, y, z = p[..., 0], p[..., 1], p[..., 2]; d = ell(p, (0, -.15, -5.0), (3.7, 1.45, 5.6)); d = smin(d, line(p * V(.82, 1, 1), [(0, 0, 16), (0, 0, 4), (0, 0, .4), (0, 0, -2)], [2.5, 2.05, 1.72, 1.6]), 1.4)
    for f in range(4): k = CH[f][0][0]; d = smin(d, cap(p, (k[0] * .42, .25, -1.2), k, .95, .92), .9); d = smin(d, cap(p, (k[0] * .30, 1.22, -.4), (k[0], 1.02, k[2]), .12, .20), .55)      # the bones of the hand, and the cords over them
    d = smin(d, ell(p, (-2.35, -.85, -3.9), (1.75, 1.45, 3.2)), 1.0); d = smin(d, ell(p, (2.3, -.8, -4.6), (1.3, 1.25, 3.4)), 1.0); d = cut(d, ell(p, (.2, -2.3, -5.6), (1.7, 1.0, 2.6)), 1.0)
    d = smin(d, ell(p, (1.75, .75, 1.9), (.8, .75, 1.1)), 1.1); d = smin(d, line(p, [(-.7, -1.7, 9), (-.4, -1.55, 0)], .22), .5); d = smin(d, line(p, [(.5, -1.75, 9), (.3, -1.6, 0)], .22), .5)
    web = cap(p, (-2.9, -.3, -7.6), (-4.6, -.6, -4.6), .55); d = smin(d, web, 1.2)
    for i, pts in enumerate(([(1.2, 1.5, 3), (.5, 1.55, -1.5), (1.4, 1.35, -4.6), (1.1, 1.2, -7.6)], [(.5, 1.55, -1.5), (-.6, 1.5, -4), (-1.0, 1.25, -7.4)], [(-1.4, 1.35, 6), (-.9, 1.5, 1), (.5, 1.55, -1.5)])): d = smin(d, line(p, pts, .10), .30)       # veins
    F = [finger(p, CH[f], FR[f], FL[f] * .5) for f in range(4)]; g = F[0]; 
    for e in F[1:]: g = np.minimum(g, e)
    d = smin(d, g, .42); d = smin(d, finger(p, TH, 1.02, 2.7), .75); return d + .022 * fbm(p, 1.4, 2, 70) + .012 * noise(p, 6, 71)
def hand_c(v, n):
    c = np.sqrt(skin(v * 1.1 + 40, n) * V(.86, .80, .74)); 
    for f in range(4):
        q = [loc(v, C) for C in CH[f]]; r = FR[f]; L = FL[f] * .5
        for i in (0, 1, 2): c = mix(c, c * V(1.0, .74, .70), .42 * np.exp(-(q[i] ** 2).sum(1) / 1.1)[:, None] * ss(-.3, .4, q[i][:, 1])[:, None])
        on = (np.abs(q[2][:, 0]) < r * .70) & (np.abs(q[2][:, 2] + L * .80) < L * .37) & (q[2][:, 1] > r * .42); c = np.where(on[:, None], np.minimum(c * V(1.22, 1.10, 1.02) + V(.03, .06, .07), 1), c); rim = on & (q[2][:, 2] < -L * 1.02); c = np.where(rim[:, None], V(.30, .24, .16), c)
        if f in (0, 1): c = mix(c, c * V(.96, .74, .42), .7 * sat(1 - np.linalg.norm(q[2] - V(.4 if f == 0 else -.4, 0, -L * .5), axis=1) / 2.1)[:, None])          # forty a day
    q = loc(v, TH[1]); on = (np.abs(q[:, 0]) < .72) & (np.abs(q[:, 2] + 2.7 * .80) < 2.7 * .37) & (q[:, 1] > .43); c = np.where(on[:, None], np.minimum(c * V(1.22, 1.10, 1.02) + V(.03, .06, .07), 1), c); c = np.where((on & (q[:, 2] < -2.7 * 1.02))[:, None], V(.30, .24, .16), c)
    ve = sum(np.exp(-np.maximum(line(v, pts, .0), 0) ** 2 / .10) for pts in ([(1.2, 1.5, 3), (.5, 1.55, -1.5), (1.4, 1.35, -4.6), (1.1, 1.2, -7.6)], [(.5, 1.55, -1.5), (-.6, 1.5, -4), (-1.0, 1.25, -7.4)])); return mix(c, c * V(.70, .84, .96), sat(ve * .6)[:, None])
def weights(v):
    W = np.zeros((len(v), 15), "f4"); D = np.stack([np.min([cap(v, C[i][0], C[i + 1][0], 0) for i in range(3)], 0) for C in CH] + [np.min([cap(v, TH[i][0], TH[i + 1][0], 0) for i in range(2)], 0)], 1); w = np.exp(-(D / .55) ** 2 * 1.0) + 1e-12; w /= w.sum(1, keepdims=True)
    for f in range(4): q0, q1, q2 = [loc(v, CH[f][i])[:, 2] for i in range(3)]; a, b, c = ss(.75, -.95, q0), ss(.42, -.42, q1), ss(.36, -.36, q2); W[:, 1 + f * 3] += w[:, f] * a * (1 - b); W[:, 2 + f * 3] += w[:, f] * a * b * (1 - c); W[:, 3 + f * 3] += w[:, f] * a * b * c
    q0, q1 = loc(v, TH[0])[:, 2], loc(v, TH[1])[:, 2]; a, b = ss(1.6, -2.0, q0) * ss(3.4, 1.4, D[:, 4]), ss(.5, -.5, q1); W[:, 13] += w[:, 4] * a * (1 - b); W[:, 14] += w[:, 4] * a * b; W[:, 0] = np.maximum(0, 1 - W.sum(1)); i = np.argsort(-W, 1)[:, :4]; x = np.take_along_axis(W, i, 1); x /= x.sum(1, keepdims=True); return i.astype("u1"), x
def sleeve(p):
    q = p - V(0, -.5, 0); z = q[..., 2]; a = np.arctan2(q[..., 1], q[..., 0]); r = np.sqrt(q[..., 0] ** 2 + (q[..., 1] * 1.08) ** 2); t = ss(6, 42, z); R = mix(4.7, 7.4, t) - .55 * ss(11, 15, z) + .40 * np.sin(z * .72 + 1.4 * noise(p, .16, 80) + 1.1 * np.sin(a)) * ss(13, 18, z) + .28 * np.sin(a * 5 + z * .20 + noise(p, .12, 81)) + .18 * noise(p, .4, 82)
    d = np.abs(r - R) - (.26 + .34 * ss(11.8, 11.2, z)); d = np.maximum(d, np.maximum(6.3 + .35 * np.sin(a * 2 + 1) - z, z - 47)); return d
def sleeve_c(v, n):
    a = np.arctan2(v[:, 1] + .5, v[:, 0]) * 6.2; c = np.ones((len(v), 3), "f4") * V(.23, .075, .065); w = v[:, 2] + 100
    for u in (a, w): s = u / 5.565 % 1; c = mix(c, V(.030, .045, .036), (.62 * (ss(.08, .11, s) * ss(.45, .42, s)))[:, None]); c = mix(c, V(.40, .30, .15), (.6 * ss(.045, .02, np.abs(s - .70)))[:, None]); c = mix(c, V(.24, .05, .045), (.4 * ss(.07, .03, np.abs(s - .88)))[:, None])
    r = np.sqrt(v[:, 0] ** 2 + (v[:, 1] + .5) ** 2); c = mix(c, c.mean(1, keepdims=True) * V(1.1, 1, .93), .22); c = mix(c, V(.26, .22, .18), sat(.05 + .22 * fbm(v, .5, 3, 83) + .5 * ss(6.8, 6.35, v[:, 2]))[:, None]); return c * (1 + .28 * noise(v, 3.4, 84))[:, None]
man.PARTS = [("hand", hand, (-9.6, -4.4, -21.5), (4.8, 3.2, 14), .105, 15000, hand_c, 1, .55, "hand"), ("sleeve", sleeve, (-9.4, -10, 5.4), (9.4, 9, 47.5), .30, 15000, sleeve_c, 0, .96, "sleeve")]
def shot(got, say):
    import bpy; from mathutils import Vector; sk = V(.62, .40, .28); s = bpy.context.scene
    for name, v, t, n, c, tint, rough, node, ao in got:
        w = np.stack([v[:, 0], -v[:, 2], v[:, 1]], 1) / 100; me = bpy.data.meshes.new(name); me.from_pydata(w.tolist(), [], t.tolist()); me.polygons.foreach_set("use_smooth", [True] * len(t)); a_ = me.color_attributes.new("c", "FLOAT_COLOR", "POINT"); cc = c * (sk if tint == 1 else V(1, 1, 1)) * ao[:, None]; a_.data.foreach_set("color", np.concatenate([cc, np.ones((len(cc), 1))], 1).astype("f4").ravel())
        m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes["Principled BSDF"]; x = m.node_tree.nodes.new("ShaderNodeVertexColor"); x.layer_name = "c"; m.node_tree.links.new(x.outputs[0], b.inputs["Base Color"]); b.inputs["Roughness"].default_value = rough; me.materials.append(m); bpy.context.collection.objects.link(bpy.data.objects.new(name, me))
    s.world = bpy.data.worlds.new("w"); s.world.use_nodes = True; s.world.node_tree.nodes["Background"].inputs[0].default_value = (.09, .07, .05, 1)
    def area(p, t, size, e, c): l = bpy.data.lights.new("a", "AREA"); l.size = size; l.energy = e; l.color = c; o = bpy.data.objects.new("a", l); o.location = p; o.rotation_euler = (Vector(t) - Vector(p)).to_track_quat("-Z", "Y").to_euler(); bpy.context.collection.objects.link(o)
    area((-.4, .3, .5), (0, .05, 0), .15, 5, (1, .85, .65)); s.render.engine = "CYCLES"; s.cycles.samples = 24; s.cycles.use_denoising = True; s.view_settings.view_transform = "AgX"; s.view_settings.look = "AgX - Medium High Contrast"
    for nm, p, t in (("top", (-.02, -.16, .42), (-.02, .06, 0)), ("side", (-.42, .12, .16), (0, .06, 0)), ("under", (.02, .22, -.40), (-.02, .06, 0))): c = bpy.data.cameras.new("c"); c.lens = 50; o = bpy.data.objects.new("c", c); o.location = p; o.rotation_euler = (Vector(t) - Vector(p)).to_track_quat("-Z", "Y").to_euler(); bpy.context.collection.objects.link(o); s.camera = o; s.render.resolution_x = 620; s.render.resolution_y = 620; s.render.filepath = f"{OUT}/h_{nm}.png"; bpy.ops.render.render(write_still=True); say(nm)
man.view = shot; man.NAME = "hands"; man.EXTRA = dict(hand=weights); man.HAIR = False
if __name__ == "__main__": main()
