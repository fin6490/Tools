"""What a fight happens across: a steel table, one caged lamp, a breaker with a rack of fuses,
and what you've brought. python table.py TEXDIR OUTDIR [see|items] [out.png]
Every loose thing is a node, built at the origin and baked in a row, so the game can lay the table."""
from props import *
import sys
def worn(name, paint, metal=(.15, .155, .15), k=.55, scr=.55, rough=.5):
    """paint, chipped back to steel and scratched by years of the same thing happening on it"""
    m = bpy.data.materials.get(name)
    if m: return m
    m = mat(name, paint, rough, grime=.95, bump=.10, bscale=70); nt = m.node_tree; N, K = nt.nodes, nt.links; p = N["Principled BSDF"]
    tc = N.new("ShaderNodeTexCoord"); src = p.inputs["Base Color"].links[0].from_socket
    def noise(sc, det, st=(1, 1, 1), rot=0):
        mp = N.new("ShaderNodeMapping"); mp.inputs["Scale"].default_value = st; mp.inputs["Rotation"].default_value = (0, 0, rot); K.new(tc.outputs["Object"], mp.inputs[0])
        n = N.new("ShaderNodeTexNoise"); n.inputs["Scale"].default_value = sc; n.inputs["Detail"].default_value = det; n.inputs["Roughness"].default_value = .7; K.new(mp.outputs[0], n.inputs["Vector"]); return n.outputs[0]
    def step(x, a, b):
        r = N.new("ShaderNodeMapRange"); r.inputs[1].default_value = a; r.inputs[2].default_value = b; r.clamp = True; K.new(x, r.inputs[0]); return r.outputs[0]
    def op(o, a, b=None):
        q = N.new("ShaderNodeMath"); q.operation = o; q.use_clamp = True; K.new(a, q.inputs[0]); (K.new(b, q.inputs[1]) if hasattr(b, "links") else setattr(q.inputs[1], "default_value", b)); return q.outputs[0]
    chips = step(noise(5.5, 10), k + .055, k + .07)
    s1 = step(noise(26, 3, (.05, 1, 1), .35), .655, .69); s2 = step(noise(30, 3, (1, .045, 1), -.5), .665, .70); s3 = step(noise(34, 2, (.04, 1, 1), 1.1), .67, .70)
    bare = op("MAXIMUM", op("MAXIMUM", chips, op("MULTIPLY", s1, scr)), op("MAXIMUM", op("MULTIPLY", s2, scr), op("MULTIPLY", s3, scr)))
    mx = N.new("ShaderNodeMix"); mx.data_type = "RGBA"; mx.inputs[7].default_value = (*metal, 1); K.new(bare, mx.inputs[0]); K.new(src, mx.inputs[6]); K.new(mx.outputs[2], p.inputs["Base Color"])
    rust = step(noise(5.5, 10), k + .02, k + .055); rm = N.new("ShaderNodeMix"); rm.data_type = "RGBA"; rm.inputs[7].default_value = (.11, .035, .012, 1); K.new(op("MULTIPLY", rust, .8), rm.inputs[0]); K.new(src, rm.inputs[6]); K.new(rm.outputs[2], mx.inputs[6])
    return m
def flat(name, pts, z, m, parent=None): o = mesh(name, [(x, y, z) for x, y in pts], [tuple(range(len(pts)))], parent); o.data.materials.append(m); return o
def ringmark(x, y, r, m, z=.7815, a0=0, a1=6.0, w=.004):
    n = 40; V = []; F = []; q = random.Random(int(x * 1000 + y * 77))
    for i in range(n + 1): t = a0 + (a1 - a0) * i / n; k = w * (.35 + .9 * q.random()); V += [((r - k) * cos(t) + x, (r - k) * sin(t) + y, z), ((r + k) * cos(t) + x, (r + k) * sin(t) + y, z)]
    o = mesh("ring", V, [(i * 2, i * 2 + 1, i * 2 + 3, i * 2 + 2) for i in range(n)]); o.data.materials.append(m)
