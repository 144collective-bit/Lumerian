import { computed, effect, signal } from '@preact/signals';
import { produce, type Draft } from 'immer';
import type { Book, Element, PageEntry } from '../model/types';
import { resolveProfile } from '../profiles';
import { computeLayout, spreadIndexOf, spreads, type BookLayout } from '../render/layout';
import { spineSpecOf, syncSpine, wantedSpine } from '../model/spine';
import { syncRepeats } from '../model/repeat';
import { saveBook } from './db';

export const book = signal<Book | null>(null);
export const profile = computed(() => (book.value ? resolveProfile(book.value.profileId, book.value.customTrim) : null));
export const layout = signal<BookLayout | null>(null);
export const layoutBusy = signal(false);

/** What the canvas shows: a spread (by spread index) or the cover. */
export const view = signal<{ kind: 'spread'; index: number } | { kind: 'cover' }>({ kind: 'spread', index: 0 });
/** Selected elements; `scope` is the owning page id, or 'cover'. */
export const selection = signal<{ scope: string; ids: string[] }>({ scope: '', ids: [] });
/** Page entry the inspector shows when no element is selected. */
export const activeEntry = signal<string | null>(null);
export const editingText = signal<string | null>(null);
export const cropping = signal<string | null>(null);
export const showGuides = signal(true);
export const previewMode = signal(false);
export const zoom = signal(0); // 0 = fit
export const saveState = signal<'saved' | 'saving' | 'unsaved'>('saved');
export const toast = signal<{ text: string; kind?: 'error' | 'ok' } | null>(null);

export function notify(text: string, kind?: 'error' | 'ok') {
  toast.value = { text, kind };
  setTimeout(() => {
    if (toast.value?.text === text) toast.value = null;
  }, 3800);
}

// ---------- history ----------

const past: Book[] = [];
const future: Book[] = [];
export const historyVersion = signal(0);
/** How many changes have been made since the page was opened, each undo step counting as one. */
export const steps = signal(0);
let lastKey = '';
let lastTime = 0;

/**
 * Change the book. `coalesce` merges rapid edits of the same field into one
 * undo step; `history: false` skips the undo stack (live drags commit once at the end).
 */
export function update(fn: (draft: Draft<Book>) => void, opts: { coalesce?: string; history?: boolean } = {}) {
  const current = book.value;
  if (!current) return;
  const next = syncRepeats(current, produce(current, (d) => {
    fn(d);
    d.updated = Date.now();
  }), profile.value?.trim.w ?? 0);
  if (next === current) return;
  if (opts.history !== false) {
    const now = Date.now();
    const merge = opts.coalesce && opts.coalesce === lastKey && now - lastTime < 1200;
    if (!merge) {
      past.push(current);
      if (past.length > 150) past.shift();
      future.length = 0;
      steps.value++;
    }
    lastKey = opts.coalesce ?? '';
    lastTime = now;
    historyVersion.value++;
  }
  book.value = next;
}

/** Record the state before a live drag so the whole drag undoes in one step. */
export function checkpoint() {
  if (!book.value) return;
  past.push(book.value);
  if (past.length > 150) past.shift();
  future.length = 0;
  lastKey = '';
  historyVersion.value++;
  steps.value++;
}

export const canUndo = computed(() => (historyVersion.value, past.length > 0));
export const canRedo = computed(() => (historyVersion.value, future.length > 0));

export function undo() {
  const prev = past.pop();
  if (!prev || !book.value) return;
  future.push(book.value);
  book.value = prev;
  historyVersion.value++;
  pruneSelection();
}

export function redo() {
  const next = future.pop();
  if (!next || !book.value) return;
  past.push(book.value);
  book.value = next;
  historyVersion.value++;
  pruneSelection();
}

export function resetHistory() {
  past.length = 0;
  future.length = 0;
  historyVersion.value++;
}

function pruneSelection() {
  const s = selection.value;
  if (!s.ids.length) return;
  const els = elementsOf(s.scope);
  const ids = s.ids.filter((id) => els?.some((e) => e.id === id));
  if (ids.length !== s.ids.length) selection.value = { scope: s.scope, ids };
}

