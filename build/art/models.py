"""The things in the sea. Swimmers face left (-x) except the submarine."""
from sealib import *
import sealib as S


def submarine():
    paint = mat('paint', '#ffb51c', .3, coat=1, bump=(7, .012), grad=[(-1.3, '#0d6f78'), (-.52, '#129aa0'), (-.515, '#fff0c8'), (-.43, '#fff0c8'), (-.425, '#ff9f0f'), (.3, '#ffb820'), (1.3, '#ffcf3f')], caustic=.8)
    yellow, brass, dark = mat('yellow', '#ffb820', .3, coat=1, caustic=.8), mat('brass', '#d99a35', .24, 1), mat('dark', '#3a2f3f', .45, .3)
    orange = mat('orange', '#ee6a1c', .32, coat=1, caustic=.6); s = empty('sub'); k = dict(parent=s)
    prof = []
    for i in range(61):
        x = -2.35 + 4.75 * i / 60
        r = 1.22 * math.sqrt(max(0, 1 - ((x - .9) / 1.5) ** 2.3)) if x > .9 else 1.22 * (1 - ((-.4 - x) / 1.95) ** 2 * .72) if x < -.4 else 1.22
        prof.append((x, r))
    lathe('hull', prof, paint, seg=96, **k)
    for x in (-1.25, 1.02):
        r = next(q for a, q in prof if a >= x); torus('band', r + .004, .035, brass, loc=(x, 0, 0), **k)
        for i in range(26): a = 2 * math.pi * i / 26; ball('rivet', .034, brass, 10, loc=(x + (.11 if x < 0 else -.11), (r + .012) * math.cos(a), (r + .012) * math.sin(a)), **k)
    # the porthole: the page draws your pal here
    P = (.12, -1.06, .08)
    torus('ring', .66, .13, brass, 'y', loc=(P[0], P[1] - .12, P[2]), **k); torus('ring2', .55, .045, dark, 'y', loc=(P[0], P[1] - .18, P[2]), **k)
    lathe('cabin', [(-.175, 0), (-.175, .57)], mat('inside', '#0b3f73', .6, emit=.35), 'y', loc=P, **k)
    for i in range(10): a = 2 * math.pi * i / 10 + .3; ball('bolt', .05, brass, 12, loc=(P[0] + .67 * math.cos(a), P[1] - .245, P[2] + .67 * math.sin(a)), **k)
    q = dict(loc=(1.5, -1.12, .2), rot=(0, 0, .3), **k); torus('ringb', .25, .06, brass, 'y', **q); lathe('cab2', [(-.03, 0), (-.03, .24)], mat('win', '#ffd98a', emit=1.6), 'y', **q)
    # tower, hatch, periscope
    t = dict(loc=(.05, 0, 0), scale=(1.12, .8, 1), **k); lathe('tower', [(.95, .74), (1.25, .69), (1.62, .63), (1.73, .55), (1.77, .4), (1.78, 0)], yellow, 'z', **t)
    torus('collar', .73, .05, brass, 'z', loc=(.05, 0, 1.1), scale=(1.12, .8, 1), **k); lathe('hatch', [(1.77, .34), (1.86, .33), (1.9, .25), (1.91, 0)], brass, 'z', loc=(-.12, 0, 0), **k)
    tube('peri', [(.5, 0, 1.6), (.5, 0, 1.95), (.5, 0, 2.2), (.55, 0, 2.31), (.72, 0, 2.32), (.92, 0, 2.32)], .075, brass, **k); lathe('lens', [(0, 0), (0, .125), (.17, .14), (.18, .1), (.15, 0)], dark, loc=(.88, 0, 2.32), **k)
    # tail
    F = [(0, 0), (-1.0, .62), (-1.28, .6), (-1.18, 0)]
    slab('ft', F, .13, orange, .05, loc=(-1.35, 0, .62), **k); slab('fb', [(x, -z) for x, z in F][::-1], .13, orange, .05, loc=(-1.35, 0, -.62), **k); slab('fs', F, .13, orange, .05, loc=(-1.35, -.55, -.1), rot=(math.radians(78), 0, 0), **k)
    torus('shroud', .62, .07, orange, loc=(-2.72, 0, 0), scale=(2.2, 1, 1), **k); lathe('hub', [(-2.95, 0), (-2.9, .1), (-2.7, .15), (-2.3, .17)], brass, **k)
    for i in range(4):
        b = slab('blade', [(-.13, .1), (-.2, .5), (0, .58), (.2, .5), (.13, .1)], .035, brass, .015, loc=(-2.74, 0, 0), rot=(i * math.pi / 2 + .5, 0, 0), **k); b.data.transform(Matrix.Rotation(math.radians(58), 4, 'Z'))
    # lamp and skids
    lathe('lampb', [(2.18, 0), (2.2, .2), (2.36, .27), (2.56, .31), (2.6, .27)], dark, loc=(0, -.3, -.3), **k); lathe('lampg', [(2.565, .265), (2.6, .2), (2.62, 0)], mat('lamp', '#fff3c0', emit=14, fog=False), loc=(0, -.3, -.3), **k)
    for y in (-.72, .72):
        tube('skid', [(-1.35, y, -1.5), (-1.15, y, -1.62), (0, y, -1.64), (1.15, y, -1.62), (1.4, y, -1.48)], .075, dark, **k)
        for x in (-.75, .75): tube('leg', [(x, y * .8, -.95), (x, y * .95, -1.3), (x, y, -1.62)], .055, dark, **k)
    s['marks'] = 1
    return s, {'port': (P[0], P[1] - .2, P[2]), 'portR': (P[0] + .55, P[1] - .2, P[2]), 'lamp': (2.6, -.3, -.3)}


