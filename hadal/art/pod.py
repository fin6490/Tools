"""HADAL's pod, modelled in Blender.  python pod.py TEXDIR OUTDIR [quick|view out.png cam...]
Named nodes hang off the game's own objects, so everything still swings, turns and tips."""
import sys, os
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../vale/art"))
from shell import *
import bake
TOP = .74
def MH(n):
    if not isinstance(n, str): return n
    d = dict(hull=dict(color=(.10, .19, .17), rough=.42, coat=.15, grime=1, bump=.05), rib=dict(color=(.055, .085, .078), rough=.45, metal=.4, grime=.9), con=dict(color=(.050, .062, .056), rough=.42, metal=.35, grime=.8), conF=dict(color=(.085, .105, .095), rough=.36, coat=.2, grime=.8),
        lock=dict(color=(.13, .19, .175), rough=.4, coat=.2, grime=1), oak=dict(color=(.105, .048, .022), rough=.34, coat=.45, grime=.7, bump=.15, bscale=18), oakD=dict(color=(.050, .024, .013), rough=.4, coat=.3, grime=.7), wool=dict(color=(.045, .13, .125), rough=.95, bump=.5, bscale=260), woolR=dict(color=(.34, .05, .035), rough=.95, bump=.5, bscale=260), tick=dict(color=(.50, .46, .36), rough=.95, bump=.2, bscale=180, grime=.4),
        felt=dict(color=(.028, .11, .082), rough=.98, bump=.35, bscale=420), verd=dict(color=(.13, .30, .26), rough=.5, metal=.3, grime=.9), iron=dict(color=(.11, .12, .115), rough=.42, metal=.85, grime=.8), tankG=dict(color=(.055, .20, .13), rough=.32, coat=.4, grime=.8), tankT=dict(color=(.04, .24, .19), rough=.28, coat=.5, grime=.6), bake=dict(color=(.012, .010, .009), rough=.18, coat=.8), amber=dict(color=(1, .62, .18), rough=.04, trans=1, alpha=.18), glassC=dict(color=(.70, .95, .95), rough=.03, trans=1, alpha=.10),
        lampH=dict(color=(0, 0, 0), emit=(1, .70, .34), k=8), cream2=dict(color=(.60, .54, .40), rough=.5, grime=.8), olive=dict(color=(.115, .125, .062), rough=.45, grime=.9), redK=dict(color=(.42, .018, .014), rough=.14, coat=1), bone=dict(color=(.62, .56, .44), rough=.4))
    if n not in d: return M(n)
    if "H_" + n in bpy.data.materials: return bpy.data.materials["H_" + n]
    m = mat("H_" + n, **d[n])
    if n in ("oak", "oakD", "felt"): grain(m, *((.55, (2.2, 26, 26)) if n != "felt" else (.30, (9, 9, 9))))
    return m
def grain(m, k, sc):
    """streaks along the wood, worn patches in the cloth: multiplied over whatever colour is there"""
    nt = m.node_tree; N = nt.nodes; p = N["Principled BSDF"]; tc = N.new("ShaderNodeTexCoord"); mp = N.new("ShaderNodeMapping"); mp.inputs["Scale"].default_value = sc; nt.links.new(tc.outputs["Object"], mp.inputs[0]); no = N.new("ShaderNodeTexNoise"); no.inputs["Detail"].default_value = 8; no.inputs["Roughness"].default_value = .62; no.inputs["Distortion"].default_value = .9; nt.links.new(mp.outputs[0], no.inputs["Vector"])
    r = N.new("ShaderNodeValToRGB"); r.color_ramp.elements[0].position = .36; r.color_ramp.elements[0].color = (1 - k, 1 - k * 1.05, 1 - k * 1.1, 1); r.color_ramp.elements[1].position = .62; nt.links.new(no.outputs[0], r.inputs[0]); mx = N.new("ShaderNodeMix"); mx.data_type = "RGBA"; mx.blend_type = "MULTIPLY"; mx.inputs[0].default_value = 1
    nt.links.new(p.inputs["Base Color"].links[0].from_socket, mx.inputs[6]) if p.inputs["Base Color"].is_linked else mx.inputs[6].__setattr__("default_value", p.inputs["Base Color"].default_value); nt.links.new(r.outputs[0], mx.inputs[7]); nt.links.new(mx.outputs[2], p.inputs["Base Color"])
def bolts(e, pts, r=.012, m="iron", n=(0, -1, 0)): [rod("bolt", p, tuple(Vector(p) + Vector(n) * r * .7), r, MH(m), e, seg=6, bevel=.001) for p in pts]
def ringpts(r, n, z=0, y=0, a0=0): return [(r * cos(a0 + 2 * pi * i / n), y, z + r * sin(a0 + 2 * pi * i / n)) for i in range(n)]
def torus(e, r, w, loc, m, axis="y", n=28): x, y, z = loc; P = [2 * pi * i / n for i in range(n)]; return tube("tor", [(x + r * cos(a), y, z + r * sin(a)) if axis == "y" else (x + r * cos(a), y + r * sin(a), z) for a in P], w, MH(m), e, res=3, cyclic=True)

