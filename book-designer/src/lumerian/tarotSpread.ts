/**
 * A two-page spread for one Lumerian tarot card, laid out from what the app shows for it.
 *
 * Left page: the card in its scene, as the app opens it. The scene runs under both pages.
 * Right page: the app's reading, in the same dark glass panels: the meaning upright and reversed,
 * what the card is made of, its sign on the wheel (without the day's planets, so a printed page never
 * goes out of date), how it is connected, and its place on the Tree of Life.
 *
 * Everything but the pictures is an ordinary, editable element. Lengths in mm, from each page's trim.
 */
import { designPage, escapeHtml, imageEl, newBook, shapeEl, solid, textEl } from '../model/defaults';
import type { Asset, Book, DesignPage, Element, ImageElement, TextStyle } from '../model/types';

/** What the capture script reads from the app for one card (content/lumerian/tarot/SLUG/info.json). */
export interface CardInfo {
  numeral: string;
  title: string;
  subtitle: string;
  head: string;
  keys: string[];
  upright: { words: string[]; text: string };
  reversed: { words: string[]; text: string };
  madeLabel: string;
  parts: { label: string; name: string; text: string; scene: string }[];
  sigs: { key: string; name: string }[];
  emCap: string;
  wheelTitle: string;
  sky: string[];
  treeTitle: string;
  treeRows: [string, string][];
  treeWhy: string;
  colors: { el: string; el2: string; pl: string };
  detail: { attribution: string; connected: { glyph: string; title: string; text: string }[] };
}

/** The pictures, by role. `sig-<body>` for planet sigils. */
export type CardAssets = Record<string, Asset>;

const W = 210;
const INK = 'rgba(238,240,246,0.9)';
const QUIET = 'rgba(238,240,246,0.62)';

/** The app's type, set for print (its 16 px body is about 8 pt on the page). */
export function lumerianStyles(el2: string): Record<string, TextStyle> {
  const s = (x: Partial<TextStyle> & Pick<TextStyle, 'id' | 'name'>): TextStyle => ({
    font: 'Inter', sizePt: 7.6, leading: 1.5, tracking: 0, weight: 400, italic: false, uppercase: false,
    color: INK, align: 'left', spaceBefore: 0, spaceAfter: 0, indent: 0, ...x,
  });
  const gold = `rgb(${el2})`;
  const list = [
    s({ id: 'lum-title', name: 'Lumerian · Card title', font: 'Cinzel', sizePt: 34, leading: 1.1, tracking: 0.04, color: '#f3f1ee', align: 'center' }),
    s({ id: 'lum-h', name: 'Lumerian · Reading title', font: 'Cinzel', sizePt: 24, leading: 1.1, tracking: 0.04, color: '#f3f1ee' }),
    s({ id: 'lum-panel', name: 'Lumerian · Panel title', font: 'Cinzel', sizePt: 11, leading: 1.2, tracking: 0.06, color: '#f3f1ee' }),
    s({ id: 'lum-name', name: 'Lumerian · Part name', font: 'Cinzel', sizePt: 12, leading: 1.15, tracking: 0.05, color: '#f3f1ee' }),
    s({ id: 'lum-label', name: 'Lumerian · Label', weight: 700, sizePt: 5.6, leading: 1.4, tracking: 0.16, uppercase: true, color: gold }),
    s({ id: 'lum-keys', name: 'Lumerian · Keywords', sizePt: 11, leading: 1.3, color: 'rgba(238,240,246,0.86)', align: 'center' }),
    s({ id: 'lum-lead', name: 'Lumerian · Lead', sizePt: 8.4, leading: 1.6 }),
    s({ id: 'lum-body', name: 'Lumerian · Body', sizePt: 7.6, leading: 1.5 }),
    s({ id: 'lum-note', name: 'Lumerian · Note', sizePt: 6.8, leading: 1.45, color: QUIET }),
    s({ id: 'lum-chip', name: 'Lumerian · Chip', sizePt: 7.4, leading: 1, color: '#f3f1ee', align: 'center' }),
  ];
  return Object.fromEntries(list.map((x) => [x.id, x]));
}

