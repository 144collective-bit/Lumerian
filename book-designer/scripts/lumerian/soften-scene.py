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
"""
import argparse
from pathlib import Path
from PIL import Image, ImageFilter

Image.MAX_IMAGE_PIXELS = None
root = Path(__file__).resolve().parents[2]
tarot = root / 'content/lumerian/tarot'

SPREAD_MM = 426      # the scene lies across both pages and their bleed
SIGMA_MM = 2.6       # wide enough to lose a line drawing, narrow enough to keep where the colour is
PX_PER_MM = 4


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
    ap.add_argument('--force', action='store_true', help='remake scene-soft.jpg even when it is newer than the scene')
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
    made = sum(soften(f, a.force) for f in folders)
    print(f'{made} made, {len(folders) - made} already there')


if __name__ == '__main__':
    main()
