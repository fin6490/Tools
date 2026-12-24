"""Lobster Pots' art: the harbour's cast (pals in hats), the harbour in three weathers, the boat and the buoys.
    python harbour.py cast <out folder> [size] [samples] [names…]
    python harbour.py scene <out folder> [width] [samples] [calm|sunny|storm|quay…]
    python harbour.py tall <out folder> [width] [samples]
    python harbour.py bits <out folder> [size] [samples] [names…]
The game itself lives in fin6490/lobster-pots; tools/art.py there turns these PNGs into assets/art/*.webp."""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import sealib as S
import pals as PL
from sealib import *
from pals import vinyl, dark, peg, flat, cone, Ell
import props as PR

D = math.radians


# ------------------------------------------------ hats ------------------------------------------------
def felt(n, c): return mat(n, c, .7, coat=.15)
def hat(e, at, rot=(0, 0, 0), k=1): return empty('hat', parent=e, loc=at, rot=tuple(D(a) for a in rot), scale=k)
def peaked(q, top, band, badge='#ffc23a'):
    """A skipper's or an inspector's cap."""
    lathe('crown', [(.12, 0), (.12, .5), (.2, .56), (.36, .78), (.45, .8), (.52, .72), (.55, .4), (.56, 0)], vinyl('ct', top, rough=.45), 'z', parent=q)
    lathe('band', [(-.06, .49), (-.05, .53), (.17, .54), (.19, .5)], vinyl('cb', band), 'z', parent=q); torus('cord', .545, .022, mat('gd', badge, .2, 1), 'z', parent=q, loc=(0, 0, .02))
    ball('visor', .56, vinyl('cv', '#14182a', rough=.12), 40, parent=q, loc=(0, -.34, -.05), rot=(D(14), 0, 0), scale=(.92, .72, .09))
    g = mat('bd', badge, .18, 1); ball('badge', .13, g, 24, parent=q, loc=(0, -.56, .2), scale=(1, .4, 1.15))
    for s in (-1, 1): ball('leaf', .1, g, 18, parent=q, loc=(s * .15, -.54, .15), rot=(0, D(s * 48), 0), scale=(.5, .35, 1.15))
def souwester(q, col='#ffc928'):
    m = vinyl('sw', col, rough=.3); lathe('dome', [(-.02, .6), (.18, .58), (.38, .46), (.52, .28), (.58, 0)], m, 'z', parent=q)
    lathe('brim', [(.08, .56), (-.02, .7), (-.12, .92), (-.2, 1.02), (-.23, 1.0), (-.15, .88), (-.06, .68), (.0, .54)], m, 'z', parent=q, loc=(0, .12, 0), scale=(.94, 1.16, 1)); torus('rib', .6, .03, vinyl('sr', '#f0a91c'), 'z', parent=q, loc=(0, 0, .06))
def fedora(q, col, ribbon, brim=.96):
    m = felt('fd', col); lathe('crown', [(-.02, .56), (.2, .55), (.44, .48), (.56, .4), (.58, .26), (.5, .1), (.48, 0)], m, 'z', parent=q, scale=(.95, 1.08, 1))
    lathe('brim', [(.05, .5), (.0, .7), (.04, brim), (.0, brim + .03), (-.05, .7), (-.04, .5)], m, 'z', parent=q, scale=(1, 1.08, 1)); lathe('rib', [(.02, .57), (.03, .59), (.17, .575), (.19, .55)], vinyl('rb', ribbon, rough=.5), 'z', parent=q, scale=(.95, 1.08, 1))
def bowler(q, col='#262b3d', ribbon='#7a2233'):
    m = felt('bw', col); lathe('crown', [(-.02, .56), (.24, .58), (.44, .5), (.58, .32), (.63, 0)], m, 'z', parent=q)
    lathe('brim', [(.04, .5), (-.02, .68), (.02, .84), (.1, .9), (.12, .86), (.04, .8), (-.0, .66), (.06, .54)], m, 'z', parent=q, scale=(.92, 1.08, 1)); lathe('rib', [(.02, .575), (.03, .6), (.18, .6), (.2, .57)], vinyl('rb', ribbon, rough=.5), 'z', parent=q)
def flatcap(q, col='#6d6a4c', check='#565338'):
    m = mat('fc', col, .8, cells=(6, check)); ball('cap', .74, m, 48, parent=q, loc=(0, .06, .12), rot=(D(9), 0, 0), scale=(1.05, 1.12, .42)); ball('peak', .5, m, 36, parent=q, loc=(0, -.62, .0), rot=(D(16), 0, 0), scale=(1.1, .72, .12)); ball('btn', .07, m, 16, parent=q, loc=(0, .06, .43))
