// A gentle daily nudge to practise: at a chosen time, if nothing has been practised yet today, one
// notification (or an in-app note when notifications are off). Arrives while the app is open or in the background.
import { loadProgress, dayKey } from './progress';
import { notify } from './alerts';

export interface Remind { on: boolean; at: string; last: string }
const KEY = 'orrery.remind';
export function loadRemind(): Remind {
  try { return { on: false, at: '19:00', last: '', ...JSON.parse(localStorage.getItem(KEY) ?? '{}') }; } catch { return { on: false, at: '19:00', last: '' }; }
}
export function saveRemind(r: Remind) { try { localStorage.setItem(KEY, JSON.stringify(r)); } catch { /* storage unavailable */ } }

/** Whether a reminder is owed now: switched on, past the time, not practised today, not already sent today. */
export function owed(now: Date, r = loadRemind(), practisedToday = loadProgress().days.includes(dayKey(now))): boolean {
  if (!r.on || practisedToday || r.last === dayKey(now)) return false;
  const [h, m] = r.at.split(':').map(Number);
  return now.getHours() * 60 + now.getMinutes() >= h * 60 + m;
}
export function tickRemind(now = new Date()) {
  const r = loadRemind();
  if (!owed(now, r)) return;
  r.last = dayKey(now); saveRemind(r);
  notify('Time to practise', 'A few flashcards or today’s prompt keeps your streak going.', 'practice');
}
export function startReminders() {
  window.setInterval(() => tickRemind(), 60000);
  window.setTimeout(() => tickRemind(), 10000);
}
