"""What's on the casino's tables, modelled: python tables.py OUTDIR [samples=64] [chips,dice,shoe,rail,wheel,cloth]
chips and dice as sheets, the shoe with each card back, the rail as a nine-slice frame, and the wheel in two parts so the inside can spin."""
import sys; A = sys.argv[1:]; WHAT = (A[2] if len(A) > 2 else "chips,dice,shoe,rail,wheel,cloth").split(",")
sys.argv = [sys.argv[0], A[0], "192", A[1] if len(A) > 1 else "64"]
from symbols import *
from PIL import Image
SANS = F + "dejavu/DejaVuSans-Bold.ttf"; TMP = f"{OUT}/tables"; os.makedirs(TMP, exist_ok=True); LIGHTS = [o for o in KEEP if o != cam]; cam.data.type = "ORTHO"; cam.location = (0, -8, 0); cam.rotation_euler = (pi / 2, 0, 0)
def shoot(name, w, h, span, expo=-.35, sky=.16):
    bg.inputs[1].default_value = sky
    r = sc.render; r.resolution_x, r.resolution_y = w, h; cam.data.ortho_scale = span * max(w, h) / w; p = f"{TMP}/{name}.png"; render(p, SPP, view="Standard", look="None", expo=expo)
    for o in [o for o in bpy.data.objects if o not in KEEP]: bpy.data.objects.remove(o)
    return Image.open(p).convert("RGBA")
def sheet(name, ims, q=90):
    w = sum(i.width for i in ims); S = Image.new("RGBA", (w, max(i.height for i in ims))); x = 0
    for i in ims: S.paste(i, (x, 0)); x += i.width
    S.save(f"{OUT}/{name}.webp", quality=q, method=6); print(name, S.size, os.path.getsize(f"{OUT}/{name}.webp"), flush=True)
def lying(tilt, yaw=0): return put(grp((radians(tilt), 0, 0)), e := grp((0, 0, radians(yaw)))) and e          # z is up off the table, seen from above
# ---- chips ----
CH = {"1": ("#e8e6e0", "#2458b8", "#16181c"), "5": ("#b80d28", "#f4f0e6", "#fff8e8"), "25": ("#0f7a36", "#f4f0e6", "#fff8e8"), "100": ("#17171b", "#f4f0e6", "#fff8e8"), "500": ("#5c2486", "#f0cc5c", "#fff8e8"), "1K": ("#e09a10", "#33230a", "#2a1a05"), "5K": ("#a6521a", "#fff6e6", "#fff8e8"), "25K": ("#0b7f84", "#ffd23c", "#fff8e8"), "100K": ("#1a1712", "#e2b13c", "#ffd878"), "1M": ("#d8dce4", "#7a1030", "#5a0a20")}
def chip(v):
    c, e_, t = CH[v]; e = lying(62, 0); T_ = .36; b = m("ch" + v, c, .42, bump=.12, bscale=60, coat=.25); w = m("ce" + v, e_, .42, coat=.25); cen = m("cc" + v, tuple(x * .62 for x in hexc(c)) if v not in ("1", "1M") else c, .5, coat=.3); tx = m("ct" + v, t, .4)
    loft("body", [(0, .93, .93), (.03, .985, .985), (.06, 1, 1), (T_ - .06, 1, 1), (T_ - .03, .985, .985), (T_, .95, .95), (T_, .74, .74), (T_ - .025, .72, .72), (T_ - .025, .01, .01)], b, e, seg=120)
    loft("inlay", [(T_ - .024, .70, .70), (T_ - .012, .695, .695), (T_ - .012, .01, .01)], cen, e, seg=90)
    for k in range(8):                                  # the coloured bits go right through the edge
        a = k * pi / 4 + pi / 8; n = 7; q = [a + (j / (n - 1) - .5) * .34 for j in range(n)]; V = []; R = [(.76, T_ + .003), (.95, T_ + .003), (.988, T_ - .03), (1.004, T_ - .06), (1.004, .06), (.96, .0)]
        for r, z in R: V += [(r * cos(x), r * sin(x), z) for x in q]
        finish(mesh("ed", V, [(i * n + j, (i + 1) * n + j, (i + 1) * n + j + 1, i * n + j + 1) for i in range(len(R) - 1) for j in range(n - 1)], e), w)
    for r in (.735, .60): tube("rg", [(r * cos(i * pi / 24), r * sin(i * pi / 24), T_ - .006) for i in range(48)], .012 if r < .7 else .016, w, e, cyclic=True, bres=4)
    g = glyph(v, {1: .92, 2: .80, 3: .58, 4: .47}[len(v)], 0, tx, .012, .006, SANS, parent=e, space=.94); g.rotation_euler = (0, 0, 0); g.location = (0, -.02, T_ - .004)
    return shoot("chip" + v, 144, 144, 2.12, -.1, .3)
