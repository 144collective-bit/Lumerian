import { coverGeometry } from '../geometry';
import type { PrinterProfile } from '../profiles';
import { imageEl, NO_FILL, para, shapeEl, solid, textEl, tocEl } from './defaults';
import type { Book, DesignPage, Element, Fill, ImageElement, PageChrome, TextElement } from './types';

export interface TemplateCtx {
  /** Trim size. */
  W: number;
  H: number;
  /** Bleed. */
  b: number;
  side: 'left' | 'right';
  /** Margins for this side: l and r already mirrored. */
  m: { l: number; r: number; t: number; b: number };
  book: Book;
}

export interface TemplateResult {
  elements: Element[];
  background?: Fill;
  name?: string;
  chrome?: PageChrome;
  tocTitle?: string;
  /** Spread templates: what goes on the facing right-hand page. */
  right?: { elements: Element[]; background?: Fill };
}

export interface PageTemplate {
  id: string;
  name: string;
  group: 'Pictures' | 'Text' | 'Front matter' | 'Spreads';
  spread?: boolean;
  build(c: TemplateCtx): TemplateResult;
}

const area = (c: TemplateCtx) => ({ x: c.m.l, y: c.m.t, w: c.W - c.m.l - c.m.r, h: c.H - c.m.t - c.m.b });
const bleedBox = (c: TemplateCtx) => ({ x: -c.b, y: -c.b, w: c.W + 2 * c.b, h: c.H + 2 * c.b });
const ink = (c: TemplateCtx) => c.book.styles.body?.color ?? '#1d1b18';
const accent = (c: TemplateCtx) => c.book.styles.label?.color ?? '#8a6a2f';

