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
import { minorEdits } from './tarotMinor';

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
  /** `sigil` names the picture to use (e.g. `sig-venus`); otherwise element, sign, motion by position. */
  parts: { label: string; name: string; text: string; scene: string; sigil?: string }[];
  sigs: { key?: string; name: string; sigil?: string }[];
  /** Cards linked through a shared planet or sign, shown under the wheel (from the corrections file). */
  links?: CardLink[];
  /** The line beside the wheel and its key, for a card whose signs the app's connections do not spell out (from the corrections file). */
  wheel?: { html: string; key: string; title?: string };
  emCap: string;
  wheelTitle: string;
  sky: string[];
  treeTitle: string;
  treeRows: [string, string][];
  treeWhy: string;
  colors: { el: string; el2: string; pl: string };
  detail: { attribution: string; connected: { glyph: string; title: string; text: string }[] };
  /** Where the card stands on its page (the scene was painted around this box), in page mm. */
  cardBox?: { x: number; y: number; w: number; h: number };
  /** The card's entry in the app's Tarot guide. */
  guide?: { image: string[]; meaning: string[]; reversed: string; love: string; work: string; spirit: string; advice: string } | null;
}

/** A card linked to this one: `via` is the planet or sign they share, `link` how, `sigil` its picture. */
export interface CardLink { sigil: string; via: string; link: string; name: string; text: string }

/**
 * Corrections to what was captured from the app (content/lumerian/tarot/SLUG/edits.json). The app is never
 * changed: the book applies these on top. `parts` as a list replaces the columns; as an object it patches them
 * by position ({"1": {"text": "..."}}).
 */
export interface CardEdits {
  why?: string[];
  /** The card's name as printed ("Two of Wands" for the app's "2 of Wands"). */
  title?: string;
  /** The letter or number over the title ("Kn" for a Knight, where the app prints K). */
  numeral?: string;
  /** The rows beside the Tree of Life. */
  treeRows?: [string, string][];
  /** The label over the reading's title ("XIX · The Sun"). */
  head?: string;
  attribution?: string;
  upright?: string;
  /** The upright keywords (under the title, in the contents and the quick reference), and the reversed ones. */
  keys?: string[];
  reversedKeys?: string[];
  guide?: Partial<NonNullable<CardInfo['guide']>>;
  madeLabel?: string;
  parts?: CardInfo['parts'] | Record<string, Partial<CardInfo['parts'][number]>>;
  sigs?: CardInfo['sigs'];
  links?: CardLink[];
  wheel?: CardInfo['wheel'];
  treeWhy?: string;
  /** Words to change wherever the card's text has them: the fact-check's corrections. Each `was` must be found. */
  replace?: { was: string; now: string }[];
}

/** Corrections to lines that many cards share (a planet's text is printed with every card it rules). */
const SHARED_FIXES: [string, string][] = [
  // true of the alchemists' seven metals, not of every metal
  ['gold, the one metal that does not tarnish', 'gold, the metal that does not tarnish'],
  // the Moon takes about two and a quarter days to a sign
  ['changing sign every two and a half days', 'changing sign every two or three days'],
  // the seasons are the northern hemisphere's
  ['Aries opens the year at the spring equinox.', 'Aries opens the astrological year at the northern spring equinox.'],
  ['at the height of summer', 'at the height of the northern summer'],
  ['Cancer begins at the summer solstice.', 'Cancer begins at the northern summer solstice.'],
  ['Libra begins at the autumn equinox', 'Libra begins at the northern autumn equinox'],
  ['Capricorn begins at the winter solstice', 'Capricorn begins at the northern winter solstice'],
];

/** Every line of a card's text, rewritten by `fn`. */
function rewrite(info: CardInfo, fn: (s: string) => string): void {
  info.upright.text = fn(info.upright.text);
  info.reversed = { ...info.reversed, text: fn(info.reversed.text) };
  info.parts = info.parts.map((q) => ({ ...q, text: fn(q.text), scene: fn(q.scene) }));
  if (info.links) info.links = info.links.map((l) => ({ ...l, text: fn(l.text) }));
  if (info.guide) {
    const g = info.guide;
    info.guide = { ...g, image: g.image.map(fn), meaning: g.meaning.map(fn), reversed: fn(g.reversed), love: fn(g.love), work: fn(g.work), spirit: fn(g.spirit), advice: fn(g.advice) };
  }
}

/** The card as the book prints it: the corrections file applied, plus two house rules for every card. */
export function applyEdits(info: CardInfo, edits: CardEdits | null = null): CardInfo {
  // a suit card's house rules first, then the card's own corrections
  const e: CardEdits = { ...minorEdits(info), ...(edits ?? {}) };
  const out: CardInfo = { ...info, upright: { ...info.upright }, guide: info.guide ? { ...info.guide, ...e.guide } : info.guide };
  if (e.title) out.title = e.title;
  if (e.numeral) out.numeral = e.numeral;
  if (e.treeRows) out.treeRows = e.treeRows;
  if (e.upright) out.upright.text = e.upright;
  if (e.keys) { out.keys = e.keys; out.upright.words = e.keys; }
  if (e.reversedKeys) out.reversed = { ...info.reversed, words: e.reversedKeys };
  if (e.madeLabel) out.madeLabel = e.madeLabel;
  if (Array.isArray(e.parts)) out.parts = e.parts;
  else if (e.parts) { const patch = e.parts; out.parts = info.parts.map((q, i) => ({ ...q, ...patch[String(i)] })); }
  if (e.sigs) out.sigs = e.sigs;
  if (e.links) out.links = e.links;
  if (e.wheel) { out.wheel = e.wheel; if (e.wheel.title) out.wheelTitle = e.wheel.title; }
  if (e.head) out.head = e.head;
  if (e.treeWhy) out.treeWhy = e.treeWhy;
  if (e.attribution) out.detail = { ...info.detail, attribution: e.attribution };
  // the REVERSED label already says it
  if (out.guide?.reversed) out.guide.reversed = out.guide.reversed.replace(/^Reversed, (\w)/, (_, c: string) => c.toUpperCase());
  rewrite(out, (t) => SHARED_FIXES.reduce((x, [was, now]) => x.split(was).join(now), t));
  for (const r of e.replace ?? []) {
    // found, or already made: applying the corrections twice gives the same card
    let found = false;
    rewrite(out, (t) => { if (t.includes(r.now)) found = true; if (!t.includes(r.was)) return t; found = true; return t.split(r.was).join(r.now); });
    if (!found) throw new Error(`${out.title}: the correction for “${r.was}” found no such words. The card's text has changed; update its edits.json.`);
  }
  // the Sun's dates move by a day from year to year
  out.sky = info.sky.map((line) => line.replace(/each year from <b>/, 'each year from about <b>'));
  return out;
}

