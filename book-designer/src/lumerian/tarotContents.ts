/**
 * The tarot book's opening pages and its assembly: the credits and the contents (one spread, after the title
 * page), the suits' contents (a second spread, when the book holds the suit cards), then the introduction, then
 * the cards, each section behind its title spread (tarotSections.ts), then the spreads chapter
 * (tarotLayouts.ts) and the closing pages (tarotClosing.ts), with a small page number at the outside foot of every page but the title page.
 *
 * The credits' words are in content/lumerian/intro/front.json. The contents is made from the cards themselves
 * and the pages they fall on, so it is always right for the book that was built.
 */
import { escapeHtml, shapeEl, solid, textEl } from '../model/defaults';
import type { Book, DesignPage, Element } from '../model/types';
import { CW, INTRO_TONES, SOFT, boxed, done, fitted, flow, glass, heading, introPages, linesOf, sheet, type IntroText, type Sheet } from './tarotIntro';
import { endPage, glossaryPages, madeShort, referencePages, type ClosingText, type RefCard } from './tarotClosing';
import { tarotCover, type CoverText } from './tarotCover';
import { layoutPages, spreadsOpener, type Drawn, type SpreadsText } from './tarotLayouts';
import { minorOf, SUITS, SUIT_ELEMENT, type Suit } from './tarotMinor';
import { sectionPages, type SectionText } from './tarotSections';
import { FOOT, applyEdits, img, lineMm, tarotSpreadBook, type CardAssets, type CardEdits, type CardInfo, type CardKey } from './tarotSpread';

/** The credits' words and the contents' headings (content/lumerian/intro/front.json). */
export interface FrontText {
  label: string;
  /** `imprint` may name {title}, {subtitle}, {year} and {author}: they are filled from the book's own details. */
  credits: { title: string; keys: string[]; sections: { name: string; text: string }[]; imprint: string; /** The line under the imprint; it may name {year}. */ rights?: string };
  contents: {
    title: string; keys: string[]; introTitle: string; cardsTitle: string;
    /** The second contents spread, when the book holds the suit cards: its title, each page's title and keywords, and each suit's heading. */
    suits?: { title: string; /** Each page's own title; the spread's stands over it. */ pages?: [string, string]; keysAll: string[]; keys: [string[], string[]]; names: Record<Suit, string>; /** Where the Minor Arcana's title spread is: `{page}` is filled in. */ opens?: string };
  };
  /** The title spreads (tarotSections.ts): the Major Arcana, the Minor Arcana and each suit. */
  sections?: Record<SectionKey, SectionText>;
  /** The spreads chapter (tarotLayouts.ts), after the cards. It is left out of a book that lacks a card its samples show. */
  spreads?: SpreadsText;
  /** The closing pages (tarotClosing.ts): the quick reference, the glossary and the last page. They need the whole deck. */
  closing?: ClosingText;
  /** The cover (tarotCover.ts). */
  cover?: CoverText;
}
export type SectionKey = 'major' | 'minor' | Suit;
/** The page each title spread starts on, for the sections the book has. */
type Opens = Partial<Record<SectionKey, number>>;

/** One line of the contents: what it is and the page it starts on. */
export interface ContentsEntry { title: string; page: number; numeral?: string; keys?: string[]; thumb?: string }

const t = (s: string) => `<p>${escapeHtml(s)}</p>`;
const r1 = (n: number) => Math.round(n * 10) / 10;

