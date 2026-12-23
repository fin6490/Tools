"""the serums, as things you could pick up: one sheet of pictures. Called by table.py items"""
from table import *
from props import *
def syringe(e, liquid, needle=True):
    g = mat("gl_" + liquid[0], (.85, .95, .95), .04, trans=1, alpha=.2); rod("b", (0, -.045, 0), (0, .045, 0), .0125, g, e, seg=28); rod("l", (0, -.042, 0), (0, .012, 0), .0105, mat("lq_" + liquid[0], liquid[1], .1, emit=liquid[1], k=.5, coat=1), e, seg=24)
    rod("pl", (0, .014, 0), (0, .090, 0), .004, M("steel"), e); rod("pd", (0, .010, 0), (0, .016, 0), .011, M("rubber"), e, seg=24); rod("pt", (0, .088, 0), (0, .093, 0), .013, M("steel"), e, seg=24); rod("fl", (0, .044, 0), (0, .048, 0), .020, M("steel"), e, seg=24); rod("nk", (0, -.056, 0), (0, -.044, 0), .005, M("steel"), e, r2=.009)
    if needle: rod("nd", (0, -.105, 0), (0, -.055, 0), .0011, M("chrome"), e, seg=8, bevel=0)
def adrenaline(e):
    Y = worn("yel", (.62, .36, .02), k=.60, scr=.3, rough=.35); rod("b", (0, -.06, 0), (0, .05, 0), .0165, Y, e, seg=36); rod("c", (0, .05, 0), (0, .078, 0), .0145, M("black"), e, seg=32); rod("n", (0, -.075, 0), (0, -.058, 0), .0125, M("red"), e, seg=32); rod("bd", (0, -.012, 0), (0, -.004, 0), .0170, M("black"), e, seg=36, bevel=0); rod("bd", (0, .004, 0), (0, .012, 0), .0170, M("black"), e, seg=36, bevel=0); box("w", (.012, .040, .002), (0, .030, .0162), M("cream"), e, .001)
def coagulant(e):
    b = loft("bag", [(-.052, .030, .006), (-.046, .040, .013), (0, .043, .018), (.040, .040, .012), (.052, .030, .005)], mat("bld", (.22, .004, .008), .08, coat=1), e, seg=40, sub=1); b.rotation_euler = (radians(-90), 0, 0); box("lb", (.046, .044, .001), (0, -.004, .0178), mat("lbl", (.62, .60, .54), .8, grime=.6), e, .003); text("t", "17", .030, (0, -.004, .0190), (0, 0, 0), M("red"), e)
    for x in (-.012, .012): tube("tb", [(x, .050, 0), (x * 1.4, .075, .004), (x * 3, .092, .0)], .0035, mat("tbr", (.30, .02, .02), .2, coat=.6), e)
    box("hng", (.050, .010, .004), (0, .054, 0), M("cream"), e, .002)
def dart(e):
    syringe(e, ("teal", (.02, .55, .42)))
    for i in range(5): t = 2 * pi * i / 5; o = box("f", (.002, .040, .026), (.014 * cos(t), .088, .014 * sin(t)), M("red") if i % 2 else M("cream"), e, .001, rot=(0, -t + pi / 2, 0))
def hormone(e): syringe(e, ("grn", (.18, .60, .03)), True)
def mutagen(e): syringe(e, ("vio", (.38, .05, .70)), True); box("tp", (.028, .018, .0265), (0, -.020, 0), mat("tape", (.60, .55, .40), .9, grime=.8), e, .004)
def tester(e):
    B = worn("testB", (.55, .20, .02), k=.60, scr=.3, rough=.5); box("b", (.058, .088, .024), (0, .0, .0), B, e, .008); box("f", (.046, .034, .004), (0, .020, .0125), M("black"), e, .003); box("s", (.040, .027, .002), (0, .020, .0148), mat("dialf", (.55, .55, .40), .4, emit=(.6, .62, .35), k=.35), e, .001); box("nd", (.0014, .022, .001), (.006, .020, .0164), M("red"), e, 0, rot=(0, 0, -.5)); rod("kn", (0, -.020, .010), (0, -.020, .020), .0115, M("black"), e, seg=24); box("kl", (.002, .010, .001), (0, -.014, .0206), M("cream"), e, 0)
    for x, c in ((-.012, "red"), (.012, "black")): tube("w", [(x, -.042, 0), (x * 2.2, -.066, .006), (x * 3.4, -.070, .004), (x * 3.8, -.050, 0), (x * 3.4, -.015, .0)], .0028, M(c), e); rod("p", (x * 3.4, -.016, 0), (x * 3.4, .020, 0), .0044, M(c), e, seg=12); rod("pt", (x * 3.4, .020, 0), (x * 3.4, .036, 0), .0012, M("chrome"), e, seg=8, bevel=0)
