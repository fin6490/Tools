"""The VALE security unit: porcelain plates over a black machine, a glass
vessel of specimens where its organs should be, and a slit for a face."""
from lib import *
import random

def materials(tag="", shell=(.78, .77, .73), trim=(.42, .012, .025), stain=None, rough=.24, coat=.55, visor=(1, .035, .06), grime=.85):
    n = lambda k: k + tag
    return dict(
        shell=mat(n("shell"), shell, rough, coat=coat, grime=grime, stain=stain),
        claw=mat(n("claw"), shell, .3, coat=.3, grime=1, stain=(.10, .006, .008)),
        ink=mat("ink" if sum(shell) > .6 else "inkL", (.03, .03, .032) if sum(shell) > .6 else (.5, .48, .42), .5),
        joint=mat("joint", (.018, .019, .022), .42, metal=.55, bump=.12, bscale=90), rubber=mat("rubberU", (.012, .012, .013), .72, bump=.25, bscale=140),
        steel=mat("steelU", (.52, .54, .56), .26, metal=1, grime=.5), trim=mat(n("trim"), trim, .3, coat=.6, grime=.6),
        glass=mat("glassU", (.86, .97, .95), .03, trans=1, ior=1.25, alpha=.05), visor=mat(n("visor"), (.02, 0, 0), .2, emit=visor, k=14),
        gloss=mat("gloss", (.006, .006, .008), .06, coat=1), cavity=mat("cavity", (.012, .013, .016), .6))

def jar_mat(i, col):
    """lit from below, dark at the rim: a glass of glowing water, not a lamp"""
    new = f"jar{i}" not in bpy.data.materials
    m = mat(f"jar{i}", tuple(c * .12 for c in col), .12, emit=tuple(c ** 1.5 for c in col), k=1, coat=1)
    if new:
        N, K = m.node_tree.nodes, m.node_tree.links; p = N["Principled BSDF"]
        lw = N.new("ShaderNodeLayerWeight"); lw.inputs[0].default_value = .35
        tc = N.new("ShaderNodeTexCoord"); sp = N.new("ShaderNodeSeparateXYZ"); K.new(tc.outputs["Object"], sp.inputs[0])
        g = N.new("ShaderNodeMapRange"); g.inputs[1].default_value = -.036; g.inputs[2].default_value = .036; g.inputs[3].default_value = 2.6; g.inputs[4].default_value = .35; K.new(sp.outputs[2], g.inputs[0])
        f = N.new("ShaderNodeMapRange"); f.inputs[1].default_value = .05; f.inputs[2].default_value = .75; f.inputs[3].default_value = 1; f.inputs[4].default_value = .08; K.new(lw.outputs["Facing"], f.inputs[0])
        mu = N.new("ShaderNodeMath"); mu.operation = "MULTIPLY"; K.new(g.outputs[0], mu.inputs[0]); K.new(f.outputs[0], mu.inputs[1]); K.new(mu.outputs[0], p.inputs["Emission Strength"])
    return m