/** Numbered markers on the card face and what each shows (content/lumerian/tarot/SLUG/key.json). */
export interface CardKey {
  title: string;
  /** x, y: fractions of the card face where the marker sits. */
  marks: { x: number; y: number; name: string; text: string }[];
}

/** The pictures, by role. `sig-<body>` for planet sigils. */
export type CardAssets = Record<string, Asset>;

const W = 210;

// Cinzel's advance widths in thousandths of the type size: A to Z, then its small capitals a to z.
const CINZEL_UPPER = [712, 586, 760, 807, 577, 541, 798, 813, 338, 324, 657, 562, 931, 841, 838, 577, 837, 677, 475, 618, 785, 740, 982, 662, 661, 651];
const CINZEL_LOWER = [663, 570, 705, 760, 546, 523, 742, 746, 336, 309, 624, 536, 878, 779, 774, 553, 777, 627, 462, 578, 700, 663, 899, 626, 640, 608];

/** How wide a card's title sets, in mm (the `lum-title` style: Cinzel at 34 pt, tracked 0.04). A millimetre or two over, never under. */
export function titleWidth(title: string, sizePt = 34, tracking = 0.04): number {
  let em = 0;
  for (const ch of title) {
    const c = ch.charCodeAt(0);
    em += (c >= 65 && c <= 90 ? CINZEL_UPPER[c - 65] : c >= 97 && c <= 122 ? CINZEL_LOWER[c - 97] : ch === ' ' ? 250 : 650) / 1000;
  }
  return (em + tracking * Math.max(0, title.length - 1)) * sizePt * 0.352778;
}

// How far to the right a constellation's drawing reaches in its square, as a part of its width, measured on the
// app's twelve drawings. Most reach 0.93; these three stop short.
const REACH: Record<string, number> = { Cancer: 0.73, Libra: 0.75, Sagittarius: 0.89 };

/**
 * Where the constellation stands in the top corner. It keeps its full size unless the title is long enough to
 * run into it ("Knight of Pentacles" starts 35 mm in, and the drawing reaches 43): then it is made smaller
 * towards the corner until 3 mm lie between its last star and the title's first letter.
 */
export function constellationBox(info: Pick<CardInfo, 'title' | 'sigs'>): { x: number; y: number; w: number; h: number } {
  const box = { x: 2, y: 5, w: 44, h: 44 };
  const sign = info.sigs.find((q) => q.key === 'Sign')?.name ?? '';
  const left = W / 2 - titleWidth(info.title) / 2;
  const k = Math.max(0.6, Math.min(1, (left - 3 - box.x) / (box.w * (REACH[sign] ?? 0.94))));
  const side = Math.round(box.w * k * 10) / 10;
  return { x: box.x, y: box.y, w: side, h: side };
}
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
    s({ id: 'lum-label', name: 'Lumerian · Label', weight: 700, sizePt: LABEL_PT, leading: 1.4, tracking: 0.16, uppercase: true, color: gold }),
    s({ id: 'lum-keys', name: 'Lumerian · Keywords', sizePt: 11, leading: 1.3, color: 'rgba(238,240,246,0.86)', align: 'center' }),
    s({ id: 'lum-lead', name: 'Lumerian · Lead', sizePt: 8.4, leading: 1.6 }),
    s({ id: 'lum-body', name: 'Lumerian · Body', sizePt: 7.6, leading: 1.5 }),
    s({ id: 'lum-note', name: 'Lumerian · Note', sizePt: NOTE_PT, leading: 1.45, color: QUIET }),
    s({ id: 'lum-num', name: 'Lumerian · Marker number', weight: 700, sizePt: 6, leading: 1, color: '#ffffff', align: 'center' }),
    s({ id: 'lum-chip', name: 'Lumerian · Chip', sizePt: 7.4, leading: 1, color: '#f3f1ee', align: 'center' }),
  ];
  return Object.fromEntries(list.map((x) => [x.id, x]));
}

/** Rough line count for Inter at `pt` in a column `w` mm wide (average glyph 0.47 em, a little slack for wrapping). */
const SIGNS = ['Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo', 'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces'];

/** A planet card's timeless wheel line, from its connections ("Taurus Ruler: Venus", "Pisces Exalts Venus"): the signs it rules and is exalted in. */
export function planetHomes(con: { title: string }[]): { html: string; key: string } | null {
  const rules: string[] = [], exalted: string[] = [];
  let planet = '';
  for (const c of con) {
    const words = c.title.split(' ');
    if (!SIGNS.includes(words[0])) continue;
    planet = words[words.length - 1];
    (/Exalt/.test(c.title) ? exalted : rules).push(words[0]);
  }
  if (!planet) return null;
  const list = (a: string[]) => a.map((z) => `<strong>${z}</strong>`).join(a.length > 2 ? ', ' : ' and ').replace(/, (<strong>[^<]+<\/strong>)$/, ' and $1');
  const parts = [rules.length ? `rules ${list(rules)}` : '', exalted.length ? `is exalted in ${list(exalted)}` : ''].filter(Boolean);
  return {
    html: `${planet} ${parts.join(', and ')}.`,
    key: exalted.length && rules.length ? 'Signs it rules or is exalted in' : exalted.length ? 'Signs it is exalted in' : 'Signs it rules',
  };
}

export function linesOf(text: string, w: number, pt: number): number {
  const perLine = Math.max(1, Math.floor(w / (pt * 0.3528 * 0.52)));
  const words = text.replace(/<[^>]+>/g, '').split(/\s+/);
  let lines = 1, len = 0;
  for (const word of words) {
    if (len && len + 1 + word.length > perLine) { lines++; len = word.length; } else len += (len ? 1 : 0) + word.length;
  }
  return lines;
}
export const lineMm = (pt: number, leading: number) => pt * 0.3528 * leading;

