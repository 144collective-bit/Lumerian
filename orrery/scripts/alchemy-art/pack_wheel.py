"""Pack the rendered wheel for the app: python pack_wheel.py <rendered folder> <public folder>

<rendered>/lit.png, bare.png and metals.png are the stills, and f-<frame>.png the frames of the loop (see render.sh). Each quarter's
loop holds only what moves in it, and is clear everywhere else: the sharp still shows through. Needs Pillow and numpy.
"""
import glob, math, os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

src, out = sys.argv[1:3]; os.makedirs(f'{out}/wheel', exist_ok=True)
pic = {k: Image.open(f'{src}/{k}.png').convert('RGBA') for k in ('lit', 'bare', 'metals')}
def shrink(im, w):  # colour weighed by how solid it is, so that no dark line is left at an edge
    a = np.asarray(im, np.float32) / 255; a = a.copy(); a[..., :3] *= a[..., 3:]; a = np.stack([np.asarray(Image.fromarray(a[..., c]).resize((w, w), Image.LANCZOS)) for c in range(4)], -1).copy()
    a[..., :3] /= np.maximum(a[..., 3:], 1e-4); return Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8), 'RGBA')
for k in ('lit', 'bare'):
    pic[k].save(f'{out}/wheel/{k}.webp', quality=82, alpha_quality=88, method=6); shrink(pic[k], 340).save(f'{out}/wheel/{k}-small.webp', quality=78, alpha_quality=80, method=6)

# the metals, each cut out of its place in the ring, in a square 32 wide where the whole picture is 400
one = pic['metals'].width / 400
for i, m in enumerate(['lead', 'tin', 'iron', 'gold', 'copper', 'quicksilver', 'silver']):
    a = math.radians(-90 + i * 360 / 7); x, y = (200 + 60 * math.cos(a)) * one, (190 + 60 * math.sin(a) * .866 - 3.6) * one; r = 16 * one
    im = pic['metals'].transform((96, 96), Image.EXTENT, (x - r, y - r, x + r, y + r), Image.BICUBIC); disc = Image.new('L', (384, 384)); q = 12.4 * 384 / 32; ImageDraw.Draw(disc).ellipse((192 - q, 192 - q, 192 + q, 192 + q), fill=255)
    im = Image.eval(im.convert('RGB'), lambda v: min(255, round(255 * (v / 255) ** .74 * 1.08)))  # they are small, and must still gleam
    im.putalpha(disc.resize((96, 96), Image.LANCZOS)); im.save(f'{out}/wheel/{m}.webp', quality=86, method=6)

n = len(glob.glob(f'{src}/f-*.png'))
if n:
    a = np.stack([np.asarray(Image.open(f'{src}/f-{i}.png').convert('RGBA'), np.float32) for i in range(n)]); w = a.shape[1]; h = w // 2
    lo, hi = np.percentile(a[..., :3].max(-1) - 0, 4, axis=0), np.percentile(a[..., :3].max(-1), 96, axis=0); move = Image.fromarray(np.clip((hi - lo - 9) * 14, 0, 255).astype(np.uint8))
    move = np.asarray(move.filter(ImageFilter.MedianFilter(3)).filter(ImageFilter.MaxFilter(7)).filter(ImageFilter.GaussianBlur(2.6)), np.float32) / 255
    solid = np.asarray(Image.fromarray(a[..., 3].min(0).astype(np.uint8)).filter(ImageFilter.MinFilter(5)).filter(ImageFilter.GaussianBlur(1.2)), np.float32) / 255  # nothing past the edge of the stone
    mask = np.clip(move * solid, 0, 1); mask[mask < .02] = 0
    for e, (x, y, ms, q) in {'fire': (0, 0, 95, 50), 'air': (h, 0, 130, 46), 'earth': (0, h, 150, 44), 'water': (h, h, 130, 50)}.items():
        fr = []
        for f in a:
            im = f[y:y + h, x:x + h].copy(); im[..., 3] = mask[y:y + h, x:x + h] * 255; im[im[..., 3] == 0] = 0; fr.append(Image.fromarray(im.round().astype(np.uint8), 'RGBA'))
        p = f'{out}/wheel/{e}-live.webp'; fr[0].save(p, save_all=True, append_images=fr[1:], duration=ms, loop=0, quality=q, alpha_quality=60, method=5, allow_mixed=True)
        print(e, n, os.path.getsize(p) // 1024, 'KB', f'moving {mask[y:y + h, x:x + h].mean():.0%}')
print({os.path.basename(f): os.path.getsize(f) // 1024 for f in sorted(glob.glob(f'{out}/wheel/*'))})
