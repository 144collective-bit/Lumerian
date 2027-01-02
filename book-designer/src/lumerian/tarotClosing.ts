/**
 * The closing pages, after the spreads chapter: a quick reference to every card (the trumps, then two suits to
 * a page), the four suits side by side by number and rank, a glossary, and a last page that sends the reader
 * back to the start.
 *
 * The words are in content/lumerian/intro/front.json, under `closing`. The cards' names, keywords and page
 * numbers are the book's own, so the reference is always right for the book that was built.
 */
import { escapeHtml, shapeEl, solid, textEl } from '../model/defaults';
import type { DesignPage } from '../model/types';
import type { ContentsEntry } from './tarotContents';
import { CW, INTRO_TONES, SOFT, done, glass, heading, leadPanel, sheet, type Sheet, type Tone } from './tarotIntro';
import { SUITS, SUIT_ELEMENT, type Suit } from './tarotMinor';
import { platePage } from './tarotSections';
import { img, interLines, lineMm, type CardAssets } from './tarotSpread';

type Note = { name: string; text: string };

/** The closing pages' words. Each page of the reference has its own keywords under the title. */
export interface ClosingText {
  label: string;
  reference: {
    title: string; keys: string[][]; lead: string; majorTitle: string;
    /** The suits side by side: a row to each number and rank, with what it stands for. */
    glance: { title: string; lead: string; tableTitle: string; first: string; rows: Note[] };
  };
  glossary: { title: string; terms: Note[] };
  /** The last page: a scene (a card's folder), an emblem and a few words. */
  end?: { scene?: string; emblem?: string; label: string; title: string; keys: string[] };
}

/** A card in the reference: what the contents know of it, and its keywords both ways up. */
export type RefCard = ContentsEntry & { made: string; upright: string[]; reversed: string[] };

const t = (s: string) => `<p>${escapeHtml(s)}</p>`;
const r1 = (n: number) => Math.round(n * 10) / 10;
const CARD = 1392 / 792;
const MAJOR: Tone = { el: '140,176,255', el2: '255,214,140' }, MINOR: Tone = { el: '90,232,220', el2: '255,190,96' };
const TONES = { Fire: INTRO_TONES.fire, Water: INTRO_TONES.water, Air: INTRO_TONES.air, Earth: INTRO_TONES.earth };
const RULE = 'rgba(255,255,255,0.08)';

/** What a card is made of, short enough for a label: "The sign Aries" is "Aries", "Saturn in Leo: first decan, 0°–10°" is "Saturn in Leo". */
export const madeShort = (made: string) => made.split(/[:;]/)[0].replace(/^The (sign|planet) /, '').replace(/^The element of /, '').replace(/^The root of the powers of /, 'Root of ').trim();

/** The quick reference's smallest type: the line of what a card is made of, as the labels of a card's own pages. */
const REF_LABEL_PT = 6;
/** Where the first panel starts on the quick reference's pages: the same height on both pages of a spread. */
const REF_TOP = 42;
/** A panel's columns: two, with the page's margins inside the panel. */
const REF_COL = (CW - 14 - 9) / 2;
/** The quick reference's keywords are the size of the notes on a card's pages. */
const REF_KEY_PT = 7;
/** One line of keywords too long for its place at that size is set a little smaller, to stay on one line. */
const keyPt = (line: string, w: number) => [REF_KEY_PT, 6.8, 6.6].find((pt) => interLines(line, w * 0.97, pt) === 1) ?? 6.4;

/**
 * A panel of cards in two columns, down the first and then the second. Each card has its picture, what it is
 * made of, its name, its upright keywords, its reversed keywords in italics, and its page. Returns the panel's height.
 */
