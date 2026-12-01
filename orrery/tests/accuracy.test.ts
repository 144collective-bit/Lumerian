// Accuracy against the Swiss Ephemeris (JPL-based files, apparent geocentric positions, true equinox of date).
// The reference values in swiss.json were produced with the `sweph` package; see scripts/swiss-reference.cjs.
// Each limit is the tolerance a professional would expect, comfortably above what the app actually achieves,
// so a regression anywhere in the calculation shows up here.
import { describe, it, expect, beforeAll } from 'vitest';
import { readFileSync } from 'fs';
import * as A from 'astronomy-engine';
import ref from './swiss.json';
import { geo, speed, declination, astro, ayanamsa, aspects, planetaryHour, loadEphemerisBlock, blockFile, ASPECT_TYPES, type BodyId } from '../src/ephemeris';
import { eventsFor, type SkyEvent } from '../src/compute';
import { SIGNS } from '../src/correspondences';
import { FIXED_STARS, starLon } from '../src/tools';

const R = ref as any;
const wrap = (x: number) => ((((x + 180) % 360) + 360) % 360) - 180;
const arcsec = (a: number, b: number) => Math.abs(wrap(a - b)) * 3600;
beforeAll(() => { for (let k = 0; k < 20; k++) { const b = readFileSync(new URL(`../public/data/ephem/${blockFile(k)}`, import.meta.url)); loadEphemerisBlock(k, b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); } });

// limit on longitude error, arcseconds
const BODIES: [string, BodyId, number][] = [
  ['sun', 'sun', 1], ['moon', 'moon', 10], ['mercury', 'mercury', 1], ['venus', 'venus', 1], ['mars', 'mars', 1],
  ['jupiter', 'jupiter', 1], ['saturn', 'saturn', 1], ['uranus', 'uranus', 1], ['neptune', 'neptune', 1], ['pluto', 'pluto', 1],
  ['meannode', 'node', 1], ['truenode', 'node', 25], ['lilith', 'lilith', 1],
  ['chiron', 'chiron', 1], ['ceres', 'ceres', 1], ['pallas', 'pallas', 1], ['juno', 'juno', 1], ['vesta', 'vesta', 1],
];

describe('positions, mid-1800 to 2200 (321 moments)', () => {
  for (const [name, id, limit] of BODIES) {
    it(`${name}: longitude within ${limit}", direction of motion and declination agree`, () => {
      astro.trueNode = name === 'truenode';
      let worst = 0, dec = 0;
      for (const p of R.positions) {
        const r = p.b[name], d = new Date(p.t);
        worst = Math.max(worst, arcsec(geo(id, d).lon, r[0]));
        if (!['meannode', 'truenode', 'lilith'].includes(name)) {
          dec = Math.max(dec, Math.abs(declination(id, d) - r[3]) * 3600);
          if (Math.abs(r[2]) > 1e-3) expect(Math.sign(speed(id, d)), `${name} direction ${new Date(p.t).toISOString()}`).toBe(Math.sign(r[2]));
        }
      }
      astro.trueNode = false;
      expect(worst).toBeLessThan(limit);
      expect(dec).toBeLessThan(limit + 5);
    });
  }
  it('sidereal zodiacs: Lahiri and Fagan-Bradley ayanamsa within 0.5"', () => {
    for (const p of R.positions) {
      const d = new Date(p.t);
      astro.zodiac = 'lahiri'; expect(Math.abs(ayanamsa(d) - p.lahiri) * 3600).toBeLessThan(0.5);
      astro.zodiac = 'fagan'; expect(Math.abs(ayanamsa(d) - p.fagan) * 3600).toBeLessThan(0.5);
    }
    astro.zodiac = 'tropical';
  });
});

