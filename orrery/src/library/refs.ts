// Chapter and verse. A book of the Bible is one entry in its volume, built as a heading for each chapter (when it
// has more than one) followed by a block for each verse; `vs` holds how many verses each chapter has. From that a
// block's place in the text gives its chapter and verse, and a reference such as "John 3:16" gives its block.
import type { Book, Chapter } from './data';

/** v is 0 for the chapter's heading */
export interface Ref { ch: number; v: number }

const head = (c: Chapter) => (c.vs!.length > 1 ? 1 : 0);

/** The chapter and verse of a block, or null in a book without verses. */
export function refOf(c: Chapter, block: number): Ref | null {
  if (!c.vs) return null;
  const h = head(c);
  let i = Math.max(0, block);
  for (let k = 0; k < c.vs.length; k++) {
    const n = c.vs[k] + h;
    if (i < n) return { ch: k + 1, v: Math.max(0, i - h + 1) };
    i -= n;
  }
  return { ch: c.vs.length, v: c.vs[c.vs.length - 1] };
}

/** The block of a chapter and verse (verse 0, or none: the chapter's heading, or its first verse where it has none). */
export function blockOf(c: Chapter, ch: number, v = 0): number | null {
  if (!c.vs || ch < 1 || ch > c.vs.length || v < 0 || v > c.vs[ch - 1]) return null;
  const h = head(c);
  let i = 0;
  for (let k = 0; k < ch - 1; k++) i += c.vs[k] + h;
  return i + (v ? h + v - 1 : 0);
}

/** "Psalm 23:4", "John 3" for a whole chapter, "Jude 5" in a book of one chapter. */
export function refLabel(c: Chapter, r: Ref): string {
  const name = c.title === 'Psalms' ? 'Psalm' : c.title;
  if (c.vs!.length === 1) return r.v ? `${name} ${r.v}` : name;
  return r.v ? `${name} ${r.ch}:${r.v}` : `${name} ${r.ch}`;
}
/** Where a block is, in words: its verse in the Bible, else the chapter's title. */
export const whereLabel = (c: Chapter, block: number): string => { const r = refOf(c, block); return r ? refLabel(c, r) : c.title; };

// short names a reader might type that are not simply the start of the book's name
const ALIAS: Record<string, string> = {
  ps: 'psalms', psa: 'psalms', psalm: 'psalms', song: 'songofsolomon', songs: 'songofsolomon', songofsongs: 'songofsolomon', sos: 'songofsolomon', canticles: 'songofsolomon',
  gn: 'genesis', lv: 'leviticus', nm: 'numbers', dt: 'deuteronomy', jgs: 'judges', '1kgs': '1kings', '2kgs': '2kings',
  mt: 'matthew', mk: 'mark', mr: 'mark', lk: 'luke', jn: 'john', '1jn': '1john', '2jn': '2john', '3jn': '3john',
  jas: 'james', phil: 'philippians', phm: 'philemon', philem: 'philemon', revelations: 'revelation', apocalypse: 'revelation',
};

export interface Found { book: Book; i: number; block: number; label: string }

/**
 * A typed reference: "john 3:16", "ps 23", "1 cor 13.4", "II Kings 2", "jude 5". The book may be shortened to
 * the start of its name. Null when the text is not a reference, or names a chapter or verse that does not exist.
 */
export function parseRef(books: Book[], text: string): Found | null {
  const m = text.trim().toLowerCase().match(/^((?:[1-3]|i{1,3})\s+)?([a-z][a-z .]*?|[1-3][a-z][a-z .]*?)\.?\s*(\d{1,3})(?:\s*[:.,\s]\s*(\d{1,3}))?$/);
  if (!m) return null;
  const ord = m[1] ? String(/^i/.test(m[1]) ? m[1].trim().length : +m[1]) : '';
  let name = ord + m[2].replace(/[ .]/g, '');
  if (name.replace(/^\d/, '').length < 2) return null;
  name = ALIAS[name] ?? name;
  const all = books.flatMap((book) => book.chapters.map((c, i) => ({ book, c, i, key: c.title.toLowerCase().replace(/ /g, '') })).filter((x) => x.c.vs));
  const hit = all.find((x) => x.key === name) ?? all.find((x) => x.key.startsWith(name));
  if (!hit) return null;
  const a = +m[3], b = m[4] === undefined ? undefined : +m[4];
  // in a book of one chapter a lone number is the verse
  const [ch, v] = hit.c.vs!.length === 1 && b === undefined ? [1, a] : [a, b ?? 0];
  const block = blockOf(hit.c, ch, v);
  if (block === null || (b !== undefined && v < 1)) return null;
  return { book: hit.book, i: hit.i, block, label: refLabel(hit.c, { ch, v }) };
}
