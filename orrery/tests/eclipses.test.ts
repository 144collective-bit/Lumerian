import { describe, it, expect } from 'vitest';
import { nextEclipses, eclipseWeek, eclipseName } from '../src/eclipses';
import { tileNote } from '../src/tileNews';
import { SIGNS } from '../src/correspondences';

const at = (iso: string) => new Date(iso);
const OTHERS = ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto'] as const;

describe('eclipses', () => {
  it('finds the February 2027 pair', () => {
    const { solar, lunar } = nextEclipses(at('2027-01-15T12:00:00Z'));
    expect(eclipseName(solar)).toBe('Annular solar eclipse');
    expect(new Date(solar.at).toISOString().slice(0, 10)).toBe('2027-02-06');
    expect(SIGNS[Math.floor(solar.lon / 30)].name).toBe('Aquarius');
    expect(eclipseName(lunar)).toBe('Penumbral lunar eclipse');
    expect(new Date(lunar.at).toISOString().slice(0, 10)).toBe('2027-02-20');
    expect(SIGNS[Math.floor(lunar.lon / 30)].name).toBe('Virgo');
  });

  it('is eclipse week only in the seven days before, and on the day', () => {
    expect(eclipseWeek(at('2027-01-20T12:00:00Z'))).toBeNull();
    expect(eclipseWeek(at('2027-02-01T12:00:00Z'))?.solar).toBe(true);
    const peak = nextEclipses(at('2027-02-01T12:00:00Z')).solar.at;
    // still gold a minute after the peak, on the same day
    expect(eclipseWeek(new Date(peak + 60e3))?.solar).toBe(true);
    // the next day the solar eclipse is gone and the lunar one is still 13 days off
    expect(eclipseWeek(new Date(peak + 2 * 864e5))).toBeNull();
    expect(eclipseWeek(at('2027-02-16T12:00:00Z'))?.solar).toBe(false);
  });
});

describe('eclipse notes on the tiles', () => {
  it('the Sun, Moon and Nodes show the eclipse first in eclipse week', () => {
    const now = at('2027-02-03T12:00:00Z');
    for (const b of ['sun', 'moon', 'node', 'snode'] as const) {
      const n = tileNote(b, now, [...OTHERS]);
      expect(n?.kind, b).toBe('eclipse');
      expect(n?.short.startsWith('◑ Solar ')).toBe(true);
      expect(n?.long).toMatch(/^annular solar eclipse in Aquarius on \w+$/);
    }
    expect(tileNote('chiron', now, [...OTHERS])?.kind).not.toBe('eclipse');
    expect(tileNote('mars', now, [...OTHERS])?.kind).not.toBe('eclipse');
  });

  it('says today once the peak has passed, and nothing outside the week', () => {
    const peak = nextEclipses(at('2027-02-01T12:00:00Z')).solar.at;
    const n = tileNote('sun', new Date(peak + 60e3), [...OTHERS]);
    expect(n?.short).toBe('◑ Solar today');
    expect(n?.long).toBe('annular solar eclipse in Aquarius today');
    expect(tileNote('sun', at('2027-01-20T12:00:00Z'), [...OTHERS])?.kind).not.toBe('eclipse');
  });

  it('a lunar eclipse reads Lunar', () => {
    const n = tileNote('moon', at('2027-02-18T12:00:00Z'), [...OTHERS]);
    expect(n?.kind).toBe('eclipse');
    expect(n?.short.startsWith('◐ Lunar ')).toBe(true);
  });
});
