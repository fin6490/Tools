"""The frame round every window in the game: python panel.py OUTDIR [samples=64]
frame.webp 384 x 384, cut at 64 for border-image."""
import sys; A_ = sys.argv[1:]; sys.argv = [sys.argv[0], A_[0]]
from icons import *
from PIL import Image
from math import atan2
SPP = int(A_[1]) if len(A_) > 1 else 64
def clear(): [bpy.data.objects.remove(o) for o in list(bpy.data.objects)]
def shoot(name, w, h, wide):
    cd = bpy.data.cameras.new("pc"); c = link(bpy.data.objects.new("pc", cd)); cd.type = "ORTHO"; cd.sensor_fit = "HORIZONTAL"; cd.ortho_scale = wide; c.location = (0, -30, 0); c.rotation_euler = (pi / 2, 0, 0); sc.camera = c; r = sc.render; r.resolution_x, r.resolution_y = w, h; r.film_transparent = True; r.image_settings.color_mode = "RGBA"
    bg = sc.world.node_tree.nodes["Background"]; bg.inputs[0].default_value = (.55, .55, .66, 1); bg.inputs[1].default_value = .45
    for e_, sz, loc, col in ((1500, 5, (-7, -10, 11), (1, .93, .82)), (420, 8, (10, -10, -2), (.75, .84, 1))): l = bpy.data.lights.new("k", "AREA"); l.energy = e_; l.size = sz; l.color = col; o = link(bpy.data.objects.new("k", l)); o.location = loc; o.rotation_euler = (-Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    render(f"{OUT}/{name}.png", SPP, view="Standard", look="None", expo=-.2); im = Image.open(f"{OUT}/{name}.png"); im.save(f"{OUT}/{name}.webp", quality=88, method=6); print(name, im.size, os.path.getsize(f"{OUT}/{name}.webp"))
clear(); g = gold(); lac = m("plac", "#4a0d14", .16, coat=1); S = 3.0      # six units across, 64 px to a unit
def ring_(half, rad, w, y, d, mt): p = rr(half * 2, half * 2, rad); q_ = rr((half - w) * 2, (half - w) * 2, max(.02, rad - w)); n = len(p); V = [(a, y, b) for a, b in p] + [(a, y, b) for a, b in q_] + [(a, y + d, b) for a, b in q_] + [(a, y + d, b) for a, b in p]; o = mesh("r", V, [(k * n + i, k * n + (i + 1) % n, ((k + 1) % 4) * n + (i + 1) % n, ((k + 1) % 4) * n + i) for k in range(4) for i in range(n)]); finish(o, mt, smooth=False, bevel=.018, bseg=3); return o
ring_(2.97, .34, .30, 0, .2, lac); tube("a", [(x, -.02, z) for x, z in rr(5.86, 5.86, .32)], .055, g, cyclic=True, res=2); tube("b", [(x, -.02, z) for x, z in rr(5.38, 5.38, .10)], .035, g, cyclic=True, res=2)
for sx in (-1, 1):
    for sz_ in (-1, 1):   # a fan in each corner
        c = (sx * 2.62, sz_ * 2.62)
        for k in range(5): a = atan2(-sz_, -sx) + (k - 2) * .36; L = .62 - .07 * abs(k - 2); slab([(c[0] - .02 * sin(a), c[1] + .02 * cos(a)), (c[0] + L * cos(a) - .055 * sin(a), c[1] + L * sin(a) + .055 * cos(a)), (c[0] + (L + .05) * cos(a), c[1] + (L + .05) * sin(a)), (c[0] + L * cos(a) + .055 * sin(a), c[1] + L * sin(a) - .055 * cos(a))], .05, g, -.08, .015)
        ball("s", .17, (c[0], -.06, c[1]), red(), scale=(1, .6, 1), seg=40); o = turn([(.17, 0), (.235, 0), (.235, .08), (.17, .08)], g); o.location = (c[0], -.06, c[1]); o.rotation_euler = (pi / 2, 0, 0)
shoot("frame", 384, 384, 6)
