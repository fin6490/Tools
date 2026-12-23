"""The start-screen pictures of the other dailies: connections, angle, ladder (the core five),
axiom, mathsgrid, emojialgebra, pips and chess.
render.py runs these (python render.py connections out.png 1320 64) and lends its seabed."""
import __main__ as B
from sealib import *
import sealib as S
import pals as PL

D = math.radians
FONT = '/usr/share/fonts/opentype/inter/Inter-Black.otf'
INK = '#1b1330'


def text(s, size, m, depth=.05, **k):
    """Chunky lettering standing up in x/z, facing the camera, centred on its spot."""
    cu = bpy.data.curves.new('t', 'FONT'); cu.body = s; cu.size = size; cu.align_x, cu.align_y = 'CENTER', 'CENTER'; cu.extrude = depth; cu.bevel_depth = size * .012; cu.bevel_resolution = 2
    cu.font = bpy.data.fonts.load(FONT, check_existing=True); cu.materials.append(m); r = k.pop('rot', (0, 0, 0))
    ob = bpy.data.objects.new('t', cu); bpy.context.collection.objects.link(ob); return place(ob, rot=(math.pi / 2 + r[0], r[1], r[2]), **k)
def rounded(w, h, r, n=7):
    return [(sx * (w / 2 - r) + r * math.cos(a0 + math.pi / 2 * i / n), sz * (h / 2 - r) + r * math.sin(a0 + math.pi / 2 * i / n)) for sx, sz, a0 in ((1, 1, 0), (-1, 1, math.pi / 2), (-1, -1, math.pi), (1, -1, -math.pi / 2)) for i in range(n + 1)]
def gloss(n, c, **k): return mat(n, c, k.pop('rough', .26), coat=k.pop('coat', .9), **k)
def pal(name, loc, scale, yaw=0, tilt=0):
    """One of the trophy pals, eyes open."""
    PL.OPEN.clear(); PL.SHUT.clear(); e = empty('pal'); getattr(PL, name)(e); place(e, loc=loc, scale=scale, rot=(0, D(tilt), D(yaw)))
    for o in PL.SHUT: o.hide_render = True
    return e
def bubbles(at, n, spread, size=(.04, .13)):
    m = ghost('bub', '#dff8ff', 3, .1, 1.1)
    for _ in range(n): ball('bub', S.R.uniform(*size), m, 20, loc=tuple(c + S.R.uniform(-s, s) for c, s in zip(at, spread)))
def garden(hgt, c, wide=1):
    """Coral at both sides, clear in the middle."""
    for x, y, s in [(-7.4, 3.4, 1.5), (7.6, 3.6, 1.6), (-9.5, 7, 2.6), (9.6, 8, 2.9), (3.4, 11, 1.9), (-3, 12, 2.1)]: B.rock(hgt, x, y, s, S.R.choice([c['rock'], c['rock2']]))
    for x, y, h, m in [(-7.3, 1.6, 6.2, 'kelp'), (-8.2, 2.4, 6.8, 'kelp2'), (7.5, 1.8, 5.8, 'kelp'), (8.3, 2.6, 6.6, 'kelp2')]: B.kelp(hgt, x, y, h, c[m])


