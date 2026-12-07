// Positions for every body, computed in the browser.
// Frame used throughout: true ecliptic and equinox of date (tropical zodiac), units AU.
import * as A from 'astronomy-engine';

export type BodyId =
  | 'sun' | 'moon' | 'mercury' | 'venus' | 'earth' | 'mars' | 'jupiter' | 'saturn'
  | 'uranus' | 'neptune' | 'pluto' | 'chiron' | 'ceres' | 'pallas' | 'juno' | 'vesta'
  | 'node' | 'snode' | 'lilith';

export type Vec = [number, number, number];

const MAJOR: Partial<Record<BodyId, A.Body>> = {
  mercury: A.Body.Mercury, venus: A.Body.Venus, earth: A.Body.Earth, mars: A.Body.Mars,
  jupiter: A.Body.Jupiter, saturn: A.Body.Saturn, uranus: A.Body.Uranus,
  neptune: A.Body.Neptune, pluto: A.Body.Pluto,
};

// Osculating heliocentric elements (ecliptic J2000) at one epoch. They seed a numerical
// integration under the gravity of the Sun and planets (see SmallBodies below), which keeps
// these bodies accurate across a lifetime of dates; plain two-body motion is only the fallback.
interface Elements { epochJD: number; a: number; e: number; i: number; node: number; peri: number; M: number }
const SMALL: Partial<Record<BodyId, Elements>> = {
  ceres:  { epochJD: 2460200.5, a: 2.7672, e: 0.0789, i: 10.587, node: 80.26,  peri: 73.47,  M: 60.08 },
  pallas: { epochJD: 2460200.5, a: 2.7702, e: 0.2302, i: 34.93,  node: 172.92, peri: 310.87, M: 40.60 },
  juno:   { epochJD: 2460200.5, a: 2.6709, e: 0.2558, i: 12.99,  node: 169.84, peri: 247.84, M: 37.02 },
  vesta:  { epochJD: 2460200.5, a: 2.3619, e: 0.0894, i: 7.14,   node: 103.80, peri: 151.66, M: 169.35 },
  // Chiron's a and M are fitted so the integration reproduces its 2000 and 2024 positions
  chiron: { epochJD: 2460200.5, a: 13.698012, e: 0.3790, i: 6.93,   node: 209.30, peri: 339.25, M: 197.24187 },
};

export const PERIOD_DAYS: Record<BodyId, number> = {
  sun: 365.256, moon: 27.3217, mercury: 87.969, venus: 224.701, earth: 365.256, mars: 686.98,
  jupiter: 4332.59, saturn: 10759.22, uranus: 30688.5, neptune: 60182, pluto: 90560,
  chiron: 18500, ceres: 1681.4, pallas: 1684.9, juno: 1594.6, vesta: 1325.9,
  node: 6798.38, snode: 6798.38, lilith: 3232.6,
};

// Delta T (TT - UT, seconds) as the Swiss Ephemeris models it, every two years from 1800 to 2200.
// Past values are measured; future ones are an extrapolation, and using the same one as Swiss
// Ephemeris keeps the fast-moving Moon in agreement with professional software for future dates.
const DELTA_T = [18.62,17.89,17.16,16.52,16.07,15.9,16.05,16.39,16.74,16.91,16.71,16.03,14.96,13.65,12.27,10.97,9.88,9.02,8.38,7.97,7.77,7.79,7.99,8.35,8.85,9.46,10.09,10.48,10.28,9.64,9.14,9.1,8.85,7.46,5,2.45,0.63,-0.57,-1.51,-2.36,-3.15,-3.85,-4.28,-4.25,-3.93,-3.84,-4.33,-4.89,-4.83,-3.82,-1.94,0.65,3.54,6.27,8.72,11.16,13.77,16.33,18.53,20.27,21.63,22.7,23.5,24.03,24.32,24.42,24.38,24.25,24.09,24.06,24.43,25.35,26.51,27.51,28.24,28.93,29.7,30.2,30.76,32.03,33.17,34,35.03,36.54,38.29,40.18,42.23,44.49,46.46,48.54,50.54,52.17,53.79,54.87,55.82,56.86,58.31,59.99,61.63,62.97,63.83,64.3,64.57,64.85,65.46,66.07,66.6,67.28,68.1,68.97,69.36,69.29,69.18,69.05,69.34,69.97,70.62,71.22,71.7,72.2,72.7,73.22,73.74,74.28,74.82,75.38,75.95,76.53,77.12,77.73,78.34,78.97,79.61,80.26,80.93,81.61,82.3,83,83.72,84.46,85.2,85.96,86.74,87.53,88.33,89.15,89.98,90.83,91.7,92.58,93.48,94.39,95.32,96.26,97.22,98.2,99.2,100.21,101.24,102.29,103.36,104.44,105.54,106.67,107.81,108.96,110.14,111.34,112.56,113.8,115.06,116.34,117.64,118.96,120.3,121.66,123.04,124.45,125.87,127.32,128.79,130.28,131.79,133.32,134.88,136.46,138.06,139.69,141.33,143.01,144.7,146.42,148.16,149.93,151.72,153.54,155.38,157.25,159.14,161.06,163];
A.SetDeltaTFunction((ut: number) => {
  const f = (2000 + ut / 365.2425 - 1800) / 2, k = Math.floor(f);
  if (k < 0 || k + 1 >= DELTA_T.length) return A.DeltaT_EspenakMeeus(ut);
  return DELTA_T[k] + (DELTA_T[k + 1] - DELTA_T[k]) * (f - k);
});

