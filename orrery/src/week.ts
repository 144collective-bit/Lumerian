// The weekly recap: a look back over the week (practice, journal, readings, badges, the sky's big
// moments) and a look ahead at the week to come, for the sky and for your chart. It appears on Home on
// Sunday, and on Monday for anyone who missed it, until it is put away; any other day it opens from
// the progress card.
import { loadProgress, dayKey, type Progress } from './progress';
import { BADGES } from './achievements';

const DAY = 86400000;
const json = <T>(key: string, fallback: T): T => { try { return (JSON.parse(localStorage.getItem(key) ?? 'null') as T) ?? fallback; } catch { return fallback; } };
const SEEN_KEY = 'orrery.week';

/** The Monday that starts the week of `d`, at local midnight. */
export function mondayOf(d: Date): Date { const m = new Date(d.getFullYear(), d.getMonth(), d.getDate()); m.setDate(m.getDate() - ((m.getDay() + 6) % 7)); return m; }

/** The week a recap looks back on: this week, except on Monday, when it is the week just ended. */
export function recapWeek(now: Date): { from: Date; to: Date; key: string } {
  const mon = mondayOf(now), monday = now.getDay() === 1;
  const from = monday ? new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() - 7) : mon;
  const to = new Date(from.getFullYear(), from.getMonth(), from.getDate() + 6);
  return { from, to, key: dayKey(from) };
}

/** Whether the recap card should show itself today: Sunday or Monday, until put away for that week. */
export function recapDue(now: Date): boolean {
  const d = now.getDay();
  return (d === 0 || d === 1) && localStorage.getItem(SEEN_KEY) !== recapWeek(now).key;
}
export function putAway(now: Date) { try { localStorage.setItem(SEEN_KEY, recapWeek(now).key); } catch { /* storage unavailable */ } }

export interface WeekStats {
  from: string; to: string;
  practised: number; lastPractised: number;
  /** Mon..Sun: practised on that day? null for days still to come. */
  days: (boolean | null)[];
  newCards: number; answers: number; journal: number; readings: number;
  badges: { glyph: string; name: string }[];
}

export function weekStats(now: Date, p: Progress = loadProgress()): WeekStats {
  const { from, to } = recapWeek(now), today = dayKey(now);
  const keys = Array.from({ length: 7 }, (_, i) => dayKey(new Date(from.getFullYear(), from.getMonth(), from.getDate() + i)));
  const prev = Array.from({ length: 7 }, (_, i) => dayKey(new Date(from.getFullYear(), from.getMonth(), from.getDate() - 7 + i)));
  const inWeek = (k: string) => k >= keys[0] && k <= keys[6];
  const on = new Set(p.days);
  const journal = json<Record<string, string>>('orrery.journal', {});
  const start = from.getTime(), end = start + 7 * DAY;
  const days = keys.map((k) => (k > today ? null : on.has(k)));
  return {
    from: keys[0], to: dayKey(to),
    practised: days.filter(Boolean).length,
    lastPractised: prev.filter((k) => on.has(k)).length,
    days,
    newCards: Object.values(p.cards).filter((c) => inWeek(c.f)).length,
    answers: Object.keys(p.log).filter(inWeek).length,
    journal: Object.entries(journal).filter(([k, t]) => inWeek(k) && typeof t === 'string' && t.trim()).length,
    readings: json<{ t: number }[]>('orrery.readings', []).filter((r) => r.t >= start && r.t < end).length,
    badges: BADGES.filter((b) => p.badges[b.id] && inWeek(p.badges[b.id])).map((b) => ({ glyph: b.glyph, name: b.name })),
  };
}

/** A line on how the week went, warm whatever the numbers. */
export function weekLine(s: WeekStats): string {
  const d = s.practised, diff = d - s.lastPractised;
  if (d === 0) return 'A quiet week for practice. The sky kept turning: one card or one line in the journal starts the next.';
  const days = `${d} day${d === 1 ? '' : 's'}`;
  if (d === 7) return 'You practised every day this week: a full turn of the week.';
  if (diff > 0) return `You practised on ${days}, ${diff} more than the week before.`;
  if (diff < 0) return `You practised on ${days}. A lighter week than the last, and every day counts.`;
  return `You practised on ${days}, steady with the week before.`;
}