def woolly(q, col='#f4f7f2', rim='#e2574a'):
    m = mat('wl', col, .9, bump=(28, .5)); lathe('dome', [(0, .6), (.2, .6), (.42, .48), (.6, .24), (.66, 0)], m, 'z', parent=q); r = mat('wr', rim, .9, bump=(28, .5)); torus('roll', .6, .11, r, 'z', parent=q); ball('pom', .2, r, 28, parent=q, loc=(0, 0, .76))


# ------------------------------------------------ the cast ------------------------------------------------
def blue(fn, e, swap):
    """Build a pal in other colours."""
    real = PL.vinyl; PL.vinyl = lambda n, c, **k: real(n, swap.get(c, c), **{**k, **({'grad': [(z, swap.get(h, h)) for z, h in k['grad']]} if k.get('grad') else {})})
    try: fn(e)
    finally: PL.vinyl = real
def frown(e, pn, w=.16, d=.09, t=.03, open_=False): p = peg(e, pn); tube('fr', [(-w, .02, -d * .8), (-w * .5, -.015, d * .1), (0, -.02, d * .3), (w * .5, -.015, d * .1), (w, .02, -d * .8)], t, dark(), [.55, 1, 1.05, 1, .55], parent=p)
def skipper(e): PL.lobster(e); peaked(hat(e, (0, .06, 1.06), (-7, 5, 0), 1.02), '#ffffff', '#22345f')
def soaked(e):
    real = PL.smile; PL.smile = frown
    try: skipper(e)
    finally: PL.smile = real
    E = Ell((0, 0, .35), (.84, .8, .84))
    for s in (-1, 1): p = peg(e, E.at(s * 26, 6)); tube('brow', [(-s * .2, -.12, .34), (0, -.14, .31), (s * .22, -.08, .2)], .036, vinyl('bw', '#a81f2a'), [1, 1.1, .7], parent=p)
    w = mat('dr', '#8fdcff', .04, coat=1, emit=.25)
    for x, z, r in ((-.95, 1.25, .1), (.98, 1.4, .085), (-.62, 1.72, .07), (.62, .72, .06), (-1.72, .3, .08), (1.74, .1, .07), (.05, 1.95, .08)): lathe('drop', [(-r, 0), (-r * .8, r * .62), (0, r), (r * .9, r * .5), (r * 1.9, 0)], w, 'z', parent=e, loc=(x, -.75, z))
def sally(e):
    PL.seal(e)
    for o in [o for o in bpy.data.objects if o.name.split('.')[0] == 'bb']: bpy.data.objects.remove(o)
    souwester(hat(e, (0, -.1, 1.17), (-20, -5, 0), .84))
def dave(e): PL.crab(e); flatcap(hat(e, (0, -.2, 1.36), (0, 4, 0), 1.06))
def burt(e): PL.orca(e); fedora(hat(e, (0, -.3, .83), (10, -6, 0), 1.0), '#5a4636', '#c8963c')
def inspector(e): PL.penguin(e); peaked(hat(e, (0, -.06, 1.06), (4, 0, 0), 1.12), '#22345f', '#14203f', '#dfe7f2')
def biscoe(e):
    PL.shark(e); bowler(hat(e, (0, -.3, .85), (8, -5, 0), .98)); E = Ell((0, 0, 0), (1.0, 1.12, .97)); u = E.at(12, -15, .025); cone(e, u[0], (u[1].x * .2, u[1].y * .2, -1), .085, .19, mat('gt', '#ffc23a', .15, 1), 12)
def prize(e):
    blue(PL.lobster, e, {'#ee3f3f': '#3f7fee', '#c9252f': '#2450b4', '#ee4040': '#3f80ee', '#ff6558': '#6fb0ff', '#d92f38': '#2f63cc'}); g = vinyl('ro', '#ffc23a'); q = empty('ros', parent=e, loc=(0, -.62, -.5), rot=(D(-8), 0, 0))
    for i in range(14): a = 2 * math.pi * i / 14; ball('pl', .1, g, 18, parent=q, loc=(.24 * math.cos(a), 0, .24 * math.sin(a)), scale=(1, .5, 1))
    ball('ce', .22, vinyl('rc', '#fff4d4'), 32, parent=q, loc=(0, -.03, 0), scale=(1, .4, 1))
    for s in (-1, 1): flat(q, 'rib', [(-.08, 0), (.08, 0), (.11, -.56), (0, -.46), (-.11, -.56)], g, .05, .02, (s * .12, .03, -.18), (0, -s * 14, 0))