describe('aspects', () => {
  it('every aspect found, with the right orb and applying or separating, at all 321 moments', () => {
    const NAME: Partial<Record<BodyId, string>> = { sun: 'sun', moon: 'moon', mercury: 'mercury', venus: 'venus', mars: 'mars', jupiter: 'jupiter', saturn: 'saturn', uranus: 'uranus', neptune: 'neptune', pluto: 'pluto', chiron: 'chiron', node: 'meannode' };
    const ids = Object.keys(NAME) as BodyId[], majors = ASPECT_TYPES.filter((t) => !t.minor);
    let checked = 0;
    for (const p of R.positions) {
      const mine = aspects(new Date(p.t));
      for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) {
        const a = p.b[NAME[ids[i]]!], b = p.b[NAME[ids[j]]!];
        const sep = Math.abs(wrap(a[0] - b[0])), next = Math.abs(wrap(a[0] + a[2] / 288 - b[0] - b[2] / 288)); // five minutes on, at the present speeds
        const type = majors.find((t) => Math.abs(sep - t.angle) <= t.orb);
        const found = mine.find((x) => (x.a === ids[i] && x.b === ids[j]) || (x.a === ids[j] && x.b === ids[i]));
        if (!type) { if (found) expect(Math.min(...majors.map((t) => Math.abs(Math.abs(sep - t.angle) - t.orb)))).toBeLessThan(0.01); continue; }
        const orb = Math.abs(sep - type.angle);
        if (type.orb - orb < 0.01) continue; // on the edge of the orb: either answer is fair
        expect(found, `${ids[i]} ${type.name} ${ids[j]} at ${new Date(p.t).toISOString()}`).toBeTruthy();
        expect(found!.type.angle).toBe(type.angle);
        expect(Math.abs(found!.orb - orb) * 3600).toBeLessThan(40);
        // a pair moving at nearly the same speed is neither clearly applying nor separating
        if (orb > 0.02 && Math.abs(a[2] - b[2]) > 1e-4) expect(found!.applying, `applying ${ids[i]}-${ids[j]} ${new Date(p.t).toISOString()}`).toBe(Math.abs(next - type.angle) < orb);
        checked++;
      }
    }
    expect(checked).toBeGreaterThan(2000);
  });
});

describe('events, 2024-2027', () => {
  const NAME: Record<string, string> = { sun: 'Sun', moon: 'Moon', mercury: 'Mercury', venus: 'Venus', mars: 'Mars', jupiter: 'Jupiter', saturn: 'Saturn', uranus: 'Uranus', neptune: 'Neptune', pluto: 'Pluto' };
  let all: SkyEvent[] = [];
  beforeAll(() => { all = []; for (let y = 0; y < 4; y++) all.push(...eventsFor(Date.UTC(2024 + y, 0, 1), y === 3 ? 365 : 366).filter((e) => e.t < Date.UTC(2025 + y, 0, 1))); }, 600000);
  const match = (refs: { t: number; key: string }[], mine: { t: number; key: string }[], minutes: number) => {
    for (const r of refs) {
      const m = mine.filter((x) => x.key === r.key).sort((a, b) => Math.abs(a.t - r.t) - Math.abs(b.t - r.t))[0];
      expect(m, `${r.key} ${new Date(r.t).toISOString()}`).toBeTruthy();
      expect(Math.abs(m.t - r.t) / 60000, `${r.key} ${new Date(r.t).toISOString()}`).toBeLessThan(minutes);
    }
  };
  it('every planetary sign change, within 3 minutes', () => match(
    R.events.ingress.filter((x: any) => x.body !== 'moon').map((x: any) => ({ t: x.t, key: `${NAME[x.body]} enters ${SIGNS[x.sign].name}` })),
    all.filter((e) => e.kind === 'ingress').map((e) => ({ t: e.t, key: e.text })), 3));
  it('every Moon sign change for four months, within 1 minute', () => {
    const from = Date.UTC(2024, 0, 1), mine = eventsFor(from, 120, true).filter((e) => e.kind === 'ingress' && e.body === 'moon');
    match(R.events.ingress.filter((x: any) => x.body === 'moon' && x.t < from + 118 * 864e5).map((x: any) => ({ t: x.t, key: `Moon enters ${SIGNS[x.sign].name}` })), mine.map((e) => ({ t: e.t, key: e.text })), 1);
  });
  it('every station, within 45 minutes (Mercury to Mars within 2)', () => {
    const mine = all.filter((e) => e.kind === 'station').map((e) => ({ t: e.t, key: e.text.replace(/ turns (\w+) in .*/, ' $1') }));
    match(R.events.station.filter((x: any) => ['mercury', 'venus', 'mars'].includes(x.body)).map((x: any) => ({ t: x.t, key: `${NAME[x.body]} ${x.retrograde ? 'retrograde' : 'direct'}` })), mine, 2);
    match(R.events.station.map((x: any) => ({ t: x.t, key: `${NAME[x.body]} ${x.retrograde ? 'retrograde' : 'direct'}` })), mine, 45);
  });
  it('every New and Full Moon, within 1 minute', () => match(R.events.lunation.map((x: any) => ({ t: x.t, key: x.phase })),
    all.filter((e) => e.kind === 'lunation').map((e) => ({ t: e.t, key: /^New/.test(e.text) ? 'new' : 'full' })), 1));
  it('every eclipse, of the right kind, within 1 minute of greatest eclipse', () => {
    const solar = (f: number) => (f & 32 ? 'hybrid' : f & 4 ? 'total' : f & 8 ? 'annular' : 'partial'), lunar = (f: number) => (f & 4 ? 'total' : f & 16 ? 'partial' : 'penumbral');
    match(R.events.eclipse.map((x: any) => ({ t: x.t, key: `${x.kind === 'solar' ? solar(x.type) : lunar(x.type)} ${x.kind}` })),
      all.filter((e) => e.kind === 'eclipse').map((e) => ({ t: e.t, key: e.text.replace(/ eclipse$/, '').toLowerCase() })), 1);
  });
  it('every exact sextile, square and trine between the Sun and planets in 2026, within 3 minutes', () => {
    const word: Record<number, string> = { 60: 'sextile', 90: 'square', 120: 'trine' };
    match(R.events.aspect.map((x: any) => ({ t: x.t, key: `${NAME[x.a]} ${word[x.angle]} ${NAME[x.b]}` })), all.filter((e) => e.kind === 'aspect').map((e) => ({ t: e.t, key: e.text })), 3);
  });
});

