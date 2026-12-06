// Home's centrepiece: the zodiac as it stands now, drawn in 2D so Home never needs the 3D library. A fine
// wheel of the twelve signs turns slowly, with the planets at their real longitudes and the major aspects
// between them as threads of light. Tapping a planet picks it: its threads brighten, the rest fall back,
// and Home writes a note about it.
import { geo, aspects, speed, type BodyId } from './ephemeris';
import { SIGNS, BODIES } from './correspondences';

export const WHEEL_BODIES: BodyId[] = ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto'];
const ASPECT_RGB: Record<number, string> = { 0: '255,255,255', 60: '127,224,210', 90: '255,122,89', 120: '142,230,164', 180: '255,122,89' };
const FONT = "'Noto Sans Symbols 2','Noto Sans Symbols','Segoe UI Symbol','Apple Symbols','DejaVu Sans',sans-serif";
/** One turn of the wheel takes this long. */
const TURN_MS = 40 * 60000;

interface Star { x: number; y: number; r: number; a: number; tw: number }
export interface WheelPlanet { id: BodyId; lon: number; retro: boolean }
interface Sky { at: number; planets: WheelPlanet[]; links: { a: number; b: number; rgb: string }[] }

export class SkyWheel {
  private canvas = document.createElement('canvas');
  private ctx = this.canvas.getContext('2d');
  private stars: Star[] = [];
  private sky: Sky | null = null;
  private raf = 0;
  private last = 0;
  private size = 0; private dpr = 1;
  private still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  private host: HTMLElement | null = null;
  private born = 0;
  private drawn: { x: number; y: number }[] = [];
  /** The planet picked by a tap, or null. */
  picked: BodyId | null = null;
  /** The accent colour planets are drawn in (the day's element). */
  accent = '255,214,107';
  onPick: (p: WheelPlanet | null) => void = () => {};

  constructor() {
    this.canvas.className = 'm-canvas';
    this.canvas.setAttribute('role', 'img');
    this.canvas.setAttribute('aria-label', 'The zodiac now, with the planets in their signs');
    window.addEventListener('resize', () => { if (this.visible()) this.measure(); });
    document.addEventListener('visibilitychange', () => { if (this.visible()) this.run(); });
    this.canvas.addEventListener('click', (e) => this.tap(e));
  }

  private visible() { return !!this.host && this.host.isConnected && !this.host.closest<HTMLElement>('.page')?.hidden && !document.hidden; }

  /** Puts the wheel into `host` (a square box on Home) and runs it while Home is showing. */
  mount(host: HTMLElement) {
    if (this.canvas.parentElement !== host) { host.prepend(this.canvas); this.born = performance.now(); }
    this.host = host;
    this.measure();
    this.run();
  }

  /** The planets as they stand, for notes. */
  planets(): WheelPlanet[] { return (this.sky ??= this.compute(new Date())).planets; }

  private run() { cancelAnimationFrame(this.raf); this.raf = requestAnimationFrame((t) => this.frame(t)); }

  private measure() {
    const size = Math.round(this.host?.clientWidth ?? 0), dpr = Math.min(2, window.devicePixelRatio || 1);
    if (!size || (size === this.size && dpr === this.dpr)) return;
    this.size = size; this.dpr = dpr;
    this.canvas.width = this.canvas.height = Math.round(size * dpr);
    this.canvas.style.width = this.canvas.style.height = `${size}px`;
    let seed = 11;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    this.stars = Array.from({ length: Math.round(size / 3) }, () => {
      const a = rnd() * Math.PI * 2, r = Math.sqrt(rnd()) * size * 0.5;
      return { x: size / 2 + Math.cos(a) * r, y: size / 2 + Math.sin(a) * r, r: rnd() < 0.08 ? 1.1 : 0.35 + rnd() * 0.5, a: 0.15 + rnd() * 0.45, tw: rnd() * Math.PI * 2 };
    });
    this.last = 0;
  }

  private compute(now: Date): Sky {
    const planets = WHEEL_BODIES.map((id) => ({ id, lon: geo(id, now).lon, retro: id !== 'sun' && id !== 'moon' && speed(id, now) < 0 }));
    const idx = new Map(WHEEL_BODIES.map((id, i) => [id, i]));
    const links = aspects(now)
      .filter((a) => !a.type.minor && idx.has(a.a) && idx.has(a.b) && ASPECT_RGB[a.type.angle])
      .map((a) => ({ a: idx.get(a.a)!, b: idx.get(a.b)!, rgb: ASPECT_RGB[a.type.angle] }));
    return { at: now.getTime(), planets, links };
  }

  private tap(e: MouseEvent) {
    const r = this.canvas.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    let best = -1, bd = 26 * 26;
    this.drawn.forEach((p, i) => { const d = (p.x - x) ** 2 + (p.y - y) ** 2; if (d < bd) { bd = d; best = i; } });
    const p = best >= 0 ? this.sky!.planets[best] : null;
    this.picked = p && p.id !== this.picked ? p.id : null;
    this.onPick(this.picked ? p : null);
    if (this.still) this.draw(performance.now(), Date.now());
  }

