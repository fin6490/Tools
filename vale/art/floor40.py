"""The executive floor, where the original is kept."""
from floor2 import *
WD, BR, LE, CR = "wood", "brass", "leather", "cream"
def sofa(x, z, ry, w=1.6, m=LE):
    e = group("sofa"); L = M(m)
    box("sb", (w, .82, .22), (0, 0, .24), L, e, .05, bseg=3); n = max(1, round(w / .7)); iw = (w - .34) / n
    for i in range(n): X = -w / 2 + .17 + iw * (i + .5); box("sc", (iw - .015, .62, .16), (X, -.08, .42), L, e, .06, bseg=3); box("sk", (iw - .015, .16, .46), (X, .27, .68), L, e, .07, rot=(radians(-9), 0, 0), bseg=3); [ball("bt", .012, (X + (a - 1) * iw * .3, .188 + b * .025, .60 + b * .16), M(BR), e, seg=8) for a in range(3) for b in range(2)]
    for s in (-1, 1): loft("ar", [(-.40, .085, .10, 0, 0, 3), (-.38, .10, .12, 0, 0, 3), (.38, .10, .12, 0, 0, 3), (.40, .085, .10, 0, 0, 3)], L, e, seg=24, sub=1, loc=(s * (w / 2 - .06), 0, .52)).rotation_euler = (radians(90), 0, 0); [rod("lg", (s * (w / 2 - .12), .32 * t, .14), (s * (w / 2 - .10), .34 * t, 0), .025, M(BR), e, r2=.015) for t in (-1, 1)]
    box("bk", (w - .1, .14, .62), (0, .37, .60), L, e, .06, rot=(radians(-6), 0, 0), bseg=3); return put(e, x, z, ry)
def table(x, z, w, l, h=.75, ry=0):
    e = group("tbl"); W = M(WD); box("tt", (w, l, .055), (0, 0, h - .03), W, e, .018, bseg=3); box("ta", (w - .16, l - .16, .09), (0, 0, h - .10), W, e, .008)
    for a in (-1, 1):
        for b in (-1, 1): loft("tl", [(0, .022, .022), (.04, .032, .032), (.08, .022, .022), (h * .55, .036, .036), (h * .7, .05, .05), (h * .76, .034, .034), (h - .06, .048, .048)], W, e, seg=16, sub=1, loc=(a * (w / 2 - .11), b * (l / 2 - .11), 0))
    return put(e, x, z, ry)
def desk(x, z, ry):
    e = group("exd"); W = M(WD); box("dt", (1.65, .82, .05), (0, 0, .755), W, e, .015, bseg=3); box("dl", (1.3, .56, .008), (0, -.0, .783), mat("baize", (.03, .10, .05), .8), e, .003)
    for s in (-1, 1):
        box("dp", (.42, .72, .71), (s * .58, 0, .37), W, e, .014); [box("dd", (.36, .02, .19), (s * .58, .365, .16 + i * .215), W, e, .012) for i in range(3)]; [ball("dk", .016, (s * .58, .385, .16 + i * .215), M(BR), e, seg=10) for i in range(3)]; box("dq", (.34, .02, .54), (s * .58, -.365, .38), W, e, .02)
    box("dm", (.8, .02, .5), (0, -.3, .5), W, e, .01); screen(e, (-.32, .02, 1.07), .5, .34, (.35, 1, .35), 6); e2 = e
    rod("lb", (.5, .1, .78), (.5, .1, .80), .08, M(BR), e); tube("ls", [(.5, .1, .8), (.5, .14, 1.0), (.5, .04, 1.14)], .009, M(BR), e); sh = loft("lh", [(0, .15, .055, 0, 0, 3), (.05, .14, .05, 0, 0, 3), (.075, .10, .03, 0, 0, 3)], mat("banker", (.01, .20, .06), .1, coat=1), e, seg=24, sub=1, loc=(.5, .02, 1.10)); box("ll", (.22, .05, .008), (.5, .02, 1.10), M("lampW"), e, .002)
    [box("dpp", (.21, .3, .0025), (.12 + R.uniform(-.03, .03), .1, .79 + i * .003), M("paper"), e, .0006, rot=(0, 0, R.uniform(-.15, .15))) for i in range(9)]; tube("tp", [(.2, -.1, .82), (.25, -.3, .81), (.3, -.45, .7), (.28, -.44, .4), (.34, -.6, .02)], .004, M("paper"), e).data.extrude = .02
    solid(x - .8, z - .4, x + .8, z + .4); return put(e, x, z, ry)
