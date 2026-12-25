// The person's own calendar events: what one holds, how it repeats (by the clock or by the Moon), and where it is kept.
// Events live in the profile (`orrery.profile`, which syncs to the account), so an event written before this file
// existed, { id, date, time, text }, is still a valid event here: every newer field is optional.
import { loadProfile, saveProfile } from '../profile';

/** How an event repeats. The clock repeats step by `n` days, weeks, months or years; the lunar ones follow the sky:
 *  the four quarters of the Moon, the Chrism window (the Moon in the sign of the natal Sun), the Moon entering a
 *  chosen sign, and the lunar return (the Moon back at its place in the natal chart). */
export type RepeatKind = 'day' | 'week' | 'month' | 'year' | 'new' | 'first' | 'full' | 'last' | 'chrism' | 'moonsign' | 'lunarreturn';
export interface Repeat { f: RepeatKind; n?: number; sign?: number; until?: string; count?: number }
export const LUNAR_REPEATS: RepeatKind[] = ['new', 'first', 'full', 'last', 'chrism', 'moonsign', 'lunarreturn'];
export const isLunar = (r?: Repeat) => !!r && LUNAR_REPEATS.includes(r.f);

export type LinkKind = 'card' | 'planet' | 'guide' | 'book' | 'path' | 'day';
export interface EventLink { kind: LinkKind; id: string; label: string }

export interface MyEvent {
  id: string;
  /** the first (or only) day, local: "2026-12-20" */
  date: string;
  /** start time "HH:MM", or null for an all-day event */
  time: string | null;
  /** the title */
  text: string;
  /** end time "HH:MM" for a timed event (the next day if earlier than the start) */
  end?: string | null;
  /** last day of an all-day event that runs over several days */
  endDate?: string | null;
  notes?: string;
  /** category id (see CATS, or one of the person's own) */
  cat?: string;
  repeat?: Repeat;
  /** occurrences taken out of a repeating event, by day */
  skip?: string[];
  /** a reminder this many minutes before the start (before 09:00 for an all-day event); null or absent for none */
  remind?: number | null;
  /** for lunar repeats: put the event at the exact moment (of the New Moon, the Moon over the Sun...) */
  exact?: boolean;
  link?: EventLink;
  /** the template it was made from, if any */
  tpl?: string;
  created?: number;
}

