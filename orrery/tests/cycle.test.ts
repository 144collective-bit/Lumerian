// The planet page's cycle search: the sign a body entered and will leave, its stations either side of now,
// and the exact aspects ahead, checked for consistency against the positions themselves.
import { describe, it, expect, beforeAll } from 'vitest';
import { readFileSync } from 'fs';
import { geo, speed, loadEphemerisBlock, blockFile, type BodyId } from '../src/ephemeris';
import { cycle } from '../src/compute';

beforeAll(() => { for (const k of [9, 10, 11]) { const b = readFileSync(new URL(`../public/data/ephem/${blockFile(k)}`, import.meta.url)); loadEphemerisBlock(k, b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); } });

const T = Date.UTC(2026, 11, 18, 12);
const signAt = (id: BodyId, ms: number) => Math.floor(geo(id, new Date(ms)).lon / 30);
const sep = (a: number, b: number) => { const d = Math.abs((((a - b) % 360) + 360) % 360); return d > 180 ? 360 - d : d; };

describe('cycle', () => {
  for (const id of ['sun', 'moon', 'mercury', 'mars', 'jupiter', 'pluto'] as BodyId[]) {
    it(`${id}: entered and leaves its present sign on either side of now`, () => {
      const c = cycle(id, T), now = signAt(id, T);
      expect(c.entered && c.leaves).toBeTruthy();
      expect(c.entered!.t).toBeLessThan(T);
      expect(c.leaves!.t).toBeGreaterThan(T);
      expect(signAt(id, c.entered!.t + 120000)).toBe(now);
      expect(signAt(id, c.entered!.t - 120000)).toBe(c.entered!.sign);
      expect(signAt(id, c.leaves!.t + 120000)).toBe(c.leaves!.sign);
    });
  }
  it('finds the stations either side of now for a planet, and none for the lights', () => {
    expect(cycle('sun', T).stations).toEqual([]);
    expect(cycle('moon', T).lastStation).toBeNull();
    const c = cycle('jupiter', T), rx = speed('jupiter', new Date(T)) < 0;
    expect(c.lastStation!.t).toBeLessThan(T);
    expect(c.lastStation!.retro).toBe(rx);          // the last station turned it the way it is moving now
    expect(c.stations[0].t).toBeGreaterThan(T);
    expect(c.stations[0].retro).toBe(!rx);
    expect(c.stations[1].retro).toBe(rx);
  });
  it('lists exact aspects ahead that really are exact', () => {
    const c = cycle('mars', T);
    expect(c.exact.length).toBeGreaterThan(0);
    for (const x of c.exact) {
      expect(x.t).toBeGreaterThan(T);
      expect(Math.abs(sep(geo('mars', new Date(x.t)).lon, geo(x.b, new Date(x.t)).lon) - x.angle)).toBeLessThan(0.01);
    }
  });
});
