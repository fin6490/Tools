"""Lobster Pots' "Your skipper" art: six skippers, six boat colours with matching buoys, the menu icons and the logo.
    python skippers.py faces|crew|boats|buoys|icons|logo <out folder> [size] [samples] [names…]
tools/skippers.py in fin6490/lobster-pots turns these PNGs into assets/art/*.webp. The boat and its crew are separate
layers in one frame, so any skipper can sail any boat."""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import harbour as H
from harbour import *
from harbour import D, hat, peaked, souwester, woolly, felt, frame, studio

# shell colours: belly, main, dark, light, trim
SHELL = dict(captain=('#c9252f', '#ee3f3f', '#d92f38', '#ff6558'), souwester=('#c9571a', '#f5832f', '#e06a1f', '#ffab5c'), woolly=('#157a80', '#22b3ad', '#19969a', '#5fdccf'),
             boater=('#c23c78', '#f26ca5', '#dc5590', '#ff9cc4'), pirate=('#5a34ac', '#8a5ce6', '#7347cf', '#b08cff'), crown=('#c98312', '#ffc02e', '#eba51c', '#ffdf7d'))
BROW = dict(captain='#a81f2a', souwester='#a8480f', woolly='#0e5f68', boater='#a02a62', pirate='#43228a', crown='#a06408')
PAINT = dict(red=('#e8503f', '#f0604c', '#7d211d', '#8f2822'), blue=('#2c7fd8', '#4a98ea', '#153f73', '#1a4c88'), green=('#2f9f68', '#45b87e', '#14543a', '#1a6446'),
             yellow=('#f7b928', '#ffcb4d', '#8a5c0a', '#a06c10'), purple=('#8558de', '#9c72ee', '#3f2680', '#4c2f96'), pink=('#f0669c', '#ff86b4', '#86284f', '#9b325e'))
FLAG = dict(red='#ffc928', blue='#ff6a4a', green='#ffc928', yellow='#e8503f', purple='#ffc928', pink='#3fb7e0')
ROOF = dict(red='#2f7fb8', blue='#f0a92c', green='#d9573f', yellow='#2f7fb8', purple='#33a89c', pink='#6a55c4')


def boater(q):
    m = mat('st', '#f3d183', .7, coat=.2, bump=(34, .35)); lathe('crown', [(-.02, .53), (.3, .53), (.36, .5), (.38, .42), (.38, 0)], m, 'z', parent=q); lathe('brim', [(.03, .5), (.02, .92), (-.01, .95), (-.04, .92), (-.03, .5)], m, 'z', parent=q)
    r = PL.vinyl('rb', '#e2425a', rough=.5); lathe('rib', [(.02, .54), (.03, .555), (.17, .555), (.18, .54)], r, 'z', parent=q)
    for s in (-1, 1): flat(q, 'bow', [(0, .02), (s * .2, .13), (s * .2, -.11), (0, -.02)] if s > 0 else [(0, -.02), (s * .2, -.11), (s * .2, .13), (0, .02)], r, .07, .025, (.3, -.5, .1), (0, 0, 28))
    ball('knot', .06, r, 16, parent=q, loc=(.3, -.53, .1))
def tricorn(q):
    k = felt('pk', '#262a3c'); g = mat('pg', '#ffc23a', .2, 1); w = PL.vinyl('pw', '#fff8ea', rough=.4); lathe('dome', [(-.04, .56), (.2, .57), (.42, .46), (.56, .24), (.6, 0)], k, 'z', parent=q)
    pts = [(-1.0, .1), (-.72, .46), (-.36, .72), (0, .84), (.36, .72), (.72, .46), (1.0, .1), (.6, -.06), (0, -.12), (-.6, -.06)]
    flat(q, 'front', pts, k, .1, .04, (0, -.46, .02), (-14, 0, 0)); flat(q, 'back', [(x, z * .9) for x, z in pts], k, .1, .04, (0, .44, .02), (14, 0, 0)); f = empty('f', parent=q, loc=(0, -.46, .02), rot=(D(-14), 0, 0))
    tube('gold', [(x, -.05, z) for x, z in pts[:7]], .034, g, parent=f)
    ball('sk', .17, w, 32, parent=f, loc=(0, -.09, .4), scale=(1.08, .45, .95)); PR.box(f, 'jaw', (.085, .05, .06), w, .03, loc=(0, -.1, .23))
    for s in (-1, 1): ball('eh', .052, dark(), 18, parent=f, loc=(s * .065, -.17, .39), scale=(1, .4, 1.1)); tube('bn', [(s * -.24, -.055, .14), (s * .24, -.055, .3)], .028, w, parent=f)
