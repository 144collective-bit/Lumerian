import { describe, it, expect } from 'vitest';
import { LESSONS, LORE, UNITS, ACT_ONE, ACT_TWO, ACT_THREE, TRUMPS, APART, CROSSED, FORTY, MYTHS, TALES, READINGS, SAY, NUMBERS, SUITS, OFF_PATTERN, WANDS, CUPS, SWORDS, PENTACLES, COURT, CLUES, STORY, isOpen, nextLesson, canJump } from '../src/learn/course';
import { buildLesson, buildPractice, buildCrossed, buildDay, buildCard, oddOne, quick, quickTurned, again, needPractice, SCORED, type Exercise } from '../src/learn/make';
import { finish, learnOf, levelAt, levelOf, rankOf, practise, stageOf, fading, openDay, questById, QUESTS, crossing, SUIT_UNITS, type Result } from '../src/learn/state';
import { SIDE, WHEELS, buildSide, sideOpen } from '../src/learn/side';
import { TURNS, WAYS, turnedOf, TURNED_READING } from '../src/learn/turned';
import { cardInfo } from '../src/cards';
import { HEARTS, PLACES, SEATS, TABLE_READING, TALKS } from '../src/learn/table';
import { UNIT_ENDS, unitXp } from '../src/learn/state';
import { apartEnough, coinWord } from '../src/learn/make';
import { deal, journalText, stock } from '../src/learn/deal';
import { SAY_ALL } from '../src/learn/course';
import { SPREADS } from '../src/spreads';
import { DECK } from '../src/correspondences';
import { loadProgress, type Progress } from '../src/progress';

const slugs = new Set(DECK.map((c) => c.slug));
const seeded = (n: number) => () => { n = (n * 1664525 + 1013904223) >>> 0; return n / 4294967296; };
const fresh = (): Progress => ({ v: 1, seen: [], lessons: {}, log: {}, days: [], cards: {}, tries: {}, badges: {} });
const round = (o: Partial<Result> = {}): Result => ({ id: 'u1-1', kind: 'lesson', right: 5, of: 6, run: 3, symbols: 0, cards: {}, ...o });
const day = (d: number, h = 12) => new Date(2026, 11, d, h);

function sound(x: Exercise) {
  for (const c of x.cards) expect(slugs.has(c), c).toBe(true);
  if (x.t === 'choice') {
    expect(x.a).toBeGreaterThanOrEqual(0); expect(x.a).toBeLessThan(x.opts.length); expect(x.why.length).toBeGreaterThan(5);
    expect(new Set(x.opts.map((o) => o.label + (o.img ?? ''))).size, x.ask).toBe(x.opts.length);
    for (const o of x.opts) if (o.img) expect(slugs.has(o.img)).toBe(true);
  }
  if (x.t === 'turn') { expect(x.quote).toBe(x.rev ? TURNS[x.slug].rev : TURNS[x.slug].up); expect(x.why.length).toBeGreaterThan(5); }
  if (x.t === 'sort') { expect(new Set(x.items.map((i) => i.label)).size).toBe(x.items.length); x.bins.forEach((_, k) => expect(x.items.some((i) => i.bin === k)).toBe(true)); for (const i of x.items) { expect(i.bin).toBeGreaterThanOrEqual(0); if (!i.img) expect(cardInfo(x.bins[i.bin].img!).upright.toLowerCase()).toContain(i.label.toLowerCase()); } }
  if (x.t === 'light' || x.t === 'cut') { expect(new Set(x.words).size).toBe(x.t === 'light' ? 6 : 5); expect(x.mine).toHaveLength(3); for (const w of x.mine) expect(x.words).toContain(w); }
  if (x.t === 'coins') { expect(new Set(x.slugs).size).toBe(4); expect(new Set(x.slugs.map(coinWord)).size).toBe(4); }
  if (x.t === 'who') { expect(x.opts).toHaveLength(4); expect(new Set(x.opts.map((o) => o.img)).size).toBe(4); expect(x.opts[x.a].img).toBe(x.slug); expect(x.clues).toHaveLength(3); }
  if (x.t === 'symbol') expect(LORE[x.slug].symbols).toContain(x.sym);
  if (x.t === 'pairs') expect(new Set(x.pairs.map((p) => p[1])).size).toBe(x.pairs.length);
  if (x.t === 'walk') { expect(new Set(x.slugs).size).toBe(x.slugs.length); expect(x.slugs).not.toEqual([...x.slugs].sort()); for (const c of x.slugs) expect(STORY[c], c).toBeTruthy(); }
  if (x.t === 'order') { expect(new Set(x.slugs).size).toBe(4); expect(x.slugs).not.toEqual([...x.slugs].sort()); }
}

