"""Lobster Pots' fishing village, for real: a small 3D harbour the game walks round.
    python village.py look <out folder> [width] [samples] [spot…]    pictures from the game's own camera
    python village.py bake <out folder> [atlas size] [samples]       town.bin + town.png: the buildings, with their light painted on
    python village.py cast <out folder>                              cast.bin: the lobster, the hats, the shopkeepers and the boats
tools/village.gd in fin6490/lobster-pots turns the files into village/*.res.

The town never moves and is only ever seen from the south, so its light and shadow are worked out here and
painted into one picture; faces nobody can see are thrown away. x is right, y is away from you, z is up: metres,
in a world where a lobster in a hat is about 1.5 m tall."""
import sys, os, json, struct
sys.modules['village'] = sys.modules[__name__]          # green.py shares this module, however it was started
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import sealib as S
import pals as PL
import props as PR
import harbour as H
import skippers as K
from sealib import *
from harbour import D, hat, peaked, souwester, woolly, fedora, bowler, flatcap

R = random.Random(5)
WATER = -1.0


# ------------------------------------------------ painted surfaces ------------------------------------------------
def surf(name, a, b, line, w=.9, h=.24, gap=.012, off=.5, rough=.75, shade=0, turn=False, dirt=.12):
    """Planks, bricks or tiles: a brick pattern in metres on the 'tx' map. shade darkens the top of each row, like a lap."""
    m = bpy.data.materials.new(name); m.use_nodes = True; k = Nodes(m.node_tree); L = k.L; bs = next(n for n in k.N if n.type == 'BSDF_PRINCIPLED'); bs.inputs['Roughness'].default_value = rough
    uv = k.add('UVMap'); uv.uv_map = 'tx'; v = uv.outputs[0]
    if turn: mp = k.add('Mapping'); mp.inputs['Rotation'].default_value = (0, 0, math.pi / 2); L.new(v, mp.inputs[0]); v = mp.outputs[0]
    br = k.add('TexBrick', offset=off); L.new(v, br.inputs['Vector'])
    for key, q in (('Color1', lin(a)), ('Color2', lin(b)), ('Mortar', lin(line)), ('Scale', 1), ('Mortar Size', gap), ('Mortar Smooth', .3), ('Brick Width', w), ('Row Height', h)): br.inputs[key].default_value = q
    col = br.outputs[0]
    if shade:
        s = k.add('SeparateXYZ'); L.new(v, s.inputs[0]); f = k.math('FRACT', k.math('DIVIDE', s.outputs[1], h)); mx = k.add('Mix', data_type='RGBA', blend_type='MULTIPLY'); L.new(k.math('MULTIPLY', k.math('POWER', f, 2), shade), mx.inputs[0]); L.new(col, mx.inputs[6]); mx.inputs[7].default_value = (.25, .2, .3, 1); col = mx.outputs[2]
    if dirt:
        g = k.add('NewGeometry'); nz = k.add('TexNoise'); nz.inputs['Scale'].default_value = .9; nz.inputs['Detail'].default_value = 5; L.new(g.outputs['Position'], nz.inputs['Vector'])
        mx = k.add('Mix', data_type='RGBA', blend_type='OVERLAY'); mx.inputs[0].default_value = dirt * 3; L.new(col, mx.inputs[6]); L.new(nz.outputs[0], mx.inputs[7]); col = mx.outputs[2]
    L.new(col, bs.inputs['Base Color']); return m
def planks(name, a, b=None, w=.26, long=2.6, turn=True, line='#4a3524', **k): return surf(name, a, b or a, line, long, w, .012, turn=turn, **k)
def tiles(name, a, b, line): return surf(name, a, b, line, .34, .3, .014, shade=.5, rough=.6, turn=True)
def plaster(name, c): return mat(name, c, .85, bump=(9, .1))
WHITE = lambda: mat('white', '#fffaf0', .5)
def glass(lit=False): return mat('glass', '#ffd98a' if lit else '#5fa9c9', .12, coat=1, emit=.9 if lit else .06)


# ------------------------------------------------ parts of a building ------------------------------------------------
def B(e, name, size, m, loc=(0, 0, 0), rot=(0, 0, 0), bev=.03):
    """A box, by its full size in metres."""
    o = PR.box(e, name, tuple(x / 2 for x in size), m, min(bev, min(size) * .3), loc=loc, rot=tuple(D(a) for a in rot)); o.modifiers['b'].segments = 1; return o
def L8(name, prof, m, axis='z', seg=16, **k): return lathe(name, prof, m, axis, seg=seg, **k)
def wire(name, pts, r, m, bends=2, sides=0, **k):
    o = S.tube(name, pts, r, m, **k); o.data.bevel_resolution = sides; o.data.resolution_u = bends; [setattr(q, 'resolution_u', bends) for q in o.data.splines]; return o
def words(e, txt, size, m, loc, rot=(90, 0, 0), th=.03, sp=1.0):
    cu = bpy.data.curves.new('txt', 'FONT'); cu.body = txt; cu.size = size; cu.extrude = 0; cu.align_x = 'CENTER'; cu.align_y = 'CENTER'; cu.space_character = sp; cu.resolution_u = 2
    cu.font = bpy.data.fonts.load(FONT, check_existing=True); cu.materials.append(m); o = bpy.data.objects.new('txt', cu); bpy.context.collection.objects.link(o); return place(o, parent=e, loc=loc, rot=tuple(D(a) for a in rot))
FONT = os.environ.get('FREDOKA') or os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'lobster-pots', 'assets', 'fonts', 'fredoka-600.ttf')
def window(e, x, z, w=.8, h=1.0, y=0, lit=False, box=None, bars=True):
    fr = WHITE(); B(e, 'wf', (w + .16, .1, h + .16), fr, (x, y - .03, z)); B(e, 'wg', (w, .06, h), glass(lit), (x, y - .07, z), bev=.005)
    if bars: B(e, 'mv', (.05, .05, h), fr, (x, y - .1, z), bev=.005); B(e, 'mh', (w, .05, .05), fr, (x, y - .1, z), bev=.005)
    B(e, 'sill', (w + .3, .2, .07), fr, (x, y - .08, z - h / 2 - .1), bev=.015)
    if box:
        B(e, 'fb', (w + .1, .2, .18), mat('fb', '#8d5a34', .7), (x, y - .16, z - h / 2 - .16))
        for i in range(5): ball('fl', .1, mat('fl', box[i % len(box)], .6), 8, parent=e, loc=(x + (i - 2) * w * .23, y - .17 + R.uniform(-.03, .03), z - h / 2 - .02 + R.uniform(-.02, .03)))
        ball('lf', .12, mat('lf', '#4f9a52', .8), 8, parent=e, loc=(x, y - .15, z - h / 2 - .06), scale=(w * 4, .8, .5))
def door(e, x, col, w=1.05, h=2.1, y=0, double=False, light_=True):
    fr = WHITE(); B(e, 'df', (w + .2, .14, h + .12), fr, (x, y - .04, h / 2 + .05)); m = planks('door', col, col, .2, 9, line='#20303a', dirt=.05)
    for s in ((-.25, .25) if double else (0,)): B(e, 'dr', (w * (.47 if double else .94), .1, h), m, (x + s * w, y - .1, h / 2)); ball('kn', .05, mat('kn', '#ffc23a', .2, 1), 8, parent=e, loc=(x + (s * w * .16 if double else w * .33), y - .19, h * .47))
    if light_: B(e, 'dl', (w * .7, .04, .42), glass(True), (x, y - .165, h * .78), bev=.01)
    B(e, 'step', (w + .5, .6, .16), mat('stp', '#cdb891', .85, bump=(6, .2)), (x, y - .3, .08)); B(e, 'mat_', (w * .8, .42, .03), mat('mt', '#9b5a3c', .95), (x, y - .33, .17), bev=.005)
def gable(e, w, d, z, rise, wallm, roofm, over=.35, th=.12, y=0, along='x', trim=None):
    """A pitched roof on a w by d building whose walls stop at z. along='x': the ridge runs away from you, gable to the front."""
    q = empty('gb', parent=e, loc=(0, y, z), rot=(0, 0, 0 if along == 'x' else math.pi / 2)); a, b = (w, d) if along == 'x' else (d, w)
    slab('gab', [(-a / 2, 0), (a / 2, 0), (0, rise)], b, wallm, .01, parent=q).modifiers['b'].segments = 1; run = a / 2 + over; ln = math.hypot(run, rise * run / (a / 2)); an = math.degrees(math.atan2(rise, a / 2))
    for s in (-1, 1): B(q, 'slope', (ln, b + over * 1.6, th), roofm, (s * run / 2, 0, rise - rise * run / a + th * .55), (0, s * an, 0), bev=.03)
    B(q, 'ridge', (.18, b + over * 1.7, .14), trim or roofm, (0, 0, rise + th * .9), bev=.05); return q
def chimney(e, x, y, z, h=1.1): B(e, 'ch', (.5, .5, h), surf('chb', '#b5644a', '#a4563e', '#d9b79c', .28, .1, .01), (x, y, z + h / 2)); B(e, 'cc', (.62, .62, .12), mat('cc', '#d8c39d', .8), (x, y, z + h)); L8('pot', [(0, .13), (.3, .1), (.3, 0)], mat('cp', '#d98a5c', .7), parent=e, loc=(x, y, z + h + .05), seg=10)
def awning(e, w, z, a, b='#fffaf0', out=1.1, y=0, drop=.45, n=None):
    """Striped cloth with a scalloped edge."""
    n = n or max(5, int(w / .38) | 1); s = w / n; ang = math.atan2(drop, out); ln = math.hypot(out, drop)
    for i in range(n):
        m = mat('aw', a if i % 2 == 0 else b, .8); x = -w / 2 + s * (i + .5); B(e, 'aw', (s * 1.01, ln, .05), m, (x, y - out / 2, z - drop / 2), (math.degrees(ang), 0, 0), bev=.004)
        L8('sc', [(-.025, 0), (-.025, s / 2), (.025, s / 2), (.025, 0)], m, 'y', 12, parent=e, loc=(x, y - out, z - drop))
    for q in (-1, 1): wire('ar', [(q * w / 2 * .96, y - .05, z - drop - .25), (q * w / 2 * .96, y - out, z - drop)], .025, mat('ai', '#2a3a4c', .5), parent=e)
