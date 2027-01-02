#!/usr/bin/env python3
"""
Takes out of the cards' scenes the drawings that run into the words of the book's pages: three in the court
cards' scenes, three rays of The Star's, the glints of an earth card's scene that lie under a line of words, two
embers, and (in a copy for the spreads chapter) a Knight's lance.

    python3 scripts/lumerian/retouch-scene.py all            # every captured Page, Queen and King, and The Star
    python3 scripts/lumerian/retouch-scene.py cups-11 ...    # the cards named
    python3 scripts/lumerian/retouch-scene.py all --check    # say what would change, write nothing
    python3 scripts/lumerian/retouch-scene.py all --glints out/lumerian-full/lumerian-tarot-interior.pdf
    python3 scripts/lumerian/retouch-scene.py --embers       # the embers named in EMBERS
    python3 scripts/lumerian/retouch-scene.py --layouts      # the spreads chapter's own copy of a scene
    python3 scripts/lumerian/retouch-scene.py --end          # the last page's own copy of The Fool's scene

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
is faded out a little past the star's point. Two more are tidied where they end: the square cut end of the ray that
points down and to the right, and the stub of the upward one at the top edge (see `take_star_ends`).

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

It also takes out the one trailing spark of the Ace of Wands' scene (TRAILS) that crossed the small label on the
suit's title page, which stands on the same scene.

With --courts it takes out what the page's boxes leave showing of four drawings behind the court cards: a Page's
sprout that the lower box cuts in half, a Knight's lance, the foot of a Queen's arch and of a King's throne, which
stuck out beside the lower box and now fade away above it, and the King's pillar, which ran down through the title.

With --bubbles it sees to two of the Cups' scenes (BUBBLES): bubbles behind the title on the suit's title page, which
stands on the Ace's scene, and bubbles behind the King's title that --courts cut into as it took out the pillar.

With --strays it takes out the scraps that the page's boxes leave showing of longer lines: in every scene with the wind's arcs
(AIR), the tip of one arc to the left of the key's box; on the four Queens, the end of the smallest ring at the edge of the
lower box; one white dash of The Fool's; and the two wind lines beside the small label on the Swords' title page.

With --halves it takes out the glints that a box or the card covers in part (HALF), so that only a tick showed at its edge,
and two at the Pentacles' title; and the lines of the scene's squares (SQUARES) that ran through that title and across the
throne of the King of Pentacles. They are listed by place, so look again if one of these scenes is captured again.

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
from concurrent.futures import ThreadPoolExecutor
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
KEY_TOP = CARD['y']                # the top of the key's panel on the page, which covers the ray below it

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
    the spreads chapter that stands on this scene. It is faded out a little way past the point (`take_star_ends`
    sees to two more). Returns None when it is not there."""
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


STAR_END = (112, 124)               # mm from the star's middle: the ray that points down and to the right fades out between these


def take_star_ends(rgb: np.ndarray, k: float):
    """Two more of The Star's rays, where they end on the page. The one that points down and to the right stops short,
    cut square (scenes.ts draws every other ray shorter), and stood there as a grey bar: beside the lower box on the
    card's page, and in the open on the page of the spreads chapter on this scene. It now fades out where the card, or
    the key's box, covers it. And the one that points straight up showed as a stub at the top of both pages, over the
    veil behind the title. Returns None when the first is not there."""
    sx, sy = CX * k, (TOP - CARD['h'] * 0.02) * k
    low = rgb.min(axis=2).astype(np.float32)
    rows = range(int(sy + 105 * k * 0.7071), int(sy + 190 * k * 0.7071))
    fit = line_in_rows(low, lambda y: sx + (y - sy), rows, int(7 * k))
    if fit is None:
        return None
    lean = 1 + fit[0] ** 2
    far = lambda y: (y - sy) * lean ** 0.5 / k
    out = bridge_rows(rgb, fit, lambda y: 0.0125 * (y - sy) * lean + 0.15 * k,
                      lambda y: min(1.0, max(0.0, (far(y) - STAR_END[0]) / (STAR_END[1] - STAR_END[0]))),
                      range(int(sy + STAR_END[0] * k * 0.7071), int(sy + 202 * k * 0.7071)))
    up = line_in_rows(low, lambda y: sx, range(0, int(20 * k)), int(3 * k))
    return out if up is None else bridge_rows(out, up, lambda y: 0.0125 * (sy - y) + 0.1 * k, lambda y: min(1.0, max(0.0, (22 - y / k) / 8)), range(0, int(22 * k)))


END_SHIFT = 6                      # mm: how far the last page's scene stands to the right, so that the cliff's edge clears the title


