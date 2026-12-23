"""The four slot machines themselves, modelled from the front: python cabs.py OUTDIR [percent=100] [samples=56] [ONLY western,river,..]
A cabinet is 1000 x 1130; what the page puts on it (see .sl-cab in style.css):  jackpots 75,226 850x78   reels 70,324 860x520   message 90,858 820x62   buttons 60,944 880x160"""
import sys; A_ = sys.argv[1:]; sys.argv = [sys.argv[0], A_[0]]
from icons import *
from PIL import Image, ImageDraw, ImageFilter, ImageFont
PCT = int(A_[1]) if len(A_) > 1 else 100; SPP = int(A_[2]) if len(A_) > 2 else 56; PICK = A_[3].split(",") if len(A_) > 3 else None
W0, H0 = 1000, 1130; X = lambda px: (px - W0 / 2) / 100; Z = lambda py: (H0 / 2 - py) / 100
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
def slabpx(x, y, w, h, mt, y0=0, d=.5, r=.05): return box("p", (w / 100, d, h / 100), (X(x + w / 2), y0 + d / 2, Z(y + h / 2)), mt, r=r, bseg=4)
def frame(x, y, w, h, t, mt, y0=-.12, d=.3, r=.05, round_=.18):      # a moulding round an opening
    p = rr((w + 2 * t) / 100, (h + 2 * t) / 100, round_ + t / 100); cx, cz = X(x + w / 2), Z(y + h / 2); n = len(p); i = rr(w / 100, h / 100, round_)
    prof = [(0, 0), (.25, -.6), (.6, -1), (1, -.55), (1, 0)]; V, F_ = [], []
    for k, dy in prof: V += [(cx + a[0] + (b[0] - a[0]) * k, y0 + d * .5 * (1 + dy), cz + a[1] + (b[1] - a[1]) * k) for a, b in zip(i, p)]
    V += [(cx + a[0], y0 + d + .3, cz + a[1]) for a in i]; F_ = [(j * n + q, j * n + (q + 1) % n, (j + 1) * n + (q + 1) % n, (j + 1) * n + q) for j in range(len(prof) - 1) for q in range(n)] + [(5 * n + q, 5 * n + (q + 1) % n, (q + 1) % n, q) for q in range(n)]
    o = mesh("fr", V, F_); finish(o, mt, angle=50); bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free(); return o
BULBS = []
def bulbs(pts, r=.062, y=-.2, ph=0, col=(1, .62, .22)):
    g = m("bulbc%d" % int(col[2] * 100), (1, .8, .5), .2, emit=col, k=1.6, coat=1)
    for i, (x, py) in enumerate(pts): ball("bu", r, (X(x), y, Z(py)), g, seg=16); rod("bs", (X(x), y + .03, Z(py)), (X(x), y + .12, Z(py)), r * 1.25, brass(), seg=16, bevel=.01); BULBS.append((x, py, (i + ph) % 2, col))
nmg = lambda: m("nmg", (1, .60, .14), .22, .85, emit=(1, .42, .04), k=.28)
def runx(x0, x1, y, n): return [(x0 + (x1 - x0) * i / (n - 1), y) for i in range(n)]
def runy(x, y0, y1, n): return [(x, y0 + (y1 - y0) * i / (n - 1)) for i in range(n)]
def name(body, y, size, w, face, edge, font=SERIF, sp=1, yy=-.5, arc=0):
    ft = ImageFont.truetype(font, 200); L = ft.getlength(body) / 200 * size * sp; k = min(1, w / 100 / L); s = size * k
    if not arc: glyph(body, s, Z(y), edge, .16, .05, font, y=yy + .10, grow=s * .05, space=sp); return glyph(body, s, Z(y), face, .20, .05, font, y=yy, space=sp)
    L *= k; x = -L / 2
    for c in body:
        l = ft.getlength(c) / 200 * s * sp; cx = x + l / 2; a = cx / arc; z = Z(y) - arc * (1 - cos(a)); x += l
        if c == " ": continue
        for mt, g_, d, yk in ((edge, s * .05, .16, .10), (face, 0, .20, 0)): o = glyph(c, s, 0, mt, d, .05, font, y=0, grow=g_); o.rotation_euler = (pi / 2, a, 0); o.location = (arc * sin(a), yy + yk, z)
