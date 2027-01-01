"""The next tiers of everything in Lobster Pots' village (v0.13): two grander houses, the garden, the observatory, the
water slide, what the village fund builds second and third, four better rods and three bigger catches.
village.py's cast() adds BUILT through green.py; `python tiers.py pics <folder> [size] [samples] [names]` makes the shop pictures."""
import green as G
from green import *
import models as M


def path(p, n): return [Vector(q) for q in spline(p, n)]
def thick(o, t): o.modifiers.new('s', 'SOLIDIFY').thickness = t; return o


# ------------------------------------------------ houses ------------------------------------------------
def crown(e, w, d, z, m, x=0, y=0, k=.3):
    """Battlements round the top of a w by d wall."""
    for s in (-1, 1):
        n = max(2, round(w / (k * 2))); [B(e, 'cr', (k, .16, k * .9), m, (x - w / 2 + k / 2 + i * (w - k) / (n - 1), y + s * (d / 2 - .06), z + k * .42), bev=.02) for i in range(n)]
        n = max(2, round(d / (k * 2))); [B(e, 'cr', (.16, k, k * .9), m, (x + s * (w / 2 - .06), y - d / 2 + k / 2 + i * (d - k) / (n - 1), z + k * .42), bev=.02) for i in range(1, n - 1)]
def pennant(e, x, y, z, h=.9, turn=1):
    L8('fp', [(0, .035), (h, .03), (h + .06, 0)], WHITE(), parent=e, loc=(x, y, z), seg=8); flat(e, 'fl', [(0, 0), (.62 * turn, -.17), (0, -.36)][::turn], pal(5, '#ffc928'), .03, .008, (x, y, z + h - .03))
def tower(e, x, y, r, h, wall, roof, top=1.35, band=None):
    t = empty('tw', parent=e, loc=(x, y, 0)); L8('t', [(0, r * 1.1), (.3, r * 1.1), (.34, r), (h, r)], wall, parent=t, seg=20); L8('b', [(h - .02, r), (h + .1, r * 1.16), (h + .22, r * 1.16), (h + .24, r)], band or WHITE(), parent=t, seg=20)
    L8('rf', [(h + .2, r * 1.3), (h + .2 + top * .5, r * .62), (h + .2 + top, .03), (h + .22 + top, 0)], roof, parent=t, seg=20); return t
def slit(t, r, z, w=.24, h=.5, a=0):
    """A window on a round tower, facing a degrees from the front."""
    q = empty('sl', parent=t, rot=(0, 0, D(a))); win(q, 0, z, w, h, -r + .03, False)