def reef_fish(col='#ff8a1f', deep='#e2560c', belly='#ffd9a0', **k):
    e = empty('fish', **k)
    body = mat('fb', col, .3, coat=.8, grad=[(-.5, belly), (-.16, belly), (.02, col), (.3, col), (.55, deep)]); fm = mat('ff', deep, .35, coat=.6)
    loft('body', [(-1.02, -.02, 0, 0), (-.93, -.02, .16, .1), (-.6, 0, .42, .24), (-.1, .02, .56, .29), (.45, .02, .4, .2), (.85, .02, .17, .09), (1.0, .02, .12, .05)], body, parent=e)
    fin('tail', [(.86, .02), (1.15, .3), (1.52, .56), (1.42, .2), (1.36, .02), (1.42, -.18), (1.5, -.5), (1.15, -.26)], .08, fm, parent=e)
    fin('dors', [(-.42, .44), (-.2, .82), (.2, .86), (.52, .62), (.6, .3), (0, .4)], .07, fm, parent=e); fin('anal', [(.05, -.42), (.3, -.76), (.6, -.6), (.6, -.26)], .07, fm, parent=e)
    fin('pec', [(-.2, .06), (.16, .16), (.32, -.06), (.12, -.24), (-.14, -.14)], .05, fm, parent=e, loc=(-.02, -.28, -.08), rot=(.25, 0, -.35))
    eye((-.62, -.21, .12), .15, e); return e


def tang(body='#2f86ff', stripe='#ffd23f', **k):
    e = empty('tang', **k); b = mat('tb', body, .3, coat=.8); y = mat('ty', stripe, .3, coat=.8)
    loft('b', [(-1.0, -.08, 0, 0), (-.9, -.06, .14, .08), (-.55, 0, .52, .18), (0, .02, .72, .22), (.5, .02, .5, .15), (.82, .02, .14, .06), (.95, .02, .12, .04)], b, parent=e)
    fin('t', [(.84, .02), (1.1, .3), (1.42, .54), (1.3, .02), (1.42, -.5), (1.1, -.26)], .07, y, parent=e); fin('d', [(-.4, .56), (-.05, .92), (.5, .72), (.7, .3), (.1, .5)], .06, y, parent=e); fin('a', [(-.1, -.6), (.2, -.9), (.6, -.6), (.68, -.26), (.2, -.5)], .06, y, parent=e)
    fin('p', [(-.15, .08), (.2, .16), (.3, -.06), (0, -.16)], .04, y, parent=e, loc=(-.1, -.2, -.05), rot=(.2, 0, -.35)); eye((-.6, -.14, .14), .13, e); return e


