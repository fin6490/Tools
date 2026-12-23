"""The corridor behind the hatch, and the six doors down it.  python corridor.py TEXDIR OUTDIR [quick|view PREFIX name,cam...]
Positions match hadal/play/js/corridor.js. Lights: red the strips, green the spill, blue what leaks under MOTHER's door."""
from rooms import *
import bake, sys
CX, HW, CH, Z0, LEN = -1.1, 1.2, 2.5, 4.06, 11.5; Z1 = Z0 + LEN; HY = 1.05; HOLE = .46
PODS = dict(nursery=(-1, Z0 + 2.0, 3), chapel=(1, Z0 + 3.3, 9), larder=(-1, Z0 + 5.2, 12), copies=(1, Z0 + 6.5, 15), core=(0, Z1, 0))
def holed(p, u, h, cx, cy, r, tex="hull"):
    """a wall strip w wide with one round hole: four quads round a square, and the corners filled"""
    p, u = Vector(p), Vector(u); w = u.length; d = u / w; up = Vector((0, 0, 1)); a, b = cx - r, cx + r
    for x0, x1, y0, y1 in ((0, a, 0, h), (b, w, 0, h), (a, b, 0, cy - r), (a, b, cy + r, h)):
        if x1 - x0 > .01: quad(p + d * x0 + up * y0, d * (x1 - x0), up * (y1 - y0), tex, "cor", 1.6)
    n = 40; V_ = []; c0 = p + d * cx + up * cy
    for i in range(n): t = 2 * pi * i / n; c, s = cos(t), sin(t); k = r / max(abs(c), abs(s)); V_ += [tuple(c0 + d * (r * .985 * c) + up * (r * .985 * s)), tuple(c0 + d * (k * c) + up * (k * s))]
    finish(mesh("hc", V_, [(2 * i, 2 * i + 1, 2 * ((i + 1) % n) + 1, 2 * ((i + 1) % n)) for i in range(n)]), MH("hull"), smooth=False)
def shell_():
    quad((CX - HW, -Z1, 0), (2 * HW, 0, 0), (0, LEN, 0), "deck", "cor", 1.1); quad((CX - HW, -Z0, CH), (2 * HW, 0, 0), (0, -LEN, 0), "hull", "cor", 1.6, .6)
    L = [(Z0 + 2.0, .50), (Z0 + 5.2, .50)]; R2 = [(Z0 + 3.3, .50), (Z0 + 6.5, .50)]
    # left wall faces +x (runs from far to near), right wall faces -x
    cuts = [Z1, Z0 + 3.6, Z0]; [holed((CX - HW, -b, 0), (0, b - a, 0), CH, b - z, HY, r) for (z, r), (a, b) in zip(L, ((Z0, Z0 + 3.6), (Z0 + 3.6, Z0 + 7.2)))]; quad((CX - HW, -Z1, 0), (0, Z1 - Z0 - 7.2, 0), (0, 0, CH), "hull", "cor", 1.6)
    [holed((CX + HW, -a, 0), (0, a - b, 0), CH, z - a, HY, r) for (z, r), (a, b) in zip(R2, ((Z0, Z0 + 4.9), (Z0 + 4.9, Z0 + 8.2)))]; quad((CX + HW, -(Z0 + 8.2), 0), (0, Z0 + 8.2 - Z1, 0), (0, 0, CH), "hull", "cor", 1.6)
    holed((CX - HW, -Z0, 0), (2 * HW, 0, 0), CH, HW, HY, HOLE); holed((CX + HW, -Z1, 0), (-2 * HW, 0, 0), CH, HW, 1.2, .66)   # each end faces in
