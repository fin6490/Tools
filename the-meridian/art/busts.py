"""Everyone's portrait: one sculpted head and shoulders in plaster, with every hairstyle, hat, beard, collar and pair of
glasses as a layer of its own for the game to dye and put together. There are two heads: the soft one, and with HEAD=m a
masculine one (square jaw, heavy brow, thick neck, broad shoulders) that everything is fitted to and rendered on again.
  HEAD=f python busts.py OUTDIR [px=288] [samples=40]; HEAD=m python busts.py OUTDIR ...; python busts.py OUTDIR 288 0 pack"""
import sys; ARGV = sys.argv[1:]
if len(ARGV) > 3 and ARGV[3] == "pack":                 # both heads' layers on one sheet; his is only kept where it differs ("skin_m" beside "skin")
    import os, glob, json; from PIL import Image, ImageFilter, ImageChops; import numpy as np
    OUT, PX = ARGV[0], int(ARGV[1]); A, B = ({os.path.basename(p)[:-4]: Image.open(p).convert("RGBA") for p in glob.glob(f"{OUT}/busts{t}/*.png")} for t in ("", "_m")); A.pop("t", 0); B.pop("t", 0)
    far = lambda a, b: float(np.abs(np.asarray(a, "f4") * (np.asarray(a, "f4")[..., 3:] / 255) - np.asarray(b, "f4") * (np.asarray(b, "f4")[..., 3:] / 255)).sum() / max(1, 255 * (np.asarray(a)[..., 3] > 9).sum()))
    ims = dict(A); ims.update({n + "_m": b for n, b in B.items() if n not in A or far(A[n], b) > .06}); rr = np.random.default_rng(4)
    for n, im in ims.items():                           # stubble has a soft edge and a grain; so does a buzz cut's
        if n.startswith("beard_stubble"): k = im.getchannel("A"); a = np.asarray(ImageChops.multiply(k.filter(ImageFilter.GaussianBlur(PX / 48)), k), "f4") * rr.uniform(.45, 1.25, (im.height, im.width)); im.putalpha(Image.fromarray(np.clip(a, 0, 255).astype("u1")))
    cells = []
    for n, im in ims.items():
        bb = im.getbbox()
        if bb: cells.append((n, im.crop(bb), bb[0], bb[1]))
    cells.sort(key=lambda c: -c[1].height); SW = 2048; x = y = h = 0; J = {}; pos = []
    for n, im, ox, oy in cells:
        if x + im.width + 1 > SW: x = 0; y += h + 1; h = 0
        pos.append((im, x, y)); J[n] = [x, y, im.width, im.height, ox, oy]; x += im.width + 1; h = max(h, im.height)
    S = Image.new("RGBA", (SW, y + h + 1)); [S.paste(im, (a, b)) for im, a, b in pos]; S.save(f"{OUT}/busts.webp", quality=88, method=6); json.dump({"px": PX, "at": J}, open(f"{OUT}/busts.json", "w"), separators=(",", ":")); print(S.size, len(A), "layers,", len(ims) - len(A), "of them again for him,", os.path.getsize(f"{OUT}/busts.webp"), "bytes"); sys.exit()
from mk import *
MASC = os.environ.get("HEAD") == "m"; M_ = lambda m, f: m if MASC else f   # M_(his, hers)
OUT = ARGV[0]; PX = int(ARGV[1]) if len(ARGV) > 1 else 288; SPP = int(ARGV[2]) if len(ARGV) > 2 else 40
sc = reset(); G = math.exp; g2 = lambda a, s: G(-(a / s) ** 2)
clay = mat("clay", (.8, .8, .8), .75, bump=.10, bscale=160); skinm = mat("skn", (.8, .8, .8), .46, bump=.10, bscale=240); gloss = mat("gls", (.8, .8, .8), .08, coat=1); satin = mat("stn", (.8, .8, .8), .35, coat=.3)
def strands(k=26, d=.03, name="hairm", rough=.42):      # combed: fine ridges running with the hair
    m = mat(name, (.8, .8, .8), rough); nt = m.node_tree; N, K = nt.nodes, nt.links; g = N.new("ShaderNodeTexCoord"); mp = N.new("ShaderNodeMapping"); mp.inputs["Scale"].default_value = (k, k * .16, k * .16); n = N.new("ShaderNodeTexNoise"); n.inputs["Scale"].default_value = 1; n.inputs["Detail"].default_value = 4; K.new(g.outputs["Object"], mp.inputs[0]); K.new(mp.outputs[0], n.inputs[0]); bp = N.new("ShaderNodeBump"); bp.inputs["Strength"].default_value = .9; bp.inputs["Distance"].default_value = d; K.new(n.outputs[0], bp.inputs["Height"]); K.new(bp.outputs[0], N["Principled BSDF"].inputs["Normal"]); return m
hairm = strands()
def front(x, z):                                        # how far the face stands out (or sinks) at a point on the front of it
    if MASC: return frontm(x, z)
    a = abs(x); return (-.115 * g2(a - .29, .17) * g2(z - .06, .13) + .06 * g2(a - .27, .24) * g2(z - .245, .075) + (.05 + .17 * max(0, min(1, (.2 - z) / .45))) * g2(x, .085) * (1 / (1 + G((-.34 - z) * 40))) * (1 / (1 + G((z - .22) * 18)))
        + .10 * g2(x, .105) * g2(z + .235, .085) + .055 * g2(a - .115, .055) * g2(z + .275, .055) - .05 * g2(a - .20, .035) * g2(z + .27, .07) + .05 * g2(a - .42, .19) * g2(z + .17, .17) + .045 * g2(x, .28) * g2(z + .53, .15) + .05 * g2(x, .16) * g2(z + .475, .038) * (1 - .35 * g2(x, .03)) + .06 * g2(x, .14) * g2(z + .575, .045) - .045 * g2(x, .20) * g2(z + .522, .016) - .03 * g2(x, .16) * g2(z + .66, .05) + .085 * g2(x, .19) * g2(z + .84, .13))