def cass(e): PL.turtle(e); woolly(hat(e, (0, -.94, .78), (10, 0, 0), .84))
def rory(e):
    PL.clownfish(e); E = Ell((0, 0, 0), (.88, 1, .95)); st = vinyl('st', '#5b3a22', rough=.5); br = mat('br', '#ffc23a', .2, 1); gl = mat('gl', '#8fe6ff', .04, coat=1, emit=.15)
    for s in (-1, 1): p = peg(e, E.at(s * 17, 44, .03)); torus('gog', .23, .06, br, 'y', parent=p); ball('len', .22, gl, 28, parent=p, scale=(1, .28, 1))
    tube('strap', [E.at(a, 40 - abs(a) * .12, .02)[0] for a in range(34, 181, 14)], .06, st, parent=e); tube('strap', [E.at(-a, 40 - abs(a) * .12, .02)[0] for a in range(34, 181, 14)], .06, st, parent=e)
def sam(e):
    PL.puffer(e); E = Ell((0, 0, 0), (1, 1, .96)); k = vinyl('fr', '#2a2f45', rough=.2)
    for s in (-1, 1): torus('rim', .32, .038, k, 'y', parent=peg(e, E.at(s * 27, 10, .13)))
    tube('bridge', [E.at(a, 14, .2)[0] for a in (-10, -4, 4, 10)], .036, k, parent=e)
def delb(e): PL.octopus(e); fedora(hat(e, (0, 0, 1.27), (-4, 7, 0), 1.12), '#3b2b5c', '#ffc23a', .86)

CAST = dict(skipper=(0, 5), soaked=(0, 5), sally=(22, 7), dave=(0, 6), burt=(24, 8), inspector=(10, 5), biscoe=(25, 8), prize=(0, 6), cass=(25, 12), rory=(24, 7), sam=(12, 6), delb=(8, 7))


def frame(cam, pad=1.03):
    """Point an orthographic camera at everything and fit it."""
    bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); inv = cam.matrix_world.inverted(); P = []
    for o in bpy.data.objects:
        if o.type in ('MESH', 'CURVE', 'FONT') and not o.hide_render: ev = o.evaluated_get(dg); me = ev.to_mesh(); P += [inv @ ev.matrix_world @ v.co for v in me.vertices]; ev.to_mesh_clear()
    x0, x1, y0, y1 = min(p.x for p in P), max(p.x for p in P), min(p.y for p in P), max(p.y for p in P); cam.location = cam.matrix_world @ Vector(((x0 + x1) / 2, (y0 + y1) / 2, 0)); cam.data.type = 'ORTHO'; return (x1 - x0) * pad, (y1 - y0) * pad
def studio(): light('SUN', (3, -6, 9), 2.7, (1, .97, .92), .2); light('AREA', (-5, -7, 4), 260, (.9, .95, 1), 5); light('AREA', (4, 6, 5), 520, (.75, .85, 1), 4); light('AREA', (0, -5, -5), 90, (1, .85, .9), 5); world(fill=(.62, .66, .85), strength=.75)
def shoot(name, build, yaw, up, folder, size, spp, square=True):
    reset(None); PL.OPEN.clear(); PL.SHUT.clear(); e = empty(name); build(e); e.rotation_euler = (0, 0, D(yaw))
    for o in PL.SHUT: o.hide_render = True
    cam = camera((0, -14 * math.cos(D(up)), 14 * math.sin(D(up))), (0, 0, 0)); w, h = frame(cam); cam.data.ortho_scale = max(w, h); studio()
    W, H = (size, size) if square else (size, round(size * h / w)) if w >= h else (round(size * w / h), size); render(os.path.join(folder, name + '.png'), W, H, spp, True); print('OK', name, W, H, flush=True)


