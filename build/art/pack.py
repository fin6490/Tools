"""Turn render.py's PNGs into the site's pictures.
    python pack.py <folder of PNGs>             writes assets/art/*.webp
    python pack.py <folder of pals.py's PNGs> pals   writes assets/art/pals: each pal, the
        thumbnail sheet (mini.webp) and the mouse cursors (cur/*.png)
    python pack.py <folder of pieces.py's PNGs> pieces   writes fruit.webp
    python pack.py <folder of locker.py's PNGs> locker   writes assets/art/locker
    python pack.py - friends                    writes friends.webp, from the finished pals"""
import os, re, sys
from PIL import Image, ImageDraw

src, root = sys.argv[1], os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'assets', 'art')


def pals():
    """The order of the sheet is the order of PALS in js/pals.js, then the egg."""
    names = [m for m in re.findall(r'^\s*\{ id: "(\w+)"', open(os.path.join(root, '..', '..', 'js', 'pals.js')).read(), re.M)] + ['egg']
    out = os.path.join(root, 'pals'); os.makedirs(os.path.join(out, 'cur'), exist_ok=True); sheet = Image.new('RGBA', (64 * len(names), 64)); total = 0
    for i, n in enumerate(names):
        for f in (n, n + '_shut'):
            if n == 'egg' and f != n: continue
            im = Image.open(os.path.join(src, f + '.png')).convert('RGBA'); p = os.path.join(out, f + '.webp'); im.resize((224, 224), Image.LANCZOS).save(p, quality=84, method=6); total += os.path.getsize(p)
            if f == n: sheet.paste(im.resize((62, 62), Image.LANCZOS), (64 * i + 1, 1)); base = im
        if n == 'egg': continue
        c = Image.new('RGBA', (34 * 4, 34 * 4)); d = ImageDraw.Draw(c); A = [(2, 2), (2, 19), (6.5, 14.8), (10, 22), (13, 20.6), (9.6, 13.6), (15.5, 13.4)]; q = base.resize((22 * 4, 22 * 4), Image.LANCZOS); c.paste(q, (12 * 4, 12 * 4), q)
        d.polygon([(x * 4, y * 4) for x, y in A], fill='#ffffff'); d.line([(x * 4, y * 4) for x, y in A + A[:2]], fill='#000000', width=5, joint='curve'); c.resize((34, 34), Image.LANCZOS).save(os.path.join(out, 'cur', n + '.png'), optimize=True)
    p = os.path.join(out, 'mini.webp'); sheet.save(p, quality=84, method=6); print(f'{len(names)} pals, {total / 1024:.0f} KB; sheet {os.path.getsize(p) / 1024:.0f} KB'); sys.exit()


def pieces():
    """pieces.py's fruit as one sheet, in the order the FRUITS in js/emojialgebra-data.js count them."""
    fruit = re.findall(r'^\s*\{ id: "(\w+)", emoji', open(os.path.join(root, '..', '..', 'js', 'emojialgebra-data.js')).read(), re.M)
    for out, names in (('fruit', fruit),):
        sheet = Image.new('RGBA', (144 * len(names), 144))
        for i, n in enumerate(names): sheet.paste(Image.open(os.path.join(src, n + '.png')).convert('RGBA').resize((140, 140), Image.LANCZOS), (144 * i + 2, 2))
        p = os.path.join(root, out + '.webp'); sheet.save(p, quality=86, method=6); print(out, names, f'{os.path.getsize(p) / 1024:.0f} KB')
    sys.exit()


def friends():
    """Nine pals on one sheet, in the order the FRIENDS in js/emojialgebra-data.js count them."""
    names = 'crab octopus puffer penguin turtle dolphin clownfish jellyfish seal'.split(); sheet = Image.new('RGBA', (144 * len(names), 144))
    for i, n in enumerate(names): sheet.paste(Image.open(os.path.join(root, 'pals', n + '.webp')).convert('RGBA').resize((140, 140), Image.LANCZOS), (144 * i + 2, 2))
    p = os.path.join(root, 'friends.webp'); sheet.save(p, quality=86, method=6); print(names, f'{os.path.getsize(p) / 1024:.0f} KB'); sys.exit()


def locker():
    """Davy's Locker: the safe and its door, each treasure, and all of them small on one sheet,
    in the order of TREASURES in js/lockerbank.js."""
    names = re.findall(r'^\s*\{ id: "(\w+)"', open(os.path.join(root, '..', '..', 'js', 'lockerbank.js')).read(), re.M); out = os.path.join(root, 'locker'); os.makedirs(out, exist_ok=True)
    sheet = Image.new('RGBA', (120 * len(names), 120)); total = 0
    for i, n in enumerate(names + ['body', 'door']):
        im = Image.open(os.path.join(src, n + '.png')).convert('RGBA'); p = os.path.join(out, n + '.webp'); im.save(p, quality=84, method=6); total += os.path.getsize(p)
        if i < len(names): sheet.paste(im.resize((116, 116), Image.LANCZOS), (120 * i + 2, 2))
    p = os.path.join(out, 'mini.webp'); sheet.save(p, quality=86, method=6); print(len(names), f'treasures; {(total + os.path.getsize(p)) / 1024:.0f} KB in all, sheet {os.path.getsize(p) / 1024:.0f} KB'); sys.exit()


if len(sys.argv) > 2 and sys.argv[2] == 'locker': locker()
if len(sys.argv) > 2 and sys.argv[2] == 'friends': friends()
if len(sys.argv) > 2 and sys.argv[2] == 'pals': pals()
if len(sys.argv) > 2 and sys.argv[2] == 'pieces': pieces()
QUALITY = {'dive': 80, 'reef': 80, 'connections': 80, 'angle': 80, 'ladder': 80, 'axiom': 80, 'mathsgrid': 80, 'emojialgebra': 80, 'pips': 80, 'chess': 80, 'locker': 80, 'divetall': 78, 'reeftall': 78, 'reefstrip': 82}
os.makedirs(root, exist_ok=True); total = 0
for f in sorted(os.listdir(src)):
    n, ext = os.path.splitext(f)
    if ext != '.png': continue
    im = Image.open(os.path.join(src, f)); im = im.convert('RGBA' if im.mode == 'RGBA' else 'RGB'); p = os.path.join(root, n + '.webp')
    im.save(p, quality=QUALITY.get(n, 86), method=6); total += os.path.getsize(p); print(f'{n:10} {im.width}x{im.height} {os.path.getsize(p) / 1024:.0f} KB')
print(f'total {total / 1024:.0f} KB')
