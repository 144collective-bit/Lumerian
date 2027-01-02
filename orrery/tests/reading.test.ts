// What Home's Library card counts, from what the Library keeps.
import { bars } from '../src/library/strip';
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { reading, reached, readFor, span, feats, BOOK_SIZES, IDLE_MS, type Saved } from '../src/reading';
import type { Book } from '../src/library/data';

const book = (id: string, n: number) => ({ id, title: id.toUpperCase(), chapters: Array.from({ length: n }, (_, i) => ({ id: `c${i}`, title: `Chapter ${i}` })) }) as unknown as Book;
const index = { books: [book('a', 4), book('b', 2)] };
const saved = (s: Partial<Saved> = {}): Saved => ({ last: null, pos: {}, days: {}, night: 0, marks: 0, hl: 0, notes: 0, ...s });
const at = (s: Partial<Saved>) => reading(index, '2026-12-30', saved(s));

describe('reading', () => {
  it('is fresh before anything is read', () => expect(at({})).toMatchObject({ fresh: true, done: 0, total: 6, next: null, books: [], secs: 0, streak: 0 }));
  it('keeps the furthest point when someone scrolls back up', () => {
    expect(reached({ p: 1, f: 0.1, m: 1, t: 1 })).toBe(1);
    expect(reached({ p: 1, f: 0.4, t: 1 })).toBe(0.4); // saved before the furthest point was kept
    expect(at({ pos: { 'a/c0': { p: 0, f: 0.1, m: 0.99, t: 1 } } }).done).toBe(1);
  });
  it('gives each book begun its share, the latest first', () => {
    const r = at({ pos: { 'a/c0': { p: 9, f: 1, t: 1 }, 'a/c1': { p: 3, f: 0.5, t: 2 }, 'b/c0': { p: 1, f: 0.5, t: 3 } } });
    expect(r.books.map((b) => [b.id, b.f, b.done, b.total])).toEqual([['b', 0.25, 0, 2], ['a', 0.375, 1, 4]]);
  });
  it('goes on from the place, or to the next chapter once one is finished', () => {
    expect(at({ last: { b: 'a', c: 'c1' }, pos: { 'a/c1': { p: 3, f: 0.5, t: 2 } } }).next).toMatchObject({ title: 'Chapter 1', f: 0.5, started: true, href: 'library.html#b=a&c=c1&p=3' });
    expect(at({ last: { b: 'a', c: 'c1' }, pos: { 'a/c1': { p: 3, f: 1, t: 2 } } }).next).toMatchObject({ title: 'Chapter 2', f: 0, started: false, href: 'library.html#b=a&c=c2' });
    expect(at({ last: { b: 'gone', c: 'c1' } }).next).toBeNull();
  });
  it('adds up time in all and over seven days, and streaks only days really read', () => {
    const r = at({ days: { '2026-12-01': 600, '2026-12-23': 100, '2026-12-24': 300, '2026-12-29': 120, '2026-12-30': 60 } });
    expect([r.secs, r.week, r.streak, r.today]).toEqual([1180, 480, 2, true]);
    expect(r.days).toHaveLength(7); expect(r.days.reduce((t, d) => t + d.secs, 0)).toBe(r.week); expect(r.days[6].day > r.days[0].day).toBe(true);
    expect(at({ days: { '2026-12-30': 20 } }).streak).toBe(0);
  });
  it('counts time only while someone is there, and not a night asleep', () => {
    expect(readFor(15_000, 0, 10_000, 15_000)).toBe(15);
    expect(readFor(IDLE_MS + 20_000, IDLE_MS + 5_000, 0, 15_000)).toBe(0);
    expect(readFor(8 * 36e5, 0, 8 * 36e5 - 10, 15_000)).toBe(30);
  });
  it('says time in hours and minutes', () => expect([20, 2700, 3600, 12_000].map(span)).toEqual(['0m', '45m', '1h', '3h 20m']));
});

describe('where the Library is', () => {
  const src = (f: string) => readFileSync(join(import.meta.dirname, '..', 'src', f), 'utf8');
  it('comes directly under Home in the menu, once', () => {
    const icons = [...src('pages.ts').matchAll(/\{ icon: '(\w+)'/g)].map((m) => m[1]);
    expect(icons.slice(0, 2)).toEqual(['home', 'library']);
    expect(icons.filter((x) => x === 'library')).toHaveLength(1);
  });
  it('has the number keys follow Home’s bar of sections', () => {
    const nav = [...src('home.ts').match(/const NAV = (\[.*\])/)![1].matchAll(/\['(h-\w+)'/g)].map((m) => m[1]);
    const keys = [...src('shortcuts.ts').match(/const SECTIONS = (\[.*\])/)![1].matchAll(/'(h-\w+)'/g)].map((m) => m[1]);
    expect(keys).toEqual(nav); expect(nav).toContain('h-library');
  });
});

describe('the Library’s badges', () => {
  const day = (n: number) => `2026-12-${String(n).padStart(2, '0')}`;
  it('knows how many sections each book has', () => {
    const real = JSON.parse(readFileSync(join(import.meta.dirname, '..', 'public', 'library', 'index.json'), 'utf8')) as { books: Book[] };
    expect(BOOK_SIZES).toEqual(Object.fromEntries(real.books.map((b) => [b.id, b.chapters.length])));
  });
  it('counts sections, and the book nearest its end', () => {
    const done = (b: string, n: number) => Object.fromEntries(Array.from({ length: n }, (_, i) => [`${b}/c${i}`, { p: 0, f: 1, t: 1 }]));
    expect(feats(saved()).book[0]).toBe(0);
    expect(feats(saved({ pos: { ...done('hall', 12), ...done('isis2', 8), 'hall/x': { p: 0, f: 0.5, t: 1 } } }))).toMatchObject({ sections: 20, book: [8, 16] });
    expect(feats(saved({ pos: done('isis2', 16) })).book).toEqual([16, 16]);
  });
  it('remembers the longest run, even one that has ended', () => {
    expect(feats(saved({ days: Object.fromEntries([1, 2, 3, 4, 5, 6, 7, 20, 21].map((n) => [day(n), 90])) })).run).toBe(7);
    expect(feats(saved({ days: { [day(1)]: 90, [day(2)]: 10 } })).run).toBe(1);
  });
});

describe('the reading panel on the shelf', () => {
  it('draws a bar for each day read, however little, and none for the rest', () => {
    expect(bars([{ secs: 0 }, { secs: 5 }, { secs: 600 }, { secs: 1200 }])).toEqual([0, 12, 50, 100]);
    // a short first day does not fill the space
    expect(bars([{ secs: 60 }])).toEqual([12]);
  });
});
