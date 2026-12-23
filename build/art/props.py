"""Boats, wreckage and the small and strange things of the deep. Bows and heads point left (-x)."""
from sealib import *
import sealib as S


def split(o, deg=38): m = o.modifiers.new('es', 'EDGE_SPLIT'); m.split_angle = math.radians(deg); return o
def box(e, name, size, m, bev=.03, **k):
    x, y, z = size; return slab(name, [(-x, -z), (x, -z), (x, z), (-x, z)], y * 2, m, bev, parent=e, **k)
def hull(e, name, secs, m, p=.55, n=34, **k):
    """A boat's hull through (x, half width, deck height, keel height) sections."""
    rings = []
    for x, w, t, b in spline(secs, 60): w = max(w, .004); rings.append([(x, w * math.cos(math.pi * i / n), t - (t - b) * max(0, math.sin(math.pi * i / n)) ** p) for i in range(n + 1)])
    for i in (0, -1): c = [sum(q[a] for q in rings[i]) / len(rings[i]) for a in range(3)]; rings.insert(0 if i == 0 else len(rings), [tuple(c)] * len(rings[0]))  # close the bow and the stern
    return split(skin(rings, name, m, parent=e, **k))
def sail(e, name, outline, m, belly=.25, **k):
    """A sail filled by the wind."""
    pts = spline(list(outline) + [outline[0]], len(outline) * 9)[:-1]; cx, cz = sum(p[0] for p in pts) / len(pts), sum(p[1] for p in pts) / len(pts); rings = []
    for j in range(9): u = j / 8; rings.append([(cx + (x - cx) * u, -belly * (1 - u * u), cz + (z - cz) * u) for x, z in pts])
    o = skin(rings, name, m, parent=e, **k); o.modifiers.new('s', 'SOLIDIFY').thickness = .03; return o


def ship(**k):
    e = empty('ship', **k); paint = mat('hull', '#ffffff', .3, coat=.8, grad=[(-.95, '#22405e'), (-.42, '#2a4d70'), (-.41, '#e2403c'), (-.24, '#e2403c'), (-.23, '#f8fafc'), (.9, '#ffffff')])
    white, glass, deck = mat('w', '#fbfcfe', .3, coat=.8), mat('g', '#1d5f94', .08, coat=1), mat('deck', '#c98f56', .6); org, dark, red = mat('o', '#ff9a24', .3, coat=.8), mat('d', '#2b3a4c', .4, .3), mat('r', '#e2403c', .3, coat=.8)
    hull(e, 'hull', [(-2.75, .02, .62, .1), (-2.3, .42, .5, -.55), (-1.4, .78, .34, -.85), (0, .88, .26, -.92), (1.4, .84, .28, -.9), (2.25, .74, .34, -.7), (2.4, .7, .36, -.5)], paint)
    hull(e, 'deck', [(-2.5, .02, .53, .5), (-1.4, .66, .33, .3), (0, .78, .25, .2), (1.4, .75, .27, .2), (2.3, .64, .34, .3)], deck, 1, loc=(0, 0, .02))
    box(e, 'house', (.98, .52, .34), white, .07, loc=(-.45, 0, .62)); box(e, 'bridge', (.62, .46, .3), white, .07, loc=(-.62, 0, 1.24)); box(e, 'roof', (.74, .56, .05), red, .04, loc=(-.62, 0, 1.57))
    box(e, 'wind', (.66, .485, .13), glass, .04, loc=(-.62, 0, 1.3))
    for x in (-1.1, -.62, -.14, .3): lathe('port', [(-.03, 0), (-.03, .115)], glass, 'y', parent=e, loc=(x, -.51, .66)); torus('ring', .125, .03, mat('br', '#d99a35', .25, 1), 'y', parent=e, loc=(x, -.53, .66))
    for x in (-1.0, -.24): box(e, 'post', (.03, .02, .15), white, .01, loc=(x, -.49, 1.3))
    lathe('funnel', [(0, .2), (.5, .19), (.52, 0)], red, 'z', parent=e, loc=(.3, 0, .95)); lathe('fb', [(0, .205), (.12, .205)], white, 'z', parent=e, loc=(.3, 0, 1.2)); lathe('ft', [(0, .2), (.08, .2), (.08, .12), (0, 0)], dark, 'z', parent=e, loc=(.3, 0, 1.43))
    tube('mast', [(-.75, 0, 1.55), (-.75, 0, 2.3)], .035, dark, parent=e); ball('ml', .07, mat('ml', '#ffe07a', emit=4), 14, parent=e, loc=(-.75, 0, 2.33)); tube('mb', [(-1.0, 0, 2.02), (-.5, 0, 2.02)], .024, dark, parent=e)
    for y in (-.55, .55): tube('cr', [(1.55, y, .3), (1.85, y, 1.2), (2.2, y * .9, 1.85)], .07, org, parent=e)
    tube('crx', [(2.2, -.55, 1.85), (2.2, .55, 1.85)], .07, org, parent=e); tube('cab', [(2.2, 0, 1.85), (2.2, 0, 1.0)], .018, dark, parent=e); ball('pod', .2, mat('pod', '#ffd23f', .3, coat=.8), 20, parent=e, loc=(2.2, 0, .86))
    torus('buoy', .15, .05, mat('bu', '#ff6a3a', .4, coat=.6), 'y', parent=e, loc=(1.05, -.86, .12))
    for i in range(9): x = -2.35 + i * .13 * 1.6; z = .53 - .045 * i; w = .4 + .05 * i; tube('rail', [(x, -min(w, .8), z), (x, -min(w, .8), z + .24)], .016, white, parent=e)
    tube('railt', [(-2.6, -.12, .82), (-2.1, -.52, .74), (-1.4, -.72, .6), (-.7, -.8, .52)], .02, white, parent=e); return e


