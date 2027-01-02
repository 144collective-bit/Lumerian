import { SIGNS } from '../src/correspondences';
import { describe, it, expect } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { UNITS, LESSONS, ENDS, SCORED, metalsMet, opsMet, stagesMet, stoneOf, prinsMet, qualsMet, metEls, mapOf, signsKnown, canPractise, buildPractice, type Ex, type Rng } from '../src/work/course';
import { ELS, FACTS, MADE, METAL, METALS, OPPOSITE, PRINCIPLES, PRINS, QUALITIES, QUALS, RING, OP, OPS, STAGE, STAGES, TEMPERS, TURNS, WEEK, elementOf, isMetal, isPrin, isOp, isStage, madeOf, nameOf, prinOf, turned } from '../src/work/facts';
import { OHUE, opPic, sixHtml, trumpHtml, workHtml, zoHtml, HUE, MHUE, QHUE, SHUE, eggPic, faceHtml, kinHtml, rowHtml, stonePic, vialHtml, burnSvg, cardsHtml, dropSvg, flaskPic, hexSvg, ladderHtml, mateHtml, metalPic, signPic, mixHtml, ringHtml, royalHtml, shades, signSvg, starSvg, trioHtml, turnHtml, unitFlask, wheelSmall, wheelSvg } from '../src/work/vessels';
import { nextFor, opens } from '../src/work/rooms';
import { finishWork } from '../src/work/state';
import { COURSES } from '../src/learn/ranks';
import { KEY, isKey } from '../src/work/keys';
import { WORK_LESSONS, QUESTS, learnOf, openDay, pathXp, questById, skyOf, treeOf, unitXp, workOf, type Result } from '../src/learn/state';
import { finishTree } from '../src/tree/state';
import { ENDS as TREE_ENDS, LESSONS as TREE_LESSONS } from '../src/tree/course';
import { ELEMENT_ARTICLES, PRINCIPLE_ARTICLES, WORK_ARTICLES } from '../src/guide/alchemy';
import { ELEMENT_LORE } from '../src/alchemy';
import { STAGE_GUIDES } from '../src/guide/alchemy-stages';
import { BODIES, type Element } from '../src/correspondences';
import type { Progress } from '../src/progress';

