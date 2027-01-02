/**
 * The spreads chapter, after the cards: a title spread, then each layout on two pages. The left page draws the
 * layout on a scene with real cards in its numbered places. The right page says what each place means, gives a
 * few tips, and reads the cards shown as a sample.
 *
 * The words are in content/lumerian/intro/front.json, under `spreads`. Each layout names the cards of its
 * sample by their folders (`major-17`), so the pictures, names and page numbers are the book's own.
 */
import { escapeHtml, shapeEl, solid, textEl } from '../model/defaults';
import type { DesignPage, Element } from '../model/types';
import type { ContentsEntry } from './tarotContents';
import { CW, INTRO_TONES, SOFT, boxed, done, fitted, flow, heading, leadPanel, linesOf, noteRow, sheet, type Sheet, type Tone } from './tarotIntro';
import { sectionPages, type SectionText } from './tarotSections';
import { FOOT, glass as frosted, img, lineMm, marker, type CardAssets } from './tarotSpread';

type Note = { name: string; text: string };
type ToneKey = keyof typeof INTRO_TONES | 'major';
export type Shape = 'one' | 'three' | 'cross';

/** One layout's words. `cards` are the sample's, in the order of the places. */
export interface LayoutText {
  id: string; shape: Shape; /** the card whose scene the spread stands on */ scene?: string; tone?: ToneKey;
  title: string; keys: string[]; count: string; lead: string;
  positions: Note[]; tips: Note[]; /** a small table: a list when its rows hold one thing each */ extra?: { title: string; rows: string[][] };
  question: string; cards: { slug: string; reversed?: boolean }[]; reading: string[];
}
export interface SpreadsText {
  label: string; contentsTitle: string; positionsTitle: string; sampleTitle: string; questionLabel: string;
  reversed: string; /** `{page}` is filled in */ pageLabel: string;
  opener: SectionText & { scene?: string; tone?: ToneKey };
  layouts: LayoutText[];
}

const t = (s: string) => `<p>${escapeHtml(s)}</p>`;
const r1 = (n: number) => Math.round(n * 10) / 10;
const CARD = 1392 / 792;
/** From the foot of a card in a layout to the words of its caption, in mm: the caption's plate starts 1 mm above them. */
const GAP = 2.4;
const MAJOR: Tone = { el: '140,176,255', el2: '255,214,140' };
const toneOf = (k?: ToneKey): Tone => (k && k !== 'major' ? INTRO_TONES[k] : MAJOR);

/** A card's place in a layout: its middle, whether it lies across, and where its caption goes. */
interface Spot { cx: number; cy: number; across?: boolean; cap: { x: number; y: number; w: number; /** its plate, where that is wider than its words may run */ plate?: number } }

/**
 * Where the cards go for a card `w` wide, from the layout's top left corner. `cap` is the height kept under each
 * card for its caption. The Celtic Cross is Waite's: 1 in the middle with 2 across it, 3 above, 4 below, 5 behind
 * (left), 6 before (right), then 7 to 10 up the staff on the right.
 */
export function spots(shape: Shape, w: number, cap: number): { spots: Spot[]; w: number; h: number } {
  const h = w * CARD;
  const under = (cx: number, cy: number, cw = w + 6): Spot['cap'] => ({ x: cx - cw / 2, y: cy + h / 2 + GAP, w: cw });
  if (shape === 'one') return { spots: [{ cx: w / 2, cy: h / 2, cap: under(w / 2, h / 2, w - 1.2) }], w, h: h + cap };
  if (shape === 'three') {
    // close together, so three cards take the page's width at the largest size it allows; a caption is a little
    // narrower than its card, which keeps the last one's words out of the quiet area beside the spine
    const g = w * 0.1;
    return { spots: [0, 1, 2].map((i) => { const cx = w / 2 + i * (w + g); return { cx, cy: h / 2, cap: { ...under(cx, h / 2, w - 5), plate: w } }; }), w: 3 * w + 2 * g, h: h + cap };
  }
  const g = w / 3, row = h + cap + 3, crossW = 2 * w + 2 * g + h, staffX = crossW + g * 1.6 + w / 2;
  const staffH = 4 * (h + cap) + 9, top = (staffH - (3 * row - 3)) / 2, mid = crossW / 2, half = (h + 2 * g - 8) / 2, near = 4.4;
  const at = (cx: number, r: number, cw = w + 6): Spot => ({ cx, cy: top + r * row + h / 2, cap: under(cx, top + r * row + h / 2, cw) });
  const centre = top + row + h / 2;
  // the two captions under the middle stand as far from each other as from the ones beside them, which are a little narrower
  const inner = crossW - w - (w + near + 1.2), side = (inner - 2 * (half - 0.8)) / 6;
  return {
    spots: [
      { cx: mid, cy: centre, cap: { x: mid - side - 0.6 - (half - 2), y: centre + h / 2 + GAP, w: half - 2 } },
      { cx: mid, cy: centre, across: true, cap: { x: mid + side + 0.6, y: centre + h / 2 + GAP, w: half - 2 } },
      at(mid, 0), at(mid, 2), at(w / 2, 1, w + near), at(crossW - w / 2, 1, w + near),
      ...[3, 2, 1, 0].map((r): Spot => { const cy = r * (h + cap + 3) + h / 2; return { cx: staffX, cy, cap: under(staffX, cy, w + 12) }; }),
    ],
    w: staffX + w / 2, h: staffH,
  };
}

