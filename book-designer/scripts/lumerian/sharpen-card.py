#!/usr/bin/env python3
"""
A sharper card picture for the book, from a larger public-domain scan of the same 1909 Rider-Waite art.

    python3 scripts/lumerian/sharpen-card.py major-04 [major-03 ...] [--scan FILE] [--content DIR] [--cache DIR] [--force]
    python3 scripts/lumerian/sharpen-card.py all        # every card in the deck: 22 trumps and 56 suit cards

The app's own card picture (content/lumerian/tarot/SLUG/card.jpg, 792 x 1392) stays the reference. When a card
has no folder yet, its card.jpg is copied from the app (../orrery/public/tarot/hd/SLUG.jpg), but only while the
app still has its original 792 x 1392 picture: once install-app-cards.py has put the sharper one in, the reference
comes from the book's copy. The scan is
lined up with it feature by feature, so every marker in key.json still sits on its symbol, then cut to the same
frame, given the app's dark rounded edge, and given the app's colours (light and shade from the scan, colour from the app). The result is card-hd.jpg
(1089 x 1914, about 446 dpi at the 62 mm the card is printed), with card-hd.json saying where it came from.
The book uses card-hd.jpg when it is there; capture-card.mjs never touches it.

Without --scan, the scan is fetched from Wikimedia Commons, public domain: "RWS Tarot NN Name.jpg" for the trumps,
"Wands01.jpg" to "Pents14.jpg" for the suits (01 Ace to 10, then 11 Page, 12 Knight, 13 Queen, 14 King, as in the app).
--cache keeps the downloads, so a second run fetches nothing. A card that already has card-hd.jpg is skipped
unless --force is given. A scan that is worn where the app's picture is whole is drawn again there (MEND); --mend does only
that, to a card-hd.jpg that is already there, and fetches nothing.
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


# Cards cut a little wider than the app cuts them. The app's picture leaves out a strip down each side of the
# printed card, and its dark edge covers a little more. On The Tower that strip holds the left column of the
# falling sparks: the card has twenty-two (the text counts them) and the app's cut shows twenty-one. `left` and
# `right` are where the picture's sides fall on the scan, in scan pixels, inside the dark edge (`edge`, app
# pixels). The frame keeps its shape, so the picture is set about 2% narrower than the app sets it.
RECUT = {'major-16': {'left': 31, 'right': 1021, 'edge': 18}}

# Cards whose scan is damaged where the app's own picture is not: the outline of each worn place, as fractions of the
# card. The Three of Pentacles' scan has lost the ink of a corner of the arch and of the top coin.
MEND = {'pentacles-03': [[(.5742, .0810), (.5999, .0828), (.6122, .0888), (.6244, .1097), (.6535, .1228), (.6627, .1289), (.6397, .1350), (.6535, .1515), (.6336, .1594),
                          (.6214, .1611), (.6137, .1411), (.5923, .1454), (.5693, .1498), (.5509, .1498), (.5402, .1411), (.5249, .1254), (.4959, .1254), (.4928, .1184),
                          (.5050, .1080), (.5310, .1080), (.5356, .1010), (.5418, .0923), (.5693, .0940)]]}

SUITS = {'wands': 'Wands', 'cups': 'Cups', 'swords': 'Swords', 'pentacles': 'Pents'}
DECK = [f'major-{n:02d}' for n in range(22)] + [f'{s}-{n:02d}' for s in SUITS for n in range(1, 15)]


def commons_title(slug: str) -> str:
    suit, num = slug.split('-')
    n = int(num)
    return f'RWS Tarot {n:02d} {MAJORS[n]}.jpg' if suit == 'major' else f'{SUITS[suit]}{n:02d}.jpg'


def get(url: str, timeout: int = 120) -> bytes:
    """Fetch politely: Wikimedia answers 429 when asked too often, and says how long to wait."""
    import time, urllib.error
    for attempt in range(8):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': UA}), timeout=timeout) as r:
                return r.read()
        except urllib.error.HTTPError as e:
            if e.code != 429 or attempt == 7:
                raise
            wait = int(e.headers.get('Retry-After') or 0) or 30 * (attempt + 1)
            print(f'  Wikimedia asks to wait {wait}s', file=sys.stderr, flush=True)
            time.sleep(min(wait, 900) + 5)  # wait as long as it asks
    raise RuntimeError('unreachable')


def fetch(title: str, into: str) -> tuple[str, dict]:
    path = os.path.join(into, title.replace(' ', '_'))
    if os.path.exists(path) and os.path.exists(path + '.json'):
        with open(path + '.json') as f:
            return path, json.load(f)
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
    with open(path, 'wb') as f:
        f.write(get(info['url']))
    page_url = 'https://commons.wikimedia.org/wiki/File:' + urllib.parse.quote(title.replace(' ', '_'))
    meta = {'source': page_url, 'file': info['url'].split('?')[0], 'sha1': info.get('sha1'), 'licence': licence,
            'artist': 'Pamela Colman Smith (1909)', 'scan': f"{info.get('width')} x {info.get('height')}"}
    with open(path + '.json', 'w') as f:
        json.dump(meta, f)
    import time
    time.sleep(15)  # one card at a time, gently
    return path, meta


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


def descreen(L: np.ndarray, sigma: float = 2.0, ink: int = 95, amount: float = 0.6) -> np.ndarray:
    """
    The 1909 cards were printed with a fine screen of dots, and the scans show it: at full size it reads as grain.
    Smooth it away everywhere except the ink lines (dark even when softened, which a dot is not), then sharpen a
    touch, so the linework stays crisp and the flat colour is clean.
    """
    L = L.astype(np.float32)
    soft = cv2.GaussianBlur(L, (0, 0), sigma)
    ink_mask = (cv2.GaussianBlur(L, (0, 0), 0.8) < ink).astype(np.float32)
    ink_mask = cv2.GaussianBlur(cv2.dilate(ink_mask, np.ones((3, 3))), (0, 0), 1.0)
    out = ink_mask * L + (1 - ink_mask) * soft
    out += amount * (out - cv2.GaussianBlur(out, (0, 0), 1.2))
    return np.clip(out, 0, 255).astype(np.uint8)


def match_colours(img: np.ndarray, ref: np.ndarray, mask: np.ndarray) -> np.ndarray:
    """
    Light from the scan, colour from the app. The scan's lightness is matched to the app's (so the picture is
    as bright), then each pixel takes the app's own colour at that place: the two are lined up, so the app's
    colours stay exactly where the app has them, and the detail comes from the sharper scan. This is the
    same split JPEG makes, where colour is stored at lower resolution than brightness.
    """
    a = cv2.cvtColor(img, cv2.COLOR_RGB2LAB)
    r = cv2.cvtColor(ref, cv2.COLOR_RGB2LAB)
    L = descreen(a[..., 0])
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


def recoloured(app: np.ndarray, out: np.ndarray, T: np.ndarray, edge: int) -> np.ndarray:
    """
    The app's colours for a picture cut wider than the app's (RECUT): the app's card moved to where the new cut
    has each place. The strip the app never showed has no colour of its own: it takes the colour beside it, and
    where the scan is yellow there (a spark), the app's own yellow.
    """
    h, w = app.shape[:2]
    H, W = out.shape[:2]
    fill = app.copy()
    inner = fill[edge:h - edge, edge:w - edge]
    fill = cv2.copyMakeBorder(inner, edge, edge, edge, edge, cv2.BORDER_REPLICATE)  # the dark edge takes the colour beside it
    B = T.copy(); B[:, :2] /= (W / w)
    moved = cv2.warpAffine(fill, B, (W, H), flags=cv2.INTER_CUBIC | cv2.WARP_INVERSE_MAP, borderMode=cv2.BORDER_REPLICATE)
    hidden = np.ones((h, w), np.uint8); hidden[edge:h - edge, edge:w - edge] = 0
    hidden = cv2.warpAffine(hidden, B, (W, H), flags=cv2.INTER_NEAREST | cv2.WARP_INVERSE_MAP, borderMode=cv2.BORDER_CONSTANT, borderValue=1).astype(bool)
    lab_app, lab_out, lab = cv2.cvtColor(app, cv2.COLOR_RGB2LAB), cv2.cvtColor(out, cv2.COLOR_RGB2LAB), cv2.cvtColor(moved, cv2.COLOR_RGB2LAB)
    yellow_app = (lab_app[..., 2] > 170) & (lab_app[..., 0] > 170) & (np.abs(lab_app[..., 1].astype(int) - 128) < 14)
    if yellow_app.sum() > 200:
        yl, ya, yb = (np.median(lab_app[..., i][yellow_app]) for i in range(3))
        # yellow and light at the place itself: the cream paper beyond the print must not tint the black beside it
        spark = hidden & (cv2.GaussianBlur(lab_out[..., 2], (0, 0), 1.2) > 150) & (cv2.medianBlur(lab_out[..., 0], 5) > 120)
        # the lightness too: a yellow this strong on a dark ground is no colour a screen has, and would come back grey
        lab[..., 0][spark], lab[..., 1][spark], lab[..., 2][spark] = yl, ya, yb
        dark = hidden & ~spark & (cv2.GaussianBlur(lab_out[..., 0], (0, 0), 2.0) < 70)
        lab[..., 1][dark], lab[..., 2][dark] = 128, 128  # the black ground beside a spark keeps no yellow
    return cv2.cvtColor(lab, cv2.COLOR_LAB2RGB)


def reference(slug: str, folder: str, orrery: str) -> str:
    """The app's original card picture, which the sharper one is lined up with and takes its colours from."""
    ref = os.path.join(folder, 'card.jpg')
    if os.path.exists(ref):
        return ref
    src = os.path.join(orrery, 'public/tarot/hd', f'{slug}.jpg')
    if not os.path.exists(src):
        raise SystemExit(f'{slug}: no card.jpg in {folder} and none in the app')
    if Image.open(src).size != (792, 1392):
        raise SystemExit(f'{slug}: the app already has a sharper picture, so it cannot be the reference; restore card.jpg from git')
    os.makedirs(folder, exist_ok=True)
    import shutil
    shutil.copyfile(src, ref)
    return ref


