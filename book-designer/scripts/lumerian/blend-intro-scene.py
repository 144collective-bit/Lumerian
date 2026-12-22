#!/usr/bin/env python3
"""
Paints the backgrounds of the book's opening pages from the cards' own captured scenes. None belongs to a
single card.

    python3 scripts/lumerian/blend-intro-scene.py [--scale 1]

The introduction's scene runs from fire through air and water to earth, across two spreads: fire meets air
at the spine of the first, water meets earth at the spine of the second. The contents' scene is lantern gold
meeting a night sky. Each half is a window of one card's scene, chosen to leave that card's own emblems out,
and the two are cross-faded across the spine. Writes content/lumerian/shared/intro-scene-1.jpg,
intro-scene-2.jpg and contents-scene.jpg, each the size of a card's scene.

The suits' contents have a scene of four bands, one for each suit in the book's order: the fire, water, air
and earth of the four Aces (suits-scene.jpg), made when the Aces have been captured. The Major Arcana's title
spread has four bands of its own, from four trumps (major-scene.jpg).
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
    'intro-scene-1': dict(left=dict(card='major-08', mirror=True, at=0.0, scene=0.35,
                      clear=dict(box=(0.068, 0.148, 0.226, 0.245), centre=(0.1383, 0.4117), turn=75)),
            right=dict(card='major-00', mirror=False, at=0.40, scene=0.17),  # The Fool's air, right of his sun and cliff
            fade=(0.41, 0.63)),
    # `lift` brightens a half that was painted as the dim far side of its card's scene (1 leaves it alone)
    'intro-scene-2': dict(left=dict(card='major-18', mirror=True, at=0.0, scene=0.0, lift=1.7),     # The Moon's water, the glow without the Moon
            right=dict(card='major-03', mirror=False, at=0.40, scene=0.25, lift=1.6),  # The Empress's earth, her wheat and hills
            fade=(0.40, 0.62)),
    # the contents: The Hermit's gold, left of his lantern, meeting The Chariot's starry sky, right of its moons
    'contents-scene': dict(left=dict(card='major-09', mirror=True, at=0.0, scene=0.32, lift=2.4),
                           right=dict(card='major-07', mirror=False, at=0.40, scene=0.30, lift=1.9),
                           fade=(0.40, 0.62)),
}


# Four bands across the spread, each the bright left of an Ace's scene, cross-faded where they meet.
BANDS = {
    'suits-scene': dict(bands=[dict(card='wands-01', mirror=False, at=0.0, scene=0.0),
                               dict(card='cups-01', mirror=False, at=0.25, scene=0.0, lift=1.3, reflect=True),
                               dict(card='swords-01', mirror=False, at=0.5, scene=0.0, lift=1.2, reflect=True),
                               dict(card='pentacles-01', mirror=False, at=0.75, scene=0.0, lift=1.5, reflect=True)],
                        fades=[(0.17, 0.33), (0.42, 0.58), (0.67, 0.83)]),
    # the Major Arcana's title spread: The Sun and The Star on its left page, the Wheel of Fortune and The World
    # under the panels of its right
    'major-scene': dict(bands=[dict(card='major-19', mirror=False, at=0.0, scene=0.0),
                               # each later band starts where its fade does, so no fade meets bare canvas
                               dict(card='major-17', mirror=False, at=0.19, scene=0.0),
                               dict(card='major-10', mirror=False, at=0.42, scene=0.0),
                               dict(card='major-21', mirror=False, at=0.67, scene=0.0, lift=1.3)],
                        fades=[(0.19, 0.31), (0.42, 0.56), (0.67, 0.80)],
                        # the right page carries the panels: its half is dimmed to 45%, from just before the spine
                        dim=(0.46, 0.58, 0.45)),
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
    if spec.get('reflect') and dx > 0:
        # a band that starts inside the spread: its own reflection runs on to the left, so a fade never meets bare canvas
        canvas.paste(ImageOps.mirror(im), (dx - w, 0))
    return canvas


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--scale', type=float, default=1.0, help='a fraction of full size, for a quick look')
    ap.add_argument('--out', default=str(root / 'content/lumerian/shared'))
    ap.add_argument('--only', help='make this scene alone')
    a = ap.parse_args()
    w, h = round(7547 * a.scale), round(5368 * a.scale)
    for name, s in SPREADS.items():
        if a.only and name != a.only:
            continue
        left, right = window(s['left'], w, h), window(s['right'], w, h)
        f0, f1 = s['fade']
        ramp = Image.new('L', (w, 1))
        ramp.putdata([round(255 * smooth((x / w - f0) / (f1 - f0))) for x in range(w)])
        out = Image.composite(right, left, ramp.resize((w, h)))
        path = Path(a.out) / f'{name}.jpg'
        out.save(path, quality=90, subsampling=0, dpi=(450, 450))
        print(path, out.size)
    for name, s in BANDS.items():
        if (a.only and name != a.only) or not all((tarot / b['card'] / 'scene.jpg').exists() for b in s['bands']):
            continue
        out = window(s['bands'][0], w, h)
        for band, (f0, f1) in zip(s['bands'][1:], s['fades']):
            ramp = Image.new('L', (w, 1))
            ramp.putdata([round(255 * smooth((x / w - f0) / (f1 - f0))) for x in range(w)])
            out = Image.composite(window(band, w, h), out, ramp.resize((w, h)))
        if s.get('dim'):
            f0, f1, to = s['dim']
            ramp = Image.new('L', (w, 1))
            ramp.putdata([round(255 * (1 - to) * smooth((x / w - f0) / (f1 - f0))) for x in range(w)])
            out = Image.composite(Image.new('RGB', (w, h)), out, ramp.resize((w, h)))
        path = Path(a.out) / f'{name}.jpg'
        out.save(path, quality=90, subsampling=0, dpi=(450, 450))
        print(path, out.size)


if __name__ == '__main__':
    main()
