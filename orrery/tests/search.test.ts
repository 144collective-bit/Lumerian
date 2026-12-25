// Searching the calendar: what words find, and that a year searched in pieces finds what one long search does.
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { readFileSync } from 'fs';
import type { CalItem } from '../src/cal/data';
const mem = new Map<string, string>();
(globalThis as unknown as { localStorage: Storage }).localStorage = {
  getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v), removeItem: (k: string) => void mem.delete(k),
  clear: () => mem.clear(), key: () => null, length: 0,
} as Storage;
const { loadEphemerisBlock, blockFile } = await import('../src/ephemeris');
const { itemsFor, loadRange } = await import('../src/cal/data');
const S = await import('../src/cal/search');
beforeAll(() => { for (const k of [9, 10, 11]) { const b = readFileSync(new URL(`../public/data/ephem/${blockFile(k)}`, import.meta.url)); loadEphemerisBlock(k, b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); } });

const chart = { id: 'c1', name: 'Me', date: '1990-04-12', time: '08:30', place: 'London', lat: 51.5, lon: -0.12, tz: 'Europe/London', utc: Date.UTC(1990, 3, 12, 7, 30) };
beforeEach(() => {
  localStorage.clear();
  localStorage.setItem('orrery.charts', JSON.stringify({ charts: [chart], active: 'c1', system: 'placidus' }));
  localStorage.setItem('orrery.profile', JSON.stringify({ me: 'c1', events: [{ id: 'f', date: '2026-10-01', time: null, text: 'Moon journal', repeat: { f: 'full' } }, { id: 'v', date: '2026-10-28', time: null, endDate: '2026-11-04', text: 'Visit' }] }));
});
const name = (i: CalItem) => `${i.date} ${i.last} ${i.title}`;

describe('searching the calendar', () => {
  it('finds in blocks what one long search finds, each thing once', async () => {
    const from = '2026-09-10', to = '2027-01-20', parts = S.blocks(from, to);
    expect(parts).toEqual([['2026-09-01', '2026-10-31'], ['2026-11-01', '2026-12-31'], ['2027-01-01', '2027-02-28']]);
    const lists: CalItem[][] = []; for (const [a, b] of parts) lists.push(itemsFor(await loadRange(a, b, { voc: false }), a, b));
    const all = S.joined([itemsFor(await loadRange('2026-09-01', '2027-02-28', { voc: false }), '2026-09-01', '2027-02-28')], from, to).map(name).sort();
    expect(S.joined(lists, from, to).map(name).sort()).toEqual(all);
    expect(all.length).toBeGreaterThan(200);
  }, 60000);

  const it0 = (o: Partial<CalItem>): CalItem => ({ id: 'x', layer: 'sky', date: '2027-03-14', last: '2027-03-14', start: 0, end: 0, allDay: false, glyph: '☿ → ♈', title: 'Mercury enters Aries', weight: 2, ref: {}, ...o });
  const finds = (q: string, o: Partial<CalItem> = {}) => S.found(it0(o), S.wordsOf(q));
  it('matches the beginnings of words, in any order', () => {
    for (const q of ['mercury', 'MERC', 'aries mercury', 'enters ar', '☿', 'sky mercury']) expect(finds(q), q).toBe(true);
    for (const q of ['cury', 'venus', 'mercury taurus', '']) expect(finds(q), q).toBe(false);
    expect(finds('sams birthday', { title: 'Sam’s birthday' })).toBe(false); expect(finds("sam's birthday", { title: 'Sam’s birthday' })).toBe(true); expect(finds('jose', { title: 'José’s birthday' })).toBe(true);
  });
  it('matches a day, a month and a year', () => {
    for (const q of ['mercury march', 'mercury mar', 'march 14', 'mercury 2027', 'march']) expect(finds(q), q).toBe(true);
    for (const q of ['mercury april', 'march 15', 'mercury 2026', '14', 'mar']) expect(finds(q), q).toBe(false); // "mar" alone is for Mars
    expect(finds('mercury april', { last: '2027-04-02' })).toBe(true);
  });
  it('looks in the notes of your own events, but not in what the app says about the sky', () => {
    expect(finds('ladder', { about: 'bring the ladder' })).toBe(false); expect(finds('ladder', { layer: 'mine', about: 'bring the ladder' })).toBe(true);
  });
  it('shows a repeating event once with its other times, and counts what hidden layers hold', () => {
    const mine = (d: string) => it0({ id: `ev:a:${d}`, layer: 'mine', date: d, last: d, title: 'Moon journal', ref: { eventId: 'a' } });
    const items = [mine('2027-01-01'), mine('2027-02-01'), mine('2027-03-01'), it0({ id: 'q', layer: 'moon', title: 'Full Moon in Leo' })], on = { mine: true, sky: true, moon: false } as never;
    const r = S.hits(items, 'moon', on); expect(r.list.map((h) => [h.it.id, h.more])).toEqual([['ev:a:2027-01-01', 2]]); expect(r.off).toBe(1);
    expect(S.hits(items, 'moon', null).list).toHaveLength(2);
  });
  it('says how far off a day is', () => {
    const f = (k: string) => S.away(k, '2026-12-22');
    expect(['2026-12-22', '2026-12-23', '2026-12-21', '2026-12-27', '2027-01-12', '2027-03-22', '2026-06-22'].map(f)).toEqual(['Today', 'Tomorrow', 'Yesterday', 'In 5 days', 'In 3 weeks', 'In 3 months', '6 months ago']);
    expect(S.isSearch('m')).toBe(false); expect(S.isSearch('mo')).toBe(true); expect(S.isSearch('♄')).toBe(true);
  });
});
