import type { Book } from '../model/types';
import { fullTitle } from '../model/volumes';
import { shelf } from './shelf';
import { layoutPictures } from './layouts';
import { allVersions, deleteVersion } from './versions';
import { assetsProgress, assetsVersion, hasPreview, makePreview, registerBlob, registerPreview } from '../render/assets';

const books = shelf('book-designer', 'books');
const blobs = shelf('book-designer-assets', 'assets');

export interface BookSummary {
  id: string;
  title: string;
  author: string;
  updated: number;
  pages: number;
  profileId: string;
  customTrim?: { w: number; h: number };
  cover: string;
  /** The book itself, for drawing its cover on the shelf. */
  book: Book;
}

export async function listBooks(): Promise<BookSummary[]> {
  const all = (await books.values<Book>()).filter((b) => b?.version === 2);
  return all
    .map((b) => ({
      id: b.id,
      title: fullTitle(b.meta),
      author: b.meta.author,
      updated: b.updated,
      pages: b.pages.length,
      profileId: b.profileId,
      customTrim: b.customTrim,
      book: b,
      cover: b.cover.background.type === 'solid' ? b.cover.background.color : '#14122b',
    }))
    .sort((a, b) => b.updated - a.updated);
}

export const loadBook = (id: string) => books.get<Book>(id);
export const saveBook = (book: Book) => books.set(book.id, book);

export async function deleteBook(id: string): Promise<void> {
  const book = await loadBook(id);
  await books.del(id);
  const versions = await allVersions(), own = versions.filter((v) => v.bookId === id);
  for (const v of own) await deleteVersion(v.id);
  if (!book) return;
  // Remove image files no other book uses, nor any version kept of one, nor a layout.
  const inUse = new Set([...(await books.values<Book>()).flatMap((b) => Object.keys(b.assets ?? {})), ...versions.filter((v) => v.bookId !== id).flatMap((v) => v.assets), ...(await layoutPictures())]);
  for (const assetId of new Set([...Object.keys(book.assets ?? {}), ...own.flatMap((v) => v.assets)])) {
    if (inUse.has(assetId)) continue;
    await blobs.del(assetId);
    await blobs.del(`preview:${assetId}`);
  }
}

export const putBlob = (id: string, blob: Blob) => blobs.set(id, blob);
export const getBlob = (id: string) => blobs.get<Blob>(id);
export const deleteBlob = (id: string) => blobs.del(id);
export const blobKeys = () => blobs.keys();

/** Pictures made ready at one time. A print-size scene is some 160 MB of pixels while its screen copy is made. */
const AT_ONCE = 3;

/**
 * Make object URLs for a book's images so pages can show them. With `previews`,
 * also load (or make and keep) a screen-sized copy of each for the editor.
 *
 * The pictures are taken a few at a time: a book of several hundred print-size pictures, all decoded
 * together, needs more memory than most computers have. `assetsProgress` says how far it is.
 */
export async function loadAssetUrls(book: Book, previews = false): Promise<string[]> {
  const missing: string[] = [], all = Object.values(book.assets);
  let next = 0, done = 0;
  const one = async () => {
    while (next < all.length) {
      const a = all[next++];
      const blob = await getBlob(a.id);
      if (!blob) missing.push(a.id);
      else {
        registerBlob(a.id, blob, true);
        if (previews) {
          let preview = await blobs.get<Blob>(`preview:${a.id}`);
          if (!preview) {
            preview = await makePreview(blob, a.type, 1800, a);
            await blobs.set(`preview:${a.id}`, preview);
          }
          registerPreview(a.id, preview, true);
        }
      }
      done++;
      if (previews && (done % 8 === 0 || done === all.length)) assetsProgress.value = { done, of: all.length };
    }
  };
  if (previews && all.length > 24) assetsProgress.value = { done: 0, of: all.length };
  try {
    await Promise.all(Array.from({ length: AT_ONCE }, one));
  } finally {
    assetsProgress.value = null;
    assetsVersion.value++;
  }
  return missing;
}

/** Make the pictures on a book's cover ready, without the rest of the book. */
export async function loadCoverPictures(book: Book): Promise<void> {
  const ids = new Set(book.cover.elements.flatMap((e) => (e.type === 'image' && e.assetId && book.assets[e.assetId] ? [e.assetId] : [])));
  for (const id of ids) {
    if (hasPreview(id)) continue;
    let small = await blobs.get<Blob>(`preview:${id}`);
    if (!small) {
      const blob = await getBlob(id);
      if (!blob) continue;
      small = await makePreview(blob, book.assets[id].type, 1000, book.assets[id]);
    }
    registerPreview(id, small, true);
  }
  assetsVersion.value++;
}

/** Store a new image and its preview, and make both available for display. */
export async function storeImage(id: string, blob: Blob, type: string): Promise<void> {
  await putBlob(id, blob);
  registerBlob(id, blob);
  const preview = await makePreview(blob, type);
  await blobs.set(`preview:${id}`, preview);
  registerPreview(id, preview);
}