def connections():
    """Four groups of four: squares, halves, shapes and primes. The last prime is on its way."""
    reset((.05, .12, .42), 5); S.FOG = (.05, .12, .42); hgt = B.bed('#d9c7a8', 1.6); c = B.coral_mats(.8); garden(hgt, c)
    B.branch(hgt, -5.6, .4, 1.0, c['pink']); B.sponge(hgt, -4.6, -.2, c['yel'], 5, .8); B.branch(hgt, 6.2, .8, 1.0, c['org']); B.anemone(hgt, -6.6, -.4, .8, c['teal'], c['vio']); B.sponge(hgt, 5.4, .9, c['teal'], 5, .9); B.star(hgt, 1.9, -1.9, .3, c['org'])
    rows = [('#ffc93c', INK, ['4', '9', '16', '25']), ('#2fce8f', '#ffffff', ['½', '0.5', '50%', '2/4']), ('#3f9bff', '#ffffff', 'octs'), ('#a45bff', '#ffffff', ['2', '3', '5', '7'])]
    wall = empty('wall', loc=(-1.15, .7, .78), rot=(D(-4), 0, D(9))); q = 1.12
    def tile(parent, col, ink, what, **k):
        t = empty('tile', parent=parent, **k); slab('t', rounded(1.02, 1.02, .2), .34, gloss('tl' + col, col), .06, parent=t); m = gloss('ink' + ink, ink, rough=.35)
        if what in 'octs' and not what.isdigit():
            n = dict(o=40, c=6, t=3, s=4)[what]; r = dict(o=.27, c=.31, t=.33, s=.36)[what]; a0 = math.pi / 4 if what == 's' else 0
            slab('shape', [(r * math.sin(2 * math.pi * i / n + a0), r * math.cos(2 * math.pi * i / n + a0) - (.06 if what == 't' else 0)) for i in range(n)], .1, m, .02, parent=t, loc=(0, -.19, 0))
        else: text(what, {1: .62, 2: .56, 3: .4}[len(what)], m, .04, parent=t, loc=(0, -.19, 0))
        return t
    for r, (col, ink, items) in enumerate(rows):
        for i, w in enumerate(items):
            z = (r - 1.5) * q
            if w == '7': continue
            tile(wall, col, ink, w, loc=((i - 1.5) * q + (S.R.uniform(-.02, .02)), S.R.uniform(-.05, .05), z), rot=(0, D(S.R.uniform(-1.5, 1.5)), 0))
    pal('lobster', (3.35, -1.5, -.42), .62, -16); tile(None, *rows[3][:2], '7', loc=(3.3, -1.7, 1.24), rot=(D(-6), D(-9), D(-8)))
    bubbles((2.3, -.6, 2.3), 9, (.5, .4, .6)); bubbles((-4.4, -.6, 1.2), 7, (.5, .4, 1.4))
    B.shoal_of(M('reef_fish'), 6, (-5.2, 3.4, 2.7), (.9, .8, .5), (.2, .27)); B.shoal_of(M('tang'), 5, (5.7, 4.2, 2.9), (.9, .8, .4), (.2, .27), -1)
    B.sealight(3.4); B.rays(.8, (.6, .7, 1)); world([(.12, (.05, .12, .42)), (.6, '#4a6fe0'), (1, '#9fc4ff')], (.35, .42, .85), .9); camera((0, -13.5, 1.15), (0, 0, .78), 42, focus=13)


def angle():
    """A giant protractor on the sand, two arms and a wedge to guess."""
    reset((.02, .3, .42), 9); S.FOG = (.02, .3, .42); hgt = B.bed('#ecd6a0', 2); c = B.coral_mats(1); garden(hgt, c)
    B.branch(hgt, -5.4, .7, 1.1, c['org']); B.branch(hgt, 5.7, .8, 1.05, c['pink']); B.brain(hgt, -4.5, -.3, .5, c['teal']); B.sponge(hgt, 6.7, .2, c['yel'], 5, .9); B.seafan(hgt, -6.6, 1.2, 1.2, c['vio']); B.star(hgt, 4.5, -1.4, .3, c['org'])
    e = empty('pro', loc=(-.1, .5, -1.36), rot=(D(-5), 0, D(-5))); R0, R1 = 2.3, 3.6; arc = lambda r, a, b, n: [(r * math.cos(D(a + (b - a) * i / n)), r * math.sin(D(a + (b - a) * i / n))) for i in range(n + 1)]
    slab('body', arc(R1, 0, 180, 60) + arc(R0, 180, 0, 48), .26, gloss('ptr', '#25c9bd', rough=.18), .05, parent=e); brass = mat('brass', '#f3c14b', .22, metal=.85, coat=.5); ink = gloss('in', '#0d3f4a')
    for r in (R0, R1): tube('rim', [(x, -.02, z) for x, z in arc(r, 0, 180, 40)], .085, brass, parent=e)
    slab('base', rounded(2 * R1 + .1, .34, .16), .3, brass, .05, parent=e, loc=(0, 0, -.1))
    for a in range(10, 180, 10):
        big = a % 30 == 0; r2, r3 = R1 - .12, R1 - (.5 if big else .3); slab('tick', [(r3, -.03), (r2, -.03), (r2, .03), (r3, .03)], .06, ink, .008, parent=e, loc=(0, -.15, 0), rot=(0, -D(a), 0))
        if big: text(str(a), .46, ink, .03, parent=e, loc=((R0 + .5) * math.cos(D(a)), -.15, (R0 + .5) * math.sin(D(a))), rot=(0, D(a - 90) * -1, 0))
    A = 45; wedge = mat('wedge', '#ffd84a', .4, emit=.55); slab('wedge', [(0, 0)] + arc(1.55, 0, A, 24), .1, wedge, .02, parent=e, loc=(0, -.12, .06)); text('?', .86, gloss('q', '#c2352f'), .06, parent=e, loc=(.98 * math.cos(D(A / 2)), -.22, .98 * math.sin(D(A / 2)) + .06))
    arm = gloss('arm', '#ff5a4e'); L = 4.1
    for a in (0, A): slab('arm', [(0, -.12), (L - .3, -.12), (L, 0), (L - .3, .12), (0, .12)], .2, arm, .05, parent=e, loc=(0, -.3, .06), rot=(0, -D(a), 0))
    ball('pin', .24, brass, 40, parent=e, loc=(0, -.42, .06), scale=(1, .6, 1))
    pal('turtle', (-4.05, -1.6, .95), .6, 40, -8); pal('crab', (4.1, -1.9, -.98), .46, -14); bubbles((-3.2, -.9, 2), 9, (.6, .4, .8))
    B.shoal_of(M('tang'), 5, (-5.3, 4, 3.05), (.8, .8, .4), (.22, .29)); B.shoal_of(M('reef_fish'), 5, (5.6, 3.6, 2.5), (.9, .8, .6), (.2, .28), -1)
    B.sealight(3.7); B.rays(.8, (.7, 1, .9)); world([(.12, (.02, .3, .42)), (.6, '#1aa7c8'), (1, '#9af0e6')], (.2, .6, .72), 1); camera((0, -13.5, 1.15), (0, 0, .78), 42, focus=13)


