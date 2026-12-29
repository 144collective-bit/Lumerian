import { isBackdrop } from './arrange';
import { uid } from './defaults';
import type { Book, Element } from './types';

/**
 * One item on many pages. Each page holds a copy of its own, so pages, print and ebook need know nothing of it;
 * the copies share a `repeat.id`, and a change to one is made to the rest as the book is changed.
 */
export interface RepeatPlan {
  /** The pages to put it on, and the side each is on. */
  pages: { id: string; side: 'left' | 'right' }[];
  /** On pages of the other side, place it as the mirror image. */
  mirror: boolean;
  /** Behind the page's words and pictures (but in front of a scene that fills the page), or in front of everything. */
  behind: boolean;
}

/** An item as its copy: the same but for which it is, and where it is when mirrored. */
function copyOf(el: Element, to: Pick<Element, 'id' | 'group' | 'repeat'>, W: number): Element {
  const { id: _i, group: _g, repeat, ...rest } = el, turn = Boolean(repeat?.flip) !== Boolean(to.repeat?.flip);
  return { ...rest, ...to, ...(turn && { x: W - el.x - el.w, rotation: el.rotation ? (360 - el.rotation) % 360 : 0 }) } as Element;
}

/** Make the change just made to a repeated item on its other pages too. `next` is `prev` changed; pages left alone are the same objects. */
export function syncRepeats(prev: Book, next: Book, W: number): Book {
  if (prev.pages === next.pages) return next;
  const old = new Map(prev.pages.map((p) => [p.id, p])), changed = new Map<string, Element>();
  for (const p of next.pages) {
    const o = old.get(p.id);
    if (p.type !== 'design' || o?.type !== 'design' || p === o || p.elements === o.elements) continue;
    for (const e of p.elements) if (e.repeat && !changed.has(e.repeat.id)) {
      const was = o.elements.find((x) => x.id === e.id);
      // joining a set is not a change to it
      if (was && was !== e && was.repeat?.id === e.repeat.id) changed.set(e.repeat.id, e);
    }
  }
  if (!changed.size) return next;
  return {
    ...next,
    pages: next.pages.map((p) => {
      if (p.type !== 'design' || !p.elements.some((e) => e.repeat && changed.has(e.repeat.id) && changed.get(e.repeat.id) !== e)) return p;
      return { ...p, elements: p.elements.map((e) => {
        const c = e.repeat && changed.get(e.repeat.id);
        return !c || c === e ? e : copyOf(c, { id: e.id, ...(e.group && { group: e.group }), repeat: e.repeat }, W);
      }) };
    }),
  };
}

/** Put an item on the pages of a plan, and take it off any other it was repeated on. Its own page keeps it. On a draft of the book. */
export function repeatOn(draft: Book, from: string, elId: string, plan: RepeatPlan, side: 'left' | 'right', page: { w: number; h: number }): number {
  const home = draft.pages.find((p) => p.id === from);
  const src = home?.type === 'design' ? home.elements.find((e) => e.id === elId) : undefined;
  if (!src) return 0;
  const id = src.repeat?.id ?? uid('r'), want = new Map(plan.pages.map((p) => [p.id, p.side]));
  // the item chosen is the pattern: others are mirrored or not from it
  const item = { ...(JSON.parse(JSON.stringify(src)) as Element), repeat: { id } } as Element;
  src.repeat = { id };
  let n = 1;
  for (const p of draft.pages) {
    if (p.type !== 'design' || p.id === from) continue;
    p.elements = p.elements.filter((e) => e.repeat?.id !== id);
    const s = want.get(p.id);
    if (!s) continue;
    const copy = copyOf(item, { id: uid('e'), repeat: { id, ...(plan.mirror && s !== side && { flip: true }) } }, page.w);
    if (plan.behind) {
      const last = p.elements.reduce((k, e, i) => (isBackdrop(e, page) ? i : k), -1);
      p.elements.splice(last + 1, 0, copy);
    } else p.elements.push(copy);
    n++;
  }
  if (n === 1) delete src.repeat;
  return n;
}

/** Which pages hold a repeated item. */
export const pagesWith = (book: Book, id: string) => book.pages.filter((p) => p.type === 'design' && p.elements.some((e) => e.repeat?.id === id)).map((p) => p.id);

/** Take a repeated item off every page. */
export function takeOffAll(draft: Book, id: string): void {
  for (const p of draft.pages) if (p.type === 'design') p.elements = p.elements.filter((e) => e.repeat?.id !== id);
}

/** A copy made by hand is an item of its own. */
export function unlinked<T extends Element>(el: T): T {
  const { repeat: _r, ...rest } = el;
  return rest as T;
}

/** "1-5, 8, 12-" as page numbers from 1 to `last`. Null when it cannot be read. */
export function readPages(text: string, last: number): number[] | null {
  const out = new Set<number>();
  for (const part of text.split(/[,;]+/).map((s) => s.trim()).filter(Boolean)) {
    const m = /^(\d*)\s*(?:([-–—]|to)\s*(\d*))?$/i.exec(part);
    if (!m || (!m[1] && !m[3])) return null;
    const a = +(m[1] || 1), z = m[2] ? +(m[3] || last) : a;
    if (a > z || a < 1) return null;
    for (let n = a; n <= Math.min(z, last); n++) out.add(n);
  }
  return out.size ? [...out].sort((a, b) => a - b) : null;
}
