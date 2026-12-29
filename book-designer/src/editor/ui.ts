import { options } from 'preact';
import { signal } from '@preact/signals';
import type { Look } from '../model/look';
import type { Book } from '../model/types';
import { remember, remembered } from '../store/remember';

/** A question waiting for a yes or no, shown over everything else (ConfirmDialog). */
export const question = signal<null | { text: string; yes: string; danger: boolean; answer: (ok: boolean) => void }>(null);
/** Ask before doing something. The browser's own confirm() is not there inside a sandboxed page. */
export const ask = (text: string, yes: string, danger = false) =>
  new Promise<boolean>((done) => {
    question.value?.answer(false);
    question.value = { text, yes, danger, answer: (ok) => { question.value = null; done(ok); } };
  });

/** Ref for the box to type in first. A browser honours the autofocus attribute only once on a page. */
export const focusFirst = (el: HTMLInputElement | null) => void (el && document.activeElement !== el && !el.dataset.met && ((el.dataset.met = '1'), el.focus(), requestAnimationFrame(() => el.focus())));

/** Make a change and draw it at once, so that letters typed straight after a shortcut land in the box it opened. */
export function atOnce(change: () => void) {
  const wait = options.debounceRendering;
  options.debounceRendering = (draw) => draw();
  try {
    change();
  } finally {
    options.debounceRendering = wait;
  }
}

/** The key that goes with letters in shortcuts, as this computer names it. */
export const MOD = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘' : 'Ctrl';

/** Where a book is in the page's address. A plain name, which a page inside another can keep. */
export const goToBook = (id: string | null) => void (location.hash = id ? `book-${id}` : '');

/** What fills the screen over the editor: every page at once, or the book as its reader will see it. */
export const fullView = signal<null | 'overview' | 'reading' | 'compare'>(null);

export type PanelId = 'pages' | 'layouts' | 'images' | 'insert' | 'styles' | 'find' | 'words' | 'notes' | 'book';
export const panel = signal<PanelId>('pages');
export const dialog = signal<null | 'preflight' | 'export' | 'shortcuts' | 'add-page' | 'volumes' | 'index' | 'search' | 'versions' | 'colours' | 'repeat' | 'save-layout' | 'pictures' | 'proof'>(null);
/** The older copy of the book on show beside this one (Compare.tsx). */
export const comparing = signal<{ id: string; name: string; was: Book } | null>(null);
/** Rulers along the pages, to pull guide lines from. */
export const rulers = signal(remembered('rulers', false));
export const toggleRulers = () => remember('rulers', (rulers.value = !rulers.value));
/** The note chosen in the Notes panel, and on the page. */
export const activePin = signal<string | null>(null);
/** The look "Copy look" took. While `painting`, each item clicked is given it. */
export const copiedLook = signal<Look | null>(null);
export const painting = signal(false);
/** Text chapter open in the writing drawer. */
export const flowEditor = signal<string | null>(null);
/** Text boxes whose text does not fit. */
export const oversetIds = signal<Set<string>>(new Set());
/** Library screen or an open book. */
/** The zoom that fits the spread on the stage, set by the canvas. */
export const fitZoom = signal(1);
/** Steps for zooming in and out: Fit is 0. */
export const ZOOM_STEPS = [0.25, 0.33, 0.5, 0.67, 0.75, 1, 1.25, 1.5, 2, 3, 4];
/** The next zoom step in or out from the current zoom (0 = fit). */
export function stepZoom(z: number, dir: 1 | -1): number {
  const cur = z || fitZoom.value;
  const next = dir > 0 ? ZOOM_STEPS.find((s) => s > cur * 1.01) : [...ZOOM_STEPS].reverse().find((s) => s < cur / 1.01);
  return next ?? (dir > 0 ? ZOOM_STEPS[ZOOM_STEPS.length - 1] : ZOOM_STEPS[0]);
}
export const route = signal<{ screen: 'library' } | { screen: 'editor'; id: string }>({ screen: 'library' });