# ---- dice ----
PIPS = {1: [(0, 0)], 2: [(-1, 1), (1, -1)], 3: [(-1, 1), (0, 0), (1, -1)], 4: [(-1, 1), (1, 1), (-1, -1), (1, -1)], 5: [(-1, 1), (1, 1), (0, 0), (-1, -1), (1, -1)], 6: [(-1, 1), (1, 1), (-1, 0), (1, 0), (-1, -1), (1, -1)]}
SIDE = {1: (2, 3), 2: (6, 3), 3: (2, 6), 4: (5, 1), 5: (1, 3), 6: (5, 3)}                                            # (front, right) when this is on top: opposite faces still make seven
def die(v):
    e = lying(60, 24); s = .60; d = m("dred", "#c00d1c", .05, coat=1); w = m("dpip", "#fffaf0", .35); box("d", (2 * s, 2 * s, 2 * s), (0, 0, 0), d, e, r=.10, bseg=8); f, r = SIDE[v]; u = s * .54; pr = .125
    P = [((a * u, b * u, s - .012), (1, 1, .16)) for a, b in PIPS[v]] + [((a * u, -s + .012, b * u), (1, .16, 1)) for a, b in PIPS[f]] + [((s - .012, a * u, b * u), (.16, 1, 1)) for a, b in PIPS[r]]
    for p, q in P: ball("p", pr, p, w, e, scale=q, seg=26)
    return shoot(f"die{v}", 144, 144, 2.0)
# ---- the shoe the cards come out of, and the single deck ----
BACK = {"red": ("#96142a", "#e8c878"), "blue": ("#1a4390", "#d8e4f8"), "gold": ("#a87820", "#fff0c0")}
def cardback(e, k, w, h, z, y=0, x=0):
    c, l_ = BACK[k]; b = m("bk" + k, c, .4, coat=.4); l = m("bl" + k, l_, .4, coat=.2); wh = m("cw", "#f8f3e6", .5); box("c", (w, h, .012), (x, y, z), wh, e, r=.004); box("c2", (w * .86, h * .90, .012), (x, y, z + .004), b, e, r=.003)
    n = 9
    for i in range(-n, n + 1):
        for s in (-1, 1):
            P = []; W2, H2 = w * .40, h * .42
            for t in (-1, 1): P.append((i * w * .09 + s * t * H2, t * H2))
            (x0, y0), (x1, y1) = P; dx, dy = x1 - x0, y1 - y0; ts = sorted([(-W2 - x0) / dx, (W2 - x0) / dx]); a, b_ = max(0, ts[0]), min(1, ts[1])
            if b_ > a + .02: rod("l", (x + x0 + dx * a, y + y0 + dy * a, z + .011), (x + x0 + dx * b_, y + y0 + dy * b_, z + .011), .0045, l, e, seg=6, bevel=0)
def shoe(k):
    e = lying(52, -24); B = m("acr", "#0b0b0e", .08, coat=1); g = gold(); wh = m("cw", "#f8f3e6", .5)
    box("base", (.92, 1.9, .10), (0, .25, .05), B, e, r=.03)
    for s in (-1, 1):
        o = mesh("wall", [(s * .44, -.62, .1), (s * .44, 1.18, .1), (s * .44, 1.18, 1.02), (s * .44, .30, 1.02), (s * .44, -.62, .52)], [(0, 1, 2, 3, 4) if s > 0 else (4, 3, 2, 1, 0)], e); finish(o, B, solid=.06, bevel=.015, smooth=False)
        tube("tr", [(s * .44, -.62, .53), (s * .44, .30, 1.035), (s * .44, 1.18, 1.035)], .018, g, e)
    box("bk", (.92, .06, .94), (0, 1.18, .56), B, e, r=.02); box("lid", (.86, .72, .05), (0, .84, 1.0), B, e, r=.02)
    for i in range(16): y = -.42 + i * .055; o = box("cd", (.80, .012, .70), (0, y + .12, .46), wh, e, r=.002, rot=(radians(-28), 0, 0))
    t = grp((radians(62), 0, 0), (0, -.40, .44)); t.parent = e; cardback(t, k, .80, .74, 0); box("lip", (.92, .08, .16), (0, -.70, .12), B, e, r=.03)
    box("pl", (.34, .012, .07), (0, -.745, .13), g, e, r=.01)
    t = grp((0, 0, .10), (.02, -1.06, .03)); t.parent = e; cardback(t, k, .78, .62, 0)
    e.location = (0, 0, 0); e.parent.location = (-.06, 0, -.27); return shoot("shoe-" + k, 260, 230, 3.05)
