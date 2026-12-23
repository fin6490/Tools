"""Pod 17, which isn't a pod: four places, each one picture all the way round from where you stand.
  python room17.py TEXDIR OUTDIR place[,place] [width=4096] [samples=32]      -> r17_PLACE.webp (what's always lit) and r17_PLACE_p.webp (what flickers)
  python room17.py TEXDIR OUTDIR place again                                   develop the last render again (exposure, water)
  python room17.py TEXDIR OUTDIR place view PREFIX name,x,y,z[,lens] ...       a look round while building
Built from The Meridian's own bedsit and town (the-meridian/art), because that's whose memory it is. Holes in the picture
(the window, the screens) are where the game shows something live behind it. Coordinates are the game's: x, y up, z towards you."""
import sys, os, json, tempfile
HERE = os.path.dirname(os.path.abspath(__file__)); ARGS = sys.argv[1:]; MER = os.path.join(HERE, "../../the-meridian/art"); sys.path[:0] = [HERE, MER, os.path.join(HERE, "../../vale/art")]
TEXD, OUT, PLACES = ARGS[0], ARGS[1], ARGS[2].split(","); VIEW = len(ARGS) > 3 and ARGS[3] == "view"
f_ = os.path.join(tempfile.gettempdir(), "r17_none.json"); open(f_, "w").write("{}"); sys.argv = ["x", f_, OUT, "none"]
import iso as Z                                         # the town's kit
I = Z.I; mk = Z.mk
sys.argv = ["x", TEXD, OUT, "", ""]
import bedsit as S
from bedsit import *
import numpy as np
hexc = mk.hexc; surf = mk.surf; rr = random.Random(17); U = rr.uniform
PULSE_L, PULSE_M = [], []                               # what flickers: lamps, and things that glow
def pt(p, w, c, r=.04, pulse=False):
    l = bpy.data.lights.new("p", "POINT"); l.energy = w; l.color = c; l.shadow_soft_size = r; o = link(bpy.data.objects.new("p", l)); o.location = V(*p); pulse and PULSE_L.append(l); return o
def ar(p, t, size, w, c, sy=None, pulse=False): o = area(V(*p), V(*t), size, w, c, sy); o.visible_camera = o.visible_transmission = o.visible_glossy = False; pulse and PULSE_L.append(o.data); return o
def pg(n, c, k): m = mk.glow("P_" + n, c, k, k); m in PULSE_M or PULSE_M.append(m); return m
def hole(P4):
    m = bpy.data.materials.get("hole")
    if not m: m = bpy.data.materials.new("hole"); m.use_nodes = True; N = m.node_tree.nodes; h = N.new("ShaderNodeHoldout"); m.node_tree.links.new(h.outputs[0], [n for n in N if n.type == "OUTPUT_MATERIAL"][0].inputs[0])
    o = mesh("hole", [V(*p) for p in P4], [(0, 1, 2, 3)]); o.data.materials.append(m)
    for a in ("diffuse", "glossy", "shadow", "transmission"): setattr(o, "visible_" + a, False)
    return o
def rect(x, y, z, w, h, ry): c, s = cos(ry), sin(ry); return [(x + dx * c, y + dy, z - dx * s) for dx, dy in ((-w / 2, -h / 2), (w / 2, -h / 2), (w / 2, h / 2), (-w / 2, h / 2))]
def paint(name, w, h, draw, k=4, rough=.8, emit=0):
    """a printed thing: drawn w by h units, as a material"""
    m = bpy.data.materials.get("pic_" + name)
    if m: return m
    from PIL import Image, ImageDraw, ImageFont
    FD = os.path.join(HERE, "../play/fonts"); im = Image.new("RGB", (w * k, h * k)); d = ImageDraw.Draw(im); fonts = {}
    def T(s, x, y, size, col="#222", a="mm", bold=False):
        q = (size, bold)
        if q not in fonts:
            for p in ("/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf" if bold else "/usr/share/fonts/truetype/dejavu/DejaVuSerif.ttf", "/usr/share/fonts/truetype/liberation/LiberationSerif-Bold.ttf" if bold else "/usr/share/fonts/truetype/liberation/LiberationSerif-Regular.ttf"):
                if os.path.exists(p): fonts[q] = ImageFont.truetype(p, int(size * k)); break
            else: fonts[q] = ImageFont.load_default(size * k)
        d.text((x * k, y * k), s, fill=col, font=fonts[q], anchor=a)
    draw(d, T, k); p = os.path.join(tempfile.gettempdir(), f"r17_{name}.png"); im.save(p); m = Z.picmat("pic_" + name, p, emit=emit); m.node_tree.nodes["Principled BSDF"].inputs["Roughness"].default_value = rough; return m
def pic(m, x, y, z, w, h, ry, tilt=0, e=None):
    P4 = rect(0, 0, 0, w, h, 0); o = mesh("pic", [V(*p) for p in P4], [(0, 1, 2, 3)], e); l = o.data.uv_layers.new(name="u"); [setattr(l.data[i], "uv", u) for i, u in enumerate(((0, 0), (1, 0), (1, 1), (0, 1)))]; o.data.materials.append(m); o.location = V(x, y, z); o.rotation_euler = (0, tilt, ry); return o
def flatpic(m, x, y, z, w, h, a, e=None): o = pic(m, x, y, z, w, h, 0, 0, e); o.rotation_euler = (-pi / 2, 0, a); return o
def turned(f, x, z, ry, y=0):
    """whatever f makes at the origin, stood at (x, z) and turned"""
    was = set(bpy.data.objects); f(); e = empty("at", V(x, y, z)); new = [o for o in bpy.data.objects if o not in was and o != e]
    for o in new:
        if not o.parent: o.parent = e
    e.rotation_euler = (0, 0, ry); return e
def T3(s, size, p, ry, m, ext=.01, bev=0):
    """lettering with some depth to it"""
    was = set(bpy.data.objects); TX(s, size, (0, 0, 0), 0, m); old = [o for o in bpy.data.objects if o not in was][0]; ft = [f for f in bpy.data.fonts]; bpy.data.objects.remove(old)
    c = bpy.data.curves.new("t3", "FONT"); c.body = s; c.size = size; c.align_x = "CENTER"; c.align_y = "CENTER"; c.extrude = ext; c.bevel_depth = bev; c.bevel_resolution = 1
    if ft: c.font = ft[-1]
    c.materials.append(m); o = link(bpy.data.objects.new("t3", c)); o.location = V(*p); o.rotation_euler = (pi / 2, 0, ry); return o
prop = lambda kind, o, x, z, ry=0, y=0: turned(lambda: Z.make(kind, o), x, z, ry, y)
def fresh(): reset(); mk.GLOWS.clear(); PULSE_L.clear(); PULSE_M.clear(); Z.PRO.clear(); Z.ACC = None; I.kit(); bake.TEX[0] = TEXD; bpy.context.scene.world.node_tree.nodes["Background"].inputs[1].default_value = 0
def brass17(x, y, z, ry, s=.13): TX("17", s, (x, y, z), ry, M("brass"))
LETTER = lambda i: paint(f"let{i}", 110, 60, lambda d, T, k: (d.rectangle((0, 0, 999, 999), fill=("#e9e4d6", "#efe6c4", "#e4e2dc")[i % 3]), d.rectangle((0, 0, 110 * k, 9 * k), fill=("#b3221c", "#1f5a5a", "#b3221c")[i % 3]), T(("FINAL DEMAND", "THALASSA DEEP HABITATS", "VALE HOLDINGS LTD")[i % 3], 55, 5, 6, "#fff", bold=True), [d.rectangle((56 * k, (26 + j * 6) * k, (96 - j * 7) * k, (28 + j * 6) * k), fill="#55524a") for j in range(4)], d.rectangle((8 * k, 24 * k, 46 * k, 46 * k), outline="#8a8678", width=2)))
def slip(i): return paint(f"slip{i}", 40, 62, lambda d, T, k: (d.rectangle((0, 0, 999, 999), fill=("#eee7d2", "#e2dcc6", "#f3ecd0", "#d9e4d2")[i]), d.rectangle((0, 0, 40 * k, 8 * k), fill=("#b3221c", "#1d6a3a", "#1d4a8a", "#b3221c")[i]), T("LUCKYSTRIKE", 20, 4, 4.4, "#fff", bold=True), [d.line((4 * k, (15 + j * 6) * k, (36 - (j * 7 + i * 5) % 14) * k, (15 + j * 6) * k), fill="#5a5a80", width=3) for j in range(6)], T(("£5 WIN", "£20 E/W", "£100 WIN", "REF 17")[i], 20, 55, 6, "#23235a", bold=True)), k=3)

