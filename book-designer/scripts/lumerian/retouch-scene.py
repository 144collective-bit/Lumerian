#!/usr/bin/env python3
"""
Takes three drawings out of the court cards' scenes, where they run into the title block of the book's page.

    python3 scripts/lumerian/retouch-scene.py all            # every captured Page, Queen and King
    python3 scripts/lumerian/retouch-scene.py cups-11 ...    # the cards named
    python3 scripts/lumerian/retouch-scene.py all --check    # say what would change, write nothing

The app paints each court card's scene for a screen, where nothing lies over it. In the book the title, the
keywords and the line of signs stand at the top of the page, and three of the scene's drawings cross them:

  a Page   the star beside the card throws a ray straight up, through the middle of the large title. The ray
           is taken out from the top of the page down to where the key's panel covers it. The star, its glow
           and its other three rays stay.
  a Queen  two of the seven stars over her throne stand in the line of keywords: the large one at the top of
           the arch, which reads as a mark in front of the first word, and the next one to its right, which
           lies under the words. Both are taken out, with their glow left as it is; the other five stay.
  a King   the crown outline over the throne lies across the start of the line of signs. It is taken out;
           the rays that stand over the throne stay.

All are found from the way the app draws them (orrery/src/deck/scenes.ts, cases 111, 113 and 114) and the place of
the card on the book's page, so the same cut is made in every suit. A scene that has already been retouched is
left alone: the script measures whether the drawing is still there.

Run it after `capture-card.mjs` paints a Page's, a Queen's or a King's scene again, and before `soften-scene.py`.
"""
import argparse
import math
from pathlib import Path
import numpy as np
import cv2
from PIL import Image, JpegImagePlugin

Image.MAX_IMAGE_PIXELS = None
root = Path(__file__).resolve().parents[2]
tarot = root / 'content/lumerian/tarot'

SPREAD_MM = 426                    # the scene lies across both pages and their bleed
BLEED = 3                          # so the page's corner is this far into it
CARD = dict(x=25, y=67.5, w=62, h=62 * 1392 / 792)   # the card on the left page, in page mm (tarotSpread.ts)
CSS_PX = 1 / 4                     # the app draws in CSS pixels, and capture-card.mjs lays 4 of them to the mm
KEY_TOP = CARD['y'] - 14           # the top of the key's panel on the page, which covers the ray below it

CX, TOP = BLEED + CARD['x'] + CARD['w'] / 2, BLEED + CARD['y']


def star(k: float):
    """A Page's star in scene pixels, and how far to each side its upward ray reaches at a row (the app's wedge)."""
    sx, sy = (CX + CARD['w'] * 0.95) * k, (TOP + CARD['h'] * 0.1) * k
    return sx, sy, lambda y: 0.012 * (sy - y)


def ray_rows(rgb: np.ndarray, k: float):
    """For each row the ray crosses above the key's panel: how much light it adds there (the app adds the ray to
    the scene, the same amount in red, green and blue, falling off evenly away from the star)."""
    sx, sy, half = star(k)
    lum = rgb.astype(np.float32)
    rows, added = [], []
    for y in range(0, int((BLEED + KEY_TOP - 1) * k)):          # below this the panel covers it, and it is left in
        h = half(y)
        core = lum[y, int(sx - h + 3):int(sx + h - 2)]
        left, right = lum[y, int(sx - h - 12):int(sx - h - 5)].mean(0), lum[y, int(sx + h + 6):int(sx + h + 13)].mean(0)
        if len(core) < 2 or np.abs(left - right).max() > 4:       # something else crosses here: no clean reading
            continue
        ok = core.max(0) < 240                                    # a channel at full strength has lost what was added
        if ok.any():
            rows.append(y); added.append(float((core.mean(0) - (left + right) / 2)[ok].mean()))
    return np.array(rows), np.array(added)


