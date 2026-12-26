"""What Lobster Pots' medals win you in the village (v0.16): three pets nobody sells, a cannon, a trampoline, giant dice, a balloon you can ride,
a pirate ship, a sea monster and the rest.
    python medals.py cast <folder>                              folk.bin, for tools/village.gd in fin6490/lobster-pots
    python medals.py pics <folder> [size] [samples] [names…]    their pictures"""
import tiers as T
from tiers import *
from pals import cone, smile


def gold(n='gd', c='#ffc23a'): return mat(n, c, .22, 1)
def wood(n='wd', c='#a5622c'): return mat(n, c, .55, coat=.3)
def ring(e, name, r, t, m, z, k=1): return torus(name, r, t, m, 'z', parent=e, loc=(0, 0, z), scale=(1, k, 1))


# ------------------------------------------------ pets ------------------------------------------------
def larry(e):
    """One lobster in two million is blue."""
    real = PL.vinyl; swap = {'#ee3f3f': '#2f7be0', '#d92f38': '#245fc0'}; tint = [(-1.6, '#1f53b0'), (0, '#2f7be0'), (1, '#5fa4ff')]
    def blue(n, col, **k):
        if 'grad' in k and col in swap: k['grad'] = tint
        return real(n + 'b', swap.get(col, col), **k)
    PL.vinyl = blue
    try: PL.lobster(e)
    finally: PL.vinyl = real
def parrot(e):
    r, y, g, b = vinyl('r', '#f0402f', grad=[(-1.2, '#c92c2a'), (.9, '#ff5a42')]), vinyl('y', '#ffd23f'), vinyl('g', '#2fae5f'), vinyl('b', '#2c7fd8'); k = vinyl('k', '#33384e'); B_ = Ell((0, 0, 0), (.74, .7, 1.05)); B_.body(e, r, 44); ball('bel', 1, y, 40, parent=e, loc=(0, -.17, -.24), scale=(.56, .6, .7))
    for s in (-1, 1):
        flat(e, 'wing', [(-.06, .4), (.22, .4), (.4, -.12), (.36, -.86), (.12, -.66), (-.05, -.1)], g, .18, .08, (s * .64, .02, .12), (0, -20, 0) if s > 0 else (0, 20, 180)); flat(e, 'wing', [(.06, -.2), (.4, -.2), (.38, -.98), (.2, -.92)], b, .2, .06, (s * .65, .02, .12), (0, -20, 0) if s > 0 else (0, 20, 180))
        ball('ft', .22, k, 22, parent=e, loc=(s * .28, -.3, -1.02), scale=(1, 1.35, .4)); ball('fc', .34, vinyl('w', '#fff8ee'), 28, parent=e, loc=(s * .27, -.34, .52), scale=(1, .9, .9))
    for i, c in enumerate((b, y, r)): flat(e, 'tl', [(-.13, 0), (.13, 0), (.08, -1.0 + .16 * i), (-.08, -1.0 + .16 * i)], c, .07, .03, (0, .46 + .07 * i, -.62), (38, 0, 0))
    E = Ell((0, -.13, .5), (.72, .66, .56)); face(e, E, 27, 12, .17, -8, caz=46, ck=.1, mw=0); o = lathe('bk', [(-.02, .25), (.14, .26), (.32, .17), (.46, .0)], k, 'z', parent=e, loc=(0, -.68, .52), seg=24); o.rotation_euler = (D(132), 0, 0); o.scale = (.72, 1, 1)
    for a, h in ((-26, .34), (0, .46), (26, .34)): cone(e, (.12 * math.sin(D(a)), .05, .98), (math.sin(D(a)), .35, 1), .1, h, y if a == 0 else r)
def dog(e):
    """A sea dog, in a sailor's cap."""
    w = vinyl('m', '#fff4e4', rough=.5, grad=[(-1, '#f0dcc2'), (1, '#fffaf2')]); b = vinyl('b', '#b5713c', rough=.5); n = vinyl('nb', '#2c7fd8', rough=.6); L8('bod', [(-.95, 0), (-.93, .62), (-.6, .7), (0, .52), (.35, .38), (.4, 0)], w, parent=e, seg=36)
    ball('pt', .44, b, 28, parent=e, loc=(.32, .3, -.36), scale=(.8, .8, 1)); E = Ell((0, -.12, .78), (.7, .64, .6)); E.body(e, w, 44); face(e, E, 27, 4, .18, -13, caz=48, ck=.11, mw=0)
    ball('mz', .3, w, 28, parent=e, loc=(0, -.7, .6), scale=(1.05, .8, .74)); ball('ns', .12, dark(), 20, parent=e, loc=(0, -.95, .73), scale=(1.2, .8, .85)); smile(e, Ell((0, -.7, .6), (.31, .24, .22)).at(0, -24), .11, .08); ball('tg', .1, vinyl('tg', '#ff7f98'), 16, parent=e, loc=(.05, -.88, .41), scale=(.8, .45, 1.2))
    for s in (-1, 1):
        flat(e, 'ear', [(-.12, .1), (.14, .16), (.26, -.2), (.2, -.66), (-.02, -.74), (-.16, -.4)], b, .14, .06, (s * .66, -.06, .98), (0, -14, 0) if s > 0 else (0, 14, 180)); ball('paw', .21, w, 20, parent=e, loc=(s * .28, -.62, -.86), scale=(1, 1.3, .62)); ball('hip', .36, w, 24, parent=e, loc=(s * .5, -.05, -.66), scale=(.8, 1.1, .85))
    tube('tail', [(0, .5, -.7), (.06, .9, -.5), (.1, 1.12, -.1), (.02, 1.1, .28)], .13, b, [1.2, 1, .85, .5], parent=e); torus('nk', .42, .09, n, 'z', parent=e, loc=(0, -.02, .28)); flat(e, 'nke', [(-.26, .06), (.26, .06), (0, -.36)], n, .07, .02, (0, -.5, .22), (-10, 0, 0))
    h = empty('hat', parent=e, loc=(.06, -.06, 1.3), rot=(D(-8), D(8), 0)); wh = vinyl('sw', '#ffffff', rough=.5); L8('cp', [(-.06, .36), (.06, .4), (.26, .36), (.32, 0)], wh, parent=h, seg=28); torus('cr', .41, .1, wh, 'z', parent=h, loc=(0, 0, .03)); torus('cb', .37, .035, n, 'z', parent=h, loc=(0, 0, .16))


