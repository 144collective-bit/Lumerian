// Small milestones along the way: the first lesson, a week's streak, the whole deck learned. They are
// worked out from what is already kept (progress, journal, readings, charts) and, once earned, stay earned
// in progress, so they follow the account and survive a broken streak.
import { loadProgress, save, dayKey, type Progress } from './progress';
import { stats, type Stats } from './stats';

interface Ctx { s: Stats; charts: number }
export interface Badge { id: string; glyph: string; name: string; how: string; got: (c: Ctx) => boolean; tier?: 'gold' }

const json = <T>(key: string, fallback: T): T => { try { return (JSON.parse(localStorage.getItem(key) ?? 'null') as T) ?? fallback; } catch { return fallback; } };

export const BADGES: Badge[] = [
  { id: 'chart', glyph: '◉', name: 'Cast', how: 'Cast your birth chart', got: (c) => c.charts > 0 },
  { id: 'read-1', glyph: '❧', name: 'First page', how: 'Read an entry in the guides', got: (c) => c.s.read >= 1 },
  { id: 'read-25', glyph: '❦', name: 'Reader', how: 'Read 25 guide entries', got: (c) => c.s.read >= 25 },
  { id: 'read-100', glyph: '✠', name: 'Scholar', how: 'Read 100 guide entries', got: (c) => c.s.read >= 100, tier: 'gold' },
  { id: 'lesson-1', glyph: '①', name: 'Initiate', how: 'Pass your first lesson', got: (c) => c.s.lessons.done >= 1 },
  { id: 'lesson-5', glyph: '⑤', name: 'Halfway', how: 'Pass five lessons', got: (c) => c.s.lessons.done >= 5 },
  { id: 'lesson-all', glyph: '☉', name: 'Adept', how: 'Pass all ten lessons', got: (c) => c.s.lessons.done >= c.s.lessons.total, tier: 'gold' },
  { id: 'cards-1', glyph: '⧉', name: 'Shuffled', how: 'Review your first flashcard', got: (c) => c.s.cards.seen >= 1 },
  { id: 'cards-25', glyph: '♢', name: 'Linked', how: 'Learn 25 flashcards', got: (c) => c.s.cards.learned >= 25 },
  { id: 'cards-all', glyph: '♛︎', name: 'The whole chain', how: 'Learn all 100 flashcards', got: (c) => c.s.cards.learned >= c.s.cards.total, tier: 'gold' },
  { id: 'streak-3', glyph: '✶', name: 'Kindled', how: 'Practise three days in a row', got: (c) => c.s.streak >= 3 },
  { id: 'streak-7', glyph: '✷', name: 'A week of days', how: 'Practise seven days in a row', got: (c) => c.s.streak >= 7 },
  { id: 'streak-30', glyph: '✹', name: 'A lunar month', how: 'Practise thirty days in a row', got: (c) => c.s.streak >= 30, tier: 'gold' },
  { id: 'journal-1', glyph: '✎', name: 'First words', how: 'Write in your journal', got: (c) => c.s.journal.entries >= 1 },
  { id: 'journal-10', glyph: '☾', name: 'Keeper of days', how: 'Write ten journal entries', got: (c) => c.s.journal.entries >= 10 },
  { id: 'reading-1', glyph: '✦', name: 'First spread', how: 'Save a tarot reading', got: (c) => c.s.readings >= 1 },
  { id: 'reading-10', glyph: '✧', name: 'Diviner', how: 'Save ten tarot readings', got: (c) => c.s.readings >= 10 },
];

/** Earns whatever is newly due, saves it, and returns the badges just earned (oldest first). */
export function checkBadges(now = new Date(), p: Progress = loadProgress()): Badge[] {
  const c: Ctx = { s: stats(now, p), charts: json<{ charts?: unknown[] }>('orrery.charts', {}).charts?.length ?? 0 };
  const fresh = BADGES.filter((b) => !p.badges[b.id] && b.got(c));
  if (fresh.length) { const day = dayKey(now); for (const b of fresh) p.badges[b.id] = day; save(p); }
  return fresh;
}

/** Every badge, earned or not, earned first in the order they were earned. */
export function allBadges(p: Progress = loadProgress()): { b: Badge; on: string | null }[] {
  return BADGES.map((b) => ({ b, on: p.badges[b.id] ?? null }));
}
