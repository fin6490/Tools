"""What's on the reels of the four slot machines, modelled: python symbols.py OUTDIR [px=224] [samples=48] [ONLY theme-id,theme-id]
Each is about two units across, facing the player (-y), and lands in one sheet."""
import sys; ARGV = sys.argv[1:]
from mk import *
OUT = ARGV[0]; PX = int(ARGV[1]) if len(ARGV) > 1 else 224; SPP = int(ARGV[2]) if len(ARGV) > 2 else 48; ONLY = ARGV[3].split(",") if len(ARGV) > 3 else None
F = "/usr/share/fonts/truetype/"; SERIF = F + "dejavu/DejaVuSerif-Bold.ttf"; ROMAN = F + "liberation/LiberationSerif-Bold.ttf"
sc = reset(); MM = {}
def m(n, c, rough=.35, metal=0, **k):
    if n not in MM: MM[n] = mat(n, hexc(c) if isinstance(c, str) else c, rough, metal, **k)
    return MM[n]
gold = lambda: m("gold", (.95, .56, .13), .20, 1); brass = lambda: m("brass", (.72, .40, .12), .30, 1, bump=.1, bscale=30); silver = lambda: m("silver", (.78, .82, .88), .18, 1); steel = lambda: m("steel", (.30, .34, .40), .32, 1, bump=.15, bscale=25); iron = lambda: m("iron", (.16, .17, .20), .42, 1, bump=.5, bscale=14); black = lambda: m("blk", (.012, .012, .016), .28, coat=.6)
def turn(rings, mt, parent=None, seg=72, **k): return loft("tn", [(z, r, r) for r, z in rings], mt, parent, seg=seg, **k)
def disc(rings, mt, parent=None, seg=90, y=0):          # a turned thing that faces you: rings are (radius, towards you)
    o = turn(rings, mt, parent, seg); o.rotation_euler = (pi / 2, 0, 0); o.location = (0, y, 0); return o
def glyph(body, size, z, mt, deep=.10, bev=.03, font=SERIF, y=0, grow=0, x=0, parent=None, space=1):
    cu = bpy.data.curves.new("g", "FONT"); cu.body = body; cu.size = size; cu.align_x = "CENTER"; cu.align_y = "CENTER"; cu.font = bpy.data.fonts.load(font, check_existing=True); cu.extrude = deep; cu.bevel_depth = bev; cu.bevel_resolution = 4; cu.offset = grow - bev * .6; cu.resolution_u = 10; cu.space_character = space
    o = link(bpy.data.objects.new("g", cu), parent); cu.materials.append(mt); o.rotation_euler = (pi / 2, 0, 0); o.location = (x, y, z); return o
def label(body, z, size, a="#ffe9a8", b="#3a1400", y=-.5, w=None): glyph(body, size, z, m("lbb" + b, b, .4), .05, .02, y=y + .02, grow=.055, space=1.08); glyph(body, size, z, m("lba" + a, a, .3, coat=.6), .07, .02, y=y - .05, space=1.08)
def slab(pts, d, mt, y=0, bev=.03, parent=None):        # a flat shape cut out of something d thick
    o = mesh("sl", [(x, 0, z) for x, z in pts], [tuple(range(len(pts)))], parent); s = o.modifiers.new("s", "SOLIDIFY"); s.thickness = d; s.offset = 0; finish(o, mt, smooth=False, bevel=bev, bseg=4); o.location = (0, y, 0)
    for p in o.data.polygons: p.use_smooth = False
    return o
star = lambda n, R, r, a0=pi / 2: [((R if i % 2 == 0 else r) * cos(a0 + i * pi / n), (R if i % 2 == 0 else r) * sin(a0 + i * pi / n)) for i in range(2 * n)]
ring = lambda R, r, mt, y=0, z=0, x=0, n=48: tube("rg", [(x + R * cos(t), y, z + R * sin(t)) for t in [i * 2 * pi / n for i in range(n)]], r, mt, cyclic=True, bres=5)
def grp(rot=(0, 0, 0), loc=(0, 0, 0), s=1): e = empty("e", loc); e.rotation_euler = rot; e.scale = (s, s, s); return e
def put(e, *objs):
    for o in objs: o.parent = e
    return e
def hatshape(brim, crown, mt, band, curl=.25, dent=True, seg=96):
    e = empty("hat"); b = loft("br", [(0, brim[0], brim[1]), (.03, brim[0] * 1.015, brim[1] * 1.015), (.06, brim[0] * .98, brim[1] * .98), (.05, .3, .3)], mt, e, seg=seg, cap=False, solid=.012)
    for v in b.data.vertices: v.co.z += curl * (abs(v.co.x) / brim[0]) ** 2.4 - .10 * (v.co.y / brim[1]) ** 2
    c = loft("cr", crown, mt, e, seg=seg)
    if dent:
        for v in c.data.vertices:
            if v.co.z > crown[-1][0] * .75: v.co.z -= .22 * math.exp(-(v.co.x / .17) ** 2)
            if v.co.y < 0 and v.co.z > crown[-1][0] * .45: v.co.x *= 1 - .16 * math.exp(-((v.co.z - crown[-1][0] * .85) / .25) ** 2)
    r = crown[0]; loft("bd", [(.05, r[1] * 1.015, r[2] * 1.015), (.22, r[1] * 1.0, r[2] * 1.0)], band, e, seg=seg, cap=False, solid=.015); return e