/** The credits, a left page: each source named in the margin of one glass, as a colophon sets them, then the imprint. */
function creditsPage(tx: FrontText, assets: CardAssets, meta: Book['meta'], k: number, air: number) {
  const c = tx.credits, s = sheet('left', INTRO_TONES.earth, k, assets, 'contents-scene', tx.label, c.title, c.keys, 'contents-scene-soft');
  // one panel holds it all, so the room left over opens its rows
  const pt = r1(8.2 * k), nameW = 34, textX = s.x0 + 7 + nameW + 6, tw = s.x0 + CW - 7 - textX, gap = 5 + air / (2 * c.sections.length);
  const rowH = c.sections.map((q) => Math.max(5.5, linesOf(q.text, tw, pt) * lineMm(pt, 1.55)));
  const rights = c.rights && c.rights.replace('{year}', meta.year), lead = lineMm(r1(7.4 * k), 1.5);
  const y = 45, h = 9 + rowH.reduce((a, b) => a + b, 0) + gap * 2 * rowH.length + 5 + (rights ? lead : 0) + 5;
  glass(s, s.x0, y, CW, h, c.title);
  let ry = y + 9;
  c.sections.forEach((q, i) => {
    if (i) s.els.push(shapeEl({ x: s.x0 + 7, y: ry - gap - 0.1, w: CW - 14, h: 0.2 }, { name: 'Rule', fill: solid('rgba(255,255,255,0.08)') }));
    // set down so that the name stands on the first line of its words
    s.els.push(textEl({ x: s.x0 + 7, y: ry + 0.6, w: nameW, h: 5.5 }, t(q.name), 'lum-name', { sizePt: 10.5, name: q.name }));
    flow(s, q.text, textX, ry, tw, pt, `${q.name}: text`, 'lum-body', 1.55);
    ry += rowH[i] + gap * 2;
  });
  const imprint = c.imprint.replace(/\{(title|subtitle|year|author)\}/g, (_, key: 'title' | 'subtitle' | 'year' | 'author') => meta[key]);
  s.els.push(shapeEl({ x: s.x0 + 7, y: ry - gap - 0.1, w: CW - 14, h: 0.2 }, { name: 'Rule', fill: solid('rgba(255,255,255,0.14)') }));
  s.els.push(textEl({ x: s.x0 + 7, y: ry - 1, w: CW - 14, h: 6 }, t(imprint), 'lum-note', { sizePt: r1(7.4 * k), align: 'center', valign: 'middle', color: SOFT, name: 'Imprint' }));
  if (rights) s.els.push(textEl({ x: s.x0 + 7, y: ry - 1 + lead, w: CW - 14, h: 6 }, t(rights), 'lum-note', { sizePt: r1(7.4 * k), align: 'center', valign: 'middle', color: SOFT, name: 'Rights' }));
  return done(s, c.title, undefined, y + h + 4);
}

/**
 * A panel of cards in two columns, down the first and then the second: each with its picture, number, name,
 * keywords and page. Returns the panel's height.
 */
function cardPanel(s: Sheet, assets: CardAssets, title: string, cards: ContentsEntry[], y: number, room: number, opens?: number): number {
  const gold = `rgb(${s.tone.el2})`, colGap = 9, colW = (CW - 14 - colGap) / 2, numW = 9;
  const rows = Math.max(1, Math.ceil(cards.length / 2)), pitch = Math.min(17, (room - 14 - 5) / rows), h = 14 + rows * pitch + 5;
  // a suit card's number is the first word of its name, so only the trumps carry theirs
  const numbered = cards.some((e) => e.numeral && !/ of (Wands|Cups|Swords|Pentacles)$/.test(e.title)), up = numbered ? 0 : 1.1;
  const th = Math.min(13.4, pitch - 2.6), tw = (th * 792) / 1392, tx0 = tw + 4;
  glass(s, s.x0, y, CW, h, title);
  heading(s, s.x0 + 7, y + 6, CW - 14 - 12, title);
  // the page its title spread is on, if it has one
  if (opens) s.els.push(textEl({ x: s.x0 + CW - 7 - numW, y: y + 5.6, w: numW, h: 6 }, t(String(opens)), 'lum-name', { sizePt: 11, align: 'right', color: gold, name: `${title}: page` }));
  s.els.push(shapeEl({ x: s.x0 + 7 + colW + colGap / 2 - 0.1, y: y + 15, w: 0.2, h: h - 15 - 7 }, { name: 'Rule', fill: solid('rgba(255,255,255,0.08)') }));
  cards.forEach((e, i) => {
    const cx = s.x0 + 7 + Math.floor(i / rows) * (colW + colGap), ry = y + 14.5 + (i % rows) * pitch, mid = ry + th / 2;
    s.els.push(...img(assets, e.thumb ?? '', { x: cx, y: ry, w: tw, h: th }, { fit: 'cover', radius: 0.6, border: { width: 0.25, color: '#140b08' }, name: `${e.title} card` }));
    // the smallest type here is the smallest of a card's own pages: labels 6 pt, notes 7 pt
    if (numbered) s.els.push(textEl({ x: cx + tx0, y: mid - 6.6, w: 30, h: 3 }, t(e.numeral ?? ''), 'lum-label', { sizePt: 6, name: `${e.title} number` }));
    s.els.push(textEl({ x: cx + tx0, y: mid - 3.5 - up, w: colW - tx0 - numW - 2, h: 5.4 }, t(e.title), 'lum-name', { sizePt: 10.5, valign: 'middle', name: e.title }));
    // the keywords run on under the page number's column, so the longest still take one line
    s.els.push(textEl({ x: cx + tx0, y: mid + 2.1 - up, w: colW - tx0, h: 3.6 }, `<p>${(e.keys ?? []).map(escapeHtml).join(' · ')}</p>`, 'lum-note', { sizePt: 7, name: `${e.title} keywords` }));
    s.els.push(textEl({ x: cx + colW - numW, y: mid - 3.5 - up, w: numW, h: 5.4 }, t(String(e.page)), 'lum-name', { sizePt: 11, align: 'right', valign: 'middle', color: gold, name: `${e.title}: page` }));
  });
  return h;
}

