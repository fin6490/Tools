"""The title screen: the Meridian's front on a wet night, modelled: python title.py OUTDIR [percent=100] [samples=64] [ONLY l|p]
Two pictures (l: wide, p: tall), and for each a patch where one letter of the sign has gone out."""
import sys; A_ = sys.argv[1:]; sys.argv = [sys.argv[0], A_[0]]
from icons import *
PCT = int(A_[1]) if len(A_) > 1 else 100; SPP = int(A_[2]) if len(A_) > 2 else 64; WHICH = A_[3] if len(A_) > 3 else "lp"
from PIL import Image, ImageDraw, ImageFilter, ImageChops
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
MM.clear(); q = random.Random(17); R = q.uniform
# ---- light: almost none of it from the sky ----
w = sc.world.node_tree.nodes["Background"]; w.inputs[0].default_value = (.055, .035, .12, 1); w.inputs[1].default_value = .30
gm = lambda n, c, k: mat("tg_" + n, (.02, .02, .02), .5, emit=c, k=k)
warm = gm("warm", (1, .58, .22), 5); bulbm = gm("bulb", (1, .58, .18), 9); red_ = gm("neonr", (1, .012, .035), 5.5); goldn = gm("neong", (1, .46, .08), 4.2); beacon = gm("beac", (1, .01, .01), 14); tail = gm("tail", (1, .02, .02), 12); head = gm("head", (1, .8, .5), 9)
stone = m("stone", "#6a5b54", .75, bump=.25, bscale=8); dkst = m("dkst", "#2c2430", .7, bump=.2, bscale=6); blk = m("blkm", "#0c0b10", .35, .5); brs = brass(); redc = m("carpet", "#7a0a16", .9, bump=.5, bscale=60); gl = m("glassd", (.02, .025, .04), .05, coat=1)
# ---- windows: a picture of them, lit here and there ----
def winpic(name, cols, rows, lit, tones, W=16, H=22):
    im = Image.new("RGB", (cols * W, rows * H), (0, 0, 0)); d = ImageDraw.Draw(im)
    for r_ in range(rows):
        for c in range(cols):
            x, y = c * W, r_ * H
            if q.random() < lit: t = q.choice(tones); k = R(.35, 1); d.rectangle((x + 4, y + 4, x + W - 5, y + H - 6), tuple(int(v * k) for v in t)); (q.random() < .4) and d.rectangle((x + 4, y + 4, x + W - 5, y + 8), tuple(int(v * k * .45) for v in t))
            else: d.rectangle((x + 4, y + 4, x + W - 5, y + H - 6), (5, 6, 12))
    p = f"{OUT}/{name}.png"; im.save(p); mt = bpy.data.materials.new(name); mt.use_nodes = True; nt = mt.node_tree; b = nt.nodes["Principled BSDF"]; t = nt.nodes.new("ShaderNodeTexImage"); t.image = bpy.data.images.load(p); t.interpolation = "Closest"; nt.links.new(t.outputs[0], b.inputs["Emission Color"]); b.inputs["Emission Strength"].default_value = .85; b.inputs["Base Color"].default_value = (.012, .011, .018, 1); b.inputs["Roughness"].default_value = .4; mt["n"] = (cols, rows); return mt
AMB = ((255, 178, 92), (255, 196, 120), (255, 160, 70), (255, 214, 150), (150, 190, 255)); twin = winpic("twin", 24, 40, .46, AMB[:4]); cwin = [winpic(f"cwin{i}", 20, 30, l, AMB) for i, l in enumerate((.20, .28, .14))]
def face_(x0, x1, y, z0, z1, mt, wx=1.1, wz=1.5, side=0):     # a wall of windows; side: x fixed instead
    c, r_ = mt["n"]; v = [(x0, y, z0), (x1, y, z0), (x1, y, z1), (x0, y, z1)] if not side else [(y, x0, z0), (y, x1, z0), (y, x1, z1), (y, x0, z1)]; o = mesh("fc", v, [(0, 1, 2, 3)]); o.data.materials.append(mt); u = o.data.uv_layers.new(); du, dv = q.randrange(c) / c, q.randrange(r_) / r_; W_, H_ = round((x1 - x0) / wx) / c, round((z1 - z0) / wz) / r_
    for i, (a, b) in enumerate(((0, 0), (1, 0), (1, 1), (0, 1))): u.data[i].uv = (du + a * W_, dv + b * H_)
    return o