# ------------------------------------------------ boats, buoys and pots ------------------------------------------------
def boat(e, crew=True):
    """The skipper's boat, bow to the right."""
    q = empty('b', parent=e, rot=(0, 0, math.pi)); paint = mat('hull', '#e8503f', .3, coat=.9, grad=[(-.8, '#7d211d'), (-.42, '#8f2822'), (-.41, '#fff6e6'), (-.34, '#fff6e6'), (-.33, '#e8503f'), (.3, '#f0604c')]); w, wood, dk = mat('w', '#fffaf0', .35, coat=.8), mat('wood', '#b87c48', .55, coat=.3), mat('dk', '#26344a', .35, coat=.6)
    PR.hull(q, 'hull', [(-1.9, .02, .66, .2), (-1.55, .4, .52, -.4), (-.7, .68, .32, -.68), (.4, .7, .26, -.7), (1.3, .62, .32, -.55), (1.55, .56, .36, -.25)], paint); PR.hull(q, 'deck', [(-1.72, .02, .56, .5), (-.7, .58, .3, .25), (.4, .6, .24, .18), (1.4, .5, .32, .28)], wood, 1, loc=(0, 0, .02))
    tube('gun', [(-1.88, 0, .7), (-1.5, -.42, .56), (-.7, -.69, .36), (.4, -.71, .3), (1.3, -.63, .36), (1.56, -.5, .4)], .045, w, parent=q); PR.box(q, 'house', (.42, .36, .42), w, .07, loc=(.72, 0, .7)); PR.box(q, 'roof', (.52, .44, .05), mat('rf', '#2f7fb8', .3, coat=.8), .04, loc=(.72, 0, 1.16))
    PR.box(q, 'win', (.24, .375, .15), mat('gl', '#8fdcf2', .05, coat=1, emit=.12), .03, loc=(.68, 0, .82)); tube('mast', [(.95, 0, 1.15), (.95, 0, 2.15)], .035, dk, parent=q); fin('flag', [(.95, 2.1), (1.42, 1.96), (.95, 1.78)], .03, mat('fl', '#ffc928', .5), parent=q)
    torus('ring', .17, .055, mat('lb', '#ff7a3a', .4, coat=.6), 'y', parent=q, loc=(.72, -.42, .52))
    if crew: c = empty('crew', parent=e, loc=(.72, -.02, .84), rot=(0, 0, D(14)), scale=.5); PL.lobster(c); peaked(hat(c, (0, .06, 1.06), (-7, 5, 0), 1.02), '#ffffff', '#22345f')
def rower(e): boat(e, False)
def buoy(e):
    m = mat('bu', '#ff5a3c', .28, coat=.9, grad=[(-.62, '#c8361f'), (-.1, '#ff5a3c'), (-.09, '#ffffff'), (.2, '#ffffff'), (.21, '#ff5a3c'), (.6, '#ff7a5c')]); lathe('b', [(-.62 * math.cos(math.pi * i / 28), .62 * math.sin(math.pi * i / 28) ** .92) for i in range(27)] + [(.6, .12), (.68, .1), (.69, 0)], m, 'z', parent=e)
    tube('pole', [(0, 0, .5), (0, 0, 1.75)], .042, mat('po', '#e8c08a', .5), parent=e); fin('flag', [(.02, 1.74), (.72, 1.5), (.02, 1.24)], .04, mat('fl', '#ffc928', .45, coat=.4), parent=e)
def creel(e, m=None):
    """A lobster pot: a rounded cage with netting."""
    wood, rope = mat('wd', '#a56c3c', .6, coat=.2), mat('rp', '#2f8f86', .7)
    PR.box(e, 'base', (.95, .55, .06), wood, .03, loc=(0, 0, -.42))
    for x in (-.92, -.3, .3, .92): tube('hoop', [(x, -.52, -.4), (x, -.54, .0), (x, -.34, .4), (x, 0, .52), (x, .34, .4), (x, .54, .0), (x, .52, -.4)], .05, wood, parent=e)
    for i in range(7): a = math.pi * (i + .5) / 7; y, z = .52 * math.cos(a), -.18 + .66 * math.sin(a); tube('slat', [(-.95, y, z), (.95, y, z)], .03, wood, parent=e)
    for i in range(13): x = -.88 + i * .147; tube('net', [(x + (.12 if j % 2 else -.02), .5 * math.cos(math.pi * j / 9), -.3 + .74 * math.sin(math.pi * j / 9)) for j in range(10)], .012, rope, parent=e)
    torus('eye', .2, .035, rope, 'x', parent=e, loc=(.95, 0, -.05))
def smashed(e):
    creel(e)
    for i, o in enumerate(list(e.children)):
        if i % 3 == 1: o.rotation_euler = (S.R.uniform(-.7, .7), S.R.uniform(-.9, .9), S.R.uniform(-.5, .5)); o.location = (o.location.x + S.R.uniform(-.3, .3), o.location.y - .2, o.location.z + S.R.uniform(-.1, .35))
