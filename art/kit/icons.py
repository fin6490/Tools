"""Stroke-drawing helpers for icons, on a 24 grid with y down."""
import sys
from math import sin, cos, pi, radians
from shapely.geometry import LineString, Polygon, Point
from shapely.ops import unary_union
from shapely.affinity import rotate, translate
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
def egg():
    o = Polygon([(12 + 7 * cos(t) * (1 - .16 * -sin(t) if 1 else 1), 12.6 + 9.4 * sin(t)) for t in [2 * pi * i / 48 for i in range(48)]]); return U(o.difference(o.buffer(-1.8)), dot(12, 14.4, 2.7), ln(*bez((12, 14.4), (14, 12), (12.6, 10), (13.8, 7.6)), w=1.3))