def sailboat(**k):
    e = empty('sail', **k); paint = mat('hull', '#e8503f', .3, coat=.9, grad=[(-.6, '#a42e27'), (-.3, '#e8503f'), (-.02, '#e8503f'), (-.01, '#fff6e6'), (.1, '#fff6e6'), (.11, '#e8503f'), (.6, '#f2604c')])
    hull(e, 'hull', [(-1.55, .02, .42, .15), (-1.2, .3, .33, -.3), (-.4, .54, .25, -.52), (.5, .54, .25, -.52), (1.25, .4, .32, -.35), (1.4, .34, .34, -.1)], paint); hull(e, 'deck', [(-1.4, .02, .34, .3), (-.4, .44, .25, .2), (.5, .44, .25, .2), (1.3, .3, .32, .28)], mat('deck', '#d9a766', .6), 1, loc=(0, 0, .02))
    wood = mat('wood', '#8a5a34', .5, coat=.4); tube('mast', [(-.1, 0, .2), (-.1, 0, 2.75)], .045, wood, parent=e); tube('boom', [(-.1, 0, .56), (1.15, -.1, .56)], .035, wood, parent=e)
    sail(e, 'main', [(-.02, 2.62), (-.02, 1.6), (-.02, .66), (.55, .62), (1.15, .66), (.82, 1.3), (.42, 2.02)], mat('sm', '#fffdf6', .6, sss=.2)); sail(e, 'jib', [(-.2, 2.4), (-.24, 1.5), (-.3, .62), (-.85, .56), (-1.38, .5), (-.95, 1.15), (-.52, 1.85)], mat('sj', '#ff9f8a', .6, sss=.2))
    fin('flag', [(-.1, 2.72), (.3, 2.66), (-.1, 2.55)], .03, mat('fl', '#ffd23f', .5), parent=e); return e


