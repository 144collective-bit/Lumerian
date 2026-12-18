// The moving ground behind each page still to come, on one canvas:
//   kabbalah  — motes of gold falling slowly from a glow above, through midnight blue, as the light comes down the Tree;
//   mysticism — sparks of green light rising from a glow below and fading out;
//   quantum   — two-slit interference fringes drifting across the dark, and points that blink in and out where
//               the chance of finding something is highest.
// It runs at 30 frames a second at most, stops while the page is hidden, and is drawn once when motion is reduced.
import type { SoonId } from './figures';

interface Mote { x: number; y: number; v: number; s: number; p: number; life: number }
const TAU = Math.PI * 2;

export class Field {
  private g: CanvasRenderingContext2D;
  private w = 0; private h = 0; private dpr = 1;
  private motes: Mote[] = [];
  private raf = 0; private last = 0; private t = 0;
  private fringe: { c: HTMLCanvasElement; g: CanvasRenderingContext2D; img: ImageData } | null = null;
  private still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  private lite = matchMedia('(max-width: 760px), (pointer: coarse)').matches || (navigator.hardwareConcurrency ?? 8) <= 4;

  constructor(private canvas: HTMLCanvasElement, private id: SoonId) {
    this.g = canvas.getContext('2d', { alpha: false })!;
    new ResizeObserver(() => { this.size(); if (this.still) this.draw(0); }).observe(canvas);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) this.start(); });
  }

  start() {
    this.size();
    if (this.still) { this.draw(0); return; }
    if (this.raf) return;
    const tick = (ms: number) => {
      if (document.hidden) { this.raf = 0; return; }
      this.raf = requestAnimationFrame(tick);
      if (ms - this.last < 33) return;
      const dt = Math.min(0.06, (ms - (this.last || ms)) / 1000); this.last = ms; this.t += dt; this.draw(dt);
    };
    this.raf = requestAnimationFrame(tick);
  }

  private size() {
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight; if (!w || !h) return;
    const dpr = Math.min(this.lite ? 1.25 : 2, devicePixelRatio || 1);
    if (w === this.w && h === this.h && dpr === this.dpr) return;
    this.w = w; this.h = h; this.dpr = dpr;
    this.canvas.width = Math.round(w * dpr); this.canvas.height = Math.round(h * dpr);
    const n = Math.round(Math.min(this.lite ? 90 : 170, (w * h) / 9000));
    this.motes = Array.from({ length: n }, () => this.mote(true));
    if (this.id === 'quantum') {
      const c = document.createElement('canvas'); c.width = Math.ceil(w / 7); c.height = Math.ceil(h / 7);
      const g = c.getContext('2d')!; this.fringe = { c, g, img: g.createImageData(c.width, c.height) };
    }
  }

  private mote(anywhere: boolean): Mote {
    const r = Math.random, w = this.w, h = this.h;
    if (this.id === 'kabbalah') return { x: w * (0.5 + (r() - 0.5) * (0.3 + r() * 0.9)), y: anywhere ? r() * h : -10, v: 8 + r() * 22, s: 0.5 + r() * 1.6, p: r() * TAU, life: 1 };
    if (this.id === 'mysticism') return { x: w * (0.5 + (r() - 0.5) * 0.9 * r()), y: anywhere ? r() * h : h + 10, v: 14 + r() * 30, s: 0.6 + r() * 1.8, p: r() * TAU, life: anywhere ? r() : 1 };
    // quantum: a point found where the fringes are bright, living a moment
    return { x: r() * w, y: r() * h, v: 0, s: 0.6 + r() * 1.3, p: r() * TAU, life: anywhere ? r() : 1 };
  }

  /** How bright the two-slit fringes are at (x, y): two sources above the page, their waves adding. */
  private bright(x: number, y: number) {
    const w = this.w, h = this.h, sx = w * 0.5, sy = -h * 0.35, gap = Math.min(w, h) * 0.09, lam = Math.min(w, h) * 0.035;
    const d1 = Math.hypot(x - (sx - gap), y - sy), d2 = Math.hypot(x - (sx + gap), y - sy);
    const c = Math.cos((Math.PI * (d1 - d2)) / lam + this.t * 0.6);
    return c * c * Math.exp(-(((x - sx) / (w * 0.6)) ** 2));
  }

  private draw(dt: number) {
    const g = this.g, w = this.w, h = this.h; if (!w) return;
    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
    if (this.id === 'kabbalah') {
      g.fillStyle = '#03040e'; g.fillRect(0, 0, w, h);
      const deep = g.createLinearGradient(0, 0, 0, h); deep.addColorStop(0, 'rgba(22,32,96,.55)'); deep.addColorStop(1, 'rgba(8,10,36,.2)');
      g.fillStyle = deep; g.fillRect(0, 0, w, h);
      const crown = g.createRadialGradient(w / 2, -h * 0.05, 0, w / 2, -h * 0.05, Math.max(w, h) * 0.75);
      crown.addColorStop(0, 'rgba(255,236,190,.3)'); crown.addColorStop(0.25, 'rgba(200,160,80,.1)'); crown.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = crown; g.fillRect(0, 0, w, h);
      // the middle pillar, a faint column of light
      const col = g.createLinearGradient(w / 2 - 90, 0, w / 2 + 90, 0);
      col.addColorStop(0, 'rgba(232,188,96,0)'); col.addColorStop(0.5, `rgba(240,200,120,${0.04 + 0.02 * Math.sin(this.t * 0.7)})`); col.addColorStop(1, 'rgba(232,188,96,0)');
      g.fillStyle = col; g.fillRect(0, 0, w, h);
    } else if (this.id === 'mysticism') {
      g.fillStyle = '#020a08'; g.fillRect(0, 0, w, h);
      const fl = 1 + 0.06 * Math.sin(this.t * 2.3) + 0.04 * Math.sin(this.t * 5.1);
      const glow = g.createRadialGradient(w / 2, h * 0.95, 0, w / 2, h * 0.95, Math.max(w, h) * 0.8 * fl);
      glow.addColorStop(0, 'rgba(150,250,200,.24)'); glow.addColorStop(0.3, 'rgba(40,190,170,.12)'); glow.addColorStop(0.7, 'rgba(20,90,120,.06)'); glow.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = glow; g.fillRect(0, 0, w, h);
    } else {
      g.fillStyle = '#05030c'; g.fillRect(0, 0, w, h);
      const f = this.fringe;
      if (f) { // fringes at a seventh of the size, drawn up smooth
        const { c, img } = f, d = img.data, k = w / c.width;
        for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) {
          const b = this.bright((x + 0.5) * k, (y + 0.5) * k), i = (y * c.width + x) * 4;
          d[i] = 170; d[i + 1] = 100; d[i + 2] = 255; d[i + 3] = b * 26;
        }
        f.g.putImageData(img, 0, 0); g.imageSmoothingEnabled = true; g.drawImage(c, 0, 0, w, h);
      }
    }
    g.globalCompositeOperation = 'lighter';
    const tint = this.id === 'kabbalah' ? '255,226,160' : this.id === 'mysticism' ? '170,255,215' : '226,206,255';
    for (let i = 0; i < this.motes.length; i++) {
      let m = this.motes[i];
      if (this.id === 'kabbalah') { m.y += m.v * dt; m.x += Math.sin(this.t * 0.5 + m.p) * 4 * dt; if (m.y > h + 10) m = this.motes[i] = this.mote(false); }
      else if (this.id === 'mysticism') { m.y -= m.v * dt; m.x += Math.sin(this.t * 1.3 + m.p) * 10 * dt; m.life -= dt * 0.09; if (m.y < -10 || m.life <= 0) m = this.motes[i] = this.mote(false); }
      else { m.life -= dt * 0.5; if (m.life <= 0 || this.bright(m.x, m.y) < 0.25) { m = this.motes[i] = this.mote(false); if (this.bright(m.x, m.y) < 0.4) m.life = 0; } }
      const tw = 0.55 + 0.45 * Math.sin(this.t * 2.2 + m.p * 3);
      const a = this.id === 'kabbalah' ? 0.75 * tw * Math.min(1, (h - m.y) / (h * 0.5) + 0.2)
        : this.id === 'mysticism' ? Math.max(0, m.life) * tw * Math.min(1, m.y / (h * 0.35))
        : Math.max(0, Math.sin(m.life * Math.PI)) * 0.9;
      if (a <= 0.01) continue;
      const r = m.s * (this.id === 'quantum' ? 1.4 : 1);
      g.fillStyle = `rgba(${tint},${(a * 0.22).toFixed(3)})`; g.beginPath(); g.arc(m.x, m.y, r * 3.2, 0, TAU); g.fill();
      g.fillStyle = `rgba(${tint},${a.toFixed(3)})`; g.beginPath(); g.arc(m.x, m.y, r, 0, TAU); g.fill();
    }
  }
}
