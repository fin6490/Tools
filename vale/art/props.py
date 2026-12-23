"""Furniture and fittings for VALE. Every prop is built at the origin facing -Y
(into the room) under an empty, then put() somewhere in game coordinates."""
from bake import *
import random
R = random.Random(17)

def M(n):
    """the material library"""
    if n in bpy.data.materials: return bpy.data.materials[n]
    d = dict(
        white=dict(color=(.72, .72, .69), rough=.25, coat=.4, grime=.8), enamel=dict(color=(.52, .60, .58), rough=.3, coat=.3, grime=.9), steel=dict(color=(.50, .52, .54), rough=.28, metal=1, grime=.6), chrome=dict(color=(.75, .77, .78), rough=.1, metal=1),
        dark=dict(color=(.035, .037, .042), rough=.4, metal=.2, grime=.4), black=dict(color=(.014, .014, .016), rough=.55), rubber=dict(color=(.02, .02, .021), rough=.8), red=dict(color=(.40, .012, .022), rough=.35, coat=.3, grime=.6), hazard=dict(color=(.62, .40, .02), rough=.45, grime=.8),
        duct=dict(color=(.30, .31, .32), rough=.42, metal=.9, grime=.8), pipeG=dict(color=(.10, .22, .13), rough=.45, grime=.9), pipeR=dict(color=(.32, .04, .035), rough=.45, grime=.9), pipeW=dict(color=(.55, .55, .52), rough=.45, grime=.9), copper=dict(color=(.62, .28, .14), rough=.35, metal=1, grime=.7),
        grey=dict(color=(.23, .25, .27), rough=.45, grime=.7), greyL=dict(color=(.42, .44, .45), rough=.42, grime=.8), teal=dict(color=(.05, .20, .20), rough=.6, grime=.5), sheet=dict(color=(.70, .71, .69), rough=.9, grime=.5, bump=.1), coat=dict(color=(.68, .68, .65), rough=.9, stain=(.13, .008, .01), grime=.4),
        water=dict(color=(.010, .018, .020), rough=.04, coat=1), skin=dict(color=(.50, .30, .23), rough=.5, grime=.3), pale=dict(color=(.46, .40, .37), rough=.4), cloth=dict(color=(.05, .055, .075), rough=.95), paper=dict(color=(.72, .69, .58), rough=.95), blood=dict(color=(.075, .003, .004), rough=.09, coat=1), flesh=dict(color=(.30, .025, .035), rough=.22, coat=1, grime=.8), vein=dict(color=(.46, .07, .09), rough=.2, coat=1),
        wood=dict(color=(.13, .05, .022), rough=.28, coat=.5, grime=.5), leather=dict(color=(.13, .014, .018), rough=.38, bump=.25, bscale=120, grime=.6), brass=dict(color=(.72, .48, .18), rough=.22, metal=1, grime=.5), cream=dict(color=(.62, .54, .40), rough=.32, coat=.4, grime=.6), leaf=dict(color=(.035, .13, .03), rough=.4, coat=.2), pot=dict(color=(.32, .12, .06), rough=.8, grime=.7), soil=dict(color=(.03, .018, .01), rough=1), bulb=dict(color=(.9, .9, .85), rough=.3), gown=dict(color=(.12, .07, .15), rough=.85, bump=.15), ice=dict(color=(.62, .74, .80), rough=.3, bump=.4, bscale=30),
        glass=dict(color=(.75, .92, .92), rough=.03, trans=1, alpha=.10), glassA=dict(color=(1, .7, .35), rough=.03, trans=1, alpha=.12), glassB=dict(color=(.5, .85, 1), rough=.05, trans=1, alpha=.14), plastic=dict(color=(.85, 1, .85), rough=.15, trans=1, alpha=.13),
        lamp=dict(color=(1, 1, 1), emit=(.90, .96, 1), k=9), lampW=dict(color=(1, 1, 1), emit=(1, .74, .42), k=9), led=dict(color=(0, 0, 0), emit=(.1, 1, .35), k=6), ledR=dict(color=(0, 0, 0), emit=(1, .03, .05), k=8), ledA=dict(color=(0, 0, 0), emit=(1, .5, .05), k=6), ledB=dict(color=(0, 0, 0), emit=(.15, .7, 1), k=6))[n]
    return mat(n, **d)
def glow(col, k, name):  # lights the bake but isn't exported: the game draws the live version
    m = mat("G_" + name, (0, 0, 0), emit=col, k=k); m["bakeonly"] = 1; return m

