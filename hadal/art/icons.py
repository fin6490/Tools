"""HADAL's symbols, drawn as strokes and written out as paths.  python icons.py ../play/js/icons.js [preview.png]"""
import sys, os
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../vale/art"))
from icons import *
from shapely import make_valid
def U(*a): return unary_union([make_valid(g) for g in a])
V = lambda f, n=30: [f(i / n) for i in range(n + 1)]
def ringo(x, y, r, w=S): return dot(x, y, r + w / 2).difference(dot(x, y, r - w / 2))
def spin(g, n, o=(12, 12), a0=0): return U(*[rotate(g, a0 + 360 * i / n, origin=o) for i in range(n)])
def fishy(x, y, s, d=1):
    b = Polygon([(x + s * d * (1.0 * cos(t)), y + s * .52 * sin(t)) for t in [2 * pi * i / 30 for i in range(30)]]); return U(b, Polygon([(x - d * s * .8, y), (x - d * s * 1.6, y - s * .6), (x - d * s * 1.35, y), (x - d * s * 1.6, y + s * .6)])).difference(dot(x + d * s * .5, y - s * .1, s * .13))
D_ = {}
def ic(f): D_[f.__name__.rstrip("_")] = f; return f
@ic
def biolum(): return U(dot(12, 12, 3.6), spin(ln((12, 5.6), (12, 2.4)), 8), spin(dot(12, 6.2, .0001), 1))
@ic
def pressurised(): return U(ringo(12, 12, 3.2), spin(U(ln((12, 1.8), (12, 6.4)), poly((9.6, 5.2), (14.4, 5.2), (12, 7.8), r=.3)), 4))
@ic
def ink(): return U(Polygon([(12 + r * cos(a), 11 + r * sin(a)) for a, r in [(2 * pi * i / 60, 6.3 + 1.7 * sin(5 * 2 * pi * i / 60) + .8 * sin(3 * 2 * pi * i / 60 + 1)) for i in range(60)]]), dot(6, 20, 1.7), dot(18.6, 19, 2), dot(12.4, 21.4, 1.1))
@ic
def lure(): return U(ln((13, 2.4), (13, 14), w=2), arc(9, 14, 4, 0, 180, w=2), poly((3.6, 15.4), (5, 10.6), (7.4, 14.6), r=.3), ringo(13, 3.6, 1.5, 1.4), ln((13, 9), (19, 6), w=1.4), ln((13, 9), (19.4, 10), w=1.4))
@ic
def siphon(): return U(ringo(7, 6.6, 3.4), ringo(16.4, 11.4, 2.5), ringo(8.6, 17.4, 2.9), dot(17.4, 19.6, 1.4))
@ic
def swarm(): return U(fishy(8.6, 6, 4.3), fishy(17, 12, 4.3), fishy(8.6, 18, 4.3))
@ic
def implode(): return U(dot(12, 12, 2.2), spin(U(ln((12, 1.8), (12, 5.4), w=1.7), poly((9.9, 5), (14.1, 5), (12, 8.2), r=.2)), 6))
@ic
def scavenger(): return U(Polygon(bez((3.6, 11), (3, 0), (21, 0), (20.4, 11)) + bez((20.4, 11), (20, 15), (17, 15), (17, 17)) + [(17, 21), (7, 21), (7, 17)] + bez((7, 17), (7, 15), (4, 15), (3.6, 11)))).difference(U(dot(8.4, 10.6, 2.4), dot(15.6, 10.6, 2.4), poly((12, 13.4), (10.9, 15.6), (13.1, 15.6), r=.2), *[ln((x, 18), (x, 21.4), w=.9) for x in (9.6, 12, 14.4)]))
@ic
def pump(): return U(ringo(12, 9.6, 6.6), spin(Polygon(bez((12, 9.6), (13.6, 7), (13, 4.8), (11, 4.2)) + bez((11, 4.2), (10, 6.4), (10.4, 8.4), (12, 9.6))).buffer(.35), 3, (12, 9.6)), poly((3.6, 20), (20.4, 20), (20.4, 21.6), (3.6, 21.6), r=.4), ln((7.6, 15.4), (6, 20)), ln((16.4, 15.4), (18, 20)))
@ic
def venom(): return U(Polygon([(12, 3)] + bez((12, 3), (16, 9.6), (18.6, 11.8), (18.6, 15.2)) + [(12 + 6.6 * cos(t), 15.2 + 6 * sin(t)) for t in [pi * i / 20 for i in range(21)]] + bez((5.4, 15.2), (5.4, 11.8), (8, 9.6), (12, 3))).buffer(0)).difference(U(dot(9.7, 14.4, 1.5), dot(14.3, 14.4, 1.5), ln((10.2, 18.2), (13.8, 18.2), w=1.1), ln((12, 17), (12, 19.4), w=1)))
@ic
def electric(): return poly((13.6, 2.4), (4.8, 13.4), (10.8, 13.4), (9.2, 21.6), (19.2, 9.8), (13, 9.8), r=.5)
@ic
def regrow(): return U(ln((12, 21.6), (12, 10)), Polygon(bez((12, 13), (4, 13), (3, 8), (3, 4.6)) + bez((3, 4.6), (9, 4.6), (12, 8), (12, 13))), Polygon(bez((12, 16.4), (18.6, 16.4), (21, 12), (21, 9)) + bez((21, 9), (15.6, 9), (12, 11.4), (12, 16.4))), ln((7, 21.6), (17, 21.6)))
@ic
def barbed(): return U(dot(12, 12, 4.6), spin(poly((10.6, 8), (13.4, 8), (12, 1.8), r=.2), 10))
@ic
def twin(): return U(*[Polygon(bez((x, 3.4), (x + 6, 7), (x + 6, 14), (x - 1, 21)) + bez((x - 1, 21), (x + 2, 14), (x + 2, 8), (x, 3.4))).buffer(.45) for x in (5, 13.4)])
@ic
def leech(): return U(Polygon([(12, 2.4)] + bez((12, 2.4), (15.6, 8), (18.4, 11), (18.4, 15)) + [(12 + 6.4 * cos(t), 15 + 6.4 * sin(t)) for t in [pi * i / 20 for i in range(21)]] + bez((5.6, 15), (5.6, 11), (8.4, 8), (12, 2.4))).buffer(0)).difference(U(ln((12, 11.4), (12, 18.4), w=1.8), ln((8.5, 14.9), (15.5, 14.9), w=1.8)))
@ic
def shoal(): return U(fishy(9.4, 5.4, 3.6), fishy(17.4, 9.4, 3.6), fishy(8.4, 13, 3.6), fishy(16.8, 17.8, 3.6))
@ic
def molt(): return U(*[arc(12, 13, r, 200, 520 - 180 + 0 * r, w=1.7) for r in (9, 5.8)], ln((3.4, 16.4), (3.4, 20.6), w=1.7), ln((20.6, 16.4), (20.6, 20.6), w=1.7), dot(12, 14, 2.4), ln((7, 20.6), (17, 20.6), w=1.4))
@ic
def frenzy(): return U(*[Polygon([(x - 1.9, 2.6), (x + 1.9, 2.6), (x + .9, 14.6), (x - .9, 14.6)]).buffer(.3) for x in (6, 12, 18)], *[dot(x, 19.4, 1.8) for x in (6, 12, 18)])
@ic
def piercing(): return U(ln((3.4, 20.6), (15, 9), w=2), poly((21.4, 2.6), (18.4, 12.6), (11.4, 5.6), r=.4), ln((3.4, 14.6), (9.4, 20.6), w=1.7))
@ic
def spawner(): return U(*[ringo(x, y, 3.4, 1.7) for x, y in ((8, 7.4), (16.2, 7.8), (12, 15.6))], *[dot(x, y, 1.2) for x, y in ((8, 7.4), (16.2, 7.8), (12, 15.6), (4, 17.6), (20, 17))])
@ic
def devour(): return U(Polygon(bez((2.6, 9), (6, 1.4), (18, 1.4), (21.4, 9)) + [(19, 9), (17.4, 13), (15.2, 9.4), (13.4, 13.4), (12, 9.6), (10.6, 13.4), (8.8, 9.4), (6.6, 13), (5, 9)]), Polygon([(4.4, 16), (6.4, 19), (8.4, 15.6), (10.4, 19), (12, 15.4), (13.6, 19), (15.6, 15.6), (17.6, 19), (19.6, 16)] + bez((19.6, 16), (17, 22.8), (7, 22.8), (4.4, 16)))).buffer(.25)
@ic
def carapace():
    o = Polygon([(12, 2)] + bez((12, 2), (18, 3), (21, 8), (20.4, 14)) + bez((20.4, 14), (19, 19), (15, 21.6), (12, 22)) + bez((12, 22), (9, 21.6), (5, 19), (3.6, 14)) + bez((3.6, 14), (3, 8), (6, 3), (12, 2))); return o.difference(U(ln((12, 5), (12, 19), w=1.2), *[ln((12, y), (12 + d * 6, y - 1.8), (12 + d * 9.6, y + .6), w=1.2) for y in (8.6, 14.6) for d in (-1, 1)]))