def take_ray(rgb: np.ndarray, k: float) -> tuple[np.ndarray, float]:
    """Takes a Page's upward ray out by subtracting the light it added, so whatever lies behind it is kept."""
    sx, sy, half = star(k)
    rows, added = ray_rows(rgb, k)
    lit = added > 8
    runs = [i for i in range(len(rows) - 40) if lit[i:i + 40].all()]   # a bubble or a wave is lit for a row or two
    if not runs:
        return rgb, float(np.median(added)) if len(added) else 0.0
    top = int(rows[runs[0]])                                     # the ray is cut square at its far end
    keep = (rows >= top + 3) & (added > 4)
    fit = np.polyfit(rows[keep], added[keep], 1)
    for _ in range(3):                                           # and again without the rows that sit far off the line
        off = np.abs(np.polyval(fit, rows) - added)
        keep = (rows >= top + 3) & (off < 3)
        fit = np.polyfit(rows[keep], added[keep], 1)
    out = rgb.astype(np.float32)
    end, fade = int((BLEED + KEY_TOP + 1) * k), int(3 * k)       # under the key's panel the cut fades out
    for y in range(top - 2, end + fade):
        h, a = half(y), float(np.polyval(fit, y)) * min(1.0, max(0.0, (end + fade - y) / fade))
        x0, x1 = int(np.floor(sx - h)) - 2, int(np.ceil(sx + h)) + 2
        row = out[y, x0 - 8:x1 + 9].copy()
        xs = np.arange(x0 - 8, x1 + 9)
        cover = np.clip(np.minimum(xs - (sx - h), (sx + h) - xs) + 0.5, 0, 1)[:, None]   # soft at the wedge's edges
        fixed = row - a * cover
        # where a channel had reached full strength the amount is lost: bridge it from the scene on either side
        left, right = row[:6].mean(0), row[-6:].mean(0)
        f = ((xs - xs[6]) / (xs[-7] - xs[6]))[:, None].clip(0, 1)
        bridge = left * (1 - f) + right * f
        full = ((row >= 246) | (bridge + a >= 250)) & (cover > 0)
        fixed = np.where(full, bridge, fixed)
        # the two edge pixels of the wedge are mixed in the capture: bridge them as well
        edge = np.abs(np.abs(xs - sx) - h) < 2.5
        for c in range(3):                                       # from their corrected neighbours
            fixed[edge, c] = np.interp(xs[edge], xs[~edge], fixed[~edge, c])
        if y < top + 3:                                          # the square end is soft too
            fixed = row + (fixed - row) * np.clip((y - (top - 2)) / 4, 0, 1)
            fixed = np.where(np.abs(fixed - bridge) > np.abs(row - bridge), row, fixed)
        out[y, x0 - 8:x1 + 9] = fixed
    return np.clip(out + 0.5, 0, 255).astype(np.uint8), float(np.median(added[rows >= top + 3]))


def crown(k: float, rgb: np.ndarray):
    """A King's crown in scene pixels: the mask of its zigzag and sides, the rows of its base line, the columns it
    spans, and the point the rays behind it fan out from. Returns None when the crown is not there.

    The app's drawing gives its shape and where it is. Its height is then read off the picture to the pixel: the
    base is a level white line about 12 rows deep. The throne's top edge lies 6 rows under it and is about 7 rows
    deep, so the two are told apart by their depth."""
    hw, px, cx = CARD['w'] * 0.34 * k, CSS_PX * k, CX * k
    stroke = 2.6 * px
    g = int(round((TOP - CARD['h'] * 0.22 + 14 * CSS_PX) * k))   # where the app's drawing puts the base line
    band = rgb[g - 30:g + 30, int(cx - hw * 0.9):int(cx + hw * 0.9)].min(2).mean(1)   # white is bright in every channel
    lit = np.r_[False, band > np.median(band) + 0.4 * (band.max() - np.median(band)), False]
    starts, ends = np.where(lit[1:] & ~lit[:-1])[0], np.where(~lit[1:] & lit[:-1])[0]
    runs = [(a, b - 1) for a, b in zip(starts, ends) if b - a >= 9]
    if not runs:
        return None
    first, last = g - 30 + runs[0][0], g - 30 + runs[0][1]
    base = (first + last) / 2
    cyy = base - 14 * px
    pts = [(cx - hw, base)] + [(cx - hw + hw * 2 * i / 8, cyy + (-14 if i % 2 else 6) * px - (10 * px if i == 4 else 0)) for i in range(9)] + [(cx + hw, base)]
    mask = np.zeros(rgb.shape[:2], np.uint8)
    cv2.polylines(mask, [np.round(np.array(pts)).astype(np.int32)], True, 255, int(round(stroke)) + 6, cv2.LINE_8)   # three pixels to each side
    cols = (int(cx - hw - stroke / 2) - 4, int(cx + hw + stroke / 2) + 5)
    return mask, (first - 3, last + 2), cols, (cx, cyy + 10 * px)


