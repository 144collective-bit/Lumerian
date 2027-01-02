// The calendar: events and their repeats (by the clock and by the Moon), and the searches behind the views, each
// checked against the positions themselves rather than against stored answers.
import { describe, it, expect, beforeAll, beforeEach } from 'vitest';
import { readFileSync } from 'fs';
import type { LunarIndex, Repeat } from '../src/cal/model';
const mem = new Map<string, string>();
(globalThis as unknown as { localStorage: Storage }).localStorage = {
  getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v), removeItem: (k: string) => void mem.delete(k),
  clear: () => mem.clear(), key: () => null, length: 0,
} as Storage;
const { geo, speed, loadEphemerisBlock, blockFile, voidOfCourse } = await import('../src/ephemeris');
const M = await import('../src/cal/model');
const S = await import('../src/cal/astro');

beforeAll(() => { for (const k of [9, 10, 11]) { const b = readFileSync(new URL(`../public/data/ephem/${blockFile(k)}`, import.meta.url)); loadEphemerisBlock(k, b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); } });
beforeEach(() => mem.clear());

const DAY = 864e5;
const sep = (a: number, b: number) => { const d = Math.abs((((a - b) % 360) + 360) % 360); return d > 180 ? 360 - d : d; };
const ev = (o: Partial<import('../src/cal/model').MyEvent>) => M.normalize({ id: 'x', date: '2026-01-31', time: null, text: 'Test', ...o })!;
const dates = (e: import('../src/cal/model').MyEvent, from: string, to: string, l?: import('../src/cal/model').LunarIndex) => M.occurrences(e, from, to, l).map((o) => o.date);

describe('events', () => {
  it('reads an event saved before repeats existed, and drops broken ones', () => {
    mem.set('orrery.profile', JSON.stringify({ events: [{ id: 'a', date: '2026-12-01', time: '09:30', text: 'Old' }, { id: 'b', date: 'soon', time: null, text: 'Bad' }, { id: 'c', date: '2026-12-02', time: '25:00', text: '  Trim  ' }] }));
    const all = M.loadEvents();
    expect(all).toHaveLength(2);
    expect(all[0]).toEqual({ id: 'a', date: '2026-12-01', time: '09:30', text: 'Old' });
    expect(all[1].time).toBeNull(); expect(all[1].text).toBe('Trim');
  });
  it('keeps the profile’s other fields and its own categories when events are saved', () => {
    mem.set('orrery.profile', JSON.stringify({ name: 'Ada', me: 'c1', starred: ['major-00'], events: [] }));
    const c = M.addCat('Dreams', '#123456');
    M.putEvent(ev({ id: 'n', cat: c.id }));
    const p = JSON.parse(mem.get('orrery.profile')!);
    expect(p.name).toBe('Ada'); expect(p.starred).toEqual(['major-00']); expect(p.cats[0].name).toBe('Dreams'); expect(p.events[0].cat).toBe(c.id);
    expect(M.catOf(c.id).color).toBe('#123456');
  });
  it('removes and restores, and takes single days out of a repeat', () => {
    M.putEvent(ev({ id: 'r', repeat: { f: 'day' } }));
    M.skipDay('r', '2026-02-02');
    expect(dates(M.getEvent('r')!, '2026-02-01', '2026-02-03')).toEqual(['2026-02-01', '2026-02-03']);
    const gone = M.removeEvent('r');
    expect(M.loadEvents()).toHaveLength(0);
    M.putEvent(gone!); expect(M.loadEvents()).toHaveLength(1);
  });
});

describe('repeats by the clock', () => {
  it('daily and weekly, jumping straight to a far range', () => {
    expect(dates(ev({ repeat: { f: 'week', n: 2 } }), '2026-02-01', '2026-03-01')).toEqual(['2026-02-14', '2026-02-28']);
    expect(dates(ev({ date: '2000-01-01', repeat: { f: 'day', n: 3 } }), '2026-12-20', '2026-12-25')).toHaveLength(2);
  });
  it('monthly on the 31st happens only in months that have one; yearly on 29 February only in leap years', () => {
    expect(dates(ev({ repeat: { f: 'month' } }), '2026-01-01', '2026-06-30')).toEqual(['2026-01-31', '2026-03-31', '2026-05-31']);
    expect(dates(ev({ date: '2024-02-29', repeat: { f: 'year' } }), '2024-01-01', '2032-12-31')).toEqual(['2024-02-29', '2028-02-29', '2032-02-29']);
  });
  it('stops at a count or a last day', () => {
    expect(dates(ev({ repeat: { f: 'day', count: 3 } }), '2026-01-01', '2026-12-31')).toEqual(['2026-01-31', '2026-02-01', '2026-02-02']);
    expect(dates(ev({ repeat: { f: 'week', until: '2026-02-14' } }), '2026-01-01', '2026-12-31')).toEqual(['2026-01-31', '2026-02-07', '2026-02-14']);
  });
  it('an all-day event over several days touches each of them; a timed one past midnight ends the next day', () => {
    const o = M.occurrences(ev({ endDate: '2026-02-02' }), '2026-02-01', '2026-02-01');
    expect(o).toHaveLength(1); expect(o[0].last).toBe('2026-02-02');
    const n = M.occurrences(ev({ time: '23:00', end: '01:00' }), '2026-01-31', '2026-01-31')[0];
    expect((n.stop - n.start) / 36e5).toBe(2); expect(n.last).toBe('2026-02-01');
  });
  it('reminders: before the start, or before nine on the day of an all-day event', () => {
    const t = M.occurrences(ev({ time: '10:00', remind: 15 }), '2026-01-31', '2026-01-31')[0];
    expect(new Date(M.remindAt(t)!).getHours() * 60 + new Date(M.remindAt(t)!).getMinutes()).toBe(9 * 60 + 45);
    const a = M.occurrences(ev({ remind: 1440 }), '2026-01-31', '2026-01-31')[0];
    expect(new Date(M.remindAt(a)!).getDate()).toBe(30);
  });
});

describe('the Moon’s month', () => {
  const from = new Date(2027, 0, 1).getTime(), L = S.lunar(from, 31, { sun: 100, moon: 200 });
  it('quarters, in order, alternate New, First, Full, Last', () => {
    const q = L.quarters.map((x) => x.q);
    for (let i = 1; i < q.length; i++) expect(q[i]).toBe((q[i - 1] + 1) % 4);
    for (const x of L.quarters) expect(sep(geo('moon', new Date(x.t)).lon - geo('sun', new Date(x.t)).lon, x.q * 90)).toBeLessThan(0.05);
  });
  it('sign changes are real: the Moon is in the old sign a minute before and the new one a minute after', () => {
    for (const m of L.moonIn) {
      expect(Math.floor(geo('moon', new Date(m.t + 60000)).lon / 30)).toBe(m.sign);
      expect(Math.floor(geo('moon', new Date(m.t - 60000)).lon / 30)).toBe((m.sign + 11) % 12);
    }
  });
  it('void-of-course spans end as the Moon changes sign and agree with the Today sheet’s search', () => {
    for (const v of L.voc) {
      expect(L.moonIn.some((m) => Math.abs(m.t - v.end) < 120000)).toBe(true);
      const t = (v.start + v.end) / 2, now = voidOfCourse(new Date(t))!;
      expect(now.voidNow).toBe(true);
      expect(Math.abs(now.ends.getTime() - v.end)).toBeLessThan(120000);
    }
  });
  it('the Chrism window is the Moon in the Sun’s sign, with the moment it passes over the Sun inside it', () => {
    expect(L.chrism.length).toBeGreaterThanOrEqual(1);
    for (const w of L.chrism) {
      expect(Math.floor(geo('moon', new Date((w.start + w.end) / 2)).lon / 30)).toBe(3); // the Sun at 100° is in Cancer
      expect((w.end - w.start) / DAY).toBeGreaterThan(1.8); expect((w.end - w.start) / DAY).toBeLessThan(3.2);
      expect(w.exact).not.toBeNull();
      expect(sep(geo('moon', new Date(w.exact!)).lon, 100)).toBeLessThan(0.01);
    }
  });
  it('lunar returns put the Moon back at its natal place', () => {
    expect(L.returns.length).toBeGreaterThanOrEqual(1);
    for (const t of L.returns) expect(sep(geo('moon', new Date(t)).lon, 200)).toBeLessThan(0.01);
  });
  it('a lunar repeat lands on each quarter, Chrism window or lunar return in range', () => {
    const idx = { quarters: L.quarters, moonIn: L.moonIn, chrism: L.chrism, returns: L.returns };
    const full = dates(ev({ date: '2026-12-01', repeat: { f: 'full' } }), '2027-01-01', '2027-01-31', idx);
    expect(full).toEqual(L.quarters.filter((q) => q.q === 2 && q.t >= from && q.t < from + 31 * DAY).map((q) => M.keyOf(new Date(q.t))));
    const ch = M.occurrences(ev({ date: '2026-12-01', repeat: { f: 'chrism' } }), '2027-01-01', '2027-01-31', idx);
    const touching = L.chrism.filter((w) => w.end > M.startOfDay('2027-01-01').getTime() && w.start < M.startOfDay('2027-02-01').getTime());
    expect(ch.length).toBe(touching.length); expect(ch[0].allDay).toBe(true);
    const exact = M.occurrences(ev({ date: '2026-12-01', repeat: { f: 'chrism' }, exact: true }), '2027-01-01', '2027-01-31', idx);
    expect(exact[0].start).toBe(touching[0].exact);
  });
});