def home4(e):
    """The manor: a pillared door under its own gable, a round tower at one end and a conservatory at the other."""
    w, rf = pal(3, '#f0604c'), pal(4, '#2f7fb8'); B(e, 'w', (3.2, 2.2, 3.5), w, (.1, 1.65, 1.75)); B(e, 'pl', (4.3, 2.45, .3), mat('pl', '#cdb891', .8), (0, 1.55, .15)); B(e, 'bn', (3.3, 2.3, .12), WHITE(), (.1, 1.65, 1.95)); gable(empty('g', parent=e, loc=(.1, .55, 0)), 3.2, 2.2, 3.5, 1.15, w, rf, .24, .13, 1.1, 'y', trim=WHITE())
    # the porch: four pillars and a gable of its own
    p = empty('po', parent=e, loc=(.1, -.12, 0)); B(p, 'fl', (1.9, .9, .22), mat('st', '#cdb891', .8), (0, .2, .11)); B(p, 's1', (1.3, .3, .12), mat('st', '#cdb891', .8), (0, -.36, .06)); [L8('pi', [(.2, .13), (.3, .1), (2.8, .085), (2.86, .14), (2.95, .14)], WHITE(), parent=p, loc=(s * x, -.1, 0), seg=12) for s in (-1, 1) for x in (.78, .4)]
    B(p, 'en', (1.95, .8, .16), WHITE(), (0, .2, 3.02)); gable(p, 1.8, .8, 3.08, .62, w, rf, .14, .09, .2, trim=WHITE()); L8('ro', [(-.05, 0), (-.05, .17), (0, .21), (.04, .21)], pane(), 'y', 16, parent=p, loc=(0, -.2, 3.32))
    q = empty('fr', parent=e, loc=(.1, 0, .16)); front(q, 0, .55, .92, 1.6)
    for x in (-.95, 1.15): win(e, x, 1.15, .5, .8, .55); win(e, x, 2.75, .5, .75, .55)
    win(e, .1, 2.5, .62, .8, .55, False)
    t = tower(e, -1.62, .98, .62, 4.35, w, rf, 1.5); L8('bd', [(1.9, .64), (1.9, .67), (2.02, .67), (2.02, .64)], WHITE(), parent=t, seg=20); [slit(t, .62, z, .3, .55, -8) for z in (1.15, 2.7, 3.75)]; pennant(e, -1.62, .98, 6.0, .55)
    # the conservatory
    c = empty('co', parent=e, loc=(1.95, 1.35, 0)); L8('cb', [(.3, .5), (.62, .5)], WHITE(), parent=c, seg=8); L8('cg', [(.62, .47), (1.62, .47)], pane('#bfeaff'), parent=c, seg=8); L8('cr', [(1.6, .56), (1.7, .56), (2.02, .3), (2.2, .05), (2.22, 0)], rf, parent=c, seg=8); [B(c, 'cm', (.05, .05, 1.0), WHITE(), (.48 * math.cos(a), .48 * math.sin(a), 1.12), (0, 0, math.degrees(a)), bev=.005) for a in [math.pi / 4 * i for i in range(8)]]
    for x in (.95, -.6): B(e, 'ch', (.38, .38, 1.0), mat('chb', '#b5644a', .8), (x, 2.1, 4.65)); B(e, 'cc', (.5, .5, .1), mat('cc', '#d8c39d', .8), (x, 2.1, 5.15))
    for s in (-1, 1): L8('tb', [(0, .2), (.3, .24), (.32, .2)], mat('tb', '#b5644a', .7), parent=e, loc=(.1 + s * 1.12, -.12, 0), seg=12); ball('bx', .27, mat('lf', '#4f9a52', .85), 12, parent=e, loc=(.1 + s * 1.12, -.12, .52))
def home5(e):
    """The sea castle: a gate with a drawbridge, two front towers, and a keep behind with the tallest tower of all."""
    st, s2, rf = mat('cw', '#efe3cb', .8), mat('cw2', '#dccba8', .8), pal(4, '#2f7fb8'); B(e, 'w', (3.4, 2.2, 2.3), st, (0, 1.55, 1.15)); B(e, 'pl', (4.3, 2.5, .34), s2, (0, 1.55, .17)); crown(e, 3.4, 2.2, 2.3, st, 0, 1.55)
    [B(e, 'bk', (.34, .04, .13), s2, (x, .44, z), bev=.01) for x, z in ((-.95, 1.0), (.98, .8), (-.8, 1.95), (.9, 1.75), (1.0, 1.3))]
    # the gate, its drawbridge and chains
    B(e, 'gt', (1.5, .4, 2.5), s2, (0, .42, 1.25)); crown(e, 1.5, .5, 2.5, s2, 0, .42, .26); L8('ar', [(-.03, 0), (-.03, .46), (.03, .46), (.03, 0)], pal(5, '#ffc928'), 'y', 20, parent=e, loc=(0, .2, 1.35)); B(e, 'dr', (.92, .06, 1.35), pal(5, '#ffc928'), (0, .2, .7)); B(e, 'dm', (.05, .08, 1.7), s2, (0, .18, .92), bev=.005); [B(e, 'dh', (.92, .08, .06), mat('ir', '#4a5560', .5), (0, .18, z), bev=.005) for z in (.45, 1.15)]; [ball('dk', .055, mat('go', '#ffc23a', .3), 8, parent=e, loc=(s * .12, .13, .8)) for s in (-1, 1)]
    [B(e, 'db', (.2, .95, .08), mat('wd', '#a9713f', .7), (-.5 + .2 * i, -.28, .1), bev=.01) for i in range(6)]; [wire('cn', [(s * .58, .2, 1.75), (s * .56, -.7, .18)], .025, mat('ir', '#4a5560', .5), parent=e, sides=0) for s in (-1, 1)]
    flat(e, 'sh', [(-.24, .28), (.24, .28), (.24, -.02), (0, -.3), (-.24, -.02)][::-1], pal(2, '#e8503f'), .06, .01, (0, .19, 2.12)); PL.sparkle(e, (0, .13, 2.15), .15, mat('go', '#ffc23a', .3))
    for s in (-1, 1):
        t = tower(e, s * 1.75, .85, .58, 3.3, st, rf, 1.45, s2); [slit(t, .58, z, .24, .5, a) for z, a in ((1.35, -s * 14), (2.65, -s * 14))]; pennant(e, s * 1.75, .85, 4.9, .6, -s)
        B(e, 'bn', (.36, .05, .95), pal(2, '#e8503f'), (s * .98, .42, 1.55), bev=.005); flat(e, 'bt', [(-.18, 0), (.18, 0), (0, -.22)][::-1], pal(2, '#e8503f'), .05, .005, (s * .98, .42, 1.08))
    # the keep
    B(e, 'kp', (2.0, 1.4, 4.1), st, (.15, 1.9, 2.05)); crown(e, 2.0, 1.4, 4.1, st, .15, 1.9); [win(e, x, 3.35, .34, .6, 1.2, False) for x in (-.4, .15, .7)]
    t = tower(e, -.55, 2.0, .52, 5.3, st, rf, 1.6, s2); slit(t, .52, 4.75, .3, .55); pennant(e, -.55, 2.0, 7.1, .8); t = tower(e, 1.0, 2.25, .36, 4.8, st, rf, 1.1, s2); slit(t, .36, 4.35, .2, .4)