/**
 * Inter's own letter widths (regular, 1000 to the em, from space to ~). The estimate above (`linesOf`) allows every
 * letter the same width, which is safe but leaves gaps; this counts the lines a text really takes.
 */
const INTER = [281, 288, 466, 633, 642, 982, 644, 300, 365, 365, 501, 662, 288, 460, 288, 360, 631, 407, 610, 618, 646, 593, 620, 566, 619, 620, 288, 302, 662, 662, 662, 511, 966, 690, 654, 730, 722, 601, 590, 746, 743, 269, 571, 672, 565, 903, 753, 765, 639, 765, 644, 642, 646, 744, 690, 985, 682, 679, 629, 365, 360, 365, 471, 456, 323, 562, 612, 571, 612, 583, 370, 613, 591, 242, 242, 549, 242, 876, 591, 600, 612, 612, 376, 528, 327, 591, 562, 818, 546, 562, 552, 426, 333, 426, 662];
const INTER_MORE: Record<string, number> = { '’': 261, '‘': 261, '“': 440, '”': 440, '–': 500, '—': 1000, '·': 288, '°': 456 };
const interMm = (s: string, pt: number) => ([...s].reduce((a, c) => a + (INTER_MORE[c] ?? INTER[c.charCodeAt(0) - 32] ?? 620), 0) / 1000) * pt * 0.3528;
/** Lines a run of Inter takes in a column `w` wide, by its letters' widths. Kerning and a break at a hyphen can only make the real lines fewer. */
export function interLines(text: string, w: number, pt: number): number {
  let lines = 1, used = 0;
  const space = interMm(' ', pt);
  for (const word of text.split(/\s+/)) {
    const ww = interMm(word, pt);
    if (used && used + space + ww > w) { lines++; used = ww; } else used += (used ? space : 0) + ww;
  }
  return lines;
}

/** The lines a card's text takes: by Inter's letter widths, tags left out, with a little width in hand for words set in bold. */
const fitLines = (text: string, w: number, pt: number) => interLines(text.replace(/<[^>]+>/g, '').trim(), w * 0.985, pt);
/** The smallest sizes on a card's spread: its notes and its small capital labels. Body text steps down no further than the notes. */
const NOTE_PT = 7, LABEL_PT = 6;
/** Where the last panels of both pages of a card's spread end, in mm from the top of the page. */
const FOOT = 283;
const labelW = (s: string) => s.length * LABEL_PT * 0.3528 * 0.78;
/** The lines a label takes in a box `w` wide (its capitals are spaced out: allow 0.84 em a letter). */
const labelLines = (s: string, w: number) => Math.max(1, Math.ceil((s.length * LABEL_PT * 0.3528 * 0.84) / w));
const LABEL_LINE = LABEL_PT * 0.3528 * 1.4;


/** Width of a keyword chip, as the app draws them: padded pill around the word. */
export const chipW = (word: string, pt = 7.4) => word.length * pt * 0.3528 * 0.55 + 5.4;

/** The tarot spread: an opening page so the spread falls on a left and a right page, then the card's two pages. */
export function tarotSpreadBook(
  /** `slug` (the card's folder, e.g. `major-04`) gives its two pages ids that stay the same from build to build. */
  cards: { slug?: string; info: CardInfo; assets: CardAssets; key?: CardKey | null; edits?: CardEdits | null }[],
  meta: Partial<Book['meta']> = {},
  /** Pages that go between the opening page and the first card (the introduction), with their pictures. An even number keeps each card on a left and a right page. */
  front: { pages: DesignPage[]; assets: CardAssets; /** Pages that go before a card, by the card's place in `cards` (a section's title spread). */ before?: Record<number, DesignPage[]>; /** Pages that follow the last card (the spreads chapter). */ after?: DesignPage[] } | null = null,
): Book {
  const el2 = cards[0]?.info.colors.el2 ?? '255,190,96';
  const book = newBook({
    meta: { title: 'Lumerian Tarot', subtitle: 'The Major Arcana', author: 'Lumerian', publisher: '', year: String(new Date().getFullYear()), isbn: '', ...meta },
  });
  book.styles = { ...book.styles, ...lumerianStyles(el2) };
  book.cover = { ...book.cover, background: solid('#05060a') };
  book.pages.push(opener(el2, book.meta.subtitle, front?.assets));
  if (front) {
    for (const a of Object.values(front.assets)) book.assets[a.id] = a;
    book.pages.push(...front.pages);
  }
  for (const [i, c] of cards.entries()) {
    book.pages.push(...(front?.before?.[i] ?? []));
    for (const a of Object.values(c.assets)) book.assets[a.id] = a;
    const info = applyEdits(c.info, c.edits ?? null);
    const pair = [heroPage(info, c.assets, c.key ?? null), readingPage(info, c.assets)];
    if (c.slug) { pair[0].id = `lum-${c.slug}-card`; pair[1].id = `lum-${c.slug}-reading`; }
    book.pages.push(...pair);
  }
  book.pages.push(...(front?.after ?? []));
  return book;
}

/**
 * The title page. With the opening pages' pictures it is painted with the cover's scene, the half that lies under
 * the cover's front board, so the book opens on the picture it was closed on; without them it is plain.
 */
