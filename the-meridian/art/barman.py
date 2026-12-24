"""The Barman: what the bottle sends after you (The Meridian, level 2). Near enough three metres of him, starved and bent
double, in a barman's white jacket gone grey. Sculpted as distance fields one pose at a time, turned into skin with marching
cubes, and photographed the way the city is (45 degrees round, 30 down), from the front and from behind.
  python barman.py OUTDIR [px a metre=132] [samples=40] [only=pose,pose]     writes OUTDIR/barman.webp and OUTDIR/barman.json
He faces +X, which is to the right and towards you; the game flips the picture for the other two ways."""
import sys; ARGV = sys.argv[1:]
from mk import *
import numpy as np
from skimage.measure import marching_cubes
OUT = ARGV[0]; PXM = int(ARGV[1]) if len(ARGV) > 1 else 132; SPP = int(ARGV[2]) if len(ARGV) > 2 else 40
ONLY = [a[5:].split(",") for a in ARGV if a.startswith("only=")]; ONLY = ONLY[0] if ONLY else None; FAST = "fast" in ARGV
AZ, EL = radians(45), radians(30); RT = Vector((cos(AZ), sin(AZ), 0)); FWD = Vector((-sin(AZ) * cos(EL), cos(AZ) * cos(EL), -sin(EL))); UPV = RT.cross(FWD)
A = lambda *a: np.array(a, "f4")

# ---- shapes, in metres ----
def smin(a, b, k): h = np.clip(.5 + .5 * (b - a) / k, 0, 1); return b + (a - b) * h - k * h * (1 - h)
def cut(a, b, k): return -smin(-a, b, k)
def cone(p, a, b, r0, r1):
    a, b = A(*a), A(*b); ab = b - a; t = np.clip(((p - a) @ ab) / max(ab @ ab, 1e-9), 0, 1); return np.linalg.norm(p - a - t[..., None] * ab, axis=-1) - (r0 + (r1 - r0) * t)
def line(p, pts, rs, k=.012):
    d = None
    for i in range(len(pts) - 1): e = cone(p, pts[i], pts[i + 1], rs[i], rs[i + 1]); d = e if d is None else smin(d, e, k)
    return d
def egg(p, c, r): q = (p - A(*c)) / A(*r); n = np.linalg.norm(q, axis=-1); return (n - 1) * min(r)
def noise(p, f, seed=0):
    q = p * f + 50 + seed * 11.7; i = np.floor(q).astype("i4"); u = q - i; u = u * u * (3 - 2 * u); r = 0
    for c in range(8):
        o = [(c >> k) & 1 for k in range(3)]; n = (i[..., 0] + o[0]) * 374761393 + (i[..., 1] + o[1]) * 668265263 + (i[..., 2] + o[2]) * 1274126177; n = (n ^ (n >> 13)) * 1103515245 & 0x7fffffff; w = 1
        for k in range(3): w = w * (u[..., k] if o[k] else 1 - u[..., k])
        r = r + w * ((n >> 8 & 1023) / 1023.)
    return r * 2 - 1
def crease(p, f, seed, sharp=2.4):
    """cloth: long soft valleys with sharp ridges between them"""
    return np.clip(1 - sharp * np.abs(noise(p, f, seed)), -.6, 1) + .5 * np.clip(1 - sharp * np.abs(noise(p, f * 2.1, seed + 1)), -.6, 1)
def skin(name, field, pts, pad, cell, material, root):
    """the surface where the field is nought, inside a box round the given points"""
    P = np.array([tuple(q) for q in pts], "f4"); lo, hi = P.min(0) - pad, P.max(0) + pad; cell *= 1.7 if FAST else 1
    ax = [np.arange(l, h_ + cell, cell, "f4") for l, h_ in zip(lo, hi)]; vol = np.empty([len(a) for a in ax], "f4")
    for i in range(0, len(ax[0]), 16): vol[i:i + 16] = field(np.stack(np.meshgrid(ax[0][i:i + 16], ax[1], ax[2], indexing="ij"), -1))
    v, f, _, _ = marching_cubes(vol, 0, spacing=(cell,) * 3); v = v + lo
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components                                             # no scraps floating about on their own
    lab = connected_components(coo_matrix((np.ones(len(f)), (f[:, 0], f[:, 1])), (len(v),) * 2) + coo_matrix((np.ones(len(f)), (f[:, 1], f[:, 2])), (len(v),) * 2), False)[1]; big = np.bincount(lab); f = f[big[lab[f[:, 0]]] > .06 * len(v)]; use, f = np.unique(f, return_inverse=True); v, f = v[use], f.reshape(-1, 3)
    me = bpy.data.meshes.new(name); me.from_pydata(v.tolist(), [], f[:, ::-1].tolist()); me.polygons.foreach_set("use_smooth", [True] * len(f)); me.materials.append(material)
    o = link(bpy.data.objects.new(name, me), root); bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free(); return o