def fittings_():
    e = group("fit"); rb = MH("rib"); q = random.Random(7)
    z = Z0 + 1.0
    while z < Z1 - .3:
        for s in (-1, 1): B((.10, CH, .035), (CX + s * (HW - .05), CH / 2, z - .045), rb, e, .006); B((.10, CH, .035), (CX + s * (HW - .05), CH / 2, z + .045), rb, e, .006); B((.03, CH, .12), (CX + s * (HW - .015), CH / 2, z), rb, e, .006); B((.18, .02, .16), (CX + s * (HW - .09), .012, z), rb, e, .004); B((.16, .16, .05), (CX + s * (HW - .10), CH - .10, z), rb, e, .02); bolts(e, [V(CX + s * (HW - .102), y, z + d) for y in (.3, .8, 1.3, 1.8, 2.2) for d in (-.045, .045)], .010, "iron", (-s, 0, 0))
        [B((2 * HW, .10, .03), (CX, CH - .05, z + d), rb, e, .006) for d in (-.045, .045)]; B((2 * HW, .025, .12), (CX, CH - .012, z), rb, e, .004); z += 1.65
    # pipes and trunking, high on both sides
    for x, y, r, m in ((CX - HW + .10, 2.28, .045, "verd"), (CX - HW + .22, 2.38, .030, "copper"), (CX - HW + .09, 2.12, .022, "pipeR"), (CX + HW - .12, 2.32, .055, "iron"), (CX + HW - .10, 2.16, .022, "pipeW"), (CX + HW - .26, 2.40, .024, "copper"), (CX - HW + .07, .16, .03, "iron"), (CX + HW - .07, .16, .03, "verd")):
        RD((x, y, Z0), (x, y, Z1), r, MH(m), e); [RD((x, y, z_ - .03), (x, y, z_ + .03), r * 1.5, MH(m), e) for z_ in [Z0 + .6 + i * 1.65 + q.uniform(-.1, .1) for i in range(7)]]
    for k, z_ in ((-1, Z0 + 3.5), (1, Z0 + 5.0)): p = (CX + k * (HW - .10), 2.28 if k < 0 else 2.32, z_); RD(p, (p[0] - k * .10, p[1] - .10, z_), .014, MH("iron"), e); TR(.055, .008, (p[0] - k * .10, p[1] - .10, z_), MH("red"), e, "x"); [RD((p[0] - k * .10, p[1] - .10, z_), (p[0] - k * .10, p[1] - .10 + .055 * sin(a), z_ + .055 * cos(a)), .005, MH("red"), e) for a in (.4, 2.5, 4.6)]
    [TB([(CX - .30 + i * .05, CH - .02, Z0 + j * 1.65 - .65 + t * 1.65) if t in (0, 1) else (CX - .30 + i * .05, CH - .09 - .02 * i, Z0 + j * 1.65 - .65 + t * 1.65) for t in (0, .5, 1)], .013, M(("rubber", "black", "red")[i % 3]), e) for i in range(4) for j in range(1, 7)]
    # strips of light in caged battens: the third is dying
    for i, z_ in enumerate((Z0 + 1.8, Z0 + 5.1, Z0 + 8.4)):
        B((.20, .05, 1.16), (CX, CH - .055, z_), pm("batten", (.42, .44, .40), .4, grime=.9), e, .012); [B((.20, .075, .03), (CX, CH - .085, z_ + s * .57), pm("batten", (.42, .44, .40), .4, grime=.9), e, .008) for s in (-1, 1)]; [RD((CX + d, CH - .115, z_ - .55), (CX + d, CH - .115, z_ + .55), .003, MH("iron"), e, seg=8) for d in (-.07, .07)]; [TB([(CX - .07, CH - .115, z_ + o), (CX, CH - .135, z_ + o), (CX + .07, CH - .115, z_ + o)], .003, MH("iron"), e) for o in (-.45, -.27, -.09, .09, .27, .45)]
        t = child(e, f"strip{i}", V(CX, CH - .095, z_)); RD((-.03, 0, -.53), (-.03, 0, .53), .016, mat("stripE", (0, 0, 0), emit=(.80, .97, .88), k=9), t, seg=12)
    # what's been left along it: a mop bucket, a stack of trays, a wheelchair's worth of quiet
    st, yl = M("steel"), M("hazard"); x, zz = CX - HW + .28, Z0 + 3.55; LT([(.12, 0), (.15, .24), (.156, .25), (.148, .25), (.115, .02), (.002, .02)], (x, .02, zz), yl, e); TB([(x - .15, .26, zz), (x - .10, .36, zz + .1), (x + .10, .36, zz + .1), (x + .15, .26, zz)], .005, st, e); RD((x + .02, .06, zz - .02), (x - .20, 1.35, zz - .16), .012, MH("oak"), e); [TB([(x + .02, .10, zz), (x + .02 + .07 * cos(a), .16, zz + .07 * sin(a)), (x + .02 + .10 * cos(a), .06, zz + .10 * sin(a))], .010, M("sheet"), e) for a in [i * .52 for i in range(12)]]
    [B((.34, .012, .24), (CX + HW - .30 + q.uniform(-.02, .02), .02 + i * .018, Z0 + 1.65 + q.uniform(-.02, .02)), st, e, .004, (0, q.uniform(-.12, .12), 0)) for i in range(9)]; LT([(.028, 0), (.036, .07), (.034, .07), (.026, .008), (.002, .008)], (CX + HW - .28, .19, Z0 + 1.62), M("white"), e)
    papers(CX + .3, Z0 + 4.4, 5, .9); [puddle(CX + dx, Z0 + dz, r, s, "water") for dx, dz, r, s in ((-.3, 2.6, .20, 3), (.5, 7.2, .26, 9), (-.55, 9.8, .18, 14))]; puddle(CX + .1, Z1 - .9, .16, 21, "blood", streak=.6)
    # a yellow line down the middle, scuffed away in places; an arrow
    z_ = Z0 + .5
    while z_ < Z1 - .6: L = q.uniform(.25, .6); B((.045, .002, L), (CX, .0035, z_ + L / 2), pm("line", (.42, .30, .04), .7, grime=1), e, 0); z_ += L + q.uniform(.03, .25)
