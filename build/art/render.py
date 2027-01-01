"""Render SpinDecks' sea art.
    python render.py <name> <out.png> [width] [samples]
Sprites (clear background): sub fish tang turtle jelly jelly2 shark whale manta dolphin angler chest
    ship sailboat wreck anchor squid snailfish isopod siphon lanternfish fry gull eyes cloud vents
Scenes: dive reef divetall reeftall connections angle ladder · reefstrip (clear background)
pack.py turns the results into assets/art/*.webp."""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import sealib as S
from sealib import *
import models as M
import props as P
from bpy_extras.object_utils import world_to_camera_view as w2c

name, out = sys.argv[1], sys.argv[2]
W = int(sys.argv[3]) if len(sys.argv) > 3 else 600
SPP = int(sys.argv[4]) if len(sys.argv) > 4 else 32


def tree(o): return [o] + [x for c in o.children for x in tree(c)]
def frame_ortho(root, cam, pad=1.04):
    """Fit an orthographic camera round a model; returns height / width."""
    bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); inv = cam.matrix_world.inverted(); P = []
    for o in tree(root):
        if o.type in ('MESH', 'CURVE'):
            ev = o.evaluated_get(dg); me = ev.to_mesh(); P += [inv @ ev.matrix_world @ v.co for v in me.vertices]; ev.to_mesh_clear()
    x0, x1, y0, y1 = min(p.x for p in P), max(p.x for p in P), min(p.y for p in P), max(p.y for p in P)
    cam.location = cam.matrix_world @ Vector(((x0 + x1) / 2, (y0 + y1) / 2, 0)); cam.data.type = 'ORTHO'; w, h = (x1 - x0) * pad, (y1 - y0) * pad; cam.data.ortho_scale = max(w, h); return h / w
def studio(key=3.0, rim=(.5, .85, 1), fill=(.3, .55, .8), strength=.75):
    light('SUN', (3, -4, 10), key, (1, .97, .9), .15); light('AREA', (-4, -7, 4), 230, (.8, .93, 1), 5); light('AREA', (5, 5, 5), 480, rim, 4); light('AREA', (0, -5, -4), 60, (.35, .8, .9), 5); world(fill=fill, strength=strength)


# ---------------- sprites ----------------
def sprite():
    reset(None)
    rot = lambda yaw, roll=0, pitch=0: (math.radians(roll), math.radians(pitch), math.radians(yaw)); marks = {}
    dark = name in ('angler', 'jelly', 'jelly2', 'siphon', 'eyes', 'vents')
    PROPS = dict(ship=(P.ship, (-24, 7)), sailboat=(P.sailboat, (-26, 6)), wreck=(P.wreck, (-14, 9)), anchor=(P.anchor, (24, 4, 9)), squid=(P.squid, (16, 10, 8)), snailfish=(P.snailfish, (22, 6)), isopod=(P.isopod, (30, 20)), siphon=(P.siphon, (0, 6)), lanternfish=(P.lanternfish, (16, 5)), fry=(P.fry, (12, 4)), gull=(P.gull, (38, 16, -6)), eyes=(P.eyes, (0, 0)), cloud=(P.cloud, (0, 4)), vents=(P.vents, (0, 10)))
    if name in PROPS: make, a = PROPS[name]; root = make(rot=rot(*a))
    elif name == 'sub': root, marks = M.submarine(); root.rotation_euler = rot(-13, 2, 0)
    elif name == 'fish': root = M.reef_fish(rot=rot(10, 4))
    elif name == 'tang': root = M.tang(rot=rot(10, 4))
    elif name == 'turtle': root = M.turtle(rot=rot(16, 14, 8))
    elif name == 'jelly': root = M.jelly(rot=rot(0, 12, 8))
    elif name == 'jelly2': root = M.jelly('#c79bff', '#ff8ad8', rot=rot(20, 12, -6))
    elif name == 'shark': root = M.shark(rot=rot(20, 6))
    elif name == 'whale': root = M.whale(rot=rot(20, 6))
    elif name == 'manta': root = M.manta(rot=rot(56, 26, 6))
    elif name == 'dolphin': root = M.dolphin(rot=rot(18, 6, -12))
    elif name == 'angler': root = M.angler(rot=rot(24, 4))
    elif name == 'chest': root = M.chest(rot=rot(24, 18))
    cam = camera((0, -14, .9), (0, 0, 0)); studio(1.5, (.45, .6, 1), (.16, .2, .45), .55) if dark else studio(3.2, (.9, .95, 1), (.8, .9, 1), .8) if name in ('ship', 'sailboat', 'gull', 'cloud') else studio()
    k = frame_ortho(root, cam); h = max(2, round(W * k)); render(out, W, h, SPP, True)
    print('SIZE', W, h, *[f'{n}={round(q.x * W, 1)},{round((1 - q.y) * h, 1)}' for n, p in marks.items() for q in [w2c(bpy.context.scene, cam, root.matrix_world @ Vector(p))]])