def ladder():
    """Eleven steps from the 90% question up to the 1%."""
    reset((.02, .13, .36), 4); S.FOG = (.02, .13, .36); hgt = B.bed('#cdb98c', 1.5); c = B.coral_mats(.7); garden(hgt, c)
    steps = [90, 80, 70, 60, 50, 40, 30, 20, 10, 5, 1]; cols = ['#1fae9b', '#22b9a0', '#2cc39a', '#4bcb86', '#86cf5e', '#c6cf45', '#f2c437', '#ffac35', '#ff8a3a', '#ff6448', '#ffd54a']
    w = 1.0; root = empty('stairs', loc=(-.1, .9, 0), rot=(0, 0, D(-7))); top = lambda i: -1.2 + i * .315
    for i, (p, col) in enumerate(zip(steps, cols)):
        x = (i - 5) * w; z1 = top(i); h = z1 + 3; m = mat('gold', col, .24, metal=.25, coat=1) if p == 1 else gloss('st' + col, col); slab('step', rounded(w - .05, h, .12), 1.5, m, .06, parent=root, loc=(x, 0, z1 - h / 2))
        text(f'{p}%', .37 if p > 9 else .5, gloss('w', INK if p == 1 else '#ffffff', rough=.35), .04, parent=root, loc=(x, -.8, z1 - .36))
    # the prize: a pearl in an open shell on the 1% step
    x = 5 * w; pearl = mat('pearl', '#fff6fb', .12, coat=1, sss=.2, emit=.25); sh = gloss('shell', '#ff9ec4'); z = top(10); ball('pearl', .36, pearl, 48, parent=root, loc=(x, -.3, z + .42))
    fan = [(math.sin(D(a)) * r, math.cos(D(a)) * r) for a, r in [(-150, .3)] + [(a, .74 if i % 2 else .64) for i, a in enumerate(range(-100, 101, 20))] + [(150, .3)]]; fin('sh', fan, .12, sh, .05, parent=root, loc=(x, .12, z + .52), rot=(D(-14), 0, 0)); lathe('dish', [(0, 0), (.02, .5), (.16, .66), (.2, .6), (.1, 0)], sh, 'z', parent=root, loc=(x, -.25, z))
    for a in (0, 45, 135, 180, 225, 315): PL.sparkle(root, (x + 1.0 * math.cos(D(a)), -.5, z + .55 + .85 * math.sin(D(a))), .1 if a % 90 else .16)
    pal('crab', (-1.12, -.15, top(4) + .44), .46, -14); pal('octopus', (1.93, -.1, top(7) + .46), .38, -10); pal('seahorse', (-4.5, -1, 1.3), .5, 60)
    B.branch(hgt, -6.1, -.3, 1.0, c['pink']); B.sponge(hgt, 6.6, -.4, c['teal'], 5, .8); bubbles((-3.4, -.9, 1.8), 10, (.7, .4, 1)); bubbles((1.2, -.8, 2.4), 6, (.7, .3, .5))
    B.shoal_of(M('reef_fish'), 7, (-1.6, 5, 3), (1.6, .8, .5), (.2, .28))
    B.sealight(3.4); B.rays(1.1, (.6, .9, 1)); world([(.12, (.02, .13, .36)), (.6, '#1f7fd4'), (1, '#8fe4ff')], (.2, .42, .8), .95); camera((0, -13.5, 1.15), (0, 0, .78), 42, focus=13)