def end_scene(check: bool) -> int:
    """The last page stands on The Fool's scene turned over, on a copy of its own: shared/end-scene.jpg, one page and
    its bleed. Every other ray of the sun is drawn shorter and stops with a square cut end (scenes.ts, `rays`), which
    a card's own page has under its boxes; here they fade out. The fleck that stood in the title is taken out."""
    im = Image.open(tarot / 'major-00/scene.jpg')
    qtables, sampling = im.quantization, JpegImagePlugin.get_sampling(im)
    rgb = np.asarray(im.convert('RGB'))
    k = rgb.shape[1] / SPREAD_MM
    out = rgb[:, int(END_SHIFT * k):int((END_SHIFT + 216) * k)][:, ::-1].astype(np.float32)
    h, w = out.shape[:2]
    # the sun's middle: the middle of its white disc
    white = (rgb.min(axis=2) > 250).astype(np.uint8)
    _, _, stats, mid = cv2.connectedComponentsWithStats(white)
    sx, sy = mid[1 + int(np.argmax(stats[1:, cv2.CC_STAT_AREA]))]
    sx = (END_SHIFT + 216) * k - 1 - sx
    ys, xs = np.mgrid[0:h, 0:w].astype(np.float32)
    far, turn = np.hypot(xs - sx, ys - sy), np.arctan2(ys - sy, xs - sx)
    at = lambda a, r: cv2.remap(out, (sx + np.cos(a) * r).astype(np.float32), (sy + np.sin(a) * r).astype(np.float32), cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT, borderValue=(-999, 0, 0))
    end, n = 130.0 * k, 0
    for i in range(1, 24, 2):                                     # the long ones between them fade out by themselves
        a = i * np.pi / 12
        # how much light the ray adds at each distance, and where it stops
        r = np.arange(60 * k, 170 * k, 4, dtype=np.float32)[:, None]
        inside = at(a + np.linspace(-0.02, 0.02, 9, dtype=np.float32)[None], r)
        sides = [at(a + s * np.linspace(0.042, 0.055, 7, dtype=np.float32)[None], r) for s in (-1, 1)]
        ok = np.min([q[..., 0].min(1) for q in (inside, *sides)], 0) >= 0
        add = np.median(inside, 1).mean(1) - (np.median(sides[0], 1).mean(1) + np.median(sides[1], 1).mean(1)) / 2
        rr = r[:, 0] / k
        near, past = ok & (rr > 110) & (rr < 124), ok & (rr > 134) & (rr < 146)
        if near.sum() < 20 or past.sum() < 20 or np.median(add[near]) - np.median(add[past]) < 5:
            continue                                             # its end is off the page, or under the cliff
        good = ok & (rr > 62) & (rr < 126)
        fit = np.polyfit(rr[good], add[good], 1)
        stop = float(rr[ok & (rr < 140) & (add > np.polyval(fit, 126) / 2)].max())
        d = np.abs((turn - a + np.pi) % (2 * np.pi) - np.pi)
        cover = np.clip((0.03 - d) * far + 0.5, 0, 1) * np.clip(stop * k - far + 0.5, 0, 1)
        t = np.clip((far / k - 72) / (stop - 76), 0, 1)
        out -= (np.polyval(fit, far / k) * t * t * (3 - 2 * t) * cover)[..., None]
        n += 1
    x0, x1, y0, y1 = (int(v * k) for v in (102.9, 105.3, 210, 213.2))   # the fleck: filled level, from either side
    left, right = out[y0:y1, x0 - 8:x0].mean(1), out[y0:y1, x1:x1 + 8].mean(1)
    f = np.linspace(0, 1, x1 - x0)[None, :, None]
    out[y0:y1, x0:x1] = left[:, None] * (1 - f) + right[:, None] * f
    out = np.clip(out + 0.5, 0, 255).astype(np.uint8)
    print(f"end-scene.jpg: The Fool's scene turned over, {n} rays faded out", flush=True)
    if not check:
        Image.fromarray(out).save(root / 'content/lumerian/shared/end-scene.jpg', qtables=qtables, subsampling=sampling, optimize=True)
    return 1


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
    print(f'{dst.name}: the Knight of Pentacles\' scene {"with his lance taken out" if new is not None else "as it is: --courts has taken his lance out"}', flush=True)
    new = rgb if new is None else new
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


def take_glints(rgb: np.ndarray, k: float, lines: list[tuple[float, float, float, float]], below: float = 4) -> tuple[np.ndarray, list[tuple[float, float]]]:
    """Fills each glint that touches a line of words from the scene around it. Returns the picture (the same one
    when none does) and where the glints were, in scene mm."""
    px = CSS_PX * k
    out, taken = rgb, []
    for x, y, (right, left, down, up) in find_glints(rgb, k, int((max(q[3] for q in lines) + below) * k)):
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


TRAILS = {'wands-01': [((118.93, 200.17), (118.6, 204.75))]}      # the spark's head and the end of its tail, in scene mm


def take_trails(rgb: np.ndarray, k: float, at) -> tuple[np.ndarray, int]:
    """Fills each of the trailing sparks from the scene round it, so the edge of a ray behind it is carried through."""
    out, n = rgb, 0
    for (hx, hy), (tx, ty) in at:
        x0, y0, x1, y1 = (round(v * k) for v in (hx - 7, hy - 6, hx + 7, ty + 5))
        cut, mark = out[y0:y1, x0:x1], np.zeros((y1 - y0, x1 - x0), np.uint8)
        p = lambda x, y: (round(x * k) - x0, round(y * k) - y0)
        if cut[p(hx, hy)[1], p(hx, hy)[0]].min() < 200:               # its head is all but white
            continue
        cv2.circle(mark, p(hx, hy), round(1.85 * k), 255, -1)
        cv2.line(mark, p(hx, hy), p(tx, ty), 255, round(0.8 * k))
        fill = cv2.resize(cv2.inpaint(np.ascontiguousarray(cut[::2, ::2]), mark[::2, ::2], 9, cv2.INPAINT_NS), mark.shape[::-1], interpolation=cv2.INTER_CUBIC)
        cover = np.maximum(cv2.GaussianBlur(mark, (0, 0), 3) / 255, mark > 0)[..., None]
        out = out.copy() if out is rgb else out
        out[y0:y1, x0:x1] = np.clip(cut * (1 - cover) + fill * cover + 0.5, 0, 255)
        n += 1
    return out, n