/** Rough line count for Inter at `pt` in a column `w` mm wide (average glyph 0.47 em, a little slack for wrapping). */
export function linesOf(text: string, w: number, pt: number): number {
  const perLine = Math.max(1, Math.floor(w / (pt * 0.3528 * 0.47)));
  const words = text.replace(/<[^>]+>/g, '').split(/\s+/);
  let lines = 1, len = 0;
  for (const word of words) {
    if (len && len + 1 + word.length > perLine) { lines++; len = word.length; } else len += (len ? 1 : 0) + word.length;
  }
  return lines;
}
const lineMm = (pt: number, leading: number) => pt * 0.3528 * leading;

/** Width of a keyword chip, as the app draws them: padded pill around the word. */
export const chipW = (word: string, pt = 7.4) => word.length * pt * 0.3528 * 0.55 + 5.4;

/** The tarot spread: an opening page so the spread falls on a left and a right page, then the card's two pages. */
export function tarotSpreadBook(cards: { info: CardInfo; assets: CardAssets }[], meta: Partial<Book['meta']> = {}): Book {
  const el2 = cards[0]?.info.colors.el2 ?? '255,190,96';
  const book = newBook({
    meta: { title: 'Lumerian Tarot', subtitle: 'The Major Arcana', author: 'Lumerian', publisher: '', year: String(new Date().getFullYear()), isbn: '', ...meta },
  });
  book.styles = { ...book.styles, ...lumerianStyles(el2) };
  book.cover = { ...book.cover, background: solid('#05060a') };
  book.pages.push(opener(el2));
  for (const c of cards) {
    for (const a of Object.values(c.assets)) book.assets[a.id] = a;
    book.pages.push(heroPage(c.info, c.assets), readingPage(c.info, c.assets));
  }
  return book;
}

function opener(el2: string): DesignPage {
  const gold = `rgb(${el2})`;
  return designPage({
    name: 'Tarot',
    role: 'half-title',
    matter: 'front',
    background: solid('#05060a'),
    elements: [
      textEl({ x: 30, y: 118, w: 150, h: 5 }, '<p>Lumerian</p>', 'lum-label', { align: 'center', sizePt: 7, color: gold }),
      textEl({ x: 20, y: 126, w: 170, h: 22 }, '<p>Tarot</p>', 'lum-title', { sizePt: 48 }),
      textEl({ x: 30, y: 150, w: 150, h: 8 }, '<p>The Major Arcana</p>', 'lum-panel', { align: 'center', sizePt: 12, color: 'rgba(238,240,246,0.78)' }),
    ],
  });
}

const p = (html: string) => `<p>${html}</p>`;
const t = (s: string) => p(escapeHtml(s));

/** The app's glass panel: dark, a hairline edge and a gold line along the top. */
function panel(x: number, y: number, w: number, h: number, el2: string, pl: string, name: string): Element[] {
  return [
    shapeEl({ x, y, w, h }, { name, fill: solid('rgba(6,7,11,0.78)'), stroke: { width: 0.25, color: 'rgba(255,255,255,0.09)' }, radius: 5 }),
    shapeEl({ x: x + 6, y: y - 0.12, w: (w - 12) / 2, h: 0.3 }, { name: `${name} edge`, fill: { type: 'linear', angle: 90, from: 'rgba(255,190,96,0)', to: `rgba(${el2},0.9)` } }),
    shapeEl({ x: x + w / 2, y: y - 0.12, w: (w - 12) / 2, h: 0.3 }, { name: `${name} edge`, fill: { type: 'linear', angle: 90, from: `rgba(${pl},0.7)`, to: 'rgba(255,190,96,0)' } }),
  ];
}

/** A row of keyword chips. Returns the elements and where the row ends. */
function chips(words: string[], x: number, y: number, el: string, el2: string): Element[] {
  const out: Element[] = [];
  let cx = x;
  for (const w of words) {
    const cw = chipW(w);
    out.push(shapeEl({ x: cx, y, w: cw, h: 6.2 }, { name: `Chip ${w}`, fill: solid(`rgba(${el},0.12)`), stroke: { width: 0.25, color: `rgba(${el2},0.42)` }, radius: 3.1 }));
    out.push(textEl({ x: cx, y, w: cw, h: 6.2 }, t(w), 'lum-chip', { valign: 'middle', name: `Chip ${w} text` }));
    cx += cw + 2;
  }
  return out;
}

/** The app's Upright / Reversed switch, shown as a lit pill (both sides are printed). */
function sidePill(label: string, x: number, y: number, el: string, el2: string): Element[] {
  const w = label.length * 5.6 * 0.3528 * 0.78 + 6;
  return [
    shapeEl({ x, y, w, h: 5 }, { name: `${label} pill`, fill: solid(`rgba(${el},0.3)`), stroke: { width: 0.25, color: `rgba(${el2},0.55)` }, radius: 2.5 }),
    textEl({ x, y, w, h: 5 }, t(label), 'lum-label', { color: '#ffffff', align: 'center', valign: 'middle', name: `${label} pill text` }),
  ];
}

