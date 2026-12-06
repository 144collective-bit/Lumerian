// The numbers behind the home dashboard: what has been practised today and this week, and how far
// each part of the app has come. Everything is read from this device's storage.
import { loadProgress, dayKey, streak, weakest, type Progress } from './progress';
import { dueToday, deckStats } from './flashcards';
import { LESSON_ORDER } from './guide';
import { TOPICS } from './topics';

const json = <T>(key: string, fallback: T): T => { try { return (JSON.parse(localStorage.getItem(key) ?? 'null') as T) ?? fallback; } catch { return fallback; } };

export interface Ritual { id: 'cards' | 'journal' | 'lesson'; label: string; done: boolean; hint: string }
export interface Stats {
  streak: number;
  /** The last seven days, oldest first: was something practised? The last is today. */
  week: { day: string; on: boolean }[];
  lessons: { done: number; total: number; next: string | null };
  cards: { learned: number; seen: number; total: number; due: number };
  read: number;
  journal: { entries: number; today: boolean };
  readings: number;
  weak: { name: string; review: string; pct: number } | null;
  rituals: Ritual[];
}

export function stats(now = new Date(), p: Progress = loadProgress()): Stats {
  const today = dayKey(now), on = new Set(p.days);
  const week = Array.from({ length: 7 }, (_, i) => { const d = new Date(now); d.setDate(d.getDate() - 6 + i); const k = dayKey(d); return { day: k, on: on.has(k) }; });
  const done = LESSON_ORDER.filter((id) => p.lessons[id]?.done).length, next = LESSON_ORDER.find((id) => !p.lessons[id]?.done) ?? null;
  const deck = deckStats(p), due = dueToday(today, p).length;
  const journal = json<Record<string, string>>('orrery.journal', {});
  const entries = Object.values(journal).filter((t) => typeof t === 'string' && t.trim()).length, wrote = !!journal[today]?.trim();
  const w = weakest(p, 1)[0], topic = w ? TOPICS[w.topic] : undefined;
  const cardsDone = due === 0 && on.has(today);
  return {
    streak: streak(today, p).count, week,
    lessons: { done, total: LESSON_ORDER.length, next },
    cards: { ...deck, due },
    read: p.seen.length,
    journal: { entries, today: wrote },
    readings: json<unknown[]>('orrery.readings', []).length,
    weak: w && topic ? { name: topic.name, review: topic.review, pct: Math.round((w.right / w.of) * 100) } : null,
    rituals: [
      { id: 'cards', label: 'Flashcards', done: cardsDone, hint: due ? `${due} due` : on.has(today) ? 'reviewed' : 'all caught up' },
      { id: 'journal', label: 'Journal', done: wrote, hint: wrote ? 'written' : 'a line for today' },
      { id: 'lesson', label: 'Practice', done: on.has(today), hint: on.has(today) ? 'practised today' : next ? 'a lesson or quiz' : 'a quiz' },
    ].map((r) => (r.id === 'cards' && due === 0 && !on.has(today) ? { ...r, done: true } : r)) as Ritual[],
  };
}
