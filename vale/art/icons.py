"""VALE's own icon set, drawn as strokes and built into a small font (private-use code points).
   python icons.py OUT.woff2 [preview.png]"""
import sys
from math import sin, cos, pi, radians
from shapely.geometry import LineString, Polygon, Point
from shapely.ops import unary_union
from shapely.affinity import rotate, translate
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen

S = 1.9   # stroke weight on a 24 grid, y down
def ln(*p, w=S, closed=False):
    p = list(p) + ([p[0]] if closed else []); return LineString(p).buffer(w / 2, quad_segs=5)
def cv(f, a, b, n=22, w=S): return ln(*[f(a + (b - a) * i / n) for i in range(n + 1)], w=w)
def arc(x, y, r, a, b, w=S, ry=None): return cv(lambda t: (x + r * cos(radians(t)), y + (ry or r) * sin(radians(t))), a, b, w=w)
def dot(x, y, r): return Point(x, y).buffer(r, quad_segs=8)
def poly(*p, r=.5): return Polygon(p).buffer(r, quad_segs=4)
def bez(p0, p1, p2, p3, n=14): return [tuple((1 - t) ** 3 * a + 3 * (1 - t) ** 2 * t * b + 3 * (1 - t) * t * t * c + t ** 3 * d for a, b, c, d in zip(p0, p1, p2, p3)) for t in [i / n for i in range(n + 1)]]
def U(*a): return unary_union(a)

def dna():
    f = lambda s: lambda t: (12 + s * 5 * cos(t), 2.5 + 19 * t / (2 * pi) / .95)
    g = U(cv(f(1), 0, 5.97), cv(f(-1), 0, 5.97)); bars = [ln((12 - 5 * abs(cos(t)) + .5, y), (12 + 5 * abs(cos(t)) - .5, y), w=1.3) for t in (.35, 2.75, 3.55, 5.75) for y in [2.5 + 19 * t / (2 * pi) / .95]]
    return rotate(U(g, *bars), 32, origin=(12, 12))
def bolt(): return poly((13.6, 2.6), (5.2, 13.4), (10.8, 13.4), (9.4, 21.4), (18.8, 9.8), (12.9, 9.8), r=.5)
def arm():   # a gauntlet: cuff, palm, three hooked claws, a port
    c = poly((6.2, 21), (17.8, 21), (16.8, 15.2), (7.2, 15.2), r=.6); p = poly((7.2, 13.2), (16.8, 13.2), (17.4, 9.4), (6.6, 9.4), r=.6)
    k = [ln(*bez((x, 9.4), (x + d * .6, 6), (x + d * .4, 4), (x - d * .9 + (0 if d else .0), 2.4)), w=2.3) for x, d in ((7.9, -1.6), (12, 0.01), (16.1, 1.6))]
    return U(c, p, *k).difference(dot(12, 18.1, 1.5))
def hand():
    f = [ln((x, 13), (x, y), w=2.5) for x, y in ((7.9, 5.6), (11.1, 3.6), (14.3, 4.2), (17.4, 6.6))]; return U(*f, poly((7.6, 12), (17.7, 12), (17.4, 17), (15, 20.8), (10.6, 20.8), (7.6, 17.4), r=.9), ln((8, 17), (4.2, 12.4), w=2.5))
def fang(): return U(Polygon(bez((5, 4), (9, 2.2), (15, 2.2), (19, 4)) + bez((19, 4), (19.4, 11), (15.4, 15.4), (12.4, 22)) + bez((12.4, 22), (8.2, 16), (4.6, 11), (5, 4))).buffer(.3)).difference(ln(*bez((9, 6.4), (8.8, 10), (9.8, 13), (11.4, 15.6)), w=1.3))
def shield():
    o = Polygon([(12, 2.2)] + bez((12, 2.2), (14.6, 4.2), (17.4, 5), (20, 5)) + bez((20, 5), (20.2, 13), (17.4, 18.6), (12, 21.8)) + bez((12, 21.8), (6.6, 18.6), (3.8, 13), (4, 5)) + bez((4, 5), (6.6, 5), (9.4, 4.2), (12, 2.2))); return o.difference(o.buffer(-1.9)).union(o.buffer(-4.2).intersection(Polygon([(0, 0), (12, 0), (12, 24), (0, 24)])))
