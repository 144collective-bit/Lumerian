import { strFromU8, strToU8, unzip, zip } from 'fflate';
import { uid } from '../model/defaults';
import { migrate } from '../model/migrate';
import type { Book } from '../model/types';
import { HOSTED, hostSave } from '../hosted';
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

/** One file in a zip: where its bytes are, and whether they are stored as they are (method 0). */
interface ZipEntry { name: string; method: number; size: number; packed: number; header: number }

/**
 * The files of a zip, read from its directory at the end of the file. Null for a zip this reader does not
 * take (zip64, or no directory found), which the caller then reads whole.
 */
export async function zipEntries(file: Blob): Promise<ZipEntry[] | null> {
  const tailAt = Math.max(0, file.size - 65557), tail = new DataView(await file.slice(tailAt).arrayBuffer());
  let end = -1;
  for (let i = tail.byteLength - 22; i >= 0; i--) if (tail.getUint32(i, true) === 0x06054b50) { end = i; break; }
  if (end < 0) return null;
  const count = tail.getUint16(end + 10, true), size = tail.getUint32(end + 12, true), at = tail.getUint32(end + 16, true);
  if (count === 0xffff || size === 0xffffffff || at === 0xffffffff) return null;
  const dir = new DataView(await file.slice(at, at + size).arrayBuffer()), text = new TextDecoder(), out: ZipEntry[] = [];
  for (let p = 0, i = 0; i < count; i++) {
    if (p + 46 > dir.byteLength || dir.getUint32(p, true) !== 0x02014b50) return null;
    const n = dir.getUint16(p + 28, true), extra = dir.getUint16(p + 30, true), comment = dir.getUint16(p + 32, true);
    out.push({ name: text.decode(new Uint8Array(dir.buffer, p + 46, n)), method: dir.getUint16(p + 10, true), packed: dir.getUint32(p + 20, true), size: dir.getUint32(p + 24, true), header: dir.getUint32(p + 42, true) });
    p += 46 + n + extra + comment;
  }
  return out;
}

/** A stored file's bytes, as a piece of the zip itself: nothing is read into memory until it is used. */
async function storedBytes(file: Blob, e: ZipEntry): Promise<Blob> {
  const h = new DataView(await file.slice(e.header, e.header + 30).arrayBuffer());
  if (h.getUint32(0, true) !== 0x04034b50) throw new Error('This book file is damaged.');
  const start = e.header + 30 + h.getUint16(26, true) + h.getUint16(28, true);
  return file.slice(start, start + e.size);
}

/**
 * A book file whose pictures are stored without compression, as this app and its build scripts write them,
 * read picture by picture straight from the file. A book of several hundred megabytes then opens without the
 * whole file, and a second copy of every picture, held in memory at once. Null if the file is not such a zip.
 */
async function unpackStored(file: File): Promise<Book | null> {
  const entries = await zipEntries(file), main = entries?.find((e) => e.name === 'book.json');
  if (!entries || !main || entries.some((e) => e.method !== 0 || e.packed !== e.size)) return null;
  const book = migrate(JSON.parse(await (await storedBytes(file, main)).text()));
  for (const e of entries) {
    const m = e.name.match(/^assets\/([^.]+)\./);
    if (!m || !book.assets[m[1]]) continue;
    await putBlob(m[1], new Blob([await (await storedBytes(file, e)).arrayBuffer()], { type: book.assets[m[1]].type }));
  }
  return book;
}

/** Read a .bookpack or a .json project. The book gets a new id so it never overwrites one already here. */
export async function unpackBook(file: File): Promise<Book> {
  const head = new Uint8Array(await file.slice(0, 2).arrayBuffer()), zipped = head[0] === 0x50 && head[1] === 0x4b;
  const light = zipped ? await unpackStored(file).catch(() => null) : null;
  if (light) return { ...light, id: uid('b'), updated: Date.now() };
  const bytes = new Uint8Array(await file.arrayBuffer());
  let book: Book;
  if (zipped) {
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

/** Save a file to the person's computer. Throws, in plain words, when it was not saved. */
export async function download(blob: Blob, name: string): Promise<void> {
  if (HOSTED) return hostSave(blob, name);
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

export function fileSafe(title: string): string {
  return title.replace(/[^\w-]+/g, '-').replace(/^-|-$/g, '').toLowerCase() || 'book';
}
