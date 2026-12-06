// Home's backdrop: the zodiac as it stands now, drawn in 2D so Home never needs the 3D library. A faint
// wheel of the twelve signs turns slowly behind the page, with the planets at their real longitudes and
// the major aspects between them as threads of light, over a field of gently twinkling stars.
import { geo, aspects, type BodyId } from './ephemeris';
import { SIGNS, BODIES } from './correspondences';

const SHOWN: BodyId[] = ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto'];
const ASPECT_RGB: Record<number, string> = { 0: '243,223,174', 60: '127,224,210', 90: '255,155,125', 120: '142,230,164', 180: '255,155,125' };
const FONT = "'Noto Sans Symbols 2','Noto Sans Symbols','Segoe UI Symbol','Apple Symbols','DejaVu Sans',sans-serif";
/** One turn of the wheel takes this long. */
const TURN_MS = 40 * 60000;

interface Star { x: number; y: number; r: number; a: number; tw: number }
interface Sky { at: number; planets: { id: BodyId; lon: number }[]; links: { a: number; b: number; rgb: string }[] }

export class Backdrop {
  private canvas = document.createElement('canvas');
  private ctx = this.canvas.getContext('2d');
  private stars: Star[] = [];
  private sky: Sky | null = null;
  private raf = 0;
  private last = 0;
  private w = 0; private h = 0; private dpr = 1;
  private still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  private section: HTMLElement | null = null;
  private born = 0;

  constructor() {
    this.canvas.className = 'h-backdrop';
    this.canvas.setAttribute('aria-hidden', 'true');
    window.addEventListener('resize', () => { if (this.section && !this.section.hidden) this.size(); });
    document.addEventListener('visibilitychange', () => { if (!document.hidden && this.section && !this.section.hidden) this.start(this.section); });
  }

  /** Puts the backdrop into Home's section and runs it while Home is showing. */
  start(section: HTMLElement) {
    this.section = section;
    if (this.canvas.parentElement !== section) { section.prepend(this.canvas); this.born = performance.now(); }
    this.size();
    cancelAnimationFrame(this.raf);
    this.raf = requestAnimationFrame((t) => this.frame(t));
  }

  private size() {
    const w = window.innerWidth, h = window.innerHeight, dpr = Math.min(2, window.devicePixelRatio || 1);
    if (w === this.w && h === this.h && dpr === this.dpr) return;
    this.w = w; this.h = h; this.dpr = dpr;
    this.canvas.width = Math.round(w * dpr); this.canvas.height = Math.round(h * dpr);
    // the same stars each time, scattered by a small fixed-seed generator
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const n = Math.round((w * h) / 4200);
    this.stars = Array.from({ length: n }, () => ({ x: rnd() * w, y: rnd() * h, r: rnd() < 0.08 ? 1.3 : 0.4 + rnd() * 0.6, a: 0.25 + rnd() * 0.6, tw: rnd() * Math.PI * 2 }));
  }

  private compute(now: Date): Sky {
    const planets = SHOWN.map((id) => ({ id, lon: geo(id, now).lon }));
    const idx = new Map(SHOWN.map((id, i) => [id, i]));
    const links = aspects(now)
      .filter((a) => !a.type.minor && idx.has(a.a) && idx.has(a.b) && ASPECT_RGB[a.type.angle])
      .map((a) => ({ a: idx.get(a.a)!, b: idx.get(a.b)!, rgb: ASPECT_RGB[a.type.angle] }));
    return { at: now.getTime(), planets, links };
  }

  private frame(t: number) {
    const sec = this.section;
    if (!sec || sec.hidden || document.hidden) return; // stops itself; start() runs it again
    this.raf = this.still ? 0 : requestAnimationFrame((u) => this.frame(u));
    if (!this.still && t - this.last < 33) return; // about 30 frames a second is plenty for something this slow
    this.last = t;
    const now = Date.now();
    if (!this.sky || now - this.sky.at > 60000) this.sky = this.compute(new Date(now));
    this.draw(t, now);
  }

