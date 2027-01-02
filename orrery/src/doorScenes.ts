// The living scenes behind Home's doors, each in its own world, as Tarot's door has its weather:
//  Alchemy   the four stages of the Work, black, white, yellow and red, in ash, flakes, motes and embers
//  Astrology a night of pricked stars behind the brass astrolabe
//  Kabbalah  light from above: the three veils glowing over the arch, rays falling through it, and the
//            lightning flash running down the Tree from Keter to Malkuth
//  Mysticism mist drifting through, and rays from the eye's pupil
//  Quantum   the vector equilibrium folding into the octahedron and back (Fuller's jitterbug) while pairs of
//            particles flicker into being out of the vacuum and are gone
// Each draws on a canvas the size of its door; (cx, cy) is the middle of the door's emblem and `size` its width,
// which spans the emblem's -104…104 box.
import { treePoint } from './soon/figures';

export interface Frame {
  g: CanvasRenderingContext2D; w: number; h: number; cx: number; cy: number; size: number; t: number; dt: number; lite: boolean;
  /** Mysticism: where the pupil is now, in the canvas. */
  eye?: { x: number; y: number };
}
type RGB = [number, number, number];
const TAU = Math.PI * 2;
const mix = (cols: RGB[], w: number[]): RGB => [0, 1, 2].map((c) => cols.reduce((s, col, i) => s + col[c] * w[i], 0)) as RGB;
const rgba = (c: RGB, a: number) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${Math.max(0, Math.min(1, a)).toFixed(3)})`;
const ease = (k: number) => { const x = Math.max(0, Math.min(1, k)); return x * x * (3 - 2 * x); };
/** A small seeded generator, so each door's scatter is the same every visit. */
function rng(seed: number) { return () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function glow(g: CanvasRenderingContext2D, x: number, y: number, r: number, c: RGB, a: number) {
  if (a <= 0.002 || r <= 0) return;
  const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, rgba(c, a)); gr.addColorStop(0.45, rgba(c, a * 0.4)); gr.addColorStop(1, rgba(c, 0));
  g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
}

// ── Alchemy: the four stages ────────────────────────────────────────────────────────────────────────────
export const STAGES = [
  { name: 'Nigredo', line: 'the blackening', glow: [70, 62, 84] as RGB, mote: [128, 120, 136] as RGB, fall: 0.035, alpha: 0.3, strength: 0.25 },
  { name: 'Albedo', line: 'the whitening', glow: [206, 222, 255] as RGB, mote: [236, 244, 255] as RGB, fall: 0.05, alpha: 0.7, strength: 0.8 },
  { name: 'Citrinitas', line: 'the yellowing', glow: [255, 204, 92] as RGB, mote: [255, 222, 120] as RGB, fall: -0.055, alpha: 0.75, strength: 0.9 },
  { name: 'Rubedo', line: 'the reddening', glow: [255, 70, 36] as RGB, mote: [255, 132, 60] as RGB, fall: -0.12, alpha: 0.95, strength: 1 },
];
const HOLD = 7, BLEND = 2.6;
/** How far through the Work the door is at time t: the stage it is in, and the weight of each of the four. */
export function alchemyStage(t: number) {
  const pos = (t / HOLD) % 4, i = Math.floor(pos), b = ease((pos - i - (1 - BLEND / HOLD)) / (BLEND / HOLD));
  const w = [0, 0, 0, 0]; w[i] = 1 - b; w[(i + 1) % 4] += b;
  return { i: b > 0.5 ? (i + 1) % 4 : i, w };
}
/** At rest (reduced motion) the Work stands finished, in the red. */
export const STILL_T = HOLD * 3 + 1;
const motes = (() => { const r = rng(7); return Array.from({ length: 64 }, () => ({ x: r(), y: r(), s: 0.6 + r() * 1.5, ph: r() * TAU, sp: 0.6 + r() * 0.8 })); })();
function alchemy(f: Frame) { alchemyWith(f, alchemyStage(f.t).w); }
/** One stage alone, held still while its ash, flakes, motes or embers keep moving: for the stage doors on the Hermetics page. */
export function stageScene(f: Frame, i: number) { alchemyWith(f, [0, 1, 2, 3].map((k) => (k === i ? 1 : 0))); }
function alchemyWith(f: Frame, wt: number[]) {
  const { g, w, h, cx, cy, size, t } = f;
  const col = mix(STAGES.map((s) => s.glow), wt), mote = mix(STAGES.map((s) => s.mote), wt);
  const fall = STAGES.reduce((s, st, i) => s + st.fall * wt[i], 0), alpha = STAGES.reduce((s, st, i) => s + st.alpha * wt[i], 0);
  g.globalCompositeOperation = 'lighter';
  glow(g, cx, cy, size * 1.35, col, 0.07 + wt[1] * 0.14 + wt[2] * 0.22 + wt[3] * 0.32);
  // the blackening: smoke rolling slowly across the door
  if (wt[0] > 0.01) for (let k = 0; k < 3; k++) glow(g, ((k * 0.37 + t * 0.012) % 1.3 - 0.15) * w, h * (0.35 + k * 0.22), size * 0.9, [60, 52, 74], 0.16 * wt[0]);
  // the fire under the vessel, as the Work reddens
  if (wt[3] + wt[2] * 0.4 > 0.01) { const k = wt[3] + wt[2] * 0.4, gr = g.createLinearGradient(0, h, 0, h * 0.45); gr.addColorStop(0, rgba([255, 80, 34], 0.34 * k)); gr.addColorStop(1, rgba([255, 90, 40], 0)); g.fillStyle = gr; g.fillRect(0, 0, w, h); }
  // the moon's cold light over the whitening
  if (wt[1] > 0.01) { const gr = g.createLinearGradient(0, 0, 0, h * 0.6); gr.addColorStop(0, rgba([200, 216, 255], 0.12 * wt[1])); gr.addColorStop(1, rgba([200, 216, 255], 0)); g.fillStyle = gr; g.fillRect(0, 0, w, h); }
  const n = f.lite ? 34 : motes.length;
  for (let k = 0; k < n; k++) {
    const m = motes[k], y = (((m.y + fall * t * m.sp) % 1) + 1) % 1, x = m.x * w + Math.sin(t * 0.5 * m.sp + m.ph) * 10;
    const flick = wt[3] * (0.5 + 0.5 * Math.sin(t * 9 * m.sp + m.ph)) + (1 - wt[3]) * (0.65 + 0.35 * Math.sin(t * 2 * m.sp + m.ph));
    g.fillStyle = rgba(mote, alpha * flick * (0.45 + 0.55 * Math.sin(Math.PI * y)));
    g.beginPath(); g.arc(x, y * h, m.s * (1 + wt[3] * 0.4), 0, TAU); g.fill();
  }
  g.globalCompositeOperation = 'source-over';
}

// ── Astrology: the night behind the astrolabe ──────────────────────────────────────────────────────────
const stars = (() => { const r = rng(21); return Array.from({ length: 110 }, () => ({ x: r(), y: r(), s: 0.35 + r() ** 3 * 1.3, ph: r() * TAU, sp: 0.4 + r() * 1.6, warm: r() < 0.3 })); })();
function astrology(f: Frame) {
  const { g, w, h, cx, cy, size, t } = f;
  g.globalCompositeOperation = 'lighter';
  // the Milky Way, a faint band across the door
  const band = g.createLinearGradient(w * 0.2, 0, w * 0.75, h); band.addColorStop(0.3, 'rgba(120,140,255,0)'); band.addColorStop(0.5, 'rgba(150,160,255,.07)'); band.addColorStop(0.7, 'rgba(120,140,255,0)');
  g.fillStyle = band; g.fillRect(0, 0, w, h);
  const n = f.lite ? 60 : stars.length;
  for (let k = 0; k < n; k++) {
    const s = stars[k], a = 0.3 + 0.7 * (0.5 + 0.5 * Math.sin(t * s.sp + s.ph)) ** 2;
    g.fillStyle = s.warm ? `rgba(255,226,180,${(a * 0.85).toFixed(3)})` : `rgba(214,224,255,${(a * 0.85).toFixed(3)})`;
    g.beginPath(); g.arc(s.x * w, s.y * h, s.s, 0, TAU); g.fill();
    if (s.s > 1.2) glow(g, s.x * w, s.y * h, s.s * 6, [200, 210, 255], 0.18 * a);
  }
  glow(g, cx, cy, size * 0.95, [214, 168, 86], 0.16);
  g.globalCompositeOperation = 'source-over';
}

// ── Kabbalah: light from above ─────────────────────────────────────────────────────────────────────────
const RAYS = (() => { const r = rng(5); return Array.from({ length: 11 }, (_, k) => ({ a: (k / 10 - 0.5) * 0.86 + (r() - 0.5) * 0.05, wd: 0.025 + r() * 0.045, ph: r() * TAU, sp: 0.25 + r() * 0.35 })); })();
const DUST = (() => { const r = rng(11); return Array.from({ length: 40 }, () => ({ x: r(), y: r(), s: 0.5 + r() * 1.1, ph: r() * TAU, sp: 0.3 + r() * 0.6 })); })();
const FLASH = 9.5, RUN = 4.2;   // the flash every 9.5 s, taking 4.2 s from Keter to Malkuth
function kabbalah(f: Frame) {
  const { g, w, h, cx, cy, size, t } = f, u = size / 208, P = (n: number) => { const [x, y] = treePoint(n); return [cx + x * u, cy + y * u]; };
  const [kx, ky] = P(1), sx = cx, sy = ky - Math.max(size * 0.55, h * 0.35);   // the light's source, high above the Crown
  g.globalCompositeOperation = 'lighter';
  // rays falling from the source through the arch
  const len = h - sy + 20;
  for (const r of RAYS) {
    const a = 0.05 + 0.07 * (0.5 + 0.5 * Math.sin(t * r.sp + r.ph)), x0 = sx + Math.tan(r.a - r.wd) * len, x1 = sx + Math.tan(r.a + r.wd) * len;
    const gr = g.createLinearGradient(0, Math.max(0, sy), 0, sy + len); gr.addColorStop(0, `rgba(255,238,196,${a.toFixed(3)})`); gr.addColorStop(0.6, `rgba(255,224,160,${(a * 0.4).toFixed(3)})`); gr.addColorStop(1, 'rgba(255,224,160,0)');
    g.fillStyle = gr; g.beginPath(); g.moveTo(sx, sy); g.lineTo(x0, sy + len); g.lineTo(x1, sy + len); g.closePath(); g.fill();
  }
  // the three veils over the Crown, Ain, Ain Soph and Ain Soph Aur, each breathing in turn
  for (let k = 0; k < 3; k++) {
    const R = (34 + k * 12) * u, a = 0.18 + 0.14 * Math.sin(t * 0.6 - k * 1.1);
    g.lineCap = 'round';
    g.strokeStyle = `rgba(255,230,170,${(a * 0.45).toFixed(3)})`; g.lineWidth = 7 * u + 3; g.beginPath(); g.arc(kx, ky, R, Math.PI * 1.17, Math.PI * 1.83); g.stroke();
    g.strokeStyle = `rgba(255,244,214,${(a * 1.4).toFixed(3)})`; g.lineWidth = 1; g.beginPath(); g.arc(kx, ky, R, Math.PI * 1.2, Math.PI * 1.8); g.stroke();
  }
  glow(g, kx, ky, 40 * u, [255, 236, 190], 0.34);
  // dust turning in the beams
  const n = f.lite ? 24 : DUST.length;
  for (let k = 0; k < n; k++) {
    const d = DUST[k], x = d.x * w + Math.sin(t * 0.3 * d.sp + d.ph) * 14, y = ((d.y + t * 0.012 * d.sp) % 1) * h;
    const off = Math.abs(Math.atan2(x - sx, y - sy)), lit = Math.max(0, 1 - off / 0.5);
    if (lit <= 0) continue;
    g.fillStyle = `rgba(255,240,200,${(lit * (0.35 + 0.35 * Math.sin(t * 1.4 * d.sp + d.ph))).toFixed(3)})`; g.beginPath(); g.arc(x, y, d.s, 0, TAU); g.fill();
  }
  // the lightning flash: the light runs down the spheres in order, and each flares as it arrives
  const c = t % FLASH, seg = RUN / 9;
  for (let n = 1; n <= 10; n++) {
    const since = c - (n - 1) * seg; if (since < 0) continue;
    const [x, y] = P(n), k = Math.exp(-since * 1.4);
    glow(g, x, y, (n === 1 ? 26 : 20) * u, [255, 226, 150], 0.75 * k);
  }
  if (c < RUN) {
    const at = c / seg, i = Math.min(8, Math.floor(at)), q = at - i, [ax, ay] = P(i + 1), [bx, by] = P(i + 2);
    const x = ax + (bx - ax) * q, y = ay + (by - ay) * q;
    glow(g, x, y, 16 * u, [255, 250, 230], 0.95);
    g.strokeStyle = 'rgba(255,240,200,.35)'; g.lineWidth = 2 * u + 0.6; g.beginPath(); g.moveTo(ax, ay); g.lineTo(x, y); g.stroke();
  }
  g.globalCompositeOperation = 'source-over';
}

// ── Mysticism: mist, and light from the eye ────────────────────────────────────────────────────────────
const MIST = (() => { const r = rng(3); return Array.from({ length: 7 }, (_, k) => ({ x: r(), y: 0.25 + r() * 0.75, r: 0.35 + r() * 0.4, v: (k % 2 ? -1 : 1) * (0.008 + r() * 0.012), a: 0.07 + r() * 0.06, c: (k % 3 ? [40, 214, 170] : [70, 190, 230]) as RGB })); })();
function mysticism(f: Frame) {
  const { g, w, h, cx, cy, size, t } = f, ex = f.eye?.x ?? cx, ey = f.eye?.y ?? cy - size * 0.04;
  g.globalCompositeOperation = 'lighter';
  const span = Math.max(w, h);
  for (const m of MIST) {
    const x = ((((m.x + m.v * t) % 1.6) + 1.6) % 1.6 - 0.3) * w, y = m.y * h + Math.sin(t * 0.2 + m.x * 9) * h * 0.04, R = m.r * span;
    glow(g, x, y, R, m.c, m.a * (0.75 + 0.25 * Math.sin(t * 0.3 + m.y * 7)));
  }
  // rays from the pupil, turning slowly, each breathing on its own
  const n = f.lite ? 12 : 18, L = size * 1.05;
  for (let k = 0; k < n; k++) {
    const a = (k / n) * TAU + t * 0.06, wd = 0.035 + 0.02 * Math.sin(k * 3.7), al = 0.05 + 0.07 * (0.5 + 0.5 * Math.sin(t * 0.7 + k * 1.9));
    const gr = g.createRadialGradient(ex, ey, 0, ex, ey, L); gr.addColorStop(0, `rgba(200,255,236,${al.toFixed(3)})`); gr.addColorStop(1, 'rgba(200,255,236,0)');
    g.fillStyle = gr; g.beginPath(); g.moveTo(ex, ey); g.lineTo(ex + Math.cos(a - wd) * L, ey + Math.sin(a - wd) * L); g.lineTo(ex + Math.cos(a + wd) * L, ey + Math.sin(a + wd) * L); g.closePath(); g.fill();
  }
  glow(g, ex, ey, size * 0.2, [180, 255, 230], 0.3 + 0.1 * Math.sin(t * 1.1));
  g.globalCompositeOperation = 'source-over';
}

// ── Quantum: the jitterbug ─────────────────────────────────────────────────────────────────────────────
type V3 = [number, number, number];
const SIGNS: V3[] = [];
for (const a of [1, -1]) for (const b of [1, -1]) for (const c of [1, -1]) SIGNS.push([a, b, c]);
/** Rotation of v about the unit axis n by angle a (Rodrigues). */
function turn(v: V3, n: V3, a: number): V3 {
  const c = Math.cos(a), s = Math.sin(a), d = v[0] * n[0] + v[1] * n[1] + v[2] * n[2];
  const x: V3 = [n[1] * v[2] - n[2] * v[1], n[2] * v[0] - n[0] * v[2], n[0] * v[1] - n[1] * v[0]];
  return [0, 1, 2].map((i) => v[i] * c + x[i] * s + n[i] * d * (1 - c)) as V3;
}
/** The eight triangles of the vector equilibrium, each turned about its own axis by φ (alternately one way and the
 *  other) and drawn in so its corners stay joined to its neighbours': at φ = 0 the cuboctahedron, at 60° the
 *  octahedron, and the icosahedron on the way. */
export function jitterbug(phi: number): V3[][] {
  return SIGNS.map((s) => {
    const n: V3 = [s[0] / Math.sqrt(3), s[1] / Math.sqrt(3), s[2] / Math.sqrt(3)], spin = s[0] * s[1] * s[2] * phi, c = 2 / 3;
    const corners: V3[] = [[s[0], s[1], 0], [0, s[1], s[2]], [s[0], 0, s[2]]].map((p) => turn([p[0] - c * s[0], p[1] - c * s[1], p[2] - c * s[2]], n, spin) as V3);
    // the first corner is shared with the face mirrored across z = 0, so it must lie on that plane
    const d = (-corners[0][2] * Math.sqrt(3)) / s[2];
    return corners.map((p) => [p[0] + d * n[0], p[1] + d * n[1], p[2] + d * n[2]] as V3);
  });
}
const CYCLE = 13;
/** The fold at time t: held open as the equilibrium, folded down to the octahedron, held, and opened again. */
export function foldAt(t: number) {
  const c = t % CYCLE;
  const k = c < 3 ? 0 : c < 7 ? ease((c - 3) / 4) : c < 8.6 ? 1 : c < 12.6 ? 1 - ease((c - 8.6) / 4) : 0;
  return (k * Math.PI) / 3;
}
const PAIRS = (() => { const r = rng(17); return Array.from({ length: 16 }, () => ({ ph: r() * 10, life: 1.4 + r() * 1.4, seed: r() })); })();
function quantum(f: Frame) {
  const { g, w, h, cx, cy, size, t } = f;
  g.globalCompositeOperation = 'lighter';
  glow(g, cx, cy, size * 0.9, [186, 112, 255], 0.16);
  // pairs out of the vacuum: two points part, come back together and are gone, with a small flash
  for (const p of f.lite ? PAIRS.slice(0, 9) : PAIRS) {
    const n = Math.floor((t + p.ph) / p.life), age = ((t + p.ph) % p.life) / p.life, r = rng(Math.floor(p.seed * 1e6) + n * 7919);
    const x = r() * w, y = r() * h, a = r() * TAU, sep = Math.sin(Math.PI * age) * (5 + r() * 9), al = Math.sin(Math.PI * age) * 0.75;
    if (Math.hypot(x - cx, y - cy) < size * 0.45) continue;
    g.fillStyle = `rgba(220,196,255,${al.toFixed(3)})`; g.beginPath(); g.arc(x + Math.cos(a) * sep, y + Math.sin(a) * sep, 1.1, 0, TAU); g.fill();
    g.fillStyle = `rgba(150,226,255,${al.toFixed(3)})`; g.beginPath(); g.arc(x - Math.cos(a) * sep, y - Math.sin(a) * sep, 1.1, 0, TAU); g.fill();
    if (age > 0.9) glow(g, x, y, 9, [230, 214, 255], (1 - (age - 0.9) / 0.1) * 0.6);
  }
  // the solid, turning
  const phi = foldAt(t), yaw = t * 0.28 + 0.5, pitch = 0.42 + Math.sin(t * 0.17) * 0.16, unit = size * 0.29;
  const cyw = Math.cos(yaw), syw = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
  const view = (p: V3) => { const x = p[0] * cyw + p[2] * syw, z0 = -p[0] * syw + p[2] * cyw, y = p[1] * cp - z0 * sp, z = p[1] * sp + z0 * cp, k = 1 / (1 + z * 0.12); return [cx + x * unit * k, cy + y * unit * k, z] as const; };
  const tris = jitterbug(phi).map((tri) => tri.map(view));
  // the spokes, every corner its own distance from the centre
  g.setLineDash([1.2, 3.4]); g.lineWidth = 0.8; g.strokeStyle = 'rgba(214,190,255,.28)'; g.beginPath();
  for (const tri of tris) for (const [x, y] of tri) { g.moveTo(cx, cy); g.lineTo(x, y); }
  g.stroke(); g.setLineDash([]);
  // the faces, back to front, each lightly filled and edged, the near ones brighter
  tris.map((tri) => ({ tri, z: (tri[0][2] + tri[1][2] + tri[2][2]) / 3 })).sort((a, b) => b.z - a.z).forEach(({ tri, z }) => {
    const near = Math.max(0, Math.min(1, 0.5 - z * 0.42));
    g.beginPath(); g.moveTo(tri[0][0], tri[0][1]); g.lineTo(tri[1][0], tri[1][1]); g.lineTo(tri[2][0], tri[2][1]); g.closePath();
    g.fillStyle = `rgba(186,112,255,${(0.03 + near * 0.06).toFixed(3)})`; g.fill();
    g.lineJoin = 'round'; g.strokeStyle = `rgba(186,140,255,${(0.1 + near * 0.16).toFixed(3)})`; g.lineWidth = 4.5; g.stroke();
    g.strokeStyle = `rgba(236,224,255,${(0.32 + near * 0.6).toFixed(3)})`; g.lineWidth = 1 + near * 0.7; g.stroke();
  });
  for (const tri of tris) for (const [x, y, z] of tri) { const near = Math.max(0, Math.min(1, 0.5 - z * 0.42)); glow(g, x, y, 7, [214, 190, 255], 0.35 + near * 0.4); g.fillStyle = `rgba(255,255,255,${(0.5 + near * 0.5).toFixed(3)})`; g.beginPath(); g.arc(x, y, 1.3 + near, 0, TAU); g.fill(); }
  glow(g, cx, cy, 14, [255, 255, 255], 0.55); g.fillStyle = '#fff'; g.beginPath(); g.arc(cx, cy, 2.2, 0, TAU); g.fill();
  g.globalCompositeOperation = 'source-over';
}

export const SCENES: Record<string, (f: Frame) => void> = { alchemy, astrology, kabbalah, mysticism, quantum };
