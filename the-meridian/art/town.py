"""The Meridian's town, from the game's own map: python town.py maps.json OUTDIR [px=72] [samples=36] [crop x y w h]"""
from mk import *
A = sys.argv[1:]; M = json.load(open(A[0])); OUT = A[1]; PX = int(A[2]) if len(A) > 2 else 72; SPP = int(A[3]) if len(A) > 3 else 36; CROP = [float(v) for v in A[4:8]] if len(A) > 7 else None
m = M["town"]; G = M["G"]; WD, HT = m["w"], m["h"]; at = lambda x, y: m["tiles"][y * WD + x] if 0 <= x < WD and 0 <= y < HT else -1
sc = reset(); rnd = random.Random(7); R = rnd.uniform

# ---- what things are made of ----
grass = surf("grass", "plain", "#4c7a34", "#2f5a24", 1, bump=1, wear=.8); soil = surf("soil", "plain", "#5a4630", "#3a2c1c", 1); walk = surf("walk", "stone", "#b0a797", "#8a8172", .85, scale=.9, bump=.5, wear=.45); kerb = mat("kerb", hexc("#a59d8f"), .8, bump=.3)
tar = surf("tar", "plain", "#36373d", "#222328", .85, bump=.7, wear=.7); paint = surf("paint", "plain", "#ddd8ca", "#7c7a74", .7, wear=.7); yel = surf("yel", "plain", "#d9b23a", "#6e5f34", .7, wear=.6); sand = surf("sand", "plain", "#d2bb86", "#b0986a", 1, bump=.8); dock = surf("dock", "plank", "#7d5a38", "#4a3420", .8, wear=.6)
iron = mat("iron", (.02, .021, .024), .45, .6); steel = mat("steel", (.45, .46, .48), .35, .9); brass = mat("brass", (.72, .5, .16), .28, 1); wood = surf("wood", "clap", "#6b4526", "#3a2414", .7, scale=2.2); dark = mat("darkw", hexc("#2c1a10"), .5, coat=.3); white = mat("white", (.75, .73, .68), .5); black = mat("black", (.012, .012, .014), .35, coat=.4)
gravel = surf("gravel", "plain", "#6f6a62", "#4b4842", 1, bump=1.4); rubber = mat("rubber", (.02, .02, .021), .8); red = mat("redp", hexc("#b0201c"), .3, coat=.8); leafm = [mat(f"leaf{i}", hexc(c), .6, sss=.1) for i, c in enumerate(("#3f7a2e", "#2f6424", "#578f38", "#6b9a3c"))]
bark = surf("bark", "plain", "#4a3524", "#2a1c12", 1, scale=3, bump=1.5)
litw = [mat(f"G_lit{i}", (.02, .026, .034), .05, coat=1, emit=hexc(c), k=1) for i, c in enumerate(("#ff9a3c", "#ffb257", "#ff8a30", "#ffc27a"))]; dkw = glass("dkw")
for w in litw: GLOWS.append((w, .0, 1.15))
bulb = glow("bulbs", "#ffd890", 14, 2.2)
def neon(c, k=9): return glow("neon" + c, c, k, 1.6)

# ---- the ground ----
def slab(x, y, w, h, z0, z1, mt, r=.0): 
    o = box("g", (w, h * SY, z1 - z0), W(x + w / 2, y + h / 2, (z0 + z1) / 2), mt, r=r or .001); return o
def runs(kinds):
    """tiles of a kind, joined into long rows"""
    for y in range(HT):
        x = 0
        while x < WD:
            if at(x, y) in kinds:
                x0 = x
                while x < WD and at(x, y) in kinds: x += 1
                yield x0, y, x - x0
            else: x += 1
for x, y, n in runs((G["GRASS"], G["FLOWERS"], G["TREE"], G["HEDGE"])): slab(x, y, n, 1, -.6, .05, grass)
for x, y, n in runs((G["ROAD"],)): slab(x, y, n, 1, -.3, 0, tar)
for x, y, n in runs((G["SAND"],)): slab(x, y, n, 1, -.6, .0, sand)
corner = lambda x, y: any((x in (jx, jx + jw - 1)) and (y in (jy, jy + jh - 1)) for jx, jy, jw, jh in m["junction"])
for y in range(HT):
    for x in range(WD):
        if at(x, y) != G["WALK"]: continue
        if corner(x, y):   # a rounded corner to the pavement
            jx, jy = next((j[0], j[1]) for j in m["junction"] if y in (j[1], j[1] + 3)); cx, cy = (x if x == jx else x + 1), (y if y == jy else y + 1); sx, sy = (1 if x == jx else -1), (1 if y == jy else -1)
            V = [W(cx, cy)] + [W(cx + sx * cos(a * pi / 20), cy + sy * sin(a * pi / 20)) for a in range(11)]; n = len(V); V = V + [(a, b, .09) for a, b, _ in V]
            F = [tuple(range(n, 2 * n)), tuple(reversed(range(n)))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]; o = mesh("corner", V, F); finish(o, walk, smooth=False); o.data.update(); bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free(); slab(x, y, 1, 1, -.3, 0, tar); continue
        slab(x, y, 1, 1, -.4, .09, walk)
        for dx, dy in ((0, 1), (0, -1), (1, 0), (-1, 0)):
            if at(x + dx, y + dy) == G["ROAD"] or corner(x + dx, y + dy) and False:
                if dx: slab(x + (1 - .09 if dx > 0 else 0), y, .09, 1, 0, .11, kerb, .015)
                else: slab(x, y + (1 - .06 if dy > 0 else 0), 1, .06, 0, .11, kerb, .015)
inj = lambda x, y: any(jx - 1 <= x < jx + jw + 1 and jy - 1 <= y < jy + jh + 1 for jx, jy, jw, jh in m["junction"]); cr = m["cross"]
for y in range(HT):
    for x in range(WD):
        if at(x, y) != G["ROAD"]: continue
        z = cr.get(f"{x},{y}")
        if z == "h": [slab(x + .1, y + k / 4 + .05, .8, .13, .0, .004, paint) for k in range(4)]
        elif z == "v": [slab(x + k / 4 + .05, y + .1, .13, .8, .0, .004, paint) for k in range(4)]
        elif not inj(x, y):
            if at(x, y - 1) == G["WALK"] and at(x, y + 1) == G["ROAD"] and x % 2 == 0: slab(x + .1, y + .97, .8, .06, 0, .004, yel)
            if at(x - 1, y) == G["WALK"] and at(x + 1, y) == G["ROAD"] and y % 2 == 0: slab(x + .96, y + .1, .08, .7, 0, .004, yel)
        if not z:
            if cr.get(f"{x + 1},{y}") == "h": slab(x + .86, y, .1, 1, 0, .004, paint)
            if cr.get(f"{x - 1},{y}") == "h": slab(x + .04, y, .1, 1, 0, .004, paint)
for x, y in ((8, 19), (20, 18), (35, 19), (28, 8), (27, 26), (28, 37), (14, 32), (38, 31), (27, 19)):   # manholes and drains
    rod("man", W(x + .5, y + .5, 0), W(x + .5, y + .5, .006), .3, iron, seg=28)
    for k in range(-2, 3): box("ms", (.36, .025, .004), W(x + .5, y + .5, .009)[:1] + (W(x + .5, y + .5)[1] + k * .09, .008), steel, r=0)
# water: a bed, and a rippled skin
wat = mat("water", (.012, .06, .085), .05, coat=1); nt = wat.node_tree; no = nt.nodes.new("ShaderNodeTexNoise"); no.inputs["Scale"].default_value = 1.3; no.inputs["Detail"].default_value = 6; no.inputs["Distortion"].default_value = .6; bp = nt.nodes.new("ShaderNodeBump"); bp.inputs["Strength"].default_value = .55; bp.inputs["Distance"].default_value = .25; ge = nt.nodes.new("ShaderNodeNewGeometry"); mp = nt.nodes.new("ShaderNodeMapping"); mp.inputs["Scale"].default_value = (1, 2.2, 1)
nt.links.new(ge.outputs["Position"], mp.inputs[0]); nt.links.new(mp.outputs[0], no.inputs["Vector"]); nt.links.new(no.outputs[0], bp.inputs["Height"]); nt.links.new(bp.outputs[0], nt.nodes["Principled BSDF"].inputs["Normal"])
slab(47.6, -3, 14, 48, -.5, -.3, wat); slab(20, 39, 3, 2, -.5, -.02, wat)
for i in range(60): ball("st", R(.06, .2), W(R(47.3, 48), R(0, 42), -.1), kerb, scale=(1, 1.2, .5), seg=10)
for i in range(46):   # stones round the pond
    a = i / 46 * 10; p = (20 + a, 39) if a < 3 else (23, 39 + a - 3) if a < 5 else (23 - (a - 5), 41) if a < 8 else (20, 41 - (a - 8)); ball("st", R(.1, .17), W(p[0] + R(-.05, .05), p[1] + R(-.05, .05), .03), kerb, scale=(1, 1.1, .6), seg=10)
for i, (x, y, rz) in enumerate(((20.7, 39.5, .4), (21.6, 40.2, 2.2), (22.2, 39.4, -1))):   # three ducks
    e = empty("duck", W(x, y, 0)); e.rotation_euler = (0, 0, rz); ball("b", .12, (0, 0, .05), white if i else wood, e, (1.5, 1, .8)); ball("h", .06, (.15, 0, .19), mat("mall", hexc("#1f5a3a"), .3) if i else wood, e); rod("bk", (.19, 0, .18), (.26, 0, .17), .02, yel, e, r2=.008)
for x, y, n in runs((G["PLANK"],)): slab(x, y, n, 1, -.12, .1, dock)
for x in (44.1, 45.5, 46.9): 
    for y in (17.1, 21.9): 
        with tall(y + .1): rod("post", W(x, y, -.4), W(x, y, .55), .09, bark); rod("cap", W(x, y, .55), W(x, y, .6), .1, iron)
