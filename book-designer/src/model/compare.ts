import { wordsOf } from './find';
import type { Book, DesignPage, Element, PageEntry } from './types';

/** What changed in a book between a saved version and now, page by page. */
export type Part = [how: 'same' | 'out' | 'in', words: string];

export interface PageChange {
  /** The page's id, or `cover`. */
  id: string;
  how: 'changed' | 'added' | 'removed' | 'moved';
  /** Words that changed: one entry a text box, or a chapter. */
  words: Part[][];
  /** Everything else that changed, said in a few words each. */
  other: string[];
}

export interface Changes {
  pages: PageChange[];
  /** Changes that belong to no one page: text styles, margins, details. */
  book: string[];
}

const tokens = (s: string) => s.replace(/\u2029/g, '\n').trim().match(/\s+|[\p{L}\p{N}\p{M}]+(?:['’][\p{L}]+)*|[^\s]/gu) ?? [];

/** The words two texts share, and those only one has. Myers' algorithm: the time goes with how different they are, not how long. */
export function wordChanges(was: string, now: string): Part[] {
  const a = tokens(was), b = tokens(now);
  let s = 0, e = 0;
  while (s < a.length && s < b.length && a[s] === b[s]) s++;
  while (e < a.length - s && e < b.length - s && a[a.length - 1 - e] === b[b.length - 1 - e]) e++;
  const A = a.slice(s, a.length - e), B = b.slice(s, b.length - e), out: Part[] = [];
  const add = (how: Part[0], w: string) => {
    const last = out[out.length - 1];
    if (!w) return;
    if (last?.[0] === how) last[1] += w;
    else out.push([how, w]);
  };
  add('same', a.slice(0, s).join(''));
  const most = Math.min(A.length + B.length, 4000), trail: Map<number, number>[] = [];
  let v = new Map([[1, 0]]), found = -1;
  for (let d = 0; d <= most && found < 0; d++) {
    trail.push(new Map(v));
    for (let k = -d; k <= d; k += 2) {
      let x = k === -d || (k !== d && v.get(k - 1)! < v.get(k + 1)!) ? v.get(k + 1)! : v.get(k - 1)! + 1;
      while (x < A.length && x - k < B.length && A[x] === B[x - k]) x++;
      v.set(k, x);
      if (x >= A.length && x - k >= B.length) { found = d; break; }
    }
  }
  if (found < 0) add('out', A.join('')), add('in', B.join(''));
  else {
    const steps: Part[] = [];
    let x = A.length, y = B.length;
    for (let d = found; d > 0; d--) {
      v = trail[d];
      const k = x - y, down = k === -d || (k !== d && v.get(k - 1)! < v.get(k + 1)!), pk = down ? k + 1 : k - 1, px = v.get(pk)!, py = px - pk;
      while (x > px && y > py && x > 0 && y > 0 && A[x - 1] === B[y - 1]) steps.push(['same', A[--x]]), y--;
      if (down) steps.push(['in', B[--y]]);
      else steps.push(['out', A[--x]]);
    }
    while (x > 0) steps.push(['same', A[--x]]);
    for (const [how, w] of tidyRuns(steps.reverse())) add(how, w);
  }
  add('same', a.slice(a.length - e).join(''));
  return out;
}

/** A space alone between two changed words reads better as part of the change, and what went is shown before what came. */
function tidyRuns(steps: Part[]): Part[] {
  const out: Part[] = [];
  let gone = '', came = '';
  const flush = () => {
    if (gone) out.push(['out', gone]);
    if (came) out.push(['in', came]);
    gone = came = '';
  };
  steps.forEach(([how, w], i) => {
    if (how === 'out') gone += w;
    else if (how === 'in') came += w;
    else if (!w.trim() && (gone || came) && steps[i + 1] && steps[i + 1][0] !== 'same') (gone += w), (came += w);
    else flush(), out.push([how, w]);
  });
  flush();
  return out;
}

const same = (a: unknown, b: unknown): boolean => {
  if (a === b) return true;
  if (typeof a !== 'object' || typeof b !== 'object' || !a || !b) return false;
  const ka = Object.keys(a).filter((k) => (a as any)[k] !== undefined), kb = Object.keys(b).filter((k) => (b as any)[k] !== undefined);
  return ka.length === kb.length && ka.every((k) => same((a as any)[k], (b as any)[k]));
};

const KIND = (e: Element) => (e.type === 'image' ? 'picture' : e.type === 'text' ? 'text box' : e.type === 'toc' ? 'contents list' : e.shape === 'ornament' ? 'ornament' : e.shape === 'line' ? 'line' : 'shape');
/** Things that are not to be seen on the page. */
const UNSEEN = ['id', 'locked', 'name', 'group', 'repeat', 'built'];
const PLACE = ['x', 'y', 'w', 'h', 'rotation'];

function itemChanges(was: readonly Element[], now: readonly Element[], words: Part[][]): string[] {
  const n = new Map<string, number>(), say = (what: string) => n.set(what, (n.get(what) ?? 0) + 1);
  const before = new Map(was.map((e) => [e.id, e])), after = new Set(now.map((e) => e.id));
  for (const e of now) {
    const o = before.get(e.id);
    if (!o || o.type !== e.type) {
      say(`${KIND(e)} added`);
      if (e.type === 'text' && wordsOf(e).trim()) words.push([['in', wordsOf(e).replace(/\u2029/g, '\n').trim()]]);
      continue;
    }
    if (o === e) continue;
    const keys = [...new Set([...Object.keys(o), ...Object.keys(e)])].filter((k) => !UNSEEN.includes(k) && !same((o as any)[k], (e as any)[k]));
    if (!keys.length) continue;
    if (e.type === 'text' && o.type === 'text' && keys.includes('html')) {
      if (wordsOf(o).trim() !== wordsOf(e).trim()) words.push(wordChanges(wordsOf(o), wordsOf(e)));
      else say(`${KIND(e)} with new bold or italics`);
    }
    if (keys.includes('assetId')) say(`${KIND(e)} swapped for another`);
    if (keys.some((k) => PLACE.includes(k))) say(`${KIND(e)} moved or resized`);
    if (keys.some((k) => !PLACE.includes(k) && k !== 'html' && k !== 'assetId')) say(`${KIND(e)} with a new look`);
  }
  for (const o of was)
    if (!after.has(o.id)) {
      say(`${KIND(o)} taken out`);
      if (o.type === 'text' && wordsOf(o).trim()) words.push([['out', wordsOf(o).replace(/\u2029/g, '\n').trim()]]);
    }
  const kept = now.filter((e) => before.has(e.id)).map((e) => e.id), order = was.filter((e) => after.has(e.id)).map((e) => e.id);
  if (kept.some((id, i) => id !== order[i])) say('order front to back');
  return [...n].map(([what, k]) => (k === 1 ? what[0].toUpperCase() + what.slice(1) : `${k} ${what.replace(/^(picture|text box|contents list|ornament|line|shape)/, (w) => (w === 'text box' ? 'text boxes' : `${w}s`))}`));
}

function pageChange(was: PageEntry, now: PageEntry): PageChange | null {
  if (was === now) return null;
  const words: Part[][] = [], other: string[] = [];
  if (was.type === 'design' && now.type === 'design') {
    other.push(...itemChanges(was.elements, now.elements, words));
    if (!same(was.background, now.background)) other.push('Background');
    if (was.tocTitle !== now.tocTitle) other.push('Name in the contents');
    if (!same(was.chrome, now.chrome)) other.push('Page number or running head');
  } else if (was.type === 'flow' && now.type === 'flow') {
    const text = (f: typeof was) => [f.label, f.title, f.markdown].filter(Boolean).join('\n\n');
    if (text(was) !== text(now)) words.push(wordChanges(text(was), text(now)));
    const rest = ({ title: _t, label: _l, markdown: _m, ...r }: typeof was) => r;
    if (!same(rest(was), rest(now))) other.push('Chapter settings');
  } else other.push('Changed from one kind of page to another');
  return words.length || other.length ? { id: now.id, how: 'changed', words, other } : null;
}

/** The ids in the longest run that kept its order: the rest are the ones that moved. */
function keptOrder(at: number[]): Set<number> {
  const ends: number[] = [], back: number[] = [];
  at.forEach((v, i) => {
    let lo = 0, hi = ends.length;
    while (lo < hi) at[ends[(lo + hi) >> 1]] < v ? (lo = ((lo + hi) >> 1) + 1) : (hi = (lo + hi) >> 1);
    back[i] = lo ? ends[lo - 1] : -1;
    ends[lo] = i;
  });
  const out = new Set<number>();
  for (let i = ends[ends.length - 1] ?? -1; i >= 0; i = back[i]) out.add(i);
  return out;
}

export function compareBooks(was: Book, now: Book): Changes {
  const old = new Map(was.pages.map((p, i) => [p.id, i])), have = new Set(now.pages.map((p) => p.id)), pages: PageChange[] = [];
  const cover: PageChange = { id: 'cover', how: 'changed', words: [], other: [] };
  if (was.cover !== now.cover) {
    cover.other = itemChanges(was.cover.elements, now.cover.elements, cover.words);
    if (!same(was.cover.background, now.cover.background)) cover.other.push('Background');
    if (Math.abs(was.cover.spine - now.cover.spine) > 0.01) cover.other.push(`Spine ${+was.cover.spine.toFixed(1)} mm, now ${+now.cover.spine.toFixed(1)} mm`);
    if (cover.words.length || cover.other.length) pages.push(cover);
  }
  const both = now.pages.filter((p) => old.has(p.id)), still = keptOrder(both.map((p) => old.get(p.id)!)), moved = new Set(both.filter((_, i) => !still.has(i)).map((p) => p.id));
  now.pages.forEach((p) => {
    if (!old.has(p.id)) pages.push({ id: p.id, how: 'added', words: [], other: [] });
    else {
      const c = pageChange(was.pages[old.get(p.id)!], p);
      if (c) pages.push({ ...c, other: [...(moved.has(p.id) ? ['Moved to another place'] : []), ...c.other] });
      else if (moved.has(p.id)) pages.push({ id: p.id, how: 'moved', words: [], other: ['Moved to another place'] });
    }
    // pages taken out are listed after the page they came after
    for (let k = (old.get(p.id) ?? -2) + 1; k > 0 && k < was.pages.length && !have.has(was.pages[k].id); k++) pages.push({ id: was.pages[k].id, how: 'removed', words: [], other: [] });
  });
  const listed = new Set(pages.map((p) => p.id));
  for (const p of was.pages) if (!have.has(p.id) && !listed.has(p.id)) pages.push({ id: p.id, how: 'removed', words: [], other: [] });
  const book: string[] = [];
  if (!same(was.meta, now.meta)) book.push('Title and details');
  if (!same(was.styles, now.styles)) book.push(`Text styles: ${Object.values(now.styles).filter((s) => !same(s, was.styles[s.id])).map((s) => s.name).join(', ') || 'one taken out'}`);
  if (!same(was.design, now.design)) book.push('Chapter design');
  if (!same(was.margins, now.margins)) book.push('Margins');
  if (!same(was.numbering, now.numbering)) book.push('Page numbering');
  if (was.profileId !== now.profileId || !same(was.customTrim, now.customTrim)) book.push('Book size');
  if (!same(was.swatches, now.swatches)) book.push('Swatches');
  if (!same(was.index, now.index)) book.push('Index');
  return { pages, book };
}

/** Put one page back as it was, in place or where it used to be. On a draft of the book now. */
export function putPageBack(draft: Book, was: Book, id: string): void {
  if (id === 'cover') draft.cover = structuredClone(was.cover);
  else {
    const at = was.pages.findIndex((p) => p.id === id), here = draft.pages.findIndex((p) => p.id === id);
    if (at < 0) return;
    const page = structuredClone(was.pages[at]);
    if (here >= 0) draft.pages[here] = page;
    else {
      const before = was.pages.slice(0, at).reverse().find((p) => draft.pages.some((q) => q.id === p.id));
      draft.pages.splice(before ? draft.pages.findIndex((p) => p.id === before.id) + 1 : 0, 0, page);
    }
  }
  const els = id === 'cover' ? was.cover.elements : ((was.pages.find((p) => p.id === id) as DesignPage | undefined)?.elements ?? []);
  for (const e of els) if (e.type === 'image' && e.assetId && !draft.assets[e.assetId] && was.assets[e.assetId]) draft.assets[e.assetId] = was.assets[e.assetId];
}
