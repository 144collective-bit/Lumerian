import { describe, it, expect } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { PATHS, SEPHIROTH, cardInfo } from '../src/cards';
import { tarotOpts } from '../src/correspondences';
import { SPHERES as PAGES } from '../src/kabbalah/spheres';
import { PILLARS as FRAME, WORLDS as WORLD_PAGES } from '../src/kabbalah/frame';
import { UNITS, LESSONS, ENDS, SPHERES, SCORED, sphere, joined, steps, make, isOpen, nextLesson, metSpheres, metLetters, litSpheres, deepSpheres, mapOf, canPractise, buildPractice, type Ex, type Rng } from '../src/tree/course';
import { FACTS, NEEDS, PILLARS, PILLAR_IDS, pillarOf, SKIPPED, STORIES, WORLDS, WORLD_IDS, worldOf, SUITS, PLURAL, SIDES, cardName, court, near, slugOf } from '../src/tree/facts';
import { treeSvg, treeSmall, lampSvg, pillarSvg, signSvg, wingsSvg, worldSvg, shades, hueOf } from '../src/tree/lamps';
import { PATH_TEXTS } from '../src/kabbalah/paths';
import { CLIMBS, RUNS, meeting, metPaths } from '../src/tree/course';
import { SAMPLE, climbAlong, lampsOf, letterOfSign, nameOf, pathsOf, signOfOwn, wayTo, type Own } from '../src/tree/own';
import { signName } from '../src/wheel/course';
import { FITS, LAID, PLACES, arcanum, climb, follow, placeSvg } from '../src/tree/arcana';
import { AT_END, DOUBLES, FINAL_IDS, FIRST, LETTERS, LETTER_IDS, MOTHERS, OF_NAME, SEATS, SINGLES, cardOf, finalSvg, letterPic, letterSvg, letterTrace, nearMeans, sameSound } from '../src/tree/letters';
import { FINALS, SHAPES } from '../src/tree/shapes';
import { TREE_RANKS, treeRank, finishTree } from '../src/tree/state';
import { TREE_LESSONS, QUESTS, learnOf, levelAt, openDay, pathXp, questById, skyOf, treeOf, unitXp, type Result } from '../src/learn/state';
import { finishSky } from '../src/wheel/state';
import type { Progress } from '../src/progress';

