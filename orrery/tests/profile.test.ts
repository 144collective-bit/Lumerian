import { beforeEach, describe, expect, it, vi } from 'vitest';
import { makeFace, readFace, HANDLE } from '../src/me/face';
import { loadProfile, saveProfile } from '../src/profile';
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
  const three = { ...learn, xp: 2050, sky: { xp: 600, done: {}, known: {}, units: [] }, tree: { xp: 1400, done: {}, known: {}, units: [] } } as unknown as Progress['learn'];
  it('shows the rank in each course only once its owner has said so, and never the experience behind it', () => {
    expect(makeFace(progress({ learn: three }), now)).not.toHaveProperty('ranks');
    vi.stubGlobal('localStorage', { getItem: () => '{"name":"A"}', setItem: () => {} }); expect(makeFace(progress({ learn: three }), now)).not.toHaveProperty('ranks');
    vi.stubGlobal('localStorage', { getItem: () => '{"ranks":true}', setItem: () => {} }); const f = makeFace(progress({ learn: three }), now);
    expect(f.ranks).toEqual({ tarot: 0, sky: 2, tree: 3 }); expect(JSON.stringify(f)).not.toMatch(/600|1400|2050/); expect(readFace(JSON.parse(JSON.stringify(f)))).toEqual(f);
  });
  it('leaves out a course that has not been started, and gives no course the rank of another', () => {
    const only = { ...learn, xp: 3000, sky: { xp: 3000, done: {}, known: {}, units: [] } } as unknown as Progress['learn'];
    expect(makeFace(progress({ learn: only }), now, true).ranks).toEqual({ sky: 3 });
  });
  it('keeps only real ranks from a stranger’s copy', () => {
    expect(readFace({ ranks: { tarot: 9, sky: 1.5, tree: '<b>', toString: 1, other: 2 } })).not.toHaveProperty('ranks');
    expect(readFace({ ranks: { tarot: 4, sky: -1, tree: 0 } }).ranks).toEqual({ tarot: 4, tree: 0 });
  });
  it('remembers the choice when the rest of the profile is saved', () => {
    const box: Record<string, string> = { 'orrery.profile': '{"name":"A","ranks":false}' }; vi.stubGlobal('localStorage', { getItem: (k: string) => box[k] ?? null, setItem: (k: string, v: string) => { box[k] = v; } });
    const p = loadProfile(); p.name = 'B'; saveProfile(p); expect(JSON.parse(box['orrery.profile'])).toMatchObject({ name: 'B', ranks: false });
  });
});