# grass blades: one square metre, laid over and over
def tuft(seed, n=230):
    r = random.Random(seed); V, F = [], []
    for _ in range(n):
        x, y = r.uniform(-.5, .5), r.uniform(-.5, .5) * SY; a = r.uniform(0, 6.28); h = r.uniform(.05, .13); w = .012; dx, dy = cos(a) * w, sin(a) * w; lx, ly = r.uniform(-.05, .05), r.uniform(-.05, .05); i = len(V)
        V += [(x - dx, y - dy, 0), (x + dx, y + dy, 0), (x + lx, y + ly, h)]; F.append((i, i + 1, i + 2))
    o = mesh("tuft", V, F); finish(o, r.choice(leafm[:1] + leafm[2:3]), smooth=False); o.data.materials.append(leafm[3]); [setattr(f, "material_index", int(r.random() < .35)) for f in o.data.polygons]; o.hide_render = True; return o
tufts = [tuft(s) for s in range(5)]; petals = [mat(f"pet{i}", hexc(c), .5, sss=.2) for i, c in enumerate(("#ffd84a", "#ff6a9c", "#ffffff"))]
flw = []
for i in range(3):
    F = [rod("s", (0, 0, 0), (0, 0, .16), .006, leafm[0])] + [ball("p", .028, (cos(a) * .035, sin(a) * .035, .17), petals[i], scale=(1, 1, .4), seg=8) for a in [k * 2 * pi / 5 for k in range(5)]] + [ball("c", .018, (0, 0, .18), petals[0 if i else 2], seg=8)]
    bpy.context.view_layer.update(); o = solid(F, f"flower{i}"); flw.append(o)
bx = [(b["x"], b["y"], b["w"], b["h"]) for b in m["buildings"]]; inb = lambda x, y: any(a <= x < a + w and b <= y < b + h for a, b, w, h in bx)
for y in range(HT):
    for x in range(WD):
        t = at(x, y)
        if t in (G["GRASS"], G["FLOWERS"], G["TREE"]) and not inb(x, y) and not (12 <= x < 15 and 36 <= y < 39):
            inst("t", rnd.choice(tufts), W(x + .5, y + .5, .05), rnd.choice((0, pi)))
            if t == G["FLOWERS"]: 
                for i in range(rnd.randint(4, 8)): inst("f", flw[rnd.choice((i % 3, x % 3))], W(x + R(.1, .9), y + R(.1, .9), .05), R(0, 6), R(.8, 1.4))
# ---- trees: a trunk, limbs, and a few thousand leaves ----
def tree(seed, shape):
    r = random.Random(seed); parts = [rod("tr", (0, 0, -.1), (0, 0, 1.0), .085, bark, r2=.055, seg=10)]; blobs = []
    for i in range(shape[0]):
        a = i * 2.4 + r.uniform(-.3, .3); d = r.uniform(.15, .42) * shape[1]; z = 1.0 + r.uniform(0, .8) * shape[2]; blobs.append((cos(a) * d, sin(a) * d, z, r.uniform(.26, .4) * shape[1])); parts.append(rod("lb", (0, 0, .6 + r.uniform(0, .3)), blobs[-1][:3], .03, bark, r2=.012, seg=6))
    V, F, I = [], [], []
    for bx_, by, bz, br in blobs:
        for _ in range(int(900 * br / .33)):
            u, v = r.uniform(0, 6.283), r.uniform(-1, 1); q = math.sqrt(1 - v * v); rad = br * r.uniform(.72, 1.08); c = Vector((bx_ + q * cos(u) * rad, by + q * sin(u) * rad, bz + v * rad * .85)); n = Vector((q * cos(u) + r.uniform(-.6, .6), q * sin(u) + r.uniform(-.6, .6), v + r.uniform(-.1, .9))).normalized(); t1 = n.orthogonal().normalized(); t1.rotate(__import__("mathutils").Quaternion(n, r.uniform(0, 6))); t2 = n.cross(t1); s = r.uniform(.035, .06); i = len(V)
            V += [c - t1 * s, c + t2 * s * .5, c + t1 * s, c - t2 * s * .5]; F.append((i, i + 1, i + 2, i + 3)); I.append(min(3, int(r.random() * 3 + (.8 if v > .3 else 0))))
        parts.append(ball("core", br * .8, (bx_, by, bz), leafm[1], seg=12))
    o = mesh("lv", V, F); [o.data.materials.append(l) for l in leafm]; [setattr(f, "material_index", k) for f, k in zip(o.data.polygons, I)]; parts.append(o); bpy.context.view_layer.update(); return solid(parts, f"tree{seed}")
trees = [tree(1, (7, 1.05, .8)), tree(2, (6, .95, 1.1)), tree(3, (8, 1.1, .7)), tree(4, (6, 1.0, 1.0)), tree(5, (7, .9, .9))]
for y in range(HT):
    for x in range(WD):
        if at(x, y) == G["TREE"]:
            with tall(y + .7, "tree"): inst("tree", rnd.choice(trees), W(x + .5 + R(-.08, .08), y + .68, .05), R(0, 6), R(.78, 1.0) * (1.12 if y in (0, 41) or x == 0 else 1))
def leaves(name, x0, x1, y, dy, z, n):
    V, F, I = [], [], []
    for _ in range(n):
        f = rnd.random(); p = Vector((R(x0, x1), y + (dy if f < .6 else R(-dy, dy)) * (-1 if f < .6 else 1), R(.05, z) if f < .6 else z)) + Vector((0, R(-.04, .04), R(-.03, .05))); nn = Vector((R(-.6, .6), -1 if f < .6 else R(-.5, .5), R(-.3, .8) if f < .6 else 1)).normalized(); t1 = nn.orthogonal().normalized(); t2 = nn.cross(t1); s = R(.03, .055); i = len(V); V += [p - t1 * s, p + t2 * s * .6, p + t1 * s, p - t2 * s * .6]; F.append((i, i + 1, i + 2, i + 3)); I.append(rnd.choice((0, 0, 1, 2)))
    o = mesh(name, V, F); [o.data.materials.append(l) for l in leafm]; [setattr(f, "material_index", k) for f, k in zip(o.data.polygons, I)]
hx = [x for x in range(WD) if at(x, 6) == G["HEDGE"]]
with tall(6.85, "hedge"): box("hc", (len(hx) - .1, .62, .8), W(hx[0] + len(hx) / 2, 6.5, .42), leafm[1], r=.1); leaves("hl", hx[0], hx[-1] + 1, W(0, 6.5)[1], .33, .84, 9000)