def build(cols=3, col=(1, .22, .06), M=None, num="07"):
    M = M or materials(); root = empty("unit")
    sh, jo, ru, st, tr = M["shell"], M["joint"], M["rubber"], M["steel"], M["trim"]
    # ---- legs: long, slightly bent back at the knee ----
    for s in (-1, 1):
        x = .135 * s
        hip, knee, ank = Vector((x, .0, .98)), Vector((x * 1.12, -.045, .53)), Vector((x * 1.12, .045, .11))
        ball(f"hip{s}", .075, hip, jo, root); rod(f"th{s}", hip, knee, .042, jo, root)
        ball(f"kn{s}", .056, knee, st, root); rod(f"kax{s}", knee + Vector((-.066, 0, 0)), knee + Vector((.066, 0, 0)), .034, jo, root)
        rod(f"sh{s}", knee, ank, .034, jo, root)
        rod(f"pist{s}", hip + Vector((0, .055, -.1)), knee + Vector((0, .06, .02)), .013, st, root); rod(f"pis2{s}", knee + Vector((0, .06, -.03)), ank + Vector((0, .05, .08)), .012, st, root)
        # thigh plate: wraps the front and outside
        loft(f"thp{s}", [(.60, .062, .066, x * 1.09, -.028, 2.4), (.64, .078, .084, x * 1.08, -.026, 2.4), (.76, .09, .094, x * 1.04, -.016, 2.4), (.88, .092, .092, x, -.006, 2.4), (.925, .08, .08, x, 0, 2.4)], sh, root, seg=32, cap=False, solid=.012, bevel=.003, a0=radians(150), a1=radians(390), sub=1)
        # shin: a long blade of a guard
        loft(f"shp{s}", [(.12, .05, .058, x * 1.12, .028, 2.3), (.17, .062, .07, x * 1.12, .02, 2.3), (.30, .07, .082, x * 1.12, .002, 2.3), (.42, .073, .084, x * 1.12, -.022, 2.3), (.485, .058, .068, x * 1.12, -.042, 2.3)], sh, root, seg=32, cap=False, solid=.012, bevel=.003, a0=radians(165), a1=radians(375), sub=1)
        loft(f"kcap{s}", [(-.052, .02, .012, 0, 0), (-.03, .05, .026, 0, 0), (.01, .056, .03, 0, 0), (.045, .036, .02, 0, 0), (.058, .012, .008, 0, 0)], sh, root, seg=24, loc=knee + Vector((0, -.058, .0)), sub=1)
        seam(f"ts{s}", (.70, .0848, .0898, x * 1.06, -.0205, 2.4), M["cavity"], root, seg=40, k=1.004, a0=radians(150), a1=radians(390)); seam(f"ss{s}", (.215, .0655, .0755, x * 1.12, .0145, 2.3), M["cavity"], root, seg=40, k=1.005, a0=radians(165), a1=radians(375))
        for q in (-1, 1): ball(f"scr{s}{q}", .0055, (x * 1.09 + q * .052, -.088, .655), st, root, seg=10)
        # foot: heel, sole and a two-part toe
        loft(f"foot{s}", [(.0, .062, .125, x * 1.12, -.035, 3), (.026, .064, .128, x * 1.12, -.035, 3), (.055, .054, .10, x * 1.12, -.015, 2.6), (.088, .036, .05, x * 1.12, .03, 2.2)], sh, root, seg=32, sub=1)
        box(f"sole{s}", (.135, .27, .02), (x * 1.12, -.035, .008), ru, root, .008); ball(f"ankle{s}", .042, ank, jo, root)
    # ---- pelvis and waist ----
    pelvis = loft("pelvis", [(.90, .05, .06, 0, 0, 2.2), (.935, .115, .095, 0, 0, 2.4), (.99, .165, .118, 0, 0, 2.6), (1.035, .158, .115, 0, 0, 2.6), (1.055, .12, .09, 0, 0, 2.4)], sh, root, seg=40, sub=1)
    for i in range(5): loft(f"waist{i}", [(-.014, .092, .076), (0, .104, .086), (.014, .092, .076)], ru, root, seg=28, loc=(0, .008, 1.068 + i * .026), sub=1)
    for s in (-1, 1): rod(f"wp{s}", (.11 * s, .03, 1.03), (.135 * s, .035, 1.22), .013, st, root)
    # ---- ribcage: an open barrel, plates round the back and sides ----
    W = .235 if cols == 3 else .275
    front = radians(-90)
    gap = radians(62)
    body = [(1.185, W * .62, .118, 0, .012, 2.5), (1.215, W * .82, .148, 0, .01, 2.6), (1.30, W * .98, .172, 0, .006, 2.8), (1.45, W * 1.06, .184, 0, .004, 2.9), (1.56, W * 1.05, .176, 0, .008, 2.8), (1.635, W * .84, .142, 0, .014, 2.5), (1.665, W * .52, .10, 0, .018, 2.3)]
    loft("back", body, sh, root, seg=56, cap=False, solid=.018, bevel=.004, a0=front + gap, a1=front + 2 * pi - gap, sub=1)
    loft("core", [(z, rx * .9, ry * .88, cx, cy, p) for z, rx, ry, cx, cy, p in body], M["cavity"], root, seg=48, cap=True, sub=1)
    # the frame round the vessel, and the collar over it
    zc, hw, hh = 1.425, W * .78, .185
    fr = [];  n = 28
    for i in range(n):
        a = 2 * pi * i / n; c, s_ = cos(a), sin(a); fr.append((hw * math.copysign(abs(c) ** .52, c), -.168 - .012 * (1 - abs(c)), zc + hh * math.copysign(abs(s_) ** .52, s_)))
    tube("frame", fr, .017, st, root, res=2, cyclic=True, bres=3); tube("gasket", [(x * .95, y - .004, zc + (z - zc) * .95) for x, y, z in fr], .009, ru, root, res=2, cyclic=True, bres=2)
    for sx in (-1, 1):
        for sz in (-1, 1): rod(f"bolt{sx}{sz}", (hw * .9 * sx, -.17, zc + hh * .92 * sz), (hw * .9 * sx, -.194, zc + hh * .92 * sz), .012, st, root, seg=6)
    # the specimens: jars on racks, lit from inside
    rack = empty("rack", (0, -.128, zc), root); pitch = hw * 1.72 / cols
    for r in range(3):
        z = (1 - r) * .112
        box(f"shelf{r}", (hw * 1.8, .06, .008), (0, .004, z - .05), st, rack, .002)
        for c in range(cols):
            x = (c - (cols - 1) / 2) * pitch; jr = min(.036, pitch * .4)
            rod(f"cap{c}{r}", (x, 0, z + .036), (x, 0, z + .05), jr * .92, jo, rack, seg=20); rod(f"base{c}{r}", (x, 0, z - .045), (x, 0, z - .036), jr * .92, jo, rack, seg=20)
            j = loft(f"jar_{c}_{r}", [(-.036, jr * .82, jr * .82), (-.028, jr, jr), (.028, jr, jr), (.036, jr * .82, jr * .82)], jar_mat("", col), rack, seg=20, loc=(x, 0, z)); j["node"] = f"jar{c}_{r}"
            # something curled up inside: a dark shape against the glow
            f = 1 if (c * 2 + r) % 3 else -1
            for q in range(9):  # a curled tail, tapering up to a heavy head
                t_ = q / 8; a = -2.3 + t_ * 3.9; rr = jr * (.50 - .06 * t_)
                ball(f"th{c}{r}{q}", .0035 + .0085 * t_ ** 1.5, (x + f * rr * cos(a) * .8, -jr * .93, z - .002 + rr * sin(a) * 1.05), M["cavity"], rack, scale=(1, .35, 1), seg=8)
    # curved glass over the lot
    V = []; F = []; gx, gz = 12, 8
    for i in range(gz + 1):
        for k in range(gx + 1):
            u, v = k / gx * 2 - 1, i / gz * 2 - 1; V.append((hw * .97 * u, -.17 - .038 * (1 - u * u) * (1 - v ** 4), zc + hh * .97 * v))
    for i in range(gz):
        for k in range(gx): a = i * (gx + 1) + k; F.append((a, a + 1, a + gx + 2, a + gx + 1))
    finish(mesh("vessel", V, F, root), M["glass"], solid=.003)
    # collar and sternum trim
    loft("collar", [(1.63, W * .68, .118, 0, .008, 2.4), (1.655, W * .74, .13, 0, .006, 2.4), (1.685, W * .56, .108, 0, .01, 2.3), (1.70, W * .38, .08, 0, .014, 2.2)], sh, root, seg=44, sub=1)
    box("stripe", (hw * 1.2, .012, .026), (0, -.187, 1.222), tr, root, .005)
    text("mark", "VALE", .052, (0, -.3, 1.0), (radians(90), 0, 0), M["ink"], root, pelvis)
    # ---- the neck and the spine cable ----
    for i in range(4): loft(f"neck{i}", [(-.012, .05, .05), (0, .058, .058), (.012, .05, .05)], ru, root, seg=28, loc=(0, .012, 1.712 + i * .022), sub=1)
    for s in (-1, 1): tube(f"nh{s}", [(.05 * s, .05, 1.69), (.085 * s, .085, 1.77), (.05 * s, .085, 1.86)], .011, ru, root)
    for i in range(7): box(f"vert{i}", (.05 - i * .002, .035, .034), (0, .195 - abs(i - 3) * .006, 1.24 + i * .062), jo, root, .008)
    tube("spine", [(0, .2, 1.5), (0, .27, 1.72), (0, .30, 2.1), (.03, .27, 2.6), (0, .22, 3.2)], .027, ru, root, res=8)
    for s in (-1, 1): tube(f"feed{s}", [(.07 * s, .18, 1.36), (.12 * s, .27, 1.62), (.05 * s, .32, 2.0), (.02 * s, .29, 2.6), (.03 * s, .24, 3.2)], .012, ru if s < 0 else tr, root, res=7)
    # ---- the head: a long smooth skull with no features but the slit ----
    head = empty("head", (0, .0, 1.80), root); head["node"] = "head"
    skull = [(-.055, .045, .055, 0, .0, 2.2), (-.03, .072, .088, 0, -.012, 2.3), (.03, .096, .118, 0, -.016, 2.4), (.10, .108, .132, 0, -.008, 2.4), (.165, .102, .126, 0, .004, 2.3), (.215, .072, .092, 0, .014, 2.2), (.238, .03, .04, 0, .018, 2)]
    loft("skull", skull, sh, head, seg=44, sub=1)
    # the face plate, black glass, set into the front; the slit burns through it
    fa0, fa1 = radians(-162), radians(-18)
    loft("plate", [(z, rx * 1.012 + .002, ry * 1.012 + .002, cx, cy, p) for z, rx, ry, cx, cy, p in [(.022, .092, .1135, 0, -.0158, 2.4), (.036, .098, .12, 0, -.0158, 2.4), (.06, .102, .1255, 0, -.0135, 2.4), (.10, .1082, .1322, 0, -.008, 2.4), (.128, .1076, .1315, 0, -.004, 2.4)]], M["gloss"], head, seg=40, cap=False, a0=fa0, a1=fa1, solid=.004)
    loft("visor", [(z, rx * 1.03 + .003, ry * 1.03 + .003, cx, cy, p) for z, rx, ry, cx, cy, p in [(.060, .102, .1255, 0, -.0135, 2.4), (.071, .1040, .1275, 0, -.0118, 2.4)]], M["visor"], head, seg=40, cap=False, a0=radians(-152), a1=radians(-28))["node"] = "visor"
    loft("brow", [(z, rx * k + .003, ry * k + .004, cx, cy, p) for z, rx, ry, cx, cy, p, k in [(.094, .1072, .1312, 0, -.0092, 2.4, 1.075), (.102, .108, .132, 0, -.008, 2.4, 1.085), (.128, .1076, .1315, 0, -.004, 2.4, 1.045), (.158, .1035, .1275, 0, .003, 2.35, 1.0)]], sh, head, seg=40, cap=False, a0=radians(-168), a1=radians(-12), solid=.006, sub=1)
    for s in (-1, 1):
        rod(f"ear{s}", (.098 * s, .01, .085), (.121 * s, .01, .085), .034, jo, head); rod(f"ear2{s}", (.118 * s, .01, .085), (.127 * s, .01, .085), .02, tr, head)
        box(f"seam{s}", (.004, .16, .004), (.045 * s, .0, .214), jo, head, .001, rot=(radians(-8), 0, 0))
    box("vent", (.052, .02, .008), (0, -.096, -.018), jo, head, .003); box("vent2", (.044, .02, .008), (0, -.09, -.034), jo, head, .003)
    rod("ant", (.085, .04, .17), (.098, .055, .33), .0035, st, head, seg=8, bevel=0); ball("tip", .009, (.098, .055, .334), jar_mat("tip", col), head)["node"] = "tip"
    pads = {}; arms = {}
    # ---- arms: long, ending in three-fingered clamps ----
    for s, nm in ((-1, "armR"), (1, "armL")):
        A = empty(nm, (W * 1.12 * s, .012, 1.575), root); A["node"] = nm; out = .055 * s
        ball(f"sj{s}", .066, (0, 0, 0), jo, A); rod(f"sax{s}", (-.05 * s, 0, 0), (.075 * s, 0, 0), .03, st, A)
        pads[s] = loft(f"pad{s}", [(-.085, .066, .082, .034 * s, 0, 2.3), (-.05, .083, .1, .032 * s, 0, 2.4), (.01, .088, .106, .026 * s, 0, 2.4), (.06, .07, .086, .014 * s, 0, 2.3), (.088, .034, .045, .004 * s, 0, 2)], sh, A, seg=36, sub=1, cap=False, solid=.012)
        loft(f"padt{s}", [(-.03, .0885, .1055, .0305 * s, 0, 2.4), (-.012, .0895, .1068, .029 * s, 0, 2.4)], tr, A, seg=36, cap=False, solid=-.003)
        el, wr = Vector((out * 1.25, .03, -.335)), Vector((out * 1.35, -.045, -.665))
        rod(f"ua{s}", (.02 * s, 0, 0), el, .034, jo, A); ball(f"el{s}", .046, el, st, A); rod(f"elx{s}", el + Vector((-.052, 0, 0)), el + Vector((.052, 0, 0)), .027, jo, A)
        for k in range(4): loft(f"bel{s}{k}", [(-.012, .04, .04), (0, .048, .048), (.012, .04, .04)], ru, A, seg=24, loc=Vector((.02 * s, 0, 0)).lerp(el, .42 + k * .09), sub=1)
        rod(f"fa{s}", el, wr, .028, jo, A); rod(f"fp{s}", el + Vector((0, .04, -.04)), wr + Vector((0, .035, .08)), .010, st, A)
        ax = (wr - el).normalized(); q = Vector((0, 0, 1)).rotation_difference(-ax)
        g = loft(f"gaunt{s}", [(-.13, .04, .044, 0, 0, 2.3), (-.10, .052, .058, 0, 0, 2.4), (.02, .064, .07, 0, 0, 2.5), (.10, .062, .068, 0, 0, 2.5), (.135, .046, .05, 0, 0, 2.3)], M["claw"], A, seg=32, cap=False, solid=.01, bevel=.003, sub=1, loc=el.lerp(wr, .52)); g.rotation_mode = "QUATERNION"; g.rotation_quaternion = q
        ball(f"wr{s}", .036, wr, jo, A)
        palm = wr + ax * .055; ball(f"palm{s}", .04, palm, jo, A, scale=(1, .8, 1.15))
        for k, (dx, dy) in enumerate(((-.026, -.022), (.026, -.022), (0, .03))):
            a = palm + Vector((dx, dy, -.02)); b = a + Vector((dx * 1.1, dy * 1.1, -.055)); c = b + Vector((-dx * .5, -dy * .5, -.06))
            rod(f"f{s}{k}", a, b, .0115, st, A, seg=12); ball(f"fk{s}{k}", .0135, b, jo, A, seg=14); rod(f"ff{s}{k}", b, c, .0105, M["claw"], A, r2=.004, seg=12)
        tube(f"ah{s}", [(-.02 * s, .06, .02), (out * .9, .085, -.16), el + Vector((0, .065, 0)), wr + Vector((0, .04, .14))], .009, ru, A)
        if s > 0: text("num", num, .05, (.036, -.2, -.052), (radians(90), 0, 0), M["ink"], A, pads[1])
        A.rotation_euler = (radians(-5), radians(-3) * s, 0); arms[nm] = A
    root["W"] = W; build.parts = dict(root=root, head=head, W=W, M=M, **arms)
    return root