describe('the course', () => {
  it('has twelve units, all of them written, with unique lessons', () => {
    expect(UNITS).toHaveLength(12);
    expect(UNITS.filter((u) => u.lessons.length).map((u) => u.id)).toEqual(['u1', 'u2', 'u3', 'u4', 'u5', 'u6', 'u7', 'u8', 'u9', 'u10', 'u11', 'u12']);
    expect(new Set(LESSONS.map((l) => l.id)).size).toBe(LESSONS.length);
    for (const u of UNITS) expect(slugs.has(u.sky)).toBe(true);
  });
  it('builds sound rounds however the cards fall', () => {
    for (let s = 1; s <= 60; s++) for (const l of LESSONS) if (l.kind !== 'speed' && l.kind !== 'own') {
      const xs = buildLesson(l, seeded(s * 7919)); expect(xs.filter(SCORED).length, l.id).toBeGreaterThanOrEqual(4); xs.forEach(sound); xs.map((x) => again(x, seeded(s))).forEach(sound);
    }
  }, 20000);
  it('meets all twenty-two trumps then the four suits and the court, in order, and never asks after one still to come', () => {
    expect(LESSONS.flatMap((l) => l.meet ?? [])).toEqual([...TRUMPS, ...WANDS, ...CUPS, ...SWORDS, ...PENTACLES, ...COURT]); expect(TRUMPS).toHaveLength(22);
    const met = new Set<string>();
    for (const l of LESSONS) {
      l.meet?.forEach((c) => met.add(c)); if (l.id.startsWith('u1-') || l.kind === 'speed' || l.kind === 'own') continue;
      for (let s = 1; s <= 40; s++) for (const x of buildLesson(l, seeded(s * 311))) { for (const c of x.cards) expect(met.has(c), `${l.id} ${c}`).toBe(true); if (x.t === 'choice' && x.game === 'apart') for (const o of x.opts) expect(met.has(o.img!), `${l.id} ${o.img}`).toBe(true); }
    }
  });
  it('plays every game in the new units', () => {
    const games = new Set<string>(LESSONS.filter((l) => /^u[34]/.test(l.id) && l.kind !== 'speed').flatMap((l) => Array.from({ length: 10 }, (_, s) => buildLesson(l, seeded(s + 1))).flat()).map((x) => (x.t === 'choice' ? x.game ?? 'choice' : x.t)));
    for (const g of ['apart', 'myth', 'tale', 'order', 'pairs', 'symbol', 'swipe', 'spread']) expect(games.has(g), g).toBe(true);
    for (const x of APART) { expect(x.pair[0] < x.pair[1]).toBe(true); expect(x.says[0]).not.toBe(x.says[1]); x.pair.forEach((c) => expect(LORE[c]).toBeTruthy()); }
    for (const x of TALES) { expect(new Set([x.right, ...x.wrong, ...x.before]).size).toBe(3 + x.before.length); for (const c of [...x.before, ...x.wrong]) expect(TRUMPS).toContain(c); }
    expect(TALES.map((x) => x.right)).toEqual([...ACT_TWO, ...ACT_THREE]);
    for (const c of ['major-13', 'major-15', 'major-16']) { const m = MYTHS.filter((x) => x.slug === c); expect(m.some((x) => x.so)).toBe(true); expect(m.some((x) => !x.so)).toBe(true); }
  });
  it('only glimpses the number cards: nothing in unit five is counted as met', () => {
    const u = UNITS[4]; expect(u.lessons.every((l) => l.glimpse)).toBe(true);
    for (const l of u.lessons) for (let s = 1; s <= 30; s++) for (const x of buildLesson(l, seeded(s * 97))) expect(x.cards, l.id).toEqual([]);
  });
  it('builds only cards that keep to the pattern, each with one answer', () => {
    expect(NUMBERS).toHaveLength(10); expect(new Set(NUMBERS.map((n) => n.idea)).size).toBe(10); expect(new Set(SUITS.map((s) => s.where)).size).toBe(4);
    for (let n = 1; n <= 10; n++) for (let s = 1; s <= 20; s++) { const x = buildCard(n, seeded(s * 13)); if (x.t !== 'build') throw new Error(x.t); expect(slugs.has(x.slug)).toBe(true); expect(OFF_PATTERN).not.toContain(x.slug); expect(x.slug).toBe(`${x.suit}-${String(n).padStart(2, '0')}`); expect(x.why.length).toBeLessThan(125); }
  });
  it('has exactly one odd one out', () => {
    for (let s = 1; s <= 200; s++) for (const by of ['suit', 'number'] as const) {
      const x = oddOne(seeded(s * 31), by); sound(x); if (x.t !== 'choice') throw new Error(x.t);
      const part = (o: { img?: string }, i: number) => o.img!.split('-')[i], rest = x.opts.filter((_, i) => i !== x.a), k = by === 'suit' ? 0 : 1;
      expect(new Set(rest.map((o) => part(o, k))).size).toBe(1); expect(part(x.opts[x.a], k)).not.toBe(part(rest[0], k)); expect(new Set(x.opts.map((o) => part(o, 1 - k))).size).toBe(4);
    }
  });
  it('walks each suit: six on the road, then all ten', () => {
    const walk = (id: string) => buildLesson(LESSONS.find((l) => l.id === id)!, seeded(8)).filter((x) => x.t === 'walk').map((x) => x.cards);
    expect(walk('u6-4')).toEqual([WANDS.slice(0, 6)]); expect(walk('u6-8')).toEqual([WANDS]); expect(walk('u7-4')).toEqual([CUPS.slice(0, 6)]); expect(walk('u7-8')).toEqual([CUPS]); expect(walk('u8-4')).toEqual([SWORDS.slice(0, 6)]); expect(walk('u8-8')).toEqual([SWORDS]); expect(walk('u9-4')).toEqual([PENTACLES.slice(0, 6)]); expect(walk('u9-8')).toEqual([PENTACLES]); expect(Object.keys(STORY).sort()).toEqual([...CUPS, ...PENTACLES, ...SWORDS, ...WANDS]);
    for (let s = 1; s <= 40; s++) for (const l of [...UNITS[5].lessons, ...UNITS[6].lessons, ...UNITS[7].lessons, ...UNITS[8].lessons]) if (l.kind !== 'speed') for (const x of buildLesson(l, seeded(s * 53))) if (x.t === 'choice') for (const o of x.opts) if (o.img) expect([...TRUMPS, ...WANDS, ...(l.id < 'u7' ? [] : CUPS), ...(l.id < 'u8' ? [] : SWORDS), ...(l.id < 'u9' ? [] : PENTACLES)], l.id).toContain(o.img);
    expect(LESSONS.filter((l) => l.feed).map((l) => [l.id, l.kind, l.feed])).toEqual([['u6-7', 'speed', 'fire'], ['u7-7', 'speed', 'tide'], ['u9-7', 'speed', 'garden'], ['u10-11', 'speed', 'hall']]);
  });
  it('keeps true and not so in their places when asked again', () => { const x = buildLesson(LESSONS.find((l) => l.id === 'u4-2')!, seeded(4)).find((y) => y.t === 'choice' && y.game === 'myth')!; expect(again(x, seeded(9))).toEqual(x); });
  it('keeps every symbol on its picture, big enough to tap', () => {
    for (const s of [...TRUMPS, ...WANDS, ...CUPS, ...SWORDS, ...PENTACLES, ...COURT]) { expect(LORE[s].symbols.length).toBe(3); for (const y of LORE[s].symbols) for (const [l, t, w, h] of y.at) { expect(l).toBeGreaterThanOrEqual(0); expect(t).toBeGreaterThanOrEqual(0); expect(l + w).toBeLessThanOrEqual(1); expect(t + h).toBeLessThanOrEqual(s.startsWith('major') ? 0.93 : 0.98); expect(w).toBeGreaterThan(0.12); expect(h).toBeGreaterThan(0.08); } }
  });
  it('can ask about any card in the deck', () => {
    for (const { slug } of DECK) { buildDay(slug, seeded(3)).forEach(sound); buildPractice([slug, 'cups-02'], seeded(5)).forEach(sound); }
    for (let i = 0; i < 100; i++) sound(quick(ACT_ONE, seeded(i + 1)));
  });
  it('words every card for the readings, and tells the wrong stories apart', () => {
    expect(Object.keys(SAY).sort()).toEqual(TRUMPS);
    for (const l of LESSONS.filter((x) => x.mix === 'spread')) for (const s of READINGS[l.id].sets) { expect(s.cards).toHaveLength(READINGS[l.id].places.length); for (const c of s.cards) { expect(l.again).toContain(c); expect((READINGS[l.id].say ?? SAY)[c], c).toBeTruthy(); } expect(s.wrong).not.toContain(s.together); }
  });
  it('opens lessons one after another, and lets a unit be jumped only while it is in progress', () => {
    expect(isOpen('u1-1', {})).toBe(true); expect(isOpen('u1-2', {})).toBe(false); expect(isOpen('u1-2', { 'u1-1': 1 })).toBe(true);
    expect(nextLesson({ 'u1-1': 1 })!.id).toBe('u1-2');
    expect(canJump(UNITS[0], {})).toBe(true); expect(canJump(UNITS[1], {})).toBe(false);
    expect(nextLesson(Object.fromEntries(LESSONS.map((l) => [l.id, 1])))).toBeNull();
  });
});

