"""The 24 trophy pals and their egg, as glossy little figures.
    python pals.py <out folder> [size] [samples] [names…]
Each is rendered twice, eyes open (<name>.png) and shut (<name>_shut.png), so it can blink.
Pals look at -y. Side-on bodies are built nose to -x inside side(), which turns them to match."""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import sealib as S
from sealib import *

OPEN, SHUT = [], []
D = math.radians
def vinyl(n, col, **k): return mat(n, col, k.pop('rough', .32), coat=k.pop('coat', .75), sss=k.pop('sss', .06), **k)
def dark(): return mat('ink', '#1b1330', .06, coat=1)


class Ell:
    """An ellipsoid to stick things on. at(az, el): degrees round from the front, and up."""
    def __init__(s, c, r): s.c, s.r = Vector(c), Vector(r)
    def at(s, az, el, out=0):
        d = Vector((math.sin(D(az)) * math.cos(D(el)), -math.cos(D(az)) * math.cos(D(el)), math.sin(D(el)))); n = Vector((d.x / s.r.x, d.y / s.r.y, d.z / s.r.z)).normalized()
        return s.c + Vector((d.x * s.r.x, d.y * s.r.y, d.z * s.r.z)) + n * out, n
    def body(s, e, m, seg=64): return ball('body', 1, m, seg, parent=e, loc=s.c, scale=tuple(s.r))


def peg(e, pn, up=(0, 0, 1), spin=0):
    """An empty standing on a surface, its -y pointing outwards."""
    p, n = pn; y = -Vector(n).normalized(); u = Vector(up); z = (u - u.dot(y) * y).normalized(); x = y.cross(z)
    o = empty('peg', parent=e); o.matrix_local = Matrix.Translation(p) @ Matrix((x, y, z)).transposed().to_4x4() @ Matrix.Rotation(D(spin), 4, 'Y'); return o
def side(e): return empty('side', parent=e, rot=(0, 0, math.pi / 2))
def dome_eye(e, pn, r, white=False):
    p = peg(e, pn); k = dict(parent=p)
    o = [ball('ey', r, dark(), 36, scale=(1, .5, 1.12), **k), ball('ir', r * .62, mat('ir', '#7d66e0', .3, emit=.25), 24, loc=(0, -r * .27, -r * .42), scale=(1, .42, .66), **k),
         ball('h1', r * .33, mat('h1', '#ffffff', .3, emit=1.6), 20, loc=(r * .3, -r * .42, r * .44), scale=(1, .45, 1), **k), ball('h2', r * .16, mat('h2', '#ffffff', .3, emit=1.6), 14, loc=(-r * .36, -r * .46, -r * .3), scale=(1, .5, 1), **k)]
    OPEN.extend(o); SHUT.append(tube('lid', [(-r * .95, r * .1, r * .1), (-r * .55, -r * .06, -r * .28), (0, -r * .1, -r * .42), (r * .55, -r * .06, -r * .28), (r * .95, r * .1, r * .1)], r * .16, dark(), [.6, 1, 1.1, 1, .6], **k))
    if white: ball('wh', r * 1.36, vinyl('wh', '#ffffff'), 30, loc=(0, r * .22, 0), scale=(1, .42, 1.1), **k)
def cheek(e, pn, r): ball('ck', r, mat('ck', '#ff7fa6', .6, sss=.2), 24, parent=peg(e, pn), scale=(1.15, .16, .72))
def smile(e, pn, w=.16, d=.09, t=.03, open_=False):
    p = peg(e, pn)
    if open_: ball('mo', w, mat('mo', '#7a1c34', .5), 24, parent=p, scale=(1, .3, .8)); ball('to', w * .6, mat('to', '#ff7f92', .5), 18, parent=p, loc=(0, -w * .16, -w * .36), scale=(1, .3, .55)); return
    tube('sm', [(-w, .02, d * .55), (-w * .55, -.015, -d * .3), (0, -.02, -d * .6), (w * .55, -.015, -d * .3), (w, .02, d * .55)], t, dark(), [.55, 1, 1.05, 1, .55], parent=p)
def face(e, E, az=25, el=4, r=.21, cel=-15, caz=None, ck=.15, mel=-13, mw=.15, **k):
    for s in (-1, 1): dome_eye(e, E.at(s * az, el), r, k.get('white', False)); cheek(e, E.at(s * (caz or az * 1.62), cel), ck)
    if mw: smile(e, E.at(0, mel), mw, mw * .62, open_=k.get('open_', False))
def crescent(t0=0, n=9): return [2 * math.pi * i / n + t0 for i in range(n)]
def blob(e, m, tail, front=(1, .95, 1.0), n=9, seg=64):
    """A round-fronted swimmer: an ellipsoid nose running into tail sections (x, z, half height, half width)."""
    a, h, w = front; secs = [(-a * math.cos(math.pi / 2 * i / n), 0, h * math.sin(math.pi / 2 * i / n), w * math.sin(math.pi / 2 * i / n)) for i in range(n + 1)] + tail; loft('body', secs, m, seg, 90, parent=e); return secs
def flat(e, name, outline, m, th=.1, bev=.05, loc=(0, 0, 0), rot=(0, 0, 0), **k): return fin(name, outline, th, m, bev, parent=e, loc=loc, rot=tuple(D(a) for a in rot), **k)
def cone(e, p, d, r, h, m, seg=16):
    o = lathe('cone', [(-.05, r), (h * .5, r * .56), (h * .92, r * .14), (h, 0)], m, 'z', seg=seg, parent=e, loc=p); o.rotation_euler = Vector(d).to_track_quat('Z', 'Y').to_euler(); return o
def tentacle(e, pts, r, m, sucker=None, taper=None, **k):
    n = len(pts); tube('tent', pts, r, m, taper or [1.25 - .95 * i / (n - 1) for i in range(n)], parent=e, **k)
def sparkle(e, p, r, m=None): m = m or mat('spk', '#ffe27a', .3, emit=1.4); flat(e, 'spk', [(r * (1 if i % 2 == 0 else .3) * math.sin(i * math.pi / 4), r * (1 if i % 2 == 0 else .3) * math.cos(i * math.pi / 4)) for i in range(8)], m, r * .3, r * .1, p)
def teeth(e, E, az, el, n, h, m=None, down=True, droop=0):
    m = m or mat('tooth', '#ffffff', .25, coat=.6)
    for i in range(n):
        t = (i / (n - 1) - .5) * 2; p, nn = E.at(t * az, el + droop * t * t); cone(e, p - nn * .03, (nn.x * .25, nn.y * .25, -1 if down else 1), .06, h, m, 10)