# ---- who they are ----
WR = lambda s: Vector((.055 * 1.35 * s, -.045, -.665)); EL = lambda s: Vector((.055 * 1.25 * s, .03, -.335))
def P(k): return build.parts[k]
def brass(): return mat("brassU", (.72, .48, .18), .22, metal=1, grime=.5)
def coat_mat(n, c): return mat(n, c, .85, bump=.2, bscale=200, grime=.4)
def tails(m, z0=.42, w=.26, open_=62, trim=None):
    """a long coat, open at the front"""
    r = P("root"); a0 = radians(-90 + open_); rr = [(z0, w * 1.12, .24, 0, .03, 2.2), (.62, w, .21, 0, .03, 2.2), (.86, w * .84, .165, 0, .02, 2.3), (1.03, w * .74, .135, 0, .01, 2.4), (1.12, w * .68, .125, 0, .01, 2.4)]
    loft("tails", rr, m, r, seg=48, cap=False, a0=a0, a1=a0 + radians(360 - 2 * open_), solid=.012, sub=1)
    if trim: [tube("te", [(x * cos(a0 if s_ > 0 else a0 + radians(360 - 2 * open_)) * 1.0 + cx, y * sin(a0) + cy - .004, z) for z, x, y, cx, cy, _ in rr], .009, trim, r, res=3) for s_ in (-1, 1)]
