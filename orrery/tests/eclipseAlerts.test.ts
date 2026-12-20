import { describe, it, expect } from 'vitest';
import { eclipseWeekDue, isDue, icsText } from '../src/alerts';
import { nextEclipses } from '../src/eclipses';
import type { SkyEvent } from '../src/compute';

const DAY = 864e5;
const solarAt = nextEclipses(new Date(Date.UTC(2027, 0, 15, 12))).solar.at;

describe('eclipse week alerts', () => {
  it('one for each of the next solar and lunar eclipses, opening the right page', () => {
    const due = eclipseWeekDue(Date.UTC(2027, 0, 15, 12));
    expect(due.map((d) => d.title)).toEqual(['Eclipse week: annular solar eclipse in Aquarius', 'Eclipse week: penumbral lunar eclipse in Virgo']);
    expect(due[0].url).toBe('#p=planet&id=sun&s=eclipse');
    expect(due[1].url).toBe('#p=planet&id=moon&s=eclipse');
    expect(due[0].t).toBe(solarAt - 7 * DAY);
    expect(due[0].until).toBe(solarAt);
  });

  it('goes off at the start of the week, catches up during it, and not after the eclipse', () => {
    const d = eclipseWeekDue(Date.UTC(2027, 0, 15, 12))[0];
    expect(isDue(d, d.t - 2 * 3600e3, 60)).toBe(false); // too early for a 1-hour lead
    expect(isDue(d, d.t - 30 * 60e3, 60)).toBe(true);   // within the lead
    expect(isDue(d, d.t + 3 * DAY, 60)).toBe(true);     // the app first opened mid-week
    expect(isDue(d, solarAt + 60e3, 60)).toBe(false);   // the eclipse has passed
    expect(isDue(d, d.t - 23 * 3600e3, 1440)).toBe(true); // "1 day before"
  });

  it('other alerts keep their 20-minute window', () => {
    const d = { id: 'x', t: 1e12, title: '', body: '' };
    expect(isDue(d, 1e12 + 19 * 60e3, 0)).toBe(true);
    expect(isDue(d, 1e12 + 21 * 60e3, 0)).toBe(false);
  });

  it('a passed eclipse drops out', () => {
    expect(eclipseWeekDue(solarAt + 60e3).some((d) => d.title.includes('solar'))).toBe(false);
  });
});

describe('calendar file', () => {
  it('adds an all-day "Eclipse week begins" entry for each eclipse', () => {
    const ev: SkyEvent[] = [
      { t: solarAt, kind: 'eclipse', body: 'sun', glyphs: '☉ ◑', text: 'Annular solar eclipse' },
      { t: solarAt + DAY, kind: 'lunation', body: 'moon', glyphs: '●', text: 'New Moon in Aquarius' },
    ] as SkyEvent[];
    const { text, count } = icsText(ev, 60, 0);
    expect(count).toBe(3);
    expect(text).toContain('SUMMARY:Eclipse week begins: annular solar eclipse');
    const d = new Date(solarAt - 7 * DAY), ymd = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
    expect(text).toContain(`DTSTART;VALUE=DATE:${ymd}`);
    expect(text).toContain('TRIGGER:PT9H');
    expect(text.match(/BEGIN:VEVENT/g)?.length).toBe(3);
  });
});
