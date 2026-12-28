import { migrate } from '../model/migrate';
import type { Book } from '../model/types';
import { loadBook, putBlob, saveBook } from '../store/db';

/** The sample's id is fixed, so putting it back replaces it and never makes a second one. */
export const SAMPLE_ID = 'sample-tarot';

/** Fetch the sample published beside the page (made by scripts/lumerian/build-sample.py) and put it on the shelf. */
export async function addSample(note: (done: number, of: number) => void): Promise<string> {
  const from = async (path: string) => {
    const res = await fetch(`./sample/${path}`);
    if (!res.ok) throw new Error(`the sample’s file ${path} did not load`);
    return res;
  };
  const { book, files } = (await (await from('book.json')).json()) as { book: Book; files: Record<string, string> };
  const left = Object.entries(files), of = left.length;
  let done = 0;
  note(0, of);
  await Promise.all(Array.from({ length: 6 }, async () => {
    for (let next = left.pop(); next; next = left.pop()) {
      const [id, path] = next;
      await putBlob(id, new Blob([await (await from(path)).arrayBuffer()], { type: book.assets[id].type }));
      note(++done, of);
    }
  }));
  await saveBook({ ...migrate(book), id: SAMPLE_ID, updated: Date.now() });
  return SAMPLE_ID;
}

export const hasSample = async () => Boolean(await loadBook(SAMPLE_ID));
