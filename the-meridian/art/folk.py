"""The city's people: one tall figure in plaster, seen the way the city is (45 degrees round, 30 down), every garment a
layer of its own for the game to dye and put together.  python folk.py OUTDIR [px a metre=112] [samples=32]"""
import sys; ARGV = sys.argv[1:]
from mk import *
OUT = ARGV[0]; PXM = int(ARGV[1]) if len(ARGV) > 1 else 112; SPP = int(ARGV[2]) if len(ARGV) > 2 else 32
AZ, EL = radians(45), radians(30); RT = Vector((cos(AZ), sin(AZ), 0)); FWD = Vector((-sin(AZ) * cos(EL), cos(AZ) * cos(EL), -sin(EL))); UPV = RT.cross(FWD)
sc = reset(); clay = mat("clay", (.8, .8, .8), .7, sss=0, bump=.12, bscale=90); skin_ = mat("skinc", (.8, .8, .8), .5); shiny = mat("shiny", (.8, .8, .8), .2, coat=.8)
FW, FH, FT = 1.4, 2.2, .2                              # the frame in metres on the screen, and how far the feet stand from its bottom
HAIR = ("short", "long", "bob", "pony", "bun", "curly", "buzz", "slick"); POSES = ("stand", "a", "b", "sit")
def figure(pose):
    """faces +X (which is to the right and towards you); turned round for the back view"""
    L = {}; root = empty("root"); cur = [None]
    def add(o): L.setdefault(cur[0], []).append(o); return o
    def lay(n): cur[0] = n
    st = {"a": 1, "b": -1}.get(pose, 0); sit = pose == "sit"; dz = -.42 if sit else 0; Z = lambda z: z + dz
    def ring(z, d, w, x=0, y=0, p=2.4): return (Z(z), d, w, x, y, p)    # depth (front to back), width
    # legs: hip, knee, ankle, each swinging from the hip
    lay("pants"); feet = []
    for s in (-1, 1):
        k = st * s * .175; hip = Vector((0, s * .085, Z(.92))); 
        if sit: knee = Vector((.42, s * .1, Z(.9))); foot = Vector((.44, s * .1, .09))
        else: knee = Vector((k * .62 + (.05 if k < 0 else .03), s * .088, .50)); foot = Vector((k * 1.25 - (.1 if k < 0 else 0), s * .09, .09 + max(0, -k) * .32))
        o = tube("lg", [hip, (hip + knee) / 2 + Vector((.012, 0, 0)), knee, (knee + foot) / 2 + Vector((-.012 if not sit else 0, 0, 0)), foot], 1, clay, root, bres=8, res=10); add(o)
        for bp, q_ in zip(o.data.splines[0].bezier_points, (.096, .088, .071, .067, .060)): bp.radius = q_
        feet.append((foot, k))
    add(loft("hp", [ring(.84, .1, .15), ring(.92, .125, .18), ring(1.02, .115, .165)], clay, root, seg=30))
    lay("shoes")
    for (f, k), s in zip(feet, (-1, 1)): o = add(ball("sh", .062, (f.x + .055, f.y, f.z - .045), clay, root, scale=(2.1, .86, .78), seg=22)); o.rotation_euler = (0, max(0, -k) * 1.6, 0); add(box("hl", (.07, .085, .03), (f.x - .035, f.y, f.z - .075), clay, root, r=.006))
    # the body, in whatever they've got on
    def coat(n, hem, flare, thick=0):
        lay(n); R_ = [ring(1.02, .125 + thick, .172 + thick), ring(1.12, .124 + thick, .17 + thick), ring(1.28, .138 + thick, .196 + thick, .005), ring(1.40, .132 + thick, .212 + thick, .0), ring(1.475, .1 + thick, .185 + thick, -.005), ring(1.515, .062 + thick, .092 + thick, -.01), ring(1.53, .05, .06, -.01)]
        lo = [ring(hem + (1.02 - hem) * t, .125 + thick + flare * (1 - t) * .8, .172 + thick + flare * (1 - t), 0) for t in (0, .33, .66)]
        if sit: lo = [ring(.9, .14, .19, .02)]; add(loft("lap", [(0, .1, .2), (.18, .11, .2), (.4, .1, .19)], clay, root, seg=26, loc=(.02, 0, Z(.93)))).rotation_euler = (0, pi / 2, 0)
        o = add(loft(n, lo + R_, clay, root, seg=56)); me = o.data
        for v in me.vertices:                                # cloth hangs in folds below the waist
            if v.co.z < Z(1.05): a = math.atan2(v.co.y, v.co.x); f_ = min(1, (Z(1.05) - v.co.z) / .4) * (.012 + flare * .12); v.co.x += cos(a) * f_ * sin(a * 9 + 1.3); v.co.y += sin(a) * f_ * sin(a * 9 + 1.3)
        if hem < .95 and not sit: add(box("ed", (.012, .022, 1.02 - hem), (.13 + thick + flare * .42, .012, Z((hem + 1.02) / 2)), clay, root, r=.006)).rotation_euler = (0, -flare * .8 / (1.02 - hem), 0)
        add(loft("collar", [ring(1.46, .092 + thick, .13 + thick, -.012), ring(1.545, .07 + thick, .083 + thick, -.02)], clay, root, seg=34, cap=False, solid=.014, a0=.42, a1=2 * pi - .42))
        for s in (-1, 1): add(mesh("lap", [(.092 + thick, s * .06, Z(1.49)), (.125 + thick, s * .105, Z(1.40)), (.153 + thick, s * .012, Z(1.18)), (.146 + thick, s * .004, Z(1.24)), (.108 + thick, s * .035, Z(1.45))], [(0, 1, 2, 3, 4)], root)); L[n][-1].data.materials.append(clay); finish(L[n][-1], clay, solid=.012, smooth=False)
        for z in (1.14, 1.04): add(rod("bt", (.135 + thick, .028, Z(z)), (.146 + thick, .028, Z(z)), .011, shiny, root, seg=10))
        lay(n + "_arms")
        for s in (-1, 1): add(ball("sh", .063 + thick, (0, s * .188, Z(1.418)), clay, root, seg=22, scale=(1, 1.05, .9)))
    coat("coat_mid", .80, .012); coat("coat_short", .92, .0); coat("coat_long", .42, .055, .008)
    arm = lambda pts, r=.056: [add(tube("ar", pts, r, clay, root, bres=6))] + [add(ball("cu", r * 1.04, pts[-1], clay, root, seg=16))]
    def swing(s): return -st * s * .13
    lay("arm_far"); k = swing(1); arm([(0, .205, Z(1.42)), (k * .4 - .02, .25, Z(1.2)), (k * 1.1 + .03, .255, Z(.99))]) if not sit else arm([(0, .205, Z(1.42)), (0, .25, Z(1.2)), (.2, .19, Z(1.06))])
    hands = {"far": Vector((k * 1.25 + .045, .255, Z(.92))) if not sit else Vector((.27, .17, Z(1.05)))}
    lay("arm_near"); k = swing(-1); arm([(0, -.205, Z(1.42)), (k * .4 - .02, -.25, Z(1.2)), (k * 1.1 + .03, -.255, Z(.99))]) if not sit else arm([(0, -.205, Z(1.42)), (0, -.25, Z(1.2)), (.2, -.19, Z(1.06))])
    hands["near"] = Vector((k * 1.25 + .045, -.255, Z(.92))) if not sit else Vector((.27, -.17, Z(1.05)))
    lay("arm_up"); arm([(0, -.205, Z(1.42)), (.05, -.25, Z(1.2)), (.24, -.15, Z(1.36))]); hands["up"] = Vector((.285, -.125, Z(1.40)))
    lay("arm_out"); arm([(0, -.205, Z(1.42)), (.03, -.25, Z(1.2)), (.27, -.235, Z(1.12))]); hands["out"] = Vector((.33, -.232, Z(1.125)))
    for n, p in hands.items(): lay("hand_" + n); add(ball("hd", .04, p, skin_, root, scale=(1.1, .8, 1.25), seg=18)); add(ball("th", .017, p + Vector((.028, .012 * (1 if n == "far" else 1), .01)), skin_, root, seg=10))
    # shirt front, tie, apron, skirt
    lay("shirt"); add(mesh("vee", [(.088, -.052, Z(1.50)), (.088, .052, Z(1.50)), (.151, .008, Z(1.20)), (.151, -.008, Z(1.20))], [(0, 1, 2, 3)], root)); L["shirt"][-1].data.materials.append(clay); [add(mesh("cl", [(.062, s * .008, Z(1.528)), (.044, s * .048, Z(1.535)), (.074, s * .05, Z(1.495)), (.096, s * .022, Z(1.478))], [(0, 1, 2, 3)], root)) for s in (-1, 1)]; [o.data.materials.append(clay) for o in L["shirt"][-2:]]
    lay("tie"); add(mesh("ti", [(.112, -.014, Z(1.485)), (.112, .014, Z(1.485)), (.158, .024, Z(1.23)), (.163, 0, Z(1.19)), (.158, -.024, Z(1.23))], [(0, 1, 2, 3, 4)], root)); L["tie"][-1].data.materials.append(clay); add(ball("kn", .018, (.106, 0, Z(1.488)), clay, root, seg=12))
    lay("apron"); add(loft("ap", [ring(.62 if not sit else .9, .158, .2, .012), ring(1.0, .146, .188, .006), ring(1.2, .147, .186, .006), ring(1.33, .152, .13, .008)], clay, root, seg=30, a0=-1.15, a1=1.15, cap=False, solid=.008)); add(loft("str", [ring(1.02, .142, .188), ring(1.05, .142, .188)], clay, root, seg=34, cap=False, solid=.006))
    lay("skirt"); add(loft("sk", [ring(.52, .19, .23, .0), ring(.75, .165, .21), ring(1.03, .126, .172)] if not sit else [ring(.86, .16, .2, .1), ring(1.03, .126, .172)], clay, root, seg=48))
    # the head, looking where they're going
    lay("skin"); hz = Z(1.655); add(rod("nk", (-.012, 0, Z(1.47)), (.0, 0, Z(1.58)), .052, skin_, root, seg=22)); add(ball("hd", .105, (.0, 0, hz + .012), skin_, root, scale=(1.02, .86, 1.12), seg=44)); add(ball("jw", .078, (.024, 0, hz - .062), skin_, root, scale=(1.0, .86, .82), seg=32)); add(ball("ck", .05, (.055, 0, hz - .02), skin_, root, scale=(.9, 1.25, .9), seg=24))
    no = add(loft("ns", [(-.045, .02, .017, .008), (-.03, .024, .019, .006), (.03, .009, .010, -.012)], skin_, root, seg=16, loc=(.103, 0, hz + .0))); [add(ball("er", .025, (-.008, s * .092, hz - .008), skin_, root, scale=(.8, .4, 1.2), seg=14)) for s in (-1, 1)]; add(ball("lp", .017, (.098, 0, hz - .072), skin_, root, scale=(.55, 1.4, .5), seg=14))
    lay("eyes"); [add(ball("ey", .0105, (.0975, s * .036, hz + .008), shiny, root, scale=(.55, 1.2, 1.05), seg=12)) for s in (-1, 1)]
    lay("brows"); [add(tube("bw", [(.108, s * .018, hz + .034), (.103, s * .04, hz + .038), (.09, s * .058, hz + .03)], .0052, clay, root)) for s in (-1, 1)]
    lay("mouth"); add(tube("mo", [(.096, -.022, hz - .062), (.104, 0, hz - .0605), (.096, .022, hz - .062)], .0038, clay, root))
    lay("glasses"); [add(o) for s in (-1, 1) for o in (tube("gl", [(.112, s * .037 + .023 * cos(t), hz + .006 + .02 * sin(t)) for t in [i * pi / 5 for i in range(10)]], .0032, shiny, root, cyclic=True), rod("tm", (.108, s * .06, hz + .01), (0, s * .094, hz + .008), .003, shiny, root, seg=6))]; add(rod("gb", (.114, -.014, hz + .01), (.114, .014, hz + .01), .003, shiny, root, seg=6))
    def cap_(line, k=1.07, sol=.012):
        me = bpy.data.meshes.new("hr"); bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=64, v_segments=40, radius=.105)
        for v in bm.verts: x, y, z = v.co; f = k * (1 + .016 * sin(math.atan2(y, x) * 21 + z * 40)); v.co = (x * 1.02 * f - .003, y * .86 * f, z * 1.12 * f)
        bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z < line(v.co.x / .107, abs(v.co.y) / .09)], context="VERTS"); bm.to_mesh(me); bm.free(); o = link(bpy.data.objects.new("hr", me), root); o.location = (0, 0, hz + .012); return finish(o, clay, solid=sol)
    hl = lambda f, s: .062 if f > .5 else (-.012 if s > .6 else .06) if f > .12 else -.02 if f > -.12 else -.085
    for h_ in HAIR:
        lay("hair_" + h_)
        if h_ == "short": add(cap_(hl, 1.10)); add(ball("tf", .055, (.06, .015, hz + .118), clay, root, scale=(1.0, 1.25, .42), seg=20))
        elif h_ == "slick": add(cap_(hl, 1.05))
        elif h_ == "buzz": add(cap_(hl, 1.025, .004))
        elif h_ in ("long", "bob"): add(cap_(hl, 1.12)); z1 = -.27 if h_ == "long" else -.13; add(loft("bk", [(z1, .035, .075, -.06), (z1 + .05, .055, .1, -.055), (-.03, .07, .108, -.04), (.06, .06, .1, -.03)], clay, root, seg=30, loc=(0, 0, hz))); [add(tube("sd", [(.045, s * .088, hz + .06), (.03, s * .103, hz - .02), (.0, s * .098, hz + z1 + .05)], .02, clay, root, bres=4)) for s in (-1, 1)]; add(tube("fr", [(.09, -.055, hz + .075), (.108, .0, hz + .083), (.08, .06, hz + .07)], .018, clay, root))
        elif h_ == "bun": add(cap_(hl, 1.06)); add(ball("bn", .05, (-.085, 0, hz + .1), clay, root, seg=20))
        elif h_ == "pony": add(cap_(hl, 1.06)); add(tube("pt", [(-.1, 0, hz + .06), (-.16, 0, hz + .03), (-.165, 0, hz - .08), (-.14, 0, hz - .17)], .028, clay, root, bres=5))
        else:
            rr = random.Random(9)
            for i in range(90):
                u, v = rr.uniform(0, 6.283), rr.uniform(-.45, 1); q = math.sqrt(1 - v * v); x, y, z = q * cos(u) * .112, q * sin(u) * .098, v * .125
                if x > .05 and z < .06: continue
                add(ball("cu", rr.uniform(.024, .033), (x, y, hz + .016 + z), clay, root, seg=10))
    def beard(z0, k, gx=-9):
        me = bpy.data.meshes.new("bd"); bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=48, v_segments=30, radius=.078)
        for v in bm.verts: x, y, z = v.co; v.co = (x * k, y * .86 * k * 1.08, z * .88 * k)
        bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z > z0 + max(0, .05 - v.co.x) * .6 or v.co.x < max(gx, -.03)], context="VERTS"); bm.to_mesh(me); bm.free(); o = link(bpy.data.objects.new("bd", me), root); o.location = (.024, 0, hz - .062); return finish(o, clay, solid=.006)
    ms = lambda r: [add(tube("ms", [(.107, 0, hz - .048), (.103, s * .02, hz - .05), (.09, s * .036, hz - .064)], r, clay, root)) for s in (-1, 1)]
    lay("beard_full"); add(beard(-.012, 1.12)); ms(.0085); lay("beard_goatee"); add(beard(-.03, 1.11, .045)); ms(.006); lay("beard_stache"); ms(.0095); lay("beard_stubble"); add(beard(-.008, 1.03))
    # hats
    lay("hat_fedora"); br = add(loft("br", [(.066, .185, .165), (.071, .188, .168), (.078, .178, .158)], clay, root, seg=48, loc=(.005, 0, hz)))
    for v in br.data.vertices: v.co.z += -.022 * max(0, v.co.x / .185) + .02 * (v.co.y / .165) ** 2
    add(loft("cr", [(.07, .118, .102), (.12, .116, .099), (.185, .105, .082), (.205, .085, .058), (.19, .05, .02)], clay, root, seg=44, loc=(-.004, 0, hz))); lay("hat_band"); add(loft("bn", [(.078, .1215, .1055), (.104, .121, .1045)], clay, root, seg=44, cap=False, loc=(-.004, 0, hz)))
    for nm, top in (("cap", 0), ("police", 1)):
        lay("hat_" + nm); add(loft("cp", [(.055, .114, .099), (.1, .114, .1), (.135, .1, .088), (.158, .06, .055), (.163, .01, .01)] if not top else [(.05, .113, .099), (.1, .114, .1), (.125, .148, .135), (.142, .142, .13), (.15, .08, .07)], clay, root, seg=40, loc=(-.002, 0, hz))); add(loft("pk", [(0, .075, .08), (.008, .075, .08)], clay, root, seg=30, a0=-pi / 2, a1=pi / 2, loc=(.088, 0, hz + .052))).rotation_euler = (0, .28, 0)
    lay("hat_badge"); add(ball("bg", .02, (.13, 0, hz + .1), shiny, root, scale=(.4, 1, 1.2), seg=12))
    lay("hat_beanie"); add(loft("bn", [(.028, .118, .104), (.062, .121, .106), (.066, .114, .1), (.12, .105, .092), (.155, .06, .055), (.165, .01, .01)], clay, root, seg=44, loc=(-.004, 0, hz))); lay("hat_flatcap"); add(loft("fc", [(.055, .115, .1), (.085, .135, .112, .012), (.118, .118, .1, .004), (.138, .06, .055, -.01)], clay, root, seg=40, loc=(0, 0, hz))); add(loft("pk", [(0, .055, .075), (.008, .055, .075)], clay, root, seg=26, a0=-pi / 2, a1=pi / 2, loc=(.095, 0, hz + .056))).rotation_euler = (0, .3, 0)
    lay("hat_chef"); add(loft("ch", [(.055, .112, .098), (.15, .112, .098)], clay, root, seg=40, loc=(0, 0, hz))); [add(ball("pf", .062, (.07 * cos(a), .06 * sin(a), hz + .19), clay, root, seg=20)) for a in [i * pi / 3 for i in range(6)]]; add(ball("pf", .075, (0, 0, hz + .205), clay, root, seg=20))
    # what they carry
    u = hands["up"]; o_ = hands["out"]; n_ = hands["near"]
    lay("it_glass"); add(loft("gl", [(0, .026, .026), (.09, .033, .033)], shiny, root, seg=24, loc=tuple(u + Vector((.02, .0, .0))))); lay("it_cig"); add(rod("cg", u + Vector((.02, 0, .035)), u + Vector((.10, .01, .05)), .006, clay, root, seg=8)); lay("it_ember"); add(ball("em", .009, u + Vector((.105, .01, .051)), clay, root, seg=8)); lay("it_phone"); add(box("ph", (.012, .05, .1), u + Vector((.02, 0, .05)), shiny, root, r=.006))
    lay("it_tray"); add(loft("ty", [(0, .14, .14), (.012, .155, .155)], shiny, root, seg=40, loc=tuple(o_ + Vector((.06, 0, .035))))); lay("it_drinks"); [add(loft("dk", [(0, .02, .02), (.09, .027, .027)], shiny, root, seg=18, loc=tuple(o_ + Vector((.06 + x, y, .05))))) for x, y in ((-.06, .03), (.04, .06), (.03, -.06))]
    lay("it_bag"); add(box("bg", (.32, .1, .22), n_ + Vector((0, -.01, -.19)), clay, root, r=.025, bseg=4)); add(tube("bh", [tuple(n_ + Vector((-.07, -.01, -.08))), tuple(n_ + Vector((-.05, -.01, -.02))), tuple(n_ + Vector((.05, -.01, -.02))), tuple(n_ + Vector((.07, -.01, -.08)))], .009, clay, root))
    lay("it_cue"); add(rod("cu", o_ + Vector((.02, 0, -1.05 - (dz if sit else 0))), o_ + Vector((.06, 0, .42)), .014, clay, root, r2=.007, seg=10))
    lay("it_shaft"); add(rod("us", o_ + Vector((-.06, .02, -.1)), Vector((-.10, .0, Z(2.12))), .008, shiny, root, seg=8)); lay("it_umbrella"); q = add(loft("um", [(0, .47, .47), (.08, .40, .40), (.15, .26, .26), (.19, .09, .09), (.2, .01, .01)], clay, root, seg=64, solid=.006, loc=(-.09, .0, Z(1.93))))
    for v in q.data.vertices: a = math.atan2(v.co.y, v.co.x); r_ = math.hypot(v.co.x, v.co.y); v.co.z += -.035 * abs(sin(a * 4)) ** .5 * 0 + .05 * (1 - abs(cos(a * 4))) * (r_ / .47) ** 2
    q.rotation_euler = (0, -.30, 0)                          # held back a little, so there's a face under it
    return root, L
