import { describe, it, expect, beforeEach } from 'vitest';
const mem = new Map<string, string>();
(globalThis as unknown as { localStorage: Storage }).localStorage = {
  getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v), removeItem: (k: string) => void mem.delete(k),
  clear: () => mem.clear(), key: () => null, length: 0,
} as Storage;
const { recapWeek, recapDue, putAway, weekStats, weekLine, mondayOf } = await import('../src/week');
beforeEach(() => mem.clear());
const sun = new Date(2026, 11, 6, 10), mon = new Date(2026, 11, 7, 10), wed = new Date(2026, 11, 2, 10);

describe('weekly recap', () => {
  it('looks back on this week, or on Monday the week just ended', () => {
    expect(mondayOf(sun).getDate()).toBe(30);
    expect(recapWeek(sun).key).toBe('2026-11-30');
    expect(recapWeek(mon).key).toBe('2026-11-30');
    expect(recapWeek(wed).key).toBe('2026-11-30');
    expect(recapWeek(new Date(2026, 11, 8)).key).toBe('2026-12-07');
  });
  it('shows itself on Sunday and Monday until put away', () => {
    expect(recapDue(wed)).toBe(false);
    expect(recapDue(sun)).toBe(true);
    putAway(sun);
    expect(recapDue(sun)).toBe(false);
    expect(recapDue(mon)).toBe(false); // the same week
  });
  it('counts the week and compares it with the one before', () => {
    mem.set('orrery.progress', JSON.stringify({ v: 1, seen: [], lessons: {}, log: { '2026-12-01': {} }, days: ['2026-11-24', '2026-11-30', '2026-12-02', '2026-12-05'],
      cards: { a: { b: 1, d: '2026-12-08', f: '2026-12-02' }, b: { b: 1, d: '2026-12-08', f: '2026-11-20' } }, tries: {}, badges: { 'streak-3': '2026-12-03', 'read-1': '2026-11-01' } }));
    mem.set('orrery.journal', JSON.stringify({ '2026-12-04': 'x', '2026-11-29': 'y' }));
    mem.set('orrery.readings', JSON.stringify([{ t: new Date(2026, 11, 3).getTime() }, { t: new Date(2026, 10, 3).getTime() }]));
    const s = weekStats(wed);
    expect(s.practised).toBe(2); // only days already past count
    expect(s.days).toEqual([true, false, true, null, null, null, null]);
    const full = weekStats(sun);
    expect(full.practised).toBe(3); expect(full.lastPractised).toBe(1);
    expect(full).toMatchObject({ newCards: 1, answers: 1, journal: 1, readings: 1 });
    expect(full.badges.map((b) => b.name)).toEqual(['Kindled']);
    expect(weekLine(full)).toContain('2 more than the week before');
  });
});