# ---- buildings ----
class Bld:
    """one building: a front wall whose foot is on the map row under the door, and a roof that ends where the map's does"""
    def __init__(s, b, wall, trim, roof=gravel, inset=.1):
        s.b = b; rh = max(2, round(b["h"] * .42)); s.x0, s.x1 = b["x"] + inset, b["x"] + b["w"] - inset; s.w = s.x1 - s.x0; s.yf = W(0, b["y"] + b["h"] - .12)[1]; s.H = (b["h"] - rh - .12) / UP; s.D = rh * SY - .1; s.cx = (s.x0 + s.x1) / 2; s.dx = b["x"] + b["door"] + .5; s.trim = trim; s.wall = wall; s.sz = s.H - .52 / UP; s.name = b["name"]
        box("body", (s.w, s.D, s.H), (s.cx, s.yf + s.D / 2, s.H / 2), wall, r=.01); box("roof", (s.w - .3, s.D - .3, .04), (s.cx, s.yf + s.D / 2, s.H + .02), roof, r=0)
        box("plinth", (s.w + .08, .1, .22), (s.cx, s.yf - .02, .11), trim, r=.02)
    def parapet(s, h=.22, t=.15, cap=None, over=.04):
        for q in ((s.w, t, h, s.cx, s.yf + t / 2), (s.w, t, h, s.cx, s.yf + s.D - t / 2), (t, s.D, h, s.x0 + t / 2, s.yf + s.D / 2), (t, s.D, h, s.x1 - t / 2, s.yf + s.D / 2)):
            box("par", q[:3], (q[3], q[4], s.H + h / 2), s.wall, r=.01); side = q[0] == t; box("cap", (q[0] + over * 2, q[1] + (over * 2 if not side else -2 * t), .06 - .004 * side), (q[3], q[4], s.H + h + .02), cap or s.trim, r=.015)
    def cornice(s, z=None, steps=3, mt=None):
        z = s.H if z is None else z
        for i in range(steps): box("cor", (s.w + .08 + i * .1, .1 + i * .07, .07), (s.cx, s.yf - .03 - i * .03, z - .18 + i * .07), mt or s.trim, r=.012)
    def win(s, x, z, w, h, lit=None, bars=(1, 1), frame=None, sill=True, arch=False, shade=0, curtain=None):
        fr = frame or s.trim; y = s.yf; lit = rnd.random() < .7 if lit is None else lit; g = rnd.choice(litw) if lit else dkw
        box("pane", (w, .02, h), (x, y - .012, z), g, r=0)
        for a, b_, c, d in ((x - w / 2, z, .06, h + .12), (x + w / 2, z, .06, h + .12), (x, z + h / 2, w + .12, .06), (x, z - h / 2, w + .12, .06)): box("fr", (c, .08, d), (a, y - .035, b_), fr, r=.008)
        for i in range(1, bars[0] + 1): box("mb", (.028, .045, h), (x - w / 2 + w * i / (bars[0] + 1), y - .03, z), fr, r=.004)
        for i in range(1, bars[1] + 1): box("mb", (w, .045, .028), (x, y - .03, z - h / 2 + h * i / (bars[1] + 1)), fr, r=.004)
        if curtain: [box("cu", (w * .24, .015, h * .94), (x + k * w * .37, y - .024, z), curtain, r=0) for k in (-1, 1)]
        if sill: box("sill", (w + .2, .14, .05), (x, y - .06, z - h / 2 - .05), kerb, r=.012)
        if arch: o = rod("arch", (x, y - .06, z + h / 2 - .02), (x, y + .02, z + h / 2 - .02), w / 2 + .05, fr, seg=28); rod("archg", (x, y - .065, z + h / 2 - .02), (x, y, z + h / 2 - .02), w / 2 - .02, g, seg=28)
        if shade: s.awn(x, w + .3, z + h / 2 + .1, shade, .35)
    def row(s, z, w, h, n=None, skip=True, **k):
        n = n or max(1, int(s.w / (w * 1.75))); 
        for i in range(n):
            x = s.x0 + s.w * (i + .5) / n
            if skip and abs(x - s.dx) < .5 + w / 2: continue
            s.win(x, z, w, h, **k)
    def door(s, w=.72, h=1.35, col="#3b2414", fr=None, glassy=False, steps=1, dbl=False):
        d = surf("door" + col, "plank", col, None, .5, scale=1.6); f = fr or s.trim; x, y = s.dx, s.yf; box("dr", (w, .05, h), (x, y - .01, h / 2 + .06), d, r=.01)
        for a in (-1, 1): box("jam", (.09, .12, h + .1), (x + a * (w / 2 + .03), y - .04, h / 2 + .06), f, r=.012)
        box("lin", (w + .24, .14, .1), (x, y - .05, h + .12), f, r=.015); box("lt", (w, .03, .22), (x, y - .025, h - .04), litw[1], r=0)
        if glassy: [box("dg", ((w / 2 - .12) if dbl else w * .6, .02, h * .55), (x + q, y - .04, h * .52), litw[0], r=.01) for q in ((-w / 4, w / 4) if dbl else (0,))]
        elif not dbl: [box("pn", (w * .3, .02, h * .28), (x + a * w * .2, y - .038, h * q), d, r=.012) for a in (-1, 1) for q in (.28, .62)]
        if dbl: box("sp", (.02, .06, h), (x, y - .02, h / 2), black, r=0)
        ball("kn", .03, (x + (.06 if dbl else w * .36), y - .07, h * .48), brass, seg=12)
        for i in range(steps): box("st", (w + .3 + i * .22, .18 + i * .16, .08), (x, y - .1 - i * .08, .13 - i * .06), kerb, r=.015)
        box("mat", (w, .3, .02), (x, y - .32 - steps * .06, .1), rubber, r=.005)
    def awn(s, x, w, z, cols, d=.5, drop=.26):
        a, b_ = cols if isinstance(cols, tuple) else (cols, cols); n = max(3, int(w / .16)); n += 1 - n % 2; y = s.yf
        for i in range(n):
            x0, x1 = x - w / 2 + w * i / n, x - w / 2 + w * (i + 1) / n; mt = mat("aw" + (a if i % 2 else b_), hexc(a if i % 2 else b_), .8)
            o = mesh("aw", [(x0, y, z), (x1, y, z), (x1, y - d, z - drop), (x0, y - d, z - drop), (x0, y - d, z - drop - .1), ((x0 + x1) / 2, y - d, z - drop - .15), (x1, y - d, z - drop - .1)], [(0, 3, 2, 1), (3, 4, 5, 6, 2)]); finish(o, mt, smooth=False, solid=.012)
        for a in (-1, 1): rod("ar", (x + a * w / 2, y, z - drop - .04), (x + a * w / 2, y - d, z - drop - .02), .012, iron, seg=8)
    def sign(s, body, font_mt, board=None, w=None, h=.5, size=.34, bulbs=False, z=None, tubes=True):
        z = s.sz if z is None else z; w = w or s.w - .7; bm_ = board or black
        box("sb", (w, .12, h), (s.cx, s.yf - .1, z), bm_, r=.03)
        for q in (1, -1): box("sbt", (w + .04, .15, .035), (s.cx, s.yf - .1, z + q * h / 2), brass, r=.01)
        t = text("st", body, size, (s.cx, s.yf - .17, z - .01), (pi / 2, 0, 0), font_mt); bpy.context.view_layer.update(); ww = t.dimensions.x
        if ww > w - .3: t.scale = ((w - .3) / ww,) * 3
        e = t.modifiers.new("s", "SOLIDIFY"); e.thickness = .03
        if bulbs:
            n = int(w / .16)
            for i in range(n + 1):
                for q in (1, -1): ball("bu", .032, (s.cx - w / 2 + w * i / n, s.yf - .19, z + q * (h / 2 + .005)), bulb, seg=8)
    def up(s, x, y): return s.x0 + x * s.w, s.yf + y * s.D, s.H + .04   # a place on the roof
    def ac(s, x, y, k=1):
        X, Y, Z = s.up(x, y); box("ac", (.7 * k, .6 * k, .4 * k), (X, Y, Z + .24 * k), steel, r=.03); rod("fan", (X, Y, Z + .44 * k), (X, Y, Z + .47 * k), .22 * k, iron, seg=24)
        for i in range(5): box("sl", (.72 * k, .02, .025), (X, Y - .3 * k, Z + (.1 + i * .065) * k), iron, r=0)
        [rod("f", (X + a * .28 * k, Y + b_ * .22 * k, Z), (X + a * .28 * k, Y + b_ * .22 * k, Z + .06), .02, iron, seg=8) for a in (-1, 1) for b_ in (-1, 1)]
    def vent(s, x, y, h=.35): X, Y, Z = s.up(x, y); rod("v", (X, Y, Z), (X, Y, Z + h), .07, steel, seg=14); rod("vc", (X, Y, Z + h), (X, Y, Z + h + .08), .13, steel, r2=.04, seg=14)
    def chim(s, x, y, mt, h=.7): X, Y, Z = s.up(x, y); box("ch", (.4, .4, h), (X, Y, Z + h / 2), mt, r=.01); box("cc", (.5, .5, .07), (X, Y, Z + h), kerb, r=.015); [rod("cp", (X + a, Y, Z + h), (X + a, Y, Z + h + .18), .06, mat("pot", hexc("#9a4a2c"), .8), seg=12) for a in (-.1, .1)]
    def sky(s, x, y): X, Y, Z = s.up(x, y); box("sf", (.8, .6, .14), (X, Y, Z + .07), steel, r=.02); box("sg", (.7, .5, .03), (X, Y, Z + .15), litw[1], r=.005)
    def pitched(s, mt, rise=.9, over=.18):
        x0, x1, y0, y1, z = s.x0 - over, s.x1 + over, s.yf - over, s.yf + s.D + over, s.H; ym = (y0 + y1) / 2; dz = .1
        o = mesh("pr", [(x0, y0, z), (x1, y0, z), (x1, ym, z + rise), (x0, ym, z + rise), (x0, y1, z), (x1, y1, z)], [(0, 1, 2, 3), (3, 2, 5, 4)]); finish(o, mt, smooth=False, solid=dz)
        o = mesh("gb", [(s.x0, s.yf, z - .1), (s.x0, s.yf + s.D, z - .1), (s.x0, ym, z + rise - .12), (s.x1, s.yf, z - .1), (s.x1, s.yf + s.D, z - .1), (s.x1, ym, z + rise - .12)], [(0, 2, 1), (3, 4, 5)]); finish(o, s.wall, smooth=False); rod("rg", (x0, ym, z + rise + .02), (x1, ym, z + rise + .02), .05, s.trim, seg=10); box("gut", (x1 - x0, .08, .07), (s.cx, y0 - .03, z - .06), s.trim, r=.02); return ym
    def pipe(s, x): rod("dp", (x, s.yf - .06, .1), (x, s.yf - .06, s.H - .1), .035, iron, seg=10)
    def lamp(s, x, z, c=bulb): tube("wl", [(x, s.yf, z), (x, s.yf - .14, z + .06), (x, s.yf - .2, z)], .014, brass); ball("wb", .05, (x, s.yf - .2, z - .04), c, seg=12); LAMPS.append(((x, s.yf - .3, z - .1), 7, "#ffc880"))
LAMPS = []; B = {b["key"]: b for b in m["buildings"]}
T_ = lambda n, c, r=.5: mat(n, hexc(c), r)