def wreck(**k):
    """An old sailing ship, broken-backed on a ledge, with something still glowing inside."""
    e = empty('wreck', **k); plank = mat('plank', '#6b4b3a', .8, bump=(14, .5), grad=[(-1.1, '#33262c'), (-.2, '#5e4338'), (.6, '#86634a')]); trim = mat('trim', '#9c7650', .7, bump=(20, .3)); dark = mat('hole', '#070a16', .9)
    glow = mat('glow', '#ffc45a', emit=5); moss = mat('moss', '#3f9a72', .7); s = empty('tilt', parent=e, rot=(math.radians(8), math.radians(-13), 0), loc=(0, 0, .35)); R = random.Random(4)
    H = [(-2.9, .02, 1.25, .55), (-2.4, .5, 1.0, -.3), (-1.3, .86, .66, -.85), (0, .95, .5, -.95), (1.3, .9, .62, -.88), (2.2, .72, 1.05, -.5), (2.5, .62, 1.2, 0)]
    hull(s, 'hull', H, plank, .62)
    for q in (.16, .42, .7):  # planking lines
        for sd in (-1,): tube('strake', [(x, -w * math.cos(q) - .012, t - (t - b) * math.sin(q) ** .62) for x, w, t, b in spline(H, 20)[1:]], .022, trim if q == .16 else mat('ln', '#2c2026', .9), parent=s)
    tube('gun', [(x, -w, t + .02) for x, w, t, b in spline(H, 20)], .055, trim, parent=s); tube('gun2', [(x, w, t + .02) for x, w, t, b in spline(H, 20)], .055, trim, parent=s)
    hull(s, 'deck', [(-2.6, .04, 1.02, .98), (-1.3, .74, .6, .5), (0, .83, .43, .4), (1.3, .78, .55, .5), (2.4, .55, 1.08, 1.0)], mat('deck', '#4a3830', .85, bump=(20, .4)), 1)
    def side(x, q): w, t, b = next((w, t, b) for X, w, t, b in spline(H, 200) if X >= x); return (x, -w * math.cos(q), t - (t - b) * math.sin(q) ** .62)
    for i, x in enumerate((-1.55, -.85, -.15, 1.55)): p = side(x, .33); lathe('pt', [(-.05, 0), (-.05, .13)], glow if i != 1 else dark, 'y', parent=s, loc=p); torus('pr', .15, .035, trim, 'y', parent=s, loc=(p[0], p[1] - .03, p[2]))
    p = side(.72, .42); o = fin('hole', [(.42 * (1 + .3 * R.uniform(-1, 1)) * math.cos(a), .36 * (1 + .3 * R.uniform(-1, 1)) * math.sin(a)) for a in [2 * math.pi * i / 9 for i in range(9)]], .34, dark, .02, parent=s, loc=(p[0], p[1] + .04, p[2]), rot=(-.5, 0, 0))
    for a in (.4, 1.6, 2.9, 4.2, 5.2): box(s, 'shard', (.05, .03, .2), trim, .015, loc=(p[0] + .42 * math.cos(a), p[1] - .17, p[2] + .36 * math.sin(a)), rot=(-.4, a, 0))
    tube('m1', [(-.95, 0, .5), (-1.0, 0, 1.6), (-1.05, 0, 2.7)], .085, trim, [1.2, 1, .8], parent=s); tube('y1', [(-1.75, -.1, 2.12), (-.3, -.1, 2.24)], .05, trim, parent=s); tube('m2', [(.95, 0, .5), (1.02, 0, 1.3), (1.1, .05, 1.9)], .085, trim, [1.2, 1, .7], parent=s)
    tube('spar', [(-2.8, 0, 1.2), (-3.5, 0, 1.62)], .06, trim, [1.2, .7], parent=s); torus('nest', .2, .05, trim, 'z', parent=s, loc=(-1.02, 0, 1.75))
    sail(s, 'rag', [(-1.62, 2.12), (-1.0, 2.14), (-.42, 2.2), (-.5, 1.75), (-.68, 1.3), (-.95, 1.55), (-1.12, 1.12), (-1.42, 1.5), (-1.55, 1.7)], mat('rag', '#a9b9c9', .85, sss=.2), .18)
    for x, y in ((-1.05, -.55), (-.9, .5)): tube('rig', [(-1.03, 0, 2.6), (x + (.95 if y < 0 else -1.2), y, .72)], .014, mat('rope', '#caa777', .8), parent=s)
    for i in range(16): p = side(R.uniform(-2.2, 2.2), R.uniform(.1, 1.2)); ball('barn', R.uniform(.03, .075), mat('ba', '#d9d2c0', .8), 10, parent=s, loc=p)
    # the ledge it lies on
    bm = bmesh.new(); bmesh.ops.create_grid(bm, x_segments=120, y_segments=60, size=1)
    for v in bm.verts: u, w = v.co.x, v.co.y; u, w = u * (1 - w * w / 2) ** .5, w * (1 - u * u / 2) ** .5; x, y = u * 3.25, w * 1.75; r = (u * u + w * w) ** .5; v.co = (x, y, -.62 - 1.0 * max(0, r - .55) ** 2.2 + .14 * noise.noise((x * .8, y, 3)) + .06 * noise.noise((x * 3, y * 3, 5)))
    finish(bm, 'ledge', mat('sand', '#7f86a8', .95, bump=(40, .25)), parent=e)
    for x, y, sc in ((-2.6, -.9, .42), (2.5, -.85, .5), (1.9, -1.2, .28), (-1.7, -1.25, .24), (2.75, .2, .5)):
        bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=4, radius=1)
        for v in bm.verts: n = v.co.normalized(); v.co = n * (1 + .3 * noise.noise(n * 1.4 + Vector((x, 0, 0))))
        finish(bm, 'rk', mat('rk', '#4c5678', .9, bump=(9, .5)), parent=e, loc=(x, y, -.62), scale=(sc, sc, sc * .75))
    for x, y, h in ((-2.95, -.6, 1.7), (-2.7, -.75, 1.25), (2.75, -.7, 1.8), (2.95, -.5, 1.35), (1.55, -1.15, .8)):
        ph = R.random() * 6; tube('weed', [(x + .13 * math.sin(ph + i * 1.1), y, -.7 + h * i / 7) for i in range(8)], .06, moss, [1.2, 1.2, 1.1, 1, .85, .7, .5, .2], parent=e)
    for x, y, c in ((-2.2, -1.15, '#ff4f7e'), (2.15, -1.3, '#a35bff')):
        for i in range(9): a, l = R.uniform(-1, 1), R.uniform(.3, .55); tube('cor', [(x, y, -.72), (x + .2 * a, y, -.72 + l * .6), (x + .38 * a, y + R.uniform(-.1, .1), -.72 + l)], .045, mat('c', c, .5, sss=.15), [1.2, 1, .9], parent=e)
    light('POINT', (.7, -1.7, .4), 24, (1, .72, .35)); light('POINT', (-1.0, -1.8, .5), 14, (1, .72, .35)); return e