def topped(e, who):
    a, b, c, d = SHELL[who]; H.blue(PL.lobster, e, {'#ee3f3f': b, '#c9252f': a, '#ee4040': b, '#ff6558': d, '#d92f38': c}); at = lambda r=(-7, 5, 0), k=1.02, z=1.06, y=.06: hat(e, (0, y, z), r, k)
    if who == 'captain': peaked(at(), '#ffffff', '#22345f')
    elif who == 'souwester': souwester(at((-12, -4, 0), .84, 1.05, .04))
    elif who == 'woolly': woolly(at((-6, 5, 0), .92, .98), '#fff4dc', '#e2574a')
    elif who == 'boater': boater(at((-9, 6, 0), .96, 1.04))
    elif who == 'pirate': tricorn(at((-4, 4, 0), .9, 1.03))
    elif who == 'crown': PL.crown(e, (0, .02, 1.05), (-6, 6, 0), 1.0)
def happy(who): return lambda e: topped(e, who)
def wet(who):
    """Lost: a frown, brows up in the middle and drips."""
    def go(e):
        real = PL.smile; PL.smile = H.frown
        try: topped(e, who)
        finally: PL.smile = real
        E = Ell((0, 0, .35), (.84, .8, .84))
        for s in (-1, 1): p = peg(e, E.at(s * 26, 6)); tube('brow', [(-s * .2, -.12, .34), (0, -.14, .31), (s * .22, -.08, .2)], .036, vinyl('bw', BROW[who]), [1, 1.1, .7], parent=p)
        w = mat('dr', '#8fdcff', .04, coat=1, emit=.25)
        for x, z, r in ((-.95, 1.25, .1), (.98, 1.4, .085), (-.62, 1.72, .07), (.62, .72, .06), (-1.72, .3, .08), (1.74, .1, .07), (.05, 1.95, .08)): lathe('drop', [(-r, 0), (-r * .8, r * .62), (0, r), (r * .9, r * .5), (r * 1.9, 0)], w, 'z', parent=e, loc=(x, -.75, z))
    return go


def swapped(fn, e, swap):
    """Build something of harbour.py's in other paint."""
    real = H.mat
    def m(n, c='#ffffff', *a, **k):
        if k.get('grad'): k['grad'] = [(z, swap.get(h, h)) for z, h in k['grad']]
        return real(n, swap.get((n, c), swap.get(c, c)), *a, **k)
    H.mat = m
    try: fn(e)
    finally: H.mat = real
def paint(col): a, b, dk, dk2 = PAINT[col]; return {'#e8503f': a, '#f0604c': b, '#7d211d': dk, '#8f2822': dk2, ('rf', '#2f7fb8'): ROOF[col], ('fl', '#ffc928'): FLAG[col]}
def buoypaint(col): a, b, dk, dk2 = PAINT[col]; return {'#ff5a3c': a, '#ff7a5c': b, '#c8361f': dk2, ('fl', '#ffc928'): FLAG[col]}


def afloat(name, folder, size, spp, who=None, col='red'):
    """One layer of the boat picture: the boat, or (cut out where the boat hides them) the crew. Both share one frame."""
    reset(None); PL.OPEN.clear(); PL.SHUT.clear(); e = empty('boat'); swapped(lambda q: H.boat(q, False), e, paint(col)); hullset = [o for o in bpy.data.objects if o.type in ('MESH', 'CURVE')]
    c = empty('crew', parent=e, loc=(.72, -.02, .84), rot=(0, 0, D(14)), scale=.5); topped(c, who or 'captain'); e.rotation_euler = (0, 0, D(12)); crew = [o for o in bpy.data.objects if o.type in ('MESH', 'CURVE') and o not in hullset]
    for o in PL.SHUT: o.hide_render = True
    up = D(9); cam = camera((0, -14 * math.cos(up), 14 * math.sin(up)), (0, 0, 0)); bpy.context.view_layer.update(); r = cam.matrix_world.to_3x3(); cam.location = cam.location + r @ Vector((.0, .74, 0)); cam.data.type = 'ORTHO'; cam.data.ortho_scale = 4.1; studio()
    if who:
        for o in hullset: o.is_holdout = True
    else:
        for o in crew: o.hide_render = True
    render(os.path.join(folder, name + '.png'), size, round(size * 3.3 / 4.1), spp, True); print('OK', name, flush=True)


