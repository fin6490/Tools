from shell import *
import unit
def cradle():
    e = group("cradle"); W, S = M("white"), M("steel")
    loft("cb", [(0, .40, .92, 0, 0, 5), (.06, .42, .95, 0, 0, 5), (.12, .34, .86, 0, 0, 5), (.5, .36, .88, 0, 0, 5), (.66, .52, 1.02, 0, 0, 5), (.78, .54, 1.05, 0, 0, 5), (.82, .50, 1.01, 0, 0, 5)], W, e, seg=48, sub=1)
    loft("ci", [(.80, .43, .93, 0, 0, 4), (.86, .46, .97, 0, 0, 4), (.87, .42, .92, 0, 0, 4), (.80, .36, .86, 0, 0, 4), (.76, .1, .4, 0, 0, 3)], M("dark"), e, seg=48)
    loft("cg", [(.805, .34, .82, 0, 0, 3.4), (.815, .2, .6, 0, 0, 3)], mat("gel", (.05, .01, .012), .06, coat=1), e, seg=36)
    # a glass lid, lifted
    V = []; F = []; n = 16
    for j in range(2):
        for i in range(n + 1): a = pi * i / n; V.append((.46 * cos(a), -.93 + 1.86 * j, .34 * sin(a)))
    for i in range(n): F.append((i, i + 1, i + n + 2, i + n + 1))
    g = mesh("lid", V, F, e); finish(g, M("glassB")); g.location = (-.44, 0, .92); g.rotation_euler = (0, radians(-58), 0)
    for q in (-1, 1): tube("lr", [(.46 * cos(pi * i / 8), q * .93, .34 * sin(pi * i / 8)) for i in range(9)], .014, S, e, res=3).matrix_local = Matrix.Translation((-.44, 0, .92)) @ Matrix.Rotation(radians(-58), 4, "Y")
    for y in (-.5, .5): rod("hy", (-.5, y, .6), (-.62, y, 1.2), .018, S, e)
    for i in range(5): box("cl", (.012, .10, .02), (.545, -.6 + i * .3, .72), M("led" if i < 3 else "ledA"), e, .003)
    for i, (y, m) in enumerate(((-.7, "rubber"), (-.5, "red"), (.4, "rubber"), (.65, "rubber"))): tube("ch", [(-.35, y, .4), (-.7, y, .16), (-1.0, y * 1.1, .05), (-1.7, y * 1.3, .04), (-1.88, y * 1.3, .5)], .03 - i * .003, M(m), e)
    return e
def surgical_lamp(x, z, ry=0, r=.34):
    e = group("slamp"); S = M("steel"); rod("s0", (0, 0, 3), (0, 0, 2.72), .05, S, e); ball("sj", .06, (0, 0, 2.7), M("white"), e); rod("s1", (0, 0, 2.7), (.62, 0, 2.62), .028, M("white"), e); ball("sj2", .05, (.62, 0, 2.62), S, e); rod("s2", (.62, 0, 2.62), (.10, .0, 2.26), .024, M("white"), e)
    loft("sh", [(1.98, r, r), (2.0, r + .015, r + .015), (2.05, r * .94, r * .94), (2.13, r * .5, r * .5), (2.18, .08, .08)], M("white"), e, seg=40, sub=0, bevel=.004); rod("ref", (0, 0, 1.985), (0, 0, 2.0), r * .95, M("chrome"), e, seg=32)
    for i in range(7): a = i * 2 * pi / 6; q = 0 if i == 6 else r * .62; rod("bl", (q * cos(a), q * sin(a), 1.972), (q * cos(a), q * sin(a), 1.99), r * .22, M("lampW"), e, seg=16)
    tube("hdl", [(-.05, 0, 1.98), (-.05, 0, 1.88), (.05, 0, 1.88), (.05, 0, 1.98)], .01, S, e); return put(e, x, z, ry)
def iv(x, z, ry=0, bag="red"):
    e = group(); S = M("chrome")
    for i in range(5): a = 2 * pi * i / 5; rod("l", (0, 0, .1), (.26 * cos(a), .26 * sin(a), .06), .014, S, e, seg=8); ball("w", .03, (.26 * cos(a), .26 * sin(a), .03), M("rubber"), e, seg=10)
    rod("p", (0, 0, .08), (0, 0, 1.95), .012, S, e, seg=10)
    for s in (-1, 1): tube("hk", [(0, 0, 1.93), (.09 * s, 0, 1.97), (.13 * s, 0, 1.92)], .005, S, e); 
    loft("bag", [(1.62, .02, .012), (1.65, .055, .022), (1.80, .06, .024), (1.86, .05, .012), (1.88, .04, .004)], mat("ivb_" + bag, (.16, .006, .01) if bag == "red" else (.5, .6, .55), .12, coat=1), e, seg=20, loc=(.13, 0, 0)); tube("ln", [(.13, 0, 1.62), (.15, 0, 1.2), (.05, -.1, .7), (.2, -.35, .5)], .004, M("red" if bag == "red" else "pipeW"), e); box("pmp", (.12, .09, .18), (0, -.05, 1.15), M("greyL"), e, .01); box("pms", (.07, .01, .04), (0, -.097, 1.18), M("led"), e, .002); return put(e, x, z, ry)