def scene(fog, seed, sand, caustic, coral, sky, fill, key=3.5, ray=(.7, .9, 1), k=.9):
    """Seabed, coral at both sides, sunlight and the usual camera. Returns (height map, coral colours)."""
    reset(fog, seed); S.FOG = fog; hgt = B.bed(sand, caustic); c = B.coral_mats(coral); garden(hgt, c)
    B.sealight(key); B.rays(k, ray); world(sky, fill, .95); camera((0, -13.5, 1.15), (0, 0, .78), 42, focus=13); return hgt, c
def block(parent, w, h, col, what='', size=.5, ink=INK, th=.32, **k):
    """A glossy tile with chunky writing on it."""
    t = empty('block', parent=parent, **k); slab('t', rounded(w, h, min(w, h) * .2), th, gloss('bk' + col, col, **(dict(rough=.6, coat=.1) if col == INK else {})), .06, parent=t)
    if what: text(what, size, gloss('ink' + ink, ink, rough=.6, coat=.1), .035, parent=t, loc=(0, -th / 2 - .02, 0))
    return t
def gap(parent, w, h, col='#ffd84a', fill=True, **k):
    """A glowing dashed frame: something goes here."""
    e = empty('gap', parent=parent, **k); m = mat('gap', col, .4, emit=1.1); P = rounded(w, h, min(w, h) * .2, 6); L = [0]
    for a, b in zip(P, P[1:] + P[:1]): L.append(L[-1] + math.dist(a, b))
    def at(d):
        d %= L[-1]; i = max(j for j in range(len(P)) if L[j] <= d + 1e-9); a, b = P[i], P[(i + 1) % len(P)]; u = (d - L[i]) / max(1e-6, L[i + 1] - L[i]); return (a[0] + (b[0] - a[0]) * u, 0, a[1] + (b[1] - a[1]) * u)
    n = 12
    for i in range(n): d0 = L[-1] * i / n; tube('dash', [at(d0 + L[-1] / n * .62 * q / 6) for q in range(7)], .045, m, parent=e)
    if fill: slab('glow', P, .05, mat('glow', col, .6, emit=.18), .02, parent=e, loc=(0, .1, 0)); return e


def axiom():
    """A crossword of sums that all come true: 6 × 4 = 24, 24 ÷ 3 = 8, 6 + 2 = 8 and 8 × 1 = 8."""
    hgt, c = scene((.13, .08, .36), 6, '#d8c3c0', 1.5, .8, [(.12, (.13, .08, .36)), (.6, '#7a5be0'), (1, '#d3b6ff')], (.5, .4, .85), ray=(.8, .7, 1))
    B.branch(hgt, -5.7, .3, 1.0, c['org']); B.sponge(hgt, -4.8, -.4, c['teal'], 5, .8); B.seafan(hgt, 6.4, 1, 1.1, c['pink']); B.anemone(hgt, 6.6, -.4, .75, c['yel'], c['pink']); B.star(hgt, 2.2, -1.9, .3, c['yel'])
    w = empty('wall', loc=(-1.0, .7, .82), rot=(D(-4), 0, D(8))); q = .95; at = lambda r, k: ((k - 2) * q, 0, (2 - r) * q); NUM, OP = ('#fff3dc', INK), ('#35d6c0', '#073f3a')
    for r, k, t in [(0, 0, '6'), (0, 1, '×'), (0, 3, '='), (0, 4, '24'), (1, 0, '+'), (2, 0, '2'), (3, 0, '='), (4, 0, '8'), (1, 4, '÷'), (2, 4, '3'), (3, 4, '='), (4, 4, '8'), (4, 1, '×'), (4, 2, '1'), (4, 3, '=')]:
        col, ink = NUM if t.isdigit() else OP; x, _, z = at(r, k); block(w, .86, .86, col, t, .5 if len(t) > 1 else .6, ink, loc=(x, S.R.uniform(-.05, .05), z), rot=(0, D(S.R.uniform(-1.5, 1.5)), 0))
    gap(w, .84, .84, loc=at(0, 2)); pal('octopus', (3.5, -1.5, -.4), .74, -14); block(None, .92, .92, *NUM[:1], '4', .64, NUM[1], loc=(3.45, -1.7, 1.42), rot=(D(-6), D(-9), D(-8)))
    pal('narwhal', (-4.75, .2, 2.15), .4, 34, -6); pal('clownfish', (-1.0, .9, .86), .56, 28, -6); bubbles((-.2, .4, 1.5), 4, (.2, .2, .3), (.04, .09)); bubbles((2.2, -.6, 2.6), 9, (.5, .4, .5)); bubbles((-4.3, -.6, .6), 7, (.4, .4, .7)); B.shoal_of(M('tang'), 5, (5.6, 4.2, 2.9), (.9, .8, .4), (.2, .27), -1)


