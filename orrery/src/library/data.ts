// The books on the shelf, as built by scripts/build-library.mjs into public/library.

export interface Chapter {
  id: string; title: string; sub: string; words: number; plate: string | null;
  /** first and last printed page (a book of the Bible has none) */
  at: number | null; to: number | null;
  glyph?: string;
  /** a book of the Bible: its number in the volume, how many chapters it has, and its title in full */
  no?: string; chs?: number; full?: string;
  /** verses in each of its chapters (see refs.ts) */
  vs?: number[];
}
export interface Book {
  id: string; title: string; volume?: string; short: string; author: string; year: number;
  /** a Greek and a Hebrew word for the book (no longer shown behind the shelf) */
  words: [string, string];
  cover: string | null; chapters: Chapter[];
  /** what the entries in its contents are called, if not chapters (the Bible's are books) */
  parts?: string;
}
export interface Index { built: string; books: Book[] }

export type Block =
  | { t: 'p' | 'q' | 'c' | 'h'; x: string; pg?: number; pg2?: number; n?: string[]; /** verse number */ v?: number }
  | { t: 'img'; src: string };
export interface ChapterText { blocks: Block[]; notes: { n: string; x: string }[] }

const base = import.meta.env.BASE_URL;
export const url = (path: string) => base + path;

export async function loadIndex(): Promise<Index> {
  const res = await fetch(url('library/index.json'));
  if (!res.ok) throw new Error('The library index could not be loaded.');
  return res.json();
}

const cache = new Map<string, Promise<ChapterText>>();
export function loadChapter(book: string, ch: string): Promise<ChapterText> {
  const key = `${book}/${ch}`;
  let p = cache.get(key);
  if (!p) {
    p = fetch(url(`library/text/${key}.json`)).then((r) => { if (!r.ok) throw new Error('missing'); return r.json(); });
    p.catch(() => cache.delete(key));
    cache.set(key, p);
  }
  return p;
}

/** Search index: chapters, then [chapter, block, plain text] for every paragraph. */
export interface SearchIndex { c: [string, string][]; p: [number, number, string][] }
let searchIndex: Promise<SearchIndex> | null = null;
export function loadSearch(): Promise<SearchIndex> {
  searchIndex ??= fetch(url('library/search.json')).then((r) => r.json());
  searchIndex.catch(() => { searchIndex = null; });
  return searchIndex;
}

/** The books grouped by author, authors by surname, each author's books in the order published. */
export function byAuthor(books: Book[]): { author: string; books: Book[] }[] {
  const m = new Map<string, Book[]>();
  for (const b of [...books].sort((a, c) => a.year - c.year)) m.set(b.author, [...(m.get(b.author) ?? []), b]);
  const surname = (a: string) => a.split(' ').pop()!;
  return [...m].map(([author, bs]) => ({ author, books: bs })).sort((a, c) => surname(a.author).localeCompare(surname(c.author)));
}
/** "Volume I · Science" as "Vol. I" */
export const volNo = (volume: string) => volume.split(' · ')[0].replace('Volume', 'Vol.');

export const ROMAN = (sub: string) => sub.match(/([IVXL]+)$/)?.[1] ?? '';
/** Lets a very long number (Hall prints one of 51 digits) go on to the next line after a comma, though never after its first, which would strand a "1,". Adds no characters, so highlights keep their places. */
export const breakable = (html: string) => html.replace(/(?:\d{1,3},){5,}/g, (n) => n.replace(/,/g, (c, i) => (i < 4 ? c : ',<wbr>')));
export const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));

// ---------- searching ----------
/**
 * Text folded for searching: lower case, curly quotes straightened, accents dropped (é is e). Character by character,
 * so a folded passage is exactly as long as the original and a match in one marks the same place in the other.
 */
const FOLD: Record<string, string> = { '’': "'", '‘': "'", '“': '"', '”': '"' };
export const fold = (s: string) => s.replace(/[^\x00-\x40\x5b-\x7f]/g, (c) => {
  if (FOLD[c]) return FOLD[c];
  const l = c.toLowerCase(), base = l.normalize('NFD')[0];
  return base.length === 1 && l.length === 1 ? base : c;
});
/** A search term matches at the start of a word: "art" finds art and artist, not heart. */
const escRe = (t: string) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
export const termRe = (terms: string[], flags = '') => new RegExp(`(^|[^\\p{L}\\p{N}])(${terms.map(escRe).join('|')})`, 'u' + flags);
/** Where the terms start in a folded passage, as [from, to] pairs, in order. */
export function hitRanges(folded: string, terms: string[]): [number, number][] {
  const re = termRe(terms, 'g'), out: [number, number][] = [];
  for (const m of folded.matchAll(re)) { const from = m.index! + m[1].length; out.push([from, from + m[2].length]); }
  return out;
}
