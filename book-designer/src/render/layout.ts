import { interiorMargins, requiredSpineQuiet, type Margins, type Rect } from '../geometry';
import type { Book, FlowSection, PageEntry } from '../model/types';
import type { PrinterProfile } from '../profiles';
import { assetsVersion } from './assets';
import { bookCss } from './css';
import { FLOW_GAP_MM, flowClass, flowHtml } from './flow';
import { placeFootnotes } from './footnotes';
import { marked } from 'marked';
import { findStrings, indexGroups, indexHtml, indexSection, type IndexHit } from '../model/indexing';
import { chapterMarkdown } from '../model/notes';
import { matterOf, roman as romanNumeral } from '../model/matter';
import { loadFonts } from './fonts';

/** One physical page of the printed book. */
export interface PageInstance {
  index: number;
  /** Page 1 is a right-hand page; after that pages pair into spreads. */
  side: 'left' | 'right';
  entryId: string | null;
  entryIndex: number;
  /** Page number within a flowing chapter. */
  sub: number;
  /** A blank page inserted so a chapter can start on the right. */
  blank: boolean;
  /** Printed page number, or null where none is printed. */
  folio: string | null;
  runningTitle: string;
}

export interface FlowLayout {
  html: string;
  count: number;
  /** Index terms found in this flow: which of its pages each landed on. */
  hits?: { t: string; k: number; sub: number; note: boolean }[];
}

export interface BookLayout {
  pages: PageInstance[];
  flows: Record<string, FlowLayout>;
  margins: Margins;
  raised: (keyof Margins)[];
  requiredSpine: number;
  firstPage: Record<string, number>;
  /** The page number each page would carry (roman in front matter), for contents lists. */
  labels: string[];
  /** Set when the book is too long for the printer's gutter rule: the gutter it would need. */
  gutterShort?: number;
  /** Where each index term was found, by term id. */
  index?: Record<string, IndexHit[]>;
}

export function sideOf(index: number): 'left' | 'right' {
  return index % 2 === 0 ? 'right' : 'left';
}

/** Text block for a page side, in trim coordinates. */
export function textBlock(profile: PrinterProfile, m: Margins, side: 'left' | 'right'): Rect {
  const left = side === 'left' ? m.outside : m.inside;
  return { x: left, y: m.top, w: profile.trim.w - m.inside - m.outside, h: profile.trim.h - m.top - m.bottom };
}

/** Physical pages grouped into spreads: [p1], [p2, p3], [p4, p5], … */
export function spreads(layout: BookLayout): { left?: PageInstance; right?: PageInstance }[] {
  const out: { left?: PageInstance; right?: PageInstance }[] = [];
  for (const p of layout.pages) {
    if (p.side === 'right') {
      if (p.index === 0) out.push({ right: p });
      else out[out.length - 1].right = p;
    } else out.push({ left: p });
  }
  return out;
}

export function spreadIndexOf(pageIndex: number): number {
  return Math.floor((pageIndex + 1) / 2);
}

let styleEl: HTMLStyleElement | null = null;
/** Install the book's stylesheet in the document (shared by the editor, thumbnails, measuring and print). */
export function installBookCss(book: Book, profile: PrinterProfile, margins: Margins) {
  if (!styleEl) {
    styleEl = document.createElement('style');
    styleEl.id = 'book-css';
    document.head.appendChild(styleEl);
  }
  const css = bookCss(book, profile.trim.h - margins.top - margins.bottom);
  if (styleEl.textContent !== css) styleEl.textContent = css;
}

let pxPerMm = 0;
function measurePxPerMm(): number {
  if (pxPerMm) return pxPerMm;
  const d = document.createElement('div');
  d.style.cssText = 'position:absolute;visibility:hidden;width:1000mm;height:1px';
  document.body.appendChild(d);
  pxPerMm = d.getBoundingClientRect().width / 1000;
  d.remove();
  return pxPerMm;
}

const flowCache = new Map<string, FlowLayout>();