def board(e, txt, w, h, z, back, ink, y=0, size=.42, rot=(0, 0, 0), x=0, sp=1.0):
    q = empty('bd', parent=e, loc=(x, y, z), rot=tuple(D(a) for a in rot)); B(q, 'bo', (w + .14, .08, h + .14), mat('be', ink, .6), (0, .02, 0)); B(q, 'bk', (w, .1, h), planks('bdp', back, back, .3, 9, turn=False, line=back, dirt=.1), (0, 0, 0)); words(q, txt, size, mat('ink', ink, .5), (0, -.06, 0), sp=sp); return q
def lamp(e, x, y, lit=True):
    q = empty('lamp', parent=e, loc=(x, y, 0)); k = mat('iron', '#22344a', .45, .4); L8('base', [(0, .2), (.12, .2), (.2, .1), (.5, .07), (2.7, .05), (2.75, .16), (2.8, .16)], k, parent=q, seg=10); L8('lan', [(2.8, .13), (3.2, .19), (3.2, 0)], mat('lg', '#ffe6a0', .2, emit=1.6), parent=q, seg=6); L8('cap', [(3.2, .26), (3.4, .1), (3.5, .05), (3.56, 0)], k, parent=q, seg=6); SOLID.append((x, y, .28)); LAMPS.append((x, y, 3.0))
def barrel(e, x, y, z=0, k=1, solid=True):
    q = empty('brl', parent=e, loc=(x, y, z), scale=k); w = planks('bw', '#a06a3c', '#8d5a34', .16, 9, turn=False); L8('b', [(0, 0), (0, .3), (.45, .4), (.9, .3), (.9, .26), (.86, .25), (.86, 0)], w, parent=q, seg=14)
    for h in (.2, .7): L8('hp', [(h - .04, .36), (h - .04, .385), (h + .04, .385), (h + .04, .36)], mat('hp', '#4a5560', .45, .6), parent=q, seg=14)
    if solid: SOLID.append((x, y, .42 * k))
def crate(e, x, y, z=0, a=0, s=.7, fish=None, solid=True):
    q = empty('crt', parent=e, loc=(x, y, z), rot=(0, 0, D(a))); w = planks('cw', '#c99a62', '#b98a54', .17, 9, turn=False); h = .42 * s / .7
    for sx, sy, lx, ly in ((s, .05, 0, -s / 2), (s, .05, 0, s / 2), (.05, s, -s / 2, 0), (.05, s, s / 2, 0)): B(q, 'cs', (sx, sy, h), w, (lx, ly, h / 2), bev=.01)
    if fish:
        B(q, 'ice', (s * .92, s * .92, .1), mat('ice', '#dff4ff', .3, coat=.6), (0, 0, h - .12))
        for i in range(4): f = empty('fs', parent=q, loc=((i - 1.5) * s * .22, R.uniform(-.05, .05), h - .02), rot=(0, 0, D(82 + R.uniform(-14, 14)))); loft('f', [(.3, 0, 0, 0), (.22, 0, .05, .05), (0, 0, .07, .075), (-.2, 0, .03, .03), (-.3, 0, .015, .1)], mat('fi', fish[i % len(fish)], .25, coat=.8), 8, 8, parent=f)
    else: B(q, 'bt', (s * .9, s * .9, .06), w, (0, 0, h * .8), bev=.01)
    if solid: SOLID.append((x, y, s * .66))
def pot(e, x, y, z=0, a=0, k=.62, solid=True):
    """A lobster pot light enough to stack by the dozen."""
    q = empty('pt', parent=e, loc=(x, y, z + .46 * k), rot=(0, 0, D(a)), scale=k); w, r = mat('wd', '#b57a45', .65), mat('rp', '#2f8f86', .8); B(q, 'bs', (1.9, 1.1, .1), w, (0, 0, -.42), bev=.02)
    for x_ in (-.9, 0, .9): wire('hoop', [(x_, -.52, -.4), (x_, -.56, .05), (x_, -.3, .44), (x_, .3, .44), (x_, .56, .05), (x_, .52, -.4)], .055, w, parent=q)
    for i in range(5): t = math.pi * (i + .5) / 5; B(q, 'sl', (1.9, .06, .05), w, (0, .53 * math.cos(t), -.16 + .62 * math.sin(t)), bev=.01)
    for s in (-1, 1):
        for i in range(4): x_ = s * .45 + (i - 1.5) * .2; wire('nt', [(x_, -.52, -.38), (x_ + .1, -.52, .1), (x_, -.28, .4), (x_ + .1, .28, .4)], .018, r, parent=q)
    if solid: SOLID.append((x, y, .75 * k))
def tub(e, x, y, cols=('#ff6f7d', '#ffd23f', '#ffffff')):
    q = empty('tub', parent=e, loc=(x, y, 0)); L8('t', [(0, .3), (.42, .4), (.46, .4), (.42, .3), (.42, 0)], planks('tw', '#9a6438', '#87552e', .14, 9, turn=False), parent=q, seg=12); ball('lf', .38, mat('lf', '#4f9a52', .85, bump=(7, .6)), 12, parent=q, loc=(0, 0, .5), scale=(1, 1, .6))
    for i in range(9): a = i * 2.4; r = .1 + .03 * i; ball('fl', .085, mat('fl', cols[i % len(cols)], .6), 8, parent=q, loc=(r * math.cos(a), r * math.sin(a), .72 - r * .45))
    SOLID.append((x, y, .42))
def bench(e, x, y, a=0):
    q = empty('bn', parent=e, loc=(x, y, 0), rot=(0, 0, D(a))); w = planks('bnw', '#3f8fae', '#397f9c', .2, 9, turn=False)
    B(q, 'st', (1.7, .5, .08), w, (0, 0, .48)); B(q, 'bk', (1.7, .07, .5), w, (0, .26, .86), (-10, 0, 0))
    for s in (-1, 1): B(q, 'lg', (.1, .5, .48), mat('iron', '#22344a', .5), (s * .7, 0, .24))
    SOLID.append((x, y, .75))
def tree(e, x, y, z=0, k=1.0, col='#5aa85a'):
    q = empty('tr', parent=e, loc=(x, y, z), scale=k); L8('tk', [(0, .2), (1.2, .13), (1.8, .1)], mat('tk', '#80573a', .9), parent=q, seg=8); m = mat('lv', col, .9, bump=(3, .7), grad=[(-1, '#3f8449'), (1, col)])
    for dx, dy, dz, r in ((0, 0, 2.3, 1.05), (-.6, -.25, 1.9, .7), (.62, -.2, 1.95, .75), (.1, -.55, 1.8, .7), (.15, .2, 3.0, .7)): ball('lv', r, m, 10, parent=q, loc=(dx, dy, dz))
def bunting(e, a, b, sag=.7, n=11):
    P = [Vector(a).lerp(Vector(b), i / n) - Vector((0, 0, sag * 4 * (i / n) * (1 - i / n))) for i in range(n + 1)]; wire('bs', [tuple(p) for p in P], .015, mat('str', '#fff6dc', .8), parent=e); C = ('#ff5d5d', '#ffd23f', '#42b7f0', '#ffffff', '#59c678')
    for i in range(n): p, q = P[i], P[i + 1]; m = (p + q) / 2; d = (q - p) * .36; me = bpy.data.meshes.new('fl'); me.from_pydata([tuple(m - d), tuple(m + d), tuple(m + Vector((0, -.03, -.42)))], [], [(0, 2, 1)]); me.materials.append(mat('fg', C[i % 5], .7)); o = bpy.data.objects.new('fl', me); bpy.context.collection.objects.link(o); o.parent = e


# ------------------------------------------------ the six shops ------------------------------------------------
SOLID, WALLS, SHOPS, LAMPS = [], [], {}, []      # (LAMPS: where light falls in the evening) circles and turned boxes you can't walk through; where each shop's door and keeper are
def shop(id, x, y, a, w, d, keeper=(1.5, -.9), dx=0, reach=1.9):
    """Everything inside is in the shop's own space: the front wall is y=0, the door faces you."""
    e = empty(id, loc=(x, y, 0), rot=(0, 0, D(a))); c, s = math.cos(D(a)), math.sin(D(a)); at = lambda u, v: (round(x + u * c - v * s, 3), round(y + u * s + v * c, 3))
    WALLS.append((*at(0, d / 2), w / 2, d / 2, a)); SHOPS[id] = dict(door=at(dx, -1.15), face=a, reach=reach, **(dict(keeper=at(*keeper)) if keeper else {})); return e, at

