import { signal } from '@preact/signals';

/** A question waiting for a yes or no, shown over everything else (ConfirmDialog). */
export const question = signal<null | { text: string; yes: string; danger: boolean; answer: (ok: boolean) => void }>(null);
/** Ask before doing something. The browser's own confirm() is not there inside a sandboxed page. */
export const ask = (text: string, yes: string, danger = false) =>
  new Promise<boolean>((done) => {
    question.value?.answer(false);
    question.value = { text, yes, danger, answer: (ok) => { question.value = null; done(ok); } };
  });

/** Where a book is in the page's address. A plain name, which a page inside another can keep. */
export const goToBook = (id: string | null) => void (location.hash = id ? `book-${id}` : '');

export type PanelId = 'pages' | 'layouts' | 'images' | 'insert' | 'styles' | 'book';
export const panel = signal<PanelId>('pages');
export const dialog = signal<null | 'preflight' | 'export' | 'shortcuts' | 'add-page' | 'volumes' | 'index'>(null);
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