def anchor(**k):
    e = empty('anchor', **k); iron = mat('iron', '#6d7f9c', .5, .65, bump=(12, .35), spots=(3.1, '#b0683a', .24)); s = lathe('shank', [(-1.35, .13), (-.6, .115), (1.15, .095), (1.3, 0)], iron, 'z', parent=e)
    torus('eye', .23, .06, iron, 'y', parent=e, loc=(0, 0, 1.45)); tube('stock', [(-.72, 0, .98), (0, 0, .98), (.72, 0, .98)], .085, iron, parent=e); [ball('sb', .13, iron, 18, parent=e, loc=(x, 0, .98)) for x in (-.76, .76)]
    tube('arms', [(-1.08, 0, -.52), (-.92, 0, -1.02), (-.5, 0, -1.34), (0, 0, -1.46), (.5, 0, -1.34), (.92, 0, -1.02), (1.08, 0, -.52)], .13, iron, [.55, .85, 1.05, 1.25, 1.05, .85, .55], parent=e)
    for s_ in (-1, 1): fin('fluke', [(s_ * 1.32, -.72), (s_ * 1.1, -.18), (s_ * .72, -.62), (s_ * .98, -.78)], .16, iron, .05, parent=e)
    for i in range(5):
        a = i % 2; torus('link', .16, .042, iron, 'y' if a else 'x', parent=e, loc=(.05 * math.sin(i * 1.3), 0, 1.72 + i * .25), scale=(1 if a else 1, 1, 1.35))
    R = random.Random(3)
    for i in range(12): ball('barn', R.uniform(.035, .06), mat('ba', '#d9d2c0', .8), 10, parent=e, loc=(R.uniform(-.09, .09), -.1, R.uniform(-1.3, .8)))
    tube('weed', [(.1, -.12, -1.2), (.24, -.2, -.8), (.12, -.2, -.45), (.28, -.2, -.1)], .05, mat('moss', '#3f9a72', .7), [1.2, 1.1, .8, .2], parent=e); return e


