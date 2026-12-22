// The vine in "Grow the garden": it winds up from the soil with each right answer, and ten gold coins ripen along it.
import type { Feed } from './flame';

interface Fall { x: number; y: number; vx: number; vy: number; turn: number; spin: number; age: number; gold: boolean }
const COINS = 10, STEPS = 150, within = (v: number) => Math.max(0, Math.min(1, v));

export function garden(host: HTMLElement, still: boolean): Feed {
  const cv = document.createElement('canvas'); cv.className = 'pyre'; cv.setAttribute('aria-hidden', 'true'); host.prepend(cv);
  const g = cv.getContext('2d'), falls: Fall[] = [];
  let k = 0, shown = 0, glad = 0, shake = 0, last = 0, raf = 0, W = 0, H = 0, R = 15, coin: HTMLCanvasElement | null = null, vine: [number, number][] = [];
  /** The vine's road: three sweeps across, from the soil to the top of the trellis. */
  function plant() {
    const tall = Math.min(230, innerHeight * 0.255), half = Math.min(W * 0.41, 230), low = H - 18, rise = tall - 62, raw: [number, number][] = [];
    R = Math.max(11, Math.min(17, tall * 0.075));
    for (let i = 0; i <= 600; i++) { const u = i / 600; raw.push([W / 2 - half * Math.sin(u * Math.PI * 3) * Math.min(1, 0.55 + u), low - rise * (u - (0.85 * Math.sin(u * Math.PI * 6)) / (Math.PI * 6))]); }
    // walked at an even pace, so the coins hang evenly apart
    const far = [0]; for (let i = 1; i < raw.length; i++) far.push(far[i - 1] + Math.hypot(raw[i][0] - raw[i - 1][0], raw[i][1] - raw[i - 1][1]));
    vine = []; for (let i = 0, j = 0; i <= STEPS; i++) { while (j < raw.length - 1 && far[j] < (far[raw.length - 1] * i) / STEPS) j++; vine.push(raw[j]); }
    const d = 3, c = document.createElement('canvas'); c.width = c.height = Math.ceil(R * 2 * d + 6); const q = c.getContext('2d')!; q.translate(c.width / 2, c.height / 2); q.scale(d, d);
    const gold = q.createRadialGradient(-R * 0.35, -R * 0.4, 1, 0, 0, R); gold.addColorStop(0, '#fff3c6'); gold.addColorStop(0.5, '#f0bf58'); gold.addColorStop(1, '#a86f22');
    q.fillStyle = gold; q.beginPath(); q.arc(0, 0, R, 0, 7); q.fill(); q.strokeStyle = '#6d4310'; q.lineJoin = 'round'; q.lineWidth = 1; q.beginPath(); q.arc(0, 0, R * 0.82, 0, 7); q.stroke();
    q.lineWidth = 1.3; q.beginPath(); for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i * 4 * Math.PI) / 5; q[i ? 'lineTo' : 'moveTo'](Math.cos(a) * R * 0.78, Math.sin(a) * R * 0.78); } q.closePath(); q.stroke(); coin = c;
  }
  /** Where the vine is at u, 0 to 1, with a little wind in it. */
  const at = (u: number, t: number): [number, number] => { const [x, y] = vine[Math.round(within(u) * STEPS)]; return still ? [x, y] : [x + Math.sin(t / 900 + y / 50) * (1.5 + shake * 5) * u, y + Math.cos(t / 1100 + x / 60) * 1.5]; };
  /** Where coin i hangs: just behind the tip that brought it. */
  const hang = (i: number) => 0.05 + (0.95 * (i + 0.7)) / COINS;
  function leaf(x: number, y: number, a: number, s: number, tone: string) { g!.save(); g!.translate(x, y); g!.rotate(a); g!.scale(s, s); g!.fillStyle = tone; g!.beginPath(); g!.moveTo(0, 0); g!.bezierCurveTo(4, -8, 13, -8, 19, 0); g!.bezierCurveTo(13, 7, 4, 7, 0, 0); g!.fill(); g!.strokeStyle = 'rgba(8,30,14,.45)'; g!.lineWidth = 1; g!.beginPath(); g!.moveTo(1, 0); g!.lineTo(16, 0); g!.stroke(); g!.restore(); }
  function draw(t: number) {
    if (!g || !vine.length) return; g.clearRect(0, 0, W, H); const tip = 0.05 + 0.95 * shown, full = k >= 1, half = Math.min(W * 0.45, 256), top = vine[STEPS][1] - 16;
    // the trellis, then the soil
    g.strokeStyle = 'rgba(196,160,104,.17)'; g.lineWidth = 3; g.beginPath(); for (let i = 0; i <= 6; i++) { const x = W / 2 - half + (half * 2 * i) / 6; g.moveTo(x, H - 14); g.lineTo(x, top); } for (let i = 0; i < 4; i++) { const y = top + 8 + ((H - 34 - top) * i) / 3; g.moveTo(W / 2 - half - 8, y); g.lineTo(W / 2 + half + 8, y); } g.stroke();
    const soil = g.createLinearGradient(0, H - 26, 0, H); soil.addColorStop(0, '#4a3018'); soil.addColorStop(1, '#1d1209'); g.fillStyle = soil; g.beginPath(); g.moveTo(0, H); g.lineTo(0, H - 12); g.quadraticCurveTo(W / 2, H - 38, W, H - 12); g.lineTo(W, H); g.fill();
    // the stem, thick at the root and thin at the tip
    const n = Math.max(2, Math.round(tip * STEPS)); g.lineCap = g.lineJoin = 'round';
    for (const [tone, wide] of [['#17401f', 7], ['#4f9a4a', 3.6]] as const) { g.strokeStyle = tone; for (let i = 0; i < n; i += 10) { g.lineWidth = wide * (1 - 0.55 * (i / STEPS)); g.beginPath(); for (let j = i; j <= Math.min(n, i + 10); j++) { const p = at(j / STEPS, t); g[j === i ? 'moveTo' : 'lineTo'](p[0], p[1]); } g.stroke(); } }
    for (let i = 0; i < 34; i++) {
      const u = 0.03 + (i / 34) * 0.95, s = within((tip - u) * 14); if (!s) continue; const p = at(u, t), q = at(u + 0.012, t), side = i % 2 ? 1 : -1;
      leaf(p[0], p[1], Math.atan2(q[1] - p[1], q[0] - p[0]) + side * (0.95 + (still ? 0 : Math.sin(t / 700 + i) * 0.12)), s * (0.75 + ((i * 7) % 5) * 0.09), ['#3f8a45', '#5fae52', '#2f7440'][i % 3]);
    }
    for (let i = 0; i < COINS; i++) {
      const ripe = within((shown * COINS - i - 0.72) / 0.28), bud = within((shown * COINS - i - 0.6) / 0.15); if (!bud) continue; const p = at(hang(i), t), y = p[1] + 3, s = 0.4 * bud + 0.6 * ripe;
      if (ripe < 1) { g.fillStyle = '#8fc065'; g.beginPath(); g.arc(p[0], y, R * s, 0, 7); g.fill(); g.strokeStyle = '#2f7440'; g.lineWidth = 1.5; g.stroke(); }
      if (!ripe || !coin) continue; const shine = full ? 0.75 + 0.25 * Math.sin(t / 220 + i) : 0.4; g.save(); g.globalAlpha = ripe; g.shadowColor = `rgba(255,206,104,${shine})`; g.shadowBlur = full ? 26 : 12; const w = R * 2 * s * 1.05; g.drawImage(coin, p[0] - w / 2, y - w / 2, w, w); g.restore();
    }
    for (const f of falls) { g.globalAlpha = within((f.gold ? 1.1 : 1.8) - f.age); if (f.gold) { g.fillStyle = '#ffe29a'; g.beginPath(); g.arc(f.x, f.y, 1.8, 0, 7); g.fill(); } else leaf(f.x, f.y, f.turn, 0.85, '#b0793a'); } g.globalAlpha = 1;
  }
  const spark = (u: number, n: number) => { const [x, y] = at(u, 0); for (let i = 0; i < n; i++) { const a = Math.random() * 7, v = 30 + Math.random() * 80; falls.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 30, turn: 0, spin: 0, age: 0, gold: true }); } };
  function frame(t: number) {
    raf = requestAnimationFrame(frame); const dt = Math.min(0.05, (t - (last || t)) / 1000); last = t;
    shown += (k - shown) * Math.min(1, dt * 4); if (Math.abs(k - shown) < 0.002) shown = k; shake = Math.max(0, shake - dt * 1.5);
    if (k >= 1 && (glad -= dt) < 0 && falls.length < 90) { glad = 0.09; spark(hang(Math.floor(Math.random() * COINS)), 4); }   // the whole harvest, glittering
    for (let i = falls.length - 1; i >= 0; i--) { const f = falls[i]; f.age += dt; f.vy += (f.gold ? 90 : 60) * dt; f.x += (f.vx + (f.gold ? 0 : Math.sin(f.age * 6) * 40)) * dt; f.y += f.vy * dt; f.turn += f.spin * dt; if (f.age > (f.gold ? 1.1 : 1.8) || f.y > H + 20) { falls[i] = falls[falls.length - 1]; falls.pop(); } }
    draw(t);
  }
  const size = () => { const d = Math.min(2, devicePixelRatio || 1); W = cv.clientWidth; H = cv.clientHeight; cv.width = Math.round(W * d); cv.height = Math.round(H * d); g?.setTransform(d, 0, 0, d, 0, 0); plant(); if (still) draw(0); };
  size(); addEventListener('resize', size); if (!still) raf = requestAnimationFrame(frame);
  return {
    set(v) { k = within(v); if (still) { shown = k; draw(0); } },
    leap() { if (!still) spark(0.05 + 0.95 * k, 12); },
    slip() { if (still) return; shake = 1; const top = 0.05 + 0.95 * shown; for (let i = 0; i < 4; i++) { const [x, y] = at(top * (0.4 + Math.random() * 0.6), 0); falls.push({ x, y, vx: (Math.random() - 0.5) * 60, vy: -20, turn: Math.random() * 6, spin: (Math.random() - 0.5) * 6, age: 0, gold: false }); } },
    stop() { cancelAnimationFrame(raf); removeEventListener('resize', size); cv.remove(); },
  };
}
