"""man.py — the man in the bathroom mirror (The Meridian, level 3): starved thin, hunched, a dressing gown gone grey.
Sculpted as distance fields (centimetres, y up, z out of his face, the origin between his eyes, where the camera is),
turned into skin with marching cubes, thinned out in Blender, shaded by casting rays at himself.
  python man.py OUTDIR            writes OUTDIR/man.bin
  python man.py OUTDIR view       and photographs him: OUTDIR/v_face.png, v_open.png, v_body.png"""
import sys, os, json, gzip, math
import numpy as np
from skimage.measure import marching_cubes
OUT = sys.argv[1]; VIEW = "view" in sys.argv; FAST = 1.6 if "fast" in sys.argv else 1.0
V = lambda *a: np.array(a, "f4"); mix = lambda a, b, t: a + (b - a) * t; sat = lambda x: np.clip(x, 0, 1)
def ss(a, b, x): t = sat((x - a) / (b - a)); return t * t * (3 - 2 * t)
def smin(a, b, k): h = sat(.5 + .5 * (b - a) / k); return b + (a - b) * h - k * h * (1 - h)
def smax(a, b, k): return -smin(-a, -b, k)
def cut(a, b, k): return smax(a, -b, k)
def ell(p, c, r): q = p - V(*c); r = V(*r); a = np.linalg.norm(q / r, axis=-1); b = np.linalg.norm(q / (r * r), axis=-1); return a * (a - 1) / np.maximum(b, 1e-5)
def cap(p, a, b, r0, r1=None): a = V(*a); b = V(*b); r1 = r0 if r1 is None else r1; ab = b - a; t = sat(((p - a) @ ab) / (ab @ ab)); return np.linalg.norm(p - a - t[..., None] * ab, axis=-1) - mix(r0, r1, t)
def line(p, pts, rs): d = None; rs = rs if hasattr(rs, "__len__") else [rs] * len(pts); return smin_all([cap(p, pts[i], pts[i + 1], rs[i], rs[i + 1]) for i in range(len(pts) - 1)], .25)
def smin_all(ds, k): d = ds[0]; [d := smin(d, e, k) for e in ds[1:]]; return d
def flip(p): q = p.copy(); q[..., 0] = np.abs(q[..., 0]); return q                      # work on one side, get both
def noise(p, f, seed=0):                                                                # value noise, smooth
    q = p * f + 100 + seed * 17.3; i = np.floor(q).astype("i4"); u = q - i; u = u * u * (3 - 2 * u); r = 0
    for c in range(8):
        o = [(c >> k) & 1 for k in range(3)]; n = (i[..., 0] + o[0]) * 374761393 + (i[..., 1] + o[1]) * 668265263 + (i[..., 2] + o[2]) * 1274126177; n = (n ^ (n >> 13)) * 1103515245 & 0x7fffffff
        w = 1; 
        for k in range(3): w = w * (u[..., k] if o[k] else 1 - u[..., k])
        r = r + w * ((n >> 8 & 1023) / 1023.)
    return r * 2 - 1
def fbm(p, f, n=3, seed=0): return sum(noise(p, f * 2 ** i, seed + i) / 2 ** i for i in range(n))
def mesh(field, lo, hi, cell):
    """the surface where the field is nought, worked out a slab at a time"""
    cell *= FAST; ax = [np.arange(l, h + cell, cell, "f4") for l, h in zip(lo, hi)]; vol = np.empty([len(a) for a in ax], "f4")
    for i in range(0, len(ax[0]), 24): g = np.stack(np.meshgrid(ax[0][i:i + 24], ax[1], ax[2], indexing="ij"), -1); vol[i:i + 24] = field(g)
    v, f, n, _ = marching_cubes(vol, 0, spacing=(cell,) * 3); return v.astype("f4") + V(*lo), f[:, ::-1].astype("i4")

