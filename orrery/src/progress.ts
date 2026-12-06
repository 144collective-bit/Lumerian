// What someone has learned in the guide: the entries they have read, the lessons they have passed, and their
// answers to the day's alchemy prompt. Kept on this device and, when signed in, synced like the journal.
import type { Element } from './correspondences';

export interface LogEntry { e: Element; q: string; a: string }
export interface Progress {
  v: 1;
  /** Guide paths read, such as "alchemy/elements/fire". */
  seen: string[];
  /** Lessons by id: the best score of three, and whether passed. */
  lessons: Record<string, { best: number; done: boolean }>;
  /** The day's prompt and the answer written to it, by day ("2026-12-06"). */
  log: Record<string, LogEntry>;
}
const KEY = 'orrery.progress';
const blank = (): Progress => ({ v: 1, seen: [], lessons: {}, log: {} });

export function loadProgress(): Progress {
  try {
    const p = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Partial<Progress> | null;
    return p ? { ...blank(), ...p, seen: Array.isArray(p.seen) ? p.seen : [], lessons: p.lessons ?? {}, log: p.log ?? {} } : blank();
  } catch { return blank(); }
}
function save(p: Progress) { try { localStorage.setItem(KEY, JSON.stringify(p)); } catch { /* storage unavailable */ } }

export function markSeen(path: string) {
  const p = loadProgress();
  if (p.seen.includes(path)) return;
  p.seen.push(path); save(p);
}
export const isSeen = (path: string, p = loadProgress()) => p.seen.includes(path);

/** A lesson's check is passed with two of three right. */
export const PASS = 2;
export function recordLesson(id: string, score: number) {
  const p = loadProgress(), was = p.lessons[id] ?? { best: 0, done: false };
  p.lessons[id] = { best: Math.max(was.best, score), done: was.done || score >= PASS };
  save(p);
}

export function logAnswer(day: string, entry: LogEntry) {
  const p = loadProgress();
  if (entry.a.trim()) p.log[day] = entry; else delete p.log[day];
  save(p);
}
/** How many answered days each element had in the last `days` days, ending with `day`. */
export function elementsWorked(day: string, days = 30, p = loadProgress()): Record<Element, number> {
  const out = { Fire: 0, Air: 0, Water: 0, Earth: 0 } as Record<Element, number>;
  const end = Date.parse(day + 'T12:00:00Z');
  for (const [k, v] of Object.entries(p.log)) {
    const age = (end - Date.parse(k + 'T12:00:00Z')) / 864e5;
    if (age >= 0 && age < days && v.a.trim() && out[v.e] !== undefined) out[v.e]++;
  }
  return out;
}
/** Whether this device has any progress worth keeping, for the sync's "which copy" question. */
export const hasProgress = (p = loadProgress()) => p.seen.length > 0 || Object.keys(p.lessons).length > 0 || Object.keys(p.log).length > 0;