function measureFlow(section: FlowSection, book: Book, w: number, h: number, host: HTMLElement, generated?: string): FlowLayout {
  const prepared = generated !== undefined ? { markdown: generated, notes: [] } : chapterMarkdown(section, book);
  const terms = section.generated === 'index' ? null : book.index?.terms.length ? book.index.terms.map((t) => [t.id, findStrings(t)]) : null;
  const key = JSON.stringify([prepared.markdown, prepared.notes, terms, section.generated, section.title, section.label, section.showTitle, section.dropCap, section.small, w, h, book.styles, book.design, assetsVersion.peek()]);
  const hit = flowCache.get(key);
  if (hit) return hit;
  // A Notes section made from the chapters' notes takes no pages while it has none.
  if (section.generated && !prepared.markdown.trim()) return { html: '', count: 0 };
  let html = flowHtml(section, book, w, h, prepared);
  const el = document.createElement('div');
  el.className = flowClass(section);
  el.lang = book.meta.language || 'en';
  el.style.cssText = `position:absolute;left:0;top:0;width:${w}mm;height:${h}mm;column-width:${w}mm;column-gap:${FLOW_GAP_MM}mm;column-fill:auto`;
  el.innerHTML = html;
  host.appendChild(el);
  const px = measurePxPerMm();
  if (html.includes('fn-store')) {
    try {
      placeFootnotes(el, w, h, px);
    } catch (err) {
      // Better a page with its notes missing than no layout at all; preflight reports it.
      console.error('Footnotes could not be placed', err);
    }
    html = el.innerHTML;
  }
  const step = (w + FLOW_GAP_MM) * px;
  const count = Math.max(1, Math.round((el.scrollWidth + FLOW_GAP_MM * px) / step));
  let hits: FlowLayout['hits'];
  if (terms) {
    const left = el.getBoundingClientRect().left;
    hits = [...el.querySelectorAll<HTMLElement>('.ix')].map((s) => ({
      t: s.dataset.ix!,
      k: Number(s.dataset.k),
      sub: Math.max(0, Math.min(count - 1, Math.floor((s.getBoundingClientRect().left - left + 1) / step))),
      note: Boolean(s.closest('.fn-area')),
    }));
  }
  el.remove();
  const result: FlowLayout = { html, count, hits };
  if (flowCache.size > 200) flowCache.clear();
  flowCache.set(key, result);
  return result;
}

const inlineMd = (md: string) => marked.parseInline(md, { async: false }) as string;

/** Every place an index term was found, with its page and printed number. */
function indexHits(book: Book, flows: Record<string, FlowLayout>, built: { firstPage: Record<string, number>; labels: string[] }): Record<string, IndexHit[]> {
  const out: Record<string, IndexHit[]> = {};
  for (const t of book.index?.terms ?? []) out[t.id] = [];
  for (const e of book.pages) {
    const f = e.type === 'flow' ? flows[e.id] : undefined;
    if (!f?.hits || !f.count) continue;
    const first = built.firstPage[e.id];
    for (const h of f.hits) {
      const page = first + h.sub;
      (out[h.t] ??= []).push({ page, label: built.labels[page] ?? String(page + 1), note: h.note, entryId: e.id, k: h.k });
    }
  }
  return out;
}

export function usedFonts(book: Book): string[] {
  return Object.values(book.styles).map((s) => s.font);
}

