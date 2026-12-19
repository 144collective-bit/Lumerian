import { designPage, para, textEl, tocEl } from './defaults';
import type { Book, DesignPage, Element } from './types';

const PT = 0.3528;
type Area = { x: number; y: number; w: number; h: number };

/** Entries the contents lists: titled chapters and sections, and part pages. */
export function contentsEntries(book: Book) {
  return book.pages.filter((e) => (e.type === 'flow' ? e.inToc && Boolean(e.title || e.label) : Boolean((e as DesignPage).tocTitle)));
}

/**
 * Contents pages for a book, over as many pages as the list needs. The first
 * page opens on the right and the rest alternate, so each continuation page
 * uses its own side's margins.
 */
export function contentsPages(book: Book, area: (side: 'left' | 'right') => Area): DesignPage[] {
  const listed = contentsEntries(book);
  const compact = listed.length > 20;
  const styleId = listed.length > 40 ? 'small' : 'body';
  const st = book.styles[styleId] ?? book.styles.body;
  const row = st.sizePt * st.leading * PT + (compact ? 1.3 : 3.2) + 0.4;
  const pages: DesignPage[] = [];
  const headH = 40;
  let from = 0;
  let partsLeft = listed.filter((e) => e.role === 'part').length;
  while (from < listed.length || pages.length === 0) {
    const first = pages.length === 0;
    const a = area(pages.length % 2 === 0 ? 'right' : 'left');
    const room = (first ? a.h - headH : a.h) - (partsLeft ? 5 : 0);
    // Part headings take a little more room than a row.
    const guess = listed.slice(from, from + Math.max(1, Math.floor(room / row)));
    const partRows = guess.filter((e) => e.role === 'part').length;
    const count = Math.max(1, Math.floor((room - partRows * 5) / row));
    partsLeft -= listed.slice(from, from + count).filter((e) => e.role === 'part').length;
    const els: Element[] = first
      ? [textEl({ x: a.x, y: a.y + 10, w: a.w, h: 16 }, para('Contents'), 'chapter'), tocEl({ x: a.x, y: a.y + headH, w: a.w, h: a.h - headH }, { range: { from, count }, compact, styleId })]
      : [tocEl({ x: a.x, y: a.y, w: a.w, h: a.h }, { range: { from, count }, compact, styleId })];
    pages.push(designPage({ name: first ? 'Contents' : 'Contents (continued)', role: 'contents', matter: 'front', startOnRight: first, elements: els }));
    from += count;
  }
  return pages;
}