function opener(el2: string, subtitle: string, assets: CardAssets = {}): DesignPage {
  const gold = `rgb(${el2})`;
  const scene = ['suits-scene', 'contents-scene'].find((k) => assets[k]), shade = assets['shade-large'] ? 'shade-large' : 'shade';
  const top = scene ? 190 : 126, pt = scene ? 84 : 48;
  return designPage({
    id: 'lum-opener',
    name: 'Tarot',
    role: 'half-title',
    matter: 'front',
    background: solid('#05060a'),
    elements: [
      // the scene is two pages wide and turned, as on the cover: this page shows its right half
      ...(scene ? img(assets, scene, { x: -216, y: -3, w: 432, h: 303 }, { fit: 'cover', flipX: true, locked: true, name: 'Scene (the cover\u2019s)' }) : []),
      ...(scene ? [top - 20, top + 6].flatMap((y) => img(assets, shade, { x: -6, y: y - 12, w: 222, h: 74 }, { name: 'Title shade' })) : []),
      textEl({ x: 30, y: top - 9, w: 150, h: 5 }, '<p>Lumerian</p>', 'lum-label', { align: 'center', sizePt: scene ? 9 : 7, color: gold }),
      textEl({ x: 28, y: top, w: 154, h: scene ? 36 : 22 }, '<p>Tarot</p>', 'lum-title', { sizePt: pt, valign: 'middle' }),
      textEl({ x: 30, y: top + (scene ? 40 : 24), w: 150, h: 8 }, `<p>${escapeHtml(subtitle)}</p>`, 'lum-panel', { align: 'center', sizePt: scene ? 15 : 12, color: scene ? gold : 'rgba(238,240,246,0.78)' }),
    ],
  });
}

const p = (html: string) => `<p>${html}</p>`;
const t = (s: string) => p(escapeHtml(s));

/** The app's glass panel: dark, a hairline edge and a gold line along the top. */
export function panel(x: number, y: number, w: number, h: number, el2: string, pl: string, name: string): Element[] {
  return [
    shapeEl({ x, y, w, h }, { name, fill: solid('rgba(6,7,11,0.78)'), stroke: { width: 0.25, color: 'rgba(255,255,255,0.09)' }, radius: 5 }),
    // the app's top edge: fades in, runs from the card's element colour to its planet or sign colour, fades out
    // (transparent, el2, pl, transparent: three even parts, each fading within its own colour)
    ...edge(x + 6, y - 0.12, w - 12, el2, pl, name),
  ];
}

/**
 * The scene as it shows through glass: softened, so its colour comes through a panel and its line drawings
 * (a throne's outline, an arch, a row of sprouts) do not run behind the words. It is a piece of the softened
 * scene (scene-soft.jpg, made by soften-scene.py) set exactly where the scene itself lies under `box`.
 * The scene is on the left page and runs under both: `page` says which page `box` is on. `soft` names the
 * softened picture where the page stands on another scene than a card's own (the spreads chapter).
 */
export function glass(assets: CardAssets, box: { x: number; y: number; w: number; h: number }, radius: number, name: string, page: 'left' | 'right', opacity = 1, soft = 'scene-soft'): Element[] {
  const a = assets[soft];
  if (!a) return [];
  const sw = 426, sh = (sw * a.h) / a.w, ox = page === 'left' ? -3 : -3 - W, oy = -3 - (sh - 303) / 2;
  // imagePlacement: the picture is `zoom` times the size that just covers its frame, and pan moves it across the overflow
  const zoom = sw / Math.max(box.w, (box.h * a.w) / a.h);
  const panX = (2 * (ox - box.x)) / (box.w - sw) - 1, panY = (2 * (oy - box.y)) / (box.h - sh) - 1;
  return [imageEl(box, { assetId: a.id, fit: 'cover', zoom, panX, panY, radius, opacity, locked: true, name })];
}

/** Labels take the book's shared style, but each card's labels are set in that card's own gold. */
export function ownGold(els: Element[], el2: string): Element[] {
  return els.map((e) => (e.type === 'text' && e.styleId === 'lum-label' && !e.color ? { ...e, color: `rgb(${el2})` } : e));
}

function edge(x: number, y: number, w: number, el2: string, pl: string, name: string): Element[] {
  const third = w / 3, line = (dx: number, from: string, to: string) =>
    shapeEl({ x: x + dx, y, w: third + 0.05, h: 0.3 }, { name: `${name} edge`, fill: { type: 'linear', angle: 90, from, to } });
  return [line(0, `rgba(${el2},0)`, `rgba(${el2},0.9)`), line(third, `rgba(${el2},0.9)`, `rgba(${pl},0.7)`), line(2 * third, `rgba(${pl},0.7)`, `rgba(${pl},0)`)];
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
  const w = labelW(label) + 6;
  return [
    shapeEl({ x, y, w, h: 5 }, { name: `${label} pill`, fill: solid(`rgba(${el},0.3)`), stroke: { width: 0.25, color: `rgba(${el2},0.55)` }, radius: 2.5 }),
    textEl({ x, y, w, h: 5 }, t(label), 'lum-label', { color: '#ffffff', align: 'center', valign: 'middle', name: `${label} pill text` }),
  ];
}

export function img(assets: CardAssets, key: string, box: { x: number; y: number; w: number; h: number }, init: Partial<ImageElement> = {}): Element[] {
  const a = assets[key];
  if (!a) return [];
  return [imageEl(box, { assetId: a.id, fit: 'contain', name: a.name, ...init })];
}

/** A numbered marker, as on the card and in its key. */
export function marker(n: number, cx: number, cy: number, el2: string, d = 4.4): Element[] {
  return [
    shapeEl({ x: cx - d / 2, y: cy - d / 2, w: d, h: d }, { name: `Marker ${n}`, shape: 'ellipse', fill: solid('rgba(12,6,4,0.88)'), stroke: { width: 0.35, color: `rgb(${el2})` } }),
    textEl({ x: cx - d / 2, y: cy - d / 2, w: d, h: d }, t(String(n)), 'lum-num', { valign: 'middle', name: `Marker ${n} number` }),
  ];
}

/**
 * The card page: title and keywords, the card's signs in a line, the card in its throne with numbered
 * markers on its symbols and their key beside it, then what the card means and how it reads in love,
 * work and spirit, from the app's Tarot guide.
 */
