#!/usr/bin/env python3
"""
Put the sharper card pictures into the Lumerian app.

    python3 scripts/lumerian/install-app-cards.py all [--orrery ../orrery] [--dry-run]
    python3 scripts/lumerian/install-app-cards.py major-04 cups-12

Each card's content/lumerian/tarot/SLUG/card-hd.jpg (made by sharpen-card.py) becomes the app's
    public/tarot/hd/SLUG.jpg and .webp   1089 x 1914, the Deck's large card
    public/tarot/SLUG.jpg and .webp      264 x 464, the small card everywhere else
in the same formats and about the same compression the app already uses. The pictures keep the app's colours and
dark rounded edge, so nothing else in the app changes. The app's offline cache treats card pictures as fixed, so
after installing, give public/sw.js a new CACHE name or phones that have the app installed keep the old pictures.

This only writes image files. The book designer still never talks to the app while it runs.
"""
import argparse, os, sys
from PIL import Image

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from importlib import import_module

DECK = import_module('sharpen-card').DECK
HD, SMALL = (1089, 1914), (264, 464)


def install(slug: str, content: str, orrery: str, dry: bool) -> str:
    src = os.path.join(content, slug, 'card-hd.jpg')
    if not os.path.exists(src):
        return f'{slug}: no card-hd.jpg, skipped (run sharpen-card.py first)'
    im = Image.open(src).convert('RGB')
    if im.size != HD:
        return f'{slug}: card-hd.jpg is {im.size[0]} x {im.size[1]}, not {HD[0]} x {HD[1]}; skipped'
    small = im.resize(SMALL, Image.LANCZOS)
    tarot = os.path.join(orrery, 'public/tarot')
    out = {
        os.path.join(tarot, 'hd', f'{slug}.jpg'): (im, dict(format='JPEG', quality=82, optimize=True, progressive=True)),
        os.path.join(tarot, 'hd', f'{slug}.webp'): (im, dict(format='WEBP', quality=75, method=6)),
        os.path.join(tarot, f'{slug}.jpg'): (small, dict(format='JPEG', quality=80, optimize=True, progressive=True)),
        os.path.join(tarot, f'{slug}.webp'): (small, dict(format='WEBP', quality=80, method=6)),
    }
    sizes = []
    for path, (pic, opts) in out.items():
        if not dry:
            pic.save(path, **opts)
        sizes.append(f'{os.path.relpath(path, tarot)} {os.path.getsize(path) // 1024 if not dry else "-"} KB')
    return f'{slug}: ' + ', '.join(sizes)


def main() -> None:
    root = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('slugs', nargs='+', help='card slugs such as major-04, or "all"')
    ap.add_argument('--content', default=os.path.join(root, 'content/lumerian/tarot'))
    ap.add_argument('--orrery', default=os.path.join(os.path.dirname(root), 'orrery'))
    ap.add_argument('--dry-run', action='store_true')
    a = ap.parse_args()
    slugs = DECK if a.slugs == ['all'] else a.slugs
    bad = [s for s in slugs if s not in DECK]
    if bad:
        sys.exit(f'not cards: {" ".join(bad)}')
    for slug in slugs:
        print(install(slug, a.content, a.orrery, a.dry_run), flush=True)


if __name__ == '__main__':
    main()
