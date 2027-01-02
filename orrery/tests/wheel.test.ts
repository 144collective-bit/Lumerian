import { describe, it, expect } from 'vitest';
import { SIGNS } from '../src/correspondences';
import { geo, moonInfo, aspects, ASPECT_TYPES } from '../src/ephemeris';
import { moonLine, UNITS, LESSONS, ENDS, KINDS, STARTS, LORE, TAUGHT, LIGHTS, SCORED, FACE, ORBS, PLANETS, SHAPES, PHASES, VERB, HOW3, ph, sky5, quickSky, sentence, daySentence, phaseOf, elongation, signAtLon, orb, quickOrb, metOrbs, ASPECTS, APART, SHORT, WHAT, asp, duos, quickAsp, HOUSES, ORD, LEAD, hs, quickHouse, inHouse, houseAt, PLACE, placeOf, wholeOf, HEART, SOOTHE, SEEM, portrait, chartRuler, readFrom, big, full, STEPS, MOMENTS, busiest, crowdChart, fullSign, leadEl, strongest, readingOf, dayReading, busyText, type Natal, aspectsOf, aspectOfSigns, linesOf, talk, sign2, quick, metSigns, make, signOfDay, onEdge, datesOf, buildPractice, canPractise, nextLesson, isOpen, elOf, modeOf, type Ex, type Me, type Rng, type Sky } from '../src/wheel/course';
import { at, topAt, turnFor, ringSvg } from '../src/wheel/ring';
import { FIGS, joins, figSvg } from '../src/wheel/figures';
import { ORB_RGB, ASP_D, ASP_RGB, HOUSE_RGB, bigSvg, wholeSvg, houseSvg, aspSvg, aspGl, orbSvg, litPath, moonSvg, phaseSvg, moonRingSvg } from '../src/wheel/orbs';
import { sigilPath } from '../src/deck/sigils';
import { buildChart, houseOf } from '../src/natal';
import { skySide } from '../src/wheel/tile';
import { skyArt, skyArtSmall } from '../src/wheel/unitArt';
import { SKY_LESSONS, openDay, questById } from '../src/learn/state';
import { finishSky, skyRank, SKY_RANKS } from '../src/wheel/state';
import { finish, learnOf, skyOf, pathXp, levelInfo, levelOf, levelAt, unitXp, type Result } from '../src/learn/state';
import type { Progress } from '../src/progress';

/** A source of chance that gives the same run for the same seed. */
const seeded = (seed: number): Rng => { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
/** Three real skies (25 December 2026, 10 February 2027, 20 March 2025), then three awkward ones: nothing moving backwards, everything in one sign, and a New Moon on the edge of a sign. */
const retro = (...on: number[]) => Array.from({ length: 10 }, (_, i) => on.includes(i));
const SKIES: Sky[] = [
  { lon: [273.7, 114.2, 269.6, 227.2, 158.9, 146.8, 8.1, 62.5, 1.7, 304.2], retro: retro(5, 7) },
  { lon: [321.5, 4.8, 335.9, 278.0, 154.3, 142.1, 11.1, 61.7, 2.6, 305.6], retro: retro(2, 4, 5) },
  { lon: [0.1, 247.8, 7.8, 4.2, 110.3, 74.3, 353.1, 54.3, 359.6, 303.3], retro: retro(2, 3) },
  { lon: [40, 130, 55, 20, 200, 250, 290, 310, 330, 350], retro: retro() },
  { lon: [61, 63, 65, 67, 69, 71, 73, 75, 77, 79], retro: retro(2, 3, 4, 5, 6, 7, 8, 9) },
  { lon: [359.9, 0.4, 100, 140, 180, 220, 260, 300, 340, 20], retro: retro(9) },
];
const ME: Me[] = [{ sun: null, todayLon: 273, sky: SKIES[0] }, { sun: 4, todayLon: 12, sky: SKIES[1] }, { sun: 11, todayLon: 359.9, sky: SKIES[2] }];
const names = SIGNS.map((s) => s.name), idx = (label: string) => names.indexOf(label);
const fresh = () => ({ v: 1, seen: [], lessons: {}, log: {}, days: [], cards: {}, tries: {}, badges: {} }) as unknown as Progress;
const round = (id: string | null, more: Partial<Result> = {}): Result => ({ id, kind: id === 'a1-7' || id === 'a2-8' || id === 'a3-8' || id === 'a4-8' || id === 'a5-7' || id === 'a6-7' || id === 'a7-7' || id === 'a8-6' || id === 'a9-6' || id === 'a10-6' ? 'boss' : id === 'a2-7' || id === 'a3-7' || id === 'a4-7' || id === 'a5-6' || id === 'a6-6' || id === 'a7-6' || id === 'a8-5' ? 'speed' : id ? 'lesson' : 'practice', right: 9, of: 10, run: 4, symbols: 0, cards: {}, ...more });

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
    expect(x.items.length, where).toBe(6); for (const it of x.items) { expect(x.bins[it.bin], where).toBeTruthy(); if (it.planet) expect(sigilPath(it.planet), where).toBeTruthy(); }
    expect(new Set(x.items.map((it) => it.label)).size, where).toBe(6); if (x.bins.length === 2) expect(new Set(x.items.map((it) => it.bin)).size, `${where}: both bins are used`).toBe(2);
  } else if (x.t === 'order') {
    expect(x.items.length, where).toBe(4); if (x.steps) for (const k of x.items) expect(STEPS[k], where).toBeTruthy();
    if (x.planets) for (let i = 1; i < 4; i++) expect(ORBS[x.items[i]].years, `${where}: no two planets of the same pace`).toBeGreaterThan(ORBS[x.items[i - 1]].years);
    else for (let i = 1; i < 4; i++) expect(x.items[i], where).toBe(x.items[i - 1] + 1);   // never past Pisces, so the first is never in doubt
  } else if (x.t === 'ring') {
    expect(x.ok.length, where).toBeGreaterThan(0); for (const s of x.ok) { expect(Number.isInteger(s) && s >= 0 && s < 12, where).toBe(true); }
    expect(x.ok, `${where}: the wheel must not start on the answer`).not.toContain(x.from); expect(x.from >= 0 && x.from < 12, where).toBe(true);
  } else if (x.t === 'teach') { expect(x.title.length, where).toBeGreaterThan(2); expect(x.text.length, where).toBeLessThan(330); if (x.art != null) expect(FIGS[x.art], where).toBeTruthy(); if (x.planet) expect(sigilPath(x.planet), where).toBeTruthy(); if (x.orb != null) expect(ORBS[x.orb], where).toBeTruthy(); for (const m of x.marks ?? []) expect(m.planet ? sigilPath(m.planet) : m.house != null ? HOUSES[m.house] : m.aspect != null ? ASPECTS[m.aspect] : m.phase != null ? PHASES[m.phase] : m.glyph != null ? SIGNS[m.glyph] : m.n ?? m.d, where).toBeTruthy(); }
  else if (x.t === 'build') { expect(x.planets, where).toHaveLength(3); expect(x.signs, where).toHaveLength(3); expect(new Set(x.planets).size, where).toBe(3); expect(new Set(x.signs).size, where).toBe(3); expect(x.planets, where).toContain(x.p); expect(x.signs, where).toContain(x.s); expect(x.say, where).toBe(x.three ? portrait(x.p, x.s, x.h!) : x.third ? wholeOf(x.p, x.s, x.h!) : x.houses ? inHouse(x.p, x.s) : sentence(x.p, x.s)); if (x.third) { expect(x.third, where).toHaveLength(3); expect(new Set(x.third).size, where).toBe(3); expect(x.third, where).toContain(x.h); } if (x.houses) for (const h of x.signs) expect(HOUSES[h], where).toBeTruthy(); expect(x.why.length, where).toBeGreaterThan(8); }
  else if (x.t === 'stars') expect(FIGS[x.sign], where).toBeTruthy();
  if (x.t === 'choice') { for (const o of x.opts) if (o.planet) expect(sigilPath(o.planet), where).toBeTruthy(); if (x.bigP) expect(sigilPath(x.bigP), where).toBeTruthy(); if (x.stars != null) expect(FIGS[x.stars], where).toBeTruthy(); if (x.quote) expect(x.quote.length, where).toBeLessThan(/^Which part gives|^Whose big three|^Which element leads/.test(x.ask) ? 100 : 70); if (x.tiles) { expect(PLANETS[x.tiles[0]], where).toBeTruthy(); expect(SIGNS[x.tiles[1]], where).toBeTruthy(); } if (x.bigPh != null) expect(x.bigPh >= 0 && x.bigPh < 8, where).toBe(true); for (const o of x.opts) if (o.phase != null) expect(PHASES[o.phase], where).toBeTruthy(); for (const o of x.opts) if (o.aspect != null) expect(ASPECTS[o.aspect], where).toBeTruthy(); if (x.bigA != null) expect(ASPECTS[x.bigA], where).toBeTruthy(); if (x.trio) { expect(PLANETS[x.trio[0]], where).toBeTruthy(); expect(ASPECTS[x.trio[1]], where).toBeTruthy(); expect(PLANETS[x.trio[2]], where).toBeTruthy(); expect(x.trio[0], where).not.toBe(x.trio[2]); } if (x.as != null) expect(ASPECTS[x.as], where).toBeTruthy(); if (x.hs != null) expect(HOUSES[x.hs], where).toBeTruthy(); if (x.whole) { expect(PLANETS[x.whole[0]], where).toBeTruthy(); expect(SIGNS[x.whole[1]], where).toBeTruthy(); expect(HOUSES[x.whole[2]], where).toBeTruthy(); } if (x.htiles) { expect(PLANETS[x.htiles[0]], where).toBeTruthy(); expect(HOUSES[x.htiles[1]], where).toBeTruthy(); } for (const k of [...(x.fig?.houses?.lit ?? []), ...(x.fig?.houses?.hot ?? [])]) expect(k >= 0 && k < 12, where).toBe(true); for (const l of x.fig?.lines ?? []) expect(ASPECTS[l.kind], where).toBeTruthy(); }
}

