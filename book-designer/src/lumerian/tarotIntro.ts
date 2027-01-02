/**
 * The introduction to the tarot book: four pages in the cards' own design (the dark glass panels, the same
 * type, numbered markers), on a scene that runs from fire through air and water to earth. The scene is made
 * from the cards' scenes by scripts/lumerian/blend-intro-scene.py and belongs to no single card.
 *
 * The words are in content/lumerian/intro/intro.json. Everything but the pictures is an ordinary, editable
 * element. Lengths in mm, from each page's trim.
 */
import { designPage, escapeHtml, shapeEl, solid, textEl } from '../model/defaults';
import type { DesignPage, Element } from '../model/types';
import { FOOT, TITLE_SOFT, glass as frosted, img, interLines, lineMm, marker, ownGold, panel, type CardAssets } from './tarotSpread';

interface Part { sigil?: string; label: string; name: string; text: string }
interface Note { name: string; text: string }

/** The introduction's words (content/lumerian/intro/intro.json). */
export interface IntroText {
  label: string;
  what: { title: string; keys: string[]; lead: string; historyTitle: string; history: { year: string; name: string; text: string }[]; deckTitle: string; deck: string[] };
  /** `parts`: the Major Arcana, then the Minor. */
  deck: { title: string; keys: string[]; lead: string; parts: Part[]; suits: Part[]; reading: Note[] };
  system: {
    title: string; keys: string[]; lead: string; sourcesTitle: string; sources: Part[]; matchTitle: string; match: string[]; tableTitle: string;
    /** The trumps by what the Golden Dawn gave them to: `to` is the element, planet or sign, `card` the trump. */
    groups: { name: string; note?: string; rows: { sigil: string; to: string; card: string }[] }[];
  };
  guide: { title: string; keys: string[]; tourTitle: string; tour: string[]; pages: string[]; steps: Note[]; notes: Note[] };
}

/** Each page takes one element's colours, as a card does: fire, air, water, earth. */
export type Tone = { el: string; el2: string };
export const INTRO_TONES: Record<'fire' | 'air' | 'water' | 'earth', Tone> = {
  fire: { el: '255,96,48', el2: '255,190,96' },
  air: { el: '140,176,255', el2: '255,232,184' },
  water: { el: '44,120,255', el2: '90,232,220' },
  earth: { el: '112,176,96', el2: '214,172,96' },
};

export const CW = 175; // the text block, as on the cards' pages: 14 mm from the outside edge, 21 mm from the spine
export const SOFT = 'rgba(238,240,246,0.82)';
const p = (html: string) => `<p>${html}</p>`;
/** Words as HTML. The words' own <i> is kept: a book's title is set in italics. */
const t = (s: string) => p(escapeHtml(s).replace(/&lt;(\/?i)&gt;/g, '<$1>'));
const r1 = (n: number) => Math.round(n * 10) / 10;
/** Lines a run of prose takes, by Inter's own letter widths, with a little of the column's width in hand. */
export const linesOf = (text: string, w: number, pt: number) => interLines(text.replace(/<[^>]+>/g, '').trim(), w * 0.985, pt);

/**
 * One page being laid out: its elements, its left edge and its colours. With `soft`, each panel has the page's
 * scene softened behind it, as a card's panels do: the pictures, the softened scene's name among them, and
 * which page of the spread this is.
 */
export interface Sheet { /** measure the prose by its letters alone, with nothing in hand */ exact?: boolean; els: Element[]; x0: number; tone: Tone; k: number; /** height to add to each panel, half above its contents, so that a page whose type is as large as it goes still ends at the foot */ air?: number; soft?: { assets: CardAssets; key: string; page: 'left' | 'right' } }