# ------------------------------------------------ things to play with ------------------------------------------------
PIPS = {1: [(0, 0)], 2: [(-1, 1), (1, -1)], 3: [(-1, 1), (0, 0), (1, -1)], 4: [(-1, -1), (-1, 1), (1, -1), (1, 1)], 5: [(-1, -1), (-1, 1), (1, -1), (1, 1), (0, 0)], 6: [(-1, -1), (-1, 0), (-1, 1), (1, -1), (1, 0), (1, 1)]}
def die(e, a=.8):
    """Its middle is at the origin. 1 up, 2 to the front, 3 to the right; opposite faces add up to 7."""
    B(e, 'dc', (a, a, a), mat('dc', '#fffaf0', .25, coat=.9), bev=.11).modifiers['b'].segments = 3; k = mat('pp', '#e2333f', .3, coat=.6); h = a / 2 + .001
    for n, f in ((1, lambda u, v: (u, v, h)), (6, lambda u, v: (u, v, -h)), (2, lambda u, v: (u, -h, v)), (5, lambda u, v: (u, h, v)), (3, lambda u, v: (h, u, v)), (4, lambda u, v: (-h, u, v))):
        r = .15 if n == 1 else .085
        for u, v in PIPS[n]: p = f(u * a * .26, v * a * .26); ax = max(range(3), key=lambda i: abs(p[i])); ball('pp', r, k, 14, parent=e, loc=p, scale=tuple(.16 if i == ax else 1 for i in range(3)))
def cannon(e):
    """Points along +x."""
    w, w2, k, g = wood('cw', '#b0693a'), wood('cw2', '#8a4a2a'), mat('ck', '#39415a', .3, .5), gold()
    for s in (-1, 1):
        fin('ck', [(-.8, .22), (.62, .22), (.62, .52), (.3, .56), (.14, .74), (-.24, .78), (-.36, .56), (-.8, .46)], .12, w, .03, parent=e, loc=(0, s * .27, 0))
        for x, r in ((-.52, .24), (.42, .28)): lathe('wh', [(-.07, 0), (-.07, r), (.07, r), (.07, 0)], w2, 'y', parent=e, loc=(x, s * .42, r), seg=20); lathe('hb', [(-.1, 0), (-.1, .08), (.1, .08), (.1, 0)], g, 'y', parent=e, loc=(x, s * .42, r), seg=12)
    B(e, 'bd', (1.1, .46, .1), w2, (-.1, 0, .34)); q = empty('q', parent=e, loc=(0, 0, .8), rot=(0, D(90 - 16), 0))
    L8('br', [(-.92, 0), (-.9, .09), (-.82, .12), (-.76, .08), (-.7, .24), (-.6, .31), (-.4, .32), (.3, .26), (.86, .22), (.9, .29), (1.02, .29), (1.04, .17), (.9, .16)], k, parent=q, seg=28); [torus('bg', r, .03, g, 'z', parent=q, loc=(0, 0, z)) for r, z in ((.32, -.42), (.27, .3), (.29, .96))]; ball('mz', .165, mat('mz', '#10131f', .9), 16, parent=q, loc=(0, 0, .97), scale=(1, 1, .3))
    for i, (x, y, z) in enumerate(((0, 0, 0), (.27, 0, 0), (.135, .23, 0), (.135, .08, .22))): ball('cb', .14, k, 18, parent=e, loc=(-.62 + x, -.98 + y, .14 + z))
