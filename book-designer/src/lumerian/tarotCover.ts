/**
 * The cover: one scene round the whole case, the trumps' cast and the title on the front, the title down the
 * spine, and the four suits' emblems over a short description on the back.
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
import { interLines } from './tarotClosing';
import { emblems, type Emblem } from './tarotSections';
import { img, lineMm, ownGold, panel, type CardAssets } from './tarotSpread';

/** The cover's words. `spine` may name {title} and {author}. */
export interface CoverText {
  subtitle: string; line: string; spine: string;
  back: { title: string; text: string[]; keys: string[] };
}

const t = (s: string) => `<p>${escapeHtml(s)}</p>`;
const TONE = { el: '140,176,255', el2: '255,214,140' };
/** The four suits across the back board: the middle of each foot from the board's left edge, and its height. */
const SUIT_ROW: Emblem[] = [['wand', 34, 84, 62], ['cup', 83, 84, 60], ['sword', 132, 84, 62], ['pentacle', 181, 80, 42]];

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
    textEl(ss, t(tx.spine.replace('{title}', book.meta.title).replace('{author}', book.meta.author)), 'lum-name', { vertical: true, sizePt: Math.max(spineTextSize(spine), Math.min(20, Math.round(spine * 11) / 10)), valign: 'middle', align: 'center', name: 'Spine' }),

    // ---- the back: the four suits, then the description on the cards' glass ----
    ...emblems(SUIT_ROW, assets, back.x, back.y),
  ];
  const q = tx.back, pw = bs.w - 16, px = bs.x + 8, py = back.y + 100, tw = pw - 24, pt = 10.5, lead = 1.5;
  const paraH = q.text.map((para) => interLines(para, tw, pt) * lineMm(pt, lead)), gap = 4.5;
  const bodyH = paraH.reduce((a, h) => a + h + gap, 0) - gap, ph = 13 + 12 + bodyH + 9 + 12 + 9;
  els.push(...panel(px, py, pw, ph, TONE.el2, TONE.el, 'Description'));
  els.push(textEl({ x: px + 12, y: py + 12, w: tw, h: 8 }, t(q.title), 'lum-panel', { sizePt: 15, align: 'center', name: 'Description title' }));
  let y = py + 13 + 12;
  q.text.forEach((para, i) => {
    els.push(textEl({ x: px + 12, y, w: tw, h: paraH[i] + lineMm(pt, lead) * 0.5 }, t(para), 'lum-body', { sizePt: pt, name: `Description ${i + 1}` }));
    y += paraH[i] + gap;
  });
  y += 9 - gap;
  els.push(shapeEl({ x: px + 12, y: y - 0.1, w: tw, h: 0.2 }, { name: 'Rule', fill: solid('rgba(255,255,255,0.1)') }));
  els.push(textEl({ x: px + 12, y: y + 3.4, w: tw, h: 6 }, `<p>${q.keys.map(escapeHtml).join(' &nbsp;·&nbsp; ')}</p>`, 'lum-keys', { sizePt: 10, name: 'Description keywords' }));
  book.cover.elements = ownGold(els, TONE.el2);
  book.cover.background = solid('#05060a');
}