  private frame(t: number) {
    if (!this.visible()) return; // stops itself; mount() or a return to the tab runs it again
    this.raf = this.still ? 0 : requestAnimationFrame((u) => this.frame(u));
    if (!this.still && t - this.last < 33) return; // about 30 frames a second is plenty for something this slow
    this.last = t;
    const now = Date.now();
    if (!this.sky || now - this.sky.at > 60000) this.sky = this.compute(new Date(now));
    this.draw(t, now);
  }

  private draw(t: number, now: number) {
    const c = this.ctx, sky = this.sky; if (!c || !sky || !this.size) return;
    const S = this.size, cx = S / 2, cy = S / 2, R = S * 0.47;
    c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    c.clearRect(0, 0, S, S);
    const fade = this.still ? 1 : Math.min(1, (t - this.born) / 1600); // the wheel draws itself in
    const ease = 1 - (1 - fade) ** 3;

    for (const s of this.stars) {
      c.globalAlpha = this.still ? s.a : s.a * (0.65 + 0.35 * Math.sin(t / 1500 + s.tw));
      c.fillStyle = '#fff'; c.beginPath(); c.arc(s.x, s.y, s.r, 0, Math.PI * 2); c.fill();
    }

    const rot = this.still ? 0 : ((now % TURN_MS) / TURN_MS) * Math.PI * 2;
    // Aries on the left and the signs running anticlockwise, as on a chart
    const ang = (lon: number) => Math.PI - (lon * Math.PI) / 180 - rot;
    const at = (lon: number, r: number) => [cx + Math.cos(ang(lon)) * r, cy - Math.sin(ang(lon)) * r] as const;
    const sweep = ease * Math.PI * 2;
    const arc = (r: number) => { c.beginPath(); c.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + sweep); c.stroke(); };

    c.globalAlpha = 1; c.lineWidth = 1;
    c.strokeStyle = 'rgba(255,255,255,0.32)'; arc(R); arc(R * 0.84);
    c.strokeStyle = 'rgba(255,255,255,0.1)'; arc(R * 0.58);
    c.strokeStyle = 'rgba(255,255,255,0.22)';
    c.beginPath();
    for (let d = 0; d < 360; d += 2) {
      const len = d % 30 === 0 ? 0.84 : d % 10 === 0 ? 0.965 : 0.982;
      const [x1, y1] = at(d, R); const [x2, y2] = at(d, R * len); c.moveTo(x1, y1); c.lineTo(x2, y2);
    }
    c.globalAlpha = ease; c.stroke();
    c.fillStyle = 'rgba(255,255,255,0.55)'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = `${Math.round(R * 0.075)}px ${FONT}`;
    SIGNS.forEach((s, i) => { const [x, y] = at(i * 30 + 15, R * 0.915); c.fillText(s.glyph.replace('︎', ''), x, y); });

    const pick = this.picked ? WHEEL_BODIES.indexOf(this.picked) : -1;
    const pos = sky.planets.map((p) => at(p.lon, R * 0.58));
    this.drawn = pos.map(([x, y]) => ({ x, y }));
    for (const l of sky.links) {
      const on = pick < 0 || l.a === pick || l.b === pick;
      c.globalAlpha = ease * (pick < 0 ? 0.4 : on ? 0.9 : 0.06); c.strokeStyle = `rgb(${l.rgb})`; c.lineWidth = on && pick >= 0 ? 1.5 : 1;
      c.beginPath(); c.moveTo(pos[l.a][0], pos[l.a][1]); c.lineTo(pos[l.b][0], pos[l.b][1]); c.stroke();
    }
    c.lineWidth = 1;
    c.font = `${Math.round(R * 0.068)}px ${FONT}`;
    sky.planets.forEach((p, i) => {
      const [x, y] = pos[i], big = p.id === 'sun' || p.id === 'moon', on = pick < 0 || pick === i;
      const pulse = this.still ? 1 : 0.85 + 0.15 * Math.sin(t / 900 + i);
      c.globalAlpha = ease * (on ? 1 : 0.35);
      const g = c.createRadialGradient(x, y, 0, x, y, big ? 15 : 10);
      g.addColorStop(0, `rgba(${this.accent},0.9)`); g.addColorStop(1, `rgba(${this.accent},0)`);
      c.fillStyle = g; c.beginPath(); c.arc(x, y, (big ? 15 : 10) * pulse, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#fff'; c.beginPath(); c.arc(x, y, big ? 2.8 : 2, 0, Math.PI * 2); c.fill();
      if (pick === i) { c.strokeStyle = `rgba(${this.accent},1)`; c.beginPath(); c.arc(x, y, 9, 0, Math.PI * 2); c.stroke(); }
      const [gx, gy] = at(p.lon, R * 0.71);
      c.fillStyle = '#fff'; c.globalAlpha = ease * (on ? 0.9 : 0.3);
      c.fillText(BODIES[p.id].glyph.replace('︎', ''), gx, gy);
    });
    c.globalAlpha = 1;
  }
}