# ------------------------------------------------ icons ------------------------------------------------
GOLD = lambda: mat('gold', '#ffc23a', .22, 1)
def disc(e, r, th, m, loc=(0, 0, 0), **k): return lathe('disc', [(-th, 0), (-th, r - .05), (-th + .05, r), (th - .05, r), (th, r - .05), (th, 0)], m, 'y', 72, parent=e, loc=loc, **k)
def star(e, r, m, loc, th=.1): flat(e, 'star', [((r if i % 2 == 0 else r * .46) * math.sin(math.pi * i / 5), (r if i % 2 == 0 else r * .46) * math.cos(math.pi * i / 5)) for i in range(10)], m, th, .04, loc)
def i_coin(e): g = GOLD(); disc(e, 1, .14, g); torus('rim', .86, .07, mat('rg', '#e89a1a', .3, 1), 'y', parent=e, loc=(0, -.13, 0)); star(e, .5, mat('sg', '#fff0b8', .3, .6), (0, -.16, 0))
def i_trophy(e):
    g = GOLD(); lathe('cup', [(-.32, 0), (-.3, .16), (-.12, .42), (.2, .66), (.72, .76), (.98, .78), (1.02, .84), (.96, .88), (.9, .74), (.3, .6), (0, 0)], g, 'z', parent=e, loc=(0, 0, .2)); lathe('stem', [(-.92, .5), (-.8, .5), (-.74, .2), (-.5, .12), (-.12, .16), (0, .3)], g, 'z', parent=e, loc=(0, 0, .1)); lathe('base', [(-.3, 0), (-.3, .62), (-.05, .58), (0, .5), (0, 0)], mat('ba', '#26344a', .35, coat=.7), 'z', parent=e, loc=(0, 0, -.86))
    for s in (-1, 1): tube('ear', [(s * .72, 0, 1.0), (s * 1.18, 0, 1.0), (s * 1.16, 0, .55), (s * .62, 0, .32)], .085, g, parent=e)
    star(e, .34, mat('st', '#fff4cf', .3, .4), (0, -.76, .66))
def i_medal(e):
    for s in (-1, 1): flat(e, 'rib', [(-.24, 0), (.24, 0), (.24, 1.2), (-.24, 1.2)], PL.vinyl('rb', '#e8503f' if s < 0 else '#3f8fe0', rough=.5), .06, .02, (s * .36, .1, .2), (0, s * 26, 0))
    g = GOLD(); disc(e, .78, .12, g, (0, 0, -.35)); torus('rim', .66, .06, mat('rg', '#e89a1a', .3, 1), 'y', parent=e, loc=(0, -.12, -.35)); star(e, .42, mat('st', '#fff4cf', .3, .4), (0, -.15, -.35))
def i_bottle(e):
    """A message in a bottle: season codes."""
    q = empty('q', parent=e, rot=(0, D(38), 0)); lathe('paper', [(-.62, 0), (-.62, .3), (.42, .3), (.42, 0)], mat('pp', '#fff3d2', .7), 'z', parent=q); torus('tie', .31, .045, mat('ti', '#e8503f', .5), 'z', parent=q, loc=(0, 0, -.1)); glass = ghost('gl', '#58d0c8', 1.5, .32, .5)
    lathe('b', [(-.98, 0), (-1.0, .4), (-.92, .52), (.42, .52), (.68, .4), (.86, .2), (1.24, .18), (1.26, .24), (1.34, .24), (1.36, .17)], glass, 'z', parent=q); lathe('cork', [(1.26, 0), (1.26, .15), (1.58, .19), (1.6, 0)], mat('ck', '#b87c48', .8), 'z', parent=q)
def i_ring(e):
    """A lifebuoy: how to play."""
    m = PL.vinyl('w', '#fff8ea'); r = PL.vinyl('r', '#f0553f'); torus('ring', .78, .3, m, 'y', parent=e)
    for k in range(4):
        a = math.pi / 4 + k * math.pi / 2; pts = [(.78 * math.cos(a + d), 0, .78 * math.sin(a + d)) for d in (-.3, -.15, 0, .15, .3)]; tube('band', pts, .318, r, parent=e)
def i_bell(e):
    g = GOLD(); lathe('bell', [(1.0, 0), (.96, .26), (.8, .44), (.3, .54), (-.3, .66), (-.62, .92), (-.72, .96), (-.74, .9), (-.6, .8), (-.5, .5)], g, 'z', parent=e); ball('tongue', .2, mat('tg', '#c97f12', .3, 1), 28, parent=e, loc=(0, 0, -.82)); torus('eye', .17, .06, g, 'y', parent=e, loc=(0, 0, 1.14)); tube('rope', [(0, 0, -.9), (.05, -.05, -1.15), (-.04, 0, -1.4)], .06, mat('rp', '#e8503f', .7), parent=e)
