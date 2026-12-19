import { createStore, del, get, keys, set, values } from 'idb-keyval';
import type { Book } from '../model/types';
import { fullTitle } from '../model/volumes';
import { makePreview, registerBlob, registerPreview } from '../render/assets';

const books = createStore('book-designer', 'books');
const blobs = createStore('book-designer-assets', 'assets');

export interface BookSummary {
  id: string;
  title: string;
  author: string;
  updated: number;
  pages: number;
  profileId: string;
  customTrim?: { w: number; h: number };
  cover: string;
}

export async function listBooks(): Promise<BookSummary[]> {
  const all = (await values<Book>(books)).filter((b) => b?.version === 2);
  return all
    .map((b) => ({
      id: b.id,
      title: fullTitle(b.meta),
      author: b.meta.author,
      updated: b.updated,
      pages: b.pages.length,
      profileId: b.profileId,
      customTrim: b.customTrim,
      cover: b.cover.background.type === 'solid' ? b.cover.background.color : '#14122b',
    }))
    .sort((a, b) => b.updated - a.updated);
}

export const loadBook = (id: string) => get<Book>(id, books);
export const saveBook = (book: Book) => set(book.id, book, books);

export async function deleteBook(id: string): Promise<void> {
  const book = await loadBook(id);
  await del(id, books);
  if (!book) return;
  // Remove image files no other book uses.
  const others = await values<Book>(books);
  const inUse = new Set(others.flatMap((b) => Object.keys(b.assets ?? {})));
  for (const assetId of Object.keys(book.assets)) {
    if (inUse.has(assetId)) continue;
    await del(assetId, blobs);
    await del(`preview:${assetId}`, blobs);
  }
}

export const putBlob = (id: string, blob: Blob) => set(id, blob, blobs);
export const getBlob = (id: string) => get<Blob>(id, blobs);
export const deleteBlob = (id: string) => del(id, blobs);
export const blobKeys = () => keys(blobs);

/**
 * Make object URLs for a book's images so pages can show them. With `previews`,
 * also load (or make and keep) a screen-sized copy of each for the editor.
 */
export async function loadAssetUrls(book: Book, previews = false): Promise<string[]> {
  const missing: string[] = [];
  await Promise.all(
    Object.values(book.assets).map(async (a) => {
      const blob = await getBlob(a.id);
      if (!blob) {
        missing.push(a.id);
        return;
      }
      registerBlob(a.id, blob);
      if (!previews) return;
      let preview = await get<Blob>(`preview:${a.id}`, blobs);
      if (!preview) {
        preview = await makePreview(blob, a.type);
        await set(`preview:${a.id}`, preview, blobs);
      }
      registerPreview(a.id, preview);
    }),
  );
  return missing;
}

/** Store a new image and its preview, and make both available for display. */
export async function storeImage(id: string, blob: Blob, type: string): Promise<void> {
  await putBlob(id, blob);
  registerBlob(id, blob);
  const preview = await makePreview(blob, type);
  await set(`preview:${id}`, preview, blobs);
  registerPreview(id, preview);
}