# ---------------- the seabed ----------------
def bed(sand='#d8bf86', caustic=1.7, base=-2.35):
    def hgt(x, y): return base + .55 * noise.noise((x * .16, y * .2, 1)) + .16 * noise.noise((x * .6, y * .7, 3)) + .05 * math.sin(y * 5 + 2.2 * noise.noise((x * .5, y * .5, 9))) + max(0, y - 7) * .05
    bm = bmesh.new(); bmesh.ops.create_grid(bm, x_segments=220, y_segments=160, size=1)
    for v in bm.verts: v.co.x *= 26; v.co.y = v.co.y * 20 + 13; v.co.z = hgt(v.co.x, v.co.y)
    ob = finish(bm, 'sand', mat('sand', sand, .9, bump=(60, .12), caustic=caustic)); ob.data.transform(Matrix()); return hgt
def rock(hgt, x, y, s, m, sq=.7):
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=4, radius=1); o = S.R.random() * 99
    for v in bm.verts: n = v.co.normalized(); v.co = n * (1 + .34 * noise.noise(n * 1.3 + Vector((o, 0, 0))) + .12 * noise.noise(n * 4 + Vector((o, 0, 0))))
    return finish(bm, 'rock', m, loc=(x, y, hgt(x, y) + s * .2), scale=(s, s * .9, s * sq), rot=(0, 0, S.R.random() * 6))
def branch(hgt, x, y, s, m, d=4):
    R = S.R
    def go(p, dv, l, r, k):
        q = p + dv * l; mid = (p + q) / 2 + Vector((R.uniform(-.1, .1), R.uniform(-.1, .1), 0)) * l; tube('br', [p, mid, q], r, m, [1.1, 1, .82])
        if k == 0: ball('tip', r * .95, m, 12, loc=q); return
        for _ in range(R.choice([2, 2, 3])): go(q, (dv + Vector((R.uniform(-.75, .75), R.uniform(-.5, .5), R.uniform(.1, .5)))).normalized(), l * R.uniform(.66, .86), r * .76, k - 1)
    go(Vector((x, y, hgt(x, y) - .1)), Vector((0, 0, 1)), .62 * s, .13 * s, d)
def sponge(hgt, x, y, m, n=5, s=1):
    R = S.R
    for i in range(n):
        h, r = R.uniform(.55, 1.35) * s, R.uniform(.13, .2) * s; a, b = x + R.uniform(-.45, .45) * s, y + R.uniform(-.3, .3) * s
        lathe('sp', [(0, r * .75), (h * .5, r * .95), (h * .93, r * 1.18), (h, r * 1.1), (h * .98, r * .8), (h * .6, r * .6), (h * .55, 0)], m, 'z', seg=28, loc=(a, b, hgt(a, b) - .05), rot=(R.uniform(-.16, .16), R.uniform(-.2, .2), 0))
def brain(hgt, x, y, s, m): bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=6, radius=1); [setattr(v, 'co', v.co * (1 + .045 * math.sin(16 * noise.noise(v.co * 1.5 + Vector((x, 0, 0)))))) for v in bm.verts]; finish(bm, 'brain', m, loc=(x, y, hgt(x, y) + s * .15), scale=(s, s, s * .78))
def seafan(hgt, x, y, s, m):
    """A flat, lacy fan of fine branches."""
    R = S.R; z0 = hgt(x, y)
    def go(p, a, l, r, k):
        q = (p[0] + math.sin(a) * l, p[1] + R.uniform(-.03, .03), p[2] + math.cos(a) * l); tube('fan', [p, q], r, m, [1, .8])
        if k: [go(q, a + da + R.uniform(-.08, .08), l * .84, r * .78, k - 1) for da in (-.36, .36)]
    tube('stalk', [(x, y, z0 - .1), (x, y, z0 + .2 * s)], .07 * s, m)
    for a in (-.75, -.25, .25, .75): go((x, y, z0 + .15 * s), a, .42 * s, .05 * s, 4)
