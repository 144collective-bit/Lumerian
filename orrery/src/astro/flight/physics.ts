// The Lumen's flight model, kept free of three.js so it can be tested on its own. Distances are km, times seconds,
// positions heliocentric (the same frame and units as the rest of the 3D view). Flight is arcade, not Newtonian: the
// ship goes where it points, and its speed eases along a logarithmic scale from a crawl to 1000 times light.
import type { V3 } from '../orbits';

/** The speed of light, km/s. */
export const C = 299792.458;
/** The drive's ceiling: a thousand times the speed of light. */
export const VMAX = 1000 * C;
/** The throttle spans 0.1 km/s to 1000c, a little under ten decades. */
const LO = -1, HI = Math.log10(VMAX);

/** The seven detents on the throttle. */
export const GEARS: { v: number; label: string }[] = [
  { v: 1, label: '1 km/s' }, { v: 1000, label: '1,000 km/s' }, { v: 0.1 * C, label: '0.1c' }, { v: C, label: '1c' },
  { v: 10 * C, label: '10c' }, { v: 100 * C, label: '100c' }, { v: VMAX, label: '1000c' },
];

/** Throttle position (0 is stop, 1 is 1000c) to speed in km/s. */
export function speedOf(u: number): number { return u <= 0 ? 0 : 10 ** (LO + Math.min(1, u) * (HI - LO)); }
/** Speed in km/s to throttle position. */
export function throttleOf(v: number): number { return v <= 0 ? 0 : Math.max(1e-6, Math.min(1, (Math.log10(v) - LO) / (HI - LO))); }
/** The detent at or below a speed, or -1 below the first. */
export function gearOf(v: number): number {
  let k = -1; for (let i = 0; i < GEARS.length; i++) if (v >= GEARS[i].v * 0.999) k = i; return k;
}
/** The next detent up (dir 1) or down (dir -1) from a throttle position; below the first detent down is stop. */
export function stepGear(u: number, dir: 1 | -1): number {
  const us = GEARS.map((g) => throttleOf(g.v));
  if (dir > 0) return us.find((x) => x > u + 1e-6) ?? 1;
  const below = us.filter((x) => x < u - 1e-6); return below.length ? below[below.length - 1] : 0;
}

/** How fast the speed moves towards the throttle: decades per second. Rest to 1000c takes about six seconds. */
export const RATE = 1.6;
/** Ease a speed towards a target speed in log space; a target of 0 bleeds speed away and stops. */
export function easeSpeed(v: number, target: number, dt: number, rate = RATE): number {
  if (target <= 0) { const n = v * 10 ** (-rate * 1.5 * dt); return n < 0.05 ? 0 : n; }
  const from = Math.log10(Math.max(v, 0.05)), to = Math.log10(target), step = rate * dt;
  return Math.abs(to - from) <= step ? target : 10 ** (from + Math.sign(to - from) * step);
}

/** A sphere the ship must not enter: a body's radius with room to spare. */
export interface Obstacle { id: string; pos: V3; r: number }
/** How close the ship may come to a body's centre: a fifth of a radius above its surface, and at least 2 km. */
export const standoff = (r: number) => r * 1.2 + 2;
/** The braking time constant: speed towards a body is held to (distance left) ÷ this. */
export const TAU = 0.5;

const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const len = (a: V3) => Math.hypot(a[0], a[1], a[2]);

/** The fastest the ship may go along `dir` (a unit vector): speed towards each body is held to the distance left
 *  above its stand-off ÷ TAU, so a ship flown flat out at a planet bleeds speed and arrives instead of overshooting.
 *  Flying away from or past a body is not limited by it. Returns the limit and the body that sets it. */
export function speedCap(p: V3, dir: V3, obs: Obstacle[], tau = TAU): { cap: number; by?: string } {
  let cap = Infinity, by: string | undefined;
  for (const o of obs) {
    const d = sub(o.pos, p), dist = len(d); if (!dist) continue;
    const cos = dot(dir, d) / dist; if (cos <= 0.02) continue;
    // skimming a world close by (heading more than 60° off its centre): not braked for, the ship slides round it
    // instead (see the flight's slide along the stand-off sphere); sweep() still stops it ever entering
    if (cos < 0.5 && dist - standoff(o.r) < standoff(o.r) * 0.1) continue;
    const c = Math.max(0, dist - standoff(o.r)) / tau / cos;
    if (c < cap) { cap = c; by = o.id; }
  }
  return { cap, by };
}

