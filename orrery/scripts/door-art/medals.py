"""Casts the medals of the Path's twelve units: each unit's figure (public/doors, traced from the 1909 cards) raised in
gold on a disc of deep enamel inside a turned gold rim. Writes public/medals/NAME.webp.

  python3 scripts/door-art/medals.py [NAME ...]       needs numpy, scipy, opencv-python-headless and pillow
"""
import sys
import numpy as np, cv2
from pathlib import Path
from PIL import Image
from scipy import ndimage as nd
PUB = Path(__file__).resolve().parents[2] / 'public'
N, OUT = 1200, 320          # drawn large, and saved at four times the size it is seen
# name: enamel colour, the figure's height as a share of the disc, and how far it is moved (x, y)
MEDAL = {
  'star': ((70, 62, 226), .70, 0, 0), 'fool': ((226, 140, 16), .74, 0, 0), 'strength': ((214, 30, 84), .74, 0, .01), 'moon': ((78, 116, 196), .78, 0, .03),
  'wheel': ((8, 150, 150), .76, 0, -.02), 'wands': ((224, 48, 18), .76, 0, 0), 'cups': ((8, 102, 226), .80, 0, 0), 'swords': ((132, 84, 236), .80, 0, 0),
  'pentacles': ((12, 148, 72), .90, -.055, 0), 'queen': ((168, 30, 160), .74, 0, 0), 'hanged': ((178, 88, 36), .76, 0, 0), 'world': ((112, 148, 22), .74, 0, 0) }
G = lambda a, s: cv2.GaussianBlur(a.astype(np.float32), (0, 0), s)
step = lambda x, a, b: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
yy, xx = np.mgrid[0:N, 0:N].astype(np.float32); X, Y = (xx - N / 2 + .5) / (N / 2), (yy - N / 2 + .5) / (N / 2); R, A = np.hypot(X, Y), np.arctan2(Y, X)

def rgba(f): return np.asarray(Image.open(PUB / 'doors' / f'{f}.webp').convert('RGBA')).astype(np.float32) / 255
def normals(h, k): gx, gy = cv2.Sobel(h, cv2.CV_32F, 1, 0, ksize=3) / 8, cv2.Sobel(h, cv2.CV_32F, 0, 1, ksize=3) / 8; n = np.dstack([-gx * k, -gy * k, np.ones_like(h)]); return n / np.linalg.norm(n, axis=2, keepdims=True)
def gold(n):
    """Polished gold: what each slope would mirror of a dark room with a wide lamp above left, a strip right and a warm floor."""
    x, y, z = n[..., 0], n[..., 1], n[..., 2]
    lamp = np.clip(x * -.52 + y * -.66 + z * .54, 0, 1); sky = np.clip(.5 - y * .9, 0, 1); strip = np.exp(-((x - .5) / .13) ** 2) * step(-y, -.55, .3); floor = np.exp(-((y - .62) / .22) ** 2)
    v = .06 + .78 * lamp ** 1.55 + .17 * sky + .34 * strip + .16 * floor; hot = lamp ** 22 * 1.0 + strip * .25
    ramp = np.array([[10, 5, 2], [74, 40, 10], [168, 110, 34], [228, 176, 82], [255, 228, 156], [255, 249, 226]], np.float32) / 255
    u = np.clip(v, 0, .999) * 5; i = u.astype(int); f = (u - i)[..., None]; return np.clip(ramp[i] * (1 - f) + ramp[np.minimum(i + 1, 5)] * f + hot[..., None] * np.array([1, .95, .8]), 0, 1)

# the clouds of the Cups and the Swords run off the edge of their cards: each gives way to the whole cloud of the Wands,
# with what is cleared, and where the new one goes (turned over for the Swords)
PUFF = [(195, 182), (310, 182), (360, 330), (360, 527), (165, 527), (165, 470), (200, 444), (234, 443), (234, 383), (222, 360), (222, 290), (195, 280)]
CLOUD = {'cups': ([(288, 165), (396, 165), (396, 528), (256, 528), (256, 392), (300, 389), (318, 370), (326, 340), (318, 306), (296, 300)], False, 64, -62),
         'swords': ([(0, 205), (128, 205), (140, 300), (144, 396), (160, 403), (130, 420), (100, 425), (95, 470), (115, 486), (155, 492), (155, 528), (0, 528)], True, -52, 37)}
def layers(f):
    """A figure's outline, its light and its ink, on a wider sheet."""
    s, l = rgba(f'{f}-s'), rgba(f'{f}-l'); return [np.pad(q, PAD) for q in (s[..., 3], s[..., :3].mean(2), l[..., 3])]
PAD = 60; within = lambda shape, p: (lambda m: cv2.fillPoly(m, [np.int32(p) + PAD], 1).astype(bool))(np.zeros(shape, np.uint8))
def clouded(name, a, lum, ink):
    clear, turn, dx, dy = CLOUD[name]; gone = within(a.shape, clear); c = layers('wands'); take = within(a.shape, PUFF); c = [q * take for q in c]
    if turn: c = [q[:, ::-1] for q in c]
    c = [nd.shift(q, (dy, dx), order=1) for q in c]; on = c[0]
    return [np.where(gone, 0, q) * (1 - on) + o * (on if n < 2 else 1) for n, (q, o) in enumerate(zip((a, lum, ink), c))]