W, D, Z = .80, .44, .78
def table():
    T = worn("tabletop", (.060, .082, .070), k=.545); E = worn("tableedge", (.07, .09, .08), k=.51, rough=.4); st = M("steel"); bl = M("black"); q = random.Random(17)
    box("top", (W * 2, D * 2, .036), (0, 0, Z - .018), T, None, .010, bseg=3)
    for s in (-1, 1): rod("lip", (-W, s * D, Z - .012), (W, s * D, Z - .012), .013, st, seg=14); rod("lipx", (s * W, -D, Z - .012), (s * W, D, Z - .012), .013, st, seg=14)
    box("apron", (W * 2 - .10, .016, .66), (0, D - .10, Z - .38), E, None, .005); box("apron2", (W * 2 - .10, .02, .10), (0, -D + .05, Z - .09), E, None, .006)
    for sx in (-1, 1):
        for sy in (-1, 1): box("leg", (.055, .055, Z - .04), (sx * (W - .07), sy * (D - .08), (Z - .04) / 2), E, None, .007)
        for k in range(4): ball("bolt", .010, (sx * (W - .035), (-.33 + k * .22), Z + .001), st, scale=(1, 1, .5), seg=12)
    # what it's seen: rings, a burn, a tally somebody kept, and what doesn't wipe off
    wet = mat("ringm", (.030, .018, .012), .25); burn = mat("burn", (.006, .005, .005), .9); scr = mat("scr", (.46, .47, .46), .35, .8); dry = mat("dry", (.075, .006, .006), .22, coat=.4)
    for x, y, r in ((-.46, -.02, .044), (-.43, .05, .044), (-.60, -.24, .040), (.60, -.26, .044), (.15, -.28, .038)): ringmark(x, y, r, wet, a0=q.uniform(0, 3), a1=q.uniform(5, 8))
    def blot(x, y, r, m, sq=.7, n=34, z=.7812):
        pts = []; ph = [q.uniform(0, 6.3) for _ in range(5)]
        for i in range(n): t = 2 * pi * i / n; k = r * (1 + .16 * sin(3 * t + ph[0]) + .12 * sin(5 * t + ph[1]) + .09 * sin(9 * t + ph[2])); pts.append((x + k * cos(t), y + k * sq * sin(t)))
        flat("blot", pts, z, m)
    blot(.33, -.20, .052, burn, .8); blot(-.22, .29, .075, dry, .5)
    for i in range(26): a = q.uniform(2.4, 4.3); d = abs(q.gauss(0, .13)) + .06; blot(-.22 + d * cos(a) * 1.4, .29 + d * sin(a) * .8, q.uniform(.002, .011), dry, .8, 10, .7813)
    for i in range(8): blot(.33 + q.gauss(0, .06), -.20 + q.gauss(0, .05), q.uniform(.003, .009), burn, .8, 9, .7813)
    for g in range(4):
        x0 = -.70 + g * .066
        for k in range(4 if g < 3 else 2): rod("tal", (x0 + k * .011, -.375 + q.uniform(-.004, .004), Z), (x0 + k * .011 + .003, -.330 + q.uniform(-.005, .005), Z), .0011, scr, seg=5, bevel=0)
        if g < 3: rod("tal", (x0 - .008, -.362, Z + .0004), (x0 + .042, -.342, Z + .0004), .0011, scr, seg=5, bevel=0)
    cr = mat("stencil", (.50, .46, .34), .6, grime=.7); text("st1", "GRID TAP 17", .030, (-.52, .345, Z + .0008), (0, 0, 0), cr); text("st2", "ONE HAND ON THE TABLE", .016, (-.52, .312, Z + .0008), (0, 0, 0), cr)
    # the channel the fuses are laid out in, on a strip of rubber
    box("mat", (.64, .185, .006), (-.02, .13, Z + .003), M("rubber"), None, .003); 
    for s in (-1, 1): box("rail", (.66, .012, .016), (-.02, .13 + s * .096, Z + .008), st, None, .004)
    for k in range(9): box("nib", (.004, .16, .005), (-.02 + (k - 4) * .072, .13, Z + .0075), M("dark"), None, .001)
def strapbed():   # where your arm goes
    b = group("strap", "strap"); box("pad", (.13, .34, .022), (0, 0, .011), M("leather"), b, .010)
    for y in (-.10, .10): box("band", (.155, .030, .005), (0, y, .024), M("leather"), b, .002); box("bk", (.030, .036, .009), (.068, y, .024), M("chrome"), b, .003)