# ---- what he's made of ----
def stuff(name, a, b, rough, scale=9, bump=.4, coat=0, stain=None):
    """two colours mottled together, bumped; stain: a third, in patches"""
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; N, K = nt.nodes, nt.links; p = N["Principled BSDF"]; p.inputs["Roughness"].default_value = rough; p.inputs["Coat Weight"].default_value = coat; p.inputs["Coat Roughness"].default_value = .25
    g = N.new("ShaderNodeNewGeometry"); col = None
    def ns(s, lo, hi, det=6): n = N.new("ShaderNodeTexNoise"); n.inputs["Scale"].default_value = s; n.inputs["Detail"].default_value = det; K.new(g.outputs["Position"], n.inputs["Vector"]); r = N.new("ShaderNodeMapRange"); r.inputs[1].default_value = lo; r.inputs[2].default_value = hi; K.new(n.outputs[0], r.inputs[0]); return r.outputs[0]
    def blend(f, x, y):
        q = N.new("ShaderNodeMix"); q.data_type = "RGBA"; K.new(f, q.inputs[0])
        for s, i in ((x, 6), (y, 7)):
            if isinstance(s, tuple): q.inputs[i].default_value = (*s, 1)
            else: K.new(s, q.inputs[i])
        return q.outputs[2]
    col = blend(ns(scale, .35, .68), a, b)
    if stain: col = blend(ns(scale * .55, .54, .64), col, stain)
    # dirt in the hollows, bone where it's stretched
    r = N.new("ShaderNodeMapRange"); r.inputs[1].default_value = .42; r.inputs[2].default_value = .56; r.inputs[3].default_value = .35; r.inputs[4].default_value = 1.25; K.new(g.outputs["Pointiness"], r.inputs[0])
    q = N.new("ShaderNodeVectorMath"); q.operation = "SCALE"; K.new(col, q.inputs[0]); K.new(r.outputs[0], q.inputs["Scale"]); K.new(q.outputs[0], p.inputs["Base Color"])
    n = N.new("ShaderNodeTexNoise"); n.inputs["Scale"].default_value = scale * 7; n.inputs["Detail"].default_value = 6; K.new(g.outputs["Position"], n.inputs["Vector"]); bp = N.new("ShaderNodeBump"); bp.inputs["Strength"].default_value = bump; bp.inputs["Distance"].default_value = .012; K.new(n.outputs[0], bp.inputs["Height"]); K.new(bp.outputs[0], p.inputs["Normal"]); return m