# ---- the letters: enamel in a rim of each machine's metal ----
LET = {"A": "#d0202c", "K": "#e07a10", "Q": "#1f4fd0", "J": "#128a3c", "10": "#8a22b0"}; RIM = {"western": brass, "river": silver, "dragon": gold, "vault": lambda: m("dk", (.05, .05, .06), .2, 1)}
def letter(theme, ch): s = 2.05 if ch == "10" else 2.55; glyph(ch, s, 0, RIM[theme](), .13, .05, y=.05, grow=.075, space=.86); glyph(ch, s, 0, m("en" + ch, LET[ch], .10, coat=1), .16, .055, y=-.06, space=.86)
def coin(ch):
    disc([(.02, -.10), (.93, -.10), (.98, -.06), (.98, .06), (.93, .10), (.80, .10), (.77, .055), (.02, .055)], gold()); [disc([(.0001, .0), (.035, .0), (.028, .03), (.0001, .035)], gold(), y=-.055).__setattr__("location", (.865 * cos(a), -.10, .865 * sin(a))) for a in [i * 2 * pi / 32 for i in range(32)]]; glyph(ch, 1.25, 0, gold(), .06, .035, ROMAN, y=-.10); ring(.70, .018, gold(), -.06)
# ---- Dusty Dollars ----
def w_hat():
    f = m("felt", "#7a4418", .75, bump=.25, bscale=90); e = hatshape((1.02, .82), [(.03, .52, .58), (.35, .49, .55), (.68, .42, .50), (.80, .34, .44), (.82, .2, .3), (.80, .03, .05)], f, m("bandk", "#241208", .4), .42); e.rotation_euler = (.42, 0, -.25); e.location = (0, 0, -.42); b = ring(.06, .014, silver(), -.55, .13); b.parent = e; q = ball("c", .05, (0, -.565, .13), m("turq", "#2ab0a8", .2, coat=1), e, scale=(1, .4, 1))
def w_shoe():
    P = [(-.62, -.86), (-.78, -.30), (-.74, .28), (-.42, .78), (0, .94), (.42, .78), (.74, .28), (.78, -.30), (.62, -.86)]; o = tube("hs", [(x, 0, z) for x, z in P], .20, brass(), res=14, bres=8); o.scale = (1, .55, 1); tube("gr", [(x * .99, -.115, z * .99) for x, z in P], .035, m("grv", (.20, .10, .03), .5, 1), res=14)
    for x, z in ((-.68, -.52), (-.775, -.05), (-.67, .40), (-.36, .755), (.36, .755), (.67, .40), (.775, -.05), (.68, -.52)): box("nl", (.07, .05, .07), (x * .985, -.13, z * .985), steel(), r=.012, rot=(0, .5, 0))
    for s in (-1, 1): box("cl", (.40, .24, .14), (s * .60, 0, -.88), brass(), r=.04, rot=(0, s * -.12, 0))
def w_boot():
    L_ = m("leather", "#8a4418", .38, bump=.35, bscale=50, coat=.3); D = m("leathd", "#4a200c", .4, coat=.3); e = grp((0, 0, -.5), (-.12, 0, 0)); d = lambda *q: loft("b", q[0], L_, e, seg=60, **q[1] if len(q) > 1 else {})
    loft("shaft", [(-.35, .27, .27, 0, 0), (-.05, .26, .28, 0, 0), (.4, .32, .34, -.01, 0), (.85, .36, .38, -.02, 0), (.95, .37, .39, -.02, 0)], L_, e, seg=60, cap=False, solid=.03)
    o = ball("foot", .5, (.30, 0, -.66), L_, e, scale=(1.25, .54, .52), seg=60); ball("inst", .36, (.06, 0, -.45), L_, e, scale=(.95, .72, .95), seg=50); box("sole", (1.32, .52, .07), (.30, 0, -.90), D, e, r=.03); box("heel", (.34, .44, .20), (-.18, 0, -.98), D, e, r=.03)
    for s in (-1, 1): tube("pull", [(s * .02 - .02, -.38, .72), (s * .06 - .02, -.41, .95), (s * .02 - .02, -.38, 1.0)], .03, D, e)
    for k in range(3): tube("st", [(-.24 + k * .02, -.24, .25 + k * .16), (-.02, -.375 - k * .012, .02 + k * .16), (.20 - k * .02, -.27, .25 + k * .16)], .013, m("thr", "#f0d8a0", .6), e)
    ring(.10, .022, silver(), 0, -.55, -.42).parent = e; tube("sp", [(-.33, 0, -.55), (-.18, -.20, -.52), (.1, -.33, -.50)], .025, silver(), e); [rod("t", (-.42, 0, -.55), (-.42 + .2 * cos(a), 0, -.55 + .2 * sin(a)), .02, silver(), e, r2=.003) for a in [i * pi / 4 for i in range(8)]]
def w_cactus():
    g = m("cact", "#3a8a3a", .5, bump=.1, bscale=60); q = random.Random(2)
    def ribbed(pts, r):
        o = tube("c", pts, r, g, res=12, bres=12); c = bpy.data.objects["c"] if 0 else o; me = c.data; return o
    def col(x, z0, z1, r): o = loft("col", [(z0, r * .9, r * .9, x), (z0 + .1, r, r, x), (z1 - r, r, r, x), (z1 - r * .45, r * .86, r * .86, x), (z1 - r * .12, r * .45, r * .45, x), (z1, .02, .02, x)], g, seg=96); [setattr(v, "co", (x + (v.co.x - x) * (1 + .085 * cos(12 * math.atan2(v.co.y, v.co.x - x))), v.co.y * (1 + .085 * cos(12 * math.atan2(v.co.y, v.co.x - x))), v.co.z)) for v in o.data.vertices]; return o
    col(0, -.80, .98, .27)
    for s, z, t in ((-1, -.10, .58), (1, .12, .74)): tube("arm", [(s * .1, 0, z), (s * .48, 0, z + .01), (s * .62, 0, z + .14), (s * .62, 0, z + .26)], .155, g, res=10, bres=8); col(s * .62, z + .15, t, .165)
    for i in range(70):
        a = q.randrange(12) * pi / 6 + pi / 12 * 0; z = q.uniform(-.7, .75); p = Vector((.29 * cos(a), .29 * sin(a), z))
        if p.y < .05: [rod("sp", p, p + Vector((.09 * cos(a + d), .09 * sin(a + d), d * .06)), .006, m("spn", "#f6eccc", .5), r2=.001, seg=5, bevel=0) for d in (-.5, 0, .5)]
    for k in range(9): a = k * 2 * pi / 9; ball("pt", .10, (.10 * cos(a), -.04 + .10 * sin(a), 1.0), m("petal", "#f0407a", .45), scale=(.9, .9, .55), seg=16)
    ball("mid", .06, (0, -.04, 1.05), m("pollen", "#ffd040", .6)); loft("pot", [(-1.05, .34, .34), (-.98, .36, .36), (-.72, .46, .46), (-.70, .52, .52), (-.58, .53, .53), (-.58, .46, .46), (-.64, .44, .44), (-.64, .02, .02)], m("terra", "#b8562a", .75, bump=.2), seg=60)