def lens(parent, loc, r, col, k=5):
    x, y, z = loc; rod("ln", (x, y + .05, z), (x, y - .035, z), r, P("M")["joint"], parent, seg=18); rod("lr", (x, y - .03, z), (x, y - .042, z), r * 1.12, P("M")["steel"], parent, seg=18); ball("lg", r * .82, (x, y - .034, z), mat("lens%d%d%d" % tuple(int(c * 9) for c in col), (.01, .01, .01), .05, emit=col, k=k), parent, scale=(1, .35, 1), seg=14)

def orderly():
    build(3, num="07", M=materials("orderly")); r = P("root"); a = P("armL")
    box("cb", (.012, .20, .29), WR(1) + Vector((.05, -.07, -.02)), mat("board", (.16, .09, .045), .6), a, .006); box("cp", (.006, .17, .24), WR(1) + Vector((.06, -.07, -.03)), mat("paperU", (.72, .69, .58), .95), a, .001)
    m = mat("crossU", (.42, .012, .025), .3, coat=.6); box("x1", (.05, .012, .016), (-.12, -.150, 1.655), m, r, .002); box("x2", (.016, .012, .05), (-.12, -.150, 1.655), m, r, .002)
def scrubber():
    build(3, num="22", M=materials("scrub", (.60, .66, .42), (.55, .36, .02), stain=(.20, .17, .06))); r = P("root"); M = P("M"); y = mat("drum", (.55, .36, .02), .35, coat=.4, grime=1)
    for s in (-1, 1): loft("dr", [(1.10, .05, .05), (1.13, .085, .085), (1.55, .085, .085), (1.60, .05, .05), (1.63, .025, .025)], y, r, seg=24, sub=1, loc=(.10 * s, .27, 0)); [loft("ds", [(z, .088, .088), (z + .02, .088, .088)], M["steel"], r, seg=24, cap=False, loc=(.10 * s, .27, 0)) for z in (1.2, 1.44)]
    a = P("armR"); w = WR(-1); tube("hs", [(.12, .25, .02), (-.15, .26, -.2), (-.16, .12, -.5), w + Vector((0, .02, .02))], .016, M["rubber"], a); rod("lance", w + Vector((0, .12, -.03)), w + Vector((0, -.42, -.10)), .014, M["steel"], a); loft("noz", [(0, .05, .05), (.05, .02, .02)], y, a, seg=18, loc=w + Vector((0, -.44, -.13)), cap=False, solid=.004)
    h = P("head"); [rod("flt", (.062 * s, -.085, -.01), (.085 * s, -.15, -.035), .036, M["joint"], h) for s in (-1, 1)]; [rod("flc", (.085 * s, -.15, -.035), (.087 * s, -.157, -.037), .030, y, h) for s in (-1, 1)]