def block(x, y, w_, d, h, mt, body=None): box("bl", (w_, d, h), (x, y + d / 2, h / 2), body or m("cty", "#0d0b14", .8), r=.02); face_(x - w_ / 2 + .3, x + w_ / 2 - .3, y - .02, 1.5, h - .8, mt); face_(y + .3, y + d - .3, x + (w_ / 2 + .02) * (-1 if x > 0 else 1), 1.5, h - .8, mt, side=1)
for row, (y, n, lo, hi) in enumerate(((24, 11, 16, 34), (48, 15, 24, 56), (90, 19, 34, 86))):
    for i in range(n): x = (i - n / 2 + .5) * (150 + row * 70) / n + R(-2, 2); (abs(x) > 9 + row * 3 or row == 2) and block(x, y + R(-3, 6), R(8, 13) * (1 + row * .3), 9, R(lo, hi), cwin[(i + row) % 3])
# ---- the house itself ----
box("pod", (26, 14, 8.2), (0, 7, 4.1), stone, r=.05); [box("cr", (26.6, .8, s), (0, -.1, z), brs if s < .3 else stone, r=.04) for z, s in ((8.3, .55), (7.75, .12), (1.0, .10))]
for x in (-12.4, -9.4, -6.4, 6.4, 9.4, 12.4): box("pil", (.7, .5, 7.8), (x, -.15, 3.9), stone, r=.05); box("cap", (.95, .7, .4), (x, -.2, 7.6), brs, r=.05)
for x in (-10.9, -7.9, 7.9, 10.9): box("wf", (2.1, .2, 4.4), (x, -.02, 3.6), brs, r=.03); box("wg", (1.8, .1, 4.1), (x, -.10, 3.6), gm("inside", (1, .40, .10), .75), r=.01); [box("mb", (.07, .1, 4.1), (x + k * .6, -.16, 3.6), blk, r=.005) for k in (-1, 0, 1)]; [box("mb", (1.8, .1, .07), (x, -.16, 2.4 + k * 1.2), blk, r=.005) for k in range(3)]; loft("cu", [(1.55, .05, .3), (5.6, .05, .3)], m("curt", "#6a0a18", .8), None, seg=20).location = (x - .85, -.2, 0); loft("cu", [(1.55, .05, .3), (5.6, .05, .3)], m("curt", "#6a0a18"), None, seg=20).location = (x + .85, -.2, 0)
box("tow", (13, 11, 44), (0, 9, 30), dkst, r=.1); face_(-6.0, 6.0, 3.46, 12.6, 49.5, twin, .92, 1.45); [box("fin", (.34, .6, 42), (x, 3.3, 30), stone, r=.04) for x in (-6.4, -3.2, 0, 3.2, 6.4)]
for w_, z in ((10, 53), (7, 55.5), (4, 58)): box("st", (w_, 8, 3), (0, 9, z), dkst, r=.08); box("sb", (w_ + .2, 8.2, .18), (0, 9, z + 1.4), goldn, r=.02)
rod("mast", (0, 9, 59), (0, 9, 68), .16, blk, r2=.06); ball("bc", .5, (0, 9, 68), beacon)
# the marquee over the door, with its bulbs
box("mq", (11, 4.4, .9), (0, -2.2, 5.3), blk, r=.06); box("mqe", (11.2, 4.5, .12), (0, -2.2, 5.80), brs, r=.03); box("mqe", (11.2, 4.5, .12), (0, -2.2, 4.82), brs, r=.03); box("mqs", (10.4, 2.0, .04), (0, -2.4, 4.75), gm("soff", (1, .55, .20), 1.6), r=.01)
NB = 38
for i in range(NB): [ball("bb", .085, (-5.4 + i * 10.8 / (NB - 1), -4.47, z), bulbm, seg=10) for z in (5.02, 5.58)]
glyph("BLACKJACK · ROULETTE · SLOTS", .44, 5.30, gm("mqt", (1, .82, .55), 5), .01, .004, F + "dejavu/DejaVuSans-Bold.ttf", y=-4.47)

