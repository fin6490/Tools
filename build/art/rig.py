"""How the village's creatures move. Every pal and shopkeeper is built from parts with the same names (flip, tent, leg, tail…), so one set
of rules finds each one's limbs: where a limb is hinged, which way it swings, how far when walking and when standing about, and how much of
the swing each corner feels (nothing at the hinge, all of it at the tip). figure.gdshader in fin6490/lobster-pots does the moving."""
import math
import numpy as np
import bpy, bmesh
from mathutils import Vector

LIMBS = 14                                  # then two more: the eyes, which blink
def base(o): return o.name.split('.')[0]
def line(o):
    out = []
    while o: out.append(base(o)); o = o.parent
    return out
def box(o): V = np.array([o.matrix_world @ Vector(c) for c in o.bound_box]); return V.min(0), V.max(0)
def ease(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def outside_out(objs):
    """Some skins face the wrong way. It doesn't show in a picture, but in the village you'd see straight through them: bodies face out,
    a shell's lining faces in, and a puddle faces up."""
    for o in objs:
        if o.type != 'MESH' or base(o) not in ('body', 'bod', 'neck', 'hump', 'in', 'water'): continue
        bm = bmesh.new(); bm.from_mesh(o.data); bm.normal_update(); P = [f.calc_center_median() for f in bm.faces]; mid = sum(P, Vector()) / len(P)
        if base(o) == 'water': wrong = sum(f.normal.z * f.calc_area() for f in bm.faces) < 0
        else: wrong = (sum(f.normal.dot(p - mid) * f.calc_area() for f, p in zip(bm.faces, P)) > 0) == (base(o) == 'in')
        if wrong: bmesh.ops.reverse_faces(bm, faces=bm.faces[:]); bm.normal_update(); bm.to_mesh(o.data); o.data.update()
        bm.free()

def limbs(objs):
    """[(its objects, hinge, axis, walking swing, standing swing, beats per step, when, how much each corner feels)], and how the rest moves."""
    out, rest = [], []; by = {}
    for o in objs:
        if 'hat' not in line(o) and 'cr' not in line(o): by.setdefault(base(o), []).append(o)
    X, Y, Z = (np.array(a, float) for a in ((1, 0, 0), (0, 1, 0), (0, 0, 1)))
    def add(oo, hinge, axis, walk, stand, rate=1, when=0., feel=None): out.append((oo, np.array(hinge, float), np.array(axis, float) / np.linalg.norm(axis), walk, stand, rate, when % (2 * math.pi), feel or (lambda P: np.ones(len(P)))))
    def far(h, k=1., lo=0.): h = np.array(h); return lambda P: (lambda d: lo + (1 - lo) * (d / max(d.max(), 1e-6)) ** k)(np.linalg.norm(P - h, axis=1))
    side = lambda o: 1 if box(o)[0][0] + box(o)[1][0] > 0 else -1
    def inner(o): a, b = box(o); s = side(o); return np.array((a[0] if s > 0 else b[0], (a[1] + b[1]) / 2, (a[2] + b[2]) / 2)), s
    # flippers and side fins beat together, twice a stride
    for o in by.get('flip', []) + by.get('pec', []) + by.get('pf', []): h, s = inner(o); a, b = box(o); h[2] = b[2] - .15; add([o], h, -s * Y + .35 * Z * s, .5, .13, 2, 0, far(h, .8, .45))
    sea = 'shell' in by and 'neck' in by
    for o in by.get('ff', []) + (by.get('bf', []) if sea else []):
        h, s = inner(o); h[2] = box(o)[1][2] - .1; back = box(o)[0][1] > .3; add([o], h, s * Z - .5 * s * Y if sea else -s * Y, .45, .05, 1, (0 if s > 0 else math.pi) + (math.pi if back else 0))
    # crab and lobster
    for s in (-1, 1):
        oo = [o for o in objs if 'hat' not in line(o) and (base(o) == 'arm' or 'claw' in line(o)) and side(o) == s]
        if oo: a = [o for o in oo if base(o) == 'arm'][0]; h, _ = inner(a); h[2] = box(a)[0][2] + .1; add(oo, h, -s * Y + .5 * X, .26, .07, 1, 0 if s > 0 else math.pi)
    legs = sorted(by.get('leg', []), key=lambda o: (side(o), box(o)[0][1], -box(o)[0][2])); n = 0
    for s in (-1, 1):
        for i, o in enumerate([o for o in legs if side(o) == s]): h, _ = inner(o); h[2] = box(o)[1][2]; add([o], h, -s * Y + s * .9 * Z if len(legs) < 7 else X, .42, .03, 1, math.pi * ((i + (s > 0)) % 2) + .5 * i)
    for o in by.get('ant', []) + by.get('ant2', []): a, b = box(o); s = side(o); h = np.array((a[0] if s > 0 else b[0], (a[1] + b[1]) / 2, a[2])); add([o], h, X + .4 * s * Y, .2, .1, 2, .6 * s, far(h, 1.4))
    # tentacles: a wave runs down each one
    su = by.get('su', []); tents = by.get('tent', []); corners = [np.array([o.matrix_world @ v.co for v in o.data.vertices]) if o.type == 'MESH' else np.array([o.matrix_world @ Vector(p.co[:3]) for q in o.data.splines for p in (q.points if len(q.points) else q.bezier_points)]) for o in tents]; mine = [[] for _ in tents]
    for q in su: c = sum(box(q)) / 2; mine[int(np.argmin([np.linalg.norm(V - c, axis=1).min() for V in corners]))].append(q)
    for i, (o, V) in enumerate(zip(tents, corners)):
        hang = 'bell' in by; h = V[V[:, 2].argmax()] if hang else V[np.linalg.norm(V - np.array((0, 0, -.2)), axis=1).argmin()]; c = V.mean(0); r = np.array((c[0], c[1], 0)); r = r / max(np.linalg.norm(r), 1e-6); add([o] + mine[i], h, np.cross(r, Z), .4 if hang else .34, .16 if hang else .1, 1, i * math.pi * (.75 if hang else 1) + .25 * i, far(h, 1.5))
    for o in by.get('f', []) + by.get('ear', []): h, s = inner(o); add([o], h, Z * s, .35, .14, 2, 0, far(h, 1))
    # penguin
    if 'ft' in by:
        for o in by.get('wing', []): a, b = box(o); s = side(o); h = np.array(((a[0] if s > 0 else b[0]) + .1 * s, 0, .15 if s > 0 else b[2] - .1)); add([o], h, -s * Y, .34, .09, 2, 0 if s > 0 else 2.2)
        for o in by['ft']: s = side(o); add([o], (s * .4, .0, -.55), X, .5, 0, 1, 0 if s > 0 else math.pi)
    # leaves and fins that flutter
    leaves = {}
    for o in objs:
        if 'lf' in line(o): q = next(p for p in iter_up(o) if base(p) == 'lf'); leaves.setdefault(q.name, []).append(o)
    for i, oo in enumerate(leaves.values()): h = np.array(next(p for p in iter_up(oo[0]) if base(p) == 'lf').matrix_world.translation); add(oo, h, Y * .5 + Z, .4, .2, 1, i * 1.3, far(h, 1))
    if 'sn' in by and 'dor' in by: o = by['dor'][0]; h = np.array((0, box(o)[0][1] + .05, sum(box(o))[2] / 2)); add([o], h, Z, .5, .3, 2, 0, far(h, 1))
    if 'lure' in by: h = (0, -.3, .85); add(by['lure'] + by['rod'], h, X, .16, .07, 2, 0, far(h, 1.3))
    for i, o in enumerate(sorted(by.get('hump', []), key=lambda o: box(o)[0][1])): add([o], (0, -7, -.8), X, .035, .012, 1, 1.4 * i + 1)
    # what bends without a joint: tails, wings, and a starfish's points
    big = lambda n: max(box(o)[1][1] for o in by[n])
    if 'fluke' in by: rest.append(((0, .7, .2), X, .3, .1, 1, 0, lambda P: ease(.7, 2.5, P[:, 1])))
    elif 'tail' in by and 'wing' not in by: y = big('tail'); rest.append(((0, .3 * y, 0), Z, .42, .18, 1, 0, lambda P: ease(.38 * y, y, P[:, 1])))
    elif 'bod' in by and 'bf' in by: rest.append(((0, .8, -.6), X, .32, .06, 1, 0, lambda P: ease(.8, 2.4, P[:, 1])))
    elif 'fan' in by and 'seg' in by: rest.append(((0, .5, .2), X, .26, .07, 1, 0, lambda P: ease(.5, 2, P[:, 1])))
    elif 'fan' in by: rest.append(((0, .1, -.3), X, .3, .07, 1, 0, lambda P: ease(-.35, -1.8, P[:, 2]) * (P[:, 1] > -.5)))
    if 'wing' in by and 'ft' not in by:
        for s in (-1, 1): rest.append(((s * .45, 0, 0), -s * Y, .42, .16, 1, 0, lambda P, s=s: ease(.5, 1.7, P[:, 0] * s)))
        rest.append(((0, .75, 0), Z, .3, .15, 1, 1, lambda P: ease(.75, 2.2, P[:, 1])))
    if 'star' in by:
        for s in (-1, 1): rest.append(((s * .3, 0, -.25), X, .55, .0, 1, 0 if s > 0 else math.pi, lambda P, s=s: ease(-.3, -1.1, P[:, 2]) * (P[:, 0] * s > .08))); rest.append(((s * .5, 0, .3), -s * Y, .3, .1, 1, 0 if s > 0 else math.pi, lambda P, s=s: ease(.55, 1.3, P[:, 0] * s) * (P[:, 2] > -.25)))
    return out, rest
def iter_up(o):
    while o: yield o; o = o.parent

def rigged(objs, size, budget, bev=2):
    """The same mesh village.model makes, with how it moves: (its numbers, each corner's limb and share, hinges, swings)."""
    import village as V, pals as PL
    outside_out(objs); bpy.context.view_layer.update(); L, R = limbs(objs); L = L[:LIMBS - len(R)]; used = set(); parts, M = [], []; J = [[0.] * 4 for _ in range(LIMBS + 2)]; W = [[0.] * 4 for _ in range(LIMBS + 2)]
    def put(i, hinge, axis, walk, stand, rate, when): J[i] = [*map(float, hinge), float(walk)]; W[i] = [*(np.array(axis, float) / np.linalg.norm(axis) * max(stand, 1e-3)), when % (2 * math.pi) + 10 * rate]
    code = lambda i, w: i + 1.01 + .98 * np.clip(w, 0, 1)
    for i, (oo, h, ax, walk, stand, rate, when, feel) in enumerate(L):
        q = V.model(oo, size, budget, bev); parts.append(q); M.append(code(i, feel(q[0]))); used |= set(o.name for o in oo); put(i, h, ax, walk, stand, rate, when)
    eyes = [o for o in objs if base(o) in ('ey', 'ir', 'h1', 'h2')]; balls = [o for o in eyes if base(o) == 'ey']; mids = [sum(box(b)) / 2 for b in balls]
    for i, (b, m) in enumerate(list(zip(balls, mids))[:2]):
        oo = [o for o in eyes if np.argmin([np.linalg.norm(sum(box(o)) / 2 - q) for q in mids]) == i]; q = V.model(oo, size, budget, bev); parts.append(q); M.append(code(LIMBS + i, np.ones(len(q[0])))); used |= set(o.name for o in oo); J[LIMBS + i] = [*map(float, m), 0.]
    left = [o for o in objs if o.name not in used]; loose = [o for o in left if 'hat' not in line(o) and 'cr' not in line(o)]; tops = [o for o in left if o not in loose]
    if loose:
        q = V.model(loose, size, budget, bev); m = np.zeros(len(q[0])); top = np.zeros(len(q[0]))
        for k, (h, ax, walk, stand, rate, when, feel) in enumerate(R):
            i = len(L) + k; w = feel(q[0]); at = w > np.maximum(top, .004); m[at] = code(i, w)[at]; top = np.maximum(top, w); put(i, h, ax, walk, stand, rate, when)
        parts.append(q); M.append(m)
    if tops: q = V.model(tops, size, budget, bev); parts.append(q); M.append(np.zeros(len(q[0])))
    return tuple(np.concatenate([p[k] for p in parts]) for k in range(4)), np.concatenate(M).astype(np.float32), J, W
def moves(J, W, scale, lift=0):
    """Hinges and swings as the village measures them."""
    turn = lambda a: [a[0], a[2], -a[1]]
    return dict(hinge=[[round(v, 4) for v in turn([a[0] * scale, a[1] * scale, a[2] * scale + lift]) + [a[3]]] for a in J], swing=[[round(v, 4) for v in turn(a) + [a[3]]] for a in W])