def i_sun(e):
    m = mat('su', '#ffc928', .35, coat=.8, emit=.35); ball('s', .72, m, 48, parent=e); r = mat('ra', '#ffab1f', .4, coat=.6, emit=.25)
    for k in range(10): a = 2 * math.pi * k / 10; cone(e, (.8 * math.cos(a), 0, .8 * math.sin(a)), (math.cos(a), 0, math.sin(a)), .2, .42, r)
def i_storm(e):
    real = PR.mat; PR.mat = lambda n, c, *a, **k: real(n, '#8fa2b3', .8, coat=.2, grad=[(-.6, '#5f7385'), (.3, '#a9bac8')])
    try: PR.cloud(parent=e, loc=(0, 0, .35), scale=(.62, .62, .62))
    finally: PR.mat = real
    flat(e, 'bolt', [(.18, .1), (-.34, -.62), (-.04, -.6), (-.24, -1.2), (.42, -.42), (.1, -.44), (.4, .1)], mat('bo', '#ffd23a', .3, coat=.8, emit=.5), .16, .05, (0, -.5, .1))
def i_pencil(e):
    q = empty('q', parent=e, rot=(0, D(40), 0)); lathe('w', [(-.7, .26), (.8, .26)], mat('y', '#ffc928', .35, coat=.8), 'z', 6, parent=q); lathe('tip', [(-1.28, 0), (-1.12, .07), (-.7, .26)], mat('wd', '#f0cd98', .6), 'z', 24, parent=q); lathe('lead', [(-1.32, 0), (-1.12, .085), (-1.1, 0)], mat('ld', '#26344a', .4), 'z', 20, parent=q)
    lathe('band', [(.78, .26), (.8, .29), (1.0, .29), (1.02, .26)], mat('tn', '#b9c8d4', .28, .9), 'z', parent=q); lathe('rub', [(1.0, .26), (1.2, .27), (1.3, .2), (1.33, 0)], PL.vinyl('rb', '#f2738f'), 'z', parent=q)
def i_dice(e):
    q = empty('q', parent=e, rot=(D(18), D(-12), D(28))); PR.box(q, 'd', (.74, .74, .74), PL.vinyl('d', '#fff8ea'), .16); p = PL.vinyl('p', '#e8503f')
    for x, z in ((0, 0), (-.36, .36), (.36, -.36), (-.36, -.36), (.36, .36)): ball('p', .13, p, 20, parent=q, loc=(x, -.745, z), scale=(1, .3, 1))
    for y, z in ((-.32, .32), (0, 0), (.32, -.32)): ball('p', .13, p, 20, parent=q, loc=(-.745, y, z), scale=(.3, 1, 1)); 
    for x, y in ((-.3, -.3), (.3, .3)): ball('p', .13, p, 20, parent=q, loc=(x, y, .745), scale=(1, 1, .3))
def i_fin(e):
    """A shark's fin: the loan shark."""
    m = mat('fn', '#5f7f9c', .35, coat=.7, grad=[(-.8, '#48637d'), (.9, '#7fa0bd')]); flat(e, 'fin', [(-.95, -.62), (-.6, .1), (-.05, .72), (.62, 1.04), (.46, .5), (.5, 0), (.82, -.62)], m, .3, .12); w = mat('fo', '#dff5ff', .4, coat=.6)
    for x, r in ((-1.1, .2), (-.75, .28), (-.3, .3), (.15, .3), (.6, .28), (1.0, .2)): ball('foam', r, w, 28, parent=e, loc=(x, -.12, -.72), scale=(1, .8, .62))
def i_lock(e):
    g = GOLD(); PR.box(e, 'b', (.62, .3, .5), g, .14, loc=(0, 0, -.35)); tube('sh', [(-.38, 0, .1), (-.38, 0, .55), (-.2, 0, .86), (.2, 0, .86), (.38, 0, .55), (.38, 0, .1)], .1, mat('tn', '#b9c8d4', .25, .9), parent=e); ball('k', .12, dark(), 20, parent=e, loc=(0, -.31, -.28), scale=(1, .3, 1)); flat(e, 'ks', [(-.05, 0), (.05, 0), (.08, -.28), (-.08, -.28)], dark(), .04, .01, (0, -.31, -.3))
ICONS = dict(coin=(i_coin, 24, 6), trophy=(i_trophy, 0, 10), medal=(i_medal, 0, 4), bottle=(i_bottle, 0, 4), ring=(i_ring, 18, 8), bell=(i_bell, 0, 6), sun=(i_sun, 0, 4), storm=(i_storm, 0, 4), pencil=(i_pencil, 0, 4), dice=(i_dice, 0, 4), fin=(i_fin, 0, 4), lock=(i_lock, 14, 6))