def hats():
    e, at = shop('hats', -7.4, 8.6, 0, 4.6, 3.6, (2.0, -1.0), -1.0); w = plaster('pk', '#f7a9b9'); r = tiles('rf', '#2f97a0', '#27868f', '#1c6570'); z = 3.1
    B(e, 'w', (4.6, 3.6, z), w, (0, 1.8, z / 2)); gable(e, 4.6, 3.6, z, 2.1, w, r, y=1.8, trim=mat('rt', '#fff3dc', .6)); B(e, 'pl', (4.7, 3.7, .35), mat('pl', '#d97f92', .85), (0, 1.8, .17)); chimney(e, 1.5, 2.6, 3.6)
    door(e, -1.0, '#2f97a0'); awning(e, 4.4, 3.0, '#ff7f98', y=-.02); board(e, 'HATS', 2.1, .62, 3.45, '#fff3dc', '#c23c62', y=-.1, size=.56, sp=1.1)
    B(e, 'sw', (2.0, .16, 1.5), WHITE(), (1.0, -.02, 1.45)); B(e, 'si', (1.84, .06, 1.34), mat('in', '#5b3350', .8, emit=.25), (1.0, -.09, 1.45), bev=.005); B(e, 'sh', (2.1, .5, .08), WHITE(), (1.0, -.2, .74))
    for i, (f, k) in enumerate(((lambda q: woolly(q, '#ffffff', '#3fa7d8'), .3), (lambda q: K.boater(q), .32), (lambda q: souwester(q), .27))): lo(f, hat(e, (.42 + i * .58, -.24, .86), (0, 0, 0), k)); L8('std', [(0, .1), (.06, .1), (.08, .03), (.2, .03)], mat('sd', '#c98f5a', .6), parent=e, loc=(.42 + i * .58, -.24, .78), seg=8)
    window(e, 0, 4.42, .7, .62); g = hat(e, (0, .3, 5.3), (-8, 8, 0), 1.15); lo(lambda q: bowler(q, '#33395a', '#ff5d7a'), g); tub(e, -2.7, -.55); SOLID[-1] = (*at(-2.7, -.55), .42)
def office():
    e, at = shop('office', 0, 9.6, 0, 6.2, 4.0, (1.75, -1.05), 0); w = surf('br', '#fbf1dc', '#f4e6c8', '#dcc9a2', .6, .3, .012, rough=.85); r = tiles('rf', '#3c5f92', '#335382', '#24406a'); z = 3.5; tr = WHITE(); nv = mat('nv', '#22406e', .5)
    B(e, 'w', (6.2, 4.0, z), w, (0, 2.0, z / 2)); gable(e, 6.2, 4.0, z, 1.6, w, r, y=2.0, along='y'); B(e, 'co', (6.4, 4.2, .18), tr, (0, 2.0, z)); B(e, 'pl', (6.3, 4.1, .4), mat('pl', '#c9b48c', .85, bump=(5, .3)), (0, 2.0, .2))
    B(e, 'tw', (2.0, 2.0, 6.4), w, (0, .85, 3.2)); B(e, 'tc', (2.3, 2.3, .2), tr, (0, .85, 6.4)); B(e, 'tb', (1.9, 1.9, 1.5), w, (0, .85, 7.2)); B(e, 'td', (2.2, 2.2, .16), tr, (0, .85, 7.95)); L8('cu', [(8.0, 1.45), (8.5, 1.15), (9.0, .55), (9.3, .18), (9.8, .06), (9.9, 0)], r if False else mat('cu', '#3f9d8c', .5), parent=e, loc=(0, .85, 0), seg=8)
    L8('clk', [(-.06, 0), (-.06, .66), (.02, .72), (.06, .72)], mat('ck', '#fffdf5', .4), 'y', 28, parent=e, loc=(0, -.14, 7.2)); L8('ckr', [(0, .64), (-.06, .66), (-.06, .74), (0, .76)], mat('gd', '#ffc23a', .3, .8), 'y', 28, parent=e, loc=(0, -.18, 7.2))
    for a, l, t in ((-58, .42, .07), (40, .56, .05)): B(e, 'hd', (t, .04, l), nv, (math.sin(D(a)) * l / 2, -.24, 7.2 + math.cos(D(a)) * l / 2), (0, a, 0), bev=.005)
    door(e, 0, '#22406e', 1.7, 2.4, -.14, double=True); board(e, 'HARBOUR OFFICE', 4.4, .6, 3.08, '#22406e', '#ffe9b8', y=-.26, size=.46, sp=1.05)
    for x in (-2.2, 2.2): window(e, x, 1.65, 1.0, 1.35, box=('#ff5d5d', '#ffffff', '#4aa3ea'))
    window(e, 0, 4.75, .9, 1.1, y=-.14, lit=True); q = empty('an', parent=e, loc=(-4.2, -.9, 1.0), rot=(D(-14), 0, D(-14)), scale=.62); lo(lambda o: setattr(PR.anchor(parent=o), 'name', 'anch'), q); SOLID.append((*at(-4.2, -.9), .55))
    wire('fp', [(3.6, -.2, 0), (3.6, -.2, 5.4)], .05, WHITE(), parent=e); fin('uf', [(3.62, 5.3), (4.9, 5.12), (4.8, 4.62), (3.62, 4.5)], .03, mat('uf', '#ff5d5d', .6), parent=e, loc=(0, -.2, 0)); SOLID.append((*at(3.6, -.2), .2))
def pots():
    e, at = shop('pots', 7.5, 8.9, -3, 4.8, 3.6, (-2.0, -1.0), .35); w = planks('sh', '#2f7f8c', '#2a7280', .28, 9, line='#174a54', dirt=.3); r = planks('ru', '#d0664e', '#bd5842', .24, 9, line='#7d3528', dirt=.4, rough=.6, turn=False); z = 2.9
    B(e, 'w', (4.8, 3.6, z), w, (0, 1.8, z / 2)); gable(e, 4.8, 3.6, z, 1.5, w, r, y=1.8, th=.09); B(e, 'pl', (4.9, 3.7, .25), mat('pl', '#6d5a48', .9), (0, 1.8, .12))
    B(e, 'op', (2.3, .1, 2.3), mat('dk', '#1b2c38', .9), (.35, -.02, 1.15), bev=.01); fr = planks('fr', '#e8d3a4', '#dcc48e', .2, 9, dirt=.2)
    for s in (-1, 1): B(e, 'fj', (.16, .16, 2.4), fr, (.35 + s * 1.2, -.06, 1.2)); B(e, 'dd', (1.2, .09, 2.25), planks('dd', '#e8d3a4', '#dcc48e', .24, 9, dirt=.25), (.35 + s * 1.62, -.55, 1.15), (0, 0, s * -58))
    B(e, 'fl', (2.7, .18, .2), fr, (.35, -.06, 2.42)); board(e, "DAVE'S POTS", 3.6, .66, 3.3, '#e8d3a4', '#7d2f22', y=-.12, size=.5, rot=(0, -4, 0))
    for x, y, zz, a in ((-.2, -.05, 0, 8), (.95, .0, 0, -6), (.35, .02, .58, 3)): pot(e, x, y, zz, a, .6, False)
    for x, y, zz, a in ((2.75, -1.2, 0, 24), (3.35, -.35, 0, 70), (2.95, -.8, .58, 40), (-2.2, -.45, 1.16, -8), (-2.75, -.55, 0, -12), (-2.7, -.5, .58, 5)): pot(e, x, y, zz, a, .6, False)
    SOLID.extend([(*at(3.0, -.8), .95), (*at(-2.7, -.5), .7)]); window(e, 0, 3.75, .55, .5, bars=False, lit=True)
    for i, c in enumerate(('#ff7a3a', '#ffd23f', '#42b7f0')): ball('fb', .2, mat('fb', c, .35, coat=.7), 12, parent=e, loc=(-1.75 + i * .1, -.16, 2.1 - i * .42))
def sally():
    e, at = shop('sally', -13.6, 3.6, 38, 3.6, 1.9, (1.76, -1.89), 0, 2.2); WALLS[-1] = (*at(0, .35), 1.75, .62, 38); wd = planks('st', '#d99a5a', '#cb8b4c', .2, 9, turn=False)
    for x in (-1.7, 1.7):
        for y, h in ((-.2, 2.5), (1.5, 2.9)): B(e, 'po', (.11, .11, h), wd, (x, y, h / 2))
    B(e, 'ct', (3.5, .95, .1), wd, (0, .2, .95)); B(e, 'cf', (3.4, .06, .85), planks('cfp', '#3fb0c4', '#37a0b4', .22, 9, line='#1f6f80'), (0, -.2, .47)); awning(e, 3.9, 3.05, '#ffc531', out=2.1, drop=.55, y=1.75, n=9)
    board(e, "SALLY'S FISH", 2.9, .52, 2.72, '#fff6e0', '#1f6f8f', y=-.42, size=.42)
    for i, f in enumerate((['#ff8f5a', '#ffb07a'], ['#8fb6d8', '#b9d4ea'], ['#ffd25a', '#ffb52e'])): crate(e, -1.12 + i * 1.02, .2, 1.0, 0, .82, f, False)
    lo(lambda q: H.bucket(q), empty('bk', parent=e, loc=(1.95, -.75, .32), scale=.46)); SOLID.append((*at(1.95, -.75), .45)); crate(e, -2.35, -.35, 0, 14, .75, ['#8fb6d8', '#b9d4ea'], False); SOLID.append((*at(-2.35, -.35), .55))
