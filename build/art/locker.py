"""Davy's Locker (js/locker.js): the iron safe, its door, and the twelve treasures inside.
    python locker.py <name> <out.png> [width] [samples]
Treasures, in the order of TREASURES in js/lockerbank.js (pack.py locker makes the sheet):
    watch reel record cup rocket gem dice key compass map calc shell
body and door: the safe seen from the front, for opening on the page.
The start picture is lobbies.py's locker(), which borrows safe() from here."""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import sealib as S
from sealib import *

D = math.radians
FONT = '/usr/share/fonts/opentype/inter/Inter-Black.otf'
TREASURES = 'watch reel record cup rocket gem dice key compass map calc shell'.split()
def gloss(n, c, **k): return mat(n, c, k.pop('rough', .26), coat=k.pop('coat', .9), **k)
def gold(n='gold', c='#ffc53d', **k): return mat(n, c, k.pop('rough', .2), metal=k.pop('metal', .9), coat=.5, **k)
def text(s, size, m, depth=.05, **k):
    cu = bpy.data.curves.new('t', 'FONT'); cu.body = s; cu.size = size; cu.align_x, cu.align_y = 'CENTER', 'CENTER'; cu.extrude = depth; cu.bevel_depth = size * .012; cu.bevel_resolution = 2
    cu.font = bpy.data.fonts.load(FONT, check_existing=True); cu.materials.append(m); r = k.pop('rot', (0, 0, 0)); ob = bpy.data.objects.new('t', cu); bpy.context.collection.objects.link(ob); return place(ob, rot=(math.pi / 2 + r[0], r[1], r[2]), **k)
def rounded(w, h, r, n=7): return [(sx * (w / 2 - r) + r * math.cos(a0 + math.pi / 2 * i / n), sz * (h / 2 - r) + r * math.sin(a0 + math.pi / 2 * i / n)) for sx, sz, a0 in ((1, 1, 0), (-1, 1, math.pi / 2), (-1, -1, math.pi), (1, -1, -math.pi / 2)) for i in range(n + 1)]
def disc(name, r, th, m, bev=.05, **k): return lathe(name, [(-th / 2, 0), (-th / 2, r - bev), (-th / 2 + bev * .3, r - bev * .3), (-th / 2 + bev, r), (th / 2 - bev, r), (th / 2 - bev * .3, r - bev * .3), (th / 2, r - bev), (th / 2, 0)], m, 'y', **k)


# ---------------- the safe ----------------
SW, SH, DW, DH = 5.2, 4.5, 4.36, 3.66            # the safe and its door
DIALS, DZ, DR = (-1.44, -.48, .48, 1.44), .4, .4   # where the four dials sit on the door
def paint(n, c, dark, light): return mat(n, c, .42, metal=.25, coat=.45, bump=(9, .06), grad=[(-2.3, dark), (.2, c), (2.3, light)])
def rivets(parent, w, h, m, n, k, y, r=.055):
    for i in range(n): [ball('rv', r, m, 14, parent=parent, loc=((i / (n - 1) - .5) * w, y, s * h / 2), scale=(1, .6, 1)) for s in (-1, 1)]
    for i in range(1, k): [ball('rv', r, m, 14, parent=parent, loc=(s * w / 2, y, (i / k - .5) * h), scale=(1, .6, 1)) for s in (-1, 1)]
