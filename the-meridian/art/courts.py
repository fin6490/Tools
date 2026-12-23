"""The kings, queens and jacks: the portraits' own sculpted head, crowned and robed, drawn double-ended like a proper court card.  python courts.py OUTDIR [samples=40]"""
import sys; A = sys.argv[1:]; sys.argv = [sys.argv[0], A[0], "300", A[1] if len(A) > 1 else "40"]
from busts import *
import busts as B
from PIL import Image, ImageDraw, ImageFont, ImageFilter
TMP = f"{OUT}/courts"; os.makedirs(TMP, exist_ok=True); gold = mat("cgold", (.95, .58, .14), .22, 1); white = mat("erm", (.92, .90, .84), .9, bump=.6, bscale=40); blk = mat("ebl", (.02, .02, .025), .7)
SUIT = {"s": ("♠", "#1c2f78", "#c8981c", "#14161c", "#101018"), "h": ("♥", "#a81226", "#e0a81c", "#1f3f8c", "#b8101c"), "d": ("♦", "#c04a10", "#e8b820", "#8a1030", "#b8101c"), "c": ("♣", "#14603a", "#d8a01c", "#5a1a5e", "#101018")}   # pip, robe, trim, second colour, ink
HAIR = {"s": "#3a2414", "h": "#c87a2c", "d": "#a03a14", "c": "#1a1210"}; SKIN = {"s": "#d89a6c", "h": "#f0c4a0", "d": "#f3cdb0", "c": "#8a5534"}
def dye(m, c): m = m.copy(); p = m.node_tree.nodes["Principled BSDF"]; p.inputs["Base Color"].default_value = (*hexc(c), 1); p.inputs["Subsurface Weight"].default_value = 0; return m
def on(o): o.parent = root; o.hide_render = False; X.append(o); return o
def crown(z0, h, n, gems, wide=1.0, ball_=.07):
    rx, ry = .80 * wide, .98 * wide; q = lambda a, k, z: (rx * k * cos(a), .06 + ry * k * sin(a), z)
    on(loft("bd", [(z0, rx * 1.0, ry * 1.0, 0, .06), (z0 + .05, rx * 1.05, ry * 1.05, 0, .06), (z0 + .25, rx * 1.07, ry * 1.07, 0, .06), (z0 + .30, rx * 1.03, ry * 1.03, 0, .06)], gold, seg=80, cap=False, solid=.04))
    for k in range(n):
        a = k * 2 * pi / n - pi / 2 + .0; w = pi / n * .96; on(finish(mesh("pt", [q(a - w, 1.05, z0 + .27), q(a + w, 1.05, z0 + .27), q(a + w * .35, 1.12, z0 + .27 + h * .5), q(a, 1.17, z0 + .27 + h), q(a - w * .35, 1.12, z0 + .27 + h * .5)], [(0, 1, 2, 3, 4)]), gold, solid=.05, bevel=.012, smooth=False)); on(ball("t", ball_, q(a, 1.18, z0 + .30 + h), gold)); on(ball("g", .075, q(a + w, 1.08, z0 + .15), gems[k % len(gems)], scale=(1, 1, 1.15), seg=24))
def robe(c1, c2, pin):
    for o in L["jacket"] + L["gown"]: pass
    on(loft("rb", [(-2.6, 1.9, .86, 0, .1), (-1.95, 1.84, .80, 0, .1), (-1.68, 1.52, .68, 0, .1), (-1.48, 1.0, .56, 0, .1), (-1.36, .62, .5, 0, .1)], dye(satin, c1), seg=90))
    P = [(1.02 * cos(t), .08 + .66 * sin(t), -1.46 - .34 * max(0, -sin(t)) ** 1.5) for t in [i * 2 * pi / 40 for i in range(40)]]; on(tube("em", P, .215, white, cyclic=True, bres=8)); rr = random.Random(5)
    for i, (x, y, z) in enumerate(P):
        if y < .3: a = rr.uniform(-.9, .9); on(ball("sp", .05, (x * 1.02, y - .20 * cos(a), z + .20 * sin(a)), blk, scale=(.6, .6, 1.3), seg=12))
    [on(tube("lp", [(s * .34, -.80, -1.98), (s * .40, -.86, -2.6)], .09, dye(satin, c2))) for s in (-1, 1)]; on(ball("pn", .15, (0, -.86, -1.90), gold, scale=(1, .5, 1.1))); on(ball("pg", .10, (0, -.93, -1.90), pin, scale=(1, .5, 1.1)))
