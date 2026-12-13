// The night behind Home: a field of stars drawn on one canvas. A few thousand of them, most faint and a
// few bright, tinted by temperature from blue-white to amber, with the dust of the Milky Way crossing
// the field. The whole sky turns slowly about the centre, the brighter stars scintillate, and now and
// then a meteor crosses. The sky is the same every visit (a fixed seed), and it stops when Home is hidden.

/** Star colours by temperature, hot to cool, with how common each is. */
const TINT: [string, number][] = [
  ['162,184,255', 0.06], ['188,205,255', 0.14], ['222,230,255', 0.24], ['255,255,255', 0.22],
  ['255,244,226', 0.18], ['255,218,176', 0.11], ['255,190,130', 0.05],
];
const TURN = (2 * Math.PI) / 1500;   // radians a second: one turn of the sky in 25 minutes
const BAND = -0.5;                   // the angle of the Milky Way across the field

interface Star { x: number; y: number; b: number; s: number; f: number; p: number }

function rng(seed: number) {
  return () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

export class StarField {
  private ctx: CanvasRenderingContext2D;
  private stars: Star[][] = [];        // by tint
  private sprites: HTMLCanvasElement[] = [];
  private dust: HTMLCanvasElement | null = null;
  private R = 0; private w = 0; private h = 0; private dpr = 1;
  private raf = 0; private last = 0; private t0 = performance.now();
  private meteor: { x: number; y: number; dx: number; dy: number; at: number; ms: number } | null = null;
  private nextMeteor = 6000;
  private still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  /** How far the page has scrolled: the sky slides a little the other way. */
  shift = 0;

  constructor(private canvas: HTMLCanvasElement, private shown: () => boolean) {
    this.ctx = canvas.getContext('2d', { alpha: false })!;
    this.sprites = TINT.map(([c]) => glow(c));
    new ResizeObserver(() => { this.size(); this.draw(performance.now()); }).observe(canvas);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) this.start(); });
  }

  /** Runs the sky; it stops itself when Home is hidden. */
  start() {
    this.size();
    if (this.still) { this.draw(performance.now()); return; }
    if (this.raf) return;
    const tick = (t: number) => {
      if (!this.shown() || document.hidden || !this.canvas.isConnected) { this.raf = 0; return; }
      this.raf = requestAnimationFrame(tick);
      if (t - this.last < 33) return;   // thirty frames a second is plenty for a sky this slow
      this.last = t; this.draw(t);
    };
    this.raf = requestAnimationFrame(tick);
  }

  /** Redraws once, for a sky that is standing still. */
  nudge() { if (this.still) this.draw(performance.now()); }

  private size() {
    const c = this.canvas, w = c.clientWidth, h = c.clientHeight; if (!w || !h) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    if (w === this.w && h === this.h && dpr === this.dpr) return;
    this.w = w; this.h = h; this.dpr = dpr;
    c.width = Math.round(w * dpr); c.height = Math.round(h * dpr);
    const R = Math.hypot(w, h) / 2 + 40;
    if (R > this.R * 1.02 || R < this.R * 0.6) { this.R = R; this.make(); }
  }

  /** Scatters the stars over a disc that covers the screen at any turn, thicker along the Milky Way. */
  private make() {
    const r = rng(144), R = this.R, n = Math.round((Math.PI * R * R) / 430);
    const bx = Math.cos(BAND), by = Math.sin(BAND);
    this.stars = TINT.map(() => []);
    const pick = () => { let u = r(); for (let i = 0; i < TINT.length; i++) { u -= TINT[i][1]; if (u <= 0) return i; } return 3; };
    for (let i = 0; i < n; i++) {
      let x = 0, y = 0;
      for (let tries = 0; tries < 8; tries++) {
        const a = r() * 2 * Math.PI, d = Math.sqrt(r()) * R; x = Math.cos(a) * d; y = Math.sin(a) * d;
        const off = (x * by - y * bx) / (R * 0.2);          // distance from the band, in band-widths
        if (r() < 0.3 + 0.7 * Math.exp(-off * off)) break;   // keep more of those near it
      }
      const b = Math.pow(r(), 7);                            // many faint, few bright
      this.stars[pick()].push({ x, y, b, s: 0.7 + b * 1.3, f: 0.6 + r() * 2.2, p: r() * 6.283 });
    }
    this.dust = milkyWay(r);
  }

  private draw(t: number) {
    const { ctx, w, h, R, dpr } = this; if (!w || !R) return;
    const sec = (t - this.t0) / 1000, a = this.still ? 0.4 : 0.4 + sec * TURN, c = Math.cos(a), s = Math.sin(a);
    const cx = w / 2, cy = h / 2 + this.shift;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalAlpha = 1; ctx.fillStyle = '#020306'; ctx.fillRect(0, 0, w, h);
    if (this.dust) {
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(a + BAND); ctx.globalAlpha = 0.26; ctx.globalCompositeOperation = 'lighter';
      ctx.drawImage(this.dust, -R, -R, 2 * R, 2 * R); ctx.restore();
    }
    for (let k = 0; k < TINT.length; k++) {
      ctx.fillStyle = `rgb(${TINT[k][0]})`;
      const sprite = this.sprites[k];
      for (const q of this.stars[k]) {
        const x = cx + q.x * c - q.y * s, y = cy + q.x * s + q.y * c;
        if (x < -16 || y < -16 || x > w + 16 || y > h + 16) continue;
        if (q.b > 0.72) {
          const tw = 0.8 + 0.2 * Math.sin(sec * q.f + q.p), rad = 3 + (q.b - 0.72) * 34;
          ctx.globalAlpha = (0.55 + q.b * 0.45) * tw;
          ctx.drawImage(sprite, x - rad, y - rad, rad * 2, rad * 2);
        } else {
          const tw = q.b > 0.2 ? 0.82 + 0.18 * Math.sin(sec * q.f + q.p) : 1;
          ctx.globalAlpha = (0.2 + q.b * 0.8) * tw;
          ctx.fillRect(x - q.s / 2, y - q.s / 2, q.s, q.s);
        }
      }
    }
    if (!this.still) this.streak(t);
    ctx.globalAlpha = 1;
  }

  /** A meteor, every so often: a short line that brightens and is gone. */
  private streak(t: number) {
    const { ctx, w, h } = this, now = t - this.t0;
    if (!this.meteor && now > this.nextMeteor) {
      const ang = 0.35 + Math.random() * 0.5, len = 140 + Math.random() * 160;
      this.meteor = { x: Math.random() * w * 0.8, y: Math.random() * h * 0.45, dx: Math.cos(ang) * len, dy: Math.sin(ang) * len, at: now, ms: 700 + Math.random() * 400 };
      this.nextMeteor = now + 14000 + Math.random() * 22000;
    }
    const m = this.meteor; if (!m) return;
    const k = (now - m.at) / m.ms; if (k >= 1) { this.meteor = null; return; }
    const hx = m.x + m.dx * k, hy = m.y + m.dy * k, tail = Math.min(k, 0.35), tx = hx - m.dx * tail, ty = hy - m.dy * tail;
    const g = ctx.createLinearGradient(tx, ty, hx, hy);
    g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, `rgba(255,255,255,${(Math.sin(k * Math.PI) * 0.8).toFixed(3)})`);
    ctx.globalAlpha = 1; ctx.strokeStyle = g; ctx.lineWidth = 1.2; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(hx, hy); ctx.stroke();
  }
}