@ic
def buoyant(): return U(dot(12, 7.6, 5.6).difference(arc(12, 7.6, 3.2, 190, 260, w=1.3)), ln((12, 13), (12, 15), w=1.6), *[ln(*V(lambda t, y=y: (3 + 18 * t, y + 1.1 * sin(t * 4 * pi))), w=1.8) for y in (17.4, 21)])
@ic
def bloom(): return U(spin(Polygon([(12, 11)] + bez((12, 11), (8.2, 7.6), (9, 3), (12, 2)) + bez((12, 2), (15, 3), (15.8, 7.6), (12, 11))).buffer(-.35), 6), dot(12, 12, .01)).difference(ringo(12, 12, 3.6, 1.1)).union(dot(12, 12, 2.3))
@ic
def attack(): return Polygon(bez((3.6, 3), (9, 1.6), (15, 1.6), (20.4, 3)) + bez((20.4, 3), (20, 11), (15, 15), (12, 22.4)) + bez((12, 22.4), (9, 15), (4, 11), (3.6, 3))).difference(ln(*bez((8.2, 5.4), (8, 10), (9.6, 12.6), (11, 16)), w=1.3))
@ic
def health(): return Polygon(bez((12, 21.6), (4, 15.4), (1.8, 12), (1.8, 8)) + bez((1.8, 8), (1.8, 1.8), (9.6, .8), (12, 6.4)) + bez((12, 6.4), (14.4, .8), (22.2, 1.8), (22.2, 8)) + bez((22.2, 8), (22.2, 12), (20, 15.4), (12, 21.6))).buffer(0).difference(arc(7.6, 7.8, 3, 180, 265, w=1.4))
@ic
def bubble(): return U(ringo(12, 12, 8.6, 2.2), arc(12, 12, 5, 195, 265, w=2))
@ic
def n_battle(): return U(*[g for a in (45, -45) for g in [rotate(U(ln((12, 6), (12, 22), w=1.9), poly((9.4, 7), (14.6, 7), (12, .8), r=.4), ln((9, 17.6), (15, 17.6), w=1.7)), a, origin=(12, 12))]])
@ic
def n_trawl(): return U(ln((2.4, 4), (21.6, 4), w=2), Polygon(bez((3.4, 5), (4, 15), (8, 20.8), (12, 21.4)) + bez((12, 21.4), (16, 20.8), (20, 15), (20.6, 5))).difference(U(*[ln((x, 6.2), (x + d * 14, 20.2), w=2.2) for d in () for x in ()], *[rotate(translate(poly((-1.05, -1.05), (1.05, -1.05), (1.05, 1.05), (-1.05, 1.05), r=.1), 12 + (i - j) * 2.35, 5.4 + (i + j) * 2.35), 45) for i in range(6) for j in range(6) if i + j < 6 and abs(i - j) < 4])))
@ic
def n_graft(): return U(rotate(U(poly((10.2, 13.4), (13.8, 13.4), (13.8, 22), (10.2, 22), r=.5), Polygon(bez((10, 12.4), (8, 7), (9.6, 3), (14, .8)) + [(14, 12.4)]).buffer(.2)), 40, origin=(12, 12)), ln((3, 7), (10, 3.6), w=1.2), *[ln((3.8 + i * 2.2, 4.9 - i * 1.0), (5 + i * 2.2, 7.6 - i * 1.0), w=1.1) for i in range(3)])
@ic
def n_pressure(): return U(ringo(12, 10.6, 8.2, 2), ln((12, 11), (16.6, 7), w=2), dot(12, 11, 1.7), *[ln((12 + 6.4 * cos(a), 10.6 + 6.4 * sin(a)), (12 + 4.6 * cos(a), 10.6 + 4.6 * sin(a)), w=1.1) for a in [radians(150 + i * 60) for i in range(5)]], poly((6.6, 21), (17.4, 21), (15.4, 18.6), (8.6, 18.6), r=.5))
@ic
def n_brood(): return egg()
@ic
def n_chute(): return U(poly((4, 2.6), (7, 2.6), (7, 21.4), (4, 21.4), r=.3), poly((17, 2.6), (20, 2.6), (20, 21.4), (17, 21.4), r=.3), ln((12, 3), (12, 15), w=2.2), poly((8.8, 13.6), (15.2, 13.6), (12, 19.4), r=.4))
@ic
def n_splice(): return dna()
@ic
def n_furnace(): return Polygon([(12, 21.6)] + bez((12, 21.6), (3, 21.6), (3, 12), (8.6, 8.4)) + bez((8.6, 8.4), (9, 11), (10, 11.4), (11, 11)) + bez((11, 11), (13.4, 8), (12, 4), (10.6, 1.8)) + bez((10.6, 1.8), (17, 4), (21, 10), (20, 15)) + bez((20, 15), (19, 20), (15, 21.6), (12, 21.6))).buffer(0).difference(Polygon(bez((12, 19.6), (8, 19), (8.6, 15), (12, 13)) + bez((12, 13), (15.6, 15.4), (15.6, 19), (12, 19.6))))
@ic
def n_boss(): return U(Polygon(bez((2.4, 13.6), (3, 5.6), (21, 5.6), (21.6, 13.6)) + [(20.4, 18.6)] + [(18.6 - i * 2.2, 14.4 if i % 2 else 18.8) for i in range(7)] + [(3.6, 18.6)]), arc(15.4, 6.4, 5.4, 190, 300, w=1.6), dot(19.2, 2.8, 2)).difference(U(dot(8, 11, 1.7), dot(16, 11, 1.7)))
@ic
def n_elite(): return U(Polygon([(3, 5), (7.8, 9.4), (12, 2.4), (16.2, 9.4), (21, 5), (19.4, 17), (4.6, 17)]).buffer(.5), poly((5, 19.4), (19, 19.4), (19, 21.2), (5, 21.2), r=.4)).difference(dot(12, 12.6, 1.8))
@ic
def n_wreck(): return U(Polygon([(2.6, 14.4), (21.4, 11.4)] + bez((21.4, 11.4), (19.6, 18), (16, 19), (5.4, 19.4))).buffer(.4), ln((12, 13), (9.8, 2.6), w=1.8), Polygon([(10.8, 3.4), (17.6, 9.8), (12, 11)]).buffer(.2), ln(*V(lambda t: (2.4 + 19 * t, 21.8 + .5 * sin(t * 6 * pi))), w=1.1))
@ic
def n_air(): return U(ringo(12, 6.6, 4), ringo(6.6, 16, 3.6), ringo(17, 16.2, 3.2), dot(12, 20.6, 1.3), dot(12, 13, 1.1))
@ic
def n_bench(): return U(rotate(U(poly((6.4, 3), (17.6, 3), (17.6, 8.4), (6.4, 8.4), r=.6), ln((12, 8), (12, 22), w=2.8)), 40, origin=(12, 12)))
@ic
def n_secret(): return U(ringo(8, 8, 4.4, 2.2), ln((11.2, 11.2), (20.6, 20.6), w=2.3), ln((16.4, 16.4), (19.2, 13.6), w=2), ln((19.2, 19.2), (21.6, 16.8), w=2))
@ic
def n_echo(): return U(dot(5.4, 12, 2.4), *[arc(5.4, 12, r, -48, 48, w=1.9) for r in (6.4, 10.4, 14.6)])
@ic
def n_start(): return U(ringo(12, 5, 2.4, 1.9), ln((12, 7.6), (12, 20.6), w=2), ln((7.4, 10.6), (16.6, 10.6), w=1.9), arc(12, 12.4, 8.4, 20, 160, w=2), poly((2.2, 13), (6.4, 14), (3, 17.4), r=.2), poly((21.8, 13), (17.6, 14), (21, 17.4), r=.2))
@ic
def n_mutate(): return U(Polygon([(9.4, 3), (14.6, 3), (14.6, 9), (20.4, 19.4), (19, 21.6), (5, 21.6), (3.6, 19.4), (9.4, 9)]).buffer(.3).difference(Polygon([(11.2, 4.6), (12.8, 4.6), (12.8, 9.8), (14.8, 13.4), (9.2, 13.4), (11.2, 9.8)])), ln((8, 2.4), (16, 2.4), w=1.7)).difference(U(dot(10, 17.6, 1.2), dot(14.4, 18.4, .9), dot(13.4, 15.6, .8)))
@ic
def n_moult(): return U(arc(12, 12, 9, -60, 210, w=2), arc(12, 12, 5.2, -60, 210, w=1.8), dot(12, 12, 2), poly((16.4, 1.4), (20.2, 6.6), (14, 6.2), r=.2))
@ic
def n_clone(): return U(*[U(dot(x, 7.4, 3.5), Polygon([(x - 5, 21.4)] + bez((x - 5, 21.4), (x - 5, 10.6), (x + 5, 10.6), (x + 5, 21.4)))) for x in (17,)], U(dot(7.4, 7.4, 3.5), Polygon([(2.4, 21.4)] + bez((2.4, 21.4), (2.4, 10.6), (12.4, 10.6), (12.4, 21.4)))).difference(U(dot(7.4, 7.4, 1.9), Polygon([(4.4, 20)] + bez((4.4, 20), (4.4, 12.8), (10.4, 12.8), (10.4, 20))))))
def path(g):
    g = g.simplify(.03); out = []
    for q in ([g] if g.geom_type == "Polygon" else g.geoms):
        for r in (q.exterior, *q.interiors): out.append("M" + "L".join(f"{x:.1f} {y:.1f}".replace(".0 ", " ").removesuffix(".0") for x, y in r.coords[:-1]) + "Z")
    return "".join(out)
if __name__ == "__main__":
    P = {k: path(f().buffer(0)) for k, f in D_.items()}
    open(sys.argv[1], "w").write("// icons.js — HADAL's symbols on a 24-unit square, written by hadal/art/icons.py\nexport const ICONS = {\n" + "".join(f'  {k}: "{v}",\n' for k, v in P.items()) + "};\n"); print(len(P), os.path.getsize(sys.argv[1]))
    if len(sys.argv) > 2:
        from PIL import Image, ImageDraw
        n = 11; im = Image.new("RGB", (n * 100, (len(D_) + n - 1) // n * 112), (228, 217, 189)); d = ImageDraw.Draw(im)
        for i, (k, f) in enumerate(D_.items()):
            g = f().buffer(0); X, Y = i % n * 100 + 8, i // n * 112 + 6
            for q in ([g] if g.geom_type == "Polygon" else g.geoms): d.polygon([(X + x * 3.5, Y + y * 3.5) for x, y in q.exterior.coords], fill=(40, 32, 22)); [d.polygon([(X + x * 3.5, Y + y * 3.5) for x, y in r.coords], fill=(228, 217, 189)) for r in q.interiors]
            d.text((X, Y + 88), k, fill=(150, 60, 30))
        im.save(sys.argv[2])