def at_(fn, x, y, s, yy=-.6, rot=(0, 0, 0), strip=True):              # one of the reels' own pieces, stood on the cabinet
    had = set(bpy.data.objects); fn(); new = [o for o in bpy.data.objects if o not in had]
    if strip:
        for o in [o for o in new if o.type == "FONT"]: new.remove(o); bpy.data.objects.remove(o)
    e = empty("pc"); [setattr(o, "parent", e) for o in new if o.parent is None]; e.scale = (s, s, s); e.rotation_euler = rot; e.location = (X(x), yy, Z(y)); return e
def body(shell, trim, deck, glassm=None, col=None, plate=None):
    g = glassm or m("cglass", "#07060a", .12, coat=1)
    # the sides, and what runs between the windows
    slabpx(8, 196, 54, 742, shell, -.04, .9, .09); slabpx(938, 196, 54, 742, shell, -.04, .9, .09); slabpx(30, 190, 940, 40, shell, .02, .8); slabpx(30, 300, 940, 30, shell, .02, .8); slabpx(30, 842, 940, 20, shell, .02, .8); slabpx(30, 916, 940, 40, shell, .02, .8)
    slabpx(50, 215, 900, 730, m("cback", "#050407", .6), .6, .1)
    frame(75, 226, 850, 78, 9, trim, round_=.10); frame(70, 324, 860, 520, 13, trim, -.18, .36, round_=.14); frame(90, 858, 820, 62, 8, trim, round_=.10); slabpx(90, 858, 820, 62, g, .2, .05)
    for i in range(4): slabpx(75 + i * 212.5, 226, 212.5, 78, plate or g, .18, .05, .02); i and slabpx(75 + i * 212.5 - 4, 226, 8, 78, trim, .0, .2, .02)
    # the shelf with the buttons: it leans out towards you
    P = [(X(20), .3, Z(934)), (X(980), .3, Z(934)), (X(1000), -1.3, Z(1072)), (X(0), -1.3, Z(1072)), (X(20), .3, Z(1126)), (X(980), .3, Z(1126)), (X(996), -1.25, Z(1126)), (X(4), -1.25, Z(1126))]
    o = mesh("dk", P, [(3, 2, 1, 0), (7, 6, 2, 3), (4, 7, 3, 0), (1, 2, 6, 5), (4, 5, 6, 7), (0, 1, 5, 4)]); finish(o, deck, smooth=False, bevel=.08, bseg=5)
    tube("lip", [(X(6), -1.32, Z(1074)), (X(994), -1.32, Z(1074))], .055, trim); tube("lip", [(X(14), .22, Z(936)), (X(986), .22, Z(936))], .05, trim); tube("ft", [(X(12), -1.26, Z(1120)), (X(988), -1.26, Z(1120))], .05, trim)
def columns(fn):
    for s, x in ((-1, 35), (1, 965)): fn(X(x), s)