def spur():   # a timber saloon with a false front, a porch, and a neon horseshoe
    b = Bld(B["spur"], surf("spurw", "clap", "#8b5a2b", "#4c2f16", .8, wear=.7), T_("spt", "#4a2c14", .6), inset=.15); s = b; s.pitched(surf("shg", "shingle", "#5b2c16", "#37190c", .9, wear=.6), .7)
    box("ff", (s.w + .1, .14, 1.15), (s.cx, s.yf - .02, s.H - .1), s.wall, r=.01); box("ft", (s.w * .5, .14, .35), (s.cx, s.yf - .02, s.H + .6), s.wall, r=.01); box("fc", (s.w * .5 + .16, .24, .07), (s.cx, s.yf - .04, s.H + .8), s.trim, r=.02); [box("fc", (s.w * .25 + .12, .24, .07), (s.cx + a * s.w * .375, s.yf - .04, s.H + .5), s.trim, r=.02) for a in (-1, 1)]
    s.sign("THE RUSTY SPUR", neon("#ff4a34"), surf("spb", "plank", "#2a170b", None, .7), size=.42, bulbs=True, h=.62)
    y1 = s.yf - .62; box("deck", (s.w, .68, .1), (s.cx, s.yf - .33, .1), dock, r=.01); zp = 2.5; o = mesh("pr", [(s.x0 - .1, y1 - .08, zp - .22), (s.x1 + .1, y1 - .08, zp - .22), (s.x1 + .1, s.yf, zp + .06), (s.x0 - .1, s.yf, zp + .06)], [(0, 1, 2, 3)]); finish(o, bpy.data.materials["shg"], smooth=False, solid=.05)
    for i in range(6):
        x = s.x0 + .08 + (s.w - .16) * i / 5
        if abs(x - s.dx) < .55: x += .5
        box("po", (.1, .1, zp - .3), (x, y1, (zp - .2) / 2 + .1), s.trim, r=.012); tube("br", [(x, y1, zp - .55), (x + .1, y1, zp - .38), (x + .22, y1, zp - .3)], .02, s.trim); tube("br", [(x, y1, zp - .55), (x - .1, y1, zp - .38), (x - .22, y1, zp - .3)], .02, s.trim)
    [s.win(x, 1.1, .8, .8, True, (1, 1), curtain=T_("rcur", "#7a1d1d", .9)) for x in (s.x0 + .8, s.x0 + 1.9, s.x1 - .8, s.x1 - 2.0, s.x1 - 3.1)]
    [s.win(x, 3.2, .55, .7, None, (1, 1)) for x in [s.x0 + s.w * (i + .5) / 7 for i in range(7)]]
    s.door(.8, 1.4, "#6a3a1a", dbl=True); [box("bw", (.38, .04, .62), (s.dx + a * .2, s.yf - .07, .95), surf("batw", "clap", "#8a5a30", None, .6, scale=2.4), r=.02) for a in (-1, 1)]
    for x in (s.x0 + 1.3, s.x1 - 1.4): e = empty("br", (x, s.yf - .5, .15)); loft("bar", [(0, .16, .16), (.1, .19, .19), (.25, .2, .2), (.4, .19, .19), (.5, .16, .16)], wood, e, seg=20); [loft("hp", [(z, r, r), (z + .035, r, r)], iron, e, seg=20, cap=False) for z, r in ((.08, .19), (.38, .195))]
    tube("hs", [(s.cx - .3, s.yf - .14, s.H + .32), (s.cx - .34, s.yf - .14, s.H + .62), (s.cx, s.yf - .14, s.H + 1.0), (s.cx + .34, s.yf - .14, s.H + .62), (s.cx + .3, s.yf - .14, s.H + .32)], .035, neon("#ffb03a", 12)); s.chim(.82, .7, surf("brk", "brick", "#8a4a32", "#5a2c1e")); LAMPS.append(((s.cx, y1, 1.7), 26, "#ffb060")); LAMPS.append(((s.cx, s.yf - .9, s.sz), 14, "#ff5030"))
def diner():   # chrome, red stripe, booths in the windows
    b = Bld(B["diner"], mat("dinw", hexc("#e8e2d0"), .3, coat=.6), mat("dint", (.6, .61, .63), .2, 1)); s = b; s.parapet(.18, cap=red)
    for z in (.35, .43, .51): box("st", (s.w + .04, .05, .045), (s.cx, s.yf - .01, z), mat("dst", hexc("#c0392b"), .25, coat=1), r=.01)
    [s.win(x, 1.15, 1.0, .82, True, (0, 0), frame=s.trim) for x in (s.x0 + .7, s.x1 - .7, s.x1 - 1.85)]; s.door(.74, 1.4, "#a01d1d", glassy=True); s.awn(s.cx, s.w - .1, 1.98, ("#c0392b", "#f2ece0"), .55, .22)
    s.sign("MEL'S DINER", neon("#ff3a5c", 11), mat("dsb", hexc("#1b2f3f"), .3, coat=1), size=.42, bulbs=True)
    X, Y, Z = s.up(.8, .3); rod("mg", (X, Y, Z + .3), (X, Y, Z + .85), .26, white, seg=28); tube("mh", [(X + .24, Y, Z + .72), (X + .45, Y, Z + .6), (X + .24, Y, Z + .42)], .045, white); rod("cf", (X, Y, Z + .85), (X, Y, Z + .86), .22, T_("cof", "#2a150a", .2), seg=28); rod("sp", (X, Y, Z), (X, Y, Z + .3), .05, steel); rod("ms", (X, Y, Z + .5), (X, Y, Z + .6), .265, red, seg=28)
    s.ac(.25, .55); s.vent(.5, .7); s.vent(.6, .35, .25); LAMPS.append(((s.cx, s.yf - .7, 1.5), 22, "#ffd8a0")); LAMPS.append(((s.cx, s.yf - .8, s.sz), 9, "#ff4060"))
def store():
    b = Bld(B["store"], surf("stw", "tiles", "#dfe6e9", "#c4ced4", .4, scale=1.4, wear=.35), T_("stt", "#1c4f7a", .4)); s = b; s.parapet(.2, cap=T_("stc", "#2980b9", .4))
    box("bd", (s.w + .06, .06, .16), (s.cx, s.yf - .02, 2.02), T_("stg", "#27ae60", .4), r=.01); [s.win(x, 1.05, 1.15, 1.0, True, (1, 0)) for x in (s.x0 + .8, s.x1 - .8, s.x1 - 2.1)]; s.door(.8, 1.45, "#2d3436", glassy=True, dbl=True)
    for i, (x, c) in enumerate(((s.x0 + .5, "#f1c40f"), (s.x0 + 1.05, "#e74c3c"), (s.x1 - .6, "#ffffff"), (s.x1 - 1.9, "#e67e22"))): box("ps", (.32, .012, .4), (x, s.yf - .035, .95 + (i % 2) * .25), T_("po" + c, c, .7), r=0); [box("pl", (.22, .013, .03), (x, s.yf - .037, .85 + (i % 2) * .25 + k * .08), black, r=0) for k in range(3)]
    s.sign("QUIK-STOP", neon("#3dff8a", 10), mat("ssb", hexc("#10324e"), .3, coat=1), size=.42); s.ac(.3, .5, 1.1); s.ac(.7, .6, .8); box("ice", (.7, .4, .75), (s.x1 - .5, s.yf - .28, .5), white, r=.04); text("ic", "ICE", .24, (s.x1 - .5, s.yf - .49, .6), (pi / 2, 0, 0), T_("icb", "#1c6fae")); LAMPS.append(((s.cx, s.yf - .8, 1.6), 24, "#dff0ff")); LAMPS.append(((s.cx, s.yf - .8, s.sz), 9, "#40ff90"))
def palace():   # cream stone, a colonnade, gilt, and a dome
    cream = surf("pal", "stone", "#efe0b2", "#cbb47c", .6, scale=.8, wear=.3); gilt = mat("gilt", (.86, .58, .16), .22, 1); b = Bld(B["palace"], cream, T_("palt", "#caa75a", .4), surf("pr", "seam", "#8a6a2a", "#5e4618", .4, metal=.5)); s = b; s.parapet(.35, .2, cap=T_("pc", "#f3e6bf", .5)); s.cornice(steps=4, mt=T_("pc", "#f3e6bf"))
    zt = s.sz - .45; n = 6; gap = (s.w - 1.0) / (n - 1); xs = [x for x in (s.x0 + .5 + i * gap for i in range(n)) if abs(x - s.dx) > .75]
    cm = mat("col", hexc("#f4e8c6"), .45, coat=.2)
    for x in xs:
        o = loft("shaft", [(.24, .25, .25), (.3, .22, .22), (1.4, .215, .215), (zt - .3, .18, .18)], cm, None, seg=32, loc=(x, s.yf - .5, 0)); [box("fl", (.012, .02, zt - .7), (x + .2 * sin(a), s.yf - .5 - .2 * cos(a), zt / 2), T_("flu", "#c9b27a", .6), r=0) for a in (-1.1, -.7, -.35, 0, .35, .7, 1.1)]
        box("cb", (.6, .6, .1), (x, s.yf - .5, .15), cm, r=.02); rod("cb2", (x, s.yf - .5, .19), (x, s.yf - .5, .27), .28, cm, seg=30); rod("cap", (x, s.yf - .5, zt - .32), (x, s.yf - .5, zt - .16), .2, gilt, r2=.29, seg=30); box("ab", (.62, .62, .08), (x, s.yf - .5, zt - .12), cm, r=.015)
    box("ent", (s.w + .1, .95, .3), (s.cx, s.yf - .42, zt + .08), cm, r=.02); box("en2", (s.w + .24, 1.05, .08), (s.cx, s.yf - .45, zt + .27), cm, r=.02); [box("dn", (.09, .06, .07), (s.x0 + .1 + i * .2, s.yf - .93, zt + .19), cm, r=.005) for i in range(int(s.w / .2))]
    for a, c in zip(xs, xs[1:]):
        if abs((a + c) / 2 - s.dx) > 1: s.win((a + c) / 2, 1.75, .8, 2.3, True, (1, 3), frame=gilt, curtain=T_("pcur", "#6a1430", .9), arch=True)
    s.door(1.05, 1.9, "#5a1424", fr=gilt, dbl=True, glassy=True, steps=3); t = zt - .02; o = mesh("ped", [(s.dx - 1.25, s.yf - .98, zt + .3), (s.dx + 1.25, s.yf - .98, zt + .3), (s.dx, s.yf - .98, zt + .56), (s.dx - 1.25, s.yf, zt + .3), (s.dx + 1.25, s.yf, zt + .3), (s.dx, s.yf, zt + .56)], [(0, 1, 2), (0, 2, 5, 3), (1, 4, 5, 2)]); finish(o, cm, smooth=False, solid=.05); rod("md", (s.dx, s.yf - 1.04, zt + .4), (s.dx, s.yf - .98, zt + .4), .08, gilt, seg=28)
    box("car", (1.0, 1.0, .015), (s.dx, s.yf - .55, .11), T_("rc", "#8a1024", .95), r=0)
    s.sign("THE GILDED PALACE", glow("palg", "#ffcf6a", 9, 1.2), mat("psb", hexc("#3a0d1c"), .3, coat=.6), size=.46, bulbs=True, h=.66, z=s.sz + .28)
    X, Y, Z = s.up(.5, .52); rod("dr", (X, Y, Z), (X, Y, Z + .5), 1.15, cm, seg=48); [box("dw", (.16, .05, .3), (X + 1.14 * sin(a), Y - 1.14 * cos(a), Z + .26), litw[1], r=.01, rot=(0, 0, a)) for a in [k * pi / 8 - pi / 2 for k in range(9)]]; loft("dome", [(.5, 1.2, 1.2), (.56, 1.2, 1.2), (.75, 1.1, 1.1), (1.0, .88, .88), (1.2, .55, .55), (1.3, .2, .2)], gilt, None, seg=48, loc=(X, Y, Z)); rod("sp", (X, Y, Z + 1.28), (X, Y, Z + 1.9), .05, gilt, r2=.008); [s.sky(a, .5) for a in (.12, .88)]
    for x in (s.x0 + .2, s.dx - .95, s.dx + .95, s.x1 - .2): rod("ur", (x, s.yf - 1.05, .09), (x, s.yf - 1.05, .4), .1, cm, r2=.17, seg=18); ball("bx", .2, (x, s.yf - 1.05, .56), leafm[1], seg=16)
    [LAMPS.append(((x, s.yf - .9, 2.4), 26, "#ffd890")) for x in (s.x0 + 1.2, s.dx, s.x1 - 1.2)]; [LAMPS.append(((x, s.yf - 1.6, s.sz), 20, "#ffd890")) for x in (s.x0 + 2, s.x1 - 2)]; LAMPS.append(((X, Y - 1.8, Z + .3), 30, "#ffcf80"))