def frontm(x, z):                                       # his: a shelf of a brow, a bigger straighter nose, flatter cheeks and lips, a broad chin
    a = abs(x); return (-.120 * g2(a - .29, .17) * g2(z - .05, .13) + .115 * g2(a - .25, .27) * g2(z - .225, .085) + .03 * g2(x, .2) * g2(z - .22, .09) + (.075 + .19 * max(0, min(1, (.22 - z) / .45))) * g2(x, .098) * (1 / (1 + G((-.35 - z) * 40))) * (1 / (1 + G((z - .24) * 18)))
        + .105 * g2(x, .105) * g2(z + .245, .085) + .06 * g2(a - .125, .055) * g2(z + .285, .055) - .055 * g2(a - .235, .04) * g2(z + .29, .08) + .075 * g2(a - .47, .15) * g2(z + .11, .10) - .065 * g2(a - .44, .12) * g2(z + .38, .13) + .15 * g2(x, .22) * g2(z + .90, .15) - .03 * g2(x, .04) * g2(z + .92, .08) - .06 * g2(a - .38, .10) * g2(z + .80, .15)
        + .045 * g2(x, .19) * g2(z + .480, .032) + .055 * g2(x, .15) * g2(z + .575, .034) - .05 * g2(x, .26) * g2(z + .665, .05))
def wide(z):                                            # how wide the head is at a height: hers tapers to the chin, his stays broad to the corner of the jaw
    low = max(0, -z)
    if not MASC: return 1 - .27 * low ** 1.7 + .02 * g2(z - .1, .3)
    if z > 0: return 1 + .02 * g2(z - .1, .3) + min(.22, .085 * z ** 3 / max(.12, math.sqrt(max(0, 1 - z * z))))
    sq = (max(0, 1 - low ** 3.4) ** (1 / 3.4)) / max(math.sqrt(max(0, 1 - low * low)), 1e-3); return (1 - .29 * low ** 1.6) * (1 + (sq - 1) * .78) + .02 * g2(z - .1, .3) + .055 * g2(z + .52, .14)
def headshape(x, y, z, k=1.0):
    """from a point on a ball to a point on a head; -y is the front"""
    low = max(0, -z); sx = wide(z); X, Y, Z = x * .765 * sx, y * (.93 if y < 0 else 1.02) * (1 - (M_(.02, .10) if y < 0 else .42) * low ** 2), z * (1.08 if z > 0 else M_(1.24, 1.10))
    w = max(0, min(1, (-y - .1) / .5)); w = w * w * (3 - 2 * w); Y -= front(X, Z) * w; return X * k, Y * k, Z * k
def skull(name, k=1.0, keep=None, seg=(200, 150), wob=0, rough=0, m=None, solid=0, parent=None):
    me = bpy.data.meshes.new(name); bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=seg[0], v_segments=seg[1], radius=1)
    if keep: bmesh.ops.delete(bm, geom=[v for v in bm.verts if not keep(v.co.x, v.co.y, v.co.z)], context="VERTS")
    for v in bm.verts:
        x, y, z = v.co; kk = k(x, y, z) if callable(k) else k; f = 1 + wob * sin(math.atan2(x, -y + .3) * 23 + z * 5) + rough * sin(x * 31 + z * 17) * sin(y * 29 - z * 13); v.co = headshape(x, y, z, kk * f)
    bm.to_mesh(me); bm.free(); o = link(bpy.data.objects.new(name, me), parent); return finish(o, m or skinm, solid=solid)
L = {}; cur = [None]; root = empty("root")
def lay(n): cur[0] = n
def add(o):
    L.setdefault(cur[0], []).append(o)
    if not o.parent: o.parent = root
    return o
NZ = -1.02                                              # the neck starts under the jaw; shoulders are at about -2.1
# ---- skin ----
lay("skin"); add(skull("head")); add(loft("neck", M_([(-2.15, .80, .56, 0, .12), (-1.85, .60, .49, 0, .12), (-1.55, .545, .48, 0, .1), (-1.2, .54, .49, 0, .08), (-.9, .55, .50, 0, .06), (-.6, .5, .48, 0, .08)], [(-2.15, .62, .5, 0, .12), (-1.75, .47, .43, 0, .12), (-1.4, .43, .42, 0, .1), (-.95, .44, .46, 0, .06), (-.6, .42, .45, 0, .08)]), skinm, seg=48))
add(loft("chest", [(-3.4, 1.5, .70, 0, .1), (-2.75, 1.56, .71, 0, .1), (-2.40, 1.36, .58, 0, .12), (-2.18, .96, .46, 0, .14), (-1.98, .62, .42, 0, .13), (-1.85, .47, .4, 0, .12)], skinm, seg=72))
for s in (-1, 1):                                       # ears
    add(ball("ear", .2, (s * .765, .1, -.02), skinm, scale=(.34, .62, 1.05), seg=30)).rotation_euler = (.12, 0, s * -.35); add(tube("rim", [(s * .80, -.0, -.14), (s * .85, .02, .06), (s * .86, .14, .17), (s * .84, .22, .05), (s * .81, .15, -.12), (s * .79, .06, -.2)], .03, skinm))
    lid = skull  # (the lids are pieces of a slightly larger eyeball)
    for nm, r_, a_, keep in (("up", .150, .42, lambda x, y, z: z > M_(.10, .12)), ("lo", .143, -.2, lambda x, y, z: z < M_(-.44, -.42))):
        me = bpy.data.meshes.new("lid"); bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=40, v_segments=30, radius=1); bmesh.ops.delete(bm, geom=[v for v in bm.verts if not keep(*v.co)], context="VERTS"); [setattr(v, "co", (v.co.x * r_ * 1.12, v.co.y * r_, v.co.z * r_)) for v in bm.verts]; bm.to_mesh(me); bm.free(); o = link(bpy.data.objects.new("lid", me)); finish(o, skinm, solid=.016); o.location = (s * .29, -.705, .065); o.rotation_euler = (.1, 0, s * .16); add(o)