describe('spans', () => {
  it('retrograde spans run from station to station, retrograde in the middle and direct just outside', () => {
    const r = S.retroSpans(new Date(2027, 0, 1).getTime(), 365, ['mercury', 'saturn']);
    expect(r.filter((x) => x.body === 'mercury').length).toBeGreaterThanOrEqual(3);
    for (const x of r) {
      expect(speed(x.body, new Date((x.start + x.end) / 2))).toBeLessThan(0);
      expect(speed(x.body, new Date(x.start - DAY))).toBeGreaterThan(0);
      expect(speed(x.body, new Date(x.end + DAY))).toBeGreaterThan(0);
    }
  });
  it('transit spans: in orb inside, out just outside, and exact where they say', () => {
    const pts = [{ id: 'sun', lon: 15 }, { id: 'moon', lon: 250 }];
    const spans = S.transitSpans(pts, new Date(2027, 0, 1).getTime(), 120, ['mars', 'saturn']);
    expect(spans.length).toBeGreaterThan(0);
    for (const s of spans) {
      const lon = pts.find((p) => p.id === s.b)!.lon, orb = S.SPAN_ORB[s.a]!;
      const off = (t: number) => Math.abs(sep(geo(s.a, new Date(t)).lon, lon) - s.angle);
      expect(off((s.start + s.end) / 2)).toBeLessThanOrEqual(orb + 1e-6);
      expect(off(s.start + 60000)).toBeLessThanOrEqual(orb + 1e-3);
      for (const t of s.exact) expect(off(t)).toBeLessThan(0.01);
    }
  });
  it('span arithmetic', () => {
    expect(S.intersect([[0, 10], [20, 30]], [[5, 25]])).toEqual([[5, 10], [20, 25]]);
    expect(S.outside([[2, 4], [3, 6], [8, 12]], 0, 10)).toEqual([[0, 2], [6, 8]]);
  });
});

describe('finding a good time', () => {
  it('every window is waxing, with the Moon not void and Mercury direct, inside waking hours', () => {
    const from = new Date(2027, 0, 1).getTime();
    const w = S.goodTimes({ phase: 'waxing', notVoid: true, signs: [], direct: ['mercury'], noEclipse: false, hour: null, waking: [8 * 60, 22 * 60], noHard: false, chrism: false, minMinutes: 60 }, from, 30, { place: null, points: null, sun: null, moon: null });
    expect(w.length).toBeGreaterThan(3);
    for (const x of w) for (const t of [x.start + 60000, (x.start + x.end) / 2, x.end - 60000]) {
      const d = new Date(t), mins = d.getHours() * 60 + d.getMinutes();
      expect(mins).toBeGreaterThanOrEqual(8 * 60); expect(mins).toBeLessThanOrEqual(22 * 60);
      expect(voidOfCourse(d)!.voidNow).toBe(false);
      expect(speed('mercury', d)).toBeGreaterThan(0);
      const phase = (((geo('moon', d).lon - geo('sun', d).lon) % 360) + 360) % 360;
      expect(phase).toBeLessThan(180);
    }
  });
  it('the planetary hours run sunrise to sunrise in the Chaldean order', () => {
    const d = S.sunDays(new Date(2027, 2, 21).getTime(), 2, 51.5, -0.1);
    expect(d[0]!.hours).toHaveLength(24);
    expect(d[0]!.hours[0].t).toBe(d[0]!.rise); expect(d[0]!.hours[12].t).toBe(d[0]!.set);
    const order = ['saturn', 'jupiter', 'mars', 'sun', 'venus', 'mercury', 'moon'];
    for (let i = 1; i < 24; i++) expect(order.indexOf(d[0]!.hours[i].ruler)).toBe((order.indexOf(d[0]!.hours[i - 1].ruler) + 1) % 7);
    expect(d[0]!.ruler).toBe('sun'); expect(d[1]!.ruler).toBe('moon'); // 21 March 2027 is a Sunday
    expect(d[0]!.hours[0].ruler).toBe('sun');
  });
  it('returns and progressions for a chart', () => {
    const birth = Date.UTC(1990, 5, 15, 12), pts = (id: 'sun' | 'moon' | 'jupiter' | 'saturn') => geo(id, new Date(birth)).lon;
    const hits = S.personal([{ id: 'p', utc: birth, sun: pts('sun'), moon: pts('moon'), jupiter: pts('jupiter'), saturn: pts('saturn'), me: true }], Date.UTC(2026, 0, 1), 3 * 365);
    const solar = hits.filter((h) => h.kind === 'solar');
    expect(solar).toHaveLength(3);
    for (const h of solar) expect(sep(geo('sun', new Date(h.t)).lon, pts('sun'))).toBeLessThan(0.01);
    for (const h of hits.filter((x) => x.kind === 'jupiter' || x.kind === 'saturn')) expect(sep(geo(h.kind as 'jupiter', new Date(h.t)).lon, pts(h.kind as 'jupiter'))).toBeLessThan(0.01);
  });
});