# ---- the poses: he moves in jerks, a few pictures a second ----
# hip height, lean (how far the shoulders are out in front of the hips), head (up/down), each leg's swing, each arm: down, reach, or spread
STAND = dict(hip=1.16, lean=.52, up=.98, head=(.34, -.10), jaw=.45, legs=(0, .10), arms=("hang", "hang"), sway=0)
POSES = {
    "stand": STAND, "breath": {**STAND, "up": .955, "head": (.34, -.13), "jaw": .55, "sway": .01},
    "look": {**STAND, "up": 1.08, "lean": .42, "head": (.30, .13), "jaw": 1.0},
    "walk0": {**STAND, "legs": (.36, -.34), "arms": ("back", "fore"), "sway": .02}, "walk1": {**STAND, "hip": 1.21, "legs": (.06, .02), "arms": ("hang", "hang"), "lift": 1, "sway": .0},
    "walk2": {**STAND, "legs": (-.34, .36), "arms": ("fore", "back"), "sway": -.02}, "walk3": {**STAND, "hip": 1.21, "legs": (.02, .06), "arms": ("hang", "hang"), "lift": 0, "sway": .0},
    "run0": dict(hip=1.02, lean=.78, up=.66, head=(.38, .04), jaw=1.0, legs=(.58, -.52), arms=("reach", "claw"), sway=.04), "run1": dict(hip=1.12, lean=.74, up=.74, head=(.38, .0), jaw=1.25, legs=(.16, -.10), arms=("claw", "reach"), lift=1, sway=-.03),
    "run2": dict(hip=1.02, lean=.80, up=.64, head=(.38, .05), jaw=1.1, legs=(-.52, .58), arms=("claw", "reach"), sway=-.04), "run3": dict(hip=1.12, lean=.72, up=.76, head=(.37, .02), jaw=1.35, legs=(-.10, .16), arms=("reach", "claw"), lift=0, sway=.03),
}
def figure(pose):
    q = POSES[pose]; root = empty("root"); V3 = lambda *a: Vector(a); hz = q["hip"]; sway = q["sway"]
    hip = V3(-.16, 0, hz); neck = V3(-.16 + q["lean"], sway, hz + q["up"]); mid = (hip + neck) / 2 + V3(-.27, sway * .5, .20)       # the back arches up over
    def spine(t): return hip * (1 - t) ** 2 + mid * 2 * t * (1 - t) + neck * t * t
    S = [spine(i / 10) for i in range(11)]; tan = lambda t: (spine(min(1, t + .05)) - spine(max(0, t - .05))).normalized(); back = lambda t: Vector((0, 1, 0)).cross(tan(t)).normalized() * -1      # out of his back
    if back(.5).z < 0: back_ = back; back = lambda t: -back_(t)
    chest = spine(.74); sh = [spine(.90) + V3(.03, s * .235, -.02) for s in (1, -1)]
    head = neck + V3(q["head"][0], sway * .6, q["head"][1]); pt = lambda v: (v.x, v.y, v.z)
    # -- legs: a dog's back legs, on a man
    leg = []; feet = []
    for i, s in enumerate((1, -1)):
        k = q["legs"][i]; up_ = .17 if q.get("lift") == i else (.10 if k < -.3 else 0); foot = V3(.02 + k, s * .13, .055 + up_); hj = hip + V3(0, s * .10, -.02)
        hock = foot + V3(-.25 - max(0, -k) * .18, 0, .36 - max(0, -k) * .10); knee = V3((hj.x + hock.x) / 2 + .30, s * .17, (hj.z + hock.z) / 2 + .10); leg.append((hj, knee, hock, foot)); feet.append(foot)
    def f_legs(p):
        d = None
        for (a, b, c, e), s in zip(leg, (1, -1)):
            x = line(p, [pt(a), pt(a.lerp(b, .45) + V3(.02, 0, .01)), pt(b), pt(b.lerp(c, .4) + V3(-.02, 0, 0)), pt(c), pt(c.lerp(e, .5)), pt(e)], [.092, .072, .050, .050, .040, .028, .034], .03)
            d = x if d is None else np.minimum(d, x)
        d = smin(d, egg(p, pt(hip + V3(0, 0, .02)), (.13, .175, .13)), .06); return d + .006 * np.sin(p[..., 2] * 34 + 5 * noise(p, 6, 3)) * np.clip((p[..., 2] - .2) * 3, 0, 1) + .008 * noise(p, 13, 4)
    allp = [x for l in leg for x in l]; skin("legs", f_legs, allp + [hip], .19, .011, TROUSER, root)
    def f_feet(p):
        d = None
        for f in feet:
            tilt = .05 if f.z > .1 else 0; x = smin(egg(p, (f.x + .05, f.y, f.z - .01 - tilt), (.15, .052, .046)), egg(p, (f.x - .055, f.y, f.z + .012), (.055, .045, .055)), .03); d = x if d is None else np.minimum(d, x)
        return np.maximum(d, -p[..., 2])
    skin("feet", f_feet, feet, .22, .010, SHOE, root)
    # -- the body: a rib cage with a skin on it, a waist you could close a hand round, a spine like a saw
    def f_body(p):
        d = line(p, [pt(S[0]), pt(S[2]), pt(S[4]), pt(S[6]), pt(S[8]), pt(S[9])], [.115, .082, .105, .150, .140, .075], .06); d = smin(d, egg(p, pt(chest + back(.74) * -.05), (.16, .20, .17)), .07)
        for a in sh: d = smin(d, cone(p, pt(spine(.86)), pt(a), .075, .058), .05)
        c_ = A(*pt(chest)); t_ = tan(.74); u = (p - c_) @ A(*pt(t_)); d = d - .010 * np.sin(u * 2 * np.pi / .058) * np.clip(1 - np.abs(u + .02) / .24, 0, 1) * np.clip(np.abs(p[..., 1] - sway * .7) * 14, 0, 1)      # ribs
        for i in range(1, 17): t = i / 17; b = spine(t) + back(t) * ([.10, .095, .11, .135, .145, .14, .11, .075][min(7, int(t * 8))] + .012); d = smin(d, egg(p, pt(b), (.030, .022, .030)), .025)
        return d + .004 * noise(p, 18, 6)
    skin("body", f_body, S + sh, .23, .010, FLESH, root)
    # -- arms: one elbow too many
    hands = []
    for i, s in enumerate((1, -1)):
        a = sh[i]; m = q["arms"][i]; o = lambda x, y, z: V3(x, s * y, z)
        pts = {"hang": [a, a + o(-.10, .09, -.42), a + o(.06, .12, -.86), a + o(.0, .10, -1.20)], "back": [a, a + o(-.18, .10, -.40), a + o(-.22, .13, -.84), a + o(-.38, .10, -1.12)], "fore": [a, a + o(.03, .10, -.42), a + o(.24, .13, -.80), a + o(.32, .10, -1.14)],
               "crook": [a, a + o(-.06, .16, -.38), a + o(.26, .20, -.52), a + o(.36, .08, -.24)], "reach": [a, a + o(.30, .14, -.20), a + o(.58, .10, .06), a + o(.94, .04, -.06)], "claw": [a, a + o(-.02, .22, -.34), a + o(.34, .26, -.44), a + o(.56, .16, -.20)]}[m]
        w = pts[3]; d_ = (w - pts[2]).normalized(); side = Vector((0, 1, 0)) if abs(d_.y) < .8 else Vector((1, 0, 0)); side = (side - d_ * side.dot(d_)).normalized(); nrm = d_.cross(side).normalized(); nrm = nrm if (nrm.x if m in ("hang", "back", "fore") else -nrm.z) > 0 else -nrm
        palm = w + d_ * .085; F = []
        for j in range(4): b = palm + side * (j - 1.5) * .030 + d_ * .02; sp = (j - 1.5) * (.05 if m in ("hang", "back", "fore") else .115); L = (.13, .15, .145, .12)[j]; c1 = b + (d_ + side * sp * 6 * .16).normalized() * L * .62 - nrm * .025; c2 = c1 + (d_ * .8 + nrm * .55 + side * sp).normalized() * L * .60; c3 = c2 + (d_ * .45 + nrm * .85).normalized() * L * .52; F.append([b, c1, c2, c3])
        th = [palm - side * s * .035, palm - side * s * .085 + d_ * .05 + nrm * .03, palm - side * s * .075 + d_ * .13 + nrm * .07]; hands.append((w, F, d_, nrm))
        def f_arm(p, pts=pts, w=w, palm=palm, F=F, th=th):
            d = line(p, [pt(pts[0]), pt(pts[0].lerp(pts[1], .5)), pt(pts[1]), pt(pts[1].lerp(pts[2], .4)), pt(pts[2]), pt(pts[2].lerp(pts[3], .4)), pt(w)], [.056, .040, .037, .034, .032, .031, .022], .02)
            for e in pts[1:3]: d = smin(d, egg(p, pt(e), (.046, .044, .046)), .02)
            d = smin(d, cone(p, pt(w), pt(palm + d_ * .02), .026, .042), .03)
            for f in F:
                d = smin(d, line(p, [pt(x) for x in f], [.0165, .0135, .0115, .0035], .006), .012); d = smin(d, egg(p, pt(f[1]), (.0185,) * 3), .008); d = smin(d, egg(p, pt(f[2]), (.0155,) * 3), .008)
            return smin(d, line(p, [pt(x) for x in th], [.019, .0145, .005], .006), .015) + .003 * noise(p, 22, 8)
        skin("arm", f_arm, pts + [x for f in F for x in f] + th, .07, .0075, FLESH, root)
        # the sleeve: gone at the first elbow, in rags
        def f_sleeve(p, pts=pts, a=a, s=s):
            u = np.clip(((p - A(*pt(pts[0]))) @ A(*pt(pts[1] - pts[0]))) / (pts[1] - pts[0]).length_squared, 0, 2); d = line(p, [pt(a + V3(-.01, -s * .05, .02)), pt(pts[0].lerp(pts[1], .5)), pt(pts[1].lerp(pts[2], .18))], [.070, .066, .082], .03); d = d - .010 * crease(p * A(1, 1, 1.7), 8, 9); d = np.abs(d) - .010
            ang = np.arctan2(p[..., 1] - pts[1].y, p[..., 0] - pts[1].x); return np.maximum(d, (u - (.86 + .20 * np.sin(ang * 3 + s) + .13 * np.sin(ang * 7.3))) * .30)
        skin("sleeve", f_sleeve, [a, pts[1], pts[1].lerp(pts[2], .25)], .14, .0085, JACKET, root)
    # -- the jacket: hangs off the spine, split up the back, and stops where it was torn
    def f_jacket(p):
        d = line(p, [pt(S[1]), pt(S[3]), pt(S[5]), pt(S[7]), pt(S[9])], [.165, .145, .170, .195, .110], .08); d = smin(d, egg(p, pt(chest + back(.74) * -.04), (.205, .245, .205)), .08)
        for a in sh: d = smin(d, cone(p, pt(spine(.86)), pt(a + V3(0, 0, -.01)), .118, .060), .09)
        for i in range(4, 15): t = i / 17; b = spine(t) + back(t) * ([.10, .095, .11, .135, .145, .14, .11, .075][min(7, int(t * 8))] + .045); d = smin(d, egg(p, pt(b), (.034, .024, .034)), .03)      # his spine, through it
        tail = hip + V3(-.10, 0, -.34); d = smin(d, cone(p, pt(S[1]), pt(tail), .165, .225), .07)
        CR = np.stack([A(*pt(tan(.5))) * 1.5, A(0, .8, 0), A(*pt(back(.5)))], 1); hang = np.clip((S[4].z - p[..., 2]) * 3, 0, 1); a_ = np.arctan2(p[..., 1], p[..., 0] - hip.x); d = d - .022 * hang * np.sin(a_ * 9 + 2.5 * noise(p * A(1, 1, .3), 3, 11)) - .013 * crease(p @ CR, 5.5, 12)
        d = np.abs(d) - .0105
        front = (p - A(*pt(chest))) @ A(*pt(-back(.74))); open_ = np.abs(p[..., 1] - sway) - (.055 + .13 * np.clip((chest.z - p[..., 2]) * 1.6, 0, 1) + .02 * np.sin(p[..., 2] * 23)); d = np.where(front > .03, np.maximum(d, -open_), d)                      # hanging open
        below = (S[5].z - .1 - p[..., 2]); d = np.where((p[..., 0] > hip.x + .05) & (np.abs(p[..., 1]) < .095), np.maximum(d, np.clip(below, -.1, .1)), d)
        hem = hip.z - .33 - .06 * np.sin(a_ * 5 + 1) - .09 * np.sin(a_ * 11.7) - .05 * np.sin(a_ * 23); d = np.maximum(d, (hem - p[..., 2]) * .5)
        rip = np.abs(p[..., 1] + .02 * np.sin(p[..., 2] * 14) - .015) - .013 * np.clip((hip.z + .02 - p[..., 2]) * 5, 0, 2); d = np.where((p[..., 0] < hip.x) & (p[..., 2] < hip.z + .02), np.maximum(d, -rip), d)
        for c, r in (((-.02, .19, .30), .055), ((-.12, -.14, .45), .06), ((-.2, -.17, .02), .06)): d = np.maximum(d, -(egg(p, pt(hip + V3(*c)), (r, r * .8, r * 1.5)) + .02 * noise(p, 12, 14)))       # holes
        neck_ = cone(p, pt(spine(.93)), pt(neck + V3(.14, 0, .02)), .075, .085); return np.maximum(d, -neck_)
    skin("jacket", f_jacket, S + sh + [hip + V3(-.12, 0, -.45)], .30, .0095, JACKET, root)
    c0, c1 = spine(.86) + back(.86) * .012, neck + V3(.035, 0, .050)                                                                       # the collar, standing up round his neck
    def f_collar(p):
        ax_ = A(*pt(c1 - c0)); L = float(np.linalg.norm(ax_)); ax_ /= L; v = p - A(*pt(c0)); t = v @ ax_; rad = np.linalg.norm(v - t[..., None] * ax_, axis=-1); d = np.abs(rad - (.108 + .20 * np.clip(t - .02, 0, .2)) - .006 * noise(p, 9, 21)) - .0095
        d = np.maximum(d, np.abs(t - .07) - (.062 + .012 * noise(p, 13, 22))); under_ = v @ A(*pt(-back(.9))); return np.maximum(d, np.where(under_ > 0, .045 + under_ * .2 - np.abs(p[..., 1] - sway), -1))
    skin("collar", f_collar, [c0, c1], .20, .0085, JACKET, root)
    # a bow tie, undone, hanging down his front
    tn = spine(.93) - back(.9) * .10; tube("tie", [pt(tn + V3(0, .05, .02)), pt(tn + V3(.03, .02, -.05)), pt(tn + V3(.02, .035, -.22)), pt(tn + V3(.03, .02, -.30))], .014, TIE, root); tube("tie", [pt(tn + V3(0, -.05, .02)), pt(tn + V3(.03, -.02, -.05)), pt(tn + V3(.03, -.04, -.16)), pt(tn + V3(.02, -.03, -.24))], .014, TIE, root)
    # the bar towel, over the arm on the side you see
    if q["arms"][1] in ("hang", "crook", "fore", "back"):
        e = {"hang": 2, "fore": 2, "back": 2, "crook": 2}[q["arms"][1]]; i1 = 1; m = q["arms"][1]; a = sh[1]; o = lambda x, y, z: V3(x, -y, z); el = a + {"hang": o(-.10, .09, -.42), "back": o(-.18, .10, -.40), "fore": o(.03, .10, -.42), "crook": o(.10, .18, -.45)}[m]
        def f_towel(p, el=el):
            x, y, z = p[..., 0] - el.x, p[..., 1] - el.y, p[..., 2] - el.z; r = np.sqrt((x * .75) ** 2 + y ** 2); d = np.where(z > 0, np.sqrt(r ** 2 + z ** 2) - .066, r - .066 - .10 * np.clip(-z, 0, .5) * .5 - .012 * np.sin(np.arctan2(y, x) * 5 + z * 9)); d = np.abs(d + .008 * noise(p, 8, 20)) - .009
            return np.maximum(np.maximum(d, (-.36 - .05 * np.sin(x * 40) - z) * .7), z - .062)
        skin("towel", f_towel, [el, el + V3(0, 0, -.4)], .13, .008, TOWEL, root)
    # -- the neck and the head: a skull with a skin on, looking out from under its own shoulders
    pitch = -.30 - q["head"][1] * 1.4 + (.0 if q["jaw"] < .7 else .1); HS = 1.32; H = Matrix.Translation(head) @ Matrix.Rotation(-pitch, 4, "Y") @ Matrix.Scale(HS, 4); Hi = np.array(H.inverted(), "f4"); jaw = q["jaw"]
    loc = lambda p: p @ Hi[:3, :3].T + Hi[:3, 3]; w_ = lambda x, y, z: H @ Vector((x, y, z)); nk = [pt(spine(.90)), pt(neck + V3(.06, 0, .03)), pt(neck.lerp(head, .55) + V3(0, 0, .035)), pt(w_(-.055, 0, -.035))]
    ja = .30 + jaw * .42; cj, sj = cos(ja), sin(ja); hx, hz_ = -.035, -.045                                                            # the jaw swings from under the ear
    def jawloc(x, z): dx, dz = x - hx, z - hz_; return hx + dx * cj - dz * sj, hz_ + dx * sj + dz * cj
    def f_head(p):
        d = line(p, nk, [.060, .043, .036, .046], .03)
        for s in (1, -1): d = smin(d, line(p, [tuple(A(*nk[0]) + A(.03, s * .035, .0)), tuple(A(*nk[2]) + A(0, s * .026, -.012)), pt(w_(-.04, s * .045, -.05))], [.012, .010, .012], .01), .018)       # cords
        l = loc(p); x, y, z = l[..., 0], np.abs(l[..., 1]), l[..., 2]; q_ = np.stack([x, y, z], -1)
        h_ = egg(q_, (-.015, 0, .040), (.125, .088, .108)); h_ = smin(h_, egg(q_, (.055, 0, -.030), (.062, .058, .080)), .035); h_ = smin(h_, line(q_, [(.098, .012, .040), (.092, .045, .046), (.055, .078, .034)], [.013, .016, .012]), .02)      # brow
        h_ = smin(h_, line(q_, [(.092, .040, -.030), (.066, .066, -.020), (.0, .080, -.004)], [.012, .014, .010]), .018); h_ = smin(h_, line(q_, [(.108, 0, .030), (.118, 0, .004), (.124, 0, -.012)], [.010, .010, .008]), .012)                    # cheekbones, what's left of a nose
        h_ = cut(h_, egg(q_, (.104, .036, .008), (.040, .028, .027)), .012); h_ = cut(h_, egg(q_, (.070, .074, -.058), (.045, .026, .040)), .02); h_ = cut(h_, egg(q_, (.125, .008, -.022), (.014, .0055, .010)), .005); h_ = cut(h_, egg(q_, (.01, .10, .040), (.045, .022, .040)), .02)
        h_ = cut(h_, egg(q_, (.060, 0, -.120), (.075, .046, .046)), .015)                                                                 # up inside the mouth
        jx, jz = jawloc(x, z); j_ = np.stack([jx, y, jz], -1); J = line(j_, [(-.035, .068, -.040), (-.010, .064, -.092), (.060, .034, -.122), (.100, .010, -.124)], [.016, .017, .016, .020], .02); J = smin(J, egg(j_, (.095, 0, -.122), (.024, .026, .020)), .02)
        h_ = smin(h_, J, .018)
        for t_, r_ in ((.72, .010), (.45, .008)):                                                                                       # skin strung between the jaws
            a_ = A(.045 + .02 * t_, .050, -.062); c = cos(-ja); s2 = sin(-ja); bx, bz = .03 + .03 * t_ - hx, -.105 - hz_; b_ = A(hx + bx * c - bz * s2, .046, hz_ + bx * s2 + bz * c); h_ = smin(h_, cone(q_, a_, b_, r_ * .8, r_), .014)
        e_ = egg(q_, (-.030, .088, .005), (.026, .010, .034)); h_ = smin(h_, e_, .008) * HS; return smin(d, h_, .03) + .0025 * noise(p, 40, 15) + .0012 * noise(p, 90, 16)
    skin("head", f_head, [Vector(n) for n in nk] + [w_(.16, 0, 0), w_(-.15, .1, .16), w_(.05, -.1, -.28), w_(.02, 0, -.27)], .05, .0052, FACE, root)
    for up in (1, 0):                                                                                                                      # teeth: long, and not all there
        for i in range(-4, 5):
            if (i, up) in ((-2, 1), (3, 0), (-4, 0)): continue
            a = i * .24; x, y, z = .050 + .056 * cos(a), .052 * sin(a), -.082; L = (.034 if up else .030) * (1 + .35 * hsh(i, up, 3)); r = .0072 * HS
            if up: p0, p1 = w_(x, y, z + .014), w_(x + .003, y, z - L)
            else:
                c, s2 = cos(-ja), sin(-ja); g = lambda x, z: (hx + (x - hx) * c - (z - hz_) * s2, hz_ + (x - hx) * s2 + (z - hz_) * c); a0, a1 = g(x, -.112), g(x + .002, -.112 + L); p0, p1 = w_(a0[0], y, a0[1]), w_(a1[0], y, a1[1])
            rod("tooth", p0, p1, r, TOOTH, root, r2=r * .28, seg=8)
    eyes = [w_(.090, s * .036, .008) for s in (1, -1)]; [ball("eye", .0088, tuple(e), EYE, root, seg=12) for e in eyes]
    rr = random.Random(5)                                                                                                                 # hair: a few long wet strands
    for i in range(46):
        a = rr.uniform(1.0, 5.28); el_ = rr.uniform(.35, 1.2); x, y, z = -.015 + .128 * cos(a) * cos(el_), .091 * sin(a) * cos(el_), .040 + .111 * sin(el_); p0 = w_(x, y, z); L = rr.uniform(.10, .30); d0 = (H.to_3x3() @ Vector((cos(a) * .5, sin(a), 0))).normalized()
        p1 = p0 + d0 * .028 + Vector((0, 0, -L * .3)); tube("hair", [pt(p0), pt(p1), pt(p1 + d0 * rr.uniform(-.004, .02) + Vector((rr.uniform(-.02, .02), 0, -L * .7)))], rr.uniform(.0016, .0034), HAIR, root, bres=2)
    return root, dict(eyes=eyes, mouth=w_(.085, 0, -.13), hand=[h_[1][1][3] for h_ in hands], head=head)