/** A run of text. Returns the height its lines take. */
export function flow(s: Sheet, text: string, x: number, y: number, w: number, pt: number, name: string, style = 'lum-body', lead = 1.5, color?: string): number {
  // in a narrow column a long last word is held to the word before, where that costs no line
  const held = s.exact ? text.replace(/ (?=\S+$)/, '\u00a0') : text;
  if (linesOf(held, w, pt) === linesOf(text, w, pt)) text = held;
  const h = linesOf(text, w, pt) * lineMm(pt, lead);
  s.els.push(textEl({ x, y, w, h: h + lineMm(pt, lead) }, t(text), style, { sizePt: pt, name, ...(color ? { color } : {}) }));
  return h;
}
export const glass = (s: Sheet, x: number, y: number, w: number, h: number, name: string) =>
  s.els.push(...(s.soft ? frosted(s.soft.assets, { x, y, w, h }, 5, `${name} glass`, s.soft.page, 1, s.soft.key) : []), ...panel(x, y, w, h, s.tone.el2, s.tone.el, name));
export const heading = (s: Sheet, x: number, y: number, w: number, text: string) => s.els.push(textEl({ x, y, w, h: 6 }, t(text), 'lum-panel', { name: `${text} title` }));

/**
 * The page's scene, title block and keywords: the same places as a card's page. `soft` names the softened
 * picture of the spread's scene, where the page's panels are to have it behind them.
 */
export function sheet(side: 'left' | 'right', tone: Tone, k: number, assets: CardAssets, scene: string | null, label: string, title: string, keys: string[], soft?: string): Sheet {
  const x0 = side === 'left' ? 14 : 21, mid = x0 + CW / 2;
  const els: Element[] = [
    // the scene is painted across the spread, so the left page carries it under both pages, as a card's does
    ...(scene ? img(assets, scene, { x: -3, y: -3, w: 426, h: 303 }, { fit: 'cover', locked: true, name: 'Scene (both pages)' }) : []),
    ...(titleGlass(assets, side, soft) ?? img(assets, 'shade', { x: mid - 90, y: 2.5, w: 180, h: 56 }, { name: 'Title shade', opacity: 0.5 })),
    textEl({ x: mid - 65, y: 13, w: 130, h: 4.5 }, t(label), 'lum-label', { align: 'center', sizePt: 8, name: 'Label' }),
    textEl({ x: x0 + 7, y: 18, w: CW - 14, h: 12 }, t(title), 'lum-title', { sizePt: 28, name: 'Title' }),
    textEl({ x: x0 + 7, y: 31, w: CW - 14, h: 6.5 }, p(keys.map(escapeHtml).join(' &nbsp;·&nbsp; ')), 'lum-keys', { name: 'Keywords' }),
  ];
  return { els, x0, tone, k, ...(soft && assets[soft] ? { soft: { assets, key: soft, page: side } } : {}) };
}

/**
 * The scene softened behind the title block and dimmed where it is too bright for the words, as on a card's page
 * (made by soften-scene.py: a shared scene has one for each page, a card's own scene has its card's).
 */
function titleGlass(assets: CardAssets, side: 'left' | 'right', soft?: string): Element[] | null {
  const key = soft && [`${soft.replace(/-soft$/, '')}-title-${side}`, ...(side === 'left' ? [`${soft}-title`] : [])].find((q) => assets[q]);
  return key ? img(assets, key, TITLE_SOFT, { locked: true, name: 'Title glass' }) : null;
}

/**
 * One size after another until the page's contents end at its foot, from the largest down; what is left over goes
 * into the panels as air, up to `most` mm each.
 */
export function fitted<T extends { bottom: number; panels: number }>(make: (k: number, air: number) => T, from: number, to: number, foot = FOOT, most = 7): T {
  for (let i = 0; ; i++) {
    const k = Math.max(to, from - i * 0.01), made = make(k, 0);
    if (made.bottom > foot && k > to) continue;
    const air = Math.min(most, (foot - made.bottom) / made.panels);
    return air > 0.05 ? make(k, air) : made;
  }
}

