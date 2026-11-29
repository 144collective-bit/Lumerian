// Extra tools for working astrologers: fixed stars, declinations, midpoints.
import { geo, declination, norm360, zodiacLon, type BodyId } from './ephemeris';

const sep = (x: number, y: number) => { const d = norm360(x - y); return d > 180 ? 360 - d : d; };

// ---- fixed stars: tropical longitude at J2000 (from the Hipparcos-based star catalogue), precessed to the date ----
export const FIXED_STARS: { name: string; lon2000: number; nature: string }[] = [
  { name: 'Algol', lon2000: 56.17, nature: 'Saturn–Jupiter' }, { name: 'Alcyone', lon2000: 59.99, nature: 'Moon–Mars' },
  { name: 'Aldebaran', lon2000: 69.79, nature: 'Mars' }, { name: 'Rigel', lon2000: 76.83, nature: 'Jupiter–Saturn' },
  { name: 'Capella', lon2000: 81.86, nature: 'Mars–Mercury' }, { name: 'Betelgeuse', lon2000: 88.75, nature: 'Mars–Mercury' },
  { name: 'Sirius', lon2000: 104.08, nature: 'Jupiter–Mars' }, { name: 'Castor', lon2000: 110.24, nature: 'Mercury' },
  { name: 'Pollux', lon2000: 113.22, nature: 'Mars' }, { name: 'Procyon', lon2000: 115.79, nature: 'Mercury–Mars' },
  { name: 'Regulus', lon2000: 149.83, nature: 'Mars–Jupiter' }, { name: 'Denebola', lon2000: 171.62, nature: 'Saturn–Venus' },
  { name: 'Spica', lon2000: 203.84, nature: 'Venus–Mars' }, { name: 'Arcturus', lon2000: 204.23, nature: 'Mars–Jupiter' },
  { name: 'Zubenelgenubi', lon2000: 225.03, nature: 'Saturn–Mars' }, { name: 'Antares', lon2000: 249.76, nature: 'Mars–Jupiter' },
  { name: 'Vega', lon2000: 285.32, nature: 'Venus–Mercury' }, { name: 'Altair', lon2000: 301.78, nature: 'Mars–Jupiter' },
  { name: 'Fomalhaut', lon2000: 333.86, nature: 'Venus–Mercury' }, { name: 'Deneb Adige', lon2000: 335.33, nature: 'Venus–Mercury' },
  { name: 'Achernar', lon2000: 345.31, nature: 'Jupiter' }, { name: 'Scheat', lon2000: 359.37, nature: 'Mars–Mercury' },
];
/** A star's longitude in the zodiac in use (stars drift about 1.4 degrees a century against the tropical signs). */
export function starLon(star: { lon2000: number }, date: Date): number {
  const T = (date.getTime() / 86400000 + 2440587.5 - 2451545) / 36525;
  return zodiacLon(norm360(star.lon2000 + 1.396971 * T), date);
}
export interface StarHit { star: string; nature: string; id: string; orb: number; lon: number }
/** Conjunctions between fixed stars and a set of points, within the orb. */
export function starHits(points: { id: string; lon: number }[], date: Date, orb = 1): StarHit[] {
  const out: StarHit[] = [];
  for (const s of FIXED_STARS) { const lon = starLon(s, date); for (const p of points) { const o = sep(lon, p.lon); if (o <= orb) out.push({ star: s.name, nature: s.nature, id: p.id, orb: o, lon }); } }
  return out.sort((a, b) => a.orb - b.orb);
}

// ---- declinations ----
export interface Decl { id: BodyId; dec: number; oob: boolean }
export const DECL_BODIES: BodyId[] = ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto', 'chiron'];
export function declinations(date: Date): Decl[] {
  const limit = 23.4392911 - 0.0130042 * ((date.getTime() / 86400000 + 2440587.5 - 2451545) / 36525);
  return DECL_BODIES.map((id) => { const dec = declination(id, date); return { id, dec, oob: Math.abs(dec) > limit }; });
}
export interface Parallel { a: BodyId; b: BodyId; contra: boolean; orb: number }
/** Parallels (same declination) and contra-parallels (equal and opposite). */
export function parallels(list: Decl[], orb = 1): Parallel[] {
  const out: Parallel[] = [];
  for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
    const same = Math.abs(list[i].dec - list[j].dec), opp = Math.abs(list[i].dec + list[j].dec);
    if (same <= orb) out.push({ a: list[i].id, b: list[j].id, contra: false, orb: same });
    else if (opp <= orb) out.push({ a: list[i].id, b: list[j].id, contra: true, orb: opp });
  }
  return out.sort((x, y) => x.orb - y.orb);
}

// ---- midpoints ----
export interface Midpoint { a: string; b: string; lon: number; hits: { id: string; orb: number }[] }
/** Every midpoint, with the points that sit on its axis (conjunct, opposite or square: the 90-degree dial). */
export function midpoints(points: { id: string; lon: number }[], orb = 1.5): Midpoint[] {
  const out: Midpoint[] = [];
  for (let i = 0; i < points.length; i++) for (let j = i + 1; j < points.length; j++) {
    const a = points[i], b = points[j];
    const lon = norm360(a.lon + ((((b.lon - a.lon) % 360) + 540) % 360 - 180) / 2);
    const hits = points.filter((p) => p !== a && p !== b).map((p) => { const d = sep(p.lon, lon) % 90; return { id: p.id, orb: Math.min(d, 90 - d) }; }).filter((h) => h.orb <= orb).sort((x, y) => x.orb - y.orb);
    out.push({ a: a.id, b: b.id, lon, hits });
  }
  return out;
}
export const SKY_POINTS: BodyId[] = ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto'];
export const skyPoints = (date: Date) => SKY_POINTS.map((id) => ({ id: id as string, lon: geo(id, date).lon }));
