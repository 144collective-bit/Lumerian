#!/usr/bin/env python3
"""
Takes out of the cards' scenes the drawings that run into the words of the book's pages: three in the court
cards' scenes, one ray of The Star's, the glints of an earth card's scene that lie under a line of words, two
embers, and (in a copy for the spreads chapter) a Knight's lance.

    python3 scripts/lumerian/retouch-scene.py all            # every captured Page, Queen and King, and The Star
    python3 scripts/lumerian/retouch-scene.py cups-11 ...    # the cards named
    python3 scripts/lumerian/retouch-scene.py all --check    # say what would change, write nothing
    python3 scripts/lumerian/retouch-scene.py all --glints out/lumerian-full/lumerian-tarot-interior.pdf
    python3 scripts/lumerian/retouch-scene.py --embers       # the embers named in EMBERS
    python3 scripts/lumerian/retouch-scene.py --layouts      # the spreads chapter's own copy of a scene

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

The Star is a fourth: of the eight rays of its great star, the one that points up and to the right runs through
the title, on the card's own page and on "One Card" in the spreads chapter, which stands on the same scene. It
is faded out a little past the star's point.

With --layouts the script makes shared/layout-cross-scene.jpg instead: the Knight of Pentacles' scene without
his lance, for the Celtic Cross, which is laid out on that scene (see `layout_scenes`).

With --glints the script does one other thing in place of those three. An earth card's scene (the Pentacles,
and the trumps whose element is earth) has small four-pointed glints scattered over it, wherever the app's
dust happened to be when the scene was captured (orrery/src/deck/atmosphere.ts), and
a few of them fall on words: a cross through a keyword or through the small label over a title. The words'
places are read from the exported book (the whole interior, every card in it), and each glint that touches a
line of words outside the panels is filled from the scene around it. The others stay. A panel needs none of
this, since the scene behind it is softened. Run it again when the words on a card's title lines change, or its
scene is captured again: export the book, run this, then `soften-scene.py`, then build the book again.

With --embers it takes out the embers listed in EMBERS. A fire card's scene has round embers scattered over it, as
an earth card's has glints, and two of them lay under words: in the opening sentences of the Page and the Knight of Wands. An ember is
where the capture caught it, so the list holds for the scenes as they are: look again if one is captured again.

With --majors it makes three repairs to the trumps' scenes: The Hierophant's glint behind the page number is filled;
The Hermit's lantern, which the page's edge cuts so that it reads as a stray white box, becomes the light it gives,
with its rays; and Death's rising sun, pure white either side of the card, is toned to a soft grey-white.
"""
import argparse
import html
import json
import math
import re
import subprocess
from pathlib import Path
import numpy as np
import cv2
from PIL import Image, ImageFilter, JpegImagePlugin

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


def line_in_rows(low: np.ndarray, x_at, rows: range, reach: int):
    """Where a bright line really crosses each of `rows`, near x_at(row): the line x = a * row + b that fits what
    the picture shows. None when no line is there (it has been taken out already)."""
    ys, xs = [], []
    for y in rows:
        c = int(round(x_at(y)))
        if c - reach < 0 or c + reach >= low.shape[1]:
            continue
        lift = low[y, c - reach:c + reach + 1] - np.median(low[y, c - reach:c + reach + 1])
        if lift.max() < 8:
            continue
        w = np.clip(lift - 0.5 * lift.max(), 0, None)
        ys.append(y); xs.append(c - reach + float((w * np.arange(2 * reach + 1)).sum() / w.sum()))
    if len(ys) < 0.5 * len(rows):
        return None
    ys, xs = np.array(ys), np.array(xs)
    keep = np.abs(xs - np.array([x_at(y) for y in ys])) < reach * 0.5
    for _ in range(4):                                           # something else bright crosses a row here and there
        fit = np.polyfit(ys[keep], xs[keep], 1)
        keep = np.abs(np.polyval(fit, ys) - xs) < 3
    return fit if keep.sum() >= 0.4 * len(rows) else None


