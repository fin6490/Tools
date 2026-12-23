"""what you carry: your left arm, and the Symbiont. python common.py TEXDIR OUTDIR [preview.png]"""
from props import *
import sys
def symbiont():
    s = empty("sym"); s["node"] = "sym"; F, Vn = M("flesh"), M("vein"); q = random.Random(4)
    rings = []; n = 15
    for i in range(n + 1): t = i / n; w = sin(pi * (t * .94 + .03)) ** .55; rings.append((-.16 + .32 * t, .094 * w * (1 + .10 * sin(t * 19)), .036 * w * (1 + .08 * sin(t * 25 + 1)), 0, .004 * sin(t * 9), 2.2))
    b = loft("body", rings, F, s, seg=36, sub=1); b.rotation_euler = (radians(-90), 0, 0)
    d = b.modifiers.new("d", "DISPLACE"); tx = bpy.data.textures.new("lump", "CLOUDS"); tx.noise_scale = .028; d.texture = tx; d.strength = .013; d.mid_level = .5
    for i in range(9):   # veins branching over the back
        x = q.uniform(-.05, .05); P = []
        for k in range(7): t = k / 6; y = -.14 + .28 * t; r = max(0, 1 - (y / .16) ** 2) ** .3; X = max(-.085 * r, min(.085 * r, x + .02 * sin(t * 7 + i))); P.append((X, y, .037 * r * max(0, 1 - (X / (.096 * r + 1e-6)) ** 2) ** .5 + .0005))
        tube("vn", P, .0028 if i % 3 else .0042, Vn, s, res=4, bres=2)
    for k, y in enumerate((-.115, -.05, .03, .105)):   # legs that have hold of you
        for sd in (-1, 1): tube("lg", [(.06 * sd, y, .004), (.108 * sd, y + .008, -.02), (.122 * sd, y - .006 * k, -.075), (.07 * sd, y + .012, -.125), (.012 * sd, y, -.134)], .0105 - .0014 * abs(k - 1.5), F, s, res=6); ball("jt", .0125, (.115 * sd, y + .004, -.04), Vn, s, seg=10)
    loft("mouth", [(0, .012, .012), (.008, .017, .017), (.013, .012, .012), (.009, .006, .006)], Vn, s, seg=16, loc=(0, .158, .0)).rotation_euler = (radians(-90), 0, 0)
    t = empty("strand"); t["node"] = "strand"
    for k in range(6): r = .0165 - .0011 * abs(k - 2.5); ball("bd", r, (0, .12 - k * .048, .002), F if k % 2 else Vn, t, scale=(1, 1.35, 1.1), seg=16)
    tube("core", [(0, .14, -.008), (0, .05, .001), (0, -.05, .001), (0, -.14, -.008)], .0085, F, t, res=6)
def arm():
    a = empty("arm"); a["node"] = "arm"; S = mat("armskin", (.50, .27, .20), .45, bump=.10, bscale=160, grime=.25); q = {}
    q.update(e=((.0, -.36, -.005), (.050, .046), None), f1=((0, -.22, 0), (.050, .046), "e"), f2=((0, -.06, 0), (.044, .040), "f1"), f3=((0, .08, 0), (.035, .030), "f2"), w=((0, .19, 0), (.031, .022), "f3"), p1=((0, .245, -.002), (.037, .0165), "w"), p2=((.002, .30, -.002), (.041, .014), "p1"))
    for i, (x, L, dy) in enumerate(((-.034, .060, -.010), (-.011, .076, .0), (.012, .080, .002), (.035, .074, -.004))):
        r = .0098 - .0008 * (i == 0); b = Vector((x, .318 + dy, .001)); s = (x - .001) * .10; q[f"k{i}"] = (tuple(b), r * 1.14, "p2"); q[f"m{i}"] = ((b.x + s, b.y + L * .43, b.z - .004), r, f"k{i}"); q[f"d{i}"] = ((b.x + s * 1.2, b.y + L * .70, b.z - .023), r * .9, f"m{i}"); q[f"t{i}"] = ((b.x + s * 1.2, b.y + L * .84, b.z - .040), r * .74, f"d{i}")
    q.update(th0=((.032, .222, -.008), .016, "w"), th1=((.050, .262, -.018), .0125, "th0"), th2=((.054, .298, -.028), .0105, "th1"), th3=((.050, .322, -.036), .0078, "th2"))
    figure("skin", q, S, a, 2, .0032)
    for i in range(4): d, t = Vector(q[f"d{i}"][0]), Vector(q[f"t{i}"][0]); u = (t - d).normalized(); n = Vector((0, -u.z, u.y)); o = ball("nail", .0060, t + n * .0050 + u * .001, mat("nail", (.62, .42, .36), .25, coat=.6), a, scale=(.85, 1.3, .3), seg=12); o.rotation_euler = (math.atan2(u.z, u.y), 0, 0)
    for i, x in enumerate((-.02, -.004, .013)): tube("tend", [(x * .6, .17, .0195), (x, .235, .0142), (x * 1.5, .30, .0105)], .0021, S, a, res=4, bres=2).location = (0, 0, -.0030)
    loft("sleeve", [(-.40, .070, .066, 0, 0, 2.2), (-.32, .072, .066, 0, 0, 2.2), (-.29, .066, .061, 0, 0, 2.2), (-.25, .072, .066, 0, .001, 2.2), (-.215, .067, .062, 0, 0, 2.2), (-.18, .068, .064, 0, 0, 2.2), (-.172, .070, .066, 0, 0, 2.2), (-.150, .070, .066, 0, 0, 2.2), (-.146, .064, .060, 0, 0, 2.2)], mat("sleeve", (.17, .12, .19), .9, bump=.3, bscale=220, grime=.5), a, seg=40, sub=1, cap=False, solid=.004).rotation_euler = (radians(-90), 0, 0)
    # the port: chrome set into skin that hasn't forgiven it
    ball("sore", .030, (0, -.02, .028), mat("sore", (.42, .10, .09), .35), a, scale=(1, 1, .42), seg=24); loft("port", [(.036, .0165, .0165), (.0425, .0185, .0185), (.0455, .0165, .0165), (.0455, .0105, .0105), (.040, .0095, .0095)], M("chrome"), a, seg=28, loc=(0, -.02, 0), cap=False); rod("hole", (0, -.02, .037), (0, -.02, .0405), .0098, M("black"), a, seg=20)
    for i in range(6): t = 2 * pi * i / 6; tube("st", [(.0165 * cos(t), -.02 + .0165 * sin(t), .0432), (.022 * cos(t), -.02 + .022 * sin(t), .0425), (.027 * cos(t), -.02 + .027 * sin(t), .0385)], .0009, M("black"), a, res=3, bres=1)
    l = empty("portLed", (0, 0, 0), a); l["node"] = "portLed"; ball("ld", .0032, (0, -.02, .0415), M("ledR"), l, seg=10)