def w_wild():
    w = m("plank", "#a8652a", .6); g = [box("p", (1.96 - abs(k) * .06, .14, .335), (.02 * k, 0, .10 + k * .35), m(f"plank{k}", ("#a8652a", "#b87434", "#96581f")[k + 1], .62, bump=.5, bscale=26), r=.03, rot=(0, .015 * k, 0)) for k in (-1, 0, 1)]; box("post", (.17, .14, 1.9), (0, .14, -.12), m("post", "#6a3a14", .7, bump=.5, bscale=20), r=.03)
    [rod("nl", (s * .86, -.06, .10 + k * .35), (s * .86, -.10, .10 + k * .35), .035, iron(), seg=14) for s in (-1, 1) for k in (-1, 0, 1)]; label("WILD", .10, .60, "#ffe9a8", "#3a1400", y=-.12)
def w_star():
    o = slab(star(5, .98, .46), .16, gold(), bev=.06); [ball("k", .10, (.96 * cos(a), -.02, .96 * sin(a)), gold(), seg=26) for a in [pi / 2 + i * 2 * pi / 5 for i in range(5)]]; ring(.40, .035, gold(), -.10); disc([(.001, .0), (.38, .0), (.38, .03), (.001, .035)], m("ena", "#7a1420", .15, coat=1), y=-.075); label("FREE", 0, .25, y=-.10)
def w_wanted():
    p = m("paper", "#ecd49a", .85, bump=.15, bscale=30); q = random.Random(4); n = 18; V = [((u / n - .5) * 1.5, .05 * math.sin(u * .5) + .10 * (abs(u / n - .5) * 2) ** 6 * (1 if v < n / 2 else -1), (v / n - .5) * 1.98 + (q.uniform(-.03, .03) if v in (0, n) else 0)) for u in range(n + 1) for v in range(n + 1)]; o = mesh("pp", V, [(a * (n + 1) + b, (a + 1) * (n + 1) + b, (a + 1) * (n + 1) + b + 1, a * (n + 1) + b + 1) for a in range(n) for b in range(n)]); finish(o, p, solid=.02)
    ink = m("ink", "#3a1c08", .8); glyph("WANTED", .345, .73, ink, .004, .003, ROMAN, y=-.09); glyph("BONUS", .38, -.74, m("inkr", "#a01414", .8), .004, .003, ROMAN, y=-.09); box("fr", (1.02, .02, 1.0), (0, -.07, -.02), ink, r=.01); box("fi", (.94, .02, .92), (0, -.082, -.02), m("sepia", "#c8a468", .8), r=.01)
    e = grp((0, 0, 0), (0, -.10, -.06), .50); put(e, ball("hd", .42, (0, 0, -.05), m("face", "#7a4a24", .8), scale=(.9, .35, 1.1)), ball("sh", .7, (0, .05, -.86), ink, scale=(1.05, .2, .62)), ball("bn", .43, (0, -.05, -.24), m("bandana", "#8a1818", .8), scale=(.95, .36, .62))); h_ = hatshape((.92, .30), [(.03, .42, .15), (.4, .38, .14), (.62, .2, .1), (.6, .02, .02)], ink, m("sepia", "#c8a468", .8), .22); h_.parent = e; h_.location = (0, -.05, .22); [ball("ey", .05, (s * .15, -.16, .05), m("wht", "#f4ead0", .6), e, scale=(1.3, .4, .6)) for s in (-1, 1)]; ball("pin", .06, (0, -.10, .93), m("pinr", "#c01c1c", .2, coat=1))
# ---- Paddlewheel Gold ----
def r_boat():
    W_ = m("whitep", "#f4f2ea", .4); R = m("redp", "#b8201c", .35, coat=.4); e = grp((.10, 0, -.42), (-.08, 0, -.22), .78); o = loft("hull", [(-.72, .86, .20), (-.60, .98, .27), (-.40, 1.04, .30), (-.38, 1.0, .28)], W_, e, seg=64); loft("hl", [(-.70, .90, .225), (-.62, .965, .265)], R, e, seg=64, cap=False, solid=.02); 
    for z, w, d in ((-.34, 1.66, .50), (.02, 1.30, .42), (.34, .62, .32)): box("dk", (w, d, .30), (-.05, 0, z + .13), W_, e, r=.02); box("rf", (w + .14, d + .12, .035), (-.05, 0, z + .30), R, e, r=.01); [box("wn", (.11, .02, .15), (-.05 - w / 2 + .13 + k * .19, -d / 2 - .008, z + .13), m("lit", "#ffc860", .3, emit=(1, .62, .22), k=2.2), e, r=.01) for k in range(int((w - .1) / .19))]; [rod("ps", (-.05 - w / 2 + k * w / 7, -d / 2 - .05, z - .02), (-.05 - w / 2 + k * w / 7, -d / 2 - .05, z + .30), .012, W_, e, seg=8) for k in range(8)]
    for x in (-.42, -.18): rod("st", (x, 0, .6), (x, 0, 1.08), .07, black(), e, seg=24); loft("cr", [(1.02, .07, .07), (1.12, .13, .13), (1.16, .13, .13), (1.14, .05, .05)], gold(), e, seg=20, loc=(x, 0, 0)); [ball("smk", .10 + k * .035, (x - .10 - k * .13, .05, 1.24 + k * .06), m("smoke", "#d8d8e0", .9), e) for k in range(2)]
    put(e, w_ := empty("wh")); w_.location = (.98, -.02, -.32); [tube("rm", [(.36 * cos(t), y, .36 * sin(t)) for t in [i * pi / 12 for i in range(24)]], .028, R, w_, cyclic=True) for y in (-.22, .22)]; [(box("pd", (.18, .46, .03), (.30 * cos(a), 0, .30 * sin(a)), R, w_, r=.008, rot=(0, -a, 0)), rod("sk", (0, -.22, 0), (.36 * cos(a), -.22, .36 * sin(a)), .014, gold(), w_, seg=8)) for a in [i * pi / 5 for i in range(10)]]