function buildPages(book: Book, flows: Record<string, FlowLayout>): { pages: PageInstance[]; firstPage: Record<string, number>; labels: string[] } {
  const pages: PageInstance[] = [];
  const firstPage: Record<string, number> = {};
  const add = (entry: PageEntry | null, entryIndex: number, sub: number, blank = false) => {
    pages.push({
      index: pages.length,
      side: sideOf(pages.length),
      entryId: entry?.id ?? null,
      entryIndex,
      sub,
      blank,
      folio: null,
      runningTitle: entry ? (entry.type === 'flow' ? entry.title : entry.name) : '',
    });
  };
  book.pages.forEach((entry, i) => {
    if (entry.type === 'flow' && !flows[entry.id].count) {
      firstPage[entry.id] = pages.length;
      return;
    }
    if (entry.startOnRight && sideOf(pages.length) === 'left') add(null, i, 0, true);
    firstPage[entry.id] = pages.length;
    if (entry.type === 'flow') for (let s = 0; s < flows[entry.id].count; s++) add(entry, i, s);
    else add(entry, i, 0);
  });

  // Page numbers. Publisher style counts the front matter in roman numerals
  // and starts the main text again at 1.
  const roman = book.numbering.frontMatter === 'roman';
  const bodyStart = roman ? pages.findIndex((p) => !p.blank && p.entryIndex >= 0 && matterOf(book.pages[p.entryIndex]) !== 'front') : -1;
  const labels = pages.map((p) => {
    if (roman && bodyStart >= 0) return p.index < bodyStart ? romanNumeral(p.index + 1).toLowerCase() : String(p.index - bodyStart + 1);
    const n = p.index + 1 - book.numbering.startAt + 1;
    return n >= 1 ? String(n) : '';
  });
  for (const p of pages) {
    const entry = p.blank ? null : book.pages[p.entryIndex];
    if (entry?.chrome.folio && labels[p.index]) p.folio = labels[p.index];
  }
  return { pages, firstPage, labels };
}

/**
 * Lay the book out into physical pages. The spine-side quiet area grows with
 * page count and the page count depends on the text width, so this repeats
 * until the gutter is wide enough for the final page count.
 * `aside` is for a book other than the one on screen, whose styles stay in place.
 */
export async function computeLayout(book: Book, profile: PrinterProfile, previousPages = 0, aside = false): Promise<BookLayout> {
  await loadFonts(usedFonts(book));
  // nothing below waits, so no other layout can come between
  const own = styleEl?.textContent;
  const host = document.createElement('div');
  host.style.cssText = 'position:absolute;left:-100000px;top:0;visibility:hidden;contain:layout';
  document.body.appendChild(host);
  try {
    let assumed = previousPages || book.pages.length;
    // The gutter widens with page count and a narrower text block makes more
    // pages, so a very long book can need more gutter than a page can give.
    const maxGutter = profile.trim.w * 0.3;
    let last: BookLayout | null = null;
    for (let pass = 0; ; pass++) {
      const { margins, raised } = interiorMargins(profile, book.margins, assumed);
      installBookCss(book, profile, margins);
      const tb = textBlock(profile, margins, 'right');
      const flows: Record<string, FlowLayout> = {};
      const ixSection = indexSection(book);
      for (const entry of book.pages) {
        if (entry.type === 'flow' && entry !== ixSection) flows[entry.id] = measureFlow(entry, book, tb.w, tb.h, host);
      }
      // The index lists page numbers, and pages after it move with its length:
      // set it, number the pages, and set it again until it settles.
      let built = buildPages(book, ixSection ? { ...flows, [ixSection.id]: { html: '', count: 0 } } : flows);
      let index = indexHits(book, flows, built);
      if (ixSection) {
        let html = '';
        for (let round = 0; round < 3; round++) {
          const next = indexHtml(indexGroups(book.index?.terms ?? [], index), inlineMd);
          if (round && next === html) break;
          html = next;
          flows[ixSection.id] = measureFlow(ixSection, book, tb.w, tb.h, host, html);
          built = buildPages(book, flows);
          index = indexHits(book, flows, built);
        }
      }
      const { pages, firstPage, labels } = built;
      const requiredSpine = requiredSpineQuiet(profile, pages.length);
      const result: BookLayout = { pages, flows, margins, raised, requiredSpine, firstPage, labels, index };
      if (margins.inside >= requiredSpine) return result;
      if (requiredSpine > maxGutter || pass >= 5) {
        // Keep a layout made with its own margins, and say how far short it is.
        const keep = last && last.margins.inside <= maxGutter ? last : result;
        if (keep !== result) installBookCss(book, profile, keep.margins);
        return { ...keep, gutterShort: requiredSpine };
      }
      last = result;
      assumed = pages.length;
    }
  } finally {
    host.remove();
    if (aside && styleEl && own != null) styleEl.textContent = own;
  }
}