const D2R = Math.PI / 180;
const OBL_J2000 = 23.4392911 * D2R;
export const norm360 = (x: number) => ((x % 360) + 360) % 360;
const jd = (d: Date) => d.getTime() / 86400000 + 2440587.5;

function keplerEqj(el: Elements, date: Date): Vec {
  const n = 0.9856076686 / Math.pow(el.a, 1.5); // deg/day
  const M = norm360(el.M + n * (jd(date) - el.epochJD)) * D2R;
  let E = M;
  for (let k = 0; k < 12; k++) E = E - (E - el.e * Math.sin(E) - M) / (1 - el.e * Math.cos(E));
  const xv = el.a * (Math.cos(E) - el.e);
  const yv = el.a * Math.sqrt(1 - el.e * el.e) * Math.sin(E);
  const w = el.peri * D2R, O = el.node * D2R, i = el.i * D2R;
  const cw = Math.cos(w), sw = Math.sin(w), cO = Math.cos(O), sO = Math.sin(O), ci = Math.cos(i), si = Math.sin(i);
  const x = (cw * cO - sw * sO * ci) * xv + (-sw * cO - cw * sO * ci) * yv;
  const y = (cw * sO + sw * cO * ci) * xv + (-sw * sO + cw * cO * ci) * yv;
  const z = sw * si * xv + cw * si * yv;
  // ecliptic J2000 -> equatorial J2000
  const ce = Math.cos(OBL_J2000), se = Math.sin(OBL_J2000);
  return [x, y * ce - z * se, y * se + z * ce];
}

/**
 * Chiron and the asteroids, integrated numerically from the epoch and cached on a 16-day grid.
 * The grid grows outward from the epoch only as far as dates are actually asked for.
 */
const SMALL_IDS = Object.keys(SMALL) as BodyId[];
const GRID = 16, SUBSTEPS = 8, MAX_NODES = Math.ceil((150 * 365.25) / GRID);
type Node = Float64Array; // 6 numbers per body: position then velocity
class SmallBodies {
  private nodes: [Node[], Node[]] = [[], []]; // forward and backward from the epoch
  private sims: (A.GravitySimulator | null)[] = [null, null];
  private epoch = SMALL[SMALL_IDS[0]]!.epochJD;

  private start(): Node {
    const t0 = new Date((this.epoch - 2440587.5) * 86400000), h = 0.01;
    const n = new Float64Array(SMALL_IDS.length * 6);
    SMALL_IDS.forEach((id, i) => {
      const el = SMALL[id]!;
      const p = keplerEqj(el, t0), a = keplerEqj(el, new Date(t0.getTime() - h * 86400000)), b = keplerEqj(el, new Date(t0.getTime() + h * 86400000));
      n.set([p[0], p[1], p[2], (b[0] - a[0]) / (2 * h), (b[1] - a[1]) / (2 * h), (b[2] - a[2]) / (2 * h)], i * 6);
    });
    return n;
  }