def biscoe():
    e, at = shop('biscoe', 13.6, 4.6, -34, 4.2, 3.4, (-1.95, -.9), 0); w = planks('pw', '#6b4a86', '#614279', .3, 9, turn=False, line='#3c2752', dirt=.2); r = tiles('rf', '#3a3350', '#322b46', '#1e1930'); z = 3.4
    B(e, 'w', (4.2, 3.4, z), w, (0, 1.7, z / 2)); gable(e, 4.2, 3.4, z, 2.5, w, r, y=1.7, trim=mat('gt', '#ffc23a', .3, .7)); B(e, 'pl', (4.3, 3.5, .35), mat('pl', '#40304f', .9), (0, 1.7, .17)); chimney(e, -1.3, 2.4, 4.2)
    gum, th = mat('gum', '#ff7f93', .45, coat=.6), mat('th', '#ffffff', .3, coat=.6); L8('jaw', [(-.3, .0), (-.3, 1.42), (-.1, 1.5), (.06, 1.42), (.06, 0)], mat('jw', '#8fa9bd', .5, coat=.3), 'y', 26, parent=e, loc=(0, -.02, 1.35), scale=(1, 1, 1.02)); L8('mth', [(-.34, 0), (-.34, 1.18), (-.2, 1.2)], gum, 'y', 26, parent=e, loc=(0, -.02, 1.35)); L8('thr', [(-.36, 0), (-.36, 1.0)], mat('thr', '#2a1530', .8), 'y', 26, parent=e, loc=(0, -.02, 1.35))
    for i in range(12):
        a = 2 * math.pi * (i + .5) / 12
        if -.95 < math.sin(a) or True: PL.cone(e, (1.12 * math.cos(a), -.4, 1.35 + 1.12 * math.sin(a)), (-math.cos(a), 0, -math.sin(a)), .19, .42, th, 6)
    for s in (-1, 1): ball('ey', .24, th, 14, parent=e, loc=(s * .72, -.3, 2.95)); ball('pu', .13, mat('pu', '#1b1330', .2, coat=1), 10, parent=e, loc=(s * .68, -.5, 2.93)); window(e, s * 1.72, 1.7, .42, .9, lit=True, bars=False)
    B(e, 'dor', (1.0, .08, 1.9), planks('dor', '#3b2350', '#3b2350', .2, 9, line='#1d0f2c'), (0, -.42, .95)); B(e, 'dl', (.7, .03, .35), glass(True), (0, -.47, 1.5), bev=.01); ball('kn', .05, mat('kn', '#ffc23a', .2, 1), 8, parent=e, loc=(.36, -.5, .9)); B(e, 'step', (1.8, .75, .14), mat('stp', '#8f7ca6', .85), (0, -.75, .07)); board(e, 'BISCOE LOANS', 3.1, .56, 3.75, '#ffc23a', '#3b2350', y=-.16, size=.44); SOLID.append((*at(0, -.2), 1.0))
def yard():
    e, at = shop('yard', 14.3, -4.7, -52, 4.6, 3.0, (-1.9, -1.0), .3, 2.3); wd = planks('yw', '#c98d54', '#bd8049', .26, 9, dirt=.25); r = planks('yr', '#4f9ac0', '#458bb0', .24, 9, line='#2a6484', dirt=.3, turn=False); z = 2.75; dk = mat('dk', '#33241c', .95)
    B(e, 'bw', (4.6, .14, z), wd, (0, 2.95, z / 2))
    for s in (-1, 1): B(e, 'sw', (.14, 2.0, z), wd, (s * 2.25, 1.95, z / 2)); B(e, 'po', (.2, .2, z), wd, (s * 2.2, .1, z / 2))
    gable(e, 4.7, 3.1, z, 1.1, wd, r, y=1.5, th=.09); board(e, 'BOATYARD', 2.7, .56, 3.05, '#fff3dc', '#b0452e', y=-.12, size=.5)
    B(e, 'bnc', (3.6, .7, .1), wd, (0, 2.45, .95)); B(e, 'bl', (3.5, .6, .9), dk, (0, 2.5, .45))
    for i, c in enumerate(('#e8503f', '#2c7fd8', '#ffc928', '#2f9f68', '#f0669c')): L8('tin', [(0, .13), (.28, .13), (.28, .11), (.26, 0)], mat('tn', c, .4, coat=.4), parent=e, loc=(-1.3 + i * .5, 2.35, 1.0), seg=10)
    q = empty('bt', parent=e, loc=(.2, 1.0, 1.25), rot=(0, 0, D(180)), scale=.84); lo(lambda o: K.swapped(lambda x: H.boat(x, False), o, K.paint('yellow')), q)
    for x in (-.9, 1.1): B(e, 'tr', (.16, 1.5, .12), wd, (x, 1.0, .62)); B(e, 'tl', (.12, .12, .62), wd, (x, .45, .3), (12, 0, 0)); B(e, 'tl', (.12, .12, .62), wd, (x, 1.55, .3), (-12, 0, 0))
    barrel(e, 2.75, -.3, solid=False); SOLID.append((*at(2.75, -.3), .42))
def lo(fn, e):
    """Build something of the cast's with far fewer faces."""
    before = set(bpy.data.objects); fn(e); bpy.context.view_layer.update()
    for o in set(bpy.data.objects) - before:
        if o.type == 'CURVE': o.data.bevel_resolution = 1; o.data.resolution_u = 2; [setattr(s, 'resolution_u', 3) for s in o.data.splines]
        elif o.type == 'MESH':
            for m in o.modifiers:
                if m.type == 'BEVEL': m.segments = 1
            n = len(o.data.polygons)
            if n > 160: d = o.modifiers.new('dec', 'DECIMATE'); d.ratio = max(.04, 160 / n * (1.6 if n > 3000 else 1))


# ------------------------------------------------ the ground, the hill and the sea wall ------------------------------------------------
QUAY = [(-17, 11.5), (-17, -8), (-9.6, -8), (-9.0, -7.4), (-9.0, -.6), (-8.4, 0), (8.4, 0), (9.0, -.6), (9.0, -7.4), (9.6, -8), (17, -8), (17, 11.5)]
JETTY = (-1.3, 1.3, -8.6, 0)
WALK = [(-34.4, 11.5), (-34.4, -6.5), (-17.9, -6.5), (-17.9, -2.4), (-17, -2.2)] + QUAY[1:]      # the quay, the green and its beach
def hill(x, y):
    """Height of the land behind the quay."""
    t = max(0, y - 13.2); back = 7.5 * (1 - math.exp(-t * .085)); side = 1.4 * max(0, abs(x + 4) - 33.5) * .32 if x < 0 else 0
    dip = max(0, x - 13) * .42; return max(-2.5, min(back + side * (1 if y > -9 else 0), 11) - dip * (1 if x > 13 else 0) + .5 * noise.noise((x * .16, y * .16, 2)) * min(1, t / 4) + (0 if t else -.02))
def ground():
    e = empty('ground'); pave = mat('pv', '#ecdcb8', .85, cells=(.95, '#cfb98d'), bump=(4, .2)); stone = surf('sw', '#b9a684', '#a89472', '#7f6f55', .9, .42, .03, dirt=.4); cap = surf('cap', '#f4ead2', '#eadfc3', '#c2b08c', 1.1, 3, .02, dirt=.2)
    def deck(z0, z1, m, name, bev=0):
        bm = bmesh.new(); f = bm.faces.new([bm.verts.new((x, y, z0)) for x, y in QUAY]); ex = bmesh.ops.extrude_face_region(bm, geom=[f]); bmesh.ops.translate(bm, vec=(0, 0, z1 - z0), verts=[v for v in ex['geom'] if isinstance(v, bmesh.types.BMVert)]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); return finish(bm, name, m, False, parent=e)
    deck(-2.2, -.06, stone, 'wall'); deck(-.06, 0, pave, 'pave')
    for (x0, y0), (x1, y1) in list(zip(QUAY, QUAY[1:]))[1:-1]:       # a kerb of pale stone round the water
        a = math.degrees(math.atan2(y1 - y0, x1 - x0)); l = math.hypot(x1 - x0, y1 - y0); B(e, 'kerb', (l + .1, .42, .22), cap, ((x0 + x1) / 2 + math.sin(D(a)) * -.12, (y0 + y1) / 2 + math.cos(D(a)) * .12, .02), (0, 0, a), bev=.05)
    for x, y in QUAY[2:-2]: B(e, 'kc', (.62, .62, .26), cap, (x + (.06 if abs(x) > 9.3 else .1) * (1 if x > 0 else -1) * (1 if y > -7.9 else .0), y + .1, .02), (0, 0, 22), bev=.06)
    wood = planks('jw', '#c08a55', '#b27c48', .28, 2.6, turn=False, dirt=.25); post = mat('ps', '#7d5230', .8)
    x0, x1, y0, y1 = JETTY
    for i in range(int((y1 - y0) / .3)): B(e, 'jp', (x1 - x0 + R.uniform(-.06, .06), .27, .09), wood, (R.uniform(-.02, .02), y0 + .15 + i * .3, -.03 + R.uniform(-.008, .008)), (0, 0, R.uniform(-.6, .6)), bev=.02)
    for y in (-8.4, -5.8, -3.2):
        for x in (x0 - .05, x1 + .05): L8('post', [(-2.2, .15), (.75, .15), (.82, .1), (.82, 0)], post, parent=e, loc=(x, y, 0), seg=10); L8('ring', [(.5, .16), (.5, .18), (.62, .18), (.62, .16)], mat('rw', '#fff3dc', .7), parent=e, loc=(x, y, 0), seg=10)
    for x in (x0 - .05, x1 + .05):
        for a, b in ((-8.4, -5.8), (-5.8, -3.2)): wire('rope', [(x, a, .66), (x, (a + b) / 2, .36), (x, b, .66)], .035, mat('rp', '#f3e2b4', .8), parent=e)
    # grass and hill
    bm = bmesh.new(); X = [-58 + i * 2 for i in range(50)]; Y = [11.3 + j * (.8 + j * .13) for j in range(16)]; V = [[bm.verts.new((x, y, hill(x, y))) for x in X] for y in Y]
    for a, b in zip(V, V[1:]):
        for i in range(len(X) - 1): bm.faces.new((a[i], a[i + 1], b[i + 1], b[i]))
    g = mat('grass', '#7cc05e', .95, spots=(.35, '#8fcf6b', .55), bump=(2.5, .25)); finish(bm, 'hill', g, parent=e)
    for s in (-1, 1):          # the ends of the quay: a bank on the left, rocks and open sea on the right
        if s < 0:
            bm = bmesh.new(); V = [[bm.verts.new((-34.6 - i * 1.2, -9.5 + j * 1.05, (0 if i == 0 else .35 + 1.1 * (1 - math.exp(-i * .5)) * 2.2 + .3 * noise.noise((i * .4, j * .4, 7))) - (3.2 if j == 0 else 0))) for i in range(18)] for j in range(21)]
            for a, b in zip(V, V[1:]):
                for i in range(17): bm.faces.new((a[i], a[i + 1], b[i + 1], b[i]))
            bmesh.ops.recalc_face_normals(bm, faces=bm.faces); finish(bm, 'bank', g, parent=e)
        else:
            rk = mat('rk', '#a79a8a', .9, bump=(2, .6))
            for i in range(16): y = -8 + i * 1.35; ball('rk', R.uniform(.7, 1.5), rk, 9, parent=e, loc=(17.6 + R.uniform(0, 1.8), y, -.5 + R.uniform(-.3, .3)), rot=(R.random() * 3, R.random() * 3, 0), scale=(1, 1.1, .7))
    wl = surf('gw', '#d9c8a4', '#cbb88f', '#a08c68', .55, .22, .02, dirt=.35)         # a low wall behind the shops
    for x in range(-16, 16, 2): B(e, 'gw', (2.0, .35, .9), wl, (x + 1, 13.0, .4)); B(e, 'gc', (2.04, .5, .12), cap, (x + 1, 13.0, .9))
