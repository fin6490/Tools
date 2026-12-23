"""The little crest of each table game, modelled: python crests.py OUTDIR [px=192] [samples=40]   a round of felt in a gold rim, with what you play with lying on it"""
import sys
from symbols import *
SANS = F + "dejavu/DejaVuSans-Bold.ttf"; RED, INK = "#c01818", "#141416"
def felt(c): disc([(.001, 0), (.93, 0), (.93, .02), (.001, .02)], m("felt" + c, c, .95, bump=.4, bscale=120), y=.10); disc([(.90, -.03), (.90, .07), (.94, .10), (.98, .07), (1.0, 0), (.98, -.05), (.90, -.05)], gold(), y=.10)
def tilt(e, x, z, rot, y): e.rotation_euler = (0, -radians(rot), 0); e.location = (x, y, z); return e
def card(x, z, rot, rank, suit, y=0, s=1):
    e = tilt(empty("cd"), x, z, rot, y); e.scale = (s, s, s); w, h, r = .36, .50, .06; P = [(sx * (w - r) + r * cos(a), sz * (h - r) + r * sin(a)) for sx, sz, a0 in ((1, 1, 0), (-1, 1, pi / 2), (-1, -1, pi), (1, -1, 3 * pi / 2)) for a in [a0 + k * pi / 12 for k in range(7)]]
    if rank is None: slab(P, .03, m("cardw", "#fbf7ee", .4, coat=.3), 0, .006, e); slab([(a * .88, b * .91) for a, b in P], .034, m("cback", "#8a1428", .4, coat=.3), 0, .002, e); [tube("lt", [(a * .7, -.02, -.4 + b), (a * -.7, -.02, -.4 + b + .28)], .006, gold(), e) for a in (-.4, .4) for b in (.02, .26, .5)]; return e
    c = RED if suit in "♥♦" else INK; k = m("ci" + c, c, .45); slab(P, .03, m("cardw", "#fbf7ee", .4, coat=.3), 0, .006, e); glyph(rank, .40 if len(rank) == 1 else .33, .25, k, .003, .002, SERIF, y=-.021, x=-.17, parent=e); glyph(suit, .58, -.14, k, .003, .002, SANS, y=-.021, x=.05, parent=e); return e
def chip(x, z, c, r=.20, y=-.12, n=1):
    for i in range(n):
        e = tilt(empty("ch"), x + i * .012, z + i * .045, i * 23, y - i * .055); d = disc([(.001, -.03), (r * .96, -.03), (r, -.02), (r, .02), (r * .96, .03), (.001, .03)], m("chip" + c, c, .35, coat=.5)); d.parent = e; w = m("chipw", "#f6f2e6", .4, coat=.5)
        for k in range(6): a = k * pi / 3; box("sp", (r * .26, .066, r * .30), (r * .86 * cos(a), 0, r * .86 * sin(a)), w, e, r=.004, rot=(0, -a, 0))
        ring(r * .62, .008, w, -.032).parent = e
PIP = {1: [(0, 0)], 2: [(-1, 1), (1, -1)], 3: [(-1, 1), (0, 0), (1, -1)], 4: [(-1, 1), (1, 1), (-1, -1), (1, -1)], 5: [(-1, 1), (1, 1), (0, 0), (-1, -1), (1, -1)], 6: [(-1, 1), (1, 1), (-1, 0), (1, 0), (-1, -1), (1, -1)]}
def die(x, z, rot, f, t, s=.30):
    e = grp((.55, -radians(rot), .5), (x, -.34, z)); box("d", (2 * s, 2 * s, 2 * s), (0, 0, 0), m("dier", "#c41420", .06, coat=1), e, r=.07, bseg=6); w = m("pipw", "#fdfaf2", .3)
    for a, b in PIP[f]: q = ball("p", .055, (a * s * .52, -s, b * s * .52), w, e, scale=(1, .25, 1), seg=20)
    for a, b in PIP[t]: ball("p", .055, (a * s * .52, b * s * .52, s), w, e, scale=(1, 1, .25), seg=20)
    for a, b in PIP[7 - f if 7 - f != t else 3]: ball("p", .055, (-s, a * s * .52, b * s * .52), w, e, scale=(.25, 1, 1), seg=20)
def roulette():
    wd = m("rw", "#5a2a10", .22, coat=1, bump=.1); disc([(.70, .02), (.78, .10), (.90, .14), (.99, .10), (1.0, 0), (.99, -.06), (.70, -.06)], wd); n = 37
    for i in range(n): a0, a1 = (i - .46) * 2 * pi / n + pi / 2, (i + .46) * 2 * pi / n + pi / 2; c = "#0a7a34" if i == 0 else "#b81420" if i % 2 else "#121214"; slab([(R * cos(a), R * sin(a)) for R, a in ((.44, a0), (.72, a0), (.72, a1), (.44, a1))], .04, m("rp" + c, c, .3, coat=.6), -.02, .003)
    ring(.72, .014, gold(), -.05); ring(.44, .016, gold(), -.05); disc([(.001, 0), (.43, -.02), (.30, .06), (.10, .10), (.001, .10)], wd); disc([(.001, .05), (.12, .05), (.10, .16), (.05, .22), (.001, .23)], gold()); [(rod("a", (0, -.15, 0), (.26 * cos(a), -.13, .26 * sin(a)), .022, gold(), seg=16), ball("k", .042, (.27 * cos(a), -.13, .27 * sin(a)), gold())) for a in [pi / 4 + k * pi / 2 for k in range(4)]]; ball("bl", .045, (.55 * cos(1.05), -.09, .55 * sin(1.05)), m("ivb", "#fbf8f0", .1, coat=1))