# ---- the head ----
def mouth(p): return -6.15 + .055 * np.minimum(p[..., 0] ** 2, 16)                       # the line between the lips; it curls at the ends
def head(p):
    q = flip(p); x, y, z = q[..., 0], q[..., 1], q[..., 2]
    d = ell(q, (0, 4.3, -5.4), (7.3, 7.3, 9.2)); d = smin(d, ell(q, (0, -.6, -1.4), (5.7, 8.2, 6.6)), 2.0)
    d = smin(d, ell(q, (0, -6.3, 2.5), (3.3, 3.5, 3.5)), 1.6)                             # the teeth push the mouth out
    d = smin(d, line(q, [(5.2, -4.0, -2.4), (4.6, -7.3, -1.6), (1.5, -10.9, 3.7), (0, -11.3, 4.4)], [.8, .85, .85, 1.0]), 1.6)
    d = smin(d, line(q, [(.7, 1.0, 5.6), (3.0, 1.9, 4.9), (5.6, .9, 2.0)], [.5, .7, .5]), 1.5)            # brow
    d = smin(d, line(q, [(3.3, -3.0, 3.5), (5.0, -2.5, 2.1), (6.5, -1.5, -1.6)], [.5, .75, .5]), 1.6)        # cheekbone
    d = cut(d, ell(q, (3.15, -.35, 5.2), (2.05, 1.65, 2.35)), .9)                          # sockets, deep
    d = cut(d, ell(q, (6.0, -6.3, 1.6), (1.9, 3.3, 3.4)), 1.7); d = cut(d, ell(q, (7.9, 2.6, -.6), (1.2, 2.6, 2.9)), 1.5)   # cheeks and temples fallen in
    d = smin(d, line(q, [(0, 1.2, 5.3), (0, -.6, 6.5), (0, -2.9, 7.7)], [.55, .62, .72]), .55); d = smin(d, ell(q, (.95, -3.25, 6.3), (.75, .62, .95)), .35)   # nose: all bone
    d = cut(d, ell(q, (.52, -3.75, 6.9), (.33, .4, .75)), .22)
    lid = np.maximum(np.abs(np.linalg.norm(q - V(3.15, -.15, 3.55), axis=-1) - 1.52) - .13, -(np.abs(y + .22 - .05 * (x - 3)) - .52 + .11 * (x - 3.15) ** 2)); d = smin(d, lid, .25)   # lids, heavy
    d = smin(d, line(q, [(1.7, -1.75, 5.0), (3.2, -2.25, 4.9), (4.7, -1.5, 3.7)], [.10, .2, .08]), .7)     # the bag under it
    my = mouth(q); lip = np.sqrt((np.abs(y - my) - .62) ** 2 + (z - (6.15 - .16 * x * x)) ** 2) - .26; d = smin(d, np.maximum(lip, x - 3.1), .5)
    d = cut(d, np.maximum(np.maximum(np.abs(y - my) - .50 * np.sqrt(sat(1 - (x / 3.25) ** 2)), x - 3.2), 1.4 - z), .16)     # drawn back off the teeth
    d = cut(d, ell(q, (0, -6.3, 2.2), (2.7, 1.5, 3.2)), .3)                               # and the dark behind them
    fold = line(q, [(1.75, -3.1, 6.0), (3.0, -4.7, 5.3), (3.9, -6.6, 3.7), (3.5, -8.8, 3.2)], .17); d = cut(d, fold, .5)   # nose to mouth
    d = cut(d, line(q, [(3.0, -9.0, 4.0), (1.6, -9.1, 5.2), (0, -9.0, 5.6)], .22), .8)
    # neck: a stalk with cords in it, and the head hanging forward off it
    d = smin(d, line(q, [(0, -4, -8.6), (0, -11, -9.0), (0, -20, -12)], [4.6, 3.7, 4.3]), 1.4); d = smin(d, line(q, [(5.6, -5.0, -6.4), (3.9, -12, -5.8), (1.1, -20.5, -6.6)], [.7, .72, .6]), .7)
    d = smin(d, ell(q, (0, -13.6, -4.7), (.95, 1.5, 1.3)), .8); d = smin(d, line(q, [(0, -11, -5), (0, -20, -7.6)], 1.25), .8)
    # ears
    e = ell(q, (7.35, -1.0, -4.3), (.75, 3.2, 1.9)); e = cut(e, ell(q, (8.1, -.7, -4.0), (.75, 2.2, 1.15)), .3); d = smin(d, e, .45)
    # what the years did: lines across the forehead, crow's feet, skin like a dried-up road
    f = sat(ss(2.2, 3.4, y) * ss(9.2, 7.5, y) * ss(5.4, 3.4, x) * ss(-1, 2, z)); d = d + .085 * f * np.sin(y * 5.4 + .9 * noise(p * V(.4, .1, .1), 1, 3) + .12 * x * x) ** 3
    f = ss(4.4, 5.2, x) * ss(7.2, 6.2, x) * ss(2.2, .4, np.abs(y + .3)); d = d + .055 * f * np.sin(8 * np.arctan2(y + .3, x - 3.6) * 2)
    f = ss(-1.8, -2.6, y) * ss(-10.8, -9, y) * ss(1, 3, x); d = d + .05 * f * np.sin(3.4 * x + 1.6 * y + 2 * noise(p, .5, 9))
    f = ss(-9.5, -13, y); d = d + .10 * f * np.sin(y * 2.6 + .5 * noise(p, .4, 5)) * ss(-9, -5, z)
    return d + .055 * fbm(p, .8, 2, 1) + .028 * noise(p, 3.2, 4)
def opened(v):
    """where a point of the head goes when the mouth falls open, all the way"""
    x, y, z = np.abs(v[:, 0]), v[:, 1], v[:, 2]; m = mouth(v); front = ss(-1.5, 3.2, z - .35 * x); w = mix(ss(-1.0, -7.0, y), (y < m).astype("f4"), sat(ss(3.6, 2.3, x) * front)); w = np.where((x > 2.3) & (z > 0), mix(w, ss(-3.4, -7.4, y), ss(2.3, 3.4, x)), w)
    w = w * ss(-19, -11.5, y - .55 * np.minimum(z + 5, 0) * 0) * ss(-7.5, -2.5, z); a = -.40 * w; c, s = np.cos(a), np.sin(a); hy, hz = -3.2, -2.6; dy, dz = y - hy, z - hz
    return np.stack([v[:, 0] * (1 - .10 * w), hy + dy * c + dz * s, hz - dy * s * 1 + dz * c], 1)