describe('the polish', () => {
  it('gives each suit its own game, in every lesson that brings new cards, and fewer plain questions', () => {
    for (const [u, game] of [[5, 'light'], [6, 'sort'], [7, 'cut'], [8, 'coins']] as const) { let plain = 0, all = 0; for (const l of UNITS[u].lessons) if (l.kind !== 'speed') for (let s = 1; s <= 30; s++) { const xs = buildLesson(l, seeded(s * 17)); expect(xs.some((x) => x.t === game), `${l.id} ${game}`).toBe(true); const q = xs.filter(SCORED); all += q.length; plain += q.filter((x) => x.t === 'choice' && !x.game).length; expect(q.length).toBeLessThanOrEqual(15); } expect(plain / all, UNITS[u].name).toBeLessThan(0.36); }
    expect(apartEnough('cups-01', 'cups-02')).toBe(false); expect(apartEnough('cups-01', 'cups-05')).toBe(true);
  });
  it('puts cards in the hand from the very first lesson', () => { for (const l of UNITS[0].lessons) for (let s = 1; s <= 20; s++) { const q = buildLesson(l, seeded(s * 5)).filter(SCORED); expect(q.some((x) => ['sort', 'order', 'turn'].includes(x.t)), l.id).toBe(true); } });
  it('rewards each finished unit once, more each time, and the whole Path makes an Adept', () => {
    expect(UNIT_ENDS).toEqual(UNITS.map((u) => u.lessons[u.lessons.length - 1].id));
    const p = { v: 1, seen: [], lessons: {}, log: {}, days: [], cards: {}, tries: {}, badges: {} } as unknown as Parameters<typeof finish>[0], at = new Date('2026-12-06T12:00:00'), of = (id: string, kind: 'lesson' | 'speed' | 'boss' | 'own') => finish(p, { id, kind, right: 4, of: 8, run: 2, symbols: 0, cards: {} }, at);
    for (const l of LESSONS) { const w = of(l.id, l.kind), k = UNIT_ENDS.indexOf(l.id); expect(w.parts.some(([n]) => n === `Unit ${k + 1} finished`)).toBe(k >= 0); expect(w.units).toEqual(k >= 0 ? [k + 1] : []); }
    expect(levelOf(p.learn!.xp)).toBeGreaterThanOrEqual(10); expect(levelOf(p.learn!.xp)).toBeLessThan(15); expect(of('u1-5', 'boss').parts.some(([n]) => /finished/.test(n))).toBe(false);
    p.learn!.units = []; expect(of('u1-5', 'boss').parts).toContainEqual(['12 units finished', Array.from({ length: 12 }, (_, i) => unitXp(i + 1)).reduce((a, b) => a + b)]);
  });
});