def tramp(e):
    """Walked over: the bed is .34 up."""
    k = mat('tk', '#232a40', .8); b = mat('tb', '#2c8fe0', .45, coat=.5); y = mat('ty', '#ffd23f', .45, coat=.5); L8('bed', [(.32, 0), (.33, .98)], k, parent=e, seg=36)
    for i in range(12):
        a, c = 2 * math.pi * i / 12, 2 * math.pi * (i + 1) / 12; P_ = [(r * math.cos(t), r * math.sin(t)) for r, ts in ((.94, (a, (a + c) / 2, c)), (1.22, (c, (a + c) / 2, a))) for t in ts]; bm = bmesh.new(); f = bm.faces.new([bm.verts.new((x, z, .31)) for x, z in P_]); x = bmesh.ops.extrude_face_region(bm, geom=[f]); bmesh.ops.translate(bm, vec=(0, 0, .09), verts=[v for v in x['geom'] if isinstance(v, bmesh.types.BMVert)]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); finish(bm, 'pad', b if i % 2 else y, parent=e)
    m = mat('tl', '#c3cbd6', .3, .8); ring(e, 'fr', 1.2, .035, m, .3)
    for i in range(6): a = 2 * math.pi * (i + .5) / 6; tube('lg', [(1.18 * math.cos(a), 1.18 * math.sin(a), .3), (1.2 * math.cos(a), 1.2 * math.sin(a), 0)], .04, m, parent=e)
    s = [(.42 * (1 if i % 2 == 0 else .42) * math.sin(math.pi * i / 5), .42 * (1 if i % 2 == 0 else .42) * math.cos(math.pi * i / 5)) for i in range(10)]; flat(e, 'st', s, mat('ts', '#fffaf0', .7), .02, .004, (0, 0, .345), (90, 0, 0))
def hatch(e):
    """A way down for smugglers. Its lid leans against a lantern post."""
    st = mat('hs', '#a9adb8', .9); k = mat('hk', '#0d1020', .95); w = planks('hw', '#a5622c'); g = mat('hi', '#4a5168', .4, .6)
    for i in range(10): a = 2 * math.pi * i / 10; B(e, 'hs', (.38, .24, .17), st, (.66 * math.cos(a), .66 * math.sin(a), .07), (0, 0, math.degrees(a) + 90), .05)
    L8('hole', [(.03, 0), (.035, .58)], k, parent=e, seg=28)
    for s in (-1, 1): tube('ld', [(s * .17, .34, .04), (s * .17, .42, .56)], .035, wood('hl', '#d9a766'), parent=e)
    for z in (.2, .42): tube('ld', [(-.17, .37 + z * .1, z), (.17, .37 + z * .1, z)], .03, wood('hl', '#d9a766'), parent=e)
    q = empty('q', parent=e, loc=(.98, .3, .5), rot=(0, D(66), D(16))); L8('lid', [(-.05, 0), (-.05, .52), (.05, .52), (.05, 0)], w, parent=q, seg=24); torus('lr', .52, .035, g, 'z', parent=q); torus('lh', .11, .025, g, 'z', parent=q, loc=(0, 0, -.07))
    tube('pl', [(1.3, .46, 0), (1.3, .46, 1.25), (1.12, .4, 1.36)], .04, wood('hp', '#6b4326'), parent=e); B(e, 'ln', (.17, .17, .22), mat('bulb', '#ffcf5a', .3, emit=.6), (1.1, .4, 1.14), bev=.02); B(e, 'lc', (.22, .22, .05), g, (1.1, .4, 1.28), bev=.01); B(e, 'lc', (.22, .22, .04), g, (1.1, .4, 1.01), bev=.01)
def vane(e):
    """The weather machine: a big dial, with a lobster to say which way the wind blows."""
    br, w = mat('vb', '#d99a35', .25, 1), wood('vw', '#7a4a2c'); L8('ft', [(0, .42), (.12, .42), (.2, .26), (.24, 0)], mat('vs', '#a9adb8', .9), parent=e, seg=24); L8('ps', [(.2, .1), (1.0, .075), (2.12, .05), (2.14, 0)], w, parent=e, seg=14)
    q = empty('q', parent=e, loc=(0, -.12, 1.16)); lathe('dl', [(-.09, 0), (-.09, .6), (.05, .64), (.09, .56), (.09, 0)], br, 'y', parent=q, seg=36)
    for i, c in enumerate(('#ffd23f', '#5a7fa8', '#dff1ff', '#27306a')):
        P_ = [(0, 0)] + [(.53 * math.sin(D(i * 90 - 45 + 90 * j / 8)), .53 * math.cos(D(i * 90 - 45 + 90 * j / 8))) for j in range(9)]; flat(q, 'sg', P_, mat(f'vq{i}', c, .4, coat=.6), .03, .004, (0, -.1, 0))
    ball('sun', .1, mat('vsn', '#ff8a2a', .4), 16, parent=q, loc=(0, -.13, .34), scale=(1, .3, 1)); [ball('dr', .04, mat('vdr', '#cfe8ff', .3), 10, parent=q, loc=(.34 + x, -.13, z), scale=(.8, .4, 1.4)) for x, z in ((-.09, .05), (0, -.05), (.09, .06))]
    for a in (0, 60, 120): B(q, 'fl', (.22, .03, .035), mat('vfl', '#5fa9d9', .4), (0, -.13, -.34), (0, a, 0), .005)
    flat(q, 'mn', [(.09, .11), (-.03, .11), (-.1, .03), (-.1, -.05), (-.02, -.12), (.09, -.11), (.02, -.03), (.02, .05)], mat('vmn', '#ffe9a8', .4), .03, .004, (-.34, -.13, 0))
    v = empty('v', parent=e, loc=(0, 0, 2.18)); tube('ar', [(-.62, 0, 0), (.62, 0, 0)], .028, br, parent=v); cone(v, (.58, 0, 0), (1, 0, 0), .11, .24, br); flat(v, 'tl', [(-.72, .15), (-.5, .04), (-.5, -.04), (-.72, -.15)], br, .03, .008)
    r = mat('vr', '#e8503f', .35, coat=.7); ball('lb', .17, r, 20, parent=v, loc=(-.02, 0, .26), scale=(1.5, .7, .85)); [ball('lt', .1 - .018 * i, r, 14, parent=v, loc=(-.27 - .11 * i, 0, .25 - .03 * i)) for i in range(3)]; [(tube('la', [(.12, s * .06, .3), (.27, s * .1, .43)], .03, r, parent=v), ball('lc', .1, r, 16, parent=v, loc=(.33, s * .11, .52), scale=(.8, .6, 1.15))) for s in (-1, 1)]
