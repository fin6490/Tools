"""Lobster Pots' "Your skipper" art: six skippers, six boat colours with matching buoys, the menu icons and the logo.
    python skippers.py faces|crew|boats|buoys|trims|wear|where|icons|logo <out folder> [size] [samples] [names…]
tools/skippers.py in fin6490/lobster-pots turns these PNGs into assets/art/*.webp. The boat and its crew are separate
layers in one frame, so any skipper can sail any boat."""
import sys, os, json
sys.modules['skippers'] = sys.modules[__name__]
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import harbour as H
import sealib as S
from harbour import *
from harbour import D, hat, peaked, souwester, woolly, felt, frame, studio

# shell colours: belly, main, dark, light, trim
SHELL = dict(captain=('#c9252f', '#ee3f3f', '#d92f38', '#ff6558'), souwester=('#c9571a', '#f5832f', '#e06a1f', '#ffab5c'), woolly=('#157a80', '#22b3ad', '#19969a', '#5fdccf'),
             boater=('#c23c78', '#f26ca5', '#dc5590', '#ff9cc4'), pirate=('#5a34ac', '#8a5ce6', '#7347cf', '#b08cff'), crown=('#c98312', '#ffc02e', '#eba51c', '#ffdf7d'),
             santa=('#177046', '#2fae68', '#22935a', '#74dba0'), chef=('#cfa77c', '#f8e6cc', '#e6c9a2', '#fff6e6'), cowboy=('#8a4b1e', '#cf7d3a', '#b0642a', '#f0ad6c'), viking=('#28508c', '#4a8be0', '#3a72c0', '#93c2fa'), wizard=('#1d2458', '#3f4db0', '#303b8c', '#7f8df0'),
             partyhat=('#5f9a1c', '#98d23a', '#7dba2a', '#c4ef7a'), topper=('#23273a', '#454c69', '#363c55', '#727b9e'), propeller=('#2f8fc4', '#66c8f4', '#48b0e2', '#a8e4ff'), blossom=('#9a78cf', '#cdaaf8', '#b692e6', '#e6d2ff'), jester=('#8f1a5c', '#d8348c', '#b82876', '#f77fbb'), space=('#8f9db2', '#dfe7f1', '#bccadb', '#ffffff'))
BROW = dict(captain='#a81f2a', souwester='#a8480f', woolly='#0e5f68', boater='#a02a62', pirate='#43228a', crown='#a06408', santa='#0f5535', chef='#a47b4e', cowboy='#6d3813', viking='#1c3b6b', wizard='#151a45', partyhat='#41700f', topper='#12141f', propeller='#1c6a96', blossom='#6f4fa3', jester='#640f3e', space='#66748a')
OLD, NEW = ('captain', 'souwester', 'woolly', 'boater', 'pirate', 'crown'), ('santa', 'chef', 'cowboy', 'viking', 'wizard')      # chosen on the sheet; bought at the hat shop
MORE = ('partyhat', 'topper', 'propeller', 'blossom', 'jester', 'space')      # also bought there: see green.py
PAINT = dict(red=('#e8503f', '#f0604c', '#7d211d', '#8f2822'), blue=('#2c7fd8', '#4a98ea', '#153f73', '#1a4c88'), green=('#2f9f68', '#45b87e', '#14543a', '#1a6446'),
             yellow=('#f7b928', '#ffcb4d', '#8a5c0a', '#a06c10'), purple=('#8558de', '#9c72ee', '#3f2680', '#4c2f96'), pink=('#f0669c', '#ff86b4', '#86284f', '#9b325e'),
             black=('#3a4058', '#4d5676', '#151829', '#1d2138'), mint=('#7fdcc2', '#a5eed8', '#2b7a68', '#34907a'), gold=('#eba51c', '#ffd760', '#7a4a08', '#94600e'))      # the last three are sold at the boatyard