def salon():   # black marble and gold, no windows to speak of
    bl = mat("mar", (.014, .013, .015), .12, coat=1, bump=0); gilt = mat("gilt", (.86, .58, .16), .22, 1); b = Bld(B["salon"], bl, gilt); s = b; s.parapet(.25, cap=gilt); [box("fn", (.05, .06, s.H - .9), (s.x0 + s.w * i / 8, s.yf - .02, (s.H - .9) / 2 + .1), gilt, r=.008) for i in range(9) if abs(s.x0 + s.w * i / 8 - s.dx) > .6]
    [s.win(x, 1.9, .34, 1.3, True, (0, 2), frame=gilt, sill=False) for x in (s.x0 + .85, s.x1 - .85)]; s.door(.95, 1.85, "#2a0d14", fr=gilt, dbl=True, steps=2); o = mesh("cano", [(s.dx - .8, s.yf, 2.3), (s.dx + .8, s.yf, 2.3), (s.dx + .8, s.yf - .9, 2.1), (s.dx - .8, s.yf - .9, 2.1)], [(0, 3, 2, 1)]); finish(o, T_("cn", "#3a0a14", .8), solid=.12)
    [rod("cp", (s.dx + a * .72, s.yf - .85, .09), (s.dx + a * .72, s.yf - .85, 2.05), .03, gilt, seg=12) for a in (-1, 1)]; s.sign("MONTE ROYALE", glow("salg", "#ffc860", 8, 1.0), bl, size=.36, h=.55); X, Y, Z = s.up(.5, .55); o = mesh("pyr", [(X - .8, Y - .8, Z), (X + .8, Y - .8, Z), (X + .8, Y + .8, Z), (X - .8, Y + .8, Z), (X, Y, Z + 1.0)], [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4)]); finish(o, litw[1], smooth=False); [rod("pe", (X + a, Y + c, Z), (X, Y, Z + 1.0), .03, gilt, seg=8) for a in (-.8, .8) for c in (-.8, .8)]
    LAMPS.append(((s.dx, s.yf - .6, 1.9), 16, "#ffc060")); LAMPS.append(((s.cx, s.yf - .9, s.sz), 9, "#ffc060")); [LAMPS.append(((s.cx + a * 1.9, s.yf - .5, .4), 5, "#ffb050")) for a in (-1, 1)]
def motel():
    b = Bld(B["motel"], surf("mow", "stucco", "#e4c99a", "#b89a68", .9), T_("mot", "#3f7f84", .5)); s = b; s.pitched(surf("mor", "shingle", "#5f7284", "#3d4c5a", .85), .5); z2 = 1.98
    box("gal", (s.w, .75, .09), (s.cx, s.yf - .36, z2), kerb, r=.01); [rod("rl", (s.x0, s.yf - .7, z2 + q), (s.x1, s.yf - .7, z2 + q), .018, s.trim, seg=8) for q in (.2, .36, .52)]; [rod("rp", (x, s.yf - .7, .1), (x, s.yf - .7, s.H - .1), .035, s.trim, seg=10) for x in (s.x0 + .05, s.x0 + s.w * .3, s.x0 + s.w * .7, s.x1 - .05)]
    for fl in (0, z2):
        for i in range(4):
            x = s.x0 + s.w * (i + .5) / 4
            if fl == 0 and abs(x - s.dx) < .9: continue
            box("rd", (.5, .04, 1.2), (x - .42, s.yf - .01, fl + .7), T_("rdo", "#c0563a", .5), r=.01); ball("rk", .025, (x - .24, s.yf - .05, fl + .65), brass, seg=8); s.win(x + .3, fl + .85, .55, .6, None, (0, 0), curtain=T_("mcur", "#d8a050", .9), sill=False); s.lamp(x - .05, fl + 1.35)
    s.door(.78, 1.4, "#2f6468", glassy=True); s.sign("STARLITE MOTEL", neon("#ff5fa2", 11), mat("msb", hexc("#14243c"), .3, coat=1), size=.4, z=s.sz + .1); o = [(s.x1 - .55 + (.42 if k % 2 == 0 else .18) * sin(k * pi / 5), s.yf - .3, s.H + .62 + (.42 if k % 2 == 0 else .18) * cos(k * pi / 5)) for k in range(10)]
    for a, c in zip(o, o[1:] + o[:1]): rod("star", a, c, .028, neon("#ffe45a", 13), seg=8)
    rod("sp", (s.x1 - .55, s.yf - .26, s.H - .3), (s.x1 - .55, s.yf - .26, s.H + .2), .03, steel); LAMPS.append(((s.cx, s.yf - .7, s.sz), 12, "#ff5fa2")); LAMPS.append(((s.dx, s.yf - .5, 1.6), 10, "#ffd8a0"))
def pawn():
    b = Bld(B["pawn"], surf("pw", "brick", "#8d7a66", "#5c4c3e", .9, wear=.6), T_("pwt", "#2d2d2d", .5)); s = b; s.parapet(.25, cap=kerb); s.cornice(mt=kerb); [s.win(x, 1.05, 1.2, 1.0, True, (0, 0)) for x in (s.x0 + .85, s.x1 - .8, s.x1 - 2.15)]
    for x in (s.x0 + .85, s.x1 - .8, s.x1 - 2.15): [rod("bar", (x - .55 + i * .157, s.yf - .08, .55), (x - .55 + i * .157, s.yf - .08, 1.55), .012, iron, seg=6) for i in range(8)]; [rod("bh", (x - .6, s.yf - .08, z), (x + .6, s.yf - .08, z), .012, iron, seg=6) for z in (.75, 1.35)]
    s.door(.78, 1.4, "#3a2a20"); s.awn(s.dx, 1.2, 1.85, ("#8a6a10", "#e0b83a"), .5); s.sign("VINNIE'S PAWN & LOAN", neon("#ffd23a", 9), black, size=.34)
    x = s.x1 - .35; rod("ba", (x, s.yf, 2.45), (x, s.yf - .75, 2.45), .03, iron); [ball("pb", .15, (x, s.yf - .45 + q, 2.45 - h), brass, seg=24) for q, h in ((-.2, .22), (.2, .22), (0, .5))]; [rod("pc", (x, s.yf - .45 + q, 2.45), (x, s.yf - .45 + q, 2.3), .01, iron, seg=6) for q in (-.2, .2)]
    s.chim(.15, .6, bpy.data.materials["pw"], .55); s.ac(.6, .5); s.vent(.85, .4); s.pipe(s.x0 + .1); LAMPS.append(((s.cx, s.yf - .8, 1.6), 18, "#ffcf80")); LAMPS.append(((s.cx, s.yf - .8, s.sz), 8, "#ffd23a"))
def shop():
    b = Bld(B["shop"], surf("shw", "stucco", "#f0dfc8", "#c9b294", .85, wear=.4), T_("sht", "#0e5e4e", .4)); s = b; s.parapet(.3, cap=s.trim); s.cornice(); [s.win(x, 1.1, 1.35, 1.15, True, (0, 0), frame=s.trim) for x in (s.x0 + .95, s.x1 - .95, s.x1 - 2.5)]
    for x in (s.x0 + .95, s.x1 - .95, s.x1 - 2.5):   # somebody in every window, better dressed than you
        for q, c in ((-.32, "#1c2740"), (.3, "#7a1d2a")): loft("man", [(.52, .13, .08), (.8, .1, .07), (1.08, .17, .085), (1.18, .13, .07), (1.24, .04, .04), (1.3, .045, .045)], T_("cl" + c, c, .7), None, seg=20, loc=(x + q, s.yf - .06, 0)); ball("mh", .075, (x + q, s.yf - .07, 1.4), white, scale=(.85, .9, 1.1), seg=14)
    s.awn(s.x0 + .95, 1.6, 2.02, ("#16a085", "#f3ead8")); s.awn(s.x1 - 1.72, 3.1, 2.02, ("#16a085", "#f3ead8")); s.door(.82, 1.45, "#0e5e4e", glassy=True); [s.win(s.x0 + s.w * (i + .5) / 6, 2.62, .5, .5, None, (1, 0)) for i in range(6)]
    s.sign("LUCKY STRIKE OUTFITTERS", neon("#ffa63a", 9), mat("shb", hexc("#0b3a30"), .3, coat=1), size=.4, z=s.sz + .1); X, Y, Z = s.up(.22, .35); [tube("cv", [(X + cos(a) * .05, Y, Z + .6 + sin(a) * .05), (X + cos(a + .55) * .36, Y, Z + .6 + sin(a + .55) * .36), (X + cos(a) * .3, Y, Z + .6 + sin(a) * .3), (X + cos(a - .55) * .36, Y, Z + .6 + sin(a - .55) * .36)], .03, neon("#3dff8a", 10), cyclic=True) for a in (pi / 4, 3 * pi / 4, 5 * pi / 4, 7 * pi / 4)]
    rod("cs", (X, Y, Z), (X, Y, Z + .6), .03, steel); s.ac(.7, .5, 1.1); s.sky(.45, .55); LAMPS.append(((s.cx, s.yf - .9, 1.7), 26, "#ffe0b0")); LAMPS.append(((s.cx, s.yf - .8, s.sz), 9, "#ffa63a"))