def eyebit(n, r0, r1, m):                               # a cap on the front of each eyeball
    lay(n)
    for s in (-1, 1):
        me = bpy.data.meshes.new(n); bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=40, v_segments=40, radius=r0); r1 and bmesh.ops.delete(bm, geom=[v for v in bm.verts if math.hypot(v.co.x, v.co.z) > r1 or v.co.y > 0], context="VERTS"); bm.to_mesh(me); bm.free(); o = link(bpy.data.objects.new(n, me)); finish(o, m); o.location = (s * .29, -.705, .065); o.rotation_euler = (.0, 0, s * .05); add(o)
eyebit("eyes", .135, 0, gloss); eyebit("iris", .1375, .066, gloss); eyebit("pupil", .1395, .034, gloss); lay("glint"); [add(ball("gt", .013, (s * .29 + .03, -.846, .1), gloss, seg=10)) for s in (-1, 1)]
def onface(x, z, out=0):                                # the point on the skin at x, z as you look at it
    lo, hi = 0, 1
    for y in [i / 200 for i in range(200)]:
        pass
    best = None
    for i in range(400):
        t = i / 400 * pi / 2; zz = z / (1.08 if z > 0 else M_(1.24, 1.10)); r2 = 1 - zz * zz
        if r2 <= 0: return (x, 0, z)
        sx = wide(zz); ux = x / (.765 * sx)
        if ux * ux >= r2: ux = math.copysign(math.sqrt(r2) * .999, ux)
        y = -math.sqrt(r2 - ux * ux); p = headshape(ux, y, zz); best = p; break
    return (best[0], best[1] - out, best[2])
fpt = lambda pts, out=.0: [onface(x, z, out) for x, z in pts]
lay("lash"); [add(tube("ls", M_([(s * .13, -.802, .074), (s * .21, -.862, .124), (s * .31, -.868, .139), (s * .43, -.802, .112)], [(s * .13, -.80, .075), (s * .21, -.862, .128), (s * .31, -.868, .142), (s * .43, -.80, .10)]), M_(.0115, .0135), clay, bres=2)) for s in (-1, 1)]
lay("lashes"); [add(tube("ls", [(s * .13, -.805, .078), (s * .22, -.872, .137), (s * .33, -.875, .152), (s * .45, -.81, .122), (s * .50, -.79, .165)], .021, clay, bres=2)) for s in (-1, 1)]
def brow(n, r, lift, m=hairm):
    lay(n)
    for s in (-1, 1):
        o = tube("bw", [Vector(p) for p in fpt(M_([(s * .105, .205 + lift * .4), (s * .23, .235 + lift), (s * .37, .272 + lift), (s * .52, .238 + lift * .5)], [(s * .12, .235 + lift * .4), (s * .23, .285 + lift), (s * .36, .315 + lift), (s * .48, .275 + lift * .5)]), .0)], r, m); [setattr(bp, "radius", q) for bp, q in zip(o.data.splines[0].bezier_points, M_((.62, 1.02, .85, .3), (1, 1.05, .85, .35)))]; add(o)
brow("brows", M_(.052, .036), 0); brow("brows_thin", .019, .035)
def mouthline(n, r, lips):
    lay(n)
    if lips:
        for zc, h, bow in ((-.475, .036, .35), (-.572, .043, 0)): o = tube("lp", [Vector(p) for p in fpt([(-.21, -.522), (-.1, zc + .008), (-.03, zc + .012), (0, zc + (0 if bow else 0)), (.03, zc + .012), (.1, zc + .008), (.21, -.522)], -.012)], h, satin); [setattr(bp, "radius", q) for bp, q in zip(o.data.splines[0].bezier_points, (.15, .8, 1, .92, 1, .8, .15))]; add(o)
    else: add(tube("ml", [Vector(p) for p in fpt(M_([(-.25, -.535), (-.12, -.532), (0, -.524), (.12, -.532), (.25, -.535)], [(-.22, -.505), (-.11, -.526), (0, -.522), (.11, -.526), (.22, -.505)]), -.006)], r, clay, bres=2))
mouthline("mouth", .013, False); mouthline("lips", 0, True)
lay("age"); [add(tube("ag", [Vector(p) for p in fpt(q, -.005)], .0075, clay, bres=2)) for s in (-1, 1) for q in ([(s * .19, -.27), (s * .27, -.38), (s * .30, -.50)], [(s * .16, -.075), (s * .29, -.115), (s * .42, -.07)], [(s * .52, .08), (s * .60, .10), (s * .64, .13)], [(s * .52, .04), (s * .6, .02), (s * .64, -.01)])]; [add(tube("ag", [Vector(p) for p in fpt([(-.32, z), (-.12, z + .02), (.1, z + .015), (.32, z)], -.005)], .007, clay, bres=2)) for z in (.48, .59)]
# ---- hair: the skull again, a bit bigger, trimmed to a hairline ----
def line(brow_=.60, temple=.42, side=-.05, back=-.62):  # z of the hairline, round the head from the front to the nape
    def keep(x, y, z):
        a = abs(math.atan2(x, -y)) / pi * 180
        if a < 38: h = brow_ - (brow_ - temple) * (a / 38) ** 3
        elif a < 62: h = temple - (temple - side) * ((a - 38) / 24)
        elif a < 82: h = side - .22 * ((a - 62) / 20)
        elif a < 104: h = .20 if a < 100 else .0
        else: h = back + .5 * max(0, 1 - (a - 104) / 26)
        return z > h
    return keep
S_ = (220, 170)
lay("hair_short"); add(skull("h", lambda x, y, z: 1.028 + .085 * max(0, min(1, (z - .28) / .4)), line(.66, .50, -.02), S_, .004, .004, hairm, .025))
def lock(pts, r, m=hairm): o = tube("lk", [Vector(p) for p in pts], r, m, bres=5); [setattr(bp, "radius", q) for bp, q in zip(o.data.splines[0].bezier_points, (.7, 1.1, 1, .25))]; return add(o)
rr = random.Random(5); on = lambda u, v, k: Vector(headshape(sin(u) * sin(v), -cos(u) * sin(v), cos(v), k))      # u round the head from the front, v down from the crown
for v0, v1, n_ in ((.62, 1.02, 13), (.34, .80, 12), (.06, .52, 10)):                # three rows, front to back, each lying over the one behind
    for i in range(n_):
        t = i / (n_ - 1); u = -1.05 + 2.0 * t; w = rr.uniform(-.03, .03); e = v1 + rr.uniform(-.05, .05) - .10 * abs(u); lean = .34
        lock([on(u, v0, 1.09), on(u + lean * .30, v0 + (e - v0) * .35, 1.155 + w), on(u + lean * .7, v0 + (e - v0) * .72, 1.135 + w), on(u + lean, e, 1.05)], .085)