def teeth(up):
    R = np.random.default_rng(4 if up else 9); T = []; n = 3 if up else 4
    for k in range(-n - (1 if up else 0), n + 1):
        if not up and k in (-2,): continue
        a = (k + (.5 if up else 0)) * .225; w = .40 - .02 * abs(k); T.append((math.sin(a) * 3.05, -6.15 + (.38 if up else -.42) + .05 * (math.sin(a) * 3.05) ** 2 + R.uniform(-.1, .1), 2.75 + math.cos(a) * 2.75, a, w, R.uniform(.46, .66), R.uniform(-.14, .14)))
    def f(p):
        d = np.full(p.shape[:-1], 9., "f4")
        for x, y, z, a, w, h, r in T:
            q = p - V(x, y, z); c, s = math.cos(a), math.sin(a); qx, qz = q[..., 0] * c - q[..., 2] * s, q[..., 0] * s + q[..., 2] * c; qy = q[..., 1] + r * qx; g = np.stack([np.abs(qx) - w * (.62 + .2 * sat((qy if not up else -qy) + .5)), np.abs(qy) - h, np.abs(qz) - .16], -1); d = np.minimum(d, np.linalg.norm(np.maximum(g, 0), axis=-1) + np.minimum(g.max(-1), 0) - .13)
        d = np.maximum(d, np.abs(p[..., 0]) - 2.62); gum = np.abs(np.sqrt(p[..., 0] ** 2 + (p[..., 2] - 2.7) ** 2) - 2.62); return smin(d, np.maximum(np.sqrt(gum ** 2 + (p[..., 1] - (-6.15 + (1.05 if up else -1.05) + .05 * p[..., 0] ** 2)) ** 2) - .42, np.maximum(1.9 - p[..., 2], np.abs(p[..., 0]) - 2.5)), .12)
    return f

# ---- the rest of him ----
S0 = -26.0                                                                                # shoulders
def torso(p):
    q = flip(p); x, y, z = q[..., 0], q[..., 1], q[..., 2]
    d = ell(q, (0, -42, -12.5), (13.6, 19, 9.0)); d = smin(d, ell(q, (0, -66, -10.5), (11.2, 12, 6.6)), 4); d = smin(d, ell(q, (0, -76, -11), (14, 9, 8.6)), 4)
    d = smin(d, line(q, [(0, -18, -11.5), (0, -30, -15.5)], [4.4, 8]), 3); d = smin(d, line(q, [(1.4, -25.0, -6.4), (7, -24.6, -8.2), (16.0, -22.8, -13.5)], [.95, .8, 1.1]), 1.2)       # collarbones like a coat hanger
    d = smin(d, line(q, [(3, -20, -13), (16.5, -24.5, -13)], [3.2, 3.4]), 2.4); d = cut(d, ell(q, (6.8, -21.4, -8.6), (4.6, 1.6, 2.6)), 1.4)
    r = ss(-26, -30, y) * ss(-58, -53, y) * ss(1.2, 3.5, x) * ss(-20, -12, z); d = d - .55 * r * np.sin((y + .30 * x - .02 * x * x) * 2 * np.pi / 3.7)                            # ribs
    d = cut(d, line(q, [(0, -27, -3.6), (0, -46, -3)], .5), 1.6); return d + .06 * fbm(p, .5, 2, 7)
ARM = [(18.6, -25.5, -13), (22.6, -53, -14.5), (21.2, -77.5, -5.5)]
def arms(p):
    q = flip(p); d = line(q, ARM, [3.6, 2.7, 2.05]); d = smin(d, ell(q, ARM[1], (2.9, 3.0, 3.0)), 1.0); f = ss(-55, -60, q[..., 1]); d = smin(d, line(q, [(23.2, -57, -12.6), (22.2, -75, -4.9)], [.9, .75]), 1.0)
    return d + .10 * f * np.sin(q[..., 0] * 3) + .05 * fbm(p, .7, 2, 8)
def hands(p):
    q = flip(p); can = p[..., 0] > 0; w = V(21.2, -77.5, -5.5); d = cap(q, w, (21.0, -80, -4.4), 1.95, 2.2); d = smin(d, ell(q, (21.0, -83.2, -3.6), (1.75, 4.2, 3.9)), 1.2)
    for i, (z, L) in enumerate(((-.6, 7.3), (-2.5, 8.2), (-4.4, 7.8), (-6.1, 6.2))):       # hanging fingers; round the can on one side
        k = (21.6, -86.2, z); hang = [k, (21.6 - .2 * i, -86.2 - L * .5, z + .5), (20.7, -86.2 - L * .85, z + .7), (19.8, -86.2 - L * .99, z + .7)]; grip = [k, (23.3, -86.9 + .2 * i, z * .9 + .9), (22.9, -87.0, z * .8 + 3.4), (20.3, -87.0, z * .8 + 3.9)]
        for pts, m in ((hang, ~can), (grip, can)):
            e = np.minimum(line(q, pts, [.95, .80, .72, .52]), 9); e = smin(e, ell(q, pts[1], (.98, .9, .98)), .3); e = smin(e, ell(q, pts[0], (1.15, 1.1, 1.1)), .4); d = np.where(m, smin(d, e, .45), d)
        d = smin(d, line(q, [(20.4, -79.5, -3.8), (21.9, -85.6, z)], .22), .7)                                                                                           # tendons
    d = np.where(can, smin(d, line(q, [(20.4, -80.6, -1.2), (18.6, -84, 1.4), (17.6, -87.5, 2.6)], [1.3, .95, .75]), .8), smin(d, line(q, [(20.4, -80.6, -1.2), (20.0, -84.6, .9), (20.2, -88, 1.2)], [1.3, .95, .7]), .8)); return d + .04 * fbm(p, .9, 2, 6)
