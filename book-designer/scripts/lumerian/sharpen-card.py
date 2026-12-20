#!/usr/bin/env python3
"""
A sharper card picture for the book, from a larger public-domain scan of the same 1909 Rider-Waite art.

    python3 scripts/lumerian/sharpen-card.py major-04 [major-03 ...] [--scan FILE] [--content DIR]

The app's own card picture (content/lumerian/tarot/SLUG/card.jpg, 792 x 1392) stays the reference. The scan is
lined up with it feature by feature, so every marker in key.json still sits on its symbol, then cut to the same
frame, given the app's dark rounded edge, and given the app's colours (light and shade from the scan, colour from the app). The result is card-hd.jpg
(1089 x 1914, about 446 dpi at the 62 mm the card is printed), with card-hd.json saying where it came from.
The book uses card-hd.jpg when it is there; capture-card.mjs never touches it.

Without --scan, the scan is fetched from Wikimedia Commons ("RWS Tarot NN Name.jpg", public domain).
Needs numpy, Pillow and OpenCV (pip install opencv-python-headless).
"""
import argparse, json, os, sys, tempfile, urllib.parse, urllib.request
import numpy as np
import cv2
from PIL import Image

MAJORS = ['Fool', 'Magician', 'High Priestess', 'Empress', 'Emperor', 'Hierophant', 'Lovers', 'Chariot', 'Strength', 'Hermit',
          'Wheel of Fortune', 'Justice', 'Hanged Man', 'Death', 'Temperance', 'Devil', 'Tower', 'Star', 'Moon', 'Sun', 'Judgement', 'World']
SCALE = 11 / 8  # 792 x 1392 -> 1089 x 1914, exactly the same shape
UA = 'book-designer/1.0 (print layout of public-domain tarot scans)'


def commons_title(slug: str) -> str:
    n = int(slug.split('-')[1])
    return f'RWS Tarot {n:02d} {MAJORS[n]}.jpg'


def get(url: str, timeout: int = 120) -> bytes:
    """Fetch politely: Wikimedia answers 429 when asked too often, and says how long to wait."""
    import time, urllib.error
    for attempt in range(6):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': UA}), timeout=timeout) as r:
                return r.read()
        except urllib.error.HTTPError as e:
            if e.code != 429 or attempt == 5:
                raise
            wait = int(e.headers.get('Retry-After') or 0) or 15 * (attempt + 1)
            print(f'  Wikimedia asks to wait {wait}s', file=sys.stderr)
            time.sleep(min(wait, 120))
    raise RuntimeError('unreachable')


def fetch(title: str, into: str) -> tuple[str, dict]:
    api = 'https://commons.wikimedia.org/w/api.php?' + urllib.parse.urlencode(
        {'action': 'query', 'titles': f'File:{title}', 'prop': 'imageinfo', 'iiprop': 'url|size|sha1|extmetadata', 'format': 'json'})
    page = next(iter(json.loads(get(api, 60))['query']['pages'].values()))
    if 'imageinfo' not in page:
        raise SystemExit(f'{title} is not on Wikimedia Commons; pass --scan FILE')
    info = page['imageinfo'][0]
    meta = info.get('extmetadata', {})
    licence = meta.get('LicenseShortName', {}).get('value', '')
    if 'public domain' not in licence.lower():
        raise SystemExit(f'{title}: licence is "{licence}", not public domain; not using it')
    path = os.path.join(into, title.replace(' ', '_'))
    with open(path, 'wb') as f:
        f.write(get(info['url']))
    page_url = 'https://commons.wikimedia.org/wiki/File:' + urllib.parse.quote(title.replace(' ', '_'))
    return path, {'source': page_url, 'file': info['url'].split('?')[0], 'sha1': info.get('sha1'), 'licence': licence,
                  'artist': 'Pamela Colman Smith (1909)', 'scan': f"{info.get('width')} x {info.get('height')}"}


def register(app: np.ndarray, scan: np.ndarray) -> tuple[np.ndarray, int, int]:
    """Affine map from app pixels to scan pixels, from SIFT features the two share (the line art is the same)."""
    sift = cv2.SIFT_create(nfeatures=6000)
    ga, gs = (cv2.cvtColor(x, cv2.COLOR_RGB2GRAY) for x in (app, scan))
    # the scan's linework is finer; compare at the app's scale
    k = app.shape[0] / scan.shape[0]
    gs_small = cv2.resize(gs, None, fx=k, fy=k, interpolation=cv2.INTER_AREA)
    ka, da = sift.detectAndCompute(ga, None)
    ks, ds = sift.detectAndCompute(gs_small, None)
    pairs = cv2.BFMatcher().knnMatch(da, ds, k=2)
    good = [m for m, n in (p for p in pairs if len(p) == 2) if m.distance < 0.72 * n.distance]
    src = np.float32([ka[m.queryIdx].pt for m in good])
    dst = np.float32([ks[m.trainIdx].pt for m in good]) / k
    M, inl = cv2.estimateAffine2D(src, dst, method=cv2.RANSAC, ransacReprojThreshold=2.5, maxIters=20000, confidence=0.999)
    if M is None:
        raise SystemExit('could not line the scan up with the app card')
    return M, int(inl.sum()), len(good)