def trolley(x, z, ry=0):
    e = group(); S = M("steel")
    for zz in (.3, .85): box("tr", (.75, .46, .018), (0, 0, zz), S, e, .006); [box("lip", (.75 if i < 2 else .02, .02 if i < 2 else .46, .04), ((0, .22, zz + .02), (0, -.22, zz + .02), (.365, 0, zz + .02), (-.365, 0, zz + .02))[i], S, e, .005) for i in range(4)]
    for a in (-1, 1):
        for b in (-1, 1): rod("lg", (.35 * a, .2 * b, .06), (.35 * a, .2 * b, .95), .013, S, e, seg=8); ball("wh", .035, (.35 * a, .2 * b, .035), M("rubber"), e, seg=10)
    for i in range(6): X = -.28 + i * .07; rod("tool", (X, -.12, .872), (X + R.uniform(-.02, .02), .1, .872), .006, M("chrome"), e, r2=.002, seg=8, bevel=0)
    loft("kd", [(.862, .06, .1), (.91, .09, .13), (.905, .082, .122), (.87, .055, .09)], S, e, seg=24, loc=(.23, 0, 0)); rod("jr", (.1, .1, .32), (.1, .1, .5), .05, M("glassB"), e); rod("jrc", (.1, .1, .5), (.1, .1, .53), .053, M("dark"), e); box("bx", (.3, .22, .16), (-.18, 0, .39), M("white"), e, .01); return put(e, x, z, ry)
def desk_front(x, z):
    e = group("desk"); W = M("white"); loft("df", [(0, 1.56, .30, 0, 0, 8), (.1, 1.58, .32, 0, 0, 8), (.12, 1.62, .36, 0, 0, 8), (.95, 1.66, .40, 0, 0, 8), (1.0, 1.64, .38, 0, 0, 8)], W, e, seg=64, bevel=.006); loft("dt", [(1.0, 1.70, .44, 0, 0, 8), (1.045, 1.72, .46, 0, 0, 8), (1.055, 1.70, .44, 0, 0, 8)], M("steel"), e, seg=64); box("dl", (2.9, .02, .03), (0, -.375, .16), M("ledB"), e, .003); box("ds", (3.1, .03, .07), (0, -.388, .62), M("red"), e, .008)
    screen(e, (-.7, .05, 1.36), .5, .34, (.25, .9, .75), 8); box("kb", (.42, .15, .02), (-.7, .28, 1.07), M("dark"), e, .006); box("tray", (.33, .24, .06), (.5, .1, 1.09), M("dark"), e, .008); [box("pp", (.21, .29, .003), (.5, .1, 1.12 + i * .004), M("paper"), e, .0005, rot=(0, 0, R.uniform(-.2, .2))) for i in range(4)]; rod("bell", (1.0, -.1, 1.055), (1.0, -.1, 1.07), .045, M("brass"), e); ball("bell2", .04, (1.0, -.1, 1.07), M("brass"), e, scale=(1, 1, .7)); return put(e, x, z, pi)
def chair(x, z, ry, m="red"):
    e = group(); S = M("chrome"); loft("st", [(.42, .20, .19, 0, 0, 4), (.45, .225, .215, 0, 0, 4), (.48, .22, .21, 0, 0, 4), (.485, .12, .12, 0, 0, 3)], M(m), e, seg=28, sub=1); b = loft("bk", [(-.19, .19, .03, 0, 0, 4), (-.17, .215, .04, 0, 0, 4), (.17, .215, .04, 0, 0, 4), (.20, .18, .028, 0, 0, 4)], M(m), e, seg=28, sub=1, loc=(0, .235, .76)); b.rotation_euler = (radians(-9), 0, 0)
    for s in (-1, 1): tube("cl", [(.2 * s, -.19, .0), (.2 * s, -.19, .40), (.2 * s, .18, .42), (.2 * s, .25, .02)], .013, S, e); rod("cb", (.15 * s, .19, .43), (.15 * s, .25, .75), .012, S, e, seg=8)
    return put(e, x, z, ry)
def shower(x, z):
    e = group(); rod("sp", (0, 0, 3), (0, 0, 2.7), .03, M("steel"), e); loft("sr", [(2.60, .15, .15), (2.615, .155, .155), (2.66, .08, .08), (2.71, .03, .03)], M("chrome"), e, seg=28); rod("sd", (0, 0, 2.594), (0, 0, 2.602), .135, M("black"), e, seg=24); put(e, x, z)
