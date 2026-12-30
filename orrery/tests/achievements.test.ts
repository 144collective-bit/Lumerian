import { describe, it, expect, beforeEach } from 'vitest';
const mem = new Map<string, string>();
(globalThis as unknown as { localStorage: Storage }).localStorage = {
  getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v), removeItem: (k: string) => void mem.delete(k),
  clear: () => mem.clear(), key: () => null, length: 0,
} as Storage;
const { checkBadges, checkReading, allBadges, BADGES } = await import('../src/achievements');
const { loadProgress } = await import('../src/progress');
beforeEach(() => mem.clear());
const now = new Date(2026, 11, 6, 10);

describe('achievements', () => {
  it('has unique ids', () => { expect(new Set(BADGES.map((b) => b.id)).size).toBe(BADGES.length); });
  it('earns nothing from nothing', () => { expect(checkBadges(now)).toEqual([]); });
  it('earns once, keeps what was earned when the streak breaks, and says only what is new', () => {
    mem.set('orrery.charts', JSON.stringify({ charts: [{ id: 'c1' }] }));
    mem.set('orrery.progress', JSON.stringify({ v: 1, seen: ['a'], lessons: { elements: { best: 3, done: true } }, log: {}, days: ['2026-12-04', '2026-12-05', '2026-12-06'], cards: {}, tries: {} }));
    expect(checkBadges(now).map((b) => b.id).sort()).toEqual(['chart', 'lesson-1', 'read-1', 'streak-3']);
    expect(loadProgress().badges['streak-3']).toBe('2026-12-06');
    expect(checkBadges(now)).toEqual([]);
    const later = new Date(2026, 11, 20, 10); // the streak has lapsed by now
    expect(checkBadges(later)).toEqual([]);
    expect(allBadges().filter((x) => x.on).length).toBe(4);
  });
  it('gives the whole deck to someone who walks every lesson up to the last Queen and King, and no sooner', async () => {
    const { UNITS } = await import('../src/learn/course'), { buildLesson } = await import('../src/learn/make'), { finish } = await import('../src/learn/state');
    const p = loadProgress(), when: Record<string, string> = {};
    for (const l of UNITS.flatMap((u) => u.lessons)) {
      const cards = Object.fromEntries((l.kind === 'speed' || l.kind === 'own' ? [] : buildLesson(l)).flatMap((x) => x.cards).map((c) => [c, false]));
      finish(p, { id: l.id, kind: l.kind, right: 5, of: 6, run: 3, symbols: 0, cards }, now); for (const b of checkBadges(now, p)) when[b.id] = l.id;
    }
    expect(when['path-deck']).toBe('u10-10'); expect(when['path-u10']).toBe('u10-12'); expect(when['path-forty']).toBe('u9-8');  expect(when['path-u12']).toBe('u12-8');
  });
  it('gives only the Library’s own badges in the Library, once, and leaves the rest for Home', () => {
    mem.set('orrery.charts', JSON.stringify({ charts: [{ id: 'c1' }] }));
    mem.set('orrery.library', JSON.stringify({ v: 1, pos: { 'hall/preface': { p: 0, f: 1, t: 1 } } }));
    expect(checkReading(now).map((b) => b.id)).toEqual(['lib-1']); expect(checkReading(now)).toEqual([]);
    expect(checkBadges(now).map((b) => b.id)).toEqual(['chart']);
  });
  it('earns the Library’s badges from what was read there', () => {
    const lib = (x: object) => { mem.clear(); mem.set('orrery.library', JSON.stringify({ v: 1, ...x })); return checkBadges(now).map((b) => b.id); };
    expect(lib({ pos: { 'hall/preface': { p: 0, f: 0.1, m: 1, t: 1 } } })).toEqual(['lib-1']);
    expect(lib({ days: { '2026-12-01': 3599 } })).toEqual([]);
    expect(lib({ days: { '2026-12-01': 3600 }, night: 59 })).toEqual(['lib-hour']);
    expect(lib({ days: { '2026-12-01': 36000 }, night: 60 })).toEqual(['lib-hour', 'lib-hours-10', 'lib-night']);
    expect(lib({ hl: Array.from({ length: 10 }, () => ({})) })).toEqual(['lib-marks']);
    expect(lib({ days: Object.fromEntries([1, 2, 3, 4, 5, 6, 7].map((n) => [`2026-11-0${n}`, 60])) })).toEqual(['lib-days-3', 'lib-days-7']);
  });
});