def r_anchor():
    e = grp((0, 0, .25)); s = steel(); rod("sh", (0, 0, -.72), (0, 0, .62), .085, s, e, r2=.07, seg=30, bevel=.02); ring(.17, .05, s, 0, .80).parent = e; rod("stk", (-.44, 0, .44), (.44, 0, .44), .055, s, e, seg=24, bevel=.02); [ball("kb", .09, (x * .46, 0, .44), s, e) for x in (-1, 1)]; tube("arm", [(-.78, 0, -.18), (-.62, 0, -.58), (0, 0, -.86), (.62, 0, -.58), (.78, 0, -.18)], .095, s, e, res=14, bres=8)
    for x in (-1, 1): f = slab([(-.21, -.08), (0, .26), (.21, -.08), (0, -.02)], .10, s, bev=.02, parent=e); f.location = (x * .78, 0, -.12); f.rotation_euler = (0, x * .35, 0)
    rope = m("rope", "#c8a060", .8, bump=.6, bscale=40); tube("rp", [(.0, -.02, .97), (.18, -.10, .80), (.10, -.14, .5), (-.18, -.12, .25), (-.10, .12, .02), (.16, .06, -.12), (.14, -.13, -.32), (-.16, -.12, -.52), (-.42, -.10, -.98)], .042, rope, e, res=12)
def r_horn():
    e = grp((0, .45, .35), (.04, 0, 0)); g = gold(); prof = [(.60, .055), (.35, .07), (.18, .10), (.05, .15), (-.06, .23), (-.14, .34), (-.20, .47), (-.215, .49), (-.205, .47), (-.12, .30), (0, .14), (.3, .05)]; b = turn([(r, -z) for z, r in prof], g, e, cap=False); b.rotation_euler = (0, pi / 2, 0); b.location = (.62, 0, .22)
    tube("p1", [(.1, 0, .22), (-.55, 0, .22), (-.76, 0, .10), (-.80, 0, -.06), (-.72, 0, -.22), (-.5, 0, -.30), (.30, 0, -.30), (.46, 0, -.22), (.50, 0, -.06), (.42, 0, .10), (.2, -.10, .14), (-.4, -.12, .14), (-1.0, -.12, .14)], .052, g, e, res=12, bres=6); rod("mp", (-1.0, -.12, .14), (-1.14, -.12, .14), .05, silver(), e, r2=.10, seg=26, bevel=.01)
    for k, x in enumerate((-.32, -.12, .08)): rod("vl", (x, -.03, -.42), (x, -.03, .36), .085, g, e, seg=30, bevel=.015); rod("vs", (x, -.03, .36), (x, -.03, .52 - .05 * (k == 1)), .03, silver(), e, seg=14); rod("vb", (x, -.03, .52 - .05 * (k == 1)), (x, -.03, .56 - .05 * (k == 1)), .075, m("pearlb", "#f4f0e8", .2, coat=1), e, seg=24); rod("vc", (x, -.03, -.47), (x, -.03, -.42), .095, g, e, seg=26, bevel=.01)
def fish(body, belly, fin, whisk=False, patch=None):
    e = grp((0, 0, -.28), (0, 0, 0)); B_ = m("fb" + body, body, .28, coat=.7, bump=.12, bscale=70); f = m("ff" + fin, fin, .4, coat=.4); o = loft("bd", [(-.98, .02, .02), (-.90, .16, .12), (-.70, .33, .25), (-.35, .46, .34, 0, 0), (.05, .42, .30), (.45, .24, .17), (.75, .11, .07), (.86, .09, .05)], B_, e, seg=60, sub=1); o.rotation_euler = (0, pi / 2, 0); o.rotation_mode = "XYZ"
    for v in o.data.vertices: v.co = Vector((v.co.x, v.co.y, v.co.z))
    fl = lambda pts, y=0, r=(0, 0, 0): setattr(slab(pts, .035, f, y, .012, e), "rotation_euler", r); fl([(.78, 0), (1.02, .42), (1.12, .44), (.98, .08), (.99, -.08), (1.12, -.44), (1.02, -.42)]); fl([(-.45, .38), (-.30, .72), (-.05, .70), (.30, .50), (.42, .26)]); fl([(.02, -.36), (.16, -.62), (.34, -.55), (.40, -.24)]); fl([(-.42, -.08), (-.22, -.46), (-.04, -.42), (-.16, -.06)], -.35, (.4, 0, 0))
    for s in (-1, 1): ball("ey", .085, (-.70, s * .20, .12), m("eyw", "#f8f4e0", .1, coat=1), e, seg=24); ball("pu", .055, (-.715, s * .258, .125), black(), e, scale=(1, .5, 1), seg=20)
    tube("mo", [(-.97, 0, -.05), (-.88, -.16, -.10), (-.76, -.24, -.09)], .016, m("mouthk", "#2a1410", .5), e); tube("gill", [(-.50, -.30, .25), (-.44, -.355, .05), (-.50, -.31, -.18)], .013, m("mouthk", "#2a1410", .5), e)
    if whisk: [tube("wk", [(-.90, -.10, -.08 + z), (-1.02, -.30, -.16 + z * 3), (-.92, -.46, -.36 + z * 5)], .016, m("mouthk", "#2a1410", .5), e) for z in (0, .06)]; [tube("wk", [(-.92, -.02, -.16), (-.94, -.06, -.34), (-.82, -.10, -.50 - z)], .014, m("mouthk", "#2a1410", .5), e) for z in (0, .06)]
    if patch: [ball("pc", .22 * k, (x, -.18, z), m("koip", patch, .28, coat=.7), e, scale=(1, .75, .62), seg=34) for x, z, k in ((-.30, .16, 1.15), (.12, .10, 1.0), (.44, .05, .7), (-.62, .10, .62))]
    return e