// ---------- lookups ----------

export function entryById(id: string | null | undefined): PageEntry | undefined {
  return book.value?.pages.find((p) => p.id === id);
}

export function elementsOf(scope: string): Element[] | undefined {
  const b = book.value;
  if (!b) return undefined;
  if (scope === 'cover') return b.cover.elements;
  const e = b.pages.find((p) => p.id === scope);
  return e?.type === 'design' ? e.elements : undefined;
}

/** Mutable element list inside an immer draft. */
export function draftElements(d: Draft<Book>, scope: string): Draft<Element>[] | undefined {
  if (scope === 'cover') return d.cover.elements;
  const e = d.pages.find((p) => p.id === scope);
  return e?.type === 'design' ? e.elements : undefined;
}

export const selectedElements = computed(() => {
  const s = selection.value;
  const els = elementsOf(s.scope) ?? [];
  return s.ids.map((id) => els.find((e) => e.id === id)).filter(Boolean) as Element[];
});

export function select(scope: string, ids: string[]) {
  selection.value = { scope, ids };
  if (scope && scope !== 'cover') activeEntry.value = scope;
  if (editingText.value && !ids.includes(editingText.value)) editingText.value = null;
  if (cropping.value && !ids.includes(cropping.value)) cropping.value = null;
}

export function goToEntry(entryId: string) {
  const l = layout.value;
  const first = l?.firstPage[entryId];
  activeEntry.value = entryId;
  if (first !== undefined) view.value = { kind: 'spread', index: spreadIndexOf(first) };
}

export function goToPage(pageIndex: number) {
  view.value = { kind: 'spread', index: spreadIndexOf(pageIndex) };
}

// The inspector follows the spread on screen: when you turn to a spread that
// does not hold the active page, its first page becomes active.
effect(() => {
  const v = view.value;
  const l = layout.value;
  const b = book.peek();
  if (!l || !b || v.kind !== 'spread') return;
  const s = spreads(l)[v.index];
  if (!s) return;
  const ids = [s.left, s.right].filter((x) => x && !x.blank).map((x) => b.pages[x!.entryIndex]?.id);
  if (ids.length && !ids.includes(activeEntry.peek() ?? '')) activeEntry.value = ids[0]!;
});

// ---------- layout and autosave ----------

let layoutRun = 0;
let layoutTimer: number | undefined;
effect(() => {
  const b = book.value;
  const p = profile.value;
  if (!b || !p) return;
  clearTimeout(layoutTimer);
  layoutTimer = window.setTimeout(async () => {
    const run = ++layoutRun;
    layoutBusy.value = true;
    try {
      const l = await computeLayout(b, p, layout.peek()?.pages.length ?? 0);
      if (run === layoutRun) {
        layout.value = l;
        // A spine set from the page count follows it. Not an undo step of its own:
        // undoing the edit that changed the page count brings the old width back.
        const due = spineSpecOf(b, p).mode === 'auto' && (!b.cover.spineSpec || Math.abs(wantedSpine(b, p, l.pages.length) - b.cover.spine) >= 0.05);
        if (due && book.peek() === b) update((d) => void syncSpine(d as Book, p, l.pages.length), { history: false });
      }
    } finally {
      if (run === layoutRun) layoutBusy.value = false;
    }
  }, layout.peek() ? 120 : 0);
});

let saveTimer: number | undefined;
let lastSaved: Book | null = null;
effect(() => {
  const b = book.value;
  if (!b || b === lastSaved) return;
  saveState.value = 'unsaved';
  clearTimeout(saveTimer);
  saveTimer = window.setTimeout(async () => {
    saveState.value = 'saving';
    try {
      await saveBook(b);
    } catch {
      saveState.value = 'unsaved';
      notify('This browser could not store the change. Save the book file (Export) to keep your work.', 'error');
      return;
    }
    lastSaved = b;
    if (book.peek() === b) saveState.value = 'saved';
  }, 500);
});

export function markLoaded(b: Book) {
  lastSaved = b;
  saveState.value = 'saved';
}