export function heroPage(info: CardInfo, assets: CardAssets, key: CardKey | null = null): DesignPage {
  const { el2, pl } = info.colors;
  const card = info.cardBox ?? { x: 25, y: 67.5, w: 62, h: (62 * 1392) / 792 };
  const x0 = 14, cw = 175; // mirrors the reading page: 14 mm outside, 21 mm from the spine
  const els: Element[] = [
    // the scene, across both pages: it is painted around the card's place on this page
    ...img(assets, 'scene', { x: -3, y: -3, w: 426, h: 303 }, { fit: 'cover', locked: true, name: 'Scene (both pages)' }),
    // a sign card's constellation, or a planet card's planet, in the top corner as the app shows it beside the card
    ...(assets.constellation ? img(assets, 'constellation', constellationBox(info), { name: 'Constellation' }) : img(assets, 'planet', { x: 6, y: 6, w: 38, h: 38 }, { name: 'Planet' })),
    // a soft shade under the title block, so the words hold up on a bright scene (the Hierophant's light falls right here)
    ...img(assets, 'shade', { x: 15, y: 2.5, w: 180, h: 60 }, { name: 'Title shade' }),
    textEl({ x: 40, y: 12.5, w: 130, h: 4.5 }, t(info.numeral), 'lum-label', { align: 'center', sizePt: 8, name: 'Numeral' }),
    textEl({ x: 28, y: 17, w: 154, h: 14 }, t(info.title), 'lum-title', { name: 'Title' }),
    textEl({ x: 28, y: 31.5, w: 154, h: 6.5 }, p(info.keys.map(escapeHtml).join(' &nbsp;·&nbsp; ')), 'lum-keys', { name: 'Keywords' }),
  ];

  const pane = (x: number, y: number, w: number, h: number, name: string) => [...glass(assets, { x, y, w, h }, 5, `${name} glass`, 'left'), ...panel(x, y, w, h, el2, pl, name)];

  // the card's signs, small and in a line under the keywords
  const sigKeys = ['sig-element', 'sig-sign', 'sig-mode'];
  const sigs = info.sigs.slice(0, 4);
  const nameW = (n: string) => n.length * 8.5 * 0.3528 * 0.78 + 1;
  const itemW = sigs.map((q) => 6.5 + 1.8 + nameW(q.name));
  const sigW = itemW.reduce((a, b) => a + b, 0) + 9 * (sigs.length - 1);
  let sx = W / 2 - sigW / 2;
  // The scene softened behind the line of signs, feathered at its edge in three steps: the signs are small and
  // fine, and a drawing in the scene must not cross them (a throne's step or a ray of light runs right here). It
  // lies on the scene and under everything else. The title above is large enough to hold its own. The two
  // drawings that crossed the title block itself, a Page's ray and a King's crown, are taken out of those
  // scenes by scripts/lumerian/retouch-scene.py.
  if (sigs.length) els.splice(1, 0, ...[[4, 0.35], [2, 0.5], [0, 1]].flatMap(([d, o]) => glass(assets, { x: sx - 11 - d, y: 38 - d, w: sigW + 22 + 2 * d, h: 10.5 + 2 * d }, 5.25 + d, 'Signs glass', 'left', o)));
  sigs.forEach((q, i) => {
    els.push(...img(assets, q.sigil ?? sigKeys[i], { x: sx, y: 40, w: 6.5, h: 6.5 }, { name: `${q.name} sigil` }));
    els.push(textEl({ x: sx + 8.3, y: 40, w: nameW(q.name) + 3, h: 6.5 }, t(q.name), 'lum-name', { sizePt: 8.5, valign: 'middle', name: q.key ? `${q.key}: ${q.name}` : `${q.name} name` }));
    sx += itemW[i] + 9;
  });

  // the card, and a marker on each symbol the key explains
  els.push(...img(assets, 'card', card, { fit: 'cover', radius: 2.4, border: { width: 0.7, color: '#140b08' }, name: 'Card' }));
  const marks = key?.marks ?? [];
  marks.forEach((m, i) => els.push(...marker(i + 1, card.x + m.x * card.w, card.y + m.y * card.h, el2)));

  // the key, on the app's glass beside the card
  if (marks.length) {
    const kx = card.x + card.w + 20, kw = x0 + cw - kx, ky = card.y - 14, kh = card.h + 14;
    els.push(...pane(kx, ky, kw, kh, key!.title));
    els.push(textEl({ x: kx + 6, y: ky + 6, w: kw - 12, h: 6 }, t(key!.title), 'lum-panel', { name: 'Key title' }));
    const noteW = kw - 12 - 7;
    const pt = 7.2, lead = 1.45;
    const room = kh - 16 - 5;
    const need = marks.reduce((a, m) => a + 4.6 + linesOf(m.text, noteW, pt) * lineMm(pt, lead), 0);
    const gap = Math.max(2, Math.min(8, (room - need) / Math.max(1, marks.length - 1)));
    let iy = ky + 16;
    marks.forEach((m, i) => {
      els.push(...marker(i + 1, kx + 6 + 2.2, iy + 2.1, el2));
      els.push(textEl({ x: kx + 6 + 7, y: iy, w: noteW, h: 4.6 }, t(m.name), 'lum-name', { sizePt: 9, valign: 'middle', name: `${i + 1}. ${m.name}` }));
      const nh = linesOf(m.text, noteW, pt) * lineMm(pt, lead);
      els.push(textEl({ x: kx + 6 + 7, y: iy + 4.9, w: noteW, h: nh + lineMm(pt, lead) }, t(m.text), 'lum-body', { sizePt: pt, name: `${i + 1}. ${m.name}: note` }));
      iy += 4.6 + nh + gap;
    });
  }

  // what it means (the guide's two paragraphs, side by side), then love, work and spirit as three small tiles.
  // A long guide entry steps the type down a little until both fit above the bottom margin.
  const g = info.guide;
  const top = card.y + card.h + 5.5;
  const paras = g?.meaning?.slice(0, 2) ?? [];
  const tiles: [string, string][] = g ? ([['Love', g.love], ['Work', g.work], ['Spirit', g.spirit]].filter(([, v]) => v) as [string, string][]) : [];
  const colW = (cw - 14 - 7) / 2, tw = tiles.length ? (cw - 4 * (tiles.length - 1)) / tiles.length : 0;
  // the tiles' notes keep their size; a long entry steps the paragraphs down, no further than the notes
  const measure = (k: number) => {
    const pt = Math.max(NOTE_PT, Math.round(7.6 * k * 10) / 10), tpt = NOTE_PT;
    const bodyH = paras.length ? Math.max(...paras.map((q) => fitLines(q, colW, pt))) * lineMm(pt, 1.5) : 0;
    const textH = tiles.length ? Math.max(...tiles.map(([, v]) => fitLines(v, tw - 12, tpt))) * lineMm(tpt, 1.45) : 0;
    const mh = paras.length ? 13.5 + bodyH + 5 : 0, th = tiles.length ? 12.5 + textH + 4.5 : 0;
    return { pt, tpt, bodyH, textH, mh, th, bottom: top + (mh ? mh + 4 : 0) + th };
  };
  const fit = [1, 0.96, 0.92].map(measure).find((m) => m.bottom <= 287) ?? measure(0.92);
  // The page ends level with the facing page, whose panels end at FOOT. A short entry's panels take the room
  // left over (their words sit a little lower, most of the room below them); a long one gives up a little padding.
  const slack = FOOT - fit.bottom, grow = Math.max(0, slack), f = Math.min(1, Math.max(0, -slack) / 5);
  const gm = paras.length ? grow * (tiles.length ? 0.55 : 1) : 0, gt = tiles.length ? grow - gm : 0;
  let y = top;
  if (paras.length) {
    const { pt, bodyH } = fit, mh = fit.mh + gm - 2.6 * f, ty = 13.5 + gm * 0.4 - 1.2 * f;
    els.push(...pane(x0, y, cw, mh, 'What it means'));
    els.push(textEl({ x: x0 + 7, y: y + 6, w: 100, h: 6 }, t('What it means'), 'lum-panel', { name: 'What it means title' }));
    paras.forEach((q, i) => els.push(textEl({ x: x0 + 7 + i * (colW + 7), y: y + ty, w: colW, h: bodyH + lineMm(pt, 1.5) * 0.6 }, t(q), 'lum-body', { sizePt: pt === 7.6 ? undefined : pt, name: `What it means ${i + 1}` })));
    y += mh + 4;
  }
  if (tiles.length) {
    // a taller tile keeps its name and words together, in its middle
    const { tpt, textH } = fit, th = fit.th + gt - 2.4 * f, up = gt * 0.5, ty = 12.5 + up - 1.1 * f;
    tiles.forEach(([name, v], i) => {
      const tx = x0 + i * (tw + 4);
      els.push(...pane(tx, y, tw, th, name));
      els.push(textEl({ x: tx + 6, y: y + 5.5 + up, w: tw - 12, h: 5.5 }, t(name), 'lum-name', { sizePt: 10.5, name }));
      els.push(textEl({ x: tx + 6, y: y + ty, w: tw - 12, h: textH + lineMm(tpt, 1.45) * 0.6 }, t(v), 'lum-note', { color: 'rgba(238,240,246,0.82)', name: `${name}: text` }));
    });
  }
  return designPage({ name: `${info.title} · card`, tocTitle: info.title, background: solid('#1a0604'), elements: ownGold(els, el2) });
}