FLAG = dict(red='#ffc928', blue='#ff6a4a', green='#ffc928', yellow='#e8503f', purple='#ffc928', pink='#3fb7e0', black='#ffffff', mint='#ffd23f', gold='#e2333f')
ROOF = dict(red='#2f7fb8', blue='#f0a92c', green='#d9573f', yellow='#2f7fb8', purple='#33a89c', pink='#6a55c4', black='#d8404a', mint='#ff8f7a', gold='#9c2f3c')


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
def santa(q):
    m, f = mat('sh', '#e2333f', .75, bump=(20, .25)), mat('fur', '#ffffff', .95, bump=(16, .8)); lathe('cone', [(0, .56), (.2, .55), (.42, .44)], m, 'z', parent=q); loft('fold', [(-.08, .3, .3, .46), (.12, .56, .3, .4), (.42, .68, .2, .28), (.7, .56, .13, .17), (.86, .34, .08, .1), (.9, .24, .02, .02)], m, 28, 30, parent=q); torus('trim', .55, .13, f, 'z', parent=q, loc=(0, 0, .02)); ball('pom', .17, f, 24, parent=q, loc=(.9, 0, .2))
def chef(q):
    m = mat('cw', '#ffffff', .7, coat=.1); lathe('band', [(-.04, .5), (.42, .52), (.46, .48), (.46, 0)], m, 'z', parent=q)
    for i in range(7): a = 2 * math.pi * i / 7; ball('puff', .33, m, 24, parent=q, loc=(.36 * math.cos(a), .36 * math.sin(a), .66), scale=(1, 1, .95))
    ball('puff', .42, m, 24, parent=q, loc=(0, 0, .82))
    for i in range(12): a = 2 * math.pi * (i + .5) / 12; tube('pl', [(.515 * math.cos(a), .515 * math.sin(a), .02), (.53 * math.cos(a), .53 * math.sin(a), .4)], .014, mat('cl', '#d9dfe8', .8), parent=q)
def cowboy(q):
    m = felt('cb', '#a8703c'); lathe('crown', [(-.02, .5), (.3, .47), (.52, .38), (.54, .22), (.44, 0)], m, 'z', parent=q, scale=(.92, 1.12, 1)); lathe('band', [(.0, .52), (.02, .545), (.13, .53), (.14, .5)], vinyl('cbb', '#5b3218', rough=.5), 'z', parent=q, scale=(.92, 1.12, 1)); n = 48
    skin([[(r * math.cos(2 * math.pi * i / n) * .98, r * math.sin(2 * math.pi * i / n) * 1.06, z + .3 * max(0, (r - .5) / .5) ** 1.4 * abs(math.cos(2 * math.pi * i / n)) ** 2.2) for i in range(n)] for r, z in ((.46, .0), (.75, .0), (1.0, .02), (1.02, -.01), (.75, -.05), (.46, -.05))], 'brim', m, parent=q); g = mat('sg', '#ffc23a', .2, 1); flat(q, 'st', [((.13 if i % 2 == 0 else .055) * math.sin(math.pi * i / 5), (.13 if i % 2 == 0 else .055) * math.cos(math.pi * i / 5)) for i in range(10)], g, .05, .015, (0, -.6, .1))
def viking(q):
    st, br, hn = mat('vs', '#a9bccb', .32, .8), mat('vb', '#d99a3a', .3, .8), mat('vh', '#fff1d2', .45, coat=.4); lathe('dome', [(0, .58), (.18, .57), (.4, .44), (.56, .2), (.6, 0)], st, 'z', parent=q); torus('rim', .57, .07, br, 'z', parent=q, loc=(0, 0, .03)); tube('ridge', [(0, -.6, .05), (0, -.5, .38), (0, 0, .64), (0, .5, .38), (0, .6, .05)], .055, br, parent=q)
    for s in (-1, 1): tube('horn', [(s * .5, 0, .2), (s * .86, 0, .24), (s * 1.02, -.04, .56), (s * .92, -.06, .92)], .17, hn, [1, .86, .55, .1], parent=q); torus('hr', .18, .045, br, 'x', parent=q, loc=(s * .56, 0, .2))