def group(name="g", node=None):
    e = empty(name); 
    if node: e["node"] = node
    return e
def put(e, x, z, ry=0, y=0, s=1): e.location = (x, -z, y); e.rotation_euler[2] = ry; e.scale = (s, s, s); return e
def child(e, name, loc=(0, 0, 0)): c = empty(name, loc, e); c["node"] = name; return c

def screen(e, loc, w=.6, h=.4, col=(.25, .9, .75), tilt=0, k=2.2, bezel=.03, deep=.05):
    """a monitor's housing, and a stand-in that lights the bake; the game draws the picture"""
    x, y, z = loc; r = (radians(-tilt), 0, 0)
    box("mon", (w + bezel * 2, deep, h + bezel * 2), (x, y + deep / 2 + .004, z), M("dark"), e, .012, rot=r); box("monb", (w * .5, .06, h * .5), (x, y + deep + .03, z), M("black"), e, .015, rot=r)
    o = mesh("scr", [(-w / 2, 0, -h / 2), (w / 2, 0, -h / 2), (w / 2, 0, h / 2), (-w / 2, 0, h / 2)], [(0, 1, 2, 3)], e); o.location = (x, y - .001, z); o.rotation_euler = r; o.data.materials.append(glow(col, k, "scr%02d%02d%02d" % tuple(int(c * 99) for c in col)))

def strip_light(x, z, length=1.6, on=True, warm=False, along="z", tilt=0):
    e = group("strip"); box("body", (.34, length + .1, .05), (0, 0, -.03), M("white"), e, .012); box("rim", (.30, length + .02, .02), (0, 0, -.055), M("steel"), e, .004)
    for sx in (-.07, .07): rod("tube", (sx, -length / 2 + .04, -.07), (sx, length / 2 - .04, -.07), .018, M("lampW" if warm else "lamp") if on else M("bulb"), e, seg=10, bevel=0)
    for k in range(5): box("lv", (.27, .008, .035), (0, -length / 2 + (k + .5) * length / 5, -.085), M("steel"), e, .002)
    if not on: e.rotation_euler = (radians(tilt), 0, 0)
    put(e, x, z, 0 if along == "z" else pi / 2, 3)
    if tilt: tube("dangle", [(x, -z + .5, 3), (x + .06, -z + .6, 2.8), (x - .02, -z + .5, 2.62)], .008, M("black"))
    return e

def duct(x0, z0, x1, z1, y=2.72, w=.42, h=.28):
    a, b = Vector((x0, -z0, y)), Vector((x1, -z1, y)); d = b - a; L = d.length; e = group("duct"); e.location = a; e.rotation_euler[2] = math.atan2(d.y, d.x)
    box("d", (L, w, h), (L / 2, 0, 0), M("duct"), e, .012); n = max(2, round(L / 1.5))
    for i in range(n + 1): box("fl", (.035, w + .05, h + .05), (min(L - .02, max(.02, L * i / n)), 0, 0), M("steel"), e, .005)
    for i in range(n):
        X = L * (i + .5) / n
        if i % 2 == 0:
            for k in range(5): box("gr", (.24, .012, .012), (X, -w / 2 - .004, -.06 + k * .03), M("black"), e, .003)
        for q in (-1, 1): rod("hang", (X, q * (w / 2 + .015), 0), (X, q * (w / 2 + .015), 3 - y), .006, M("steel"), e, seg=6, bevel=0)
    return e
def pipes(x0, z0, x1, z1, y=2.45, side=(1, 0), sizes=(.045, .03, .03, .02), mats=("pipeR", "pipeW", "pipeG", "copper")):
    """a bundle along a wall, with brackets"""
    a, b = Vector((x0, -z0, y)), Vector((x1, -z1, y)); d = (b - a); L = d.length; d.normalize(); o = 0
    for s, m in zip(sizes, mats):
        o += s; p = Vector((0, 0, -o)); rod("pipe", a + p, b + p, s * .9, M(m), seg=12, bevel=0); k = R.uniform(.6, 1.6)
        while k < L - .3: rod("cl", a + p + d * k, a + p + d * (k + .05), s * 1.25, M("steel"), seg=12, bevel=0); k += R.uniform(1.8, 3)
        o += s + .012
    n = max(2, int(L / 1.6))
    for i in range(n + 1): c = a + d * (L * i / n); box("br", (.03 if abs(d.y) > .5 else .025, .03, o + .06), c + Vector((side[0] * .05, side[1] * .05, -o / 2)), M("steel"), None, .004)
