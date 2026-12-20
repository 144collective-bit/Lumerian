// The notes on Home's planet tiles: when a body changes sign, turns, or makes an exact aspect, and where it falls in a chart.
import { describe, it, expect, beforeAll } from 'vitest';
import { readFileSync } from 'node:fs';
import { geo, loadEphemerisBlock, blockFile, type BodyId } from '../src/ephemeris';
import { soon, soonWords, nextIngress, nextStation, nextExact, tileNotes, tileNote, tileMine } from '../src/tileNews';
import type { Chart } from '../src/natal';

const DAY = 864e5;
const sep = (a: number, b: number) => { const d = (((a - b) % 360) + 360) % 360; return d > 180 ? 360 - d : d; };
beforeAll(() => { for (let k = 0; k < 20; k++) { const b = readFileSync(new URL(`../public/data/ephem/${blockFile(k)}`, import.meta.url)); loadEphemerisBlock(k, b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); } });

describe('how soon, for a tile', () => {
  const now = new Date(2026, 11, 19, 10, 0).getTime();
  it('hours, today, tomorrow, a weekday, then days', () => {
    expect(soon(now + 5 * 36e5, now)).toBe('5h');
    expect(soon(now + 13 * 36e5, now)).toBe('today');
    expect(soon(now + DAY, now)).toBe('tmrw');
    expect(soon(now + 3 * DAY, now)).toBe(new Date(now + 3 * DAY).toLocaleDateString(undefined, { weekday: 'short' }));
    expect(soon(now + 9 * DAY, now)).toBe('9d');
  });
});

describe('what is coming', () => {
  it('the Sun enters Capricorn at the December solstice 2026 (21 Dec, 20:50 UT)', () => {
    const r = nextIngress('sun', new Date(Date.UTC(2026, 11, 19)), 7 * DAY)!;
    expect(r.sign).toBe(9);
    expect(Math.abs(r.at - Date.UTC(2026, 11, 21, 20, 50)) / 6e4).toBeLessThan(10);
  });
  it('Mercury stations retrograde on 24 Oct 2026, and nothing is found where there is no station', () => {
    const r = nextStation('mercury', new Date(Date.UTC(2026, 9, 20)), 7)!;
    expect(r.toRetro).toBe(true);
    expect(Math.abs(r.at - Date.UTC(2026, 9, 24, 7)) / DAY).toBeLessThan(0.5);
    expect(nextStation('sun', new Date(), 7)).toBeNull();
    expect(nextStation('mercury', new Date(Date.UTC(2026, 0, 1)), 7)).toBeNull();
  });
  it('an exact aspect found is exact at the moment given', () => {
    const bodies: BodyId[] = ['sun', 'mercury', 'venus', 'mars', 'jupiter', 'saturn'];
    let found = 0;
    for (let d = 0; d < 60 && found < 6; d += 3) {
      const now = new Date(Date.UTC(2026, 0, 1) + d * DAY);
      for (const a of bodies) for (const b of bodies) {
        if (a >= b) continue;
        const x = nextExact(a, b, now, 3 * DAY); if (!x) continue;
        const ang = { '☌': 0, '⚹': 60, '□': 90, '△': 120, '☍': 180 }[x.glyph]!;
        expect(Math.abs(sep(geo(a, new Date(x.at)).lon, geo(b, new Date(x.at)).lon) - ang)).toBeLessThan(0.02);
        found++;
      }
    }
    expect(found).toBeGreaterThan(0);
  });
  it('gives each tile at most one short note, quickly', () => {
    const bodies: BodyId[] = ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto'];
    const t = performance.now(), notes = tileNotes(bodies, new Date(Date.UTC(2026, 11, 19, 12)));
    expect(performance.now() - t).toBeLessThan(400);
    expect(notes.get('sun')?.short).toMatch(/^→ ♑/);
    expect(notes.get('moon')?.kind).toBe('ingress');
    for (const n of notes.values()) expect(n.short.length).toBeLessThanOrEqual(12);
  });
});

describe('in your chart', () => {
  const chart = { cusps: Array.from({ length: 12 }, (_, i) => i * 30), placements: [{ id: 'venus', lon: 100, retro: false, house: 4 }, { id: 'mars', lon: 200, retro: false, house: 7 }] } as unknown as Chart;
  it('the house a longitude falls in, and the closest touch within a degree', () => {
    expect(tileMine(45, chart).house).toBe(2);
    expect(tileMine(220.6, chart).touch).toMatchObject({ point: 'venus', name: 'trine' });
    expect(tileMine(200.4, chart).touch).toMatchObject({ point: 'mars', name: 'conjunct' });
    expect(tileMine(150, chart).touch).toBeNull();
    expect(tileMine(10, { ...chart, cusps: null } as Chart).house).toBeNull();
  });
});

describe('notes for Chiron and the Nodes', () => {
  const P = ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto'] as BodyId[];
  it('says a weekday as a day, never as a count', () => {
    const now = Date.UTC(2026, 11, 20, 12), wed = Date.UTC(2026, 11, 23, 15);
    expect(soon(wed, now)).toMatch(/^[A-Z][a-z]{2}$/);
    expect(soonWords(wed, now)).toBe(`on ${soon(wed, now)}`);
    expect(soonWords(now + 5 * 3600e3, now)).toBe('in 5 hours');
    expect(soonWords(now + 9 * 864e5, now)).toBe('in 9 days');
  });
  it('gives the North and South Node mirrored aspects, and never a station', () => {
    const at = new Date(Date.UTC(2026, 11, 21, 0)), n = tileNotes([...P, 'chiron', 'node', 'snode'], at, P);
    expect(n.get('node')?.kind).toBe('aspect');
    expect(n.get('node')?.short).toMatch(/^⚹ ☿/);
    expect(n.get('snode')?.short).toMatch(/^△ ☿/);
    for (let d = 0; d < 120; d += 3) expect(tileNote('node', new Date(Date.UTC(2026, 11, 20) + d * 864e5), P)?.kind ?? 'none').not.toBe('station');
  });
  it('gives Chiron its station', () => {
    expect(tileNote('chiron', new Date(Date.UTC(2026, 11, 31, 0)), P)).toMatchObject({ kind: 'station', long: expect.stringMatching(/^turns direct on [A-Z][a-z]{2}$/) });
  });
});