# ------------------------------------------------ bronze ------------------------------------------------
def krill(e):
    pk, dp = vinyl('pk', '#ff8fae', sss=.25), vinyl('dp', '#f0607f', sss=.2); E = Ell((0, -.35, .25), (.82, .8, .78)); E.body(e, pk); face(e, E, 27, 6, .22)
    P = [(0, .35, .12), (0, .8, .06), (0, 1.22, -.08), (0, 1.58, -.3), (0, 1.84, -.6)]
    for i, p in enumerate(P): ball('seg', (.66, .6, .53, .45, .36)[i], pk if i % 2 else dp, 36, parent=e, loc=p, scale=(1, .72, 1))
    for a in (-32, 0, 32): flat(e, 'fan', [(0, 0), (.2, -.3), (.16, -.72), (-.16, -.72), (-.2, -.3)], dp, .08, .035, (0, 1.95, -.78), (-34, a, 0))
    for s in (-1, 1):
        tube('ant', [(s * .28, -.75, .9), (s * .5, -1.0, 1.35), (s * .95, -.95, 1.62), (s * 1.4, -.7, 1.55)], .04, dp, [1.2, 1, .8, .4], parent=e); tube('ant2', [(s * .18, -.8, .94), (s * .22, -1.1, 1.3), (s * .42, -1.25, 1.55)], .034, dp, [1.2, 1, .4], parent=e)
        for i in range(4): tube('leg', [(s * .3, .1 + i * .34, -.3 - i * .08), (s * .5, .05 + i * .34, -.68 - i * .07), (s * .42, -.08 + i * .34, -.92 - i * .07)], .05, dp, [1.2, 1, .5], parent=e)
def claw(e, p, s, m, k=1, rot=0):
    """A plump pincer: a palm, a big finger that curls over, and a thumb. Its wrist is where the arm comes in."""
    c = empty('claw', parent=e, loc=p, rot=(0, D(rot), 0), scale=(s * k, k, k))
    ball('pin', .3, m, 36, parent=c, loc=(-.06, 0, -.04), scale=(1.12, .84, 1.05)); tube('pin', [(-.1, 0, -.02), (-.3, 0, .22), (-.36, 0, .5), (-.24, 0, .76), (-.06, 0, .92)], .25, m, [1.0, 1.12, .98, .62, .14], parent=c)
    tube('thumb', [(.06, 0, 0), (.27, 0, .16), (.36, 0, .4), (.28, 0, .64)], .185, m, [1.0, 1.08, .8, .16], parent=c); ball('pin', .185, m, 24, parent=c, loc=(-.0, 0, -.31), scale=(1, .95, .7)); return c
def crab(e):
    r = vinyl('r', '#ff6a45', grad=[(-.8, '#ffd9b8'), (-.35, '#ffb48c'), (-.05, '#ff6a45'), (.8, '#f04a30')]); d = vinyl('d', '#f2512f'); E = Ell((0, 0, 0), (1.12, .8, .74)); E.body(e, r); smile(e, E.at(0, 4), .2, .12, .036)
    for s in (-1, 1):
        cheek(e, E.at(s * 34, 2), .16); tube('st', [(s * .34, -.2, .55), (s * .38, -.24, .9)], .12, d, parent=e); H = Ell((s * .39, -.26, 1.1), (.33, .33, .33)); H.body(e, d, 36); dome_eye(e, H.at(0, 0, -.03), .22)
        tube('arm', [(s * .92, -.2, .1), (s * 1.4, -.3, .15), (s * 1.47, -.31, .42), (s * 1.46, -.32, .7)], .15, d, parent=e); claw(e, (s * 1.48, -.32, .92), -s, d, .95, s * 10)
        for i in range(3): a = .1 + i * .3; tube('leg', [(s * .75, a - .2, -.35), (s * (1.28 - i * .05), a - .25, -.42), (s * (1.42 - i * .1), a - .3, -.92)], .1, d, [1.2, 1, .45], parent=e)
def puffer(e):
    y = vinyl('y', '#ffc93f', grad=[(-1, '#fff6d8'), (-.4, '#fff0c0'), (-.12, '#ffd257'), (.5, '#ffbe2e'), (1, '#f09a1a')], spots=(3.4, '#e08a12', .13)); o = vinyl('o', '#f5a21f'); E = Ell((0, 0, 0), (1, 1, .96)); E.body(e, y); face(e, E, 27, 10, .23, -8, ck=.15, mw=0)
    torus('lips', .12, .055, vinyl('lp', '#ff8f7a'), 'y', parent=peg(e, E.at(0, -9))); lathe('mo', [(0, 0), (0, .12)], dark(), 'y', parent=peg(e, E.at(0, -9)))
    for i in range(70):
        z = 1 - 2 * (i + .5) / 70; a = i * 2.39996; az, el = math.degrees(math.atan2(math.sin(a), -math.cos(a))), math.degrees(math.asin(z))
        if abs(az) < 58 and -42 < el < 42: continue
        p, n = E.at(az, el); cone(e, p, n, .075, .24, o, 10)
    for s in (-1, 1): flat(e, 'pf', [(0, .16), (.32, .3), (.5, .02), (.34, -.26), (0, -.18)], o, .1, .045, (s * .93, -.18, -.12), (0, 0, 180 if s < 0 else 0)).scale = (1, 1, 1)
    b = side(e); flat(b, 'tail', [(.9, .12), (1.2, .42), (1.58, .5), (1.46, 0), (1.58, -.46), (1.2, -.36), (.9, -.12)], o, .12, .05); flat(b, 'd', [(.1, .9), (.4, 1.34), (.75, 1.16), (.72, .6)], o, .12, .05)
def starfish(e):
    m = vinyl('m', '#ffad33', grad=[(-1.3, '#ff8a1c'), (.2, '#ffb038'), (1.4, '#ffd066')]); rings, n, seg = [], 26, 150
    def R(a): c = math.cos(2.5 * a) ** 2; return .72 + .72 * c ** 1.5
    for sgn in (-1, 1):
        for j in (range(n + 1) if sgn < 0 else range(n - 1, -1, -1)): q = j / n; rings.append([(q * R(a) * math.sin(a), sgn * .46 * (1 - q ** 2.4) ** .55, q * R(a) * math.cos(a)) for a in [2 * math.pi * i / seg for i in range(seg)]])
    skin(rings, 'star', m, parent=e); E = Ell((0, .1, .02), (1.0, .56, 1.0)); face(e, E, 16, 6, .2, -7, caz=27, ck=.13, mel=-9, mw=.13)
    for i in range(5):
        a = 2 * math.pi * i / 5
        for q, r in ((.98, .07), (1.2, .05)): ball('b', r, vinyl('b', '#ffe6a8'), 16, parent=e, loc=(q * math.sin(a), -.3 if q < 1 else -.17, q * math.cos(a)))
    sparkle(e, (1.25, -.2, 1.25), .3)
