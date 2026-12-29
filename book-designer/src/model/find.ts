import type { Book, Element } from './types';

/**
 * Find and replace over the whole book: text boxes on the pages and the cover, chapters and their headings,
 * and the names pages carry in the contents list.
 */
export interface FindOptions {
  matchCase: boolean;
  wholeWord: boolean;
  /** Match this instead of words typed (the checks look for things that cannot be typed, such as two spaces). Global and Unicode. */
  pattern?: RegExp;
  /** Look in text boxes only: in a chapter, some of these are part of how it is written. */
  boxesOnly?: boolean;
}

/** One match, and where it is. `n` counts the matches before it in the same piece of text. */
export interface Hit {
  /** A page's id, or `cover`. */
  scope: string;
  kind: 'text' | 'chapter' | 'title' | 'label' | 'contents';
  /** The text box, for `text`. */
  el?: string;
  n: number;
  before: string;
  match: string;
  after: string;
}

/** The end of a paragraph: no match runs across it. */
export const PARAGRAPH = '\u2029';

/** Straight and curly quotes, and every kind of space, match each other. Same length in and out. */
const plain = (s: string) => s.replace(/[‘’‛′]/g, "'").replace(/[“”„″]/g, '"').replace(/[\u00a0\u2002-\u200a\u202f]/g, ' ');

/** A single line break counts as a space; an empty line ends the paragraph. */
const SPACE = '(?: |\\n(?!\\s*\\n))+';

/** Every match of the words in a plain text, as [start, end) positions. */
export function matchesIn(text: string, words: string, o: FindOptions): [number, number][] {
  if (o.pattern) return [...text.matchAll(o.pattern)].filter((m) => m[0]).map((m) => [m.index, m.index + m[0].length]);
  const q = plain(words);
  if (!q.trim()) return [];
  const body = q.split(/\s+/).map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join(SPACE);
  const edge = '[\\p{L}\\p{N}]';
  const re = new RegExp(o.wholeWord ? `(?<!${edge})${body}(?!${edge})` : body, o.matchCase ? 'gu' : 'giu');
  const out: [number, number][] = [];
  for (const m of plain(text).matchAll(re)) if (m[0]) out.push([m.index, m.index + m[0].length]);
  return out;
}

// ---------- text boxes ----------

/** One letter of a text box as it reads, and where it is written in the box's HTML. */
interface Letter { ch: string; from: number; to: number }

