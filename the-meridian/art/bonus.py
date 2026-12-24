"""The slots' bonus games, modelled: python bonus.py OUTDIR [samples=48] [rim,helm,hub,ptr,safe,open,poster]
the paddlewheel's frame and the ship's wheel round the captain's one (the wedges are drawn in between), hub and pointer, the safe shut and open, and the paper the posters are printed on"""
import sys; A = sys.argv[1:]; WHAT = (A[2] if len(A) > 2 else "rim,helm,hub,ptr,safe,open,poster").split(","); sys.argv = [sys.argv[0], A[0], "192", A[1] if len(A) > 1 else "48"]
from symbols import *
from PIL import Image, ImageDraw, ImageFont, ImageFilter
TMP = f"{OUT}/tmp"; os.makedirs(TMP, exist_ok=True); cam.data.type = "ORTHO"; cam.location = (0, -8, 0); cam.rotation_euler = (pi / 2, 0, 0)
def shoot(name, w, h, span, expo=-.3, sky=.18, q=90):
    bg.inputs[1].default_value = sky; r = sc.render; r.resolution_x, r.resolution_y = w, h; cam.data.ortho_scale = span * max(w, h) / w; p = f"{TMP}/{name}.png"; render(p, SPP, view="Standard", look="None", expo=expo)
    for o in [o for o in bpy.data.objects if o not in KEEP]: bpy.data.objects.remove(o)
    Image.open(p).convert("RGBA").save(f"{OUT}/{name}.webp", quality=q, method=6); print(name, os.path.getsize(f"{OUT}/{name}.webp"), flush=True)
def hoop(rings, mt): o = turn(rings, mt, seg=140, cap=False); o.rotation_euler = (pi / 2, 0, 0)
pt = lambda r, a, y=0: (r * cos(a), y, r * sin(a))
def turnto(o, a, r=0, y=0): o.rotation_euler = (0, -a, 0); o.location = (r * cos(a), y, r * sin(a)); return o
mah = lambda: m("mah", "#5e2410", .16, coat=1, bump=.12, bscale=12); redp = lambda: m("rdp", "#b3161c", .2, coat=1); crm = lambda: m("crm", "#efe3c6", .3, coat=.6); blub = lambda i: mat("blb" + str(i), (1, .8, .4), .3, emit=((1, .74, .3), (1, .45, .2))[i], k=(7, 5)[i])
def rim():      # the paddles go round the outside, red and cream, with a brass hoop either side of the bulbs
    for i in range(24):
        a = i * pi / 12 + pi / 24; e = turnto(grp(), a, 1.36, .10); box("pd", (.23, .12, .27), (0, 0, 0), (redp(), crm())[i % 2], e, r=.02, bseg=3); [ball("bt", .016, (.06, -.065, z), brass(), e, seg=10) for z in (-.08, .08)]
    hoop([(1.005, .02), (1.02, .10), (1.10, .16), (1.18, .14), (1.27, .08), (1.29, -.05), (1.005, -.05), (1.005, .02)], mah())
    ring(1.015, .028, gold(), y=-.11, n=96); ring(1.262, .022, gold(), y=-.10, n=96); ring(1.33, .016, brass(), y=.02, n=96)
    for i in range(32): a = i * pi / 16; turnto(o := grp(), a, 1.135, -.155); disc([(.0, .01), (.042, .012), (.05, 0)], gold(), o, seg=20); ball("lb", .031, (0, -.022, 0), blub(i % 2), o, seg=14)
    shoot("rim", 720, 720, 3.0)
def helm():     # eight turned handles on a mahogany ring
    hoop([(1.005, .02), (1.02, .12), (1.09, .17), (1.17, .12), (1.19, -.05), (1.005, -.05), (1.005, .02)], mah()); ring(1.015, .026, gold(), y=-.12, n=96); ring(1.095, .014, gold(), y=-.168, n=96)
    for i in range(8):
        a = i * pi / 4 + pi / 8; o = turn([(.05, 0), (.075, .02), (.05, .05), (.045, .10), (.075, .17), (.06, .24), (.04, .27), (.052, .29), (.03, .315), (.001, .32)], mah(), seg=32); o.rotation_euler = (0, pi / 2 - a, 0); o.location = pt(1.15, a, 0); disc([(0, .02), (.05, .015), (.06, 0)], gold(), y=-.165, seg=24).location = pt(1.095, a, -.165); g = turn([(.066, 0), (.07, .02), (.066, .04)], brass(), seg=24); g.rotation_euler = (0, pi / 2 - a, 0); g.location = pt(1.185, a, 0)
    shoot("helm", 720, 720, 3.0)
