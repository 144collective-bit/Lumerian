// What moves on the five doors: the layers sway against each other, the coin turns, and fire, water, lightning and
// glints are drawn on two small canvases, one behind the object and one over it, each a little larger than the picture so
// that light can spill past its edge. Everything is measured in the
// picture's own 240 × 320 box. hall.ts calls draw() for each door in sight; with reduced motion it is called once.
const TAU = Math.PI * 2, W = 240, H = 320;
/** How far the canvases reach past the picture on each side, as a share of it (18% in hall.css). */
const SPILL = 0.18, WIDE = 1 + SPILL * 2;
type G = CanvasRenderingContext2D;
const frac = (x: number) => x - Math.floor(x), hash = (i: number) => frac(Math.sin(i * 12.9898 + 4.1) * 43758.5453);
const ease = (k: number) => k * k * (3 - 2 * k), clamp = (x: number) => Math.max(0, Math.min(1, x));

/** Soft round light, drawn once for each colour and then only copied. */
const dots = new Map<string, HTMLCanvasElement>();
function dot(col: string) {
  let c = dots.get(col); if (c) return c;
  c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d')!, q = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  q.addColorStop(0, `rgba(${col},1)`); q.addColorStop(0.3, `rgba(${col},.45)`); q.addColorStop(1, `rgba(${col},0)`); g.fillStyle = q; g.fillRect(0, 0, 64, 64); dots.set(col, c); return c;
}
function glow(g: G, x: number, y: number, r: number, col: string, a: number, tall = 1) { if (a <= 0.004) return; g.globalAlpha = Math.min(1, a); g.drawImage(dot(col), x - r, y - r * tall, r * 2, r * 2 * tall); }
/** The flash off a cut stone: four fine points of light. */
function flare(g: G, x: number, y: number, r: number, col: string, a: number, turn = 0) {
  if (a <= 0.01) return; glow(g, x, y, r * 0.5, col, a);
  g.save(); g.translate(x, y); g.rotate(turn); g.globalAlpha = Math.min(1, a); g.fillStyle = '#fff';
  for (let i = 0; i < 4; i++) { const L = i % 2 ? r * 0.62 : r; g.rotate(TAU / 4); g.beginPath(); g.moveTo(0, -r * 0.05); g.lineTo(L, 0); g.lineTo(0, r * 0.05); g.fill(); }
  g.restore();
}
/** Stones and pearls that catch the light, by door. */
const GEMS: Record<string, [number, number][]> = {
  major: [[147, 133], [93, 133], [93, 187], [147, 187], [120, 60], [120, 260], [20, 160], [220, 160], [120, 28], [120, 291]],
  wands: [[122, 190], [120, 280], [134, 190], [109, 280], [150, 164], [94, 192]],
  cups: [[91, 161], [131, 162], [165, 159], [120, 248], [103, 246], [137, 246], [146, 163], [97, 285], [151, 283]],
  swords: [[120, 77], [92, 95], [120, 97], [149, 95], [88, 35], [152, 35], [66, 45], [174, 45], [120, 240], [120, 309], [66, 246], [174, 246]],
  pentacles: [[120, 94], [177, 135], [155, 203], [85, 203], [63, 135], [120, 154]],
};
const SHINE: Record<string, string> = { major: '222,204,255', wands: '255,206,120', cups: '160,226,255', swords: '196,216,255', pentacles: '255,232,150' };

