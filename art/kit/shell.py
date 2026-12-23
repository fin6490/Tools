"""Walls and lamps."""
from props import *
H = 3; DH = 2.38

def wall(a, b, room, holes, low, high, split, trim=None, rep=2.0):
    """a, b: (x, z) with the room on the right as you walk a to b; holes: (from, to) in metres along it, or (from, to, sill, top)"""
    A = Vector((a[0], -a[1], 0)); d = Vector((b[0], -b[1], 0)) - A; L = d.length; d.normalize(); bands = [(0, split, low), (split, H, high)] if split else [(0, H, low)]
    hs = sorted((h if len(h) == 4 else (h[0], h[1], 0, DH)) for h in holes); at = 0; runs = []
    for h0, h1, s0, s1 in hs: runs += [(at, h0, 0, H), (h0, h1, 0, s0), (h0, h1, s1, H)]; at = h1
    runs.append((at, L, 0, H))
    for r0, r1, y0, y1 in runs:
        for b0, b1, t in bands:
            q0, q1 = max(y0, b0), min(y1, b1)
            if r1 - r0 > .01 and q1 - q0 > .01: quad(A + d * r0 + Vector((0, 0, q0)), d * (r1 - r0), (0, 0, q1 - q0), t, room, rep)
        if y0 == 0 and y1 == H and r1 - r0 > .05:
            n = Vector((d.y, -d.x, 0)); m = (A + d * ((r0 + r1) / 2)); ang = math.atan2(d.y, d.x)
            box("skirt", (r1 - r0, .03, .14), m + n * .015 + Vector((0, 0, .07)), M(trim[0]), None, .008, rot=(0, 0, ang))
            if split: box("rail", (r1 - r0, .028, .045), m + n * .014 + Vector((0, 0, split)), M(trim[1]), None, .008, rot=(0, 0, ang))

def lamp(x, z, power, col=(.86, .94, 1), size=(.3, 1.6), y=2.88):
    o = area((x, -z, y), (x, -z, 0), size[0], power, col, size[1]); return o