# ---- the hull ----
def hull():
    X, Z0, Z1, HH = 3.2, -2.6, 4.0, 2.8; cz = (Z0 + Z1) / 2; D = Z1 - Z0
    quad((-X, -Z1, 0), (2 * X, 0, 0), (0, D, 0), "deck", "pod", 1.1); quad((-X, -Z0, HH), (2 * X, 0, 0), (0, -D, 0), "hull", "pod", 2, .5)
    quad((-X, -Z0, 0), (2 * X, 0, 0), (0, 0, HH), "hull", "pod", 2); quad((-X, -Z1, 0), (0, D, 0), (0, 0, HH), "hull", "pod", 2); quad((X, -Z0, 0), (0, -D, 0), (0, 0, HH), "hull", "pod", 2)
    # the back wall, cut for the hatch (x -1.1, y 1.05, r .52)
    for x0, x1, y0, y1 in ((X, -.58, 0, HH), (-1.62, -X, 0, HH), (-.58, -1.62, 0, .53), (-.58, -1.62, 1.57, HH)): quad((x0, -Z1, y0), (x1 - x0, 0, 0), (0, 0, y1 - y0), "hull", "pod", 2)
    V = []; F = []; n = 32
    for i in range(n):
        a = 2 * pi * i / n; c, s = cos(a), sin(a); k = .52 / max(abs(c), abs(s)); V += [(-1.1 + .50 * c, -Z1 + .001, 1.05 + .50 * s), (-1.1 + k * c, -Z1 + .001, 1.05 + k * s)]
    F = [(2 * i, 2 * ((i + 1) % n), 2 * ((i + 1) % n) + 1, 2 * i + 1) for i in range(n)]; finish(mesh("hc", V, F), MH("hull"), smooth=False)
    # frames: deep ribs with lightening holes, running up the walls and over
    e = group("ribs")
    for z in (-1.95, .35, 3.1):
        P = [(-X, 0), (-X, 2.35), (-X + .45, HH), (X - .45, HH), (X, 2.35), (X, 0)]; I = [(-X + .17, 0), (-X + .17, 2.28), (-X + .53, HH - .17), (X - .53, HH - .17), (X - .17, 2.28), (X - .17, 0)]
        for a, b, c, d in zip(P, P[1:], I, I[1:]):
            o = mesh("rib", [(a[0], -z - .045, a[1]), (b[0], -z - .045, b[1]), (d[0], -z - .045, d[1]), (c[0], -z - .045, c[1]), (a[0], -z + .045, a[1]), (b[0], -z + .045, b[1]), (d[0], -z + .045, d[1]), (c[0], -z + .045, c[1])], [(3, 2, 1, 0), (4, 5, 6, 7), (2, 3, 7, 6), (0, 1, 5, 4), (1, 2, 6, 5), (3, 0, 4, 7)], e); finish(o, MH("rib"), bevel=.008, bseg=2)
            A, B = Vector((c[0], 0, c[1])), Vector((d[0], 0, d[1])); L = (B - A).length; box("fl", (L, .15, .018), (A + B) / 2 + Vector((0, -z, 0)), MH("rib"), e, .005, rot=(0, -math.atan2(B.z - A.z, B.x - A.x), 0))
            m = max(2, int(L / .32)); nn = ((Vector((a[0], 0, a[1])) + Vector((b[0], 0, b[1]))) / 2 - (A + B) / 2).normalized()
            for i in range(m):
                p = A.lerp(B, (i + .5) / m) + nn * .085; [rod("hole", (p.x, -z + s * .046, p.z), (p.x, -z + s * .049, p.z), .036, MH("bake"), e, seg=16, bevel=0) for s in (-1, 1)]; [tube("hr", [(p.x + .038 * cos(t), -z + s * .049, p.z + .038 * sin(t)) for t in [2 * pi * j / 10 for j in range(10)]], .005, MH("rib"), e, res=2, cyclic=True, bres=1) for s in (-1, 1)]
    # stringers and rivets
    for x, ry in ((-X, 1), (X, -1)):
        for y in (.42, 1.95): box("str", (.05, D, .06), (x + ry * .025, -cz, y), MH("rib"), None, .01); [ball("rv", .011, (x + ry * .052, -(Z0 + .1 + i * .22), y), MH("iron"), seg=8) for i in range(30)]
    for z, s in ((Z0, 1), (Z1, -1)):
        for y in (.42, 1.95):
            if z == Z1 and y < 1.9: box("str", (3.6, .05, .06), (1.4, -z - s * -.0 - s * .025, y), MH("rib"), None, .01); continue
            box("str", (2 * X, .05, .06), (0, -z - s * .025, y), MH("rib"), None, .01); [ball("rv", .011, (-X + .15 + i * .22, -z - s * .052, y), MH("iron"), seg=8) for i in range(29)]
    for i in range(3): box("ang", (.4, D, .02), (0, 0, 0), MH("rib"), None, .004).location = (0, -cz, -5)
    # pipes with brackets, valves and a drip
    q = random.Random(4)
    for x, y, r, m in ((-2.2, 2.58, .055, "verd"), (-2.02, 2.63, .035, "copper"), (-1.88, 2.64, .025, "pipeR"), (2.1, 2.60, .055, "iron"), (2.27, 2.55, .032, "copper"), (-3.05, 2.18, .045, "verd"), (3.04, 2.15, .045, "copper")):
        rod("pipe", (x, -Z0, y), (x, -Z1, y), r, MH(m), None, seg=18)
        for z in (-1.4, -.2, 1.0, 2.3, 3.5): z += q.uniform(-.15, .15); rod("fl", (x, -z - .025, y), (x, -z + .025, y), r * 1.55, MH(m), None, seg=18); [rod("fb", (x + r * 1.3 * cos(a), -z - .034, y + r * 1.3 * sin(a)), (x + r * 1.3 * cos(a), -z + .034, y + r * 1.3 * sin(a)), .006, MH("iron"), None, seg=6, bevel=0) for a in [i * pi / 3 for i in range(6)]]
    for x0, z0, y0, y1, m in ((-3.12, -2.45, 0, 2.2, "verd"), (3.12, -2.3, 0, 2.15, "copper"), (-2.6, -2.52, 0, 2.6, "pipeR"), (2.45, -2.5, 0, 2.6, "iron"), (2.62, -2.52, 0, 2.6, "copper"), (3.12, 2.75, 0, 2.1, "verd")): rod("rise", (x0, -z0, y0), (x0, -z0, y1), .034, MH(m), None, seg=14); [rod("rf", (x0, -z0, y), (x0, -z0, y + .04), .052, MH(m), None, seg=14) for y in (.25, 1.1, 1.8)]
    e = group("cbl"); [tube("cb", [(-1.2 + i * .06, -Z0 - .05, HH), (-1.15 + i * .07, -Z0 - .1, 2.5 - .04 * i), (-.75, -Z0 - .2 - .03 * i, 2.35 - .05 * i), (-.6, 1.6, 2.2 - .06 * i)], .014 + .004 * (i % 3), M(("rubber", "black", "red")[i % 3]), e) for i in range(5)]
    [tube("cb", [(1.2 + i * .06, -Z0 - .05, HH), (1.1 + i * .05, -Z0 - .1, 2.4 - .06 * i), (.8, -Z0 - .2 - .03 * i, 2.1 - .08 * i), (.7, 1.6, 1.9 - .09 * i)], .014 + .003 * (i % 3), M(("black", "rubber")[i % 2]), e) for i in range(4)]
    for x, z, ry, y in ((-1.9, Z0, 0, 1.35), (2.0, Z0, 0, 1.3), (-X, -1.9, pi / 2, 1.3), (X, .85, -pi / 2, 1.2)):
        e = group("jb"); box("jb", (.34, .10, .44), (0, -.05, 0), MH("lock"), e, .02); box("jl", (.30, .02, .40), (0, -.108, 0), MH("lock"), e, .012); bolts(e, [(sx * .125, -.118, sz * .175) for sx in (-1, 1) for sz in (-1, 1)], .011); [tube("jc", [(-.08 + i * .08, -.05, .2), (-.08 + i * .09, -.05, .5), (-.06 + i * .08, -.04, .9)], .012, M("rubber"), e) for i in range(3)]; ball("jr", .014, (.09, -.12, .1), M(("led", "ledA")[z > 0]), e, seg=10); put(e, x, z, ry, y)
    # damp on the deck, and things nobody picked up
    [puddle(x, z, r, s, "water") for x, z, r, s in ((1.9, .9, .28, 3), (-1.7, .4, .20, 8), (.8, 2.8, .24, 5))]
    e = group("bucket"); loft("bk", [(0, .11, .11), (.02, .115, .115), (.25, .15, .15), (.26, .155, .155), (.25, .143, .143), (.03, .107, .107)], MH("iron"), e, seg=28); rod("bw", (0, 0, .13), (0, 0, .135), .125, M("water"), e, seg=28, bevel=0); tube("bh", [(-.15, 0, .25), (-.12, -.06, .10), (0, -.17, .04), (.12, -.06, .10), (.15, 0, .25)], .005, M("chrome"), e); put(e, 2.55, .55)