# ------------------------------------------------ round the house ------------------------------------------------
def garden2(e):
    """A lobster clipped out of a hedge. One stands each side of the gate."""
    lf, l2, tr = mat('lf', '#4a9a50', .9), mat('lf2', '#3f8746', .9), mat('tr', '#c9694a', .7); L8('po', [(0, .26), (.36, .34), (.44, .37), (.44, .3), (.4, 0)], tr, parent=e, seg=14)
    [ball('b', r, lf if i % 2 else l2, 12, parent=e, loc=(0, y, z), scale=(1, .9, .8)) for i, (y, z, r) in enumerate(((0, .58, .34), (0, .84, .37), (-.02, 1.14, .4), (-.04, 1.42, .33)))]
    for s in (-1, 1):
        wire('a', [(s * .28, 0, 1.0), (s * .55, -.04, 1.14), (s * .56, -.06, 1.45)], .075, l2, parent=e, sides=1); ball('c', .25, lf, 12, parent=e, loc=(s * .57, -.07, 1.72), scale=(.72, .6, 1.1)); ball('c2', .15, l2, 10, parent=e, loc=(s * .36, -.08, 1.72), scale=(.6, .6, 1.15))
        ball('e', .075, mat('wh', '#ffffff', .4), 10, parent=e, loc=(s * .14, -.3, 1.52)); ball('p', .04, mat('dk', '#20303a', .3), 8, parent=e, loc=(s * .14, -.365, 1.53)); wire('f', [(s * .1, -.02, 1.68), (s * .2, -.05, 1.98), (s * .36, -.06, 2.12)], .03, l2, parent=e, sides=0)
def flamingo(e):
    p, d, k = mat('fp', '#ff8fb8', .55), mat('fd', '#ff6f9f', .55), mat('fk', '#2a2f3a', .4); [wire('lg', [(s * .1, 0, .72), (s * .1, .02, .38), (s * .1, 0, .02)], .025, d, parent=e, sides=0) for s in (-1, 1)]; [ball('ft', .07, d, 8, parent=e, loc=(s * .1, -.05, .03), scale=(1, 1.5, .4)) for s in (-1, 1)]
    ball('b', .3, p, 14, parent=e, loc=(0, .05, .92), scale=(.8, 1.15, .82)); PL.cone(e, (0, .32, .98), (0, 1, .35), .16, .34, d, 8); [ball('w', .2, d, 10, parent=e, loc=(s * .21, .08, .96), scale=(.35, 1.15, .7)) for s in (-1, 1)]
    wire('n', [(0, -.2, 1.02), (0, -.42, 1.2), (0, -.3, 1.48), (0, -.36, 1.72)], .062, p, bends=4, parent=e, sides=1); ball('h', .13, p, 12, parent=e, loc=(0, -.4, 1.74), scale=(.85, 1.1, .95)); PL.cone(e, (0, -.5, 1.72), (0, -1, -.55), .07, .2, mat('bk', '#ffe9c9', .5), 8); PL.cone(e, (0, -.6, 1.66), (0, -.5, -1), .045, .12, k, 8); [ball('y', .025, k, 6, parent=e, loc=(s * .1, -.47, 1.78)) for s in (-1, 1)]
