// The Tree: the Kabbalah course, as the Hermetic Qabalah of the Golden Dawn teaches it. Ten units climb from the foot of the
// Tree of Life to its crown, and end with the learner's own. Lessons are built with the random source passed in, so they come
// out differently each time and the tests can check every one they could make.
import { PATHS, SEPHIROTH } from '../cards';
import { FACTS, NEEDS, PILLARS, PILLAR_IDS, PLURAL, SIDES, SKIPPED, STORIES, WORLDS, WORLD_IDS, SUITS, aCard, cardName, court, near, pillarOf, slugOf, worldOf, type PillarId, type WorldId } from './facts';
import { FITS, arcanum, climb, follow, theCard } from './arcana';
import { SAMPLE, climbAlong, inWords, lampsOf, nameOf, pathsOf, signOfOwn, standsIn, type Own } from './own';
import { ALIKE, ALIKE_LATER, AT_END, DOUBLES, FINAL_IDS, FIRST, LETTERS, LETTER_IDS, MOTHERS, SINGLES, cardOf, nearMeans, sameSound, type FinalId, type LetterId } from './letters';

export type Rng = () => number;
export interface Sphere { n: number; name: string; meaning: string; /** How it is said. */ say: string; /** What it is, in everyday words, and the same in a few. */ line: string; brief: string }
const WORDS: Record<number, [string, string, string]> = {
  1: ['KETH-er', 'The single point where everything begins, before it is anything in particular.', 'Where everything begins'],
  2: ['HOKH-mah', 'The first flash of an idea, before there are words for it.', 'The first flash of an idea'],
  3: ['BEE-nah', 'What gives an idea its shape, so that it can become real.', 'What gives an idea its shape'],
  4: ['HESS-ed', 'Kindness and plenty: the part of you that says yes.', 'Kindness and plenty'],
  5: ['geh-BOO-rah', 'Strength and limits: the part of you that says no.', 'Strength and limits'],
  6: ['TIF-a-reth', 'The centre, where everything above and below is brought into balance.', 'The centre, in balance'],
  7: ['NET-zakh', 'Feeling: desire, art, love, and the will to keep going.', 'Feeling and desire'],
  8: ['HODE', 'Thinking: words, names, numbers and plans.', 'Thinking and words'],
  9: ['yeh-SODE', 'Dreams, moods and habits, just beneath the surface of things.', 'Dreams and habits'],
  10: ['mal-KOOTH', 'The world you can touch: the ground, your body, your home.', 'The world you can touch'],
};
/** The ten spheres by number, from the crown down. */
export const SPHERES: Sphere[] = SEPHIROTH.map((s) => ({ n: s.n, name: s.name, meaning: s.meaning, say: WORDS[s.n][0], line: WORDS[s.n][1], brief: WORDS[s.n][2] }));
export const sphere = (n: number) => SPHERES[n - 1];
const ALL = SPHERES.map((s) => s.n);
/** The spheres joined to this one by a path. */
export const joined = (n: number) => PATHS.flatMap((p) => (p.from === n ? [p.to] : p.to === n ? [p.from] : [])).sort((a, b) => a - b);
/** The fewest paths from one sphere to another. */
export function steps(from: number, to: number): number {
  const seen = new Map([[from, 0]]), queue = [from];
  for (let i = 0; i < queue.length; i++) for (const k of joined(queue[i])) if (!seen.has(k)) { seen.set(k, seen.get(queue[i])! + 1); queue.push(k); }
  return seen.get(to)!;
}

/** How a drawing of the Tree looks. Each lamp is dark, clear glass, tinted with its colour, or lit. */
export type Glow = 'dark' | 'glass' | 'tint' | 'lit';
export interface Fig {
  /** How every lamp looks, and those that look otherwise. */
  base?: Glow; lit?: number[]; tint?: number[];
  names?: number[] | 'all'; nums?: boolean;
  /** A ring round these lamps; the zigzag of the lightning flash; and the lines between lamps. */
  hot?: number[]; flash?: boolean; paths?: boolean;
  /** Lamps that show the sign of what they hold; and the only beams that may light, when not all of them may. */
  marks?: number[]; beams?: [number, number][];
  /** Daath, the hidden sphere: a dotted ring in the gap below the top three. Bright when it is what is being shown. */
  gap?: boolean | 'bright';
  /** The pillars that stand behind the lamps as soft columns of light, and those of them that are bright. */
  pillars?: PillarId[]; strong?: PillarId[];
  /** The worlds, as soft bands of colour across the Tree; whether they are bright; and their letters beside them. */
  worlds?: WorldId[]; vivid?: boolean; letters?: boolean;
  /** Letters in their places on the paths, those with a clear ring, and those that shine; whether every path glows in its letter’s colour; or, in a small drawing, letters stacked over a dim Tree. */
  runes?: LetterId[]; rings?: LetterId[]; bright?: LetterId[]; glow?: boolean; stack?: LetterId[];
  /** Paths that have been walked, which carry a clear white line; and whether one small light climbs from the ground to the crown. */
  walked?: LetterId[]; climb?: boolean;
  /** The learner's own paths, which shine brighter than the rest; whether the rest stand back for them; and a soft halo behind the whole Tree. */
  mine?: LetterId[]; shine?: boolean; halo?: boolean;
}
export interface Opt { label: string; /** A lamp shown beside the words, or the sign of what a sphere holds, or a tarot card in place of the words. */ lamp?: number; sign?: string; card?: string; /** Or one of the pillars, small. */ pillar?: PillarId; /** Or one of the worlds, by its element or by its letter. */ world?: WorldId; letter?: WorldId; /** Or a Hebrew letter: beside its name, or in place of it. */ rune?: LetterId; bare?: boolean }
export type Ex =
  /** Something new, with a drawing of the Tree, or one sphere shown large, or one thing that belongs to a sphere. */
  | { t: 'teach'; title: string; text: string; fig?: Fig; /** A tarot card, shown large. */ card?: string; /** The letter of a world, shown large, or all four together. */ letter?: WorldId | 'all'; /** A Hebrew letter with the picture of its name, or with what it carries; or several, side by side. */ rune?: LetterId; holds?: boolean; runes?: LetterId[]; /** The letters that change at the end of a word. */ finals?: boolean; /** A path, with its card and the two lamps it joins. */ path?: LetterId; sphere?: number; of?: 'sign' | 'cards' | 'angel' | 'duo' | 'sides' | 'court' | 'reflect' }
  | { t: 'choice'; ask: string; opts: Opt[]; a: number; why: string; fig?: Fig; quote?: string; sp?: number; /** A letter shown large, as it is or as it ends a word, and the letter this is about. */ rune?: LetterId; final?: FinalId; /** A tarot card shown above the question. */ card?: string; lt?: LetterId }
  /** Draw a letter, by following its lines. */
  | { t: 'trace'; ask: string; lt: LetterId; why: string }
  /** Tap the right lamp on the Tree. */
  | { t: 'tap'; ask: string; ok: number; why: string; fig: Fig; sp?: number }
  | { t: 'pairs'; ask: string; pairs: { lamp?: number; rune?: LetterId; l?: string; r: string }[]; why: string }
  /** Build the Tree: put these lamps in their places, each told by its name or its meaning. The others are there already. */
  | { t: 'place'; ask: string; lamps: number[]; by: 'name' | 'meaning' | 'planet'; there?: number[]; /** Pillars that light once all their lamps are in place. */ raise?: PillarId[]; /** Worlds that light in the same way. */ fill?: WorldId[]; why: string }
  /** Walk the paths: from one lamp to another in no more than so many steps. */
  | { t: 'walk'; ask: string; from: number; to: number; most: number; /** Or along the paths of these cards, in turn. */ via?: LetterId[]; why: string }
  /** Lay these cards on their paths, in one part of the Tree, from its top edge to its bottom one. */
  | { t: 'lay'; ask: string; cards: LetterId[]; part: [number, number]; why: string };
export const SCORED = (x: Ex) => x.t !== 'teach';
export interface Lesson {
  id: string; title: string; kind: 'lesson' | 'boss'; about: string;
  /** What it changes on the learner's Tree, in words; the spheres it is about; and how its small drawing looks. */
  lights: string; spheres?: number[]; pic: Fig;
  /** The letters it teaches; and the paths it walks. */ runes?: LetterId[]; paths?: LetterId[];
  /** The one sphere a lesson goes into, which it lights. */ deep?: number;
  /** Its rounds. The last unit is about the learner's own three paths. */
  build(r: Rng, own?: Own[]): Ex[];
}
export interface Unit { id: string; name: string; line: string; /** Its colour, and the bright one for its lines. */ hue: [string, string]; lessons: Lesson[]; /** What is said when it is finished: a title, and what was learned. The last unit has an ending of its own. */ won?: [string, string] }

