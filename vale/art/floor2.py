"""Genetics: the breeding programme's own floor."""
from floor1 import *
def pod(x, z, y, s=1, hatch=False):
    e = group("pod"); eg = mat("podm", (.32, .10, .015), .18, coat=1, emit=(1, .34, .05), k=.55); loft("pd", [(-.26, .04, .04), (-.20, .13, .13), (-.04, .19, .19), (.10, .17, .17), (.22, .09, .09), (.27, .03, .03)], eg, e, seg=20, sub=1)
    for i in range(5): a = 2 * pi * i / 5 + x; tube("pv", [(.05 * cos(a), .05 * sin(a), -.25), (.175 * cos(a + .2), .175 * sin(a + .2), -.08), (.17 * cos(a - .1), .17 * sin(a - .1), .09), (.04 * cos(a), .04 * sin(a), .25)], .008, M("vein"), e, res=4, bres=1)
    loft("pc", [(-.30, .14, .14), (-.27, .16, .16), (-.18, .10, .10)], M("steel"), e, seg=20); return put(e, x, z, R.uniform(0, 6), y, s)
def freezer(x, z, ry):
    e = group("frz"); box("fb", (1.16, .66, 2.2), (0, 0, 1.12), M("greyL"), e, .03); box("fd", (1.0, .05, 1.86), (0, -.34, 1.22), M("white"), e, .025); box("fw", (.56, .03, 1.3), (0, -.365, 1.36), M("dark"), e, .04); box("fg", (.48, .02, 1.22), (0, -.378, 1.36), mat("frost", (.10, .22, .28), .35, emit=(.30, .75, 1), k=.7), e, .03); tube("fh", [(.40, -.37, 1.0), (.40, -.43, 1.05), (.40, -.43, 1.4), (.40, -.37, 1.45)], .015, M("chrome"), e)
    for i in range(3): figure("ff", dict(a=((-.12 + i * .11, -.38, .95 + i * .2), .03, None), b=((-.10 + i * .11, -.385, 1.05 + i * .2), .045, "a"), c=((-.13 + i * .11, -.38, 1.13 + i * .2), .02, "b")), M("black"), e, sub=1, vox=0).scale = (1, 1, 1)
    for i in range(9): X = -.5 + i * .125; L = R.uniform(.06, .22); rod("fi", (X, -.345, 2.17), (X, -.35, 2.17 - L), .016, M("ice"), e, r2=.002, seg=8, bevel=0)
    box("fl", (.10, .012, .03), (-.38, -.372, 2.0), M("ledB"), e, .003); return put(e, x, z, ry)
def sequencer(x, z, body_m="white", trim="steel", col=(.1, 1, .8)):
    e = group("seq"); W, S = M(body_m), M(trim); loft("qb", [(0, 1.02, .36, 0, 0, 7), (.08, 1.04, .38, 0, 0, 7), (.1, 1.08, .42, 0, 0, 7), (.92, 1.10, .44, 0, 0, 7), (1.0, 1.04, .38, 0, 0, 7)], W, e, seg=60, bevel=.006); loft("qp", [(1.0, .22, .22), (1.06, .22, .22), (1.10, .12, .12), (1.3, .09, .09)], S, e, seg=32, bevel=.005)
    c = child(e, "seqRing", (0, 0, 1.68)); g = mat("seqg" + trim, (0, 0, 0), .2, emit=col, k=5)
    for r, t, m, tilt in ((.42, .045, S, 0), (.42, .014, g, 0), (.31, .028, S, 70), (.22, .02, S, -40)): o = tube("rg", [(r * cos(2 * pi * i / 16), (.05 if m is g else 0) + 0, r * sin(2 * pi * i / 16)) for i in range(16)], t, m, c, cyclic=True, res=3); o.rotation_euler = (radians(tilt), 0, radians(tilt * .4))
    for i in range(12): a = 2 * pi * i / 12; box("rk", (.05, .10, .05), (.46 * cos(a), 0, .46 * sin(a)), S, c, .008, rot=(0, -a, 0))
    n = 26   # a double helix standing in the ring
    for s in (0, pi): tube("hx", [(.075 * cos(i * .55 + s), .075 * sin(i * .55 + s), -.30 + i * .6 / n) for i in range(n + 1)], .010, g if s else M("chrome"), c, res=3)
    [rod("hr", (.075 * cos(i * .55), .075 * sin(i * .55), -.30 + i * .6 / n), (-.075 * cos(i * .55), -.075 * sin(i * .55), -.30 + i * .6 / n), .005, S, c, seg=6, bevel=0) for i in range(1, n, 2)]
    for s in (-1, 1): box("qs", (.5, .3, .04), (.68 * s, -.08, 1.03), M("dark"), e, .01, rot=(radians(12), 0, 0)); [ball("qk", .013, (.52 * s + i * .08 * s, -.15 + j * .08, 1.045 + j * .016), M(("led", "ledB", "ledA")[(i + j) % 3]), e, seg=8) for i in range(5) for j in range(2)]
    solid(x - 1.2, z - .55, x + 1.2, z + .55); return put(e, x, z, pi)
