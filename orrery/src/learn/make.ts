// Turns a lesson into the rounds that are played. Everything is drawn with the random source passed in, so a lesson
// comes out differently each time and the tests can check every one it could make.
import { cardInfo } from '../cards';
import { DECK } from '../correspondences';
import { ACT_ONE, ACT_THREE, ACT_TWO, APART, CLUES, COURT, CROSSED, CUPS, LORE, MYTHS, NUMBERS, OFF_PATTERN, READINGS, SAY, SAY_ALL, SUITS, SWORDS, PENTACLES, FORTY, TALES, UNITS, WANDS, type Suit, type Lesson, type Opt, type Step, type Sym } from './course';

import { TURNS, WAYS, turnedOf } from './turned';
import { HEARTS, PLACES, TABLE_READING, TALKS, inPlace, type Talk } from './table';
import type { Cloth } from './cloth';

export type Exercise = { cards: string[] } & (
  | { t: 'teach'; step: Extract<Step, { t: 'teach' }> }
  | { t: 'meet'; slug: string }
  | { t: 'spread'; q: string; intro: string; slugs: string[]; places: string[]; turned?: number[] }
  /** The table to be laid: a card for every place, the places to fill in their order, those filled already, and whether each is called by its name or by its question. */
  | { t: 'lay'; slugs: string[]; seats: number[]; set: number[]; by: 'name' | 'asks'; why: string; missed?: number[] }
  | { t: 'choice'; ask: string; opts: Opt[]; a: number; why: string;
      /** A card beside the question; `hide` covers its printed name, `slow` brings it up out of the dark. */
      slug?: string; hide?: boolean; slow?: boolean; rev?: boolean;
      /** What someone has asked, for a reading; and a row of laid cards with one lit. */
      quote?: string; laid?: { slugs: string[]; at: number; places: string[]; turned?: number[] }; cloth?: Cloth;
      /** A game with a look of its own: two cards told apart, true or not so (its answers keep their places), or a tale to finish. */
      game?: 'apart' | 'myth' | 'tale' | 'odd' | 'way' | 'talk' | 'story'; before?: string[] }
  /** Two dials, a number and an element, to be turned to the card that is asked for. */
  | { t: 'build'; ask: string; n: number; suit: Suit; slug: string; why: string }
  | { t: 'symbol'; slug: string; sym: Sym }
  | { t: 'swipe'; slug: string; text: string; rev: boolean; why: string }
  | { t: 'order'; slugs: string[]; why: string }
  /** The cards of a suit shuffled along a road, to be put right from the Ace onward. */
  | { t: 'walk'; slugs: string[]; why: string }
  /** A card lying on its side, to be turned the way up that fits what is said. */
  | { t: 'turn'; slug: string; quote: string; rev: boolean; why: string }
  /** Someone described line by line, from vague to plain, to be picked out of four. */
  | { t: 'who'; slug: string; clues: string[]; opts: Opt[]; a: number; why: string }
  /** A wheel in the sky (side.ts): cards to be put in their places, some places lit already. `missed` is what went wrong. */
  | { t: 'wheel'; of: 'signs' | 'lights'; slugs: string[]; lit: string[]; why: string; whole?: true; missed?: string[] }
  | { t: 'pairs'; ask: string; pairs: [string, string][]; why: string });
export type Rng = () => number;
export const SCORED = (x: Exercise) => x.t !== 'teach' && x.t !== 'meet' && x.t !== 'spread';

export const shuffle = <T>(list: readonly T[], r: Rng): T[] => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = <T>(list: readonly T[], n: number, r: Rng) => shuffle(list, r).slice(0, n);
const title = (slug: string) => cardInfo(slug).card.title;
const up = (slug: string) => cardInfo(slug).upright;
const why = (slug: string) => LORE[slug]?.line ?? `${title(slug)}: ${up(slug)}.`;
const group = (slug: string) => slug.split('-')[0];
/** The four of a suit's court, for one of them. */
const familyOf = (slug: string) => COURT.filter((s) => group(s) === group(slug));
/** Cards to stand beside the right one: from the same act while it is being learnt, else from the same part of the pack. */
function beside(slug: string, n: number, r: Rng): string[] {
  const pool = [ACT_ONE, ACT_TWO, ACT_THREE, WANDS, CUPS, SWORDS, PENTACLES, familyOf(slug)].find((a) => a.includes(slug)) ?? DECK.map((c) => c.slug).filter((s) => group(s) === group(slug));
  return pick(pool.filter((s) => s !== slug), n, r);
}

/** The look-alikes of a card, as far as the Path has gone when it is met: never a card still to come. */
const twins = (s: string, last = s) => APART.filter((x) => x.pair.includes(s) && x.pair.every((c) => c <= last));
const myths = (s: string) => MYTHS.filter((m) => m.slug === s);
const tales = (s: string) => TALES.filter((x) => x.right === s);

