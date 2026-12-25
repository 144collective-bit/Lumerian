import { strToU8, zipSync } from 'fflate';
import { describe, expect, it } from 'vitest';
import { zipEntries } from '../src/store/bundle';

describe('a book file read from its directory', () => {
  const files = { 'book.json': strToU8('{"pages":[]}'), 'assets/a-1.jpg': new Uint8Array(70000).fill(7), 'assets/b-2.png': new Uint8Array([1, 2, 3]) };

  it('finds every stored file and where its bytes are, without reading the pictures', async () => {
    const zip = new Blob([zipSync(files, { level: 0 }) as BlobPart]);
    const entries = (await zipEntries(zip))!;
    expect(entries.map((e) => e.name)).toEqual(Object.keys(files));
    expect(entries.every((e) => e.method === 0 && e.packed === e.size)).toBe(true);
    expect(entries.map((e) => e.size)).toEqual([12, 70000, 3]);
    // the bytes are where the file's own header says: 30 bytes, its name, then the data
    for (const e of entries) {
      const at = e.header + 30 + e.name.length;
      expect(new Uint8Array(await zip.slice(at, at + e.size).arrayBuffer())).toEqual(files[e.name as keyof typeof files]);
    }
  });

  it('says when files are compressed, so the book is read the other way, and gives null for what is not a zip', async () => {
    const packed = (await zipEntries(new Blob([zipSync(files, { level: 6 }) as BlobPart])))!;
    expect(packed.find((e) => e.name === 'assets/a-1.jpg')!.method).toBe(8);
    expect(await zipEntries(new Blob(['{"version":2}']))).toBeNull();
  });
});
