import { strFromU8, strToU8, unzip, zip } from 'fflate';
import { uid } from '../model/defaults';
import { migrate } from '../model/migrate';
import type { Book } from '../model/types';
import { getBlob, putBlob } from './db';

/**
 * A book file (.bookpack) is a zip holding book.json and every image under
 * assets/. It carries a whole book between browsers and to the exporter.
 */
const ext = (type: string) => ({ 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif', 'image/svg+xml': 'svg' })[type] ?? 'bin';

export async function packBook(book: Book): Promise<Blob> {
  const files: Record<string, Uint8Array> = { 'book.json': strToU8(JSON.stringify(book, null, 1)) };
  for (const a of Object.values(book.assets)) {
    const blob = await getBlob(a.id);
    if (blob) files[`assets/${a.id}.${ext(a.type)}`] = new Uint8Array(await blob.arrayBuffer());
  }
  const data = await new Promise<Uint8Array>((res, rej) => zip(files, { level: 0 }, (err, out) => (err ? rej(err) : res(out))));
  return new Blob([data as BlobPart], { type: 'application/zip' });
}

/** Read a .bookpack or a .json project. The book gets a new id so it never overwrites one already here. */
export async function unpackBook(file: File): Promise<Book> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  let book: Book;
  if (bytes[0] === 0x50 && bytes[1] === 0x4b) {
    const files = await new Promise<Record<string, Uint8Array>>((res, rej) => unzip(bytes, (err, out) => (err ? rej(err) : res(out))));
    if (!files['book.json']) throw new Error('This file has no book.json inside.');
    book = migrate(JSON.parse(strFromU8(files['book.json'])));
    for (const [path, data] of Object.entries(files)) {
      const m = path.match(/^assets\/([^.]+)\./);
      if (!m || !book.assets[m[1]]) continue;
      await putBlob(m[1], new Blob([data as BlobPart], { type: book.assets[m[1]].type }));
    }
  } else {
    book = migrate(JSON.parse(new TextDecoder().decode(bytes)));
  }
  return { ...book, id: uid('b'), updated: Date.now() };
}

export function download(blob: Blob, name: string) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

export function fileSafe(title: string): string {
  return title.replace(/[^\w-]+/g, '-').replace(/^-|-$/g, '').toLowerCase() || 'book';
}