def sharpen(slug: str, content: str, scan_path: str | None, tmp: str, orrery: str) -> dict:
    folder = os.path.join(content, slug)
    app = np.array(Image.open(reference(slug, folder, orrery)).convert('RGB'))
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
    cut, F = RECUT.get(slug), M.copy()
    if cut:
        # the picture's sides are set on the scan, square to it; top and bottom stay where the app has them
        a = (cut['right'] - cut['left']) / (app.shape[1] - 2 * cut['edge'])
        F[0] = [a, 0, cut['left'] - cut['edge'] * a]
    A = F.copy(); A[:, :2] /= SCALE
    out = cv2.warpAffine(scan, A, (W, H), flags=cv2.INTER_LANCZOS4 | cv2.WARP_INVERSE_MAP, borderMode=cv2.BORDER_REPLICATE)
    # where a place in the new picture is in the app's own: T takes new app pixels to the app's
    T = cv2.invertAffineTransform(M) @ np.vstack([F, [0, 0, 1]])

    # check the fit: the scan, shrunk back, should line up with the app's card edge for edge
    back = cv2.resize(out, (app.shape[1], app.shape[0]), interpolation=cv2.INTER_AREA)
    ea, eb = (cv2.Canny(cv2.cvtColor(x, cv2.COLOR_RGB2GRAY), 60, 160) for x in (app, back))
    fit = float((cv2.dilate(ea, np.ones((3, 3))) & eb).sum() / max(1, eb.sum()))

    big_app = cv2.resize(app, (W, H), interpolation=cv2.INTER_CUBIC)
    frame = cv2.resize(frame_mask(app).astype(np.uint8), (W, H), interpolation=cv2.INTER_NEAREST).astype(bool)
    frame = cv2.dilate(frame.astype(np.uint8), np.ones((3, 3), np.uint8)).astype(bool)
    out = match_colours(out, recoloured(app, out, T, cut['edge']) if cut else big_app, ~frame)
    out[frame] = big_app[frame]  # the app's own dark rounded edge

    if slug in MEND:
        out = mend(slug, out, app)
    Image.fromarray(out).save(os.path.join(folder, 'card-hd.jpg'), quality=93, subsampling=0)
    meta.update({'size': f'{W} x {H}', 'scanPixelsPerAppPixel': [round(sx, 4), round(sy, 4)], 'shear': round(float(M[0, 1] / M[0, 0]), 5),
                 'features': {'matched': matches, 'agreeing': inliers}, 'edgeFit': round(fit, 3),
                 'note': 'Lined up with card.jpg so key.json markers keep their places. Light and shade from the scan (its print dots smoothed, ink lines kept), colour from card.jpg.'})
    if slug in MEND:
        meta['mended'] = MENDED
    if cut:
        # a marker at (x, y) of the app's card, as fractions, is at K . (x, y, 1) of this one
        K = cv2.invertAffineTransform(T)
        K = [[K[0, 0], K[0, 1] * app.shape[0] / app.shape[1], K[0, 2] / app.shape[1]], [K[1, 0] * app.shape[1] / app.shape[0], K[1, 1], K[1, 2] / app.shape[0]]]
        meta.update({'recut': {**cut, 'why': 'Cut wider than the app cuts it, so that the whole card shows.', 'markers': [[round(float(v), 5) for v in row] for row in K]},
                     'note': 'Cut a little wider than card.jpg (see recut): key.json markers were moved with the picture. Light and shade from the scan (its print dots smoothed, ink lines kept), colour from card.jpg.'})
    with open(os.path.join(folder, 'card-hd.json'), 'w') as f:
        json.dump(meta, f, indent=1, ensure_ascii=False)
        f.write('\n')
    print(f'{slug}: card-hd.jpg {W} x {H} from {meta.get("source")}; {inliers}/{matches} features agree, scale {sx:.3f} x {sy:.3f}, edge fit {fit:.2f}', flush=True)
    return meta


