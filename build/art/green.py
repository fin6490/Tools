"""More of Lobster Pots' village (v0.12): the green and its beach, two more shops, the plot for your cottage, and
everything new you can buy: pets, clothes, hats, trimmings, things to build and fish to catch.
village.py uses the town half, and its cast() adds MORE; skippers.py uses the hats, the clothes and the trimmings."""
import village as V
from village import *
from village import D, hat
from pals import Ell, peg, side, face, flat, vinyl, dark
from harbour import felt
import harbour as H
import pals as PL
import props as PR
import skippers as K

BEACH = -2.2                      # south of here the green turns to sand
SAND_END = -9.6
def beach(y):
    """How high the sand is: level with the green, then down into the water. The game knows the same slope."""
    return 0 if y > BEACH else -1.35 * ((BEACH - y) / 7.4) ** 1.25


# ------------------------------------------------ the green ------------------------------------------------
def grass():
    e = empty('green'); g = mat('grass', '#83c763', .95, spots=(.35, '#92d06e', .55), bump=(2.5, .25)); sand = mat('sand', '#f2dca8', .95, spots=(.5, '#e8cd92', .5), bump=(3, .3)); wet = [(-1.5, '#c2a877'), (-.95, '#cdb383'), (-.7, '#ead3a0'), (0, '#f2dca8')]
    s2 = mat('sand2', '#f2dca8', .95, bump=(3, .3), grad=wet)
    bm = bmesh.new(); X = [-34.8 + i * .9 for i in range(21)]; Y = [BEACH + 1.4 - j * .62 for j in range(15)]; Q = [[bm.verts.new((x, y, beach(y) - .02 + (.05 * noise.noise((x * .5, y * .5, 3)) if y < BEACH - .4 else 0))) for x in X] for y in Y]
    for a, b in zip(Q, Q[1:]):
        for i in range(len(X) - 1): bm.faces.new((a[i], b[i], b[i + 1], a[i + 1]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); o = finish(bm, 'pavesand', s2, parent=e)
    if o.data.polygons[0].normal.z < 0: o.data.flip_normals()
    edge = [(x, BEACH + .55 + .28 * math.sin(x * 1.1) + .16 * math.sin(x * 2.7 + 1)) for x in [-34.8 + i * .5 for i in range(36)]] + [(-17.0, BEACH + .5)]
    bm = bmesh.new(); f = bm.faces.new([bm.verts.new((x, y, 0)) for x, y in edge + [(-17.0, 11.5), (-34.8, 11.5)]]); ex = bmesh.ops.extrude_face_region(bm, geom=[f]); bmesh.ops.translate(bm, vec=(0, 0, .05), verts=[v for v in ex['geom'] if isinstance(v, bmesh.types.BMVert)]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); finish(bm, 'pavegrass', g, False, parent=e)
    # a sandy path from the quay past the shops to the cottage, and one down to the beach
    pth = mat('path', '#ecdcb8', .9, cells=(1.3, '#d3bf95'), bump=(4, .2))
    def path(pts, w, z=.07):
        P = [Vector((*p, z)) for p in spline(pts, 40)]; bm = bmesh.new(); L_ = []
        for i, p in enumerate(P): d = (P[min(i + 1, len(P) - 1)] - P[max(0, i - 1)]).normalized(); n = Vector((-d.y, d.x, 0)); k = w / 2 * (1 + .08 * math.sin(i * 1.7)); L_.append((bm.verts.new(p + n * k), bm.verts.new(p - n * k)))
        for a, b in zip(L_, L_[1:]): bm.faces.new((a[0], a[1], b[1], b[0]))
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces); o = finish(bm, 'pavepath', pth, parent=e)
        if o.data.polygons[0].normal.z < 0: o.data.flip_normals()
    path([(-16.9, 4.4), (-18.6, 4.9), (-21.2, 5.3), (-24.4, 5.0), (-27.6, 4.8), (-29.4, 3.0), (-30.1, 1.4)], 1.9); path([(-21.4, 7.4), (-21.5, 5.4)], 1.5, .076); path([(-27.4, 7.4), (-27.5, 5.0)], 1.5, .076); path([(-24.4, 5.0), (-23.4, 2.6), (-22.4, -1.9)], 1.5, .082)
    # rocks where the beach ends, and by the quay wall
    rk = mat('rk', '#a79a8a', .9, bump=(2, .6))
    for x, y, r in ((-34.9, -3.2, .8), (-35.3, -5.0, 1.1), (-34.7, -6.6, .8), (-35.2, -8.2, 1.2), (-17.5, -4.6, .5), (-17.7, -5.9, .7), (-17.5, -7.2, .6), (-18.6, -7.6, .45)): ball('rk', r, rk, 9, parent=e, loc=(x, y, beach(y) + .05), rot=(R.random() * 3, R.random() * 3, 0), scale=(1, 1.1, .7))
    # a sprinkle of daisies and tufts
    for i in range(34):
        x, y = R.uniform(-34, -17.6), R.uniform(-.8, 11); 
        if abs(y - 5) < 1.4 or (abs(x + 23.4) < 1.4 and y < 5) or y > 7 and -31 < x < -18: continue
        ball('fl', .07, mat('fl', R.choice(('#ffffff', '#ffe27a', '#ff9fc0')), .6), 6, parent=e, loc=(x, y, .1), scale=(1, 1, .6))
def picket(e, a, b, n=None, h=.62):
    """A white fence from a to b."""
    a, b = Vector((*a, 0)), Vector((*b, 0)); l = (b - a).length; n = n or max(2, round(l / .3)); w = WHITE(); an = math.degrees(math.atan2(b.y - a.y, b.x - a.x))
    for i in range(n + 1): p = a.lerp(b, i / n); B(e, 'pk', (.12, .05, h), w, (p.x, p.y, h / 2 + .04), (0, 0, an), bev=.01)
    m = (a + b) / 2
    for z in (.22, .48): B(e, 'pr', (l, .04, .07), w, (m.x, m.y, z), (0, 0, an), bev=.005)