def cottages():
    e = empty('cots'); W = ('#f7efe0', '#f6b45f', '#e97862', '#8fc6dc', '#f3d27a', '#f0a5b4', '#cfe3b4', '#ffffff'); C = ('#3f7fa6', '#8a5140', '#4a5a6c', '#b8553f', '#5c6f86')
    for i, (x, y, k, a) in enumerate(((-13.5, 14.8, 1.5, 6), (-9.6, 17.6, 1.55, 3), (-4.4, 16.0, 1.45, 0), (3.6, 16.2, 1.4, -2), (8.4, 17.4, 1.5, -4), (-15.8, 20.5, 1.5, 8), (-6.6, 22.5, 1.5, 2), (-1.2, 21.0, 1.5, 0), (5.2, 23.0, 1.5, -3), (-11.6, 25.5, 1.5, 5), (12.2, 15.2, 1.35, -8), (-15.2, 25.5, 1.5, 6))):
        q = empty('c', parent=e, loc=(x, y, hill(x, y) - .25), rot=(0, 0, D(a)), scale=k); w = plaster('cw', W[i % 8]); w_, h = 1.9 + .3 * (i % 3), 1.75 + .25 * (i % 2); r = tiles('rf', C[i % 5], C[i % 5], '#2c3a4a')
        B(q, 'w', (w_, 1.8, h * 1.6), w, (0, .9, h * .8)); gable(q, w_, 1.8, h * 1.6, w_ * .5, w, r, .2, .08, .9, 'x' if i % 3 else 'y'); B(q, 'dr', (.45, .06, .95), mat('dr', ('#2f6f8f', '#e2574a', '#3f8f5a')[i % 3], .5), (-w_ * .22, -.02, .48))
        for u, z in ((w_ * .24, .95), (-w_ * .24, 2.05), (w_ * .24, 2.05)): B(q, 'wf', (.52, .06, .58), WHITE(), (u, -.01, z)); B(q, 'wg', (.4, .05, .46), glass(i % 4 == 1), (u, -.035, z), bev=.005); B(q, 'mv', (.04, .04, .46), WHITE(), (u, -.06, z), bev=.004)
        B(q, 'ch', (.28, .3, .7), mat('ch', '#b5644a', .8), (w_ * .3, 1.1, h * 1.6 + w_ * .4))
    for x, y, k in ((-11.6, 14.6, .85), (-6.9, 15.4, .8), (.6, 15.4, .75), (6.2, 15.6, .8), (10.6, 14.6, .7), (-16.2, 14.2, .9), (-13.2, 21, 1.1), (-9, 21, 1), (2.2, 20, 1), (9, 22, 1), (-3.8, 25, 1.2), (3, 27, 1.2), (12.5, 20, .9), (-8, 28, 1.3), (-16, 28, 1.3)): tree(e, x, y, (hill(x, y) if y > 11 else 2.0) - .2, k, R.choice(('#5aa85a', '#6cb85f', '#7ac267')))
    # the church up the hill
    q = empty('ch', parent=e, loc=(9.6, 27.5, hill(9.6, 27.5) - .3), scale=1.5); w = surf('cs', '#efe4cc', '#e4d7ba', '#c3b391', .5, .24, .015); r = tiles('rf', '#5c6f86', '#52647a', '#39485a'); B(q, 'n', (2.2, 3.4, 2.2), w, (1.2, 1.4, 1.1)); gable(q, 2.2, 3.4, 2.2, 1.3, w, r, .15, .08, 1.4).location.x = 1.2; B(q, 't', (1.3, 1.3, 4.0), w, (-.6, .4, 2.0)); L8('sp', [(4.0, .98), (4.05, .98), (6.6, .03), (6.6, 0)], r, parent=q, loc=(-.6, .4, 0), seg=4, rot=(0, 0, D(45)))
def lighthouse():
    q = empty('lh', loc=(25.5, 21, WATER), scale=1.75); rk = mat('rk', '#a2968a', .9, bump=(2, .6)); wh, rd = mat('lw', '#ffffff', .5), mat('lr', '#e2503f', .5); ball('rock', 1, rk, 16, parent=q, scale=(2.9, 2.0, 1.0)); ball('rock', 1, rk, 12, parent=q, loc=(2.0, -.6, -.1), scale=(1.4, 1.2, .7)); ball('rock', 1, rk, 12, parent=q, loc=(-2.4, -.4, -.1), scale=(1.2, 1.0, .5))
    for i in range(4): L8('tw', [(.7 + i * 1.05, .74 - i * .09), (.7 + (i + 1) * 1.05, .65 - i * .09)], rd if i % 2 else wh, parent=q, seg=20)
    L8('gal', [(4.9, .3), (4.9, .56), (5.0, .56), (5.0, .3)], mat('gk', '#2a3644', .5), parent=q, seg=20); L8('lan', [(5.0, .27), (5.5, .27)], mat('ln', '#fff0a8', .2, emit=2), parent=q, seg=12); L8('dome', [(5.5, .4), (5.8, .2), (5.95, 0)], rd, parent=q, seg=16); B(q, 'dr', (.36, .1, .7), mat('dr', '#2f6f8f', .5), (0, -.72, 1.1))
    e = empty('heads'); g = mat('hd', '#93cbb0', .95)
    for x, y, a, b, h in ((44, 70, 22, 8, 6.5), (6, 86, 30, 8, 8), (70, 60, 14, 8, 4)): ball('hd', 1, g, 24, parent=e, loc=(x, y, WATER - .5), scale=(a, b, h))
def props():
    e = empty('props')
    for x, y in ((-10.4, 5.6), (-3.6, 6.6), (4.4, 6.4), (10.6, 5.2), (-3.0, .9), (3.0, .9), (-15.4, -1.2), (15.6, .6), (-9.9, -6.6), (9.9, -6.8)): lamp(e, x, y)
    for x, y in ((-10.6, 7.6), (10.8, 7.4), (4.6, 8.4), (-15.9, 1.0)): barrel(e, x, y)
    barrel(e, -11.2, 8.3); barrel(e, -4.6, 8.3); crate(e, -10.8, 8.9, 0, 10); crate(e, 11.0, 8.4, 0, -20, .8); crate(e, 11.05, 8.45, .48, 8, .7, solid=False); crate(e, -9.8, -3.0, 0, 6, .75, ['#8fb6d8', '#ff8f5a']); crate(e, 9.9, -3.8, 0, 12, .8)
    for x, y, c in ((-2.35, 7.6, ('#ff6f7d', '#ffffff')), (2.35, 7.6, ('#ff6f7d', '#ffffff')), (10.0, 6.9, ('#ffd23f', '#ff8f3f')), (-15.9, 7.6, ('#b58cff', '#ffffff'))): tub(e, x, y, c)
    bench(e, -5.4, 1.3, 180 - 180); bench(e, 5.4, 1.3, 0); bench(e, -15.9, -2.9, 90 - 6)
    for x, y, z, a in ((-15.9, -6.6, 0, 20), (-16.0, -5.6, 0, 75), (-15.95, -6.2, .56, 48)): pot(e, x, y, z, a, .6, z == 0)
    bunting(e, (-3.6, 6.6, 3.45), (4.4, 6.4, 3.45)); bunting(e, (-10.4, 5.6, 3.45), (-3.6, 6.6, 3.45)); bunting(e, (4.4, 6.4, 3.45), (10.6, 5.2, 3.45))
    # nets drying on the west arm
    q = empty('net', parent=e, loc=(-13.4, -5.6, 0), rot=(0, 0, D(14))); wd = mat('nw', '#8d5a34', .8)
    for x in (-1.6, 1.6): B(q, 'np', (.12, .12, 2.0), wd, (x, 0, 1.0))
    wire('nb', [(-1.75, 0, 1.9), (0, 0, 1.84), (1.75, 0, 1.9)], .05, wd, parent=q)
    for i in range(13): x = -1.5 + i * .25; wire('nv', [(x, -.02, 1.86), (x + .06, -.1, 1.1), (x - .04, -.22, .3)], .016, mat('nn', '#2f8f86', .9), parent=q)
    for j in range(6): z = 1.65 - j * .26; wire('nh', [(-1.5, -.03 - j * .035, z), (0, -.06 - j * .035, z - .1), (1.5, -.03 - j * .035, z)], .016, mat('nn', '#2f8f86', .9), parent=q)
    for i, c in enumerate(('#ff7a3a', '#ffd23f', '#ff7a3a', '#ffffff')): ball('nf', .13, mat('nf', c, .4, coat=.6), 10, parent=q, loc=(-1.1 + i * .7, -.26, .32))
    WALLS.append((-13.4, -5.6, 1.75, .3, 14))
    sg = empty('post', parent=e, loc=(-1.95, 1.7, 0)); B(sg, 'p', (.13, .13, 2.75), wd, (0, 0, 1.37)); SOLID.append((-1.95, 1.7, .2))
    for z, t, c, a, f in ((2.5, 'HATS', '#ff9fb2', 0, -1), (2.17, 'POTS', '#6fc0cc', 0, 1), (1.84, 'BOATS', '#ffd16a', 0, 1), (1.51, 'FISH', '#a9dcf0', 0, -1), (1.18, 'PETS', '#a8dfa0', 0, -1)): q = empty('ar', parent=sg, loc=(f * .32, -.09, z)); slab('arr', [(-f * .5, -.14), (f * .42, -.14), (f * .62, 0), (f * .42, .14), (-f * .5, .14)], .06, mat('ar', c, .7), .01, parent=q); words(q, t, .2, mat('ai', '#2a3a4c', .6), (0, -.045, 0), th=.008)