# ---- the table and what's on it ----
def table_():
    e = group("tb"); W_ = MH("oak"); DK = MH("oakD")
    for i in range(7): box("pl", (2.0, 1.6 / 7 - .004, .05), (0, .08 - .8 + 1.6 / 7 * (i + .5), TOP - .027), W_, e, .006)
    for x in (-1, 1): box("ed", (.05, 1.66, .075), (x * 1.0, .08, TOP - .03), DK, e, .014)
    for y in (-.8, .8): box("ed", (2.05, .05, .075), (0, .08 + y, TOP - .03), DK, e, .014)
    for x in (-1, 1): box("ap", (.03, 1.34, .10), (x * .88, .08, TOP - .11), DK, e, .006)
    for y in (-.66, .66): box("ap", (1.76, .03, .10), (0, .08 + y, TOP - .11), DK, e, .006)
    for x in (-.9, .9):
        for z in (.6, -.75): loft("lg", [(0, .045, .045), (.03, .055, .055), (.07, .034, .034), (.32, .046, .046), (.40, .060, .060), (.44, .040, .040), (.5, .052, .052), (.52, .05, .05), (TOP - .06, .05, .05)], DK, e, seg=18, sub=1, loc=(x, -z, 0)); rod("ft", (x, -z, 0), (x, -z, .012), .075, MH("iron"), e)
    [box("co", (.12, .12, .004), (sx * .96, .08 + sy * .765, TOP + .0088), M("brass"), e, .003) for sx in (-1, 1) for sy in (-1, 1)]; [ball("cs", .007, (sx * (.96 + dx), .08 + sy * (.765 + dy), TOP + .011), M("brass"), e, seg=8) for sx in (-1, 1) for sy in (-1, 1) for dx in (-.04, .04) for dy in (-.04, .04)]
    f = group("feltg", "felt"); box("fe", (1.06, 1.06, .004), (0, .04, TOP - .0012), MH("felt"), f, .002); [box("fr", s, l, M("brass"), e, .002) for s, l in (((1.09, .014, .006), (0, .04 - .537, TOP)), ((1.09, .014, .006), (0, .04 + .537, TOP)), ((.014, 1.09, .006), (-.537, .04, TOP)), ((.014, 1.09, .006), (.537, .04, TOP)))]
    # a mug, rings, a stub of chalk
    g = group("mug"); loft("mg", [(0, .035, .035), (.004, .038, .038), (.09, .04, .04), (.092, .038, .038), (.088, .035, .035), (.012, .033, .033)], MH("cream2"), g, seg=28); rod("tea", (0, 0, .066), (0, 0, .068), .035, MH("bake"), g, seg=24, bevel=0); tube("mh", [(.038, 0, .075), (.07, 0, .07), (.07, 0, .03), (.037, 0, .02)], .006, MH("cream2"), g); put(g, .86, .56, .6, TOP + .001)
    [tube("st", [(x + .04 * cos(a), y + .04 * sin(a), TOP + .0005) for a in [2 * pi * i / 14 for i in range(14)]], .0016, MH("bake"), e, res=3, cyclic=True, bres=0) for x, y in ((.80, -.50), (-.84, -.50))]