/** The contents, a right page: the introduction's pages, then every trump with its picture, number, keywords and page. */
function contentsPage(tx: FrontText, assets: CardAssets, intro: ContentsEntry[], cards: ContentsEntry[], all: boolean, opens: Opens, spreads: ContentsEntry[] = []): DesignPage {
  const c = tx.contents, s = sheet('right', INTRO_TONES.water, 1, assets, null, tx.label, c.title, all && c.suits ? c.suits.keysAll : c.keys, 'contents-scene-soft');
  const gold = `rgb(${s.tone.el2})`, colGap = 9, colW = (CW - 14 - colGap) / 2, numW = 9;
  let y = 45;
  const line = (e: ContentsEntry, cx: number, ry: number, w: number) => {
    s.els.push(textEl({ x: cx, y: ry, w: w - numW - 2, h: 6 }, t(e.title), 'lum-name', { sizePt: 10, valign: 'middle', name: e.title }));
    s.els.push(textEl({ x: cx + w - numW, y: ry, w: numW, h: 6 }, t(String(e.page)), 'lum-name', { sizePt: 10.5, align: 'right', valign: 'middle', color: gold, name: `${e.title}: page` }));
  };
  if (intro.length && spreads.length) {
    // the pages before the cards and the chapter after them, side by side in one panel, their lines level
    const rows = Math.max(intro.length, spreads.length), pitch = 7.6, h = 14 + rows * pitch + 4.5;
    glass(s, s.x0, y, CW, h, c.introTitle);
    s.els.push(shapeEl({ x: s.x0 + CW / 2 - 0.1, y: y + 7, w: 0.2, h: h - 14 }, { name: 'Rule', fill: solid('rgba(255,255,255,0.08)') }));
    ([[c.introTitle, intro], [tx.spreads?.contentsTitle ?? tx.closing?.label ?? '', spreads]] as const).forEach(([title, list], n) => {
      const px = s.x0 + 7 + n * (colW + colGap);
      heading(s, px, y + 6, colW, title);
      list.forEach((e, i) => line(e, px, y + 14 + i * pitch, colW));
    });
    y += h + 4;
  } else if (intro.length) {
    const rows = Math.ceil(intro.length / 2), pitch = 7.6, h = 14 + rows * pitch + 4.5;
    glass(s, s.x0, y, CW, h, c.introTitle);
    heading(s, s.x0 + 7, y + 6, CW - 14, c.introTitle);
    intro.forEach((e, i) => line(e, s.x0 + 7 + Math.floor(i / rows) * (colW + colGap), y + 14 + (i % rows) * pitch, colW));
    y += h + 4;
  }
  const h = cardPanel(s, assets, c.cardsTitle, cards, y, 283 - y, opens.major);
  return done(s, c.title, undefined, y + h + 4).page;
}

/**
 * The suits' contents, one spread: Wands and Cups on the left page, Swords and Pentacles on the right, each
 * suit on glass of its own element's colour.
 */
function suitsPages(tx: FrontText, assets: CardAssets, suits: Record<Suit, ContentsEntry[]>, opens: Opens): DesignPage[] {
  const c = tx.contents.suits!, tones = { Fire: INTRO_TONES.fire, Water: INTRO_TONES.water, Air: INTRO_TONES.air, Earth: INTRO_TONES.earth };
  return ([['left', 0], ['right', 2]] as const).map(([side, first], n) => {
    const s = sheet(side, tones[SUIT_ELEMENT[SUITS[first]]], 1, assets, side === 'left' ? (assets['suits-scene'] ? 'suits-scene' : 'contents-scene') : null, c.pages ? c.title : tx.label, c.pages?.[n] ?? c.title, [...c.keys[n], ...(!n && opens.minor && c.opens ? [c.opens.replace('{page}', String(opens.minor)).toLowerCase()] : [])], assets['suits-scene'] ? 'suits-scene-soft' : 'contents-scene-soft');
    let y = 45;
    for (const suit of SUITS.slice(first, first + 2)) {
      s.tone = tones[SUIT_ELEMENT[suit]];
      y += cardPanel(s, assets, c.names[suit], suits[suit], y, (283 - 45 - 4) / 2, opens[suit]) + 4;
    }
    const page = done(s, `${c.title}: ${SUITS[first]} and ${SUITS[first + 1]}`, undefined, y).page;
    page.id = `lum-contents-suits-${n + 1}`;
    return page;
  });
}