def figure(r, s):
    global X; X = []; pip, c1, c2, c3, ink = SUIT[s]; h = HAIR[s]; gem = [dye(gloss, "#c01030"), dye(gloss, "#1838b0"), dye(gloss, "#10863c")]; w = dict(skin=SKIN[s], eyes="#f2efe8", iris="#3a4a6a" if s in "hd" else "#4a2c18", pupil="#0a0a0a", glint="#ffffff", lash="#1a1210")
    if r == "K": w.update({"brows": h, "beard_full": h, "hair_bob" if s in "sc" else "hair_long": h, "age": SKIN[s]}); crown(.62, .52, 8, gem, 1.06)
    if r == "Q": w.update({"brows_thin": h, "lashes": "#1a1010", "lips": "#b01c34", "hair_long" if s in "sd" else "hair_bun" if s == "c" else "hair_bob": h, "earrings": "#f1c40f"}); crown(.66, .30, 10, gem[::-1], .99, .055)
    if r == "J":
        w.update({"brows": h, "mouth": "#8a4038", "hair_bob": h}); m = dye(satin, c3); on(loft("cap", [(.60, .86, 1.03, 0, .06), (.70, .93, 1.08, 0, .06), (.86, 1.06, 1.18, .05, .06), (1.05, 1.04, 1.12, .10, .06), (1.18, .78, .85, .12, .06), (1.24, .3, .3, .12, .06), (1.24, .02, .02, .12, .06)], m, seg=80)); on(loft("cb", [(.56, .85, 1.03, 0, .06), (.76, .90, 1.08, 0, .06)], gold, seg=80, cap=False, solid=.05))
        F_ = [(.62, -.80, .80), (.95, -.55, 1.15), (1.18, -.25, 1.50), (1.10, .05, 1.82)]; on(tube("q", F_, .025, dye(clay, "#f4ead0"))); f = dye(clay, "#f0e4c4" if s in "sc" else "#e8c23c")
        for i in range(26): t = i / 25 * 2.999; k = int(t); u = t - k; p = Vector(F_[k]).lerp(Vector(F_[k + 1]), u); l_ = .22 * math.sin(pi * (.12 + .8 * i / 25)); [on(rod("fb", p, p + Vector((sg * l_ * .8 + .06, 0, l_ * .8 + .02 if sg < 0 else -l_ * .25 + .06)), .022, f, r2=.004, seg=6, bevel=0)) for sg in (-1, 1)]
    robe(c1, c3, gem[0 if s in "hd" else 1])
    for n, objs in L.items():
        for o in objs:
            o.hide_render = n not in w; o.is_holdout = False
            if n in w:
                if "m0" not in o: o["m0"] = o.data.materials[0].name if o.data.materials else "clay"
                o.data.materials[0] = dye(bpy.data.materials[o["m0"]], w[n])
    p = f"{TMP}/{r}{s}.png"; render(p, SPP, view="Standard", expo=.15)
    for o in X: bpy.data.objects.remove(o)
    return Image.open(p).convert("RGBA")