def wizard(q):
    m = mat('wz', '#5a3fc4', .7, bump=(12, .15)); lathe('brim', [(.04, .5), (.0, .82), (-.03, .98), (-.07, .96), (-.05, .8), (-.03, .5)], m, 'z', parent=q); loft('pt', [(-.02, 0, .02, .02)] * 2, m, 8, 4, parent=q)
    skin([[(cx + r * math.cos(2 * math.pi * i / 40), r * math.sin(2 * math.pi * i / 40), z) for i in range(40)] for z, r, cx in ((-.02, .56, 0), (.25, .46, .0), (.55, .34, .02), (.85, .22, .08), (1.08, .12, .2), (1.2, .02, .36))], 'cone', m, parent=q); lathe('band', [(.0, .57), (.02, .6), (.16, .56), (.17, .52)], vinyl('wb', '#ffc23a', rough=.4), 'z', parent=q); y = mat('ws', '#ffe27a', .3, emit=.5)
    for x, z, r, a in ((-.2, .36, .1, 10), (.18, .56, .075, -12), (.02, .84, .06, 20)): d = .5 - .33 * z; flat(q, 'ws', [((r if i % 2 == 0 else r * .45) * math.sin(math.pi * i / 5), (r if i % 2 == 0 else r * .45) * math.cos(math.pi * i / 5)) for i in range(10)], y, .04, .012, (x, -math.sqrt(max(.01, d * d - x * x)) - .02, z), (-18, a, 0))
def topped(e, who):
    a, b, c, d = SHELL[who]; H.blue(PL.lobster, e, {'#ee3f3f': b, '#c9252f': a, '#ee4040': b, '#ff6558': d, '#d92f38': c}); at = lambda r=(-7, 5, 0), k=1.02, z=1.06, y=.06: hat(e, (0, y, z), r, k)
    if who == 'captain': peaked(at(), '#ffffff', '#22345f')
    elif who == 'souwester': souwester(at((-12, -4, 0), .84, 1.05, .04))
    elif who == 'woolly': woolly(at((-6, 5, 0), .92, .98), '#fff4dc', '#e2574a')
    elif who == 'boater': boater(at((-9, 6, 0), .96, 1.04))
    elif who == 'pirate': tricorn(at((-4, 4, 0), .9, 1.03))
    elif who in NEW: r, k, z, y = dict(santa=((-6, 4, 0), .96, 1.0, .06), chef=((-6, 5, 0), .94, 1.05, .06), cowboy=((-8, 5, 0), .98, 1.03, .06), viking=((-8, 4, 0), .98, 1.0, .05), wizard=((-7, 6, 0), .96, 1.03, .06))[who]; globals()[who](at(r, k, z, y))
    elif who in MORE: import green; r, k, z, y = green.HATS[who]; green.BUILD[who](at(r, k, z, y))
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
        if n == 'hull' and swap.get('#e8503f') == PAINT['gold'][0]: k.update(metal=.85); a = (.24,)
        return real(n, swap.get((n, c), swap.get(c, c)), *a, **k)
    H.mat = m
    try: fn(e)
    finally: H.mat = real
def paint(col): a, b, dk, dk2 = PAINT[col]; return {'#e8503f': a, '#f0604c': b, '#7d211d': dk, '#8f2822': dk2, ('rf', '#2f7fb8'): ROOF[col], ('fl', '#ffc928'): FLAG[col]}
def buoypaint(col): a, b, dk, dk2 = PAINT[col]; return {'#ff5a3c': a, '#ff7a5c': b, '#c8361f': dk2, ('fl', '#ffc928'): FLAG[col]}


def lights(e):
    """Fairy lights from the mast to both ends of the boat."""
    C = ('#ff5d5d', '#ffd23f', '#5fd0ff', '#7ce08a', '#ff9ae0'); n = 0
    for a, b, sag in (((-.95, 0, 2.1), (1.86, -.1, .72), .28), ((-.95, 0, 2.1), (-1.5, -.2, .6), .1)):
        P = [Vector(a).lerp(Vector(b), i / 9) - Vector((0, 0, sag * 4 * (i / 9) * (1 - i / 9))) for i in range(10)]; tube('wr', [tuple(p) for p in P], .014, mat('wr', '#2a3a4c', .6), parent=e)
        for p in P[1:-1]: ball('bu', .075, mat('bu', C[n % 5], .2, emit=1.5), 14, parent=e, loc=tuple(p - Vector((0, .02, .07)))); n += 1
def flowers(e):
    """Flower boxes along the side, and a wreath round the lifebelt."""
    C = ('#ff6f8f', '#ffffff', '#ffd23f', '#b58cff')
    for i in range(3): x = -.35 + i * .62; PR.box(e, 'bx', (.24, .09, .08), mat('bx', '#8d5a34', .7), .02, loc=(x, -.8, .3)); ball('lf', .2, mat('lf', '#4f9a52', .8), 14, parent=e, loc=(x, -.82, .39), scale=(1.15, .6, .5)); [ball('fw', .075, mat('fw', C[(i + j) % 4], .5), 10, parent=e, loc=(x - .17 + j * .11, -.9 + .02 * (j % 2), .45 + .03 * (j % 2))) for j in range(4)]
    for j in range(10): a = 2 * math.pi * j / 10; ball('fw', .06, mat('fw', C[j % 4], .5), 10, parent=e, loc=(-.72 + .2 * math.cos(a), -.5, .52 + .2 * math.sin(a)))