def sentry():
    build(3, num="34", M=materials("sentry", (.50, .53, .55), (.42, .012, .025))); M = P("M"); dk = mat("armour", (.05, .055, .062), .35, coat=.3, grime=.9)
    for s, n in ((-1, "armR"), (1, "armL")): loft("bp", [(-.10, .10, .13, .05 * s, 0, 3), (-.02, .115, .15, .045 * s, 0, 3), (.08, .10, .13, .03 * s, 0, 3), (.13, .05, .07, .015 * s, 0, 2.4)], dk, P(n), seg=32, sub=1); box("bs", (.014, .2, .03), (.158 * s, 0, .0), M["trim"], P(n), .004)
    a = P("armL"); c = WR(1) + Vector((.05, -.09, .16)); V = []; F = []; nx, nz = 10, 14
    for j in range(nz + 1):
        for i in range(nx + 1): u, v = i / nx * 2 - 1, j / nz * 2 - 1; V.append((.05 - .07 * u * u, u * .24 * (1 - .12 * v ** 4), v * .46 * (1 - .10 * u ** 4)))
    for j in range(nz):
        for i in range(nx): k = j * (nx + 1) + i; F.append((k, k + 1, k + nx + 2, k + nx + 1))
    o = mesh("shield", V, F, a); o.location = c; finish(o, dk, solid=.018, bevel=.004); o.rotation_euler = (0, 0, radians(-62)); t = text("tx", "VALE", .11, (0, 0, 0), (0, 0, 0), M["ink"] if 0 else mat("inkL", (.5, .48, .42), .5), o); t.location = (.054, 0, .2); t.rotation_euler = (radians(90), 0, radians(90)); box("vw", (.02, .2, .06), (.045, 0, .33), M["gloss"], o, .008)
    b = P("armR"); w = WR(-1); rod("bat", w + Vector((0, .10, -.10)), w + Vector((0, -.5, -.10)), .017, dk, b); [rod("bt", w + Vector((0, -.26 - i * .06, -.10)), w + Vector((0, -.275 - i * .06, -.10)), .021, mat("arc", (0, 0, 0), .2, emit=(.2, .6, 1), k=9), b, seg=14) for i in range(4)]
    h = P("head"); box("crest", (.03, .24, .05), (0, .01, .245), dk, h, .014)
def custodian():
    build(3, num="51", M=materials("cust", (.44, .40, .33), (.18, .09, .30), grime=1, rough=.4, coat=.2)); r = P("root"); M = P("M"); cd = mat("cardU", (.30, .19, .10), .9, grime=.9)
    for i, (w, h, x) in enumerate(((.40, .24, 0), (.36, .20, .03), (.30, .22, -.03))): z = 1.18 + (0, .25, .46)[i]; box("fb", (w, .26, h), (x, .35, z), cd, r, .01, rot=(0, 0, .06 * (i - 1))); box("fl", (.12, .005, .06), (x, .483, z), mat("paperU", (.72, .69, .58), .95), r, .001)
    for s in (-1, 1): tube("st", [(.17 * s, -.12, 1.60), (.18 * s, .10, 1.72), (.17 * s, .49, 1.62), (.17 * s, .49, 1.12), (.16 * s, .1, 1.10)], .012, mat("strap", (.09, .05, .025), .7), r)
    a = P("armR"); w = WR(-1); tube("ring", [(w.x + .06 * cos(t * pi / 4), w.y - .02, w.z - .17 + .06 * sin(t * pi / 4)) for t in range(8)], .005, brass(), a, cyclic=True); [rod("key", w + Vector((-.03 + i * .02, -.02, -.22)), w + Vector((-.05 + i * .035, -.03, -.33 - .02 * (i % 2))), .005, brass(), a, seg=8) for i in range(4)]
    h = P("head"); lens(h, (.055, -.13, .062), .036, (1, .55, .15), 9); r.rotation_euler = (0, 0, 0)
def curator():
    build(4, num="01", M=materials("cur", (.80, .79, .75), (.42, .012, .025), stain=(.12, .006, .008))); r = P("root"); M = P("M"); bl = coat_mat("ccoat", (.012, .012, .016)); tails(bl, .30, .33, 40, M["trim"])
    a0 = radians(-30); loft("col", [(1.66, .24, .17, 0, .03, 2.2), (1.74, .23, .19, 0, .05, 2.2), (1.86, .25, .235, 0, .09, 2.2), (1.98, .30, .27, 0, .13, 2.2)], bl, r, seg=40, cap=False, a0=a0, a1=a0 + radians(240), solid=.012, sub=1)
    for s in (-1, 1):   # two more arms, thin, over the shoulders, with hooks
        p = [Vector(v) for v in ((.12 * s, .22, 1.52), (.42 * s, .34, 2.06), (.56 * s, -.12, 2.12), (.40 * s, -.40, 1.80))]
        for i in range(3): rod("xa", p[i], p[i + 1], .022 - i * .004, M["joint"], r); ball("xj", .036 - i * .006, p[i + 1], M["steel"], r)
        for k in range(3): a = k * 2.1 + .4; q = p[3]; tube("hk", [q, q + Vector((.05 * cos(a), -.05, .05 * sin(a) - .04)), q + Vector((.055 * cos(a), -.10, .055 * sin(a) - .12)), q + Vector((.012 * cos(a), -.10, -.17))], .0065, M["steel"], r)
    h = P("head"); [lens(h, (x, -.135, z), rr, (1, .03, .05), 9) for x, z, rr in ((-.05, .15, .020), (0, .165, .024), (.05, .15, .020))]