describe('calendar files', () => {
  const I = () => import('../src/cal/ics');
  const mine = (e: import('../src/cal/model').MyEvent, date = e.date) => ({ id: `ev:${e.id}:${date}`, layer: 'mine' as const, date, last: date, start: 0, end: 0, allDay: !e.time, glyph: '●', title: e.text, weight: 3, ref: { eventId: e.id, occ: date } });
  it('writes the person’s events with their repeats, days off and reminders, and reads them back', async () => {
    const { icsFor, parseIcs } = await I();
    const weekly = ev({ id: 'w', date: '2027-01-04', time: '18:30', end: '19:45', text: 'Circle; with friends, weekly', notes: 'Line one\nLine two', repeat: { f: 'week', n: 2, until: '2027-06-30' }, skip: ['2027-01-18'], remind: 30 });
    const trip = ev({ id: 't', date: '2027-03-01', endDate: '2027-03-03', text: 'Retreat' });
    const { text, count } = icsFor([mine(weekly), mine(trip)], [weekly, trip], Date.UTC(2027, 0, 1));
    expect(count).toBe(2);
    expect(text).toContain('RRULE:FREQ=WEEKLY;INTERVAL=2;UNTIL=20270630');
    expect(text).toContain('EXDATE:20270118T183000');
    expect(text).toContain('BEGIN:VALARM');
    expect(text).toContain('DTEND;VALUE=DATE:20270304'); // the day after the last day: the end is exclusive
    for (const line of text.split('\r\n')) expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75);
    const back = parseIcs(text);
    expect(back.skipped).toBe(0);
    const w = back.events.find((e) => e.text.startsWith('Circle'))!, t = back.events.find((e) => e.text === 'Retreat')!;
    expect(w).toMatchObject({ date: '2027-01-04', time: '18:30', end: '19:45', text: 'Circle; with friends, weekly', notes: 'Line one\nLine two', repeat: { f: 'week', n: 2, until: '2027-06-30' }, skip: ['2027-01-18'] });
    expect(t).toMatchObject({ date: '2027-03-01', time: null, endDate: '2027-03-03' });
    expect(parseIcs(text).events.map((e) => e.id)).toEqual(back.events.map((e) => e.id)); // the same file twice gives the same ids
  });
  it('writes a lunar repeat out one occurrence at a time', async () => {
    const { icsFor } = await I();
    const full = ev({ id: 'f', date: '2027-01-01', time: null, text: 'Full Moon circle', repeat: { f: 'full' } });
    const { text, count } = icsFor([mine(full, '2027-01-22'), mine(full, '2027-02-20')], [full]);
    expect(count).toBe(2);
    expect(text).not.toContain('RRULE');
    expect(text.match(/BEGIN:VEVENT/g)).toHaveLength(2);
  });
  it('reads other calendars: folded lines, UTC times, whole days, counts and repeats it keeps simpler', async () => {
    const { parseIcs } = await I();
    const file = ['BEGIN:VCALENDAR', 'BEGIN:VEVENT', 'UID:1', 'DTSTART:20270510T090000Z', 'DTEND:20270510T100000Z', 'SUMMARY:A long title that the other calendar fol', ' ded over two lines', 'RRULE:FREQ=DAILY;COUNT=5', 'BEGIN:VALARM', 'TRIGGER:-PT10M', 'END:VALARM', 'END:VEVENT',
      'BEGIN:VEVENT', 'UID:2', 'DTSTART;VALUE=DATE:20270601', 'SUMMARY:Holiday', 'RRULE:FREQ=WEEKLY;BYDAY=MO,WE', 'END:VEVENT',
      'BEGIN:VEVENT', 'UID:3', 'SUMMARY:No date', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
    const r = parseIcs(file);
    expect(r.skipped).toBe(1); expect(r.simplified).toBe(1);
    const a = r.events[0], at = new Date(Date.UTC(2027, 4, 10, 9));
    expect(a.text).toBe('A long title that the other calendar folded over two lines');
    expect(a.date).toBe(M.keyOf(at)); expect(a.time).toBe(`${String(at.getHours()).padStart(2, '0')}:00`);
    expect(a.repeat).toEqual({ f: 'day', n: 1, count: 5 });
    expect(r.events[1]).toMatchObject({ date: '2027-06-01', time: null, repeat: { f: 'week', n: 1 } });
  });
});

describe('the day by the hour', () => {
  it('the planetary hours of a day run without a gap from midnight to midnight, the night before included', async () => {
    const V = await import('../src/cal/views');
    const k = '2027-03-21', from = M.startOfDay(M.shiftDay(k, -1)).getTime();
    const sun = S.sunDays(from, 2, 51.5, -0.12);
    const c = { data: { from, sun } } as unknown as import('../src/cal/views').ViewCtx;
    const h = V.hoursOf(c, k), s = M.startOfDay(k).getTime(), e = M.startOfDay(M.shiftDay(k, 1)).getTime();
    expect(h[0].start).toBeLessThanOrEqual(s); expect(h[0].night).toBe(true);
    expect(h[h.length - 1].end).toBeGreaterThanOrEqual(e);
    for (let i = 1; i < h.length; i++) expect(Math.abs(h[i].start - h[i - 1].end)).toBeLessThan(60000);
    const first = h.find((x) => !x.night)!; // the day's first hour after sunrise is the Sun's on a Sunday
    expect(first.ruler).toBe('sun'); expect(Math.abs(first.start - sun[1]!.rise)).toBeLessThan(1000);
    expect(Object.keys(V.HOUR_USES).sort()).toEqual(['jupiter', 'mars', 'mercury', 'moon', 'saturn', 'sun', 'venus']);
  });
});

describe('the days around the Chrism window', () => {
  it('marks the day before the Moon enters the Sun sign and the day after it leaves', async () => {
    const D = await import('../src/cal/data');
    const start = new Date(2027, 0, 13, 21, 13).getTime(), end = new Date(2027, 0, 16, 2, 40).getTime();
    const d = { from: M.startOfDay('2027-01-01').getTime(), to: M.startOfDay('2027-02-01').getTime(), days: 31, sky: [], retro: [], personal: [], hits: [], spans: null, sun: null,
      lunar: { quarters: [], moonIn: [], voc: [], eclipses: [], days: [], chrism: [{ start, end, exact: null }], returns: [] } } as unknown as import('../src/cal/data').RangeData;
    const items = D.itemsFor(d, '2027-01-01', '2027-01-31').filter((it) => it.layer === 'chrism');
    const at = (p: string) => items.find((it) => it.id.startsWith(p))!;
    expect(at('chrismpre:')).toMatchObject({ date: '2027-01-12', last: '2027-01-12', allDay: true });
    expect(at('chrism:')).toMatchObject({ date: '2027-01-13', last: '2027-01-16' });
    expect(at('chrismpost:')).toMatchObject({ date: '2027-01-17', last: '2027-01-17', allDay: true });
    // a window just past the range still marks its eve on the range's last day
    const late = D.itemsFor({ ...d, lunar: { ...d.lunar, chrism: [{ start: new Date(2027, 1, 1, 9).getTime(), end: new Date(2027, 1, 3, 15).getTime(), exact: null }] } }, '2027-01-01', '2027-01-31');
    expect(late.filter((it) => it.layer === 'chrism').map((it) => it.id.split(':')[0])).toEqual(['chrismpre']);
  });
});

describe('the calendar at a glance (Home and the Today sheet)', () => {
  it('marks the days around a Chrism window, lists what is next, and always keeps the window in the list', async () => {
    const G = await import('../src/cal/glance');
    const evs = [1, 2, 3, 4, 5, 6].map((i) => ({ id: `g${i}`, date: '2027-01-11', time: `0${i}:00`, text: `Thing ${i}` }));
    localStorage.setItem('orrery.profile', JSON.stringify({ events: evs }));
    const now = new Date(2027, 0, 10, 12);
    const idx = { quarters: [], moonIn: [], returns: [], chrism: [{ start: new Date(2027, 0, 13, 9).getTime(), end: new Date(2027, 0, 15, 15).getTime(), exact: null }] };
    const html = G.glanceHtml(now, { idx, voc: [], sky: [] }, { max: 4 });
    const cls = (key: string) => new RegExp(`class="gl-d([^"]*)" data-gl="day/${key}"`).exec(html)?.[1].trim() ?? '';
    expect(cls('2027-01-10')).toBe('now');
    expect(cls('2027-01-12')).toBe('chr-pre');
    expect(['2027-01-13', '2027-01-14', '2027-01-15'].map(cls)).toEqual(['chr', 'chr', 'chr']);
    expect(cls('2027-01-16')).toBe('chr-post');
    // four rows: three of the six events, then the Chrism window in the last place (no chart is set, so it needs one)
    const rows = () => [...G.glanceHtml(now, { idx, voc: [], sky: [] }, { max: 4 }).matchAll(/<span class="gl-t">([^<]+)/g)].map((m) => m[1]);
    expect(rows()).toEqual(['Thing 1', 'Thing 2', 'Thing 3', 'Thing 4']);
    localStorage.setItem('orrery.charts', JSON.stringify({ charts: [{ id: 'c1', name: 'Me', date: '1990-04-12', time: '08:30', place: 'London', lat: 51.5, lon: -0.12, tz: 'Europe/London', utc: Date.UTC(1990, 3, 12, 7, 30) }], active: 'c1', system: 'placidus' }));
    localStorage.setItem('orrery.profile', JSON.stringify({ events: evs, me: 'c1' }));
    expect(rows()).toEqual(['Thing 1', 'Thing 2', 'Thing 3', 'Your Chrism window begins']);
  });
});

