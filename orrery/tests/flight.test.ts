import { describe, expect, it } from 'vitest';
import {
  C, VMAX, GEARS, speedOf, throttleOf, gearOf, stepGear, easeSpeed, standoff, speedCap, sweep, clearance, arrived,
  cruiseFor, eta, fmtDur, fmtSpeed, fmtDist, TAU, type Obstacle,
} from '../src/astro/flight/physics';
import type { V3 } from '../src/astro/orbits';

const JUP: Obstacle = { id: 'jupiter', pos: [0, 0, 0], r: 69911 };
const add = (a: V3, b: V3, s: number): V3 => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s];
const dist = (a: V3) => Math.hypot(a[0], a[1], a[2]);

describe('throttle and gears', () => {
  it('spans 0.1 km/s to 1000c on a log scale', () => {
    expect(speedOf(0)).toBe(0);
    expect(speedOf(1)).toBeCloseTo(VMAX, -3);
    expect(VMAX / C).toBeCloseTo(1000, 6);
    expect(speedOf(1e-9)).toBeCloseTo(0.1, 3);
    for (const v of [1, 1000, C, 50 * C, VMAX]) expect(speedOf(throttleOf(v)) / v).toBeCloseTo(1, 9);
  });
  it('has seven rising detents, and gearOf names them', () => {
    expect(GEARS.map((g) => g.label)).toEqual(['1 km/s', '1,000 km/s', '0.1c', '1c', '10c', '100c', '1000c']);
    for (let i = 1; i < GEARS.length; i++) expect(GEARS[i].v).toBeGreaterThan(GEARS[i - 1].v);
    expect(gearOf(0.5)).toBe(-1);
    GEARS.forEach((g, i) => expect(gearOf(g.v)).toBe(i));
    expect(gearOf(2 * C)).toBe(3);
  });
  it('steps between detents and down to a stop', () => {
    let u = 0;
    for (const g of GEARS) { u = stepGear(u, 1); expect(speedOf(u) / g.v).toBeCloseTo(1, 6); }
    expect(stepGear(u, 1)).toBe(1);
    for (let i = GEARS.length - 2; i >= 0; i--) { u = stepGear(u, -1); expect(speedOf(u) / GEARS[i].v).toBeCloseTo(1, 6); }
    expect(stepGear(u, -1)).toBe(0);
  });
  it('eases in log space: rest to 1000c in about six seconds, and bleeds to a stop', () => {
    let v = 0, t = 0;
    while (v < VMAX * 0.999 && t < 30) { v = easeSpeed(v, VMAX, 1 / 60); t += 1 / 60; }
    expect(t).toBeGreaterThan(5); expect(t).toBeLessThan(8);
    expect(easeSpeed(VMAX, VMAX, 0.1)).toBe(VMAX);
    for (let i = 0; i < 600 && v > 0; i++) v = easeSpeed(v, 0, 1 / 60);
    expect(v).toBe(0);
  });
});

describe('safe flight', () => {
  it('limits speed only towards a body, by the distance left', () => {
    const p: V3 = [1e9, 0, 0];
    const at = speedCap(p, [-1, 0, 0], [JUP]);
    expect(at.by).toBe('jupiter');
    expect(at.cap).toBeCloseTo((1e9 - standoff(JUP.r)) / TAU, 0);
    expect(speedCap(p, [1, 0, 0], [JUP]).cap).toBe(Infinity);
    expect(speedCap(p, [0, 1, 0], [JUP]).cap).toBe(Infinity);
  });
  it('sweeps the whole step, so a long jump stops at the stand-off sphere', () => {
    const p: V3 = [1e9, 0, 0];
    const s = sweep(p, [-1, 0, 0], 5e9, [JUP]);
    expect(s.hit).toBe('jupiter');
    expect(s.dist).toBeCloseTo(1e9 - standoff(JUP.r), 3);
    expect(sweep(p, [0, 1, 0], 5e9, [JUP]).hit).toBeUndefined();
    // inside the sphere it may only move outward
    const inside: V3 = [JUP.r, 0, 0];
    expect(sweep(inside, [-1, 0, 0], 100, [JUP]).dist).toBe(0);
    expect(sweep(inside, [1, 0, 0], 100, [JUP]).dist).toBe(100);
  });
  for (const dt of [1 / 120, 1 / 30, 0.25]) {
    it(`never enters a world flown flat out at 1000c (dt ${dt})`, () => {
      let p: V3 = [3e9, 4e7, 0], v = VMAX, minClear = Infinity;
      const dir: V3 = [-1, 0, 0];
      for (let i = 0; i < 4000; i++) {
        v = Math.min(easeSpeed(v, VMAX, dt), speedCap(p, dir, [JUP]).cap);
        const s = sweep(p, dir, v * dt, [JUP]);
        p = add(p, dir, s.dist);
        minClear = Math.min(minClear, clearance(p, JUP));
      }
      expect(minClear).toBeGreaterThanOrEqual(-1e-6);
      expect(dist(p)).toBeGreaterThan(standoff(JUP.r) - 1e-6);
    });
  }
});

