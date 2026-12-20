// What is happening to each planet on Home's tiles: the one thing worth a line under it (a station, a change of sign
// or an exact aspect coming up), and, when a chart is saved, the house it is passing through and the closest touch it
// is making to one of your own planets. Kept apart from home.ts so it can be tested on its own.
import { geo, speed, ASPECT_TYPES, type BodyId } from './ephemeris';
import { SIGNS, BODIES } from './correspondences';
import { houseOf, type Chart } from './natal';
import { eclipseWeek, eclipseName, eclipseGlyph } from './eclipses';

const H = 3600e3, DAY = 24 * H;
const MAJOR = ASPECT_TYPES.filter((a) => !a.minor);
/** each aspect as it is said of two planets: Mars trine Venus, the Sun conjunct Saturn */
const VERB: Record<string, string> = { Conjunction: 'conjunct', Sextile: 'sextile', Square: 'square', Trine: 'trine', Opposition: 'opposite' };
const norm = (x: number) => ((x % 360) + 360) % 360;
/** separation of two longitudes, 0 to 180 */
const sep = (a: number, b: number) => { const d = norm(a - b); return d > 180 ? 360 - d : d; };
const signIx = (lon: number) => Math.floor(norm(lon) / 30);
/** Longitudes asked for again and again while the tiles are worked out are remembered for that one pass. */
const memo = new Map<string, number>();
const lonAt = (b: BodyId, t: number) => { const k = `${b}@${t}`; let v = memo.get(k); if (v === undefined) { v = geo(b, new Date(t)).lon; memo.set(k, v); } return v; };

export interface TileNote {
  /** a few characters for the tile: "→ ♑ 2d", "D Tue" (turns direct), "℞ Sun", "△ ♀ 5h" */
  short: string;
  /** the same in words, for the tile's label */
  long: string;
  at: number;
  kind: 'station' | 'ingress' | 'aspect' | 'eclipse';
}

/** "in 5h", "today", "tmrw", "Tue", "in 9d": how soon, short enough for a tile. */
export function soon(at: number, now: number): string {
  const ms = at - now;
  if (ms < 12 * H) return `${Math.max(1, Math.round(ms / H))}h`;
  const a = new Date(at), n = new Date(now), days = Math.round((new Date(a.getFullYear(), a.getMonth(), a.getDate()).getTime() - new Date(n.getFullYear(), n.getMonth(), n.getDate()).getTime()) / DAY);
  if (days <= 0) return 'today';
  if (days === 1) return 'tmrw';
  if (days < 7) return a.toLocaleDateString(undefined, { weekday: 'short' });
  return `${days}d`;
}
// "Wed" ends in a d too, so the counts are matched as numbers
export const soonWords = (at: number, now: number) => { const s = soon(at, now); return /^\d+h$/.test(s) ? `in ${s.replace('h', ' hours')}`.replace('in 1 hours', 'within the hour') : s === 'tmrw' ? 'tomorrow' : /^\d+d$/.test(s) ? `in ${s.replace('d', ' days')}` : s === 'today' ? 'today' : `on ${s}`; };

/** Bisect for the moment f changes from its value at a to its value at b. */
function edge(f: (t: number) => number | boolean, a: number, b: number): number {
  const fa = f(a);
  for (let i = 0; i < 24 && b - a > 60e3; i++) { const m = (a + b) / 2; if (f(m) === fa) a = m; else b = m; }
  return b;
}

/** The next station (turning retrograde or direct) within `days`, for the bodies that have them. */
export function nextStation(b: BodyId, now: Date, days: number): { at: number; toRetro: boolean } | null {
  if (b === 'sun' || b === 'moon') return null;
  const t0 = now.getTime(), rx = (t: number) => speed(b, new Date(t)) < 0, r0 = rx(t0);
  for (let d = 1; d <= days; d++) {
    const t = t0 + d * DAY;
    if (rx(t) !== r0) return { at: edge(rx, t - DAY, t), toRetro: !r0 };
  }
  return null;
}

/** The next change of sign within `ms`. */
export function nextIngress(b: BodyId, now: Date, ms: number): { at: number; sign: number } | null {
  const t0 = now.getTime(), step = b === 'moon' ? 2 * H : DAY, ix = (t: number) => signIx(lonAt(b, t)), s0 = ix(t0);
  for (let t = t0 + step; t <= t0 + ms + step; t += step) {
    if (ix(t) !== s0) { const at = edge(ix, t - step, t); return at <= t0 + ms ? { at, sign: ix(at + 60e3) } : null; }
  }
  return null;
}