def bucket(e):
    t = mat('tin', '#b9c8d4', .28, .85); d = mat('rim', '#8fa3b3', .3, .9); lathe('b', [(-.62, 0), (-.62, .5), (.62, .74), (.66, .77), (.68, .74), (.62, .69), (-.52, .46), (-.52, 0)], t, 'z', parent=e, seg=80); torus('r1', .55, .025, d, 'z', parent=e, loc=(0, 0, -.32)); torus('r2', .66, .025, d, 'z', parent=e, loc=(0, 0, .22)); torus('rim', .755, .04, d, 'z', parent=e, loc=(0, 0, .65))
def toss(e):
    """The fish Sally throws, nose to the right."""
    m = mat('f', '#ffb52e', .25, coat=.9, grad=[(-.4, '#fff0c4'), (-.05, '#ffc44a'), (.4, '#f08a1c')]); f = mat('t', '#f0801c', .35, coat=.7); loft('b', [(1.0, 0, 0, 0), (.85, 0, .14, .1), (.4, .02, .36, .2), (-.1, .02, .36, .2), (-.6, 0, .15, .08), (-.8, 0, .1, .05)], m, parent=e)
    fin('t', [(-.72, .02), (-1.1, .36), (-1.36, .44), (-1.2, .02), (-1.36, -.4), (-1.1, -.32)], .07, f, .03, parent=e); fin('d', [(.3, .32), (.05, .58), (-.35, .5), (-.3, .24)], .06, f, .025, parent=e); PL.dome_eye(e, (Vector((.56, -.17, .08)), Vector((.25, -1, .05))), .11)
def gull(e): PR.gull(parent=e, rot=(D(18), 0, D(20)))
def puff(e): PR.cloud(parent=e)

BITS = dict(boat=(12, 9), rower=(12, 9), buoy=(-8, 8), creel=(28, 20), smashed=(28, 20), bucket=(0, 14), toss=(8, 4), gull=(0, 4), puff=(0, 4))


# ------------------------------------------------ the harbour ------------------------------------------------
VIEW = dict(w=1.68, cam=(0, -15.5, 6.2), to=(0, 4, 3.05), lens=33)
SKY = dict(calm=[(.5, '#fbe3c4'), (.66, '#f6dcc6'), (.78, '#bfe0ea'), (1, '#7cc0e0')], sunny=[(.5, '#d6f3fb'), (.66, '#bfeafa'), (.8, '#6cc6f2'), (1, '#2f9fe4')], storm=[(.5, '#8b99a2'), (.66, '#75838e'), (.8, '#4a5763'), (1, '#29333e')])
SEA = dict(calm=('#58c3c4', '#2b8fb4', '#1a5f96'), sunny=('#48d6d2', '#1f9ad0', '#0f5fb0'), storm=('#6d9a9e', '#41708a', '#26506e'))


def water(w):
    amp, chop = dict(calm=(.1, 1), sunny=(.12, 1), storm=(.5, 1.25))[w]; bm = bmesh.new(); NX, NY = 340, 300; V = []
    for j in range(NY + 1):
        v = j / NY; y = -9 + 75 * v ** 2.1; row = []
        for i in range(NX + 1):
            x = (-1 + 2 * i / NX) * (13 + .75 * (y + 9)); q = x * .55 * chop + y * .9 * chop; f = 1 / (1 + max(0, y - 14) * .05)
            z = amp * (.55 * math.sin(q + 1.7 * noise.noise((x * .2, y * .25, 3))) + .8 * noise.noise((x * .5 * chop, y * .9 * chop, 5)) + .35 * noise.noise((x * 1.5, y * 2.6, 8))) * f; row.append(bm.verts.new((x, y, z)))
        V.append(row)
    for a, b in zip(V, V[1:]):
        for i in range(NX): bm.faces.new((a[i], a[i + 1], b[i + 1], b[i]))
    a, b, c = SEA[w]; m = mat('sea', b, .16 if w != 'storm' else .28, coat=.35); k = Nodes(m.node_tree); L = k.L; bs = next(n for n in k.N if n.type == 'BSDF_PRINCIPLED'); g = k.add('NewGeometry'); s = k.add('SeparateXYZ'); L.new(g.outputs['Position'], s.inputs[0])
    nz = k.add('TexNoise'); nz.inputs['Scale'].default_value = .5; mr = k.add('MapRange'); mr.inputs[1].default_value, mr.inputs[2].default_value = -6.5, 9.5; L.new(k.math('ADD', s.outputs[0], k.math('MULTIPLY', k.math('SUBTRACT', nz.outputs[0], .5), 5)), mr.inputs[0]); L.new(g.outputs['Position'], nz.inputs['Vector'])
    col = k.ramp(mr.outputs[0], [(0, a), (.42, b), (1, c)])
    # crests catch the light; in a storm they break into foam
    mx = k.add('Mix', data_type='RGBA'); hi = k.math('MULTIPLY', k.math('SUBTRACT', s.outputs[2], amp * (.42 if w != 'storm' else .4)), (3.2 if w != 'storm' else 3.4) / amp, True); n2 = k.add('TexNoise'); n2.inputs['Scale'].default_value = 3.2; n2.inputs['Detail'].default_value = 5; L.new(g.outputs['Position'], n2.inputs['Vector'])
    L.new(k.math('MULTIPLY', hi, k.math('MULTIPLY', k.math('SUBTRACT', n2.outputs[0], .38 if w == 'storm' else .52), 3.2 if w == 'storm' else 4, True)), mx.inputs[0]); L.new(col, mx.inputs[6]); mx.inputs[7].default_value = lin('#eef8fa'); L.new(mx.outputs[2], bs.inputs['Base Color'])
    b2 = k.add('Bump'); b2.inputs['Strength'].default_value = .22; n3 = k.add('TexNoise'); n3.inputs['Scale'].default_value = 2.6; n3.inputs['Detail'].default_value = 4; L.new(g.outputs['Position'], n3.inputs['Vector']); L.new(n3.outputs[0], b2.inputs['Height']); L.new(b2.outputs[0], bs.inputs['Normal'])
    return finish(bm, 'sea', m)