/** A row of notes under a rule inside a panel, as Love, Work and Spirit stand on a card's page. Returns its height. */
export function noteRow(s: Sheet, items: Note[], y: number, rule = true): number {
  const gap = 8, x = s.x0 + 7, inner = CW - 14, w = (inner - gap * (items.length - 1)) / items.length, pt = r1(7.4 * s.k), top = rule ? 5.5 : 0;
  if (rule) s.els.push(shapeEl({ x, y, w: inner, h: 0.2 }, { name: 'Rule', fill: solid('rgba(255,255,255,0.14)') }));
  const hs = items.map((q, i) => {
    s.els.push(textEl({ x: x + i * (w + gap), y: y + top, w, h: 5.5 }, t(q.name), 'lum-name', { sizePt: 10.5, name: q.name }));
    return flow(s, q.text, x + i * (w + gap), y + top + 7.2, w, pt, `${q.name}: text`, 'lum-note', 1.45, SOFT);
  });
  return top + 7.2 + Math.max(...hs);
}

/** A panel drawn round what `draw` puts in it: `draw` is given the panel's top and returns the height it needs. */
export function boxed(s: Sheet, y: number, name: string, draw: (y: number) => number): number {
  const at = s.els.length, a = s.air ?? 0, h = draw(y + a / 2) + a, made = s.els.splice(at);
  glass(s, s.x0, y, CW, h, name);
  s.els.push(...made);
  return y + h + 4;
}

/** The opening paragraph, on its own glass. Returns where the next panel starts. */
export function leadPanel(s: Sheet, text: string, y: number, pt = r1(8.4 * s.k)): number {
  const w = CW - 14;
  const h = 5.5 + linesOf(text, w, pt) * lineMm(pt, 1.6) + 5.5;
  glass(s, s.x0, y, CW, h, 'Lead');
  s.els.push(textEl({ x: s.x0 + 7, y: y + 3, w, h: h - 6 }, t(text), 'lum-lead', { sizePt: pt, valign: 'middle', name: 'Lead' }));
  return y + h + 4;
}

/** A titled panel of prose in two columns, one paragraph to a column. */
export function prosePanel(s: Sheet, title: string, paras: string[], y: number, notes: Note[] = []): number {
  return boxed(s, y, title, (top) => prose(s, title, paras, top, notes));
}
function prose(s: Sheet, title: string, paras: string[], y: number, notes: Note[]): number {
  const pt = r1(7.8 * s.k), colW = (CW - 14 - 7) / 2;
  const bodyH = Math.max(...paras.map((q) => linesOf(q, s.exact ? colW / 0.985 : colW, pt))) * lineMm(pt, 1.5);
  heading(s, s.x0 + 7, y + 6, CW - 14, title);
  paras.slice(0, 2).forEach((q, i) => flow(s, q, s.x0 + 7 + i * (colW + 7), y + 14, colW, pt, `${title} ${i + 1}`));
  return 14 + bodyH + (notes.length ? 5 + noteRow(s, notes, y + 14 + bodyH + 5) : 0) + 6;
}

/** Columns in one panel, each a sigil or label, a name and its text: the cards' "What it is made of". */
function columns(s: Sheet, assets: CardAssets, title: string, parts: Part[], y0: number): number {
  return boxed(s, y0, title, (y) => {
  const n = parts.length, gap = 6, pw = (CW - 14 - gap * (n - 1)) / n, pt = r1(7.6 * s.k);
  const sig = parts.some((q) => q.sigil), lx = sig ? 10.8 : 0;
  const colH = 14 + Math.max(...parts.map((q) => linesOf(q.text, pw, pt))) * lineMm(pt, 1.5);
  heading(s, s.x0 + 7, y + 6, CW - 14, title);
  parts.forEach((q, i) => {
    const cx = s.x0 + 7 + i * (pw + gap), cy = y + 15;
    if (i) s.els.push(shapeEl({ x: cx - gap / 2 - 0.1, y: cy, w: 0.2, h: colH }, { name: 'Rule', fill: solid('rgba(255,255,255,0.08)') }));
    if (q.sigil) s.els.push(...img(assets, q.sigil, { x: cx - 0.6, y: cy + 0.3, w: 10.4, h: 10.4 }, { name: `${q.name} sigil` }));
    s.els.push(textEl({ x: cx + lx, y: cy + 1.2, w: pw - lx + 1.7, h: 3.5 }, t(q.label), 'lum-label', { name: `${q.name} label` }));
    s.els.push(textEl({ x: cx + lx, y: cy + 4.8, w: pw - lx, h: 6 }, t(q.name), 'lum-name', { name: q.name }));
    flow(s, q.text, cx, cy + 14, pw, pt, `${q.name} text`);
  });
  return 15 + colH + 6;
  });
}