def scope2(e):
    """An observatory: a round hut, a dome with a slot in it, and the telescope looking out."""
    w = pal(3, '#f0604c'); L8('w', [(0, .84), (.14, .84), (.16, .78), (1.35, .78)], w, parent=e, seg=20); L8('bn', [(1.32, .8), (1.32, .87), (1.45, .87), (1.45, .7)], WHITE(), parent=e, seg=20); n = 14
    q = empty('dm', parent=e, loc=(0, 0, 1.44), rot=(0, 0, D(-26))); dm = mat('do', '#eef3f7', .4)
    thick(skin([[(.8 * math.sin(math.pi / 2 * j / 7) * math.sin(a), -.8 * math.sin(math.pi / 2 * j / 7) * math.cos(a), .8 * math.cos(math.pi / 2 * j / 7)) for a in [D(20) + (2 * math.pi - D(40)) * i / n for i in range(n + 1)]] for j in range(7, -1, -1)][::-1], 'dm', dm, close=False, parent=q), .05)
    ball('in', .56, mat('dk', '#22324a', .8), 16, parent=q, scale=(1, 1, 1)); [thick(skin([[(.83 * math.cos(t) * math.sin(a) + dx, -.83 * math.cos(t) * math.cos(a), .83 * math.sin(t)) for t in [math.pi / 2 * i / 8 for i in range(9)]] for a, dx in ((D(s * 19), 0), (D(s * 26), 0))][::s], 'ed', pal(5, '#ffc928'), close=False, parent=q), .05) for s in (-1, 1)]
    t = empty('t', parent=q, loc=(0, -.2, .3), rot=(D(-38), 0, 0)); L8('tb', [(-.3, 0), (-.3, .13), (.5, .13), (.5, .17), (1.0, .18), (1.05, .21), (1.12, .21), (1.12, .16)], mat('br', '#e0a83a', .3), 'y', 14, parent=t, rot=(0, 0, math.pi)); L8('gl', [(1.08, 0), (1.09, .17)], pane('#bfeaff'), 'y', 14, parent=t, rot=(0, 0, math.pi))
    front(empty('d', parent=e, rot=(0, 0, D(8)), scale=.72), 0, -1.06, .72, 1.45); slit(e, .78, .85, .26, .36, -52); slit(e, .78, .85, .26, .36, 66)
def tub2(e):
    """The hot tub's water slide: up the ladder, round and in."""
    b, r = mat('sb', '#42b7f0', .3), mat('sr', '#ffd23f', .4); P = path([(-1.45, .5, 2.15), (-1.0, 1.25, 1.95), (-.1, 1.42, 1.62), (.72, .98, 1.3), (.72, .28, 1.05)], 22)
    rings = []
    for i, p in enumerate(P): d = ((P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)]).normalized()); s = Vector((d.y, -d.x, 0)).normalized(); rings.append([tuple(p + s * (.36 * math.cos(a)) + Vector((0, 0, .34 * (1 - math.sin(a))))) for a in [math.pi * j / 8 for j in range(9)]])
    thick(skin(rings, 'sl', b, close=False, parent=e), .05)
    for j in (0, 8): wire('rm', [g[j] for g in rings[::3] + [rings[-1]]], .05, r, parent=e, sides=1)
    B(e, 'dk', (.95, .95, .1), mat('wd', '#b57a45', .65), (-1.62, .3, 2.08)); [B(e, 'lg', (.1, .1, 2.1), WHITE(), (-1.62 + x * .4, .3 + y * .4, 1.04)) for x in (-1, 1) for y in (-1, 1)]; [B(e, 'rg', (.7, .07, .06), r, (-1.62, -.2, .3 + .3 * i)) for i in range(6)]; [B(e, 'hr', (.07, .07, .62), r, (-1.62 + x * .42, -.14, 2.4)) for x in (-1, 1)]; [wire('p', [tuple(P[i] - Vector((0, 0, .03))), (P[i].x, P[i].y, 0)], .06, WHITE(), parent=e, sides=1) for i in (7, 14)]