def cables(x0, z0, x1, z1, y=2.9, n=4, sag=.10):
    for i in range(n):
        o = (i - n / 2) * .035; P = []
        for k in range(9): t = k / 8; P.append((x0 + (x1 - x0) * t + o + R.uniform(-.02, .02), -(z0 + (z1 - z0) * t), y - abs(sin(t * pi * 4)) * sag * R.uniform(.6, 1.2)))
        tube("cab", P, .010 + .004 * (i % 2), M(("black", "rubber", "red", "black")[i % 4]), res=4, bres=2)

def vent(x, z, ry, y=.35, w=.6, h=.35):
    e = group(); box("vf", (w, .03, h), (0, 0, 0), M("greyL"), e, .006); box("vb", (w - .07, .034, h - .07), (0, -.002, 0), M("black"), e, .003)
    for k in range(6): box("vs", (w - .08, .03, .008), (0, -.012, -h / 2 + .06 + k * (h - .12) / 5), M("greyL"), e, .002, rot=(radians(35), 0, 0))
    return put(e, x, z, ry, y)
def alarm(x, z, ry, y=2.55):
    e = group(); box("ab", (.16, .05, .2), (0, 0, 0), M("dark"), e, .012); ball("al", .055, (0, -.05, 0), M("ledR"), e, scale=(1, .8, 1.1), seg=14)
    for k in range(3): tube("ag", [(-.065, -.03, -.05 + k * .05), (0, -.115, -.05 + k * .05), (.065, -.03, -.05 + k * .05)], .005, M("steel"), e, res=4)
    return put(e, x, z, ry, y)
def panel(x, z, ry, y=1.45, m="grey"):
    """a wall box with switches and a conduit"""
    e = group(); box("pb", (.34, .1, .46), (0, 0, 0), M(m), e, .012); box("pd", (.28, .02, .3), (0, -.052, .04), M("greyL"), e, .006)
    for i in range(3): rod("sw", (-.08 + i * .08, -.05, -.16), (-.08 + i * .08, -.075, -.16), .018, M("black"), e, seg=12); ball("li", .008, (-.08 + i * .08, -.06, -.115), M(("led", "ledA", "ledR")[i]), e, seg=8)
    rod("con", (0, .01, .23), (0, .01, 3 - y), .016, M("steel"), e, seg=10); return put(e, x, z, ry, y)

def door_frame(side, z0, z1, dark=False):
    """a doorway off the corridor, with its doors slid back into the wall"""
    x = side * 2; c = (z0 + z1) / 2; w = z1 - z0; e = group("frame"); S = M("brass" if dark else "steel"); W = M("wood" if dark else "white")
    for q in (-1, 1): box("jamb", (.13, .34, 2.42), (q * (w / 2 - .02), 0, 1.21), W, e, .02); box("jin", (.05, .37, 2.36), (q * (w / 2 - .10), 0, 1.18), S, e, .008); box("leaf", (.16, .055, 2.3), (q * (w / 2 - .19), .02, 1.16), M("greyL" if not dark else "wood"), e, .008)
    box("head", (w + .10, .36, .26), (0, 0, 2.5), W, e, .02); box("hin", (w - .1, .38, .05), (0, 0, 2.36), S, e, .006); box("sill", (w - .1, .3, .012), (0, 0, .008), S, e, .003); box("signb", (1.98, .05, .42), (0, -.205, 2.74), M("dark"), e, .012)
    for q in (-1, 1): box("led", (.02, .008, .5), (q * (w / 2 - .02), -.174, 1.5), M("ledA" if dark else "ledB"), e, .002)
    return put(e, x, c, -side * pi / 2)

