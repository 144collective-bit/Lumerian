#!/usr/bin/env python3
"""
Makes the short sample book for the designer's private page: twelve pages of the tarot book and its cover.

    python3 scripts/lumerian/build-sample.py [out/lumerian-tarot.bookpack]

Writes out/sample/book.json and its pictures, each no larger than 300 dots to the inch where it is used
largest, so that the print check still passes and the page opens quickly.
"""
import io
import json
import shutil
import sys
import zipfile
from pathlib import Path

from PIL import Image

root = Path(__file__).resolve().parents[2]
# page 1, facing pairs, and the last page: each keeps the side of the spread it has in the book
PAGES = [1, 2, 3, 10, 11, 12, 13, 98, 99, 184, 185, 192]
DPI = 302

pack = zipfile.ZipFile(sys.argv[1] if len(sys.argv) > 1 else root / 'out/lumerian-tarot.bookpack')
book = json.loads(pack.read('book.json'))
files = {n.split('/')[-1].rsplit('.', 1)[0]: n for n in pack.namelist() if n.startswith('assets/')}
book['pages'] = [book['pages'][n - 1] for n in PAGES]
book['meta']['title'] = f"{book['meta']['title']} (sample)"
# the whole book's spine, which twelve pages would not need
book['cover']['spineSpec'] = {**book['cover']['spineSpec'], 'mode': 'fixed'}

need = {}
for e in [e for p in book['pages'] for e in p['elements']] + book['cover']['elements']:
    if e['type'] != 'image' or not e.get('assetId'):
        continue
    a = book['assets'][e['assetId']]
    # millimetres of page to a dot of picture, as it is placed now
    fit = min if e.get('fit') == 'contain' else max
    mm = fit(e['w'] / a['w'], e['h'] / a['h']) * (e.get('zoom') or 1)
    need[e['assetId']] = max(need.get(e['assetId'], 0), mm * DPI / 25.4)

out = root / 'out/sample'
shutil.rmtree(out, ignore_errors=True)
out.mkdir(parents=True)
assets, names, size = {}, {}, 0
for n, (key, k) in enumerate(sorted(need.items())):
    a, data = book['assets'][key], pack.read(files[key])
    if k < 0.95:
        im = Image.open(io.BytesIO(data))
        im = im.resize((max(1, round(im.width * k + 0.5)), max(1, round(im.height * k + 0.5))), Image.LANCZOS)
        buf = io.BytesIO()
        im.save(buf, 'PNG', optimize=True) if a['type'] == 'image/png' else im.convert('RGB').save(buf, 'JPEG', quality=86, subsampling=0)
        if len(buf.getvalue()) < len(data):
            data, a = buf.getvalue(), {**a, 'w': im.width, 'h': im.height}
    name = f"{n:02d}.{'png' if a['type'] == 'image/png' else 'jpg'}"
    (out / name).write_bytes(data)
    assets[key], names[key], size = a, name, size + len(data)
book['assets'] = assets
(out / 'book.json').write_text(json.dumps({'book': book, 'files': names}, ensure_ascii=False), encoding='utf8')
print(f'{out}: {len(PAGES)} pages, {len(names)} pictures, {size / 1e6:.1f} MB')