def hub(): disc([(1, 0), (.98, .10), (.86, .16), (.80, .10), (.62, .10), (.56, .18), (.40, .26), (.2, .30), (0, .31)], gold(), seg=120); ring(.71, .035, redp(), y=-.10, n=64); [ball("rv", .045, pt(.90, i * pi / 6, -.15), brass(), seg=14) for i in range(12)]; slab(star(5, .30, .125), .05, redp(), y=-.32, bev=.015); shoot("hub", 160, 160, 2.08)
def ptr():
    q = [(-.52, .62), (0, .80), (.52, .62), (.40, .10), (0, -.92), (-.40, .10)]; slab([(x * 1.16, z * 1.10) for x, z in q], .16, gold(), y=.05, bev=.05); slab([(x * .80, z * .80) for x, z in q], .20, redp(), y=-.06, bev=.05); disc([(.17, 0), (.16, .06), (.08, .09), (0, .10)], gold(), y=-.14, seg=40).location = (0, -.14, .32); shoot("ptr", 120, 180, 1.34)
def body(face):
    box("sb", (1.86, .5, 1.86), (0, .25, 0), face, r=.09, bseg=5); [box("sf", s, l, steel(), r=.03, bseg=4) for s, l in (((1.86, .12, .14), (0, 0, .86)), ((1.86, .12, .14), (0, 0, -.86)), ((.14, .12, 1.86), (.86, 0, 0)), ((.14, .12, 1.86), (-.86, 0, 0)))]; [ball("rv", .035, (x, -.06, z), brass(), seg=12) for x in (-.86, .86) for z in (-.86, -.43, 0, .43, .86)]
grn = lambda: m("sfg", "#22302c", .28, .35, coat=.7, bump=.05, bscale=30)
def safe():
    body(grn()); box("dr", (1.5, .16, 1.5), (0, -.06, 0), grn(), r=.06, bseg=5); q = .66; [box("pin", z, l, gold(), r=.004) for z, l in (((2 * q, .02, .02), (0, -.142, q)), ((2 * q, .02, .02), (0, -.142, -q)), ((.02, .02, 2 * q), (q, -.142, 0)), ((.02, .02, 2 * q), (-q, -.142, 0)))]
    [rod("hg", (-.80, -.10, z - .13), (-.80, -.10, z + .13), .055, brass(), seg=20) for z in (-.5, .5)]
    disc([(.40, 0), (.39, .05), (.33, .06), (.32, .02), (0, .02)], brass(), y=-.14, seg=80).location = (.12, -.14, .20); disc([(.29, 0), (.28, .08), (.12, .10), (.10, .16), (0, .17)], m("dial", "#0c0d10", .2, coat=1), seg=80).location = (.12, -.15, .20)
    for i in range(40): a = i * pi / 20; o = box("tk", (.05 if i % 5 == 0 else .028, .006, .009), (0, 0, 0), crm(), r=0); o.rotation_euler = (0, -a, 0); o.location = (.12 + .245 * cos(a), -.238, .20 + .245 * sin(a))
    slab([(-.035, .47), (.035, .47), (0, .41)], .03, redp(), y=-.21, bev=.004).location.x = .12; [rod("hd", (.12, -.25, -.42), (.12 + .27 * cos(a), -.27, -.42 + .27 * sin(a)), .028, silver(), seg=16) for a in (.5, .5 + 2 * pi / 3, .5 + 4 * pi / 3)]; [ball("hb", .05, (.12 + .27 * cos(a), -.27, -.42 + .27 * sin(a)), silver(), seg=16) for a in (.5, .5 + 2 * pi / 3, .5 + 4 * pi / 3)]; disc([(.12, 0), (.11, .10), (.05, .13), (0, .13)], brass(), seg=40).location = (.12, -.16, -.42)
    shoot("safe", 220, 220, 1.98)