def bridge_rows(rgb: np.ndarray, fit, half_at, strength_at, rows: range) -> np.ndarray:
    """Takes a slanting line out row by row: in each row its span is filled level across, from the scene just to
    its left to the scene just to its right. The scene's own fine lines run level, so they carry on through.
    `half_at(row)` is half the line's width along the row, `strength_at(row)` how much of it to take (0 to 1)."""
    soft = cv2.blur(rgb, (1, 3)).astype(np.float32)
    out = rgb.astype(np.float32)
    for y in rows:
        f = strength_at(y)
        if f <= 0:
            continue
        c, h = float(np.polyval(fit, y)), half_at(y) + 2         # its edge is soft
        x0, x1 = int(np.floor(c - h)) - 1, int(np.ceil(c + h)) + 1
        if x1 + 18 > rgb.shape[1] or x1 < 0:
            continue
        # the middle value of a stretch to each side: a fine line that crosses just there is not carried in
        right = np.median(soft[y, x1 + 2:x1 + 18], axis=0)
        left = np.median(soft[y, x0 - 17:x0 - 1], axis=0) if x0 >= 18 else right   # at the page's edge
        x0 = max(x0, 0)
        xs = np.arange(x0, x1 + 1)
        t = ((xs - x0) / max(1, x1 - x0))[:, None]
        cover = np.clip(h - np.abs(xs - c) + 1, 0, 1)[:, None]
        out[y, x0:x1 + 1] += (left * (1 - t) + right * t - out[y, x0:x1 + 1]) * f * cover
    return np.clip(out + 0.5, 0, 255).astype(np.uint8)


STAR_FADE = (33, 41)               # mm from the middle of The Star's great star: its ray fades out between these


def take_star_ray(rgb: np.ndarray, k: float):
    """The Star: the great star's ray that points up and to the right. It leaves the star's point just under the
    title block and runs through the title to the top of the page, on the card's own page and on the page of
    the spreads chapter that stands on this scene. It is faded out a little way past the point; the other
    seven rays stay. Returns None when it is not there."""
    sx, sy = CX * k, (TOP - CARD['h'] * 0.02) * k                # the star's middle (scenes.ts, case 17)
    low = rgb.min(axis=2).astype(np.float32)
    rows = range(int(4 * k), int(sy - (STAR_FADE[1] + 3) * k * 0.7071))
    fit = line_in_rows(low, lambda y: sx + (sy - y), rows, int(6 * k))
    if fit is None:
        return None
    lean = 1 + fit[0] ** 2                                       # the ray's wedge is 0.012 of its length to each side
    far = lambda y: (sy - y) * lean ** 0.5 / k                   # mm from the star's middle, along the ray
    return bridge_rows(rgb, fit, lambda y: 0.012 * (sy - y) * lean,
                       lambda y: min(1.0, max(0.0, (far(y) - STAR_FADE[0]) / (STAR_FADE[1] - STAR_FADE[0]))),
                       range(0, int(sy - STAR_FADE[0] * k * 0.7071)))


def lance(k: float):
    """A Knight's lance of light in scene pixels (scenes.ts, case 112): its tip, how far back along it the row
    is from the tip's (in columns per row), and the star at its tip at its largest."""
    cy = TOP + CARD['h'] / 2
    tail, tip = (CX - CARD['w'] * 1.7, cy + CARD['h'] * 0.2), (CX + CARD['w'] * 1.9, cy - CARD['h'] * 0.42)
    return (tip[0] * k, tip[1] * k), (tail[0] - tip[0]) / (tail[1] - tip[1]), 14 * CSS_PX * k


