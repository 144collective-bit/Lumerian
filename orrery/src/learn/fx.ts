// Sparks, drops, gold and blades: short-lived pieces of light over a round. Nothing here is needed to play, and nothing moves for those who prefer it still.
const calm = matchMedia('(prefers-reduced-motion: reduce)');
export interface At { x: number; y: number }
export const mid = (el: Element): At => { const q = el.getBoundingClientRect(); return { x: q.left + q.width / 2, y: q.top + q.height / 2 }; };
function piece(host: HTMLElement, cls: string, html = ''): HTMLElement {
  let layer = host.querySelector<HTMLElement>(':scope > .fx'); if (!layer) { layer = document.createElement('div'); layer.className = 'fx'; layer.setAttribute('aria-hidden', 'true'); host.append(layer); }
  const i = document.createElement('i'); i.className = cls; i.innerHTML = html; layer.append(i); return i;
}
const run = (el: HTMLElement, frames: Keyframe[], o: KeyframeAnimationOptions) => { const a = el.animate(frames, { fill: 'both', ...o }); const end = () => el.remove(); a.finished.then(end, end); return a; };
/** Pieces thrown out from a point: sparks rise, drops and gold fall back. */
export function spray(host: HTMLElement, at: At, kind: 'spark' | 'drop' | 'gold' | 'shard', n = 18, wide = 90) {
  if (calm.matches) return;
  for (let k = 0; k < n; k++) {
    const a = kind === 'spark' ? -Math.PI / 2 + (Math.random() - 0.5) * 2 : Math.random() * Math.PI * 2, d = wide * (0.35 + Math.random() * 0.75), x = Math.cos(a) * d, y = Math.sin(a) * d * (kind === 'drop' ? 0.7 : 1), fall = kind === 'spark' ? -wide * 0.7 * Math.random() : wide * (0.5 + Math.random() * 0.7), s = 0.5 + Math.random();
    run(piece(host, `fx-${kind}`), [{ transform: `translate(${at.x}px, ${at.y}px) scale(${s})`, opacity: 1 }, { transform: `translate(${at.x + x}px, ${at.y + y}px) scale(${s}) rotate(${k * 40}deg)`, opacity: 1, offset: 0.45, easing: 'ease-in' }, { transform: `translate(${at.x + x * 1.25}px, ${at.y + y + fall}px) scale(${s * 0.2}) rotate(${k * 90}deg)`, opacity: 0 }], { duration: 620 + Math.random() * 520, easing: 'cubic-bezier(.1, .7, .4, 1)' });
  }
}
/** Something carried from one place to another in an arc. */
export function fly(host: HTMLElement, a: At, b: At, cls: string, html = '', ms = 340) {
  if (calm.matches) return;
  const up = Math.min(a.y, b.y) - 26, p = (q: At, s: number) => `translate(${q.x}px, ${q.y}px) translate(-50%, -50%) scale(${s})`;
  run(piece(host, cls, html), [{ transform: p(a, 1), opacity: 1 }, { transform: p({ x: (a.x + b.x) / 2, y: Math.abs(a.y - b.y) < 60 ? up : (a.y + b.y) / 2 - 14 }, 0.9), opacity: 1 }, { transform: p(b, 0.3), opacity: 0.7 }], { duration: ms, easing: 'cubic-bezier(.5, 0, .7, 1)' });
}
/** One stretch of light, from point to point: a blade's edge, or the trail behind it. */
export function edge(host: HTMLElement, a: At, b: At, cls: string, ms: number) {
  if (calm.matches) return;
  const len = Math.hypot(b.x - a.x, b.y - a.y); if (len < 1) return;
  const el = piece(host, cls), put = `translate(${a.x}px, ${a.y}px) rotate(${Math.atan2(b.y - a.y, b.x - a.x)}rad)`; el.style.width = `${len}px`;
  run(el, cls === 'fx-blade' ? [{ transform: `${put} scaleX(0)`, opacity: 1 }, { transform: `${put} scaleX(1)`, opacity: 1, offset: 0.35 }, { transform: `${put} scaleX(1) scaleY(.1)`, opacity: 0 }] : [{ transform: put, opacity: 0.9 }, { transform: `${put} scaleY(.1)`, opacity: 0 }], { duration: ms, easing: 'ease-out' });
}