describe('the Chrism countdown on Home', () => {
  const chart = JSON.stringify({ charts: [{ id: 'c1', name: 'Me', date: '1990-04-12', time: '08:30', place: 'London', lat: 51.5, lon: -0.12, tz: 'Europe/London', utc: Date.UTC(1990, 3, 12, 7, 30) }], active: 'c1', system: 'placidus' });
  const now = new Date(2027, 0, 10, 12);
  const idx = { quarters: [], moonIn: [], returns: [], chrism: [{ start: new Date(2027, 0, 13, 9).getTime(), end: new Date(2027, 0, 15, 15).getTime(), exact: new Date(2027, 0, 14, 6).getTime() }] };
  it('asks for a chart when there is none', async () => {
    const G = await import('../src/cal/glance');
    expect(G.chrismCountdown(now, idx)).toContain('Add your chart');
    expect(G.chrismLine(new Date(2027, 0, 14, 3), idx)).toBeNull();
  });
  it('counts the days to the next window, and the hours left while in it', async () => {
    const G = await import('../src/cal/glance');
    localStorage.setItem('orrery.charts', chart);
    localStorage.setItem('orrery.profile', JSON.stringify({ events: [], me: 'c1' }));
    const before = G.chrismCountdown(now, idx);
    expect(before).toContain('In 3 days');
    expect(before).toContain('data-gl="lunar/2027-01-13"');
    expect(before).toContain('The Moon enters Aries');
    expect(G.chrismCountdown(new Date(2027, 0, 12, 20), idx)).toContain('Tomorrow');
    const during = G.chrismCountdown(new Date(2027, 0, 14, 3), idx);
    expect(during).toContain('Now <i>· 36 hours left</i>');
    expect(during).toContain('passes over your Sun');
    expect(G.chrismCountdown(new Date(2027, 0, 14, 9), idx)).not.toContain('passes over your Sun'); // the pass is behind
    // the Today card's line: silent until three days before, then the same times, and gone once the window has closed
    expect(G.chrismLine(new Date(2027, 0, 9, 12), idx)).toBeNull();
    expect(G.chrismLine(now, idx)).toMatchObject({ key: '2027-01-13', open: false, text: expect.stringMatching(/^Your Chrism window opens Wednesday at 9/) });
    expect(G.chrismLine(new Date(2027, 0, 12, 20), idx)!.text).toContain('opens tomorrow at');
    expect(G.chrismLine(new Date(2027, 0, 14, 3), idx)).toMatchObject({ key: '2027-01-14', open: true, text: expect.stringMatching(/^Your Chrism window is open until tomorrow at 3/) });
    expect(G.chrismLine(new Date(2027, 0, 15, 16), idx)).toBeNull();
    expect(G.chrismLine(now, null)).toBeNull();
    // still looking the Moon up: a waiting card, not a button
    expect(G.chrismCountdown(now, null)).toContain('class="gl-chrism wait"');
    // with the countdown on top, the list leaves the window's row out
    expect(G.glanceHtml(now, { idx, voc: [], sky: [] }, { countdown: true })).not.toContain('Your Chrism window begins');
    expect(G.glanceHtml(now, { idx, voc: [], sky: [] })).toContain('Your Chrism window begins');
  });
});

describe('the richer glance: tiles, the opened day, the filters and quick add', () => {
  const now = new Date(2027, 0, 10, 12); // a Sunday
  const at = (d: number, h: number, m = 0) => new Date(2027, 0, d, h, m).getTime();
  const data = {
    idx: { quarters: [{ t: at(12, 3), q: 0 }], moonIn: [{ t: at(11, 22, 15), sign: 10 }], returns: [], chrism: [] },
    voc: [{ start: at(11, 14), end: at(11, 22, 15), nextSign: 10 }],
    sky: [
      { t: at(13, 9), kind: 'station' as const, body: 'mercury' as const, glyphs: '☿ ℞', text: 'Mercury turns retrograde in Aquarius' },
      { t: at(14, 18), kind: 'ingress' as const, body: 'venus' as const, glyphs: '♀ → ♓', text: 'Venus enters Pisces' },
      { t: at(15, 6), kind: 'eclipse' as const, body: 'sun' as const, glyphs: '☉ ◑', text: 'Annular solar eclipse' },
    ],
  };
  const tile = (html: string, key: string) => new RegExp(`<button class="([^"]*)" data-gl="day/${key}"[^>]*>([\\s\\S]*?)</button>`).exec(html)!;
  it('marks each day with the Moon, the sky and the void of course', async () => {
    const G = await import('../src/cal/glance');
    const html = G.glanceParts(now, data).top;
    expect(tile(html, '2027-01-11')[1]).toContain('voc');
    expect(tile(html, '2027-01-11')[0]).toContain('entering Aquarius at');
    expect(tile(html, '2027-01-12')[1]).toContain('gl-q'); // the New Moon's day
    expect(tile(html, '2027-01-13')[2]).toMatch(/class="st">☿<sup>℞<\/sup>/);
    expect(tile(html, '2027-01-14')[2]).toContain('class="in">♀');
    expect(tile(html, '2027-01-15')[1]).toContain('gl-ecl');
    expect(tile(html, '2027-01-10')[1]).not.toContain('voc');
  });
  it('opens a day in place, with its planet, the Moon, the sky and your events to edit', async () => {
    const G = await import('../src/cal/glance');
    localStorage.setItem('orrery.profile', JSON.stringify({ events: [{ id: 'm1', date: '2027-01-11', time: '09:00', text: 'Market' }] }));
    const pv = G.glanceParts(now, data, { sel: '2027-01-11' }).top;
    expect(pv).toContain('class="gl-pv"');
    expect(pv).toContain('Day of Moon'); // a Monday
    expect(pv).toMatch(/Void of course from .+ until /);
    expect(pv).toMatch(/entering \S+ Aquarius at/);
    expect(pv).toContain('data-gl="edit/m1/2027-01-11"');
    expect(pv).toContain('data-gl="hours/2027-01-11"');
    expect(G.previewHtml('2027-01-13', now, data)).toContain('Mercury turns retrograde in Aquarius');
  });
  it('filters the list, and keeps a place for the sky in "All"', async () => {
    const G = await import('../src/cal/glance');
    const evs = [1, 2, 3, 4, 5, 6].map((i) => ({ id: `f${i}`, date: '2027-01-11', time: `0${i}:00`, text: `Thing ${i}` }));
    localStorage.setItem('orrery.profile', JSON.stringify({ events: evs }));
    const titles = () => [...G.glanceParts(now, data, { filters: true }).list.matchAll(/<span class="gl-t">([^<]+)/g)].map((m) => m[1]);
    G.setGlanceFilter('all');
    expect(titles()).toEqual(['Thing 1', 'Thing 2', 'Thing 3', 'Thing 4', 'Mercury turns retrograde in Aquarius']);
    G.setGlanceFilter('sky');
    expect(titles()).toEqual(['Mercury turns retrograde in Aquarius', 'Venus enters Pisces', 'Annular solar eclipse']);
    G.setGlanceFilter('mine');
    expect(titles()).toEqual(['Thing 1', 'Thing 2', 'Thing 3', 'Thing 4', 'Thing 5']);
    G.setGlanceFilter('moon');
    expect(titles()[0]).toBe('Moon void of course');
    G.setGlanceFilter('all');
  });
  it('adds an event from one line of words', async () => {
    const G = await import('../src/cal/glance');
    localStorage.setItem('orrery.profile', JSON.stringify({ events: [] }));
    expect(G.quickPreviewHtml('Tea with Sam tomorrow 3pm', now, data, null)).toContain('<b>Tea with Sam</b> · Tomorrow');
    const ev = G.quickSave('Tea with Sam tomorrow 3pm #study', now, data, null)!;
    expect([ev.text, ev.date, ev.time, ev.cat]).toEqual(['Tea with Sam', '2027-01-11', '15:00', 'study']);
    // a chosen day (a chip, or the day opened) wins over the words
    expect(G.quickSave('Walk', now, data, '2027-01-14')!.date).toBe('2027-01-14');
    expect(M.loadEvents().map((e) => e.text)).toEqual(['Tea with Sam', 'Walk']);
    expect(G.quickSave('tomorrow 3pm', now, data, null)).toBeNull();
  });
});