def doors():
    WX = lambda s, z: (CX + s * (HW - .005), z) if s else (CX, z - .005); iron, br = MH("iron"), M("brass"); q = random.Random(11)
    cols = dict(nursery=(.26, .38, .46), chapel=(.17, .085, .045), larder=(.16, .24, .29), copies=(.20, .25, .25), core=(.085, .014, .012)); wax = pm("wax", (.70, .62, .46), .4, sss=.3); ice = pm("frost", (.72, .84, .92), .35, bump=.8, bscale=40)
    for k, (s, z, num) in PODS.items():
        big = s == 0; r = .66 if big else .5; y = 1.2 if big else HY; x, zz = WX(s, z); ry = pi if s == 0 else (pi / 2 if s < 0 else -pi / 2); c = pm("dr" + k, cols[k], .38, coat=.3, grime=1); d = group("d_" + k, "door_" + k); put(d, x, zz, ry)
        # the frame, dogs, rubber seal and the sleeve behind
        torus(d, r + .055, .055, (0, -.025, y), MH("rib"), n=40); torus(d, r + .005, .020, (0, -.02, y), M("rubber"), n=40); bolts(d, [(a, -.080, b) for a, _, b in ringpts(r + .055, 20 if big else 16, y)], .014); LT([(r, 0), (r, .70)], (0, y, 0), MH("lock"), d, 44, cap=False).rotation_euler = (-pi / 2, 0, 0); [torus(d, r - .012, .014, (0, yy, y), MH("rib"), n=36) for yy in (.2, .45)]
        for a in ((.35, 1.2, 1.95, 2.8, 3.5, 4.35, 5.1, 5.9) if big else (.5, 1.57, 2.64, 3.7, 4.71, 5.75)): p = Vector((cos(a), 0, sin(a))); rod("dg", tuple(p * (r + .11) + Vector((0, -.05, y))), tuple(p * (r + .02) + Vector((0, -.10, y))), .018, iron, d); ball("dk", .026, tuple(p * (r + .12) + Vector((0, -.05, y))), iron, d, seg=12)
        l = child(d, "leaf_" + k, (-r, 0, y)); o = loft("dl", [(0, r - .01, r - .01), (.03, r - .01, r - .01), (.055, r * .90, r * .90), (.06, r * .80, r * .80), (.045, r * .78, r * .78), (.05, r * .40, r * .40), (.075, r * .36, r * .36), (.08, .02, .02)], c, l, seg=56); o.location = (r, .022, 0); o.rotation_euler = (pi / 2, 0, 0)
        F = lambda u, v, w=0: (r + u, -.030 - w, v)
        [rod("rv", F(r * .70 * cos(a), r * .70 * sin(a)), F(r * .70 * cos(a), r * .70 * sin(a), .008), .012, iron, l, seg=10) for a in [i * pi / 8 for i in range(16)]]; [rod("hg", (.03, -.045, h * r * .45 - .06), (.03, -.045, h * r * .45 + .06), .022, iron, l) for h in (-1, 1)]; [box("hs", (.26, .018, .06), (.15, -.042, h * r * .45), iron, l, .006) for h in (-1, 1)]
        w = [(r + r * .30 * cos(a), -.125, -r * .35 + r * .30 * sin(a)) for a in [2 * pi * i / 24 for i in range(24)]]; tube("wh", w, .016, br if k != "core" else MH("red"), l, cyclic=True); [rod("ws", (r, -.12, -r * .35), (r + r * .3 * cos(a), -.125, -r * .35 + r * .3 * sin(a)), .010, br if k != "core" else MH("red"), l) for a in (.52, 2.62, 4.71)]; rod("wb", (r, -.03, -r * .35), (r, -.14, -r * .35), .030, iron, l)
        if num: text("n", str(num), .17, F(0, r * .59, .006), (pi / 2, 0, 0), pm("sten", (.72, .68, .56), .7, grime=.9), l)
        if k == "nursery":   # a paper star, a duck, small handprints
            m = pm("duck", (.72, .46, .04), .45); g = [(u * 1.3, v * 1.3) for u, v in arc(0, 0, .07, pi, 2 * pi, 12, .05) + [(.07, .02), (.03, .015), (0, .02), (-.05, .02), (-.09, .045)]]; SL(g, .006, (r + .28, -.02, .034), 0, m, l, bev=.001); ball("dh", .040, (r + .235, -.036, .045), m, l, (1, .25, 1)); SL([(-.03, .012), (-.075, .004), (-.03, -.006)], .006, (r + .23, .045, .036), 0, pm("beak", (.62, .16, .02), .45), l, bev=.001); SL([(.075 * (1 if i % 2 else .45) * cos(i * pi / 5 + .3), .075 * (1 if i % 2 else .45) * sin(i * pi / 5 + .3)) for i in range(10)], .003, (r - .27, .05, .034), 0, pm("pink", (.55, .28, .36), .7), l, bev=.0005)
            for u, v, a in ((-.17, -.30, .3), (.20, -.33, -.4), (.06, -.40, .1)): g = group("hp"); g.parent = l; g.location = F(u, v, .003); g.rotation_euler = (0, a, 0); mm = pm("hp", (.62, .20, .10), .8); ball("pa", .022, (0, 0, 0), mm, g, (1, .08, 1.1), 12); [rod("pf", ((j - 1.5) * .010, 0, .012), ((j - 1.5) * .017, 0, .046 - abs(j - 1.4) * .005), .0052, mm, g, seg=8) for j in range(4)]; rod("pt", (.014, 0, -.002), (.034, 0, .012), .0055, mm, g, seg=8)
        if k == "chapel":   # candles on the sill of the frame, wax down everything, a nailed cross
            for i in range(13): a = -pi / 2 + (i - 6) * .15; u, v = (r + .06) * cos(a), (r + .06) * sin(a); h = q.uniform(.05, .17); loft("cn", [(0, .024, .024), (h - .008, .022, .022), (h, .017, .017), (h - .006, .010, .010)], wax, d, seg=16, loc=(u, -.085, y + v + .01)); [tube("dr", [(u + q.uniform(-.02, .02), -.105, y + v + h * .8), (u + q.uniform(-.025, .025), -.112, y + v - q.uniform(.02, .16))], .007, wax, d) for _ in range(3)]; (loft("fl", [(0, .001, .001), (.012, .0075, .0075), (.026, .0065, .0065), (.05, .0008, .0008)], mat("flame", (0, 0, 0), emit=(1, .52, .12), k=16), d, seg=12, loc=(u, -.085, y + v + h + .02)) if i % 3 else 0)
            [box("cr", s_, F(-.27, .02 + o_, .008), MH("oakD"), l, .004) for s_, o_ in (((.028, .014, .20), 0), ((.12, .014, .028), .035))]; [tube("wx", [F(u, v, .006), F(u + .005, v - L * .6, .010), F(u, v - L, .008)], .010, wax, l) for u, v, L in ((-.12, .10, .14), (.10, .22, .20), (.18, .06, .12), (-.02, -.05, .10))]
        if k == "larder":
            for i in range(230): a = q.uniform(0, 2 * pi); R_ = r * (1 - abs(q.gauss(0, .16))); ball("fr", q.uniform(.008, .030), F(R_ * cos(a), R_ * sin(a), .002 if R_ < r * .78 else -.006), ice, l, (1, .3, 1), 8)
            [rod("ic", (r * .9 * cos(a), -.09, y + (r + .02) * sin(a)), (r * .9 * cos(a), -.095, y + (r + .02) * sin(a) - q.uniform(.05, .20)), .012, pm("icic", (.80, .93, 1), .04, trans=.4, coat=1), d, r2=.001, seg=10, bevel=0) for a in [.5 + i * .13 for i in range(17)]]; [box("gr", (.012, .008, .10), F(-.20 + i * .03, -.02, .004), M("black"), l, .002) for i in range(5)]
        if k == "copies": [torus(l, .085, .012, (r + .24, -.045, .02), M("chrome"), n=28)]; rod("gl", F(.24, .02, .004), F(.24, .02, .010), .080, pm("wgl", (.10, .16, .16), .04, coat=1), l, seg=32); box("cd", (.13, .004, .09), F(-.24, .04, .010), M("paper"), l, .001, rot=(0, .06, 0)); [box("ln", (.09, .002, .005), F(-.24, .062 - i * .017, .0135), M("black"), l, 0, rot=(0, .06, 0)) for i in range(4)]
        if k == "core":   # no number: an eye, and a hundred cables going in
            [torus(l, a, b, (r, -.045 - .012 * i, r * .42), (br, MH("iron"), br)[i], n=36) for i, (a, b) in enumerate(((.155, .018), (.125, .014), (.095, .010)))]; ball("ey", .088, (r, -.03, r * .42), mat("eyeC", (.05, .002, .002), .05, emit=(1, .06, .03), k=1.2, coat=1), l, (1, .45, 1), 32); ball("pu", .030, (r, -.066, r * .42), mat("eyeP", (0, 0, 0), emit=(1, .35, .2), k=12), l, (1, .4, 1), 20)
            for i in range(26): a = i / 26 * 2 * pi + q.uniform(-.1, .1); u, v = cos(a), sin(a); R_ = r + .07; e_ = Vector((max(-1.14, min(1.14, u * 1.9)), 0, max(.03, min(2.46, y + v * 1.7)))); tube("cb", [(u * R_, -.06, y + v * R_), (u * (R_ + .12), -.12, y + v * (R_ + .10)), ((u * R_ + e_.x) / 2 * 1.05, -.06, (y + v * R_ + e_.z) / 2), (e_.x, -.02, e_.z)], q.uniform(.012, .028), M(("rubber", "black", "red", "dark")[i % 4]), d)
    # 17: not a pod at all. Somebody's front door
    s, z = -1, Z0 + 8.6; x, zz = WX(s, z); d = group("d17", "door_room"); put(d, x, zz, pi / 2); dk, wd = MH("oakD"), pm("d17", (.055, .13, .085), .3, coat=.5, grime=.8); [box("f", s_, l_, dk, d, .010) for s_, l_ in (((.10, .10, 2.14), (-.50, -.02, 1.07)), ((.10, .10, 2.14), (.50, -.02, 1.07)), ((1.10, .10, .10), (0, -.02, 2.09)))]; box("st", (1.0, .16, .03), (0, -.03, .015), dk, d, .006); quad_ = box("mat", (.70, .40, .014), (0, -.36, .008), pm("mat", (.12, .075, .035), .98, bump=1, bscale=120), d, .004); text("wm", "HOME", .13, (0, -.36, .0155), (0, 0, 0), M("black"), d)
    l = child(d, "leaf_room", V(-.45, 0, .02)); box("p", (.89, .045, 1.99), (.45, 0, 1.0), wd, l, .006)
    for u, v, w, h in ((.24, 1.42, .28, .76), (.66, 1.42, .28, .76), (.24, .48, .28, .62), (.66, .48, .28, .62)): [box("m", s_, l_, wd, l, .008) for s_, l_ in (((w + .05, .018, .03), (u, -.026, v + h / 2)), ((w + .05, .018, .03), (u, -.026, v - h / 2)), ((.03, .018, h + .05), (u - w / 2, -.026, v)), ((.03, .018, h + .05), (u + w / 2, -.026, v)))]; box("pn", (w - .06, .014, h - .06), (u, -.024, v), wd, l, .012)
    [text("n17", c_, .15, (.45 + o_, -.036, 1.60), (pi / 2, 0, 0), br, l) for c_, o_ in (("1", -.035), ("7", .045))]; box("lb", (.24, .014, .055), (.45, -.030, .92), br, l, .004); box("lf", (.19, .012, .030), (.45, -.038, .92), br, l, .003); ball("kn", .034, (.81, -.075, 1.02), br, l, seg=24); rod("ks", (.81, -.02, 1.02), (.81, -.07, 1.02), .014, br, l); rod("yl", (.81, -.02, 1.22), (.81, -.034, 1.22), .026, br, l, seg=24); rod("sp", (.45, -.02, 1.44), (.45, -.032, 1.44), .012, br, l); box("bell", (.05, .02, .09), (.62 + .45 - .45, -.02, 1.2), M("dark"), d, .006)
    # our own hatch, from out here
    d = group("dours", "door_ours"); put(d, CX, Z0 + .005, 0); torus(d, .53, .062, (0, -.03, HY), MH("rib"), n=40); torus(d, .47, .018, (0, -.03, HY), M("rubber"), n=40); bolts(d, [(a, -.095, b) for a, _, b in ringpts(.53, 16, HY)], .014); box("sg", (.60, .012, .15), (0, -.02, 1.83), br, d, .004); text("sn", "HADAL", .10, (0, -.0275, 1.83), (pi / 2, 0, 0), M("black"), d)
    # keypads' backing plates