describe('autopilot', () => {
  it('cruises at a quarter of the trip per second, within 1000c', () => {
    expect(cruiseFor(4e6)).toBe(1e6);
    expect(cruiseFor(1e12)).toBe(VMAX);
    expect(cruiseFor(0)).toBe(1);
  });
  it('arrives within a small margin of the stand-off', () => {
    expect(arrived(0, JUP.r)).toBe(true);
    expect(arrived(standoff(JUP.r) * 0.019, JUP.r)).toBe(true);
    expect(arrived(standoff(JUP.r) * 0.05, JUP.r)).toBe(false);
    expect(arrived(0.9, 0)).toBe(true);
  });
  it('flies a trip, cruise then braking, to a stop near the target in about the time it promised', () => {
    const park = JUP.r * 2;
    let p: V3 = [7.8e8, 0, 0], v = 0, t = 0;
    const dir: V3 = [-1, 0, 0], free = () => clearance(p, JUP) - park;
    const cruise = cruiseFor(free()), eps = Math.max(1, standoff(JUP.r) * 0.02);
    let promised = NaN;
    while (!arrived(free(), JUP.r) && t < 120) {
      const dt = 1 / 60;
      v = easeSpeed(v, cruise, dt);
      v = Math.min(v, speedCap(p, dir, [JUP]).cap, Math.max(0.5, free() / TAU));
      if (Number.isNaN(promised) && v >= cruise * 0.999) promised = t + eta(free(), v, eps);
      p = add(p, dir, sweep(p, dir, v * dt, [JUP]).dist);
      t += dt;
    }
    expect(arrived(free(), JUP.r)).toBe(true);
    expect(clearance(p, JUP)).toBeGreaterThan(0);
    expect(Math.abs(t - promised)).toBeLessThan(1.5);
  });
  it('estimates arrival times', () => {
    expect(eta(0, 100)).toBe(0);
    expect(eta(100, 0)).toBe(Infinity);
    expect(eta(1e9, 1e6)).toBeCloseTo((1e9 - 5e5) / 1e6 + TAU * Math.log(5e5), 6);
    expect(eta(1000, 1e6)).toBeCloseTo(TAU * Math.log(1000), 6);
  });
});

describe('formatting', () => {
  it('writes time spans', () => {
    expect(fmtDur(Infinity)).toBe('—');
    expect(fmtDur(0.0029)).toBe('2.9 ms');
    expect(fmtDur(8.13)).toBe('8.1 s');
    expect(fmtDur(43 * 60 + 12)).toBe('43 min 12 s');
    expect(fmtDur(4 * 3600 + 600)).toBe('4 h 10 min');
    expect(fmtDur(5.2 * 86400)).toBe('5.2 days');
    expect(fmtDur(26.6 * 365.25 * 86400)).toBe('26.6 years');
  });
  it('writes speeds in km/s below 0.1c and in c above', () => {
    expect(fmtSpeed(0)).toEqual({ big: '0', unit: 'km/s', sub: 'Holding' });
    expect(fmtSpeed(13007).unit).toBe('km/s');
    expect(fmtSpeed(0.884 * C)).toMatchObject({ big: '0.884', unit: 'c' });
    expect(fmtSpeed(VMAX)).toMatchObject({ big: '1,000', unit: 'c', sub: '299,792,458 km/s' });
  });
  it('writes distances', () => {
    expect(fmtDist(1.45e9)).toBe('1.45 billion km');
    expect(fmtDist(394.8e6)).toBe('394.8 million km');
    expect(fmtDist(154898.4)).toBe('154,898 km');
    expect(fmtDist(-5)).toBe('0 km');
  });
});

describe('skimming a world', () => {
  it('does not brake for a world the ship is skimming past, but still never lets it in', () => {
    const p: V3 = [standoff(JUP.r) * 1.01, 0, 0];
    // heading 80° off the centre: no braking limit from it
    const glancing: V3 = [-Math.cos(80 * Math.PI / 180), Math.sin(80 * Math.PI / 180), 0];
    expect(speedCap(p, glancing, [JUP]).cap).toBe(Infinity);
    // heading straight in: held to the distance left
    expect(speedCap(p, [-1, 0, 0], [JUP]).cap).toBeLessThan(standoff(JUP.r) * 0.02 / TAU + 1);
    // and the sweep still stops a glancing path at the sphere
    const s = sweep(p, glancing, 1e7, [JUP]);
    if (s.hit) expect(clearance(add(p, glancing, s.dist), JUP)).toBeGreaterThan(-1e-6);
  });
});
