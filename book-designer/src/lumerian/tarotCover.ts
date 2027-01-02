/**
 * The cover: one scene round the whole case, the trumps' cast and the title on the front, the title down the
 * spine with the author's name at its foot, and the four suits' emblems over a short description on the back.
 *
 * The words are in content/lumerian/intro/front.json, under `cover`; the title and the author are the book's
 * own. The spine is as wide as the page count makes it, and everything is placed from the printer's cover
 * template (src/profiles), so the front follows the spine if the book grows. Lengths in mm from the cover's
 * trimmed top left corner, as the designer's cover uses them.
 */
import { coverGeometry } from '../geometry';
import { escapeHtml, shapeEl, solid, textEl } from '../model/defaults';
import { spineTextSize, syncSpine } from '../model/spine';
import type { Book, Element } from '../model/types';
import { resolveProfile } from '../profiles';
import { emblems, type Emblem } from './tarotSections';
import { img, interLines, lineMm, ownGold, panel, type CardAssets } from './tarotSpread';

/** The cover's words. `spine` may name {title} and {author}. */
export interface CoverText {
  subtitle: string; line: string; spine: string;
  back: { title: string; text: string[]; keys: string[] };
}

const t = (s: string) => `<p>${escapeHtml(s)}</p>`;
const TONE = { el: '140,176,255', el2: '255,214,140' };
/** The foot of the spine, kept for the imprint; the same is left clear at its head, so the title stays in the middle. */
const SPINE_FOOT = 34;
/** The four suits across the back board: the middle of each foot from the board's left edge, its foot below the row's top, and its height. What is seen of them runs from one side of the description to the other, evenly spaced. */
const SUIT_ROW: Emblem[] = [['wand', 35.1, 76, 69.2], ['cup', 80.6, 76, 66.4], ['sword', 126.3, 76, 69.2], ['pentacle', 175.9, 71, 46.4]];
/** The height of the row of suits, and the gap between it and the description. */
const SUIT_ROW_H = 76, SUIT_GAP = 15;
/** The white space kept for the barcode at the foot of the back: room for an ISBN's barcode at full size (37.3 × 25.9 mm) and a clear edge. */
const BARCODE = { w: 50, h: 30 };

/** The words on a paragraph's last line, by Inter's letter widths. */
function lastWords(text: string, w: number, pt: number): number {
  const words = text.split(/\s+/), lines = interLines(text, w, pt);
  let n = 1;
  while (n < words.length && interLines(words.slice(0, words.length - n).join(' '), w, pt) === lines) n++;
  return n;
}

