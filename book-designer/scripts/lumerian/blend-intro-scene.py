#!/usr/bin/env python3
"""
Paints the introduction's background from the cards' own captured scenes: one scene that runs from fire
through air and water to earth, across two spreads. It belongs to no single card.

    python3 scripts/lumerian/blend-intro-scene.py [--scale 1]

Spread 1 is fire meeting air at the spine, spread 2 water meeting earth. Each half is a window of one
card's scene, chosen to leave that card's own emblems out, and the two are cross-faded across the spine.
Writes content/lumerian/shared/intro-scene-1.jpg and intro-scene-2.jpg, each the size of a card's scene.
"""
import argparse
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter, ImageOps

Image.MAX_IMAGE_PIXELS = None
root = Path(__file__).resolve().parents[2]
tarot = root / 'content/lumerian/tarot'

# Each half: the card whose scene it comes from, the fraction of that scene (left edge) laid at the given
# fraction of the spread, and whether the window is mirrored first so its light falls towards the spine.
SPREADS = {
    # Strength's fire, its burst at the spine. Her lemniscate is painted out with the rays beside it:
    # `clear` is its box in the scene (fractions), filled from the burst turned about its centre.
    1: dict(left=dict(card='major-08', mirror=True, at=0.0, scene=0.35,
                      clear=dict(box=(0.068, 0.148, 0.226, 0.245), centre=(0.1383, 0.4117), turn=75)),
            right=dict(card='major-00', mirror=False, at=0.40, scene=0.17),  # The Fool's air, right of his sun and cliff
            fade=(0.41, 0.63)),
    # `lift` brightens a half that was painted as the dim far side of its card's scene (1 leaves it alone)
    2: dict(left=dict(card='major-18', mirror=True, at=0.0, scene=0.0, lift=1.7),     # The Moon's water, the glow without the Moon
            right=dict(card='major-03', mirror=False, at=0.40, scene=0.25, lift=1.6),  # The Empress's earth, her wheat and hills
            fade=(0.40, 0.62)),
}


def smooth(t):
    t = min(1.0, max(0.0, t))
    return t * t * (3 - 2 * t)


def window(spec, w, h):
    """The half's picture on a spread-sized canvas, the rest of the canvas filled by stretching its edge."""
    im = Image.open(tarot / spec['card'] / 'scene.jpg').convert('RGB')
    if im.size != (w, h):
        im = im.resize((w, h), Image.LANCZOS)
    c = spec.get('clear')
    if c:
        turned = im.rotate(c['turn'], resample=Image.BICUBIC, center=(c['centre'][0] * w, c['centre'][1] * h))
        mask = Image.new('L', (w, h), 0)
        x0, y0, x1, y1 = c['box']
        ImageDraw.Draw(mask).rounded_rectangle((x0 * w, y0 * h, x1 * w, y1 * h), radius=0.02 * w, fill=255)
        im = Image.composite(turned, im, mask.filter(ImageFilter.GaussianBlur(0.006 * w)))
    if spec.get('lift', 1) != 1:
        # a soft lift that cannot clip: 1 - (1 - x)^g
        g = spec['lift']
        im = im.point([round(255 * (1 - (1 - v / 255) ** g)) for v in range(256)] * 3)
    if spec['mirror']:
        im = ImageOps.mirror(im)
    canvas = Image.new('RGB', (w, h))
    dx = round((spec['at'] - spec['scene']) * w)
    canvas.paste(im, (dx, 0))
    return canvas


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--scale', type=float, default=1.0, help='a fraction of full size, for a quick look')
    ap.add_argument('--out', default=str(root / 'content/lumerian/shared'))
    a = ap.parse_args()
    w, h = round(7547 * a.scale), round(5368 * a.scale)
    for n, s in SPREADS.items():
        left, right = window(s['left'], w, h), window(s['right'], w, h)
        f0, f1 = s['fade']
        ramp = Image.new('L', (w, 1))
        ramp.putdata([round(255 * smooth((x / w - f0) / (f1 - f0))) for x in range(w)])
        out = Image.composite(right, left, ramp.resize((w, h)))
        path = Path(a.out) / f'intro-scene-{n}.jpg'
        out.save(path, quality=90, subsampling=0, dpi=(450, 450))
        print(path, out.size)


if __name__ == '__main__':
    main()