r_fish = lambda: fish("#7a5a48", "#d8c8b0", "#5a3c30", True); d_koi = lambda: (fish("#f4ece0", "#fff", "#f08a2a", False, "#e8501a"), [tube("rip", [(R * cos(t), .5, -.62 + .10 * sin(t) * R) for t in [i * pi / 24 for i in range(49)]], .012, m("rpl", "#7ac8f0", .1, coat=1)) for R in ()])
def r_buoy():
    w = m("buoyw", "#f6f4ee", .45, bump=.12, bscale=60); r = m("buoyr", "#c81e1e", .42, bump=.12, bscale=60); n = 64
    for k in range(8): a0 = k * pi / 4 + pi / 8 * (0) - (.22 if k % 2 == 0 else -.22) * 0; A = [a0 + (pi / 4) * j / 8 for j in range(9)]; tube("sg", [(.70 * cos(a), 0, .70 * sin(a)) for a in A], .262 if k % 2 else .255, (w, r)[k % 2], bres=9, res=3)
    rope = m("ropeb", "#e8d8a8", .8, bump=.6, bscale=40); [tube("rp", [(.98 * cos(a - .30), -.02, .98 * sin(a - .30)), (1.06 * cos(a), -.05, 1.06 * sin(a)), (.98 * cos(a + .30), -.02, .98 * sin(a + .30))], .03, rope) for a in [pi / 8 + i * pi / 2 for i in range(4)]]; label("WILD", 0, .46, "#ffffff", "#0d2b56", y=-.34)
def r_compass():
    disc([(.02, -.16), (.92, -.16), (.97, -.10), (.97, .08), (.92, .14), (.82, .14), (.80, .05), (.02, .05)], brass()); disc([(.001, 0), (.80, 0), (.80, .012), (.001, .014)], m("cface", "#f2e8cc", .5), y=-.05)
    for i in range(32): a = i * pi / 16; l = .10 if i % 4 == 0 else .05; box("tk", (l, .012, .014 if i % 4 else .026), ((.74 - l / 2) * cos(a), -.068, (.74 - l / 2) * sin(a)), black(), r=.002, rot=(0, -a, 0))
    for k in range(8): a = k * pi / 4; R = .56 if k % 2 == 0 else .36; [slab([(0, 0), (.085 * cos(a + s * pi / 4 + 0) * 1.2, .085 * sin(a + s * pi / 4) * 1.2), (R * cos(a), R * sin(a))], .02, m(("rosea" if s > 0 else "roseb") + str(k % 2), ("#0d3b66", "#3a7ab0")[s > 0] if k % 2 == 0 else ("#8a6a24", "#d8b45a")[s > 0], .4), -.075, .003) for s in (-1, 1)]
    e = grp((0, -.5, 0), (0, -.13, 0)); slab([(-.085, 0), (0, .66), (.085, 0)], .03, m("ndr", "#d01c1c", .25, coat=1), 0, .006, e); slab([(-.085, 0), (0, -.66), (.085, 0)], .03, silver(), 0, .006, e); q = disc([(.001, 0), (.07, 0), (.06, .05), (.001, .06)], brass()); q.parent = e; ring(.10, .035, brass(), 0, 1.02); label("FREE", -.70, .36, y=-.24)
def r_wheel():
    w = m("oak", "#8a4a1c", .4, bump=.3, bscale=30, coat=.4); o = tube("rim", [(.60 * cos(t), 0, .60 * sin(t)) for t in [i * pi / 24 for i in range(48)]], .095, w, cyclic=True, bres=8); [ring(R, .018, brass(), -.09) for R in (.54, .66)]
    for k in range(8): a = k * pi / 4 + pi / 8; d = Vector((cos(a), 0, sin(a))); rod("sk", d * .15, d * .72, .045, w, seg=18); rod("s2", d * .30, d * .42, .062, w, seg=18, bevel=.02); rod("hd", d * .70, d * 1.0, .045, w, r2=.072, seg=20, bevel=.03); rod("bc", d * .69, d * .73, .062, brass(), seg=18)
    disc([(.001, .0), (.19, .0), (.21, .04), (.19, .12), (.10, .17), (.001, .18)], brass(), y=0); label("BONUS", -.72, .34, y=-.24)
# ---- Gilded Dragon ----
def d_coin():                                           # an old cash coin: square hole, a red cord through it
    e = grp((0, 0, 0)); q = disc([(.30, -.09), (.92, -.09), (.97, -.05), (.97, .05), (.92, .09), (.80, .09), (.78, .05), (.36, .05), (.34, .09), (.27, .09), (.25, 0)], gold()); q.parent = e; o = slab([(-.27, -.27), (.27, -.27), (.27, .27), (-.27, .27)], .19, m("dcor", "#a81414", .15, coat=1), .0, .02, e); [box("sq", s, l, gold(), e, r=.02) for s, l in (((.62, .10, .07), (0, -.10, .29)), ((.62, .10, .07), (0, -.10, -.29)), ((.07, .10, .62), (.29, -.10, 0)), ((.07, .10, .62), (-.29, -.10, 0)))]
    for k in range(4):                                  # raised strokes between hole and rim: a cloud, not a word
        a = k * pi / 2; c, s = cos(a), sin(a); R = lambda x, z: (x * c - z * s, -.075, x * s + z * c); tube("cl", [R(-.24, .50), R(-.14, .64), R(0, .56), R(.14, .66), R(.24, .52), R(.12, .47), R(.02, .50)], .030, gold(), e)
    red = m("cord", "#d01818", .6, bump=.4, bscale=60); tube("cd", [(0, -.12, .20), (-.05, -.16, .6), (0, -.06, 1.02)], .035, red, e); [tube("ts", [(x * .2, -.13, -.22), (x * .5, -.17, -.60), (x, -.14, -1.02)], .022, red, e) for x in (-.16, -.08, 0, .08, .16)]