def warden():
    build(3, num="60", M=materials("ward", (.56, .68, .76), (.03, .22, .40), visor=(.25, .75, 1))); r = P("root"); M = P("M"); ice = mat("iceU", (.66, .80, .88), .16, bump=.4, bscale=40, coat=.8)
    for s, n in ((-1, "armR"), (1, "armL")):
        a = P(n); rod("cy", (.03 * s, .09, .02), (.03 * s, .09, .30), .06, mat("cool", (.05, .20, .34), .3, coat=.5, grime=.7), a); ball("ct", .06, (.03 * s, .09, .30), M["steel"], a); [rod("ic", (.03 * s + x, y, -.085), (.03 * s + x, y, -.085 - L), .013, ice, a, r2=.001, seg=8, bevel=0) for x, y, L in ((-.05, -.05, .10), (-.02, -.09, .16), (.02, -.09, .11), (.05, -.04, .14), (.06, .02, .09))]
        for i in range(5): w = WR(s); rod("ic2", w + Vector((-.04 + i * .02, -.03, .05)), w + Vector((-.045 + i * .023, -.045, -.04 - .03 * (i % 3))), .009, ice, a, r2=.001, seg=8, bevel=0)
    for i in range(7): x = -.09 + i * .03; h_ = .05 + .05 * ((i * 5) % 3); rod("ib", (x, -.105, .012), (x, -.11, .012 - h_), .010, ice, P("head"), r2=.001, seg=8, bevel=0)
    tube("ch", [(-.05, .08, 1.9), (-.2, .22, 1.95), (-.27, .12, 1.8)], .018, M["rubber"], r); tube("ch", [(.05, .08, 1.9), (.2, .22, 1.95), (.27, .12, 1.8)], .018, M["rubber"], r)
def pruner():
    build(3, num="66", M=materials("prun", (.66, .72, .66), (.03, .30, .22), stain=(.24, .11, .02), visor=(1, .42, .06))); M = P("M"); r = P("root")
    for s, n in ((-1, "armR"), (1, "armL")):
        a = P(n); w = WR(s) + Vector((0, -.01, -.08))
        for q in (-1, 1):
            V = [(0, 0, 0), (.035 * q, 0, -.03), (.06 * q, 0, -.20), (.035 * q, 0, -.36), (.004 * q, 0, -.44), (.004 * q, 0, -.10)]; n_ = len(V); V2 = [(x, -.005, z) for x, _, z in V] + [(x, .005, z) for x, _, z in V]; F = [tuple(range(n_)), tuple(reversed(range(n_, 2 * n_)))] + [(i, i + n_, (i + 1) % n_ + n_, (i + 1) % n_) for i in range(n_)]
            o = mesh("blade", V2, F, a); o.location = w; o.rotation_euler = (radians(18), radians(9) * q, 0); finish(o, M["steel"], bevel=.0035)
        rod("pv", w + Vector((0, -.02, -.07)), w + Vector((0, .02, -.07)), .02, brass(), a)
    for i in range(7): t = radians(-150 + i * 20); ball("egg", .045, (.175 * cos(t), .135 * sin(t), .955), mat("eggU", (.7, .27, .06), .2, coat=1, emit=None, sss=.0), r, scale=(1, 1, 1.35), seg=14)
def handler():
    build(4, num="73", M=materials("hand", (.62, .64, .50), (.62, .40, .02), visor=(.6, 1, .1), stain=(.10, .13, .02))); M = P("M"); h = P("head"); r = P("root")
    for i in range(9): t = radians(-170 + i * 20); tube("cg", [(.135 * cos(t), .155 * sin(t) - .01, -.05), (.145 * cos(t), .165 * sin(t) - .01, .10), (.075 * cos(t), .09 * sin(t), .235)], .0065, M["steel"], h, res=5)
    for z, q in ((-.04, .137), (.09, .147), (.18, .118)): tube("cr", [(q * cos(radians(t)), (q + .02) * sin(radians(t)) - .01, z) for t in range(-180, 1, 30)], .008, M["steel"], h, res=3)
    a = P("armR"); w = WR(-1); rod("pole", w + Vector((0, .35, .10)), w + Vector((0, -1.0, -.12)), .014, M["trim"], a); c = w + Vector((0, -1.12, -.14)); tube("loop", [c + Vector((.12 * cos(t * pi / 4), .12 * sin(t * pi / 4), .0)) for t in range(8)], .006, M["steel"], a, cyclic=True)
    for s in (-1, 1): [box("hz", (.012, .05, .16), (.31 * s, -.02 + i * .07, 1.42), M["trim"], r, .004, rot=(radians(30), 0, 0)) for i in range(2)]
def assayer():
    build(4, num="80", M=materials("assa", (.60, .57, .46), (.26, .14, .03), rough=.35)); M = P("M"); h = P("head"); r = P("root")
    [lens(h, v, rr, c, 7) for v, rr, c in (((-.055, -.135, .066), .040, (1, .75, .3)), ((.05, -.145, .066), .032, (.3, .9, 1)), ((.085, -.10, .135), .022, (1, .1, .1)), ((0, -.14, .145), .022, (.5, 1, .3)))]
    a = P("armL"); w = WR(1); t = w + Vector((0, -.06, -.12)); rod("bm", t + Vector((-.16, 0, 0)), t + Vector((.16, 0, 0)), .007, brass(), a)
    for s in (-1, 1): e = t + Vector((.155 * s, 0, 0)); [tube("sc", [e, e + Vector((.05 * cos(q), .05 * sin(q), -.17))], .002, brass(), a, bres=1) for q in (0, 2.1, 4.2)]; loft("pan", [(0, .02, .02), (.012, .05, .05), (.022, .062, .062)], brass(), a, seg=20, loc=e + Vector((0, 0, -.19)), cap=False, solid=.003)
    for i in range(6): q = radians(-140 + i * 20); rod("vl", (.185 * cos(q), .145 * sin(q), .90), (.185 * cos(q), .145 * sin(q), .99), .021, mat("vialU%d" % (i % 3), ((.02, .25, .2), (.35, .03, .03), (.45, .34, .05))[i % 3], .08, coat=1), r, seg=14); rod("vc", (.185 * cos(q), .145 * sin(q), .99), (.185 * cos(q), .145 * sin(q), 1.01), .017, brass(), r, seg=12)
