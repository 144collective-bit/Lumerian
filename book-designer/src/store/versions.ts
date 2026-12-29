import type { Book } from '../model/types';
import { uid } from '../model/defaults';
import { shelf } from './shelf';

/**
 * Named copies of a book, to go back to. Each holds the whole book document; the pictures themselves are kept
 * once, with the books (store/db.ts keeps any picture a version still uses).
 */
export interface Version {
  id: string;
  bookId: string;
  name: string;
  at: number;
  /** Made by the designer before it put an older version back. */
  auto?: boolean;
  book: Book;
}

const kept = shelf('book-designer-versions', 'versions');

export const allVersions = () => kept.values<Version>();
/** A book's versions, newest first. */
export const versionsOf = async (bookId: string) => (await allVersions()).filter((v) => v.bookId === bookId).sort((a, b) => b.at - a.at);

export async function saveVersion(book: Book, name: string, auto = false): Promise<Version> {
  const v: Version = { id: uid('v'), bookId: book.id, name, at: Date.now(), book, ...(auto && { auto }) };
  await kept.set(v.id, v);
  return v;
}
export const renameVersion = (v: Version, name: string) => kept.set(v.id, { ...v, name });
export const deleteVersion = (id: string) => kept.del(id);