lay("hair_slick"); add(skull("h", lambda x, y, z: 1.05 + .035 * max(0, z), line(.64, .50), S_, .007, 0, hairm, .02))
lay("hair_buzz"); add(skull("h", 1.018, line(.62, .47), S_, 0, .003, clay, .008))
lay("hair_receding"); add(skull("h", 1.045, lambda x, y, z: line(9, 9, .0)(x, y, z) and (z < .62 - .15 * max(0, y) or y > .55) and z > -.62, S_, .008, 0, hairm, .025))
lay("hair_pomp"); add(skull("h", lambda x, y, z: 1.055 + .04 * max(0, z), line(), S_, .006, 0, hairm, .02)); q = add(ball("pm", .5, (0, -.42, .98), hairm, scale=(1.18, .98, .62), seg=60)); [setattr(v, "co", v.co * (1 + .025 * sin(v.co.x * 40))) for v in q.data.vertices]; add(ball("pm", .34, (.08, -.74, .92), hairm, scale=(1.35, .72, .72), seg=48))
def curls(n, lo, r0, r1, num, big=1.1, sd=3):
    rr = random.Random(sd); hl = line(.55, .36, -.08); k = 0
    while k < num:
        u, z = rr.uniform(-pi, pi), rr.uniform(-.62, 1); q = math.sqrt(1 - z * z); x, y = q * sin(u), -q * cos(u)
        if not hl(x, y, z): continue
        p = headshape(x, y, z, big + rr.uniform(-.03, .05)); r = rr.uniform(r0, r1); t = rr.uniform(0, 6); c_ = tube("cu", [(p[0] + r * cos(t + a), p[1] + r * .5 * sin(a * 1.3), p[2] + r * sin(t + a)) for a in (0, 1.5, 3, 4.5, 5.6)], r * .5, hairm, bres=3, res=4); add(c_); k += 1
lay("hair_curly"); add(skull("h", 1.04, line(.58, .40), (90, 60), 0, 0, hairm, .02)); curls("c", 0, .10, .15, 170)
def longhair(z1, wide):
    add(skull("h", lambda x, y, z: 1.075 + .06 * max(0, z), line(.66, .50, .1), S_, .008, 0, hairm, .03)); add(loft("bk", [(z1, .52 * wide, .16, 0, .42), (z1 + .22, .78 * wide, .28, 0, .40), (-.9, .84 * wide, .38, 0, .38), (-.2, .86, .56, 0, .28), (.5, .78, .6, 0, .2)], hairm, seg=60))
    for s in (-1, 1): [add(tube("sd", [(s * .12 * (1 + i * .2), -.78 + i * .05, .84 - i * .02), (s * (.56 + i * .035), -.66 + i * .10, .52), (s * (.79 + i * .03), -.36 + i * .16, .0), (s * (.80 + i * .04) * (wide ** .5), -.22 + i * .15, -.62), (s * (.66 + i * .07) * wide, -.14 + i * .13, z1 + .1 + i * .04)], .12, hairm, bres=5)) for i in range(4)]
lay("hair_long"); longhair(-2.3, 1.12); lay("hair_bob"); longhair(-1.12, 1.0)
lay("hair_pony"); add(skull("h", lambda x, y, z: 1.045 + .03 * max(0, z), line(.66, .52, .1), S_, .007, 0, hairm, .02)); [add(tube("pt", [(.25, .92, .5), (.72 + i * .05, 1.05, .38), (.98 + i * .06, .95, -.2), (.95 + i * .1, .8, -1.0 - i * .12)], .14, hairm, bres=5)) for i in range(3)]
lay("hair_bun"); add(skull("h", lambda x, y, z: 1.045 + .03 * max(0, z), line(.66, .52, .1), S_, .007, 0, hairm, .02)); q = add(ball("bn", .36, (0, .3, 1.32), hairm, scale=(1.05, 1, .85), seg=54)); [setattr(v, "co", v.co * (1 + .03 * sin(math.atan2(v.co.y, v.co.x) * 3 + v.co.z * 22))) for v in q.data.vertices]
lay("hair_beehive"); add(skull("h", lambda x, y, z: 1.07 + .05 * max(0, z), line(.66, .50, .1), S_, .007, 0, hairm, .02)); q = add(loft("bh", [(.55, .82, .84, 0, .02), (.95, .88, .90, 0, .04), (1.35, .80, .82, 0, .08), (1.65, .58, .6, 0, .12), (1.82, .28, .3, 0, .14), (1.86, .05, .05, 0, .14)], hairm, seg=80)); [setattr(v, "co", (v.co.x * (1 + .022 * sin(v.co.z * 26 + math.atan2(v.co.y, v.co.x) * 2)), v.co.y * (1 + .022 * sin(v.co.z * 26 + math.atan2(v.co.y, v.co.x) * 2)), v.co.z)) for v in q.data.vertices]
# ---- beards ----
def chin(k, top, inner=None, narrow=9, wob=.012, m=hairm, sol=.02, rough=.006): return add(skull("bd", k, lambda x, y, z: y < .12 and z < top(abs(x)) and abs(x) < narrow and not (inner and inner(x, z)), S_, wob, rough, m, sol))
lipgap = lambda x, z: (x / .27) ** 2 + ((z + .485) / .075) ** 2 < 1
lay("beard_full"); chin(lambda x, y, z: 1.05 + .10 * max(0, -z - .35), lambda a: -.30 + (.42 if a > .82 else .12 * max(0, a - .3) / .5) - .06 * (a < .2), lipgap)
lay("beard_goatee"); chin(1.05, lambda a: -.32, lipgap, .36)
lay("beard_stubble"); chin(1.012, lambda a: -.31 + .34 * max(0, min(1, (a - .30) / .55)) ** 1.6, lipgap, 9, 0, clay, .002, 0)
def tache(n, r, pts, m=hairm):
    lay(n)
    for s in (-1, 1): o = tube("ms", [Vector(p) for p in fpt([(s * x, z) for x, z in pts], .012)], r, m, bres=5); [setattr(bp, "radius", q) for bp, q in zip(o.data.splines[0].bezier_points, (.8, 1.1, .9, .45, .25, .2))]; add(o)
