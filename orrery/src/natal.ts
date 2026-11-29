// Natal chart mathematics: angles, houses, placements, transits.
import * as A from 'astronomy-engine';
import { geo, speed, norm360, activeTypes, zodiacLon, type AspectType, type BodyId } from './ephemeris';

export interface Birth {
  id: string; name: string;
  date: string;            // YYYY-MM-DD, local to the birthplace
  time: string | null;     // HH:MM local, or null when unknown (noon is used, no houses)
  place: string; lat: number; lon: number; tz: string;
  utc: number;             // the birth moment, ms since epoch
}

export type HouseSystem = 'placidus' | 'whole' | 'equal' | 'koch' | 'porphyry' | 'regiomontanus';
export const HOUSE_SYSTEMS: { id: HouseSystem; name: string }[] = [
  { id: 'placidus', name: 'Placidus' }, { id: 'whole', name: 'Whole Sign' }, { id: 'equal', name: 'Equal' },
  { id: 'koch', name: 'Koch' }, { id: 'porphyry', name: 'Porphyry' }, { id: 'regiomontanus', name: 'Regiomontanus' },
];

export const NATAL_BODIES: BodyId[] = ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto', 'chiron', 'node', 'lilith'];

export interface Placement { id: BodyId; lon: number; retro: boolean; house: number | null }
export interface Chart {
  birth: Birth; system: HouseSystem; systemNote: string | null;
  asc: number | null; mc: number | null; cusps: number[] | null; // cusps[0] = 1st house
  placements: Placement[];
  parts: { fortune: number; spirit: number; day: boolean } | null;
}

const D2R = Math.PI / 180, R2D = 180 / Math.PI;

// ---- time zones ----

function tzOffsetMs(tz: string, at: Date): number {
  const f = new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' });
  const p: Record<string, number> = {};
  for (const part of f.formatToParts(at)) if (part.type !== 'literal') p[part.type] = Number(part.value);
  return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - Math.floor(at.getTime() / 1000) * 1000;
}

/** A wall-clock date and time in an IANA zone, as a UTC instant. */
export function zonedToUtc(date: string, time: string, tz: string): number {
  const [y, m, d] = date.split('-').map(Number), [h, min] = time.split(':').map(Number);
  const local = Date.UTC(y, m - 1, d, h, min);
  let utc = local - tzOffsetMs(tz, new Date(local));
  utc = local - tzOffsetMs(tz, new Date(utc));
  return utc;
}

// ---- angles and houses ----

function obliquity(date: Date): number {
  const T = (date.getTime() / 86400000 + 2440587.5 - 2451545) / 36525;
  return (23.4392911 - 0.0130042 * T) * D2R;
}

/** Ecliptic longitude of the ecliptic point with the given right ascension. */
const lonOfRa = (ra: number, eps: number) => norm360(Math.atan2(Math.sin(ra), Math.cos(ra) * Math.cos(eps)) * R2D);

export function angles(date: Date, lat: number, lon: number): { asc: number; mc: number; ramc: number; eps: number } {
  const eps = obliquity(date);
  const ramc = norm360(A.SiderealTime(date) * 15 + lon) * D2R;
  const mc = lonOfRa(ramc, eps);
  let asc = norm360(Math.atan2(Math.cos(ramc), -(Math.sin(ramc) * Math.cos(eps) + Math.tan(lat * D2R) * Math.sin(eps))) * R2D);
  if (norm360(asc - mc) > 180) asc = norm360(asc + 180); // the Ascendant is always east of the Midheaven
  return { asc, mc, ramc, eps };
}

