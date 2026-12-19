import type { PrinterProfile } from '../profiles';
import { defaultStyles, solid } from './defaults';
import { OPENER_ROLES, SMALL_TEXT_ROLES, chapterLabel } from './matter';
import type { Book, BookDesign, Element, Fill, TextStyle } from './types';

/**
 * A complete typographic treatment: fonts and sizes for every text style,
 * how chapters open, scene breaks, running heads, page proportions and cover
 * colours. Applying one restyles a whole book.
 */
export interface HouseStyle {
  id: string;
  name: string;
  blurb: string;
  styles: Record<string, Partial<TextStyle>>;
  design: Omit<BookDesign, 'houseStyle'>;
  /** Margins as fractions of the trim: inside/outside of the width, top/bottom of the height. */
  margins: { inside: number; outside: number; top: number; bottom: number };
  folios: 'outside' | 'center';
  cover: { background: string; ink: string; accent: string; ornament: string };
  swatches: string[];
}

export const HOUSE_STYLES: HouseStyle[] = [
  {
    id: 'classic',
    name: 'Classic literary',
    blurb: 'EB Garamond throughout. Spelled-out chapter numbers, a flourish, drop caps with a small-caps first line, asterisms between scenes. Classic page proportions.',
    styles: {
      body: { font: 'EB Garamond', sizePt: 12.5, leading: 1.42, align: 'justify', indent: 1.2, color: '#1b1a17', spaceAfter: 0 },
      chapter: { font: 'EB Garamond', sizePt: 23, leading: 1.2, tracking: 0.02, weight: 400, italic: false, uppercase: false, align: 'center', color: '#1b1a17', spaceAfter: 16 },
      'chapter-label': { font: 'EB Garamond', sizePt: 10.5, tracking: 0.3, uppercase: true, color: '#6e5a3a', align: 'center', spaceAfter: 6 },
      label: { font: 'EB Garamond', sizePt: 9.5, tracking: 0.26, uppercase: true, color: '#6e5a3a', align: 'center', spaceAfter: 4 },
      heading: { font: 'EB Garamond', sizePt: 13, italic: true, align: 'center', spaceBefore: 6, spaceAfter: 3, tracking: 0, uppercase: false, color: '#1b1a17' },
      title: { font: 'EB Garamond', sizePt: 32, leading: 1.15, tracking: 0.12, uppercase: true, weight: 400, align: 'center', color: '#1b1a17' },
      subtitle: { font: 'EB Garamond', sizePt: 15, italic: true, align: 'center', color: '#3a352d' },
      lead: { font: 'EB Garamond', sizePt: 17, leading: 1.4 },
      caption: { font: 'EB Garamond', sizePt: 10, italic: true, color: '#4f4a40' },
      quote: { font: 'EB Garamond', sizePt: 15, leading: 1.35, italic: true, align: 'center' },
      small: { font: 'EB Garamond', sizePt: 9.5, leading: 1.4, color: '#2e2b26' },
      running: { font: 'EB Garamond', sizePt: 8.5, tracking: 0.2, uppercase: true, color: '#6e5a3a' },
      folio: { font: 'EB Garamond', sizePt: 10.5, color: '#1b1a17' },
    },
    design: { chapterSink: 0.26, chapterLabel: 'chapter-words', chapterOrnament: 'flourish', leadSmallCaps: true, dropCaps: true, sceneBreak: 'asterism', sceneOrnament: 'flourish', versoHead: 'title', oldstyleNums: true },
    margins: { inside: 1 / 9, outside: 2 / 9, top: 1 / 9, bottom: 2 / 9 },
    folios: 'center',
    cover: { background: '#1f2a24', ink: '#efe6cf', accent: '#c9a45c', ornament: 'wreath' },
    swatches: ['#1f2a24', '#6e5a3a', '#c9a45c', '#efe6cf'],
  },
  {
    id: 'modern',
    name: 'Modern minimal',
    blurb: 'Crimson Pro text with Josefin Sans headings. Large chapter numerals, no ornament, generous white space, a short rule between scenes.',
    styles: {
      body: { font: 'Crimson Pro', sizePt: 12.5, leading: 1.5, align: 'justify', indent: 1.2, color: '#1d1d1f', spaceAfter: 0 },
      chapter: { font: 'Josefin Sans', sizePt: 17, leading: 1.3, tracking: 0.16, weight: 400, italic: false, uppercase: true, align: 'left', color: '#1d1d1f', spaceAfter: 18 },
      'chapter-label': { font: 'Josefin Sans', sizePt: 48, leading: 1, tracking: 0, weight: 400, uppercase: false, color: '#b4452f', align: 'left', spaceAfter: 5 },
      label: { font: 'Josefin Sans', sizePt: 8.5, tracking: 0.3, uppercase: true, color: '#b4452f', align: 'center', spaceAfter: 4 },
      heading: { font: 'Josefin Sans', sizePt: 10, tracking: 0.16, uppercase: true, weight: 700, italic: false, align: 'left', spaceBefore: 7, spaceAfter: 3, color: '#1d1d1f' },
      title: { font: 'Josefin Sans', sizePt: 30, leading: 1.2, tracking: 0.2, uppercase: true, weight: 400, align: 'center', color: '#1d1d1f' },
      subtitle: { font: 'Crimson Pro', sizePt: 15, italic: true, align: 'center', color: '#55534f' },
      lead: { font: 'Crimson Pro', sizePt: 17, leading: 1.4 },
      caption: { font: 'Josefin Sans', sizePt: 8, tracking: 0.04, italic: false, color: '#55534f' },
      quote: { font: 'Crimson Pro', sizePt: 16, leading: 1.35, italic: true, align: 'center' },
      small: { font: 'Crimson Pro', sizePt: 9.5, leading: 1.45, color: '#3a3936' },
      running: { font: 'Josefin Sans', sizePt: 7, tracking: 0.26, uppercase: true, color: '#8a8780' },
      folio: { font: 'Josefin Sans', sizePt: 8.5, tracking: 0.08, color: '#1d1d1f' },
    },
    design: { chapterSink: 0.2, chapterLabel: 'number', chapterOrnament: null, leadSmallCaps: false, dropCaps: false, sceneBreak: 'rule', sceneOrnament: 'circle-dot', versoHead: 'author', oldstyleNums: false },
    margins: { inside: 0.13, outside: 0.18, top: 0.1, bottom: 0.14 },
    folios: 'outside',
    cover: { background: '#f2efe8', ink: '#1d1d1f', accent: '#b4452f', ornament: 'circle-dot' },
    swatches: ['#1d1d1f', '#b4452f', '#8a8780', '#f2efe8'],
  },
  {
    id: 'mystic',
    name: 'Esoteric / mystic',
    blurb: 'Cormorant Garamond text with Cinzel capitals. Roman chapter numerals, a sun beneath each title, gold drop caps, star ornaments between scenes.',
    styles: {
      body: { font: 'Cormorant Garamond', sizePt: 14, leading: 1.36, align: 'justify', indent: 1.3, color: '#1d1b22', spaceAfter: 0, weight: 400 },
      chapter: { font: 'Cinzel', sizePt: 21, leading: 1.25, tracking: 0.06, weight: 400, italic: false, uppercase: false, align: 'center', color: '#1d1b22', spaceAfter: 10 },
      'chapter-label': { font: 'Cinzel Decorative', sizePt: 13, tracking: 0.2, uppercase: false, color: '#8a6a2f', align: 'center', spaceAfter: 5 },
      label: { font: 'Cinzel', sizePt: 9, tracking: 0.24, uppercase: true, color: '#8a6a2f', align: 'center', spaceAfter: 4 },
      heading: { font: 'Cinzel', sizePt: 12, tracking: 0.08, uppercase: false, italic: false, weight: 400, align: 'center', spaceBefore: 6, spaceAfter: 3, color: '#1d1b22' },
      title: { font: 'Cinzel Decorative', sizePt: 34, leading: 1.15, tracking: 0.04, uppercase: false, weight: 400, align: 'center', color: '#1d1b22' },
      subtitle: { font: 'Cormorant Garamond', sizePt: 17, italic: true, align: 'center', color: '#4b4458' },
      lead: { font: 'Cormorant Garamond', sizePt: 19, leading: 1.35 },
      caption: { font: 'Cormorant Garamond', sizePt: 11, italic: true, color: '#5b5247' },
      quote: { font: 'Cormorant Garamond', sizePt: 18, leading: 1.3, italic: true, align: 'center' },
      small: { font: 'Cormorant Garamond', sizePt: 10.5, leading: 1.38, color: '#2e2b33' },
      running: { font: 'Cinzel', sizePt: 7.5, tracking: 0.2, uppercase: true, color: '#8a6a2f' },
      folio: { font: 'Cinzel', sizePt: 9, color: '#8a6a2f' },
    },
    design: { chapterSink: 0.22, chapterLabel: 'roman', chapterOrnament: 'sun', leadSmallCaps: true, dropCaps: true, sceneBreak: 'ornament', sceneOrnament: 'stars3', versoHead: 'title', oldstyleNums: true },
    margins: { inside: 0.12, outside: 0.2, top: 0.11, bottom: 0.19 },
    folios: 'center',
    cover: { background: '#14122b', ink: '#f3ead7', accent: '#c9a45c', ornament: 'sun' },
    swatches: ['#14122b', '#2b2357', '#8a6a2f', '#c9a45c', '#f3ead7'],
  },
  {
    id: 'children',
    name: "Children's / gift",
    blurb: 'Nunito text with Fredoka headings and Patrick Hand touches. Large, airy type with space between paragraphs, colourful openers, star ornaments.',
    styles: {
      body: { font: 'Nunito', sizePt: 14, leading: 1.6, align: 'left', indent: 0, color: '#2b2a33', spaceAfter: 3.5 },
      chapter: { font: 'Fredoka', sizePt: 28, leading: 1.15, tracking: 0, weight: 700, italic: false, uppercase: false, align: 'center', color: '#2f5d8a', spaceAfter: 12 },
      'chapter-label': { font: 'Patrick Hand', sizePt: 17, tracking: 0.02, uppercase: false, color: '#e07a5f', align: 'center', spaceAfter: 3 },
      label: { font: 'Fredoka', sizePt: 10, tracking: 0.1, uppercase: true, color: '#e07a5f', align: 'center', spaceAfter: 4 },
      heading: { font: 'Fredoka', sizePt: 16, weight: 700, tracking: 0, uppercase: false, italic: false, align: 'left', spaceBefore: 6, spaceAfter: 2, color: '#2f5d8a' },
      title: { font: 'Fredoka', sizePt: 38, leading: 1.1, tracking: 0, uppercase: false, weight: 700, align: 'center', color: '#2f5d8a' },
      subtitle: { font: 'Patrick Hand', sizePt: 19, italic: false, align: 'center', color: '#e07a5f' },
      lead: { font: 'Nunito', sizePt: 20, leading: 1.45 },
      caption: { font: 'Patrick Hand', sizePt: 13, italic: false, color: '#55536a' },
      quote: { font: 'Patrick Hand', sizePt: 22, leading: 1.3, italic: false, align: 'center' },
      small: { font: 'Nunito', sizePt: 9, leading: 1.5, color: '#45434f' },
      running: { font: 'Fredoka', sizePt: 8, tracking: 0.12, uppercase: true, color: '#8a8799' },
      folio: { font: 'Fredoka', sizePt: 11, color: '#e07a5f' },
    },
    design: { chapterSink: 0.1, chapterLabel: 'chapter-number', chapterOrnament: 'star4', leadSmallCaps: false, dropCaps: false, sceneBreak: 'ornament', sceneOrnament: 'stars3', versoHead: 'title', oldstyleNums: false },
    margins: { inside: 0.14, outside: 0.14, top: 0.1, bottom: 0.12 },
    folios: 'center',
    cover: { background: '#fdf3e3', ink: '#2f5d8a', accent: '#e07a5f', ornament: 'star8' },
    swatches: ['#2f5d8a', '#e07a5f', '#f2cc8f', '#81b29a', '#fdf3e3'],
  },
];