export const TEMPLATES: PageTemplate[] = [
  // ---------- pictures ----------
  {
    id: 'full-bleed',
    name: 'Full-bleed picture',
    group: 'Pictures',
    build: (c) => ({ elements: [imageEl(bleedBox(c))] }),
  },
  {
    id: 'bleed-caption',
    name: 'Picture + caption',
    group: 'Pictures',
    build: (c) => {
      const a = area(c);
      const imgH = c.H * 0.74;
      return {
        elements: [
          imageEl({ x: -c.b, y: -c.b, w: c.W + 2 * c.b, h: imgH + c.b }),
          textEl({ x: a.x, y: imgH + 8, w: a.w, h: c.H - imgH - 8 - c.m.b }, para('Write a caption for this picture.'), 'caption', { valign: 'top' }),
        ],
      };
    },
  },
  {
    id: 'plate',
    name: 'Framed plate',
    group: 'Pictures',
    build: (c) => {
      const a = area(c);
      const capH = 18;
      const frameH = a.h - capH - 6;
      return {
        background: solid('#fbf8f1'),
        elements: [
          imageEl({ x: a.x, y: a.y, w: a.w, h: frameH }, { border: { width: 0.5, color: accent(c) } }),
          shapeEl({ x: a.x - 4, y: a.y - 4, w: a.w + 8, h: frameH + 8 }, { fill: NO_FILL, stroke: { width: 0.35, color: accent(c) } }),
          textEl({ x: a.x, y: a.y + frameH + 8, w: a.w, h: capH }, para('Plate I. Title of the illustration'), 'caption'),
        ],
      };
    },
  },
  {
    id: 'picture-text',
    name: 'Picture above text',
    group: 'Pictures',
    build: (c) => {
      const a = area(c);
      const imgH = c.H * 0.52;
      return {
        elements: [
          imageEl({ x: -c.b, y: -c.b, w: c.W + 2 * c.b, h: imgH + c.b }),
          textEl({ x: a.x, y: imgH + 10, w: a.w, h: c.H - imgH - 10 - c.m.b }, para('Text for this page goes here. Double-click to edit.'), 'body'),
        ],
      };
    },
  },
  {
    id: 'text-picture',
    name: 'Text above picture',
    group: 'Pictures',
    build: (c) => {
      const a = area(c);
      const imgTop = c.H * 0.45;
      return {
        elements: [
          textEl({ x: a.x, y: a.y, w: a.w, h: imgTop - a.y - 10 }, para('Text for this page goes here. Double-click to edit.'), 'body'),
          imageEl({ x: -c.b, y: imgTop, w: c.W + 2 * c.b, h: c.H - imgTop + c.b }),
        ],
      };
    },
  },
  {
    id: 'two-stack',
    name: 'Two pictures',
    group: 'Pictures',
    build: (c) => {
      const a = area(c);
      const gap = 6;
      const h = (a.h - gap - 2 * 12) / 2;
      return {
        elements: [
          imageEl({ x: a.x, y: a.y, w: a.w, h }),
          textEl({ x: a.x, y: a.y + h + 2, w: a.w, h: 10 }, para('Caption'), 'caption'),
          imageEl({ x: a.x, y: a.y + h + 12 + gap, w: a.w, h }),
          textEl({ x: a.x, y: a.y + 2 * h + 14 + gap, w: a.w, h: 10 }, para('Caption'), 'caption'),
        ],
      };
    },
  },
  {
    id: 'grid-4',
    name: 'Four-picture grid',
    group: 'Pictures',
    build: (c) => {
      const a = area(c);
      const gap = 5;
      const w = (a.w - gap) / 2;
      const h = (a.h - gap) / 2;
      return {
        elements: [0, 1, 2, 3].map((i) => imageEl({ x: a.x + (i % 2) * (w + gap), y: a.y + Math.floor(i / 2) * (h + gap), w, h })),
      };
    },
  },
  {
    id: 'vignette',
    name: 'Round vignette',
    group: 'Pictures',
    build: (c) => {
      const a = area(c);
      const d = Math.min(a.w, a.h * 0.6);
      const top = a.y + a.h * 0.12;
      return {
        elements: [
          imageEl({ x: (c.W - d) / 2, y: top, w: d, h: d }, { radius: d / 2, border: { width: 0.8, color: accent(c) } }),
          textEl({ x: a.x, y: top + d + 10, w: a.w, h: a.y + a.h - (top + d + 10) }, para('A short passage or caption sits beneath the picture.'), 'lead', { align: 'center' }),
        ],
      };
    },
  },
  {
    id: 'text-over-picture',
    name: 'Text over picture',
    group: 'Pictures',
    build: (c) => {
      const a = area(c);
      const boxH = Math.min(70, a.h * 0.28);
      return {
        elements: [
          imageEl(bleedBox(c)),
          textEl(
            { x: a.x, y: a.y + a.h - boxH, w: a.w, h: boxH },
            para('Text set over the picture, on a soft panel.'),
            'lead',
            { fill: solid('#ffffffd9'), padding: 7, valign: 'middle', align: 'center' },
          ),
        ],
      };
    },
  },

  // ---------- text ----------
  {
    id: 'text',
    name: 'Text page',
    group: 'Text',
    build: (c) => ({ elements: [textEl(area(c), para('Text for this page goes here. Double-click to edit.'), 'body')], chrome: { folio: true, header: true } }),
  },
  {
    id: 'chapter-opener',
    name: 'Chapter opener',
    group: 'Text',
    build: (c) => {
      const a = area(c);
      const imgH = c.H * 0.42;
      return {
        name: 'Chapter title',
        chrome: { folio: true, header: false },
        elements: [
          imageEl({ x: -c.b, y: -c.b, w: c.W + 2 * c.b, h: imgH + c.b }),
          textEl({ x: a.x, y: imgH + 12, w: a.w, h: 8 }, para('Chapter One'), 'label'),
          textEl({ x: a.x, y: imgH + 22, w: a.w, h: 22 }, para('Chapter Title'), 'chapter'),
          textEl({ x: a.x, y: imgH + 50, w: a.w, h: c.H - imgH - 50 - c.m.b }, para('The opening paragraph of the chapter begins here.'), 'body'),
        ],
      };
    },
  },
  {
    id: 'quote',
    name: 'Pull quote',
    group: 'Text',
    build: (c) => {
      const a = area(c);
      return {
        elements: [
          shapeEl({ x: c.W / 2 - 12, y: a.y + a.h * 0.22, w: 24, h: 24 }, { shape: 'ornament', ornament: 'sun', fill: solid(accent(c)), stroke: { width: 1.6, color: accent(c) } }),
          textEl({ x: a.x + 8, y: a.y + a.h * 0.22 + 34, w: a.w - 16, h: a.h * 0.38 }, para('“A line worth setting on its own page.”'), 'quote', { valign: 'middle' }),
          textEl({ x: a.x, y: a.y + a.h * 0.62 + 40, w: a.w, h: 10 }, para('— Attribution'), 'caption'),
        ],
      };
    },
  },
  {
    id: 'big-text',
    name: 'Large centred text',
    group: 'Text',
    build: (c) => ({ elements: [textEl(area(c), para('One or two lines, large and centred, for a picture book.'), 'lead', { align: 'center', valign: 'middle' })] }),
  },

  // ---------- front matter ----------
  {
    id: 'title-page',
    name: 'Title page',
    group: 'Front matter',
    build: (c) => {
      const a = area(c);
      const { title, subtitle, author, publisher } = c.book.meta;
      return {
        name: 'Title page',
        elements: [
          textEl({ x: a.x, y: a.y + a.h * 0.14, w: a.w, h: 40 }, para(title || 'Book Title'), 'title', { valign: 'bottom' }),
          textEl({ x: a.x, y: a.y + a.h * 0.14 + 44, w: a.w, h: 16 }, para(subtitle || 'Subtitle'), 'subtitle'),
          shapeEl({ x: c.W / 2 - 30, y: a.y + a.h * 0.14 + 68, w: 60, h: 6 }, { shape: 'ornament', ornament: 'divider', fill: solid(accent(c)), stroke: { width: 1.4, color: accent(c) } }),
          textEl({ x: a.x, y: a.y + a.h * 0.14 + 82, w: a.w, h: 10 }, para(author || 'Author'), 'label', { sizePt: 13, color: ink(c) }),
          textEl({ x: a.x, y: a.y + a.h - 8, w: a.w, h: 8 }, para(publisher || 'Publisher'), 'label'),
        ],
      };
    },
  },
  {
    id: 'half-title',
    name: 'Half-title',
    group: 'Front matter',
    build: (c) => {
      const a = area(c);
      return { name: 'Half-title', elements: [textEl({ x: a.x, y: a.y + a.h * 0.28, w: a.w, h: 12 }, para(c.book.meta.title || 'Book Title'), 'label', { sizePt: 15, color: ink(c) })] };
    },
  },
  {
    id: 'copyright',
    name: 'Copyright page',
    group: 'Front matter',
    build: (c) => {
      const a = area(c);
      const { title, author, year, publisher, isbn } = c.book.meta;
      const lines = [
        `${title || 'Book Title'}`,
        `Copyright © ${year} ${author || 'Author'}. All rights reserved.`,
        'No part of this book may be reproduced without permission.',
        isbn ? `ISBN ${isbn}` : 'ISBN',
        publisher ? `Published by ${publisher}` : '',
      ].filter(Boolean);
      return { name: 'Copyright', elements: [textEl({ x: a.x, y: a.y + a.h - 40, w: a.w * 0.8, h: 40 }, lines.map((l) => `<p>${l}</p>`).join(''), 'small', { valign: 'bottom' })] };
    },
  },
  {
    id: 'dedication',
    name: 'Dedication',
    group: 'Front matter',
    build: (c) => {
      const a = area(c);
      return { name: 'Dedication', elements: [textEl({ x: a.x, y: a.y + a.h * 0.26, w: a.w, h: 30 }, para('For the seekers.'), 'subtitle')] };
    },
  },
  {
    id: 'contents',
    name: 'Contents',
    group: 'Front matter',
    build: (c) => {
      const a = area(c);
      return {
        name: 'Contents',
        elements: [
          textEl({ x: a.x, y: a.y + 10, w: a.w, h: 16 }, para('Contents'), 'chapter'),
          tocEl({ x: a.x, y: a.y + 40, w: a.w, h: a.h - 40 }),
        ],
      };
    },
  },
  { id: 'blank', name: 'Blank page', group: 'Front matter', build: () => ({ elements: [] }) },

  // ---------- spreads ----------
  {
    id: 'spread-full',
    name: 'Picture across the spread',
    group: 'Spreads',
    spread: true,
    build: (c) => ({ elements: [imageEl({ x: -c.b, y: -c.b, w: 2 * c.W + 2 * c.b, h: c.H + 2 * c.b })], right: { elements: [] } }),
  },
  {
    id: 'spread-text-over',
    name: 'Spread with text panel',
    group: 'Spreads',
    spread: true,
    build: (c) => {
      const rm = { l: c.m.r, r: c.m.l };
      const w = c.W - rm.l - rm.r - 10;
      return {
        elements: [imageEl({ x: -c.b, y: -c.b, w: 2 * c.W + 2 * c.b, h: c.H + 2 * c.b })],
        right: {
          elements: [
            textEl({ x: rm.l + 10, y: c.m.t + 10, w, h: 80 }, para('Text set on a panel over the picture.'), 'lead', { fill: solid('#ffffffd9'), padding: 8, valign: 'middle' }),
          ],
        },
      };
    },
  },
  {
    id: 'spread-picture-text',
    name: 'Picture left, text right',
    group: 'Spreads',
    spread: true,
    build: (c) => {
      const rl = c.m.r; // right page inside margin
      const rr = c.m.l;
      return {
        elements: [imageEl({ x: -c.b, y: -c.b, w: c.W + c.b, h: c.H + 2 * c.b })],
        right: {
          elements: [
            textEl({ x: rl, y: c.m.t + 20, w: c.W - rl - rr, h: 22 }, para('Heading'), 'chapter'),
            textEl({ x: rl, y: c.m.t + 48, w: c.W - rl - rr, h: c.H - c.m.t - c.m.b - 48 }, para('Text for the facing page goes here.'), 'body'),
          ],
        },
      };
    },
  },
  {
    id: 'spread-two-pictures',
    name: 'Picture on each page',
    group: 'Spreads',
    spread: true,
    build: (c) => ({ elements: [imageEl({ x: -c.b, y: -c.b, w: c.W + c.b, h: c.H + 2 * c.b })], right: { elements: [imageEl({ x: 0, y: -c.b, w: c.W + c.b, h: c.H + 2 * c.b })] } }),
  },
];