# ---- Dusty Dollars: a saloon bar ----
def western():
    w_ = surf("bar", "plank", "#6a3818", "#2e1408", .38, scale=.7, bump=.5, wear=.3); b = brass(); lw = surf("sgn", "plank", "#a5682e", "#5a3010", .5, scale=.9, bump=.8, wear=.5)
    body(w_, b, surf("dkw", "plank", "#7a4420", "#38190a", .3, scale=.6, bump=.4, wear=.4))
    columns(lambda x, s: (tube("tw", [(x + .07 * sin(i * .9), -.12 + .07 * cos(i * .9), Z(880) + i * .062) for i in range(94)], .085, m("wtw", "#8a4c1e", .3, coat=.7)), [turn([(-.16, .20), (-.1, .24), (.0, .20), (.1, .24), (.16, .20)][::1] and [(.02, -.16), (.20, -.16), (.25, -.08), (.18, 0), (.25, .08), (.20, .16), (.02, .16)], b).__setattr__("location", (x, -.12, Z(y))) for y in (890, 556, 236)]))
    slabpx(20, 176, 960, 26, w_, -.2, .9); slabpx(6, 164, 988, 14, b, -.26, 1.0)
    # the board over the bar, hung between two posts
    p = [(-4.0, Z(158)), (4.0, Z(158)), (4.12, Z(120)), (3.95, Z(62)), (2.5, Z(52)), (1.2, Z(30)), (-1.2, Z(30)), (-2.5, Z(52)), (-3.95, Z(62)), (-4.12, Z(120))]; slab(p, .26, lw, -.2, .06); tube("rp", [(a * 1.012, -.36, b_) for a, b_ in p], .045, m("rope", "#c8a060", .9, bump=1, bscale=60), cyclic=True, res=2)
    name("DUSTY DOLLARS", 106, 1.3, 730, nmg(), m("nbk", "#2a0f04", .5), F + "liberation/LiberationSerif-Bold.ttf", 1.04, -.5)
    at_(w_star, 62, 96, .56, -.6); at_(w_star, 938, 96, .56, -.6); bulbs(runx(90, 910, 198, 19), .052, -.30); bulbs(runy(66, 350, 820, 9), .05, -.26); bulbs(runy(934, 350, 820, 9), .05, -.26, 1)
# ---- Paddlewheel Gold: a riverboat ----
def river():
    n_ = m("navy", "#0f3a78", .2, coat=1); wh = m("rwh", "#f4f2ea", .35, coat=.5); b = brass(); body(n_, b, m("rdk", "#f0ece0", .3, coat=.6))
    [slabpx(4, y, 992, 9, wh, -.12, .3, .03) for y in (198, 312)]
    columns(lambda x, s: (rod("cl", (x, -.12, Z(890)), (x, -.12, Z(210)), .13, wh, seg=30), [rod("rg", (x, -.12, Z(y + 9)), (x, -.12, Z(y - 9)), .17, b, seg=30, bevel=.03) for y in (886, 720, 556, 390, 222)], ))
    e = at_(r_wheel, 500, 112, 1.22, .75); 
    for s in (-1, 1):   # two stacks with crowns
        x = s * 4.05; rod("st", (x, .1, Z(196)), (x, .1, Z(60)), .24, m("stk", "#14181f", .3, coat=.6), seg=40); rod("sr", (x, .1, Z(150)), (x, .1, Z(138)), .26, m("rred", "#c01a1e", .25, coat=1), seg=40); loft("cr", [(Z(66), .25, .25), (Z(48), .30, .30), (Z(26), .44, .44)], b, seg=40, cap=False, solid=.02).location = (x, .1, 0); [slab([(x + .43 * cos(a) - .06, 0), (x + .43 * cos(a) + .06, 0), (x + .50 * cos(a), .16)], .03, b, .1 + .43 * sin(a), .004).__setattr__("location", (0, 0, Z(28))) for a in [pi + i * pi / 7 for i in range(8)]]
    arc = [(3.55 * cos(a), Z(196) + 1.55 * sin(a)) for a in [i * pi / 30 for i in range(31)]]; p = arc + [(-3.55, Z(196)), (3.55, Z(196))]; slab([(x, z) for x, z in arc] , .2, n_, -.32, .05)
    tube("ar", [(x, -.44, z) for x, z in arc], .07, b); name("PADDLEWHEEL", 112, 1.0, 570, nmg(), m("nbk2", "#041226", .4), sp=1.05, yy=-.6); name("GOLD", 170, .56, 300, m("rwh", "#f4f2ea"), m("nbk2", "#041226"), sp=1.35, yy=-.6)
    bulbs([(500 + 100 * x * .93, (H0 / 2 - (Z(196) + (z - Z(196)) * .9) * 100)) for x, z in arc[2:-2:2]], .055, -.5); at_(r_buoy, 118, 170, .40, -.4); at_(r_buoy, 882, 170, .40, -.4); bulbs(runy(66, 350, 820, 9), .05, -.26); bulbs(runy(934, 350, 820, 9), .05, -.26, 1)
