import { describe, it, expect } from 'vitest';
import { SIGNS } from '../src/correspondences';
import { geo } from '../src/ephemeris';
import { UNITS, LESSONS, ENDS, KINDS, STARTS, LORE, TAUGHT, LIGHTS, SCORED, FACE, sign2, quick, metSigns, make, signOfDay, onEdge, datesOf, buildPractice, canPractise, nextLesson, isOpen, elOf, modeOf, type Ex, type Me, type Rng } from '../src/wheel/course';
import { at, topAt, turnFor, ringSvg } from '../src/wheel/ring';
import { FIGS, joins, figSvg } from '../src/wheel/figures';
import { sigilPath } from '../src/deck/sigils';
import { finishSky, skyRank, SKY_RANKS } from '../src/wheel/state';
import { finish, learnOf, skyOf, pathXp, levelInfo, levelOf, levelAt, unitXp, type Result } from '../src/learn/state';
import type { Progress } from '../src/progress';

/** A source of chance that gives the same run for the same seed. */
const seeded = (seed: number): Rng => { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const ME: Me[] = [{ sun: null, todayLon: 273 }, { sun: 4, todayLon: 12 }, { sun: 11, todayLon: 359.9 }];
const names = SIGNS.map((s) => s.name), idx = (label: string) => names.indexOf(label);
const fresh = () => ({ v: 1, seen: [], lessons: {}, log: {}, days: [], cards: {}, tries: {}, badges: {} }) as unknown as Progress;
const round = (id: string | null, more: Partial<Result> = {}): Result => ({ id, kind: id === 'a1-7' || id === 'a2-8' || id === 'a3-8' ? 'boss' : id === 'a2-7' || id === 'a3-7' ? 'speed' : id ? 'lesson' : 'practice', right: 9, of: 10, run: 4, symbols: 0, cards: {}, ...more });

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
  } else if (x.t === 'teach') { expect(x.title.length, where).toBeGreaterThan(2); expect(x.text.length, where).toBeLessThan(330); if (x.art != null) expect(FIGS[x.art], where).toBeTruthy(); if (x.planet) expect(sigilPath(x.planet), where).toBeTruthy(); }
  else if (x.t === 'stars') expect(FIGS[x.sign], where).toBeTruthy();
  if (x.t === 'choice') { for (const o of x.opts) if (o.planet) expect(sigilPath(o.planet), where).toBeTruthy(); if (x.stars != null) expect(FIGS[x.stars], where).toBeTruthy(); if (x.quote) expect(x.quote.length, where).toBeLessThan(70); }
}

describe('the Wheel: the course', () => {
  it('has ten units, of which the first three are written, and 47 things to master', () => {
    expect(UNITS).toHaveLength(10); expect(UNITS[0].lessons).toHaveLength(7); expect(UNITS[1].lessons).toHaveLength(8); expect(UNITS[2].lessons).toHaveLength(8); expect(UNITS[3].lessons).toHaveLength(0); expect(ENDS).toHaveLength(10); expect(ENDS.slice(0, 3)).toEqual(['a1-7', 'a2-8', 'a3-8']);
    expect(new Set(LESSONS.map((l) => l.id)).size).toBe(LESSONS.length); expect(KINDS.reduce((n, k) => n + k.n, 0)).toBe(47);
    expect(new Set(UNITS[0].lessons.map((l) => l.lights)).size).toBe(7);
    // every lesson but the speed round lights its own part of the wheel
    expect(LIGHTS).toHaveLength(21); expect(new Set(LIGHTS.map((l) => l.lights)).size).toBe(21); expect(LESSONS.filter((l) => !l.lights).map((l) => l.id)).toEqual(['a2-7', 'a3-7']);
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
    const [speed, speed3] = LESSONS.filter((l) => l.kind === 'speed'); expect(speed.speed).toEqual({ secs: 60, signs: [0, 1, 2, 3, 4, 5] }); expect(speed.build(seeded(1), ME[0])).toEqual([]); expect(speed3.speed!.signs).toHaveLength(12);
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
    for (const l of LESSONS) { const w = finishSky(p, round(l.id), day); const u = ENDS.indexOf(l.id) + 1; if (!u) expect(w.units).toEqual([]); else { expect(w.units).toEqual([u]); expect(w.parts.some(([, n]) => n === unitXp(u))).toBe(true); if (u === 1) paid = w.xp; } }
    expect(skyOf(learnOf(p)).units).toEqual(['a1-7', 'a2-8', 'a3-8']); const again = finishSky(p, round('a1-7'), day); expect(again.units).toEqual([]); expect(again.xp).toBeLessThan(paid);
    expect(learnOf(p).units).toEqual([]);   // the tarot Path's own unit rewards are untouched
  });
  it('gives astrology its own ranks', () => {
    expect(SKY_RANKS.map((r) => r[1])).toEqual(['Stargazer', 'Skywatcher', 'Navigator', 'Chart reader', 'Astrologer']);
    expect(skyRank(0)[1]).toBe('Stargazer'); expect(skyRank(levelAt(3) - 1)[1]).toBe('Stargazer'); expect(skyRank(levelAt(3))[1]).toBe('Skywatcher'); expect(skyRank(levelAt(12) + 5000)[1]).toBe('Astrologer');
  });
});
