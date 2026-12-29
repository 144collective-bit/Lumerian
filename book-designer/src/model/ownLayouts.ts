import { uid } from './defaults';
import type { PageTemplate } from './templates';
import type { Asset, Book, DesignPage, Element, Fill, PageChrome, TextStyle } from './types';

/** A page, or two facing pages, kept as a layout to use again in any book (store/layouts.ts keeps them). */
export interface OwnLayout {
  id: string;
  name: string;
  at: number;
  /** The page size it was made for. In a book of another size it is scaled to fit. */
  trim: { w: number; h: number };
  bleed: number;
  pages: { elements: Element[]; background: Fill; chrome: PageChrome }[];
  /** The text styles it uses, for a book that does not have them. */
  styles: Record<string, TextStyle>;
  /** The pictures it holds. Their files are kept with the books' own. */
  assets: Record<string, Asset>;
}

export function layoutFrom(book: Book, pages: DesignPage[], name: string, trim: { w: number; h: number }, bleed: number, pictures: boolean): OwnLayout {
  const kept = pages.map((p) => ({
    background: p.background,
    chrome: p.chrome,
    elements: p.elements.map((el) => {
      const { repeat: _r, ...e } = structuredClone(el);
      if (e.type === 'text') delete e.built;
      if (e.type === 'image' && !pictures) e.assetId = null;
      return e as Element;
    }),
  }));
  const els = kept.flatMap((p) => p.elements), styles: OwnLayout['styles'] = {}, assets: OwnLayout['assets'] = {};
  for (const e of els) {
    if ((e.type === 'text' || e.type === 'toc') && book.styles[e.styleId]) styles[e.styleId] = book.styles[e.styleId];
    if (e.type === 'image' && e.assetId && book.assets[e.assetId]) assets[e.assetId] = book.assets[e.assetId];
  }
  return { id: uid('l'), name, at: Date.now(), trim, bleed, pages: kept, styles, assets };
}

/** An item placed for another page size: edges in the bleed stay there, and the rest moves and grows with the page. */
function fitted(el: Element, from: OwnLayout, W: number, H: number, bleed: number): Element {
  const kx = W / from.trim.w, ky = H / from.trim.h, k = Math.min(kx, ky);
  const along = (v: number, size: number, to: number, r: number) => (v < 0.01 ? v * (from.bleed ? bleed / from.bleed : 1) : v > size - 0.01 && v <= size + from.bleed + 0.01 ? to + (v - size) * (from.bleed ? bleed / from.bleed : 1) : v * r);
  const x = along(el.x, from.trim.w, W, kx), y = along(el.y, from.trim.h, H, ky);
  const e = { ...el, x, y, w: along(el.x + el.w, from.trim.w, W, kx) - x, h: along(el.y + el.h, from.trim.h, H, ky) - y };
  if (e.type === 'text') (e.padding *= k), e.sizePt && (e.sizePt = Math.round(e.sizePt * k * 10) / 10);
  return e;
}

/** A layout of your own, as one of the gallery's. */
export function asTemplate(l: OwnLayout): PageTemplate {
  return {
    id: `own:${l.id}`,
    name: l.name,
    group: 'Yours',
    spread: l.pages.length > 1,
    needs: { styles: l.styles, assets: l.assets },
    build: (c) => {
      const same = Math.abs(l.trim.w - c.W) < 0.05 && Math.abs(l.trim.h - c.H) < 0.05 && Math.abs(l.bleed - c.b) < 0.05, groups = new Map<string, string>();
      const page = (p: OwnLayout['pages'][number]) => ({
        background: p.background,
        elements: p.elements.map((e) => {
          if (e.group && !groups.has(e.group)) groups.set(e.group, uid('g'));
          return { ...(same ? structuredClone(e) : fitted(structuredClone(e), l, c.W, c.H, c.b)), id: uid('e'), ...(e.group && { group: groups.get(e.group) }) } as Element;
        }),
      });
      return { ...page(l.pages[0]), chrome: { ...l.pages[0].chrome }, ...(l.pages[1] && { right: page(l.pages[1]) }) };
    },
  };
}

/** Give a book the styles and pictures a layout uses, where it lacks them. A style it has keeps the book's own look. */
export function takeIn(draft: Book, needs: PageTemplate['needs']): void {
  for (const s of Object.values(needs?.styles ?? {})) draft.styles[s.id] ??= s;
  for (const a of Object.values(needs?.assets ?? {})) draft.assets[a.id] ??= a;
}
