// The day's colour: the element of the sign the Moon is in. Two tokens go on :root:
//   --hue / --hue-rgb  the colour itself, always; used for small marks (dots, the logo).
//   --day / --day-rgb  the accent the interface uses. In the Lumerian style (black and white, nothing
//                      else) it is white, so the colour is left to those small marks; in the other
//                      styles it is the colour of the day.
// The Library and the orrery both call initDayAccent, and a change of style is followed at once.
import { geo } from './ephemeris';
import { signOf } from './correspondences';

export const ACCENT: Record<string, string> = { Fire: '255,122,89', Earth: '150,214,128', Air: '255,214,107', Water: '105,180,255' };
const MONO = '255,255,255';

const mono = () => (document.documentElement.dataset.theme ?? 'lumerian') === 'lumerian';

/** The day for a moment: its element, its colour ("r,g,b"), and the accent the interface uses. */
export function dayAccent(now = new Date()): { rgb: string; hue: string; element: string } {
  const element = signOf(geo('moon', now).lon).element, hue = ACCENT[element];
  return { rgb: mono() ? MONO : hue, hue, element };
}

/** Puts the tokens on :root; returns them. */
export function applyDayAccent(now = new Date()) {
  const a = dayAccent(now), s = document.documentElement.style;
  s.setProperty('--day', `rgb(${a.rgb})`); s.setProperty('--day-rgb', a.rgb);
  s.setProperty('--hue', `rgb(${a.hue})`); s.setProperty('--hue-rgb', a.hue);
  return a;
}

const listeners: (() => void)[] = [];
/** Calls back when the style changes, after the tokens have been updated (for canvases). */
export function onAccentChange(f: () => void) { listeners.push(f); }

/** Applies it now and keeps it current: the Moon changes sign every two and a half days, and the style can change at any time. */
export function initDayAccent() {
  applyDayAccent();
  window.setInterval(() => applyDayAccent(), 10 * 60000);
  new MutationObserver(() => { applyDayAccent(); listeners.forEach((f) => f()); })
    .observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
}
