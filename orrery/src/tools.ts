// Extra tools for working astrologers: fixed stars, declinations, midpoints.
import * as A from 'astronomy-engine';
import { geo, declination, norm360, zodiacLon, type BodyId } from './ephemeris';

const D2R = Math.PI / 180;

const sep = (x: number, y: number) => { const d = norm360(x - y); return d > 180 ? 360 - d : d; };

// ---- fixed stars ----
// Each star's mean ecliptic longitude and latitude of date, fitted to the Swiss Ephemeris star catalogue
// (precession and proper motion included) over 1890-2110: [l0, l1, l2, l3 (deg, per Julian century), b0, b1].
// Nutation and annual aberration are added when the position is needed, giving the apparent longitude
// as Swiss Ephemeris reports it, to about one arcsecond.
const STAR_FIT: Record<string, number[]> = {"Algol":[56.1675755,1.3943709,0.0003279,2e-07,22.42854,0.01138],"Alcyone":[59.9923945,1.3967594,0.0003103,1e-07,4.05096,0.01054],"Aldebaran":[69.7891844,1.3982097,0.0003013,2e-07,-5.46732,0.00716],"Rigel":[76.8295941,1.3980347,0.000273,1e-07,-31.12276,0.01294],"Capella":[81.8579116,1.3978156,0.0003301,4e-07,22.86428,0.00105],"Betelgeuse":[88.7546026,1.3974328,0.0002915,1e-07,-16.02701,0.01333],"Sirius":[104.0816781,1.3782052,0.0002548,2.6e-06,-39.60532,-0.023],"Castor":[110.2402102,1.3932173,0.0003153,3e-07,10.09575,0.00695],"Pollux":[113.2156481,1.3805971,0.0003126,5e-07,6.68419,0.00715],"Procyon":[115.7855607,1.3798312,0.0002885,1.5e-06,-16.01964,-0.02061],"Regulus":[149.829144,1.3904608,0.0003073,2e-07,0.46483,0.00324],"Denebola":[171.6175581,1.3881221,0.000304,2e-07,12.26686,-0.00779],"Spica":[203.8413613,1.395701,0.0003073,0,-2.05451,-0.00755],"Arcturus":[204.2336495,1.3958514,0.0002734,-1e-07,30.73621,-0.06936],"Zubenelgenubi":[225.0826731,1.3946842,0.0003055,-1e-07,0.33306,-0.01271],"Antares":[249.7622912,1.3963821,0.000311,-1e-07,-4.56995,-0.01329],"Vega":[285.3163891,1.4023492,0.0002201,-1.1e-06,61.73284,-0.00511],"Altair":[301.7763977,1.4117827,0.000295,-9e-07,29.30345,-0.00314],"Fomalhaut":[333.8602304,1.4085164,0.0003139,-5e-07,-21.13559,-0.01261],"Deneb Adige":[335.3292166,1.3758071,0.0002935,2e-07,59.90616,-0.00435],"Achernar":[345.3112822,1.4204908,0.000311,-4e-07,-59.37813,-0.00463],"Scheat":[359.3741744,1.3964637,0.0003147,1e-07,31.14053,0.00207]};
// The list below gives each star's catalogue longitude at J2000 for reference.
export const FIXED_STARS: { name: string; lon2000: number; nature: string }[] = [
  { name: 'Algol', lon2000: 56.17, nature: 'Saturn–Jupiter' }, { name: 'Alcyone', lon2000: 59.99, nature: 'Moon–Mars' },
  { name: 'Aldebaran', lon2000: 69.79, nature: 'Mars' }, { name: 'Rigel', lon2000: 76.83, nature: 'Jupiter–Saturn' },
  { name: 'Capella', lon2000: 81.86, nature: 'Mars–Mercury' }, { name: 'Betelgeuse', lon2000: 88.75, nature: 'Mars–Mercury' },
  { name: 'Sirius', lon2000: 104.08, nature: 'Jupiter–Mars' }, { name: 'Castor', lon2000: 110.24, nature: 'Mercury' },
  { name: 'Pollux', lon2000: 113.22, nature: 'Mars' }, { name: 'Procyon', lon2000: 115.79, nature: 'Mercury–Mars' },
  { name: 'Regulus', lon2000: 149.83, nature: 'Mars–Jupiter' }, { name: 'Denebola', lon2000: 171.62, nature: 'Saturn–Venus' },
  { name: 'Spica', lon2000: 203.84, nature: 'Venus–Mars' }, { name: 'Arcturus', lon2000: 204.23, nature: 'Mars–Jupiter' },
  { name: 'Zubenelgenubi', lon2000: 225.08, nature: 'Saturn–Mars' }, { name: 'Antares', lon2000: 249.76, nature: 'Mars–Jupiter' },
  { name: 'Vega', lon2000: 285.32, nature: 'Venus–Mercury' }, { name: 'Altair', lon2000: 301.78, nature: 'Mars–Jupiter' },
  { name: 'Fomalhaut', lon2000: 333.86, nature: 'Venus–Mercury' }, { name: 'Deneb Adige', lon2000: 335.33, nature: 'Venus–Mercury' },
  { name: 'Achernar', lon2000: 345.31, nature: 'Jupiter' }, { name: 'Scheat', lon2000: 359.37, nature: 'Mars–Mercury' },
];
/** A star's longitude in the zodiac in use (stars drift about 1.4 degrees a century against the tropical signs). */
export function starLon(star: { name: string; lon2000: number }, date: Date): number {
  const T = (date.getTime() / 86400000 + 2440587.5 - 2451545) / 36525, c = STAR_FIT[star.name];
  if (!c) return zodiacLon(norm360(star.lon2000 + 1.396971 * T), date);
  const lam = c[0] + c[1] * T + c[2] * T * T + c[3] * T * T * T, beta = c[4] + c[5] * T;
  const t = A.MakeTime(date), dpsi = (A as unknown as { e_tilt(t: A.AstroTime): { dpsi: number } }).e_tilt(t).dpsi;
  const aberration = (-20.49552 * Math.cos((A.SunPosition(t).elon - lam) * D2R)) / Math.cos(beta * D2R);
  return zodiacLon(norm360(lam + (dpsi + aberration) / 3600), date);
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