function refPanel(s: Sheet, assets: CardAssets, title: string, cards: RefCard[], y: number, room: number, numbered = false): number {
  const gold = `rgb(${s.tone.el2})`, colGap = 9, colW = REF_COL, numW = 9, head = 11, foot = 2;
  const rows = Math.max(1, Math.ceil(cards.length / 2)), pitch = Math.min(18.4, (room - head - foot) / rows), h = head + rows * pitch + foot;
  // a row has four lines: with fourteen cards to a panel they are set a little closer
  const tight = pitch < 16, line = lineMm(REF_KEY_PT, 1.45), labH = tight ? 2.8 : 3.1, nameH = tight ? 3.8 : 4.5, step = tight ? line - 0.4 : line;
  const block = labH + nameH + step + line, th = Math.min(15.4, pitch - 2.4), tw = th / CARD, tx0 = tw + 3.4;
  glass(s, s.x0, y, CW, h, title);
  heading(s, s.x0 + 7, y + 4.6, CW - 14, title);
  s.els.push(shapeEl({ x: s.x0 + 7 + colW + colGap / 2 - 0.1, y: y + head + 0.5, w: 0.2, h: rows * pitch - 1 }, { name: 'Rule', fill: solid(RULE) }));
  cards.forEach((e, i) => {
    const cx = s.x0 + 7 + Math.floor(i / rows) * (colW + colGap), ry = y + head + (i % rows) * pitch, top = ry + (pitch - block) / 2 + (tight ? 0.35 : 0), w = colW - tx0;
    // a hairline above every row but a column's first
    if (i % rows) s.els.push(shapeEl({ x: cx, y: ry - 0.08, w: colW, h: 0.16 }, { name: 'Rule', fill: solid('rgba(255,255,255,0.06)') }));
    s.els.push(...img(assets, e.thumb ?? '', { x: cx, y: ry + (pitch - th) / 2, w: tw, h: th }, { fit: 'cover', radius: 0.6, border: { width: 0.25, color: '#140b08' }, name: `${e.title} card` }));
    s.els.push(textEl({ x: cx + tx0, y: top, w: w - numW - 2, h: labH }, t(numbered && e.numeral ? `${e.numeral} · ${e.made}` : e.made), 'lum-label', { sizePt: REF_LABEL_PT, color: gold, name: `${e.title}: made of` }));
    s.els.push(textEl({ x: cx + tx0, y: top + labH, w: w - numW - 2, h: nameH }, t(e.title), 'lum-name', { sizePt: tight ? 9 : 9.4, valign: 'middle', name: e.title }));
    s.els.push(textEl({ x: cx + colW - numW, y: top + labH - 0.6, w: numW, h: 5 }, t(String(e.page)), 'lum-name', { sizePt: 10.5, align: 'right', valign: 'middle', color: gold, name: `${e.title}: page` }));
    s.els.push(textEl({ x: cx + tx0, y: top + labH + nameH, w, h: line }, `<p>${e.upright.map(escapeHtml).join(' · ')}</p>`, 'lum-note', { sizePt: keyPt(e.upright.join(' · '), w), color: 'rgba(238,240,246,0.92)', name: `${e.title}: upright` }));
    s.els.push(textEl({ x: cx + tx0, y: top + labH + nameH + step, w, h: line }, `<p><i>${e.reversed.map(escapeHtml).join(' · ')}</i></p>`, 'lum-note', { sizePt: keyPt(e.reversed.join(' · '), w), name: `${e.title}: reversed` }));
  });
  return h;
}

