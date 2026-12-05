# Converts the Library's plates (listed by build-library.mjs) to small WebP files in public/library/img.
# Run from the orrery folder after `node scripts/build-library.mjs`. Needs Pillow.
import json, os, sys
from PIL import Image

here = os.path.dirname(os.path.abspath(__file__))
vault = os.path.normpath(os.path.join(here, '..', '..'))
public = os.path.join(here, '..', 'public')
done = 0
for src, dest in json.load(open(os.path.join(here, 'library-images.json'))):
    path = os.path.join(vault, src)
    out = os.path.join(public, dest)
    if not os.path.exists(path):
        print('missing', src, file=sys.stderr); continue
    if os.path.exists(out) and os.path.getmtime(out) >= os.path.getmtime(path):
        continue
    os.makedirs(os.path.dirname(out), exist_ok=True)
    im = Image.open(path)
    im = im.convert('RGBA' if im.mode in ('RGBA', 'LA', 'P') else 'RGB')
    im.thumbnail((720, 1100))
    im.save(out, 'WEBP', quality=68, method=6)
    done += 1
print(f'library images: {done} converted')