def housing_door(x, z, ry, lit=False):
    e = group("hd"); box("fr", (1.24, .16, 2.28), (0, .06, 1.14), M("greyL"), e, .02); box("dr", (1.0, .08, 2.1), (0, -.03, 1.06), M("white"), e, .025)
    for zz in (.35, 1.02): box("pn", (.78, .02, .5), (0, -.072, zz), M("white"), e, .03)
    box("wf", (.36, .03, .42), (0, -.072, 1.6), M("steel"), e, .012); box("wg", (.27, .01, .33), (0, -.085, 1.6), M("lampW") if lit else mat("dimW", (.05, .03, .01), emit=(1, .5, .16), k=.35), e, .004)
    for k in range(3): rod("bar", (-.09 + k * .09, -.098, 1.43), (-.09 + k * .09, -.098, 1.77), .007, M("steel"), e, seg=8, bevel=0)
    rod("hw", (.38, -.07, 1.0), (.38, -.13, 1.0), .02, M("steel"), e); tube("hh", [(.38, -.13, 1.0), (.33, -.14, 1.0), (.24, -.13, .985)], .012, M("chrome"), e); box("lk", (.13, .05, .2), (.55, -.07, 1.15), M("dark"), e, .008); ball("ll", .01, (.55, -.1, 1.2), M("ledR"), e, seg=8); box("plb", (.94, .03, .26), (0, -.03, 2.42), M("dark"), e, .008)
    box("slot", (.32, .03, .05), (0, -.082, .72), M("black"), e, .006); return put(e, x, z, ry)

def tank(key, x, z, s=1, empty_=False, col=(.10, .75, .58)):
    """a specimen tank: the game floats something in it and lights the water"""
    e = group("tank"); r, h = .42, 2.0
    loft("base", [(0, r + .13, r + .13), (.05, r + .13, r + .13), (.08, r + .08, r + .08), (.17, r + .07, r + .07), (.2, r + .03, r + .03)], M("steel"), e, seg=36, sub=0, bevel=.008); loft("cap", [(h + .16, r + .03, r + .03), (h + .19, r + .07, r + .07), (h + .32, r + .07, r + .07), (h + .37, r + .02, r + .02), (h + .40, .16, .16)], M("steel"), e, seg=36, bevel=.008)
    for i in range(10): a = 2 * pi * i / 10; rod("bt", ((r + .1) * cos(a), (r + .1) * sin(a), .05), ((r + .1) * cos(a), (r + .1) * sin(a), .075), .016, M("chrome"), e, seg=6, bevel=0)
    for i in range(3): a = 2 * pi * i / 3 + pi / 2; rod("post", ((r + .04) * cos(a), (r + .04) * sin(a), .17), ((r + .04) * cos(a), (r + .04) * sin(a), h + .2), .018, M("steel"), e, seg=10)
    loft("gls", [(.2, r + .004, r + .004), (h + .17, r + .004, r + .004)], M("glass"), e, seg=36, cap=False)
    rod("ring", (0, 0, .2), (0, 0, .215), r * .9, mat("ringglow", (0, 0, 0), emit=(.15, 1, .75), k=5), e, seg=32, bevel=0)
    lp = glow(col, 1.6, "tank"); loft("wl", [(.25, .16, .16), (h, .16, .16)], lp, e, seg=10)
    tube("h1", [(.1, .1, h + .38), (.2, .3, h + .62), (.15, .42, h + .9)], .035, M("rubber"), e); tube("h2", [(-.12, .05, h + .38), (-.22, .3, h + .55), (-.2, .42, h + .9)], .024, M("red"), e)
    box("pl", (.24, .03, .13), (0, -r - .085, .125), M("dark"), e, .008, rot=(radians(-8), 0, 0)); box("pls", (.17, .01, .06), (0, -r - .103, .127), M("led"), e, .002, rot=(radians(-8), 0, 0))
    q = r * s + .1; solid(x - q, z - q, x + q, z + q); return put(e, x, z, 0, 0, s)

def figure(name, J, m, parent=None, sub=2, vox=.011):
    """a body from joints: J = {name: ((x,y,z), radius, parent joint)} skinned into one form"""
    keys = list(J); me = bpy.data.meshes.new(name); me.from_pydata([J[k][0] for k in keys], [(keys.index(J[k][2]), i) for i, k in enumerate(keys) if J[k][2]], []); o = link(bpy.data.objects.new(name, me), parent)
    s = o.modifiers.new("skin", "SKIN"); s.use_smooth_shade = True; s.branch_smoothing = .6
    for i, k in enumerate(keys): r = J[k][1]; o.data.skin_vertices[0].data[i].radius = r if isinstance(r, tuple) else (r, r); o.data.skin_vertices[0].data[i].use_root = i == 0
    if sub: q = o.modifiers.new("sub", "SUBSURF"); q.levels = q.render_levels = sub
    if vox: q = o.modifiers.new("rm", "REMESH"); q.mode = "VOXEL"; q.voxel_size = vox; q.use_smooth_shade = True; q = o.modifiers.new("sm", "CORRECTIVE_SMOOTH" if 0 else "SMOOTH"); q.factor = .5; q.iterations = 4; thin(o, .3)
    o.data.materials.append(m); return o