q = bpy.data.cameras.new("c"); q.type = "ORTHO"; q.ortho_scale = FH; cam = link(bpy.data.objects.new("c", q)); cam.rotation_euler = FWD.to_track_quat("-Z", "Y").to_euler(); cam.location = UPV * (FH / 2 - FT) - FWD * 30; sc.camera = cam
r = sc.render; r.resolution_x, r.resolution_y = round(FW * PXM), round(FH * PXM); r.film_transparent = True; r.image_settings.color_mode = "RGBA"; bg = sc.world.node_tree.nodes["Background"]; bg.inputs[0].default_value = (1, 1, 1, 1); bg.inputs[1].default_value = .5
for e_, d in ((2.7, RT * .75 - UPV * .8 + FWD * .55), (.9, -RT * .9 + FWD * .35 - UPV * .2)): l = bpy.data.lights.new("s", "SUN"); l.energy = e_; l.angle = .15; o = link(bpy.data.objects.new("s", l)); o.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
CORE = {"pants", "shoes", "coat_mid", "coat_mid_arms", "arm_far", "arm_near", "hand_far", "hand_near", "skin"}
def under(n):                                           # what's in the way of a layer when it's worn
    s = set(CORE)
    if n.startswith("coat_"): s -= {"coat_mid", "coat_mid_arms"}
    if n in ("arm_up", "hand_up") or n in ("it_glass", "it_cig", "it_ember", "it_phone"): s = s - {"arm_near", "hand_near"} | {"arm_up", "hand_up"}
    if n in ("arm_out", "hand_out", "it_tray", "it_drinks", "it_cue", "it_shaft", "it_umbrella"): s = s - {"arm_near", "hand_near"} | {"arm_out", "hand_out"}
    if n == "it_drinks": s.add("it_tray")
    return s