function flames(g: G, t: number, wind: number) {
  const X = 120, Y = 92; glow(g, X, Y - 26, 92, '255,90,20', 0.5 + 0.08 * Math.sin(t * 7) + 0.05 * Math.sin(t * 17));
  // tongues, from the red outside to the white heart
  const tongue = (dx: number, tall: number, wide: number, seed: number, cols: [string, string], a: number) => {
    const n = 14, L: [number, number][] = [], R: [number, number][] = [], reach = tall * (1 + 0.13 * Math.sin(t * 5.3 + seed) + 0.08 * Math.sin(t * 11.7 + seed * 2));
    for (let i = 0; i <= n; i++) { const k = i / n, sway = (Math.sin(t * 4.2 - k * 4.4 + seed) * 8 + Math.sin(t * 7.9 - k * 7 + seed * 3) * 3.4) * k * k + wind * 9 * k * k, r = wide * Math.pow(Math.sin(Math.PI * Math.pow(k * 0.94 + 0.06, 0.55)), 1.15), y = Y - k * reach; L.push([X + dx * (1 - k * 0.5) + sway - r, y]); R.push([X + dx * (1 - k * 0.5) + sway + r, y]); }
    const q = g.createLinearGradient(0, Y, 0, Y - reach); q.addColorStop(0, cols[0]); q.addColorStop(0.55, cols[1]); q.addColorStop(1, 'rgba(255,60,10,0)'); g.globalAlpha = a; g.fillStyle = q;
    g.beginPath(); [...L, ...R.reverse()].forEach(([x, y], i, all) => { const m = all[(i + 1) % all.length]; if (i) g.quadraticCurveTo(x, y, (x + m[0]) / 2, (y + m[1]) / 2); else g.moveTo((x + m[0]) / 2, (y + m[1]) / 2); }); g.fill();
  };
  g.globalCompositeOperation = 'source-over';
  tongue(-15, 78, 16, 1, ['#d62a08', '#ff5a12'], 0.85); tongue(16, 72, 16, 2.6, ['#d62a08', '#ff5a12'], 0.85); tongue(0, 112, 24, 4, ['#e63a0a', '#ff6a18'], 0.92);
  g.globalCompositeOperation = 'lighter';
  tongue(-7, 70, 13, 5.2, ['#ff7a14', '#ffa028'], 0.7); tongue(8, 64, 13, 6.7, ['#ff7a14', '#ffa028'], 0.7); tongue(0, 80, 13, 8, ['#ffc040', '#ffd860'], 0.75); tongue(0, 48, 7, 9.4, ['#fff2c0', '#ffe9a0'], 0.8);
  for (let i = 0; i < 16; i++) { const k = frac(t * (0.55 + hash(i) * 0.4) + hash(i + 40)), x = X + (hash(i + 7) - 0.5) * 34 * (1 - k * 0.5) + Math.sin(t * 3 + i) * 5 * k + wind * 10 * k; glow(g, x, Y - 6 - k * 100, 13 * (1 - k * 0.7), k < 0.4 ? '255,190,80' : '255,96,24', 0.4 * Math.sin(Math.PI * k), 1.5); }
}
function embers(g: G, t: number, wind: number) {
  for (let i = 0; i < 20; i++) { const k = frac(t * (0.16 + hash(i) * 0.16) + hash(i + 11)), x = 120 + (hash(i + 3) - 0.5) * 46 + Math.sin(t * 1.4 + i * 2) * 14 * k + (hash(i + 5) - 0.5) * 120 * k * k + wind * 20 * k, y = 84 - k * 125 + (i % 4 === 0 ? 120 * (1 - k) : 0), a = Math.sin(Math.PI * k) * (0.6 + 0.4 * Math.sin(t * 11 + i * 5)); glow(g, x, y, 4.2, '255,130,40', a); glow(g, x, y, 1.5, '255,240,190', a); }
}
function water(g: G, t: number) {
  // bright threads racing down the falls, and spray where they land
  for (let i = 0; i < 44; i++) {
    const s = i % 2 ? 1 : -1, inner = i % 4 > 1, u = hash(i + 2) * 2 - 1, ox = inner ? 38 : 53, out = inner ? 20 : 25, wd = inner ? 3 : 7, sp = 0.62 + hash(i) * 0.3, k0 = frac(t * sp + hash(i + 20)), at = (k: number): [number, number] => [120 + s * (ox + out * Math.sqrt(1 - (1 - Math.min(1, k * 1.25)) ** 2)) + u * wd * (0.8 + k * 0.7), (inner ? 129 : 124) + 170 * Math.pow(k, 1.75)];
    const [x1, y1] = at(k0), [x2, y2] = at(Math.min(1, k0 + 0.07)); g.globalAlpha = 0.85 * Math.sin(Math.PI * clamp(k0 * 1.05)); g.strokeStyle = '#e8f8ff'; g.lineWidth = 0.9 + hash(i + 8) * 0.8; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
  }
  for (let i = 0; i < 26; i++) { const s = i % 2 ? 1 : -1, k = frac(t * (1.1 + hash(i) * 0.5) + hash(i + 3)), v = (hash(i + 6) - 0.5) * 34; glow(g, 120 + s * 77 + v * k + (hash(i + 9) - 0.5) * 12, 294 - 20 * (0.5 + hash(i + 4)) * 4 * k * (1 - k), 2.3, '210,240,255', 0.9 * (1 - k)); }
  for (const s of [-1, 1]) { glow(g, 120 + s * 77, 294, 24, '150,214,255', 0.34 + 0.06 * Math.sin(t * 9 + s), 0.5); for (let i = 0; i < 3; i++) ellipse(g, 120 + s * 77, 296, 30 * frac(t * 0.6 + i / 3), 0.23, 0.7 * (1 - frac(t * 0.6 + i / 3))); }
  // the great drop lets one bead fall, and the cup answers with rings
  const k = frac(t / 3.6), f = clamp((k - 0.12) / 0.16); if (k > 0.12 && f < 1) { const y = 75 + 44 * f * f; glow(g, 120, y, 6, '140,214,255', 0.9, 1.3); glow(g, 120, y, 2.4, '255,255,255', 1, 1.5); }
  if (k > 0.28) { const r = (k - 0.28) / 0.72; for (let i = 0; i < 3; i++) { const q = r * 1.5 - i * 0.22; if (q > 0 && q < 1) ellipse(g, 120, 119, 56 * q, 0.2, 0.9 * (1 - q)); } if (r < 0.2) for (let i = 0; i < 7; i++) { const q = r / 0.2; glow(g, 120 + (i - 3) * 6 * q, 118 - 60 * (0.6 + hash(i)) * q * (1 - q), 1.9, '230,248,255', 1 - q); } }
}
function ellipse(g: G, x: number, y: number, r: number, flat: number, a: number) { g.globalAlpha = Math.max(0, a); g.strokeStyle = '#d4f1ff'; g.lineWidth = 0.9; g.beginPath(); g.ellipse(x, y, r, r * flat, 0, 0, TAU); g.stroke(); }
/** One stroke of lightning from a to b, forked, always the same for the same seed. */
function bolt(g: G, a: [number, number], b: [number, number], seed: number, wide: number, al: number, fork = 2) {
  const n = 11, p: [number, number][] = [], dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1;
  for (let i = 0; i <= n; i++) { const k = i / n, o = (hash(seed + i * 3.7) - 0.5) * len * 0.17 * Math.sin(Math.PI * k); p.push([a[0] + dx * k - (dy / len) * o, a[1] + dy * k + (dx / len) * o]); }
  const line = (w: number, c: string, q: number) => { g.globalAlpha = q; g.strokeStyle = c; g.lineWidth = w; g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); };
  line(wide * 5, '#3f62ff', al * 0.22); line(wide * 2.2, '#8fb0ff', al * 0.5); line(wide * 0.8, '#ffffff', al);
  if (fork > 0) for (const i of [3, 6, 8]) { const s = hash(seed + i) < 0.5 ? -1 : 1; bolt(g, p[i], [p[i][0] + s * len * (0.16 + 0.2 * hash(seed + i * 2)), p[i][1] + len * 0.2], seed + i * 9, wide * 0.55, al * 0.7, fork - 2); }
}
/** Lightning comes about every five seconds, swells and fades slowly enough not to flicker. */
const STRIKE = 5.2;
function storm(g: G, t: number, front: boolean) {
  const n = Math.floor(t / STRIKE), s = t - n * STRIKE, a = s < 0.12 ? s / 0.12 : Math.exp(-(s - 0.12) * 2.6), seed = n * 31.7;
  if (!front) {
    glow(g, 120, 84, 120, '110,140,255', 0.2 + 0.45 * a);
    if (a > 0.03) { bolt(g, [48 + hash(seed) * 40, 0], [28 + hash(seed + 1) * 40, 170], seed, 1.3, a * 0.9); bolt(g, [160 + hash(seed + 2) * 40, 0], [184 + hash(seed + 3) * 30, 190], seed + 50, 1.1, a * 0.75); }
    return;
  }
  // it runs down the blade from the point to the guard
  const run = clamp(s / 1.1), y = 4 + 222 * ease(run), b = s < 1.5 ? 1 - clamp((s - 0.9) / 0.6) : 0;
  if (b > 0) { glow(g, 120, 6, 30, '190,210,255', a * 0.9); for (let i = 0; i < 9; i++) glow(g, 120, y - i * 6, 15 - i, '150,184,255', b * 0.6 * (1 - i / 9), 1.4); flare(g, 120, y, 26, '200,220,255', b * 0.95); }
  if (a > 0.06) for (let i = 0; i < 4; i++) { const y0 = 12 + i * 50, side = i % 2 ? 1 : -1; bolt(g, [120 + side * 14, y0 + 20 * hash(seed + i)], [120 - side * 15, y0 + 40 + 16 * hash(seed + i + 4)], seed + i * 7 + 3, 0.7, a * 0.8, 0); }
  // wind-blown motes
  for (let i = 0; i < 12; i++) { const k = frac(t * (0.09 + hash(i) * 0.08) + hash(i + 2)); glow(g, -10 + 260 * k, 40 + hash(i + 5) * 230 + Math.sin(k * 9 + i) * 10, 2, '214,226,255', 0.7 * Math.sin(Math.PI * k)); }
}
const PETAL = ['#d8344a', '#f4b6a6', '#ffe8c8'];
function garden(g: G, t: number) {
  g.globalCompositeOperation = 'source-over';
  for (let i = 0; i < 9; i++) { const k = frac(t * (0.045 + hash(i) * 0.035) + hash(i + 12)), x = 22 + hash(i + 3) * 196 + Math.sin(t * 0.8 + i * 2) * 13, y = 10 + k * 300, spin = Math.cos(t * (1.2 + hash(i)) + i); g.save(); g.translate(x, y); g.rotate(t * 0.5 + i * 1.7); g.scale(1, 0.35 + 0.65 * Math.abs(spin)); g.globalAlpha = 0.95 * clamp(Math.sin(Math.PI * k) * 3); g.fillStyle = PETAL[i % 3]; g.beginPath(); g.moveTo(-5, 0); g.bezierCurveTo(-3, -5, 4, -4.5, 5, 0); g.bezierCurveTo(4, 4.5, -3, 5, -5, 0); g.fill(); g.strokeStyle = 'rgba(255,226,150,.8)'; g.lineWidth = 0.6; g.stroke(); g.restore(); }
  g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 18; i++) { const k = frac(t * (0.07 + hash(i) * 0.06) + hash(i + 30)); glow(g, 14 + hash(i + 8) * 212 + Math.sin(t * 0.9 + i) * 7, 312 - 290 * k, 2.6, i % 3 ? '255,226,130' : '190,255,150', Math.sin(Math.PI * k) * (0.55 + 0.45 * Math.sin(t * 3 + i * 4))); }
}
function heavens(g: G, t: number, front: boolean) {
  if (!front) {
    const p = 0.5 + 0.5 * Math.sin(t * 0.8); glow(g, 120, 160, 112, '130,96,255', 0.42 + 0.14 * p); glow(g, 120, 160, 58, '255,206,130', 0.36 + 0.16 * p);
    g.save(); g.translate(120, 160); g.rotate(t * 0.05); for (let i = 0; i < 16; i++) { g.rotate(TAU / 16); g.globalAlpha = (i % 2 ? 0.1 : 0.2) * (0.7 + 0.3 * Math.sin(t * 1.3 + i * 2)); g.fillStyle = '#ffdca0'; g.beginPath(); g.moveTo(0, 0); g.lineTo(-7, -104); g.lineTo(7, -104); g.fill(); } g.restore(); return;
  }
  // a comet now and then, passing over the wreath, and sparks that circle it
  const n = Math.floor(t / 6.4), k = (t - n * 6.4) / 1.5; if (k < 1) { const up = hash(n) < 0.5 ? 1 : -1, x = 260 - 290 * k, y = 160 - up * 130 + up * 150 * k; for (let i = 0; i < 26; i++) glow(g, x + i * 3.1, y - up * i * 1.6, 5.4 * (1 - i / 28), i < 4 ? '255,255,255' : '190,166,255', (1 - i / 26) * 0.75 * Math.sin(Math.PI * k)); flare(g, x, y, 15, '230,220,255', Math.sin(Math.PI * k)); }
  for (let i = 0; i < 14; i++) { const a = t * (0.22 + 0.05 * (i % 3)) + (i / 14) * TAU; glow(g, 120 + Math.cos(a) * (92 + 5 * Math.sin(i * 3)), 160 + Math.sin(a) * (130 + 5 * Math.sin(i * 3)), 3.4, i % 2 ? '255,224,160' : '200,178,255', 0.45 + 0.4 * Math.sin(t * 2.6 + i * 2.3)); }
}