def take_crown(rgb: np.ndarray, k: float) -> np.ndarray:
    """Takes a King's crown out. The rays behind it all leave one point, so each pixel of the zigzag is filled from
    the scene nearer to and farther from that point on its own ray, and the rays run on unbroken. The level base
    line is then filled from the rows above and below it (the throne's top edge lies just under it, untouched)."""
    mask, (r0, r1), (c0, c1), (ox, oy) = crown(k, rgb)
    blocked = cv2.dilate(mask, np.ones((5, 5), np.uint8)) > 0
    soft = cv2.blur(rgb, (3, 3)).astype(np.float32)
    out = rgb.astype(np.float32)
    ys, xs = np.where(mask > 0)
    zig = ys < r0                                                # the base rows are done afterwards
    ys, xs = ys[zig], xs[zig]
    dx, dy = xs - ox, ys - oy
    r = np.hypot(dx, dy); ux, uy = dx / r, dy / r

    def walk(sign: int):
        val, dist, todo = np.zeros((len(xs), 3), np.float32), np.full(len(xs), np.inf), np.ones(len(xs), bool)
        for s in range(1, 500):
            if sign < 0:
                todo &= r - s > 2                                # not past the point the rays leave
            if not todo.any():
                break
            px, py = np.round(xs + sign * s * ux).astype(int), np.round(ys + sign * s * uy).astype(int)
            free = todo & ~blocked[py, px] & (py < r0 - 1)
            val[free], dist[free] = soft[py[free], px[free]], s
            todo &= ~free
        return val, dist

    (vin, din), (vout, dout) = walk(-1), walk(1)
    din, dout = np.minimum(din, 1e6), np.minimum(dout, 1e6)      # a side with no free scene carries no weight
    w = (dout / (din + dout))[:, None]
    out[ys, xs] = vin * w + vout * (1 - w)
    above, below = out[r0 - 3:r0, c0:c1].mean(0), out[r1 + 1:r1 + 3, c0:c1].mean(0)
    for y in range(r0, r1 + 1):
        f = (y - r0 + 1) / (r1 - r0 + 2)
        out[y, c0:c1] = above * (1 - f) + below * f
    return np.clip(out + 0.5, 0, 255).astype(np.uint8)


def crown_stars(k: float):
    """The two stars of a Queen's seven that stand in the line of keywords: where each is in scene pixels, and
    the largest it can be (the app makes each one swell and shrink, so its size is read from the picture)."""
    tw, ty = CARD['w'] * 1.5, TOP - CARD['h'] * 0.16
    for i in (3, 4):
        a = math.pi * (1.18 + 0.64 * i / 6)
        yield ((CX + math.cos(a) * tw * 0.62) * k, (ty + CARD['h'] * 0.2 + math.sin(a) * CARD['h'] * 0.34) * k,
               9 * (1.7 if i == 3 else 1) * CSS_PX * k)