def cylinder_tank(x, z, r, h, m, ry=0):
    e = group(); loft("gc", [(.02, r * .9, r * .9), (.05, r, r), (h * .82, r, r), (h * .92, r * .78, r * .78), (h * .97, r * .35, r * .35), (h, r * .3, r * .3)], M(m), e, seg=28, sub=1); rod("gv", (0, 0, h), (0, 0, h + .09), .025, M("brass"), e); rod("gw", (-.05, 0, h + .07), (.05, 0, h + .07), .018, M("red"), e); loft("gb", [(h * .5, r * 1.02, r * 1.02), (h * .56, r * 1.02, r * 1.02)], M("hazard"), e, seg=28, cap=False); return put(e, x, z, ry)
def egg_tank(i, x, z):
    e = group("egg"); S = M("steel"); r = .3
    loft("eb", [(0, r + .06, r + .06), (.1, r + .07, r + .07), (.14, r + .02, r + .02)], S, e, seg=32, bevel=.006); loft("et", [(1.56, r + .02, r + .02), (1.6, r + .06, r + .06), (1.72, r + .06, r + .06), (1.78, .12, .12)], S, e, seg=32, bevel=.006); loft("eg", [(.13, r, r), (1.57, r, r)], M("glassA"), e, seg=32, cap=False)
    for k in range(3): a = 2 * pi * k / 3 + .5; rod("ep", ((r + .02) * cos(a), (r + .02) * sin(a), .1), ((r + .02) * cos(a), (r + .02) * sin(a), 1.6), .012, S, e, seg=8)
    c = child(e, f"egg{i}", (0, 0, .82)); loft("yolk", [(-.36, .03, .03), (-.30, .12, .12), (-.12, .20, .20), (.08, .19, .19), (.28, .12, .12), (.38, .03, .03)], mat("eggm", (.12, .05, .01), .3, emit=(1, .36, .06), k=1.6), c, seg=24, sub=1); tube("cord", [(0, 0, .36), (.05, .02, .5), (-.02, 0, .62), (0, 0, .76)], .014, M("flesh"), c); figure("emb", dict(a=((-.02, -.13, -.12), .05, None), b=((.05, -.14, -.02), .055, "a"), c=((0, -.14, .10), .07, "b"), d=((-.06, -.16, .02), .02, "b"), e=((-.09, -.16, -.10), .02, "a")), M("black"), c, sub=1, vox=0)
    tube("et2", [(0, .1, 1.76), (.1, .2, 2.2), (0, .3, 3)], .03, M("rubber"), e); return put(e, x, z)
def vat(x, z, trim="steel", col=(.12, .8, .62), who=True):
    e = group("vat"); S = M(trim); r = .6
    loft("vb", [(0, r + .12, r + .12), (.12, r + .14, r + .14), (.2, r + .05, r + .05), (.24, r + .04, r + .04)], S, e, seg=40, bevel=.01); loft("vt", [(2.3, r + .04, r + .04), (2.36, r + .1, r + .1), (2.52, r + .1, r + .1), (2.62, .4, .4), (2.66, .2, .2)], S, e, seg=40, bevel=.01); loft("vg", [(.22, r, r), (2.32, r, r)], M("glass"), e, seg=40, cap=False); rod("vr", (0, 0, .24), (0, 0, .26), r * .88, mat("vatring", (0, 0, 0), emit=col, k=4), e, seg=32, bevel=0); loft("vl", [(.3, .2, .2), (2.2, .2, .2)], glow(col, 1.6, "vat"), e, seg=10)
    for k in range(4): a = pi / 4 + pi / 2 * k; rod("vp", ((r + .05) * cos(a), (r + .05) * sin(a), .2), ((r + .05) * cos(a), (r + .05) * sin(a), 2.4), .025, S, e)
    for k, m in enumerate(("rubber", "red", "rubber")): tube("vh", [(-.1 + k * .1, .1, 2.64), (-.15 + k * .15, .3, 2.85), (-.2 + k * .2, .4, 3)], .035, M(m), e)
    if who:
        c = child(e, "vatCopy", (0, 0, 1.0)); f = body(M("pale"), c, "copy", knL=(.13, -.22, .62), anL=(.10, -.02, .30), toL=(.10, -.02, .17), knR=(-.12, -.16, .56), anR=(-.10, .05, .20), toR=(-.1, .02, .07), elL=(.27, -.04, 1.16), wrL=(.16, -.22, 1.12), haL=(.10, -.27, 1.12), fiL=(.05, -.29, 1.14), elR=(-.28, .02, 1.14), wrR=(-.24, -.16, .98), haR=(-.22, -.22, .94), fiR=(-.21, -.27, .92), jaw=(0, -.045, 1.545), skl=(0, -.05, 1.645), top=(0, -.05, 1.715)); f.location = (0, 0, -.86); f.scale = (.95, .95, .95)
        tube("cord", [(0, -.09, .2), (.08, -.2, .35), (.16, -.12, .8), (.05, 0, 1.3)], .015, M("flesh"), c)
    solid(x - .7, z - .7, x + .7, z + .7); return put(e, x, z)
