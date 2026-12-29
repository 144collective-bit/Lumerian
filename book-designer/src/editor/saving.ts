import { signal } from '@preact/signals';
import { HOSTED } from '../hosted';
import { wordFile } from '../model/wordFile';
import type { Book } from '../model/types';
import { download, fileSafe, packBook } from '../store/bundle';
import { backedUp } from '../store/keeping';
import { book, layout, notify } from '../store/state';
import { fullTitle } from '../model/volumes';

export const fileName = (b: Book) => fileSafe(fullTitle(b.meta) || 'book');
/** Which file is being made now, if any. */
export const saving = signal<null | 'pack' | 'epub' | 'word'>(null);

async function save(kind: NonNullable<typeof saving.value>, done: string, job: (b: Book) => Promise<void>) {
  const b = book.value;
  if (!b || saving.value) return;
  saving.value = kind;
  try {
    await job(b);
    notify(done, 'ok');
  } catch (err) {
    notify((err as Error).message, 'error');
  } finally {
    saving.value = null;
  }
}

/** The whole book in one file: the backup. claude.ai saves only the kinds of file it knows; a book file is a zip, and opens under either name. */
export const saveBookFile = () =>
  save('pack', 'Book file saved', async (b) => {
    await download(await packBook(b), `${fileName(b)}.bookpack${HOSTED ? '.zip' : ''}`);
    backedUp(b.id);
  });
export const saveEpub = () =>
  save('epub', 'EPUB saved', async (b) => {
    const { writeEpub } = await import('../epub/write');
    await download(await writeEpub(b, layout.peek() ?? undefined), `${fileName(b)}.epub`);
  });
export const saveWords = () =>
  save('word', 'Word file saved', async (b) => {
    const first = layout.peek()?.firstPage ?? {};
    await download(wordFile(b, (id) => (first[id] === undefined ? undefined : first[id] + 1)), `${fileName(b)}-words.docx`);
  });