tache("beard_stache", .066, [(.02, -.375), (.12, -.385), (.23, -.43), (.31, -.50)]); tache("beard_thin", .018, [(.02, -.40), (.10, -.405), (.20, -.435), (.26, -.47)]); tache("beard_curl", .05, [(.02, -.38), (.14, -.40), (.28, -.45), (.40, -.43), (.45, -.35), (.40, -.31)])
# ---- glasses, jewellery ----
rim = lambda x0, rx, rz, r, m, y=-.93: tube("rm", [(x0 + rx * cos(t), y + .05 * abs(x0 + rx * cos(t)) ** 2, .06 + rz * sin(t)) for t in [i * pi / 8 for i in range(16)]], r, m, cyclic=True, bres=3)
arms = lambda r, m: [rod("tm", (s * .52, -.88, .1), (s * .82, .08, .08), r, m, seg=10) for s in (-1, 1)]
lay("glasses"); [add(rim(s * .29, .205, .19, .021, satin)) for s in (-1, 1)]; add(tube("br", [(-.09, -.945, .09), (0, -.985, .115), (.09, -.945, .09)], .018, satin)); [add(o) for o in arms(.016, satin)]
lay("lens"); [add(ball("ln", 1, (s * .29, -.925, .06), gloss, scale=(.195, .02, .18), seg=40)) for s in (-1, 1)]
lay("shades"); 
for s in (-1, 1): o = add(ball("sg", 1, (s * .30, -.90, .035), gloss, scale=(.27, .06, .215), seg=48)); [setattr(v, "co", (v.co.x * (1 - .16 * max(0, -v.co.z)), v.co.y, v.co.z * (.86 if v.co.z > 0 else 1.05))) for v in o.data.vertices]
lay("shadeframe"); [add(tube("rm", [(s * .30 + .275 * cos(t) * (1 - .16 * max(0, -sin(t))), -.915, .035 + .22 * sin(t) * (.86 if sin(t) > 0 else 1.05)) for t in [i * pi / 8 for i in range(16)]], .014, satin, cyclic=True)) for s in (-1, 1)]; add(tube("br", [(-.08, -.95, .15), (0, -.965, .165), (.08, -.95, .15)], .014, satin)); [add(o) for o in arms(.014, satin)]
lay("monocle"); add(rim(.29, .2, .19, .02, satin)); add(tube("cd", [(.47, -.9, -.0), (.62, -.72, -.7), (.6, -.62, -1.7), (.45, -.62, -2.4)], .01, satin)); lay("earrings"); [add(ball("er", .055, (s * .82, .0, -.27), satin, seg=20)) for s in (-1, 1)]
def necklace(n, r, drop, bead): lay(n); pts = [(.62 * sin(a), .12 - .56 * cos(a) , -1.93 - drop * cos(a) ** 2 if cos(a) > 0 else -1.93) for a in [-1.75 + i * 3.5 / 28 for i in range(29)]]; [add(ball("pl", r, p, satin, seg=18)) for p in pts] if bead else add(tube("ch", [(x, y - .02, z) for x, y, z in pts], r, satin))
necklace("pearls", .058, .27, True); necklace("chain", .03, .42, False)
# ---- clothes ----
def shoulders(n, k=1.0, neck=.60, m=clay, top=-1.95, extra=0): lay(n); return add(loft(n, [(-3.6, 1.68 * k, .84 * k, 0, .1, 2.6), (-2.85, 1.76 * k, .86 * k, 0, .1, 2.6), (-2.45, 1.58 * k, .75 * k, 0, .12, 2.5), (-2.22, 1.2 * k, .62 * k, 0, .13), (top, neck + M_(.12, .02), M_(.56, .5), 0, .13)], m, seg=96, cap=False, solid=.03))
def split(o, w0, z0):                                   # open at the throat, in a clean V that closes at z0
    bm = bmesh.new(); bm.from_mesh(o.data); h = -1.9 - z0
    for sd in (-1, 1): bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, 0, z0), plane_no=Vector((h * sd, 0, -w0)).normalized(), dist=1e-5)
    bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, 0, 0), plane_no=(0, 1, 0), dist=1e-5)
    def inside(f): c = f.calc_center_median(); return c.y < 0 and c.z > z0 and abs(c.x) < w0 * (c.z - z0) / h
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if inside(f)], context="FACES"); bm.to_mesh(o.data); bm.free(); return o
flap = lambda s, k=1.0, dz=0, dy=0, m=clay: finish(mesh("fl", [(s * .06 * k, -.60 + dy, -2.22 + dz), (s * .50 * k, -.36 + dy, -1.80 + dz), (s * .62 * k, -.12, -1.72 + dz), (s * .74 * k, -.26 + dy, -2.02 + dz), (s * .40 * k, -.68 + dy, -2.42 + dz)], [(0, 1, 2, 3, 4)]), m, solid=.045, bevel=.012, smooth=False)
band = lambda n, z0, z1, k=M_(1.13, 1.0): loft(n, [(z0, .60 * k, .53 * k, 0, .12), (z1, .52 * k, .47 * k, 0, .12)], clay, seg=60, cap=False, solid=.03)
split(shoulders("shirt_open"), .46, -2.72); [add(flap(s)) for s in (-1, 1)]; add(band("cb", -1.98, -1.72))
shoulders("shirt"); lay("shirt_plain"); shoulders("shirt_plain"); lay("collar"); add(band("cb", -2.02, -1.68)); [add(flap(s, .9, .02, -.05)) for s in (-1, 1)]
split(shoulders("jacket", 1.05, .66), .60, -3.35)
for s in (-1, 1): lay("jacket"); add(finish(mesh("lp", [(s * .50, -.40, -1.88), (s * .74, -.36, -2.10), (s * .92, -.72, -2.52), (s * .76, -.80, -2.60), (s * .10, -.93, -3.42), (s * .02, -.90, -3.42), (s * .42, -.70, -2.42)], [(0, 1, 2, 3, 4, 5, 6)]), clay, solid=.05, bevel=.014, smooth=False))
lay("shirtfront"); add(loft("sf", [(-3.6, 1.0, .80, 0, .08), (-2.6, .9, .74, 0, .1), (-2.2, .72, .60, 0, .13), (-1.93, .60, .5, 0, .13)], clay, seg=60, a0=-pi / 2 - 1.1, a1=-pi / 2 + 1.1, cap=False, solid=.02)); [add(ball("bt", .035, (.0, -.72 - (.09 if z < -2.9 else 0) - .05 * (-2.5 - z), z), satin, seg=12)) for z in (-2.75, -3.1)]
lay("tie"); add(finish(mesh("tk", [(-.10, -.66, -1.98), (.10, -.66, -1.98), (.065, -.71, -2.18), (-.065, -.71, -2.18)], [(0, 1, 2, 3)]), clay, solid=.10, bevel=.03, smooth=False)); add(finish(mesh("tt", [(-.06, -.70, -2.18), (.06, -.70, -2.18), (.20, -.93, -3.5), (-.20, -.93, -3.5)], [(0, 1, 2, 3)]), clay, solid=.05, bevel=.02, smooth=False))
lay("bow"); [add(loft("bw", [(.03, .055, .05), (.16, .13, .07), (.34, .17, .07), (.40, .165, .05)], clay, seg=30)) for s in (-1, 1)]; [setattr(o, "rotation_euler", (0, s * pi / 2, 0)) or setattr(o, "location", (0, -.70, -2.05)) for o, s in zip(L["bow"], (-1, 1))]; add(ball("kn", .075, (0, -.73, -2.05), clay, scale=(.9, .8, 1.1), seg=20))
lay("turtle"); [add(loft("tl", [(z, .57 - i * .02, .53 - i * .02, 0, .1), (z + .09, .62 - i * .02, .58 - i * .02, 0, .1), (z + .2, .56 - i * .02, .52 - i * .02, 0, .1)], clay, seg=60, cap=False, solid=.02)) for i, z in enumerate((-2.0, -1.82, -1.66))]
lay("apron"); add(loft("ap", [(-3.6, 1.05, .93, 0, .08), (-2.9, .85, .92, 0, .08), (-2.72, .78, .88, 0, .09)], clay, seg=50, a0=-pi / 2 - .85, a1=-pi / 2 + .85, cap=False, solid=.03)); [add(tube("st", [(s * .60, -.66, -2.75), (s * .72, -.48, -2.35), (s * .66, .1, -2.05)], .05, clay)) for s in (-1, 1)]
split(shoulders("vest", 1.03, .7), .78, -3.3); lay("vest")
lay("gown"); o = add(loft("gn", [(-3.6, 1.74, .88, 0, .1, 2.6), (-2.75, 1.68, .84, 0, .1, 2.6), (-2.50, 1.55, .77, 0, .1, 2.6)], clay, seg=160, cap=False, solid=.04))
for v in o.data.vertices:
    if v.co.z > -2.6 and v.co.y < 0: v.co.z += .16 * math.exp(-((abs(v.co.x) - .55) / .3) ** 2) - .05