export function templateById(id: string): PageTemplate | undefined {
  return TEMPLATES.find((t) => t.id === id);
}

export function templateCtx(book: Book, profile: PrinterProfile, margins: { top: number; bottom: number; inside: number; outside: number }, side: 'left' | 'right'): TemplateCtx {
  return {
    W: profile.trim.w,
    H: profile.trim.h,
    b: profile.bleed,
    side,
    m: { l: side === 'left' ? margins.outside : margins.inside, r: side === 'left' ? margins.inside : margins.outside, t: margins.top, b: margins.bottom },
    book,
  };
}

/** Carry pictures and text from the old layout into the new one's matching slots. */
export function carryOver(oldEls: Element[], fresh: Element[]): Element[] {
  const images = oldEls.filter((e): e is ImageElement => e.type === 'image' && Boolean(e.assetId));
  const texts = oldEls.filter((e): e is TextElement => e.type === 'text');
  const used = new Set<string>();
  return fresh.map((el) => {
    if (el.type === 'image') {
      const src = images.shift();
      return src ? { ...el, assetId: src.assetId, adjust: src.adjust, flipX: src.flipX } : el;
    }
    if (el.type === 'text') {
      const match = texts.find((t) => !used.has(t.id) && t.styleId === el.styleId);
      if (match) {
        used.add(match.id);
        return { ...el, html: match.html };
      }
    }
    return el;
  });
}

