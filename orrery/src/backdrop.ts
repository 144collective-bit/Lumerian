// Home's centrepiece: the zodiac as it stands now, drawn in 2D so Home never needs the 3D library. A fine
// wheel of the twelve signs turns slowly, with the planets at their real longitudes and the major aspects
// between them as threads of light. Tapping a planet picks it: its threads brighten, the rest fall back,
// and Home writes a note about it. With a chart, the planets as they stood at birth sit on an inner ring,
// and the transits touching them are drawn across to it.
import { geo, aspects, speed, type BodyId } from './ephemeris';
import { SIGNS, BODIES } from './correspondences';

export const WHEEL_BODIES: BodyId[] = ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto'];
const ASPECT_RGB: Record<number, string> = { 0: '255,255,255', 60: '127,224,210', 90: '255,122,89', 120: '142,230,164', 180: '255,122,89' };
const FONT = "'Noto Sans Symbols 2','Noto Sans Symbols','Segoe UI Symbol','Apple Symbols','DejaVu Sans',sans-serif";
/** One turn of the wheel takes this long. */
const TURN_MS = 40 * 60000;

interface Star { x: number; y: number; r: number; a: number; tw: number }
export interface WheelPlanet { id: BodyId; lon: number; retro: boolean }
export interface NatalPoint { id: BodyId; lon: number }
/** A transiting planet (index t) in aspect to a natal one (index n). */
export interface Contact { t: number; n: number; angle: number; orb: number; rgb: string }
interface Sky { at: number; planets: WheelPlanet[]; links: { a: number; b: number; rgb: string }[]; cross: Contact[] }
/** Transits are drawn to the natal ring within this many degrees. */
const CROSS_ORB = 3;
const sep = (x: number, y: number) => { const d = (((x - y) % 360) + 360) % 360; return d > 180 ? 360 - d : d; };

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
  private drawn: { x: number; y: number; key: string }[] = [];
  private natalPts: NatalPoint[] = [];
  private asc: number | null = null;
  private cusps: number[] | null = null;
  /** The planet picked by a tap: a transiting planet's id, or "n:" and the id for one in the chart; or null. */
  picked: string | null = null;
  /** The accent colour planets are drawn in (the day's element). */
  accent = '255,214,107';
  onPick: (key: string | null) => void = () => {};

  /** The chart's planets for the inner ring (empty for none), and its Ascendant if the birth time is known. */
  setNatal(points: NatalPoint[], asc: number | null, cusps: number[] | null = null) {
    const same = points.length === this.natalPts.length && points.every((p, i) => p.id === this.natalPts[i].id && p.lon === this.natalPts[i].lon) && asc === this.asc && (cusps?.[0] ?? null) === (this.cusps?.[0] ?? null);
    if (same) return;
    this.natalPts = points; this.asc = asc; this.cusps = cusps; this.sky = null;
    if (this.picked?.startsWith('n:') && !points.some((p) => 'n:' + p.id === this.picked)) this.picked = null;
  }
  natal(): NatalPoint[] { return this.natalPts; }
  /** Transits to the chart within a few degrees, tightest first. */
  contacts(): Contact[] { return (this.sky ??= this.compute(new Date())).cross; }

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

  /** A still picture of the wheel as it stands now, `size` pixels across, for sharing. */
  static still(size: number, accent: string, natal: NatalPoint[], asc: number | null, cusps: number[] | null): HTMLCanvasElement {
    const w = new SkyWheel();
    w.still = true; w.accent = accent; w.setNatal(natal, asc, cusps);
    w.host = { clientWidth: size } as HTMLElement; // measured, never mounted
    w.measure(); w.sky = w.compute(new Date()); w.draw(0, Date.now());
    w.host = null;
    return w.canvas;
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
    const cross: Contact[] = [];
    planets.forEach((p, t) => this.natalPts.forEach((q, n) => {
      const s = sep(p.lon, q.lon);
      for (const angle of [0, 60, 90, 120, 180]) { const orb = Math.abs(s - angle); if (orb <= CROSS_ORB) { cross.push({ t, n, angle, orb, rgb: ASPECT_RGB[angle] }); break; } }
    }));
    cross.sort((a, b) => a.orb - b.orb);
    return { at: now.getTime(), planets, links, cross };
  }

  private tap(e: MouseEvent) {
    const r = this.canvas.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    let best: string | null = null, bd = 24 * 24;
    this.drawn.forEach((p) => { const d = (p.x - x) ** 2 + (p.y - y) ** 2; if (d < bd) { bd = d; best = p.key; } });
    this.picked = best && best !== this.picked ? best : null;
    this.onPick(this.picked);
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
    const nat = this.natalPts.length > 0, NR = R * 0.4;
    if (nat) { c.setLineDash([2, 4]); c.strokeStyle = 'rgba(255,255,255,0.22)'; arc(NR); c.setLineDash([]); }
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

    const natPick = this.picked?.startsWith('n:') ? this.natalPts.findIndex((q) => 'n:' + q.id === this.picked) : -1;
    const pick = this.picked && natPick < 0 ? WHEEL_BODIES.indexOf(this.picked as BodyId) : -1;
    const any = pick >= 0 || natPick >= 0;
    const pos = sky.planets.map((p) => at(p.lon, R * 0.58));
    const npos = this.natalPts.map((q) => at(q.lon, NR));
    this.drawn = [...pos.map(([x, y], i) => ({ x, y, key: sky.planets[i].id as string })), ...npos.map(([x, y], i) => ({ x, y, key: 'n:' + this.natalPts[i].id }))];
    // the houses: faint spokes from the natal ring out to the zodiac, the four angles a little stronger,
    // and each house's number between its cusps, just outside the natal ring
    if (nat && this.cusps) {
      const cu = this.cusps, small = `500 ${Math.max(8, Math.round(R * 0.04))}px Inter, system-ui, sans-serif`;
      cu.forEach((lon, i) => {
        const angle = i % 3 === 0;
        const [x1, y1] = at(lon, NR), [x2, y2] = at(lon, R * 0.84);
        c.globalAlpha = ease * (angle ? 0.22 : 0.09); c.strokeStyle = '#fff';
        c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
        const next = cu[(i + 1) % 12], span = ((next - lon) % 360 + 360) % 360;
        const [nx, ny] = at(lon + span / 2, R * 0.47);
        c.globalAlpha = ease * 0.32; c.fillStyle = '#fff'; c.font = small; c.fillText(String(i + 1), nx, ny);
      });
      if (cu[9] !== undefined) {
        const [mx, my] = at(cu[9], R * 0.785);
        c.globalAlpha = ease * 0.6; c.fillStyle = '#fff'; c.font = `600 ${Math.max(9, Math.round(R * 0.045))}px Inter, system-ui, sans-serif`;
        c.fillText('MC', mx, my);
      }
    }
    // the Ascendant: a line across from the natal ring to the zodiac, as the horizon at birth
    if (nat && this.asc !== null) {
      const [x1, y1] = at(this.asc, NR), [x2, y2] = at(this.asc, R * 0.73), [lx, ly] = at(this.asc, R * 0.785);
      c.globalAlpha = ease * 0.5; c.strokeStyle = `rgba(${this.accent},1)`; c.setLineDash([3, 3]);
      c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); c.setLineDash([]);
      c.globalAlpha = ease * 0.8; c.fillStyle = `rgb(${this.accent})`; c.font = `600 ${Math.max(9, Math.round(R * 0.045))}px Inter, system-ui, sans-serif`;
      c.fillText('AC', lx, ly);
    }
    for (const l of sky.links) {
      const on = !any || l.a === pick || l.b === pick;
      c.globalAlpha = ease * (!any ? (nat ? 0.18 : 0.4) : on && pick >= 0 ? 0.9 : 0.05); c.strokeStyle = `rgb(${l.rgb})`; c.lineWidth = on && pick >= 0 ? 1.5 : 1;
      c.beginPath(); c.moveTo(pos[l.a][0], pos[l.a][1]); c.lineTo(pos[l.b][0], pos[l.b][1]); c.stroke();
    }
    // transits to the chart: the tightest show faintly; a pick on either ring lights its own
    for (const k of sky.cross) {
      const on = k.t === pick || k.n === natPick;
      if (!on && (any || k.orb > 1)) continue;
      c.globalAlpha = ease * (on ? 0.95 : 0.45); c.strokeStyle = `rgb(${k.rgb})`; c.lineWidth = on ? 1.5 : 1;
      if (!on) c.setLineDash([3, 3]);
      c.beginPath(); c.moveTo(pos[k.t][0], pos[k.t][1]); c.lineTo(npos[k.n][0], npos[k.n][1]); c.stroke(); c.setLineDash([]);
    }
    c.lineWidth = 1;
    // the natal ring: hollow points, with their glyphs inside it
    c.font = `${Math.round(R * 0.055)}px ${FONT}`;
    this.natalPts.forEach((q, i) => {
      const [x, y] = npos[i], mine = natPick === i, lit = !any || mine || sky.cross.some((k) => k.n === i && k.t === pick);
      c.globalAlpha = ease * (lit ? 0.95 : 0.3);
      c.strokeStyle = mine ? `rgb(${this.accent})` : 'rgba(255,255,255,0.85)'; c.fillStyle = '#000';
      c.beginPath(); c.arc(x, y, mine ? 4.5 : 3, 0, Math.PI * 2); c.fill(); c.stroke();
      if (mine) { c.beginPath(); c.arc(x, y, 9, 0, Math.PI * 2); c.stroke(); }
      const [gx, gy] = at(q.lon, NR * 0.76);
      c.fillStyle = mine ? `rgb(${this.accent})` : 'rgba(255,255,255,0.7)'; c.globalAlpha = ease * (lit ? 0.85 : 0.25);
      c.fillText(BODIES[q.id].glyph.replace('︎', ''), gx, gy);
    });
    c.font = `${Math.round(R * 0.068)}px ${FONT}`;
    sky.planets.forEach((p, i) => {
      const [x, y] = pos[i], big = p.id === 'sun' || p.id === 'moon', on = !any || pick === i || sky.cross.some((k) => k.t === i && k.n === natPick);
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