def folds(p, a, n, seed): return np.sin(a * n + 1.3 * noise(p * V(1, .25, 1), .12, seed)) + .5 * np.sin(a * n * 2.3 + 2.1 * noise(p * V(1, .3, 1), .1, seed + 1))
def vest(p):
    q = flip(p); x, y, z = q[..., 0], q[..., 1], q[..., 2]; d = torso(p) - .55 - .35 * ss(-52, -66, y); d = smin(d, ell(q, (0, -72, -11), (14.4, 14, 8.8)), 3)
    d = d - .30 * ss(-40, -70, y) * folds(p, np.arctan2(x, z + 12), 7, 20) - .16 * noise(p * V(1, .5, 1), .35, 21); strap = np.abs(x - 9.4) - 1.5; d = np.maximum(d, np.where(y > -31.5 + .02 * x * x, strap + .0 * y, x - 13.4)); return np.maximum(np.maximum(d, -82 - y), y + 17)
def gown(p):
    q = flip(p); x, y, z = q[..., 0], q[..., 1], q[..., 2]; t = ss(-34, -128, y); a = np.arctan2(p[..., 0], p[..., 2] + 13); rx, rz = mix(17.0, 24.5, t), mix(12.0, 16.5, t)
    rr = np.sqrt((x / rx) ** 2 + ((z + 13.2) / rz) ** 2 + 1e-6); d = (rr - 1) * np.minimum(rx, rz) * .92; d = np.maximum(d, y + 30); d = smin(d, line(q, [(2, -20.4, -15.5), (10, -22.6, -14.5), (19.2, -26.4, -12.8)], [5.0, 5.6, 6.2]), 6)
    f = folds(p, a, 9, 30); body = d - mix(.35, 1.5, t) * f - .25 * noise(p, .25, 31)
    s = line(q, [(18.4, -26.5, -13), (22.6, -52, -14.2), (22.2, -71.5, -8.3)], [5.8, 5.3, 5.9]); s = s - .55 * np.sin(q[..., 1] * .62 + 1.7 * noise(p, .14, 33) + .25 * z) * ss(-30, -44, y) - .3 * noise(p, .3, 34)   # sleeves, rucked
    g = smin(body, s, 2.2); shell = np.abs(g + .45) - .45; gap = x - (4.6 + 3.4 * ss(-58, -30, y) + 5.0 * ss(-70, -126, y) + .8 * np.sin(y * .21 + (p[..., 0] > 0) * 2)); shell = np.where(z > -13, np.maximum(shell, -gap), shell)
    shell = np.maximum(shell, -126 + 1.2 * np.sin(a * 5) - y); cuff = (p[..., 0] * 0) + ((q - V(22.2, -70.8, -8.6)) @ V(-.03, -.94, .34)); shell = np.maximum(shell, np.where(x > 15.5, np.where(z > -30, cuff, -9), -9) * np.where((x > 16.2) & (body > .4), 1, 0) - np.where((x > 16.2) & (body > .4), 0, 9))
    neck = line(q, [(0, -15.5, -12.0), (0, -27, -11)], [4.9, 5.4]); shell = cut(shell, neck, .5)
    lap = line(q, [(0, -17.0, -18.0), (4.6, -17.6, -15.6), (7.2, -20.6, -9.6), (8.6, -31, -3.6), (7.2, -48, -1.0), (6.0, -64, -.4)], [1.7, 1.9, 2.1, 2.5, 2.3, 1.4]); lap = lap + .5 * np.abs(noise(p, .18, 36)); lap = np.maximum(lap, -(np.linalg.norm((q - V(3, -34, 3.0)) * V(1, .22, 1), axis=-1) - 3.4)); shell = smin(shell, lap, 1.6)     # the shawl collar
    belt = line(p, [(-7.2, -67, .6), (-6.6, -82, 2.6), (-7.3, -101, 3.8)], [.8, .85, 1.0]); return np.minimum(shell, belt)
def legs(p):
    q = flip(p); y = q[..., 1]; d = line(q, [(6.8, -80, -11), (7.8, -118, -9.6), (8.0, -152, -12)], [7.2, 6.0, 5.6]); d = smin(d, ell(q, (0, -80, -11), (14.4, 7, 9.2)), 3); d = d - .4 * np.sin(y * .45 + 2 * noise(p, .1, 40)) * noise(p, .16, 41) - .3 * folds(p, np.arctan2(q[..., 0] - 7.6, q[..., 2] + 11), 4, 43) * .6; return np.maximum(d, -152.5 - y)
def shoes(p): q = flip(p); d = smin(ell(q, (8, -156.6, -7), (4.7, 3.2, 12.4)), ell(q, (8, -154, -14), (4.2, 4, 5)), 2); return np.maximum(cut(d, ell(q, (8, -151.5, -13.5), (3.6, 4, 5.6)), .5), -159.4 - q[..., 1])
def tin(p): q = p - V(20.2, -86.4, .6); r = np.sqrt(q[..., 0] ** 2 + q[..., 2] ** 2); d = np.maximum(r - 3.2, np.abs(q[..., 1]) - 6.0); d = smax(d, (r - 2.9) * .7 + (np.abs(q[..., 1]) - 5.6) * .7, .3); return np.maximum(d, -np.maximum(r - 2.7, 5.6 - q[..., 1]))

