import type { Book } from '../model/types';
import { uid } from '../model/defaults';
import { shelf } from './shelf';

/**
 * Copies of a book, to go back to. Each holds the whole book document; the pictures themselves are kept
 * once, with the books (store/db.ts keeps any picture a version still uses).
 */
export interface Version {
  id: string;
  bookId: string;
  name: string;
  at: number;
  /** Made by the designer before it put an older version back. */
  auto?: boolean;
  /** Made by the clock while the book was worked on. Old ones are cleared out (`thinOut`). */
  timed?: boolean;
  book: Book;
}
/** What the list shows of a version. A long book is several megabytes, so its document is read only when wanted. */
export interface VersionInfo extends Omit<Version, 'book'> {
  pages: number;
  /** When the book in it was last changed. */
  updated: number;
  assets: string[];
}

const kept = shelf('book-designer-versions', 'versions'), ABOUT = 'about:';

const about = ({ book, ...v }: Version): VersionInfo => ({ ...v, pages: book.pages.length, updated: book.updated, assets: Object.keys(book.assets) });

export async function allVersions(): Promise<VersionInfo[]> {
  const keys = (await kept.keys()).map(String), have = new Set(keys);
  return (await Promise.all(keys.filter((k) => !k.startsWith(ABOUT)).map(async (id) => {
    if (have.has(ABOUT + id)) return kept.get<VersionInfo>(ABOUT + id);
    // kept before versions had a separate label
    const v = await kept.get<Version>(id);
    if (!v) return undefined;
    await kept.set(ABOUT + id, about(v));
    return about(v);
  }))).filter((v) => v !== undefined);
}
/** A book's versions, newest first. */
export const versionsOf = async (bookId: string) => (await allVersions()).filter((v) => v.bookId === bookId).sort((a, b) => b.at - a.at);
/** The book as a version has it. */
export async function versionBook(id: string): Promise<Book> {
  const v = await kept.get<Version>(id);
  if (!v) throw new Error('That version is not here any more.');
  return v.book;
}

export async function saveVersion(book: Book, name: string, made: 'by hand' | 'auto' | 'timed' = 'by hand', at = Date.now()): Promise<VersionInfo> {
  const v: Version = { id: uid('v'), bookId: book.id, name, at, book, ...(made === 'auto' && { auto: true }), ...(made === 'timed' && { timed: true }) };
  await kept.set(v.id, v);
  await kept.set(ABOUT + v.id, about(v));
  return about(v);
}
/** A version given a name is one to keep: the clock's clearing out leaves it alone from then on. */
export async function renameVersion(v: VersionInfo, name: string) {
  const whole = await kept.get<Version>(v.id);
  if (!whole) return;
  const { timed: _t, ...rest } = whole;
  await kept.set(v.id, { ...rest, name });
  await kept.set(ABOUT + v.id, about({ ...rest, name }));
}
export async function deleteVersion(id: string) {
  await kept.del(id);
  await kept.del(ABOUT + id);
}

const DAY = 86_400_000;
/** Which of the clock's versions to clear out: it keeps the last six, then the last of each day for two weeks. */
export function thinOut(list: readonly Pick<VersionInfo, 'id' | 'at' | 'timed'>[], now: number): string[] {
  const days = new Set<string>();
  return list
    .filter((v) => v.timed)
    .sort((a, b) => b.at - a.at)
    .filter((v, i) => {
      const day = new Date(v.at).toDateString(), first = !days.has(day);
      days.add(day);
      return i >= 6 && !(first && now - v.at < 14 * DAY);
    })
    .map((v) => v.id);
}