def wchair(x, z, ry):
    e = group("wch"); W = M(WD); box("ws", (.46, .46, .05), (0, 0, .46), M(LE), e, .02); [rod("wl", (.19 * a, .19 * b, .45), (.2 * a, .21 * b, 0), .022, W, e, r2=.014) for a in (-1, 1) for b in (-1, 1)]; [rod("wp", (.19 * a, .20, .45), (.19 * a, .27, 1.05), .02, W, e) for a in (-1, 1)]; box("wb", (.34, .05, .42), (0, .235, .78), M(LE), e, .03, rot=(radians(-7), 0, 0), bseg=3); box("wt", (.46, .035, .07), (0, .275, 1.07), W, e, .015, rot=(radians(-7), 0, 0)); return put(e, x, z, ry)
def floor_lamp(x, z): e = group(); rod("fb", (0, 0, 0), (0, 0, .03), .15, M(BR), e, seg=28); rod("fp", (0, 0, .03), (0, 0, 1.55), .013, M(BR), e); loft("fs", [(1.42, .22, .22), (1.72, .13, .13)], mat("lshade", (.7, .5, .28), .8, emit=(1, .62, .28), k=1.1), e, seg=28, cap=False, solid=.003); ball("fbu", .04, (0, 0, 1.55), M("lampW"), e, seg=12); put(e, x, z); area((x, -z, 1.42), (x, -z, 0), .35, 14, (1, .72, .42)); return e
def picture(x, z, ry, w=.9, h=1.15, seed=1):
    q = random.Random(seed); e = group("pic"); [box("pf", ((w + .14) if i < 2 else .08, .05, .08 if i < 2 else h), ((0, 0, h / 2 + .03), (0, 0, -h / 2 - .03), (w / 2 + .03, 0, 0), (-w / 2 - .03, 0, 0))[i], M(BR), e, .018) for i in range(4)]; box("pc", (w, .02, h), (0, .01, 0), mat("canvas", (.035, .022, .015), .4, coat=.6), e, .002)
    f = body(M("cloth"), e, "sitter"); f.scale = (.95, .06, .95); f.location = (0, -.005, -1.30); ball("pface", .095, (0, -.012, .26), M("skin"), e, scale=(1, .12, 1.3)); box("pvis", (.15, .012, .035), (0, -.022, .28), M("ledR"), e, .004); return put(e, x, z, ry, 1.65)
def switch_cab(x, z, ry):
    e = group("sw"); G_ = M("grey"); box("sb", (1.16, .68, 2.55), (0, 0, 1.29), G_, e, .015)
    for s in (-1, 1): box("sd", (.52, .025, 2.2), (.27 * s, -.345, 1.32), G_, e, .012); rod("sh", (.05 * s, -.36, 1.1), (.05 * s, -.36, 1.34), .012, M("chrome"), e)
    for i in range(3): box("sm", (.18, .03, .18), (-.36 + i * .26 + .1, -.365, 2.05), M("dark"), e, .02); rod("sf", (-.36 + i * .26 + .1, -.378, 2.05), (-.36 + i * .26 + .1, -.384, 2.05), .07, M("paper"), e, seg=20); rod("sn", (-.26 + i * .26, -.387, 2.03), (-.26 + i * .26 + .04 * (i - 1), -.387, 2.10), .003, M("red"), e, seg=6, bevel=0)
    for j in range(4): [ball("sl", .011, (-.4 + i * .1, -.36, 1.75 - j * .09), M(("led", "ledR", "ledA", "ledR", "ledB")[(i * 3 + j) % 5]), e, seg=8) for i in range(4)]
    for k in range(3): box("svv", (.38, .02, .02), (.27, -.36, .5 + k * .06), M("black"), e, .004)
    tri = mesh("tri", [(-.13, 0, 0), (.13, 0, 0), (0, 0, .22)], [(0, 1, 2)], e); finish(tri, M("hazard"), solid=.004); tri.location = (-.27, -.362, .62); [tube("sc", [(-.4 + i * .16, 0, 2.55), (-.4 + i * .16, .05, 2.8), (-.45 + i * .18, .1, 3)], .035, M(("rubber", "red", "rubber", "rubber", "hazard")[i]), e) for i in range(5)]; return put(e, x, z, ry)