bpy.data.objects.remove(bpy.data.objects["pod"]); wl = m("lobw", "#8a5a30", .7); [box("pod", s, l, stone, r=.05) for s, l in (((10.3, 14, 8.2), (-7.85, 7, 4.1)), ((10.3, 14, 8.2), (7.85, 7, 4.1)), ((5.4, 14, 4.0), (0, 7, 6.2)))]
box("lf", (12, 9, .1), (0, 4.6, .2), m("lobf", "#7a1a1e", .5, coat=.3), r=0); box("lb", (12, .1, 6), (0, 9.2, 3), wl, r=0); box("lc", (5.3, 9, .1), (0, 4.6, 4.24), m("lobc", "#c89a5a", .6), r=0); [box("ls", (.1, 9, 4.2), (x, 4.6, 2.2), wl, r=0) for x in (-2.7, 2.7)]
[box("st", (2.6, .5, .28), (0, 6.6 + i * .42, .34 + i * .26), redc if i % 2 else m("mar", "#d8c8a8", .3, coat=.5), r=.02) for i in range(7)]; [(ball("ch", .11, (.62 * cos(a), 3.6 + .62 * sin(a), 3.3), warm), rod("chr", (0, 3.6, 3.75), (.62 * cos(a), 3.6 + .62 * sin(a), 3.25), .02, brs)) for a in [i * pi / 4 for i in range(8)]]
for s in (-1, 1):
    for y in (1.6, 3.0): box("sm", (.8, .7, 1.75), (s * 2.15, y, 1.1), m("smr", "#a01420", .25, coat=1), r=.12); box("sg", (.55, .05, .4), (s * 2.15, y - .37, 1.35), gm("smg", (.3, .7, 1), 2.2), r=.02); box("sh", (.6, .05, .22), (s * 2.15, y - .37, 1.75), gm("smh", (1, .5, .1), 3), r=.02)
def lamp(loc, tgt, e_, size, col): l = bpy.data.lights.new("k", "AREA"); l.energy = e_; l.size = size; l.color = col; o = link(bpy.data.objects.new("k", l)); o.location = loc; o.rotation_euler = (Vector(tgt) - Vector(loc)).to_track_quat("-Z", "Y").to_euler(); return o
lamp((0, 4, 4.1), (0, 4.2, 0), 260, 3.5, (1, .62, .28))
for x in (-12.4, -9.4, -6.4, 6.4, 9.4, 12.4): lamp((x, -1.3, .3), (x, -.2, 6), 70, .4, (1, .55, .22))
for x in (-6.4, -3.2, 0, 3.2, 6.4): lamp((x, 1.2, 9.4), (x, 3.3, 40), 1500, .6, (1, .42, .20))
lamp((-60, -50, 60), (0, 0, 6), 26000, 30, (.35, .45, 1)); lamp((0, -3.4, 10.2), (0, 0, 9.8), 60, 14, (1, .05, .08)); lamp((7.2, -13, 7), (9.4, -8.2, 1), 420, 2, (1, .72, .42)); lamp((-7.5, -8, 5.5), (-4.6, -11.2, 1), 160, 1, (1, .62, .3))
[box("df", (.16, .3, 4.0), (x, -.15, 2.2), brs, r=.02) for x in (-2.6, -1.3, 0, 1.3, 2.6)]; box("df", (5.4, .3, .18), (0, -.15, 4.2), brs, r=.02); [rod("dh", (x, -.4, 1.5), (x, -.4, 2.9), .04, brs) for x in (-1.45, -1.15, -.15, .15, 1.15, 1.45)]; [rod("cn", (s * 5.0, -4.0, .18), (s * 5.0, -4.0, 4.8), .11, brs) for s in (-1, 1)]
# ---- the sign ----
def sgn(body, size, z, x=0, tube_=None, y=-1.0, lit=True, font=SERIF):
    f = glyph(body, size, z, m("signb", "#1a0508", .4, coat=.5), .22, .02, font, y=y + .25, grow=size * .035, x=x); g = glyph(body, size, z, tube_ if lit else m("dead", "#3a1a1e", .3, coat=.6), .02, .0, font, y=y, x=x); g.data.fill_mode = "NONE" if tube_ is red_ else g.data.fill_mode; g.data.bevel_depth = size * .019; g.data.offset = 0; return f, g
