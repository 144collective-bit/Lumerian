import { describe, expect, it } from 'vitest';
import { C, VMAX } from '../src/astro/flight/physics';
import {
  BETA_VIEW, betaView, gamma, inWarp, clockRate, aberrate, unaberrate, doppler, beam, blackbody, Clocks, fmtClock,
} from '../src/astro/flight/relativity';

describe('relativity', () => {
  it('has the textbook Lorentz factors', () => {
    expect(gamma(0)).toBe(1);
    expect(gamma(0.6)).toBeCloseTo(1.25, 12);
    expect(gamma(0.8)).toBeCloseTo(5 / 3, 12);
    expect(gamma(0.99)).toBeCloseTo(7.0888, 4);
    expect(Number.isFinite(gamma(1))).toBe(true);
  });

  it('draws the sky for v/c, held at its near-light look from there through warp', () => {
    expect(betaView(0)).toBe(0);
    expect(betaView(0.5 * C)).toBeCloseTo(0.5, 12);
    expect(betaView(C)).toBe(BETA_VIEW);
    expect(betaView(VMAX)).toBe(BETA_VIEW);
  });

  it('runs the ship clock slow below c, and with Earth inside the warp bubble', () => {
    expect(inWarp(0.999 * C)).toBe(false);
    expect(inWarp(C)).toBe(true);
    expect(clockRate(0)).toBe(1);
    expect(clockRate(0.6 * C)).toBeCloseTo(1.25, 12);
    expect(clockRate(0.99999 * C)).toBeCloseTo(gamma(0.9999), 6);   // capped just short of c
    expect(clockRate(10 * C)).toBe(1);
    const k = new Clocks();
    for (let i = 0; i < 100; i++) k.tick(0.1, 0.8 * C);
    expect(k.home).toBeCloseTo(10, 9); expect(k.ship).toBeCloseTo(6, 9);
    k.reset(); expect(k.ship + k.home).toBe(0);
  });

  it('aberrates: stars crowd forward, and the inverse undoes it', () => {
    // a star at right angles in the rest frame is seen at cos θ' = β
    expect(aberrate(0, 0.9)).toBeCloseTo(0.9, 12);
    // straight ahead and straight behind stay put
    expect(aberrate(1, 0.9)).toBeCloseTo(1, 12);
    expect(aberrate(-1, 0.9)).toBeCloseTo(-1, 12);
    // at 0.99c the whole forward hemisphere fits within about 8°
    expect((Math.acos(aberrate(0, 0.99)) * 180) / Math.PI).toBeCloseTo(8.11, 2);
    for (const b of [0.1, 0.5, 0.99]) for (const c of [-0.9, -0.2, 0, 0.4, 0.95]) {
      expect(unaberrate(aberrate(c, b), b)).toBeCloseTo(c, 10);
      expect(aberrate(c, b)).toBeGreaterThanOrEqual(c);
    }
    expect(aberrate(0.3, 0)).toBe(0.3);
  });

  it('shifts light by the Doppler factor: blue ahead, red behind', () => {
    expect(doppler(1, 0.6)).toBeCloseTo(2, 12);               // √((1+β)/(1−β)) head on
    expect(doppler(-1, 0.6)).toBeCloseTo(0.5, 12);
    expect(doppler(0, 0.6)).toBeCloseTo(1 / 1.25, 12);        // the transverse shift is 1/γ
    expect(doppler(0.5, 0)).toBe(1);
    // the factor written for the seen angle equals γ(1 + β cos θ) for the rest angle
    for (const c of [-0.7, 0, 0.3, 0.9]) expect(doppler(aberrate(c, 0.8), 0.8)).toBeCloseTo(gamma(0.8) * (1 + 0.8 * c), 10);
  });

  it('beams brightness as D⁴, with a ceiling', () => {
    expect(beam(1)).toBe(1);
    expect(beam(0.5)).toBeCloseTo(1 / 16, 12);
    expect(beam(1.5)).toBeCloseTo(5.0625, 12);
    expect(beam(10)).toBe(8);
  });

  it('colours black bodies: red when cool, white near 6500 K, blue when hot', () => {
    const [r1, , b1] = blackbody(2000); expect(r1).toBe(1); expect(b1).toBeLessThan(0.2);
    const w = blackbody(6500); for (const x of w) expect(x).toBeGreaterThan(0.95);
    const [r3, , b3] = blackbody(30000); expect(b3).toBe(1); expect(r3).toBeLessThan(0.75);
    expect(blackbody(500)).toEqual(blackbody(1000));
  });

  it('writes running clocks', () => {
    expect(fmtClock(0)).toBe('0 s');
    expect(fmtClock(42.9)).toBe('42 s');
    expect(fmtClock(190)).toBe('3:10');
    expect(fmtClock(3727)).toBe('1:02:07');
  });
});