def take_lance(rgb: np.ndarray, k: float):
    """A Knight's scene without his lance: the bright line from the left edge of the page up to its tip, and the
    small star at the tip. The glow the tip stands in stays. Returns None when the lance is not there."""
    (tx, ty), slope, r = lance(k)
    low = rgb.min(axis=2).astype(np.float32)
    first = int(ty + r * 1.1 / (1 + slope ** 2) ** 0.5) - 2      # nearer the tip than this, the star's own arm lies over it
    rows = range(first, int(ty - (tx - 12) / slope))
    fit = line_in_rows(low, lambda y: tx + (y - ty) * slope, rows, int(3 * k))
    if fit is None:
        return None
    half = 1.2 * CSS_PX * k * (1 + fit[0] ** 2) ** 0.5           # 2.4 CSS pixels wide, and it slants across the row
    out = bridge_rows(rgb, fit, lambda y: half, lambda y: 1.0, range(first, min(rgb.shape[0], int(ty - (tx + 3 * half) / fit[0]))))
    found = star_shape(out, tx, ty, r)
    if found is not None:
        (x0, y0), shape = found
        hole = cv2.dilate(shape, np.ones((3, 3), np.uint8), iterations=5)
        cut = out[y0:y0 + hole.shape[0], x0:x0 + hole.shape[1]]
        cut[:] = cv2.inpaint(np.ascontiguousarray(cut), hole, 9, cv2.INPAINT_TELEA)
    return out


SOFT_SIGMA_MM, SOFT_PX_PER_MM = 2.6, 4                           # as soften-scene.py makes a card's scene-soft.jpg


def layout_scenes(check: bool) -> int:
    """The spreads chapter stands on cards' scenes. The Celtic Cross is laid out on the Knight of Pentacles' scene,
    where his lance would run behind one card and up to another, like a pointer between them. So that layout has a
    copy of the scene without the lance: shared/layout-cross-scene.jpg, and its softened copy for the panels."""
    src, dst = tarot / 'pentacles-12/scene.jpg', root / 'content/lumerian/shared/layout-cross-scene.jpg'
    im = Image.open(src)
    qtables, sampling = im.quantization, JpegImagePlugin.get_sampling(im)
    rgb = np.asarray(im.convert('RGB'))
    new = take_lance(rgb, rgb.shape[1] / SPREAD_MM)
    if new is None:
        raise SystemExit(f'{src}: no lance found')
    print(f'{dst.name}: the Knight of Pentacles\' scene with his lance taken out', flush=True)
    if not check:
        Image.fromarray(new).save(dst, qtables=qtables, subsampling=sampling, optimize=True)
        w = SPREAD_MM * SOFT_PX_PER_MM
        small = Image.fromarray(new).resize((w, round(w * new.shape[0] / new.shape[1])), Image.LANCZOS)
        small.filter(ImageFilter.GaussianBlur(SOFT_SIGMA_MM * SOFT_PX_PER_MM)).save(dst.with_name('layout-cross-scene-soft.jpg'), quality=90, subsampling=0, optimize=True)
    return 1


SUITS = ['major', 'wands', 'cups', 'swords', 'pentacles']      # the order of the cards in the book (build-tarot.mjs)
PAGE_MM = 210
MM_PER_PT = 25.4 / 72


