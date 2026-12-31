// The room the shelf stands in: a quiet pool of the open book's colour, its emblem large and faint behind the books,
// a light that drifts and a little dust. It is drawn beneath the books, and rests while the reader covers it.
import { emblem } from './covers';

/** Each book's colour as light: its binding's, lifted so that it shows on black. The black Bible takes its gold. */
const TINT: Record<string, string> = { hall: '196,60,42', bullinger: '58,108,200', isis1: '108,142,190', isis2: '108,142,190', kjv1: '200,150,80', kjv2: '150,76,196' };
export const tintOf = (id: string) => TINT[id] ?? TINT.kjv1;

/** The page takes a book's colour: the shelf's room, the reading panel and the contents page all use it. */
export const setTint = (id: string) => document.documentElement.style.setProperty('--tint', tintOf(id));

/** the turning ring about the emblem: a circle of degrees */
function ring() {
  let d = '';
  for (let k = 0; k < 120; k++) { const a = (k * Math.PI) / 60, r = k % 10 ? (k % 5 ? 191 : 187) : 180; d += `M${(200 + 196 * Math.cos(a)).toFixed(1)} ${(200 + 196 * Math.sin(a)).toFixed(1)}L${(200 + r * Math.cos(a)).toFixed(1)} ${(200 + r * Math.sin(a)).toFixed(1)}`; }
  return `<svg class="rm-ring" viewBox="0 0 400 400" fill="none" stroke="currentColor"><circle cx="200" cy="200" r="196"/><circle cx="200" cy="200" r="174" stroke-width=".6"/><path d="${d}" stroke-width=".8"/></svg>`;
}

export class Room {
  private el = document.createElement('div');
  private id = '';
  constructor() {
    this.el.className = 'room'; this.el.setAttribute('aria-hidden', 'true');
    // the dust is strewn the same way each time
    const dust = Array.from({ length: 16 }, (_, k) => { const a = (k * 0.618034) % 1, b = (k * 0.381966 + 0.13) % 1; return `<i style="left:${(12 + a * 76).toFixed(1)}%;top:${(14 + b * 52).toFixed(1)}%;--d:${22 + (k % 7) * 4}s;--w:${-(k * 5.3).toFixed(1)}s;--s:${1 + (k % 3) * 0.7}px"></i>`; }).join('');
    this.el.innerHTML = `<div class="rm-light"></div>${ring()}<div class="rm-dust">${dust}</div>`;
    document.querySelector('.floor')!.before(this.el);
  }
  /** Turn the room to a book: its colour and emblem come up as the last one's go. */
  show(id: string) {
    if (id === this.id) return;
    this.id = id;
    const next = document.createElement('div');
    next.className = 'rm-book'; next.style.setProperty('--tint', tintOf(id));
    next.innerHTML = `<svg viewBox="0 0 400 400">${emblem(id, 200, 200, 128)}</svg>`;
    this.el.querySelectorAll('.rm-book').forEach((o) => { o.classList.add('going'); setTimeout(() => o.remove(), 1300); });
    this.el.prepend(next);
  }
  /** Still while something covers the shelf. */
  rest(on: boolean) { this.el.classList.toggle('still', on); }
}