/** The four suits side by side: a row to each number and rank, and in each place the card's first keyword and its page. */
function glanceTable(s: Sheet, assets: CardAssets, g: ClosingText['reference']['glance'], suits: Record<Suit, RefCard[]>, y: number): number {
  const h = 283 - y, x = s.x0 + 7, inner = CW - 14, firstW = 47, cw = (inner - firstW) / 4, head = 9;
  const rows = g.rows.length, pitch = Math.min(13.6, (h - 15 - head - 4) / rows);
  glass(s, s.x0, y, CW, h, g.tableTitle);
  heading(s, x, y + 6, inner, g.tableTitle);
  const top = y + 15;
  s.els.push(textEl({ x, y: top + 1.6, w: firstW - 3, h: 3.4 }, t(g.first), 'lum-label', { sizePt: REF_LABEL_PT, name: 'Number or rank' }));
  SUITS.forEach((suit, c) => {
    const tone = TONES[SUIT_ELEMENT[suit]], sx = x + firstW + c * cw;
    s.els.push(...img(assets, `sig-${SUIT_ELEMENT[suit].toLowerCase()}`, { x: sx, y: top, w: 6, h: 6 }, { name: `${suit} sigil` }));
    s.els.push(textEl({ x: sx + 7.4, y: top + 0.4, w: cw - 8, h: 5.2 }, t(suit), 'lum-name', { sizePt: 10, valign: 'middle', color: `rgb(${tone.el2})`, name: suit }));
  });
  g.rows.forEach((row, r) => {
    const ry = top + head + r * pitch, court = r >= 10;
    // a rule above each row: a stronger one where the court cards begin
    s.els.push(shapeEl({ x, y: ry - 0.1, w: inner, h: court && r === 10 ? 0.3 : 0.2 }, { name: 'Rule', fill: solid(court && r === 10 ? `rgba(${s.tone.el2},0.5)` : RULE) }));
    s.els.push(textEl({ x, y: ry + pitch / 2 - 5, w: firstW - 3, h: 4.8 }, t(row.name), 'lum-name', { sizePt: 10, valign: 'middle', name: row.name }));
    s.els.push(textEl({ x, y: ry + pitch / 2 + 0.2, w: firstW - 3, h: 3.6 }, t(row.text), 'lum-note', { sizePt: 7, name: `${row.name}: text` }));
    // in each place the keyword stands level with the row's name, and the page with what the row stands for
    SUITS.forEach((suit, c) => {
      const e = suits[suit][r], sx = x + firstW + c * cw;
      if (!e) return;
      s.els.push(textEl({ x: sx, y: ry + pitch / 2 - 5, w: cw - 3, h: 4.8 }, t(e.upright[0] ?? ''), 'lum-body', { sizePt: 7.4, valign: 'middle', color: 'rgba(238,240,246,0.92)', name: `${e.title}: first keyword` }));
      s.els.push(textEl({ x: sx, y: ry + pitch / 2 + 0.2, w: cw - 3, h: 3.6 }, t(String(e.page)), 'lum-note', { sizePt: 7, color: `rgb(${TONES[SUIT_ELEMENT[suit]].el2})`, name: `${e.title}: page` }));
    });
  });
  return y + h + 4;
}

/** The quick reference: the trumps (a left page), Wands and Cups, Swords and Pentacles, and the suits side by side. */
export function referencePages(tx: ClosingText, assets: CardAssets, trumps: RefCard[], suits: Record<Suit, RefCard[]>, scenes: [string, string]): DesignPage[] {
  const q = tx.reference, pages: DesignPage[] = [];
  // every panel has its spread's scene softened behind it, so the scene's glints and lines stay out of the small type
  const soft = scenes.map((scene) => `${scene}-soft`);
  const first = sheet('left', MAJOR, 1, assets, scenes[0], tx.label, q.title, q.keys[0] ?? [], soft[0]);
  let y = leadPanel(first, q.lead, REF_TOP);
  y += refPanel(first, assets, q.majorTitle, trumps, y, 283 - y, true) + 4;
  pages.push(done(first, `${q.title} · ${q.majorTitle}`, q.title, y).page);
  ([['right', 0], ['left', 2]] as const).forEach(([side, from], n) => {
    const pair = SUITS.slice(from, from + 2), s = sheet(side, TONES[SUIT_ELEMENT[pair[0]]], 1, assets, side === 'left' ? scenes[1] : null, tx.label, q.title, q.keys[n + 1] ?? pair, soft[n]);
    let py = REF_TOP;
    for (const suit of pair) {
      s.tone = TONES[SUIT_ELEMENT[suit]];
      py += refPanel(s, assets, suit, suits[suit], py, (283 - REF_TOP - 4) / 2) + 4;
    }
    pages.push(done(s, `${q.title} · ${pair.join(' and ')}`, undefined, py).page);
  });
  const last = sheet('right', MINOR, 1, assets, null, tx.label, q.glance.title, q.keys[3] ?? [], soft[1]);
  glanceTable(last, assets, q.glance, suits, leadPanel(last, q.glance.lead, REF_TOP));
  pages.push(done(last, q.glance.title, undefined, 0).page);
  pages.forEach((p, i) => { p.id = `lum-section-reference-${i + 1}`; delete p.matter; });
  return pages;
}

