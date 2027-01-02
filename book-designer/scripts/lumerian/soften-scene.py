#!/usr/bin/env python3
"""
Makes the softened copy of a card's scene that shows through the glass panels of its spread.

    python3 scripts/lumerian/soften-scene.py all            # every captured card
    python3 scripts/lumerian/soften-scene.py wands-14 ...   # the cards named
    python3 scripts/lumerian/soften-scene.py --shared       # the blended scenes of the opening and closing pages

A card's scene runs behind both of its pages, and the panels on it are dark glass: about a fifth of the scene
shows through. Its colour should, and its line drawings should not: a throne's outline, an arch or a row of
sprouts behind the words reads as clutter. So each panel has a piece of this softened scene set behind it, as
frosted glass does (the book's `glass`), and so does the title block.

With --shared it softens the blended scenes in content/lumerian/shared (contents-scene.jpg and the like), for
the panels of the pages that stand on them: contents-scene-soft.jpg beside contents-scene.jpg.

Writes scene-soft.jpg beside scene.jpg: the scene blurred by SIGMA_MM as printed, and kept small, since a
blurred picture has no detail to hold (PX_PER_MM is far more than the blur leaves).

For a card it also writes title-soft.png: the piece of that softened scene behind the title block, fading out at
its edge. The title, the keywords and the signs are small light words, so where the scene is brighter than MAX_LIGHT
under them a wide veil dims it, no more than that scene needs, thinning out slowly so that it has no edge to see. measure-titles.py checks the result in a built book.
"""
import argparse
import json
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

Image.MAX_IMAGE_PIXELS = None
root = Path(__file__).resolve().parents[2]
tarot = root / 'content/lumerian/tarot'

SPREAD_MM = 426      # the scene lies across both pages and their bleed
SIGMA_MM = 2.6       # wide enough to lose a line drawing, narrow enough to keep where the colour is
PX_PER_MM = 4
TITLE = (-3, -3, 216, 70)       # where title-soft.png lies on the card's page, in mm: x, y, w, h (TITLE_SOFT in tarotSpread.ts)
WORDS = (38, 11, 172, 47)       # the title block is inside this: left, top, right, bottom
KEYS_END = 38.5                 # where the keywords end, on a page with no line of signs under them
FADE_MM = (20, 16)              # the softened scene fades to nothing over this distance, sideways and up or down
MAX_LIGHT = 0.095               # relative luminance: white-grey words at 86% strength keep a contrast of 4.5 on it
MAX_LIGHT_TOP = 0.058           # and behind the small gold numeral over the title, down to 17 mm, easing to MAX_LIGHT at 23 mm

# The figure eight over two cards, which their pages tell the reader to look for: the middle, half the width, and the
# height factor of the curve, in page mm. Its upper half would be lost behind the softened scene, so the line is left open.
EIGHTS = {'major-01': (55.9, 56, 25.9, 26.2), 'major-08': (56, 56.5, 24.9, 24.75)}


def open_eight(out: np.ndarray, cx: float, cy: float, a: float, b: float) -> np.ndarray:
    """Thins `out` along the figure eight, so the scene's own line shows there: a little less towards the top, near the signs."""
    h, w = out.shape[:2]
    q, t = 4 * PX_PER_MM, np.linspace(0, 2 * np.pi, 600)
    across, down = a * np.cos(t) / (1 + np.sin(t) ** 2), b * np.sin(t) * np.cos(t) / (1 + np.sin(t) ** 2)
    line = Image.new('L', (w * 4, h * 4))
    ImageDraw.Draw(line).line([((cx - TITLE[0] + x) * q, (cy - TITLE[1] + y) * q) for x, y in zip(across, down)], fill=255, width=int(1.3 * q), joint='curve')
    m = np.asarray(line.filter(ImageFilter.GaussianBlur(0.35 * q)).resize((w, h), Image.LANCZOS)) / 255
    py = TITLE[1] + (np.arange(h) + 0.5) / PX_PER_MM
    out[..., 3] *= 1 - np.clip(m * 1.15, 0, 1) * (np.clip((py - 46) / 8, 0, 1) * 0.55 + 0.45)[:, None]
    return out


def spread(a: np.ndarray, reach: float, sigma: float) -> np.ndarray:
    """Along the last axis: the most within `reach` mm, then smoothed by `sigma` mm. The edge values carry on outside."""
    r, n = round(reach * PX_PER_MM), round(3 * sigma * PX_PER_MM)
    p = np.pad(a, ((0, 0), (r + n, r + n)), mode='edge')
    p = np.lib.stride_tricks.sliding_window_view(p, 2 * r + 1, axis=1).max(-1)
    k = np.exp(-0.5 * (np.arange(-n, n + 1) / (sigma * PX_PER_MM)) ** 2)
    return np.lib.stride_tricks.sliding_window_view(p, 2 * n + 1, axis=1) @ (k / k.sum())


def ease(v: np.ndarray) -> np.ndarray:
    v = np.clip(v, 0, 1)
    return v ** 3 * (v * (v * 6 - 15) + 10)


