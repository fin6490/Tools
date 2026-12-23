"""Tileable surface textures (colour, normal, roughness) for VALE, made with numpy.
   python textures.py OUTDIR"""
import numpy as np, sys, os
from PIL import Image, ImageDraw, ImageFont, ImageFilter
N = 1024
rng = np.random.default_rng(7)

def noise(freq, oct=5, seed=0, gain=.5, sx=1, sy=1, n=N):
    """tileable fractal noise in 0..1"""
    r = np.random.default_rng(seed); out = np.zeros((n, n)); amp = 1; tot = 0
    for o in range(oct):
        fx, fy = max(1, int(freq * sx * 2 ** o)), max(1, int(freq * sy * 2 ** o))
        if max(fx, fy) > n // 2: break
        g = r.random((fy, fx)); X = np.arange(n) / n * fx; Y = np.arange(n) / n * fy
        x0 = X.astype(int); y0 = Y.astype(int); tx = X - x0; ty = Y - y0; tx = tx * tx * (3 - 2 * tx); ty = ty * ty * (3 - 2 * ty)
        x1 = (x0 + 1) % fx; y1 = (y0 + 1) % fy
        a = g[np.ix_(y0, x0)]; b = g[np.ix_(y0, x1)]; c = g[np.ix_(y1, x0)]; d = g[np.ix_(y1, x1)]
        out += amp * ((a * (1 - tx) + b * tx) * (1 - ty)[:, None] + (c * (1 - tx) + d * tx) * ty[:, None]); tot += amp; amp *= gain
    return out / tot