export const houseStyleById = (id: string) => HOUSE_STYLES.find((h) => h.id === id);

const round = (v: number) => Math.round(v * 2) / 2;

/** Restyle a whole book (or an immer draft of one) with a house style. */
export function applyHouseStyle(book: Book, hs: HouseStyle, profile: PrinterProfile): void {
  const base = defaultStyles();
  for (const [id, over] of Object.entries(hs.styles)) {
    const start = base[id] ?? { ...base.label, id, name: id === 'chapter-label' ? 'Chapter number' : id };
    book.styles[id] = { ...start, ...over, id, name: start.name };
  }
  book.design = { ...hs.design, houseStyle: hs.id };
  const { w, h } = profile.trim;
  book.margins = { inside: round(w * hs.margins.inside), outside: round(w * hs.margins.outside), top: round(h * hs.margins.top), bottom: round(h * hs.margins.bottom) };
  book.numbering.position = hs.folios;
  book.swatches = [...new Set([...hs.swatches, ...book.swatches])];
  relabel(book);
}

/** Rewrite chapter labels, drop caps and small text after a design change. */
export function relabel(book: Book): void {
  const d = book.design;
  if (!d) return;
  for (const e of book.pages) {
    if (e.type !== 'flow') continue;
    const role = e.role ?? 'chapter';
    if (role === 'chapter' && e.number) e.label = chapterLabel(e.number, d.chapterLabel);
    e.dropCap = d.dropCaps && OPENER_ROLES.includes(role);
    e.small = SMALL_TEXT_ROLES.includes(role);
  }
}

/** Recolour a cover built from the classic emblem template in a house style's colours. */
export function styleCover(cover: { background: Fill; elements: Element[] }, hs: HouseStyle): { background: Fill; elements: Element[] } {
  const swap: Record<string, string> = { '#f3ead7': hs.cover.ink, '#c9a45c': hs.cover.accent, '#ffffff': hs.cover.ink };
  const col = (c: string) => swap[c.toLowerCase()] ?? c;
  return {
    background: solid(hs.cover.background),
    elements: cover.elements.map((el) => {
      if (el.type === 'text') return { ...el, color: el.color ? col(el.color) : hs.cover.ink };
      if (el.type === 'shape') {
        if (el.name === 'Barcode space') return el;
        const fill = el.fill.type === 'solid' ? solid(col(el.fill.color)) : el.fill;
        return { ...el, fill, stroke: { ...el.stroke, color: col(el.stroke.color) }, ornament: el.shape === 'ornament' ? hs.cover.ornament : el.ornament };
      }
      return el;
    }),
  };
}