export interface Category { id: string; name: string; color: string }
export const CATS: Category[] = [
  { id: 'personal', name: 'Personal', color: '#8ee6a4' },
  { id: 'ritual', name: 'Ritual', color: '#d6b26a' },
  { id: 'reading', name: 'Reading', color: '#b9a3e6' },
  { id: 'study', name: 'Study', color: '#6fb7e8' },
  { id: 'health', name: 'Health', color: '#e58a4e' },
];
export function allCats(): Category[] { return [...CATS, ...(loadProfile().cats ?? [])]; }
export const catOf = (id: string | undefined, cats = allCats()) => cats.find((c) => c.id === id) ?? CATS[0];
export function addCat(name: string, color: string): Category {
  const p = loadProfile(), c = { id: 'c-' + newId(), name: name.trim().slice(0, 30) || 'Mine', color: /^#[0-9a-f]{6}$/i.test(color) ? color : '#d6b26a' };
  p.cats = [...(p.cats ?? []), c]; saveProfile(p);
  return c;
}

// ---------- days ----------
const pad = (n: number) => String(n).padStart(2, '0');
export const keyOf = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const noon = (key: string) => new Date(key + 'T12:00:00');
export const startOfDay = (key: string) => new Date(key + 'T00:00:00');
export const shiftDay = (key: string, days: number) => { const d = noon(key); d.setDate(d.getDate() + days); return keyOf(d); };
export const isKey = (s: unknown): s is string => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(noon(s).getTime());
const isTime = (s: unknown): s is string => typeof s === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(s);
/** Whole days from a to b (both keys), counted at noon so clock changes do not matter. */
export const daysBetween = (a: string, b: string) => Math.round((noon(b).getTime() - noon(a).getTime()) / 864e5);
const at = (key: string, time: string) => new Date(`${key}T${time}:00`).getTime();

export const newId = () => Math.random().toString(36).slice(2, 10);

/** An event as stored, made safe: anything malformed is dropped or put right, so old and imported events read the same. */
export function normalize(raw: unknown): MyEvent | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  if (!isKey(r.date)) return null;
  const text = typeof r.text === 'string' ? r.text.trim().slice(0, 200) : '';
  if (!text) return null;
  const ev: MyEvent = { id: typeof r.id === 'string' && r.id ? r.id : newId(), date: r.date, time: isTime(r.time) ? r.time : null, text };
  if (ev.time && isTime(r.end)) ev.end = r.end;
  if (!ev.time && isKey(r.endDate) && r.endDate > ev.date) ev.endDate = r.endDate;
  if (typeof r.notes === 'string' && r.notes.trim()) ev.notes = r.notes.slice(0, 4000);
  if (typeof r.cat === 'string') ev.cat = r.cat;
  const rep = r.repeat as Repeat | undefined;
  if (rep && typeof rep === 'object' && (['day', 'week', 'month', 'year', ...LUNAR_REPEATS] as string[]).includes(rep.f)) {
    const out: Repeat = { f: rep.f };
    if (['day', 'week', 'month', 'year'].includes(rep.f)) out.n = Math.max(1, Math.min(99, Math.round(Number(rep.n) || 1)));
    if (rep.f === 'moonsign') out.sign = Math.max(0, Math.min(11, Math.round(Number(rep.sign) || 0)));
    if (isKey(rep.until)) out.until = rep.until;
    if (Number(rep.count) > 0) out.count = Math.min(999, Math.round(Number(rep.count)));
    ev.repeat = out;
  }
  if (Array.isArray(r.skip)) { const s = r.skip.filter(isKey); if (s.length) ev.skip = s; }
  if (typeof r.remind === 'number' && r.remind >= 0) ev.remind = Math.min(60 * 24 * 14, Math.round(r.remind));
  if (r.exact === true) ev.exact = true;
  const l = r.link as EventLink | undefined;
  if (l && typeof l === 'object' && typeof l.id === 'string' && typeof l.label === 'string' && ['card', 'planet', 'guide', 'book', 'path', 'day'].includes(l.kind)) ev.link = { kind: l.kind, id: l.id, label: l.label.slice(0, 120) };
  if (typeof r.tpl === 'string') ev.tpl = r.tpl;
  if (typeof r.created === 'number') ev.created = r.created;
  return ev;
}

// ---------- storage ----------
export function loadEvents(): MyEvent[] { return loadProfile().events.map(normalize).filter((e): e is MyEvent => !!e); }
export function saveEvents(events: MyEvent[]) { const p = loadProfile(); p.events = events; saveProfile(p); }
export const getEvent = (id: string) => loadEvents().find((e) => e.id === id) ?? null;
/** Adds or replaces an event; returns it as stored. */
export function putEvent(ev: MyEvent): MyEvent | null {
  const clean = normalize({ ...ev, created: ev.created ?? Date.now() });
  if (!clean) return null;
  const all = loadEvents(), i = all.findIndex((e) => e.id === clean.id);
  if (i >= 0) all[i] = clean; else all.push(clean);
  saveEvents(all);
  return clean;
}
/** Removes an event and returns it, so it can be put back. */
export function removeEvent(id: string): MyEvent | null {
  const all = loadEvents(), ev = all.find((e) => e.id === id) ?? null;
  if (ev) saveEvents(all.filter((e) => e.id !== id));
  return ev;
}
/** Takes one day out of a repeating event. */
export function skipDay(id: string, date: string) {
  const all = loadEvents(), ev = all.find((e) => e.id === id); if (!ev) return;
  ev.skip = [...new Set([...(ev.skip ?? []), date])].sort();
  saveEvents(all);
}