def anemone(hgt, x, y, s, m, tip):
    z = hgt(x, y); lathe('foot', [(-.1, .3 * s), (.2 * s, .26 * s), (.36 * s, .34 * s), (.38 * s, 0)], tip, 'z', loc=(x, y, z))
    for i in range(46):
        a, r = S.R.random() * 6.283, S.R.random() ** .5 * .32 * s; dx, dy = math.cos(a), math.sin(a); l = S.R.uniform(.45, .7) * s; sp = .4 + r / s
        tube('ten', [(x + dx * r, y + dy * r, z + .3 * s), (x + dx * (r + l * sp * .4), y + dy * (r + l * sp * .4), z + .3 * s + l * .6), (x + dx * (r + l * sp), y + dy * (r + l * sp), z + .3 * s + l)], .045 * s, m, [1, 1, .9]); ball('tt', .055 * s, tip, 10, loc=(x + dx * (r + l * sp), y + dy * (r + l * sp), z + .3 * s + l))
def star(hgt, x, y, s, m): fin('star', [((1 if i % 2 == 0 else .44) * s * math.sin(i * math.pi / 5), (1 if i % 2 == 0 else .44) * s * math.cos(i * math.pi / 5)) for i in range(10)], .14 * s, m, .06 * s, loc=(x, y, hgt(x, y) + .06), rot=(math.radians(-78), 0, S.R.random()))
def kelp(hgt, x, y, h, m):
    R = S.R; z0 = hgt(x, y); ph = R.random() * 6; pts = [(x + .3 * math.sin(ph + i * .75) * i / 9, y, z0 + h * i / 9) for i in range(10)]; tube('stem', pts, .045, m, [1.2 - .07 * i for i in range(10)])
    for i in range(2, 10):
        for sgn in (-1, 1):
            l = R.uniform(.5, .8) * (1.15 - .05 * i); bm = bmesh.new(); vs = []
            for j in range(9):
                t = j / 8; w = .115 * math.sin(math.pi * min(1, t * .94 + .06)) ** .7; c = Vector((sgn * l * t, .06 * math.sin(t * 7 + i), l * (.55 * t + .12 * math.sin(t * 5 + ph)))); vs.append((bm.verts.new(c + Vector((0, .02, w))), bm.verts.new(c - Vector((0, .02, w)))))
            for a, b in zip(vs, vs[1:]): bm.faces.new((a[0], a[1], b[1], b[0]))
            finish(bm, 'leaf', m, loc=pts[i]).modifiers.new('s', 'SOLIDIFY').thickness = .02
def coral_mats(c=.7):
    f = lambda n, h: mat(n, h, .5, sss=.15, caustic=c)
    return dict(pink=f('pink', '#ff4f7e'), org=f('org', '#ff8434'), vio=f('vio', '#a35bff'), teal=f('teal', '#27d3bd'), yel=f('yel', '#ffcf3a'), kelp=f('kelp', '#2f8f3f'), kelp2=f('kelp2', '#79a832'), rock=mat('rock', '#4a5a78', .85, bump=(9, .5), caustic=c), rock2=mat('rock2', '#5d4f7a', .85, bump=(9, .5), caustic=c))
def sealight(key=3.3): light('SUN', (3, -4, 10), key, (1, .96, .86), .12); light('AREA', (-4, -7, 5), 260, (.75, .92, 1), 5); light('AREA', (5, 5, 5), 500, (.5, .85, 1), 4)
def rays(a=1, col=(.45, .85, 1), top=7.5, spots=((-6.5, 1.3, 6, .34), (-3.6, .8, 3.5, .26), (-.8, 1.7, 7, .36), (2.3, .9, 4, .28), (4.6, 1.5, 6.5, .34), (7.4, .9, 3, .22))):
    for x, w, y, k in spots: sheet('ray', [(x - 3.4 - w, y, -3), (x - 3.4 + w * 1.6, y, -3), (x + w * .6 + (top - 7.5) * .32, y, top), (x - w * .3 + (top - 7.5) * .32, y, top)], col, k * a, 1.25)
def shoal_of(make, n, at, spread, size, face=1):
    for i in range(n): make(loc=tuple(c + S.R.uniform(-s, s) for c, s in zip(at, spread)), scale=S.R.uniform(*size), rot=(0, S.R.uniform(-.15, .15), (0 if face > 0 else math.pi) + S.R.uniform(-.2, .2)))


