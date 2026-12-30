// What the Library remembers: where you are in each book, bookmarks, highlights and notes, and reading settings.
// Kept in localStorage under one key, which the account sync (src/sync.ts) carries across devices.

import { dayKey } from '../progress';
import { reached } from '../reading';

export interface Mark { id: string; b: string; c: string; p: number; x: string; t: number }
export interface Highlight { id: string; b: string; c: string; p: number; s: number; e: number; x: string; note: string; t: number }
export interface Place { p: number; f: number; t: number; /** the furthest reached (0–1), which scrolling back up leaves alone */ m?: number }
interface State {
  v: 1;
  last: { b: string; c: string } | null;
  /** the chapter last looked at on each book's shelf */
  shelf: Record<string, string>;
  /** reading place in each chapter: block index, and how far through the chapter (0–1) */
  pos: Record<string, Place>;
  /** seconds read on each day (local, "2026-12-30"), for the card on Home */
  days: Record<string, number>;
  /** seconds read between midnight and four, for a badge */
  night: number;
  marks: Mark[];
  hl: Highlight[];
  prefs: { size: number; night: boolean; /** Line spacing: 0 snug, 1 normal, 2 airy. */ lh: number };
}

const KEY = 'orrery.library';
const blank = (): State => ({ v: 1, last: null, shelf: {}, pos: {}, days: {}, night: 0, marks: [], hl: [], prefs: { size: 19, night: true, lh: 1 } }); // the reader opens black, like the orrery; Paper turns it white

function load(): State {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    if (s && s.v === 1) return { ...blank(), ...s, prefs: { ...blank().prefs, ...s.prefs } };
  } catch { /* start fresh */ }
  return blank();
}

export const state = load();
let timer = 0, pending = false;
const listeners = new Set<() => void>();
export function save(now = false) {
  clearTimeout(timer); pending = true;
  const write = () => { pending = false; try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* storage full or unavailable */ } listeners.forEach((f) => f()); };
  if (now) write(); else timer = window.setTimeout(write, 400);
}
export const onSave = (f: () => void) => listeners.add(f);
/** Something to add just before the page goes, while it can still be saved. */
const leaving = new Set<() => void>();
export const onLeave = (f: () => void) => leaving.add(f);
// on the way out, write only a change still waiting: never the whole state over what an account pull or another tab put there
window.addEventListener('pagehide', () => {
  leaving.forEach((f) => f());
  let pulled = false; try { pulled = sessionStorage.getItem('orrery.pulled') === '1'; sessionStorage.removeItem('orrery.pulled'); } catch { /* storage unavailable */ }
  if (pending && !pulled) save(true);
});
// another tab (the orrery, or a sync) changed the Library's data: take it up, so a later save does not undo it
window.addEventListener('storage', (e) => {
  if (e.key !== KEY) return;
  const fresh = load(); clearTimeout(timer); pending = false;
  Object.assign(state, fresh);
  listeners.forEach((f) => f());
});

export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
export const key = (b: string, c: string) => `${b}/${c}`;

export function setPlace(b: string, c: string, p: number, f: number) {
  const at = Math.round(f * 1000) / 1000;
  state.pos[key(b, c)] = { p, f: at, m: Math.max(at, reached(state.pos[key(b, c)])), t: Date.now() };
  state.last = { b, c };
  save();
}
/** Adds time read to today. */
export function addTime(secs: number) {
  const now = new Date(), d = dayKey(now);
  state.days[d] = Math.round((state.days[d] ?? 0) + secs);
  if (now.getHours() < 4) state.night = Math.round(state.night + secs);
  save();
}
export const place = (b: string, c: string): Place | undefined => state.pos[key(b, c)];

export function addMark(b: string, c: string, p: number, x: string): Mark {
  const m = { id: uid(), b, c, p, x: x.slice(0, 220), t: Date.now() };
  state.marks.unshift(m); save(true); return m;
}
export function addHighlight(h: Omit<Highlight, 'id' | 't'>): Highlight {
  const full = { ...h, id: uid(), t: Date.now() };
  state.hl.unshift(full); save(true); return full;
}
export function removeMark(id: string) { state.marks = state.marks.filter((m) => m.id !== id); save(true); }
export function removeHighlight(id: string) { state.hl = state.hl.filter((h) => h.id !== id); save(true); }
export function noteHighlight(id: string, note: string) { const h = state.hl.find((x) => x.id === id); if (h) { h.note = note.trim(); h.t = Date.now(); save(true); } }