/** The coin's turn at a moment, in degrees: a slow sway, and a full spin every nine seconds. */
const coinTurn = (t: number) => { const c = (t % 9) / 9; return (c > 0.72 ? 360 * ease((c - 0.72) / 0.28) : 0) + 13 * Math.sin(t * 0.7); };
/** The coin's milled edge, drawn behind its face, so that it has thickness as it turns. */
function rim(g: G, x: number, y: number, deg: number) {
  const a = (deg * Math.PI) / 180, R = 95.5, c = Math.abs(Math.cos(a)), s = Math.sin(a) * Math.sign(Math.cos(a) || 1), n = 9; if (Math.abs(s) < 0.02) return;
  g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
  for (let i = n; i >= 0; i--) { const k = i / n, q = g.createLinearGradient(0, y - R, 0, y + R), m = i % 2 ? 1 : 0.72; for (const [o, v] of [[0, 1], [0.3, 0.55], [0.52, 1.1], [0.75, 0.45], [1, 0.8]] as const) q.addColorStop(o, `rgb(${Math.min(255, 246 * v * m)},${Math.min(255, 184 * v * m)},${70 * v * m})`); g.fillStyle = q; g.beginPath(); g.ellipse(x - s * 9 * k, y, Math.max(0.9, R * c), R, 0, 0, TAU); g.fill(); }
  g.globalCompositeOperation = 'lighter';
}

