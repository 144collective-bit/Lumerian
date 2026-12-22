import { beforeEach, describe, expect, it, vi } from 'vitest';
import { makeFace, readFace, HANDLE } from '../src/me/face';
import { DECK } from '../src/correspondences';
import { BADGES } from '../src/achievements';
import type { Progress } from '../src/progress';

const progress = (over: Partial<Progress> = {}): Progress => ({ v: 1, seen: ['private/page'], lessons: {}, log: { '2026-12-01': { e: 'Fire', q: 'q', a: 'a private answer' } }, days: ['2026-12-21', '2026-12-22'], cards: {}, tries: {}, badges: {}, ...over });
const now = new Date('2026-12-22T12:00:00');
beforeEach(() => vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => {} }));

describe('the public side of a profile', () => {
  const learn = { xp: 60, done: {}, cards: { 'major-00': { b: 5, d: '2027-01-01', f: '2026-12-01' }, 'major-01': { b: 1, d: '2026-12-22', f: '2026-12-22' } } } as unknown as Progress['learn'];
  it('shows a level, a streak, badges and the deck, and nothing else', () => {
    const f = makeFace(progress({ learn, badges: { 'path-1': '2026-12-21' } }), now);
    expect(f).toEqual({ level: 2, streak: 2, badges: ['path-1'], cards: { 'major-00': 'gold', 'major-01': 'met' } });
    expect(JSON.stringify(f)).not.toContain('private');
  });
  it('fits what the database allows, even when everything is earned', () => {
    const cards = Object.fromEntries(DECK.map((c) => [c.slug, { b: 5, d: '2027-01-01', f: '2026-12-01' }]));
    const f = makeFace(progress({ learn: { ...learn!, cards }, badges: Object.fromEntries(BADGES.map((b) => [b.id, '2026-12-22'])) }), now);
    expect(JSON.stringify(f).length).toBeLessThan(7000);
    expect(readFace(JSON.parse(JSON.stringify(f)))).toEqual(f);
  });
  it('keeps only what it knows from a stranger’s copy', () => {
    expect(readFace(null)).toEqual({ level: 1, streak: 0, badges: [], cards: {} });
    expect(readFace({ level: '<img onerror=1>', streak: -4, badges: ['nope', 'path-1', 7], cards: { 'major-00': '" onload="x', 'major-01': 'gold', '<b>': 'gold' } }))
      .toEqual({ level: 1, streak: 0, badges: ['path-1'], cards: { 'major-01': 'gold' } });
    expect(HANDLE.test('0123456789abcdef')).toBe(true); expect(HANDLE.test('x')).toBe(false);
  });
});