describe('today, hour by hour (the bar on Home)', () => {
  const now = new Date(2027, 0, 10, 12, 30);
  const at = (h: number, m = 0, d = 10) => new Date(2027, 0, d, h, m).getTime();
  const sunDay = (d: number, rise: number, set: number, next: number) => ({ rise, set, next, ruler: 'sun' as const,
    hours: Array.from({ length: 24 }, (_, i) => ({ t: i < 12 ? rise + (i * (set - rise)) / 12 : set + ((i - 12) * (next - set)) / 12, ruler: (['sun', 'venus', 'mercury', 'moon', 'saturn', 'jupiter', 'mars'] as const)[(i + d) % 7] })) });
  const data = {
    idx: { quarters: [], moonIn: [{ t: at(20, 15), sign: 4 }], returns: [], chrism: [] },
    voc: [{ start: at(15), end: at(20, 15), nextSign: 4 }], sky: [],
    sun: [sunDay(0, at(8, 5, 9), at(16, 0, 9), at(8, 5)), sunDay(1, at(8, 5), at(16, 0), at(8, 4, 11))],
  };
  it('shows the hour you are in, the sun, the Moon void of course and what is next today', async () => {
    const G = await import('../src/cal/glance');
    localStorage.setItem('orrery.loc', JSON.stringify({ lat: 51.5, lon: -0.12 }));
    localStorage.setItem('orrery.profile', JSON.stringify({ events: [{ id: 'w', date: '2027-01-10', time: '14:00', end: '15:30', text: 'Walk', cat: 'health' }, { id: 'x', date: '2027-01-10', time: null, text: 'Fast day' }] }));
    const html = G.todayBarHtml(now, data);
    // 12:30 falls in the 7th hour of the day ((12:30 − 8:05) / ((16:00 − 8:05) / 12) ≈ 6.7), which these made-up
    // hours give to the Sun
    expect(html).toMatch(/class="gl-tl-cur"><i aria-hidden="true">[^<]+<\/i>Hour of Sun<small>until /);
    // the hours that touch the day: yesterday's night hours from midnight on, then today's day and night hours
    const hours = html.match(/title="Hour of [^"]+"/g) ?? [];
    expect(hours.length).toBeGreaterThanOrEqual(12 + 12);
    expect(hours.length).toBeLessThanOrEqual(12 + 24);
    expect(html).toContain('class="gl-tl-voc"');
    expect(html).toContain('Next today: <b>Walk</b>');
    expect(html).toContain('All day: Fast day');
    expect(html).toContain('the Moon void of course');
    expect(html).toContain('data-gl="hours/2027-01-10"');
    // the now line sits at 12:30 of the day: 52.08%
    expect(html).toMatch(/class="gl-tl-now" data-tl-now style="left:52\.08%"/);
    // in the void: said above the bar
    expect(G.todayBarHtml(new Date(2027, 0, 10, 16), data)).toContain('Moon void of course until');
    // without a place: an offer to set one, and no hours
    localStorage.removeItem('orrery.loc');
    const bare = G.todayBarHtml(now, { ...data, sun: [] });
    expect(bare).toContain('data-gl="settings/"');
    expect(bare).not.toContain('Hour of');
  });
});