function img(assets: CardAssets, key: string, box: { x: number; y: number; w: number; h: number }, init: Partial<ImageElement> = {}): Element[] {
  const a = assets[key];
  if (!a) return [];
  return [imageEl(box, { assetId: a.id, fit: 'contain', name: a.name, ...init })];
}

export function heroPage(info: CardInfo, assets: CardAssets): DesignPage {
  const gold = `rgb(${info.colors.el2})`;
  const card = { w: 92, h: (92 * 1392) / 792 };
  const cardX = W / 2 - card.w / 2, cardY = 156 - card.h / 2;
  const els: Element[] = [
    // the scene, across both pages: it is drawn around the card's place on this page
    ...img(assets, 'scene', { x: -3, y: -3, w: 426, h: 303 }, { fit: 'cover', locked: true, name: 'Scene (both pages)' }),
    ...img(assets, 'constellation', { x: 2, y: 6, w: 56, h: 56 }, { name: 'Constellation' }),
    textEl({ x: 40, y: 15.5, w: 130, h: 4.5 }, t(info.numeral), 'lum-label', { align: 'center', sizePt: 8, name: 'Numeral' }),
    textEl({ x: 15, y: 20.5, w: 180, h: 15 }, t(info.title), 'lum-title', { name: 'Title' }),
    textEl({ x: 25, y: 37, w: 160, h: 6 }, p(info.keys.map(escapeHtml).join(' &nbsp;·&nbsp; ')), 'lum-keys', { name: 'Keywords' }),
    ...img(assets, 'card', { x: cardX, y: cardY, ...card }, { fit: 'cover', radius: 3, border: { width: 0.9, color: '#140b08' }, name: 'Card' }),
  ];
  // the card's sigils, on a strip of the app's glass so they read over the bright peaks
  const sx = 52, sw = 106, sy = 244, sh = 32;
  els.push(shapeEl({ x: sx, y: sy, w: sw, h: sh }, { name: 'Sigils', fill: solid('rgba(6,7,11,0.62)'), stroke: { width: 0.25, color: 'rgba(255,255,255,0.09)' }, radius: 5 }));
  const keys = ['sig-element', 'sig-sign', 'sig-mode'];
  info.sigs.slice(0, 3).forEach((s, i) => {
    const cx = sx + (sw / 3) * (i + 0.5);
    els.push(...img(assets, keys[i], { x: cx - 5.5, y: sy + 3.5, w: 11, h: 11 }, { name: `${s.name} sigil` }));
    els.push(textEl({ x: cx - 17, y: sy + 16, w: 34, h: 3 }, t(s.key), 'lum-label', { align: 'center', color: 'rgba(238,240,246,0.6)', sizePt: 5.2, name: `${s.key} label` }));
    els.push(textEl({ x: cx - 17, y: sy + 19.5, w: 34, h: 5 }, t(s.name), 'lum-name', { align: 'center', sizePt: 9.5, name: s.name }));
  });
  if (info.emCap) els.push(textEl({ x: sx, y: sy + 26.5, w: sw, h: 3.5 }, t(info.emCap), 'lum-label', { align: 'center', sizePt: 5.4, color: gold, name: 'Caption' }));
  return designPage({ name: `${info.title} · card`, tocTitle: info.title, background: solid('#1a0604'), elements: els });
}