lay("gown"); [add(tube("sp", [(s * .82, -.62, -2.72), (s * .88, -.38, -2.32), (s * .84, .1, -2.12)], .045, clay)) for s in (-1, 1)]
lay("bolo"); [add(tube("bl", [(s * .34, -.50, -1.95), (s * .12, -.68, -2.15), (s * .05, -.76, -2.5), (s * .09, -.88, -3.3)], .022, clay)) for s in (-1, 1)]; lay("bolopin"); add(ball("bp", .11, (0, -.72, -2.2), satin, scale=(1, .4, 1.2), seg=26))
# ---- hats ----
def brimhat(n, w, d, curl, cr, m=clay, dent=True, z=.62, tilt=.06):
    lay("hat_" + n); b_ = add(loft("br", [(0, w, d), (.03, w * 1.01, d * 1.01), (.06, w * .97, d * .97), (.05, .5, .5)], m, seg=90, cap=False, solid=.01, loc=(0, 0, z))); [setattr(v, "co", (v.co.x, v.co.y, v.co.z + curl * (abs(v.co.x) / w) ** 2.4 - .12 * max(0, -v.co.y / d) ** 2 * (1 if curl < .5 else .4))) for v in b_.data.vertices]
    c_ = add(loft("cr", cr, m, seg=80, loc=(0, .02, z)))
    if dent:
        for v in c_.data.vertices:
            if v.co.z > cr[-3][0] * .8: v.co.z -= .16 * g2(v.co.x, .22); 
            if v.co.y < -.2 and v.co.z > .3: v.co.x *= 1 - .20 * g2(v.co.z - .62, .3)
    lay("band_" + n); r0 = cr[0]; add(loft("bn", [(.05, r0[1] * 1.012, r0[2] * 1.012), (.27, r0[1] * 1.004, r0[2] * 1.004)], satin, seg=80, cap=False, solid=.012, loc=(0, .02, z)))