def tub3(e):
    """Two palms leaning over the tub, and a parrot-coloured parasol's worth of shade."""
    tk, t2, lf, l2 = mat('pt', '#b98a55', .8), mat('pt2', '#a07444', .8), mat('pl', '#3fa45a', .7), mat('pl2', '#57bd6a', .7)
    for x, y, lean, h, k in ((-1.25, 1.15, .75, 3.3, 1.0), (-1.75, -.75, .5, 2.55, .85)):
        P = path([(x, y, 0), (x + lean * .15, y, h * .35), (x + lean * .5, y - .05, h * .72), (x + lean, y - .1, h)], 9); [L8('tr', [(0, .15 * k - .006 * i), (.9 * (P[i + 1] - P[i]).length, .115 * k - .006 * i), (1.04 * (P[i + 1] - P[i]).length, .09 * k)], tk if i % 2 else t2, parent=e, loc=tuple(P[i]), seg=9).__setattr__('rotation_euler', (P[i + 1] - P[i]).to_track_quat('Z', 'Y').to_euler()) for i in range(8)]; T = P[-1]
        for j in range(8):
            a = 2 * math.pi * j / 8 + .3; ln = (1.25 + .12 * (j % 3)) * k; c, s = math.cos(a), math.sin(a); rows = []
            for i in range(7): u = i / 6; z = .32 * math.sin(math.pi * min(1, u * 1.15)) - .72 * u * u; wd = .22 * k * math.sin(math.pi * min(1, .12 + u * .88)) + .01; o = Vector((c * ln * u, s * ln * u, z * k)); rows.append([tuple(T + o + Vector((-s * wd * f, c * wd * f, -.12 * abs(f)))) for f in (-1, 0, 1)])
            thick(skin(rows, 'fr', l2 if j % 2 else lf, close=False, parent=e), .035)
        [ball('cc', .12 * k, mat('cc', '#6b4428', .7), 10, parent=e, loc=(T.x + .15 * math.cos(a), T.y + .15 * math.sin(a), T.z - .1)) for a in (.5, 2.6, 4.5)]


# ------------------------------------------------ the village's second and third goes ------------------------------------------------
def floatlamp(e):
    """A paper lantern on its little raft, for the harbour."""
    B(e, 'r', (.62, .62, .08), mat('wd', '#a9713f', .7), (0, 0, .04)); B(e, 'p', (.42, .42, .48), bulb('#ffc46a'), (0, 0, .33), bev=.04); [B(e, 'c', (.05, .05, .52), mat('ir', '#d9574a', .6), (x * .21, y * .21, .34), bev=.005) for x in (-1, 1) for y in (-1, 1)]; B(e, 't', (.5, .5, .05), mat('ir', '#d9574a', .6), (0, 0, .6)); B(e, 'b', (.46, .46, .04), mat('ir', '#d9574a', .6), (0, 0, .1))
def jets2(e):
    """The dancing fountain's extra water: arcs in from the rim, and a tall plume."""
    w = mat('wa', '#c4f0ff', .1); n = 12
    for i in range(n): a = 2 * math.pi * i / n; c, s = math.cos(a), math.sin(a); tube('j', [(1.12 * c, 1.12 * s, -1.6), (1.0 * c, 1.0 * s, -.75), (.72 * c, .72 * s, -.42), (.46 * c, .46 * s, -.72)], .045, w, [1.2, 1, .9, .5], parent=e); ball('d', .07, w, 7, parent=e, loc=(1.12 * c, 1.12 * s, -1.6), scale=(1.6, 1.6, .6))
    for i in range(6): a = 2 * math.pi * (i + .5) / 6; c, s = math.cos(a), math.sin(a); tube('p', [(.12 * c, .12 * s, -.55), (.2 * c, .2 * s, .75), (.42 * c, .42 * s, 1.0), (.62 * c, .62 * s, .5)], .045, w, [1.2, 1.1, .9, .4], parent=e)