describe('the Wheel: the course', () => {
  it('has ten units, all of them written, and 47 things to master', () => {
    expect(UNITS).toHaveLength(10); expect(UNITS[0].lessons).toHaveLength(7); expect(UNITS[1].lessons).toHaveLength(8); expect(UNITS[2].lessons).toHaveLength(8); expect(UNITS[3].lessons).toHaveLength(8); expect(UNITS[4].lessons).toHaveLength(7); expect(UNITS[5].lessons).toHaveLength(7); expect(UNITS[6].lessons).toHaveLength(7); expect(UNITS[7].lessons).toHaveLength(6); expect(UNITS[8].lessons).toHaveLength(6); expect(UNITS[9].lessons).toHaveLength(6); expect(ENDS).toHaveLength(10); expect(ENDS).toEqual(['a1-7', 'a2-8', 'a3-8', 'a4-8', 'a5-7', 'a6-7', 'a7-7', 'a8-6', 'a9-6', 'a10-6']);
    expect(new Set(LESSONS.map((l) => l.id)).size).toBe(LESSONS.length); expect(KINDS.reduce((n, k) => n + k.n, 0)).toBe(47);
    expect(new Set(UNITS[0].lessons.map((l) => l.lights)).size).toBe(7);
    // every lesson but the speed round lights its own part of the wheel
    expect(LIGHTS).toHaveLength(63); expect(new Set(LIGHTS.map((l) => l.lights)).size).toBe(63); expect(LESSONS.filter((l) => !l.lights).map((l) => l.id)).toEqual(['a2-7', 'a3-7', 'a4-7', 'a5-6', 'a6-6', 'a7-6', 'a8-5']);
    expect(new Set(LESSONS.map((l) => l.title)).size).toBe(LESSONS.length);
  });
  it('gives each of the twelve signs a lesson of its own, in the order of the wheel', () => {
    expect([...UNITS[1].lessons.slice(0, 6), ...UNITS[2].lessons.slice(0, 6)].map((l) => l.sign)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
    for (const u of [UNITS[1], UNITS[2]]) expect(u.lessons.map((l) => l.kind)).toEqual(['lesson', 'lesson', 'lesson', 'lesson', 'lesson', 'lesson', 'speed', 'boss']);
    for (const l of [...UNITS[1].lessons.slice(0, 6), ...UNITS[2].lessons.slice(0, 6)]) {
      const steps = l.build(seeded(5), ME[1]).map((s) => (typeof s === 'function' ? s(ME[1]) : s));
      expect(steps[0]).toEqual({ t: 'stars', sign: l.sign });   // it opens by joining the stars
      const text = JSON.stringify(steps), L = LORE[l.sign!]!;
      for (const part of [L.line, L.rules, L.myth[1], 'At its best', 'Who would say this?']) expect(text, `${l.id}: ${part}`).toContain(part);
      // nothing asks about a sign that has not been met yet, other than as a wrong answer
      for (const x of steps) if ('sg' in x && x.sg != null) expect(x.sg, l.id).toBeLessThanOrEqual(l.sign!);
    }
    expect(metSigns({ 'a2-1': 1, 'a2-3': 1, 'a3-2': 1 })).toEqual([0, 2, 7]); expect(metSigns({ 'a1-7': 1 })).toEqual([]);
    // the later six are each set against the sign that faces them, and the three with two rulers ask for both
    for (const l of UNITS[2].lessons.slice(0, 6)) {
      const steps = l.build(seeded(9), ME[0]).map((s) => (typeof s === 'function' ? s(ME[0]) : s)), text = JSON.stringify(steps), i = l.sign!;
      expect(text).toContain(`${names[i]} faces ${names[i - 6]}`); expect(text).toContain(FACE[i - 6]); expect(text).toContain('pull between?');
      expect(text.includes('has two rulers')).toBe([7, 10, 11].includes(i));
    }
  });
  it('asks quick questions only about the signs it is given, never the same sign twice running', () => {
    const [speed, speed3, speed4] = LESSONS.filter((l) => l.kind === 'speed'); expect(speed4.speed!.orbs).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
    for (let seed = 1; seed <= 40; seed++) { const r = seeded(seed); let prev: number | undefined; for (let n = 0; n < 30; n++) { const x = quickOrb(r, speed4.speed!.orbs!, prev); sound(x, `quick planets ${seed}/${n}`); if (x.t !== 'choice') throw new Error('not a choice'); expect(x.pl).not.toBe(prev); prev = x.pl; } } expect(speed.speed).toEqual({ secs: 60, signs: [0, 1, 2, 3, 4, 5] }); expect(speed.build(seeded(1), ME[0])).toEqual([]); expect(speed3.speed!.signs).toHaveLength(12);
    for (let seed = 1; seed <= 40; seed++) { const r = seeded(seed); for (let n = 0; n < 20; n++) sound(quick(r, speed3.speed!.signs), `quick twelve ${seed}/${n}`); }
    for (let seed = 1; seed <= 40; seed++) { const r = seeded(seed); let prev: number | undefined;
      for (let n = 0; n < 30; n++) { const x = quick(r, [0, 1, 2, 3, 4, 5], prev); sound(x, `quick ${seed}/${n}`); if (x.t !== 'choice') throw new Error('not a choice'); expect(x.sg).not.toBe(prev); expect(x.sg).toBeLessThan(6); prev = x.sg; } }
  });
  for (const l of LESSONS.filter((x) => x.kind !== 'speed')) it(`${l.id}: every round it can make is sound, whoever plays it`, () => {
    for (let seed = 1; seed <= 60; seed++) for (const me of ME) {
      const steps = l.build(seeded(seed), { ...me }), played = steps.map((s) => (typeof s === 'function' ? s({ ...me }) : s));
      played.forEach((x, i) => sound(x, `${l.id} seed ${seed} step ${i}`));
      const scored = played.filter(SCORED).length;
      if (l.kind === 'boss') { expect(scored).toBe(12); expect(played.every((x) => x.t !== 'teach')).toBe(true); } else { expect(scored).toBeGreaterThanOrEqual(5); expect(scored).toBeLessThanOrEqual(8); expect(played[0].t).toBe(l.sign != null ? 'stars' : 'teach'); }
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

describe('the Wheel: the ten planets', () => {
  const low = (t: string) => t.toLowerCase(), opts = (x: Ex) => (x.t === 'choice' ? x.opts.map((o) => o.label) : []), right = (x: Ex) => (x.t === 'choice' ? x.opts[x.a].label : '');
  it('has ten planets, each with a glyph, a drawing and a tint', () => {
    expect(PLANETS).toEqual(['Sun', 'Moon', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune', 'Pluto']); expect(ORBS).toHaveLength(10); expect(ORB_RGB).toHaveLength(10); expect(new Set(ORB_RGB).size).toBe(10);
    for (let i = 0; i < 10; i++) {
      expect(sigilPath(low(PLANETS[i])), PLANETS[i]).toBeTruthy();
      const svg = orbSvg(i, { field: true, label: 'x' }); expect(svg).toContain('viewBox="0 0 100 100"'); expect(svg).toContain(ORB_RGB[i]); expect(svg).not.toMatch(/NaN|undefined/); expect(svg.split('<svg').length).toBe(2);
      // every point of a drawing lies inside its field
      // (craters, and the face of the Moon, are drawn about their own middles, so there it is the middle that is looked at)
      const own = /<g transform="translate\((-?[\d.]+) (-?[\d.]+)\)[^"]*">.*?<\/g>/gs, inside = (t: string) => { expect(Number(t)).toBeGreaterThanOrEqual(0); expect(Number(t)).toBeLessThanOrEqual(100); };
      if (i !== 1) { for (const m of svg.matchAll(own)) { inside(m[1]); inside(m[2]); } for (const m of svg.replace(own, '').matchAll(/c[xy]="(-?[\d.]+)"/g)) inside(m[1]); }
      // every gradient and clip that is asked for is there, and no name is used twice, even for the same drawing made again
      const ids = [...(svg + orbSvg(i)).matchAll(/ id="([^"]+)"/g)].map((m) => m[1]); expect(new Set(ids).size).toBe(ids.length); for (const m of svg.matchAll(/url\(#([^)]+)\)/g)) expect(ids, m[1]).toContain(m[1]);
    }
    const duo = orbSvg([2, 3]); expect(duo).toContain(ORB_RGB[2]); expect(duo).toContain(ORB_RGB[3]); expect(duo).toContain('class="ob duo"');
  });
  it('never lets two planets share a key word, a line or a reading', () => {
    for (const f of ['title', 'line', 'shows', 'parts', 'reads'] as const) expect(new Set(ORBS.map((o) => o[f])).size, f).toBe(10);
    const words = ORBS.flatMap((o) => o.keys); expect(words).toHaveLength(30); expect(new Set(words).size).toBe(30);
    for (const o of ORBS) { expect(o.line.length).toBeLessThan(140); expect(JSON.stringify(o)).not.toMatch(/—/); }
    expect(SHAPES.map((m) => m.s)).toEqual(['Spirit', 'Soul', 'Matter']);
  });
  it('agrees with the signs about who rules what, today and of old', () => {
    for (let s = 0; s < 12; s++) {
      const L = LORE[s]!, now = PLANETS.indexOf(L.ruler); expect(ORBS[now].homes, names[s]).toContain(s);
      if (L.classic) expect(ORBS[PLANETS.indexOf(L.classic)].old, names[s]).toEqual([s]);
    }
    expect(ORBS.flatMap((o) => o.homes).sort((a, b) => a - b)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);   // every sign has one modern ruler
    expect(ORBS.map((o, i) => (o.found ? [PLANETS[i], o.found] : null)).filter(Boolean)).toEqual([['Uranus', 1781], ['Neptune', 1846], ['Pluto', 1930]]);
  });
  it('puts the planets in their true order of speed', () => {
    // how long each takes to go round the wheel, in years: the Sun, Mercury and Venus keep together as seen from Earth
    expect(ORBS.map((o) => o.years)).toEqual([1, 0.075, 1, 1, 1.88, 11.86, 29.5, 84, 165, 248]);
    for (let seed = 1; seed <= 60; seed++) for (const met of [[0, 1, 2, 3, 4, 5], [0, 1, 2, 3, 4, 5, 6, 7], undefined]) {
      const x = orb.order(seeded(seed), met); sound(x, `order ${seed}`); if (x.t !== 'order') throw new Error('not an order');
      if (met) for (const k of x.items) expect(met).toContain(k);
      expect(x.items.filter((k) => [0, 2, 3].includes(k)).length).toBeLessThanOrEqual(1);
      const pace = orb.pace(seeded(seed), met); sound(pace, `pace ${seed}`); if (pace.t !== 'sort') throw new Error('not a sort');
      for (const it of pace.items) expect(it.bin).toBe(PLANETS.indexOf(it.label) < 5 ? 0 : 1);
    }
    for (let i = 0; i < 10; i++) for (let seed = 1; seed <= 30; seed++) {
      const x = orb.round(seeded(seed), i); sound(x, `round ${i}`); expect(low(right(x))).toBe(ORBS[i].round);
      // no wrong answer is the same length of time in other words
      for (const o of opts(x)) if (o !== right(x)) expect(ORBS.find((q) => low(o) === q.round)!.years).not.toBe(ORBS[i].years);
    }
  });
  it('asks each question about the right planet, with the right answer', () => {
    for (let i = 0; i < 10; i++) for (let seed = 1; seed <= 30; seed++) {
      const r = seeded(seed), O = ORBS[i];
      const made: [string, Ex, string][] = [['keys', orb.keys(r, i), O.keys.join(', ')], ['shows', orb.shows(r, i), O.shows], ['which', orb.which(r, i), PLANETS[i]], ['reads', orb.reads(r, i), PLANETS[i]], ['find', orb.find(r, i), PLANETS[i]], ['built', orb.built(r, i), PLANETS[i]]];
      for (const [what, x, want] of made) { sound(x, `${what} ${i}`); expect(right(x), what).toBe(want); if (x.t === 'choice') expect(x.pl).toBe(i); }
      const home = orb.home(r, i); sound(home, `home ${i}`); expect(O.homes.map((s) => names[s])).toContain(right(home));
      // a sign it once ruled is never offered as a wrong answer
      for (const o of opts(home)) if (o !== right(home)) expect([...O.homes, ...(O.old ?? [])].map((s) => names[s])).not.toContain(o);
      const read = orb.reads(r, i); if (read.t !== 'choice') throw new Error('not a choice'); expect(read.bigP).toBe(low(PLANETS[i]));
    }
    for (let seed = 1; seed <= 30; seed++) {
      const r = seeded(seed);
      for (const i of [2, 3]) { const x = orb.two(r, i); sound(x, 'two'); expect(right(x)).toBe(ORBS[i].homes.map((s) => names[s]).join(' and ')); }
      for (const i of [4, 5, 6]) { const x = orb.old(r, i); sound(x, 'old'); expect(right(x)).toBe(PLANETS[i]); if (x.t === 'choice') { expect(x.ask).toContain(names[ORBS[i].old![0]]); expect(x.ask).toContain(LORE[ORBS[i].old![0]]!.ruler); } }
      for (let k = 0; k < 3; k++) { const x = orb.shape(r, k); sound(x, 'shape'); expect(right(x)).toBe(SHAPES[k].s); }
      const seen = orb.seen(r); sound(seen, 'seen'); if (seen.t !== 'sort') throw new Error('not a sort'); for (const it of seen.items) expect(it.bin).toBe(ORBS[PLANETS.indexOf(it.label)].found ? 1 : 0);
      const pairs = orb.pairsHome(r); sound(pairs, 'pairs'); if (pairs.t !== 'pairs') throw new Error('not pairs'); for (const q of pairs.pairs) expect(ORBS[PLANETS.indexOf(q.l.label)].homes.map((s) => names[s])).toContain(q.r);
    }
  });
  it('meets two planets a lesson, and asks only about planets already met', () => {
    const pairs = UNITS[3].lessons.slice(0, 5); expect(pairs.map((l) => l.orbs)).toEqual([[0, 1], [2, 3], [4, 5], [6, 7], [8, 9]]); expect(UNITS[3].lessons.map((l) => l.kind)).toEqual(['lesson', 'lesson', 'lesson', 'lesson', 'lesson', 'lesson', 'speed', 'boss']);
    for (const l of pairs) for (let seed = 1; seed <= 40; seed++) {
      const steps = l.build(seeded(seed), ME[1]).map((s) => (typeof s === 'function' ? s(ME[1]) : s)), text = JSON.stringify(steps), [a, b] = l.orbs!, met = PLANETS.slice(0, b + 1);
      for (const part of [ORBS[a].line, ORBS[b].line, 'Fast and slow', l.id === 'a4-1' ? 'Three shapes' : 'Read the glyphs']) expect(text, `${l.id}: ${part}`).toContain(part);
      expect(steps.filter((x) => x.t === 'teach' && x.orb != null).map((x) => (x.t === 'teach' ? x.orb : -1))).toEqual([a, b]);
      for (const x of steps) {
        if (x.t === 'choice' && x.pl != null) expect(x.pl, `${l.id}: ${x.ask}`).toBeLessThanOrEqual(b);
        if (x.t === 'order') for (const k of x.items) expect(k, l.id).toBeLessThanOrEqual(b);
        // from the second lesson on there are planets enough, and no wrong answer names one not yet met
        if (x.t === 'choice' && b >= 3) for (const o of x.opts) if (PLANETS.includes(o.label)) expect(met, `${l.id}: ${x.ask}`).toContain(o.label);
      }
    }
    expect(metOrbs({ 'a4-1': 1, 'a4-3': 1 })).toEqual([0, 1, 4, 5]); expect(metOrbs({ 'a3-8': 1 })).toEqual([]);
    // the lesson on rulers asks after the learner's own Sun sign when it is known
    const own = UNITS[3].lessons[5].build(seeded(4), ME[2]).map((s) => (typeof s === 'function' ? s(ME[2]) : s)).map((x) => (x.t === 'choice' ? x.ask : '')).filter((t) => t.startsWith('Your Sun sign'));
    expect(own).toEqual(['Your Sun sign is Pisces. Which planet is its modern ruler?']);
  });
  it('sets each planet in the ring inside the signs, in a sign it rules', () => {
    const svg = ringSvg({ glyphs: true, orbs: [0, 9], pring: true, pgold: true, freshOrbs: [9] });
    expect(svg.match(/class="rg-orb[ "]/g)).toHaveLength(2); expect(svg).toContain('class="rg-orb fresh"'); expect(svg).toContain('class="rg-pr gold"'); expect(svg).not.toMatch(/NaN|undefined/);
    for (const k of [0, 9]) { const [x, y] = at(ORBS[k].homes[0] * 30 + 15, 150); expect(svg).toContain(`translate(${x.toFixed(1)} ${y.toFixed(1)})`); }
    expect(ringSvg({ glyphs: true })).not.toContain('rg-orb');
  });
});

describe('the Wheel: today’s sky', () => {
  const U5 = UNITS[4].lessons, steps = (id: string, seed: number, sky: Sky) => { const me: Me = { sun: 4, todayLon: sky.lon[0], sky }; return U5.find((l) => l.id === id)!.build(seeded(seed), me).map((s) => (typeof s === 'function' ? s(me) : s)); };
  const label = (x: Ex) => (x.t === 'choice' ? x.opts[x.a].label : ''), wrong = (x: Ex) => (x.t === 'choice' ? x.opts.filter((_, i) => i !== x.a).map((o) => o.label) : []);
  it('has seven lessons: five to learn from, a round against the clock and a reading of today', () => {
    expect(U5.map((l) => l.kind)).toEqual(['lesson', 'lesson', 'lesson', 'lesson', 'lesson', 'speed', 'boss']);
    expect(U5[5].speed).toEqual({ secs: 60, signs: [], sky: true });
    for (const l of U5) expect(l.about.length, l.id).toBeGreaterThan(30);
  });
  it('names eight phases, each with its own look, word and use', () => {
    expect(PHASES).toHaveLength(8);
    for (const k of ['name', 'look', 'word', 'does'] as const) expect(new Set(PHASES.map((p) => p[k])).size, k).toBe(8);
    expect(PHASES.map((p) => p.name)).toEqual(['New Moon', 'Waxing Crescent', 'First Quarter', 'Waxing Gibbous', 'Full Moon', 'Waning Gibbous', 'Last Quarter', 'Waning Crescent']);
  });
  it('names today’s phase as the rest of Lumerian does, on every day of two months', () => {
    const seen = new Set<number>();
    for (let d = 0; d < 60; d++) for (const h of [0, 9, 17]) {
      const when = new Date(Date.UTC(2026, 10, 1 + d, h)), sky: Sky = { lon: PLANETS.map((_, i) => (i === 0 ? geo('sun', when).lonTrop : i === 1 ? geo('moon', when).lonTrop : 0)), retro: retro() }, k = phaseOf(sky);
      expect(PHASES[k].name, when.toISOString()).toBe(moonInfo(when).name); seen.add(k);
      expect(Math.abs(((elongation(sky) - moonInfo(when).angle + 540) % 360) - 180), when.toISOString()).toBeLessThan(0.5);
    }
    expect(seen.size).toBe(8);
  });
  it('draws the Moon lit on the right while it grows and on the left while it shrinks', () => {
    // the bright limb is the first arc: sweeping clockwise down the right-hand side, or the other way down the left
    for (const e of [20, 45, 90, 135, 170]) expect(litPath(50, 50, 20, e), String(e)).toMatch(/^M50 30A20 20 0 0 1 50 70A/);
    for (const e of [190, 225, 270, 315, 340]) expect(litPath(50, 50, 20, e), String(e)).toMatch(/^M50 30A20 20 0 0 0 50 70A/);
    expect(litPath(50, 50, 20, 90)).toContain('A0 20');   // a straight edge at the quarter
    expect(litPath(50, 50, 20, 180)).toContain('A20 20 0 0 0 50 30');   // the whole face at the full
    expect(phaseSvg(0)).not.toContain('ob-b lit'); for (let k = 1; k < 8; k++) expect(phaseSvg(k), String(k)).toContain('ob-b lit');
    expect(new Set(Array.from({ length: 8 }, (_, k) => phaseSvg(k))).size).toBe(8);
    expect(moonSvg(201, { label: 'x' })).toContain('role="img"');
    const ring = moonRingSvg([0, 1, 2, 3]); expect(ring.match(/class="ob-k"/g)!.length).toBe(9); expect(ring.match(/class="dim"/g)!.length).toBe(4); expect(ring).toContain('>Sun<'); expect(ring).toContain('>Earth<');
  });
  it('makes a different sentence of every planet in every sign', () => {
    const all = PLANETS.flatMap((_, p) => SIGNS.map((_, s) => sentence(p, s))), days = PLANETS.flatMap((_, p) => SIGNS.map((_, s) => daySentence(p, s)));
    expect(new Set(all).size).toBe(120); expect(new Set(days).size).toBe(120); expect(VERB).toHaveLength(10); expect(HOW3).toHaveLength(12);
    for (const t of [...all, ...days]) { expect(t).not.toMatch(/undefined|—|  /); expect(t.length).toBeLessThan(64); expect(t.endsWith('.')).toBe(true); }
    expect(sentence(3, 3)).toBe('You show love by looking after people.'); expect(sentence(1, 1)).toBe('You feel at home taking your time.'); expect(sentence(8, 14)).toBe(sentence(8, 2));
  });
  it('builds each lesson soundly under every sky, and to the same length each time', () => {
    for (const l of U5) if (l.kind !== 'speed') {
      const lengths = new Set<number>();
      for (const [k, sky] of SKIES.entries()) for (let seed = 1; seed <= 25; seed++) {
        const st = steps(l.id, seed, sky); st.forEach((x, n) => sound(x, `${l.id} sky ${k} seed ${seed} step ${n}`)); lengths.add(st.filter(SCORED).length);
        if (l.kind === 'boss') expect(st.filter(SCORED), l.id).toHaveLength(12);
        expect(st.filter((x) => x.t === 'teach').length, l.id).toBe(l.kind === 'boss' ? 0 : l.id === 'a5-4' ? 2 : l.id === 'a5-3' ? 3 : l.id === 'a5-1' ? 5 : 4);
      }
      expect(lengths.size, `${l.id}: ${[...lengths]}`).toBe(1); expect([...lengths][0], l.id).toBeGreaterThanOrEqual(8);
    }
  });
  it('asks about today only what the sky of the day bears out', () => {
    for (const [k, sky] of SKIES.entries()) for (let seed = 1; seed <= 25; seed++) for (const l of U5) if (l.kind !== 'speed') for (const x of steps(l.id, seed, sky)) {
      const where = `${l.id} sky ${k} seed ${seed}`; if (x.t === 'build') { continue; } if (x.t !== 'choice') continue;
      const which = /^Which sign is (?:the )?(\w+) in today\?$/.exec(x.ask);
      if (which) {
        const p = PLANETS.indexOf(which[1]), s = signAtLon(sky.lon[p]), deg = sky.lon[p] % 30;
        expect(label(x), where).toBe(names[s]); expect(x.fig?.sky?.show, where).toContain(p); expect(x.fig?.sky?.mark, where).toBe(p);
        if (deg < 5) expect(wrong(x), `${where}: not the sign just behind`).not.toContain(names[(s + 11) % 12]); if (deg > 25) expect(wrong(x), `${where}: not the sign just ahead`).not.toContain(names[(s + 1) % 12]);
      }
      const who = /^Which of these is in (\w+) today\?$/.exec(x.ask);
      if (who) { const s = idx(who[1]); expect(signAtLon(sky.lon[PLANETS.indexOf(label(x))]), where).toBe(s); for (const w of wrong(x)) expect(signAtLon(sky.lon[PLANETS.indexOf(w)]), `${where}: ${w}`).not.toBe(s); expect(x.fig?.sky?.show, where).toContain(PLANETS.indexOf(label(x))); }
      if (x.ask === 'Which of these is moving backwards today?') { expect(sky.retro[PLANETS.indexOf(label(x))], where).toBe(true); for (const w of wrong(x)) expect(sky.retro[PLANETS.indexOf(w)], `${where}: ${w}`).toBe(false); expect(x.fig?.sky?.retro, where).toEqual(sky.retro); }
      if (x.ask === 'How many planets are moving backwards today?') { const n = sky.retro.filter(Boolean).length; expect(label(x).toLowerCase(), where).toBe(['none', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight'][n]); }
      if (x.ask === 'This is the Moon today. Which phase is it?') { const p = phaseOf(sky); expect(label(x), where).toBe(PHASES[p].name); expect(x.bigPh, where).toBeCloseTo(elongation(sky) / 45); for (const w of wrong(x)) { expect(w, where).not.toBe(PHASES[(p + 1) % 8].name); expect(w, where).not.toBe(PHASES[(p + 7) % 8].name); } }
      if (/Where will the Full Moon be\?$/.test(x.ask)) expect(label(x), where).toBe(names[(signAtLon(sky.lon[0]) + 6) % 12]);
      const next = /^The Moon is in (\w+) today\. Which sign does it enter next\?$/.exec(x.ask);
      if (next) { expect(idx(next[1]), where).toBe(signAtLon(sky.lon[1])); expect(label(x), where).toBe(names[(idx(next[1]) + 1) % 12]); }
      const fits = /^(?:The )?(\w+) is in (\w+) today\. Which fits\?$/.exec(x.ask);
      if (fits) { const p = PLANETS.indexOf(fits[1]); expect(idx(fits[2]), where).toBe(signAtLon(sky.lon[p])); expect(label(x), where).toBe(daySentence(p, idx(fits[2]))); expect(x.tiles, where).toEqual([p, idx(fits[2])]); }
      const mood = /^The Moon is in (\w+) today, an? (\w+) sign/.exec(x.ask);
      if (mood) { expect(idx(mood[1]), where).toBe(signAtLon(sky.lon[1])); expect(mood[2], where).toBe(elOf(idx(mood[1])).toLowerCase()); }
      if (x.ask === 'What does this say?') { expect(label(x), where).toBe(sentence(x.tiles![0], x.tiles![1])); for (const w of wrong(x)) expect(w, where).not.toBe(label(x)); }
    }
  });
  it('says in the teaching what the sky of the day is doing', () => {
    for (const [k, sky] of SKIES.entries()) {
      const text = (id: string) => JSON.stringify(steps(id, 3, sky).filter((x) => x.t === 'teach')), back = PLANETS.filter((_, i) => sky.retro[i]);
      expect(text('a5-2'), `sky ${k}`).toContain(`Today the Moon is in ${names[signAtLon(sky.lon[1])]}`);
      for (const p of [0, 2, 3, 4]) expect(text('a5-3'), `sky ${k}`).toContain(`${PLANETS[p]} in ${names[signAtLon(sky.lon[p])]}`);
      for (const p of [5, 6, 7, 8, 9]) expect(text('a5-4'), `sky ${k}`).toContain(`${PLANETS[p]} ${p === 5 ? 'is ' : ''}in ${names[signAtLon(sky.lon[p])]}`);
      if (back.length) for (const b of back) expect(text('a5-5'), `sky ${k}`).toContain(b); else expect(text('a5-5'), `sky ${k}`).toContain('no planet is moving backwards');
      expect(text('a5-5'), `sky ${k}`).toMatch(back.length === 1 ? / is moving backwards/ : back.length ? / are moving backwards/ : /all ten are going forwards/);
    }
  });
  it('keeps the questions on what the sky is said to do true to the sky', () => {
    const r = seeded(11);
    for (let n = 0; n < 60; n++) {
      const never = sky5.never(r), can = sky5.can(r), stay = sky5.stay(r);
      expect(['Sun', 'Moon']).toContain(label(never)); for (const w of wrong(never)) expect(['Sun', 'Moon']).not.toContain(w);
      if (can.t !== 'sort') throw new Error('not a sort'); for (const it of can.items) expect(it.bin, it.label).toBe(it.label === 'Sun' || it.label === 'Moon' ? 0 : 1); sound(can, 'can');
      sound(stay, 'stay'); sound(sky5.review(r), 'review'); sound(sky5.real(r), 'real'); sound(sky5.often(r), 'often'); sound(sky5.slow(r), 'slow'); sound(sky5.means(r), 'means');
      const k = n % 8, nx = ph.next(r, k); expect(label(nx)).toBe(PHASES[(k + 1) % 8].name); sound(nx, 'next');
      const nm = ph.name(r, k); expect(label(nm)).toBe(PHASES[k].name); if (k % 4) expect(wrong(nm)).toContain(PHASES[8 - k].name); sound(nm, 'name');   // its mirror is always beside it
      const fd = ph.find(r, k); if (fd.t !== 'choice') throw new Error('not a choice'); expect(fd.opts[fd.a].phase).toBe(k); expect(fd.opts.every((o) => o.bare && o.phase != null)).toBe(true); sound(fd, 'find');
      const od = ph.order(r); if (od.t !== 'order') throw new Error('not an order'); expect(od.phases).toBe(true); expect(od.items[3]).toBeLessThan(8); sound(od, 'order');
      const pr = ph.pairs(r); if (pr.t !== 'pairs') throw new Error('not pairs'); for (const q of pr.pairs) expect(q.r).toBe(PHASES[q.l.phase!].word); sound(pr, 'pairs');
      const fl = ph.full(r, SKIES[n % SKIES.length]), nw = ph.newm(r, SKIES[n % SKIES.length]); sound(fl, 'full'); sound(nw, 'new'); expect(label(nw)).toBe(names[signAtLon(SKIES[n % SKIES.length].lon[0])]);
    }
  });
  it('asks quick questions on phases and sentences, never twice running on the same phase', () => {
    for (let seed = 1; seed <= 30; seed++) { const r = seeded(seed); let prev: number | undefined; for (let n = 0; n < 30; n++) { const x = quickSky(r, prev); sound(x, `quick sky ${seed}/${n}`); if (x.t !== 'choice') throw new Error('not a choice'); expect(x.ph).not.toBe(prev); expect(x.opts.length).toBeLessThanOrEqual(4); prev = x.ph; } }
  });
  it('sets the planets on the wheel where the sky has them, and none on top of another', () => {
    for (const [k, sky] of SKIES.entries()) {
      const svg = ringSvg({ glyphs: true, sky: { lon: sky.lon, retro: sky.retro, show: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9], phase: true } });
      const spots = [...svg.matchAll(/class="rg-orb now[^"]*" data-p="(\d)"[^>]*transform="translate\((-?[\d.]+) (-?[\d.]+)\)"/g)].map((m) => ({ p: +m[1], x: +m[2], y: +m[3] }));
      expect(spots, `sky ${k}`).toHaveLength(10); expect(svg.match(/class="rg-back"/g)?.length ?? 0, `sky ${k}`).toBe(sky.retro.filter(Boolean).length); expect(svg, `sky ${k}`).toContain('rg-ph'); expect(svg.match(/class="rg-at"/g)!.length).toBe(10);
      const ticks = [...svg.matchAll(/class="rg-at"[^>]*d="M(-?[\d.]+) (-?[\d.]+)L/g)].map((m) => (Math.atan2(+m[2], -m[1]) * 180) / Math.PI);
      for (const p of [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]) expect(ticks.some((t) => Math.abs(((t - sky.lon[p] + 540) % 360) - 180) < 0.2), `sky ${k}: a mark on the rim at the degree of ${PLANETS[p]}`).toBe(true);
      // however crowded the sky, no planet is carried more than a sign away from its place
      for (const s of spots) expect(Math.abs((((Math.atan2(s.y, -s.x) * 180) / Math.PI - sky.lon[s.p] + 540) % 360) - 180), `sky ${k}: ${PLANETS[s.p]}`).toBeLessThan(k === 4 ? 40 : 16);
      for (const a of spots) for (const b of spots) if (a.p < b.p) expect(Math.hypot(a.x - b.x, a.y - b.y), `sky ${k}: ${PLANETS[a.p]} and ${PLANETS[b.p]}`).toBeGreaterThan(46);
    }
    const one = ringSvg({ glyphs: true, sky: { lon: SKIES[0].lon, show: [0, 2, 3, 4], mark: 3 } });
    expect(one.match(/class="rg-orb now/g)!.length).toBe(4); expect(one.match(/class="rg-orb now mark"/g)!.length).toBe(1); expect(one.match(/class="rg-orb now dim"/g)!.length).toBe(3); expect(one).not.toContain('rg-back');
    // the planet asked about is never moved aside
    for (const [k, sky] of SKIES.entries()) for (const mark of [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]) { const m = /class="rg-orb now mark"[^>]*transform="translate\((-?[\d.]+) (-?[\d.]+)\)"/.exec(ringSvg({ sky: { lon: sky.lon, show: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9], mark } }))!; expect(Math.abs((((Math.atan2(+m[2], -m[1]) * 180) / Math.PI - sky.lon[mark] + 540) % 360) - 180), `sky ${k}: ${PLANETS[mark]}`).toBeLessThan(0.3); }
  });
  it('moves the planets on the map from home to where they are, lesson by lesson', () => {
    const sky = SKIES[0], map = (moved: number[], more = {}) => ringSvg({ map: true, glyphs: true, orbs: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9], now: { sky, moved, moon: true, ...more } });
    const none = map([]); expect(none).not.toContain('rg-orb now'); expect(none).toContain('rg-moon'); expect(none.match(/class="rg-orb"/g)!.length).toBe(10);
    const moon = map([1]); expect(moon.match(/class="rg-orb now"/g)!.length).toBe(1); expect(moon.match(/class="rg-orb"/g)!.length).toBe(9);
    const all = map([0, 1, 2, 3, 4, 5, 6, 7, 8, 9], { back: true, gold: true }); expect(all.match(/class="rg-orb now"/g)!.length).toBe(10); expect(all.match(/class="rg-back"/g)!.length).toBe(2); expect(all).toContain('rg-moon gold'); expect(all).toContain('rg-orbs gold');
    expect(map([0, 1, 2, 3, 4, 5, 6, 7, 8, 9])).not.toContain('rg-back');   // the marks wait for their lesson
    expect(ringSvg({ map: true, orbs: [0, 1] })).not.toContain('rg-moon');
  });
  it('keeps what is learned of a phase, and practises the unit once it is finished', () => {
    const p = fresh(); finishSky(p, round('a1-1', { cards: { 'phase-3': false, 'phase-5': true } }), new Date('2026-12-25T12:00:00'));
    expect(Object.keys(skyOf(learnOf(p)).known).sort()).toEqual(['phase-3', 'phase-5']);
    const done = Object.fromEntries(LESSONS.map((l) => [l.id, { n: 1, best: 1 }])), kinds = new Set<string>(), asks = new Set<string>();
    for (let seed = 1; seed <= 240; seed++) for (const x of buildPractice(done, seeded(seed))) { sound(x, `practice ${seed}`); kinds.add(x.t); if (x.t === 'choice') asks.add(x.ask); }
    expect(kinds.has('build')).toBe(true); expect([...asks].some((a) => a === 'Which phase is this?')).toBe(true); expect([...asks].some((a) => /today/.test(a)), 'practice does not depend on the day').toBe(false);
  });
});

describe('the Wheel: how planets talk', () => {
  const skyAt = (d: Date): Sky => ({ lon: BODIES.map((id) => geo(id, d).lonTrop), retro: BODIES.map(() => false) });
  const BODIES = ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto'] as const;
  const apart = (a: number, b: number) => Math.abs(((a - b + 540) % 360) - 180), nameIdx = (n: string) => SIGNS.findIndex((s) => s.name === n);
  it('is five lessons, a speed round and a challenge', () => {
    expect(UNITS[5].lessons.map((l) => l.kind)).toEqual(['lesson', 'lesson', 'lesson', 'lesson', 'lesson', 'speed', 'boss']); expect(UNITS[5].lessons[5].speed).toEqual({ secs: 60, signs: [], asp: true });
    for (const l of UNITS[5].lessons) expect(l.asp != null || l.kind === 'speed', l.id).toBe(true);
  });
  it('knows the five aspects as the rest of the app does', () => {
    const major = ASPECT_TYPES.filter((a) => !a.minor); expect(ASPECTS.map((a) => a.name)).toEqual(major.map((a) => a.name)); expect(ASPECTS.map((a) => a.angle)).toEqual(major.map((a) => a.angle)); expect(ASPECTS.map((a) => a.room)).toEqual(major.map((a) => a.orb));
    for (const a of ASPECTS) { expect(a.signs * 30).toBe(a.angle); expect(APART[a.signs]).toBeTruthy(); } expect(SHORT).toHaveLength(5); expect(WHAT).toHaveLength(10); expect(new Set(WHAT).size).toBe(10);
    expect(ASPECTS.map((a) => a.flows)).toEqual([null, true, false, true, false]); expect(ASP_D).toHaveLength(5); expect(ASP_RGB[1]).toBe(ASP_RGB[3]); expect(ASP_RGB[2]).toBe(ASP_RGB[4]); expect(new Set(ASP_RGB).size).toBe(3);
    for (let k = 0; k < 5; k++) { expect(aspSvg(k, { field: true })).not.toMatch(/undefined|NaN/); expect(aspGl(k)).toContain('<path'); }
    for (const key of ['word', 'does', 'says', 'share', 'glyph'] as const) expect(new Set(ASPECTS.map((a) => a[key])).size, key).toBe(5);
  });
  it('finds the same aspects in the sky as the Astrology page', () => {
    for (let day = 0; day < 60; day += 3) {
      const d = new Date(Date.UTC(2026, 11, 25 + day, 12)), mine = aspectsOf(skyAt(d)).map((x) => `${BODIES[x.p]}-${BODIES[x.q]}-${ASPECTS[x.kind].name}`).sort();
      const theirs = aspects(d).filter((x) => (BODIES as readonly string[]).includes(x.a) && (BODIES as readonly string[]).includes(x.b)).map((x) => `${x.a}-${x.b}-${x.type.name}`).sort();
      expect(mine, d.toISOString()).toEqual(theirs);
    }
    for (const sky of SKIES) { const all = aspectsOf(sky); for (let i = 1; i < all.length; i++) expect(all[i].off).toBeGreaterThanOrEqual(all[i - 1].off); for (const x of all) { expect(x.p).toBeLessThan(x.q); expect(Math.abs(apart(sky.lon[x.p], sky.lon[x.q]) - ASPECTS[x.kind].angle)).toBeLessThanOrEqual(ASPECTS[x.kind].room + 1e-9); } }
    const lines = linesOf(SKIES[0], [2, 3], 4); expect(lines.length).toBeLessThanOrEqual(4); for (const l of lines) { expect([2, 3]).toContain(l.kind); expect(SKIES[0].lon).toContain(l.a); expect(SKIES[0].lon).toContain(l.b); }
  });
  it('counts signs apart rightly', () => {
    for (let i = 0; i < 12; i++) for (let j = 0; j < 12; j++) { const d = Math.min((i - j + 12) % 12, (j - i + 12) % 12), k = aspectOfSigns(i, j); expect(k, `${i}/${j}`).toBe([0, -1, 1, 2, 3, -1, 4][d]); if (k === 3) expect(elOf(i)).toBe(elOf(j)); if (k === 2 || k === 4) expect(modeOf(i)).toBe(modeOf(j)); }
    for (let seed = 1; seed <= 60; seed++) for (const k of [1, 2, 3, 4]) {
      const r = seeded(seed * 5 + k), a = asp.sign(r, k); if (a.t !== 'choice') throw new Error('not a choice');
      const of = nameIdx(a.ask.match(/to (\w+)\?/)![1]); a.opts.forEach((o, n) => expect(aspectOfSigns(of, o.glyph!) === k, `${a.ask} ${o.label}`).toBe(n === a.a));
      const b = asp.between(r, k); if (b.t !== 'choice') throw new Error('not a choice'); const [, s1, s2] = b.ask.match(/^(\w+) and (\w+):/)!; expect(aspectOfSigns(nameIdx(s1), nameIdx(s2))).toBe(k); expect(b.opts[b.a].aspect).toBe(k); expect(b.fig!.hot).toEqual([nameIdx(s1), nameIdx(s2)]);
      const t = asp.ring(r, k); if (t.t !== 'ring') throw new Error('not a ring'); for (const s of t.ok) expect(aspectOfSigns(t.from, s)).toBe(k); expect(t.ok).toHaveLength(k === 4 ? 1 : 2); sound(t, 'ring');
    }
  });
  it('sorts pairs of signs by whether they flow or test', () => {
    for (let seed = 1; seed <= 80; seed++) { const x = asp.ease(seeded(seed)); sound(x, `ease ${seed}`); if (x.t !== 'sort') throw new Error('not a sort'); expect(x.items.filter((i) => i.bin === 0)).toHaveLength(3);
      for (const it of x.items) { const [a, b] = it.label.split(' and ').map(nameIdx), k = aspectOfSigns(a, b); expect(ASPECTS[k].flows, it.label).toBe(it.bin === 0); } }
  });
  it('judges how close counts by each aspect’s own room', () => {
    let yes = 0, no = 0;
    for (let seed = 1; seed <= 200; seed++) {
      const x = asp.counts(seeded(seed)); sound(x, `counts ${seed}`); if (x.t !== 'choice') throw new Error('not a choice');
      const m = x.ask.match(/at (\d+) degrees of (\w+), .* at (\d+) of (\w+)\. Are they in (\w+)\?/)!, d1 = Number(m[1]), d2 = Number(m[3]), k = ASPECTS.findIndex((a) => a.name.toLowerCase() === m[5]);
      expect(d1 >= 1 && d1 <= 29 && d2 >= 1 && d2 <= 29, x.ask).toBe(true); expect(aspectOfSigns(nameIdx(m[2]), nameIdx(m[4]))).toBe(k);
      const sep = apart(nameIdx(m[2]) * 30 + d1, nameIdx(m[4]) * 30 + d2), off = Math.abs(sep - ASPECTS[k].angle), within = off <= ASPECTS[k].room;
      expect(x.opts[x.a].label.startsWith('Yes'), x.ask).toBe(within); expect(x.opts[x.a].label).toContain(String(Math.round(off))); within ? yes++ : no++;
      if (!within) for (const a of ASPECTS) expect(Math.abs(sep - a.angle), `${x.ask}: no other aspect either`).toBeGreaterThan(a.room);
    }
    expect(yes).toBeGreaterThan(60); expect(no).toBeGreaterThan(60);
    for (let seed = 1; seed <= 20; seed++) for (const f of [asp.stronger, asp.least, asp.most, asp.exact]) sound(f(seeded(seed)), 'orb facts');
  });
  it('reads two planets and an aspect as one sentence, 225 in all, whichever way round', () => {
    const all = new Set<string>(); for (let p = 0; p < 10; p++) for (let q = p + 1; q < 10; q++) for (let k = 0; k < 5; k++) { const t = talk(p, q, k); expect(talk(q, p, k)).toBe(t); expect(t).toMatch(/^[A-Z][a-z]+ and [a-z]+ [a-z ]+\.$/); expect(t.length).toBeLessThan(50); all.add(t); }
    expect(all.size).toBe(225);
    for (let seed = 1; seed <= 80; seed++) { const r = seeded(seed), p = Math.floor(r() * 10), q = (p + 1 + Math.floor(r() * 9)) % 10, k = Math.floor(r() * 5);
      const x = asp.reads(r, p, q, k); sound(x, `reads ${seed}`); if (x.t !== 'choice') throw new Error('not a choice'); expect(x.opts[x.a].label).toBe(talk(p, q, k)); expect(x.trio).toEqual([p, k, q]); expect(x.as).toBe(k);
      const y = asp.heard(r, p, q, k); sound(y, `heard ${seed}`); if (y.t !== 'choice') throw new Error('not a choice'); expect(y.opts[y.a].aspect).toBe(k); expect(y.quote).toBe(talk(p, q, k)); }
  });
  it('asks about each aspect rightly', () => {
    for (let seed = 1; seed <= 30; seed++) for (let k = 0; k < 5; k++) {
      const r = seeded(seed * 7 + k), A = ASPECTS[k];
      for (const [f, right] of [[asp.name, A.name], [asp.does, A.does], [asp.word, A.word], [asp.apart, APART[A.signs]], [asp.which, A.name], [asp.find, A.name]] as const) { const x = f(r, k); sound(x, `${k}`); if (x.t !== 'choice') throw new Error('not a choice'); expect(x.opts[x.a].label, x.ask).toBe(right); expect(x.as).toBe(k); }
      const a = asp.angle(r, k); if (a.t !== 'choice') throw new Error('not a choice'); expect(a.opts[a.a].label).toContain(k ? String(A.angle) : 'together'); expect(asp.name(r, k)).toMatchObject({ bigA: k });
      const f = asp.find(r, k); if (f.t !== 'choice') throw new Error('not a choice'); expect(f.opts.every((o) => o.bare && o.aspect != null)).toBe(true);
    }
    for (let seed = 1; seed <= 30; seed++) { const r = seeded(seed), o = asp.order(r); sound(o, 'order'); if (o.t !== 'order') throw new Error('not an order'); for (let i = 1; i < 4; i++) expect(ASPECTS[o.items[i]].angle).toBeGreaterThan(ASPECTS[o.items[i - 1]].angle);
      for (const by of ['angle', 'word'] as const) { const p = asp.pairs(r, by); sound(p, 'pairs'); if (p.t !== 'pairs') throw new Error('not pairs'); for (const q of p.pairs) expect(q.r).toBe(by === 'angle' ? APART[ASPECTS[q.l.aspect!].signs] : ASPECTS[q.l.aspect!].word); }
      for (const k of [2, 3, 4]) { const x = asp.share(r, k); if (x.t !== 'choice') throw new Error('not a choice'); expect(x.opts[x.a].label).toBe(k === 3 ? 'The same element' : 'The same mode'); } }
  });
  it('reads today’s aspects from the sky itself', () => {
    for (const sky of SKIES) for (let seed = 1; seed <= 30; seed++) {
      const x = asp.today(seeded(seed), sky); sound(x, 'today'); if (x.t !== 'choice') throw new Error('not a choice');
      if (x.fig?.sky) { const [p, q] = x.fig.sky.show, k = x.opts[x.a].aspect!; expect(Math.abs(apart(sky.lon[p], sky.lon[q]) - ASPECTS[k].angle)).toBeLessThanOrEqual(ASPECTS[k].room); expect(aspectOfSigns(signAtLon(sky.lon[p]), signAtLon(sky.lon[q]))).toBe(k); expect(x.ask).toContain(SIGNS[signAtLon(sky.lon[p])].name); expect(x.fig.lines).toBeUndefined(); }
      const y = asp.todaySays(seeded(seed), sky), all = aspectsOf(sky); sound(y, 'today says'); if (y.t !== 'choice') throw new Error('not a choice'); if (all.length) { expect(y.trio).toEqual([all[0].p, all[0].kind, all[0].q]); expect(y.opts[y.a].label).toBe(talk(all[0].p, all[0].q, all[0].kind)); }
    }
    // the teaching names today's closest aspect
    for (const me of ME) { const all = aspectsOf(me.sky), text = JSON.stringify(UNITS[5].lessons[3].build(seeded(2), me)); if (all.length) expect(text).toContain(`Today the closest is this: ${all[0].p < 2 ? 'the ' : ''}${PLANETS[all[0].p]} is`); }
  });
  it('never sets the Sun, Mercury and Venus at angles they cannot reach', () => {
    const near = [0, 2, 3], bad = (x: Ex) => x.t === 'choice' && x.trio && x.ask !== 'This is the closest aspect in the sky today. What does it say?' && near.includes(x.trio[0]) && near.includes(x.trio[2]);
    for (let seed = 1; seed <= 60; seed++) { const r = seeded(seed), d = duos(r); expect([...d].sort((a, b) => a - b)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]); for (let i = 0; i < 10; i += 2) expect(near.includes(d[i]) && near.includes(d[i + 1])).toBe(false);
      for (const l of UNITS[5].lessons) for (const x of l.build(seeded(seed), ME[seed % 3])) { if (typeof x === 'function') continue; expect(bad(x), `${l.id} ${JSON.stringify(x).slice(0, 90)}`).toBeFalsy(); if (x.t === 'choice' && / at \d+ degrees of /.test(x.ask)) { const ps = PLANETS.map((n, i) => (x.ask.includes(n) ? i : -1)).filter((i) => i >= 0); expect(ps.every((i) => near.includes(i)), x.ask).toBe(false); } }
      for (let n = 0; n < 20; n++) expect(bad(quickAsp(r))).toBeFalsy(); }
  });
  it('asks quick questions on all five, never the same aspect twice running', () => {
    const seen = new Set<number>();
    for (let seed = 1; seed <= 40; seed++) { const r = seeded(seed); let prev: number | undefined; for (let n = 0; n < 30; n++) { const x = quickAsp(r, prev); sound(x, `quick aspects ${seed}/${n}`); if (x.t !== 'choice') throw new Error('not a choice'); expect(x.as).not.toBe(prev); prev = x.as; seen.add(x.as!); } }
    expect(seen.size).toBe(5);
  });
  it('draws each aspect as a line between its two planets, with its glyph clear of them', () => {
    for (const sky of SKIES) for (const n of [3, 6, 10]) {
      const lines = linesOf(sky, [0, 1, 2, 3, 4], n).map((l) => ({ ...l, glyph: true })), svg = ringSvg({ glyphs: true, sky: { lon: sky.lon, show: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9] }, lines, pins: true });
      expect(svg).not.toMatch(/undefined|NaN/); expect((svg.match(/class="rg-ln k\d(?: tight)?"/g) ?? []).length).toBe(lines.length); expect((svg.match(/class="rg-ag"/g) ?? []).length).toBe(lines.length);
      const discs = [...svg.matchAll(/class="rg-orb[^"]*" data-p="\d" style="[^"]*" transform="translate\(([-\d.]+) ([-\d.]+)\)"/g)].map((m) => [Number(m[1]), Number(m[2])]), marks = [...svg.matchAll(/class="rg-ag" style="[^"]*" transform="translate\(([-\d.]+) ([-\d.]+)\)"/g)].map((m) => [Number(m[1]), Number(m[2])]);
      expect(discs).toHaveLength(10); for (const [x, y] of marks) expect(Math.hypot(x, y)).toBeLessThan(232);
      if (n === 3) for (const [x, y] of marks) for (const [dx, dy] of discs) expect(Math.hypot(x - dx, y - dy), 'a glyph sits on a planet').toBeGreaterThan(24 + 15);
      // every line that is not a conjunction ends on its two planets
      for (const m of svg.matchAll(/class="rg-ln k[1-4](?: tight)?" style="[^"]*" d="M([-\d.]+) ([-\d.]+)L([-\d.]+) ([-\d.]+)"/g)) { const ends = [[Number(m[1]), Number(m[2])], [Number(m[3]), Number(m[4])]]; for (const [x, y] of ends) expect(discs.some(([dx, dy]) => Math.hypot(x - dx, y - dy) < 0.2) || sky.lon.some((lon) => Math.hypot(x - at(lon, 221)[0], y - at(lon, 221)[1]) < 0.2), 'a line ends on a planet or on its degree').toBe(true); }
    }
    // two planets alone, each at its own degree, are joined disc to disc; a crowded sky is joined on the rim
    const lon = [44, 164, 0, 0, 0, 0, 0, 0, 0, 0], two = ringSvg({ glyphs: true, sky: { lon, show: [0, 1] }, lines: [{ a: 44, b: 164, kind: 3 }] }), m = two.match(/class="rg-ln k3" style="[^"]*" d="M([-\d.]+) ([-\d.]+)L([-\d.]+) ([-\d.]+)"/)!;
    expect(Math.hypot(Number(m[1]), Number(m[2]))).toBeCloseTo(172, 0); expect(Math.hypot(Number(m[3]), Number(m[4]))).toBeCloseTo(172, 0);
    const full = ringSvg({ glyphs: true, sky: { lon: SKIES[4].lon, show: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9] }, lines: [{ a: 61, b: 79, kind: 1 }] }), m2 = full.match(/class="rg-ln k1" style="[^"]*" d="M([-\d.]+) ([-\d.]+)L/)!; expect(Math.hypot(Number(m2[1]), Number(m2[2]))).toBeCloseTo(221, 0);
    const plain = ringSvg({ glyphs: true, hot: [0, 3], lines: [{ a: 15, b: 105, kind: 2, glyph: true }] }); expect(plain).toContain('rg-ln k2'); expect(plain).not.toContain('rg-pin'); expect(ringSvg({ glyphs: true })).not.toContain('rg-web');
  });
  it('masters each aspect, and practises them once they are taught', () => {
    const p = fresh(); finishSky(p, round('a1-1', { cards: { 'aspect-2': false, 'aspect-4': true } }), new Date('2026-12-25T12:00:00')); expect(Object.keys(skyOf(learnOf(p)).known).sort()).toEqual(['aspect-2', 'aspect-4']);
    const done = Object.fromEntries(['a1-1', 'a1-2', 'a6-1', 'a6-2', 'a6-3', 'a6-4', 'a6-5'].map((id) => [id, 1])); let withAspect = 0;
    for (let seed = 1; seed <= 60; seed++) for (const x of buildPractice(done, seeded(seed))) { sound(x, `practice ${seed}`); if (/"as":|flow or test|narrowest|Match each aspect/.test(JSON.stringify(x))) withAspect++; }
    expect(withAspect).toBeGreaterThan(200);
  });
});

describe('the Wheel: houses one to six', () => {
  const U = UNITS[6].lessons, nameIdx = (n: string) => SIGNS.findIndex((x) => x.name === n), CHART = { asc: 127.4, cusps: [127.4, 150.2, 176.9, 208.3, 243.1, 277.6, 307.4, 330.2, 356.9, 28.3, 63.1, 97.6], lon: [273.7, 114.2, 269.6, 227.2, 158.9, 146.8, 8.1, 62.5, 1.7, 304.2] };
  const right = (x: Ex) => { if (x.t !== 'choice') throw new Error('not a choice'); return x.opts[x.a].label; };
  it('is an opening lesson, three pairs of houses, planets in houses, a speed round and a challenge', () => {
    expect(U.map((l) => l.kind)).toEqual(['lesson', 'lesson', 'lesson', 'lesson', 'lesson', 'speed', 'boss']); expect(U.map((l) => l.title).slice(1, 4)).toEqual(['Houses 1 and 2', 'Houses 3 and 4', 'Houses 5 and 6']);
    expect(U[5].speed).toEqual({ secs: 60, signs: [], hs: true }); expect(U.map((l) => l.house)).toEqual([-1, 0, 2, 4, -1, undefined, -1]);
    for (const i of [-1, 0, 1, 2, 3, 4, 5]) { const svg = houseSvg(i, { field: true }); expect(svg).not.toMatch(/undefined|NaN/); expect((svg.match(/class="ob-w"/g) ?? []).length).toBe(i < 0 ? 6 : 1); expect(svg.includes('<text')).toBe(i >= 0); }
    expect(HOUSE_RGB(0)).toBe(HOUSE_RGB(4)); expect(new Set([0, 1, 2, 3].map(HOUSE_RGB)).size).toBe(4);
  });
  it('knows twelve houses, each with its own theme, things and sentence', () => {
    expect(HOUSES).toHaveLength(12); expect(ORD).toHaveLength(12); expect(LEAD).toHaveLength(10);
    for (const key of ['title', 'about', 'area', 'like'] as const) expect(new Set(HOUSES.map((h) => h[key])).size, key).toBe(12);
    const events = HOUSES.flatMap((h) => h.events); expect(events).toHaveLength(36); expect(new Set(events).size).toBe(36); for (const h of HOUSES) expect(h.about.length).toBeLessThan(56);
    const all = new Set<string>(); for (let p = 0; p < 10; p++) for (let h = 0; h < 12; h++) { const t = inHouse(p, h); expect(t).toMatch(/^[A-Z][a-z ]+\.$/); expect(t.length).toBeLessThan(62); all.add(t); } expect(all.size).toBe(120);
  });
  it('finds the house of a degree as the chart page does', () => {
    for (let seed = 1; seed <= 40; seed++) { const r = seeded(seed), first = r() * 360, whole = Array.from({ length: 12 }, (_, i) => (first + i * 30) % 360), lon = r() * 360; expect(houseAt(lon, whole) + 1).toBe(houseOf(lon, whole)); expect(houseAt(lon, CHART.cusps) + 1).toBe(houseOf(lon, CHART.cusps)); }
    expect(houseAt(127.4, CHART.cusps)).toBe(0); expect(houseAt(127.3, CHART.cusps)).toBe(11); expect(houseAt(273.7, CHART.cusps)).toBe(4);
  });
  it('asks about each house rightly', () => {
    for (let seed = 1; seed <= 40; seed++) for (let i = 0; i < 12; i++) {
      const r = seeded(seed * 7 + i), H = HOUSES[i], name = `${ORD[i]} house`, Name = name[0].toUpperCase() + name.slice(1);
      expect(right(hs.about(r, i))).toBe(H.about); expect(right(hs.which(r, i))).toBe(Name); expect(right(hs.nat(r, i))).toBe(SIGNS[i].name); expect(right(hs.natHouse(r, i))).toBe(Name);
      const e = hs.event(r, i); if (e.t !== 'choice') throw new Error('not a choice'); expect(H.events.map((x) => `${x}.`)).toContain(e.quote); expect(right(e)).toBe(Name);
      const l = hs.lit(r, i); if (l.t !== 'choice') throw new Error('not a choice'); expect(right(l)).toBe(Name); expect(l.fig!.houses).toMatchObject({ hot: [i], nums: false }); for (const o of l.opts) expect(Math.abs(ORD.indexOf(o.label.split(' ')[0]) - i)).toBeLessThanOrEqual(2);
      for (const x of [hs.about(r, i), hs.which(r, i), e, l, hs.nat(r, i), hs.natHouse(r, i)]) { sound(x, `house ${i}`); expect((x as { hs?: number }).hs).toBe(i); }
      // early in the unit the wrong answers come only from houses already met
      if (i < 2) { const early = hs.which(r, i, [0, 1, 2]); if (early.t !== 'choice') throw new Error('not a choice'); for (const o of early.opts) expect(['1st house', '2nd house', '3rd house']).toContain(o.label.toLowerCase()); }
    }
    for (let seed = 1; seed <= 20; seed++) for (const f of [hs.count, hs.starts, hs.below, hs.still, hs.needs, hs.hw]) sound(f(seeded(seed)), 'layout');
  });
  it('counts on from a rising sign, a sign to a house', () => {
    for (let seed = 1; seed <= 60; seed++) for (let h = 1; h < 12; h++) {
      const r = seeded(seed * 3 + h), s = Math.floor(r() * 12), x = hs.rising(r, s, h); sound(x, 'rising'); if (x.t !== 'choice') throw new Error('not a choice');
      expect(x.opts[x.a].glyph).toBe((s + h) % 12); expect(x.fig!.houses).toMatchObject({ spin: s * 30, hot: [h] }); expect(x.ask).toContain(`${SIGNS[s].name} is rising`); for (const o of x.opts) expect(o.glyph).not.toBe(s);
    }
  });
  it('sorts and matches by the real houses', () => {
    for (let seed = 1; seed <= 40; seed++) { const r = seeded(seed), [a, b] = [Math.floor(r() * 3) * 2, 0].map((v, n) => (n ? 0 : v)); const x = hs.sort(r, a, a + 1); sound(x, 'sort'); if (x.t !== 'sort') throw new Error('not a sort'); void b;
      for (const it of x.items) expect(HOUSES[a + it.bin].events).toContain(it.label); expect(x.items.filter((i) => i.bin === 0)).toHaveLength(3);
      const p = hs.pairs(r); sound(p, 'pairs'); if (p.t !== 'pairs') throw new Error('not pairs'); for (const q of p.pairs) expect(q.r).toBe(HOUSES[ORD.indexOf(q.l.label.split(' ')[0].toLowerCase())].title);
      const early = hs.pairs(r, [0, 1, 2, 3]); if (early.t !== 'pairs') throw new Error('not pairs'); expect(early.pairs.map((q) => q.l.label).sort()).toEqual(['1st house', '2nd house', '3rd house', '4th house']); }
  });
  it('reads a planet in a house as one sentence, both ways', () => {
    for (let seed = 1; seed <= 80; seed++) { const r = seeded(seed), p = Math.floor(r() * 10), h = Math.floor(r() * 6);
      const b = hs.build(r, p, h); sound(b, 'build'); if (b.t !== 'build') throw new Error('not a build'); expect(b.houses).toBe(true); expect(b.say).toBe(inHouse(p, h)); expect(b.p).toBe(p); expect(b.s).toBe(h);
      const x = hs.reads(r, p, h); sound(x, 'reads'); if (x.t !== 'choice') throw new Error('not a choice'); expect(right(x)).toBe(inHouse(p, h)); expect(x.htiles).toEqual([p, h]);
      expect(right(hs.where(r, p, h))).toBe(HOUSES[h].title); sound(hs.where(r, p, h), 'where'); }
  });
  it('turns the last lesson to the learner’s own houses when a birth time is known, and never asks for one', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const plain = U[4].build(seeded(seed), ME[0]), mine = U[4].build(seeded(seed), { ...ME[0], chart: CHART }); expect(mine).toHaveLength(plain.length); expect(mine.filter(SCORED)).toHaveLength(plain.filter(SCORED).length);
      const a = plain[plain.length - 1], b = mine[mine.length - 1]; if (typeof a === 'function' || typeof b === 'function' || a.t !== 'teach' || b.t !== 'teach') throw new Error('not a teach');
      expect(a.text).toContain('optional'); expect(a.text).not.toMatch(/Leo|rising, so/); sound(a, 'plain'); sound(b, 'mine');
      expect(b.text).toContain('Leo was rising'); expect(b.text).toContain('Your Sun is in your 5th house'); expect(b.text).toContain('your Moon in your 12th house'); expect(b.fig!.houses).toMatchObject({ spin: 127.4, cusps: CHART.cusps }); expect(b.fig!.sky!.show).toEqual([0, 1]);
      for (const l of U) for (const x of l.build(seeded(seed), { ...ME[1], chart: CHART })) if (typeof x !== 'function') { sound(x, l.id); expect(x.t).not.toBe('born'); }
    }
  });
  it('asks quick questions on all six, never the same house twice running', () => {
    const seen = new Set<number>();
    for (let seed = 1; seed <= 40; seed++) { const r = seeded(seed); let prev: number | undefined; for (let n = 0; n < 30; n++) { const x = quickHouse(r, undefined, prev); sound(x, `quick houses ${seed}/${n}`); if (x.t !== 'choice') throw new Error('not a choice'); expect(x.hs).not.toBe(prev); prev = x.hs; seen.add(x.hs!); } }
    expect(seen.size).toBe(6);
  });
  it('draws the ring of houses inside the signs, still while the signs turn', () => {
    const plain = ringSvg({ glyphs: true, houses: { lit: [0, 1], hot: [2] } }); expect(plain).not.toMatch(/undefined|NaN/); expect((plain.match(/class="hw[ "]/g) ?? []).length).toBe(12); expect((plain.match(/<text class="hn/g) ?? []).length).toBe(12);
    expect((plain.match(/class="hw lit"/g) ?? []).length).toBe(2); expect((plain.match(/class="hw hot"/g) ?? []).length).toBe(1); expect(plain).not.toContain('spun'); expect(plain).not.toContain('class="hz"'); expect(ringSvg({ glyphs: true })).not.toContain('rg-hs');
    // the 1st house begins on the left and runs downwards, as the signs do
    const first = plain.match(/class="hw lit" style="[^"]*" d="M([-\d.]+) ([-\d.]+)A232 232 0 0 0 ([-\d.]+) ([-\d.]+)L/)!; expect(Number(first[1])).toBeCloseTo(-232, 0); expect(Number(first[2])).toBeCloseTo(0, 0); expect(Number(first[4])).toBeGreaterThan(100);
    const blank = ringSvg({ houses: { hot: [3], nums: false, horizon: true } }); expect(blank).not.toContain('<text class="hn'); expect(blank).toContain('class="hz"');
    const spun = ringSvg({ glyphs: true, houses: { spin: 120, hot: [0] } }); expect(spun).toContain('class="rg spun"'.slice(0, 9)); expect(spun).toContain('--rot:120.0deg'); expect(spun).toContain('transform="rotate(-120.0)"'); expect(spun).not.toContain('rg-mark');
    // a learner's own chart: unequal houses, and ticks that cross the band so each planet's house can be read
    const own = ringSvg({ glyphs: true, houses: { spin: CHART.asc, cusps: CHART.cusps, horizon: true }, sky: { lon: CHART.lon, show: [0, 1] } }); expect(own).not.toMatch(/undefined|NaN/); expect((own.match(/class="hw[ "]/g) ?? []).length).toBe(12);
    const tick = own.match(/class="rg-at" style="[^"]*" d="M([-\d.]+) ([-\d.]+)L([-\d.]+) ([-\d.]+)"/)!; expect(Math.hypot(Number(tick[3]), Number(tick[4]))).toBeCloseTo(200, 0);
    const noBand = ringSvg({ glyphs: true, sky: { lon: CHART.lon, show: [0, 1] } }).match(/class="rg-at" style="[^"]*" d="M([-\d.]+) ([-\d.]+)L([-\d.]+) ([-\d.]+)"/)!; expect(Math.hypot(Number(noBand[3]), Number(noBand[4]))).toBeCloseTo(221, 0);
    const map = ringSvg({ map: true, glyphs: true, houses: { lit: [0, 1, 2, 3, 4, 5], horizon: 'ends', gold: true, fresh: [4, 5] } }); expect(map).toContain('class="rg-hs gold"'); expect(map).toContain('class="hg"'); expect((map.match(/ fresh"/g) ?? []).length).toBe(2);
  });
  it('masters each house, and practises them once they are taught', () => {
    const p = fresh(); finishSky(p, round('a1-1', { cards: { 'house-0': false, 'house-5': true } }), new Date('2026-12-25T12:00:00')); expect(Object.keys(skyOf(learnOf(p)).known).sort()).toEqual(['house-0', 'house-5']);
    const done = Object.fromEntries(['a1-1', 'a1-2', 'a7-1', 'a7-2', 'a7-3', 'a7-4', 'a7-5'].map((id) => [id, 1])); let withHouse = 0;
    for (let seed = 1; seed <= 60; seed++) for (const x of buildPractice(done, seeded(seed))) { sound(x, `practice ${seed}`); if (/house|horizon/i.test(JSON.stringify(x))) withHouse++; }
    expect(withHouse).toBeGreaterThan(200);
  });
});

describe('the Wheel: houses seven to twelve', () => {
  const U = UNITS[7].lessons, right = (x: Ex) => { if (x.t !== 'choice') throw new Error('not a choice'); return x.opts[x.a].label; };
  const steps = (l: (typeof U)[number], seed: number, me = ME[0]) => l.build(seeded(seed), me).map((s) => (typeof s === 'function' ? s(me) : s));
  it('is three pairs of houses, the whole sentence, a speed round and a challenge', () => {
    expect(U.map((l) => l.id)).toEqual(['a8-1', 'a8-2', 'a8-3', 'a8-4', 'a8-5', 'a8-6']); expect(U.map((l) => l.kind)).toEqual(['lesson', 'lesson', 'lesson', 'lesson', 'speed', 'boss']);
    expect(U.map((l) => l.title).slice(0, 4)).toEqual(['Houses 7 and 8', 'Houses 9 and 10', 'Houses 11 and 12', 'The whole sentence']); expect(U[4].speed).toEqual({ secs: 60, signs: [], hs: 'all' });
    expect((houseSvg(-2).match(/class="ob-w"/g) ?? []).length).toBe(12); expect(houseSvg(-2)).not.toContain('<text');
  });
  it('asks only about houses already met, wrong answers and all', () => {
    for (const [n, l] of U.slice(0, 3).entries()) for (let seed = 1; seed <= 60; seed++) for (const x of steps(l, seed)) {
      const seen = [...JSON.stringify(x.t === 'choice' ? x.opts : x.t === 'pairs' ? x.pairs : []).matchAll(/(\d+)(?:st|nd|rd|th) house/g)].map((m) => Number(m[1])).filter((k) => !(x.t === 'choice' && (x.ask.startsWith('Which house is lit') || x.ask.includes('very top')) && k <= 12));
      for (const k of seen) expect(k, `${l.id} ${JSON.stringify(x).slice(0, 80)}`).toBeLessThanOrEqual(8 + n * 2);
      if (x.t === 'choice') for (const o of x.opts) { const k = HOUSES.findIndex((h) => h.about === o.label); expect(k).toBeLessThan(8 + n * 2); }
    }
  });
  it('knows where they lie', () => {
    for (let seed = 1; seed <= 20; seed++) { const r = seeded(seed); expect(right(hs.above(r))).toBe('Above the horizon, the upper half'); expect(right(hs.top(r))).toBe('10th house'); sound(hs.above(r), 'above'); sound(hs.top(r), 'top'); }
  });
  it('writes every whole sentence as one, each different', () => {
    expect(PLACE).toHaveLength(12); expect(new Set(PLACE).size).toBe(12);
    expect(wholeOf(3, 3, 3)).toBe('You show love by looking after people, at home and with family.'); expect(wholeOf(1, 3, 3)).toBe('You feel at home looking after people, with your family.');
    const all = new Set<string>(); for (let p = 0; p < 10; p++) for (let s = 0; s < 12; s++) for (let h = 0; h < 12; h++) { const t = wholeOf(p, s, h); expect(t).toMatch(/^[A-Z][a-z ]+, [a-z ]+\.$/); expect(t.length).toBeLessThan(96); expect((t.match(/at home/g) ?? []).length).toBeLessThan(2); all.add(t); } expect(all.size).toBe(1440);
  });
  it('builds and reads three parts, and names the part that gives the words', () => {
    for (let seed = 1; seed <= 120; seed++) { const r = seeded(seed), p = Math.floor(r() * 10), s = Math.floor(r() * 12), h = Math.floor(r() * 12);
      const b = hs.whole(r, p, s, h); sound(b, 'whole'); if (b.t !== 'build') throw new Error('not a build'); expect([b.p, b.s, b.h]).toEqual([p, s, h]); expect(b.houses).toBeUndefined();
      const x = hs.says(r, p, s, h); sound(x, 'says'); expect(right(x)).toBe(wholeOf(p, s, h)); expect(x).toMatchObject({ whole: [p, s, h], hs: h });
      for (const w of [0, 1, 2] as const) { const q = hs.part(r, p, s, h, w); sound(q, 'part'); expect(right(q)).toBe([PLANETS[p][0].toUpperCase() + PLANETS[p].slice(1), SIGNS[s].name, `${ORD[h]} house`][w]); if (q.t !== 'choice') throw new Error('not a choice'); const words = q.ask.match(/“(.+)”/)![1]; expect(q.quote!.toLowerCase()).toContain(words); if (w === 2) expect(words).toBe(placeOf(p, h)); } }
  });
  it('reads the learner’s own Sun when a birth time is known, and otherwise says it is optional', () => {
    const chart = { asc: 127.4, cusps: Array.from({ length: 12 }, (_, i) => (120 + i * 30) % 360), lon: [273.7, 114.2, 269.6, 227.2, 158.9, 146.8, 8.1, 62.5, 1.7, 304.2] };
    for (let seed = 1; seed <= 20; seed++) { const plain = steps(U[3], seed).pop()!, mine = steps(U[3], seed, { ...ME[0], chart }).pop()!; if (plain.t !== 'teach' || mine.t !== 'teach') throw new Error('not a teach'); sound(plain, 'plain'); sound(mine, 'mine');
      expect(plain.text).toContain('optional'); expect(mine.text).toContain('Your Sun is in Capricorn, in your 6th house'); expect(mine.text).toContain('you shine by working towards a goal, at work and in daily life.'); }
  });
  it('asks quick questions on all twelve', () => {
    const seen = new Set<number>(), all = Array.from({ length: 12 }, (_, i) => i); for (let seed = 1; seed <= 40; seed++) { const r = seeded(seed); let prev: number | undefined; for (let n = 0; n < 30; n++) { const x = quickHouse(r, all, prev); sound(x, 'quick twelve'); if (x.t !== 'choice') throw new Error('not a choice'); expect(x.hs).not.toBe(prev); prev = x.hs; seen.add(x.hs!); } } expect(seen.size).toBe(12);
  });
  it('closes the gold ring, marks the upright line and calms the middle', () => {
    const svg = ringSvg({ map: true, glyphs: true, calm: true, houses: { lit: Array.from({ length: 12 }, (_, i) => i), horizon: 'ends', mid: true, gold: 'all' } }); expect(svg).toContain('<circle class="hg"'); expect(svg).toContain('class="hz mid"'); expect(svg).toMatch(/class="rg[^"]* calm"/); expect((svg.match(/class="hw lit"/g) ?? []).length).toBe(12);
    const half = ringSvg({ map: true, glyphs: true, houses: { gold: true } }); expect(half).toContain('<path class="hg"'); expect(half).not.toMatch(/calm|hz mid/);
  });
});

describe('the Wheel: the big three', () => {
  const U = UNITS[8].lessons, right = (x: Ex) => { if (x.t !== 'choice') throw new Error('not a choice'); return x.opts[x.a].label; }, up = (t: string) => t[0].toUpperCase() + t.slice(1);
  const CHART: Natal = { asc: 127.4, cusps: Array.from({ length: 12 }, (_, i) => (120 + i * 30) % 360), lon: [273.7, 114.2, 269.6, 227.2, 158.9, 146.8, 8.1, 62.5, 1.7, 304.2] };
  const EDGE: Natal = { asc: 0.02, cusps: Array.from({ length: 12 }, (_, i) => (i * 30 + 0.02) % 360), lon: [359.99, 0.01, 29.99, 30, 60, 90, 120, 150, 180, 210] };
  const steps = (l: (typeof U)[number], seed: number, me = ME[0]) => l.build(seeded(seed), me).map((s) => (typeof s === 'function' ? s(me) : s));
  it('is Sun, Moon, rising sign, chart ruler, all three and a challenge, each lighting the centre', () => {
    expect(U.map((l) => l.kind)).toEqual(['lesson', 'lesson', 'lesson', 'lesson', 'lesson', 'boss']); expect(U.map((l) => l.three)).toEqual([0, 1, 2, 3, -1, -1]); for (const l of U) expect(l.lights).toBeTruthy();
    for (const k of [0, 1, 2, 3, -1]) { const svg = bigSvg(k, { field: true }); expect(svg).not.toMatch(/undefined|NaN/); expect((svg.match(/class="b3 on"/g) ?? []).length).toBe(k === -1 ? 3 : k === 3 ? 0 : 1); }
  });
  it('has words of its own for every sign in every place', () => {
    for (const list of [HEART, SOOTHE, SEEM]) { expect(list).toHaveLength(12); expect(new Set(list).size).toBe(12); }
    expect(portrait(4, 5, 6)).toBe('Proud at heart, soothed by putting things in order, charming and polite at first sight.');
    const all = new Set<string>(); for (let s = 0; s < 12; s++) for (let m = 0; m < 12; m++) for (let a = 0; a < 12; a++) { const t = portrait(s, m, a); expect(t.length).toBeLessThan(100); all.add(t); } expect(all.size).toBe(1728);
  });
  it('knows the planet that rules each chart, and never offers its older ruler as a wrong answer', () => {
    for (let s = 0; s < 12; s++) { expect(PLANETS[chartRuler(s)]).toBe(LORE[s]!.ruler); for (let seed = 1; seed <= 20; seed++) { const x = big.ruler(seeded(seed), s); sound(x, 'ruler'); expect(right(x)).toBe(LORE[s]!.ruler); if (x.t === 'choice') expect(x.opts.map((o) => o.label)).not.toContain(LORE[s]!.classic ?? '-'); } }
    for (let seed = 1; seed <= 200; seed++) { const x = big.pairs(seeded(seed)); sound(x, 'pairs'); if (x.t !== 'pairs') throw new Error('not pairs'); for (const q of x.pairs) { expect(q.r).toBe(LORE[idx(q.l.label)]!.ruler); for (const o of x.pairs) if (o !== q) expect(o.r, 'an older ruler would fit too').not.toBe(LORE[idx(q.l.label)]!.classic); } }
  });
  it('asks rightly about each of the three', () => {
    for (let seed = 1; seed <= 40; seed++) for (let s = 0; s < 12; s++) { const r = seeded(seed * 13 + s);
      expect(right(big.heart(r, s))).toBe(up(HEART[s])); expect(right(big.need(r, s))).toBe(up(SOOTHE[s])); expect(right(big.seems(r, s))).toBe(up(SEEM[s]));
      for (const f of [big.whichSun, big.whichMoon, big.whichRise]) { const x = f(r, s); sound(x, 'which'); expect(right(x)).toBe(names[s]); }
      const m = (s + 1 + (seed % 5)) % 12, a = (s + 7) % 12; for (const k of [0, 1, 2]) { const x = big.part(r, s, m, a, k); sound(x, 'part'); expect(right(x)).toBe([`Sun in ${names[s]}`, `Moon in ${names[m]}`, `${names[a]} rising`][k]); sound(big.role(r, k), 'role'); sound(big.means(r, k), 'means'); sound(big.stays(r, k), 'stays'); }
      const w = big.whose(r, s, m, a); sound(w, 'whose'); expect(right(w)).toBe(`${names[s]} Sun, ${names[m]} Moon, ${names[a]} rising`); if (w.t === 'choice') expect(w.opts.map((o) => o.label)).toContain(`${names[m]} Sun, ${names[s]} Moon, ${names[a]} rising`);
      const b = big.build(r, s, m, a); sound(b, 'build'); expect(b).toMatchObject({ t: 'build', three: true, p: s, s: m, h: a }); }
  });
  it('reads a sign and a house from a chart, never beside one that could be mistaken for it', () => {
    for (const c of [CHART, EDGE]) for (let seed = 1; seed <= 40; seed++) for (let p = 0; p < 10; p++) { const r = seeded(seed * 11 + p), s = signAtLon(c.lon[p]), h = houseAt(c.lon[p], c.cusps), x = big.find(r, c, p), y = big.houseIn(r, c, p), z = big.rises(r, c);
      sound(x, 'find'); sound(y, 'houseIn'); sound(z, 'rises'); expect(right(x)).toBe(names[s]); expect(right(y)).toBe(`${ORD[h]} house`); expect(right(z)).toBe(names[signAtLon(c.asc)]);
      if (x.t !== 'choice' || y.t !== 'choice') throw new Error('not a choice'); expect(x.fig!.sky!.show).toEqual([p]); for (const o of x.opts) expect([1, 11]).not.toContain((idx(o.label) - s + 12) % 12); for (const o of y.opts) expect([1, 11]).not.toContain((ORD.indexOf(o.label.split(' ')[0]) - h + 12) % 12); }
  });
  it('uses the learner’s own chart if there is one, and otherwise someone born today', () => {
    expect(readFrom({ ...ME[0], chart: CHART, day: EDGE })).toEqual({ c: CHART, own: true }); expect(readFrom({ ...ME[0], day: EDGE })).toEqual({ c: EDGE, own: false }); expect(readFrom(ME[0]).own).toBe(false);
    for (const l of U) for (let seed = 1; seed <= 30; seed++) for (const me of [{ ...ME[1], chart: CHART }, { ...ME[1], day: EDGE }, { ...ME[0], day: CHART }, { ...ME[2], chart: EDGE }]) { const st = steps(l, seed, me), text = JSON.stringify(st); st.forEach((x, n) => sound(x, `${l.id} seed ${seed} step ${n}`)); expect(st.some((x) => x.t === 'born')).toBe(false);
      if (l.kind === 'lesson') { expect(text.includes('your own chart') || text.includes('Your big three'), l.id).toBe(!!me.chart); expect(/born today|In London/.test(text), l.id).toBe(!me.chart); } }
    const last = steps(U[4], 1, { ...ME[0], chart: CHART }).pop()!; if (last.t !== 'teach') throw new Error('not a teach'); expect(last.text).toBe(`Capricorn Sun, Cancer Moon, Leo rising. ${portrait(9, 3, 4)}`);
    expect(JSON.stringify(steps(U[0], 1, ME[1]))).toContain('Your Sun is in Leo'); expect(JSON.stringify(steps(U[0], 1, ME[0]))).not.toContain('Your Sun is in');
  });
  it('puts the three at the centre in place of the Moon, one by one, with a place kept for any not known', () => {
    const sky = SKIES[0], map = (trio?: Parameters<typeof ringSvg>[0]['trio']) => ringSvg({ map: true, glyphs: true, orbs: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9], now: { sky, moved: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9], moon: true }, trio });
    expect(map()).toContain('rg-moon'); const one = map({ signs: [4, null, null], n: 1 }); expect(one).not.toContain('class="rg-moon'); expect((one.match(/class="t3/g) ?? []).length).toBe(1);
    const full = map({ signs: [4, 5, 6], n: 3, ring: true, joined: true, gold: true, ruler: 3 }); expect(full).not.toMatch(/undefined|NaN/); expect((full.match(/class="t3"/g) ?? []).length).toBe(3); expect(full).toContain('class="tj"'); expect(full).toContain('rg-trio up gold'); expect((full.match(/ ruler"/g) ?? []).length).toBe(1);
    const part = map({ signs: [4, null, null], n: 3, ring: true, joined: true, ruler: null }); expect((part.match(/class="t3 none"/g) ?? []).length).toBe(2); expect(part).not.toContain(' ruler"');
    // no planet's disc comes over the centre, and none touches another, in any sky
    for (const s of SKIES) { const svg = ringSvg({ map: true, glyphs: true, orbs: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9], now: { sky: s, moved: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9], moon: true }, trio: { signs: [1, 2, 3], n: 3 } }), at = [...svg.matchAll(/class="rg-orb[^"]*" data-p="\d" style="[^"]*" transform="translate\(([-\d.]+) ([-\d.]+)\)"/g)].map((m) => [Number(m[1]), Number(m[2])]);
      expect(at).toHaveLength(10); at.forEach(([x, y], i) => { expect(Math.hypot(x, y)).toBeGreaterThan(92); at.slice(i + 1).forEach(([u, v]) => expect(Math.hypot(x - u, y - v)).toBeGreaterThan(36)); }); }
  });
});

describe('the Wheel: the twelve signs', () => {
  it('has lore and a figure for all twelve', () => { expect(TAUGHT).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]); expect(FIGS.filter(Boolean)).toHaveLength(12); });
  it('names the ruling planets rightly, modern and classic', () => {
    expect(TAUGHT.map((i) => LORE[i]!.ruler)).toEqual(['Mars', 'Venus', 'Mercury', 'Moon', 'Sun', 'Mercury', 'Venus', 'Pluto', 'Jupiter', 'Saturn', 'Uranus', 'Neptune']);
    expect(TAUGHT.map((i) => LORE[i]!.classic ?? '')).toEqual(['', '', '', '', '', '', '', 'Mars', '', '', 'Saturn', 'Jupiter']);
    for (const i of TAUGHT) { const L = LORE[i]!; expect(L.rules).toContain(L.ruler); if (L.classic) expect(L.rules).toContain(L.classic); }
    for (let seed = 1; seed <= 40; seed++) for (const i of [7, 10, 11]) {
      const L = LORE[i]!, one = sign2.ruler(seeded(seed), i), two = sign2.rulers(seeded(seed), i); if (one.t !== 'choice' || two.t !== 'choice') throw new Error('not a choice');
      sound(one, `ruler ${i}`); sound(two, `rulers ${i}`);
      // the classic ruler is never set beside the modern one as a wrong answer
      expect(one.opts[one.a].label).toBe(L.ruler); expect(one.opts.map((o) => o.label)).not.toContain(L.classic);
      expect(two.opts[two.a].label).toBe(`${L.ruler}, and ${L.classic} before it`); expect(two.why).toContain(L.classic);
    }
    // the first six still choose among the planets they could have met
    for (let seed = 1; seed <= 20; seed++) for (const i of [0, 1, 2, 3, 4, 5]) { const x = sign2.ruler(seeded(seed), i); if (x.t !== 'choice') throw new Error('not a choice'); for (const o of x.opts) expect(['Sun', 'Moon', 'Mercury', 'Venus', 'Mars']).toContain(o.label); }
  });
  it('sets each sign against the one it faces: what they share, and where they pull apart', () => {
    expect(FACE).toHaveLength(6);
    for (let k = 0; k < 6; k++) {
      // each line names both signs and the mode they share
      expect(FACE[k]).toContain(names[k]); expect(FACE[k]).toContain(names[k + 6]); expect(FACE[k]).toContain(`Both are ${modeOf(k).toLowerCase()}`); expect(modeOf(k)).toBe(modeOf(k + 6)); expect(elOf(k)).not.toBe(elOf(k + 6)); expect(LORE[k]!.ruler).not.toBe(LORE[k + 6]!.ruler);
      for (const i of [k, k + 6]) for (let seed = 1; seed <= 20; seed++) {
        const pull = sign2.pull(seeded(seed), i), share = sign2.share(seeded(seed), i); if (pull.t !== 'choice' || share.t !== 'choice') throw new Error('not a choice');
        sound(pull, `pull ${i}`); sound(share, `share ${i}`); expect(pull.ask).toContain(`${names[k]} and ${names[k + 6]}`); expect(pull.fig!.hot).toEqual([k, k + 6]);
        expect(share.opts[share.a].label).toBe(`Both are ${modeOf(k).toLowerCase()} signs`); expect(pull.why).toContain(names[k]); expect(pull.why).not.toContain('Both are');
      }
    }
    const pulls = new Set([0, 1, 2, 3, 4, 5].map((k) => { const x = sign2.pull(seeded(3), k); return x.t === 'choice' ? x.opts[x.a].label : ''; })); expect(pulls.size).toBe(6);
  });
  it('never lets two signs share a key word, a gift, a shadow or a saying', () => {
    for (const k of ['keys', 'best', 'over'] as const) { const all: string[] = TAUGHT.flatMap((i) => LORE[i]![k]); expect(new Set(all.map((x) => x.toLowerCase())).size, k).toBe(all.length); }
    const said = TAUGHT.flatMap((i) => LORE[i]!.says.map((q) => q[0])); expect(new Set(said).size).toBe(said.length);
    for (const i of TAUGHT) { const L = LORE[i]!; expect(L.best.some((x) => L.over.includes(x))).toBe(false); expect(L.mythQ[2]).not.toContain(L.mythQ[1]); expect(JSON.stringify(L)).not.toMatch(/—/);
      // feedback explains in a sentence of its own, and never gives the wrong sign away by name
      for (const [quote, why] of L.says) { expect(quote).not.toContain(names[i]); expect(why).toContain(names[i]); expect(why.length).toBeLessThan(90); }
      for (const line of [L.gist, L.turns, L.line]) { expect(line).toContain(names[i]); expect(line.length).toBeLessThan(130); }
      for (const set of L.unlike ?? []) for (const w of set.split(', ')) expect(TAUGHT.flatMap((k) => LORE[k]!.keys as string[])).not.toContain(w); }
  });
  it('draws wrong answers only from the signs already met', () => {
    const six = names, sets = TAUGHT.map((k) => LORE[k]!.keys.join(', '));
    for (const l of [...UNITS[1].lessons.slice(0, 6), ...UNITS[2].lessons.slice(0, 6)]) for (let seed = 1; seed <= 40; seed++) {
      const met = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].slice(0, l.sign! + 1), far = l.sign! < 2 ? met.flatMap((k) => [6, 7, 9].map((d) => (k + d) % 12)) : [], steps = l.build(seeded(seed), ME[0]).map((s) => (typeof s === 'function' ? s(ME[0]) : s));
      for (const x of steps) if (x.t === 'choice' && (x.quote || x.stars != null || /^Which sign is about|^Which three words/.test(x.ask))) for (const o of x.opts) {
        // a sign of this unit is shown only once it has been met; so are its key words
        if (six.includes(o.label)) expect([...met, ...far], `${l.id}: ${x.ask}`).toContain(idx(o.label));
        if (sets.includes(o.label)) expect(met, `${l.id}: ${x.ask}`).toContain(sets.indexOf(o.label));
      }
    }
    // from the third sign on there are enough met signs, and no other is borrowed
    for (let seed = 1; seed <= 40; seed++) { const x = sign2.says(seeded(seed), 2, [0, 1, 2]); if (x.t !== 'choice') throw new Error('not a choice'); expect(x.opts.map((o) => o.label).sort()).toEqual(['Aries', 'Gemini', 'Taurus']); }
    // practice asks about a met sign beside other met signs, where there are enough of them
    const done = Object.fromEntries(['a1-1', 'a1-2', 'a1-3', 'a1-4', 'a1-5', 'a1-6', 'a1-7', 'a2-1', 'a2-2', 'a2-3'].map((id) => [id, 1]));
    for (let seed = 1; seed <= 60; seed++) for (const x of buildPractice(done, seeded(seed))) { sound(x, `practice ${seed}`); if (x.t === 'choice' && (x.quote || x.stars != null)) for (const o of x.opts) expect(['Aries', 'Taurus', 'Gemini']).toContain(o.label); }
  });
  it('asks each question about the right sign, with the right answer', () => {
    for (let seed = 1; seed <= 30; seed++) for (const i of TAUGHT) {
      const r = seeded(seed * 13 + i), L = LORE[i]!, right = (x: Ex) => { if (x.t !== 'choice') throw new Error('not a choice'); sound(x, `sign ${i}`); return x.opts[x.a].label; };
      expect(right(sign2.keys(r, i))).toBe(L.keys.join(', ')); expect(right(sign2.whose(r, i))).toBe(names[i]); expect(right(sign2.says(r, i))).toBe(names[i]); expect(right(sign2.stars(r, i))).toBe(names[i]);
      expect(right(sign2.ruler(r, i))).toBe(L.ruler); expect(L.over).toContain(right(sign2.shadow(r, i))); expect(right(sign2.myth(r, i))).toBe(L.mythQ[1]);
      const g = sign2.gift(r, i); if (g.t !== 'sort') throw new Error('not a sort'); sound(g, `gift ${i}`); for (const it of g.items) expect((it.bin === 0 ? L.best : L.over) as string[]).toContain(it.label);
      const t = sign2.ring(r, i); if (t.t !== 'ring') throw new Error('not a ring'); sound(t, `ring ${i}`); expect(t.ok).toEqual([i]);
      const p = sign2.pairs(r); if (p.t !== 'pairs') throw new Error('not pairs'); sound(p, `pairs ${i}`); for (const q of p.pairs) expect(LORE[idx(q.l.label)]!.keys as string[]).toContain(q.r);
    }
  });
  it('draws each figure over its own stars', () => {
    for (const i of TAUGHT) {
      const g = FIGS[i]!, seen = new Set(joins(g).flat());
      for (const [x, y, mag] of g.stars) { expect(x >= 2 && x <= 98 && y >= 2 && y <= 98, `sign ${i}`).toBe(true); expect(mag).toBeLessThan(6); }
      for (const [a, b] of joins(g)) { expect(g.stars[a] && g.stars[b], `sign ${i}`).toBeTruthy(); expect(a).not.toBe(b); }
      expect(seen.size, `sign ${i}: every star is joined`).toBe(g.stars.length); expect(g.stars[g.chief[0]]).toBeTruthy();
      // the brightest star named is the brightest star drawn
      expect(g.stars[g.chief[0]][2]).toBe(Math.min(...g.stars.map((s) => s[2])));
      const whole = figSvg(i), bare = figSvg(i, { art: false, lines: false });
      expect(whole).not.toMatch(/NaN|undefined/); expect(whole).toContain('class="fg shown"'); expect(bare).toContain('class="fg"');   // the drawing waits, unseen, until the stars are joined expect((whole.match(/<circle[^>]*data-n=/g) ?? []).length).toBe(g.stars.length);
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
    expect(skyOf(l).done['a1-1'].n).toBe(1); expect(l.done).toEqual({}); expect(l.day.lessons).toBe(1); expect(l.day.xp).toBe(w.xp - 10 * w.quests.length); // what a quest pays is not counted towards the day's quests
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
    for (const l of LESSONS) { const w = finishSky(p, round(l.id), day); const u = ENDS.indexOf(l.id) + 1; if (!u) expect(w.units).toEqual([]); else { expect(w.units).toEqual([u]); expect(w.parts.some(([, n]) => n === unitXp(u))).toBe(true); if (u === 1) paid = w.xp; } }
    expect(skyOf(learnOf(p)).units).toEqual(['a1-7', 'a2-8', 'a3-8', 'a4-8', 'a5-7', 'a6-7', 'a7-7', 'a8-6', 'a9-6', 'a10-6']); const again = finishSky(p, round('a1-7'), day); expect(again.units).toEqual([]); expect(again.xp).toBeLessThan(paid);
    expect(learnOf(p).units).toEqual([]);   // the tarot Path's own unit rewards are untouched
  });
  it('gives astrology its own ranks', () => {
    expect(SKY_RANKS.map((r) => r[1])).toEqual(['Stargazer', 'Skywatcher', 'Navigator', 'Chart reader', 'Astrologer']);
    expect(skyRank(0)[1]).toBe('Stargazer'); expect(skyRank(levelAt(3) - 1)[1]).toBe('Stargazer'); expect(skyRank(levelAt(3))[1]).toBe('Skywatcher'); expect(skyRank(levelAt(12) + 5000)[1]).toBe('Astrologer');
  });
});

describe('the Wheel: your whole chart', () => {
  const U = UNITS[9].lessons, right = (x: Ex) => { if (x.t !== 'choice') throw new Error('not a choice'); return x.opts[x.a].label; }, gap = (a: number, b: number) => Math.abs(((a - b + 540) % 360) - 180);
  const OWN: Natal = { asc: 127.4, cusps: Array.from({ length: 12 }, (_, i) => (127.4 + i * 30) % 360), lon: SKIES[0].lon };
  const steps = (l: (typeof U)[number], seed: number, me: Me) => l.build(seeded(seed), me).map((s) => (typeof s === 'function' ? s(me) : s));
  const inHouse2 = (c: Natal, h: number) => c.lon.filter((x) => houseAt(x, c.cusps) === h).length;
  it('has six lessons, each lighting its own part and drawn in its own way', () => {
    expect(U.map((l) => l.id)).toEqual(['a10-1', 'a10-2', 'a10-3', 'a10-4', 'a10-5', 'a10-6']); expect(U.map((l) => l.kind)).toEqual(['lesson', 'lesson', 'lesson', 'lesson', 'lesson', 'boss']); expect(U.map((l) => l.whole)).toEqual([0, 1, 2, 3, 4, -1]);
    const art = U.map((l) => wholeSvg(l.whole!, { field: true })); for (const a of art) expect(a).not.toMatch(/undefined|NaN/); expect(new Set(art).size).toBe(6);
  });
  it('keeps the true charts of three famous moments', () => {
    expect(MOMENTS).toHaveLength(3);
    for (const M of MOMENTS) {
      const c = buildChart({ id: 'm', name: '', date: M.date, time: M.time, place: '', lat: M.lat, lon: M.lon, tz: 'UTC', utc: Date.parse(M.utc) }, 'placidus');
      expect(gap(c.asc!, M.chart.asc), M.name).toBeLessThan(0.02); c.cusps!.forEach((x, i) => expect(gap(x, M.chart.cusps[i]), M.name).toBeLessThan(0.02)); PLANETS.forEach((p, i) => expect(gap(c.placements.find((x) => x.id === p.toLowerCase())!.lon, M.chart.lon[i]), `${M.name} ${p}`).toBeLessThan(0.02));
      expect(busiest(M.chart).houses).toHaveLength(1); expect(M.meet.length).toBeLessThan(330); expect(M.story.length).toBeLessThan(330);
    }
    // what each story says is so
    const [moon, flight, top] = MOMENTS.map((m) => m.chart), h = (c: Natal, p: number) => houseAt(c.lon[p], c.cusps);
    expect(h(moon, 0)).toBe(8); expect(busiest(moon).houses).toEqual([10]); expect(chartRuler(signAtLon(moon.asc))).toBe(9); expect(h(moon, 9)).toBe(9);
    expect([0, 1, 7].map((p) => [signAtLon(flight.lon[p]), h(flight, p)])).toEqual([[8, 9], [8, 9], [8, 9]]); expect(chartRuler(signAtLon(flight.asc))).toBe(7);
    expect(busiest(top)).toMatchObject({ houses: [9], who: [0, 2, 4] }); expect(chartRuler(signAtLon(top.asc))).toBe(2);
    // the Moon landing comes first, and each time it is played again there is another
    expect([0, 1, 2, 3].map((nth) => { const x = steps(U[3], 1, { ...ME[0], nth })[0]; return x.t === 'teach' ? x.title : ''; })).toEqual([MOMENTS[0].name, MOMENTS[1].name, MOMENTS[2].name, MOMENTS[0].name]);
    for (let nth = 0; nth < 3; nth++) for (let seed = 1; seed <= 40; seed++) steps(U[3], seed, { ...ME[0], nth }).forEach((x, n) => sound(x, `moment ${nth} seed ${seed} step ${n}`));
  });
  it('finds the busiest house, and never offers one nearly as full or next door', () => {
    for (let seed = 1; seed <= 300; seed++) for (const c of [crowdChart(seeded(seed)), ...MOMENTS.map((m) => m.chart)]) { const x = full.busy(seeded(seed), c), b = busiest(c); sound(x, `busy ${seed}`); if (x.t !== 'choice') throw new Error('not a choice'); expect(x.opts).toHaveLength(3);
      const n = inHouse2(c, b.houses[0]); expect(right(x)).toBe(`${ORD[b.houses[0]]} house`); x.opts.forEach((o, i) => { if (i === x.a) return; const h = ORD.indexOf(o.label.split(' ')[0]); expect(inHouse2(c, h)).toBeLessThanOrEqual(n - 2); expect([1, 11]).not.toContain((h - b.houses[0] + 12) % 12); }); }
    // a made-up crowd is one the sky could make: Mercury and Venus keep close to the Sun
    for (let seed = 1; seed <= 300; seed++) { const c = crowdChart(seeded(seed)); expect(gap(c.lon[0], c.lon[2])).toBeLessThan(28); expect(gap(c.lon[0], c.lon[3])).toBeLessThan(47); expect(busiest(c).who).toHaveLength(4); }
    expect(busiest({ ...OWN, lon: Array.from({ length: 10 }, (_, i) => i * 31) }).houses).toEqual([]); expect(leadEl(SKIES[4].lon)).toEqual({ el: 'Air', n: 10 }); expect(fullSign([1, 2, 40, 41, 100, 130, 160, 190, 220, 250]).sign).toBe(0);
  });
  it('takes the closest line with a quick planet in it as the strongest', () => {
    for (const s of SKIES) { const x = strongest(s.lon)!, all = aspectsOf(s).filter((a) => a.p < 5 || a.q < 5); expect(x.off).toBe(Math.min(...all.map((a) => a.off))); }
    expect(strongest(MOMENTS[0].chart.lon)).toMatchObject({ p: 2, q: 8, kind: 3 }); expect(aspectsOf({ lon: MOMENTS[0].chart.lon, retro: [] })[0]).toMatchObject({ p: 5, q: 7 });
    for (let seed = 1; seed <= 400; seed++) { const x = full.loudest(seeded(seed)), y = full.shared(seeded(seed)); sound(x, 'loudest'); sound(y, 'shared'); if (x.t !== 'choice') throw new Error('not a choice'); expect(x.opts[x.a].label).toMatch(/Sun|Moon|Mars/); expect(x.opts[x.a].label).toMatch(/, 1 degree off$/); expect(right(y)).not.toMatch(/Sun|Moon|Mars/); }
  });
  it('asks rightly about the steps, the elements and what repeats', () => {
    for (let seed = 1; seed <= 200; seed++) { const r = seeded(seed), i = seed % 12, e = seed % 4;
      for (const x of [full.crowd(r), full.empty(r), full.loud(r, i), full.order(r), full.both(r), full.repeat(r), full.mood(r, e)]) sound(x, `whole ${seed}`);
      const q = full.leads(r, e); sound(q, 'leads'); expect(right(q)).toBe(['Fire', 'Earth', 'Air', 'Water'][e]); for (let k = 0; k < 4; k++) { const x = full.next(r, k); sound(x, 'next'); expect(right(x)).toBe(STEPS[k + 1].name); } for (let k = 0; k < 5; k++) { const x = full.finds(r, k); sound(x, 'finds'); expect(right(x)).toBe(STEPS[k].name); }
      const t = full.theme(r, i, 1); sound(t, 'theme'); expect(right(t)).toBe(HOUSES[i].title); }
  });
  it('writes a reading that is true to the chart', () => {
    for (const c of [OWN, ...MOMENTS.map((m) => m.chart), ...SKIES.map((s) => ({ ...OWN, lon: s.lon }))]) for (const own of [true, false]) { const R = readingOf(c, own), text = JSON.stringify(R); expect(R).toHaveLength(5); expect(text).not.toMatch(/undefined|NaN|—|\.\.|  /); for (const p of R) { expect(p.text.length).toBeLessThan(420); expect(p.text).toMatch(/\.$/); }
      expect(R[0].text).toContain(portrait(signAtLon(c.lon[0]), signAtLon(c.lon[1]), signAtLon(c.asc))); expect(R[1].text).toContain(HOUSES[houseAt(c.lon[chartRuler(signAtLon(c.asc))], c.cusps)].area); expect(text.includes('your chart')).toBe(own); expect(busyText(c, own).length).toBeLessThan(330); }
    // with no birth time it says nothing of houses or the rising sign, nor of a planet that changed sign that day
    const L = SKIES[0].lon, D = JSON.stringify(dayReading(9, [L[0], null, ...L.slice(2)])); expect(D).toContain('Capricorn Sun. Ambitious at heart.'); expect(D).not.toMatch(/house|rising|Moon|undefined|NaN/); expect(dayReading(4, Array(10).fill(null))).toEqual([{ title: 'Your Sun', text: 'Leo Sun. Proud at heart. You shine by putting your heart on show.' }]);
    expect(JSON.stringify(dayReading(2, [84, 340, 75, 41, 10, 105, 293, 278, 284, 225]))).not.toMatch(/Uranus and Neptune|Moon is/);
  });
  it('reads the learner’s own chart if there is one, and otherwise someone born today', () => {
    for (const l of U) for (let seed = 1; seed <= 40; seed++) for (const me of [{ ...ME[1], chart: OWN }, { ...ME[0], day: OWN }, { ...ME[1], chart: { ...OWN, lon: SKIES[4].lon } }, { ...ME[1], chart: { ...OWN, lon: SKIES[5].lon } }, ...MOMENTS.map((m) => ({ ...ME[0], day: m.chart }))]) { const st = steps(l, seed, me as Me); st.forEach((x, n) => sound(x, `${l.id} seed ${seed} step ${n}`)); const n = st.filter(SCORED).length; if (l.kind === 'lesson') { expect(n, l.id).toBeGreaterThanOrEqual(5); expect(n, l.id).toBeLessThanOrEqual(8); }
      if (['a10-1', 'a10-2', 'a10-5'].includes(l.id)) expect(/born today/.test(JSON.stringify(st)), l.id).toBe(!('chart' in me)); }
  });
  it('lights the beam, the gold line, the marks, the stars and the last ring', () => {
    const sky = SKIES[0], top = strongest(sky.lon)!, on = { map: true, glyphs: true, orbs: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9], now: { sky, moved: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9], moon: true } }, plain = ringSvg({ ...on });
    expect(plain).not.toMatch(/rg-beam|rg-stars|rg-fin|best|class="st"/);
    const all = ringSvg({ ...on, beam: 3, stars: true, fin: true, lines: linesOf(sky).map((x) => ({ ...x, best: x.a === sky.lon[top.p] && x.b === sky.lon[top.q] })), trio: { signs: [1, 2, 3], n: 3, steps: true }, houses: { spin: OWN.asc, cusps: OWN.cusps } });
    expect(all).not.toMatch(/undefined|NaN/); expect(all).toContain('rg-beam'); expect((all.match(/style="--i:\d+" transform="[^"]+" d="M0 -9L/g) ?? []).length).toBe(12); expect(all).toContain('rg-fin'); expect(all).toMatch(/ best/); expect((all.match(/r="4\.6"/g) ?? []).length).toBe(5); expect(all).toContain('rg spun map'.split(' ')[0]);
  });
});

describe('the Wheel: badges', async () => {
  const { BADGES, SKY_ENDS } = await import('../src/achievements'), { omens } = await import('../src/wheel/state'), { geo, speed } = await import('../src/ephemeris');
  const sky = BADGES.filter((b) => b.id.startsWith('sky-')), day = new Date('2026-12-26T12:00:00');
  const ctx = (p: ReturnType<typeof fresh>) => ({ s: {} as never, charts: 0, r: {} as never, l: learnOf(p) }), round1 = (over = {}) => ({ id: 'a1-1', kind: 'lesson' as const, right: 5, of: 6, run: 3, symbols: 0, cards: {}, ...over });
  const practised = (x: unknown): string[] => { const c = x as { t: string; sg?: number; pl?: number; ph?: number; as?: number; hs?: number }; return c.t === 'teach' ? [] : c.sg != null ? [`sign-${c.sg}`] : c.pl != null ? [`planet-${c.pl}`] : c.ph != null ? [`phase-${c.ph}`] : c.as != null ? [`aspect-${c.as}`] : c.hs != null ? [`house-${c.hs}`] : []; };
  const calm = { lon: Array(10).fill(95), retro: Array(10).fill(false) };
  it('has thirteen to work for and four secrets, and knows where every unit ends', () => {
    expect(sky.filter((b) => !b.secret).length).toBe(13); expect(sky.filter((b) => b.secret).length).toBe(4); expect(SKY_ENDS).toEqual(ENDS);
  });
  it('gives each milestone in the unit it belongs to, and never before', () => {
    const p = fresh(), when: Record<string, string> = {}, me = ME[1];
    for (const l of LESSONS) {
      const xs = l.build(seeded(7), me).map((x) => (typeof x === 'function' ? x(me) : x)), cards = Object.fromEntries(xs.flatMap(practised).map((c) => [c, false]));
      finishSky(p, { id: l.id, kind: l.kind, right: 5, of: 6, run: 3, symbols: 0, cards } as never, day);
      for (const b of sky) if (!when[b.id] && b.got(ctx(p))) when[b.id] = l.id;
    }
    expect(when['sky-first']).toBe('a1-1'); expect(when['sky-today']).toBe('a5-7'); expect(when['sky-three']).toBe('a9-6'); expect(when['sky-chart']).toBe('a10-5'); expect(when['sky-wheel']).toBe('a10-6');
    expect(when['sky-signs']).toMatch(/^a3-/); expect(when['sky-planets']).toMatch(/^a4-/); expect(when['sky-aspects']).toMatch(/^a6-/); expect(when['sky-houses']).toMatch(/^a8-/);
    for (const k of ['fire', 'earth', 'air', 'water']) expect(when[`sky-${k}`]).toBeUndefined();   // gold takes days
  });
  it('gives an element only when all three of its signs are gold', () => {
    const p = fresh(); finishSky(p, round1(), day); const l = learnOf(p), fire = sky.find((b) => b.id === 'sky-fire')!, c = { s: {} as never, charts: 0, r: {} as never, l }, k = l.sky!.known;
    k['sign-0'] = { b: 5, d: '2027-01-01', on: '2026-12-01' } as never; k['sign-4'] = { b: 5, d: '2027-01-01', on: '2026-12-01' } as never; k['sign-8'] = { b: 4, d: '2027-01-01', on: '2026-12-01' } as never;
    expect(fire.got(c)).toBe(false); expect(fire.at!(c)).toEqual([2, 3]); k['sign-8'].b = 5; expect(fire.got(c)).toBe(true); expect(sky.find((b) => b.id === 'sky-water')!.got(c)).toBe(false);
  });
  it('finds each secret only under its own sky', () => {
    const none: [number, number] = [20, 33];
    expect(omens(round1(), calm, none, null)).toEqual([]);
    expect(omens(round1(), calm, [172, 184], null)).toEqual(['sky-full']); expect(omens(round1(), calm, [180.5, 192], null)).toEqual([]); expect(omens(round1(), calm, [355, 8], null)).toEqual([]);
    expect(omens(round1(), calm, none, 3)).toEqual(['sky-season']); expect(omens(round1(), calm, none, 4)).toEqual([]);
    const back = { ...calm, retro: calm.retro.map((_, i) => i === 2) }; expect(omens(round1(), back, none, null)).toEqual([]); expect(omens(round1({ right: 6 }), back, none, null)).toEqual(['sky-mercury']);
    expect(omens(round1({ run: 9 }), calm, none, null)).toEqual([]); expect(omens(round1({ run: 10 }), calm, none, null)).toEqual(['sky-ten']);
    const p = fresh(); finishSky(p, round1(), day, ['sky-full']); finishSky(p, round1(), day, ['sky-full']); expect(learnOf(p).flags.filter((f) => f === 'sky-full')).toEqual(['sky-full']); expect(sky.find((b) => b.id === 'sky-full')!.got(ctx(p))).toBe(true);
  });
  it('finds one full-Moon day in each lunar month, and Mercury backwards about three times a year', () => {
    const e = (d: Date) => (((geo('moon', d).lonTrop - geo('sun', d).lonTrop) % 360) + 360) % 360, full: number[] = []; let turns = 0, was = false;
    for (let i = 0; i < 365; i++) { const a = new Date(2026, 0, 1 + i), b = new Date(2026, 0, 2 + i); if (omens(round1(), calm, [e(a), e(b)], null).includes('sky-full')) full.push(i); const r = speed('mercury', a) < 0; if (r && !was) turns++; was = r; }
    expect([12, 13]).toContain(full.length); for (let i = 1; i < full.length; i++) expect(Math.abs(full[i] - full[i - 1] - 29.5)).toBeLessThan(1.6); expect(turns).toBe(3);
  });
});

describe('the Wheel: its side of the tile on Home', () => {
  const learner = (n: number) => { const l = learnOf({} as Progress); if (n) { l.xp = n * 30; l.sky = { ...skyOf(l), xp: n * 30, done: Object.fromEntries(LESSONS.slice(0, n).map((x) => [x.id, { n: 1, best: 1 }])) }; } return l; };
  it('offers the next lesson at every step, and practice at the end', () => {
    LESSONS.forEach((x, n) => { const s = skySide(learner(n), '2026-12-26'); expect(s.to).toBe(`wheel.html#l=${x.id}`); expect(s.title).toBe(x.title); expect(s.fresh).toBe(n === 0); expect(s.art + s.daily + s.over + s.line).not.toMatch(/undefined|NaN|null/); });
    const s = skySide(learner(LESSONS.length), '2026-12-26'); expect(s.to).toBe('wheel.html#practice'); expect(s.go).toBe('Practise'); expect(s.stats[1][1]).toContain(`${LESSONS.length}<i>/${LESSONS.length}`);
  });
  it('draws a wheel that is only looked at, never pressed', () => { for (const n of [0, 12, 40, 70]) expect(skySide(learner(n), '2026-12-26').art).not.toMatch(/tabindex|role="button"/); });
  it('has a line for the Moon in each sign', () => { const all = SIGNS.map((_, i) => moonLine(i)); expect(new Set(all).size).toBe(12); for (const x of all) expect(x).toMatch(/^A good day for [a-z ]+\.$/); });
});

describe('the Wheel: quests and drawings', () => {
  const days = Array.from({ length: 28 }, (_, i) => `2027-02-${String(i + 1).padStart(2, '0')}`);
  const learner = (sky: number, path: number, known = 0) => { const l = learnOf({} as Progress); l.xp = sky + path; if (path) { l.done['u1-1'] = { n: 1, best: 1 }; for (const c of ['major-00', 'major-01', 'major-02', 'major-03']) l.cards[c] = { b: 1, d: '2027-01-01', f: '' }; } if (sky) l.sky = { ...skyOf(l), xp: sky, done: { 'a1-1': { n: 1, best: 1 } }, known: Object.fromEntries(Array.from({ length: known }, (_, i) => [`sign-${i}`, { b: 1, d: '2027-01-01', f: '' }])) }; return l; };
  it('knows how many lessons there are', () => { expect(SKY_LESSONS).toBe(LESSONS.length); });
  it('never asks someone learning astrology alone for the cards, and always for something in the sky', () => {
    for (const day of days) for (const l of [openDay(learner(40, 0), day), openDay(learner(400, 0, 6), day), openDay(learner(0, 0), day, 'sky')]) { expect(new Set(l.day.q).size).toBe(3); expect(l.day.q).not.toContain('cod'); expect(l.day.q).not.toContain('symbols'); expect(l.day.q.some((q) => questById(q).sky)).toBe(true); }
  });
  it('never asks someone learning the tarot alone for the sky, and mixes the two for whoever does both', () => {
    const seen = new Set<string>();
    for (const day of days) { for (const q of openDay(learner(0, 200), day, 'tarot').day.q) expect(questById(q).sky).toBeUndefined(); const q = openDay(learner(200, 200, 6), day).day.q; q.forEach((x) => seen.add(x)); expect(q.filter((x) => x.endsWith('practice')).length).toBeLessThan(2); }
    expect(seen.has('cod') && [...seen].some((x) => x.startsWith('sky-'))).toBe(true);
  });
  it('still has something to ask once the whole wheel is lit', () => { const l = learner(4000, 0, 12); for (const x of LESSONS) l.sky!.done[x.id] = { n: 1, best: 1 }; for (const day of days) { const q = openDay(l, day).day.q; expect(q.length).toBe(3); expect(q).not.toContain('sky-lit'); } });
  it('counts a new lesson once, and what was got right in it', () => {
    const p = fresh(), r: Result = { id: 'a1-1', kind: 'lesson', right: 6, of: 7, run: 4, symbols: 0, cards: { 'sign-0': false, 'sign-1': true, 'sign-2': false } }, now = new Date(2027, 1, 3, 12);
    finishSky(p, r, now); finishSky(p, r, now); expect(p.learn!.day.lit).toBe(1); expect(p.learn!.day.sky).toBe(4);
  });
  it('has every unit in paint, with each of its colours there to be found and no name used twice', () => {
    for (const u of UNITS) {
      const two = skyArt(u.id, 1) + skyArtSmall(u.id, true), ids = [...two.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]);
      expect(ids.length, u.id).toBeGreaterThan(8); expect(new Set(ids).size, u.id).toBe(ids.length); expect(two).not.toMatch(/NaN|undefined|Infinity/);
      for (const m of two.matchAll(/(?:url\(|href=")#([^)"]+)/g)) expect(ids, `${u.id} ${m[1]}`).toContain(m[1]);
    }
    expect(skyArtSmall('a1', false)).toContain('class="ly line"'); expect(skyArtSmall('a1', true)).toContain('class="ly paint"');   // line until the unit is finished
  });
  it('has a drawing for every unit, with no broken numbers', () => { const all = UNITS.map((u) => skyArt(u.id, 0.5)); expect(new Set(all).size).toBe(UNITS.length); for (const a of all) { expect(a.length).toBeGreaterThan(800); expect(a).not.toMatch(/NaN|undefined|Infinity/); } });
});