# ------------------------------------------------ silver ------------------------------------------------
def turtle(e):
    sk = vinyl('sk', '#6fce7c', grad=[(-.6, '#9be39a'), (.6, '#5cbd70')]); sh = vinyl('sh', '#3f9d55', cells=(1.7, '#1f6a3c'), grad=[(0, '#7a5a34'), (.2, '#3f9d55'), (1, '#58b868')]); E = Ell((0, -1.0, .32), (.66, .62, .62)); ball('shell', 1, sh, 64, parent=e, loc=(0, .25, 0), scale=(1.02, 1.12, .92))
    lathe('rim', [(-.14, .9), (-.16, 1.12), (-.02, 1.2), (.08, 1.1), (.06, .9)], vinyl('rm', '#e8d9a0'), 'z', parent=e, loc=(0, .25, -.12), scale=(.96, 1.05, 1)); ball('bel', .9, vinyl('bl', '#f3e6b4'), 40, parent=e, loc=(0, .25, -.28), scale=(1, 1.1, .5)); tube('neck', [(0, -.4, 0), (0, -.85, .2)], .34, sk, parent=e)
    E.body(e, sk); face(e, E, 28, 6, .18, -14, ck=.12, mw=.12)
    for s in (-1, 1):
        flat(e, 'ff', [(0, .22), (.5, .2), (.98, -.14), (1.02, -.36), (.6, -.36), (0, -.2)], sk, .18, .08, (s * .7, -.4, -.32), (0, 22 if s > 0 else 158, -18 * s) if s > 0 else (180, 158, 18)); ball('bf', .3, sk, 28, parent=e, loc=(s * .72, 1.0, -.5), scale=(1.1, 1, .6))
    cone(e, (0, 1.3, -.3), (0, 1, -.1), .13, .4, sk)
def octopus(e):
    m = vinyl('m', '#a978f0', sss=.12, grad=[(-1, '#8a55dc'), (.4, '#a978f0'), (1.4, '#c9a4ff')], spots=(2.4, '#c9a4ff', .16)); m2 = vinyl('m2', '#9762e6', sss=.12); E = Ell((0, 0, .42), (.98, .92, 1.0)); E.body(e, m); face(e, E, 25, -8, .22, -26, ck=.15, mel=-25)
    for i in range(8):
        a = 2 * math.pi * (i + .5) / 8; c, s = math.sin(a), -math.cos(a); k = 1 + .16 * (i % 2); pts = [(.45 * c, .42 * s, -.2), (.72 * c, .66 * s, -.62), (1.0 * k * c, .92 * k * s, -.98), (1.34 * k * c, 1.2 * k * s, -.98), (1.5 * k * c, 1.36 * k * s, -.66), (1.32 * k * c, 1.2 * k * s, -.5)]
        tentacle(e, pts, .22, m2, taper=[1.5, 1.35, 1.05, .8, .55, .28])
def horse(e, col, belly, fcol, leaf=False):
    m = vinyl('m', col, sss=.1); bl = vinyl('bl', belly); f = vinyl('f', fcol); b = side(e); H = Ell((0, -.05, 1.05), (.62, .64, .6)); H.body(e, m)
    lathe('sn', [(0, .27), (.3, .2), (.62, .18), (.72, .23), (.8, .2), (.8, 0)], m, 'x', parent=b, loc=(-.55, 0, .92), rot=(0, D(180 - 8), 0)); face(e, H, 56, 14, .21, -6, caz=74, ck=.12, mw=0)
    P = [(.12, 0, .7), (.36, 0, .2), (.24, 0, -.3), (.05, 0, -.75), (.12, 0, -1.2), (.42, 0, -1.5), (.8, 0, -1.42), (.92, 0, -1.1), (.7, 0, -.92), (.52, 0, -1.08)]; T = [1.0, 1.25, 1.32, 1.05, .76, .56, .44, .34, .26, .16]
    tube('bod', P, .42, m, T, parent=b); C = spline([(*p, t) for p, t in zip(P, T)], 40)
    for i in range(3, 27, 2): x, y, z, t = C[i]; x2, _, z2, _ = C[i + 1]; o = torus('rg', .42 * t * .965, .04, bl, 'z', parent=b, loc=(x, 0, z)); o.rotation_euler = Vector((x2 - x, 0, z2 - z)).to_track_quat('Z', 'Y').to_euler()
    for i, (x, z, a) in enumerate(((-.12, 1.6, -14), (.16, 1.62, 8), (.42, 1.48, 34), (.56, 1.22, 62))): cone(b, (x, 0, z), (math.sin(D(a)), 0, math.cos(D(a))), .12, .36, f)
    flat(b, 'dor', [(.74, .3), (1.2, .42), (1.36, .02), (1.18, -.36), (.7, -.28)], f, .1, .045)
    for s in (-1, 1): flat(b, 'ear', [(0, 0), (.34, .2), (.42, -.06), (.22, -.24)], f, .08, .035, (.34, s * .55, .92), (0, 0, s * 38))
    if leaf:
        for x, z, a, k in ((.62, .1, 20, 1), (.5, -.85, 60, .9), (-.32, -.35, 165, .85), (.2, -1.62, 250, .75), (1.0, -1.5, 310, .7), (-.1, 1.55, 100, .8)):
            q = empty('lf', parent=b, loc=(x, 0, z), rot=(0, -D(a), 0), scale=k); tube('stk', [(0, 0, 0), (.3, 0, .02), (.52, 0, .06)], .05, m, parent=q); flat(q, 'l1', [(.4, .02), (.62, .26), (1.0, .3), (.86, .04), (.58, -.1)], f, .08, .035); flat(q, 'l2', [(.4, 0), (.52, -.3), (.8, -.46), (.76, -.16)], f, .08, .035)
def seahorse(e): horse(e, '#ffb04a', '#ffe0a0', '#ff8a2a')
def clownfish(e):
    o = vinyl('o', '#ff8630', grad=[(-1, '#ffa95a'), (.2, '#ff8226'), (1, '#f2661a')]); w, k = vinyl('w', '#ffffff'), vinyl('k', '#33264a'); b = side(e); secs = blob(b, o, [(.45, 0, .84, .76), (.95, .02, .5, .42), (1.35, .04, .24, .16), (1.5, .04, .2, .12)], (1, .95, .88))
    C = spline(secs, 160)
    def band(x0, x1, m, out): c = [q for q in C if x0 <= q[0] <= x1]; loft('band', [(x, z, h + out, wd + out) for x, z, h, wd in c[::3] + [c[-1]]], m, 64, 24, parent=b)
    for a, z in ((-.4, .02), (.48, .8), (1.22, 1.42)): band(a - .05, z + .05, k, .012); band(a, z, w, .026)
    E = Ell((0, 0, 0), (.88, 1, .95)); face(e, E, 27, 8, .21, -9, caz=40, ck=.13, mw=.14)
    flat(b, 'tail', [(1.4, .1), (1.75, .5), (2.2, .56), (2.3, .04), (2.2, -.48), (1.75, -.42), (1.4, -.04)], o, .13, .055); flat(b, 'dor', [(-.35, .86), (-.1, 1.26), (.4, 1.24), (.62, 1.02), (.95, 1.05), (1.1, .4), (.4, .7)], o, .13, .055)
    for s in (-1, 1): flat(b, 'pec', [(0, .1), (.4, .3), (.66, .02), (.5, -.34), (.05, -.2)], o, .12, .05, (.02, s * .84, -.22), (0, 0, s * 42))
