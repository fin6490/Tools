"""The small things you open, take and turn in your own cabin.  python bits.py TEXDIR OUTDIR [quick|view PREFIX name,cam...]
The cabin is built round them only to light them; places match hadal/play/js/puzzles.js and world.js."""
from rooms import *
import bake, sys
def at(name, x, y, z, ry=0, rz=0, s=1):
    """an empty that stands where the game puts this piece (game coordinates)"""
    e = group("g_" + name, name); e.matrix_world = Matrix.Translation(V(x, y, z)) @ Matrix.Rotation(ry, 4, "Z") @ Matrix.Rotation(-rz, 4, "Y") @ Matrix.Scale(s, 4); return e
def off(e, name, x, y, z):
    """a piece that moves on its own inside another"""
    g = group("g_" + name, name); g.matrix_world = e.matrix_world @ Matrix.Translation(V(x, y, z)); return g
def bits():
    BR = M("brass"); I_ = MH("iron"); OK = MH("oak"); DK = MH("oakD"); ST = M("steel"); CH = M("chrome"); PA = M("paper"); BK = M("black")
    lea = pm("lea", (.16, .035, .022), .42, coat=.25, grime=.9, bump=.5); lea2 = pm("lea2", (.09, .020, .014), .5, grime=.8); wn = pm("wn", (.17, .075, .032), .30, coat=.7, grime=.7); wn2 = pm("wn2", (.25, .125, .055), .32, coat=.6, grime=.6); ol = pm("ol", (.13, .17, .145), .45, coat=.2, grime=1); cr = pm("bake2", (.58, .50, .34), .35, coat=.5, grime=.8); gilt = pm("gilt", (.70, .48, .16), .3)
    # her logbook: boards, a rounded spine with bands, a strap and its buckle. Its cover looks along -x
    e = at("log", -2.70, 1.20, -.82, pi)
    for s in (-1, 1): B((.005, .286, .204), (s * .019, 0, 0), lea, e, .002)
    B((.031, .270, .188), (0, 0, .004), PA, e, .001); [B((.0315, .271, .0010), (0, 0, .004 + .0941), pm("pg%d" % (i % 2), (.50 - .1 * (i % 2),) * 3, .8), e, 0) for i in range(1)]
    [B((.0318, .0012, .1885), (0, y, .0042), pm("pgl", (.42, .36, .25), .9), e, 0) for y in (-.1345, .1345)]
    loft("sp", [(-.143, .021, .010), (.143, .021, .010)], lea2, e, seg=24, loc=V(0, 0, -.100)); [loft("bd", [(y - .006, .0235, .0125), (y, .0245, .0135), (y + .006, .0235, .0125)], lea2, e, seg=24, loc=V(0, 0, -.100)) for y in (-.095, -.032, .032, .095)]
    for s in (-1, 1):
        for y in (-1, 1): B((.0070, .030, .030), (s * .0192, y * .129, .088), BR, e, .002)
    B((.0070, .286, .016), (-.0194, 0, -.078), lea2, e, .001); B((.0070, .062, .120), (-.0196, .052, .004), BR, e, .002); B((.0072, .050, .108), (-.0200, .052, .004), pm("lbl", (.62, .54, .38), .7, grime=.6), e, .001)
    T = lambda s, h, y, m: text("t", s, h, V(-.0239, y, .004), (pi / 2, 0, -pi / 2), m, e); T("LOG", .026, .060, pm("ink", (.03, .02, .02), .6)); T("POD 7", .0125, .036, pm("ink", (.03, .02, .02), .6))
    B((.044, .286 * 0 + .020, .212), (0, -.055, .002), lea2, e, .003); [B((.005, .030, w), (-.0245, -.055, .046), BR, e, .002) for w in (.026,)]; B((.006, .017, .013), (-.0252, -.055, .046), lea2, e, .001); RD((-.028, -.055, .040), (-.028, -.055, .056), .002, BR, e)
    TB([(.004, .13, .02), (.002, .150, .035), (-.012, .155, .050), (-.018, .146, .054)], .0022, pm("rib", (.35, .02, .02), .6), e)
    # the spanner on its hook
    e = at("wrench", -2.695, 1.25, -1.03, pi / 2, .15); sp = pm("sp", (.33, .34, .35), .28, metal=1, grime=.9) if 0 else ST
    SL([(-.0105, -.115), (.0105, -.115), (.0135, .090), (-.0135, .090)], .010, (0, 0, 0), 0, sp, e, bev=.003); SL([(-.0045, -.085), (.0045, -.085), (.0055, .065), (-.0055, .065)], .0112, (0, 0, 0), 0, I_, e, bev=.001)
    a0 = pi / 2 + .26; jaw = arc(0, .125, .036, a0 + .62, a0 + 2 * pi - .62, 26); J = lambda r, a: (r * cos(a), .125 + r * sin(a)); q0, q1 = a0 + pi, a0
    n_ = [J(.036, a0 - .62), J(.017, a0 - 1.15), J(.018, a0 + pi + .55), J(.018, a0 + pi - .55), J(.017, a0 + 1.15)]; SL(n_ + jaw, .016, (0, 0, 0), 0, sp, e, bev=.003)
    TR(.0195, .0065, (0, -.125, 0), sp, e, "z"); TR(.0045, .0015, (0, .118, .0), BR, e, "z") if 0 else None; TX("3/4", .010, (0, -.02, .0060), 0, BK, e)
    # the drawer in the counter, half out, and the torch in it
    e = at("gdrawer", 1.3, .72, 3.20, pi); B((.50, .14, .020), (0, 0, .003), OK, e, .008); B((.40, .085, .010), (0, 0, .013), DK, e, .006)
    B((.46, .008, .30), (0, -.060, -.155), DK, e, .002); [B((.010, .090, .30), (s * .226, -.018, -.155), OK, e, .003) for s in (-1, 1)]; B((.46, .090, .010), (0, -.018, -.302), OK, e, .003); B((.43, .002, .28), (0, -.054, -.155), pm("baize", (.05, .09, .06), .95), e, 0)
    TB([(-.045, .004, .018), (-.042, -.002, .036), (-.028, -.006, .043), (.028, -.006, .043), (.042, -.002, .036), (.045, .004, .018)], .0055, BR, e); [LT([(.013, 0), (.013, .003), (.008, .006)], (s * .045, .004, .018), BR, e).__setattr__("rotation_euler", (pi / 2, 0, 0)) for s in (-1, 1)]
    t = off(e, "torch", 0, -.03, -.14); gr = pm("tgr", (.05, .055, .05), .55, grime=.6); [RD((x0, 0, 0), (x1, 0, 0), r, m, t, r2=r2, seg=28) for x0, x1, r, r2, m in ((-.088, -.070, .0225, .0225, CH), (-.070, .060, .0205, .0205, gr), (.060, .078, .0225, .0225, CH), (.078, .102, .0225, .034, CH), (.102, .128, .0345, .0345, CH), (.1285, .1300, .0305, .0305, pm("tl", (.55, .60, .58), .08, coat=1)))]
    [RD((-.062 + i * .011, 0, 0), (-.057 + i * .011, 0, 0), .0215, gr, t, seg=28) for i in range(9)]; B((.030, .006, .012), (.042, .0215, 0), pm("tsw", (.5, .03, .02), .4), t, .002)
    # Ada's puzzle box: walnut, brass at the corners, dovetails, four slats
    g = dict(x=-2.86, y=.64, z=1.52, ry=pi / 2 + .25, s=1.25); e = at("bxBody", g["x"], g["y"], g["z"], g["ry"], 0, g["s"]); W_ = e; b = off(W_, "bxBody2", 0, 0, 0) if 0 else e
    [B(s, p, wn, b, .003) for s, p in (((.28, .118, .012), (0, .061, .084)), ((.28, .118, .012), (0, .061, -.084)), ((.012, .118, .156), (.134, .061, 0)), ((.012, .118, .156), (-.134, .061, 0)))]; B((.27, .008, .17), (0, .006, 0), wn, b, .002); B((.256, .006, .156), (0, .108, 0), pm("vel", (.07, .012, .016), .95), b, 0)
    B((.262, .100, .004), (0, .060, .0888), pm("wn3", (.075, .032, .016), .4, grime=.8), b, .001); [B((.270, .007, .009), (0, y, .0915), wn2, b, .002) for y in (.0105, .1105)]
    for sx in (-1, 1):
        for sz in (-1, 1): [B((.026, .016, .026), (sx * .1295, y, sz * .0795), BR, b, .003) for y in (.010, .112)]
        [B((.0132, .010, .012), (sx * .1343, .030 + i * .022, .0840), wn2, b, .001) for i in range(4)]
    [O(.007, (sx * .125, -.001, sz * .075), BR, b, (1, .7, 1)) for sx in (-1, 1) for sz in (-1, 1)]
    l = off(e, "bxLid", 0, .131, 0); B((.292, .020, .192), (0, 0, 0), wn2, l, .005); B((.270, .006, .170), (0, .009, 0), wn, l, .003)
    i_ = off(e, "bxInlay", 0, .143, 0); fr = lambda w, d, t, y, m: [B((w, .0022, t), (0, y, s * d / 2), m, i_, .0006) for s in (-1, 1)] + [B((t, .0022, d), (s * w / 2, y, 0), m, i_, .0006) for s in (-1, 1)]
    fr(.206, .116, .005, -.0008, BR); fr(.188, .098, .002, -.0008, BR); TR(.034, .0018, (0, -.0004, 0), BR, i_, "y"); TR(.0145, .0018, (0, -.0004, 0), BR, i_, "y"); LT([(.0075, -.001), (.0075, .0008), (.001, .0012)], (0, 0, 0), BK, i_)
    for k in range(12): a = k * pi / 6; B((.012 if k % 3 else .024, .0018, .0016), (.034 * 1.0 * cos(a) + (.010 if k % 3 else .016) * cos(a), -.0008, .034 * sin(a) + (.010 if k % 3 else .016) * sin(a)), BR, i_, .0004, (0, -a, 0))
    for k in range(4):
        m_ = off(e, f"bxSlat{k}", -.09 + k * .06, .06, .094); B((.050, .090, .0115), (0, 0, 0), (wn2, pm("wn4", (.21, .10, .043), .32, coat=.6, grime=.6))[k % 2], m_, .003); B((.036, .074, .0020), (0, 0, .0058), wn, m_, .001); LT([(.0085, 0), (.0085, .002), (.006, .0045), (.001, .006)], (0, .030, .0065), BR, m_, seg=18).rotation_euler = (pi / 2, 0, 0)
    n = off(e, "bxPlate", .36, .22, 0)   # what's inside is lit beside the box, not shut in it
    B((.247, .008, .147), (0, 0, 0), wn2, n, .002); [O(.0035, (sx * .114, .004, sz * .064), BR, n, (1, .6, 1), 12) for sx in (-1, 1) for sz in (-1, 1)]; B((.142, .030, .030), (.060, .016, .010), wn, n, .005); [B((.0035, .062, .012), (.015 - .0235 + j * .045, .030, .0275), BR, n, .001, (-.75, 0, 0)) for j in range(4)]
    r = off(e, "bxReel", .36, .36, 0); [RD((x, 0, 0), (x + .003, 0, 0), .028, BR, r, seg=30) for x in (-.0165, .0135)]; RD((-.0135, 0, 0), (.0135, 0, 0), .021, pm("ln", (.62, .56, .42), .8, bump=.6), r, seg=30); RD((.0165, 0, 0), (.023, 0, 0), .005, BR, r); B((.004, .040, .007), (.0235, .012, 0), BR, r, .001); RD((.0255, .030, 0), (.041, .030, 0), .0048, wn, r); [O(.0025, (.0170, .020 * cos(a), .020 * sin(a)), I_, r, seg=10) for a in (0, 2.1, 4.2)]
    # the bilge pump's door: hung from its top edge, swung open or shut
    wall = Matrix.Translation(V(3.16, 1.25, -.85)) @ Matrix.Rotation(-pi / 2, 4, "Z"); e = group("g_panel", "panel"); e.matrix_world = wall @ Matrix.Translation(V(0, -.39, .03))
    B((.44, .30, .018), (0, -.15, 0), ol, e, .006); B((.40, .26, .006), (0, -.15, .010), ol, e, .010); [B((.36, .012, .006), (0, y, .0135), ol, e, .003) for y in (-.045, -.255)]; bolts(e, [V(x, y, .0125) for x in (-.20, .20) for y in (-.020, -.15, -.280)], .0075, "iron")
    B((.215, .085, .004), (0, -.15, .0138), BR, e, .003); B((.205, .075, .002), (0, -.15, .0156), pm("npl", (.035, .038, .036), .4), e, .001); TX("BILGE", .029, (0, -.136, .0170), 0, gilt, e); TX("PUMP", .029, (0, -.166, .0170), 0, gilt, e); [RD((x, .002, -.004), (x + .06, .002, -.004), .008, I_, e) for x in (-.17, .11)]
    TB([(-.035, -.262, .012), (-.032, -.262, .034), (.032, -.262, .034), (.035, -.262, .012)], .0045, I_, e)
    # the thermostat under it: cream bakelite, brass screws
    e = group("g_th", "thermoB"); e.matrix_world = wall @ Matrix.Translation(V(.42, -.5, .03)); B((.250, .158, .018), (0, 0, -.001), cr, e, .009, (0, 0, 0)); B((.222, .100, .003), (0, 0, .0083), I_, e, .004); [LT([(.006, 0), (.006, .002), (.002, .003)], (sx * .112, sy * .067, .008), BR, e, seg=14).__setattr__("rotation_euler", (pi / 2, 0, 0)) for sx in (-1, 1) for sy in (-1, 1)]; TX("HEAT", .011, (0, .062, .0085), 0, BK, e)
    # the service panel on her console, and what's behind it
    e = at("cover", -.5, 1.02, -1.225); B((.322, .322, .012), (0, 0, 0), ol, e, .006); B((.262, .262, .005), (0, 0, .0072), ol, e, .012); [B((.15, .007, .004), (0, .055 - i * .018, .0105), BK, e, .002) for i in range(5)]; B((.12, .034, .003), (0, -.085, .0105), BR, e, .002); TX("SERVICE", .017, (0, -.085, .0124), 0, BK, e)
    e = at("consoleB", -.5, 1.37, -1.255); B((.302, .302, .010), (0, 0, 0), pm("cb", (.028, .032, .030), .5, grime=.8), e, .004); [B((.302, .010, .020), (0, s * .146, .008), I_, e, .003) for s in (-1, 1)]; [B((.010, .302, .020), (s * .146, 0, .008), I_, e, .003) for s in (-1, 1)]
    for k in range(9): x, y = -.085 + (k % 3) * .085, .085 - (k // 3) * .085; [B((.080, .005, .010), (x, y + s * .038, .009), CH, e, .002) for s in (-1, 1)]; [B((.005, .080, .010), (x + s * .038, y, .009), CH, e, .002) for s in (-1, 1)]
    # three lamps by the hatch, each in a brass cup
    for i, n_ in enumerate(("HAND", "HEAT", "WELD")):
        e = at(f"seal{i}", -.45, 1.42 - i * .14, 3.93, pi); LT([(.036, -.012), (.036, .000), (.031, .006), (.026, .006), (.026, -.002)], (0, 0, 0), BR, e, seg=32, cap=False).rotation_euler = (pi / 2, 0, 0); B((.27, .080, .010), (-.075 if 0 else -.095, 0, -.016), I_, e, .006); [LT([(.005, 0), (.005, .002), (.001, .003)], (x, 0, -.011), BR, e, seg=12).__setattr__("rotation_euler", (pi / 2, 0, 0)) for x in (-.218, .030 + .0 if 0 else .036)]; TX(n_, .034, (-.130, -.001, -.0105), 0, pm("sten2", (.72, .68, .56), .7), e)
    # the keypad's case: the keys and the little screen are live
    e = at("kpHouse", -1.92, 1.15, 3.95, pi); B((.214, .326, .034), (0, -.005, -.007), I_, e, .009); B((.176, .222, .003), (0, -.0430, .0098), BK, e, .003); B((.176, .056, .003), (0, .11, .0098), BK, e, .003)
    [B((.182, .004, .006), (0, y, .0115), BR, e, .0015) for y in (.0840, .1360)]; [B((.004, .056, .006), (s * .0890, .11, .0115), BR, e, .0015) for s in (-1, 1)]; [LT([(.0055, 0), (.0055, .002), (.002, .003)], (sx * .097, y, .0100), BR, e, seg=14).__setattr__("rotation_euler", (pi / 2, 0, 0)) for sx in (-1, 1) for y in (.148, -.158)]
    TB([(-.05, -.165, -.010), (-.055, -.20, -.014), (-.052, -.30, -.020)], .008, BK, e)
if __name__ == "__main__":
    reset(); bake.TEX[0] = sys.argv[1]; bpy.context.scene.world.node_tree.nodes["Background"].inputs[1].default_value = 0; pod.build(); bpy.context.view_layer.update()
    skip = {"lockerDoor"}      # it stands open whenever you can see what's inside
    for o in list(bpy.data.objects):
        o["occl"] = 1; r = o
        while r.parent: r = r.parent
        if r.get("node") in skip: o.hide_render = True
    bits(); bpy.context.view_layer.update(); tag(); say("built", len(bpy.data.objects))
    if "view" in sys.argv:
        for l in bpy.data.lights: l.color = {0: (1, .56, .22), 1: (.65, .85, .85), 2: (.20, .75, .9)}[max(range(3), key=lambda i: l.color[i])]; l.energy *= 2
        i = sys.argv.index("view"); out = sys.argv[i + 1]
        for v in sys.argv[i + 2:]: n, *p = v.split(","); p = list(map(float, p)); shot(f"{out}_{n}.png", (p[0], -p[2], p[1]), (p[3], -p[5], p[4]), p[6] if len(p) > 6 else 30, 560, 400, 16, 1.6, (.25, .27, .3), 1); say(n)
    else: bake.SHELL.clear(); bake.MIX[0] = True; export("bits", sys.argv[2], extra={}, **(dict(props=512, spp=8) if "quick" in sys.argv else dict(props=1024, spp=24)))