def gardener():
    build(4, num="02", M=materials("gard", (.60, .66, .56), (.03, .26, .16), stain=(.05, .10, .02), visor=(.35, 1, .25))); r = P("root"); M = P("M"); h = P("head"); q = random.Random(8); bark = mat("bark", (.085, .05, .028), .85, bump=.5, bscale=70, grime=.6); leaf = mat("leafU", (.035, .16, .03), .4, coat=.2)
    def leaves(par, p, n, sp, sz):
        for _ in range(n):
            o = mesh("lf", [(0, 0, 0), (.3, .4, .08), (0, 1, 0), (-.3, .4, .08)], [(0, 1, 2), (0, 2, 3)], par); finish(o, leaf, smooth=False, solid=.03); s = sz * q.uniform(.7, 1.3); o.scale = (s, s, s); o.location = Vector(p) + Vector((q.uniform(-sp, sp), q.uniform(-sp, sp), q.uniform(-sp, sp))); o.rotation_euler = (q.uniform(-1, 1), q.uniform(-1, 1), q.uniform(0, 6.28))
    for i in range(9):   # a crown of branches out of the skull
        a = radians(-10 + i * 25); b = Vector((.07 * cos(a), .06 * sin(a) + .02, .19)); t = b + Vector((.22 * cos(a), .16 * sin(a) + .05, .26 + .08 * (i % 3))); m = (b + t) / 2 + Vector((q.uniform(-.05, .05), 0, .03)); tube("br", [b, m, t], .013, bark, h); tube("tw", [m, m + Vector((.10 * cos(a + .8), .1 * sin(a + .8), .11))], .007, bark, h); leaves(h, t, 5, .05, .075); leaves(h, m, 2, .04, .06)
    for i in range(10):   # roots through the plates
        s = -1 if i % 2 else 1; z = 1.62 - i * .02; x = .24 * s; tube("rt", [(x * .7, -.12, z), (x * 1.18, -.16 + .02 * i, z - .22), (x * (1.0 - .04 * i), -.20, z - .46), (x * .8, -.10, z - .72 - .05 * (i % 4)), (x * .7 + .03 * i * s, -.02, .30)], .012 - .0006 * i, bark, r)
    leaves(r, (-.3, -.1, 1.68), 9, .10, .07); leaves(r, (.3, -.1, 1.68), 9, .10, .07); leaves(r, (0, .22, 1.62), 8, .16, .08); tails(coat_mat("apron", (.05, .09, .05)), .45, .31, 60)
    for s in (-1, 1): b = Vector((.16 * s, .2, 1.5)); c = Vector((.50 * s, .26, 1.85)); d = Vector((.62 * s, -.2, 1.62)); rod("xa", b, c, .026, bark, r); ball("xj", .036, c, bark, r); rod("xb", c, d, .02, bark, r, r2=.014); [tube("tn", [d, d + Vector((.04 * (k - 1), -.09, -.05)), d + Vector((.055 * (k - 1), -.13, -.17))], .008, M["steel"], r) for k in range(3)]
IV = dict(shell=(.74, .66, .50))
def accountant():
    build(4, num="85", M=materials("acct", (.66, .57, .40), (.03, .22, .09), visor=(.3, 1, .3))); M = P("M"); h = P("head"); r = P("root"); bl = coat_mat("wc", (.03, .055, .04)); tails(bl, .80, .27, 25)
    loft("shade", [(.128, .118, .19, 0, -.045, 2.1), (.135, .112, .145, 0, -.012, 2.2)], mat("shade", (.02, .20, .07), .1, coat=1), h, seg=36, cap=False, a0=radians(-178), a1=radians(-2), solid=.004); loft("band", [(.128, .1125, .137, 0, -.004, 2.4), (.15, .1115, .136, 0, 0, 2.4)], mat("blk", (.015, .015, .018), .6), h, seg=36, cap=False)
    a = P("armL"); w = WR(1); box("led", (.05, .27, .36), w + Vector((.045, -.05, -.04)), mat("ledger", (.16, .02, .025), .6, grime=.6), a, .008); box("ldp", (.036, .26, .345), w + Vector((.045, -.056, -.04)), mat("paperU", (.72, .69, .58), .95), a, .002)
    tube("tape", [(.12, -.2, 1.22), (.13, -.23, 1.05), (.09, -.20, .8), (.14, -.24, .6), (.06, -.30, .3), (.12, -.42, .04), (.2, -.6, .015)], .012, mat("paperU", (.72, .69, .58), .95), r).data.extrude = .018
def linesman():
    build(4, num="88", M=materials("line", (.56, .50, .40), (.62, .28, .02), visor=(.3, .85, 1))); M = P("M"); r = P("root"); h = P("head"); cer = mat("ceram", (.34, .13, .06), .12, coat=1)
    loft("hat", [(.13, .155, .185, 0, -.01, 2.1), (.142, .15, .18, 0, -.01, 2.1), (.15, .122, .148, 0, 0, 2.1), (.21, .112, .135, 0, .005, 2.1), (.265, .07, .085, 0, .01, 2.1), (.28, .02, .03, 0, .01, 2)], M["trim"], h, seg=36, sub=1)
    for s, n in ((-1, "armR"), (1, "armL")):
        for i in range(4): loft("ins", [(0, .05, .05), (.014, .072 - .009 * i, .072 - .009 * i), (.03, .036, .036)], cer, P(n), seg=24, loc=(.02 * s, 0, .08 + i * .034), sub=1)
        rod("tm", (.02 * s, 0, .2), (.02 * s, 0, .27), .012, brass(), P(n)); tube("arc", [(.02 * s, 0, .27), (.10 * s, .06, .42), (-.10 * s, .16, .60)], .012, M["rubber"], P(n))
    for i in range(5): tube("coil", [((.30 + .012 * i) * cos(t * pi / 5) * .9 + .02, .18 * sin(t * pi / 5) + .02, 1.40 + .33 * cos(t * pi / 5 + .4) * -.8 + i * .016) for t in range(10)], .014, M["rubber"] if i != 2 else M["trim"], r, cyclic=True, res=4)