def door(parent=None, digits='', **k):
    """The door, facing you: four dials, a wheel to turn and a name plate."""
    e = empty('door', parent=parent, **k); brass = gold('brass', '#f0bb45', rough=.24); steel = paint('steel', '#2a8f9c', '#17606f', '#4fc0c4'); dark = mat('dark', '#0d3140', .5, metal=.4); cream = gloss('cream', '#fff3dc', rough=.3); ink = mat('ink', '#1b1330', .5)
    slab('dr', rounded(DW, DH, .34), .34, steel, .08, parent=e); P = rounded(DW - .34, DH - .34, .26); tube('rm', [(x, -.18, z) for x, z in P + P[:2]], .035, brass, parent=e); rivets(e, DW - .14, DH - .14, brass, 9, 7, -.17, .05)
    for i, x in enumerate(DIALS):
        disc('well', DR + .1, .12, dark, .03, parent=e, loc=(x, -.19, DZ)); torus('ring', DR + .03, .075, brass, 'y', parent=e, loc=(x, -.25, DZ)); disc('face', DR, .1, cream, .04, parent=e, loc=(x, -.22, DZ))
        for j in range(20): a = 2 * math.pi * j / 20; ball('nk', .034, brass, 10, parent=e, loc=(x + (DR + .1) * math.cos(a), -.25, DZ + (DR + .1) * math.sin(a)))
        if digits: text(digits[i], .6, ink if digits[i] != '?' else gloss('q', '#d8402a'), .02, parent=e, loc=(x, -.29, DZ))
    w = empty('wheel', parent=e, loc=(0, -.42, -.94), rot=(0, D(12), 0)); torus('wr', .48, .07, brass, 'y', parent=w); lathe('hub', [(-.14, 0), (-.13, .12), (0, .17), (.16, .17), (.26, .1)], brass, 'y', parent=w)
    for j in range(6): a = math.pi * j / 3; c, s = math.cos(a), math.sin(a); tube('sp', [(c * .1, 0, s * .1), (c * .4, 0, s * .4), (c * .7, 0, s * .7)], .05, brass, parent=w); ball('kn', .085, brass, 16, parent=w, loc=(c * .72, 0, s * .72))
    slab('pl', rounded(2.5, .44, .1), .08, brass, .03, parent=e, loc=(0, -.19, 1.35)); text("DAVY'S LOCKER", .25, mat('pi', '#5a3a10', .5), .012, parent=e, loc=(0, -.24, 1.35))
    for z in (1.05, -1.05): lathe('hg', [(-.34, 0), (-.34, .1), (.34, .1), (.34, 0)], brass, 'z', parent=e, loc=(-DW / 2 - .05, -.12, z))
    return e
def body(parent=None, lit=True, **k):
    """The safe without its door: a thick iron box you can see into."""
    e = empty('safe', parent=parent, **k); steel = paint('bodyp', '#1f6f86', '#0f4558', '#3aa3ae'); brass = gold('brass2', '#e0a93c', rough=.28); inn = mat('inn', '#3a2413', .7, grad=[(-1.6, '#a8662a'), (1.6, '#5a3216')]); dp = 1.7
    out, hole = rounded(SW, SH, .46, 9), rounded(DW + .06, DH + .06, .34, 9)
    skin([[(x, y, z) for x, z in o] for y, o in ((dp, [(a * .2, b * .2) for a, b in out]), (dp, [(a * .96, b * .96) for a, b in out]), (dp - .1, out), (.1, out), (.03, [(a * .992, b * .992) for a, b in out]), (0, [(a * .97, b * .97) for a, b in out]), (0, hole), (.1, hole))], 'box', steel, parent=e, smooth=False)
    skin([[(x, y, z) for x, z in o] for y, o in ((.1, hole), (1.35, [(a * .97, b * .97) for a, b in hole]), (1.4, [(a * .01, b * .01) for a, b in hole]))], 'in', inn, parent=e, smooth=False); slab('bk', rounded(DW, DH, .2), .04, mat('bk', '#7a4620', .8, grad=[(-1.8, '#c47a34'), (-.2, '#8a5026'), (1.8, '#4a2812')]), .01, parent=e, loc=(0, 1.36, 0))
    P = rounded(SW - .36, SH - .36, .4); tube('tr', [(x, -.02, z) for x, z in P + P[:2]], .05, brass, parent=e); rivets(e, SW - .36, SH - .36, brass, 11, 9, -.06, .07)
    for x in (-1.9, 1.9): slab('ft', rounded(.9, .4, .12), 1.5, brass, .06, parent=e, loc=(x, .8, -SH / 2 - .12))
    if lit:
        co = gold('coin', '#ffcf4a', emit=.22)
        for i in range(330):
            x = S.R.uniform(-2, 2); y = S.R.uniform(.2, 1.2); hgt = (.3 + .75 * abs(x / 2) ** 1.6) * (.55 + .5 * y); lathe('c', [(-.022, 0), (-.022, .15), (.022, .15), (.022, 0)], co, 'z', seg=22, parent=e, loc=(x, y, -1.76 + S.R.uniform(0, hgt)), rot=(S.R.uniform(-.7, .7), S.R.uniform(-.7, .7), 0))
        [setattr(light('POINT', (x, .2, .5), 75, (1, .78, .36), 1), 'parent', e) for x in (-.9, .9)]
    return e


