import { describe, expect, it } from 'vitest';
import { LESSONS } from '../src/work/course';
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