def cottage(e, x, y, w, h, wall, roof, lit, door='#2f6f8f', d=1.1):
    q = empty('cot', parent=e, loc=(x, y, 0)); wm = mat('wall', wall, .75, bump=(14, .12)); rm = mat('roof', roof, .6, bump=(9, .35)); fr = mat('fr', '#fffaf0', .5); gl = mat('gl', '#ffd873' if lit else '#7fc0d8', .1, coat=1, emit=3.2 if lit else .05); PR.box(q, 'body', (w, d, h), wm, .05, loc=(0, 0, h))
    rh = w * .92; gb = slab('gable', [(-w, 0), (w, 0), (0, rh)], d * 2, wm, .02, parent=q, loc=(0, 0, 2 * h - .02)); L = math.hypot(w, rh) * 1.16
    for s in (-1, 1): PR.box(q, 'slope', (L / 2, d * 1.13, .06), rm, .03, loc=(s * w * .54, 0, 2 * h + rh * .5 + .04), rot=(0, s * math.atan2(rh, w), 0))
    PR.box(q, 'ch', (.13, .16, .36), mat('ch', '#b5644a', .8), .03, loc=(w * .55, .2, 2 * h + rh * .8)); PR.box(q, 'pot', (.09, .1, .08), mat('cp', '#d98a5c', .7), .02, loc=(w * .55, .2, 2 * h + rh * .8 + .42))
    def window(wx, wz, k=1): PR.box(q, 'wf', (.21 * k, .05, .25 * k), fr, .02, loc=(wx, -d, wz)); PR.box(q, 'wg', (.16 * k, .055, .2 * k), gl, .01, loc=(wx, -d - .01, wz)); PR.box(q, 'mv', (.016, .06, .2 * k), fr, .004, loc=(wx, -d - .02, wz)); PR.box(q, 'mh', (.16 * k, .06, .016), fr, .004, loc=(wx, -d - .02, wz)); PR.box(q, 'sill', (.25 * k, .09, .03), fr, .01, loc=(wx, -d - .03, wz - .28 * k))
    PR.box(q, 'dr', (.2, .05, .42), mat('dr', door, .4, coat=.5), .03, loc=(-w * .42, -d, .42)); ball('knob', .03, mat('kn', '#ffc23a', .2, 1), 10, parent=q, loc=(-w * .42 + .13, -d - .07, .42)); window(w * .42, h * .82); window(-w * .42, h * 1.62); window(w * .42, h * 1.62); window(0, 2 * h + rh * .36, .72); return q