export function readingPage(info: CardInfo, assets: CardAssets): DesignPage {
  const { el, el2, pl } = info.colors;
  const x0 = 21, cw = 175;
  const els: Element[] = [];

  // ---- heading ----
  els.push(textEl({ x: x0, y: 15.5, w: 130, h: 4 }, t(info.head), 'lum-label', { sizePt: 6.4, name: 'Heading label' }));
  els.push(textEl({ x: x0, y: 20.5, w: 150, h: 12 }, t(info.title), 'lum-h', { name: 'Heading' }));
  if (info.detail.attribution) els.push(textEl({ x: x0, y: 33.5, w: 150, h: 8 }, t(info.detail.attribution), 'lum-note', { sizePt: 7.8, color: 'rgba(238,240,246,0.78)', name: 'Attribution' }));

  // ---- the meaning, upright and reversed side by side ----
  let y = 46;
  const colW = (cw - 14 - 6) / 2;
  const leadH = Math.max(linesOf(info.upright.text, colW, 8.4), linesOf(info.reversed.text, colW, 8.4)) * lineMm(8.4, 1.6);
  const meanH = 7 + 6 + 8 + 8.5 + leadH + 6;
  els.push(...panel(x0, y, cw, meanH, el2, pl, 'The meaning'));
  els.push(textEl({ x: x0 + 7, y: y + 6, w: 100, h: 6 }, t('The meaning'), 'lum-panel', { name: 'The meaning title' }));
  ([['Upright', info.upright], ['Reversed', info.reversed]] as const).forEach(([label, side], i) => {
    const cx = x0 + 7 + i * (colW + 6);
    els.push(...sidePill(label, cx, y + 15, el, el2));
    els.push(...chips(side.words, cx, y + 23, el, el2));
    els.push(textEl({ x: cx, y: y + 31.5, w: colW, h: leadH + lineMm(8.4, 1.6) }, t(side.text), 'lum-lead', { name: `${label} meaning` }));
  });
  y += meanH + 4;

  // ---- what it is made of: three columns, sigil, label, name, words, and what it brings to the scene ----
  const parts = info.parts.slice(0, 3);
  const pw = (cw - 14 - 2 * 6) / 3;
  const bodyH = (s: string) => linesOf(s, pw, 7.6) * lineMm(7.6, 1.5);
  const noteH = (s: string) => (s ? (linesOf(s, pw, 6.8) + 1) * lineMm(6.8, 1.45) : 0);
  const colH = Math.max(...parts.map((q) => 14 + bodyH(q.text) + noteH(q.scene)));
  const madeH = 7 + 8 + colH + 6;
  els.push(...panel(x0, y, cw, madeH, el2, pl, 'What it is made of'));
  els.push(textEl({ x: x0 + 7, y: y + 6, w: 110, h: 6 }, t('What it is made of'), 'lum-panel', { name: 'Made of title' }));
  els.push(textEl({ x: x0 + cw - 77, y: y + 7, w: 70, h: 4 }, t(info.madeLabel), 'lum-label', { align: 'right', name: 'Made of label' }));
  const sigKey = ['sig-element', 'sig-sign', 'sig-mode'];
  parts.forEach((q, i) => {
    const cx = x0 + 7 + i * (pw + 6), cy = y + 15;
    if (i) els.push(shapeEl({ x: cx - 3.1, y: cy, w: 0.2, h: colH }, { name: 'Rule', fill: solid('rgba(255,255,255,0.08)') }));
    els.push(...img(assets, sigKey[i], { x: cx, y: cy, w: 11, h: 11 }, { name: `${q.name} sigil` }));
    els.push(textEl({ x: cx + 13.5, y: cy + 1.2, w: pw - 13.5, h: 3.5 }, t(q.label), 'lum-label', { name: `${q.name} label` }));
    els.push(textEl({ x: cx + 13.5, y: cy + 4.8, w: pw - 13.5, h: 6 }, t(q.name), 'lum-name', { name: q.name }));
    const bh = bodyH(q.text);
    els.push(textEl({ x: cx, y: cy + 14, w: pw, h: bh + lineMm(7.6, 1.5) }, t(q.text), 'lum-body', { name: `${q.name} text` }));
    if (q.scene) els.push(textEl({ x: cx, y: cy + 14 + bh + 1.5, w: pw, h: noteH(q.scene) }, t(q.scene), 'lum-note', { name: `${q.name} in the scene` }));
  });
  y += madeH + 4;

  // ---- bottom row: the wheel with how the card is connected, and the Tree of Life ----
  const rowH = 283 - y;
  const ww = 100, tw = cw - ww - 4;
  els.push(...panel(x0, y, ww, rowH, el2, pl, info.wheelTitle));
  els.push(textEl({ x: x0 + 7, y: y + 6, w: ww - 14, h: 6 }, t(info.wheelTitle), 'lum-panel', { name: 'Wheel title' }));
  const dial = 52;
  els.push(...img(assets, 'dial', { x: x0 + 6, y: y + 14, w: dial, h: dial }, { name: 'Sign on the wheel' }));
  // the timeless lines only: where today's planets are would date the page
  const sun = info.sky.find((s) => /Sun crosses/.test(s)) ?? '';
  const rx = x0 + 6 + dial + 4, rw = ww - (rx - x0) - 7;
  if (sun) {
    const html = sun.replace(/<b>/g, '<strong>').replace(/<\/b>/g, '</strong>');
    const sh = linesOf(html, rw, 7.6) * lineMm(7.6, 1.5);
    const sy = y + 14 + dial / 2 - (sh + 6) / 2;
    els.push(textEl({ x: rx, y: sy, w: rw, h: sh + lineMm(7.6, 1.5) }, p(html), 'lum-body', { name: 'Sun crosses' }));
    els.push(shapeEl({ x: rx, y: sy + sh + 3, w: 3.4, h: 1.6 }, { name: 'Key swatch', fill: solid(`rgba(${el2},0.6)`), radius: 0.4 }));
    els.push(textEl({ x: rx + 4.6, y: sy + sh + 2.4, w: rw - 4.6, h: 3 }, t('The card’s degrees'), 'lum-label', { sizePt: 5, color: 'rgba(238,240,246,0.7)', name: 'Key' }));
  }
  const con = info.detail.connected;
  if (con.length) {
    const cy = y + 14 + dial + 5;
    els.push(shapeEl({ x: x0 + 7, y: cy - 2.5, w: ww - 14, h: 0.2 }, { name: 'Rule', fill: solid('rgba(255,255,255,0.08)') }));
    els.push(textEl({ x: x0 + 7, y: cy, w: ww - 14, h: 3.5 }, t('How it is connected'), 'lum-label', { name: 'Connected label' }));
    const iw = (ww - 14 - 5) / 2;
    con.slice(0, 2).forEach((c, i) => {
      const ix = x0 + 7 + i * (iw + 5), iy = cy + 6;
      const [body, ...rest] = c.title.split(' ');
      const key = `sig-${body.toLowerCase()}`;
      els.push(...img(assets, key, { x: ix, y: iy, w: 8, h: 8 }, { name: `${body} sigil` }));
      els.push(textEl({ x: ix + 10, y: iy + 0.2, w: iw - 10, h: 4.5 }, t(body), 'lum-name', { sizePt: 9.5, name: body }));
      els.push(textEl({ x: ix + 10, y: iy + 4.6, w: iw - 10, h: 3 }, t(rest.join(' ')), 'lum-label', { sizePt: 5.2, name: `${body} link` }));
      els.push(textEl({ x: ix, y: iy + 10, w: iw, h: (linesOf(c.text, iw, 6.8) + 1) * lineMm(6.8, 1.45) }, t(c.text), 'lum-note', { color: 'rgba(238,240,246,0.8)', name: `${body} connection` }));
    });
  }

  const tx = x0 + ww + 4;
  els.push(...panel(tx, y, tw, rowH, el2, pl, info.treeTitle));
  els.push(textEl({ x: tx + 7, y: y + 6, w: tw - 14, h: 6 }, t(info.treeTitle), 'lum-panel', { name: 'Tree title' }));
  const treeH = 58, treeW = (treeH * 955) / 1655;
  els.push(...img(assets, 'tree', { x: tx + 6, y: y + 14, w: treeW, h: treeH }, { name: 'Tree of Life' }));
  const qx = tx + 6 + treeW + 4, qw = tw - (qx - tx) - 6;
  let qy = y + 16;
  info.treeRows.forEach(([k, v], i) => {
    if (i) { els.push(shapeEl({ x: qx, y: qy - 2, w: qw, h: 0.2 }, { name: 'Rule', fill: solid('rgba(255,255,255,0.08)') })); }
    els.push(textEl({ x: qx, y: qy, w: qw, h: 3 }, t(k), 'lum-label', { color: 'rgba(238,240,246,0.55)', sizePt: 5.2, name: `${k} label` }));
    const vh = linesOf(v, qw, 7.6) * lineMm(7.6, 1.5);
    els.push(textEl({ x: qx, y: qy + 3.6, w: qw, h: vh + lineMm(7.6, 1.5) }, t(v), 'lum-body', { name: k }));
    qy += 3.6 + vh + 5;
  });
  const whyY = y + 14 + treeH + 4;
  els.push(textEl({ x: tx + 7, y: whyY, w: tw - 14, h: y + rowH - whyY - 4 }, t(info.treeWhy), 'lum-body', { sizePt: 7.2, name: 'Why this path' }));

  return designPage({ name: `${info.title} · reading`, background: solid('#1a0604'), elements: els });
}