MENDED = "A worn place in the scan is drawn again from card.jpg (MEND in sharpen-card.py)."


def mend(slug: str, big: np.ndarray, app: np.ndarray) -> np.ndarray:
    """The sharper picture with its scan's worn places drawn again from the app's picture of the same card, whose softer
    edges are first made as crisp as the scan's and whose ink is given the scan's grain."""
    H, W = big.shape[:2]
    worn = np.zeros((H, W), np.uint8)
    for area in MEND[slug]:
        cv2.fillPoly(worn, [np.round(np.array(area) * [W, H]).astype(np.int32)], 255)
    near = cv2.dilate(worn, np.ones((61, 61), np.uint8)).astype(bool) & (worn == 0)
    light = cv2.cvtColor(big, cv2.COLOR_RGB2GRAY)
    ink, paper = (np.median(big[near & q], axis=0) for q in (light < 90, light > 170))
    soft = cv2.cvtColor(cv2.resize(app, (W, H), interpolation=cv2.INTER_LANCZOS4), cv2.COLOR_RGB2GRAY).astype(np.float32)
    lo, hi = np.median(soft[near & (light < 90)]), np.median(soft[near & (light > 170)])
    t = 1 / (1 + np.exp(-((soft - lo) / (hi - lo) - 0.5) / 0.085))[..., None]   # 0 ink, 1 paper
    rng = np.random.default_rng(1)
    grain = cv2.GaussianBlur(rng.normal(0, 1, (H, W)).astype(np.float32), (0, 0), 0.8)[..., None]
    grain *= np.where(t < 0.5, np.std(light[near & (light < 90)]), np.std(light[near & (light > 170)]) * 0.5) * 0.55 / grain.std()
    rim = 4 * t * (1 - t) * (t < 0.6) * 14                          # the scan's ink is a little darker along its edges
    drawn = ink * (1 - t) + paper * t + grain - rim
    a = cv2.GaussianBlur(worn.astype(np.float32) / 255, (0, 0), 1.6)[..., None]
    return np.clip(big * (1 - a) + drawn * a + 0.5, 0, 255).astype(np.uint8)