def rainbow(e):
    for i, c in enumerate(('#ff6b6b', '#ff9f43', '#ffd93d', '#6bd672', '#4aa8ff', '#a06bff')): r = 2.55 - .17 * i; L = [(r * math.cos(math.pi * k / 24), 0, r * math.sin(math.pi * k / 24)) for k in range(25)]; skin([[(x * f, y, z * f) for x, y, z in L] for f, y in ((1, -.09), ((r - .175) / r, -.09), ((r - .175) / r, .09), (1, .09), (1, -.09))], 'rb', bulb(c), close=False, parent=e)
    cl = mat('cl', '#ffffff', .9); [ball('c', r, cl, 12, parent=e, loc=(s * x, y, z)) for s in (-1, 1) for x, y, z, r in ((2.1, -.05, .16, .36), (2.45, 0, .1, .28), (1.75, 0, .08, .25), (2.1, .2, .1, .28))]
def disco(e):
    """The mirror ball over the bandstand."""
    L8('p', [(-.62, .05), (-.4, .05)], WHITE(), parent=e, seg=8); C = ('#ffffff', '#cfe6ff', '#ffc9ea', '#c9fff0', '#fff0b0', '#d9ccff'); ball('b', .46, mat('mr', '#9fb4cc', .15), 14, parent=e); n, m = 12, 6
    for j in range(m):
        a = math.pi * (j + .5) / m
        for i in range(n):
            if (i + j) % 2: continue
            t = 2 * math.pi * (i + .5) / n; d = Vector((math.sin(a) * math.cos(t), math.sin(a) * math.sin(t), math.cos(a))); o = B(e, 'mb', (.24 * math.sin(a), .22, .06), bulb(C[(i * 5 + j * 3) % 6]), tuple(d * .455), bev=.004); o.rotation_euler = (0, a, t); o.scale = (1, 1, 1)
def spots(e):
    """Its spots of light, going round on the ground."""
    C = ('#ff7fc4', '#ffe06a', '#7fe8ff', '#a8ff8f', '#c79fff', '#ffa86a')
    for i in range(12): a = 2 * math.pi * i / 12; r = (2.3, 3.0, 2.6)[i % 3]; L8('s', [(0, 0), (.01, .2 + .04 * (i % 3)), (0, .21 + .04 * (i % 3))], bulb(C[i % 6]), parent=e, loc=(r * math.cos(a), r * math.sin(a), .06), seg=12, scale=(1.25, 1, 1))
def wstar(e):
    """Lights for the big wheel: a star at its middle and bulbs all the way out."""
    flat(e, 'st', [((.95 if i % 2 == 0 else .42) * math.sin(math.pi * i / 5), (.95 if i % 2 == 0 else .42) * math.cos(math.pi * i / 5)) for i in range(10)], bulb('#ffd23f'), .16, .05, (0, -.9, 0)); flat(e, 's2', [((.52 if i % 2 == 0 else .23) * math.sin(math.pi * i / 5), (.52 if i % 2 == 0 else .23) * math.cos(math.pi * i / 5)) for i in range(10)], bulb('#ff7f98'), .1, .03, (0, -1.02, 0))
    for i in range(8):
        t = 2 * math.pi * i / 8; [ball('b', .1, bulb(('#ff8fd0', '#8fe6ff', '#fff0a0', '#a8ff8f')[(i + j) % 4]), 7, parent=e, loc=((1.25 + .5 * j) * math.cos(t), -.5, (1.25 + .5 * j) * math.sin(t))) for j in range(4)]
    for i in range(24): t = 2 * math.pi * (i + .5) / 24; ball('b', .11, bulb(('#ffe27a', '#ff8fd0', '#8fe6ff')[i % 3]), 7, parent=e, loc=(3.42 * math.cos(t), -.55, 3.42 * math.sin(t)))


