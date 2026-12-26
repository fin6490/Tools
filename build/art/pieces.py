"""The things you play with: chess pieces and Emoji Algebra's fruit, from the same models as the start pictures.
    python pieces.py <out folder> [size] [samples] [names…]
Chess pieces are wp wn wb wr wq wk (ivory) and bp … bk (navy), all to one scale. pack.py <folder> pieces
packs them into two sheets, chesspieces.webp and fruit.webp."""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from sealib import *

import lobbies as L
from lobbies import gloss, leaf, D

STEM = lambda: mat('st', '#7a4a24', .6)


def cherries(e):
    r = gloss('ch', '#e0203c', rough=.12, sss=.08, grad=[(-.3, '#ff5a50'), (0, '#e0203c'), (.3, '#a80f2e')]); g = mat('gs', '#5aa83a', .5)
    for x, z, k in ((-.3, -.34, .3), (.3, -.4, .3)): ball('c', k, r, 40, parent=e, loc=(x, 0, z), scale=(1, 1, .95)); tube('s', [(x, 0, z + k * .8), (x * .72, 0, z + .62), (.12, 0, .52)], .032, g, parent=e)
    leaf(e, gloss('lf', '#49c04a'), (.1, -.02, .5), (0, D(-6), 0), 1.35)
def strawberry(e):
    b = empty('s', parent=e, rot=(0, D(8), 0)); prof = spline([(-.56, 0), (-.5, .12), (-.3, .28), (-.02, .4), (.2, .4), (.33, .25), (.34, 0)], 60)
    lathe('sb', prof, gloss('sb', '#f22e3e', rough=.2, sss=.1, grad=[(-.55, '#ff6a4a'), (-.1, '#f22e3e'), (.34, '#d41f36')]), 'z', parent=b); y = mat('sd', '#ffd66a', .4)
    for i, (z, n) in enumerate(((-.36, 5), (-.2, 7), (-.03, 9), (.13, 9))):
        rr = min(prof, key=lambda p: abs(p[0] - z))[1]
        for j in range(n): a = 2 * math.pi * (j + i * .5) / n; ball('sd', .032, y, 12, parent=b, loc=(rr * .99 * math.sin(a), -rr * .99 * math.cos(a), z), scale=(.8, .8, 1.3))
    g = gloss('cap', '#3fae45')
    for i in range(7): leaf(b, g, (0, 0, .36), (0, D(-6 + 14 * (i % 2)), D(i * 360 / 7 - 12)), 1.15)
    tube('st', [(0, 0, .34), (.02, 0, .5), (.08, 0, .6)], .035, g, parent=b)
def pear(e):
    b = empty('p', parent=e, rot=(0, D(9), 0)); lathe('pr', spline([(-.52, 0), (-.54, .14), (-.44, .34), (-.2, .43), (.04, .34), (.26, .2), (.44, .16), (.52, .07), (.5, 0)], 60), gloss('pr', '#a6d234', rough=.26, sss=.1, grad=[(-.5, '#7fb81f'), (-.1, '#a6d234'), (.5, '#dcec6a')]), 'z', parent=b)
    tube('st', [(0, 0, .48), (.02, 0, .6), (.09, 0, .72)], .035, STEM(), parent=b); leaf(b, gloss('lf', '#49c04a'), (.04, -.02, .56), (0, D(-12), 0), 1.05)
def banana(e):
    b = empty('b', parent=e, rot=(0, D(-14), 0)); A = [math.radians(200 + 142 * i / 12) for i in range(13)]; R = .56
    path = [(R * math.cos(a), 0, R * math.sin(a) * .95 + .34) for a in A]; m = gloss('bn', '#ffd52e', rough=.3, sss=.1, grad=[(-.4, '#ffb81e'), (0, '#ffd52e'), (.4, '#ffe978')])
    tube('bn', path, .19, m, taper=[max(.24, min(1, 1.15 * math.sin(math.pi * (.08 + .84 * i / 12)) ** .55)) for i in range(13)], parent=b); d = mat('tip', '#5b4022', .6); ball('t', .06, d, 16, parent=b, loc=path[0]); tube('tk', [path[-1], (path[-1][0] + .05, 0, path[-1][2] + .14)], .05, d, parent=b)
def grapes(e):
    m = gloss('gr', '#8b46e0', rough=.14, sss=.1, grad=[(-.6, '#6a2cc0'), (0, '#8b46e0'), (.5, '#b98aff')]); k = .185
    for z, xs in ((.22, (-.34, 0, .34)), (0, (-.44, -.15, .15, .44)), (-.22, (-.3, 0, .3)), (-.43, (-.15, .15)), (-.63, (0,))):
        for i, x in enumerate(xs): ball('g', k, m, 28, parent=e, loc=(x, -.12 if (i + len(xs)) % 2 else .02, z))
    tube('st', [(0, 0, .3), (.02, 0, .5), (.1, 0, .64)], .04, STEM(), parent=e); leaf(e, gloss('lf', '#49c04a'), (.05, -.06, .42), (0, D(4), 0), 1.35); leaf(e, gloss('lf', '#49c04a'), (-.02, -.02, .42), (0, D(176), 0), 1.1)
