"""Turn render.py's PNGs into the site's pictures.
    python pack.py <folder of PNGs>      writes assets/art/*.webp"""
import os, sys
from PIL import Image

src, root = sys.argv[1], os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'assets', 'art')
QUALITY = {'dive': 80, 'reef': 80, 'divetall': 78, 'reeftall': 78, 'reefstrip': 82}
os.makedirs(root, exist_ok=True); total = 0
for f in sorted(os.listdir(src)):
    n, ext = os.path.splitext(f)
    if ext != '.png': continue
    im = Image.open(os.path.join(src, f)); im = im.convert('RGBA' if im.mode == 'RGBA' else 'RGB'); p = os.path.join(root, n + '.webp')
    im.save(p, quality=QUALITY.get(n, 86), method=6); total += os.path.getsize(p); print(f'{n:10} {im.width}x{im.height} {os.path.getsize(p) / 1024:.0f} KB')
print(f'total {total / 1024:.0f} KB')
