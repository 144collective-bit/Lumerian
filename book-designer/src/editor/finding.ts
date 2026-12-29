import { computed, signal } from '@preact/signals';
import { findInBook, matchesIn, replaceInBook, type FindOptions, type Hit } from '../model/find';
import type { Book } from '../model/types';
import { FLOW_GAP_MM } from '../render/flow';
import { activeEntry, book, goToEntry, goToPage, layout, notify, select, update, view } from '../store/state';
import { panel } from './ui';

/** Find and replace: what is being looked for, and showing it on the page. */
export const finding = signal({ words: '', by: '' });
export const findOptions = signal<FindOptions>({ matchCase: false, wholeWord: false });
/** Which match is chosen; -1 before the first. */
export const chosenHit = signal(-1);
/** What the Words panel is showing the places of. */
export const checking = signal<{ words: string; o: FindOptions } | null>(null);
/** What is marked on the pages now, for whichever panel is open. */
const looking = computed(() => (panel.value === 'find' ? { words: finding.value.words, o: findOptions.value } : panel.value === 'words' ? checking.value : null));
export const hits = computed<Hit[]>(() => (looking.value && book.value ? findInBook(book.value, looking.value.words, looking.value.o) : []));

/** A match in a chapter whose page is not known until its text is on screen. */
let inChapter: Hit | null = null;

export function goToHit(i: number) {
  const list = hits.value;
  if (!list.length) return;
  const at = ((i % list.length) + list.length) % list.length, h = list[at];
  chosenHit.value = at;
  inChapter = h.kind === 'chapter' ? h : null;
  if (h.scope === 'cover') view.value = { kind: 'cover' };
  else {
    goToEntry(h.scope);
    activeEntry.value = h.scope;
  }
  select(h.scope, h.el ? [h.el] : []);
}

export function replaceHit() {
  const list = hits.value, { words, by } = finding.value;
  if (!list.length) return;
  if (chosenHit.value < 0 || chosenHit.value >= list.length) return goToHit(0);
  const h = list[chosenHit.value];
  update((d) => void replaceInBook(d as Book, words, by, findOptions.value, h));
  // the next match is now in this one's place, unless the new words hold the old ones
  const again = matchesIn(by, words, findOptions.value).length;
  if (hits.value.length) goToHit(chosenHit.value + again);
  else chosenHit.value = -1;
}

export function replaceEvery() {
  const { words, by } = finding.value, pages = new Set(hits.value.map((h) => h.scope)).size;
  let n = 0;
  update((d) => void (n = replaceInBook(d as Book, words, by, findOptions.value)));
  chosenHit.value = -1;
  if (n) notify(`Replaced ${n} ${n === 1 ? 'match' : 'matches'} on ${pages} ${pages === 1 ? 'page' : 'pages'}. Undo puts them back.`, 'ok');
}

// ---------- marking matches on the page ----------

/** The matches inside an element on screen, as ranges. Formatting inside a match does not matter. */
function rangesIn(root: Element, words: string, o: FindOptions): Range[] {
  const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
  const parts: { node: Text; at: number }[] = [];
  let text = '', skip: Element | null = null;
  for (let n = walk.nextNode(); n; n = walk.nextNode()) {
    if (skip?.contains(n)) continue;
    if (n instanceof Text) {
      parts.push({ node: n, at: text.length });
      text += n.data;
    } else if (n instanceof HTMLElement) {
      if (n.classList.contains('flow-head')) skip = n;
      else if (n.tagName === 'BR') text += '\n';
      else if (/^(P|DIV|H\d|LI|BLOCKQUOTE|FIGCAPTION)$/.test(n.tagName)) text += '\u2029';
    }
  }
  const place = (i: number): [Text, number] | null => {
    for (let k = parts.length - 1; k >= 0; k--) if (parts[k].at <= i) return [parts[k].node, Math.min(i - parts[k].at, parts[k].node.length)];
    return null;
  };
  return matchesIn(text, words, o).flatMap(([s, e]) => {
    const a = place(s), z = place(e - 1);
    if (!a || !z) return [];
    const r = document.createRange();
    r.setStart(...a);
    r.setEnd(z[0], Math.min(z[1] + 1, z[0].length));
    return [r];
  });
}

const canMark = () => typeof CSS !== 'undefined' && 'highlights' in CSS && typeof Highlight !== 'undefined';

/** Mark every match on the spread in view, and the chosen one more strongly. Called after the canvas draws. */
export function markHits(spread: HTMLElement | null) {
  const { words, o } = looking.value ?? { words: '', o: findOptions.value };
  if ((!words.trim() && !o.pattern) || !spread) {
    if (canMark()) {
      CSS.highlights.delete('found');
      CSS.highlights.delete('found-now');
    }
    return;
  }
  const h = hits.value[chosenHit.value], all: Range[] = [];
  let now: Range | undefined;
  spread.querySelectorAll('[data-text]').forEach((box) => {
    const found = rangesIn(box, words, o);
    all.push(...found);
    if (h?.kind === 'text' && (box as HTMLElement).dataset.el === h.el) now ??= found[h.n];
  });
  if (!o.boxesOnly) spread.querySelectorAll<HTMLElement>('[data-flow]').forEach((box) => {
    const found = rangesIn(box, words, o);
    all.push(...found);
    if (h?.kind !== 'chapter' || box.dataset.flow !== h.scope) return;
    now ??= found[Math.min(h.n, found.length - 1)];
    if (inChapter !== h || !now) return;
    // The whole chapter is in the page as a row of columns, one a page: which column is the match in?
    inChapter = null;
    const text = box.firstElementChild!.getBoundingClientRect(), perMm = text.width / (parseFloat((box.firstElementChild as HTMLElement).style.width) || 1);
    const sub = Math.floor((now.getBoundingClientRect().left - text.left) / (text.width + FLOW_GAP_MM * perMm) + 0.02);
    const first = layout.peek()?.firstPage[h.scope];
    if (first !== undefined && sub > 0) goToPage(first + sub);
  });
  if (!canMark()) return;
  CSS.highlights.set('found', new Highlight(...all));
  const chosen = new Highlight(...(now ? [now] : []));
  chosen.priority = 1;
  CSS.highlights.set('found-now', chosen);
}