  private draw(t: number, now: number) {
    const c = this.ctx; if (!c) return;
    const { w, h, dpr } = this, sky = this.sky!;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.clearRect(0, 0, w, h);
    const fade = this.still ? 1 : Math.min(1, (t - this.born) / 1800); // the wheel draws itself in

    for (const s of this.stars) {
      const a = this.still ? s.a : s.a * (0.7 + 0.3 * Math.sin(t / 1400 + s.tw));
      c.globalAlpha = a; c.fillStyle = '#fff';
      c.beginPath(); c.arc(s.x, s.y, s.r, 0, Math.PI * 2); c.fill();
    }

    const cx = w / 2, cy = w < 700 ? 205 : Math.min(h * 0.3, 250), R = w < 700 ? w * 0.47 : Math.min(w, h) * 0.34;
    const rot = this.still ? 0 : ((now % TURN_MS) / TURN_MS) * Math.PI * 2;
    // longitude 0° (Aries) on the left, signs running anticlockwise, as on a chart
    const ang = (lon: number) => Math.PI - (lon * Math.PI) / 180 - rot;
    const at = (lon: number, r: number) => [cx + Math.cos(ang(lon)) * r, cy - Math.sin(ang(lon)) * r] as const;

    c.globalAlpha = 0.5 * fade;
    c.strokeStyle = 'rgba(243,223,174,0.35)'; c.lineWidth = 1;
    for (const r of [R, R * 0.86]) { c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2); c.stroke(); }
    c.strokeStyle = 'rgba(243,223,174,0.12)';
    c.beginPath(); c.arc(cx, cy, R * 0.6, 0, Math.PI * 2); c.stroke();
    // degree ticks: every 5°, longer every 10°
    c.strokeStyle = 'rgba(243,223,174,0.25)';
    c.beginPath();
    for (let d = 0; d < 360; d += 5) { const [x1, y1] = at(d, R); const [x2, y2] = at(d, R * (d % 10 ? 0.985 : 0.97)); c.moveTo(x1, y1); c.lineTo(x2, y2); }
    c.stroke();
    // sign boundaries and glyphs
    c.strokeStyle = 'rgba(243,223,174,0.3)';
    c.beginPath();
    for (let i = 0; i < 12; i++) { const [x1, y1] = at(i * 30, R); const [x2, y2] = at(i * 30, R * 0.86); c.moveTo(x1, y1); c.lineTo(x2, y2); }
    c.stroke();
    c.fillStyle = 'rgba(243,223,174,0.75)'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = `${Math.round(R * 0.06)}px ${FONT}`;
    SIGNS.forEach((s, i) => { const [x, y] = at(i * 30 + 15, R * 0.93); c.fillText(s.glyph.replace('︎', ''), x, y); });

    // aspects as threads between the planets
    const pos = sky.planets.map((p) => at(p.lon, R * 0.6));
    c.lineWidth = 1;
    for (const l of sky.links) {
      c.globalAlpha = 0.28 * fade; c.strokeStyle = `rgb(${l.rgb})`;
      c.beginPath(); c.moveTo(pos[l.a][0], pos[l.a][1]); c.lineTo(pos[l.b][0], pos[l.b][1]); c.stroke();
    }
    // planets: a glowing point on the inner ring and the glyph just outside it
    c.font = `${Math.round(R * 0.05)}px ${FONT}`;
    sky.planets.forEach((p, i) => {
      const [x, y] = pos[i], big = p.id === 'sun' || p.id === 'moon';
      const pulse = this.still ? 1 : 0.85 + 0.15 * Math.sin(t / 900 + i);
      c.globalAlpha = 0.9 * fade;
      const g = c.createRadialGradient(x, y, 0, x, y, big ? 14 : 9);
      g.addColorStop(0, p.id === 'sun' ? 'rgba(255,214,120,1)' : 'rgba(246,239,217,1)'); g.addColorStop(1, 'rgba(246,239,217,0)');
      c.fillStyle = g; c.beginPath(); c.arc(x, y, (big ? 14 : 9) * pulse, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#fff'; c.beginPath(); c.arc(x, y, big ? 2.6 : 1.8, 0, Math.PI * 2); c.fill();
      const [gx, gy] = at(p.lon, R * 0.72);
      c.globalAlpha = 0.7 * fade; c.fillStyle = 'rgba(246,239,217,1)';
      c.fillText(BODIES[p.id].glyph.replace('︎', ''), gx, gy);
    });
    // a soft shade over the middle of the wheel, so the greeting in front of it stays easy to read
    c.globalAlpha = fade;
    const v = c.createRadialGradient(cx, cy + R * 0.12, 0, cx, cy + R * 0.12, R * 0.62);
    v.addColorStop(0, 'rgba(4,6,12,0.55)'); v.addColorStop(1, 'rgba(4,6,12,0)');
    c.fillStyle = v; c.beginPath(); c.arc(cx, cy + R * 0.12, R * 0.62, 0, Math.PI * 2); c.fill();
    c.globalAlpha = 1;
  }
}
