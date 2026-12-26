#!/usr/bin/env python3
"""
Makes a stronger copy of each trump's two diagrams, the wheel and the Tree of Life.

    python3 scripts/lumerian/strengthen-diagrams.py         # every captured trump

The app draws a trump's wheel and tree in finer, fainter lines than a suit card's, and on paper they all but
vanish. The copy has the same colours with its see-through parts made more solid (as if the picture lay on itself
twice): dial-strong.png beside dial.png, tree-strong.png beside tree.png. The book uses the copy where there is one;
the capture itself is left alone.
"""
from pathlib import Path
from PIL import Image

tarot = Path(__file__).resolve().parents[2] / 'content/lumerian/tarot'
for src in sorted(p for name in ('dial', 'tree') for p in tarot.glob(f'major-*/{name}.png')):
    im = Image.open(src).convert('RGBA')
    im.putalpha(im.getchannel('A').point(lambda a: round(255 - (255 - a) ** 2 / 255)))
    im.save(src.with_name(f'{src.stem}-strong.png'), optimize=True)
    print(src.parent.name, src.stem)
