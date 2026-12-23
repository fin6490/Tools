"""quick look: python preview.py FLOOR out.png x z yaw(deg) [pitch]  - from the player's eye"""
import sys, importlib
from shell import *
import bake
def view(out, x, z, yaw, pitch=-3, w=620, h=420, spp=12, lens=20):
    sc = bpy.context.scene; c = bpy.data.cameras.new("c"); c.lens = lens; o = link(bpy.data.objects.new("c", c)); o.location = (x, -z, 1.62); o.rotation_euler = (radians(90 + pitch), 0, radians(yaw)); sc.camera = o; r = sc.render; r.engine = "CYCLES"; sc.cycles.samples = spp; sc.cycles.use_denoising = True; sc.cycles.max_bounces = 5; r.resolution_x = w; r.resolution_y = h; r.filepath = out; sc.view_settings.view_transform = "AgX"; sc.view_settings.look = "AgX - Medium High Contrast"; bpy.ops.render.render(write_still=True)
if __name__ == "__main__":
    f = importlib.import_module("floor" + sys.argv[1]); reset(); bake.TEX[0] = sys.argv[2]; bpy.context.scene.world.node_tree.nodes["Background"].inputs[1].default_value = 0
    f.build()
    if "units" in sys.argv: import make; make.units(f); sys.argv.remove("units")
    n = len(bpy.data.objects); o, qs, _, _ = shell_object(2048); say("built", n)
    for v in sys.argv[4:]: a = v.split(","); view(f"{sys.argv[3]}_{a[0]}.png", *map(float, a[1:])); say(a[0])
