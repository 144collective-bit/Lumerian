// Reminders for the person's own events, and (when asked for) for the start of each Chrism window. Like the sky's
// alerts they arrive while the app is open or running in the background; a calendar file exported from the Calendar
// carries the same reminders to the phone's own calendar, which always delivers them.
import { notify } from '../alerts';
import { call } from '../rpc';
import { allOccurrences, remindAt, keyOf, shiftDay, EMPTY_LUNAR, type LunarIndex, type Occurrence } from './model';
import { loadCalPrefs, myNatal } from './data';
import type { LunarData } from './astro';

const FIRED = 'orrery.cal.fired';
const read = (): string[] => { try { return JSON.parse(localStorage.getItem(FIRED) ?? '[]') ?? []; } catch { return []; } };
const write = (v: string[]) => { try { localStorage.setItem(FIRED, JSON.stringify(v.slice(-300))); } catch { /* storage unavailable */ } };

export interface Due { id: string; at: number; until: number; title: string; body: string; url: string }

/** The reminders owed from the given occurrences and Chrism windows: due from their time, and still sent within the
 *  next two hours if the app was closed when they fell due (never once the event itself is over). */
export function dueReminders(occ: Occurrence[], chrism: LunarData['chrism'], chrismOn: boolean): Due[] {
  const out: Due[] = [];
  for (const o of occ) {
    const at = remindAt(o); if (at === null) continue;
    const when = o.allDay ? 'today' : new Date(o.start).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
    out.push({ id: `ev:${o.ev.id}:${o.date}:${o.ev.remind}`, at, until: Math.min(o.stop, at + 2 * 36e5), title: o.ev.text, body: o.allDay ? (o.ev.remind ? `On ${new Date(o.start).toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'short' })}` : 'Today') : `At ${when}${o.ev.remind ? '' : ', now'}`, url: `#p=calendar&cv=month&d=${o.date}` });
  }
  if (chrismOn) for (const w of chrism) out.push({ id: `chrism:${Math.round(w.start / 6e4)}`, at: w.start, until: w.start + 12 * 36e5, title: 'Your Chrism window begins', body: `The Moon has entered your Sun sign${w.exact ? `; it passes over your Sun ${new Date(w.exact).toLocaleString(undefined, { weekday: 'short', hour: '2-digit', minute: '2-digit' })}` : ''}.`, url: `#p=calendar&cv=lunar&d=${keyOf(new Date(w.start))}` });
  return out;
}

let lunar: { at: number; idx: LunarIndex; chrism: LunarData['chrism'] } | null = null;
async function tick(open: (hash: string) => void) {
  const now = Date.now(), today = keyOf(new Date(now)), me = myNatal(), prefs = loadCalPrefs();
  try {
    // the Moon's moments for lunar repeats and the Chrism, looked up every half hour
    if (!lunar || now - lunar.at > 30 * 60000) {
      const from = new Date(now - 864e5); from.setHours(0, 0, 0, 0);
      const l = await call('lunar', from.getTime(), 10, me ? { sun: me.sun, moon: me.moon } : null, false);
      lunar = { at: now, idx: { quarters: l.quarters, moonIn: l.moonIn, chrism: l.chrism, returns: l.returns }, chrism: l.chrism };
    }
  } catch { lunar = { at: now, idx: EMPTY_LUNAR, chrism: [] }; }
  const occ = allOccurrences(shiftDay(today, -1), shiftDay(today, 8), lunar.idx);
  const fired = read();
  for (const d of dueReminders(occ, lunar.chrism, prefs.chrismRemind && !!me)) {
    if (fired.includes(d.id) || now < d.at || now > d.until) continue;
    fired.push(d.id);
    notify(d.title, d.body, d.id, true, d.url, open);
  }
  write(fired);
}

/** Starts checking for reminders: soon after opening, then every half minute. */
export function startEventReminders(open: (hash: string) => void) {
  window.setTimeout(() => void tick(open), 7000);
  window.setInterval(() => void tick(open), 30000);
}
/** The Moon's moments are looked up afresh (after the chart changes). */
export function resetReminders() { lunar = null; }