def mathsgrid():
    """Three rules across, three down, and one square left to fill."""
    hgt, c = scene((.02, .24, .2), 8, '#e2d6a2', 1.7, .9, [(.12, (.02, .24, .2)), (.6, '#17a47c'), (1, '#b3f2b4')], (.2, .6, .5), ray=(.8, 1, .75))
    B.branch(hgt, -5.8, .4, 1.0, c['pink']); B.brain(hgt, -4.9, -.4, .45, c['yel']); B.branch(hgt, 6.3, .8, 1.0, c['vio']); B.sponge(hgt, 5.5, .6, c['org'], 5, .85); B.star(hgt, 2.0, -1.9, .3, c['pink'])
    w = empty('wall', loc=(-1.1, .7, .8), rot=(D(-4), 0, D(8))); X, Z = [-1.75, .02, 1.32, 2.62], [1.86, .72, -.45, -1.62]
    for x, t in zip(X[1:], ['Even', 'Prime', 'Square']): block(w, 1.22, .74, '#ff6a4d', t, .29, '#ffffff', loc=(x, 0, Z[0]))
    for z, t in zip(Z[1:], ['Multiple\nof 5', 'Less\nthan 20', 'Two\ndigits']): block(w, 1.86, 1.04, '#3f8dff', t, .33, '#ffffff', loc=(X[0] - .2, 0, z))
    for r, row in enumerate([['10', '5', '25'], ['8', '13', '16'], ['48', '37', '']]):
        for k, t in enumerate(row):
            l = (X[k + 1], S.R.uniform(-.05, .05), Z[r + 1])
            if t: block(w, 1.16, 1.06, '#fff3dc', t, .58, INK, loc=l, rot=(0, D(S.R.uniform(-1.2, 1.2)), 0))
            else: gap(w, 1.14, 1.04, loc=l)
    pal('penguin', (3.75, -1.5, -.42), .66, -14); block(None, 1.12, 1.02, '#ffd23f', '64', .58, INK, loc=(3.7, -1.7, 1.3), rot=(D(-6), D(-8), D(-8)))
    pal('puffer', (-5.0, -.2, 2.2), .4, 32, -8); bubbles((2.6, -.6, 2.8), 8, (.4, .4, .4)); bubbles((-4.6, -.6, 1.0), 6, (.3, .4, .5)); B.shoal_of(M('reef_fish'), 6, (5.7, 4, 2.9), (.9, .8, .4), (.2, .27), -1)


# ---------------- fruit ----------------
def leaf(e, m, loc, rot=(0, 0, 0), k=1): return place(fin('leaf', [(0, 0), (.16 * k, .11 * k), (.38 * k, .06 * k), (.2 * k, -.06 * k)], .035, m, .012), e, loc, rot)
def apple(e):
    lathe('ap', spline([(-.4, 0), (-.46, .15), (-.4, .32), (-.14, .49), (.14, .5), (.33, .4), (.4, .24), (.35, .1), (.24, 0)], 48), gloss('ap', '#f0323c', rough=.16, sss=.08, grad=[(-.45, '#ff8a4a'), (-.1, '#f0323c'), (.42, '#c91f33')]), 'z', parent=e)
    tube('st', [(0, 0, .26), (.02, 0, .44), (.08, 0, .6)], .035, mat('st', '#7a4a24', .6), parent=e); leaf(e, gloss('lf', '#49c04a'), (.05, -.02, .46), (0, D(-18), 0))
def lemon(e):
    b = empty('l', parent=e, rot=(0, D(-24), D(-12))); lathe('le', spline([(-.6, 0), (-.56, .07), (-.45, .15), (-.24, .35), (0, .42), (.24, .35), (.44, .16), (.54, .09), (.58, 0)], 56), gloss('le', '#ffd92e', rough=.3, sss=.1, bump=(26, .12), grad=[(-.42, '#ffb41f'), (.1, '#ffd92e'), (.42, '#ffee7a')]), 'x', parent=b); leaf(b, gloss('lf', '#49c04a'), (.44, -.05, .1), (0, D(-50), 0))
def orange(e, r=.46):
    ball('or', r, gloss('or', '#ff9420', rough=.32, sss=.1, bump=(30, .14), grad=[(-r, '#f56a12'), (0, '#ff9420'), (r, '#ffb84d')]), 48, parent=e); ball('nb', .06, mat('nb', '#4c8a3a', .6), 14, parent=e, loc=(0, 0, r * .98), scale=(1, 1, .5)); leaf(e, gloss('lf', '#49c04a'), (0, -.03, r * .98), (0, D(-24), 0), 1.05)