SZ = 3.15; f_ = bpy.data.fonts.load(SERIF, check_existing=True); xs = []; x = 0
from PIL import ImageFont; ft = ImageFont.truetype(SERIF, 200); WORD = "MERIDIAN"; LS = [ft.getlength(c) / 200 * SZ * 1.0 + .34 for c in WORD]; x = -sum(LS) / 2; FLK = []
for i, (c, l) in enumerate(zip(WORD, LS)):
    parts = sgn(c, SZ, 9.75, x + l / 2, red_); x += l
    if i == 3: FLK = [parts[1]]; FX = x - l / 2
white_ = gm("inner", (1, .62, .55), 5); x = -sum(LS) / 2
sgn("T H E", 1.0, 12.35, 0, goldn)
[box("rail", (sum(LS) + 1.4, .16, .16), (0, -.5, z), blk, r=.02) for z in (8.75, 10.75)]; [rod("prop", (k * 2.9, -.5, 8.5), (k * 2.9, .6, 8.4), .06, blk) for k in range(-3, 4)]
P_ = [(-sum(LS) / 2 - 1.0, 8.45), (sum(LS) / 2 + 1.0, 8.45), (sum(LS) / 2 + 1.0, 11.15), (2.4, 11.45), (2.0, 13.1), (-2.0, 13.1), (-2.4, 11.45), (-sum(LS) / 2 - 1.0, 11.15)]; tube("fr", [(a, -.75, b) for a, b in P_], .055, goldn, cyclic=True, res=1); slab(P_, .1, m("signp", "#0d060c", .5, coat=.4), -.3, .02)
# ---- the street ----
g_ = mat("tarw", (.010, .010, .013), .3, coat=0); nt = g_.node_tree; b_ = nt.nodes["Principled BSDF"]; ge = nt.nodes.new("ShaderNodeNewGeometry"); n1 = nt.nodes.new("ShaderNodeTexNoise"); n1.inputs["Scale"].default_value = .32; n1.inputs["Detail"].default_value = 5; rp = nt.nodes.new("ShaderNodeMapRange"); rp.inputs[1].default_value = .42; rp.inputs[2].default_value = .62; rp.inputs[3].default_value = .03; rp.inputs[4].default_value = .34; n2 = nt.nodes.new("ShaderNodeTexNoise"); n2.inputs["Scale"].default_value = 26; bp = nt.nodes.new("ShaderNodeBump"); bp.inputs["Strength"].default_value = .10; bp.inputs["Distance"].default_value = .02
L_ = nt.links; L_.new(ge.outputs["Position"], n1.inputs["Vector"]); L_.new(n1.outputs[0], rp.inputs[0]); L_.new(rp.outputs[0], b_.inputs["Roughness"]); L_.new(ge.outputs["Position"], n2.inputs["Vector"]); L_.new(n2.outputs[0], bp.inputs["Height"]); L_.new(bp.outputs[0], b_.inputs["Normal"])
box("road", (260, 60, .2), (0, -36, -.1), g_, r=0); pv = m("pave", "#2c2a30", .22, coat=.5, bump=.12, bscale=4); box("pv", (260, 6.2, .16), (0, -3.1, .08), pv, r=.02); box("krb", (260, .3, .2), (0, -6.2, .10), stone, r=.04); [box("jt", (.03, 6, .01), (k * 1.6, -3.1, .162), blk, r=0) for k in range(-26, 27)]
box("cp", (3.4, 6.4, .03), (0, -3.2, .175), redc, r=.01); [box("ln", (3, .16, .012), (k * 6.5, -13.5, .006), m("lnp", "#b89a50", .5), r=0) for k in range(-9, 10)]; box("far", (260, 40, .1), (0, 40, .0), blk, r=0)
for s in (-1, 1):
    for y in (-1.8, -3.6, -5.4): rod("sp", (s * 2.1, y, .18), (s * 2.1, y, 1.2), .035, brs); ball("sb", .09, (s * 2.1, y, 1.26), brs); rod("sf", (s * 2.1, y, .17), (s * 2.1, y, .21), .2, brs)
    [tube("rp", [(s * 2.1, y, 1.1), (s * 2.1, y - .9, .72), (s * 2.1, y - 1.8, 1.1)], .04, redc) for y in (-1.8, -3.6)]
    for x in (8.4, 17.5, 27): loft("lp", [(.16, .2, .2), (.5, .16, .16), (.6, .08, .08), (4.6, .06, .06)], blk).location = (s * x, -5.6, 0); [(ball("lg", .27, (s * x + d, -5.6, 4.6 if d else 5.05), warm, seg=24), d and rod("la", (s * x, -5.6, 4.3), (s * x + d, -5.6, 4.3), .045, blk)) for d in (-.6, 0, .6)]