// ---------- repeats ----------

/** The Moon's moments a lunar repeat can follow, all as ms since the epoch and sorted (found by the worker). */
export interface LunarIndex {
  quarters: { t: number; q: number }[];          // 0 New, 1 First quarter, 2 Full, 3 Last quarter
  moonIn: { t: number; sign: number }[];          // the Moon entering a sign
  chrism: { start: number; end: number; exact: number | null }[];
  returns: number[];                               // lunar returns
}
export const EMPTY_LUNAR: LunarIndex = { quarters: [], moonIn: [], chrism: [], returns: [] };

export interface Occurrence {
  ev: MyEvent;
  /** the day it falls on (its first day) */
  date: string;
  /** last day, for one running over several days */
  last: string;
  start: number; stop: number;
  allDay: boolean;
  /** start and end times shown, "HH:MM" */
  time: string | null; end: string | null;
}

const fmtTime = (ms: number) => { const d = new Date(ms); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };

function occurrenceOn(ev: MyEvent, date: string): Occurrence {
  if (ev.time) {
    const start = at(date, ev.time);
    let stop = ev.end ? at(date, ev.end) : start + 3600000;
    if (stop <= start) stop = ev.end ? at(shiftDay(date, 1), ev.end) : start + 3600000;
    return { ev, date, last: keyOf(new Date(stop - 1)), start, stop, allDay: false, time: ev.time, end: ev.end ?? null };
  }
  const span = ev.endDate ? Math.max(0, daysBetween(ev.date, ev.endDate)) : 0, last = shiftDay(date, span);
  return { ev, date, last, start: startOfDay(date).getTime(), stop: startOfDay(shiftDay(last, 1)).getTime(), allDay: true, time: null, end: null };
}

/** A lunar occurrence at a moment: on its day, all-day unless the event has a time or asks for the exact moment. */
function lunarOn(ev: MyEvent, moment: number, stop?: number): Occurrence {
  const date = keyOf(new Date(moment));
  if (ev.exact) {
    const end = stop ?? moment + (ev.time && ev.end ? Math.max(15, (at(date, ev.end) - at(date, ev.time)) / 60000) : 60) * 60000;
    return { ev, date, last: keyOf(new Date(end - 1)), start: moment, stop: end, allDay: false, time: fmtTime(moment), end: fmtTime(end) };
  }
  if (stop !== undefined && !ev.time) {
    // a window (the Chrism): all the days it touches
    const last = keyOf(new Date(stop - 1));
    return { ev, date, last, start: startOfDay(date).getTime(), stop: startOfDay(shiftDay(last, 1)).getTime(), allDay: true, time: null, end: null };
  }
  return occurrenceOn({ ...ev, endDate: null }, date);
}