def deck(k):
    e = lying(56, -14); wh = m("cw", "#f8f3e6", .5); q = random.Random(3); [box("cd", (.92, 1.30, .0085), (q.uniform(-.012, .012), q.uniform(-.012, .012), i * .0095), wh, e, r=.002) for i in range(44)]; cardback(e, k, .92, 1.30, .43); e.parent.location = (0, 0, -.12); return shoot("deck-" + k, 260, 230, 2.62)
# ---- the rail: a square of it, to be cut in nine and stretched ----
def rail(kind):
    wood = kind == "wood"; S = 184; u = 1 / 44                                                                     # u: a css pixel is 1/44 unit; the piece is 92 css pixels across
    M = mat("rl" + kind, hexc("#5a2410" if wood else "#0d0c0e"), .24, coat=1, bump=.10, bscale=30); g = brass() if wood else gold(); H = 46 * u; R = 40 * u
    def sweep(prof, mt):
        P = []
        for cx, cz, a0 in ((1, 1, 0), (-1, 1, pi / 2), (-1, -1, pi), (1, -1, 3 * pi / 2)):
            for j in range(25): a = a0 + j * pi / 48; P.append((cx * (H - R), cz * (H - R), cos(a), sin(a)))
        n = len(P); V = [(x + c * (R - d * u), -h_ * u, z + s_ * (R - d * u)) for d, h_ in prof for x, z, c, s_ in P]; finish(mesh("sw", V, [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(len(prof) - 1) for j in range(n)]), mt)
    sweep([(.3, 0), (.3, 5), (1.2, 8), (3.5, 10.5), (7, 11.5), (10.5, 10.5), (13, 8), (14, 5.5)], M); sweep([(14, 5), (14.2, 7), (15.2, 7.6), (16.2, 7), (16.4, 5)], g); sweep([(16.4, 5.5), (17, 6.4), (20, 6.2), (21.4, 4.8), (22, 2), (22, 0)], M)
    return shoot("rail-" + kind, S, S, 92 * u, -.1)
# ---- the wheel ----
EU = [0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26]
US = [0, 28, 9, 26, 30, 11, 7, 20, 32, 17, 5, 22, 34, 15, 3, 24, 36, 13, 1, "00", 27, 10, 25, 29, 12, 8, 19, 31, 18, 6, 21, 33, 16, 4, 23, 35, 14, 2]
REDS = {1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36}
def bowl():
    wd = m("bw", "#5e2a10", .16, coat=1, bump=.05, bscale=14); dk = m("bw2", "#4a230f", .30, coat=1, bump=.05, bscale=14)
    def open_(rings, mt): o = turn(rings, mt, seg=140, cap=False); o.rotation_euler = (pi / 2, 0, 0)
    open_([(.795, -.06), (.80, .02), (.84, .04), (.90, .09), (.925, .15)], dk); open_([(.925, .15), (.94, .17), (.97, .18), (.992, .15), (1.0, .08), (1.0, -.10)], wd); ring(.927, .009, gold(), -.155, n=90); ring(.806, .008, gold(), -.03, n=90)
    for i in range(8): a = i * pi / 4 + pi / 8; o = ball("df", .034, (.866 * cos(a), -.075, .866 * sin(a)), silver(), scale=(1.0 if i % 2 else .45, .4, .45 if i % 2 else 1.0), seg=24); o.rotation_euler = (0, -a, 0)
    return shoot("bowl", 560, 560, 2.03)