/** A sample's card: its place in the contents, and whether it was dealt upside down. */
export type Drawn = ContentsEntry & { reversed?: boolean };

/** The left page: the title, and the layout drawn in the room under it with the sample's cards in their places. */
function plate(sp: SpreadsText, q: LayoutText, assets: CardAssets, scene: string, tone: Tone, cards: Drawn[], soft?: string): Element[] {
  const s = sheet('left', tone, 1, assets, scene, sp.label, q.title, q.keys, soft);
  const gold = `rgb(${tone.el2})`, cap = 14.8, top = 46, room = 283 - top;
  // the card as wide as the page and the pictures allow (a card's picture prints at 300 dpi up to 92 mm wide)
  const w = Math.min(...[88, 76, 64, 56, 53, 50, 46, 42, 38, 34, 30, 28, 26, 25, 24, 23, 22, 20].filter((cw) => { const d = spots(q.shape, cw, cap); return d.w <= CW - (q.shape === 'three' ? 5 : 8) && d.h <= room; }).slice(0, 1), 88);
  const d = spots(q.shape, w, cap), h = w * CARD, ox = 14 + (CW - d.w) / 2, oy = top + (room - d.h) / 2 - (GAP - 1.6);
  // a small card's caption keeps room for a name of two lines ("Four of Pentacles" in the cross's narrow middle),
  // and a little air between the name and the page it is on, all within the room `cap` keeps under the card
  const small = w < 40, lpt = small ? 5.4 : 6.4, npt = small ? 7 : 10, lh = small ? 2.9 : 4, nh = small ? 6 : 5;
  const gap = small ? 0.5 : 0, up = small ? 0.3 : 0, ppt = small ? 6.4 : 7, ph = small ? 3.3 : 3.2, plateH = cap - 0.6 - (small ? 0 : 0.1);
  d.spots.forEach((p, i) => {
    const c = cards[i], n = i + 1, pos = q.positions[i];
    if (!c || !pos) return;
    const cx = ox + p.cx, cy = oy + p.cy;
    s.els.push(...img(assets, c.thumb ?? '', { x: cx - w / 2, y: cy - h / 2, w, h }, { fit: 'cover', radius: small ? 1 : 2, border: { width: 0.3, color: '#140b08' }, rotation: p.across ? 90 : c.reversed ? 180 : 0, name: `${c.title} card` }));
    // the number at the card's top left corner as it lies
    s.els.push(...(p.across ? marker(n, cx - h / 2 + 1, cy - w / 2 + 1, tone.el2, 5) : marker(n, cx - w / 2 + 1, cy - h / 2 + 1, tone.el2, small ? 5 : 6.4)));
    const { x, y, w: cw } = { x: ox + p.cap.x, y: oy + p.cap.y, w: p.cap.w };
    const pw = p.cap.plate ?? cw + 1.2, px = x + cw / 2 - pw / 2;
    // a plate of the panels' glass under the caption, so it reads on a bright scene
    if (soft) s.els.push(...frosted(assets, { x: px, y: y - 1, w: pw, h: plateH }, 1.4, `Place ${n} glass`, 'left', 1, soft));
    s.els.push(shapeEl({ x: px, y: y - 1, w: pw, h: plateH }, { name: `Place ${n} plate`, radius: 1.4, fill: solid('rgba(5,6,10,0.66)') }));
    s.els.push(textEl({ x, y: y - up, w: cw, h: lh }, t(`${n} · ${pos.name}`), 'lum-label', { sizePt: lpt, align: 'center', name: `Place ${n}` }));
    s.els.push(textEl({ x, y: y - up + lh + 0.3, w: cw, h: nh }, t(c.title), 'lum-name', { sizePt: npt, align: 'center', ...(small ? { valign: 'middle' as const } : {}), name: `${c.title}: name` }));
    s.els.push(textEl({ x, y: y - up + lh + 0.3 + nh + gap, w: cw, h: ph }, t(`${c.reversed ? `${sp.reversed} · ` : ''}${sp.pageLabel.replace('{page}', String(c.page))}`), 'lum-note', { sizePt: ppt, align: 'center', color: gold, name: `${c.title}: page` }));
  });
  return s.els;
}

