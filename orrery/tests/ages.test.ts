import { describe, it, expect } from 'vitest';
import { AGES, ageAt, agesTimeline, gapIn, gapText, yearAtFrac, START, END } from '../src/guide/ages-view';

describe('ages timeline', () => {
  it('ages join without gaps', () => {
    for (let i = 1; i < AGES.length; i++) expect(AGES[i].from).toBe(AGES[i - 1].to);
  });
  it('we are in Pisces now and Aquarius after about 2600', () => {
    expect(ageAt(2026)?.name).toBe('Pisces');
    expect(ageAt(2600)?.name).toBe('Aquarius');
    expect(ageAt(-500)?.name).toBe('Aries');
  });
  it('the gap is about 24° now, near zero around 285 CE, and negative before', () => {
    expect(gapIn(2026)).toBeGreaterThan(24); expect(gapIn(2026)).toBeLessThan(24.4);
    expect(Math.abs(gapIn(285))).toBeLessThan(0.5);
    expect(gapIn(-1000)).toBeLessThan(-15);
    expect(gapText(0.1)).toBe('ring and stars lined up');
    expect(gapText(-3)).toContain('the other way');
  });
  it('draws the marker and its label', () => {
    expect(agesTimeline(2026, 2026)).toContain('ag-band on');
    expect(agesTimeline(2026, 2026)).toContain('Now · stars 24.');
    expect(agesTimeline(-500, 2026)).toContain('501 BCE · stars');
  });
  it('maps the drawing edges to the year range', () => {
    expect(yearAtFrac(14 / 340)).toBe(START);
    expect(yearAtFrac(326 / 340)).toBe(END);
  });
});