brimhat("fedora", 1.42, 1.38, .16, [(.03, .87, .98), (.35, .85, .95), (.7, .76, .87), (.86, .6, .74), (.88, .3, .5), (.86, .05, .1)]); brimhat("cowboy", 1.75, 1.45, .62, [(.03, .86, .98), (.4, .82, .94), (.8, .70, .88), (.98, .56, .76), (1.0, .28, .5), (.98, .05, .1)]); brimhat("top", 1.22, 1.24, .14, [(.03, .85, .96), (.6, .82, .92), (1.25, .88, .98), (1.29, .86, .96), (1.29, .4, .4), (1.29, .05, .05)], satin, False); brimhat("sun", 1.85, 1.75, -.12, [(.03, .86, .97), (.35, .82, .92), (.58, .62, .7), (.66, .3, .36), (.67, .05, .05)], clay, False)
def peak(m, z, w=.66, l=.62): o = add(loft("pk", [(0, w, l), (.05, w * 1.0, l), (.055, w * .9, l * .9)], m, seg=60, a0=-pi, a1=0, loc=(0, -.62, z))); [setattr(v, "co", (v.co.x, v.co.y, v.co.z - .16 * (v.co.x / w) ** 2 - .10 * max(0, -v.co.y / l))) for v in o.data.vertices]; return o
lay("hat_cap"); add(skull("cp", 1.13, lambda x, y, z: z > .40 - .28 * max(0, y), S_, 0, 0, clay, .03)); peak(clay, .52); add(ball("bt", .06, (0, .02, 1.24), clay, seg=14)); [add(tube("sm", [Vector(headshape(sin(a) * sin(t), -cos(a) * sin(t), cos(t), 1.165)) for t in (.05, .4, .75, 1.05)], .010, clay)) for a in (0, 1.05, -1.05, 2.1, -2.1)]
lay("hat_captain"); add(loft("cc", [(.60, .90, 1.0), (.86, 1.0, 1.12), (1.02, 1.14, 1.24), (1.14, 1.08, 1.18), (1.18, .6, .7), (1.18, .05, .05)], clay, seg=80)); lay("band_captain"); add(loft("cb", [(.46, .88, .99), (.70, .91, 1.02)], clay, seg=80, cap=False, solid=.02)); peak(satin, .46, .7, .5); lay("badge"); add(ball("bg", .13, (0, -1.09, .82), satin, scale=(1, .35, 1), seg=24)); [add(tube("lf", [(s * .1, -1.07, .72), (s * .22, -1.05, .80), (s * .2, -1.07, .95)], .025, satin)) for s in (-1, 1)]
lay("hat_chef"); add(loft("cb", [(.52, .86, .97), (.98, .88, .99)], clay, seg=80)); [add(ball("pf", .5, (.55 * cos(a), .62 * sin(a), 1.30), clay, seg=40)) for a in [i * pi / 4 for i in range(8)]]; add(ball("pf", .62, (0, 0, 1.42), clay, seg=40))
lay("hat_nurse"); add(loft("nc", [(.86, .50, .16, 0, -.45), (1.05, .56, .18, 0, -.42), (1.24, .46, .14, 0, -.36)], clay, seg=50)); lay("cross"); [add(box("cx", q, (0, -.622, 1.05), satin, r=.005)) for q in ((.18, .02, .06), (.06, .02, .18))]
lay("tiara"); add(tube("ti", [(.72 * sin(a), -.72 * cos(a) - .05, .84) for a in [-1.3 + i * .26 for i in range(11)]], .03, satin)); [add(rod("sp", (.72 * sin(a), -.72 * cos(a) - .05, .84), (.72 * sin(a), -.72 * cos(a) - .05, .84 + h_), .045, satin, r2=.006, seg=12)) for a, h_ in ((0, .42), (-.32, .30), (.32, .30), (-.62, .22), (.62, .22), (-.9, .15), (.9, .15))]; lay("gems"); [add(ball("gm", .05, (.74 * sin(a), -.75 * cos(a) - .05, .88), gloss, seg=16)) for a in (0, -.45, .45)]
lay("hat_scarf"); add(skull("sc", lambda x, y, z: 1.09 + .03 * sin(z * 14 + x * 5), lambda x, y, z: z > (.50 if y < 0 and abs(x) < .8 else -.10 if y < .1 else -.7), S_, 0, 0, clay, .03)); lay("hat_beanie"); add(skull("bn", lambda x, y, z: 1.12 + .10 * max(0, z), lambda x, y, z: z > .40 - .30 * max(0, y), S_, .010, 0, clay, .03)); add(loft("tn", [(.34, .90, 1.0), (.42, .96, 1.06), (.58, .96, 1.06), (.66, .90, 1.0)], clay, seg=80, cap=False, solid=.02)); lay("hat_flatcap"); o = add(loft("fc", [(.42, .88, .98), (.66, 1.0, 1.10, 0, -.04), (.92, .92, .98, 0, .0), (1.10, .55, .6, 0, .1), (1.14, .05, .05, 0, .12)], clay, seg=80)); peak(clay, .46, .6, .46)
lay("hat_police"); add(loft("pc", [(.62, .90, 1.0), (.84, 1.02, 1.14), (1.02, 1.24, 1.32), (1.12, 1.18, 1.26), (1.18, .7, .8), (1.18, .05, .05)], clay, seg=80)); lay("band_police"); add(loft("cb", [(.46, .88, .99), (.72, .92, 1.03)], clay, seg=80, cap=False, solid=.02)); peak(satin, .46, .7, .5)

# ---- a shorter neck and broader shoulders ----
def fit(p):
    x, y, z = p
    if z > M_(-1.16, -1.0): return p
    w = max(0, min(1, (-1.95 - z) / .5)); return Vector((x * (1 + M_(.34, .17) * w), y * (1 + M_(.09, .05) * w), (-1.16 + (z + 1.16) * .295 if MASC else -1 + (z + 1) * .42) if z > -1.9 else z + .522))
bpy.context.view_layer.update()
for objs in L.values():
    for o in objs:
        M = o.matrix_world.copy(); I = M.inverted()
        if o.type == "MESH":
            for v in o.data.vertices: v.co = I @ fit(M @ v.co)
        elif o.type == "CURVE":
            for sp in o.data.splines:
                for b in sp.bezier_points: b.co = I @ fit(M @ b.co)
                for b in sp.bezier_points: b.handle_left_type = b.handle_right_type = "AUTO"
                for b in sp.points: b.co = (*(I @ fit(M @ b.co.xyz)), b.co.w)
