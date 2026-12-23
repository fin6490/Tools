"""The start-screen pictures of the other three core dailies: connections, angle, ladder.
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


def M(n): import models; return getattr(models, n)
