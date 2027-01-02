#!/usr/bin/env python3
"""
Measures how clearly the words at the head of a page (title, keywords, a card's signs) stand out from the picture behind them.

    python3 scripts/lumerian/measure-titles.py [out/lumerian-tarot.bookpack]

The figure is the contrast ratio of the words with the lightest part of the scene under them. 4.5 is the usual
least for small type; the title is large, so 3 will do for it. A card that falls short is listed and the script
fails: lower MAX_LIGHT in soften-scene.py and make the pictures again.
"""
import io
import json
import re
import sys
import zipfile
from pathlib import Path

import numpy as np
from PIL import Image

root = Path(__file__).resolve().parents[2]
pack = zipfile.ZipFile(sys.argv[1] if len(sys.argv) > 1 else root / 'out/lumerian-tarot.bookpack')
book = json.loads(pack.read('book.json'))
files = {n.split('/')[-1].rsplit('.', 1)[0]: n for n in pack.namelist()}


def light(c):
    c = np.asarray(c, float)
    return (np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4) * [0.2126, 0.7152, 0.0722]).sum(-1)


def colour(c):
    if c.startswith('#'):
        return np.array([int(c[i:i + 2], 16) / 255 for i in (1, 3, 5)]), 1
    v = [float(x) for x in re.findall(r'[\d.]+', c)]
    return np.array(v[:3]) / 255, v[3] if len(v) > 3 else 1



def over_scene(page, box, y, x, w, h):
    """The piece of title block over the scene it lies on, as they print."""
    s = next(e for e in page['elements'] if e['type'] == 'image' and e.get('name', '').startswith('Scene') and e['w'] > 400)
    im = Image.open(io.BytesIO(pack.read(files[s['assetId']]))).convert('RGB')
    k, top = im.width / s['w'], (im.height - s['h'] * im.width / s['w']) / 2   # it covers its box, centred
    cut = im.crop((round((x - s['x']) * k), round((y - s['y']) * k + top), round((x + w - s['x']) * k), round((y + h - s['y']) * k + top)))
    under, a = np.asarray(cut.resize((box.shape[1], box.shape[0]), Image.LANCZOS)) / 255, box[..., 3:]
    return np.dstack([box[..., :3] * a + under * (1 - a), np.ones(a.shape)])


out = []
for page in book['pages']:
    glass = next((e for e in page['elements'] if e.get('name') == 'Title glass'), None)
    if not glass:
        assert not page['name'].endswith('· card'), f"{page['name']} has no softened scene behind its title"
        continue
    im = Image.open(io.BytesIO(pack.read(files[glass['assetId']]))).convert('RGBA')
    k, px = im.width / glass['w'], np.asarray(im) / 255
    for e in page['elements']:
        if e['type'] != 'text' or not 10 <= e['y'] < 41:
            continue
        style = book['styles'][e['styleId']]
        words = re.sub('<[^>]+>', '', e['html']).replace('&nbsp;', ' ')
        w = min(e['w'], len(words) * (e.get('sizePt') or style['sizePt']) * 0.3528 * 0.62)
        x = e['x'] + (e['w'] - w) / 2 if (e.get('align') or style.get('align')) == 'center' else e['x']
        box = px[round((e['y'] - glass['y']) * k):round((e['y'] + e['h'] - glass['y']) * k), round((x - glass['x']) * k):round((x + w - glass['x']) * k)]
        assert np.median(box[..., 3]) > 0.9, f"{page['name']}: {e['name']} has no softened scene behind it"
        if box[..., 3].min() <= 0.9:   # the block is open along a figure eight (EIGHTS in soften-scene.py): what shows there is the scene
            box = over_scene(page, box, e['y'], x, w, e['h'])
        c, a = colour(e.get('color') or style['color'])
        under, ink = np.percentile(light(box[..., :3]), 98), light(c * a + box[..., :3].reshape(-1, 3).mean(0) * (1 - a))
        out.append(((max(ink, under) + 0.05) / (min(ink, under) + 0.05), 3 if e['name'] == 'Title' else 4.5, page['name'], e['name']))
short = [q for q in sorted(out) if q[0] < q[1]]
for ratio, least, page, name in short:
    print(f'{page}: {name} {ratio:.1f}, wants {least}')
print(f'{len(out)} lines of words, {len(short)} too faint, weakest {min(out)[0]:.1f} ({min(out)[2]}, {min(out)[3]})')
sys.exit(1 if short else 0)