def main() -> None:
    root = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('slugs', nargs='+', help='card slugs such as major-04 or cups-12, or "all"')
    ap.add_argument('--scan', help='use this scan file instead of fetching one (one slug only)')
    ap.add_argument('--content', default=os.path.join(root, 'content/lumerian/tarot'))
    ap.add_argument('--orrery', default=os.path.join(os.path.dirname(root), 'orrery'), help='the app, read for card pictures')
    ap.add_argument('--cache', help='keep downloaded scans here')
    ap.add_argument('--force', action='store_true', help='remake card-hd.jpg even when it is there')
    ap.add_argument('--mend', action='store_true', help='only draw the worn places of MEND again, on the card-hd.jpg that is there; fetches nothing')
    a = ap.parse_args()
    slugs = DECK if a.slugs == ['all'] else a.slugs
    bad = [s for s in slugs if s not in DECK]
    if bad:
        sys.exit(f'not cards: {" ".join(bad)}')
    if a.scan and len(slugs) > 1:
        sys.exit('--scan goes with a single card')
    if a.mend:
        for slug in slugs:
            folder = os.path.join(a.content, slug)
            with open(os.path.join(folder, 'card-hd.json')) as f:
                meta = json.load(f)
            if slug not in MEND or 'mended' in meta:
                print(f'{slug}: nothing to mend')
                continue
            big, app = (np.array(Image.open(os.path.join(folder, n)).convert('RGB')) for n in ('card-hd.jpg', 'card.jpg'))
            Image.fromarray(mend(slug, big, app)).save(os.path.join(folder, 'card-hd.jpg'), quality=93, subsampling=0)
            with open(os.path.join(folder, 'card-hd.json'), 'w') as f:
                json.dump({**meta, 'mended': MENDED}, f, indent=1, ensure_ascii=False)
                f.write('\n')
            print(f'{slug}: mended')
        return
    with tempfile.TemporaryDirectory() as tmp:
        cache = a.cache or tmp
        os.makedirs(cache, exist_ok=True)
        for slug in slugs:
            if not a.force and os.path.exists(os.path.join(a.content, slug, 'card-hd.jpg')):
                print(f'{slug}: card-hd.jpg is there (--force to remake)')
                continue
            sharpen(slug, a.content, a.scan, cache, a.orrery)


if __name__ == '__main__':
    main()