def dive(tall=False):
    reset((0.02, 0.17, 0.42)); hgt = bed(); c = coral_mats()
    for x, y, s in [(-6.6, 2.2, 1.35), (-5.2, 4.6, 1.1), (6.7, 3, 1.5), (5.2, 5.8, 1.2), (-9, 7, 2.6), (9.5, 8, 3), (1.6, 11, 1.8), (-2.8, 12, 2.2)]: rock(hgt, x, y, s, S.R.choice([c['rock'], c['rock2']]))
    branch(hgt, -4.6, .9, 1.05, c['pink']); branch(hgt, 4.9, 1.2, 1.1, c['org']); branch(hgt, -6.1, .3, .8, c['vio'], 3); branch(hgt, 6.4, .5, .85, c['pink'], 3); branch(hgt, 2.9, 4.6, .9, c['vio'], 3)
    sponge(hgt, 3.6, .3, c['teal'], 6); sponge(hgt, -3.3, 1.9, c['org']); sponge(hgt, -7.2, 1.2, c['teal'], 4)
    for x, y, h, m in [(-7.7, .6, 6.6, 'kelp'), (-6.9, 2.4, 5.4, 'kelp2'), (-8.7, 2, 7.2, 'kelp'), (7.7, .8, 6.2, 'kelp'), (8.5, 2.2, 7, 'kelp2'), (6.95, 3.2, 4.8, 'kelp')]: kelp(hgt, x, y, h, c[m])
    shoal_of(M.reef_fish, 9, (-5.4, 3.6, 2.7), (1.3, 1, .7), (.22, .3)); shoal_of(lambda **k: M.tang(**k), 7, (5.6, 5, 2.9), (1.2, 1, .55), (.22, .3), -1)
    for x, y, z, f in [(3.9, -.3, -.75, 1), (4.7, .2, -.35, 1), (-4, -.4, -1, -1)]: M.reef_fish('#ffe04a', '#f2b41e', '#fff6c8', loc=(x, y, z), scale=.24, rot=(0, 0, 0 if f > 0 else math.pi))
    sealight(); rays(top=19 if tall else 7.5); world([(.15, FOG_LIN), (.62, '#2191dd'), (1, '#7fe0ff')])
    if tall: camera((0, -13.5, 1.2), (0, 0, 3.3), 30); return
    camera((0, -13.5, 1.1), (0, 0, .78), 42, focus=12.6)
FOG_LIN = (0.02, 0.17, 0.42)


def reef(tall=False):
    """Shoal's home: shallow, sunny water over a crowded coral garden, open in the middle."""
    S.FOG = None; reset((0.05, 0.42, 0.5), 11); hgt = bed('#ecd6a0', 2.1); c = coral_mats(1.0)
    for x, y, s in [(-6.4, 2.6, 1.5), (-4.2, 4.6, 1.2), (6.3, 2.9, 1.6), (4.3, 5, 1.2), (-9, 6.5, 2.7), (9.3, 7, 3), (.6, 9, 1.5), (-1.9, 11, 1.9)]: rock(hgt, x, y, s, S.R.choice([c['rock'], c['rock2']]))
    branch(hgt, -5.1, .8, 1.2, c['pink']); branch(hgt, 5.4, .9, 1.25, c['org']); branch(hgt, -2.5, 2.4, .85, c['yel'], 3); branch(hgt, 6.9, .3, .9, c['vio'], 3); branch(hgt, 2.7, 3.4, .9, c['pink'], 3); branch(hgt, -7.4, .6, 1, c['org'], 4)
    seafan(hgt, -6.2, 1.5, 1.35, c['vio']); seafan(hgt, 6.4, 1.9, 1.45, c['pink']); seafan(hgt, 1.2, 5.4, 1.1, c['vio'])
    sponge(hgt, 3.9, .6, c['teal'], 7); sponge(hgt, -3.7, 1.1, c['yel'], 6); sponge(hgt, 7.6, 1.6, c['teal'], 5, 1.2)
    brain(hgt, -2.1, .5, .55, c['org']); brain(hgt, 2.2, .9, .62, c['yel']); brain(hgt, -4.1, 3, .8, c['teal']); anemone(hgt, -.2, .9, .8, c['pink'], c['yel']); anemone(hgt, 5.0, -.3, .75, c['teal'], c['vio'])
    star(hgt, 1.0, -.6, .3, c['org']); star(hgt, -1.3, -.8, .26, c['pink'])
    for x, y, h, m in [(-8.3, 1.2, 4.6, 'kelp2'), (8.6, 1.4, 5, 'kelp2'), (-9.2, 2.6, 5.6, 'kelp'), (9.4, 3, 5.6, 'kelp')]: kelp(hgt, x, y, h, c[m])
    shoal_of(lambda **k: M.tang(**k), 6, (5.6, 4, 2.4), (1.2, 1, .7), (.24, .32)); shoal_of(lambda **k: M.tang('#ffd84a', '#ff9d2e', **k), 5, (-5.8, 3.4, 1.7), (1.0, 1, .6), (.22, .3), -1)
    sealight(3.9); rays(.8, (.7, 1, .9), 19 if tall else 7.5); world([(.15, (.05, .42, .5)), (.6, '#1fb4d0'), (1, '#93ecea')], (.2, .62, .72), 1.05)
    if tall: camera((0, -13.5, 1.2), (0, 0, 3.3), 30); return
    camera((0, -13.5, 1.0), (0, 0, .7), 42, focus=13.2)