def d_jade():
    j = m("jade", "#2f9a5c", .16, coat=1, sss=.3, bump=.06, bscale=8); prof = [(.30, 0), (.33, -.10), (.50, -.16), (.75, -.15), (.92, -.08), (.96, 0), (.92, .08), (.75, .15), (.50, .16), (.33, .10), (.30, 0)]; disc(prof, j)
    for k in range(6): a = k * pi / 3; R = lambda r, d: (r * cos(a + d), -.155, r * sin(a + d)); tube("cv", [R(.50, -.30), R(.72, -.18), R(.80, .06), R(.66, .20), R(.54, .10), R(.60, -.02), R(.67, .03)], .028, j)
    [ring(R, .022, gold(), -.10) for R in (.31, .93)]
def d_lantern():
    r = m("silk", "#d8201c", .45, emit=(.9, .10, .03), k=.5); o = ball("ln", .78, (0, 0, .06), r, scale=(1, 1, .80), seg=96); [setattr(v, "co", (v.co.x * (1 + .045 * abs(cos(8 * math.atan2(v.co.y, v.co.x)))), v.co.y * (1 + .045 * abs(cos(8 * math.atan2(v.co.y, v.co.x)))), v.co.z)) for v in o.data.vertices]
    for k in range(16): a = k * pi / 8 + pi / 16; tube("rb", [(.795 * sin(t) * cos(a), .795 * sin(t) * sin(a), .06 + .635 * cos(t)) for t in [.3 + i * (pi - .6) / 10 for i in range(11)]], .010, gold())
    for z, s in ((.66, 1), (-.54, -1)): loft("cp", [(z - .08, .33, .33), (z - .05, .36, .36), (z + .05, .36, .36), (z + .08, .33, .33)], gold(), seg=48)
    ring(.09, .02, gold(), 0, .86); t = m("tass", "#e0a020", .6); ball("bd", .08, (0, 0, -.70), gold()); [rod("ts", (.05 * cos(a), .05 * sin(a), -.74), (.12 * cos(a), .12 * sin(a), -1.06), .014, t, seg=6, bevel=0) for a in [i * pi / 9 for i in range(18)]]; glyph("17", .62, .06, gold(), .02, .012, ROMAN, y=-.83)
def d_wild(): box("sl", (1.72, .22, 1.72), (0, 0, 0), m("lacq", "#b01414", .12, coat=1), r=.10, bseg=5); [box("ln", s, l, gold(), r=.012) for s, l in (((1.42, .05, .04), (0, -.11, .69)), ((1.42, .05, .04), (0, -.11, -.69)), ((.04, .05, 1.42), (.69, -.11, 0)), ((.04, .05, 1.42), (-.69, -.11, 0)))]; [tube("cr", [(sx * .62, -.12, sz * .38), (sx * .62, -.12, sz * .62), (sx * .38, -.12, sz * .62), (sx * .38, -.12, sz * .48), (sx * .50, -.12, sz * .48)], .022, gold()) for sx in (-1, 1) for sz in (-1, 1)]; label("WILD", 0, .56, "#ffd34d", "#4a0000", y=-.18)
def d_burst():
    q = random.Random(7); C_ = ("#ffb000", "#f01818", "#0a78f0", "#10b040", "#e020a0", "#ffd860")
    for i in range(90):
        z = q.uniform(-1, 1); a = q.uniform(-pi, 0); h_ = math.sqrt(1 - z * z); d = Vector((h_ * cos(a), h_ * sin(a), z)); R = q.uniform(.72, .98); c = C_[i % 6]; k = m("fw" + c, c, .4, emit=hexc(c), k=1.0); rod("ry", d * .22, d * R, .010, k, r2=.022, seg=8, bevel=0).location += Vector((0, 0, .10)); ball("tp", .036, d * R + Vector((0, 0, .10)), k, seg=12)
    ball("core", .15, (0, 0, .10), m("fwcore", "#fff4d0", .4, emit=(1, .85, .5), k=4)); label("FREE", -.70, .40, "#ffd34d", "#5a0000", y=-.9)
def d_pearl():
    ball("pl", .50, (0, -.10, -.18), m("pearl", (.80, .84, .95), .10, coat=1, sss=.2), seg=80); q = random.Random(3)
    for i, (a, r, l, c) in enumerate([(a, .52, 1.0 if k % 2 == 0 else .72, k) for k, a in enumerate([i * 2 * pi / 11 - pi / 2 for i in range(11)])]):
        up = .35 + .65 * (sin(a) + 1) / 2; b = Vector((r * cos(a), .06, -.18 + r * sin(a))); tip = b + Vector((cos(a) * .30 * l, 0, .36 + .62 * up * l - .25)); f = tube("fl", [b * .9, b.lerp(tip, .45) + Vector((.10 * cos(a), -.06, 0)), tip + Vector((-.08, 0, 0))], .17, m("fl" + str(c % 3), ("#ff5a10", "#ffb020", "#e02a10")[c % 3], .3, emit=hexc(("#ff4a08", "#ff9a10", "#c01808")[c % 3]), k=1.0), bres=6, res=10); [setattr(p, "radius", v) for p, v in zip(f.data.splines[0].bezier_points, (1, .75, .05))]
    ring(.545, .03, gold(), -.14, -.18)
