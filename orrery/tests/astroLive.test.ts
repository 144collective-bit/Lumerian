import { describe, expect, it } from 'vitest';
import { signsLine, planetsLine, aspectsLine, housesLine, chartLine, kindLine, off, type At } from '../src/deck/astroLive';
const sky = (retro: string[] = []): At[] => (['sun', 'moon', 'mercury', 'jupiter', 'uranus', 'saturn'] as const).map((id, k) => ({ id, lon: [280, 201, 279, 146, 62, 8][k], retro: retro.includes(id) }));
const near = [{ a: 'sun', b: 'mars', name: 'Trine', orb: 0.23 }, { a: 'moon', b: 'pluto', name: 'Trine', orb: 2 }];
describe('the live lines on the Astrology page', () => {
  it('names the signs of the Sun and Moon', () => expect(signsLine(sky())).toBe('Sun in Capricorn, Moon in Libra'));
  it('says which planets are moving backwards', () => {
    expect(planetsLine(sky())).toBe('All ten moving forwards');
    expect(planetsLine(sky(['jupiter', 'uranus']))).toBe('Moving backwards: Jupiter and Uranus');
    expect(planetsLine(sky(['mercury', 'jupiter', 'uranus', 'saturn']))).toBe('4 planets moving backwards');
  });
  it('gives the closest angle, and how close', () => { expect(aspectsLine(near)).toBe('The Sun trine Mars, 0.2° from exact'); expect(aspectsLine([])).toBe('No close angles just now'); expect(off(0.04)).toBe('exact now'); });
  it('puts the Moon in a house only when there is a chart', () => {
    expect(housesLine(7)).toBe('The Moon is in your seventh house');
    expect(housesLine(null)).not.toContain('your');
  });
  it('says what the sky does to a chart', () => { expect(chartLine([{ a: 'saturn', b: 'asc', name: 'Opposition', orb: 0.2 }])).toBe('Saturn faces your rising sign'); expect(chartLine([])).toBe('A quiet sky for you today'); });
  it('counts the angles of one kind', () => { expect(kindLine(near, 'Trine')).toBe('Sun and Mars, and 1 more'); expect(kindLine(near, 'Square')).toBe('None today'); });
});
