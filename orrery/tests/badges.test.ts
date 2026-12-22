import { describe, it, expect, beforeEach } from 'vitest';
import { readFileSync } from 'node:fs';
const mem = new Map<string, string>();
(globalThis as unknown as { localStorage: Storage }).localStorage = {
  getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v), removeItem: (k: string) => void mem.delete(k),
  clear: () => mem.clear(), key: () => null, length: 0,
} as Storage;
const { BADGES, allBadges, checkBadges } = await import('../src/achievements');
const { EMBLEMS } = await import('../src/badges/emblems');
const { badgeItem, tierOf } = await import('../src/badges/medal');
beforeEach(() => mem.clear());
const by = (id: string) => BADGES.find((b) => b.id === id)!;

describe('medallions', () => {
  it('has an emblem of its own for every badge, and none left over', () => {
    expect(Object.keys(EMBLEMS).filter((k) => k !== '?').sort()).toEqual(BADGES.map((b) => b.id).sort());
    expect(new Set(Object.values(EMBLEMS)).size).toBe(BADGES.length + 1);
    for (const e of Object.values(EMBLEMS)) expect(e).not.toMatch(/NaN|undefined/);
  });
  it('uses all four metals', () => { expect(new Set(BADGES.map(tierOf))).toEqual(new Set(['bronze', 'silver', 'gold', 'secret'])); });
  it('never lets on what an unfound secret is', () => {
    for (const b of BADGES.filter((x) => x.secret)) {
      const h = badgeItem(b, { on: false, hide: true, at: [3, 13] });
      expect(h).not.toContain(b.name); expect(h).not.toContain(b.how); expect(h).not.toContain('3 of 13'); expect(h).toContain('A secret');
    }
  });
  it('counts towards a badge, and is full exactly when it is earned', () => {
    const now = new Date(2026, 11, 6, 10);
    mem.set('orrery.progress', JSON.stringify({ v: 1, seen: Array.from({ length: 25 }, (_, i) => `s${i}`), lessons: {}, log: {}, days: ['2026-12-05', '2026-12-06'], cards: {}, tries: {} }));
    const got = checkBadges(now).map((b) => b.id), all = allBadges(undefined, now), at = (id: string) => all.find((x) => x.b.id === id)!.at;
    expect(at('streak-3')).toEqual([2, 3]); expect(at('read-100')).toEqual([25, 100]); expect(got).toContain('read-25');
    for (const x of all) if (x.at) expect(x.at[0] >= x.at[1], x.b.id).toBe(got.includes(x.b.id));
    expect(badgeItem(by('streak-3'), { on: false, at: at('streak-3') })).toContain('2 of 3');
  });
  it('shares no names with the calendar, whose styles sit on the same page', () => {
    const names = (f: string) => new Set([...readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/(?:^|[\s,}])\.(b[a-z]+(?:-[a-z]+)?)/gm)].map((m) => m[1]));
    const cal = names('src/cal/calendar.css'); expect([...names('src/badges/badges.css')].filter((n) => cal.has(n))).toEqual([]);
  });
});