# ---- colour: tint 1 is his own skin (whatever the player chose), 2 his own hair, 0 as painted ----
def skin(v, n):
    c = np.ones((len(v), 3), "f4") * V(.86, .80, .74); p = v; m = fbm(p, .35, 3, 50); c *= (1 + .16 * m)[:, None]; c = mix(c, c * V(.86, .62, .60), sat(noise(p, .55, 51) * 1.2 - .25)[:, None]); s = sat((noise(p, 1.5, 52) - .52) * 5); c = mix(c, c * V(.55, .42, .36), .7 * s[:, None]); return c
def face_c(v, n):
    c = skin(v, n); x, y, z = np.abs(v[:, 0]), v[:, 1], v[:, 2]; D = lambda a, r: np.exp(-((x - a[0]) ** 2 + (y - a[1]) ** 2 + ((z - a[2]) * .6) ** 2) / r ** 2)[:, None]
    c = mix(c, c * V(.36, .20, .24), sat(1.5 * D((3.15, -.5, 4.2), 2.3)) * .88); c = mix(c, c * V(1.02, .55, .50), .55 * D((.7, -3.0, 7), 1.5)); c = mix(c, c * V(.98, .60, .55), .35 * D((5, -3, 3), 1.9)); c = mix(c, c * V(.60, .50, .50), .55 * D((5.4, -6.6, 2.4), 2.8))
    lips = np.exp(-((np.abs(y - mouth(v)) - .55) / .42) ** 2) * ss(3.6, 2.6, x) * ss(3.6, 5, z); c = mix(c, V(.42, .20, .20) * .9, .75 * lips[:, None]); crack = sat(np.sin(x * 9 + noise(v, 1.2, 53) * 3) * 4 - 3) * lips; c = mix(c, V(.22, .02, .02), crack[:, None])
    ins = (sat((mouth(v) + 1.1 - y) * 3) * sat((y - mouth(v) + 1.4) * 3) * ss(4.9, 3.9, z + .16 * x * x) * ss(3.3, 2.7, x) * (z > -1.5))[:, None]; c = mix(c, V(.035, .006, .008), ins)
    st = ss(-3.2, -5.2, y + .3 * np.maximum(x - 3, 0)) * ss(-13.5, -11, y) * ss(-3, 0, z) * (.35 + .65 * (noise(v, 4.6, 54) > .05)); c = mix(c, c * V(.55, .54, .55), .62 * st[:, None]); v_ = sat(1 - np.abs(noise(v, .42, 55)) * 9) * ss(1, 4, y); c = mix(c, c * V(.72, .76, .84), .4 * v_[:, None]); return c
def cloth(base, *spots):
    def f(v, n):
        c = np.ones((len(v), 3), "f4") * V(*base) * (1 + .12 * fbm(v, .5, 3, 60) + .10 * noise(v, 2.6, 61))[:, None]
        for a, r, col, k in spots: c = mix(c, c * V(*col), k * np.exp(-((v - V(*a)) ** 2 / V(*r) ** 2).sum(1))[:, None] * sat(.8 + .5 * noise(v, .4, 62))[:, None])
        return c
    return f
def tartan(v, n):
    a = np.arctan2(v[:, 0], v[:, 2] + 13) * 19; arm = (np.abs(v[:, 0]) > 17.5) & (v[:, 1] < -30); u = np.where(arm, np.arctan2(np.abs(v[:, 0]) - 22.4, v[:, 2] + 12) * 5.4, a); w = v[:, 1] + .25 * np.sin(v[:, 0] * .2); c = np.ones((len(v), 3), "f4") * V(.205, .100, .095)
    for t in (u, w): s = t / 7.5 % 1; c = mix(c, V(.050, .060, .055), (.55 * ((s > .10) & (s < .42)))[:, None]); c = mix(c, V(.30, .25, .17), (.45 * (np.abs(s - .70) < .035))[:, None]); c = mix(c, V(.22, .07, .06), (.35 * (np.abs(s - .86) < .05))[:, None])
    g = c.mean(1, keepdims=True); c = mix(c, g * V(1.08, 1, .95), .30); c = mix(c, V(.24, .22, .20), sat(.13 + .16 * fbm(v, .3, 3, 63))[:, None]); return c * (1 + .22 * noise(v, 2.4, 64))[:, None]