function choice(slug: string, right: Opt, wrong: Opt[], r: Rng, rest: Omit<Extract<Exercise, { t: 'choice' }>, 't' | 'opts' | 'a' | 'cards'>): Exercise {
  const opts = shuffle([right, ...wrong], r);
  return { t: 'choice', cards: [slug], opts, a: opts.indexOf(right), ...rest };
}
export const make = {
  meaning: (s: string, r: Rng) => choice(s, { label: up(s) }, beside(s, 3, r).map((x) => ({ label: up(x) })), r, { ask: 'What does this card carry?', slug: s, why: why(s) }),
  which: (s: string, r: Rng) => choice(s, { label: '', img: s }, beside(s, 3, r).map((x) => ({ label: '', img: x })), r, { ask: `Which card is “${up(s)}”?`, why: why(s) }),
  name: (s: string, r: Rng) => choice(s, { label: title(s) }, beside(s, 3, r).map((x) => ({ label: title(x) })), r, { ask: s.startsWith('major') || COURT.includes(s) ? 'Who comes out of the dark?' : 'Which card comes out of the dark?', slug: s, hide: true, slow: true, why: why(s) }),
  reading: (s: string, r: Rng) => { const x = LORE[s].reading; return choice(s, { label: x.right }, x.wrong.map((label) => ({ label })), r, { ask: `You draw ${title(s)}. What do you say?`, quote: x.q, slug: s, why: x.why }); },
  apart: (x: (typeof APART)[number], r: Rng, s = pick(x.pair, 1, r)[0]) => { const other = x.pair.find((c) => c !== s)!; return choice(s, { label: '', img: s }, [{ label: '', img: other }], r, { ask: `${title(x.pair[0])} or ${title(x.pair[1])}?`, quote: x.says[x.pair.indexOf(s)], why: x.why, game: 'apart' }); },
  myth: (m: (typeof MYTHS)[number]): Exercise => ({ t: 'choice', cards: [m.slug], ask: m.say, opts: [{ label: 'True' }, { label: 'Not so' }], a: m.so ? 0 : 1, why: m.why, slug: m.slug, game: 'myth' }),
  tale: (x: (typeof TALES)[number], r: Rng) => choice(x.right, { label: '', img: x.right }, x.wrong.map((img) => ({ label: '', img })), r, { ask: 'Which card comes next?', quote: x.text, why: x.why, game: 'tale', before: x.before }),
  /** Picked out from people who share a suit or a rank with them, among those `known`: unless told, the families met by then. */
  who: (s: string, r: Rng, known: string[] = COURT.slice(0, (Math.floor(COURT.indexOf(s) / 4) + 1) * 4)): Exercise => {
    const rest = known.filter((x) => x !== s), like = shuffle(rest.filter((x) => group(x) === group(s) || x.slice(-2) === s.slice(-2)), r), others = [...like, ...shuffle(rest.filter((x) => !like.includes(x)), r)].slice(0, 3);
    const opts = shuffle([s, ...others], r); return { t: 'who', cards: [s], slug: s, clues: CLUES[s], opts: opts.map((img) => ({ label: '', img })), a: opts.indexOf(s), why: why(s) };
  },
  turn: (s: string, r: Rng, rev = r() < 0.6): Exercise => ({ t: 'turn', cards: [s], slug: s, rev, quote: rev ? TURNS[s].rev : TURNS[s].up, why: rev ? TURNS[s].why : `The right way up. ${why(s)}` }),
  /** What someone would say with this card reversed, beside what they would say with it upright. */
  saying: (s: string, r: Rng) => { const x = TURNS[s], other = pick(turnedOf(x.way).filter((y) => y !== s), 1, r)[0]; return choice(s, { label: x.rev }, [{ label: x.up }, { label: TURNS[other].rev }], r, { ask: `${title(s)}, reversed. Who drew it?`, slug: s, rev: true, why: x.why }); },
  carries: (s: string, r: Rng) => choice(s, { label: cardInfo(s).reversed }, [{ label: up(s) }, ...pick(turnedOf().filter((y) => y !== s), 1, r).map((y) => ({ label: cardInfo(y).reversed }))], r, { ask: 'Reversed, what does it carry?', slug: s, rev: true, why: TURNS[s].why }),
  /** Which of the ways taught so far fits what is said; they keep their places. */
  way: (s: string, n = WAYS.length): Exercise => ({ t: 'choice', cards: [s], ask: 'Which way has it turned?', opts: WAYS.slice(0, n).map((w) => ({ label: w.name })), a: WAYS.findIndex((w) => w.id === TURNS[s].way), why: TURNS[s].why, slug: s, rev: true, quote: TURNS[s].rev, game: 'way' }),
  symbol: (s: string, r: Rng, not?: string): Exercise => ({ t: 'symbol', cards: [s], slug: s, sym: pick(LORE[s].symbols.filter((x) => x.name !== not), 1, r)[0] }),
  swipe: (s: string, r: Rng): Exercise => { const rev = r() < 0.5, i = cardInfo(s); return { t: 'swipe', cards: [s], slug: s, rev, text: rev ? i.reversed : i.upright, why: rev ? `Reversed, its energy is blocked or overdone. Upright it is “${i.upright}”.` : why(s) }; },
  order: (slugs: string[], r: Rng): Exercise => { let a = shuffle(slugs, r); if (a.every((s, i) => i === 0 || a[i - 1] < s)) a = [...a.slice(1), a[0]]; return { t: 'order', cards: slugs, slugs: a, why: [...slugs].sort().map(title).join(', then ') + '.' }; },
  walk: (slugs: string[], r: Rng): Exercise => { let a = shuffle(slugs, r); if (a.filter((s, i) => s === [...slugs].sort()[i]).length > a.length / 2) a = [...slugs].sort().reverse(); return { t: 'walk', cards: slugs, slugs: a, why: `From ${title([...slugs].sort()[0])} to ${title([...slugs].sort()[slugs.length - 1])}: one story, told in ${slugs.length} pictures.` }; },
  pairs: (slugs: string[]): Exercise => ({ t: 'pairs', cards: slugs, ask: 'Match each card to its first word', pairs: slugs.map((s) => [s, up(s).split(' · ')[0]]), why: 'Every card has a first word. The rest of the reading grows from it.' }),
};
const pip = (suit: Suit, n: number) => `${suit}-${String(n).padStart(2, '0')}`;
const TEN = NUMBERS.map((_, i) => i + 1);
/** Why a card says what it does, from its number and its suit. */
function pattern(suit: Suit, n: number): string {
  const e = SUITS.find((x) => x.id === suit)!;
  return `${NUMBERS[n - 1].many} are ${NUMBERS[n - 1].idea.toLowerCase()}, and ${title(pip(suit, n)).split(' ').pop()} are ${e.el}: ${up(pip(suit, n)).split(' · ').join(', ').toLowerCase()}.`;
}
export const buildCard = (n: number, r: Rng): Exercise => {
  const s = pick(SUITS.filter((x) => !OFF_PATTERN.includes(pip(x.id, n))), 1, r)[0];
  return { t: 'build', cards: [], ask: `${NUMBERS[n - 1].idea}, ${s.where}`, n, suit: s.id, slug: pip(s.id, n), why: pattern(s.id, n) };
};
/** Three cards that share a number or a suit, and one that shares neither with them. */
export function oddOne(r: Rng, by: 'suit' | 'number', of?: { suit?: Suit; n?: number }): Exercise {
  if (by === 'suit') {
    const suit = of?.suit ?? pick(SUITS, 1, r)[0].id, e = SUITS.find((x) => x.id === suit)!, other = pick(SUITS.filter((x) => x.id !== suit), 1, r)[0], [a, b, c, d] = pick(TEN.slice(1), 4, r);
    return { ...choice(pip(other.id, d), { label: '', img: pip(other.id, d) }, [a, b, c].map((n) => ({ label: '', img: pip(suit, n) })), r, { ask: `Three of these are ${e.el}. Tap the one that is not.`, why: `The ${title(pip(other.id, d))} is ${other.el}. The other three are ${title(pip(suit, a)).split(' ').pop()}, the suit of ${e.el}.`, game: 'odd' }), cards: [] } as Exercise;
  }
  const n = of?.n ?? pick(TEN.slice(1), 1, r)[0], m = pick(TEN.slice(1).filter((x) => x !== n), 1, r)[0], [a, b, c, d] = shuffle(SUITS, r).map((x) => x.id), N = NUMBERS[n - 1], M = NUMBERS[m - 1];
  return { ...choice(pip(d, m), { label: '', img: pip(d, m) }, [a, b, c].map((s) => ({ label: '', img: pip(s, n) })), r, { ask: `Three of these are ${N.many}. Tap the one that is not.`, why: `The ${title(pip(d, m))} belongs with the ${M.many}: ${M.idea.toLowerCase()}. ${N.many} are ${N.idea.toLowerCase()}.`, game: 'odd' }), cards: [] } as Exercise;
}
function step(s: Step, r: Rng): Exercise {
  if (s.t === 'build') return buildCard(s.n, r);
  if (s.t === 'odd') return oddOne(r, s.by, s);
  if (s.t === 'teach') return { t: 'teach', cards: [], step: s };
  if (s.t === 'pairs') return { t: 'pairs', cards: s.pairs.map(([c]) => c).filter((c) => c.endsWith('-01')), ask: s.ask, pairs: s.pairs, why: s.why };
  const opts = shuffle(s.opts, r);
  return { t: 'choice', cards: s.cards ?? [], ask: s.ask, opts, a: opts.indexOf(s.opts[0]), why: s.why, slug: s.img, rev: s.rev, cloth: s.seats && { lit: s.seats } };
}
/** One of the ways of asking after a card, avoiding those that need writing it does not have. */
function any(s: string, r: Rng, n = Math.floor(r() * 9)): Exercise {
  const kinds: ((s: string, r: Rng) => Exercise)[] = LORE[s] ? [make.meaning, make.which, make.name, make.symbol, make.swipe, make.reading] : [make.meaning, make.which, make.name, make.swipe];
  if (twins(s).length) kinds.push(() => make.apart(pick(twins(s), 1, r)[0], r, s));
  if (myths(s).length) kinds.push(() => make.myth(pick(myths(s), 1, r)[0]));
  if (CLUES[s]) kinds.push(make.who);
  if (tales(s).length) kinds.push(() => make.tale(tales(s)[0], r));
  return kinds[n % kinds.length](s, r);
}