def turtle(**k):
    e = empty('turtle', **k)
    shell = mat('shell', '#7f9a2f', .35, coat=.7, grad=[(0, '#5c6d1f'), (.35, '#8aa83a'), (.7, '#b9c65a')], cells=(1.9, '#3d4a16')); skinm = mat('skin', '#5fae7a', .5, spots=(6, '#2f7a55', .33)); pale = mat('pale', '#f0dfa8', .5)
    n = 26; skin([[(1.18 * math.sin(math.pi / 2 * i / n) * math.cos(a) * (1.08 if math.cos(a) > 0 else 1), .92 * math.sin(math.pi / 2 * i / n) * math.sin(a), .66 * max(0, math.cos(math.pi / 2 * i / n)) ** .8) for a in [2 * math.pi * j / 64 for j in range(64)]] for i in range(n + 1)], 'shell', shell, parent=e)
    lathe('rim', [(-.12, .3), (-.14, 1.0), (-.03, 1.1), (.05, 1.06), (.04, .9)], mat('rim', '#6d7f26', .4, coat=.6), 'z', scale=(1.1, .86, 1), parent=e); lathe('belly', [(-.3, 0), (-.27, .5), (-.13, .98)], pale, 'z', scale=(1.05, .82, 1), parent=e)
    loft('head', [(-2.02, .1, 0, 0), (-1.98, .1, .14, .13), (-1.75, .14, .27, .24), (-1.5, .1, .25, .22), (-1.2, .02, .19, .18), (-.8, -.02, .2, .2)], skinm, parent=e); eye((-1.78, -.2, .2), .085, e); eye((-1.78, .2, .2), .085, e, 1)
    F = [(-.1, 0), (-.22, .5), (.06, 1.05), (.5, 1.62), (.62, 1.5), (.52, .85), (.42, .2)]
    for s in (-1, 1):
        f = fin('ff', F, .13, skinm, .06, parent=e, loc=(-.78, s * .55, -.06)); f.rotation_euler = (math.radians(-s * (90 - 12) if s > 0 else 90 + 34), 0, math.radians(s * 4))
        b = fin('bf', [(x * .7, z * .5) for x, z in F], .1, skinm, .05, parent=e, loc=(.82, s * .5, -.08)); b.rotation_euler = (math.radians(-78 if s > 0 else 112), 0, math.radians(-s * 40))
    fin('tail', [(1.1, .04), (1.5, 0), (1.1, -.1)], .1, skinm, parent=e); return e


def jelly(col='#7fe9ff', core='#ff9ad5', **k):
    e = empty('jelly', **k); bell, arm, inner = ghost('bell', col, 1.7, .3, 1.15), ghost('arm', core, 1.2, .42, 1.1), ghost('core', core, 1.0, .5, 1.5)
    def dome(s, z0, m, wob=0):
        prof = spline([(1.0, 0), (.98, .22), (.82, .58), (.45, .9), (.05, 1.02), (-.06, .97), (.02, .86)], 40)
        skin([[((r * s) * (1 + wob * math.cos(9 * a) * max(0, .4 - z)) * math.cos(a), (r * s) * (1 + wob * math.cos(9 * a) * max(0, .4 - z)) * math.sin(a), z0 + z * s) for a in [2 * math.pi * j / 90 for j in range(90)]] for z, r in prof], 'dome', m, parent=e)
    dome(1, 0, bell, .1); dome(.62, .16, inner)
    for i in range(18):
        a = 2 * math.pi * i / 18; x, y, h, p = .93 * math.cos(a), .93 * math.sin(a), S.R.uniform(1.8, 2.9), S.R.random() * 6
        tube('tent', [(x * (1 - .1 * j / 7) + .13 * math.sin(p + j * .9), y * (1 - .1 * j / 7) + .1 * math.cos(p + j), .05 - h * j / 7) for j in range(8)], .022, bell, [1.4 - .13 * j for j in range(8)], parent=e)
    for i in range(5):
        a = 2 * math.pi * i / 5 + .3; p = S.R.random() * 6
        tube('oral', [(.22 * math.cos(a) + .16 * math.sin(p + j * 1.1) * j / 8, .22 * math.sin(a) + .14 * math.cos(p + j * 1.2) * j / 8, .35 - 2.05 * j / 8) for j in range(9)], .1, arm, [1.2, 1.25, 1.1, 1, .9, .75, .6, .42, .2], parent=e)
    return e