// ---------- the makers ----------
export const shuffle = <T>(list: readonly T[], r: Rng): T[] => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = <T>(a: readonly T[], r: Rng): T => a[Math.floor(r() * a.length)];
const mix = (right: Opt, wrong: Opt[], r: Rng) => { const opts = shuffle([right, ...wrong], r); return { opts, a: opts.indexOf(right) }; };
/** Other spheres to choose between: from those met if there are enough, and otherwise from all ten. */
const others = (n: number, k: number, r: Rng, from: number[], not: number[] = []) => { const ok = (x: number) => x !== n && !not.includes(x), near = shuffle(from.filter(ok), r); return [...near, ...shuffle(ALL.filter((x) => ok(x) && !near.includes(x)), r)].slice(0, k); };
const lamp = (n: number): Opt => ({ label: sphere(n).name, lamp: n });
const list = (a: string[]) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}`);
const is = (n: number) => `${sphere(n).name} is ${sphere(n).meaning}. ${sphere(n).line}`;
const small = (s: string) => s[0].toLowerCase() + s.slice(1);
/** The four lower lamps, from the foot up. */
const LOWER = [10, 9, 8, 7];
/** Those and the three in the middle. */
const SEVEN = [...LOWER, 6, 5, 4], TEN = [...SEVEN, 3, 2, 1];
/** The spheres to choose between when one is asked about: the lower four, and every one above them as far as it has been climbed. */
const upTo = (n: number) => TEN.filter((k) => k >= Math.min(n, 7));
const PLANETS: Opt[] = [['The Moon', 'moon'], ['Mercury', 'mercury'], ['Venus', 'venus'], ['The Sun', 'sun'], ['Mars', 'mars'], ['Jupiter', 'jupiter'], ['Saturn', 'saturn']].map(([label, sign]) => ({ label, sign }));
const signOpt = (n: number): Opt => ({ label: FACTS[n].planet, sign: FACTS[n].sign });
const ECHO: Record<number, string> = { 6: 'The Sun shines in Tiphareth, and Yesod reflects it, as the Moon does.', 5: 'Limits in Geburah become clear thinking in Hod.', 4: 'Kindness in Chesed becomes love in Netzach.' };
const NUMBER = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
const pillarOpt = (id: PillarId): Opt => ({ label: PILLARS[id].short, pillar: id });
const worldOpt = (id: WorldId): Opt => ({ label: WORLDS[id].name, world: id });
const cap = (t: string) => t[0].toUpperCase() + t.slice(1);
const the = (id: PillarId) => PILLARS[id].name.replace('The', 'the');
/** The three pairs that face each other across the Tree. */
const ACROSS: Record<number, number> = { 2: 3, 3: 2, 4: 5, 5: 4, 7: 8, 8: 7 };
export const make = {
  meet: (n: number): Ex => ({ t: 'teach', title: sphere(n).name, text: sphere(n).line, sphere: n }),
  ask: (ask: string, right: string, wrong: string[], why: string, r: Rng, more: { fig?: Fig; sp?: number } = {}): Ex => ({ t: 'choice', ask, ...mix({ label: right }, wrong.map((label) => ({ label })), r), why, ...more }),
  /** One lamp ringed on the Tree: which is it? */
  which: (r: Rng, n: number, met: number[]): Ex => ({ t: 'choice', ask: 'Which sphere is this?', ...mix({ label: sphere(n).name }, others(n, 3, r, met).map((k) => ({ label: sphere(k).name })), r), why: is(n), fig: { base: 'glass', lit: [n], hot: [n] }, sp: n }),
  means: (r: Rng, n: number, met: number[]): Ex => ({ t: 'choice', ask: `What does ${sphere(n).name} mean?`, ...mix({ label: sphere(n).meaning }, others(n, 3, r, met).map((k) => ({ label: sphere(k).meaning })), r), why: is(n), sp: n }),
  named: (r: Rng, n: number, met: number[]): Ex => ({ t: 'choice', ask: `Which sphere is called ${sphere(n).meaning}?`, ...mix(lamp(n), others(n, 3, r, met).map(lamp), r), why: is(n), sp: n }),
  about: (r: Rng, n: number, met: number[]): Ex => ({ t: 'choice', ask: 'Which sphere is this?', quote: sphere(n).line, ...mix(lamp(n), others(n, 3, r, met).map(lamp), r), why: is(n), sp: n }),
  find: (n: number): Ex => ({ t: 'tap', ask: `Find ${sphere(n).name}, ${sphere(n).meaning}`, ok: n, why: sphere(n).line, fig: { base: 'glass' }, sp: n }),
  number: (r: Rng, n: number): Ex => ({ t: 'choice', ask: `Which number is ${sphere(n).name}?`, ...mix({ label: String(n) }, shuffle(ALL.filter((k) => k !== n && Math.abs(k - n) <= 4), r).slice(0, 3).map((k) => ({ label: String(k) })), r), why: `${sphere(n).name} is number ${NUMBER[n]}, counting down from the top.`, sp: n }),
  /** Where the lightning flash goes after this sphere. */
  after: (n: number): Ex => ({ t: 'tap', ask: `The flash has reached ${sphere(n).name}. Tap where it goes next.`, ok: n + 1, why: `${sphere(n).name} is number ${NUMBER[n]}, and ${sphere(n + 1).name} is number ${NUMBER[n + 1]}.`, fig: { base: 'glass', lit: [n], hot: [n], names: 'all' }, sp: n + 1 }),
  join: (r: Rng, n: number): Ex => { const near = joined(n), far = ALL.filter((k) => k !== n && !near.includes(k)), k = pick(near, r); return { t: 'choice', ask: `Which sphere does a path join to ${sphere(n).name}?`, ...mix(lamp(k), shuffle(far, r).slice(0, 3).map(lamp), r), why: `Paths join ${sphere(n).name} to ${list(near.map((x) => sphere(x).name))}.`, sp: n }; },
  pairs: (r: Rng, four: number[], of: 'meaning' | 'brief' = 'meaning'): Ex => ({ t: 'pairs', ask: of === 'meaning' ? 'Match each sphere to its meaning' : 'Match each sphere to what it holds', pairs: shuffle(four, r).map((n) => ({ lamp: n, r: sphere(n)[of] })), why: `${list([...four].sort((a, b) => b - a).map((n) => `${sphere(n).name} ${of === 'meaning' ? `is ${sphere(n).meaning}` : `is ${sphere(n).brief.toLowerCase()}`}`))}.` }),
  place: (r: Rng, lamps: number[], by: 'name' | 'meaning' | 'planet' = 'name', there?: number[]): Ex => ({ t: 'place', ask: lamps.length === 10 ? 'Build the whole Tree' : 'Build this part of the Tree', lamps: shuffle(lamps, r), by, there, why: lamps.length === 10 ? 'All ten, each in its own place.' : `${list([...lamps].sort((a, b) => b - a).map((n) => sphere(n).name))}: every one in its place.` }),
  walk: (from: number, to: number): Ex => { const most = steps(from, to); return { t: 'walk', ask: `Walk from ${sphere(from).name} to ${sphere(to).name} in ${NUMBER[most]} step${most > 1 ? 's' : ''}`, from, to, most, why: `${NUMBER[most][0].toUpperCase()}${NUMBER[most].slice(1)} path${most > 1 ? 's' : ''} from ${sphere(from).name} to ${sphere(to).name}.` }; },
  // what belongs to a sphere (facts.ts)
  moment: (r: Rng, n: number, from = upTo(n)): Ex => ({ t: 'choice', ask: `Which of these belongs to ${sphere(n).name}?`, ...mix({ label: pick(FACTS[n].moments, r) }, shuffle(from.filter((k) => k !== n && !near('moments', n, k)), r).slice(0, 3).map((k) => ({ label: pick(FACTS[k].moments, r) })), r), why: is(n), sp: n }),
  whose: (r: Rng, n: number, met = upTo(n)): Ex => ({ t: 'choice', ask: 'Which sphere is this?', quote: `${pick(FACTS[n].moments, r)}.`, ...mix(lamp(n), others(n, 3, r, met, ALL.filter((k) => near('moments', n, k))).map(lamp), r), why: is(n), sp: n }),
  planet: (r: Rng, n: number): Ex => ({ t: 'choice', ask: PLANETS.some((p) => p.sign === FACTS[n].sign) ? `Which planet belongs to ${sphere(n).name}?` : `What does ${sphere(n).name} hold, in place of a planet?`,
    ...mix(signOpt(n), n === 10 ? LOWER.filter((k) => k !== n).map(signOpt) : shuffle([...PLANETS, ...(n < 3 ? [signOpt(10)] : []), ...(n < 2 ? [signOpt(2)] : [])].filter((p) => p.sign !== FACTS[n].sign), r).slice(0, 3), r), why: FACTS[n].planetLine, sp: n }),
  tapPlanet: (n: number): Ex => ({ t: 'tap', ask: `Tap the lamp of ${FACTS[n].ofPlanet}`, ok: n, why: `${sphere(n).name} is the sphere of ${FACTS[n].ofPlanet}.`, fig: { base: 'glass' }, sp: n }),
  trait: (r: Rng, n: number, of: 'strength' | 'shadow'): Ex => { const right = FACTS[n][of], wrong = [...new Set([FACTS[n][of === 'strength' ? 'shadow' : 'strength'], ...upTo(n).map((k) => FACTS[k][of])])].filter((t) => t && t !== right);
    return { t: 'choice', ask: `What is the ${of} of ${sphere(n).name}?`, ...mix({ label: right }, shuffle(wrong, r).slice(0, 3).map((label) => ({ label })), r), why: `${right}. ${of === 'strength' ? FACTS[n].strengthLine : FACTS[n].shadowLine}`, sp: n }; },
  /** Only the two highest spheres have no shadow. */
  clear: (r: Rng, n: number): Ex => ({ t: 'choice', ask: 'Which of these spheres has no shadow?', ...mix(lamp(n), shuffle(TEN.filter((k) => k > 2), r).slice(0, 3).map(lamp), r), why: `${sphere(n).name} has none. Nothing there has taken a shape yet, so nothing has gone wrong.`, sp: n }),
  /** Someone who shows its strength, or its shadow. */
  act: (r: Rng, n: number, of: 'does' | 'slips'): Ex => { const wrong = shuffle(upTo(n).filter((k) => k !== n && !near(of, n, k) && FACTS[k][of].length), r); return { t: 'choice', ask: `Who shows the ${of === 'does' ? 'strength' : 'shadow'} of ${sphere(n).name}?`, ...mix({ label: pick(FACTS[n][of], r) }, (wrong.length >= 3 ? wrong.slice(0, 3).map((k) => pick(FACTS[k][of], r)) : shuffle(wrong.flatMap((k) => FACTS[k][of]), r).slice(0, 3)).map((label) => ({ label })), r), why: of === 'does' ? `${FACTS[n].strength}: ${small(FACTS[n].strengthLine)}` : `${FACTS[n].shadow}: ${small(FACTS[n].shadowLine)}`, sp: n }; },
  card: (r: Rng, n: number): Ex => { const right = slugOf(n, pick(SUITS, r)), suits = shuffle(SUITS, r); return { t: 'choice', ask: `Which card belongs to ${sphere(n).name}?`, ...mix({ label: cardName(right), card: right }, shuffle(ALL.filter((k) => k !== n && k > 1), r).slice(0, 3).map((k, i) => { const s = slugOf(k, suits[i]); return { label: cardName(s), card: s }; }), r), why: `The ${cardName(right)} is ${aCard(n)}, and the ${PLURAL[n]} belong to ${sphere(n).name}, sphere number ${NUMBER[n]}.`, sp: n }; },
  courts: (r: Rng, n: number): Ex => { const c = court(n)!, suit = pick(SUITS, r), card = (rank: number): Opt => ({ label: cardName(slugOf(rank, suit)), card: slugOf(rank, suit) }); return { t: 'choice', ask: `Which court card belongs to ${sphere(n).name}?`, ...mix(card(c.rank), [11, 12, 13, 14].filter((k) => k !== c.rank).map(card), r), why: `The four ${c.name} belong to ${sphere(n).name}${n === 6 ? ', in the middle of the Tree' : ''}.`, sp: n }; },
  angel: (r: Rng, n: number): Ex => ({ t: 'choice', ask: `Which archangel belongs to ${sphere(n).name}?`, ...mix({ label: FACTS[n].angel }, shuffle(upTo(n).filter((k) => k !== n), r).slice(0, 3).map((k) => ({ label: FACTS[k].angel })), r), why: FACTS[n].angelLine, sp: n }),
  /** Everything about one sphere, matched up. */
  parts: (r: Rng, n: number): Ex => ({ t: 'pairs', ask: `Match what belongs to ${sphere(n).name}`, pairs: shuffle([['Strength', FACTS[n].strength], FACTS[n].shadow ? ['Shadow', FACTS[n].shadow] : ['Holds', FACTS[n].planet], ['Archangel', FACTS[n].angel], ['Tarot cards', `The ${PLURAL[n]}`]], r).map(([l, right]) => ({ l, r: right })), why: `${FACTS[n].strength} is the strength of ${sphere(n).name}, and ${FACTS[n].shadow ? `${FACTS[n].shadow.toLowerCase()} is its shadow` : 'it has no shadow'}.` }),
  /** Four spheres from those given, matched to one thing that belongs to each. Two have no shadow, and two share a strength. */
  belongs: (r: Rng, of: 'planet' | 'strength' | 'shadow' | 'angel' | 'cards' | 'court', from = LOWER): Ex => {
    const four = from.filter((n) => !(of === 'shadow' && n < 3) && !(of === 'strength' && n === 2 && from.includes(6))).slice(0, 4), say = (n: number) => (of === 'cards' ? `The ${PLURAL[n]}` : of === 'court' ? `The ${court(n)!.name}` : FACTS[n][of]);
    const has = (n: number) => (of === 'planet' ? FACTS[n].ofPlanet : of === 'angel' ? FACTS[n].angel : of === 'cards' || of === 'court' ? say(n).replace('The', 'the') : say(n).toLowerCase());
    return { t: 'pairs', ask: `Match each sphere to ${{ planet: 'what it holds', strength: 'its strength', shadow: 'its shadow', angel: 'its archangel', cards: 'its tarot cards', court: 'its court cards' }[of]}`, pairs: shuffle(four, r).map((n) => ({ lamp: n, r: say(n) })), why: `${list([...four].sort((a, b) => b - a).map((n) => `${sphere(n).name} has ${has(n)}`))}.` }; },
  /** One of two spheres that sit across from each other: a moment, and only the two of them to choose from. */
  side: (r: Rng, n: number): Ex => { const [a, b] = SIDES[n] ?? SIDES[n + 1]; return { t: 'choice', ask: `Is this ${sphere(a.n).name} or ${sphere(b.n).name}?`, quote: `${pick(FACTS[n].moments, r)}.`, opts: [lamp(a.n), lamp(b.n)], a: n === a.n ? 0 : 1, why: (n === a.n ? a : b).why, sp: n }; },
  /** The middle lamps each stand straight above a lower one, and are answered by it. */
  below: (n: 4 | 5 | 6): Ex => ({ t: 'tap', ask: `Tap the lamp that echoes ${sphere(n).name}`, ok: n + 3, why: ECHO[n], fig: { base: 'glass', lit: [n], hot: [n], names: [n] }, sp: n + 3 }),
  /** Which pillar a sphere stands on; the three are always offered as they stand, from left to right. */
  stands: (n: number): Ex => ({ t: 'choice', ask: `Which pillar does ${sphere(n).name} stand on?`, opts: PILLAR_IDS.map(pillarOpt), a: PILLAR_IDS.indexOf(pillarOf(n)), why: `${PILLARS[pillarOf(n)].name} holds ${list(PILLARS[pillarOf(n)].spheres.map((k) => sphere(k).name))}.`, sp: n }),
  /** One lamp that stands on a pillar, among three that do not; or the one that does not, among three that do. */
  on: (r: Rng, id: PillarId): Ex => { const n = pick(PILLARS[id].spheres, r); return { t: 'choice', ask: `Which sphere stands on ${the(id)}?`, ...mix(lamp(n), shuffle(ALL.filter((k) => pillarOf(k) !== id), r).slice(0, 3).map(lamp), r), why: `${PILLARS[id].name} holds ${list(PILLARS[id].spheres.map((k) => sphere(k).name))}.`, sp: n }; },
  off: (r: Rng, id: PillarId): Ex => { const n = pick(ALL.filter((k) => pillarOf(k) !== id), r); return { t: 'choice', ask: `Which sphere is not on ${the(id)}?`, ...mix(lamp(n), shuffle(PILLARS[id].spheres, r).slice(0, 3).map(lamp), r), why: `${sphere(n).name} stands on ${the(pillarOf(n))}.`, sp: n }; },
  share: (r: Rng, id: PillarId): Ex => make.ask(`What do the lamps of ${the(id)} share?`, PILLARS[id].share, [...PILLAR_IDS.filter((k) => k !== id).map((k) => PILLARS[k].share), 'They have no paths'], PILLARS[id].shareWhy, r),
  /** Moments out of balance, one for each pillar asked for, and never the same one twice. */
  needs: (r: Rng, ids: PillarId[]): Ex[] => { const when = Object.fromEntries(PILLAR_IDS.map((k) => [k, shuffle(NEEDS[k].when, r)])) as Record<PillarId, string[]>; return ids.map((id) => ({ t: 'choice', ask: 'What does this need?', quote: when[id].pop()!, opts: (['mercy', 'severity', 'middle'] as const).map((k) => ({ label: NEEDS[k].label, pillar: k })), a: ['mercy', 'severity', 'middle'].indexOf(id), why: NEEDS[id].why })); },
  /** The sphere on the other side of the Tree, level with this one. */
  across: (r: Rng, n: number): Ex => { const far = ACROSS[n]; return { t: 'choice', ask: `Which sphere is level with ${sphere(n).name}, on the other side?`, ...mix(lamp(far), shuffle(ALL.filter((k) => k !== n && k !== far), r).slice(0, 3).map(lamp), r), why: `${sphere(n).name} and ${sphere(far).name} are partners. A path runs straight between them.`, sp: far }; },
  raise: (id: PillarId, by: 'name' | 'meaning' | 'planet'): Ex => ({ t: 'place', ask: `Raise ${the(id)}`, lamps: [...PILLARS[id].spheres].reverse(), by, there: ALL.filter((k) => pillarOf(k) !== id), raise: [id], why: `${PILLARS[id].name} stands: ${list(PILLARS[id].spheres.map((k) => sphere(k).name))}.` }),
  temple: (r: Rng): Ex => ({ t: 'pairs', ask: 'Match what goes together', pairs: shuffle([['Boaz', 'The black pillar'], ['Jachin', 'The white pillar'], ['The High Priestess', 'Sits between them'], ['Daath', 'The hidden gap']], r).map(([l, r]) => ({ l, r })), why: 'Boaz is black, Jachin is white, and the High Priestess sits between them.' }),
  priestess: (r: Rng): Ex => { const card = (slug: string): Opt => ({ label: cardName(slug), card: slug }); return { t: 'choice', ask: 'Who sits between the two pillars?', ...mix(card('major-02'), shuffle(['major-01', 'major-03', 'major-04', 'major-09'], r).slice(0, 3).map(card), r), why: 'The High Priestess. The letters on her pillars, B and J, stand for Boaz and Jachin.' }; },
  /** What a world is the world of. */
  worldMeans: (r: Rng, id: WorldId): Ex => make.ask(`What is ${WORLDS[id].name} the world of?`, WORLDS[id].of, WORLD_IDS.filter((k) => k !== id).map((k) => WORLDS[k].of), `${WORLDS[id].name} is the world of ${WORLDS[id].of.toLowerCase()}. ${WORLDS[id].gist}`, r),
  worldNamed: (r: Rng, id: WorldId): Ex => ({ t: 'choice', ask: `Which is the world of ${WORLDS[id].of.toLowerCase()}?`, ...mix(worldOpt(id), WORLD_IDS.filter((k) => k !== id).map(worldOpt), r), why: `${WORLDS[id].name} is the world of ${WORLDS[id].of.toLowerCase()}.` }),
  /** A lamp that belongs to a world, or the world a lamp belongs to; the worlds are always offered from the top down. */
  inWorld: (r: Rng, id: WorldId): Ex => { const n = pick(WORLDS[id].spheres, r); return { t: 'choice', ask: `Which sphere belongs to ${WORLDS[id].name}?`, ...mix(lamp(n), shuffle(ALL.filter((k) => worldOf(k) !== id), r).slice(0, 3).map(lamp), r), why: WORLDS[id].placeLine, sp: n }; },
  homeWorld: (n: number): Ex => ({ t: 'choice', ask: `Which world does ${sphere(n).name} belong to?`, opts: WORLD_IDS.map(worldOpt), a: WORLD_IDS.indexOf(worldOf(n)), why: WORLDS[worldOf(n)].placeLine, sp: n }),
  suit: (r: Rng, id: WorldId): Ex => { const ace = (k: WorldId): Opt => { const card = slugOf(1, WORLDS[k].suit); return { label: cardName(card), card }; }; return { t: 'choice', ask: `Which suit belongs to ${WORLDS[id].name}?`, ...mix(ace(id), WORLD_IDS.filter((k) => k !== id).map(ace), r), why: WORLDS[id].suitLine }; },
  element: (r: Rng, id: WorldId): Ex => ({ t: 'choice', ask: `Which element is ${WORLDS[id].name}?`, ...mix({ label: WORLDS[id].element, sign: WORLDS[id].element }, WORLD_IDS.filter((k) => k !== id).map((k) => ({ label: WORLDS[k].element, sign: WORLDS[k].element })), r), why: WORLDS[id].suitLine }),
  letter: (r: Rng, id: WorldId): Ex => { const opt = (k: WorldId): Opt => ({ label: WORLDS[k].letter, letter: k }); return { t: 'choice', ask: `Which letter of the Name belongs to ${WORLDS[id].name}?`, ...mix(opt(id), WORLD_IDS.filter((k) => k !== id).map(opt), r), why: 'From the top down, the letters are Yod, Heh, Vav and Heh.' }; },
  /** Moments at a stage, one for each world asked for, each from another story. The stages are offered in their order. */
  stages: (r: Rng, ids: WorldId[]): Ex[] => { const from = shuffle([0, 1, 2, 3], r); return ids.map((id, i) => ({ t: 'choice', ask: 'What stage is this?', quote: WORLDS[id].when[from[i % 4]], opts: WORLD_IDS.map((k) => ({ label: WORLDS[k].stage, world: k })), a: WORLD_IDS.indexOf(id), why: WORLDS[id].why })); },
  /** One step of a story: which of the other three comes straight after it? */
  next: (r: Rng, story: number, step: 0 | 1 | 2): Ex => { const say = (k: number): Opt => ({ label: WORLDS[WORLD_IDS[k]].when[story] }); return { t: 'choice', ask: 'What comes next?', quote: say(step).label, ...mix(say(step + 1), [0, 1, 2, 3].filter((k) => k !== step && k !== step + 1).map(say), r), why: `${WORLDS[WORLD_IDS[step]].stage} becomes ${WORLDS[WORLD_IDS[step + 1]].stage.toLowerCase()}. ${WORLDS[WORLD_IDS[step]].name} leads to ${WORLDS[WORLD_IDS[step + 1]].name}.` }; },
  story: (r: Rng, k: number): Ex => ({ t: 'pairs', ask: `Follow ${STORIES[k].name} through the worlds`, pairs: WORLD_IDS.map((id, i) => ({ l: WORLDS[id].name, r: STORIES[k].steps[i] })), why: 'First a spark, then a clear idea, then a plan, then the real thing.' }),
  skipped: (r: Rng, k: number): Ex => ({ t: 'choice', ask: 'Which world is missing here?', quote: SKIPPED[k].when, opts: WORLD_IDS.map(worldOpt), a: WORLD_IDS.indexOf(SKIPPED[k].id), why: SKIPPED[k].why }),
  /** Every world matched to one thing that belongs to it. */
  worlds: (r: Rng, of: 'of' | 'element' | 'suit' | 'letter'): Ex => { const say = (id: WorldId) => (of === 'suit' ? cap(WORLDS[id].suit) : WORLDS[id][of]); return { t: 'pairs', ask: `Match each world to ${{ of: 'what it means', element: 'its element', suit: 'its tarot suit', letter: 'its letter' }[of]}`, pairs: shuffle(WORLD_IDS, r).map((id) => ({ l: WORLDS[id].name, r: say(id) })), why: `${list(WORLD_IDS.map((id) => `${WORLDS[id].name} has ${say(id).replace('The', 'the')}`))}.` }; },
  fill: (id: WorldId, by: 'name' | 'meaning' | 'planet'): Ex => ({ t: 'place', ask: `Fill the world of ${WORLDS[id].name}`, lamps: [...WORLDS[id].spheres].reverse(), by, there: ALL.filter((k) => worldOf(k) !== id), fill: [id], why: WORLDS[id].placeLine }),
  // the letters (letters.ts)
  trace: (k: LetterId, again = false): Ex => ({ t: 'trace', ask: again ? `Draw ${LETTERS[k].name} again` : `Draw ${LETTERS[k].name}`, lt: k, why: tells(k) }),
  runeName: (r: Rng, k: LetterId, met: LetterId[]): Ex => ({ t: 'choice', ask: 'Which letter is this?', rune: k, ...mix({ label: LETTERS[k].name }, rest(r, k, met).map((x) => ({ label: LETTERS[x].name })), r), why: tells(k), lt: k }),
  runeFind: (r: Rng, k: LetterId, met: LetterId[]): Ex => ({ t: 'choice', ask: `Which one is ${LETTERS[k].name}, ${LETTERS[k].mean}?`, ...mix(bare(k), rest(r, k, met).map(bare), r), why: LETTERS[k].look, lt: k }),
  runeMeans: (r: Rng, k: LetterId, met: LetterId[]): Ex => ({ t: 'choice', ask: `What does the letter ${LETTERS[k].name} mean?`, ...mix({ label: LETTERS[k].means }, rest(r, k, met, nearMeans).map((x) => ({ label: LETTERS[x].means })), r), why: LETTERS[k].look, lt: k }),
  runeCard: (r: Rng, k: LetterId, met: LetterId[]): Ex => { const card = (x: LetterId): Opt => ({ label: cardName(cardOf(x)), card: cardOf(x) }); return { t: 'choice', ask: `Which tarot card goes with ${LETTERS[k].name}?`, ...mix(card(k), rest(r, k, met).map(card), r), why: LETTERS[k].carries, lt: k }; },
  runeOf: (r: Rng, k: LetterId): Ex => { const kind = LETTERS[k].kind, own: Opt = { label: LETTERS[k].of, sign: LETTERS[k].sign }; return { t: 'choice', ask: `Which ${{ mother: 'element', double: 'planet', single: 'zodiac sign' }[kind]} goes with ${LETTERS[k].name}?`, ...mix(own, kind === 'single' ? shuffle(SINGLES.filter((x) => x !== k), r).slice(0, 3).map((x) => ({ label: LETTERS[x].of, sign: LETTERS[x].sign })) : kind === 'mother' ? ['Fire', 'Water', 'Air', 'Earth'].filter((e) => e !== own.label).map((e) => ({ label: e, sign: e })) : shuffle(PLANETS.filter((p) => p.sign !== own.sign), r).slice(0, 3), r), why: LETTERS[k].carries, lt: k }; },
  runePath: (r: Rng, k: LetterId, met: LetterId[]): Ex => ({ t: 'choice', ask: 'Which letter sits on this path?', fig: pathFig([k]), ...mix(runeOpt(k), rest(r, k, met).map(runeOpt), r), why: `${LETTERS[k].name} joins ${ends(k)}.`, lt: k }),
  runeEnds: (r: Rng, k: LetterId, from: LetterId[]): Ex => ({ t: 'choice', ask: `Which two lamps does ${LETTERS[k].name} join?`, ...mix({ label: ends(k) }, shuffle(from.filter((x) => x !== k), r).slice(0, 3).map((x) => ({ label: ends(x) })), r), why: `The path of ${LETTERS[k].name} runs between ${ends(k)}.`, lt: k }),
  runeSound: (r: Rng, k: LetterId, met: LetterId[]): Ex => ({ t: 'choice', ask: LETTERS[k].heard, ...mix(bare(k), rest(r, k, met, sameSound).map(bare), r), why: k === 'aleph' ? 'Aleph makes no sound of its own. It is only a breath.' : k === 'ayin' ? 'Most people leave Ayin silent today. It was once a sound made deep in the throat.' : `${LETTERS[k].name} sounds like ${LETTERS[k].sound.replace(' or', ', or')}.`, lt: k }),
  runeNumber: (r: Rng, k: LetterId, from: LetterId[]): Ex => { const far = (x: LetterId) => Math.abs(from.indexOf(x) - from.indexOf(k)), near = from.filter((x) => x !== k).sort((a, b) => far(a) - far(b)).slice(0, 5); return { t: 'choice', ask: `Which number is the letter ${LETTERS[k].name}?`, ...mix({ label: String(LETTERS[k].value) }, shuffle(near, r).slice(0, 3).map((x) => ({ label: String(LETTERS[x].value) })), r), why: `${LETTERS[k].name} stands for ${LETTERS[k].value}.`, lt: k }; },
  runeMother: (r: Rng): Ex => { const k = pick(MOTHERS, r); return { t: 'choice', ask: 'Which of these is a mother letter?', ...mix(runeOpt(k), shuffle(DOUBLES, r).slice(0, 3).map(runeOpt), r), why: 'The three mothers are Aleph, Mem and Shin: air, water and fire.', lt: k }; },
  /** Two letters that look alike, both among the four. */
  runeAlike: (r: Rng, pair: [LetterId, LetterId]): Ex => { const [k, x] = shuffle(pair, r); return { t: 'choice', ask: `Which one is ${LETTERS[k].name}, ${LETTERS[k].mean}?`, ...mix(bare(k), [x, ...shuffle(pool(k, [x]).filter((y) => y !== k && y !== x), r).slice(0, 2)].map(bare), r), why: LETTERS[k].look, lt: k }; },
  /** A letter as it looks at the end of a word. */
  runeFinal: (r: Rng, k: FinalId): Ex => ({ t: 'choice', ask: 'Which letter ends a word like this?', final: k, ...mix(runeOpt(k), shuffle(FINAL_IDS.filter((x) => x !== k), r).slice(0, 3).map(runeOpt), r), why: `At the end of a word, ${AT_END[k]}.`, lt: k }),
  // the cards on the paths (arcana.ts)
  cardJoins: (r: Rng, k: LetterId, met: LetterId[]): Ex => ({ t: 'choice', ask: 'Which two lamps does this card join?', card: cardOf(k), ...mix({ label: climbs(k) }, rest(r, k, met).map((x) => ({ label: climbs(x) })), r), why: `${arcanum(k)} runs between ${climbs(k)}.`, lt: k }),
  cardOn: (r: Rng, k: LetterId, met: LetterId[]): Ex => ({ t: 'choice', ask: 'Which card lies on this path?', fig: pathFig([k]), ...mix({ label: arcanum(k) }, rest(r, k, met).map((x) => ({ label: arcanum(x) })), r), why: `${FITS[k].line}: ${theCard(k)}.`, lt: k }),
  cardIs: (r: Rng, k: LetterId, met: LetterId[]): Ex => { const card = (x: LetterId): Opt => ({ label: arcanum(x), card: cardOf(x) }); return { t: 'choice', ask: 'Which card is this?', quote: `${FITS[k].line}.`, ...mix(card(k), rest(r, k, met).map(card), r), why: `${arcanum(k)}, between ${climbs(k)}.`, lt: k }; },
  cardFits: (r: Rng, k: LetterId, met: LetterId[]): Ex => ({ t: 'choice', ask: `Why does ${theCard(k)} lie between ${climbs(k)}?`, ...mix({ label: FITS[k].line }, rest(r, k, met).slice(0, 2).map((x) => ({ label: FITS[x].line })), r), why: `${arcanum(k)}, on the path of ${LETTERS[k].name}.`, lt: k }),
  cardPaths: (r: Rng, from: LetterId[]): Ex => { const four = shuffle(from, r).slice(0, 4); return { t: 'pairs', ask: 'Match each card to its path', pairs: four.map((k) => ({ l: arcanum(k), r: climbs(k) })), why: `${four.map((k) => `${arcanum(k)}: ${climbs(k)}`).join('. ')}.` }; },
  follow: (from: number, via: LetterId[]): Ex => { const way = follow(from, via)!, to = way[way.length - 1]; return { t: 'walk', ask: `Follow the cards from ${sphere(from).name}`, from, to, most: via.length, via, why: `${list(via.map((k, i) => (i ? theCard(k) : arcanum(k))))}: from ${sphere(from).name} to ${sphere(to).name}.` }; },
  // the signs on the paths
  signLetter: (r: Rng, k: LetterId): Ex => ({ t: 'choice', ask: `Which letter belongs to ${LETTERS[k].of}?`, ...mix(runeOpt(k), besides(r, [k], 3).map(runeOpt), r), why: LETTERS[k].carries, lt: k }),
  signPath: (r: Rng, k: LetterId): Ex => ({ t: 'choice', ask: `Which two lamps does the path of ${LETTERS[k].of} join?`, ...mix({ label: climbs(k) }, besides(r, [k], 3).map((x) => ({ label: climbs(x) })), r), why: `${LETTERS[k].of} belongs to ${LETTERS[k].name}, which runs between ${climbs(k)}.`, lt: k }),
  signCard: (r: Rng, k: LetterId): Ex => { const card = (x: LetterId): Opt => ({ label: arcanum(x), card: cardOf(x) }); return { t: 'choice', ask: `Which tarot card goes with ${LETTERS[k].of}?`, ...mix(card(k), besides(r, [k], 3).map(card), r), why: LETTERS[k].carries, lt: k }; },
  signs: (r: Rng, four: LetterId[], by: 'letter' | 'card' | 'path'): Ex => { const say = (k: LetterId) => ({ letter: LETTERS[k].name, card: arcanum(k), path: climbs(k) })[by]; return { t: 'pairs', ask: `Match each sign to its ${by}`, pairs: shuffle(four, r).map((k) => ({ l: LETTERS[k].of, r: say(k) })), why: `${four.map((k) => `${LETTERS[k].of}: ${say(k)}`).join('. ')}.` }; },
  otherEnd: (o: Own): Ex => { const [low, top] = climb(o.k); return { t: 'tap', ask: `The path of ${signOfOwn(o)} starts at ${sphere(low).name}. Tap its other end.`, ok: top, why: `${LETTERS[o.k].name} runs from ${sphere(low).name} up to ${sphere(top).name}.`, fig: { base: 'glass', lit: [low], hot: [low], names: 'all', paths: true }, sp: top }; },
  along: (o: Own): Ex => { const via = climbAlong(o.k), x = make.follow(10, via) as Extract<Ex, { t: 'walk' }>; return { ...x, ask: `Climb from Malkuth along the path of ${signOfOwn(o)}`, why: `${x.why.slice(0, -1)}, by way of ${inWords(o)}.` }; },
  /** One lamp the three paths touch, among three they do not. */
  touches: (r: Rng, own: Own[]): Ex => { const on = lampsOf(own), n = pick(on, r), by = own.filter((o) => climb(o.k).includes(n)); return { t: 'choice', ask: 'Which of these lamps do the three paths touch?', fig: { ...pathFig(pathsOf(own)), lit: [], names: [], glow: true, mine: pathsOf(own) }, ...mix(lamp(n), shuffle(ALL.filter((x) => !on.includes(x)), r).slice(0, 3).map(lamp), r), why: `The path of ${list([...new Set(by.map(signOfOwn))])} ends at ${sphere(n).name}.`, sp: n }; },
  lay: (cards: LetterId[], part: [number, number]): Ex => ({ t: 'lay', ask: 'Lay each card on its path', cards, part, why: `${list(cards.map((k, i) => (i ? theCard(k) : arcanum(k))))} are all in place.` }),
  /** Four letters matched to one thing that belongs to each. */
  runes: (r: Rng, of: 'means' | 'card' | 'of' | 'sound' | 'value', from: LetterId[]): Ex => { const four = shuffle(from, r).reduce<LetterId[]>((a, k) => (a.length < 4 && !(of === 'means' && a.some((x) => nearMeans(x, k))) ? [...a, k] : a), []), say = (k: LetterId) => (of === 'card' ? cardName(cardOf(k)) : String(LETTERS[k][of])); return { t: 'pairs', ask: `Match each letter to ${{ means: 'its meaning', card: 'its tarot card', of: 'what it carries', sound: 'its sound', value: 'its number' }[of]}`, pairs: four.map((k) => ({ rune: k, r: say(k) })), why: `${list([...four].sort((a, b) => LETTERS[a].n - LETTERS[b].n).map((k) => `${LETTERS[k].name}: ${of === 'card' ? say(k) : of === 'of' ? say(k).replace('The', 'the') : of === 'means' ? small(say(k)) : say(k)}`))}.` }; },
};
/** What a letter is, in a line. */
const tells = (k: LetterId) => `${LETTERS[k].name} means ${small(LETTERS[k].means)}, and is the letter of ${LETTERS[k].kind === 'mother' ? small(LETTERS[k].of) : LETTERS[k].of.replace('The', 'the')}.`;
const bare = (k: LetterId): Opt => ({ label: LETTERS[k].name, rune: k, bare: true }), runeOpt = (k: LetterId): Opt => ({ label: LETTERS[k].name, rune: k });
/** The letters a question may draw on: only the first ten, until a single letter is among them. */
const pool = (k: LetterId, met: LetterId[]) => ([k, ...met].some((x) => LETTERS[x].kind === 'single') ? LETTER_IDS : FIRST);
/** Three other letters: those already met first, leaving out any too close to the answer. */
const rest = (r: Rng, k: LetterId, met: LetterId[], close: (a: LetterId, b: LetterId) => boolean = () => false) => { const ok = (x: LetterId) => x !== k && !close(k, x); return [...shuffle(met.filter(ok), r), ...shuffle(pool(k, met).filter((x) => ok(x) && !met.includes(x)), r)].slice(0, 3); };
const beam = (k: LetterId): [number, number] => [PATHS[LETTERS[k].n].from, PATHS[LETTERS[k].n].to];
const climbs = (k: LetterId) => climb(k).map((n) => sphere(n).name).join(' and ');
const ends = (k: LetterId) => beam(k).map((n) => sphere(n).name).join(' and ');
/** The Tree with only the paths of these letters lit, and the lamps they join. */
export const pathFig = (ids: LetterId[]): Fig => { const lit = [...new Set(ids.flatMap(beam))]; return { base: 'glass', lit, names: lit, paths: true, beams: ids.map(beam) }; };

// ---------- Unit 1: how the Tree is made ----------
const LOW = [10, 9, 8, 7], HEART = [6, 5, 4], TOP = [3, 2, 1];
const U1: Lesson[] = [
  { id: 't1-1', title: 'A map of everything', kind: 'lesson', about: 'What the Tree of Life is, and why you start at the foot of it.', lights: 'the ten lamps', pic: { base: 'glass', lit: ALL }, build: (r) => [
    { t: 'teach', title: 'The Tree of Life', text: 'Ten lamps, joined by lines. It is a map of everything: the world around you, the mind within you, and the way between them.', fig: { base: 'lit', paths: true } },
    { t: 'teach', title: 'The light comes down', text: 'The light begins at the top. With each step down it becomes more solid, until at the foot it is the world you can touch.', fig: { base: 'tint', lit: [1], hot: [1], flash: true } },
    { t: 'tap', ask: 'Tap the lamp where the light begins', ok: 1, why: 'The light begins at the top and comes down through all the others.', fig: { base: 'glass' } },
    make.ask('What happens to the light as it comes down?', 'It becomes more solid', ['It becomes brighter', 'It goes out', 'It turns back'], 'At the top it is almost nothing you could name. At the foot it is the ground under you.', r),
    { t: 'teach', title: 'And we climb up', text: 'You already live at the foot of the Tree. So you will start there, with what you know, and climb one lamp at a time.', fig: { base: 'glass', lit: [10], hot: [10] } },
    { t: 'tap', ask: 'Tap the lamp where you begin', ok: 10, why: 'The lamp at the foot is the everyday world. The climb starts here.', fig: { base: 'glass' } },
    { t: 'teach', title: 'Ten spheres', text: 'Each lamp is called a sphere. The old word is sephirah, and for more than one, sephiroth. Each is a different kind of experience, such as kindness, thought or beauty.', fig: { base: 'tint' } },
    make.ask('How many spheres are on the Tree?', 'Ten', ['Seven', 'Twelve', 'Twenty-two'], 'Ten spheres, from the crown to the foot.', r),
    make.ask('What is the old word for one sphere?', 'Sephirah', ['Sephiroth', 'Arcana', 'Zodiac'], 'One sephirah, and many sephiroth.', r),
    { t: 'tap', ask: 'Tap the lamp at the centre of the Tree', ok: 6, why: 'It stands in the middle of the Tree, and more lines meet there than anywhere else.', fig: { base: 'glass', paths: true } },
  ] },
  { id: 't1-2', title: 'The four nearest', kind: 'lesson', about: 'The four lamps closest to everyday life: Malkuth, Yesod, Hod and Netzach.', lights: 'four names, and their colours', spheres: LOW, pic: { base: 'dark', lit: LOW }, build: (r) => [
    make.meet(10), make.meet(9),
    make.which(r, pick([10, 9], r), LOW), make.find(9),
    make.means(r, 10, LOW),
    make.meet(8), make.meet(7),
    make.ask('Which side of the Tree is Hod on, as you look at it?', 'The left', ['The right', 'The middle'], 'Hod is on the left and Netzach on the right: thinking on one side, feeling on the other.', r, { sp: 8 }),
    make.find(7), make.about(r, pick([8, 7], r), LOW),
    make.pairs(r, LOW), make.place(r, LOW),
  ] },
  { id: 't1-3', title: 'The heart of the Tree', kind: 'lesson', about: 'The middle three: Tiphareth at the centre, with Geburah and Chesed above it.', lights: 'three more names', spheres: HEART, pic: { base: 'dark', lit: HEART }, build: (r) => { const met = [...LOW, ...HEART]; return [
    make.meet(6), make.which(r, 6, met), make.means(r, 6, met),
    make.meet(5), make.meet(4),
    make.ask('A friend asks for more than you can give. Which sphere helps you say no?', 'Geburah', ['Chesed', 'Yesod', 'Hod'], 'Geburah is strength and limits. Chesed, across from it, is the one that gives.', r, { sp: 5 }),
    make.find(4), make.named(r, 5, met), make.about(r, 4, met),
    make.pairs(r, [...HEART, pick(LOW, r)], 'brief'), make.place(r, HEART, 'name', LOW),
  ]; } },
  { id: 't1-4', title: 'The three at the top', kind: 'lesson', about: 'Where everything begins: Binah, Chokmah and Kether.', lights: 'the last three names', spheres: TOP, pic: { base: 'dark', lit: TOP }, build: (r) => [
    make.meet(1), make.find(1),
    make.meet(2), make.meet(3),
    make.ask('An idea comes to you in the shower, all at once. Which sphere is that?', 'Chokmah', ['Binah', 'Malkuth', 'Geburah'], 'Chokmah is the first flash. Binah takes it next, and gives it a shape.', r, { sp: 2 }),
    make.ask('You sit down and work out how the idea could be done. Which sphere is that?', 'Binah', ['Chokmah', 'Kether', 'Netzach'], 'Binah is Understanding: it gives an idea its shape.', r, { sp: 3 }),
    make.which(r, pick([2, 3], r), TOP), make.means(r, 1, ALL),
    make.pairs(r, [...TOP, pick(HEART, r)]), make.place(r, [...TOP, ...HEART], 'name', LOW),
  ] },
  { id: 't1-5', title: 'The lightning flash', kind: 'lesson', about: 'The zigzag the light follows down the Tree, which gives each sphere its number.', lights: 'the lightning flash', pic: { base: 'glass', lit: ALL, flash: true }, build: (r) => { const [a, b] = shuffle([3, 4, 5, 7, 8], r), [c, d] = shuffle([2, 3, 4, 5, 6, 7, 8], r); return [
    { t: 'teach', title: 'Down in a zigzag', text: 'The light comes down like lightning: from the crown across to the right, over to the left, and on from side to side until it reaches the ground.', fig: { base: 'tint', flash: true } },
    { t: 'teach', title: 'So each has a number', text: 'The spheres are numbered in the order the flash reaches them. Kether is one. Malkuth, at the foot, is ten.', fig: { base: 'tint', flash: true, nums: true } },
    make.number(r, 1), make.after(1),
    make.after(c), make.number(r, 6),
    make.ask('Malkuth is number ten. What does that tell you?', 'The light reaches it last', ['It matters the least', 'It has ten paths', 'It is the brightest'], 'Last to be reached, and the only one that is solid ground.', r, { sp: 10 }),
    make.after(d === c ? 9 : d), make.number(r, a), make.number(r, b),
    make.place(r, [1, 2, 3, 4, 5], 'meaning', [6, 7, 8, 9, 10]),
  ]; } },
  { id: 't1-6', title: 'Twenty-two paths', kind: 'lesson', about: 'The lines between the lamps, and how to walk them.', lights: 'the twenty-two paths', pic: { base: 'glass', lit: [10, 9, 6, 1], paths: true }, build: (r) => [
    { t: 'teach', title: 'The lines are paths', text: 'Twenty-two paths join the ten spheres. A sphere is a place to be, and a path is the journey between two of them.', fig: { base: 'tint', paths: true } },
    make.ask('How many paths are there?', 'Twenty-two', ['Ten', 'Twelve', 'Seventy-eight'], 'Twenty-two paths, one for each letter of the Hebrew alphabet and each card of the Major Arcana. You will meet them later in the course.', r),
    make.walk(10, 6),
    { t: 'teach', title: 'The busy centre', text: 'Tiphareth has a path to every sphere except Malkuth. To reach the centre from the everyday world, you have to pass through another lamp first.', fig: { base: 'glass', lit: [6], hot: [6], paths: true, names: [6] } },
    make.ask('Which sphere has no path straight to Tiphareth?', 'Malkuth', ['Yesod', 'Kether', 'Hod'], 'From Malkuth you go by way of Yesod, Hod or Netzach.', r, { sp: 6 }),
    make.join(r, 10), make.walk(8, 4), make.join(r, pick([1, 2, 3], r)),
    make.walk(10, 1),
  ] },
  { id: 't1-7', title: 'Light the first lamp', kind: 'boss', about: 'Everything in this unit, shuffled together. Finish it, and Malkuth is lit.', lights: 'Malkuth, the first lamp', pic: { base: 'glass', lit: [10], hot: [10] }, build: (r) => { const s = shuffle(ALL, r); return [
    make.find(s[0]), make.means(r, s[1], ALL), make.about(r, s[2], ALL), make.which(r, s[3], ALL),
    make.pairs(r, s.slice(4, 8)), make.after(pick([1, 2, 3, 4, 5, 6, 7, 8, 9], r)), make.named(r, s[8], ALL), make.join(r, pick([10, 9, 4, 5, 1], r)),
    make.walk(...pick([[9, 1], [7, 5], [8, 2], [10, 3]] as [number, number][], r)), make.number(r, s[9]), make.pairs(r, shuffle(ALL, r).slice(0, 4), 'brief'),
    make.place(r, ALL),
  ]; } },
];

// ---------- Unit 2: the four lower lamps, one at a time ----------
/** What each lesson on one sphere tells and asks; it ends by looking back at the ones before. */
const deepLesson = (r: Rng, n: number, back: Ex[]): Ex[] => { const f = FACTS[n], s = sphere(n); return [
  { t: 'teach', title: s.name, text: f.deep, sphere: n },
  make.moment(r, n),
  { t: 'teach', title: n === 10 ? 'The Earth itself' : n === 1 ? 'Before the stars' : `The sphere of ${f.ofPlanet}`, text: f.planetLine, sphere: n, of: 'sign' },
  make.planet(r, n),
  { t: 'teach', ...(f.shadow ? { title: 'Its strength and its shadow', text: n > 3 ? 'Every sphere has a way of going well, and a way of going wrong.' : 'It has a way of going well, and a way of going wrong.' } : { title: 'A strength, and no shadow', text: 'Only the two highest spheres have no shadow. Nothing has taken a shape up here, so there is nothing to go wrong.' }), sphere: n, of: 'duo' },
  make.act(r, n, 'does'), f.shadow ? pick([() => make.act(r, n, 'slips'), () => make.trait(r, n, 'shadow')], r)() : make.clear(r, n),
  { t: 'teach', title: `The four ${PLURAL[n]}`, text: f.cardsLine, sphere: n, of: 'cards' },
  make.card(r, n),
  { t: 'teach', title: f.angel, text: f.angelLine, sphere: n, of: 'angel' },
  make.parts(r, n), ...back,
  ...(f.reflect ? [{ t: 'teach', title: f.reflect, text: 'There is no right answer, and nothing to write down. Take a moment with it, then carry on.', sphere: n, of: 'reflect' } as Ex] : []),
]; };
const U2: Lesson[] = [
  { id: 't2-1', title: 'Malkuth, the Kingdom', kind: 'lesson', about: 'The world you can touch: its four elements, its strength and shadow, its tarot cards and its archangel.', lights: 'the sign of the Earth, on Malkuth', deep: 10, pic: { base: 'dark', lit: [10] }, build: (r) => deepLesson(r, 10, [make.walk(10, pick([4, 5, 6], r))]) },
  { id: 't2-2', title: 'Yesod, the Foundation', kind: 'lesson', about: 'Dreams, moods and habits, under the changing Moon.', lights: 'Yesod, and the sign of the Moon', deep: 9, pic: { base: 'dark', lit: [9] }, build: (r) => deepLesson(r, 9, [make.tapPlanet(10), make.whose(r, 10)]) },
  { id: 't2-3', title: 'Hod, the Splendour', kind: 'lesson', about: 'The thinking mind, with Mercury, the planet of words.', lights: 'Hod, and the sign of Mercury', deep: 8, pic: { base: 'dark', lit: [8] }, build: (r) => deepLesson(r, 8, [make.angel(r, 9), make.place(r, [10, 9, 8], 'planet')]) },
  { id: 't2-4', title: 'Netzach, the Victory', kind: 'lesson', about: 'Love, art and desire, with Venus, the planet of beauty.', lights: 'Netzach, and the sign of Venus', deep: 7, pic: { base: 'dark', lit: [7] }, build: (r) => deepLesson(r, 7, [make.trait(r, pick([9, 8], r), 'strength'), make.place(r, LOW, 'planet')]) },
  { id: 't2-5', title: 'Thinking and feeling', kind: 'lesson', about: 'Why Hod and Netzach sit across from each other, and what happens when one of them runs the show.', lights: 'the beam between Hod and Netzach', pic: { base: 'glass', lit: [8, 7], paths: true }, build: (r) => { const s = shuffle<7 | 8>([7, 8, 7, 8], r); return [
    { t: 'teach', title: 'Two sides of you', text: 'Hod thinks and Netzach feels. They sit across from each other with a path between them, because each needs the other.', fig: { base: 'dark', lit: [8, 7], names: [8, 7], paths: true } },
    make.side(r, s[0]), make.side(r, s[1] === s[0] ? (s[0] === 7 ? 8 : 7) : s[1]),
    { t: 'teach', title: 'When one runs the show', text: 'Neither is better than the other. The trouble starts when one of them is left on its own.', sphere: 8, of: 'sides' },
    { t: 'choice', ask: 'Which sphere is missing here?', quote: 'They have a perfect plan, and no wish to carry it out.', ...mix(lamp(7), [8, 10, 3].map(lamp), r), why: 'The plan comes from Hod. The wish to do it comes from Netzach.', sp: 7 },
    { t: 'choice', ask: 'Which sphere is missing here?', quote: 'They fall for a house, and sign without reading a word.', ...mix(lamp(8), [7, 9, 1].map(lamp), r), why: 'Netzach falls in love. Hod reads the small print.', sp: 8 },
    { t: 'teach', title: 'Yesod takes in both', text: 'Thoughts and feelings run down into Yesod, and settle there as habits. From Yesod they become what you do, in Malkuth.', fig: { base: 'dark', lit: LOW, names: LOW, paths: true } },
    make.ask('What do thoughts and feelings settle into, in Yesod?', 'Habits', ['Numbers', 'Kingdoms', 'Letters'], 'Think or feel a thing often enough, and it becomes a habit. That is Yesod.', r, { sp: 9 }),
    make.belongs(r, 'strength'), make.whose(r, pick([10, 9], r)), make.belongs(r, pick(['planet', 'angel'] as const, r)),
    make.place(r, LOW, 'planet'),
  ]; } },
  { id: 't2-6', title: 'Light the lower lamps', kind: 'boss', about: 'All four lower spheres, shuffled together. Finish it, and their beams of light join up.', lights: 'the beams that join the lower lamps', pic: { base: 'glass', lit: LOW, paths: true }, build: (r) => { const s = shuffle(LOW, r), q = shuffle(LOW, r); return [
    make.whose(r, s[0]), make.tapPlanet(s[1]), make.card(r, s[2]), make.belongs(r, 'shadow'),
    make.act(r, s[3], 'does'), make.angel(r, q[0]), make.moment(r, q[1]), make.belongs(r, 'cards'),
    make.act(r, q[2], 'slips'), make.planet(r, q[3]), make.belongs(r, 'angel'),
    make.place(r, LOW, 'planet'),
  ]; } },
];

// ---------- Unit 3: the three in the middle ----------
const U3: Lesson[] = [
  { id: 't3-1', title: 'Tiphareth, the Beauty', kind: 'lesson', about: 'The calm centre of the Tree, with the Sun, and its court cards as well as its Sixes.', lights: 'Tiphareth, and the sign of the Sun', deep: 6, pic: { base: 'dark', lit: [6] }, build: (r) => { const c = court(6)!; return deepLesson(r, 6, [
    { t: 'teach', title: `The four ${c.name}`, text: `The ${c.name} belong here too. They stand for the Golden Dawn’s Princes, at the heart of the royal family. Some readers give this place to the ${c.other}.`, sphere: 6, of: 'court' },
    make.courts(r, 6), make.tapPlanet(pick([9, 8, 7], r)),
  ]); } },
  { id: 't3-2', title: 'Geburah, the Severity', kind: 'lesson', about: 'Strength, limits and a firm no, with Mars, the planet of courage.', lights: 'Geburah, and the sign of Mars', deep: 5, pic: { base: 'dark', lit: [5] }, build: (r) => deepLesson(r, 5, [make.angel(r, 6), make.place(r, [9, 8, 7, 6, 5], 'planet')]) },
  { id: 't3-3', title: 'Chesed, the Mercy', kind: 'lesson', about: 'The open hand, with Jupiter, the planet of plenty.', lights: 'Chesed, and the sign of Jupiter', deep: 4, pic: { base: 'dark', lit: [4] }, build: (r) => deepLesson(r, 4, [make.trait(r, pick([6, 5], r), 'strength'), make.place(r, [8, 7, 6, 5, 4], 'planet')]) },
  { id: 't3-4', title: 'Mercy and severity', kind: 'lesson', about: 'The open hand and the firm one, and why you need them both.', lights: 'the beam between Geburah and Chesed', pic: { base: 'glass', lit: [5, 4], paths: true }, build: (r) => { const s = shuffle([5, 4], r); return [
    { t: 'teach', title: 'Two hands', text: 'Chesed is the open hand, which gives. Geburah is the firm hand, which holds back. A path runs between them, because each keeps the other in check.', fig: { base: 'dark', lit: [5, 4], names: [5, 4], paths: true } },
    make.side(r, s[0]), make.side(r, s[1]),
    { t: 'teach', title: 'One hand alone', text: 'Kindness with no limits runs dry. Limits with no kindness turn hard.', sphere: 5, of: 'sides' },
    { t: 'choice', ask: 'Which sphere is missing here?', quote: 'They lend money to everyone, and cannot pay their own rent.', ...mix(lamp(5), [4, 7, 10].map(lamp), r), why: 'Chesed gives. Geburah knows when to stop.', sp: 5 },
    { t: 'choice', ask: 'Which sphere is missing here?', quote: 'They point out every mistake, and never forgive one.', ...mix(lamp(4), [5, 8, 1].map(lamp), r), why: 'Geburah judges. Chesed forgives.', sp: 4 },
    { t: 'teach', title: 'Beauty is the balance', text: 'Use both hands together, and what you do is fair. That is Tiphareth, which sits between mercy and severity and joins them.', fig: { base: 'dark', lit: HEART, names: HEART, paths: true } },
    make.ask('What do you get when mercy and severity are balanced?', 'Beauty', ['Victory', 'Kingdom', 'Splendour'], 'Tiphareth means Beauty. It sits between the two and holds them in balance.', r, { sp: 6 }),
    make.act(r, pick([5, 4], r), 'does'), make.belongs(r, 'strength', [...HEART, pick([10, 7], r)]), make.belongs(r, pick(['planet', 'angel', 'cards'] as const, r), [...HEART, pick(LOWER, r)]),
    make.walk(8, 4),
  ]; } },
  { id: 't3-5', title: 'Above and below', kind: 'lesson', about: 'How each of the middle lamps is echoed by the one beneath it.', lights: 'the beams from the middle lamps to the lower ones', pic: { base: 'glass', lit: [9, 8, 7, 6, 5, 4], paths: true }, build: (r) => [
    { t: 'teach', title: 'Three above, three below', text: 'Look at the shape of the Tree. Each of the middle lamps has another straight beneath it, and what begins above is echoed below.', fig: { base: 'dark', lit: [9, 8, 7, 6, 5, 4], names: [9, 8, 7, 6, 5, 4], paths: true } },
    { t: 'teach', title: 'The Sun and the Moon', text: 'Tiphareth is the Sun, and Yesod is the Moon beneath it. The Moon shines with borrowed light, and so do your moods and dreams: they reflect who you are at the centre.', fig: { base: 'dark', lit: [9, 6], names: [9, 6], marks: [9, 6], paths: true } },
    make.below(6),
    { t: 'teach', title: 'From kindness to love', text: `${ECHO[4]} What you give to freely, you come to care about.`, fig: { base: 'dark', lit: [7, 4], names: [7, 4], marks: [7, 4], paths: true } },
    { t: 'teach', title: 'From limits to clear thinking', text: `${ECHO[5]} You cannot think straight until you choose what to leave out.`, fig: { base: 'dark', lit: [8, 5], names: [8, 5], marks: [8, 5], paths: true } },
    make.below(pick([4, 5] as const, r)),
    { t: 'choice', ask: 'Which sphere is this an echo of?', quote: 'Hod decides which words to keep, and which to cross out.', ...mix(lamp(5), [4, 6, 9].map(lamp), r), why: ECHO[5], sp: 5 },
    { t: 'choice', ask: 'Which sphere is this an echo of?', quote: 'Netzach loves without keeping count.', ...mix(lamp(4), [5, 10, 8].map(lamp), r), why: ECHO[4], sp: 4 },
    make.whose(r, pick([9, 8, 7], r), SEVEN), make.belongs(r, 'planet', shuffle([9, 8, 7, 6, 5, 4], r).slice(0, 4)), make.walk(10, pick([4, 5], r)),
    make.place(r, [9, 8, 7, 6, 5, 4], 'planet'),
  ] },
  { id: 't3-6', title: 'Light the middle lamps', kind: 'boss', about: 'The three middle spheres, with the lower ones mixed in. Finish it, and seven lamps are joined.', lights: 'the beams that join seven lamps', pic: { base: 'glass', lit: SEVEN, paths: true }, build: (r) => { const s = shuffle(HEART, r), q = shuffle(HEART, r), four = () => [...HEART, pick(LOWER, r)]; return [
    make.whose(r, s[0], SEVEN), make.tapPlanet(s[1]), make.card(r, s[2]), make.belongs(r, 'shadow', four()),
    make.act(r, q[0], 'does'), make.side(r, pick([5, 4], r)), make.angel(r, q[1]), make.courts(r, 6),
    make.belongs(r, 'cards', four()), make.act(r, q[2], 'slips'), make.moment(r, pick(LOWER, r), SEVEN),
    make.place(r, SEVEN, 'planet'),
  ]; } },
];

// ---------- Unit 4: the gap, and the three above it ----------
const U4: Lesson[] = [
  { id: 't4-1', title: 'The hidden gap', kind: 'lesson', about: 'The empty space below the top three, and Daath, the sphere that is not counted.', lights: 'a dotted ring in the gap, for Daath', pic: { base: 'glass', gap: true }, build: (r) => [
    { t: 'teach', title: 'A gap in the Tree', text: 'Above Chesed and Geburah is an empty space. The Golden Dawn calls it the Abyss: the gap between the world you can know and where it comes from.', fig: { base: 'dark', lit: [5, 4], tint: TOP, names: [5, 4, ...TOP], paths: true } },
    make.ask('Which three spheres are above the gap?', 'Kether, Chokmah and Binah', ['Chesed, Geburah and Tiphareth', 'Netzach, Hod and Yesod', 'Malkuth, Yesod and Hod'], 'They are the first three lamps the light reaches, and the last three you will light.', r),
    { t: 'tap', ask: 'From Binah, the flash crosses the gap. Tap where it lands.', ok: 4, why: 'Binah is number three, and Chesed is number four. The gap lies between them.', fig: { base: 'glass', lit: [3], hot: [3], names: [3] }, sp: 4 },
    { t: 'teach', title: 'Daath, or Knowledge', text: 'In the gap is Daath (say “DAH-ath”), which means Knowledge. It has no number and no lamp, as it is not an eleventh sphere.', fig: { base: 'dark', gap: 'bright' } },
    make.ask('What does Daath mean?', 'Knowledge', ['Wisdom', 'Crown', 'Beauty'], 'Daath is Knowledge. It is easy to mix up with Chokmah, which is Wisdom.', r),
    make.ask('With Daath in the gap, how many spheres are there?', 'Ten', ['Nine', 'Eleven', 'Twenty-two'], 'Daath is not counted. “Ten, and not eleven,” says the old Book of Formation.', r),
    { t: 'teach', title: 'Knowing about', text: 'Daath is knowing about a thing before you have lived it. It can take you to the edge of the gap, but not across.', fig: { base: 'dark', lit: [6], names: [6], gap: 'bright' } },
    { t: 'choice', ask: 'Where on the Tree are they?', quote: 'They have read ten books about swimming, and never been in the water.', ...mix({ label: 'Daath' }, [10, 7, 1].map(lamp), r), why: 'They know all about it, and have not lived it. That is Daath.' },
    { t: 'teach', title: 'Five ways across', text: 'Five paths cross the gap. The longest runs straight up from Tiphareth to Kether, and passes through Daath on the way.', fig: { base: 'dark', lit: [6, 1], names: [6, 1], gap: 'bright', paths: true } },
    make.ask('Which path runs straight through Daath?', 'Tiphareth to Kether', ['Geburah to Binah', 'Chesed to Chokmah', 'Yesod to Tiphareth'], 'It is the longest path on the Tree, straight up the middle.', r),
    make.walk(...pick([[4, 3], [5, 2], [9, 1]] as [number, number][], r)), make.belongs(r, 'angel', [...HEART, pick(LOWER, r)]),
    make.place(r, [...HEART, ...TOP], 'meaning', LOWER),
  ] },
  { id: 't4-2', title: 'Binah, the Understanding', kind: 'lesson', about: 'The deep sea that gives things a shape, with Saturn, the keeper of time, and the four Queens.', lights: 'Binah, and the sign of Saturn', deep: 3, pic: { base: 'dark', lit: [3] }, build: (r) => deepLesson(r, 3, [
    { t: 'teach', title: 'The four Queens', text: 'The Queens belong here too. They are the watery part of each suit: they take things in, and give them a form.', sphere: 3, of: 'court' },
    make.courts(r, 3), make.trait(r, pick([5, 4], r), 'strength'),
  ]) },
  { id: 't4-3', title: 'Chokmah, the Wisdom', kind: 'lesson', about: 'The first flash of an idea, with the whole zodiac, and no shadow at all.', lights: 'Chokmah, and the wheel of the zodiac', deep: 2, pic: { base: 'dark', lit: [2] }, build: (r) => { const c = court(2)!; return deepLesson(r, 2, [
    { t: 'teach', title: `The four ${c.name}`, text: `The ${c.name} belong here too. They are the fiery part of each suit, the first to set off. Some readers give this place to the ${c.other}.`, sphere: 2, of: 'court' },
    make.courts(r, 2), make.tapPlanet(3),
  ]); } },
  { id: 't4-4', title: 'Kether, the Crown', kind: 'lesson', about: 'The single point where everything begins, before there were stars.', lights: 'Kether, the last lamp', deep: 1, pic: { base: 'dark', lit: [1] }, build: (r) => deepLesson(r, 1, [make.angel(r, 2), make.place(r, [6, 5, 4, 3, 2, 1], 'planet')]) },
  { id: 't4-5', title: 'Spark and shape', kind: 'lesson', about: 'How the top three work together, and where the royal family of the tarot sits on the Tree.', lights: 'the beams between the top three', pic: { base: 'glass', lit: TOP, paths: true }, build: (r) => { const s = shuffle([3, 2], r); return [
    { t: 'teach', title: 'One, then two', text: 'Kether is the first point. From it comes Chokmah, the spark, and then Binah, which gives the spark a shape. Everything below is made by those two together.', fig: { base: 'dark', lit: TOP, names: TOP, paths: true } },
    make.side(r, s[0]), make.side(r, s[1]),
    { t: 'teach', title: 'One without the other', text: 'A spark with no shape burns out. A shape with no spark stays empty.', sphere: 3, of: 'sides' },
    { t: 'choice', ask: 'Which sphere is missing here?', quote: 'They have a hundred ideas, and have never given one a shape.', ...mix(lamp(3), [2, 7, 9].map(lamp), r), why: 'The ideas come from Chokmah. Binah gives them a shape.', sp: 3 },
    { t: 'choice', ask: 'Which sphere is missing here?', quote: 'They have rules for everything, and no spark to start with.', ...mix(lamp(2), [3, 5, 8].map(lamp), r), why: 'Binah gives a shape. The spark comes from Chokmah.', sp: 2 },
    { t: 'teach', title: 'The royal family', text: `To the Golden Dawn, the court cards are a family. The ${court(2)!.name} are the father, in Chokmah, and the Queens the mother, in Binah. Their children are the ${court(6)!.name} in Tiphareth and the Pages in Malkuth.`, fig: { base: 'dark', lit: [10, 6, 3, 2], names: [10, 6, 3, 2] } },
    make.belongs(r, 'court', [10, 6, 3, 2]), make.courts(r, 10),
    make.ask('Which sphere did Chokmah and Binah both come from?', 'Kether', ['Malkuth', 'Tiphareth', 'Chesed'], 'Kether is the first point. Everything else on the Tree comes from it.', r, { sp: 1 }),
    make.belongs(r, pick(['planet', 'angel', 'cards'] as const, r), [...TOP, pick(HEART, r)]), make.walk(10, pick([3, 2], r)),
  ]; } },
  { id: 't4-6', title: 'Light the crown', kind: 'boss', about: 'The top of the Tree, with the rest mixed in. Finish it, and the whole Tree is lit.', lights: 'every beam on the Tree', pic: { base: 'lit', paths: true }, build: (r) => { const s = shuffle(TOP, r), q = shuffle(TOP, r), four = () => [...TOP, pick(HEART, r)]; return [
    make.whose(r, s[0], TEN), make.tapPlanet(s[1]), make.card(r, s[2]), make.belongs(r, 'angel', four()),
    make.act(r, q[0], 'does'), make.side(r, pick([3, 2], r)), make.clear(r, pick([2, 1], r)), make.courts(r, pick([3, 2], r)),
    make.belongs(r, 'planet', four()), make.planet(r, q[1]), make.moment(r, pick(SEVEN, r), TEN),
    make.place(r, TEN, 'meaning'),
  ]; } },
];

// ---------- Unit 5: the three pillars ----------
const SEV = PILLARS.severity.spheres, MER = PILLARS.mercy.spheres, MID = PILLARS.middle.spheres;
const U5: Lesson[] = [
  { id: 't5-1', title: 'The Pillar of Severity', kind: 'lesson', about: 'The left side of the Tree, which sets limits, and Boaz, the black pillar of the Temple.', lights: 'a column of deep violet light, on the left', pic: { base: 'dark', lit: SEV, pillars: ['severity'] }, build: (r) => [
    { t: 'teach', title: 'Three pillars', text: 'The ten lamps stand in three columns, called pillars. The left one holds back, the right one gives, and the middle one keeps them in balance.', fig: { base: 'lit', pillars: PILLAR_IDS, strong: PILLAR_IDS } },
    { t: 'teach', title: 'The left-hand pillar', text: 'Binah, Geburah and Hod make the Pillar of Severity. Severity means being firm: this side limits, shapes and defines.', fig: { base: 'dark', lit: SEV, names: SEV, pillars: ['severity'], strong: ['severity'] } },
    make.on(r, 'severity'), make.off(r, 'severity'), make.share(r, 'severity'),
    { t: 'teach', title: 'Boaz, the black pillar', text: 'Two great pillars stood at the door of Solomon’s Temple. The left one was Boaz, often read as “in strength”. The Golden Dawn makes it black. Here it glows deep violet.', fig: { base: 'dark', pillars: ['severity'], strong: ['severity'] } },
    make.ask('What is the black pillar called?', 'Boaz', ['Jachin', 'Solomon', 'Daath'], 'Boaz is the black pillar, on the side of severity.', r),
    { t: 'teach', title: 'Too little, too much', text: 'With too little firmness, nothing is ever finished. With too much, there is no room for mistakes, or for people.', fig: { base: 'dark', lit: SEV, marks: SEV, pillars: ['severity'] } },
    ...make.needs(r, shuffle(['severity', 'mercy'] as const, r)),
    make.belongs(r, pick(['planet', 'angel'] as const, r), [...SEV, pick(MID, r)]), make.walk(8, 3),
    make.raise('severity', 'meaning'),
  ] },
  { id: 't5-2', title: 'The Pillar of Mercy', kind: 'lesson', about: 'The right side of the Tree, which gives, and Jachin, the white pillar of the Temple.', lights: 'a column of pale silver light, on the right', pic: { base: 'dark', lit: MER, pillars: ['mercy'] }, build: (r) => [
    { t: 'teach', title: 'The right-hand pillar', text: 'Chokmah, Chesed and Netzach make the Pillar of Mercy. This is the side that gives: energy, kindness and desire, all pouring out.', fig: { base: 'dark', lit: MER, names: MER, pillars: ['mercy'], strong: ['mercy'] } },
    make.on(r, 'mercy'), make.off(r, 'mercy'), make.share(r, 'mercy'),
    { t: 'teach', title: 'Jachin, the white pillar', text: 'The right-hand pillar of the Temple was Jachin, often read as “he will establish”. The Golden Dawn makes it white. Here it glows pale silver.', fig: { base: 'dark', pillars: ['mercy'], strong: ['mercy'] } },
    make.ask('What is the white pillar called?', 'Jachin', ['Boaz', 'Solomon', 'Ratziel'], 'Jachin is the white pillar, on the side of mercy.', r),
    { t: 'teach', title: 'Each needs the other', text: 'Mercy alone is water with no cup: it runs away. Severity alone is a cup with no water: it stays empty.', fig: { base: 'dark', lit: [...SEV, ...MER], pillars: ['severity', 'mercy'], strong: ['severity', 'mercy'] } },
    ...make.needs(r, shuffle(['severity', 'mercy'] as const, r)), make.stands(pick(SEV, r)),
    make.belongs(r, pick(['planet', 'angel'] as const, r), [...MER, pick(SEV, r)]), make.walk(7, 2),
    make.raise('mercy', 'planet'),
  ] },
  { id: 't5-3', title: 'The Middle Pillar', kind: 'lesson', about: 'The straight way up the Tree, and the High Priestess, who sits between the other two pillars.', lights: 'a column of clear blue light, up the middle', pic: { base: 'dark', lit: MID, pillars: ['middle'] }, build: (r) => [
    { t: 'teach', title: 'The way between', text: 'Malkuth, Yesod, Tiphareth and Kether make the Middle Pillar, the pillar of balance. Daath, the hidden gap, lies on it too.', fig: { base: 'dark', lit: MID, names: MID, gap: true, pillars: ['middle'], strong: ['middle'] } },
    make.on(r, 'middle'), make.off(r, 'middle'), make.share(r, 'middle'),
    { t: 'teach', title: 'Straight up', text: 'From the ground to the crown, this is the straightest way: Malkuth, Yesod, Tiphareth, Kether. You go through your habits, then your heart, then across the gap.', fig: { base: 'dark', lit: MID, names: MID, pillars: ['middle'], paths: true } },
    make.walk(10, 1),
    { t: 'teach', title: 'The High Priestess', text: 'Look at the pillars on her card. The black one is marked B, for Boaz, and the white one J, for Jachin. She sits between them, like the Middle Pillar itself.', card: 'major-02' },
    make.priestess(r),
    make.ask('What do B and J on her card stand for?', 'Boaz and Jachin', ['Binah and Jupiter', 'Beauty and Judgement', 'Black and Jewelled'], 'They are the names of the two pillars at the door of Solomon’s Temple.', r),
    ...make.needs(r, shuffle(['middle', pick(['severity', 'mercy'] as const, r)] as const, r)), make.stands(pick([...SEV, ...MER], r)),
    make.raise('middle', 'meaning'),
  ] },
  { id: 't5-4', title: 'Finding your balance', kind: 'lesson', about: 'The three pairs across the Tree, and how to tell when you have too much of one side.', lights: 'a brighter light in the two outer pillars', pic: { base: 'glass', lit: [5, 4, 6], pillars: PILLAR_IDS }, build: (r) => [
    { t: 'teach', title: 'Partners across the Tree', text: 'Every lamp on the left has a partner on the right. Binah faces Chokmah, Geburah faces Chesed, and Hod faces Netzach.', fig: { base: 'dark', lit: [...SEV, ...MER], names: [...SEV, ...MER], pillars: ['severity', 'mercy'], paths: true, beams: [[2, 3], [4, 5], [7, 8]] } },
    ...shuffle([2, 4, 7], r).slice(0, 2).map((n) => make.across(r, pick([n, ACROSS[n]], r))),
    { t: 'teach', title: 'Where they meet', text: 'When two partners pull apart, look to the middle. Geburah and Chesed meet in Tiphareth. Hod and Netzach meet in Yesod, just below them.', fig: { base: 'dark', lit: [9, 8, 7, 6, 5, 4], names: [9, 8, 7, 6, 5, 4], pillars: ['middle'], paths: true, beams: [[4, 6], [5, 6], [7, 9], [8, 9]] } },
    pick([() => ({ t: 'choice', ask: 'Where do Geburah and Chesed meet?', ...mix(lamp(6), [9, 1, 10].map(lamp), r), why: 'Mercy and severity are balanced in Tiphareth, the heart of the Tree.', sp: 6 }) as Ex, () => ({ t: 'choice', ask: 'Where do Hod and Netzach meet, just below them?', ...mix(lamp(9), [6, 1, 10].map(lamp), r), why: 'Thoughts and feelings run down together into Yesod.', sp: 9 }) as Ex], r)(),
    { t: 'teach', title: 'Which side are you on?', text: 'When something feels wrong, ask what there is too much of. All give? Add some firmness. All rules? Add some kindness. Swinging between them? Come back to the middle.', fig: { base: 'glass', pillars: PILLAR_IDS, strong: PILLAR_IDS } },
    ...make.needs(r, shuffle(['severity', 'mercy', 'middle', pick(PILLAR_IDS, r)], r)),
    make.temple(r), make.stands(pick(ALL, r)), make.belongs(r, 'strength', shuffle(ALL.filter((n) => n !== 2), r).slice(0, 4)),
    { t: 'teach', title: 'Where could you be a little firmer, or a little kinder?', text: 'There is no right answer, and nothing to write down. Take a moment with it, then carry on.', sphere: 6, of: 'reflect' },
  ] },
  { id: 't5-5', title: 'Raise the pillars', kind: 'boss', about: 'All three pillars, and the lamps that stand on them. Finish it, and they shine together.', lights: 'a brighter light in all three pillars', pic: { base: 'lit', pillars: PILLAR_IDS }, build: (r) => { const ids = shuffle(PILLAR_IDS, r), need = make.needs(r, shuffle(PILLAR_IDS, r)); return [
    make.on(r, ids[0]), make.stands(pick(PILLARS[ids[1]].spheres, r)), need[0], make.temple(r),
    make.off(r, ids[2]), make.across(r, pick([...SEV, ...MER], r)), need[1], make.priestess(r),
    make.belongs(r, pick(['planet', 'angel', 'cards'] as const, r), shuffle(ALL, r).slice(0, 4)), need[2], make.share(r, pick(PILLAR_IDS, r)),
    { t: 'place', ask: 'Raise all three pillars', lamps: shuffle(TEN, r), by: 'name', there: [], raise: PILLAR_IDS, why: 'Three on the left, three on the right, and four up the middle.' },
  ]; } },
];

// ---------- Unit 6: the four worlds ----------
/** What each lesson on one world tells and asks; it ends by looking back. */
const worldLesson = (r: Rng, id: WorldId, back: Ex[]): Ex[] => { const w = WORLDS[id], i = WORLD_IDS.indexOf(id), met = WORLD_IDS.slice(0, i), stages = make.stages(r, shuffle([id, i ? pick(met, r) : 'assiah'], r)); return [
  { t: 'teach', title: `${w.name}, or ${w.of}`, text: `Say “${w.say}”. ${w.gist}`, fig: { base: 'dark', lit: w.spheres, worlds: [id], vivid: true } },
  make.worldMeans(r, id), stages[0],
  { t: 'teach', title: 'Its place on the Tree', text: w.placeLine, fig: { base: 'dark', lit: w.spheres, names: w.spheres, worlds: [id], vivid: true } },
  make.inWorld(r, id),
  { t: 'teach', title: `${w.element} and ${cap(w.suit)}`, text: w.suitLine, card: slugOf(1, w.suit) },
  pick([make.suit, make.element], r)(r, id), stages[1],
  { t: 'teach', title: w.letter, text: w.letterLine, letter: id },
  make.letter(r, id), ...back,
]; };
const U6: Lesson[] = [
  { id: 't6-1', title: 'Atziluth, the spark', kind: 'lesson', about: 'The highest world, where everything starts as a spark of fire.', lights: 'a band of red light, at the top', pic: { base: 'dark', lit: WORLDS.atziluth.spheres, worlds: ['atziluth'], vivid: true }, build: (r) => [
    { t: 'teach', title: 'Four worlds', text: 'Everything you make passes through four worlds. It starts as a spark, becomes a clear idea, then a detailed plan, and at last a finished thing.', fig: { base: 'lit', worlds: WORLD_IDS, vivid: true } },
    ...worldLesson(r, 'atziluth', [make.whose(r, pick([2, 1], r), TEN), make.temple(r)]),
  ] },
  { id: 't6-2', title: 'Briah, the idea', kind: 'lesson', about: 'The second world, where the spark becomes one clear idea.', lights: 'a band of blue light, round Binah', pic: { base: 'dark', lit: WORLDS.briah.spheres, worlds: ['briah'], vivid: true }, build: (r) => worldLesson(r, 'briah', [make.homeWorld(pick([1, 2], r)), make.next(r, pick([0, 1, 2, 3], r), 0), make.belongs(r, pick(['planet', 'angel'] as const, r), [3, ...shuffle(ALL.filter((n) => n !== 3), r).slice(0, 3)])]) },
  { id: 't6-3', title: 'Yetzirah, the plan', kind: 'lesson', about: 'The third world, where the idea takes on all its details.', lights: 'a wide band of pale light, across the middle', pic: { base: 'dark', lit: WORLDS.yetzirah.spheres, worlds: ['yetzirah'], vivid: true }, build: (r) => worldLesson(r, 'yetzirah', [make.next(r, pick([0, 1, 2, 3], r), 1), make.homeWorld(pick([3, 2, 1], r)), make.fill('yetzirah', 'meaning')]) },
  { id: 't6-4', title: 'Assiah, the finished thing', kind: 'lesson', about: 'The fourth world, where the plan becomes something you can touch.', lights: 'a band of green light, round Malkuth', pic: { base: 'dark', lit: WORLDS.assiah.spheres, worlds: ['assiah'], vivid: true }, build: (r) => worldLesson(r, 'assiah', [make.next(r, pick([0, 1, 2, 3], r), 2), make.homeWorld(pick([9, 8, 7, 6, 5, 4], r)), make.worlds(r, 'element')]) },
  { id: 't6-5', title: 'One idea, four worlds', kind: 'lesson', about: 'Follow one idea all the way down, and see what happens when a world is left out.', lights: 'the four letters of the Name, beside their worlds', pic: { base: 'glass', worlds: WORLD_IDS, vivid: true }, build: (r) => { const s = shuffle([0, 1, 2, 3], r), gone = shuffle([0, 1, 2], r); return [
    { t: 'teach', title: 'From spark to thing', text: 'An idea comes down the Tree one world at a time. You can stop in any of them, but it is only real once it reaches the ground.', fig: { base: 'lit', worlds: WORLD_IDS, vivid: true, flash: true } },
    make.story(r, s[0]), make.next(r, s[1], pick([0, 1, 2] as const, r)), make.next(r, s[2], pick([0, 1, 2] as const, r)),
    { t: 'teach', title: 'When a world is left out', text: 'With no spark, the work is empty. With no plan, it falls down. And if you never act, it stays a dream.', fig: { base: 'glass', worlds: ['atziluth', 'yetzirah', 'assiah'], vivid: true } },
    make.skipped(r, gone[0]), make.skipped(r, gone[1]),
    { t: 'teach', title: 'The four letters together', text: 'Hebrew is read from right to left. By custom this Name of God is not said aloud: many readers say “Adonai”, which means Lord.', letter: 'all' },
    make.worlds(r, 'letter'), make.worlds(r, 'suit'), make.homeWorld(pick(ALL, r)), make.worldNamed(r, pick(WORLD_IDS, r)),
    { t: 'teach', title: 'What have you left half finished?', text: 'There is no right answer, and nothing to write down. Take a moment with it, then carry on.', sphere: 10, of: 'reflect' },
  ]; } },
  { id: 't6-6', title: 'Open the four worlds', kind: 'boss', about: 'All four worlds, from the spark to the finished thing. Finish it, and they shine together.', lights: 'a brighter light in all four worlds', pic: { base: 'lit', worlds: WORLD_IDS, vivid: true }, build: (r) => { const w = shuffle(WORLD_IDS, r), stages = make.stages(r, shuffle(WORLD_IDS, r)), s = shuffle([0, 1, 2, 3], r); return [
    make.worldNamed(r, w[0]), stages[0], make.suit(r, w[1]), make.homeWorld(pick(ALL, r)),
    stages[1], make.letter(r, w[2]), make.next(r, s[0], pick([0, 1, 2] as const, r)), make.inWorld(r, w[3]),
    make.skipped(r, pick([0, 1, 2], r)), make.story(r, s[1]), make.worlds(r, pick(['of', 'element', 'letter'] as const, r)),
    { t: 'place', ask: 'Fill all four worlds', lamps: shuffle(TEN, r), by: 'meaning', there: [], fill: WORLD_IDS, why: 'Two lamps in Atziluth, one in Briah, six in Yetzirah and one in Assiah.' },
  ]; } },
];

// ---------- Unit 7: the first ten letters ----------
/** Each letter is met with its picture, drawn, and then shown with what it carries, with a question or two after it. */
const letterSteps = (r: Rng, ids: LetterId[], met: LetterId[]): Ex[] => ids.flatMap((k, i) => { const now = [...met, ...ids.slice(0, i + 1)]; return [
  { t: 'teach', title: LETTERS[k].name, text: LETTERS[k].look, rune: k } as Ex, make.trace(k),
  pick([make.runeFind, make.runeMeans], r)(r, k, now),
  { t: 'teach', title: LETTERS[k].name, text: LETTERS[k].carries, rune: k, holds: true } as Ex,
  i % 2 ? make.runeOf(r, k) : make.runeCard(r, k, now),
]; });
const U7: Lesson[] = [
  { id: 't7-1', title: 'The three mothers', kind: 'lesson', about: 'Aleph, Mem and Shin: the letters of air, water and fire.', lights: 'three letters, on their paths', runes: ['aleph', 'mem', 'shin'], pic: { stack: ['aleph', 'mem', 'shin'] }, build: (r) => { const s = shuffle(MOTHERS, r); return [
    { t: 'teach', title: 'A letter on every path', text: 'Twenty-two paths join the lamps, and each one carries a Hebrew letter: three mothers, seven doubles and twelve singles.', fig: { base: 'lit', paths: true } },
    ...letterSteps(r, ['aleph', 'mem', 'shin'], []), make.runePath(r, s[0], MOTHERS), make.runeName(r, s[1], MOTHERS), make.runeOf(r, s[2]),
  ]; } },
  { id: 't7-2', title: 'Beth and Gimel', kind: 'lesson', about: 'A house and a camel: the letters of Mercury and the Moon.', lights: 'two more letters, on their paths', runes: ['beth', 'gimel'], pic: { stack: ['beth', 'gimel'] }, build: (r) => { const s = shuffle<LetterId>(['beth', 'gimel'], r); return [
    { t: 'teach', title: 'Seven double letters', text: 'Each double letter was once said in two ways, one hard and one soft. Each also carries one of the seven planets.', fig: pathFig(DOUBLES) },
    ...letterSteps(r, ['beth', 'gimel'], MOTHERS), make.runePath(r, s[0], ['beth', 'gimel', ...MOTHERS]), make.runeSound(r, s[1], ['beth', 'gimel', ...MOTHERS]), make.runeName(r, pick(MOTHERS, r), MOTHERS), make.runes(r, 'means', ['beth', 'gimel', ...MOTHERS]),
  ]; } },
  { id: 't7-3', title: 'Daleth and Kaph', kind: 'lesson', about: 'A door and an open hand: the letters of Venus and Jupiter.', lights: 'two more letters, on their paths', runes: ['daleth', 'kaph'], pic: { stack: ['daleth', 'kaph'] }, build: (r) => { const s = shuffle<LetterId>(['daleth', 'kaph'], r), old: LetterId[] = ['beth', 'gimel', ...MOTHERS], met: LetterId[] = ['daleth', 'kaph', ...old], o = shuffle(old, r); return [
    ...letterSteps(r, ['daleth', 'kaph'], old), make.runePath(r, s[0], met), make.runeSound(r, s[1], met), make.runeCard(r, o[0], met), make.runeAlike(r, ALIKE[0]), make.runes(r, 'of', ['daleth', 'kaph', ...o.slice(1, 3)]),
  ]; } },
  { id: 't7-4', title: 'Peh, Resh and Tau', kind: 'lesson', about: 'A mouth, a head and a mark: the letters of Mars, the Sun and Saturn.', lights: 'the last three of the ten letters', runes: ['peh', 'resh', 'tau'], pic: { stack: ['peh', 'resh', 'tau'] }, build: (r) => { const s = shuffle<LetterId>(['peh', 'resh', 'tau'], r), old = FIRST.filter((k) => !s.includes(k)); return [
    ...letterSteps(r, ['peh', 'resh', 'tau'], old), make.runePath(r, s[0], FIRST), make.runeSound(r, s[1], FIRST), make.runeMother(r), make.runes(r, 'card', [s[2], ...shuffle(old, r).slice(0, 3)]),
  ]; } },
  { id: 't7-5', title: 'Ten letters together', kind: 'lesson', about: 'Tell the look-alikes apart, and see how letters are numbers too.', lights: 'a clear ring round every letter', pic: { stack: FIRST }, build: (r) => { const s = shuffle(FIRST, r); return [
    { t: 'teach', title: 'Beth or Kaph?', text: 'Beth, on the right, has a heel that sticks out at the foot. Kaph, on the left, is round.', runes: ['beth', 'kaph'] },
    make.runeAlike(r, ALIKE[0]), make.runes(r, 'means', s.slice(0, 4)),
    { t: 'teach', title: 'Daleth or Resh?', text: 'Daleth, on the right, has a sharp corner at the top. Resh, on the left, is round.', runes: ['daleth', 'resh'] },
    make.runeAlike(r, ALIKE[1]), make.runeSound(r, s[4], FIRST), make.runeEnds(r, s[5], FIRST),
    { t: 'teach', title: 'Letters are numbers too', text: 'Hebrew counts with its letters. The first nine stand for ones, the next nine for tens, and the last four for hundreds.', runes: ['aleph', 'kaph', 'tau'] },
    make.runeNumber(r, s[6], FIRST), make.runeCard(r, s[7], FIRST), make.runePath(r, s[8], FIRST), make.runes(r, 'of', shuffle(s, r).slice(0, 4)), make.trace(s[9], true),
  ]; } },
  { id: 't7-6', title: 'Light the ten letters', kind: 'boss', about: 'All ten letters: their shapes, meanings, cards and paths. Finish it, and they shine on the Tree.', lights: 'a brighter light in all ten letters', pic: { stack: FIRST }, build: (r) => { const s = shuffle(FIRST, r), t = shuffle(FIRST, r); return [
    make.runeName(r, s[0], FIRST), make.runeMeans(r, s[1], FIRST), make.runeCard(r, s[2], FIRST), make.trace(s[3], true),
    make.runeOf(r, s[4]), make.runePath(r, s[5], FIRST), make.runeAlike(r, pick(ALIKE, r)), make.runes(r, 'of', t.slice(0, 4)),
    make.runeSound(r, s[6], FIRST), make.runeEnds(r, s[7], FIRST), make.runes(r, 'card', t.slice(4, 8)), make.trace(s[8], true),
  ]; } },
];

// ---------- Unit 8: the twelve single letters ----------
const THREES: LetterId[][] = [0, 3, 6, 9].map((i) => SINGLES.slice(i, i + 3));
/** Three new letters, then the pair most easily mixed up, and one question on each of the three. */
const threeSteps = (r: Rng, n: number, look: { title: string; text: string }): Ex[] => { const ids = THREES[n], old = [...FIRST, ...THREES.slice(0, n).flat()], met = [...old, ...ids], s = shuffle(ids, r), pair = ALIKE_LATER[n]; return [
  ...letterSteps(r, ids, old), { t: 'teach', ...look, runes: pair }, make.runeAlike(r, pair),
  make.runePath(r, s[0], met), make.runeSound(r, s[1], met), make.runes(r, n % 2 ? 'card' : 'of', [...ids, pick(old, r)]),
]; };
const U8: Lesson[] = [
  { id: 't8-1', title: 'Heh, Vav and Zayin', kind: 'lesson', about: 'A window, a nail and a sword: the letters of Aries, Taurus and Gemini.', lights: 'three more letters, on their paths', runes: THREES[0], pic: { stack: THREES[0] }, build: (r) => [
    { t: 'teach', title: 'Twelve single letters', text: 'Each single letter has one sound, and carries one sign of the zodiac. They run in order, from Aries to Pisces.', fig: pathFig(SINGLES) },
    ...threeSteps(r, 0, { title: 'Vav or Zayin?', text: 'Vav, on the right, bends at the top like a hook. On Zayin, the top sits across the line like a handle.' }),
  ] },
  { id: 't8-2', title: 'Cheth, Teth and Yod', kind: 'lesson', about: 'A fence, a serpent and a hand: the letters of Cancer, Leo and Virgo.', lights: 'three more letters, on their paths', runes: THREES[1], pic: { stack: THREES[1] }, build: (r) => threeSteps(r, 1, { title: 'Heh or Cheth?', text: 'Heh, on the right, has a gap at the top of its left leg. Cheth is closed, like a fence with no way through.' }) },
  { id: 't8-3', title: 'Lamed, Nun and Samekh', kind: 'lesson', about: 'An ox-goad, a fish and a prop: the letters of Libra, Scorpio and Sagittarius.', lights: 'three more letters, on their paths', runes: THREES[2], pic: { stack: THREES[2] }, build: (r) => threeSteps(r, 2, { title: 'Gimel or Nun?', text: 'Gimel, on the right, steps out on a slanting foot. Nun sits flat along the line.' }) },
  { id: 't8-4', title: 'Ayin, Tzaddi and Qoph', kind: 'lesson', about: 'An eye, a fish-hook and the back of the head: the letters of Capricorn, Aquarius and Pisces.', lights: 'the last three letters of all', runes: THREES[3], pic: { stack: THREES[3] }, build: (r) => threeSteps(r, 3, { title: 'Ayin or Tzaddi?', text: 'Ayin, on the right, ends in a tail that slopes down. Tzaddi sits flat along the line.' }) },
  { id: 't8-5', title: 'The whole alphabet', kind: 'lesson', about: 'Five letters that change shape, and all twenty-two together.', lights: 'a clear ring round all twenty-two letters', pic: { stack: LETTER_IDS }, build: (r) => { const s = shuffle(SINGLES, r), o = shuffle(FIRST, r), f = shuffle(FINAL_IDS, r), a = shuffle(ALIKE_LATER, r); return [
    { t: 'teach', title: 'Five that change shape', text: 'At the end of a word, these five look different. Four of them reach down below the line, and Mem closes into a box.', finals: true },
    make.runeFinal(r, f[0]), make.runeFinal(r, f[1]), make.runes(r, 'means', [...s.slice(0, 3), ...o.slice(0, 3)]), make.runeAlike(r, a[0]), make.runeSound(r, s[2], LETTER_IDS), make.runeNumber(r, s[3], LETTER_IDS),
    make.runeName(r, s[4], LETTER_IDS), make.runeAlike(r, a[1]), make.runeEnds(r, s[5], LETTER_IDS), make.runes(r, 'of', [...s.slice(6, 9), o[2]]), make.runePath(r, s[9], LETTER_IDS), make.trace(s[10], true),
  ]; } },
  { id: 't8-6', title: 'Light every path', kind: 'boss', about: 'The whole alphabet: shapes, meanings, signs, cards and paths. Finish it, and every path glows.', lights: 'a soft light along all twenty-two paths', pic: { base: 'glass', paths: true, glow: true }, build: (r) => { const s = shuffle(SINGLES, r), o = shuffle(FIRST, r), t = shuffle(LETTER_IDS, r); return [
    make.runeName(r, s[0], LETTER_IDS), make.runeMeans(r, s[1], LETTER_IDS), make.runeCard(r, s[2], LETTER_IDS), make.trace(s[3], true), make.runeOf(r, s[4]), make.runePath(r, s[5], LETTER_IDS),
    make.runes(r, 'of', t.slice(0, 4)), make.runeAlike(r, pick([...ALIKE, ...ALIKE_LATER], r)), make.runeSound(r, s[6], LETTER_IDS), make.runeFinal(r, pick(FINAL_IDS, r)),
    make.runeCard(r, o[0], LETTER_IDS), make.runeEnds(r, s[7], LETTER_IDS), make.runes(r, 'card', t.slice(4, 8)), make.trace(s[8], true),
  ]; } },
];

// ---------- Unit 9: the cards on the paths ----------
/** The paths in the order they are climbed, five lessons of them. */
const CLIMB: LetterId[][] = [['tau', 'shin', 'qoph', 'resh'], ['peh', 'tzaddi', 'samekh', 'ayin', 'nun'], ['mem', 'lamed', 'kaph', 'yod', 'teth'], ['cheth', 'zayin', 'vav', 'heh', 'gimel'], ['daleth', 'beth', 'aleph']];
/** Cards to follow, each run starting at a lamp; every card in it has been met by then. */
export const RUNS: [number, LetterId[]][][] = [
  [[10, ['tau', 'resh']], [9, ['resh', 'shin']], [10, ['shin', 'resh']], [7, ['qoph', 'tau']], [7, ['qoph', 'shin']], [8, ['resh', 'tau']]],
  [[10, ['tau', 'samekh']], [10, ['qoph', 'nun']], [10, ['shin', 'ayin']], [10, ['tau', 'tzaddi', 'nun']], [10, ['shin', 'peh', 'nun']], [9, ['tzaddi', 'peh', 'ayin']]],
  [[10, ['shin', 'mem', 'teth']], [10, ['qoph', 'kaph', 'yod']], [8, ['mem', 'lamed', 'nun']], [9, ['samekh', 'yod', 'teth']], [6, ['lamed', 'teth', 'kaph']]],
  [[8, ['mem', 'cheth']], [7, ['kaph', 'vav']], [5, ['lamed', 'zayin']], [4, ['vav', 'heh']], [10, ['tau', 'samekh', 'gimel']], [5, ['cheth', 'zayin', 'gimel']]],
  [[6, ['zayin', 'beth']], [6, ['heh', 'aleph']], [5, ['cheth', 'daleth', 'aleph']], [4, ['vav', 'daleth', 'beth']]],
];
/** The long climbs, from the ground to the crown: up the left of the Tree, up the right, and straight up the middle. */
export const CLIMBS: [number, LetterId[]][] = [[10, ['shin', 'mem', 'cheth', 'beth']], [10, ['qoph', 'kaph', 'vav', 'aleph']], [10, ['tau', 'samekh', 'gimel']]];
/** The part of the Tree a lesson happens in, from its top edge to its bottom one, so that its cards can be laid large. */
const PART: [number, number][] = [[304, 526], [222, 440], [160, 378], [0, 292], [0, 292]];
const pathPic = (ids: LetterId[]): Fig => ({ ...pathFig(ids), glow: true });
/** The part of the Tree that holds these paths, with room round them. */
const partOf = (ids: LetterId[]): [number, number] => { const ys = ids.flatMap(climb).map((n) => SEPHIROTH[n - 1].y); return [Math.max(0, Math.min(...ys) - 36), Math.min(530, Math.max(...ys) + 40)]; };
/** Each path is met with its card and why it fits, and then asked about, in one of four ways in turn. */
const pathSteps = (r: Rng, ids: LetterId[], met: LetterId[]): Ex[] => { const first = Math.floor(r() * 4); return ids.flatMap((k, i) => [
  { t: 'teach', title: arcanum(k), text: FITS[k].why, path: k } as Ex,
  [make.cardJoins, make.cardFits, make.cardOn, make.cardIs][(first + i) % 4](r, k, [...met, ...ids]),
]); };
const walkLesson = (r: Rng, n: number, met: LetterId[]): Ex[] => { const runs = shuffle(RUNS[n], r); return [
  ...pathSteps(r, CLIMB[n], met), make.lay(CLIMB[n], PART[n]), make.follow(...runs[0]), make.cardPaths(r, [...CLIMB[n], ...met].slice(0, Math.max(4, CLIMB[n].length))), make.follow(...runs[1]),
]; };
const before = (n: number) => CLIMB.slice(0, n).flat();
const U9: Lesson[] = [
  { id: 't9-1', title: 'Leaving the ground', kind: 'lesson', about: 'The World, Judgement, The Moon and The Sun: the lowest paths of the Tree.', lights: 'a clear white line along four paths', paths: CLIMB[0], pic: pathPic(CLIMB[0]), build: (r) => [
    { t: 'teach', title: 'Cards on the paths', text: 'Every path has a card from the Major Arcana. Think of the lamps as places, and of the cards as what happens on the way between them.', fig: { base: 'lit', paths: true } },
    ...walkLesson(r, 0, []),
  ] },
  { id: 't9-2', title: 'Up to the heart', kind: 'lesson', about: 'The Tower, The Star, Temperance, The Devil and Death: the paths that lead up to Tiphareth.', lights: 'a clear white line along five more paths', paths: CLIMB[1], pic: pathPic(CLIMB[1]), build: (r) => walkLesson(r, 1, before(1)) },
  { id: 't9-3', title: 'Across the middle', kind: 'lesson', about: 'The Hanged Man, Justice, the Wheel of Fortune, The Hermit and Strength: the paths round Geburah and Chesed.', lights: 'a clear white line along five more paths', paths: CLIMB[2], pic: pathPic(CLIMB[2]), build: (r) => walkLesson(r, 2, before(2)) },
  { id: 't9-4', title: 'Over the gap', kind: 'lesson', about: 'The Chariot, The Lovers, The Hierophant, The Emperor and The High Priestess: the paths that cross to the top.', lights: 'a clear white line along five more paths', paths: CLIMB[3], pic: pathPic(CLIMB[3]), build: (r) => walkLesson(r, 3, before(3)) },
  { id: 't9-5', title: 'To the crown', kind: 'lesson', about: 'The Empress, The Magician and The Fool, and then the whole climb from the ground up.', lights: 'a clear white line along the last three paths', paths: CLIMB[4], pic: pathPic(CLIMB[4]), build: (r) => { const runs = shuffle(RUNS[4], r), old = shuffle(CLIMB[3], r); return [
    ...pathSteps(r, CLIMB[4], before(4)), make.lay([...CLIMB[4], ...old.slice(0, 2)], PART[4]), make.follow(...runs[0]),
    { t: 'teach', title: 'The story, backwards', text: 'Tarot often tells its story from The Fool to The World. When you climb the Tree you meet them the other way round: The World first, and The Fool last.', fig: { base: 'lit', paths: true, glow: true } },
    make.cardPaths(r, [...CLIMB[4], old[2]]), make.follow(...CLIMBS[2]), make.cardIs(r, old[3], before(5)), make.follow(...pick(CLIMBS.slice(0, 2), r)),
  ]; } },
  { id: 't9-6', title: 'Walk the whole Tree', kind: 'boss', about: 'Every path and every card. Finish it, and one small light climbs your Tree from the ground to the crown.', lights: 'one small light, climbing from the ground to the crown', pic: { base: 'lit', paths: true, glow: true }, build: (r) => { const s = shuffle(LETTER_IDS, r), t = shuffle(LETTER_IDS, r), g = shuffle([0, 1, 2, 3], r); return [
    make.cardJoins(r, s[0], LETTER_IDS), make.cardIs(r, s[1], LETTER_IDS), make.follow(...pick(RUNS[g[0]], r)), make.cardOn(r, s[2], LETTER_IDS), make.lay(CLIMB[g[1]], PART[g[1]]), make.cardFits(r, s[3], LETTER_IDS), make.cardPaths(r, t.slice(0, 4)),
    make.follow(...pick(RUNS[g[2]].filter((x) => x[1].length > 2).concat(g[2] === 0 ? RUNS[0] : []), r)), make.cardIs(r, s[4], LETTER_IDS), make.lay(CLIMB[g[3]], PART[g[3]]), make.cardOn(r, s[5], LETTER_IDS), make.cardFits(r, s[6], LETTER_IDS), make.cardJoins(r, s[7], LETTER_IDS), make.follow(...pick(CLIMBS, r)),
  ]; } },
];

// ---------- Unit 10: the learner's own Tree ----------
const ownFig = (own: Own[]): Fig => { const ids = pathsOf(own); return { ...pathFig(ids), glow: true, mine: ids, runes: ids, rings: ids, bright: ids }; };
/** Where the three paths meet, in a sentence. */
export function meeting(own: Own[]): string {
  const ids = pathsOf(own), n = lampsOf(own).length, shared = lampsOf(own).filter((x) => ids.filter((k) => climb(k).includes(x)).length > 1);
  if (ids.length === 1) return `All three stand in ${signOfOwn(own[0])}, so they share one path.`;
  const twins = own.length > ids.length ? own.filter((o) => own.some((x) => x !== o && x.k === o.k)) : [], same = twins.length ? `${sentence(inWords(twins[0]))} and ${inWords(twins[1])} share the path of ${LETTERS[twins[0].k].name}. ` : '';
  return `${same}${shared.length ? `The paths meet at ${list(shared.map((x) => sphere(x).name))}, and touch ${NUMBER[n]} lamps in all.` : `The paths do not meet. They touch ${NUMBER[n]} different lamps.`}`;
}
const sentence = (s: string) => s[0].toUpperCase() + s.slice(1);
/** Meeting one of the three: the sign it stands in, and the path that lights. */
const ownPath = (o: Own): Ex => { const t = LETTERS[o.k], of = `${t.of} belongs to the letter ${t.name}`; return { t: 'teach', title: standsIn(o), path: o.k, text: o.who === 'rise'
  ? (o.yours ? `${t.of} was rising in the east when you were born. ${of}, so this is the path of your rising sign.` : `${t.of} is rising over London as you read this. ${of}. Add a birth time and place under Astrology, and this path becomes your own.`)
  : o.yours ? `The ${o.who === 'sun' ? 'Sun' : 'Moon'} was in ${t.of} when you were born. ${of}, so this is your ${o.who === 'sun' ? 'Sun' : 'Moon'}’s path.` : `The ${o.who === 'sun' ? 'Sun' : 'Moon'} is in ${t.of} today. ${of}. Add your birth details under Astrology, and this path becomes your own.` }; };
const besides = (r: Rng, ids: LetterId[], n: number) => shuffle(SINGLES.filter((x) => !ids.includes(x)), r).slice(0, n);
const U10: Lesson[] = [
  { id: 't10-1', title: 'The path of the Sun', kind: 'lesson', about: 'The sign the Sun stood in when you were born, or stands in today, and the path that lights on the Tree.', lights: 'a bright line along the Sun’s path', pic: { base: 'glass', lit: [6], paths: true, hot: [6] }, build: (r, own = SAMPLE) => { const o = own[0]; return [
    { t: 'teach', title: 'Every sign has a path', text: 'Each sign of the zodiac has a letter, and each letter has a path. So wherever something stands in the sky, it lights one path on the Tree.', fig: { ...pathFig(SINGLES), names: [], glow: true, runes: SINGLES, rings: SINGLES, bright: SINGLES } },
    ownPath(o), make.signLetter(r, o.k), make.signPath(r, o.k), make.trace(o.k), make.signCard(r, o.k),
    { t: 'teach', title: 'The Sun’s other path', text: 'The Sun itself belongs to Resh, with The Sun card. Everyone shares that path. The sign it stands in lights a second one, and that is the one that differs from person to person.', path: 'resh' },
    make.cardJoins(r, 'resh', LETTER_IDS), make.signs(r, [o.k, ...besides(r, [o.k], 3)], 'card'), make.along(o),
  ]; } },
  { id: 't10-2', title: 'The path of the Moon', kind: 'lesson', about: 'The sign the Moon stood in, which changes every two or three days, and the path that lights.', lights: 'a bright line along the Moon’s path', pic: { base: 'glass', lit: [9], paths: true, hot: [9] }, build: (r, own = SAMPLE) => { const o = own[1]; return [
    { t: 'teach', title: 'The Moon moves fast', text: 'The Sun stays in one sign for about a month. The Moon changes sign every two or three days, so the path it lights changes just as often.', fig: { base: 'glass', lit: [9], hot: [9], names: [9], paths: true, marks: [9] } },
    ownPath(o), make.signPath(r, o.k), make.otherEnd(o), make.cardOn(r, o.k, LETTER_IDS), make.signLetter(r, o.k),
    { t: 'teach', title: 'The Moon’s other path', text: 'The Moon itself belongs to Gimel, with The High Priestess. It is the long path from the heart to the crown, and everyone shares it.', path: 'gimel' },
    make.cardJoins(r, 'gimel', LETTER_IDS), make.signs(r, [o.k, ...besides(r, [o.k], 3)], 'path'), make.along(o),
  ]; } },
  { id: 't10-3', title: 'The path of the rising sign', kind: 'lesson', about: 'The sign coming up in the east at the moment of birth, and the path that lights.', lights: 'a bright line along the path of the rising sign', pic: { base: 'glass', lit: [10], paths: true, hot: [10] }, build: (r, own = SAMPLE) => { const o = own[2]; return [
    { t: 'teach', title: 'The sign in the east', text: 'The earth turns, and a new sign comes up in the east about every two hours. The one coming up at the moment of a birth is called the rising sign.', fig: { base: 'glass', lit: [10], hot: [10], names: [10], paths: true, marks: [10] } },
    ownPath(o), make.signCard(r, o.k), make.signPath(r, o.k), make.cardFits(r, o.k, SINGLES), make.otherEnd(o), make.trace(o.k),
    make.signs(r, [o.k, ...besides(r, [o.k], 3)], 'letter'), make.along(o),
  ]; } },
  { id: 't10-4', title: 'Your three paths', kind: 'lesson', about: 'The Sun, the Moon and the rising sign on one Tree, and the lamps where their paths meet.', lights: 'all three paths, written out under your Tree', pic: { base: 'glass', lit: [10, 9, 6], paths: true, hot: [10, 9, 6] }, build: (r, own = SAMPLE) => { const ids = pathsOf(own), four = [...ids, ...besides(r, ids, 4 - ids.length)]; return [
    { t: 'teach', title: 'Three paths, one Tree', text: `${own.map((o, i) => `${i ? inWords(o) : nameOf(o)} lights ${LETTERS[o.k].name}`).join(', ').replace(/, (?=[^,]*$)/, ', and ')}. Here they are together.`, fig: ownFig(own) },
    make.signs(r, four, 'path'), make.lay(shuffle(four, r), partOf(four)),
    { t: 'teach', title: 'Where they meet', text: meeting(own), fig: ownFig(own) },
    make.touches(r, own), make.signLetter(r, ids[0]), make.cardJoins(r, ids[ids.length - 1], SINGLES), make.signs(r, four, 'card'), make.along(own[Math.floor(r() * 3)]),
  ]; } },
  { id: 't10-5', title: 'The whole Tree', kind: 'lesson', about: 'A look back over everything: lamps, pillars, worlds, letters and cards.', lights: 'a soft halo behind the whole Tree', pic: { base: 'lit', paths: true, halo: true }, build: (r) => { const s = shuffle(LETTER_IDS, r), n = shuffle(ALL, r); return [
    { t: 'teach', title: 'All of it, together', text: 'Ten lamps, three pillars, four worlds, and twenty-two paths with their letters and cards. You have met every part of the Tree. Here is a little of each.', fig: { base: 'lit', paths: true, glow: true, halo: true } },
    make.place(r, ALL, 'planet'), make.after(pick([2, 3, 4, 5, 6, 7, 8], r)), make.stands(n[0]), make.stages(r, [pick(WORLD_IDS, r)])[0], make.suit(r, pick(WORLD_IDS, r)), make.runes(r, 'means', s.slice(0, 8)), make.cardIs(r, s[8], LETTER_IDS), make.whose(r, pick(ALL.filter((k) => k < 10), r), ALL), make.follow(...pick(CLIMBS, r)),
  ]; } },
  { id: 't10-6', title: 'Your own Tree', kind: 'boss', about: 'The last challenge: everything on the Tree, and your three paths. Finish it, and the whole Tree lights for you.', lights: 'your three paths, shining brightest of all', pic: { base: 'lit', paths: true, glow: true, halo: true }, build: (r, own = SAMPLE) => { const ids = pathsOf(own), s = shuffle(LETTER_IDS.filter((k) => !ids.includes(k)), r), n = shuffle(ALL.filter((k) => k < 10), r), g = Math.floor(r() * 5); return [
    make.means(r, n[0], ALL), make.signCard(r, own[0].k), make.runeMeans(r, s[0], LETTER_IDS), make.stands(n[1]), make.signPath(r, own[1].k), make.stages(r, [pick(WORLD_IDS, r)])[0], make.cardOn(r, own[2].k, LETTER_IDS), make.planet(r, n[2]), make.lay(CLIMB[Math.min(3, g)], PART[Math.min(3, g)]), make.cardIs(r, s[1], LETTER_IDS), make.touches(r, own), make.follow(...pick(CLIMBS, r)),
    { t: 'place', ask: 'Build the whole Tree', lamps: shuffle(ALL, r), by: 'name', raise: PILLAR_IDS, why: 'Ten lamps and three pillars, each in its own place.' },
  ]; } },
];

const INDIGO: [string, string] = ['86,80,236', '164,168,255'];
export const UNITS: Unit[] = [
  { id: 't1', name: 'How the Tree is made', line: 'Ten lamps, their names, and the lines between them', hue: INDIGO, lessons: U1,
    won: ['The first lamp is lit', 'You know the shape of the Tree now: ten lamps, twenty-two paths, and the way the light came down.'] },
  { id: 't2', name: 'The lower lamps', line: 'Malkuth, Yesod, Hod and Netzach, one at a time', hue: ['122,72,226', '200,164,255'], lessons: U2,
    won: ['Four lamps are lit', 'You met Malkuth, Yesod, Hod and Netzach: the body, dreams, thinking and feeling.'] },
  { id: 't3', name: 'The middle lamps', line: 'Tiphareth, Geburah and Chesed', hue: ['214,40,76', '255,150,162'], lessons: U3,
    won: ['Seven lamps are lit', 'You met Tiphareth at the heart, Geburah that says no, and Chesed that gives.'] },
  { id: 't4', name: 'The top of the Tree', line: 'Binah, Chokmah, Kether, and the hidden gap below them', hue: ['74,104,196', '176,198,255'], lessons: U4,
    won: ['Ten lamps are lit', 'You met Binah that gives shape, Chokmah the spark, Kether the beginning, and the gap below them.'] },
  { id: 't5', name: 'The three pillars', line: 'Severity, Mercy and the way between', hue: INDIGO, lessons: U5,
    won: ['Three pillars stand', 'Severity sets limits, Mercy pours out, and the middle way brings the two together.'] },
  { id: 't6', name: 'The four worlds', line: 'From a first spark to a finished thing', hue: ['14,122,246', '104,200,255'], lessons: U6,
    won: ['Four worlds open', 'Everything made passes through four worlds: a spark, an idea, a plan and a finished thing.'] },
  { id: 't7', name: 'The first ten letters', line: 'Three mothers and seven doubles', hue: ['24,150,150', '120,232,224'], lessons: U7,
    won: ['Ten letters lit', 'You know the three mothers and the seven doubles, and the path that each one lights.'] },
  { id: 't8', name: 'The twelve single letters', line: 'One for every sign of the zodiac', hue: ['24,160,92', '112,240,152'], lessons: U8,
    won: ['Every path lit', 'You know the twelve single letters, one for each sign. That makes all twenty-two.'] },
  { id: 't9', name: 'Walking the paths', line: 'The Major Arcana, laid along the Tree', hue: ['222,84,34', '255,172,120'], lessons: U9,
    won: ['Every path walked', 'Every card of the Major Arcana has its own path now, and you know which lamps it joins.'] },
  { id: 't10', name: 'Your own Tree', line: 'The paths of your Sun, Moon and rising sign', hue: INDIGO, lessons: U10 },
];
export const LESSONS = UNITS.flatMap((u) => u.lessons);
export const lessonById = (id: string) => LESSONS.find((l) => l.id === id);
export const unitOf = (id: string) => UNITS.find((u) => u.lessons.some((l) => l.id === id))!;
export const nextLesson = (done: Record<string, unknown>) => LESSONS.find((l) => !done[l.id]) ?? null;
export const isOpen = (id: string, done: Record<string, unknown>) => { const i = LESSONS.findIndex((l) => l.id === id); return i === 0 || (i > 0 && !!done[LESSONS[i - 1].id]); };
/** The last lesson of each unit, in order; a unit not yet written has none. */
export const ENDS = UNITS.map((u) => u.lessons[u.lessons.length - 1]?.id ?? `${u.id}-end`);

/** The spheres whose names have been met, from the foot up. */
export const metSpheres = (done: Record<string, unknown>) => LESSONS.filter((x) => done[x.id]).flatMap((x) => x.spheres ?? []);
/** The spheres that have had a lesson of their own, so all that belongs to them is known. */
export const deepSpheres = (done: Record<string, unknown>) => LESSONS.filter((x) => done[x.id] && x.deep).map((x) => x.deep!);
/** The spheres fully lit: Malkuth when Unit 1 is finished, and the rest as each has its own lesson. */
export const litSpheres = (done: Record<string, unknown>) => SPHERES.map((s) => s.n).filter((n) => (n === 10 && done['t1-7']) || deepSpheres(done).includes(n)).reverse();
/** The Hebrew letters learned, in the order they were met. */
export const metLetters = (done: Record<string, unknown>) => LESSONS.filter((x) => done[x.id]).flatMap((x) => x.runes ?? []);
/** The paths walked, from the ground up. */
export const metPaths = (done: Record<string, unknown>) => LESSONS.filter((x) => done[x.id]).flatMap((x) => x.paths ?? []);
/** The learner's Tree, as far as it has been learned. */
export const mapOf = (done: Record<string, unknown>, own: Own[] = []): Fig => ({ mine: pathsOf(own.filter((_, i) => done[`t10-${i + 1}`])), halo: !!done['t10-5'], shine: !!done['t10-6'], base: done['t1-1'] ? 'glass' : 'dark', tint: metSpheres(done), lit: litSpheres(done), names: metSpheres(done), flash: !!done['t1-5'], paths: !!done['t1-6'], gap: !!done['t4-1'], pillars: PILLAR_IDS.filter((k) => done[{ severity: 't5-1', mercy: 't5-2', middle: 't5-3' }[k]]), strong: done['t5-5'] ? PILLAR_IDS : done['t5-4'] ? ['severity', 'mercy'] : [], worlds: WORLD_IDS.filter((_, i) => done[`t6-${i + 1}`]), letters: !!done['t6-5'], vivid: !!done['t6-6'], runes: metLetters(done), rings: done['t8-5'] ? LETTER_IDS : done['t7-5'] ? FIRST : [], bright: done['t8-6'] ? LETTER_IDS : done['t7-6'] ? FIRST : [], glow: !!done['t8-6'], walked: metPaths(done), climb: !!done['t9-6'], marks: deepSpheres(done),
  beams: PATHS.map((p) => [p.from, p.to] as [number, number]).filter(([a, b]) => done['t4-6'] || (done['t4-5'] && b < 4) || (done['t3-6'] && a > 3) || (done['t3-5'] && a > 3 && b === a + 3) || (done['t3-4'] && a === 4 && b === 5) || (done['t2-6'] && a > 6) || (done['t2-5'] && a === 7 && b === 8)) });

/** A practice round of eight questions, on the spheres met and the parts of the Tree already learned. */
export const canPractise = (done: Record<string, unknown>) => !!done['t1-2'];
export function buildPractice(done: Record<string, unknown>, known: Record<string, { b: number }>, r: Rng): Ex[] {
  const met = metSpheres(done), weak = shuffle(met, r).sort((a, b) => (known[`sphere-${a}`]?.b ?? 0) - (known[`sphere-${b}`]?.b ?? 0)), at = (i: number) => weak[i % weak.length];
  const more = shuffle([...(done['t1-5'] ? [() => make.after(pick([1, 2, 3, 4, 5, 6, 7, 8, 9], r)), () => make.number(r, at(5))] : []), ...(done['t1-6'] ? [() => make.join(r, pick([10, 9, 5, 4, 1], r)), () => make.walk(...pick([[10, 1], [8, 4], [7, 3], [9, 2], [10, 5]] as [number, number][], r))] : []), () => make.named(r, at(6), met), () => make.means(r, at(5), met)], r).slice(0, 2).map((f) => f());
  const deep = shuffle(deepSpheres(done), r).sort((a, b) => (known[`sphere-${a}`]?.b ?? 0) - (known[`sphere-${b}`]?.b ?? 0)), d = (i: number) => deep[i % deep.length], all = LOWER.every((n) => deep.includes(n));
  const later = done['t5-3'] ? shuffle([() => make.stands(d(0)), () => make.on(r, pick(PILLAR_IDS, r)), () => make.needs(r, [pick(PILLAR_IDS, r)])[0], () => make.priestess(r), ...(done['t5-4'] ? [() => make.across(r, pick([...SEV, ...MER], r)), () => make.temple(r)] : []), ...(done['t6-4'] ? [() => make.stages(r, [pick(WORLD_IDS, r)])[0], () => make.homeWorld(d(0)), () => make.suit(r, pick(WORLD_IDS, r)), () => make.letter(r, pick(WORLD_IDS, r)), () => make.worlds(r, pick(['of', 'element'] as const, r)), () => make.next(r, pick([0, 1, 2, 3], r), pick([0, 1, 2] as const, r))] : [])], r) : [];
  if (deep.length) more.splice(0, 2, ...shuffle([() => make.whose(r, d(0), met), () => make.card(r, d(1)), () => make.planet(r, d(0)), () => make.act(r, d(1), 'does'), () => make.angel(r, d(0)), () => make.tapPlanet(d(1)), ...(all ? [() => make.belongs(r, pick(['planet', 'strength', 'shadow', 'angel', 'cards'] as const, r), shuffle(deep, r))] : []), ...(deep.includes(6) ? [() => make.courts(r, pick(deep.filter((n) => n < 10 && court(n)), r))] : [])], r).slice(0, later.length ? 2 : 3).map((f) => f()), ...later.slice(0, 1).map((f) => f()));
  const runes = metLetters(done), ls = shuffle(runes, r).sort((a, b) => (known[`letter-${a}`]?.b ?? 0) - (known[`letter-${b}`]?.b ?? 0));
  const trod = metPaths(done), tk = trod.length ? shuffle(trod, r).sort((a, b) => (known[`letter-${a}`]?.b ?? 0) - (known[`letter-${b}`]?.b ?? 0))[0] : null, far = CLIMB.filter((_, i) => done[`t9-${i + 1}`]).length;
  const onPaths: (() => Ex)[] = tk ? [() => make.cardJoins(r, tk, trod), () => make.cardIs(r, tk, trod), () => make.cardFits(r, tk, trod), () => make.cardOn(r, tk, trod), () => make.follow(...pick(RUNS[Math.floor(r() * far)], r)), () => { const n = Math.floor(r() * Math.min(4, far)); return make.lay(CLIMB[n], PART[n]); }] : [];
  const onLetters = runes.length ? [pick([() => make.trace(ls[0], true), () => make.runeName(r, ls[0], runes), () => make.runeFind(r, ls[0], runes), () => make.runeMeans(r, ls[0], runes)], r)(), pick([() => make.runeCard(r, ls[1], runes), () => make.runeOf(r, ls[1]), () => make.runePath(r, ls[1], runes), () => make.runeSound(r, ls[1], runes), ...(runes.length > 3 ? [() => make.runes(r, pick(['means', 'card', 'of'] as const, r), ls)] : []), ...(done['t8-5'] ? [() => make.runeFinal(r, pick(FINAL_IDS, r))] : []), ...onPaths], r)()] : null;
  if (deep.length) return [...shuffle([...(onLetters ?? [make.find(at(0)), make.about(r, at(1), met)]), make.means(r, at(2), met), make.pairs(r, shuffle(met, r).slice(0, 4), pick(['meaning', 'brief'] as const, r)), ...more], r), make.place(r, all && r() < .5 ? deep.slice(0, 6) : shuffle(met, r).slice(0, 6), all ? pick(['name', 'meaning'] as const, r) : 'name', [])];
  return [...shuffle([make.find(at(0)), make.about(r, at(1), met), make.which(r, at(2), met), make.means(r, at(3), met), make.pairs(r, met.length < 5 ? met : shuffle(met, r).slice(0, 4), pick(['meaning', 'brief'] as const, r)), ...more], r), make.place(r, shuffle(met, r).slice(0, 6), pick(['name', 'meaning'] as const, r), ALL.filter((n) => !met.includes(n)))];
}
