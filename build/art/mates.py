"""Lobster Pots' pals: the 24 creatures you hatch on SpinDecks, ready to skipper a boat and walk round the village.
    python mates.py look <out folder> [size] [samples] [pal…]     each one dressed up, to check that things fit
    python mates.py pics <out folder> [samples] [pal…]            <pal>_<layer>.png + <pal>.json: dry, wet, and every hat and thing to wear as a layer of its own
    python mates.py wet|cape|… <out folder> [samples] [pal…]      only that layer again, to fit pics already made
    python mates.py cast <out folder> [pal…]                      mate_<pal>.bin: its model for the village
    python mates.py mask <out folder>                             aboard.png: where a crew can be seen past the side of the boat
tools/mates.py in fin6490/lobster-pots turns these into mates/*. The hats and clothes were made for the lobster's head,
so each pal says where its own head is, and they're moved and scaled to fit."""
import sys, os, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import sealib as S
import pals as PL
import harbour as H
import skippers as K
import green
from sealib import *
from harbour import D, studio
from pals import Ell, peg

LOB = Vector((0, 0, .35)); LR = .84         # the lobster's own head
# where each one's head is (its middle, and how wide), for clothes; then its hat: where it sits, its size, and its tilt
MATES = dict(
    krill=((0, -.35, .25), .82, None), crab=((0, 0, 0), .98, (0, -.02, 1.36, .82, -4)), puffer=((0, 0, 0), 1.0, None), starfish=((0, .1, .02), .72, (0, 0, 1.13, .8, -4)),
    turtle=((0, -1.0, .32), .64, None), octopus=((0, 0, .42), .98, None), seahorse=((0, -.05, 1.05), .62, (0, 0, 1.52, .84, -4)), clownfish=((0, 0, 0), .95, None),
    dolphin=((0, 0, 0), .97, None), shark=((0, 0, 0), 1.02, None), jellyfish=((0, 0, .12), 1.05, None), lobster=((0, 0, .35), .84, None),
    whale=((0, 0, 0), 1.1, None), seal=((0, -.35, .5), .8, None), penguin=((0, -.13, .42), .84, None), manta=((0, -.06, .02), .95, None),
    narwhal=((0, 0, 0), 1.05, None), anglerfish=((0, 0, 0), .99, None), orca=((0, 0, 0), 1.04, None), seadragon=((0, -.05, 1.05), .62, (0, 0, 1.52, .84, -4)),
    kraken=((0, 0, .1), .86, (0, .0, 1.8, .6, -4)), oyster=((0, 0, -.28), 1.15, (0, -.12, 1.52, .86, -4)), serpent=((0, -.35, 1.1), .68, None), megalodon=((0, 0, 0), 1.02, None))
NECK = dict(manta=((0, -.06, .16), .98), crab=((0, 0, .2), 1.0), starfish=((0, -.16, .12), .8), octopus=((0, -.16, .62), 1.12), kraken=((0, -.16, .3), 1.02), penguin=((0, -.1, .62), 1.04), oyster=((0, 0, -.2), 1.2))          # where the lobster's fit would be hidden
BACK = {n: MATES[n][:2] for n in ('krill', 'crab', 'puffer', 'octopus', 'clownfish', 'dolphin', 'shark', 'whale', 'narwhal', 'anglerfish', 'orca', 'megalodon', 'manta')}          # those with no neck to hang a cape from: it goes down their backs
BACK.update(turtle=((0, .3, -.16), 1.2), starfish=((0, .0, .12), .84), kraken=((0, .02, .42), .98), oyster=((0, .32, .3), 1.32))
OFF = dict(starfish=['spk'], kraken=['spk'], megalodon=['spk'], seal=['bb'], whale=['cr'], penguin=[], serpent=[])          # what comes off, so a hat can go on
HATS = list(K.SHELL); WEAR = list(green.WEAR); FACE = ('shades', 'tash', 'mask')
EYES = []


def named(o, names):
    while o:
        if o.name.split('.')[0] in names: return True
        o = o.parent
