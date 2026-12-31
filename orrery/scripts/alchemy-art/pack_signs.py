"""Pack the rendered signs for the app: python pack_signs.py <rendered folder> <public folder>

<rendered>/fin/sign-<kind>.png are the stills, big/ the same for the head of a sign's own page, and live/sign-<kind>-<frame>.png the frames of the loops (see render.sh). Each is
given a little more depth and colour, a soft gleam round its brightest points, and a last sharpening at the size it is shown.
Needs Pillow and numpy.
"""
import glob, os, sys
import numpy as np
from PIL import Image, ImageFilter

src, out = sys.argv[1:3]; os.makedirs(f'{out}/signs', exist_ok=True)
def finish(path, size, sharp):
    a = np.asarray(Image.open(path).convert('RGBA'), np.float32) / 255; a = a.copy(); a[..., :3] *= a[..., 3:]  # colour weighed by how solid it is, so that no dark line is left at an edge
    a = np.stack([np.asarray(Image.fromarray(a[..., c]).resize((size, size), Image.LANCZOS)) for c in range(4)], -1).clip(0, 1); al = a[..., 3:]; c = (a[..., :3] / np.maximum(al, 1e-3)).clip(0, 1)
    g = c.mean(-1, keepdims=True); c = (g + (c - g) * 1.22).clip(0, 1); c = c + .16 * (c - .5) * (1 - (2 * c - 1) ** 2)  # colour, then depth
    hot = Image.fromarray(((c * al * (c.min(-1, keepdims=True) > .80)) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(size / 150)); c = 1 - (1 - c.clip(0, 1)) * (1 - .42 * np.asarray(hot, np.float32) / 255)
    im = Image.fromarray((c.clip(0, 1) * 255 + .5).astype(np.uint8)).filter(ImageFilter.UnsharpMask(size / 480, sharp, 2)); r = np.dstack([np.asarray(im), (al[..., 0] * 255 + .5).astype(np.uint8)]); r[r[..., 3] < 5] = 0; return Image.fromarray(r, 'RGBA')
for f in sorted(glob.glob(f'{src}/fin/sign-*.png')): finish(f, 560, 70).save(f'{out}/signs/{os.path.basename(f)[5:-4]}.webp', quality=86, alpha_quality=90, method=6)
for f in sorted(glob.glob(f'{src}/big/sign-*.png')): os.makedirs(f'{out}/signs/big', exist_ok=True); finish(f, 960, 60).save(f'{out}/signs/big/{os.path.basename(f)[5:-4]}.webp', quality=82, alpha_quality=88, method=6)
for k in ('fire', 'water', 'air', 'earth', 'aether', 'sulphur', 'mercury', 'salt'):
    n = len(glob.glob(f'{src}/live/sign-{k}-*.png'))
    if n < 24: continue
    fr = [finish(f'{src}/live/sign-{k}-{i}.png', 360, 40) for i in range(n)]
    fr[0].save(f'{out}/signs/{k}-live.webp', save_all=True, append_images=fr[1:], duration=120, loop=0, quality=48, alpha_quality=60, method=5, allow_mixed=True)
print({os.path.basename(f): os.path.getsize(f) // 1024 for f in sorted(glob.glob(f'{out}/signs/**/*.webp', recursive=True))})