# ---- the sitting ----
root.rotation_euler = (0, 0, -.30)                      # turned a little to one side
q = bpy.data.cameras.new("c"); q.lens = 116; q.sensor_width = 36; cam = link(bpy.data.objects.new("c", q)); cam.location = (.0, -13.4, .35); cam.rotation_euler = (pi / 2 - .03, 0, 0); sc.camera = cam; r = sc.render; r.resolution_x = r.resolution_y = PX; r.film_transparent = True; r.image_settings.color_mode = "RGBA"
bg = sc.world.node_tree.nodes["Background"]; bg.inputs[0].default_value = (.9, .94, 1, 1); bg.inputs[1].default_value = .30
for e_, sz, loc, col in ((950, 3.0, (-4.5, -7.5, 5.5), (1, .96, .90)), (240, 5, (6.5, -6, .5), (.80, .88, 1)), (900, 2.2, (4.8, 5.5, 4.2), (1, .93, .82)), (380, 2.2, (-5.5, 4.5, 2.5), (.8, .88, 1))):
    l = bpy.data.lights.new("k", "AREA"); l.energy = e_ * .74; l.size = sz; l.color = col; o = link(bpy.data.objects.new("k", l)); o.location = loc; o.rotation_euler = (Vector((0, 0, -.5)) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
FACE = {"skin", "eyes", "iris", "pupil", "lash"}
def worn(n):
    s = set(FACE)
    if n.startswith(("shirt", "jacket", "vest", "gown")) and n not in ("shirtfront",): return s
    if n in ("tie", "bow", "bolo", "bolopin", "collar"): return s | {"shirtfront"} - ({"shirtfront"} if n == "collar" else set())
    if n in ("apron",): return s | {"shirt_open"}
    if n.startswith("band_"): return s | {"hat_" + n[5:]}
    if n == "badge": return s | {"hat_captain", "band_captain"}
    if n == "cross": return s | {"hat_nurse"}
    if n == "gems": return s | {"tiara"}
    if n in ("lens",): return s | {"glasses"}
    if n == "shadeframe": return s | {"shades"}
    return s
if __name__ == "__main__":
    from PIL import Image
    TMP = f"{OUT}/busts{M_('_m', '')}"; os.makedirs(TMP, exist_ok=True); cells = []
    if len(ARGV) > 3 and ARGV[3] == "test":                 # a few people, dyed in the scene, to judge the sculpting
        D = dict(skin="#e0ac69", eyes="#f2efe8", iris="#5a3a22", pupil="#0a0a0a", glint="#ffffff", lash="#1a1210"); ims = []
        men = ({"skin": "#f0c19a", "hair_short": "#3a2a1e", "brows": "#3a2a1e", "mouth": "#7a3b2e", "shirt_open": "#4a7a46"}, {"skin": "#a5714a", "hair_buzz": "#111111", "brows": "#111111", "mouth": "#5a2a20", "shirt_open": "#2f3e5c", "beard_stubble": "#3a2a20"}, {"skin": "#f3d1b5", "brows": "#5a3a22", "mouth": "#7a3b2e", "shirtfront": "#e8e8e8", "collar": "#f4f4f4", "tie": "#a3242e", "jacket": "#2f3e5c"}, {"skin": "#e0ac69", "hair_slick": "#2b1d14", "brows": "#2b1d14", "beard_full": "#2b1d14", "mouth": "#7a3b2e", "shirt_plain": "#1f5f8b", "turtle": "#184a6e"}, {"skin": "#c68863", "hair_long": "#2b1d14", "brows": "#2b1d14", "beard_goatee": "#2b1d14", "mouth": "#7a3b2e", "shirt_open": "#7a2131"})
        for wear in men if MASC else ({"skin": "#e8b58f", "hair_short": "#4a2a18", "brows": "#4a2a18", "mouth": "#7a3b2e", "shirtfront": "#e8e8e8", "collar": "#f4f4f4", "tie": "#a3242e", "jacket": "#2f3e5c", "beard_stubble": "#6a4a38"}, {"skin": "#f3d1b5", "hair_long": "#a03a1a", "brows_thin": "#6a2a18", "lips": "#b8434e", "lashes": "#1a1010", "gown": "#5a1a7a", "pearls": "#fbf7ee", "earrings": "#f1c40f"}, {"skin": "#a5714a", "hat_fedora": "#4b3b33", "band_fedora": "#1d1715", "hair_short": "#111111", "brows": "#111111", "beard_full": "#1a1412", "shirt_open": "#6b4a12", "chain": "#f5c542", "mouth": "#5a2a20", "glasses": "#222222"}, {"skin": "#f0c19a", "hair_curly": "#c8913f", "brows": "#8a5a2b", "beard_curl": "#c8913f", "shirt_plain": "#1f5f8b", "turtle": "#184a6e", "mouth": "#7a3b2e", "monocle": "#d4af37", "age": "#a87858"}):
            w = {**D, **wear}
            for n, objs in L.items():
                for o in objs:
                    o.hide_render = n not in w
                    if n in w:
                        src = (o.data.materials[0] if o.data.materials else clay); m = src.copy(); m.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (*hexc(w[n]), 1); m.node_tree.nodes["Principled BSDF"].inputs["Subsurface Weight"].default_value = 0; o["m0"] = 1; o.data.materials[0] = m; ims_ = 0
            p = f"{TMP}/t.png"; render(p, 14, view="Standard"); ims.append(Image.open(p).convert("RGBA").copy())
        S = Image.new("RGB", (PX * len(ims), PX), (62, 68, 84)); [S.paste(i, (PX * k, 0), i) for k, i in enumerate(ims)]; S.save(f"{OUT}/bustt{M_('_m', '')}.png"); sys.exit()
    for n in (os.environ["ONLY"].split(",") if "ONLY" in os.environ else L):            # ONLY=skin,lash,... to do a few again
        w = worn(n)
        for k, objs in L.items():
            for o in objs: o.hide_render = not (k in w or k == n); o.is_holdout = k != n
        p = f"{TMP}/{n}.png"
        if not (os.environ.get("RESUME") and os.path.exists(p) and os.path.getmtime(p) > os.path.getmtime(__file__)): render(p, SPP, view="Standard")
