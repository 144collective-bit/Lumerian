import { describe, it, expect, beforeEach } from 'vitest';
const mem = new Map<string, string>();
(globalThis as unknown as { localStorage: Storage }).localStorage = {
  getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v), removeItem: (k: string) => void mem.delete(k),
  clear: () => mem.clear(), key: () => null, length: 0,
} as Storage;
const { stats } = await import('../src/stats');
beforeEach(() => mem.clear());
const now = new Date(2026, 11, 6, 10);

describe('home dashboard stats', () => {
  it('starts from nothing', () => {
    const s = stats(now);
    expect(s.streak).toBe(0); expect(s.week).toHaveLength(7); expect(s.week[6].day).toBe('2026-12-06');
    expect(s.lessons).toEqual({ done: 0, total: 10, next: 'elements' });
    expect(s.cards.total).toBe(100); expect(s.cards.due).toBeGreaterThan(0);
    expect(s.rituals.map((r) => r.done)).toEqual([false, false, false]);
    expect(s.weak).toBeNull();
  });
  it('counts practice, lessons, journal, readings and the weakest link', () => {
    mem.set('orrery.progress', JSON.stringify({ v: 1, seen: ['a', 'b'], lessons: { elements: { best: 3, done: true } }, log: {}, days: ['2026-12-04', '2026-12-05', '2026-12-06'], cards: {}, tries: { metal: { r: 1, w: 3 } } }));
    mem.set('orrery.journal', JSON.stringify({ '2026-12-06': 'A good day', '2026-12-01': ' ' }));
    mem.set('orrery.readings', JSON.stringify([{}, {}]));
    const s = stats(now);
    expect(s.streak).toBe(3);
    expect(s.week.map((d) => d.on)).toEqual([false, false, false, false, true, true, true]);
    expect(s.lessons.done).toBe(1); expect(s.lessons.next).toBe('signs');
    expect(s.read).toBe(2); expect(s.journal).toEqual({ entries: 1, today: true }); expect(s.readings).toBe(2);
    expect(s.weak).toMatchObject({ name: 'Planets and their metals', pct: 25 });
    expect(s.rituals.find((r) => r.id === 'journal')!.done).toBe(true);
    expect(s.rituals.find((r) => r.id === 'lesson')!.done).toBe(true);
  });
});