def word_lines(pdf: Path) -> list[list[tuple[float, float, float, float]]]:
    """For each card in the book, in the book's order: the lines of words that stand on its scene itself, outside
    any panel, as boxes in scene mm. On the card's page those are the numeral, the title and the keywords; on its
    reading page, the label, the title and the opening sentence, all above the first panel."""
    out = subprocess.run(['pdftotext', '-bbox', str(pdf), '-'], capture_output=True, text=True, check=True).stdout
    pages = []
    for page in out.split('<page ')[1:]:
        found = re.findall(r'<word xMin="([\d.]+)" yMin="([\d.]+)" xMax="([\d.]+)" yMax="([\d.]+)">(.*?)</word>', page)
        lines: dict[int, list] = {}
        for *box, word in found:
            x0, y0, x1, y1 = (float(v) * MM_PER_PT for v in box)
            line = lines.setdefault(round(y0 / 0.6), [x0, y0, x1, y1, ''])
            line[:4] = min(line[0], x0), min(line[1], y0), max(line[2], x1), max(line[3], y1)
            line[4] += html.unescape(word).lower() + ' '
        pages.append(sorted(lines.values(), key=lambda q: q[1]))
    cards = []
    for i, lines in enumerate(pages[:-1]):
        said = ' '.join(q[4] for q in lines)
        first = next((q[1] for q in pages[i + 1] if q[4].startswith('the meaning')), None)   # the first panel's heading
        if 'reading the picture' not in said or first is None:   # the introduction names the picture's guide too
            continue
        left = [q for q in lines if q[3] < 42]                   # the line of signs under them has glass behind it
        right = [q for q in pages[i + 1] if q[3] < first - 3]
        # a PDF page has the bleed on every side, and the scene starts at the left page's bleed
        cards.append([tuple(q[:4]) for q in left] + [(q[0] + PAGE_MM, q[1], q[2] + PAGE_MM, q[3]) for q in right])
    return cards


def find_glints(rgb: np.ndarray, k: float, rows: int) -> list[tuple[int, int, list[int]]]:
    """The glints in the top `rows` of a scene: where each is, and how far its four arms reach (right, left, down,
    up) in scene pixels. The app draws a glint as a level and an upright line one CSS pixel wide, 3 to 10 CSS
    pixels to each side of a white dot, so that is the test: four thin arms of about one length that end, with
    nothing between them. A ray crossing a pillar's edge is two thin lines too, and they run on; a round star
    is as bright between its arms as along them."""
    px = CSS_PX * k
    low = rgb[:rows].max(axis=2).astype(np.float32)
    d = int(round(2 * px))

    def thin(axis: int) -> np.ndarray:                           # how much brighter than the scene to both sides
        return low - np.maximum(np.roll(low, d, axis), np.roll(low, -d, axis))

    level, upright = thin(0), thin(1)
    n, reach = int(round(3 * px)), int(round(16 * px))
    arms = [(level, 1, 0), (level, -1, 0), (upright, 0, 1), (upright, 0, -1)]

    def near(img: np.ndarray, dx: int, dy: int) -> np.ndarray:   # the mean along the first stretch of an arm
        kern = np.zeros((2 * (n + 4) + 1, 2 * (n + 4) + 1), np.float32)
        for i in range(4, n + 4):
            kern[n + 4 + dy * i, n + 4 + dx * i] = 1 / n
        return cv2.filter2D(img, -1, kern)

    score = np.minimum.reduce([near(*a) for a in arms])
    ys, xs = np.where((score == cv2.dilate(score, np.ones((25, 25), np.uint8))) & (score > 6))
    found = []
    for x, y in zip(xs.tolist(), ys.tolist()):
        if not (reach + 2 <= x < low.shape[1] - reach - 2 and reach + 2 <= y < rows - reach - 2):
            continue
        lengths = []
        for img, dx, dy in arms:
            along = [float(img[y + dy * i - abs(dx):y + dy * i + abs(dx) + 1, x + dx * i - abs(dy):x + dx * i + abs(dy) + 1].max()) for i in range(reach)]
            floor = 0.3 * float(np.mean(along[4:4 + n]))
            lengths.append(next((i for i in range(4, reach - 2) if max(along[i:i + 3]) < floor), reach))
        if not (min(lengths) >= 2 * px and max(lengths) <= 12 * px and max(lengths) - min(lengths) <= 2 * px):
            continue
        t = int(round(0.6 * min(lengths)))                       # that far out: on each arm, and between the arms
        s = int(round(t * 0.7071))
        on = np.mean([low[y - 1:y + 2, x + t].max(), low[y - 1:y + 2, x - t].max(), low[y + t, x - 1:x + 2].max(), low[y - t, x - 1:x + 2].max()])
        between = np.mean([low[y + s, x + s], low[y + s, x - s], low[y - s, x + s], low[y - s, x - s]])
        if on - between >= 0.5 * score[y, x]:
            found.append((x, y, lengths))
    return found