def quay(w):
    lit = w == 'storm'; e = empty('quay'); stone = mat('st', '#c9b48c', .85, cells=(1.5, '#a28d68'), bump=(6, .3)); pave = mat('pv', '#ead9b2', .8, cells=(1.9, '#d2bd92')); wood, post = mat('wd', '#b07a48', .65, bump=(8, .3)), mat('ps', '#7d5230', .7)
    out = [(-16, -9), (-7.5, -9), (-7.0, -5.0), (-6.5, -1.0), (-6.35, 3.4), (-7.0, 6.2), (-16, 6.5)]
    def deck(z0, z1, m, g=0, name='q'):
        bm = bmesh.new(); f = bm.faces.new([bm.verts.new((x + (g if x > -15 else 0), y, z0)) for x, y in out]); ex = bmesh.ops.extrude_face_region(bm, geom=[f]); bmesh.ops.translate(bm, vec=(0, 0, z1 - z0), verts=[v for v in ex['geom'] if isinstance(v, bmesh.types.BMVert)]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); o = finish(bm, name, m, False, parent=e); b = o.modifiers.new('b', 'BEVEL'); b.width = .05; b.segments = 3
    deck(-2, .62, stone); deck(.6, .82, pave, .12)
    r = empty('row', parent=e, loc=(0, 0, .82)); cottage(r, -8.75, 4.3, .92, .82, '#f3ede0', '#3f7fa6', lit, '#e2574a'); cottage(r, -11.0, 4.5, 1.05, .95, '#f2a65a', '#7a4632', lit); cottage(r, -7.35, 1.9, .74, .66, '#e8604f', '#4a5a6c', lit, '#fff1d6', .9)
    j = empty('jetty', parent=e, loc=(0, -1.4, .55))
    for i in range(12): PR.box(j, 'pl', (.115, .62, .045), wood, .02, loc=(-6.75 + i * .25, 0, S.R.uniform(-.01, .01)))
    for x in (-6.1, -5.0, -4.1):
        for y in (-.62, .62): lathe('post', [(-1.6, .1), (.26, .1), (.3, .07), (.3, 0)], post, 'z', parent=j, loc=(x, y, 0))
    tube('rope', [(-6.1, -.64, .2), (-5.55, -.68, .02), (-5.0, -.64, .2), (-4.55, -.68, .04), (-4.1, -.64, .2)], .03, mat('rp', '#f3e2b4', .8), parent=j)
    for x, y, z, a in ((-7.6, -1.9, 1.07, 12), (-7.75, -1.95, 1.62, -8), (-7.5, -3.5, 1.07, 40)): c = empty('c', parent=e, loc=(x, y, z), rot=(0, 0, D(a)), scale=.56); creel(c)
    for x, y in ((-7.25, -.35), (-7.65, -.1)): lathe('brl', [(0, .24), (.02, .27), (.3, .32), (.58, .27), (.6, .24), (.6, 0)], mat('br', '#8d5a34', .6), 'z', parent=e, loc=(x, y, .82)); torus('hp', .305, .016, mat('hp', '#4a5560', .4, .8), 'z', parent=e, loc=(x, y, 1.02)); torus('hp', .305, .016, mat('hp', '#4a5560', .4, .8), 'z', parent=e, loc=(x, y, 1.24))
    lp = empty('lamp', parent=e, loc=(-6.75, .35, .82)); tube('pole', [(0, 0, 0), (0, 0, 1.75)], .045, mat('lp', '#22344a', .4, .5), parent=lp); lathe('cap', [(1.98, .17), (2.14, .05), (2.18, 0)], mat('lc', '#22344a', .4, .5), 'z', parent=lp); ball('bulb', .13, mat('lb', '#ffe08a', .2, emit=9 if lit else .5), 20, parent=lp, loc=(0, 0, 1.86))
    if lit: light('POINT', (-6.6, .1, 2.7), 60, (1, .82, .45), .3); light('POINT', (-8.6, 2.0, 1.7), 50, (1, .78, .4), .3)
    return e