/** Placidus cusps by iteration on the semi-arc; null where the system breaks down (polar latitudes). */
function placidus(ramc: number, eps: number, lat: number, asc: number, mc: number): number[] | null {
  const phi = lat * D2R;
  const cusp = (offset: number, frac: number): number | null => {
    let ra = ramc + offset * D2R;
    for (let k = 0; k < 40; k++) {
      const lam = lonOfRa(ra, eps) * D2R;
      const x = Math.tan(phi) * Math.tan(Math.asin(Math.sin(eps) * Math.sin(lam)));
      if (Math.abs(x) > 1) return null;
      ra = ramc + offset * D2R + Math.asin(x) * frac;
    }
    return lonOfRa(ra, eps);
  };
  const c11 = cusp(30, 1 / 3), c12 = cusp(60, 2 / 3), c2 = cusp(120, 2 / 3), c3 = cusp(150, 1 / 3);
  if (c11 === null || c12 === null || c2 === null || c3 === null) return null;
  const opp = (x: number) => norm360(x + 180);
  const cusps = [asc, c2, c3, opp(mc), opp(c11), opp(c12), opp(asc), opp(c2), opp(c3), mc, c11, c12];
  // cusps must advance through the zodiac in order
  for (let i = 0; i < 12; i++) if (norm360(cusps[(i + 1) % 12] - cusps[i]) > 180) return null;
  return cusps;
}

/** The ecliptic point rising for a given sidereal time and latitude (the Ascendant formula). */
function rising(ramc: number, eps: number, tanLat: number): number {
  return norm360(Math.atan2(Math.cos(ramc), -(Math.sin(ramc) * Math.cos(eps) + tanLat * Math.sin(eps))) * R2D);
}

/** Intermediate cusps for the quadrant systems, in tropical longitude; null where a system breaks down. */
function quadrantCusps(system: HouseSystem, ramc: number, eps: number, lat: number, asc: number, mc: number): number[] | null {
  const opp = (x: number) => norm360(x + 180), tanLat = Math.tan(lat * D2R);
  // every intermediate cusp lies in the half of the zodiac that follows the Midheaven
  const east = (c: number) => (norm360(c - mc) > 180 ? opp(c) : c);
  // and cusps 2 and 3 in the half that follows the Ascendant
  const below = (c: number) => (norm360(c - asc) > 180 ? opp(c) : c);
  let c11: number, c12: number, c2: number, c3: number;
  if (system === 'placidus') return placidus(ramc, eps, lat, asc, mc);
  if (system === 'porphyry') {
    const q1 = norm360(asc - mc), q2 = norm360(opp(mc) - asc);
    c11 = mc + q1 / 3; c12 = mc + (2 * q1) / 3; c2 = asc + q2 / 3; c3 = asc + (2 * q2) / 3;
  } else if (system === 'regiomontanus') {
    // house circles cut the equator every 30 degrees; each cusp is the Ascendant of a "pole" latitude
    const cusp = (h: number) => rising(ramc + (h - 90) * D2R, eps, tanLat * Math.sin(h * D2R));
    c11 = east(cusp(30)); c12 = east(cusp(60)); c2 = below(cusp(120)); c3 = below(cusp(150));
  } else if (system === 'koch') {
    const x = tanLat * Math.tan(Math.asin(Math.sin(eps) * Math.sin(mc * D2R)));
    if (Math.abs(x) > 1) return null;
    const ad3 = Math.asin(x) / 3;
    c11 = east(rising(ramc - 60 * D2R - 2 * ad3, eps, tanLat)); c12 = east(rising(ramc - 30 * D2R - ad3, eps, tanLat));
    c2 = below(rising(ramc + 30 * D2R + ad3, eps, tanLat)); c3 = below(rising(ramc + 60 * D2R + 2 * ad3, eps, tanLat));
  } else return null;
  const cusps = [asc, c2, c3, opp(mc), opp(c11), opp(c12), opp(asc), opp(c2), opp(c3), mc, c11, c12].map(norm360);
  for (let i = 0; i < 12; i++) if (norm360(cusps[(i + 1) % 12] - cusps[i]) > 180) return null;
  return cusps;
}

export interface Houses { asc: number; mc: number; cusps: number[]; system: HouseSystem; note: string | null }