describe('the week or the month (Home)', () => {
  const now = new Date(2026, 11, 20, 12); // Sunday 20 December 2026
  const at = (m: number, d: number, h: number) => new Date(2026, m, d, h).getTime();
  const md = {
    idx: { quarters: [{ t: at(11, 9, 1), q: 0 }, { t: at(11, 17, 5), q: 1 }, { t: at(11, 24, 1), q: 2 }], moonIn: [], returns: [],
      chrism: [{ start: at(11, 17, 9), end: at(11, 19, 15), exact: null }] },
    eclipses: [{ t: at(11, 24, 1), solar: false, kind: 'penumbral' }],
  };
  const cell = (html: string, key: string) => new RegExp(`<button class="([^"]*)" data-gl="day/${key}"[^>]*>([\\s\\S]*?)</button>`).exec(html);
  it('lays a month out Monday first, with the Moon, an eclipse, your events and the Chrism window', async () => {
    const G = await import('../src/cal/glance');
    localStorage.setItem('orrery.profile', JSON.stringify({ events: [{ id: 'v', date: '2026-12-24', time: '10:00', text: 'Family visit' }] }));
    const html = G.monthHtml('2026-12', now, md, '2026-12-24');
    const keys = [...html.matchAll(/data-gl="day\/([\d-]+)"/g)].map((m) => m[1]);
    expect(keys.length).toBe(35);
    expect(keys[0]).toBe('2026-11-30'); // the Monday before the 1st (a Tuesday)
    expect(keys[34]).toBe('2027-01-03');
    expect(cell(html, '2026-11-30')![1]).toContain('out');
    expect(cell(html, '2026-12-20')![1]).toContain('now');
    expect(cell(html, '2026-12-16')![1]).toContain('chr-pre');
    expect(['17', '18', '19'].every((d) => cell(html, `2026-12-${d}`)![1].split(' ').includes('chr'))).toBe(true);
    expect(cell(html, '2026-12-20')![1]).toContain('chr-post');
    const full = cell(html, '2026-12-24')!;
    expect(full[1].split(' ')).toEqual(expect.arrayContaining(['sel', 'gl-q', 'gl-ecl']));
    expect(full[0]).toContain('aria-pressed="true"');
    expect(full[0]).toMatch(/Full Moon at [^;]+; lunar eclipse; 1 event: Family visit/);
    expect(full[2]).toContain('class="gl-dots"><i ');
    expect(cell(html, '2026-12-17')![1]).not.toContain('gl-q'); // a quarter has its Moon, but no ring
    expect((html.match(/class="gl-mc-m"/g) ?? []).length).toBe(32); // no Moon on the other days
    expect(G.monthHtml('2026-12', now, null, null)).toContain('class="gl-month wait"');
    // a month starting on a Monday needs no days before it
    expect([...G.monthHtml('2027-02', now, md, null).matchAll(/data-gl="day\/([\d-]+)"/g)][0][1]).toBe('2027-02-01');
  });
  it('steps month by month across the year', async () => {
    const G = await import('../src/cal/glance');
    expect(G.monthOf('2026-12-20')).toBe('2026-12');
    expect(G.shiftMonth('2026-12', 1)).toBe('2027-01');
    expect(G.shiftMonth('2027-01', -1)).toBe('2026-12');
    expect(G.shiftMonth('2026-03', -14)).toBe('2025-01');
  });
  it('keeps the choice of week or month, alongside the filter', async () => {
    const G = await import('../src/cal/glance');
    localStorage.removeItem('orrery.glance');
    expect(G.glanceMode()).toBe('week');
    G.setGlanceFilter('sky');
    G.setGlanceMode('month');
    expect([G.glanceMode(), G.glanceFilter()]).toEqual(['month', 'sky']);
    G.setGlanceMode('week');
    expect([G.glanceMode(), G.glanceFilter()]).toEqual(['week', 'sky']);
    G.setGlanceFilter('all');
  });
  it('shows the toggle, and the month grid in place of the week', async () => {
    const G = await import('../src/cal/glance');
    localStorage.setItem('orrery.profile', JSON.stringify({ events: [] }));
    const data = { idx: md.idx, voc: [], sky: [] };
    G.setGlanceMode('week');
    const week = G.glanceParts(now, data, { toggle: true }).top;
    expect(week).toContain('data-gl="mode/month"');
    expect(week).toContain('The next seven days');
    expect(week).not.toContain('gl-month');
    G.setGlanceMode('month');
    const month = G.glanceParts(now, data, { toggle: true, month: '2027-01', monthData: md }).top;
    expect(month).toContain('class="gl-month');
    expect(month).toContain('data-gl="mon/prev"');
    expect(month).toContain('data-gl="mon/next"');
    expect(month).toContain('data-gl="mon/now"'); // away from this month: a way back
    expect(G.glanceParts(now, data, { toggle: true, month: '2026-12', monthData: md }).top).not.toContain('data-gl="mon/now"');
    G.setGlanceMode('week');
  });
  it('keeps an opened day only in its own month, or in the coming week', async () => {
    const { staysOpen } = await import('../src/cal/glance');
    expect(staysOpen('2027-01-13', 'month', '2027-01', '2026-12-22')).toBe(true);
    expect(staysOpen('2027-01-13', 'month', '2026-12', '2026-12-22')).toBe(false);
    expect(staysOpen('2027-01-01', 'month', '2026-12', '2026-12-22')).toBe(false); // in December's grid, but January's day
    expect(['2026-12-21', '2026-12-22', '2026-12-28', '2026-12-29'].map((k) => staysOpen(k, 'week', '2026-12', '2026-12-22'))).toEqual([false, true, true, false]);
  });
  it('jumps to the next Chrism window, wherever the month grid is', async () => {
    const G = await import('../src/cal/glance');
    const win = { start: new Date(2027, 0, 13, 21).getTime(), end: new Date(2027, 0, 16, 6).getTime(), exact: null };
    const data = { idx: { ...md.idx, chrism: [...md.idx.chrism, win] }, voc: [], sky: [] };
    const jump = (at: Date, o: object = {}) => /<button class="([^"]*gl-jump[^"]*)" data-gl="([^"]+)" aria-label="([^"]+)">([\s\S]*?)<\/button>/.exec(G.glanceParts(at, data, { toggle: true, month: '2026-12', monthData: md, ...o }).top);
    G.setGlanceMode('month');
    localStorage.setItem('orrery.charts', JSON.stringify({ charts: [], active: null }));
    localStorage.setItem('orrery.profile', JSON.stringify({ events: [] }));
    expect(jump(now)).toBeNull(); // no chart, no window
    localStorage.setItem('orrery.charts', JSON.stringify({ charts: [{ id: 'c1', name: 'Me', date: '1990-04-12', time: '08:30', place: 'London', lat: 51.5, lon: -0.12, tz: 'Europe/London', utc: Date.UTC(1990, 3, 12, 7, 30) }], active: 'c1', system: 'placidus' }));
    localStorage.setItem('orrery.profile', JSON.stringify({ events: [], me: 'c1' }));
    const j = jump(now)!; // December's window is over: the next one is in January
    expect(j[2]).toBe('chrism/2027-01-13');
    expect(j[3]).toContain('next Chrism window');
    expect(j[1]).not.toContain(' on');
    expect(jump(now, { month: '2027-01', sel: '2027-01-13' })![1]).toContain(' on'); // there already
    const during = jump(new Date(2026, 11, 18, 12))!;
    expect([during[2], during[4].endsWith('now')]).toEqual(['chrism/2026-12-18', true]);
    const before = jump(new Date(2026, 11, 17, 7))!; // it begins at 9 today: not now yet
    expect([before[2], before[4].endsWith('now')]).toEqual(['chrism/2026-12-17', false]);
    expect(G.glanceParts(now, null, { toggle: true }).top).not.toContain('gl-jump'); // still looking the Moon up
    G.setGlanceMode('week');
    expect(G.glanceParts(now, data, { toggle: true }).top).not.toContain('gl-jump');
  });
  it('says how to add to a day by holding it, until it has been done once', async () => {
    const G = await import('../src/cal/glance');
    localStorage.removeItem('orrery.glance');
    const data = { idx: md.idx, voc: [], sky: [] };
    G.setGlanceMode('month');
    const top = () => G.glanceParts(now, data, { toggle: true, month: '2026-12', monthData: md }).top;
    expect(top()).toContain('class="gl-mhint"');
    expect(G.glanceParts(now, data, { month: '2026-12', monthData: md }).top).not.toContain('gl-mhint'); // the Today sheet: no holding
    G.noteHeld();
    expect(top()).not.toContain('gl-mhint');
    expect(G.glanceMode()).toBe('month'); // the other choices are kept
    G.setGlanceMode('week');
  });
  it('offers the held day in quick add, and asks what it is', async () => {
    const G = await import('../src/cal/glance');
    localStorage.setItem('orrery.profile', JSON.stringify({ events: [] }));
    const data = { idx: md.idx, voc: [], sky: [] };
    const chips = G.quickChipsHtml(now, data, '2027-01-13', null);
    expect(chips).toMatch(/class="gl-chip on" data-gl="qa-day\/2027-01-13" aria-pressed="true">[^<]*13</);
    expect((chips.match(/qa-day\/2027-01-13/g) ?? []).length).toBe(1);
    expect(G.quickPreviewHtml('', now, data, '2026-12-22')).toContain('For <b>Tuesday</b>: say what it is');
    expect(G.quickPreviewHtml('', now, data, null)).toContain('Try “Tea with Sam');
    expect(G.quickSave('Candle', now, data, '2027-01-13')!.date).toBe('2027-01-13');
  });
});