def splicer(x, z, trim="steel", body_m="white"):
    e = group("splicer"); W, S = M(body_m), M(trim); loft("sb", [(0, 1.12, .34, 0, 0, 8), (.08, 1.14, .36, 0, 0, 8), (.10, 1.18, .40, 0, 0, 8), (.84, 1.20, .42, 0, 0, 8), (.90, 1.16, .38, 0, 0, 8)], W, e, seg=64, bevel=.006); box("st", (2.3, .72, .03), (0, 0, .905), S, e, .008)
    for i in range(3): box("dr", (.62, .02, .28), (-.74 + i * .74, -.415, .5), W, e, .02); rod("dh", (-.86 + i * .74, -.44, .58), (-.62 + i * .74, -.44, .58), .01, S, e, seg=8)
    for s in (-1, 1):
        X = .75 * s; loft("cb", [(.92, .33, .33), (.98, .33, .33), (1.0, .29, .29)], S, e, seg=32, loc=(X, 0, 0), bevel=.006); loft("cg", [(.99, .27, .27), (1.72, .27, .27), (1.84, .2, .2), (1.88, .06, .06)], M("glassB"), e, seg=32, loc=(X, 0, 0), cap=False); rod("cr", (X, 0, 1.0), (X, 0, 1.012), .25, mat("splring", (0, 0, 0), emit=(.2, .9, 1), k=4), e, seg=24, bevel=0); rod("cc", (X, 0, 1.86), (X, 0, 1.96), .1, S, e, seg=20)
        tube("ct", [(X, 0, 1.95), (X * .8, .1, 2.2), (X * .3, .05, 2.12), (0, 0, 2.02)], .03, M("rubber"), e)
    box("gan", (.5, .22, .16), (0, .05, 2.0), W, e, .03); rod("gp", (0, .25, .9), (0, .25, 2.0), .045, S, e); a = child(e, "splicerArm", (0, 0, 1.92)); rod("n1", (0, 0, 0), (0, 0, -.16), .045, S, a); rod("n2", (0, 0, -.16), (0, 0, -.30), .028, M("red"), a, r2=.006); box("bed", (.42, .34, .05), (0, 0, .94), M("dark"), e, .015); [rod("cl", (.17 * s, -.06, .96), (.10 * s, -.03, 1.02), .012, M("chrome"), e) for s in (-1, 1)]
    screen(e, (0, -.30, 1.22), .42, .26, (.2, .8, 1), 22, bezel=.02); solid(x - 1.3, z - .5, x + 1.3, z + .5); return put(e, x, z)
def bath(x, z):
    e = group("bath"); loft("bb", [(0, .66, .38, 0, 0, 6), (.1, .70, .42, 0, 0, 6), (.7, .80, .50, 0, 0, 6), (.8, .84, .54, 0, 0, 6), (.83, .80, .50, 0, 0, 6), (.80, .74, .44, 0, 0, 6), (.6, .7, .4, 0, 0, 6)], M("enamel"), e, seg=48, sub=1, cap=False); q = box("bw", (1.4, .82, .01), (0, 0, .73), glow((.42, 1, .12), 5, "bath"), e, .001)
    for s in (-1, 1): tube("tp", [(.5 * s, .48, .8), (.5 * s, .48, 1.05), (.5 * s, .3, 1.1), (.5 * s, .22, .98)], .028, M("copper"), e)
    for i in range(3): rod("vv", (-.3 + i * .3, .5, .85), (-.3 + i * .3, .5, 1.5), .02, M("copper"), e); ball("vb", .04, (-.3 + i * .3, .5, 1.2), M("red"), e)
    solid(x - .9, z - .6, x + .9, z + .6); return put(e, x, z)
def cabinet(x, z, ry, opened=None, m="grey"):
    e = group(); box("cb", (.58, .56, 1.78), (0, 0, .92), M(m), e, .012); box("cp", (.54, .52, .05), (0, 0, .025), M("black"), e, .004)
    for i in range(4):
        out = .32 if opened == i else 0; box("cd", (.52, .03 + out, .40), (0, -.29 - out / 2, .27 + i * .43), M(m), e, .012); box("cl", (.16, .012, .06), (0, -.31 - out, .37 + i * .43), M("paper"), e, .002); tube("ch", [(-.07, -.305 - out, .28 + i * .43), (-.06, -.34 - out, .28 + i * .43), (.06, -.34 - out, .28 + i * .43), (.07, -.305 - out, .28 + i * .43)], .008, M("chrome"), e, res=3)
        if out: [box("fl", (.44, .012, .3), (0, -.32 - k * .035, .3 + i * .43), M("paper"), e, .001, rot=(radians(R.uniform(-9, 9)), 0, 0)) for k in range(7)]
    return put(e, x, z, ry)