def rotor(kind):
    O = EU if kind == "eu" else US; n = len(O); g = gold(); wd = m("rw", "#4a200c", .34, coat=.5, bump=.05, bscale=14); col = lambda v: m("gr", "#0a6a30", .25, coat=.7) if v in (0, "00") else m("rd", "#b01020", .25, coat=.7) if v in REDS else m("bk", "#101014", .25, coat=.7); dim = lambda v: m("gr2", "#06461e", .5) if v in (0, "00") else m("rd2", "#6e0a14", .5) if v in REDS else m("bk2", "#08080a", .5)
    def seg(i, r0, r1, y0, y1, mt, w=.5): a = [pi / 2 - (i + (j / 6 - .5) * 2 * w) * 2 * pi / n for j in range(7)]; finish(mesh("s", [(r0 * cos(x), y0, r0 * sin(x)) for x in a] + [(r1 * cos(x), y1, r1 * sin(x)) for x in a], [(j, j + 1, j + 8, j + 7) for j in range(6)]), mt, smooth=False)
    wt = m("num", "#fffdf4", .45)
    for i, v in enumerate(O):
        seg(i, .635, .795, -.03, -.06, col(v)); seg(i, .47, .635, .05, .06, dim(v)); a = pi / 2 - i * 2 * pi / n; t = glyph(str(v), .108, 0, wt, .003, .002, SANS, space=.9); t.location = (.712 * cos(a), -.055, .712 * sin(a)); t.rotation_euler = (pi / 2, a - pi / 2, 0) if 0 else (pi / 2, -(a - pi / 2), 0)
        b = pi / 2 - (i + .5) * 2 * pi / n; o = box("fr", (.33, .10, .010), (.632 * cos(b), .0, .632 * sin(b)), g, r=.003); o.rotation_euler = (0, -b, 0)
    [ring(R, r, g, y, n=90) for R, r, y in ((.795, .010, -.06), (.636, .009, -.035), (.470, .012, -.045))]
    disc([(.001, .16), (.12, .15), (.25, .10), (.38, .055), (.465, .04), (.47, -.05)], wd); ring(.30, .006, g, -.088, n=90)
    disc([(.001, .30), (.03, .30), (.055, .27), (.06, .24), (.045, .21), (.07, .19), (.10, .17), (.115, .13)], g)
    for k in range(4): a = k * pi / 2 + pi / 4; rod("arm", (.05 * cos(a), -.215, .05 * sin(a)), (.21 * cos(a), -.20, .21 * sin(a)), .016, g, seg=20); ball("kn", .034, (.225 * cos(a), -.20, .225 * sin(a)), g, seg=26)
    was = [(l.data.energy, l.location.copy(), l.rotation_euler.copy()) for l in LIGHTS]                                 # lit the same from every side: it's going to turn
    for i, l in enumerate(LIGHTS): a = i * 2 * pi / len(LIGHTS); p = Vector((3.4 * cos(a), -4.2, 3.4 * sin(a))); l.location = p; l.rotation_euler = (-p).to_track_quat("-Z", "Y").to_euler(); l.data.energy = 230
    im = shoot("rotor-" + kind, 480, 480, 1.62, -.1, .35)
    for l, (e_, p, q_) in zip(LIGHTS, was): l.data.energy = e_; l.location = p; l.rotation_euler = q_
    return im
# ---- the cloth: grey, so any colour can go under it ----
def cloth():
    import numpy as np; from PIL import ImageFilter; n = 256; q = np.random.default_rng(5); f = np.fft.fft2(q.normal(size=(n, n))); fx, fy = np.meshgrid(np.fft.fftfreq(n), np.fft.fftfreq(n)); r = np.hypot(fx, fy); o = 0
    for a, b, k in ((.18, .10, 1.0), (.05, .03, .5), (.012, .008, .55)): z = np.fft.ifft2(f * np.exp(-((r - a) / b) ** 2)).real; o = o + k * z / z.std()
    x, y = np.meshgrid(np.arange(n), np.arange(n)); o = o + .5 * (((x + y) // 2 % 2) * 2 - 1) * .8; o = o / o.std(); Image.fromarray(np.clip(128 + o * 13, 0, 255).astype("uint8")).save(f"{OUT}/cloth.webp", quality=80, method=6); print("cloth", os.path.getsize(f"{OUT}/cloth.webp"))
if "cloth" in WHAT: cloth()
if "rail" in WHAT: [sheet("rail-" + k, [rail(k)], 92) for k in ("wood", "black")]
if "chips" in WHAT: sheet("chips", [chip(v) for v in CH])
if "dice" in WHAT: sheet("dice", [die(v) for v in range(1, 7)])
if "shoe" in WHAT: sheet("shoe", [f(k) for f in (shoe, deck) for k in BACK])
if "wheel" in WHAT: sheet("bowl", [bowl()]); [sheet("rotor-" + k, [rotor(k)]) for k in ("eu", "us")]