def embers(check: bool) -> int:
    done = 0
    for name, at in [*EMBERS.items(), *TRAILS.items()]:
        src = tarot / name / 'scene.jpg'
        im = Image.open(src)
        qtables, sampling = im.quantization, JpegImagePlugin.get_sampling(im)
        rgb = np.asarray(im.convert('RGB'))
        new, n = (take_embers if name in EMBERS else take_trails)(rgb, rgb.shape[1] / SPREAD_MM, at)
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


BOX_TOP = 182                                                    # the top of the lower box ("What it means") on the page, in mm
ARCH = dict(half=0.75, foot=0.10)                                # a Queen's arch and a King's throne: half the width in card
THRONE = dict(half=0.85, foot=0.12)                              # widths, and how far its foot is under the card, in card heights


def ease(v: np.ndarray) -> np.ndarray:
    v = np.clip(v, 0, 1)
    return v * v * (3 - 2 * v)


def matched(inside: np.ndarray, outside: np.ndarray) -> np.ndarray:
    """What takes the shade off a drawing: for each colour the slope and the offset that turn the scene just inside its
    edge into the scene just outside, by least squares, twice more without the places that fit worst."""
    found = []
    for c in range(3):
        x, y = inside[..., c].ravel(), outside[..., c].ravel()
        x, y = x[y < 250], y[y < 250]                            # a channel at full strength has lost its amount
        m, b = 1.0, 0.0
        for _ in range(3 if len(x) >= 20 else 0):
            m = float(np.clip(((x - x.mean()) * (y - y.mean())).mean() / (x.var() + 1e-3), 0.6, 8))
            b = float(y.mean() - m * x.mean())
            off = np.abs(m * x + b - y)
            x, y = x[off <= np.percentile(off, 85)], y[off <= np.percentile(off, 85)]
        found.append((m, b))
    return np.array(found, np.float32)


def fade_foot(rgb: np.ndarray, k: float, half: float, foot: float, start: float = 150) -> np.ndarray:
    """Fades a shaded, outlined drawing out into the scene behind it, from `start` mm down to the lower box. The same
    picture comes back when its bottom line is not there."""
    bottom = TOP + CARD['h'] * (1 + foot)
    x0, x1, y = int((CX - CARD['w'] * half) * k), int((CX + CARD['w'] * half) * k), int(bottom * k)
    d, m = int(0.7 * k), int(0.45 * k)
    row = lambda at: rgb[at - 3:at + 4, x0 + 4 * m:x1 - 4 * m].max(0).astype(np.float32).mean(1)
    if np.median(row(y) - np.maximum(row(y - 2 * d), row(y + 2 * d))) < 12:
        return rgb
    oy, ox = int((start - 2) * k), x0 - 60
    calm = cv2.GaussianBlur(rgb[oy:int((bottom + 5) * k), ox:x1 + 60], (0, 0), 2).astype(np.float32)
    g = matched(calm[y - d - oy - 6:y - d - oy, x0 + m - ox:x1 - m - ox].mean(0), calm[y + d - oy:y + d - oy + 6, x0 + m - ox:x1 - m - ox].mean(0))
    top, left, right = int(start * k), x0 - m, x1 + m
    was = rgb[top:y + m, left:right].astype(np.float32)
    bare = was.copy()
    bare[:, m:-m] = np.clip(was[:, m:-m] * g[:, 0] + g[:, 1], 0, 255)
    for c in (m, bare.shape[1] - m):                             # its two upright lines and its bottom one are bridged
        a, b = c - m, min(bare.shape[1] - 1, c + m)
        f = np.linspace(0, 1, b - a)[None, :, None]
        bare[:, a:b] = bare[:, a:a + 1] * (1 - f) + bare[:, b:b + 1] * f
    a = y - top - m
    f = np.linspace(0, 1, len(bare) - a)[:, None, None]
    bare[a:] = bare[a - 1:a] * (1 - f) + rgb[y + m + 1, left:right].astype(np.float32)[None] * f
    gone = ease((np.arange(top, y + m) / k - start) / (BOX_TOP - start))[:, None, None]
    out = rgb.copy()
    out[top:y + m, left:right] = np.clip(was * (1 - gone) + bare * gone + 0.5, 0, 255)
    return out