def emojialgebra():
    """Apples are 5, lemons are 3, and the last line is for you: 3 + 3 + 5."""
    hgt, c = scene((.03, .33, .42), 12, '#f2dda6', 2, 1, [(.12, (.03, .33, .42)), (.6, '#22b5cf'), (1, '#c9f7e4')], (.25, .62, .72), 3.8, (.8, 1, .85))
    B.branch(hgt, -6.0, .5, 1.0, c['vio']); B.sponge(hgt, 5.9, .4, c['yel'], 5, .85); B.branch(hgt, 6.7, .8, 1.0, c['pink']); B.anemone(hgt, -5.6, -.6, .7, c['pink'], c['yel']); B.star(hgt, 2.3, -1.9, .3, c['org'])
    b = empty('board', loc=(-1.0, .8, .8), rot=(D(-4), 0, D(7))); W, H = 7.0, 4.5; slab('slate', rounded(W, H, .4), .3, mat('slate', '#14466b', .55, coat=.3), .06, parent=b); brass = mat('brass', '#f3c14b', .22, metal=.85, coat=.5)
    P = rounded(W, H, .4); tube('rim', [(x, -.12, z) for x, z in P + P[:2]], .1, brass, parent=b); w, y = gloss('w', '#ffffff', rough=.35), mat('y', '#ffd84a', .35, emit=.5, coat=.8)
    F = dict(a=apple, l=lemon); X = [-2.75, -1.95, -1.15, -.35, .45, 1.3, 2.3]
    for z, row in [(1.4, 'a+a=10'), (.08, 'a+l=8'), (-1.42, 'l+l+a=?')]:
        f, n = row.split('='); its = list(f) + ['=', n]; xs = X[7 - len(its):] if len(its) == 7 else X[1:4] + [1.3, 2.3]
        if len(its) == 5: xs = [-1.95, -1.0, -.05, 1.0, 2.1]
        for x, t in zip(xs, its):
            if t in F: e = empty('f', parent=b, loc=(x, -.55, z - .04), scale=1.02); F[t](e)
            else: text(t, .78 if t not in '+=' else .66, y if t == '?' else w, .07, parent=b, loc=(x, -.28, z))
    tube('ln', [(-3.1, -.2, -.66), (3.1, -.2, -.66)], .03, mat('ln', '#7fb8dc', .5), parent=b)
    s = pal('seal', (4.1, -1.4, -.45), .72, -16)
    for o in list(s.children_recursive):
        if o.name.startswith('bb'): o.hide_render = True
    orange(empty('f', parent=s, loc=(0, -.45, 1.76), rot=(0, D(-10), 0)), .5); bubbles((3.0, -.6, 2.4), 8, (.3, .4, .5)); bubbles((-5.0, -.8, .9), 8, (.3, .4, .8)); B.shoal_of(M('tang'), 5, (5.8, 4, 2.9), (.8, .8, .4), (.2, .27), -1); B.shoal_of(M('reef_fish'), 4, (-6.0, 3.4, 2.6), (.6, .8, .5), (.2, .27))