def patterns():
    """The 'tx' map: every face laid flat in metres, for surf()."""
    bpy.context.view_layer.update()
    for o in bpy.data.objects:
        if o.type != 'MESH' or 'tx' in o.data.uv_layers: continue
        k = o.matrix_world.to_scale(); uv = o.data.uv_layers.new(name='tx').data; V = o.data.vertices; j = R.random() * 9
        for p in o.data.polygons:
            n = [abs(c) for c in p.normal]; a = n.index(max(n)); u, v = ((1, 2), (0, 2), (0, 1))[a]
            for i in p.loop_indices: c = V[o.data.loops[i].vertex_index].co; uv[i].uv = (c[u] * k[u] + j, c[v] * k[v])
def town():
    SOLID.clear(); WALLS.clear(); SHOPS.clear(); LAMPS.clear(); ground(); hats(); office(); pots(); sally(); biscoe(); yard(); cottages(); lighthouse(); props(); import green; green.green(); patterns()


# ------------------------------------------------ looking at it ------------------------------------------------
SUN = dict(loc=(9, -11, 14), energy=3.3, col=(1, .95, .85), angle=.09); FILL = ('#a9d4f2', 1.05)
CAM = dict(back=14.6, up=7.6, ahead=2.6, aim=1.55, fov=47)
def sunlight(): light('SUN', SUN['loc'], SUN['energy'], SUN['col'], SUN['angle']); world(fill=FILL[0], strength=FILL[1])
SPOTS = dict(jetty=(0, -5), centre=(0, 4.5), hats=(-7.6, 5.6), pots=(7.8, 5.6), sally=(-11.6, 1.6), biscoe=(11.6, 2.0), yard=(11.0, -4.6), pets=(-21.4, 5.2), pearl=(-27.4, 5.4), home=(-29.6, 2.2), beach=(-24.6, -3.4), gate=(-17.4, 3.2), post=(3.4, 5.6), statue=(-12.6, -3.0))
def look(folder, width, spp, spots, tall=True):
    reset(None, 11); town(); sunlight(); sea = mat('sea', '#2fa9c9', .12, coat=.5, bump=(1.2, .25)); B(empty('w'), 'sea', (300, 300, .1), sea, (0, 100, WATER - .05), bev=.001); e = empty('me', scale=.5); K.topped(e, 'captain')
    world([(.4, '#bfe6f5'), (1, '#5cb8ea')], FILL[0], FILL[1])
    for s in spots:
        x, y = SPOTS[s]; e.location = (x, y, .82); e.rotation_euler = (0, 0, D(20)); c = camera((x, y - CAM['back'], CAM['up']), (x, y + CAM['ahead'], CAM['aim'])); c.data.sensor_fit = 'VERTICAL'; c.data.angle_y = D(CAM['fov']); render(os.path.join(folder, f'look_{s}.png'), width, round(width * (2.164 if tall else .5625)), spp); print('OK', s, flush=True)


# ------------------------------------------------ painting the light on ------------------------------------------------
def solid_mesh(o, dg):
    """An object as the renderer sees it: modifiers applied, in world space."""
    ev = o.evaluated_get(dg); me = bpy.data.meshes.new_from_object(ev, preserve_all_data_layers=True, depsgraph=dg); me.transform(o.matrix_world)
    if o.matrix_world.determinant() < 0: me.flip_normals()
    return me
def eyes_():
    """Where the camera can be."""
    P = [(x, y) for x in (-30, -26.5, -23, -19.5, -17.5) for y in (-6, -2, 2, 5.5)] + [(x, y) for x in (-15.5, -12, -8, -4, 0, 4, 8, 12, 15.5) for y in (1, 4.5, 8)] + [(x, y) for x in (-15.5, -11, 11, 15.5) for y in (-7, -3)] + [(0, -7.5), (0, -3)]
    return [Vector((x, y - CAM['back'], CAM['up'])) for x, y in P]
def seen_faces(me):
    """The faces some camera has a clear line to."""
    from mathutils.bvhtree import BVHTree
    V = [v.co.copy() for v in me.vertices]; F = [tuple(p.vertices) for p in me.polygons]; tree = BVHTree.FromPolygons(V, F); E = eyes_(); keep = []; last = 0
    for i, f in enumerate(F):
        n = me.polygons[i].normal; c = me.polygons[i].center; pts = [c] + [c.lerp(V[j], .8) for j in f[:4]]; ok = False
        for q in [last] + list(range(len(E))):
            e = E[q]
            if (e - c).dot(n) <= 0: continue
            for t in pts:
                o = t + n * .004; d = e - o; L_ = d.length
                if tree.ray_cast(o, d / L_, L_)[0] is None: ok = True; break
            if ok: last = q; break
        keep.append(ok)
    return keep
def tone(c):
    """Khronos PBR Neutral, so the paint matches the game's other pictures."""
    import numpy as np
    x = c.min(-1, keepdims=True); off = np.where(x < .08, x - 6.25 * x * x, .04); c = c - off; pk = c.max(-1, keepdims=True); s, d = .8 - .04, 1 - (.8 - .04); np_ = 1 - d * d / (pk + d - s)
    out = np.where(pk < s, c, c * np_ / np.maximum(pk, 1e-6)); g = 1 - 1 / (.15 * (pk - np_) + 1); out = np.where(pk < s, out, out * (1 - g) + np_ * g); return np.clip(out, 0, 1)