export const done = (s: Sheet, name: string, tocTitle: string | undefined, y: number): { page: DesignPage; bottom: number; panels: number } => ({
  // the panels that take air: the lead's does not
  panels: s.els.filter((e) => e.type === 'shape' && e.radius === 5 && e.name !== 'Lead').length,
  page: designPage({ name, tocTitle, matter: 'front', background: solid('#05060a'), elements: ownGold(s.els, s.tone.el2) }),
  bottom: y - 4,
});

/** Page 1, fire: what tarot is. A lead, the history as dated entries on a line, and the deck the book shows. */
function whatPage(tx: IntroText, assets: CardAssets, k: number, air: number) {
  const w = tx.what, s = sheet('left', INTRO_TONES.fire, k, assets, 'intro-scene-1', tx.label, w.title, w.keys, 'intro-scene-1-soft');
  s.air = air;
  let y = leadPanel(s, w.lead, 45);
  const pt = r1(7.8 * k), lineX = s.x0 + 7 + 22, textX = lineX + 5, tw = s.x0 + CW - 7 - textX, gap = 3.2;
  const rowH = w.history.map((q) => 4.9 + linesOf(q.text, tw, pt) * lineMm(pt, 1.5));
  const h = 15 + rowH.reduce((a, b) => a + b, 0) + gap * (rowH.length - 1) + 6;
  y = boxed(s, y, w.historyTitle, (y) => {
  heading(s, s.x0 + 7, y + 6, CW - 14, w.historyTitle);
  s.els.push(shapeEl({ x: lineX - 0.1, y: y + 16.5, w: 0.2, h: h - 16.5 - 8 }, { name: 'Time line', fill: solid(`rgba(${s.tone.el2},0.35)`) }));
  let ry = y + 15;
  w.history.forEach((q, i) => {
    s.els.push(textEl({ x: s.x0 + 7, y: ry, w: 19, h: 4.9 }, t(q.year), 'lum-name', { sizePt: 9, align: 'right', valign: 'middle', color: `rgb(${s.tone.el2})`, name: `${q.year} year` }));
    s.els.push(shapeEl({ x: lineX - 1, y: ry + 1.45, w: 2, h: 2 }, { name: `${q.year} dot`, shape: 'ellipse', fill: solid(`rgb(${s.tone.el2})`) }));
    s.els.push(textEl({ x: textX, y: ry, w: tw, h: 4.9 }, t(q.name), 'lum-name', { sizePt: 9.5, valign: 'middle', name: `${q.year}: ${q.name}` }));
    flow(s, q.text, textX, ry + 4.9, tw, pt, `${q.year}: text`, 'lum-body', 1.5, SOFT);
    ry += rowH[i] + gap;
  });
  return h;
  });
  y = prosePanel(s, w.deckTitle, w.deck, y);
  return done(s, `${tx.label} · ${w.title}`, tx.label, y);
}