def pets():
    """Nell's: an old boat turned upside down makes a very good roof."""
    e, at = V.shop('pets', -21.2, 8.5, 0, 4.6, 3.4, (1.95, -1.0), -.35); w = planks('nw', '#8fd6c4', '#82cab8', .28, 9, line='#5a9f92', turn=False); z = 2.05; hl = planks('nh', '#e2653f', '#d85b37', .24, 9, line='#93341c', dirt=.25, turn=False); keel = mat('kl', '#fff3dc', .6)
    B(e, 'w', (4.6, 3.4, z), w, (0, 1.7, z / 2)); B(e, 'pl', (4.7, 3.5, .3), mat('pl', '#5f8f88', .9), (0, 1.7, .15))
    n, m = 26, 14; f = lambda t: max(.0, 1 - abs(t) ** 2.7) ** .75
    rings = [[(3.35 * t, 2.25 * f(t) * math.cos(math.pi * j / m), 1.75 * (f(t) ** .55) * math.sin(math.pi * j / m) ** .8 + .28 * abs(t) ** 3) for j in range(m + 1)] for t in [-1 + 2 * i / n for i in range(n + 1)]]
    skin(rings, 'keelroof', hl, close=False, parent=e, loc=(0, 1.6, z)); skin([[(r[0][0], r[0][1] * .98, r[0][2]), (r[-1][0], r[-1][1] * .98, r[-1][2])] for r in rings], 'under', keel, close=False, parent=e, loc=(0, 1.6, z))
    wire('gn', [(r[0][0] * 1.01, r[0][1] * 1.03, r[0][2] + .02) for r in rings[::2]], .09, keel, parent=e, loc=(0, 1.6, z), sides=1); wire('gn', [(r[-1][0] * 1.01, r[-1][1] * 1.03, r[-1][2] + .02) for r in rings[::2]], .09, keel, parent=e, loc=(0, 1.6, z), sides=1)
    wire('ke', [(r[m // 2][0], 0, r[m // 2][2] + .05) for r in rings[1:-1:2]], .08, keel, parent=e, loc=(0, 1.6, z), sides=1)
    door(e, -.35, '#e2653f', 1.0, 1.75); board(e, "NELL'S PETS", 3.0, .6, 2.62, '#fff3dc', '#1f6f68', y=-.78, size=.46, rot=(-12, 0, 0))
    for x, r in ((-1.62, .42), (1.35, .5)):      # portholes
        L8('ph', [(-.1, r + .1), (-.14, r + .05), (-.14, r - .04), (0, r - .04)], mat('br', '#ffc23a', .3, .8), 'y', 20, parent=e, loc=(x, .02, 1.28)); L8('pg', [(-.06, 0), (-.06, r)], glass(True), 'y', 16, parent=e, loc=(x, .02, 1.28))
    picket(e, (.75, -1.05), (.75, -.05), 3); picket(e, (.75, -1.05), (1.35, -1.05), 2); L8('bw', [(0, .2), (.14, .26), (.14, .2), (.06, .16), (.06, 0)], mat('bw', '#42b7f0', .4, coat=.4), parent=e, loc=(1.1, -.55, .05), seg=12)
    for i, (x, c) in enumerate(((-2.05, '#ffd23f'), (-1.62, '#ff7f98'))): ball('tb', .17, mat('tb', c, .5), 10, parent=e, loc=(x, -.5 - .2 * i, .2))
    kn = empty('kn', parent=e, loc=(2.9, .3, 0)); B(kn, 'kb', (1.0, .9, .7), planks('kb', '#e8b56a', '#dba75c', .2, 9, turn=False), (0, 0, .4)); gable(kn, 1.0, .9, .75, .45, mat('kb', '#e8b56a', .8), mat('kr', '#c94f3f', .7), .12, .06); L8('kd', [(-.02, 0), (-.02, .24), (.05, .24)], mat('dk', '#2b2230', .9), 'y', 14, parent=kn, loc=(0, -.46, .4)); V.SOLID.append((*at(2.9, .3), .62)); V.SOLID.append((*at(1.05, -.55), .45))
def pearl():
    """Pearl's: a shell over the door and the best windows on the coast."""
    e, at = V.shop('pearl', -27.6, 8.6, 0, 4.6, 3.4, (-1.95, -1.0), .2); w = plaster('lw', '#cdb8f2'); z = 3.0; wh = WHITE(); sh, sh2 = mat('sc1', '#ff9fc0', .45, coat=.4), mat('sc2', '#ffc4d8', .45, coat=.4)
    B(e, 'w', (4.6, 3.4, z), w, (0, 1.7, z / 2)); B(e, 'pl', (4.7, 3.5, .32), mat('pl', '#9a82c9', .85), (0, 1.7, .16)); B(e, 'co', (4.8, 3.6, .2), wh, (0, 1.7, z)); B(e, 'rf', (4.5, 3.3, .3), tiles('rf', '#7a62b8', '#6e57aa', '#4d3b80'), (0, 1.7, z + .2)); B(e, 'co2', (4.75, 3.55, .12), wh, (0, 1.7, z + .4))
    n = 9; c = empty('shell', parent=e, loc=(0, -.12, z - .02))      # a scallop: ribs fanning out from its hinge
    for i in range(n):
        a = math.pi * (i + .5) / n; r = 1.75 + .18 * math.sin(a); d = Vector((math.cos(a), 0, math.sin(a))); o = L8('rib', [(0, .02), (.35, .09), (r * .75, .27), (r * .93, .3), (r, .2), (r + .05, 0)], (sh, sh2)[i % 2], parent=c, seg=10); o.rotation_euler = d.to_track_quat('Z', 'Y').to_euler(); o.scale = (1, 1, 1)
    ball('prl', .34, mat('prl', '#fffafc', .1, coat=1), 16, parent=c, loc=(0, -.3, .22)); board(e, "PEARL'S", 2.3, .62, 2.62, '#fff6fb', '#8a3f78', y=-.3, size=.52, sp=1.08)
    door(e, .2, '#8a5cc9', 1.0, 1.95); 
    for s, x in ((-1, -1.42), (1, 1.62)):
        B(e, 'sw', (1.3, .16, 1.35), wh, (x, -.02, 1.28)); B(e, 'si', (1.14, .06, 1.19), mat('in', '#4a2f63', .8, emit=.25), (x, -.09, 1.28), bev=.005); B(e, 'sh', (1.4, .45, .08), wh, (x, -.2, .64))
    q = empty('md', parent=e, loc=(-1.42, -.2, .68)); L8('st', [(0, .16), (.05, .16), (.07, .03), (.3, .03), (.34, .2), (.62, .24), (.74, .12), (.8, 0)], mat('sd', '#f3e6d2', .6), parent=q, seg=12); L8('sf', [(-.09, .2), (-.02, .28), (.06, .28), (.1, .18)], mat('sf', '#ff5d6c', .8), parent=q, loc=(0, 0, .66), seg=14); B(q, 'sfe', (.12, .05, .34), mat('sf', '#ff5d6c', .8), (.12, -.24, .48), (0, -10, 0))
    q = empty('sg', parent=e, loc=(1.62, -.3, 1.08)); k = mat('sgk', '#22253a', .2, coat=1)
    for s in (-1, 1): L8('ln', [(-.03, 0), (-.03, .17), (.03, .17), (.03, 0)], k, 'y', 14, parent=q, loc=(s * .22, 0, 0))
    B(q, 'br', (.16, .04, .05), k, (0, 0, .04)); L8('st', [(0, .14), (.05, .14), (.07, .03), (.34, .03)], mat('sd', '#c98f5a', .6), parent=e, loc=(1.62, -.24, .68), seg=8)
    tub(e, 2.75, -.6, ('#cda8ff', '#ffffff', '#ff9fc0')); V.SOLID[-1] = (*at(2.75, -.6), .42)
def plot():
    """Your bit of land. The game puts up the sign, and then whatever you build."""
    e, at = V.shop('home', -31.2, 3.9, 24, 4.0, 3.2, None, 0, 1.5); V.WALLS[-1] = (*at(0, 1.55), 1.95, 1.5, 24); V.SHOPS['home']['door'] = at(0, -1.0); V.SHOPS['home']['spot'] = at(0, 0)
    B(e, 'yard', (4.7, 4.5, .06), mat('pavey', '#e6d3a6', .95, bump=(4, .3)), (0, 1.5, .06), bev=.02).name = 'paveyard'
    picket(e, (-2.4, -.75), (-2.4, 3.7)); picket(e, (2.4, -.75), (2.4, 3.7)); picket(e, (-2.4, 3.7), (2.4, 3.7)); picket(e, (-2.4, -.75), (-1.0, -.75)); picket(e, (1.0, -.75), (2.4, -.75))
    V.WALLS.extend([(*at(-1.7, -.75), .75, .05, 24), (*at(1.7, -.75), .75, .05, 24), (*at(-2.4, 1.5), .05, 2.25, 24), (*at(2.4, 1.5), .05, 2.25, 24)])
def bits():
    e = empty('gbits')
    for x, y in ((-19.0, 6.6), (-24.4, 6.7), (-29.6, 6.2), (-19.2, -.6), (-28.4, -.9)): lamp(e, x, y)
    for x, y, k in ((-18.3, 10.2, .85), (-24.4, 10.4, .9), (-31.6, 9.8, 1.0), (-33.6, 8.2, .8), (-34.0, .6, .7)): tree(e, x, y, 0, k, R.choice(('#5aa85a', '#6cb85f', '#7ac267'))); V.SOLID.append((x, y, .45))
    bench(e, -26.0, 6.4, 0); bench(e, -20.6, 1.3, 180 + 172)
    for x, y, c in ((-23.0, 7.6, ('#ff6f7d', '#ffffff')), (-30.7, 7.9, ('#ffd23f', '#ff8f3f'))): tub(e, x, y, c)
    # the beach: three huts, parasols, a sandcastle and somebody's boat
    for i, (y, c, c2) in enumerate(((-.95, '#ff7f7f', '#c94f4f'), (-2.75, '#ffd25a', '#d99a2a'), (-4.55, '#6fc6e8', '#2f86b0'))):
        q = empty('hut', parent=e, loc=(-33.6, y, beach(y - .6) + .12), rot=(0, 0, D(64))); w = planks('hw', c, '#fffaf0', .3, 9, line='#d8c9a8', dirt=.05); B(q, 'hb', (1.45, 1.4, 1.75), w, (0, .7, .95)); gable(q, 1.45, 1.4, 1.8, .62, w, mat('hr', c2, .7), .14, .08, .7, trim=WHITE()); B(q, 'hf', (1.7, 1.7, .14), planks('hfl', '#c99a62', '#b98a54', .2, 9), (0, .55, .06)); B(q, 'hd', (.62, .06, 1.35), mat('hd', c2, .6), (0, -.01, .8)); ball('kn', .04, mat('kn', '#ffc23a', .2, 1), 6, parent=q, loc=(.2, -.06, .78))
        for s in (-1, 1): B(q, 'hl', (.1, .1, .5), mat('hg', '#8d5a34', .8), (s * .6, 0, -.2))
        V.SOLID.append((-33.6 - .6, y + .3, 1.0))
    for x, y, a, c in ((-28.6, -4.0, 12, '#ff6a6a'), (-21.3, -4.3, -10, '#3fb0e0')):
        z = beach(y); q = empty('par', parent=e, loc=(x, y, z), rot=(D(-6), D(a), 0)); L8('pp', [(0, .04), (2.2, .04)], WHITE(), parent=q, seg=6); n = 10
        for i in range(n): a0, a1 = 2 * math.pi * i / n, 2 * math.pi * (i + 1) / n; skin([[(0, 0, 2.35)] * 2, [(.75 * math.cos(t), .75 * math.sin(t), 2.2) for t in (a0, a1)], [(1.35 * math.cos(t), 1.35 * math.sin(t), 1.82) for t in (a0, a1)]], 'pc', mat('pc', c if i % 2 else '#fffaf0', .8), close=False, parent=q).modifiers.new('s', 'SOLIDIFY').thickness = .03
        V.SOLID.append((x, y, .2)); d = empty('dc', parent=e, loc=(x + 1.0, y - .25, beach(y - .25)), rot=(0, 0, D(-14))); wd = mat('dw', '#c99a62', .7); cl = mat('dcl', c, .8)
        for s in (-1, 1): B(d, 'dl', (.06, 1.25, .07), wd, (s * .36, 0, .42), (38, 0, 0)); B(d, 'dl', (.06, .95, .07), wd, (s * .36, -.1, .34), (-32, 0, 0))
        skin([[(-.33, .46 - .92 * t, .82 - .62 * t - .22 * math.sin(math.pi * t)), (.33, .46 - .92 * t, .82 - .62 * t - .22 * math.sin(math.pi * t))] for t in [i / 8 for i in range(9)]], 'ds', cl, close=False, parent=d).modifiers.new('s', 'SOLIDIFY').thickness = .03; V.SOLID.append((x + 1.0, y - .25, .55))
    q = empty('cas', parent=e, loc=(-25.4, -4.9, beach(-4.9)), scale=.9); s = mat('cs', '#e6c787', .95, bump=(8, .4)); L8('mo', [(0, .95), (.16, .8), (.16, 0)], s, parent=q, seg=18)
    for x, y, h, r in ((-.42, -.3, .5, .2), (.42, -.3, .5, .2), (-.42, .35, .5, .2), (.42, .35, .5, .2), (0, 0, .95, .27)): L8('tw', [(.1, r * 1.05), (h, r * .92), (h, r * 1.15), (h + .12, r * 1.15), (h + .12, 0)], s, parent=q, loc=(x, y, 0), seg=10); 
    fin('fg', [(0, 0), (.3, -.09), (0, -.18)], .02, mat('fg', '#ff5d5d', .6), parent=q, loc=(.02, 0, 1.42)); wire('fp', [(0, 0, 1.0), (0, 0, 1.44)], .015, WHITE(), parent=q); V.SOLID.append((-25.4, -4.9, .8))
    q = empty('rb', parent=e, loc=(-18.9, -3.4, beach(-3.4) + .02), rot=(0, 0, D(64))); h = planks('rh', '#4a9ac0', '#418fb4', .16, 9, line='#2a6484', turn=False)
    rings = [[(1.35 * t, .58 * max(0, 1 - abs(t) ** 2.6) ** .8 * math.cos(math.pi * j / 10), .55 * max(0, 1 - abs(t) ** 2.6) ** .5 * math.sin(math.pi * j / 10)) for j in range(11)] for t in [-1 + 2 * i / 16 for i in range(17)]]; skin(rings, 'rbh', h, close=False, parent=q); wire('rk', [(r[5][0], 0, r[5][2] + .02) for r in rings[1:-1:2]], .04, WHITE(), parent=q); V.SOLID.append((-18.9, -3.4, .95))
    for x in range(-34, -16, 2): B(e, 'gw', (2.0, .35, .9), V.surf('gw', '#d9c8a4', '#cbb88f', '#a08c68', .55, .22, .02, dirt=.35), (x + 1, 13.0, .4)); B(e, 'gc', (2.04, .5, .12), mat('gc', '#f4ead2', .8), (x + 1, 13.0, .9))
def quayside():
    """The postbox, and the board where the village says what it's saving up for."""
    e = empty('qbits'); r = mat('pb', '#e2333f', .35, coat=.6); k = mat('pk', '#22263a', .5)
    q = empty('pbx', parent=e, loc=(3.55, 7.75, 0)); L8('bs', [(0, .36), (.22, .36), (.24, .31)], k, parent=q, seg=18); L8('bd', [(.22, .3), (1.32, .3), (1.34, .37), (1.42, .38), (1.5, .3), (1.58, .12), (1.6, 0)], r, parent=q, seg=18); B(q, 'sl', (.34, .06, .07), k, (0, -.29, 1.16), bev=.01); B(q, 'pl', (.26, .03, .2), mat('pw', '#fffaf0', .5), (0, -.3, .84), bev=.005); words(q, 'POST', .1, mat('pi', '#22263a', .5), (0, -.325, .84), th=.01); V.SOLID.append((3.55, 7.75, .38)); V.SHOPS['post'] = dict(door=(3.5, 6.75), face=0, reach=.85)
    q = empty('nb', parent=e, loc=(4.35, 3.5, 0)); wd = planks('nbw', '#a9713f', '#9c6636', .2, 9, turn=False)
    for s in (-1, 1): B(q, 'np', (.13, .13, 1.95), wd, (s * .78, 0, .97))
    B(q, 'nb', (1.7, .09, 1.05), planks('nbk', '#d8b27a', '#cda66c', .26, 9, turn=False), (0, -.03, 1.3)); B(q, 'nf', (1.82, .13, .1), wd, (0, -.03, 1.85)); B(q, 'nf', (1.82, .13, .1), wd, (0, -.03, .77)); gable(q, 1.7, .5, 1.95, .34, wd, mat('nr', '#3c5f92', .7), .18, .06)
    for x, z, w, h, c, a in ((-.48, 1.42, .44, .5, '#fffaf0', -4), (.02, 1.3, .4, .56, '#ffe9a8', 3), (.5, 1.4, .42, .46, '#bfe6f5', -2)): B(q, 'pp', (w, .02, h), mat('pp', c, .9), (x, -.09, z), (0, a, 0), bev=.002); ball('pin', .035, mat('pn', '#e2333f', .4), 6, parent=q, loc=(x, -.11, z + h * .42)); B(q, 'ln', (w * .7, .01, .03), mat('ln', '#8a9ab0', .8), (x, -.102, z + .05), (0, a, 0), bev=.001); B(q, 'ln', (w * .6, .01, .03), mat('ln', '#8a9ab0', .8), (x, -.102, z - .05), (0, a, 0), bev=.001)
    words(q, 'VILLAGE FUND', .15, mat('ni', '#fff3dc', .5), (0, -.1, 1.86), th=.01); V.WALLS.append((4.35, 3.5, .85, .12, 0)); V.SHOPS['fund'] = dict(door=(4.35, 2.7), face=0, reach=.8)
def cots():
    """More of the town, climbing the hill behind the green (with a gap for the big wheel)."""
    e = empty('cots'); W = ('#f3d27a', '#8fc6dc', '#f7efe0', '#f0a5b4', '#cfe3b4', '#e97862'); C = ('#8a5140', '#3f7fa6', '#b8553f', '#4a5a6c', '#5c6f86')
    for i, (x, y, k, a) in enumerate(((-18.6, 15.0, 1.4, 8), (-30.6, 15.4, 1.45, 6), (-34.8, 16.6, 1.5, 12), (-20.8, 20.8, 1.5, 4), (-28.4, 22.4, 1.5, 6), (-33.2, 22.0, 1.5, 10), (-24.6, 26.5, 1.6, 2), (-38.6, 14.6, 1.4, 16))): cottage(e, x, y, k, a, W[i % 6], C[i % 5], i)
    for x, y, k in ((-20.8, 14.4, .8), (-28.4, 14.2, .8), (-32.8, 14.3, .75), (-37, 20, 1.1), (-17.5, 18.5, .9), (-24.5, 22.5, 1.1), (-30.8, 26, 1.2), (-36.5, 25, 1.2), (-38.6, 4, 1.1), (-37.6, -2, 1), (-39.8, -6, 1.2), (-37.4, 9, 1)): tree(e, x, y, (hill(x, y) if y > 11 else 2.0) - .2, k, R.choice(('#5aa85a', '#6cb85f', '#7ac267')))
def cottage(e, x, y, k, a, wall, roof, i):
    q = empty('c', parent=e, loc=(x, y, hill(x, y) - .25), rot=(0, 0, D(a)), scale=k); w = plaster('cw', wall); w_, h = 1.9 + .3 * (i % 3), 1.75 + .25 * (i % 2); r = tiles('rf', roof, roof, '#2c3a4a')
    B(q, 'w', (w_, 1.8, h * 1.6), w, (0, .9, h * .8)); gable(q, w_, 1.8, h * 1.6, w_ * .5, w, r, .2, .08, .9, 'x' if i % 3 else 'y'); B(q, 'dr', (.45, .06, .95), mat('dr', ('#2f6f8f', '#e2574a', '#3f8f5a')[i % 3], .5), (-w_ * .22, -.02, .48))
    for u, z in ((w_ * .24, .95), (-w_ * .24, 2.05), (w_ * .24, 2.05)): B(q, 'wf', (.52, .06, .58), WHITE(), (u, -.01, z)); B(q, 'wg', (.4, .05, .46), glass(i % 4 == 1), (u, -.035, z), bev=.005); B(q, 'mv', (.04, .04, .46), WHITE(), (u, -.06, z), bev=.004)
    B(q, 'ch', (.28, .3, .7), mat('ch', '#b5644a', .8), (w_ * .3, 1.1, h * 1.6 + w_ * .4))
SITES = dict(fountain=(-23.4, 2.6, 1.35), band=(-26.4, .2, 1.75), statue=(-4.6, 3.6, .8), tree=(2.3, 4.6, .92), wheel=(-24.7, 16.4, 0))      # where things go once they're built
def green(): grass(); pets(); pearl(); plot(); bits(); quayside(); cots()


# ------------------------------------------------ pets ------------------------------------------------
def duck(e, col='#ffd23f'):
    y = vinyl('y', col, grad=[(-.7, '#f5a91f'), (0, col), (.6, '#ffe27a')]); o = vinyl('o', '#ff8a2a'); ball('body', 1, y, 40, parent=e, loc=(0, .18, 0), scale=(.8, 1.0, .64)); PL.cone(e, (0, 1.02, .16), (0, .8, .7), .3, .55, y)
    E = Ell((0, -.48, .86), (.58, .56, .55)); E.body(e, y, 40); face(e, E, 27, 12, .17, -9, caz=50, ck=.11, mw=0); p = peg(e, E.at(0, -6)); ball('bk', .27, o, 24, parent=p, loc=(0, -.1, .03), scale=(1, .95, .34)); ball('bk', .22, vinyl('o2', '#e86f16'), 24, parent=p, loc=(0, -.06, -.06), scale=(.9, .9, .3)); PL.cone(e, (0, -.46, 1.36), (.2, .3, 1), .09, .24, y)
    for s in (-1, 1): ball('wing', .5, vinyl('y2', '#ffc62e'), 28, parent=e, loc=(s * .74, .26, .1), scale=(.24, 1, .62)); ball('ft', .2, o, 16, parent=e, loc=(s * .3, -.18, -.66), scale=(1, 1.4, .3))
def cat(e):
    m = vinyl('m', '#f5a04a', rough=.5, grad=[(-1, '#e2842e'), (1, '#ffb566')]); w = vinyl('w', '#fff6e8', rough=.5); d = vinyl('d', '#d9752a', rough=.5); L8('bod', [(-.95, 0), (-.93, .62), (-.6, .7), (0, .52), (.35, .36), (.4, 0)], m, parent=e, seg=36); ball('bel', .5, w, 28, parent=e, loc=(0, -.26, -.42), scale=(.86, .8, 1.0))
    E = Ell((0, -.12, .78), (.7, .62, .58)); E.body(e, m, 44); face(e, E, 27, 2, .19, -13, caz=46, ck=.12, mel=-24, mw=.1); ball('mz', .2, w, 24, parent=peg(e, E.at(0, -17)), scale=(1.25, .5, .72)); ball('ns', .065, vinyl('n', '#ff7f98'), 14, parent=peg(e, E.at(0, -9, .06)), scale=(1.2, .7, .8))
    for s in (-1, 1):
        flat(e, 'ear', [(-.24, 0), (0, .46), (.24, 0)], m, .16, .06, (s * .4, -.1, 1.18), (0, s * 18, 0)); flat(e, 'ein', [(-.13, .02), (0, .28), (.13, .02)], vinyl('ei', '#ffb3b8'), .04, .015, (s * .4, -.2, 1.2), (0, s * 18, 0)); ball('paw', .2, w, 20, parent=e, loc=(s * .28, -.62, -.86), scale=(1, 1.3, .62)); ball('hip', .36, m, 24, parent=e, loc=(s * .5, -.05, -.66), scale=(.8, 1.1, .85))
        for j in (-1, 1): tube('wk', [(s * .2, -.72, .62 + j * .04), (s * .62, -.76, .64 + j * .12)], .012, w, parent=e)
    for i, z in enumerate((1.34, 1.3, 1.3)): flat(e, 'st', [(-.05, 0), (0, -.22), (.05, 0)], d, .05, .015, ((i - 1) * .15, -.36 - .02 * (i == 1), z), (-34, 0, 0))
    tube('tail', [(.3, .4, -.8), (.8, .5, -.7), (1.02, .45, -.2), (.86, .4, .2), (1.0, .36, .46)], .13, m, [1.1, 1, 1, .95, .8], parent=e); r = vinyl('nk', '#2c7fd8', rough=.6); torus('nk', .42, .09, r, 'z', parent=e, loc=(0, -.02, .26)); flat(e, 'nke', [(-.24, .06), (.24, .06), (0, -.34)], r, .07, .02, (0, -.48, .22), (-10, 0, 0))
def puffin(e):
    k, w, o = vinyl('k', '#2b2f42', grad=[(-1.2, '#23263a'), (1.2, '#3a4058')]), vinyl('w', '#ffffff'), vinyl('o', '#ff7a2a'); B = Ell((0, 0, 0), (.84, .78, 1.08)); B.body(e, k, 44); ball('bel', 1, w, 40, parent=e, loc=(0, -.15, -.2), scale=(.68, .72, .82))
    for s in (-1, 1): ball('fc', .42, w, 28, parent=e, loc=(s * .28, -.36, .5), scale=(1, .9, .95)); flat(e, 'wing', [(-.06, .36), (.2, .38), (.36, -.1), (.3, -.62), (.1, -.5), (-.05, -.1)], k, .18, .08, (s * .7, 0, .08), (0, -22, 0) if s > 0 else (0, 22, 180)); ball('ft', .26, o, 22, parent=e, loc=(s * .32, -.36, -1.04), scale=(1, 1.35, .4))
    E = Ell((0, -.13, .46), (.74, .68, .56)); face(e, E, 27, 12, .17, -8, caz=46, ck=.11, mw=0)
    for y0, y1, r0, r1, c in ((0, .16, .3, .27, '#4a5a78'), (.16, .22, .27, .25, '#ffd23f'), (.22, .44, .25, .16, '#ff7a2a'), (.44, .58, .16, .0, '#f2512f')): o_ = L8('bk', [(y0, r0), (y1, max(r1, .001))], vinyl('b' + c[1:3], c), 'z', parent=e, loc=(0, -.72, .44), seg=24); o_.rotation_euler = (D(98), 0, 0); o_.scale = (.52, 1.05, 1)
def hermit(e):
    PL.crab(e); a, b = vinyl('sa', '#b78bf0'), vinyl('sb', '#fff0d8'); x, y, z, r = 0, .55, .5, .86
    for i in range(6): ball('sh', r, a if i % 2 == 0 else b, 30, parent=e, loc=(x, y, z)); x, y, z, r = x + r * .36, y + r * .34, z + r * .62, r * .74
def star(e): PL.starfish(e); [bpy.data.objects.remove(o) for o in [o for o in bpy.data.objects if o.name.split('.')[0] == 'spk']]
def kraken(e): PL.kraken(e); [bpy.data.objects.remove(o) for o in [o for o in bpy.data.objects if o.name.split('.')[0] == 'spk']]
def pup(e): PL.seal(e)
PETS = dict(star=(star, .26, .1), duckling=(duck, .3, 0), hermit=(hermit, .23, 0), jelly=(PL.jellyfish, .27, .3), puffin=(puffin, .32, 0), pup=(pup, .3, 0), cat=(cat, .36, 0), kraken=(kraken, .25, 0))


# ------------------------------------------------ things to wear ------------------------------------------------
HEAD = Ell((0, 0, .35), (.84, .8, .84))
def shades(e):
    k = vinyl('sk', '#1d2033', rough=.12); g = mat('sg', '#ffc23a', .2, 1)
    for s in (-1, 1): p = peg(e, HEAD.at(s * 25, 7, .13)); flat(p, 'lens', [(-.3, .2), (0, .25), (.3, .2), (.3, -.02), (.16, -.24), (-.14, -.25), (-.3, -.06)], k, .09, .035); ball('gl', .07, mat('gg', '#9fd8ff', .2, emit=.4), 12, parent=p, loc=(-.13, -.06, .1), scale=(1.4, .2, .6)); tube('arm', [HEAD.at(s * 44, 12, .13)[0], HEAD.at(s * 66, 14, .08)[0], HEAD.at(s * 92, 14, .03)[0]], .035, g, parent=e)
    tube('br', [HEAD.at(a, 12, .19)[0] for a in (-9, 0, 9)], .045, g, parent=e)
def tash(e):
    b = vinyl('tb', '#4a2d1c', rough=.55); g = mat('mg', '#ffc23a', .2, 1); p = peg(e, HEAD.at(0, -9, .03))
    for s in (-1, 1): tube('ts', [(0, -.05, .02), (s * .16, -.09, -.05), (s * .36, -.05, -.05), (s * .5, .04, .08), (s * .46, .05, .18)], .095, b, [1.1, 1.25, .85, .5, .2], parent=p)
    q = peg(e, HEAD.at(26, 7, .15)); torus('mo', .29, .035, g, 'y', parent=q); tube('ch', [(.29, 0, 0), (.42, .06, -.3), (.4, .1, -.62), (.3, .06, -.8)], .018, g, parent=q)
def mask(e):
    y, gl = vinyl('my', '#ffd23f', rough=.4), mat('mgl', '#a9ecff', .05, coat=1); pts = [HEAD.at(az, el, .2)[0] for az, el in ((-48, 6), (-42, 22), (-20, 27), (0, 25), (20, 27), (42, 22), (48, 6), (42, -8), (22, -12), (7, -6), (0, -2), (-7, -6), (-22, -12), (-42, -8), (-48, 6))]
    tube('rim', pts, .075, y, parent=e)
    for s in (-1, 1): tube('str', [HEAD.at(s * a, 8, .06)[0] for a in (48, 68, 90, 120, 150, 180)], .06, vinyl('ms', '#2a3a4c', rough=.6), parent=e)
    p = [HEAD.at(30, -20, .1)[0], HEAD.at(52, -14, .22)[0], HEAD.at(74, 5, .16)[0]]; tube('sn', p + [p[-1] + Vector((.12, .05, .55)), p[-1] + Vector((.1, .1, 1.15))], .085, vinyl('mt', '#ff7a3a', rough=.4), parent=e); tube('st', [p[-1] + Vector((.1, .1, 1.0)), p[-1] + Vector((.1, .1, 1.24))], .1, y, parent=e)
def scarf(e):
    a, b = vinyl('fa', '#e2333f', rough=.7), vinyl('fb', '#fff6e8', rough=.7); n = 12
    for i in range(n): t0, t1 = 2 * math.pi * i / n, 2 * math.pi * (i + 1) / n; tube('sc', [(.62 * math.cos(t), .08 + .56 * math.sin(t), -.36) for t in (t0 - .03, (t0 * 2 + t1) / 3, (t0 + t1 * 2) / 3, t1 + .03)], .155, a if i % 2 else b, parent=e)
    q = empty('en', parent=e, loc=(.26, -.58, -.42), rot=(D(-6), D(-8), 0))
    for i in range(4): PR.box(q, 'e', (.13, .05, .085), a if i % 2 == 0 else b, .03, loc=(0, 0, -.1 - i * .165))
def bowtie(e):
    m = vinyl('bt', '#2f9f8f', rough=.5); d = vinyl('bd', '#fff6e8'); q = empty('bw', parent=e, loc=(0, -.66, -.36), rot=(D(-14), 0, 0))
    for s in (-1, 1):
        flat(q, 'w', [(s * .04, .06), (s * .4, .22), (s * .42, -.2), (s * .04, -.06)][::s], m, .16, .06)
        for x, z in ((.18, .04), (.31, .1), (.31, -.08)): ball('d', .035, d, 10, parent=q, loc=(s * x, -.085, z), scale=(1, .4, 1))
    ball('k', .1, m, 18, parent=q, loc=(0, -.03, 0), scale=(.8, 1, 1.1))
def chain(e):
    g = mat('cg', '#ffc23a', .18, 1)
    for i in range(26): t = 2 * math.pi * i / 26; torus('ln', .075, .03, g, 'y' if i % 2 else 'x', parent=e, loc=(.64 * math.cos(t), .06 + .62 * math.sin(t), -.36 - .16 * max(0, -math.sin(t)) ** 2))
    q = empty('md', parent=e, loc=(0, -.62, -.74), rot=(D(-6), 0, 0)); L8('m', [(-.05, 0), (-.05, .22), (.05, .22), (.05, 0)], g, 'y', 28, parent=q); PL.sparkle(q, (0, -.07, 0), .15, mat('ss', '#ff5d6c', .3))
def cape(e):
    m, i_ = vinyl('cp', '#c9252f', rough=.6), vinyl('ci', '#a81f2a', rough=.6); n = 24; f = lambda u, v, o=0: ((.5 + .72 * v ** .8) * math.sin(u * 1.15) * (1 + .03 * math.sin(u * 9) * v), .16 + (.42 + .5 * v) * math.cos(u * 1.05) + .07 * math.cos(u * 11) * v + o, -.2 - 1.55 * v + .05 * math.cos(u * 11) * v)
    for mm, o in ((m, .03), (i_, -.02)): skin([[f(-1.5 + 3.0 * a / n, v / 10, o) for a in range(n + 1)] for v in range(11)], 'cape', mm, close=False, parent=e)
    tube('hem', [f(-1.5 + 3.0 * a / 24, 1, 0) for a in range(25)], .05, mat('cg', '#ffc23a', .3, .6), parent=e); tube('col', [f(-1.6 + 3.2 * a / 12, 0, 0) for a in range(13)], .11, m, parent=e)
    for s in (-1, 1): ball('cl', .1, mat('cg', '#ffc23a', .18, 1), 16, parent=e, loc=(s * .42, -.42, -.24))
    tube('cc', [(-.42, -.46, -.24), (0, -.64, -.36), (.42, -.46, -.24)], .03, mat('cg', '#ffc23a', .18, 1), parent=e)
def drape(e):
    """The same cape for someone who's all head: it hangs from high on their back, clear of their fins."""
    m, i_ = vinyl('cp', '#c9252f', rough=.6), vinyl('ci', '#a81f2a', rough=.6); g = mat('cg', '#ffc23a', .3, .6); R = .84; n = 30; P = [(.80, .72), (.97, .5), (1.07, .22), (1.12, -.08), (1.17, -.4), (1.24, -.72), (1.33, -1.02), (1.4, -1.2)]
    def f(u, v, o=0):
        k = v * (len(P) - 1); j = min(int(k), len(P) - 2); t = k - j; r, z = [a + (b - a) * t for a, b in zip(P[j], P[j + 1])]; w = .09 * v ** .7 * math.cos(u * 9); a = u * (1.42 - .12 * v); return (R * (r + w + o) * math.sin(a), R * (r + w + o) * math.cos(a), .35 + R * (z + .03 * math.cos(u * 9) * v))
    for mm, o in ((m, .02), (i_, -.02)): skin([[f(-1 + 2 * a / n, v / 14, o) for a in range(n + 1)] for v in range(15)], 'cape', mm, close=False, parent=e)
    tube('hem', [f(-1 + 2 * a / 30, 1) for a in range(31)], .05, g, parent=e); tube('col', [f(-1 + 2 * a / 14, 0) for a in range(15)], .1, m, parent=e)
    for s in (-1, 1): ball('cl', .11, mat('cg', '#ffc23a', .18, 1), 16, parent=e, loc=f(s, 0))
def ring(e):
    a, b = vinyl('ra', '#ff7a3a'), vinyl('rb', '#ffffff'); n = 8
    for i in range(n): t0, t1 = 2 * math.pi * i / n, 2 * math.pi * (i + 1) / n; tube('rr', [(.74 * math.cos(t), .1 + .7 * math.sin(t), -.66) for t in (t0 - .02, (t0 * 2 + t1) / 3, (t0 + t1 * 2) / 3, t1 + .02)], .22, a if i % 2 else b, parent=e)
def wings(e):
    m = [vinyl('w1', '#7fd8ff', rough=.25), vinyl('w2', '#c9a4ff', rough=.25), vinyl('w3', '#ffb3dc', rough=.25)]
    for s in (-1, 1):
        for k, (pts, mm) in enumerate((([(0, 0), (.5, .9), (1.15, 1.35), (1.55, 1.05), (1.35, .35), (.6, -.12)], m[0]), ([(0, 0), (.62, -.05), (1.15, -.35), (1.1, -.95), (.62, -1.1), (.18, -.6)], m[1]))): q = empty('wg', parent=e, loc=(s * .3, .62 + .05 * k, -.05), rot=(0, 0, D(s * 16))); flat(q, 'w', [(x * s, z) for x, z in pts][::s], mm, .06, .025); flat(q, 'wi', [(x * s * .62 + s * .16, z * .62 + (.08 if k == 0 else -.1)) for x, z in pts][::s], m[2], .09, .03)
def jet(e):
    a, r, g = mat('ja', '#d3dde6', .25, .6), vinyl('jr', '#ff5a3c'), mat('jg', '#ffc23a', .25, .8)
    for s in (-1, 1): L8('tk', [(-1.0, 0), (-1.0, .26), (-.9, .3), (.25, .3), (.3, .26)], a, parent=e, loc=(s * .42, .78, -.05), seg=24); L8('ns', [(.28, .3), (.5, .22), (.72, 0)], r, parent=e, loc=(s * .42, .78, -.05), seg=24); L8('nz', [(-1.25, .3), (-1.2, .3), (-.98, .16)], mat('jn', '#4a5560', .4, .6), parent=e, loc=(s * .42, .78, -.05), seg=20); L8('fl', [(-2.0, 0), (-1.55, .17), (-1.25, .22), (-1.2, 0)], mat('jf', '#ffb52e', .5, emit=2), parent=e, loc=(s * .42, .78, -.05), seg=14); L8('bn', [(-.5, .31), (-.4, .32), (-.3, .31)], g, parent=e, loc=(s * .42, .78, -.05), seg=24)
    for s in (-1, 1): tube('sp', [(s * .42, .5, .1), (s * .74, .0, -.12), (s * .5, -.52, -.32), (s * .3, -.56, -.62)], .06, vinyl('js', '#2a3a4c', rough=.6), parent=e)
WEAR = dict(shades=shades, tash=tash, mask=mask, scarf=scarf, bowtie=bowtie, chain=chain, cape=cape, ring=ring, wings=wings, jet=jet)


# ------------------------------------------------ more hats ------------------------------------------------
def partyhat(q):
    a = mat('ph', '#ff5d9e', .5, coat=.3); C = [mat('pd', c, .5) for c in ('#ffd23f', '#5fd0ff', '#ffffff')]; lathe('cone', [(-.02, .5), (.0, .52), (1.2, .03), (1.22, 0)], a, 'z', parent=q)
    for i in range(26): z = .1 + .92 * (i / 26) ** 1.1; r = .5 * (1 - z / 1.24) + .012; t = i * 2.4; ball('dot', .06 - .02 * z, C[i % 3], 12, parent=q, loc=(r * math.cos(t), r * math.sin(t), z))
    f = mat('pf', '#ffd23f', .8, bump=(14, .8)); ball('pom', .17, f, 20, parent=q, loc=(0, 0, 1.24)); torus('tr', .51, .06, f, 'z', parent=q)
def topper(q):
    k = felt('tk', '#2a2d42'); lathe('crown', [(-.02, .5), (.1, .48), (.75, .54), (.86, .56), (.89, .52), (.89, 0)], k, 'z', parent=q); lathe('brim', [(.05, .48), (.03, .78), (.06, .9), (.03, .93), (-.02, .9), (-.04, .7), (-.03, .48)], k, 'z', parent=q); lathe('band', [(.04, .5), (.06, .52), (.25, .525), (.27, .5)], vinyl('tb', '#e2333f', rough=.5), 'z', parent=q); PL.cone(q, (.36, -.42, .2), (.25, -.05, 1), .09, .62, vinyl('tf', '#4fd0c0'), 12)
def propeller(q):
    C = ('#ff5d5d', '#ffd23f', '#42b7f0', '#59c678', '#ff9ae0', '#ffa24a'); n = 6
    for i in range(n): a0, a1 = 2 * math.pi * i / n, 2 * math.pi * (i + 1) / n; skin([[(.57 * math.cos(t) * math.cos(p), .57 * math.sin(t) * math.cos(p), .52 * math.sin(p)) for t in [a0 + (a1 - a0) * j / 8 for j in range(9)]] for p in [math.pi / 2 * k / 8 for k in range(9)]], 'g', mat('pg', C[i], .6), close=False, parent=q)
    torus('rim', .56, .055, mat('pr', '#fff6e8', .6), 'z', parent=q); fin('peak', [(-.4, 0), (-.3, .32), (0, .42), (.3, .32), (.4, 0)], .06, mat('pk', '#ff5d5d', .6), .02, parent=q, loc=(0, -.46, .02), rot=(D(98), 0, 0)); L8('sp', [(.48, .05), (.72, .05), (.74, .09), (.82, .09), (.84, 0)], mat('ps', '#ffc23a', .3, .8), parent=q, seg=14)
    for s in (-1, 1): ball('bl', .3, mat('pb', '#ff5d5d' if s > 0 else '#42b7f0', .4, coat=.5), 20, parent=q, loc=(s * .3, 0, .78), rot=(D(s * 24), 0, 0), scale=(1.05, .32, .1))
def blossom(q):
    lf = mat('bl', '#4f9a52', .8); C = ('#ff8fb8', '#fff6e8', '#ffd23f', '#c9a4ff', '#ff7f6a'); torus('wr', .54, .07, lf, 'z', parent=q, loc=(0, 0, .04))
    for i in range(14): t = 2 * math.pi * (i + .5) / 14; ball('lf', .14, lf, 12, parent=q, loc=(.57 * math.cos(t), .57 * math.sin(t), .02 + .06 * (i % 2)), rot=(0, 0, t), scale=(.6, 1, .3))
    for i in range(11):
        t = -math.pi / 2 + 2 * math.pi * i / 11; k = 1.5 - .06 * min(i, 11 - i); c = empty('b', parent=q, loc=(.58 * math.cos(t), .58 * math.sin(t), .12), rot=(D(58) * -math.sin(t) * -1, D(58) * math.cos(t), 0), scale=k); m = mat('bp', C[i % 5], .6)
        for j in range(5): a = 2 * math.pi * j / 5; ball('p', .1, m, 12, parent=c, loc=(.11 * math.cos(a), .11 * math.sin(a), 0), scale=(1, 1, .45))
        ball('c', .07, mat('bc', '#ffb52e', .5), 12, parent=c, loc=(0, 0, .04))
def jester(q):
    a, b, g = mat('ja', '#d42a86', .6), mat('jb', '#2fb3a4', .6), mat('jg', '#ffc23a', .2, 1); ball('cap', .55, a, 30, parent=q, loc=(0, 0, .02), scale=(1, 1, .72)); torus('rm', .54, .08, g, 'z', parent=q)
    for pts, m in (([(-.2, 0, .2), (-.6, 0, .62), (-1.0, 0, .6), (-1.12, -.02, .24)], b), ([(.2, 0, .2), (.6, 0, .62), (1.0, 0, .6), (1.12, -.02, .24)], b), ([(0, .02, .3), (0, .05, .85), (.12, .0, 1.18), (.42, -.05, 1.1)], a)): tube('h', pts, .27, m, [1.05, .85, .5, .16], parent=q); ball('bl', .13, g, 18, parent=q, loc=pts[-1])
    for i in range(9): t = -math.pi / 2 + 2 * math.pi * i / 9; PL.cone(q, (.55 * math.cos(t), .55 * math.sin(t), -.02), (math.cos(t) * .5, math.sin(t) * .5, -1), .13, .26, (a, b)[i % 2], 10)
def space(q):
    w, o, n = mat('sw', '#f4f7fb', .3, coat=.8), mat('so', '#ff7a3a', .4, coat=.5), 40; R_ = (1.06, 1.0, 1.04); c = (0, .1, -.62); pt = lambda th, t, k=1: (c[0] + R_[0] * k * math.sin(th) * math.cos(t), c[1] + R_[1] * k * math.cos(th), c[2] + R_[2] * k * math.sin(th) * math.sin(t))
    out = [[pt(D(118) * i / 16, 2 * math.pi * j / n) for j in range(n)] for i in range(17)]; inn = [[pt(D(118) * i / 16, 2 * math.pi * j / n, .93) for j in range(n)] for i in range(16, -1, -1)]; skin(out + inn, 'helm', w, parent=q); tube('rm', [pt(D(118), 2 * math.pi * j / 20, .97) for j in range(21)], .085, o, parent=q)
    tube('an', [(.62, .1, .18), (.74, .1, .58)], .03, mat('sk', '#4a5560', .4, .6), parent=q); ball('al', .09, mat('sl', '#ff4a4a', .3, emit=1.5), 16, parent=q, loc=(.75, .1, .64))
    for s in (-1, 1): L8('ear', [(-.06, .2), (.08, .2), (.12, .12), (.12, 0)], o, 'x', 20, parent=q, loc=(s * 1.0, .1, -.6), rot=(0, 0, 0 if s > 0 else math.pi))
HATS = dict(partyhat=((-8, 10, 0), .8, 1.1, .05), topper=((-7, 6, 0), .92, 1.04, .06), propeller=((-6, 4, 0), 1.0, 1.0, .06), blossom=((-8, 4, 0), 1.0, 1.0, .06), jester=((-5, 3, 0), .95, 1.02, .06), space=((0, 0, 0), 1.0, 1.0, 0))      # how each sits: turn, size, height, back
BUILD = dict(partyhat=partyhat, topper=topper, propeller=propeller, blossom=blossom, jester=jester, space=space)


# ------------------------------------------------ more for the boat ------------------------------------------------
def b_sail(e):
    """A striped sail, up behind the skipper."""
    a, w = mat('sa', '#ff6a5c', .8), mat('sw', '#fff8ea', .8); n = 7
    for i in range(n):
        z0, z1 = .78 + 1.42 * i / n, .78 + 1.42 * (i + 1) / n; f = lambda z: -.86 + 2.35 * max(0, 1 - (z - .78) / 1.42) ** .8; g = lambda x, z: .3 + .2 * math.sin(math.pi * min(1, max(0, (x + .9) / 2.4))) * math.sin(math.pi * (z - .78) / 1.5)
        skin([[(-.9 + (f(z) + .9) * u / 10, g(-.9 + (f(z) + .9) * u / 10, z), z) for u in range(11)] for z in (z0, (z0 + z1) / 2, z1)], 'sl', a if i % 2 else w, close=False, parent=e).modifiers.new('s', 'SOLIDIFY').thickness = .03
    tube('bm', [(-.95, .24, .74), (1.56, .3, .74)], .035, mat('wood', '#b87c48', .55), parent=e); tube('ms', [(-.95, .06, 1.2), (-.95, .06, 2.28)], .04, mat('wood', '#b87c48', .55), parent=e)
def b_balloons(e):
    C = ('#ff5d5d', '#ffd23f', '#42b7f0', '#7ce08a', '#ff9ae0'); P = ((-1.72, .02, 1.5), (-1.42, .22, 1.72), (-1.8, .2, 1.98), (-1.36, .3, 2.06), (-1.6, .12, 1.78))
    for p, c in zip(P, C): m = mat('bn', c, .15, coat=1); ball('bn', .2, m, 28, parent=e, loc=p, scale=(1, 1, 1.18)); PL.cone(e, (p[0], p[1], p[2] - .23), (0, 0, 1), .05, .08, m, 10); tube('st', [(p[0], p[1], p[2] - .24), ((p[0] - 1.6) / 2, .08, 1.0), (-1.55, 0, .62)], .011, mat('ss', '#fff6dc', .8), parent=e)
def b_teeth(e):
    """A shark's grin, painted on the bow."""
    from mathutils.bvhtree import BVHTree
    bpy.context.view_layer.update(); h = next(o for o in bpy.data.objects if o.name.startswith('hull')); me = h.data; mw = e.matrix_world.inverted() @ h.matrix_world; tr = BVHTree.FromPolygons([mw @ v.co for v in me.vertices], [tuple(p.vertices) for p in me.polygons])
    def on(x, z, out): q = tr.ray_cast(Vector((x, -3, z)), Vector((0, 1, 0))); y = q[0].y if q[0] else -.1; return (x, y - out, z)
    def patch(name, f, m, out, n=16, k=5): skin([[on(*f(i / n, j / k), out) for i in range(n + 1)] for j in range(k + 1)], name, m, close=False, parent=e)
    lo = lambda u: -.3 + .28 * u ** 1.6; hi = lambda u: -.1 + .38 * u ** 1.2; X = lambda u: .42 + 1.28 * u
    patch('mou', lambda u, v: (X(u), lo(u) + (hi(u) - lo(u)) * v), mat('tm', '#7a1c34', .6), .02); w = mat('tt', '#ffffff', .3, coat=.6); n = 6
    for i in range(n):
        for up in (0, 1): c = (i + (.5 if up else .95)) / (n + .4); r = .062; a = [(X(c - r), (hi if up else lo)(c - r)), (X(c + r), (hi if up else lo)(c + r)), (X(c), (hi(c) - .15) if up else (lo(c) + .13))]; skin([[on(*(Vector(a[0]).lerp(Vector(a[1]), t)), .035) for t in (0, .5, 1)], [on(*(Vector(a[0]).lerp(Vector(a[1]), t).lerp(Vector(a[2]), .55)), .035) for t in (0, .5, 1)], [on(*a[2], .035)] * 3], 'tth', w, close=False, parent=e)
    ex, ez = 1.2, .47; ball('ew', .13, w, 20, parent=e, loc=on(ex, .3, .0), scale=(1, .4, 1)); p = on(ex, .3, .05); ball('ep', .07, dark(), 16, parent=e, loc=(p[0] + .03, p[1] - .01, p[2]), scale=(1, .4, 1))
def b_duck(e):
    """The biggest rubber duck in the harbour, on the wheelhouse roof."""
    duck(empty('dk', parent=e, loc=(-.72, .02, 1.5), rot=(0, 0, D(38)), scale=.42))
BOATS = dict(sail=b_sail, balloons=b_balloons, teeth=b_teeth, duck=b_duck)


# ------------------------------------------------ homes, and what goes round them ------------------------------------------------
def pal(i, c, **k): return mat(f'pal{i}', c, .55, **k)              # painted by the game: 0-1 the dark of your boat, 2-3 its paint, 4 its roof, 5 its flag
def pane(c='#8fd0e6'): return mat('pane', c, .1)                    # lit from inside in the evening
def bulb(c): return mat('bulb', c, .3)                              # shines its own colour in the evening
def win(e, x, z, w=.6, h=.75, y=0, sh=True):
    fr = WHITE(); B(e, 'wf', (w + .16, .1, h + .16), fr, (x, y - .03, z)); B(e, 'wg', (w, .06, h), pane(), (x, y - .075, z), bev=.005); B(e, 'mv', (.05, .05, h), fr, (x, y - .1, z), bev=.005); B(e, 'mh', (w, .05, .05), fr, (x, y - .1, z), bev=.005); B(e, 'sill', (w + .24, .18, .07), fr, (x, y - .08, z - h / 2 - .1), bev=.015)
    if sh: [B(e, 'sht', (.2, .06, h + .1), pal(5, '#ffc928'), (x + s * (w / 2 + .2), y - .05, z), bev=.01) for s in (-1, 1)]
def front(e, x, y=0, w=.85, h=1.7):
    B(e, 'df', (w + .18, .12, h + .1), WHITE(), (x, y - .04, h / 2 + .05)); B(e, 'dr', (w, .1, h), pal(5, '#ffc928'), (x, y - .09, h / 2)); B(e, 'dl', (w * .6, .04, .34), pane(), (x, y - .15, h * .78), bev=.01); ball('kn', .05, mat('kn', '#8a5a1c', .3), 8, parent=e, loc=(x + w * .32, y - .17, h * .47)); B(e, 'st', (w + .4, .5, .14), mat('st', '#cdb891', .8), (x, y - .25, .07))
def lines(e, w, d, z, n, c, y=0): [B(e, 'ln', (w + .02, d + .02, .025), mat('ln', c, .8), (0, y + d / 2, z * (i + 1) / (n + 1)), bev=.002) for i in range(n)]
def home0(e):
    wd = mat('wd', '#a9713f', .7); B(e, 'p', (.14, .14, 1.9), wd, (0, 1.2, .95)); B(e, 'b', (1.9, .1, 1.0), mat('bd', '#fff6e0', .7), (0, 1.1, 1.45)); B(e, 'f', (2.02, .08, 1.12), wd, (0, 1.13, 1.45)); words(e, 'FOR', .36, mat('ik', '#c23c3c', .5), (0, 1.03, 1.7), th=.02); words(e, 'SALE', .46, mat('ik', '#c23c3c', .5), (0, 1.03, 1.28), th=.02)
    for x, y, k in ((-1.2, .7, .9), (1.3, 1.6, 1.1), (.9, .3, .7)):
        for j in range(5): a = j * 1.3; PL.cone(e, (x + .12 * math.cos(a), y + .12 * math.sin(a), .05), (.4 * math.cos(a), .4 * math.sin(a), 1), .05 * k, .42 * k, mat('gr', '#5aa85a', .9), 5)
def home1(e):
    """A boathouse with a bed in it."""
    B(e, 'w', (2.5, 2.0, 1.9), pal(3, '#f0604c'), (0, 1.3, .95)); lines(e, 2.5, 2.0, 1.9, 6, '#ffffff', .3); q = empty('g', parent=e, loc=(0, .3, 0)); gable(q, 2.5, 2.0, 1.9, 1.0, pal(3, '#f0604c'), pal(4, '#2f7fb8'), .22, .1, 1.0, trim=WHITE()); front(e, -.45, .3); win(e, .7, 1.05, .5, .55, .3, False)
    for i in range(8): a0, a1 = 2 * math.pi * i / 8, 2 * math.pi * (i + 1) / 8; wire('lr', [(.24 * math.cos(t), 0, .24 * math.sin(t)) for t in (a0, (a0 + a1) / 2, a1)], .07, mat('la', '#ff7a3a' if i % 2 else '#ffffff', .5), parent=e, loc=(0, .2, 2.35), sides=1)
    barrel(e, 1.65, .55, k=.8, solid=False); B(e, 'oar', (.1, .06, 1.9), mat('wd', '#c99a62', .7), (-1.36, .5, .95), (0, 7, 0)); B(e, 'oar', (.24, .06, .5), mat('wd', '#c99a62', .7), (-1.25, .5, 1.85), (0, 7, 0))
def home2(e):
    """A proper cottage."""
    w = pal(3, '#f0604c'); B(e, 'w', (3.3, 2.4, 2.2), w, (0, 1.5, 1.1)); B(e, 'pl', (3.4, 2.5, .28), mat('pl', '#cdb891', .8), (0, 1.5, .14)); q = empty('g', parent=e, loc=(0, .3, 0)); gable(q, 3.3, 2.4, 2.2, 1.35, w, pal(4, '#2f7fb8'), .28, .13, 1.2, 'y', trim=WHITE()); front(e, 0, .3, .9, 1.75)
    B(e, 'pr', (1.4, .7, .1), pal(4, '#2f7fb8'), (0, .05, 2.08), (18, 0, 0)); [B(e, 'pp', (.09, .09, 1.95), WHITE(), (s * .6, -.2, .97)) for s in (-1, 1)]
    for s in (-1, 1): win(e, s * 1.1, 1.2, .55, .75, .3); [ball('fl', .075, mat('fl', c, .6), 6, parent=e, loc=(s * 1.1 + (j - 1.5) * .15, .14, .78)) for j, c in enumerate(('#ff6f8f', '#ffffff', '#ffd23f', '#ff6f8f'))]
    d = empty('dm', parent=e, loc=(0, .62, 2.35)); B(d, 'dw', (.9, .8, .75), w, (0, .4, .37)); gable(d, .9, .8, .74, .42, w, pal(4, '#2f7fb8'), .12, .08, .4); win(d, 0, .42, .4, .42, 0, False); B(e, 'ch', (.42, .42, 1.0), mat('chb', '#b5644a', .8), (1.15, 1.9, 3.1)); B(e, 'cc', (.54, .54, .1), mat('cc', '#d8c39d', .8), (1.15, 1.9, 3.6))
def home3(e):
    """The captain's house: two floors, a balcony and a lighthouse of its own."""
    w = pal(3, '#f0604c'); B(e, 'w', (2.7, 2.4, 3.7), w, (-.42, 1.5, 1.85)); B(e, 'pl', (3.5, 2.55, .3), mat('pl', '#cdb891', .8), (0, 1.5, .15)); B(e, 'bn', (2.8, 2.5, .12), WHITE(), (-.42, 1.5, 1.95)); q = empty('g', parent=e, loc=(-.42, .3, 0)); gable(q, 2.7, 2.4, 3.7, 1.35, w, pal(4, '#2f7fb8'), .24, .13, 1.2, trim=WHITE())
    front(e, -.42, .3, .9, 1.65); win(e, -1.28, 1.2, .42, .7, .3); win(e, .44, 1.2, .42, .7, .3, False); win(e, -1.05, 2.85, .5, .75, .3); win(e, .2, 2.85, .5, .75, .3); L8('ow', [(-.06, 0), (-.06, .24), (0, .3), (.05, .3)], pane(), 'y', 18, parent=e, loc=(-.42, .27, 4.2)); L8('or', [(0, .25), (-.08, .26), (-.08, .34), (0, .35)], WHITE(), 'y', 18, parent=e, loc=(-.42, .27, 4.2))
    B(e, 'bl', (2.0, .6, .1), WHITE(), (-.42, .02, 2.1)); [B(e, 'br', (.05, .05, .4), WHITE(), (-1.38 + i * .24, -.25, 2.34)) for i in range(9)]; B(e, 'bh', (2.0, .07, .06), WHITE(), (-.42, -.25, 2.56)); [B(e, 'bs', (.09, .09, 2.05), WHITE(), (-.42 + s * .92, -.22, 1.02)) for s in (-1, 1)]
    t = empty('tw', parent=e, loc=(1.32, 1.15, 0)); C = [WHITE(), pal(2, '#e8503f')]
    for i in range(5): r0, r1 = .68 - .035 * i, .68 - .035 * (i + 1); L8('t', [(i * .98, r0), ((i + 1) * .98, r1)], C[i % 2], parent=t, seg=20)
    L8('gl', [(4.88, .3), (4.88, .72), (5.0, .72), (5.0, .3)], mat('gk', '#2a3644', .5), parent=t, seg=20); L8('ln', [(5.0, .36), (5.65, .36)], bulb('#ffe9a0'), parent=t, seg=14); L8('dm', [(5.65, .54), (5.95, .3), (6.15, .06), (6.2, 0)], pal(2, '#e8503f'), parent=t, seg=18); win(t, 0, 2.5, .3, .45, -.62, False)
def garden(e):
    """An arch of roses at the gate, beds along the fence, and a gnome."""
    lf = mat('lf', '#4f9a52', .85); C = ('#ff6f8f', '#ffffff', '#ffd23f', '#ff8f3f', '#b58cff')
    P = [(-.95, -.78, 0), (-.95, -.78, 1.3), (-.7, -.78, 1.95), (0, -.78, 2.25), (.7, -.78, 1.95), (.95, -.78, 1.3), (.95, -.78, 0)]; wire('ar', P, .09, lf, bends=4, parent=e, sides=1); Q = spline(P, 26)
    for i, p in enumerate(Q[2:-2]): ball('rs', .13, mat('rs', ('#ff6f8f', '#ffd0dc', '#ff8fb0')[i % 3], .6), 8, parent=e, loc=(p[0] + .06 * math.sin(i * 2), p[1] - .08 * math.cos(i * 1.7), p[2] + .05 * math.cos(i * 3))); ball('lv', .15, lf, 7, parent=e, loc=(p[0], p[1] + .05, p[2]), scale=(1, .8, .8))
    for s in (-1, 1):
        B(e, 'bd', (1.15, .5, .14), mat('sl', '#6b4a34', .95), (s * 1.72, -.38, .12))
        for i in range(8): x, y = s * 1.72 + (i % 4 - 1.5) * .28, -.48 + .22 * (i // 4); B(e, 'sm', (.03, .03, .26), lf, (x, y, .3)); ball('fw', .1, mat('fw', C[(i + (s > 0)) % 5], .6), 8, parent=e, loc=(x, y, .46 + .05 * (i % 2)), scale=(1, 1, .75))
    g = empty('gn', parent=e, loc=(-1.05, -.35, .08), scale=.62); ball('gb', .3, mat('gb', '#3f7fd0', .6), 14, parent=g, loc=(0, 0, .3), scale=(1, .9, 1.05)); ball('gh', .22, mat('gh', '#ffc9a0', .6), 14, parent=g, loc=(0, -.03, .72)); PL.cone(g, (0, 0, .82), (0, .1, 1), .23, .6, mat('gc', '#e2333f', .6), 12); ball('gd', .2, mat('gd', '#ffffff', .8), 12, parent=g, loc=(0, -.12, .56), scale=(1, .7, 1.25)); [ball('gf', .13, mat('gf', '#5b3a22', .6), 10, parent=g, loc=(s * .15, -.1, .08), scale=(1, 1.4, .7)) for s in (-1, 1)]
def hottub(e):
    """A hot tub, with a duck in it."""
    w = mat('wd', '#b57a45', .65); n = 16
    for i in range(n): a = 2 * math.pi * i / n; B(e, 'sv', (.37, .1, .86), w if i % 2 else mat('wd2', '#a56c3c', .65), (.92 * math.cos(a), .92 * math.sin(a), .43), (0, 0, math.degrees(a) + 90), bev=.02)
    for z in (.2, .66): L8('hp', [(z, .98), (z, 1.0), (z + .07, 1.0), (z + .07, .98)], mat('hp', '#4a5560', .5), parent=e, seg=24)
    L8('wa', [(.74, 0), (.76, .9)], bulb('#5fd8f0'), parent=e, seg=24)
    for i in range(12): a = i * 2.4; r = .2 + .05 * i; ball('fo', .1 + .03 * (i % 3), mat('fo', '#ffffff', .9), 8, parent=e, loc=(r * math.cos(a), r * math.sin(a), .8), scale=(1, 1, .55))
    duck(empty('d', parent=e, loc=(.3, -.35, .98), rot=(0, 0, D(-20)), scale=.24)); B(e, 'sp', (.7, .4, .2), w, (.2, -1.2, .1)); B(e, 'sp', (.7, .22, .4), w, (.2, -1.08, .2))
def scope(e):
    b, k = mat('br', '#e0a83a', .3), mat('tk', '#5b3a22', .6)
    for i in range(3): a = 2 * math.pi * i / 3 + .5; wire('lg', [(0, 0, 1.0), (.38 * math.cos(a), .38 * math.sin(a), 0)], .035, k, parent=e, sides=1)
    q = empty('q', parent=e, loc=(0, 0, 1.08), rot=(D(-24), 0, D(-24))); L8('t', [(-.55, 0), (-.55, .08), (-.4, .08), (-.4, .1), (.1, .1), (.1, .14), (.62, .15), (.66, .17), (.7, .17)], b, 'y', 16, parent=q, rot=(0, 0, math.pi)); L8('gl', [(.68, 0), (.68, .15)], pane('#bfeaff'), 'y', 16, parent=q, rot=(0, 0, math.pi))
HOMES = dict(home0=home0, home1=home1, home2=home2, home3=home3, garden=garden, tub=hottub, scope=scope)


# ------------------------------------------------ what the village can build ------------------------------------------------
def fountain(e):
    s, s2 = mat('st', '#efe0c0', .8), mat('st2', '#d9c49a', .8); wa = bulb('#5fc8ee'); L8('b', [(0, 1.3), (.4, 1.3), (.5, 1.38), (.58, 1.38), (.6, 1.16), (.42, 1.12), (.3, 0)], s, parent=e, seg=28); L8('w', [(.46, 0), (.47, 1.16)], wa, parent=e, seg=24); L8('p', [(.3, .22), (.6, .2), (.8, .14), (1.2, .13), (1.25, .5), (1.36, .62), (1.42, .62), (1.42, .5), (1.32, .4), (1.32, 0)], s2, parent=e, seg=20); L8('w', [(1.36, 0), (1.37, .5)], wa, parent=e, seg=18); L8('p', [(1.36, .1), (1.75, .07), (1.8, .2)], s2, parent=e, seg=14)
    q = empty('fi', parent=e, loc=(0, 0, 2.12), rot=(D(-52), 0, 0), scale=.52); g = mat('go', '#ffc23a', .25, .9); b = side(q); loft('b', [(-.95, 0, 0, 0), (-.8, 0, .2, .18), (-.3, 0, .44, .34), (.3, 0, .34, .24), (.8, 0, .13, .1)], g, 16, 14, parent=b); flat(b, 't', [(.7, 0), (1.15, .42), (1.4, .4), (1.2, 0), (1.4, -.4), (1.15, -.42)], g, .1, .04); flat(b, 'd', [(-.3, .36), (0, .72), (.4, .56), (.4, .26)], g, .08, .03)
def jets(e):
    """The fountain's water, on its own so the game can make it dance."""
    w = mat('wa', '#c4f0ff', .1); tube('up', [(0, -.35, 0), (0, -.5, .45), (0, -.62, .3), (0, -.7, -.5)], .05, w, [1.2, 1, .9, .5], parent=e)
    for i in range(8): a = 2 * math.pi * (i + .5) / 8; c, s = math.cos(a), math.sin(a); tube('j', [(.52 * c, .52 * s, -.72), (.68 * c, .68 * s, -.6), (.8 * c, .8 * s, -.9), (.86 * c, .86 * s, -1.62)], .035, w, [1.2, 1, .9, .6], parent=e)
def bandstand(e):
    n = 8; wh, bl, rd = mat('wh', '#fffaf0', .5), mat('bl', '#3f7fc4', .5), mat('rd', '#ff7f6a', .6); L8('fl', [(0, 1.72), (.34, 1.72), (.4, 1.66), (.4, 0)], mat('fw', '#d9a766', .7), parent=e, seg=n, rot=(0, 0, math.pi / 8)); L8('sk', [(.02, 1.74), (.3, 1.74)], bl, parent=e, seg=n, rot=(0, 0, math.pi / 8)); B(e, 'sp', (1.0, .4, .2), wh, (0, -1.85, .1))
    for i in range(n):
        a = 2 * math.pi * (i + .5) / n; c, s = math.cos(a), math.sin(a); L8('po', [(.4, .06), (2.5, .05)], wh, parent=e, loc=(1.52 * c, 1.52 * s, 0), seg=8); a2 = a + 2 * math.pi / n; skin([[(0, 0, 3.7)] * 2, [(.7 * math.cos(t), .7 * math.sin(t), 3.42) for t in (a, a2)], [(1.86 * math.cos(t), 1.86 * math.sin(t), 2.5) for t in (a, a2)]], 'rf', rd if i % 2 else wh, close=False, parent=e).modifiers.new('s', 'SOLIDIFY').thickness = .05
        if not (s < -.8):
            m = ((c + math.cos(a2)) / 2 * 1.52, (s + math.sin(a2)) / 2 * 1.52)
            if math.sin(a) > -.8 and math.sin(a2) > -.8 or i in (3, 0): B(e, 'ra', (1.1, .05, .06), wh, (m[0], m[1], .95), (0, 0, math.degrees((a + a2) / 2) + 90)); B(e, 'ra', (1.1, .04, .04), wh, (m[0], m[1], .65), (0, 0, math.degrees((a + a2) / 2) + 90))
        ball('lb', .08, bulb('#ffe27a'), 8, parent=e, loc=(1.8 * c, 1.8 * s, 2.42))
    ball('tp', .13, mat('go', '#ffc23a', .3), 12, parent=e, loc=(0, 0, 3.78)); L8('dr', [(.42, .32), (.98, .32), (.98, 0)], mat('dd', '#e2333f', .5), parent=e, loc=(-.82, -.62, 0), seg=16); L8('dh', [(.96, .33), (1.02, .33), (1.02, 0)], wh, parent=e, loc=(-.82, -.62, 0), seg=16); w = mat('bw', '#a5622c', .5)
    q = empty('bs', parent=e, loc=(.86, -.62, .42), rot=(D(-8), D(8), 0)); ball('b1', .3, w, 16, parent=q, loc=(0, 0, .34), scale=(1, .5, 1.1)); ball('b2', .22, w, 16, parent=q, loc=(0, 0, .74), scale=(1, .5, 1)); B(q, 'nk', (.07, .06, .8), mat('bn', '#3b2418', .6), (0, -.04, 1.2))
def plinth(e):
    s, s2 = mat('st', '#efe0c0', .8), mat('st2', '#d9c49a', .8); B(e, 'a', (1.5, 1.5, .25), s2, (0, 0, .12)); B(e, 'b', (1.15, 1.15, .95), s, (0, 0, .7)); B(e, 'c', (1.35, 1.35, .14), s2, (0, 0, 1.22)); B(e, 'p', (.75, .05, .36), mat('go', '#ffc23a', .3), (0, -.59, .72)); [B(e, 'l', (.5 - .1 * i, .02, .035), mat('gi', '#8a5a1c', .6), (0, -.62, .79 - .12 * i), bev=.002) for i in range(2)]
def frame_(e):
    """The big wheel's legs. The wheel turns about (0, 0, 4.1)."""
    w = mat('wh', '#fffaf0', .5)
    for y in (-.55, .55):
        for s in (-1, 1): wire('lg', [(s * 1.75, y * 1.5, -1.0), (0, y, 4.1)], .1, w, parent=e, sides=1)
        wire('cr', [(-.98, y * 1.25, 1.2), (.98, y * 1.25, 1.2)], .06, w, parent=e, sides=1)
    L8('hb', [(-.75, .2), (.75, .2)], mat('rd', '#ff5d5d', .5), 'y', 16, parent=e, loc=(0, 0, 4.1)); B(e, 'bk', (.9, .8, 1.1), mat('bo', '#42b7f0', .6), (-2.3, -.4, .2)); gable(empty('q', parent=e, loc=(-2.3, -.8, 0)), .9, .8, .75, .35, mat('bo', '#42b7f0', .6), mat('rd', '#ff5d5d', .5), .12, .06, .4)
def rim(e):
    a, n = mat('ra', '#ff7f98', .5), 8
    for y in (-.42, .42):
        wire('rm', [(3.3 * math.cos(2 * math.pi * i / 24), y, 3.3 * math.sin(2 * math.pi * i / 24)) for i in range(25)], .07, a, parent=e, sides=1); wire('ri', [(1.7 * math.cos(2 * math.pi * i / 16), y, 1.7 * math.sin(2 * math.pi * i / 16)) for i in range(17)], .04, a, parent=e, sides=1)
        for i in range(n): t = 2 * math.pi * i / n; wire('sp', [(0, y, 0), (3.3 * math.cos(t), y, 3.3 * math.sin(t))], .04, mat('wh', '#fffaf0', .5), parent=e, sides=1)
    for i in range(n * 2): t = math.pi * i / n; ball('bb', .1, bulb(('#ffe27a', '#8fe6ff')[i % 2]), 8, parent=e, loc=(3.3 * math.cos(t), -.52, 3.3 * math.sin(t)))
def cab(e):
    p = pal(2, '#e8503f'); L8('cb', [(-1.0, 0), (-1.0, .3), (-.78, .48), (-.42, .5), (-.42, .44), (-.75, .4)], p, parent=e, seg=14); L8('rf', [(-.02, .02), (.0, .56), (.06, .56), (.3, .1), (.34, 0)], pal(4, '#fffaf0'), parent=e, seg=14)
    for i in range(4): t = math.pi / 2 * i + .78; wire('st', [(.44 * math.cos(t), .44 * math.sin(t), -.5), (.44 * math.cos(t), .44 * math.sin(t), .02)], .03, mat('wh', '#fffaf0', .5), parent=e, sides=1)
def lanterns(e):
    """Paper lanterns over the quay and along the green. Already in their places."""
    C = ('#ff7f6a', '#ffd23f', '#8fe0a0', '#7fd0ff', '#ff9fd0')
    for a, b, sag, n in (((-3.0, .9, 3.5), (3.0, .9, 3.5), .5, 8), ((3.0, .9, 3.5), (4.4, 6.4, 3.5), .45, 7), ((-3.0, .9, 3.5), (-3.6, 6.6, 3.5), .45, 7), ((-19.2, -.6, 3.5), (-24.4, 6.7, 3.5), .7, 11), ((-28.4, -.9, 3.5), (-29.6, 6.2, 3.5), .55, 9), ((-9.9, -6.6, 3.5), (-15.4, -1.2, 3.5), .6, 9), ((9.9, -6.8, 3.5), (15.6, .6, 3.5), .6, 9)):
        P = [Vector(a).lerp(Vector(b), i / n) - Vector((0, 0, sag * 4 * (i / n) * (1 - i / n))) for i in range(n + 1)]; wire('s', [tuple(p) for p in P], .015, mat('str', '#3a4a5c', .8), parent=e)
        for i, p in enumerate(P[1:-1]): c = C[i % 5]; L8('l', [(-.4, .08), (-.34, .16), (-.2, .21), (-.06, .16), (0, .08)], bulb(c), parent=e, loc=tuple(p), seg=8)
def xtree(e):
    g = mat('gn', '#2f8f5a', .85); L8('tk', [(0, .22), (.6, .2)], mat('tk', '#80573a', .9), parent=e, seg=10); L8('tb', [(0, .42), (.5, .5), (.5, .4)], mat('rd', '#d8404a', .6), parent=e, seg=14)
    for z, r, h in ((.5, 1.35, 1.35), (1.25, 1.12, 1.25), (1.95, .86, 1.1), (2.6, .58, 1.0)):
        n = 11; o = skin([[(k * r * (1 + (.12 if j % 2 else -.08) * (k > .9)) * math.cos(math.pi * j / n), k * r * (1 + (.12 if j % 2 else -.08) * (k > .9)) * math.sin(math.pi * j / n), z + h * (1 - k) - (.06 if j % 2 and k > .9 else 0)) for j in range(2 * n)] for k in (1.0, .6, .02)], 'co', g, parent=e)
    C = ('#ff5d5d', '#ffd23f', '#7fd0ff', '#ffffff', '#ff9fd0')
    for i in range(46): t = i / 46; z = .62 + 2.75 * t; r = 1.36 * (1 - t) ** .92 + .1; a = i * 2.39996; ball('bb', .1 - .03 * t, bulb(C[i % 5]) if i % 2 else mat('bm', C[i % 5], .3), 8, parent=e, loc=(r * math.cos(a), r * math.sin(a), z))
    flat(e, 'sr', [((.34 if i % 2 == 0 else .15) * math.sin(math.pi * i / 5), (.34 if i % 2 == 0 else .15) * math.cos(math.pi * i / 5)) for i in range(10)], bulb('#ffe27a'), .12, .03, (0, 0, 3.75))
    for x, y, s, c, r in ((-.95, -.85, .5, '#42b7f0', '#ffffff'), (.8, -1.0, .42, '#ff7f98', '#ffd23f'), (1.2, -.4, .55, '#8fe0a0', '#e2333f'), (-1.3, -.3, .36, '#ffd23f', '#e2333f')): present(empty('p', parent=e, loc=(x, y, 0), rot=(0, 0, D(x * 20))), s, c, r)
def present(e, s=.62, c='#e2333f', r='#ffd23f'):
    B(e, 'bx', (s, s, s * .8), mat('gx', c, .5), (0, 0, s * .4)); B(e, 'r1', (s * 1.02, s * .2, s * .82), mat('gr', r, .4), (0, 0, s * .4), bev=.005); B(e, 'r2', (s * .2, s * 1.02, s * .82), mat('gr', r, .4), (0, 0, s * .4), bev=.005)
    for q in (-1, 1): ball('bw', s * .2, mat('gr', r, .4), 10, parent=e, loc=(q * s * .18, 0, s * .92), rot=(0, D(q * 28), 0), scale=(1.2, .5, .7))
def beachball(e):
    for i, c in enumerate(('#ff4d5e', '#ffffff', '#ffd23f', '#ffffff', '#37a7f2', '#ffffff')): skin([[(math.sin(math.pi * j / 12) * math.cos(a), math.sin(math.pi * j / 12) * math.sin(a), math.cos(math.pi * j / 12)) for a in [2 * math.pi * (i + q / 4) / 6 for q in range(5)]] for j in range(13)], 'bb', vinyl('bb', c), close=False, parent=e)
def rod(e):
    """A fishing rod in the lobster's right claw."""
    p = (1.34, -.42, .95); tube('rd', [p, (1.42, -.9, 1.9), (1.45, -1.6, 2.75), (1.45, -2.4, 3.2)], .05, mat('rw', '#a5622c', .5), [1.6, 1.1, .7, .3], parent=e); L8('rl', [(-.1, 0), (-.1, .15), (.1, .15), (.1, 0)], mat('rr', '#d3dde6', .3), 'x', 14, parent=e, loc=(1.42, -.62, 1.2))
def floaty(e): L8('f', [(-.2, 0), (-.1, .17), (.0, .2)], mat('fa', '#ffffff', .4), parent=e, seg=14); L8('f', [(0, .2), (.1, .17), (.2, .05), (.42, .03), (.44, 0)], mat('fb', '#ff4a4a', .4), parent=e, seg=14)
def note(e): k = mat('nk', '#2a3a5c', .4); ball('n', .2, k, 14, parent=e, loc=(-.18, 0, 0), scale=(1.2, .5, .85)); B(e, 's', (.06, .06, .9), k, (.02, 0, .44)); flat(e, 'f', [(.0, .9), (.34, .66), (.3, .36), (.22, .56), (0, .68)], k, .06, .02)
BUILT = dict(fountain=(fountain, 1), jets=(jets, 1), band=(bandstand, 1), plinth=(plinth, 1), wheel=(frame_, 1), rim=(rim, 1), cab=(cab, .62), lanterns=(lanterns, 1), xtree=(xtree, 1.15), gift=(lambda e: present(e), 1), ball=(beachball, .42), float=(floaty, .8), note=(note, .42))


# ------------------------------------------------ the catch ------------------------------------------------
def fishy(e, top, side_, belly, h=.4, l=1.0, tailc=None, stripes=None, spots=None, k=1, eyes=.12, fat=.55):
    """A fish, nose to the right."""
    m = mat('f', side_, .25, coat=.9, grad=[(-h, belly), (-h * .15, side_), (h * .55, top)], spots=spots); f = mat('t', tailc or top, .35, coat=.7); loft('b', [(l, 0, 0, 0), (l * .86, 0, h * .38, h * fat * .5), (l * .4, .02, h * .95, h * fat), (-l * .1, .02, h, h * fat), (-l * .65, 0, h * .42, h * fat * .45), (-l * .9, 0, h * .24, h * .12)], m, parent=e)
    fin('t', [(-l * .84, .02), (-l * 1.14, h * .95), (-l * 1.42, h * 1.15), (-l * 1.26, .02), (-l * 1.42, -h * 1.05), (-l * 1.14, -h * .85)], .07, f, .03, parent=e); fin('d', [(l * .3, h * .85), (l * .05, h * 1.55), (-l * .38, h * 1.3), (-l * .34, h * .62)], .06, f, .025, parent=e); fin('p', [(l * .3, -h * .1), (l * .02, h * .12), (-l * .12, -h * .3), (l * .14, -h * .4)], .05, f, .02, parent=e, loc=(0, -h * fat * 1.02, 0)); PL.dome_eye(e, (Vector((l * .62, -h * fat * .74, h * .22)), Vector((.25, -1, .05))), eyes)
    if stripes:
        for i in range(7): x = l * (.42 - i * .17); r = h * (1 - .35 * abs(x) / l); tube('st', [(x, -h * fat * .5 - .02, r * .86), (x - .05, -h * fat * .86 - .02, r * .52), (x + .03, -h * fat - .01, r * .1)], .032, mat('sr', stripes, .4), [.6, 1, .5], parent=e)
def f_boot(e):
    m, s = vinyl('bt', '#6b4a34', rough=.6), vinyl('bs', '#2f2622', rough=.7); L8('leg', [(-.3, .38), (.3, .36), (.8, .42), (.82, .4), (.78, .34), (.0, .3)], m, parent=e, loc=(-.35, 0, .1), seg=36); loft('foot', [(-.78, -.32, .0, .0), (-.72, -.3, .3, .3), (-.2, -.28, .4, .38), (.4, -.42, .3, .36), (.85, -.48, .24, .3), (1.05, -.5, .0, .0)], m, parent=e); loft('sole', [(-.8, -.66, .02, .2), (-.5, -.68, .08, .36), (.3, -.7, .07, .36), (.9, -.7, .07, .3), (1.08, -.68, .02, .1)], s, parent=e)
    for i in range(4): tube('lc', [(-.05 + i * .1, -.3, .32 - i * .14), (.12 + i * .1, -.02, .4 - i * .14), (-.05 + i * .1, .3, .32 - i * .14)], .03, mat('lc', '#ffd23f', .6), parent=e)
    w = vinyl('sw', '#4fae62', rough=.5); tube('wd', [(-.6, -.3, .85), (-.75, -.42, .5), (-.6, -.45, .1), (-.72, -.42, -.2)], .06, w, [1, 1.2, .9, .3], parent=e)
def f_plaice(e):
    m = mat('pl', '#a9794a', .4, coat=.6, spots=(3, '#ff8f3f', .16)); f = mat('pf', '#8d6238', .5); ball('b', 1, m, 48, parent=e, scale=(1.0, .16, .68)); fin('fr', [(1.02 * math.cos(t) * 1.02, .8 * math.sin(t)) for t in [2 * math.pi * i / 16 for i in range(16)]], .06, f, .02, parent=e, loc=(0, .02, 0)); fin('t', [(-.9, 0), (-1.2, .36), (-1.45, .34), (-1.4, 0), (-1.45, -.34), (-1.2, -.36)], .07, f, .03, parent=e)
    for x, z in ((.62, .16), (.55, -.08)): PL.dome_eye(e, (Vector((x, -.15, z)), Vector((.1, -1, 0))), .11)
    [ball('sp', .07, mat('sp', '#ff9a4a', .4), 14, parent=e, loc=(x, -.155, z), scale=(1, .3, 1)) for x, z in ((.1, .3), (-.3, .1), (.0, -.25), (-.5, -.2), (-.55, .28), (.25, .02))]
def f_eel(e):
    m = vinyl('el', '#5f7a4a', grad=[(-.6, '#cfd98a'), (0, '#6f8a52'), (.7, '#4a6238')]); P = [(1.15, 0, .42), (.8, 0, .5), (.35, 0, .2), (.2, 0, -.25), (-.2, 0, -.45), (-.6, 0, -.15), (-.75, 0, .3), (-1.15, 0, .42)]; tube('b', P, .22, m, [.7, 1.15, 1.1, 1.05, 1, .85, .6, .1], parent=e); PL.dome_eye(e, (Vector((.86, -.22, .56)), Vector((.2, -1, .1))), .1); PL.smile(e, (Vector((1.02, -.18, .4)), Vector((.5, -1, 0))), .1, .06, .022)
def f_sword(e):
    fishy(e, '#2f5fae', '#5f8fd8', '#eef5fc', .34, 1.0, '#274f94'); tube('sw', [(.9, 0, .02), (1.35, 0, .04), (1.95, 0, .07)], .07, mat('sb', '#4a78c0', .3), [1.2, .7, .15], parent=e); fin('df', [(.3, .28), (.12, .95), (-.12, .7), (-.2, .3)], .06, mat('t2', '#274f94', .35), .02, parent=e)
def f_squid(e): PR.squid(parent=e)
def f_lantern(e): PR.lanternfish(parent=e)
FISH = dict(boot=f_boot, sprat=lambda e: fishy(e, '#7fa8c4', '#d5e4ee', '#ffffff', .24, 1.0, eyes=.1), herring=lambda e: fishy(e, '#2f6f9f', '#a9cfe6', '#f6fbff', .34, 1.0), mackerel=lambda e: fishy(e, '#1f7f8f', '#8fd0d0', '#f4fbf6', .33, 1.05, stripes='#0f4a5c'), plaice=f_plaice, cod=lambda e: fishy(e, '#8f7f4a', '#c9b878', '#fbf3dc', .44, 1.0, spots=(4, '#7a6a3a', .12)), eel=f_eel, squid=f_squid, tuna=lambda e: fishy(e, '#22406e', '#5f86b8', '#eef4fa', .5, 1.0, '#ffc23a'), sword=f_sword, lantern=f_lantern, gold=lambda e: (fishy(e, '#ffb01f', '#ffd04a', '#fff2b8', .42, 1.0, '#ff9a1f'), PL.sparkle(e, (.9, -.5, .75), .24), PL.sparkle(e, (-.75, -.5, .8), .16)))


# ------------------------------------------------ keepers, and the pictures in the shops ------------------------------------------------
def nell(e):
    PL.narwhal(e); r = vinyl('nr', '#ff6f7d', rough=.6); b = side(e); torus('nk', .93, .12, r, 'x', parent=b, loc=(.42, 0, -.06), scale=(1, .93, .98)); flat(e, 'ne', [(-.2, .05), (.2, .05), (0, -.42)], r, .1, .03, (0, -.62, -.86), (28, 0, 0))
def pearlie(e):
    PL.oyster(e); m = vinyl('bw', '#8a5cc9', rough=.5); q = empty('bow', parent=e, loc=(-.72, -.62, .98), rot=(D(-20), D(-16), 0), scale=1.15)
    for s in (-1, 1): flat(q, 'w', [(s * .04, .06), (s * .4, .26), (s * .44, -.2), (s * .04, -.06)][::s], m, .16, .06)
    ball('k', .11, m, 18, parent=q, loc=(0, -.04, 0))
KEEPERS = dict(nell=(nell, .52, .14), pearl=(pearlie, .56, 0))
EXTRA = dict(skip=(star, .4, .02), marina=(lambda e: (PL.seahorse(e), K.boater(hat(e, (0, -.05, 1.52), (-8, 6, 0), .72)))[0], .5, .3))      # two more people out for a stroll
def turned(f, a): return lambda e: f(empty('q', parent=e, rot=(0, 0, D(a))))
def full_wheel(e): frame_(e); q = empty('q', parent=e, loc=(0, 0, 4.1)); rim(q); [lo_cab(e, i) for i in range(8)]
def lo_cab(e, i): t = 2 * math.pi * i / 8; q = empty('c', parent=e, loc=(3.3 * math.cos(t), 0, 4.1 + 3.3 * math.sin(t) - .1), scale=.95); K.swapped(cab, q, {})
def fount(e): fountain(e); jets(empty('j', parent=e, loc=(0, 0, 2.12)))
def goldie(e):
    plinth(e); c = empty('l', parent=e, loc=(0, 0, 2.2), scale=.6); real = S.mat; g = lambda n, col='#fff', *a, **k: real(n, '#ffc23a', .22, 1)
    for m in (PL, H, K): m.mat = g
    try: K.topped(c, 'captain')
    finally:
        for m in (PL, H, K): m.mat = real
def string(e):
    C = ('#ff7f6a', '#ffd23f', '#8fe0a0', '#7fd0ff'); P = [Vector((-1.6 + 3.2 * i / 5, 0, -.9 * 4 * (i / 5) * (1 - i / 5) * .5)) for i in range(6)]; tube('s', [tuple(p) for p in P], .03, mat('str', '#3a4a5c', .8), parent=e)
    for c, p in zip(C, P[1:-1]): L8('l', [(-.85, .16), (-.72, .32), (-.42, .42), (-.12, .32), (0, .16)], mat('ln', c, .5, emit=.5), parent=e, loc=tuple(p), seg=24)
def reel(e):
    p = [(-1.0, 0, -1.0), (0, 0, .1), (.8, 0, .95), (1.3, 0, 1.15)]; tube('rd', p, .07, mat('rw', '#a5622c', .5, coat=.4), [1.6, 1.1, .7, .4], parent=e); L8('rl', [(-.14, 0), (-.14, .26), (.14, .26), (.14, 0)], mat('rr', '#d3dde6', .3, .6), 'y', 30, parent=e, loc=(-.42, -.1, -.42)); tube('ln', [(1.3, 0, 1.15), (1.32, 0, .4), (1.2, 0, -.3)], .012, mat('l', '#ffffff', .5), parent=e); floaty(empty('f', parent=e, loc=(1.2, 0, -.55), scale=1.3))
def pbox(e): SOLID.clear(); r = mat('pb', '#e2333f', .35, coat=.6); k = mat('pk', '#22263a', .5); L8('bs', [(0, .36), (.22, .36), (.24, .31)], k, parent=e, seg=40); L8('bd', [(.22, .3), (1.32, .3), (1.34, .37), (1.42, .38), (1.5, .3), (1.58, .12), (1.6, 0)], r, parent=e, seg=40); B(e, 'sl', (.34, .06, .07), k, (0, -.29, 1.16), bev=.01); B(e, 'pl', (.26, .03, .2), mat('pw', '#fffaf0', .5), (0, -.3, .84), bev=.005)
PICS = dict(nell=(nell, 24, 8), pearl=(pearlie, 14, 9), **{n: (f, 14, 9) for n, (f, _, _) in PETS.items()}, **{'home1': (home1, 22, 12), 'home2': (home2, 22, 12), 'home3': (home3, 18, 10), 'garden': (garden, 14, 12), 'tub': (hottub, 14, 26), 'scope': (scope, -24, 10)}, lanterns=(string, 0, 4), fountain=(fount, 0, 14), band=(bandstand, 10, 8), statue=(goldie, 14, 7), wheel=(full_wheel, 24, 6), rod=(reel, 0, 4), post=(pbox, 14, 8), gift=(lambda e: present(e), 24, 16), **{'f_' + n: (f, 0, 6) for n, f in FISH.items()})
PICS['star'], PICS['jelly'], PICS['kraken'] = (star, 0, 5), (PL.jellyfish, 8, 6), (kraken, 8, 8)


def everything(): return [o for o in bpy.data.objects if o.type in ('MESH', 'CURVE', 'FONT') and not o.hide_render and o not in PL.SHUT]
def alive(out, fresh, name, build, scale, up, size=2.8, budget=420, bev=1):
    """Someone who moves: the same as anything else, but with limbs (rig.py)."""
    import rig
    e = fresh(); V.SOLID.clear(); build(e); bpy.context.view_layer.update(); q, move, J, W = rig.rigged(everything(), size, budget, bev); lift = up - float(q[0][:, 2].min()) * scale; out.append(pack(name, q, shade([q])[0], scale, lift, dict(rig=rig.moves(J, W, scale, lift)), move))
def folk(out, fresh, low, k):
    e = fresh(); drape(e); bpy.context.view_layer.update(); q = model(everything(), 2.4, 420, 1); out.append(pack('wear_drape', q, shade([q])[0], k)); out[-1]['pos'][:, 1] -= low * k
    for n, (f, s, up) in KEEPERS.items(): alive(out, fresh, n, f, s, up, 2.8, 460, 2)
    for n, (f, s, up) in PETS.items(): alive(out, fresh, 'pet_' + n, f, s, up, 2.8, 300, 1)
def more(out, fresh, low, k):
    """The rest of the cast, for village.py's cast.bin. low, k: where the lobster's feet are, and its size."""
    def add(name, build, scale, up=None, size=2.8, budget=420, bev=1, info=None, keep=False):
        e = fresh(); V.SOLID.clear(); build(e); bpy.context.view_layer.update(); q = model(everything(), size, budget, bev); lift = (up - float(q[0][:, 2].min()) * scale) if up is not None else 0; out.append(pack(name, q, shade([q])[0], scale, lift, info))
    for n, (f, s, up) in EXTRA.items(): add(n, f, s, up, 2.8, 460, 2)
    for n, f in WEAR.items(): add('wear_' + n, f, k, None, 2.4, 260, 1); out[-1]['pos'][:, 1] -= low * k
    add('rod', rod, k, None, 2.4, 200); out[-1]['pos'][:, 1] -= low * k
    for n, f in HOMES.items(): add(n, f, 1, None, 4.0, 220, 1)
    for n, (f, s) in BUILT.items(): add(n, f, s, None, 4.0 if n not in ('lanterns',) else 30.0, 260 if n not in ('lanterns',) else 60, 1)
    import tiers; tiers.more(add)                      # the later tiers of all that (v0.13)


if __name__ == '__main__':
    folder = sys.argv[2]; size = int(sys.argv[3]) if len(sys.argv) > 3 else 256; spp = int(sys.argv[4]) if len(sys.argv) > 4 else 40; names = sys.argv[5:]; os.makedirs(folder, exist_ok=True)
    for n, (f, yaw, up) in PICS.items():
        if not names or n in names: H.shoot('p_' + n, f, yaw, up, folder, size, spp)