def body(m, parent=None, name="body", **mv):
    """a person standing with feet at 0; override any joint by keyword"""
    J = dict(pel=((0, 0, .95), (.125, .10), None), bel=((0, 0, 1.08), (.115, .09), "pel"), che=((0, -.01, 1.28), (.145, .105), "bel"), nek=((0, .015, 1.47), (.06, .055), "che"), jaw=((0, -.015, 1.56), (.062, .075), "nek"), skl=((0, 0, 1.66), (.078, .095), "jaw"), top=((0, .005, 1.73), (.045, .055), "skl"))
    for s, n in ((-1, "R"), (1, "L")):
        J["sh" + n] = ((.17 * s, .01, 1.41), .055, "che"); J["el" + n] = ((.24 * s, .03, 1.14), .040, "sh" + n); J["wr" + n] = ((.26 * s, -.02, .90), .027, "el" + n); J["ha" + n] = ((.262 * s, -.03, .82), (.022, .038), "wr" + n); J["fi" + n] = ((.262 * s, -.04, .75), (.012, .026), "ha" + n)
        J["hi" + n] = ((.09 * s, 0, .88), .085, "pel"); J["kn" + n] = ((.10 * s, -.015, .50), .054, "hi" + n); J["an" + n] = ((.10 * s, .01, .10), .034, "kn" + n); J["to" + n] = ((.105 * s, -.13, .04), (.024, .036), "an" + n)
    for k, v in mv.items(): J[k] = (v, J[k][1], J[k][2])
    return figure(name, J, m, parent)
def drape(name, w, l, hf, m, parent=None, n=44, loc=(0, 0, 0)):
    """a cloth laid over something: hf(x, y) gives the height underneath"""
    V = []; F = []; k = int(n * l / w)
    H = np.array([[hf((i / n - .5) * w, (j / k - .5) * l) for i in range(n + 1)] for j in range(k + 1)]); 
    for _ in range(5): P = np.pad(H, 1, mode="edge"); H = np.maximum(H, (P[:-2, 1:-1] + P[2:, 1:-1] + P[1:-1, :-2] + P[1:-1, 2:]) / 4 * .995)
    for j in range(k + 1):
        for i in range(n + 1): x, y = (i / n - .5) * w, (j / k - .5) * l; e = max(0, abs(i / n - .5) * 2 - .72); V.append((x * (1 - .06 * e), y, H[j, i] + .006 * sin(y * 31 + x * 17) * sin(x * 23 - y * 9) + e * .018 * sin(y * 44 + sin(y * 13) * 2)))
    for j in range(k):
        for i in range(n): a = j * (n + 1) + i; F.append((a, a + 1, a + n + 2, a + n + 1))
    o = mesh(name, V, F, parent); o.location = loc; return thin(finish(o, m), .45)
def puddle(x, z, r, seed, m="blood", y=.004, streak=0):
    q = random.Random(seed); n = 48; ph = [(q.uniform(.05, .22) / k, q.uniform(0, 6.28), k) for k in range(2, 9)]; V = [(0, 0, .006)]
    for f, zz in ((.8, .006), (.96, .004), (1, .0)):
        for i in range(n): a = 2 * pi * i / n; rr = r * f * (1 + sum(A * sin(k * a + p) for A, p, k in ph)); V.append((rr * cos(a) * (1 + streak), rr * sin(a), zz))
    F = [(0, 1 + i, 1 + (i + 1) % n) for i in range(n)] + [(1 + b * n + i, 1 + (b + 1) * n + i, 1 + (b + 1) * n + (i + 1) % n, 1 + b * n + (i + 1) % n) for b in range(2) for i in range(n)]
    o = mesh("puddle", V, F); finish(o, M(m)); o.location = (x, -z, y); o.rotation_euler[2] = q.uniform(0, 6)
    for i in range(int(7 + r * 10)): a = q.uniform(0, 6.28); d = r * q.uniform(1.2, 2.4); s = q.uniform(.008, .035); b = ball("drop", s, (x + d * cos(a), -z + d * sin(a), y), M(m), None, scale=(1, q.uniform(.6, 1), .12), seg=10)
    return o
def papers(x, z, n, spread=.8, y=.006):
    for i in range(n): b = box("paper", (.21, .297, .0012), (x + R.uniform(-spread, spread), -z + R.uniform(-spread, spread), y + i * .0014), M("paper"), None, .0002, rot=(0, 0, R.uniform(0, 6.28)))