def squid(**k):
    e = empty('squid', **k); skn = mat('sq', '#d4456e', .35, coat=.7, sss=.15, spots=(6.5, '#8fe8ff', .15), grad=[(-.45, '#f7a9b8'), (-.1, '#e0567c'), (.5, '#a82c5c')]); pale = mat('sp', '#f09ab0', .4, coat=.5, sss=.2); f = mat('sf', '#b83264', .4, coat=.5)
    loft('mantle', [(-.35, 0, .1, .1), (-.3, 0, .36, .34), (.2, 0, .46, .42), (1.0, 0, .42, .38), (1.8, 0, .24, .21), (2.4, 0, .05, .05), (2.5, 0, 0, 0)], skn, parent=e); loft('head', [(-1.05, 0, .12, .12), (-.95, 0, .28, .28), (-.6, 0, .34, .34), (-.2, 0, .28, .28)], skn, parent=e)
    for s in (-1, 1): p = fin('f', [(1.1, 0), (1.5, .62), (2.0, .7), (2.45, .02)], .06, f, parent=e, loc=(0, s * .08, 0)); p.rotation_euler = (math.radians(-52 if s > 0 else 232), 0, 0)
    for i in range(8):
        a = 2 * math.pi * i / 8 + .2; y, z = math.cos(a), math.sin(a); p = i * 1.7
        tube('arm', [(-.95, .16 * y, .16 * z), (-1.35, .3 * y, .3 * z + .05), (-1.75, .34 * y + .05 * math.sin(p), .34 * z + .08 * math.sin(p)), (-2.1, .24 * y, .26 * z + .12 * math.sin(p + 1)), (-2.35, .2 * y, .2 * z + .2 * math.sin(p + 1))], .075, pale, [1.3, 1.1, .85, .55, .2], parent=e)
    for s in (-1, 1): tube('ten', [(-.95, s * .1, 0), (-1.8, s * .16, -.1 * s), (-2.6, s * .1, .16 * s), (-3.15, s * .1, .02)], .035, pale, parent=e); ball('club', .09, pale, 14, parent=e, loc=(-3.2, s * .1, .02), scale=(2.1, .8, 1))
    eye((-.64, -.3, .08), .17, e, iris='#101a3a'); return e


def snailfish(**k):
    e = empty('snail', **k); skn = mat('sn', '#f2c6d6', .3, coat=.8, sss=.35, grad=[(-.5, '#fbe6ec'), (0, '#f1c2d3'), (.5, '#c98fb0')]); f = mat('snf', '#f7d8e2', .4, coat=.4, sss=.3)
    loft('b', [(-1.5, 0, 0, 0), (-1.42, 0, .28, .28), (-1.0, .02, .5, .46), (-.4, .02, .5, .42), (.4, .02, .32, .22), (1.2, .04, .14, .08), (1.9, .06, .04, .03)], skn, parent=e)
    fin('top', [(-.5, .46), (.1, .66), (.9, .48), (1.7, .3), (2.35, .08), (1.6, .06), (.4, .3)], .04, f, parent=e); fin('bot', [(-.3, -.42), (.3, -.56), (1.0, -.4), (1.7, -.18), (2.3, .04), (1.4, -.05), (.3, -.26)], .04, f, parent=e)
    fin('pec', [(-.2, .1), (.25, .3), (.5, .02), (.36, -.34), (0, -.3)], .05, f, parent=e, loc=(-.75, -.42, -.12), rot=(.3, 0, -.5)); eye((-1.12, -.38, .16), .105, e, iris='#141225'); tube('m', [(-1.46, -.16, -.1), (-1.32, -.3, -.13), (-1.2, -.37, -.08)], .02, mat('d', '#8a4a68', .5), parent=e); return e


