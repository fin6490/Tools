"""The waking city: every place the game lays out, and everything in it, for the view the game has always had (a camera
at 45 degrees round and 30 down, which is exactly a 2:1 tile). A tile is one metre.
  python iso.py l2.json OUTDIR props [px=128] [samples]          every prop on one sheet, by what it is
  python iso.py l2.json OUTDIR place KEY[,KEY] [px=96] [samples]  the floors and walls, lit, with the buildings on a sheet of their own"""
import sys; ARGV = sys.argv[1:]
import mk; mk.SY = 1; mk.UP = 1; mk.W = lambda x, y, z=0: (x, -y, z)
import inside as I
from mk import *
from inside import C
L2 = json.load(open(ARGV[0])); OUT = ARGV[1]; os.makedirs(OUT, exist_ok=True); MODE = ARGV[2]
AZ, EL = radians(45), radians(30); K_ = 32 * math.sqrt(2)          # art pixels to a metre
RT = Vector((cos(AZ), sin(AZ), 0)); FWD = Vector((-sin(AZ) * cos(EL), cos(AZ) * cos(EL), -sin(EL))); UPV = RT.cross(FWD)
ZK = 40 / (K_ * cos(EL))                                           # the game draws a metre of height as 40 pixels; so do we
def scr(p): p = Vector(p); return p.dot(RT) * K_, -p.dot(UPV) * K_ # art pixels right and down of the origin
# boxes and posts in the game's own terms: a corner on the floor (y towards you), then width, depth, height
def b(x, y, z, w, d, h, m, r=.015, **k): return box("b", (w, d, h), (x + w / 2, -(y + d / 2), z + h / 2), m, r=min(r, w / 3, d / 3, h / 3), **k)
def c(x, y, z, r, h, m, r2=None, seg=20): return rod("c", (x, -y, z), (x, -y, z + h), r, m, r2=r2, seg=seg)
def neon(body, x, y, z, size, col, side="s", k=9, font=None):
    t = text("t", body, size, (x, -y, z), (pi / 2, 0, 0) if side == "s" else (pi / 2, 0, pi / 2), glow("ne" + col, col, k, k)); e = t.modifiers.new("s", "SOLIDIFY"); e.thickness = .02; return t
def painted(body, x, y, z, size, col, side="s"): return text("t", body, size, (x, -y, z), (pi / 2, 0, 0) if side == "s" else (pi / 2, 0, pi / 2), C("ink" + col, col, .5))
def P(kind, w=1, h=1, **o): I.furn(dict(kind=kind, x=-w / 2, y=-h / 2 - .12, w=w, h=h, **o), dict(id="r:x", theme=dict(carpet="#5a1a2a"), tiles=[0] * 99, w=9))  # a piece from the town's shops
hexmix = lambda c0, k: tuple(min(1, max(0, v * k)) for v in hexc(c0))
def lacq(col, r=.18): return mat("lq" + col, hexc(col), r, coat=1)
def cloth(col): return mat("cl" + col, hexc(col), .85, bump=.3, bscale=180)
def woodc(col): return surf("wd" + col, "plank", col, tuple(v * .5 for v in hexc(col)), .45, scale=1.6, bump=.25, wear=.4)
def chipsat(x, y, z): I.chips(x, -y, z)

PROPS = {}
def prop(*names):
    def d(f): [PROPS.__setitem__(n, f) for n in names]; return f
    return d
@prop("car", "bus")
def _car(o, kind="car"):
    col = o.get("color") or "#3a4252"; taxi = o.get("taxi"); body = lacq("#d8a820" if taxi else col, .12); e = empty("car", (0, 0, 0)); fx = -1 if o.get("rev") else 1; e.rotation_euler = (0, 0, 0 if o.get("rot") and fx > 0 else pi if o.get("rot") else -pi / 2); L = 2.1; blk = I.black; chrome = I.steel; gls = mat("carg", (.012, .02, .03), .03, coat=1)
    def shell(secs, m, bev): n = len(secs[0]); V = [v for s in secs for v in s]; o_ = mesh("sh", V, [tuple(range(n)), tuple(reversed(range(n * (len(secs) - 1), n * len(secs))))] + [(i * n + j, (i + 1) * n + j, (i + 1) * n + (j + 1) % n, i * n + (j + 1) % n) for i in range(len(secs) - 1) for j in range(n)], e); bm = bmesh.new(); bm.from_mesh(o_.data); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(o_.data); bm.free(); return finish(o_, m, bevel=bev, bseg=3, angle=24)
    def ring(x, hw, z0, z1, tuck=.9): return [(x, -hw * tuck, z0), (x, -hw, (z0 + z1) / 2), (x, -hw * .95, z1), (x, hw * .95, z1), (x, hw, (z0 + z1) / 2), (x, hw * tuck, z0)]
    shell([ring(-L, .72, .32, .74), ring(-L + .12, .82, .24, .86), ring(-1.1, .86, .22, .9), ring(.9, .86, .22, .88), ring(L - .3, .82, .24, .78), ring(L, .7, .32, .66)], body, .05)
    shell([[(-1.42, -.7, .88), (-1.42, .7, .88), (-.95, .58, 1.38), (-.95, -.58, 1.38)], [(.98, -.72, .86), (.98, .72, .86), (.28, .58, 1.4), (.28, -.58, 1.4)]], gls, .05); box("rf", (1.2, 1.18, .06), (-.33, 0, 1.4), body, e, r=.03, bseg=3)
    for s in (-1, 1): [rod("pl", (a, s * .72, .87), (q, s * .59, 1.39), .03, body, e, seg=8) for a, q in ((-1.38, -.93), (-.32, -.32), (.95, .27))]; box("tr", (3.4, .015, .03), (-.05, s * .865, .58), chrome, e, r=.005); [box("dh", (.16, .03, .03), (a, s * .87, .72), chrome, e, r=.008) for a in (-.6, .35)]; box("mi", (.1, .14, .1), (.72, s * .88, .95), body, e, r=.03)
    for a in (-1.28, 1.3):
        for s in (-1, 1): rod("wa", (a, s * .62, .33), (a, s * .872, .33), .39, blk, e, seg=32); rod("ty", (a, s * .66, .32), (a, s * .885, .32), .32, C("tyre", "#0d0d0f", .8), e, seg=36); rod("hb", (a, s * .885, .32), (a, s * .9, .32), .19, chrome, e, seg=28); [rod("sp", (a + .12 * cos(t), s * .9, .32 + .12 * sin(t)), (a + .12 * cos(t), s * .905, .32 + .12 * sin(t)), .03, blk, e, seg=8) for t in [q * pi / 2.5 for q in range(5)]]
    lit = o.get("lights"); hl = glow("headl", "#fff4d0", 22, 22) if lit else mat("hlo", (.7, .7, .68), .1, coat=1); tl = glow("taill", "#ff2a1a", 9, 9) if lit else C("tlo", "#6a0c0c", .2, coat=1)
    for s in (-1, 1): box("hl", (.05, .3, .15), (L - .01, s * .48, .56), hl, e, r=.03); box("tl", (.05, .34, .12), (-L + .01, s * .48, .62), tl, e, r=.02)
    box("gr", (.04, .5, .16), (L + .01, 0, .54), blk, e, r=.02); [box("bp", (.1, 1.5, .1), (a, 0, .34), chrome, e, r=.03) for a in (L + .02, -L - .02)]
    if o.get("plate"): t = text("pl", o["plate"], .17, (L + .085, 0, .37), (pi / 2, 0, pi / 2), blk, e); box("pb", (.02, .62, .2), (L + .07, 0, .37), I.cream, e, r=.01)
    if taxi: box("tx", (.22, .56, .16), (-.3, 0, 1.52), glow("taxi", "#ffe9a0", 5, 5), e, r=.04); [text("tt", "TAXI", .15, (-.3 + s * .125, 0, 1.52), (pi / 2, 0, s * pi / 2), blk, e) for s in (-1, 1)]; [box("ck", (.16, .012, .08), (-1.0 + i * .32, s * .872, .5), blk, e, r=0) for i in range(7) for s in (-1, 1)]
def felted(w, d, col="#12633f"):
    b(-w / 2, -d / 2, .62, w, d, .15, woodc("#3a2214"), .05); b(-w / 2 + .13, -d / 2 + .13, .765, w - .26, d - .26, .02, mat("ft" + col, hexc(col), .95, bump=.5, bscale=260)); m = woodc("#6a4426"); [box("rm", q, p, m, r=.04, bseg=4) for q, p in (((w + .04, .13, .13), (0, -d / 2 + .05, .8)), ((w + .04, .13, .13), (0, d / 2 - .05, .8)), ((.13, d, .13), (-w / 2 + .05, 0, .8)), ((.13, d, .13), (w / 2 - .05, 0, .8)))]
    [loft("lg", [(0, .12, .12), (.08, .09, .09), (.35, .055, .055), (.62, .09, .09)], woodc("#3a2214"), None, seg=18, loc=(a * (w / 2 - .22), q * (d / 2 - .2), 0)) for a in (-1, 1) for q in (-1, 1)]
def bjt(o):   # a crescent, straight along the dealer's side
    z, R0, D1, yb = .78, 1.25, .98, .5; n = 32
    def cres(k, z0, z1, m, bev=0): V = [(R0 * k * cos(a), yb - .02 * (1 - k) - D1 * k * sin(a) * 1.05, zz) for zz in (z0, z1) for a in [pi * i / n for i in range(n + 1)]]; q = n + 1; o_ = mesh("cr", V, [tuple(range(q)), tuple(reversed(range(q, 2 * q)))] + [(i, i + q, (i + 1) % q + q, (i + 1) % q) for i in range(q)]); bm = bmesh.new(); bm.from_mesh(o_.data); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(o_.data); bm.free(); return finish(o_, m, smooth=False, bevel=bev)
    cres(1, z - .13, z, I.leather, .045); cres(.89, z, z + .012, mat("ftb", hexc("#12633f"), .95, bump=.5, bscale=260)); cres(.8, z - .36, z - .13, I.dark); loft("pd", [(0, .42, .34), (.06, .4, .32), (.12, .18, .16), (.55, .16, .14), (.66, .4, .3)], I.dark, None, seg=28, loc=(0, .1, 0)); box("tr", (.7, .2, .06), (0, yb - .14, z + .03), I.black, r=.015)
    for i, q in enumerate(("#c8102e", "#138a3e", "#151515", "#f2f2f2", "#5a2a8a", "#e0a020")): rod("rk", (-.27 + i * .108, yb - .22, z + .06), (-.27 + i * .108, yb - .06, z + .06), .038, C("chip" + q, q, .4), seg=14)
    box("sh", (.18, .26, .15), (.72, yb - .2, z + .075), I.black, r=.02, rot=(0, 0, .3)); line = mat("line", (.85, .8, .6), .8)
    for i in range(6): a = pi * (i + .5) / 6; x, y = R0 * .66 * cos(a), yb - D1 * .68 * sin(a); loft("rg", [(0, .075, .075), (.003, .075, .075), (.003, .064, .064)], line, None, seg=24, cap=False, loc=(x, y, z + .012)); i % 2 and (I.chips(x - .03, y, z + .014, 2), [I.card(x + q * .1, y + .22, z + .02, q * .15, q > 0) for q in (0, 1)])
    [I.card(-.15 + q * .19, yb - .42, z + .02, .02, q % 2) for q in range(2)]
PROPS["bj"] = PROPS["poker"] = bjt
@prop("roulette")
def _rl(o):
    felted(2.8, 1.4); z = .785; cx = -.78; loft("bowl", [(-.02, .55, .55), (.1, .6, .6), (.13, .58, .58), (.06, .45, .45), (.03, .4, .4)], I.oak, None, seg=48, cap=False, loc=(cx, 0, z)); rod("wb", (cx, 0, z), (cx, 0, z + .03), .44, I.dark, seg=40)
    for i in range(37): a0, a1 = i * 2 * pi / 37, (i + 1) * 2 * pi / 37; o_ = mesh("p", [(cx + r * cos(a), r * sin(a), z + q) for r, q in ((.25, .045), (.4, .06)) for a in (a0, a1)], [(0, 1, 3, 2)]); finish(o_, I.felt if i == 0 else I.red if i % 2 else I.black, smooth=False)
    loft("cone", [(.03, .24, .24), (.09, .09, .09), (.13, .04, .04), (.22, .02, .02)], I.brass, None, seg=28, loc=(cx, 0, z)); [rod("tr", (cx, 0, z + .19), (cx + .1 * cos(a), .1 * sin(a), z + .19), .01, I.brass, seg=8) for a in [q * pi / 2 for q in range(4)]]; ball("bl", .024, (cx + .32, -.1, z + .08), I.white, seg=12); [box("nn", (.108, .2, .003), (-.02 + i * .115, .28 - j * .215, z + .004), I.red if (i + j) % 2 else I.black, r=0) for i in range(11) for j in range(3)]; I.chips(.2, -.42, z); I.chips(.8, .1, z, 2)
@prop("craps")
def _cr(o):
    felted(2.8, 1.4); z = .785; line = mat("line", (.85, .8, .6), .8); [b(*q, mat("ft#12633f", hexc("#12633f"), .95)) for q in ((-1.38, -.68, z, 2.76, .05, .2), (-1.38, -.68, z, .05, 1.36, .2), (1.33, -.68, z, .05, 1.36, .2))]; [box("ln", (2.2, .012, .003), (0, y, z + .004), line, r=0) for y in (-.42, -.25, .05, .38)]; [box("ln", (.012, .8, .003), (x, 0, z + .004), line, r=0) for x in (-1.1, -.55, 0, .55, 1.1)]; text("p", "PASS LINE", .12, (0, -.33, z + .005), (0, 0, 0), line); text("p", "COME", .16, (0, .2, z + .005), (0, 0, 0), I.red); [box("die", (.1, .1, .1), (q[0], q[1], z + .05), mat("die", hexc("#c81020"), .15, coat=1), r=.015, rot=(0, 0, q[2])) for q in ((.3, -.1, .4), (.55, .05, 1.0))]; I.chips(-.9, -.15, z); I.chips(.8, .22, z, 3)
@prop("sicbo")
def _sb(o): felted(2, 1.2, "#123a5a"); z = .785; line = mat("line", (.85, .8, .6), .8); [box("ln", (1.5, .01, .003), (0, y, z + .004), line, r=0) for y in (-.35, -.12, .12, .35)]; [box("ln", (.01, .7, .003), (x, 0, z + .004), line, r=0) for x in (-.75, -.45, -.15, .15, .45, .75)]; loft("dm", [(0, .2, .2), (.14, .19, .19), (.24, .12, .12), (.28, .02, .02)], mat("dome", (.7, .8, .85), .04, alpha=.3), None, seg=30, loc=(0, .22, z)); [box("d", (.09, .09, .09), (x, y, z + .05), I.white, r=.015, rot=(0, 0, x * 5)) for x, y in ((-.07, .18), (.06, .26), (.05, .14))]; I.chips(-.6, -.25, z); I.chips(.3, -.25, z, 3)
@prop("slot")
def _sl(o):
    hot = o.get("hot"); body = lacq("#3a1420" if not hot else "#5a4010"); lab = o.get("label") or "777"; b(-.35, -.33, 0, .7, .66, .74, body, .03); b(-.35, -.33, .74, .7, .5, .66, I.black, .03); b(-.35, -.33, 1.4, .7, .4, .32, body, .05); b(-.27, .17, .82, .54, .015, .48, mat("sld", (.02, .02, .03), .1, coat=1))
    for i in range(3): q = ("#ffd23a", "#ff4a4a", "#5affa0")[(i + len(lab)) % 3]; b(-.235 + i * .16, .185, .9, .14, .012, .32, glow("rl" + q, q, 1.5, 1.5)); b(-.235 + i * .16, .19, 1.03, .14, .012, .05, I.black)
    b(-.29, .075, 1.45, .58, .012, .22, glow("sltop" + ("h" if hot else ""), "#ffdf6a" if hot else "#ff3b6b", 2.6, 2.6)); painted(lab, 0, .095, 1.56, .17, "#1a0a10"); o_ = b(-.33, .17, .74, .66, .26, .06, I.steel); [c(-.2 + i * .13, .33, .79, .034, .03, I.bulb if i == 0 else glow("sbt", "#ff5a3a", 3, 3), seg=12) for i in range(4)]; b(-.22, .33, .2, .44, .1, .06, I.steel); [b(s, .33, .1, .025, .012, .6, I.gilt) for s in (-.34, .315)]; rod("lv", (.39, .02, .85), (.42, -.03, 1.22), .015, I.steel, seg=8); ball("lk", .04, (.42, -.03, 1.25), I.red, seg=12); c(0, -.14, 1.72, .05, .07, glow("beac", "#ffe080", 9, 9), seg=14)
@prop("bar", "counter")
def _bar(o, kind="bar"):
    w, d = o.get("w") or 1, o.get("d") or 1; bar = kind == "bar"; body = woodc("#3a2214") if bar else woodc(o.get("color") or "#4a4f58") if (o.get("color") or "").lower() in ("#3a2416", "#5a3a22", "#4a2e1c") else C("cn" + (o.get("color") or "#4a4f58"), o.get("color") or "#4a4f58", .45, coat=.3); top = lacq("#6a3416", .12) if bar else C("ctp" + (o.get("top") or "#8a8f98"), o.get("top") or "#8a8f98", .25, coat=.6); h = 1.05 if bar else .95
    b(.05, .05, .06, w - .1, d - .1, h - .12, body); b(.08, .08, 0, w - .16, d - .16, .07, I.black); b(-.02, -.02, h - .07, w + .04, d + .04, .07, top, .025); n = max(1, round(w / .7)); [b(.05 + (w - .1) * i / n + .06, d - .055, .16, (w - .1) / n - .12, .025, h - .36, body) for i in range(n)]; ne = max(1, round(d / .7)); [b(w - .055, .05 + (d - .1) * i / ne + .06, .16, .025, (d - .1) / ne - .12, h - .36, body) for i in range(ne)]
    if bar: rod("r", (.05, -d - .1, .2), (w - .05, -d - .1, .2), .022, I.brass, seg=12); [rod("r", (.2 + i * (w - .4) / max(1, int(w)), -d + .02, .2), (.2 + i * (w - .4) / max(1, int(w)), -d - .1, .2), .014, I.brass, seg=8) for i in range(int(w) + 1)]; X = w * .62; c(X, d * .35, h, .045, .34, I.brass); rod("r", (X - .16, -d * .35, h + .27), (X + .16, -d * .35, h + .27), .025, I.brass, seg=10); [(rod("r", (X + q, -d * .35, h + .27), (X + q, -d * .35 - .12, h + .24), .014, I.brass, seg=8), c(X + q, d * .35, h + .28, .02, .17, m, r2=.03, seg=10)) for q, m in ((-.13, I.red), (0, I.black), (.13, I.oak))]