const ROMAN = ['0', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI', 'XVII', 'XVIII', 'XIX', 'XX', 'XXI'];

/** A panel with a part's label, name and words on the left, and room on the right for `draw` (a picture of that part). */
function splitPart(s: Sheet, q: Part, y: number, rightH: number, draw: (rx: number, ry: number, rw: number) => void): number {
  const lw = 58, pt = r1(7.8 * s.k), rx = s.x0 + 7 + lw + 8, rw = s.x0 + CW - 7 - rx;
  const inner = Math.max(14 + linesOf(q.text, lw, pt) * lineMm(pt, 1.5), rightH);
  s.els.push(textEl({ x: s.x0 + 7, y: y + 7.5, w: lw, h: 3.5 }, t(q.label), 'lum-label', { name: `${q.name} label` }));
  s.els.push(textEl({ x: s.x0 + 7, y: y + 11, w: lw + 4, h: 6 }, t(q.name), 'lum-name', { sizePt: 13, name: q.name }));
  flow(s, q.text, s.x0 + 7, y + 7 + 14, lw, pt, `${q.name} text`);
  s.els.push(shapeEl({ x: rx - 4.1, y: y + 7, w: 0.2, h: inner }, { name: 'Rule', fill: solid('rgba(255,255,255,0.08)') }));
  draw(rx, y + 7 + (inner - rightH) / 2, rw);
  return 7 + inner + 7;
}

/**
 * Page 2, air: the seventy-eight cards. The Major Arcana with its twenty-two cards in two rows, the Minor Arcana
 * with its four suits, what a reading is, and reading with discernment.
 */
function deckPage(tx: IntroText, assets: CardAssets, k: number, air: number, leadPt?: number) {
  const d = tx.deck, s = sheet('right', INTRO_TONES.air, k, assets, null, tx.label, d.title, d.keys, 'intro-scene-1-soft');
  s.air = air;
  let y = leadPanel(s, d.lead, 45, leadPt);
  const [major, minor] = d.parts;
  // the trumps in order, 0 to X and XI to XXI: `card-0` ... `card-21`, whichever the book carries
  const perRow = 11, cgap = 1.3, numH = 3.6;
  const cardsH = (rw: number) => { const w = (rw - cgap * (perRow - 1)) / perRow; return 2 * ((w * 1392) / 792 + numH) + 2.5; };
  // the two parts of the deck, one under the other in one panel
  y = boxed(s, y, 'The two parts', (top) => {
  const majorH = splitPart(s, major, top, cardsH(CW - 14 - 58 - 8), (rx, ry, rw) => {
    const w = (rw - cgap * (perRow - 1)) / perRow, ch = (w * 1392) / 792;
    ROMAN.forEach((numeral, i) => {
      const cx = rx + (i % perRow) * (w + cgap), cy = ry + Math.floor(i / perRow) * (ch + numH + 2.5);
      const card = img(assets, `card-${i}`, { x: cx, y: cy, w, h: ch }, { fit: 'cover', radius: 0.6, border: { width: 0.25, color: '#140b08' }, name: `Card ${numeral}` });
      if (!card.length) return;
      s.els.push(...card, textEl({ x: cx - 1, y: cy + ch + 0.5, w: w + 2, h: 3 }, t(numeral), 'lum-label', { sizePt: 6, align: 'center', color: 'rgba(238,240,246,0.7)', name: `Card ${numeral} number` }));
    });
  });
  // the four suits, two by two
  const spt = r1(7.1 * k), suitH = (rw: number) => 10.5 + Math.max(...d.suits.map((q) => linesOf(q.text, (rw - 6) / 2, spt))) * lineMm(spt, 1.45);
  const rwAll = CW - 14 - 58 - 8, sh = suitH(rwAll);
  s.els.push(shapeEl({ x: s.x0 + 7, y: top + majorH - 0.1, w: CW - 14, h: 0.2 }, { name: 'Rule', fill: solid('rgba(255,255,255,0.14)') }));
  return majorH + splitPart(s, minor, top + majorH, 2 * sh + 4, (rx, ry, rw) => {
    const w = (rw - 6) / 2;
    d.suits.slice(0, 4).forEach((q, i) => {
      const cx = rx + (i % 2) * (w + 6), cy = ry + Math.floor(i / 2) * (sh + 4);
      s.els.push(...img(assets, q.sigil ?? '', { x: cx, y: cy, w: 8.5, h: 8.5 }, { name: `${q.name} sigil` }));
      s.els.push(textEl({ x: cx + 11, y: cy + 0.2, w: w - 11, h: 3.2 }, t(q.label), 'lum-label', { name: `${q.name} label` }));
      s.els.push(textEl({ x: cx + 11, y: cy + 3.4, w: w - 11, h: 5.5 }, t(q.name), 'lum-name', { sizePt: 10.5, name: q.name }));
      flow(s, q.text, cx, cy + 10.5, w, spt, `${q.name}: text`, 'lum-note', 1.45, SOFT);
    });
  });
  });
  // what a reading is, and how to read with discernment: side by side in one panel
  const pt = r1(7.8 * k), gap = 9, pw = (CW - 14 - gap) / 2;
  y = boxed(s, y, 'Reading', (y) => {
    const h = 14 + Math.max(...d.reading.map((q) => linesOf(q.text, pw, pt))) * lineMm(pt, 1.5) + 6;
    d.reading.slice(0, 2).forEach((q, i) => {
      const px = s.x0 + 7 + i * (pw + gap);
      if (i) s.els.push(shapeEl({ x: px - gap / 2 - 0.1, y: y + 7, w: 0.2, h: h - 14 }, { name: 'Rule', fill: solid('rgba(255,255,255,0.08)') }));
      heading(s, px, y + 6, pw, q.name);
      flow(s, q.text, px, y + 14, pw, pt, `${q.name}: text`);
    });
    return h;
  });
  return done(s, `${tx.label} · ${d.title}`, undefined, y);
}

/** Page 3, water: the system. Its three sources, how the trumps were matched to them, and the table of all twenty-two. */
function systemPage(tx: IntroText, assets: CardAssets, k: number, air: number) {
  const m = tx.system, s = sheet('left', INTRO_TONES.water, k, assets, 'intro-scene-2', tx.label, m.title, m.keys, 'intro-scene-2-soft');
  s.air = air;
  let y = leadPanel(s, m.lead, 45);
  y = columns(s, assets, m.sourcesTitle, m.sources, y);
  y = prosePanel(s, m.matchTitle, m.match, y);
  // the table: a column to a group, the longest group over two columns
  const cols = 4, gap = 5, colW = (CW - 14 - gap * (cols - 1)) / cols, pitch = 7.6;
  const perCol = Math.max(...m.groups.map((g) => Math.ceil(g.rows.length / (g.rows.length > 7 ? 2 : 1))));
  const h = 14 + 7 + perCol * pitch + 4;
  y = boxed(s, y, m.tableTitle, (y) => {
  heading(s, s.x0 + 7, y + 6, CW - 14, m.tableTitle);
  let col = 0;
  for (const g of m.groups) {
    const span = g.rows.length > 7 ? 2 : 1, each = Math.ceil(g.rows.length / span);
    const gx = s.x0 + 7 + col * (colW + gap);
    if (col) s.els.push(shapeEl({ x: gx - gap / 2 - 0.1, y: y + 15, w: 0.2, h: h - 15 - 6 }, { name: 'Rule', fill: solid('rgba(255,255,255,0.08)') }));
    s.els.push(textEl({ x: gx, y: y + 15, w: colW * span + gap * (span - 1), h: 3.5 }, t(g.name), 'lum-label', { name: `${g.name} label` }));
    g.rows.forEach((row, i) => {
      const cx = gx + Math.floor(i / each) * (colW + gap), ry = y + 21.5 + (i % each) * pitch;
      s.els.push(...img(assets, row.sigil, { x: cx, y: ry, w: 5.4, h: 5.4 }, { name: `${row.to} sigil` }));
      s.els.push(textEl({ x: cx + 7.2, y: ry - 0.9, w: colW - 7.2, h: 3 }, t(row.to), 'lum-label', { sizePt: 6, color: 'rgba(238,240,246,0.6)', name: `${row.to} label` }));
      s.els.push(textEl({ x: cx + 7.2, y: ry + 2.3, w: colW - 7.2, h: 4 }, t(row.card), 'lum-body', { sizePt: 7.2, name: row.card }));
    });
    if (g.note) flow(s, g.note, gx, y + 21.5 + each * pitch + 1, colW, 7, `${g.name} note`, 'lum-note', 1.45);
    col += span;
  }
  return h;
  });
  return done(s, `${tx.label} · ${m.title}`, undefined, y);
}

/** A card's spread in small, with a numbered marker on each part the list below explains. */
function miniSpread(s: Sheet, x: number, y: number, pw: number): void {
  const k = pw / 210, { el, el2 } = s.tone;
  const box = (page: 0 | 1, bx: number, by: number, bw: number, bh: number, name: string, fill = `rgba(${el2},0.09)`, stroke = `rgba(${el2},0.4)`) =>
    s.els.push(shapeEl({ x: x + page * pw + bx * k, y: y + by * k, w: bw * k, h: bh * k }, { name: `Diagram: ${name}`, fill: solid(fill), stroke: { width: 0.2, color: stroke }, radius: 0.8 }));
  const bar = (page: 0 | 1, bx: number, by: number, bw: number, bh: number, name: string) =>
    s.els.push(shapeEl({ x: x + page * pw + bx * k, y: y + by * k, w: bw * k, h: bh * k }, { name: `Diagram: ${name}`, fill: solid('rgba(238,240,246,0.45)'), radius: 0.3 }));
  for (const page of [0, 1] as const) {
    s.els.push(shapeEl({ x: x + page * pw, y, w: pw, h: 297 * k }, { name: `Diagram: ${page ? 'right' : 'left'} page`, fill: solid('rgba(255,255,255,0.045)'), stroke: { width: 0.25, color: 'rgba(255,255,255,0.28)' } }));
  }
  const rule = (page: 0 | 1, bx: number, by: number, bw: number, bh: number) =>
    s.els.push(shapeEl({ x: x + page * pw + bx * k, y: y + by * k, w: bw ? bw * k : 0.2, h: bh ? bh * k : 0.2 }, { name: 'Diagram: rule', fill: solid(`rgba(${el2},0.4)`) }));
  // left page: title, card and key, the meaning with love, work and spirit under a rule
  bar(0, 65, 17, 80, 8, 'title');
  bar(0, 50, 31, 110, 3.5, 'keywords');
  bar(0, 75, 40, 60, 3.5, 'signs');
  box(0, 25, 67.5, 62, 109, 'card', `rgba(${el},0.4)`, `rgba(${el2},0.8)`);
  box(0, 98, 67.5, 91, 109, 'key');
  box(0, 14, 182, 175, 101, 'what it means');
  rule(0, 21, 239, 161, 0);
  // right page: heading, the meaning, what it is made of, the wheel and the tree
  bar(1, 28, 17, 60, 8, 'heading');
  bar(1, 28, 30, 105, 3.5, 'attribution');
  box(1, 21, 37, 175, 64, 'the meaning');
  box(1, 21, 105, 175, 79, 'made of');
  box(1, 21, 188, 175, 95, 'wheel and tree');
  rule(1, 122, 195, 0, 81);
  const at: [0 | 1, number, number][] = [[0, 157, 21], [0, 92.5, 122], [0, 101.5, 210], [0, 101.5, 261], [1, 108.5, 69], [1, 108.5, 144.5], [1, 71.5, 235.5], [1, 159, 235.5]];
  at.forEach(([page, mx, my], i) => s.els.push(...marker(i + 1, x + page * pw + mx * k, y + my * k, el2)));
}

/** Page 4, earth: how to use the book. A spread in small, its eight parts in order, and three notes. */
function guidePage(tx: IntroText, assets: CardAssets, k: number, air: number) {
  const g = tx.guide, s = sheet('right', INTRO_TONES.earth, k, assets, null, tx.label, g.title, g.keys, 'intro-scene-2-soft');
  s.air = air;
  let y = 45;
  // the diagram, with the two-page idea beside it
  const pw = 45, dh = (297 * pw) / 210, dx = s.x0 + 7, textX = dx + 2 * pw + 8, tw = s.x0 + CW - 7 - textX, pt = r1(8.6 * k);
  const h = 15 + dh + 7;
  y = boxed(s, y, g.tourTitle, (y) => {
  heading(s, s.x0 + 7, y + 6, CW - 14, g.tourTitle);
  miniSpread(s, dx, y + 15, pw);
  let ty = y + 15;
  g.tour.forEach((q, i) => { ty += flow(s, q, textX, ty, tw, pt, `${g.tourTitle} ${i + 1}`) + 3; });
  return h;
  });
  // the parts, numbered as on the diagram: the left page's in the left column, the right page's in the right
  const colW = (CW - 14 - 7) / 2, nw = colW - 7, npt = r1(7.4 * k), half = Math.ceil(g.steps.length / 2);
  const stepH = (q: Note) => 4.9 + linesOf(q.text, nw, npt) * lineMm(npt, 1.45);
  const sides = [g.steps.slice(0, half), g.steps.slice(half)];
  // the two columns run level: a part stands beside the one across from it, and each row is as tall as its longer part
  const rows = sides[0].map((q, i) => Math.max(stepH(q), sides[1][i] ? stepH(sides[1][i]) : 0)), sgap = 3.6;
  const sh = 6 + 7 + rows.reduce((a, b) => a + b, 0) + sgap * (rows.length - 1) + 6;
  y = boxed(s, y, 'The parts of a spread', (y) => {
  sides.forEach((qs, c) => {
    const cx = s.x0 + 7 + c * (colW + 7);
    if (c) s.els.push(shapeEl({ x: cx - 3.6, y: y + 6, w: 0.2, h: sh - 12 }, { name: 'Rule', fill: solid('rgba(255,255,255,0.08)') }));
    s.els.push(textEl({ x: cx, y: y + 6, w: colW, h: 3.5 }, t(g.pages[c] ?? ''), 'lum-label', { name: `${g.pages[c]} label` }));
    let sy = y + 13;
    qs.forEach((q, i) => {
      const n = c * half + i + 1;
      s.els.push(...marker(n, cx + 2.2, sy + 2.3, s.tone.el2));
      s.els.push(textEl({ x: cx + 7, y: sy, w: nw, h: 4.6 }, t(q.name), 'lum-name', { sizePt: 9, valign: 'middle', name: `${n}. ${q.name}` }));
      flow(s, q.text, cx + 7, sy + 4.9, nw, npt, `${n}. ${q.name}: note`, 'lum-body', 1.45, SOFT);
      sy += rows[i] + sgap;
    });
  });
  return sh;
  });
  y = boxed(s, y, 'Notes', (y) => 6 + noteRow(s, g.notes, y + 6, false) + 6);
  return done(s, `${tx.label} · ${g.title}`, undefined, y);
}

/**
 * The four pages, in order: a left and a right page twice, so the cards after them still fall on spreads.
 * Each page sets its type as large as fits above the bottom margin, a little over or under the cards' own size.
 */
export function introPages(text: IntroText, assets: CardAssets): DesignPage[] {
  // the first two face each other, so the second's lead is set no larger than the first's
  let leadPt: number | undefined;
  return [whatPage, deckPage, systemPage, guidePage].map((make, i) => {
    const made = fitted((k, air) => make(text, assets, k, air, i === 1 ? leadPt : undefined), 1.15, 0.88);
    if (!i) for (const e of made.page.elements) if (e.type === 'text' && e.name === 'Lead') leadPt = e.sizePt;
    // an id that stays the same from build to build, so text changed in the designer can be found again
    made.page.id = `lum-intro-${['what', 'deck', 'system', 'guide'][i]}`;
    return made.page;
  });
}