describe('moving an event to another day', () => {
  const put = (events: object[]) => localStorage.setItem('orrery.profile', JSON.stringify({ events }));
  const days = (from: string, to: string, lunar?: LunarIndex) => M.allOccurrences(from, to, lunar).map((o) => `${o.ev.text} ${o.date}${o.last > o.date ? `/${o.last}` : ''}${o.time ? ` ${o.time}` : ''}`);
  const on = (id: string, date: string, lunar?: LunarIndex) => M.occurrences(M.getEvent(id)!, date, date, lunar).find((o) => o.date === date)!;
  it('keeps the time and the length, and can be undone', () => {
    put([{ id: 'a', date: '2026-12-21', time: '19:00', end: '20:30', text: 'Circle', cat: 'ritual', remind: 60 }, { id: 'v', date: '2026-12-24', time: null, endDate: '2026-12-27', text: 'Visit' }]);
    const before = M.loadEvents();
    const r = M.moveOccurrence(on('a', '2026-12-21'), '2027-01-02')!;
    expect(M.getEvent('a')).toMatchObject({ id: 'a', date: '2027-01-02', time: '19:00', end: '20:30', cat: 'ritual', remind: 60 });
    r.undo();
    expect(M.loadEvents()).toEqual(before);
    M.moveOccurrence(on('v', '2026-12-24'), '2026-12-30');
    expect(days('2026-12-20', '2027-01-10')).toEqual(['Circle 2026-12-21 19:00', 'Visit 2026-12-30/2027-01-02']);
  });
  it('moves one time of a repeat, or every time', () => {
    put([{ id: 'w', date: '2026-12-07', time: '07:00', text: 'Practice', repeat: { f: 'week', n: 1, until: '2027-01-11' }, skip: ['2026-12-28'] }]);
    const before = M.loadEvents();
    const one = M.moveOccurrence(on('w', '2026-12-14'), '2026-12-16')!;
    expect(days('2026-12-07', '2027-01-20')).toEqual(['Practice 2026-12-07 07:00', 'Practice 2026-12-16 07:00', 'Practice 2026-12-21 07:00', 'Practice 2027-01-04 07:00', 'Practice 2027-01-11 07:00']);
    expect(one.ev.repeat).toBeUndefined();
    one.undo();
    expect(M.loadEvents()).toEqual(before);
    M.moveOccurrence(on('w', '2026-12-14'), '2026-12-16', true);
    // the day off and the last day move along
    expect(days('2026-12-07', '2027-01-20')).toEqual(['Practice 2026-12-09 07:00', 'Practice 2026-12-16 07:00', 'Practice 2026-12-23 07:00', 'Practice 2027-01-06 07:00', 'Practice 2027-01-13 07:00']);
  });
  it('keeps a monthly repeat on the chosen day of the month, across a month’s end too', () => {
    put([{ id: 'm', date: '2026-11-30', time: null, text: 'Rent', repeat: { f: 'month', n: 1 }, skip: ['2026-12-30'] }]);
    M.moveOccurrence(on('m', '2027-01-30'), '2027-02-02', true);
    expect(days('2026-11-01', '2027-04-30')).toEqual(['Rent 2026-12-02', 'Rent 2027-02-02', 'Rent 2027-03-02', 'Rent 2027-04-02']);
    put([{ id: 'm', date: '2027-02-10', time: null, text: 'Rent', repeat: { f: 'month', n: 1 } }]);
    M.moveOccurrence(on('m', '2027-03-10'), '2027-03-31', true); // February has no 31st
    expect(days('2027-01-01', '2027-06-30')).toEqual(['Rent 2027-03-31', 'Rent 2027-05-31']);
  });
  it('moves only the one time of what follows the Moon, or is on every day', () => {
    const t = (m: number, d: number, h: number) => new Date(2026, m, d, h).getTime();
    const lunar = { ...M.EMPTY_LUNAR, quarters: [{ t: t(11, 24, 1), q: 2 }, { t: t(12, 22, 12), q: 2 }], chrism: [{ start: t(11, 17, 9), end: t(11, 19, 15), exact: null }] };
    put([{ id: 'f', date: '2026-12-01', time: null, text: 'Journal', exact: true, repeat: { f: 'full' } }, { id: 'c', date: '2026-12-01', time: null, text: 'Rest', repeat: { f: 'chrism' } }]);
    expect(M.movesWhole(M.getEvent('f')!)).toBe(false);
    M.moveOccurrence(on('f', '2026-12-24', lunar), '2026-12-26', true);
    M.moveOccurrence(on('c', '2026-12-17', lunar), '2026-12-20');
    expect(days('2026-12-01', '2027-01-31', lunar)).toEqual(['Rest 2026-12-20/2026-12-22', 'Journal 2026-12-26 01:00', 'Journal 2027-01-22 12:00']);
    const rep = (repeat: Repeat) => M.movesWhole({ id: 'x', date: '2026-12-01', time: null, text: 'x', repeat });
    expect([rep({ f: 'day', n: 1 }), rep({ f: 'day', n: 3 }), rep({ f: 'week' }), rep({ f: 'year' })]).toEqual([false, true, true, true]);
  });
  it('gives each event of the opened day a grip, and asks for the new day', async () => {
    const G = await import('../src/cal/glance'), { readMove } = await import('../src/cal/move');
    put([{ id: 'v', date: '2026-12-24', time: null, endDate: '2026-12-27', text: 'Visit' }]);
    const now = new Date(2026, 11, 22, 12), data = { idx: M.EMPTY_LUNAR, voc: [], sky: [] };
    const html = G.previewHtml('2026-12-26', now, data);
    expect(html).toContain('<li data-mv="v/2026-12-24/2026-12-26">');
    expect(html).toContain('data-gl="move/v/2026-12-24/2026-12-26" aria-label="Move Visit to another day"');
    expect(html).toContain('data-gl="del/v/2026-12-24/2026-12-26" aria-label="Delete Visit"');
    expect(readMove('a/b/2026-12-24/2026-12-26')).toEqual({ id: 'a/b', date: '2026-12-24', from: '2026-12-26' });
    expect(readMove('2026-12-24')).toBeNull();
    const top = G.glanceParts(now, data, { toggle: true, moving: 'Tea <3' }).top;
    expect(top).toContain('Moving <b>Tea &lt;3</b>: choose its new day');
    expect(G.glanceParts(now, data, { toggle: true }).top).not.toContain('gl-moving');
  });
});