def pyj(v, n): c = cloth((.15, .19, .26))(v, n); s = np.arctan2(np.abs(v[:, 0]) - 7.6, v[:, 2] + 11) * 6.2 / 2.6 % 1; return mix(c, V(.32, .37, .42), (.7 * (s < .3))[:, None])
def tooth(v, n): r = np.sqrt(v[:, 0] ** 2 + (v[:, 2] - 2.7) ** 2); k = np.abs(v[:, 1] - mouth(v)); c = mix(V(.52, .42, .20), V(.22, .13, .05), sat(k * 1.0 - .1 + .5 * noise(v, 1.7, 65))[:, None]); return mix(c, V(.16, .03, .035), ss(.72, .95, k)[:, None])
def redtin(v, n): c = np.ones((len(v), 3), "f4") * V(.40, .035, .03); y = v[:, 1] + 86.4; c = np.where((np.abs(y) > 5.2)[:, None], V(.45, .45, .46), c); return np.where((np.abs(y) < 1.6)[:, None] & (np.sin(v[:, 0] * 4) > -.2)[:, None], V(.62, .58, .46), c)
def eyeball(s):
    def f(v, n):
        e = V(s * 3.15, -.15, 3.55); d = (v - e) / 1.36; f_ = V(s * .06, -.02, 1); f_ /= np.linalg.norm(f_); k = np.arccos(np.clip(d @ f_, -1, 1)); c = mix(V(.40, .33, .15), V(.24, .05, .03), ss(.45, 1.25, k + .2 * noise(v, 2, 66))[:, None]); vein = sat(1 - np.abs(noise(v, 2.3, 67)) * 7) * ss(.35, .6, k); c = mix(c, V(.33, .02, .015), .8 * vein[:, None]); c = np.where((k < .36)[:, None], V(.05, .035, .012), c); return np.where((k < .15)[:, None], V(.9, .03, .02), c)
    return f
def hairs():
    """what's left of it: long, thin, stuck down with grease"""
    R = np.random.default_rng(17); Vs = []; Fs = []; Cs = []; n = 0
    for i in range(230):
        a = R.uniform(.95, np.pi * 2 - .95); top = R.uniform(4.5, 10.8) if R.random() < .8 else R.uniform(2, 6); s = V(math.sin(a), 0, math.cos(a)); L = R.uniform(8, 21) * (1.05 if abs(math.cos(a)) > .4 else .85); pts = []; y = top; L0 = 0; stray = R.random() < .10; w = R.uniform(-.05, .05)
        while L0 < L:
            aa = a + w * L0 * .35 + .02 * math.sin(L0 + i); s = V(math.sin(aa), 0, math.cos(aa)); q = V(0, y, -5.4) + s[None] * np.arange(0, 13, .1)[:, None]; dd = head(q.astype("f4")); ii = np.nonzero(dd < 0)[0]; r = (ii[-1] * .1 if len(ii) else 5.0); pts.append(V(0, y, -5.4) + s * (max(r, 5.4 if y < -4 else 0) + .10 + .03 * L0 + (.10 * L0 if stray else 0))); st = 1.5; y -= st if y < 7 else st * .7; L0 += st
        pts = np.array(pts); m = len(pts); r = R.uniform(.07, .15); t = np.gradient(pts, axis=0); t /= np.linalg.norm(t, axis=1, keepdims=True) + 1e-6; out = pts - V(0, 0, -5.4); out[:, 1] = 0; out /= np.linalg.norm(out, axis=1, keepdims=True); si = np.cross(t, out); col = R.uniform(.55, 1.15)
        for k in range(3): b = k * 2.094; Vs.append(pts + (si * math.cos(b) * 2.0 + out * math.sin(b)) * r * np.linspace(1, .35, m)[:, None])
        for j in range(m - 1):
            for k in range(3): p0, p1 = n + k * m + j, n + ((k + 1) % 3) * m + j; Fs += [(p0, p1, p1 + 1), (p0, p1 + 1, p0 + 1)]
        Cs.append(np.ones((3 * m, 3)) * col * V(.95, .95, .95)); n += 3 * m
    return np.concatenate(Vs).astype("f4"), np.array(Fs, "i4"), np.concatenate(Cs).astype("f4")

# name, field, box, cell, triangles kept, colour, tint, roughness (0..1), node
PARTS = [
    ("head", head, (-9, -21, -16), (9, 13, 10), .125, 42000, face_c, 1, .52, "head"), ("up", teeth(True), (-4, -7.4, .5), (4, -4.2, 6.5), .09, 5200, tooth, 0, .28, "head"), ("low", teeth(False), (-4, -8.4, .5), (4, -5, 6.5), .09, 4800, tooth, 0, .28, "head"),
    ("eyeR", lambda p: np.linalg.norm(p - V(3.15, -.15, 3.55), axis=-1) - 1.36, (1.6, -1.7, 2), (4.7, 1.4, 5.2), .09, 1800, eyeball(1), 0, .08, "head"), ("eyeL", lambda p: np.linalg.norm(p - V(-3.15, -.15, 3.55), axis=-1) - 1.36, (-4.7, -1.7, 2), (-1.6, 1.4, 5.2), .09, 1800, eyeball(-1), 0, .08, "head"),
    ("glow", lambda p: np.linalg.norm(flip(p) - V(3.24, -.18, 4.86), axis=-1) - .17, (-3.6, -.5, 4.5), (3.6, .2, 5.2), .05, 700, lambda v, n: np.ones((len(v), 3), "f4") * V(1, .02, .015), 0, .5, "head"),
    ("torso", lambda p: np.maximum(torso(p), -50 - p[..., 1]), (-19, -51, -26), (19, -14, -1), .30, 9000, skin, 1, .62, "body"), ("arms", lambda p: np.maximum(arms(p), p[..., 1] + 62), (-27, -80, -20), (27, -61, 0), .28, 5200, skin, 1, .6, "body"), ("hands", hands, (-26, -97, -10), (26, -76, 7), .17, 10000, skin, 1, .55, "body"),
    ("vest", vest, (-19, -83, -26), (19, -23, 1), .34, 9000, cloth((.40, .38, .30), ((0, -34, -4), (5, 7, 6), (.80, .66, .34), .8), ((13, -38, -10), (4, 8, 9), (.72, .58, .32), .9), ((-13, -38, -10), (4, 8, 9), (.72, .58, .32), .9), ((3, -58, -3), (4, 6, 6), (.62, .42, .22), .8), ((-4, -49, -3), (2, 3, 6), (.55, .34, .2), .7)), 0, .92, "body"),
    ("gown", gown, (-32, -128, -33), (32, -14, 9), .42, 24000, tartan, 0, .96, "body"), ("legs", legs, (-17, -154, -22), (17, -72, 1), .55, 7000, pyj, 0, .95, "body"), ("shoes", shoes, (-14, -160, -21), (14, -149, 7), .4, 3000, cloth((.10, .075, .055)), 0, .95, "body"), ("tin", tin, (16, -93.5, -3), (24.4, -79.5, 4.5), .14, 2600, redtin, 0, .3, "body")]

