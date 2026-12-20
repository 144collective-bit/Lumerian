// Heavier searches (calendar, transit timeline, look-ahead). These run in a web worker
// so the 3D scene never stutters; everything here takes and returns plain numbers.
import * as A from 'astronomy-engine';
import { geo, speed, norm360, nextIngress, nextStation, voidOfCourse, astro, ayanamsa, ASPECT_TYPES, PERIOD_DAYS, type BodyId } from './ephemeris';
import { BODIES, SIGNS } from './correspondences';
import { lunar, retroSpans, personal, transitSpans, sunDays, goodTimes } from './cal/astro';

const DAY = 86400000;
const wrap180 = (x: number) => { x = norm360(x); return x > 180 ? x - 360 : x; };
const SIGNED_TARGETS = [0, 60, -60, 90, -90, 120, -120, 180];
const typeOf = (angle: number) => ASPECT_TYPES.find((a) => a.angle === Math.abs(angle))!;

export type EventKind = 'ingress' | 'station' | 'lunation' | 'eclipse' | 'aspect';
export interface SkyEvent { t: number; kind: EventKind; glyphs: string; text: string; body?: BodyId; color?: number }

const CAL_BODIES: BodyId[] = ['sun', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto', 'chiron'];
const ASPECT_BODIES: BodyId[] = ['sun', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto'];

/** Times in [from, from+days] when the angle between two moving or fixed points is exactly an aspect. */
function crossings(lonA: (t: number) => number, lonB: (t: number) => number, from: number, days: number, stepDays = 1): { t: number; angle: number }[] {
  const out: { t: number; angle: number }[] = [];
  const d = (t: number) => wrap180(lonA(t) - lonB(t));
  const n = Math.ceil(days / stepDays);
  let d0 = d(from);
  for (let k = 1; k <= n; k++) {
    const t0 = from + (k - 1) * stepDays * DAY, t1 = from + k * stepDays * DAY, d1 = d(t1);
    for (const T of SIGNED_TARGETS) {
      const g0 = wrap180(d0 - T), g1 = wrap180(d1 - T);
      if (g0 === 0 || g0 * g1 > 0 || Math.abs(g0) > 25 || Math.abs(g1) > 25) continue;
      let a = t0, b = t1, ga = g0;
      for (let i = 0; i < 22; i++) { const m = (a + b) / 2, gm = wrap180(d(m) - T); if (ga * gm <= 0) b = m; else { a = m; ga = gm; } }
      out.push({ t: (a + b) / 2, angle: T });
    }
    d0 = d1;
  }
  return out;
}

/** Sign changes, stations, lunations, eclipses and exact aspects in a window (the aspects can be left out, for a whole year). */
export function eventsFor(from: number, days: number, moonIngress = false, withAspects = true): SkyEvent[] {
  const end = from + days * DAY, out: SkyEvent[] = [];
  for (const id of moonIngress ? (['moon', ...CAL_BODIES] as BodyId[]) : CAL_BODIES) {
    let t = from;
    for (let guard = 0; guard < 60; guard++) {
      const r = nextIngress(id, new Date(t), (end - t) / DAY + 3);
      if (!r || r.date.getTime() > end) break;
      const s = SIGNS[r.sign];
      out.push({ t: r.date.getTime(), kind: 'ingress', body: id, glyphs: `${BODIES[id].glyph} → ${s.glyph}`, text: `${BODIES[id].name} enters ${s.name}` });
      t = r.date.getTime() + 3600000;
    }
  }
  for (const id of CAL_BODIES.slice(1)) {
    let t = from;
    for (let guard = 0; guard < 8; guard++) {
      const r = nextStation(id, new Date(t), (end - t) / DAY + 2);
      if (!r || r.date.getTime() > end) break;
      const s = SIGNS[Math.floor(geo(id, r.date).lon / 30)];
      out.push({ t: r.date.getTime(), kind: 'station', body: id, glyphs: `${BODIES[id].glyph} ${r.retrograde ? '℞' : 'D'}`, text: `${BODIES[id].name} turns ${r.retrograde ? 'retrograde' : 'direct'} in ${s.name}` });
      t = r.date.getTime() + 3 * DAY;
    }
  }
  let q = A.SearchMoonQuarter(new Date(from));
  while (q.time.date.getTime() <= end) {
    if (q.quarter === 0 || q.quarter === 2) {
      const s = SIGNS[Math.floor(geo('moon', q.time.date).lon / 30)];
      out.push({ t: q.time.date.getTime(), kind: 'lunation', body: 'moon', glyphs: q.quarter === 0 ? '●' : '○', text: `${q.quarter === 0 ? 'New' : 'Full'} Moon in ${s.name}` });
    }
    q = A.NextMoonQuarter(q);
  }
  let le = A.SearchLunarEclipse(new Date(from));
  while (le.peak.date.getTime() <= end) {
    out.push({ t: le.peak.date.getTime(), kind: 'eclipse', body: 'moon', glyphs: '☽ ◐', text: `${le.kind[0].toUpperCase() + le.kind.slice(1)} lunar eclipse` });
    le = A.NextLunarEclipse(le.peak);
  }
  let se = A.SearchGlobalSolarEclipse(new Date(from));
  while (se.peak.date.getTime() <= end) {
    out.push({ t: se.peak.date.getTime(), kind: 'eclipse', body: 'sun', glyphs: '☉ ◑', text: `${se.kind[0].toUpperCase() + se.kind.slice(1)} solar eclipse` });
    se = A.NextGlobalSolarEclipse(se.peak);
  }
  // exact aspects: sample each body once a day, then refine the crossings
  const cache = new Map<string, number>();
  const lon = (id: BodyId) => (t: number) => {
    const key = id + t; let v = cache.get(key);
    if (v === undefined) { v = geo(id, new Date(t)).lon; cache.set(key, v); }
    return v;
  };
  for (let i = 0; i < ASPECT_BODIES.length && withAspects; i++) for (let j = i + 1; j < ASPECT_BODIES.length; j++) {
    const a = ASPECT_BODIES[i], b = ASPECT_BODIES[j];
    for (const c of crossings(lon(a), lon(b), from, days)) {
      const type = typeOf(c.angle);
      out.push({ t: c.t, kind: 'aspect', body: a, color: type.color, glyphs: `${BODIES[a].glyph} ${type.glyph} ${BODIES[b].glyph}`, text: `${BODIES[a].name} ${type.name.toLowerCase()} ${BODIES[b].name}` });
    }
  }
  return out.filter((e) => e.t >= from && e.t <= end).sort((x, y) => x.t - y.t);
}

export interface TimelineHit { t: number; a: BodyId; b: string; angle: number }
const TRANSITERS: BodyId[] = ['mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto', 'chiron'];

/** When the slower planets make exact aspects to fixed natal points. */
export function timeline(points: { id: string; lon: number }[], from: number, days: number, bodies: BodyId[] = TRANSITERS): TimelineHit[] {
  const out: TimelineHit[] = [];
  for (const a of bodies) {
    const cache = new Map<number, number>();
    const lonA = (t: number) => { let v = cache.get(t); if (v === undefined) { v = geo(a, new Date(t)).lon; cache.set(t, v); } return v; };
    for (const p of points) for (const c of crossings(lonA, () => p.lon, from, days, ['sun', 'mercury', 'venus', 'mars'].includes(a) ? 1 : 2)) out.push({ t: c.t, a, b: p.id, angle: Math.abs(c.angle) });
  }
  return out.sort((x, y) => x.t - y.t);
}

/** Next sign change and next station for one body. */
export function ahead(id: BodyId, t: number) {
  const ing = nextIngress(id, new Date(t)), st = nextStation(id, new Date(t));
  return { ing: ing ? { t: ing.date.getTime(), sign: ing.sign } : null, st: st ? { t: st.date.getTime(), retro: st.retrograde } : null };
}

export function voc(t: number) {
  const v = voidOfCourse(new Date(t));
  return v ? { voidNow: v.voidNow, begins: v.begins ? v.begins.getTime() : null, ends: v.ends.getTime(), nextSign: v.nextSign, body: v.lastAspect?.body ?? null, angle: v.lastAspect?.type.angle ?? null } : null;
}

/** The moment the Sun returns to a given longitude, searching forward from a date. */
export function solarReturn(lon: number, from: number): number | null {
  return A.SearchSunLongitude(norm360(lon + ayanamsa(new Date(from))), new Date(from), 14)?.date.getTime() ?? null;
}

// ---- aspect patterns ----
export interface Pattern { name: string; bodies: string[] }
const sepDeg = (x: number, y: number) => { const d = norm360(x - y); return d > 180 ? 360 - d : d; };

/** Classic chart shapes among a set of points: stellium, grand trine, T-square, grand cross. */
export function patterns(points: { id: string; lon: number }[]): Pattern[] {
  const out: Pattern[] = [], n = points.length;
  const is = (i: number, j: number, angle: number, orb = 6) => Math.abs(sepDeg(points[i].lon, points[j].lon) - angle) <= orb;
  for (let s = 0; s < 12; s++) {
    const inSign = points.filter((p) => Math.floor(p.lon / 30) === s);
    if (inSign.length >= 3) out.push({ name: `Stellium in ${SIGNS[s].name}`, bodies: inSign.map((p) => p.id) });
  }
  const crosses = new Set<string>();
  for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) for (let c = b + 1; c < n; c++) for (let d = c + 1; d < n; d++) {
    const q = [a, b, c, d];
    for (const [w, x, y, z] of [[0, 1, 2, 3], [0, 2, 1, 3], [0, 3, 1, 2]].map((o) => o.map((k) => q[k]))) {
      if (is(w, x, 180, 7) && is(y, z, 180, 7) && is(w, y, 90) && is(w, z, 90) && is(x, y, 90) && is(x, z, 90)) {
        out.push({ name: 'Grand cross', bodies: q.map((k) => points[k].id) }); q.forEach((k) => crosses.add(points[k].id));
      }
    }
  }
  for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) for (let c = b + 1; c < n; c++) {
    if (is(a, b, 120) && is(b, c, 120) && is(a, c, 120)) out.push({ name: 'Grand trine', bodies: [a, b, c].map((k) => points[k].id) });
    for (const [x, y, z] of [[a, b, c], [a, c, b], [b, c, a]]) {
      if (is(x, y, 180, 7) && is(x, z, 90) && is(y, z, 90) && ![x, y, z].every((k) => crosses.has(points[k].id))) out.push({ name: 'T-square', bodies: [x, y, z].map((k) => points[k].id) });
    }
  }
  return out;
}