# ---------------- the treasures ----------------
def watch():
    e = empty(); g = gold(); disc('b', 1, .34, g, .12, parent=e); disc('f', .84, .06, gloss('f', '#fffaf0', rough=.2), .02, parent=e, loc=(0, -.17, 0)); torus('r', .87, .07, g, 'y', parent=e, loc=(0, -.18, 0)); ink = mat('i', '#2a2038', .4)
    for i in range(12): a = math.pi * i / 6; n = .11 if i % 3 else .2; slab('t', [(-.035, -n / 2), (.035, -n / 2), (.035, n / 2), (-.035, n / 2)], .03, ink, .005, parent=e, loc=(.68 * math.sin(a), -.21, .68 * math.cos(a)), rot=(0, a, 0))
    for a, l, w in ((-52, .42, .06), (52, .6, .045)): tube('h', [(0, -.24, 0), (.5 * l * math.sin(D(a)), -.24, .5 * l * math.cos(D(a))), (l * math.sin(D(a)), -.24, l * math.cos(D(a)))], w, ink if w > .05 else gloss('rd', '#e4413c'), parent=e)
    ball('c', .08, g, parent=e, loc=(0, -.25, 0)); lathe('st', [(0, .1), (.2, .1), (.2, .19), (.36, .19), (.38, .12), (.38, 0)], g, 'z', parent=e, loc=(0, 0, .95)); torus('lp', .22, .05, g, 'y', parent=e, loc=(0, 0, 1.5)); return e, (16, -4, 6)
def reel():
    e = empty(); m = mat('al', '#dfe6ee', .25, metal=.55, coat=.6); k = gloss('dk', '#26304a', rough=.4)
    for y in (-.2, .2): disc('d', 1.05, .09, m, .03, parent=e, loc=(0, y, 0))
    disc('f', .96, .3, gloss('film', '#3a2c55', rough=.35), .02, parent=e)
    for i in range(5): a = 2 * math.pi * i / 5 + .3; disc('h', .27, .04, k, .01, parent=e, loc=(.62 * math.sin(a), -.24, .62 * math.cos(a)))
    disc('hb', .16, .1, gloss('rd', '#ff5a4a'), .03, parent=e, loc=(0, -.26, 0)); pts = [(.1, 0, -1.0), (.7, 0, -1.02), (1.2, 0, -.86), (1.62, 0, -1.02)]
    st = [(x, z) for x, _, z in spline(pts, 30)]; slab('tail', [(x, z + .17) for x, z in st] + [(x, z - .17) for x, z in reversed(st)], .05, gloss('film2', '#3a2c55', rough=.35), .01, parent=e, loc=(0, -.05, 0))
    for i in range(3, 29, 4): x, z = st[i]; [slab('sq', rounded(.07, .06, .015), .02, mat('wh', '#fff6e0', .5, emit=.3), .004, parent=e, loc=(x, -.09, z + q)) for q in (-.115, .115)]
    return e, (18, -4, 4)
def record():
    e = empty(); disc('d', 1.15, .09, gold('gd', '#ffc840', rough=.16), .03, parent=e); g2 = gold('g2', '#c98a1c', rough=.25)
    for r in (.5, .6, .7, .8, .9, 1.0): torus('g', r, .014, g2, 'y', parent=e, loc=(0, -.045, 0))
    disc('l', .4, .05, gloss('lb', '#e4413c', rough=.3), .01, parent=e, loc=(0, -.05, 0)); disc('h', .06, .03, mat('hk', '#20182c', .5), .005, parent=e, loc=(0, -.085, 0)); w = gloss('w', '#fff6e0'); ball('n', .1, w, 18, parent=e, loc=(-.08, -.09, -.19), scale=(1.15, .3, .85)); tube('s', [(.01, -.1, -.18), (.01, -.1, .0), (.01, -.1, .2)], .022, w, parent=e); tube('fl', [(.01, -.1, .2), (.1, -.1, .13), (.17, -.1, .02)], .03, w, parent=e); return e, (20, -5, 6)