export class DoorLife {
  private stage: HTMLElement; private layers: { el: HTMLElement; depth: number; move: string }[]; private cv: HTMLCanvasElement[]; private ctx: G[];
  private px = 0; private py = 0; private k = 0;
  /** Where the pointer is over the door, -1 to 1 each way; 0,0 when it is elsewhere. */
  aim: [number, number] = [0, 0];
  constructor(private id: string, art: HTMLElement, private n: number, private lite: boolean) {
    this.stage = art.querySelector<HTMLElement>('.stage')!; this.cv = [...art.querySelectorAll<HTMLCanvasElement>('.fx')]; this.ctx = this.cv.map((c) => c.getContext('2d')!);
    this.layers = [...art.querySelectorAll<HTMLElement>('.ly')].map((el) => ({ el, depth: Number(el.dataset.depth), move: el.dataset.move ?? '' }));
  }
  draw(time: number, dt: number, moving: boolean) {
    const w = this.stage.clientWidth, d = Math.min(this.lite ? 1.75 : 2, devicePixelRatio || 1); if (!w) return;
    const k = (w * d) / W, cw = Math.round(w * d * WIDE), ch = Math.round((w * d * WIDE * H) / W); if (cw !== this.cv[0].width || k !== this.k) { this.k = k; this.cv.forEach((c) => { c.width = cw; c.height = ch; }); }
    const t = time + this.n * 1.37 + 0.9, e = Math.min(1, dt * 4), unit = w / W; this.px += (this.aim[0] - this.px) * e; this.py += (this.aim[1] - this.py) * e;
    const sx = Math.sin(t * 0.55) * 0.75 + this.px * 1.6, sy = Math.cos(t * 0.43) * 0.5 + this.py * 1.2;
    if (moving) for (const l of this.layers) l.el.style.transform = `translate3d(${(sx * l.depth * unit).toFixed(2)}px,${(sy * l.depth * unit).toFixed(2)}px,0)${this.turn(l.move, t, unit)}`;
    this.ctx.forEach((g, i) => {
      g.setTransform(k, 0, 0, k, k * W * SPILL, k * H * SPILL); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.clearRect(-W * SPILL, -H * SPILL, W * WIDE, H * WIDE); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round'; g.lineJoin = 'round';
      const front = i === 1;
      if (this.id === 'wands') (front ? embers : flames)(g, t, sx * 0.4);
      else if (this.id === 'cups') { if (front) water(g, t); else glow(g, 120, 76, 96, '110,170,255', 0.3 + 0.08 * Math.sin(t)); }
      else if (this.id === 'swords') storm(g, t, front);
      else if (this.id === 'pentacles') { if (front) garden(g, t); else glow(g, 120, 154, 130, '255,214,110', 0.34 + 0.1 * Math.sin(t * 0.9)); if (!front) rim(g, 120, 154, coinTurn(t)); }
      else heavens(g, t, front);
      if (front) this.glints(g, t);
    });
  }
  private turn(move: string, t: number, unit: number) {
    if (move === 'orrery') return ` rotate(${(t * 5) % 360}deg)`;
    if (move === 'star') return ` rotate(${(Math.sin(t * 0.5) * 3).toFixed(3)}deg) scale(${(1 + 0.018 * Math.sin(t * 0.8)).toFixed(4)})`;
    if (move === 'drop') return ` translateY(${(Math.sin(t * TAU / 3.6) * 3 * unit).toFixed(2)}px)`;
    if (move === 'coin') return ` perspective(${600 * unit}px) rotateY(${coinTurn(t).toFixed(2)}deg)`;
    return '';
  }
  private glints(g: G, t: number) {
    const gems = GEMS[this.id], c = (t % 9) / 9; if (this.id === 'pentacles' && c > 0.7) { if (c > 0.8 && c < 0.92) flare(g, 120, 154, 70, '255,236,170', Math.sin(Math.PI * (c - 0.8) / 0.12) * 0.9); return; }   // the coin is turning
    for (let i = 0; i < 3; i++) { const p = t * 0.62 + i / 3, n = Math.floor(p), k = frac(p), [x, y] = gems[Math.floor(hash(n * 3.1 + i * 17) * gems.length)]; flare(g, x, y, 13 + 6 * hash(n + i), SHINE[this.id], Math.sin(Math.PI * k) ** 3, 0.3 * k); }
  }
}