def far(w):
    """Headlands and a lighthouse on the horizon."""
    e = empty('far'); g = mat('hill', dict(calm='#86b79c', sunny='#6cbf7c', storm='#4c6066')[w], .9); rk = mat('rk', dict(calm='#8b8f94', sunny='#9a8f82', storm='#48535c')[w], .9, bump=(3, .5)); wh = mat('lw', '#ffffff' if w != 'storm' else '#b9c4cc', .5); rd = mat('lr', '#e2503f' if w != 'storm' else '#8f3a34', .5)
    for x, y, a, b, h in ((-24, 44, 13, 5, 4.2), (-11, 52, 10, 4, 2.6), (31, 58, 11, 4, 2.4)): ball('hill', 1, g, 48, parent=e, loc=(x, y, -.3), scale=(a, b, h))
    q = empty('lh', parent=e, loc=(13.2, 30, 0)); ball('rock', 1, rk, 40, parent=q, scale=(2.6, 1.6, .95)); ball('rock', 1, rk, 40, parent=q, loc=(1.6, -.3, -.1), scale=(1.4, 1.2, .7))
    for i in range(4): lathe('tw', [(.7 + i * .85, .52 - i * .07), (.7 + (i + 1) * .85, .45 - i * .07)], rd if i % 2 else wh, 'z', parent=q)
    lathe('gal', [(4.1, .2), (4.1, .42), (4.2, .42), (4.2, .2)], mat('gk', '#2a3644', .5), 'z', parent=q); lathe('lan', [(4.2, .2), (4.62, .2)], mat('ln', '#fff0a8', .2, emit=8 if w == 'storm' else 1.2), 'z', parent=q); lathe('dome', [(4.62, .3), (4.86, .14), (4.95, 0)], rd, 'z', parent=q); return e
def clouds(w):
    for x, y, z, k, sq in dict(calm=[(-17, 52, 12.6, 1.8, .5), (6, 62, 14.6, 2.0, .42), (-3, 68, 11.5, 1.2, .4)], sunny=[(-18, 52, 12.8, 2.0, .62), (5, 62, 15.0, 1.8, .55)], storm=[(-24, 46, 14.6, 4.6, .5), (-9, 44, 15.6, 4.6, .45), (6, 46, 15, 5, .45), (21, 44, 14.2, 4.8, .5), (34, 50, 14.4, 4.5, .5), (-2, 58, 14, 4.2, .36), (15, 60, 13.4, 4.2, .34)])[w]:
        c = PR.cloud(loc=(x, y, z), scale=(k * 1.25, k, k * sq * 1.6), rot=(0, 0, S.R.uniform(-.2, .2)))
        if w == 'storm':
            m = mat('dk', '#59656f', .95, grad=[(-.6, '#3b454f'), (.7, '#6d7a85')])
            for o in c.children: o.data.materials[0] = m
TALL = dict(w=.5625, cam=(-1.5, -16.6, 7.4), to=(-1.5, 4, 2.7), lens=30)      # the title screen on a phone
def harbour(w, layer, out, width, spp, view=None):
    """layer 'sea': everything but the quay (its shadow and reflection stay) · 'quay': the quay on a clear background."""
    reset(None, 11); V = view or VIEW; q = quay(w); trees = lambda o: [o] + [x for c in o.children for x in trees(c)]
    if layer == 'sea':
        for o in trees(q): o.visible_camera = False
        water(w); far(w); clouds(w)
        if w != 'storm': s = mat('sun', '#fff3c0' if w == 'sunny' else '#fff6dc', emit=6 if w == 'sunny' else 2.6); o = ball('sun', 2.7 if w == 'sunny' else 2.1, s, 48, loc=(22, 64, 15.2 if w == 'sunny' else 12.2)); o.visible_diffuse = False
    q.location.x = 1.0; camera(V['cam'], V['to'], V['lens'])
    if w == 'calm': light('SUN', (7, -6, 7), 2.6, (1, .9, .76), .15); fill, st = '#a9cbe6', 1.0
    elif w == 'sunny': light('SUN', (7, -5, 9), 4.2, (1, .96, .86), .1); fill, st = '#9fd2f5', 1.15
    else: light('SUN', (5, -4, 9), 1.9, (.76, .85, .96), .6); fill, st = '#8496a8', 1.25
    world(SKY[w] if layer == 'sea' else None, fill, st); render(out, width, round(width / V['w']), spp, layer == 'quay'); print('OK', w, layer, flush=True)


if __name__ == '__main__':
    what, folder = sys.argv[1], sys.argv[2]; size = int(sys.argv[3]) if len(sys.argv) > 3 else 256; spp = int(sys.argv[4]) if len(sys.argv) > 4 else 48; names = sys.argv[5:]; os.makedirs(folder, exist_ok=True)
    if what == 'scene':
        for w in ('calm', 'sunny', 'storm'):
            for layer in ('sea', 'quay'):
                if not names or f'{layer}_{w}' in names: harbour(w, layer, os.path.join(folder, f'{layer}_{w}.png'), size, spp)
    elif what == 'tall':
        for layer in ('sea', 'quay'): harbour('sunny', layer, os.path.join(folder, f'{layer}_tall.png'), size, spp, TALL)
    else:
        T = CAST if what == 'cast' else BITS
        for n in names or T: shoot(n, globals()[n], *T[n], folder, size, spp, what == 'cast')