def lights_():
    def a(loc, tgt, size, p, c, sy=None): return area(V(*loc), V(*tgt), size, p, c, sy)
    [a((CX, CH - .15, z), (CX, 0, z), .12, 26 * k, (1, 0, 0), 1.05) for z, k in ((Z0 + 1.8, 1), (Z0 + 5.1, 1), (Z0 + 8.4, .45))]; [a((CX, CH - .12, Z0 + 1 + i * 2.4), (CX, 0, Z0 + 1 + i * 2.4), 2.0, 5, (0, 1, 0), 2.2) for i in range(5)]
    a((CX, 1.5, Z1 - .5), (CX, 1.2, Z1 - 3), .9, 9, (0, 0, 1)); l = bpy.data.lights.new("e", "POINT"); l.energy = 3; l.color = (0, 0, 1); l.shadow_soft_size = .1; o = link(bpy.data.objects.new("e", l)); o.location = V(CX, 1.5, Z1 - .35); a((CX - HW + .25, .06, Z0 + 8.6), (CX, .3, Z0 + 8.6), .8, 1.6, (0, 1, 0), .05)
if __name__ == "__main__":
    reset(); bake.TEX[0] = sys.argv[1]; bpy.context.scene.world.node_tree.nodes["Background"].inputs[1].default_value = 0; shell_(); fittings_(); doors(); lights_(); [o.__setitem__("room", "cor") for o in bpy.data.objects]; say("built", len(bpy.data.objects))
    if "view" in sys.argv:
        for l in bpy.data.lights: l.color = {0: (.80, .97, .88), 1: (.40, .62, .56), 2: (1, .10, .05)}[max(range(3), key=lambda i: l.color[i])]
        shell_object(1024); i = sys.argv.index("view"); out = sys.argv[i + 1]
        for v in sys.argv[i + 2:]: n, *p = v.split(","); p = list(map(float, p)); shot(f"{out}_{n}.png", (p[0], -p[2], p[1]), (p[3], -p[5], p[4]), p[6] if len(p) > 6 else 22, 600, 420, 14, 1.0, (0, 0, 0), 0); say(n)
    else: bake.MIX[0] = True; q_ = "quick" in sys.argv; export("corridor", sys.argv[2], extra={}, **(dict(shell=512, props=1024, spp=8) if q_ else dict(shell=1024, props=2048, spp=10)))
