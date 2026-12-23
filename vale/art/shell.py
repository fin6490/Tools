"""The bones every floor shares: corridor, eight rooms, the lobby, doors, ceilings, pipes."""
from props import *
ROOMS = dict(fitting=(-8, -8, -2, -2), reception=(2, -16, 10, -8), decon=(-10, -26, -2, -18), incub=(2, -26, 10, -18), contain=(-10, -38, -2, -30), genetics=(2, -38, 10, -30), records=(-10, -50, -2, -42), surgery=(2, -50, 10, -42), lobby=(-6, -65, 6, -53))
COR = [("cor0", 2, -16.5), ("cor1", -16.5, -34.5), ("cor2", -34.5, -53)]
DOORS = [(-1, -6, -4), (1, -13, -11), (-1, -23, -21), (1, -23, -21), (-1, -35, -33), (1, -35, -33), (-1, -47, -45), (1, -47, -45)]
H = 3; DH = 2.38
def room_at(x, z):
    if abs(x) <= 2.05 and z > -53: return next((n for n, a, b in COR if a >= z > b), "cor0")
    if z <= -52.9: return "lobby"
    return min((k for k in ROOMS if k != "lobby" and (ROOMS[k][0] < 0) == (x < 0)), key=lambda k: abs((ROOMS[k][1] + ROOMS[k][3]) / 2 - z))
def tag_all():
    bpy.context.view_layer.update()
    for o in bpy.data.objects:
        t = o
        while t.parent: t = t.parent
        q = t if t.name.startswith(("unit", "orig")) or t.location.length > .01 else o; p = q.matrix_world.translation; o["room"] = room_at(p.x, -p.y)

def wall(a, b, room, holes, low, high, split, trim=None, rep=2.0):
    """a, b: (x, z) with the room on the right as you walk a to b; holes: (from, to) in metres along it, or (from, to, sill, top)"""
    A = Vector((a[0], -a[1], 0)); d = Vector((b[0], -b[1], 0)) - A; L = d.length; d.normalize(); bands = [(0, split, low), (split, H, high)] if split else [(0, H, low)]
    hs = sorted((h if len(h) == 4 else (h[0], h[1], 0, DH)) for h in holes); at = 0; runs = []
    for h0, h1, s0, s1 in hs: runs += [(at, h0, 0, H), (h0, h1, 0, s0), (h0, h1, s1, H)]; at = h1
    runs.append((at, L, 0, H))
    for r0, r1, y0, y1 in runs:
        for b0, b1, t in bands:
            q0, q1 = max(y0, b0), min(y1, b1)
            if r1 - r0 > .01 and q1 - q0 > .01: quad(A + d * r0 + Vector((0, 0, q0)), d * (r1 - r0), (0, 0, q1 - q0), t, room, rep)
        if y0 == 0 and y1 == H and r1 - r0 > .05:
            n = Vector((d.y, -d.x, 0)); m = (A + d * ((r0 + r1) / 2)); ang = math.atan2(d.y, d.x)
            box("skirt", (r1 - r0, .03, .14), m + n * .015 + Vector((0, 0, .07)), M(trim[0]), None, .008, rot=(0, 0, ang))
            if split: box("rail", (r1 - r0, .028, .045), m + n * .014 + Vector((0, 0, split)), M(trim[1]), None, .008, rot=(0, 0, ang))

def rooms(st, lobby_hole=(5.1, 6.7), windows=None):
    """st: room -> dict(low, high, split, floor, ceil, trim); '*' for the default"""
    S = lambda r: {**st["*"], **st.get(r, {})}; windows = windows or {}
    for n, z0, z1 in COR:
        s = S(n); a, b = (1.9 if z0 == 2 else z0), (-52.9 if z1 == -53 else z1); quad((-1.9, -a, 0), (3.8, 0, 0), (0, a - b, 0), s["floor"], n, s.get("frep", 2)); quad((-1.9, -b, H), (3.8, 0, 0), (0, b - a, 0), s["ceil"], n, 2, .6)
        L = [(a - d[2], a - d[1]) for d in DOORS if d[0] < 0 and a > d[2] and d[1] > b]; Rr = [(d[1] - b, d[2] - b) for d in DOORS if d[0] > 0 and a > d[2] and d[1] > b]
        wall((-1.9, a), (-1.9, b), n, L, s["low"], s["high"], s["split"], s["trim"], s.get("wrep", 2)); wall((1.9, b), (1.9, a), n, Rr, s["low"], s["high"], s["split"], s["trim"], s.get("wrep", 2))
        if z0 == 2: wall((1.9, a), (-1.9, a), n, [], s["low"], s["high"], s["split"], s["trim"], s.get("wrep", 2))
        if z1 == -53: wall((-1.9, b), (1.9, b), n, [(.25, 3.55)], s["low"], s["high"], s["split"], s["trim"], s.get("wrep", 2))
    for n, (x0, z0, x1, z1) in ROOMS.items():
        s = S(n); x0 += .1; x1 -= .1; z0 += .1; z1 -= .1; quad((x0, -z1, 0), (x1 - x0, 0, 0), (0, z1 - z0, 0), s["floor"], n, s.get("frep", 2)); quad((x0, -z0, H), (x1 - x0, 0, 0), (0, z0 - z1, 0), s["ceil"], n, 2, .6); w = windows.get(n, {})
        # west (north to south), south (z0) , east, north
        dl = [(z1 - d[2], z1 - d[1]) for d in DOORS if d[0] < 0 and x0 < 0 and z1 > d[2] and d[1] > z0]; dr = [(d[1] - z0, d[2] - z0) for d in DOORS if d[0] > 0 and x0 > 0 and z1 > d[2] and d[1] > z0]
        if n == "lobby": dl = dr = []
        arg = (s["low"], s["high"], s["split"], s["trim"], s.get("wrep", 2))
        wall((x1, z0), (x1, z1), n, w.get("e", []) + ([(d[1] - z0, d[2] - z0) for d in DOORS if d[0] < 0 and x1 < 0 and z1 > d[2] and d[1] > z0]), *arg)
        wall((x0, z1), (x0, z0), n, w.get("w", []) + ([(z1 - d[2], z1 - d[1]) for d in DOORS if d[0] > 0 and x0 > 0 and z1 > d[2] and d[1] > z0]), *arg)
        wall((x1, z1), (x0, z1), n, w.get("n", []) + ([(3.9 + 0.15 + .1, 7.55)] if n == "lobby" else []), *arg); wall((x0, z0), (x1, z0), n, w.get("s", []) + ([lobby_hole] if n == "lobby" and lobby_hole else []), *arg)