/** Every time an event happens between two days (inclusive), in order. Lunar repeats need the Moon's moments. */
export function occurrences(ev: MyEvent, from: string, to: string, lunar: LunarIndex = EMPTY_LUNAR): Occurrence[] {
  const out: Occurrence[] = [], skip = new Set(ev.skip ?? []), r = ev.repeat;
  const span = ev.time ? 1 : (ev.endDate ? Math.max(0, daysBetween(ev.date, ev.endDate)) : 0);
  // an occurrence counts if any of its days falls in the range
  const touches = (o: Occurrence) => o.last >= from && o.date <= to;
  const until = r?.until && r.until < to ? r.until : to;
  if (!r) { const o = occurrenceOn(ev, ev.date); if (touches(o)) out.push(o); return out; }
  if (!isLunar(r)) {
    const n = r.n ?? 1, limit = r.count ?? Infinity;
    if (r.f === 'day' || r.f === 'week') {
      const step = n * (r.f === 'week' ? 7 : 1);
      // jump straight to the repeats near the range, unless a count has to be kept from the first
      let k = limit === Infinity ? Math.max(0, Math.floor((daysBetween(ev.date, from) - span) / step)) : 0;
      for (let guard = 0; guard < 5000 && k < limit; guard++, k++) {
        const d = shiftDay(ev.date, k * step);
        if (d > until) break;
        if (skip.has(d)) continue;
        const o = occurrenceOn(ev, d); if (touches(o)) out.push(o);
      }
    } else {
      const [y0, m0, d0] = ev.date.split('-').map(Number);
      let kept = 0;
      for (let k = 0; k < 6000 && kept < limit; k++) {
        const months = r.f === 'month' ? k * n : k * n * 12, y = y0 + Math.floor((m0 - 1 + months) / 12), m = ((m0 - 1 + months) % 12) + 1;
        const d = `${y}-${pad(m)}-${pad(d0)}`;
        if (d > until) break;
        // the 31st and the 29th of February happen only in the months that have them
        if (!isKey(d) || keyOf(noon(d)) !== d) continue;
        kept++;
        if (skip.has(d)) continue;
        const o = occurrenceOn(ev, d); if (touches(o)) out.push(o);
      }
    }
    return out;
  }
  // lunar repeats: from the event's first day on
  const first = startOfDay(ev.date).getTime(), end = startOfDay(shiftDay(until, 1)).getTime();
  const moments: { t: number; stop?: number }[] =
    r.f === 'chrism' ? lunar.chrism.map((w) => ({ t: ev.exact && w.exact ? w.exact : w.start, stop: ev.exact ? undefined : w.end }))
      : r.f === 'lunarreturn' ? lunar.returns.map((t) => ({ t }))
        : r.f === 'moonsign' ? lunar.moonIn.filter((m) => m.sign === r.sign).map((m) => ({ t: m.t }))
          : lunar.quarters.filter((q) => q.q === ['new', 'first', 'full', 'last'].indexOf(r.f)).map((q) => ({ t: q.t }));
  let kept = 0;
  for (const m of moments) {
    if (m.t < first) continue;
    if (m.t >= end || kept >= (r.count ?? Infinity)) break;
    kept++;
    const o = lunarOn(ev, m.t, m.stop);
    if (skip.has(o.date) || !touches(o)) continue;
    out.push(o);
  }
  return out;
}

/** Whether every time of an event can be moved together: a repeat by the clock can, but one that follows the Moon keeps
 *  to the Moon, and a daily one is on every day already. */
export const movesWhole = (ev: MyEvent) => !!ev.repeat && !isLunar(ev.repeat) && !(ev.repeat.f === 'day' && (ev.repeat.n ?? 1) === 1);
/** Whether every time of an event can go to another hour together: any repeat can, except one kept to the Moon's exact moment. */
export const shiftsWhole = (ev: MyEvent) => !!ev.repeat && !ev.exact;
/** Moves one time of an event so that it begins on another day and, with `time`, at another hour (it lasts as long as it
 *  did); a repeating event moves only that time (which becomes an event of its own) or, with `whole`, every time.
 *  Returns the event as moved, and a way to put things back. */