/** Angles and house cusps for a moment and place, in the zodiac currently in use. */
export function housesFor(date: Date, lat: number, lon: number, system: HouseSystem): Houses {
  const a = angles(date, lat, lon);
  const asc = zodiacLon(a.asc, date), mc = zodiacLon(a.mc, date);
  let used = system, note: string | null = null, cusps: number[] | null = null;
  if (system !== 'whole' && system !== 'equal') {
    const trop = quadrantCusps(system, a.ramc, a.eps, lat, a.asc, a.mc);
    if (trop) cusps = trop.map((c) => zodiacLon(c, date));
    else { used = 'whole'; note = `${HOUSE_SYSTEMS.find((h) => h.id === system)!.name} houses cannot be drawn at this latitude, so Whole Sign houses are shown.`; }
  }
  if (!cusps) { const first = used === 'equal' ? asc : Math.floor(asc / 30) * 30; cusps = Array.from({ length: 12 }, (_, i) => norm360(first + i * 30)); }
  return { asc, mc, cusps, system: used, note };
}

export function houseOf(lon: number, cusps: number[]): number {
  for (let i = 0; i < 12; i++) {
    const span = norm360(cusps[(i + 1) % 12] - cusps[i]);
    if (norm360(lon - cusps[i]) < span) return i + 1;
  }
  return 1;
}

export function buildChart(birth: Birth, system: HouseSystem): Chart {
  const date = new Date(birth.utc);
  let asc: number | null = null, mc: number | null = null, cusps: number[] | null = null, systemNote: string | null = null;
  let used = system;
  if (birth.time) {
    const h = housesFor(date, birth.lat, birth.lon, system);
    asc = h.asc; mc = h.mc; cusps = h.cusps; used = h.system; systemNote = h.note;
  } else {
    systemNote = 'Birth time unknown: positions are for local noon, and the Ascendant, Midheaven and houses are left out. The Moon may be several degrees off.';
  }
  const placements = NATAL_BODIES.map((id) => {
    const lon = geo(id, date).lon;
    return { id, lon, retro: id !== 'sun' && id !== 'moon' && id !== 'node' && speed(id, date) < 0, house: cusps ? houseOf(lon, cusps) : null };
  });
  const sun = placements[0].lon, moon = placements[1].lon;
  return { birth, system: used, systemNote, asc, mc, cusps, placements, parts: asc === null ? null : arabicParts(asc, sun, moon) };
}

/** Part of Fortune and Part of Spirit; the formula reverses for a night birth (Sun below the horizon). */
export function arabicParts(asc: number, sun: number, moon: number) {
  const day = norm360(sun - asc) > 180;
  const fortune = norm360(day ? asc + moon - sun : asc + sun - moon);
  return { fortune, spirit: norm360(2 * asc - fortune), day };
}

// ---- aspects ----

export interface ChartAspect { a: string; b: string; aLon: number; bLon: number; type: AspectType; orb: number }
const sep = (x: number, y: number) => { const d = norm360(x - y); return d > 180 ? 360 - d : d; };

function match(s: number, scale: number): { type: AspectType; orb: number } | null {
  for (const type of activeTypes()) { const orb = Math.abs(s - type.angle); if (orb <= type.orb * scale) return { type, orb }; }
  return null;
}

/** Aspects among the natal placements themselves. */
export function natalAspects(chart: Chart): ChartAspect[] {
  const p = chart.placements.filter((x) => x.id !== 'lilith'), out: ChartAspect[] = [];
  for (let i = 0; i < p.length; i++) for (let j = i + 1; j < p.length; j++) {
    const m = match(sep(p[i].lon, p[j].lon), 1);
    if (m) out.push({ a: p[i].id, b: p[j].id, aLon: p[i].lon, bLon: p[j].lon, ...m });
  }
  return out.sort((x, y) => x.orb - y.orb);
}