/** The credits (a left page) and the contents (a right page). The credits set their type as large as fits. */
export function contentsPages(text: FrontText, assets: CardAssets, meta: Book['meta'], intro: ContentsEntry[], cards: ContentsEntry[], all = false, opens: Opens = {}, spreads: ContentsEntry[] = []): DesignPage[] {
  const made = fitted((k, air) => creditsPage(text, assets, meta, k, air), 1.25, 0.92, FOOT, 60);
  const contents = contentsPage(text, assets, intro, cards, all, opens, spreads);
  made.page.id = 'lum-credits';
  contents.id = 'lum-contents';
  return [made.page, contents];
}

/**
 * A small page number at the outside foot, on a plate of the panels' glass so it reads on any scene. It sits
 * below the panels and inside the printer's quiet area (5 mm from the trim).
 */
export function folio(n: number, side: 'left' | 'right'): Element[] {
  const w = 9, h = 3.8, x = side === 'left' ? 14 : 196 - w, y = 288.2;
  return [
    shapeEl({ x, y, w, h }, { name: 'Page number plate', fill: solid('rgba(6,7,11,0.78)'), stroke: { width: 0.25, color: 'rgba(255,255,255,0.09)' }, radius: 1.9 }),
    textEl({ x, y: y + 0.1, w, h: h - 0.2 }, t(String(n)), 'lum-label', { sizePt: 6.2, align: 'center', valign: 'middle', color: 'rgba(238,240,246,0.86)', name: 'Page number' }),
  ];
}

/** The two title spreads that belong to no element: the trumps in gold and sky, the suits in gold and sea. */
const MAJOR_TONE = { el: '140,176,255', el2: '255,214,140' }, MINOR_TONE = { el: '90,232,220', el2: '255,190,96' };

type Card = { slug?: string; info: CardInfo; assets: CardAssets; key?: CardKey | null; edits?: CardEdits | null };

/**
 * The whole book: the title page, the credits and contents, the introduction, then every card's spread, with
 * page numbers. `front.assets` holds the opening pages' pictures by role: the scenes, the title shade, the
 * shared sigils, and `card-N` for trump N (the cards' own pictures, for the rows of small cards).
 */