export function applyTemplate(page: DesignPage, result: TemplateResult, keep: boolean): DesignPage {
  return {
    ...page,
    elements: keep ? carryOver(page.elements, result.elements) : result.elements,
    background: result.background ?? page.background,
    name: page.name || result.name || '',
    chrome: result.chrome ?? page.chrome,
    tocTitle: result.tocTitle ?? page.tocTitle,
  };
}

// ---------- covers ----------

export interface CoverTemplate {
  id: string;
  name: string;
  build(book: Book, profile: PrinterProfile, spine: number): { background: Fill; elements: Element[] };
}

export const COVER_TEMPLATES: CoverTemplate[] = [
  {
    id: 'classic',
    name: 'Classic emblem',
    build: (book, profile, spine) => {
      const g = coverGeometry(profile, spine);
      const o = (r: { x: number; y: number; w: number; h: number }) => ({ x: r.x - profile.bleed, y: r.y - profile.bleed, w: r.w, h: r.h });
      const f = o(g.frontSafe);
      const bk = o(g.backSafe);
      const sp = o(g.spineSafe);
      const gold = '#c9a45c';
      const cream = '#f3ead7';
      return {
        background: solid('#14122b'),
        elements: [
          shapeEl(f, { fill: NO_FILL, stroke: { width: 0.8, color: gold }, double: true }),
          textEl({ x: f.x + 10, y: f.y + 18, w: f.w - 20, h: 60 }, para(book.meta.title || 'Book Title'), 'title', { color: cream, sizePt: 42 }),
          textEl({ x: f.x + 10, y: f.y + 84, w: f.w - 20, h: 20 }, para(book.meta.subtitle || ''), 'subtitle', { color: cream }),
          shapeEl({ x: f.x + f.w / 2 - 24, y: f.y + f.h / 2 - 6, w: 48, h: 48 }, { shape: 'ornament', ornament: 'sun', fill: solid(gold), stroke: { width: 1.4, color: gold } }),
          textEl({ x: f.x + 10, y: f.y + f.h - 28, w: f.w - 20, h: 12 }, para(book.meta.author || 'Author'), 'label', { color: gold, sizePt: 15 }),
          textEl({ x: bk.x + 12, y: bk.y + 22, w: bk.w - 24, h: 110 }, para('A short description of the book for the back cover.'), 'lead', { color: cream, sizePt: 14 }),
          shapeEl({ x: bk.x + bk.w - 50, y: bk.y + bk.h - 30, w: 50, h: 30 }, { fill: solid('#ffffff'), name: 'Barcode space' }),
          textEl(sp, para(`${book.meta.title}  ·  ${book.meta.author}`), 'label', { vertical: true, color: cream, sizePt: Math.min(13, spine * 1.2), valign: 'middle', align: 'center', name: 'Spine' }),
        ],
      };
    },
  },
  {
    id: 'wrap-art',
    name: 'Full-wrap artwork',
    build: (book, profile, spine) => {
      const g = coverGeometry(profile, spine);
      const o = (r: { x: number; y: number; w: number; h: number }) => ({ x: r.x - profile.bleed, y: r.y - profile.bleed, w: r.w, h: r.h });
      const f = o(g.frontSafe);
      const bk = o(g.backSafe);
      const sp = o(g.spineSafe);
      return {
        background: solid('#14122b'),
        elements: [
          imageEl({ x: -profile.bleed, y: -profile.bleed, w: g.width, h: g.height }, { name: 'Wrap artwork' }),
          textEl({ x: f.x, y: f.y + 10, w: f.w, h: 70 }, para(book.meta.title || 'Book Title'), 'title', { color: '#ffffff', sizePt: 46, fill: NO_FILL }),
          textEl({ x: f.x, y: f.y + f.h - 16, w: f.w, h: 14 }, para(book.meta.author || 'Author'), 'label', { color: '#ffffff', sizePt: 15 }),
          textEl({ x: bk.x + 10, y: bk.y + 16, w: bk.w - 20, h: 58 }, para('A short description of the book for the back cover.'), 'lead', { color: '#f3ead7', sizePt: 14, fill: solid('#14122bb8'), padding: 9, valign: 'middle' }),
          shapeEl({ x: bk.x + bk.w - 50, y: bk.y + bk.h - 30, w: 50, h: 30 }, { fill: solid('#ffffff'), name: 'Barcode space' }),
          textEl(sp, para(`${book.meta.title}  ·  ${book.meta.author}`), 'label', { vertical: true, color: '#ffffff', sizePt: Math.min(13, spine * 1.2), valign: 'middle', align: 'center', name: 'Spine' }),
        ],
      };
    },
  },
  {
    id: 'front-art',
    name: 'Artwork on the front',
    build: (book, profile, spine) => {
      const g = coverGeometry(profile, spine);
      const o = (r: { x: number; y: number; w: number; h: number }) => ({ x: r.x - profile.bleed, y: r.y - profile.bleed, w: r.w, h: r.h });
      const f = o(g.frontSafe);
      const bk = o(g.backSafe);
      const sp = o(g.spineSafe);
      const frontX = g.front.x - profile.bleed;
      return {
        background: solid('#f3ead7'),
        elements: [
          imageEl({ x: frontX, y: -profile.bleed, w: g.width - g.front.x, h: g.height }, { name: 'Front artwork' }),
          textEl({ x: f.x, y: f.y + f.h * 0.62, w: f.w, h: 62 }, para(book.meta.title || 'Book Title'), 'title', { color: '#14122b', fill: solid('#f3ead7e6'), padding: 6, valign: 'middle', sizePt: 36 }),
          textEl({ x: f.x, y: f.y + f.h - 16, w: f.w, h: 14 }, para(book.meta.author || 'Author'), 'label', { color: '#14122b', sizePt: 14, fill: solid('#f3ead7e6') }),
          textEl({ x: bk.x + 12, y: bk.y + 22, w: bk.w - 24, h: 110 }, para('A short description of the book for the back cover.'), 'lead', { color: '#14122b', sizePt: 14 }),
          shapeEl({ x: bk.x + bk.w - 50, y: bk.y + bk.h - 30, w: 50, h: 30 }, { fill: solid('#ffffff'), stroke: { width: 0.2, color: '#999' }, name: 'Barcode space' }),
          textEl(sp, para(`${book.meta.title}  ·  ${book.meta.author}`), 'label', { vertical: true, color: '#14122b', sizePt: Math.min(13, spine * 1.2), valign: 'middle', align: 'center', name: 'Spine' }),
        ],
      };
    },
  },
];

/**
 * When the spine width changes, keep the front cover where it was relative to
 * its board, centre spine items on the new spine and stretch full-wrap items.
 */
export function respine(elements: Element[], profile: PrinterProfile, from: number, to: number): Element[] {
  const d = to - from;
  if (!d) return elements;
  const g = coverGeometry(profile, from);
  const spineL = g.spineRect.x - profile.bleed;
  const spineR = spineL + from;
  return elements.map((el) => {
    const cx = el.x + el.w / 2;
    if (el.x <= spineL && el.x + el.w >= spineR) return { ...el, w: el.w + d };
    if (cx > spineR) return { ...el, x: el.x + d };
    if (cx >= spineL) {
      const wasSpineWide = el.type === 'text' && Math.abs(el.w - from) < 0.01;
      return { ...el, x: el.x + d / 2 - (wasSpineWide ? d / 2 : 0), w: wasSpineWide ? to : el.w };
    }
    return el;
  });
}