def star_shape(rgb: np.ndarray, x: float, y: float, r: float):
    """The star at (x, y) as the picture has it: the place of a square cut around it, and the star's shape in that
    square. None when no star is there. A star is flat and nearly white with a hard edge, and the glow it
    stands in is soft, so the test is a step in brightness at the edge of the shape."""
    half = int(r * 1.25 + 8)
    x0, y0 = int(round(x)) - half, int(round(y)) - half
    low = rgb[y0:y0 + 2 * half + 1, x0:x0 + 2 * half + 1].min(axis=2).astype(np.float32)
    yy, xx = np.mgrid[-half:half + 1, -half:half + 1]
    d = np.hypot(xx, yy)
    around, core = float(np.median(low[(d > r * 1.1) & (d <= half)])), float(np.median(low[d <= max(3, r * 0.12)]))
    if core - around < 25:
        return None
    lit = ((low > around + 0.4 * (core - around)) & (d <= r * 1.1 + 3)).astype(np.uint8)
    _, parts = cv2.connectedComponents(lit)
    shape = (parts == parts[half, half]).astype(np.uint8)
    box = np.ones((3, 3), np.uint8)
    inside = shape & ~cv2.erode(shape, box, iterations=3)
    outside = cv2.dilate(shape, box, iterations=6) & ~cv2.dilate(shape, box, iterations=3)
    if not inside.any() or low[inside > 0].mean() - low[outside > 0].mean() < 30:
        return None
    return (x0, y0), shape


def take_stars(rgb: np.ndarray, k: float) -> tuple[np.ndarray, int]:
    """Fills each of the two stars from the glow around it. The same picture comes back when neither is there."""
    out, n = rgb, 0
    for x, y, r in crown_stars(k):
        found = star_shape(out, x, y, r)
        if found is None:
            continue
        (x0, y0), shape = found
        hole = cv2.dilate(shape, np.ones((3, 3), np.uint8), iterations=5)   # its soft edge too
        if out is rgb:
            out = rgb.copy()
        cut = out[y0:y0 + hole.shape[0], x0:x0 + hole.shape[1]]
        cut[:] = cv2.inpaint(np.ascontiguousarray(cut), hole, 9, cv2.INPAINT_TELEA)
        n += 1
    return out, n


def retouch(folder: Path, check: bool) -> bool:
    kind = None if folder.name.startswith('major') else {'11': 'page', '13': 'queen', '14': 'king'}.get(folder.name.rsplit('-', 1)[-1])
    src = folder / 'scene.jpg'
    if not kind or not src.exists():
        return False
    im = Image.open(src)
    qtables, sampling = im.quantization, JpegImagePlugin.get_sampling(im)
    rgb = np.asarray(im.convert('RGB'))
    k = rgb.shape[1] / SPREAD_MM
    if kind == 'page':
        new, by = take_ray(rgb, k)
        what, after = 'ray', None
        if new is not rgb:
            rows, added = ray_rows(new, k)
            after = f'{float(np.median(np.abs(added))) if len(added) else 0.0:.1f}'
        by = f'it adds {by:.0f} levels of light'
    elif kind == 'queen':
        new, n = take_stars(rgb, k)
        what, by = 'stars', f'{n} in the line of keywords'
        after = 'still there' if any(star_shape(new, *s) is not None for s in crown_stars(k)) else 'gone'
    else:
        what, there = 'crown', crown(k, rgb) is not None
        new = take_crown(rgb, k) if there else rgb
        by, after = 'it is there', 'gone' if crown(k, new) is None else 'still there'
    if new is rgb:
        print(f'{folder.name}: nothing to take out (no {what})', flush=True)
        return False
    print(f'{folder.name}: {what} taken out ({by}; now {after})', flush=True)
    if not check:
        Image.fromarray(new).save(src, qtables=qtables, subsampling=sampling, optimize=True)
    return True


if __name__ == '__main__':
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('slugs', nargs='+', help="card folders, or 'all'")
    ap.add_argument('--check', action='store_true', help='say what would change and write nothing')
    a = ap.parse_args()
    folders = sorted(p for p in tarot.iterdir() if p.is_dir()) if a.slugs == ['all'] else [tarot / s for s in a.slugs]
    n = sum(retouch(f, a.check) for f in folders)
    print(f'{n} scene(s) {"would be " if a.check else ""}retouched')