export function moveOccurrence(o: Occurrence, to: string, whole = false, time?: string): { ev: MyEvent; undo: () => void } | null {
  const all = loadEvents(), i = all.findIndex((e) => e.id === o.ev.id); if (i < 0) return null;
  const was = all[i], by = daysBetween(o.date, to), r = was.repeat, shift = (k: string) => shiftDay(k, by);
  const mins = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3)), DAY = 1440;
  const later = o.time && o.end && time ? (mins(time) + mins(o.end) - mins(o.time) + DAY) % DAY : null;
  const hours = o.time && time ? { time, end: later === null ? null : `${pad(Math.floor(later / 60))}:${pad(later % 60)}` } : {};
  let moved: MyEvent, added: string | null = null;
  if (!r) moved = all[i] = { ...was, date: shift(was.date), endDate: was.endDate ? shift(was.endDate) : was.endDate, ...hours };
  else if (!whole || !(by ? movesWhole(was) : shiftsWhole(was))) {
    added = newId();
    moved = { ...was, id: added, date: to, time: o.time, end: o.end, endDate: o.allDay && o.last > o.date ? shift(o.last) : null, repeat: undefined, skip: undefined, exact: undefined, created: Date.now(), ...hours };
    all[i] = { ...was, skip: [...new Set([...(was.skip ?? []), o.date])].sort() };
    all.push(moved);
  } else {
    let date = shift(was.date), skip = was.skip?.map(shift);
    if (r.f === 'month' || r.f === 'year') {
      // these keep to a day of the month, so the first time is counted back from the new day in whole months
      const months = (k: string) => Number(k.slice(0, 4)) * 12 + Number(k.slice(5, 7)) - 1, day = to.slice(8), step = (r.n ?? 1) * (r.f === 'year' ? 12 : 1);
      const on = (m: number) => { const k = `${Math.floor(m / 12)}-${pad((m % 12) + 1)}-${day}`; return isKey(k) && keyOf(noon(k)) === k ? k : null; };
      const back = months(to) - months(o.date); let m = months(was.date) + back;
      while (!on(m) && m < months(to)) m += step; // the 31st, or the 29th of February: the first month that has it
      date = on(m) ?? to;
      skip = was.skip?.map((k) => on(months(k) + back)).filter((k): k is string => !!k);
    }
    moved = all[i] = { ...was, date, skip, repeat: r.until ? { ...r, until: shift(r.until) } : r,
      endDate: was.endDate ? shiftDay(date, daysBetween(was.date, was.endDate)) : was.endDate, ...hours };
  }
  saveEvents(all.map(normalize).filter((e): e is MyEvent => !!e));
  return { ev: moved, undo: () => { const now = loadEvents().filter((e) => e.id !== added), j = now.findIndex((e) => e.id === was.id); if (j >= 0) now[j] = was; else now.push(was); saveEvents(now); } };
}

/** All occurrences of all events in a range, sorted by start. */
export function allOccurrences(from: string, to: string, lunar: LunarIndex = EMPTY_LUNAR, events = loadEvents()): Occurrence[] {
  return events.flatMap((e) => occurrences(e, from, to, lunar)).sort((a, b) => a.start - b.start || a.ev.text.localeCompare(b.ev.text));
}

/** "Every 2 weeks", "Every Full Moon", "Each Chrism window" ... */
export function repeatLabel(r?: Repeat, signName?: (i: number) => string): string {
  if (!r) return '';
  const n = r.n ?? 1, unit = { day: 'day', week: 'week', month: 'month', year: 'year' } as Record<string, string>;
  const base = unit[r.f] ? (n === 1 ? `Every ${unit[r.f]}` : `Every ${n} ${unit[r.f]}s`)
    : r.f === 'new' ? 'Every New Moon' : r.f === 'first' ? 'Every First Quarter' : r.f === 'full' ? 'Every Full Moon' : r.f === 'last' ? 'Every Last Quarter'
      : r.f === 'chrism' ? 'Each Chrism window' : r.f === 'lunarreturn' ? 'Each lunar return' : `Each time the Moon enters ${signName ? signName(r.sign ?? 0) : 'its sign'}`;
  return base + (r.until ? `, until ${noon(r.until).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })}` : r.count ? `, ${r.count} times` : '');
}

/** When a reminder for an occurrence is due: before the start, or before 09:00 on the day of an all-day one. */
export function remindAt(o: Occurrence): number | null {
  if (o.ev.remind === undefined || o.ev.remind === null) return null;
  const base = o.allDay ? at(o.date, '09:00') : o.start;
  return base - o.ev.remind * 60000;
}
