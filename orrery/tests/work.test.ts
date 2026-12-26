import { describe, it, expect } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { UNITS, LESSONS, ENDS, SCORED, isOpen, nextLesson, metEls, mapOf, signsKnown, canPractise, buildPractice, type Ex, type Rng } from '../src/work/course';
import { ELS, FACTS, OPPOSITE, nameOf } from '../src/work/facts';
import { HUE, flaskSvg, hexSvg, shades, signSvg, starSvg, unitFlask, wheelSmall, wheelSvg } from '../src/work/vessels';
import { WORK_RANKS, workRank, finishWork } from '../src/work/state';
import { COURSES } from '../src/learn/ranks';
import { WORK_LESSONS, QUESTS, learnOf, levelAt, openDay, pathXp, questById, skyOf, treeOf, unitXp, workOf, type Result } from '../src/learn/state';
import { finishTree } from '../src/tree/state';
import { ELEMENT_ARTICLES } from '../src/guide/alchemy';
import type { Progress } from '../src/progress';

const seeded = (seed: number): Rng => { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const fresh = () => ({ v: 1, seen: [], lessons: {}, log: {}, days: [], cards: {}, tries: {}, badges: {} }) as unknown as Progress;
const round = (id: string | null, more: Partial<Result> = {}): Result => ({ id, kind: id === null ? 'practice' : ENDS.includes(id) ? 'boss' : 'lesson', right: 9, of: 10, run: 5, symbols: 0, cards: {}, ...more });
const upTo = (n: number) => Object.fromEntries(LESSONS.slice(0, n).map((x) => [x.id, { n: 1, best: 1 }]));
const NOW = new Date(2026, 11, 26, 12);
const read = (f: string) => readFileSync(resolve(import.meta.dirname, '..', f), 'utf8');
const all = ELS.flatMap((e) => FACTS[e].scenes);

/** Checks that a step can be played, says something true, and has one right answer. */
function sound(x: Ex, where: string) {
  expect(JSON.stringify(x), where).not.toMatch(/undefined|NaN|—|null/);
  if (x.t === 'teach') { expect(x.title.length, where).toBeGreaterThan(2); expect(x.text.length, where).toBeLessThan(270); expect(!!x.fig || !!x.el || !!x.signs || !!x.draw || !!x.duo, where).toBe(true); return; }
  expect(x.why.length, where).toBeGreaterThan(8); expect(x.ask.length, where).toBeLessThan(80);
  if (x.t === 'choice') {
    expect(x.opts[x.a], where).toBeTruthy(); expect(x.opts.length, where).toBeGreaterThan(2); expect(new Set(x.opts.map((o) => o.label)).size, `${where}: ${x.ask}`).toBe(x.opts.length);
    const right = x.opts[x.a], e = ELS.find((k) => k === x.sp);
    if (x.quote && e) { expect(right.label, where).toBe(FACTS[e].name); expect([...FACTS[e].scenes, FACTS[e].need[0], `${FACTS[e].much}.`, `${FACTS[e].little}.`], where).toContain(x.quote); }
    if (x.pics) { expect(right.sign, where).toBe(e); expect(x.ask, where).toContain(nameOf(e!)); }
    if (x.art && 'sign' in x.art) expect(right.el, where).toBe(x.art.sign);
    const op = x.ask.match(/opposite (\w+)/); if (op) { const from = ELS.find((k) => nameOf(k) === op[1])!; expect(right.el, where).toBe(OPPOSITE[from]); expect(x.opts.map((o) => o.label), where).not.toContain(op[1]); }
  } else if (x.t === 'tap') expect(x.ok === 'stone' || ELS.includes(x.ok), where).toBe(true);
  else { expect(new Set(x.pairs.map((p) => p.r)).size, where).toBe(4); for (const p of x.pairs) expect(x.by === 'sign' ? [FACTS[p.el].name] : [FACTS[p.el].does, FACTS[p.el].us], where).toContain(p.r); }
}

describe('the Work: the course', () => {
  it('has ten units, the first of them written, and says how many lessons there are', () => {
    expect(UNITS).toHaveLength(10); expect(UNITS[0].lessons).toHaveLength(7); expect(LESSONS).toHaveLength(WORK_LESSONS);
    expect(new Set(LESSONS.map((l) => l.id)).size).toBe(LESSONS.length); expect(new Set(ENDS).size).toBe(10); expect(ENDS[0]).toBe('w1-7');
    for (const u of UNITS) { expect(`${u.name}${u.line}${u.won ?? ''}`).not.toMatch(/—/); for (const h of u.hue) expect(h).toMatch(/^\d+,\d+,\d+$/); if (u.lessons.length) expect(u.won).toBeTruthy(); }
    for (const l of LESSONS) { expect(l.about.length).toBeGreaterThan(20); expect(`${l.title}${l.about}${l.lights}`).not.toMatch(/—/); }
  });
  it('makes sound lessons of a fair length, whatever the shuffle', () => {
    for (const l of LESSONS) for (let s = 1; s <= 120; s++) { const xs = l.build(seeded(s)); expect(xs.length, l.id).toBeGreaterThan(9); expect(xs.length, l.id).toBeLessThan(15); expect(xs.filter(SCORED).length, l.id).toBeGreaterThan(5); xs.forEach((x, i) => sound(x, `${l.id} #${i} seed ${s}`)); }
  });
  it('never asks the same question twice in one lesson', () => {
    for (const l of LESSONS) for (let s = 1; s <= 120; s++) { const seen = l.build(seeded(s)).filter(SCORED).map((x) => ('ask' in x ? `${x.ask}|${'quote' in x ? x.quote : ''}|${JSON.stringify('art' in x ? x.art : '')}|${x.t === 'pairs' ? x.pairs.map((p) => p.r).sort().join() : ''}` : '')); expect(new Set(seen).size, `${l.id} seed ${s}`).toBe(seen.length); }
  });
  it('asks about an element only once it has been met, and about a sign only once it has been shown', () => {
    const met = new Set<string>(), signs = new Set<string>();
    for (const l of LESSONS) for (let s = 1; s <= 30; s++) { const m = new Set(met), g = new Set(signs); for (const x of l.build(seeded(s))) {
      if (x.t === 'teach') { if (x.el) m.add(x.el); if (/fifth element/.test(x.text)) m.add('spirit'); x.signs?.forEach((e) => g.add(e)); continue; }
      const sp = x.t === 'pairs' ? undefined : x.sp; if (sp) expect(m.has(sp), `${l.id}: ${x.ask}`).toBe(true);
      if (x.t === 'choice' && (x.pics || (x.art && 'sign' in x.art))) expect(g.has(sp as never), `${l.id}: ${x.ask}`).toBe(true);
      if (x.t === 'pairs' && x.by === 'sign') expect(g.size, l.id).toBe(4);
    } if (s === 30) { m.forEach((e) => met.add(e)); g.forEach((e) => signs.add(e)); } }
  });
  it('opens one lesson at a time, and fills the wheel as they are finished', () => {
    expect(isOpen('w1-1', {})).toBe(true); expect(isOpen('w1-2', {})).toBe(false); expect(isOpen('w1-2', upTo(1))).toBe(true); expect(isOpen('nope', {})).toBe(false);
    expect(nextLesson(upTo(3))!.id).toBe('w1-4'); expect(nextLesson(upTo(7))).toBeNull();
    expect(mapOf({})).toMatchObject({ base: 'dark', tint: [], spirit: false }); expect(mapOf(upTo(1)).base).toBe('glass'); expect(mapOf(upTo(2)).tint).toEqual(['fire', 'water']); expect(mapOf(upTo(3)).tint).toEqual(ELS);
    expect(mapOf(upTo(5)).spirit).toBe(false); expect(mapOf(upTo(6)).spirit).toBe(true); expect(mapOf(upTo(7)).lit).toEqual(ELS); expect(mapOf(upTo(6)).lit).toBeUndefined();
    expect(signsKnown(upTo(3))).toBe(false); expect(signsKnown(upTo(4))).toBe(true); expect(metEls(upTo(6))).toHaveLength(5);
  });
  it('opens practice after three lessons, and keeps to what has been taught', () => {
    expect(canPractise(upTo(2))).toBe(false); expect(canPractise(upTo(3))).toBe(true);
    for (const n of [3, 4, 5, 6, 7]) for (let s = 1; s <= 120; s++) { const xs = buildPractice(upTo(n), {}, seeded(s)); expect(xs, `${n}/${s}`).toHaveLength(8); xs.forEach((x, i) => sound(x, `practice ${n} #${i} seed ${s}`));
      const text = JSON.stringify(xs); if (n < 4) expect(text).not.toMatch(/"pics":true|the sign of|"by":"sign"/); if (n < 5) expect(text).not.toMatch(/Too much|Too little|would help/); if (n < 6) expect(text).not.toMatch(/no vessel/);
      const q = xs.flatMap((x) => (x.t === 'choice' && x.quote ? [x.quote] : [])); expect(new Set(q).size, `${n}/${s}`).toBe(q.length); }
  });
  it('leads practice with what is known least', () => {
    const known = { 'el-fire': { b: 5 }, 'el-air': { b: 5 }, 'el-earth': { b: 5 }, 'el-water': { b: 0 } };
    for (let s = 1; s <= 40; s++) expect(buildPractice(upTo(3), known, seeded(s)).filter((x) => 'sp' in x && x.sp === 'water').length).toBeGreaterThan(1);
  });
});

describe('the Work: the facts and the drawings', () => {
  it('tells the elements apart, and agrees with the guide', () => {
    for (const k of ['does', 'us', 'much', 'little', 'line', 'sign'] as const) expect(new Set(ELS.map((e) => FACTS[e][k])).size).toBe(4);
    expect(new Set(all).size).toBe(12); for (const e of ELS) { expect(OPPOSITE[OPPOSITE[e]]).toBe(e); expect(FACTS[e].scenes).toHaveLength(3); for (const t of [...FACTS[e].scenes, FACTS[e].need[0]]) expect(t.toLowerCase()).not.toContain(FACTS[e].name.toLowerCase()); }
    for (const e of [...ELS, 'spirit'] as const) expect(ELEMENT_ARTICLES.some((a) => a.id === e), e).toBe(true);
  });
  it('draws from shared paints that are all on the page', () => {
    const defs = shades(), ids = new Set([...defs.matchAll(/id="([^"]+)"/g)].map((m) => m[1])), pics = [...ELS.flatMap((e) => [signSvg(e), flaskSvg(e), flaskSvg(e, 'glass')]), flaskSvg('spirit'), hexSvg(), starSvg(), ...UNITS.map((_, i) => unitFlask(i, 0.5)), wheelSvg({ base: 'lit', spirit: true, names: 'all', signs: 'all', press: true, label: 'x' }), wheelSvg({ base: 'tint', hot: ['metals', 'stone'], label: 'x' }), wheelSmall({ base: 'dark', lit: ['fire'] })].join('');
    const own = new Set([...pics.matchAll(/id="([^"]+)"/g)].map((m) => m[1])); for (const m of (defs + pics).matchAll(/(?:url\(#|href="#)([^)"]+)/g)) expect(ids.has(m[1]) || own.has(m[1]), m[1]).toBe(true);
    expect(pics).not.toMatch(/undefined|NaN/);
  });
  it('lets every vessel be pressed and named, and the centre too', () => {
    const s = wheelSvg({ base: 'glass', press: true, label: 'Your wheel' }); expect([...s.matchAll(/role="button"/g)]).toHaveLength(5); expect([...s.matchAll(/tabindex="0"/g)]).toHaveLength(5); for (const e of [...ELS, 'stone']) expect(s).toContain(`data-el="${e}"`);
    expect(wheelSvg({ base: 'glass', label: 'x' })).not.toContain('role="button"');
  });
  it('adds no gold, and holds still for those who ask', () => {
    const css = ['work.css', 'glass.css', 'door.css'].map((f) => read(`src/work/${f}`)).join('\n') + shades() + Object.values(HUE).join(' ; ') + UNITS.flatMap((u) => u.hue).join(' ; ');
    const gold = (r: number, g: number, b: number) => r > 170 && g > 130 && g < r - 12 && b < g - 45;
    for (const m of css.matchAll(/(\d{1,3}), ?(\d{1,3}), ?(\d{1,3})/g)) expect(gold(+m[1], +m[2], +m[3]), m[0]).toBe(false);
    for (const m of css.matchAll(/#([0-9a-f]{6})\b/gi)) expect(gold(...([0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16)) as [number, number, number])), m[0]).toBe(false);
    expect(read('src/work/glass.css')).toContain('prefers-reduced-motion');
  });
});

describe('the Work: what is kept', () => {
  it('keeps its experience apart from the other courses', () => {
    const p = fresh(); finishTree(p, round('t1-1'), NOW); const before = learnOf(p); finishWork(p, round('w1-1'), NOW); const l = learnOf(p);
    expect(workOf(l).done['w1-1'].n).toBe(1); expect(workOf(l).xp).toBeGreaterThan(0); expect(treeOf(l).xp).toBe(treeOf(before).xp); expect(l.xp).toBe(workOf(l).xp + treeOf(l).xp); expect(pathXp(l)).toBe(0); expect(skyOf(l).xp).toBe(0); expect(Object.keys(l.done)).toHaveLength(0);
  });
  it('records what is known, and pays for a unit once', () => {
    const p = fresh(); for (const l of LESSONS) finishWork(p, round(l.id, { cards: { 'el-fire': true } }), NOW); const s = workOf(learnOf(p));
    expect(s.units).toEqual(['w1-7']); expect(s.known['el-fire'].b).toBeGreaterThan(0); const again = finishWork(p, round('w1-7'), NOW); expect(again.units).toEqual([]); expect(unitXp(1)).toBe(15);
  });
  it('keeps what a newer version of the app has added', () => {
    const p = fresh() as Progress & { learn: unknown }; p.learn = { xp: 10, done: {}, cards: {}, units: [], future: { xp: 10 } } as never;
    expect((learnOf(p) as unknown as { future: { xp: number } }).future.xp).toBe(10);
  });
  it('ranks by its own experience', () => {
    expect(workRank(0)[1]).toBe('Apprentice'); for (const [n, name] of WORK_RANKS) { expect(workRank(levelAt(n))[1]).toBe(name); if (n > 1) expect(workRank(levelAt(n) - 1)[1]).not.toBe(name); }
    expect(COURSES.map((c) => c.id)).toEqual(['tarot', 'sky', 'tree']);
  });
  it('offers its quests only to someone learning alchemy', () => {
    const own = QUESTS.filter((q) => q.work); expect(own.map((q) => q.id)).toEqual(['work-lit', 'work-right']);
    for (let d = 1; d <= 28; d++) { const day = `2027-01-${String(d).padStart(2, '0')}`;
      expect(openDay(learnOf(fresh()), day).day.q.some((q) => questById(q)?.work), day).toBe(false); expect(openDay(learnOf(fresh()), day, 'tree').day.q.some((q) => questById(q)?.work), day).toBe(false);
      const q = openDay(learnOf(fresh()), day, 'work').day.q; expect(q).toHaveLength(3); expect(q.some((x) => questById(x)?.work), day).toBe(true); expect(q.every((x) => { const k = questById(x)!; return !k.sky && !k.tree; }), day).toBe(true); }
  });
});

describe('the Work: the page', () => {
  it('is in the app: a door on the Alchemy page, and a way back', () => {
    expect(existsSync(resolve(import.meta.dirname, '../work.html'))).toBe(true); expect(read('alchemy.html')).toContain('href="work.html"'); expect(read('work.html')).toContain('href="alchemy.html"');
    for (const t of ['work', 'practice', 'elements', 'rewards']) expect(read('work.html')).toContain(`data-tab="${t}"`);
  });
  it('uses no name on the Alchemy page that another page has given a meaning', () => { expect(read('src/deck/elements.ts')).not.toMatch(/class="portal stage"/); });
});