def take_pillar(rgb: np.ndarray, k: float, hills: bool) -> np.ndarray:
    """A King's scene without the dark pillar to the right of his throne, the rays that cross it kept. Where the scene has
    `hills` the pillar stands before one: there it is left, low down, where the lower box covers it. The same picture
    comes back when it is not there."""
    mid, half = CX + CARD['w'] * 1.3, CARD['w'] * 0.13
    x0, x1, h = int((mid - half - 0.5) * k), int((mid + half + 0.5) * k), rgb.shape[0]
    w, d = x1 - x0, int(2.0 * k)
    calm = cv2.GaussianBlur(rgb[:, x0 - 80:x1 + 80], (0, 0), 2).astype(np.float32)
    span = slice(int(100 * k), int(220 * k))
    if np.median(calm[span, 66:74].mean((1, 2)) - calm[span, 80 + d:88 + d].mean((1, 2))) < 12:
        return rgb
    # its upright lines go in a median across them
    n = int(1.5 * k) | 1
    core = np.median(np.lib.stride_tricks.sliding_window_view(rgb[:, x0 - n:x1 + n], n, axis=1)[:, n - n // 2:n - n // 2 + w], axis=-1).astype(np.float32)
    core = cv2.GaussianBlur(core, (0, 0), 1.2)
    left_in, left_out = core[:, d:d + 8].mean(1), calm[:, 66:74].mean(1)
    right_in, right_out = core[:, -d - 8:-d].mean(1), calm[:, 86 + w:94 + w].mean(1)
    core[:, :d], core[:, -d:] = core[:, d:d + 1], core[:, -d - 1:-d]

    def shade(v: np.ndarray) -> np.ndarray:                      # one amount at each height, whatever ray crosses there
        r = (int(5 * k) | 1) // 8
        u = np.stack([np.median(np.lib.stride_tricks.sliding_window_view(np.pad(v[::4, c], r, 'edge'), 2 * r + 1), 1) for c in range(3)], 1)
        u = np.stack([np.interp(np.arange(h), np.arange(0, h, 4), u[:, c]) for c in range(3)], 1).astype(np.float32)
        return cv2.GaussianBlur(u[:, None], (1, int(4 * k) | 1), 1.2 * k)[:, 0]

    f = np.linspace(0, 1, w)[None, :, None]
    bare = core + shade(left_out - left_in)[:, None] * (1 - f) + shade(right_out - right_in)[:, None] * f
    edge = ease(np.minimum(np.arange(w), np.arange(w)[::-1]) / d / 1.2)[None, :, None]
    bare = bare * edge + (left_out[:, None] * (1 - f) + right_out[:, None] * f) * (1 - edge)
    bare += np.random.default_rng(1).normal(0, 1.2, (h, w, 1))   # the scene's own grain, which the median took out
    keep = ease((np.arange(h) / k - 200) / 22)[:, None, None] if hills else 0
    out = rgb.copy()
    out[:, x0:x1] = np.clip(bare * (1 - keep) + rgb[:, x0:x1] * keep, 0, 255)
    return out


def take_sprout(rgb: np.ndarray, k: float) -> np.ndarray:
    """A Page's scene without the sprout that the right edge of the lower box cuts in half: bridged from side to side."""
    x0, x1, y0, y1 = (int(v * k) for v in (BLEED + 184.5, BLEED + 198, 196, 216.4))
    cut = rgb[y0:y1, x0:x1].astype(np.float32)
    left, right = (cv2.GaussianBlur(rgb[y0:y1, a:a + 12], (0, 0), 2).mean(1)[:, None] for a in (x0 - 12, x1))
    f = np.linspace(0, 1, x1 - x0)[None, :, None]
    bare = left * (1 - f) + right * f
    if ((cut - bare).max(-1) > 50).mean() < 0.004:
        return rgb
    out = rgb.copy()
    out[y0:y1, x0:x1] = np.clip(bare + 0.5, 0, 255)
    return out


def bridge_ray(rgb: np.ndarray, k: float) -> np.ndarray:
    """What is left of a Page's upward ray in a sky too bright to read its light from (the Page of Swords'), filled row by
    row from the sky on either side, down to where the key's panel covers it."""
    sx, sy, half = star(k)
    top, end, fade = int(50 * k), int((BLEED + KEY_TOP + 1) * k), int(3 * k)
    red = rgb[..., 0].astype(np.float32)
    seen = [red[y, int(sx)] - (red[y, int(sx - 3 * k)] + red[y, int(sx + 3 * k)]) / 2 for y in range(int(60 * k), int(69 * k))]
    if np.median(seen) < 20:
        return rgb
    out = rgb.copy()
    for y in range(top, end + fade):
        r, x0 = half(y) + 0.35 * k, int(sx - 1.5 * k)
        row = rgb[y, x0:int(sx + 1.5 * k) + 1].astype(np.float32)
        d = np.abs(np.arange(len(row)) + x0 - sx)
        left, right = (row[(d > r) & side].mean(0) for side in (np.arange(len(row)) + x0 < sx, np.arange(len(row)) + x0 > sx))
        f = np.linspace(0, 1, len(row))[:, None]
        cover = (np.clip((r + 3 - d) / 3, 0, 1) * min(1.0, (end + fade - y) / fade))[:, None]
        out[y, x0:x0 + len(row)] = np.clip(row * (1 - cover) + (left * (1 - f) + right * f) * cover + 0.5, 0, 255)
    return out


def mend_ray(rgb: np.ndarray, k: float) -> np.ndarray:
    """Takes out a Page's upward ray, and smooths the place where an earlier, shorter cut of it had faded out."""
    new, by = take_ray(rgb, k)
    if new is rgb or by < 40:                                    # a ray adds over 100 levels of light; less is the smoothed place itself
        return bridge_ray(rgb, k)
    new = new.copy()
    x0, x1, y0, y1 = (int(v * k) for v in (116.9, 118.9, 57, 61))
    mark = np.zeros((y1 - y0, x1 - x0), np.uint8)
    mark[2:-2, 8:-8] = 255
    new[y0:y1, x0:x1] = cv2.inpaint(np.ascontiguousarray(new[y0:y1, x0:x1]), mark, 5, cv2.INPAINT_TELEA)
    return new


def courts(check: bool) -> int:
    done = 0
    for suit in SUITS[1:]:
        for n, what in ((11, 'the cut sprout and the ray'), (12, 'the lance'), (13, "the arch's foot"), (14, "the throne's foot and the pillar")):
            src = tarot / f'{suit}-{n}' / 'scene.jpg'
            im = Image.open(src)
            qtables, sampling = im.quantization, JpegImagePlugin.get_sampling(im)
            rgb = np.asarray(im.convert('RGB'))
            k = rgb.shape[1] / SPREAD_MM
            if n == 11:
                new = take_sprout(mend_ray(rgb, k), k)
            elif n == 12:
                new = take_lance(rgb, k)
                new = rgb if new is None else new
            elif n == 13:
                new = fade_foot(rgb, k, **ARCH)
            else:
                new = take_pillar(fade_foot(rgb, k, **THRONE), k, suit == 'pentacles')
            print(f'{src.parent.name}: {what} {"taken out" if new is not rgb else "not there, nothing to do"}', flush=True)
            if new is not rgb and not check:
                Image.fromarray(new).save(src, qtables=qtables, subsampling=sampling, optimize=True)
            done += new is not rgb
    return done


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


def smooth_box(rgb: np.ndarray, k: float, x: float, y: float, l: float, r: float, t: float, b: float):
    """A box around (x, y), in scene mm, as it would be with nothing in it: a plane fitted to the scene at its rim.
    Gives the box's place, the picture in it, the plane, and how much of the plane to lay in (none at the rim)."""
    x0, x1, y0, y1 = (round(v * k) for v in (x - l, x + r, y - t, y + b)); m = round(0.45 * k)
    cut = rgb[y0 - m:y1 + m, x0 - m:x1 + m].astype(np.float32)
    h, w = cut.shape[:2]
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    rim = np.ones((h, w), bool); rim[m:-m, m:-m] = False
    A = np.stack([xx, yy, xx * yy / 500, np.ones_like(xx)], -1)
    fit, *_ = np.linalg.lstsq(A[rim], cut[rim], rcond=None)
    amount = np.clip(np.minimum(np.minimum(xx, w - 1 - xx), np.minimum(yy, h - 1 - yy)) / m, 0, 1)[..., None]
    grain = np.random.default_rng(1).normal(0, 1.0, (h, w, 1))               # as fine as the scene's own
    return (slice(y0 - m, y1 + m), slice(x0 - m, x1 + m)), cut, A @ fit + grain, amount


def clear_bubble(rgb: np.ndarray, k: float, x, y, l=1.7, r=1.7, t=1.7, b=1.7) -> None:
    at, cut, plain, amount = smooth_box(rgb, k, x, y, l, r, t, b)
    rgb[at] = np.clip(cut * (1 - amount) + plain * amount + 0.5, 0, 255)


def whole_bubble(rgb: np.ndarray, k: float, x, y, side, past, l, r) -> None:
    """Rounds a bubble whose one side (1 right, -1 left, from `past` mm on) was smeared: its ring is taken from the other."""
    at, cut, plain, amount = smooth_box(rgb, k, x, y, l, r, 1.45, 1.45)
    h, w = cut.shape[:2]; cx, cy = x * k - at[1].start, y * k - at[0].start
    yy, xx = np.mgrid[0:h, 0:w]
    d = np.hypot(xx - cx, yy - cy) / k
    ring = cut - plain
    mirrored = ring[yy, np.clip(np.round(2 * cx - xx).astype(int), 0, w - 1)]
    ring = np.where(((xx - cx) / k * side > past)[..., None], np.where((d > 0.72)[..., None], mirrored, 0), ring)
    ring[d > 1.3] = 0
    rgb[at] = np.clip(cut * (1 - amount) + (plain + ring) * amount + 0.5, 0, 255)


def carry_wave(rgb: np.ndarray, k: float, x, y, dx, dy, r=1.25) -> None:
    """Covers a bubble that sits on a wave with the scene from (dx, dy) mm further along that wave."""
    m = round((r + 0.5) * k); cx, cy, ex, ey = (round(v * k) for v in (x, y, dx, dy))
    cut = rgb[cy - m:cy + m + 1, cx - m:cx + m + 1].astype(np.float32)
    off = rgb[cy + ey - m:cy + ey + m + 1, cx + ex - m:cx + ex + m + 1].astype(np.float32)
    yy, xx = np.mgrid[-m:m + 1, -m:m + 1]; d = np.hypot(xx, yy) / k; rim = (d > r) & (d < r + 0.5)
    A = np.stack([xx, yy, np.ones_like(xx)], -1).astype(np.float32)
    fit, *_ = np.linalg.lstsq(A[rim], (cut - off)[rim], rcond=None)
    w = np.clip((r + 0.3 - d) / 0.3, 0, 1)[..., None]
    rgb[cy - m:cy + m + 1, cx - m:cx + m + 1] = np.clip(cut * (1 - w) + (off + A @ fit) * w + 0.5, 0, 255)


def ace_bubbles(rgb: np.ndarray, k: float) -> None:
    carry_wave(rgb, k, 111.0, 214.1, 3.0, -1.25)             # behind the suit's name
    carry_wave(rgb, k, 115.4, 232.9, 3.2, -0.3)              # over the dot after "feeling"
    clear_bubble(rgb, k, 137.4, 215.1)
    clear_bubble(rgb, k, 98.8, 67.5); clear_bubble(rgb, k, 141.3, 122.4)      # they showed through the emblem's soft edge


def king_bubbles(rgb: np.ndarray, k: float) -> None:
    whole_bubble(rgb, k, 130.47, 69.6, 1, 0.45, 1.5, 3.2); whole_bubble(rgb, k, 148.87, 60.67, -1, 0.72, 3.2, 1.5)
    clear_bubble(rgb, k, 142.47, 53.87, 1.1, 1.1, 1.3, 1.3); clear_bubble(rgb, k, 16.55, 193.0, 1.7, 1.7, 2.0, 1.9)


# Scene, what is mended, how, and a bubble (scene mm) that is gone once it has been. The places hold for the scenes as captured.
BUBBLES = {'cups-01': ("the bubbles behind the suit's title", ace_bubbles, (137.4, 215.1)),
           'cups-14': ('the bubbles that --courts cut', king_bubbles, (16.55, 193.0))}


def bubbles(check: bool) -> int:
    done = 0
    for name, (what, fix, (x, y)) in BUBBLES.items():
        src = tarot / name / 'scene.jpg'
        im = Image.open(src)
        qtables, sampling = im.quantization, JpegImagePlugin.get_sampling(im)
        rgb = np.asarray(im.convert('RGB')).copy(); k = rgb.shape[1] / SPREAD_MM
        _, cut, plain, _ = smooth_box(rgb, k, x, y, 1.7, 1.7, 1.7, 1.7)
        there = float(np.percentile(np.abs(cut - plain).max(axis=2), 97)) > 9
        print(f'{name}: {what} {"mended" if there else "have been seen to, nothing to do"}', flush=True)
        if there and not check:
            fix(rgb, k)
            Image.fromarray(rgb).save(src, qtables=qtables, subsampling=sampling, optimize=True)
        done += there
    return done

AIR = ['major-00', 'major-01', 'major-06', 'major-11', 'major-17'] + [f'swords-{n:02}' for n in range(1, 15)]   # every scene with the wind's arcs
ARC = dict(x=58.72, y=124.84, r=63.05, tip=(98.0, 174.05), until=103.0)   # the arc whose tip shows beside the key's box, in scene mm
CROSSING = {'major-06': (0.39, 0.92), 'major-17': (0.972, -0.235)}      # the way a ray of The Lovers' light, and a ring of The Star's, run across it
RING = (16.95, 247.42)                                               # the left end of the smallest ring at a Queen's feet
STREAKS = [(70.2, 82.2, 199.72), (95.5, 126.5, 197.65)]             # the Ace of Swords: from, to and height of two wind lines at the suit's title
FLASH = (101.0, 167.0)                                               # The Fool: one short white dash, half under the key's box


def smooth(rgb: np.ndarray, x0: int, y0: int, x1: int, y1: int) -> np.ndarray:
    return cv2.GaussianBlur(rgb[y0:y1, x0:x1].astype(np.float32), (0, 0), 1.6)


def take_tip(rgb: np.ndarray, k: float, along=None) -> None:
    """Fills the arc's tip, out to where the box covers it, from the scene on its two sides: straight across the line, or
    `along` a ray or a ring that crosses it, so that it runs on unbroken."""
    (tx, ty), until = ARC['tip'], ARC['until']
    x0, y0, x1, y1 = (round(v * k) for v in (tx - 4, 166, until + 4, ty + 4))
    near = smooth(rgb, x0, y0, x1, y1)
    Y, X = np.mgrid[y0:y1, x0:x1].astype(np.float32)
    dx, dy = X - ARC['x'] * k, Y - ARC['y'] * k
    r = np.hypot(dx, dy); off = r - ARC['r'] * k; wide = 0.62 * k
    ux, uy = along or (dx / r, dy / r)
    step = ux * dx / r + uy * dy / r
    side = [cv2.remap(near, (X - x0 + ux * (s * wide - off) / step).astype(np.float32), (Y - y0 + uy * (s * wide - off) / step).astype(np.float32),
                      cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE) for s in (-1, 1)]
    t = np.clip(off / wide / 2 + 0.5, 0, 1)[..., None]
    plain = side[0] * (1 - t) + side[1] * t + np.random.default_rng(1).normal(0, 0.8, t.shape)
    amount = np.clip((wide - np.abs(off)) / (0.15 * k), 0, 1) * np.clip((X / k - tx + 0.8) / 0.2, 0, 1) * np.clip((until - X / k) / 0.5, 0, 1)
    cut = rgb[y0:y1, x0:x1].astype(np.float32)
    rgb[y0:y1, x0:x1] = np.clip(cut * (1 - amount[..., None]) + plain * amount[..., None] + 0.5, 0, 255)


def take_ring(rgb: np.ndarray, k: float) -> None:
    """Fills the left end of the ring, row by row, between the scene outside it and the scene inside it."""
    x, y = RING; x0, x1, y0, y1 = (round(v * k) for v in (x - 0.95, x + 0.95, y - 1.6, y + 1.6))
    near = cv2.GaussianBlur(rgb[y0:y1, x0:x1].astype(np.float32), (0, 0), sigmaX=1.6, sigmaY=2); n, h = x1 - x0, y1 - y0
    t = np.linspace(0, 1, n)[None, :, None]
    plain = near[:, 2:3] * (1 - t) + near[:, -3:-2] * t + np.random.default_rng(1).normal(0, 0.8, (h, n, 1))
    amount = np.clip(np.minimum(np.arange(h), np.arange(h)[::-1]) / (0.25 * k), 0, 1)[:, None, None] * np.clip(np.minimum(np.arange(n), np.arange(n)[::-1]) / (0.25 * k), 0, 1)[None, :, None]
    cut = rgb[y0:y1, x0:x1].astype(np.float32)
    rgb[y0:y1, x0:x1] = np.clip(cut * (1 - amount) + plain * amount + 0.5, 0, 255)


def take_streak(rgb: np.ndarray, k: float, l: float, r: float, y: float) -> None:
    """Fills one level wind line from the scene just above and just below it."""
    half = round(0.42 * k); x0, x1, yy = round(l * k), round(r * k), round(y * k)
    near = smooth(rgb, x0, yy - half - 8, x1, yy + half + 9)
    top, bottom = near[8 - 2], near[-9 + 2]
    t = np.linspace(0, 1, 2 * half + 1)[:, None, None]
    plain = top * (1 - t) + bottom * t + np.random.default_rng(1).normal(0, 0.8, (2 * half + 1, x1 - x0, 1))
    ends = np.clip(np.minimum(np.arange(x1 - x0), np.arange(x1 - x0)[::-1]) / (0.5 * k), 0, 1)[None, :, None]
    cut = rgb[yy - half:yy + half + 1, x0:x1].astype(np.float32)
    rgb[yy - half:yy + half + 1, x0:x1] = np.clip(cut * (1 - ends) + plain * ends + 0.5, 0, 255)


def strays(check: bool) -> int:
    def see(name: str) -> bool:
        src = tarot / name / 'scene.jpg'
        im = Image.open(src)
        qtables, sampling = im.quantization, JpegImagePlugin.get_sampling(im)
        rgb = np.asarray(im.convert('RGB')).copy(); k = rgb.shape[1] / SPREAD_MM; old = rgb.copy(); what = []
        if name in AIR:
            take_tip(rgb, k, CROSSING.get(name)); what.append("the tip of the wind's arc")
        if name.endswith('-13') and not name.startswith('major'):
            take_ring(rgb, k); what.append('the end of the smallest ring')
        if name == 'major-00':
            clear_bubble(rgb, k, *FLASH, l=1.0, r=1.0, t=1.05, b=1.05); what.append('a dash')
        if name == 'swords-01':
            for at in STREAKS: take_streak(rgb, k, *at)
            what.append("two wind lines at the suit's title")
        there = float(np.percentile(np.abs(rgb.astype(int) - old).max(axis=2)[round(165 * k):round(250 * k), round(15 * k):round(127 * k)], 99.99)) > 14
        print(f'{name}: {" and ".join(what)} {"taken out" if there else "seen to already"}', flush=True)
        if there and not check:
            Image.fromarray(rgb).save(src, qtables=qtables, subsampling=sampling, optimize=True)
        return there
    with ThreadPoolExecutor(4) as pool:
        return sum(pool.map(see, AIR + ['wands-13', 'cups-13', 'pentacles-13']))


HALF = {'pentacles-01': [(132.14, 209.98), (55.26, 229.85)],
             'pentacles-06': [(397.55, 177.41)],
             'pentacles-07': [(174.42, 179.22)],
             'pentacles-08': [(177.81, 72.08)],
             'pentacles-09': [(370.51, 104.65), (319.66, 109.68)],
             'pentacles-10': [(28.22, 125.42)],
             'pentacles-11': [(134.74, 71.8), (344.04, 110.97)],
             'pentacles-14': [(409.46, 117.69)]}   # glints that a box cuts in half (and, on the Ace's, two at the suit's title), in scene mm
# lines of the scene's squares: from, to (scene mm), and how far from each end the line is let fade
SQUARES = {'pentacles-01': [((139.2, 217.4), (138.25, 225.6), 0, 0), ((141.9, 194.5), (139.2, 217.4), 9, 0), ((36.0, 213.45), (138.3, 225.65), 10, 0)],
           'pentacles-14': [((0.0, 62.14), (121.95, 62.14), 0, 0), ((121.77, 62.0), (121.77, 187.9), 0, 0), ((0.0, 187.77), (121.95, 187.77), 0, 0)]}


def take_line(rgb: np.ndarray, k: float, a, b, fade_a=0.0, fade_b=0.0, half=0.42) -> None:
    """Fills a straight thin line from the scene on its two sides, so that what crosses it runs on. It can fade at its ends."""
    (ax, ay), (bx, by) = a, b
    long = float(np.hypot(bx - ax, by - ay)); ux, uy = (bx - ax) / long, (by - ay) / long
    pad = half + 1
    x0, x1 = (int(np.clip(round(v * k), 0, rgb.shape[1])) for v in (min(ax, bx) - pad, max(ax, bx) + pad))
    y0, y1 = (int(np.clip(round(v * k), 0, rgb.shape[0])) for v in (min(ay, by) - pad, max(ay, by) + pad))
    near = smooth(rgb, x0, y0, x1, y1)
    Y, X = np.mgrid[y0:y1, x0:x1].astype(np.float32)
    dx, dy = X / k - ax, Y / k - ay
    along, off = dx * ux + dy * uy, dy * ux - dx * uy
    side = [cv2.remap(near, (X - x0 - uy * (s * half - off) * k).astype(np.float32), (Y - y0 + ux * (s * half - off) * k).astype(np.float32),
                      cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE) for s in (-1, 1)]
    t = np.clip(off / half / 2 + 0.5, 0, 1)[..., None]
    plain = side[0] * (1 - t) + side[1] * t + np.random.default_rng(1).normal(0, 0.8, t.shape)
    amount = np.clip((half - np.abs(off)) / 0.1, 0, 1) * np.clip((along + 0.2) / max(fade_a, 0.1), 0, 1) * np.clip((long + 0.2 - along) / max(fade_b, 0.1), 0, 1)
    cut = rgb[y0:y1, x0:x1].astype(np.float32)
    rgb[y0:y1, x0:x1] = np.clip(cut * (1 - amount[..., None]) + plain * amount[..., None] + 0.5, 0, 255)


def halves(check: bool) -> int:
    def see(name: str) -> bool:
        src = tarot / name / 'scene.jpg'
        im = Image.open(src)
        qtables, sampling = im.quantization, JpegImagePlugin.get_sampling(im)
        old = np.asarray(im.convert('RGB')); k = old.shape[1] / SPREAD_MM
        rgb, taken = take_glints(old, k, [(x - 0.1, y - 0.1, x + 0.1, y + 0.1) for x, y in HALF.get(name, [])], below=6) if name in HALF else (old, [])
        new, lines = rgb.copy(), SQUARES.get(name, [])
        for at in lines:
            take_line(new, k, *at)
        there = bool(taken) or float(np.percentile(np.abs(new.astype(int) - old).max(axis=2)[:round(232 * k), :round(145 * k)], 99.9)) > 14
        print(f'{name}: {len(taken)} glint(s)' + (f' and {len(lines)} line(s)' if lines else '') + (' taken out' if there else ', seen to already'), flush=True)
        if there and not check:
            Image.fromarray(new).save(src, qtables=qtables, subsampling=sampling, optimize=True)
        return there
    with ThreadPoolExecutor(3) as pool:
        return sum(pool.map(see, sorted({*HALF, *SQUARES})))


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
        new = rgb
        for take in (take_star_ray, take_star_ends):
            made = take(new, k)
            new = new if made is None else made
        what, by = 'rays', 'there'
        after = None if new is rgb else 'gone' if take_star_ray(new, k) is None and take_star_ends(new, k) is None else 'still there'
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
    ap.add_argument('--embers', action='store_true', help='take out the embers and the spark listed in EMBERS and TRAILS, and nothing else')
    ap.add_argument('--courts', action='store_true', help="take out what the boxes leave showing of the drawings behind the court cards, and nothing else")
    ap.add_argument('--majors', action='store_true', help='make the three repairs listed in MAJORS, and nothing else')
    ap.add_argument('--bubbles', action='store_true', help='mend or take out the bubbles listed in BUBBLES, and nothing else (run it after --courts)')
    ap.add_argument('--strays', action='store_true', help='take out the scraps of line that the boxes leave showing, listed at AIR, and nothing else')
    ap.add_argument('--halves', action='store_true', help='take out the glints that a box cuts in half and the lines through a title, listed at HALF and SQUARES, and nothing else')
    ap.add_argument('--layouts', action='store_true', help="make the spreads chapter's own copies of the scenes it changes, and nothing else")
    ap.add_argument('--end', action='store_true', help="the last page's own copy of The Fool's scene")
    a = ap.parse_args()
    if a.embers:
        print(f'{embers(a.check)} scene(s) {"would be " if a.check else ""}retouched')
        raise SystemExit(0)
    if a.courts:
        print(f'{courts(a.check)} scene(s) {"would be " if a.check else ""}retouched')
        raise SystemExit(0)
    if a.majors:
        print(f'{majors(a.check)} scene(s) {"would be " if a.check else ""}retouched')
        raise SystemExit(0)
    if a.bubbles:
        print(f'{bubbles(a.check)} scene(s) {"would be " if a.check else ""}retouched')
        raise SystemExit(0)
    if a.strays:
        print(f'{strays(a.check)} scene(s) {"would be " if a.check else ""}retouched')
        raise SystemExit(0)
    if a.halves:
        print(f'{halves(a.check)} scene(s) {"would be " if a.check else ""}retouched')
        raise SystemExit(0)
    if a.layouts:
        raise SystemExit(0 if layout_scenes(a.check) else 1)
    if a.end:
        raise SystemExit(0 if end_scene(a.check) else 1)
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