# ---- the photographs ----
sc = reset(); FW, FH, FT = 3.3, 3.2, .45               # the frame in metres on the screen, and how far his feet stand from its bottom
FLESH = stuff("flesh", (.40, .36, .31), (.19, .145, .14), .42, 7, .5, .35, (.16, .045, .045)); FACE = stuff("face", (.46, .41, .36), (.22, .17, .16), .40, 14, .45, .4, (.19, .07, .07)); JACKET = stuff("jacket", (.62, .60, .53), (.34, .31, .25), .88, 5, .25, 0, (.20, .050, .035))
TROUSER = stuff("trouser", (.055, .050, .054), (.022, .020, .022), .85, 6, .3); SHOE = stuff("shoe", (.02, .018, .018), (.008, .007, .007), .35, 9, .3, .5); TIE = stuff("tie", (.015, .013, .014), (.05, .012, .014), .6, 9, .3); TOWEL = stuff("towel", (.66, .63, .54), (.42, .37, .28), .95, 7, .3, 0, (.20, .035, .025))
TOOTH = stuff("tooth", (.55, .47, .28), (.30, .20, .10), .30, 60, .2, .3); HAIR = stuff("hair", (.03, .026, .024), (.015, .013, .012), .35, 30, .1, .4); EYE = mat("eye", (.6, .05, .02), .3, emit=(1, .10, .04), k=9)
q = bpy.data.cameras.new("c"); q.type = "ORTHO"; q.ortho_scale = max(FH, FW); cam = link(bpy.data.objects.new("c", q)); cam.rotation_euler = FWD.to_track_quat("-Z", "Y").to_euler(); cam.location = UPV * (FH / 2 - FT) - FWD * 30; sc.camera = cam
r = sc.render; r.resolution_x, r.resolution_y = round(FW * PXM), round(FH * PXM); r.film_transparent = True; r.image_settings.color_mode = "RGBA"; bg = sc.world.node_tree.nodes["Background"]; bg.inputs[0].default_value = (.35, .42, .62, 1); bg.inputs[1].default_value = .22
# a cold street from above, and a fire behind him that isn't there
for e_, a_, col, d in ((2.6, .25, (.72, .82, 1), RT * .55 - UPV * .95 + FWD * .45), (5.2, .12, (1, .10, .045), -RT * .95 - FWD * .62 + UPV * .10), (2.4, .2, (1, .16, .07), RT * .9 - FWD * .75 + UPV * .35)):
    l = bpy.data.lights.new("s", "SUN"); l.energy = e_; l.angle = a_; l.color = col; o = link(bpy.data.objects.new("s", l)); o.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