describe('the calendar’s small print', () => {
  it('writes times without a leading zero, except by the 24-hour clock', async () => {
    const { clock, ui } = await import('../src/fmt');
    const t = new Date(2026, 11, 22, 7, 5).getTime(), was = ui.h24;
    ui.h24 = true; expect(clock(t)).toBe('07:05');
    ui.h24 = false; expect(clock(t)).toMatch(/^0?7:05/);
    ui.h24 = was;
  });
  it('gives overlapping retrogrades of the year a line each', async () => {
    const V = await import('../src/cal/views');
    const retro = (id: string, date: string, last: string) => ({ id: `retro:${id}`, layer: 'sky' as const, date, last, start: M.startOfDay(date).getTime(), end: M.startOfDay(last).getTime(), allDay: true, band: true, title: `${id} retrograde`, glyph: '♃ ℞', weight: 1, ref: {} });
    const layers = { mine: true, sky: true, moon: true, chrism: true, people: true, transits: true, practice: true, symbols: true, journal: true };
    const html = V.yearView({ view: 'year', anchor: '2026-01-10', from: '2026-01-01', to: '2026-12-31', today: '2026-01-10', selected: '2026-01-10', data: null, layers, natal: null, narrow: false, query: '', chartSpan: 90, hasPlace: false,
      items: [retro('Jupiter', '2025-11-11', '2026-01-20'), retro('Uranus', '2025-09-06', '2026-02-04'), retro('Mercury', '2026-01-25', '2026-01-30')] } as never);
    const top = (id: string) => /top:(\d+)px/.exec(html.slice(html.indexOf(`data-item="retro:${id}"`)))![1];
    expect([top('Uranus'), top('Jupiter'), top('Mercury')]).toEqual(['4', '18', '18']); // Mercury takes the line Jupiter has left
    expect(html).toContain('class="cy-rxs" style="height:32px"');
  });
  it('says what a planetary hour is for in whole words, never cut short', async () => {
    const { useBrief, HOUR_USES } = await import('../src/cal/views');
    expect(useBrief(HOUR_USES.jupiter.use)).toBe('growth, generosity, plans');
    for (const u of Object.values(HOUR_USES)) { expect(useBrief(u.use).length).toBeLessThanOrEqual(25); expect(u.use.startsWith(useBrief(u.use))).toBe(true); }
  });
  it('puts your own events first in a day of the month, however busy the sky', async () => {
    const V = await import('../src/cal/views');
    const at = (id: string, layer: string, h: number, weight: number) => { const t = new Date(2026, 11, 7, h).getTime(); return { id, layer, date: '2026-12-07', last: '2026-12-07', start: t, end: t, allDay: false, band: false, title: id, glyph: '●', weight, ref: {} }; };
    const layers = { mine: true, sky: true, moon: true, chrism: true, people: true, transits: true, practice: true, symbols: true, journal: true };
    const html = V.monthView({ view: 'month', anchor: '2026-12-07', from: '2026-11-30', to: '2027-01-03', today: '2026-12-22', selected: '2026-12-22', data: null, layers, natal: null, narrow: false, query: '', chartSpan: 90, hasPlace: false,
      items: [at('eclipse', 'moon', 1, 5), at('square', 'sky', 2, 5), at('trine', 'sky', 3, 5), at('practice', 'mine', 19, 4)] } as never);
    expect([...html.matchAll(/cm-it L-\w+" data-item="(\w+)"/g)].map((m) => m[1])).toEqual(['practice', 'eclipse', 'square']);
    expect(html).toContain('+1 more');
  });
});

describe('carrying an event across the Calendar page', () => {
  const put = (events: object[]) => localStorage.setItem('orrery.profile', JSON.stringify({ events }));
  const on = (id: string, date: string, lunar?: LunarIndex) => M.occurrences(M.getEvent(id)!, date, date, lunar).find((o) => o.date === date)!;
  const ms = (k: string, h: number, m = 0) => new Date(`${k}T${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:00`).getTime();
  it('goes by quarter hours from where it is held, keeps its own minutes near its own time, and begins on its own day', async () => {
    const { startAt } = await import('../src/cal/carry');
    const was = ms('2026-12-21', 19, 5), H = 36e5;
    expect(startAt('2026-12-22', 10.2, was)).toBe(ms('2026-12-22', 10, 15));
    expect(startAt('2026-12-22', 10.7, was, H / 2)).toBe(ms('2026-12-22', 10, 15)); // held half an hour in
    expect(startAt('2026-12-23', 19.15, was)).toBe(ms('2026-12-23', 19, 5)); // another day, hardly another hour
    expect(startAt('2026-12-22', 0.1, was, H)).toBe(ms('2026-12-22', 0));
    expect(startAt('2026-12-22', 24, was)).toBe(ms('2026-12-22', 23, 45));
    // the part after midnight of an event from 23:00: held at 00:30, an hour and a half in
    expect(startAt('2026-12-22', 1, ms('2026-12-21', 23), 1.5 * H, 1)).toBe(ms('2026-12-21', 23, 30));
    expect(startAt('2026-12-22', 9, ms('2026-12-21', 23), 1.5 * H, 1)).toBe(ms('2026-12-21', 23, 45));
  });
  it('moves an event to another hour and keeps its length, past midnight too', () => {
    put([{ id: 'a', date: '2026-12-21', time: '19:00', end: '20:30', text: 'Circle', cat: 'ritual', remind: 60 }, { id: 'b', date: '2026-12-21', time: '12:00', text: 'Tea' }]);
    const before = M.loadEvents(), r = M.moveOccurrence(on('a', '2026-12-21'), '2026-12-23', false, '23:15')!;
    expect(M.getEvent('a')).toMatchObject({ date: '2026-12-23', time: '23:15', end: '00:45', cat: 'ritual', remind: 60 });
    expect(on('a', '2026-12-23').stop - on('a', '2026-12-23').start).toBe(90 * 60000);
    r.undo(); expect(M.loadEvents()).toEqual(before);
    M.moveOccurrence(on('b', '2026-12-21'), '2026-12-21', false, '13:45');
    expect(M.getEvent('b')!.time).toBe('13:45'); expect(M.getEvent('b')!.end ?? null).toBeNull();
  });
  it('gives one time of a repeat another hour, or every time, even of a daily or a lunar one', () => {
    put([{ id: 'd', date: '2026-12-01', time: '07:00', end: '07:30', text: 'Sit', repeat: { f: 'day', n: 1 } }]);
    const before = M.loadEvents(), one = M.moveOccurrence(on('d', '2026-12-10'), '2026-12-10', false, '09:00')!;
    expect(M.allOccurrences('2026-12-09', '2026-12-11').map((o) => `${o.date} ${o.time}-${o.end}`)).toEqual(['2026-12-09 07:00-07:30', '2026-12-10 09:00-09:30', '2026-12-11 07:00-07:30']);
    one.undo(); expect(M.loadEvents()).toEqual(before);
    M.moveOccurrence(on('d', '2026-12-10'), '2026-12-10', true, '09:00');
    expect(M.loadEvents()).toHaveLength(1); expect(M.getEvent('d')).toMatchObject({ date: '2026-12-01', time: '09:00', end: '09:30' });
    expect(M.shiftsWhole(M.normalize({ date: '2026-12-01', time: '20:00', text: 'Moon', repeat: { f: 'full' } })!)).toBe(true);
    expect(M.shiftsWhole(M.normalize({ date: '2026-12-01', time: '20:00', text: 'Moon', repeat: { f: 'full' }, exact: true })!)).toBe(false);
    expect(M.movesWhole(M.getEvent('d')!)).toBe(false);
  });
});

describe('the calmer month', () => {
  const day = '2026-12-09', t = new Date(2026, 11, 9, 5).getTime();
  const item = (id: string, layer: string, weight: number, ref: object = {}, more: object = {}) => ({ id, layer, date: day, last: day, start: t, end: t, allDay: false, band: false, title: id, glyph: '●', weight, ref, ...more });
  const list = [item('sky:aspect:1:venus', 'sky', 1, { body: 'venus', other: 'pluto' }), item('sky:aspect:2:saturn', 'sky', 1, { body: 'saturn', other: 'pluto' }), item('sky:ingress:3:mercury', 'sky', 2, { body: 'mercury' }),
    item('sky:ingress:4:sun', 'sky', 3, { body: 'sun' }), item('sky:station:5:mars', 'sky', 3, { body: 'mars' }), item('retro:venus:1', 'sky', 2, { body: 'venus' }, { band: true, allDay: true }),
    item('q:1', 'moon', 3), item('q:2', 'moon', 1), item('ecl:1', 'moon', 5), item('mi:1', 'moon', 0), item('tr:mars:sun:90:1', 'transits', 1), item('tr:saturn:sun:90:1', 'transits', 3),
    item('ev:a:2026-12-09', 'mine', 4), item('jn:2026-12-09', 'journal', 0), item('lret:1', 'people', 1), item('chrismpre:1', 'chrism', 2)];
  const layers = { mine: true, sky: true, moon: true, chrism: true, people: true, transits: true, practice: true, symbols: true, journal: true };
  const month = async (o: object = {}, items: object[] = list) => (await import('../src/cal/views')).monthView({ view: 'month', anchor: day, from: '2026-11-30', to: '2027-01-03', today: day, selected: day, data: null, layers, natal: null, narrow: false, query: '', chartSpan: 90, hasPlace: false, items, ...o } as never);
  it('keeps what shapes a month and all that is your own', async () => {
    const { isMajor } = await import('../src/cal/data');
    expect(list.filter((it) => !isMajor(it as never)).map((it) => it.id)).toEqual(['sky:aspect:1:venus', 'sky:ingress:3:mercury', 'q:2', 'mi:1', 'tr:mars:sun:90:1']);
  });
  it('leaves the rest out of the grid and says how many, but not out of the day’s own list', async () => {
    const quiet = item('sky:aspect:1:venus', 'sky', 1, { body: 'venus', other: 'pluto' }), grid = (h: string) => h.slice(0, h.indexOf('class="dp"')), panel = (h: string) => h.slice(h.indexOf('class="dp"'));
    const calm = await month({}, [quiet]), all = await month({ all: true }, [quiet]);
    expect(grid(calm)).not.toContain('data-item="sky:aspect:1:venus"'); expect(panel(calm)).toContain('data-item="sky:aspect:1:venus"');
    expect(calm).toContain('1 smaller hidden'); expect(calm).toContain('aria-checked="false"');
    expect(grid(all)).toContain('data-item="sky:aspect:1:venus"'); expect(all).toContain('aria-checked="true"'); expect(all).not.toContain('hidden</small>');
    expect(await month()).toContain('4 smaller hidden'); // the Moon changing sign is never in the grid
    expect(await month({ layers: { ...layers, sky: false, moon: false, transits: false } })).not.toContain('data-month-all');
  });
});
