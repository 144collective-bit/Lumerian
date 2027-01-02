"""Pack the rendered bottles, stones and metals for the app: python pack.py <rendered folder> <public folder>

<rendered>/fin/<name>.png are the stills and <rendered>/live/<name>-<frame>.png the frames of each loop (see render.sh).
Needs Pillow and numpy.
"""
import glob, os, sys
import numpy as np
from PIL import Image, ImageFilter

src, out = sys.argv[1:3]
STAGES, METALS = ['black', 'white', 'yellow', 'red', 'raw'], ['lead', 'tin', 'iron', 'copper', 'quicksilver', 'silver', 'gold']
SIZE = {**{k: (377, 608) for k in STAGES}, **{k: (440, 440) for k in METALS}}
MS = {'fire': 90, 'sulphur': 110, 'air': 120, 'red': 130}  # how long each frame stays: fire is quick and earth is slow

def place(k):
    return f'metals/{k}' if k in METALS else f'stages/{k}' if k in STAGES or k.startswith('stone-') else f'flasks/{k}'
def pre(im):  # colour already weighed by how solid it is, so that averages at an edge are true
    a = np.asarray(im.convert('RGBA'), np.float32) / 255; a = a.copy(); a[..., :3] *= a[..., 3:]; return a
def back(a):
    a = a.copy(); a[..., :3] /= np.maximum(a[..., 3:], 1e-4); a[a[..., 3] < .004] = 0
    return Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8), 'RGBA')

for f in sorted(glob.glob(f'{src}/fin/*.png')):
    k = os.path.basename(f)[:-4]; w, h = SIZE.get(k, (280, 280) if k.startswith('stone-') else (380, 500)); os.makedirs(os.path.dirname(f'{out}/{place(k)}'), exist_ok=True)
    im = Image.open(f).convert('RGBA')
    if w == h:  # a metal or a stone fills its square
        x0, y0, x1, y1 = im.split()[3].point(lambda v: 255 * (v > 12)).getbbox(); r = max(x1 - x0, y1 - y0) * .515; cx, cy = (x0 + x1) / 2, (y0 + y1) / 2; im = im.crop([round(v) for v in (cx - r, cy - r, cx + r, cy + r)])
    a = pre(im); layers = [np.asarray(Image.fromarray(a[..., c]).resize((w, h), Image.LANCZOS)) for c in range(4)]
    back(np.stack(layers, -1)).save(f'{out}/{place(k)}.webp', quality=84, alpha_quality=88, method=6)

for k in sorted({os.path.basename(f).rsplit('-', 1)[0] for f in glob.glob(f'{src}/live/*.png')}):
    n = len(glob.glob(f'{src}/live/{k}-*.png')); a = np.stack([pre(Image.open(f'{src}/live/{k}-{i}.png')) for i in range(n)])
    # the glass and the iron do not move: wherever the frames only differ by grain, every frame is given their average
    mean, sd = a.mean(0), a.std(0).max(-1); m = np.clip((sd * 255 - 4) / 7, 0, 1)
    m = np.asarray(Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.MedianFilter(5)).filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.GaussianBlur(2.5)), np.float32)[..., None] / 255
    fr = [back(mean * (1 - m) + x * m) for x in a]
    fr[0].save(f'{out}/{place(k)}-live.webp', save_all=True, append_images=fr[1:], duration=MS.get(k, 150), loop=0, quality=52, alpha_quality=60, method=5, minimize_size=False, allow_mixed=True)
    print(k, n, os.path.getsize(f'{out}/{place(k)}-live.webp') // 1024, 'KB', f'moving {m.mean():.0%}')
