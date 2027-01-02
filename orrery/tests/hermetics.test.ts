import { describe, expect, it } from 'vitest';
import { LESSONS, SCORED, UNITS, lessonById, type Ex, type Rng } from '../src/work/course';
import { roundFor } from '../src/work/round';
import { ERA, SOURCES } from '../src/work/sources';

const old = LESSONS.filter((l) => l.id.startsWith('w'));
const froms = LESSONS.flatMap((l) => [l.from, ...l.build(() => 0.5).map((x) => (x.t === 'teach' ? x.from : undefined))]).filter((f) => !!f);
const chapter = (c: string) => old.filter((l) => l.id.startsWith(`${c}-`));

describe('trust labels', () => {
  it('names the four ages', () => expect(ERA).toEqual({ ancient: 'Ancient', later: 'Later', modern: 'Modern', ours: 'Our idea' }));
  it('labels every old lesson', () => {
    expect(old).toHaveLength(38);
    for (const l of old) expect(l.from, l.id).toBeDefined();
  });
  it('names a real source for everything but our own ideas', () => {
    for (const f of froms) { if (f.era !== 'ours') expect(SOURCES[f.src!], f.note).toBeDefined(); if (f.more) expect(SOURCES[f.more], f.note).toBeDefined(); }
  });
  it('keeps each note short and plain', () => {
    for (const f of froms) { expect(f.note.length, f.note).toBeGreaterThanOrEqual(20); expect(f.note.length, f.note).toBeLessThanOrEqual(220); expect(f.note).not.toContain('—'); }
  });
  it('gives each chapter its age and source', () => {
    const want: [string, string, number][] = [['w1', 'ancient', 8], ['w2', 'ancient', 8], ['w3', 'later', 10], ['w4', 'ancient', 11], ['w5', 'later', 12], ['w6', 'later', 15]];
    const other: Record<string, [string, number]> = { 'w1-1': ['ancient', 19], 'w1-6': ['later', 9], 'w2-5': ['ancient', 33], 'w3-5': ['later', 10] };
    for (const [c, era, src] of want) for (const l of chapter(c)) expect([l.from!.era, l.from!.src], l.id).toEqual(other[l.id] ?? [era, src]);
  });
  it('says what the plan asks of chapters four to six', () => {
    for (const l of chapter('w4')) expect(l.from!.note, l.id).toContain('not always the same');
    for (const l of chapter('w5')) expect(l.from!.note, l.id).toMatch(/tarot cards beside the colours are our idea/i);
    for (const l of chapter('w6')) expect(l.from!.note, l.id).toMatch(/1758.*in a person.*modern/);
  });
  it('gives a second source where one note leans on two', () => expect(old.filter((l) => l.from!.more).map((l) => [l.id, l.from!.more])).toEqual([['w1-1', 21], ['w3-5', 34]]));
  it('tells the learner what is old and newer, not what our reading covers', () => {
    for (const f of froms) expect(f.note).not.toMatch(/our source|does not cover|Library/i);
  });
  it('links every source out over https', () => {
    for (const [id, s] of Object.entries(SOURCES)) { expect(s.title, id).toBeTruthy(); expect(s.url, id).toMatch(/^https:\/\//); }
  });
});

const seeded = (seed: number): Rng => () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const SEEDS = Array.from({ length: 40 }, (_, i) => i + 1);
const at = (id: string) => lessonById(id)!;
const ids = (...chapters: string[]) => chapters.flatMap((c) => UNITS.find((u) => u.id === c)!.lessons.map((l) => l.id));
const learner = (done: string[], known: Record<string, number> = {}) => ({ done: Object.fromEntries(done.map((id) => [id, 1])), known: Object.fromEntries(Object.entries(known).map(([k, b]) => [k, { b }])) }) as unknown as Parameters<typeof roundFor>[1];
const free = (xs: Ex[]) => xs.filter((x) => x.t === 'choice' && x.free);
const asked = (x: Ex) => (x.t === 'choice' ? `${x.ask}|${x.quote ?? ''}` : '');
const ALL = LESSONS.map((l) => l.id);

describe('a question from before', () => {
  it('opens a lesson once a chapter of an earlier room is finished', () => {
    for (const s of SEEDS) { const xs = roundFor(at('w3-2'), learner([...ids('w1', 'w2'), 'w3-1']), seeded(s)); expect(free(xs), `${s}`).toHaveLength(1); expect(xs[0], `${s}`).toMatchObject({ t: 'choice', free: true }); }
  });
  it('is not asked in a challenge, or before anything in an earlier room is finished', () => {
    const none: [string, string[]][] = [['w3-6', [...ids('w1', 'w2'), ...ids('w3').slice(0, -1)]], ['w1-2', ['w1-1']], ['w3-2', ['w3-1']], ['w3-2', [...ids('w1').slice(0, -1), 'w3-1']], ['w2-2', [...ids('w1'), 'w2-1']]];
    for (const [id, done] of none) for (const s of SEEDS) expect(free(roundFor(at(id), learner(done), seeded(s))), `${id} ${done.length} ${s}`).toHaveLength(0);
  });
  it('asks about what is known least', () => {
    const known = { 'el-fire': 5, 'el-air': 5, 'el-earth': 5, 'el-water': 1, 'el-spirit': 5, 'ql-hot': 5, 'ql-cold': 5, 'ql-wet': 5, 'ql-dry': 5 };
    for (const s of SEEDS) expect(roundFor(at('w3-2'), learner(['w2-6', 'w3-1'], known), seeded(s))[0], `${s}`).toMatchObject({ free: true, sp: 'water' });
  });
  it('never asks what today’s lesson asks', () => {
    for (const l of LESSONS) for (const s of SEEDS) { const [first, ...rest] = roundFor(l, learner(ALL), seeded(s)); if (first.t === 'choice' && first.free) expect(rest.map(asked), `${l.id} ${s}`).not.toContain(asked(first)); }
  });
  it('is not scored', () => {
    for (const l of LESSONS) for (const s of SEEDS) expect(roundFor(l, learner([...ALL, 'h2-8']), seeded(s)).filter(SCORED).length, `${l.id} ${s}`).toBe(l.build(seeded(s)).filter(SCORED).length);
  });
});

describe('saying it in the language', () => {
  const said = [1, 2, 3, 4, 5].map((n) => `w5-${n}`).concat([1, 2, 3, 4, 5, 6].map((n) => `w6-${n}`));
  it('has words for the eleven steps of chapters five and six', () => expect(LESSONS.filter((l) => l.words).map((l) => l.id)).toEqual(said));
  it('waits until the seven principles are learned', () => {
    for (const id of said) for (const s of SEEDS) expect(roundFor(at(id), learner(ids('w5', 'w6')), seeded(s)).filter((x) => x.t === 'teach' && x.from?.era === 'ours'), `${id} ${s}`).toHaveLength(0);
  });
  it('comes just before the last step, as our own idea, and leaves the lesson its label', () => {
    for (const id of said) for (const s of SEEDS) {
      const l = at(id), xs = roundFor(l, learner(['h2-8']), seeded(s)), x = xs[xs.length - 2];
      expect(x, `${id} ${s}`).toMatchObject({ t: 'teach', title: l.words![0], text: l.words![1], from: { era: 'ours' } });
      expect(xs).toHaveLength(l.build(seeded(s)).length + 1);
      expect(xs.find((y) => y.t === 'teach')).not.toBe(x);
    }
  });
  it('is short and plain, with no birds and nothing about a person in chapter five', () => {
    for (const id of said) { const words = at(id).words!.join(' '), xs = roundFor(at(id), learner(['h2-8']), seeded(1)), note = (xs[xs.length - 2] as Extract<Ex, { t: 'teach' }>).from!.note; expect(words.length, id).toBeLessThanOrEqual(160); expect(words + note, id).not.toContain('—'); expect(note.length).toBeLessThanOrEqual(220); if (id.startsWith('w5')) expect(words + note, id).not.toMatch(/\b(crow|raven|dove|swan|peacock|phoenix|bird|in us|in a person)\b/i); }
  });
});