def plate():
    """Joyce's plate, from the Meridian's bedsit: washed, with its foil folded on top. It's outside door 19"""
    p = empty("plate"); p["node"] = "plate"; W_ = mat("china", (.80, .77, .70), .12, coat=.6); F = mat("foil", (.62, .64, .66), .24, 1, bump=.5, bscale=120)
    loft("dish", [(0, .062, .062), (.006, .066, .066), (.009, .088, .088), (.022, .134, .134), (.0255, .1365, .1365), (.0255, .133, .133), (.0135, .090, .090), (.0105, .078, .078), (.0100, .02, .02), (.0100, .001, .001)], W_, p, seg=72)
    for r in (.128, .1235): tube("line", [(r * cos(t), r * sin(t), .0236 - (.134 - r) * .32 + .0012) for t in [i * pi / 24 for i in range(49)]], .0009, mat("glaze", (.10, .22, .42), .2), p, res=1, bres=1)
    q = random.Random(19)
    for i, (w, d) in enumerate(((.104, .100), (.102, .098), (.099, .097))):
        n = 14; V = [((u / n - .5) * w, (v / n - .5) * d, .0125 + i * .0034 + q.uniform(-.0008, .0008) + .0025 * (abs(u / n - .5) > .47 or abs(v / n - .5) > .47) * q.random()) for u in range(n + 1) for v in range(n + 1)]
        me = bpy.data.meshes.new("foil"); me.from_pydata(V, [], [(a * (n + 1) + b, (a + 1) * (n + 1) + b, (a + 1) * (n + 1) + b + 1, a * (n + 1) + b + 1) for a in range(n) for b in range(n)]); me.materials.append(F); o = bpy.data.objects.new("foil", me); bpy.context.collection.objects.link(o); o.parent = p; o.rotation_euler = (0, 0, .4 + .03 * i); o.modifiers.new("s", "SOLIDIFY").thickness = .0016
if __name__ == "__main__":
    reset(); arm(); symbiont(); plate(); bpy.data.objects["plate"].location = (1.6, 0, 0); bpy.data.objects["sym"].location = (.6, 0, 0); bpy.data.objects["strand"].location = (1.1, 0, 0)
    for o in bpy.data.objects: o["room"] = "hand"
    for x in (0, .6, 1.1, 1.6): area((x + .25, -.25, 1.2), (x, 0, 0), .5, 7, (1, .97, .94)); area((x - .7, .3, .35), (x, 0, 0), .5, 2.4, (.7, .85, 1)); area((x, .2, -.8), (x, 0, 0), .8, 1.0, (.8, .85, 1))
    if len(sys.argv) > 3: shot(sys.argv[3], (.3, -.55, .75), (.28, .06, 0), 40, 700, 420, 20)
    else: export("common", sys.argv[2], props=1024, spp=24)