W_, H_ = 148, 280; S_ = 2
def court(im, s):                                       # one half, drawn at twice the size, then turned over for the other
    pip, c1, c2, c3, ink = SUIT[s]; w, h = W_ * S_, H_ * S_; hh = h // 2; half = Image.new("RGBA", (w, hh), "#f3e6c4"); d = ImageDraw.Draw(half)
    for i in range(-hh, w, 22): d.line([(i, hh), (i + hh, 0)], fill="#ecdab0", width=5)
    im = im.crop((10, 0, 290, 292)); k = (hh - 4) / im.height * .97; im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS); x, y = (w - im.width) // 2 + 12, 6
    a = im.getchannel("A").filter(ImageFilter.MaxFilter(5)); half.paste(Image.new("RGBA", im.size, "#2a180e"), (x, y), a); half.alpha_composite(im, (max(0, x), y), (max(0, -x), 0)); f = ImageFont.truetype(F_DJV, 74); d.text((36, 40), pip, font=f, fill=ink, anchor="mm")
    out = Image.new("RGBA", (w, h)); out.paste(half, (0, 0)); out.paste(half.rotate(180), (0, hh)); d = ImageDraw.Draw(out)
    d.rectangle([0, hh - 9, w, hh + 9], fill=c2); d.line([(0, hh - 9), (w, hh - 9)], fill="#3a2410", width=3); d.line([(0, hh + 9), (w, hh + 9)], fill="#3a2410", width=3); [d.polygon([(i, hh - 6), (i + 7, hh), (i, hh + 6), (i - 7, hh)], fill=c1) for i in range(8, w, 20)]
    d.rectangle([0, 0, w - 1, h - 1], outline=c1, width=5); d.rectangle([6, 6, w - 7, h - 7], outline=c2, width=3); return out.resize((W_, H_), Image.LANCZOS)
def back(c, l):                                        # the backs: a lattice, and the hotel's M in the middle
    w, h = 296, 420; o = Image.new("RGB", (w, h), "#fbf6ea"); d = ImageDraw.Draw(o); d.rounded_rectangle([18, 18, w - 19, h - 19], 14, fill=c); m_ = Image.new("L", (w, h)); e = ImageDraw.Draw(m_)
    for i in range(-h, w + h, 22): e.line([(i, 0), (i + h, h)], fill=150, width=3); e.line([(i, 0), (i - h, h)], fill=150, width=3)
    for y in range(0, h, 11):
        for x in range(0, w, 22): e.ellipse([x + (y // 11 % 2) * 11 - 3, y - 3, x + (y // 11 % 2) * 11 + 3, y + 3], fill=255)
    k = Image.new("L", (w, h)); ImageDraw.Draw(k).rounded_rectangle([34, 34, w - 35, h - 35], 8, fill=255); o.paste(Image.new("RGB", (w, h), l), (0, 0), Image.composite(m_, Image.new("L", (w, h)), k).point(lambda v: int(v * .75)))
    d.rounded_rectangle([28, 28, w - 29, h - 29], 10, outline=l, width=4); cx, cy = w // 2, h // 2; d.ellipse([cx - 66, cy - 66, cx + 66, cy + 66], fill=c, outline=l, width=5); d.ellipse([cx - 54, cy - 54, cx + 54, cy + 54], outline=l, width=2); d.text((cx, cy - 2), "M", font=ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf", 74), fill=l, anchor="mm"); return o.resize((w // 2, h // 2), Image.LANCZOS)
F_DJV = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"
if __name__ == "__main__":
    todo = [(r, s) for s in "shdc" for r in "JQK"]; S = Image.new("RGB", (W_ * 12, H_))
    if len(A) > 2: todo = [tuple(q) for q in A[2].split(",")]
    for r, s in todo:
        if not os.environ.get("COMPOSE"): figure(r, s)
        if os.path.exists(f"{TMP}/{r}{s}.png"): court(Image.open(f"{TMP}/{r}{s}.png").convert("RGBA"), s).save(f"{TMP}/c-{r}{s}.png")
    for i, (r, s) in enumerate([(r, s) for s in "shdc" for r in "JQK"]):
        if os.path.exists(f"{TMP}/c-{r}{s}.png"): S.paste(Image.open(f"{TMP}/c-{r}{s}.png").convert("RGB"), (i * W_, 0))
    K_ = Image.new("RGB", (148 * 3, 210)); [K_.paste(back(*c), (i * 148, 0)) for i, c in enumerate((("#96142a", "#f0cf8a"), ("#1a4390", "#dfe9fb"), ("#9a6c18", "#fff0c0")))]; K_.save(f"{OUT}/backs.webp", quality=88, method=6)
    S.save(f"{OUT}/courts.webp", quality=88, method=6); print(S.size, os.path.getsize(f"{OUT}/courts.webp"))
