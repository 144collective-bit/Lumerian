// Where each body is at a given moment, in km, heliocentric, in the ecliptic and equinox of J2000.
// Planets, Pluto, the Moon and Jupiter's four large moons come from astronomy-engine (VSOP87 / its own models);
// the other moons and every small body are propagated as two-body orbits from JPL's elements, which is accurate
// near each element set's epoch and drifts slowly away from it (perturbations by the planets are left out).
import * as A from 'astronomy-engine';
import { type Body, type Orbit, type Track, AU } from './data';

export type V3 = [number, number, number];
const D2R = Math.PI / 180;
const EPS = 23.4392911 * D2R;    // obliquity of the ecliptic at J2000 (IAU 1976 value used by JPL for the ecliptic frame)
const ce = Math.cos(EPS), se = Math.sin(EPS);
const eqToEcl = (v: V3): V3 => [v[0], v[1] * ce + v[2] * se, -v[1] * se + v[2] * ce];
const vecKm = (v: A.Vector): V3 => eqToEcl([v.x * AU, v.y * AU, v.z * AU]);

export const jdOf = (d: Date) => d.getTime() / 86400000 + 2440587.5;
const dateOf = (jd: number) => new Date((jd - 2440587.5) * 86400000);

const ENGINE: Record<string, A.Body> = {
  mercury: A.Body.Mercury, venus: A.Body.Venus, earth: A.Body.Earth, mars: A.Body.Mars, jupiter: A.Body.Jupiter,
  saturn: A.Body.Saturn, uranus: A.Body.Uranus, neptune: A.Body.Neptune, pluto: A.Body.Pluto,
};
export const usesEngine = (id: string) => id in ENGINE || id === 'sun' || id === 'moon' || id in GALILEAN;
const GALILEAN: Record<string, 'io' | 'europa' | 'ganymede' | 'callisto'> = { io: 'io', europa: 'europa', ganymede: 'ganymede', callisto: 'callisto' };

/** Poles of the planets' equators (IAU WGCCRE 2015), RA/Dec in degrees, for moons whose elements are equatorial.
 * Uranus spins backwards: its moons' elements are referred to the pole they circle anticlockwise about, opposite
 * the IAU north pole (JPL gives that pole, RA 77.3 Dec +15.2, for Puck's Laplace plane). */
const POLES: Record<string, [number, number]> = {
  mars: [317.681, 52.887], jupiter: [268.057, 64.495], saturn: [40.589, 83.537], uranus: [77.311, 15.175],
  neptune: [299.36, 43.46], pluto: [132.993, -6.163], earth: [0, 90],
};