/** What each place means. Up to three places stand side by side; more run down two columns. */
function placesPanel(s: Sheet, title: string, list: Note[], tips: Note[], y0: number): number {
  return boxed(s, y0, title, (y) => {
  const inner = CW - 14, x = s.x0 + 7, pt = r1(7.4 * s.k), lm = lineMm(pt, 1.45), n = list.length;
  const cols = n <= 3 ? n : 2, gap = 7, colW = (inner - gap * (cols - 1)) / cols, rows = Math.ceil(n / cols);
  const rowH = 6.2 + Math.max(...list.map((q) => linesOf(q.text, colW - 8, pt))) * lm + 2.6;
  heading(s, x, y + 6, inner, title);
  list.forEach((q, i) => {
    // across for a few, down the first column and then the second for many
    const c = n <= 3 ? i : Math.floor(i / rows), r = n <= 3 ? 0 : i % rows, cx = x + c * (colW + gap), cy = y + 15 + r * rowH;
    if (c && !r) s.els.push(shapeEl({ x: cx - gap / 2 - 0.1, y: y + 15, w: 0.2, h: rows * rowH - 2.6 }, { name: 'Rule', fill: solid('rgba(255,255,255,0.08)') }));
    s.els.push(...marker(i + 1, cx + 2.5, cy + 2.6, s.tone.el2, 5));
    s.els.push(textEl({ x: cx + 8, y: cy, w: colW - 8, h: 5.4 }, t(q.name), 'lum-name', { sizePt: 10, valign: 'middle', name: q.name }));
    flow(s, q.text, cx + 8, cy + 6.2, colW - 8, pt, `${q.name}: text`, 'lum-note', 1.45, SOFT);
  });
  const h = 15 + rows * rowH;
  return h + 2.4 + noteRow(s, tips, y + h + 2.4) + 6;
  });
}

/** A small table. Rows that hold one thing each are set as a list in two columns. */
function tablePanel(s: Sheet, extra: NonNullable<LayoutText['extra']>, y0: number): number {
  return boxed(s, y0, extra.title, (y) => {
  const inner = CW - 14, x = s.x0 + 7, pt = r1(7.6 * s.k), lm = lineMm(pt, 1.5), list = extra.rows.every((r) => r.length === 1);
  const cols = list ? 2 : Math.max(...extra.rows.map((r) => r.length)), rows = list ? Math.ceil(extra.rows.length / 2) : extra.rows.length;
  const gap = 7, colW = (inner - gap * (cols - 1)) / cols, rowH = lm + (list ? 5 : 2.4), top = list ? 14.5 : 21;
  const h = top + rows * rowH + 4;
  heading(s, x, y + 6, inner, extra.title);
  if (!list) for (let c = 0; c < cols; c++) s.els.push(...marker(c + 1, x + c * (colW + gap) + 2.5, y + 16.8, s.tone.el2, 5));
  extra.rows.forEach((row, r) => row.forEach((cell, c) => {
    const col = list ? Math.floor(r / rows) : c, line = list ? r % rows : r, cx = x + col * (colW + gap), cy = y + top + line * rowH;
    if (line) s.els.push(shapeEl({ x: cx, y: cy - (rowH - lm) / 2, w: colW, h: 0.15 }, { name: 'Rule', fill: solid('rgba(255,255,255,0.07)') }));
    s.els.push(textEl({ x: cx, y: cy, w: colW, h: lm + 0.6 }, t(cell), 'lum-body', { sizePt: pt, name: `${extra.title} ${r + 1}.${c + 1}` }));
  }));
  return h;
  });
}

/** The sample: the question that was asked, then the reading in two columns. */
function samplePanel(s: Sheet, sp: SpreadsText, q: LayoutText, y0: number): number {
  return boxed(s, y0, sp.sampleTitle, (y) => {
  const inner = CW - 14, x = s.x0 + 7, pt = r1(7.8 * s.k), qpt = r1(9 * s.k), colW = (inner - 7) / 2;
  const qh = linesOf(q.question, inner - 4, qpt) * lineMm(qpt, 1.4);
  const bodyY = y + 14.5 + 4 + qh + 4, bodyH = Math.max(...q.reading.map((para) => linesOf(para, colW, pt))) * lineMm(pt, 1.5);
  const h = bodyY - y + bodyH + 6;
  heading(s, x, y + 6, inner, sp.sampleTitle);
  s.els.push(textEl({ x, y: y + 14.5, w: inner, h: 3.4 }, t(sp.questionLabel), 'lum-label', { name: 'Question label' }));
  s.els.push(textEl({ x, y: y + 18.5, w: inner, h: qh + 2 }, `<p><i>${escapeHtml(q.question)}</i></p>`, 'lum-lead', { sizePt: qpt, name: 'Question' }));
  q.reading.slice(0, 2).forEach((para, i) => flow(s, para, x + i * (colW + 7), bodyY, colW, pt, `Reading ${i + 1}`));
  return h;
  });
}