# ---- Gilded Dragon: a gate ----
def dragon():
    r_ = m("drl", "#a8101a", .13, coat=1); g = gold(); body(r_, g, m("ddk", "#7a0a12", .15, coat=1))
    columns(lambda x, s: (rod("cl", (x, -.14, Z(900)), (x, -.14, Z(205)), .15, r_, seg=36), tube("sn", [(x + .17 * cos(i * .42), -.14 + .17 * sin(i * .42), Z(880) + i * .052) for i in range(118)], .034, g), [rod("rg", (x, -.14, Z(y + 10)), (x, -.14, Z(y - 10)), .20, g, seg=36, bevel=.03) for y in (892, 214)]))
    # the roof: tiles, and corners that turn up
    n = 40; V, F_ = [], []
    ev = lambda u: Z(146) + .62 * abs(u) ** 3.2; rg = lambda u: Z(66) + .10 * abs(u) ** 3
    for i in range(n + 1): u = -1 + 2 * i / n; V += [(u * 4.95, -.75, ev(u)), (u * 4.5, -.35, ev(u) * .45 + rg(u) * .55 - .07), (u * 4.05, .1, rg(u))]
    for i in range(n): F_ += [(i * 3, i * 3 + 3, i * 3 + 4, i * 3 + 1), (i * 3 + 1, i * 3 + 4, i * 3 + 5, i * 3 + 2)]
    finish(mesh("rf", V, F_), m("tile", "#0c5a42", .25, coat=.8), solid=.06); tube("ev", [(u * 4.95, -.78, ev(u)) for u in [-1 + i / 15 for i in range(31)]], .075, g); tube("rd", [(u * 4.05, .06, rg(u) + .03) for u in [-1 + i / 15 for i in range(31)]], .10, g)
    for i in range(33): u = -.96 + i * .06; tube("tl", [(u * 4.95, -.79, ev(u)), (u * 4.5, -.40, ev(u) * .45 + rg(u) * .55 - .02), (u * 4.05, .06, rg(u) + .03)], .045, m("tile2", "#127a5a", .22, coat=.9)); ball("te", .062, (u * 4.95, -.82, ev(u)), g, seg=14)
    [tube("hk", [(s * 4.93, -.76, ev(1)), (s * 4.99, -.8, ev(1) + .18), (s * 4.80, -.8, ev(1) + .30), (s * 4.70, -.8, ev(1) + .20)], .06, g) for s in (-1, 1)]
    slab(rr(7.2, .74, .10), .2, m("dbd", "#160406", .25, coat=1), -.62, .04).location.z = Z(196 - 8) ; frame(140, 153, 720, 70, 8, g, -.92, .22, round_=.10); name("GILDED DRAGON", 190, .80, 690, nmg(), m("nbk3", "#4a0508", .4), ROMAN, 1.08, -.95)
    at_(d_pearl, 500, 52, .58, -.3); [at_(d_lantern, x, 246, .36, -1.0) for x in (62, 938)]; bulbs(runy(66, 380, 820, 9), .05, -.26); bulbs(runy(934, 380, 820, 9), .05, -.26, 1)
# ---- Kessler's Vault: a bank, with ideas ----
def vault():
    s_ = m("vst", "#1a1b22", .28, .5, coat=.6); g = gold(); st_ = steel(); body(s_, g, m("vdk", "#24252e", .22, .4, coat=.8))
    columns(lambda x, s: ([slabpx(500 + x * 100 - 17 + k * 12, 236, 6, 660, g if k == 1 else st_, -.14, .2, .02) for k in range(3)], [slabpx(500 + x * 100 - 25, y - 9, 50, 18, g, -.18, .3, .03) for y in (230, 566, 900)]))
    for i in range(23): a = pi * (i + .5) / 23; L = (1.02 if i % 2 else 1.22) * (1 - .0 * abs(cos(a))); d = Vector((cos(a) * 3.9, 0, sin(a) * 1.62)); o = slab([(d.x * .22 - .035 * sin(a), Z(192) + d.z * .22 + .035 * cos(a)), (d.x * L - .11 * sin(a), Z(192) + d.z * L + .11 * cos(a)), (d.x * L + .11 * sin(a), Z(192) + d.z * L - .11 * cos(a)), (d.x * .22 + .035 * sin(a), Z(192) + d.z * .22 - .035 * cos(a))], .10, g if i % 2 else s_, .12, .02)
    for w_, h_, y in ((960, 26, 176), (900, 78, 100), (620, 30, 74)): slabpx(500 - w_ / 2, y, w_, h_, s_, -.14 - w_ / 9000, .5, .04); slabpx(500 - w_ / 2 - 5, y - 5, w_ + 10, 9, g, -.20 - w_ / 9000, .5, .02)
    name("KESSLER'S VAULT", 141, .92, 840, nmg(), m("nbk4", "#050506", .3), ROMAN, 1.08, -.55); e = at_(v_safe, 500, 50, .44, -.35); [at_(v_gem, x, 62, .36, -.4) for x in (250, 750)]
    bulbs(runx(90, 910, 189, 23), .045, -.34, col=(1, .8, .5)); bulbs(runy(66, 350, 820, 9), .045, -.26, col=(1, .8, .5)); bulbs(runy(934, 350, 820, 9), .045, -.26, 1, (1, .8, .5))
