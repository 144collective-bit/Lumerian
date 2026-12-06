import { describe, it, expect } from 'vitest';
import { buildChart, type Birth } from '../src/natal';
import { SIGNS } from '../src/correspondences';
import { dayTransits, moonDay, signForecast, ordinal } from '../src/daily';

const birth: Birth = { id: 'c1', name: 'Me', date: '1985-07-04', time: '12:00', lat: 40.71, lon: -74.0, tz: 'America/New_York', place: 'New York', utc: Date.UTC(1985, 6, 4, 16, 0) };
const day = new Date(Date.UTC(2026, 11, 6, 12));

describe('daily readout', () => {
  it('orders today’s transits strongest first, each with a reading', () => {
    const tr = dayTransits(buildChart(birth, 'placidus'), day);
    expect(tr.length).toBeGreaterThan(0);
    for (let i = 1; i < tr.length; i++) expect(tr[i - 1].score).toBeGreaterThanOrEqual(tr[i].score);
    for (const t of tr) { expect(t.headline.length).toBeGreaterThan(3); expect(t.text.length).toBeGreaterThan(10); }
  });
  it('places the Moon in a natal house, or a solar house when the birth time is unknown', () => {
    const md = moonDay(buildChart(birth, 'placidus'), day);
    expect(md.house).toBeGreaterThanOrEqual(1); expect(md.house).toBeLessThanOrEqual(12); expect(md.solar).toBe(false);
    expect(md.text).toContain(md.sign.name);
    const noTime = moonDay(buildChart({ ...birth, time: null }, 'placidus'), day);
    expect(noTime.solar).toBe(true); expect(noTime.text).toContain('solar house');
  });
  it('writes a forecast for every sign from the day’s sky', () => {
    for (const s of SIGNS) {
      const f = signForecast(s, day);
      expect(f.lines.length).toBeGreaterThanOrEqual(3);
      expect(f.lines[0]).toMatch(/^The Moon in \w+ lights your \d+(st|nd|rd|th) house/);
      expect(f.lines[f.lines.length - 1]).toContain(s.element);
    }
  });
  it('writes ordinals', () => {
    expect([1, 2, 3, 4, 11, 12, 13, 21, 22].map(ordinal)).toEqual(['1st', '2nd', '3rd', '4th', '11th', '12th', '13th', '21st', '22nd']);
  });
});