def cup():
    e = empty(); g = gold(); lathe('c', spline([(-1.05, 0), (-1.04, .42), (-.92, .44), (-.84, .2), (-.5, .12), (-.3, .18), (-.1, .46), (.3, .68), (.8, .76), (.84, .7), (.3, .58), (.1, .3), (.05, 0)], 90), g, 'z', parent=e)
    lathe('bs', [(-1.42, 0), (-1.42, .56), (-1.06, .52), (-1.05, 0)], gloss('bs', '#3a2150', rough=.3), 'z', parent=e)
    for s in (-1, 1): tube('h', [(s * .66, 0, .62), (s * 1.02, 0, .66), (s * 1.16, 0, .3), (s * .9, 0, -.06), (s * .5, 0, -.12)], .075, g, parent=e)
    P = [((.3 if i % 2 == 0 else .13) * math.sin(math.pi * i / 5), (.3 if i % 2 == 0 else .13) * math.cos(math.pi * i / 5)) for i in range(10)]; slab('s', P, .1, gloss('st', '#ff5a4a'), .02, parent=e, loc=(0, -.68, .32), rot=(D(14), 0, 0)); return e, (14, 0, 8)
def rocket():
    e = empty(); t = empty('t', parent=e, rot=(0, D(28), 0)); lathe('b', spline([(-.9, 0), (-.9, .3), (-.5, .46), (0, .52), (.5, .44), (.9, .26), (1.3, 0)], 60), gloss('wb', '#f6f4ff', rough=.2), 'z', parent=t); red = gloss('rd', '#f0433a')
    lathe('n', spline([(.66, .375), (.9, .27), (1.1, .15), (1.32, 0)], 30), gloss('rd2', '#f0433a'), 'z', parent=t, scale=(1.03, 1.03, 1.01)); torus('pr', .22, .06, gold(), 'y', parent=t, loc=(0, -.47, .28)); disc('pw', .2, .06, gloss('pw', '#45c8ff', emit=.2), .02, parent=t, loc=(0, -.47, .28))
    for s in (-1, 1): fin('f', [(s * .38, -.35), (s * .86, -.8), (s * .84, -1.2), (s * .28, -.86)], .14, red, .05, parent=t)
    fin('f', [(.0, -.3), (.1, -.7), (.0, -1.18), (-.1, -.7)], .2, red, .05, parent=t, loc=(0, -.44, 0))
    lathe('fl', spline([(-1.75, 0), (-1.45, .14), (-1.1, .25), (-.92, .18), (-.9, 0)], 30), mat('fl', '#ffb02e', .5, emit=1.6, grad=[(-1.7, '#ff5a1f'), (-.9, '#ffe27a')]), 'z', parent=t); return e, (10, 0, 0)
def gem():
    e = empty(); m = mat('gm', '#36c9ff', .05, coat=1, emit=.28, grad=[(-1, '#0f6fe8'), (.1, '#36c9ff'), (.7, '#bdf6ff')]); o = lathe('g', [(-1.05, 0), (.28, 1.1), (.66, .72), (.66, 0)], m, 'z', seg=8, parent=e, rot=(0, 0, D(11)))
    for p in o.data.polygons: p.use_smooth = False
    for x, z, r in ((.9, .95, .2), (-1.02, .72, .13)): slab('sp', [((r if i % 2 == 0 else r * .28) * math.sin(math.pi * i / 4), (r if i % 2 == 0 else r * .28) * math.cos(math.pi * i / 4)) for i in range(8)], .04, mat('sp', '#ffffff', .3, emit=1.5), .005, parent=e, loc=(x, -.9, z))
    return e, (0, 0, 16)
def dice():
    e = empty(); SP = {1: [(0, 0)], 2: [(-1, 1), (1, -1)], 3: [(-1, 1), (0, 0), (1, -1)], 5: [(-1, 1), (1, 1), (0, 0), (-1, -1), (1, -1)], 6: [(-1, 1), (-1, 0), (-1, -1), (1, 1), (1, 0), (1, -1)], 4: [(-1, 1), (1, 1), (-1, -1), (1, -1)]}
    def die(c, pc, f, **k):
        q = empty('q', parent=e, **k); o = slab('d', [(-.55, -.55), (.55, -.55), (.55, .55), (-.55, .55)], 1.1, gloss('d' + c, c, rough=.18), .15, parent=q); p = gloss('p' + pc, pc, rough=.3)
        for n, at in zip(f, (lambda u, v: (u, -.55, v), lambda u, v: (u, v, .55), lambda u, v: (.55, u, v))):
            for u, v in SP[n]: x, y, z = at(u * .27, v * .27); ball('p', .1, p, 16, parent=q, loc=(x, y, z), scale=tuple(.25 if abs(abs(t) - .55) < 1e-6 else 1 for t in (x, y, z)))
    die('#f0433a', '#ffffff', (5, 3, 6), loc=(-.5, 0, -.15), rot=(D(0), D(-10), D(-32))); die('#fffaf0', '#1b1330', (6, 2, 4), loc=(.78, -.35, .3), rot=(D(8), D(16), D(-38)), scale=.86); return e, (0, 0, 24)
