import { render } from 'preact';
import { coverGeometry } from './geometry';
import { migrate } from './model/migrate';
import { paperName, spineSpecOf, syncSpine } from './model/spine';
import type { Book, Element } from './model/types';
import { resolveProfile } from './profiles';
import { bake, isNeutral, useHttpAssets } from './render/assets';
import './render/base.css';
import './render/fonts';
import { flattenFades } from './render/fades';
import { computeLayout, usedFonts } from './render/layout';
import { loadFonts } from './render/fonts';
import { CoverView, PageView } from './render/views';
import { loadAssetUrls, loadBook } from './store/db';

/** What the print view reports to the exporter once everything has laid out and loaded. */
export interface RenderStatus {
  mode: 'interior' | 'cover';
  pages: number;
  trimMm: { w: number; h: number };
  bleedMm: number;
  margins?: { top: number; bottom: number; outside: number; inside: number };
  gutterShort?: number;
  requiredSpine?: number;
  /** Cover only: the spine width used, and where it came from. */
  spineMm?: number;
  spineFrom?: string;
  error?: string;
}

declare global {
  interface Window {
    __BOOK__?: unknown;
    __ASSET_BASE__?: string;
    __BOOK_STATUS__?: RenderStatus;
  }
}

const params = new URLSearchParams(location.search);
const mode = params.get('mode') === 'cover' ? 'cover' : 'interior';
const root = document.getElementById('book')!;

async function main() {
  let book: Book | undefined;
  if (window.__BOOK__) {
    book = migrate(window.__BOOK__);
    useHttpAssets(window.__ASSET_BASE__ ?? '/__asset/');
  } else {
    const id = params.get('book');
    book = id ? await loadBook(id) : undefined;
    if (!book) throw new Error('Book not found. Open it in the editor and export again.');
    await loadAssetUrls(book);
  }
  const profile = resolveProfile(book.profileId, book.customTrim);
  document.title = `${book.meta.title} — ${mode}`;

  // Colour adjustments are applied to the pixels before printing.
  const all: Element[] = [...book.cover.elements, ...book.pages.flatMap((p) => (p.type === 'design' ? p.elements : []))];
  await Promise.all(
    all.map((el) => (el.type === 'image' && el.assetId && !isNeutral(el.adjust) && book!.assets[el.assetId] ? bake(book!.assets[el.assetId], el.adjust) : null)),
  );

  const layout = await computeLayout(book, profile);
  // A spine set from the page count is worked out from the book as printed.
  syncSpine(book, profile, layout.pages.length);
  const page = document.createElement('style');
  let status: RenderStatus;
  if (mode === 'cover') {
    const g = coverGeometry(profile, book.cover.spine);
    page.textContent = `@page{size:${g.width}mm ${g.height}mm;margin:0}`;
    await loadFonts(usedFonts(book));
    render(<CoverView book={book} profile={profile} mode="print" />, root);
    status = { mode, pages: 1, trimMm: { w: g.trim.w, h: g.trim.h }, bleedMm: profile.bleed, spineMm: book.cover.spine, spineFrom: spineSpecOf(book, profile).mode === 'auto' ? `${layout.pages.length} pages on ${paperName(spineSpecOf(book, profile), profile)}` : 'fixed width' };
  } else {
    const W = profile.trim.w + 2 * profile.bleed;
    const H = profile.trim.h + 2 * profile.bleed;
    page.textContent = `@page{size:${W}mm ${H}mm;margin:0}`;
    render(
      <>
        {layout.pages.map((p) => (
          <PageView key={p.index} book={book!} profile={profile} layout={layout} page={p} mode="print" />
        ))}
      </>,
      root,
    );
    status = { mode, pages: layout.pages.length, trimMm: profile.trim, bleedMm: profile.bleed, margins: layout.margins, requiredSpine: layout.requiredSpine, gutterShort: layout.gutterShort };
  }
  document.head.appendChild(page);
  await document.fonts.ready;
  await flattenFades(root);
  await Promise.all([...document.images].map((img) => (img.complete ? null : img.decode().catch(() => null))));
  return status;
}

main()
  .then((status) => {
    window.__BOOK_STATUS__ = status;
    if (params.get('autoprint') === '1') setTimeout(() => window.print(), 400);
  })
  .catch((err) => {
    console.error(err);
    root.innerHTML = `<p style="font:16px sans-serif;padding:24px">Could not prepare the book: ${String(err.message ?? err)}</p>`;
    window.__BOOK_STATUS__ = { mode, pages: 0, trimMm: { w: 0, h: 0 }, bleedMm: 0, error: String(err.message ?? err) };
  });