def pointer(e): p = mat('vp', '#e2333f', .35, coat=.6); flat(e, 'pt', [(-.05, -.08), (0, .42), (.05, -.08)], p, .03, .006); lathe('pc', [(-.05, 0), (-.045, .07), (.02, .08)], gold(), 'y', parent=e, seg=16)
def bubbler(e):
    """Blows bubbles over the harbour."""
    p, w, g = mat('bp', '#ff8fb4', .35, coat=.8), WHITE(), gold(); L8('dr', [(0, .4), (.06, .44), (.66, .44), (.72, .4), (.74, 0)], p, parent=e, seg=30); [ring(e, 'bn', .445, .035, w, z) for z in (.12, .6)]
    for i in range(7): a = 2 * math.pi * i / 7; ball('sp', .07, w, 12, parent=e, loc=(.43 * math.sin(a), -.43 * math.cos(a), .36), scale=(1, 1, 1))
    q = empty('q', parent=e, loc=(0, 0, .72)); tube('nk', [(0, 0, 0), (0, .02, .3), (0, -.06, .52)], .09, g, parent=q); h = empty('h', parent=q, loc=(0, -.05, .5), rot=(D(34), 0, 0)); o = lathe('hn', [(0, .09), (.16, .12), (.34, .22), (.46, .4), (.5, .43)], g, 'z', parent=h, seg=28); o.modifiers.new('s', 'SOLIDIFY').thickness = .03; torus('hr', .43, .035, g, 'z', parent=h, loc=(0, 0, .5)); L8('film', [(.4, 0), (.41, .4)], mat('bulb', '#9fe4ff', .1, coat=1, emit=.2), parent=h, seg=24)
    for s in (-1, 1): B(e, 'lv', (.05, .05, .3), g, (s * .5, 0, .5), (0, s * 28, 0)); ball('lk', .07, mat('bk', '#2c7fd8', .3), 14, parent=e, loc=(s * .58, 0, .66))
def moneytree(e):
    t = wood('mt', '#8a5a34'); L8('pt', [(0, .34), (.4, .46), (.46, .5), (.52, .5), (.52, .42), (.46, 0)], mat('mp', '#d9573f', .5, coat=.4), parent=e, seg=26); tube('tr', [(0, 0, .4), (.06, 0, .9), (-.03, 0, 1.35), (0, 0, 1.7)], .13, t, [1.3, 1, .85, .7], parent=e); [tube('br', [(0, 0, 1.2), (s * .4, -.1 * s, 1.5)], .07, t, [1, .7], parent=e) for s in (-1, 1)]
    for i, (x, y, z, r) in enumerate(((0, .05, 2.05, .62), (-.55, 0, 1.72, .48), (.56, .05, 1.76, .5), (0, -.38, 1.66, .45), (.06, .4, 1.7, .44))): ball('lf', r, mat('ml', '#3fae5f', .7, grad=[(-.6, '#2c8a4c'), (.6, '#5fcf78')], bump=(5, .2)), 20, parent=e, loc=(x, y, z), scale=(1, 1, .88))
def treecoins(e):
    g, d = gold('cg'), gold('cd', '#e59a1c')
    for x, y, z, a in ((-.22, -.6, 2.18, 12), (.32, -.56, 2.1, -14), (-.62, -.46, 1.78, 20), (.68, -.44, 1.86, -20), (.02, -.86, 1.72, 0), (-.34, -.62, 1.42, 10), (.4, -.62, 1.44, -10), (0, -.36, 2.52, 0)): q = empty('q', parent=e, loc=(x, y, z), rot=(0, 0, D(a))); lathe('co', [(-.03, 0), (-.03, .14), (.03, .14), (.03, 0)], g, 'y', parent=q, seg=18); torus('cr', .13, .022, d, 'y', parent=q, loc=(0, -.02, 0)); flat(q, 'cs', [(.07 * (1 if i % 2 == 0 else .42) * math.sin(math.pi * i / 5), .07 * (1 if i % 2 == 0 else .42) * math.cos(math.pi * i / 5)) for i in range(10)], d, .02, .003, (0, -.04, 0))