export function tarotBook(cards: Card[], front: { text: FrontText; intro: IntroText; assets: CardAssets }, meta: Partial<Book['meta']> = {}): Book {
  const intro = introPages(front.intro, front.assets);
  const suitOf = cards.map((c) => minorOf(c.info)?.suit ?? null);
  // with the suit cards in the book, their contents take a spread of their own, after the trumps'
  const suited = Boolean(front.text.contents.suits) && suitOf.some(Boolean);
  if (suited) meta = { subtitle: 'The Major and Minor Arcana', ...meta };
  // page 1 is the title page, 2 and 3 the credits and contents, then the suits' contents, the introduction, and the cards two by two
  const introStart = suited ? 6 : 4, cardStart = introStart + intro.length;
  const base = tarotSpreadBook(cards, meta);
  // the credits lead the list, on the page facing the contents
  const introEntries = [{ title: front.text.credits.title, page: 2 }, ...[front.intro.what, front.intro.deck, front.intro.system, front.intro.guide].map((q, i) => ({ title: q.title, page: introStart + i }))];
  // a title spread goes before the first card of each section it has words for: the trumps, the Minor Arcana, each suit
  const sections = front.text.sections, opens: Opens = {}, first: Record<number, SectionKey[]> = {};
  let page = cardStart;
  const entries: RefCard[] = cards.map((c, i) => {
    const suit = suitOf[i], keys: SectionKey[] = i && suitOf[i - 1] === suit ? [] : suit ? [...(suitOf.indexOf(suit) === i && !suitOf.slice(0, i).some(Boolean) ? ['minor' as const] : []), suit] : ['major'];
    first[i] = keys.filter((k) => sections?.[k]);
    for (const k of first[i]) { opens[k] = page; page += 2; }
    const info = applyEdits(c.info, c.edits ?? null);
    const entry = { title: info.title, numeral: info.numeral, keys: info.keys, made: madeShort(info.madeLabel), upright: info.upright.words, reversed: info.reversed.words, page, thumb: Object.entries(front.assets).find(([role, a]) => role.startsWith('card-') && a.id === c.assets.card?.id)?.[0] };
    page += 2;
    return entry;
  });
  const of = (suit: Suit | null) => entries.filter((_, i) => suitOf[i] === suit);
  // the spreads chapter follows the last card: its title spread, then two pages a layout. Its samples show the
  // book's own cards, so a book without one of them goes without the chapter.
  const sp = front.text.spreads, bySlug = new Map(cards.map((c, i) => [c.slug, entries[i]]));
  const chapter = sp && sp.layouts.every((q) => q.cards.every((d) => bySlug.has(d.slug))) ? sp : undefined;
  const layoutAt = (i: number) => page + 2 + 2 * i;
  const spreadEntries: ContentsEntry[] = chapter ? [{ title: chapter.opener.title, page }, ...chapter.layouts.map((q, i) => ({ title: q.title, page: layoutAt(i) }))] : [];
  // the closing pages follow: the quick reference (four pages), the glossary (two) and a last page. The
  // reference sets the suits side by side, so it needs the whole deck.
  const whole = of(null).length === 22 && SUITS.every((q) => of(q).length === 14);
  const closing = whole ? front.text.closing : undefined, closeAt = page + (chapter ? 2 + 2 * chapter.layouts.length : 0);
  if (closing) spreadEntries.push({ title: closing.reference.title, page: closeAt }, { title: closing.glossary.title, page: closeAt + 4 });
  const pages = contentsPages(front.text, front.assets, base.meta, introEntries, suited ? of(null) : entries, suited, opens, spreadEntries);
  if (suited) pages.push(...suitsPages(front.text, front.assets, { Wands: of('Wands'), Cups: of('Cups'), Swords: of('Swords'), Pentacles: of('Pentacles') }, opens));
  const tones = { Fire: INTRO_TONES.fire, Water: INTRO_TONES.water, Air: INTRO_TONES.air, Earth: INTRO_TONES.earth };
  const scene = (role: string) => (front.assets[role] ? role : 'contents-scene');
  // a scene's softened copy, for behind the panels, where the page stands on that scene
  const softOf = (slug?: string) => (front.assets[`scene-${slug}`] && front.assets[`scene-soft-${slug}`] ? `scene-soft-${slug}` : undefined);
  const softened = (role: string) => (front.assets[role] && front.assets[`${role}-soft`] ? `${role}-soft` : undefined);
  const spread = (k: SectionKey): DesignPage[] => {
    const tx = sections![k];
    if (k === 'major') return sectionPages('major', tx, front.assets, scene('major-scene'), MAJOR_TONE, { cols: 8, cards: of(null) }, softened('major-scene'));
    if (k === 'minor') return sectionPages('minor', tx, front.assets, scene('suits-scene'), MINOR_TONE, { rows: SUITS.filter((q) => of(q).length).map((q) => ({ name: front.text.contents.suits?.names[q] ?? q, page: opens[q] ?? of(q)[0].page, cards: of(q) })) }, softened('suits-scene'));
    return sectionPages(k.toLowerCase(), tx, front.assets, scene(`scene-${k.toLowerCase()}`), tones[SUIT_ELEMENT[k]], { cols: 7, cards: of(k), short: true }, softOf(k.toLowerCase()));
  };
  const before = Object.fromEntries(Object.entries(first).filter(([, keys]) => keys.length).map(([i, keys]) => [i, keys.flatMap(spread)]));
  const sceneOf = (slug?: string) => scene(`scene-${slug}`);
  const after: DesignPage[] = chapter ? [
    ...spreadsOpener(chapter, front.assets, sceneOf(chapter.opener.scene), chapter.layouts.map((_, i) => layoutAt(i)), softOf(chapter.opener.scene)),
    ...chapter.layouts.flatMap((q) => layoutPages(chapter, q, front.assets, sceneOf(q.scene), q.cards.map((d): Drawn => ({ ...bySlug.get(d.slug)!, reversed: d.reversed })), softOf(q.scene))),
  ] : [];
  if (closing) after.push(
    ...referencePages(closing, front.assets, of(null), { Wands: of('Wands'), Cups: of('Cups'), Swords: of('Swords'), Pentacles: of('Pentacles') }, ['contents-scene', scene('suits-scene')]),
    ...glossaryPages(closing, front.assets, scene('intro-scene-2')),
    ...endPage(closing, front.assets, sceneOf(closing.end?.scene)),
  );
  const book = tarotSpreadBook(cards, meta, { pages: [...pages, ...intro], assets: front.assets, before, after });
  if (front.text.cover) tarotCover(book, front.text.cover, front.assets);
  // number every page but the title page
  (book.pages as DesignPage[]).forEach((page, i) => { if (i) page.elements.push(...folio(i + 1, i % 2 ? 'left' : 'right')); });
  return book;
}