def breaker():
    b = group("breaker", "breaker"); E = worn("cast", (.20, .022, .014), k=.545, rough=.42); st, bl, br = M("steel"), M("black"), M("brass"); cr = mat("creamP", (.58, .52, .38), .5, grime=.8)
    box("foot", (.27, .21, .014), (0, 0, .007), st, b, .005); o = box("case", (.24, .18, .135), (0, 0, .081), E, b, .016, bseg=4); box("cap", (.225, .165, .012), (0, 0, .154), E, b, .006)
    box("slotb", (.052, .125, .008), (-.045, 0, .162), bl, b, .003); box("slotr", (.066, .140, .005), (-.045, 0, .160), st, b, .003)
    for x, y in ((-.10, -.07), (.10, -.07), (-.10, .07), (.10, .07)): ball("bt", .008, (x, y, .161), st, b, scale=(1, 1, .6), seg=10)
    box("plate", (.120, .004, .062), (-.045, -.0915, .088), cr, b, .003); text("pt", "KEEP\nCOUNT", .023, (-.045, -.0945, .088), (pi / 2, 0, 0), bl, b); text("pv", "VALE", .016, (.075, -.0915, .045), (pi / 2, 0, 0), cr, b)
    rod("gl", (.075, -.089, .105), (.075, -.100, .105), .020, st, b, seg=24); l = child(b, "tell", (.075, -.101, .105)); ball("tl", .0145, (0, 0, 0), mat("tellM", (.2, .01, .01), .15, emit=(1, .05, .03), k=5), l, scale=(1, .5, 1), seg=18)
    for s in (-1, 1): box("ear", (.012, .040, .075), (.127 + s * .015, .02, .150), st, b, .004)
    rod("ax", (.100, .02, .165), (.155, .02, .165), .008, br, b, seg=14)
    v = child(b, "lever", (.127, .02, .165)); rod("arm", (0, 0, 0), (0, 0, .150), .0085, st, v, seg=14); rod("grip", (0, 0, .118), (0, 0, .215), .0165, M("rubber"), v, r2=.0145, seg=20, bevel=.005); ball("gk", .0165, (0, 0, .215), M("red"), v, seg=18); box("blade", (.006, .030, .060), (0, 0, -.018), M("copper"), v, .002)
    for i, dx in enumerate((-.03, .03)): rod("post", (dx - .045, .092, .055), (dx - .045, .112, .055), .011, br, b, seg=16)
def lead(name, col, pts):
    b = group(name, name); hose("cab", pts, .0095, mat("cab" + name, col, .5, grime=.5), b); e, d = Vector(pts[-1]), (Vector(pts[-1]) - Vector(pts[-2])).normalized(); j = empty("jaw", e, b); j.rotation_euler = d.to_track_quat("Y", "Z").to_euler()
    for s in (-1, 1):
        o = box("jw", (.020, .085, .006), (0, .042, s * .010), M("copper"), j, .002, rot=(s * radians(9), 0, 0)); box("jg", (.024, .045, .010), (0, .014, s * .011), mat("cab" + name, col, .5, grime=.5), j, .004, rot=(s * radians(9), 0, 0))
        for k in range(5): box("tooth", (.018, .003, .005), (0, .060 + k * .006, s * .0125), M("copper"), j, .0008, rot=(s * radians(9), 0, 0))
    rod("spr", (-.014, .025, 0), (.014, .025, 0), .008, M("steel"), j, seg=12)
def fuse(name, live):
    """a cartridge as long as your hand: brass ends, a glass belly, and either something burning in it or something that has"""
    b = group(name, name); br = M("brass"); L = .062
    for s in (-1, 1): loft("cap", [(0, .0165, .0165), (.004, .0185, .0185), (.022, .0185, .0185), (.026, .0165, .0165), (.026, .002, .002)], br, b, seg=28, loc=(0, s * (L - .026) if s > 0 else -L + .026, 0)).rotation_euler = (radians(-90 * s), 0, 0); rod("tip", (0, s * L, 0), (0, s * (L + .007), 0), .007, br, b, seg=16)
    rod("gls", (0, -L + .024, 0), (0, L - .024, 0), .0158, M("glassA") if live else mat("glassSoot", (.16, .15, .14), .12, trans=1, alpha=.42), b, seg=28, bevel=0)
    if live:
        f = mat("filament", (0, 0, 0), emit=(1, .22, .04), k=16); pts = [(.0062 * cos(t * 1.9), -L + .03 + (2 * L - .06) * t / 40, .0062 * sin(t * 1.9)) for t in range(41)]; tube("fil", pts, .0016, f, b, res=2, bres=2)
        box("band", (.0002, .0002, .0002), (0, 0, 0), M("red"), b, 0); rod("bnd", (0, -.007, 0), (0, .007, 0), .0166, M("red"), b, seg=28, bevel=0)
    else:
        k = mat("soot", (.02, .018, .017), .9); tube("fil", [(0, -L + .028, 0), (.003, -L + .040, .002), (.008, -L + .046, -.006)], .0013, k, b, res=2, bres=1); tube("fil", [(0, L - .028, 0), (-.004, L - .038, .0), (-.007, L - .042, -.008)], .0013, k, b, res=2, bres=1)
        rod("bnd", (0, -.007, 0), (0, .007, 0), .0166, mat("bandD", (.30, .33, .34), .6, grime=.8), b, seg=28, bevel=0)