# ------------------------------------------------ rods, and what they catch ------------------------------------------------
def rod_(shaft, wheel, grip, metal=0, k=1, tip=None):
    def f(e):
        p = [(-1.0, 0, -1.0), (0, 0, .1), (.8, 0, .95), (1.3, 0, 1.15)]; tube('rd', p, .08 * k, mat('rw', shaft, .25 if metal else .4, metal, coat=.6), [1.5, 1.1, .7, .4], parent=e); tube('gp', [(-1.02, 0, -1.02), (-.55, 0, -.5)], .15 * k, mat('gp', grip, .7), [1, .9], parent=e); tube('l', [(1.3, 0, 1.15), (1.32, 0, .4), (1.2, 0, -.3)], .014, mat('l', '#ffffff', .5), parent=e); floaty(empty('f', parent=e, loc=(1.2, 0, -.55), scale=1.3))
        for a in ((-.3, -.24), (.3, .42), (.85, 1.0)): torus('ey', .1, .024, mat('em', '#d3dde6', .2, 1), 'x', parent=e, loc=(a[0], 0, a[1]), rot=(0, D(-45), 0))
        r = empty('r', parent=e, loc=(-.36, -.14, -.5), scale=k * 1.05); L8('rl', [(-.16, 0), (-.16, .3), (-.1, .32), (-.08, .22), (.08, .22), (.1, .32), (.16, .3), (.16, 0)], mat('rr', wheel, .2, .8, coat=.5), 'y', 36, parent=r); tube('hn', [(0, -.18, 0), (.18, -.22, -.16)], .035, mat('em', '#d3dde6', .2, 1), parent=r); ball('kb', .075, mat('kb', '#fffaf0', .3), 16, parent=r, loc=(.2, -.25, -.18))
        if tip: tip(e)
    return f
def trident(e):
    g = mat('tg', '#ffc23a', .2, 1); q = empty('t', parent=e, loc=(1.3, 0, 1.15), rot=(0, D(62), 0)); tube('c', [(0, 0, 0), (0, 0, .62)], .05, g, [1, .5], parent=q); [tube('s', [(0, 0, .08), (s * .24, 0, .14), (s * .24, 0, .52)], .045, g, [1, 1, .4], parent=q) for s in (-1, 1)]; [PL.cone(q, (s * .24, 0, .5), (0, 0, 1), .08, .18, g, 12) for s in (-1, 0, 1)]; [ball('pe', .085, mat('pe', '#ffffff', .15, coat=1), 18, parent=e, loc=p) for p in ((-.12, -.09, 0), (.12, -.08, .24))]; PL.sparkle(e, (-.75, -.4, .75), .18)
def f_shark(e):
    fishy(e, '#46698a', '#86a6c0', '#f6fafc', .42, 1.12, '#3c5d7c', eyes=.12, fat=.7); fin('df', [(.36, .34), (-.02, 1.0), (-.26, .92), (-.3, .34)], .1, mat('t2', '#3c5d7c', .35), .035, parent=e); fin('pf', [(.32, 0), (.02, -.62), (-.18, -.56), (-.04, .02)], .08, mat('t2', '#3c5d7c', .35), .03, parent=e, loc=(0, -.3, -.12), rot=(D(-24), 0, 0))
    [tube('g', [(.3 - i * .1, -.33, .13), (.27 - i * .1, -.345, 0), (.3 - i * .1, -.33, -.11)], .018, mat('gd', '#2f4a63', .5), parent=e) for i in range(3)]; tube('m', [(1.0, -.14, -.1), (.82, -.26, -.15), (.6, -.31, -.09)], .022, mat('gd', '#2f4a63', .5), parent=e); [PL.cone(e, (x, y, -.125), (0, -.3, -1), .035, .09, mat('th', '#ffffff', .3), 8) for x, y in ((.94, -.19), (.85, -.24), (.76, -.275))]
def f_isopod(e): PR.isopod(parent=empty('q', parent=e, rot=(D(8), 0, D(14))))
def f_chest(e): M.chest(parent=empty('q', parent=e, rot=(D(6), 0, D(-18))))


