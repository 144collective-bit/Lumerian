// The books on the shelf, as built by scripts/build-library.mjs into public/library.

export interface Chapter {
  id: string; title: string; sub: string; words: number; plate: string | null;
  /** first and last printed page */
  at: number; to: number;
  glyph?: string;
}
export interface Book {
  id: string; title: string; volume?: string; short: string; author: string; year: number;
  /** the giant halftone words behind the shelf: Greek on the left, Hebrew on the right */
  words: [string, string];
  cover: string | null; chapters: Chapter[];
}
export interface Index { built: string; books: Book[] }

export type Block =
  | { t: 'p' | 'q' | 'c' | 'h'; x: string; pg?: number; pg2?: number; n?: string[] }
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

export const ROMAN = (sub: string) => sub.match(/([IVXL]+)$/)?.[1] ?? '';
export const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