def props():
    # spare air tanks
    for i in range(2):
        e = group("t", f"tank{i}"); T_ = MH("tankT"); loft("b", [(0, .022, .022), (.006, .028, .028), (.15, .028, .028), (.172, .023, .023), (.184, .011, .011), (.19, .011, .011)], T_, e, seg=24, sub=1); rod("bd", (0, 0, .10), (0, 0, .12), .0288, M("brass"), e, seg=24); rod("vl", (0, 0, .188), (0, 0, .205), .008, M("chrome"), e); rod("vk", (-.016, 0, .200), (.016, 0, .200), .005, M("chrome"), e); ball("vb", .008, (.019, 0, .200), M("red"), e, seg=10); put(e, .86 + i * .075, .3 - i * .03, 0, TOP)
    # the bubble jar
    e = group("j", "jar"); G_ = MH("glassC"); loft("g", [(0, .070, .070), (.004, .084, .084), (.17, .085, .085), (.19, .075, .075), (.20, .075, .075)], G_, e, seg=36, cap=False); loft("gb", [(0, .07, .07), (.006, .08, .08), (.012, .07, .07)], M("glassB"), e, seg=30); loft("l", [(.192, .079, .079), (.196, .090, .090), (.222, .090, .090), (.228, .083, .083)], M("brass"), e, seg=36); [rod("lk", (.089 * cos(a), .089 * sin(a), .197), (.089 * cos(a), .089 * sin(a), .221), .003, M("brass"), e, seg=6, bevel=0) for a in [2 * pi * i / 30 for i in range(30)]]; ball("ln", .014, (0, 0, .236), M("brass"), e); tube("wr", [(.09, 0, .205), (.115, 0, .16), (.09, 0, .12)], .003, M("chrome"), e); tube("wb", [(.0865 * cos(a), .0865 * sin(a), .12) for a in [2 * pi * i / 16 for i in range(16)]], .003, M("chrome"), e, res=3, cyclic=True, bres=1); put(e, .66, -.36, 0, TOP, .8)
    # the O2 valve and its tank on the floor
    e = group("v", "valve"); I_ = MH("iron"); BR = M("brass"); loft("po", [(0, .055, .055), (.012, .055, .055), (.02, .026, .026), (.06, .022, .022), (.07, .034, .034), (.095, .034, .034), (.105, .016, .016), (.135, .012, .012)], BR, e, seg=24); bolts(e, [(.042 * cos(a), .042 * sin(a), .012) for a in [i * pi / 2 + .4 for i in range(4)]], .006, "iron", (0, 0, 1))
    tube("pp", [(0, 0, .035), (-.2, 0, .024), (-.50, 0, .024), (-.555, 0, .0), (-.56, 0, -.06), (-.56, 0, -.13)], .018, M("copper"), e, res=10); [rod("pf", (x, 0, .024), (x + .02, 0, .024), .027, BR, e) for x in (-.16, -.36)]; T_ = MH("tankG"); loft("tk", [(-.86, .06, .06), (-.855, .11, .11), (-.26, .11, .11), (-.20, .098, .098), (-.155, .06, .06), (-.14, .032, .032), (-.12, .03, .03)], T_, e, seg=32, sub=1, loc=(-.56, 0, 0)); [rod("tb", (-.56, 0, z), (-.56, 0, z + .03), .1125, M("brass"), e, seg=32) for z in (-.74, -.36)]; text("o2", "O2", .10, (-.56, -.1125, -.55), (pi / 2, 0, 0), MH("bone"), e); put(e, -.62, .02, 0, TOP, .85)
    w = group("vw", "valveWheel"); TL = mat("H_teal", (.03, .30, .33), .25, coat=.8, grime=.4); torus(w, .065, .010, (0, 0, 0), "iron", "z"); bpy.data.objects[-1]; [rod("sp", (0, 0, .0), (.063 * cos(a), .063 * sin(a), 0), .006, TL, w, seg=10) for a in [i * 2 * pi / 5 for i in range(5)]]; tube("wt", [(.065 * cos(a), .065 * sin(a), .001) for a in [2 * pi * i / 24 for i in range(24)]], .0135, TL, w, res=3, cyclic=True); rod("hb", (0, 0, -.01), (0, 0, .014), .015, BR, w); ball("hn", .009, (0, 0, .018), I_, w); put(w, -.62, .02, 0, TOP + .14 * .85, .85)
    # the lever that ends your turn
    e = group("lv", "leverBase"); box("b", (.13, .17, .02), (0, 0, .010), I_, e, .005); box("b2", (.10, .14, .035), (0, 0, .035), MH("olive"), e, .008); [box("ck", (.018, .10, .05), (s * .030, 0, .058), BR, e, .006) for s in (-1, 1)]; [rod("ax", (s * .042, 0, .05), (s * .030, 0, .05), .016, I_, e) for s in (-1, 1)]; tube("qd", [(.044, .055 * cos(a), .05 + .055 * sin(a)) for a in [pi * i / 10 for i in range(11)]], .004, BR, e); bolts(e, [(sx * .052, sy * .072, .02) for sx in (-1, 1) for sy in (-1, 1)], .006, "iron", (0, 0, 1)); put(e, .7, -.06, -.3, TOP)
    a = group("la", "leverArm"); rod("r", (0, 0, -.01), (0, 0, .25), .010, M("chrome"), a, r2=.008); rod("rs", (0, 0, .13), (0, 0, .15), .013, BR, a); ball("k", .031, (0, 0, .27), MH("redK"), a, seg=24); rod("kc", (0, 0, .235), (0, 0, .247), .016, BR, a); put(a, .7, -.06, -.3, TOP + .05)
    # the sonar set
    e = group("so", "sonar"); OL = MH("olive"); box("bx", (.20, .14, .15), (0, 0, .075), OL, e, .014, bseg=3); box("fc", (.185, .01, .135), (0, -.068, .076), MH("con"), e, .006); [box(n, s, l, BR, e, .003) for n, s, l in (("f1", (.166, .012, .008), (0, -.073, .139)), ("f2", (.166, .012, .008), (0, -.073, .021)), ("f3", (.008, .012, .126), (-.079, -.073, .08)), ("f4", (.008, .012, .126), (.079, -.073, .08)))]; tube("hn", [(-.06, 0, .15), (-.06, 0, .18), (.06, 0, .18), (.06, 0, .15)], .006, M("leather"), e); [rod("kn", (.1, -.03 + i * .03, .05), (.115, -.03 + i * .03, .05), .010, BR, e) for i in range(3)]; [rod("ft", (sx * .08, sy * .05, -.003), (sx * .08, sy * .05, .006), .010, M("rubber"), e) for sx in (-1, 1) for sy in (-1, 1)]; tube("cb", [(0, .07, .05), (-.05, .14, .02), (-.16, .16, .006), (-.3, .3, .006)], .005, M("rubber"), e); put(e, -.68, .27, .45, TOP, .85)
    # ballast tubes
    for side, z, m in (("mother", -.6, "brass"), ("player", -.42, "chrome")):
        e = group("bt", "tube_" + side); rod("g", (0, 0, .03), (0, 0, .355), .045, MH("glassC"), e, seg=32, bevel=0); [loft("c", [(z0, .050, .050), (z0 + .004, .056, .056), (z0 + .026, .056, .056), (z0 + .030, .050, .050)], M(m), e, seg=32) for z0 in (0, .355)]; ball("cn", .014, (0, 0, .392), M(m), e); [rod("sr", (.052 * cos(a), .052 * sin(a), .02), (.052 * cos(a), .052 * sin(a), .365), .004, M(m), e, seg=8, bevel=0) for a in (.8, 2.4, 3.9, 5.5)]; [rod("tk", (.047, -.012, .03 + i * .04), (.047, .012, .03 + i * .04), .0014, M("paper"), e, seg=5, bevel=0) for i in range(1, 8)]; put(e, -.8, z, 0, TOP, .85)
    # the air dial
    e = group("dl", "dial"); loft("r", [(-.03, .06, .06), (-.02, .085, .085), (.012, .090, .090), (.020, .086, .086), (.020, .077, .077), (.012, .076, .076)], BR, e, seg=40); rod("st", (0, 0, -.02), (0, .06, -.07), .012, I_, e); bolts(e, [(.083 * cos(a), .083 * sin(a), .018) for a in [i * pi / 3 for i in range(6)]], .005, "iron", (0, 0, 1)); put(e, -.62, -.2, 0, TOP + .03, .65); e.rotation_euler = (.6, 0, 0)