describe('the full table', () => {
  const unit = UNITS[11], deck = DECK.map((c) => c.slug);
  it('has the ten places of the Celtic Cross, as the Arcana names them, and a line for every card', () => {
    expect(PLACES.map((p) => p.name)).toEqual(SPREADS.find((s) => s.id === 'celtic')!.positions); expect(SEATS).toHaveLength(10);
    for (const k of ['asks', 'opens', 'where', 'title'] as const) expect(new Set(PLACES.map((p) => p[k])).size).toBe(10);
    expect(Object.keys(SAY_ALL).sort()).toEqual([...deck].sort()); expect(new Set(Object.values(SAY_ALL)).size).toBe(78);
  });
  it('writes its talks and its three readings about real cards', () => {
    for (const x of [...HEARTS.map((h) => ({ n: 2, h })), ...TALKS.flatMap((t) => t.sets.map((h) => ({ n: t.at.length, h })))]) { expect(x.h.cards).toHaveLength(x.n); for (const c of x.h.cards) expect(slugs.has(c)).toBe(true); expect(new Set([x.h.right, ...x.h.wrong]).size).toBe(3); }
    for (const s of TABLE_READING.sets) { expect(new Set(s.cards).size).toBe(10); for (const c of s.cards) expect(slugs.has(c), c).toBe(true); for (const k of s.turned) expect(TURNS[s.cards[k]], s.cards[k]).toBeTruthy(); expect(s.turned).not.toContain(1); expect(new Set([s.together, ...s.wrong]).size).toBe(3); }
  });
  it('lays only places that were taught, and brings back only what was missed', () => {
    unit.lessons.filter((l) => l.mix === 'table' && l.seats?.length).forEach((l) => { const top = Math.max(...l.seats!); for (let s = 1; s <= 40; s++) for (const x of buildLesson(l, seeded(s * 13))) if (x.t === 'lay') { for (const k of [...x.seats, ...x.set]) expect(k).toBeLessThanOrEqual(top); expect(x.set.some((k) => x.seats.includes(k))).toBe(false); expect(new Set(x.slugs).size).toBe(10); } });
    const x = buildLesson(unit.lessons[4], seeded(5)).find((y) => y.t === 'lay')!; if (x.t !== 'lay') throw new Error('no table'); expect(x.seats).toHaveLength(10);
    const y = again({ ...x, missed: [3, 7] }); expect(y.t === 'lay' && y.seats).toEqual([3, 7]); expect(y.t === 'lay' && y.set).toHaveLength(8);
  });
  it('reads all ten cards in the last reading, and never counts a place against a card', () => {
    for (let s = 1; s <= 40; s++) { const xs = buildLesson(unit.lessons[6], seeded(s * 29)); expect(xs.filter((x) => x.t === 'choice' && x.slug)).toHaveLength(10); for (const l of unit.lessons.slice(1, 6)) for (const x of buildLesson(l, seeded(s))) expect(x.cards).toEqual([]); }
  });
  it('cannot be passed over: the last table is your own', () => { const done = Object.fromEntries(LESSONS.filter((l) => !l.id.startsWith('u12-')).map((l) => [l.id, 1])); expect(canJump(unit, done)).toBe(false); expect(canJump(UNITS[0], {})).toBe(true); });
  it('deals ten different cards, the crossing one upright, and writes them down', () => {
    let over = 0; for (let i = 0; i < 200; i++) { const d = deal(true); expect(new Set(d.map((c) => c.slug)).size).toBe(10); expect(d[1].rev).toBe(false); over += d.filter((c) => c.rev).length; expect(deal(false).some((c) => c.rev)).toBe(false); } expect(over).toBeGreaterThan(700); expect(over).toBeLessThan(1100);
    const cards = deck.slice(0, 10).map((slug, k) => ({ slug, rev: k === 3 })), text = journalText({ t: 0, q: ' What now? ', rev: true, cards, at: 10, words: ['A leap', '', '', 'Too much'], sum: 'Go.' });
    expect(text.split('\n')).toHaveLength(4); expect(text).toMatch(/^Celtic Cross \(What now\?\): The Fool, The Magician, The High Priestess, The Empress reversed, /); expect(text).toContain('The recent past, The Empress reversed: Too much'); expect(text.endsWith('In one sentence: Go.')).toBe(true);
    expect(stock(deck.slice(0, 10))).toContain('10 of your ten cards'); expect(stock([...CUPS.slice(0, 5), ...WANDS.slice(0, 2), ...SWORDS.slice(0, 2), 'major-01'])).toBe('1 of your ten cards is from the Major Arcana. Most of the rest are Cups: what you feel. There are no Pentacles.');
  });
});