const seeded = (seed: number): Rng => { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const fresh = () => ({ v: 1, seen: [], lessons: {}, log: {}, days: [], cards: {}, tries: {}, badges: {} }) as unknown as Progress;
const round = (id: string | null, more: Partial<Result> = {}): Result => ({ id, kind: id === null ? 'practice' : ENDS.includes(id) ? 'boss' : 'lesson', right: 9, of: 10, run: 5, symbols: 0, cards: {}, ...more });
const upTo = (n: number) => Object.fromEntries(LESSONS.slice(0, n).map((x) => [x.id, { n: 1, best: 1 }]));
const NOW = new Date(2026, 11, 26, 12);
const by = (label: string) => SPHERES.find((s) => s.name === label)!;

/** Checks that a round can be played, says something true, and has one right answer. */
function sound(x: Ex, where: string) {
  const text = JSON.stringify(x); expect(text, where).not.toMatch(/undefined|NaN|—|null/);
  if ('fig' in x && x.fig) for (const n of [...(x.fig.lit ?? []), ...(x.fig.tint ?? []), ...(x.fig.hot ?? [])]) expect(sphere(n), where).toBeTruthy();
  if (x.t === 'teach') { expect(x.title.length, where).toBeGreaterThan(2); expect(x.text.length, where).toBeLessThan(260); expect(!!x.fig || !!x.sphere || !!x.card || !!x.letter || !!x.rune || !!x.runes || x.finals || !!x.path, where).toBe(true); return; }
  expect(x.why.length, where).toBeGreaterThan(8); expect(x.ask.length, where).toBeLessThan(90);
  if (x.t === 'choice') {
    expect(x.opts.length, where).toBe(/^Which (side|pillar)|^What does this need|^What comes next|^Why does/.test(x.ask) ? 3 : x.ask.startsWith('Is this ') ? 2 : 4); expect(x.opts[x.a], where).toBeTruthy(); expect(new Set(x.opts.map((o) => o.label)).size, `${where}: ${x.ask}`).toBe(x.opts.length);
    const m = x.ask.match(/^Which sphere does a path join to (\w+)/); if (m) x.opts.forEach((o, i) => expect(joined(by(m[1]).n).includes(by(o.label).n), `${where}: ${o.label} and ${m[1]}`).toBe(i === x.a));
    const q = x.ask.match(/^What does (?!Daath)(\w+) mean/); if (q) expect(x.opts[x.a].label, where).toBe(by(q[1]).meaning);
    const n = 'sp' in x ? x.sp : undefined, f = n ? FACTS[n] : undefined, right = x.opts[x.a].label;
    for (const o of x.opts) if (o.card) { expect(cardName(o.card), where).toBe(o.label); expect(existsSync(resolve(import.meta.dirname, `../public/tarot/${o.card}.webp`)), o.card).toBe(true); }
    if (x.ask.startsWith('Which card belongs')) x.opts.forEach((o, i) => expect(Number(o.card!.split('-')[1]) === n, where).toBe(i === x.a));
    if ((x.ask.startsWith('Which planet') && !x.lt) || x.ask.includes('in place of a planet')) expect(right, where).toBe(f!.planet);
    if (x.ask.startsWith('Which archangel')) expect(right, where).toBe(f!.angel);
    if (/^What is the (strength|shadow) of/.test(x.ask)) expect(right, where).toBe(f![x.ask.includes('strength') ? 'strength' : 'shadow']);
    if (x.ask.startsWith('Who shows the ')) x.opts.forEach((o, i) => expect(f![x.ask.includes('strength') ? 'does' : 'slips'].includes(o.label), where).toBe(i === x.a));
    if (x.ask.startsWith('Which of these belongs')) x.opts.forEach((o, i) => expect(f!.moments.includes(o.label), where).toBe(i === x.a));
    if (x.ask === 'Which sphere is this?' || x.ask.startsWith('Is this ')) { if (x.quote) expect([sphere(n!).line, ...(f?.moments ?? []).map((m) => `${m}.`)], where).toContain(x.quote); expect(right, where).toBe(sphere(n!).name); }
  } else if (x.t === 'tap') expect(sphere(x.ok), where).toBeTruthy();
  else if (x.t === 'pairs') { expect(x.pairs.length, where).toBe(4); expect(new Set(x.pairs.map((p) => p.r)).size, where).toBe(4); for (const p of x.pairs) { if (p.rune) { const t = LETTERS[p.rune]; expect([t.means, t.of, t.sound, String(t.value), cardName(cardOf(p.rune))], where).toContain(p.r); continue; } if (!p.lamp) { expect(p.l!.length, where).toBeGreaterThan(2); continue; } const s = sphere(p.lamp), f = FACTS[p.lamp]; expect([s.meaning, s.brief, ...(f ? [f.planet, f.strength, f.shadow, f.angel, `The ${PLURAL[p.lamp]}`, `The ${court(p.lamp)?.name}`] : [])], where).toContain(p.r); } }
  else if (x.t === 'place') { expect(new Set(x.lamps).size, where).toBe(x.lamps.length); expect(x.lamps.length, where).toBeGreaterThan(2); for (const n of x.there ?? []) expect(x.lamps, where).not.toContain(n); }
  else if (x.t === 'trace') expect(LETTERS[x.lt], where).toBeTruthy();
  else if (x.t === 'lay') { expect(x.cards.length, where).toBeGreaterThan(3); expect(new Set(x.cards).size, where).toBe(x.cards.length); for (const k of x.cards) { expect(PLACES[k][1] - LAID.h / 2, `${where} ${k}`).toBeGreaterThan(x.part[0] + 8); expect(PLACES[k][1] + LAID.h / 2, `${where} ${k}`).toBeLessThan(x.part[1] - 8); for (const n of climb(k)) { const y = SEPHIROTH[n - 1].y; expect(y - 14 > x.part[0] && y + 14 < x.part[1], `${where} ${k} ${n}`).toBe(true); } } }
  else if (x.via) { const way = follow(x.from, x.via)!; expect(way[way.length - 1], where).toBe(x.to); expect(x.most, where).toBe(x.via.length); expect(new Set(way).size, where).toBe(way.length); }
  else { expect(x.most, where).toBe(steps(x.from, x.to)); expect(x.from, where).not.toBe(x.to); expect(x.most, where).toBeGreaterThan(1); }
}

describe('the Tree: the course', () => {
  it('has ten units climbing the Tree, all ten written, and says how many lessons there are', () => {
    expect(UNITS).toHaveLength(10); expect(UNITS[0].lessons).toHaveLength(7); expect(UNITS[1].lessons).toHaveLength(6); expect(UNITS[2].lessons).toHaveLength(6); expect(UNITS[3].lessons).toHaveLength(6); expect(UNITS[4].lessons).toHaveLength(5); expect(UNITS[5].lessons).toHaveLength(6); expect(UNITS[6].lessons).toHaveLength(6); expect(UNITS[7].lessons).toHaveLength(6); expect(UNITS[8].lessons).toHaveLength(6); expect(UNITS[9].lessons).toHaveLength(6); expect(LESSONS).toHaveLength(TREE_LESSONS); expect(ENDS).toHaveLength(10); expect(ENDS).toEqual(['t1-7', 't2-6', 't3-6', 't4-6', 't5-5', 't6-6', 't7-6', 't8-6', 't9-6', 't10-6']);
    expect(new Set([...LESSONS.map((x) => x.id), ...ENDS]).size).toBe(LESSONS.length);
    for (const u of UNITS) { expect(u.name.length).toBeGreaterThan(5); expect(u.line).not.toMatch(/—/); for (const c of u.hue) expect(c).toMatch(/^\d+,\d+,\d+$/); }
  });
  it('names the ten spheres as the Kabbalah pages do', () => { SPHERES.forEach((s, i) => { expect([s.n, s.name]).toEqual([PAGES[i].n, PAGES[i].name]); expect(PAGES[i].id).toBe(s.name.toLowerCase()); expect(s.line.length).toBeGreaterThan(20); }); });
  it('meets every sphere once in Unit 1, from the foot up', () => { const met = metSpheres(upTo(7)); expect(met).toEqual([10, 9, 8, 7, 6, 5, 4, 3, 2, 1]); });
  it('says only what is true of the paths', () => {
    expect(PATHS).toHaveLength(22); expect(joined(6)).toEqual([1, 2, 3, 4, 5, 7, 8, 9]); expect(joined(10)).toEqual([7, 8, 9]);
    expect(Math.max(...SPHERES.map((s) => joined(s.n).length))).toBe(joined(6).length); expect(steps(10, 6)).toBe(2); expect(steps(10, 1)).toBe(3); expect(steps(8, 4)).toBe(2);
    expect([SEPHIROTH[7].x < 150, SEPHIROTH[6].x > 150]).toEqual([true, true]);
  });
  it.each(UNITS.filter((u) => u.lessons.length).map((u) => [u.name, u] as const))('builds rounds that can always be answered, whatever the shuffle: %s', (_, u) => {
    for (const x of u.lessons) for (let seed = 1; seed <= 60; seed++) { const rounds = x.build(seeded(seed)); expect(rounds.filter(SCORED).length, x.id).toBeGreaterThanOrEqual(6); rounds.forEach((q, i) => sound(q, `${x.id} #${i} seed ${seed}`)); }
  });
  it('ends the unit by building the whole Tree', () => { const last = LESSONS[6].build(seeded(3)); expect(last.filter(SCORED)).toHaveLength(12); const x = last[last.length - 1]; expect(x.t === 'place' && x.lamps.length).toBe(10); });
  it('asks only about spheres already met in a practice round', () => {
    expect(canPractise(upTo(1))).toBe(false); expect(canPractise(upTo(2))).toBe(true);
    for (let k = 2; k <= LESSONS.length; k++) for (let seed = 1; seed <= 40; seed++) { const done = upTo(k), met = metSpheres(done), rounds = buildPractice(done, {}, seeded(seed)); expect(rounds).toHaveLength(8); rounds.forEach((q, i) => { sound(q, `practice after ${k} #${i} seed ${seed}`); if ('sp' in q && q.sp && !/flash|path join/.test(q.ask)) expect(met).toContain(q.sp); if (q.t === 'place') for (const n of q.lamps) expect(met).toContain(n); }); }
  });
  it('starts practice with what is known least', () => { const done = upTo(7), known = Object.fromEntries(SPHERES.map((s) => [`sphere-${s.n}`, { b: s.n === 5 ? 0 : 4 }])); const asked = buildPractice(done, known, seeded(5)).flatMap((q) => ('sp' in q && q.sp ? [q.sp] : [])); expect(asked).toContain(5); });
  it('opens one lesson after another', () => { expect(isOpen('t1-1', {})).toBe(true); expect(isOpen('t1-2', {})).toBe(false); expect(isOpen('t1-3', upTo(2))).toBe(true); expect(nextLesson(upTo(7))?.id).toBe('t2-1'); expect(isOpen('t2-1', upTo(6))).toBe(false); expect(isOpen('t2-1', upTo(7))).toBe(true); expect(nextLesson(upTo(LESSONS.length))).toBeNull(); });
  it('lights the Tree as it is learned', () => {
    expect(mapOf({})).toMatchObject({ base: 'dark', lit: [], tint: [], flash: false, paths: false }); expect(litSpheres(upTo(6))).toEqual([]); expect(litSpheres(upTo(7))).toEqual([10]); expect(mapOf(upTo(7))).toMatchObject({ base: 'glass', flash: true, paths: true });
  });
  it('says of the lamps it has reached what the Kabbalah pages say', () => {
    expect(Object.keys(FACTS).map(Number)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    for (const [k, f] of Object.entries(FACTS)) { const n = Number(k), page = PAGES[n - 1]; expect(f.angel).toBe(page.archangel[0]); if (n > 2 && n < 10) expect(f.planet.toLowerCase()).toBe(page.heaven[1].toLowerCase());
      expect([f.moments.length, f.does.length, f.slips.length]).toEqual([4, 2, n < 3 ? 0 : 2]); expect(f.shadow === '').toBe(page.vice === 'None'); for (const t of [f.deep, f.planetLine, f.angelLine, f.cardsLine]) { expect(t.length).toBeLessThan(200); expect(t).not.toMatch(/—/); } for (const s of SUITS) expect(cardName(slugOf(n, s))).toContain(PLURAL[n].slice(0, 3)); }
    expect([10, 9, 8, 7].map((n) => PAGES[n - 1].virtue)).toEqual(['Discrimination', 'Independence', 'Truthfulness', 'Unselfishness']);
    expect([6, 5, 4].map((n) => PAGES[n - 1].virtue)).toEqual(['Devotion to the Great Work', 'Energy and courage', 'Obedience']); expect([6, 5, 4].map((n) => PAGES[n - 1].vice.toLowerCase().includes(FACTS[n].shadow.toLowerCase()))).toEqual([true, true, true]);
    expect([3, 2].map((n) => PAGES[n - 1].virtue)).toEqual([FACTS[3].strength, FACTS[2].strength]); expect(PAGES[0].virtue).toContain(FACTS[1].strength); expect(PAGES[2].vice).toBe(FACTS[3].shadow);
  });
  it('lights each lower lamp with its own lesson, then the beams between them', () => {
    expect(deepSpheres(upTo(7))).toEqual([]); expect(litSpheres(upTo(8))).toEqual([10]); expect(litSpheres(upTo(9))).toEqual([10, 9]); expect(litSpheres(upTo(11))).toEqual([10, 9, 8, 7]);
    const lit = (n: number) => (treeSvg(mapOf(upTo(n))).match(/tl-beam lit/g) ?? []).length; expect([7, 11, 12, 13].map(lit)).toEqual([0, 0, 1, PATHS.filter((p) => p.from > 6 && p.to > 6).length]);
  });
  it('lights the middle lamps, and their beams', () => {
    expect(litSpheres(upTo(16))).toEqual([10, 9, 8, 7, 6, 5, 4]); const lit = (n: number) => (treeSvg(mapOf(upTo(n))).match(/tl-beam lit/g) ?? []).length, low = PATHS.filter((p) => p.from > 6).length;
    expect([16, 17, 18, 19].map(lit)).toEqual([low, low + 1, low + 4, PATHS.filter((p) => p.from > 3).length]);
  });
  it('gives each sphere the court cards the tarot pages give it, whichever way the reader has set them', () => {
    for (const fixed of [false, true]) { tarotOpts.knightsFixed = fixed; try {
      for (const s of SUITS) for (const rank of [11, 12, 13, 14]) { const n = cardInfo(slugOf(rank, s)).sephirah!.n; expect(court(n)?.rank).toBe(rank); }
      expect(SPHERES.filter((s) => court(s.n)).map((s) => s.n)).toEqual([2, 3, 6, 10]); expect(JSON.stringify(LESSONS[13].build(seeded(1)))).toContain(`The four ${fixed ? 'Knights' : 'Kings'}`); expect(JSON.stringify(LESSONS[21].build(seeded(1)))).toContain(`The four ${fixed ? 'Kings' : 'Knights'}`);
    } finally { tarotOpts.knightsFixed = false; } }
  });
  it('shows Daath as a ring that is never a lamp, once its lesson is done, and lights the whole Tree at the end', () => {
    expect(mapOf(upTo(19)).gap).toBe(false); expect(mapOf(upTo(20)).gap).toBe(true); const svg = treeSvg({ ...mapOf(upTo(25)), press: true }); expect(svg.match(/class="tl-lamp/g)).toHaveLength(10); expect(svg.match(/class="tl-gap/g)).toHaveLength(1); expect(svg.match(/role="button"/g)).toHaveLength(10);
    expect(litSpheres(upTo(25))).toHaveLength(10); expect(svg.match(/tl-beam lit/g)).toHaveLength(22); expect((treeSvg(mapOf(upTo(24))).match(/tl-beam lit/g) ?? []).length).toBe(PATHS.filter((p) => p.from > 3 || p.to < 4).length);
    expect(PATHS.filter((p) => p.from < 4 && p.to > 3)).toHaveLength(5);
  });
  it('never asks for a shadow that is not there, or offers one strength twice', () => {
    for (const rounds of [...LESSONS.slice(19).flatMap((x) => Array.from({ length: 60 }, (_, i) => x.build(seeded(i + 1)))), ...Array.from({ length: 80 }, (_, i) => buildPractice(upTo(25), {}, seeded(i + 1)))]) for (const q of rounds) {
      if (q.t === 'choice') { expect(q.opts.every((o) => o.label), q.ask).toBe(true); if (/shadow of/.test(q.ask)) expect(q.sp).toBeGreaterThan(2); if (/has no shadow/.test(q.ask)) expect(q.opts.filter((o) => o.lamp! < 3)).toHaveLength(1); }
      if (q.t === 'pairs') expect(q.pairs.every((p) => p.r)).toBe(true);
    }
  });
  it('stands every sphere on the pillar the Kabbalah pages and the drawing give it', () => {
    for (const [id, page] of [['severity', 'severity'], ['mercy', 'mercy'], ['middle', 'mildness']] as const) expect(PILLARS[id].spheres).toEqual(FRAME.find((f) => f.id === page)!.lit);
    for (const s of SEPHIROTH) expect(PILLARS[pillarOf(s.n)].x).toBe(s.x);
    expect(PILLAR_IDS.flatMap((k) => PILLARS[k].spheres).sort((a, b) => a - b)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    const all = PILLAR_IDS.flatMap((k) => NEEDS[k].when); expect(new Set(all).size).toBe(12);
  });
  it('raises one pillar at a time, and asks truly about them', () => {
    expect([25, 26, 27, 28].map((n) => mapOf(upTo(n)).pillars)).toEqual([[], ['severity'], ['severity', 'mercy'], ['severity', 'middle', 'mercy']]); expect([28, 29, 30].map((n) => mapOf(upTo(n)).strong!.length)).toEqual([0, 2, 3]);
    expect((treeSvg(mapOf(upTo(30))).match(/tl-col strong/g) ?? []).length).toBe(3);
    for (const x of LESSONS.slice(25, 30)) for (let seed = 1; seed <= 60; seed++) { const rounds = x.build(seeded(seed)), quotes = rounds.flatMap((q) => (q.t === 'choice' && q.quote ? [q.quote] : [])); expect(new Set(quotes).size).toBe(quotes.length);
      for (const q of rounds) if (q.t === 'choice') { const m = q.ask.match(/^Which sphere (stands|is not) on the (.*)\?$/); if (m) q.opts.forEach((o, i) => expect((PILLARS[pillarOf(o.lamp!)].name === `The ${m[2]}`) === (m[1] === 'stands')).toBe(i === q.a));
        if (q.ask === 'What does this need?') expect(NEEDS[q.opts[q.a].pillar!].when).toContain(q.quote); if (/on the other side/.test(q.ask)) { const n = by(q.ask.match(/level with (\w+)/)![1]).n; q.opts.forEach((o, i) => expect(SEPHIROTH[o.lamp! - 1].y === SEPHIROTH[n - 1].y).toBe(i === q.a)); } } }
  });
  it('says of the four worlds what the Kabbalah pages and the tarot pages say', () => {
    WORLD_IDS.forEach((id, i) => { const w = WORLDS[id], page = WORLD_PAGES[i], fact = Object.fromEntries(page.facts); expect([page.id, page.name, page.lit]).toEqual([id, w.name, w.spheres]); expect(page.meaning).toBe(`The World of ${w.of}`); expect([fact.Element, fact.Suit.toLowerCase()]).toEqual([w.element, w.suit]); expect(fact['Letter of the Name']).toContain(`(${w.he})`); expect(JSON.stringify(cardInfo(slugOf(1, w.suit as never)))).toContain(w.name); expect(w.when).toHaveLength(4); });
    expect(WORLD_IDS.flatMap((k) => WORLDS[k].spheres)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]); expect(new Set(WORLD_IDS.flatMap((k) => WORLDS[k].when)).size).toBe(16); for (const s of STORIES) expect(new Set(s.steps).size).toBe(4); expect(SKIPPED.every((s) => WORLDS[s.id])).toBe(true);
  });
  it('opens one world at a time, dims the pillars behind them, and asks truly about them', () => {
    expect([30, 31, 32, 33, 34].map((n) => mapOf(upTo(n)).worlds!.length)).toEqual([0, 1, 2, 3, 4]); expect([34, 35, 36].map((n) => [mapOf(upTo(n)).letters, mapOf(upTo(n)).vivid])).toEqual([[false, false], [true, false], [true, true]]);
    const svg = treeSvg(mapOf(upTo(36))); expect(svg.match(/tl-band strong/g)).toHaveLength(4); expect(svg.match(/tl-col back/g)).toHaveLength(3); expect(svg.match(/class="tl-he"/g)).toHaveLength(4); expect(treeSvg(mapOf(upTo(30)))).not.toContain('tl-band');
    for (const x of LESSONS.slice(30, 36)) for (let seed = 1; seed <= 60; seed++) for (const q of x.build(seeded(seed))) if (q.t === 'choice') { const right = q.opts[q.a];
      if (q.ask === 'What stage is this?') expect(WORLDS[right.world!].when).toContain(q.quote);
      if (/^Which sphere belongs to/.test(q.ask)) q.opts.forEach((o, i) => expect(q.ask.includes(WORLDS[worldOf(o.lamp!)].name)).toBe(i === q.a));
      if (/^Which world does/.test(q.ask)) expect(right.world).toBe(worldOf(q.sp!));
      if (/^What comes next/.test(q.ask)) { const at = (t: string) => { const w = WORLD_IDS.findIndex((k) => WORLDS[k].when.includes(t)); return [w, WORLDS[WORLD_IDS[w]].when.indexOf(t)]; }, [w, k] = at(q.quote!); expect(at(right.label)).toEqual([w + 1, k]); } }
  });
  it('says of the letters what the Kabbalah pages and the tarot pages say', () => {
    expect([MOTHERS.length, DOUBLES.length, SINGLES.length, FIRST.length]).toEqual([3, 7, 12, 10]); expect(PATH_TEXTS.map((p) => p.id)).toEqual(LETTER_IDS); expect(LETTER_IDS.map((k) => LETTERS[k].n)).toEqual(PATHS.map((_, i) => i));
    SINGLES.forEach((k, i) => { expect(cardInfo(cardOf(k)).sign, k).toBe(i); expect(signSvg(LETTERS[k].sign)).not.toContain('undefined'); }); expect(new Set(LETTER_IDS.map((k) => LETTERS[k].hue)).size).toBe(22);
    for (const id of WORLD_IDS) expect(LETTERS[OF_NAME[id]].he).toBe(WORLDS[id].he);
    for (const k of LETTER_IDS) { const t = LETTERS[k], page = PATH_TEXTS.find((p) => p.id === k)!, info = cardInfo(cardOf(k)); expect([t.n, t.name, t.he, t.value, t.kind]).toEqual([page.n, page.letter, page.he, page.value, page.kind]); expect(page.means.startsWith(t.means)).toBe(true); expect(info.card.title).toBe(cardName(cardOf(k))); expect(page.body.join(' ')).toContain(t.of.replace('The ', '')); for (const s of [t.look, t.carries]) { expect(s.length).toBeLessThan(140); expect(s).not.toMatch(/—/); } }
    const far = (n: number) => { const a = SEPHIROTH[PATHS[n].from - 1], b = SEPHIROTH[PATHS[n].to - 1]; return Math.hypot(a.x - b.x, a.y - b.y); }; expect(Math.max(...PATHS.map((_, n) => far(n)))).toBe(far(LETTERS.gimel.n));
  });
  it('seats each letter on its own path, clear of every lamp and of each other', () => {
    for (const k of LETTER_IDS) { const [x, y] = SEATS[k], a = SEPHIROTH[PATHS[LETTERS[k].n].from - 1], b = SEPHIROTH[PATHS[LETTERS[k].n].to - 1]; expect(Math.abs((b.x - a.x) * (y - a.y) - (b.y - a.y) * (x - a.x)) / Math.hypot(b.x - a.x, b.y - a.y), k).toBeLessThan(1); for (const s of SEPHIROTH) expect(Math.hypot(s.x - x, s.y - y), k).toBeGreaterThan(30); for (const o of LETTER_IDS) if (o !== k) expect(Math.hypot(SEATS[o][0] - x, SEATS[o][1] - y)).toBeGreaterThan(24); }
  });
  it('sets out the letters as they are learned, and asks truly about them', () => {
    expect([36, 37, 38, 39, 40].map((n) => mapOf(upTo(n)).runes!.length)).toEqual([0, 3, 5, 7, 10]); expect([40, 41, 42, 46, 47, 48].map((n) => { const m = mapOf(upTo(n)); return [m.rings!.length, m.bright!.length, m.glow]; })).toEqual([[0, 0, false], [10, 0, false], [10, 10, false], [10, 10, false], [22, 10, false], [22, 22, true]]); expect([42, 43, 44, 45, 46].map((n) => mapOf(upTo(n)).runes!.length)).toEqual([10, 13, 16, 19, 22]);
    expect(treeSvg(mapOf(upTo(42))).match(/tl-rune ringed bright/g)).toHaveLength(10); expect(treeSvg(mapOf(upTo(48))).match(/tl-rune ringed bright/g)).toHaveLength(22); expect(treeSvg(mapOf(upTo(48))).match(/tl-beam own lit/g)).toHaveLength(22); expect(treeSvg(mapOf(upTo(47)))).not.toContain(' own');
    const pathOf = (label: string) => PATHS[LETTERS[LETTER_IDS.find((x) => LETTERS[x].name === label)!].n], ends = (label: string) => `${sphere(pathOf(label).from).name} and ${sphere(pathOf(label).to).name}`;
    for (const x of LESSONS.slice(36, 48)) for (let seed = 1; seed <= 60; seed++) { const met = new Set(metLetters(upTo(LESSONS.indexOf(x)))); for (const q of x.build(seeded(seed))) {
      if (LESSONS.indexOf(x) < 42) for (const o of q.t === 'choice' ? q.opts : []) if (o.rune) expect(FIRST, x.id).toContain(o.rune);
      if (q.t === 'teach' && q.rune) met.add(q.rune); if (q.t === 'teach' && q.runes && LESSONS.indexOf(x) > 41) for (const k of q.runes) expect(met.has(k), x.id).toBe(true); if (q.t === 'pairs') expect(new Set(q.pairs.map((p) => p.r)).size).toBe(q.pairs.length); if (q.t === 'pairs') for (const p of q.pairs) if (p.rune) expect(met.has(p.rune), x.id).toBe(true);
      if ((q.t !== 'choice' && q.t !== 'trace') || !q.lt) continue; expect(met.has(q.lt), `${x.id}: ${q.ask}`).toBe(true); if (q.t === 'trace') continue; const t = LETTERS[q.lt], right = q.opts[q.a];
      if (/^Which one is|sits on this path|^Which letter|mother letter/.test(q.ask)) expect(right.label).toBe(t.name); if (/this path/.test(q.ask)) expect(q.fig!.lit).toEqual([pathOf(right.label).from, pathOf(right.label).to]);
      if (/two lamps/.test(q.ask)) expect(right.label).toBe(ends(t.name)); if (/tarot card/.test(q.ask)) expect(right.card).toBe(cardOf(q.lt)); if (q.ask === t.heard) for (const o of q.opts) if (o.label !== t.name) expect(sameSound(o.rune!, q.lt), q.ask).toBe(false); if (/^What does the letter/.test(q.ask)) for (const o of q.opts) if (o.label !== t.means) expect(nearMeans(LETTER_IDS.find((k) => LETTERS[k].means === o.label)!, q.lt)).toBe(false);
      if (/ends a word/.test(q.ask)) { expect(q.final).toBe(q.lt); expect(q.opts.every((o) => FINAL_IDS.includes(o.rune as never))).toBe(true); }
      if (/^Which (element|planet|zodiac)/.test(q.ask)) expect(right.label).toBe(t.of); if (/^Which number/.test(q.ask)) expect(right.label).toBe(String(t.value)); if (/mother/.test(q.ask)) expect(q.opts.filter((o) => LETTERS[o.rune!].kind === 'mother')).toHaveLength(1); } }
  });
  it('asks after every part of the alphabet once it is learned, with one right answer', () => {
    for (const n of [48, 52, 54, 60]) for (let seed = 1; seed <= 100; seed++) for (const q of buildPractice(upTo(n), {}, seeded(seed))) { sound(q, `practice ${n} ${seed}`); if (q.t === 'choice') { expect(new Set(q.opts.map((o) => o.label)).size).toBe(q.opts.length); if (q.lt && q.ask === LETTERS[q.lt].heard) expect(q.opts.filter((o) => sameSound(o.rune!, q.lt!))).toHaveLength(1); } if (q.t === 'pairs' && q.pairs[0].rune) expect(q.pairs).toHaveLength(4); }
    for (const k of FINAL_IDS) { expect(finalSvg(k)).not.toMatch(/undefined|NaN/); expect(FINALS[k]).not.toBe(SHAPES[k].d); expect(AT_END[k]).toContain(LETTERS[k].name); }
  });
  it('gives every path a reason for its card, and a place for it clear of the lamps and the other cards', () => {
    expect(Object.keys(FITS).sort()).toEqual([...LETTER_IDS].sort()); expect(new Set(LETTER_IDS.map((k) => FITS[k].line)).size).toBe(22); const { w, h } = LAID;
    for (const k of LETTER_IDS) { const f = FITS[k], [a, b] = climb(k), [x, y] = PLACES[k], A = SEPHIROTH[a - 1], B = SEPHIROTH[b - 1]; expect(f.why.length, k).toBeLessThan(170); expect(f.line.length, k).toBeLessThan(64); expect(f.why + f.line).not.toMatch(/—/); expect(a).toBeGreaterThan(b);
      if (k !== 'gimel') for (const n of [a, b]) expect(f.why, k).toContain(sphere(n).name); expect(placeSvg(k)).not.toMatch(/undefined|NaN/); expect(cardInfo(cardOf(k)).card.title).toBe(arcanum(k));
      expect(Math.abs((B.x - A.x) * (y - A.y) - (B.y - A.y) * (x - A.x)) / Math.hypot(B.x - A.x, B.y - A.y), k).toBeLessThan(1.5);
      for (const s of SEPHIROTH) expect(Math.hypot(Math.max(0, Math.abs(s.x - x) - w / 2), Math.max(0, Math.abs(s.y - y) - h / 2)), `${k} ${s.name}`).toBeGreaterThan(20);
      for (const o of LETTER_IDS) if (o !== k) expect(Math.abs(PLACES[o][0] - x) >= w || Math.abs(PLACES[o][1] - y) >= h, `${k} ${o}`).toBe(true); }
  });
  it('walks every path once, from the ground up, and follows only cards already met', () => {
    const walked = metPaths(upTo(54)); expect(walked).toHaveLength(22); expect(new Set(walked).size).toBe(22); expect([walked[0], walked[21]]).toEqual(['tau', 'aleph']); for (const [from, via] of [...RUNS.flat(), ...CLIMBS]) expect(follow(from, via), via.join()).toBeTruthy(); for (const [from, via] of CLIMBS) expect([from, follow(from, via)!.slice(-1)[0]]).toEqual([10, 1]);
    for (const x of LESSONS.slice(48, 54)) for (let seed = 1; seed <= 60; seed++) { const met = new Set(metPaths(upTo(LESSONS.indexOf(x)))); for (const q of x.build(seeded(seed))) {
      if (q.t === 'teach' && q.path) { met.add(q.path); continue; } const used = q.t === 'walk' ? q.via! : q.t === 'lay' ? q.cards : q.t === 'choice' ? [q.lt!] : []; for (const k of used) expect(met.has(k), `${x.id} ${k}`).toBe(true);
      if (q.t === 'pairs') for (const p of q.pairs) { const k = LETTER_IDS.find((o) => arcanum(o) === p.l)!; expect(p.r).toBe(climb(k).map((n) => sphere(n).name).join(' and ')); expect(met.has(k), x.id).toBe(true); }
      if (q.t === 'choice') { const right = q.opts[q.a].label, own = climb(q.lt!).map((n) => sphere(n).name).join(' and '); expect(right).toBe(/^Which two/.test(q.ask) ? own : /^Why/.test(q.ask) ? FITS[q.lt!].line : arcanum(q.lt!)); if (/^Why/.test(q.ask)) expect(q.ask).toContain(own); } } }
    expect([48, 49, 53, 54].map((n) => { const m = mapOf(upTo(n)); return [m.walked!.length, m.climb]; })).toEqual([[0, false], [4, false], [22, false], [22, true]]); const svg = treeSvg(mapOf(upTo(54))); expect(svg.match(/tl-beam walked own lit/g)).toHaveLength(22); expect(svg.match(/tl-climb/g)).toHaveLength(1);
  });
  it('gives each sign of the zodiac its own path, and a climb from the ground to it', () => {
    for (let s = 0; s < 12; s++) { const k = letterOfSign(s); expect(LETTERS[k].kind).toBe('single'); expect(LETTERS[k].of).toBe(signName(s)); const via = climbAlong(k), way = follow(10, via)!; expect(way, k).toBeTruthy(); expect(via).toContain(k); expect(new Set(way).size, k).toBe(way.length); expect(via.length, k).toBeGreaterThan(1); expect(via.length, k).toBeLessThan(5); }
    expect(new Set(Array.from({ length: 12 }, (_, s) => letterOfSign(s))).size).toBe(12); expect(wayTo(10, 1)).toHaveLength(steps(10, 1));
  });
  it('makes the last unit out of the three paths, whatever the signs and whoever they belong to', () => {
    let n = 0; for (let a = 0; a < 12; a++) for (let b = 0; b < 12; b++) { const c = (a * 5 + b * 7) % 12, d = n % 4, own: Own[] = [{ who: 'sun', k: letterOfSign(a), yours: d > 0 }, { who: 'moon', k: letterOfSign(b), yours: d > 1 }, { who: 'rise', k: letterOfSign(n % 9 ? c : a), yours: d > 2 }], ids = pathsOf(own); n++;
      expect(meeting(own).length).toBeLessThan(200); expect(meeting(own)).not.toMatch(/undefined/); expect(lampsOf(own).length).toBeLessThanOrEqual(ids.length * 2);
      for (const x of UNITS[9].lessons) for (const q of x.build(seeded(n), own)) { sound(q, `${x.id} ${a} ${b}`); const text = JSON.stringify(q);
        if (!own.some((o) => o.yours)) expect(text, x.id).not.toMatch(/[Yy]our (Sun|Moon|rising)/); if (own.every((o) => o.yours)) expect(text, x.id).not.toMatch(/today|London/i);
        if (q.t === 'choice' && q.ask.startsWith('Which of these lamps')) q.opts.forEach((o, i) => expect(lampsOf(own).includes(by(o.label).n)).toBe(i === q.a));
        if (q.t === 'choice' && q.ask.startsWith('Which two lamps does the path of')) expect(q.opts[q.a].label).toBe(climb(q.lt!).map((m) => sphere(m).name).join(' and '));
        if (q.t === 'tap' && q.ask.startsWith('The path of')) expect(climb(own.find((o) => q.ask.includes(` ${signOfOwn(o)} `))!.k)[1]).toBe(q.ok);
        if (q.t === 'pairs' && q.ask.startsWith('Match each sign')) for (const p of q.pairs) { const k = LETTER_IDS.find((m) => LETTERS[m].of === p.l)!; expect([LETTERS[k].name, arcanum(k), climb(k).map((m) => sphere(m).name).join(' and ')]).toContain(p.r); } }
      const map = mapOf(upTo(60), own); expect(map.mine).toEqual(ids); expect(treeSvg(map).match(/tl-beam[^"]* mine/g)).toHaveLength(ids.length); }
    expect(SAMPLE.map(nameOf)).toEqual(['Today’s Sun', 'Today’s Moon', 'The sign rising now']); expect([54, 55, 57, 59, 60].map((k) => { const m = mapOf(upTo(k), SAMPLE); return [m.mine!.length, m.halo, m.shine]; })).toEqual([[0, false, false], [1, false, false], [3, false, false], [3, true, false], [3, true, true]]);
  }, 20000);
  it('draws every letter whole, with lines to follow that stay inside its box', () => { for (const k of LETTER_IDS) { expect(SHAPES[k].lines.length).toBeGreaterThan(0); for (const d of [...SHAPES[k].lines, ...SHAPES[k].pic]) expect(d, k).toMatch(/^M/); for (const s of [letterSvg(k), letterPic(k), letterTrace(k)]) expect(s).not.toMatch(/undefined|NaN/); expect(letterTrace(k).match(/role="button"/g)).toHaveLength(SHAPES[k].lines.length); expect(shades()).toContain(`id="tl-in-${k}"`); } });
  it('never sets two spheres against each other that could both be right', () => {
    const owner = (of: 'moments' | 'does' | 'slips', t: string) => Number(Object.keys(FACTS).find((k) => FACTS[Number(k)][of].includes(t)));
    for (const x of LESSONS.slice(7)) for (let seed = 1; seed <= 60; seed++) for (const q of x.build(seeded(seed))) if (q.t === 'choice' && 'sp' in q && q.sp) {
      const of = q.ask.startsWith('Which of these belongs') ? 'moments' : /^Who shows the strength/.test(q.ask) ? 'does' : /^Who shows the shadow/.test(q.ask) ? 'slips' : null;
      if (of) q.opts.forEach((o, i) => { if (i !== q.a) expect(near(of, q.sp!, owner(of, o.label)), `${x.id}: ${o.label}`).toBe(false); });
      if (q.ask === 'Which sphere is this?' && q.quote) q.opts.forEach((o, i) => { if (i !== q.a) expect(near('moments', q.sp!, by(o.label).n)).toBe(false); });
    }
  });
  it('ends each lesson on one of the higher spheres on a question to think about', () => { for (const x of [...LESSONS.slice(13, 16), ...LESSONS.slice(20, 23)]) { const l = x.build(seeded(2)), q = l[l.length - 1]; expect(q.t === 'teach' && q.of).toBe('reflect'); } for (const [a, b] of Object.values(SIDES)) expect(joined(a.n)).toContain(b.n); });
  it('teaches a sphere before it asks what belongs to it', () => {
    for (const x of LESSONS.slice(7)) for (let seed = 1; seed <= 40; seed++) { const known = new Set(deepSpheres(upTo(LESSONS.indexOf(x)))); if (x.deep) known.add(x.deep); for (const q of x.build(seeded(seed))) if (q.t === 'pairs') for (const p of q.pairs) if (p.lamp) expect(known.has(p.lamp), x.id).toBe(true); }
    for (let k = 8; k <= LESSONS.length; k++) for (let seed = 1; seed <= 40; seed++) for (const q of buildPractice(upTo(k), {}, seeded(seed))) if (q.t === 'choice' && !q.lt && /planet|archangel|card belongs|shows the/.test(q.ask)) expect(deepSpheres(upTo(k)), q.ask).toContain(q.sp);
  });
  it('walks no straight path that it says needs more steps', () => { for (const a of SPHERES) for (const b of SPHERES) if (a.n !== b.n) { const x = make.walk(a.n, b.n); expect(x.t === 'walk' && x.most === 1).toBe(joined(a.n).includes(b.n)); } });
});

describe('the Tree: the drawing', () => {
  it('draws ten lamps and twenty-two beams, with every shade it uses', () => {
    const svg = treeSvg({ base: 'lit', paths: true, names: 'all', flash: true, nums: true, press: true, label: 'x' }), defs = shades();
    expect(svg.match(/class="tl-lamp/g)).toHaveLength(10); expect(svg.match(/class="tl-beam lit/g)).toHaveLength(22); expect(svg.match(/role="button"/g)).toHaveLength(10);
    for (const s of [svg, treeSvg({ base: 'glass', tint: [1, 2], empty: [3] }), treeSmall({ base: 'dark', lit: [4], tint: [5] }), lampSvg(6), lampSvg(6, 'glass'), wingsSvg(8), signSvg('elements'), signSvg('venus'), treeSvg({ base: 'lit', marks: [10, 9, 8, 7, 6, 5, 4, 3, 2, 1], gap: 'bright' }), treeSmall({ gap: true, pillars: PILLAR_IDS }), treeSvg({ pillars: PILLAR_IDS, strong: ['mercy'] }), pillarSvg('middle'), worldSvg('briah'), treeSvg({ worlds: WORLD_IDS, letters: true, vivid: true }), signSvg('zodiac'), signSvg('motion')]) { expect(s).not.toMatch(/undefined|NaN/); for (const m of s.matchAll(/url\(#([\w-]+)\)/g)) expect(defs).toContain(`id="${m[1]}"`); }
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
  it('pays for the unit once', () => { const p = fresh(); for (const x of LESSONS) finishTree(p, round(x.id), NOW); const l = learnOf(p); expect(treeOf(l).units).toEqual(['t1-7', 't2-6', 't3-6', 't4-6', 't5-5', 't6-6', 't7-6', 't8-6', 't9-6', 't10-6']); const again = finishTree(p, round('t1-7'), NOW); expect(again.units).toEqual([]); expect(unitXp(1)).toBe(15); });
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

describe('the Tree: badges', async () => {
  const { BADGES, TREE_ENDS, TREE_MOTHERS, TREE_DOUBLES, TREE_MIDDLE } = await import('../src/achievements'), { omens } = await import('../src/tree/state'), { moonToday } = await import('../src/learn/moon');
  const { STROKES, WAYS } = await import('../src/badges/emblems'), { lookOf } = await import('../src/badges/medal');
  const tree = BADGES.filter((b) => b.id.startsWith('tree-')), named = (id: string) => tree.find((b) => b.id === id)!, ctx = (p: Progress) => ({ s: {} as never, charts: 0, r: {} as never, l: learnOf(p) }), gold = { b: 5, d: '2027-01-01', on: '2026-12-01' } as never;
  /** What a lesson notes as known, as play.ts does. */
  const noted = (x: Ex): string[] => (x.t === 'teach' ? [] : [...('sp' in x && x.sp ? [`sphere-${x.sp}`] : []), ...('lt' in x && x.lt ? [`letter-${x.lt}`] : [])]);
  it('has ten to work for and four secrets, holds to the course, and has crystal where the others have gold', () => {
    expect(tree.filter((b) => !b.secret)).toHaveLength(10); expect(tree.filter((b) => b.secret)).toHaveLength(4);
    expect(TREE_ENDS).toEqual(ENDS); expect(TREE_MOTHERS).toEqual(MOTHERS); expect([...TREE_DOUBLES].sort()).toEqual([...DOUBLES].sort());
    for (const b of tree) expect(lookOf(b)).toBe(b.secret ? 'secret' : b.tier === 'gold' ? 'crystal' : b.tier ?? 'bronze'); expect(BADGES.filter((b) => lookOf(b) === 'crystal').every((b) => tree.includes(b))).toBe(true); expect(BADGES.some((b) => b.id.startsWith('path-') && lookOf(b) === 'gold')).toBe(true);
    for (const b of tree) { const m = b.how.match(/^Finish Unit (\d+) of the Tree, (.+)$/); if (m) { const u = UNITS[Number(m[1]) - 1]; expect(u.name).toBe(m[2]); expect(b.at!(ctx(fresh()))).toEqual([0, u.lessons.length]); } }
  });
  it('engraves the letters and the paths the lessons teach', () => {
    for (const [k, d] of Object.entries(STROKES)) expect(d, k).toBe(SHAPES[k as keyof typeof SHAPES].lines.join(''));
    expect(WAYS).toHaveLength(22); for (const [a, b] of WAYS) expect(joined(a), `${a} and ${b}`).toContain(b);
  });
  it('gives each milestone in the unit it belongs to, and never before, whatever is asked', () => {
    for (const seed of [1, 7, 42, 99, 2026]) {
      const p = fresh(), when: Record<string, string> = {};
      for (const x of LESSONS) { finishTree(p, round(x.id, { cards: Object.fromEntries(x.build(seeded(seed)).flatMap(noted).map((k) => [k, false])) }), NOW); for (const b of tree) if (!when[b.id] && b.got(ctx(p))) when[b.id] = x.id; }
      expect(when).toMatchObject({ 'tree-first': 't1-1', 'tree-lamps': 't4-6', 'tree-pillars': 't5-5', 'tree-worlds': 't6-6', 'tree-climb': 't9-6', 'tree-whole': 't10-6' }); expect(when['tree-letters']).toMatch(/^t8-/);
      for (const k of ['tree-mothers', 'tree-doubles', 'tree-bright', 'tree-all', 'tree-week', 'tree-full', 'tree-middle']) expect(when[k], k).toBeUndefined();
    }
  });
  it('gives the bright ones only when all of their lights are full', () => {
    const p = fresh(); finishTree(p, round('t1-1'), NOW); const c = ctx(p), k = treeOf(c.l).known; learnOf(p).tree!.known = k; const has = (id: string) => named(id).got(c);
    for (const m of MOTHERS.slice(0, 2)) k[`letter-${m}`] = gold; expect(has('tree-mothers')).toBe(false); expect(named('tree-mothers').at!(c)).toEqual([2, 3]); k[`letter-${MOTHERS[2]}`] = gold; expect(has('tree-mothers')).toBe(true);
    for (const m of DOUBLES) k[`letter-${m}`] = gold; expect(has('tree-doubles')).toBe(true); for (let n = 1; n < 10; n++) k[`sphere-${n}`] = gold; expect(has('tree-bright')).toBe(false); k['sphere-10'] = gold; expect(has('tree-bright')).toBe(true); expect(has('tree-all')).toBe(false);
    for (const m of SINGLES.slice(1)) k[`letter-${m}`] = gold; expect(has('tree-all')).toBe(false); k[`letter-${SINGLES[0]}`] = gold; expect(has('tree-all')).toBe(true);
  });
  it('finds each secret, and only when it is due', () => {
    const p = fresh(); for (let i = 0; i < 6; i++) { const d = new Date(2026, 11, 20 + i, 12); finishTree(p, round('t1-1'), d, omens(d)); } expect(named('tree-week').got(ctx(p))).toBe(false);
    finishTree(p, round('t1-1'), NOW, omens(NOW)); expect(named('tree-week').got(ctx(p))).toBe(true); finishTree(p, round('t1-1'), NOW, omens(NOW)); expect(learnOf(p).flags.filter((f) => f.startsWith('tree-day-'))).toHaveLength(7); expect(named('tree-full').got(ctx(p))).toBe(false);
    finishTree(p, round('t1-1'), NOW, omens(NOW, [172, 184])); expect(named('tree-full').got(ctx(p))).toBe(true); expect(omens(NOW, [355, 8])).toHaveLength(1); expect(omens(NOW, [181, 193])).toHaveLength(1); expect(omens(NOW, null)).toHaveLength(1);
    // The World, Temperance and The High Priestess lie on the middle pillar's three paths
    const mid = PATHS.filter((x) => [x.from, x.to].every((s) => PILLARS.middle.spheres.includes(typeof s === 'number' ? s : by(String(s)).n))); expect(mid).toHaveLength(3); expect(TREE_MIDDLE).toHaveLength(3);
    for (const id of TREE_MIDDLE) { expect(named('tree-middle').got(ctx(p))).toBe(false); finishTree(p, round(id), NOW); finishTree(p, round(id, { right: 10 }), NOW); } expect(named('tree-middle').got(ctx(p))).toBe(true);
  });
  it('finds a full Moon about once in every lunar month', () => {
    const full: number[] = []; for (let i = 0; i < 180; i++) if (omens(NOW, moonToday(new Date(2026, 6, 1 + i, 15))).includes('tree-full')) full.push(i);
    expect([6, 7]).toContain(full.length); for (let i = 1; i < full.length; i++) expect(Math.abs(full[i] - full[i - 1] - 29.5)).toBeLessThan(1.6);
  });
});

describe('the Tree: its side of the tile on Home', async () => {
  const { treeSide, LAMP_OF_DAY } = await import('../src/tree/tile'), { courseNow, keepCourse } = await import('../src/learn/state');
  const learner = (n: number) => { const l = learnOf(fresh()); if (n) { l.xp = n * 30; l.tree = { ...treeOf(l), xp: n * 30, done: upTo(n), known: Object.fromEntries([...metSpheres(upTo(n)).map((k) => `sphere-${k}`), ...metLetters(upTo(n)).map((k) => `letter-${k}`)].map((k) => [k, { b: 1, d: '2027-01-01', on: '2026-12-01' }])) as never }; } return l; };
  it('offers the next lesson at every step, and practice at the end', () => {
    LESSONS.forEach((x, n) => { const s = treeSide(learner(n), '2026-12-26'); expect(s.to).toBe(`tree.html#l=${x.id}`); expect(s.title).toBe(x.title); expect(s.fresh).toBe(n === 0); expect(s.art + s.daily + s.over + s.line + s.stats.join()).not.toMatch(/undefined|NaN|null|—/); expect(s.art).not.toMatch(/tabindex|role="button"/); });
    const s = treeSide(learner(LESSONS.length), '2026-12-26'); expect(s.to).toBe('tree.html#practice'); expect(s.go).toBe('Practise'); expect(s.stats[1][1]).toContain(`${LESSONS.length}<i>/${LESSONS.length}`); expect(s.stats[2][1]).toContain('32<i>/32');
  });
  it('lights the lamp whose planet rules the day', () => {
    ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'].forEach((planet, d) => { const [n, line] = LAMP_OF_DAY[d]; expect(FACTS[n].planet.replace('The ', '')).toBe(planet); expect(line).toContain(planet); expect(line.length).toBeLessThan(40); const s = treeSide(learner(3), `2026-12-${20 + d}`); expect(s.daily).toContain(`<b>${sphere(n).name}</b>`); expect(PAGES.map((x) => x.name.toLowerCase())).toContain(s.daily.match(/kabbalah\.html#(\w+)/)![1]); });
  });
  it('opens on the course used last, or on the first one begun', () => {
    const mem = new Map<string, string>(), was = (globalThis as { localStorage?: unknown }).localStorage; (globalThis as { localStorage?: unknown }).localStorage = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v) };
    const begun = (sky: number, tree: number, path: number) => mem.set('orrery.progress', JSON.stringify({ v: 1, learn: { xp: sky + tree + path, sky: { xp: sky, done: {}, known: {}, units: [] }, tree: { xp: tree, done: {}, known: {}, units: [] } } }));
    try {
      expect(courseNow()).toBe('tarot'); begun(0, 40, 0); expect(courseNow()).toBe('tree'); begun(40, 40, 0); expect(courseNow()).toBe('sky'); begun(40, 40, 40); expect(courseNow()).toBe('tarot');
      for (const c of ['tree', 'sky', 'tarot'] as const) { keepCourse(c); expect(courseNow()).toBe(c); } mem.set('orrery.course', 'odd'); expect(courseNow()).toBe('tarot');
    } finally { (globalThis as { localStorage?: unknown }).localStorage = was; }
  });
});

describe('the Tree: the unit pictures', async () => {
  const { SCENES, scene, sceneSmall } = await import('../src/tree/scenes');
  it('has one for every unit, each its own, with no broken numbers', () => {
    expect(Object.keys(SCENES)).toEqual(UNITS.map((u) => u.id)); const all = UNITS.map((u) => scene(u.id, 0.5)); expect(new Set(all).size).toBe(UNITS.length);
    for (const a of all) { expect(a.length).toBeGreaterThan(1500); expect(a).not.toMatch(/NaN|undefined|Infinity/); expect(a).toContain('--ua:0.5'); expect(a).not.toMatch(/tabindex|role=/); }
  });
  it('names its colours afresh each time, and stays in line until the unit is finished', () => {
    for (const u of UNITS) { const two = scene(u.id, 1) + sceneSmall(u.id, true), ids = [...two.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]); expect(ids.length).toBeGreaterThan(4); expect(new Set(ids).size).toBe(ids.length); for (const [, k] of two.matchAll(/url\(#([^)]+)\)/g)) expect(ids).toContain(k);
      expect(sceneSmall(u.id, false)).toContain('ks line'); expect(sceneSmall(u.id, false)).not.toMatch(/Gradient|rgb\(/); expect(sceneSmall(u.id, true)).toContain('ks paint'); }
  });
});

describe('the Tree: the pictures above the questions', async () => {
  const { askArt } = await import('../src/tree/ask');
  const own: Own[] = [{ who: 'sun', k: 'teth', yours: true }, { who: 'moon', k: 'qoph', yours: true }, { who: 'rise', k: 'lamed', yours: true }];
  it('show what a question names, and never what it asks for', () => {
    let plain = 0, shown = 0;
    for (const l of LESSONS) for (let i = 0; i < 12; i++) for (const x of l.build(Math.random, own)) {
      if (x.t !== 'choice') continue; const art = askArt(x, l.id.split('-')[0]), right = x.opts[x.a], n = right.lamp ?? SPHERES.find((s) => s.name === right.label)?.n;
      if (x.card || x.rune || x.final || x.fig || x.opts[0].card || x.opts[0].bare) { expect(art).toBe(''); continue; }
      if (!x.quote) { plain++; if (art) shown++; } expect(art).not.toMatch(/undefined|NaN/); if (!art) continue;
      expect(art).toContain('aria-hidden="true"'); const seen = art.replace(/<span class="ka-l ka-x"[^>]*>(<svg.*?<\/svg>)<svg.*?<\/svg><\/span>/g, '$1');   // what can be seen before the answer
      if (n && !new RegExp(`\\b${sphere(n).name}\\b`).test(x.ask)) { if (!art.includes('ka-p')) expect(art).toContain('ka-x'); expect(seen).not.toContain(`tl-lit${n})`); expect(seen).not.toContain(hueOf(n)); }
      for (const s of SPHERES) if (seen.includes(`tl-lit${s.n})`)) expect(x.ask).toContain(s.name);
      if (right.rune) expect(seen).not.toContain(SHAPES[right.rune].d);
    }
    expect(shown / plain).toBeGreaterThan(0.9);
  });
});

describe('the Tree: a unit finished', async () => {
  const { sceneSmall } = await import('../src/tree/scenes');
  it('has a title and a line on what was learned for every unit but the last, which has an ending of its own', () => {
    for (const [i, u] of UNITS.entries()) {
      expect(Boolean(u.won)).toBe(i < UNITS.length - 1); if (!u.won) continue;
      expect(u.won[0].length).toBeLessThan(24); expect(u.won[1].length).toBeLessThan(110); expect(u.won.join(' ')).not.toMatch(/—|gold/i); expect(sceneSmall(u.id, true)).toContain('paint');
      const own = [[], [10, 9, 8, 7], [6, 5, 4], [3, 2, 1]][i] ?? []; for (const n of own) expect(u.won[1]).toContain(sphere(n).name);
    }
  });
});
