// Two devices and one account: reading is joined, and nothing is counted twice or lost.
import { describe, it, expect } from 'vitest';
import { merge, mergeReading, whose, type Copy } from '../src/merge';

const lib = (x: object) => JSON.stringify({ v: 1, last: null, shelf: {}, pos: {}, days: {}, night: 0, marks: [], hl: [], prefs: { size: 19 }, ...x });
const join = (a: object, b: object, o: object | null) => JSON.parse(mergeReading(lib(a), lib(b), o && lib(o))!);
const copy = (x: Copy = {}): Copy => ({ 'orrery.charts': null, 'orrery.journal': null, 'orrery.library': null, 'orrery.progress': null, ...x });
const day = '2026-12-30';

describe('reading from two devices', () => {
  it('takes the side that changed when only one did, as it stands', () => {
    const o = lib({}), n = lib({ days: { [day]: 60 } });
    expect(mergeReading(o, n, o)).toBe(n); expect(mergeReading(n, o, o)).toBe(n); expect(mergeReading(n, null, o)).toBe(n); expect(mergeReading(null, n, null)).toBe(n);
  });
  it('adds up the time each has read since they agreed', () => {
    const r = join({ days: { [day]: 400, '2026-12-29': 50 }, night: 70 }, { days: { [day]: 1000 }, night: 10 }, { days: { [day]: 100 }, night: 10 });
    expect(r.days).toEqual({ [day]: 1300, '2026-12-29': 50 }); expect(r.night).toBe(70);
  });
  it('never doubles time when it cannot tell what is shared', () => expect(join({ days: { [day]: 400 } }, { days: { [day]: 300 } }, null).days[day]).toBe(400));
  it('goes on from the later place, and keeps the furthest reached', () => {
    const r = join({ last: { b: 'a', c: 'x' }, pos: { 'a/x': { p: 1, f: 0.1, m: 0.9, t: 5 }, 'a/y': { p: 1, f: 1, t: 1 } } }, { last: { b: 'b', c: 'z' }, pos: { 'a/x': { p: 4, f: 0.4, t: 9 }, 'b/z': { p: 2, f: 0.2, t: 12 } } }, {});
    expect(r.pos['a/x']).toEqual({ p: 4, f: 0.4, m: 0.9, t: 9 }); expect(Object.keys(r.pos).sort()).toEqual(['a/x', 'a/y', 'b/z']); expect(r.last).toEqual({ b: 'b', c: 'z' });
  });
  it('keeps highlights from both, the later note, and what was deleted deleted', () => {
    const h = (id: string, t: number, note = '') => ({ id, t, note });
    const r = join({ hl: [h('new1', 9), h('both', 8, 'later')] }, { hl: [h('new2', 7), h('both', 2), h('gone', 1)] }, { hl: [h('both', 2), h('gone', 1)] });
    expect(r.hl).toEqual([h('new1', 9), h('both', 8, 'later'), h('new2', 7)]);
  });
  it('takes reading settings changed on the other device, unless changed here too', () => {
    expect(join({ days: { [day]: 1 } }, { prefs: { size: 24 } }, {}).prefs.size).toBe(24);
    expect(join({ prefs: { size: 16 } }, { prefs: { size: 24 } }, {}).prefs.size).toBe(16);
  });
  it('comes to the same for both, however often they sync', () => {
    const o = lib({ days: { [day]: 100 } }); let cloud = lib({ days: { [day]: 160 } }), base = o, here = lib({ days: { [day]: 130 } });
    for (let i = 0; i < 4; i++) { const m = mergeReading(here, cloud, base)!; base = cloud; here = m; cloud = m; }   // an upload that fails leaves base at what the account holds
    expect(JSON.parse(cloud).days[day]).toBe(190);
    const once = mergeReading(lib({ days: { [day]: 130 } }), lib({ days: { [day]: 160 } }), o)!;
    expect(JSON.parse(mergeReading(once, lib({ days: { [day]: 160 } }), lib({ days: { [day]: 160 } }))!).days[day]).toBe(190);
  });
});

describe('the rest', () => {
  const prog = (badges: object, lessons = {}) => JSON.stringify({ v: 1, lessons, badges });
  it('asks only when both have changed something other than reading and badges', () => {
    const o = copy({ 'orrery.journal': 'a', 'orrery.progress': prog({}) }), read = { ...o, 'orrery.library': lib({ days: { [day]: 9 } }), 'orrery.progress': prog({ 'lib-1': day }) };
    expect(whose(read, { ...o, 'orrery.library': lib({}) }, o)).not.toBe('ask'); expect(whose(read, { ...o, 'orrery.journal': 'b' }, o)).toBe('theirs');
    expect(whose({ ...read, 'orrery.journal': 'c' }, read, o)).toBe('mine'); expect(whose({ ...o, 'orrery.journal': 'c' }, { ...o, 'orrery.journal': 'b' }, o)).toBe('ask');
    expect(whose({ ...o, 'orrery.journal': 'c' }, o, null)).toBe('ask');
  });
  it('joins badges, each from the day it was first earned, whichever side is kept', () => {
    const a = copy({ 'orrery.progress': prog({ x: '2026-12-02', y: '2026-12-05' }, { l: 1 }) }), b = copy({ 'orrery.progress': prog({ x: '2026-12-01' }) });
    const m = JSON.parse(merge(a, b, null, 'mine')['orrery.progress']!); expect(m).toEqual({ v: 1, lessons: { l: 1 }, badges: { x: '2026-12-01', y: '2026-12-05' } });
    expect(JSON.parse(merge(a, b, null, 'theirs')['orrery.progress']!).lessons).toEqual({});
    expect(merge(b, copy(), null, 'theirs')['orrery.progress']).toContain('2026-12-01'); expect(merge(b, b, null, 'theirs')).toEqual(b);
  });
});