# ------------------------------------------------ gold ------------------------------------------------
TAIL = [(.5, .04, .82, .84), (1.05, .16, .56, .54), (1.55, .36, .32, .28), (1.95, .62, .18, .14), (2.15, .8, .13, .1)]
def flukes(b, m, at=(2.1, 0, .78), k=1):
    q = empty('fl', parent=b, loc=at, rot=(0, D(-38), 0), scale=k)
    for s in (-1, 1): o = flat(q, 'fluke', [(-.08, 0), (.02, .34), (.34, .82), (.62, .86), (.56, .44), (.44, 0)], m, .15, .065); o.rotation_euler = (D(-90 if s > 0 else 90), 0, 0)
def flips(b, m, at=(-.05, .8, -.38), k=1, droop=34):
    for s in (-1, 1): q = empty('fp', parent=b, loc=(at[0], s * at[1], at[2]), rot=(D(-s * droop), 0, D(s * 8)), scale=k); o = flat(q, 'flip', [(-.22, 0), (-.12, .42), (.3, .92), (.58, .9), (.5, .42), (.3, 0)], m, .17, .07); o.rotation_euler = (D(-90 if s > 0 else 90), 0, 0)
def dolphin(e):
    m = vinyl('m', '#4fa8ea', grad=[(-1, '#ffffff'), (-.42, '#f0f8ff'), (-.24, '#5fb2f0'), (.4, '#4aa2e6'), (1, '#3482c8')]); f = vinyl('f', '#3a8cd4'); b = side(e); blob(b, m, TAIL, (1, .95, .95)); E = Ell((0, 0, 0), (.95, 1, .95))
    loft('beak', [(-1.5, -.2, 0, 0), (-1.46, -.2, .12, .17), (-1.25, -.19, .19, .27), (-.95, -.16, .27, .38), (-.7, -.12, .3, .42)], m, 48, 40, parent=b); face(e, E, 33, 12, .2, -8, caz=47, ck=.13, mw=0); tube('sm', [(-.98, -.42, -.12), (-1.2, -.33, -.24), (-1.44, -.16, -.245), (-1.5, 0, -.245), (-1.44, .16, -.245), (-1.2, .33, -.24), (-.98, .42, -.12)], .024, dark(), parent=b)
    flat(b, 'dor', [(-.1, .84), (.22, 1.3), (.72, 1.62), (.66, 1.15), (.78, .62)], f, .16, .07); flukes(b, f); flips(b, f)
def sharky(e, col, deep, belly, mean=False):
    m = vinyl('m', col, rough=.42, grad=[(-1, '#ffffff'), (-.4, belly), (-.22, col), (.4, col), (1, deep)]); f = vinyl('f', deep, rough=.42); b = side(e); blob(b, m, [(.5, .02, .84, .84), (1.1, .1, .54, .5), (1.65, .2, .26, .22), (2.0, .28, .16, .12)], (1.12, .97, 1.0)); E = Ell((0, 0, 0), (1.0, 1.12, .97))
    for s in (-1, 1): dome_eye(e, E.at(s * 31, 14), .2); cheek(e, E.at(s * 47, -2), .13)
    if mean:
        for s in (-1, 1): p = peg(e, E.at(s * 31, 14)); tube('brow', [(-s * .24, -.13, .16), (0, -.15, .25), (s * .24, -.1, .32)], .05, f, [1, 1.1, .6], parent=p)
    mo = [E.at(a, -17 + 11 * (a / 40) ** 2, .012)[0] for a in range(-40, 41, 8)]; lo = [E.at(a, -17 - (26 if mean else 17) * (1 - (a / 40) ** 2) + 11 * (a / 40) ** 2, .012)[0] for a in range(-40, 41, 8)]
    skin([[p.lerp(q, j / 6) if 0 else E.at(a, (-17 + 11 * (a / 40) ** 2) - (26 if mean else 17) * (1 - (a / 40) ** 2) * j / 6, .014)[0] for a in range(-40, 41, 4)] for j in range(7)], 'mouth', mat('gum', '#6e1730', .5), close=False, parent=e) if mo and lo else None
    n = 9; tw = mat('tooth', '#ffffff', .2, coat=.8)
    for i in range(n):
        a = -33 + 66 * i / (n - 1); u = E.at(a, -16 + 11 * (a / 40) ** 2, .01); cone(e, u[0], (u[1].x * .2, u[1].y * .2, -1), .075, .2 if mean else .15, tw, 10)
        if mean and 0 < i < n - 1: a2 = a * .93; v = E.at(a2, -17 - 25 * (1 - (a2 / 40) ** 2) + 11 * (a2 / 40) ** 2, .01); cone(e, v[0], (v[1].x * .2, v[1].y * .2, 1), .065, .16, tw, 10)
    for s in (-1, 1):
        for i in range(3): x = .22 + i * .17; w = 1.0 - .1 * i; tube('gill', [(x, s * (w * .86), .3), (x + .05, s * (w * .965), .08), (x, s * (w * .95), -.16)], .024, mat('gl', '#22364a', .5), parent=b)
    flat(b, 'dor', [(-.15, .86), (.25, 1.45), (.78, 1.86), (.72, 1.25), (.92, .6)], f, .17, .075); flat(b, 'tail', [(1.85, .26), (2.2, .82), (2.75, 1.3), (2.62, .7), (2.42, .28), (2.6, -.1), (2.62, -.48), (2.15, -.05)], f, .15, .065); flips(b, f, (0, .86, -.34), 1.08, 30)