def shark(**k):
    e = empty('shark', **k); top = mat('top', '#4d7396', .42, coat=.35, grad=[(-.62, '#eef6fa'), (-.2, '#dfecf3'), (-.06, '#5d86a8'), (.6, '#2f5372')]); f = mat('sf', '#3b6385', .45, coat=.3); d = mat('dk', '#15293a', .5)
    loft('b', [(-2.5, .12, 0, 0), (-2.4, .1, .13, .15), (-1.95, .04, .36, .34), (-1.2, 0, .58, .5), (-.2, .02, .62, .5), (.9, .06, .4, .3), (1.8, .1, .17, .13), (2.2, .12, .12, .07)], top, parent=e)
    fin('d', [(-.55, .52), (-.1, 1.0), (.36, 1.38), (.3, .9), (.42, .5)], .12, f, parent=e); fin('d2', [(1.15, .32), (1.4, .56), (1.42, .3)], .07, f, parent=e)
    fin('t', [(2.0, .12), (2.4, .62), (2.98, 1.22), (2.78, .6), (2.6, .16), (2.72, -.2), (2.86, -.52), (2.4, -.2)], .1, f, parent=e); fin('an', [(1.0, -.24), (1.35, -.5), (1.4, -.22)], .07, f, parent=e)
    for s in (-1, 1): p = fin('p', [(-.35, 0), (.0, .7), (.62, 1.32), (.5, .7), (.35, 0)], .1, f, parent=e, loc=(-.95, s * .36, -.22)); p.rotation_euler = (math.radians(-118 if s > 0 else 128), 0, 0)
    for i in range(4): tube('g', [(-1.42 + i * .13, -.5 + abs(i - 1) * .004 - .035, .16), (-1.38 + i * .13, -.535, 0), (-1.42 + i * .13, -.51, -.16)], .016, d, parent=e)
    tube('m', [(-2.22, -.21, -.1), (-2.02, -.32, -.17), (-1.8, -.37, -.13)], .018, d, parent=e); eye((-1.98, -.28, .16), .085, e, iris='#0b1622'); return e


def whale(**k):
    e = empty('whale', **k); top = mat('wt', '#2f5f93', .45, coat=.3, grad=[(-.95, '#dbe9f2'), (-.42, '#c2d8e6'), (-.3, '#3f74a8'), (.9, '#234d7c')], spots=(3.2, '#5b8fbd', .16)); f = mat('wf', '#2b5888', .45, coat=.3); d = mat('dk', '#122c48', .5)
    loft('b', [(-3.0, -.12, 0, 0), (-2.9, -.1, .4, .42), (-2.3, -.02, .82, .78), (-1.2, .04, 1.0, .95), (.2, .08, .86, .78), (1.6, .2, .44, .36), (2.6, .36, .18, .15), (3.0, .42, .12, .1)], top, parent=e)
    for s in (-1, 1):
        t = fin('fl', [(0, 0), (.1, .5), (.55, 1.25), (.75, 1.2), (.7, .55), (.55, 0)], .13, f, .06, parent=e, loc=(2.85, 0, .42)); t.rotation_euler = (math.radians(-84 if s > 0 else 100), math.radians(-12), 0)
        p = fin('pf', [(-.25, 0), (-.05, .7), (.55, 1.5), (.75, 1.35), (.5, .6), (.3, 0)], .15, f, .06, parent=e, loc=(-1.25, s * .72, -.42)); p.rotation_euler = (math.radians(-125 if s > 0 else 140), 0, 0)
    fin('d', [(1.2, .56), (1.62, .84), (1.72, .5)], .1, f, parent=e)
    for i in range(7): z = -.44 - i * .075; tube('gr', [(-2.72 + i * .05, -(.42 - i * .05), z + .04), (-2.0, -(.74 - i * .075), z - .02), (-1.1, -(.86 - i * .1), z - .08), (-.3, -(.74 - i * .09), z - .02)], .012, d, parent=e)
    tube('mo', [(-2.86, -.42, -.2), (-2.5, -.68, -.3), (-2.1, -.8, -.28), (-1.95, -.83, -.14)], .022, d, parent=e); eye((-1.85, -.85, -.02), .09, e, iris='#0b1622'); return e