# ===================================================================== the bedsit, exactly as it is upstairs =====
EYE = dict(bedsit=(3.0, 1.6, 2.4), landing=(0, 1.6, .6), shop=(0, 1.6, .35), street=(0, 1.7, 3.5))
def someone(x, z, ry, y=0, copy_=True):
    """the one in the mirror: seen only by the glass"""
    was = set(bpy.data.objects); suit = pm("suit", (.40, .17, .035), .8, bump=.3, bscale=150, grime=.4); skin = pm("cskin", (.50, .34, .26), .45, sss=.15, bump=.05); hair = pm("chair", (.055, .035, .022), .6, bump=1, bscale=70)
    figure("bd", dict(pel=((0, 0, .95), (.165, .12), None), bel=((0, 0, 1.10), (.150, .11), "pel"), che=((0, -.01, 1.32), (.185, .125), "bel"), nk=((0, .0, 1.47), (.085, .08), "che"), **{f"sh{s}": ((s * .195, 0, 1.40), .075, "che") for s in (-1, 1)}, **{f"el{s}": ((s * .255, .02, 1.13), .056, f"sh{s}") for s in (-1, 1)}, **{f"wr{s}": ((s * .265, -.03, .90), .042, f"el{s}") for s in (-1, 1)}), suit, None, vox=.010)
    [figure("hn", dict(a=((s * .266, -.035, .88), .030, None), b=((s * .264, -.05, .79), .034, "a")), skin, None, vox=.006) for s in (-1, 1)]; tube("col", [(-.075, .02, 1.495), (-.05, -.075, 1.475), (0, -.11, 1.435), (.05, -.075, 1.475), (.075, .02, 1.495)], .014, suit); rod("zip", (0, -.137, 1.41), (0, -.128, 1.05), .004, M("chrome"))
    g = empty("hd", (0, -.01, 1.60)); sk = lambda n, p, r, m, s=(1, 1, 1): ball(n, r, p, m, g, s, 24)
    figure("fc", dict(nk=((0, .02, -.12), (.050, .050), None), jw=((0, -.030, -.066), (.050, .056), "nk"), ck=((0, -.022, -.01), (.072, .080), "jw"), br=((0, -.006, .05), (.076, .090), "ck"), tp=((0, .006, .092), (.050, .062), "br")), skin, g, vox=.005); figure("ns", dict(a=((0, -.092, .022), .009, None), b=((0, -.108, -.012), .013, "a"), c=((0, -.098, -.022), .012, "b")), skin, g, vox=.004)
    for s in (-1, 1): sk("e", (s * .031, -.083, .020), .0145, pm("eyeW", (.75, .74, .70), .08, coat=1), (1, .8, .72)); sk("i", (s * .031, -.0945, .020), .0062, pm("iris", (.03, .05, .05), .05, coat=1), (1, .4, 1)); tube("lid", [(s * .031 - .016, -.090, .021), (s * .031, -.099, .032), (s * .031 + .016, -.088, .021)], .0032, skin, g); tube("bw", [(s * .013, -.098, .043), (s * .032, -.100, .050), (s * .052, -.086, .043)], .0036, hair, g); sk("er", (s * .076, .004, .010), .017, skin, (.45, .8, 1.25))
    tube("mo", [(-.021, -.092, -.053), (0, -.099, -.051), (.021, -.092, -.053)], .0042, pm("lip", (.34, .13, .11), .4), g); sk("hr", (0, .012, .052), .0885, hair, (.96, 1.08, .92)); sk("hr", (0, .045, .0), .078, hair, (.98, .85, 1.0)); [tube("hs", [(x_, -.045, .128 - abs(x_) * .5), (x_ * 1.25 + .01, -.094, .094 - abs(x_) * .3), (x_ * 1.3 + .016, -.100, .068 - abs(x_) * .2)], .011, hair, g) for x_ in (-.055, -.034, -.013, .010, .032, .052)]
    e = empty("me", V(x, y, z)); new = [o for o in bpy.data.objects if o not in was and o != e]
    for o in new:
        if not o.parent: o.parent = e
        for a in ("camera", "diffuse", "shadow"): setattr(o, "visible_" + a, False)
    e.rotation_euler = (0, 0, ry)