def ship():
    felt("#1b4f72"); W_ = m("sw", "#f6f4ee", .4); R = m("sr", "#b8201c", .35, coat=.4); slab([(-.72, -.08), (.76, -.08), (.56, -.40), (-.56, -.40)], .22, m("sh", "#1c2430", .35, coat=.4), -.08, .03); slab([(-.71, -.10), (.75, -.10), (.72, -.15), (-.68, -.15)], .24, W_, -.08, .005); slab([(-.60, -.33), (.60, -.33), (.56, -.40), (-.56, -.40)], .24, R, -.08, .01)
    box("d1", (1.02, .18, .16), (-.02, -.08, 0), W_, r=.02); box("d2", (.76, .15, .14), (-.04, -.08, .15), W_, r=.02); [ball("p", .026, (-.44 + k * .125, -.18, 0), m("pt", "#ffc860", .3, emit=(1, .62, .22), k=2), scale=(1, .3, 1), seg=14) for k in range(8)]
    for x in (-.24, 0, .24): rod("f", (x, -.08, .20), (x - .03, -.08, .52), .062, R, seg=26); rod("ft", (x - .025, -.08, .45), (x - .031, -.08, .53), .064, black(), seg=26)
    tube("wv", [(-.80 + i * .1, -.18, -.44 + (.03 if i % 2 else 0)) for i in range(17)], .022, m("wvm", "#9fd4f0", .2, coat=1))
def swords():
    felt("#5b1f1f")
    for s in (-1, 1):
        e = tilt(empty("sw"), 0, 0, s * 40, -.10 - (s > 0) * .07); slab([(-.06, -.36), (.06, -.36), (.05, .62), (0, .78), (-.05, .62)], .035, silver(), 0, .012, e); box("gd", (.40, .09, .06), (0, 0, -.38), gold(), e, r=.02); rod("gp", (0, 0, -.40), (0, 0, -.64), .036, m("grip", "#4a2412", .6, bump=.6, bscale=60), e, seg=18); ball("pm", .06, (0, 0, -.68), gold(), e)
    card(-.0, .0, 0, "A", "♠", -.30, .62)
CR = {"bj": lambda: (felt("#0f5a33"), card(-.24, .04, -14, "A", "♠", -.02), card(.24, 0, 12, "K", "♥", -.10), chip(.02, -.62, "#1d1d22", .17, -.2, 2)), "tcp": lambda: (felt("#14507a"), card(-.38, -.06, -20, "Q", "♦", 0), card(0, .06, 0, "K", "♦", -.07), card(.38, -.06, 20, "A", "♦", -.14)),
      "lir": lambda: (felt("#4a2a6b"), card(0, .24, -6, "10", "♣", 0, .95), chip(-.46, -.48, "#c0392b", .20, -.16, 2), chip(0, -.55, "#1f5f8b", .20, -.2, 2), chip(.46, -.48, "#2e7d32", .20, -.16, 2)), "ms": ship, "war": swords, "uth": lambda: (felt("#0f5a33"), card(-.26, .06, -16, None, "", 0), card(.18, .06, 10, "A", "♥", -.09), chip(.46, -.46, "#1d1d22", .22, -.2, 3)),
      "bac": lambda: (felt("#6b1a1a"), card(-.25, .10, -11, "9", "♥", 0), card(.25, .10, 11, "8", "♠", -.08), chip(-.12, -.60, "#d4a020", .18, -.2, 2), chip(.22, -.58, "#1f3a8b", .18, -.16, 1)), "c4": lambda: (felt("#241f3a"), [card(x, -.10 + z, r, "A", s, -.06 * i, .92) for i, (x, z, r, s) in enumerate(((-.48, -.10, -30, "♠"), (-.17, .05, -10, "♥"), (.17, .05, 10, "♣"), (.48, -.10, 30, "♦")))]),
      "craps": lambda: (felt("#0f5a33"), die(-.36, .20, -14, 5, 6), die(.34, -.22, 16, 2, 4)), "roulette": roulette}
if __name__ == "__main__":
    from PIL import Image
    TMP = f"{OUT}/crests"; os.makedirs(TMP, exist_ok=True); S = Image.new("RGBA", (5 * PX, 2 * PX)); cam.data.lens = 96
    for i, k in enumerate(CR): p = f"{TMP}/{k}.png"; CR[k](); render(p, SPP, view="Standard", look="None", expo=-.35); [bpy.data.objects.remove(o) for o in [o for o in bpy.data.objects if o not in KEEP]]; S.paste(Image.open(p).convert("RGBA"), (i % 5 * PX, i // 5 * PX))
    S.save(f"{OUT}/crests.webp", quality=88, method=6); print(list(CR), os.path.getsize(f"{OUT}/crests.webp")); B_ = Image.new("RGBA", S.size, (22, 18, 16, 255)); B_.alpha_composite(S); B_.convert("RGB").save(f"{OUT}/crestt.png")