def open_():    # the door swung back to the left, dark inside with a lamp on it
    ins = m("ins", "#0c0e10", .7); body(grn())
    for o in [o for o in bpy.data.objects if o.name.startswith("sb")]: bpy.data.objects.remove(o)
    box("bk", (1.7, .05, 1.7), (0, .9, 0), ins, r=0); [box("wl", s, l, m("insw", "#23292c", .5, .4), r=0) for s, l in (((.05, .9, 1.7), (-.80, .45, 0)), ((.05, .9, 1.7), (.80, .45, 0)), ((1.7, .9, .05), (0, .45, .80)), ((1.7, .9, .05), (0, .45, -.80)))]; box("dr", (.18, .5, 1.52), (-.86, -.26, 0), grn(), r=.05, bseg=4); [rod("bl", (-.76, -.38, z), (-.70, -.38, z), .05, silver(), seg=16) for z in (-.5, 0, .5)]
    l = bpy.data.lights.new("in", "POINT"); l.energy = 45; l.color = (1, .82, .5); l.shadow_soft_size = .1; o = link(bpy.data.objects.new("in", l)); o.location = (0, .35, .55); shoot("safe-open", 220, 220, 1.98)
def poster():   # old paper, printed: foxed, curled at the corners, a nail at the top
    import numpy as np
    W_, H_, k = 300, 396, 2; rg = np.random.default_rng(17); w, h = W_ * k, H_ * k
    def cloud(n, s=0): return np.asarray(Image.fromarray((np.random.default_rng(s).random((n * h // w + 1, n)) * 255).astype("uint8")).resize((w, h), 3), float) / 255
    f = .5 * cloud(5, 1) + .3 * cloud(14, 2) + .2 * cloud(60, 3); y, x = np.mgrid[0:h, 0:w]; ed = np.minimum(np.minimum(x, w - x), np.minimum(y, h - y)) / w; v = 1 - .42 * np.exp(-ed / .045) - .20 * (f - .5) - .05 * (cloud(300, 4) - .5) * 2; base = np.array([226, 196, 142.])
    im = np.clip(base[None, None] * v[..., None] * np.array([1, .985, .95])[None, None] ** (1 + 2 * (1 - v[..., None])), 0, 255); fold = lambda d: 1 - .14 * np.exp(-(d / 3.) ** 2) + .07 * np.exp(-((d - 5) / 4.) ** 2); im *= fold(np.abs(y - h * .5) + (cloud(20, 5) - .5) * 6)[..., None]; im = Image.fromarray(np.clip(im, 0, 255).astype("uint8")).convert("RGBA")
    jag = lambda n, s: [(q - .5) * 9 for q in np.random.default_rng(s).random(n)]; n = 46; P = [(6 + w_ * (w - 12) / n, 9 + j) for w_, j in enumerate(jag(n + 1, 6))] + [(w - 8 + j, 9 + i * (h - 18) / n) for i, j in enumerate(jag(n + 1, 7))] + [(w - 6 - i * (w - 12) / n, h - 9 + j) for i, j in enumerate(jag(n + 1, 8))] + [(8 + j, h - 9 - i * (h - 18) / n) for i, j in enumerate(jag(n + 1, 9))]
    ms = Image.new("L", (w, h), 0); ImageDraw.Draw(ms).polygon(P, fill=255); im.putalpha(ms.filter(ImageFilter.GaussianBlur(1)))
    d = ImageDraw.Draw(im); ink = (52, 26, 12, 225); fn = ImageFont.truetype(ROMAN, 100); t = "WANTED"; bw = d.textlength(t, font=fn); tm = Image.new("RGBA", (int(bw) + 8, 120), 0); ImageDraw.Draw(tm).text((4, 4), t, font=fn, fill=ink); tm = tm.resize((int(w * .80), 118)); im.alpha_composite(tm, (int(w * .10), 44)); d.line([(w * .1, 162), (w * .9, 162)], fill=ink, width=5); d.line([(w * .1, 172), (w * .9, 172)], fill=ink, width=2)
    d.rectangle([w * .16, 188, w * .84, h - 176], outline=ink, width=4); shade = Image.new("RGBA", (w, h), 0); ImageDraw.Draw(shade).rectangle([w * .16 + 4, 192, w * .84 - 4, h - 180], fill=(96, 62, 30, 88)); im.alpha_composite(shade)
    d = ImageDraw.Draw(im); d.ellipse([w / 2 - 13, 14, w / 2 + 13, 40], fill=(38, 34, 32, 255)); d.ellipse([w / 2 - 8, 17, w / 2 + 2, 27], fill=(150, 144, 136, 255)); im.resize((W_, H_), Image.LANCZOS).save(f"{OUT}/poster.webp", quality=86, method=6); print("poster", os.path.getsize(f"{OUT}/poster.webp"))
for w_ in WHAT: {"open": open_}.get(w_, globals().get(w_))()