def manta(**k):
    e = empty('manta', **k); top = mat('mt', '#24548c', .42, coat=.4, spots=(1.7, '#8fc4ea', .2)); under = mat('mu', '#e9f3f8', .5); rings = []
    n, m = 60, 26
    for i in range(n + 1):  # wing tip to wing tip
        v = -1 + 2 * i / n; a = abs(v); y = 2.5 * v; x0 = -.95 + 1.45 * a ** 1.5; x1 = .85 - .25 * a + .05 * a ** 4 if a < .98 else x0 + .06; x1 = max(x1, x0 + .02); th = .27 * (1 - a) ** .9 + .012; lift = .95 * a ** 1.9
        up = [(x0 + (x1 - x0) * j / m, y, lift + th * math.sin(math.pi * (j / m) ** .7)) for j in range(m + 1)]; dn = [(x0 + (x1 - x0) * j / m, y, lift - .55 * th * math.sin(math.pi * (j / m) ** .7)) for j in range(m - 1, 0, -1)]; rings.append(up + dn)
    skin(rings, 'wing', top, parent=e); loft('belly', [(-.86, -.1, 0, 0), (-.5, -.11, .1, .5), (.2, -.12, .1, .55), (.78, -.06, .04, .2)], under, parent=e)
    for s in (-1, 1): tube('horn', [(-.8, s * .36, .02), (-1.1, s * .4, .02), (-1.32, s * .32, -.06)], .085, top, [1.2, 1, .5], parent=e); eye((-.78, s * .46, .08), .07, e, s, iris='#0b1622')
    tube('tail', [(.75, 0, .04), (1.4, .06, .08), (2.1, -.06, .02), (2.8, .04, .12)], .035, top, [1.4, .9, .6, .25], parent=e); return e


def dolphin(**k):
    e = empty('dolphin', **k); top = mat('do', '#6f97b8', .3, coat=.8, grad=[(-.5, '#f4fafc'), (-.14, '#d5e6ef'), (0, '#86adc9'), (.5, '#4c7899')]); f = mat('df', '#527f9f', .75); d = mat('dk', '#1d3a50', .5)
    loft('b', [(-2.2, -.12, 0, 0), (-2.14, -.12, .07, .08), (-1.82, -.1, .11, .12), (-1.66, -.02, .22, .2), (-1.4, .06, .37, .33), (-.6, .06, .48, .42), (.3, .04, .42, .35), (1.2, -.06, .2, .16), (1.7, -.16, .1, .08)], top, parent=e)
    fin('d', [(-.35, .46), (.02, .86), (.42, 1.06), (.32, .7), (.4, .4)], .1, f, parent=e)
    for s in (-1, 1):
        t = fin('fl', [(-.12, 0), (.05, .42), (.5, .8), (.48, .4), (.36, 0)], .08, f, parent=e, loc=(1.6, 0, -.15)); t.rotation_euler = (math.radians(-80 if s > 0 else 104), math.radians(12), 0)
        p = fin('p', [(-.2, 0), (0, .45), (.4, .82), (.42, .45), (.2, 0)], .08, f, parent=e, loc=(-.95, s * .3, -.14)); p.rotation_euler = (math.radians(-125 if s > 0 else 138), 0, 0)
    tube('sm', [(-2.14, -.075, -.13), (-1.8, -.125, -.15), (-1.52, -.24, -.12), (-1.44, -.29, -.05)], .012, d, parent=e); eye((-1.36, -.3, .07), .06, e, iris='#0b1622'); return e


def angler(**k):
    e = empty('angler', **k); skn = mat('as', '#5a3f78', .55, coat=.25, bump=(7, .35), spots=(4.5, '#8a5fae', .2)); f = mat('af', '#8b4f9d', .5, sss=.2); gum = mat('gum', '#4a0f2a', .5); bone = mat('bone', '#fff6dc', .25, coat=.6)
    loft('b', [(-.95, .3, .42, .5), (-.85, .3, .62, .66), (-.4, .22, .92, .84), (.3, .1, .9, .74), (.95, .06, .5, .4), (1.4, .06, .2, .14), (1.55, .06, .16, .08)], skn, parent=e)
    ball('mouth', .72, gum, 32, parent=e, loc=(-.72, 0, -.12), scale=(.72, .92, .78)); loft('jaw', [(-1.5, -.42, 0, 0), (-1.44, -.44, .12, .34), (-1.15, -.55, .24, .66), (-.6, -.6, .32, .76), (0, -.45, .4, .7), (.5, -.2, .3, .5)], skn, parent=e)
    for i in range(9):
        a = math.pi * (.5 + (i + .5) / 9); h = (.3, .42, .34, .5, .36, .5, .34, .42, .3)[i]
        lathe('tl', [(0, .062), (h * .6, .04), (h, 0)], bone, 'z', seg=14, parent=e, loc=(-.86 + .58 * math.cos(a), .64 * math.sin(a), -.42), rot=(0, -.12, 0))
        if 0 < i < 8: lathe('tu', [(0, .055), (-h * .5, .035), (-h * .85, 0)], bone, 'z', seg=14, parent=e, loc=(-.72 + .42 * math.cos(a + .1), .6 * math.sin(a + .1), .16), rot=(0, .1, 0))
    fin('t', [(1.4, .06), (1.75, .5), (2.15, .72), (2.1, .06), (2.15, -.6), (1.75, -.38)], .08, f, parent=e); fin('d', [(.35, .85), (.6, 1.22), (1.0, 1.02), (1.2, .4), (.8, .5)], .07, f, parent=e); fin('a', [(.6, -.6), (.85, -.95), (1.15, -.66), (1.2, -.2)], .07, f, parent=e)
    fin('p', [(0, 0), (.3, .32), (.62, .3), (.6, -.12), (.3, -.24)], .06, f, parent=e, loc=(.3, -.76, -.1), rot=(.2, 0, -.5))
    tube('rod', [(-.35, 0, 1.05), (-.5, 0, 1.55), (-.95, 0, 1.86), (-1.45, 0, 1.75), (-1.66, 0, 1.42)], .04, skn, [1.4, 1, .85, .7, .6], parent=e); ball('lure', .16, mat('lure', '#b8fff0', emit=9), 24, parent=e, loc=(-1.68, 0, 1.3))
    eye((-.62, -.68, .62), .17, e, iris='#132218'); light('POINT', (-1.9, -.7, 1.2), 26, (.5, 1, .9)); return e