def grand():
    st = surf("grw", "stone", "#cfcabf", "#9c968a", .75, scale=1.0, wear=.45); gilt = mat("gilt", (.86, .58, .16), .22, 1); b = Bld(B["grand"], st, T_("grt", "#e8e2d2", .5)); s = b; s.parapet(.4, .18, cap=s.trim); s.cornice(steps=4); box("bnd", (s.w + .1, .1, .1), (s.cx, s.yf - .03, 2.1), s.trim, r=.02)
    [s.win(x, 1.1, .62, 1.05, True, (1, 1), curtain=T_("gcur", "#7a5a2a", .9), arch=True) for x in (s.x0 + .7, s.x0 + 1.75, s.x1 - .7, s.x1 - 1.75)]; [s.win(s.x0 + s.w * (i + .5) / 6, 2.95, .5, .78, None, (1, 1), curtain=white) for i in range(6)]
    [box("bal", (.8, .28, .06), (s.x0 + s.w * (i + .5) / 6, s.yf - .14, 2.46), s.trim, r=.01) for i in (1, 4)]; [rod("br", (s.x0 + s.w * (i + .5) / 6 + a * .09, s.yf - .26, 2.48), (s.x0 + s.w * (i + .5) / 6 + a * .09, s.yf - .26, 2.72), .01, iron, seg=6) for i in (1, 4) for a in range(-4, 5)]; [box("bt", (.8, .03, .03), (s.x0 + s.w * (i + .5) / 6, s.yf - .26, 2.73), iron, r=.005) for i in (1, 4)]
    s.door(.95, 1.55, "#5a3a14", fr=gilt, dbl=True, glassy=True, steps=2); box("cn", (1.5, .95, .14), (s.dx, s.yf - .5, 1.95), T_("gcn", "#5e1022", .6), r=.02); box("cng", (1.54, .99, .03), (s.dx, s.yf - .5, 1.9), gilt, r=.005); [ball("cb", .025, (s.dx - .7 + i * .1, s.yf - 1.0, 1.95), bulb, seg=8) for i in range(15)]; [rod("cp", (s.dx + a * .68, s.yf - .92, .09), (s.dx + a * .68, s.yf - .92, 1.88), .03, gilt, seg=12) for a in (-1, 1)]
    s.sign("GRAND HOTEL", glow("grg", "#ffd98a", 8, 1.1), T_("gsb", "#23303c", .4), size=.4); X, Y, Z = s.up(.8, .5); [rod("fp", (X, Y, Z), (X, Y, Z + 1.3), .02, steel)]; o = mesh("fl", [(X, Y, Z + 1.28), (X + .3, Y - .03, Z + 1.24), (X + .62, Y + .02, Z + 1.27), (X + .62, Y + .02, Z + .92), (X + .3, Y - .03, Z + .89), (X, Y, Z + .93)], [(0, 1, 4, 5), (1, 2, 3, 4)]); finish(o, red, solid=.006); s.ac(.25, .45, 1.2); s.sky(.52, .5); s.vent(.65, .3); LAMPS.append(((s.dx, s.yf - .7, 1.7), 20, "#ffd890")); LAMPS.append(((s.cx, s.yf - .9, s.sz), 9, "#ffd890"))
def apts():
    b = Bld(B["apts"], surf("apw", "brick", "#a06a50", "#6a3f2e", .9, wear=.5), T_("apt", "#3e2723", .6)); s = b; s.parapet(.35, cap=kerb); s.cornice(mt=kerb); [s.win(x, z, .56, .74, None, (0, 1), sill=True) for z in (1.15, 2.4) for x in (s.x0 + .55, s.x0 + 1.5, s.x1 - .55, s.x1 - 1.5) if z > 2 or abs(x - s.dx) > .8]; s.door(.78, 1.4, "#2a3a2c", steps=2)
    fx = s.x1 - 1.0
    for z in (1.85, 3.0): box("fe", (1.7, .5, .03), (fx, s.yf - .27, z), iron, r=.004); [rod("fr", (fx - .82 + i * .137, s.yf - .5, z), (fx - .82 + i * .137, s.yf - .5, z + .36), .008, iron, seg=6) for i in range(13)]; rod("fh", (fx - .84, s.yf - .5, z + .37), (fx + .84, s.yf - .5, z + .37), .012, iron, seg=6)
    for q in (0, .16): rod("la", (fx - .5 + q * 0, s.yf - .3 - q, 1.87), (fx + .4, s.yf - .3 - q, 3.0), .014, iron, seg=6)
    [rod("lr", (fx - .5 + .9 * i / 8, s.yf - .3, 1.87 + 1.13 * i / 8), (fx - .5 + .9 * i / 8, s.yf - .46, 1.87 + 1.13 * i / 8), .01, iron, seg=6) for i in range(9)]
    s.sign("DOWNTOWN APARTMENTS", glow("aptg", "#fff0d0", 5, 1.0), T_("asb", "#1f1a18", .5), size=.28, h=.4); X, Y, Z = s.up(.3, .5); [rod("wl", (X + a * .32, Y + c * .32, Z), (X + a * .32, Y + c * .32, Z + .5), .03, iron, seg=8) for a in (-1, 1) for c in (-1, 1)]; loft("wt", [(.5, .46, .46), (1.25, .44, .44)], surf("wtw", "plank", "#6e5136", None, .85, scale=2), None, seg=32, loc=(X, Y, Z)); rod("wr", (X, Y, Z + 1.24), (X, Y, Z + 1.62), .52, T_("wtr", "#3a3f44", .5), r2=.02, seg=32); [loft("wh", [(z, .468, .468), (z + .03, .467, .467)], iron, None, seg=32, cap=False, loc=(X, Y, Z)) for z in (.62, .85, 1.08)]
    s.vent(.75, .4); s.ac(.75, .7, .7); s.pipe(s.x0 + .08); s.lamp(s.dx + .65, 1.6); [box("tr", (.3, .3, .5), (s.x0 + .3 + i * .36, s.yf - .3, .34), T_("bin", "#2f4a3a", .5), r=.04) for i in range(2)]
def steak():
    b = Bld(B["steak"], surf("stk", "brick", "#4e332c", "#2a1a16", .85, wear=.4), T_("stkt", "#16110e", .4)); s = b; gilt = mat("gilt", (.86, .58, .16), .22, 1); s.parapet(.22, cap=gilt); [s.win(x, 1.1, .95, .95, True, (2, 1), curtain=T_("scur", "#6a1a14", .9)) for x in (s.x0 + .75, s.x1 - .75, s.x1 - 1.95)]; s.door(.8, 1.45, "#5a1a12", fr=gilt); s.awn(s.cx, s.w - .2, 2.0, ("#5a1210", "#5a1210"), .6, .28)
    s.sign("PRIME CUT", neon("#ff8a34", 11), black, size=.44, bulbs=True); s.chim(.2, .55, bpy.data.materials["stk"], .6); s.ac(.65, .55); X, Y, Z = s.up(.45, .3); e = empty("bull", (X, Y, Z + .4)); [tube("horn", [(0, 0, .3), (a * .35, 0, .32), (a * .6, 0, .62)], .05, white, e) for a in (-1, 1)]; ball("hd", .22, (0, 0, .25), T_("bh", "#7a2a1a", .5), e, (1, .7, 1.2)); ball("sn", .12, (0, -.1, .02), T_("bh", "#7a2a1a", .5), e, (1.1, .8, .8)); rod("bp", (0, 0, -.4), (0, 0, .1), .04, steel, e)
    [LAMPS.append(((x, s.yf - .5, 1.5), 9, "#ffb060")) for x in (s.x0 + .9, s.dx, s.x1 - 1.0)]; LAMPS.append(((s.cx, s.yf - .8, s.sz), 9, "#ff8a34")); [rod("ub", (x, s.yf - .5, .09), (x, s.yf - .5, .42), .12, black, r2=.16, seg=16) for x in (s.dx - .7, s.dx + .7)]; [ball("tb", .22, (x, s.yf - .5, .62), leafm[1], seg=16, scale=(1, 1, 1.2)) for x in (s.dx - .7, s.dx + .7)]
for f in (spur, diner, store, palace, salon, motel, pawn, shop, grand, apts, steak): f()