def jolly(e):
    """A pirate flag, twice the size of the old one."""
    k, w = mat('jk', '#1d2233', .6), mat('jw', '#ffffff', .5); fin('jf', [(-.97, 2.2), (-1.5, 2.16), (-2.02, 2.24), (-2.0, 1.6), (-1.5, 1.52), (-.97, 1.58)], .04, k, parent=e, loc=(0, -.02, 0)); ball('sk', .15, w, 18, parent=e, loc=(-1.5, -.05, 1.93), scale=(1.05, .25, .95)); PR.box(e, 'jw', (.075, .03, .05), w, .02, loc=(-1.5, -.055, 1.79))
    for s in (-1, 1): ball('eh', .042, k, 12, parent=e, loc=(-1.5 + s * .056, -.095, 1.93), scale=(1, .3, 1.1)); tube('bn', [(-1.5 - s * .22, -.045, 1.62), (-1.5 + s * .22, -.045, 1.8)], .022, w, parent=e)
def figure(e):
    """A golden lobster at the bow."""
    c = empty('fig', parent=e, loc=(1.66, -.1, 1.02), rot=(D(2), D(10), D(34)), scale=.27); real = S.mat; g = lambda n, col='#fff', *a, **k: real(n, '#ffc23a', .22, 1)
    for m in (PL, H): m.mat = g
    try: PL.lobster(c)
    finally:
        for m in (PL, H): m.mat = real
TRIMS = dict(lights=lights, flowers=flowers, jolly=jolly, figure=figure)


def afloat(name, folder, size, spp, who=None, col='red', trim=None, wear=None):
    """One layer of the boat picture: the boat, or (cut out where the boat hides them) the crew. Both share one frame."""
    reset(None); PL.OPEN.clear(); PL.SHUT.clear(); e = empty('boat'); swapped(lambda q: H.boat(q, False), e, paint(col)); hullset = [o for o in bpy.data.objects if o.type in ('MESH', 'CURVE')]
    c = empty('crew', parent=e, loc=(.72, -.02, .84), rot=(0, 0, D(14)), scale=.5); topped(c, who or 'captain'); e.rotation_euler = (0, 0, D(12)); crew = [o for o in bpy.data.objects if o.type in ('MESH', 'CURVE') and o not in hullset]
    for o in PL.SHUT: o.hide_render = True
    up = D(9); cam = camera((0, -14 * math.cos(up), 14 * math.sin(up)), (0, 0, 0)); bpy.context.view_layer.update(); r = cam.matrix_world.to_3x3(); cam.location = cam.location + r @ Vector((.0, .74, 0)); cam.data.type = 'ORTHO'; cam.data.ortho_scale = 4.1; studio()
    if who:
        for o in hullset: o.is_holdout = True
    else:
        for o in crew: o.hide_render = True
    if trim:          # only the trimmings, cut out where the boat and the crew hide them
        for o in crew: o.hide_render = o in PL.SHUT
        for o in hullset + crew: o.is_holdout = trim != 'sail'; o.hide_render = o.hide_render or trim == 'sail'          # (the sail goes up behind the lot)
        TRIMS[trim](e); bpy.context.view_layer.update()
    if wear:          # only what the skipper has put on
        import green
        for o in crew: o.hide_render = o in PL.SHUT
        for o in hullset + crew: o.is_holdout = True
        green.WEAR[wear](c); bpy.context.view_layer.update()
    render(os.path.join(folder, name + '.png'), size, round(size * 3.3 / 4.1), spp, True); print('OK', name, flush=True)