/** What can be asked about the ten places. None of it counts for or against a card. */
const table = {
  lay: (seats: number[], set: number[], by: 'name' | 'asks', r: Rng): Exercise => ({ t: 'lay', cards: [], slugs: pick(DECK.map((c) => c.slug), 10, r), seats, set: set.filter((k) => !seats.includes(k)), by, why: seats.length === 10 ? 'All ten, each in its place. That is a whole Celtic Cross.' : `${seats.length > 2 ? 'All laid' : 'Both laid'}, each in its place.` }),
  /** One card, in one place: what it says there, and what it would say somewhere else. */
  here: (k: number, s: string, r: Rng): Exercise => ({ ...choice(s, { label: inPlace(k, SAY_ALL[s]) }, pick(PLACES.map((_, n) => n).filter((n) => n !== k), 2, r).map((n) => ({ label: inPlace(n, SAY_ALL[s]) })), r, { ask: `${title(s)}. What does it say here?`, slug: s, cloth: { slugs: PLACES.map((_, n) => (n === k ? s : '')), lit: [k] }, why: `This is ${PLACES[k].name.toLowerCase()}, ${PLACES[k].where}.` }), cards: [] }) as Exercise,
  name: (k: number, known: number[], r: Rng): Exercise => ({ ...choice('', { label: PLACES[k].name }, near(k, known, r).map((n) => ({ label: PLACES[n].name })), r, { ask: 'Which place is this?', cloth: { lit: [k] }, why: PLACES[k].text }), cards: [] }) as Exercise,
  asks: (k: number, known: number[], r: Rng): Exercise => ({ ...choice('', { label: PLACES[k].asks }, near(k, known, r).map((n) => ({ label: PLACES[n].asks })), r, { ask: 'Which question does this place answer?', cloth: { lit: [k] }, why: `${PLACES[k].name}. ${PLACES[k].text}` }), cards: [] }) as Exercise,
  talk: (x: Talk, at: number[], ask: string, r: Rng): Exercise => ({ ...choice('', { label: x.right }, x.wrong.map((label) => ({ label })), r, { ask, cloth: { slugs: PLACES.map((_, k) => (at.includes(k) ? x.cards[at.indexOf(k)] : '')), lit: at }, why: x.why, game: 'talk' }), cards: [] }) as Exercise,
};
/** Two other places, from those already taught while there are enough of them. */
const near = (k: number, known: number[], r: Rng) => [...pick(known.filter((n) => n !== k), 2, r), ...pick(PLACES.map((_, n) => n).filter((n) => n !== k && !known.includes(n)), 2, r)].slice(0, 2);