def melon(e):
    b = empty('w', parent=e, rot=(D(-8), D(0), D(14))); arc = lambda r, n=30: [(r * math.cos(math.pi + math.pi * i / n), r * math.sin(math.pi + math.pi * i / n) + .3) for i in range(n + 1)]
    slab('rind', arc(.72), .3, gloss('rd', '#2f9a48', rough=.25), .03, parent=b); slab('pith', arc(.63), .32, gloss('pt', '#eaf7c8', rough=.35), .01, parent=b); slab('flesh', arc(.57), .34, gloss('fl', '#ff4d5e', rough=.28, sss=.12), .01, parent=b); k = mat('pip', '#231320', .2, coat=1)
    for x, z in ((-.3, .1), (0, .12), (.3, .1), (-.15, -.08), (.15, -.08)): ball('pp', .04, k, 14, parent=b, loc=(x, -.175, z), scale=(.8, .5, 1.4))


FRUIT = dict(apple=L.apple, orange=L.orange, lemon=L.lemon, cherries=cherries, strawberry=strawberry, pear=pear, banana=banana, grapes=grapes, melon=melon)
# On a phone a square is 45 pixels wide, so the board's own bishop, queen and king wear what tells them
# apart: a split mitre, a gold crown and a big gold cross. (The start picture keeps the plain ones.)
GOLD = lambda: gloss('G', '#ffb91f', rough=.2)
def bishop(e, m):
    body = L.turned(e, m, [(.4, .13), (.56, .1), (.61, .22), (.67, .11), (.74, .2), (.86, .27), (.98, .25), (1.12, .14), (1.2, .05), (1.21, 0)])
    ball('t', .085, m, 24, parent=e, loc=(0, 0, 1.25)); cut = L.slab('cut', [(-.06, -.05), (.6, -.05), (.6, .05), (-.06, .05)], 2, mat('in', '#7a5a34' if m.name.startswith('W') else '#b9b4ec', .5), 0, parent=e, loc=(.02, 0, .93), rot=(0, D(-52), 0)); cut.hide_render = True
    k = body.modifiers.new('cut', 'BOOLEAN'); k.object = cut; k.operation = 'DIFFERENCE'; k.solver = 'EXACT'; k.material_mode = 'TRANSFER'
def queen(e, m):
    L.turned(e, m, [(.45, .15), (.74, .11), (.8, .24), (.86, .13), (.98, .2), (1.14, .31), (1.11, .2), (1.1, 0)]); g = GOLD(); ball('t', .12, g, 24, parent=e, loc=(0, 0, 1.24))
    for i in range(6): a = math.pi / 3 * i; ball('t', .085, g, 18, parent=e, loc=(.29 * math.cos(a), .29 * math.sin(a), 1.2))
def king(e, m):
    L.turned(e, m, [(.42, .15), (.7, .12), (.76, .25), (.82, .14), (.92, .2), (1.08, .28), (1.14, .2), (1.18, 0)])
    L.slab('x', [(-.06, 0), (.06, 0), (.06, .13), (.2, .13), (.2, .25), (.06, .25), (.06, .4), (-.06, .4), (-.06, .25), (-.2, .25), (-.2, .13), (-.06, .13)], .11, GOLD(), .02, parent=e, loc=(0, 0, 1.13))
CHESS = dict(p=L.pawn, n=L.knight, b=bishop, r=L.rook, q=queen, k=king)


def make(name, folder, size, spp):
    reset(None); e = empty('it'); up = 12; piece = name in [c + p for c in 'wb' for p in CHESS]
    if piece:
        CHESS[name[1]](e, gloss('W', '#fbeccf', rough=.2, sss=.06) if name[0] == 'w' else gloss('K', '#2f2660', rough=.13)); up = 20
        w, h = dict(p=(1.62, 1.24), n=(1.55, 1.34), b=(1.75, 1.18), r=(1.8, 1.32), q=(1.75, 1.12), k=(1.75, 1.0))[name[1]]
        e.scale = (w, w, h)  # stout and nearly one height, so they read on a phone's small squares
        if name[1] == 'n': e.rotation_euler = (0, 0, D(14))
    else: FRUIT[name](e)
    r = 14; cam = camera((0, -r * math.cos(D(up)), r * math.sin(D(up))), (0, 0, 0)); bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); inv = cam.matrix_world.inverted(); P = []
    for o in bpy.data.objects:
        if o.type in ('MESH', 'CURVE') and not o.hide_render: ev = o.evaluated_get(dg); me = ev.to_mesh(); P += [inv @ ev.matrix_world @ v.co for v in me.vertices]; ev.to_mesh_clear()
    x0, x1, y0, y1 = min(p.x for p in P), max(p.x for p in P), min(p.y for p in P), max(p.y for p in P); cam.data.type = 'ORTHO'
    # Chess pieces share one scale and stand on the same line; fruit fills its square.
    if piece: s = 1.8; cam.location = cam.matrix_world @ Vector(((x0 + x1) / 2, y0 + s * .47, 0)); cam.data.ortho_scale = s
    else: cam.location = cam.matrix_world @ Vector(((x0 + x1) / 2, (y0 + y1) / 2, 0)); cam.data.ortho_scale = max(x1 - x0, y1 - y0) * 1.03
    light('SUN', (3, -6, 9), 2.7, (1, .97, .92), .2); light('AREA', (-5, -7, 4), 260, (.9, .95, 1), 5); light('AREA', (4, 6, 5), 520, (.75, .85, 1), 4); light('AREA', (0, -5, -5), 90, (1, .85, .9), 5); world(fill=(.62, .66, .85), strength=.75)
    render(os.path.join(folder, name + '.png'), size, size, spp, True); print('OK', name, flush=True)


if __name__ == '__main__':
    folder = sys.argv[1]; size = int(sys.argv[2]) if len(sys.argv) > 2 else 256; spp = int(sys.argv[3]) if len(sys.argv) > 3 else 48
    for n in sys.argv[4:] or list(FRUIT) + [c + p for c in 'wb' for p in CHESS]: make(n, folder, size, spp)