def nightwatch():
    build(4, num="90", M=materials("night", (.030, .034, .048), (.30, .32, .36), visor=(.35, .45, 1), rough=.2, coat=.7, grime=.4)); M = P("M"); r = P("root"); h = P("head"); nv = coat_mat("navy", (.010, .013, .030)); tails(nv, .30, .30, 34, M["trim"])
    loft("cap", [(.15, .118, .142, 0, 0, 2.1), (.19, .122, .146, 0, 0, 2.1), (.235, .165, .18, 0, -.01, 2.1), (.262, .155, .17, 0, .0, 2.1), (.272, .09, .1, 0, 0, 2)], nv, h, seg=36, sub=1); loft("peak", [(.142, .112, .20, 0, -.03, 2.1), (.158, .116, .143, 0, 0, 2.1)], M["gloss"], h, seg=36, cap=False, a0=radians(-165), a1=radians(-15), solid=.005); box("bdg", (.05, .012, .05), (0, -.165, .215), brass(), h, .012)
    a = P("armR"); w = WR(-1) + Vector((0, -.05, -.15)); tube("lh", [w + Vector((-.05, 0, -.05)), w + Vector((0, 0, .05)), w + Vector((.05, 0, -.05))], .005, brass(), a); rod("lt", w + Vector((0, 0, -.05)), w + Vector((0, 0, -.08)), .06, brass(), a, r2=.03); rod("lb", w + Vector((0, 0, -.27)), w + Vector((0, 0, -.30)), .065, brass(), a); rod("lg", w + Vector((0, 0, -.26)), w + Vector((0, 0, -.09)), .042, mat("lanU", (0, 0, 0), emit=(1, .62, .22), k=7), a); [rod("lp", w + Vector((.055 * cos(t), .055 * sin(t), -.27)), w + Vector((.055 * cos(t), .055 * sin(t), -.07)), .005, brass(), a, seg=8) for t in (.8, 2.4, 3.9, 5.5)]
def butler():
    build(4, num="93", M=materials("butl", (.76, .72, .62), (.02, .02, .025), visor=(1, .5, .12))); M = P("M"); r = P("root"); h = P("head"); bl = coat_mat("livery", (.010, .010, .013)); tails(bl, .34, .29, 72)
    for s, n in ((-1, "armR"), (1, "armL")): bw = loft("bow", [(0, .008, .008), (.02, .026, .012), (.055, .036, .014), (.06, .02, .01)], bl, r, seg=20, sub=1, loc=(0, -.125, 1.70)); bw.rotation_euler = (0, radians(90) * s, 0); loft("cf", [(.0, .046, .05), (.035, .046, .05)], mat("cuff", (.8, .8, .76), .7), P(n), seg=24, cap=False, solid=.004, loc=WR(s) + Vector((0, 0, .04)))
    ball("kn", .014, (0, -.135, 1.70), bl, r); a = P("armL"); w = WR(1); 
    a.rotation_euler = (radians(-62), 0, 0); c = empty("tray", w + Vector((0, 0, 0)), a); c.rotation_euler = (radians(62), 0, 0); si = mat("silver", (.80, .80, .78), .08, metal=1); loft("tr", [(0, .16, .16), (.006, .21, .21), (.018, .225, .225), (.02, .215, .215), (.009, .19, .19)], si, c, seg=40, loc=(0, -.05, .06)); loft("cl", [(.0, .15, .15), (.03, .15, .15), (.09, .125, .125), (.135, .07, .07), (.15, .012, .012)], si, c, seg=36, sub=1, loc=(0, -.05, .075)); ball("ck", .017, (0, -.05, .24), si, c)
    loft("hair", [(.17, .108, .134, 0, .006, 2.3), (.20, .095, .12, 0, .012, 2.2), (.24, .04, .05, 0, .018, 2), (.246, .01, .01, 0, .02, 2)], mat("gloss", (.006, .006, .008), .06), h, seg=36, sub=1)
def make(kind):
    globals()[kind](); return build.parts["root"]

if __name__ == "__main__":
    import sys
    reset(); W0 = [k for k in sys.argv[2:] if k in globals()]
    for i, k in enumerate(W0 or ["orderly"]): make(k).location = ((i - (len(W0 or [1]) - 1) / 2) * 1.35, 0, 0)
    fl = mat("floor", (.035, .037, .04), .14, grime=.7); box("floor", (8, 8, .1), (0, 0, -.05), fl, r=.001); box("wall", (8, .1, 4), (0, 1.6, 2), mat("wall", (.16, .175, .18), .35, grime=1), r=.001)
    area((1.3, -1.3, 3.1), (0, 0, 1.3), .5, 70, (.86, .95, 1)); area((-1.7, .7, 1.6), (0, 0, 1.2), .5, 40, (1, .05, .08)); area((.7, 1.2, 2.7), (0, 0, 1.4), .7, 45, (.6, .9, 1)); area((-1.6, -2.4, 1.0), (0, 0, 1.2), 1.2, 7, (.7, .85, 1))
    out = sys.argv[1]
    if len(W0) > 1:
        for i in range(len(W0)): x = (i - (len(W0) - 1) / 2) * 1.35; area((x + .6, -1.5, 2.9), (x, 0, 1.2), .6, 45, (.9, .95, 1))
        shot(out, (.5, -6.2, 1.35), (0, 0, 1.12), 40, 860, 440, 10)
    elif "face" in sys.argv: shot(out, (.6, -1.5, 1.62), (0, 0, 1.55), 62, 560, 560, 28)
    else: shot(out, (1.15, -3.3, 1.25), (0, 0, 1.06), 58, 440, 760, 28)
