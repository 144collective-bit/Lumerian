// The throne room in "Fill the hall": sixteen tall candles down either side of a red carpet, one lit by each right
// answer, from the door to the empty throne. When all of them burn, the throne shines.
import type { Feed } from './flame';

interface Mote { x: number; y: number; vx: number; vy: number; age: number; life: number; smoke: boolean }
const PAIRS = 8, CANDLES = PAIRS * 2, within = (v: number) => Math.max(0, Math.min(1, v));

export function hall(host: HTMLElement, still: boolean): Feed {
  const cv = document.createElement('canvas'); cv.className = 'pyre'; cv.setAttribute('aria-hidden', 'true'); host.prepend(cv);
  const g = cv.getContext('2d'), motes: Mote[] = [], heat = Array.from({ length: CANDLES }, () => 0);
  let lit = 0, throne = 0, last = 0, raf = 0, W = 0, H = 0, tall = 200, half = 180, glow: HTMLCanvasElement | null = null;
  function light() {   // one soft round light, drawn once and stamped wherever a flame burns
    const c = document.createElement('canvas'); c.width = c.height = 128; const q = c.getContext('2d')!, r = q.createRadialGradient(64, 64, 0, 64, 64, 64);
    r.addColorStop(0, 'rgba(255,226,150,.85)'); r.addColorStop(0.25, 'rgba(255,170,70,.32)'); r.addColorStop(1, 'rgba(255,120,40,0)'); q.fillStyle = r; q.fillRect(0, 0, 128, 128); return c;
  }
  /** How far down the hall, 0 at the door to 1 at the throne, and how large things look there. */
  const depth = (i: number) => Math.floor(i / 2) / (PAIRS - 1), scale = (d: number) => 1 - 0.62 * d ** 0.8;
  const far = () => H - tall * 0.56;
  function stand(i: number) { const d = depth(i), s = scale(d), side = i % 2 ? 1 : -1; return { x: W / 2 + side * (half * (1 - d) ** 1.15 * 0.8 + half * 0.2), y: H - 8 - (H - 8 - far()) * (1 - (1 - d) ** 1.25), s: (s * tall) / 200 }; }
  function draw(t: number) {
    if (!g) return; g.clearRect(0, 0, W, H); const warm = heat.reduce((a, b) => a + b, 0) / CANDLES, back = far(), k = tall / 200;
    // the far wall with its windows, the floor and the carpet: all of it brighter as the candles catch
    const floor = g.createLinearGradient(0, back, 0, H); floor.addColorStop(0, `rgba(${40 + 60 * warm},${28 + 34 * warm},${40 + 6 * warm},.0)`); floor.addColorStop(0.3, `rgba(${34 + 70 * warm},${26 + 36 * warm},${40},.75)`); floor.addColorStop(1, `rgba(${20 + 50 * warm},${16 + 22 * warm},${26},.95)`);
    g.fillStyle = floor; g.fillRect(0, back, W, H - back);
    for (const x of [-2, -1, 1, 2]) { const X = W / 2 + x * half * 0.3, w = 13 * k, y = back - 4, h = 62 * k; g.fillStyle = `rgba(${70 + 120 * warm},${84 + 70 * warm},${150},${0.16 + 0.2 * warm})`; g.beginPath(); g.moveTo(X - w, y); g.lineTo(X - w, y - h + w); g.quadraticCurveTo(X - w, y - h, X, y - h - w * 0.7); g.quadraticCurveTo(X + w, y - h, X + w, y - h + w); g.lineTo(X + w, y); g.fill(); g.strokeStyle = `rgba(214,178,110,${0.12 + 0.3 * warm})`; g.lineWidth = 1; g.stroke(); }
    const red = g.createLinearGradient(0, back, 0, H); red.addColorStop(0, `rgba(${90 + 90 * warm},24,34,.9)`); red.addColorStop(1, `rgba(${60 + 90 * warm},14,26,.95)`); g.fillStyle = red; g.beginPath(); g.moveTo(W / 2 - 15 * k, back + 3); g.lineTo(W / 2 + 15 * k, back + 3); g.lineTo(W / 2 + half * 0.5, H); g.lineTo(W / 2 - half * 0.5, H); g.fill();
    g.strokeStyle = `rgba(232,196,120,${0.25 + 0.5 * warm})`; g.lineWidth = 1.5; g.beginPath(); g.moveTo(W / 2 - 13 * k, back + 3); g.lineTo(W / 2 - half * 0.46, H); g.moveTo(W / 2 + 13 * k, back + 3); g.lineTo(W / 2 + half * 0.46, H); g.stroke();
    seat(back + 7 * k, k, warm, t);
    for (let i = CANDLES - 1; i >= 0; i--) {   // the far ones first
      const { x, y, s } = stand(i), h = 58 * s, w = 5.5 * s, on = heat[i], top = y - h - 24 * s;
      g.strokeStyle = `rgb(${96 + 90 * warm},${74 + 66 * warm},${46 + 24 * warm})`; g.lineWidth = Math.max(1, 2.6 * s); g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y - 3 * s); g.lineTo(x, y - h); g.moveTo(x - 10 * s, y); g.lineTo(x, y - 7 * s); g.lineTo(x + 10 * s, y); g.moveTo(x - 9 * s, y - h); g.lineTo(x + 9 * s, y - h); g.stroke();
      g.fillStyle = on > 0.3 ? '#fff0cf' : '#8d8392'; g.fillRect(x - w / 2, top, w, 24 * s);
      if (on < 0.02) continue; const sway = still ? 0 : Math.sin(t / 130 + i * 1.7) * 1.3 * s, up = (15 + (still ? 0 : Math.sin(t / 90 + i * 2.3) * 1.6)) * s * on;
      g.globalCompositeOperation = 'lighter'; const r = 46 * s * (0.7 + 0.3 * on); if (glow) { g.globalAlpha = 0.8 * on; g.drawImage(glow, x - r, top - 8 * s - r, r * 2, r * 2); } g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
      for (const [c, z] of [['#ff9d3c', 1], ['#fff3c4', 0.55]] as const) { g.fillStyle = c; g.beginPath(); g.moveTo(x, top - 1); g.bezierCurveTo(x - 5.5 * s * z, top - 3 * s, x - 3.5 * s * z, top - up * 0.6 * z, x + sway * z, top - up * z - 2 * s); g.bezierCurveTo(x + 3.5 * s * z, top - up * 0.6 * z, x + 5.5 * s * z, top - 3 * s, x, top - 1); g.fill(); }
    }
    for (const m of motes) { const a = within(1 - m.age / m.life); g.fillStyle = m.smoke ? `rgba(190,186,204,${a * 0.32})` : `rgba(255,220,140,${a})`; g.beginPath(); g.arc(m.x, m.y, m.smoke ? 2 + m.age * 7 : 1.7, 0, 7); g.fill(); }
  }
  /** The empty throne at the end of the carpet. */
  function seat(y: number, k: number, warm: number, t: number) {
    if (!g) return; const x = W / 2, c = (a: number, b: number) => Math.round(a + (b - a) * Math.max(warm * 0.45, throne));
    if (throne > 0.02 && glow) { const r = (74 + (still ? 0 : Math.sin(t / 260) * 5)) * k * throne; g.globalCompositeOperation = 'lighter'; g.drawImage(glow, x - r, y - 30 * k - r, r * 2, r * 2); g.globalCompositeOperation = 'source-over'; }
    g.fillStyle = `rgb(${c(48, 236)},${c(40, 190)},${c(58, 104)})`; g.strokeStyle = `rgb(${c(96, 255)},${c(78, 236)},${c(70, 176)})`; g.lineWidth = 1.2;
    g.beginPath(); g.moveTo(x - 13 * k, y); g.lineTo(x - 13 * k, y - 44 * k); g.lineTo(x - 8 * k, y - 52 * k); g.lineTo(x - 4 * k, y - 47 * k); g.lineTo(x, y - 60 * k); g.lineTo(x + 4 * k, y - 47 * k); g.lineTo(x + 8 * k, y - 52 * k); g.lineTo(x + 13 * k, y - 44 * k); g.lineTo(x + 13 * k, y); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = `rgb(${c(60, 168)},${c(20, 34)},${c(34, 46)})`; g.fillRect(x - 8 * k, y - 40 * k, 16 * k, 22 * k); g.fillRect(x - 11 * k, y - 17 * k, 22 * k, 7 * k); g.beginPath(); g.moveTo(x - 17 * k, y - 20 * k); g.lineTo(x - 17 * k, y); g.moveTo(x + 17 * k, y - 20 * k); g.lineTo(x + 17 * k, y); g.stroke();
  }
  const wick = (i: number): [number, number] => { const { x, y, s } = stand(i); return [x, y - 84 * s]; };
  function spark(x: number, y: number, n: number) { for (let i = 0; i < n; i++) { const a = Math.random() * 7, v = 20 + Math.random() * 60; motes.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 26, age: 0, life: 0.6 + Math.random() * 0.5, smoke: false }); } }
  function frame(t: number) {
    raf = requestAnimationFrame(frame); const dt = Math.min(0.05, (t - (last || t)) / 1000); last = t;
    for (let i = 0; i < CANDLES; i++) heat[i] += ((i < lit ? 1 : 0) - heat[i]) * Math.min(1, dt * 9);
    throne += ((lit === CANDLES ? 1 : 0) - throne) * Math.min(1, dt * 4);
    if (lit === CANDLES && motes.length < 80 && Math.random() < dt * 14) spark(W / 2 + (Math.random() - 0.5) * 60, far() - 40 * (tall / 200), 4);
    for (let i = motes.length - 1; i >= 0; i--) { const m = motes[i]; m.age += dt; m.vy += (m.smoke ? 0 : 60) * dt; m.x += (m.vx + (m.smoke ? Math.sin(m.age * 5) * 8 : 0)) * dt; m.y += m.vy * dt; if (m.age > m.life) { motes[i] = motes[motes.length - 1]; motes.pop(); } }
    draw(t);
  }
  const size = () => { const d = Math.min(2, devicePixelRatio || 1); W = cv.clientWidth; H = cv.clientHeight; tall = Math.min(240, innerHeight * 0.26); half = Math.min(W * 0.46, 300); cv.width = Math.round(W * d); cv.height = Math.round(H * d); g?.setTransform(d, 0, 0, d, 0, 0); if (still) draw(0); };
  glow = light(); size(); addEventListener('resize', size); if (!still) raf = requestAnimationFrame(frame);
  return {
    set(v) { lit = Math.round(within(v) * CANDLES); if (still) { heat.forEach((_, i) => { heat[i] = i < lit ? 1 : 0; }); throne = lit === CANDLES ? 1 : 0; draw(0); } },
    leap() { if (!still && lit) spark(...wick(lit - 1), 9); },
    slip() { if (still || lit >= CANDLES) return; const [x, y] = wick(lit); for (let i = 0; i < 7; i++) motes.push({ x, y, vx: (Math.random() - 0.5) * 6, vy: -16 - i * 5, age: 0, life: 1.1 + i * 0.12, smoke: true }); },
    stop() { cancelAnimationFrame(raf); removeEventListener('resize', size); cv.remove(); },
  };
}