from PIL import Image
if __name__ == "__main__":
    TMP = f"{OUT}/folk"; os.makedirs(TMP, exist_ok=True); cells = []
    for pose in POSES:
        root, L = figure(pose)
        for di, rz in (("f", 0), ("b", pi)):
            if pose == "sit" and di == "b": pass
            root.rotation_euler = (0, 0, rz)
            for n in L:
                if di == "b" and n in ("eyes", "brows", "mouth", "shirt", "tie", "beard_goatee", "beard_stache", "beard_stubble", "it_ember", "hat_badge"): continue
                w = under(n)
                for k, objs in L.items():
                    for o in objs: o.hide_render = not (k in w or k == n); o.is_holdout = k != n
                p = f"{TMP}/{n}-{di}-{pose}.png"
                if not (os.environ.get("RESUME") and os.path.exists(p)): render(p, SPP, view="Standard")
                im = Image.open(p); bb = im.getbbox()
                if bb: cells.append((n, f"{di}{pose}", im.crop(bb), bb[0], bb[1]))
        for objs in L.values():
            for o in objs: bpy.data.objects.remove(o)
        bpy.data.objects.remove(root); print("pose", pose, len(cells), flush=True)
    cells.sort(key=lambda c: -c[2].height); SW = 2048; x = y = h = 0; J = {}; pos = []
    for n, k, im, ox, oy in cells:
        if x + im.width + 1 > SW: x = 0; y += h + 1; h = 0
        pos.append((im, x, y)); J.setdefault(n, {})[k] = [x, y, im.width, im.height, ox, oy]; x += im.width + 1; h = max(h, im.height)
    S = Image.new("RGBA", (SW, y + h + 1)); [S.paste(im, (a, b)) for im, a, b in pos]; S.save(f"{OUT}/folk.webp", quality=88, method=6); json.dump({"pxm": PXM, "w": round(FW * PXM), "h": round(FH * PXM), "foot": FT, "at": J}, open(f"{OUT}/folk.json", "w"), separators=(",", ":")); print(S.size, os.path.getsize(f"{OUT}/folk.webp"))
