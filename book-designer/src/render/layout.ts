import { interiorMargins, requiredSpineQuiet, type Margins, type Rect } from '../geometry';
import type { Book, FlowSection, PageEntry } from '../model/types';
import type { PrinterProfile } from '../profiles';
import { assetsVersion } from './assets';
import { bookCss } from './css';
import { FLOW_GAP_MM, flowHtml } from './flow';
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
  folio: number | null;
  runningTitle: string;
}

export interface FlowLayout {
  html: string;
  count: number;
}

export interface BookLayout {
  pages: PageInstance[];
  flows: Record<string, FlowLayout>;
  margins: Margins;
  raised: (keyof Margins)[];
  requiredSpine: number;
  firstPage: Record<string, number>;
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

function measureFlow(section: FlowSection, book: Book, w: number, h: number, host: HTMLElement): FlowLayout {
  const key = JSON.stringify([section.markdown, section.title, section.label, section.showTitle, section.dropCap, w, h, book.styles, assetsVersion.peek()]);
  const hit = flowCache.get(key);
  if (hit) return hit;
  const html = flowHtml(section, book, w, h);
  const el = document.createElement('div');
  el.className = `flow${section.dropCap ? ' dropcap' : ''}`;
  el.style.cssText = `position:absolute;left:0;top:0;width:${w}mm;height:${h}mm;column-width:${w}mm;column-gap:${FLOW_GAP_MM}mm;column-fill:auto`;
  el.innerHTML = html;
  host.appendChild(el);
  const px = measurePxPerMm();
  const step = (w + FLOW_GAP_MM) * px;
  const count = Math.max(1, Math.round((el.scrollWidth + FLOW_GAP_MM * px) / step));
  el.remove();
  const result = { html, count };
  if (flowCache.size > 200) flowCache.clear();
  flowCache.set(key, result);
  return result;
}

export function usedFonts(book: Book): string[] {
  return Object.values(book.styles).map((s) => s.font);
}

function buildPages(book: Book, flows: Record<string, FlowLayout>): { pages: PageInstance[]; firstPage: Record<string, number> } {
  const pages: PageInstance[] = [];
  const firstPage: Record<string, number> = {};
  const add = (entry: PageEntry | null, entryIndex: number, sub: number, blank = false) => {
    const index = pages.length;
    const physical = index + 1;
    const folioNo = physical - book.numbering.startAt + 1;
    const showFolio = !blank && entry ? entry.chrome.folio : false;
    pages.push({
      index,
      side: sideOf(index),
      entryId: entry?.id ?? null,
      entryIndex,
      sub,
      blank,
      folio: showFolio && folioNo >= 1 ? folioNo : null,
      runningTitle: entry ? (entry.type === 'flow' ? entry.title : entry.name) : '',
    });
  };
  book.pages.forEach((entry, i) => {
    if (entry.type === 'flow') {
      if (entry.startOnRight && sideOf(pages.length) === 'left') add(null, i, 0, true);
      firstPage[entry.id] = pages.length;
      for (let s = 0; s < flows[entry.id].count; s++) add(entry, i, s);
    } else {
      firstPage[entry.id] = pages.length;
      add(entry, i, 0);
    }
  });
  return { pages, firstPage };
}

/**
 * Lay the book out into physical pages. The spine-side quiet area grows with
 * page count and the page count depends on the text width, so this repeats
 * until the gutter is wide enough for the final page count.
 */
export async function computeLayout(book: Book, profile: PrinterProfile, previousPages = 0): Promise<BookLayout> {
  await loadFonts(usedFonts(book));
  const host = document.createElement('div');
  host.style.cssText = 'position:absolute;left:-100000px;top:0;visibility:hidden;contain:layout';
  document.body.appendChild(host);
  try {
    let assumed = previousPages || book.pages.length;
    for (let pass = 0; ; pass++) {
      const { margins, raised } = interiorMargins(profile, book.margins, assumed);
      installBookCss(book, profile, margins);
      const tb = textBlock(profile, margins, 'right');
      const flows: Record<string, FlowLayout> = {};
      for (const entry of book.pages) {
        if (entry.type === 'flow') flows[entry.id] = measureFlow(entry, book, tb.w, tb.h, host);
      }
      const { pages, firstPage } = buildPages(book, flows);
      const requiredSpine = requiredSpineQuiet(profile, pages.length);
      if (margins.inside >= requiredSpine || pass >= 3) {
        return { pages, flows, margins, raised: interiorMargins(profile, book.margins, pages.length).raised, requiredSpine, firstPage };
      }
      assumed = pages.length;
    }
  } finally {
    host.remove();
  }
}