# ------------------------------------------------ the balloon ------------------------------------------------
def gore(e, prof, a, b, m, n=3):
    rows = [[(r * math.sin(a + (b - a) * i / n), -r * math.cos(a + (b - a) * i / n), z) for i in range(n + 1)] for z, r in prof]; bm = bmesh.new(); V_ = [[bm.verts.new(p) for p in q] for q in rows]
    for p, q in zip(V_, V_[1:]):
        for i in range(n): bm.faces.new((p[i], p[i + 1], q[i + 1], q[i]))
    for f in bm.faces: f.smooth = True
    return finish(bm, 'gore', m, parent=e)
def balloon(e):
    """Stripes of your boat's paint. You stand in the basket, .16 up."""
    c = [mat('pal2', '#e8503f', .4, coat=.5), WHITE()]; prof = [(2.55, .34), (2.9, .72), (3.4, 1.28), (4.0, 1.72), (4.7, 1.92), (5.4, 1.78), (5.95, 1.36), (6.3, .8), (6.46, .3), (6.5, .001)]; prof = [(p.x, p.y) for p in path([(z, r, 0) for z, r in prof], 16)]; prof[-1] = (prof[-1][0], .001)
    for i in range(12): gore(e, prof, 2 * math.pi * i / 12, 2 * math.pi * (i + 1) / 12, c[i % 2])
    ring(e, 'sk', .36, .06, mat('pal4', '#2f7fb8', .5), 2.52); w = surf('bw', '#c98f4e', '#b57a3c', '#7a4a22', .22, .1, .012); k = wood('bk', '#7a4a2c')
    for s, x, y, a in ((1, 0, -.52, 0), (1, 0, .52, 0), (1, -.52, 0, 90), (1, .52, 0, 90)): B(e, 'bs', (1.1, .1, .62), w, (x, y, .43), (0, 0, a), .03)
    B(e, 'bf', (1.06, 1.06, .1), k, (0, 0, .1)); [B(e, 'rm', (1.2, .16, .1), k, (x, y, .77), (0, 0, a), .04) for x, y, a in ((0, -.53, 0), (0, .53, 0), (-.53, 0, 90), (.53, 0, 90))]
    for x in (-.52, .52):
        for y in (-.52, .52): tube('rp', [(x, y, .78), (x * .62, y * .62, 2.52)], .022, mat('rp', '#e8dcc0', .8), parent=e); L8('sb', [(-.16, .06), (-.1, .11), (.08, .1), (.12, 0)], mat('sb', '#e6cfa0', .9), parent=e, loc=(x * 1.2, y * 1.2, .44), seg=12)


# ------------------------------------------------ things to look at ------------------------------------------------
def fire(e, logs=True):
    """A campfire on the beach, with two logs to sit on. The flames are apart, so they can flicker."""
    st = mat('fs', '#9a9ca8', .9); w, c = wood('fw', '#8a5a34'), mat('fc', '#e8c48e', .8)
    for i in range(9): a = 2 * math.pi * i / 9; ball('st', .15, st, 12, parent=e, loc=(.5 * math.cos(a), .5 * math.sin(a), .07), scale=(1, .85, .75))
    for a in (20, 80, 140): q = empty('q', parent=e, loc=(0, 0, .13), rot=(D(90), 0, D(a))); L8('lg', [(-.42, 0), (-.42, .075), (.42, .075), (.42, 0)], w, parent=q, seg=12)
    for a, r in ((205, 1.35), (-25, 1.35)) if logs else ():
        q = empty('q', parent=e, loc=(r * math.cos(D(a)), r * math.sin(D(a)) + .5, .2), rot=(D(90), 0, D(a))); L8('sl', [(-.62, 0), (-.62, .2), (.62, .2), (.62, 0)], w, parent=q, seg=16); [L8('se', [(z - .012, 0), (z - .012, .165), (z + .012, .165), (z + .012, 0)], c, parent=q, seg=16) for z in (-.625, .625)]
    for x, y in ((.36, -.3),): tube('mk', [(x + .7, y - .3, .05), (x, y, .5)], .018, w, parent=e); [ball('mm', .075, mat('mm', '#fffaf4', .7), 14, parent=e, loc=(x - .02 + .1 * i, y - .01 - .04 * i, .5 - .065 * i), scale=(1, 1, 1.1)) for i in range(2)]
def flame(e):
    for n, k, c in (('bulb', 1, '#ff7a1f'), ('bulb', .68, '#ffb52e'), ('bulb', .4, '#fff0a0')):
        for x, y, h, r in ((0, 0, .95, .27), (-.2, .05, .62, .2), (.21, .02, .68, .2)): L8('fm', [(0, 0), (.05, r * .7), (.24 * h, r), (.55 * h, r * .62), (.85 * h, r * .2), (h, 0)], mat(n, c, .4, emit=.9), parent=e, loc=(x * k, y - .34 * (1 - k), .02), seg=14, scale=(k, k, k))