/** How far the ship can move along `dir` this frame before it would enter a body's stand-off sphere, tested along the
 *  whole path, so it cannot pass through a world however far it moves in one step. A ship already inside a sphere
 *  (it began there) may leave it but not go deeper. */
export function sweep(p: V3, dir: V3, dist: number, obs: Obstacle[]): { dist: number; hit?: string } {
  let best = dist, hit: string | undefined;
  for (const o of obs) {
    const R = standoff(o.r), m = sub(p, o.pos), b = dot(m, dir), c = dot(m, m) - R * R;
    if (c <= 0) { if (b < 0) { best = 0; hit = o.id; } continue; }   // inside: only moving outward is allowed
    if (b > 0) continue;                                             // pointing away
    const disc = b * b - c; if (disc < 0) continue;
    const t = -b - Math.sqrt(disc);
    if (t >= 0 && t < best) { best = t; hit = o.id; }
  }
  return { dist: best, hit };
}

/** The distance from a point to a body's stand-off sphere (negative inside it). */
export const clearance = (p: V3, o: Obstacle) => len(sub(o.pos, p)) - standoff(o.r);
/** Close enough to have arrived: within 2% of the stand-off distance of it, or 1 km. */
export const arrived = (free: number, r: number) => free <= Math.max(1, standoff(r) * 0.02);

/** Cruise speed for an autopilot trip of `free` km: fast enough to take about four seconds, within the ceiling. */
export const cruiseFor = (free: number) => Math.min(VMAX, Math.max(1, free / 4));

/** Seconds to arrive from `free` km out at speed v: cruise until the braking zone (v × TAU), then the braking tail,
 *  which closes in on the stand-off exponentially until within the arrival margin `eps`. */
export function eta(free: number, v: number, eps = 1, tau = TAU): number {
  if (free <= eps) return 0;
  if (v <= 0) return Infinity;
  const zone = v * tau;
  return free > zone ? (free - zone) / v + tau * Math.log(zone / eps) : tau * Math.log(free / eps);
}

/** A time span in words: 1.3 ms, 2.6 s, 43 min 12 s, 4 h 10 min, 5.2 days. */
export function fmtDur(s: number): string {
  if (!isFinite(s)) return '—';
  if (s < 1) return `${+(s * 1000).toPrecision(2)} ms`;
  if (s < 60) return `${s < 10 ? s.toFixed(1) : Math.round(s)} s`;
  if (s < 3600) return `${Math.floor(s / 60)} min ${Math.round(s % 60)} s`;
  if (s < 86400 * 2) return `${Math.floor(s / 3600)} h ${Math.round((s % 3600) / 60)} min`;
  if (s < 86400 * 365.25 * 2) return `${+(s / 86400).toPrecision(3)} days`;
  return `${+(s / (86400 * 365.25)).toPrecision(3)} years`;
}

/** A speed as the HUD writes it: the big number and its unit, and a line beneath. */
export function fmtSpeed(v: number): { big: string; unit: string; sub: string } {
  const kms = (x: number) => x.toLocaleString('en-GB', { maximumFractionDigits: x < 10 ? 2 : 0 });
  if (v >= 0.1 * C) {
    const c = v / C;
    return { big: c >= 100 ? Math.round(c).toLocaleString('en-GB') : c.toPrecision(3), unit: 'c', sub: `${kms(v)} km/s` };
  }
  return { big: kms(v), unit: 'km/s', sub: v ? `${(v / C).toPrecision(2)}c` : 'Holding' };
}

/** A distance in words: 412.6 million km, 4.28 billion km, 12,400 km. */
export function fmtDist(km: number): string {
  if (km >= 1e9) return `${(km / 1e9).toPrecision(3)} billion km`;
  if (km >= 1e6) return `${(km / 1e6).toPrecision(4)} million km`;
  return `${Math.max(0, Math.round(km)).toLocaleString('en-GB')} km`;
}