def shark(e): sharky(e, '#8fa9bd', '#6f8ca3', '#f2f7fa')
def jellyfish(e):
    m = vinyl('m', '#ff9ede', sss=.45, grad=[(-.4, '#ffc4ea'), (.3, '#ff9ede'), (1.2, '#ffc9f0')]); d = vinyl('d', '#f277c8', sss=.3); L = vinyl('L', '#e59bff', sss=.3); E = Ell((0, 0, .12), (1.08, 1.02, 1.0))
    prof = [(.12 + 1.0 * math.cos(math.pi / 2 * i / 24), math.sin(math.pi / 2 * i / 24)) for i in range(25)] + [(-.02, 1.03), (-.16, 1.05), (-.28, .98), (-.24, .8), (-.05, .6), (0, 0)]
    skin([[(1.08 * r * math.cos(a), 1.02 * r * math.sin(a), z + (.07 * math.cos(10 * a) if z < .02 and r > .7 else 0)) for a in [2 * math.pi * i / 120 for i in range(120)]] for z, r in prof], 'bell', m, parent=e); face(e, E, 25, 7, .22, -5, ck=.15, mel=-3)
    for i in range(10): a = 2 * math.pi * i / 10; ball('fr', .15, d, 20, parent=e, loc=(1.0 * math.cos(a), .95 * math.sin(a), -.2), scale=(1, 1, .8))
    for i in range(6): a = 2 * math.pi * (i + .5) / 6; x, y = .62 * math.cos(a), .55 * math.sin(a); tentacle(e, [(x + .15 * math.sin(i * 2 + j * 1.3), y, -.15 - (1.45 + .2 * (i % 2)) * j / 6) for j in range(7)], .13, L if i % 2 else d)
def lobster(e):
    r = vinyl('r', '#ee3f3f', grad=[(-1.6, '#c9252f'), (0, '#ee4040'), (1, '#ff6558')]); d = vinyl('d', '#d92f38'); E = Ell((0, 0, .35), (.84, .8, .84)); E.body(e, r); face(e, E, 26, 6, .22, -14, ck=.14, open_=False)
    for i, (z, w) in enumerate(((-.42, .56), (-.76, .48), (-1.06, .4))): ball('sg', w, r if i % 2 else d, 36, parent=e, loc=(0, .12 + i * .05, z), scale=(1, .85, .62))
    for a in (-46, 0, 46): flat(e, 'fan', [(-.12, 0), (-.24, -.34), (-.14, -.62), (.14, -.62), (.24, -.34), (.12, 0)], d, .14, .06, (.1 * math.sin(D(a)), .22, -1.22), (0, a * -1, 0))
    for s in (-1, 1):
        tube('arm', [(s * .6, -.15, .1), (s * 1.12, -.25, .05), (s * 1.27, -.28, .38), (s * 1.27, -.3, .7)], .13, d, parent=e); claw(e, (s * 1.32, -.3, .95), -s, r, 1.12, s * 12); tube('ant', [(s * .24, -.45, 1.05), (s * .36, -.55, 1.5), (s * .78, -.45, 1.8)], .042, d, [1.3, 1, .4], parent=e)
        for i in range(3): tube('leg', [(s * .45, .05, -.25 - i * .22), (s * .86, 0, -.3 - i * .26), (s * 1.0, -.05, -.62 - i * .26)], .06, d, [1.2, 1, .45], parent=e)
# ------------------------------------------------ platinum ------------------------------------------------
def crown(e, at, rot, k=1):
    q = empty('cr', parent=e, loc=at, rot=tuple(D(a) for a in rot), scale=k); g = mat('gold', '#ffc23a', .18, 1); n = 90; R = lambda i: .3 + .24 * (abs(((i / n * 6) % 1) * 2 - 1)) ** 1.3
    skin([[(.48 * math.cos(2 * math.pi * i / n) * m, .48 * math.sin(2 * math.pi * i / n) * m, z(i)) for i in range(n)] for m, z in ((1, lambda i: 0), (1.06, lambda i: R(i)), (.96, lambda i: R(i)), (.9, lambda i: .02))], 'crown', g, parent=q); torus('band', .48, .055, g, 'z', parent=q, loc=(0, 0, .04))
    for i in range(6): a = 2 * math.pi * i / 6; ball('jw', .07, mat('jw', ('#ff4a6a', '#49c8ff')[i % 2], .1, coat=1, emit=.3), 16, parent=q, loc=(.5 * math.cos(a), .5 * math.sin(a), .16)); ball('kn', .065, g, 16, parent=q, loc=(.51 * math.cos(a), .51 * math.sin(a), .56))
def whale(e):
    m = vinyl('m', '#3f7be8', grad=[(-1, '#e4f1ff'), (-.45, '#d2e6fb'), (-.32, '#4a86ee'), (.4, '#3a74e0'), (1, '#2b58bd')]); f = vinyl('f', '#2f62cc'); b = side(e); blob(b, m, TAIL, (1.12, .95, 1.12)); E = Ell((0, 0, 0), (1.12, 1.12, .95)); face(e, E, 33, 2, .21, -14, caz=46, ck=.15, mel=-10, mw=.17); flukes(b, f, k=1.1); flips(b, f, (0, .98, -.38))
    for i in range(-2, 3): tube('gr', [E.at(i * 13, z, .008)[0] for z in (-36, -46, -58)], .018, mat('gr', '#8fb4e0', .6), parent=e)
    crown(e, (.0, -.12, .86), (10, 0, 0), .98); w = mat('sp', '#9fe4ff', .06, coat=1, emit=.35)
    for s in (-1, 0, 1): tube('spout', [(0, .72, .72), (s * .06, .74, 1.2), (s * .34, .76, 1.5 + (.15 if s == 0 else 0)), (s * .56, .78, 1.3 if s else 1.75)], .07, w, [.7, 1, 1.1, .9], parent=e); ball('dr', .12, w, 18, parent=e, loc=(s * .6, .78, 1.2 if s else 1.84))
def seal(e):
    m = vinyl('m', '#9fb0c4', rough=.4, grad=[(-1, '#dfe7f0'), (-.4, '#b9c6d6'), (.2, '#9aacbf'), (1, '#8296ac')], spots=(2.6, '#8196ad', .12)); H = Ell((0, -.35, .5), (.82, .78, .76)); H.body(e, m); b = side(e)
    loft('bod', [(-.62, .25, 0, 0), (-.5, .1, .5, .5), (0, -.25, .72, .74), (.6, -.42, .6, .66), (1.2, -.62, .36, .4), (1.7, -.76, .18, .22), (1.9, -.78, .12, .16)], m, parent=b); face(e, H, 30, 10, .21, -10, caz=50, ck=.13, mw=0); w = vinyl('w', '#f3f7fb')
    for s in (-1, 1):
        ball('mz', .24, w, 28, parent=peg(e, H.at(s * 11, -14)), scale=(1, .62, .8)); flat(e, 'ff', [(0, .16), (.42, .14), (.86, -.16), (.8, -.36), (.4, -.26), (0, -.16)], m, .17, .075, (s * .6, -.1, -.5), (0, 24, 0) if s > 0 else (180, 156, 0)); flat(b, 'bf', [(1.8, 0), (2.15, .3), (2.45, .3), (2.35, .02), (2.0, -.1)], m, .12, .05, (0, s * .12, -.72), (s * 50, 0, 0))
        for j in (-1, 0, 1): p = peg(e, H.at(s * 16, -14)); tube('wk', [(s * .1, -.14, j * .05), (s * .42, -.13, j * .13 + .02), (s * .62, -.05, j * .2)], .014, mat('wk', '#fdfdfd', .5), parent=p)
    ball('nose', .12, dark(), 24, parent=peg(e, H.at(0, -4, .06)), scale=(1.15, .8, .8)); B = (0, -.45, 1.66); cols = ['#ff4d5e', '#ffffff', '#ffd23f', '#ffffff', '#37a7f2', '#ffffff']
    for i in range(6): skin([[(B[0] + .42 * math.sin(math.pi * j / 20) * math.cos(a), B[1] + .42 * math.sin(math.pi * j / 20) * math.sin(a), B[2] + .42 * math.cos(math.pi * j / 20)) for a in [2 * math.pi * (i + q / 10) / 6 + .4 for q in range(11)]] for j in range(21)], 'bb', vinyl('bb', cols[i]), close=False, parent=e)