FAR = ('cots', 'lh', 'heads')
def bake(folder, size=2048, spp=64):
    import numpy as np
    sc = reset(None, 11); town(); sunlight(); bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); top = lambda o: o if not o.parent else top(o.parent); bm = bmesh.new(); mats, near = [], []; lay = bm.faces.layers.int.new('k')
    for o in [o for o in bpy.data.objects if o.type in ('MESH', 'CURVE', 'FONT') and not o.hide_render]:
        me = solid_mesh(o, dg); base = len(mats); mats += [m for m in me.materials] or [None]; n0 = len(bm.faces); bm.from_mesh(me); bm.faces.ensure_lookup_table(); k = 3 if o.name.startswith(('hill', 'bank', 'hd')) else 4 if o.name.startswith('pave') else 0 if top(o).name.split('.')[0] in FAR else (2 if o.name.startswith('txt') else 1)
        for f in bm.faces[n0:]: f.material_index = min(f.material_index, max(0, len(me.materials) - 1)) + base; f[lay] = k
    for o in list(bpy.data.objects):
        if o.type in ('MESH', 'CURVE', 'FONT', 'EMPTY'): bpy.data.objects.remove(o)
    bmesh.ops.triangulate(bm, faces=bm.faces); me = bpy.data.meshes.new('all'); bm.to_mesh(me); bm.free(); print('faces', len(me.polygons), flush=True); keep = seen_faces(me)
    def part(name, want):
        b = bmesh.new(); b.from_mesh(me); b.faces.ensure_lookup_table(); bmesh.ops.delete(b, geom=[f for f, k in zip(b.faces, keep) if k != want], context='FACES'); q = bpy.data.meshes.new(name); b.to_mesh(q); b.free()
        for m in mats: q.materials.append(m)
        o = bpy.data.objects.new(name, q); bpy.context.collection.objects.link(o); return o
    seen, rest = part('seen', True), part('rest', False); print('seen', len(seen.data.polygons), flush=True)
    B(empty('w'), 'sea', (300, 300, .1), mat('sea', '#2fa9c9', .4), (0, 100, WATER - .05), bev=.001)
    # two pieces, so a phone only draws the end of the village it can see; each is laid out flat on a picture of its own
    sizes = dict(quay=size, green=round(size * .75)); parts = {}
    for name, west in (('quay', False), ('green', True)):
        b = bmesh.new(); b.from_mesh(seen.data); b.faces.ensure_lookup_table(); bmesh.ops.delete(b, geom=[f for f in b.faces if (f.calc_center_median().x < -17.02) != west], context='FACES'); q = bpy.data.meshes.new(name); b.to_mesh(q); b.free()
        for m in mats: q.materials.append(m)
        o = parts[name] = bpy.data.objects.new(name, q); bpy.context.collection.objects.link(o)
    bpy.data.objects.remove(seen)
    for name, o in parts.items():       # far things get less of the picture, lettering more
        [q.select_set(False) for q in bpy.data.objects]; o.data.uv_layers.new(name='bake'); o.data.uv_layers.active = o.data.uv_layers['bake']; bpy.context.view_layer.objects.active = o; o.select_set(True); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=D(62), island_margin=0, scale_to_bounds=False); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.average_islands_scale(); bpy.ops.object.mode_set(mode='OBJECT')
        uv = o.data.uv_layers['bake'].data; kind = o.data.attributes['k'].data
        for p in o.data.polygons:
            k = (.4, .95, 1.5, .2, 1.35)[kind[p.index].value]
            for i in p.loop_indices: uv[i].uv = uv[i].uv * k
        bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.pack_islands(rotate=True, margin_method='FRACTION', margin=.0011 if name == 'quay' else .0014); bpy.ops.object.mode_set(mode='OBJECT')
    slots = []
    for m in {m.name: m for m in mats if m}.values():
        t = m.node_tree.nodes.new('ShaderNodeTexImage'); m.node_tree.nodes.active = t; slots.append(t)
        for b in [n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED']: b.inputs['Metallic'].default_value = 0; b.inputs['Coat Weight'].default_value = 0; b.inputs['Specular IOR Level'].default_value = .2
    sc.render.engine = 'CYCLES'; c = sc.cycles; c.device = 'CPU'; c.max_bounces = 5; c.sample_clamp_indirect = 3; sc.render.bake.margin_type = 'EXTEND'; got = {}
    def go(name, kind, n, flt=None, k=1):
        z = sizes[name] // k; img = bpy.data.images.new('atlas', z, z, float_buffer=True, alpha=False); img.colorspace_settings.name = 'Non-Color'; c.samples = n; sc.render.bake.margin = 6 // k; o = parts[name]
        for t in slots: t.image = img
        [q.select_set(False) for q in bpy.data.objects]; o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.bake(type=kind, **({'pass_filter': flt} if flt else {})); a = np.empty(z * z * 4, np.float32); img.pixels.foreach_get(a); bpy.data.images.remove(img); print(name, kind, flush=True); return a.reshape(z, z, 4)[..., :3].astype(np.float16)
    for name in parts: got[name] = dict(light=go(name, 'DIFFUSE', spp, {'DIRECT', 'INDIRECT'}), colour=go(name, 'DIFFUSE', 8, {'COLOR'}), glow=go(name, 'EMIT', 8))
    # the evening: no sun, the lamps lit, and a light on behind every window
    for o in [o for o in bpy.data.objects if o.type == 'LIGHT']: bpy.data.objects.remove(o)
    world(fill='#000000', strength=0)
    for x, y, z in LAMPS: light('POINT', (x, y, z), 130, (1, .8, .5), .16)
    for s_ in SHOPS.values(): a = D(s_['face']); x, y = s_['door']; light('POINT', (x - math.sin(a) * .1, y + math.cos(a) * .1, 2.35), 34, (1, .8, .5), .2)
    for m in {m.name: m for m in mats if m}.values():
        for b in [n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED']: b.inputs['Emission Color'].default_value = (1, 1, 1, 1); b.inputs['Emission Strength'].default_value = 1 if m.name.split('.')[0] in ('glass', 'lg', 'lan', 'ln') and 'ln' != m.name.split('.')[0] else 0
    for name in parts: got[name].update(lamps=go(name, 'DIFFUSE', max(24, spp // 2), {'DIRECT', 'INDIRECT'}, 2), panes=go(name, 'EMIT', 8, None, 2))
    np.savez_compressed(os.path.join(folder, 'bake.npz'), **{f'{n}_{k}': a for n, g in got.items() for k, a in g.items()}); finish_bake(folder); out = []
    for name, o in parts.items():       # the models themselves: every corner is a place and a spot on the picture
        M = o.data; co = np.empty(len(M.vertices) * 3, np.float32); M.vertices.foreach_get('co', co); co = co.reshape(-1, 3); vi = np.empty(len(M.loops), np.int32); M.loops.foreach_get('vertex_index', vi); u = np.empty(len(M.loops) * 2, np.float32); M.uv_layers['bake'].data.foreach_get('uv', u); u = u.reshape(-1, 2)
        P = np.stack([co[vi, 0], co[vi, 2], -co[vi, 1]], 1); q = np.concatenate([np.round(P * 500), np.round(u * 8192)], 1).astype(np.int32); _, first, inv = np.unique(q, axis=0, return_index=True, return_inverse=True); U = u.copy(); U[:, 1] = 1 - U[:, 1]; out.append(dict(name=name, pos=P[first], uv=U[first], idx=inv.reshape(-1).astype(np.uint32))); print('OK', name, len(first), 'corners', len(inv) // 3, 'faces', flush=True)
    write(os.path.join(folder, 'town.bin'), facts(), out); print('OK bake', flush=True)
def facts():
    import green
    return dict(walls=WALLS, solid=SOLID, shops=SHOPS, sites=green.SITES, quay=WALK, jetty=JETTY, beach=[-17.4, green.BEACH, 1.35, 7.4, 1.25], cam=CAM, water=WATER)
def finish_bake(folder):
    """Light x colour, tidied and saved, and one grey picture of the evening: up to .6 is lamplight, above it a lit window."""
    import numpy as np, cv2
    z = np.load(os.path.join(folder, 'bake.npz')); f = lambda n, k: z[f'{n}_{k}'].astype(np.float32)
    for n in ('quay', 'green'):
        L_ = cv2.bilateralFilter(f(n, 'light'), 5, .12, 2.2); out = tone(L_ * f(n, 'colour') + f(n, 'glow')); s = np.where(out <= .0031308, out * 12.92, 1.055 * np.power(np.maximum(out, 1e-8), 1 / 2.4) - .055); cv2.imwrite(os.path.join(folder, n + '.png'), (s[::-1, :, ::-1] * 255 + .5).astype(np.uint8))
        l = cv2.bilateralFilter(f(n, 'lamps').mean(-1), 7, .2, 3); l = np.sqrt(np.clip(l / .5, 0, 1)) * .6; l = np.where(f(n, 'panes').mean(-1) > .5, 1, l); cv2.imwrite(os.path.join(folder, n + '_lamps.png'), (l[::-1] * 255 + .5).astype(np.uint8))
def write(path, head, parts):
    """A small file of our own: a line of JSON, then each part's numbers end to end."""
    import numpy as np
    blob = b''; head = dict(head, parts=[])
    for p in parts:
        r = dict(name=p['name'], **p.get('info', {})); r['n'] = len(p['pos']); r['m'] = len(p['idx'])
        for key in ('pos', 'nrm', 'uv', 'col', 'idx'):
            if key in p: a = np.ascontiguousarray(p[key]); r[key] = len(blob); blob += a.astype({'col': np.uint8, 'idx': np.uint32}.get(key, np.float32)).tobytes(); blob += b'\0' * (-len(blob) % 4)
        head['parts'].append(r)
    open(path, 'wb').write(json.dumps(head).encode() + b'\n' + blob)



# ------------------------------------------------ the people, the hats and the boats ------------------------------------------------
SHELLS = [(-1.6, 0), (0, 1), (1, 2)]              # a lobster's back runs through its palette: belly, shell, highlight; 3 is the dark
def colour_at(m, z, zc):
    """What a corner is painted: (palette slot or -1, linear colour). z is its height on the object, zc its face's."""
    f = json.loads(m['flat']) if m and 'flat' in m else dict(col='#cccccc', grad=None); g = f.get('grad'); n = m.name.split('.')[0] if m else ''
    if n[:3] == 'pal' and n[3:].isdigit(): return int(n[3:]), (1, 1, 1)          # paint the game fills in
    if n in ('pane', 'bulb'): return -3 if n == 'pane' else -2, lin(f['col'])[:3]          # windows and lamps: they shine in the evening
    if n == 'r' and f['col'] == '#ee3f3f': zs = [a for a, _ in SHELLS]; z = min(max(z, zs[0]), zs[-1]); i = 0 if z < 0 else 1; return i + (z - zs[i]) / (zs[i + 1] - zs[i]), (1, 1, 1)
    if n == 'd' and f['col'] == '#d92f38': return 3, (1, 1, 1)
    if n == 'hull' and g:                         # the boat: two darks below the white line, two lights above it
        if zc < -.415: return min(max((z + .8) / .38, 0), 1), (1, 1, 1)
        if zc > -.335: return 2 + min(max((z + .33) / .63, 0), 1), (1, 1, 1)
        return -1, lin('#fff6e6')[:3]
    if n == 'rf' and f['col'] == '#2f7fb8': return 4, (1, 1, 1)
    if n == 'fl' and f['col'] == '#ffc928': return 5, (1, 1, 1)
    if not g: return -1, lin(f['col'])[:3]
    z = z + (zc - z) * .02; k = [a for a, _ in g]; z = min(max(z, k[0]), k[-1]); i = max(0, min(len(g) - 2, sum(1 for a in k if a <= z) - 1)); t = (z - k[i]) / max(1e-6, k[i + 1] - k[i]); a, b = lin(g[i][1]), lin(g[i + 1][1]); return -1, tuple(a[j] + (b[j] - a[j]) * t for j in range(3))
def model(objs, size, budget=420, bev=2):
    """Join objects into one light mesh: place, normal, palette slot and colour at every corner. size: how big the whole thing is."""
    import numpy as np
    from mathutils.bvhtree import BVHTree
    dg = bpy.context.evaluated_depsgraph_get(); P, N, U, C = [], [], [], []
    for o in objs:
        if o.type == 'CURVE': o.data.resolution_u = 4; o.data.bevel_resolution = 1; [setattr(q, 'resolution_u', 4) for q in o.data.splines]
        for m in o.modifiers:
            if m.type == 'BEVEL': m.segments = bev
    bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get()
    for o in objs:
        me = bpy.data.meshes.new_from_object(o.evaluated_get(dg), depsgraph=dg); mw = o.matrix_world; soft = o.type == 'CURVE' or all(p.use_smooth for p in me.polygons)
        if not me.polygons: continue
        bm = bmesh.new(); bm.from_mesh(me); mt = me.materials[0] if me.materials else None; bm.normal_update(); tree = BVHTree.FromBMesh(bm); full = me.copy(); g = json.loads(mt['flat']).get('grad') if mt and 'flat' in mt else None
        for (a, _), (b, _) in zip(g or [], (g or [])[1:]):
            if b - a < .05: bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, 0, (a + b) / 2), plane_no=(0, 0, 1))
        bmesh.ops.triangulate(bm, faces=bm.faces); low = bpy.data.meshes.new('low'); bm.to_mesh(low); ext = max((mw @ Vector(c) - mw @ Vector(o.bound_box[0])).length for c in o.bound_box); want = 36 + budget * min(1, ext / size) ** 1.25; tmp = bpy.data.objects.new('t', low); bpy.context.collection.objects.link(tmp)
        if len(low.polygons) > want: d = tmp.modifiers.new('d', 'DECIMATE'); d.ratio = want / len(low.polygons)
        bpy.context.view_layer.update(); lw = bpy.data.meshes.new_from_object(tmp.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(tmp); nm = mw.to_3x3().inverted().transposed(); flip = mw.determinant() < 0; full.calc_loop_triangles()
        for p in lw.polygons:
            idx = list(p.vertices)[::-1 if flip else 1]
            for t in range(1, len(idx) - 1):
                for v in (idx[0], idx[t], idx[t + 1]):
                    c = lw.vertices[v].co; n = p.normal
                    if soft: h = tree.find_nearest(c); f = full.polygons[h[2]]; w = [(1 / (1e-5 + (full.vertices[q].co - c).length_squared), full.vertices[q].normal) for q in f.vertices]; n = sum((a * b for a, b in w), Vector()) / sum(a for a, _ in w)
                    n = (nm @ n).normalized(); q = mw @ c; s, col = colour_at(mt, c.z, p.center.z); P.append(q[:]); N.append(n[:]); U.append(s); C.append(col)
        bm.free()
    P, N, U, C = (np.array(a, np.float32) for a in (P, N, U, C)); return P, N, U, C
def shade(parts, floor=True):
    """How much of the sky each corner sees, with everything in place: soft creases, no lights needed."""
    import numpy as np
    from mathutils.bvhtree import BVHTree
    V = np.concatenate([p[0] for p in parts]); V = [Vector(v) for v in V]; tree = BVHTree.FromPolygons(V, [(i, i + 1, i + 2) for i in range(0, len(V), 3)]); D_ = [Vector((math.cos(a) * r, math.sin(a) * r, z)) for z in (-.6, -.15, .3, .65, .95) for r in [math.sqrt(1 - z * z)] for a in [i * math.pi / 4 + z for i in range(8)]]; out = []
    for P, N, U, C in parts:
        A = np.ones(len(P), np.float32); memo = {}
        for i in range(len(P)):
            key = tuple(np.round(np.concatenate([P[i] * 200, N[i] * 4])).astype(int))
            if key not in memo:
                n = Vector(N[i]); o = Vector(P[i]) + n * .03; hit = tot = 0
                for d in D_:
                    w = d.dot(n)
                    if w <= .05: continue
                    tot += w; hit += w * (0 if tree.ray_cast(o, d, .9)[0] is None else 1)
                memo[key] = 1 - .85 * hit / max(tot, 1e-6)
            A[i] = memo[key]
        out.append(A)
    return out
def pack(name, part, ao, scale, lift=0, info=None, move=None):
    import numpy as np
    P, N, U, C = part; P = P * scale; P[:, 2] += lift; G = lambda a: np.stack([a[:, 0], a[:, 2], -a[:, 1]], 1); s = np.where(C <= .0031308, C * 12.92, 1.055 * np.power(np.maximum(C, 1e-8), 1 / 2.4) - .055); col = np.concatenate([np.clip(s, 0, 1), ao[:, None]], 1); col = (col * 255 + .5).astype(np.uint8); uv = np.stack([U, np.zeros_like(U) if move is None else move], 1).astype(np.float32)
    q = np.concatenate([np.round(P * 1000), np.round(N * 24), np.round(uv * 64), col // 4], 1).astype(np.int32); _, first, inv = np.unique(q, axis=0, return_index=True, return_inverse=True); print(name, len(first), 'corners', len(P) // 3, 'faces', flush=True)
    return dict(name=name, pos=G(P)[first].astype(np.float32), nrm=G(N)[first].astype(np.float32), uv=uv[first], col=col[first], idx=inv.reshape(-1).astype(np.uint32), info=info or {})
def drawn(): return [o for o in bpy.data.objects if o.type in ('MESH', 'CURVE') and not o.hide_render and o not in PL.SHUT]
def under(o, names):
    while o:
        if o.name.split('.')[0] in names: return True
        o = o.parent
def fresh(): reset(None, 5); PL.OPEN.clear(); PL.SHUT.clear(); return empty('x')
def folk(out):
    """Everyone who moves: the lobster (a body, two arms that swing from the shoulder), the shopkeepers and the pets. Returns where its feet are."""
    import green, rig
    e = fresh(); PL.lobster(e); bpy.context.view_layer.update(); O = drawn(); arm = lambda o, s: (under(o, ('claw', 'arm')) and (o.matrix_world @ Vector(o.bound_box[0])).x * s > 0); L_, R_ = [o for o in O if arm(o, -1)], [o for o in O if arm(o, 1)]; B_ = [o for o in O if o not in L_ + R_]
    body, move, J, W = rig.rigged(B_, 2.6, 700); parts = [body] + [model(q, 2.6, 700) for q in (L_, R_)]; A = shade(parts); low = float(parts[0][0][:, 2].min()); K_ = .5
    for n, p, a in zip(('body', 'arm_l', 'arm_r'), parts, A): out.append(pack('lobster_' + n, p, a, K_, -low * K_, dict(pivot=[(-.3 if n == 'arm_l' else .3 if n == 'arm_r' else 0), (.1 - low) * K_, .075], **(dict(rig=rig.moves(J, W, K_, -low * K_)) if n == 'body' else {})), move if n == 'body' else None))
    for n, k, up in (('cass', .55, .0), ('sally', .5, 0), ('dave', .55, 0), ('burt', .6, .12), ('inspector', .56, 0), ('biscoe', .62, .12), ('rory', .5, .16), ('sam', .52, .08), ('delb', .52, 0)): green.alive(out, fresh, n, getattr(H, n), k, up, 2.8, 520, 2)
    green.folk(out, fresh, low, K_); return low
def cast(folder):
    out = []; low = folk(out); K_ = .5          # and every hat
    for w in K.SHELL: e = fresh(); K.topped(e, w); bpy.context.view_layer.update(); q = model([o for o in drawn() if under(o, ('hat', 'cr'))], 2.2, 420); out.append(pack('hat_' + w, q, shade([q])[0], K_, -low * K_))
    e = fresh(); H.boat(e, False); bpy.context.view_layer.update(); q = model(drawn(), 3.8, 900); out.append(pack('boat', q, shade([q])[0], 1.15))
    for t in K.TRIMS: e = fresh(); K.TRIMS[t](e); bpy.context.view_layer.update(); q = model(drawn(), 3.0, 420); out.append(pack('trim_' + t, q, shade([q])[0], 1.15))
    for n, f, k in (('bottle', K.i_bottle, .3), ('coin', K.i_coin, .3), ('gull', H.gull, .34), ('buoy', H.buoy, .8)): e = fresh(); f(e); bpy.context.view_layer.update(); q = model(drawn(), 2.4, 300); out.append(pack(n, q, shade([q])[0], k))
    import green
    for t, f in green.BOATS.items(): e = fresh(); hold = empty('h', parent=e); H.boat(hold, False); f(e); bpy.context.view_layer.update(); q = model([o for o in drawn() if not under(o, ('h',))], 3.0, 420); out.append(pack('trim_' + t, q, shade([q])[0], 1.15))
    green.more(out, fresh, low, K_)
    write(os.path.join(folder, 'cast.bin'), dict(shell={k: list(v) for k, v in K.SHELL.items()}, paint={k: [K.PAINT[k][2], K.PAINT[k][3], K.PAINT[k][0], K.PAINT[k][1], K.ROOF[k], K.FLAG[k]] for k in K.PAINT}), out); print('OK cast', sum(p['idx'].size for p in out) // 3, 'faces', flush=True)


if __name__ == '__main__':
    what, folder = sys.argv[1], sys.argv[2]; os.makedirs(folder, exist_ok=True); n = [int(a) for a in sys.argv[3:5] if a.isdigit()]; names = [a for a in sys.argv[3:] if not a.isdigit()]
    if what in ('look', 'wide'): look(folder, *(n + [360, 12][len(n):]), names or list(SPOTS), what == 'look')
    elif what == 'bake': bake(folder, *n)
    elif what == 'finish': finish_bake(folder)
    elif what == 'cast': cast(folder)
    elif what == 'folk': out = []; folk(out); write(os.path.join(folder, 'folk.bin'), {}, out)          # only those who move