# ------------------------------------------------ the logo ------------------------------------------------
def word(txt, size, m, loc, depth, grow=0, bev=.03, sp=1.0, bend=0):
    """Chunky letters, one object each so they can sit on a curve."""
    font = bpy.data.fonts.load(os.path.join(os.environ.get('LP', '/home/user/lobster-pots'), 'assets/fonts/fredoka-600.ttf'), check_existing=True); adv = []; x = 0
    for ch in txt:
        c = bpy.data.curves.new('m', 'FONT'); c.font = font; c.size = size; c.body = ch + '|'; o = bpy.data.objects.new('m', c); bpy.context.collection.objects.link(o); bpy.context.view_layer.update(); a = o.dimensions.x
        c.body = '|'; bpy.context.view_layer.update(); adv.append((x, a - o.dimensions.x)); x += (a - o.dimensions.x) * sp; bpy.data.objects.remove(o)
    for ch, (cx, w) in zip(txt, adv):
        c = bpy.data.curves.new('t', 'FONT'); c.font = font; c.size = size; c.body = ch; c.align_x = 'CENTER'; c.extrude = depth; c.bevel_depth = bev; c.bevel_resolution = 4; c.offset = grow; c.resolution_u = 16; c.materials.append(m)
        o = bpy.data.objects.new('t', c); bpy.context.collection.objects.link(o); u = (cx + w / 2 - x / 2) / (x / 2); o.location = (loc[0] + cx + w / 2 - x / 2, loc[1], loc[2] - bend * u * u); o.rotation_euler = (D(90), math.atan(2 * bend * u / (x / 2)), 0)
    return x
def logo(folder, size, spp):
    reset(None); red = mat('lr', '#f2503f', .22, coat=1, grad=[(-1, '#e23a34'), (2, '#ff7a5c')]); gold = mat('lg', '#ffc534', .22, coat=1); white = mat('lw', '#fff8ea', .4, coat=.6); navy = mat('ln', '#0c2f4c', .4, coat=.4)
    for txt, s, m, z, b in (('Lobster', 1.75, red, 0, .22), ('Pots', 1.75, gold, -1.32, -.1)):
        x0 = 0 if txt == 'Lobster' else .1
        word(txt, s, navy, (x0, .34, z - .05), .12, .19, .03, 1.03, b); word(txt, s, white, (x0, .16, z), .1, .085, .03, 1.03, b); word(txt, s, m, (x0, -.06, z), .13, 0, .045, 1.03, b)
    # a lobster waving from behind the second word, and a buoy on the other side
    c = empty('l', loc=(-2.35, -.25, -.95), rot=(0, D(-12), D(10)), scale=.46); topped(c, 'captain'); b = empty('b', loc=(2.42, -.25, -1.0), rot=(0, D(14), 0), scale=.62); H.buoy(b)
    for o in PL.SHUT: o.hide_render = True
    cam = camera((0, -14, .8), (0, 0, 0)); w, h = frame(cam); cam.data.ortho_scale = max(w, h); studio(); render(os.path.join(folder, 'logo.png'), size, round(size * h / w), spp, True); print('OK logo', round(size * h / w), flush=True)


if __name__ == '__main__':
    what, folder = sys.argv[1], sys.argv[2]; size = int(sys.argv[3]) if len(sys.argv) > 3 else 256; spp = int(sys.argv[4]) if len(sys.argv) > 4 else 40; names = sys.argv[5:]; os.makedirs(folder, exist_ok=True); on = lambda n: not names or n in names
    if what == 'faces':
        for w in SHELL:
            if on(w): H.shoot(w, happy(w), 0, 5, folder, size, spp); H.shoot('wet_' + w, wet(w), 0, 5, folder, size, spp)
    elif what == 'crew': [afloat('crew_' + w, folder, size, spp, w) for w in SHELL if on(w)]
    elif what == 'boats': [afloat('boat_' + c, folder, size, spp, None, c) for c in PAINT if on(c)]
    elif what == 'buoys': [H.shoot('buoy_' + c, lambda e, c=c: swapped(H.buoy, e, buoypaint(c)), -8, 8, folder, size, spp, False) for c in PAINT if on(c)]
    elif what == 'icons': [H.shoot('i_' + n, f, y, u, folder, size, spp) for n, (f, y, u) in ICONS.items() if on(n)]
    elif what == 'logo': logo(folder, size, spp)