describe('turned cards', () => {
  const unit = UNITS[10];
  it('has eight cards for each of the four ways, all said two ways', () => {
    expect(WAYS).toHaveLength(4); for (const w of WAYS) { expect(turnedOf(w.id), w.id).toHaveLength(8); for (const s of w.art) expect(TURNS[s].way).toBe(w.id); }
    const said = Object.values(TURNS).flatMap((x) => [x.up, x.rev]); expect(new Set(said).size).toBe(64); expect(new Set(Object.values(TURNS).map((x) => x.say)).size).toBe(32); for (const s of Object.keys(TURNS)) expect(slugs.has(s)).toBe(true);
    for (const q of said) { expect(q.length).toBeLessThan(66); expect(q).not.toMatch(/revers|upright|\bcard\b/i); }
  });
  it('asks only for ways already taught, and turns cards both ways', () => {
    unit.lessons.filter((l) => l.mix === 'ways').forEach((l, k) => { const taught = WAYS.slice(0, k + 1).map((w) => w.id); let up = 0, over = 0;
      for (let s = 1; s <= 60; s++) for (const x of buildLesson(l, seeded(s * 43))) {
        for (const c of x.cards) expect(taught, `${l.id} ${c}`).toContain(TURNS[c].way);
        if (x.t === 'turn') { if (x.rev) over++; else up++; } if (x.t === 'choice' && x.game === 'way') { expect(x.opts.length).toBe(Math.min(4, k + 1)); expect(x.opts[x.a].label).toBe(WAYS.find((w) => w.id === TURNS[x.slug!].way)!.name); expect(again(x, seeded(s))).toEqual(x); }
      } expect(up).toBeGreaterThan(50); expect(over).toBeGreaterThan(50); });
    for (let s = 1; s <= 30; s++) expect(new Set(buildLesson(unit.lessons[5], seeded(s * 7)).flatMap((x) => (x.t === 'choice' && x.game === 'way' ? [TURNS[x.slug!].way] : []))).size).toBe(4);
  });
  it('reads each card in the reading the way it lies, with its other side among the answers', () => {
    for (const s of TURNED_READING.sets) { expect(s.turned).toHaveLength(3); for (const i of s.turned!) expect(TURNS[s.cards[i]]).toBeTruthy(); expect(TURNS[s.cards[4]].way).toBe('fading'); }
    for (let s = 1; s <= 60; s++) for (const x of buildLesson(unit.lessons[7], seeded(s * 19))) if (x.t === 'choice' && x.laid && x.laid.at >= 0) {
      const c = x.laid.slugs[x.laid.at], rev = x.laid.turned!.includes(x.laid.at), all = x.opts.map((o) => o.label), say = READINGS['u11-8'].say!; expect(all[x.a]).toBe(rev ? TURNS[c].say : say[c]); expect(x.ask.includes('reversed')).toBe(rev); if (TURNS[c]) expect(all).toContain(rev ? say[c] : TURNS[c].say);
    }
  });
  it('asks a quick card about itself, the way up it lies', () => { for (let s = 1; s <= 80; s++) { const x = quickTurned(turnedOf(), seeded(s * 3)), i = cardInfo(x.slug!); sound(x); expect(x.opts[x.a].label).toBe(x.rev ? i.reversed : i.upright); expect(x.opts).toHaveLength(2); } });
});

