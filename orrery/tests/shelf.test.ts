import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
(globalThis as unknown as { localStorage: Storage }).localStorage = { getItem: () => null, setItem: () => {}, removeItem: () => {}, clear: () => {}, key: () => null, length: 0 } as Storage;
(globalThis as unknown as { matchMedia: unknown }).matchMedia = () => ({ matches: false });
const { lastDays, monthMarks, daysHtml, deckHtml, numHtml, nearest } = await import('../src/me/shelf');
const { BADGES } = await import('../src/achievements');

describe('the profile page’s shelves', () => {
  it('counts 84 days that end today', () => {
    const d = lastDays(new Date(2026, 11, 31, 23, 30));
    expect(d.length).toBe(84); expect([d[83].getMonth(), d[83].getDate()]).toEqual([11, 31]); expect([d[0].getMonth(), d[0].getDate()]).toEqual([9, 9]);
  });
  it('names each month over the week it begins in, never two side by side', () => {
    for (let k = 0; k < 400; k++) {
      const days = lastDays(new Date(2026, 0, 1 + k)), marks = monthMarks(days);
      marks.forEach((m, w) => { if (m !== null && w > 0) { expect(days.slice(w * 7, w * 7 + 7).some((d) => d.getDate() === 1 && d.getMonth() === m)).toBe(true); expect(marks[w - 1]).toBeNull(); } });
      expect(marks.filter((m) => m !== null).length).toBeGreaterThanOrEqual(2);
    }
  });
  it('lights only the days practised and marks today', () => {
    const h = daysHtml(['2026-12-31', '2026-12-01', '2020-01-01'], new Date(2026, 11, 31, 9));
    expect(h.match(/class="on/g)!.length).toBe(2); expect(h.match(/ now"/g)!.length).toBe(1); expect(h).toContain('2 days practised');
  });
  it('lays out all 78 cards, with no picture for one not met', () => {
    const h = deckHtml({ 'major-00': 'gold', 'cups-01': 'met' });
    expect(h.match(/class="mini /g)!.length).toBe(78); expect(h.match(/<img/g)!.length).toBe(2); expect(h).toContain('1 of 22'); expect(h).toContain('0 of 14');
  });
  it('offers the nearest badges and never a secret one', () => {
    const got = nearest(BADGES.map((b, i) => ({ b, on: i === 1 ? 'x' : undefined, at: [b.secret ? 9 : i % 5, 10] as [number, number] })));
    expect(got.length).toBe(3); expect(got.every((x) => !x.b.secret && !x.on && x.at[0] === 4)).toBe(true);
  });
  it('gives every number a picture that exists and gives no secret away', () => {
    expect(numHtml({ n: 1240, label: 'x', pic: 'read-1' })).toContain('1,240');
    const used = [...readFileSync('src/me/main.ts', 'utf8').matchAll(/cell\((?:.*?), '[^']+', '([a-z0-9-]+)'/g)].map((m) => m[1]);
    expect(used.length).toBeGreaterThan(8); for (const id of used) expect(BADGES.find((b) => b.id === id)?.secret, id).toBeFalsy(), expect(BADGES.some((b) => b.id === id), id).toBe(true);
  });
});