def jar_shelf(x, z, ry, seed, w=1.3):
    q = random.Random(seed); e = group("js"); S = M("grey")
    for s in (-1, 1): box("jp", (.04, .46, 2.3), (s * w / 2, 0, 1.15), S, e, .006)
    box("jb", (w, .02, 2.2), (0, .22, 1.15), M("dark"), e, .004)
    for r in range(4):
        z_ = .16 + r * .56; box("jh", (w, .46, .03), (0, 0, z_), S, e, .006); X = -w / 2 + .16
        while X < w / 2 - .12:
            rr = q.uniform(.08, .125); h = q.uniform(.22, .40); c = q.choice(((.36, .42, .14), (.42, .26, .06), (.12, .34, .26))); lm = mat("jl%d" % int(c[0] * 100), tuple(v * .35 for v in c), .1, coat=1, emit=c, k=.35); y = q.uniform(-.08, .02)
            loft("jr", [(0, rr * .92, rr * .92), (.02, rr, rr), (h * .86, rr, rr), (h, rr * .72, rr * .72)], lm, e, seg=18, loc=(X, y, z_ + .016)); rod("jc", (X, y, z_ + .016 + h), (X, y, z_ + .05 + h), rr * .78, M("dark"), e, seg=16); k = q.uniform(.4, .75); figure("jt", dict(a=((X - rr * .3, y - rr * .92, z_ + h * .25), rr * .22, None), b=((X + rr * .2, y - rr * .97, z_ + h * .45), rr * .34, "a"), c=((X - rr * .2, y - rr * .92, z_ + h * k), rr * .16, "b")), M("black"), e, sub=1, vox=0); X += rr * 2 + q.uniform(.03, .09)
    return put(e, x, z, ry)
def bed(x, z, ry=0, lump=True):
    e = group("bed"); S = M("chrome")
    for s in (-1, 1): tube("bh", [(-.38, .84 * s, 0), (-.38, .84 * s, .8 + .12 * s), (.38, .84 * s, .8 + .12 * s), (.38, .84 * s, 0)], .018, S, e); [rod("bb", (-.24 + i * .12, .84 * s, .42), (-.24 + i * .12, .84 * s, .8 + .12 * s), .009, S, e, seg=8, bevel=0) for i in range(5)]
    box("bf", (.78, 1.66, .06), (0, 0, .40), M("greyL"), e, .01); box("bm", (.74, 1.6, .15), (0, 0, .50), M("sheet"), e, .05, bseg=3); loft("pl", [(0, .27, .15, 0, 0, 4), (.05, .30, .18, 0, 0, 4), (.10, .25, .13, 0, 0, 4)], M("sheet"), e, seg=28, sub=1, loc=(0, .62, .575))
    if lump:
        def h(X, Y):
            t = lambda cx, cy, rx, ry_, z_: z_ * max(0, 1 - ((X - cx) / rx) ** 2 - ((Y - cy) / ry_) ** 2) ** .5
            return max(0, t(0, .60, .12, .15, .23), t(0, .20, .25, .34, .21), t(.02, -.12, .22, .26, .19), t(.06, -.42, .14, .30, .17), t(-.05, -.60, .10, .2, .13)) + (-.24 if abs(X) > .385 else 0)
        drape("sheet", .94, 1.5, h, M("sheet"), e, loc=(0, 0, .585)); tube("bt", [(.2, .45, .8), (.45, .55, .9), (.5, .8, 1.2), (.4, .9, 1.7)], .007, M("red"), e)
    solid(x - .45, z - .85, x + .45, z + .85); return put(e, x, z, ry)