describe('the court', () => {
  it('has sixteen people, and clues that never give away the rank or the suit by name', () => {
    expect(COURT).toHaveLength(16); expect(Object.keys(CLUES).sort()).toEqual([...COURT].sort()); expect(new Set(Object.values(CLUES).flat()).size).toBe(48);
    for (const [a, b] of Object.values(CLUES)) for (const c of [a, b]) expect(c).not.toMatch(/\b(page|knight|queen|king|wands?|cups?|swords?|pentacles?|coins?|throne|crown|horse|he|she|his|her|him)\b/i);
    for (const c of Object.values(CLUES)) expect(c[2]).not.toMatch(/\b(page|knight|queen|king|he|she|his|her|him)\b/i);
  });
  it('asks who someone is only among people already met', () => {
    const met: string[] = []; let asked = 0;
    for (const l of UNITS[9].lessons) { met.push(...(l.meet ?? [])); if (l.kind === 'speed') continue; for (let s = 1; s <= 40; s++) for (const x of buildLesson(l, seeded(s * 71))) if (x.t === 'who') { asked++; for (const o of x.opts) expect(met, l.id).toContain(o.img); } }
    expect(asked).toBeGreaterThan(400); expect(buildLesson(UNITS[9].lessons[1], seeded(3)).some((x) => x.t === 'who')).toBe(false);
  });
  it('never asks one pair twice in a lesson', () => {
    for (const l of LESSONS.filter((x) => x.meet)) for (let s = 1; s <= 20; s++) { const p = buildLesson(l, seeded(s * 17)).flatMap((x) => (x.t === 'choice' && x.game === 'apart' ? [x.ask] : [])); expect(new Set(p.slice(-2)).size, l.id).toBe(Math.min(2, p.length)); }
  });
  it('rewards naming someone at the first clue', () => { const p = fresh(); expect(finish(p, round({ keen: 3 }), day(2)).parts).toContainEqual(['3 named at the first clue', 3]); expect(finish(p, round({ keen: 9 }), day(2)).parts).toContainEqual(['9 named at the first clue', 5]); });
});

describe('the four suits, crossed', () => {
  const suit = (s: string) => s.split('-')[0], num = (s: string) => s.slice(-2);
  it('pairs look-alikes from different suits', () => {
    for (const x of CROSSED) { for (const s of x.pair) expect(FORTY, s).toContain(s); expect(suit(x.pair[0])).not.toBe(suit(x.pair[1])); expect(x.says[0]).not.toBe(x.says[1]); expect(x.why).toBeTruthy(); }
    expect(new Set(CROSSED.map((x) => x.pair.join())).size).toBe(CROSSED.length);
  });
  it('sets one number against itself in all four suits, with one right answer', () => {
    const need = [...FORTY];
    for (let k = 1; k <= 200; k++) {
      const list = buildCrossed(need, seeded(k * 37)); expect(list).toHaveLength(12); expect(list.every(SCORED)).toBe(true);
      for (const x of list) {
        for (const c of x.cards) expect(FORTY).toContain(c);
        if (x.t === 'pairs') { expect(new Set(x.pairs.map(([s]) => suit(s))).size).toBe(4); expect(new Set(x.pairs.map(([s]) => num(s))).size).toBe(1); expect(new Set(x.pairs.map(([, w]) => w)).size).toBe(4); }
        if (x.t !== 'choice') continue;
        expect(new Set(x.opts.map((o) => o.label + (o.img ?? ''))).size).toBe(x.opts.length);
        if (!x.game) { expect(x.opts).toHaveLength(4); const right = x.opts[x.a]; if (right.img) { expect(right.img).toBe(x.cards[0]); expect(new Set(x.opts.map((o) => num(o.img!))).size).toBe(1); } else expect(x.slug).toBe(x.cards[0]); }
      }
    }
  });
  it('opens when all four suits are finished and all forty cards met', () => {
    const p = fresh(), l = learnOf(p); expect(crossing(l)).toEqual({ suits: 0, met: 0, open: false });
    for (const u of SUIT_UNITS) l.done[u] = { n: 1, best: 1 }; expect(crossing(l).open).toBe(false);
    for (const s of [...FORTY, 'cups-11', 'major-01']) l.cards[s] = { b: 1, d: '2026-12-01', f: '2026-12-01' }; expect(crossing(l)).toEqual({ suits: 4, met: 40, open: true });
  });
  it('remembers a crossing without a mistake, and only that', () => {
    const p = fresh(), r = round({ id: null, kind: 'practice', right: 12, of: 12, run: 12 });
    finish(p, r, day(1)); finish(p, { ...r, round: 'crossed', right: 11 }, day(1)); expect(p.learn!.flags).not.toContain('crossed');
    const w = finish(p, { ...r, round: 'crossed' }, day(1)); expect(p.learn!.flags).toContain('crossed'); expect(w.parts[0]).toEqual(['Practice', 8]);
  });
});

