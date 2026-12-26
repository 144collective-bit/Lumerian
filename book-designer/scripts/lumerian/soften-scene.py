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
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

Image.MAX_IMAGE_PIXELS = None
root = Path(__file__).resolve().parents[2]
tarot = root / 'content/lumerian/tarot'

SPREAD_MM = 426      # the scene lies across both pages and their bleed
SIGMA_MM = 2.6       # wide enough to lose a line drawing, narrow enough to keep where the colour is
PX_PER_MM = 4
TITLE = (-3, -3, 216, 70)       # where title-soft.png lies on the card's page, in mm: x, y, w, h (TITLE_SOFT in tarotSpread.ts)
WORDS = (38, 11, 172, 47)       # the title block is inside this: left, top, right, bottom
FADE_MM = (20, 16)              # the softened scene fades to nothing over this distance, sideways and up or down
MAX_LIGHT = 0.095               # relative luminance: white-grey words at 86% strength keep a contrast of 4.5 on it
MAX_LIGHT_TOP = 0.058           # and behind the small gold numeral over the title, down to 17 mm, easing to MAX_LIGHT at 23 mm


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


def title(folder: Path, force: bool) -> bool:
    src, dst = folder / 'scene-soft.jpg', folder / 'title-soft.png'
    if not src.exists() or (dst.exists() and not force and dst.stat().st_mtime >= src.stat().st_mtime):
        return False
    im = Image.open(src).convert('RGB')
    x, y, w, h = TITLE
    # the scene starts 3 mm off the page's left edge, and is centred on 303 mm of height (the page and its bleed)
    left, top = (x + 3) * PX_PER_MM, round((y + 3) * PX_PER_MM + (im.height - 303 * PX_PER_MM) / 2)
    a = np.asarray(im.crop((left, top, left + w * PX_PER_MM, top + h * PX_PER_MM)), float) / 255
    px = x + (np.arange(a.shape[1]) + 0.5) / PX_PER_MM
    py = y + (np.arange(a.shape[0]) + 0.5) / PX_PER_MM
    # how much each spot under the words has to be dimmed (in the picture's own values, as a black veil dims it)
    lin = np.where(a <= 0.04045, a / 12.92, ((a + 0.055) / 1.055) ** 2.4)
    light = (lin * [0.2126, 0.7152, 0.0722]).sum(-1)
    limit = np.interp(py, [17, 23], [MAX_LIGHT_TOP, MAX_LIGHT])[:, None]
    need = np.clip(1 - (limit / np.maximum(light, limit)) ** (1 / 2.3), 0, 1)
    need[:, (px < WORDS[0]) | (px > WORDS[2])] = 0
    rows = (py > WORDS[1]) & (py < WORDS[3])
    need[~rows] = 0
    need[py <= WORDS[1]] = need[np.argmax(rows)]  # it carries on up and off the page
    # a wide veil that thins out slowly, so the scene looks darker there and nothing has an edge
    veil = spread(spread(need, 16, 13).T, 6, 5).T
    veil *= ease((67 - py) / 12)[:, None] * ease((209 - px) / 22)[None, :]
    # the softened scene, under the words only, with the veil over it
    dx = np.maximum(0, np.maximum(WORDS[0] - px, px - WORDS[2]))[None, :] / FADE_MM[0]
    dy = np.maximum(0, np.maximum(WORDS[1] - py, py - WORDS[3]))[:, None] / FADE_MM[1]
    soft = ease(1 - np.hypot(dx, dy))
    alpha = soft + veil - soft * veil
    colour = a * (soft * (1 - veil) / np.maximum(alpha, 1e-6))[..., None]
    out = np.dstack([colour, alpha]).clip(0, 1) * 255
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
        names = sorted(p.stem for p in shared.glob('*-scene*.jpg') if not p.stem.endswith('-soft') and not p.stem.startswith('layout-'))
        made = sum(soften(shared, a.force, n) for n in names)
        print(f'{made} made, {len(names) - made} already there')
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
