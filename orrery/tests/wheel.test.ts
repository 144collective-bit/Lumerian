import { describe, it, expect } from 'vitest';
import { SIGNS } from '../src/correspondences';
import { geo } from '../src/ephemeris';
import { UNITS, LESSONS, ENDS, KINDS, STARTS, make, signOfDay, onEdge, datesOf, buildPractice, canPractise, nextLesson, isOpen, elOf, modeOf, type Ex, type Me, type Rng } from '../src/wheel/course';
import { at, topAt, turnFor, ringSvg } from '../src/wheel/ring';
import { finishSky, skyRank, SKY_RANKS } from '../src/wheel/state';
import { finish, learnOf, skyOf, pathXp, levelInfo, levelOf, levelAt, unitXp, type Result } from '../src/learn/state';
import type { Progress } from '../src/progress';

/** A source of chance that gives the same run for the same seed. */
const seeded = (seed: number): Rng => { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const ME: Me[] = [{ sun: null, todayLon: 273 }, { sun: 4, todayLon: 12 }, { sun: 11, todayLon: 359.9 }];
const names = SIGNS.map((s) => s.name), idx = (label: string) => names.indexOf(label);
const fresh = () => ({ v: 1, seen: [], lessons: {}, log: {}, days: [], cards: {}, tries: {}, badges: {} }) as unknown as Progress;
const round = (id: string | null, more: Partial<Result> = {}): Result => ({ id, kind: id === 'a1-7' ? 'boss' : id ? 'lesson' : 'practice', right: 9, of: 10, run: 4, symbols: 0, cards: {}, ...more });

/** Checks that a round can be played and has one right answer. */
function sound(x: Ex, where: string) {
  const text = JSON.stringify(x);
  expect(text, where).not.toMatch(/undefined|NaN|—/);
  if (x.t === 'choice') {
    expect(x.opts.length, where).toBeGreaterThanOrEqual(3); expect(x.a, where).toBeGreaterThanOrEqual(0); expect(x.a, where).toBeLessThan(x.opts.length);
    expect(new Set(x.opts.map((o) => o.label)).size, `${where}: ${x.ask}`).toBe(x.opts.length); expect(x.why.length, where).toBeGreaterThan(8);
  } else if (x.t === 'pairs') {
    expect(x.pairs.length, where).toBe(4); expect(new Set(x.pairs.map((q) => q.l.label)).size, where).toBe(4); expect(new Set(x.pairs.map((q) => q.r)).size, where).toBe(4);
  } else if (x.t === 'sort') {
    expect(x.items.length, where).toBe(6); for (const it of x.items) expect(x.bins[it.bin], where).toBeTruthy();
  } else if (x.t === 'order') {
    expect(x.items.length, where).toBe(4); for (let i = 1; i < 4; i++) expect(x.items[i], where).toBe(x.items[i - 1] + 1);   // never past Pisces, so the first is never in doubt
  } else if (x.t === 'ring') {
    expect(x.ok.length, where).toBeGreaterThan(0); for (const s of x.ok) { expect(Number.isInteger(s) && s >= 0 && s < 12, where).toBe(true); }
    expect(x.ok, `${where}: the wheel must not start on the answer`).not.toContain(x.from); expect(x.from >= 0 && x.from < 12, where).toBe(true);
  } else if (x.t === 'teach') { expect(x.title.length, where).toBeGreaterThan(2); expect(x.text.length, where).toBeLessThan(330); }
}

describe('the Wheel: the course', () => {
  it('has ten units, of which the first is written, and 47 things to master', () => {
    expect(UNITS).toHaveLength(10); expect(UNITS[0].lessons).toHaveLength(7); expect(ENDS).toHaveLength(10); expect(ENDS[0]).toBe('a1-7');
    expect(new Set(LESSONS.map((l) => l.id)).size).toBe(LESSONS.length); expect(KINDS.reduce((n, k) => n + k.n, 0)).toBe(47);
    expect(new Set(UNITS[0].lessons.map((l) => l.lights)).size).toBe(7);
  });
  for (const l of LESSONS) it(`${l.id}: every round it can make is sound, whoever plays it`, () => {
    for (let seed = 1; seed <= 60; seed++) for (const me of ME) {
      const steps = l.build(seeded(seed), { ...me }), played = steps.map((s) => (typeof s === 'function' ? s({ ...me }) : s));
      played.forEach((x, i) => sound(x, `${l.id} seed ${seed} step ${i}`));
      const scored = played.filter((x) => x.t !== 'teach' && x.t !== 'born').length;
      if (l.kind === 'boss') { expect(scored).toBe(12); expect(played.every((x) => x.t !== 'teach')).toBe(true); } else { expect(scored).toBeGreaterThanOrEqual(5); expect(scored).toBeLessThanOrEqual(8); expect(played[0].t).toBe('teach'); }
      // the birthday is asked for only when no Sun sign is known
      expect(played.some((x) => x.t === 'born')).toBe(l.id === 'a1-6' && me.sun == null);
    }
  });
  it('introduces all twelve signs by name, four at a time', () => {
    const met = LESSONS[1].build(seeded(3), ME[0]).flatMap((s) => (typeof s !== 'function' && s.t === 'teach' ? s.cards ?? [] : []));
    expect(met).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
  });
  it('opens lessons one at a time', () => {
    expect(isOpen('a1-1', {})).toBe(true); expect(isOpen('a1-2', {})).toBe(false); expect(isOpen('a1-2', { 'a1-1': 1 })).toBe(true);
    expect(nextLesson({})!.id).toBe('a1-1'); expect(nextLesson(Object.fromEntries(LESSONS.map((l) => [l.id, 1])))).toBeNull();
  });
  it('practises only what has been taught', () => {
    expect(canPractise({})).toBe(false); expect(canPractise({ 'a1-1': 1 })).toBe(false);
    for (let seed = 1; seed <= 40; seed++) {
      const early = buildPractice({ 'a1-1': 1, 'a1-2': 1 }, seeded(seed)); expect(early).toHaveLength(8);
      for (const x of early) { sound(x, `practice ${seed}`); expect(JSON.stringify(x)).not.toMatch(/element|cardinal|fixed|mutable|opposite|born/i); }
      buildPractice(Object.fromEntries(LESSONS.map((l) => [l.id, 1])), seeded(seed)).forEach((x) => sound(x, `full practice ${seed}`));
    }
  });
});

describe('the Wheel: what it teaches is true', () => {
  it('names the element, mode, neighbour and opposite of every sign rightly', () => {
    const r = seeded(7);
    for (let i = 0; i < 12; i++) {
      const el = make.el(r, i), mo = make.mode(r, i), op = make.opp(r, i), af = make.after(r, i), co = make.combo(r, i), gl = make.glyph(r, i), fi = make.find(r, i);
      if (el.t !== 'choice' || mo.t !== 'choice' || op.t !== 'choice' || af.t !== 'choice' || co.t !== 'choice' || gl.t !== 'choice' || fi.t !== 'choice') throw new Error('not a choice');
      expect(el.opts[el.a].label).toBe(SIGNS[i].element); expect(mo.opts[mo.a].label).toBe(SIGNS[i].modality);
      expect(idx(op.opts[op.a].label)).toBe((i + 6) % 12); expect(idx(af.opts[af.a].label)).toBe((i + 1) % 12);
      expect(co.opts.filter((o) => elOf(idx(o.label)) === elOf(i) && modeOf(idx(o.label)) === modeOf(i))).toHaveLength(1); expect(co.opts[co.a].label).toBe(names[i]);
      expect(gl.big).toBe(i); expect(gl.opts[gl.a].label).toBe(names[i]); expect(fi.opts[fi.a].glyph).toBe(i);
    }
  });
  it('sorts and matches by the real elements, modes and opposites', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const r = seeded(seed), se = make.sortEl(r), sm = make.sortMode(r), po = make.pairsOpp(r), re = make.ringEl(r), rc = make.ringCombo(r), ro = make.ringOpp(r);
      if (se.t !== 'sort' || sm.t !== 'sort' || po.t !== 'pairs' || re.t !== 'ring' || rc.t !== 'ring' || ro.t !== 'ring') throw new Error('wrong kind');
      for (const it of se.items) expect(se.bins[it.bin].label).toBe(SIGNS[idx(it.label)].element);
      for (const it of sm.items) expect(sm.bins[it.bin].label).toBe(SIGNS[idx(it.label)].modality);
      for (const q of po.pairs) expect(idx(q.r)).toBe((idx(q.l.label) + 6) % 12);
      expect(new Set(re.ok.map(elOf)).size).toBe(1); expect(re.ok).toHaveLength(3); expect(rc.ok).toHaveLength(1); expect(ro.ok[0]).toBe((ro.from + 6) % 12);
    }
  });
  it('gives each birthday its Sun sign', () => {
    const known: [number, number, string][] = [[3, 21, 'Aries'], [3, 20, 'Pisces'], [1, 1, 'Capricorn'], [1, 19, 'Capricorn'], [1, 20, 'Aquarius'], [2, 18, 'Aquarius'], [2, 19, 'Pisces'], [2, 29, 'Pisces'], [7, 23, 'Leo'], [8, 5, 'Leo'], [12, 21, 'Sagittarius'], [12, 22, 'Capricorn'], [12, 31, 'Capricorn'], [10, 31, 'Scorpio']];
    for (const [m, d, s] of known) expect(names[signOfDay(m, d)], `${d}/${m}`).toBe(s);
    expect(STARTS).toHaveLength(12); expect(datesOf(0)).toBe('21 March to 19 April'); expect(datesOf(9)).toBe('22 December to 19 January'); expect(datesOf(11)).toBe('19 February to 20 March');
    expect(onEdge(3, 21)).toBe(true); expect(onEdge(3, 20)).toBe(true); expect(onEdge(4, 5)).toBe(false);
  });
  it('agrees with the real Sun on every day that is not beside a change of sign', () => {
    for (const year of [1960, 1988, 2000, 2026]) for (let m = 1; m <= 12; m++) for (let d = 1; d <= 28; d++) {
      if (onEdge(m, d) || onEdge(m, d - 1) || onEdge(m, d + 1)) continue;
      expect(signOfDay(m, d), `${year}-${m}-${d}`).toBe(Math.floor(geo('sun', new Date(Date.UTC(year, m - 1, d, 12))).lonTrop / 30));
    }
  });
  it('sets birthday questions well inside a sign', () => {
    for (let seed = 1; seed <= 40; seed++) for (let i = 0; i < 12; i++) {
      const x = make.day(seeded(seed), i); if (x.t !== 'choice') throw new Error('not a choice');
      const [, d, month] = x.ask.match(/born on (\d+) (\w+)/)!, m = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'].indexOf(month) + 1;
      expect(signOfDay(m, Number(d)), x.ask).toBe(i); expect(onEdge(m, Number(d)), x.ask).toBe(false); expect(x.opts[x.a].label).toBe(names[i]);
    }
  });
});

