import { textsOf } from './find';
import type { Book } from './types';

/** What a dictionary can do (editor/dictionary.ts loads one). */
export interface Speller {
  correct(word: string): boolean;
  suggest(word: string): string[];
}

export interface Doubt { word: string; count: number }

const straight = (s: string) => s.replace(/’/g, "'");
const WORD = /(?<![\p{N}\p{L}])\p{L}[\p{L}\p{M}]*(?:'\p{L}+)*/gu;
/** Web and e-mail addresses, tags, and the names of a chapter's pictures and notes: nothing to spell. */
const NOT_WORDS = /<[^>]*>|\]\([^)]*\)|\[\^[^\]]*\]|\S+@\S+|(?:https?:\/\/\S+)|[\w-]+(?:\.[\w-]+)*\.(?:com|org|net|gov|edu|io|uk|co)\b\S*/giu;
const ROMAN = /^[IVXLCDM]+$/;

/** The words of a text that can be spelt right or wrong. */
export function spellable(text: string): string[] {
  return [...straight(text).replace(NOT_WORDS, ' ').matchAll(WORD)]
    .map((m) => m[0].replace(/'s$/i, ''))
    .filter((w) => w.length > 1 && !ROMAN.test(w) && /^[\p{Script=Latin}\p{M}']+$/u.test(w));
}

/** Words the book has been told are right. A word added in small letters is right with a capital too, but not the other way about. */
export function knows(list: Iterable<string>): (word: string) => boolean {
  const all = new Set([...list].map(straight)), low = new Set([...all].map((w) => w.toLowerCase()));
  return (w) => all.has(w) || (w[0] !== w[0].toLowerCase() && all.has(w.toLowerCase())) || (w === w.toUpperCase() && low.has(w.toLowerCase()));
}

/** Every word the dictionary does not have, rarest first: a slip is made once or twice, a name is used again and again. */
export function doubts(book: Book, speller: Speller): Doubt[] {
  const known = knows([...(book.checked?.words ?? []), ...spellable([book.meta.title, book.meta.subtitle, book.meta.author, book.meta.publisher].join(' '))]);
  const seen = new Map<string, number>();
  for (const t of textsOf(book)) for (const w of spellable(t.text)) seen.set(w, (seen.get(w) ?? 0) + 1);
  return [...seen]
    .filter(([w]) => !known(w) && !speller.correct(w))
    .map(([word, count]) => ({ word, count }))
    .sort((a, b) => a.count - b.count || a.word.localeCompare(b.word));
}