# ------------------------------------------------ clothes, as layers over any face ------------------------------------------------
UP = 5                            # how far above the faces the camera is
SPAN = (4.3, .2)                  # the clothes' own picture: how much it shows, and how high its middle is
def where(who):
    """Where the camera sat for a face: how much it shows, and its middle."""
    reset(None); PL.OPEN.clear(); PL.SHUT.clear(); e = empty(who); (wet(who[4:]) if who[:4] == 'wet_' else happy(who))(e)
    for o in PL.SHUT: o.hide_render = True
    cam = camera((0, -14 * math.cos(D(UP)), 14 * math.sin(D(UP))), (0, 0, 0)); w, h = frame(cam); inv = cam.matrix_world.to_3x3().inverted(); bpy.context.view_layer.update(); p = cam.matrix_world.to_3x3().inverted() @ cam.location; return [round(max(w, h), 4), round(p.x, 4), round(p.y, 4)]
def worn(name, folder, size, spp):
    """One thing to wear, cut out where the lobster hides it."""
    import green
    reset(None); PL.OPEN.clear(); PL.SHUT.clear(); e = empty('x'); topped(e, 'captain'); [bpy.data.objects.remove(o) for o in [o for o in bpy.data.objects if green.V.under(o, ('hat',)) and o.type in ('MESH', 'CURVE')]]
    for o in PL.SHUT: o.hide_render = True
    for o in bpy.data.objects: o.is_holdout = o.type in ('MESH', 'CURVE')
    green.WEAR[name](e); cam = camera((0, -14 * math.cos(D(UP)), 14 * math.sin(D(UP))), (0, 0, 0)); bpy.context.view_layer.update(); cam.location = cam.location + cam.matrix_world.to_3x3() @ Vector((0, SPAN[1], 0)); cam.data.type = 'ORTHO'; cam.data.ortho_scale = SPAN[0]; studio(); render(os.path.join(folder, 'wear_' + name + '.png'), size, size, spp, True); print('OK wear', name, flush=True)


# ------------------------------------------------ icons ------------------------------------------------
GOLD = lambda n='gold', c='#ffc42e': mat(n, c, .3, .5, coat=.8)
def disc(e, r, th, m, loc=(0, 0, 0), **k): return lathe('disc', [(-th, 0), (-th, r - .05), (-th + .05, r), (th - .05, r), (th, r - .05), (th, 0)], m, 'y', 72, parent=e, loc=loc, **k)
def star(e, r, m, loc, th=.1): flat(e, 'star', [((r if i % 2 == 0 else r * .46) * math.sin(math.pi * i / 5), (r if i % 2 == 0 else r * .46) * math.cos(math.pi * i / 5)) for i in range(10)], m, th, .04, loc)
def i_coin(e): g = GOLD(); disc(e, 1, .14, g); torus('rim', .86, .07, GOLD('rg', '#f0a01c'), 'y', parent=e, loc=(0, -.13, 0)); star(e, .5, mat('sg', '#fff0b8', .3, .6), (0, -.16, 0))
def i_trophy(e):
    g = GOLD(); lathe('cup', [(-.32, 0), (-.3, .16), (-.12, .42), (.2, .66), (.72, .76), (.98, .78), (1.02, .84), (.96, .88), (.9, .74), (.3, .6), (0, 0)], g, 'z', parent=e, loc=(0, 0, .2)); lathe('stem', [(-.92, .5), (-.8, .5), (-.74, .2), (-.5, .12), (-.12, .16), (0, .3)], g, 'z', parent=e, loc=(0, 0, .1)); lathe('base', [(-.3, 0), (-.3, .62), (-.05, .58), (0, .5), (0, 0)], mat('ba', '#26344a', .35, coat=.7), 'z', parent=e, loc=(0, 0, -.86))
    for s in (-1, 1): tube('ear', [(s * .72, 0, 1.0), (s * 1.18, 0, 1.0), (s * 1.16, 0, .55), (s * .62, 0, .32)], .085, g, parent=e)
    star(e, .34, mat('st', '#fff4cf', .3, .4), (0, -.76, .66))