def solid(): return [o for o in bpy.data.objects if o.type in ('MESH', 'CURVE')]
def build(name, wet=False):
    """The creature on its own, with a note of where its eyes are."""
    PL.OPEN.clear(); PL.SHUT.clear(); EYES.clear(); e = empty('mate'); real, smile = PL.dome_eye, PL.smile
    def eye(q, pn, r, white=False): EYES.append((Vector(pn[0]), Vector(pn[1]), r)); return real(q, pn, r, white)
    PL.dome_eye = eye; PL.smile = H.frown if wet else smile
    try: getattr(PL, name)(e)
    finally: PL.dome_eye, PL.smile = real, smile
    for o in [o for o in solid() if named(o, OFF.get(name, []))]:
        for l in (PL.OPEN, PL.SHUT):
            if o in l: l.remove(o)
        bpy.data.objects.remove(o)
    return e
def seat(name):
    """Its hat: (x, y, z), size and tilt."""
    c, r, h = MATES[name]
    if h: return h
    k = .92 * r / LR; return (c[0], c[1] + .06 * r, c[2] + r * math.sqrt(1 - (.45 * k / r) ** 2) - .04, k, -7)
def fit(name, what):
    """(where, size) that takes something made for the lobster to where it goes on this one."""
    c, r, _ = MATES[name]; c = Vector(c)
    if what == 'cape' and name in BACK: c, r = Vector(BACK[name][0]), BACK[name][1]
    if what in FACE and len(EYES) == 2:
        a, b = EYES[0][0], EYES[1][0]; m = (a + b) / 2; E = Ell(LOB, (.84, .8, .84)); la, lb = E.at(-26, 6)[0], E.at(26, 6)[0]; k = min(1.25, (a - b).length / (la - lb).length); return m - (la + lb) / 2 * k, k
    if what in ('scarf', 'bowtie', 'chain') and name in NECK: c, r = Vector(NECK[name][0]), NECK[name][1]
    k = r / LR; return c - LOB * k, k
def dress(e, name, what):
    """Put a hat or something to wear on it. Returns the empty that holds it."""
    if what == 'space':          # a helmet goes round the whole head
        at, k = fit(name, what); q = empty('on', parent=e, loc=at, scale=k); lob = PL.lobster; PL.lobster = lambda _: None
        try: K.topped(q, what)
        finally: PL.lobster = lob
        return q
    if what in HATS:
        (x, y, z), (k, a) = seat(name)[:3], seat(name)[3:]; q = empty('on', parent=e, loc=(x, y, z), rot=(D(a), D(5), 0), scale=k); hold = empty('h', parent=q)
        # built the way the lobster wears it, then moved so that its own seat is ours
        real = H.hat; made = []
        def at(_, loc, rot=(0, 0, 0), kk=1): made.append(1); return real(hold, (0, 0, loc[2] - 1.06), (rot[0] + 7, rot[1] - 5, rot[2]), kk / 1.02)
        K.hat = at; lob, crown = PL.lobster, PL.crown; PL.lobster = lambda _: None; PL.crown = lambda _, loc, rot, kk=1: crown(hold, (0, 0, 0), (0, 0, 0), kk)
        try: K.topped(hold, what)
        finally: K.hat, PL.lobster, PL.crown = real, lob, crown
        return q
    at, k = fit(name, what); q = empty('on', parent=e, loc=at, scale=k); (green.drape if what == 'cape' and name in BACK else green.WEAR[what])(q); return q
def strip(q):
    for o in [o for o in bpy.data.objects if named(o, ('on',)) and o != q] + [q]: bpy.data.objects.remove(o)
def drips(e, name):
    """Lost: brows up in the middle, and dripping."""
    dk = tuple(x * .3 for x in body(name)[:3])
    for i, (p, n, r) in enumerate(EYES): s = -1 if p.x < 0 else 1; t = r / .22; tube('brow', [(-s * .2 * t, -.12, .34 * t), (0, -.14, .31 * t), (s * .22 * t, -.08, .2 * t)], .036, mat('bw', dk, .4), [1, 1.1, .7], parent=peg(e, (p, n)))
    c, r, _ = MATES[name]; w = mat('dr', '#8fdcff', .04, coat=1, emit=.25); t = D(PL.TURN[name][0]); c = Matrix.Rotation(t, 3, 'Z') @ Vector(c); q_ = empty('dq', parent=e, rot=(0, 0, -t))          # they fall round it as you see it
    for x, z, q in ((-1.13, 1.0, .1), (1.17, 1.15, .085), (-.7, 1.4, .07), (.62, 1.3, .06), (-1.4, -.1, .08), (1.42, .05, .07)): lathe('drop', [(-q, 0), (-q * .8, q * .62), (0, q), (q * .9, q * .5), (q * 1.9, 0)], w, 'z', parent=q_, loc=(c[0] + x * r, c[1] - 1.4 * r, c[2] + z * r))