/** The last change of zodiac sign before a date: when the body entered the sign it is in now. */
function prevIngress(id: BodyId, t: number): { t: number; sign: number } | null {
  const step = (id === 'moon' ? 0.25 : PERIOD_DAYS[id] > 4000 ? 3 : 1) * DAY, sign0 = Math.floor(geo(id, new Date(t)).lon / 30);
  const signAt = (ms: number) => Math.floor(geo(id, new Date(ms)).lon / 30);
  let hi = t;
  for (let k = 0; k < 4000; k++) {
    const lo = hi - step;
    if (signAt(lo) !== sign0) {
      let a = lo, b = hi; // the sign differs at a and matches at b
      while (b - a > 30000) { const m = (a + b) / 2; if (signAt(m) === sign0) b = m; else a = m; }
      return { t: b, sign: signAt(a) };
    }
    hi = lo;
  }
  return null;
}
/** The last station before a date: when the body last turned retrograde or direct. */
function prevStation(id: BodyId, t: number): { t: number; retro: boolean } | null {
  if (id === 'sun' || id === 'moon' || id === 'earth' || id === 'node' || id === 'snode' || id === 'lilith') return null;
  const rx = (ms: number) => speed(id, new Date(ms)) < 0, r0 = rx(t);
  let hi = t;
  for (let k = 0; k < 420; k++) {
    const lo = hi - 2 * DAY;
    if (rx(lo) !== r0) {
      let a = lo, b = hi;
      while (b - a > 30000) { const m = (a + b) / 2; if (rx(m) === r0) b = m; else a = m; }
      return { t: b, retro: r0 };
    }
    hi = lo;
  }
  return null;
}

