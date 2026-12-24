"""Everyone in town, as one figure in white plaster: each garment, hairstyle and beard is a layer of its own, so the
game can colour them in and put them together. python people.py OUTDIR [px=108] [samples=40] [preview]"""
from mk import *
OUT = sys.argv[1]; PX = int(sys.argv[2]) if len(sys.argv) > 2 else 108; SPP = int(sys.argv[3]) if len(sys.argv) > 3 else 40
sc = reset(); clay = mat("clay", (.8, .8, .8), .75, sss=0); shiny = mat("shiny", (.8, .8, .8), .25, coat=.8); HS = ("short", "slick", "receding", "thin", "long", "bob", "bun", "pony", "pomp", "curly", "buzz", "beehive")
FW, FH = 1.4, 1.95; FOOT = .22   # the frame, in tiles; the feet stand this far up from its bottom edge
def figure(step):
    """facing -Y. step: 0 standing, 1 / -1 mid-stride"""
    L = {}; root = empty("root"); cur = [None]
    def add(o): L.setdefault(cur[0], []).append(o); return o
    def lay(n): cur[0] = n
    lay("pants"); sw = .16 * step
    for a in (-1, 1): k = sw * a; add(loft("leg", [(.06, .062, .068, a * .092, -k * 1.0 + .0), (.22, .074, .08, a * .092, -k * .8), (.42, .082, .09, a * .09, -k * .45), (.6, .1, .11, a * .082, -k * .15), (.7, .105, .12, a * .075, 0)], clay, root, seg=20))
    add(loft("hip", [(.6, .15, .115), (.68, .19, .13), (.76, .185, .125)], clay, root, seg=28))
    lay("shoes")
    for a in (-1, 1): k = sw * a; add(ball("sh", .08, (a * .096, -k * 1.0 - .045, .05 + max(0, -k * .22)), clay, root, scale=(.95, 1.65, .72), seg=16))
    lay("shirt"); add(loft("torso", [(.68, .178, .125), (.76, .176, .122), (.9, .19, .128), (1.02, .215, .13), (1.1, .2, .115), (1.15, .13, .085), (1.18, .08, .07)], clay, root, seg=32))
    for a in (-1, 1):
        k = -.15 * step * a; add(tube("arm", [(a * .17, .0, 1.065), (a * .235, k * .35, .93), (a * .262, k - .025, .745)], .054, clay, root, bres=5)); add(ball("cuf", .056, (a * .262, k - .025, .748), clay, root, seg=14))
    lay("skin")
    for a in (-1, 1): k = -.15 * step * a; add(ball("hand", .052, (a * .265, k - .04, .68), clay, root, scale=(.85, 1, 1.15), seg=16)); add(ball("ear", .042, (a * .188, .01, 1.375), clay, root, scale=(.5, .8, 1.15), seg=12))
    add(rod("neck", (0, .01, 1.12), (0, .005, 1.24), .066, clay, root, seg=20)); add(ball("head", .19, (0, 0, 1.39), clay, root, scale=(.985, .97, 1.08), seg=40)); add(ball("jaw", .135, (0, -.035, 1.285), clay, root, scale=(1.0, .95, .8), seg=30)); add(ball("nose", .03, (0, -.19, 1.352), clay, root, scale=(.85, 1, 1.15), seg=14))
    lay("eyes")
    for a in (-1, 1): add(ball("eye", .026, (a * .07, -.171, 1.395), shiny, root, scale=(.85, .5, 1.25), seg=14))
    lay("white"); add(mesh("vee", [(-.06, -.112, 1.13), (.06, -.112, 1.13), (0, -.139, .97)], [(0, 1, 2)], root)); L["white"][-1].data.materials.append(clay); [add(o) for o in [box("col", (.075, .02, .05), (a * .042, -.092, 1.145), clay, root, r=.008, rot=(.3, 0, a * -.5)) for a in (-1, 1)]]
    lay("brows"); [add(box("br", (.062, .02, .014), (a * .072, -.177, 1.45), clay, root, r=.005, rot=(0, a * .16, 0))) for a in (-1, 1)]
    lay("mouth"); add(tube("mo", [(-.032, -.163, 1.275), (0, -.173, 1.268), (.032, -.163, 1.275)], .0065, clay, root))
    # ---- what only some of them have ----
    lay("vest"); add(loft("vest", [(.69, .197, .143), (.76, .194, .14), (.9, .206, .146), (1.0, .222, .147), (1.08, .214, .137), (1.13, .165, .11)], clay, root, seg=32, a0=-pi / 2 + .22, a1=1.5 * pi - .22, solid=.006))
    lay("tie"); add(mesh("tie", [(-.018, -.128, 1.12), (.018, -.128, 1.12), (.034, -.155, .84), (0, -.157, .79), (-.034, -.155, .84)], [(0, 1, 2, 3, 4)], root)); L["tie"][-1].data.materials.append(clay); add(ball("kn", .024, (0, -.125, 1.13), clay, root, seg=10))
    lay("bow"); [add(rod("bw", (0, -.118, 1.135), (a * .06, -.112, 1.135), .008, clay, root, r2=.03, seg=10)) for a in (-1, 1)]
    lay("chain"); add(tube("ch", [(-.1, -.085, 1.14), (-.07, -.125, 1.03), (0, -.142, .97), (.07, -.125, 1.03), (.1, -.085, 1.14)], .011, shiny, root)); add(ball("pd", .025, (0, -.15, .95), shiny, root, seg=12))
    lay("glasses"); [add(o) for a in (-1, 1) for o in (tube("gl", [(a * .072 + .045 * cos(t), -.196, 1.395 + .042 * sin(t)) for t in [i * pi / 4 for i in range(8)]], .0075, shiny, root, cyclic=True), rod("gt", (a * .115, -.19, 1.4), (a * .19, .0, 1.4), .007, shiny, root, seg=6))]; add(rod("gb", (-.028, -.2, 1.4), (.028, -.2, 1.4), .007, shiny, root, seg=6))
    lay("shades"); [add(o) for a in (-1, 1) for o in (box("sd", (.1, .02, .066), (a * .072, -.19, 1.392), shiny, root, r=.02), rod("gt", (a * .115, -.185, 1.4), (a * .19, .0, 1.4), .008, shiny, root, seg=6))]; add(rod("gb", (-.028, -.195, 1.405), (.028, -.195, 1.405), .008, shiny, root, seg=6))
    lay("hat"); o = loft("brim", [(1.5, .33, .33), (1.512, .335, .335), (1.522, .32, .32)], clay, root, seg=40); add(o); add(loft("crown", [(1.51, .2, .205), (1.6, .195, .2), (1.7, .175, .185), (1.735, .14, .15), (1.715, .06, .1)], clay, root, seg=36)); lay("band"); add(loft("band", [(1.525, .204, .209), (1.57, .203, .208)], clay, root, seg=36, cap=False))
    def cap_(n, z0f, k=1.075, back=None):   # a cap of hair: the skull a little bigger, trimmed to a hairline
        me = bpy.data.meshes.new("hr"); bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=56, v_segments=36, radius=.19); rr = random.Random(5)
        for v in bm.verts:
            x, y, z = v.co; v.co = (x * .985 * k, y * .97 * k + .004, z * 1.08 * k); f = 1 + .022 * sin(math.atan2(y, x) * 17 + z * 20); v.co *= f
        kill = []
        for v in bm.verts:
            x, y, z = v.co; front = -y / .2; line = z0f(front, abs(x) / .2)
            if z < line: kill.append(v)
        bmesh.ops.delete(bm, geom=kill, context="VERTS"); bm.to_mesh(me); bm.free(); o = link(bpy.data.objects.new("hr", me), root); o.location = (0, 0, 1.39); finish(o, clay, solid=.02); return o
    line_short = lambda f, s: .105 if f > .55 else (-.0 if f > .1 else -.12) if s > .7 else (.105 - (.55 - f) * .4 if f > .0 else -.13)
    for st in HS:
        lay("hair_" + st)
        if st == "short": add(cap_(st, line_short, 1.1)); add(ball("tuft", .1, (.03, -.15, 1.512), clay, root, scale=(1.45, .55, .42), seg=22)); add(ball("tuft", .07, (-.075, -.15, 1.5), clay, root, scale=(1.1, .55, .42), seg=18))   # a fringe swept across, low enough not to stand up behind the head
        elif st == "slick": add(cap_(st, line_short, 1.06))
        elif st == "receding": add(cap_(st, lambda f, s: .17 if f > .3 else (.16 if s < .6 else -.02) if f > .0 else -.12, 1.05))
        elif st == "thin": add(cap_(st, lambda f, s: .02 if f > .35 and s < .72 and False else (.4 if s < .62 and f > -.55 else (.03 if f < .1 else .4)) if f > -.55 else -.12, 1.05))
        elif st == "buzz": add(cap_(st, line_short, 1.03))
        elif st in ("long", "bob"):
            add(cap_(st, line_short, 1.12)); z1 = 1.0 if st == "long" else 1.16; add(loft("bk", [(z1, .15, .05, 0, .13), (z1 + .1, .2, .085, 0, .11), (1.3, .215, .12, 0, .08), (1.45, .2, .12, 0, .06)], clay, root, seg=28)); [add(tube("sd", [(a * .175, -.09, 1.47), (a * .212, -.075, 1.33), (a * .195, -.05, z1 + .06)], .042, clay, root, bres=4)) for a in (-1, 1)]; add(tube("fr", [(-.15, -.15, 1.47), (-.04, -.2, 1.51), (.12, -.165, 1.49)], .034, clay, root))
        elif st == "bun": add(cap_(st, line_short, 1.07)); add(ball("bun", .092, (0, .06, 1.655), clay, root, seg=20)); add(loft("bt", [(1.585, .06, .06, 0, .05), (1.6, .062, .062, 0, .05)], clay, root, seg=20))
        elif st == "pony": add(cap_(st, line_short, 1.07)); add(tube("pt", [(0, .17, 1.5), (0, .27, 1.46), (0, .29, 1.3), (0, .25, 1.12)], .052, clay, root, bres=5))
        elif st == "pomp": add(cap_(st, line_short, 1.07)); add(ball("pm", .15, (0, -.09, 1.585), clay, root, scale=(1.05, 1.0, .62), seg=26)); add(ball("pm", .1, (.03, -.17, 1.56), clay, root, scale=(1.25, .7, .75), seg=20))
        elif st == "beehive": add(cap_(st, line_short, 1.1)); add(loft("bh", [(1.45, .2, .19, 0, .03), (1.56, .205, .195, 0, .03), (1.68, .18, .17, 0, .04), (1.8, .12, .12, 0, .05), (1.85, .05, .05, 0, .05)], clay, root, seg=30))
        elif st == "curly":
            rr = random.Random(9)
            for i in range(70):
                u, v = rr.uniform(0, 6.283), rr.uniform(-.55, 1); q = math.sqrt(1 - v * v); x, y, z = q * cos(u) * .2, q * sin(u) * .2, v * .215
                if y < -.1 and z < .09: continue
                add(ball("cu", rr.uniform(.05, .068), (x, y + .01, 1.405 + z), clay, root, seg=12))
    def beard(n, z0, k):
        me = bpy.data.meshes.new("bd"); bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=48, v_segments=30, radius=.19)
        for v in bm.verts: x, y, z = v.co; j = max(0, -z / .19); v.co = (x * (1 - .28 * j) * k, (y * .97 - .025 * j) * k, z * 1.02 * k)
        bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z > z0 - (.03 if abs(v.co.x) < .06 else -.05 * (abs(v.co.x) / .19)) or v.co.y > .02 or (n == "g" and abs(v.co.x) > .07)], context="VERTS"); bm.to_mesh(me); bm.free(); o = link(bpy.data.objects.new("bd", me), root); o.location = (0, 0, 1.39); return finish(o, clay, solid=.012)
    lay("beard_full"); add(beard("f", -.05, 1.1)); [add(tube("ms", [(0, -.19, 1.315), (a * .045, -.187, 1.308), (a * .085, -.165, 1.285)], .019, clay, root)) for a in (-1, 1)]
    lay("beard_goatee"); add(beard("g", -.115, 1.09)); [add(tube("ms", [(0, -.188, 1.313), (a * .035, -.184, 1.307), (a * .058, -.168, 1.28)], .012, clay, root)) for a in (-1, 1)]
    lay("beard_stache"); [add(tube("ms", [(0, -.192, 1.318), (a * .05, -.19, 1.312), (a * .088, -.168, 1.325)], .019, clay, root)) for a in (-1, 1)]
    lay("beard_stubble"); add(beard("f", -.05, 1.045))
    return root, L