def penguin(e):
    k, w, o = vinyl('k', '#33425c', grad=[(-1.2, '#2a3750'), (1.2, '#46597a')]), vinyl('w', '#ffffff'), vinyl('o', '#ffa62e'); B = Ell((0, 0, 0), (.95, .84, 1.22)); B.body(e, k); ball('bel', 1, w, 56, parent=e, loc=(0, -.13, -.22), scale=(.78, .78, .92))
    for s in (-1, 1): ball('fc', .44, w, 36, parent=e, loc=(s * .27, -.4, .52), scale=(1, .92, 1.05))
    E = Ell((0, -.13, .42), (.84, .74, .62)); face(e, E, 24, 14, .19, -5, caz=42, ck=.13, mw=0); q = lathe('bk', [(0, .15), (.13, .1), (.24, 0)], o, 'z', parent=e, loc=(0, -.83, .42)); q.rotation_euler = (D(96), 0, 0); q.scale = (1.15, .7, 1)
    for s in (-1, 1): flat(e, 'wing', [(-.06, .4), (.22, .42), (.4, -.1), (.36, -.7), (.12, -.6), (-.05, -.1)], k, .2, .09, (s * .8, -.02, .1), (0, -24, 0) if s > 0 else (0, 24, 180)); ball('ft', .3, o, 28, parent=e, loc=(s * .36, -.4, -1.18), scale=(1, 1.35, .42))
    r = vinyl('r', '#ff4a62', rough=.6); torus('scf', .82, .14, r, 'z', parent=e, loc=(0, -.02, .02), scale=(1.02, .94, 1)); flat(e, 'sce', [(-.15, .05), (.15, .05), (.2, -.62), (-.14, -.62)], r, .12, .05, (.42, -.82, -.05), (0, -8, 0))
def manta(e):
    m = vinyl('m', '#4a6fd8', grad=[(-.6, '#dfe9ff'), (-.2, '#c4d6ff'), (-.08, '#4a6fd8'), (.6, '#3a59b8')]); d = vinyl('d', '#3a59b8'); rings = []; n, k = 70, 30
    for i in range(n + 1):
        v = -1 + 2 * i / n; a = abs(v); x = 1.72 * v; y0 = -.92 + 1.25 * a ** 1.4; y1 = .95 - .42 * a; y1 = max(y1, y0 + .04); th = .74 * (1 - a ** 1.25) ** 1.15 + .02; z = .62 * a ** 1.7 - .1
        rings.append([(x, y0 + (y1 - y0) * (.5 - .5 * math.cos(t)), z + th * math.sin(t) * (1 if math.sin(t) > 0 else .72)) for t in [2 * math.pi * j / k for j in range(k)]])
    skin(rings, 'wing', m, parent=e); E = Ell((0, -.06, .02), (1.0, .96, .72)); E.body(e, m); face(e, E, 25, 14, .25, -8, caz=43, ck=.16, mel=-7, mw=.17)
    for s in (-1, 1): tube('horn', [(s * .42, -.5, .52), (s * .62, -.72, .86), (s * .46, -.86, 1.16)], .13, d, [1.25, 1, .6], parent=e)
    tube('tail', [(0, .8, .0), (.2, 1.4, .3), (.5, 1.9, .8), (.46, 2.3, 1.35)], .085, d, [1.3, .9, .6, .3], parent=e); sp = vinyl('sp', '#9db8ff')
    for s in (-1, 1):
        for x, y, r in ((.95, .2, .12), (1.3, .3, .085), (.7, .42, .08)): i = int((s * x / 1.72 + 1) / 2 * n); z = max(p[2] for p in rings[i]) - .01; ball('sp', r, sp, 20, parent=e, loc=(s * x, y, z), scale=(1, 1, .25))
# ------------------------------------------------ diamond ------------------------------------------------
def narwhal(e):
    m = vinyl('m', '#a9cdf0', grad=[(-1, '#ffffff'), (-.4, '#eef6ff'), (-.2, '#b4d4f3'), (.4, '#9fc6ec'), (1, '#7ea9d8')], spots=(2.7, '#6f98c8', .13)); f = vinyl('f', '#86b0dc'); b = side(e); blob(b, m, TAIL, (1.08, .93, 1.06)); E = Ell((0, 0, 0), (1.06, 1.08, .93)); face(e, E, 30, 3, .21, -13, caz=45, ck=.15, mel=-10); flukes(b, f); flips(b, f, (0, .92, -.38))
    q = empty('hn', parent=e); p, n = E.at(0, 38); q.location = p; q.rotation_euler = Vector((0, -.52, .85)).to_track_quat('Z', 'Y').to_euler(); L = 1.5; c = mat('hn', '#fff0c4', .25, coat=.8); lathe('horn', [(-.1, .15), (L, .015), (L + .02, 0)], c, 'z', parent=q)
    tube('twist', [((.15 - .135 * i / 70) * math.cos(i * .5), (.15 - .135 * i / 70) * math.sin(i * .5), -.05 + (L + .02) * i / 70) for i in range(71)], .036, mat('hg', '#ffcf5e', .25, .6), [1.2 - .95 * i / 70 for i in range(71)], parent=q)