NAME, EXTRA, HAIR = "man", {}, True      # hands.py makes its own things with the same tools
def main():
    import bpy, time; from mathutils.bvhtree import BVHTree; from mathutils import Vector; T0 = time.time(); say = lambda *a: print(f"[{time.time() - T0:5.1f}s]", *a, flush=True)
    bpy.ops.wm.read_factory_settings(use_empty=True); got = []; only = [s for s in sys.argv[2:] if s in [p[0] for p in PARTS]]
    for name, f, lo, hi, cell, keep, col, tint, rough, node in PARTS:
        if only and name not in only: continue
        v, t = mesh(f, lo, hi, cell); me = bpy.data.meshes.new(name); me.from_pydata(v.tolist(), [], t.tolist()); o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); n0 = len(t)
        if n0 > keep: m = o.modifiers.new("d", "DECIMATE"); m.ratio = keep / n0; ev = o.evaluated_get(bpy.context.evaluated_depsgraph_get()); me = bpy.data.meshes.new_from_object(ev); me.calc_loop_triangles(); v = np.array([q.co for q in me.vertices], "f4"); t = np.array([q.vertices for q in me.loop_triangles], "i4")
        bpy.data.objects.remove(o); e = .06; g = np.stack([f(v + V(*(e if k == a else 0 for k in range(3)))) - f(v - V(*(e if k == a else 0 for k in range(3)))) for a in range(3)], 1); n = g / (np.linalg.norm(g, axis=1, keepdims=True) + 1e-9)   # true normals, from the sculpture itself
        fn = np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]]); wrong = (fn * n[t].mean(1)).sum(1).mean() < 0; t = t[:, ::-1] if wrong else t; got.append([name, v, t, n, np.clip(col(v, n), 0, 1), tint, rough, node]); say(name, n0, "->", len(t))
    if HAIR and (not only or "hair" in sys.argv):
        v, t, c = hairs(); fn = np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]]); n = np.zeros_like(v); [np.add.at(n, t[:, k], fn) for k in range(3)]; n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-9; got.append(["hair", v, t, n, c, 2, .42, "head"]); say("hair", len(t))
    # shade: how much of the room each point can see
    allv = np.concatenate([g[1] for g in got]); off = np.cumsum([0] + [len(g[1]) for g in got]); allt = np.concatenate([g[2] + o for g, o in zip(got, off)]); tree = BVHTree.FromPolygons(allv.tolist(), allt.tolist()); R = np.random.default_rng(2); D = R.normal(size=(28, 3)); D /= np.linalg.norm(D, axis=1, keepdims=True)
    for g in got:
        _, v, t, n, c, *_ = g; ao = np.empty(len(v), "f4"); s = v + n * .06
        for i in range(len(v)):
            a = 0; p = Vector(s[i]); k = Vector(n[i])
            for d in D[(i % 2)::2]:
                e = Vector(d) + k * 1.02; h = tree.ray_cast(p, e, 14); a += 1 if h[0] is None else min(1, h[3] / 14) ** 1.5
            ao[i] = a / 14
        nb = np.zeros(len(v)); w = np.zeros(len(v)); [(np.add.at(nb, t[:, a], ao[t[:, b]]), np.add.at(w, t[:, a], 1)) for a in range(3) for b in range(3)]; ao = .4 * ao + .6 * nb / np.maximum(w, 1); ao = .10 + .90 * ao ** 1.15; g.append(ao)
    say("shaded")
    B = bytearray(); M = []
    def put(a):
        while len(B) % 4: B.append(0)
        o = len(B); B.extend(a.tobytes()); return o
    for name, v, t, n, c, tint, rough, node, ao in got:
        lo, hi = v.min(0), v.max(0); mid = (lo + hi) / 2; r = float((hi - lo).max() / 2 * 1.35); q = lambda x: np.clip(np.round((x - mid) / r * 32767), -32767, 32767).astype("i2"); col = np.clip(np.sqrt(np.clip(c * (1 if tint == 2 else 1), 0, 1)) * 255, 0, 255).astype("u1"); d = dict(n=name, node=node, tint=tint, rough=rough, c=[round(float(x) / 100, 5) for x in mid], r=r / 100, nv=len(v), ni=int(t.size))
        d["p"] = put(np.concatenate([q(v), np.zeros((len(v), 1), "i2")], 1)); d["q"] = put(np.concatenate([np.round(n * 127).astype("i1"), np.zeros((len(v), 1), "i1")], 1)); d["col"] = put(np.concatenate([col, np.round(ao * 255).astype("u1")[:, None]], 1)); d["i"] = put(t.astype("u2" if len(v) < 65536 else "u4"))
        if name in EXTRA: bi, bw = EXTRA[name](v); bw = np.round(bw * 255).astype("i4"); bw[:, 0] += 255 - bw.sum(1); d["bi"] = put(bi); d["bw"] = put(bw.astype("u1"))
        if name in ("head", "low"):
            w = opened(v) if name == "head" else None
            if w is None: hy, hz, a = -3.2, -2.6, -.40; dy, dz = v[:, 1] - hy, v[:, 2] - hz; w = np.stack([v[:, 0] * .9, hy + dy * math.cos(a) + dz * math.sin(a), hz - dy * math.sin(a) + dz * math.cos(a)], 1)
            d["o"] = put(np.concatenate([q(w), np.zeros((len(v), 1), "i2")], 1)); g = w
        M.append(d)
    j = json.dumps(dict(meshes=M), separators=(",", ":")).encode(); j += b" " * (-len(j) % 4); raw = len(j).to_bytes(4, "little") + j + bytes(B); open(OUT + f"/{NAME}.bin", "wb").write(gzip.compress(raw, 9, mtime=0)); say(NAME + ".bin", os.path.getsize(OUT + f"/{NAME}.bin") // 1024, "KB")
    if VIEW: view(got, say)
def view(got, say):
    import bpy; from mathutils import Vector; sk, hr = V(.60, .38, .26), V(.20, .19, .18); obs = []
    for op in (0, 1):
        for name, v, t, n, c, tint, rough, node, ao in got:
            if op and name not in ("head", "low"): continue
            if op: 
                if name == "head": v = opened(v)
                else: hy, hz, a = -3.2, -2.6, -.40; dy, dz = v[:, 1] - hy, v[:, 2] - hz; v = np.stack([v[:, 0] * .9, hy + dy * math.cos(a) + dz * math.sin(a), hz - dy * math.sin(a) + dz * math.cos(a)], 1)
            w = np.stack([v[:, 0], -v[:, 2], v[:, 1]], 1) / 100; me = bpy.data.meshes.new(name); me.from_pydata(w.tolist(), [], t.tolist()); me.polygons.foreach_set("use_smooth", [True] * len(t)); a_ = me.color_attributes.new("c", "FLOAT_COLOR", "POINT"); cc = c * (sk if tint == 1 else hr if tint == 2 else V(1, 1, 1)) * ao[:, None]; a_.data.foreach_set("color", np.concatenate([cc, np.ones((len(cc), 1))], 1).astype("f4").ravel())
            m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes["Principled BSDF"]; x = m.node_tree.nodes.new("ShaderNodeVertexColor"); x.layer_name = "c"; m.node_tree.links.new(x.outputs[0], b.inputs["Base Color"]); b.inputs["Roughness"].default_value = rough; me.materials.append(m); o = bpy.data.objects.new(name + str(op), me); bpy.context.collection.objects.link(o); obs.append((op, name, o))
    s = bpy.context.scene; s.world = bpy.data.worlds.new("w"); s.world.use_nodes = True; s.world.node_tree.nodes["Background"].inputs[0].default_value = (.05, .09, .07, 1)
    def area(p, t, size, e, c): l = bpy.data.lights.new("a", "AREA"); l.size = size; l.energy = e; l.color = c; o = bpy.data.objects.new("a", l); o.location = p; o.rotation_euler = (Vector(t) - Vector(p)).to_track_quat("-Z", "Y").to_euler(); bpy.context.collection.objects.link(o)
    area((.05, -.75, .48), (0, 0, 0), .5, 7, (.95, 1, .92)); area((.9, .5, .7), (0, 0, -.3), .4, 5, (1, .7, .4)); s.render.engine = "CYCLES"; s.cycles.samples = 24; s.cycles.use_denoising = True; s.view_settings.view_transform = "AgX"; s.view_settings.look = "AgX - Medium High Contrast"
    for nm, p, t, lens, op, w, h in (("face", (.06, -.62, .0), (0, 0, -.015), 60, 0, 620, 680), ("open", (.10, -.62, -.02), (0, 0, -.03), 60, 1, 620, 680), ("body", (0, -1.75, -.35), (0, 0, -.62), 40, 0, 620, 900)):
        for o_, name, o in obs: o.hide_render = (o_ == 1) if (name not in ("head", "low")) or not op else (o_ == 0)
        c = bpy.data.cameras.new("c"); c.lens = lens; o = bpy.data.objects.new("c", c); o.location = p; o.rotation_euler = (Vector(t) - Vector(p)).to_track_quat("-Z", "Y").to_euler(); bpy.context.collection.objects.link(o); s.camera = o; s.render.resolution_x = w; s.render.resolution_y = h; s.render.filepath = f"{OUT}/v_{nm}.png"; bpy.ops.render.render(write_still=True); say(nm)
if __name__ == "__main__": main()