const seeded = (seed: number): Rng => { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const fresh = () => ({ v: 1, seen: [], lessons: {}, log: {}, days: [], cards: {}, tries: {}, badges: {} }) as unknown as Progress;
const round = (id: string | null, more: Partial<Result> = {}): Result => ({ id, kind: id === null ? 'practice' : ENDS.includes(id) ? 'boss' : 'lesson', right: 9, of: 10, run: 5, symbols: 0, cards: {}, ...more });
/** The first `n` lessons of the elements and what follows; the two rooms before them have tests of their own. */
const WHEEL = LESSONS.filter((l) => l.id.startsWith('w'));
const upTo = (n: number) => Object.fromEntries(WHEEL.slice(0, n).map((x) => [x.id, { n: 1, best: 1 }]));
const NOW = new Date(2026, 11, 26, 12);
const read = (f: string) => readFileSync(resolve(import.meta.dirname, '..', f), 'utf8');
const all = ELS.flatMap((e) => FACTS[e].scenes);

/** Checks that a step can be played, says something true, and has one right answer. */
function sound(x: Ex, where: string) {
  expect(JSON.stringify(x), where).not.toMatch(/undefined|NaN|—|null/);
  if (x.t === 'teach') { expect(x.title.length, where).toBeGreaterThan(2); expect(x.text.length, where).toBeLessThan(270); expect(!!x.fig || !!x.el || !!x.signs || !!x.draw || !!x.duo || !!x.mix || !!x.turn || !!x.temper || !!x.pr || !!x.burn || !!x.trio || !!x.royal || !!x.mt || !!x.ring || !!x.ladder || !!x.cards || !!x.egg || !!x.row || !!x.kin || !!x.face || !!x.op || !!x.zo || !!x.trump || !!x.six || !!x.key || !!x.still, where).toBe(true); return; }
  expect(x.why.length, where).toBeGreaterThan(8); expect(x.ask.length, where).toBeLessThan(80);
  if (x.t === 'match') { expect(new Set(x.metals).size, where).toBe(x.metals.length); expect(x.metals.length, where).toBeGreaterThan(1); for (const m of x.metals) expect(x.why, where).toContain(`${METAL[m].name} to ${METAL[m].planet}`); return; }
  if (x.t === 'choice') {
    if (x.op) { const K = OP[x.op], o = x.opts[x.a]; if (o.op) expect(o.op, where).toBe(x.op); if (o.zo) expect(o.zo, where).toBe(K.sign); if (x.quote) expect([...K.scenes, ...K.people], where).toContain(x.quote); if (/this card\?/.test(x.ask)) expect(x.art, where).toEqual({ trump: x.op });
      const s = x.ask.match(/^Which operation goes with (\w+)\?/); if (s) expect(K.sign, where).toBe(s[1]); const w = x.ask.match(/(?:happens in|goes with|What is) (\w+)( in a person)?\?$/); if (w && !s) expect(K.name.toLowerCase(), where).toBe(w[1]); }
    if (x.st) { const K = STAGE[x.st], o = x.opts[x.a]; if (o.st) expect(o.st, where).toBe(x.st); if (x.quote) expect(K.scenes, where).toContain(x.quote); if (o.m) expect(o.m, where).toBe(K.metal); if (/this card\?/.test(x.ask)) expect(x.art, where).toEqual({ face: x.st });
      const of = x.ask.match(/straight after (\w+)\?/); if (of) expect(STAGES[STAGES.indexOf(of[1] as 'black') + 1], where).toBe(x.st); const old = x.ask.match(/^Which colour is the (\w+)\?/); if (old) expect(K.latin.toLowerCase(), where).toBe(old[1]); const in_ = x.ask.match(/(?:in|with) the (\w+) stage\?/); if (in_ && !/share/.test(x.ask)) expect(in_[1], where).toBe(x.st); }
    if (x.mt) { const M = METAL[x.mt], o = x.opts[x.a]; if (o.m) expect(o.m, where).toBe(x.mt); if (o.orb) expect(o.orb, where).toBe(x.mt); if (x.quote) expect(M.people, where).toContain(x.quote); if (x.art && 'card' in x.art) expect(x.art.card, where).toBe(x.mt); if (x.art && 'orb' in x.art) expect(x.art.orb, where).toBe(x.mt);
      const day = x.ask.match(/goes with (\w+day)\?/); if (day) expect(M.day, where).toBe(day[1]); const of = x.ask.match(/^Which planet does (\w+) belong/); if (of) expect(M.name, where).toBe(of[1]); const who = x.ask.match(/^Which metal belongs to (.+)\?/); if (who) expect(M.planet, where).toBe(who[1]); }
    expect(x.opts[x.a], where).toBeTruthy(); expect(x.opts.length, where).toBeGreaterThan(/^(Hot or cold|Wet or dry)\?$/.test(x.ask) ? 1 : 2); expect(new Set(x.opts.map((o) => o.label)).size, `${where}: ${x.ask}`).toBe(x.opts.length);
    const right = x.opts[x.a], e = ELS.find((k) => k === x.sp);
    if (x.pr && isPrin(String(right.el))) { const P = PRINCIPLES[x.pr]; expect(right.el, where).toBe(x.pr); if (x.quote) { expect([...P.scenes, ...P.people], where).toContain(x.quote); expect(P[/strong here/.test(x.ask) ? 'people' : 'scenes'], where).toContain(x.quote); }
      const part = x.ask.match(/is the (soul|spirit|body) of/); if (part) expect(P.part.toLowerCase(), where).toBe(part[1]); const log = x.ask.match(/is the (flame|smoke|ash)\?/); if (log) expect(P.log.toLowerCase(), where).toBe(log[1]); const goes = x.ask.match(/goes with (\w+)\?/); if (goes) expect(P.els.map(nameOf), where).toContain(goes[1]); }
    else if (x.ask.startsWith('Which temperament')) { expect(right.label, where).toBe(TEMPERS[e!].name); expect(TEMPERS[e!].scenes, where).toContain(x.quote); }
    else if (right.q && x.quote) expect(QUALITIES[right.q].scenes, where).toContain(x.quote);
    else if (x.ask === 'Which change is this?') { const t = TURNS.find((y) => y.like === x.quote)!; expect(right.label, where).toBe(`${nameOf(t.from)} to ${nameOf(t.to)}`); }
    else if (x.quote && e) { expect(right.label, where).toBe(FACTS[e].name); expect([...FACTS[e].scenes, FACTS[e].need[0], `${FACTS[e].much}.`, `${FACTS[e].little}.`], where).toContain(x.quote); }
    if (x.pics) { expect(right.sign, where).toBe(e); expect(x.ask, where).toContain(nameOf(e!)); }
    if (x.art && 'sign' in x.art) expect(right.el, where).toBe(x.art.sign);
    const two = x.ask.match(/^Which two elements are (\w+)/); if (two) x.opts.forEach((o, i) => expect(o.label.split(' and ').every((k) => MADE[ELS.find((z) => nameOf(z) === k)!].includes(two[1] as never)), where).toBe(i === x.a));
    const sh = x.ask.match(/^What do (\w+) and (\w+) share/); if (sh) x.opts.forEach((o, i) => expect([sh[1], sh[2]].every((k) => MADE[ELS.find((z) => nameOf(z) === k)!].includes(o.q!)), where).toBe(i === x.a));
    if (x.ask === 'Which two have nothing in common?') x.opts.forEach((o, i) => { const [p, q] = o.label.split(' and ').map((k) => ELS.find((z) => nameOf(z) === k)!); expect(MADE[p].some((k) => MADE[q].includes(k)), where).toBe(i !== x.a); });
    const now = x.ask.match(/^(\w+) is (\w+) and (\w+)\. (\w+) becomes (\w+)\./); if (now) { const from = ELS.find((k) => nameOf(k) === now[1])!; expect(madeOf(from), where).toBe(`${now[2]} and ${now[3]}`); const left = [now[2], now[3]].filter((k) => k !== now[4].toLowerCase()); expect(right.el, where).toBe(elementOf(left[0] as never, now[5] as never)); }
    const op = x.ask.match(/opposite (\w+)/); if (op) { const from = ELS.find((k) => nameOf(k) === op[1])!; expect(right.el, where).toBe(OPPOSITE[from]); expect(x.opts.map((o) => o.label), where).not.toContain(op[1]); }
  } else if (x.t === 'tap') expect(x.ok === 'stone' || ELS.includes(x.ok), where).toBe(true);
  if (x.t === 'tap' && x.also) { const q = x.ask.match(/that is (\w+)$/)![1]; for (const k of ELS) expect([x.ok, x.also].includes(k), where).toBe(MADE[k].includes(q as never)); }
  if (x.t === 'pairs' && isKey(x.pairs[0].el)) { expect(new Set(x.pairs.map((p) => p.r)).size, where).toBe(4); for (const p of x.pairs) expect(KEY[p.el as 'rhythm'].does, where).toBe(p.r); }
  else if (x.t === 'pairs' && isOp(x.pairs[0].el)) { expect(new Set(x.pairs.map((p) => p.r)).size, where).toBe(4); for (const p of x.pairs) { const K = OP[p.el as 'fixation']; expect([K.plain, K.sign, K.us], where).toContain(p.r); } }
  else if (x.t === 'pairs' && isStage(x.pairs[0].el)) { expect(new Set(x.pairs.map((p) => p.r)).size, where).toBe(4); for (const p of x.pairs) { const K = STAGE[p.el as 'red']; expect([K.latin, K.does, K.card], where).toContain(p.r); } }
  else if (x.t === 'pairs' && isMetal(x.pairs[0].el)) { expect(new Set(x.pairs.map((p) => p.r)).size, where).toBe(4); for (const p of x.pairs) { const M = METAL[p.el as 'lead']; expect([M.us, M.day], where).toContain(p.r); } }
  else if (x.t === 'pairs' && isPrin(x.pairs[0].el)) { expect(new Set(x.pairs.map((p) => p.r)).size, where).toBe(3); expect(new Set(x.pairs.map((p) => p.el)).size, where).toBe(3); for (const p of x.pairs) { const P = PRINCIPLES[p.el as 'salt']; expect([P.log, P.part, P.us, P.does], where).toContain(p.r); } }
  else if (x.t === 'pairs') { expect(new Set(x.pairs.map((p) => p.r)).size, where).toBe(4); for (const p of x.pairs as { el: 'fire'; r: string }[]) expect(x.by === 'sign' ? [FACTS[p.el].name] : [FACTS[p.el].does, FACTS[p.el].us, TEMPERS[p.el].name, `${madeOf(p.el)[0].toUpperCase()}${madeOf(p.el).slice(1)}`], where).toContain(p.r); }
}

const unit = (id: string) => UNITS.find((u) => u.id === id)!;

describe('the Work: the course', () => {
  it('has fifteen units, eight of them written, and says how many lessons there are', () => {
    expect(UNITS.map((u) => u.id)).toEqual(['h1', 'h2', 'w1', 'w2', 'w3', 'w4', 'i1', 'w5', 'h7', 'i2', 'w6', 'w7', 'h9', 'h10', 'h11']); expect(unit('h1').lessons).toHaveLength(6); expect(unit('h2').lessons).toHaveLength(8); expect(unit('w1').lessons).toHaveLength(7); expect(unit('w2').lessons).toHaveLength(6); expect(unit('w3').lessons).toHaveLength(6); expect(unit('w4').lessons).toHaveLength(6); expect(unit('w5').lessons).toHaveLength(6); expect(unit('w6').lessons).toHaveLength(7); expect(LESSONS).toHaveLength(WORK_LESSONS);
    expect(new Set(LESSONS.map((l) => l.id)).size).toBe(LESSONS.length); expect(new Set(ENDS).size).toBe(15); expect(['h1', 'h2', 'w1', 'w2', 'w3', 'w4', 'w5', 'w6'].map((id) => ENDS[UNITS.indexOf(unit(id))])).toEqual(['h1-6', 'h2-8', 'w1-7', 'w2-6', 'w3-6', 'w4-6', 'w5-6', 'w6-7']);
    for (const u of UNITS) { expect(`${u.name}${u.line}${u.won ?? ''}`).not.toMatch(/—/); for (const h of u.hue) expect(h).toMatch(/^\d+,\d+,\d+$/); if (u.lessons.length) expect(u.won).toBeTruthy(); }
    for (const l of LESSONS) { expect(l.about.length).toBeGreaterThan(20); expect(`${l.title}${l.about}${l.lights}`).not.toMatch(/—/); }
  });
  it('makes sound lessons of a fair length, whatever the shuffle', () => {
    for (const l of LESSONS) for (let s = 1; s <= 120; s++) { const xs = l.build(seeded(s)); expect(xs.length, l.id).toBeGreaterThan(9); expect(xs.length, l.id).toBeLessThan(18); expect(xs.filter(SCORED).length, l.id).toBeGreaterThan(5); xs.forEach((x, i) => sound(x, `${l.id} #${i} seed ${s}`)); }
  }, 20000); // 52 lessons, 120 shuffles of each
  it('never asks the same question twice in one lesson', () => {
    for (const l of LESSONS) for (let s = 1; s <= 120; s++) { const seen = l.build(seeded(s)).filter(SCORED).map((x) => ('ask' in x ? `${x.ask}|${'quote' in x ? x.quote : ''}|${JSON.stringify('art' in x ? x.art : '')}|${x.t === 'pairs' ? x.pairs.map((p) => p.r).sort().join() : ''}${x.t === 'match' ? 'm' : ''}` : '')); expect(new Set(seen).size, `${l.id} seed ${s}`).toBe(seen.length); }
  });
  it('asks about an element only once it has been met, and about a sign only once it has been shown', () => {
    const met = new Set<string>(), signs = new Set<string>();
    for (const l of LESSONS) for (let s = 1; s <= 30; s++) { const m = new Set(met), g = new Set(signs); for (const x of l.build(seeded(s))) {
      if (x.t === 'teach') { if (x.el) m.add(x.el); if (/fifth element/.test(x.text)) m.add('spirit'); x.signs?.forEach((e) => g.add(e)); continue; }
      const sp = x.t === 'pairs' || x.t === 'match' ? undefined : x.sp; if (sp) expect(m.has(sp), `${l.id}: ${x.ask}`).toBe(true);
      if (x.t === 'choice' && (x.pics || (x.art && 'sign' in x.art))) expect(g.has(sp as never), `${l.id}: ${x.ask}`).toBe(true);
      if (x.t === 'pairs' && x.by === 'sign') expect(g.size, l.id).toBe(4);
    } if (s === 30) { m.forEach((e) => met.add(e)); g.forEach((e) => signs.add(e)); } }
  });
  it('opens one lesson at a time, and fills the wheel as they are finished', () => {
    expect(opens('h1-1', { done: {} })).toBe(true); expect(opens('w1-1', { done: {} })).toBe(false); expect(opens('w1-2', { done: {} })).toBe(false); expect(opens('w1-2', { done: upTo(1) })).toBe(true); expect(opens('nope', { done: {} })).toBe(false);
    expect(nextFor({ done: upTo(3) })!.id).toBe('w1-4'); expect(nextFor({ done: upTo(7) })!.id).toBe('w2-1'); expect(nextFor({ done: upTo(13) })!.id).toBe('w3-1'); expect(nextFor({ done: upTo(19) })!.id).toBe('w4-1'); expect(nextFor({ done: upTo(25) })!.id).toBe('w5-1'); expect(nextFor({ done: upTo(31) })!.id).toBe('w6-1'); expect(nextFor({ done: upTo(38) })!.id).toBe('h1-1'); expect([31, 32, 33, 34, 35, 36, 37, 38].map((n) => mapOf(upTo(n)).spread)).toEqual([0, 1, 2, 3, 4, 5, 6, 7]); expect(opsMet(upTo(34))).toEqual(['calcination', 'congelation', 'fixation']);
    expect(stoneOf(upTo(25))).toBeUndefined(); expect([26, 27, 28, 29, 30, 31].map((n) => mapOf(upTo(n)).stone)).toEqual(['raw', 'black', 'white', 'yellow', 'red', 'red']); expect(mapOf(upTo(30)).glows).toBe(false); expect(mapOf(upTo(31)).glows).toBe(true); expect(stagesMet(upTo(28))).toEqual(['black', 'white']);
    expect(mapOf(upTo(19)).metals).toBeUndefined(); expect(mapOf(upTo(20)).metals).toEqual([]); expect(mapOf(upTo(22)).metals).toEqual(['lead', 'tin', 'iron', 'copper']); expect(metalsMet(upTo(24))).toEqual(METALS); expect(mapOf(upTo(24)).gleam).toBe(false); expect(mapOf(upTo(25)).gleam).toBe(true);
    expect(mapOf({})).toMatchObject({ base: 'dark', tint: [], spirit: false }); expect(mapOf(upTo(1)).base).toBe('glass'); expect(mapOf(upTo(2)).tint).toEqual(['fire', 'water']); expect(mapOf(upTo(3)).tint).toEqual(ELS);
    expect(mapOf(upTo(5)).spirit).toBe(false); expect(mapOf(upTo(6)).spirit).toBe(true); expect(mapOf(upTo(7)).lit).toEqual(ELS); expect(mapOf(upTo(6)).lit).toBeUndefined();
    expect(mapOf(upTo(7)).quals).toEqual([]); expect(mapOf(upTo(8)).quals).toEqual(['hot', 'cold']); expect(qualsMet(upTo(9))).toEqual(QUALS); expect(mapOf(upTo(12)).bright).toBe(false); expect(mapOf(upTo(13)).bright).toBe(true);
    expect(mapOf(upTo(13)).prins).toBeUndefined(); expect(mapOf(upTo(14)).prins).toEqual([]); expect(mapOf(upTo(16)).prins).toEqual(['sulphur', 'mercury']); expect(prinsMet(upTo(17))).toEqual(PRINS); expect(mapOf(upTo(18)).one).toBe(false); expect(mapOf(upTo(19)).one).toBe(true);
    expect(signsKnown(upTo(3))).toBe(false); expect(signsKnown(upTo(4))).toBe(true); expect(metEls(upTo(6))).toHaveLength(5);
  });
  it('opens practice after three lessons, and keeps to what has been taught', () => {
    expect(canPractise(upTo(2))).toBe(false); expect(canPractise(upTo(3))).toBe(true);
    for (const n of [3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 35, 38]) for (let s = 1; s <= 120; s++) { const xs = buildPractice(upTo(n), {}, seeded(s)); expect(xs, `${n}/${s}`).toHaveLength(8); xs.forEach((x, i) => sound(x, `practice ${n} #${i} seed ${s}`));
      const text = JSON.stringify(xs); if (n < 4) expect(text).not.toMatch(/"pics":true|the sign of|"by":"sign"/); if (n < 5) expect(text).not.toMatch(/Too much|Too little|would help/); if (n < 6) expect(text).not.toMatch(/no vessel/);
      if (n < 8) expect(text).not.toMatch(/\b(hot|cold|wet|dry)\b/i); if (n < 9) expect(text).not.toMatch(/that is (wet|dry)|elements are (wet|dry)|Which quality/); if (n < 10) expect(text).not.toMatch(/made of|share\?|two qualities/); if (n < 11) expect(text).not.toMatch(/becomes|Which change/); if (n < 12) expect(text).not.toMatch(/temperament|mean today/);
      if (n < 14) expect(text).not.toMatch(/Sulphur|Mercury|Salt/); else if (n < 21) expect(text, `${n}/${s}`).toMatch(/Sulphur|Mercury|Salt/); const about = xs.flatMap((x) => (x.t === 'match' ? x.metals : x.t === 'choice' && x.mt ? [x.mt] : [])); about.forEach((m) => expect(metalsMet(upTo(n)), `${n}/${s}`).toContain(m)); xs.forEach((x) => { if (x.t === 'choice' && x.st) expect(stagesMet(upTo(n)), `${n}/${s}`).toContain(x.st); if (x.t === 'pairs' && isStage(x.pairs[0].el)) expect(n).toBeGreaterThan(29); }); if (n > 26) expect(xs.filter((x) => x.t === 'choice' && x.st)).toHaveLength(n > 31 ? 1 : 2); if (n > 20) expect(about.length, `${n}/${s}`).toBeGreaterThan(n > 31 ? 0 : 1); expect(xs.filter((x) => x.t === 'choice' && x.op)).toHaveLength(n > 31 ? 2 : 0); xs.forEach((x) => { if (x.t === 'choice' && x.op) expect(opsMet(upTo(n)), `${n}/${s}`).toContain(x.op); if (x.t === 'pairs' && isOp(x.pairs[0].el)) x.pairs.forEach((p) => expect(opsMet(upTo(n))).toContain(p.el)); }); if (n < 17) expect(text).not.toMatch(/the (soul|spirit|body) of|goes with|in a thing\?|"Soul"/); if (n < 18) expect(text).not.toMatch(/strong here|is (Sulphur|Mercury|Salt) in a person/);
      const q = xs.flatMap((x) => (x.t === 'choice' && x.quote ? [x.quote] : [])); expect(new Set(q).size, `${n}/${s}`).toBe(q.length); }
  });
  it('leads practice with what is known least', () => {
    const known = { 'el-fire': { b: 5 }, 'el-air': { b: 5 }, 'el-earth': { b: 5 }, 'el-water': { b: 0 } };
    for (let s = 1; s <= 40; s++) expect(buildPractice(upTo(3), known, seeded(s)).filter((x) => 'sp' in x && x.sp === 'water').length).toBeGreaterThan(1);
  });
  it('teaches each of the three principles before it asks about it', () => {
    const met = new Set<string>(); for (const l of unit('w3').lessons) for (let s = 1; s <= 40; s++) { const m = new Set(met); for (const x of l.build(seeded(s))) {
      if (x.t === 'teach') { for (const p of PRINS) if (x.burn === p || (x.pr === p && x.title === PRINCIPLES[p].name)) m.add(p); if (x.royal) m.add(`royal ${x.royal}`); if (/ in us$/.test(x.title)) m.add(`us ${x.pr}`); continue; }
      const why = `${l.id} seed ${s}: ${'ask' in x ? x.ask : ''}`; if (x.t !== 'pairs' && x.t !== 'match' && x.pr) expect(m.has(x.pr), why).toBe(true); if (x.t === 'choice') { if (/Red King|White Queen/.test(x.ask)) expect(m.has('royal mercury') && m.has('royal sulphur'), why).toBe(true); if (/wedding|joining King/.test(x.ask)) expect(m.has('royal wed'), why).toBe(true); if (/strong here|in a person\?$/.test(x.ask) && x.pr) expect(m.has(`us ${x.pr}`), why).toBe(true); }
    } if (s === 40) m.forEach((k) => met.add(k)); }
  });
  it('teaches each colour, its metal and its card before it asks about them', () => {
    const met = new Set<string>(); for (const l of unit('w5').lessons) for (let s = 1; s <= 60; s++) { const m = new Set(met); for (const x of l.build(seeded(s))) { const why = `${l.id} seed ${s}: ${'ask' in x ? x.ask : ''}`;
      if (x.t === 'teach') { if (x.egg && x.egg !== 'raw' && x.title === STAGE[x.egg].name) m.add(x.egg); if (x.kin) m.add(`kin ${x.kin}`); if (x.face) m.add(`face ${x.face}`); if (x.row) m.add(`row ${x.row}`); continue; }
      if (x.t === 'choice' && x.st) { if (/straight after|leave out/.test(x.ask)) expect(m.has('row name'), why).toBe(true); else if (/^Which colour is the/.test(x.ask)) expect(m.has('row latin'), why).toBe(true); else expect(m.has(x.st), why).toBe(true); if (x.opts[x.a].m) expect(m.has(`kin ${x.st}`), why).toBe(true); if (x.art && 'face' in x.art) expect(m.has(`face ${x.st}`), why).toBe(true); }
      if (x.t === 'pairs') { if (/its card/.test(x.ask)) for (const k of STAGES) expect(m.has(`face ${k}`), why).toBe(true); if (/what happens/.test(x.ask)) for (const k of STAGES) expect(m.has(k), why).toBe(true); }
    } if (s === 60) m.forEach((k) => met.add(k)); }
  });
  it('keeps to what was asked for: no birds, and nothing about what a colour is in a person', () => { for (const l of unit('w5').lessons) for (let s = 1; s <= 40; s++) expect(JSON.stringify(l.build(seeded(s))), l.id).not.toMatch(/\b(crow|raven|dove|swan|peacock|phoenix|bird|in us|in a person)\b/i); });
  it('teaches each operation, its sign and its card before it asks about them', () => {
    const met = new Set<string>(); for (const l of unit('w6').lessons) for (let s = 1; s <= 60; s++) { const m = new Set(met), asked: string[] = []; for (const x of l.build(seeded(s))) { const why = `${l.id} seed ${s}: ${'ask' in x ? x.ask : ''}`;
      if (x.t === 'teach') { if (x.op && x.title === OP[x.op].name) m.add(x.op); if (x.op && / in us$/.test(x.title)) m.add(`us ${x.op}`); if (x.zo) m.add(`sign ${x.zo}`); if (x.trump) m.add(`card ${x.trump}`); continue; }
      if (x.t === 'choice') { const id = `${x.ask}|${x.quote ?? ''}|${JSON.stringify(x.art ?? '')}`; expect(asked, why).not.toContain(id); asked.push(id); }
      if (x.t === 'choice' && x.op) { expect(m.has(x.op), why).toBe(true); if (/sign goes|goes with [A-Z]/.test(x.ask)) expect(m.has(`sign ${x.op}`), why).toBe(true); if (/in a person|in them/.test(x.ask)) expect(m.has(`us ${x.op}`), why).toBe(true); if (/this card/.test(x.ask)) expect(m.has(`card ${x.op}`), why).toBe(true); }
      if (x.t === 'pairs') for (const p of x.pairs) expect(m.has(p.el), why).toBe(true);
    } if (s === 60) m.forEach((k) => met.add(k)); }
  });
  it('gives each operation the sign and the card that the rest of the app gives it, in the order of the year', () => {
    OPS.forEach((k, i) => { const K = OP[k], S = SIGNS[i]; expect([K.at, K.sign, K.name, K.card, K.slug]).toEqual([i, S.name, S.process, S.card.title, S.card.slug]); expect([K.scenes.length, K.people.length]).toEqual([3, 2]); expect(existsSync(resolve(import.meta.dirname, `../public/ops/${k}.webp`))).toBe(true); for (const s of [...K.scenes, ...K.people]) expect(s).not.toMatch(/\b(burned to ash|calcin|congeal|sets\b|fixed|dissolv|digest|distil)/i); });
    for (const k of ['name', 'plain', 'does', 'line', 'us', 'signWhy', 'cardWhy'] as const) expect(new Set(OPS.map((x) => OP[x][k])).size, k).toBe(6);
  });
  it('teaches each metal, its card and what it is in us before it asks about them', () => {
    const met = new Set<string>(); for (const l of unit('w4').lessons) for (let s = 1; s <= 60; s++) { const m = new Set(met); for (const x of l.build(seeded(s))) { const why = `${l.id} seed ${s}: ${'ask' in x ? x.ask : ''}`;
      if (x.t === 'teach') { if (x.mt && x.title === METAL[x.mt].name) m.add(x.mt); if (x.mt && / in us$/.test(x.title)) m.add(`us ${x.mt}`); x.cards?.forEach((k) => m.add(`card ${k}`)); if (/^Now try/.test(x.title)) { m.add('gold'); m.add('silver'); } continue; }
      if (x.t === 'match') x.metals.forEach((k) => expect(m.has(k), why).toBe(true)); if (x.t === 'choice' && x.mt) { if (x.ask !== 'Which metal stood one step below gold?') expect(m.has(x.mt), why).toBe(true); if (/in a person\?|at work in them/.test(x.ask)) expect(m.has(`us ${x.mt}`), why).toBe(true); if (/this card/.test(x.ask)) expect(m.has(`card ${x.mt}`), why).toBe(true); } if (x.t === 'pairs') x.pairs.forEach((p) => expect(m.has(`us ${p.el}`), why).toBe(true));
    } if (s === 60) m.forEach((k) => met.add(k)); }
  });
  it('teaches each quality, change and temperament before it asks about it', () => {
    const met = new Set<string>(); for (const l of unit('w2').lessons) for (let s = 1; s <= 40; s++) { const m = new Set(met); for (const x of l.build(seeded(s))) {
      if (x.t === 'teach') { if (QUALS.some((q) => QUALITIES[q].name === x.title)) m.add(x.title); if (x.mix) m.add(`mix ${x.mix}`); if (x.turn) m.add(`turn ${x.turn.from}`); if (x.temper) m.add(`temper ${x.temper}`); continue; }
      const why = `${l.id} seed ${s}: ${'ask' in x ? x.ask : ''}`; if (x.t === 'choice') { const q = x.opts[x.a].q; if (q) expect(m.has(QUALITIES[q].name), why).toBe(true); if (/made of|^Which element is/.test(x.ask) && x.sp) expect(m.has(`mix ${x.sp}`), why).toBe(true);
        if (x.ask === 'Which change is this?') expect(m.has(`turn ${TURNS.find((t) => t.like === x.quote)!.from}`), why).toBe(true); if (/temperament is this|mean today|made a person/.test(x.ask)) expect(m.has(`temper ${x.sp}`), why).toBe(true); }
    } if (s === 40) m.forEach((k) => met.add(k)); }
  });
});

describe('the Work: the facts and the drawings', () => {
  it('tells the elements apart, and agrees with the guide', () => {
    for (const k of ['does', 'us', 'much', 'little', 'line', 'sign'] as const) expect(new Set(ELS.map((e) => FACTS[e][k])).size).toBe(4);
    expect(new Set(all).size).toBe(12); for (const e of ELS) { expect(OPPOSITE[OPPOSITE[e]]).toBe(e); expect(FACTS[e].scenes).toHaveLength(3); for (const t of [...FACTS[e].scenes, FACTS[e].need[0]]) expect(t.toLowerCase()).not.toContain(FACTS[e].name.toLowerCase()); }
    for (const e of [...ELS, 'spirit'] as const) expect(ELEMENT_ARTICLES.some((a) => a.id === e), e).toBe(true);
  });
  it('makes the elements out of the qualities as the guide does, and turns them the same way', () => {
    for (const e of ELS) { const L = ELEMENT_LORE[nameOf(e) as Element]; expect(MADE[e]).toEqual([L.hot ? 'hot' : 'cold', L.wet ? 'wet' : 'dry']); expect(TEMPERS[e].name).toBe(L.temperament); expect(TEMPERS[e].humour).toBe(L.humour); for (const q of MADE[e]) { expect(QUALITIES[q].els).toContain(e); expect(turned(turned(e, q), QUALITIES[q].other)).toBe(e); } expect(MADE[e].some((q) => MADE[OPPOSITE[e]].includes(q))).toBe(false); }
    TURNS.forEach((t, i) => { expect(turned(t.from, t.q)).toBe(t.to); expect(t.to).toBe(TURNS[(i + 1) % 4].from); });
    for (const q of QUALS) { expect(QUALITIES[QUALITIES[q].other].other).toBe(q); expect(QUALITIES[q].scenes).toHaveLength(3); for (const s of QUALITIES[q].scenes) expect(s).not.toMatch(/\b(hot|cold|wet|dry|heat)\b/i); }
    for (const e of ELS) for (const s of TEMPERS[e].scenes) expect(s).toMatch(/They /);
  });
  it('tells the three principles apart, and gives them to the elements as the guide does', () => {
    for (const k of ['name', 'part', 'does', 'line', 'log', 'us', 'inUs'] as const) expect(new Set(PRINS.map((p) => PRINCIPLES[p][k])).size, k).toBe(3);
    expect(ELS.map(prinOf)).toEqual(['sulphur', 'mercury', 'mercury', 'salt']); const guide = read('src/guide/index.ts');
    for (const e of ELS) expect(guide).toContain(`${nameOf(e)}: ['${PRINCIPLES[prinOf(e)].name}, the ${PRINCIPLES[prinOf(e)].part.toLowerCase()}'`);
    for (const p of PRINS) { expect(PRINCIPLE_ARTICLES.find((a) => a.id === p)!.kicker).toMatch(new RegExp(`^The ${PRINCIPLES[p].part.toLowerCase()}`)); expect(PRINCIPLES[p].scenes).toHaveLength(3); expect(PRINCIPLES[p].people).toHaveLength(2); for (const s of PRINCIPLES[p].people) expect(s).toMatch(/They /); for (const s of [...PRINCIPLES[p].scenes, ...PRINCIPLES[p].people]) expect(s).not.toMatch(/sulphur|mercury|salt|flame is|smoke|\bash\b/i); }
  });
  it('gives each metal the planet, the day and the card that the rest of the app gives it', () => {
    for (const k of ['name', 'planet', 'orb', 'line', 'why', 'bond', 'us', 'inUs', 'day', 'card', 'slug'] as const) expect(new Set(METALS.map((m) => METAL[m][k])).size, k).toBe(7); expect(new Set(RING)).toEqual(new Set(METALS));
    for (const m of METALS) { const M = METAL[m], b = BODIES[M.planet.replace('the ', '').toLowerCase() as 'sun']; expect([b.metal, b.day, b.card!.title], m).toEqual([M.name, M.day, M.card]); expect(M.slug).toBe(b.card!.slug); expect(existsSync(resolve(import.meta.dirname, `../public/metals/${m}.webp`))).toBe(true); expect(existsSync(resolve(import.meta.dirname, `../public/tarot/${M.slug}.webp`))).toBe(true); expect(PRINCIPLE_ARTICLES.some((a) => a.id === m), m).toBe(true); expect(M.people).toHaveLength(2); for (const s of M.people) { expect(s).toMatch(/They /); expect(s).not.toMatch(/\b(lead|tin|iron|copper|silver|gold)\b/i); } }
    expect(WEEK.map((m) => METAL[m].day)).toEqual(['Saturday', 'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday']);
  });
  it('gives each colour the card and the metal that the guide gives it', () => {
    for (const k of ['name', 'latin', 'ing', 'does', 'line', 'card', 'slug'] as const) expect(new Set(STAGES.map((x) => STAGE[x][k])).size, k).toBe(4);
    for (const k of STAGES) { const K = STAGE[k], a = WORK_ARTICLES.find((x) => x.id === K.latin.toLowerCase())!; expect(a.title).toBe(`${K.latin}, ${K.ing[0].toLowerCase()}${K.ing.slice(1)}`); expect(a.see, k).toContain(`tarot/majors/${K.slug}`); if (K.metal) expect(a.see, k).toContain(`alchemy/metals/${K.metal}`); else expect(a.see!.some((s) => s.startsWith('alchemy/metals/'))).toBe(false); expect(K.scenes).toHaveLength(3); for (const s of K.scenes) expect(s).not.toMatch(/\b(black|white|yellow|red|blacken|whiten)\b/i); for (const f of [`${k}`, `stone-${k}`]) expect(existsSync(resolve(import.meta.dirname, `../public/stages/${f}.webp`))).toBe(true); }
  });
  it('draws from shared paints that are all on the page', () => {
    const defs = shades(), ids = new Set([...defs.matchAll(/id="([^"]+)"/g)].map((m) => m[1])), pics = [...ELS.flatMap((e) => [signSvg(e), flaskPic(e), flaskPic(e, 'glass')]), flaskPic('spirit'), hexSvg(), starSvg(), ...UNITS.map((u) => unitFlask(u.id, 0.5)), wheelSvg({ base: 'lit', spirit: true, names: 'all', signs: 'all', press: true, label: 'x' }), wheelSvg({ base: 'tint', hot: ['metals', 'stone'], label: 'x' }), wheelSmall({ base: 'dark', lit: ['fire'], quals: QUALS }), wheelSvg({ base: 'lit', quals: QUALS, bright: true, words: true, label: 'x' }), ...QUALS.map(dropSvg), ...ELS.map(mixHtml), ...TURNS.map((t) => turnHtml(t.from, t.to, t.q)), ...PRINS.map((p) => flaskPic(p)), ...(['all', ...PRINS] as const).map(burnSvg), ...(['sulphur', 'mercury', 'wed'] as const).map(royalHtml), trioHtml('name'), trioHtml('part'), ladderHtml(), cardsHtml(METALS), rowHtml('name'), rowHtml('latin'), sixHtml(), ...OPS.flatMap((k) => [workHtml(k), zoHtml(k), trumpHtml(k), opPic(k)]), wheelSvg({ base: 'lit', spread: 7, label: 'x' }), vialHtml('raw'), ...STAGES.flatMap((k) => [vialHtml(k), kinHtml(k), faceHtml(k), eggPic(k), stonePic(k)]), wheelSmall({ stone: 'red', glows: true }), wheelSvg({ stone: 'raw', label: 'x' }), ...METALS.map(metalPic), ...METALS.map(mateHtml), ringHtml('planet', true), ringHtml('day'), ringHtml('metal'), wheelSmall({ metals: METALS, gleam: true }), wheelSvg({ metals: ['tin'], label: 'x' }), wheelSmall({ prins: PRINS, one: true }), wheelSvg({ prins: ['salt'], spirit: true, label: 'x' })].join('');
    const own = new Set([...pics.matchAll(/id="([^"]+)"/g)].map((m) => m[1])); for (const m of (defs + pics).matchAll(/(?:url\(#|href="#)([^)"]+)/g)) expect(ids.has(m[1]) || own.has(m[1]), m[1]).toBe(true);
    expect(pics).not.toMatch(/undefined|NaN/);
  });
  it('lets every vessel be pressed and named, and the centre too', () => {
    const s = wheelSvg({ base: 'glass', press: true, label: 'Your wheel' }); expect([...s.matchAll(/role="button"/g)]).toHaveLength(5); expect([...s.matchAll(/tabindex="0"/g)]).toHaveLength(5); for (const e of [...ELS, 'stone']) expect(s).toContain(`data-el="${e}"`);
    expect(wheelSvg({ base: 'glass', label: 'x' })).not.toContain('role="button"');
  });
  it('has no gold but the metal itself and the light of the Master, and holds still for those who ask', () => {
    const MASTER = /\[data-level="Master"\] \{ --ac: [\d, ]+; --ac2: [\d, ]+; \}/g; expect(read('src/work/temple.css').match(MASTER)).toHaveLength(1);
    const css = ['work.css', 'glass.css', 'door.css', 'temple.css'].map((f) => read(`src/work/${f}`)).join('\n').replace(MASTER, '') + shades().replace(/<radialGradient id="wk-mt-gold".*?<\/radialGradient>/, '') + [...Object.values(HUE), ...Object.values(QHUE), ...Object.values(MHUE), ...Object.values(SHUE), ...Object.values(OHUE)].join(' ; ') + UNITS.flatMap((u) => u.hue).join(' ; ');
    const gold = (r: number, g: number, b: number) => r > 170 && g > 130 && g < r - 12 && b < g - 45;
    for (const m of css.matchAll(/(\d{1,3}), ?(\d{1,3}), ?(\d{1,3})/g)) expect(gold(+m[1], +m[2], +m[3]), m[0]).toBe(false);
    for (const m of css.matchAll(/#([0-9a-f]{6})\b/gi)) expect(gold(...([0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16)) as [number, number, number])), m[0]).toBe(false);
    for (const f of ['glass.css', 'temple.css']) expect(read(`src/work/${f}`)).toContain('prefers-reduced-motion');
  });
});

describe('the Work: what is kept', () => {
  it('keeps its experience apart from the other courses', () => {
    const p = fresh(); finishTree(p, round('t1-1'), NOW); const before = learnOf(p); finishWork(p, round('w1-1'), NOW); const l = learnOf(p);
    expect(workOf(l).done['w1-1'].n).toBe(1); expect(workOf(l).xp).toBeGreaterThan(0); expect(treeOf(l).xp).toBe(treeOf(before).xp); expect(l.xp).toBe(workOf(l).xp + treeOf(l).xp); expect(pathXp(l)).toBe(0); expect(skyOf(l).xp).toBe(0); expect(Object.keys(l.done)).toHaveLength(0);
  });
  it('records what is known, and pays for a unit once', () => {
    const p = fresh(); for (const l of LESSONS) finishWork(p, round(l.id, { cards: { 'el-fire': true } }), NOW); const s = workOf(learnOf(p));
    expect(s.units).toEqual(['h1-6', 'h2-8', 'w1-7', 'w2-6', 'w3-6', 'w4-6', 'w5-6', 'w6-7']); expect(s.known['el-fire'].b).toBeGreaterThan(0); const again = finishWork(p, round('w1-7'), NOW); expect(again.units).toEqual([]); expect(unitXp(1)).toBe(15);
  });
  it('keeps what a newer version of the app has added', () => {
    const p = fresh() as Progress & { learn: unknown }; p.learn = { xp: 10, done: {}, cards: {}, units: [], future: { xp: 10 } } as never;
    expect((learnOf(p) as unknown as { future: { xp: number } }).future.xp).toBe(10);
  });
  it('counts a quality that was got right, for the day and for its light', () => {
    const p = fresh(); finishWork(p, round('w1-1'), NOW); finishWork(p, round('w2-1', { cards: { 'ql-hot': false, 'ql-cold': true } }), NOW); const l = learnOf(p); expect(workOf(l).known['ql-hot'].b).toBe(1); expect(l.day.work).toBe(1);
    for (const x of WHEEL[7].build(seeded(4)).filter(SCORED)) if (x.t === 'choice' && x.opts.some((o) => o.q)) expect(x.ql).toBe(x.opts[x.a].q);
  });
  it('names a finished chapter, as its number has moved, and leaves the other courses as they were', () => {
    const p = fresh(); for (const l of LESSONS.filter((x) => x.id.startsWith('w1') && x.id !== 'w1-7')) finishWork(p, round(l.id), NOW);
    expect(finishWork(p, round('w1-7'), NOW).parts).toContainEqual(['The four elements finished', unitXp(3)]);
    const t = fresh(); for (const l of TREE_LESSONS.slice(0, TREE_LESSONS.findIndex((x) => x.id === TREE_ENDS[0]))) finishTree(t, round(l.id), NOW); expect(finishTree(t, round(TREE_ENDS[0]), NOW).parts).toContainEqual(['Unit 1 finished', unitXp(1)]);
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
  it('is in the app: a button on the front page, and a way back', () => {
    expect(existsSync(resolve(import.meta.dirname, '../hermetics-temple.html'))).toBe(true); expect(read('hermetics.html')).toContain('href="hermetics-temple.html"'); expect(read('hermetics-temple.html')).toContain('href="hermetics.html"');
    expect(read('hermetics-temple.html')).toMatch(/class="rooms-b"/); for (const t of ['practice', 'elements', 'rewards']) expect(read('src/work/temple.ts')).toContain(`page('${t}'`);
  });
  it('puts each stage of the front page in its own vessel, in the order the Work goes', () => {
    expect(STAGES.map((k) => STAGE[k].latin.toLowerCase())).toEqual(STAGE_GUIDES.map((s) => s.id));
    for (const m of METALS) expect(existsSync(resolve(import.meta.dirname, `../public/metals/${m}.webp`))).toBe(true);
  });
  it('has every picture of the old stone, and wakes only the quarters it is told to', () => {
    const have = (f: string) => existsSync(resolve(import.meta.dirname, `../public/${f}`)), sw = readFileSync(resolve(import.meta.dirname, '../public/sw.js'), 'utf8');
    const s = wheelSvg({ base: 'dark', lit: ['fire'], tint: ['air'], metals: METALS, live: true, label: 'x' }), small = wheelSmall({ base: 'lit', metals: METALS });
    for (const m of (s + small + wheelSvg({ base: 'lit', live: true, label: 'x' })).matchAll(/href="(wheel\/[^"]+)"/g)) { expect(have(m[1]), m[1]).toBe(true); if (!m[1].includes('-live')) expect(sw).toContain(`'${m[1].slice(6, -5)}'`); }
    expect([...s.matchAll(/class="w-in"/g)]).toHaveLength(2); expect([...s.matchAll(/-live\.webp/g)].length).toBe(2); expect(wheelSvg({ base: 'lit', label: 'x' })).not.toContain('-live'); expect(small).not.toContain('-live');
    // nothing gives a sleeping quarter away
    expect(wheelSvg({ base: 'dark', label: 'x' })).not.toMatch(/lit\.webp|w-sign/); expect(read('src/work/glass.css')).toMatch(/reduce\) \{ \.w-move \{ display: none; \}/);
  });
  it('has a picture of every bottle, still and moving, and keeps the still ones for offline', () => {
    const have = (f: string) => existsSync(resolve(import.meta.dirname, `../public/${f}`)), sw = readFileSync(resolve(import.meta.dirname, '../public/sw.js'), 'utf8'), subs = [...ELS, 'spirit', ...PRINS] as const;
    for (const k of subs) { for (const f of [`flasks/${k}.webp`, `flasks/${k}-live.webp`]) expect(have(f), f).toBe(true); expect(flaskPic(k, 'lit', true)).toContain(`flasks/${k}-live.webp`); expect(flaskPic(k)).not.toContain('-live'); }
    for (const k of STAGES) for (const f of [`stages/${k}.webp`, `stages/${k}-live.webp`, `stages/stone-${k}.webp`]) expect(have(f), f).toBe(true);
    expect(have('flasks/empty.webp')).toBe(true); expect(flaskPic('fire', 'glass', true)).toBe(flaskPic('water', 'glass'));
    expect(flaskPic('fire', 'lit', true)).toContain('prefers-reduced-motion: no-preference');
    const kept = sw.match(/\[('fire'[^\]]*)\]\.map\(\(x\) => `flasks/)![1].replace(/'/g, '').split(', '); expect([...kept].sort()).toEqual([...subs, 'empty'].sort());
  });  it('every element, principle and metal has its sign as a solid thing, kept for when there is no line, and only the metals keep still', () => {
    const have = (f: string) => existsSync(resolve(import.meta.dirname, `../public/${f}`)), sw = readFileSync(resolve(import.meta.dirname, '../public/sw.js'), 'utf8');
    const keep = sw.slice(sw.indexOf("'aether'") - 40, sw.indexOf('`signs/'));
    for (const k of [...ELS, 'aether' as const, ...PRINS]) { for (const f of [`signs/${k}.webp`, `signs/${k}-live.webp`]) expect(have(f), f).toBe(true); expect(signPic(k)).toContain(`signs/${k}-live.webp`); expect(keep).toContain(`'${k}'`); }
    for (const k of [...ELS, 'aether', ...PRINS, ...METALS]) expect(have(`signs/big/${k}.webp`), `big ${k}`).toBe(true); // for the head of its own page
    for (const m of METALS) { expect(have(`signs/${m}.webp`), m).toBe(true); expect(signPic(m)).not.toContain('-live'); expect(keep).toContain(`'${m}'`); }
  });

  it('uses no name on the front page that another page has given a meaning', () => { expect(read('src/deck/elements.ts')).not.toMatch(/class="portal stage"/); });
});