# next door, on either side
for s, nm, col in ((-1, "PAWN", "neongr"), (1, "HOTEL", "neonb")):
    k = gm(col, (.10, 1, .42) if s < 0 else (.12, .45, 1), 3.4); box("nb", (14, 12, 13 if s < 0 else 17), (s * 20.6, 6, 6.5 if s < 0 else 8.5), m("brk2", "#4a2a26", .8, bump=.4, bscale=14), r=.05); face_(s * 20.6 - 6, s * 20.6 + 6, -.04, 5.2, 12 if s < 0 else 16, cwin[1], 1.7, 2.2)
    e = empty("vs", (s * 15.2, -1.4, 7.4)); box("vb", (.9, .28, 4.6), (0, 0, 0), blk, e, r=.05)
    for i, c in enumerate(nm): t = glyph(c, .82, 1.7 - i * (.86 if len(nm) == 5 else 1.1), k, .01, .012, F + "dejavu/DejaVuSans-Bold.ttf", y=-.18, parent=e)
    [box("sw", (2.6, .1, 2.2), (s * (17.4 + j * 3.3), -.05, 2.0), gm("shop", (1, .5, .18), .55), r=.02) for j in range(3)]; box("aw", (11, 1.4, .1), (s * 20.6, -.7, 3.7), m("awn", "#1f4a3a", .8), r=.02, rot=(.4, 0, 0))
# the cab that brought you, and you
had = set(bpy.data.objects); taxi(m("cab", "#d08a08", .22, coat=1)); new = [o for o in bpy.data.objects if o not in had]; cab = empty("cab"); [setattr(o, "parent", cab) for o in new if o.parent is None]
[box("tl", (.02, .16, .1), (-1.0, s * .32, -.2), tail, cab, r=.02) for s in (-1, 1)]; [ball("hl", .085, (1.015, s * .32, -.2), head, cab) for s in (-1, 1)]; box("ts", (.36, .26, .13), (-.05, 0, .47), gm("cabs", (1, .75, .3), 6), cab, r=.03)
cab.scale = (2.35, 2.2, 2.2); cab.location = (9.6, -8.2, 1.48); cab.rotation_euler = (0, 0, pi)
def you(x, y, s=1):
    e = empty("you", (x, y, 0)); e.scale = (s, s, s); ct = m("ctw", "#3a2c22", .8, bump=.3, bscale=60); loft("c", [(.42, .30, .20), (.7, .29, .19), (1.05, .235, .16), (1.42, .275, .16), (1.52, .20, .13), (1.58, .09, .09)], ct, e, seg=40, sub=1); [rod("lg", (d, 0, .05), (d * .9, 0, .55), .085, m("trs", "#15141a", .8), e) for d in (-.11, .11)]; [ball("sh", .11, (d, .04, .05), blk, e, scale=(.8, 1.5, .55)) for d in (-.11, .11)]
    ball("hd", .115, (0, 0, 1.70), m("skn2", "#b8805a", .6), e, scale=(1, 1, 1.15)); h = hatshape((.98, 1.06), [(.03, .50, .58), (.40, .47, .54), (.62, .40, .48), (.70, .30, .38), (.70, .02, .05)], m("fdr", "#2a1f1a", .8), m("fbd", "#0c0a0c", .5), .10, True, 60); h.parent = e; h.location = (0, 0, 1.75); h.scale = (.25, .25, .25)
    for s_ in (-1, 1): tube("ar", [(s_ * .25, 0, 1.42), (s_ * .34, .0, 1.1), (s_ * .33, .03, .82)], .07, ct, e)
    bx(.16, .5, .36, .36, .02, .58, lea(), .04, e); tube("hn", [(.36, -.09, .76), (.36, -.06, .84), (.36, .09, .84), (.36, .11, .76)], .018, wdd(), e)
