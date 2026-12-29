import type { Book, Element, Fill } from './types';

/** Every place in a book that holds a colour. */
interface Slot {
  /** A page's id, `cover`, or `styles` (the text styles and swatches, which every page shares). */
  scope: string;
  value: string;
  /** False for a colour set but not seen, such as that of a frame with no width. */
  seen: boolean;
  /** The colour is its text style's, not the box's own. */
  fromStyle?: boolean;
  put: (c: string) => void;
}

/** A colour as #rrggbb, and what follows it (how see-through it is). Null for anything else. */
export function readColour(c: string | undefined): [rgb: string, alpha: string] | null {
  const s = (c ?? '').trim().toLowerCase();
  if (/^#[0-9a-f]{3}$/.test(s)) return [`#${[...s.slice(1)].map((x) => x + x).join('')}`, ''];
  if (/^#[0-9a-f]{6}([0-9a-f]{2})?$/.test(s)) return [s.slice(0, 7), s.slice(7)];
  const m = /^rgba?\((\d+)[, ]+(\d+)[, ]+(\d+)(?:[,/ ]+([\d.]+))?\)$/.exec(s), two = (n: number) => Math.round(n).toString(16).padStart(2, '0');
  return m ? [`#${two(+m[1])}${two(+m[2])}${two(+m[3])}`, m[4] === undefined || +m[4] >= 1 ? '' : two(+m[4] * 255)] : null;
}

function slotsOf(book: Book): Slot[] {
  const out: Slot[] = [];
  const add = <K extends string>(scope: string, o: { [k in K]?: string }, k: K, seen = true) => {
    const value = o[k];
    if (value) out.push({ scope, value, seen, put: (c) => void ((o as Record<string, string>)[k] = c) });
  };
  const fill = (scope: string, f: Fill, seen = true) => {
    if (f.type === 'solid') add(scope, f, 'color', seen);
    else if (f.type !== 'none') add(scope, f, 'from', seen), add(scope, f, 'to', seen);
  };
  const item = (scope: string, e: Element) => {
    if (e.type === 'text') {
      fill(scope, e.fill);
      if (e.color) add(scope, e, 'color');
      else {
        // the style's own colour, which changing it on some pages only sets on the box
        const own = book.styles[e.styleId]?.color;
        if (own) out.push({ scope, value: own, seen: true, fromStyle: true, put: (c) => void (e.color = c) });
      }
    } else if (e.type === 'toc') add(scope, e, 'color');
    else if (e.type === 'image') add(scope, e.border, 'color', e.border.width > 0);
    else {
      if (e.shape !== 'line') fill(scope, e.fill);
      if (e.shape !== 'ornament') add(scope, e.stroke, 'color', e.stroke.width > 0 || e.shape === 'line');
    }
  };
  for (const p of book.pages) {
    fill(p.id, p.background);
    if (p.type === 'design') for (const e of p.elements) item(p.id, e);
  }
  fill('cover', book.cover.background);
  for (const e of book.cover.elements) item('cover', e);
  for (const s of Object.values(book.styles)) add('styles', s, 'color', false);
  book.swatches.forEach((value, i) => out.push({ scope: 'styles', value, seen: false, put: (c) => void (book.swatches[i] = c) }));
  return out;
}

export interface Colour { rgb: string; count: number; scopes: Set<string> }

/** The colours to be seen in a book, most used first. */
export function coloursOf(book: Book): Colour[] {
  const by = new Map<string, Colour>();
  for (const s of slotsOf(book)) {
    const c = s.seen && readColour(s.value);
    if (!c) continue;
    const at = by.get(c[0]) ?? { rgb: c[0], count: 0, scopes: new Set<string>() };
    at.count++;
    at.scopes.add(s.scope);
    by.set(c[0], at);
  }
  return [...by.values()].sort((a, b) => b.count - a.count || a.rgb.localeCompare(b.rgb));
}

/** Change one colour into another, everywhere or on some pages. See-through colours stay as see-through as they were. */
export function swapColour(draft: Book, from: string, to: string, only?: ReadonlySet<string>): number {
  const a = readColour(from)?.[0], b = readColour(to)?.[0];
  if (!a || !b || a === b) return 0;
  let n = 0;
  for (const s of slotsOf(draft)) {
    const c = readColour(s.value);
    if (c?.[0] !== a || (only && !only.has(s.scope))) continue;
    // everywhere: the style itself changes, and the boxes that use it follow
    if (only || !s.fromStyle) s.put(b + c[1]);
    if (s.seen) n++;
  }
  return n;
}

/** In how many places a colour is to be seen, everywhere or on some pages. */
export function countColour(book: Book, colour: string, only?: ReadonlySet<string>): number {
  const a = readColour(colour)?.[0];
  return slotsOf(book).filter((s) => s.seen && (!only || only.has(s.scope)) && readColour(s.value)?.[0] === a).length;
}
