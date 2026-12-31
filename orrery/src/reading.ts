// Reading in the Library, counted: chapters finished, how far through each book, time read, the reading streak,
// and what has been marked. Read from what the Library keeps (src/library/store.ts), for the card on Home.
import type { Index } from './library/data';
import type { Place } from './library/store';
import { streak, dayKey } from './progress';

/** A chapter read past here counts as finished (its last lines never quite reach the top of the screen). */
export const FINISHED = 0.97;
/** A day counts towards the reading streak from this many seconds read. */
export const DAY_COUNTS = 60;
/** Reading is taken to have stopped this long after the last touch, scroll or key (a full page takes about two minutes). */
export const IDLE_MS = 120_000;

/** The furthest point reached in a chapter: scrolling back up does not undo what was read. */
export const reached = (pl?: Place): number => Math.min(1, Math.max(pl?.f ?? 0, pl?.m ?? 0));

/** Seconds to count for one tick of the reader's clock. None when nobody has touched the page lately, and never more
 *  than two ticks at once, so a computer waking from sleep does not count the night as reading. */
export const readFor = (now: number, last: number, touched: number, tick: number): number =>
  (now - touched > IDLE_MS || now <= last ? 0 : Math.min(now - last, tick * 2) / 1000);

export interface Saved {
  last: { b: string; c: string } | null; pos: Record<string, Place>; days: Record<string, number>; night: number;
  marks: number; hl: number; notes: number;
}
export function loadReading(): Saved {
  let s: { last?: Saved['last']; pos?: Saved['pos']; days?: Saved['days']; night?: number; marks?: unknown[]; hl?: { note?: string }[] } | null = null;
  try { s = JSON.parse(localStorage.getItem('orrery.library') ?? 'null'); } catch { /* nothing readable: nothing read */ }
  const hl = Array.isArray(s?.hl) ? s.hl : [];
  return { last: s?.last ?? null, pos: s?.pos ?? {}, days: s?.days ?? {}, night: s?.night ?? 0, marks: Array.isArray(s?.marks) ? s.marks.length : 0, hl: hl.length, notes: hl.filter((h) => h.note?.trim()).length };
}

export interface Reading {
  /** Nothing has been read or marked yet. */
  fresh: boolean;
  /** Chapters (or books of the Bible) finished, of how many. */
  done: number; total: number;
  /** Where to go on: the chapter last open, or the one after it when that is finished. */
  next: { title: string; book: string; href: string; f: number; started: boolean } | null;
  /** The books begun, the one read last first. */
  books: { id: string; title: string; f: number; done: number; total: number }[];
  /** Seconds read: in all, and in the seven days ending today. */
  secs: number; week: number;
  /** Seconds read on each of those seven days, oldest first. */
  days: { day: string; secs: number }[];
  streak: number; today: boolean;
  marks: number; hl: number; notes: number;
}

export function reading(index: Pick<Index, 'books'>, today = dayKey(new Date()), s = loadReading()): Reading {
  let done = 0, total = 0;
  const books: (Reading['books'][number] & { t: number })[] = [];
  for (const b of index.books) {
    const at = b.chapters.map((c) => s.pos[`${b.id}/${c.id}`]), n = at.filter((p) => reached(p) > FINISHED).length;
    done += n; total += at.length;
    if (at.some(Boolean)) books.push({ id: b.id, title: b.parts === 'books' ? b.short : b.volume ? `${b.title} · ${b.volume.split(' · ')[0]}` : b.title, f: at.reduce((t, p) => t + reached(p), 0) / at.length, done: n, total: at.length, t: Math.max(...at.map((p) => p?.t ?? 0)) });
  }
  books.sort((a, b) => b.t - a.t);

  let next: Reading['next'] = null;
  const b = index.books.find((x) => x.id === s.last?.b), i = b ? b.chapters.findIndex((c) => c.id === s.last!.c) : -1;
  if (b && i >= 0) {
    const over = (s.pos[`${b.id}/${b.chapters[i].id}`]?.f ?? 0) > FINISHED && i + 1 < b.chapters.length;
    const c = b.chapters[over ? i + 1 : i], pl = s.pos[`${b.id}/${c.id}`];
    next = { title: c.title, book: b.title, f: pl?.f ?? 0, started: !!pl, href: `library.html#b=${encodeURIComponent(b.id)}&c=${encodeURIComponent(c.id)}${pl && pl.f <= FINISHED ? `&p=${pl.p}` : ''}` };
  }

  const from = new Date(today + 'T12:00:00'); from.setDate(from.getDate() - 6);
  const first = dayKey(from), days = Object.entries(s.days);
  const seven = Array.from({ length: 7 }, (_, i) => { const d = new Date(first + 'T12:00:00'); d.setDate(d.getDate() + i); const day = dayKey(d); return { day, secs: s.days[day] ?? 0 }; });
  const st = streak(today, { days: days.filter(([, n]) => n >= DAY_COUNTS).map(([d]) => d) });
  const secs = days.reduce((t, [, n]) => t + n, 0);
  return {
    fresh: !books.length && !secs && !s.marks && !s.hl, done, total, next, books: books.map(({ t: _, ...x }) => x),
    secs, week: days.reduce((t, [d, n]) => t + (d >= first && d <= today ? n : 0), 0), days: seven,
    streak: st.count, today: st.today, marks: s.marks, hl: s.hl, notes: s.notes,
  };
}

/** How many sections each book has. The catalogue is not loaded for the badges, which would weigh on Home; a test holds the two together. */
export const BOOK_SIZES: Record<string, number> = { hall: 50, bullinger: 20, isis1: 17, isis2: 16, kjv1: 39, kjv2: 27 };
/** What the Library's badges are earned by. */
export interface Feats {
  sections: number;
  /** The book nearest to being finished: sections finished, of how many. */
  book: [number, number];
  /** The longest run of days read, so a streak that ended before Home was next opened still counts. */
  run: number;
  secs: number; hl: number; night: number;
}
export function feats(s = loadReading()): Feats {
  const each = Object.fromEntries(Object.keys(BOOK_SIZES).map((b) => [b, 0]));
  let sections = 0;
  for (const [k, pl] of Object.entries(s.pos)) { const b = k.split('/')[0]; if (b in each && reached(pl) > FINISHED) { sections++; each[b]++; } }
  const book = Object.entries(BOOK_SIZES).map(([b, of]): [number, number] => [each[b], of]).reduce((a, b) => (b[0] / b[1] > a[0] / a[1] ? b : a));
  const days = Object.entries(s.days).filter(([, n]) => n >= DAY_COUNTS).map(([d]) => d), on = new Set(days);
  const after = (d: string) => { const x = new Date(d + 'T12:00:00'); x.setDate(x.getDate() + 1); return dayKey(x); };
  // a run is longest on its last day, so only those are measured
  const run = days.filter((d) => !on.has(after(d))).reduce((m, d) => Math.max(m, streak(d, { days }).count), 0);
  return { sections, book, run, secs: Object.values(s.days).reduce((t, n) => t + n, 0), hl: s.hl, night: s.night };
}

/** "45m", "3h 20m"; under a minute is "0m". */
export function span(secs: number): string {
  const m = Math.floor(secs / 60), h = Math.floor(m / 60);
  return h ? `${h}h${m % 60 ? ` ${m % 60}m` : ''}` : `${m}m`;
}