CABS = dict(western=western, river=river, dragon=dragon, vault=vault)
# ---- the light, and the pictures ----
cd = bpy.data.cameras.new("cc"); cam_ = link(bpy.data.objects.new("cc", cd)); cd.type = "ORTHO"; cd.sensor_fit = "HORIZONTAL"; cd.ortho_scale = 10; cam_.location = (0, -40, 0); cam_.rotation_euler = (pi / 2, 0, 0); sc.camera = cam_; r = sc.render; r.resolution_x, r.resolution_y = W0 * PCT // 100, H0 * PCT // 100; r.film_transparent = True; r.image_settings.color_mode = "RGBA"
bg = sc.world.node_tree.nodes["Background"]; bg.inputs[0].default_value = (.50, .52, .66, 1); bg.inputs[1].default_value = .38; KEEP = {cam_}
for e_, sz, loc, col in ((2600, 6, (-9, -13, 14), (1, .93, .82)), (900, 9, (12, -12, 2), (.72, .82, 1)), (600, 8, (0, -16, -9), (1, .86, .7)), (700, 4, (0, -5, 11), (1, .9, .75))): l = bpy.data.lights.new("k", "AREA"); l.energy = e_; l.size = sz; l.color = col; o = link(bpy.data.objects.new("k", l)); o.location = loc; o.rotation_euler = (-Vector(loc)).to_track_quat("-Z", "Y").to_euler(); KEEP.add(o)
for n_ in CABS:
    if PICK and n_ not in PICK: continue
    BULBS.clear(); CABS[n_](); render(f"{OUT}/cab-{n_}.png", SPP, view="Standard", look="None", expo=-.25); im = Image.open(f"{OUT}/cab-{n_}.png").convert("RGBA"); im.save(f"{OUT}/cab-{n_}.webp", quality=86, method=6)
    g = Image.new("RGB", (W0, H0 // 2), 0); K = 2     # the lamps' glow, one set beside the other
    for k in (0, 1):
        t = Image.new("RGB", (W0 // K, H0 // K), 0); d = ImageDraw.Draw(t)
        for x, y, ph, col in BULBS:
            if ph == k: d.ellipse((x / K - 4, y / K - 4, x / K + 4, y / K + 4), fill=tuple(int(255 * min(1, v * 1.1)) for v in col))
        from PIL import ImageChops; g.paste(ImageChops.add(t.filter(ImageFilter.GaussianBlur(2.2)), t.filter(ImageFilter.GaussianBlur(10)).point(lambda v: min(255, int(v * 3.2)))), (k * W0 // K, 0))
    a = g.convert("L").point(lambda v: min(255, int(v * 1.35))); g = Image.eval(g, lambda v: min(255, int(v * 1.35 + 24))); g.putalpha(a); g.save(f"{OUT}/lit-{n_}.webp", quality=70, method=6); print(n_, im.size, os.path.getsize(f"{OUT}/cab-{n_}.webp"), os.path.getsize(f"{OUT}/lit-{n_}.webp"))
    [bpy.data.objects.remove(o) for o in [o for o in bpy.data.objects if o not in KEEP]]