function guide(sp: SpreadsText, q: LayoutText, assets: CardAssets, tone: Tone, k: number, air: number, soft?: string): { els: Element[]; bottom: number; panels: number } {
  const s: Sheet = { els: [], x0: 21, tone, k, air, ...(soft ? { soft: { assets, key: soft, page: 'right' as const } } : {}) };
  let y = leadPanel(s, q.lead, 14);
  y = placesPanel(s, sp.positionsTitle, q.positions, q.tips, y);
  if (q.extra) y = tablePanel(s, q.extra, y);
  y = samplePanel(s, sp, q, y);
  return { els: s.els, bottom: y - 4, panels: q.extra ? 3 : 2 };
}

/**
 * A layout's two pages. The guide sets its type as large as the page holds. `soft` names the scene's softened
 * picture: it lies behind the panels and the captions, so the scene's drawings do not run behind their words.
 */
export function layoutPages(sp: SpreadsText, q: LayoutText, assets: CardAssets, scene: string, cards: Drawn[], soft?: string): DesignPage[] {
  const tone = toneOf(q.tone);
  const right = fitted((k, air) => guide(sp, q, assets, tone, k, air, soft), 1.3, 0.88, FOOT, 10);
  const left: Sheet = { els: plate(sp, q, assets, scene, tone, cards, soft), x0: 14, tone, k: 1 };
  const pages = [done(left, q.title, q.title, 0).page, done({ ...left, els: right.els }, `${q.title} · how to read it`, undefined, 0).page];
  pages.forEach((p, i) => { p.id = `lum-section-layout-${q.id}-${i + 1}`; delete p.matter; });
  return pages;
}

/** The chapter's title spread: how to ask, shuffle and deal, then each layout in small with the page it is on. */
export function spreadsOpener(sp: SpreadsText, assets: CardAssets, scene: string, pages: number[], soft?: string): DesignPage[] {
  const tone = toneOf(sp.opener.tone);
  return sectionPages('spreads', sp.opener, assets, scene, tone, {
    need: 15 + 50 + 4,
    draw: (s, x, y, w, h) => {
      const gold = `rgb(${tone.el2})`, text = 17.4, boxH = h - text - 4;
      // a column to a layout, as wide as its drawing needs: one card needs little room and the cross the most
      const units = sp.layouts.map((q) => spots(q.shape, 10, 0)), wants = units.map((u) => Math.max(u.w, 26)), all = wants.reduce((a, b) => a + b, 0);
      let cx0 = x;
      sp.layouts.forEach((q, i) => {
        const colW = (w * wants[i]) / all, colX = cx0, box = { w: colW - 8, h: boxH };
        cx0 += colW;
        // the layout as outlines, as large as its column holds
        const unit = units[i], cw = Math.min(18, 10 * Math.min(box.w / unit.w, box.h / unit.h)), d = spots(q.shape, cw, 0), ch = cw * CARD;
        const ox = colX + (colW - d.w) / 2, oy = y + (box.h - d.h) / 2;
        if (i) s.els.push(shapeEl({ x: colX - 0.1, y, w: 0.2, h: h - 2 }, { name: 'Rule', fill: solid('rgba(255,255,255,0.08)') }));
        d.spots.forEach((p, c) => s.els.push(shapeEl({ x: ox + p.cx - cw / 2, y: oy + p.cy - ch / 2, w: cw, h: ch }, { name: `${q.title}: place ${c + 1}`, radius: 0.6, rotation: p.across ? 90 : 0, fill: solid(p.across ? 'rgba(40,44,60,0.92)' : 'rgba(255,255,255,0.07)'), stroke: { width: 0.3, color: gold } })));
        const ty = y + h - text;
        s.els.push(textEl({ x: colX + 1, y: ty, w: colW - 2, h: 5.6 }, t(q.title), 'lum-name', { sizePt: 10.5, align: 'center', name: `${q.title}: name` }));
        s.els.push(textEl({ x: colX + 1, y: ty + 6, w: colW - 2, h: 3.8 }, t(q.count), 'lum-note', { sizePt: 7, align: 'center', name: `${q.title}: count` }));
        s.els.push(textEl({ x: colX + 1, y: ty + 10.6, w: colW - 2, h: 4.6 }, t(String(pages[i])), 'lum-name', { sizePt: 10, align: 'center', color: gold, name: `${q.title}: page` }));
      });
    },
  }, soft);
}