def lamp(x, z, power, col=(.86, .94, 1), size=(.3, 1.6), y=2.88):
    o = area((x, -z, y), (x, -z, 0), size[0], power, col, size[1]); return o
def spot(x, z, y, tx, tz, ty, power, col, size=.4): return area((x, -z, y), (tx, -tz, ty), size, power, col)

def corridor(seed, warm=False, dead=.3, plain=False, power=34, col=(.84, .93, 1), acc=(1, .03, .05)):
    q = random.Random(seed); fl = []; z = .3
    while z > -52:
        on = q.random() > dead or z > -1; tilt = 0 if on or q.random() < .5 else q.choice((-7, 9)); strip_light(0, z, 1.6, on, warm, tilt=tilt)
        if on: lamp(0, z, power * q.uniform(.8, 1.1), col); fl.append([0, round(z, 2)])
        z -= 4.2
    for d in DOORS: door_frame(*d, dark=plain)
    for zz, s in ((-17, -1), (-40, 1)): alarm(s * 1.87, zz, -s * pi / 2); spot(s * 1.6, zz, 2.5, -s * .6, zz + 1, .4, 13, acc, .15)
    # the lobby's mouth
    e = group(); W = M("wood" if plain else "white")
    for s in (-1, 1): box("lj", (.2, .4, 2.44), (s * 1.72, 0, 1.22), W, e, .02); box("ll", (.02, .41, 2.0), (s * 1.62, 0, 1.2), M("ledR"), e, .002)
    box("lh", (3.6, .42, .24), (0, 0, 2.5), W, e, .02); box("lsb", (1.72, .05, .5), (0, -.23, 2.72), M("dark"), e, .012); put(e, 0, -53, 0)
    if plain: return fl
    for n, a, b in COR:
        a = min(a, 1.8); b = max(b, -52.6); pipes(-1.8, a, -1.8, b, 2.86, (-1, 0)); duct(1.42, a, 1.42, b, 2.79, .5, .3); cables(-1.35, a, -1.45, b, 2.93)
    for zz, s in ((-9, -1), (-15, 1), (-28.5, -1), (-38, 1), (-50.5, -1)): vent(s * 1.885, zz, -s * pi / 2)
    for zz, s in ((-7.6, -1), (-19.5, 1), (-31, 1), (-43.2, -1)): panel(s * 1.85, zz, -s * pi / 2)
    # a handrail between the doors
    for s, a, b in ((-1, -7, -20), (-1, -24, -32), (-1, -36, -44), (1, -4.2, -10), (1, -14, -20), (1, -24, -32), (1, -36, -44)):
        if s > 0 and a == -4.2: a = -8.3
        rod("hr", (s * 1.79, -a, .95), (s * 1.79, -b, .95), .021, M("chrome"), seg=12, bevel=0); k = a - .2
        while k > b: rod("hb", (s * 1.89, -k, .92), (s * 1.79, -k, .95), .01, M("steel"), seg=8, bevel=0); k -= 1.5
    return fl

def lift(z=-64.9, ry=0, node=True, m="steel"):
    e = group("lift"); S = M(m)
    for s in (-1, 1): box("lj", (.18, .34, 2.6), (s * .93, 0, 1.3), M("white" if m == "steel" else "wood"), e, .02); box("li", (.04, .36, 2.42), (s * .83, 0, 1.21), S, e, .006)
    box("lh", (2.04, .36, .3), (0, 0, 2.6), M("white" if m == "steel" else "wood"), e, .02); box("ld", (.6, .05, .2), (0, -.19, 2.6), M("dark"), e, .01)
    for s, n in ((-1, "liftL"), (1, "liftR")):
        d = child(e, n, (s * .4, 0, 0)) if node else empty("d", (s * .4, 0, 0), e); box("dr", (.8, .07, 2.4), (0, 0, 1.2), S, d, .01)
        for k in range(3): box("dp", (.62, .02, .62), (0, -.038, .48 + k * .72), S, d, .02)
    box("bp", (.16, .04, .34), (1.2, .06, 1.2), M("dark"), e, .01); ball("b1", .022, (1.2, .035, 1.26), M("led"), e, scale=(1, .4, 1), seg=12); ball("b2", .022, (1.2, .035, 1.14), M("ledR"), e, scale=(1, .4, 1), seg=12)
    return put(e, 0, z, ry)