/** Everything the planet page shows about a body's cycle: when it entered its sign and when it leaves, the station
 *  before and the two after (so a retrograde can be shown from start to end), and the exact major aspects it makes
 *  to the other planets in the weeks ahead. */
export function cycle(id: BodyId, t: number) {
  const lonAt = (ms: number) => geo(id, new Date(ms)).lon;
  const ing = nextIngress(id, new Date(t)), pi = prevIngress(id, t), ps = prevStation(id, t);
  const st1 = nextStation(id, new Date(t)), st2 = st1 ? nextStation(id, new Date(st1.date.getTime() + DAY)) : null;
  const station = (s: { date: Date; retrograde: boolean } | null) => (s ? { t: s.date.getTime(), retro: s.retrograde, lon: lonAt(s.date.getTime()) } : null);
  const days = id === 'moon' ? 3 : id === 'sun' || id === 'mercury' || id === 'venus' ? 45 : id === 'mars' ? 90 : 240;
  // the Moon meets every planet each month, so it is left out of the slower bodies' lists
  const partners = ASPECT_BODIES.filter((b) => b !== id);
  const hits: { t: number; b: BodyId; angle: number }[] = [];
  const cache = new Map<number, number>();
  const lonA = (ms: number) => { let v = cache.get(ms); if (v === undefined) { v = lonAt(ms); cache.set(ms, v); } return v; };
  for (const b of partners) {
    const step = id === 'moon' ? 0.25 : ['sun', 'mercury', 'venus', 'mars'].includes(id) || ['sun', 'mercury', 'venus', 'mars'].includes(b) ? 1 : 2;
    for (const c of crossings(lonA, (ms) => geo(b, new Date(ms)).lon, t, days, step)) hits.push({ t: c.t, b, angle: Math.abs(c.angle) });
  }
  hits.sort((x, y) => x.t - y.t);
  return {
    entered: pi ? { t: pi.t, sign: pi.sign } : null,
    leaves: ing ? { t: ing.date.getTime(), sign: ing.sign } : null,
    lastStation: ps ? { t: ps.t, retro: ps.retro, lon: lonAt(ps.t) } : null,
    stations: [station(st1), station(st2)].filter((x): x is { t: number; retro: boolean; lon: number } => !!x),
    exact: hits.slice(0, 12), days,
  };
}

export const api = { eventsFor, timeline, ahead, voc, solarReturn, cycle, lunar, retroSpans, personal, transitSpans, sunDays, goodTimes };
export type Api = typeof api;
export function setOptions(o: { trueNode: boolean; zodiac: typeof astro.zodiac }) { astro.trueNode = o.trueNode; astro.zodiac = o.zodiac; }
void speed;
