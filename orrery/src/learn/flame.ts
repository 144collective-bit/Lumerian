// The fire under the cards in "Feed the fire": a tongue of sparks on a canvas, as tall as the fuel it is given.
/** Something that rises with right answers, drawn behind a speed round: this fire, or the great cup in tide.ts. */
export interface Feed { /** How much there is, 0 to 1. */ set(k: number): void; /** A right answer. */ leap(): void; /** A wrong one. */ slip(): void; stop(): void }

interface Bit { x: number; y: number; vx: number; vy: number; age: number; life: number; size: number; ember: boolean }
/** A soft round spot of one colour, drawn once and stamped many times. */
function spot(rgb: string): HTMLCanvasElement {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d')!, r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, `rgba(${rgb},.9)`); r.addColorStop(0.4, `rgba(${rgb},.35)`); r.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return c;
}

export function flame(host: HTMLElement, still: boolean): Feed {
  const cv = document.createElement('canvas'); cv.className = 'pyre'; cv.setAttribute('aria-hidden', 'true'); host.prepend(cv);
  const g = cv.getContext('2d'), tones = ['255,214,140', '255,150,56', '226,72,28'].map(spot), bits: Bit[] = [];
  let k = 0.6, shown = 0.6, jump = 0, last = 0, raf = 0, W = 0, H = 0, owed = 0;
  const size = () => { const d = Math.min(1.5, devicePixelRatio || 1); W = cv.clientWidth; H = cv.clientHeight; cv.width = Math.round(W * d); cv.height = Math.round(H * d); g?.setTransform(d, 0, 0, d, 0, 0); if (still) calm(); };
  /** One quiet picture of the fire, for those who asked for less movement. */
  function calm() {
    if (!g) return; g.clearRect(0, 0, W, H); g.globalCompositeOperation = 'lighter'; const h = H * (0.12 + 0.8 * k), w = Math.min(W, 420) * (0.3 + 0.5 * k);
    for (const [i, s] of [1, 0.72, 0.42].entries()) g.drawImage(tones[2 - i], W / 2 - (w * s) / 2, H - h * s * 0.75, w * s, h * s);
  }
  function frame(t: number) {
    raf = requestAnimationFrame(frame); if (!g) return; const dt = Math.min(0.05, (t - (last || t)) / 1000); last = t;
    shown += (k - shown) * Math.min(1, dt * 4); jump = Math.max(0, jump - dt * 1.6);
    const heat = Math.min(1.15, shown + jump * 0.3), tall = H * (0.14 + 0.72 * heat), wide = Math.min(W * 0.3, 150) * (0.3 + 0.7 * heat);
    owed += dt * (90 + 150 * heat);
    while (owed > 1 && bits.length < 260) { owed--; const u = Math.random() + Math.random() - 1, ember = Math.random() < 0.04; bits.push({ x: W / 2 + u * wide, y: H + 14, vx: -u * wide * 0.95, vy: -tall * (0.75 + Math.random() * 0.45) * (1 - 0.62 * Math.abs(u)) * (ember ? 1.4 : 1), age: 0, life: ember ? 1.5 : 0.75 + Math.random() * 0.4, size: ember ? 7 : (62 + Math.random() * 44) * (0.45 + 0.75 * heat), ember }); }
    owed = Math.min(owed, 8); g.clearRect(0, 0, W, H); g.globalCompositeOperation = 'lighter';
    for (let i = bits.length - 1; i >= 0; i--) {
      const b = bits[i]; b.age += dt; const a = b.age / b.life; if (a >= 1) { bits[i] = bits[bits.length - 1]; bits.pop(); continue; }
      b.x += (b.vx + Math.sin(t / 170 + b.y / 34) * 24) * dt; b.y += b.vy * dt; const s = b.size * (b.ember ? 1 : 1 - 0.7 * a);
      g.globalAlpha = (b.ember ? 0.95 : 0.42) * Math.min(1, a * 8) * (1 - a); g.drawImage(tones[b.ember ? 0 : a < 0.28 ? 0 : a < 0.6 ? 1 : 2], b.x - s / 2, b.y - s / 2, s, s);
    }
    g.globalAlpha = 1;
  }
  size(); addEventListener('resize', size); if (!still) raf = requestAnimationFrame(frame);
  return { set(v) { k = Math.max(0, Math.min(1, v)); if (still) calm(); }, leap() { jump = 1; }, slip() { /* it sinks by itself */ }, stop() { cancelAnimationFrame(raf); removeEventListener('resize', size); cv.remove(); } };
}
