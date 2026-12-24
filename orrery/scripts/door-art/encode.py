"""Turns the baked door layers into the app's pictures: soft at the edges of the scene, in a large and a small size."""
import sys
from pathlib import Path
from PIL import Image, ImageChops, ImageFilter

src, out = Path(sys.argv[1]), Path(__file__).resolve().parents[2] / 'public' / 'doors'
out.mkdir(parents=True, exist_ok=True)
# how much of the picture fades out at the left and right, the top and the foot
FADE = {'scene': (0.10, 0.03, 0.10), 'sword': (0.06, 0, 0.035), 'cup': (0.03, 0, 0.05), 'wand': (0.04, 0, 0.06), 'vine': (0.05, 0, 0.04)}
total = 0
for f in sorted(src.glob('*.png')):
    im = Image.open(f).convert('RGBA'); w, h = im.size; side, top, foot = FADE.get(f.stem.split('-')[1], (0, 0, 0))
    ramp = lambda x, n: 1 if n <= 0 else max(0, min(1, x / n))
    ease = lambda k: k * k * (3 - 2 * k)
    across = Image.new('L', (w, 1)); across.putdata([round(255 * ease(ramp(min(x, w - 1 - x), side * w))) for x in range(w)])
    down = Image.new('L', (1, h)); down.putdata([round(255 * ease(ramp(y, top * h)) * ease(ramp(h - 1 - y, foot * h))) for y in range(h)])
    mask = ImageChops.multiply(across.resize((w, h)), down.resize((w, h)))
    im.putalpha(ImageChops.multiply(im.getchannel('A'), mask))
    for suffix, width in (('', w), ('-s', 396)):
        o = out / f'{f.stem}{suffix}.webp'
        pic = im if width == w else im.resize((width, width * 4 // 3), Image.LANCZOS).filter(ImageFilter.UnsharpMask(0.7, 60, 0))
        pic.save(o, quality=84, alpha_quality=88, method=6); total += o.stat().st_size; print(o.name, o.stat().st_size // 1024, 'KB')
print('total', total // 1024, 'KB')