def plant(x, z, s, seed):
    q = random.Random(seed); e = group("plant"); loft("pp", [(0, .15, .15), (.03, .17, .17), (.27, .22, .22), (.30, .25, .25), (.36, .25, .25), (.355, .21, .21), (.30, .20, .20)], M("pot"), e, seg=28); rod("ps", (0, 0, .29), (0, 0, .30), .2, M("soil"), e)
    for i in range(11):
        a = i * 2.4; L = q.uniform(.45, .95); d = Vector((cos(a), sin(a), 0)); p = [Vector((0, 0, .3)) + d * .03, Vector((0, 0, .3 + L * .6)) + d * L * .22, Vector((0, 0, .3 + L * .85)) + d * L * .55]; tube("st", p, .007, M("leaf"), e, res=4, bres=1); n = Vector((-d.y, d.x, 0)); w = .10 * L + .03; V = []; F = []
        for k in range(6): t = k / 5; c = p[2] + d * (L * .5 * t) + Vector((0, 0, .05 * sin(t * 3.1) - .20 * t * t)); ww = w * sin(pi * min(.98, .08 + t * .92)) ** .7; V += [c - n * ww + Vector((0, 0, ww * .3)), c, c + n * ww + Vector((0, 0, ww * .3))]
        for k in range(5): F += [(k * 3, k * 3 + 1, k * 3 + 4, k * 3 + 3), (k * 3 + 1, k * 3 + 2, k * 3 + 5, k * 3 + 4)]
        finish(mesh("lf", [tuple(v) for v in V], F, e), M("leaf"), solid=.003)
    return put(e, x, z, q.uniform(0, 6), 0, s)
def dining():
    table(-6, -43.4, 1.25, 4.3); solid(-6.65, -45.6, -5.35, -41.2); [wchair(-6 + s * .92, -42 - i * 1.0, -s * pi / 2) for s in (-1, 1) for i in range(4)]; e = group(); PL = mat("china", (.78, .77, .72), .12, coat=1); loft("pl", [(0, .08, .08), (.008, .12, .12), (.02, .165, .165), (.018, .15, .15), (.008, .10, .10)], PL, e, seg=36); [rod("ct", (s, -.09, .006), (s, .1, .006), .006, M("chrome"), e, r2=.009, seg=8) for s in (-.22, .22, .25)]
    loft("gl", [(0, .035, .035), (.006, .034, .034), (.012, .005, .005), (.09, .005, .005), (.11, .03, .03), (.17, .042, .042), (.21, .036, .036)], M("glassB"), e, seg=20, loc=(.24, .2, 0)); figure("meal", dict(a=((-.05, 0, .02), .02, None), b=((0, .02, .03), .032, "a"), c=((.05, -.01, .025), .02, "b")), M("flesh"), e, vox=.006); put(e, -6, -41.65, 0, .75)
    for z in (-42.7, -44.1): e = group(); loft("cs", [(0, .07, .07), (.015, .06, .06), (.03, .015, .015), (.14, .022, .022), (.16, .012, .012), (.25, .03, .03), (.26, .03, .03)], M(BR), e, seg=20, sub=1); rod("cn", (0, 0, .26), (0, 0, .42), .012, M("paper"), e); ball("fl", .013, (0, 0, .447), mat("flame", (0, 0, 0), emit=(1, .55, .15), k=16), e, scale=(.7, .7, 1.8), seg=10); put(e, -6, z, 0, .75); area((-6, -z, 1.34), (-6, -z, 0), .12, 9, (1, .58, .24)); area((-6, -z, 1.0), (-6, -z, 3), .12, 5, (1, .58, .24))
    [pod(-6.0 + (.2 if i % 2 else -.2), -45.0 + i * .2, .83, .3) for i in range(3)]
def window40(x0, x1, z, n, y0=.3, y1=2.7):
    w = x1 - x0; [box("wv", (.09, .16, y1 - y0), (x0 + w * i / n, -z, (y0 + y1) / 2), M(BR), None, .015) for i in range(n + 1)]; [box("wh", (w + .1, .18, .1), ((x0 + x1) / 2, -z, y), M(BR), None, .015) for y in (y0, y1)]