describe('fixed stars, sunrise and sunset', () => {
  it('all 22 fixed stars within 1" of their apparent position, 1805-2195', () => {
    for (const row of R.stars) for (const st of FIXED_STARS) expect(arcsec(starLon(st, new Date(row.t)), row.lon[st.name]), `${st.name} ${new Date(row.t).toISOString()}`).toBeLessThan(1);
  });
  it('sunrise and sunset (which set the planetary hours) within 1 minute', () => {
    for (const s of R.sun) {
      const obs = new A.Observer(s.lat, s.lon, 0);
      const rise = A.SearchRiseSet(A.Body.Sun, obs, +1, new Date(s.from), 1.5)!, set = A.SearchRiseSet(A.Body.Sun, obs, -1, new Date(s.from), 1.5)!;
      expect(Math.abs(rise.date.getTime() - s.rise) / 60000, `${s.name} rise`).toBeLessThan(1);
      expect(Math.abs(set.date.getTime() - s.set) / 60000, `${s.name} set`).toBeLessThan(1);
      const h = planetaryHour(new Date(s.rise + 60000), s.lat, s.lon)!;
      expect(Math.abs(h.sunrise.getTime() - s.rise) / 60000).toBeLessThan(1);
      expect(h.index).toBe(0);
    }
  });
});

import { SIGNS as SIGN_TABLE, decanOf, dignity } from '../src/correspondences';
describe('traditional tables', () => {
  it('rulerships, exaltations, detriments and falls are the traditional ones', () => {
    const rulers = ['mars', 'venus', 'mercury', 'moon', 'sun', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'saturn', 'jupiter'];
    const modern: Record<number, string> = { 7: 'pluto', 10: 'uranus', 11: 'neptune' };
    const exalt: Record<number, string> = { 0: 'sun', 1: 'moon', 3: 'jupiter', 5: 'mercury', 6: 'saturn', 9: 'mars', 11: 'venus' };
    SIGN_TABLE.forEach((s, i) => { expect(s.ruler).toBe(rulers[i]); expect(s.modernRuler).toBe(modern[i]); expect(s.exalt).toBe(exalt[i]); });
    expect(dignity('mars', 6)?.startsWith('Detriment')).toBe(true); expect(dignity('sun', 6)?.startsWith('Fall')).toBe(true);
    expect(dignity('venus', 11)?.startsWith('Exaltation')).toBe(true); expect(dignity('saturn', 3)?.startsWith('Detriment')).toBe(true);
    expect(dignity('moon', 7)?.startsWith('Fall')).toBe(true); expect(dignity('jupiter', 9)?.startsWith('Fall')).toBe(true);
  });
  it('decans follow the Chaldean order from Mars in the first decan of Aries', () => {
    const order = ['mars', 'sun', 'venus', 'mercury', 'moon', 'saturn', 'jupiter'];
    for (let d = 0; d < 36; d++) expect(decanOf(d * 10 + 5).ruler).toBe(order[d % 7]);
    expect(decanOf(355).ruler).toBe('mars'); // the last decan of Pisces returns to Mars
  });
  it('planetary hours: the first hour of each day belongs to its day ruler', () => {
    // London, the week of 2026-06-21 (Sunday): Sun, Moon, Mars, Mercury, Jupiter, Venus, Saturn
    const want = ['sun', 'moon', 'mars', 'mercury', 'jupiter', 'venus', 'saturn'];
    for (let k = 0; k < 7; k++) {
      const noon = new Date(Date.UTC(2026, 5, 21 + k, 12)), obs = new A.Observer(51.5, -0.13, 0);
      const rise = A.SearchRiseSet(A.Body.Sun, obs, +1, new Date(noon.getTime() - 12 * 3600e3), 1)!;
      const h = planetaryHour(new Date(rise.date.getTime() + 60000), 51.5, -0.13)!;
      expect(h.dayRuler).toBe(want[k]); expect(h.hourRuler).toBe(want[k]);
    }
  });
});