def match_colours(img: np.ndarray, ref: np.ndarray, mask: np.ndarray) -> np.ndarray:
    """
    Light from the scan, colour from the app. The scan's lightness is matched to the app's (so the picture is
    as bright), then each pixel takes the app's own colour at that place: the two are lined up, so the app's
    colours stay exactly where the app has them, and the detail comes from the sharper scan. This is the
    same split JPEG makes, where colour is stored at lower resolution than brightness.
    """
    a = cv2.cvtColor(img, cv2.COLOR_RGB2LAB)
    r = cv2.cvtColor(ref, cv2.COLOR_RGB2LAB)
    L = a[..., 0]
    src, tgt = L[mask].ravel(), r[..., 0][mask].ravel()
    s_vals, s_counts = np.unique(src, return_counts=True)
    t_vals, t_counts = np.unique(tgt, return_counts=True)
    table = np.interp(np.cumsum(s_counts) / src.size, np.cumsum(t_counts) / tgt.size, t_vals)
    full = np.interp(np.arange(256), s_vals, table)
    out = r.copy()
    out[..., 0] = full[L].astype(np.uint8)
    # the app's colour, softened a touch so its own blur and JPEG blocks don't show against the sharper lines
    out[..., 1:] = cv2.GaussianBlur(r[..., 1:], (0, 0), 1.2)
    return cv2.cvtColor(out, cv2.COLOR_LAB2RGB)


def frame_mask(app: np.ndarray) -> np.ndarray:
    """The app's dark rounded edge: dark pixels joined to the outside of the picture."""
    dark = (app.max(axis=2) < 48).astype(np.uint8)
    h, w = dark.shape
    seed = np.zeros((h + 2, w + 2), np.uint8)
    edge = dark.copy()
    for (x, y) in [(0, 0), (w - 1, 0), (0, h - 1), (w - 1, h - 1), (w // 2, 0), (w // 2, h - 1), (0, h // 2), (w - 1, h // 2)]:
        if edge[y, x]:
            cv2.floodFill(edge, seed, (x, y), 2)
    return edge == 2


def sharpen(slug: str, content: str, scan_path: str | None, tmp: str) -> None:
    folder = os.path.join(content, slug)
    app = np.array(Image.open(os.path.join(folder, 'card.jpg')).convert('RGB'))
    meta: dict = {}
    if scan_path:
        meta = {'source': os.path.basename(scan_path)}
    else:
        scan_path, meta = fetch(commons_title(slug), tmp)
    scan = np.array(Image.open(scan_path).convert('RGB'))

    M, inliers, matches = register(app, scan)
    sx, sy = np.hypot(M[0, 0], M[1, 0]), np.hypot(M[0, 1], M[1, 1])
    # out pixel (u, v) = app pixel (u, v) / SCALE -> scan pixel M . (u / SCALE, v / SCALE, 1)
    W, H = round(app.shape[1] * SCALE), round(app.shape[0] * SCALE)
    A = M.copy(); A[:, :2] /= SCALE
    out = cv2.warpAffine(scan, A, (W, H), flags=cv2.INTER_LANCZOS4 | cv2.WARP_INVERSE_MAP, borderMode=cv2.BORDER_REPLICATE)

    # check the fit: the scan, shrunk back, should line up with the app's card edge for edge
    back = cv2.resize(out, (app.shape[1], app.shape[0]), interpolation=cv2.INTER_AREA)
    ea, eb = (cv2.Canny(cv2.cvtColor(x, cv2.COLOR_RGB2GRAY), 60, 160) for x in (app, back))
    fit = float((cv2.dilate(ea, np.ones((3, 3))) & eb).sum() / max(1, eb.sum()))

    big_app = cv2.resize(app, (W, H), interpolation=cv2.INTER_CUBIC)
    frame = cv2.resize(frame_mask(app).astype(np.uint8), (W, H), interpolation=cv2.INTER_NEAREST).astype(bool)
    frame = cv2.dilate(frame.astype(np.uint8), np.ones((3, 3), np.uint8)).astype(bool)
    out = match_colours(out, big_app, ~frame)
    out[frame] = big_app[frame]  # the app's own dark rounded edge

    Image.fromarray(out).save(os.path.join(folder, 'card-hd.jpg'), quality=93, subsampling=0)
    meta.update({'size': f'{W} x {H}', 'scanPixelsPerAppPixel': [round(sx, 4), round(sy, 4)], 'shear': round(float(M[0, 1] / M[0, 0]), 5),
                 'features': {'matched': matches, 'agreeing': inliers}, 'edgeFit': round(fit, 3),
                 'note': 'Lined up with card.jpg so key.json markers keep their places. Light and shade from the scan, colour from card.jpg.'})
    with open(os.path.join(folder, 'card-hd.json'), 'w') as f:
        json.dump(meta, f, indent=1, ensure_ascii=False)
        f.write('\n')
    print(f'{slug}: card-hd.jpg {W} x {H} from {meta.get("source")}; {inliers}/{matches} features agree, scale {sx:.3f} x {sy:.3f}, edge fit {fit:.2f}')


def main() -> None:
    root = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('slugs', nargs='+')
    ap.add_argument('--scan', help='use this scan file instead of fetching one (one slug only)')
    ap.add_argument('--content', default=os.path.join(root, 'content/lumerian/tarot'))
    a = ap.parse_args()
    if a.scan and len(a.slugs) > 1:
        sys.exit('--scan goes with a single card')
    with tempfile.TemporaryDirectory() as tmp:
        for slug in a.slugs:
            sharpen(slug, a.content, a.scan, tmp)


if __name__ == '__main__':
    main()