def terminal(x, z, ry):
    e = group("term"); W = M("dark"); loft("tb", [(0, .36, .26, 0, 0, 6), (.06, .38, .28, 0, 0, 6), (.8, .38, .28, 0, 0, 6), (.9, .36, .26, 0, 0, 6)], W, e, seg=40, bevel=.006); box("tk", (.5, .2, .03), (0, -.2, .95), M("greyL"), e, .01, rot=(radians(14), 0, 0)); [box("ky", (.42, .024, .014), (0, -.27 + i * .04, .955 + i * .01), M("black"), e, .003, rot=(radians(14), 0, 0)) for i in range(4)]; box("tm", (.72, .34, .56), (0, .12, 1.26), W, e, .05); screen(e, (0, -.06, 1.26), .6, .38, (.3, .6, 1), 0, bezel=.0, deep=.02); tube("tc", [(.2, .3, 1.1), (.3, .4, .7), (.2, .45, .05)], .02, M("rubber"), e); return put(e, x, z, ry)
def op_table(x, z, m="teal", trim="steel", straps=True):
    e = group("op"); S = M(trim); loft("ob", [(0, .36, .5, 0, 0, 5), (.05, .36, .5, 0, 0, 5), (.09, .16, .22, 0, 0, 4), (.6, .12, .16, 0, 0, 4), (.74, .22, .4, 0, 0, 4)], S, e, seg=36, sub=1)
    for y, L, a, zz in ((-.72, .5, 0, .80), (.02, .92, 0, .80), (.78, .52, 9, .835)): box("om", (.72, L, .1), (0, y, zz + .05), M(m), e, .04, rot=(radians(a), 0, 0), bseg=3); box("of", (.76, L, .03), (0, y, zz - .01), S, e, .008, rot=(radians(a), 0, 0))
    for y in (-.6, -.05, .42) if straps else (): box("sp", (.78, .07, .012), (0, y, .905), M("leather"), e, .004); box("bk", (.07, .08, .02), (.2, y, .915), M("brass"), e, .006); [box("sd", (.012, .07, .3), (.385 * s, y, .76), M("leather"), e, .004) for s in (-1, 1)]
    for s in (-1, 1): box("ar", (.42, .14, .07), (.6 * s, .3, .83), M(m), e, .03, rot=(0, 0, radians(14) * s)); rod("ap", (.42 * s, .25, .72), (.62 * s, .3, .79), .018, S, e)
    solid(x - .5, z - 1.1, x + .5, z + 1.1); return put(e, x, z)
def specimen_tray(x, z, y):
    e = group(); box("st", (.5, .34, .02), (0, 0, 0), M("steel"), e, .008)
    for i in range(3): loft("org", [(-.05, .02, .02), (-.03, .055, .045), (.01, .06, .05), (.045, .03, .03), (.055, .008, .008)], M("flesh"), e, seg=18, sub=1, loc=(-.15 + i * .15, .02 * (-1) ** i, .05)); tube("ov", [(-.15 + i * .15, 0, .09), (-.12 + i * .15, -.05, .12), (-.08 + i * .15, -.1, .03)], .008, M("vein"), e)
    return put(e, x, z, 0, y)
def med_cabinet(x, z, ry):
    e = group("med"); W = M("white"); box("mb", (.92, .5, 1.62), (0, 0, .85), W, e, .04, bseg=3); box("mw", (.7, .02, .62), (0, -.25, 1.22), M("dark"), e, .02)
    for r in range(2):
        box("ms", (.66, .1, .012), (0, -.21, 1.0 + r * .28), M("steel"), e, .003)
        for i in range(5): h = R.uniform(.09, .17); rod("mv", (-.25 + i * .125, -.262, 1.006 + r * .28), (-.25 + i * .125, -.262, 1.006 + r * .28 + h), .035, mat("vial%d" % (i % 3), ((.02, .25, .2), (.35, .03, .03), (.45, .4, .3))[i % 3], .1, coat=1), e, seg=14); rod("mc", (-.25 + i * .125, -.262, 1.006 + r * .28 + h), (-.25 + i * .125, -.262, 1.02 + r * .28 + h), .025, M("steel"), e, seg=12)
    crs = mat("cross", (0, 0, 0), emit=(.05, 1, .3), k=5); box("mx", (.07, .02, .24), (0, -.255, .5), crs, e, .004); box("mx2", (.24, .02, .07), (0, -.255, .5), crs, e, .004); solid(9.3, -49.3, 10, -48.3) if ry else None; return put(e, x, z, ry)