/** Set the book's cover. The scene is the suits' own, turned so that fire stands at the front's outer edge. */
export function tarotCover(book: Book, tx: CoverText, assets: CardAssets): void {
  const profile = resolveProfile(book.profileId, book.customTrim), b = profile.bleed;
  book.cover.elements = [];
  syncSpine(book, profile, book.pages.length);
  const g = coverGeometry(profile, book.cover.spine), spine = book.cover.spine;
  const o = (r: { x: number; y: number; w: number; h: number }) => ({ x: r.x - b, y: r.y - b, w: r.w, h: r.h });
  const front = o(g.front), back = o(g.back), fs = o(g.frontSafe), bs = o(g.backSafe), ss = o(g.spineSafe);
  const shade = assets['shade-large'] ? 'shade-large' : 'shade', scene = ['suits-scene', 'contents-scene'].find((k) => assets[k]) ?? '';
  const mid = front.x + front.w / 2, top = front.y + 197;
  const els: Element[] = [
    ...img(assets, scene, { x: -b, y: -b, w: g.width, h: g.height }, { fit: 'cover', flipX: true, locked: true, name: 'Cover scene (wraps round)' }),
    // the spine, a little darker than the scene so its lettering reads
    shapeEl({ x: front.x - spine, y: -b, w: spine, h: g.height }, { name: 'Spine shade', fill: solid('rgba(5,6,10,0.52)') }),

    // ---- the front: the cast, then the title on its shade ----
    ...[top - 20, top - 2].flatMap((y) => img(assets, shade, { x: front.x - 6, y: y - 4, w: front.w + 12, h: (front.w + 12) / 3 }, { name: 'Title shade' })),
    ...emblems('major', assets, front.x + (front.w - 210) / 2, front.y - 4),
    textEl({ x: fs.x, y: top, w: fs.w, h: 22 }, t(book.meta.title), 'lum-title', { sizePt: 46, valign: 'middle', name: 'Title' }),
    textEl({ x: fs.x, y: top + 24.5, w: fs.w, h: 7.5 }, t(tx.subtitle), 'lum-panel', { sizePt: 15, align: 'center', color: `rgb(${TONE.el2})`, name: 'Subtitle' }),
    textEl({ x: fs.x, y: top + 34.5, w: fs.w, h: 6 }, t(tx.line), 'lum-keys', { sizePt: 11.5, name: 'Line' }),
    textEl({ x: mid - 60, y: fs.y + fs.h - 7, w: 120, h: 6 }, t(book.meta.author), 'lum-label', { sizePt: 9.5, align: 'center', name: 'Author' }),

    // ---- the spine ----
    // the title in the middle; the name the front carries at its foot stands at the spine's foot too
    ...(book.meta.author ? [textEl({ x: ss.x, y: ss.y + ss.h - SPINE_FOOT, w: ss.w, h: SPINE_FOOT - 2 }, t(book.meta.author), 'lum-label', { vertical: true, sizePt: Math.min(9.5, Math.round(spine * 5.7) / 10), valign: 'middle', align: 'center', name: 'Spine imprint' })] : []),
    textEl({ x: ss.x, y: ss.y + SPINE_FOOT, w: ss.w, h: ss.h - 2 * SPINE_FOOT }, t(tx.spine.replace('{title}', book.meta.title).replace('{author}', book.meta.author)), 'lum-name', { vertical: true, sizePt: Math.max(spineTextSize(spine), Math.min(20, Math.round(spine * 12) / 10)), valign: 'middle', align: 'center', name: 'Spine' }),

    // ---- the back: the four suits, then the description on the cards' glass ----
  ];
  // the row of suits and the description are one block, set above the middle of the board: the barcode's space is below it
  // the words' side margins are the first that leave no paragraph ending on a word or two alone
  const q = tx.back, pw = bs.w - 12, px = bs.x + 6, pt = 12, lead = 1.5;
  const pad = [13, 14, 15, 16, 17, 18, 12, 11].find((m) => q.text.every((para) => lastWords(para, pw - 2 * m, pt) >= 3)) ?? 13, tw = pw - 2 * pad;
  const paraH = q.text.map((para) => interLines(para, tw, pt) * lineMm(pt, lead)), gap = 5;
  const bodyH = paraH.reduce((a, h) => a + h + gap, 0) - gap, ph = 14 + 13 + bodyH + 10 + 13 + 10;
  const rowTop = back.y + (back.h - (SUIT_ROW_H + SUIT_GAP + ph)) * 0.4, py = rowTop + SUIT_ROW_H + SUIT_GAP;
  els.push(...emblems(SUIT_ROW, assets, back.x, rowTop));
  els.push(...panel(px, py, pw, ph, TONE.el2, TONE.el, 'Description', true));
  els.push(textEl({ x: px + pad, y: py + 13, w: tw, h: 9 }, t(q.title), 'lum-panel', { sizePt: 17, align: 'center', name: 'Description title' }));
  let y = py + 14 + 13;
  q.text.forEach((para, i) => {
    els.push(textEl({ x: px + pad, y, w: tw, h: paraH[i] + lineMm(pt, lead) * 0.5 }, t(para), 'lum-body', { sizePt: pt, name: `Description ${i + 1}` }));
    y += paraH[i] + gap;
  });
  y += 10 - gap;
  els.push(shapeEl({ x: px + pad, y: y - 0.1, w: tw, h: 0.2 }, { name: 'Rule', fill: solid('rgba(255,255,255,0.1)') }));
  els.push(textEl({ x: px + pad, y: y + 3.8, w: tw, h: 7 }, `<p>${q.keys.map(escapeHtml).join(' &nbsp;·&nbsp; ')}</p>`, 'lum-keys', { sizePt: 11.5, name: 'Description keywords' }));
  // blank, in the corner by the spine, its edge in line with the description's
  els.push(shapeEl({ x: px + pw - BARCODE.w, y: bs.y + bs.h - BARCODE.h, ...BARCODE }, { name: 'Barcode space', fill: solid('#ffffff') }));
  book.cover.elements = ownGold(els, TONE.el2);
  book.cover.background = solid('#05060a');
}