def key():
    e = empty(); t = empty('t', parent=e, rot=(0, D(-38), 0)); g = gold(); torus('b', .5, .15, g, 'y', parent=t, loc=(0, 0, .95))
    for a in (0, 90, 180): torus('b2', .2, .09, g, 'y', parent=t, loc=(.66 * math.cos(D(a)), 0, .95 + .66 * math.sin(D(a))))
    lathe('s', [(-1.45, 0), (-1.45, .1), (-1.38, .14), (.2, .14), (.22, .24), (.36, .24), (.38, .15), (.46, .15)], g, 'z', parent=t)
    for z, w in ((-1.25, .48), (-.92, .34), (-.66, .44)): slab('tt', rounded(w, .2, .04), .2, g, .04, parent=t, loc=(.1 + w / 2, 0, z))
    ball('gm', .2, gloss('gm', '#ff3f6e', rough=.08, emit=.3), 20, parent=t, loc=(0, 0, .95)); return e, (16, 0, 0)
def compass():
    e = empty(); g = gold('bz', '#e9a93f'); disc('b', 1.1, .36, g, .12, parent=e); disc('f', .92, .06, gloss('f', '#fff3dc', rough=.2), .02, parent=e, loc=(0, -.18, 0)); torus('r', .96, .08, g, 'y', parent=e, loc=(0, -.2, 0)); ink = mat('i', '#35507a', .4)
    for i in range(8): a = math.pi * i / 4; r = .78 if i % 2 == 0 else .5; p = [(r * math.sin(a), r * math.cos(a)), (.13 * math.sin(a + .6), .13 * math.cos(a + .6)), (0, 0), (.13 * math.sin(a - .6), .13 * math.cos(a - .6))]; slab('s', p, .03, ink, .003, parent=e, loc=(0, -.2, 0))
    for s, c in ((1, '#f0433a'), (-1, '#ffffff')): slab('n', [(-.15, 0), (.15, 0), (0, s * .76)], .07, gloss('n' + c, c), .015, parent=e, loc=(0, -.28, 0), rot=(0, D(32), 0))
    ball('p', .1, g, 16, parent=e, loc=(0, -.33, 0)); torus('lp', .2, .06, g, 'y', parent=e, loc=(0, 0, 1.28)); return e, (16, -4, -6)
def map():
    e = empty(); pa = mat('pa', '#f0d9a4', .7, bump=(6, .15), grad=[(-.9, '#dcb877'), (0, '#f4e0b0'), (.9, '#e6c88c')]); n = 40
    skin([[(x, -.12 * math.cos(z * 1.7) + .05 * math.sin(x * 2), z) for z in [(-.9 + 1.8 * i / n) for i in range(n + 1)]] for x in [(-1.2 + 2.4 * j / 24) for j in range(25)]], 'm', pa, close=False, parent=e).modifiers.new('s', 'SOLIDIFY').thickness = .05
    for z in (.95, -.95): lathe('ro', [(-1.28, 0), (-1.28, .15), (1.28, .15), (1.28, 0)], pa, 'x', parent=e, loc=(0, -.02, z)); [ball('kn', .13, gloss('kn', '#9a5a2b'), 16, parent=e, loc=(s * 1.36, -.02, z)) for s in (-1, 1)]
    ink, red = mat('br', '#7a4a24', .6), gloss('rx', '#e4413c'); pts = spline([(-.95, -.5), (-.6, -.1), (-.2, -.35), (.15, .0), (.5, .1)], 40)
    for i in range(0, 38, 7): a, b, c = pts[i], pts[i + 2], pts[i + 4]; tube('d', [(a[0], -.2, a[1]), (b[0], -.2, b[1]), (c[0], -.2, c[1])], .035, ink, parent=e)
    for s in (-1, 1): tube('x', [(.72 - .2, -.22, .3 - s * .2), (.72, -.22, .3), (.72 + .2, -.22, .3 + s * .2)], .06, red, parent=e)
    for x in (-.75, -.45): tube('mt', [(x - .17, -.18, .3), (x, -.19, .62), (x + .17, -.18, .3)], .035, ink, parent=e)
    return e, (14, -6, 0)
