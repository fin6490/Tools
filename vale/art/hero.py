"""python hero.py TEX out.png [size spp]   the title picture: someone waiting in the corridor"""
import sys
from shell import *
import bake, unit, floor1, preview
W, N = (int(sys.argv[3]), int(sys.argv[4])) if len(sys.argv) > 3 else (1400, 40)
reset(); bake.TEX[0] = sys.argv[1]; bpy.context.scene.world.node_tree.nodes["Background"].inputs[1].default_value = 0; floor1.build()
u = unit.make("curator"); put(u, .10, -4.9, 0, 0, 1.06); shell_object(2048)
spot(-1.2, -2.6, 2.7, .1, -4.9, 1.4, 60, (1, .16, .14), .3); spot(1.4, -7.4, 2.7, .1, -4.9, 1.5, 150, (.55, .9, 1), .4); spot(.8, -2.0, 2.3, .1, -4.9, 1.6, 26, (1, .95, .9), .6)
bpy.context.scene.view_settings.exposure = -.25; preview.view(sys.argv[2], .05, -2.75, 0, -2, W, W, N, 24)