def pips():
    """Four regions, all true: 5+4+3 = 12, less than 5, all the same, and an odd total."""
    hgt, c = scene((.22, .07, .3), 10, '#e3c6b4', 1.5, .8, [(.12, (.22, .07, .3)), (.6, '#c45bb8'), (1, '#ffc9c2')], (.7, .4, .7), ray=(1, .75, .8))
    B.branch(hgt, -5.9, .3, 1.0, c['yel']); B.sponge(hgt, -5.0, -.4, c['pink'], 5, .8); B.branch(hgt, 6.4, .9, 1.0, c['org']); B.brain(hgt, 5.6, .1, .5, c['teal']); B.star(hgt, 2.4, -1.9, .3, c['yel'])
    w = empty('wall', loc=(-1.05, .7, .8), rot=(D(-4), 0, D(8))); q = 1.36; at = lambda r, k: ((k - 1.5) * q, (1 - r) * q); COL = dict(A='#ff7a4d', B='#2f9bff', C='#9a5bff', D='#23c98e'); ink = gloss('pip', '#1b1330', rough=.2); bone = gloss('bone', '#fffaf0', rough=.2)
    MAP = ['AABB', 'ACCB', 'DDCB']
    for r, row in enumerate(MAP):
        for k, a in enumerate(row):
            x, z = at(r, k); same = lambda rr, kk: 0 <= rr < 3 and 0 <= kk < 4 and MAP[rr][kk] == a; m = gloss('rg' + a, COL[a]); slab('sq', rounded(q - .1, q - .1, .16), .3, m, .05, parent=w, loc=(x, .12, z))
            if same(r, k + 1): slab('br', rounded(.3, .8, .05), .3, m, .05, parent=w, loc=(x + q / 2, .12, z))
            if same(r + 1, k): slab('br', rounded(.8, .3, .05), .3, m, .05, parent=w, loc=(x, .12, z - q / 2))
    SP = {0: [], 1: [(0, 0)], 2: [(-1, 1), (1, -1)], 3: [(-1, 1), (0, 0), (1, -1)], 4: [(-1, 1), (1, 1), (-1, -1), (1, -1)], 5: [(-1, 1), (1, 1), (0, 0), (-1, -1), (1, -1)], 6: [(-1, 1), (0, 1), (1, 1), (-1, -1), (0, -1), (1, -1)]}
    def domino(parent, a, b, **k):
        e = empty('dom', parent=parent, **k); slab('d', rounded(2 * q - .34, q - .34, .2), .26, bone, .06, parent=e); slab('dv', [(-.018, -.4), (.018, -.4), (.018, .4), (-.018, .4)], .02, ink, .004, parent=e, loc=(0, -.13, 0))
        for n, x in ((a, -q / 2 + .03), (b, q / 2 - .03)):
            for u, v in SP[n]: ball('p', .095, ink, 20, parent=e, loc=(x + u * .27, -.13, v * .27), scale=(1, .35, 1))
        return e
    for r, k, a, b in [(0, 0, 5, 4), (0, 2, 1, 1), (1, 0, 3, 6), (1, 2, 6, 2), (2, 0, 3, 4)]: x, z = at(r, k); domino(w, a, b, loc=(x + q / 2, -.17 + S.R.uniform(-.03, .03), z), rot=(0, D(S.R.uniform(-1, 1)), 0))
    x, z = at(2, 2); gap(w, 2 * q - .4, q - .4, fill=False, loc=(x + q / 2, -.1, z)); text('?', .8, mat('qm', '#ffd84a', .35, emit=.6), .06, parent=w, loc=(x + q / 2, -.14, z))
    for r, k, t, wd in [(0, 0, '=12', .74), (0, 2, '<5', .6), (1, 1, 'same', .84), (2, 0, 'odd', .7)]:
        x, z = at(r, k); block(w, wd, .32, INK, t, .25, '#ffffff', .12, loc=(x - q / 2 + wd / 2 + .06, -.36, z + q / 2 + .01))
    pal('starfish', (4.0, -1.5, -.35), .74, -14); domino(None, 6, 0, loc=(3.85, -1.75, 1.32), rot=(D(-6), D(-10), D(-8))).scale = (.86,) * 3
    pal('jellyfish', (-5.1, -.2, 2.1), .42, 26); bubbles((2.9, -.6, 2.7), 8, (.4, .4, .4)); bubbles((-4.7, -.7, .6), 6, (.3, .4, .5)); B.shoal_of(M('reef_fish'), 6, (5.8, 4, 2.9), (.8, .8, .4), (.2, .27), -1)


# ---------------- chess ----------------
BASE = [(0, 0), (0, .33), (.07, .34), (.11, .3), (.15, .3), (.2, .23)]
def turned(e, m, top): return lathe('pc', spline(BASE + top, 90), m, 'z', seg=48, parent=e)
def pawn(e, m): turned(e, m, [(.34, .13), (.46, .11), (.5, .19), (.54, .11)]); ball('hd', .185, m, 36, parent=e, loc=(0, 0, .68))
def rook(e, m):
    turned(e, m, [(.4, .17), (.66, .16), (.72, .25), (.86, .25), (.86, .16), (.8, 0)])
    for i in range(6): a = math.pi / 3 * i + .5; slab('bt', rounded(.13, .15, .02), .1, m, .015, parent=e, loc=(.2 * math.cos(a), .2 * math.sin(a), .92), rot=(0, 0, a + math.pi / 2))
def king(e, m): turned(e, m, [(.45, .15), (.82, .12), (.88, .24), (.93, .13), (1.02, .17), (1.2, .24), (1.26, .16), (1.3, 0)]); slab('x', [(-.04, 0), (.04, 0), (.04, .12), (.13, .12), (.13, .2), (.04, .2), (.04, .31), (-.04, .31), (-.04, .2), (-.13, .2), (-.13, .12), (-.04, .12)], .08, m, .015, parent=e, loc=(0, 0, 1.27))
def queen(e, m):
    turned(e, m, [(.45, .15), (.78, .11), (.84, .23), (.89, .12), (1.02, .18), (1.16, .27), (1.13, .16), (1.12, 0)]); ball('t', .08, m, 24, parent=e, loc=(0, 0, 1.22))
    for i in range(8): a = math.pi / 4 * i; ball('t', .055, m, 18, parent=e, loc=(.25 * math.cos(a), .25 * math.sin(a), 1.19))