def frost(): return U(*[rotate(U(ln((12, 12), (12, 2.4), w=1.7), ln((9.4, 4.2), (12, 6.8), (14.6, 4.2), w=1.5)), a, origin=(12, 12)) for a in range(0, 360, 60)])
def lock(): return U(poly((5.6, 11), (18.4, 11), (18.4, 20.8), (5.6, 20.8), r=.8), ln((8, 11), (8, 7.6), w=2.1), ln((16, 11), (16, 7.6), w=2.1), arc(12, 7.6, 4, 180, 360, w=2.1)).difference(U(dot(12, 15, 1.7), ln((12, 15), (12, 18), w=1.5)))
def egg():
    o = Polygon([(12 + 7 * cos(t) * (1 - .16 * -sin(t) if 1 else 1), 12.6 + 9.4 * sin(t)) for t in [2 * pi * i / 48 for i in range(48)]]); return U(o.difference(o.buffer(-1.8)), dot(12, 14.4, 2.7), ln(*bez((12, 14.4), (14, 12), (12.6, 10), (13.8, 7.6)), w=1.3))
def coag(): return Polygon([(12, 2.2)] + bez((12, 2.2), (15, 8), (19, 11), (19, 15.2)) + [(12 + 7 * cos(t), 15.2 + 6.8 * sin(t)) for t in [pi * i / 20 for i in range(21)]] + bez((5, 15.2), (5, 11), (9, 8), (12, 2.2))).buffer(0).difference(U(ln((12, 11.6), (12, 18.6), w=2), ln((8.5, 15.1), (15.5, 15.1), w=2)))
def spur(): return U(ln((4.4, 19.6), (15.4, 8.6), w=2.2), poly((20.4, 3.6), (18.4, 13), (11, 5.6), r=.5), ln((3.6, 13.6), (8.6, 8.6), w=1.6), ln((10.4, 20.4), (15.4, 15.4), w=1.6))
def bio(): return U(*[rotate(U(arc(12, 7.4, 4.5, 118, 422, w=1.9)), a, origin=(12, 12.6)) for a in (0, 120, 240)], dot(12, 12.6, 1.7))
def moon():
    o = dot(12, 12, 9.4); return o.difference(dot(16.4, 9.2, 8))
def note(): return U(dot(8, 18, 3), dot(17.4, 16, 3), ln((10.2, 18), (10.2, 5.4), w=1.8), ln((19.6, 16), (19.6, 3.6), w=1.8), poly((10.2, 5), (19.6, 3), (19.6, 6), (10.2, 8), r=.3))
ICONS = [dna, bolt, arm, hand, fang, shield, frost, lock, egg, coag, spur, bio, moon, note]   # U+E001 upward, in this order

def build(out):
    U_ = 1000; k = U_ / 24; order = [".notdef", "space"] + [f.__name__ for f in ICONS]; gl = {}; mt = {}
    for n in order:
        pen = TTGlyphPen(None)
        if n not in (".notdef", "space"):
            g = globals()[n]().simplify(.02); gs = [g] if g.geom_type == "Polygon" else list(g.geoms)
            for q in gs:
                for i, r in enumerate([q.exterior, *q.interiors]):
                    p = [(round(x * k), round((21.2 - y) * k)) for x, y in r.coords[:-1]]; a = sum(p[j - 1][0] * p[j][1] - p[j][0] * p[j - 1][1] for j in range(len(p)))
                    if (a > 0) == (i == 0): p.reverse()
                    pen.moveTo(p[0]); [pen.lineTo(v) for v in p[1:]]; pen.closePath()
        gl[n] = pen.glyph(); mt[n] = (U_ if n != "space" else 300, 0)
    fb = FontBuilder(U_, isTTF=True); fb.setupGlyphOrder(order); fb.setupCharacterMap({32: "space", **{0xE001 + i: f.__name__ for i, f in enumerate(ICONS)}}); fb.setupGlyf(gl); fb.setupHorizontalMetrics({n: (w, getattr(gl[n], "xMin", 0) or 0) for n, (w, _) in mt.items()}); fb.setupHorizontalHeader(ascent=900, descent=-120); fb.setupNameTable(dict(familyName="Vale Icons", styleName="Regular")); fb.setupOS2(sTypoAscender=900, sTypoDescender=-120, usWinAscent=900, usWinDescent=120); fb.setupPost(); fb.font.flavor = "woff2" if out.endswith("woff2") else None; fb.save(out)
if __name__ == "__main__":
    build(sys.argv[1])
    if len(sys.argv) > 2:
        from PIL import Image, ImageDraw
        im = Image.new("RGB", (len(ICONS) * 90, 100), (14, 13, 17)); d = ImageDraw.Draw(im)
        for i, f in enumerate(ICONS):
            g = f(); gs = [g] if g.geom_type == "Polygon" else list(g.geoms)
            for q in gs:
                d.polygon([(i * 90 + 9 + x * 3, 14 + y * 3) for x, y in q.exterior.coords], fill=(240, 235, 238)); [d.polygon([(i * 90 + 9 + x * 3, 14 + y * 3) for x, y in r.coords], fill=(14, 13, 17)) for r in q.interiors]
        im.save(sys.argv[2])