def seat(o, h=.7): c(0, 0, 0, .17, .025, I.steel); c(0, 0, 0, .026, h, I.steel); loft("st", [(h, .17, .17), (h + .05, .19, .19), (h + .08, .15, .15)], C("stl", "#7a1a2a", .35, coat=.4), None, seg=24); loft("rg", [(.22, .13, .13), (.235, .13, .13)], I.steel, None, seg=24, cap=False, solid=.02)
PROPS["stool"] = seat
@prop("locker")
def _lk(o): n, w = o.get("n") or 2, o.get("w") or 1; m = C("lk" + (o.get("color") or "x"), o.get("color") or "#56616a", .45, metal=.4); b(0, 0, 0, w, .58, 1.9, m); [(b(i * w / n + .025, .575, .05, w / n - .05, .025, 1.8, m), [b(i * w / n + .1, .595, 1.5 + k * .07, w / n - .2, .012, .025, I.black) for k in range(4)], b((i + 1) * w / n - .11, .595, .95, .03, .03, .14, I.steel)) for i in range(n)]
@prop("fusebox")
def _fb(o): on = o.get("on"); b(0, 0, .8, 1, .22, 1.1, C("fbx", "#6b6f5a", .5, metal=.3)); b(.08, .215, .88, .84, .012, .92, I.black); [b(.16 + (i % 3) * .26, .22, 1.08 + (i // 3) * .34, .13, .05, .2, C("fuse" + str(bool(on)), "#4a7a4a" if on else "#7a3a2a", .4)) for i in range(6)]; [tube("cb", [(x, -.1, 1.9), (x + .02, -.1, 2.3), (x, -.06, 2.8)], .025, I.black) for x in (.3, .5, .7)]; ball("lt", .04, (.5, -.25, 1.72), glow("fbon" if on else "fboff", "#6fdc84" if on else "#ff4a2a", 10, 10), seg=12)
@prop("reels")
def _re(o):
    w = o.get("w") or 2.4; b(0, 0, 0, w, .6, 1.9, C("rlc", "#2f363b", .5, metal=.4)); rr = random.Random(3)
    for s in range(4):
        z0 = .12 + s * .45; b(.05, .57, z0, w - .1, .035, .38, I.black)
        for i in range(int(w * 4) - 1): rr.random() < .9 and rod("rl", (.18 + i * .25, -.5, z0 + .18), (.18 + i * .25, -.63, z0 + .18), .115, (I.steel, C("rlb", "#8a3a2a", .5), C("rlg", "#b8b0a0", .5))[rr.randint(0, 2)], seg=20)
    o.get("label") and painted(o["label"], w / 2, .62, 1.8, .12, "#e8e0c8")
@prop("stairs")
def _st(o): w, d = o.get("w") or 1.6, o.get("d") or 1.2; m = woodc("#5a4230"); [b(i * w / 6, 0, 0, w / 6 + .02, d, .05 if o.get("down") else (6 - i) * .22, m) for i in range(6)]; o.get("down") or [rod("sr", (.05, -y, 1.32 + .75), (w - .05, -y, .22 + .75), .03, woodc("#3a2214"), seg=10) for y in (.05,)]
@prop("bookcase")
def _bc(o):
    w, d = o.get("w") or 1.2, o.get("d") or .4; m = woodc(o.get("color") or "#4a3020"); b(0, 0, 0, w, .04, 2, m); [b(x, 0, 0, .05, d, 2, m) for x in (0, w - .05)]; [b(.03, 0, z, w - .06, d, .035, m) for z in (.08, .54, 1.0, 1.46, 1.965)]; rr = random.Random(4); cols = ("#7a2a2a", "#2a4a6a", "#3a5a3a", "#8a6a3a", "#5a3a5a", "#c8b88a", "#2a2a2a", "#6a2a1a")
    for z in (.115, .575, 1.035, 1.495):
        x = .07
        while x < w - .12: q = rr.uniform(.03, .065); rr.random() < .93 and b(x, .1 + rr.uniform(0, .04), z, q - .004, d - .16, rr.uniform(.24, .37), C("bk" + (k := rr.choice(cols)), k, .7), .004); x += q
@prop("kitchen")
def _ki(o):
    w, d = o.get("w") or 2.4, .6; m = C("kt" + (o.get("color") or "x"), o.get("color") or "#c8c0b0", .5); b(0, 0, .08, w, d, .78, m); b(0, 0, .86, w, d + .02, .045, C("ktt", "#5a5450", .25, coat=.4)); n = round(w / .6); [(b(.03 + i * w / n, d - .005, .13, w / n - .06, .02, .7, m), b(.03 + i * w / n + .08, d + .015, .74, w / n - .22, .02, .02, I.steel)) for i in range(n)]; b(.25, .1, .895, .6, .42, .02, I.steel); b(.3, .15, .9, .5, .32, .018, I.black); tube("tp", [(.55, -.12, .9), (.55, -.12, 1.2), (.55, -.28, 1.2), (.55, -.28, 1.12)], .018, I.steel); b(1.25, .06, .9, .62, .5, .02, I.black); [loft("hb", [(0, .09, .09), (.012, .09, .09), (.012, .05, .05)], I.iron, None, seg=20, cap=False, loc=(x, -y, .92)) for x in (1.41, 1.72) for y in (.2, .43)]; b(0, 0, 1.45, w, .33, .62, m); [b(.03 + i * w / n, .325, 1.48, w / n - .06, .02, .56, m) for i in range(n)]; o.get("kettle") and (loft("ke", [(0, .09, .09), (.1, .1, .1), (.18, .06, .06), (.2, .02, .02)], I.steel, None, seg=20, loc=(2.1, -.32, .91)), tube("kh", [(2.03, -.32, 1.08), (2.1, -.32, 1.2), (2.17, -.32, 1.08)], .012, I.black))
@prop("wardrobe")
def _wa(o): w = o.get("w") or 1; m = woodc(o.get("color") or "#5a3a24"); b(0, 0, .06, w, .58, 2.0, m); b(-.03, -.03, 2.04, w + .06, .66, .07, m, .02); [(b(x + .02, .57, .12, w / 2 - .04, .025, 1.86, m), b(x + .08, .59, 1.1, w / 2 - .16, .012, .76, m), b(x + .08, .59, .24, w / 2 - .16, .012, .7, m)) for x in (0, w / 2)]; [ball("k", .025, (w / 2 + s * .06, -.62, 1.02), I.brass, seg=12) for s in (-1, 1)]
@prop("radiator")
def _ra(o): w = o.get("w") or 1; m = C("rad", "#d8d8d4", .4); [loft("rd", [(.08, .032, .055), (.12, .04, .065), (.58, .04, .065), (.63, .03, .05)], m, None, seg=14, loc=(.05 + i * .095, -.09, 0)) for i in range(int((w - .05) / .095))]; [rod("rp", (0, -.09, z), (w, -.09, z), .02, m, seg=8) for z in (.13, .57)]; c(w - .02, .09, 0, .015, .14, I.brass, seg=8)
@prop("boxes")
def _bx(o): cb = C("card", "#a8804e", .85); [(b(*q, cb, .012), b(q[0], q[1] + q[4] / 2 - .03, q[2] + .004, q[3], .06, q[5] - .002 + .003, C("tapeb", "#d8c8a0", .4), .0)) for q in ((-.3, -.25, 0, .6, .5, .42), (-.22, -.18, .42, .46, .38, .34))]; o.get("label") and painted(o["label"], 0, .21, .57, .09, "#3a2a1a")
@prop("toys")
def _ty(o): [b(x, y, z, .12, .12, .12, lacq(q), .012) for x, y, z, q in ((-.3, .1, 0, "#c0392b"), (-.15, .14, 0, "#2a62c9"), (-.22, .12, .12, "#f1c40f"))]; loft("ted", [(0, .08, .07), (.1, .09, .08), (.17, .06, .05)], cloth("#9a6a3a"), None, seg=20, loc=(.2, .1, 0)); ball("th", .07, (.2, .09, .23), cloth("#9a6a3a")); [ball("e", .028, (.2 + s * .05, .1, .29), cloth("#9a6a3a"), seg=10) for s in (-1, 1)]; b(.05, .25, .05, .36, .16, .12, lacq("#c62828"), .02); b(.29, .26, .15, .11, .14, .08, lacq("#c62828"), .02); [rod("w", (x, -.42, .05), (x, -.45, .05), .05, I.black, seg=14) for x in (.12, .34)]
@prop("coatrack")
def _cr2(o): m = woodc("#3a2a1a"); c(0, 0, 0, .19, .03, m); c(0, 0, 0, .028, 1.75, m); ball("t", .045, (0, 0, 1.77), m, seg=12); [tube("h", [(0, 0, 1.6), (.1 * cos(a), .1 * sin(a), 1.62), (.14 * cos(a), .14 * sin(a), 1.7)], .014, m) for a in [i * pi / 2 + .4 for i in range(4)]]; q = o.get("coat"); q and loft("ct", [(.75, .2, .09), (1.2, .17, .08), (1.5, .15, .07), (1.62, .05, .04)], cloth(q), None, seg=24, loc=(.05, -.13, 0))
@prop("trolley")
def _tr(o): b(-.45, -.28, .16, .9, .56, .03, I.steel); b(-.45, -.28, .74, .9, .56, .03, I.steel); [c(x, y, .08, .014, .92, I.steel, seg=8) for x in (-.42, .42) for y in (-.25, .25)]; rod("h", (-.42, .25, 1.0), (-.42, -.25, 1.0), .014, I.steel, seg=8); [b(-.38 + (i % 2) * .4, -.2, .77 + (i // 2) * .055, .34, .38, .05, cloth("#f4f4f0"), .02) for i in range(6)]; [b(-.38 + (i % 2) * .4, -.2, .19 + (i // 2) * .055, .34, .38, .05, cloth("#e8d8c8"), .02) for i in range(4)]; [rod("w", (x, -y - .015, .05), (x, -y + .015, .05), .05, I.black, seg=16) for x in (-.4, .4) for y in (-.24, .24)]
@prop("tank")
def _ta(o): m = C("tk", "#6a6e74", .4, metal=.7); loft("t", [(.12, .6, .6), (.18, .68, .68), (1.5, .68, .68), (1.62, .5, .5), (1.68, .1, .1)], m, None, seg=44); [loft("b", [(z, .69, .69), (z + .05, .69, .69)], I.iron, None, seg=44, cap=False) for z in (.3, .8, 1.3)]; [c(.5 * cos(a), .5 * sin(a), 0, .04, .16, I.iron, seg=10) for a in (.78, 2.35, 3.9, 5.5)]; c(0, 0, 1.6, .06, .3, I.iron); tube("p", [(.3, -.55, .9), (.42, -.75, .9), (.42, -.75, .05)], .035, I.brass); rod("g", (.1, -.67, 1.1), (.13, -.73, 1.1), .1, I.white, seg=24)
@prop("vent")
def _ve(o): b(-.35, -.35, 0, .7, .7, .48, I.steel); [b(-.3, .345, .08 + i * .06, .6, .015, .03, I.black) for i in range(6)]; [b(.345, -.3, .08 + i * .06, .015, .6, .03, I.black) for i in range(6)]; c(0, 0, .47, .28, .02, I.black, seg=32); [box("bl", (.24, .08, .01), (.12 * cos(a), .12 * sin(a), .5), I.steel, r=.003, rot=(.4, 0, a)) for a in [i * pi / 2 for i in range(4)]]; [loft("rg", [(.5, r, r), (.51, r, r)], I.iron, None, seg=32, cap=False, solid=.008) for r in (.1, .19, .28)]
def soft(x, y, z, w, d, h, m): return b(x, y, z, w, d, h, m, .06, bseg=5)
@prop("armchair")
def _ac(o): m = mat("ach" + (o.get("color") or ""), hexc(o.get("color") or "#6a3a3a"), .6, bump=.2, bscale=120); soft(-.35, -.35, .1, .7, .7, .24, m); soft(-.22, -.24, .32, .44, .56, .14, m); soft(-.35, -.37, .3, .7, .2, .56, m); [soft(x, -.33, .28, .15, .68, .3, m) for x in (-.37, .22)]; [c(x, y, 0, .025, .11, I.dark, seg=8) for x in (-.28, .28) for y in (-.28, .28)]
@prop("chair")
def _ch(o): m = cloth(o.get("color") or "#3a4a5a"); w = woodc("#2e1c10"); bk = o.get("back") or "n"; soft(-.21, -.21, .42, .42, .42, .07, m); [c(x, y, 0, .02, .43, w, seg=8) for x in (-.18, .18) for y in (-.18, .18)]; h, v = bk in ("n", "s"), -.2 if bk in ("n", "w") else .2; [rod("p", ((s * .18, -v, .42) if h else (v, s * .18, .42)), ((s * .18, -v * 1.12, .92) if h else (v * 1.12, s * .18, .92)), .02, w, seg=8) for s in (-1, 1)]; soft(*((-.2, v * 1.08 - .025, .62, .4, .05, .3) if h else (v * 1.08 - .025, -.2, .62, .05, .4, .3)), m)
def bed(w, frame, sheet, o): b(0, 0, .12, w, 2.1, .2, frame); [c(x, y, 0, .03, .14, I.iron, seg=8) for x in (.08, w - .08) for y in (.08, 2.0)]; b(0, 0, .3, w, .06, .75, frame, .02); soft(.03, .06, .3, w - .06, 2.02, .22, cloth("#eef0ee")); n = 2 if w > 1.5 else 1; [loft("pw", [(0, .8 * w / n * .5 * .9, .19, 0, 0, 5), (.05, .88 * w / n * .5 * .9, .22, 0, 0, 5), (.1, .7 * w / n * .5 * .9, .15, 0, 0, 5)], cloth("#ffffff"), None, seg=28, loc=(w * (i + .5) / n, -.36, .52)) for i in range(n)]; soft(-.02, .85, .33, w + .04, 1.24, .23, cloth(sheet)); soft(-.02, .76, .37, w + .04, .24, .21, cloth("#eef0ee"))
@prop("bed")
def _bd(o): bed(1.4, I.steel, o.get("sheet") or "#9fb2c4", o); [rod("rl", (x, -.3, .72), (x, -1.1, .72), .014, I.steel, seg=8) for x in (1.42,)]; [c(1.42, y, .3, .012, .42, I.steel, seg=8) for y in (.3, .7, 1.1)]
@prop("bed2")
def _b2(o): bed(1.6, woodc("#4a2a1a"), "#7a2438", o)
@prop("desk")
def _dk(o):
    w, d = o.get("w") or 1.4, o.get("d") or .7; m = woodc(o.get("color") or "#5a3a22"); b(0, 0, .7, w, d, .05, woodc(o.get("top") or "#6e4a2c"), .015); wide = w > .9; [b(x, .04, .03, .36 if wide else .05, d - .08, .68, m) for x in ((.03, w - .39) if wide else (.02, w - .07))]; wide and [(b(x + .02, d - .045, .08 + i * .21, .32, .02, .18, m), b(x + .13, d - .025, .16 + i * .21, .1, .02, .02, I.brass)) for x in (.03, w - .39) for i in range(3)]; b(.02, .03, .3, w - .04, .03, .4, m)
    if o.get("lamp"): c(.25, .2, .75, .08, .02, I.brass); tube("l", [(.25, -.2, .76), (.25, -.2, 1.05), (.32, -.26, 1.12)], .012, I.brass); loft("ls", [(0, .12, .07), (.06, .1, .06), (.1, .05, .03)], glow("bank", "#2fbf6a", 1.6, 1.6), None, seg=22, loc=(.34, -.27, 1.05))
    if o.get("screen"): x = min(.6, w - .56); b(x, .12, .84, .5, .05, .34, I.black, .02); b(x + .03, .165, .87, .44, .01, .28, glow("scr", "#5ac0d8", 1.6, 1.6)); c(x + .25, .14, .75, .03, .1, I.black); b(x, .3, .75, .5, .16, .015, I.black)
    b(w * .5 - .1, d * .55, .75, .2, .13, .01, I.white, 0)
@prop("sofa")
def _so(o): m = mat("sf" + (o.get("color") or ""), hexc(o.get("color") or "#5a1a2a"), .5, coat=.2, bump=.15, bscale=90); soft(0, 0, .1, 2, .8, .22, m); [soft(.17 + i * .555, .16, .3, .55, .62, .16, m) for i in range(3)]; soft(0, 0, .28, 2, .22, .55, m); [soft(x, 0, .25, .17, .78, .34, m) for x in (0, 1.83)]; [c(x, y, 0, .03, .11, I.dark, seg=8) for x in (.1, 1.9) for y in (.1, .7)]
@prop("plant")
def _pl(o): loft("pt", [(0, .16, .16), (.3, .21, .21), (.36, .23, .23), (.36, .18, .18), (.31, .17, .17)], C("ptw", "#d8d2c8", .5, coat=.3), None, seg=28); I.foliage(0, 0, .74, .34, 190, 1.9)
@prop("lamp")
def _la(o): q = o.get("color") or "#ffcf8a"; loft("lp", [(0, .16, .16), (.08, .15, .15), (.18, .08, .08), (.9, .06, .06), (1.0, .075, .075), (1.05, .05, .05), (4.1, .035, .035)], I.iron, None, seg=20); tube("a", [(0, 0, 4.0), (.06, 0, 4.22), (.3, 0, 4.28), (.5, 0, 4.22)], .028, I.iron); loft("hd", [(4.06, .17, .13), (4.12, .19, .14), (4.2, .1, .08), (4.24, .03, .03)], I.iron, None, seg=22, loc=(.52, 0, 0)); ball("bb", .12, (.52, 0, 4.08), glow("lam" + q, q, 26, 26), scale=(1.1, .85, .6), seg=18)
@prop("bench")
def _be(o):
    r = o.get("rot"); B = (lambda x, y, z, w, d, h, m: b(y, x, z, d, w, h, m)) if r else b
    for x in (-.72, .64): B(x, -.22, 0, .06, .05, .42, I.iron); B(x, .16, 0, .06, .05, .42, I.iron); B(x, -.26, .4, .06, .48, .04, I.iron); B(x, -.27, .42, .06, .05, .48, I.iron); B(x, .1, .42, .05, .05, .2, I.iron)
    [B(-.8, -.2 + i * .13, .44, 1.6, .1, .035, I.oak) for i in range(4)]; [B(-.8, -.25, .56 + i * .13, 1.6, .035, .1, I.oak) for i in range(3)]
@prop("tree")
def _tr2(o):
    tube("tk", [(0, 0, 0), (.03, .02, .7), (-.03, 0, 1.4), (.02, .02, 2.1)], .1, surf("bark", "plain", "#3a2a1c", "#1c130b", .95, bump=2)); [tube("br", [(0, 0, 1.4), (.25 * cos(a), .25 * sin(a), 1.9), (.5 * cos(a), .5 * sin(a), 2.4)], .04, surf("bark", "plain", "#3a2a1c")) for a in (.5, 2.4, 4.2)]; was = I.leafm; I.leafm = [C(f"nl{i}", q, .5, sss=.1) for i, q in enumerate(("#2c5a2c", "#1f4524", "#3d6e34"))]
    [I.foliage(.48 * cos(a), .48 * sin(a), z, r, 620, 1.05) for a, z, r in ((0, 2.45, .62), (1.7, 2.75, .6), (3.4, 2.4, .62), (5.0, 2.8, .6), (2.5, 3.2, .55))]; I.leafm = was
@prop("phone")
def _ph(o):
    r = lacq("#a81c1c"); [b(x, y, 0, .08, .08, 2.05, r) for x in (-.33, .25) for y in (-.33, .25)]; b(-.35, -.35, 0, .7, .7, .1, r); b(-.36, -.36, 1.95, .72, .72, .22, r, .03); loft("dm", [(2.16, .34, .34, 0, 0, 5), (2.24, .26, .26, 0, 0, 5), (2.29, .08, .08, 0, 0, 4)], r, None, seg=36); [b(-.27, .355, 2.0, .54, .012, .13, glow("phs", "#ffe6a8", 4, 4)), b(.355, -.27, 2.0, .012, .54, .13, glow("phs", "#ffe6a8", 4, 4))]; painted("TELEPHONE", 0, .37, 2.065, .085, "#1a1210"); painted("TELEPHONE", .37, 0, 2.065, .085, "#1a1210", "e")
    g = mat("phg", (.5, .6, .62), .05, alpha=.18); b(-.26, .29, .1, .52, .01, 1.85, g, 0); b(.29, -.26, .1, .01, .52, 1.85, g, 0)
    for i in range(1, 8): z = .1 + i * .232; b(-.26, .285, z, .52, .025, .025, r, .004); b(.285, -.26, z, .025, .52, .025, r, .004)
    for q in (-.09, .08): b(q, .285, .1, .022, .025, 1.85, r, .004); b(.285, q, .1, .025, .022, 1.85, r, .004)
    b(-.2, -.3, 1.0, .4, .12, .6, I.black); ball("lt", .07, (0, 0, 1.88), glow("phl", "#fff0c0", 14, 14), seg=12)
@prop("shelter")
def _sh(o):
    e0 = set(bpy.data.objects); g = mat("shg", (.35, .45, .5), .05, alpha=.25); [c(x, y, 0, .035, 2.2, I.iron, seg=12) for x in (-1.15, 1.15) for y in (-.42, .42)]; b(-1.15, -.45, .25, 2.3, .02, 1.75, g, 0); [b(-1.15 + i * .765, -.46, .2, .03, .04, 1.9, I.iron) for i in range(4)]; b(-1.25, -.55, 2.2, 2.5, 1.1, .07, I.iron, .02); b(-1.2, .53, 2.12, 2.4, .03, .16, C("shn", "#1c3a5a", .4)); painted("CALDER ST", 0, .565, 2.2, .12, "#eaf2f8"); [b(-1.0, -.28 + i * .11, .45, 2.0, .09, .03, I.oak) for i in range(3)]; [c(x, -.15, 0, .02, .45, I.iron, seg=8) for x in (-.8, .8)]; b(.62, -.43, .7, .45, .02, 1.1, glow("ad", "#9ec5ff", 1.3, 1.3)); b(-1.0, -.1, 2.17, 2, .06, .03, glow("sht", "#dff0ff", 7, 7))
    if o.get("rot"): e = empty("r", (0, 0, 0)); e.rotation_euler = (0, 0, pi / 2); [setattr(q, "parent", e) for q in bpy.data.objects if q not in e0 and q != e and not q.parent]
@prop("vending")
def _vm(o): m = lacq("#8a1420"); b(-.45, -.4, 0, .9, .78, 1.9, m, .04); b(-.38, .375, .5, .56, .02, 1.25, glow("vml", "#cfe6ff", .8, .8)); [(b(-.37, .385, .6 + r * .24, .54, .02, .015, I.steel, 0), [c(-.31 + i * .108, .4, .615 + r * .24, .035, .13, lacq(("#3fa9f5", "#f5c83f", "#e04040", "#5fd36a")[(r + i) % 4], .3), seg=12) for i in range(5)]) for r in range(5)]; b(.24, .38, .95, .15, .02, .5, I.black); b(.27, .4, 1.3, .09, .01, .08, glow("vmd", "#5aff9a", 3, 3), 0); b(-.35, .38, .18, .5, .025, .18, I.black); b(-.42, .38, 1.77, .84, .02, .1, glow("vmt", "#fff0d8", 4, 4)); painted("COLD DRINKS", 0, .41, 1.82, .09, "#8a1420")
@prop("cooler")
def _co(o): b(-.18, -.18, 0, .36, .36, .98, C("clr", "#e8ecef", .35), .03); loft("bt", [(.98, .07, .07), (1.04, .15, .15), (1.38, .15, .15), (1.44, .1, .1)], mat("h2o", (.25, .55, .8), .05, coat=1, alpha=.55), None, seg=24); b(-.1, .175, .62, .2, .02, .2, I.black); [b(x, .185, .74, .04, .05, .03, lacq(q)) for x, q in ((-.07, "#2a62c9"), (.03, "#c0392b"))]
@prop("shelf")
def _sf(o):
    w = o.get("w") or 2; m = C("shf", "#3a3f48", .5, metal=.4); b(0, .02, 0, w, .04, 1.8, m); [b(x, 0, 0, .04, .58, 1.8, m) for x in (0, w - .04)]; rr = random.Random(int(w * 7) + bool(o.get("booze")))
    for r in range(4):
        z = .1 + r * .44; b(.02, .02, z, w - .04, .55, .025, m); n = int(w / .115)
        for i in range(n):
            x = .1 + i * (w - .2) / (n - 1)
            if o.get("booze"): I.bottle(x, -.42, z + .025, rr.randint(0, 6), 1.05); i % 2 or I.bottle(x, -.24, z + .025, rr.randint(0, 6), 1.05)
            elif rr.random() < .5: c(x, .44, z + .025, .043, .13, lacq(rr.choice(("#e04040", "#3fa9f5", "#f5c83f", "#5fd36a", "#e8e8e8")), .3), seg=14)
            else: b(x - .045, .34, z + .025, .09, .15, rr.uniform(.16, .28), C("pk" + (q := rr.choice(("#d23a3a", "#3a7ac0", "#e0b83a", "#4aa35a", "#efe6d0", "#d87a2a"))), q, .6), .004)
@prop("fridge")
def _fr(o):
    w = o.get("w") or 1; b(0, 0, 0, w, .66, 2, C("frb", "#d8dde2", .35), .03); n = max(1, round(w / .8))
    for i in range(n): x0 = .04 + i * (w - .08) / n; dw = (w - .08) / n - .03; b(x0, .655, .2, dw, .015, 1.62, glow("fri", "#cfeeff", .9, .9)); [(b(x0, .665, .28 + r * .32, dw, .02, .015, I.steel, 0), [c(x0 + .06 + q * .1, .7, .295 + r * .32, .038, .16, lacq(("#3fa9f5", "#f5c83f", "#e04040", "#5fd36a", "#e8e8e8")[(r + q + i) % 5], .3), seg=12) for q in range(int(dw / .1))]) for r in range(5)]; [b(*q, I.steel, .006) for q in ((x0, .74, .18, dw, .025, .04), (x0, .74, 1.8, dw, .025, .04), (x0, .74, .18, .03, .025, 1.66), (x0 + dw - .03, .74, .18, .03, .025, 1.66))]; b(x0 + dw - .08, .77, .8, .025, .03, .4, I.steel)
@prop("cage")
def _cg(o):
    w, d = o.get("w") or 1, o.get("d") or 1; b(0, .1, 0, w, d - .1, .98, woodc("#3a2214")); b(-.03, .05, .98, w + .06, d - .02, .07, surf("mrb2", "plain", "#e2dccf", "#a89f8c", .2, bump=.05)); [b(.12 + i * (w - .24) / 3, d - .005, .15, (w - .24) / 3 - .1, .025, .72, woodc("#4a2c16")) for i in range(3)]
    for i in range(int(w * 11) + 1):
        x = i * w / int(w * 11); k = (x / w * 3) % 1; c(x, d - .06, 1.05 + (.42 if .22 < k < .78 else 0), .011, 1.3 - (.42 if .22 < k < .78 else 0), I.brass, seg=8)
    [rod("r", (0, -(d - .06), z), (w, -(d - .06), z), .02, I.brass, seg=10) for z in (1.75, 2.34)]; [b((k + .5) * w / 3 - .2, d - .3, 1.05, .4, .24, .025, I.brass) for k in range(3)]; [c(x, d - .06, 1.05, .035, 1.3, I.brass) for x in (0, w / 3, 2 * w / 3, w)]; b(-.05, d - .24, 2.35, w + .1, .26, .42, woodc("#2a170c"), .03); neon("CASHIER", w / 2, d + .04, 2.56, .26, "#ffd98a", k=7); [b(-.05, d + .02, z, w + .1, .02, .03, I.gilt, .004) for z in (2.38, 2.71)]
@prop("grave")
def _gr(o): h = o.get("h") or 1.1; m = surf("grv", "plain", "#8a877e", "#4a5240", .9, bump=1.2, wear=.7, scale=2); b(-.48, -.2, 0, .96, .4, .12, m); n = 14; V = [(x, y, z) for y in (-.09, .09) for x, z in [(-.38, .1), (.38, .1)] + [(.38 * cos(pi * i / n), h - .38 + .38 * sin(pi * i / n)) for i in range(n + 1)]]; q = n + 3; o_ = mesh("g", V, [tuple(range(q)), tuple(reversed(range(q, 2 * q)))] + [(i, i + q, (i + 1) % q + q, (i + 1) % q) for i in range(q)]); bm = bmesh.new(); bm.from_mesh(o_.data); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(o_.data); bm.free(); finish(o_, m, smooth=False, bevel=.02); painted(o["name"] if o.get("name") else "R.I.P.", 0, .1, h * .66, .15, "#2a2a26"); [b(-.2, .095, h * .66 - .15 - i * .08, .4, .006, .015, C("inkg", "#2a2a26", .9), 0) for i in range(2)]
@prop("pillar")
def _pi(o): h = o.get("h") or 4; m = surf("cnc" + (o.get("color") or ""), "plain", o.get("color") or "#c9b48a", None, .85, bump=.5, wear=.4); c(0, 0, 0, .36, .16, m, seg=36); c(0, 0, .16, .3, h - .4, m, seg=36); b(-.38, -.38, h - .25, .76, .76, .25, m, .02); o.get("color") and [loft("st", [(z, .303, .303), (z + .12, .303, .303)], C("hz" + str(i % 2), ("#d8b020", "#1a1a1a")[i % 2], .6), None, seg=36, cap=False) for i, z in enumerate((.5, .62, .74, .86))]
@prop("column")
def _cl(o):
    h = o.get("h") or 3.4; m = mat("colm", hexc("#e0d0a4"), .4, coat=.3); b(-.36, -.36, 0, .72, .72, .1, m, .015); c(0, 0, .1, .32, .1, I.gilt, seg=36); n = 40; loft("s", [(.2, .27, .27), (h - .5, .23, .23)], m, None, seg=36); [rod("f", (.262 * cos(a), .262 * sin(a), .24), (.226 * cos(a), .226 * sin(a), h - .54), .022, m, seg=6) for a in [i * pi / 8 for i in range(16)]]; loft("cp", [(h - .5, .24, .24), (h - .42, .26, .26), (h - .2, .38, .38)], I.gilt, None, seg=36); b(-.4, -.4, h - .2, .8, .8, .2, m, .02)
@prop("screens")
def _sc(o):
    w = o.get("w") or 3; b(0, 0, 0, w, .38, .8, I.black, .02); n = int(w * 2)
    for r in range(3):
        for i in range(n): x = .04 + i * (w - .04) / n; b(x, .06, .98 + r * .5, (w - .04) / n - .04, .05, .44, I.black, .01); q = ("#5a8aa8", "#4a7a6a", "#7a98b8", "#3a6a8a")[(i * 3 + r) % 4]; b(x + .025, .108, 1.005 + r * .5, (w - .04) / n - .09, .008, .39, glow("cctv" + q, q, .8, .8), 0); (i + r) % 3 and b(x + .08, .117, 1.03 + r * .5, .1 + .05 * (i % 3), .004, .12 + .06 * (r % 3), C("cctd", "#16242c", .5), 0)
    b(.1, .16, .8, w - .2, .18, .03, I.steel); [b(.16 + i * .09, .2, .83, .05, .05, .015, glow("btn" + str(i % 3), ("#ff5a3a", "#5aff9a", "#ffd34d")[i % 3], 3, 3), .004) for i in range(int((w - .3) / .09))]
@prop("rug")
def _ru(o): w, d = o.get("w") or 2, o.get("d") or 1.4; q = o.get("color") or "#5a1a2a"; b(0, 0, 0, w, d, .015, surf("rg" + q, "plain", tuple(min(1, v * 1.5) for v in hexc(q)), None, 1, bump=1.2, wear=.3), .004); y = C("rugb", "#c9a14a", .95); [b(*r, .016, y, 0) if False else box("rb", (r[2], r[3], .004), (r[0] + r[2] / 2, -(r[1] + r[3] / 2), .017), y, r=0) for r in ((.1, .1, w - .2, .03), (.1, d - .13, w - .2, .03), (.1, .1, .03, d - .2), (w - .13, .1, .03, d - .2))]; loft("md", [(.016, .34, .24), (.018, .34, .24)], y, None, seg=28, loc=(w / 2, -d / 2, 0)); [rod("fr", (x, -k * d, .008), (x, -k * d - (.05 if k else -.05), .004), .006, I.cream, seg=5) for x in [.04 + i * .06 for i in range(int(w / .06))] for k in (0, 1)]
@prop("wheel")
def _wh(o):
    b(-.5, -.25, 0, 1, .5, 1.05, woodc("#2a170c"), .03); b(-.42, .245, .14, .84, .02, .78, woodc("#4a2a14")); painted("BIG SIX", 0, .275, .55, .19, "#f0d78c"); cz, R = 2.05, .8; rod("rm", (0, .06, cz), (0, -.04, cz), R * 1.17, woodc("#3a1e0c"), seg=64); rod("rg", (0, -.03, cz), (0, -.055, cz), R * 1.03, I.gilt, seg=64); b(-.08, -.1, 1.0, .16, .14, .5, woodc("#2a170c")); cols = ("#d9c27a", "#3f74c9", "#d9c27a", "#7d45c0", "#d9c27a", "#3f74c9", "#2a8e52", "#d9c27a", "#c22f3a", "#3f74c9", "#d9c27a", "#7d45c0")
    for i in range(24): a0, a1 = i / 24 * 2 * pi, (i + 1) / 24 * 2 * pi; o_ = mesh("w", [(0, -.06, cz)] + [(R * cos(a0 + (a1 - a0) * k / 4), -.06, cz + R * sin(a0 + (a1 - a0) * k / 4)) for k in range(5)], [(0, 1, 2, 3, 4, 5)]); finish(o_, lacq(cols[i % 12]), smooth=False); rod("pg", (R * .97 * cos(a0), -.05, cz + R * .97 * sin(a0)), (R * .97 * cos(a0), -.13, cz + R * .97 * sin(a0)), .014, I.brass, seg=8)
    [ball("bu", .026, (R * 1.1 * cos(a), -.06, cz + R * 1.1 * sin(a)), I.bulb, seg=8) for a in [i * pi / 12 for i in range(24)]]; rod("hub", (0, -.05, cz), (0, -.1, cz), R * .2, I.gilt, seg=36); rod("ptr", (0, -.12, cz + R * 1.24), (0, -.12, cz + R * .93), .05, I.red, r2=.01, seg=12); b(-.55, -.12, 3.05, 1.1, .2, .32, woodc("#2a170c"), .02); neon("BIG SIX", 0, .1, 3.21, .22, "#ffd98a", k=7)
@prop("pusher")
def _pu(o):
    m = lacq("#3a1e58"); b(-.6, -.5, 0, 1.2, 1, .85, m, .03); b(-.32, .49, .26, .64, .03, .3, I.black); b(-.3, .5, .27, .6, .08, .05, I.gilt); b(-.55, -.45, .85, 1.1, .92, .02, C("pfl", "#2f6d8e", .3, coat=.6)); b(-.55, -.45, .87, 1.1, .34, .14, I.steel); rr = random.Random(6); gold = mat("coin", (.85, .58, .16), .25, 1); [c(rr.uniform(-.5, .5), rr.uniform(-.08, .45), .87 + .012 * rr.randint(0, 3), .055, .012, gold, seg=16) for _ in range(150)]; [c(rr.uniform(-.5, .5), rr.uniform(-.42, -.14), 1.01, .055, .012, gold, seg=16) for _ in range(34)]
    g = mat("pgl", (.7, .8, .85), .03, alpha=.12); b(-.58, .48, .86, 1.16, .012, .7, g, 0); b(.57, -.48, .86, .012, .96, .7, g, 0); [b(x, .46, .85, .04, .04, .72, I.gilt) for x in (-.6, .56)]; b(-.6, -.5, 1.55, 1.2, .3, .85, m, .03); b(-.54, -.21, 1.62, 1.08, .02, .7, glow("pub", "#5a2a9a", 1.2, 1.2)); neon(o.get("label") or "COIN PUSHER", 0, -.17, 2.1, .19, "#ffd34d", k=7); neon("JACKPOTS", 0, -.17, 1.8, .13, "#ff6a6a", k=6); [ball("b", .024, (-.55 + i * .1, .19, 2.36), I.bulb, seg=8) for i in range(12)]
@prop("bin")
def _bn(o): loft("b", [(.02, .17, .17), (.66, .22, .22)], C("bin", "#2f3a40", .5, metal=.5), None, seg=30); [rod("s", (.182 * cos(a), .182 * sin(a), .06), (.226 * cos(a), .226 * sin(a), .62), .01, I.iron, seg=6) for a in [i * pi / 9 for i in range(18)]]; loft("l", [(.66, .24, .24), (.7, .24, .24), (.78, .12, .12), (.79, .03, .03)], I.steel, None, seg=30); c(0, 0, .78, .03, .05, I.steel, seg=10)
@prop("crate")
def _cr3(o): m = surf("crt" + (o.get("color") or ""), "plank", o.get("color") or "#7a5c34", None, .8, scale=1.4, wear=.5); b(-.38, -.38, .02, .76, .76, .76, m); [b(*q, m) for z in (0, .7) for q in ((-.4, .37, z, .8, .035, .1), (.37, -.4, z, .035, .8, .1), (-.4, -.4, z, .8, .8, .02) if z else (-.4, -.4, z, .1, .1, .02))]; [b(x, .37, .08, .1, .035, .66, m) for x in (-.4, .3)]; [b(.37, y, .08, .035, .1, .66, m) for y in (-.4, .3)]; box("dg", (.86, .03, .08), (0, -.385, .4), m, r=.005, rot=(0, .8, 0))
@prop("hydrant")
def _hy(o): r = lacq("#a81c1c"); loft("h", [(0, .15, .15), (.05, .15, .15), (.07, .1, .1), (.45, .1, .1), (.48, .13, .13), (.52, .13, .13), (.6, .07, .07), (.64, .03, .03)], r, None, seg=24); [rod("n", (0, 0, .34), q, .05, r, seg=14) for q in ((.17, 0, .34), (0, -.17, .34), (-.17, 0, .34))]
@prop("pew")
def _pw(o): m = woodc("#5a3820"); b(.03, .1, .4, 2.34, .38, .05, m); b(.03, .02, .4, 2.34, .05, .55, m); b(.0, .0, .93, 2.4, .1, .05, m); [b(x, 0, 0, .07, .5, .62, m, .02) for x in (0, 2.33)]; b(.1, .1, .0, .05, .3, .4, m)
@prop("altar")
def _al(o): st = surf("alt", "plain", "#e8e2d4", "#a8a090", .5, bump=.2); b(-.9, -.46, 0, 1.8, .92, .12, st); b(-.72, -.34, .12, 1.44, .68, .8, st); b(-.82, -.42, .92, 1.64, .84, .08, st, .02); b(-.3, -.43, .4, .6, .87, .615, cloth("#f4f0ea"), .01); b(-.02, .44, .5, .04, .01, .34, I.gilt); b(-.1, .44, .7, .2, .01, .04, I.gilt); [(c(x, 0, 1, .06, .02, I.brass), c(x, 0, 1.02, .015, .14, I.brass), c(x, 0, 1.16, .025, .22, I.cream), ball("fl", .022, (x, 0, 1.42), glow("flm", "#ffb040", 30, 30), scale=(1, 1, 1.9), seg=8)) for x in (-.55, .55)]; b(-.018, -.1, 1, .036, .03, .5, I.gilt); b(-.13, -.1, 1.3, .26, .03, .036, I.gilt)
@prop("piano")
def _pn(o): lac = mat("lac", (.012, .012, .013), .06, coat=1); b(0, 0, 0, 1.6, .42, 1.15, lac, .03); b(-.02, -.02, 1.15, 1.64, .46, .04, lac, .015); b(0, .4, .62, 1.6, .34, .1, lac, .02); b(.06, .5, .72, 1.48, .2, .025, I.white, .004); [b(.1 + i * .054, .5, .745, .022, .12, .018, I.black, 0) for i in range(27) if i % 7 not in (2, 6)]; [b(x, .42, 0, .07, .3, .62, lac) for x in (0, 1.53)]; b(.35, .41, .82, .9, .03, .26, I.cream, .005); b(.4, .95, .42, .8, .32, .08, I.leather, .03); [c(x, y, 0, .02, .43, lac, seg=8) for x in (.46, 1.14) for y in (1.0, 1.22)]
@prop("fence")
def _fe(o): n = o.get("len") or 4; r = o.get("rot"); q = (lambda t, z: (0, -t, z)) if r else (lambda t, z: (t, 0, z)); [rod("f", q(i * .16, 0), q(i * .16, 1.2), .012, I.iron, seg=6) for i in range(int(n / .16) + 1)]; [rod("f", q(0, z), q(n, z), .022, I.iron, seg=8) for z in (.16, 1.08)]; [(rod("f", q(t, 0), q(t, 1.3), .04, I.iron, seg=10), ball("k", .055, q(t, 1.34), I.iron, seg=10)) for t in [i * n / max(1, round(n / 2.5)) for i in range(max(1, round(n / 2.5)) + 1)]]; [rod("sp", q(i * .16, 1.2), q(i * .16, 1.28), .02, I.iron, r2=.002, seg=6) for i in range(int(n / .16) + 1)]
@prop("tape")
def _tp(o):
    A_, B_ = (o.get("x0") or 0, o.get("y0") or 0), (o["x1"] if o.get("x1") is not None else 2, o.get("y1") or 0); [b(x - .07, y - .07, 0, .14, .14, 1.05, woodc("#4a3f30")) for x, y in (A_, B_)]; n = 40; V = []
    for i in range(n + 1): t = i / n; x, y = A_[0] + (B_[0] - A_[0]) * t, A_[1] + (B_[1] - A_[1]) * t; z = .95 - .25 * 4 * t * (1 - t); V += [(x, -y, z), (x, -y, z - .08)]
    o_ = mesh("tp", V, [(i * 2, i * 2 + 1, i * 2 + 3, i * 2 + 2) for i in range(n)]); [o_.data.materials.append(q) for q in (C("tpy", "#d8b428", .4), I.black)]; [setattr(f, "material_index", 1 if i % 4 == 3 else 0) for i, f in enumerate(o_.data.polygons)]
@prop("tv")
def _tv(o): w = o.get("w") or 1.2; b(0, .02, .8, w, .07, .7, I.black, .015); b(.04, .085, .84, w - .08, .008, .62, glow("tvn", "#5a9ad0", .9, .9), 0)
@prop("mirror")
def _mi(o): b(-.32, 0, .3, .64, .06, 1.5, I.gilt, .02); b(-.27, .05, .35, .54, .015, 1.4, mat("mirr", (.8, .85, .88), .03, 1), 0)
@prop("canopy")
def _ca(o):
    w, d, h = o.get("w") or 6, o.get("d") or 1.6, o.get("h") or 3.1; [(c(x, d - .2, 0, .09, .1, I.gilt), c(x, d - .2, .1, .05, h - .1, I.gilt)) for x in (.2, w - .2)]; b(0, 0, h, w, d, .34, lacq("#3a0f1c", .25), .03); [b(-.02, d - .01, h + z, w + .04, .04, .05, I.gilt, .006) for z in (0, .29)]; [b(w - .01, -.02, h + z, .04, d + .04, .05, I.gilt, .006) for z in (0, .29)]; [ball("bu", .036, (.1 + i * (w - .2) / int(w * 6), -d - .03, h + .17), I.bulb, seg=8) for i in range(int(w * 6) + 1)]; [ball("bu", .036, (w + .03, -.1 - i * (d - .2) / int(d * 6), h + .17), I.bulb, seg=8) for i in range(int(d * 6) + 1)]; b(.1, .1, h - .02, w - .2, d - .2, .02, glow("cnu", "#ffd890", 3, 3), 0)
@prop("backbar")
def _bb(o):
    w = o.get("w") or 3; b(0, 0, 0, w, .5, .96, woodc("#2a1a10")); b(-.02, 0, .96, w + .04, .53, .05, lacq("#5a2c14", .15), .015); n = round(w / .6); [b(.03 + i * w / n, .49, .12, w / n - .06, .02, .72, woodc("#3a2416")) for i in range(n)]; b(0, 0, 1, w, .06, 1.45, woodc("#1a120c")); b(.08, .055, 1.05, w - .16, .012, 1.3, mat("mirr", (.8, .85, .88), .03, 1), 0); b(-.05, 0, 2.42, w + .1, .34, .1, woodc("#3a2416"), .02); [b(.02, .05, z, w - .04, .24, .03, I.oak) for z in (1.42, 1.86)]; [I.bottle(.1 + i * (w - .2) / int(w * 8), -.18 if z > 1.1 else -.22, z, (i * 5 + int(z * 7)) % 7, 1.05) for z in (1.01, 1.45, 1.89) for i in range(int(w * 8) + 1)]; [b(x, .0, 1.0, .06, .3, 1.42, woodc("#3a2416")) for x in ([0, w - .06] + ([w / 2 - .03] if w > 4 else []))]; b(.1, .1, 2.39, w - .2, .1, .02, glow("bbl", "#ffb060", 9, 9), 0)
@prop("pool")
def _po(o):
    w, d = o.get("w") or 2.4, o.get("d") or 1.3; [loft("lg", [(0, .06, .06), (.1, .05, .05), (.4, .08, .08), (.62, .08, .08)], woodc("#3a2214"), None, seg=16, loc=(x, -y, 0)) for x in (.17, w - .17) for y in (.17, d - .17)]; b(0, 0, .62, w, d, .18, woodc("#4a2a16"), .04); b(.1, .1, .795, w - .2, d - .2, .02, mat("ftp", hexc(o.get("cloth") or "#1e6a3a"), .95, bump=.5, bscale=260)); [b(*q, .76, *r, .08, woodc("#5a3a1e"), .03) if False else box("rl", (r[0], r[1], .09), (q[0] + r[0] / 2, -(q[1] + r[1] / 2), .815), woodc("#6a4424"), r=.03, bseg=4) for q, r in (((0, 0), (w, .11)), ((0, d - .11), (w, .11)), ((0, 0), (.11, d)), ((w - .11, 0), (.11, d)))]; [c(x, y, .8, .058, .066, mat("pkt", (.002, .002, .002), 1), seg=18) for x, y in ((.12, .12), (w / 2, .09), (w - .12, .12), (.12, d - .12), (w / 2, d - .09), (w - .12, d - .12))]
    B_ = o.get("balls") or [[w * .7, d / 2, "#ffffff"], [w * .3, d / 2, "#c0392b"], [w * .26, d / 2 - .06, "#f1c40f"], [w * .26, d / 2 + .06, "#c0392b"], [w * .22, d / 2, "#111111"], [w * .22, d / 2 - .12, "#f1c40f"], [w * .22, d / 2 + .12, "#c0392b"]]; [ball("bl", .03, (x, -y, .845), lacq(q if len(q) == 7 else "#" + "".join(2 * ch for ch in q[1:]), .08), seg=16) for x, y, q in B_]; rod("cue", (w * .82, -d * .85, .87), (w * .45, -d * .68, .85), .012, I.oak, r2=.007, seg=8)
    if o.get("lamp") is not False: [rod("ch", (w / 2 + s * .35, -d / 2, 1.9), (w / 2 + s * .35, -d / 2, 3.0), .008, I.brass, seg=6) for s in (-1, 1)]; loft("sh", [(1.72, .55, .2, 0, 0, 4), (1.86, .42, .1, 0, 0, 4), (1.9, .38, .06, 0, 0, 4)], C("gsh", "#125a34", .3, coat=1), None, seg=30, loc=(w / 2, -d / 2, 0)); b(w / 2 - .48, d / 2 - .15, 1.7, .96, .3, .02, glow("pll", "#fff2c8", 8, 8), 0)
@prop("jukebox")
def _jb(o): P("jukebox")
@prop("piecase")
def _pc(o): w = o.get("w") or 1; b(0, 0, 0, w, .58, .88, C("pcb", "#c8c0b0", .4)); b(-.02, -.02, .88, w + .04, .62, .04, I.steel); b(.05, .06, .92, w - .1, .46, .46, mat("cg", (.6, .75, .8), .05, alpha=.2), 0); [b(*q, I.steel, .004) for q in ((.04, .5, .92, w - .08, .02, .02), (.04, .5, 1.37, w - .08, .02, .02), (.04, .04, 1.37, .02, .48, .02), (w - .06, .04, 1.37, .02, .48, .02), (.04, .5, .92, .02, .02, .46), (w - .06, .5, .92, .02, .02, .46))]; [(c(.22 + i * .28, .3, z, .11, .02, I.white, seg=24), c(.22 + i * .28, .3, z + .02, .1, .05, C("pie" + str(i), ("#b3222b", "#d4a017", "#8a4a2a")[i], .6), seg=24), loft("cr", [(z + .02, .11, .11), (z + .075, .115, .115)], C("crust", "#c98a4a", .8), None, seg=24, cap=False, solid=.012, loc=(.22 + i * .28, -.3, 0))) for i in range(3) for z in (.93, 1.15)]; b(.06, .08, 1.13, w - .12, .42, .012, mat("cg", (.6, .75, .8), .05, alpha=.3), 0); b(.1, .1, 1.35, w - .2, .04, .02, glow("pcl", "#fff0d0", 9, 9), 0)
@prop("coffee")
def _cf(o): z = o.get("z") or .95; b(-.2, -.15, z, .4, .3, .05, I.black, .01); b(-.2, -.15, z, .4, .12, .45, I.black, .02); b(-.2, -.15, z + .36, .4, .28, .1, I.steel, .02); [(loft("j", [(0, .06, .06), (.03, .075, .075), (.1, .07, .07), (.14, .04, .04)], mat("cofg", (.1, .03, .01), .05, coat=1), None, seg=20, loc=(x, -.05, z + .05)), tube("h", [(x + .06, -.06, z + .16), (x + .11, -.08, z + .14), (x + .07, -.07, z + .07)], .01, I.black)) for x in (-.09, .09)]; ball("l", .012, (.15, -.135, z + .41), glow("cfl", "#ff4a2a", 8, 8), seg=8)
@prop("till")
def _ti(o): z = o.get("z") or .95; b(-.2, -.15, z, .4, .32, .12, I.black, .015); box("k", (.36, .2, .05), (0, -.06, z + .15), I.steel, r=.01, rot=(.4, 0, 0)); [box("ky", (.035, .025, .012), (-.13 + (i % 6) * .05, -.02 - (i // 6) * .045, z + .185 - (i // 6) * .018), I.cream, r=.004, rot=(.4, 0, 0)) for i in range(18)]; b(-.15, -.12, z + .2, .3, .08, .15, I.black, .015); b(-.12, -.042, z + .23, .24, .01, .09, glow("tilg", "#5aff9a", 2.4, 2.4), 0)
@prop("bottles")
def _bo(o): [I.bottle(i * .18, 0, o.get("z") or 1.05, i * 3 + 1, 1.1) for i in range(o.get("n") or 3)]
@prop("glass")
def _gl(o): z = o.get("z") or 1.05; c(0, 0, z, .036, .1, mat("beer", hexc("#d8922a"), .08, coat=1), seg=16); loft("g", [(z, .042, .042), (z + .15, .048, .048)], mat("gg", (.8, .85, .88), .03, alpha=.3), None, seg=18, cap=False, solid=.004)
@prop("cafetable")
def _ct(o): c(0, 0, 0, .24, .03, I.iron, seg=28); c(0, 0, 0, .035, .72, I.iron); c(0, 0, .71, .4, .035, C("cft" + (o.get("color") or ""), o.get("color") or "#e8e0d0", .25, coat=.5), seg=44); loft("e", [(.712, .402, .402), (.742, .402, .402)], I.brass, None, seg=44, cap=False); o.get("cup") and (c(.1, .02, .745, .08, .01, I.white, seg=24), loft("cu", [(.755, .035, .035), (.815, .048, .048)], I.white, None, seg=20, cap=False, solid=.005, loc=(.1, -.02, 0)), c(.1, .02, .76, .04, .045, C("cofl", "#2a140a", .2), seg=18))
@prop("booth")
def _bth(o):
    q = o.get("color") or "#a31a2a"; m = mat("bth" + q, hexc(q), .35, coat=.4); w = o.get("w") or 1.6
    for y, by in ((0, 0), (1.2, 1.52)): b(.02, y, 0, w - .04, .5, .14, I.black); soft(0, y, .14, w, .5, .32, m); soft(0, by, .4, w, .18, .6, m); [b(.18 + i * .22, (.178 if by == 0 else 1.51), .5, .012, .012, .46, I.cream, 0) for i in range(int((w - .2) / .22))]
    c(w / 2, .85, 0, .05, .7, I.steel); b(.03, .55, .7, w - .06, .6, .045, C("btp", "#e8e0d0", .2, coat=.7), .015); b(.015, .535, .705, w - .03, .63, .03, I.steel, .01); [c(w / 2 + x, .78, .745, .028, .13, lacq(k, .3), r2=.018, seg=12) for x, k in ((-.05, "#c0201c"), (.04, "#e0b020"))]; b(w / 2 - .12, .68, .745, .24, .05, .09, I.steel, .01); c(.35, .95, .745, .12, .012, I.white, seg=24)
@prop("newsstand")
def _ns(o): g = C("nsg", "#1e4a3a", .5); b(-.6, -.3, 0, 1.2, .56, .95, g); b(-.62, -.32, .95, 1.24, .62, .04, I.oak); [c(x, .25, .98, .025, .95, I.iron, seg=10) for x in (-.56, .56)]; b(-.6, -.3, .98, 1.2, .03, .95, g); [(b(-.7 + i * .2, -.4, 1.92, .201, .85, .05, cloth(("#1e5a44", "#e8e2d0")[i % 2]), .0), b(-.7 + i * .2, .44, 1.82, .201, .012, .12, cloth(("#1e5a44", "#e8e2d0")[i % 2]), 0)) for i in range(7)]; rr = random.Random(2); [(b(-.54 + i * .28, -.05 + j * .15, .99 + (1 - j) * .02, .24, .13, .06, I.white, .004), b(-.52 + i * .28, -.04 + j * .15, 1.075 - j * .02, .2, .05, .003, I.black, 0)) for i in range(4) for j in range(2)]; [b(-.55 + i * .185, -.265, 1.25 + r * .33, .16, .02, .24, C("mg" + (q := rr.choice(("#c0392b", "#2471a3", "#d4a017", "#7d3c98", "#1e8449", "#e8e8e8"))), q, .4), .003) for i in range(6) for r in range(2)]; [b(-.52 + i * .27, .255, .3, .23, .02, .42, C("np", "#d8d4c8", .8), .003) for i in range(4)]; [b(-.5 + i * .27, .27, .6, .19, .01, .07, I.black, 0) for i in range(4)]; ball("lt", .05, (0, -.05, 1.84), glow("nsl", "#ffe6b0", 16, 16), seg=10)
@prop("hotdog")
def _hd(o): b(-.6, -.35, .32, 1.2, .7, .62, I.steel, .03); b(-.62, -.37, .94, 1.24, .74, .04, I.steel); [b(-.4 + i * .42, -.2, .98, .36, .36, .02, I.black) for i in range(2)]; [rod("sg", (-.36, -.12 + i * .07 - .05, 1.02), (-.1, -.12 + i * .07 - .05, 1.02), .025, C("sau", "#9a3a1c", .35, coat=.5), seg=10) for i in range(4)]; [c(.12 + i * .1, .05, .98, .03, .16, lacq(q, .3), r2=.015, seg=12) for i, q in enumerate(("#c0201c", "#e0b020", "#3a7a2a"))]; [(rod("w", (x, -.36, .2), (x, -.41, .2), .2, C("tyre", "#0d0d0f", .8), seg=30), rod("h", (x, -.41, .2), (x, -.42, .2), .12, I.steel, seg=24)) for x in (-.34, .34)]; c(0, -.1, .98, .025, 1.2, I.steel); loft("um", [(1.92, .78, .78), (2.05, .55, .55), (2.18, .06, .06)], C("umr", "#c0392b", .6), None, seg=8, cap=False, solid=.012, loc=(0, .1, 0)); painted("HOT DOGS", 0, .36, .66, .17, "#c0201c"); ball("lt", .04, (0, -.05, 1.84), glow("nsl", "#ffe6b0", 16, 16), seg=10)
@prop("candles")
def _cn(o): b(-.4, -.2, 0, .8, .4, .06, I.iron); [c(x, y, 0, .02, .85, I.iron, seg=8) for x in (-.36, .36) for y in (-.16, .16)]; [b(-.42, -.2 + r * .15, .7 + (2 - r) * .1, .84, .12, .02, I.iron) for r in range(3)]; [(c(-.34 + (i % 6) * .136, -.14 + (i // 6) * .15, .72 + (2 - i // 6) * .1, .03, .06, mat("vot", hexc("#a81c1c"), .1, coat=1, alpha=.7), seg=14), (i * 7) % 18 < (o.get("lit") or 4) * 1.5 and ball("fl", .018, (-.34 + (i % 6) * .136, .14 - (i // 6) * .15, .8 + (2 - i // 6) * .1), glow("flm", "#ffb040", 30, 30), scale=(1, 1, 1.9), seg=8)) for i in range(18)]
@prop("display")
def _di(o): w = o.get("w") or 1.6; P_ = woodc("#3a2a1a"); b(0, 0, 0, w, .58, .5, P_); b(.02, .02, .5, w - .04, .54, .02, cloth("#3a0f1c"), 0); b(.02, .02, .52, w - .04, .54, .38, mat("cg", (.6, .75, .8), .05, alpha=.2), 0); [b(*q, I.brass, .004) for q in ((0, .56, .9, w, .02, .02), (0, 0, .9, .02, .58, .02), (w - .02, 0, .9, .02, .58, .02), (0, .56, .5, .02, .02, .4), (w - .02, .56, .5, .02, .02, .4))]; [(c(.12 + i * .16, .4, .52, .05, .02, I.gilt, seg=18), c(.12 + i * .16, .4, .54, .038, .004, I.white, seg=18)) if i % 3 == 0 else (ball("g", .024, (.12 + i * .16, -.36, .575), C("ruby" if i % 2 else "saph", "#e01030" if i % 2 else "#1040e0", .05, coat=1), seg=8), loft("r", [(.525, .035, .035), (.55, .035, .035)], I.gilt, None, seg=18, cap=False, solid=.008, loc=(.12 + i * .16, -.36, 0))) if i % 3 == 1 else b(.08 + i * .16, .25, .52, .1, .06, .04, I.steel, .01) for i in range(int((w - .1) / .16))]; b(.05, .06, .885, w - .1, .03, .015, glow("dsl", "#fff4dc", 9, 9), 0)
@prop("safe")
def _sa(o): m = C("saf", "#33424a", .4, coat=.3); b(-.35, -.35, .04, .7, .68, .96, m, .03); b(-.29, .325, .1, .58, .03, .84, C("saf2", "#4a5c66", .35, coat=.3), .015); rod("d", (-.06, -.35, .6), (-.06, -.4, .6), .085, I.steel, seg=28); rod("h", (.14, -.35, .5), (.14, -.42, .5), .02, I.brass, seg=10); [rod("w", (.14, -.42, .5), (.14 + .1 * cos(a), -.42, .5 + .1 * sin(a)), .012, I.brass, seg=8) for a in (.5, 2.6, 4.7)]
@prop("arcade")
def _ar(o): m = lacq("#1a1a4a"); b(-.35, -.3, 0, .7, .6, .85, m, .02); b(-.35, -.3, .85, .7, .35, .95, m, .02); b(-.35, -.3, 1.62, .7, .5, .2, m, .02); b(-.27, .045, 1.0, .54, .012, .5, glow("arc", "#7a5af0", 1.4, 1.4), 0); b(-.33, .05, .84, .66, .26, .05, I.black); c(-.15, .2, .88, .012, .1, I.steel, seg=8); ball("j", .03, (-.15, -.2, .99), I.red, seg=12); [c(.05 + i * .09, .2, .89, .025, .015, lacq(q), seg=12) for i, q in enumerate(("#ffd34d", "#5aff9a", "#ff5a8a"))]; neon(o.get("label") or "GALAXIA", 0, .215, 1.72, .14, "#9fd3ff", k=6)
@prop("filing")
def _fi(o): m = C("fil", "#6a7078", .4, metal=.4); b(0, 0, 0, .5, .58, 1.3, m); [(b(.025, .575, .04 + i * .315, .45, .02, .29, m), b(.17, .595, .2 + i * .315, .16, .02, .025, I.steel), b(.19, .595, .1 + i * .315, .12, .006, .05, I.cream, 0)) for i in range(4)]
@prop("ivstand")
def _iv(o): [rod("l", (0, 0, .06), (.22 * cos(a), .22 * sin(a), .04), .014, I.steel, seg=8) for a in [i * 2 * pi / 5 for i in range(5)]]; c(0, 0, .04, .013, 1.9, I.steel, seg=10); tube("h", [(-.13, 0, 1.88), (-.12, 0, 1.95), (0, 0, 1.94), (.12, 0, 1.95), (.13, 0, 1.88)], .008, I.steel); loft("bg", [(1.56, .03, .02), (1.6, .075, .03), (1.8, .075, .03), (1.84, .02, .015)], mat("ivb", (.75, .85, .9), .05, coat=1, alpha=.55), None, seg=20, loc=(.13, 0, 0)); tube("t", [(.13, 0, 1.56), (.12, -.08, 1.2), (.2, -.12, .8)], .006, I.white)
@prop("monitor")
def _mo(o): c(0, 0, 0, .15, .03, I.steel); c(0, 0, 0, .02, .82, I.steel); b(-.17, -.1, .82, .34, .2, .28, C("mnb", "#d8dce0", .4), .02); b(-.14, .1, .86, .28, .01, .2, I.black, 0); tube("w", [(-.13 + i * .026, -.115, .96 + (0, 0, 0, .02, -.02, .07, -.05, .01, 0, 0, 0)[i]) for i in range(11)], .005, glow("ecg", "#5aff9a", 6, 6), bres=1)
@prop("floorlamp")
def _fl(o): c(0, 0, 0, .15, .03, I.brass, seg=28); c(0, 0, 0, .014, 1.45, I.brass, seg=10); loft("s", [(1.34, .21, .21), (1.64, .14, .14)], glow("lsh", "#ffd9a0", 3.0, 3.0), None, seg=32, cap=False, solid=.008)
@prop("bags")
def _bg(o): m = mat("bag", (.012, .012, .014), .3, bump=.9, bscale=14, coat=.4); [(loft("b", [(0, .15, .15), (.08, .21, .2), (.22, .19, .18), (.33, .07, .06), (.36, .03, .03), (.42, .07, .05)], m, None, seg=22, loc=(x, -y, 0))) for x, y in ((0, 0), (.32, .02), (.06, .3))]
@prop("mailbox")
def _mb(o): m = lacq("#2a3a8a"); [c(x, y, 0, .02, .3, I.iron, seg=8) for x in (-.16, .16) for y in (-.16, .16)]; b(-.2, -.2, .25, .4, .4, .65, m, .02); rod("t", (0, .2, .9), (0, -.2, .9), .2, m, seg=32); b(-.13, .195, .88, .26, .02, .03, I.black); painted("MAIL", 0, .205, .66, .12, "#e8ecf8")
@prop("stopsign")
def _ss(o): c(0, 0, 0, .025, 2.4, I.steel); b(-.25, -.02, 2.05, .5, .04, .4, C("bss", "#c0392b", .4), .03); painted("BUS", 0, .025, 2.3, .15, "#ffffff"); painted("17 · 40", 0, .025, 2.14, .09, "#ffffff")
@prop("trafficlight")
def _tl(o): c(0, 0, 0, .09, .2, I.iron); c(0, 0, 0, .045, 2.7, I.iron); b(-.13, -.1, 2.55, .26, .2, .78, I.black, .03); [(rod("v", (0, -.1, 3.15 - i * .23), (0, -.2, 3.13 - i * .23), .085, I.black, r2=.09, seg=20), rod("l", (0, -.1, 3.15 - i * .23), (0, -.115, 3.15 - i * .23), .075, C("tlo" + str(i), q, .3), seg=20)) for i, q in enumerate(("#3a0a0a", "#3a2a08", "#0a3a18"))]
@prop("sign")
def _sg(o): z = o.get("z") or 2.6; s = (o.get("size") or 10) / 40; col = o.get("color") or "#ff3b6b"; neon(o["text"], 0, 0, z, s * 1.42, col, o.get("side") or "s", k=9)

OPTS = {"car": ("color", "rot", "taxi", "lights", "rev", "plate"), "slot": ("hot", "label"), "bar": ("w", "d"), "counter": ("w", "d", "color", "top"), "fusebox": ("on",), "reels": ("label", "w"), "stairs": ("w", "d", "down"), "bookcase": ("w", "color"), "kitchen": ("w", "color", "kettle"), "wardrobe": ("w", "color"), "radiator": ("w",), "boxes": ("label",), "coatrack": ("coat",), "armchair": ("color",), "chair": ("color", "back"), "bed": ("sheet",), "desk": ("w", "d", "color", "top", "lamp", "screen"), "sofa": ("color",), "lamp": ("color",), "bench": ("rot",), "shelter": ("rot",), "shelf": ("w", "booze"), "fridge": ("w",), "cage": ("w", "d"), "grave": ("h", "name"), "pillar": ("h", "color"), "column": ("h",), "screens": ("w",), "rug": ("w", "d", "color"), "pusher": ("label",), "crate": ("color",), "fence": ("len", "rot"), "tape": ("x0", "y0", "x1", "y1"), "tv": ("w",), "canopy": ("w", "d", "h"), "backbar": ("w",), "pool": ("w", "d", "cloth", "lamp", "balls"), "piecase": ("w",), "coffee": ("z",), "till": ("z",), "bottles": ("n", "z"), "glass": ("z",), "cafetable": ("color", "cup"), "booth": ("w", "color"), "candles": ("lit",), "display": ("w",), "arcade": ("label",), "locker": ("n", "w", "color"), "sign": ("text", "color", "z", "size", "side")}
def key(kind, o): f = lambda v: ("%.2f" % v).rstrip("0").rstrip(".") if isinstance(v, float) else "1" if v is True else json.dumps(v, separators=(",", ":")) if isinstance(v, list) else str(v); return kind + "".join(f"|{k}={f(o[k])}" for k in OPTS.get(kind, ()) if o.get(k) not in (None, False, ""))
SKIP = {"wall", "puddle", "steam", "cat", "glint", "demon", "person"}
def make(kind, o, x=0, y=0):
    """build one prop and stand it at a place on the map; returns what it's made of"""
    was = set(bpy.data.objects); f = PROPS[kind]; f(o, "counter") if kind == "counter" else f(o); new = [q for q in bpy.data.objects if q not in was]; I.LAMPS.clear(); e = empty("at", (x, -y, 0))
    for q in new:
        if not q.parent: q.parent = e
    e.scale = (1, 1, ZK); return new + [e]
def bounds(objs):
    dg = bpy.context.evaluated_depsgraph_get(); xs, ys = [], []
    for q in objs:
        if q.type in ("MESH", "FONT", "CURVE"):
            ev = q.evaluated_get(dg); mw = ev.matrix_world
            for v in ev.bound_box: a, d_ = scr(mw @ Vector(v)); xs.append(a); ys.append(d_)
    return min(xs), min(ys), max(xs), max(ys)
def isocam(x0, y0, w, h, px):
    """look at the rectangle of the screen that starts x0, y0 art pixels from the origin; px of picture to a 64-pixel tile"""
    sc = bpy.context.scene; q = bpy.data.cameras.new("c"); q.type = "ORTHO"; q.ortho_scale = max(w, h) / K_; o = link(bpy.data.objects.new("c", q)); q.clip_end = 2000; o.rotation_euler = FWD.to_track_quat("-Z", "Y").to_euler(); m = RT * ((x0 + w / 2) / K_) - UPV * ((y0 + h / 2) / K_); o.location = m - FWD * 400; sc.camera = o; r = sc.render; r.resolution_x = round(w * px / 64); r.resolution_y = round(h * px / 64); return o
def moon(k=1.0, sky=.55):
    sc = bpy.context.scene; l = bpy.data.lights.new("m", "SUN"); l.energy = 2.6 * k; l.angle = .08; l.color = (.86, .92, 1); o = link(bpy.data.objects.new("m", l)); o.rotation_euler = Vector((.62, .25, -.9)).to_track_quat("-Z", "Y").to_euler(); f = bpy.data.lights.new("f", "SUN"); f.energy = .7 * k; f.angle = .6; f.color = (1, .86, .7); o2 = link(bpy.data.objects.new("f", f)); o2.rotation_euler = Vector((-.7, .5, -.5)).to_track_quat("-Z", "Y").to_euler(); bg = sc.world.node_tree.nodes["Background"]; bg.inputs[0].default_value = (.62, .7, .86, 1); bg.inputs[1].default_value = sky

if __name__ == "__main__" and MODE == "props":
    PXT = int(ARGV[3]) if len(ARGV) > 3 else 128; SPP = int(ARGV[4]) if len(ARGV) > 4 else 32; ONLY = ARGV[5].split(",") if len(ARGV) > 5 else None
    want = {}
    for pl in L2.values():
        for t in pl["things"]:
            if t["kind"] in SKIP or t["kind"] not in PROPS: t["kind"] in SKIP or print("no model for", t["kind"]); continue
            want.setdefault(key(t["kind"], t["o"]), (t["kind"], t["o"]))
    for col in ("#2b3a55", "#6b6b6b", "#7a1e1e", "#1c1c1c", "#3f5a3a", "#e0e0e0", "#d8a820"):   # what drives by
        for rev in (False, True): o = dict(color=col, rot=True, lights=True, rev=rev); want[key("car", o)] = ("car", o)
    for rev in (False, True):
        for col in ("#2b3a55", "#6b6b6b", "#7a1e1e", "#1c1c1c", "#3f5a3a", "#e0e0e0", "#d8a820"): o = dict(color=col, rot=True, lights=True, rev=rev, taxi=True); want[key("car", o)] = ("car", dict(o, color="#d8a820"))
    for k in ("arcade", "crate", "toys", "piano", "safe"): want.setdefault(key(k, {}), (k, {}))
    if ONLY: want = {k: v for k, v in want.items() if v[0] in ONLY}
    sc = reset(); I.kit(); moon(); items = []; same = {}
    for k, (kind, o) in want.items():
        sig = kind + json.dumps({q: v for q, v in o.items() if q in OPTS.get(kind, ())}, sort_keys=True)
        if sig in same: same[sig][1].append(k); continue
        try: objs = make(kind, o)
        except Exception as e: import traceback; traceback.print_exc(); print("FAILED", k); continue
        same[sig] = it = [objs, [k]]; items.append(it)
    bpy.context.view_layer.update(); G_ = 5; rec = []
    for objs, ks in items: x0, y0, x1, y1 = bounds(objs); gl = 0; rec.append([objs, ks, math.floor(x0) - G_, math.floor(y0) - G_, math.ceil(x1 - x0) + 2 * G_ + 1, math.ceil(y1 - y0) + 2 * G_ + 1])
    rec.sort(key=lambda r: -r[5]); SW = 2048 * 64 // PXT * 2; x = y = rowh = 0; J = {}
    for objs, ks, x0, y0, w, h in rec:
        if x + w > SW: x = 0; y += rowh; rowh = 0
        dx, dy = x - x0, y - y0; sh = RT * (dx / K_) - UPV * (dy / K_); objs[-1].location = objs[-1].location + sh
        for k in ks: J[k] = [x, y, w, h, x0, y0]
        x += w; rowh = max(rowh, h)
    H_ = y + rowh; print(len(rec), "props", SW, "x", H_, "art px", flush=True); isocam(0, 0, SW, H_, PXT); sc.render.film_transparent = True; sc.render.image_settings.color_mode = "RGBA"; render(f"{OUT}/props.png", SPP, 0)
    from PIL import Image; im = Image.open(f"{OUT}/props.png"); im.save(f"{OUT}/props.webp", quality=88, method=6); json.dump({"px": PXT, "opts": OPTS, "at": J}, open(f"{OUT}/props.json", "w"), separators=(",", ":")); print("props", im.size, os.path.getsize(f"{OUT}/props.webp") // 1024, "KB")

# ================= whole places: python iso.py l2.json OUT place KEY[,KEY] [px] [samples] [only a crop: x0,y0,w,h in art px] =================
ACC = None
def acc():                                              # everything on the map hangs off one of these, so heights come out as the game draws them
    global ACC
    try: ACC.name
    except (AttributeError, ReferenceError): ACC = empty("world", (0, 0, 0)); ACC.scale = (1, 1, ZK)
    return ACC
def quad(pts, m, uv=None):
    o = mesh("q", pts, [tuple(range(len(pts)))]); o.data.materials.append(m)
    if uv: l = o.data.uv_layers.new(name="u"); [setattr(l.data[i], "uv", uv[i]) for i in range(len(pts))]
    return o
def picmat(name, path, alpha=False, emit=0, dull=1.0):
    m = bpy.data.materials.get(name)
    if m: return m
    m = bpy.data.materials.new(name); m.use_nodes = True; N, K = m.node_tree.nodes, m.node_tree.links; p = N["Principled BSDF"]; t = N.new("ShaderNodeTexImage"); t.image = bpy.data.images.load(path); t.extension = "CLIP"; K.new(t.outputs[0], p.inputs["Base Color"]); p.inputs["Roughness"].default_value = .45
    if alpha: q = N.new("ShaderNodeMath"); q.operation = "MULTIPLY"; q.inputs[1].default_value = dull; K.new(t.outputs[1], q.inputs[0]); K.new(q.outputs[0], p.inputs["Alpha"])
    if emit: K.new(t.outputs[0], p.inputs["Emission Color"]); p.inputs["Emission Strength"].default_value = emit
    return m
def wet(m, dry=.75, pool=.05, amount=.5, scale=.35, dark=.55):
    """rain on it: standing water in the low places, a dark sheen everywhere else"""
    if m.get("wet"): return m
    m["wet"] = 1; nt = m.node_tree; N, K = nt.nodes, nt.links; p = N["Principled BSDF"]; g = N.new("ShaderNodeNewGeometry"); n = N.new("ShaderNodeTexNoise"); n.inputs["Scale"].default_value = scale; n.inputs["Detail"].default_value = 5; n.inputs["Roughness"].default_value = .55; K.new(g.outputs["Position"], n.inputs[0]); r = N.new("ShaderNodeMapRange"); r.inputs[1].default_value = .62 - amount * .22; r.inputs[2].default_value = .70 - amount * .22; K.new(n.outputs[0], r.inputs[0])
    q = N.new("ShaderNodeMapRange"); q.inputs[3].default_value = dry; q.inputs[4].default_value = pool; K.new(r.outputs[0], q.inputs[0]); K.new(q.outputs[0], p.inputs["Roughness"]); b_ = p.inputs["Base Color"]; src = b_.links[0].from_socket if b_.links else None; mx = N.new("ShaderNodeMix"); mx.data_type = "RGBA"; K.new(r.outputs[0], mx.inputs[0])
    if src: K.new(src, mx.inputs[6]); d = N.new("ShaderNodeMix"); d.data_type = "RGBA"; d.inputs[0].default_value = dark; K.new(src, d.inputs[6]); d.inputs[7].default_value = (.004, .006, .01, 1); K.new(d.outputs[2], mx.inputs[7]); K.new(mx.outputs[2], b_)
    nl = p.inputs["Normal"].links
    if nl: bp = nl[0].from_node; s = N.new("ShaderNodeMapRange"); s.inputs[3].default_value = bp.inputs["Strength"].default_value; s.inputs[4].default_value = .03; K.new(r.outputs[0], s.inputs[0]); K.new(s.outputs[0], bp.inputs["Strength"])
    p.inputs["Coat Weight"].default_value = .25; p.inputs["Coat Roughness"].default_value = .2; return m
def carpet(name, a, c1, c2):                            # a lozenge and a knot to every tile, like the game's
    m = bpy.data.materials.get(name)
    if m: return m
    m = surf(name, "plain", a, None, .95, bump=.5, wear=.25); nt = m.node_tree; N, K = nt.nodes, nt.links; p = N["Principled BSDF"]; src = p.inputs["Base Color"].links[0].from_socket; g = N.new("ShaderNodeNewGeometry"); s = N.new("ShaderNodeSeparateXYZ"); K.new(g.outputs["Position"], s.inputs[0])
    def M(op, a_, b_=None): q = N.new("ShaderNodeMath"); q.operation = op; [K.new(v, q.inputs[i]) if hasattr(v, "links") or hasattr(v, "is_linked") else setattr(q.inputs[i], "default_value", v) for i, v in enumerate((a_, b_)) if v is not None]; return q.outputs[0]
    f = [M("ABSOLUTE", M("SUBTRACT", M("FRACT", s.outputs[i]), .5)) for i in (0, 1)]; d = M("ADD", f[0], f[1]); r = M("SQRT", M("ADD", M("MULTIPLY", f[0], f[0]), M("MULTIPLY", f[1], f[1]))); lines = M("MAXIMUM", M("LESS_THAN", M("ABSOLUTE", M("SUBTRACT", d, .36)), .022), M("LESS_THAN", M("ABSOLUTE", M("SUBTRACT", d, .47)), .01)); knot = M("LESS_THAN", r, .13); dot = M("LESS_THAN", M("ABSOLUTE", M("SUBTRACT", r, .13)), .015); cn = M("GREATER_THAN", d, .93); col = src
    for fac, c_ in ((lines, c1), (knot, c2), (dot, c1), (cn, c2)): mx = N.new("ShaderNodeMix"); mx.data_type = "RGBA"; K.new(fac, mx.inputs[0]); K.new(col, mx.inputs[6]); mx.inputs[7].default_value = (*hexc(c_), 1); col = mx.outputs[2]
    K.new(col, p.inputs["Base Color"]); return m
def floormat(k, rain):
    F = {"tarmac": lambda: surf("g_tarmac", "plain", "#2b2f38", "#15171c", .85, bump=1.2, wear=.5), "road": lambda: surf("g_road", "plain", "#23262e", "#121419", .85, bump=1.4, wear=.5), "pavement": lambda: surf("g_pave", "tiles", "#5a5e66", "#4c5058", .8, scale=1, bump=.7, wear=.35), "concrete": lambda: surf("g_conc", "tiles", "#55585c", "#494c50", .85, scale=.25, bump=.5, wear=.55),
         "carpet": lambda: carpet("g_carpet", "#4a0f1c", "#b08a3a", "#123e36"), "hotel": lambda: carpet("g_hotel", "#3a1420", "#8a6a30", "#5a2030"), "lino": lambda: surf("g_lino", "tiles", "#a9b8b0", "#8fa098", .3, bump=.12, wear=.25), "tile": lambda: surf("g_tile", "tiles", "#d2d6da", "#b8bec4", .18, scale=1, bump=.25, wear=.12), "kitchen": lambda: surf("g_kit", "tiles", "#343b42", "#272c32", .25, scale=1, bump=.3, wear=.3), "wood": lambda: surf("g_wood", "plank", "#5c3a22", "#3a2414", .38, scale=1.5, bump=.3, wear=.4),
         "grass": lambda: surf("g_grass", "plain", "#24401f", "#1a2c18", .95, bump=2.2, wear=.6), "gravel": lambda: surf("g_grav", "plain", "#55524b", "#3f3d38", .95, bump=2.5, wear=.4), "marble": lambda: surf("g_marb", "tiles", "#d8d2c4", "#b8b0a0", .12, scale=.5, bump=.05, wear=.3), "roof": lambda: surf("g_roof", "tiles", "#34373f", "#24262d", .85, scale=.33, bump=.8, wear=.6), "felt": lambda: surf("g_felt", "plain", "#0e4a32", None, .95), "water": lambda: water()}
    m = F.get(k, F["concrete"])()
    if rain and k in ("tarmac", "road", "pavement", "concrete", "roof", "marble"): wet(m, .55 if k != "marble" else .22, .035, {"road": .62, "roof": .7, "marble": .3}.get(k, .45))
    return m
def water():
    m = mat("g_water", (.008, .018, .03), .06, coat=1); nt = m.node_tree; N, K = nt.nodes, nt.links; g = N.new("ShaderNodeNewGeometry"); n = N.new("ShaderNodeTexNoise"); n.inputs["Scale"].default_value = 1.7; n.inputs["Detail"].default_value = 4; mp = N.new("ShaderNodeMapping"); mp.inputs["Scale"].default_value = (.5, 1.6, 1); K.new(g.outputs["Position"], mp.inputs[0]); K.new(mp.outputs[0], n.inputs[0]); bp = N.new("ShaderNodeBump"); bp.inputs["Strength"].default_value = .5; bp.inputs["Distance"].default_value = .25; K.new(n.outputs[0], bp.inputs["Height"]); K.new(bp.outputs[0], N["Principled BSDF"].inputs["Normal"]); return m
DROP = {"road": .09, "water": 1.1, "tarmac": .04}       # how far below the pavement
def ground(pl, key_, flat):
    w, h, F = pl["w"], pl["h"], pl["floor"]; rain = pl["info"].get("rain"); at = lambda x, y: F[y * w + x] if 0 <= x < w and 0 <= y < h else None; by = {}
    for y in range(h):
        x = 0
        while x < w:
            k = at(x, y); x1 = x
            while x1 < w and at(x1, y) == k: x1 += 1
            if k and k != "none": by.setdefault(k, []).append((x, y, x1, y + 1))
            x = x1
    for k, R in by.items():
        z = -DROP.get(k, 0) if key_ == "city" else 0; V, Fc = [], []
        for x0, y0, x1, y1 in R: i = len(V); V += [(x0, -y1, z), (x1, -y1, z), (x1, -y0, z), (x0, -y0, z)]; Fc.append((i, i + 1, i + 2, i + 3))
        mesh("gr_" + k, V, Fc).data.materials.append(floormat(k, rain))
        if z < 0:                                       # kerbs and quay walls
            km = surf("kerb", "stone", "#8a8c90", "#5c5e62", .7, scale=.8, bump=.4)
            for x0, y0, x1, y1 in R:
                for x in range(x0, x1):
                    for dy, yy in ((-1, y0), (1, y1)):
                        q = at(x, y0 + dy)
                        if q and q != k and DROP.get(q, 0) < -z: box("kb", (1, .16, -z + .004), (x + .5, -(yy + dy * .08), z / 2), km, r=0)
                for dx, xx in ((-1, x0), (1, x1)):
                    q = at(x0 - 1 if dx < 0 else x1, y0)
                    if q and q != k and DROP.get(q, 0) < -z: box("kb", (.16, 1, -z + .004), (xx + dx * .08, -(y0 + .5), z / 2), km, r=0)
        if k == "grass": lawn(R)
    if flat and os.path.exists(f"{OUT}/{key_}_flat_g.png"):  # what's painted on it: laid a hair above, seen from where it was drawn
        fl = flat[key_]; m = picmat("paint_" + key_, f"{OUT}/{key_}_flat_g.png", True, dull=.8)
        for k, R in by.items():
            z = -DROP.get(k, 0) if key_ == "city" else 0; V, Fc, U = [], [], []
            for r in R:
                x0, y0, x1, y1 = r; i = len(V); c4 = [(x0, y1), (x1, y1), (x1, y0), (x0, y0)]; V += [(x, -y, z + .006) for x, y in c4]; Fc.append((i, i + 1, i + 2, i + 3)); U += [((fl["ox"] + (x - y) * 32 * fl["K"]) / fl["w"], 1 - (fl["top"] + (x + y) * 16) * fl["K"] / fl["h"]) for x, y in c4]
            o = mesh("paint", V, Fc); o.data.materials.append(m); l = o.data.uv_layers.new(name="u"); [setattr(l.data[i], "uv", U[i]) for i in range(len(U))]; o.visible_shadow = False
def lawn(R):
    rr = random.Random(5); ms = [C(f"gb{i}", q, .7, sss=.1) for i, q in enumerate(("#2c5024", "#24421e", "#3a5e2c"))]; V, F, S = [], [], []
    for x0, y0, x1, y1 in R:
        for _ in range(int((x1 - x0) * 70)):
            x, y, a, h, l = rr.uniform(x0, x1), rr.uniform(y0, y1), rr.uniform(0, 6.3), rr.uniform(.05, .13), rr.uniform(-.05, .05); i = len(V); V += [(x - .012 * cos(a), -y - .012 * sin(a), 0), (x + .012 * cos(a), -y + .012 * sin(a), 0), (x + l, -y + l, h)]; F.append((i, i + 1, i + 2)); S.append(rr.randint(0, 2))
    o = mesh("lawn", V, F); [o.data.materials.append(m) for m in ms]; [setattr(f, "material_index", S[i]) for i, f in enumerate(o.data.polygons)]
def puddle(t):
    r = t["o"].get("r") or .8; m = mat("pud", (.006, .008, .012), .02, coat=1); rr = random.Random(int(t["x"] * 13 + t["y"] * 7)); a0 = rr.uniform(0, 6); n = 40; f = lambda a: r * .8 * (1 + .18 * sin(2 * a + a0) + .1 * sin(3 * a + a0 * 2) + .06 * sin(5 * a)); quad([(t["x"] + f(2 * pi * i / n) * cos(2 * pi * i / n), -t["y"] + f(2 * pi * i / n) * .7 * sin(2 * pi * i / n), .008) for i in range(n)], m).visible_shadow = False

# ---- buildings: a shell, and one fitted piece for each metre of each floor ----
STY = {"brick": ("brick", "#6e382d", "#3f211b", "#b5a58c"), "stucco": ("plain", "#8a8474", "#5a5548", "#c8bfa8"), "casino": ("stone", "#cdb88c", "#97815a", "#e6d2a0"), "glass": ("plain", "#22384c", "#14222f", "#3a4c5c"), "hospital": ("tiles", "#b9c3c3", "#8d999a", "#dfe7e7"), "concrete": ("stone", "#666a70", "#4a4d52", "#7a7e84"), "dark": ("plain", "#2a2e36", "#1a1c22", "#3a3e46"), "wood": ("clap", "#5c3a24", "#3a2414", "#8a6a48"), "stone": ("stone", "#86827a", "#5a574f", "#a8a498"), "counter": ("plank", "#3a2416", "#20140c", "#5a3a22"), "partition": ("plain", "#8a8478", "#6a665c", "#aaa498")}
PRO = {}
def proto(key_, f):
    if key_ not in PRO:
        was = set(bpy.data.objects); f(); PRO[key_] = solid([o for o in bpy.data.objects if o not in was], "pro")
        for a in PRO[key_].data.polygons: a.use_smooth = False
    return PRO[key_]
def fix(pr, x, y, side, z=0): o = inst("fx", pr, (x + .5, -(y + 1), z) if side == "s" else (x + 1, -(y + .5), z), 0 if side == "s" else pi / 2); return o
def fb(u0, u1, z0, z1, out, th, m, r=.008): return box("f", (u1 - u0, th, z1 - z0), ((u0 + u1) / 2 - .5, -out - th / 2, (z0 + z1) / 2), m, r=r)  # on a face: u across, z up, out from the wall
warmg = lambda: glow("w_warm", "#ffbe62", 2.1, 2.1); coolg = lambda: glow("w_cool", "#9cc4f0", 1.6, 1.6); darkg = lambda: mat("w_dark", (.012, .018, .028), .06, coat=1)
def window(style, state, kind):
    tr = C("tr_" + style, STY[style][3], .6); w0, w1, z0, z1 = (.06, .94, .3, 2.8) if style == "glass" else (.2, .8, .85, 2.35) if style != "casino" else (.22, .78, .7, 2.5); fr = I.dark if style in ("brick", "wood") else C("wfr", "#2a2c30", .4) if style == "glass" else tr
    fb(w0, w1, z0, z1, -.03, .035, {"warm": warmg, "cool": coolg, "dark": darkg}[state](), 0)
    if state != "dark":
        cu = glow("cur_w", "#b0522a", .5, .5) if state == "warm" else glow("cur_c", "#3a5a8a", .5, .5); d = (w1 - w0)
        if kind == 0: [fb(a, b_, z0, z1, .008, .012, cu, 0) for a, b_ in ((w0, w0 + d * .22), (w1 - d * .22, w1))]; fb(w0, w1, z1 - .16, z1, .01, .012, cu, 0)
        if kind == 1: [fb(w0, w1, z0 + (z1 - z0) * i / 9, z0 + (z1 - z0) * i / 9 + .06, .008, .008, C("blind", "#8a6a48", .7), 0) for i in range(3, 9)]
        if kind == 2: m = C("sil", "#1a100a", .9); fb(.42, .6, z0, z0 + .62, .008, .01, m, 0); ball("h", .1, (.01, -.012, z0 + .74), m, scale=(.9, .1, 1.1), seg=14)
        if kind == 3: fb(w0, w1, z1 - .55, z1, .008, .012, cu, 0); c_ = C("sil", "#1a100a", .9); fb(w0 + .1, w0 + .24, z0, z0 + .2, .008, .01, c_, 0)
    f_ = .045; [fb(*q, 0, .06, fr) for q in ((w0 - f_, w0, z0 - f_, z1 + f_), (w1, w1 + f_, z0 - f_, z1 + f_), (w0 - f_, w1 + f_, z1, z1 + f_), (w0 - f_, w1 + f_, z0 - f_, z0))]
    if style == "glass": fb(-.02, .03, 0, 3, 0, .09, fr); fb(0, 1, 2.93, 3.05, 0, .07, fr); return
    [fb(.485, .515, z0, z1, 0, .035, fr, .003), fb(w0, w1, (z0 + z1) / 2 - .015, (z0 + z1) / 2 + .015, 0, .04, fr, .003)]; fb(w0 - .1, w1 + .1, z0 - .13, z0 - .05, 0, .15, tr, .012); fb(w0 - .09, w1 + .09, z1 + .05, z1 + (.2 if style != "casino" else .16), 0, .06 if style != "casino" else .1, tr, .01)
    if style == "casino": fb(-.03, .05, 0, 3, 0, .07, tr); fb(w0 - .02, w1 + .02, z0 - .5, z0 - .2, 0, .03, tr)
def shopwin(o):
    k = o.get("shopKind"); col = o.get("shopColor") or "#e8c87a"; g = glow("sh_" + col, col, 1.7, 1.7); fr = C("shf_" + str(o.get("awning")), "#1e2126", .35, coat=.4) if k != "pub" else woodc("#3a2010"); fb(.0, 1, .4, 2.35, -.04, .02, g, 0); rr = random.Random(int(o.get("_s", 0)))
    if k in ("pub", "diner"):
        for i in range(2):
            if rr.random() < .75: m = C("sil2", "#2a160c", .9); x = .28 + i * .42; fb(x - .1, x + .1, .4, 1.05, .0, .012, m, 0); ball("h", .1, (x - .5, -.008, 1.17), m, scale=(.9, .1, 1.1), seg=14)
        ball("lb", .06, (0, -.03, 2.05), glow("pend", "#fff0c0", 12, 12), seg=12); fb(.49, .51, 2.1, 2.35, .01, .01, I.black, 0)
        if k == "pub": fb(0, 1, .4, 1.0, .015, .012, glow("etch", "#a8622a", .5, .5), 0); fb(0, 1, 1.0, 1.03, .02, .02, I.brass, 0)
    else:
        for r in range(3):
            fb(.04, .96, .88 + r * .48, .9 + r * .48, .0, .05, I.oak, 0); x = .08
            while x < .9: w = rr.uniform(.05, .1); q = rr.choice(("#d23a3a", "#3a7ac0", "#e8e8e8", "#3aa35a", "#e0a82a")); fb(x, x + w, .9 + r * .48, .9 + r * .48 + rr.uniform(.14, .32), .0, .045, C("stk" + q, q, .5), .004); x += w + .015
    [fb(*q, 0, .07, fr) for q in ((-.03, .03, .1, 2.4), (.97, 1.03, .1, 2.4), (0, 1, 2.35, 2.45), (0, 1, .33, .42))]; fb(0, 1, 0, .34, 0, .05, fr); fb(0, 1, 2.45, 2.85, 0, .09, fr)
def awning(col):
    n = 6
    for i in range(n): m = cloth(col if i % 2 else "#ece6d8"); u0, u1 = i / n - .5, (i + 1) / n - .5; mesh("aw", [(u0, -.05, 2.85), (u1, -.05, 2.85), (u1, -.85, 2.3), (u0, -.85, 2.3), (u0, -.85, 2.16), (u1, -.85, 2.16)], [(0, 1, 2, 3), (3, 2, 5, 4)]).data.materials.append(m)
    rod("r", (-.5, -.85, 2.3), (.5, -.85, 2.3), .015, I.steel, seg=6)
def door(o, style, shopside):
    tr = C("tr_" + style, STY[style][3], .6); col = o.get("doorColor") or "#ffcf8a"; dim = sum(hexc(col)) < .1; g = glow("dg_" + col, col, .3 if dim else 2.4, .3 if dim else 2.4); fb(.2, .8, .05, 2.3, -.03, .02, g, 0); fb(.12, .88, -.02, .1, 0, .4, tr, .02); [fb(*q, 0, .1, tr) for q in ((.11, .2, 0, 2.4), (.8, .89, 0, 2.4), (.08, .92, 2.3, 2.48))]
    if shopside: fr = C("shd", "#23272c", .3, coat=.5); [fb(*q, .0, .04, fr) for q in ((.22, .3, .08, 2.28), (.7, .78, .08, 2.28), (.22, .78, .08, .5), (.22, .78, 2.16, 2.28))]; fb(.62, .645, 1.0, 1.5, .05, .03, I.steel)
    else: m = woodc(o.get("doorWood") or "#4a2a16"); [fb(*q, .0, .05, m) for q in ((.22, .36, .08, 2.28), (.64, .78, .08, 2.28), (.22, .78, .08, 1.45), (.22, .78, 2.05, 2.28))]; [fb(*q, .05, .015, m) for q in ((.3, .48, .3, .75), (.52, .7, .3, .75), (.3, .48, .85, 1.32), (.52, .7, .85, 1.32))]; ball("k", .03, (.2, -.08, 1.12), I.brass, seg=12)
    dim or (ball("l", .07, (0, -.16, 2.66), glow("dl", "#ffe2a8", 16, 16), seg=14), fb(.46, .54, 2.62, 2.7, 0, .14, I.iron))
def wide(kind, i, n, o):
    f, l = i == 0, i == n - 1; x0, x1 = .08 if f else 0, .92 if l else 1
    if kind == "garage":
        fb(x0, x1, 0, 2.5, -.02, .02, mat("ramp", (.01, .01, .012), .8), 0); [fb(x0, x1, 1.5 + k * .125, 1.61 + k * .125, 0, .04, C("shut", "#8a9098", .4, metal=.6)) for k in range(8)]; [fb(x0 + (x1 - x0) * k / 6, x0 + (x1 - x0) * (k + 1) / 6, 2.5, 2.74, 0, .1, C("hz" + str(k % 2), ("#d8b020", "#1a1a1a")[k % 2], .6), 0) for k in range(6)]; fb(x0, x1, 2.42, 2.48, .02, .04, glow("gtube", "#ffe0b0", 7, 7), 0); [fb(*q, 0, .14, I.steel) for q, k in (((x0 - .08, x0, 0, 2.74), f), ((x1, x1 + .08, 0, 2.74), l)) if k]; return
    gr = kind == "grand"; H_ = 2.9 if gr else 2.4; col = o.get("doorColor") or "#ffd98a"; fb(x0, x1, .05, H_, -.03, .02, glow("gd", col, 2.6, 2.6), 0); m = I.gilt; mid = (x0 + x1) / 2
    [fb(u - .03, u + .03, .05, H_, 0, .1, m) for u in (x0, x1)]; fb(mid - .02, mid + .02, .05, H_, 0, .07, m); [fb(x0, x1, z, z + .08, 0, .1, m) for z in (.05, H_ - .5, H_)]; [fb(mid + s * .1 - .012, mid + s * .1 + .012, .9, 1.5, .06, .03, m) for s in (-1, 1)]; fb(x0 - .04, x1 + .04, 0, .06, 0, .5, C("tr_casino", STY["casino"][3], .6), .01)
    if gr and i == (n - 1) // 2: loft("rv", [(.06, .47, .47), (H_ - .5, .47, .47)], mat("rvg", (.9, .8, .55), .04, alpha=.16), None, seg=36, cap=False, loc=(0, -.12, 0)); loft("rc", [(H_ - .52, .5, .5), (H_ - .36, .5, .5)], m, None, seg=36, loc=(0, -.12, 0)); [rod("rp", (.46 * cos(a), -.12 + .46 * sin(a), .06), (.46 * cos(a), -.12 + .46 * sin(a), H_ - .5), .02, m, seg=8) for a in (-.6, -1.57, -2.54)]
def building(cells, spec, key_):
    st, H_, o = spec["style"], spec["h"], spec["o"]; S = {(x, y) for x, y in cells}; kind, a, b_, tr_ = STY.get(st, STY["brick"]) if st != "hedge" else (0, 0, 0, 0); xs, ys = [x for x, _ in S], [y for _, y in S]
    if st == "hedge":
        was = I.leafm; I.leafm = [C(f"hd{i}", q, .6, sss=.1) for i, q in enumerate(("#2a4a24", "#1c3518", "#38592e"))]
        for x, y in S: b(x + .08, y + .08, 0, .84, .84, H_ - .08, C("hdc", "#0c160a", .9)); I.foliage(x + .5, -(y + .5), H_ * .55, .66, 420, 1.0)
        I.leafm = was; return
    low_ = H_ < 2.5; wm = surf("w_" + st, kind, a, b_, .85 if st != "glass" else .3, bump=.8, wear=.45); rf = surf("rf_" + st, "tiles", {"casino": "#4a4438", "hospital": "#5a6268"}.get(st, "#34363c"), "#202228", .9, scale=.4, bump=.7, wear=.6) if not low_ else surf("cap_" + st, "plain", tr_, None, .7, bump=.2); tr = C("tr_" + st, tr_, .6); rain = key_ in ("city", "roof"); rain and not low_ and wet(rf, .7, .05, .55)
    V, F, M_ = [], [], []
    def q4(p, m): i = len(V); V.extend(p); F.append((i, i + 1, i + 2, i + 3)); M_.append(m)
    for x, y in S:
        q4([(x, -(y + 1), H_), (x + 1, -(y + 1), H_), (x + 1, -y, H_), (x, -y, H_)], 1)
        for (dx, dy), p in (((0, 1), ((x, y + 1), (x + 1, y + 1))), ((1, 0), ((x + 1, y + 1), (x + 1, y))), ((0, -1), ((x + 1, y), (x, y))), ((-1, 0), ((x, y), (x, y + 1)))):
            if (x + dx, y + dy) not in S: (x0, y0), (x1, y1) = p; q4([(x0, -y0, 0), (x1, -y1, 0), (x1, -y1, H_), (x0, -y0, H_)], 0)
    sh = mesh("shell", V, F); sh.data.materials.append(wm); sh.data.materials.append(rf); [setattr(f, "material_index", M_[i]) for i, f in enumerate(sh.data.polygons)]
    ch, pw = (.05, .06) if low_ else (.34, .16)                                      # coping or a parapet
    edges = {"s": [], "e": [], "n": [], "w": []}
    for x, y in S:
        for d_, (dx, dy) in dict(s=(0, 1), e=(1, 0), n=(0, -1), w=(-1, 0)).items():
            if (x + dx, y + dy) not in S: edges[d_].append((x, y))
    def runs(L, ax):
        out = {}
        for x, y in L: out.setdefault(y if ax else x, []).append(x if ax else y)
        for k, v in out.items():
            v.sort(); s = v[0]; p_ = s
            for i in v[1:] + [None]:
                if i != (p_ + 1 if p_ is not None else None): yield k, s, p_ + 1; s = i
                p_ = i
    for d_, L in edges.items():
        for k, s, e in runs(L, d_ in "sn"):
            n = e - s; over = .05 if low_ else .1
            if d_ in "sn": yy = k + 1 if d_ == "s" else k; sg = 1 if d_ == "s" else -1; box("pp", (n + 2 * over, pw + over, ch), ((s + e) / 2, -(yy + sg * (over - pw) / 2), H_ + ch / 2 - (.02 if low_ else 0)), tr, r=.02); low_ or box("cp", (n + .16, .08, .3), ((s + e) / 2, -(yy + sg * .04), H_ - .2), tr, r=.02)
            else: xx = k + 1 if d_ == "e" else k; sg = 1 if d_ == "e" else -1; box("pp", (pw + over, n + 2 * over, ch), (xx + sg * (over - pw) / 2, -(s + e) / 2, H_ + ch / 2 - (.02 if low_ else 0)), tr, r=.02); low_ or box("cp", (.08, n + .16, .3), (xx + sg * .04, -(s + e) / 2, H_ - .2), tr, r=.02)
            if low_ or d_ in "nw": continue
            fl = max(1, int(H_ // 3))
            for f in range(0, fl): z = f * 3 if f else .18; hh = .1 if f else .36; q = tr if f else C("pl_" + st, tuple("#" + "".join("%02x" % int(int(b_[i:i + 2], 16) * .75) for i in (1, 3, 5)) for _ in (0,))[0], .8); box("ld", (n + .04, .05, hh), ((s + e) / 2, -(k + 1 + .025), z), q, r=.01) if d_ == "s" else box("ld", (.05, n + .04, hh), (k + 1 + .025, -(s + e) / 2, z), q, r=.01)
            if st == "casino":
                for z in (3.0, H_ - .5): box("gl", (n + .1, .09, .07), ((s + e) / 2, -(k + 1.045), z), I.gilt, r=.02) if d_ == "s" else box("gl", (.09, n + .1, .07), (k + 1.045, -(s + e) / 2, z), I.gilt, r=.02)
                for i in range(n * 3): u = s + (i + .5) / 3; ball("bb", .045, (u, -(k + 1.1), H_ + .12) if d_ == "s" else (k + 1.1, -u, H_ + .12), I.bulb, seg=8)
    if low_: return
    fl = max(1, int(H_ // 3)); lit = .45 if o.get("lit") is None else o["lit"]; dl = ([[*o["door"][:3], o.get("doorW") or 1, o.get("doorKind")]] if o.get("door") else []) + (o.get("doors") or [])
    for side, L in (("s", edges["s"]), ("e", edges["e"])):
        for x, y in L:
            dm = next((d for d in dl if d[2] == side and d[1] == y and d[0] <= x < d[0] + (d[3] if len(d) > 3 and d[3] else 1)), None); shop = o.get("shop") == side
            if dm:
                dk = dm[4] if len(dm) > 4 else None; n = (dm[3] if len(dm) > 3 else 1) or 1
                if dk: fix(proto((dk, x - dm[0], n), lambda: wide(dk, x - dm[0], n, o)), x, y, side)
                else: fix(proto(("door", st, shop and o.get("shopKind") != "pub", o.get("doorColor")), lambda: door(o, st, shop and o.get("shopKind") != "pub")), x, y, side)
            elif shop and STY[st]: v = (x * 7 + y) % 4; fix(proto(("shop", o.get("shopColor"), o.get("shopKind"), v), lambda: shopwin(dict(o, _s=v))), x, y, side)
            if shop and o.get("awning"): fix(proto(("aw", o["awning"]), lambda: awning(o["awning"])), x, y, side)
            if st in ("concrete", "dark"): continue
            for f in range(fl):
                if f == 0 and (dm or shop): continue
                k = hsh(x * 3 + (side == "e"), y * 5 + f, 11); on = k < lit; state = "dark" if not on else "warm" if hsh(x, y + f, 3) < .72 else "cool"; kd = int(k * 97) % 4 if on else 0
                if st in ("brick", "stucco", "stone") and hsh(x, y + (side == "e") * 31, 77) < .18: continue   # a blank bay now and then
                fix(proto(("win", st, state, kd), lambda: window(st, state, kd)), x, y, side, f * 3)
            if hsh(x, y, 91) < .1 and st in ("brick", "stucco", "stone"):
                p0 = (x + 1 - .03, -(y + 1.07)) if side == "s" else (x + 1.07, -(y + .03)); rod("dp", (*p0, 0), (*p0, H_ - .1), .05, I.iron, seg=10); [box("br", (.14, .14, .04), (*p0, z), I.iron, r=.005) for z in range(1, int(H_), 2)]
    inner = [(x, y) for x, y in S if all((x + i, y + j) in S for i in (-1, 0, 1) for j in (-1, 0, 1))]; rr = random.Random(int(H_ * 10) + min(xs) * 7 + min(ys)); rr.shuffle(inner); used = []
    for i, (x, y) in enumerate(inner[:max(1, int(len(inner) * .16))] if key_ == "city" else []):
        if any(abs(x - u) < 2 and abs(y - v) < 2 for u, v in used): continue
        used.append((x, y)); k = rr.random(); was = set(bpy.data.objects); e = None
        if k < .4: PROPS["vent"]({})
        elif k < .62: c(0, 0, 0, .1, .8, I.steel); loft("cw", [(.78, .16, .16), (.95, .16, .16), (1.0, .05, .05)], I.steel, None, seg=18); c(.4, .2, 0, .07, .5, I.steel)
        elif k < .8 and not any(u[0] == "t" for u in PRO.get("_t", [])): [c(q, w, 0, .04, 1.0, I.iron, seg=8) for q in (-.45, .45) for w in (-.45, .45)]; loft("wt", [(1.0, .7, .7), (2.3, .68, .68)], surf("wtk", "plank", "#5a4030", "#3a281c", .9, scale=1.2), None, seg=30); loft("wr", [(2.3, .76, .76), (2.75, .04, .04)], I.iron, None, seg=30); [loft("wh", [(z, .71, .71), (z + .05, .71, .71)], I.iron, None, seg=30, cap=False) for z in (1.2, 1.6, 2.0)]
        elif k < .9: b(-.6, -.6, 0, 1.3, 1.2, 2.1, wm); b(-.68, -.68, 2.1, 1.46, 1.36, .1, tr); b(-.25, .6, .0, .7, .04, 1.8, I.steel); ball("sl", .07, (.1, -.72, 1.98), glow("dl", "#ffe2a8", 16, 16), seg=12)
        else: b(-.5, -.5, 0, 1, 1, .3, tr); b(-.42, -.42, .3, .84, .84, .06, glow("sky", "#ffd890", 1.4, 1.4))
        e = empty("rt", (x + .5, -(y + .5), H_)); [setattr(q, "parent", e) for q in bpy.data.objects if q not in was and q != e and not q.parent]
# ---- the walls of a room ----
WALLS = dict(plaster="#8f8a80", paper="#3a1e1a", hospital="#c4cfcd", tile="#9aa6a8", wood="#4a2e1c", dark="#262a33", concrete="#55595f", red="#5a1420", green="#24403a")
def wallpiece(t, key_, flat):
    o, L, H_, n = t["o"], t["len"], t["h"], t["side"] == "n"; col = WALLS.get(t["style"], t["style"]); kd = {"concrete": "stone", "tile": "tiles", "hospital": "plain", "wood": "plank"}.get(t["style"], "plain"); m = surf("wl_" + col + kd, kd, col, None, .8 if kd != "tiles" else .3, bump=.4, wear=.3); X, Y = t["x"], t["y"]; k0 = tuple(v * .55 for v in hexc(col)); skirt = mat("sk" + col, k0, .5); fl = flat.get(key_)
    P_ = (lambda u, z, out=0: (X + u, -(Y + out), z)) if n else (lambda u, z, out=0: (X + out, -(Y + u), z))
    def wb(u0, u1, z0, z1, out, th, m_, r=.01): return box("wb", (u1 - u0, th, z1 - z0) if n else (th, u1 - u0, z1 - z0), P_((u0 + u1) / 2, (z0 + z1) / 2, out + th / 2), m_, r=r)
    wb(-.16 if n else 0, L, 0, H_, -.16, .16, m, .0); wb(-.18, L, H_, H_ + .06, -.18, .24, mat("cap" + col, tuple(v * .8 for v in hexc(col)), .6), .012); wb(0, L, 0, .16, 0, .035, skirt)
    if o.get("rail") is not False: wb(0, L, .97, 1.03, 0, .035, skirt)
    if o.get("stripes"): sm = mat("str" + col, tuple(min(1, v * 1.5 + .02) for v in hexc(col)), .6); [wb(i / 3 + .15, i / 3 + .17, 1.03, H_ - .1, 0, .004, sm, 0) for i in range(int(L * 3))]; dd = woodc("#3a2214"); wb(0, L, .16, .97, 0, .025, dd, 0); [wb(i * .5 + .06, i * .5 + .44, .26, .88, .025, .015, dd) for i in range(int(L * 2))]
    wb(0, L, H_ - .12, H_, 0, .06, skirt)
    for it in o.get("hang") or []:
        u0, u1, z0 = it["at"], it["at"] + it["w"], 1 if it.get("y") is None else it["y"]; z1 = z0 + it["h"]; k = it["kind"]; cm = (u0 + u1) / 2, (z0 + z1) / 2; fr = woodc(it["frame"]) if it.get("frame") else I.dark
        frame = lambda w_=.06, d_=.05, m_=fr: [wb(*q, 0, d_, m_) for q in ((u0 - w_, u0, z0 - w_, z1 + w_), (u1, u1 + w_, z0 - w_, z1 + w_), (u0 - w_, u1 + w_, z1, z1 + w_), (u0 - w_, u1 + w_, z0 - w_, z0))]
        def flatpic(emit=0, out=.02): e_ = .03; pts = [(u0 + e_, z0 + e_), (u1 - e_, z0 + e_), (u1 - e_, z1 - e_), (u0 + e_, z1 - e_)]; ap = lambda u, z: ((X + u - Y) * 32, (X + u + Y) * 16 - z * 40) if n else ((X - Y - u) * 32, (X + Y + u) * 16 - z * 40); wb(u0, u1, z0, z1, 0, out - .004, I.black, 0); quad([P_(u, z, out) for u, z in pts], picmat(f"wl_{key_}{emit}", f"{OUT}/{key_}_flat_w.png", emit=emit), [((fl["ox"] + ap(u, z)[0] * fl["K"]) / fl["w"], 1 - (fl["top"] + ap(u, z)[1]) * fl["K"] / fl["h"]) for u, z in pts])
        if k == "window":
            if it.get("draw"): flatpic(1.4); frame(.08, .1, surf("wst", "plain", "#a8a294")); [wb(u0 + (u1 - u0) * i / 4 - .02, u0 + (u1 - u0) * i / 4 + .02, z0, z1, .02, .05, I.iron) for i in (1, 2, 3)]
            else: flatpic(.9); frame(.07, .09); wb((u0 + u1) / 2 - .02, (u0 + u1) / 2 + .02, z0, z1, .02, .05, fr); wb(u0, u1, cm[1] - .015, cm[1] + .015, .02, .05, fr); wb(u0 - .12, u1 + .12, z0 - .12, z0 - .06, 0, .16, fr); [wb(*q, z0 - .15, z1 + .12, .04, .05, mat("drp" + col, tuple(min(1, v * .7) for v in hexc(col)), .9), .02) for q in ((u0 - .2, u0 + .06), (u1 - .06, u1 + .2))]
        elif k == "door":
            q = it.get("color") or "#2a1a12"; lift = q.lower() == "#9aa1a8"; dm = C("ld", q, .3, metal=.7) if lift else woodc(q); wb(u0, u1, 0 if z0 < .05 else z0, z1, 0, .03, dm, .004); frame(.09, .08, I.steel if lift else dm)
            if lift: wb(cm[0] - .008, cm[0] + .008, z0, z1, .03, .004, I.black, 0); wb(u1 + .16, u1 + .26, 1.0, 1.25, 0, .03, I.brass); ball("lb", .02, P_(u1 + .21, 1.17, .04), glow("dl", "#ffe2a8", 16, 16), seg=8)
            else: w_ = u1 - u0; [wb(u0 + w_ * .16, u1 - w_ * .16, z0 + it["h"] * a_, z0 + it["h"] * b_, .03, .02, dm) for a_, b_ in ((.08, .44), (.52, .92))]; ball("kn", .035, P_(u0 + w_ * .86, z0 + it["h"] * .45, .08), I.brass, seg=12)
        elif k == "neon": q = it.get("labelColor") or it.get("color") or "#ff5a8a"; ob = text("wn", it.get("text") or "", (it.get("size") or 13) / 40 * 1.3, P_(*cm, .07), (pi / 2, 0, 0) if n else (pi / 2, 0, pi / 2), glow("ne" + q, q, 9, 9)); e = ob.modifiers.new("s", "SOLIDIFY"); e.thickness = .02
        elif k == "tv": wb(u0, u1, z0, z1, 0, .08, I.black, .01); wb(u0 + .04, u1 - .04, z0 + .04, z1 - .04, .08, .006, glow("tvw", "#7ab0a0", 1.3, 1.3), 0)
        elif k == "clock": rod("ck", P_(*cm, 0), P_(*cm, .05), .2, I.black, seg=36); rod("cf", P_(*cm, .05), P_(*cm, .055), .175, I.white, seg=36); [rod("h", P_(*cm, .062), P_(cm[0] + a, cm[1] + z_, .062), .01, I.black, seg=6) for a, z_ in ((0, .13), (.08, .02))]
        elif k == "dartboard": [rod("db", P_(*cm, 0), P_(*cm, .04 + i * .004), r, C("db" + q, q, .7), seg=40) for i, (r, q) in enumerate(((.27, "#111111"), (.235, "#b0302a"), (.215, "#e8dcb0"), (.14, "#1e6a3a"), (.12, "#e8dcb0"), (.04, "#b0302a")))]
        elif k == "guitar": q = lacq(it.get("body") or "#a0522d"); [rod("gt", P_(cm[0], z0 + a, .03), P_(cm[0], z0 + a, .1), r, q, seg=30) for a, r in ((.2, .17), (.42, .13))]; wb(cm[0] - .025, cm[0] + .025, z0 + .45, z0 + 1.0, .08, .03, I.dark); wb(cm[0] - .045, cm[0] + .045, z0 + 1.0, z0 + 1.15, .08, .03, I.dark); rod("gh", P_(cm[0], z0 + .32, .1), P_(cm[0], z0 + .32, .103), .05, I.black, seg=20)
        else: flatpic(.12 if k == "menu" else 0, .025); frame(.055, .05, I.gilt if it.get("frame") in ("#c9a14a", "#d9b45a") else fr)
        if it.get("label"): q = it.get("labelColor") or "#e8d7a8"; ob = text("wl", it["label"], .24, P_(cm[0], min(z1 + .25, H_ - .28), .09), (pi / 2, 0, 0) if n else (pi / 2, 0, pi / 2), glow("ne" + q, q, 5, 5)); e = ob.modifiers.new("s", "SOLIDIFY"); e.thickness = .015
# ---- a place, lit and photographed in layers ----
KLIT = dict(upstairs=.45, service=.45)                  # places that go dark by the story: photographed with the lights up, darkened by the game
def place(key_, px, spp, crop=None):
    pl = L2[key_]; w, h = pl["w"], pl["h"]; sc = reset(); PRO.clear(); I.LAMPS.clear(); GLOWS.clear(); I.kit(); acc(); flat = json.load(open(f"{OUT}/flat.json")) if os.path.exists(f"{OUT}/flat.json") else {}; rain = pl["info"].get("rain"); out_ = key_ in ("city", "cemetery", "roof"); items = []; seen = set(bpy.data.objects)
    def close(): 
        nonlocal seen
        new = [o for o in bpy.data.objects if o not in seen]
        for o in new:
            if not o.parent and o != ACC: o.parent = ACC
        seen = set(bpy.data.objects); return new
    ground(pl, key_, flat); [puddle(t) for t in pl["things"] if t["kind"] == "puddle" and not t.get("hidden")]; mov = []
    for t in pl["things"]:
        if t["kind"] == "wall":
            if t["x"] <= .01 or t["y"] <= .01: wallpiece(t, key_, flat)
            else: mov.append(t)
    close()
    for t in mov: wallpiece(t, key_, flat); items.append((close(), ["wall", t["x"], t["y"]]))
    ids = {}; [ids.setdefault(q[4], []).append((q[0], q[1])) for q in pl["cubes"]]
    for i, cells in ids.items(): building(cells, pl["blocks"][i], key_); m0 = min(cells, key=lambda q: (q[1], q[0])); items.append((close(), ["cube", *m0]))
    for t in pl["things"]:
        k = t["kind"]
        if k in SKIP or k not in PROPS or (k == "car" and t["o"].get("solid") is False): continue   # traffic keeps moving: the game drives it
        o = dict(t["o"]); objs = make(k, o, t["x"], t["y"]); drop = key_ == "city" and k == "car" and pl["floor"][int(t["y"]) * w + int(t["x"])] == "road"
        if drop: objs[-1].location.z = -DROP["road"]
        close(); items.append((objs, ["prop", k, round(t["x"], 2), round(t["y"], 2)]))
    bpy.context.view_layer.update(); print(key_, len(items), "things", len(bpy.data.objects), "objects", flush=True)
    dark = pl["info"].get("dark"); dark = .55 if dark is None else dark; base = KLIT.get(key_, dark); amb = 1 - base; bg = sc.world.node_tree.nodes["Background"]
    # the light the game laid down: its lamps where they hang, and what's left of the sky
    if out_: bg.inputs[0].default_value = (.20, .30, .52, 1); bg.inputs[1].default_value = .22; l = bpy.data.lights.new("moon", "SUN"); l.energy = .42; l.angle = .25; l.color = (.55, .70, 1); o = link(bpy.data.objects.new("moon", l)); o.rotation_euler = Vector((.55, .35, -.9)).to_track_quat("-Z", "Y").to_euler()
    else:
        bg.inputs[0].default_value = (.95, .86, .76, 1) if base < .4 else (.55, .62, .85, 1); bg.inputs[1].default_value = .10 + .62 * amb ** 1.6; l = bpy.data.lights.new("fill", "SUN"); l.energy = .25 + 1.1 * amb ** 1.6; l.angle = .5; l.color = (1, .93, .84) if base < .4 else (.7, .78, 1); o = link(bpy.data.objects.new("fill", l)); o.rotation_euler = Vector((-.35, .55, -1)).to_track_quat("-Z", "Y").to_euler()
    LS = [q for q in pl["lights"] if not (key_ == "city" and (q["r"], q["color"]) in ((3.4, "#fff2c0"), (1.6, "#ff3030")))]
    for q in LS:
        i = q["base"] or .8; r = q["r"]; l = bpy.data.lights.new("lp", "POINT"); l.energy = 9.0 * r * r * i * (1.0 if out_ else .55); l.color = tuple(.25 + .75 * v ** .8 for v in hexc(q["color"])); l.shadow_soft_size = .22; o = link(bpy.data.objects.new("lp", l)); z = 3.9 if q.get("lamp") else max(1.2, min(q.get("z") or 2.5, 2.6)); o.location = (q["x"], -q["y"] - (0 if q.get("lamp") else .35), z * ZK)
    if key_ == "city": pass
    G_ = 4; H0 = max([0] + [q[2] for q in pl["cubes"]] + [t["h"] for t in pl["things"] if t["kind"] == "wall"]) * 40 + 40; X0, Y0, WW, HH = -h * 32 - 24, -int(H0), (w + h) * 32 + 48, (w + h) * 16 + int(H0) + 24
    grd = [o for o in bpy.data.objects if o.type in ("MESH", "FONT", "CURVE")]; standing = {o for ob, _ in items for o in ob}; grd = [o for o in grd if o not in standing]; rec = []
    for objs, what in items: x0, y0, x1, y1 = bounds(objs); rec.append(dict(o=[q for q in objs if q.type != "EMPTY"], what=what, r=(math.floor(x0) - G_, math.floor(y0) - G_, math.ceil(x1) + G_, math.ceil(y1) + G_)))
    layers = []                                         # things that don't overlap on the screen share a photograph
    for q in sorted(rec, key=lambda q: -(q["r"][2] - q["r"][0]) * (q["r"][3] - q["r"][1])):
        a = q["r"]; ly = next((L for L in layers if all(a[2] <= b_["r"][0] or b_["r"][2] <= a[0] or a[3] <= b_["r"][1] or b_["r"][3] <= a[1] for b_ in L)), None)
        if ly is None: ly = []; layers.append(ly)
        ly.append(q)
    print(key_, f"{WW}x{HH} art px,", len(layers), "layers", [len(L) for L in layers], flush=True)
    r = sc.render; r.film_transparent = True; r.image_settings.color_mode = "RGBA"; r.use_persistent_data = True; from PIL import Image; TILE = 1024 * 64 / px; f_ = px / 64; J = dict(px=px, x=X0, y=Y0, w=WW, h=HH, base=base, lights=[[round(q["x"], 2), round(q["y"], 2), q["base"]] for q in LS], chunk=TILE, g=[], items=[]); allv = grd + [o for q in rec for o in q["o"]]
    def shoot(vis, x0, y0, ww, hh, path):
        vs = set(vis); [setattr(o, "visible_camera", o in vs) for o in allv]
        for o in [o for o in bpy.data.objects if o.type == "CAMERA"]: bpy.data.objects.remove(o)
        isocam(x0, y0, ww, hh, px); render(path, spp, .55 if out_ else .35); return Image.open(path).convert("RGBA")
    if crop: return [shoot(grd + [o for q in rec for o in q["o"]], *crop, f"{OUT}/{key_}_crop.png")]
    for j in range(math.ceil(HH / TILE)):
        for i in range(math.ceil(WW / TILE)):
            x0, y0 = X0 + i * TILE, Y0 + j * TILE; cs = [(x0, y0), (x0 + TILE, y0), (x0, y0 + TILE), (x0 + TILE, y0 + TILE)]   # anything there? (the map is a diamond, and the walls stand up behind it)
            if x0 > w * 32 + 8 or x0 + TILE < -h * 32 - 8 or y0 > HH or not any(-1 <= (a / 32 + b_ / 16) / 2 <= w + 1 and -1 <= (b_ / 16 - a / 32) / 2 <= h + 1 for a in (x0 + TILE * k / 8 for k in range(9)) for b_ in (y0 + TILE * q / 8 + z for q in range(9) for z in (0, H0 / 2, H0))): continue
            im = shoot(grd, x0, y0, TILE, TILE, f"{OUT}/_t.png")
            if im.getbbox() is None or im.getchannel("A").getextrema()[1] < 8: continue
            nm = f"{key_}_g{i}_{j}.webp"; im.save(f"{OUT}/{nm}", quality=82, method=6); J["g"].append([i, j]); print(nm, flush=True)
    cut = []                                            # the standing things, each cut from its layer
    for L in layers:
        L.sort(key=lambda q: (q["r"][1] // TILE, q["r"][0])); groups = []
        for q in L:                                     # photographed a neighbourhood at a time
            a = q["r"]; g = next((g for g in groups if max(g[0][2], a[2]) - min(g[0][0], a[0]) <= TILE * 1.6 and max(g[0][3], a[3]) - min(g[0][1], a[1]) <= TILE * 1.6), None)
            if g: g[0] = [min(g[0][0], a[0]), min(g[0][1], a[1]), max(g[0][2], a[2]), max(g[0][3], a[3])]; g[1].append(q)
            else: groups.append([list(a), [q]])
        for a, qs in groups:
            im = shoot([o for q in qs for o in q["o"]], a[0], a[1], a[2] - a[0], a[3] - a[1], f"{OUT}/_t.png")
            for q in qs: b_ = q["r"]; cut.append((q, im.crop([round((b_[0] - a[0]) * f_), round((b_[1] - a[1]) * f_), round((b_[2] - a[0]) * f_), round((b_[3] - a[1]) * f_)])))
    big = [(q, im) for q, im in cut if q["what"][0] == "cube" and im.size[0] * im.size[1] > 350000]; small = [e for e in cut if not any(e is g for g in big)]
    for n, (q, im) in enumerate(big): im.save(f"{OUT}/{key_}_b{n}.webp", quality=84, method=6); J["items"].append([f"b{n}", 0, 0, *im.size, q["r"][0], q["r"][1], *q["what"]])
    small.sort(key=lambda e: -e[1].size[1]); SW = 2048; pages = []; x = y = rh = 0; cur = []
    for q, im in small:
        ww, hh = im.size
        if x + ww > SW: x = 0; y += rh; rh = 0
        if y + hh > 2048 and cur: pages.append(cur); cur = []; x = y = rh = 0
        cur.append((q, im, x, y)); x += ww + 1; rh = max(rh, hh + 1)
    cur and pages.append(cur)
    for n, pg in enumerate(pages):
        sh = Image.new("RGBA", (max(x + im.size[0] for _, im, x, _ in pg), max(y + im.size[1] for _, im, _, y in pg)))
        for q, im, x, y in pg: sh.paste(im, (x, y)); J["items"].append([f"s{n}", x, y, *im.size, q["r"][0], q["r"][1], *q["what"]])
        sh.save(f"{OUT}/{key_}_s{n}.webp", quality=86, method=6)
    json.dump(J, open(f"{OUT}/{key_}.json", "w"), separators=(",", ":")); print(key_, "done", len(J["g"]), "ground", len(J["items"]), "items", flush=True)
if __name__ == "__main__" and MODE == "place":
    for k_ in ARGV[3].split(","): place(k_, int(ARGV[4]) if len(ARGV) > 4 else 96, int(ARGV[5]) if len(ARGV) > 5 else 32, [float(v) for v in ARGV[6].split(",")] if len(ARGV) > 6 else None)