def isopod(**k):
    e = empty('iso', **k); sh = mat('is', '#c9b9d8', .35, coat=.7, grad=[(-.2, '#8f7fa8'), (.3, '#c3b1d6'), (.7, '#ece0f4')]); leg = mat('il', '#a594bd', .45, coat=.4)
    for i in range(8):
        x = -.95 + i * .3; r = (.44, .56, .64, .68, .68, .63, .55, .44)[i]
        skin([[(x + dx + .06 * math.sin(a), r * m * math.cos(a) * 1.02, r * m * max(0, math.sin(a)) * .95 - (.05 if math.sin(a) <= 0 else 0)) for a in [math.pi * (j / 26 * 1.1 - .05) for j in range(27)]] for dx, m in ((-.17, .84), (-.14, .95), (0, 1), (.15, 1.04), (.17, 1.0))], 'seg', sh, close=False, parent=e).modifiers.new('s', 'SOLIDIFY').thickness = .05
    ball('head', .42, sh, 28, parent=e, loc=(-1.18, 0, .06), scale=(.8, 1, .82)); fin('tail', [(1.2, -.02), (1.45, .22), (1.95, .12), (1.95, -.08), (1.4, -.14)], .5, sh, .05, parent=e)
    for i in range(7):
        x = -.85 + i * .3
        for s in (-1, 1): tube('leg', [(x, s * .52, -.02), (x - .06, s * .8, -.08), (x - .1, s * .88, -.42)], .045, leg, [1.2, 1, .5], parent=e)
    for s in (-1, 1): tube('ant', [(-1.42, s * .14, .16), (-1.9, s * .3, .42), (-2.4, s * .5, .3)], .035, leg, [1.3, .9, .35], parent=e)
    eye((-1.36, -.3, .16), .11, e, iris='#141225'); return e


def siphon(**k):
    e = empty('siphon', **k); a, b, c = ghost('sa', '#8fe9ff', 1.4, .4, 1.5), mat('sb', '#e6fdff', emit=3.2), ghost('sc', '#ff9ad5', 1.2, .4, 1.4); P = [(-3 + 6 * i / 44, 0, .55 * math.sin(i / 44 * math.pi * 2.2)) for i in range(45)]
    tube('stem', P, .035, a, parent=e)
    for i, p in enumerate(P):
        t = i / 44
        if i < 9 and i % 2 == 0: ball('bell', .2 - .008 * i, a, 18, parent=e, loc=p, scale=(.9, 1, 1.2))
        if i >= 9 and i % 2: ball('bead', .055 * (1.25 - t), b, 12, parent=e, loc=p); h = .5 * (1.1 - t) + .16 * math.sin(i); tube('t', [p, (p[0] + .05, 0, p[2] - h * .5), (p[0] + .12 * math.sin(i), 0, p[2] - h)], .018, c if i % 4 == 1 else a, [1.4, 1, .3], parent=e)
    ball('float', .24, c, 20, parent=e, loc=(-3.15, 0, .02), scale=(1.35, 1, 1)); return e


def lanternfish(**k):
    e = empty('lan', **k); b = mat('lb', '#25508a', .3, .25, coat=.8, grad=[(-.4, '#7fb4d8'), (-.05, '#2f629c'), (.4, '#16305c')]); f = mat('lf', '#3b74b0', .4, coat=.4); g = mat('lg', '#9ff6ff', emit=7)
    loft('b', [(-1.0, 0, 0, 0), (-.92, 0, .22, .16), (-.5, .02, .4, .25), (.1, .02, .34, .2), (.75, .02, .13, .08), (.95, .02, .1, .04)], b, parent=e); fin('t', [(.85, .02), (1.15, .34), (1.5, .52), (1.36, .02), (1.5, -.48), (1.15, -.3)], .06, f, parent=e); fin('d', [(-.2, .34), (.1, .66), (.45, .5), (.5, .2)], .05, f, parent=e); fin('a', [(0, -.3), (.35, -.56), (.6, -.4), (.6, -.1)], .05, f, parent=e)
    for i in range(6): x = -.62 + i * .24; ball('ph', .048, g, 10, parent=e, loc=(x, -.2 + .02 * i, -.2 + .022 * i))
    ball('hd', .06, g, 10, parent=e, loc=(-.82, -.17, -.05)); eye((-.62, -.2, .1), .17, e, iris='#0c1730'); return e