def chest(**k):
    e = empty('chest', **k); wood = mat('wood', '#9a5a2b', .6, bump=(18, .25), grad=[(-.6, '#6d3a18'), (.7, '#b06a34')]); gold = mat('gold', '#ffc53d', .22, 1); glow = mat('coin', '#ffcf4a', .22, .9, emit=.35)
    def box(name, a, b, m, rot=(0, 0, 0), loc=(0, 0, 0), bev=.04): o = slab(name, [(-a[0], -a[1]), (a[0], -a[1]), (a[0], a[1]), (-a[0], a[1])], b, m, bev, parent=e, rot=rot, loc=loc); return o
    box('base', (1.05, .42), 1.25, wood)
    for x in (-.72, .72): box('strap', (.09, .44), 1.3, gold, loc=(x, 0, 0))
    box('edge', (1.09, .05), 1.31, gold, loc=(0, 0, .4)); box('foot', (1.09, .05), 1.31, gold, loc=(0, 0, -.4))
    lid = empty('lid', parent=e, loc=(0, .62, .46), rot=(math.radians(-62), 0, 0)); n = 24
    skin([[(x, -.63 - .63 * math.cos(math.pi * i / n), .5 * math.sin(math.pi * i / n)) for i in range(n + 1)] for x in (-1.05, 1.05)], 'lid', wood, close=False, parent=lid).modifiers.new('s', 'SOLIDIFY').thickness = -.09
    for x in (-.72, .72): skin([[(x + dx, -.63 - .67 * math.cos(math.pi * i / n), .54 * math.sin(math.pi * i / n)) for i in range(n + 1)] for dx in (-.09, .09)], 'ls', gold, close=False, parent=lid).modifiers.new('s', 'SOLIDIFY').thickness = -.05
    for i in range(120): x, y = S.R.uniform(-.92, .92), S.R.uniform(-.52, .52); lathe('coin', [(-.018, 0), (-.018, .125), (.018, .125), (.018, 0)], glow, 'z', seg=22, parent=e, loc=(x, y, .42 + .34 * (1 - (x / 1.05) ** 2) * (1 - (y / .75) ** 2) + S.R.uniform(-.04, .05)), rot=(S.R.uniform(-.7, .7), S.R.uniform(-.7, .7), 0))
    for x, y, c in ((-.45, -.36, '#ff3f6e'), (.32, -.4, '#36d6ff'), (.05, -.2, '#6dff8f')): lathe('gem', [(-.16, 0), (0, .16), (.07, .11), (.075, 0)], mat('gem', c, .08, coat=1, emit=.5), 'z', seg=8, parent=e, loc=(x, y, .82), rot=(.5, .2, 0))
    slab('lock', [(-.15, -.2), (.15, -.2), (.15, .14), (-.15, .14)], .08, gold, .03, parent=e, loc=(0, -.67, .3)); light('POINT', (0, -.3, 1.3), 18, (1, .8, .35)); return e