def lamp():
    l = group("lamp", "lamp"); E = worn("shade", (.05, .10, .085), k=.55, rough=.3); st = M("steel"); inn = mat("inner", (.70, .68, .58), .5, grime=.4)
    rod("cord", (0, 0, 1.6), (0, 0, .150), .006, M("rubber"), l, seg=8, bevel=0); loft("neck", [(.095, .034, .034), (.120, .034, .034), (.150, .022, .022), (.165, .010, .010)], E, l, seg=28)
    loft("shade", [(-.045, .190, .190), (-.040, .192, .192), (-.010, .172, .172), (.045, .110, .110), (.085, .052, .052), (.100, .036, .036)], E, l, seg=56, cap=False); loft("shadei", [(-.044, .186, .186), (-.010, .167, .167), (.045, .105, .105), (.083, .048, .048)], inn, l, seg=56, cap=False)
    ball("bulb", .036, (0, 0, .010), mat("bulbL", (1, 1, 1), emit=(1, .80, .48), k=15), l, scale=(1, 1, 1.25), seg=24); rod("sock", (0, 0, .045), (0, 0, .098), .022, M("black"), l, seg=18)
    for i in range(6): t = 2 * pi * i / 6; tube("cage", [(.050 * cos(t), .050 * sin(t), .070), (.066 * cos(t), .066 * sin(t), .010), (.052 * cos(t), .052 * sin(t), -.045), (.0, .0, -.062)], .0024, st, l, res=5, bres=2)
    for r, z in ((.066, .008), (.056, -.038)): tube("cr", [(r * cos(a), r * sin(a), z) for a in [i * pi / 14 for i in range(29)]], .0024, st, l, res=1, bres=2)
def junk():
    g = group("junk", "junk"); q = random.Random(5)
    loft("mug", [(0, .036, .036), (.004, .040, .040), (.086, .041, .041), (.090, .0425, .0425), (.088, .0385, .0385), (.012, .036, .036), (.012, .001, .001)], worn("mugE", (.55, .53, .46), (.03, .03, .03), k=.60, scr=.2, rough=.2), g, seg=44, loc=(-.47, .015, 0)); tube("mh", [(-.508, .015, .070), (-.545, .012, .066), (-.548, .012, .034), (-.510, .015, .022)], .0055, bpy.data.materials["mugE"], g); rod("cof", (-.47, .015, .058), (-.47, .015, .060), .0365, mat("coffee", (.012, .006, .004), .06, coat=1), g, seg=36, bevel=0)
    # gauze, used
    for i in range(3):
        n = 16; w, d = .115 - i * .012, .085 - i * .008; V = [((u / n - .5) * w, (v / n - .5) * d, .004 + i * .006 + .0035 * sin(u * .9 + i) * cos(v * .7) + q.uniform(0, .0012)) for u in range(n + 1) for v in range(n + 1)]
        o = mesh("gz", V, [(a * (n + 1) + b, (a + 1) * (n + 1) + b, (a + 1) * (n + 1) + b + 1, a * (n + 1) + b + 1) for a in range(n) for b in range(n)], g); o.location = (-.62, .17, 0); o.rotation_euler[2] = .3 + i * .16; o.data.materials.append(mat("gauze", (.62, .58, .50), .95, bump=.6, bscale=260, stain=(.20, .012, .010), grime=.5)); finish(o, None, solid=.002)
    # a bottle on its side, and what was in it
    b = empty("pb", (-.60, -.10, .021), g); b.rotation_euler = (0, pi / 2, .6); loft("pbt", [(0, .020, .020), (.003, .0215, .0215), (.060, .0215, .0215), (.066, .016, .016), (.076, .016, .016)], mat("amber", (.40, .13, .015), .15, coat=.6), b, seg=28); box("lab", (.0445, .030, .036), (0, 0, .032), mat("lbl", (.62, .60, .54), .8, grime=.6), b, .012)
    for i in range(6): rod("pill", (-.52 + q.uniform(-.03, .05), -.13 + q.uniform(-.05, .05), .004), (-.512 + q.uniform(-.03, .05), -.125 + q.uniform(-.05, .05), .004), .0042, mat("pillw", (.72, .70, .66), .5), g, seg=10) if i < 0 else ball("pill", .0055, (-.50 + q.uniform(-.04, .05), -.15 + q.uniform(-.05, .05), .003), mat("pillw", (.72, .70, .66), .5), g, scale=(1, 1, .55), seg=14)
    # a bell, for service
    loft("bell", [(0, .048, .048), (.005, .050, .050), (.009, .046, .046)], M("black"), g, seg=40, loc=(.60, .20, 0)); loft("belld", [(.010, .044, .044), (.014, .0445, .0445), (.030, .034, .034), (.038, .018, .018), (.040, .001, .001)], M("brass"), g, seg=44, loc=(.60, .20, 0)); rod("bk", (.60, .20, .036), (.60, .20, .050), .006, M("steel"), g, seg=14)