def fry(**k):
    """The little silver fish of a school."""
    e = empty('fry', **k); b = mat('fb', '#cfe9f7', .22, .35, coat=.8, grad=[(-.3, '#ffffff'), (.02, '#d8effa'), (.1, '#6fa9cf'), (.3, '#3b77a6')]); f = mat('ff', '#8fc3e2', .4, coat=.4)
    loft('b', [(-1.05, 0, 0, 0), (-.95, 0, .13, .1), (-.5, .01, .29, .18), (0, .01, .28, .17), (.65, .01, .11, .07), (.9, .01, .07, .03)], b, parent=e); fin('t', [(.8, .01), (1.1, .28), (1.42, .42), (1.22, .01), (1.42, -.4), (1.1, -.26)], .05, f, parent=e); fin('d', [(-.1, .26), (.12, .48), (.42, .2)], .04, f, parent=e); fin('v', [(.1, -.24), (.32, -.42), (.5, -.16)], .04, f, parent=e); eye((-.66, -.13, .06), .09, e, iris='#0c1730'); return e


def gull(**k):
    e = empty('gull', **k); w, g, d, o = mat('w', '#ffffff', .5, sss=.1), mat('gr', '#9fb2c4', .5), mat('dk', '#33424f', .5), mat('or', '#ffa62b', .35, coat=.5)
    loft('b', [(-1.0, .12, .06, .06), (-.85, .12, .19, .18), (-.6, .1, .21, .2), (-.3, .02, .24, .24), (.2, 0, .24, .24), (.8, .04, .1, .12), (1.15, .06, .02, .12)], w, parent=e); loft('bk', [(-1.4, .05, 0, 0), (-1.2, .09, .05, .04), (-.95, .11, .08, .07)], o, parent=e); eye((-.82, -.15, .18), .045, e)
    for s in (-1, 1):
        rings = []
        for i in range(25):
            t = i / 24; y = s * (.1 + 2.3 * t); z = .16 + .62 * math.sin(t * 2.0) - .42 * t * t; c = .62 * (1 - t) ** .55 + .05; x = -.12 + .3 * t * t - .2 * math.sin(t * 3)
            rings.append([(x - c * .5 + c * (.5 - .5 * math.cos(a)), y, z + .045 * (1 - .7 * t) * math.sin(a)) for a in [2 * math.pi * j / 16 for j in range(16)]])
        skin(rings[:20], 'wing', g, parent=e); skin(rings[19:], 'tip', d, parent=e)
    return e


def eyes(**k):
    e = empty('eyes', **k); y = mat('ey', '#ffe98a', .2, coat=1, emit=1.7, grad=[(-.6, '#ffb52e'), (.6, '#fff7b8')]); d = mat('ed', '#0b0a12', .15, coat=1)
    for s in (-1, 1): q = empty('q', parent=e, loc=(s * .86, 0, 0), rot=(0, s * .3, 0)); ball('w', .66, y, 36, parent=q, scale=(1, .6, .6)); ball('p', .4, d, 24, parent=q, loc=(0, -.26, 0), scale=(.3, .5, .9)); ball('g', .09, mat('eg', '#ffffff', emit=3), 12, parent=q, loc=(-.2, -.42, .14))
    return e


def cloud(**k):
    e = empty('cloud', **k); m = mat('cl', '#ffffff', .9, sss=.3, grad=[(-.6, '#cfe6f6'), (.1, '#ffffff')])
    for x, y, z, r in ((-1.5, 0, -.1, .55), (-.75, -.1, .25, .78), (.15, 0, .5, .95), (1.0, -.05, .2, .75), (1.7, 0, -.12, .5), (.2, -.35, -.05, .72), (-.55, -.35, -.12, .6), (.95, -.3, -.12, .6)): ball('c', r, m, 40, parent=e, loc=(x, y, z), scale=(1, .8, .82))
    return e