def flag(e, w, h, parts, wave=.05):
    """A flag flying to +x: parts are [colour, x0, x1, z0, z1] as shares, or a disc or a cross."""
    def at(u, v): return (u * w, wave * math.sin(u * 6.5) * (.4 + u), v * h - .06 * u * h)
    for p in parts:
        m = mat('fg' + p[0], p[0], .7)
        if p[1] == 'disc':
            bm = bmesh.new(); q = [bm.verts.new((lambda t: (t[0], t[1] + s, t[2]))(at(.5 + .3 * h / w * math.cos(a), .5 + .3 * math.sin(a)))) for s in (0,) for a in [2 * math.pi * i / 20 for i in range(20)]]; bm.faces.new(q); o = finish(bm, 'dsc', m, parent=e); o.modifiers.new('s', 'SOLIDIFY').thickness = .05; o.modifiers['s'].offset = 0; continue
        x0, x1, z0, z1 = p[1:5]; bm = bmesh.new(); n = max(2, round(8 * (x1 - x0))); R_ = [[bm.verts.new(at(x0 + (x1 - x0) * i / n, z)) for i in range(n + 1)] for z in (z0, z1)]; [bm.faces.new((R_[0][i], R_[0][i + 1], R_[1][i + 1], R_[1][i])) for i in range(n)]; o = finish(bm, 'flg', m, parent=e); s = o.modifiers.new('s', 'SOLIDIFY'); s.thickness = .026 if len(p) < 6 else .046; s.offset = 0
up3 = lambda *c: [[k, i / 3, (i + 1) / 3, 0, 1] for i, k in enumerate(c)]
across = lambda *c: [[k, 0, 1, 1 - sum(h for _, h in c[:i + 1]), 1 - sum(h for _, h in c[:i])] for i, (k, h) in enumerate(c)]
FLAGS = [up3('#1f3f9a', '#fbfbf8', '#e0313f'), [['#fbfbf8', 0, 1, 0, 1], ['#d8263c', 'disc']], up3('#148a4c', '#fbfbf8', '#148a4c'), [['#1f6fb8', 0, 1, 0, 1], ['#ffd02e', 0, 1, .4, .6, 1], ['#ffd02e', .3, .43, 0, 1, 1]],
         across(('#22242c', 1 / 3), ('#e0313f', 1 / 3), ('#ffcc2e', 1 / 3)), up3('#d8263c', '#fbfbf8', '#d8263c'), across(('#d8263c', 1 / 6), ('#fbfbf8', 1 / 6), ('#2b3a80', 1 / 3), ('#fbfbf8', 1 / 6), ('#d8263c', 1 / 6)), up3('#148a4c', '#fbfbf8', '#ff8a2a')]
def flags(e, spots=None, low=-1.2, first=0):
    """Eight flags of the world down the two sides of the jetty."""
    k = WHITE(); g = gold()
    for i, (x, y) in enumerate(spots or [(s * 1.52, y) for s in (-1, 1) for y in (-1.1, -2.9, -6.3, -8.1)]): q = empty('q', parent=e, loc=(x, y, 0)); L8('po', [(low, .045), (2.75, .035)], k, parent=q, seg=10); ball('kn', .075, g, 12, parent=q, loc=(0, 0, 2.8)); f = empty('f', parent=q, loc=(.03 if x > 0 else -.03, 0, 2.1), scale=(1 if x > 0 else -1, 1, 1)); flag(f, .92, .58, FLAGS[(i + first) % 8])