def anglerfish(e):
    m = vinyl('m', '#6a5fc0', rough=.45, grad=[(-1, '#8f84e0'), (-.3, '#6a5fc0'), (1, '#443a8f')], spots=(3.2, '#8d82dd', .12)); f = vinyl('f', '#9a6fe0'); E = Ell((0, 0, 0), (1.0, .98, .97)); E.body(e, m); b = side(e)
    for s in (-1, 1): dome_eye(e, E.at(s * 27, 20), .23); cheek(e, E.at(s * 48, 3), .13)
    U = lambda a: -8 + 10 * (a / 44) ** 2; V = lambda a: U(a) - 27 * (1 - (a / 44) ** 2); skin([[E.at(a, U(a) + (V(a) - U(a)) * j / 6, .014)[0] for a in range(-44, 45, 4)] for j in range(7)], 'mouth', mat('gum', '#2a0d2e', .5), close=False, parent=e); tw = mat('tooth', '#fffbe8', .2, coat=.8)
    tube('lip', [E.at(a, V(a), .02)[0] for a in range(-46, 47, 8)], .055, f, parent=e)
    for i in range(7): a = -33 + 11 * i; p, n = E.at(a, V(a) + 1.5, .035); cone(e, p, (0, -.1, 1), .07, .3 if i % 2 else .2, tw, 10)
    for i in range(6): a = -27.5 + 11 * i; p, n = E.at(a, U(a), .02); cone(e, p, (0, -.1, -1), .055, .16, tw, 10)
    tube('rod', [(0, -.35, .85), (0, -.4, 1.4), (0, -.75, 1.72), (0, -1.15, 1.6)], .055, m, [1.4, 1, .85, .7], parent=e); ball('lure', .2, mat('lure', '#fff2a0', emit=6), 28, parent=e, loc=(0, -1.22, 1.5)); light('POINT', (0, -1.7, 1.3), 30, (1, .9, .5))
    flat(b, 'tail', [(.85, .1), (1.2, .5), (1.65, .62), (1.5, .02), (1.65, -.55), (1.2, -.42), (.85, -.1)], f, .13, .055); flat(b, 'd', [(.1, .88), (.35, 1.3), (.8, 1.16), (.82, .5)], f, .13, .055)
    for s in (-1, 1): flat(b, 'pf', [(0, .16), (.42, .32), (.62, 0), (.44, -.3), (.02, -.18)], f, .11, .05, (.05, s * .92, -.18), (0, 0, s * 45))
def orca(e):
    m = vinyl('m', '#2c3350', rough=.25, grad=[(-1, '#ffffff'), (-.5, '#ffffff'), (-.44, '#2c3350'), (.5, '#2c3350'), (1, '#454f78')]); f = vinyl('f', '#262c46', rough=.25); w = vinyl('w', '#ffffff'); b = side(e); blob(b, m, TAIL, (1.1, .95, 1.03)); E = Ell((0, 0, 0), (1.03, 1.1, .95))
    for s in (-1, 1): p = peg(e, E.at(s * 42, 17), spin=-s * 24); ball('pt', .34, w, 32, parent=p, scale=(1.18, .14, .8))
    face(e, E, 31, 7, .2, -9, caz=47, ck=.13, mel=-13, mw=.16); flat(b, 'dor', [(-.05, .84), (.2, 1.5), (.5, 2.15), (.66, 1.5), (.85, .62)], f, .17, .075); flukes(b, f); flips(b, f, (0, .92, -.36), 1.1); ball('sad', .4, vinyl('sd', '#aab4d0'), 28, parent=b, loc=(.75, 0, .52), scale=(1, 1.2, .5))
def seadragon(e): horse(e, '#5fc46a', '#d8f2a0', '#ffb63a', True)
# ------------------------------------------------ legend ------------------------------------------------
def kraken(e):
    m = vinyl('m', '#d8395c', grad=[(-.8, '#b82850'), (.3, '#dc3f60'), (2, '#ff7a86')], spots=(2.3, '#ff93a0', .13)); d = vinyl('d', '#c22e54'); sk = vinyl('sk', '#ffc2cc'); E = Ell((0, 0, .1), (.88, .84, .84)); E.body(e, m)
    lathe('mantle', [(.0, .82), (.45, .86), (.95, .7), (1.45, .4), (1.8, .14), (1.95, 0)], m, 'z', parent=e, loc=(0, .06, .15)); face(e, E, 26, 6, .22, -12, ck=.14, mel=-13)
    for s in (-1, 1): flat(e, 'f', [(0, .3), (.62, .1), (.7, -.12), (.4, -.42), (0, -.5)], d, .14, .06, (s * .42, .1, 1.45), (0, 0, 0 if s > 0 else 180))
    for i in range(8):
        a = 2 * math.pi * (i + .5) / 8; c, s = math.sin(a), -math.cos(a); k = 1.1 + .18 * (i % 2); pts = [(.42 * c, .4 * s, -.35), (.8 * c, .7 * s, -.75), (1.12 * k * c, .95 * k * s, -1.05), (1.5 * k * c, 1.2 * k * s, -.92), (1.62 * k * c, 1.3 * k * s, -.45), (1.36 * k * c, 1.1 * k * s, -.3), (1.26 * k * c, 1.02 * k * s, -.52)]; tentacle(e, pts, .2, d, taper=[1.5, 1.35, 1.1, .85, .6, .4, .2])
        for q in spline(pts, 14)[4:11]: ball('su', .06, sk, 12, parent=e, loc=(q[0] * .96, q[1] - .13, q[2] + .08))
    sparkle(e, (-1.35, -.3, 1.5), .28); sparkle(e, (1.3, -.3, 1.0), .2)
def oyster(e):
    out, ins = vinyl('out', '#f58fb4', grad=[(-.9, '#e0709c'), (0, '#ff9ec0'), (.9, '#ffc4d8')]), vinyl('ins', '#ffe3ee', sss=.2, rough=.2)
    def shell(parent, dep, z=1):
        n, seg = 22, 168; f = lambda a: 1 + .045 * math.cos(16 * a)
        o = [[(1.25 * f(a) * math.sin(math.pi / 2 * j / n) * math.cos(a), 1.08 * f(a) * math.sin(math.pi / 2 * j / n) * math.sin(a), z * dep * math.cos(math.pi / 2 * j / n) * (1 + .05 * math.cos(16 * a) * math.sin(math.pi * j / n))) for a in [2 * math.pi * i / seg for i in range(seg)]] for j in range(n + 1)]
        skin(o, 'sh', out, parent=parent); skin([[(x * .95, y * .95, q * .86) for x, y, q in r] for r in o] , 'in', ins, parent=parent); skin([o[-1], [(x * .95, y * .95, q * .86) for x, y, q in o[-1]]], 'lip', ins, parent=parent)
    lo = empty('lo', parent=e, loc=(0, 0, -.28)); shell(lo, .92, -1); up = empty('up', parent=e, loc=(0, 1.0, -.1), rot=(D(-54), 0, 0)); h = empty('h', parent=up, loc=(0, -1.0, 0)); shell(h, .86, 1)
    ball('tongue', 1, vinyl('tg', '#ff9fb8', sss=.3), 40, parent=e, loc=(0, 0, -.36), scale=(1.05, .92, .22)); ball('pearl', .4, mat('pl', '#fff6fb', .08, coat=1, emit=.18), 48, parent=e, loc=(0, -.28, .18)); E = Ell((0, 0, -.28), (1.25, 1.08, .92)); face(e, E, 21, -24, .19, -38, caz=33, ck=.13, mel=-39, mw=.13); light('POINT', (0, -.9, .7), 14, (1, .9, .95))
