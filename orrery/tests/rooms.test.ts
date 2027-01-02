// The temple's rooms, and the rules for what is open, what comes next and what the learner is called.
import { describe, it, expect, vi } from 'vitest';
import { LESSONS, UNITS } from '../src/work/course';
import { ROOMS, carry, isReturning, levelOfWork, nextFor, opens, roomOf } from '../src/work/rooms';
import { NOTE, answerNote, finishWork, keepWork, noteAnswered } from '../src/work/state';
import { afterRoom, noteHtml } from '../src/work/temple';
import { whose, type Copy } from '../src/merge';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { learnOf, workOf, type Result, type WorkState } from '../src/learn/state';
import type { Progress } from '../src/progress';

const done = (...ids: string[]) => Object.fromEntries(ids.map((id) => [id, { n: 1, best: 1 }]));
const w = (n: number) => LESSONS.filter((l) => l.id.startsWith('w')).slice(0, n).map((l) => l.id);
const H = LESSONS.filter((l) => l.id.startsWith('h')).map((l) => l.id);
const saved = (more: Partial<WorkState> = {}): WorkState => ({ xp: 9, done: {}, known: {}, units: [], ...more });

describe('the temple: rooms', () => {
  it('has eleven rooms, and every chapter of lessons has one', () => {
    expect(ROOMS.map((r) => r.n)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
    for (const l of LESSONS) expect(roomOf(l.id), l.id).toBeTruthy();
    expect(JSON.stringify(ROOMS)).not.toMatch(/—/);
    // every chapter but the two tests has one room and only one
    expect(ROOMS.flatMap((r) => r.chapters)).toEqual(UNITS.map((u) => u.id).filter((id) => !id.startsWith('i')));
    expect(ROOMS.map((r) => r.level)).toEqual(['Neophyte', 'Neophyte', 'Neophyte', 'Neophyte', 'Neophyte', 'Adept', 'Adept', 'Master', 'Master', 'Master', 'Master']);
    expect(ROOMS.map((r) => r.still)).toEqual(['gate', 'hall', 'wall', 'wall', 'wall', 'black', ...Array(5).fill('wall')]);
    expect(roomOf('w2-3')!.id).toBe('court'); expect(roomOf('w6-1')!.id).toBe('star'); expect(roomOf('nope')).toBeUndefined();
  });
  it('keeps the order of the chapters', () => expect(UNITS.map((u) => u.id)).toEqual(['h1', 'h2', 'w1', 'w2', 'w3', 'w4', 'i1', 'w5', 'h7', 'i2', 'w6', 'w7', 'h9', 'h10', 'h11']));
});

describe('the temple: what opens what', () => {
  it('opens the next room past one that is not written yet', () => {
    expect(opens('w5-1', { done: done('w4-6') })).toBe(true); expect(opens('w6-1', { done: done('w5-6') })).toBe(true);
    expect(opens('w6-2', { done: {} })).toBe(false); expect(opens('nope', { done: {}, open: ['nope'] })).toBe(false);
  });
  it('keeps open what is done, and what was saved as open', () => {
    expect(opens('w4-3', { done: done('w4-3') })).toBe(true); expect(opens('w4-3', { done: {}, open: ['w4-3'] })).toBe(true); expect(opens(LESSONS[0].id, { done: {} })).toBe(true);
  });
  it('keeps what was open, for every length of old progress', () => {
    for (let n = 1; n <= 38; n++) { const s = saved({ done: done(...w(n)) }), had = w(Math.min(38, n + 1)); carry(s);
      for (const id of had) expect(opens(id, s), `${n}: ${id}`).toBe(true); expect(carry(s)).toBe(false); }
  });
  it('saves as open a lesson that a newly arrived chapter would close', () => {
    // as if only the second chapter had been there before: its first lesson was open, and the chapter now before it would shut it
    const s = saved({ rooms: ['w2'] }); expect(opens('w2-1', s)).toBe(false);
    expect(carry(s)).toBe(true); expect(s.open).toEqual(['w2-1']); expect(opens('w2-1', s)).toBe(true);
    expect([...s.rooms!].sort()).toEqual(['h1', 'h2', 'w1', 'w2', 'w3', 'w4', 'w5', 'w6']); expect(carry(s)).toBe(false);
  });
  it('forgets nothing that a newer version saved', () => {
    const s = saved({ done: done('w1-1', 'x9-9'), rooms: ['h1', 'h2', 'w1', 'w2', 'w3', 'w4', 'w5', 'w6', 'x9'], open: ['x1-1'] });
    expect(carry(s)).toBe(false); expect(s.rooms).toContain('x9'); expect(s.open).toEqual(['x1-1']);
    const t = saved({ done: done('w1-1'), rooms: ['x9'] }); carry(t); expect(t.rooms).toContain('x9'); expect(t.done['w1-1']).toBeTruthy();
  });
  it('remembers the rooms of someone new, with nothing to keep open', () => {
    const s = saved(); expect(carry(s)).toBe(true); expect(s.open).toBeUndefined(); expect(s.rooms).toHaveLength(8);
  });
  it('goes on from where the learner last was, and ignores ids it does not know', () => {
    const s = { done: done(...w(9), 'x9-9'), at: 'x9-9', open: ['x1-1'] }; expect(nextFor(s)!.id).toBe(w(10)[9]);
    expect(nextFor({ done: done(...w(9), 'w4-1'), at: 'w4-1' })!.id).toBe('w4-2');
    // a remembered lesson that was never finished counts for nothing: the furthest finished one does
    expect(nextFor({ done: done(...w(9), 'w4-1'), at: 'w6-1' })!.id).toBe('w4-2');
    // nothing left after it: back to the first still to be done
    expect(nextFor({ done: done('w1-1', 'w6-7'), at: 'w6-7' })!.id).toBe('h1-1'); expect(nextFor({ done: done(...H, 'w1-1', 'w6-7'), at: 'w6-7' })!.id).toBe('w1-2');
    expect(nextFor({ done: {} })!.id).toBe('h1-1'); expect(nextFor({ done: done(...w(38)) })!.id).toBe('h1-1'); expect(nextFor({ done: done(...H, ...w(38)) })).toBeNull();
  });
  it('starts someone new at the gate, and sends someone who learned here before on from where they were', () => {
    expect(opens('h1-1', { done: {} })).toBe(true); expect(opens('w1-1', { done: {} })).toBe(false);
    const s = saved({ done: done(...w(9)) }); carry(s); expect(nextFor(s)!.id).toBe('w2-3');
    Object.assign(s.done, done(...H.slice(0, 6))); s.at = 'h1-6'; expect(nextFor(s)!.id).toBe('h2-1');
    Object.assign(s.done, done(...H)); s.at = 'h2-8'; expect(nextFor(s)!.id).toBe('w2-3');
  });
  it('remembers the lesson just finished, and keeps it through a practice round', () => {
    const p = { v: 1, seen: [], lessons: {}, log: {}, cards: {}, days: [] } as unknown as Progress, round = (id: string | null): Result => ({ id, kind: id ? 'lesson' : 'practice', right: 9, of: 10, run: 5, symbols: 0, cards: {} });
    finishWork(p, round('w1-1')); expect(workOf(learnOf(p)).at).toBe('w1-1'); finishWork(p, round(null)); expect(workOf(learnOf(p)).at).toBe('w1-1');
  });
});

/** Runs with one lesson more, just before the fifth chapter's first, as when a chapter is written that was not there before. */
function withNewChapter(run: () => void) {
  const unit = UNITS.find((u) => u.id === 'i1')!, fake = { ...LESSONS[0], id: 'i1-9' }, at = LESSONS.findIndex((l) => l.id === 'w5-1');
  unit.lessons.push(fake); LESSONS.splice(at, 0, fake);
  try { run(); } finally { unit.lessons.pop(); LESSONS.splice(at, 1); }
}
const old = () => ({ v: 1, seen: [], lessons: {}, log: {}, cards: {}, days: [], learn: { xp: 90, done: {}, work: { xp: 90, done: done(...w(25)), known: {}, units: [] } } }) as unknown as Progress;

describe('the temple: what is stored', () => {
  it('stores the rooms and what was open with the next finished round', () => withNewChapter(() => {
    const p = old(); expect(opens('w5-1', workOf(learnOf(p)))).toBe(false);
    finishWork(p, { id: 'w1-2', kind: 'lesson', right: 9, of: 10, run: 5, symbols: 0, cards: {} });
    const s = workOf(learnOf(p)); expect(s.rooms).toContain('w4'); expect(s.open).toEqual(['w5-1']); expect(s.at).toBe('w1-2'); expect(opens('w5-1', s)).toBe(true);
  }));
  it('works out what was open before the round is counted', () => withNewChapter(() => {
    // the round that ends the fourth chapter: the fifth was not open before it, so it is not saved as open
    const p = old(); p.learn!.work!.done = done(...w(24));
    finishWork(p, { id: 'w4-6', kind: 'boss', right: 9, of: 10, run: 5, symbols: 0, cards: {} });
    const s = workOf(learnOf(p)); expect(s.done['w4-6']).toBeTruthy(); expect(s.open).toBeUndefined(); expect(opens('w5-1', s)).toBe(false);
  }));
  it('does the same with any other change that is saved', () => withNewChapter(() => {
    const kept = new Map([['orrery.progress', JSON.stringify(old())]]);
    vi.stubGlobal('localStorage', { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => kept.set(k, v) });
    try { keepWork((s) => { s.asked = true; }); const s = (JSON.parse(kept.get('orrery.progress')!) as Progress).learn!.work!; expect(s.asked).toBe(true); expect(s.open).toEqual(['w5-1']); expect(s.rooms).toContain('w4'); }
    finally { vi.unstubAllGlobals(); }
  }));
  it('leaves what is saved alone when it works out what is open only to show it', () => {
    const p = old(); Object.assign(p.learn!.work!, { done: {}, rooms: ['w2'], open: ['x1-1'] }); const before = JSON.stringify(p);
    const s = workOf(learnOf(p)); expect(carry(s)).toBe(true); expect(s.open!.length).toBeGreaterThan(1); expect(JSON.stringify(p)).toBe(before);
  });
});

describe('the temple: the learner', () => {
  it('gives titles for the two tests alone', () => {
    expect(levelOfWork(done(...w(38)))).toBe('Neophyte'); expect(levelOfWork(done('i1-1'))).toBe('Adept'); expect(levelOfWork(done('i1-1', 'i2-1'))).toBe('Master');
  });
  it('knows who learned here before the temple', () => {
    expect(isReturning(saved({ done: done('w1-1') }))).toBe(true); expect(isReturning(saved())).toBe(false); expect(isReturning(saved({ done: done('x9-9') }))).toBe(false);
    expect(isReturning(saved({ done: done('w1-1', 'h1-1') }))).toBe(false);
  });
  it('keeps the answer to the note on the device alone, and the progress as it was', () => {
    const SYNCED = [...readFileSync(resolve(import.meta.dirname, '../src/sync.ts'), 'utf8').match(/const SYNCED = \[(.*?)\]/)![1].matchAll(/'([^']+)'/g)].map((m) => m[1]), kept = new Map<string, string>();
    const mine = (ids: string[]) => JSON.stringify({ learn: { xp: 90, done: {}, cards: {}, units: [], work: saved({ done: done(...ids) }) } }), here = (): Copy => Object.fromEntries(SYNCED.map((k) => [k, kept.get(k) ?? null]));
    vi.stubGlobal('localStorage', { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v), removeItem: (k: string) => void kept.delete(k) });
    try {
      kept.set('orrery.progress', mine(w(9))); const was = kept.get('orrery.progress'), agreed = here(); expect(SYNCED).toContain('orrery.progress'); expect(SYNCED).not.toContain(NOTE);
      expect(noteHtml(saved({ done: done(...w(9)) }))).toContain('Start at the Gate'); expect(noteAnswered()).toBe(false); answerNote(); expect(noteAnswered()).toBe(true); expect(kept.has(NOTE)).toBe(true); expect(kept.get('orrery.progress')).toBe(was);
      // another device has gone on since the two agreed, so its copy is taken without a question
      expect(whose(here(), { ...agreed, 'orrery.progress': mine(w(12)) }, agreed)).toBe('theirs');
    } finally { vi.unstubAllGlobals(); }
  });
  it('says where the end of a room leads, and never that a room they know is now open', () => {
    const hall = ROOMS[1], end = (ids: string[], more: Partial<WorkState> = {}) => afterRoom(hall, saved({ done: done(...H, ...ids), at: 'h2-8', ...more }));
    expect(end([])).toBe('The next door is open: The Court of Elements'); expect(end(w(38))).toBe('Every lesson here is finished. More rooms are coming.');
    expect(end(w(9))).toBe('Next: The Court of Elements'); expect(end(w(13))).toBe('The next door is open: The Fire Room'); expect(end(w(13), { open: ['w3-1'] })).toBe('Next: The Fire Room');
    expect(afterRoom(ROOMS[2], saved({ done: done(...w(38)), at: 'w2-6' }))).toBe('Next: The Gate');
  });
});
