import { describe, it, expect } from 'vitest';
import { AGES, ageAt, agesTimeline } from '../src/guide/ages-view';

describe('ages timeline', () => {
  it('ages join without gaps', () => {
    for (let i = 1; i < AGES.length; i++) expect(AGES[i].from).toBe(AGES[i - 1].to);
  });
  it('we are in Pisces now and Aquarius after about 2600', () => {
    expect(ageAt(2026)?.name).toBe('Pisces');
    expect(ageAt(2600)?.name).toBe('Aquarius');
    expect(ageAt(-500)?.name).toBe('Aries');
  });
  it('draws the current age and the gap', () => {
    const svg = agesTimeline(new Date('2026-12-06T00:00:00Z'), 24.2);
    expect(svg).toContain('ag-band on');
    expect(svg).toContain('stars 24.2° off the ring');
    expect(svg).toContain('It is in Pisces now.');
  });
});