export const TRANSIT_BODIES: BodyId[] = ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto', 'chiron'];

/** Aspects from the moving sky (a) to natal points (b), with tighter orbs. 'asc' and 'mc' may appear as b. */
export function transitAspects(chart: Chart, date: Date): { transits: { id: BodyId; lon: number }[]; aspects: ChartAspect[] } {
  const transits = TRANSIT_BODIES.map((id) => ({ id, lon: geo(id, date).lon }));
  const out: ChartAspect[] = [];
  for (const t of transits) for (const n of natalPoints(chart)) {
    const m = match(sep(t.lon, n.lon), t.id === 'moon' ? 0.35 : 0.5);
    if (m) out.push({ a: t.id, b: n.id, aLon: t.lon, bLon: n.lon, ...m });
  }
  return { transits, aspects: out.sort((x, y) => x.orb - y.orb) };
}

/** The points of a chart that receive aspects: planets, Chiron, and the angles when known. */
export function natalPoints(chart: Chart): { id: string; lon: number }[] {
  const pts: { id: string; lon: number }[] = chart.placements.filter((x) => x.id !== 'lilith' && x.id !== 'node').map((p) => ({ id: p.id, lon: p.lon }));
  if (chart.asc !== null && chart.mc !== null) pts.push({ id: 'asc', lon: chart.asc }, { id: 'mc', lon: chart.mc });
  return pts;
}

/** Synastry: aspects from one chart's points (a) to another's (b). */
export function synastryAspects(a: Chart, b: Chart): ChartAspect[] {
  const out: ChartAspect[] = [];
  for (const p of natalPoints(a)) for (const q of natalPoints(b)) {
    const m = match(sep(p.lon, q.lon), 0.6);
    if (m) out.push({ a: p.id, b: q.id, aLon: p.lon, bLon: q.lon, ...m });
  }
  return out.sort((x, y) => x.orb - y.orb);
}

/** Secondary progressions: one day after birth for each year of life. */
export function progressed(birth: Birth, date: Date): { id: BodyId; lon: number }[] {
  const years = (date.getTime() - birth.utc) / (365.2422 * 86400000);
  const when = new Date(birth.utc + years * 86400000);
  return (['sun', 'moon', 'mercury', 'venus', 'mars'] as BodyId[]).map((id) => ({ id, lon: geo(id, when).lon }));
}

// ---- storage (this browser only) ----

const KEY = 'orrery.charts';
export interface Store { charts: Birth[]; active: string | null; system: HouseSystem }
export function loadStore(): Store {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    if (s && Array.isArray(s.charts)) return { charts: s.charts, active: s.active ?? null, system: HOUSE_SYSTEMS.some((h) => h.id === s.system) ? s.system : 'placidus' };
  } catch { /* storage unavailable */ }
  return { charts: [], active: null, system: 'placidus' };
}
export function saveStore(s: Store): boolean {
  try { localStorage.setItem(KEY, JSON.stringify(s)); return true; } catch { return false; }
}

// ---- place search ----

export interface Place { label: string; lat: number; lon: number; tz: string }
export async function searchPlaces(query: string): Promise<Place[]> {
  // The lookup matches best on properly capitalised names, so "new york" is sent as "New York".
  const name = query.trim().replace(/\s+/g, ' ').toLowerCase().replace(/(^|[\s\-'])(\p{L})/gu, (_m, sep: string, ch: string) => sep + ch.toUpperCase());
  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(name)}&count=6&language=en&format=json`;
  const res = await fetch(url);
  if (!res.ok) throw new Error('lookup failed');
  const data = await res.json();
  return (data.results ?? []).filter((r: { timezone?: string }) => r.timezone).map((r: { name: string; admin1?: string; country?: string; latitude: number; longitude: number; timezone: string }) => ({
    label: [r.name, r.admin1, r.country].filter(Boolean).join(', '), lat: r.latitude, lon: r.longitude, tz: r.timezone,
  }));
}