def ss(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def mixc(a, b, t): return a * (1 - t[..., None]) + np.array(b) * t[..., None]
def normal(h, k):
    dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * k; dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * k
    n = np.dstack([-dx, dy, np.ones_like(h)]); n /= np.linalg.norm(n, axis=2, keepdims=True); return n * .5 + .5
def save(name, col, h, rough, k, metal=None):
    im = lambda a: Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8))
    im(col).save(f"{OUT}/{name}_c.webp", quality=88); im(normal(h, k)).resize((N // 1, N // 1)).save(f"{OUT}/{name}_n.webp", quality=88)
    r = np.dstack([np.ones_like(h), rough, metal if metal is not None else np.zeros_like(h)]); im(r).resize((512, 512), Image.LANCZOS).save(f"{OUT}/{name}_r.webp", quality=86)

def grid(nx, ny, gap, off=0, soft=.004):
    """tiles: returns (inside 0..1, id per tile, u, v)"""
    y = np.arange(N) / N * ny; x = np.arange(N) / N * nx; Y, X = np.meshgrid(y, x, indexing="ij")
    row = Y.astype(int); X = (X + off * (row % 2)) % nx; u, v = X % 1, Y % 1
    dx = np.minimum(u, 1 - u) / nx; dy = np.minimum(v, 1 - v) / ny
    d = np.minimum(dx, dy); return ss(gap, gap + soft, d), row * 97 + X.astype(int) * 31, u, v

def wall_tile(name, tint, grout, dirt, seed):
    # 2 m of glazed wall tile, 8 across, running bond; some cracked, some chipped
    ins, ident, u, v = grid(8, 16, .0009, .5, .003)
    r = np.random.default_rng(seed); per = r.random(8000)[ident % 8000]; per2 = r.random(8000)[(ident * 7) % 8000]
    wav = noise(5, 3, seed); h = ins * (.75 + .25 * per) + (wav - .5) * .10 + (u - .5) * (per - .5) * .22 + (v - .5) * (per2 - .5) * .18
    col = np.ones((N, N, 3)) * np.array(tint) * (.90 + .13 * per)[..., None]
    crack = noise(9, 5, seed + 1); ck = (np.abs(crack - .5) < .0035) & (per > .86); h = np.where(ck, h - .35, h)
    chip = (noise(26, 4, seed + 2) > .70) & (per2 > .80) ; chip = chip * ins; h = h - chip * .5; col = mixc(col, (.50, .46, .41), chip * .9)
    col = mixc(col, grout, 1 - ins); col = mixc(col, (.12, .10, .09), ck * .8)
    g1 = ss(.50, .78, noise(4, 6, seed + 3, .6)); run = ss(.52, .8, noise(3, 6, seed + 4, .6, 7, .7)); g = np.clip(g1 * .4 + run * .5, 0, 1) * dirt
    edge = (1 - ss(0, .012, np.minimum(np.minimum(u, 1 - u) / 8, np.minimum(v, 1 - v) / 16))) * ss(.35, .7, noise(6, 5, seed + 5)) * .55 * dirt
    col = mixc(col, (.23, .17, .10), np.clip(g + edge, 0, .85)); rough = .13 + .06 * per + (1 - ins) * .6 + g * .5 + chip * .6
    save(name, col, h, rough, 5.0)

def floor_vinyl(name, tint, dirt, seed):
    # 2 m of poured slab in 1 m panels, scuffed, with a wet film in patches
    ins, ident, u, v = grid(2, 2, .0012); r = np.random.default_rng(seed); per = r.random(8000)[ident % 8000]
    n = noise(6, 7, seed, .6); fl = noise(120, 3, seed + 1)
    col = np.ones((N, N, 3)) * np.array(tint) * (.86 + .1 * per + .28 * (n - .5) + .16 * (fl - .5))[..., None]
    g = ss(.45, .8, noise(3, 7, seed + 2, .62)) * dirt; col = mixc(col, (.09, .07, .055), g * .75)
    sc = np.zeros((N, N)); im = Image.new("L", (N, N)); d = ImageDraw.Draw(im); q = np.random.default_rng(seed + 5)
    for _ in range(70): x, y, a, l = q.random() * N, q.random() * N, q.random() * 6.28, 20 + q.random() * 190; d.line([(x, y), (x + np.cos(a) * l, y + np.sin(a) * l)], fill=int(40 + q.random() * 110), width=1)
    sc = np.asarray(im.filter(ImageFilter.GaussianBlur(.6))) / 255; col = col * (1 + sc * .35)[..., None]
    col = mixc(col, (.015, .015, .017), 1 - ins); wet = ss(.48, .62, noise(3, 5, seed + 3))
    save(name, col, ins * .6 + n * .22 + fl * .05 * (1 - wet) - sc * .15, np.clip(.34 + .22 * n + g * .25 + sc * .15 - wet * .27, .045, 1), 2.4)

def ceiling(name, seed):
    ins, ident, u, v = grid(2, 2, .010, 0, .002); r = np.random.default_rng(seed); per = r.random(999)[ident % 999]
    p = noise(150, 2, seed); pit = (p > .66) * ins; n = noise(4, 6, seed + 1, .6)
    col = np.ones((N, N, 3)) * np.array((.60, .60, .57)) * (.88 + .12 * per + .16 * (n - .5))[..., None]
    st = ss(.60, .72, noise(2, 6, seed + 2, .55)); rim = ss(.57, .605, noise(2, 6, seed + 2, .55)) * (1 - ss(.605, .66, noise(2, 6, seed + 2, .55)))
    col = mixc(col, (.36, .25, .12), st * .35 + rim * .55); col = col * (1 - pit * .4)[..., None]; col = mixc(col, (.36, .37, .37), 1 - ins)
    save(name, col, ins * -.35 - pit * .35 + n * .1, np.where(ins > .5, .92, .4), 3.0)

def plaster(name, tint, dirt, seed):
    n = noise(5, 8, seed, .58); f = noise(60, 4, seed + 1); st = ss(.5, .8, noise(3, 6, seed + 2, .6, 6, .8)) * dirt
    peel = ss(.655, .667, noise(4, 6, seed + 3, .55)); col = np.ones((N, N, 3)) * np.array(tint) * (.9 + .2 * (n - .5) + .06 * (f - .5))[..., None]
    col = mixc(col, (.38, .36, .33), peel * .85); col = mixc(col, (.19, .14, .085), st * .6); save(name, col, n * .35 + f * .07 - peel * .4, .62 + .2 * n + peel * .2, 3.2)

def wood(name, seed):
    y = np.arange(N) / N; X, Y = np.meshgrid(y, y); boards = (X * 8).astype(int); r = np.random.default_rng(seed); off = r.random(8)[boards]; w = noise(3, 5, seed, .55, 5, 1)
    fine = noise(6, 6, seed + 1, .62, 26, .5); g = .5 + .5 * np.sin((X * 16 + w * 5 + off * 40) * 6.283); g = g * .35 + fine * .65
    col = np.array((.17, .075, .032)) * (.45 + 1.25 * g + .35 * off)[..., None]; e = np.minimum(X * 8 % 1, 1 - X * 8 % 1) / 8; ins = ss(.0012, .004, e); col = mixc(col, (.012, .006, .004), 1 - ins)
    save(name, col, ins * .8 + g * .13, .24 + .2 * (1 - g) + (1 - ins) * .4, 3.0)

def carpet(name, seed):
    f = noise(340, 1, seed); n = noise(5, 6, seed + 1); y = np.arange(N) / N * 4; X, Y = np.meshgrid(y, y); u, v = X % 1 - .5, Y % 1 - .5; d = np.abs(u) + np.abs(v)
    line = ss(.026, .012, np.abs(d - .40)) + ss(.02, .008, np.abs(d - .31)) * .6 + ss(.085, .06, d); col = np.ones((N, N, 3)) * np.array((.21, .018, .026)) * (.55 + .6 * f + .5 * (n - .5))[..., None]
    col = mixc(col, (.40, .25, .08), np.clip(line, 0, 1) * (.45 + .4 * f)); save(name, col, f * .9 + np.clip(line, 0, 1) * .3, np.full((N, N), .96), 3.5)

def metal(name, tint, seed, rust=.5):
    n = noise(5, 7, seed, .6); b = noise(4, 4, seed + 1, .5, 1, 90); rs = ss(.60, .72, noise(5, 7, seed + 2, .62)) * rust; col = np.ones((N, N, 3)) * np.array(tint) * (.85 + .2 * n + .14 * (b - .5))[..., None]
    col = mixc(col, (.16, .065, .025), rs * .85); save(name, col, n * .15 + b * .05 + rs * .4 * noise(60, 3, seed + 3), .30 + .15 * b + rs * .55, 2.5, (1 - rs) * .9)

def plates(name, tint, seed):
    """a riveted hull: overlapping plates, rust bleeding from the seams, water marks running down"""
    y, x = np.mgrid[0:N, 0:N] / N; n = noise(4, 7, seed, .6); fine = noise(70, 3, seed + 1); run = noise(3, 5, seed + 2, .6, 14, 1); px, py = x * 2 % 1, y * 2 % 1; off = (np.floor(y * 2) % 2) * .5; px = (x * 2 + off) % 1
    ex = np.minimum(px, 1 - px); ey = np.minimum(py, 1 - py); e = np.minimum(ex, ey); gap = 1 - ss(.004, .010, e); lip = ss(.008, .018, e) * (1 - ss(.075, .085, e))
    rv = np.zeros((N, N)); k = 12
    for ax, d in ((py, px), (px, py)):
        for side in (.045, .955): u = (ax * k) % 1 - .5; v = (d - side) * k; r2 = np.sqrt(u * u + v * v) / .22; rv = np.maximum(rv, np.sqrt(np.clip(1 - r2 * r2, 0, 1)))
    h = lip * .35 + rv * .8 - gap * .9 + n * .10 + fine * .03
    halo = np.clip((1 - ss(.0, .10, e)) * .8 + rv * .4, 0, 1); rust = ss(.52, .80, n * .55 + halo * .38 + run * .22); col = np.ones((N, N, 3)) * np.array(tint) * (.72 + .5 * n)[..., None]
    col = mixc(col, np.array(tint) * 1.9 + .03, ss(.62, .72, noise(9, 6, seed + 5, .65)) * .35); col = mixc(col, (.17, .062, .022), rust * .92); col = mixc(col, (.02, .02, .018), gap * .9); col *= (.75 + .4 * run)[..., None]
    save(name, col, h, .36 + .25 * n + rust * .4 - .1 * run, 5, (1 - rust) * .25)
def tread(name, tint, seed):
    """chequer plate, worn bright where people walk, filth in the corners"""
    y, x = np.mgrid[0:N, 0:N] / N; k = 14; u, v = x * k, y * k; c = (np.floor(u) + np.floor(v)) % 2; a, b = u % 1 - .5, v % 1 - .5; s = 2 ** -.5; p = np.where(c > 0, (a + b) * s, (a - b) * s); q = np.where(c > 0, (b - a) * s, (a + b) * s)
    d = np.sqrt((p / .46) ** 2 + (q / .13) ** 2); bar = 1 - ss(.75, 1.05, d); n = noise(3, 7, seed, .6); wear = ss(.45, .7, noise(2, 4, seed + 1, .5)); g = np.minimum(np.minimum(x, 1 - x), np.minimum(y, 1 - y)); gap = 1 - ss(.0025, .006, g)
    dirt = np.clip((1 - bar) * ss(.40, .62, n), 0, 1); col = np.ones((N, N, 3)) * np.array(tint) * (.7 + .5 * n + .5 * bar * wear)[..., None]; col = mixc(col, (.10, .045, .02), ss(.58, .75, noise(6, 6, seed + 2, .65)) * .7 * (1 - bar * .7)); col = mixc(col, (.012, .011, .010), dirt * .75); col = mixc(col, (.004, .004, .004), gap)
    save(name, col, bar * .7 + n * .08 - gap, .50 - .2 * bar * wear + .3 * dirt, 5, np.clip(.75 - dirt * .8, 0, 1))

if __name__ == "__main__":
    OUT = sys.argv[1]; os.makedirs(OUT, exist_ok=True)
    jobs = dict(
        tile1=lambda: wall_tile("tile1", (.80, .81, .78), (.40, .38, .34), .8, 11), tile2=lambda: wall_tile("tile2", (.60, .74, .72), (.30, .37, .35), .75, 23),
        floor1=lambda: floor_vinyl("floor1", (.17, .18, .19), 1, 31), floor2=lambda: floor_vinyl("floor2", (.13, .18, .18), .9, 37), ceil=lambda: ceiling("ceil", 41),
        plaster1=lambda: plaster("plaster1", (.66, .67, .64), .9, 53), plaster2=lambda: plaster("plaster2", (.50, .60, .58), .8, 59), plaster40=lambda: plaster("plaster40", (.55, .44, .29), .3, 61),
        wood=lambda: wood("wood", 71), carpet=lambda: carpet("carpet", 73), metal=lambda: metal("metal", (.50, .52, .54), 83, .6), paint=lambda: metal("paint", (.62, .64, .62), 89, .5),
        hull=lambda: plates("hull", (.17, .30, .27), 101), deck=lambda: tread("deck", (.27, .29, .28), 103))
    from concurrent.futures import ProcessPoolExecutor
    pids = []
    for k, f in jobs.items():
        if len(sys.argv) > 2 and k not in sys.argv[2:]: continue
        pid = os.fork()
        if pid == 0: f(); os._exit(0)
        pids.append(pid)
        if len(pids) >= 4: os.waitpid(pids.pop(0), 0)
    for p in pids: os.waitpid(p, 0)