/**
 * The entries in four columns, in order, none taller than `cap`, with what is left over shared as evenly as the
 * entries allow, instead of all of it standing at the foot of the last column.
 */
function evenly(heights: number[], cap: number): number[][] {
  const n = heights.length, sum = [0];
  heights.forEach((h, i) => sum.push(sum[i] + h));
  // best[c][i]: the least unevenness of the first i entries in c columns, and where the last of them starts
  let best: { cost: number; cuts: number[] }[] = sum.map((_, i) => ({ cost: i ? Infinity : 0, cuts: [] }));
  for (let c = 0; c < 4; c++) best = sum.map((_, i) => {
    let top = { cost: Infinity, cuts: [] as number[] };
    for (let j = 0; j < i; j++) {
      const left = cap - (sum[i] - sum[j]), cost = best[j].cost + left * left;
      if (left > -0.01 && cost < top.cost) top = { cost, cuts: [...best[j].cuts, j] };
    }
    return top;
  });
  const cuts = [...best[n].cuts, n];
  return cuts.slice(0, -1).map((from, c) => heights.map((_, i) => i).slice(from, cuts[c + 1]));
}

/**
 * The glossary at one type size: four columns over two pages, each column as full as the fullest need be.
 * A size where some entry's last word may or may not need another line does not count as fitting.
 */
function glossaryAt(tx: ClosingText, assets: CardAssets, scene: string, k: number): { pages: DesignPage[]; fits: boolean } {
  const g = tx.glossary, pt = r1(7.5 * k), colGap = 9, colW = (CW - 14 - colGap) / 2, top = 45 + 8, room = 283 - top - 6, gap = 3.4 * k;
  // Inter's kerning sets a line a little narrower than its letters' widths add up to: without the allowance a
  // line that just fits is counted as two, and a wider gap follows its entry
  const heights = g.terms.map((q) => 5.2 + interLines(q.text, colW * 1.008, pt) * lineMm(pt, 1.5));
  const sure = g.terms.every((q) => interLines(q.text, colW * 1.008, pt) === interLines(q.text, colW, pt));
  // the lowest column height that takes every term in four columns
  const fill = (cap: number) => {
    const cols: number[][] = [[]];
    let used = 0;
    heights.forEach((h, i) => {
      if (used && used + h > cap) { cols.push([]); used = 0; }
      cols[cols.length - 1].push(i);
      used += h + gap;
    });
    return cols;
  };
  let cap = heights.reduce((a, b) => a + b + gap, 0) / 4;
  while (fill(cap).length > 4 && cap < room) cap += 0.5;
  cap = Math.min(cap, room);
  const packed = fill(cap), fits = sure && packed.length <= 4;
  const cols = fits && packed.length === 4 ? evenly(heights.map((h) => h + gap), cap + gap) : packed;
  const pages = ([['left', INTRO_TONES.earth], ['right', INTRO_TONES.air]] as const).map(([side, tone], n) => {
    const mine = cols.slice(n * 2, n * 2 + 2).filter((c) => c.length), all = mine.flat();
    const keys = all.length ? [`${g.terms[all[0]].name} to ${g.terms[all[all.length - 1]].name}`] : [];
    const s = sheet(side, tone, k, assets, side === 'left' ? scene : null, tx.label, g.title, keys, `${scene}-soft`);
    glass(s, s.x0, 45, CW, 283 - 45, g.title);
    if (mine.length > 1) s.els.push(shapeEl({ x: s.x0 + 7 + colW + colGap / 2 - 0.1, y: top, w: 0.2, h: room }, { name: 'Rule', fill: solid(RULE) }));
    // a column's gaps open a little, so that the columns end level
    const ends = cols.map((col) => col.reduce((a, i) => a + heights[i], 0)), tallest = Math.max(...cols.map((col, i) => ends[i] + gap * (col.length - 1)));
    mine.forEach((col, c) => {
      const open = col.length > 1 ? Math.min(gap * 1.9, (Math.max(tallest, room - 4) - ends[n * 2 + c]) / (col.length - 1)) : gap;
      let y = top;
      for (const i of col) {
        const term = g.terms[i], x = s.x0 + 7 + c * (colW + colGap);
        s.els.push(textEl({ x, y, w: colW, h: 4.6 }, t(term.name), 'lum-name', { sizePt: r1(9.6 * Math.min(k, 1.1)), valign: 'middle', name: term.name }));
        s.els.push(textEl({ x, y: y + 5.2, w: colW, h: heights[i] - 5.2 + 1 }, t(term.text), 'lum-body', { sizePt: pt, color: SOFT, name: `${term.name}: text` }));
        y += heights[i] + open;
      }
    });
    const page = done(s, n ? `${g.title} · ${keys[0] ?? ''}` : g.title, n ? undefined : g.title, 0).page;
    page.id = `lum-section-glossary-${n + 1}`;
    delete page.matter;
    return page;
  });
  return { pages, fits };
}