def gurney(x, z, who=True, ry=0, y=.0):
    e = group("gur"); S = M("chrome")
    for a in (-1, 1):
        for b in (-1, 1): rod("gl", (.28 * a, .75 * b, .1), (.28 * a, -.45 * b, .55), .016, S, e, seg=8); ball("gw", .055, (.28 * a, .75 * b, .055), M("rubber"), e, scale=(.45, 1, 1), seg=12)
        tube("gr", [(.35 * a, -.7, .62), (.38 * a, -.6, .86), (.38 * a, .5, .86), (.35 * a, .6, .62)], .012, S, e)
    box("gf", (.68, 1.9, .05), (0, 0, .57), M("steel"), e, .012); box("gm", (.62, 1.86, .1), (0, 0, .64), M("teal"), e, .04, bseg=3)
    if who:
        def h(X, Y):
            t = lambda cx, cy, rx, ry_, z: z * max(0, 1 - ((X - cx) / rx) ** 2 - ((Y - cy) / ry_) ** 2) ** .5
            return max(.0, t(0, .72, .11, .15, .20), t(0, .28, .26, .38, .20), t(0, -.15, .20, .3, .17), t(-.1, -.5, .09, .5, .13), t(.1, -.5, .09, .5, .13), t(-.1, -.84, .06, .08, .19), t(.1, -.84, .06, .08, .19)) + (-.28 if abs(X) > .37 else 0)
        drape("sheet", .92, 1.95, h, M("sheet"), e, loc=(0, 0, .705)); puddle_on = finish(ball("st", .09, (.05, .25, .895), mat("stain", (.10, .01, .012), .8), e, scale=(1, 1.3, .12))); tube("arm", [(.3, .3, .74), (.40, .22, .66), (.43, .12, .5), (.42, .08, .36)], .032, M("pale"), e); ball("hd", .042, (.42, .07, .31), M("pale"), e, scale=(.6, .9, 1.4))
    return put(e, x, z, ry, y)
def researcher(x, z, ry):
    e = group("rs"); c = empty("lie", (0, 0, 0), e); f = body(M("cloth"), c, "rbody", elL=(.36, -.02, 1.22), wrL=(.45, -.10, 1.40), haL=(.47, -.11, 1.48), fiL=(.49, -.11, 1.55), elR=(-.33, -.02, 1.2), wrR=(-.42, -.02, .98), haR=(-.45, -.02, .9), fiR=(-.47, -.02, .84), knL=(.20, -.05, .56), anL=(.12, .02, .2), toL=(.14, -.12, .13)); body(M("skin"), c, "rskin", pel=(0, 0, 1.36), bel=(0, 0, 1.38), che=(0, 0, 1.40), shL=(.05, 0, 1.40), elL=(.38, -.02, 1.26), wrL=(.455, -.105, 1.41), haL=(.48, -.12, 1.50), fiL=(.50, -.12, 1.58), shR=(-.05, 0, 1.40), elR=(-.36, -.02, 1.1), wrR=(-.43, -.02, .965), haR=(-.462, -.02, .88), fiR=(-.485, -.02, .81), hiL=(.02, 0, 1.36), knL=(.02, 0, 1.35), anL=(.02, 0, 1.34), toL=(.02, 0, 1.33), hiR=(-.02, 0, 1.36), knR=(-.02, 0, 1.35), anR=(-.02, 0, 1.34), toR=(-.02, 0, 1.33)).scale = (1, 1, 1)
    loft("coat", [(.42, .24, .14, .03, .02, 2.6), (.6, .22, .14, .01, .02, 2.6), (.95, .165, .135, 0, 0, 2.5), (1.12, .155, .125, 0, 0, 2.5), (1.3, .19, .14, 0, -.005, 2.4), (1.42, .17, .115, 0, 0, 2.2), (1.47, .09, .085, 0, .01, 2)], M("coat"), c, seg=40, cap=False, sub=1, solid=.008); ball("hair", .088, (0, .03, 1.685), M("black"), c, scale=(1, 1.08, .92)); tube("sl", [(.15, 0, 1.40), (.34, -.02, 1.23), (.44, -.09, 1.38)], .058, M("coat"), c); tube("sr", [(-.15, 0, 1.40), (-.31, -.02, 1.2), (-.41, -.02, 1.0)], .058, M("coat"), c)
    c.rotation_euler = (radians(90), 0, 0); c.location = (0, .9, .125); box("clip", (.24, .33, .012), (.62, .1, .008), M("wood"), e, .004, rot=(0, 0, .5)); box("clp", (.21, .29, .004), (.62, .1, .016), M("paper"), e, .001, rot=(0, 0, .5)); return put(e, x, z, ry)
def boxes(x, z, n, seed):
    q = random.Random(seed); y = 0
    for i in range(n): s = q.uniform(.32, .46); e = group(); box("cr", (s, s * .8, s * .7), (0, 0, s * .35), mat("card", (.30, .19, .10), .9, grime=.8), e, .006); box("tp", (.05, s * .81, s * .705), (0, 0, s * .351), mat("tape", (.42, .33, .2), .4), e, .002); put(e, x + q.uniform(-.06, .06), z + q.uniform(-.06, .06), q.uniform(-.4, .4), y); y += s * .7
def gas_valves():
    for i in range(4):
        z = -18.6 - i * .35; e = group(); rod("gp", (0, 0, 0), (0, 0, 3), .06, M("pipeG"), e, seg=16)
        for y in (.5, 2.3): rod("gf", (0, 0, y), (0, 0, y + .06), .085, M("steel"), e, seg=16)
        box("gv", (.15, .16, .17), (0, -.02, 1.2), M("steel"), e, .02); put(e, -9.8, z, pi / 2)
    e = group(); w = child(e, "gasWheel", (0, -.2, 1.2)); tube("wr", [(.17 * cos(2 * pi * i / 12), 0, .17 * sin(2 * pi * i / 12)) for i in range(12)], .022, M("red"), w, cyclic=True, res=3); [rod("ws", (0, 0, 0), (.16 * cos(pi * i / 2 + .4), 0, .16 * sin(pi * i / 2 + .4)), .013, M("red"), w, seg=8) for i in range(4)]; rod("wh", (0, .16, 0), (0, -.03, 0), .025, M("steel"), w); put(e, -9.8, -19.3, pi / 2)