you(-4.3, -11.4, 1.12)
# ---- the pictures ----
cd = bpy.data.cameras.new("tc"); cam_ = link(bpy.data.objects.new("tc", cd)); sc.camera = cam_; r = sc.render; r.film_transparent = False; r.image_settings.color_mode = "RGB"; cd.clip_end = 600
VIEWS = {"l": ((1920, 1080), (0, -34, 2.0), (0, 0, 7.0), 27, -.155), "p": ((960, 1700), (0, -40, 2.2), (0, 0, 6.2), 53, 0)}
def bloom(im):
    a = im.convert("RGB"); hot = a.point(lambda v: max(0, v - 150) * 2); W0 = a.width; out = a
    for rad, k in ((W0 / 260, .40), (W0 / 70, .34), (W0 / 22, .22)): out = ImageChops.screen(out, hot.filter(ImageFilter.GaussianBlur(rad)).point(lambda v: int(v * k)))
    return out
for v in WHICH:
    (rw, rh), loc, tgt, lens, sh = VIEWS[v]; r.resolution_x, r.resolution_y = rw * PCT // 100, rh * PCT // 100; cam_.location = loc; cam_.rotation_euler = (Vector(tgt) - Vector(loc)).to_track_quat("-Z", "Y").to_euler(); cd.sensor_fit = "HORIZONTAL"; cd.sensor_width = 36; cd.lens = lens; cd.shift_x = sh
    pics = []
    for off in (0, 1):
        for g in FLK: g.data.materials[0] = m("dead", "#3a1a1e", .3, coat=.6) if off else red_
        if off:   # only round the letter
            from bpy_extras.object_utils import world_to_camera_view as wv
            bpy.context.view_layer.update(); a = wv(sc, cam_, Vector((FX - 2.6, -1, 12.1))); b = wv(sc, cam_, Vector((FX + 2.6, -1, 7.4))); r.use_border = True; r.use_crop_to_border = False; r.border_min_x, r.border_max_x, r.border_min_y, r.border_max_y = a.x, b.x, b.y, a.y
        render(f"{OUT}/title-{v}{off}.png", SPP, expo=.25); pics.append(bloom(Image.open(f"{OUT}/title-{v}{off}.png")))
        r.use_border = False
        if PCT < 60: break
    pics[0].save(f"{OUT}/title-{v}.webp", quality=84, method=6)
    if len(pics) > 1:   # only where the dead letter shows
        from bpy_extras.object_utils import world_to_camera_view as wv
        a = wv(sc, cam_, Vector((FX - 2.1, -1, 11.6))); b = wv(sc, cam_, Vector((FX + 2.1, -1, 7.9))); mk = Image.new("L", pics[0].size, 0); wd_, ht = mk.size; ImageDraw.Draw(mk).rectangle((a.x * wd_, (1 - a.y) * ht, b.x * wd_, (1 - b.y) * ht), fill=255); mk = mk.filter(ImageFilter.GaussianBlur(wd_ / 90)); f = pics[1].convert("RGBA"); f.putalpha(mk); f.save(f"{OUT}/title-{v}-out.webp", quality=80, method=6)
    print(v, pics[0].size, os.path.getsize(f"{OUT}/title-{v}.webp"))