# ---- Kessler's Vault ----
def v_gem():
    n = 10; T = [(.56 * cos(a), .56 * sin(a), .52) for a in [i * 2 * pi / n for i in range(n)]]; G_ = [(.94 * cos(a), .94 * sin(a), .20) for a in [(i + .5) * 2 * pi / n for i in range(n)]]; Bm = (0, 0, -.88); V = T + G_ + [Bm]; Fc = [tuple(range(n))]
    for i in range(n): j = (i + 1) % n; Fc += [(i, n + i, j), (n + i, n + j, j), (n + i, 2 * n, n + j)]
    o = mesh("gem", V, Fc); Q = random.Random(5); [o.data.materials.append(m(f"dia{k}", c_, .04, .75, coat=1)) for k, c_ in enumerate(("#8ad0ff", "#c8ecff", "#4aa0ea", "#e8f8ff", "#2a78cc"))]
    for i, p in enumerate(o.data.polygons): p.material_index = 1 if i == 0 else Q.randrange(5)
    sm = o.modifiers.new("b", "BEVEL"); sm.width = .012; sm.segments = 2; [setattr(p, "use_smooth", False) for p in o.data.polygons]; o.rotation_euler = (.30, 0, .2)
    for x, z, s in ((-.62, .74, .16), (.78, .40, .10), (.30, -.58, .08)): slab([(x + a, z + b) for a, b in star(4, s, s * .16)], .01, m("spark", "#ffffff", .4, emit=(1, 1, 1), k=5), -1.0, 0)
def v_bars():
    def bar(x, z, y=0): e = grp((0, 0, .16), (x, y, z)); o = mesh("br", [(sx * w, sy * d, zz) for zz, w, d in ((0, .47, .25), (.29, .38, .17)) for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))], [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], e); finish(o, gold(), smooth=False, bevel=.035, bseg=4); g_ = glyph("17", .17, .145, gold(), .008, .005, ROMAN, y=-.232, parent=e); g_.rotation_euler = (pi / 2 - .27, 0, 0)
    e0 = [bar(*p) for p in ((-.50, -.70), (.50, -.70), (0, -.72, .52), (-.24, -.40, .12), (.52, -.41, .30), (.10, -.10, .14))]
def v_fizz():
    g = m("btlg", "#0d3a1c", .07, coat=1); e = grp((0, .16, 0), (0, 0, 0)); turn([(.02, -.98), (.34, -.98), (.37, -.92), (.37, -.20), (.33, .05), (.19, .30), (.135, .44), (.13, .74), (.15, .76), (.15, .80), (.02, .80)], g, e); turn([(.150, .40), (.155, .72), (.17, .78), (.165, .90), (.12, .98), (.02, 1.0)], m("foil", (.90, .60, .20), .30, 1, bump=.5, bscale=40), e); turn([(.375, -.66), (.378, -.26)], m("lbl", "#f2e6c4", .55), e, cap=False, solid=.004); turn([(.379, -.62), (.380, -.585)], gold(), e, cap=False, solid=.004); turn([(.379, -.335), (.380, -.30)], gold(), e, cap=False, solid=.004)
    t = glyph("BRUT", .20, -.46, black(), .006, .003, ROMAN, y=-.385, parent=e); [setattr(o, "location", o.location) for o in (t,)]
    for x, z, r in ((-.62, .30, .07), (-.48, .62, .05), (.60, .45, .06), (.50, .80, .045), (-.70, -.10, .045), (.68, .05, .05)): ball("bb", r, (x, -.1, z), m("bub", "#ffeec0", .05, trans=.7, coat=1), seg=30)
def v_hat(): s = m("silkh", (.014, .014, .02), .16, coat=1); e = hatshape((.98, .84), [(.03, .55, .60), (.45, .52, .57), (1.05, .60, .65), (1.12, .585, .635), (1.12, .3, .3), (1.12, .02, .02)], s, m("ribbon", "#7a1424", .3, coat=.4), .16, False); e.rotation_euler = (.36, .12, -.1); e.location = (0, 0, -.55)
def v_crown():
    g = gold(); q = lambda a, r, z: (r * cos(a), r * sin(a), z); e = grp((.24, 0, 0), (0, 0, -.12)); loft("bd", [(-.52, .72, .72), (-.48, .76, .76), (-.24, .76, .76), (-.20, .73, .73)], g, e, seg=80, cap=False, solid=.05); n = 10
    for k in range(n): a = k * 2 * pi / n - pi / 2; w = pi / n * .98; f = finish(mesh("pt", [q(a - w, .75, -.22), q(a + w, .75, -.22), q(a + w * .42, .82, .14), q(a, .90, .62), q(a - w * .42, .82, .14)], [(0, 1, 2, 3, 4)], e), g, solid=.045, bevel=.012, smooth=False); ball("tp", .075, q(a, .905, .66), g, e); ball("gm", .075, q(a, .775, -.36), m(("rub", "sap", "eme")[k % 3], ("#d01030", "#1840d0", "#10a050")[k % 3], .05, coat=1), e, scale=(1, 1, 1.1), seg=24)
    ball("velv", .66, (0, 0, -.22), m("velvet", "#6a0f22", .9), e, scale=(1, 1, .75), seg=50); label("WILD", -.60, .44, y=-.95)
def v_key():
    g = gold(); e = grp((0, -.70, 0), (.02, 0, .12)); ring(.30, .075, g, 0, 0, -.62).parent = e; [ring(.13, .05, g, 0, .30 * sin(a), -.62 + .30 * cos(a) ).parent.__class__ if 0 else ring(.12, .045, g, 0, .37 * sin(a), -.62 + .37 * cos(a)).__setattr__("parent", e) for a in (pi / 2, pi, -pi / 2)]; rod("sh", (-.30, 0, 0), (.92, 0, 0), .070, g, e, seg=30, bevel=.02); [rod("cl", (x, 0, 0), (x + .06, 0, 0), .115, g, e, seg=30, bevel=.02) for x in (-.26, -.12, .50)]
    for x, h_ in ((.62, .34), (.76, .24), (.88, .36)): box("bt", (.10, .09, h_), (x, 0, -h_ / 2 - .03), g, e, r=.02)
    ball("rb", .215, (-.62, 0, 0), m("rub", "#b00824", .05, coat=1), e, scale=(1, .6, 1), seg=40); label("FREE", -.72, .44, y=-.45)