  private node(k: number): Node {
    const dir = k >= 0 ? 0 : 1, list = this.nodes[dir], want = Math.abs(k);
    if (!list.length) list.push(this.start());
    while (list.length <= want) {
      const t0 = A.MakeTime(new Date((this.epoch - 2440587.5) * 86400000));
      if (!this.sims[dir]) {
        const s0 = list[0];
        this.sims[dir] = new A.GravitySimulator(A.Body.Sun, t0, SMALL_IDS.map((_, i) =>
          new A.StateVector(s0[i * 6], s0[i * 6 + 1], s0[i * 6 + 2], s0[i * 6 + 3], s0[i * 6 + 4], s0[i * 6 + 5], t0)));
      }
      const sim = this.sims[dir]!, sign = dir === 0 ? 1 : -1, from = (list.length - 1) * GRID;
      let out: A.StateVector[] = [];
      for (let j = 1; j <= SUBSTEPS; j++) out = sim.Update(t0.AddDays(sign * (from + (j * GRID) / SUBSTEPS)));
      const n = new Float64Array(SMALL_IDS.length * 6);
      out.forEach((v, i) => n.set([v.x, v.y, v.z, v.vx, v.vy, v.vz], i * 6));
      list.push(n);
    }
    return list[want];
  }

  /** Heliocentric J2000 equatorial position, or null when the date is outside the supported span. */
  position(id: BodyId, date: Date): Vec | null {
    const days = date.getTime() / 86400000 + 2440587.5 - this.epoch;
    const k = Math.floor(days / GRID);
    if (Math.abs(k) >= MAX_NODES) return null;
    const a = this.node(k), b = this.node(k + 1), o = SMALL_IDS.indexOf(id) * 6;
    // cubic Hermite interpolation between the two grid nodes
    const u = days / GRID - k, u2 = u * u, u3 = u2 * u;
    const h00 = 2 * u3 - 3 * u2 + 1, h10 = (u3 - 2 * u2 + u) * GRID, h01 = -2 * u3 + 3 * u2, h11 = (u3 - u2) * GRID;
    const f = (i: number) => h00 * a[o + i] + h10 * a[o + 3 + i] + h01 * b[o + i] + h11 * b[o + 3 + i];
    return [f(0), f(1), f(2)];
  }
}
const smallBodies = new SmallBodies();