/** Solve Kepler's equation; returns the position in the orbit's plane (x towards periapsis), in the units of a or q. */
function planeXY(e: number, M: number, a: number, q: number): [number, number] {
  if (e < 1) {
    M = ((((M + Math.PI) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) - Math.PI;   // into −π…π, where Newton's method is sure
    let E = e < 0.8 ? M : M < 0 ? -Math.PI : Math.PI;
    for (let k = 0; k < 50; k++) { const d = (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E)); E -= d; if (Math.abs(d) < 1e-12) break; }
    return [a * (Math.cos(E) - e), a * Math.sqrt(1 - e * e) * Math.sin(E)];
  }
  // hyperbolic: M = e sinh H − H
  let H = Math.asinh(M / e);
  for (let k = 0; k < 80; k++) { const d = (e * Math.sinh(H) - H - M) / (e * Math.cosh(H) - 1); H -= d; if (Math.abs(d) < 1e-12) break; }
  const ah = q / (e - 1);
  return [ah * (e - Math.cosh(H)), ah * Math.sqrt(e * e - 1) * Math.sinh(H)];
}

/** Rotate a point in the orbital plane by ω, i, Ω into the reference frame. */
function toFrame(x: number, y: number, w: number, i: number, om: number): V3 {
  const cw = Math.cos(w), sw = Math.sin(w), ci = Math.cos(i), si = Math.sin(i), co = Math.cos(om), so = Math.sin(om);
  const xp = x * cw - y * sw, yp = x * sw + y * cw;
  return [xp * co - yp * ci * so, xp * so + yp * ci * co, yp * si];
}

/** From a reference plane given by its pole (RA/Dec, ICRF) into the ecliptic: the node of the plane on the
 * equator is the x axis, as in JPL's satellite element tables. */
function fromPlane(v: V3, pole: [number, number]): V3 {
  const a = pole[0] * D2R, d = pole[1] * D2R;
  const p: V3 = [Math.cos(d) * Math.cos(a), Math.cos(d) * Math.sin(a), Math.sin(d)];
  const n: V3 = [-Math.sin(a), Math.cos(a), 0];
  const m: V3 = [p[1] * n[2] - p[2] * n[1], p[2] * n[0] - p[0] * n[2], p[0] * n[1] - p[1] * n[0]];
  return eqToEcl([n[0] * v[0] + m[0] * v[1] + p[0] * v[2], n[1] * v[0] + m[1] * v[1] + p[1] * v[2], n[2] * v[0] + m[2] * v[1] + p[2] * v[2]]);
}

/** IAU WGCCRE 2015 rotation poles (RA, Dec in degrees, ICRF), for axial tilt, Saturn's rings and the latitude of a pass. */
export const POLE: Record<string, [number, number]> = {
  sun: [286.13, 63.87], mercury: [281.0103, 61.4155], venus: [272.76, 67.16], earth: [0, 90], moon: [266.86, 65.64],
  mars: [317.681, 52.887], jupiter: [268.057, 64.495], saturn: [40.589, 83.537], uranus: [257.311, -15.175],
  neptune: [299.36, 43.46], pluto: [132.993, -6.163], ceres: [291.418, 66.764], vesta: [309.031, 42.235],
};
/** A body's rotation pole as a unit vector in ecliptic J2000 (the ecliptic pole's own direction when not listed). */
export function poleEcl(id: string): V3 {
  const p = POLE[id] ?? [270, 66.56], a = p[0] * D2R, d = p[1] * D2R;
  return eqToEcl([Math.cos(d) * Math.cos(a), Math.cos(d) * Math.sin(a), Math.sin(d)]);
}
/** Height above a body's surface of a point `rel` (km, ecliptic, from its centre). A giant planet is flattened, so the
 *  surface is the spheroid through its equatorial radius and its polar radius (mean r³ / equatorial r²), at the
 *  point's latitude; a body with no equatorial radius is taken as a sphere. */
export function altitude(b: Body, rel: V3): number {
  const r = b.f.r?.[0], req = b.f.req?.[0], d = Math.hypot(rel[0], rel[1], rel[2]);
  if (typeof r !== 'number') return NaN;
  if (typeof req !== 'number' || req <= r) return d - r;
  const rp = r ** 3 / req ** 2, p = poleEcl(b.id), s = (rel[0] * p[0] + rel[1] * p[1] + rel[2] * p[2]) / d;   // sin(latitude)
  return d - (req * rp) / Math.hypot(rp * Math.sqrt(1 - s * s), req * s);
}

const K = 0.01720209895; // Gaussian gravitational constant, rad/day (au^1.5)

/** Position relative to the body's parent, in km. */
export function orbitPos(o: Orbit, jd: number, parent?: string, M?: number): V3 {
  const dt = jd - o.epoch;
  if (o.frame === 'helio') {
    const e = o.e, q = o.q ?? (o.a! * (1 - e));
    let Mrad: number;
    if (M !== undefined) Mrad = M;
    else if (e < 1) {
      const n = o.n ?? (K / Math.pow(o.a!, 1.5)) / D2R;
      Mrad = ((o.ma ?? 0) + n * dt) * D2R;
    } else {
      const n = K / Math.pow(q / (e - 1), 1.5);
      Mrad = n * (jd - (o.tp ?? o.epoch));
    }
    const [x, y] = planeXY(e, Mrad, o.a ?? q / (1 - e), q);
    const v = toFrame(x, y, o.w * D2R, o.i * D2R, o.om * D2R);
    return [v[0] * AU, v[1] * AU, v[2] * AU];
  }
  // moons: mean elements, with the node regressing and the periapsis advancing at the periods JPL gives
  const yr = dt / 365.25;
  const w = (o.w + (o.Pw ? (360 * yr) / o.Pw : 0)) * D2R;
  const om = (o.om - (o.Pn ? (360 * yr) / o.Pn : 0)) * D2R;
  const Mr = M !== undefined ? M : ((o.ma ?? 0) + (360 * dt) / (o.P ?? 1)) * D2R;
  const [x, y] = planeXY(o.e, Mr, o.a!, o.a! * (1 - o.e));
  const v = toFrame(x, y, w, o.i * D2R, om);
  if (o.frame === 'ecl') return v;
  const pole = o.pole ?? POLES[parent ?? ''] ?? [0, 90];
  return fromPlane(v, pole);
}

/** Points around a whole orbit (relative to the parent, km); a hyperbolic path is drawn out to `rmaxAu`. */
export function orbitPath(o: Orbit, jd: number, parent?: string, n = 256, rmaxAu = 60): V3[] {
  const pts: V3[] = [];
  if (o.frame === 'helio' && o.e >= 1) {
    const e = o.e, q = o.q!, ah = q / (e - 1);
    const Hmax = Math.acosh(Math.min(1e6, (rmaxAu / ah + 1) / e));
    for (let k = 0; k <= n; k++) {
      const H = -Hmax + (2 * Hmax * k) / n;
      pts.push(orbitPos(o, jd, parent, e * Math.sinh(H) - H));
    }
    return pts;
  }
  for (let k = 0; k <= n; k++) {
    // sample evenly in eccentric anomaly, so the far end of a long ellipse is not left with a handful of points
    const E = (2 * Math.PI * k) / n, M = E - o.e * Math.sin(E);
    pts.push(orbitPos(o, jd, parent, M));
  }
  return pts;
}

const engineCache = new Map<string, V3>();
let cacheJd = NaN;

/** Heliocentric position (km, ecliptic J2000) of any body at `jd`. */
export function helioPos(b: Body, jd: number, lookup: (id: string) => Body | undefined): V3 {
  if (jd !== cacheJd) { engineCache.clear(); cacheJd = jd; }
  const hit = engineCache.get(b.id); if (hit) return hit;
  let p: V3;
  const t = () => A.MakeTime(dateOf(jd));
  if (b.id === 'sun') p = [0, 0, 0];
  // Horizons gives spacecraft paths in TDB, about 69 s ahead of UT: enough for a fast craft to move thousands of km
  else if (b.craft) p = craftPos(b, jd + TDB_UT / 86400, lookup);
  else if (b.id in ENGINE) p = vecKm(A.HelioVector(ENGINE[b.id], t()));
  else if (b.id === 'moon') { const e = helioPos(lookup('earth')!, jd, lookup), m = vecKm(A.GeoMoon(t())); p = [e[0] + m[0], e[1] + m[1], e[2] + m[2]]; }
  else if (b.id in GALILEAN) {
    const j = helioPos(lookup('jupiter')!, jd, lookup), s = A.JupiterMoons(t())[GALILEAN[b.id]];
    const m = vecKm(new A.Vector(s.x, s.y, s.z, s.t)); p = [j[0] + m[0], j[1] + m[1], j[2] + m[2]];
  } else if (b.orb) {
    const rel = orbitPos(b.orb, jd + TDB_UT / 86400, b.parent);   // JPL's elements count time in TDB
    if (b.parent && b.parent !== 'sun') {
      const par = helioPos(lookup(b.parent)!, jd, lookup); p = [par[0] + rel[0], par[1] + rel[1], par[2] + rel[2]];
    } else p = rel;
  } else p = [0, 0, 0];
  engineCache.set(b.id, p);
  return p;
}

/** An orbit for a body astronomy-engine moves: sampled from its own positions over one period, relative to the parent. */
export function enginePath(b: Body, jd: number, periodDays: number, parent: Body, lookup: (id: string) => Body | undefined, n = 256): V3[] {
  const pts: V3[] = [];
  for (let k = 0; k <= n; k++) {
    const t = jd - periodDays / 2 + (periodDays * k) / n;
    const p = helioPos(b, t, lookup), q = parent.id === 'sun' ? [0, 0, 0] : helioPos(parent, t, lookup);
    pts.push([p[0] - q[0], p[1] - q[1], p[2] - q[2]]);
  }
  helioPos(b, jd, lookup); // leave the cache on the current moment
  return pts;
}

export const dist = (a: V3, b: V3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

/** A spacecraft's heliocentric position at jd (TDB). Around a flyby it rides on the body as drawn, from its path
 *  relative to the body, so the encounter lines up even where the body's own place is only approximate; it eases from
 *  the path around the Sun to the flyby path over the outer sixth of the window at each end. */
export function craftPos(b: Body, jdT: number, lookup: (id: string) => Body | undefined): V3 {
  // where passes overlap (Voyager 1 met Saturn and Titan on the same day) the nearer body counts for more
  const c = b.craft!, p = trackPos(c.track, jdT);
  // in orbit about a planet: its path from the planet, which holds every loop the daily samples cut across
  for (const o of c.orbits) {
    const t = o.track; if (jdT <= t.from || jdT >= t.to) continue;
    const body = lookup(o.body); if (!body) continue;
    const bp = helioPos(body, jdT - TDB_UT / 86400, lookup), r = trackPos(t, jdT);
    const edge = 1, k = Math.min(1, (jdT - t.from) / edge, t.to >= c.track.to - 1e-3 ? 1 : (t.to - jdT) / edge), e = k * k * (3 - 2 * k);
    for (let a = 0; a < 3; a++) p[a] += (bp[a] + r[a] - p[a]) * e;
  }
  const near: { at: V3; d: number; e: number }[] = [];
  for (const f of c.flybys) {
    const t = f.track; if (jdT <= t.from || jdT >= t.to) continue;
    const body = lookup(f.body); if (!body) continue;
    const bp = helioPos(body, jdT - TDB_UT / 86400, lookup), r = trackPos(t, jdT);
    const edge = (t.to - t.from) / 6, k = Math.min(1, (jdT - t.from) / edge, (t.to - jdT) / edge);
    near.push({ at: [bp[0] + r[0], bp[1] + r[1], bp[2] + r[2]], d: Math.max(1, Math.hypot(r[0], r[1], r[2])), e: k * k * (3 - 2 * k) });
  }
  const sum: V3 = [0, 0, 0]; let wsum = 0, wmax = 0;
  const dmin = Math.min(...near.map((x) => x.d));
  for (const x of near) {
    const w = x.e * (dmin / x.d) ** 6;   // steep: each body holds the craft near its own pass
    for (let a = 0; a < 3; a++) sum[a] += x.at[a] * w;
    wsum += w; wmax = Math.max(wmax, x.e);
  }
  if (wsum > 0) for (let a = 0; a < 3; a++) p[a] += (sum[a] / wsum - p[a]) * wmax;
  return p;
}

/** TDB − UT in seconds, 2020s (TT − UT1 ≈ 69.2 s; TDB differs from TT by under 2 ms). */
export const TDB_UT = 69.2;

/** A spacecraft's position (km) at jd: the cubic Hermite through the two samples either side, with their velocities.
 *  Outside the span Horizons holds, the nearest end. */
export function trackPos(t: Track, jd: number): V3 {
  const n = t.jd.length;
  if (jd <= t.jd[0]) return [t.p[0], t.p[1], t.p[2]];
  if (jd >= t.jd[n - 1]) return [t.p[n * 3 - 3], t.p[n * 3 - 2], t.p[n * 3 - 1]];
  let lo = 0, hi = n - 1;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (t.jd[m] <= jd) lo = m; else hi = m; }
  const h = t.jd[hi] - t.jd[lo], s = (jd - t.jd[lo]) / h;
  const h00 = 2 * s ** 3 - 3 * s ** 2 + 1, h10 = s ** 3 - 2 * s ** 2 + s, h01 = -2 * s ** 3 + 3 * s ** 2, h11 = s ** 3 - s ** 2;
  const out: V3 = [0, 0, 0];
  for (let a = 0; a < 3; a++) out[a] = h00 * t.p[lo * 3 + a] + h10 * h * t.v[lo * 3 + a] + h01 * t.p[hi * 3 + a] + h11 * h * t.v[hi * 3 + a];
  return out;
}
