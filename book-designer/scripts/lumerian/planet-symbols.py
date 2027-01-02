#!/usr/bin/env python3
"""
Brings the symbols of Uranus, Neptune and Pluto up to the size of the others.

    python3 scripts/lumerian/planet-symbols.py

The app draws these three at about half the size of the seven older planets and the signs, so in the book they
looked like mistakes beside them. The script redraws each picture so that the symbol fills the same part of its
square as the rest. On Death's page, which is blue, the app's Pluto is orange: it takes the colours of the Mars beside
it. A symbol that is already full size is left alone. Run it after `capture-card.mjs` captures one of these cards again.
"""
from pathlib import Path

import numpy as np
from PIL import Image

tarot = Path(__file__).resolve().parents[2] / 'content/lumerian/tarot'
SIDE, FULL = 355, 250     # the picture's side, and how much of it a symbol takes, in pixels
# a card of an element has its modern planet in the place of a sign
SYMBOLS = ['major-00/sig-sign', 'major-12/sig-sign', 'major-20/sig-sign', 'major-13/sig-pluto', 'major-17/sig-uranus', 'major-18/sig-neptune']
RECOLOUR = {'major-13/sig-pluto': 'major-13/sig-mars'}


def colours_of(path: Path) -> np.ndarray:
    """The colour a drawing has at each strength of its line, from its faint glow to its middle."""
    a = np.asarray(Image.open(path).convert('RGBA')).astype(float)
    strength, table = a[..., 3].astype(int), np.zeros((256, 3))
    last = a[strength > 240][:, :3].mean(0)
    for v in range(255, -1, -1):
        here = a[strength == v][:, :3]
        if len(here) > 3 and v > 0:
            last = here.mean(0)
        table[v] = last
    return table


for name in SYMBOLS:
    path = tarot / f'{name}.png'
    im = Image.open(path).convert('RGBA')
    y, x = np.where(np.asarray(im)[..., 3] > 150)
    size = max(y.max() - y.min(), x.max() - x.min())
    if size > 0.85 * FULL:
        print(f'{name}: already full size')
        continue
    cx, cy, half = (x.min() + x.max()) / 2, (y.min() + y.max()) / 2, SIDE / 2 * size / FULL
    wide = Image.new('RGBA', (SIDE + 400, SIDE + 400))
    wide.paste(im, (200, 200))
    out = wide.crop(tuple(round(v + 200) for v in (cx - half, cy - half, cx + half, cy + half))).resize((SIDE, SIDE), Image.LANCZOS)
    if name in RECOLOUR:
        a = np.asarray(out).copy()
        a[..., :3] = colours_of(tarot / f'{RECOLOUR[name]}.png')[a[..., 3].astype(int)]
        out = Image.fromarray(a, 'RGBA')
    out.save(path)
    print(f'{name}: {FULL / size:.2f} times larger')