def serpent(e):
    m = vinyl('m', '#35b8a4', grad=[(-1.2, '#1f8f86'), (.6, '#3cc0aa'), (2, '#6ddcc4')]); f = vinyl('f', '#ffc64a'); H = Ell((0, -.35, 1.1), (.68, .72, .62)); H.body(e, m); face(e, H, 30, 10, .19, -12, ck=.12, mel=-14, mw=.13)
    tube('neck', [(0, .55, -.95), (0, .5, -.4), (0, .2, .35), (0, -.15, .95)], .42, m, [1.35, 1.1, .95, 1.0], parent=e)
    for y, z in ((-.02, 1.7), (.3, 1.42), (.5, .98), (.62, .5), (.78, 0)): cone(e, (0, y, z), (0, .8, .5), .13, .34, f)
    for x, y, r in ((0, 1.5, .52), (0, 2.45, .4)):
        tube('hump', [(x, y - r * math.cos(math.pi * q / 8), -.98 + r * 1.15 * math.sin(math.pi * q / 8)) for q in range(9)], r * .55, m, parent=e)
        for a in (-40, 0, 40): cone(e, (x, y + r * 1.45 * math.sin(D(a)), -.98 + r * 1.62 * math.cos(D(a))), (0, math.sin(D(a)), math.cos(D(a))), .1, .24, f)
    for s in (-1, 1): cone(e, (s * .34, -.2, 1.6), (s * .4, .2, 1), .1, .3, f)
    w = mat('wat', '#3fb4f2', .06, coat=1, emit=.12); bm = []; n = 40
    for j in range(n + 1): q = j / n; bm.append([(1.9 * q * math.cos(a), 1.0 + 2.1 * q * math.sin(a), -.85 + .06 * math.sin(14 * q) * (1 - q * .3) - .5 * max(0, q - .86) ** .8) for a in [2 * math.pi * i / 90 for i in range(90)]])
    skin(bm, 'water', w, parent=e)
def megalodon(e):
    sharky(e, '#54708c', '#3a5068', '#dfe8ef', True); b = side(e)
    for x, z in ((.25, .55), (.4, .5)): tube('scar', [(x - .1, -.78, z + .16), (x + .02, -.86, z - .02), (x + .1, -.9, z - .18)], .022, mat('sc', '#c4d2de', .6), parent=b)
    sparkle(e, (1.2, -.4, 1.35), .26)
def egg(e):
    c = vinyl('c', '#fff3d6', grad=[(-1.3, '#f0d9ae'), (.2, '#fff3d6'), (1.4, '#fffdf4')]); t = vinyl('t', '#7fd8c8'); P = lambda a, h: ((.98 * (1 - .13 * h) * math.cos(h * 0) * max(0, 1 - h * h) ** .5) * math.sin(a), -(.98 * (1 - .13 * h) * max(0, 1 - h * h) ** .5) * math.cos(a), 1.28 * h)
    lathe('egg', [(1.28 * h, .98 * (1 - .13 * h) * max(0, 1 - h * h) ** .5) for h in [-math.cos(math.pi * i / 60) for i in range(61)]], c, 'z', seg=80, parent=e)
    for a, h, r in ((-.6, .45, .2), (.35, .68, .14), (.75, .05, .22), (-.25, -.45, .2), (.35, -.72, .13), (-.95, -.2, .13), (1.5, .4, .16), (-1.5, .35, .18)): p = Vector(P(a, h)); n = Vector((p.x, p.y, p.z * .55)).normalized(); ball('sp', r, t, 28, parent=peg(e, (p, n)), scale=(1, .16, 1.08))
    tube('crack', [Vector(P(-1.35 + 2.7 * i / 12, .16 + (.1 if i % 2 else -.07))) * 1.004 for i in range(13)], .026, mat('ck', '#8a6a4a', .6), parent=e).data.splines[0].order_u = 2


TURN = dict(krill=(30, 6), crab=(0, 6), puffer=(15, 6), starfish=(-8, 4), turtle=(27, 14), octopus=(8, 8), seahorse=(66, 4), clownfish=(27, 6), dolphin=(28, 10), shark=(27, 9), jellyfish=(8, 6), lobster=(0, 6), whale=(24, 13), seal=(24, 8), penguin=(12, 5), manta=(12, 20), narwhal=(25, 11), anglerfish=(20, 6), orca=(27, 10), seadragon=(66, 4), kraken=(6, 8), oyster=(8, 16), serpent=(30, 13), megalodon=(26, 9), egg=(0, 6))


def make(name, folder, size, spp):
    from bpy_extras.object_utils import world_to_camera_view
    reset(None); OPEN.clear(); SHUT.clear(); e = empty('pal'); globals()[name](e); yaw, up = TURN[name]; e.rotation_euler = (0, 0, D(yaw)); r = 14; cam = camera((0, -r * math.cos(D(up)), r * math.sin(D(up))), (0, 0, 0))
    bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get(); inv = cam.matrix_world.inverted(); P = []
    for o in bpy.data.objects:
        if o.type in ('MESH', 'CURVE'): ev = o.evaluated_get(dg); me = ev.to_mesh(); P += [inv @ ev.matrix_world @ v.co for v in me.vertices]; ev.to_mesh_clear()
    x0, x1, y0, y1 = min(p.x for p in P), max(p.x for p in P), min(p.y for p in P), max(p.y for p in P); cam.location = cam.matrix_world @ Vector(((x0 + x1) / 2, (y0 + y1) / 2, 0)); cam.data.type = 'ORTHO'; cam.data.ortho_scale = max(x1 - x0, y1 - y0) * 1.03
    light('SUN', (3, -6, 9), 2.7, (1, .97, .92), .2); light('AREA', (-5, -7, 4), 260, (.9, .95, 1), 5); light('AREA', (4, 6, 5), 520, (.75, .85, 1), 4); light('AREA', (0, -5, -5), 90, (1, .85, .9), 5); world(fill=(.62, .66, .85), strength=.75)
    for shut in (False, True):
        if shut and not SHUT: break
        for o in OPEN: o.hide_render = shut
        for o in SHUT: o.hide_render = not shut
        render(os.path.join(folder, name + ('_shut' if shut else '') + '.png'), size, size, spp, True)
    print('OK', name)


if __name__ == '__main__':
    folder = sys.argv[1]; size = int(sys.argv[2]) if len(sys.argv) > 2 else 256; spp = int(sys.argv[3]) if len(sys.argv) > 3 else 48
    for n in sys.argv[4:] or list(TURN): make(n, folder, size, spp)