def puller(e):
    for s in (-1, 1):
        tube("h", [(s * .004, .0, 0), (s * .016, -.030, 0), (s * .020, -.060, 0), (s * .014, -.092, 0)], .0062, M("red"), e, res=8); tube("j", [(s * -.004, .0, 0), (s * .014, .024, 0), (s * .020, .044, 0), (s * .008, .066, 0)], .0052, M("steel"), e, res=8); ball("t", .0062, (s * .008, .066, 0), M("rubber"), e)
    rod("ax", (0, 0, -.007), (0, 0, .007), .0085, M("steel"), e, seg=20)
def lead_(e):
    tube("c", [(.034 * cos(t) * (1 - t * .006), .010 + .034 * sin(t), .003 + t * .0011) for t in [i * .3 for i in range(64)]], .0052, mat("cabr", (.30, .018, .020), .45, grime=.4), e, res=2)
    for s in (-1, 1): box("cl", (.012, .046, .010), (s * .026, -.052, .012), M("copper"), e, .003, rot=(0, 0, s * .25)); box("cg", (.015, .024, .014), (s * .022, -.036, .012), M("red" if s < 0 else "black"), e, .004, rot=(0, 0, s * .25))
def sedative(e):
    b = loft("bt", [(-.052, .024, .024), (-.048, .027, .027), (.018, .027, .027), (.032, .012, .012), (.044, .012, .012)], mat("amber", (.30, .09, .010), .12, coat=.8), e, seg=40); b.rotation_euler = (radians(-90), 0, 0); rod("cp", (0, .042, 0), (0, .062, 0), .0145, M("cream"), e, seg=28); box("lb", (.040, .036, .0545), (0, -.018, 0), mat("lbl", (.62, .60, .54), .8, grime=.6), e, .018); text("z", "Zz", .024, (0, -.018, .0282), (0, 0, 0), M("black"), e)
ALL = dict(adrenaline=adrenaline, coagulant=coagulant, dart=dart, hormone=hormone, mutagen=mutagen, tester=tester, puller=puller, lead=lead_, sedative=sedative)
def sheet(out, S=192):
    from PIL import Image
    sc = bpy.context.scene; sc.render.film_transparent = True; ims = []
    for i, (k, f) in enumerate(ALL.items()):
        e = group(k); f(e); e.rotation_euler = (radians(14), radians(-12), radians(-38)); e.location = (i * 1.0, 0, 0)
        area((i - .25, -.22, .5), (i, 0, 0), .22, 5.0, (1, .84, .60)); area((i + .4, .25, .2), (i, 0, 0), .3, 2.2, (1, .22, .18)); area((i - .3, .4, .25), (i, 0, 0), .3, 1.4, (.5, .9, .8))
    for i, k in enumerate(ALL): p = f"{out}/it_{k}.png"; shot(p, (i, 0, .9), (i, 0, 0), 150, S, S, 40, .4, (0, 0, 0), 0); ims.append(Image.open(p).convert("RGBA"))
    o = Image.new("RGBA", (S * len(ims), S)); [o.paste(im, (i * S, 0)) for i, im in enumerate(ims)]; o.save(f"{out}/items.webp", quality=88); print("ORDER", ",".join(ALL))