def take_glints(rgb: np.ndarray, k: float, lines: list[tuple[float, float, float, float]]) -> tuple[np.ndarray, list[tuple[float, float]]]:
    """Fills each glint that touches a line of words from the scene around it. Returns the picture (the same one
    when none does) and where the glints were, in scene mm."""
    px = CSS_PX * k
    out, taken = rgb, []
    for x, y, (right, left, down, up) in find_glints(rgb, k, int((max(q[3] for q in lines) + 4) * k)):
        box = ((x - left) / k, (y - up) / k, (x + right) / k, (y + down) / k)
        if not any(box[0] < q[2] and q[0] < box[2] and box[1] < q[3] and q[1] < box[3] for q in lines):
            continue
        m = int(max(right, left, down, up) + 6 * px)
        hole = np.zeros((2 * m + 1, 2 * m + 1), np.uint8)
        w = int(round(px / 2)) + 3                               # the line, and its soft edge
        hole[m - w:m + w + 1, m - left - 4:m + right + 5] = 1
        hole[m - up - 4:m + down + 5, m - w:m + w + 1] = 1
        cv2.circle(hole, (m, m), int(round(1.1 * px)) + 4, 1, -1)
        if out is rgb:
            out = rgb.copy()
        cut = out[y - m:y + m + 1, x - m:x + m + 1]
        cut[:] = cv2.inpaint(np.ascontiguousarray(cut), hole, 6, cv2.INPAINT_TELEA)
        taken.append((x / k, y / k))
    return out, taken


def glints(folder: Path, lines: list[tuple[float, float, float, float]], check: bool) -> bool:
    src = folder / 'scene.jpg'
    signs = json.loads((folder / 'info.json').read_text(encoding='utf8'))['sigs']
    if not any(q.get('key') == 'Element' and q['name'] == 'Earth' for q in signs):   # only earth's dust has glints
        return False
    im = Image.open(src)
    qtables, sampling = im.quantization, JpegImagePlugin.get_sampling(im)
    rgb = np.asarray(im.convert('RGB'))
    new, taken = take_glints(rgb, rgb.shape[1] / SPREAD_MM, lines)
    if new is rgb:
        return False
    where = ', '.join(f'{"left" if x < BLEED + PAGE_MM else "right"} page {x - BLEED - (0 if x < BLEED + PAGE_MM else PAGE_MM):.0f}, {y - BLEED:.0f} mm' for x, y in taken)
    print(f'{folder.name}: {len(taken)} glint(s) under words taken out ({where})', flush=True)
    if not check:
        Image.fromarray(new).save(src, qtables=qtables, subsampling=sampling, optimize=True)
    return True


EMBERS = {'wands-11': [(367.25, 34.65)], 'wands-12': [(381.25, 33.15)]}   # the middle of each, in scene mm
EMBER_R = 3.0                              # mm: a little wider than an ember's halo


def take_embers(rgb: np.ndarray, k: float, at: list[tuple[float, float]]) -> tuple[np.ndarray, int]:
    """Fills each of the embers from the scene around it. The same picture comes back when none is there."""
    out, n = rgb, 0
    for x, y in at:
        cx, cy, r = round(x * k), round(y * k), round(EMBER_R * k)
        m = r + 12
        cut = out[cy - m:cy + m + 1, cx - m:cx + m + 1].astype(np.float32)
        yy, xx = np.mgrid[-m:m + 1, -m:m + 1]
        d = np.hypot(xx, yy)
        if np.median(cut[d < 4].max(axis=1)) - np.median(cut[d > r + 2].max(axis=1)) < 25:
            continue
        # the scene is smooth under an ember: a plane through the ring around it, for each colour
        ring = (d > r + 1) & (d <= m)
        plane = np.stack([xx, yy, np.ones_like(xx)], -1).astype(np.float32)
        fit, *_ = np.linalg.lstsq(plane[ring], cut[ring], rcond=None)
        cover = np.clip((r + 2 - d) / 4, 0, 1)[..., None]
        if out is rgb:
            out = rgb.copy()
        out[cy - m:cy + m + 1, cx - m:cx + m + 1] = np.clip(cut + (plane @ fit - cut) * cover + 0.5, 0, 255).astype(np.uint8)
        n += 1
    return out, n