def title(folder: Path, force: bool, name: str = 'scene', side: str = '', to: Path | None = None) -> bool:
    """The piece behind a title block. `side` is for the shared scenes, which have a title on both pages: 'left' or 'right'. `to` names the picture."""
    src, dst = folder / f'{name}-soft.jpg', to or folder / (f'{name}-title-{side}.png' if side else 'title-soft.png')
    right = side == 'right'
    # a right page's text stands 7 mm further in, and only a card's page has a line of signs under the keywords
    words = (WORDS[0] + 7 * right, WORDS[1], WORDS[2] + 7 * right, WORDS[3] if not side else KEYS_END)
    # the shallower block's veil keeps closer to it, clear of what the scene shows below
    reach, sigma, end = (16, 13, 67) if not side else (6, 6, 56)
    if not src.exists() or (dst.exists() and not force and dst.stat().st_mtime >= src.stat().st_mtime):
        return False
    im = Image.open(src).convert('RGB')
    x, y, w, h = TITLE
    # the scene starts 3 mm off the page's left edge, and is centred on 303 mm of height (the page and its bleed)
    left, top = (x + 3 + 210 * right) * PX_PER_MM, round((y + 3) * PX_PER_MM + (im.height - 303 * PX_PER_MM) / 2)
    a = np.asarray(im.crop((left, top, left + w * PX_PER_MM, top + h * PX_PER_MM)), float) / 255
    px = x + (np.arange(a.shape[1]) + 0.5) / PX_PER_MM
    py = y + (np.arange(a.shape[0]) + 0.5) / PX_PER_MM
    # how much each spot under the words has to be dimmed (in the picture's own values, as a black veil dims it)
    lin = np.where(a <= 0.04045, a / 12.92, ((a + 0.055) / 1.055) ** 2.4)
    light = (lin * [0.2126, 0.7152, 0.0722]).sum(-1)
    limit = np.interp(py, [17, 23], [MAX_LIGHT_TOP, MAX_LIGHT])[:, None]
    if side:
        limit = limit * 0.92  # the labels on these pages are in more colours than the cards' gold
    need = np.clip(1 - (limit / np.maximum(light, limit)) ** (1 / 2.3), 0, 1)
    need[:, (px < words[0]) | (px > words[2])] = 0
    rows = (py > words[1]) & (py < words[3])
    need[~rows] = 0
    need[py <= WORDS[1]] = need[np.argmax(rows)]  # it carries on up and off the page
    # a wide veil that thins out slowly, so the scene looks darker there and nothing has an edge
    veil = spread(spread(need, reach, sigma).T, *((6, 5) if not side else (2, 4))).T
    veil *= ease((end - py) / 12)[:, None] * ease(((px - 1) if right else (209 - px)) / 22)[None, :]
    # the softened scene, under the words only, with the veil over it
    dx = np.maximum(0, np.maximum(words[0] - px, px - words[2]))[None, :] / FADE_MM[0]
    dy = np.maximum(0, np.maximum(words[1] - py, py - words[3]))[:, None] / FADE_MM[1]
    soft = ease(1 - np.hypot(dx, dy))
    alpha = soft + veil - soft * veil
    colour = a * (soft * (1 - veil) / np.maximum(alpha, 1e-6))[..., None]
    out = np.dstack([colour, alpha]).clip(0, 1) * 255
    if not side and folder.name in EIGHTS:
        out = open_eight(out.round(), *EIGHTS[folder.name])
    Image.fromarray(out.round().astype('uint8'), 'RGBA').save(dst, optimize=True)
    print(f'{folder.name}: {dst.name} {out.shape[1]} x {out.shape[0]}, {dst.stat().st_size // 1024} KB', flush=True)
    return True


def soften(folder: Path, force: bool, name: str = 'scene') -> bool:
    src, dst = folder / f'{name}.jpg', folder / f'{name}-soft.jpg'
    if not src.exists() or (dst.exists() and not force and dst.stat().st_mtime >= src.stat().st_mtime):
        return False
    im = Image.open(src).convert('RGB')
    w = SPREAD_MM * PX_PER_MM
    im = im.resize((w, round(w * im.height / im.width)), Image.LANCZOS)
    im = im.filter(ImageFilter.GaussianBlur(SIGMA_MM * PX_PER_MM))
    im.save(dst, quality=90, subsampling=0, optimize=True)
    print(f'{folder.name}: {dst.name} {im.width} x {im.height}, {dst.stat().st_size // 1024} KB', flush=True)
    return True


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('slugs', nargs='*', help='card slugs such as major-04 or cups-12, or "all"')
    ap.add_argument('--shared', action='store_true', help='soften the blended scenes of the opening and closing pages instead')
    ap.add_argument('--force', action='store_true', help='remake the pictures even when they are newer than the scene')
    a = ap.parse_args()
    if a.shared:
        shared = root / 'content/lumerian/shared'
        names = sorted(p.stem for p in shared.glob('*-scene*.jpg') if not p.stem.endswith('-soft'))
        made = sum(soften(shared, a.force, n) + title(shared, a.force, n, 'left') + title(shared, a.force, n, 'right') for n in names)
        # a layout of the spreads chapter that stands on a card's own scene has its title there without the card's signs
        layouts = [q for q in json.loads((root / 'content/lumerian/intro/front.json').read_text(encoding='utf8'))['spreads']['layouts'] if f'layout-{q["id"]}-scene' not in names]
        made += sum(title(tarot / q['scene'], a.force, side='left', to=shared / f'layout-{q["id"]}-scene-title-left.png') for q in layouts)
        print(f'{made} made, {3 * len(names) + len(layouts) - made} already there')
        return
    if not a.slugs:
        ap.error('name the cards, or "all", or give --shared')
    folders = sorted(p for p in tarot.iterdir() if (p / 'scene.jpg').exists()) if a.slugs == ['all'] else [tarot / s for s in a.slugs]
    missing = [f.name for f in folders if not (f / 'scene.jpg').exists()]
    if missing:
        raise SystemExit(f'no scene.jpg for: {" ".join(missing)}')
    made = sum(soften(f, a.force) + title(f, a.force) for f in folders)
    print(f'{made} made, {2 * len(folders) - made} already there')


if __name__ == '__main__':
    main()