def galleon(e):
    """A pirate ship no longer than your jetty is wide twice over, bow to the right. Its water is at 0."""
    w, w2, k, g = planks('gw', '#a5622c', '#93552a', .16, 1.6), wood('gd', '#5f3a22'), mat('gk', '#2b2f42', .8), gold(); q = empty('q', parent=e, rot=(0, 0, math.pi))
    PR.hull(q, 'hull', [(-2.15, .03, .95, .5), (-1.75, .42, .78, -.1), (-.8, .74, .56, -.5), (.3, .8, .52, -.5), (1.3, .74, .72, -.4), (1.95, .62, 1.05, .1)], w); PR.hull(q, 'deck', [(-1.95, .03, .8, .7), (-.8, .62, .56, .4), (.3, .68, .52, .4), (1.2, .62, .6, .4)], wood('gf', '#d9a766'), 1, loc=(0, 0, .02))
    tube('gr', [(-2.12, 0, 1.0), (-1.75, -.44, .82), (-.8, -.76, .6), (.3, -.82, .56), (1.3, -.76, .76), (1.95, -.64, 1.08)], .05, g, parent=q); tube('gr', [(-2.12, 0, 1.0), (-1.75, .44, .82), (-.8, .76, .6), (.3, .82, .56), (1.3, .76, .76), (1.95, .64, 1.08)], .05, g, parent=q)
    B(q, 'cb', (.8, 1.16, .62), w, (1.5, 0, 1.0), bev=.06); B(q, 'cr', (.92, 1.28, .08), w2, (1.5, 0, 1.34), bev=.03); [B(q, 'cw', (.05, .24, .26), mat('pane', '#ffd98a', .2), (1.93, y, 1.04), bev=.02) for y in (-.34, 0, .34)]; [B(q, 'cw', (.24, .05, .24), mat('pane', '#ffd98a', .2), (x, -s * .6, 1.04), bev=.02) for x in (1.32, 1.66) for s in (-1, 1)]
    for s in (-1, 1):
        for x in (-.95, -.3, .35): B(q, 'gp', (.26, .06, .22), k, (x, s * .77, .24), bev=.01); lathe('gb', [(0, .07), (.2, .06)], mat('gm', '#4a5168', .3, .6), 'y', parent=q, loc=(x, s * .9 - .1, .24), seg=12)
    tube('bs', [(-1.95, 0, .95), (-2.85, 0, 1.4)], .05, w2, parent=q)
    for x, h, r in ((-.95, 2.75, .78), (.45, 3.05, .95)):
        tube('ms', [(x, 0, .4), (x, 0, h)], .06, w2, parent=q); s = empty('s', parent=q, loc=(x - .05, 0, 0), rot=(0, 0, D(-90 - 42)))
        for z0, z1, a in ((1.05, 1.98, r), (2.08, h - .16, r * .7)):
            tube('yd', [(-a, 0, z1), (a, 0, z1)], .035, w2, parent=s); pts = [(-a * .92, z1 - .03), (0, z1 - .05), (a * .92, z1 - .03), (a * .98, (z0 + z1) / 2), (a, z0), (0, z0 + .1), (-a, z0), (-a * .98, (z0 + z1) / 2)]; PR.sail(s, 'sl', pts, mat('gs', '#2b2f42', .75), .3 * a)
        if x > 0:
            sk = empty('sk', parent=s, loc=(0, -.34, 1.6)); wh = mat('gx', '#fbf6ea', .6); ball('sk', .24, wh, 24, parent=sk, scale=(1, .35, .92)); B(sk, 'jw', (.24, .12, .16), wh, (0, -.0, -.22), bev=.03); [ball('ey', .065, k, 12, parent=sk, loc=(t * .09, -.08, .0), scale=(1, .5, 1.1)) for t in (-1, 1)]
            for a in (32, -32): B(sk, 'bn', (.78, .07, .08), wh, (0, .04, -.1), (0, a, 0), .03)
    fl = empty('f', parent=q, loc=(.45, 0, 3.05)); flat(fl, 'fl', [(0, .02), (.55, -.06), (.42, -.2), (.55, -.34), (0, -.3)], mat('fb', '#e2333f', .6), .03, .006, (.03, 0, .05)); torus('nst', .2, .05, w2, 'z', parent=q, loc=(.45, 0, 2.05))
def monster(e):
    """She brings her own sea with her in the picture, and leaves it behind in the village."""
    PL.serpent(e)
def nessie(e): monster(e); [bpy.data.objects.remove(o) for o in [o for o in bpy.data.objects if o.name.split('.')[0] == 'water']]
def goldpost(e):
    r = gold('gp', '#ffb92e'); k = mat('gk2', '#7a4a08', .5); L8('bs', [(0, .36), (.22, .36), (.24, .31)], k, parent=e, seg=40); L8('bd', [(.22, .3), (1.32, .3), (1.34, .37), (1.42, .38), (1.5, .3), (1.58, .12), (1.6, 0)], r, parent=e, seg=40); B(e, 'sl', (.34, .06, .07), k, (0, -.29, 1.16), bev=.01); B(e, 'pl', (.26, .03, .2), mat('pw', '#fffaf0', .5), (0, -.3, .84), bev=.005)
def tank(e, fish=False):
    """An aquarium: the stand, the frame and what grows in it. The glass and the fish are the game's."""
    w = planks('kw', '#8a5a34', '#7a4a2c', .2); fr = mat('kf', '#d99a35', .25, 1); B(e, 'sd', (2.1, .8, .42), w, (0, 0, .21), bev=.04); B(e, 'tp', (2.2, .9, .08), wood('kt', '#6b4326'), (0, 0, .46), bev=.02)
    bk = mat('kb', '#4fb6d8', .5, grad=[(-.5, '#1f6f9f'), (.5, '#7fdcf0')]); B(e, 'bk', (1.96, .04, 1.0), bk, (0, .34, 1.02), bev=.004); [B(e, 'sw', (.04, .68, 1.0), bk, (s * .98, 0, 1.02), bev=.004) for s in (-1, 1)]
    for x in (-1, 1):
        for y in (-.36, .36): B(e, 'cn', (.06, .06, 1.1), fr, (x, y, 1.04), bev=.01)
    for z in (.52, 1.56): [B(e, 'fr', (2.06, .06, .06), fr, (0, y, z), bev=.01) for y in (-.36, .36)]; [B(e, 'fr', (.06, .72, .06), fr, (x, 0, z), bev=.01) for x in (-1, 1)]
    B(e, 'sa', (1.94, .66, .12), mat('ks', '#f2dca8', .95), (0, 0, .57), bev=.03); q = empty('q', parent=e, loc=(.55, .12, .6), scale=.3); st = mat('kc', '#ff9f8a', .7); [B(q, 'c', (s, s, h), st, (x, 0, h / 2), bev=.03) for x, s, h in ((-.45, .5, 1.3), (.45, .5, 1.0), (0, .6, .7))]; [cone(q, (x, 0, z), (0, 0, 1), .38, .5, mat('kr', '#8558de', .5), 10) for x, z in ((-.45, 1.3), (.45, 1.0))]; B(q, 'dr', (.26, .1, .34), mat('kd', '#3f2680', .6), (0, -.3, .17), bev=.02)
    for x, h, c in ((-.8, .62, '#3fae5f'), (-.66, .44, '#5fcf78'), (.12, .5, '#3fae5f'), (.86, .4, '#ff7fb0')): tube('wd', [(x, .1, .6), (x + .06, .1, .6 + h * .35), (x - .05, .1, .6 + h * .7), (x + .03, .1, .6 + h)], .035, mat('kp' + c[1:4], c, .6), [1.2, 1, .8, .4], parent=e)
    if fish: [G.FISH[n](empty('f', parent=e, loc=(x, -.1, z), rot=(0, 0, D(a)), scale=k)) for n, x, z, a, k in (('gold', -.45, 1.22, 0, .3), ('mackerel', .4, 1.3, 180, .27), ('squid', .05, .92, 0, .2))]