/** Major aspects between two bodies that come exact within `ms`. */
export function nextExact(a: BodyId, b: BodyId, now: Date, ms: number): { at: number; glyph: string; name: string } | null {
  const t0 = now.getTime(), steps = 8, dt = ms / steps;
  const off = (t: number, ang: number) => sep(lonAt(a, t), lonAt(b, t)) - ang;
  let best: { at: number; glyph: string; name: string } | null = null;
  for (const A of MAJOR) {
    if (Math.abs(off(t0, A.angle)) > 15) continue;
    for (let i = 0; i < steps; i++) {
      const ta = t0 + i * dt, tb = ta + dt, fa = off(ta, A.angle), fb = off(tb, A.angle);
      let at = 0;
      if (A.angle === 0 || A.angle === 180) {
        // a conjunction or opposition only touches 0° or 180°: find where the separation stops closing in on it
        const closing = (t: number) => Math.abs(off(t + 60e3, A.angle)) < Math.abs(off(t, A.angle));
        if (closing(ta) && !closing(tb)) { at = edge(closing, ta, tb); if (Math.abs(off(at, A.angle)) > 0.05) at = 0; }
      } else if (Math.sign(fa) !== Math.sign(fb)) at = edge((t) => off(t, A.angle) > 0, ta, tb);
      if (at) { if (!best || at < best.at) best = { at, glyph: A.glyph, name: VERB[A.name] ?? A.name.toLowerCase() }; break; }
    }
  }
  return best;
}

const WINDOW: Partial<Record<BodyId, number>> = { moon: 1.5 * DAY, sun: 4 * DAY, mercury: 4 * DAY, venus: 4 * DAY, mars: 7 * DAY };

/** The notes for a set of tiles at one moment. `others` are the bodies exact aspects are looked for with (the bodies
 *  themselves unless given: Chiron and the Nodes are matched with the ten planets). */
export function tileNotes(bodies: BodyId[], now: Date, others: BodyId[] = bodies): Map<BodyId, TileNote> {
  memo.clear();
  const out = new Map<BodyId, TileNote>();
  for (const b of bodies) { const n = tileNote(b, now, others); if (n) out.set(b, n); }
  memo.clear();
  return out;
}

/** the bodies an eclipse is made of: the Sun, the Moon and the Nodes they meet at */
const ECLIPSED = new Set<BodyId>(['sun', 'moon', 'node', 'snode']);

/** The one note worth showing under a planet's tile, or null. `others` are the bodies its exact aspects are looked for with. */
export function tileNote(b: BodyId, now: Date, others: BodyId[]): TileNote | null {
  const t = now.getTime();
  // in the week before an eclipse, and on its day, the bodies it is made of say so first
  if (ECLIPSED.has(b)) {
    const e = eclipseWeek(now);
    if (e) {
      const passed = e.at <= t, sign = SIGNS[signIx(e.lon)];
      return { kind: 'eclipse', at: e.at, short: `${eclipseGlyph(e)} ${e.solar ? 'Solar' : 'Lunar'} ${passed ? 'today' : soon(e.at, t)}`,
        long: `${eclipseName(e).replace(/^./, (c) => c.toLowerCase())} in ${sign.name} ${passed ? 'today' : soonWords(e.at, t)}` };
    }
  }
  // the Nodes move backward on average; the true Node's brief turns forward are left out as noise
  const st = b === 'node' || b === 'snode' ? null : nextStation(b, now, 7);
  if (st) return { kind: 'station', at: st.at, short: `${st.toRetro ? '℞' : 'D'} ${soon(st.at, t)}`, long: `turns ${st.toRetro ? 'retrograde' : 'direct'} ${soonWords(st.at, t)}` };
  const ing = nextIngress(b, now, WINDOW[b] ?? 14 * DAY);
  if (ing && ing.at - t < 3 * DAY) return { kind: 'ingress', at: ing.at, short: `→ ${SIGNS[ing.sign].glyph} ${soon(ing.at, t)}`, long: `enters ${SIGNS[ing.sign].name} ${soonWords(ing.at, t)}` };
  if (b !== 'moon') {
    let best: (ReturnType<typeof nextExact> & { o: BodyId }) | null = null;
    for (const o of others) {
      if (o === b || o === 'moon') continue;
      const x = nextExact(b, o, now, DAY);
      if (x && (!best || x.at < best.at)) best = { ...x, o };
    }
    if (best) return { kind: 'aspect', at: best.at, short: `${best.glyph} ${BODIES[best.o].glyph} ${soon(best.at, t)}`, long: `${best.name} ${BODIES[best.o].name}, exact ${soonWords(best.at, t)}` };
  }
  if (ing) return { kind: 'ingress', at: ing.at, short: `→ ${SIGNS[ing.sign].glyph} ${soon(ing.at, t)}`, long: `enters ${SIGNS[ing.sign].name} ${soonWords(ing.at, t)}` };
  return null;
}

export interface TileMine {
  /** the house of your chart it is passing through, when your birth time is known */
  house: number | null;
  /** its closest major aspect to one of your planets, within a degree */
  touch: { point: BodyId; glyph: string; name: string; orb: number } | null;
}

/** Where a planet now falls in your chart. */
export function tileMine(lon: number, chart: Chart): TileMine {
  const house = chart.cusps ? houseOf(lon, chart.cusps) : null;
  let touch: TileMine['touch'] = null;
  for (const p of chart.placements) {
    for (const A of MAJOR) {
      const orb = Math.abs(sep(lon, p.lon) - A.angle);
      if (orb <= 1 && (!touch || orb < touch.orb)) touch = { point: p.id, glyph: A.glyph, name: VERB[A.name] ?? A.name.toLowerCase(), orb };
    }
  }
  return { house, touch };
}
