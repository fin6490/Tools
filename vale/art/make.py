"""python make.py FLOOR TEXDIR OUTDIR [quick]   bakes one floor for the game"""
import sys, importlib
from shell import *
import bake, unit
def main(n, tex, out, quick):
    f = importlib.import_module("floor" + n); reset(); bake.TEX[0] = tex; bpy.context.scene.world.node_tree.nodes["Background"].inputs[1].default_value = 0
    fl = f.build(); units(f); tag_all(); say("built", len(bpy.data.objects)); a = dict(shell=1024, props=1024, units=1024, spp=12) if quick else dict(shell=2048, props=2048, units=2048, spp=16)
    export("f" + n, out, extra=dict(strips=fl or []), **a)
def units(f):
    for k, (x, z, ry, s) in f.FACE.items():
        u = unit.make(k); u["node"] = "unit:" + k; put(u, x, z, ry, 0, s)
if __name__ == "__main__": main(sys.argv[1], sys.argv[2], sys.argv[3], len(sys.argv) > 4)