/** The glossary's two pages, its type as large as lets every term in. */
export function glossaryPages(tx: ClosingText, assets: CardAssets, scene: string): DesignPage[] {
  const sizes = [1.25, 1.2, 1.175, 1.16, 1.15, 1.135, 1.12, 1.1, 1.05, 1, 0.96, 0.92, 0.88];
  let made = glossaryAt(tx, assets, scene, sizes[0]);
  for (const k of sizes.slice(1)) {
    if (made.fits) break;
    made = glossaryAt(tx, assets, scene, k);
  }
  return made.pages;
}

/** Where The Fool stands on the last page: the middle of his ledge's foot, and his height with it. */
const END_FOOL: [cx: number, foot: number, h: number] = [162, 194, 113.7];

/**
 * The last page, a left page on its own: a scene, an emblem and a few words, as a title page has them.
 *
 * The scene is The Fool's own, and it is turned over: the app paints its cliff on the left with the edge to the
 * right, and the Fool of the card steps to the left. Turned, the cliff rises on the right, he stands at its
 * edge stepping off it, and the sun is at the top right, all as on the card. No page faces this one, so the
 * scene is set on this page alone: a copy of the half that lay under it, mirrored (shared/end-scene.jpg, made by
 * retouch-scene.py --end), or without that copy, the scene itself. The Fool stands on the card's own ledge.
 */
export function endPage(tx: ClosingText, assets: CardAssets, scene: string): DesignPage[] {
  const e = tx.end;
  if (!e) return [];
  const page = platePage('end', { label: e.label, title: e.title, keys: e.keys }, assets, scene, MAJOR, e.emblem ? [[e.emblem, ...END_FOOL]] : []);
  const at = page.elements.findIndex((q) => q.name === 'Scene (both pages)');
  const own = !!assets['end-scene'], box = { x: -3, y: -3, w: 216, h: 303 };
  if (at >= 0 && e.emblem?.startsWith('fool')) page.elements.splice(at, 1, ...img(assets, own ? 'end-scene' : scene, box, { fit: 'cover', ...(own ? {} : { panX: 1, flipX: true }), locked: true, name: 'Scene (both pages)' }));
  return [page];
}