def build():
    T = lambda low, high="plaster1", split=2.05, floor="floor1", ceil="ceil", trim=("dark", "steel"), **k: dict(low=low, high=high, split=split, floor=floor, ceil=ceil, trim=trim, **k)
    rooms({"*": T("tile1"), "decon": T("tile2", "tile2", 0), "contain": T("tile2", "plaster2"), "records": T("plaster1", split=0), "surgery": T("tile2", "tile2", 0), "genetics": T("tile1", "tile1", 0), "lobby": T("metal", "plaster1")})
    fl = corridor(5)
    housing_door(0, 1.86, pi, True); housing_door(-1.86, .2, pi / 2); housing_door(-1.86, -2.2, pi / 2); housing_door(1.86, .2, -pi / 2); housing_door(1.86, -2.2, -pi / 2)
    puddle(.6, -9, .42, 1); puddle(-.4, -26.5, .6, 2, streak=.8); puddle(1.0, -41, .35, 3); papers(-.8, -10.5, 6); gurney(1.25, -28.0, True); iv(1.55, -26.7); boxes(-1.5, -38.6, 2, 4); trolley(-1.45, -18.6, pi / 2); papers(.3, -44, 5)
    # fitting bay
    e = cradle(); put(e, -6, -5); solid(-6.55, -6.05, -5.45, -3.95); surgical_lamp(-6, -5, pi); lamp(-6, -5, 60, (1, .93, .82), (.5, .5), 1.95); lamp(-3.6, -3.4, 14, size=(.3, .8)); strip_light(-3.6, -3.4, 1.2); researcher(-4.0, -7.05, 1.25); puddle(-4.3, -7.0, .55, 5); papers(-3.6, -6.4, 7, .6); tank("tankF", -7.35, -2.8); trolley(-4.6, -3.0, .3); iv(-6.9, -6.5, .4, "clear"); duct(-7.5, -7.4, -2.6, -7.4); e = group(); screen(e, (0, 0, 1.6), .7, .44); put(e, -7.82, -5, pi / 2); panel(-7.86, -6.9, pi / 2)
    # reception
    desk_front(6, -9.6); solid(4.3, -10.1, 7.7, -9.1); [chair(9.45, -10.5 - i * .62, -pi / 2) for i in range(4)]; solid(9.1, -12.7, 9.8, -10.2); chair(8.2, -14.8, .4); boxes(9.3, -15.3, 3, 2); [strip_light(x, z, 1.6, x != 8 or z != -14, along="x") for x in (4, 8) for z in (-10.4, -14)]; lamp(4, -10.4, 34, size=(1.6, .3)); lamp(8, -10.4, 34, size=(1.6, .3)); lamp(4, -14, 28, size=(1.6, .3)); papers(5.4, -11, 6); vent(6, -15.88, 0, 2.5); e = group(); box("lg", (1.8, .04, 1.8), (0, 0, 0), M("dark"), e, .03); put(e, 6, -8.13, pi, 1.95); lamp(6, -8.5, 10, (1, .5, .5), (1.6, .1), 2.9)
    # decontamination
    [shower(-8.5 + (i % 3) * 2.5, -20 - (i // 3) * 4) for i in range(6)]; gas_valves(); [box("gt", (.03, 7.6, .02), (-9.6 + i * .15, 22, .012), M("steel"), None, .004) for i in range(50)]; [lamp(-6 + sx * 2, -22, 32, (.45, 1, .58), (.4, 1.6)) for sx in (-1, 1)]; strip_light(-8, -22); strip_light(-4, -22); [cylinder_tank(-9.35 + i * .02, -24.0 - i * .5, .18, 1.45, ("pipeG", "greyL", "pipeR")[i]) for i in range(3)]; solid(-9.8, -25.5, -9.0, -23.6); pipes(-2.6, -25.6, -9.4, -25.6, 2.5, (0, -1)); [rod("sr", (-2.6, y, 2.3), (-9.6, y, 2.3), .02, M("chrome")) for y in (20.0, 24.0)]
    # incubation: baked with the power on; the game dims it
    [egg_tank(i, 4 + i * 1.4, -19.2) for i in range(3)]; solid(3.5, -19.7, 7.3, -18.6); vat(8.8, -24.2); panel(2.2, -25.3, pi / 2, 1.4, "dark"); e = group(); screen(e, (0, 0, 1.6), .8, .5, (.3, .9, .8)); put(e, 9.82, -20.5, -pi / 2); [lamp(x, -22, 34, (1, .66, .30)) for x in (4.4, 7.6)]; strip_light(4.4, -22, 1.6, True, True); strip_light(7.6, -22, 1.6, True, True); duct(2.6, -25.4, 7.6, -25.4); trolley(3.2, -23.8, pi / 2); cabinet(4.4, -25.55, pi, 2, "greyL"); cabinet(5.05, -25.55, pi, None, "greyL"); solid(4.05, -25.9, 5.4, -25.2)
    # containment
    tank("tankC1", -9.1, -31, 1.25); tank("tankC2", -9.1, -37, 1.25); tank("x1", -9.2, -33, 1.1); tank("x2", -9.2, -35, 1.1); lamp(-5.5, -34, 24, (.55, 1, .95)); strip_light(-5.5, -34); alarm(-2.14, -31.2, -pi / 2); spot(-2.4, -31.2, 2.5, -5, -32, 0, 10, (1, .03, .05), .15); [box("hz", (.12, .5, .006), (-8.2, 30.6 + i * .8, .003), M("hazard"), None, .001) for i in range(10)]; pipes(-9.7, -30.3, -9.7, -37.7, 2.9, (-1, 0)); boxes(-2.7, -37.3, 3, 9); puddle(-7.4, -36.2, .5, 12); trolley(-3.0, -30.7)
    # genetics
    splicer(6, -31); bath(8.6, -36.2); tank("tankG", 3.0, -37.3, .9); lamp(6, -33, 40); strip_light(6, -33, along="x"); lamp(8.6, -36.2, 9, (.45, 1, .15), (1, .6), 1.6); cabinet(5, -37.6, pi, 1, "greyL"); cabinet(5.65, -37.6, pi, None, "greyL"); solid(4.65, -38, 6, -37.2); e = group(); screen(e, (0, 0, 1.6), .7, .44, (.4, 1, .3)); put(e, 9.82, -33, -pi / 2); trolley(3.0, -30.8, 0); iv(9.3, -31, .5)
    # records
    [cabinet(-9.6, -45.4 - i * .62, pi / 2, (None, 2, None, 1, None)[i]) for i in range(5)]; [cabinet(-4.3 - i * .62, -49.6, pi, (None, 3, None)[i]) for i in range(3)]; solid(-5.9, -50, -3.9, -49.2); solid(-10, -48.6, -9.2, -45.0); terminal(-9.4, -43, pi / 2); solid(-9.8, -43.45, -8.95, -42.55); [lamp(-6, z, 26, (.7, .82, 1)) for z in (-44, -48)]; strip_light(-6, -44); strip_light(-6, -48); papers(-8.4, -46.4, 16, .9); boxes(-2.7, -42.8, 3, 21); boxes(-3.2, -48.9, 2, 22)
    # surgery
    op_table(6, -44.2); surgical_lamp(6, -44.2, 0); lamp(6, -44.2, 75, (1, .95, .86), (.5, .5), 1.95); specimen_tray(6, -44.55, .93); med_cabinet(9.6, -48.8, -pi / 2); gurney(3.2, -49.0); solid(2.75, -50, 3.65, -48); trolley(7.3, -43.9, .2); iv(4.9, -43.4); puddle(6.5, -45.4, .5, 31); [strip_light(x, -47.6, 1.4, x < 6) for x in (4.4, 7.6)]; lamp(4.4, -47.6, 14, (.8, .95, 1)); chair(8.9, -43, -2.4); e = group(); screen(e, (0, 0, 1.6), .7, .44, (1, .2, .2)); put(e, 9.82, -44.2, -pi / 2)
    # lobby
    lift(); [lamp(x, -59, 52, (1, .20, .20), (.4, 2.4)) for x in (-3.4, 3.4)]; lamp(0, -58.6, 40, (1, .93, .88), (1, 1)); lamp(0, -63.4, 26, (.9, .95, 1), (1.6, .3)); strip_light(0, -63.4, 1.6, along="x"); [box("fs", (.5, 11.4, .012), (s * 2.6, 59, .006), M("hazard"), None, .003) for s in ()]; [e for e in [group() for _ in range(2)]]
    for s in (-1, 1):
        for z in (-55.5, -59, -62.5): e = group(); box("col", (.34, .5, 3), (0, 0, 1.5), M("greyL"), e, .03); box("cl", (.04, .02, 2.2), (0, -.255, 1.4), M("ledR"), e, .003); put(e, s * 5.7, z, -s * pi / 2)
        e = group(); box("lg", (2.0, .04, 2.0), (0, 0, 0), M("dark"), e, .03); put(e, s * 3.6, -64.85, 0, 1.8); duct(s * 4.6, -53.6, s * 4.6, -64.6)
    pipes(-5.82, -53.4, -5.82, -64.7, 2.9, (-1, 0))
    return fl
FACE = dict(orderly=(6.6, -12, -pi / 2, 1), scrubber=(-6.6, -22, pi / 2, 1), sentry=(-6.6, -34, pi / 2, 1), custodian=(-6.6, -46, pi / 2, 1), curator=(0, -59, 0, 1.3))
