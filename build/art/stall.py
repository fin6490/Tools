"""The scales on Sally's fish stall (Lobster Pots' village, v0.28): an enamel body, a brass-rimmed dial and a wide pan. The
game draws the numbers, the needle and the fish, so it's seen straight on.
    python stall.py <folder> [width] [samples]"""
import green as G
from green import *

R = 1.0                                                 # the dial's radius; everything else is measured against it


def scales(e):
    red, dark, brass, steel = mat('en', '#1f9e98', .28, coat=.9), mat('dk', '#12605f', .4, coat=.6), mat('br', '#e9b03c', .25, 1), mat('st', '#dfe8ee', .22, .85)
    slab('body', [(-1.32, -1.55), (-1.18, -.2), (-1.12, .55), (-.62, 1.16), (-.3, 1.34), (.3, 1.34), (.62, 1.16), (1.12, .55), (1.18, -.2), (1.32, -1.55)], .95, red, .1, parent=e, loc=(0, .2, 0))
    slab('foot', [(-1.62, -1.78), (-1.56, -1.5), (1.56, -1.5), (1.62, -1.78)], 1.25, dark, .07, parent=e, loc=(0, .1, 0))
    [ball('ft', .15, dark, 16, parent=e, loc=(s * 1.3, -.25, -1.82)) for s in (-1, 1)]
    # the dial: a cream face, sunk in a brass ring
    lathe('face', [(0, 0), (0, R * .985), (.05, R * .985)], mat('fc', '#fff8e8', .5, coat=.5), 'y', 72, parent=e, loc=(0, -.42, -.1)); torus('rim', R * 1.02, .085, brass, 'y', parent=e, loc=(0, -.44, -.1))
    # the neck and the pan
    lathe('nk', [(1.28, .24), (1.5, .2), (1.72, .2), (1.78, .34), (1.84, .34)], brass, 'z', 32, parent=e, loc=(0, .1, 0))
    lathe('pan', [(1.82, 0), (1.82, 1.2), (1.86, 1.62), (2.02, 1.92), (2.06, 1.95), (2.07, 1.9), (1.95, 1.6), (1.92, 1.2), (1.92, 0)], steel, 'z', 72, parent=e, loc=(0, .1, 0)); torus('pr', 1.93, .045, brass, 'z', parent=e, loc=(0, .1, 2.05))


if __name__ == '__main__':
    folder = sys.argv[1]; size = int(sys.argv[2]) if len(sys.argv) > 2 else 700; spp = int(sys.argv[3]) if len(sys.argv) > 3 else 40; os.makedirs(folder, exist_ok=True)
    H.shoot('stall_scales', scales, 0, 5, folder, size, spp, False)