# ------------------------------------------------ into the game, and into the shops ------------------------------------------------
BUILT2 = {'home4': home4, 'home5': home5, 'garden2': garden2, 'flamingo': flamingo, 'scope2': scope2, 'tub2': tub2, 'tub3': tub3, 'floatlamp': floatlamp, 'jets2': jets2, 'rainbow': rainbow, 'disco': disco, 'spots': spots, 'wstar': wstar}
def flock(e): [flamingo(empty('q', parent=e, loc=(x, y, 0), rot=(0, 0, D(a)), scale=k)) for x, y, a, k in ((-.55, 0, 70, 1), (.5, .1, -62, 1.05), (0, -.55, 80, .8))]
def pool(*more): return lambda e: ([hottub(e)] + [f(e) for f in more])
def fount2(e): fountain(e); q = empty('j', parent=e, loc=(0, 0, 2.12)); jets(q); jets2(q)
def fount3(e): fount2(e); rainbow(empty('r', parent=e, loc=(0, .5, 0)))
def band2(e): bandstand(e); [f(empty('q', parent=e, loc=(x, -.75, .42), scale=.36)) for f, x in ((cat, -.35), (duck, .3))]
def band3(e): band2(e); disco(empty('d', parent=e, loc=(0, 0, 4.4)))
def rafts(e): [floatlamp(empty('q', parent=e, loc=(x, y, 0), rot=(0, 0, D(a)), scale=k)) for x, y, a, k in ((-.42, .1, 20, 1), (.4, .25, -14, 1), (.05, -.5, 38, .9))]
def burst(e):
    for x, z, R_, C in ((-.35, .3, 1.0, ('#ff6b8f', '#ffd0dc')), (.75, -.25, .72, ('#ffd23f', '#fff2b8')), (.55, .95, .5, ('#6fd0ff', '#dff4ff'))):
        for i in range(12): a = 2 * math.pi * i / 12; c, s = math.cos(a), math.sin(a); tube('r', [(x + .22 * R_ * c, 0, z + .22 * R_ * s), (x + .82 * R_ * c, 0, z + .82 * R_ * s)], .035 * (R_ + .4), mat('b0' + C[0], C[0], .4, emit=.7), [.3, 1.2], parent=e); ball('t', .075 * (R_ + .4), mat('b1' + C[1], C[1], .4, emit=.9), 12, parent=e, loc=(x + R_ * c, 0, z + R_ * s))
def lit_wheel(e): full_wheel(e); wstar(empty('w', parent=e, loc=(0, 0, 4.1)))
PICS2 = {'home4': (home4, 20, 10), 'home5': (home5, 18, 9), 'garden2': (garden2, 16, 8), 'garden3': (flock, 0, 9), 'scope2': (scope2, 18, 12), 'tub2': (pool(tub2), 6, 20), 'tub3': (pool(tub2, tub3), 6, 14), 'lanterns2': (rafts, 0, 22), 'lanterns3': (burst, 0, 0), 'fountain2': (fount2, 0, 14), 'fountain3': (fount3, 0, 12), 'band2': (band2, 10, 8), 'band3': (band3, 10, 6), 'wheel3': (lit_wheel, 16, 5),
         'rod2': (rod_('#2b3442', '#e8503f', '#e8503f'), 0, 4), 'rod3': (rod_('#2f6fbf', '#d3dde6', '#20303a', k=1.25), 0, 4), 'rod4': (rod_('#ffc23a', '#ffc23a', '#8a4a2a', 1, 1.1), 0, 4), 'rod5': (rod_('#1fb8a6', '#ffc23a', '#ff8f7a', .3, 1.15, trident), 0, 4), 'f_shark': (f_shark, 0, 6), 'f_isopod': (f_isopod, 0, 10), 'f_chest': (f_chest, 0, 16)}
def more(add):
    for n, f in BUILT2.items(): add(n, f, 1, None, 4.0, 200 if n in ('home4', 'home5') else 700 if n in ('scope2', 'disco') else 240, 1)


if __name__ == '__main__':
    folder = sys.argv[2]; size = int(sys.argv[3]) if len(sys.argv) > 3 else 256; spp = int(sys.argv[4]) if len(sys.argv) > 4 else 40; names = sys.argv[5:]; os.makedirs(folder, exist_ok=True)
    for n, (f, yaw, up) in PICS2.items():
        if not names or n in names: H.shoot('p_' + n, f, yaw, up, folder, size, spp)