def embers(check: bool) -> int:
    done = 0
    for name, at in EMBERS.items():
        src = tarot / name / 'scene.jpg'
        im = Image.open(src)
        qtables, sampling = im.quantization, JpegImagePlugin.get_sampling(im)
        rgb = np.asarray(im.convert('RGB'))
        new, n = take_embers(rgb, rgb.shape[1] / SPREAD_MM, at)
        print(f'{name}: {n} ember(s) under words taken out' if n else f'{name}: nothing to take out (no ember)', flush=True)
        if n and not check:
            Image.fromarray(new).save(src, qtables=qtables, subsampling=sampling, optimize=True)
        done += n > 0
    return done


def mm_grid(k: float, x0: int, y0: int, x1: int, y1: int):
    yy, xx = np.mgrid[y0:y1, x0:x1]
    return xx / k - BLEED, yy / k - BLEED


def page_box(k: float, *mm: float) -> list[int]:
    return [int((v + BLEED) * k) for v in mm]


def take_spark(rgb: np.ndarray, k: float) -> np.ndarray:
    """The Hierophant: the glint at 18.1, 288.9 mm, behind the page number."""
    x0, y0, x1, y1 = page_box(k, 15, 285, 21.5, 293)
    cut = rgb[y0:y1, x0:x1]
    x, y = mm_grid(k, x0, y0, x1, y1)
    lit = (cut.astype(int) - cv2.medianBlur(cut, 61)).max(-1) > 10
    dx, dy = np.abs(x - 18.1), np.abs(y - 288.9)
    lit &= ((dx < 2.6) & (dy < 1)) | ((dy < 2.6) & (dx < 1))
    if lit.sum() < 100:
        return rgb
    out = rgb.copy()
    out[y0:y1, x0:x1] = cv2.inpaint(cut, cv2.dilate(lit.astype('uint8'), np.ones((9, 9))), 9, cv2.INPAINT_TELEA)
    return out


def take_lantern(rgb: np.ndarray, k: float) -> np.ndarray:
    """The Hermit: a soft light in place of the lantern's box and its post, whose middle is 1 mm off the page's edge."""
    h, w = rgb.shape[0] // 2, 400
    cut = rgb[:h, :w].astype(float)
    x, y = mm_grid(k, 0, 0, w, h)
    d = np.hypot(x + 1, y - 100.3)
    if ((cut.min(-1) > 250) & (d < 8)).sum() < 100:   # the box is drawn in pure white
        return rgb
    cover = np.clip((16 - d) / 10, 0, 1)
    cover = cover * cover * (3 - 2 * cover)
    cover[y < 82] = 0
    post = ((np.abs(x + 1) < 1.2) & (y > 86) & (y < 96)).astype(float)
    cover = np.maximum(cover, cv2.GaussianBlur(post, (0, 0), 6))[..., None]
    t = np.clip(d / 16, 0, 1)[..., None]
    light = np.array([255, 246, 205.]) * (1 - t) + np.array([238, 216, 146.]) * t
    out = rgb.copy()
    out[:h, :w] = (cut * (1 - cover) + light * cover).clip(0, 255).round()
    return out