// ---- Swiss Ephemeris tables, in 20-year blocks from 1800 to 2200 (public/data/ephem/<year>.bin) ----
// Each block holds heliocentric positions of Mercury, Jupiter to Pluto, Chiron and the asteroids; corrections to
// astronomy-engine for Venus, Mars and the Earth; and corrections from the Meeus formulas to the Swiss Ephemeris mean node
// and mean apogee (Black Moon Lilith). Blocks are fetched when a date first needs them (see scripts/build-ephemeris.cjs);
// until then, and outside 1800-2200, astronomy-engine, the integration above and the Meeus formulas stand in.
const GRID0 = 2378496.5, BLOCK_YEAR0 = 1800, BLOCK_YEARS = 20, BLOCK_COUNT = 20;
const TABLE_BODIES: BodyId[] = ['lilith', 'node', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto', 'chiron', 'ceres', 'pallas', 'juno', 'vesta', 'earth'];
interface Section { kind: number; step: number; k0: number; n: number; f: Float32Array | null; i: Int16Array | null }
const blocks = new Map<number, Map<BodyId, Section>>();
const requested = new Map<number, number>();           // block -> time of the last request (failed requests are retried after a while)
let fetchBlock: ((block: number) => Promise<ArrayBuffer>) | null = null;
const blockListeners: ((block: number) => void)[] = [];

/** Where blocks come from (a fetch in the browser; tests load them directly). */
export function setEphemerisSource(f: (block: number) => Promise<ArrayBuffer>) { fetchBlock = f; }
/** Called whenever a block arrives, so anything computed from the stand-ins can be redrawn. */
export function onEphemerisBlock(f: (block: number) => void) { blockListeners.push(f); }
/** The block file holding a Julian day, or -1 outside 1800-2200. */
export const ephemerisBlock = (jdn: number) => { const b = Math.floor((2000 + (jdn - 2451545) / 365.2425 - BLOCK_YEAR0) / BLOCK_YEARS); return b >= 0 && b < BLOCK_COUNT ? b : -1; };
export const blockFile = (b: number) => `${BLOCK_YEAR0 + b * BLOCK_YEARS}.bin`;
/** Read one block file. */
export function loadEphemerisBlock(block: number, buf: ArrayBuffer) {
  const head = new Uint32Array(buf, 0, 2);
  if (head[0] !== 0x33485045) throw new Error('not an ephemeris block');
  const ns = head[1], h = new Uint32Array(buf, 8, ns * 6), map = new Map<BodyId, Section>();
  let o = 8 + ns * 24;
  for (let j = 0; j < ns; j++) {
    const [body, kind, step, n, k0] = [h[j * 6], h[j * 6 + 1], h[j * 6 + 2], h[j * 6 + 3], h[j * 6 + 4] | 0];
    if (kind === 2) { map.set(TABLE_BODIES[body], { kind, step, k0, n, f: null, i: new Int16Array(buf, o, n) }); o += (n + (n % 2)) * 2; }
    else { map.set(TABLE_BODIES[body], { kind, step, k0, n, f: new Float32Array(buf, o, n * 3), i: null }); o += n * 12; }
  }
  blocks.set(block, map);
  for (const f of blockListeners) f(block);
}
/** One download per block at a time, shared by every caller (the sky asks for a block every frame until it arrives). */
const inflight = new Map<number, Promise<void>>();
function fetchOnce(block: number): Promise<void> {
  let p = inflight.get(block);
  if (!p) {
    p = fetchBlock!(block).then((buf) => { if (!blocks.has(block)) loadEphemerisBlock(block, buf); }).finally(() => inflight.delete(block));
    inflight.set(block, p);
  }
  return p;
}
function request(block: number) {
  if (!fetchBlock || blocks.has(block) || inflight.has(block)) return;
  const at = requested.get(block);
  if (at !== undefined && Date.now() - at < 30000) return;
  requested.set(block, Date.now());
  fetchOnce(block).catch(() => { /* retried on a later request */ });
}
/** Make sure the blocks covering a span of time are loaded (for searches that must run at full precision). */
export async function ensureEphemeris(fromMs: number, toMs: number): Promise<void> {
  if (!fetchBlock) return;
  const want = new Set<number>();
  for (let t = fromMs; t <= toMs + 864e5; t += 365 * 864e5) { const b = ephemerisBlock(t / 864e5 + 2440587.5); if (b >= 0) want.add(b); }
  const b1 = ephemerisBlock(toMs / 864e5 + 2440587.5); if (b1 >= 0) want.add(b1);
  await Promise.all([...want].filter((b) => !blocks.has(b)).map((b) => fetchOnce(b).catch(() => { /* stand-ins are used */ })));
}
function section(id: BodyId, jdn: number, fetch = true): Section | null {
  const b = ephemerisBlock(jdn); if (b < 0) return null;
  const blk = blocks.get(b);
  if (!blk) { if (fetch) request(b); return null; }
  return blk.get(id) ?? null;
}
/** Six-point Lagrange interpolation; reads `dim` values per node starting at `off`. */
function interp(sec: Section, jdn: number, dim: number, c: number): number | null {
  const x = (jdn - GRID0) / sec.step - sec.k0, i = Math.floor(x), u = x - i;
  if (i - 2 < 0 || i + 3 >= sec.n) return null;
  const arr = (sec.f ?? sec.i)!;
  let r = 0;
  for (let a = -2; a <= 3; a++) {
    let w = 1;
    for (let b = -2; b <= 3; b++) if (b !== a) w *= (u - b) / (a - b);
    r += w * arr[(i + a) * dim + c];
  }
  return r;
}
function tableVec(id: BodyId, jdTT: number, kind: number, fetch = true): Vec | null {
  const sec = section(id, jdTT, fetch); if (!sec || sec.kind !== kind) return null;
  const x = interp(sec, jdTT, 3, 0), y = interp(sec, jdTT, 3, 1), z = interp(sec, jdTT, 3, 2);
  return x === null || y === null || z === null || Number.isNaN(x) ? null : [x, y, z];
}
/** Correction (degrees) from the Meeus mean apogee or mean node to the Swiss Ephemeris value. */
function meanCorrection(id: 'lilith' | 'node', jdUT: number): number {
  const sec = section(id, jdUT); if (!sec || sec.kind !== 2) return 0;
  const v = interp(sec, jdUT, 1, 0);
  return v === null ? 0 : v / 36000;
}
/** Whether a body's position at this moment comes from the tables (so it gets the backdated, aberrated treatment). */
const tabled = (id: BodyId, jdTT: number) => { const sec = section(id, jdTT); return !!sec && sec.kind !== 2; };

function helioEqj(id: BodyId, t: A.AstroTime, fast = false): Vec {
  if (id === 'sun') return [0, 0, 0];
  const major = MAJOR[id];
  if (major) {
    const jdTT = t.tt + 2451545, tab = tableVec(id, jdTT, 0, !fast);
    if (tab) return tab;
    const v = A.HelioVector(major, t), corr = tableVec(id, jdTT, 1, !fast);
    return corr ? [v.x + corr[0], v.y + corr[1], v.z + corr[2]] : [v.x, v.y, v.z];
  }
  if (id === 'moon') {
    const e = A.HelioVector(A.Body.Earth, t), m = A.GeoMoon(t);
    return [e.x + m.x, e.y + m.y, e.z + m.z];
  }
  const el = SMALL[id];
  if (el) return tableVec(id, t.tt + 2451545, 0, !fast) ?? (fast ? null : smallBodies.position(id, t.date)) ?? keplerEqj(el, t.date);
  throw new Error('no heliocentric position for ' + id);
}

function toEct(v: Vec, t: A.AstroTime): Vec {
  const r = A.RotateVector(A.Rotation_EQJ_ECT(t), new A.Vector(v[0], v[1], v[2], t));
  return [r.x, r.y, r.z];
}

export const isPoint = (id: BodyId) => id === 'node' || id === 'snode' || id === 'lilith';

/**
 * Heliocentric position, ecliptic of date, AU. Not defined for calculated points.
 * `fast` skips the numerical integration for small bodies, and uses Swiss Ephemeris blocks only if already loaded
 * (used for drawing whole orbits, which reach centuries back for the outer planets).
 */
export function helio(id: BodyId, date: Date, fast = false): Vec {
  const t = A.MakeTime(date);
  return toEct(helioEqj(id, t, fast), t);
}

/** Calculation options that can be changed at run time (and are mirrored into the worker). */
export const astro: { trueNode: boolean; zodiac: 'tropical' | 'lahiri' | 'fagan'; minor: boolean } = { trueNode: false, zodiac: 'tropical', minor: false };

/** Ayanamsa: how far the sidereal zodiac has slipped behind the tropical one, in degrees. */
export function ayanamsa(date: Date, kind: 'tropical' | 'lahiri' | 'fagan' = astro.zodiac): number {
  if (kind === 'tropical') return 0;
  const T = (jd(date) - 2451545.0) / 36525;
  // mean ayanamsa fitted to the Swiss Ephemeris (exact to 0.001" over 1800-2200), plus nutation in longitude,
  // so that sidereal positions match Swiss Ephemeris: tropical apparent longitude minus the true ayanamsa
  const mean = (kind === 'lahiri' ? 23.8570923562 : 24.7402999969) + 1.39688796 * T + 0.00030708 * T * T + 2.34e-9 * T * T * T;
  return mean + nutationLon(date) / 3600;
}
/** A tropical longitude expressed in the zodiac currently in use. */
/** Nutation in longitude, arcseconds (IAU 2000B, via astronomy-engine). */
const nutationLon = (date: Date) => (A as unknown as { e_tilt(t: A.AstroTime): { dpsi: number } }).e_tilt(A.MakeTime(date)).dpsi;
export const zodiacLon = (tropical: number, date: Date) => norm360(tropical - ayanamsa(date));

/** True (osculating) lunar node: where the Moon's instantaneous orbit plane crosses the ecliptic. */
function trueNode(date: Date): number {
  const t = A.MakeTime(date);
  const m = A.GeoMoonState(t);
  const rot = A.Rotation_EQJ_ECT(t);
  const r = A.RotateVector(rot, new A.Vector(m.x, m.y, m.z, t)), v = A.RotateVector(rot, new A.Vector(m.vx, m.vy, m.vz, t));
  const hx = r.y * v.z - r.z * v.y, hy = r.z * v.x - r.x * v.z;
  return norm360(Math.atan2(hx, -hy) * (180 / Math.PI));
}

// Mean lunar node and mean lunar apogee (Black Moon Lilith), Meeus ch. 47.
function meanPoint(id: BodyId, date: Date): number {
  if (astro.trueNode && id !== 'lilith') return norm360(trueNode(date) + (id === 'snode' ? 180 : 0));
  const T = (jd(date) - 2451545.0) / 36525;
  const node = 125.0445479 - 1934.1362891 * T + 0.0020754 * T * T + meanCorrection('node', jd(date));
  if (id === 'node') return norm360(node);
  if (id === 'snode') return norm360(node + 180);
  return norm360(83.3532465 + 4069.0137287 * T - 0.01032 * T * T + 180 + meanCorrection('lilith', jd(date)));
}

export interface GeoPos { lon: number; lat: number; dist: number; lonTrop: number }

/**
 * Apparent geocentric ecliptic position. `lon` is in the zodiac in use (tropical or sidereal);
 * `lonTrop` is always tropical, for placing things in the 3D scene. Distance in AU.
 */
export function geo(id: BodyId, date: Date): GeoPos {
  const g = geoTropical(id, date), a = ayanamsa(date);
  return a === 0 ? g : { ...g, lon: norm360(g.lon - a) };
}

/** Declination in degrees (north positive), from the equator of date. */
export function declination(id: BodyId, date: Date): number {
  const g = geoTropical(id, date);
  const eps = (A as unknown as { e_tilt(t: A.AstroTime): { tobl: number } }).e_tilt(A.MakeTime(date)).tobl * D2R; // true obliquity of date
  return Math.asin(Math.sin(g.lat * D2R) * Math.cos(eps) + Math.cos(g.lat * D2R) * Math.sin(eps) * Math.sin(g.lon * D2R)) / D2R;
}

function geoTropical(id: BodyId, date: Date): GeoPos {
  const t = A.MakeTime(date);
  if (isPoint(id)) { const l = meanPoint(id, date); return { lon: l, lonTrop: l, lat: 0, dist: 0 }; }
  // the Sun goes through the same path as the planets once the Earth's correction is loaded
  if (id === 'sun' && !tabled('earth', t.tt + 2451545)) { const s = A.SunPosition(t); return { lon: s.elon, lonTrop: s.elon, lat: s.elat, dist: s.vec.Length() }; }
  if (id === 'moon') { const m = A.EclipticGeoMoon(t); return { lon: m.lon, lonTrop: m.lon, lat: m.lat, dist: m.dist }; }
  const major = MAJOR[id];
  let v: A.Vector;
  if (major && id !== 'earth' && !tabled(id, t.tt + 2451545)) {
    v = A.GeoVector(major, t, true);
  } else {
    // light time, with the Earth also taken at the backdated moment: this applies annual aberration,
    // the same way astronomy-engine treats the planets
    const at = (lt: number): Vec => { const tb = t.AddDays(-lt), e = helioEqj('earth', tb), p = helioEqj(id, tb); return [p[0] - e[0], p[1] - e[1], p[2] - e[2]]; };
    let r = at(0);
    for (let i = 0; i < 3; i++) r = at(Math.hypot(r[0], r[1], r[2]) / A.C_AUDAY);
    v = new A.Vector(r[0], r[1], r[2], t);
  }
  const ec = A.Ecliptic(v);
  return { lon: ec.elon, lonTrop: ec.elon, lat: ec.elat, dist: v.Length() };
}

/** Longitude speed in degrees per day (negative = retrograde). */
export function speed(id: BodyId, date: Date): number {
  const h = id === 'moon' ? 0.05 : 0.1;
  const a = geo(id, new Date(date.getTime() - h * 86400000)).lon;
  const b = geo(id, new Date(date.getTime() + h * 86400000)).lon;
  let d = b - a;
  if (d > 180) d -= 360; else if (d < -180) d += 360;
  return d / (2 * h);
}

const addDays = (d: Date, n: number) => new Date(d.getTime() + n * 86400000);

function bisect(f: (d: Date) => boolean, lo: Date, hi: Date): Date {
  // f(lo) is false, f(hi) is true
  let a = lo.getTime(), b = hi.getTime();
  while (b - a > 30000) { const m = (a + b) / 2; if (f(new Date(m))) b = m; else a = m; }
  return new Date(b);
}

/** Next change of zodiac sign (in either direction). */
export function nextIngress(id: BodyId, date: Date, limitDays = Infinity): { date: Date; sign: number } | null {
  const sign0 = Math.floor(geo(id, date).lon / 30);
  const step = id === 'moon' ? 0.25 : PERIOD_DAYS[id] > 4000 ? 3 : 1;
  let prev = date;
  for (let k = 0; k < 4000 && k * step <= limitDays; k++) {
    const next = addDays(prev, step);
    if (Math.floor(geo(id, next).lon / 30) !== sign0) {
      const when = bisect((d) => Math.floor(geo(id, d).lon / 30) !== sign0, prev, next);
      return { date: when, sign: Math.floor(geo(id, new Date(when.getTime() + 60000)).lon / 30) };
    }
    prev = next;
  }
  return null;
}

/** Next station: the moment the body turns retrograde or direct. */
export function nextStation(id: BodyId, date: Date, limitDays = 840): { date: Date; retrograde: boolean } | null {
  if (id === 'sun' || id === 'moon' || id === 'earth' || isPoint(id)) return null;
  const retro0 = speed(id, date) < 0;
  let prev = date;
  for (let k = 0; k < 420 && k * 2 <= limitDays; k++) {
    const next = addDays(prev, 2);
    if ((speed(id, next) < 0) !== retro0) {
      return { date: bisect((d) => (speed(id, d) < 0) !== retro0, prev, next), retrograde: !retro0 };
    }
    prev = next;
  }
  return null;
}

export interface MoonInfo { angle: number; name: string; illum: number; nextNew: Date | null; nextFull: Date | null }
export function moonInfo(date: Date): MoonInfo {
  const angle = A.MoonPhase(date);
  const names = ['New Moon', 'Waxing Crescent', 'First Quarter', 'Waxing Gibbous', 'Full Moon', 'Waning Gibbous', 'Last Quarter', 'Waning Crescent'];
  // the four named moments are only used within about half a day of being exact
  const exact = [0, 90, 180, 270].findIndex((a) => Math.abs(((angle - a + 540) % 360) - 180) < 6);
  const name = exact >= 0 ? names[exact * 2] : names[Math.floor(angle / 90) * 2 + 1];
  return {
    angle, name,
    illum: A.Illumination(A.Body.Moon, date).phase_fraction,
    nextNew: A.SearchMoonPhase(0, date, 40)?.date ?? null,
    nextFull: A.SearchMoonPhase(180, date, 40)?.date ?? null,
  };
}

/** Galilean moons relative to Jupiter (ecliptic of date, AU). */
export function jupiterMoons(date: Date): Vec[] {
  const t = A.MakeTime(date);
  const j = A.JupiterMoons(t);
  return [j.io, j.europa, j.ganymede, j.callisto].map((s) => toEct([s.x, s.y, s.z], t));
}

// ---------- aspects ----------

export interface AspectType { name: string; glyph: string; angle: number; orb: number; color: number; minor?: boolean }
export const ASPECT_TYPES: AspectType[] = [
  { name: 'Conjunction', glyph: '☌', angle: 0, orb: 8, color: 0xecd29a },
  { name: 'Sextile', glyph: '⚹', angle: 60, orb: 4, color: 0x6fb7e8 },
  { name: 'Square', glyph: '□', angle: 90, orb: 6, color: 0xe5674e },
  { name: 'Trine', glyph: '△', angle: 120, orb: 6, color: 0x7fd38a },
  { name: 'Opposition', glyph: '☍', angle: 180, orb: 8, color: 0xe58a4e },
  { name: 'Semi-sextile', glyph: '⚺', angle: 30, orb: 2, color: 0x8fb8c9, minor: true },
  { name: 'Semi-square', glyph: '∠', angle: 45, orb: 2, color: 0xd98a7a, minor: true },
  { name: 'Quintile', glyph: 'Q', angle: 72, orb: 2, color: 0xb9a3e6, minor: true },
  { name: 'Sesquiquadrate', glyph: '⚼', angle: 135, orb: 2, color: 0xd98a7a, minor: true },
  { name: 'Quincunx', glyph: '⚻', angle: 150, orb: 3, color: 0x9fc7a0, minor: true },
];
export const DEFAULT_ORBS: Record<number, number> = Object.fromEntries(ASPECT_TYPES.map((a) => [a.angle, a.orb]));
/** The aspects in use: the five majors, plus the minors when they are switched on. */
export const activeTypes = () => (astro.minor ? ASPECT_TYPES : ASPECT_TYPES.filter((a) => !a.minor));
/** Change the orbs (degrees, keyed by aspect angle). */
export function setOrbs(orbs: Record<number, number>) { for (const a of ASPECT_TYPES) a.orb = orbs[a.angle] ?? DEFAULT_ORBS[a.angle]; }
export const ASPECT_BODIES: BodyId[] = ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto', 'chiron', 'node'];

export interface Aspect { a: BodyId; b: BodyId; type: AspectType; orb: number; applying: boolean }

const sep = (x: number, y: number) => { const d = Math.abs(norm360(x - y)); return d > 180 ? 360 - d : d; };

/** Major aspects in force at a moment, tightest first. */
export function aspects(date: Date): Aspect[] {
  // applying or separating is judged from the motion at this instant (five minutes either side), as
  // professional software does from the planets' speeds; looking an hour ahead can disagree when a planet is turning
  const before = new Date(date.getTime() - 300000), after = new Date(date.getTime() + 300000);
  const now = ASPECT_BODIES.map((id) => geo(id, date).lon);
  const prev = ASPECT_BODIES.map((id) => geo(id, before).lon), next = ASPECT_BODIES.map((id) => geo(id, after).lon);
  const out: Aspect[] = [];
  for (let i = 0; i < ASPECT_BODIES.length; i++) {
    for (let j = i + 1; j < ASPECT_BODIES.length; j++) {
      const s = sep(now[i], now[j]);
      for (const type of activeTypes()) {
        const orb = Math.abs(s - type.angle);
        if (orb <= type.orb) {
          out.push({ a: ASPECT_BODIES[i], b: ASPECT_BODIES[j], type, orb, applying: Math.abs(sep(next[i], next[j]) - type.angle) < Math.abs(sep(prev[i], prev[j]) - type.angle) });
          break;
        }
      }
    }
  }
  return out.sort((x, y) => x.orb - y.orb);
}

// ---------- void-of-course Moon ----------

export interface VoidInfo { voidNow: boolean; begins: Date | null; ends: Date; nextSign: number; lastAspect?: { body: BodyId; type: AspectType } }
const VOC_BODIES: BodyId[] = ['sun', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto'];
const wrap180 = (x: number) => { x = norm360(x); return x > 180 ? x - 360 : x; };

/**
 * The Moon is void of course from its last exact major aspect to a planet
 * until it leaves its present sign.
 */
export function voidOfCourse(date: Date): VoidInfo | null {
  const ing = nextIngress('moon', date);
  if (!ing) return null;
  const targets = [0, 60, 90, 120, 180, 240, 270, 300];
  const step = 20 * 60000;
  let last: { t: number; body: BodyId; angle: number } | null = null;
  for (const body of VOC_BODIES) {
    const diff = (t: number) => norm360(geo('moon', new Date(t)).lon - geo(body, new Date(t)).lon);
    let t0 = date.getTime(), d0 = diff(t0);
    while (t0 < ing.date.getTime()) {
      const t1 = Math.min(t0 + step, ing.date.getTime()), d1 = diff(t1);
      for (const T of targets) {
        const g0 = wrap180(d0 - T), g1 = wrap180(d1 - T);
        if (Math.abs(g0) < 5 && Math.abs(g1) < 5 && g0 * g1 <= 0 && g0 !== g1) {
          const t = t0 + ((t1 - t0) * g0) / (g0 - g1);
          if (!last || t > last.t) last = { t, body, angle: T > 180 ? 360 - T : T };
        }
      }
      t0 = t1; d0 = d1;
    }
  }
  const type = last ? ASPECT_TYPES.find((a) => a.angle === last!.angle)! : undefined;
  return {
    voidNow: !last, begins: last ? new Date(last.t) : null, ends: ing.date, nextSign: ing.sign,
    lastAspect: last && type ? { body: last.body, type } : undefined,
  };
}

// ---------- planetary hours ----------

const CHALDEAN_HOURS: BodyId[] = ['saturn', 'jupiter', 'mars', 'sun', 'venus', 'mercury', 'moon'];
const DAY_RULERS: BodyId[] = ['sun', 'moon', 'mars', 'mercury', 'jupiter', 'venus', 'saturn']; // Sunday first

export interface HourInfo { dayRuler: BodyId; hourRuler: BodyId; nextRuler: BodyId; index: number; isDay: boolean; start: Date; end: Date; sunrise: Date; sunset: Date }

/** Classical planetary hour: daylight and darkness are each divided into twelve unequal hours. */
export function planetaryHour(date: Date, lat: number, lon: number): HourInfo | null {
  const obs = new A.Observer(lat, lon, 0);
  const rise = A.SearchRiseSet(A.Body.Sun, obs, +1, date, -1.2);
  if (!rise) return null;
  const set = A.SearchRiseSet(A.Body.Sun, obs, -1, rise.date, 1.2);
  const nextRise = A.SearchRiseSet(A.Body.Sun, obs, +1, rise.AddDays(0.01), 1.5);
  if (!set || !nextRise) return null;
  const t = date.getTime(), r0 = rise.date.getTime(), s = set.date.getTime(), r1 = nextRise.date.getTime();
  const isDay = t < s;
  const len = isDay ? (s - r0) / 12 : (r1 - s) / 12;
  const within = Math.min(11, Math.floor((t - (isDay ? r0 : s)) / len));
  const index = isDay ? within : 12 + within;
  // weekday at the observer, by local mean time at sunrise
  const weekday = new Date(r0 + (lon / 15) * 3600000).getUTCDay();
  const dayRuler = DAY_RULERS[weekday];
  const base = CHALDEAN_HOURS.indexOf(dayRuler);
  const start = (isDay ? r0 : s) + within * len;
  return {
    dayRuler, hourRuler: CHALDEAN_HOURS[(base + index) % 7], nextRuler: CHALDEAN_HOURS[(base + index + 1) % 7],
    index, isDay, start: new Date(start), end: new Date(start + len), sunrise: rise.date, sunset: set.date,
  };
}