camera(FW, FH, PX); cam = sc.camera; cam.data.ortho_scale = FH; d = Vector((0, sin(T), -cos(T))); up = Vector((0, cos(T), sin(T)))
cam.location = up * (FH / 2 - FOOT) - d * 20
r = sc.render; r.film_transparent = True; r.image_settings.color_mode = "RGBA"; bg = sc.world.node_tree.nodes["Background"]; bg.inputs[0].default_value = (1, 1, 1, 1); bg.inputs[1].default_value = .62
sun = bpy.data.lights.new("s", "SUN"); sun.energy = 2.3; sun.angle = .12; so = link(bpy.data.objects.new("s", sun)); so.rotation_euler = Vector((.5, .75, -1)).to_track_quat("-Z", "Y").to_euler()
TMP = f"{OUT}/ppl"; os.makedirs(TMP, exist_ok=True); CORE = ("pants", "shoes", "shirt", "skin", "eyes", "white", "brows", "mouth"); cells = []
from PIL import Image
for f, step in enumerate((0, 1, -1)):
    root, L = figure(step)
    for di, rz in (("down", 0), ("side", pi / 2), ("up", pi)):
        root.rotation_euler = (0, 0, rz)
        for n in L:
            if di == "up" and n in ("eyes", "white", "brows", "mouth", "tie", "bow", "chain", "beard_goatee", "beard_stache", "shades", "glasses"): continue
            for q, objs in L.items():
                for o in objs: o.hide_render = not (q in CORE or q == n); o.is_holdout = q != n
            p = f"{TMP}/{n}-{di}{f}.png"
            if not (os.environ.get("RESUME") and os.path.exists(p)): render(p, SPP, view="Standard")
            im = Image.open(p); bb = im.getbbox()
            if bb: cells.append((n, f"{di}{f}", im.crop(bb), bb[0], bb[1]))
    for objs in L.values():
        for o in objs: bpy.data.objects.remove(o)
    bpy.data.objects.remove(root); print("pose", f, len(cells), flush=True)
cells.sort(key=lambda c: -c[2].height); SW = 1024; x = y = h = 0; J = {}; pos = []
for n, k, im, ox, oy in cells:
    if x + im.width + 1 > SW: x = 0; y += h + 1; h = 0
    pos.append((im, x, y)); J.setdefault(n, {})[k] = [x, y, im.width, im.height, ox, oy]; x += im.width + 1; h = max(h, im.height)
S = Image.new("RGBA", (SW, y + h + 1)); [S.paste(im, (a, b)) for im, a, b in pos]; S.save(f"{OUT}/people.webp", quality=88, method=6); json.dump({"px": PX, "w": round(FW * PX), "h": round(FH * PX), "foot": FOOT, "at": J}, open(f"{OUT}/people.json", "w"), separators=(",", ":")); print(S.size, os.path.getsize(f"{OUT}/people.webp"))
