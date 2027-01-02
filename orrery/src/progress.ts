// What someone has learned in the guide: the entries they have read, the lessons they have passed, and their
// answers to the day's alchemy prompt. Kept on this device and, when signed in, synced like the journal.
import type { Element } from './correspondences';
import type { LearnState } from './learn/state';

export interface LogEntry { e: Element; q: string; a: string }
export interface Progress {
  v: 1;
  /** Guide paths read, such as "alchemy/elements/fire". */
  seen: string[];
  /** Lessons by id: the best score of three, and whether passed. */
  lessons: Record<string, { best: number; done: boolean }>;
  /** The day's prompt and the answer written to it, by day ("2026-12-06"). */
  log: Record<string, LogEntry>;
  /** The days (local, "2026-12-06") on which something was practised: a check, a log answer, flashcards. */
  days: string[];
  /** Flashcards by id: the Leitner box, the day due, and the day first seen. */
  cards: Record<string, CardState>;
  /** Answers by topic (see topics.ts): how many right and wrong, across checks, quiz and flashcards. */
  tries: Record<string, { r: number; w: number }>;
  /** Achievements earned, by id, with the day each was earned. */
  badges: Record<string, string>;
  /** The tarot Path (learn.html): experience, lessons, how well each card is known, and the day's quests. */
  learn?: LearnState;
}
export interface CardState { b: number; d: string; f: string }
const KEY = 'orrery.progress';
const blank = (): Progress => ({ v: 1, seen: [], lessons: {}, log: {}, days: [], cards: {}, tries: {}, badges: {} });

export function loadProgress(): Progress {
  try {
    const p = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Partial<Progress> | null;
    return p ? { ...blank(), ...p, seen: Array.isArray(p.seen) ? p.seen : [], lessons: p.lessons ?? {}, log: p.log ?? {}, days: Array.isArray(p.days) ? p.days : [], cards: p.cards ?? {}, tries: p.tries ?? {}, badges: p.badges ?? {} } : blank();
  } catch { return blank(); }
}
export function save(p: Progress) { try { localStorage.setItem(KEY, JSON.stringify(p)); } catch { /* storage unavailable */ } }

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
  practised(p); save(p);
}

export function logAnswer(day: string, entry: LogEntry) {
  const p = loadProgress();
  if (entry.a.trim()) { p.log[day] = entry; practised(p, day); } else delete p.log[day];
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
export const hasProgress = (p = loadProgress()) => p.seen.length > 0 || Object.keys(p.lessons).length > 0 || Object.keys(p.log).length > 0 || Object.keys(p.cards).length > 0 || (p.learn?.xp ?? 0) > 0;

// ---------- the streak ----------
/** A local calendar day as "2026-12-06". */
export const dayKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const shift = (day: string, n: number) => { const d = new Date(day + 'T12:00:00'); d.setDate(d.getDate() + n); return dayKey(d); };
/** Mark a day as practised (today unless given), on a progress object that the caller saves. */
export function practised(p: Progress, day = dayKey(new Date())) {
  if (!p.days.includes(day)) { p.days.push(day); p.days.sort(); if (p.days.length > 800) p.days.splice(0, p.days.length - 800); }
}
export interface Streak { count: number; today: boolean; rests: number }
/**
 * Days practised in a row up to `today`. Gentle: today still to come does not break it, and one missed day
 * a week is a rest day that keeps the streak going (it does not add to the count). Two missed days in a
 * row, or a second miss within seven days of a rest, end it.
 */
export function streak(today: string, p: Pick<Progress, 'days'> = loadProgress()): Streak {
  const on = new Set(p.days), done = on.has(today);
  let d = done ? today : shift(today, -1), count = 0, rests = 0, lastRest: string | null = null;
  for (let n = 0; n < 3000; n++, d = shift(d, -1)) {
    if (on.has(d)) { count++; continue; }
    const prev = shift(d, -1);
    if (!on.has(prev)) break;
    if (lastRest && (Date.parse(lastRest) - Date.parse(d)) / 864e5 < 7) break;
    lastRest = d; rests++;
  }
  return { count, today: done, rests };
}

// ---------- strong and weak links ----------
/** Count an answer on a topic. Saves unless a progress object is passed in for the caller to save. */
export function tally(topic: string | undefined, right: boolean, p?: Progress) {
  if (!topic) return;
  const q = p ?? loadProgress(), t = (q.tries[topic] ??= { r: 0, w: 0 });
  if (right) t.r++; else t.w++;
  if (!p) save(q);
}
/** The topics answered least well, worst first: at least three answers, and less than 80% right. */
export function weakest(p = loadProgress(), n = 3): { topic: string; right: number; of: number }[] {
  return Object.entries(p.tries).map(([topic, t]) => ({ topic, right: t.r, of: t.r + t.w }))
    .filter((x) => x.of >= 3 && x.right / x.of < 0.8)
    .sort((a, b) => a.right / a.of - b.right / b.of || b.of - a.of).slice(0, n);
}