describe('the gold side quests', () => {
  it('share the whole Major Arcana between two wheels', () => {
    const [a, b] = [WHEELS.signs, WHEELS.lights].map((w) => w.map((s) => s.slug)); expect([a.length, b.length]).toEqual([12, 10]); expect([...a, ...b].sort()).toEqual(TRUMPS);
    const of = (slug: string) => [...WHEELS.signs, ...WHEELS.lights].find((s) => s.slug === slug)!.name;
    expect(['major-04', 'major-08', 'major-18', 'major-02', 'major-21', 'major-20'].map(of)).toEqual(['Aries', 'Leo', 'Pisces', 'Moon', 'Saturn', 'Fire']);
  });
  it('teach every place before they ask for it, and end with the whole wheel', () => {
    for (const q of SIDE) {
      const all = WHEELS[q.wheel].map((s) => s.slug); expect(q.parts.flatMap((p) => p.slugs).sort()).toEqual([...all].sort());
      for (let k = 1; k <= 60; k++) {
        const list = buildSide(q, seeded(k * 31)), known = new Set<string>(); expect(list.every((x) => x.cards.length === 0)).toBe(true);
        list.forEach((x, i) => {
          if (x.t === 'teach' && i) x.step.art.forEach((s) => known.add(s));
          if (x.t === 'wheel') { for (const s of x.slugs) expect(known).toContain(s); expect(x.lit.some((s) => x.slugs.includes(s))).toBe(false); }
          if (x.t === 'choice') { expect(new Set(x.opts.map((o) => o.img)).size).toBe(4); for (const o of x.opts) expect(known).toContain(o.img); }
        });
        expect(list.filter((x) => x.t === 'choice')).toHaveLength(4); const last = list[list.length - 1]; expect(last.t === 'wheel' && last.whole && last.slugs.length === all.length && !last.lit.length).toBe(true);
      }
    }
  });
  it('bring back only the cards that were missed', () => {
    const last = buildSide(SIDE[0], seeded(5)).pop()!; if (last.t !== 'wheel') throw new Error(); last.missed = ['major-04', 'major-13', 'major-09'];
    const x = again(last, seeded(2)); if (x.t !== 'wheel') throw new Error(); expect([...x.slugs].sort()).toEqual(['major-04', 'major-09', 'major-13']); expect(x.lit).toHaveLength(9); expect(x.missed).toBeUndefined();
  });
  it('open after the grand reading, and never stand in the way', () => {
    expect(sideOpen({})).toBe(false); expect(sideOpen({ 'u4-9': 1 })).toBe(true); const p = fresh(), before = nextLesson(learnOf(p).done);
    const w = finish(p, round({ id: 'g-signs' }), day(3)); expect(w.parts[0]).toEqual(['Side quest', 10]); expect(nextLesson(p.learn!.done)).toBe(before); expect(LESSONS.some((l) => l.id.startsWith('g-'))).toBe(false);
  });
});

describe('levels', () => {
  it('begin where they say', () => {
    expect([1, 2, 3, 4].map(levelAt)).toEqual([0, 50, 150, 300]);
    for (let n = 1; n < 30; n++) { expect(levelOf(levelAt(n))).toBe(n); expect(levelOf(levelAt(n + 1) - 1)).toBe(n); }
    expect(rankOf(1)[1]).toBe('Seeker'); expect(rankOf(5)[1]).toBe('Initiate'); expect(rankOf(40)[1]).toBe('Magus');
  });
});