/** The rounds of a lesson. Where cards are only glimpsed, none of them is counted as met. */
export const buildLesson = (l: Lesson, r: Rng = Math.random): Exercise[] => (l.glimpse ? rounds(l, r).map((x) => ({ ...x, cards: [] })) : rounds(l, r));
function rounds(l: Lesson, r: Rng): Exercise[] {
  if (l.steps) return l.steps.map((s) => step(s, r));
  if (l.mix === 'deck') {
    const all = UNITS[0].lessons.flatMap((x) => x.steps ?? []);
    const asks = pick(all.filter((s) => s.t === 'ask'), 8, r), match = all.find((s) => s.t === 'pairs')!;
    return [...asks.slice(0, 4), match, ...asks.slice(4)].map((s) => step(s, r));
  }
  if (l.mix === 'look') {
    const c = shuffle(l.again!, r);
    if (c.length > 4) return [...c.map((s) => make.symbol(s, r)), make.pairs(c.slice(0, 4)), make.name(c[4], r), make.reading(c[5], r), make.walk(l.again!, r)];   // a suit: what was seen, then its road so far
    return [...c.map((s) => make.symbol(s, r)), make.pairs(shuffle(c, r)), make.name(c[0], r), make.swipe(c[1], r), make.reading(c[2], r), make.which(c[3], r), make.symbol(c[1], r)];
  }
  if (l.mix === 'myths') {
    const c = l.again!, said = shuffle(c.flatMap((s) => pick(myths(s), 3, r)), r).map((m) => make.myth(m)), pair = APART.filter((x) => x.pair.every((s) => c.includes(s)));
    return [...said.slice(0, 5), ...pair.map((x) => make.apart(x, r)), ...said.slice(5), ...c.slice(-2).map((s) => make.reading(s, r))];
  }
  if (l.mix === 'ways') {
    const c = shuffle(l.again!, r), n = l.way ? WAYS.findIndex((w) => w.id === l.way) : WAYS.length - 1, old = shuffle(WAYS.slice(0, n).flatMap((w) => turnedOf(w.id)), r);
    if (!l.way) {   // all four at once, and each of them asked for
      const each = shuffle(WAYS, r).map((w) => c.find((s) => TURNS[s].way === w.id)!), rest = c.filter((s) => !each.includes(s));
      return [make.way(each[0]), make.turn(rest[0], r, true), make.way(each[1]), make.saying(rest[1], r), make.turn(rest[2], r, false), make.way(each[2]), make.turn(rest[3], r), make.way(each[3]), make.carries(rest[4], r), make.turn(rest[5], r), make.way(rest[6])];
    }
    const { title: head, text, art } = WAYS[n];
    return [{ t: 'teach', cards: [], step: { t: 'teach', title: head, text, art, turned: 0 } }, make.turn(c[0], r, true), make.turn(c[1], r, false), make.carries(c[2], r), make.saying(c[3], r), make.turn(c[4], r), ...(n ? [make.way(c[5], n + 1), make.way(old[0], n + 1)] : [make.saying(c[5], r)]), make.turn(c[6], r, true), ...(n ? [make.turn(old[1], r)] : []), make.carries(c[7], r), make.turn(c[3], r, false), ...(n ? [make.way(shuffle([c[0], old[2]], r)[0], n + 1)] : [])];
  }
  if (l.mix === 'table' && l.kind === 'boss') {
    const set = pick(TABLE_READING.sets, 1, r)[0], every = PLACES.map((_, k) => k), { cards: slugs, turned } = set;
    const say = (s: string, k: number) => inPlace(k, turned.includes(k) && s === slugs[k] ? TURNS[s].say : SAY_ALL[s]);
    return [
      table.lay(shuffle(every, r), [], 'asks', r), { t: 'spread', cards: [], q: TABLE_READING.q, intro: TABLE_READING.intro, slugs, places: PLACES.map((p) => p.name), turned },
      ...every.map((k) => { const s = slugs[k], rev = turned.includes(k), other = pick(l.again!.filter((c) => !slugs.includes(c)), 1, r)[0]; return choice(s, { label: say(s, k) }, [{ label: say(s, pick(every.filter((x) => x !== k), 1, r)[0]) }, { label: say(other, k) }], r, { ask: `${title(s)}${rev ? ', reversed' : ''}. What does it say here?`, slug: s, rev, cloth: { slugs, lit: [k], turned }, why: `${PLACES[k].name}. ${rev ? TURNS[s].why : why(s)}` }); }),
      { ...table.talk({ ...set.talk, cards: set.talk.at.map((k) => slugs[k]) }, set.talk.at, set.talk.ask, r), cards: [], cloth: { slugs, lit: set.talk.at, turned } } as Exercise,
      { ...choice(slugs[0], { label: set.together }, set.wrong.map((label) => ({ label })), r, { ask: 'Now read them as one story', cloth: { slugs, lit: every, turned }, why: TABLE_READING.end, game: 'story' }), cards: slugs } as Exercise,
    ];
  }
  if (l.mix === 'talks') {
    const first = TALKS.map((t) => ({ t, sets: shuffle(t.sets, r) })), more = shuffle(first, r).slice(0, 3), every = PLACES.map((_, k) => k);
    const one = ({ t, sets }: (typeof first)[number], i: number) => table.talk(sets[i], t.at, t.ask, r);
    return [...first.flatMap((x) => [{ t: 'teach', cards: [], step: { t: 'teach', title: x.t.title, text: x.t.text, art: [], seats: x.t.at } } as Exercise, one(x, 0)]), table.lay(shuffle(every, r).slice(0, 5), every, 'asks', r), ...more.map((x) => one(x, 1))];
  }
  if (l.mix === 'table') {
    const mine = l.seats!, every = PLACES.map((_, k) => k), known = every.slice(0, mine.length ? mine[mine.length - 1] + 1 : 10), before = known.filter((k) => !mine.includes(k)), deck = shuffle(l.again!, r), any1 = (n: number) => shuffle(known, r).slice(0, n);
    const teach = (k: number): Exercise => ({ t: 'teach', cards: [], step: { t: 'teach', title: PLACES[k].title, text: PLACES[k].text, art: [], seats: [k] } });
    if (!mine.length) { const a = any1(8); return [table.lay(every, [], 'name', r), table.here(a[0], deck[0], r), table.asks(a[1], known, r), table.name(a[2], known, r), table.here(a[3], deck[1], r), table.asks(a[4], known, r), table.lay(shuffle(every, r), [], 'asks', r), table.name(a[5], known, r), table.here(a[6], deck[2], r), table.asks(a[7], known, r)]; }
    if (mine.length === 2) { const h = shuffle(HEARTS, r), two = (x: Talk) => table.talk(x, [0, 1], 'Read these two as one', r); return [teach(0), table.here(0, deck[0], r), teach(1), table.here(1, deck[1], r), table.lay([0, 1], [], 'name', r), two(h[0]), table.asks(0, known, r), two(h[1]), table.asks(1, known, r), two(h[2])]; }
    const [a, b, c, d] = mine, old = any1(2);
    return [teach(a), table.here(a, deck[0], r), teach(b), table.asks(b, known, r), table.lay([a, b], before, 'name', r), teach(c), table.here(c, deck[1], r), teach(d), table.asks(d, known, r), table.lay(mine, before, 'name', r), table.name(old[0], known, r), table.here(old[1], deck[2], r), table.lay(shuffle(mine, r), before, 'asks', r)];
  }
  if (l.mix === 'who') {
    const c = shuffle(l.again!, r), pair = pick(APART.filter((x) => x.pair.every((s) => c.includes(s))), 2, r), who = (i: number) => make.who(c[i], r, l.again!);
    return [who(0), who(1), who(2), make.apart(pair[0], r), who(3), who(4), make.pairs(c.slice(4)), who(5), make.apart(pair[1], r), who(6), who(7)];
  }
  if (l.mix === 'pattern') {
    const n = shuffle(TEN, r), three = pick(TEN.filter((x) => x > 1), 4, r), suits = shuffle(SUITS, r);
    const match: Exercise = { t: 'pairs', cards: [], ask: 'Match each card to its idea', pairs: three.map((x, i) => { const s = suits.map((y) => y.id).find((y, k) => k >= i && !OFF_PATTERN.includes(pip(y, x))) ?? 'cups'; return [pip(s, x), NUMBERS[x - 1].idea]; }), why: 'Whatever the suit, the number keeps its idea.' };
    return [buildCard(n[0], r), oddOne(r, 'number'), buildCard(n[1], r), buildCard(n[2], r), oddOne(r, 'suit'), match, buildCard(n[3], r), oddOne(r, 'number'), buildCard(n[4], r), buildCard(n[5], r)];
  }
  if (l.mix === 'order') {
    const c = l.again!, n = c.length, x = shuffle(c, r), told = pick(c.flatMap(tales), 3, r).map((t) => make.tale(t, r));
    if (n > 8) {   // the whole journey: a few steps from all along it, and tales between
      const some = () => pick(c, 4, r).sort();
      return [make.order(some(), r), told[0], make.name(x[0], r), make.order(some(), r), told[1], make.symbol(x[1], r), make.pairs(x.slice(2, 6)), told[2], make.order([c[0], c[7], c[14], c[21]], r)];
    }
    return [make.order(c.slice(0, 4), r), told[0] ?? make.name(x[0], r), make.meaning(x[1], r), make.order(c.slice(-4), r), told[1] ?? make.swipe(x[2], r), make.symbol(x[3], r), told[2] ?? make.reading(x[4], r), make.pairs(x.slice(-4)), make.order([c[0], c[2], c[n - 3], c[n - 1]], r)];
  }
  if (l.mix === 'spread') {
    const { q, intro, sets, places, end: last, say = SAY } = READINGS[l.id], set = pick(sets, 1, r)[0], rest = shuffle(l.again!.filter((s) => !set.cards.includes(s)), r);
    const { turned } = set, over = (at: number) => !!turned?.includes(at);
    const laid = set.cards.map((s, at): Exercise => {
      const others = pick(l.again!.filter((x) => !set.cards.includes(x)), 2, r).map((x) => say[x]), rev = over(at);
      // where cards lie both ways up, the same card the other way is always one of the answers
      if (turned && TURNS[s]) others[0] = rev ? say[s] : TURNS[s].say;
      return choice(s, { label: rev ? TURNS[s].say : say[s] }, others.map((label) => ({ label })), r, { ask: `${title(s)}${rev ? ', reversed,' : ','} in the place “${places[at]}”`, laid: { slugs: set.cards, at, places, turned }, why: rev ? TURNS[s].why : why(s) });
    });
    const end = { ...choice(set.cards[0], { label: set.together }, set.wrong.map((label) => ({ label })), r, { ask: 'Now read them as one story', laid: { slugs: set.cards, at: -1, places, turned }, why: last }), cards: set.cards } as Exercise;
    const people = l.again === COURT ? [...rest.slice(0, 4).map((s) => make.who(s, r, COURT)), any(rest[4], r, 3), any(rest[5], r, 5), make.who(rest[6], r, COURT)] : null;
    const both = turned ? rest.filter((s) => TURNS[s]) : null;
    const first = both ? [make.turn(both[0], r, true), make.way(both[1]), make.turn(both[2], r, false), make.saying(both[3], r), make.way(both[4]), make.turn(both[5], r)] : people ?? (l.glimpse ? [oddOne(r, 'number'), buildCard(1 + Math.floor(r() * 5), r), oddOne(r, 'suit'), buildCard(6 + Math.floor(r() * 5), r)] : [WANDS, CUPS, SWORDS, FORTY].includes(l.again!) ? [make.walk(l.again === FORTY ? PENTACLES : l.again!, r), ...rest.slice(0, 3).map((s, i) => any(s, r, [3, 5, 4][i]))] : null);
    return [...(first ?? rest.slice(0, places.length > 3 ? 7 : 4).map((s, i) => any(s, r, [3, 6, 2, 5, 0, 7, 1][i]))), { t: 'spread', cards: [], q, intro, slugs: set.cards, places, turned }, ...laid, end];
  }
  // a lesson with new cards: each is met, looked at and asked about, with older cards woven between
  const [a, b] = l.meet!, old = shuffle(l.again ?? [], r), sym = make.symbol(a, r), last = l.meet![l.meet!.length - 1];
  // the later trumps are also told apart from the ones they are taken for, and cleared of what is said about them
  const told = new Set<unknown>(), fresh = (s: string) => pick(twins(s, last).filter((x) => !told.has(x)), b ? 1 : 2, r).map((x) => { told.add(x); return x; });   // no pair twice in one lesson
  const extra = l.meet!.flatMap((s) => [...fresh(s).map((x) => make.apart(x, r, s)), ...pick(myths(s), 1, r).map((m) => make.myth(m))]);
  // a card met alone: more time with it, and with the ones around it
  if (!b) return [
    { t: 'meet', cards: [], slug: a }, sym, make.meaning(a, r), any(old[0], r), make.which(a, r), extra[0], make.swipe(a, r), make.pairs(shuffle([...old, a], r)),
    make.symbol(a, r, sym.t === 'symbol' ? sym.sym.name : undefined), any(old[1], r), ...extra.slice(1), ...tales(a).map((t) => make.tale(t, r)), make.reading(a, r),
  ];
  const known = [...old, a, b], symB = make.symbol(b, r), people = COURT.slice(0, COURT.indexOf(b) + 1);
  const who = (s: string) => (people.length >= 4 ? [make.who(s, r, people)] : []);   // once there are four to choose between
  return [
    { t: 'meet', cards: [], slug: a }, sym, make.meaning(a, r), ...(old[0] ? [any(old[0], r)] : []),
    { t: 'meet', cards: [], slug: b }, symB, make.which(b, r), make.swipe(a, r),
    ...(known.length >= 4 ? [make.pairs(shuffle(known, r))] : [make.name(a, r)]),
    ...(who(b)[0] ? [] : [make.name(b, r)]), ...who(b), ...extra, ...who(a), make.symbol(b, r, symB.t === 'symbol' ? symB.sym.name : undefined), ...(old[1] && !extra.length ? [any(old[1], r)] : []), make.reading(a, r), make.reading(b, r),
  ];
}
/** A practice round over cards already met: the ones that need it most, each asked a different way. */
export function buildPractice(slugs: string[], r: Rng = Math.random): Exercise[] {
  const out: Exercise[] = [], ask = slugs.slice(0, 8);
  const turn = Math.floor(r() * 6);
  for (let i = 0; out.length < Math.max(6, Math.min(8, ask.length)); i++) out.push(any(ask[i % ask.length], r, turn + i + Math.floor(i / ask.length)));
  return out;
}
/** The four suits set against each other: one number at a time, and the look-alikes between them. `need` lists the cards, neediest first. */
export function buildCrossed(need: string[], r: Rng = Math.random): Exercise[] {
  const n = shuffle(TEN, r), alike = pick(CROSSED, 2, r), say = READINGS['u9-8'].say!;
  const four = (i: number) => SUITS.map((x) => pip(x.id, i));
  /** One of the two in a set of four that need it most, and the other three. */
  const one = (i: number): [string, string[]] => { const s = pick([...four(i)].sort((a, b) => need.indexOf(a) - need.indexOf(b)).slice(0, 2), 1, r)[0]; return [s, four(i).filter((x) => x !== s)]; };
  const word = (i: number) => NUMBERS[i - 1].word;
  const which = (i: number) => { const [s, rest] = one(i); return choice(s, { label: '', img: s }, rest.map((img) => ({ label: '', img })), r, { ask: `Which ${word(i)} is “${up(s)}”?`, why: why(s) }); };
  const carry = (i: number) => { const [s, rest] = one(i); return choice(s, { label: up(s) }, rest.map((x) => ({ label: up(x) })), r, { ask: `Four ${NUMBERS[i - 1].many}, four meanings. Which is this one’s?`, slug: s, why: why(s) }); };
  const says = (i: number) => { const [s, rest] = one(i); return choice(s, { label: '', img: s }, rest.map((img) => ({ label: '', img })), r, { ask: `${say[s]}: which ${word(i)}?`, why: why(s) }); };
  // the first of a card's words that none of the other three has: both the Fives of Wands and Swords begin with conflict
  const own = (x: string, rest: string[]) => { const w = up(x).split(' · ').find((y) => !rest.some((z) => z !== x && up(z).toLowerCase().includes(y.toLowerCase())))!; return w[0].toUpperCase() + w.slice(1); };
  const match = (i: number): Exercise => { const c = shuffle(four(i), r); return { t: 'pairs', cards: c, ask: `Match the four ${NUMBERS[i - 1].many} to their words`, pairs: c.map((x) => [x, own(x, c)]), why: `One number, four suits: ${NUMBERS[i - 1].idea.toLowerCase()} in fire, water, air and earth.` }; };
  return [which(n[0]), carry(n[1]), make.apart(alike[0], r), match(n[2]), says(n[3]), oddOne(r, 'number'), which(n[4]), make.apart(alike[1], r), carry(n[5]), buildCard(n[6], r), match(n[7]), says(n[8])];
}
export const buildDay = (slug: string, r: Rng = Math.random): Exercise[] => [{ t: 'meet', cards: [], slug }, make.meaning(slug, r), make.swipe(slug, r), make.name(slug, r)];
/** One question of a speed round: a card and two meanings, or a meaning and two cards. */
export function quick(slugs: string[], r: Rng = Math.random, not?: string): Extract<Exercise, { t: 'choice' }> {
  const s = pick(slugs.filter((x) => x !== not), 1, r)[0], other = pick(slugs.filter((x) => x !== s), 1, r)[0];
  return (r() < 0.6
    ? choice(s, { label: up(s) }, [{ label: up(other) }], r, { ask: 'Quick: what does it carry?', slug: s, why: why(s) })
    : choice(s, { label: '', img: s }, [{ label: '', img: other }], r, { ask: up(s), why: why(s) })) as Extract<Exercise, { t: 'choice' }>;
}
/** The same for cards that land either way up: what does this one carry, lying as it does? */
export function quickTurned(slugs: string[], r: Rng = Math.random, not?: string): Extract<Exercise, { t: 'choice' }> {
  const s = pick(slugs.filter((x) => x !== not), 1, r)[0], rev = r() < 0.5, i = cardInfo(s);
  return choice(s, { label: rev ? i.reversed : i.upright }, [{ label: rev ? i.upright : i.reversed }], r, { ask: 'Which way up is it?', slug: s, rev, why: rev ? TURNS[s]?.why ?? why(s) : why(s) }) as Extract<Exercise, { t: 'choice' }>;
}
/** A missed round, asked again at the end with its answers in a new order. */
export function again(x: Exercise, r: Rng = Math.random): Exercise {
  if (x.t === 'choice') { if (x.game === 'myth' || x.game === 'way') return { ...x }; const right = x.opts[x.a], opts = shuffle(x.opts, r); return { ...x, opts, a: opts.indexOf(right), slow: false }; }
  if (x.t === 'who') { const right = x.opts[x.a], opts = shuffle(x.opts, r); return { ...x, opts, a: opts.indexOf(right) }; }
  if (x.t === 'order') return make.order(x.slugs, r);
  if (x.t === 'walk') return make.walk(x.slugs, r);
  if (x.t === 'lay') { const seats = x.missed?.length ? x.missed : x.seats; return { ...x, seats, set: [...x.set, ...x.seats.filter((k) => !seats.includes(k))], missed: undefined }; }
  if (x.t === 'wheel') { const slugs = x.missed?.length ? x.missed : x.slugs; return { ...x, slugs: shuffle(slugs, r), lit: [...x.lit, ...x.slugs.filter((s) => !slugs.includes(s))], missed: undefined }; }   // only what was missed
  return x;
}
/** The cards most in need of practice: those past their day first, then the least well known. */
export function needPractice(cards: Record<string, { b: number; d: string }>, n = 8): string[] {
  return Object.entries(cards).sort(([, a], [, b]) => a.d.localeCompare(b.d) || a.b - b.b).slice(0, n).map(([s]) => s);
}