def body(name):
    """The colour most of it is."""
    o = max((o for o in solid() if o.name.split('.')[0] in ('body', 'bod', 'sh', 'bell', 'st')), key=lambda o: max(o.dimensions), default=None); f = json.loads(o.data.materials[0]['flat']) if o and o.data.materials and 'flat' in o.data.materials[0] else dict(col='#4a5a78'); return lin(f['col'])


# ------------------------------------------------ pictures ------------------------------------------------
def setup(name):
    yaw, up = PL.TURN[name]; cam = camera((0, -14 * math.cos(D(up)), 14 * math.sin(D(up))), (0, 0, 0)); cam.data.type = 'ORTHO'; return cam
def reach(cam, objs):
    """The box a set of things fills, as the camera sees it."""
    bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); inv = cam.matrix_world.to_3x3().inverted(); P = []
    for o in objs:
        if o.hide_render: continue
        ev = o.evaluated_get(dg); me = ev.to_mesh(); P += [inv @ (ev.matrix_world @ v.co) for v in me.vertices]; ev.to_mesh_clear()
    return [min(p.x for p in P), min(p.y for p in P), max(p.x for p in P), max(p.y for p in P)]
def aim(cam, box):
    m = cam.matrix_world.to_3x3(); d = cam.location.copy(); back = m @ Vector((0, 0, 1)); cam.location = back * 14 + m @ Vector(((box[0] + box[2]) / 2, (box[1] + box[3]) / 2, 0))
def look(folder, size, spp, names):
    for n in names:
        reset(None); e = build(n)
        for o in PL.SHUT: o.hide_render = True
        for w in os.environ.get('ON', 'captain shades scarf').split(): dress(e, n, w)
        e.rotation_euler = (0, 0, D(PL.TURN[n][0] + float(os.environ.get('SPIN', 0)))); cam = setup(n); b = reach(cam, solid()); aim(cam, b); cam.data.ortho_scale = max(b[2] - b[0], b[3] - b[1]) * 1.03; studio(); render(os.path.join(folder, n + '.png'), size, size, spp, True); print('OK', n, flush=True)



def pics(folder, spp, names, over=1.5):
    """Every layer of a pal in one frame, cut to size. <pal>.json: the frame, where its head is and where each layer goes (all in pixels of the finished picture)."""
    for n in names:
        reset(None); e = build(n); yaw = PL.TURN[n][0]; e.rotation_euler = (0, 0, D(yaw)); cam = setup(n); me = solid(); boxes = {}
        for o in PL.SHUT: o.hide_render = True
        for w in HATS + WEAR: q = dress(e, n, w); boxes[w] = reach(cam, [o for o in solid() if named(o, ('on',))]); strip(q)
        wet = [o for o in solid()]; drips(e, n); boxes['wet'] = reach(cam, solid()); [bpy.data.objects.remove(o) for o in solid() if o not in wet]; boxes['dry'] = reach(cam, me)
        join = lambda bs: [min(b[0] for b in bs), min(b[1] for b in bs), max(b[2] for b in bs), max(b[3] for b in bs)]
        c = join([boxes['dry'], boxes['captain']]); ppu = 300 / max(c[2] - c[0], c[3] - c[1]); f = join(boxes.values()); f = [f[0] - .05, f[1] - .05, f[2] + .05, f[3] + .05]; W, Hh = math.ceil((f[2] - f[0]) * ppu), math.ceil((f[3] - f[1]) * ppu); f[2], f[3] = f[0] + W / ppu, f[1] + Hh / ppu
        aim(cam, f); cam.data.sensor_fit = 'HORIZONTAL'; cam.data.ortho_scale = W / ppu; studio(); r = bpy.context.scene.render; r.use_border = r.use_crop_to_border = True; at = {}
        def shot(layer):
            b = boxes['dry' if layer == 'aboard' else layer]; x0, y0, x1, y1 = [max(0, math.floor((b[0] - f[0]) * ppu) - 2), max(0, math.floor((b[1] - f[1]) * ppu) - 2), min(W, math.ceil((b[2] - f[0]) * ppu) + 2), min(Hh, math.ceil((b[3] - f[1]) * ppu) + 2)]
            r.border_min_x, r.border_max_x, r.border_min_y, r.border_max_y = x0 / W, x1 / W, y0 / Hh, y1 / Hh; render(os.path.join(folder, f'{n}_{layer}.png'), round(W * over), round(Hh * over), spp, True); at[layer] = [x0, Hh - y1, x1 - x0, y1 - y0]
        shot('dry')
        if n == 'serpent':          # no pool in the boat
            pool = [o for o in me if o.name.split('.')[0] in ('water', 'hump') or (o.name.startswith('cone') and (o.matrix_world.translation - e.matrix_world.translation).length > 1.35 and o.matrix_world.translation.z < .2)]
            for o in pool: o.hide_render = True
            shot('aboard')
            for o in pool: o.hide_render = False
        for o in me: o.is_holdout = True
        for w in HATS + WEAR: q = dress(e, n, w); shot(w); strip(q)
        for o in solid() + [o for o in bpy.data.objects if o.type == 'EMPTY']: bpy.data.objects.remove(o)
        e = build(n, True); drips(e, n); e.rotation_euler = (0, 0, D(yaw))
        for o in PL.SHUT: o.hide_render = True
        shot('wet'); c, q, _ = MATES[n]; p = cam.matrix_world.to_3x3().inverted() @ (Matrix.Rotation(D(yaw), 3, 'Z') @ Vector(c)); json.dump(dict(size=[W, Hh], head=[round((p.x - f[0]) * ppu, 1), round(Hh - (p.y - f[1]) * ppu, 1), round(q * ppu, 1)], at=at), open(os.path.join(folder, n + '.json'), 'w')); print('OK', n, W, Hh, flush=True)