describe('knowing a card', () => {
  it('comes into colour on the second round, and to gold only over days', () => {
    let c = practise(undefined, false, '2026-12-01'); expect(stageOf(c)).toBe('met');
    c = practise(c, false, '2026-12-01'); expect(stageOf(c)).toBe('colour');
    expect(practise(c, false, '2026-12-01')).toEqual(c);   // not due: no rise
    for (let i = 0; i < 3; i++) c = practise(c, false, c.d);
    expect(stageOf(c)).toBe('gold'); expect(c.d > '2026-12-12').toBe(true);
  });
  it('falls a box when missed, never out of the deck, and fades once its day has gone by', () => {
    const c = { b: 3, d: '2026-12-10', f: '2026-12-01' };
    expect(practise(c, true, '2026-12-05')).toMatchObject({ b: 2, d: '2026-12-05' });
    expect(practise({ ...c, b: 1 }, true, '2026-12-05').b).toBe(1);
    expect(fading(c, '2026-12-10')).toBe(false); expect(fading(c, '2026-12-11')).toBe(true);
    expect(needPractice({ a: { b: 4, d: '2026-12-20' }, b: { b: 2, d: '2026-12-02' } }, 1)).toEqual(['b']);
  });
});

describe('finishing a round', () => {
  it('pays for the lesson, once in full, and marks the day for the shared streak', () => {
    const p = fresh(), a = finish(p, round(), day(6)); expect(a.parts[0]).toEqual(['Lesson', 10]); expect(p.days).toEqual(['2026-12-06']);
    expect(p.learn!.done['u1-1']).toEqual({ n: 1, best: 5 / 6 });
    const b = finish(p, round({ right: 6 }), day(7)); expect(b.parts.slice(0, 2)).toEqual([['Lesson', 5], ['No mistakes', 5]]); expect(p.learn!.done['u1-1'].best).toBe(1);
    expect(p.learn!.xp).toBe(a.xp + b.xp);
  });
  it('pays each quest once, and more for all three', () => {
    const p = fresh(); p.learn = learnOf(p); p.learn.day = { ...p.learn.day, day: '2026-12-06', q: ['lessons', 'perfect', 'right'] };
    expect(finish(p, round(), day(6)).quests).toEqual([]);
    const b = finish(p, round({ id: 'u1-2', right: 20, of: 20 }), day(6)); expect(b.quests.sort()).toEqual(['lessons', 'perfect', 'right']); expect(b.allQuests).toBe(true);
    expect(finish(p, round({ right: 6 }), day(6)).quests).toEqual([]); expect(p.learn.questDays).toBe(1);
  });
  it('gives three quests a day, the same all day, only ones that can be done', () => {
    for (let d = 1; d <= 28; d++) { const l = openDay(learnOf(fresh()), `2026-12-${String(d).padStart(2, '0')}`); expect(new Set(l.day.q).size).toBe(3); for (const q of l.day.q) expect(questById(q).when).toBeUndefined(); expect(openDay(l, l.day.day).day.q).toBe(l.day.q); }
    expect(new Set(QUESTS.map((q) => q.id)).size).toBe(QUESTS.length);
  });
  it('opens the way ahead only when a jump is passed', () => {
    const jump = ['u1-1', 'u1-2', 'u1-3', 'u1-4'], p = fresh();
    expect(finish(p, round({ id: 'u1-5', kind: 'boss', right: 6, of: 9, jump }), day(6)).passed).toBe(false); expect(p.learn!.done).toEqual({});
    expect(finish(p, round({ id: 'u1-5', kind: 'boss', right: 8, of: 9, jump }), day(6)).passed).toBe(true); expect(nextLesson(p.learn!.done)!.id).toBe('u2-1');
  });
  it('pays the card of the day once a day', () => {
    const p = fresh(), r = round({ id: null, kind: 'cod', cards: { 'cups-11': false } });
    expect(finish(p, r, day(6)).parts[0]).toEqual(['Card of the day', 10]); expect(finish(p, r, day(6)).parts.some(([n]) => n === 'Card of the day')).toBe(false);
  });
  it('notices the secret things', () => {
    const p = fresh(); finish(p, round(), day(1)); expect(p.learn!.flags).toEqual([]);
    finish(p, round({ run: 13 }), day(9, 2)); expect(p.learn!.flags.sort()).toEqual(['night', 'return', 'thirteen']);
  });
});
it('reads old progress that has no Path in it', () => { (globalThis as unknown as { localStorage: unknown }).localStorage = { getItem: () => '{"v":1}' }; expect(learnOf(loadProgress())).toMatchObject({ xp: 0, done: {}, flags: [] }); });