describe('the Wheel: the drawing', () => {
  it('starts with Aries on the left and runs anticlockwise, as a chart does', () => {
    const near = (p: [number, number], q: [number, number]) => { expect(p[0]).toBeCloseTo(q[0], 6); expect(p[1]).toBeCloseTo(q[1], 6); };
    near(at(0, 100), [-100, 0]); near(at(90, 100), [0, 100]); near(at(180, 100), [100, 0]); near(at(270, 100), [0, -100]);
  });
  it('knows which sign stands at the top however far the ring is turned', () => {
    for (let i = 0; i < 12; i++) for (const k of [-2, 0, 3]) { expect(topAt(turnFor(i) + 360 * k)).toBe(i); expect(topAt(turnFor(i) + 14 + 360 * k)).toBe(i); expect(topAt(turnFor(i) - 14)).toBe(i); expect(topAt(turnFor(i) + 30)).toBe((i + 1) % 12); }
  });
  it('draws every part without a gap', () => {
    const all = ringSvg({ map: true, rim: true, glyphs: true, names: true, els: true, modes: true, axes: true, you: 4, sun: 273, gold: true, open: true, start: true, link: [0, 4, 8], hot: [0], turn: 105 });
    expect(all).not.toMatch(/undefined|NaN/); expect(all.match(/class="zs /g)).toHaveLength(12); expect(all.match(/class="zs-n"/g)).toHaveLength(12); expect(all.match(/class="up zs-m"/g)).toHaveLength(12);
    expect(all.match(/role="button"/g)).toHaveLength(12); expect(all).toContain('rg-mark'); expect(all).toContain('zs-you');
    const dark = ringSvg({ map: true, rim: false }); expect(dark).toContain('unlit'); expect(dark).not.toContain('zs-g'); expect(dark).not.toContain('role="button"');
  });
});

describe('the Wheel: progress shared with the Path', () => {
  it('adds to the one level and to astrology’s own count, and leaves the tarot rank alone', () => {
    const p = fresh(), day = new Date('2026-12-25T12:00:00'), w = finishSky(p, round('a1-1'), day), l = learnOf(p);
    expect(w.xp).toBeGreaterThan(0); expect(l.xp).toBe(w.xp); expect(skyOf(l).xp).toBe(w.xp); expect(pathXp(l)).toBe(0);
    expect(skyOf(l).done['a1-1'].n).toBe(1); expect(l.done).toEqual({}); expect(l.day.lessons).toBe(1); expect(l.day.xp).toBe(w.xp);
    const before = levelInfo(0).rank; for (let i = 0; i < 30; i++) finishSky(p, round(null), day);
    const after = learnOf(p); expect(levelOf(after.xp)).toBeGreaterThan(2); expect(levelInfo(after.xp, pathXp(after)).rank).toBe(before); expect(levelInfo(after.xp, pathXp(after)).level).toBe(levelOf(after.xp));
  });
  it('keeps the two courses apart', () => {
    const p = fresh(), day = new Date('2026-12-25T12:00:00'); finishSky(p, round('a1-1'), day);
    const sky = skyOf(learnOf(p)).xp, w = finish(p, { id: 'u1-1', kind: 'lesson', right: 5, of: 6, run: 3, symbols: 0, cards: {} }, day), l = learnOf(p);
    expect(skyOf(l).xp).toBe(sky); expect(pathXp(l)).toBe(w.xp); expect(l.xp).toBe(sky + w.xp); expect(l.done['u1-1']).toBeTruthy(); expect(skyOf(l).done['u1-1']).toBeUndefined();
    expect(skyOf(learnOf(JSON.parse(JSON.stringify(p)))).done['a1-1']).toBeTruthy();   // it survives being saved and read back
  });
  it('pays for the unit once, when its last lesson is first finished', () => {
    const p = fresh(), day = new Date('2026-12-25T12:00:00'); let paid = 0;
    for (const l of LESSONS) { const w = finishSky(p, round(l.id), day); if (l.id !== 'a1-7') expect(w.units).toEqual([]); else { expect(w.units).toEqual([1]); expect(w.parts.some(([, n]) => n === unitXp(1))).toBe(true); paid = w.xp; } }
    expect(skyOf(learnOf(p)).units).toEqual(['a1-7']); const again = finishSky(p, round('a1-7'), day); expect(again.units).toEqual([]); expect(again.xp).toBeLessThan(paid);
    expect(learnOf(p).units).toEqual([]);   // the tarot Path's own unit rewards are untouched
  });
  it('gives astrology its own ranks', () => {
    expect(SKY_RANKS.map((r) => r[1])).toEqual(['Stargazer', 'Skywatcher', 'Navigator', 'Chart reader', 'Astrologer']);
    expect(skyRank(0)[1]).toBe('Stargazer'); expect(skyRank(levelAt(3) - 1)[1]).toBe('Stargazer'); expect(skyRank(levelAt(3))[1]).toBe('Skywatcher'); expect(skyRank(levelAt(12) + 5000)[1]).toBe('Astrologer');
  });
});
