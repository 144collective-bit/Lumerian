// The drawing at the head of each unit of the Path, traced from the 1909 Rider-Waite cards by scripts/door-art. A unit
// starts as plain gold line and takes colour from the ground up as its lessons are done. The four suits share their
// drawings, and their one quiet movement, with the Tarot page's doors; the other eight have their own here.
import './unitArt.css';
import { DoorLife, glow, infinity, type Draw } from '../deck/doorLife';

export const UNIT_ART: Record<string, string> = { u1: 'star', u2: 'fool', u3: 'strength', u4: 'moon', u5: 'wheel', u6: 'wands', u7: 'cups', u8: 'swords', u9: 'pentacles', u10: 'queen', u11: 'hanged', u12: 'world' };
const LOOSE = ['wands', 'swords'];
/** Every picture used here, as named in public/doors without its ending. */
export const UNIT_FILES = Object.values(UNIT_ART).flatMap((a) => [`${a}-l`, `${a}-s`, ...(LOOSE.includes(a) ? [`${a}-loose-s`] : [])]);
const img = (f: string, c: string, lazy: boolean) => `<img class="ly ${c}" src="doors/${f}.webp" alt="" width="240" height="320" decoding="async" draggable="false"${lazy ? ' loading="lazy"' : ''}>`;
/** A unit's drawing, with colour risen to `share` of its height. `from` is where it stood when last seen, to rise from. */
export function unitArt(unit: string, share: number, lazy = true, from = share): string {
  const a = UNIT_ART[unit];
  return `<span class="ua${share >= 1 ? ' whole' : ''}" data-art="${a}" data-share="${share}" style="--ua:${from}" aria-hidden="true">${img(`${a}-l`, 'line', lazy)}<span class="ua-in">${img(`${a}-s`, '', lazy)}${LOOSE.includes(a) ? img(`${a}-loose-s`, 'loose', lazy) : ''}<canvas class="fx"></canvas></span></span>`;
}

/** The ground a unit's medallion stands on: each suit has its own colour, and the rest share the indigo. */
const INDIGO: [string, string] = ['86,80,236', '164,168,255'];
const SUIT_HUE: Record<string, [string, string]> = { u6: ['240,66,34', '255,138,100'], u7: ['14,122,246', '104,200,255'], u8: ['178,128,255', '226,204,255'], u9: ['24,176,92', '112,240,152'] };
/** A unit's own colour, and the brighter one its line and rims are drawn in, as "r,g,b". */
export const unitHue = (unit: string): [string, string] => SUIT_HUE[unit] ?? INDIGO;
/** The same drawing small and still, for a folded unit: gold line, or in colour once the unit is finished. */
export function unitMedal(unit: string, whole: boolean): string {
  const a = UNIT_ART[unit]; return `<span class="um" aria-hidden="true">${img(`${a}-${whole ? 's' : 'l'}`, '', true)}${whole && LOOSE.includes(a) ? img(`${a}-loose-s`, '', true) : ''}</span>`;
}