def lights(at, k=1.0):
    x, y = at; area((x, y, 1.62), (x, y, 0), .17, 9.5 * k, (1, .80, .52)); area((x - 1.0, y + .5, 1.3), (x, y, .75), .5, .9 * k, (.55, .85, .75)); area((x + .5, y + 1.0, 1.35), (x, y, .75), .4, 1.3 * k, (1, .12, .10))
# where each loose thing sits while it's baked; the game knows where it goes
ROW = dict(breaker=(2.4, 0, .78), strap=(3.4, 0, .78), leadIt=(4.4, 0, .78), leadMe=(5.4, 0, .78), fuseL=(6.4, -.1, .80), fuseD=(6.4, .1, .80), junk=(0, 0, .78), lamp=(8.2, 0, .9))
def build():
    table(); breaker(); strapbed(); junk(); lamp(); fuse("fuseL", True); fuse("fuseD", False)
    lead("leadIt", (.30, .018, .020), [(-.075, .115, .055), (-.09, .19, .012), (-.16, .27, .010), (-.24, .33, .012), (-.27, .42, .022), (-.27, .47, .035)]); lead("leadMe", (.020, .055, .075), [(-.015, .115, .055), (-.02, .16, .014), (-.16, .19, .010), (-.215, .05, .010), (-.20, -.12, .010), (-.215, -.23, .016)])
if __name__ == "__main__":
    MODE = sys.argv[3] if len(sys.argv) > 3 else ""; reset(); MIX[0] = False; TEX[0] = sys.argv[1]
    if MODE == "items": import table_items; table_items.sheet(sys.argv[2]); sys.exit()
    build(); N = bpy.data.objects
    if MODE == "see":   # the table laid, the way the game lays it
        for k, p in dict(breaker=(.40, .10, .78), strap=(-.24, -.30, .78), leadIt=(.40, .10, .78), leadMe=(.40, .10, .78), fuseL=(-.24, .13, .803), fuseD=(-.168, .13, .803), junk=(0, 0, .78), lamp=(0, 0, 1.62)).items(): N[k].location = p
        for i, s in enumerate((1, 0, 1)):
            for o in list(N["fuseL" if s else "fuseD"].children): c = o.copy(); link(c); c.matrix_world = o.matrix_world.copy(); c.parent = None; c.location = Vector((.072 * (i + 2), 0, 0)) + (Vector((-.24, .13, .803)) + o.location if s else Vector((-.24, .13, .803)) + o.location)
        lights((0, 0)); shot(sys.argv[4], (0, -1.05, 1.46), (0, .10, .80), 30, 900, 620, 24, 1.2)
    else:
        for k, p in ROW.items(): N[k].location = p
        for o in N: o["room"] = "table"
        for x in (0, 2.4, 3.4, 4.4, 5.4, 6.4, 8.2): lights((x, 0), 1.0 if x < 8 else .5)
        export("table", sys.argv[2], props=2048, spp=int(sys.argv[4]) if len(sys.argv) > 4 else 48)