def reefstrip():
    """Coral along the bottom of a picture, clear above: Shoal's reef in play."""
    reset(None, 5); hgt = lambda x, y: -1.0 + .12 * noise.noise((x * .5, y * .6, 2)); c = coral_mats(.9)
    bm = bmesh.new(); bmesh.ops.create_grid(bm, x_segments=300, y_segments=40, size=1)
    for v in bm.verts: v.co.x *= 14; v.co.y = v.co.y * 1.7 + .6; v.co.z = hgt(v.co.x, v.co.y) - max(0, v.co.y - 1.6) ** 2 * .9 - (3 if v.co.y < -1.05 else 0)
    finish(bm, 'sand', mat('sand', '#ecd6a0', .9, bump=(60, .12), caustic=1.4)); cor = [branch, seafan]
    for i, x in enumerate([-10.4, -7.8, -5.4, -2.9, -.6, 2.0, 4.4, 6.9, 9.5]): rock(hgt, x + S.R.uniform(-.4, .4), 1.5, S.R.uniform(.7, 1.05), c['rock' if i % 2 else 'rock2'], .8)
    P = ['pink', 'org', 'vio', 'yel', 'teal']
    for i in range(9): x = -9.6 + i * 2.4; branch(hgt, x + S.R.uniform(-.3, .3), .5, S.R.uniform(.62, .85), c[P[(i * 2) % 5]], 3)
    for i, x in enumerate([-8.6, -3.7, 1.0, 5.7, 8.9]): seafan(hgt, x, .9, S.R.uniform(.75, 1.0), c[P[(i * 2 + 2) % 4]])
    for i, x in enumerate([-6.7, -1.8, 3.3, 7.8, 10.6]): sponge(hgt, x, .1, c[P[(i + 4) % 5]], 5, .72)
    for i, x in enumerate([-9.0, -4.7, -.2, 2.6, 6.4]): brain(hgt, x, -.35, S.R.uniform(.3, .42), c[P[(i + 3) % 5]])
    for x, a, b in [(-2.6, 'pink', 'yel'), (4.9, 'teal', 'vio')]: anemone(hgt, x, -.3, .55, c[a], c[b])
    for x in (-5.9, .7, 8.4): star(hgt, x, -.75, .2, c['org'])
    studio(3.4, fill=(.25, .6, .7)); cam = camera((0, -14, 1.2), (0, 0, .32), ortho=20)
    render(out, W, round(W * .185), SPP, True)


def cliff():
    """One repeat of the canyon wall, lit from the open water."""
    H = 9.0; reset(None); P.cliff(H); light('SUN', (5, -3, 6), 1.5, (.72, .86, 1), .15); light('SUN', (8, 1.5, 1), 2.2, (.35, .65, 1), .3); world(fill=(.1, .14, .34), strength=.45)
    camera((.62, -14, 0), (.62, 0, 0), ortho=H); render(out, W, round(W * H / 1.9), SPP, True)


if name == 'reefstrip': reefstrip()
elif name == 'cliff': cliff()
elif name in ('connections', 'angle', 'ladder', 'axiom', 'mathsgrid', 'emojialgebra', 'pips', 'chess', 'locker'): import lobbies; getattr(lobbies, name)(); render(out, W, round(W * 600 / 1320), SPP)
elif name.startswith(('dive', 'reef')):
    tall = name.endswith('tall'); (dive if name.startswith('dive') else reef)(tall); render(out, W, round(W * 1.25) if tall else round(W * 600 / 1320), SPP)
else: sprite()
print('OK', name)