def calc():
    e = empty(); slab('b', rounded(1.5, 2.3, .2), .3, gloss('cb', '#3b4a68', rough=.35), .08, parent=e); slab('sc', rounded(1.2, .5, .08), .08, mat('lcd', '#b9d8a0', .3, coat=.8, emit=.25), .02, parent=e, loc=(0, -.15, .74)); text('7738', .44, mat('lk', '#1f3320', .5), .006, parent=e, loc=(.02, -.2, .73))
    for r in range(4):
        for c in range(4): col = '#ff8a3c' if c == 3 else '#fff6e0' if r or c else '#e4413c'; slab('k', rounded(.25, .25, .06), .12, gloss('k' + col, col, rough=.35), .03, parent=e, loc=(-.45 + .3 * c, -.18, .2 - .33 * r))
    return e, (18, 6, 6)
def shell():
    e = empty(); m = gloss('sh', '#ffb08a', rough=.22, sss=.1); m2 = gloss('sh2', '#fff0e0', rough=.3); turns, n = 2.35, 190; k = math.log(3.1) / (2 * math.pi); rings = []
    for i in range(n + 1):
        a = 2 * math.pi * turns * i / n; r = .1 * math.exp(k * a) ; w = r * .5 * (1 + .035 * math.sin(a * 11)); cx, cz = r * math.cos(a + 1.2), r * math.sin(a + 1.2); rings.append([(cx + w * math.cos(t) * math.cos(a + 1.2), w * .95 * math.sin(t), cz + w * math.cos(t) * math.sin(a + 1.2)) for t in [2 * math.pi * j / 26 for j in range(26)]])
    o = skin(rings, 's', m, parent=e); o.data.materials.append(m2)
    for p in o.data.polygons: p.material_index = 1 if (p.index // 26 // 6) % 2 else 0
    a = 2 * math.pi * turns; r = .1 * math.exp(k * a); w = r * .5; ball('in', w * .86, mat('in', '#8a3d4a', .6), 28, parent=e, loc=(r * math.cos(a + 1.2), 0, r * math.sin(a + 1.2)), scale=(1, .9, .25), rot=(0, -(a + 1.2) + math.pi / 2 - math.pi / 2, 0)); return e, (16, 0, 0)


if __name__ == '__main__':
    name, out = sys.argv[1], sys.argv[2]; W = int(sys.argv[3]) if len(sys.argv) > 3 else 420; SPP = int(sys.argv[4]) if len(sys.argv) > 4 else 32
    reset(None)
    if name in ('body', 'door'):
        camera((0, -14, 0), (0, 0, 0), ortho=5.6); light('SUN', (3, -6, 9), 2.6, (1, .97, .9), .2); light('AREA', (-4, -8, 4), 260, (.8, .93, 1), 5); light('AREA', (4, -6, -4), 90, (.35, .8, .9), 5); world(fill=(.72, .74, .78), strength=.85)
        (body if name == 'body' else door)(); render(out, W, W, SPP, True)
    else:
        e, r = globals()[name](); e.rotation_euler = (D(r[1]) if name not in ('dice', 'gem') else D(14), D(r[2]) if name not in ('dice', 'gem', 'rocket', 'key') else 0, D(r[0]) if name not in ('dice', 'gem') else D(r[2]))
        cam = camera((0, -14, 1.2), (0, 0, 0)); light('SUN', (3, -5, 9), 3.0, (1, .97, .9), .15); light('AREA', (-4, -7, 4), 240, (.85, .93, 1), 5); light('AREA', (5, 5, 5), 420, (1, .85, .6), 4); light('AREA', (0, -6, -4), 70, (.6, .8, 1), 5); world(fill=(.9, .8, .72), strength=.85)
        bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); inv = cam.matrix_world.inverted(); P = []
        for o in [e] + list(e.children_recursive):
            if o.type in ('MESH', 'CURVE', 'FONT'): ev = o.evaluated_get(dg); me = ev.to_mesh(); P += [inv @ ev.matrix_world @ v.co for v in me.vertices]; ev.to_mesh_clear()
        x0, x1, y0, y1 = min(p.x for p in P), max(p.x for p in P), min(p.y for p in P), max(p.y for p in P); cam.location = cam.matrix_world @ Vector(((x0 + x1) / 2, (y0 + y1) / 2, 0)); cam.data.type = 'ORTHO'; cam.data.ortho_scale = max(x1 - x0, y1 - y0) * 1.05
        render(out, W, W, SPP, True)