def again(folder, spp, names, layer, over=1.5):
    """One layer again, in the frame the others are already in: the soaked one, or something to wear."""
    for n in names:
        f = os.path.join(folder, n + '.json'); j = json.load(open(f)); W, Hh = j['size']; c, q, _ = MATES[n]; yaw = PL.TURN[n][0]; reset(None); e = build(n, layer == 'wet'); show = solid()
        if layer == 'wet': drips(e, n); show = solid()
        e.rotation_euler = (0, 0, D(yaw)); cam = setup(n); ppu = j['head'][2] / q; bpy.context.view_layer.update()
        for o in PL.SHUT: o.hide_render = True
        if layer != 'wet':
            for o in show: o.is_holdout = True
            dress(e, n, layer); show = [o for o in solid() if named(o, ('on',))]
        p = cam.matrix_world.to_3x3().inverted() @ (Matrix.Rotation(D(yaw), 3, 'Z') @ Vector(c)); x, y = p.x - j['head'][0] / ppu, p.y - (Hh - j['head'][1]) / ppu; b = reach(cam, show); aim(cam, [x, y, x + W / ppu, y + Hh / ppu]); cam.data.sensor_fit = 'HORIZONTAL'; cam.data.ortho_scale = W / ppu; studio(); r = bpy.context.scene.render; r.use_border = r.use_crop_to_border = True
        x0, y0, x1, y1 = [max(0, math.floor((b[0] - x) * ppu) - 2), max(0, math.floor((b[1] - y) * ppu) - 2), min(W, math.ceil((b[2] - x) * ppu) + 2), min(Hh, math.ceil((b[3] - y) * ppu) + 2)]; r.border_min_x, r.border_max_x, r.border_min_y, r.border_max_y = x0 / W, x1 / W, y0 / Hh, y1 / Hh
        lost = max(-(b[0] - x), -(b[1] - y), (b[2] - x) - W / ppu, (b[3] - y) - Hh / ppu) * ppu; render(os.path.join(folder, f'{n}_{layer}.png'), round(W * over), round(Hh * over), spp, True); j['at'][layer] = [x0, Hh - y1, x1 - x0, y1 - y0]; json.dump(j, open(f, 'w')); print('OK', n, 'cut off by %d' % lost if lost > 1 else '', flush=True)
