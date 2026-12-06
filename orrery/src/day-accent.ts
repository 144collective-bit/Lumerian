// The day's accent colour: the element of the sign the Moon is in. Home, the menu, the dock, the guides
// and the sheets all use it (as --day and --day-rgb on :root), so the whole app shifts with the Moon.
import { geo } from './ephemeris';
import { signOf } from './correspondences';

export const ACCENT: Record<string, string> = { Fire: '255,122,89', Earth: '150,214,128', Air: '255,214,107', Water: '105,180,255' };

/** The accent for a moment, as "r,g,b", and the element it comes from. */
export function dayAccent(now = new Date()): { rgb: string; element: string } {
  const element = signOf(geo('moon', now).lon).element;
  return { rgb: ACCENT[element], element };
}

/** Puts the accent on :root; returns it. */
export function applyDayAccent(now = new Date()) {
  const a = dayAccent(now), s = document.documentElement.style;
  s.setProperty('--day', `rgb(${a.rgb})`); s.setProperty('--day-rgb', a.rgb);
  return a;
}

/** Applies it now and keeps it current (the Moon changes sign every two and a half days). */
export function initDayAccent() {
  applyDayAccent();
  window.setInterval(() => applyDayAccent(), 10 * 60000);
}