def figure(name, share, dx, dy):
    """The figure's outline and its engraved lines, laid on the disc."""
    a, lum, ink = layers(name)
    if (PUB / 'doors' / f'{name}-loose-s.webp').exists(): q = np.pad(rgba(f'{name}-loose-s'), ((PAD, PAD), (PAD, PAD), (0, 0))); a = np.maximum(a, q[..., 3]); lum = np.where(q[..., 3] > .5, q[..., :3].mean(2), lum)
    if name in CLOUD: a, lum, ink = clouded(name, a, lum, ink)
    ys, xs = np.where(a > .4); y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    # as large as fits: inside the share of the disc, measured to its corners for a broad figure
    k = share * N / max(y1 - y0, np.hypot(y1 - y0, x1 - x0) * .90); cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    M = np.float32([[k, 0, N / 2 - cx * k + dx * N], [0, k, N / 2 - cy * k + dy * N]]); w = lambda m: cv2.warpAffine(m, M, (N, N), flags=cv2.INTER_CUBIC)
    return step(G(w(a), 1.6), .34, .62), np.clip(w(ink), 0, 1), w(lum * a), k

def medal(name):
    col, share, dx, dy = MEDAL[name]; col = np.array(col, np.float32) / 255; m, ink, lum, k = figure(name, share, dx, dy)
    # relief: the body swells from its edge, each drawn line is cut into it, and the painted light and shade are kept faintly
    d = nd.distance_transform_edt(m > .5).astype(np.float32); w = 26.; body = np.sqrt(np.clip(1 - (1 - np.clip(d / w, 0, 1)) ** 2, 0, 1)) * 24 + np.clip(d - w, 0, 90) * .10
    inner = step(d, 3, 11); cut = G(ink, 1.5) * inner; h = (body + (G(lum, 5) - .5) * 13 * inner - cut * 11) * m; h = G(h, 1.5)
    n = normals(h, 1.75); au = gold(n); au *= (1 - .58 * step(cut, .25, .95))[..., None]; occ = np.clip((G(h, 16) - h) / 20, 0, 1) * m; au *= (1 - .55 * occ)[..., None]
    # the enamel: a shallow bowl, bright at the lower right where the light comes through, over engraved rays
    ray = .5 + .5 * np.cos(A * 72); ring = .5 + .5 * np.cos(R * 150); glass = .065 + .36 * np.exp(-(((X - .20) / .62) ** 2 + ((Y - .36) / .50) ** 2)) + .065 * ray * step(R, .12, .8) + .035 * ring
    en = col[None, None] * glass[..., None] * 1.12 + np.array([1, 1, 1]) * (.13 * np.exp(-(((X + .34) / .36) ** 2 + ((Y + .52) / .17) ** 2)))[..., None] * (.35 + .65 * col)
    en *= (1 - .62 * step(R, .52, .86))[..., None]; sh = np.maximum(nd.shift(G(m, 13), (20, 11), order=1), G(m, 7) * .8); en *= (1 - .78 * np.clip(sh, 0, 1))[..., None]
    img = en * (1 - m[..., None]) + au * m[..., None]
    # the rim: a rounded outer band, a milled groove and a fine inner bead
    r0, r1 = .845, .992; t = (R - r0) / (r1 - r0); hr = np.zeros_like(R); band = np.clip((t - .30) / .70, 0, 1); hr += np.sqrt(np.clip(1 - (2 * band - 1) ** 2, 0, 1)) * 26 * (t > .30)
    bead = np.clip((t) / .28, 0, 1); cell = np.abs(((A / (2 * np.pi) * 132) % 1) - .5) * 2; hr += np.sqrt(np.clip(1 - (2 * bead - 1) ** 2 - cell ** 2 * .9, 0, 1)) * 15 * ((t > 0) & (t < .28))
    rim = gold(normals(G(hr, 1.2), 1.25)); rim *= (1 - .7 * np.exp(-((t - .29) / .045) ** 2))[..., None]; q = step(t, -.02, .03)
    img *= (1 - .5 * np.exp(-((R - r0) / .035) ** 2) * (R < r0))[..., None]; img = img * (1 - q[..., None]) + rim * q[..., None]
    al = 1 - step(R, .988, .997); o = np.dstack([np.clip(img, 0, 1), al]); o = (o * 255 + .5).astype(np.uint8)
    im = Image.fromarray(o).resize((OUT, OUT), Image.LANCZOS); (PUB / 'medals').mkdir(exist_ok=True); im.save(PUB / 'medals' / f'{name}.webp', quality=86, method=6)
if __name__ == '__main__':
    for n in sys.argv[1:] or MEDAL: medal(n)