def i_medal(e):
    for s in (-1, 1): flat(e, 'rib', [(-.24, 0), (.24, 0), (.24, 1.2), (-.24, 1.2)], PL.vinyl('rb', '#e8503f' if s < 0 else '#3f8fe0', rough=.5), .06, .02, (s * .36, .1, .2), (0, s * 26, 0))
    g = GOLD(); disc(e, .78, .12, g, (0, 0, -.35)); torus('rim', .66, .06, GOLD('rg', '#f0a01c'), 'y', parent=e, loc=(0, -.12, -.35)); star(e, .42, mat('st', '#fff4cf', .3, .4), (0, -.15, -.35))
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
def i_steel(e):
    """A lobster pot with a steel frame."""
    st = mat('sf', '#a8bccb', .25, .9); H.creel(e, st) if H.creel.__code__.co_argcount > 1 else H.creel(e)
    for x in (-.95, .95): tube('bar', [(x, -.56, -.44), (x, -.58, .02), (x, -.36, .46), (x, 0, .58), (x, .36, .46), (x, .58, .02), (x, .56, -.44)], .085, st, parent=e)
    for y, z in ((-.57, -.42), (.57, -.42), (0, .58)): tube('bar', [(-.95, y, z), (.95, y, z)], .07, st, parent=e)
    for x in (-.95, .95):
        for y, z in ((-.57, -.42), (.57, -.42), (0, .58)): ball('bolt', .12, GOLD(), 16, parent=e, loc=(x, y, z))
def i_umbrella(e):
    """Storm cover: an umbrella."""
    q = empty('q', parent=e, rot=(D(14), D(-16), 0)); n, m = 48, 9; C = (mat('ua', '#e8503f', .4, coat=.6), mat('ub', '#fff6e6', .4, coat=.6))
    for k in range(8):
        rows = []
        for j in range(m + 1): f = j / m; r = 1.12 * math.sin(f * 1.35); z = .95 * math.cos(f * 1.35) - .2; rows.append([(r * math.cos(a) * (1 - .1 * f * math.sin(math.pi * i / 6)), r * math.sin(a) * (1 - .1 * f * math.sin(math.pi * i / 6)), z + .1 * f * math.sin(math.pi * i / 6)) for i in range(7) for a in [2 * math.pi * (k + i / 6) / 8]])
        me = bpy.data.meshes.new('u'); vs = [v for r in rows for v in r]; me.from_pydata(vs, [], [(j * 7 + i, j * 7 + i + 1, (j + 1) * 7 + i + 1, (j + 1) * 7 + i) for j in range(m) for i in range(6)]); o = bpy.data.objects.new('u', me); bpy.context.collection.objects.link(o); o.parent = q; me.materials.append(C[k % 2]); [setattr(p, 'use_smooth', True) for p in me.polygons]; d = o.modifiers.new('s', 'SOLIDIFY'); d.thickness = .04
    w = mat('hw', '#8d5a34', .5, coat=.4); tube('st', [(0, 0, .7), (0, 0, -.9), (.06, 0, -1.08), (.22, 0, -1.14), (.36, 0, -1.02), (.38, 0, -.86)], .06, w, parent=q); ball('tip', .08, GOLD(), 16, parent=q, loc=(0, 0, .82))
def i_scales(e):
    """Raid cover: the scales of justice."""
    g = GOLD(); lathe('base', [(-1.0, 0), (-1.0, .52), (-.9, .52), (-.82, .2), (.86, .07), (.86, 0)], g, 'z', parent=e); ball('top', .14, g, 20, parent=e, loc=(0, 0, .92)); q = empty('q', parent=e, loc=(0, 0, .7), rot=(0, D(8), 0)); tube('beam', [(-.95, 0, 0), (-.5, 0, .08), (0, 0, .1), (.5, 0, .08), (.95, 0, 0)], .065, g, parent=q)
    for s in (-1, 1):
        x, z = s * .95 * math.cos(D(8)), .7 - s * .95 * math.sin(D(8))
        for a in (0, 120, 240): tube('ch', [(x, 0, z), (x + .36 * math.cos(D(a - 90)), .36 * math.sin(D(a - 90)), z - .74)], .018, mat('cn', '#b9c8d4', .3, .9), parent=e)
        lathe('pan', [(z - .74, .4), (z - .8, .38), (z - .92, .2), (z - .94, 0), (z - .86, 0), (z - .76, .34)], g, 'z', parent=e, loc=(x, 0, 0))
def i_card(e):
    """Biscoe's trust: his card, with a fin on it."""
    q = empty('q', parent=e, rot=(D(-8), D(-10), D(16))); PR.box(q, 'c', (1.12, .05, .74), mat('cb', '#4a2f8e', .3, coat=.9), .1); PR.box(q, 'st', (1.12, .052, .1), mat('cs', '#2a1a58', .4), .01, loc=(0, 0, .42)); PR.box(q, 'ch', (.2, .06, .15), GOLD(), .04, loc=(-.7, -.02, .02)); m = mat('fw', '#cfe3f2', .35, coat=.5); flat(q, 'fin', [(-.34, -.3), (-.2, 0), (.06, .24), (.36, .36), (.28, .12), (.3, -.08), (.42, -.3)], m, .05, .02, (.42, -.06, -.12))
    for i in range(5): ball('dot', .05, mat('fw', '#cfe3f2', .35), 12, parent=q, loc=(-.86 + i * .15, -.055, -.46), scale=(1, .4, 1))
