"""Pack the rendered signs for the app: python pack_signs.py <rendered folder> <public folder>

<rendered>/fin/sign-<kind>.png are the stills, and live/sign-<element>-<frame>.png the frames of the loops (see render.sh).
Needs Pillow and numpy.
"""
import glob, os, sys
import numpy as np
from PIL import Image

src, out = sys.argv[1:3]; os.makedirs(f'{out}/signs', exist_ok=True); clear = lambda a: np.where(a[..., 3:] < 5, 0, a)
def top(a, k):  # the tallest flame reaches the edge of its picture, so it fades out before it gets there
    if k == 'fire': a = a.astype(np.float32); n = a.shape[0] // 9; a[:n, :, 3] *= (np.linspace(0, 1, n) ** 1.3)[:, None]
    return a
LIFT = {'lead': 1.34, 'iron': 1.4, 'silver': 1.12, 'tin': 1.08, 'gold': 1.1, 'copper': 1.08}  # they are small on the card, and must still gleam
for f in sorted(glob.glob(f'{src}/fin/sign-*.png')):
    k = os.path.basename(f)[5:-4]; im = Image.open(f).convert('RGBA'); a = np.asarray(im).copy()
    if k in LIFT: a[..., :3] = np.clip(255 * (a[..., :3] / 255.) ** .9 * LIFT[k], 0, 255)
    Image.fromarray(clear(top(a, k)).astype(np.uint8), 'RGBA').resize((480, 480), Image.LANCZOS).save(f'{out}/signs/{k}.webp', quality=84, alpha_quality=88, method=6)
for k, ms, q in (('fire', 85, 46), ('water', 120, 50), ('air', 130, 46), ('earth', 130, 46), ('aether', 140, 46), ('sulphur', 95, 46), ('mercury', 120, 50), ('salt', 130, 46)):
    n = len(glob.glob(f'{src}/live/sign-{k}-*.png'))
    if n < 2: continue
    fr = [Image.fromarray(clear(top(np.asarray(Image.open(f'{src}/live/sign-{k}-{i}.png').convert('RGBA')), k)).astype(np.uint8), 'RGBA') for i in range(n)]
    fr[0].save(f'{out}/signs/{k}-live.webp', save_all=True, append_images=fr[1:], duration=ms, loop=0, quality=q, alpha_quality=60, method=5, allow_mixed=True)
print({os.path.basename(f): os.path.getsize(f) // 1024 for f in sorted(glob.glob(f'{out}/signs/*'))})