# ---- the riverboat ----
def boat(p):
    x0, y0, w, h = p["x"] + .35, p["y"] + 1.0, p["w"] - .7, p["h"] - 1.6; cx, cy = x0 + w / 2, y0 + h / 2; X, Y, _ = W(cx, cy); L = h * SY; wh = mat("bw", (.82, .8, .74), .35, coat=.4); gilt = mat("gilt", (.86, .58, .16), .22, 1); dk = surf("bdeck", "plank", "#a07a4e", "#6e5230", .6, scale=1.4)
    def hull(z, a, b_, off=0): # rounded bow to the north
        return [(X + sx * a * w / 2, Y + yy * L / 2 * b_ + off, z) for sx, yy in ((-1, -1), (1, -1), (1, .55), (.86, .78), (.5, .94), (0, 1), (-.5, .94), (-.86, .78), (-1, .55))]
    def slabm(z0, z1, a, b_, mt, a1=None): V = hull(z0, a, b_) + hull(z1, a1 or a, b_); n = 9; o = mesh("hl", V, [tuple(range(n, 2 * n)), tuple(reversed(range(n)))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]); return finish(o, mt, smooth=False, bevel=.02)
    slabm(-.5, .05, .94, .97, red, .98); slabm(.05, .34, .98, .985, wh, 1.0); slabm(.34, .4, 1.0, 1.0, dk)
    for k, (z, a, L1, hh) in enumerate(((.4, .74, .74, 1.0), (1.48, .62, .64, .95))):
        yy = Y - .1; box("cab", (w * a, L * L1, hh), (X, yy, z + hh / 2), wh, r=.03); box("dk", (w * (a + .2), L * (L1 + .12), .07), (X, yy, z + hh + .03), dk if k == 0 else wh, r=.02); box("dg", (w * (a + .205), L * (L1 + .122), .03), (X, yy, z + hh + .07), gilt if k else wh, r=.01)
        [box("w", (.02, .34, .42), (X - w * a / 2 - .005, yy - L * L1 / 2 + .5 + i * .7, z + .55), litw[i % 4], r=.004) for i in range(int(L * L1 / .7))]; [box("wf", (.3, .02, .42), (X - w * a / 2 + .5 + i * .62, yy - L * L1 / 2 - .005, z + .52), litw[i % 4], r=.004) for i in range(int(w * a / .62))]
        for i in range(int(w * (a + .2) / .42) + 1): px = X - w * (a + .2) / 2 + .06 + i * .42; py = yy - L * (L1 + .12) / 2 + .06; rod("cl", (px, py, z), (px, py, z + hh), .028, wh, seg=10); rod("rl", (px, py, z + .3), (min(px + .42, X + w * (a + .2) / 2), py, z + .3), .012, wh, seg=6)
        for i in range(int(L * (L1 + .12) / .55) + 1): px = X - w * (a + .2) / 2 + .06; py = yy - L * (L1 + .12) / 2 + .06 + i * .55; rod("cl", (px, py, z), (px, py, z + hh), .028, wh, seg=10); ball("lb", .035, (px, py, z + hh - .08), bulb, seg=8)
        [ball("lb", .035, (X - w * (a + .2) / 2 + .1 + i * .21, yy - L * (L1 + .12) / 2, z + hh + .03), bulb, seg=8) for i in range(int(w * (a + .2) / .21))]
    zt = 2.55; box("ph", (1.5, 1.7, .8), (X, Y + 1.7, zt + .4), wh, r=.03); box("pr", (1.9, 2.1, .1), (X, Y + 1.7, zt + .85), red, r=.03); [box("pw", (.36, .02, .4), (X - .48 + i * .48, Y + .845, zt + .48), litw[i], r=.004) for i in range(3)]; ball("pf", .1, (X, Y + 1.7, zt + 1.0), gilt)
    for a in (-1, 1):   # two tall funnels with gilt crowns
        fx = X + a * .95; fy = Y + 3.4; rod("fu", (fx, fy, zt - .2), (fx, fy, zt + 2.0), .2, black, seg=28); rod("fb", (fx, fy, zt + 1.55), (fx, fy, zt + 1.63), .22, gilt, seg=28); rod("fc", (fx, fy, zt + 2.0), (fx, fy, zt + 2.22), .22, gilt, r2=.33, seg=28); rod("fi", (fx, fy, zt + 2.22), (fx, fy, zt + 2.225), .26, black, seg=28); rod("fs", (fx, fy, zt + 1.2), (fx, fy - 2, zt), .008, iron, seg=6)
    rod("fx", (X - .95, Y + 3.4, zt + 1.3), (X + .95, Y + 3.4, zt + 1.3), .02, iron, seg=6)
    yy = Y - L / 2 - .35; R_ = .95   # the paddle wheel at the stern
    for a in (-1, -.33, .33, 1): px = X + a * w * .36; loft("wr", [(-.03, R_, R_), (.03, R_, R_)], red, None, seg=36, cap=False, solid=.06).rotation_euler = (0, pi / 2, 0); bpy.context.scene.collection.objects[-1].location = (px, yy, .45); [rod("sk", (px, yy, .45), (px, yy + R_ * cos(k * pi / 6), .45 + R_ * sin(k * pi / 6)), .022, red, seg=6) for k in range(12)]
    for k in range(12): a = k * pi / 6; box("pd", (w * .76, .05, .3), (X, yy + (R_ - .12) * cos(a), .45 + (R_ - .12) * sin(a)), red, r=.01, rot=(a - pi / 2, 0, 0))
    rod("ax", (X - w * .4, yy, .45), (X + w * .4, yy, .45), .07, iron)
    n = int(w * .8); t = box("nb", (w * .82, .1, .62), (X, Y - L * .33 - .12, 2.95), mat("nbm", hexc("#6a0c1c"), .3, coat=.6), r=.03); text("nt", "LUCKY LOU'S", .42, (X, Y - L * .33 - .18, 2.95), (pi / 2, 0, 0), glow("loug", "#ffdb80", 9, 1.4)); [ball("nl", .035, (X - w * .41 + i * w * .82 / 26, Y - L * .33 - .18, 2.95 + q * .31), bulb, seg=8) for i in range(27) for q in (-1, 1)]
    gx, gy, _ = W(47.5, 19.5); box("gp", (1.9, .8, .06), (gx + .15, gy, .22), dock, r=.01, rot=(0, -.09, 0)); [rod("gr", (gx - .75, gy + q * .4, .55), (gx + 1.0, gy + q * .4, .72), .02, gilt, seg=8) for q in (-1, 1)]; [rod("gs", (gx - .75 + i * .85, gy + q * .4, .1), (gx - .75 + i * .85, gy + q * .4, .58 + i * .07), .02, gilt, seg=8) for q in (-1, 1) for i in range(3)]
    [LAMPS.append(((X - w * .5 - .3, Y - L * .4 + i * 2.4, 1.2), 14, "#ffd090")) for i in range(5)]; [LAMPS.append(((X + a, Y - L / 2 - 1.2, 1.6), 22, "#ffd090")) for a in (-1.6, 1.6)]; LAMPS.append(((X, Y - L * .33 - 1.2, 3.0), 16, "#ffd090"))
# ---- street furniture ----
def lamp(x, y):
    X, Y, _ = W(x + .5, y + .82); rod("lb", (X, Y, .08), (X, Y, .3), .1, iron, r2=.05, seg=14); rod("lp", (X, Y, .25), (X, Y, 1.55), .032, iron, seg=10); tube("la", [(X - .13, Y, 1.42), (X, Y, 1.5), (X + .13, Y, 1.42)], .014, iron); loft("lg", [(1.56, .05, .05), (1.62, .11, .11), (1.84, .14, .14)], glow("lampg", "#ffd894", 30, .3), None, seg=6, loc=(X, Y, 0), smooth=False); rod("lt", (X, Y, 1.84), (X, Y, 2.0), .17, iron, r2=.02, seg=6); ball("lf", .03, (X, Y, 2.02), iron, seg=8); LAMPS.append(((X, Y - .05, 1.5), 34, "#ffcc80"))
def bench(x, y):
    X, Y, _ = W(x + .5, y + .7); [box("sl", (.95, .07, .03), (X, Y - .12 + i * .09, .42), wood, r=.008) for i in range(4)]; [box("bk", (.95, .025, .08), (X, Y + .22, .52 + i * .11), wood, r=.008) for i in range(3)]; [tube("bl", [(X + a * .4, Y - .16, .06), (X + a * .4, Y - .14, .42), (X + a * .4, Y + .16, .42), (X + a * .4, Y + .24, .8)], .022, iron) for a in (-1, 1)]; [rod("bl", (X + a * .4, Y + .2, .06), (X + a * .4, Y + .17, .42), .022, iron, seg=8) for a in (-1, 1)]
def fountain(x, y):
    X, Y, _ = W(x + 1.5, y + 1.55); st = surf("fst", "stone", "#b8b2a6", "#8a8478", .7, scale=2); K = SY * .85
    o = loft("fb", [(.05, 1.36, 1.36), (.4, 1.36, 1.36), (.46, 1.42, 1.42), (.54, 1.42, 1.42), (.54, 1.2, 1.2), (.3, 1.18, 1.18)], st, None, seg=56, cap=False, loc=(X, Y, 0)); o.scale = (1, K, 1); o = rod("fw", (X, Y, .3), (X, Y, .44), 1.2, wat, seg=56); o.scale = (1, K, 1)
    loft("fs", [(.3, .3, .3), (.5, .16, .16), (.95, .12, .12), (1.05, .2, .2), (1.1, .62, .62), (1.2, .7, .7), (1.2, .6, .6), (1.12, .3, .3)], st, None, seg=40, loc=(X, Y, 0)); loft("f2", [(1.12, .1, .1), (1.55, .07, .07), (1.62, .28, .28), (1.7, .34, .34), (1.68, .2, .2)], st, None, seg=32, loc=(X, Y, 0)); ball("fp", .1, (X, Y, 1.78), st)
    jet = mat("jet", (.8, .9, .95), .15, alpha=.5)
    for k in range(18): a = k * pi / 9; r0, r1 = .62, .92; tube("j", [(X + r0 * cos(a), Y + r0 * sin(a), 1.2), (X + (r0 + .16) * cos(a), Y + (r0 + .16) * sin(a), 1.1), (X + r1 * cos(a), Y + r1 * sin(a), .46)], .013, jet)
    for k in range(10): a = k * pi / 5; tube("j", [(X + .3 * cos(a), Y + .3 * sin(a), 1.7), (X + .42 * cos(a), Y + .42 * sin(a), 1.6), (X + .5 * cos(a), Y + .5 * sin(a), 1.2)], .011, jet)
    LAMPS.append(((X, Y - .9, .9), 9, "#a0d8ff"))