def bishop(e, m): turned(e, m, [(.42, .13), (.66, .1), (.7, .2), (.75, .11), (.84, .18), (.95, .16), (1.08, .05), (1.1, 0)]); ball('t', .05, m, 18, parent=e, loc=(0, 0, 1.14))
def knight(e, m):
    turned(e, m, [(.25, .2), (.27, 0)]); fin('hs', [(-.24, .22), (.25, .22), (.3, .5), (.26, .8), (.1, 1.02), (.02, 1.14), (-.05, .98), (-.22, .88), (-.44, .66), (-.4, .54), (-.26, .56), (-.06, .6), (-.18, .4)], .26, m, .09, parent=e)
    for s in (-1, 1): ball('ey', .035, mat('ey', '#ffd84a', .3, emit=.6), 14, parent=e, loc=(-.13, s * .125, .82))


def chess():
    """White's knight can hop to c7 and hit the king and the rook at once."""
    hgt, c = scene((.02, .09, .26), 7, '#c9bb9b', 1.5, .7, [(.12, (.02, .09, .26)), (.6, '#1c5fc0'), (1, '#8fd0ff')], (.2, .36, .74), 2.7, (.6, .85, 1))
    B.sponge(hgt, -5.4, -.6, c['yel'], 5, .7); B.branch(hgt, -6.3, .8, 1.0, c['pink']); B.sponge(hgt, 6.6, .8, c['org'], 5, .9); B.anemone(hgt, -6.8, -.2, .8, c['vio'], c['pink'])
    b = empty('board', loc=(-.15, .75, .62), rot=(D(35), 0, D(-7)), scale=.86); q = .8; at = lambda f, r: ((f - 3.5) * q, (r - 3.5) * q); cols = [gloss('dk', '#2a86b8', rough=.3), gloss('lt', '#ecd9b0', rough=.35)]; brass = mat('brass', '#f3c14b', .22, metal=.85, coat=.5)
    slab('fr', rounded(8 * q + .6, 8 * q + .6, .3), .34, gloss('fr', '#123a63'), .07, parent=b, loc=(0, 0, -.2), rot=(D(90), 0, 0)); P = rounded(8 * q + .12, 8 * q + .12, .08); tube('rm', [(x, y, 0) for x, y in P + P[:2]], .05, brass, parent=b)
    glow = mat('glow', '#ffd84a', .4, emit=.75)
    for f in range(8):
        for r in range(8): x, y = at(f, r); slab('sq', rounded(q - .015, q - .015, .03), .12, glow if (f, r) in ((3, 4), (2, 6)) else cols[(f + r) % 2], .015, parent=b, loc=(x, y, -.02), rot=(D(90), 0, 0))
    W, K = gloss('W', '#f7e9cf', rough=.22, sss=.06), gloss('K', '#2b2350', rough=.14)
    def put(kind, m, f, r, yaw=0, k=.98): e = empty('p', parent=b, loc=(*at(f, r), .05), rot=(0, 0, D(yaw)), scale=k); kind(e, m); return e
    for kind, m, L in [(pawn, W, [(0, 1), (1, 1), (5, 1), (6, 1), (7, 1), (4, 3)]), (pawn, K, [(0, 5), (1, 6), (5, 6), (6, 6), (7, 6), (4, 4)]), (rook, W, [(0, 0), (5, 0)]), (rook, K, [(0, 7), (7, 7)]), (king, W, [(6, 0)]), (king, K, [(4, 7)]), (bishop, W, [(2, 3)]), (bishop, K, [(5, 5)]), (queen, W, [(3, 0)])]:
        for f, r in L: put(kind, m, f, r)
    put(knight, W, 3, 4, 8, 1.18); X, Y = at(2, 6)
    for u, v, r in ((-.16, .5, .15), (.2, .78, .1), (-.3, .9, .08)): PL.sparkle(b, (X + u, Y, v), r)
    pal('seahorse', (-4.75, -1.0, .75), .72, 38, -4); pal('penguin', (4.3, -1.6, -.42), .66, -24); bubbles((-3.8, -.9, 2.6), 8, (.4, .4, .5)); bubbles((4.0, -.8, 2.2), 7, (.5, .4, .6)); B.shoal_of(M('tang'), 5, (5.6, 4.4, 3.0), (.9, .8, .35), (.2, .27), -1)


def M(n): import models; return getattr(models, n)