# ------------------------------------------------ into the game, and their pictures ------------------------------------------------
PETS3 = dict(larry=(larry, .27, 0), parrot=(parrot, .3, 0), dog=(dog, .36, 0))
WON = dict(die=(die, 1), cannon=(cannon, 1), tramp=(tramp, 1), hatch=(hatch, 1), vane=(vane, 1), pointer=(pointer, 1), bubbler=(bubbler, 1), moneytree=(moneytree, 1), treecoins=(treecoins, 1), balloon=(balloon, 1), fire=(fire, 1), flame=(flame, 1), flags=(flags, 1), galleon=(galleon, 1), goldpost=(goldpost, 1.03), tank=(tank, 1))
FINE = dict(balloon=420, galleon=520, tramp=420, vane=420, die=300, cannon=360, larry=420)
def pair(e): die(empty('q', parent=e, loc=(-.42, .2, .4), rot=(0, 0, D(24)))); die(empty('q', parent=e, loc=(.5, -.35, .4), rot=(D(90), 0, D(-18))))
def rich(e): moneytree(e); treecoins(e)
def camp(e): fire(e, False); flame(empty('f', parent=e, loc=(0, 0, .1)))
def dial(e): vane(e); pointer(empty('p', parent=e, loc=(0, -.3, 1.16), rot=(0, D(28), 0)))
def bubbly(e): bubbler(e); [ball('bb', r, mat('bb', '#bfeaff', .05, coat=1, emit=.12), 20, parent=e, loc=p) for r, *p in ((.2, -.5, -.3, 1.9), (.13, .3, -.4, 2.15), (.1, .62, -.2, 1.62), (.08, -.15, -.5, 2.35))]
def row(e): flags(e, [(-.55, 0), (.55, 0)], 1.3); flags(empty('q', parent=e, loc=(0, -.3, -.75)), [(-.55, 0), (.55, 0)], 1.6, 3)
PICS3 = dict(larry=(larry, 14, 9), parrot=(parrot, 22, 6), dog=(dog, 16, 8), dice=(pair, 0, 24), cannon=(cannon, -28, 14), tramp=(tramp, 0, 30), hatch=(hatch, -8, 26), vane=(dial, 12, 8), bubbler=(bubbly, 0, 6), moneytree=(rich, 10, 8), balloon=(balloon, 14, 2), fire=(camp, 0, 24), flags=(row, 0, 6), galleon=(galleon, 16, 8), monster=(monster, 24, 8), goldpost=(goldpost, 14, 8), tank=(lambda e: tank(e, True), 12, 8))


if __name__ == '__main__':
    what, folder = sys.argv[1], sys.argv[2]; n = [int(a) for a in sys.argv[3:5] if a.isdigit()]; names = [a for a in sys.argv[3:] if not a.isdigit()]; os.makedirs(folder, exist_ok=True)
    if what == 'pics':
        for k, (f, yaw, up) in PICS3.items():
            if not names or k in names: H.shoot(k, f, yaw, up, folder, *(n + [256, 40][len(n):]))
    else:
        planks = lambda n, c, b=None, *_, **k: mat(n, b or c, .55, coat=.3)      # a model has one colour to a material, and no grain
        surf = planks; out = []
        for k, (f, s, up) in PETS3.items():
            if not names or k in names: G.alive(out, V.fresh, 'pet_' + k, f, s, up, 2.8, FINE.get(k, 320), 1)
        if not names or 'monster' in names: G.alive(out, V.fresh, 'monster', nessie, 1.0, 0, 4.5, 460, 2)
        for k, (f, s) in WON.items():
            if names and k not in names: continue
            e = V.fresh(); V.SOLID.clear(); f(e); bpy.context.view_layer.update(); q = V.model(G.everything(), 4.0, FINE.get(k, 240), 1); out.append(V.pack(k, q, V.shade([q])[0], s))
        V.write(os.path.join(folder, 'folk.bin'), {}, out)
