// Quick add: plain words to an event.
import { describe, it, expect } from 'vitest';
import { parseQuick, type QuickCtx } from '../src/cal/quickadd';
import { CATS } from '../src/cal/model';

// Sunday 20 December 2026, 6 pm
const ctx: QuickCtx = { now: new Date(2026, 11, 20, 18), nextNew: '2027-01-07', nextFull: '2026-12-24', nextChrism: '2027-01-13', cats: CATS };
const q = (s: string, c: Partial<QuickCtx> = {}) => parseQuick(s, { ...ctx, ...c });
const pick = (s: string) => { const r = q(s)!; return [r.title, r.date, r.time, r.end, r.repeat?.f ?? null, r.cat ?? null]; };

describe('quick add', () => {
  it('reads a day and a time out of the words, and keeps the rest as the title', () => {
    expect(pick('Tea with Sam tomorrow 3pm')).toEqual(['Tea with Sam', '2026-12-21', '15:00', null, null, null]);
    expect(pick('dentist 24 dec 9:30-10:15 #health')).toEqual(['Dentist', '2026-12-24', '09:30', '10:15', null, 'health']);
    expect(pick('Call Mum on Friday at 3')).toEqual(['Call Mum', '2026-12-25', '15:00', null, null, null]);
    expect(pick('Walk 3-5pm')).toEqual(['Walk', '2026-12-20', '15:00', '17:00', null, null]);
    expect(pick('Lunch Jan 5 noon')).toEqual(['Lunch', '2027-01-05', '12:00', null, null, null]);
    expect(pick('Party on the 2nd of March')).toEqual(['Party', '2027-03-02', null, null, null, null]);
    expect(pick('Read in 3 days')).toEqual(['Read', '2026-12-23', null, null, null, null]);
    expect(pick('Stargazing tonight')).toEqual(['Stargazing', '2026-12-20', '20:00', null, null, null]);
    expect(pick('Review 2027-02-14 14:00')).toEqual(['Review', '2027-02-14', '14:00', null, null, null]);
    expect(pick('Market on sat')).toEqual(['Market', '2026-12-26', null, null, null, null]);
    // a weekday named on that day means a week on
    expect(pick('Rest sunday')).toEqual(['Rest', '2026-12-27', null, null, null, null]);
  });
  it('reads the Moon and the Chrism window as days, and as repeats', () => {
    expect(pick('Release ritual at the full moon')).toEqual(['Release ritual', '2026-12-24', null, null, null, null]);
    expect(pick('Intentions every new moon #ritual')).toEqual(['Intentions', '2027-01-07', null, null, 'new', 'ritual']);
    expect(pick('Rest in my Chrism window')).toEqual(['Rest', '2027-01-13', null, null, null, null]);
    expect(pick('Anointing every chrism window')).toEqual(['Anointing', '2027-01-13', null, null, 'chrism', null]);
    expect(q('Rest in my chrism window', { nextChrism: null })!.problem).toMatch(/birth chart/);
    expect(pick('Yoga every tuesday 7am')).toEqual(['Yoga', '2026-12-22', '07:00', null, 'week', null]);
    expect(pick('Journal daily 9pm')).toEqual(['Journal', '2026-12-20', '21:00', null, 'day', null]);
  });
  it('leaves words that only look like days alone', () => {
    expect(pick('Watch the sun rise')).toEqual(['Watch the sun rise', '2026-12-20', null, null, null, null]);
    expect(pick('Call May')).toEqual(['Call May', '2026-12-20', null, null, null, null]);
    expect(pick('Wedding planning #nope')).toEqual(['Wedding planning #nope', '2026-12-20', null, null, null, null]);
    expect(q('tomorrow 3pm')).toBeNull();
  });
});