const NAMED: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: '\u00a0' };
const decode = (e: string) => {
  const num = e.match(/^&#(x?)([0-9a-f]+);$/i);
  if (num) return String.fromCodePoint(parseInt(num[2], num[1] ? 16 : 10));
  return NAMED[e.slice(1, -1).toLowerCase()] ?? null;
};

function lettersOf(html: string): Letter[] {
  const out: Letter[] = [];
  for (const m of html.matchAll(/<[^>]*>|&#?\w{1,8};|[\s\S]/g)) {
    const s = m[0], at = m.index, end = at + s.length;
    if (s[0] === '<' && s.length > 1) {
      if (/^<br\b/i.test(s)) out.push({ ch: '\n', from: at, to: end });
      else if (/^<\/(p|div|li|h\d)>/i.test(s)) out.push({ ch: PARAGRAPH, from: at, to: at });
      continue;
    }
    const ch = s.length > 1 ? decode(s) : s;
    if (ch === null) for (let i = 0; i < s.length; i++) out.push({ ch: s[i], from: at + i, to: at + i + 1 });
    // a letter outside the basic plane is two units long: the first stands for all of it
    else for (let i = 0; i < ch.length; i++) out.push({ ch: ch[i], from: i ? end : at, to: end });
  }
  return out;
}

const read = new WeakMap<Element, { html: string; words: string }>();
/** The words of a text box, without their formatting. */
export function wordsOf(el: Element): string {
  if (el.type !== 'text') return '';
  // a draft of the book stays the same object while its words change
  let t = read.get(el);
  if (t?.html !== el.html) read.set(el, (t = { html: el.html, words: lettersOf(el.html).map((l) => l.ch).join('') }));
  return t!.words;
}

const escape = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
/** An apostrophe typed straight is set as the book sets it. */
const typeset = (s: string) => s.replace(/(?<=[\p{L}\p{N}])'/gu, '’');

/** Put other words in place of some matches in a text box's HTML. The new words take the look of the first letter they replace. */
export function replaceInHtml(html: string, at: [number, number][], words: string): string {
  const letters = lettersOf(html), put = escape(typeset(words));
  let out = html;
  for (const [s, e] of [...at].sort((a, b) => b[0] - a[0])) {
    for (let i = e - 1; i >= s; i--) out = out.slice(0, letters[i].from) + (i === s ? put : '') + out.slice(letters[i].to);
  }
  for (let last = ''; last !== out; ) {
    last = out;
    out = out.replace(/<(strong|em|u)><\/\1>/g, '');
  }
  return out;
}

const replaceInPlain = (text: string, at: [number, number][], words: string) =>
  [...at].sort((a, b) => b[0] - a[0]).reduce((t, [s, e]) => t.slice(0, s) + words + t.slice(e), text);

/** Matches in a chapter's writing, leaving out the names of its pictures. */
function chapterMatches(markdown: string, words: string, o: FindOptions) {
  const names = [...markdown.matchAll(/\]\(asset:[^)]*\)/g)].map((m) => [m.index, m.index + m[0].length]);
  return matchesIn(markdown, words, o).filter(([s, e]) => !names.some(([a, b]) => s < b && e > a));
}

// ---------- the book ----------

/** A piece of the book's text: how to read its matches and how to change some of them. */
interface Piece {
  scope: string;
  kind: Hit['kind'];
  el?: string;
  text: string;
  at: [number, number][];
  put: (at: [number, number][], words: string) => void;
}

export type BookText = Pick<Hit, 'scope' | 'kind' | 'el'> & { text: string };
/** Every piece of text in the book, in reading order. */
export function textsOf(book: Book): BookText[] {
  const boxes = (scope: string, els: readonly Element[]) => els.flatMap((el): BookText[] => (el.type === 'text' ? [{ scope, kind: 'text', el: el.id, text: wordsOf(el) }] : []));
  return [
    ...book.pages.flatMap((p): BookText[] =>
      p.type === 'design'
        ? [...boxes(p.id, p.elements), ...(p.tocTitle ? [{ scope: p.id, kind: 'contents' as const, text: p.tocTitle }] : [])]
        : p.generated ? [] : [{ scope: p.id, kind: 'label', text: p.label }, { scope: p.id, kind: 'title', text: p.title }, { scope: p.id, kind: 'chapter', text: p.markdown }],
    ),
    ...boxes('cover', book.cover.elements),
  ];
}

/** Every piece with a match, in reading order. On an immer draft, `put` changes the book. */
function piecesOf(book: Book, words: string, o: FindOptions): Piece[] {
  const out: Piece[] = [];
  const add = (p: Omit<Piece, 'at'>, at = matchesIn(p.text, words, o)) => void (at.length && out.push({ ...p, at }));
  const boxes = (scope: string, els: Element[]) => {
    for (const el of els)
      if (el.type === 'text') add({ scope, kind: 'text', el: el.id, text: wordsOf(el), put: (at, w) => void (el.html = replaceInHtml(el.html, at, w)) });
  };
  for (const p of book.pages) {
    if (p.type === 'design') {
      boxes(p.id, p.elements);
      if (p.tocTitle && !o.boxesOnly) add({ scope: p.id, kind: 'contents', text: p.tocTitle, put: (at, w) => void (p.tocTitle = replaceInPlain(p.tocTitle!, at, typeset(w))) });
    } else if (!p.generated && !o.boxesOnly) {
      add({ scope: p.id, kind: 'label', text: p.label, put: (at, w) => void (p.label = replaceInPlain(p.label, at, typeset(w))) });
      add({ scope: p.id, kind: 'title', text: p.title, put: (at, w) => void (p.title = replaceInPlain(p.title, at, typeset(w))) });
      add({ scope: p.id, kind: 'chapter', text: p.markdown, put: (at, w) => void (p.markdown = replaceInPlain(p.markdown, at, typeset(w))) }, chapterMatches(p.markdown, words, o));
    }
  }
  boxes('cover', book.cover.elements);
  return out;
}

const tidy = (s: string) => s.replace(/\s+/g, ' ');

export function findInBook(book: Book, words: string, o: FindOptions): Hit[] {
  return piecesOf(book, words, o).flatMap(({ scope, kind, el, text, at }) =>
    at.map(([s, e], n) => {
      const from = text.lastIndexOf(PARAGRAPH, s - 1) + 1, end = text.indexOf(PARAGRAPH, e);
      return {
        scope, kind, el, n,
        before: tidy(text.slice(Math.max(from, s - 40), s)),
        match: tidy(text.slice(s, e)),
        after: tidy(text.slice(e, Math.min(end < 0 ? text.length : end, e + 60))),
      };
    }),
  );
}

/** Replace every match, or only the one given, in a draft of the book. Returns how many were changed. */
export function replaceInBook(draft: Book, words: string, by: string, o: FindOptions, only?: Hit): number {
  let n = 0;
  for (const p of piecesOf(draft, words, o)) {
    if (only && (p.scope !== only.scope || p.kind !== only.kind || p.el !== only.el)) continue;
    const at = only ? p.at.slice(only.n, only.n + 1) : p.at;
    if (at.length) p.put(at, by);
    n += at.length;
  }
  return n;
}