def soften_sun(rgb: np.ndarray, k: float) -> np.ndarray:
    """Death: the half sun on the horizon at 165.6 mm, 38.6 mm from its middle to its rim."""
    x0, y0, x1, y1 = page_box(k, 5, 120, 100, 168)
    cut = rgb[y0:y1, x0:x1].astype(float)
    x, y = mm_grid(k, x0, y0, x1, y1)
    r = np.hypot(x - 56, y - 165.6)
    if np.median(cut[(r < 37) & (r > 33) & (y < 165)].min(-1)) < 245:
        return rgb
    disk = (np.clip((38.6 - r) / .25, 0, 1) * (y < 165.55))[..., None]
    e = np.clip((38.4 - r) / 16, 0, 1)
    e = (e * e * (3 - 2 * e))[..., None]
    tone = np.array([150, 146, 134.]) * (1 - e) + np.array([226, 220, 200.]) * e
    out = rgb.copy()
    out[y0:y1, x0:x1] = (cut * (1 - disk) + tone * disk).clip(0, 255).round()
    return out


MAJORS = {'major-05': ('the glint behind the page number', take_spark), 'major-09': ("the lantern's box", take_lantern), 'major-13': ('the white sun', soften_sun)}


def majors(check: bool) -> int:
    done = 0
    for name, (what, fix) in MAJORS.items():
        src = tarot / name / 'scene.jpg'
        im = Image.open(src)
        qtables, sampling = im.quantization, JpegImagePlugin.get_sampling(im)
        rgb = np.asarray(im.convert('RGB'))
        new = fix(rgb, rgb.shape[1] / SPREAD_MM)
        print(f'{name}: {what} {"repaired" if new is not rgb else "is not there, nothing to do"}', flush=True)
        if new is not rgb and not check:
            Image.fromarray(new).save(src, qtables=qtables, subsampling=sampling, optimize=True)
        done += new is not rgb
    return done


def retouch(folder: Path, check: bool) -> bool:
    kind = ('star' if folder.name == 'major-17' else None) if folder.name.startswith('major') else {'11': 'page', '13': 'queen', '14': 'king'}.get(folder.name.rsplit('-', 1)[-1])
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
    elif kind == 'star':
        new = take_star_ray(rgb, k)
        what, by = 'ray through the title', 'it is there'
        new, after = (rgb, None) if new is None else (new, 'gone' if take_star_ray(new, k) is None else 'still there')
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
    ap.add_argument('slugs', nargs='*', help="card folders, or 'all'")
    ap.add_argument('--check', action='store_true', help='say what would change and write nothing')
    ap.add_argument('--glints', metavar='PDF', type=Path, help="take out the glints under words, whose places are read from this export of the whole book's interior")
    ap.add_argument('--embers', action='store_true', help='take out the embers listed in EMBERS, and nothing else')
    ap.add_argument('--majors', action='store_true', help='make the three repairs listed in MAJORS, and nothing else')
    ap.add_argument('--layouts', action='store_true', help="make the spreads chapter's own copies of the scenes it changes, and nothing else")
    a = ap.parse_args()
    if a.embers:
        print(f'{embers(a.check)} scene(s) {"would be " if a.check else ""}retouched')
        raise SystemExit(0)
    if a.majors:
        print(f'{majors(a.check)} scene(s) {"would be " if a.check else ""}retouched')
        raise SystemExit(0)
    if a.layouts:
        raise SystemExit(0 if layout_scenes(a.check) else 1)
    folders = sorted(p for p in tarot.iterdir() if p.is_dir()) if a.slugs == ['all'] else [tarot / s for s in a.slugs]
    if a.glints:
        book = sorted((p for p in tarot.iterdir() if (p / 'scene.jpg').exists()), key=lambda p: (SUITS.index(p.name.rsplit('-', 1)[0]), p.name))
        lines = word_lines(a.glints)
        if len(lines) != len(book):
            raise SystemExit(f'{a.glints} has {len(lines)} card spreads and there are {len(book)} captured cards: export the whole book')
        n = sum(glints(f, lines[book.index(f)], a.check) for f in folders if f in book)
    else:
        n = sum(retouch(f, a.check) for f in folders)
    print(f'{n} scene(s) {"would be " if a.check else ""}retouched')
