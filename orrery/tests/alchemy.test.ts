import { describe, it, expect } from 'vitest';
import { ELEMENTS, opposite, neighbours, courtRankOf, balanceOf, strongest, weakest, dayAlchemy, qualities } from '../src/alchemy';
import { MAKERS, wheel } from '../src/guide/alchemy-view';

describe('the elements', () => {
  it('pairs opposites that share no quality, and neighbours that share one', () => {
    expect(opposite('Fire')).toBe('Water');
    expect(opposite('Air')).toBe('Earth');
    expect(neighbours('Fire').map((n) => n.to).sort()).toEqual(['Air', 'Earth']);
    expect(neighbours('Fire').find((n) => n.to === 'Air')!.keeps).toBe('heat');
    expect(qualities('Earth')).toBe('cold and dry');
  });
  it('gives each element its court rank (Knights fiery, Queens watery, Kings airy, Pages earthy)', () => {
    expect(ELEMENTS.map(courtRankOf)).toEqual([12, 14, 13, 11]);
  });
  it('weighs a chart by element', () => {
    const b = balanceOf([{ id: 'sun', lon: 5 }, { id: 'moon', lon: 95 }, { id: 'asc', lon: 100 }, { id: 'pluto', lon: 200 }]);
    expect(b.score.Fire).toBe(3); expect(b.score.Water).toBe(6); expect(b.score.Air).toBe(0.5); expect(b.score.Earth).toBe(0);
    expect(strongest(b)).toBe('Water'); expect(weakest(b)).toBe('Earth');
  });
  it('names the element of the day from the Moon', () => {
    const d = dayAlchemy(new Date('2026-12-05T12:00:00Z'));
    expect(ELEMENTS).toContain(d.element);
    expect(d.moonSign.element).toBe(d.element);
    expect(d.prompt.endsWith('?') || d.prompt.endsWith('.')).toBe(true);
  });
});

describe('the alchemy page', () => {
  it('draws the wheel with all four elements', () => {
    const html = wheel(new Date('2026-12-05T12:00:00Z'));
    for (const e of ELEMENTS) expect(html).toContain(`data-alc="el:${e}"`);
  });
  it('asks quiz questions with one right answer among distinct options', () => {
    for (const make of MAKERS) for (let k = 0; k < 60; k++) {
      const q = make();
      expect(new Set(q.options).size, q.options.join('|')).toBe(q.options.length);
      expect(q.options.length, q.ask).toBeGreaterThanOrEqual(3);
      expect(q.right).toBeGreaterThanOrEqual(0);
      expect(q.why.length).toBeGreaterThan(10);
    }
  });
});