def v_safe():
    s = m("safeb", "#3a4650", .32, .7, bump=.08); box("bx", (1.84, .60, 1.70), (0, .2, .08), s, r=.08, bseg=4); box("dr", (1.50, .12, 1.36), (0, -.13, .08), m("safed", "#52626e", .30, .7), r=.05, bseg=4); [ball("rv", .035, (sx * .82, -.11, .08 + z * .7), steel()) for sx in (-1, 1) for z in (-1, -.5, 0, .5, 1)]; [rod("hg", (-.80, -.15, z - .13), (-.80, -.15, z + .13), .06, steel(), seg=20) for z in (.50, -.34)]
    q = disc([(.001, 0), (.32, 0), (.33, .06), (.28, .12), (.10, .14), (.001, .14)], silver(), y=-.18); q.location = (-.20, -.18, .22); [box("tk", (.05, .02, .014), (-.20 + .28 * cos(a), -.312 + .02, .22 + .28 * sin(a)), black(), r=.002, rot=(0, -a, 0)) for a in [i * pi / 10 for i in range(20)]]; e = grp((0, .4, 0), (.42, -.24, .22)); [rod("sp", (0, 0, 0), (.22 * cos(a), -.03, .22 * sin(a)), .032, gold(), e, seg=16) for a in [i * 2 * pi / 3 for i in range(3)]]; [ball("kn", .06, (.24 * cos(a), -.03, .24 * sin(a)), gold(), e) for a in [i * 2 * pi / 3 for i in range(3)]]; ball("hb", .08, (0, -.02, 0), gold(), e); [box("ft", (.26, .4, .12), (s_ * .66, .2, -.84), black(), r=.03) for s_ in (-1, 1)]; label("BONUS", -.52, .36, y=-.30)
ART = {"western": {3: w_hat, 4: w_shoe, 5: w_boot, 6: w_cactus, 0: w_wild, 1: w_star, 2: lambda: coin("$"), 12: w_wanted}, "river": {3: r_boat, 4: r_anchor, 5: r_horn, 6: r_fish, 0: r_buoy, 1: r_compass, 2: lambda: coin("$"), 12: r_wheel}, "dragon": {3: d_coin, 4: d_jade, 5: d_lantern, 6: d_koi, 0: d_wild, 1: d_burst, 2: d_pearl}, "vault": {3: v_gem, 4: v_bars, 5: v_fizz, 6: v_hat, 0: v_crown, 1: v_key, 2: lambda: coin("K"), 12: v_safe}}
for t in ART: ART[t].update({k: (lambda t=t, c=c: letter(t, c)) for k, c in ((7, "A"), (8, "K"), (9, "Q"), (10, "J"), (11, "10"))})
# ---- the light: a jeweller's window ----
q = bpy.data.cameras.new("c"); q.lens = 90; q.sensor_width = 36; cam = link(bpy.data.objects.new("c", q)); cam.location = (0, -5.75, .55); cam.rotation_euler = (Vector((0, 0, 0)) - cam.location).to_track_quat("-Z", "Y").to_euler(); sc.camera = cam; r = sc.render; r.resolution_x = r.resolution_y = PX; r.film_transparent = True; r.image_settings.color_mode = "RGBA"
bg = sc.world.node_tree.nodes["Background"]; bg.inputs[0].default_value = (.55, .60, .72, 1); bg.inputs[1].default_value = .55
KEEP = {cam}
for e_, sz, loc, col in ((420, 2.6, (-3.2, -4.2, 4.4), (1, .95, .86)), (150, 4, (4.6, -4, .4), (.82, .90, 1)), (300, 2.4, (3.0, 3.2, 3.4), (1, .92, .8)), (90, 3, (0, -5, -4), (1, .9, .8)), (260, 1.6, (-3.6, 2.5, 1), (.85, .92, 1))):
    l = bpy.data.lights.new("k", "AREA"); l.energy = e_; l.size = sz; l.color = col; o = link(bpy.data.objects.new("k", l)); o.location = loc; o.rotation_euler = (-Vector(loc)).to_track_quat("-Z", "Y").to_euler(); KEEP.add(o)
if __name__ == "__main__":
    from PIL import Image
    TMP = f"{OUT}/symbols"; os.makedirs(TMP, exist_ok=True); todo = [(t, k) for t in ART for k in sorted(ART[t]) if not ONLY or f"{t}-{k}" in ONLY or t in ONLY]; J = {}; N = 10; S = Image.new("RGBA", (N * PX, ((len(todo) + N - 1) // N) * PX))
    for i, (t, k) in enumerate(todo):
        p = f"{TMP}/{t}-{k}.png"
        if not (os.environ.get("RESUME") and os.path.exists(p)):
            try: ART[t][k](); render(p, SPP, view="Standard", look="None", expo=-.35)
            except Exception as ex: print("FAILED", t, k, repr(ex)); raise
            for o in [o for o in bpy.data.objects if o not in KEEP]: bpy.data.objects.remove(o)
        S.paste(Image.open(p).convert("RGBA"), ((i % N) * PX, i // N * PX)); J[f"{t}-{k}"] = i
    if ONLY: B_ = Image.new("RGBA", S.size, (240, 232, 214, 255)); B_.alpha_composite(S); B_.convert("RGB").save(f"{OUT}/symt.png")
    else: S.save(f"{OUT}/symbols.webp", quality=88, method=6); json.dump({"px": PX, "n": N, "at": J}, open(f"{OUT}/symbols.json", "w"), separators=(",", ":")); print(S.size, os.path.getsize(f"{OUT}/symbols.webp"))