def screen(p): return [round(p.dot(RT) * PXM + FW * PXM / 2, 1), round(FH * PXM - (p.dot(UPV) + FT) * PXM, 1)]
from PIL import Image
if __name__ == "__main__":
    import time; T0 = time.time(); TMP = f"{OUT}/barman"; os.makedirs(TMP, exist_ok=True); cells = []; pts = {}
    for pose in ONLY or POSES:
        root, K = figure(pose)
        for di, rz in (("f", 0), ("b", pi)):
            root.rotation_euler = (0, 0, rz); bpy.context.view_layer.update(); p = f"{TMP}/{di}-{pose}.png"; render(p, SPP, view="Standard"); im = Image.open(p); bb = im.getbbox(); M = root.matrix_world
            cells.append((f"{di}{pose}", im.crop(bb), bb[0], bb[1])); pts[f"{di}{pose}"] = dict(e=[screen(M @ e) for e in K["eyes"]] if di == "f" else [], m=screen(M @ K["mouth"]), h=screen(M @ K["hand"][0]))
        for o in [*root.children, root]: bpy.data.objects.remove(o)
        print(f"[{time.time() - T0:5.0f}s]", pose, flush=True)
    cells.sort(key=lambda c: -c[1].height); SW = 2048; x = y = h = 0; J = {}; pos = []
    for n, im, ox, oy in cells:
        if x + im.width + 1 > SW: x = 0; y += h + 1; h = 0
        pos.append((im, x, y)); J[n] = dict(r=[x, y, im.width, im.height, ox, oy], **pts[n]); x += im.width + 1; h = max(h, im.height)
    S_ = Image.new("RGBA", (SW, y + h + 1)); [S_.paste(im, (a, b)) for im, a, b in pos]; S_.save(f"{OUT}/barman.webp", quality=86, method=6); json.dump({"pxm": PXM, "w": round(FW * PXM), "h": round(FH * PXM), "foot": FT, "at": J}, open(f"{OUT}/barman.json", "w"), separators=(",", ":"))
    print("barman", S_.size, os.path.getsize(f"{OUT}/barman.webp") // 1024, "KB")