const TAU = Math.PI * 2, frac = (x: number) => x - Math.floor(x);
/** A small star of light that opens and closes. */
function twinkle(g: CanvasRenderingContext2D, x: number, y: number, r: number, a: number) { if (a <= 0) return; glow(g, x, y, r, '255,250,226', a * 0.8); g.save(); g.globalAlpha = a; g.strokeStyle = '#fffbe8'; g.lineWidth = 0.9; g.beginPath(); g.moveTo(x - r, y); g.lineTo(x + r, y); g.moveTo(x, y - r); g.lineTo(x, y + r); g.stroke(); g.restore(); }
const pulse = (t: number, every: number, last: number, at = 0) => { const k = (frac(t / every + at) * every) / last; return k < 1 ? Math.sin(Math.PI * k) : 0; };
const FIGURES: Record<string, Draw> = {
  star: (g, t) => { for (let i = 0; i < 7; i++) { const a = (TAU * i) / 7 - Math.PI / 2; twinkle(g, 120 + 97.7 * Math.cos(a), 164 + (i ? 123.7 : 128.7) * Math.sin(a), 15, pulse(t, 7, 1.6, 1 - i / 7) * 0.9); } glow(g, 120, 164, 62, '255,226,140', 0.16 + 0.1 * Math.sin(t * 0.9)); },
  fool: (g, t) => twinkle(g, 226, 78, 17, pulse(t, 5, 1.8)),
  strength: (g, t) => infinity(g, t, 29.500, 21, 21.500, -0.5),
  moon: (g, t) => { glow(g, 120, 140, 96, '255,232,160', 0.12 + 0.06 * Math.sin(t * 0.7)); for (let i = 0; i < 6; i++) { const k = frac(t * 0.07 + i * 0.37), x = [34, 64, 92, 128, 158, 196][i], y = 232 + 66 * k; g.save(); g.globalAlpha = Math.min(1, Math.sin(Math.PI * k) * 2); g.translate(x, y); g.rotate(0.5); g.fillStyle = '#f2c766'; g.strokeStyle = '#261828'; g.lineWidth = 0.9; g.beginPath(); g.ellipse(0, 0, 2.4, 4.2, 0, 0, TAU); g.fill(); g.stroke(); g.restore(); } },
  wheel: (g, t) => { for (let i = 0; i < 18; i++) { const a = t * 0.55 - i * 0.05; glow(g, 120 + 84 * Math.cos(a), 216.600 + 84 * Math.sin(a), 11 - i * 0.35, '255,250,222', 0.42 * (1 - i / 18)); } },
  queen: (g, t) => { glow(g, 48, 110, 34, '255,222,140', 0.2 + 0.1 * Math.sin(t * 0.9)); twinkle(g, 48, 74, 14, pulse(t, 6, 1.8)); },
  hanged: (g, t) => glow(g, 114, 278, 38, '255,226,130', 0.22 + 0.16 * Math.sin(t * 0.8)),
  world: (g, t) => { glow(g, 120, 160, 54, '255,226,140', 0.18 + 0.1 * Math.sin(t * 0.9)); for (let i = 0; i < 16; i++) { const a = t * 0.4 - i * 0.045, c = Math.cos(a), s = Math.sin(a), q = (v: number) => Math.sign(v) * Math.abs(v) ** 0.8; glow(g, 120 + 86 * q(c), 160 + 137 * q(s), 13 - i * 0.4, '255,246,200', 0.34 * (1 - i / 16)); } },
};

/** Moves the drawings in sight that have some colour, about thirty times a second, until stopped. */
export function wakeArt(host: ParentNode, still: boolean, quiet: () => boolean): () => void {
  const all = [...host.querySelectorAll<HTMLElement>('.ua')], seen = new Set<DoorLife>(), life = new Map<Element, DoorLife>();
  // the colour rises to where it now stands once the drawing is seen
  const io = new IntersectionObserver((es) => { for (const e of es) { const el = e.target as HTMLElement, l = life.get(el); if (e.isIntersecting) { el.style.setProperty('--ua', el.dataset.share!); if (l) seen.add(l); } else if (l) seen.delete(l); } }, { threshold: 0.25 });
  for (const el of all) { if (Number(el.dataset.share) > 0) { const l = new DoorLife(el.dataset.art!, el.parentElement!, true, FIGURES); life.set(el, l); if (still) l.draw(2); } io.observe(el); }
  if (still) return () => io.disconnect();
  let raf = 0, last = 0; const step = (ms: number) => { raf = requestAnimationFrame(step); if (ms - last < 30 || quiet()) return; last = ms; for (const l of seen) l.draw(ms / 1000); };
  raf = requestAnimationFrame(step); return () => { cancelAnimationFrame(raf); io.disconnect(); };
}
