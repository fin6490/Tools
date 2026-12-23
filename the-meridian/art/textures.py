"""The bedsit's surfaces: nicotine paper, a worn carpet, a stained ceiling, bathroom tile, lino, damp paint.  python textures.py OUTDIR"""
import sys, os; sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../vale/art"))
import importlib.util as _u; _s = _u.spec_from_file_location("textures_vale", os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../vale/art/textures.py")); X = _u.module_from_spec(_s); sys.modules["textures_vale"] = X; _s.loader.exec_module(X)
from textures_vale import *
def paper(name, seed):
    """2 m of sprigged paper, printed in drops, lifting at one seam"""
    y, x = np.mgrid[0:N, 0:N] / N; n = noise(4, 7, seed, .6); fib = noise(90, 3, seed + 1, .5, 1, 3); im = Image.new("L", (N, N), 0); d = ImageDraw.Draw(im); im2 = Image.new("L", (N, N), 0); d2 = ImageDraw.Draw(im2)
    for i in range(8):
        for j in range(8):
            cx, cy = (i + .5 * (j % 2)) * 128 + 32, j * 128 + 64
            for ox in (0, -N, N):
                for a in range(5): t = a * 1.2566 + .3; px, py = cx + ox + 11 * np.cos(t), cy + 11 * np.sin(t); d2.ellipse((px - 7, py - 7, px + 7, py + 7), fill=235)
                d.ellipse((cx + ox - 4, cy - 4, cx + ox + 4, cy + 4), fill=255); d.line([(cx + ox, cy + 14), (cx + ox + 7, cy + 34), (cx + ox + 3, cy + 54)], fill=230, width=3)
                for s, h in ((-1, 26), (1, 36), (-1, 46)): d.ellipse((cx + ox + 5 + s * 10 - 8, cy + h - 4, cx + ox + 5 + s * 10 + 8, cy + h + 4), fill=220)
    a = np.asarray(im.filter(ImageFilter.GaussianBlur(.8))) / 255.; b = np.asarray(im2.filter(ImageFilter.GaussianBlur(.8))) / 255.; st = ss(.46, .5, np.abs((x * 8) % 1 - .5) * 1.0) ; worn = .55 + .45 * ss(.35, .6, noise(5, 5, seed + 3))
    col = np.ones((N, N, 3)) * np.array((.50, .43, .29)) * (.86 + .22 * n + .10 * (fib - .5))[..., None]; col = mixc(col, (.44, .36, .22), st * .5); col = mixc(col, (.34, .17, .11), b * .55 * worn); col = mixc(col, (.20, .22, .12), a * .60 * worn)
    seam = 1 - ss(.0010, .0035, np.minimum((x * 4) % 1, 1 - (x * 4) % 1) / 4); damp = ss(.60, .74, noise(3, 6, seed + 5, .58)); rim = ss(.57, .60, noise(3, 6, seed + 5, .58)) * (1 - ss(.60, .64, noise(3, 6, seed + 5, .58)))
    col = mixc(col, (.24, .17, .08), damp * .30 + rim * .40); col = mixc(col, (.16, .11, .06), seam * .55); bub = ss(.62, .8, noise(9, 4, seed + 7)); save(name, col, b * .12 + a * .12 + n * .12 + fib * .06 - seam * .5 + bub * .5, .78 + .12 * n - .15 * damp, 2.6)
def pile(name, tint, seed):
    """a cheap carpet walked flat along its paths"""
    f = noise(300, 2, seed, .6); n = noise(3, 7, seed + 1, .6); w = ss(.48, .68, noise(2, 4, seed + 2, .5)); st = ss(.66, .74, noise(4, 6, seed + 3, .6)); fl = (noise(170, 1, seed + 4) > .80) * 1.
    col = np.ones((N, N, 3)) * np.array(tint) * (.45 + .75 * f + .45 * (n - .5))[..., None]; col = mixc(col, (.34, .24, .15), fl * .5); col = mixc(col, np.array(tint) * .62, w * .5); col = mixc(col, (.055, .035, .022), st * .55); save(name, col, f * (1 - w * .6) + n * .2, .93 + .05 * n - .25 * st * w, 3.6)
def artex(name, seed):
    y, x = np.mgrid[0:N, 0:N] / N; h = np.zeros((N, N)); r = np.random.default_rng(seed)
    for _ in range(150):
        cx, cy, R_ = r.random(), r.random(), .05 + r.random() * .04; dx = (x - cx + .5) % 1 - .5; dy = (y - cy + .5) % 1 - .5; q = np.sqrt(dx * dx + dy * dy); m = q < R_; h = np.where(m, .5 + .5 * np.sin(q * 620 + r.random() * 6) * (1 - q / R_ * .4), h)
    n = noise(4, 6, seed + 1, .6); a = noise(2, 6, seed + 2, .55); st = ss(.60, .72, a); rim = ss(.575, .605, a) * (1 - ss(.605, .65, a)); col = np.ones((N, N, 3)) * np.array((.58, .52, .39)) * (.84 + .2 * n + .10 * h)[..., None]; col = mixc(col, (.34, .22, .08), st * .35 + rim * .6); save(name, col, h * .5 + n * .1, .85 + .1 * n, 3.4)
def btile(name, seed):
    """1.2 m of 15 cm bathroom tile, crazed, the grout gone grey and green"""
    ins, ident, u, v = grid(8, 8, .0016, 0, .004); r = np.random.default_rng(seed); per = r.random(999)[ident % 999]; p2 = r.random(999)[(ident * 7) % 999]; n = noise(4, 6, seed, .6); cr = (np.abs(noise(30, 4, seed + 1) - .5) < .006) * (per > .72)
    col = np.ones((N, N, 3)) * np.array((.72, .68, .56)) * (.90 + .12 * per)[..., None]; dec = p2 > .93; q = np.sqrt((u - .5) ** 2 + (v - .5) ** 2); fl = dec * ss(.30, .26, np.abs(q - .2 - .07 * np.cos(np.arctan2(v - .5, u - .5) * 5))  * 4); col = mixc(col, (.28, .38, .46), fl * .7)
    g = ss(.46, .75, noise(3, 6, seed + 4, .6, 5, .8)); col = mixc(col, (.26, .24, .17), 1 - ins); edge = (1 - ss(0, .016, np.minimum(np.minimum(u, 1 - u), np.minimum(v, 1 - v)) / 8)) * ss(.45, .7, noise(5, 5, seed + 5)); col = mixc(col, (.09, .10, .055), edge * .75); col = mixc(col, (.34, .26, .13), g * .35); col = mixc(col, (.30, .24, .16), cr * .5)
    save(name, col, ins * (.8 + .2 * per) + (u - .5) * (per - .5) * .15 + (v - .5) * (p2 - .5) * .15 - cr * .1, .12 + (1 - ins) * .6 + g * .35 + .08 * per, 5)
def lino(name, seed):
    ins, ident, u, v = grid(8, 8, .0004, 0, .002); y, x = np.mgrid[0:N, 0:N] / N; c = (np.floor(x * 8) + np.floor(y * 8)) % 2; n = noise(4, 7, seed, .6); mar = noise(6, 6, seed + 1, .7); w = ss(.45, .7, noise(2, 5, seed + 2, .55))
    col = np.where(c[..., None] > 0, np.array((.115, .135, .125)), np.array((.56, .52, .41))) * (.78 + .4 * mar)[..., None]; col = mixc(col, (.24, .20, .13), w * .42); col = mixc(col, (.05, .04, .03), (1 - ins) * .8 + ss(.68, .76, n) * .5); save(name, col, ins * .4 + n * .15, np.clip(.24 + .3 * w + .15 * n, .06, 1), 2.2)
if __name__ == "__main__":
    X.OUT = sys.argv[1]; os.makedirs(X.OUT, exist_ok=True); pids = []
    for f in (lambda: paper("paper", 211), lambda: pile("pile", (.20, .135, .085), 223), lambda: artex("artex", 227), lambda: btile("btile", 229), lambda: lino("lino", 233), lambda: plaster("damp", (.36, .44, .36), 1, 239)):
        pid = os.fork()
        if pid == 0: f(); os._exit(0)
        pids.append(pid)
        if len(pids) > 2: os.waitpid(pids.pop(0), 0)
    for p in pids: os.waitpid(p, 0)