ICONS = dict(coin=(i_coin, 24, 6), trophy=(i_trophy, 0, 10), medal=(i_medal, 0, 4), bottle=(i_bottle, 0, 4), ring=(i_ring, 18, 8), bell=(i_bell, 0, 6), sun=(i_sun, 0, 4), storm=(i_storm, 0, 4), pencil=(i_pencil, 0, 4), dice=(i_dice, 0, 4), fin=(i_fin, 0, 4), lock=(i_lock, 14, 6), steel=(i_steel, 24, 16), umbrella=(i_umbrella, 0, 6), scales=(i_scales, 10, 8), card=(i_card, 0, 4))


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
def melt(build, m, plug=False, voxel=.011):
    """One solid piece out of letters that run into each other: left as they are, the faces they share come out as black flecks."""
    was = set(bpy.data.objects); build(); bpy.context.view_layer.update(); new = [o for o in bpy.data.objects if o not in was]
    if plug:                                                                       # nothing shows through the middle of an o
        for o in list(new):
            if o.data.body in 'obP': q = lathe('plug', [(-.1, 0), (-.1, .2), (.1, .2), (.1, 0)], m, 'y', parent=None); q.matrix_world = Matrix.Translation(o.matrix_world @ Vector((.12 if o.data.body == 'b' else 0, .8 if o.data.body == 'P' else .42, 0))); new.append(q)
    bpy.ops.object.select_all(action='DESELECT')
    for o in new: o.select_set(True)
    bpy.context.view_layer.objects.active = new[0]; bpy.ops.object.convert(target='MESH'); bpy.ops.object.join(); o = bpy.context.view_layer.objects.active; bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    r = o.modifiers.new('r', 'REMESH'); r.mode = 'VOXEL'; r.voxel_size = voxel; r.use_smooth_shade = True; q = o.modifiers.new('s', 'SMOOTH'); q.factor = .5; q.iterations = 5; o.data.materials.clear(); o.data.materials.append(m)
def logo(folder, size, spp):
    reset(None); red = mat('lr', '#f2503f', .22, coat=1, grad=[(-1, '#e23a34'), (2, '#ff7a5c')]); gold = mat('lg', '#ffc534', .22, coat=1); white = mat('lw', '#fff8ea', .4, coat=.6); navy = mat('ln', '#0c2f4c', .4, coat=.4)
    for txt, s, m, z, b in (('Lobster', 1.75, red, 0, .22), ('Pots', 1.75, gold, -1.32, -.1)):
        x0 = 0 if txt == 'Lobster' else .1
        for mm, y, dz, dep, grow in ((navy, .34, -.05, .12, .235), (white, .16, 0, .1, .085)): melt(lambda: word(txt, s, mm, (x0, y, z + dz), dep, grow, .03, 1.03, b), mm, mm is navy)
        word(txt, s, m, (x0, -.06, z), .13, 0, .045, 1.03, b)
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
    elif what == 'trims': import green; TRIMS.update(green.BOATS); [afloat('trim_' + t, folder, size, spp, None, 'red', t) for t in TRIMS if on(t)]
    elif what == 'wear': import green; [(worn(w, folder, size, spp), afloat('crew_wear_' + w, folder, 480, spp, None, 'red', None, w)) for w in green.WEAR if on(w)]
    elif what == 'where': open(os.path.join(folder, 'where.json'), 'w').write(json.dumps(dict(span=SPAN, **{p + w: where(p + w) for w in SHELL for p in ('', 'wet_')}))); print('OK where', flush=True)
    elif what == 'buoys': [H.shoot('buoy_' + c, lambda e, c=c: swapped(H.buoy, e, buoypaint(c)), -8, 8, folder, size, spp, False) for c in PAINT if on(c)]
    elif what == 'icons': [H.shoot('i_' + n, f, y, u, folder, size, spp) for n, (f, y, u) in ICONS.items() if on(n)]
    elif what == 'logo': logo(folder, size, spp)