/**
 * The reading page. A card with a lot to say (a planet with long notes, three linked cards) steps its type down
 * a little, as the card page does, until the wheel and the tree fit above the bottom margin.
 */
export function readingPage(info: CardInfo, assets: CardAssets): DesignPage {
  let made = layoutReading(info, assets, 1);
  for (const sc of [0.96, 0.92]) {
    if (made.fits) break;
    made = layoutReading(info, assets, sc);
  }
  return made.page;
}

function layoutReading(info: CardInfo, assets: CardAssets, sc: number): { page: DesignPage; fits: boolean } {
  const { el, el2, pl } = info.colors;
  // body, note and tree-note sizes at this step; at full size the text keeps its style's own size
  const r1 = (pt: number) => Math.round(pt * sc * 10) / 10;
  // the notes keep their size at every step, and nothing steps down below them
  const bpt = Math.max(NOTE_PT, r1(7.6)), npt0 = NOTE_PT, wpt = Math.max(NOTE_PT, r1(7.2));
  const sz = (pt: number): { sizePt?: number } => (sc === 1 ? {} : { sizePt: pt });
  const x0 = 21, cw = 175;
  const els: Element[] = [];
  const pane = (x: number, y: number, w: number, h: number, name: string) => [...glass(assets, { x, y, w, h }, 5, `${name} glass`, 'right'), ...panel(x, y, w, h, el2, pl, name)];

  // ---- heading ----
  els.push(textEl({ x: x0 + 7, y: 15.5, w: 150, h: 4 }, t(info.head), 'lum-label', { sizePt: 6.4, name: 'Heading label' }));
  els.push(textEl({ x: x0 + 7, y: 20.5, w: 150, h: 12 }, t(info.title), 'lum-h', { name: 'Heading' }));
  if (info.detail.attribution) els.push(textEl({ x: x0 + 7, y: 33, w: 150, h: 8 }, t(info.detail.attribution), 'lum-note', { sizePt: 7.8, color: 'rgba(238,240,246,0.78)', name: 'Attribution' }));

  // ---- the meaning: upright, then reversed in the guide's fuller words ----
  // the meaning panel starts under the attribution line (one or two lines)
  let y = info.detail.attribution ? 33 + fitLines(info.detail.attribution, 150, 7.8) * lineMm(7.8, 1.45) + 3.5 : 40;
  const fullW = cw - 14, lpt = bpt;
  // Upright's keywords are already under the title on the facing page, so only Reversed carries chips here.
  // A side without chips sets its words beside its label, in a gutter as wide as the widest label.
  const sides: [string, { words: string[]; text: string }][] = [
    ['Upright', { words: [], text: info.upright.text }],
    ['Reversed', { words: info.reversed.words, text: info.guide?.reversed || info.reversed.text }],
  ];
  if (info.guide?.advice) sides.push(['Advice', { words: [], text: info.guide.advice }]);
  const lm = lineMm(lpt, 1.6), gut = labelW('Reversed') + 6 + 4;
  const blockH = ([, q]: (typeof sides)[number]) => (q.words.length ? 9.2 + fitLines(q.text, fullW, lpt) * lm : Math.max(5.6, fitLines(q.text, fullW - gut, lpt) * lm));
  const meanH = 14 + sides.reduce((a, q) => a + blockH(q), 0) + 4 * (sides.length - 1) + 4;
  els.push(...pane(x0, y, cw, meanH, 'The meaning'));
  els.push(textEl({ x: x0 + 7, y: y + 6, w: 100, h: 6 }, t('The meaning'), 'lum-panel', { name: 'The meaning title' }));
  let my = y + 14;
  for (const side of sides) {
    const [label, q] = side;
    els.push(...sidePill(label, x0 + 7, my + 0.6, el, el2));
    if (q.words.length) {
      const pw0 = labelW(label) + 6;
      els.push(...chips(q.words, x0 + 7 + pw0 + 3, my, el, el2));
      const lh = fitLines(q.text, fullW, lpt) * lm;
      els.push(textEl({ x: x0 + 7, y: my + 9.2, w: fullW, h: lh + lm }, t(q.text), 'lum-lead', { sizePt: lpt, name: `${label} meaning` }));
    } else {
      const lh = fitLines(q.text, fullW - gut, lpt) * lm;
      els.push(textEl({ x: x0 + 7 + gut, y: my + 0.85, w: fullW - gut, h: lh + lm }, t(q.text), 'lum-lead', { sizePt: lpt, name: `${label} meaning` }));
    }
    my += blockH(side) + 4;
  }
  y += meanH + 4;

  // ---- what it is made of: three columns, sigil, label, name, words, and what it brings to the scene ----
  // one to three columns: an Ace has two (its element and that element's signs)
  const parts = info.parts.slice(0, 3);
  const pw = (cw - 14 - (parts.length - 1) * 6) / Math.max(1, parts.length);
  const bodyH = (s: string) => fitLines(s, pw, bpt) * lineMm(bpt, 1.5);
  const noteH = (s: string) => (s ? (fitLines(s, pw, npt0) + 0.6) * lineMm(npt0, 1.45) : 0);
  const colH = Math.max(...parts.map((q) => 14 + bodyH(q.text) + noteH(q.scene)));
  const madeH = 7 + 8 + colH + 6;
  els.push(...pane(x0, y, cw, madeH, 'What it is made of'));
  els.push(textEl({ x: x0 + 7, y: y + 6, w: 110, h: 6 }, t('What it is made of'), 'lum-panel', { name: 'Made of title' }));
  els.push(textEl({ x: x0 + cw - 107, y: y + 7, w: 100, h: 4 }, t(info.madeLabel), 'lum-label', { align: 'right', name: 'Made of label' }));
  const sigKey = ['sig-element', 'sig-sign', 'sig-mode'];
  parts.forEach((q, i) => {
    const cx = x0 + 7 + i * (pw + 6), cy = y + 15;
    if (i) els.push(shapeEl({ x: cx - 3.1, y: cy, w: 0.2, h: colH }, { name: 'Rule', fill: solid('rgba(255,255,255,0.08)') }));
    els.push(...img(assets, q.sigil ?? sigKey[i], { x: cx, y: cy, w: 11, h: 11 }, { name: `${q.name} sigil` }));
    // the label may run a little way into the gap between columns (the rule stands in its middle)
    els.push(textEl({ x: cx + 12.8, y: cy + 1.2, w: pw - 12.8 + 2.5, h: 3.5 }, t(q.label), 'lum-label', { name: `${q.name} label` }));
    els.push(textEl({ x: cx + 13.5, y: cy + 4.8, w: pw - 13.5, h: 6 }, t(q.name), 'lum-name', { name: q.name }));
    const bh = bodyH(q.text);
    els.push(textEl({ x: cx, y: cy + 14, w: pw, h: bh + lineMm(bpt, 1.5) * 0.4 }, t(q.text), 'lum-body', { ...sz(bpt), name: `${q.name} text` }));
    if (q.scene) els.push(textEl({ x: cx, y: cy + 14 + bh + 1.5, w: pw, h: noteH(q.scene) }, t(q.scene), 'lum-note', { name: `${q.name} in the scene` }));
  });
  y += madeH + 4;

  // ---- bottom row: the wheel with how the card is connected, and the Tree of Life ----
  const rowH = FOOT - y;
  const ww = 100, tw = cw - ww - 4;
  els.push(...pane(x0, y, ww, rowH, info.wheelTitle));
  els.push(textEl({ x: x0 + 7, y: y + 6, w: ww - 14, h: 6 }, t(info.wheelTitle), 'lum-panel', { name: 'Wheel title' }));
  // the connections below the dial need their room first; the dial takes what is left
  // linked cards from the corrections file, or else the app's own connections ("Mars Rules Aries")
  const items: CardLink[] = info.links ?? info.detail.connected.map((c) => {
    const [body, ...rest] = c.title.split(' ');
    return { sigil: `sig-${body.toLowerCase()}`, via: rest.join(' ').replace(/:$/, ''), link: '', name: body, text: c.text };
  });
  const shown = items.slice(0, 3), n = shown.length, gap = n > 2 ? 3.5 : 5;
  const iw = n ? (ww - 14 - gap * (n - 1)) / n : 0, sg = n > 2 ? 6.5 : 7.5, npt = n > 2 ? 7.2 : 9;
  const conNoteH = (s: string) => (fitLines(s, iw, npt0) + 0.5) * lineMm(npt0, 1.45);
  // Cinzel's small capitals run wider than Inter, so measure the name against a narrower column
  // (0.72: "Wheel of Fortune", "Knight of Wands" and "Queen of Swords" take two lines in a column of three)
  const nameH = Math.max(1, ...shown.map((q) => linesOf(q.name, iw * 0.72, npt))) * lineMm(npt, 1.2);
  // a long link line ("exalted in Capricorn") takes two lines, and the names start below it
  const linkW = iw - sg - 2, headH = Math.max(sg, ...shown.map((q) => (q.link ? 3.6 + labelLines(q.link, linkW) * LABEL_LINE : 0)));
  const conH = n ? 4 + 5 + headH + 1.5 + nameH + 1.2 + Math.max(...shown.map((q) => conNoteH(q.text))) : 0;
  const dialRoom = rowH - 14 - 4 - conH - 2;
  const dial = Math.max(24, Math.min(52, dialRoom));
  els.push(...img(assets, 'dial', { x: x0 + 6, y: y + 14, w: dial, h: dial }, { name: 'Sign on the wheel' }));
  // the timeless lines only: where today's planets are would date the page
  const sun = info.sky.find((s) => /Sun crosses/.test(s)) ?? '';
  const homes = info.wheel ?? planetHomes(info.detail.connected);
  const line = sun ? sun.replace(/<b>/g, '<strong>').replace(/<\/b>/g, '</strong>') : homes?.html ?? '';
  const keyText = sun ? 'The card’s degrees' : homes?.key ?? '';
  const rx = x0 + 6 + dial + 4, rw = ww - (rx - x0) - 7;
  if (line) {
    const html = line;
    const sh = fitLines(html, rw * 0.97, bpt) * lineMm(bpt, 1.5), keyH = labelLines(keyText, rw - 4.6) * LABEL_LINE;
    const sy = y + 14 + dial / 2 - (sh + 3 + keyH) / 2;
    els.push(textEl({ x: rx, y: sy, w: rw, h: sh + lineMm(bpt, 1.5) }, p(html), 'lum-body', { ...sz(bpt), name: sun ? 'Sun crosses' : 'Signs on the wheel' }));
    els.push(shapeEl({ x: rx, y: sy + sh + 3, w: 3.4, h: 1.6 }, { name: 'Key swatch', fill: solid(`rgba(${el2},0.6)`), radius: 0.4 }));
    els.push(textEl({ x: rx + 4.6, y: sy + sh + 2.4, w: rw - 4.6, h: keyH + 0.6 }, t(keyText), 'lum-label', { color: 'rgba(238,240,246,0.7)', name: 'Key' }));
  }
  if (n) {
    const cy = y + 14 + dial + 4;
    els.push(shapeEl({ x: x0 + 7, y: cy - 2.2, w: ww - 14, h: 0.2 }, { name: 'Rule', fill: solid('rgba(255,255,255,0.08)') }));
    els.push(textEl({ x: x0 + 7, y: cy, w: ww - 14, h: 3.5 }, t('How it is connected'), 'lum-label', { name: 'Connected label' }));
    shown.forEach((q, i) => {
      const ix = x0 + 7 + i * (iw + gap), iy = cy + 5, lx = ix + sg + 2;
      if (i) els.push(shapeEl({ x: ix - gap / 2 - 0.1, y: iy, w: 0.2, h: y + rowH - iy - 5 }, { name: 'Rule', fill: solid('rgba(255,255,255,0.08)') }));
      els.push(...img(assets, q.sigil, { x: ix, y: iy, w: sg, h: sg }, { name: `${q.name} sigil` }));
      els.push(textEl({ x: lx, y: iy + (q.link ? 0.4 : 2), w: iw - (lx - ix), h: 3 }, t(q.via), 'lum-label', { name: `${q.name} via` }));
      if (q.link) els.push(textEl({ x: lx, y: iy + 3.6, w: linkW, h: labelLines(q.link, linkW) * LABEL_LINE + 0.4 }, t(q.link), 'lum-label', { color: 'rgba(238,240,246,0.6)', name: `${q.name} link` }));
      els.push(textEl({ x: ix, y: iy + headH + 1.5, w: iw, h: nameH + lineMm(npt, 1.2) * 0.4 }, t(q.name), 'lum-name', { sizePt: npt, name: q.name }));
      els.push(textEl({ x: ix, y: iy + headH + 1.5 + nameH + 1.2, w: iw, h: conNoteH(q.text) }, t(q.text), 'lum-note', { color: 'rgba(238,240,246,0.8)', name: `${q.name} connection` }));
    });
  }

  const tx = x0 + ww + 4;
  els.push(...pane(tx, y, tw, rowH, info.treeTitle));
  els.push(textEl({ x: tx + 7, y: y + 6, w: tw - 14, h: 6 }, t(info.treeTitle), 'lum-panel', { name: 'Tree title' }));
  const whyH = fitLines(info.treeWhy, tw - 14, wpt) * lineMm(wpt, 1.5);
  // the path's rows sit beside the tree; a long old title can run below it, so the "why" starts under whichever ends
  // lower, and the tree shrinks (giving the rows more width) until the "why" fits the panel
  const vh = (v: string, qw: number) => fitLines(v, qw, bpt) * lineMm(bpt, 1.5);
  const layout = (treeH: number) => {
    const treeW = (treeH * 955) / 1655, qx = tx + 6 + treeW + 4, qw = tw - (qx - tx) - 6;
    const rowsEnd = info.treeRows.reduce((qy, [, v]) => qy + 3.6 + vh(v, qw) + 5, y + 16) - 5;
    return { treeH, treeW, qx, qw, whyY: Math.max(y + 14 + treeH, rowsEnd) + 4 };
  };
  let L = layout(Math.max(26, Math.min(58, rowH - 14 - 8 - whyH)));
  while (L.treeH > 26 && L.whyY + whyH > y + rowH - 4.5) L = layout(Math.max(26, L.treeH - 2));
  const { treeH, treeW, qx, qw, whyY } = L;
  els.push(...img(assets, 'tree', { x: tx + 6, y: y + 14, w: treeW, h: treeH }, { name: 'Tree of Life' }));
  let qy = y + 16;
  info.treeRows.forEach(([k, v], i) => {
    if (i) { els.push(shapeEl({ x: qx, y: qy - 2, w: qw, h: 0.2 }, { name: 'Rule', fill: solid('rgba(255,255,255,0.08)') })); }
    els.push(textEl({ x: qx, y: qy, w: qw, h: 3 }, t(k), 'lum-label', { color: 'rgba(238,240,246,0.55)', name: `${k} label` }));
    const h = vh(v, qw);
    els.push(textEl({ x: qx, y: qy + 3.6, w: qw, h: h + lineMm(bpt, 1.5) }, t(v), 'lum-body', { ...sz(bpt), name: k }));
    qy += 3.6 + h + 5;
  });
  els.push(textEl({ x: tx + 7, y: whyY, w: tw - 14, h: y + rowH - whyY - 3 }, t(info.treeWhy), 'lum-body', { sizePt: wpt, name: 'Why this path' }));

  const page = designPage({ name: `${info.title} · reading`, background: solid('#1a0604'), elements: ownGold(els, el2) });
  // the heights above are counted by the letters' widths: the dial needs 24 mm above the linked cards, and the
  // tree's note must end inside its panel
  return { page, fits: (!n || dialRoom >= 24) && whyY + whyH <= y + rowH - 4.5 };
}