def curtain(x, z0, z1, n):
    for i in range(n): t = (i + .5) / n; zz = z0 + (z1 - z0) * t; V = [(R.uniform(-.02, .02), (j / 3 - .5) * .25, y) for y in (.05, 2.32) for j in range(4)]; o = mesh("cur", V, [(j, j + 1, j + 5, j + 4) for j in range(3)]); o.location = (x + (i % 2) * .02, -zz, 0); finish(o, M("plastic"))
    rod("crl", (x, -z0, 2.34), (x, -z1, 2.34), .02, M("steel"))
def whiteboard(x, z, ry, w=2.0, h=1.25): e = group(); box("wb", (w + .1, .04, h + .1), (0, .03, 0), M("steel"), e, .012); box("wt", (w * .8, .08, .02), (0, -.03, -h / 2 - .06), M("steel"), e, .005); [rod("pn", (-.4 + i * .2, -.04, -h / 2 - .04), (-.28 + i * .2, -.04, -h / 2 - .04), .009, M(("red", "black", "ledB")[i]), e, seg=8) for i in range(3)]; return put(e, x, z, ry, 1.6)

def build():
    T = lambda low, high="plaster2", split=2.05, floor="floor2", ceil="ceil", trim=("dark", "steel"), **k: dict(low=low, high=high, split=split, floor=floor, ceil=ceil, trim=trim, **k)
    rooms({"*": T("tile2"), "reception": T("metal", "metal", 0, floor="floor1"), "decon": T("plaster2", split=0), "fitting": T("metal", "plaster2", floor="floor1"), "contain": T("tile1", "tile1", 0), "genetics": T("tile2", "tile2", 0), "records": T("plaster1", split=0), "surgery": T("tile1", "plaster1"), "lobby": T("tile2", "plaster2")}, windows=dict(fitting=dict(w=[(.2, 5.6, .42, 2.62)])))
    fl = corridor(23, col=(.74, 1, .94), acc=(1, .5, .05)); lift(1.8, pi, False); puddle(-.7, -12, .4, 41, "vein"); puddle(.9, -30, .5, 42, streak=.5); gurney(-1.25, -28.2); iv(-1.5, -27); boxes(1.5, -16.8, 2, 44); trolley(1.4, -41.6, pi / 2); papers(0, -20, 5); [pod(1.62, -26 - i * .42, .3 + .15 * (i % 2), .75) for i in range(2)]
    # observation: a thick window into the stock tank
    for s in (-1, 1): box("wf", (.30, .22, 2.6), (-7.86, 5 + s * 2.78, 1.5), M("steel"), None, .03)
    for y in (.38, 2.66): box("wf", (.30, 5.7, .22), (-7.86, 5, y), M("steel"), None, .03)
    for i in range(16): [rod("wb", (-7.72, 5 - 2.6 + i * .347, y), (-7.68, 5 - 2.6 + i * .347, y), .03, M("chrome"), None, seg=6) for y in (.38, 2.66)]
    for s in (-1, 1): box("wm", (.12, .10, 2.2), (-7.92, 5 + s * .95, 1.5), M("steel"), None, .02)
    q = mesh("wl", [(-7.98, 2.3, .45), (-7.98, 7.7, .45), (-7.98, 7.7, 2.6), (-7.98, 2.3, 2.6)], [(0, 1, 2, 3)]); q.data.materials.append(glow((.07, .55, .80), 3.0, "win")); lamp(-7.3, -5, 26, (.25, .8, 1), (.2, 4), 2.5)
    for z in (-3.6, -6.4): e = group("bench"); box("bs", (1.6, .42, .06), (0, 0, .43), M("teal"), e, .025); [box("bl", (.06, .36, .4), (.62 * s, 0, .2), M("steel"), e, .01) for s in (-1, 1)]; put(e, -5.6, z); solid(-6.4, z - .22, -4.8, z + .22)
    tank("tank2A", -4.4, -7.3); strip_light(-4, -3.2, 1.2); lamp(-4, -3.2, 14, (.8, 1, 1)); panel(-3.2, -2.14, pi); iv(-2.7, -7.4)
    # cold store
    [freezer(9.52, -9.6 - i * 1.3, -pi / 2) for i in range(5)]; solid(9.1, -15.6, 10, -8.9); tank("tank2B", 8.0, -8.75); [lamp(x, z, 30, (.62, .88, 1), (1.6, .3)) for x, z in ((4.4, -10.4), (7.4, -13.8))]; [strip_light(x, z, 1.6, True, along="x") for x, z in ((4.4, -10.4), (7.4, -13.8))]; duct(2.7, -15.6, 9, -15.6); [rod("ic", (R.uniform(2.6, 9), 15.4 + R.uniform(-.1, .1), 2.6), (R.uniform(2.6, 9), 15.45, 2.3), .001, M("ice")) for _ in ()]
    for i in range(26): x = 2.8 + i * .24; L = R.uniform(.08, .34); rod("ic", (x, 15.4 + R.uniform(-.12, .12), 2.60), (x, 15.4, 2.60 - L), .018, M("ice"), r2=.002, seg=8, bevel=0)
    for i in range(6): e = group(); loft("snow", [(0, .5, .3, 0, 0, 2), (.03, .42, .24, 0, 0, 2), (.05, .15, .1, 0, 0, 2)], M("ice"), e, seg=24, sub=1); put(e, (2.5, 9.0, 6.6, 3.3, 8.9, 4.9)[i], (-15.5, -15.6, -8.4, -8.5, -9.0, -15.6)[i], i, 0, R.uniform(.7, 1.3))
    boxes(3, -9.0, 2, 51); gurney(3.0, -14.6)
    # hatchery
    e = group("rack"); 
    for r in range(3): box("rs", (7.3, .95, .04), (0, 0, .42 + r * .78), M("steel"), e, .008)
    for i in range(5): [rod("rp", (-3.6 + i * 1.8, s * .45, 0), (-3.6 + i * 1.8, s * .45, 2.6), .025, M("steel"), e) for s in (-1, 1)]
    put(e, -9.2, -22.6, pi / 2)
    for r in range(3):
        for i in range(12):
            if not (r < 2 and i < 1): pod(-9.2 + R.uniform(-.16, .22), -19.5 - i * .57, .76 + r * .78, R.uniform(.72, 1.0))
    e = group("hatch"); box("hb", (.9, .8, 1.25), (0, .1, .63), M("dark"), e, .03); box("hd", (.7, .04, .62), (0, -.31, .5), M("steel"), e, .03); screen(e, (0, -.33, 1.02), .6, .3, (1, .6, .25)); put(e, -9.0, -19.0, pi / 2); solid(-10, -26, -8.55, -18.4)
    [lamp(-6, z, 60, (1, .62, .28)) for z in (-20.4, -23.8)]; [spot(-8.35, z, 1.5, -5.5, z, .9, 26, (1, .45, .12), .9) for z in (-20.4, -22.4, -24.4)]; [strip_light(-6, z, 1.6, True, True) for z in (-20.4, -23.8)]; [pod(-2.6, -25.3 + i * .5, .3, .9) for i in range(3)]; puddle(-7.8, -24.5, .6, 61, "vein"); trolley(-3.2, -19.0); pipes(-2.6, -25.7, -9.6, -25.7, 2.6, (0, -1))
    # sequencing
    sequencer(6, -19.4); vat(8.8, -24.2, who=True); [lamp(x, -22, 34, (.66, 1, .92)) for x in (4.2, 7.4)]; [strip_light(x, -22) for x in (4.2, 7.4)]; cabinet(4.4, -25.55, pi, None, "greyL"); cabinet(5.05, -25.55, pi, 1, "greyL"); solid(4.05, -25.9, 5.4, -25.2); duct(2.6, -25.2, 7.6, -25.2); trolley(2.8, -24.2, pi / 2); e = group(); screen(e, (0, 0, 1.75), .9, .5); put(e, 6, -18.16, pi); jar_shelf(9.62, -20.6, -pi / 2, 3); solid(9.3, -21.3, 10, -19.9)
    # quarantine
    curtain(-2.45, -32.8, -35.2, 10); tank("tank2C", -9.1, -31, 1.25); tank("y1", -9.2, -35.4, 1.1, col=(.3, 1, .15)); tank("y2", -9.2, -37, 1.1, col=(.3, 1, .15)); lamp(-5.5, -34, 34, (.86, 1, .52)); strip_light(-5.5, -34); [box("hz", (.12, .5, .006), (-8.1, 30.6 + i * .8, .003), M("hazard"), None, .001) for i in range(10)]; puddle(-4.6, -36.6, .7, 71, "pipeG"); alarm(-2.14, -31.4, -pi / 2); spot(-2.4, -31.4, 2.5, -5, -32, 0, 10, (1, .5, .05), .15); boxes(-2.8, -37.3, 2, 72); [cylinder_tank(-3.0 - i * .5, -30.45, .17, 1.4, ("hazard", "pipeG")[i % 2]) for i in range(4)]; solid(-4.8, -30.7, -2.7, -30.1); gurney(-6.8, -36.9, True, pi / 2)
    # splicing
    splicer(6, -31); whiteboard(9.84, -35.5, -pi / 2); lamp(6, -33, 42); strip_light(6, -33, along="x"); op_table(5.2, -36.2); surgical_lamp(5.2, -36.2, pi); lamp(5.2, -36.2, 40, (1, .95, .86), (.5, .5), 1.95); trolley(6.4, -36.4, .3); specimen_tray(5.2, -36.5, .93); jar_shelf(9.62, -31.8, -pi / 2, 5); solid(9.3, -32.5, 10, -31.1); iv(4.2, -35.4); puddle(5.6, -37.3, .35, 73)
    # archive
    [jar_shelf(-9.62, -45.1 - i * 1.34, pi / 2, 10 + i) for i in range(4)]; solid(-10, -50, -9.3, -44.4); [jar_shelf(-7.6 + i * 1.34, -49.62, pi, 20 + i) for i in range(3)]; solid(-8.4, -50, -4.2, -49.3); terminal(-9.4, -43, pi / 2); solid(-9.8, -43.45, -8.95, -42.55); [lamp(-6, z, 26, (.92, .90, 1)) for z in (-44, -48)]; strip_light(-6, -44); strip_light(-6, -48); papers(-7.8, -46, 10); boxes(-2.8, -42.8, 3, 74); boxes(-3.1, -49, 2, 75)
    # dormitory
    [bed(x, z, 0 if z < -46 else pi) for x, z in ((3.2, -43.1), (4.8, -43.1), (3.2, -49.0), (4.8, -49.0), (6.4, -49.0))]; op_table(6.6, -44.2); surgical_lamp(6.6, -44.2, 0); lamp(6.6, -44.2, 50, (1, .95, .86), (.5, .5), 1.95); med_cabinet(9.6, -48.8, -pi / 2); [strip_light(x, -46.4, 1.4, x > 5) for x in (3.8, 7.6)]; lamp(7.6, -46.4, 22); lamp(3.8, -46.0, 7, (.6, .8, 1)); iv(4.0, -48.3); iv(7.2, -48.4, 1, "clear"); trolley(8.0, -43.7, .2)
    # lobby
    lift(); [lamp(x, -59, 60, (.34, 1, .68), (.4, 2.4)) for x in (-3.4, 3.4)]; lamp(0, -59, 40, (.9, 1, .95), (1, 1)); lamp(0, -63.4, 30, (.9, 1, .97), (1.6, .3)); strip_light(0, -63.4, 1.6, along="x")
    for s in (-1, 1):
        for z in (-55.5, -59, -62.5): e = group(); box("col", (.34, .5, 3), (0, 0, 1.5), M("greyL"), e, .03); box("cl", (.04, .02, 2.2), (0, -.255, 1.4), M("led"), e, .003); put(e, s * 5.7, z, -s * pi / 2)
        e = group(); box("lg", (2.0, .04, 2.0), (0, 0, 0), M("dark"), e, .03); put(e, s * 3.6, -64.85, 0, 1.8); duct(s * 4.6, -53.6, s * 4.6, -64.6)
    bark = mat("bark", (.085, .05, .028), .85, bump=.5, bscale=70, grime=.6); q = random.Random(3)
    for i in range(22): a = 2 * pi * i / 22 + q.uniform(-.1, .1); L = q.uniform(2.2, 4.6); tube("root", [(.5 * cos(a), 59 + .5 * sin(a), .05), (L * .4 * cos(a + .2), 59 + L * .4 * sin(a + .2), .04), (L * .75 * cos(a - .1), 59 + L * .75 * sin(a - .1), .03), (L * cos(a + q.uniform(-.2, .2)), 59 + L * sin(a), .0)], q.uniform(.03, .06), bark, res=6)
    for i in range(14): s = q.choice((-1, 1)); z = q.uniform(-54.5, -64); tube("vine", [(s * 5.85, -z, 0), (s * 5.8, -z + q.uniform(-.4, .4), 1), (s * 5.82, -z + q.uniform(-.6, .6), 2.1), (s * q.uniform(3, 5), -z + q.uniform(-.8, .8), 2.96)], q.uniform(.02, .04), bark, res=5)
    return fl
FACE = dict(warden=(6.6, -12, -pi / 2, 1), pruner=(-6.6, -22, pi / 2, 1), handler=(-6.6, -34, pi / 2, 1), assayer=(-6.6, -46, pi / 2, 1), gardener=(0, -59, 0, 1.3))