def original():
    """someone in a dressing gown, in a great chair, wired in: the face every unit was copied from"""
    root = empty("unit"); L = M(LE); B_ = M(BR); G_ = M("gown"); S = M("pale"); J = mat("joint", (.018, .019, .022), .42, metal=.55, bump=.12, bscale=90); RU = M("rubber")
    loft("cb", [(0, .52, .48, 0, 0, 5), (.06, .54, .5, 0, 0, 5), (.10, .46, .42, 0, 0, 5), (.34, .50, .46, 0, 0, 5), (.40, .54, .50, 0, 0, 5), (.44, .50, .46, 0, 0, 5)], M(WD), root, seg=40, sub=1); box("cs", (.78, .74, .16), (0, -.04, .50), L, root, .07, bseg=3)
    b = box("ck", (.84, .20, 1.30), (0, .40, 1.05), L, root, .08, rot=(radians(-8), 0, 0), bseg=3); [box("wg", (.14, .34, .62), (.44 * s, .27, 1.38), L, root, .06, rot=(radians(-8), 0, radians(12) * s), bseg=3) for s in (-1, 1)]
    for i in range(4): [ball("bt", .014, (-.27 + j * .18, .285 + i * .028, .82 + i * .20), B_, root, seg=8) for j in range(4)]
    for s in (-1, 1): box("ca", (.17, .74, .15), (.49 * s, -.05, .74), L, root, .06, bseg=3); box("cp", (.12, .62, .26), (.49 * s, -.02, .56), L, root, .03); rod("cr", (.49 * s, -.44, .74), (.49 * s, -.40, .74), .07, B_, root); tube("cm", [(.45 * s, .45, 1.65), (.5 * s, .5, 1.2), (.52 * s, .45, .3), (.7 * s, .6, .03), (1.6 * s, .9, .03)], .045, RU, root)
    # the body: thin, old, gown fallen open at the knee
    pose = dict(pel=(0, .16, .66), bel=(0, .19, .80), che=(0, .17, 1.03), nek=(0, .12, 1.22), jaw=(0, .08, 1.30), skl=(0, .09, 1.35), top=(0, .10, 1.40))
    for s, n in ((-1, "R"), (1, "L")): pose.update({"sh" + n: (.18 * s, .17, 1.15), "el" + n: (.36 * s, .10, .90), "wr" + n: (.46 * s, -.17, .86), "ha" + n: (.475 * s, -.26, .855), "fi" + n: (.48 * s, -.345, .835), "hi" + n: (.10 * s, .12, .64), "kn" + n: (.15 * s, -.36, .66), "an" + n: (.14 * s, -.40, .18), "to" + n: (.15 * s, -.55, .10)})
    body(S, root, "obody", **pose)
    loft("gn", [(.60, .24, .24, 0, .10, 2.4), (.72, .215, .19, 0, .13, 2.4), (.86, .185, .145, 0, .17, 2.4), (1.03, .205, .145, 0, .165, 2.3), (1.15, .20, .115, 0, .165, 2.2), (1.21, .11, .085, 0, .14, 2.0)], G_, root, seg=40, cap=False, sub=1, solid=.012); tube("sash", [(.195 * cos(t * pi / 6), .155 + .16 * sin(t * pi / 6), .82 + .006 * sin(t)) for t in range(12)], .018, mat("sash", (.16, .02, .03), .7), root, cyclic=True)
    loft("skirt", [(.10, .33, .07, 0, -.47, 2.6), (.30, .30, .07, 0, -.475, 2.6), (.52, .27, .08, 0, -.47, 2.6), (.68, .25, .13, 0, -.40, 2.6), (.735, .23, .20, 0, -.22, 2.6), (.75, .21, .16, 0, -.02, 2.6)], G_, root, seg=44, cap=False, sub=1, a0=radians(-72), a1=radians(252), solid=.014)
    for s in (-1, 1): tube("lap", [(.13 * s, -.13, .66), (.16 * s, -.30, .70), (.18 * s, -.42, .66), (.19 * s, -.46, .40), (.17 * s, -.44, .30)], .088, G_, root, res=8); tube("lpl", [(.09 * s, .06, 1.20), (.05 * s, .02, 1.05), (.0, .01, .86)], .022, mat("sash", (.16, .02, .03), .7), root); loft("slp", [(0, .055, .13), (.03, .06, .135), (.07, .045, .08, 0, .03)], L, root, seg=24, sub=1, loc=(.15 * s, -.50, .0))
    for s, n in ((-1, "armR"), (1, "armL")):
        A = empty(n, (.18 * s, .17, 1.15), root); A["node"] = n; tube("sv", [(0, 0, -.01), (.10 * s, -.02, -.13), (.18 * s, -.07, -.25), (.25 * s, -.22, -.28)], .066, G_, A, res=8); rod("cuff", (.265 * s, -.30, -.285), (.262 * s, -.33, -.285), .043, B_, A); tube("iv", [(.265 * s, -.31, -.25), (.34 * s, -.20, -.05), (.36 * s, .1, .25), (.2 * s, .28, .75), (.12 * s, .2, 1.3)], .010, M("red"), A)
    H = empty("head", (0, .09, 1.36), root); H["node"] = "head"; ball("cr", .098, (0, .015, .055), S, H, scale=(.92, 1.12, 1.12)); loft("jw", [(-.105, .025, .03, 0, -.045), (-.08, .05, .055, 0, -.03), (-.03, .072, .08, 0, -.01), (.03, .082, .095, 0, 0)], S, H, seg=28, sub=1); ball("ns", .017, (0, -.105, -.005), S, H, scale=(.8, 1, 1.7)); tube("mt", [(-.028, -.085, -.055), (0, -.093, -.052), (.028, -.085, -.055)], .005, mat("lip", (.24, .10, .10), .5), H); [ball("er", .024, (.09 * s, .02, .005), S, H, scale=(.4, .8, 1.3), seg=12) for s in (-1, 1)]
    q = random.Random(9); [tube("hr", [(.07 * cos(a), .02 + .08 * sin(a), .06), (.105 * cos(a), .03 + .115 * sin(a), .0), (.11 * cos(a) + q.uniform(-.02, .02), .04 + .12 * sin(a), -.10 - q.uniform(0, .08))], .006, mat("hair", (.50, .50, .48), .7), H, res=4, bres=1) for a in [radians(-5 + i * 7) for i in range(28)]]
    loft("vb", [(.02, .098, .118, 0, .008), (.058, .099, .120, 0, .010)], M("black"), H, seg=36, cap=False, solid=-.012); v = loft("vz", [(.031, .112, .132, 0, .008), (.046, .112, .132, 0, .009)], mat("visorO", (.02, 0, 0), .2, emit=(1, .035, .06), k=16), H, seg=32, cap=False, a0=radians(-152), a1=radians(-28)); v["node"] = "visor"; t = ball("tp", .008, (.10, .04, .10), mat("tipO", (0, 0, 0), emit=(1, .2, .2), k=6), H, seg=8); t["node"] = "tip"
    loft("hal", [(.10, .115, .135, 0, .015), (.118, .12, .14, 0, .015), (.13, .11, .13, 0, .015)], B_, H, seg=36, cap=False, solid=.008); [tube("hw", [(.115 * cos(a), .015 + .135 * sin(a), .12), (.17 * cos(a), .06 + .2 * sin(a), .32), (.10 * cos(a), .16 + .08 * sin(a), .62), (.05 * cos(a), .18, 1.0)], .012 if i % 2 else .008, RU if i % 3 else M("red"), H, res=8) for i, a in enumerate([radians(i * 36) for i in range(10)])]
    # the machine over the chair: the city's reels
    z0 = 2.02; box("mb", (1.55, .30, .70), (0, .52, z0), J, root, .05, bseg=3); box("mt2", (1.62, .36, .06), (0, .52, z0 + .37), B_, root, .02); box("mt3", (1.62, .36, .06), (0, .52, z0 - .37), B_, root, .02); fr = [(-.68, .355, z0 - .29), (.68, .355, z0 - .29), (.68, .355, z0 + .29), (-.68, .355, z0 + .29)]
    [rod("mf", fr[i], fr[(i + 1) % 4], .018, B_, root) for i in range(4)]
    for c in range(4):
        for r in range(3): X = (c - 1.5) * .33; Z = z0 + (1 - r) * .185; j = loft("jr", [(-.066, .055, .055), (-.05, .068, .068), (.05, .068, .068), (.066, .055, .055)], mat("jaro", (.1, .02, .02), .1, emit=(1, .2, .1), k=1.6), root, seg=20, loc=(X, .37, Z)); j["node"] = f"jar{c}_{r}"; [rod("jc", (X, .37, Z + s * .066), (X, .37, Z + s * .078), .058, J, root, seg=18) for s in (-1, 1)]
    for s in (-1, 1): tube("mp", [(.6 * s, .6, z0 + .36), (.65 * s, .7, 2.8), (.6 * s, .8, 3.3)], .06, RU, root); rod("ms", (.62 * s, .55, z0 - .38), (.5 * s, .48, 1.45), .03, B_, root)
    return root