def signpost(x, y, body): X, Y, _ = W(x + .5, y + .8); rod("sp", (X, Y, .05), (X, Y, 1.2), .045, dark, seg=10); box("sb", (.98, .06, .42), (X, Y - .06, 1.0), surf("spb2", "clap", "#8a5a30", "#5a3a1c", .7, scale=1.6), r=.02); t = text("s", body, .19, (X, Y - .1, 1.0), (pi / 2, 0, 0), mat("cream", (.8, .72, .52), .6)); t.scale = (.92,) * 3; ball("sf", .06, (X, Y, 1.24), dark)
def easel(x, y): X, Y, _ = W(x + .5, y + .8); [rod("e", (X + a * .3, Y - .05, .05), (X + a * .22, Y + .1, 1.0), .022, wood, seg=8) for a in (-1, 1)]; box("ef", (.62, .05, .72), (X, Y, .62), dark, r=.012, rot=(-.15, 0, 0)); box("es", (.54, .055, .64), (X, Y - .004, .62), mat("slate", (.018, .022, .02), .8), r=.004, rot=(-.15, 0, 0)); [box("ec", (.4 - (i % 3) * .08, .003, .022), (X - (i % 3) * .03, Y - .038 + (.62 - (.86 - i * .09)) * -.15, .86 - i * .09), white, r=0, rot=(-.15, 0, 0)) for i in range(6)]
def phonebox(x, y):
    X, Y, _ = W(x + .5, y + .72); [box("pp", (.07, .07, 1.75), (X + a * .36, Y + c * .3, .95), red, r=.015) for a in (-1, 1) for c in (-1, 1)]; box("pt", (.82, .72, .14), (X, Y, 1.86), red, r=.03); loft("pd", [(1.92, .38, .34, 0, 0, 5), (2.02, .28, .24, 0, 0, 4), (2.07, .1, .08)], red, None, seg=28, loc=(X, Y, 0)); box("pb", (.82, .72, .08), (X, Y, .1), black, r=.01); box("pg", (.66, .02, 1.5), (X, Y - .3, .95), glow("phg", "#dff0ff", 3, .1), r=0); [box("pm", (.66, .03, .025), (X, Y - .315, .35 + i * .2), red, r=.003) for i in range(8)]; [box("pm", (.025, .03, 1.5), (X + a * .15, Y - .315, .95), red, r=.003) for a in (-1, 1)]; box("ps", (.6, .02, .1), (X, Y - .37, 1.86), white, r=0); text("pn", "TELEPHONE", .1, (X, Y - .385, 1.86), (pi / 2, 0, 0), black); LAMPS.append(((X, Y - .5, 1.3), 6, "#dff0ff"))
def atm(x, y): X, Y, _ = W(x + .5, y + .75); box("a", (.72, .5, 1.3), (X, Y, .74), mat("atm", hexc("#31566b"), .35, coat=.5), r=.05); box("s", (.46, .02, .3), (X, Y - .255, 1.05), glow("atms", "#74e4ff", 4, .8), r=.01); box("k", (.36, .16, .05), (X, Y - .3, .8), steel, r=.01, rot=(.4, 0, 0)); box("t", (.76, .54, .2), (X, Y, 1.42), mat("atmt", hexc("#e8b830"), .4), r=.03); text("tt", "ATM", .17, (X, Y - .28, 1.42), (pi / 2, 0, 0), black); LAMPS.append(((X, Y - .5, 1.1), 4, "#74e4ff"))
def news(x, y):
    X, Y, _ = W(x + .5, y + .75); box("n", (.95, .4, .85), (X, Y + .05, .5), wood, r=.02); [box("p", (.26, .02, .3), (X - .3 + i * .3, Y - .16, .72), T_(f"nw{i}", c, .8), r=0, rot=(-.15, 0, 0)) for i, c in enumerate(("#e9e4d6", "#ffe082", "#cfe6f2"))]; [box("pl", (.2, .021, .06), (X - .3 + i * .3, Y - .168, .81), black, r=0, rot=(-.15, 0, 0)) for i in range(3)]; [box("st", (.26, .24, .09 + i * .02), (X - .3 + i * .3, Y - .1, .3), T_("nws", "#dcd6c6", .9), r=.01) for i in range(3)]; o = mesh("rf", [(X - .55, Y - .35, 1.15), (X + .55, Y - .35, 1.15), (X + .55, Y + .25, 1.32), (X - .55, Y + .25, 1.32)], [(0, 1, 2, 3)]); finish(o, T_("nwr", "#1f5a3a", .8), solid=.03); [rod("np", (X + a * .46, Y - .15, .1), (X + a * .46, Y - .15, 1.2), .02, iron, seg=8) for a in (-1, 1)]
def car(x, y, col, w=2, h=2):
    X, Y, _ = W(x + w / 2, y + 1.25); p = mat("cp" + col, hexc(col), .25, coat=1); e = empty("car", (X, Y, 0)); L = .94
    prof = [(-L, .34), (-L * .98, .52), (-.6, .6), (-.36, .92), (.28, .95), (.56, .62), (L * .95, .57), (L, .38)]; V = []; 
    for q in (-.4, .4): V += [(a, q * (.86 if z > .7 else 1), z) for a, z in prof] + [(L * .97, q, .22), (-L * .97, q, .22)]
    n = 10; o = mesh("cb", V, [tuple(range(n)), tuple(reversed(range(n, 2 * n)))] + [(i, n + i, n + (i + 1) % n, (i + 1) % n) for i in range(n)], e); bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free(); finish(o, p, bevel=.05, bseg=4, angle=20)
    for a0, a1 in ((-.5, -.08), (-.02, .4)): box("cw", (a1 - a0, .02, .22), ((a0 + a1) / 2, -.385, .765), dkw, e, r=.02)
    box("cw", (.03, .6, .26), (.43, 0, .77), dkw, e, r=.01, rot=(0, -.68, 0)); box("ch", (.36, .012, .02), (0, -.41, .56), steel, e, r=.004); box("bp", (.06, .84, .08), (L + .01, 0, .3), steel, e, r=.02); box("bp", (.06, .84, .08), (-L - .01, 0, .3), steel, e, r=.02)
    for a in (-.58, .58): 
        for c in (-1, 1): rod("wh", (a, c * .3, .2), (a, c * .43, .2), .2, rubber, e, seg=24); rod("hb", (a, c * .43, .2), (a, c * .44, .2), .11, steel, e, seg=18)
    ball("hl", .06, (L, -.28, .46), white, e, (.4, 1, 1), seg=12); ball("hl", .06, (L, .28, .46), white, e, (.4, 1, 1), seg=12); box("tk", (.12, .01, .08), (.62, -.43, .75), T_("tkt", "#f2e27a", .8), e, r=0)
for p in m["props"]:
    x, y, t = p["x"], p["y"], p["type"]
    if t == "boat":
        with tall(p["y"] + p["h"], "boat"): boat(p)
        continue
    base = y + p.get("h", 1) - .15
    with tall(base, t + p.get("kind", "")):
        if t == "lamp": lamp(x, y)
        elif t == "bench": bench(x, y)
        elif t == "fountain": fountain(x, y)
        elif t == "sign": signpost(x, y, p["text"])
        elif t == "aboard": easel(x, y)
        elif p.get("kind") == "phone": phonebox(x, y)
        elif p.get("kind") == "machine": atm(x, y)
        elif p.get("kind") == "rack": news(x, y)
        elif p.get("kind") == "car": car(x, y, "#a8221c")
for L in m["labels"]: text("rd", L["text"], .5, W(L["x"], L["y"], .006), (0, 0, 0), paint).scale = (1, SY, 1)

# ---- two pictures: a bright afternoon, and the same streets at night ----
bg = sc.world.node_tree.nodes["Background"]; sun = bpy.data.lights.new("sun", "SUN"); sun.angle = .02; so = link(bpy.data.objects.new("sun", sun)); so.rotation_euler = Vector((.55, .62, -1)).to_track_quat("-Z", "Y").to_euler(); PL = []
for loc, e, c in LAMPS: l = bpy.data.lights.new("p", "POINT"); l.energy = e; l.color = hexc(c); l.shadow_soft_size = .12; o = link(bpy.data.objects.new("p", l)); o.location = loc; PL.append(o)
def mode(night):
    for mt, d, n in GLOWS: mt.node_tree.nodes["Principled BSDF"].inputs["Emission Strength"].default_value = n if night else d
    for o in PL: o.hide_render = not night
    if night: bg.inputs[0].default_value = (.03, .055, .14, 1); bg.inputs[1].default_value = .55; sun.energy = .22; sun.color = (.45, .6, 1)
    else: bg.inputs[0].default_value = (.42, .6, .95, 1); bg.inputs[1].default_value = .75; sun.energy = 3.6; sun.color = (1, .92, .78)
camera(WD, HT, PX); r = sc.render; print("cut-outs", len(TALL), "objects", len(bpy.data.objects), flush=True)
if CROP: x, y, w, h = CROP; r.use_border = True; r.use_crop_to_border = True; r.border_min_x, r.border_max_x, r.border_min_y, r.border_max_y = x / WD, (x + w) / WD, 1 - (y + h) / HT, 1 - y / HT
os.makedirs(OUT, exist_ok=True)
for k in ((A[8],) if len(A) > 8 else ("day", "night")): mode(k == "night"); render(f"{OUT}/town_{k}.png", SPP, 0 if k == "day" else .6)
if not CROP:
    indices(f"{OUT}/town_idx.png"); from PIL import Image
    import numpy as np
    def lift(im):   # away from the lamps the night was too black to walk through: only the dark end moves
        x = np.asarray(im.convert("RGB")).astype(np.float32) / 255; l = x.max(2, keepdims=True)
        return Image.fromarray((np.clip(x * (1 + 1.15 * np.exp(-l * 7)) + np.array([.006, .012, .026]) * np.exp(-l * 9), 0, 1) * 255 + .5).astype(np.uint8))
    lift(Image.open(f"{OUT}/town_night.png")).save(f"{OUT}/town_night.png")
    for k in ("day", "night"): Image.open(f"{OUT}/town_{k}.png").convert("RGB").save(f"{OUT}/town_{k}.webp", quality=82, method=6)
    js = cutouts(f"{OUT}/town_idx.png", [(f"{OUT}/town_{k}.png", f"{OUT}/town_{k}_up.webp") for k in ("day", "night")], OUT, PX); json.dump({"px": PX, "up": js}, open(f"{OUT}/town.json", "w"), separators=(",", ":"))