def vents(**k):
    """Black smokers: chimneys with fire in their cracks, and a garden of tube worms."""
    e = empty('vents', **k); R = random.Random(6); rk = mat('vr', '#4a3d52', .85, bump=(8, .7), grad=[(-1.2, '#2b2438'), (.6, '#58455a'), (2.2, '#7a5a58')]); fire = mat('fire', '#ff8a2a', emit=7); red, wh = mat('wr', '#ff3f57', .35, coat=.6, sss=.2), mat('wh', '#f3e9da', .5)
    def chimney(x, y, h, r, s):
        rings = [[((r * (1 - .55 * t) * (1 + .22 * noise.noise((math.cos(a) * 1.6, math.sin(a) * 1.6 + s, t * 4)) + .1 * math.sin(t * 17 + s))) * math.cos(a) + .12 * math.sin(t * 3 + s), (r * (1 - .55 * t) * (1 + .22 * noise.noise((math.cos(a) * 1.6, math.sin(a) * 1.6 + s, t * 4)))) * math.sin(a), h * t) for a in [2 * math.pi * j / 40 for j in range(40)]] for t in [i / 30 for i in range(31)]]
        skin(rings, 'ch', rk, parent=e, loc=(x, y, -1.05)); tx = x + .12 * math.sin(3 + s); lathe('mouth', [(0, 0), (0, r * .36)], fire, 'z', parent=e, loc=(tx, y, h - 1.05 + .01)); torus('lip', r * .42, r * .13, rk, 'z', parent=e, loc=(tx, y, h - 1.05))
        for i in range(4):
            a = -math.pi / 2 + R.uniform(-.8, .8); t0 = R.uniform(.15, .6); pts = []
            for j in range(4): t = t0 + j * .08; q = r * (1 - .55 * t) * 1.07; aa = a + R.uniform(-.2, .2); pts.append((x + q * math.cos(aa) + .12 * math.sin(t * 3 + s), y + q * math.sin(aa), h * t - 1.05))
            tube('crack', pts, .035, fire, [.4, 1.1, 1, .3], parent=e)
        light('POINT', (tx, y - .4, h - .7), 22, (1, .5, .15))
    chimney(-.55, .1, 3.0, .62, 1); chimney(.95, 0, 2.1, .52, 4); chimney(.25, .7, 1.7, .5, 7)
    bm = bmesh.new(); bmesh.ops.create_grid(bm, x_segments=90, y_segments=50, size=1)
    for v in bm.verts: u, w = v.co.x, v.co.y; u, w = u * (1 - w * w / 2) ** .5, w * (1 - u * u / 2) ** .5; x, y = u * 3.0, w * 1.5; r = (u * u + w * w) ** .5; v.co = (x, y, -.98 - .9 * max(0, r - .5) ** 2 + .16 * noise.noise((x, y, 3)))
    finish(bm, 'bed', mat('vb', '#3a3350', .95, bump=(14, .6)), parent=e)
    for cx in (-1.85, 1.95):
        for i in range(10):
            x, y, h = cx + R.uniform(-.5, .5), R.uniform(-.75, .3), R.uniform(.45, 1.15); dx = R.uniform(-.18, .18); tube('worm', [(x, y, -1.1), (x + dx * .4, y, -1.05 + h * .5), (x + dx, y, -1.0 + h)], .045, wh, parent=e); [tube('plume', [(x + dx, y, -1.02 + h), (x + dx + .07 * q, y - .05, -.8 + h), (x + dx + .2 * q, y - .04, -.6 + h + .06 * (1 - abs(q)))], .042, red, [.8, 1.15, .25], parent=e) for q in (-1, -.5, 0, .5, 1)]
    light('AREA', (0, -3, -.8), 60, (1, .5, .2), 2); return e


def cliff(H=9.0):
    """The canyon wall: open water on the right, and the top meets the bottom, so it repeats down the page."""
    m = mat('rk', '#5a6490', .85); rings = []; nu, nv = 150, 1100; q = lambda a, z, f: Vector((math.cos(2 * math.pi * z / H) * H / 2 / math.pi * f, math.sin(2 * math.pi * z / H) * H / 2 / math.pi * f, a * f + 7 * f))
    for j in range(nv + 1):
        z = -.72 * H + 1.44 * H * j / nv; row = []
        for i in range(nu + 1):
            a = math.pi * i / nu * .62 + .05; p = q(a * 1.1, z, 1); d = noise.voronoi(q(a * 1.1, z, .95))[0]; big = noise.noise(q(a * .5, z, .55)); step = (noise.noise(q(a * .9, z, .9)) * 3) % 1
            r = 1.12 + .62 * big + .3 * (d[1] - d[0]) ** .6 - .2 * d[0] + .1 * step ** 3 + .07 * noise.noise(q(a, z, 5)) + .03 * noise.noise(q(a, z, 13))
            row.append((-.42 + r * math.sin(a), -r * math.cos(a), z))
        rings.append(row)
    return skin(rings, 'cliff', m, close=False)