def bedsit_():
    keep = [f for f in S.ALL if f not in (S.lights_, S.bath)]; [f() for f in keep]; RD0 = S.RD_
    for o in list(bpy.data.objects):                    # the blind's half up, so you can see what's out there
        if o.name.startswith("slat"):
            i = int(o.name[4:].split(".")[0])
            if i < 13:
                for c in list(o.children): bpy.data.objects.remove(c)
                bpy.data.objects.remove(o)
    hole(rect(-.075, 1.55, 3.3, 1.16, 1.06, pi / 2)); hole(rect(1.10, .91, RD0 - .2065, .868, .478, pi))
    l = [o for o in bpy.data.objects if o.name.startswith("lid")][0]; h = hole([(-.166, .015, .0006), (.166, .015, .0006), (.166, .229, .0006), (-.166, .229, .0006)]); h.parent = l
    # the bathroom door, shut
    d = pm("leafb", (.56, .53, .43), .35, coat=.3, grime=.9); B((.04, 2.04, S.DZ1 - S.DZ0), (S.RW + .03, 1.02, S.DZC), d); g = GL()
    for z in (S.DZ0 + .02, S.DZ1 - .02): B((.03, 2.11, .08), (S.RW - .009, 1.055, z), g, None, .007)
    B((.03, .08, S.DZ1 - S.DZ0 + .1), (S.RW - .009, 2.075, S.DZC), g, None, .007)
    for y, hh in ((.55, .78), (1.47, .72)): [B(s_, (S.RW + .006, y + dy, S.DZC + dz), d, None, .004) for s_, dy, dz in (((.014, .022, .60), hh / 2, 0), ((.014, .022, .60), -hh / 2, 0), ((.014, hh, .022), 0, .30), ((.014, hh, .022), 0, -.30))]
    B((.010, .15, .036), (S.RW + .008, 1.0, S.DZ0 + .12), M("chrome")); TB([(S.RW + .006, 1.03, S.DZ0 + .12), (S.RW - .03, 1.03, S.DZ0 + .12), (S.RW - .034, 1.026, S.DZ0 + .23)], .008, M("chrome"))
    B((1.3, 2.4, .05), (5.05, 1.15, RD0 + .12), M("black"), None, 0)
    # the mirror, on the wall by the door, with him in it
    mx, my, mz = 3.0, 1.52, RD0; w, hh = .56, .82; fr = M("brass"); B((w, hh, .010), (mx, my, mz - .012), mat("mirr17", (.78, .82, .80), .035, 1)); [B(s_, (mx + dx, my + dy, mz - .018), fr, None, .010) for s_, dx, dy in (((w + .08, .045, .034), 0, hh / 2 + .015), ((w + .08, .045, .034), 0, -hh / 2 - .015), ((.045, hh + .07, .034), w / 2 + .015, 0), ((.045, hh + .07, .034), -w / 2 - .015, 0))]
    TB([(mx - .2, my + hh / 2, mz - .02), (mx, my + hh / 2 + .16, mz - .012), (mx + .2, my + hh / 2, mz - .02)], .0025, M("steel")); RD((mx, my + hh / 2 + .16, mz), (mx, my + hh / 2 + .16, mz - .03), .006, M("brass")); someone(3.0, 2.4, 0)
    # the calendar
    def cal(d, T, k):
        d.rectangle((0, 0, 999, 999), fill="#efe9da"); d.rectangle((0, 0, 210 * k, 118 * k), fill="#33606e"); d.polygon([(0, 118 * k), (0, 92 * k), (210 * k, 84 * k), (210 * k, 118 * k)], fill="#c9b27c"); d.rectangle((60 * k, 60 * k, 200 * k, 66 * k), fill="#4a3626"); [d.rectangle((x * k, 64 * k, (x + 3) * k, 96 * k), fill="#4a3626") for x in range(66, 200, 16)]; T("MARCH", 105, 130, 15, "#8a1c16", bold=True)
        for i in range(31):
            x, y = 21 + (i % 7) * 28, 152 + (i // 7) * 26; T(str(i + 1), x, y, 11, "#333")
            if i == 16: d.ellipse(((x - 13) * k, (y - 12) * k, (x + 14) * k, (y + 12) * k), outline="#c0221c", width=2 * k); d.ellipse(((x - 12) * k, (y - 13) * k, (x + 12) * k, (y + 13) * k), outline="#c0221c", width=k)
        T("Thalassa 9am. Bring passport. DON'T BE LATE", 105, 284, 7.6, "#22307a")
    pic(paint("cal", 210, 296, cal, 3), 3.60, 1.53, .012, .33, .465, 0, .02); RD((3.60, 1.755, 0), (3.60, 1.755, .022), .004, M("steel"))
    # the post on the mat
    for i, (x, z, a) in enumerate(((4.86, 3.98, .3), (5.12, 4.10, -.35), (4.98, 3.80, 1.2), (5.28, 3.92, .1), (5.05, 4.22, -.1), (4.74, 4.16, .8), (5.20, 3.72, 2.0))): o = B((.225, .0022, .115), (x, .016 + i * .0035, z), M("paper"), None, 0, (0, a, 0)); flatpic(LETTER(i), x, .0178 + i * .0035, z, .222, .112, a)
    # a hasp and a padlock with four wheels, on this side of the door
    st = M("steel"); br = M("brass"); x, y, z = 4.70, 1.21, RD0 - .085; B((.05, .075, .012), (x - .06, y + .075, RD0 - .062), st, None, .003); B((.13, .035, .008), (x + .02, y + .075, RD0 - .066), st, None, .003); TB([(x - .026, y + .02, z), (x - .026, y + .072, z), (x - .018, y + .095, z), (x, y + .104, z), (x + .018, y + .095, z), (x + .026, y + .072, z), (x + .026, y + .02, z)], .0062, M("chrome")); B((.088, .078, .034), (x, y - .018, z), br, None, .008)
    for i in range(4): RD((x - .034 + i * .0225 - .0085, y - .018, z - .012), (x - .034 + i * .0225 + .0085, y - .018, z - .012), .0165, pm("whl", (.05, .05, .055), .35, metal=.6), seg=30); TX("4070"[i], .016, (x - .034 + i * .0225, y - .018, z - .0295), pi, M("cream"))
    # the list and the postcard on the fridge
    fx = S.RW - .575 - .002 - .0555
    def lst(d, T, k): d.rectangle((0, 0, 999, 999), fill="#f1ecd8"); [d.line((0, (22 + j * 15) * k, 200 * k, (22 + j * 15) * k), fill="#b9c4d8", width=2) for j in range(9)]; [T(s_, 12, 18 + j * 15, 12.5, "#262a78", "lm") for j, s_ in enumerate(("THE LIST", "1. Pay them back.", "2. Ring the number.", "3. The lock:", "    who you are"))]
    def pier(d, T, k): [d.rectangle((0, y * k, 150 * k, (y + 2) * k), fill=tuple(int(a + (b - a) * y / 60) for a, b in zip((104, 168, 196), (232, 206, 160)))) for y in range(0, 62, 2)]; d.rectangle((0, 60 * k, 150 * k, 100 * k), fill="#3a7a86"); d.rectangle((20 * k, 52 * k, 150 * k, 56 * k), fill="#5a4636"); [d.rectangle((x * k, 55 * k, (x + 2) * k, 78 * k), fill="#5a4636") for x in range(24, 150, 9)]; d.rectangle((108 * k, 38 * k, 138 * k, 52 * k), fill="#e8dfc8"); d.polygon([(104 * k, 38 * k), (123 * k, 25 * k), (142 * k, 38 * k)], fill="#a8322a"); T("WISH YOU WERE HERE", 74, 88, 9.5, "#fff", bold=True)
    pic(paint("list", 160, 100, lst), fx, 1.02, 2.06, .30, .1875, -pi / 2, .04); pic(paint("pier", 150, 100, pier), fx, 1.34, 1.96, .165, .11, -pi / 2, -.10); [RD((fx, yy, zz), (fx - .012, yy, zz), .013, pm(n_, c_, .3, coat=.8), seg=20) for yy, zz, n_, c_ in ((1.10, 2.08, "mg1", (.6, .03, .02)), (1.385, 1.97, "mg2", (.03, .2, .5)))]
    # the little plate on the window frame, and a tin by the bed with the lid off
    B((.012, .045, .30), (.062, .985, 3.3), M("brass"), None, .002); TX("RECONSTRUCTED FROM OCCUPANT MEMORY · UNIT 7", .0098, (.0695, .983, 3.3), pi / 2, M("black")); w_ = WD(); B((.36, .03, .34), (1.26, .50, .62), w_, None, .008); [RD((1.26 + sx * .14, 0, .62 + sz * .13), (1.26 + sx * .13, .49, .62 + sz * .12), .016, w_) for sx in (-1, 1) for sz in (-1, 1)]
    LT([(.048, 0), (.050, .004), (.050, .10), (.052, .104), (.047, .104), (.046, .06), (.001, .055)], (1.22, .515, .60), M("steel"), None, 40); loft("lb", [(.012, .0508, .0508), (.092, .0508, .0508)], paint("prot", 200, 50, lambda d, T, k: (d.rectangle((0, 0, 999, 999), fill="#d9d0b4"), d.rectangle((0, 0, 999, 12 * k), fill="#8a1c16"), [T("PROTEIN", x, 28, 12, "#222", bold=True) or T("RECLAIMED", x, 41, 7, "#8a1c16") for x in (33, 100, 166)])), None, seg=40, cap=False, loc=V(1.22, .515, .60)); RD((1.36, .516, .70), (1.36, .520, .70), .050, M("steel"), seg=36)
    # lamps: the bulb; what comes in off the sea; the telly
    pt((3, 2.02, 2.2), 74, (1, .74, .44), .05); ar((2.70, .90, .262), (2.70, 1.0, 1.4), .32, 1.6, (.35, 1, .55), .20); ar((-.25, 1.75, 3.3), (1.6, .7, 3.1), 1.0, 34, (.10, .55, .70), .95); ar((1.10, .91, RD0 - .23), (1.10, 1.0, 1.5), .82, 34, (.62, .78, 1), .46, True); pt((3.9, 2.2, 1.2), 5, (1, .72, .46), .3); shell_object(2048)

# ===================================================================== the landing =====
def landing_():
    pl = surf("boards", "plank", "#4a3524", "#241810", .55, scale=1.1, bump=.5, wear=.6); da = pm("dado", (.075, .115, .085), .4, coat=.3, grime=1, bump=.1); g = GL(); H = 2.6; X = 1.0
    for x, ry in ((-X, pi / 2), (X, -pi / 2)): F((x, .95, -.9), 5.9, H - .95 + .0, ry, "damp", "bed", 1.9); F((x, -2.2, -1.9), 3.9, 3.2, ry, "damp", "bed", 1.9)
    F((0, .95, 2), 2, H - .95, pi, "damp", "bed", 1.9); F((0, -2.2, -3.8), 2, 5, 0, "damp", "bed", 1.9); quad((-X, -2, H), (2, 0, 0), (0, 3.6, 0), "artex", "bed", 2.4, .7); quad((-X, 1.6, H), (2, 0, 0), (0, 2.2, -1.1), "artex", "bed", 2.4, .7)
    B((2.2, 2.8, .03), (0, 1.2, 2.04), M("black"), None, 0)
    # panelling to waist height, following the stairs down
    for s in (-1, 1):
        B((.02, .95, 3.2), (s * (X + .004), .475, .42), da, None, 0); B((.46, .95, .03), (s * .77, .475, 1.995), da, None, 0); B((.30, .62, .012), (s * .74, .47, 1.976), da, None, .008); B((.42, .05, .05), (s * .76, .945, 1.98), g, None, .012)
        for i in range(8): z = 1.75 - i * .37; B((.018, .92, .345), (s * (X - .009), .46, z), da, None, .004); B((.012, .62, .20), (s * (X - .020), .47, z), da, None, .010)
        for i in range(6): z = -1.22 - i * .37; dy = -(i + .6) * .235; B((.018, .92, .345), (s * (X - .009), .46 + dy, z), da, None, .004); B((.012, .62, .20), (s * (X - .020), .47 + dy, z), da, None, .010)
        B((.05, .05, 3.05), (s * (X - .02), .945, .47), g, None, .012); TB([(s * (X - .02), .945, -1.05), (s * (X - .02), -.52, -3.35)], .026, g); TB([(s * (X - .075), 1.02, -.85), (s * (X - .075), 1.0, -1.05), (s * (X - .075), -.40, -3.25)], .024, WD(), res=4); [TB([(s * (X - .01), .97 - t * 1.4, -1.08 - t * 2.2), (s * (X - .07), .985 - t * 1.4, -1.08 - t * 2.2)], .010, M("brass")) for t in (.05, .5, .95)]
    [B((.182, .03, 3.2), (-.91 + i * .182, -.015, .42), pl, None, .004) for i in range(11)]; B((2, .14, 3.2), (0, -.11, .42), M("dark"), None, 0)
    for i in range(13):                                 # the stairs, and what's left of the runner
        y, z = -.2 * (i + 1), -1.18 - .30 * i; B((1.96, .034, .335), (0, y, z - .135), pl, None, .010); B((1.96, .19, .02), (0, y + .10, z + .015), pm("riser", (.50, .47, .38), .45, coat=.2, grime=1), None, .002); ru = pm("runner", (.16, .035, .030), .98, bump=.7, bscale=200, grime=.9); B((.72, .008, .34), (0, y + .021, z - .135), ru, None, .002); B((.72, .19, .008), (0, y + .115, z + .028), ru, None, .002); RD((-.42, y + .032, z + .02), (.42, y + .032, z + .02), .006, M("brass"))
    B((1.96, .035, .10), (0, -.012, -1.17), WD(), None, .010); B((.76, .008, 3.0), (0, .005, .40), pm("runner", (.16, .035, .030), .98, bump=.7, bscale=200, grime=.9), None, .002)
    # the water: still, and lit from somewhere underneath
    wm = Z.water(); wm.node_tree.nodes["Principled BSDF"].inputs["Transmission Weight"].default_value = .55; wm.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (.03, .16, .17, 1); o = mesh("w", [V(-X, -.70, -1.0), V(X, -.70, -1.0), V(X, -.70, -3.8), V(-X, -.70, -3.8)], [(0, 1, 2, 3)]); o.data.materials.append(wm)
    for i, (x, z, a) in enumerate(((-.5, -2.45, .4), (.35, -2.7, 1.9), (.1, -3.1, .9), (-.2, -2.2, 2.6), (.62, -2.35, .2))): flatpic(slip(i % 4), x, -.694, z, .085, .13, a)
    TB([(s, -.695, -3.79) for s in (-1, -.5, 0, .5, 1)], .012, pm("scum", (.10, .14, .09), .7, bump=1), None)
    # 17, from this side
    turned(lambda: S.front_door(), 5.05, S.RD_ + 2.0 - S.RD_ + .0, 0) if 0 else None
    d = pm("fdoor2", (.16, .045, .030), .28, coat=.6, grime=.9); [B((.075, 2.12, .08), (s * .475, 1.06, 1.975), g, None, .008) for s in (-1, 1)]; B((1.03, .08, .08), (0, 2.09, 1.975), g, None, .008); B((.88, 2.03, .05), (0, 1.02, 1.985), d, None, .004)
    for x in (-.2, .2):
        for y, h in ((.58, .74), (1.50, .72)): [B(s_, (x + dx, y + dy, 1.957), d, None, .006) for s_, dx, dy in (((.33, .024, .018), 0, h / 2), ((.33, .024, .018), 0, -h / 2), ((.024, h, .018), -.155, 0), ((.024, h, .018), .155, 0))]; B((.24, h - .12, .012), (x, y, 1.960), d, None, .010)
    T3("17", .17, (0, 1.72, 1.942), pi, M("brass"), ext=.006); B((.26, .055, .014), (0, 1.02, 1.955), M("brass"), None, .005); B((.20, .030, .010), (0, 1.02, 1.946), M("brass"), None, .004); O(.034, (.37, 1.0, 1.90), M("brass")); RD((.37, 1.0, 1.96), (.37, 1.0, 1.91), .012, M("brass")); RD((.37, 1.22, 1.96), (.37, 1.22, 1.948), .022, M("brass"), seg=24); RD((0, 1.55, 1.96), (0, 1.55, 1.945), .012, M("chrome")); B((.66, .012, .40), (0, .012, 1.70), pm("coir", (.16, .09, .035), .98, bump=1, bscale=170), None, .005)
    # the dive store: a steel cupboard, shut
    x0 = -X + .18; cb = pm("dive", (.36, .38, .34), .45, coat=.3, grime=1); B((.34, 1.84, 1.06), (x0, .98, .30), cb, None, .012); B((.36, .06, 1.08), (x0, .03, .30), M("dark")); fx = x0 + .172
    for s in (-1, 1): B((.014, 1.74, .505), (fx, .985, .30 + s * .258), cb, None, .008); [B((.006, .010, .30), (fx + .009, y, .30 + s * .258), M("black"), None, .002) for y in [.28 + i * .035 for i in range(5)]]; [RD((fx + .004, y, .30 + s * .505), (fx + .004, y + .09, .30 + s * .505), .010, M("steel")) for y in (.3, 1.5)]
    pic(paint("dive", 200, 60, lambda d, T, k: (d.rectangle((0, 0, 999, 999), fill="#9c1f18"), T("DIVE STORE", 100, 32, 27, "#efe6cf", bold=True))), fx + .009, 1.62, .30, .92, .276, pi / 2); TX("THALASSA", .085, (fx + .0085, 1.36, .30), pi / 2, pm("stn", (.05, .06, .055), .7)); TX("UNIT 7", .055, (fx + .0085, 1.27, .30), pi / 2, pm("stn", (.05, .06, .055), .7)); B((.03, .16, .028), (fx + .018, 1.0, .345), M("chrome"), None, .006); B((.02, .05, .05), (fx + .012, .88, .345), M("brass"), None, .004)
    hz = [M("hazard"), M("black")]; [B((.004, .05, .062), (fx + .0085, .17, -.19 + i * .0655), hz[i % 2], None, 0) for i in range(16)]
    # the payphone
    bl = pm("ph", (.035, .10, .30), .3, coat=.6, grime=.8); st = M("steel"); px, pz = X, -.35; B((.02, .92, .62), (px - .012, 1.42, pz), pm("phb", (.42, .44, .42), .5, grime=1), None, .010); [SL([(-.31, -.42), (-.31, .44), (-.05, .44), (.0, .30), (-.10, -.42)], .016, (px - .0 + 0, 1.42, pz + s * .31), 0, bl, None) for s in (-1, 1)]; B((.27, .018, .63), (px - .15, 1.865, pz), bl, None, .006); TX("TELEPHONE", .072, (px - .291, 1.835, pz), -pi / 2, M("cream")) if 0 else None
    B((.13, .50, .34), (px - .085, 1.40, pz + .06), bl, None, .018); B((.012, .42, .28), (px - .152, 1.40, pz + .06), st, None, .008); B((.008, .055, .16), (px - .160, 1.545, pz + .06), M("black"), None, .003); [B((.012, .030, .036), (px - .162, 1.44 - (i // 3) * .042, pz + .012 + (i % 3) * .048), M("chrome"), None, .005) for i in range(12)]; [TX("123456789*0#"[i], .018, (px - .1685, 1.44 - (i // 3) * .042, pz + .012 + (2 - i % 3) * 0 + (i % 3) * .048), -pi / 2, M("black")) for i in range(12)]; B((.006, .045, .008), (px - .160, 1.45, pz + .168), M("black"), None, 0); B((.03, .05, .09), (px - .160, 1.215, pz + .06), M("black"), None, .006)
    hs = M("black"); tube("hs", [V(px - .165, 1.60, pz - .165), V(px - .20, 1.55, pz - .165), V(px - .205, 1.45, pz - .165), V(px - .20, 1.35, pz - .165), V(px - .165, 1.30, pz - .165)], .019, hs); [LT([(.018, 0), (.033, .012), (.034, .03), (.026, .036)], (px - .15, y, pz - .165), hs) for y in (1.585, 1.28)]; hose("cord", [V(px - .16, 1.28, pz - .165), V(px - .19, 1.02, pz - .14), V(px - .17, .90, pz - .02), V(px - .14, 1.0, pz + .08), V(px - .11, 1.16, pz + .08)], .0075, st) if "hose" in globals() else None
    pic(paint("leaf", 90, 130, lambda d, T, k: (d.rectangle((0, 0, 999, 999), fill="#e8e0c8"), d.rectangle((0, 0, 999, 34 * k), fill="#1f5a5a"), T("WORRIED", 45, 11, 12, "#fff", bold=True), T("ABOUT DEBT?", 45, 25, 9, "#fff", bold=True), [T(s_, 45, 52 + j * 14, 8, "#333") for j, s_ in enumerate(("You are not alone.", "Somebody is listening.", "Ring us. Any hour."))], T("0800 17 17 17", 45, 110, 11, "#8a1c16", bold=True))), px - .024, 1.42, pz - .52 + 1.15, .16, .23, -pi / 2, .05); [TX(t, s_, (px - .0245, y, pz + z), -pi / 2, M("cream")) for t, s_, y, z in (("0800 171717", .034, 1.12, -.10), ("dont", .03, 1.76, .20))]
    # a bulb in a cage, a meter, somebody's boots, pipes that sweat
    pi_ = pm("pipe", (.16, .10, .06), .55, metal=.5, grime=1); [TB([(-X + .05 + k * .055, 2.52 - k * .02, 1.98), (-X + .05 + k * .055, 2.52 - k * .02, -1.6), (-X + .05 + k * .055, 1.42, -3.79)], .020, pi_) for k in range(2)]; [TR(.026, .006, (-X + .05, 2.52, z), M("iron"), axis="z") for z in (1.4, .3, -.8)]
    LT([(.07, 0), (.075, .015), (.03, .03)][::-1], (0, H - .03, .35), M("iron")); LT([(.004, -.10), (.028, -.09), (.036, -.06), (.028, -.03), (.016, 0)], (0, H - .035, .35), mk.glow("bulb17", "#cfe8c0", 34, 34)); [TB([(.05 * cos(a), H - .02, .35 + .05 * sin(a)), (.055 * cos(a), H - .09, .35 + .055 * sin(a)), (0, H - .155, .35)], .0028, M("iron")) for a in [i * pi / 3 for i in range(6)]]
    B((.16, .30, .26), (X - .08, 1.70, .85), pm("meter", (.06, .06, .058), .5, grime=.8), None, .010); RD((X - .16, 1.76, .85), (X - .172, 1.76, .85), .07, M("cream"), seg=36); RD((X - .172, 1.76, .85), (X - .176, 1.80, .87), .003, M("red") if 0 else M("black"))
    bt = pm("wel", (.035, .075, .045), .25, coat=.5, grime=1)
    for dx, a in ((0, .1), (.13, -.25)): turned(lambda: (loft("w", [(.0, .055, .13, 0, -.04), (.06, .052, .12, 0, -.035), (.10, .050, .085, 0, 0), (.16, .050, .058, 0, .02), (.34, .062, .066, 0, .02), (.35, .066, .070, 0, .02), (.345, .056, .060, 0, .02), (.2, .044, .05, 0, .02)], bt, None, seg=28)), .74, 1.30 + dx, a - pi / 2)
    pt((0, H - .20, .35), 44, (.86, 1, .74), .04); pt((0, 1.9, 1.2), 5, (.8, 1, .8), .3); pt((0, 1.75, -1.7), 16, (.70, 1, .80), .25); ar((0, -1.75, -3.0), (0, .4, -2.4), 1.4, 60, (.05, .85, .70), 1.2, True); ar((0, -1.2, -3.7), (0, -1.0, 0), 1.2, 30, (.05, .8, .75), .8, True); shell_object(2048)

# ===================================================================== downstairs, under water =====
def weed(x, y, z, h, n=5, r=.0):
    m = [pm(f"wd{i}", c, .5, coat=.3, sss=.1) for i, c in enumerate(((.025, .07, .022), (.045, .075, .02), (.06, .05, .015)))]
    for i in range(n):
        a, x0, z0, hh, ph = U(0, 6), x + U(-.12, .12), z + U(-.12, .12), h * U(.55, 1), U(0, 6); k = 14; Vt = []
        for j in range(k + 1): t = j / k; w = .030 * (1 - t) ** .5 * (1 + .25 * sin(j * 2.2)); cx = x0 + .11 * hh * sin(t * 4 + ph) * t; cz = z0 + .09 * hh * cos(t * 3.4 + ph) * t; Vt += [V(cx - w * cos(a + t), y + hh * t, cz - w * sin(a + t)), V(cx + w * cos(a + t), y + hh * t, cz + w * sin(a + t))]
        finish(mesh("wd", Vt, [(2 * j, 2 * j + 1, 2 * j + 3, 2 * j + 2) for j in range(k)]), m[i % 3], solid=.003)
def bookie(x, z):
    """he's betting slips all the way through"""
    e = empty("bk", V(x, 0, z)); core = pm("bcore", (.10, .09, .06), .9); fg = figure("bc", dict(pel=((0, 0, .95), (.20, .15), None), che=((0, .02, 1.34), (.235, .165), "pel"), nk=((0, -.01, 1.56), (.09, .09), "che"), hd=((0, -.03, 1.74), (.105, .12), "nk"), **{f"sh{s}": ((s * .235, .02, 1.45), .095, "che") for s in (-1, 1)}, **{f"el{s}": ((s * .36, -.06, 1.20), .070, f"sh{s}") for s in (-1, 1)}, **{f"wr{s}": ((s * .27, -.36, 1.135), .052, f"el{s}") for s in (-1, 1)}, **{f"hn{s}": ((s * .20, -.46, 1.135), (.052, .030), f"wr{s}") for s in (-1, 1)}), core, e, vox=.012)
    bpy.context.view_layer.update(); me = bpy.data.meshes.new_from_object(fg.evaluated_get(bpy.context.evaluated_depsgraph_get())); vs = [(v.co.copy(), v.normal.copy()) for v in me.vertices if v.co.z > .98]; rq = random.Random(4111)
    for i in range(1500):
        p, n = rq.choice(vs); big = p.z < 1.62; w = (.075 if big else .046) * rq.uniform(.8, 1.15); q = n.to_track_quat("Z", "Y").to_matrix().to_4x4(); o = mesh("sl", [(-w / 2, -w * .75, 0), (w / 2, -w * .75, 0), (w / 2, w * .75, w * .16), (-w / 2, w * .75, w * .16)], [(0, 1, 2, 3)], e); l = o.data.uv_layers.new(name="u"); [setattr(l.data[j], "uv", u) for j, u in enumerate(((0, 0), (1, 0), (1, 1), (0, 1)))]; o.data.materials.append(slip(rq.randrange(4)))
        import mathutils; o.matrix_local = mathutils.Matrix.Translation(p + n * rq.uniform(.002, .014)) @ q @ mathutils.Matrix.Rotation(rq.uniform(-.7, .7) + (pi / 2 if rq.random() < .15 else 0), 4, "Z") @ mathutils.Matrix.Rotation(rq.uniform(-.35, .15), 4, "X")
    ey = pg("eyes", "#eaf6a0", 9)
    for s in (-1, 1): ball("ey", .0155, (s * .043, -.155, 1.752), ey, e, (1, .5, .85)); ball("so", .026, (s * .043, -.138, 1.752), M("black"), e, (1.1, .5, .9))
    box("mo", (.075, .012, .010), (0, -.150, 1.675), M("black"), e, .003); vm = mat("visor", (.02, .30, .08), .08, trans=.5, alpha=.7, coat=1); n = 26
    finish(mesh("vz", [(r * cos(a) * 1.0, -.03 + r * sin(a), 1.80 - (r - .12) * .35) for r in (.118, .215) for a in [pi + pi * i / n for i in range(n + 1)]], [(i, i + 1, n + 2 + i, n + 1 + i) for i in range(n)], e), vm, solid=.004); loft("vb", [(1.782, .122, .134, 0, -.03), (1.815, .120, .132, 0, -.03)], pm("vband", (.02, .10, .04), .6), e, seg=40, cap=False, solid=.004)
    tube("ch", [(-.10, -.05, 1.57), (-.06, -.17, 1.45), (0, -.205, 1.36), (.06, -.17, 1.45), (.10, -.05, 1.57)], .0035, M("brass"), e); torus_ = [(.022 * cos(a), -.215, 1.325 + .022 * sin(a)) for a in [i * 2 * pi / 16 for i in range(16)]]; tube("ky", torus_, .005, M("brass"), e, cyclic=True); rod("ks", (0, -.215, 1.303), (0, -.215, 1.225), .005, M("brass"), e); [box("kb", (.022, .006, .010), (.012, -.215, zz), M("brass"), e, .001) for zz in (1.235, 1.252)]
def shop_():
    W_, D_, H = 3, 3, 2.9; fl = surf("lino17", "tiles", "#3a4a40", "#1c2822", .5, scale=1.25, bump=.3, wear=.7); wl = surf("wall17", "plain", "#27604a", "#123026", .7, bump=.6, wear=.8); wn = surf("wain", "plank", "#4a3322", "#20150d", .55, scale=1.0, bump=.5, wear=.6); tr = WD(); g = GL()
    B((6, .04, 6), (0, -.02, 0), fl, None, 0); B((6.3, 3, .06), (0, 1.5, -3.03), wl, None, 0); B((.06, 3, 6.3), (3.03, 1.5, 0), wl, None, 0)
    for s, p in (((2.4, 3, .06), (-1.8, 1.5, 3.03)), ((2.4, 3, .06), (1.8, 1.5, 3.03)), ((1.2, .75, .06), (0, 2.575, 3.03)), ((.06, 3, 2.0), (-3.03, 1.5, -2.0)), ((.06, 3, 2.8), (-3.03, 1.5, 1.6)), ((.06, .65, 1.25), (-3.03, 2.62, -.4))): B(s, p, wl, None, 0)
    for s, p in (((6, .95, .03), (0, .475, -2.985)), ((.03, .95, 6), (2.985, .475, 0)), ((2.4, .95, .03), (-1.8, .475, 2.985)), ((2.4, .95, .03), (1.8, .475, 2.985)), ((.03, .95, 2.0), (-2.985, .475, -2.0)), ((.03, .95, 2.8), (-2.985, .475, 1.6))): B(s, p, wn, None, 0)
    for s, p in (((6, .05, .05), (0, .97, -2.975)), ((.05, .05, 6), (2.975, .97, 0)), ((2.4, .05, .05), (-1.8, .97, 2.975)), ((2.4, .05, .05), (1.8, .97, 2.975)), ((.05, .05, 2.0), (-2.975, .97, -2.0)), ((.05, .05, 2.8), (-2.975, .97, 1.6))): B(s, p, tr, None, .010)
    # a hung ceiling, some of it hanging
    B((6.2, .04, 6.2), (0, 3.25, 0), M("black"), None, 0); ct = surf("ctile", "plain", "#7a8478", "#3c463e", .9, bump=1.2, wear=.8); gone = {(1, 2), (4, 1), (3, 6), (7, 4), (8, 8), (2, 7), (6, 2)}
    for i in range(10):
        for j in range(10):
            if (i, j) in gone: continue
            t = (U(-.010, .010), 0, U(-.010, .010)) if (i, j) != (5, 5) else (.5, 0, .12); B((.585, .018, .585), (-2.7 + i * .6, H - (.0 if (i, j) != (5, 5) else .10), -2.7 + j * .6), ct, None, .003, t)
    [B((6, .02, .022), (0, H - .008, -3 + i * .6), M("steel"), None, .002) for i in range(11)]; [B((.022, .02, 6), (-3 + i * .6, H - .008, 0), M("steel"), None, .002) for i in range(11)]; [TB([(x, 3.2, z), (x + .04, 2.75, z + .03), (x + U(-.1, .1), 2.35, z + .05), (x + U(-.2, .2), 2.2, z)], .008, M("black")) for x, z in ((-2.05, -1.45), (-.25, .95), (1.0, -1.45), (.55, 2.1))]
    for x, z, on in ((-1.5, -.9, 1), (1.5, .9, 0), (1.5, -.9, 2)): B((.16, .05, 1.2), (x, H - .035, z), M("cream"), None, .010); RD((x, H - .075, z - .56), (x, H - .075, z + .56), .016, mk.glow("tube_on", "#b8ffe0", 10, 10) if on == 1 else pg("tube_fl", "#b8ffe0", 12) if on == 2 else M("cream"))
    # the counter, its glass, and him behind it
    cz = -1.95; cw = surf("ctr", "plank", "#5a3a22", "#2a1a0e", .4, scale=1.0, bump=.4, wear=.5); B((4.2, 1.06, .55), (0, .53, cz), cw, None, .010); B((4.34, .05, .72), (0, 1.085, cz), WD(), None, .018); [B((.62, .66, .02), (-1.7 + i * .68, .52, cz + .283), WD(), None, .012) for i in range(6)]; [B((.50, .54, .02), (-1.7 + i * .68, .52, cz + .290), cw, None, .010) for i in range(6)]; RD((-2.1, .16, cz + .42), (2.1, .16, cz + .42), .022, M("brass")); [TB([(x, .16, cz + .42), (x, .16, cz + .28)], .012, M("brass")) for x in (-1.9, -.65, .65, 1.9)]
    B((1.10, 1.06, .55), (2.60, .53, cz), cw, None, .010); B((1.0, .05, .72), (2.55, 1.085, cz), WD(), None, .018); gl = mat("scr17", (.55, .85, .78), .03, trans=1, alpha=.10, coat=1); [B((.045, 1.12, .045), (x, 1.67, cz + .02), M("brass"), None, .008) for x in (-2.1, -.70, .70, 2.1)]; B((4.3, .06, .07), (0, 2.23, cz + .02), M("brass"), None, .012); [B((1.36, 1.02, .008), (x, 1.70, cz + .02), gl, None, .002) for x in (-1.40, 1.40)]; B((4.3, .34, .10), (0, 2.45, cz + .02), pm("fasc", (.028, .075, .045), .3, coat=.6, grime=.8), None, .010)
    T3("LUCKYSTRIKE", .30, (0, 2.45, cz + .075), 0, mk.glow("ls_on", "#ffcf5a", 5.5, 5.5), ext=.010); [B((4.3, .012, .014), (0, y, cz + .078), M("brass"), None, .003) for y in (2.31, 2.59)]; bookie(0, cz - .40); turned(lambda: Z.make("till", {}), -.78, cz - .05, 0, .16) if 0 else None
    [B((.30, .02, .40), (x, 1.12, cz + .0), M("dark"), None, .006) for x in (-1.4, 1.4)]; st_ = [B((.075, .0012, .116), (.42 + U(-.006, .006), 1.112 + i * .0013, cz + .08 + U(-.006, .006)), M("paper"), None, 0, (0, U(-.1, .1), 0)) for i in range(60)]; flatpic(slip(3), .42, 1.1905, cz + .08, .075, .116, .05); LT([(.030, 0), (.034, .005), (.034, .085), (.030, .085), (.028, .01)], (-.42, 1.11, cz + .12), M("brass")); [RD((-.42 + .010 * cos(a), 1.12, cz + .12 + .01 * sin(a)), (-.42 + .035 * cos(a), 1.255, cz + .12 + .035 * sin(a)), .0036, pm(f"bp{int(a)}", ((.03, .06, .3), (.4, .03, .03), (.03, .03, .03))[int(a) % 3], .4), seg=8) for a in (.4, 1.7, 2.9, 4.2, 5.5)]
    # three televisions, still showing the racing
    for i in range(3): x = -1.75 + i * 1.75; B((1.10, .68, .07), (x, 2.30 - .0, -2.945), M("black"), None, .014) if 0 else None
    for x, z, ry in ((3 - .10, -1.35, -pi / 2), (3 - .10, -.10, -pi / 2), (-3 + .10, 1.35, pi / 2)): n = Vector((sin(ry), 0, cos(ry))); B((1.08, .66, .07), (x, 2.12, z), M("black"), None, .014, (0, ry, 0)); hole(rect(x + n.x * .0372, 2.12, z, .98, .555, ry)); RD((x, 2.45, z), (x, H, z), .018, M("iron")); ar((x + n.x * .08, 2.12, z), (x + n.x * 2, 1.2, z), .9, 11, (.35, 1, .55), .5, True)
    # the racing pages, pinned up; the ledge to write on; stools
    def page(i): return paint(f"page{i}", 150, 210, lambda d, T, k: (d.rectangle((0, 0, 999, 999), fill=("#d6d2bc", "#dcd6c4", "#cfd0ba")[i]), T(("RACING PAGE", "17.17 THALASSA", "FORM GUIDE")[i], 75, 14, 14, "#161616", bold=True), d.line((8 * k, 25 * k, 142 * k, 25 * k), fill="#222", width=4), [(d.rectangle(((8 + c * 46) * k, (32 + j * 5.6) * k, (8 + c * 46 + 24 + (j * 7 + c * 5 + i * 3) % 16) * k, (34 + j * 5.6) * k), fill="#55534c")) for c in range(3) for j in range(30) if not (c == 1 and 8 < j < 18)], d.rectangle((54 * k, 82 * k, 98 * k, 128 * k), fill="#5a6258"), d.ellipse((62 * k, 90 * k, 90 * k, 120 * k), outline="#c0221c", width=3 * k)), k=3)
    for i, z in enumerate((.95, 1.55, 2.15)): pic(page(i % 3), 2.965, 1.55 + U(-.03, .03), z, .42, .59, -pi / 2, U(-.03, .03))
    for i, (x, z, ry) in enumerate(((-2.965, .55, pi / 2), (-2.965, 2.25, pi / 2), (-2.3, 2.965, pi), (-1.65, 2.965, pi), (1.45, 2.965, pi), (2.1, 2.965, pi), (-2.965, -1.6, pi / 2), (-2.965, -2.2, pi / 2))): pic(page(i % 3), x, 1.62 + U(-.05, .05), z, .44, .62, ry, U(-.05, .05))
    pic(paint("cust", 200, 120, lambda d, T, k: (d.rectangle((0, 0, 999, 999), fill="#123a24"), d.rectangle((5 * k, 5 * k, 195 * k, 115 * k), outline="#e0c060", width=6), T("WHEN THE FUN STOPS", 100, 40, 14, "#e0c060", bold=True), T("STOP", 100, 80, 38, "#e8e0c8", bold=True))), -2.965, 2.05 - .0, 2.55 - 1.0 - 3.75, .80, .48, pi / 2)
    B((.34, .04, 2.0), (-2.80, 1.03, 1.75), WD(), None, .012); [B((.28, .20, .03), (-2.82, .92, z), M("iron"), None, .004) for z in (1.0, 2.5)]; B((1.5, .04, .34), (1.75, 1.03, 2.80), WD(), None, .012)
    for x, z in ((-2.25, 1.3), (-2.35, 2.05), (1.4, 2.25), (-1.2, -1.15), (1.25, -1.2)): turned(lambda: Z.seat({}, .72), x, z, U(0, 3))
    turned(lambda: (Z.seat({}, .72)), 1.05, 1.35, 0).rotation_euler = (1.45, .0, .8)
    # the fruit machine, paid out
    prop("slot", dict(hot=1, label="LUCKY 7"), 2.52, .62, -pi / 2) if 0 else fruit(2.62, .55)
    # the street door
    fr = pm("sdoor", (.10, .16, .15), .35, coat=.4, grime=.9); [B((.09, 2.25, .12), (s * .56, 1.12, 3.0), fr, None, .010) for s in (-1, 1)]; B((1.2, .10, .12), (0, 2.21, 3.0), fr, None, .010); [B((.11, 2.10, .05), (s * .455, 1.08, 2.975), fr, None, .008) for s in (-1, 1)]; [B((.82, h, .05), (0, y, 2.975), fr, None, .008) for y, h in ((.18, .30), (1.02, .14), (2.07, .12))]
    B((.82, 1.72, .010), (0, 1.17, 2.985), mk.glow("sdg", "#0f5a64", .55, .55), None, 0); TX("PUSH", .085, (.0, 1.02, 2.945), pi, M("brass")); TB([(-.40, .92, 2.94), (-.40, .94, 2.90), (-.40, 1.40, 2.90), (-.40, 1.42, 2.94)], .014, M("brass")); TX("OPEN", .11, (0, 1.75, 2.972), pi, M("cream")) if 0 else pic(paint("open", 90, 50, lambda d, T, k: (d.rectangle((0, 0, 999, 999), fill="#8a1c16"), T("CLOSED", 45, 26, 19, "#f0e6cc", bold=True))), 0, 1.68, 2.968, .32, .178, pi, .06); TB([(-.10, 1.77, 2.966), (0, 1.88, 2.966), (.10, 1.77, 2.966)], .002, M("steel"))
    # the stairs back up
    [B((1.1, .19, 1.2), (-3.35 - i * .28, .095 + i * .19, -.4), wn, None, .008) for i in range(9)]; [B((.31, .02, .7), (-2.94 - i * .28, .20 + i * .19, -.4), pm("runner", (.16, .035, .030), .98, bump=.7, bscale=200, grime=.9), None, .002) for i in range(9)]; [B((3.4, 5, .06), (-4.6, 1.8, z), wl, None, 0) for z in (-1.03, .23)]; B((.06, 5, 1.4), (-5.6, 2.0, -.4), wl, None, 0); B((3, .06, 1.4), (-4.5, 3.6, -.4), wl, None, 0); B((1.4, 2.5, .04), (0, 1.2, 3.10), M("black"), None, 0); [B((.08, 2.35, .09), (-2.98, 1.17, z), tr, None, .010) for z in (-1.02, .22)]; B((.08, .09, 1.33), (-2.98, 2.32, -.4), tr, None, .010); ar((-4.6, 3.0, -.4), (-3.2, .6, -.4), .8, 10, (.85, 1, .75)); TX("STAIRS · PRIVATE", .06, (-2.935, 2.325, -.4), pi / 2, M("cream"))
    # what the sea's brought in
    sm = surf("silt", "plain", "#4a4a3a", "#2e3026", 1, bump=1.5, wear=.6)
    for x, z, r in ((-2.4, -1.0, .8), (2.4, 2.4, .9), (-2.5, 2.6, .9), (.4, 2.5, .7), (2.7, -1.0, .6), (-.6, .9, .5)): ball("st", 1, V(x, -.03, z), sm, None, (r, r * U(.6, .9), .09), 32)
    for i in range(150): flatpic(slip(i % 4), *(lambda a, d: (cos(a) * d, .003 + U(0, .012), sin(a) * d))(U(0, 6.28), U(.7, 2.8)), .075, .116, U(0, 6.28))
    for i in range(46):
        a, d = U(0, 6.28), U(1.3, 2.6); o = pic(slip(i % 4), cos(a) * d, U(.3, 2.7), sin(a) * d * .9, .075, .116, 0); o.rotation_euler = (U(0, 6), U(0, 6), U(0, 6))
    [weed(*q) for q in ((-2.75, 0, 2.75, 1.6, 7), (2.75, 0, 2.7, 1.2, 6), (2.75, 0, -1.35, .9, 5), (-2.7, 0, -1.35, 1.1, 6), (-1.95, 0, -1.6, .5, 4), (.9, 0, 2.85, .7, 4))]; bn = pm("barn", (.42, .42, .36), .9, bump=1, bscale=70)
    for _ in range(170): s = rr.choice(((-2.96, U(0, 2.2), U(.35, 2.9)), (2.96, U(0, 1.8), U(-2.8, 2.9)), (U(-2.9, -.7), U(0, 1.6), 2.965), (U(.7, 2.9), U(0, 1.6), 2.965), (U(-2.1, 2.1), U(0, .5), cz + .30))); O(U(.010, .026), s, bn, None, (1, 1, 1), 10)
    ar((0, 2.8, .3), (0, 0, 0), 3.4, 30, (.30, 1, .78)); pt((-1.5, 2.70, -.9), 26, (.62, 1, .82), .15); pt((1.5, 2.70, -.9), 22, (.62, 1, .82), .15, True); ar((0, 2.20, cz + .02), (0, 1.5, cz - .42), .9, 14, (1, .84, .50), .12); ar((0, 2.30, cz + .45), (0, .8, cz + .9), 3.6, 9, (1, .80, .36), .10); ar((0, 1.4, 2.90), (0, 1.0, 0), 1.0, 10, (.10, .75, .85), 1.6)
def fruit(x, z):
    e = empty("fr", V(x, 0, z)); r_ = pm("frr", (.42, .03, .025), .25, coat=.8, grime=.9); ch = M("chrome"); gd = M("brass"); SLb = lambda s, p, m, r=.01, rot=(0, 0, 0): box("f", s, p, m, e, r, rot)
    SLb((.66, .56, .80), (0, 0, .40), r_, .02); SLb((.66, .50, .92), (0, .03, 1.25), r_, .02); SLb((.70, .56, .10), (0, 0, .82), ch, .02); SLb((.52, .02, .26), (0, -.225, 1.20), M("black"), .006); [SLb((.03, .035, .30), (sx * .275, -.225, 1.20), ch, .008) for sx in (-1, 1)]; [SLb((.58, .035, .03), (0, -.225, zz), ch, .008) for zz in (1.055, 1.345)]
    dr = mk.glow("drum", "#f2ead0", .9, .9)
    for i in (-1, 0, 1): rod("dr", (i * .165 - .072, -.12, 1.20), (i * .165 + .072, -.12, 1.20), .125, dr, e, seg=44); text("7", "7", .15, (i * .165, -.247, 1.195), (pi / 2, 0, 0), pg("seven", "#ff3a24", 3.0), e)
    SLb((.60, .03, .24), (0, -.225, 1.53), mk.glow("frtop", "#ffb84a", 1.6, 1.6), .01); t = text("t", "LUCKY 7", .125, (0, -.243, 1.53), (pi / 2, 0, 0), M("black"), e); [(rod("bt", (-.24 + i * .12, -.27, .885), (-.24 + i * .12, -.27, .905), .034, pg(f"bt{i}", ("#ffcf4a", "#ff5a3a", "#ffcf4a", "#5affa0", "#ffcf4a")[i], 2.2), e, seg=24), text("h", "HOLD" if i % 2 == 0 else "NUDGE", .020, (-.24 + i * .12, -.2835, .845), (pi / 2, 0, 0), M("cream"), e)) for i in range(5)]
    SLb((.46, .12, .03), (0, -.31, .22), ch, .012); SLb((.40, .02, .20), (0, -.281, .34), M("black"), .006); rq = random.Random(7); [rod("cn", (a, b, c), (a + .001, b + .002, c + .0035), .015, gd, e, seg=14) for a, b, c in [(rq.gauss(0, .16), -.32 + rq.gauss(-.10, .10), .236 if rq.random() < .3 else .003) for _ in range(150)]]
    [ball("bl", .017, (sx * .315, -.232, .95 + i * .085), pg(f"fb{(i + (sx > 0)) % 2}", ("#ffd070", "#ff7a4a")[(i + (sx > 0)) % 2], 7), e, seg=12) for i in range(9) for sx in (-1, 1)]; rod("lv", (.36, 0, 1.0), (.42, 0, 1.0), .03, ch, e); rod("lv", (.41, 0, 1.0), (.43, -.05, 1.40), .012, ch, e); ball("lb", .035, (.432, -.052, 1.42), pm("frk", (.02, .02, .02), .2, coat=1), e)
    e.rotation_euler = (0, 0, -pi / 2); pt((x - .55, 1.4, z), 5, (1, .55, .25), .2, True)

# ===================================================================== the street at the bottom =====
def ripples(m):
    """the marks the current leaves in sand"""
    nt = m.node_tree; N, K = nt.nodes, nt.links; g = N.new("ShaderNodeNewGeometry"); w = N.new("ShaderNodeTexWave"); w.bands_direction = "Y"; w.inputs["Scale"].default_value = 1.9; w.inputs["Distortion"].default_value = 5; w.inputs["Detail"].default_value = 2; w.inputs["Detail Scale"].default_value = .6; K.new(g.outputs["Position"], w.inputs["Vector"]); p = N["Principled BSDF"]; old = p.inputs["Normal"].links[0].from_node; b = N.new("ShaderNodeBump"); b.inputs["Strength"].default_value = .8; b.inputs["Distance"].default_value = .05; K.new(w.outputs[0], b.inputs["Height"]); K.new(old.outputs[0], b.inputs["Normal"]); K.new(b.outputs[0], p.inputs["Normal"]); return m
def street_():
    # Z's buildings face you from the north side of a street; each is built there, then stood where it goes
    def bld(w, d, o, cx, z, ry): return turned(lambda: Z.building([(x, y) for x in range(w) for y in range(-d, 0)], dict(style=o["style"], h=o["height"], o=o), "street"), 0, 0, 0), cx, z, ry, w
    def stand(t): e, cx, z, ry, w = t; e.location = V(cx - w / 2 * cos(ry), 0, z + w / 2 * sin(ry)); e.rotation_euler = (0, 0, ry); return e
    HX = 6.0
    # left: the casino, then the pawnbroker's
    stand(bld(12, 7, dict(height=15, style="casino", door=[4, -1, "s"], doorW=4, doorKind="grand", lit=.42, doorColor="#ffd98a"), -HX, -8.5, pi / 2)); stand(bld(6, 6, dict(height=6, style="brick", door=[1, -1, "s"], lit=.10, doorColor="#1a1410", shop="s", shopColor="#e0b060", awning="#2a4a7a"), -HX, 1.0, pi / 2)); stand(bld(7, 6, dict(height=6, style="stucco", door=[2, -1, "s"], lit=0, doorColor="#1a1410"), -HX, 7.9, pi / 2)); stand(bld(6, 6, dict(height=9, style="brick", lit=.06, door=[3, -1, "s"], doorColor="#1a1410"), -HX - .4, -18.2, pi / 2))
    # right: Dolores's, then the hotel, whose tower stands behind the pair of them
    stand(bld(8, 6, dict(height=4, style="stucco", door=[3, -1, "s"], shop="s", shopColor="#ffe0a0", shopKind="diner", awning="#b3222b", lit=.3), HX, -7.2, -pi / 2)); stand(bld(8, 7, dict(height=9, style="stone", door=[3, -1, "s"], doorW=2, doorKind="grand", lit=0, doorColor="#6a4a2a"), HX, 1.6, -pi / 2)); stand(bld(7, 6, dict(height=9, style="brick", lit=.05, door=[1, -1, "s"], doorColor="#1a1410"), HX + .3, -15.6, -pi / 2)); stand(bld(5, 6, dict(height=6, style="brick", lit=0, door=[1, -1, "s"], doorColor="#1a1410"), HX, 8.6, -pi / 2))
    # behind you: the bookmaker's
    stand(bld(8, 6, dict(height=6, style="stucco", door=[3, -1, "s"], shop="s", shopColor="#8fe0b0", shopKind="pub", awning="#1e7a44", lit=.12, doorColor="#9affd0"), 0, 11.5, pi))
    # the ground: road, kerbs, and sand over all of it
    rd = surf("road17", "plain", "#23262a", "#15171a", .9, bump=1.4, wear=.5); pv = surf("pave17", "tiles", "#565a5a", "#3e4442", .85, scale=1, bump=.7, wear=.5); sd = ripples(surf("sand17", "plain", "#5e5a4c", "#3c3b2e", 1, bump=1.2, wear=.5)); B((7.2, .1, 60), (0, -.17, -10), rd, None, 0); [B((14, .24, 60), (s * 10.6, -.12, -10), pv, None, 0) for s in (-1, 1)]; [B((.16, .15, 60), (s * 3.62, -.06, -10), surf("kerb17", "stone", "#7a7c7e", "#4c4e50", .8, scale=.8, bump=.4), None, .02) for s in (-1, 1)]; [B((.12, .004, 1.6), (0, -.118, z), surf("line17", "plain", "#a8a48c", "#4a4a42", .9, wear=1), None, 0) for z in range(-26, 10, 3)]
    n = 120; Vt, Fc = [], []; from mathutils import noise as nz
    for j in range(n + 1):
        for i in range(n + 1): x, z = -9 + 18 * i / n, -28 + 40 * j / n; q_ = Vector((x * .22, z * .16, 3)); h = .10 + nz.noise(q_) * .30 + nz.noise(q_ * 3.1) * .07 + .012 * sin(z * 9 + x * 2 + 2 * nz.noise(q_ * 2)) + max(0, abs(x) - 4.6) ** 2 * .10 + max(0, -z - 13) * .02; Vt.append(V(x, -.16 + h, z))
    finish(mesh("sand", Vt, [(j * (n + 1) + i, j * (n + 1) + i + 1, (j + 1) * (n + 1) + i + 1, (j + 1) * (n + 1) + i)[::-1] for j in range(n) for i in range(n)]), sd)
    # signs
    def sign(s, size, x, y, z, ry, col, k=9, pulse=True, tube_=True): m = pg("s_" + s, col, k) if pulse else mk.glow("s_" + s, col, k, k); T3(s, size, (x, y, z), ry, m, ext=.02, bev=.012); T3(s, size, (x - .06 * sin(ry), y, z - .06 * cos(ry)), ry, M("dark"), ext=.03, bev=.045)
    B((.28, 1.45, 8.6), (-HX + .16, 4.55, -8.5), pm("mqb", (.10, .012, .03), .3, coat=.6, grime=.6), None, .03); sign("THE MERIDIAN", 1.02, -HX + .36, 4.56, -8.5, pi / 2, "#ff3fa8", 16); [O(.055, (-HX + .32, y, -8.5 - 4.2 + i * .30), pg(f"mb{i % 3}", "#ffd58a", 9), None, (1, 1, 1), 10) for i in range(29) for y in (3.92, 5.20)]; B((1.9, .22, 5.4), (-HX + .95, 3.22, -8.5), pm("mqc", (.28, .20, .08), .3, metal=.8, grime=.6), None, .03); [O(.045, (-HX + 1.9, 3.22, -8.5 - 2.6 + i * .325), mk.glow("mcb", "#ffe2a0", 9, 9), None, (1, 1, 1), 10) for i in range(17)]
    sign("DOLORES'S", .62, HX - .22, 3.40, -7.2, -pi / 2, "#7fe0ff", 8); sign("PAWN", .62, -HX + .22, 3.45, 1.0, pi / 2, "#e8c050", 2.2, False); [O(.17, (-HX + .55, 3.9 + (.0 if i else -.30) + .30, 2.75 + (i - 1) * .22 if i else 2.75 - .11), M("brass")) for i in range(3)]; TB([(-HX, 4.55, 2.75), (-HX + .55, 4.55, 2.75), (-HX + .55, 4.3, 2.75)], .025, M("iron"))
    hs = pm("hsb", (.05, .012, .012), .4, coat=.4, grime=.5); B((.95, 5.4, .16), (HX - .60, 6.6, -1.6), hs, None, .03)
    for i, ch in enumerate("HOTEL"): [T3(ch, .92, (HX - .60, 8.55 - i * .98, -1.6 + s * .09), 0 if s > 0 else pi, pg("s_h", "#ff3a30", 7), ext=.015) for s in (-1, 1)]
    sign("LUCKYSTRIKE", .70, 0, 3.55, 11.5 - .22, pi, "#66f09a", 6, False)
    # the tower. One window, on the seventeenth floor, and who's in it
    def tower():
        Z.building([(x, y) for x in range(9) for y in range(-7, 0)], dict(style="stone", h=57, o=dict(height=57, style="stone", lit=0)), "street"); fz = 16 * 3
        box("w17", (.66, .05, 1.52), (5.5, -.03, fz + 1.6), mk.glow("w17", "#ffcf7a", 60, 60), None, 0); box("who", (.22, .02, .62), (5.5, -.07, fz + 1.16), M("black"), None, 0); ball("who", .115, (5.5, -.08, fz + 1.60), M("black"), None, (.9, .2, 1.1))
        for i, ch in enumerate("HOTEL"): t = T3(ch, 3.6, (0, 0, 0), 0, pg("s_ht", "#ff3a30", 26), ext=.05); t.location = (1.5, -.35, 52 - i * 4.0)
    turned(tower, 24.5, -31.5, radians(-34.7))
    # what's in the pawnbroker's window; a cup on Dolores's counter
    B((.5, .05, 2.6), (-HX + .30, .95, 2.1), WD(), None, .01); pic(paint("ref", 60, 34, lambda d, T, k: (d.rectangle((0, 0, 999, 999), fill="#efe6cc"), T("REF 17", 30, 18, 14, "#8a1c16", bold=True))), -HX + .50, 1.08, 1.55, .24, .136, pi / 2, .1); TR(.055, .010, (-HX + .42, 1.06, 2.05), M("brass"), axis="z"); RD((-HX + .30, 1.35, 2.75), (-HX + .34, 1.35, 2.75), .22, pm("dbk", (.018, .017, .016), .9), seg=40); [TR(r, .006, (-HX + .345, 1.35, 2.75), M("chrome"), axis="x") for r in (.05, .12, .19)]
    # the door at the end, with two keyholes and something behind it
    z = -15.5; st = surf("portal", "stone", "#2e302c", "#1a1c1a", .85, scale=.8, bump=.8, wear=.6); [B((1.5, 5.6, 1.4), (s * 1.95, 2.8, z), st, None, .05) for s in (-1, 1)]; B((5.8, 1.1, 1.6), (0, 6.0, z), st, None, .06); B((6.3, .22, 1.8), (0, 6.62, z), st, None, .05); [B((7.5 - i * .9, .16, 1.0), (0, .02 + i * .14, z + 1.9 - i * .42), st, None, .03) for i in range(3)]; dm = surf("tdoor", "plank", "#4a3a24", "#241a0e", .45, scale=1.0, bump=.5, wear=.4)
    B((2.40, 5.0, .06), (0, 2.9, z - .30), mk.glow("behind", "#fff0c0", 14, 14), None, 0); [B((1.12, 4.86, .14), (s * .585, 2.86, z - .10), dm, None, .015) for s in (-1, 1)]
    for s in (-1, 1): [B((.84, h, .05), (s * .585, y, z - .015), dm, None, .025) for y, h in ((1.35, 1.5), (3.05, 1.3), (4.45, 1.0))]; [B((1.10, .10, .035), (s * .585, y, z - .02), M("iron"), None, .010) for y in (.65, 2.3, 3.85)]; RD((s * .16, 2.18, z - .03), (s * .16, 2.18, z + .015), .095, M("brass"), seg=36); O(.030, (s * .16, 2.20, z + .018), mk.glow("behind", "#fff0c0", 14, 14), None, (1, 1, .2)); B((.022, .07, .006), (s * .16, 2.155, z + .018), mk.glow("behind", "#fff0c0", 14, 14), None, 0)
    T3("17", .55, (0, 6.0, z + .82), 0, M("brass"), ext=.02); ar((0, .5, z + .35), (0, .3, z + 4), 2.4, 260, (1, .88, .56), .25, True); ar((0, 2.9, z + .25), (0, 1.4, z + 5), .12, 120, (1, .88, .56), 4.6, True); pt((0, 2.2, z + 1.2), 60, (1, .88, .56), .3, True); ar((0, 5.4, z + 5), (0, 3.2, z), 1.5, 150, (.45, .80, 1), 1.0)
    # lamps (one still lit), a car that didn't get away, a hydrant, a post box, weed
    def lamp(x, z, on): s = -1 if x > 0 else 1; [RD((x, 0, z), (x, .5, z), .09, M("iron")), RD((x, .5, z), (x, 4.0, z), .05, M("iron")), TB([(x, 3.95, z), (x + s * .15, 4.35, z), (x + s * .6, 4.45, z), (x + s * .85, 4.35, z)], .035, M("iron")), LT([(.05, .22), (.11, .16), (.24, .02), (.25, 0), (.22, .01)][::-1], (x + s * .87, 4.12, z), M("iron")), O(.10, (x + s * .87, 4.16, z), mk.glow("lmp", "#ffcf8a", 22, 22) if on == 1 else pg("lmpf", "#ffcf8a", 22) if on == 2 else M("cream"))]; on and pt((x + s * .87, 3.95, z), 170, (1, .78, .48), .12, on == 2)
    [lamp(*q) for q in ((-4.1, -2.6, 1), (4.1, -11.4, 2), (-4.1, -15.0, 0), (4.1, 5.2, 0), (-4.1, 6.4, 2))]; c_ = prop("car", dict(color="#3a5a6a", rot=False), 2.4, -5.4, pi / 2 + .22, -.24); c_.rotation_euler = (.05, .07, pi / 2 + .22); prop("hydrant", {}, 4.3, -3.6, 0); prop("mailbox", {}, -4.35, 3.4, pi / 2); prop("newsstand", {}, 4.7, 5.6, -pi / 2) if "newsstand" in Z.PROPS else None; prop("stopsign", {}, -4.2, -1.0, pi / 2)
    for _ in range(46): s = rr.choice((-1, 1)); x = s * U(3.4, 5.7); weed(x, -.08, U(-20, 10), U(.4, 2.0), rr.randint(3, 7))
    rk = surf("rock17", "plain", "#3a3c38", "#20221f", .95, bump=2, wear=.5)
    for _ in range(60): s = rr.choice((-1, 1)); r = U(.06, .32); O(r, (s * U(2.6, 5.6), -.02, U(-20, 10)), rk, None, (U(.8, 1.4), U(.5, .8), U(.8, 1.4)), 10)
    # light: a drowned blue from nowhere, and what the signs give
    bg = bpy.context.scene.world.node_tree.nodes["Background"]; bg.inputs[0].default_value = (.015, .12, .24, 1); bg.inputs[1].default_value = .22
    ar((0, 24, -6), (0, 0, -6), 22, 620, (.08, .46, .86)); ar((-HX + 1.0, 4.5, -8.5), (0, .5, -7), 8.0, 900, (1, .18, .55), 1.3, True); ar((-HX + 1.0, 3.05, -8.5), (-HX + 1.4, 0, -8.5), 4.5, 180, (1, .80, .42), 1.2); ar((HX - .9, 3.2, -7.2), (0, .4, -6.5), 5, 380, (.28, .80, 1), .8, True); ar((HX - .5, 1.5, -7.2), (0, .2, -7.2), 6, 110, (1, .78, .42), 1.6); ar((HX - 1.4, 6.6, -1.6), (0, 0, -.5), 3.5, 420, (1, .10, .07), 1.0, True); ar((0, 3.4, 10.6), (0, .4, 6), 6, 190, (.25, 1, .55), 1.0); ar((-HX + .5, 1.8, 1.0), (0, .5, 1.0), 4, 55, (1, .75, .35), 1.2)

BUILD = dict(bedsit=bedsit_, landing=landing_, shop=shop_, street=street_)
# ===================================================================== the picture =====
# through water: how fast each colour's lost to a metre of it, what's between you and things, and how much light spreads
AIR = dict(bedsit=None, landing=None, shop=((.095, .040, .036), (.006, .050, .056), .16), street=((.070, .026, .020), (.0030, .036, .056), .36))
EXPO = dict(bedsit=2.4, landing=2.2, shop=2.3, street=1.8)
def pano(path, w, spp, depth=False):
    sc = bpy.context.scene; q = bpy.data.cameras.new("c"); q.type = "PANO"
    for t in (q, getattr(q, "cycles", None)):
        if t is None: continue
        for k, v in dict(panorama_type="EQUIRECTANGULAR", latitude_min=-radians(65), latitude_max=radians(65), longitude_min=-pi, longitude_max=pi).items():
            try: setattr(t, k, v)
            except Exception: pass
    q.clip_start = .02; q.clip_end = 400; o = link(bpy.data.objects.new("c", q)); o.location = V(*EYE[KEY]); o.rotation_euler = (pi / 2, 0, 0); sc.camera = o; r = sc.render; cy = sc.cycles; r.engine = "CYCLES"; r.resolution_x = w; r.resolution_y = round(w * 130 / 360); r.film_transparent = True; r.image_settings.file_format = "OPEN_EXR"; r.image_settings.color_mode = "RGBA"; r.image_settings.color_depth = "16"
    cy.samples = spp; cy.use_adaptive_sampling = not depth; cy.adaptive_threshold = .035; cy.use_denoising = not depth; cy.max_bounces = 6; cy.diffuse_bounces = 3; cy.glossy_bounces = 3; cy.transparent_max_bounces = 12; cy.sample_clamp_indirect = 5; cy.caustics_reflective = cy.caustics_refractive = False; r.use_persistent_data = False
    r.filepath = path; bpy.ops.render.render(write_still=True); bpy.data.objects.remove(o); return exr(path)
def exr(path):
    im = bpy.data.images.load(path); a = np.empty(im.size[0] * im.size[1] * 4, np.float32); im.pixels.foreach_get(a); a = a.reshape(im.size[1], im.size[0], 4)[::-1].copy(); bpy.data.images.remove(im); return a
def distances(w):
    """how far away everything is, for the water"""
    m = bpy.data.materials.new("dist"); m.use_nodes = True; N, K = m.node_tree.nodes, m.node_tree.links; N.clear(); c = N.new("ShaderNodeCameraData"); e = N.new("ShaderNodeEmission"); o = N.new("ShaderNodeOutputMaterial"); K.new(c.outputs["View Distance"], e.inputs[0]); K.new(e.outputs[0], o.inputs[0]); vl = bpy.context.view_layer; vl.material_override = m
    a = pano(os.path.join(tempfile.gettempdir(), f"r17d_{KEY}.exr"), w, 1, True); vl.material_override = None; return far_(a)
def far_(a): d = a[..., 0]; d[a[..., 3] < .5] = 80; return d
def blur(a, s):
    from PIL import Image, ImageFilter
    H_, W_ = a.shape[:2]; k = max(1, int(s / 3)); out = np.empty_like(a); pad = int(4 * s / k)
    for c in range(a.shape[2]): im = Image.fromarray(a[..., c]).resize((W_ // k, H_ // k), Image.BOX); b = np.asarray(im); b = np.concatenate([b[:, -pad:], b, b[:, :pad]], 1); g = np.exp(-.5 * (np.arange(-int(3 * s / k), int(3 * s / k) + 1) / (s / k)) ** 2); g /= g.sum(); b = np.apply_along_axis(lambda v: np.convolve(np.pad(v, len(g) // 2, mode="edge"), g, "valid"), 0, b); b = np.apply_along_axis(lambda v: np.convolve(v, g, "same"), 1, b)[:, pad:-pad]; out[..., c] = np.asarray(Image.fromarray(b.astype(np.float32)).resize((W_, H_), Image.BILINEAR))
    return out
def develop(a, d, key_, pulse):
    from PIL import Image
    c = a[..., :3]; al = a[..., 3:]; w = c.shape[1]
    if AIR[key_]:
        ab, fog, sp = AIR[key_]; dd = np.asarray(Image.fromarray(d).resize((w, c.shape[0]), Image.BILINEAR))[..., None]; k = np.exp(-dd * np.array(ab)); c = c * k; far = 1 - np.exp(-dd * (.085 if key_ == "street" else .10))
        lit = np.minimum(c, 6); g = sum(blur(lit, w * s) * q for s, q in ((.0016, .30), (.006, .34), (.022, .36))); c = c * (1 - sp * .5) + g * sp * 1.6
        if not pulse: lat = np.linspace(1, -1, c.shape[0])[:, None, None]; c = c + far * np.array(fog) * (.55 + .45 * np.clip(lat + .4, 0, 1))
        if key_ == 'street': al = np.ones_like(al)
    else: lit = np.minimum(np.maximum(c - .8, 0), 8); c = c + blur(lit, w * .004) * .20 + blur(lit, w * .02) * .10
    c = np.maximum(c * EXPO[key_], 0); c = np.array([.59719, .35458, .04823, .07600, .90834, .01566, .02840, .13383, .83777]).reshape(3, 3).dot(c.reshape(-1, 3).T); c = (c * (c + .0245786) - .000090537) / (c * (.983729 * c + .4329510) + .238081); c = np.array([1.60475, -.53108, -.07367, -.10208, 1.10813, -.00605, -.00327, -.07276, 1.07602]).reshape(3, 3).dot(c).T.reshape(a.shape[0], w, 3)
    c = np.clip(c, 0, 1); s = np.where(c < .0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - .055); s = s + (np.random.default_rng(1).random(s.shape[:2])[..., None] - .5) / 255
    return Image.fromarray((np.clip(np.concatenate([s, al], 2), 0, 1) * 255 + .5).astype(np.uint8), "RGBA")
def strengths(on):
    """switch between what's always lit and what flickers"""
    PL = {l.name for l in PULSE_L}; PMn = {m.name for m in PULSE_M}
    for l in bpy.data.lights:
        if "e0" not in l: l["e0"] = l.energy
        l.energy = l["e0"] if (l.name in PL) == on or on is None else 0
    for m in bpy.data.materials:
        p = m.node_tree and m.node_tree.nodes.get("Principled BSDF")
        if not p: continue
        s = p.inputs["Emission Strength"]
        if "k0" not in m: m["k0"] = s.default_value
        s.default_value = m["k0"] if (m.name in PMn) == on or on is None else 0
    b = bpy.context.scene.world.node_tree.nodes["Background"].inputs[1]; w = bpy.context.scene.world
    if "k0" not in w: w["k0"] = b.default_value
    b.default_value = w["k0"] if not on else 0
TMP = lambda n: os.path.join(tempfile.gettempdir(), n + ".exr")
def write(a, d, KEY, on): n = "_p" if on else ""; im = develop(a, d, KEY, on); im = im.convert("RGB") if on else im; im.save(f"{OUT}/r17_{KEY}{n}.webp", quality=80 if on else 88, method=6); say(KEY + n, os.path.getsize(f"{OUT}/r17_{KEY}{n}.webp") // 1024, "KB")
for KEY in PLACES:
    if len(ARGS) > 3 and ARGS[3] == "again": d = far_(exr(TMP("r17d_" + KEY))) if AIR[KEY] else None; [write(exr(TMP(f"r17_{KEY}{n}")), d, KEY, bool(n)) for n in ("", "_p")]; continue
    fresh(); BUILD[KEY](); bpy.context.view_layer.update(); say(KEY, "built", len(bpy.data.objects))
    if VIEW:
        w = 1024; strengths(None); a = pano(os.path.join(tempfile.gettempdir(), f"r17v_{KEY}.exr"), int(ARGS[5]) if len(ARGS) > 5 else w, int(ARGS[6]) if len(ARGS) > 6 else 12); d = distances(1024) if AIR[KEY] else None; develop(a, d, KEY, False).save(f"{ARGS[4]}_{KEY}.png"); say("done"); continue
    w, spp = int(ARGS[3]) if len(ARGS) > 3 else 4096, int(ARGS[4]) if len(ARGS) > 4 else 32; d = distances(2048) if AIR[KEY] else None
    for on, n, ww in ((False, "", w), (True, "_p", w // 2)): strengths(on); write(pano(TMP(f"r17_{KEY}{n}"), ww, spp), d, KEY, on)
    say(KEY, "done")