# ---- MOTHER ----
def mother():
    e = group("con"); C_ = MH("con"); F_ = MH("conF"); I_ = MH("iron"); BR = M("brass")
    box("bd", (1.5, .4, 2.8), (0, 0, 1.4), C_, e, .03); box("pl", (1.56, .46, .16), (0, 0, .08), MH("rib"), e, .02)
    for x, w in ((-.51, .30), (.51, .30)): box("pn", (w, .03, 1.75), (x, -.21, 1.32), F_, e, .02); bolts(e, [(x + sx * (w / 2 - .03), -.226, 1.32 + sz * .83) for sx in (-1, 1) for sz in (-1, 0, 1)], .011)
    box("pc", (.66, .035, .52), (0, -.21, 1.98), F_, e, .02); box("pc2", (.66, .035, .34), (0, -.21, .66), F_, e, .02); bolts(e, [(sx * .29, -.228, z) for sx in (-1, 1) for z in (.52, .80, 1.77, 2.19)], .011)
    # a great round socket for the eye, ringed in brass
    for r, w, y, m in ((.33, .045, -.20, "iron"), (.27, .030, -.225, "brass"), (.225, .022, -.25, "iron")): torus(e, r, w, (0, y, 1.22), m)
    rod("sk", (0, -.17, 1.22), (0, -.205, 1.22), .32, MH("bake"), e, seg=48); bolts(e, [(p[0], -.243, p[2]) for p in ringpts(.33, 12, 1.22, a0=.26)], .015); [tube("sc", [(.20 * cos(a), -.22, 1.22 + .20 * sin(a)), (.17 * cos(a), -.32, 1.22 + .17 * sin(a)), (.11 * cos(a + .1), -.36, 1.22 + .11 * sin(a + .1))], .010, M(("copper", "red", "black")[i % 3]), e) for i, a in enumerate([2 * pi * j / 9 for j in range(9)])]
    for i in range(6): box("vt", (.52, .02, .022), (0, -.236, .55 + i * .045), MH("bake"), e, .004, rot=(radians(25), 0, 0))
    for i in range(14): box("sp", (.012, .02, .15), (-.17 + i * .026, -.232, 1.86), MH("bake"), e, .004)
    screen(e, (.0, -.236, 2.10), .34, .13, (.0, 1, 0), 0, 1.0, .015, .02)
    # tapes and dials up the sides
    for x in (-.51, .51):
        for z in (1.98, 1.66): rod("rl", (x, -.225, z), (x, -.262, z), .10, M("chrome"), e, seg=36); rod("rt", (x, -.23, z), (x, -.255, z), .085, MH("bake"), e, seg=36); rod("rh", (x, -.26, z), (x, -.275, z), .03, BR, e); [rod("ro", (x + .062 * cos(a), -.262, z + .062 * sin(a)), (x + .062 * cos(a), -.2635, z + .062 * sin(a)), .018, MH("bake"), e, seg=14, bevel=0) for a in [2 * pi * i / 3 + z for i in range(3)]]
        tube("tp", [(x - .098, -.245, 1.98), (x - .10, -.245, 1.82), (x - .098, -.245, 1.66)], .004, MH("oakD"), e)
    for i in range(3): x = .42 + i * .09; rod("gd", (x, -.225, 1.36), (x, -.25, 1.36), .038, BR, e, seg=26); rod("gf", (x, -.25, 1.36), (x, -.2515, 1.36), .032, M("paper"), e, seg=24, bevel=0); rod("gn", (x, -.253, 1.36), (x + .02 * cos(i + .6), -.253, 1.36 + .02 * sin(i + .6)), .002, M("black"), e, seg=5, bevel=0)
    for i in range(3):
        for j in range(5): rod("sw", (.42 + i * .09, -.224, .62 + j * .11), (.42 + i * .09, -.236, .62 + j * .11), .013, BR, e); rod("sh", (.42 + i * .09, -.236, .62 + j * .11), (.42 + i * .09, -.262, .628 + j * .11 * 1), .004, M("chrome"), e)
    [ball("ld", .009, (-.62 + (i % 6) * .044, -.228, .58 + (i // 6) * .05), M(("led", "ledA", "ledR", "led", "led")[(i * 7 + i // 5) % 5]), e, seg=8) for i in range(24)]
    text("nm", "CARETAKER UNIT 7", .052, (0, -.2285, 1.735), (pi / 2, 0, 0), BR, e); text("nm2", "THALASSA HOUSING", .030, (0, -.2285, .80), (pi / 2, 0, 0), BR, e)
    [tube("hs", [(s * .74, -.05, 2.3 - i * .12), (s * (.95 + i * .05), -.05, 2.35 - i * .14), (s * (1.05 + i * .07), .3, 1.6 - i * .2), (s * (1.0 + i * .08), .6, .8), (s * (1.05 + i * .1), .9, .05)], .030 - i * .004, M(("rubber", "duct", "rubber")[i]), e) for s in (-1, 1) for i in range(3)]; put(e, 0, -1.47)
    # her eye
    e = group("lens", "lensHousing"); loft("h", [(-.09, .20, .20), (-.02, .205, .205), (.05, .175, .175), (.085, .165, .165), (.092, .15, .15), (.085, .125, .125), (.045, .112, .112), (.045, .02, .02)], I_, e, seg=56).rotation_euler = (pi / 2, 0, 0); torus(e, .158, .010, (0, -.09, 0), "brass", n=36); torus(e, .185, .012, (0, -.03, 0), "brass", n=36); bolts(e, [(p[0], -.072, p[2]) for p in ringpts(.172, 10)], .008)
    [box("lash", (.05, .11, .012), (.165 * cos(a), -.10, .165 * sin(a)), MH("con"), e, .004, rot=(0, -a + pi / 2, 0)) for a in [radians(50 + i * 20) for i in range(5)]]; box("gr", (.30, .05, .085), (0, .0, -.235), MH("con"), e, .014); [box("gs", (.26, .01, .008), (0, -.028, -.262 + i * .018), MH("bake"), e, .002) for i in range(4)]; rod("ar", (0, .06, 0), (0, .30, 0), .07, I_, e); [rod("rb", (0, .10 + i * .04, 0), (0, .12 + i * .04, 0), .085, M("rubber"), e) for i in range(4)]; put(e, 0, -1.0, 0, 1.22)
    # her arm: shoulder, upper, elbow, hand
    s = group("sh", "armShoulder"); rod("a", (0, .10, 0), (0, .02, 0), .09, I_, s, seg=30); rod("b", (0, 0, -.06), (0, 0, .06), .055, BR, s, seg=28); put(s, .32, -1.15, 0, 1.02)
    u = group("up", "armUpper"); loft("u", [(.02, .032, .042), (.10, .038, .050), (.34, .030, .036), (.47, .026, .030)], MH("bone"), u, seg=24, sub=1).rotation_euler = (pi / 2, 0, 0); [rod("pi", (x, -.07, .036), (x, -.40, .030), .008, M("chrome"), u) for x in (-.022, .022)]; rod("ps", (0, -.07, .036), (0, -.22, .034), .014, I_, u); tube("ch", [(0, 0, -.05), (.03, -.2, -.075), (0, -.45, -.04)], .008, M("red"), u); put(u, .32, -1.15, 0, 1.02)
    l = group("el", "armElbow"); rod("j", (-.042, 0, 0), (.042, 0, 0), .040, BR, l, seg=26); [rod("jc", (x, 0, 0), (x * 1.15, 0, 0), .026, I_, l) for x in (-.044, .044)]; loft("f", [(.03, .022, .030), (.10, .028, .034), (.30, .019, .022), (.42, .017, .017)], MH("bone"), l, seg=24, sub=1).rotation_euler = (pi / 2, 0, 0); tube("cc", [(0, -.04, -.03), (.02, -.2, -.05), (0, -.42, -.02)], .006, M("rubber"), l); put(l, .32, -.65, 0, 1.02)
    c = group("cl", "armClaw"); ball("w", .026, (0, .02, 0), BR, c, seg=18); box("pm", (.075, .055, .022), (0, -.018, 0), MH("bone"), c, .010, bseg=3)
    for i, x in enumerate((-.032, -.011, .011, .032)): tube("fi", [(x, -.04, 0), (x * 1.5, -.085, .010), (x * 1.7, -.115, -.012), (x * 1.6, -.128, -.034)], .0062, MH("bone"), c); [ball("fk", .0082, p, BR, c, seg=10) for p in ((x, -.045, 0), (x * 1.5, -.085, .010), (x * 1.7, -.115, -.012))]; ball("tip", .0065, (x * 1.6, -.129, -.036), M("rubber"), c, seg=10)
    tube("th", [(-.036, -.005, 0), (-.068, -.035, -.012), (-.060, -.070, -.034)], .0065, MH("bone"), c); ball("tk", .0085, (-.067, -.034, -.012), BR, c, seg=10); put(c, .32, -.19, 0, 1.02)

# ---- the room's fittings ----
def fittings():
    I_ = MH("iron"); BR = M("brass"); L_ = MH("lock"); OK = MH("oak"); DK = MH("oakD")
    # the lamp over the table: an enamelled shade on a flex
    e = group("sh", "shade"); loft("s", [(-.085, .215, .215), (-.080, .218, .218), (.0, .13, .13), (.055, .055, .055), (.075, .040, .040), (.11, .036, .036), (.115, .02, .02)], mat("H_enam", (.045, .16, .13), .2, coat=1, grime=.4), e, seg=44, solid=.004, cap=False); torus(e, .216, .005, (0, 0, -.083), "iron", "z"); rod("cp", (0, 0, .08), (0, 0, .14), .030, BR, e, seg=20); [tube("cg", [(.205 * cos(a), .205 * sin(a), -.083), (.12 * cos(a), .12 * sin(a), -.135), (0, 0, -.15)], .003, BR, e, bres=1) for a in [i * pi / 3 for i in range(6)]]; put(e, 0, .05, 0, 2.1)
    e = group("co", "cord"); rod("c", (0, 0, -.27), (0, 0, .32), .008, M("rubber"), e); loft("ro", [(.29, .03, .03), (.30, .06, .06), (.32, .06, .06)], BR, e, seg=24); put(e, 0, .05, 0, 2.48)
    # the porthole
    e = group("ph"); [torus(e, r, w, (0, y, 0), m, n=40) for r, w, y, m in ((.40, .055, -.02, "verd"), (.355, .028, -.05, "brass"), (.47, .022, -.005, "iron"))]; rod("fl", (0, .0, 0), (0, -.012, 0), .52, MH("hull"), e, seg=48); bolts(e, [(p[0], -.07, p[2]) for p in ringpts(.40, 12)], .020, "brass"); [(box("hg", (.11, .05, .07), (-.46, -.05, z), BR, e, .012), rod("hp", (-.50, -.07, z - .05), (-.50, -.07, z + .05), .013, I_, e)) for z in (-.12, .12)]; rod("dg", (.44, -.06, 0), (.56, -.09, 0), .018, BR, e); rod("dh", (.55, -.09, -.05), (.55, -.09, .05), .014, BR, e); put(e, 3.2, 1.55, -pi / 2, 1.45)
    # bunk
    e = group("bunk", "bunk"); F_ = MH("rib")
    for x in (-.36, .36):
        for y in (-.90, .90): rod("lg", (x, y, 0), (x, y, .72 if y < 0 else .98), .024, F_, e); ball("lt", .028, (x, y, .73 if y < 0 else .99), BR, e, seg=14)
    [rod("sr", (x, -.9, .46), (x, .9, .46), .022, F_, e) for x in (-.36, .36)]; [rod("er", (-.36, y, z), (.36, y, z), .016, F_, e) for y, zs in ((-.9, (.46, .62)), (.9, (.46, .7, .92))) for z in zs]; [rod("hb", (-.24 + i * .12, .9, .46), (-.24 + i * .12, .9, .92), .008, F_, e, seg=10) for i in range(5)]
    [rod("sp", (-.36, -.85 + i * .12, .455), (.36, -.85 + i * .12, .455), .004, M("steel"), e, seg=6, bevel=0) for i in range(15)]
    def soft(n, w, l, h, loc, m, f, nx=40, ny=60):
        V = []; 
        for j in range(ny + 1):
            for i in range(nx + 1): u, v = i / nx * 2 - 1, j / ny * 2 - 1; ed = (1 - abs(u) ** 7) ** .5 * (1 - abs(v) ** 9) ** .5; V.append((u * w / 2, v * l / 2, ed * h * (1 + f(u, v)) - (1 - ed) * h * .2))
        F = [(j * (nx + 1) + i, j * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i) for j in range(ny) for i in range(nx)]; o = mesh(n, V, F, e); o.location = loc; return finish(o, MH(m))
    soft("mt", .72, 1.80, .15, (0, 0, .48), "tick", lambda u, v: .05 * sin(v * 22) * (1 - abs(u)) - .10 * math.exp(-((v - .1) * 2) ** 2 - (u * 1.6) ** 2)); box("mb", (.70, 1.78, .06), (0, 0, .485), MH("tick"), e, .03)
    soft("bl", .80, 1.02, .10, (0, -.40, .575), "wool", lambda u, v: .35 * sin(u * 5 + v * 4) * .5 + .28 * sin(v * 9 - u * 3) + .2 * sin(u * 11 + v * 2)); soft("bs", .81, .13, .115, (0, .10, .572), "woolR", lambda u, v: .3 * sin(u * 5) + .2 * sin(u * 11)); soft("pi", .50, .32, .13, (0, .70, .60), "tick", lambda u, v: .12 * sin(u * 4 + 1) - .35 * math.exp(-(u * 2.2) ** 2 - (v * 2.4) ** 2))
    for s in (-1, 1): box("bd", (.02, .95, .17), (s * .405, -.41, .53), MH("wool"), e, .01)
    # a kit bag and boots under it, a shelf over
    loft("kb", [(-.28, .10, .10), (-.26, .13, .13), (.2, .14, .14), (.27, .10, .10), (.30, .05, .05)], MH("olive"), e, seg=26, sub=1, loc=(.05, .45, .15)).rotation_euler = (pi / 2, 0, .2); [(loft("bt", [(0, .045, .10, 0, -.03), (.03, .047, .105, 0, -.03), (.08, .042, .085, 0, -.015), (.12, .040, .048, 0, .03), (.24, .044, .05, 0, .035), (.245, .036, .04, 0, .035), (.14, .03, .035, 0, .035)], M("leather"), e, seg=24, sub=1, loc=(.20 + i * .11, -.62 + i * .03, 0))) for i in range(2)]; put(e, -2.75, 1.75, pi / 2)
    e = group("bsh", "bunkShelf"); box("s", (1.2, .16, .025), (0, -.08, 0), OK, e, .006); [box("sb", (.02, .14, .12), (x, -.07, -.06), I_, e, .006) for x in (-.5, .5)]; q = random.Random(6); x = -.52
    for i in range(11): w = q.uniform(.022, .045); h = q.uniform(.15, .21); box("bk", (w, .12, h), (x + w / 2, -.07, .013 + h / 2), mat("H_bk%d" % (i % 5), [(.20, .035, .03), (.04, .10, .12), (.22, .15, .06), (.05, .08, .04), (.16, .13, .10)][i % 5], .6, grime=.6), e, .003, rot=(0, .10 if i == 7 else 0, 0)); x += w + .003 + (.02 if i == 7 else 0)
    ball("gl", .07, (.16, -.08, .10), mat("H_float", (.10, .34, .30), .08, coat=1), e, seg=24); put(e, -3.2, 1.75, pi / 2, 1.62)
    # locker, its door on a hinge
    e = group("lk", "locker"); box("lb", (.55, .02, 1.9), (0, .24, .95), L_, e, .004); [box("ls", (.03, .52, 1.9), (s * .262, 0, .95), L_, e, .006) for s in (-1, 1)]; [box("lt", (.55, .52, .03), (0, 0, z), L_, e, .006) for z in (.015, 1.885)]; [box("fr", s, l, L_, e, .004) for s, l in (((.03, .02, 1.86), (-.255, -.25, .95)), ((.03, .02, 1.86), (.255, -.25, .95)))]; box("cv", (.49, .01, 1.84), (0, .22, .95), MH("bake"), e, .002); box("sf", (.49, .40, .018), (0, .02, 1.05), L_, e, .003); box("sf", (.49, .40, .018), (0, .02, 1.62), L_, e, .003); [tube("hk", [(x, .1, 1.60), (x, .04, 1.54), (x, .02, 1.57)], .005, BR, e) for x in (-.12, .1)]
    tube("ct", [(-.12, .05, 1.56), (-.16, .0, 1.5), (-.17, -.02, 1.14)], .05, MH("olive"), e); put(e, -2.9, -.9, pi / 2)
    d = group("ld", "lockerDoor"); box("p", (.50, .018, 1.80), (.25, 0, .97), L_, d, .006); box("p2", (.42, .012, .74), (.25, -.012, 1.33 - .02), L_, d, .008); box("p3", (.42, .012, .74), (.25, -.012, .51), L_, d, .008); [box("sl", (.26, .012, .016), (.25, -.022, 1.62 - i * .034), MH("bake"), d, .003, rot=(radians(30), 0, 0)) for i in range(5)]; rod("hr", (.435, -.02, .86), (.435, -.045, .86), .012, BR, d); tube("hd", [(.435, -.045, .86), (.43, -.05, .93), (.435, -.045, 1.0)], .009, BR, d); [rod("hg", (0, -.004, z), (0, -.004, z + .09), .010, I_, d) for z in (.25, .95, 1.6)]; box("np", (.14, .004, .05), (.25, -.021, 1.43), BR, d, .002); text("nt", "17", .036, (.25, -.0245, 1.43), (pi / 2, 0, 0), MH("bake"), d); box("cd", (.40, .010, .10), (.25, -.012, 1.10), MH("con"), d, .008); put(d, -2.9 + .26, -.9 + .25, pi / 2)
    # valve wall
    e = group("vv", "valves"); P_ = MH("conF"); box("pl", (1.1, .05, .70), (0, .0, 0), P_, e, .012); [box("ed", s, l, MH("rib"), e, .006) for s, l in (((1.14, .07, .03), (0, 0, .355)), ((1.14, .07, .03), (0, 0, -.355)), ((.03, .07, .72), (.555, 0, 0)), ((.03, .07, .72), (-.555, 0, 0)))]; bolts(e, [(sx * .51, -.026, sz * .31) for sx in (-1, 1) for sz in (-1, 1)], .013)
    rod("mf", (-.50, -.045, -.17), (.50, -.045, -.17), .030, M("copper"), e, seg=20)
    for i in range(4): x = -.39 + i * .26; rod("st", (x, -.02, .05), (x, -.075, .05), .017, BR, e); rod("dn", (x, -.045, -.17), (x, -.045, .05), .022, M("copper"), e); rod("cl", (x, -.045, -.02), (x, -.045, .0), .034, BR, e, seg=8); rod("c2", (x, -.045, -.175), (x, -.045, -.13), .040, BR, e, seg=20); ball("bl", .036, (x, -.045, .05), BR, e, seg=18)
    rod("gr", (0, -.02, .26), (0, -.052, .26), .098, BR, e, seg=40); rod("gf", (0, -.040, .26), (0, -.0525, .26), .088, M("paper"), e, seg=36, bevel=0); [rod("gt", (.080 * cos(a), -.053, .26 + .080 * sin(a)), (.068 * cos(a), -.053, .26 + .068 * sin(a)), .0014, M("black"), e, seg=5, bevel=0) for a in [radians(-40 + i * 13) for i in range(21)]]
    tube("pi", [(-.45, -.0, .33), (-.45, .0, .8), (-.45, .0, 1.5)], .042, MH("verd"), e); rod("pf", (-.45, 0, .36), (-.45, 0, .40), .066, MH("verd"), e); put(e, 3.16, -.85, -pi / 2, 1.25)
    for i in range(4):
        w = group("w", f"valveW{i}"); m = mat("H_vw%d" % i, [(.42, .02, .018), (.42, .28, .06), (.03, .22, .34), (.12, .24, .045)][i], .22, coat=.9, grime=.4); tube("t", [(.1 * cos(a), 0, .1 * sin(a)) for a in [2 * pi * k / 26 for k in range(26)]], .0145, m, w, res=3, cyclic=True); [tube("s", [(0, 0, 0), (.05 * cos(a), -.010, .05 * sin(a)), (.097 * cos(a), 0, .097 * sin(a))], .0085, m, w) for a in [2 * pi * k / 4 + .4 for k in range(4)]]; rod("h", (0, .02, 0), (0, -.022, 0), .020, BR, w); ball("n", .012, (0, -.024, 0), I_, w, seg=10); rod("mk", (0, -.012, .094), (0, -.017, .106), .005, MH("bone"), w, seg=8, bevel=0); v = Matrix.Rotation(-pi / 2, 3, "Z") @ Vector((-.39 + i * .26, -.07, .05)); put(w, 3.16 + v.x, -.85 - v.y, -pi / 2, 1.25 + v.z)
    # the hatch out
    e = group("ht", "hatch"); [torus(e, r, w, (0, y, 1.05), m, n=44) for r, w, y, m in ((.565, .070, -.01, "verd"), (.505, .022, -.055, "rubber"), (.66, .025, .0, "iron"))]; bolts(e, [(p[0], -.075, p[2]) for p in ringpts(.575, 16, 1.05)], .021, "iron"); [box("dg", (.10, .06, .05), (.60 * cos(a), -.06, 1.05 + .60 * sin(a)), BR, e, .012, rot=(0, -a, 0)) for a in (.5, 1.1, -.5, -1.1)]; box("lb", (.12, .06, .12), (.68, -.01, 1.6), I_, e, .014); torus(e, .038, .007, (.68, -.045, 1.6), "brass", n=16); put(e, -1.1, 3.98, pi)
    l = group("hl", "hatchLeaf"); D_ = loft("d", [(-.07, .49, .49), (-.02, .505, .505), (.0, .495, .495), (.018, .40, .40), (.05, .27, .27), (.066, .14, .14), (.070, .03, .03)], L_, l, seg=56, sub=1, loc=(.5, 0, 1.05)); D_.rotation_euler = (pi / 2, 0, 0); [box("rb", (.06, .035, .22), (.5 + .33 * cos(a), -.028, 1.05 + .33 * sin(a)), L_, l, .012, rot=(0, -a + pi / 2, 0)) for a in [2 * pi * i / 8 for i in range(8)]]; bolts(l, [(.5 + p[0], -.004, p[2]) for p in ringpts(.455, 16, 1.05)], .014, "iron")
    tube("w", [(.5 + .165 * cos(a), -.115, 1.05 + .165 * sin(a)) for a in [2 * pi * k / 28 for k in range(28)]], .017, BR, l, res=3, cyclic=True); [rod("ws", (.5, -.10, 1.05), (.5 + .163 * cos(a), -.115, 1.05 + .163 * sin(a)), .011, BR, l) for a in [2 * pi * k / 5 + .3 for k in range(5)]]; rod("wh", (.5, -.06, 1.05), (.5, -.135, 1.05), .034, I_, l, seg=20); [rod("dr", (.5 + .16 * cos(a), -.035, 1.05 + .16 * sin(a)), (.5 + .48 * cos(a), -.018, 1.05 + .48 * sin(a)), .013, I_, l) for a in [pi / 4 + i * pi / 2 for i in range(4)]]; text("wt", "KEEP SHUT", .050, (.5, -.0305, 1.37), (pi / 2 - .22, 0, 0), M("red"), l); put(l, -1.1 + .5, 3.98, pi)
    # the galley
    e = group("ga", "galley"); box("ct", (1.44, .54, .045), (0, 0, .92), OK, e, .012, bseg=3); box("cb", (1.40, .46, .80), (0, .02, .48), MH("oakD"), e, .008); box("ki", (1.36, .40, .09), (0, .03, .045), MH("bake"), e, .004)
    [(box("dr", (.42, .02, .50), (x, -.215, .34), OK, e, .012), box("di", (.30, .012, .38), (x, -.226, .34), DK, e, .010), ball("dk", .015, (x + (.15 if x < .3 else -.15), -.240, .40), BR, e, seg=14)) for x in (-.45, 0, .45)]; [(box("dw", (.42, .02, .16), (x, -.215, .73), OK, e, .012), ball("dk", .015, (x, -.235, .73), BR, e, seg=14)) for x in (-.45, .45)]; box("dv", (.42, .01, .17), (0, -.21, .73), MH("bake"), e, .004)
    box("sh", (1.42, .25, .035), (0, .12, 1.55), OK, e, .008); rod("rl", (-.70, 0, 1.60), (.70, 0, 1.60), .006, BR, e); [rod("rp", (x, 0, 1.565), (x, 0, 1.60), .006, BR, e) for x in (-.69, 0, .69)]; [box("bk", (.03, .20, .16), (x, .14, 1.46), I_, e, .01) for x in (-.6, .6)]
    # hob, kettle, sink, pans
    box("hb", (.42, .34, .03), (-.40, .02, .955), I_, e, .008); [torus(e, r, .005, (-.40 + dx, .02, .972), "bake", "z", 20) for dx in (-.10, .10) for r in (.03, .05, .07)]; K_ = M("copper"); loft("kt", [(0, .075, .075), (.01, .085, .085), (.07, .080, .080), (.11, .055, .055), (.125, .035, .035), (.13, .037, .037), (.14, .02, .02)], K_, e, seg=30, sub=1, loc=(-.50, .02, .975)); ball("kk", .011, (-.50, .02, 1.12), M("black"), e); tube("ks", [(-.42, .02, 1.02), (-.37, .02, 1.05), (-.345, .02, 1.09)], .011, K_, e); tube("kh", [(-.565, .02, 1.07), (-.56, .02, 1.16), (-.50, .02, 1.185), (-.44, .02, 1.16), (-.435, .02, 1.07)], .007, M("black"), e)
    box("sk", (.40, .34, .012), (.40, .0, .947), M("steel"), e, .005); box("si", (.32, .26, .010), (.40, .0, .9545), MH("bake"), e, .02); tube("tp", [(.40, .19, .945), (.40, .19, 1.12), (.40, .13, 1.17), (.40, .06, 1.13)], .010, M("chrome"), e); [rod("tk", (.40 + s * .06, .19, .95), (.40 + s * .06, .19, .99), .012, BR, e) for s in (-1, 1)]
    [(tube("hk", [(x, -.0, 1.53), (x, -.0, 1.49)], .004, BR, e), rod("ph", (x, .0, 1.49), (x, .0, 1.33), .008, I_, e), rod("pn", (x, .02, 1.25), (x, -.02, 1.25), .085, (K_, I_)[i % 2], e, seg=28, r2=.095)) for i, x in enumerate((-.26, -.05))]; put(e, 1.3, 3.7, pi)
def lights():
    # red: the lamp over the table. green: the room's own spill. blue: the porthole
    def a(loc, tgt, size, p, c, sy=None): return area((loc[0], -loc[1], loc[2]), (tgt[0], -tgt[1], tgt[2]), size, p, c, sy)
    a((0, .05, 2.02), (0, .05, 0), .22, 34, (1, 0, 0)); l = bpy.data.lights.new("lp", "POINT"); l.energy = 9; l.color = (1, 0, 0); l.shadow_soft_size = .05; o = link(bpy.data.objects.new("lp", l)); o.location = (0, -.05, 1.99)
    a((0, .7, 2.74), (0, .7, 0), 4.6, 26, (0, 1, 0), 4.8); a((0, -2.45, 2.2), (0, -1.0, 2.6), 1.6, 5, (0, 1, 0), .4); a((-1.1, 3.6, 1.9), (-1.1, 4.0, .9), .3, 1.6, (0, 1, 0)); a((1.3, 3.5, 2.1), (1.3, 3.75, .9), .7, 3.5, (0, 1, 0), .2)
    a((3.10, 1.55, 1.45), (0, 1.3, .7), .55, 26, (0, 0, 1))
def build(): hull(); table_(); props(); mother(); fittings(); lights(); return []
def tag(): [o.__setitem__("room", "pod") for o in bpy.data.objects]
if __name__ == "__main__":
    reset(); bake.TEX[0] = sys.argv[1]; bpy.context.scene.world.node_tree.nodes["Background"].inputs[1].default_value = 0; build(); tag(); say("built", len(bpy.data.objects))
    if "view" in sys.argv:
        for l in bpy.data.lights: l.color = {0: (1, .56, .22), 1: (.45, .85, .85), 2: (.20, .75, .9)}[max(range(3), key=lambda i: l.color[i])]
        ball("bulb", .045, (0, -.05, 2.03), MH("lampH")); shell_object(2048); i = sys.argv.index("view"); out = sys.argv[i + 1]
        for v in sys.argv[i + 2:]:
            n, *p = v.split(","); p = list(map(float, p)); shot(f"{out}_{n}.png", (p[0], -p[2], p[1]), (p[3], -p[5], p[4]), p[6] if len(p) > 6 else 22, 720, 480, 24, .6, (0, 0, 0), 0); say(n)
    else:
        bake.MIX[0] = True; quick = "quick" in sys.argv; export("pod", sys.argv[2], extra={}, **(dict(shell=1024, props=1024, spp=12) if quick else dict(shell=2048, props=2048, spp=12)))