/** A bright star: a hard core, a soft halo, and the faint cross a lens gives it. */
function glow(rgb: string): HTMLCanvasElement {
  const n = 96, c = document.createElement('canvas'); c.width = c.height = n;
  const g = c.getContext('2d')!, m = n / 2;
  const halo = g.createRadialGradient(m, m, 0, m, m, m);
  halo.addColorStop(0, 'rgba(255,255,255,1)'); halo.addColorStop(0.06, `rgba(${rgb},.95)`); halo.addColorStop(0.16, `rgba(${rgb},.28)`);
  halo.addColorStop(0.45, `rgba(${rgb},.05)`); halo.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = halo; g.fillRect(0, 0, n, n);
  for (const horizontal of [true, false]) {
    const sp = horizontal ? g.createLinearGradient(0, m, n, m) : g.createLinearGradient(m, 0, m, n);
    sp.addColorStop(0, `rgba(${rgb},0)`); sp.addColorStop(0.5, `rgba(${rgb},.4)`); sp.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = sp; if (horizontal) g.fillRect(0, m - 0.5, n, 1); else g.fillRect(m - 0.5, 0, 1, n);
  }
  return c;
}

/** The Milky Way's dust: layered noise in a band, lit blue-white with a warmer core and dark lanes through it. */
function milkyWay(r: () => number): HTMLCanvasElement {
  const n = 320, c = document.createElement('canvas'); c.width = c.height = n;
  const g = c.getContext('2d')!, img = g.createImageData(n, n), d = img.data;
  const G = 64, grid = new Float32Array(G * G); for (let i = 0; i < grid.length; i++) grid[i] = r();
  const at = (x: number, y: number) => grid[((y % G + G) % G) * G + ((x % G + G) % G)];
  const noise = (x: number, y: number) => {
    const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
    return (at(xi, yi) * (1 - u) + at(xi + 1, yi) * u) * (1 - v) + (at(xi, yi + 1) * (1 - u) + at(xi + 1, yi + 1) * u) * v;
  };
  const fbm = (x: number, y: number) => { let s = 0, a = 0.5; for (let o = 0; o < 5; o++) { s += a * noise(x, y); x *= 2.03; y *= 2.03; a *= 0.5; } return s; };
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const u = (x / n) * 2 - 1, v = (y / n) * 2 - 1, rad = Math.hypot(u, v);
    const band = Math.exp(-Math.pow(v / 0.2, 2)), wide = Math.exp(-Math.pow(v / 0.5, 2));
    const cloud = fbm(x / 34 + 3, y / 34 + 7), lanes = fbm(x / 20 + 40, y / 12 + 11);
    let k = band * Math.pow(cloud, 1.6) * 1.7 * (1 - Math.min(1, Math.max(0, (lanes - 0.5) * 3.2)) * band * 0.9) + wide * cloud * 0.12;
    k *= Math.max(0, 1 - Math.pow(rad, 6));           // fade to nothing at the rim of the disc
    const core = Math.exp(-(u * u) / 0.18) * band;    // warmer towards the middle of the band
    const i = (y * n + x) * 4;
    d[i] = (70 + 80 * core) * k; d[i + 1] = (84 + 46 * core) * k; d[i + 2] = (128 + 10 * core) * k; d[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  return c;
}