import unit
unit.original = lambda: setattr(unit.build, "parts", dict(root=original()))

def build():
    T = lambda low="wood", high="plaster40", split=1.15, floor="carpet", ceil="plaster40", trim=("wood", "brass"), **k: dict(low=low, high=high, split=split, floor=floor, ceil=ceil, trim=trim, **k)
    met = dict(low="metal", high="metal", split=0, floor="floor1", ceil="ceil", trim=("dark", "steel"))
    rooms({"*": T(), "decon": met, "contain": dict(met, low="plaster2", high="plaster2"), "genetics": dict(met, low="tile2", high="tile2", floor="floor2"), "incub": dict(met, low="tile1", high="tile1", floor="floor2"), "surgery": dict(met, low="tile1", high="plaster40", split=2.05, trim=("wood", "brass")), "lobby": T(split=0, low="wood", high="wood")}, lobby_hole=(.15, 11.65, .3, 2.7), windows=dict(fitting=dict(w=[(.2, 5.6, .42, 2.62)])))
    fl = []; WM = (1, .74, .44); q = random.Random(2)
    for d in DOORS: door_frame(*d, dark=True)
    e = group(); [box("lj", (.2, .4, 2.44), (s * 1.72, 0, 1.22), M(WD), e, .02) for s in (-1, 1)]; box("lh", (3.6, .42, .24), (0, 0, 2.5), M(WD), e, .02); box("lsb", (2.0, .05, .5), (0, -.23, 2.72), M("dark"), e, .012); put(e, 0, -53, 0)
    for i in range(9):   # brass pendants down the hall
        z = -1.2 - i * 6; e = group(); rod("pc", (0, 0, 3), (0, 0, 2.62), .008, M(BR), e); loft("pp", [(2.42, .20, .20), (2.44, .205, .205), (2.56, .12, .12), (2.63, .03, .03)], M(BR), e, seg=28, cap=False, solid=.004); ball("pb", .055, (0, 0, 2.46), M("lampW"), e, seg=14); put(e, 0, z); area((0, -z, 2.41), (0, -z, 0), .35, 40, WM); fl.append([0, round(z, 2)])
    for s in (-1, 1):
        for i, z in enumerate((-9.0, -16.8, -27, -30, -39.5, -51.3)):
            if s > 0 and z == -9.0: z = -8.6
            picture(s * 1.86, z, -s * pi / 2, .7, .95, i)
        for z in (-7.4 if s < 0 else -15, -19, -31.5, -42.8): e = group(); box("sp", (.1, .04, .22), (0, 0, 0), M(BR), e, .012); tube("sa", [(0, -.02, -.05), (0, -.12, -.07), (0, -.13, .02)], .009, M(BR), e); loft("ss", [(0, .05, .05), (.12, .085, .085)], mat("lshade", (.7, .5, .28), .8, emit=(1, .62, .28), k=1.1), e, seg=20, cap=False, solid=.003, loc=(0, -.13, .03)); put(e, s * 1.88, z, -s * pi / 2, 1.85); area((s * 1.70, -z, 2.0), (s * 1.86, -z, 3), .12, 5, WM)
        rod("cm", (s * 1.86, -1.9, 2.94), (s * 1.86, 52.9, 2.94), .045, M(WD), seg=12, bevel=0)
    lift(1.8, pi, False, BR); sofa(-1.42, -14.5, pi / 2, 1.5); plant(1.5, -17.2, 1.1, 5); plant(-1.5, -28.4, 1.2, 6); plant(1.5, -40, 1.1, 7); e = group(); box("lg", (1.5, .04, 1.5), (0, 0, 0), M("dark"), e, .03); put(e, -1.87, -1.2, pi / 2, 1.8)
    # waiting room
    window40(2.3, 7.7, 0, 1) if 0 else None
    for i in range(5): box("wv", (.16, .09, 2.2), (-7.95, 2.3 + i * 1.35, 1.52), M(BR), None, .015)
    for y in (.42, 2.62): box("wh", (.2, 5.5, .1), (-7.95, 5, y), M(BR), None, .015)
    for s in (-1, 1): [loft("cur", [(z_, .10 + .02 * sin(i), .13, 0, 0, 2) for z_ in (.02, .5, 1.4, 2.3, 2.8)], M("red"), None, seg=16, loc=(-7.72, 5 + s * (2.35 + i * .15), 0)) for i in range(3)]
    rod("crl", (-7.72, 2.1, 2.84), (-7.72, 7.9, 2.84), .025, M(BR)); w = mesh("wl", [(-8.2, 2.3, .45), (-8.2, 7.7, .45), (-8.2, 7.7, 2.6), (-8.2, 2.3, 2.6)], [(0, 1, 2, 3)]); w.data.materials.append(glow((.20, .32, .75), 1.5, "win40")); [sofa(-6.6, z, pi / 2) for z in (-3.2, -6.8)]; [solid(-7.1, z - .85, -6.1, z + .85) for z in (-3.2, -6.8)]; table(-5, -5, .8, 1.25, .42); solid(-5.4, -5.65, -4.6, -4.35); papers(-5, -5, 3, .2, .42); tank("tank40A", -3.4, -7.3, .9); floor_lamp(-7.3, -5.0); plant(-2.7, -2.7, 1.1, 1); lamp(-4.6, -4.4, 46, WM, (1, 1)); picture(-5, -2.14, pi, 1.2, .9, 9)
    # accounts
    [desk(x, z, r) for x, z, r in ((4.2, -9.4, pi), (8.6, -9.4, pi), (4.2, -14.6, 0))]; tank("tank40B", 9.2, -14.8, .9); [wchair(x, z, r) for x, z, r in ((4.2, -8.7, 0), (4.2, -15.3, pi))]; lamp(6, -12, 60, WM, (1.2, 1.2)); [floor_lamp(x, z) for x, z in ((9.4, -11.6), (2.6, -8.6))]; papers(5.6, -13, 14, 1.0); [cabinet(7 + i * .62, -15.6, pi, (None, 2)[i % 2], "wood") for i in range(2)]; picture(6.4, -8.14, pi, 1.1, 1.1, 11); plant(2.7, -15.3, 1.2, 2)
    # switchgear
    [switch_cab(-9.52, -18.8 - i * 1.25, pi / 2) for i in range(6)]; solid(-10, -25.7, -9.1, -18.1); [lamp(-6, z, 34, (.50, .86, 1)) for z in (-20.4, -23.8)]; [strip_light(-6, z) for z in (-20.4, -23.8)]; [tube("fc", [(-9.0, 18.6 + i * .8, .03), (-7.6 - .2 * i, 18.9 + i * .9, .03), (-5 + .3 * i, 20 + i * .8, .03), (-3.4, 19 + i * 1.1, .03), (-2.3, 21.5 + .1 * i, .03)], .03, M(("rubber", "red", "rubber", "hazard", "rubber")[i])) for i in range(5)]; duct(-9.4, -25.4, -2.6, -25.4); e = group(); box("mb", (.86, .1, .66), (0, .05, 0), M("dark"), e, .03); screen(e, (0, 0, 0), .7, .5, (.3, .8, 1)); put(e, -9.1, -19.4, pi / 2, 0, 1); e.location.z = 1.6; [cables(-9, -18.6 - i * 1.2, -2.5, -18.9 - i * 1.2, 2.92, 3) for i in range(5)]
    # private lab
    sequencer(6, -19.4, "cream", "brass", (1, .6, .15)); vat(8.8, -24.2, "brass", (1, .50, .16)); [lamp(x, -22, 36, (1, .86, .66)) for x in (4.2, 7.4)]; [strip_light(x, -22, 1.6, True, True) for x in (4.2, 7.4)]; jar_shelf(9.62, -20.6, -pi / 2, 31); solid(9.3, -21.3, 10, -19.9); sofa(3.4, -25.2, 0, 1.6); solid(2.6, -25.7, 4.2, -24.8); trolley(2.8, -23.2, pi / 2); floor_lamp(5.1, -25.4)
    # security
    e = group("mw"); box("mwb", (4.5, .12, 2.36), (0, .06, 1.43), M("dark"), e, .02)
    for r in range(4): [box("mwf", (.68, .10, .52), (-1.75 + k * .7, -.02, .6 + r * .55), M("black"), e, .02) for k in range(6)]
    put(e, -9.82, -33.75, pi / 2); g = mesh("mg", [(-9.6, 31.7, .4), (-9.6, 35.8, .4), (-9.6, 35.8, 2.5), (-9.6, 31.7, 2.5)], [(3, 2, 1, 0)]); g.data.materials.append(glow((.25, .42, 1), 1.0, "mon")); spot(-9.5, -33.75, 1.5, -5, -33.75, 1.2, 30, (.42, .56, 1), 2.0); e = group(); box("cd", (2.4, .8, .74), (0, 0, .37), M("dark"), e, .03); box("cs", (2.3, .5, .05), (0, -.06, .80), M("greyL"), e, .02, rot=(radians(10), 0, 0)); [ball("cb", .014, (-1 + i * .13, -.12 + j * .1, .815 + j * .018), M(("led", "ledR", "ledA", "ledB")[(i * 5 + j) % 4]), e, seg=8) for i in range(16) for j in range(3)]; put(e, -9.3, -36.6, pi / 2); solid(-9.8, -37.9, -8.8, -35.3); wchair(-8.2, -36.6, -pi / 2); strip_light(-5, -34, 1.6, False); lamp(-5, -34, 7, (.6, .7, 1)); [cabinet(-3.2 - i * .62, -37.6, pi, None) for i in range(2)]
    # greenhouse
    [plant(3.2 + (i % 3) * .85, -36.8 - (i // 3) * .8, .9, 40 + i) for i in range(6)]; solid(2.9, -38, 5.3, -36.4); [plant(9.3, -31 - i * .9, 1.2, 50 + i) for i in range(4)]; solid(9.0, -34.2, 10, -30.4); splicer(6, -31, "brass", "cream"); e = group(); box("rb", (.9, 1.5, .06), (0, 0, .95), M(WD), e, .015); [rod("rl", (.38 * a, .66 * b, 0), (.38 * a, .66 * b, .93), .03, M(WD), e) for a in (-1, 1) for b in (-1, 1)]; put(e, 9.3, -36.4); [pod(9.2, -36.9 + i * .5, 1.24) for i in range(3)]; solid(8.7, -37.2, 10, -35.6); [strip_light(x, z, 1.6, True, along="x") for x, z in ((4.2, -36.6), (7.4, -33.6))]; [lamp(x, z, 44, (.86, 1, .62), (1.6, .3)) for x, z in ((4.2, -36.6), (7.4, -33.6))]
    for i in range(12): s = q.uniform(2.3, 9.7); tube("vn", [(s, 37.75, 3), (s + q.uniform(-.3, .3), 37.7, 2.2), (s + q.uniform(-.5, .5), 37.72, 1.4), (s + q.uniform(-.6, .6), 37.68, q.uniform(.2, 1))], .012, M("leaf"), res=6)
    # dining room, infirmary
    dining(); tank("tank40C", -9.2, -49.0, .9); lamp(-6, -46.6, 26, WM, (1, 1)); floor_lamp(-9.4, -42.7); [picture(-9.84, z, pi / 2, 1.0, 1.3, 60 + i) for i, z in enumerate((-44.6, -46.8))]; e = group(); box("sbd", (2.0, .5, .9), (0, 0, .45), M(WD), e, .02); [ball("sk", .02, (-.6 + i * .4, -.26, .6), M(BR), e, seg=8) for i in range(4)]; put(e, -5, -49.55, pi); solid(-6, -50, -4, -49.2); plant(-2.8, -49.3, 1.2, 8)
    op_table(6, -44.2, LE, BR); surgical_lamp(6, -44.2, 0); lamp(6, -44.2, 66, (1, .93, .80), (.5, .5), 1.95); med_cabinet(9.6, -48.8, -pi / 2); specimen_tray(6, -44.5, .93); trolley(7.3, -43.9, .2); iv(4.9, -43.4); [strip_light(x, -47.6, 1.4, True, True) for x in (4.4, 7.6)]; [lamp(x, -47.6, 22, (1, .86, .66)) for x in (4.4, 7.6)]; bed(3.2, -48.9, 0, True); sofa(5.6, -49.4, 0, 1.5); solid(4.8, -50, 6.4, -49)
    # the chair, and the city behind it
    window40(-5.85, 5.75, -64.95, 8); w = mesh("cl", [(-5.8, 65.4, .3), (5.8, 65.4, .3), (5.8, 65.4, 2.7), (-5.8, 65.4, 2.7)], [(0, 1, 2, 3)]); w.data.materials.append(glow((.22, .36, .90), 1.8, "city")); lamp(0, -63.6, 60, (.42, .56, 1), (9, .4), 2.6); lamp(0, -57.8, 46, (1, .70, .52), (.8, .8)); spot(.9, -56.6, 2.5, 0, -59.8, 1.5, 46, (1, .84, .70), .25); [spot(s * 2.6, -57.2, 2.6, 0, -60, 1.1, 20, (1, .25, .22), .3) for s in (-1, 1)]; loft("dais", [(0, 1.7, 1.7), (.05, 1.7, 1.7), (.055, 1.66, 1.66)], M(WD), None, seg=64, loc=(0, 60, -.045)); loft("cm", [(2.86, 1.0, 1.0), (2.92, 1.05, 1.05), (3, 1.05, 1.05)], M(BR), None, seg=48, loc=(0, 60.6, 0)); [tube("cc", [(cos(a) * .8, 60.6 + sin(a) * .8, 2.9), (cos(a) * 1.6, 60.6 + sin(a) * 1.5, 2.75), (cos(a) * 3.2, 60.6 + sin(a) * 2.4, 2.9), (cos(a) * 5.6, 60.6 + sin(a) * 3.6, 2.95)], .04, M("rubber")) for a in [i * 2 * pi / 11 for i in range(11)]]
    [tube("fc", [(s * .7, 60.4, .03), (s * 1.6, 61.2 + i * .2, .03), (s * 3.4, 60.4 + i * .9, .03), (s * 5.8, 59 + i * 1.6, .03)], .035, M("rubber")) for s in (-1, 1) for i in range(3)]; [plant(s * 5.2, -54, 1.2, 80 + s) for s in (-1, 1)]; [picture(s * 5.84, -58, -s * pi / 2, 1.1, 1.4, 70) for s in (-1, 1)]
    return fl
FACE = dict(accountant=(6.6, -12, -pi / 2, 1), linesman=(-6.6, -22, pi / 2, 1), nightwatch=(-6.6, -34, pi / 2, 1), butler=(-6.6, -46, pi / 2, 1), original=(0, -60, 0, 1.25))
