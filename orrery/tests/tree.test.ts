import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { PATHS, SEPHIROTH } from '../src/cards';
import { SPHERES as PAGES } from '../src/kabbalah/spheres';
import { UNITS, LESSONS, ENDS, SPHERES, SCORED, sphere, joined, steps, make, isOpen, nextLesson, metSpheres, litSpheres, mapOf, canPractise, buildPractice, type Ex, type Rng } from '../src/tree/course';
import { treeSvg, treeSmall, lampSvg, shades, hueOf } from '../src/tree/lamps';
import { TREE_RANKS, treeRank, finishTree } from '../src/tree/state';
import { TREE_LESSONS, QUESTS, learnOf, levelAt, openDay, pathXp, questById, skyOf, treeOf, unitXp, type Result } from '../src/learn/state';
import { finishSky } from '../src/wheel/state';
import type { Progress } from '../src/progress';

const seeded = (seed: number): Rng => { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const fresh = () => ({ v: 1, seen: [], lessons: {}, log: {}, days: [], cards: {}, tries: {}, badges: {} }) as unknown as Progress;
const round = (id: string | null, more: Partial<Result> = {}): Result => ({ id, kind: id === null ? 'practice' : id === 't1-7' ? 'boss' : 'lesson', right: 9, of: 10, run: 5, symbols: 0, cards: {}, ...more });
const upTo = (n: number) => Object.fromEntries(LESSONS.slice(0, n).map((x) => [x.id, { n: 1, best: 1 }]));
const NOW = new Date(2026, 11, 26, 12);
const by = (label: string) => SPHERES.find((s) => s.name === label)!;

/** Checks that a round can be played, says something true, and has one right answer. */
function sound(x: Ex, where: string) {
  const text = JSON.stringify(x); expect(text, where).not.toMatch(/undefined|NaN|—|null/);
  if ('fig' in x && x.fig) for (const n of [...(x.fig.lit ?? []), ...(x.fig.tint ?? []), ...(x.fig.hot ?? [])]) expect(sphere(n), where).toBeTruthy();
  if (x.t === 'teach') { expect(x.title.length, where).toBeGreaterThan(2); expect(x.text.length, where).toBeLessThan(260); expect(!!x.fig || !!x.sphere, where).toBe(true); return; }
  expect(x.why.length, where).toBeGreaterThan(8); expect(x.ask.length, where).toBeLessThan(90);
  if (x.t === 'choice') {
    expect(x.opts.length, where).toBe(x.ask.startsWith('Which side') ? 3 : 4); expect(x.opts[x.a], where).toBeTruthy(); expect(new Set(x.opts.map((o) => o.label)).size, `${where}: ${x.ask}`).toBe(x.opts.length);
    const m = x.ask.match(/^Which sphere does a path join to (\w+)/); if (m) x.opts.forEach((o, i) => expect(joined(by(m[1]).n).includes(by(o.label).n), `${where}: ${o.label} and ${m[1]}`).toBe(i === x.a));
    const q = x.ask.match(/^What does (\w+) mean/); if (q) expect(x.opts[x.a].label, where).toBe(by(q[1]).meaning);
  } else if (x.t === 'tap') expect(sphere(x.ok), where).toBeTruthy();
  else if (x.t === 'pairs') { expect(x.pairs.length, where).toBe(4); expect(new Set(x.pairs.map((p) => p.r)).size, where).toBe(4); for (const p of x.pairs) expect([sphere(p.lamp).meaning, sphere(p.lamp).brief], where).toContain(p.r); }
  else if (x.t === 'place') { expect(new Set(x.lamps).size, where).toBe(x.lamps.length); expect(x.lamps.length, where).toBeGreaterThan(2); for (const n of x.there ?? []) expect(x.lamps, where).not.toContain(n); }
  else { expect(x.most, where).toBe(steps(x.from, x.to)); expect(x.from, where).not.toBe(x.to); expect(x.most, where).toBeGreaterThan(1); }
}

describe('the Tree: the course', () => {
  it('has ten units climbing the Tree, the first one written, and says how many lessons there are', () => {
    expect(UNITS).toHaveLength(10); expect(UNITS[0].lessons).toHaveLength(7); expect(LESSONS).toHaveLength(TREE_LESSONS); expect(ENDS).toHaveLength(10); expect(ENDS[0]).toBe('t1-7');
    expect(new Set([...LESSONS.map((x) => x.id), ...ENDS]).size).toBe(LESSONS.length + 9);
    for (const u of UNITS) { expect(u.name.length).toBeGreaterThan(5); expect(u.line).not.toMatch(/—/); for (const c of u.hue) expect(c).toMatch(/^\d+,\d+,\d+$/); }
  });
  it('names the ten spheres as the Kabbalah pages do', () => { SPHERES.forEach((s, i) => { expect([s.n, s.name]).toEqual([PAGES[i].n, PAGES[i].name]); expect(PAGES[i].id).toBe(s.name.toLowerCase()); expect(s.line.length).toBeGreaterThan(20); }); });
  it('meets every sphere once in Unit 1, from the foot up', () => { const met = metSpheres(upTo(7)); expect(met).toEqual([10, 9, 8, 7, 6, 5, 4, 3, 2, 1]); });
  it('says only what is true of the paths', () => {
    expect(PATHS).toHaveLength(22); expect(joined(6)).toEqual([1, 2, 3, 4, 5, 7, 8, 9]); expect(joined(10)).toEqual([7, 8, 9]);
    expect(Math.max(...SPHERES.map((s) => joined(s.n).length))).toBe(joined(6).length); expect(steps(10, 6)).toBe(2); expect(steps(10, 1)).toBe(3); expect(steps(8, 4)).toBe(2);
    expect([SEPHIROTH[7].x < 150, SEPHIROTH[6].x > 150]).toEqual([true, true]);
  });
  it('builds rounds that can always be answered, whatever the shuffle', () => {
    for (const x of LESSONS) for (let seed = 1; seed <= 60; seed++) { const rounds = x.build(seeded(seed)); expect(rounds.filter(SCORED).length, x.id).toBeGreaterThanOrEqual(6); rounds.forEach((q, i) => sound(q, `${x.id} #${i} seed ${seed}`)); }
  });
  it('ends the unit by building the whole Tree', () => { const last = LESSONS[6].build(seeded(3)); expect(last.filter(SCORED)).toHaveLength(12); const x = last[last.length - 1]; expect(x.t === 'place' && x.lamps.length).toBe(10); });
  it('asks only about spheres already met in a practice round', () => {
    expect(canPractise(upTo(1))).toBe(false); expect(canPractise(upTo(2))).toBe(true);
    for (let k = 2; k <= 7; k++) for (let seed = 1; seed <= 40; seed++) { const done = upTo(k), met = metSpheres(done), rounds = buildPractice(done, {}, seeded(seed)); expect(rounds).toHaveLength(8); rounds.forEach((q, i) => { sound(q, `practice after ${k} #${i} seed ${seed}`); if ('sp' in q && q.sp && !/flash|path join/.test(q.ask)) expect(met).toContain(q.sp); if (q.t === 'place') for (const n of q.lamps) expect(met).toContain(n); }); }
  });
  it('starts practice with what is known least', () => { const done = upTo(7), known = Object.fromEntries(SPHERES.map((s) => [`sphere-${s.n}`, { b: s.n === 5 ? 0 : 4 }])); const asked = buildPractice(done, known, seeded(5)).flatMap((q) => ('sp' in q && q.sp ? [q.sp] : [])); expect(asked).toContain(5); });
  it('opens one lesson after another', () => { expect(isOpen('t1-1', {})).toBe(true); expect(isOpen('t1-2', {})).toBe(false); expect(isOpen('t1-3', upTo(2))).toBe(true); expect(nextLesson(upTo(7))).toBeNull(); expect(isOpen('t2-1', upTo(7))).toBe(false); });
  it('lights the Tree as it is learned', () => {
    expect(mapOf({})).toMatchObject({ base: 'dark', lit: [], tint: [], flash: false, paths: false }); expect(litSpheres(upTo(6))).toEqual([]); expect(litSpheres(upTo(7))).toEqual([10]); expect(mapOf(upTo(7))).toMatchObject({ base: 'glass', flash: true, paths: true });
  });
  it('walks no straight path that it says needs more steps', () => { for (const a of SPHERES) for (const b of SPHERES) if (a.n !== b.n) { const x = make.walk(a.n, b.n); expect(x.t === 'walk' && x.most === 1).toBe(joined(a.n).includes(b.n)); } });
});

describe('the Tree: the drawing', () => {
  it('draws ten lamps and twenty-two beams, with every shade it uses', () => {
    const svg = treeSvg({ base: 'lit', paths: true, names: 'all', flash: true, nums: true, press: true, label: 'x' }), defs = shades();
    expect(svg.match(/class="tl-lamp/g)).toHaveLength(10); expect(svg.match(/class="tl-beam lit/g)).toHaveLength(22); expect(svg.match(/role="button"/g)).toHaveLength(10);
    for (const s of [svg, treeSvg({ base: 'glass', tint: [1, 2], empty: [3] }), treeSmall({ base: 'dark', lit: [4], tint: [5] }), lampSvg(6), lampSvg(6, 'glass')]) { expect(s).not.toMatch(/undefined|NaN/); for (const m of s.matchAll(/url\(#([\w-]+)\)/g)) expect(defs).toContain(`id="${m[1]}"`); }
    expect(new Set(SPHERES.map((s) => hueOf(s.n))).size).toBe(10);
  });
  it('gives each empty place a plain label, not the answer', () => { expect(treeSvg({ empty: [5], press: true, names: 'all' })).toContain('aria-label="Empty place 5"'); expect(treeSvg({ press: true })).not.toContain('Geburah'); });
  it('adds no gold to the course', () => { const css = readFileSync(resolve(import.meta.dirname, '../src/tree/tree.css'), 'utf8'); expect(css).not.toMatch(/#ffeec4|#f0c670|255, 214, 130|255, 224, 150/); expect(css).toContain('--gold: 206, 211, 255'); });
});

describe('the Tree: what is kept', () => {
  it('keeps its lessons and experience apart from the other courses, and shares the level', () => {
    const p = fresh(); finishTree(p, round('t1-2', { cards: { 'sphere-10': false, 'sphere-9': true } }), NOW); const l = learnOf(p), s = treeOf(l);
    expect(s.done['t1-2'].n).toBe(1); expect(Object.keys(s.known).sort()).toEqual(['sphere-10', 'sphere-9']); expect(s.xp).toBeGreaterThan(0); expect(l.xp).toBe(s.xp); expect(pathXp(l)).toBe(0); expect(l.done).toEqual({}); expect(l.cards).toEqual({}); expect(skyOf(l).xp).toBe(0); expect(l.sky).toBeUndefined();
    finishSky(p, { ...round('a1-1') }, NOW); const m = learnOf(p); expect(treeOf(m).xp).toBe(s.xp); expect(skyOf(m).xp).toBeGreaterThan(0); expect(pathXp(m)).toBe(0); expect(m.day.kindled).toBe(1); expect(m.day.lit).toBe(1); expect(m.day.tree).toBe(1);
  });
  it('pays for the unit once', () => { const p = fresh(); for (const x of LESSONS) finishTree(p, round(x.id), NOW); const l = learnOf(p); expect(treeOf(l).units).toEqual(['t1-7']); const again = finishTree(p, round('t1-7'), NOW); expect(again.units).toEqual([]); expect(unitXp(1)).toBe(15); });
  it('climbs through its ranks', () => { expect(treeRank(0)[1]).toBe('Wanderer'); for (const [n, name] of TREE_RANKS) expect(treeRank(levelAt(n))[1]).toBe(name); });
  it('offers its quests on the Tree, and to nobody who has not begun it', () => {
    for (let d = 1; d <= 28; d++) {
      const day = `2027-02-${String(d).padStart(2, '0')}`, here = openDay(learnOf(fresh()), day, 'tree'), tarot = openDay(learnOf(fresh()), day), sky = openDay(learnOf(fresh()), day, 'sky');
      expect(here.day.q.some((id) => questById(id).tree)).toBe(true); expect(here.day.q.some((id) => questById(id).sky)).toBe(false); expect(new Set(here.day.q).size).toBe(3);
      for (const l of [tarot, sky]) expect(l.day.q.some((id) => questById(id).tree)).toBe(false);
    }
    expect(new Set(QUESTS.map((q) => q.id)).size).toBe(QUESTS.length);
  });
});