def mask(folder):
    """White wherever something at the crew's place in the boat would show; see skippers.afloat for the frame."""
    reset(None); PL.OPEN.clear(); PL.SHUT.clear(); e = empty('boat'); H.boat(e, False); boat = solid(); q = empty('crew', parent=e, loc=(.72, -.02, .84)); e.rotation_euler = (0, 0, D(12)); up = D(9); cam = camera((0, -14 * math.cos(up), 14 * math.sin(up)), (0, 0, 0)); bpy.context.view_layer.update()
    m = cam.matrix_world.to_3x3(); cam.location = cam.location + m @ Vector((0, .74, 0)); cam.data.type = 'ORTHO'; cam.data.ortho_scale = 4.1; bpy.context.view_layer.update()
    for o in boat: o.is_holdout = True
    w = q.matrix_world.translation.copy(); s = slab('sheet', [(-9, -9), (9, -9), (9, 9), (-9, 9)], .01, mat('sheet', '#ffffff', emit=1), 0, loc=w); s.rotation_euler = (-up, 0, 0); studio(); render(os.path.join(folder, 'aboard.png'), 960, round(960 * 3.3 / 4.1), 40, True)
    p = cam.matrix_world.inverted() @ (w + Vector((0, 0, .5 * .35))); k = 480 / 4.1; print('OK head', round(240 + p.x * k, 1), round(round(480 * 3.3 / 4.1) / 2 - p.y * k, 1), 'radius', round(.5 * LR * k, 1), flush=True)


# ------------------------------------------------ models ------------------------------------------------
UP = dict(krill=-.06, puffer=.16, clownfish=.16, dolphin=.12, shark=.12, whale=.1, manta=.2, narwhal=.12, anglerfish=.16, orca=.12, megalodon=.12, jellyfish=.12, seahorse=.08, seadragon=.08)          # swimmers hang in the air a little
def cast(folder, names):
    import village as V, rig
    fresh = lambda: (reset(None, 5), PL.OPEN.clear(), PL.SHUT.clear())
    fresh(); q = empty('x'); PL.lobster(q); bpy.context.view_layer.update(); low = float(V.model([o for o in V.drawn() if not (V.under(o, ('claw', 'arm')))], 2.6, 700)[0][:, 2].min()); G = Matrix(((1, 0, 0), (0, 0, 1), (0, -1, 0))).to_4x4()
    for n in names:
        fresh(); e = build(n)
        if n == 'serpent':          # a puddle it can take for a walk
            for o in solid():
                if o.name.startswith('water'): o.scale = (.62, .62, 1); o.location = (0, .1, 0)
        bpy.context.view_layer.update(); part, move, J, W = rig.rigged(V.drawn(), 2.8, 420, 1); P = part[0]; r = MATES[n][1]; a, b = P.min(0), P.max(0)
        k = min(.46 / r, 1.75 / float(b[2] - a[2]), 2.1 / float(b[1] - a[1]), 1.75 / float(b[0] - a[0])); lift = UP.get(n, 0) - float(a[2]) * k; on = {}
        def put(what, A): M = G @ Matrix.Translation((0, 0, lift)) @ Matrix.Scale(k, 4) @ A @ Matrix.Translation((0, 0, low)) @ Matrix.Scale(2, 4) @ G.inverted(); on[what] = [round(M[i][j], 4) for j in range(4) for i in range(3)]          # the lobster's things are half size, with its feet at nought
        turn = lambda x, y: Matrix.Rotation(D(y), 4, 'Y') @ Matrix.Rotation(D(x), 4, 'X'); x, y, z, kk, tilt = seat(n); put('hat', Matrix.Translation((x, y, z)) @ turn(tilt, 5) @ Matrix.Scale(kk / 1.02, 4) @ turn(-7, 5).inverted() @ Matrix.Translation((0, -.06, -1.06)))
        for what, t in (('head', 'space'), ('back', 'cape'), ('neck', 'scarf'), ('face', 'shades')): c, q = fit(n, t); put(what, Matrix.Translation(c) @ Matrix.Scale(q, 4))
        V.write(os.path.join(folder, f'mate_{n}.bin'), dict(on=on, drape=n in BACK, high=round(float(b[2] - a[2]) * k, 2)), [V.pack(n, part, V.shade([part])[0], k, lift, dict(rig=rig.moves(J, W, k, lift)), move)])


if __name__ == '__main__':
    what, folder = sys.argv[1], sys.argv[2]; os.makedirs(folder, exist_ok=True); num = [int(a) for a in sys.argv[3:] if a.isdigit()]; names = [a for a in sys.argv[3:] if not a.isdigit()] or list(MATES)
    if what == 'look': look(folder, *(num + [200, 8][len(num):]), names)
    elif what == 'pics': pics(folder, (num + [40])[0], names)
    elif what in ['wet'] + WEAR: again(folder, (num + [40])[0], names, what)
    elif what == 'cast': cast(folder, names)
    elif what == 'mask': mask(folder)
