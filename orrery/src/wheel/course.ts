// The Wheel: the astrology course. Ten units lead from the empty circle to a whole chart; each lesson lights another
// part of the wheel. Lessons are built with the random source passed in, so they come out differently each time and
// the tests can check every one they could make.
import { SIGNS, type Element } from '../correspondences';
import { RISE_D } from './orbs';

export type Mode = 'Cardinal' | 'Fixed' | 'Mutable';
export type Rng = () => number;
export const ELS: Element[] = ['Fire', 'Earth', 'Air', 'Water'];
export const MODES: Mode[] = ['Cardinal', 'Fixed', 'Mutable'];
const m12 = (i: number) => ((i % 12) + 12) % 12;
export const signName = (i: number) => SIGNS[m12(i)].name;
export const elOf = (i: number) => SIGNS[m12(i)].element;
export const modeOf = (i: number) => SIGNS[m12(i)].modality as Mode;
export const opposite = (i: number) => m12(i + 6);
/** The day each sign begins in a usual year, as month and day. It can fall a day either side. */
export const STARTS: [number, number][] = [[3, 21], [4, 20], [5, 21], [6, 21], [7, 23], [8, 23], [9, 23], [10, 23], [11, 22], [12, 22], [1, 20], [2, 19]];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const DAYS_IN = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
export const monthName = (m: number) => MONTHS[m - 1];
/** The Sun sign of a birthday, by the usual dates. */
export function signOfDay(month: number, day: number): number {
  const at = ([m, d]: [number, number]) => m * 100 + d, x = at([month, day]);
  for (let i = 0; i < 12; i++) { const a = at(STARTS[i]), b = at(STARTS[(i + 1) % 12]); if (a < b ? x >= a && x < b : x >= a || x < b) return i; }
  return 9;
}
/** Whether a birthday falls on the day a sign usually changes, or the day before, so that the year and the hour decide. */
export const onEdge = (month: number, day: number) => STARTS.some(([m, d]) => m === month && (d === day || d - 1 === day));
export const datesOf = (i: number) => { const [m, d] = STARTS[i], [m2, d2] = STARTS[m12(i + 1)]; return `${d} ${MONTHS[m - 1]} to ${d2 - 1} ${MONTHS[m2 - 1]}`; };

/** What a drawing of the wheel shows. Signs are numbered from Aries, 0 to 11. */
export interface Fig {
  names?: boolean; glyphs?: boolean; els?: boolean; modes?: boolean; axes?: boolean;
  /** Signs picked out, with the rest dimmed; and signs joined by a line, to show a triangle or a cross. */
  hot?: number[]; link?: number[];
  /** A mark where the wheel begins; where the Sun is, in degrees round the wheel; and the learner's own sign. */
  start?: boolean; sun?: number | null; you?: number | null;
  /** The Sun goes slowly round its road, to show the year. */
  orbit?: boolean;
  /** Planets shown in the ring inside the signs, each in a sign it rules. */
  orbs?: number[];
  /** Planets shown where they stand in a sky: which of them, one picked out, the Moon drawn in its phase, and marks on those moving backwards. */
  sky?: { lon: number[]; retro?: boolean[]; show: number[]; mark?: number; phase?: boolean };
  /** Aspects drawn as coloured lines across the wheel, each from one degree to another: its kind, whether its glyph is shown at the middle, and whether it is close enough to be drawn brighter. */
  lines?: { a: number; b: number; kind: number; glyph?: boolean; tight?: boolean; /** The strongest of them, drawn in gold. */ best?: boolean }[];
  /** The web of lines pinned in gold at its ends. */
  pins?: boolean;
  /** The ring of houses inside the signs: those lit, those picked out, whether the numbers are written, the horizon (a line across, or marks at its two ends), the lower half edged in gold, and how far the signs are turned so that a rising sign stands on the left. Cusps are degrees of the zodiac, one sign each unless given. */
  houses?: { lit?: number[]; hot?: number[]; nums?: boolean; horizon?: boolean | 'ends'; /** `all` closes the gold edge right round. */ gold?: boolean | 'all'; /** The upright line, marked at the top and the bottom. */ mid?: boolean; spin?: number; cusps?: number[]; fresh?: number[] };
}
/** A mark to read: a planet's glyph, or a shape drawn as a path, with its name and a line beneath. */
export interface Mark { planet?: string; d?: string; glyph?: number; phase?: number; aspect?: number; house?: number; /** A step in an order, by its number. */ n?: number; b: string; s: string }
export interface Opt { label: string; sub?: string; /** A sign whose glyph is shown; `bare` shows the glyph alone. */ glyph?: number; bare?: boolean; el?: Element; /** A planet whose glyph is shown. */ planet?: string; /** A phase of the Moon, drawn. */ phase?: number; /** An aspect whose glyph is shown. */ aspect?: number }
export type Ex =
  /** Something new, with a drawing of the wheel or a row of signs to meet. */
  | { t: 'teach'; title: string; text: string; fig?: Fig; cards?: number[]; /** The month drawn as a ring of eight moons, with these picked out (none for all). */ moons?: number[]; /** A sign's figure over its stars, a planet's glyph, or two short lists side by side. */ art?: number; planet?: string; lists?: [string, string[]][];
      /** A planet drawn as a disc; or a row of marks to read, each a glyph or a shape with a name and a line. */ orb?: number; marks?: Mark[] }
  /** `sg` is the sign a round is about, so that what is known of it can be kept. */
  | { t: 'choice'; ask: string; opts: Opt[]; a: number; why: string; /** A sign's glyph, shown large. */ big?: number; fig?: Fig; /** Words someone says; or a sign's stars, joined but with no figure. */ quote?: string; stars?: number; sg?: number;
      /** A planet's glyph, shown large; and the planet a round is about. */ bigP?: string; pl?: number;
      /** A phase of the Moon, shown large; the phase a round is about; and a planet and a sign shown as two tiles. */ bigPh?: number; ph?: number; tiles?: [number, number];
      /** An aspect's glyph, shown large; the aspect a round is about; and two planets with an aspect between them, shown as three tiles. */ bigA?: number; as?: number; trio?: [number, number, number];
      /** The house a round is about; and a planet with a house, shown as two tiles. */ hs?: number; htiles?: [number, number]; /** A planet, a sign and a house, shown as three tiles. */ whole?: [number, number, number] }
  | { t: 'pairs'; ask: string; pairs: { l: Opt; r: string }[]; why: string }
  | { t: 'sort'; ask: string; bins: { label: string; note?: string; el?: Element }[]; items: { label: string; glyph?: number; planet?: string; bin: number }[]; why: string; sg?: number }
  /** Signs in the order of the wheel; or, with `planets`, planets from fastest to slowest. */
  | { t: 'order'; ask: string; items: number[]; why: string; planets?: boolean; phases?: boolean; aspects?: boolean; /** The steps of a reading, in order. */ steps?: boolean }
  /** Build a sentence: the planet and the sign that make it are picked from two rows of tiles. */
  | { t: 'build'; say: string; planets: number[]; signs: number[]; p: number; s: number; why: string; pl?: number; /** The second row is of houses, not signs. */ houses?: boolean; hs?: number; /** A third row, of houses, for a whole sentence. */ third?: number[]; h?: number; /** All three rows are signs: of the Sun, of the Moon, and rising. */ three?: boolean; sg?: number }
  /** Turn the wheel: any of the signs in `ok` under the marker is right. It starts with `from` at the top. */
  | { t: 'ring'; ask: string; ok: number[]; fig: Fig; from: number; why: string; sg?: number }
  /** Join the stars: the learner taps from star to star, and the figure appears. Not marked. */
  | { t: 'stars'; sign: number }
  /** The learner's birthday, asked for when no chart is kept. Not marked. */
  | { t: 'born' };
/** The sky at one moment: where each of the ten planets stands, in degrees round the wheel, and which are moving backwards. */
export interface Sky { lon: number[]; retro: boolean[] }
/** What is known of the learner and of the day: their Sun sign if any, where the Sun is now, and the whole sky now. */
/** A birth chart, when a birth time and place are known: the rising degree, the twelve house cusps and where the ten planets stood. */
export interface Natal { asc: number; cusps: number[]; lon: number[] }
export interface Me { sun: number | null; todayLon: number; sky: Sky; chart?: Natal | null; /** The chart of someone born today, at this hour, in London: the example for whoever has no birth time saved. */ day?: Natal | null; /** How many times the lesson about to be played has been finished before. */ nth?: number }
/** A step that waits to see what is known of the learner. */
export type Step = Ex | ((me: Me) => Ex);
export const SCORED = (x: Step) => typeof x === 'function' || (x.t !== 'teach' && x.t !== 'born' && x.t !== 'stars');
export interface Lesson {
  id: string; title: string; kind: 'lesson' | 'boss' | 'speed'; about: string;
  /** What it lights on the wheel, if anything; and the sign it is about. */
  lights?: string; sign?: number;
  /** The planets it is about; or planets drawn to stand for it. */
  orbs?: number[]; pic?: number[];
  /** A phase of the Moon drawn to stand for it; or an aspect. */
  moon?: number; asp?: number;
  /** A house drawn to stand for it, or -1 for the lower half of the ring. */
  house?: number;
  /** One of the big three drawn to stand for it: the Sun, the Moon, the rising sign, the ring round them, or all three. */
  three?: number;
  /** The whole chart drawn to stand for it: a crowd in one house, one line, five steps, a day to remember, all its planets, or the finished wheel. */
  whole?: number;
  /** A round against the clock: questions on these signs, or on these planets, for so many seconds. */
  speed?: { secs: number; signs: number[]; orbs?: number[]; sky?: boolean; asp?: boolean; hs?: boolean | 'all' };
  build(r: Rng, me: Me): Step[];
}
export interface Unit { id: string; name: string; line: string; lessons: Lesson[] }

// ---------- the makers ----------
export const shuffle = <T>(list: readonly T[], r: Rng): T[] => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = <T>(a: readonly T[], r: Rng): T => a[Math.floor(r() * a.length)];
const sign = (r: Rng) => Math.floor(r() * 12);
const others = (i: number, n: number, r: Rng, not: number[] = []) => shuffle(SIGNS.map((_, k) => k).filter((k) => k !== i && !not.includes(k)), r).slice(0, n);
const low = (s: string) => s.toLowerCase();
const list3 = (a: string[]) => `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}`;
/** The same, for a list of any length. */
const list3x = (a: string[]) => (a.length < 2 ? a.join('') : list3(a));
const signsOf = (f: (i: number) => boolean) => SIGNS.map((_, i) => i).filter(f);
const asOpts = (right: Opt, wrong: Opt[], r: Rng) => { const opts = shuffle([right, ...wrong], r); return { opts, a: opts.indexOf(right) }; };
const say = (ask: string, right: string, wrong: string[], why: string, r: Rng, more: { fig?: Fig } = {}): Ex => ({ t: 'choice', ask, ...asOpts({ label: right }, wrong.map((label) => ({ label })), r), why, ...more });
const named = (i: number): Opt => ({ label: signName(i), glyph: m12(i) });
const EL_OPTS: Opt[] = [{ label: 'Fire', sub: 'Bold', el: 'Fire' }, { label: 'Earth', sub: 'Steady', el: 'Earth' }, { label: 'Air', sub: 'Curious', el: 'Air' }, { label: 'Water', sub: 'Feeling', el: 'Water' }];
const MODE_OPTS: Opt[] = [{ label: 'Cardinal', sub: 'Begins' }, { label: 'Fixed', sub: 'Holds' }, { label: 'Mutable', sub: 'Changes' }];
/** What each sign is named after. */
export const EMBLEM: string[] = ['The ram', 'The bull', 'The twins', 'The crab', 'The lion', 'The maiden', 'The scales', 'The scorpion', 'The archer', 'The sea-goat', 'The water-bearer', 'The fish'];
/** What each glyph is a drawing of. */
export const GLYPH: string[] = ['The ram’s horns', 'The bull’s head and horns', 'The twins, side by side', 'The crab’s claws', 'The lion’s mane and tail', 'An M whose tail curls in', 'The beam of the scales', 'An M that ends in a sting', 'The archer’s arrow', 'The sea-goat’s horn and curled tail', 'Two waves of water', 'Two fish tied together'];
/** The six pairs across the wheel, and what each end stands for. */
export const AXES: [string, string][] = [['Myself', 'The two of us'], ['What is mine', 'What is shared'], ['Facts close at hand', 'Meaning far away'], ['Home and family', 'Work and the wider world'], ['The one who shines', 'The group and its ideals'], ['Sorting the details', 'Letting go into the whole']];

export const make = {
  after: (r: Rng, i = sign(r)): Ex => ({ t: 'choice', ask: `Which sign comes after ${signName(i)}?`, ...asOpts(named(i + 1), [named(i + 2), named(i - 1), named(i + 4)], r), why: `${signName(i)}, then ${signName(i + 1)}.` }),
  glyph: (r: Rng, i = sign(r)): Ex => ({ t: 'choice', ask: 'Which sign is this?', big: i, ...asOpts({ label: signName(i) }, others(i, 3, r).map((k) => ({ label: signName(k) })), r), why: `${signName(i)}: ${low(GLYPH[i])}.` }),
  find: (r: Rng, i = sign(r)): Ex => ({ t: 'choice', ask: `Which glyph is ${signName(i)}?`, ...asOpts({ label: signName(i), glyph: i, bare: true }, others(i, 3, r).map((k) => ({ label: signName(k), glyph: k, bare: true })), r), why: `${signName(i)}: ${low(GLYPH[i])}.` }),
  el: (r: Rng, i = sign(r)): Ex => ({ t: 'choice', ask: `Which element is ${signName(i)}?`, opts: EL_OPTS, a: ELS.indexOf(elOf(i)), why: `${list3(signsOf((k) => elOf(k) === elOf(i)).map(signName))} are the ${low(elOf(i))} signs.` }),
  nextEl: (r: Rng, i = sign(r)): Ex => ({ t: 'choice', ask: `${signName(i)} is ${elOf(i) === 'Fire' || elOf(i) === 'Water' ? 'a' : 'an'} ${low(elOf(i))} sign. Which element is the next sign, ${signName(i + 1)}?`, opts: EL_OPTS, a: ELS.indexOf(elOf(i + 1)), why: 'Fire, earth, air, water: the same order all the way round.' }),
  mode: (r: Rng, i = sign(r)): Ex => ({ t: 'choice', ask: `Is ${signName(i)} cardinal, fixed or mutable?`, opts: MODE_OPTS, a: MODES.indexOf(modeOf(i)), why: `${list3(signsOf((k) => modeOf(k) === modeOf(i)).map(signName))} are the ${low(modeOf(i))} signs.` }),
  combo(r: Rng, i = sign(r)): Ex {
    const same = signsOf((k) => elOf(k) === elOf(i) && k !== i), cross = pick(signsOf((k) => modeOf(k) === modeOf(i) && k !== i), r);
    return { t: 'choice', ask: `Which sign is ${low(modeOf(i))} ${low(elOf(i))}?`, ...asOpts(named(i), [...same, cross].map(named), r), why: `${signName(i)} is the ${low(modeOf(i))} sign of ${low(elOf(i))}.` };
  },
  opp: (r: Rng, i = sign(r)): Ex => ({ t: 'choice', ask: `Which sign sits opposite ${signName(i)}?`, ...asOpts(named(i + 6), [named(i + 5), named(i + 7), named(i + 3)], r), why: `${signName(i)} and ${signName(i + 6)} face each other, six signs apart.` }),
  sortEl(r: Rng): Ex { const six = shuffle(SIGNS.map((_, i) => i), r).slice(0, 6); return { t: 'sort', ask: 'Sort each sign into its element', bins: ELS.map((e) => ({ label: e, el: e })), items: six.map((i) => ({ label: signName(i), glyph: i, bin: ELS.indexOf(elOf(i)) })), why: 'Fire, earth, air, water: the same order three times round the wheel.' }; },
  sortMode(r: Rng): Ex { const six = shuffle(SIGNS.map((_, i) => i), r).slice(0, 6); return { t: 'sort', ask: 'Does each sign begin, hold or change?', bins: MODES.map((m, k) => ({ label: m, note: MODE_OPTS[k].sub })), items: six.map((i) => ({ label: signName(i), glyph: i, bin: MODES.indexOf(modeOf(i)) })), why: 'Cardinal, fixed, mutable: the same order four times round the wheel.' }; },
  pairsGlyph: (set: number[]): Ex => ({ t: 'pairs', ask: 'Match each glyph to its sign', pairs: set.map((i) => ({ l: { label: signName(i), glyph: i, bare: true }, r: signName(i) })), why: set.map((i) => `${signName(i)}: ${low(GLYPH[i])}`).join('. ') + '.' }),
  pairsOpp(r: Rng): Ex { const four = shuffle([0, 1, 2, 3, 4, 5], r).slice(0, 4).map((i) => (r() < 0.5 ? i : i + 6)); return { t: 'pairs', ask: 'Match each sign to the one opposite', pairs: four.map((i) => ({ l: named(i), r: signName(i + 6) })), why: 'Opposite signs sit six apart, and share a mode.' }; },
  /** Four signs that follow one another, never running on past Pisces, so that there is no doubt which comes first. */
  order(r: Rng, at = sign(r)): Ex { const from = Math.min(8, m12(at)); return { t: 'order', ask: 'Tap these in the order of the wheel', items: [0, 1, 2, 3].map((k) => m12(from + k)), why: `${[0, 1, 2, 3].map((k) => signName(from + k)).join(', ')}.` }; },
  ringSign: (r: Rng, i = sign(r), fig: Fig = { glyphs: true }): Ex => ({ t: 'ring', ask: `Bring ${signName(i)} to the top`, ok: [m12(i)], fig, from: m12(i + 3 + Math.floor(r() * 7)), why: `${signName(i)}: ${low(GLYPH[m12(i)])}.` }),
  ringEl(r: Rng, e = pick(ELS, r)): Ex { const ok = signsOf((k) => elOf(k) === e); return { t: 'ring', ask: `Bring any ${low(e)} sign to the top`, ok, fig: { glyphs: true }, from: m12(ok[0] + 1 + Math.floor(r() * 3)), why: `${list3(ok.map(signName))} are the ${low(e)} signs.` }; },
  ringCombo: (r: Rng, i = sign(r)): Ex => ({ t: 'ring', ask: `Bring the ${low(modeOf(i))} ${low(elOf(i))} sign to the top`, ok: [i], fig: { glyphs: true, els: true }, from: m12(i + 3 + Math.floor(r() * 7)), why: `${signName(i)} is the ${low(modeOf(i))} sign of ${low(elOf(i))}.` }),
  ringOpp: (r: Rng, i = sign(r)): Ex => ({ t: 'ring', ask: `${signName(i)} is at the top. Turn until its opposite is there`, ok: [opposite(i)], fig: { glyphs: true }, from: i, why: `${signName(i + 6)} faces ${signName(i)} across the wheel.` }),
  /** A birthday well inside a sign. */
  day(r: Rng, i = sign(r)): Ex { const [m, d] = STARTS[i], len = m === 2 ? 28 : DAYS_IN[m - 1], n = d + 9 + Math.floor(r() * 8), over = n > len, day = over ? n - len : n, month = over ? (m % 12) + 1 : m; return { t: 'choice', ask: `Someone is born on ${day} ${MONTHS[month - 1]}. Which is their Sun sign?`, ...asOpts(named(i), [named(i + 1), named(i - 1)], r), why: `The Sun is in ${signName(i)} from about ${datesOf(i)}.` }; },
};

// ---------- Unit 1 ----------
const teach = (title: string, text: string, fig?: Fig, cards?: number[]): Ex => ({ t: 'teach', title, text, fig, cards });
const ALL: Fig = { glyphs: true, els: true };
const U1: Lesson[] = [
  { id: 'a1-1', title: 'What the sky is doing', kind: 'lesson', about: 'Why there is a wheel at all: the Sun’s yearly road, cut into twelve.', lights: 'The ring',
    build: (r, me) => [
      teach('The Sun’s road', 'Seen from Earth, the Sun seems to move against the stars, all the way round and back to where it began in one year. That circle is the wheel of astrology.', { sun: me.todayLon, orbit: true }),
      teach('Twelve equal parts', 'The circle is cut into twelve equal parts, the signs. Each is 30 degrees wide, and the Sun spends about a month in each.', { names: true, sun: me.todayLon }),
      say('About how long does the Sun spend in one sign?', 'A month', ['A week', 'A year'], 'Twelve signs share one year, so each gets about a month.', r),
      teach('Where the wheel starts', 'The wheel begins at the March equinox, around 21 March, when day and night are equal. That first point is the start of Aries.', { names: true, hot: [0], start: true }),
      say('Where does the wheel begin?', 'At the March equinox, with Aries', ['On 1 January, with Capricorn', 'At midsummer, with Cancer'], 'The first degree of Aries is where the Sun stands at the March equinox.', r),
      teach('Signs are not constellations', 'The signs took their names from constellations, but they are equal slices of the year, not patterns of stars. Over two thousand years the two have drifted nearly a whole sign apart. This course teaches the signs.', { names: true }),
      say('What is a sign?', 'One twelfth of the Sun’s yearly circle', ['A pattern of stars', 'A planet'], 'A sign is a 30 degree slice of the circle, named after a constellation that once lay there.', r),
      teach('A tradition, not a forecast', 'Astrology is a very old language for talking about character and time. This course teaches it as a tradition and a way to reflect. It is not a science, and it does not foretell events.'),
      teach('Turn the wheel', 'On a chart the signs run anticlockwise from Aries. In this game you turn the ring yourself: drag it, or use the arrow keys, until the sign you want sits under the bright marker. Then press Check.', { names: true, glyphs: true, start: true }),
      { ...make.ringSign(r, 0, { names: true, glyphs: true }), ask: 'Bring Aries, where the wheel begins, to the top', why: 'Aries opens the wheel, at the March equinox.' },
      say('How wide is each sign?', '30 degrees', ['12 degrees', '90 degrees'], 'A full circle is 360 degrees. Shared between twelve signs, that is 30 each.', r),
    ] },
  { id: 'a1-2', title: 'The signs in order', kind: 'lesson', about: 'Twelve names and twelve glyphs, from Aries round to Pisces.', lights: 'The twelve glyphs',
    build: (r) => {
      const from = sign(r);
      return [
        teach('Aries to Cancer', 'Aries the ram, Taurus the bull, Gemini the twins, Cancer the crab. Each glyph is a small drawing: the ram’s horns, the bull’s head, two figures side by side, the crab’s claws.', undefined, [0, 1, 2, 3]),
        make.pairsGlyph([0, 1, 2, 3]),
        teach('Leo to Scorpio', 'Leo the lion, Virgo the maiden, Libra the scales, Scorpio the scorpion. Virgo and Scorpio both look like an M: Virgo’s tail curls in, and Scorpio’s ends in a sting.', undefined, [4, 5, 6, 7]),
        make.pairsGlyph([4, 5, 6, 7]),
        teach('Sagittarius to Pisces', 'Sagittarius the archer, Capricorn the sea-goat, Aquarius the water-bearer, Pisces the fish. An arrow, a horn with a curled tail, two waves, and two fish tied together.', undefined, [8, 9, 10, 11]),
        make.pairsGlyph([8, 9, 10, 11]),
        make.order(r, from),
        make.after(r, m12(from + 5)),
        make.glyph(r, pick([5, 7], r)),
        make.ringSign(r, m12(from + 8)),
        make.find(r, m12(from + 10)),
      ];
    } },
  { id: 'a1-3', title: 'Four elements', kind: 'lesson', about: 'Fire, earth, air and water, with three signs each.', lights: 'Four colours',
    build: (r) => {
      const [a, b] = shuffle(SIGNS.map((_, i) => i), r);
      return [
        teach('Fire', 'Aries, Leo and Sagittarius are the fire signs: warm, bold and quick to act. They stand a third of the wheel apart, and make a triangle.', { ...ALL, hot: [0, 4, 8], link: [0, 4, 8] }),
        teach('Earth', 'Taurus, Virgo and Capricorn are the earth signs: steady, practical and at home with real things.', { ...ALL, hot: [1, 5, 9], link: [1, 5, 9] }),
        teach('Air', 'Gemini, Libra and Aquarius are the air signs: curious, sociable and happiest among ideas and words.', { ...ALL, hot: [2, 6, 10], link: [2, 6, 10] }),
        teach('Water', 'Cancer, Scorpio and Pisces are the water signs: feeling, private and quick to sense a mood.', { ...ALL, hot: [3, 7, 11], link: [3, 7, 11] }),
        { t: 'choice', ask: 'Which element is about feeling and mood?', opts: EL_OPTS, a: 3, why: 'Water feels. Fire acts, earth builds and air thinks.' },
        teach('The pattern', 'Round the wheel the elements always come in the same order: fire, earth, air, water, three times over. If you know the tarot suits, these are Wands, Pentacles, Swords and Cups.', ALL),
        make.nextEl(r, pick([0, 4, 8], r)),
        make.sortEl(r),
        make.el(r, a),
        make.ringEl(r),
        make.el(r, b),
      ];
    } },
  { id: 'a1-4', title: 'Three modes', kind: 'lesson', about: 'Each sign begins, holds or changes. Element and mode together make every sign one of a kind.', lights: 'The marks of the three modes',
    build: (r) => {
      const [a, b, c, d] = shuffle(SIGNS.map((_, i) => i), r), M: Fig = { ...ALL, modes: true };
      return [
        teach('Cardinal: the starters', 'Aries, Cancer, Libra and Capricorn each open a season. Cardinal signs begin things. A small triangle marks them on the wheel, and together they make a cross.', { ...M, hot: [0, 3, 6, 9], link: [0, 3, 6, 9] }),
        teach('Fixed: the holders', 'Taurus, Leo, Scorpio and Aquarius sit in the middle of a season. Fixed signs keep going, and are hard to move. A square marks them.', { ...M, hot: [1, 4, 7, 10], link: [1, 4, 7, 10] }),
        teach('Mutable: the changers', 'Gemini, Virgo, Sagittarius and Pisces close a season. Mutable signs adapt, and make ready for what comes next. A ring marks them.', { ...M, hot: [2, 5, 8, 11], link: [2, 5, 8, 11] }),
        { t: 'choice', ask: 'Which mode keeps things going once they have begun?', opts: MODE_OPTS, a: 1, why: 'Cardinal signs begin, fixed signs hold, and mutable signs change.' },
        make.sortMode(r),
        teach('One of a kind', 'Four elements and three modes make twelve pairs, one for each sign. Leo is fixed fire: a steady flame. Gemini is mutable air: a changing breeze. No two signs share both.', M),
        make.combo(r, a),
        make.mode(r, b),
        make.ringCombo(r, c),
        make.combo(r, d),
      ];
    } },
  { id: 'a1-5', title: 'Opposites', kind: 'lesson', about: 'Six pairs of signs face each other across the wheel.', lights: 'Six lines across the wheel',
    build: (r) => {
      const [a, b, c] = shuffle(SIGNS.map((_, i) => i), r), X: Fig = { ...ALL, axes: true };
      return [
        teach('Across the wheel', 'Every sign has a partner directly opposite, six signs away. The two pull on the same matter from either end, like a seesaw.', X),
        teach('Aries and Libra, Taurus and Scorpio', 'Aries says “me”, and Libra says “us”. Taurus holds what is its own, and Scorpio deals in what is shared.', { ...X, hot: [0, 6, 1, 7] }),
        teach('Gemini and Sagittarius, Cancer and Capricorn', 'Gemini gathers facts, and Sagittarius looks for meaning. Cancer is home and family, and Capricorn is work and the wider world.', { ...X, hot: [2, 8, 3, 9] }),
        teach('Leo and Aquarius, Virgo and Pisces', 'Leo is the one who shines, and Aquarius is the group and its ideals. Virgo sorts the details, and Pisces lets go into the whole.', { ...X, hot: [4, 10, 5, 11] }),
        make.pairsOpp(r),
        teach('Opposites match', 'Opposite signs always share a mode. Their elements go together too: fire faces air, and earth faces water.', { ...X, modes: true }),
        { t: 'choice', ask: 'Which element do the fire signs face across the wheel?', opts: EL_OPTS, a: 2, why: 'Fire faces air, and earth faces water.' },
        make.opp(r, a),
        make.ringOpp(r, b),
        say('Cancer is about home and family. What is its opposite, Capricorn, about?', 'Work and the wider world', ['Facts close at hand', 'The group and its ideals'], 'Cancer and Capricorn: the private end and the public end of one line.', r),
        make.opp(r, c),
      ];
    } },
  { id: 'a1-6', title: 'Your Sun sign', kind: 'lesson', about: 'What people mean when they say “I’m a Leo”, and where the Sun is today.', lights: 'Your Sun',
    build: (r, me) => {
      const today = Math.floor(me.todayLon / 30), a = sign(r), mine = (f: (i: number) => Ex, g: () => Ex): Step => (m) => (m.sun == null ? g() : f(m.sun));
      return [
        teach('What “I’m a Leo” means', `When people name their sign, they mean the sign the Sun was in on the day they were born. Today the Sun is in ${signName(today)}.`, { ...ALL, sun: me.todayLon, hot: [today] }),
        say('A baby is born today. What is its Sun sign?', signName(today), [signName(today + 1), signName(today + 6)], `The Sun is in ${signName(today)} today, so that is the Sun sign of anyone born now.`, r),
        teach('About a month each', 'The Sun enters Aries around 21 March, and moves on about every thirty days. The day it changes can fall a day earlier or later from year to year.', { ...ALL, start: true }),
        make.day(r, a),
        me.sun == null ? { t: 'born' } : teach(`Your Sun is in ${signName(me.sun)}`, `Your chart has the Sun in ${signName(me.sun)}, the ${low(modeOf(me.sun))} ${low(elOf(me.sun))} sign. From now on it is marked on your wheel.`, { ...ALL, modes: true, hot: [me.sun], you: me.sun }),
        mine((s) => ({ ...make.el(r, s), ask: `Your sign is ${signName(s)}. Which element is it?` }), () => make.el(r, today)),
        mine((s) => ({ ...make.ringSign(r, s), ask: `Bring your own sign, ${signName(s)}, to the top` }), () => ({ ...make.ringSign(r, today), ask: `Bring ${signName(today)}, where the Sun is today, to the top` })),
        teach('One sign of many', 'The Moon and every planet were in a sign too when you were born. That is why a Sun sign alone never fits anyone fully, and why there is more of this course.', ALL),
        say('What does a Sun sign tell you?', 'Where the Sun was on the wheel at birth', ['Which stars were overhead that night', 'Where the Moon was at birth'], 'The Sun sign is the Sun’s place on the wheel. The Moon and planets have signs of their own.', r),
        mine((s) => ({ ...make.opp(r, s), ask: `Which sign sits opposite yours, ${signName(s)}?` }), () => make.opp(r, today)),
        make.day(r, m12(a + 5)),
      ];
    } },
  { id: 'a1-7', title: 'The whole wheel', kind: 'boss', about: 'Twelve questions on everything so far: the order, the glyphs, elements, modes and opposites. Nothing new.', lights: 'The bright rim',
    build: (r) => {
      const s = shuffle(SIGNS.map((_, i) => i), r);
      return [make.ringSign(r, s[0]), ...shuffle([make.glyph(r, s[1]), make.el(r, s[2]), make.sortEl(r), make.mode(r, s[3]), make.combo(r, s[4]), make.ringEl(r), make.opp(r, s[5]), make.pairsOpp(r), make.order(r, s[6]), make.after(r, s[7])], r), make.ringOpp(r, s[8])];
    } },
];

// ---------- the signs, one at a time ----------
/** What is taught of a sign: its key words, its character in a line and in a sentence of feedback, its gifts, their shadow and
 *  how the one turns into the other, the planet that rules it, things it might say (each with why), and the story of its figure
 *  with a question on it. `unlike` holds words that are its opposite, for the first lessons, when too few signs have been met. */
export interface Lore {
  keys: [string, string, string]; line: string; gist: string; best: [string, string, string]; over: [string, string, string]; turns: string;
  ruler: string; rules: string; says: [string, string][]; myth: [string, string]; mythQ: [string, string, string[], string]; unlike?: string[];
  /** The planet that ruled the sign before its modern ruler was found. */
  classic?: string;
}
export const LORE: (Lore | undefined)[] = [
  { keys: ['Beginning', 'Courage', 'Directness'], line: 'Aries goes first. It jumps in while others are still deciding, and it would rather start than wait.',
    gist: 'Aries is the one that begins. It is brave, direct and first through the door.',
    best: ['Brave', 'Direct', 'Quick to begin'], over: ['Impatient', 'Rash', 'Quick to anger'], turns: 'The fire that makes Aries brave can make it rash when it will not slow down.',
    ruler: 'Mars', rules: 'Mars rules Aries. Mars is the planet of drive and fight, a good match for the sign that goes first.',
    says: [['Let’s go. We can plan on the way.', 'Aries would rather start now and work it out later.'], ['I’ll do it myself, right now.', 'Aries does not wait to be asked, or to be helped.'], ['Race you there!', 'Aries loves to be first, and makes a game of it.']],
    myth: ['The ram with the golden fleece', 'A ram with a fleece of gold once carried two children, Phrixus and Helle, away from danger. Later its fleece became the prize that Jason and the Argonauts sailed to win.'],
    mythQ: ['Whose golden fleece did Jason sail to win?', 'The ram’s', ['The lion’s', 'The bull’s'], 'The fleece came from the golden ram that carried Phrixus and Helle to safety.'],
    unlike: ['Waiting, Caution, Second thoughts', 'Quiet, Stillness, Routine'] },
  { keys: ['Steadiness', 'Comfort', 'Patience'], line: 'Taurus takes its time. It builds slowly, keeps what it builds, and trusts what it can touch, taste and hold.',
    gist: 'Taurus is the steady one. It loves comfort, and it will not be hurried.',
    best: ['Patient', 'Reliable', 'Enjoys good things'], over: ['Stubborn', 'Possessive', 'Slow to change'], turns: 'The patience that makes Taurus reliable can harden into stubbornness when it is pushed.',
    ruler: 'Venus', rules: 'Venus rules Taurus. Venus is the planet of pleasure, beauty and what we value, a good match for a sign that loves comfort.',
    says: [['There’s no rush. Let’s do it properly.', 'Taurus takes its time, and likes a job done well.'], ['I like things just as they are.', 'Taurus is slow to change what already works.'], ['Good food and a soft chair, and I’m happy.', 'Taurus enjoys the simple comforts it can taste and touch.']],
    myth: ['The bull who carried Europa', 'Zeus once took the shape of a gentle white bull to win the princess Europa. She climbed on his back, and he swam with her across the sea to Crete. Only the front half of the bull is drawn in the sky.'],
    mythQ: ['Who rode the white bull across the sea?', 'Europa', ['Helle', 'Phrixus'], 'Europa climbed on the bull’s back, and he carried her to Crete. Helle and Phrixus rode the ram.'],
    unlike: ['Hurry, Change, Risk', 'Restlessness, Novelty, Speed'] },
  { keys: ['Curiosity', 'Talk', 'Quickness'], line: 'Gemini is curious about everything. It thinks fast, talks easily and likes to keep moving.',
    gist: 'Gemini is the curious one. It loves to ask, to talk and to learn something new.',
    best: ['Quick-witted', 'Adaptable', 'Good with words'], over: ['Restless', 'Scattered', 'Says one thing, then another'], turns: 'The quick mind that makes Gemini adaptable can scatter when it chases everything at once.',
    ruler: 'Mercury', rules: 'Mercury rules Gemini. Mercury is the planet of thinking, talking and carrying news, a good match for the sign of the twins.',
    says: [['Wait, tell me more about that.', 'Gemini is curious, and always wants to hear more.'], ['I’ve changed my mind. Twice.', 'Gemini sees two sides to everything, and moves between them.'], ['I’m reading three books at once.', 'Gemini likes variety, with many things on the go.']],
    myth: ['Castor and Pollux', 'The twins Castor and Pollux did everything together. Pollux could not die, but Castor could. When Castor died, Pollux asked to share his own immortality, so that they would never be parted. The bright stars at their heads carry their names.'],
    mythQ: ['What did Pollux share with his twin?', 'His immortality', ['His golden fleece', 'His crown'], 'Pollux gave up half his immortality so that he and Castor could stay together.'] },
  { keys: ['Care', 'Home', 'Memory'], line: 'Cancer looks after its own. It feels deeply, remembers everything and needs a safe place to come home to.',
    gist: 'Cancer is the carer. Home, family and feeling come first.',
    best: ['Caring', 'Protective', 'Loyal'], over: ['Moody', 'Clinging', 'Hides in its shell'], turns: 'The soft heart that makes Cancer caring can pull back into its shell when it feels hurt.',
    ruler: 'Moon', rules: 'The Moon rules Cancer. The Moon stands for feeling, need and habit. It changes shape night by night, like the moods of this sign.',
    says: [['Have you eaten? Sit down, I’ll make something.', 'Cancer shows love by looking after people.'], ['I kept every letter you sent me.', 'Cancer holds on to memories, and to the people in them.'], ['I’d rather stay in tonight.', 'Cancer is happiest at home, where it feels safe.']],
    myth: ['The crab that nipped a hero', 'While Heracles fought the many-headed Hydra, the goddess Hera sent a crab to nip his foot. He crushed it without a thought. Hera placed it among the stars for trying. Its stars are the faintest of the twelve.'],
    mythQ: ['Which hero did the crab nip?', 'Heracles', ['Jason', 'Castor'], 'The crab nipped the foot of Heracles while he fought the Hydra.'] },
  { keys: ['Warmth', 'Pride', 'Creativity'], line: 'Leo shines, and likes to be seen shining. It gives warmly, loves to create and leads from the heart.',
    gist: 'Leo is the warm heart of the wheel. It loves to shine, to give and to make things.',
    best: ['Generous', 'Warm-hearted', 'Confident'], over: ['Proud', 'Needs applause', 'Bossy'], turns: 'The confidence that makes Leo generous can turn to pride when it starts to need the applause.',
    ruler: 'Sun', rules: 'The Sun rules Leo. The Sun is the centre and the source of light, a good match for the sign that likes to be at the centre.',
    says: [['Watch this.', 'Leo loves an audience.'], ['Of course I’ll host. It will be wonderful.', 'Leo is generous, and likes to do things in style.'], ['Did you see what I made?', 'Leo creates from the heart, and wants it to be seen.']],
    myth: ['The lion no weapon could wound', 'The lion of Nemea had a hide that no blade or arrow could pierce. Killing it was the first of the twelve labours of Heracles. He wrestled it with his bare hands, and afterwards wore its skin as armour.'],
    mythQ: ['How did Heracles beat the lion of Nemea?', 'With his bare hands', ['With a golden arrow', 'By luring it into the sea'], 'No weapon could pierce the lion’s hide, so Heracles had to wrestle it.'] },
  { keys: ['Detail', 'Service', 'Skill'], line: 'Virgo likes a job done well. It notices what others miss, likes to be useful and improves whatever it touches.',
    gist: 'Virgo is the careful one. It notices the details, and it wants to help.',
    best: ['Careful', 'Helpful', 'Practical'], over: ['Fussy', 'Anxious', 'Never satisfied'], turns: 'The sharp eye that makes Virgo helpful can turn fussy when nothing is ever good enough.',
    ruler: 'Mercury', rules: 'Mercury rules Virgo as well as Gemini. In Gemini it gathers and talks. In Virgo it sorts, checks and puts things to use.',
    says: [['There’s a mistake on page two.', 'Virgo spots the small thing everyone else missed.'], ['Let me fix that for you.', 'Virgo shows it cares by being useful.'], ['I made a list, then I tidied the list.', 'Virgo loves order, sometimes a little too much.']],
    myth: ['The maiden with the ear of wheat', 'The maiden holds an ear of wheat, marked by the bright star Spica. Some called her Demeter, goddess of the harvest. Others called her Astraea, goddess of justice, the last of the immortals to leave the earth.'],
    mythQ: ['What does the maiden hold in her hand?', 'An ear of wheat', ['A golden fleece', 'A lyre'], 'She holds an ear of wheat, and the bright star Spica marks it.'] },
  { keys: ['Balance', 'Fairness', 'Partnership'], line: 'Libra looks for balance. It weighs both sides, wants things fair, and is at its best with someone beside it.',
    gist: 'Libra is the fair one. It looks for balance, beauty and good company.',
    best: ['Fair', 'Charming', 'Good at making peace'], over: ['Indecisive', 'Avoids a quarrel', 'Needs to be liked'], turns: 'The fairness that makes Libra a peacemaker can turn to dithering when it cannot bear to choose.',
    ruler: 'Venus', rules: 'Venus rules Libra as well as Taurus. In Taurus it loves comfort. In Libra it loves harmony, beauty and a good match.',
    says: [['Well, on the other hand.', 'Libra always weighs both sides.'], ['Let’s find something we both like.', 'Libra wants an answer that is fair to everyone.'], ['I can’t decide. You choose.', 'Libra sees every side, which makes choosing hard.']],
    myth: ['The scales of justice', 'Libra is the only sign that is a thing, not a creature. The scales belong to Astraea, the goddess of justice, who stands beside them as the maiden. Long ago these same stars were drawn as the claws of the scorpion.'],
    mythQ: ['What makes Libra unlike every other sign?', 'It is a thing, not a creature', ['It has no bright stars', 'It is the last sign'], 'The scales are the only sign that is not alive. The other eleven are people and animals.'] },
  { keys: ['Depth', 'Intensity', 'Secrets'], line: 'Scorpio goes deep. It feels things fully, keeps its secrets close and never does anything by halves.',
    gist: 'Scorpio is the deep one. It is intense, private and all or nothing.',
    best: ['Determined', 'Fearless', 'Sees what is hidden'], over: ['Jealous', 'Secretive', 'Holds a grudge'], turns: 'The depth that makes Scorpio determined can turn to jealousy when it holds on too tight.',
    ruler: 'Pluto', classic: 'Mars', rules: 'Pluto rules Scorpio. Pluto is the planet of endings and deep change. Before Pluto was found, in 1930, Scorpio belonged to Mars, and many astrologers still count both.',
    says: [['I know there’s something you’re not telling me.', 'Scorpio senses what is hidden.'], ['All or nothing.', 'Scorpio never does things by halves.'], ['I never forget.', 'Scorpio holds on, to love and to hurt alike.']],
    myth: ['The scorpion that stung Orion', 'Orion the hunter boasted that he could kill every beast on earth. The earth sent a scorpion, and its sting brought him down. The two were set at opposite ends of the sky, so that Orion sets as the scorpion rises.'],
    mythQ: ['Which hunter did the scorpion sting?', 'Orion', ['Heracles', 'Jason'], 'The scorpion stung Orion, and the two were set on opposite sides of the sky.'] },
  { keys: ['Adventure', 'Honesty', 'Freedom'], line: 'Sagittarius aims far. It loves to travel, to learn and to tell the truth as it sees it.',
    gist: 'Sagittarius is the explorer. It wants freedom, the open road and the big picture.',
    best: ['Hopeful', 'Honest', 'Open-minded'], over: ['Blunt', 'Preachy', 'Promises too much'], turns: 'The honesty that makes Sagittarius refreshing can turn blunt when it forgets to be kind.',
    ruler: 'Jupiter', rules: 'Jupiter rules Sagittarius. Jupiter is the largest planet, the one of growth, luck and wide horizons, a good match for the sign that aims far.',
    says: [['Where shall we go next? Somewhere far.', 'Sagittarius is happiest heading for a far horizon.'], ['I’m only being honest.', 'Sagittarius says what it thinks, sometimes too plainly.'], ['But what does it all mean?', 'Sagittarius looks for the big picture.']],
    myth: ['The archer, half man and half horse', 'The archer is a centaur, half man and half horse, with his bow drawn. His arrow points at the heart of the scorpion beside him. Some say he is Chiron, the wise teacher of heroes. Others say he is Crotus, who invented archery.'],
    mythQ: ['What does the archer aim his arrow at?', 'The scorpion’s heart', ['The lion’s heart', 'The bull’s eye'], 'His arrow points at Antares, the heart of the scorpion next to him.'] },
  { keys: ['Ambition', 'Discipline', 'Duty'], line: 'Capricorn climbs. It sets a goal, works steadily towards it and does not mind how long it takes.',
    gist: 'Capricorn is the climber. It is ambitious, disciplined and built to last.',
    best: ['Hard-working', 'Responsible', 'Plans for the long run'], over: ['Cold', 'All work and no play', 'Hard on itself'], turns: 'The discipline that makes Capricorn dependable can turn cold when work is all there is.',
    ruler: 'Saturn', rules: 'Saturn rules Capricorn. Saturn is the planet of time, limits and hard work, a good match for the sign that climbs.',
    says: [['I have a five-year plan.', 'Capricorn thinks in years, not days.'], ['Work first. Then we can rest.', 'Capricorn puts duty before pleasure.'], ['I’ll get there, one step at a time.', 'Capricorn climbs slowly and surely.']],
    myth: ['The goat with a fish’s tail', 'When the monster Typhon attacked the gods, the goat-footed god Pan leapt into a river to escape. He tried to turn into a fish, but only the half under the water changed. Zeus set the sea-goat in the sky.'],
    mythQ: ['Who became half goat, half fish?', 'Pan', ['Orion', 'Pollux'], 'Pan dived into a river to escape Typhon, and only his lower half turned into a fish.'] },
  { keys: ['Ideas', 'Independence', 'Community'], line: 'Aquarius thinks for itself. It loves new ideas, cares about the whole group and goes its own way.',
    gist: 'Aquarius is the free thinker. It loves ideas, friends and doing things differently.',
    best: ['Original', 'Friendly to all', 'Thinks ahead'], over: ['Aloof', 'Contrary', 'Lives in its head'], turns: 'The independence that makes Aquarius original can turn aloof when it keeps everyone at arm’s length.',
    ruler: 'Uranus', classic: 'Saturn', rules: 'Uranus rules Aquarius. Uranus is the planet of surprise, change and invention. Before Uranus was found, in 1781, Aquarius belonged to Saturn, and many astrologers still count both.',
    says: [['Why do we always do it this way?', 'Aquarius questions every habit.'], ['I love people. I just need my space.', 'Aquarius cares for the group, from a little distance.'], ['I had an idea. It’s a bit odd.', 'Aquarius likes ideas nobody else has had.']],
    myth: ['The cup-bearer of the gods', 'Ganymede was a prince so graceful that Zeus sent an eagle to carry him up to Olympus. There he became cup-bearer to the gods, and he pours for them still. Remember: Aquarius carries water, but it is an air sign.'],
    mythQ: ['What did Ganymede become on Olympus?', 'Cup-bearer to the gods', ['A god of the sea', 'Keeper of the golden fleece'], 'Zeus made Ganymede cup-bearer to the gods, and he pours for them still.'] },
  { keys: ['Dreams', 'Compassion', 'Imagination'], line: 'Pisces feels everything. It dreams, imagines and cares, and it drifts easily between this world and another.',
    gist: 'Pisces is the dreamer. It is gentle, imaginative and full of feeling for others.',
    best: ['Kind', 'Imaginative', 'Understands without words'], over: ['Dreamy', 'Easily led', 'Slips away from trouble'], turns: 'The soft edges that make Pisces kind can leave it lost when it has no shore to stand on.',
    ruler: 'Neptune', classic: 'Jupiter', rules: 'Neptune rules Pisces. Neptune is the planet of dreams, the sea and what has no edges. Before Neptune was found, in 1846, Pisces belonged to Jupiter, and many astrologers still count both.',
    says: [['I had the strangest dream last night.', 'Pisces lives half in its dreams.'], ['I just felt that you were sad.', 'Pisces picks up feelings without being told.'], ['Sorry, I was miles away.', 'Pisces drifts off into a world of its own.']],
    myth: ['Two fishes tied by a cord', 'When the monster Typhon came, Aphrodite and her son Eros leapt into a river and became two fishes. They tied themselves together with a cord so that they would not lose each other. The cord is still drawn in the stars.'],
    mythQ: ['Why are the two fishes tied together?', 'So they would not lose each other', ['So they could pull a chariot', 'So they could be caught'], 'Aphrodite and Eros tied themselves together so that neither would be lost in the river.'] },
];
/** Each sign and the one facing it: what the two share, and where they pull apart. Numbered by the first of the pair. */
export const FACE: string[] = [
  'Both are cardinal, so both like to begin things. Aries begins for itself. Libra begins with someone else in mind.',
  'Both are fixed, so both hold on. Taurus holds what it owns and can touch. Scorpio holds what is shared and hidden.',
  'Both are mutable, so both keep moving. Gemini gathers the facts close at hand. Sagittarius goes far to find what they mean.',
  'Both are cardinal, so both take the lead. Cancer leads at home, with care. Capricorn leads out in the world, with work.',
  'Both are fixed, so both stand firm. Leo stands out as the one who shines. Aquarius stands with the group and its ideals.',
  'Both are mutable, so both adapt. Virgo sorts the details, one by one. Pisces lets go into the whole.',
];
const PULL = ['Me, and the two of us', 'Mine, and what is shared', 'Near facts, and far meaning', 'Home, and the wider world', 'Shining alone, and the group', 'The details, and the whole'];
/** The signs that can be taught so far. */
export const TAUGHT = LORE.flatMap((x, i) => (x ? [i] : []));
const RULERS = ['Sun', 'Moon', 'Mercury', 'Venus', 'Mars'], OUTER = ['Jupiter', 'Saturn', 'Uranus', 'Neptune', 'Pluto'];
/** The signs with a modern ruler and a classic one. */
const TWO = LORE.flatMap((x, i) => (x?.classic ? [i] : []));
const both = (i: number) => `${lore(i).ruler}, and ${lore(i).classic} before it`;
const the = (planet: string) => (planet === 'Sun' || planet === 'Moon' ? `the ${planet}` : planet);
const lore = (i: number) => LORE[m12(i)]!;
const NTH = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth', 'eleventh', 'twelfth'];
/** Signs from the far side of the wheel, of another element: known by name from Unit 1, and not about to be met. */
const far = (i: number) => [6, 7, 9].map((d) => m12(i + d));
/** Two other signs to stand beside the right one. They come only from the signs already met. In the first lessons, when
 *  fewer than two have been met, names from the far side of the wheel fill the gap. */
export const beside = (i: number, met: number[], r: Rng): number[] => { const own = shuffle(met.filter((k) => k !== i), r); return [...own, ...shuffle(far(i).filter((k) => !own.includes(k)), r)].slice(0, 2); };
const words = (i: number) => lore(i).keys.join(', ');
/** Two wrong sets of key words: those of signs already met, then words that are the sign's opposite. */
const otherWords = (i: number, met: number[], r: Rng): string[] => [...shuffle(met.filter((k) => k !== i && LORE[k]), r).map(words), ...shuffle(lore(i).unlike ?? [], r), ...shuffle(TAUGHT.filter((k) => k !== i && !met.includes(k)), r).map(words)].slice(0, 2);

/** Questions on one sign. `met` is the signs the learner has met so far: wrong answers are drawn from those alone. */
export const sign2 = {
  /** Its three key words, among those of two other signs. */
  keys: (r: Rng, i: number, met: number[] = TAUGHT): Ex => ({ t: 'choice', ask: `Which three words belong to ${signName(i)}?`, ...asOpts({ label: words(i) }, otherWords(i, met, r).map((label) => ({ label })), r), why: lore(i).gist, sg: i }),
  whose: (r: Rng, i: number, met: number[] = TAUGHT): Ex => ({ t: 'choice', ask: `Which sign is about ${low(list3(lore(i).keys))}?`, ...asOpts(named(i), beside(i, met, r).map(named), r), why: lore(i).gist, sg: i }),
  gift(r: Rng, i: number): Ex {
    const L = lore(i), items = shuffle([...L.best.map((label) => ({ label, bin: 0 })), ...L.over.map((label) => ({ label, bin: 1 }))], r);
    return { t: 'sort', ask: `${signName(i)}: a gift, or its shadow?`, bins: [{ label: 'At its best' }, { label: 'Overdone' }], items, why: `At its best ${signName(i)} is ${low(list3(L.best))}. ${L.turns}`, sg: i };
  },
  shadow(r: Rng, i: number): Ex { const L = lore(i), right = pick(L.over, r); return { t: 'choice', ask: `Which of these is the shadow of ${signName(i)}?`, ...asOpts({ label: right }, shuffle(L.best, r).slice(0, 2).map((label) => ({ label })), r), why: `${L.turns} The other two are its gifts.`, sg: i }; },
  /** Its ruler. The later signs choose among all ten planets; a classic ruler is never offered as a wrong answer. */
  ruler(r: Rng, i: number): Ex {
    const L = lore(i), p = (label: string): Opt => ({ label, planet: low(label) }), pool = (m12(i) < 6 ? RULERS : [...RULERS, ...OUTER]).filter((x) => x !== L.ruler && x !== L.classic);
    return { t: 'choice', ask: L.classic ? `Which planet is the modern ruler of ${signName(i)}?` : `Which planet rules ${signName(i)}?`, ...asOpts(p(L.ruler), shuffle(pool, r).slice(0, 3).map(p), r), why: L.classic ? `${L.ruler} rules ${signName(i)} today. ${L.classic} is its classic ruler, from before ${L.ruler} was found.` : L.rules, sg: i };
  },
  /** Both rulers of a sign that has two, among the pairs of the other such signs. */
  rulers(r: Rng, i: number): Ex { const L = lore(i); return { t: 'choice', ask: `${signName(i)} has two rulers, new and old. Which pair?`, ...asOpts({ label: both(i) }, TWO.filter((k) => k !== m12(i)).map((k) => ({ label: both(k) })), r), why: `${L.ruler} is the modern ruler of ${signName(i)}. ${the(L.classic!).replace(/^t/, 'T')} ruled it before ${L.ruler} was found.`, sg: i }; },
  /** Two signs that face each other: where they pull apart, and what they share. */
  pull(r: Rng, i: number): Ex { const k = m12(i) % 6, a = signName(k), b = signName(k + 6); return { ...say(`What do ${a} and ${b} pull between?`, PULL[k], shuffle(PULL.filter((_, n) => n !== k), r).slice(0, 2), FACE[k].split('. ').slice(1).join('. '), r, { fig: { glyphs: true, hot: [k, k + 6], link: [k, k + 6] } }), sg: m12(i) } as Ex; },
  share(r: Rng, i: number): Ex { const k = m12(i) % 6, a = signName(k), b = signName(k + 6); return { ...say(`What do ${a} and ${b} share?`, `Both are ${low(modeOf(k))} signs`, [`Both are ${low(elOf(k))} signs`, 'The same ruling planet'], `Signs that face each other always share a mode. ${a} is ${low(elOf(k))} and ${b} is ${low(elOf(k + 6))}.`, r, { fig: { glyphs: true, hot: [k, k + 6], link: [k, k + 6] } }), sg: m12(i) } as Ex; },
  says(r: Rng, i: number, met: number[] = TAUGHT): Ex { const [quote, why] = pick(lore(i).says, r); return { t: 'choice', ask: 'Who would say this?', quote, ...asOpts(named(i), beside(i, met, r).map(named), r), why, sg: i }; },
  myth(r: Rng, i: number): Ex { const [ask, right, wrong, why] = lore(i).mythQ; return { ...say(ask, right, wrong, why, r), sg: i } as Ex; },
  stars: (r: Rng, i: number, met: number[] = TAUGHT): Ex => ({ t: 'choice', ask: 'Whose stars are these?', stars: i, ...asOpts(named(i), beside(i, met, r).map(named), r), why: `These are the stars of ${low(EMBLEM[i])}, the ones you joined to meet ${signName(i)}.`, sg: i }),
  ring: (r: Rng, i: number): Ex => ({ t: 'ring', ask: `Bring ${low(EMBLEM[i])} to the top`, ok: [m12(i)], fig: { glyphs: true }, from: m12(i + 3 + Math.floor(r() * 7)), why: `${EMBLEM[i]} is ${signName(i)}, the ${NTH[m12(i)]} sign on the wheel.`, sg: i }),
  pairs(r: Rng, met: number[] = TAUGHT): Ex { const four = shuffle(met, r).slice(0, 4), word = (i: number) => lore(i).keys[Math.floor(r() * 3)]; return { t: 'pairs', ask: 'Match each sign to one of its key words', pairs: four.map((i) => ({ l: named(i), r: word(i) })), why: four.map((i) => `${signName(i)}: ${low(words(i))}`).join('. ') + '.' }; },
};
/** One quick question on one of these signs, never the sign asked about last. */
export function quick(r: Rng, signs: number[], prev?: number): Ex {
  const i = pick(signs.filter((k) => k !== prev), r), f = pick([sign2.whose, sign2.says, sign2.stars, sign2.ruler, sign2.shadow, (q: Rng, k: number) => ({ ...make.glyph(q, k), sg: k }) as Ex, (q: Rng, k: number) => ({ ...make.el(q, k), sg: k }) as Ex], r);
  return f(r, i, signs);
}
/** The lesson in which one sign is met. Those of Unit 3 also set the sign against the one facing it, met in Unit 2. */
const meet = (i: number, n: number, about: string, unit = 2): Lesson => ({
  id: `a${unit}-${n}`, title: signName(i), kind: 'lesson', about, lights: `${signName(i)}, ${low(EMBLEM[i])}`, sign: i,
  build(r, me) {
    const L = lore(i), name = signName(i), before = TAUGHT.filter((k) => k < i), met = [...before, i], back = before.length ? pick(before, r) : null, first = i === 0, o = opposite(i);
    const start: Step[] = [
      { t: 'stars', sign: i },
      { t: 'teach', title: `${name}, ${low(EMBLEM[i])}`, text: `${L.line} It is the ${low(modeOf(i))} ${low(elOf(i))} sign. The Sun is there from about ${datesOf(i)}.${me.sun === i ? ' This is your own Sun sign.' : ''}`, art: i },
      sign2.keys(r, i, met),
      { t: 'teach', title: 'Gifts, and their shadow', text: `${first ? 'Every sign has gifts. Pushed too far, the same gifts turn into its shadow. ' : ''}${L.turns}${first ? '' : ` Both sides belong to ${name}.`}`, lists: [['At its best', L.best], ['Overdone', L.over]] },
      sign2.gift(r, i),
      { t: 'teach', title: `Ruled by ${the(L.ruler)}`, text: `${first ? 'Every sign has a ruler: the planet that feels most at home there. ' : ''}${L.rules}${first ? ' You will meet the planets properly in Unit 4.' : ''}`, planet: low(L.ruler) },
      L.classic ? sign2.rulers(r, i) : sign2.ruler(r, i),
      { t: 'teach', title: L.myth[0], text: L.myth[1], art: i },
      sign2.says(r, i, met),
    ];
    const review: Step = back == null ? { ...make.combo(r, i), sg: i } as Ex : pick([sign2.whose, sign2.says, sign2.stars], r)(r, back, met);
    if (unit === 2) return [...start, review, sign2.ring(r, i), sign2.shadow(r, i)];
    return [...start,
      { t: 'teach', title: `${name} faces ${signName(o)}`, text: `${signName(Math.min(i, o))} and ${signName(Math.max(i, o))} face each other across the wheel. ${FACE[i % 6]}`, fig: { glyphs: true, hot: [i, o], link: [i, o] } },
      sign2.pull(r, i), review, sign2.shadow(r, i)];
  },
});
const FIRST_SIX = [0, 1, 2, 3, 4, 5], ALL_12 = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
const U2: Lesson[] = [
  meet(0, 1, 'The ram: the first sign, and the will to begin.'),
  meet(1, 2, 'The bull: what is steady, solid and good to hold.'),
  meet(2, 3, 'The twins: a quick mind, in two places at once.'),
  meet(3, 4, 'The crab: feeling, home and a shell to keep them in.'),
  meet(4, 5, 'The lion: a warm heart that likes to be seen.'),
  meet(5, 6, 'The maiden: care, skill and an eye for detail.'),
  { id: 'a2-7', title: 'Quick hands', kind: 'speed', about: 'Sixty seconds on the six signs you have met. Answer as many as you can.', speed: { secs: 60, signs: FIRST_SIX }, build: () => [] },
  { id: 'a2-8', title: 'Six signs', kind: 'boss', about: 'Twelve questions on Aries to Virgo: their words, their rulers, their gifts and shadows, their stories and their stars. Nothing new.', lights: 'Half the wheel, edged in light',
    build: (r) => {
      const s = shuffle(FIRST_SIX, r);
      return [sign2.ring(r, s[0]), ...shuffle([sign2.says(r, s[1], FIRST_SIX), sign2.says(r, s[2], FIRST_SIX), sign2.gift(r, s[3]), sign2.ruler(r, s[4]), sign2.ruler(r, s[5]), sign2.whose(r, s[0], FIRST_SIX), sign2.myth(r, s[1]), sign2.myth(r, s[3]), sign2.stars(r, s[4], FIRST_SIX), sign2.shadow(r, s[5])], r), sign2.pairs(r, FIRST_SIX)];
    } },
];
const U3: Lesson[] = [
  meet(6, 1, 'The scales: balance, fairness and the two of us.', 3),
  meet(7, 2, 'The scorpion: depth, secrets and all or nothing.', 3),
  meet(8, 3, 'The archer: far horizons, and the plain truth.', 3),
  meet(9, 4, 'The sea-goat: the long climb, one step at a time.', 3),
  meet(10, 5, 'The water-bearer: new ideas, and a mind of its own.', 3),
  meet(11, 6, 'The fishes: dreams, feeling and no hard edges.', 3),
  { id: 'a3-7', title: 'Quick hands, all twelve', kind: 'speed', about: 'Sixty seconds on all twelve signs. Answer as many as you can.', speed: { secs: 60, signs: ALL_12 }, build: () => [] },
  { id: 'a3-8', title: 'Twelve signs', kind: 'boss', about: 'Twelve questions on the whole wheel: words, rulers old and new, gifts and shadows, stories, stars and the signs that face each other. Nothing new.', lights: 'The whole wheel, edged in light',
    build: (r) => {
      // the six new signs are each asked about; the first six come back beside them
      const s = shuffle([6, 7, 8, 9, 10, 11], r), old = shuffle(FIRST_SIX, r);
      return [sign2.ring(r, s[0]), ...shuffle([sign2.says(r, s[1], ALL_12), sign2.says(r, old[0], ALL_12), sign2.gift(r, s[2]), sign2.ruler(r, s[3]), sign2.rulers(r, pick(TWO, r)), sign2.whose(r, s[4], ALL_12), sign2.myth(r, s[5]), sign2.stars(r, s[0], ALL_12), sign2.shadow(r, old[1]), sign2.pull(r, s[2])], r), sign2.share(r, old[2])];
    } },
];

// ---------- Unit 4: the wanderers ----------
export const PLANETS = ['Sun', 'Moon', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune', 'Pluto'];
/** What is taught of each planet: its words, what it shows in a chart, how its glyph is built and read, how long it
 *  takes to go round the wheel, and the signs it rules now (`homes`) and ruled before the telescope (`old`). */
export interface Orb { title: string; keys: string[]; line: string; shows: string; parts: string; reads: string; round: string; years: number; stay: string; homes: number[]; old?: number[]; found?: number }
export const ORBS: Orb[] = [
  { title: 'the self', keys: ['Self', 'Purpose', 'Vitality'], line: 'The Sun is the centre of it all. In a chart it is who you are at heart: your sense of self, your purpose and the life in you.', shows: 'Who you are at heart',
    parts: 'A circle with a dot at its centre', reads: 'The circle is spirit, and the dot is the seed of the self at its centre.', round: 'one year', years: 1, stay: 'about a month', homes: [4] },
  { title: 'the inner world', keys: ['Feelings', 'Needs', 'Instinct'], line: 'The Moon is the inner world. It shows what you feel, what you need to feel safe, and how you look after others.', shows: 'What you feel and need',
    parts: 'A crescent alone', reads: 'The crescent is soul: the part of you that feels, receives and reflects.', round: 'about four weeks', years: 0.075, stay: 'about two and a half days', homes: [3] },
  { title: 'the messenger', keys: ['Thinking', 'Speaking', 'Learning'], line: 'Mercury is the messenger. It shows how you think, how you talk and how you learn.', shows: 'How you think and speak',
    parts: 'A crescent on a circle on a cross', reads: 'All three shapes, one above another: soul, spirit and matter, joined by the messenger.', round: 'about a year', years: 1, stay: 'a few weeks', homes: [2, 5] },
  { title: 'the lover', keys: ['Love', 'Beauty', 'Pleasure'], line: 'Venus is the lover. It shows how you love, what you find beautiful and what you enjoy.', shows: 'How you love, and what you enjoy',
    parts: 'A circle above a cross', reads: 'Spirit above matter: love and beauty brought into the world. It is also drawn as a hand mirror.', round: 'about a year', years: 1, stay: 'a few weeks', homes: [1, 6] },
  { title: 'the fighter', keys: ['Drive', 'Courage', 'Desire'], line: 'Mars is the fighter. It shows how you act, what you want and how you go after it.', shows: 'How you act, and what you fight for',
    parts: 'A circle with an arrow', reads: 'The arrow points up and out: drive that must go somewhere. It is also drawn as a shield and a spear.', round: 'about two years', years: 1.88, stay: 'about two months', homes: [0], old: [7] },
  { title: 'the giant', keys: ['Growth', 'Luck', 'Faith'], line: 'Jupiter is the giant. It shows where you grow, where luck finds you and what you believe in.', shows: 'Where you grow and find luck',
    parts: 'A crescent beside a cross', reads: 'The crescent rises from the arm of the cross: soul lifting above matter, which is growth.', round: 'about 12 years', years: 11.86, stay: 'about a year', homes: [8], old: [11] },
  { title: 'the teacher', keys: ['Limits', 'Discipline', 'Time'], line: 'Saturn is the teacher. It shows where life tests you, where you must work, and what you build to last.', shows: 'Where you are tested and must work',
    parts: 'A cross above a crescent', reads: 'The cross sits on top of the crescent: matter weighing on soul, which is limit. It is also drawn as a sickle.', round: 'about 29 years', years: 29.5, stay: 'about two and a half years', homes: [9], old: [10] },
  { title: 'the awakener', keys: ['Change', 'Freedom', 'Surprise'], line: 'Uranus is the awakener. It shows where you break the pattern, and where change comes without warning.', shows: 'Where you break the pattern',
    parts: 'An H above a small circle', reads: 'The H is for William Herschel, who found Uranus through a telescope in 1781.', round: '84 years', years: 84, stay: 'about seven years', homes: [10], found: 1781 },
  { title: 'the dreamer', keys: ['Dreams', 'Imagination', 'Mystery'], line: 'Neptune is the dreamer. It shows where you imagine and long for more, and where the edges blur.', shows: 'Where you dream and imagine',
    parts: 'A three-pronged trident', reads: 'The trident of Neptune, god of the sea: a crescent pierced by a cross.', round: '165 years', years: 165, stay: 'about 14 years', homes: [11], found: 1846 },
  { title: 'the transformer', keys: ['Power', 'Endings', 'Rebirth'], line: 'Pluto is the transformer. It shows where something must end so that something new can begin.', shows: 'Where an ending makes you new',
    parts: 'A circle held in a crescent, above a cross', reads: 'A circle held in a crescent, above a cross: spirit rising out of soul and matter.', round: '248 years', years: 248, stay: 'between 12 and 30 years', homes: [7], found: 1930 },
];
/** The three shapes the glyphs are built from, each as a path on a field of 100 by 100, and what each stands for. */
export const SHAPES: Mark[] = [
  { d: 'M50 22 a28 28 0 1 0 .01 0 Z', b: 'Circle', s: 'Spirit' },
  { d: 'M60 20 A31 31 0 1 0 60 80 A38 38 0 0 1 60 20 Z', b: 'Crescent', s: 'Soul' },
  { d: 'M50 18 V82 M22 50 H78', b: 'Cross', s: 'Matter' },
];
const SHAPE_OPTS: Opt[] = [{ label: 'Spirit', sub: 'Life itself' }, { label: 'Soul', sub: 'What feels' }, { label: 'Matter', sub: 'Body and world' }];
const ALL_10 = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
export const The = (i: number) => (i < 2 ? `The ${PLANETS[i]}` : PLANETS[i]), thep = (i: number) => the(PLANETS[i]);
const cap = (t: string) => t[0].toUpperCase() + t.slice(1);
const pname = (i: number): Opt => ({ label: PLANETS[i], planet: low(PLANETS[i]) });
const pmark = (i: number): Mark => ({ planet: low(PLANETS[i]), b: PLANETS[i], s: ORBS[i].parts });
const both2 = (a: number[]) => a.map(signName).join(' and ');
/** Other planets to set beside one: those already met, and if they run short, ones from far along the list. */
const besideP = (i: number, met: number[], r: Rng, n = 2) => { const near = shuffle(met.filter((k) => k !== i), r), far = [6, 9, 4, 7, 5, 8, 3, 2, 1, 0].filter((k) => k !== i && !near.includes(k)); return [...near, ...far].slice(0, n); };
/** Planets that can be put in order of speed without doubt: no two that take the same time to go round. */
const paced = (from: number[], n: number, r: Rng) => { const out: number[] = []; for (const k of shuffle(from, r)) if (out.length < n && !out.some((q) => ORBS[q].years === ORBS[k].years)) out.push(k); return out.sort((a, b) => ORBS[a].years - ORBS[b].years); };
export const orb = {
  keys(r: Rng, i: number, met: number[] = ALL_10): Ex { const O = ORBS[i]; return { ...say(`Which three words belong to ${thep(i)}?`, O.keys.join(', '), besideP(i, met, r).map((k) => ORBS[k].keys.join(', ')), `${The(i)}, ${O.title}: ${low(O.keys.join(', '))}.`, r), pl: i } as Ex; },
  shows(r: Rng, i: number, met: number[] = ALL_10): Ex { const O = ORBS[i]; return { ...say(`In a chart, what does ${thep(i)} show?`, O.shows, besideP(i, met, r).map((k) => ORBS[k].shows), O.line, r), pl: i } as Ex; },
  which(r: Rng, i: number, met: number[] = ALL_10): Ex { const O = ORBS[i]; return { t: 'choice', ask: `Which planet shows ${low(O.shows)}?`, ...asOpts(pname(i), besideP(i, met, r).map(pname), r), why: O.line, pl: i }; },
  /** Its glyph shown large, to be named. */
  reads(r: Rng, i: number, met: number[] = ALL_10): Ex { return { t: 'choice', ask: 'Which planet is this?', bigP: low(PLANETS[i]), ...asOpts({ label: PLANETS[i] }, besideP(i, met, r, 3).map((k) => ({ label: PLANETS[k] })), r), why: `${The(i)}: ${low(ORBS[i].parts)}. ${ORBS[i].reads}`, pl: i }; },
  find(r: Rng, i: number, met: number[] = ALL_10): Ex { const g = (k: number): Opt => ({ ...pname(k), bare: true }); return { t: 'choice', ask: `Which glyph is ${thep(i)}?`, ...asOpts(g(i), besideP(i, met, r, 3).map(g), r), why: `${The(i)}: ${low(ORBS[i].parts)}.`, pl: i }; },
  built(r: Rng, i: number, met: number[] = ALL_10): Ex { return { ...say(`Which planet’s glyph is ${low(ORBS[i].parts)}?`, PLANETS[i], besideP(i, met, r).map((k) => PLANETS[k]), ORBS[i].reads, r), pl: i } as Ex; },
  /** One of the three shapes, and what it stands for. */
  shape(r: Rng, k = Math.floor(r() * 3)): Ex { return { t: 'choice', ask: `In a glyph, what does the ${low(SHAPES[k].b)} stand for?`, opts: SHAPE_OPTS, a: k, why: 'The circle is spirit, the crescent is soul and the cross is matter.' }; },
  round(r: Rng, i: number): Ex { const O = ORBS[i], wrong = shuffle(ORBS.filter((q) => q.years !== O.years && q.round !== O.round), r).filter((q, k, a) => a.findIndex((z) => z.years === q.years) === k).slice(0, 2); return { ...say(`How long does ${thep(i)} take to go round the wheel?`, cap(O.round), wrong.map((q) => cap(q.round)), `${The(i)} goes round the wheel in ${O.round}, and stays ${O.stay} in each sign.`, r), pl: i } as Ex; },
  order(r: Rng, met: number[] = ALL_10): Ex { const four = paced(met, 4, r); return { t: 'order', ask: 'Tap these from fastest to slowest', items: four, planets: true, why: four.map((k) => `${The(k)}, ${ORBS[k].round}`).join('. ') + '.' }; },
  /** Fast or slow: the planets that change sign within weeks, and those that stay a year or more. */
  pace(r: Rng, met: number[] = ALL_10): Ex {
    const fast = shuffle(met.filter((k) => k < 5), r).slice(0, 3), slow = shuffle(met.filter((k) => k >= 5), r).slice(0, 3), six = shuffle([...fast, ...slow, ...shuffle(ALL_10.filter((k) => !fast.includes(k) && !slow.includes(k)), r)].slice(0, 6), r);
    return { t: 'sort', ask: 'Fast or slow through the signs?', bins: [{ label: 'Fast', note: 'Moves on within weeks' }, { label: 'Slow', note: 'A year or more in a sign' }], items: six.map((k) => ({ label: PLANETS[k], planet: low(PLANETS[k]), bin: k < 5 ? 0 : 1 })), why: 'The Sun, the Moon, Mercury, Venus and Mars change sign within weeks. From Jupiter outwards, a planet stays a year or more.' };
  },
  home(r: Rng, i: number): Ex { const O = ORBS[i], mine = [...O.homes, ...(O.old ?? [])], right = pick(O.homes, r); return { t: 'choice', ask: `Which sign does ${thep(i)} rule?`, ...asOpts(named(right), shuffle(ALL_12.filter((k) => !mine.includes(k)), r).slice(0, 2).map(named), r), why: `${The(i)} rules ${both2(O.homes)}.`, pl: i }; },
  /** The two planets with two signs each. */
  two(r: Rng, i: number): Ex { const j = i === 2 ? 3 : 2; return { ...say(`Which two signs does ${PLANETS[i]} rule?`, both2(ORBS[i].homes), [both2(ORBS[j].homes), 'Cancer and Leo'], `${PLANETS[i]} rules ${both2(ORBS[i].homes)}. ${PLANETS[j]} rules ${both2(ORBS[j].homes)}.`, r), pl: i } as Ex; },
  /** A sign's ruler before its modern one was found. */
  old(r: Rng, i: number): Ex { const s = ORBS[i].old![0], now = PLANETS.indexOf(lore(s).ruler); return { t: 'choice', ask: `Before ${PLANETS[now]} was found, which planet ruled ${signName(s)}?`, ...asOpts(pname(i), [4, 5, 6].filter((k) => k !== i).map(pname), r), why: `${PLANETS[i]} ruled ${signName(s)} until ${PLANETS[now]} was found in ${ORBS[now].found}. Many astrologers still count both.`, pl: i }; },
  seen(r: Rng): Ex { const six = shuffle([7, 8, 9, ...shuffle([0, 1, 2, 3, 4, 5, 6], r).slice(0, 3)], r); return { t: 'sort', ask: 'Known of old, or found with a telescope?', bins: [{ label: 'Bare eye', note: 'Known since ancient times' }, { label: 'Telescope', note: 'Found since 1781' }], items: six.map((k) => ({ label: PLANETS[k], planet: low(PLANETS[k]), bin: k < 7 ? 0 : 1 })), why: 'Seven wanderers can be seen with the bare eye. Uranus was found in 1781, Neptune in 1846 and Pluto in 1930.' }; },
  pairsHome(r: Rng, met: number[] = ALL_10): Ex { const four = [...shuffle(met, r), ...shuffle(ALL_10.filter((k) => !met.includes(k)), r)].slice(0, 4), home = four.map((k) => pick(ORBS[k].homes, r)); return { t: 'pairs', ask: 'Match each planet to a sign it rules', pairs: four.map((k, n) => ({ l: pname(k), r: signName(home[n]) })), why: four.map((k) => `${The(k)} rules ${both2(ORBS[k].homes)}`).join('. ') + '.' }; },
};
/** One quick question on one of these planets, never the planet asked about last. */
export function quickOrb(r: Rng, orbs: number[], prev?: number): Ex {
  const i = pick(orbs.filter((k) => k !== prev), r), f = pick([orb.keys, orb.shows, orb.which, orb.reads, orb.find, orb.built, orb.home, orb.round], r);
  return f(r, i, orbs);
}
/** How the two planets of each lesson move, in the words of the lesson. */
const PACE = [
  'The Moon is the fastest of all. It goes round the whole wheel in about four weeks, and changes sign every two and a half days. The Sun takes one year, about a month in each sign. That is why a Sun sign has dates.',
  'Seen from Earth, Mercury and Venus never stray far from the Sun. So they too take about a year to go round the wheel, a few weeks in each sign. Planets as quick as these differ from person to person.',
  'Mars takes about two years to go round the wheel, about two months in each sign. Jupiter takes about 12 years, a year in each sign. So people born in the same year often share a Jupiter sign.',
  'Saturn takes about 29 years, two and a half in each sign. Uranus takes 84 years, seven in each sign: one long lifetime to go round once. The slower a planet, the more people share its sign.',
  'Neptune takes 165 years, about 14 in each sign. Pluto takes 248 years, and between 12 and 30 in each sign. Whole generations share them, so they say more about an age than about one person.',
];
/** The lesson in which two planets are met: what each shows, how its glyph is read, how fast it moves and what it rules. */
const meet2 = (n: number, a: number, b: number, about: string): Lesson => ({
  id: `a4-${n}`, title: `${The(a)} and ${thep(b)}`, kind: 'lesson', about, lights: `${The(a)} and ${thep(b)}`, orbs: [a, b],
  build(r) {
    const met = ALL_10.slice(0, b + 1), before = ALL_10.slice(0, a), first = n === 1, [p, q] = r() < 0.5 ? [a, b] : [b, a];
    const intro = (i: number): Step => ({ t: 'teach', title: `${The(i)}, ${ORBS[i].title}`, text: `${ORBS[i].line} It rules ${both2(ORBS[i].homes)}.`, orb: i });
    const pace: Step = n < 3 ? orb.round(r, n === 1 ? 1 : p) : n === 3 ? orb.order(r, met) : orb.pace(r, met);
    const back = before.length ? pick(before, r) : null;
    const review: Step = back == null ? orb.reads(r, p, met) : n >= 4 && r() < 0.34 ? orb.order(r, met) : pick([orb.keys, orb.shows, orb.which, orb.reads, orb.home], r)(r, back, met);
    return [
      ...(first ? [{ t: 'teach', title: 'The wanderers', text: 'Most stars keep their places. Ten lights move across them, each at its own pace. The old word for them was wanderers: planets. Astrology counts the Sun and the Moon among them, and each one stands for a part of you.', fig: { glyphs: true, sun: 135, orbit: true } } as Step] : []),
      intro(a), orb.keys(r, a, met), intro(b), orb.keys(r, b, met),
      first ? { t: 'teach', title: 'Three shapes', text: 'Planet glyphs are built from three shapes. A circle is spirit: life itself. A crescent is soul: what feels and receives. A cross is matter: the body and the world. The Sun is a circle with a seed at its centre. The Moon is a crescent.', marks: SHAPES }
        : { t: 'teach', title: 'Read the glyphs', text: `${ORBS[a].reads} ${ORBS[b].reads}`, marks: [pmark(a), pmark(b)] },
      first ? orb.shape(r) : orb.built(r, p, met), orb.find(r, q, met),
      { t: 'teach', title: 'Fast and slow', text: PACE[n - 1], marks: [a, b].map((k) => ({ planet: low(PLANETS[k]), b: PLANETS[k], s: cap(ORBS[k].round) })) },
      pace, r() < 0.5 ? orb.shows(r, p, met) : orb.which(r, p, met), orb.home(r, q), review,
    ];
  },
});
const U4: Lesson[] = [
  meet2(1, 0, 1, 'The two lights: who you are at heart, and what you feel and need.'),
  meet2(2, 2, 3, 'The messenger and the lover: how you think, and how you love.'),
  meet2(3, 4, 5, 'The fighter and the giant: how you act, and where you grow.'),
  meet2(4, 6, 7, 'The teacher and the awakener: where you are tested, and where you break free.'),
  meet2(5, 8, 9, 'The dreamer and the transformer: the two slowest, shared by whole generations.'),
  { id: 'a4-6', title: 'Who rules what', kind: 'lesson', about: 'Ten planets and twelve signs: which planet is at home where, today and before the telescope.', lights: 'The ring of the planets',
    build: (r) => {
      const mine = (me: Me): Ex => { const s = me.sun ?? Math.floor(r() * 12), x = sign2.ruler(r, s); return me.sun == null ? x : { ...x, ask: `Your Sun sign is ${signName(s)}. Which planet ${lore(s).classic ? 'is its modern ruler' : 'rules it'}?` } as Ex; };
      return [
        { t: 'teach', title: 'Ten planets, twelve signs', text: 'Every sign has a ruler: the planet most at home there. You have met them one at a time. Here they are together, each planet in a sign it rules.', fig: { glyphs: true, orbs: ALL_10 } },
        sign2.ruler(r, Math.floor(r() * 6)), orb.home(r, pick([0, 1, 4, 5, 6], r)),
        { t: 'teach', title: 'Two homes each', text: 'Ten planets cannot fill twelve signs, so two of them keep two homes. Mercury rules Gemini and Virgo. Venus rules Taurus and Libra. The Sun and the Moon have one each, side by side: Leo and Cancer.', fig: { glyphs: true, hot: [1, 2, 5, 6], orbs: [2, 3] } },
        orb.two(r, pick([2, 3], r)), orb.pairsHome(r),
        { t: 'teach', title: 'Before the telescope', text: 'For most of history only seven wanderers were known, so Mars, Jupiter and Saturn kept two signs each. Then Uranus was found in 1781, Neptune in 1846 and Pluto in 1930. Each took over a sign: Aquarius, Pisces and Scorpio.', fig: { glyphs: true, hot: [7, 10, 11], orbs: [7, 8, 9] } },
        orb.seen(r), sign2.rulers(r, pick(TWO, r)), orb.old(r, pick([4, 5, 6], r)), mine,
      ];
    } },
  { id: 'a4-7', title: 'Quick hands, ten planets', kind: 'speed', about: 'Sixty seconds on the ten planets. Answer as many as you can.', speed: { secs: 60, signs: [], orbs: ALL_10 }, build: () => [] },
  { id: 'a4-8', title: 'Ten planets', kind: 'boss', about: 'Twelve questions on the wanderers: what each shows, how its glyph is read, how fast it moves and what it rules. Nothing new.', lights: 'The planets’ ring, edged in light',
    build: (r) => {
      const s = shuffle(ALL_10, r);
      return [orb.order(r), ...shuffle([orb.keys(r, s[0]), orb.keys(r, s[1]), orb.shows(r, s[2]), orb.which(r, s[3]), orb.reads(r, s[4]), orb.find(r, s[5]), orb.built(r, s[6]), orb.home(r, s[7]), orb.round(r, s[8]), sign2.ruler(r, Math.floor(r() * 12))], r), r() < 0.5 ? orb.pace(r) : orb.pairsHome(r)];
    } },
];

// ---------- Unit 5: today's sky ----------
const m360 = (x: number) => ((x % 360) + 360) % 360;
export const signAtLon = (lon: number) => Math.floor(m360(lon) / 30);
/** The eight phases of the Moon: what each looks like, its word, and what it is a time for. */
export const PHASES: { name: string; look: string; word: string; does: string }[] = [
  { name: 'New Moon', look: 'The Moon is dark', word: 'Begin', does: 'Starting something new' },
  { name: 'Waxing Crescent', look: 'A thin curve of light, growing', word: 'First steps', does: 'Taking the first small steps' },
  { name: 'First Quarter', look: 'Half lit, and growing', word: 'Act', does: 'Deciding, and pushing on' },
  { name: 'Waxing Gibbous', look: 'Nearly full, and growing', word: 'Refine', does: 'Adjusting and improving' },
  { name: 'Full Moon', look: 'The whole face is lit', word: 'Come to light', does: 'Seeing clearly what has come of it' },
  { name: 'Waning Gibbous', look: 'Just past full, and shrinking', word: 'Share', does: 'Sharing and giving thanks' },
  { name: 'Last Quarter', look: 'Half lit, and shrinking', word: 'Let go', does: 'Letting go and clearing out' },
  { name: 'Waning Crescent', look: 'A thin curve, about to vanish', word: 'Rest', does: 'Resting before the next beginning' },
];
/** How far the Moon has gone from the Sun, in degrees, and the phase that makes. */
export const elongation = (sky: Sky) => m360(sky.lon[1] - sky.lon[0]);
/** New, first quarter, full and last quarter are moments, named only within about half a day of being exact, as they are elsewhere in Lumerian. The other four fill the days between. */
export const phaseOf = (sky: Sky) => { const e = elongation(sky), exact = [0, 90, 180, 270].findIndex((a) => Math.abs(((e - a + 540) % 360) - 180) < 6); return exact >= 0 ? exact * 2 : Math.floor(e / 90) * 2 + 1; };
/** What each planet does, in a sentence about a person; the manner of each sign; and both in plain statements. */
const DOES = ['You shine by', 'You feel at home', 'You learn and speak by', 'You show love by', 'You go after things by', 'You grow by', 'Your hard lesson is', 'You break the rules by', 'You dream of', 'You are remade by'];
export const VERB = ['shines', 'feels', 'thinks', 'loves', 'acts', 'grows', 'tests', 'breaks free', 'dreams', 'remakes'];
const HOW = ['going first', 'taking your time', 'asking questions', 'looking after people', 'putting your heart on show', 'getting the details right', 'meeting people halfway', 'going deep', 'setting out to explore', 'working towards a goal', 'doing it your own way', 'following a feeling'];
export const HOW3 = ['goes first', 'takes its time', 'asks questions', 'looks after people', 'puts its heart on show', 'gets the details right', 'meets people halfway', 'goes deep', 'sets out to explore', 'works towards a goal', 'does it its own way', 'follows a feeling'];
const AREA = ['purpose', 'feeling', 'talk and thought', 'love and pleasure', 'action', 'growth', 'work and duty', 'change', 'dreams', 'power'];
const MOOD: Record<Element, string> = { Fire: 'Lively and bold', Earth: 'Steady and practical', Air: 'Talkative and curious', Water: 'Tender and deep' };
/** A planet in a sign, as a sentence about a person; and as a line about a day. */
export const sentence = (p: number, s: number) => `${DOES[p]} ${HOW[m12(s)]}.`;
/** What a day is good for while the Moon is in a sign. */
export const moonLine = (s: number) => `A good day for ${HOW[m12(s)]}.`;
export const daySentence = (p: number, s: number) => `In ${AREA[p]}, a time for ${HOW[m12(s)]}.`;
const QUICK = [0, 1, 2, 3, 4], SLOW = [5, 6, 7, 8, 9];
const pname2 = (i: number): Opt => pname(i), an = (e: string) => (e === 'Fire' || e === 'Water' ? 'a' : 'an');
const phOpt = (k: number): Opt => ({ label: PHASES[k].name });
/** Other phases to set beside one: its mirror first, the one that grows where it shrinks, since that is the one most easily mistaken. */
const besidePh = (k: number, n: number, r: Rng) => [...(k % 4 ? [8 - k] : []), ...shuffle([0, 1, 2, 3, 4, 5, 6, 7].filter((q) => q !== k && q !== 8 - k), r)].slice(0, n);
export const ph = {
  name(r: Rng, k: number): Ex { return { t: 'choice', ask: 'Which phase is this?', bigPh: k, ...asOpts(phOpt(k), besidePh(k, 3, r).map(phOpt), r), why: `${PHASES[k].name}: ${low(PHASES[k].look)}.`, ph: k }; },
  find(r: Rng, k: number): Ex { const g = (q: number): Opt => ({ label: PHASES[q].name, phase: q, bare: true }); return { t: 'choice', ask: `Which is the ${PHASES[k].name}?`, ...asOpts(g(k), besidePh(k, 3, r).map(g), r), why: `${PHASES[k].name}: ${low(PHASES[k].look)}.`, ph: k }; },
  mean(r: Rng, k: number): Ex { return { ...say(`Which phase is a time for ${low(PHASES[k].does)}?`, PHASES[k].name, shuffle([0, 1, 2, 3, 4, 5, 6, 7].filter((q) => q !== k), r).slice(0, 2).map((q) => PHASES[q].name), `${PHASES[k].name}: ${low(PHASES[k].word)}. A time for ${low(PHASES[k].does)}.`, r), ph: k } as Ex; },
  does(r: Rng, k: number, today = false): Ex { return { ...say(today ? `Today’s Moon is a ${PHASES[k].name}. What is it a time for?` : `What is the ${PHASES[k].name} a time for?`, PHASES[k].does, shuffle([0, 1, 2, 3, 4, 5, 6, 7].filter((q) => q !== k), r).slice(0, 2).map((q) => PHASES[q].does), `${PHASES[k].name}: ${low(PHASES[k].word)}.`, r), ph: k } as Ex; },
  next(r: Rng, k: number): Ex { const n = (k + 1) % 8; return { ...say(`Which phase comes after the ${PHASES[k].name}?`, PHASES[n].name, [PHASES[(k + 7) % 8].name, PHASES[(k + 4) % 8].name], `${PHASES[k].name}, then ${PHASES[n].name}.`, r), ph: n } as Ex; },
  order(r: Rng, from = Math.floor(r() * 5)): Ex { const four = [0, 1, 2, 3].map((q) => from + q); return { t: 'order', ask: 'Tap these in the order of the month', items: four, phases: true, why: four.map((q) => PHASES[q].name).join(', ') + '.' }; },
  pairs(r: Rng): Ex { const four = shuffle([0, 1, 2, 3, 4, 5, 6, 7], r).slice(0, 4); return { t: 'pairs', ask: 'Match each phase to its word', pairs: four.map((q) => ({ l: { label: PHASES[q].name, phase: q }, r: PHASES[q].word })), why: four.map((q) => `${PHASES[q].name}: ${low(PHASES[q].word)}`).join('. ') + '.' }; },
  /** The Moon as it is in a sky, to be named. */
  today(r: Rng, sky: Sky): Ex { const k = phaseOf(sky), far = shuffle([0, 1, 2, 3, 4, 5, 6, 7].filter((q) => q !== k && q !== (8 - k) % 8 && q !== (k + 1) % 8 && q !== (k + 7) % 8), r); return { t: 'choice', ask: 'This is the Moon today. Which phase is it?', bigPh: elongation(sky) / 45, ...asOpts(phOpt(k), [...(k % 4 ? [8 - k] : []), ...far].slice(0, 3).map(phOpt), r), why: `Today’s Moon is a ${PHASES[k].name}: ${low(PHASES[k].look)}.`, ph: k }; },
  /** Where the Full Moon falls: in the sign that faces the Sun. And the New Moon: in the Sun's own sign. */
  full(r: Rng, sky: Sky): Ex { const s = signAtLon(sky.lon[0]); return { t: 'choice', ask: `The Sun is in ${signName(s)}. Where will the Full Moon be?`, ...asOpts(named(s + 6), [named(s), named(s + pick([3, 9], r))], r), why: `At the Full Moon the Moon faces the Sun, so it is in ${signName(s + 6)}, the sign opposite ${signName(s)}.`, fig: { glyphs: true, sky: { lon: sky.lon, show: [0] } } }; },
  newm(r: Rng, sky: Sky): Ex { const s = signAtLon(sky.lon[0]); return { t: 'choice', ask: `The Sun is in ${signName(s)} today. Where will the New Moon be?`, ...asOpts(named(s), [named(s + 6), named(s + pick([1, 11], r))], r), why: `At the New Moon the Sun and the Moon are together, so it is in ${signName(s)} too.` }; },
};
const here = (sky: Sky, show: number[], mark?: number, more: { phase?: boolean; retro?: boolean } = {}): Fig => ({ glyphs: true, sky: { lon: sky.lon, show, mark, phase: more.phase, retro: more.retro ? sky.retro : undefined } });
const inSign = (sky: Sky, p: number) => signAtLon(sky.lon[p]);
export const sky5 = {
  /** Build a sentence: from the sentence to the planet and the sign. */
  build(r: Rng, p: number, s: number, pool: number[] = ALL_10): Ex { return { t: 'build', say: sentence(p, s), planets: shuffle([p, ...besideP(p, pool, r)], r), signs: shuffle([m12(s), ...others(m12(s), 2, r)], r), p, s: m12(s), why: `${The(p)} ${VERB[p]}, and ${signName(s)} ${HOW3[m12(s)]}.`, pl: p }; },
  /** And back: from the planet and the sign to the sentence. One wrong answer changes the sign and one the planet, so both must be read. */
  reads(r: Rng, p: number, s: number, pool: number[] = ALL_10): Ex { return { t: 'choice', ask: 'What does this say?', tiles: [p, m12(s)], ...asOpts({ label: sentence(p, s) }, [{ label: sentence(p, others(m12(s), 1, r)[0]) }, { label: sentence(besideP(p, pool, r, 1)[0], s) }], r), why: `${The(p)} ${VERB[p]}, and ${signName(s)} ${HOW3[m12(s)]}.`, pl: p }; },
  /** A planet where it stands today, as a line about the day. */
  day(r: Rng, sky: Sky, p: number, pool: number[] = ALL_10): Ex { const s = inSign(sky, p); return { t: 'choice', ask: `${The(p)} is in ${signName(s)} today. Which fits?`, tiles: [p, s], ...asOpts({ label: daySentence(p, s) }, [{ label: daySentence(p, others(s, 1, r)[0]) }, { label: daySentence(besideP(p, pool, r, 1)[0], s) }], r), why: `${The(p)} ${VERB[p]}, and ${signName(s)} ${HOW3[s]}.`, pl: p }; },
  /** Read from the wheel: the sign a planet is in. */
  where(r: Rng, sky: Sky, p: number, show: number[] = ALL_10): Ex { const s = inSign(sky, p), deg = m360(sky.lon[p]) % 30; /* a planet near the edge of its sign is never set beside the sign just over that edge */ return { t: 'choice', ask: `Which sign is ${thep(p)} in today?`, ...asOpts(named(s), [named(s + (deg < 5 ? 1 : deg > 25 ? 11 : pick([1, 11], r))), named(s + pick([4, 5, 6, 7, 8], r))], r), why: `${The(p)} is in ${signName(s)} today.`, fig: here(sky, show, p), pl: p }; },
  /** Read from the wheel: the planet in a sign. The wrong answers are planets that are elsewhere. */
  who(r: Rng, sky: Sky, show: number[]): Ex {
    const p = pick(show, r), s = inSign(sky, p), away = shuffle(ALL_10.filter((k) => inSign(sky, k) !== s), r).sort((a, b) => Number(show.includes(b)) - Number(show.includes(a)));
    if (away.length < 2) return sky5.where(r, sky, p, show);
    return { t: 'choice', ask: `Which of these is in ${signName(s)} today?`, ...asOpts(pname2(p), away.slice(0, 2).map(pname2), r), why: `${The(p)} is in ${signName(s)} today.`, fig: { ...here(sky, show), hot: [s] }, pl: p };
  },
  next(r: Rng, sky: Sky): Ex { const s = inSign(sky, 1); return { t: 'choice', ask: `The Moon is in ${signName(s)} today. Which sign does it enter next?`, ...asOpts(named(s + 1), [named(s - 1), named(s + 6)], r), why: `The Moon goes the way the signs run: ${signName(s)}, then ${signName(s + 1)}, in about two and a half days.`, pl: 1 }; },
  mood(r: Rng, s: number, today = false): Ex { const e = elOf(s); return { ...say(`The Moon is in ${signName(s)}${today ? ' today' : ''}, ${an(e)} ${low(e)} sign. How is the mood likely to be?`, MOOD[e], ELS.filter((x) => x !== e).map((x) => MOOD[x]), `With the Moon in ${an(e)} ${low(e)} sign, the mood is ${low(MOOD[e])}.`, r), pl: 1 } as Ex; },
  stay(r: Rng, i = pick([0, 1, 5, 6, 7], r)): Ex { return { ...say(`How long does ${thep(i)} stay in one sign?`, cap(ORBS[i].stay), shuffle([0, 1, 5, 6, 7].filter((k) => k !== i), r).slice(0, 2).map((k) => cap(ORBS[k].stay)), `${The(i)} stays ${ORBS[i].stay} in each sign.`, r), pl: i } as Ex; },
  // ---- moving backwards ----
  real: (r: Rng): Ex => say('Is a retrograde planet really moving backwards?', 'No, it only looks that way from Earth', ['Yes, it turns round in its orbit', 'Yes, but only at night'], 'Nothing reverses. We pass the planet, or it passes us, and for a while it seems to slide back.', r),
  never: (r: Rng): Ex => { const right = pick([0, 1], r); return { t: 'choice', ask: 'Which of these never moves backwards?', ...asOpts(pname2(right), shuffle([2, 3, 4, 5, 6, 7, 8, 9], r).slice(0, 2).map(pname2), r), why: 'The Sun and the Moon never go retrograde. The other eight all do.', pl: right }; },
  often: (r: Rng): Ex => say('About how often does Mercury turn retrograde?', 'About three times a year', ['Once every two years', 'For five months of every year'], 'Mercury turns back about three times a year, for about three weeks each time.', r),
  slow: (r: Rng): Ex => { const i = pick([5, 6, 7, 8, 9], r); return say(`How much of each year does ${PLANETS[i]} spend retrograde?`, 'Four or five months', ['About three weeks', 'It never does'], 'The slow planets, from Jupiter outwards, each spend four or five months of every year retrograde.', r); },
  means: (r: Rng): Ex => say('Mercury is retrograde. What is it a good time for?', 'Rereading, and checking the details', ['Signing in a hurry', 'Starting everything at once'], 'A retrograde is a time to go back over things. With Mercury, that means words, plans and journeys.', r),
  review(r: Rng, i = pick([2, 3, 4, 5, 6], r)): Ex { return { ...say(`${PLANETS[i]} turns retrograde. What is up for review?`, ORBS[i].shows, besideP(i, [2, 3, 4, 5, 6], r).map((k) => ORBS[k].shows), `A retrograde turns you back to what the planet stands for. ${ORBS[i].line}`, r), pl: i } as Ex; },
  can(r: Rng): Ex { const six = shuffle([0, 1, ...shuffle([2, 3, 4, 5, 6, 7, 8, 9], r).slice(0, 4)], r); return { t: 'sort', ask: 'Can it move backwards?', bins: [{ label: 'Never', note: 'Always forwards' }, { label: 'Sometimes', note: 'Turns retrograde' }], items: six.map((k) => ({ label: PLANETS[k], planet: low(PLANETS[k]), bin: k < 2 ? 0 : 1 })), why: 'Only the Sun and the Moon always move forwards. Every other planet turns retrograde from time to time.' }; },
  /** Which planet is moving backwards today, read from the wheel; or, when none is, how many are. */
  back(r: Rng, sky: Sky): Ex {
    const back = ALL_10.filter((k) => sky.retro[k]), fwd = ALL_10.filter((k) => !sky.retro[k] && k > 1), fig = here(sky, ALL_10, undefined, { retro: true });
    if (!back.length || fwd.length < 2) return { ...say('How many planets are moving backwards today?', back.length ? `${cap(COUNT[back.length])}` : 'None', back.length ? ['None', COUNT[back.length] === 'two' ? 'One' : 'Two'] : ['Three', 'Five'], back.length ? `${list3(back.map((k) => PLANETS[k]))} are retrograde today.` : 'Every planet is moving forwards today. That does not happen often.', r, { fig }) } as Ex;
    const p = pick(back, r);
    return { t: 'choice', ask: 'Which of these is moving backwards today?', ...asOpts(pname2(p), shuffle(fwd, r).slice(0, 2).map(pname2), r), why: back.length === 1 ? `${PLANETS[p]} is the only planet retrograde today. It is marked R on the wheel.` : `${list3(back.map((k) => PLANETS[k]))} are retrograde today. They are marked R on the wheel.`, fig, pl: p };
  },
};
const COUNT = ['none', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight'];
/** One quick question on the phases or on a planet in a sign, never on the subject asked about last. */
export function quickSky(r: Rng, prev?: number): Ex {
  const k = pick([0, 1, 2, 3, 4, 5, 6, 7].filter((q) => q !== prev), r), p = pick(ALL_10, r), s = Math.floor(r() * 12);
  return pick([() => ph.name(r, k), () => ph.find(r, k), () => ph.mean(r, k), () => ph.does(r, k), () => ph.next(r, (k + 7) % 8), () => ({ ...sky5.reads(r, p, s), ph: k }) as Ex, () => ({ ...sky5.reads(r, p, s), ph: k }) as Ex], r)();
}
const U5: Lesson[] = [
  { id: 'a5-1', title: 'The Moon’s phases', kind: 'lesson', about: 'Eight faces in a month: what each looks like, and what each is a time for.', lights: 'The Moon’s phase today', moon: 1,
    build: (r, me) => {
      const s = signAtLon(me.sky.lon[0]), ks = shuffle([1, 2, 3, 5, 6, 7], r);
      return [
        { t: 'teach', title: 'The Moon’s light', text: 'The Moon has no light of its own. The Sun always lights half of it, and as the Moon circles us we see more of that half, then less. From dark to full and back takes about 29 and a half days.', moons: [] },
        { t: 'teach', title: 'Waxing: the light grows', text: 'From the New Moon the light grows on the right-hand side: a crescent, then a half, which is called the First Quarter, then the swollen gibbous. South of the equator the same Moon is seen the other way round.', marks: [0, 1, 2, 3].map((q) => ({ phase: q, b: PHASES[q].name.replace('Waxing ', ''), s: PHASES[q].word })) },
        ph.name(r, ks[0] < 4 ? ks[0] : 8 - ks[0]),
        { t: 'teach', title: 'Waning: the light shrinks', text: 'After the Full Moon the dark creeps in from the right, the way the light came: gibbous, then the half called the Last Quarter, then a thin crescent. New, full and the two quarters each last about a day. The others fill the days between.', marks: [4, 5, 6, 7].map((q) => ({ phase: q, b: PHASES[q].name.replace('Waning ', ''), s: PHASES[q].word })) },
        ph.find(r, ks[1]), ph.order(r),
        { t: 'teach', title: 'The shape of a month', text: 'Each phase is a time for something. Begin at the New Moon. Push on while the light grows. At the Full Moon, see what has come of it. Then share, let go and rest while it wanes.', lists: [['Growing', [0, 1, 2, 3].map((q) => PHASES[q].word)], ['Shrinking', [4, 5, 6, 7].map((q) => PHASES[q].word)]] },
        ph.mean(r, ks[2]), ph.pairs(r),
        { t: 'teach', title: 'New and full on the wheel', text: `At the New Moon the Sun and the Moon stand in the same sign. At the Full Moon they face each other. So the Full Moon is always in the sign opposite the Sun. Today the Sun is in ${signName(s)}.`, fig: { glyphs: true, hot: [s, opposite(s)], link: [s, opposite(s)], sky: { lon: me.sky.lon, show: [0] } } },
        ph.full(r, me.sky), ph.today(r, me.sky), ph.does(r, phaseOf(me.sky), true),
      ];
    } },
  { id: 'a5-2', title: 'The Moon through the signs', kind: 'lesson', about: 'A new sign every two and a half days, and what that does to the mood. Your first sentences.', lights: 'The Moon, where it is today', pic: [1, 0],
    build: (r, me) => {
      const s = inSign(me.sky, 1), t = shuffle(ALL_12.filter((k) => k !== s), r);
      return [
        { t: 'teach', title: 'A new sign every few days', text: `The Moon crosses a sign in about two and a half days, so the mood of the days keeps changing. Today the Moon is in ${signName(s)}. Whatever sign it is in colours how everyone feels for a while.`, fig: here(me.sky, [0, 1], 1, { phase: true }) },
        sky5.where(r, me.sky, 1, [0, 1]),
        { t: 'teach', title: 'A planet is what. A sign is how.', text: `This is the heart of reading a chart. The planet says which part of life. The sign says in what manner. The Moon is feeling, and ${signName(t[0])} ${HOW3[t[0]]}. So with the Moon in ${signName(t[0])}: ${low(sentence(1, t[0]))}`, marks: [{ planet: 'moon', b: 'Moon', s: 'What: feeling' }, { glyph: t[0], b: signName(t[0]), s: `How: ${HOW3[t[0]]}` }] },
        sky5.reads(r, 1, t[0], [0, 1, 3]), sky5.build(r, 1, t[1], [0, 1, 3]),
        { t: 'teach', title: 'The mood, by element', text: 'A quick way in is the element of the sign. With the Moon in a fire sign the mood is lively and bold. In earth it is steady and practical. In air it is talkative and curious. In water it is tender and deep.', fig: { glyphs: true, els: true } },
        sky5.mood(r, t[2]), sky5.mood(r, s, true), sky5.next(r, me.sky),
        { t: 'teach', title: 'Your Moon sign', text: 'The sign the Moon was in when you were born is your Moon sign. It shows what you need in order to feel safe. The Moon moves so fast that you need your birth date, and often the hour, to know it.', orb: 1 },
        sky5.build(r, 1, t[3], [0, 1, 3]), sky5.stay(r, 1),
      ];
    } },
  { id: 'a5-3', title: 'A planet in a sign', kind: 'lesson', about: 'The Sun, Mercury, Venus and Mars: what each does, the manner of each sign, and the two put together.', lights: 'The quick planets, where they are today', pic: [3, 4],
    build: (r, me) => {
      const ps = shuffle(QUICK, r), ss = shuffle(ALL_12, r), four = [0, 2, 3, 4], q = shuffle(four, r);
      return [
        { t: 'teach', title: 'Each planet has its verb', text: 'To read a planet in a sign, start with what the planet does. The Sun shines. The Moon feels. Mercury thinks and speaks. Venus loves. Mars acts.', marks: QUICK.map((k) => ({ planet: low(PLANETS[k]), b: PLANETS[k], s: cap(VERB[k]) })) },
        { t: 'teach', title: 'The sign says how', text: `Then add the manner of the sign. Aries goes first. Taurus takes its time. Gemini asks questions. Put the two together and you have a sentence. ${PLANETS[ps[0]] === 'Sun' || PLANETS[ps[0]] === 'Moon' ? 'The ' : ''}${PLANETS[ps[0]]} in ${signName(ss[0])}: ${low(sentence(ps[0], ss[0]))}`, marks: [{ planet: low(PLANETS[ps[0]]), b: PLANETS[ps[0]], s: cap(VERB[ps[0]]) }, { glyph: ss[0], b: signName(ss[0]), s: cap(HOW3[ss[0]]) }] },
        sky5.build(r, ps[1], ss[1], QUICK), sky5.reads(r, ps[2], ss[2], QUICK),
        { t: 'teach', title: 'Where they are today', text: `Here are the quick planets as they stand today: the Sun in ${signName(inSign(me.sky, 0))}, Mercury in ${signName(inSign(me.sky, 2))}, Venus in ${signName(inSign(me.sky, 3))} and Mars in ${signName(inSign(me.sky, 4))}. You can read each one off the wheel.`, fig: here(me.sky, four) },
        sky5.where(r, me.sky, q[0], four), sky5.day(r, me.sky, q[1], QUICK), sky5.who(r, me.sky, four),
        sky5.build(r, ps[3], ss[3], QUICK), sky5.reads(r, ps[4], ss[4], QUICK), sky5.build(r, q[2], inSign(me.sky, q[2]), QUICK),
      ];
    } },
  { id: 'a5-4', title: 'The slow planets in their signs', kind: 'lesson', about: 'Jupiter, Saturn, Uranus, Neptune and Pluto: signs that last for years, and what they say of a time.', lights: 'The slow planets, where they are today', pic: [5, 6],
    build: (r, me) => {
      const ps = shuffle(SLOW, r), ss = shuffle(ALL_12, r), q = shuffle(SLOW, r), at = (k: number) => signName(inSign(me.sky, k));
      return [
        { t: 'teach', title: 'Slow planets, shared signs', text: 'Jupiter stays about a year in a sign and Saturn two and a half. The three beyond stay for many years. So their signs describe a time, and everyone born in it, more than any one person.', marks: SLOW.map((k) => ({ planet: low(PLANETS[k]), b: PLANETS[k], s: cap(VERB[k]) })) },
        sky5.build(r, ps[0], ss[0], SLOW), sky5.reads(r, ps[1], ss[1], SLOW),
        { t: 'teach', title: 'Where they are today', text: `Today Jupiter is in ${at(5)}, Saturn in ${at(6)}, Uranus in ${at(7)}, Neptune in ${at(8)} and Pluto in ${at(9)}. They will be much the same next month.`, fig: here(me.sky, SLOW) },
        sky5.where(r, me.sky, q[0], SLOW), sky5.day(r, me.sky, q[1], SLOW), sky5.who(r, me.sky, SLOW),
        orb.pace(r),
        sky5.build(r, pick(ALL_10, r), ss[2]), sky5.reads(r, pick(ALL_10, r), ss[3]),
      ];
    } },
  { id: 'a5-5', title: 'Moving backwards', kind: 'lesson', about: 'Why a planet seems to turn back, which ones do, how often, and what to make of it.', lights: 'The planets moving backwards today', pic: [2],
    build: (r, me) => {
      const back = ALL_10.filter((k) => me.sky.retro[k]).map((k) => PLANETS[k]);
      return [
        { t: 'teach', title: 'Backwards in the sky', text: 'Now and then a planet seems to stop, then drift backwards through the signs for a while. It is not really reversing. We are passing it, or it is passing us, the way a slower train seems to slide back as yours pulls ahead. This is called retrograde.', orb: 2 },
        sky5.real(r),
        { t: 'teach', title: 'Which, and how often', text: 'The Sun and the Moon never go backwards. Mercury does so about three times a year, for about three weeks. Venus and Mars do so about every two years. The slow planets spend four or five months of every year retrograde.', marks: [{ planet: 'mercury', b: 'Mercury', s: 'Three times a year' }, { planet: 'saturn', b: 'Slow planets', s: 'Months each year' }] },
        sky5.never(r), r() < 0.5 ? sky5.often(r) : sky5.slow(r), sky5.can(r),
        { t: 'teach', title: 'What to make of it', text: 'A retrograde is a time to go back over things: to review, redo and rethink whatever the planet stands for. With Mercury that is words, plans and journeys. It is a time to check twice, not a time to fear.' },
        sky5.means(r), sky5.review(r),
        { t: 'teach', title: 'Today', text: back.length ? `Today ${list3x(back)} ${back.length === 1 ? 'is' : 'are'} moving backwards. On the wheel a retrograde planet is marked with a small R.` : 'Today no planet is moving backwards: all ten are going forwards, which does not happen often. On the wheel a retrograde planet is marked with a small R.', fig: here(me.sky, ALL_10, undefined, { retro: true }) },
        sky5.back(r, me.sky), sky5.build(r, pick([2, 3, 4], r), Math.floor(r() * 12)),
      ];
    } },
  { id: 'a5-6', title: 'Quick hands, phases and sentences', kind: 'speed', about: 'Sixty seconds on the Moon’s phases and on planets in signs. Answer as many as you can.', speed: { secs: 60, signs: [], sky: true }, build: () => [] },
  { id: 'a5-7', title: 'Read today’s sky', kind: 'boss', about: 'Twelve questions, all about the sky as it is today: the Moon’s phase and sign, where the planets stand, which are turning back, and what it all says. Nothing new.', lights: 'Today’s sky, edged in light', pic: [0, 1],
    build: (r, me) => {
      const sky = me.sky, q = shuffle(QUICK.filter((k) => k !== 1), r), sl = shuffle(SLOW, r);
      return [ph.today(r, sky), ...shuffle([sky5.where(r, sky, 1), sky5.next(r, sky), ph.full(r, sky), sky5.who(r, sky, [0, 2, 3, 4]), sky5.where(r, sky, sl[0]), sky5.day(r, sky, q[0]), sky5.day(r, sky, sl[1]), sky5.back(r, sky), ph.does(r, phaseOf(sky), true), sky5.mood(r, inSign(sky, 1), true)], r), sky5.build(r, q[1], inSign(sky, q[1]))];
    } },
];

// ---------- Unit 6: how planets talk ----------
/** The five aspects, from the narrowest angle to the widest: how far apart, in degrees and in signs; the room each is given either side; what it does; and what two signs so placed have in common. */
export interface Aspect { name: string; angle: number; signs: number; room: number; word: string; does: string; says: string; flows: boolean | null; share: string; glyph: string }
export const ASPECTS: Aspect[] = [
  { name: 'Conjunction', angle: 0, signs: 0, room: 8, word: 'Together', does: 'The two blend into one voice', says: 'act as one', flows: null, share: 'The same sign', glyph: 'A circle with a line rising from it' },
  { name: 'Sextile', angle: 60, signs: 2, room: 4, word: 'An opening', does: 'They help each other, if you make the effort', says: 'help each other along', flows: true, share: 'Elements that get on: fire with air, earth with water', glyph: 'A six-pointed star' },
  { name: 'Square', angle: 90, signs: 3, room: 6, word: 'Friction', does: 'They push against each other, and that drives you to act', says: 'push against each other', flows: false, share: 'The same mode, in elements that clash', glyph: 'A square' },
  { name: 'Trine', angle: 120, signs: 4, room: 6, word: 'Ease', does: 'They flow together without effort', says: 'flow together with ease', flows: true, share: 'The same element', glyph: 'A triangle' },
  { name: 'Opposition', angle: 180, signs: 6, room: 8, word: 'A tug of war', does: 'They pull opposite ways, and ask for balance', says: 'pull opposite ways', flows: false, share: 'The same mode, face to face', glyph: 'Two circles joined by a line' },
];
const ALL_5 = [0, 1, 2, 3, 4];
export const APART = ['In the same sign', 'One sign apart', 'Two signs apart', 'Three signs apart', 'Four signs apart', 'Five signs apart', 'Six signs apart'];
const aname = (k: number): Opt => ({ label: ASPECTS[k].name, aspect: k }), thea = (k: number) => `the ${low(ASPECTS[k].name)}`, ana = (k: number) => `${k === 4 ? 'an' : 'a'} ${low(ASPECTS[k].name)}`;
/** What each planet stands for, in a word, when two of them are read together. */
export const WHAT = ['Purpose', 'Feeling', 'Thought', 'Love', 'Drive', 'Growth', 'Duty', 'Change', 'Dreams', 'Power'];
/** Two planets and the aspect between them, as a sentence. The planets are named in their own order, whichever way round they are given. */
export const talk = (p: number, q: number, k: number) => { const [a, b] = p < q ? [p, q] : [q, p]; return `${WHAT[a]} and ${low(WHAT[b])} ${ASPECTS[k].says}.`; };
/** The aspect that two signs make by their places alone, if they make one. */
export const aspectOfSigns = (i: number, j: number) => { const d = Math.min(m12(i - j), m12(j - i)); return ASPECTS.findIndex((a) => a.signs === d); };
/** The aspects in a sky, closest first: which two planets, which aspect, and how far from exact. */
export function aspectsOf(sky: Sky): { p: number; q: number; kind: number; off: number }[] {
  const out: { p: number; q: number; kind: number; off: number }[] = [];
  for (let p = 0; p < 10; p++) for (let q = p + 1; q < 10; q++) { const d = Math.abs(((sky.lon[p] - sky.lon[q] + 540) % 360) - 180); ASPECTS.forEach((a, kind) => { const off = Math.abs(d - a.angle); if (off <= a.room) out.push({ p, q, kind, off }); }); }
  return out.sort((a, b) => a.off - b.off);
}
/** The lines of a sky's aspects, for the wheel. */
export const linesOf = (sky: Sky, kinds: number[] = ALL_5, n = 99): NonNullable<Fig['lines']> => aspectsOf(sky).filter((x) => kinds.includes(x.kind)).slice(0, n).map((x) => ({ a: sky.lon[x.p], b: sky.lon[x.q], kind: x.kind, tight: x.off <= 2 }));
/** A sky made up to show two planets in an aspect: the first in the middle of a sign, the second so many degrees on. */
const eg = (p: number, q: number, sign: number, k: number, slip = 0): { fig: Fig; lon: number[] } => { const lon = Array.from({ length: 10 }, () => 0); lon[p] = m12(sign) * 30 + 14; lon[q] = (lon[p] + ASPECTS[k].angle + slip + (k ? 0 : 7)) % 360; return { lon, fig: { glyphs: true, sky: { lon, show: [p, q] }, lines: [{ a: lon[p], b: lon[q], kind: k, glyph: true }] } }; };
/** The Sun, Mercury and Venus never stray far from one another in the sky, so no two of them can stand square, trine or opposite.
 *  Made-up pairs therefore always take at least one planet from outside those three. */
const NEAR = [0, 2, 3], FAR = [1, 4, 5, 6, 7, 8, 9];
export const duos = (r: Rng): number[] => { const a = shuffle(NEAR, r), b = shuffle(FAR, r); return [a[0], b[0], b[1], a[1], a[2], b[2], b[3], b[4], b[5], b[6]]; };
const duo = (r: Rng) => { const [a, b] = duos(r); return r() < 0.5 ? [a, b] : [b, a]; };
const besideA = (k: number, n: number, r: Rng) => shuffle(ALL_5.filter((q) => q !== k), r).slice(0, n);
export const asp = {
  name(r: Rng, k: number): Ex { return { t: 'choice', ask: 'Which aspect is this?', bigA: k, ...asOpts({ label: ASPECTS[k].name }, besideA(k, 3, r).map((q) => ({ label: ASPECTS[q].name })), r), why: `${ASPECTS[k].name}: ${low(ASPECTS[k].glyph)}.`, as: k }; },
  find(r: Rng, k: number): Ex { const g = (q: number): Opt => ({ label: ASPECTS[q].name, aspect: q, bare: true }); return { t: 'choice', ask: `Which is the glyph of ${thea(k)}?`, ...asOpts(g(k), besideA(k, 3, r).map(g), r), why: `${ASPECTS[k].name}: ${low(ASPECTS[k].glyph)}.`, as: k }; },
  angle(r: Rng, k: number): Ex { const deg = (q: number) => (q ? `${ASPECTS[q].angle} degrees` : 'None: they stand together'); return { ...say(`How wide is the angle of ${ana(k)}?`, deg(k), besideA(k, 2, r).map(deg), `${cap(ana(k))} is ${k ? `${ASPECTS[k].angle} degrees` : 'two planets together'}: ${low(APART[ASPECTS[k].signs])}.`, r), as: k } as Ex; },
  apart(r: Rng, k: number): Ex { return { ...say(`Two planets are in ${low(ASPECTS[k].name)}. How far apart are their signs?`, APART[ASPECTS[k].signs], besideA(k, 2, r).map((q) => APART[ASPECTS[q].signs]), `${cap(ana(k))}: ${low(APART[ASPECTS[k].signs])}${k ? `, ${ASPECTS[k].angle} degrees` : ''}.`, r), as: k } as Ex; },
  does(r: Rng, k: number): Ex { return { ...say(`What does ${ana(k)} do?`, ASPECTS[k].does, besideA(k, 2, r).map((q) => ASPECTS[q].does), `${ASPECTS[k].name}: ${low(ASPECTS[k].word)}. ${ASPECTS[k].does}.`, r), as: k } as Ex; },
  which(r: Rng, k: number): Ex { return { t: 'choice', ask: 'Which aspect does this?', quote: `${ASPECTS[k].does}.`, ...asOpts(aname(k), besideA(k, 2, r).map(aname), r), why: `${ASPECTS[k].name}: ${low(ASPECTS[k].word)}.`, as: k }; },
  word(r: Rng, k: number): Ex { return { ...say(`Which word goes with ${thea(k)}?`, ASPECTS[k].word, besideA(k, 2, r).map((q) => ASPECTS[q].word), `${ASPECTS[k].name}: ${low(ASPECTS[k].word)}. ${ASPECTS[k].does}.`, r), as: k } as Ex; },
  /** Two signs, and the aspect that their places make. */
  between(r: Rng, k: number, i = Math.floor(r() * 12)): Ex { const j = m12(i + ASPECTS[k].signs * (r() < 0.5 ? 1 : 11)), pool = ALL_5.filter((q) => q !== k && q); return { t: 'choice', ask: `${signName(i)} and ${signName(j)}: which aspect joins them?`, ...asOpts(aname(k), shuffle(pool, r).slice(0, 2).map(aname), r), why: `${signName(i)} and ${signName(j)} are ${low(APART[ASPECTS[k].signs])}: ${ana(k)}.`, fig: { glyphs: true, hot: [i, j] }, as: k }; },
  /** A sign that stands in a given aspect to another. The wrong answers make no aspect of that kind with it. */
  sign(r: Rng, k: number, i = Math.floor(r() * 12)): Ex { const n = ASPECTS[k].signs, right = m12(i + n * (r() < 0.5 ? 1 : 11)), wrong = shuffle(ALL_12.filter((j) => j !== i && aspectOfSigns(i, j) !== k), r).slice(0, 2); return { t: 'choice', ask: `Which sign is in ${low(ASPECTS[k].name)} to ${signName(i)}?`, ...asOpts(named(right), wrong.map(named), r), why: `${signName(right)} is ${low(APART[n])} from ${signName(i)}: ${ana(k)}.`, as: k }; },
  ring(r: Rng, k: number, i = Math.floor(r() * 12)): Ex { const n = ASPECTS[k].signs, ok = [...new Set([m12(i + n), m12(i - n)])]; return { t: 'ring', ask: `${signName(i)} is at the top. Turn until a sign ${k === 4 ? 'opposite' : k === 3 ? 'trine to' : k === 2 ? 'square to' : 'sextile to'} it is there`, ok, fig: { glyphs: true, els: k === 3 }, from: i, why: `${list3x(ok.map(signName))} ${ok.length > 1 ? 'are' : 'is'} ${low(APART[n])} from ${signName(i)}: ${ana(k)}.` }; },
  share(r: Rng, k0: number): Ex { const k = k0 === 3 ? 3 : k0 === 4 ? 4 : 2, opts = ['The same element', 'The same mode', 'The same ruling planet'], right = k === 3 ? 0 : 1; return { ...say(`Two signs in ${low(ASPECTS[k].name)} always share what?`, opts[right], opts.filter((_, n) => n !== right), k === 3 ? 'Signs four apart share an element: the three fire signs are all trine to one another.' : `Signs ${k === 2 ? 'three' : 'six'} apart share a mode: all cardinal, all fixed or all mutable.`, r), as: k } as Ex; },
  /** Six pairs of signs, sorted by whether the aspect between them flows or tests. */
  ease(r: Rng): Ex {
    const made = new Set<string>(), items: { label: string; bin: number }[] = [];
    for (const k of shuffle([1, 3, 1, 3, 2, 4, 2, 4], r)) { const bin = ASPECTS[k].flows ? 0 : 1; if (items.filter((x) => x.bin === bin).length === 3) continue; const i = Math.floor(r() * 12), j = m12(i + ASPECTS[k].signs), key = [i, j].sort().join(); if (made.has(key)) continue; made.add(key); items.push({ label: `${signName(i)} and ${signName(j)}`, bin }); }
    while (items.length < 6) { const bin = items.filter((x) => x.bin === 0).length < 3 ? 0 : 1, k = bin ? 2 : 3, i = Math.floor(r() * 12), j = m12(i + ASPECTS[k].signs), key = [i, j].sort().join(); if (!made.has(key)) { made.add(key); items.push({ label: `${signName(i)} and ${signName(j)}`, bin }); } }
    return { t: 'sort', ask: 'Does the aspect between them flow or test?', bins: [{ label: 'Flows', note: 'Sextile or trine' }, { label: 'Tests', note: 'Square or opposition' }], items: shuffle(items, r), why: 'Signs two or four apart flow together. Signs three or six apart test each other.' };
  },
  pairs(r: Rng, by: 'angle' | 'word' = r() < 0.5 ? 'angle' : 'word'): Ex { const four = shuffle(ALL_5, r).slice(0, 4); return { t: 'pairs', ask: by === 'angle' ? 'Match each aspect to its distance' : 'Match each aspect to its word', pairs: four.map((k) => ({ l: aname(k), r: by === 'angle' ? APART[ASPECTS[k].signs] : ASPECTS[k].word })), why: four.map((k) => `${ASPECTS[k].name}: ${low(by === 'angle' ? APART[ASPECTS[k].signs] : ASPECTS[k].word)}`).join('. ') + '.' }; },
  order(r: Rng): Ex { const from = r() < 0.5 ? 0 : 1, four = [0, 1, 2, 3].map((q) => from + q); return { t: 'order', ask: 'Tap these from the narrowest angle to the widest', items: four, aspects: true, why: four.map((k) => `${ASPECTS[k].name}, ${k ? `${ASPECTS[k].angle} degrees` : 'none'}`).join('. ') + '.' }; },
  // ---- how close counts ----
  /** Two planets some degrees from an exact aspect: does it count? */
  counts(r: Rng, k = pick([1, 2, 3, 4], r)): Ex {
    const yes = r() < 0.55, room = ASPECTS[k].room, off = yes ? 1 + Math.floor(r() * (room - 1)) : room + 3 + Math.floor(r() * 3), i = Math.floor(r() * 12), j = m12(i + ASPECTS[k].signs), d1 = 14 + Math.floor(r() * 2), d2 = d1 + (r() < 0.5 ? -off : off), [p, q] = duo(r);
    const right = yes ? `Yes, ${off} ${off === 1 ? 'degree' : 'degrees'} is close enough` : `No, ${off} degrees is too far`;
    return { t: 'choice', ask: `${The(p)} is at ${d1} degrees of ${signName(i)}, ${thep(q)} at ${d2} of ${signName(j)}. Are they in ${low(ASPECTS[k].name)}?`, ...asOpts({ label: right }, [{ label: yes ? `No, ${off} ${off === 1 ? 'degree' : 'degrees'} is too far` : `Yes, ${off} degrees is close enough` }, { label: 'No, those signs make no aspect' }], r), why: `${cap(ana(k))} is given about ${room} degrees either side. They are ${off} from exact, so ${yes ? 'it counts' : 'it does not count'}.`, as: k };
  },
  stronger: (r: Rng): Ex => { const k = pick([1, 2, 3, 4], r), a = 1 + Math.floor(r() * 2), b = a + 3; return { ...say(`Which ${low(ASPECTS[k].name)} is felt more strongly?`, `One that is ${a} ${a === 1 ? 'degree' : 'degrees'} from exact`, [`One that is ${b} degrees from exact`, 'Both the same'], 'The closer an aspect is to exact, the more strongly it is felt.', r), as: k } as Ex; },
  least: (r: Rng): Ex => ({ ...say('Which aspect is given the least room either side?', 'The sextile', shuffle(['The conjunction', 'The opposition', 'The trine', 'The square'], r).slice(0, 2), 'The sextile is the gentlest of the five, so it is given about 4 degrees. The conjunction and the opposition are given about 8.', r), as: 1 }) as Ex,
  most: (r: Rng): Ex => { const right = pick([0, 4], r); return { ...say('Which of these is given the most room either side?', `The ${low(ASPECTS[right].name)}`, ['The sextile', pick(['The trine', 'The square'], r)], 'The conjunction and the opposition are the strongest, so each is given about 8 degrees. The square and the trine are given 6, the sextile 4.', r), as: right } as Ex; },
  exact: (r: Rng): Ex => say('Must two planets be at exactly the right angle to be in aspect?', 'No, a few degrees either side still counts', ['Yes, to the very degree', 'No, anywhere in the right signs counts'], 'An aspect has room either side, called its orb. Within it the planets still talk, more faintly the further they are from exact.', r),
  // ---- two planets in conversation ----
  /** From two planets and an aspect to what they say. One wrong answer changes the aspect, the other a planet. */
  reads(r: Rng, p: number, q: number, k: number): Ex { const other = pick(ALL_10.filter((x) => x !== p && x !== q), r); return { t: 'choice', ask: 'What does this say?', trio: [p, k, q], ...asOpts({ label: talk(p, q, k) }, [{ label: talk(p, q, besideA(k, 1, r)[0]) }, { label: talk(p, other, k) }], r), why: `${The(p)} is ${low(WHAT[p])}, ${thep(q)} is ${low(WHAT[q])}, and in ${ana(k)} they ${ASPECTS[k].says}.`, as: k }; },
  /** And back: from the sentence to the aspect. */
  heard(r: Rng, p: number, q: number, k: number): Ex { return { t: 'choice', ask: `${The(p)} and ${thep(q)}: which aspect says this?`, quote: talk(p, q, k), ...asOpts(aname(k), besideA(k, 2, r).map(aname), r), why: `In ${ana(k)}, two planets ${ASPECTS[k].says}.`, as: k }; },
  /** An aspect in today's sky, read from the wheel: one whose signs are the right distance apart, so that it can be counted. */
  today(r: Rng, sky: Sky): Ex {
    const fair = aspectsOf(sky).filter((x) => x.kind && aspectOfSigns(signAtLon(sky.lon[x.p]), signAtLon(sky.lon[x.q])) === x.kind).slice(0, 4);
    if (!fair.length) return asp.between(r, pick([1, 2, 3, 4], r));
    const x = pick(fair, r), [sp, sq] = [signAtLon(sky.lon[x.p]), signAtLon(sky.lon[x.q])], off = Math.round(x.off);
    return { t: 'choice', ask: `${The(x.p)} is in ${signName(sp)} today, ${thep(x.q)} in ${signName(sq)}. Which aspect joins them?`, ...asOpts(aname(x.kind), shuffle([1, 2, 3, 4].filter((k) => k !== x.kind), r).slice(0, 2).map(aname), r), why: `${signName(sp)} and ${signName(sq)} are ${low(APART[ASPECTS[x.kind].signs])}, and the two planets are ${off < 1 ? 'less than a degree' : off === 1 ? '1 degree' : `${off} degrees`} from exact: ${ana(x.kind)}.`, fig: { glyphs: true, sky: { lon: sky.lon, show: [x.p, x.q] } }, as: x.kind };
  },
  /** What today's closest aspect says. */
  todaySays(r: Rng, sky: Sky): Ex { const all = aspectsOf(sky); if (!all.length) return asp.reads(r, 3, 6, 2); const x = all[0]; return { ...asp.reads(r, x.p, x.q, x.kind), ask: 'This is the closest aspect in the sky today. What does it say?' } as Ex; },
};
/** One quick question on the aspects, never on the one asked about last. */
export function quickAsp(r: Rng, prev?: number): Ex {
  const k = pick(ALL_5.filter((q) => q !== prev), r), [p, q] = duo(r);
  return pick([() => asp.name(r, k), () => asp.find(r, k), () => asp.angle(r, k), () => asp.apart(r, k), () => asp.does(r, k), () => asp.word(r, k), () => asp.which(r, k), () => asp.reads(r, p, q, k), ...(k ? [() => asp.sign(r, k), () => asp.between(r, k)] : [])], r)();
}
/** The five in a word each, short enough to sit under a glyph. */
export const SHORT = ['Together', 'Sextile', 'Square', 'Trine', 'Opposite'];
const amark = (k: number, s = ASPECTS[k].word): Mark => ({ aspect: k, b: ASPECTS[k].name, s });
/** Today's closest aspects, in words: "the Sun is trine Jupiter". */
const ADJ = ['with', 'sextile', 'square to', 'trine', 'opposite'];
const told = (sky: Sky, n: number) => aspectsOf(sky).slice(0, n).map((x) => `${thep(x.p)} is ${ADJ[x.kind]} ${thep(x.q)}`);
const U6: Lesson[] = [
  { id: 'a6-1', title: 'Together and opposite', kind: 'lesson', about: 'What an aspect is, and the two strongest: planets side by side, and planets face to face.', lights: 'The lines of planets together and opposite', asp: 0,
    build: (r) => {
      const s = shuffle(ALL_12, r), [p, q] = duo(r), a = eg(p, q, s[0], 0), b = eg(p, q, s[1], 4);
      return [
        { t: 'teach', title: 'Planets talk', text: 'Planets do not act alone. When two of them stand at certain angles on the wheel, they work on each other. Such an angle is called an aspect, and there are five to know. On a chart each is drawn as a line.', marks: ALL_5.map((k) => ({ aspect: k, b: SHORT[k], s: `${ASPECTS[k].angle}°` })) },
        { t: 'teach', title: 'The conjunction: together', text: `Two planets close together in the same sign are in conjunction. They blend into one voice, for good or ill, and it is the strongest aspect of all. Its line is white. Here ${thep(p)} and ${thep(q)} are together in ${signName(s[0])}.`, fig: a.fig },
        asp.does(r, 0), asp.name(r, 0),
        { t: 'teach', title: 'The opposition: face to face', text: `Two planets six signs apart, on opposite sides of the wheel, are in opposition. They pull opposite ways, like a tug of war, and ask you to find a balance. Its line is red. Here ${thep(p)} in ${signName(s[1])} faces ${thep(q)} in ${signName(s[1] + 6)}.`, fig: b.fig },
        asp.apart(r, 4), asp.ring(r, 4, s[2]), asp.sign(r, 4, s[3]),
        { t: 'teach', title: 'Reading the two', text: `Read an aspect as two planets and what passes between them. ${The(p)} is ${low(WHAT[p])} and ${thep(q)} is ${low(WHAT[q])}. Together: ${low(talk(p, q, 0))} Opposite: ${low(talk(p, q, 4))}`, marks: [amark(0), amark(4)] },
        asp.reads(r, p, q, r() < 0.5 ? 0 : 4), asp.find(r, pick([0, 4], r)), asp.which(r, pick([0, 4], r)),
      ];
    } },
  { id: 'a6-2', title: 'Square and trine', kind: 'lesson', about: 'The aspect that tests and the aspect that flows: three signs apart, and four.', lights: 'The lines of squares and trines', asp: 2,
    build: (r) => {
      const s = shuffle(ALL_12, r), [p, q] = duo(r), a = eg(p, q, s[0], 2), b = eg(p, q, s[1], 3);
      return [
        { t: 'teach', title: 'The square: friction', text: `Two planets three signs apart, a quarter of the wheel, are square. They push against each other, and that friction drives you to act. Its line is red. Here ${thep(p)} in ${signName(s[0])} is square to ${thep(q)} in ${signName(s[0] + 3)}.`, fig: a.fig },
        asp.apart(r, 2), asp.does(r, 2),
        { t: 'teach', title: 'Why squares rub', text: 'Signs three apart share a mode, so they want the same kind of thing, but their elements clash: fire with water or earth, air with earth or water. That is the rub.', fig: { glyphs: true, els: true, hot: [s[2], m12(s[2] + 3)], lines: [{ a: s[2] * 30 + 15, b: m12(s[2] + 3) * 30 + 15, kind: 2, glyph: true }] } },
        asp.ring(r, 2, s[3]),
        { t: 'teach', title: 'The trine: ease', text: `Two planets four signs apart, a third of the wheel, are trine. They share an element, so they flow together without effort. Its line is blue. Here ${thep(p)} in ${signName(s[1])} is trine ${thep(q)} in ${signName(s[1] + 4)}.`, fig: b.fig },
        asp.share(r, 3), asp.ring(r, 3, s[5]),
        { t: 'teach', title: 'Easy is not always better', text: 'A trine is a gift, and a gift can go unused. A square is uncomfortable, and it gets things done. Most people who achieve much have squares that will not leave them alone.', marks: [amark(2), amark(3)] },
        asp.between(r, pick([2, 3], r)), asp.reads(r, p, q, pick([2, 3], r)), asp.name(r, pick([2, 3], r)),
      ];
    } },
  { id: 'a6-3', title: 'The sextile, and all five', kind: 'lesson', about: 'The gentlest aspect, two signs apart. Then all five set side by side.', lights: 'The lines of sextiles', asp: 1,
    build: (r) => {
      const s = shuffle(ALL_12, r), [p, q] = duo(r), a = eg(p, q, s[0], 1), ks = shuffle(ALL_5, r);
      return [
        { t: 'teach', title: 'The sextile: an opening', text: `Two planets two signs apart, a sixth of the wheel, are sextile. Their elements get on: fire with air, earth with water. They help each other, but only if you make the effort. Its line is blue. Here ${thep(p)} in ${signName(s[0])} is sextile ${thep(q)} in ${signName(s[0] + 2)}.`, fig: a.fig },
        asp.apart(r, 1), asp.does(r, 1), asp.ring(r, 1, s[1]),
        { t: 'teach', title: 'All five', text: 'Count the signs between two planets. None: a conjunction. Two: a sextile. Three: a square. Four: a trine. Six: an opposition. One or five apart, they make none of these and do not talk.', marks: ALL_5.map((k) => ({ aspect: k, b: SHORT[k], s: k ? `${ASPECTS[k].signs} apart` : 'Same sign' })) },
        asp.order(r), asp.between(r, ks[0] || 1),
        { t: 'teach', title: 'Flowing and testing', text: 'The sextile and the trine flow, and are drawn in blue. The square and the opposition test, and are drawn in red. The conjunction is white: it joins, and whether that is easy depends on the two planets.', lists: [['Flow', ['Sextile', 'Trine']], ['Test', ['Square', 'Opposition']]] },
        asp.ease(r), asp.pairs(r, 'word'), asp.reads(r, p, q, ks[2]),
      ];
    } },
  { id: 'a6-4', title: 'How close counts', kind: 'lesson', about: 'An aspect need not be exact. How much room each is given, and why closer is stronger.', lights: 'Close aspects, drawn brighter', asp: 3,
    build: (r, me) => {
      const s = shuffle(ALL_12, r), [p, q] = duo(r), a = eg(p, q, s[0], 3, 4), lines = linesOf(me.sky, ALL_5, 6), close = told(me.sky, 1)[0];
      return [
        { t: 'teach', title: 'Near enough', text: `Planets are seldom at the exact angle. An aspect still counts a few degrees either side, and that room is called its orb. Here ${thep(p)} and ${thep(q)} are 124 degrees apart, 4 from an exact trine. It counts.`, fig: a.fig },
        asp.exact(r), asp.counts(r, 3),
        { t: 'teach', title: 'How much room', text: 'The stronger the aspect, the more room it is given. The conjunction and the opposition have about 8 degrees either side. The square and the trine have about 6. The sextile has about 4.', marks: [{ aspect: 0, b: 'Together, opposite', s: '8° either side' }, { aspect: 2, b: 'Square, trine', s: '6° either side' }, { aspect: 1, b: 'Sextile', s: '4° either side' }] },
        r() < 0.5 ? asp.least(r) : asp.most(r), asp.counts(r, pick([2, 4], r)),
        { t: 'teach', title: 'Closer is stronger', text: `An aspect a degree from exact is felt far more than one at the edge of its room, so read the closest first. ${close ? `Today the closest is this: ${close}.` : 'Today no two planets are in aspect, which is rare.'}`, fig: { glyphs: true, sky: { lon: me.sky.lon, show: ALL_10 }, lines } },
        asp.stronger(r), asp.counts(r, 1), asp.counts(r), asp.today(r, me.sky),
      ];
    } },
  { id: 'a6-5', title: 'Two planets in conversation', kind: 'lesson', about: 'Reading an aspect as a sentence: two planets, and what passes between them. Then the sky today.', lights: 'The closest aspect, marked with its glyph', asp: 4,
    build: (r, me) => {
      const ps = duos(r), ks = shuffle(ALL_5, r), now = told(me.sky, 3), lines = linesOf(me.sky, ALL_5, 3).map((l) => ({ ...l, glyph: true }));
      return [
        { t: 'teach', title: 'Each planet in a word', text: 'To read an aspect, give each planet one word. The Sun is purpose and the Moon feeling. Mercury is thought, Venus love and Mars drive.', marks: [0, 1, 2, 3, 4].map((k) => ({ planet: low(PLANETS[k]), b: PLANETS[k], s: WHAT[k] })) },
        { t: 'teach', title: 'And the slow five', text: 'Jupiter is growth and Saturn duty. Uranus is change, Neptune dreams and Pluto power.', marks: [5, 6, 7, 8, 9].map((k) => ({ planet: low(PLANETS[k]), b: PLANETS[k], s: WHAT[k] })) },
        { t: 'teach', title: 'Then say what passes', text: `Now add the aspect. ${The(ps[0])} square ${thep(ps[1])}: ${low(talk(ps[0], ps[1], 2))} ${The(ps[0])} trine ${thep(ps[1])}: ${low(talk(ps[0], ps[1], 3))} The same two planets, and quite another story.`, marks: [amark(2, 'Push against'), amark(3, 'Flow together')] },
        asp.reads(r, ps[2], ps[3], ks[0]), asp.heard(r, ps[4], ps[5], ks[1]), asp.reads(r, ps[6], ps[7], ks[2]),
        { t: 'teach', title: 'The sky today', text: now.length ? `Here are the closest aspects in the sky today: ${now.join(', ')}. Everyone lives under these for a while.` : 'Today no two planets are in aspect, which is rare. Try again tomorrow.', fig: { glyphs: true, sky: { lon: me.sky.lon, show: ALL_10 }, lines } },
        asp.todaySays(r, me.sky), asp.today(r, me.sky), asp.heard(r, ps[8], ps[9], ks[3]), asp.reads(r, ps[0], ps[1], ks[4]), asp.ease(r),
      ];
    } },
  { id: 'a6-6', title: 'Quick hands, five aspects', kind: 'speed', about: 'Sixty seconds on the five aspects: their glyphs, their distances and what they do. Answer as many as you can.', speed: { secs: 60, signs: [], asp: true }, build: () => [] },
  { id: 'a6-7', title: 'Five aspects', kind: 'boss', about: 'Twelve questions on all five: glyphs, distances, what each does, how close counts, and aspects read as sentences. Nothing new.', lights: 'The web of lines, pinned with stars', asp: 3,
    build: (r, me) => {
      const ks = shuffle(ALL_5, r), ps = duos(r), s = shuffle(ALL_12, r);
      return [asp.ring(r, pick([1, 2, 3, 4], r), s[0]), ...shuffle([asp.name(r, ks[0]), asp.find(r, ks[1]), asp.apart(r, ks[2]), asp.does(r, ks[3]), asp.between(r, ks[4] || 2), asp.sign(r, pick([1, 2, 3, 4], r), s[1]), asp.counts(r), asp.stronger(r), asp.reads(r, ps[0], ps[1], ks[0]), asp.heard(r, ps[2], ps[3], ks[1])], r), asp.today(r, me.sky)];
    } },
];

// ---------- Unit 7: houses one to six ----------
/** A house: its theme, what it covers, how it reads after a planet, three things that belong in it, and what it shares with its sign. */
export interface House { title: string; about: string; area: string; events: string[]; like: string }
export const HOUSES: House[] = [
  { title: 'Self', about: 'You, your body and how you come across', area: 'your own self', events: ['A new haircut', 'A first impression', 'Walking into a room'], like: 'beginnings and the self' },
  { title: 'Money and worth', about: 'Money, belongings and what you value', area: 'what you earn and own', events: ['A pay rise', 'Saving for a bike', 'Selling old things'], like: 'what is solid and can be kept' },
  { title: 'Words and nearby', about: 'Talk, learning, siblings, neighbours and short trips', area: 'talk and learning', events: ['A chat with your sister', 'A note from a neighbour', 'A short train ride'], like: 'talk and quick wits' },
  { title: 'Home and roots', about: 'Home, family and where you come from', area: 'home and family', events: ['Moving house', 'A family supper', 'Painting the kitchen'], like: 'home and being looked after' },
  { title: 'Play and making', about: 'Play, romance, children and what you create', area: 'play and romance', events: ['A first date', 'Writing a song', 'A day at the fair'], like: 'joy and being seen' },
  { title: 'Work and health', about: 'Daily work, routines and health', area: 'daily work and health', events: ['A visit to the doctor', 'A new job rota', 'Walking the dog each morning'], like: 'care, order and being useful' },
  { title: 'Partners', about: 'Partners, close pairs and promises', area: 'close partnership', events: ['A wedding', 'Signing a contract', 'Finding a business partner'], like: 'fairness and meeting halfway' },
  { title: 'Sharing and change', about: 'Shared money, deep trust and endings', area: 'trust and shared money', events: ['Opening a joint bank account', 'Inheriting a ring', 'Trusting someone fully'], like: 'depth and change' },
  { title: 'Travel and study', about: 'Far travel, higher study and what you believe', area: 'travel and study', events: ['A trip abroad', 'Starting a degree', 'Asking what life is for'], like: 'far places and big ideas' },
  { title: 'Career and name', about: 'Career, ambition and your good name', area: 'career and public life', events: ['A promotion', 'Winning an award', 'A speech to a crowd'], like: 'goals and the long climb' },
  { title: 'Friends and groups', about: 'Friends, groups and hopes for the future', area: 'friends and groups', events: ['Joining a choir', 'A reunion of old friends', 'Marching for a cause'], like: 'friends and new ideas' },
  { title: 'Rest and secrets', about: 'Rest, time alone and what is hidden', area: 'rest and time alone', events: ['A quiet retreat', 'A strange dream', 'Keeping a secret'], like: 'dreams and letting go' },
];
/** Where each house puts things, to close a whole sentence. */
export const PLACE = ['in how you come across', 'with money and belongings', 'in talk and learning', 'at home and with family', 'in play and romance', 'at work and in daily life', 'with a close partner', 'in deep trust and shared money', 'on travels and in study', 'in your career and public life', 'among friends and groups', 'in rest and time alone'];
/** The Moon's own sentence begins "You feel at home", so the 4th house is put another way there. */
export const placeOf = (p: number, h: number) => (p === 1 && h === 3 ? 'with your family' : PLACE[h]);
/** A planet in a sign in a house, as one sentence. */
export const wholeOf = (p: number, s: number, h: number) => `${DOES[p]} ${HOW[m12(s)]}, ${placeOf(p, h)}.`;
export const ORD = ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th', '9th', '10th', '11th', '12th'];
const hn = (i: number) => `${ORD[i]} house`, FIRST_6H = [0, 1, 2, 3, 4, 5], LAST_6H = [6, 7, 8, 9, 10, 11];
/** How each planet's sentence begins when it is read in a house. */
export const LEAD = ['Your purpose shows in', 'Your feelings live in', 'Your thoughts turn to', 'Your love goes to', 'Your drive goes into', 'Your luck grows through', 'Your hard lessons come through', 'Sudden change comes to', 'Your dreams gather round', 'Your deepest change comes through'];
/** A planet in a house, as a sentence. */
export const inHouse = (p: number, h: number) => `${LEAD[p]} ${HOUSES[h].area}.`;
/** The house a degree falls in, given the twelve cusps. */
export const houseAt = (lon: number, cusps: number[]) => { for (let i = 0; i < 12; i++) { const span = (((cusps[(i + 1) % 12] - cusps[i]) % 360) + 360) % 360; if ((((lon - cusps[i]) % 360) + 360) % 360 < span) return i; } return 0; };
const besideH = (i: number, met: number[], r: Rng, n = 2) => shuffle((met.length > n ? met : FIRST_6H).filter((k) => k !== i), r).slice(0, n);
const hopt = (k: number): Opt => ({ label: cap(hn(k)) });
const wholeWhy = (p: number, s: number, h: number) => `${The(p)} is ${low(WHAT[p])}, ${signName(s)} is ${HOW[s]}, and the ${hn(h)} is ${low(HOUSES[h].title)}.`;
export const hs = {
  about(r: Rng, i: number, met = FIRST_6H): Ex { return { ...say(`What is the ${hn(i)} about?`, HOUSES[i].about, besideH(i, met, r).map((k) => HOUSES[k].about), `The ${hn(i)}: ${low(HOUSES[i].title)}. ${HOUSES[i].about}.`, r), hs: i } as Ex; },
  which(r: Rng, i: number, met = FIRST_6H): Ex { return { t: 'choice', ask: 'Which house holds this?', quote: `${HOUSES[i].about}.`, ...asOpts(hopt(i), besideH(i, met, r).map(hopt), r), why: `The ${hn(i)}: ${low(HOUSES[i].title)}.`, hs: i }; },
  event(r: Rng, i: number, met = FIRST_6H): Ex { const e = pick(HOUSES[i].events, r); return { t: 'choice', ask: 'Which house does this belong to?', quote: `${e}.`, ...asOpts(hopt(i), besideH(i, met, r).map(hopt), r), why: `${e}: the ${hn(i)}, ${low(HOUSES[i].title)}.`, hs: i }; },
  /** One slice of the ring is lit, with no numbers: which house is it? The wrong answers are its neighbours, so it must be counted. */
  lit(r: Rng, i: number): Ex { const near = i === 0 ? [1, 2] : i === 5 ? [3, 4] : i === 11 ? [9, 10] : [i - 1, i + 1]; return { t: 'choice', ask: 'Which house is lit?', ...asOpts(hopt(i), near.map(hopt), r), why: `Count anticlockwise from the left: this is the ${hn(i)}, ${low(HOUSES[i].title)}.`, fig: { houses: { hot: [i], nums: false, horizon: true } }, hs: i }; },
  nat(r: Rng, i: number): Ex { return { t: 'choice', ask: `Which sign has the flavour of the ${hn(i)}?`, ...asOpts(named(i), others(i, 2, r).map(named), r), why: `The ${hn(i)} matches ${signName(i)}, the ${ORD[i]} sign: both are about ${HOUSES[i].like}.`, hs: i }; },
  natHouse(r: Rng, i: number): Ex { return { t: 'choice', ask: `On the plain wheel, which house is ${signName(i)}?`, ...asOpts(hopt(i), besideH(i, FIRST_6H, r).map(hopt), r), why: `On the plain wheel Aries is the 1st house, so ${signName(i)}, the ${ORD[i]} sign, is the ${hn(i)}.`, fig: { glyphs: true, houses: { hot: [i] } }, hs: i }; },
  sort(r: Rng, a: number, b: number): Ex { return { t: 'sort', ask: 'Which house does each belong to?', bins: [{ label: cap(hn(a)), note: HOUSES[a].title }, { label: cap(hn(b)), note: HOUSES[b].title }], items: shuffle([...HOUSES[a].events.map((label) => ({ label, bin: 0 })), ...HOUSES[b].events.map((label) => ({ label, bin: 1 }))], r), why: `The ${hn(a)} is ${low(HOUSES[a].title)}. The ${hn(b)} is ${low(HOUSES[b].title)}.` }; },
  pairs(r: Rng, met = FIRST_6H): Ex { const four = shuffle(met.length >= 4 ? met : FIRST_6H, r).slice(0, 4); return { t: 'pairs', ask: 'Match each house to its theme', pairs: four.map((k) => ({ l: hopt(k), r: HOUSES[k].title })), why: four.map((k) => `${cap(hn(k))}: ${low(HOUSES[k].title)}`).join('. ') + '.' }; },
  // ---- how the houses are laid out ----
  count: (r: Rng): Ex => say('Which way are the houses counted?', 'Anticlockwise, from the left', ['Clockwise, from the top', 'Clockwise, from the left'], 'The 1st house begins on the left, and the count runs down and round, anticlockwise, as the signs do.', r, { fig: { houses: { hot: [0] } } }),
  starts: (r: Rng): Ex => say('Where does the 1st house begin?', 'At the rising sign, on the left', ['At the top of the wheel', 'At your Sun sign'], 'The 1st house begins in the east, on the left of the wheel, at the sign that was rising.', r),
  below: (r: Rng): Ex => say('Where on the wheel are houses 1 to 6?', 'Below the horizon, the lower half', ['Above the horizon, the upper half', 'On the left-hand half'], 'Houses 1 to 6 lie below the horizon line, out of sight: the private half of life.', r, { fig: { houses: { lit: FIRST_6H, horizon: true } } }),
  above: (r: Rng): Ex => say('Where on the wheel are houses 7 to 12?', 'Above the horizon, the upper half', ['Below the horizon, the lower half', 'On the right-hand half'], 'Houses 7 to 12 lie above the horizon line, in plain view: the half of life spent with others and out in the world.', r, { fig: { houses: { lit: LAST_6H, horizon: true } } }),
  top: (r: Rng): Ex => say('Which house begins at the very top of the wheel?', '10th house', ['1st house', '7th house'], 'The 10th house begins at the top, the most public place on the wheel. The 1st begins on the left, the 7th on the right and the 4th at the bottom.', r),
  still: (r: Rng): Ex => say('Through a day, which of them turns?', 'The signs turn, the houses stay still', ['The houses turn, the signs stay still', 'Neither moves'], 'The earth turns once a day, so each sign rises in the east in turn and passes through all twelve houses.', r),
  needs: (r: Rng): Ex => say('What do you need to know to find your own houses?', 'Your birth time and place', ['Your birthday alone', 'Your Sun sign'], 'The rising sign changes about every two hours, and differs from place to place, so the houses need a time and a place.', r),
  /** A rising sign sets the 1st house; count round to find the sign of another. The wheel is shown turned, with its numbers. */
  rising(r: Rng, s: number, h: number): Ex { const right = m12(s + h), wrong = [m12(s + h + 1), m12(s + h - 1)].filter((k) => k !== m12(s)); return { t: 'choice', ask: `${signName(s)} is rising. Which sign is the ${hn(h)}?`, ...asOpts(named(right), (wrong.length > 1 ? wrong : [...wrong, m12(s + h + 2)]).map(named), r), why: `Count on from ${signName(s)}, a sign to a house: the ${hn(h)} is ${signName(right)}.`, fig: { glyphs: true, houses: { spin: m12(s) * 30, hot: [h] } }, hs: h }; },
  hw: (r: Rng): Ex => { const [ask, right] = pick([['What does a planet’s house show?', 'Where in life it acts'], ['What does a planet’s sign show?', 'How it acts']], r); return say(ask, right, ['Where in life it acts', 'How it acts', 'How fast it moves'].filter((x) => x !== right), 'The planet is what acts, its sign is how, and its house is where.', r); },
  // ---- a planet in a house ----
  build(r: Rng, p: number, h: number, pool: number[] = ALL_10, met = FIRST_6H): Ex { return { t: 'build', houses: true, say: inHouse(p, h), planets: shuffle([p, ...besideP(p, pool, r)], r), signs: shuffle([h, ...besideH(h, met, r)], r), p, s: h, why: `${The(p)} is ${low(WHAT[p])}, and the ${hn(h)} is ${low(HOUSES[h].title)}.`, hs: h }; },
  reads(r: Rng, p: number, h: number, pool: number[] = ALL_10, met = FIRST_6H): Ex { return { t: 'choice', ask: 'What does this say?', htiles: [p, h], ...asOpts({ label: inHouse(p, h) }, [{ label: inHouse(p, besideH(h, met, r, 1)[0]) }, { label: inHouse(besideP(p, pool, r, 1)[0], h) }], r), why: `${The(p)} is ${low(WHAT[p])}, and the ${hn(h)} is ${low(HOUSES[h].title)}.`, hs: h }; },
  where(r: Rng, p: number, h: number, met = FIRST_6H): Ex { return { ...say(`${The(p)} is in the ${hn(h)}. Which part of life does it stir?`, HOUSES[h].title, besideH(h, met, r).map((k) => HOUSES[k].title), `The ${hn(h)}: ${low(HOUSES[h].title)}. ${inHouse(p, h)}`, r), hs: h } as Ex; },
  // ---- a planet in a sign in a house: the whole sentence ----
  whole(r: Rng, p: number, s: number, h: number): Ex { return { t: 'build', third: shuffle([h, ...besideH(h, ALL_12, r)], r), h, say: wholeOf(p, s, h), planets: shuffle([p, ...besideP(p, ALL_10, r)], r), signs: shuffle([s, ...others(s, 2, r)], r), p, s, why: wholeWhy(p, s, h), hs: h }; },
  /** Three tiles to be read: one wrong answer changes the sign, the other the house. */
  says(r: Rng, p: number, s: number, h: number): Ex { return { t: 'choice', ask: 'What does this say?', whole: [p, s, h], ...asOpts({ label: wholeOf(p, s, h) }, [{ label: wholeOf(p, others(s, 1, r)[0], h) }, { label: wholeOf(p, s, besideH(h, ALL_12, r, 1)[0]) }], r), why: wholeWhy(p, s, h), hs: h }; },
  /** One part of a whole sentence: which of the three tiles does it come from? */
  part(r: Rng, p: number, s: number, h: number, which: 0 | 1 | 2): Ex {
    const opts: Opt[] = [pname(p), named(s), hopt(h)], words = [DOES[p], HOW[s], placeOf(p, h)][which], role = ['The planet is what acts', 'The sign is how', 'The house is where'][which];
    return { t: 'choice', ask: `Which part gives “${low(words)}”?`, quote: wholeOf(p, s, h), ...asOpts(opts[which], opts.filter((_, k) => k !== which), r), why: `${role}: ${[The(p), signName(s), `the ${hn(h)}`][which]} gives “${low(words)}”.`, hs: h };
  },
};
/** One quick question on the houses that are given, never on the one asked about last. */
export function quickHouse(r: Rng, met: number[] = FIRST_6H, prev?: number): Ex {
  const i = pick(met.filter((k) => k !== prev), r), p = Math.floor(r() * 10);
  return pick([() => hs.about(r, i, met), () => hs.which(r, i, met), () => hs.event(r, i, met), () => hs.lit(r, i), () => hs.nat(r, i), () => hs.reads(r, p, i, ALL_10, met), () => hs.where(r, p, i, met)], r)();
}
const hmark = (i: number): Mark => ({ house: i, b: cap(hn(i)), s: HOUSES[i].title });
/** The lesson that teaches a pair of houses, the second of them the corner of the wheel if it is one. */
const pairOf = (id: string, a: number, textA: string, textB: string, extra: (r: Rng) => Ex[]): Lesson => {
  const b = a + 1, met = ALL_12.slice(0, b + 1);
  return { id, title: `Houses ${a + 1} and ${b + 1}`, kind: 'lesson', about: `${HOUSES[a].title}, and ${low(HOUSES[b].title)}: what each house covers, and the sign it takes after.`, lights: `The ${ORD[a]} and ${ORD[b]} houses`, house: a,
    build: (r) => [
      { t: 'teach', title: `The ${hn(a)}: ${low(HOUSES[a].title)}`, text: textA, fig: { glyphs: true, houses: { lit: met.slice(0, a), hot: [a], horizon: true } } },
      hs.about(r, a, met), a ? hs.event(r, a, met) : hs.lit(r, a), hs.nat(r, a),
      { t: 'teach', title: `The ${hn(b)}: ${low(HOUSES[b].title)}`, text: textB, fig: { glyphs: true, houses: { lit: met.slice(0, b), hot: [b], horizon: true } } },
      hs.about(r, b, met), hs.event(r, b, met),
      { t: 'teach', title: 'Side by side', text: `The ${hn(a)} is ${low(HOUSES[a].title)}: ${low(HOUSES[a].about)}. The ${hn(b)} is ${low(HOUSES[b].title)}: ${low(HOUSES[b].about)}.`, marks: [hmark(a), hmark(b)] },
      hs.sort(r, a, b), ...extra(r),
    ] };
};
const U7: Lesson[] = [
  { id: 'a7-1', title: 'The twelve houses', kind: 'lesson', about: 'What a house is, how the twelve are counted, the horizon line, and why they need a birth time.', lights: 'The ring of houses, numbered', house: -1,
    build: (r) => {
      const s = shuffle(ALL_12, r);
      return [
        { t: 'teach', title: 'Where it happens', text: 'A planet is what acts, and its sign is how. A house is where: the part of life it happens in, such as money, home or work. There are twelve houses, and each is a slice of the wheel.', fig: { glyphs: true, houses: {} } },
        { t: 'teach', title: 'Counted from the left', text: 'The 1st house begins on the left of the wheel, which is the east, where the sky meets the earth. From there the houses are counted anticlockwise, down and round, the same way as the signs.', fig: { houses: { hot: [0] } } },
        hs.count(r), hs.starts(r),
        { t: 'teach', title: 'The horizon', text: 'The line across the wheel is the horizon. Houses 1 to 6 lie below it, out of sight: the private half of life. Houses 7 to 12 lie above it, in view of the world.', fig: { houses: { lit: FIRST_6H, horizon: true } } },
        hs.below(r), hs.lit(r, 1 + Math.floor(r() * 5)),
        { t: 'teach', title: 'The signs turn, the houses stay', text: `The earth turns once a day, so every sign rises in the east in turn. The sign rising when you were born is your rising sign, and it sets your 1st house. Here ${signName(s[0])} is rising.`, fig: { glyphs: true, houses: { spin: s[0] * 30, hot: [0], horizon: true } } },
        hs.still(r), hs.rising(r, s[1], 1),
        { t: 'teach', title: 'One sign, one house', text: 'The simplest way to set the houses gives each a whole sign. The rising sign is the 1st house, the next sign is the 2nd, and so on round. That is why a chart needs a birth time and place.', fig: { glyphs: true, houses: { spin: s[2] * 30 } } },
        hs.rising(r, s[2], 2 + Math.floor(r() * 4)), hs.needs(r),
      ];
    } },
  pairOf('a7-2', 0, 'The 1st house is you: your body, your manner and the first impression you make. A planet here shows on the surface, for all to see. It takes after Aries, the first sign.', 'The 2nd house is what you have: your money, your belongings and what you think is worth having. It takes after Taurus, the sign of what is solid and can be kept.', (r) => [hs.nat(r, 1), hs.which(r, pick([0, 1], r), [0, 1])]),
  pairOf('a7-3', 2, 'The 3rd house is your near world: talk, letters, learning, brothers and sisters, neighbours and short trips. It takes after Gemini, the sign of quick wits.', 'The 4th house is home: your family, your roots and where you come from. It sits at the very bottom of the wheel, the most private place on it. It takes after Cancer.', (r) => [hs.lit(r, 3), hs.pairs(r, [0, 1, 2, 3])]),
  pairOf('a7-4', 4, 'The 5th house is play: fun, romance, children and whatever you make for the joy of it. It takes after Leo, the sign that loves to be seen.', 'The 6th house is the daily round: your work, your habits and your health. It is the last house below the horizon. It takes after Virgo, the sign of care and order.', (r) => [hs.pairs(r), hs.which(r, pick([0, 1, 2, 3], r))]),
  { id: 'a7-5', title: 'A planet in a house', kind: 'lesson', about: 'Reading a planet in a house as a sentence: what acts, and where. Then your own houses, if you have given a birth time.', lights: 'The horizon, marked at both ends', house: -1,
    build: (r, me) => {
      const ps = shuffle(ALL_10, r), h = shuffle(FIRST_6H, r), c = me.chart;
      const mine: Ex = c
        ? { t: 'teach', title: 'Your own houses', text: `Here is the wheel turned for you. ${signName(signAtLon(c.asc))} was rising, so your 1st house begins there. Your Sun is in your ${hn(houseAt(c.lon[0], c.cusps))} and your Moon in your ${hn(houseAt(c.lon[1], c.cusps))}.`, fig: { glyphs: true, houses: { spin: c.asc, cusps: c.cusps, horizon: true }, sky: { lon: c.lon, show: [0, 1] } } }
        : { t: 'teach', title: 'Your own houses', text: 'With a birth time and place, this wheel turns to your own rising sign and shows which house each of your planets is in. You can add them at any time under Your sky. It is optional.', fig: { glyphs: true, houses: { horizon: true } } };
      return [
        { t: 'teach', title: 'What, how and where', text: `Three things make a reading. The planet is what acts. Its sign is how. Its house is where. Venus is love. In the 2nd house: ${low(inHouse(3, 1))} In the 4th: ${low(inHouse(3, 3))}`, marks: [{ planet: 'venus', b: 'Planet', s: 'What' }, { glyph: 3, b: 'Sign', s: 'How' }, { house: 3, b: 'House', s: 'Where' }] },
        hs.hw(r), hs.reads(r, ps[0], h[0]), hs.build(r, ps[1], h[1]),
        { t: 'teach', title: 'The plain wheel', text: 'When no birth time is known, astrologers use the plain wheel: Aries is the 1st house, Taurus the 2nd, and so on. It shows the house in which each sign is most at home.', fig: { glyphs: true, houses: { lit: FIRST_6H, horizon: true } } },
        hs.natHouse(r, h[2]), hs.where(r, ps[2], h[3]), hs.build(r, ps[3], h[4]), hs.reads(r, ps[4], h[5]), hs.build(r, ps[5], h[0]),
        mine,
      ];
    } },
  { id: 'a7-6', title: 'Quick hands, six houses', kind: 'speed', about: 'Sixty seconds on houses one to six: what each covers, where it lies and the sign it takes after. Answer as many as you can.', speed: { secs: 60, signs: [], hs: true }, build: () => [] },
  { id: 'a7-7', title: 'Six houses', kind: 'boss', about: 'Twelve questions on houses one to six: their themes, their places on the wheel, and planets read in them. Nothing new.', lights: 'The lower half of the houses, edged in light', house: -1,
    build: (r) => {
      const h = shuffle(FIRST_6H, r), ps = shuffle(ALL_10, r), s = Math.floor(r() * 12);
      return [hs.rising(r, s, 1 + Math.floor(r() * 5)), ...shuffle([hs.about(r, h[0]), hs.which(r, h[1]), hs.event(r, h[2]), hs.event(r, h[3]), hs.nat(r, h[4]), hs.lit(r, h[5]), hs.pairs(r), hs.sort(r, h[0], h[3]), hs.reads(r, ps[0], h[1]), hs.where(r, ps[1], h[2])], r), hs.build(r, ps[2], h[4])];
    } },
];

// ---------- Unit 8: houses seven to twelve ----------
const U8: Lesson[] = [
  pairOf('a8-1', 6, 'Now above the horizon. The 7th house is the other person: a partner, a close pair, a promise made between two. It faces the 1st house, which is you. It takes after Libra.', 'The 8th house is what two people share: money held together, deep trust, and things that end so others can begin. It takes after Scorpio, the sign of depth.', (r) => [hs.above(r), hs.which(r, pick(FIRST_6H, r))]),
  pairOf('a8-2', 8, 'The 9th house is the far world: long travel, higher study and what you believe. The 3rd house, which faces it, is the near one. It takes after Sagittarius, the explorer.', 'The 10th house begins at the very top of the wheel, where everyone can see. It is your career, your ambition and the name you make. It takes after Capricorn, the climber.', (r) => [hs.top(r), hs.lit(r, pick([8, 9], r))]),
  pairOf('a8-3', 10, 'The 11th house is your people: friends, groups, and the hopes you share for the future. It takes after Aquarius, the sign of friends and new ideas.', 'The 12th house is the quiet one: rest, dreams, time alone and what is kept hidden. It comes last, just before the 1st begins again. It takes after Pisces.', (r) => [hs.pairs(r, LAST_6H), hs.lit(r, pick([10, 11], r))]),
  { id: 'a8-4', title: 'The whole sentence', kind: 'lesson', about: 'Planet, sign and house together, read as one sentence: what acts, how, and where.', lights: 'The upright line, marked at both ends', house: -2,
    build: (r, me) => {
      const ps = shuffle(ALL_10, r), ss = shuffle(ALL_12, r), h = shuffle(ALL_12, r), c = me.chart, at = (n: number) => [ps[n], ss[n], h[n]] as const;
      const mine: Ex = c
        ? { t: 'teach', title: 'Your own sentence', text: `Your Sun is in ${signName(signAtLon(c.lon[0]))}, in your ${hn(houseAt(c.lon[0], c.cusps))}. Read it the same way: ${low(wholeOf(0, signAtLon(c.lon[0]), houseAt(c.lon[0], c.cusps)))}`, fig: { glyphs: true, houses: { spin: c.asc, cusps: c.cusps, horizon: true, hot: [houseAt(c.lon[0], c.cusps)] }, sky: { lon: c.lon, show: [0] } } }
        : { t: 'teach', title: 'Your own sentences', text: 'Every planet in a birth chart can be read this way, ten sentences in all. With a birth time and place, Lumerian can find the houses for you. You can add them at any time under Your sky. It is optional.', fig: { glyphs: true, houses: { horizon: true } } };
      return [
        { t: 'teach', title: 'Three parts, one sentence', text: `The planet says what, the sign says how and the house says where. Put together, Venus in Cancer in the 4th house reads: ${low(wholeOf(3, 3, 3))}`, marks: [{ planet: 'venus', b: 'Venus', s: 'What' }, { glyph: 3, b: 'Cancer', s: 'How' }, { house: 3, b: '4th house', s: 'Where' }] },
        hs.part(r, ...at(0), 2), hs.says(r, ...at(1)), hs.whole(r, ...at(2)),
        { t: 'teach', title: 'Change one part', text: `Change one part and the rest stays the same. Move Venus in Cancer from the 4th house to the 10th and it reads: ${low(wholeOf(3, 3, 9))}`, marks: [{ planet: 'venus', b: 'Venus', s: 'Same' }, { glyph: 3, b: 'Cancer', s: 'Same' }, { house: 9, b: '10th house', s: 'New' }] },
        hs.whole(r, ...at(3)), hs.part(r, ...at(4), pick([0, 1] as const, r)), hs.says(r, ...at(5)), hs.whole(r, ...at(6)),
        mine,
      ];
    } },
  { id: 'a8-5', title: 'Quick hands, twelve houses', kind: 'speed', about: 'Sixty seconds on all twelve houses: what each covers, where it lies and the sign it takes after. Answer as many as you can.', speed: { secs: 60, signs: [], hs: 'all' }, build: () => [] },
  { id: 'a8-6', title: 'Twelve houses', kind: 'boss', about: 'Twelve questions on all the houses, and whole sentences read from planet, sign and house. Nothing new.', lights: 'All twelve houses, edged in light', house: -2,
    build: (r) => {
      const h = shuffle(LAST_6H, r), k = shuffle(FIRST_6H, r), ps = shuffle(ALL_10, r), s = shuffle(ALL_12, r);
      return [hs.rising(r, s[0], 6 + Math.floor(r() * 6)), ...shuffle([hs.about(r, h[0], ALL_12), hs.which(r, h[1], ALL_12), hs.event(r, h[2], ALL_12), hs.event(r, k[0], ALL_12), hs.nat(r, h[3]), hs.lit(r, h[4]), hs.pairs(r, ALL_12), hs.sort(r, k[1], h[5]), hs.says(r, ps[0], s[1], h[0]), hs.part(r, ps[1], s[2], h[1], 2)], r), hs.whole(r, ps[2], s[3], h[2])];
    } },
];

// ---------- Unit 9: the big three ----------
/** Each sign at heart (the Sun), what soothes it (the Moon), and how it seems at first (rising). */
export const HEART = ['brave', 'steady', 'curious', 'caring', 'proud', 'careful', 'fair', 'intense', 'free', 'ambitious', 'original', 'dreamy'];
export const SOOTHE = ['running it off', 'good food and quiet', 'talking it through', 'home and family', 'being praised', 'putting things in order', 'good company', 'one person to trust', 'open air and travel', 'hard work and a goal', 'room to think', 'music and daydreams'];
export const SEEM = ['quick and direct', 'calm and solid', 'chatty and bright', 'shy and kind', 'bold and sunny', 'neat and modest', 'charming and polite', 'private and watchful', 'cheerful and open', 'serious and capable', 'friendly but cool', 'soft and distant'];
/** The three together, as one sentence. */
export const portrait = (s: number, m: number, a: number) => `${cap(HEART[m12(s)])} at heart, soothed by ${SOOTHE[m12(m)]}, ${SEEM[m12(a)]} at first sight.`;
const threeOf = (s: number, m: number, a: number) => `${signName(s)} Sun, ${signName(m)} Moon, ${signName(a)} rising`;
/** The planet that rules a chart: the modern ruler of the rising sign. */
export const chartRuler = (s: number) => PLANETS.indexOf(lore(m12(s)).ruler);
const THREE = ['Sun sign', 'Moon sign', 'Rising sign'], ROLE = ['Who you are at heart', 'What you feel and need', 'How you come across at first'], STAYS = ['About a month', 'About two and a half days', 'About two hours'];
const threeMarks = (b: string[], s: string[]): Mark[] => [{ planet: 'sun', b: b[0], s: s[0] }, { planet: 'moon', b: b[1], s: s[1] }, { d: RISE_D, b: b[2], s: s[2] }];
/** Signs that cannot be mistaken for one on a chart: neither it nor its neighbours, since a planet may stand close to an edge. */
const farFrom = (i: number, r: Rng) => others(i, 2, r, [m12(i + 1), m12(i - 1)]);
const besideW = (i: number, list: string[], r: Rng) => others(i, 2, r).map((k) => cap(list[k]));
export const big = {
  role(r: Rng, k: number): Ex { return say(`Which of the three is ${low(ROLE[k])}?`, THREE[k], THREE.filter((_, n) => n !== k), `The ${low(THREE[k])}: ${low(ROLE[k])}.`, r); },
  means(r: Rng, k: number): Ex { return say(`What does the ${low(THREE[k])} show?`, ROLE[k], ROLE.filter((_, n) => n !== k), `The ${low(THREE[k])}: ${low(ROLE[k])}.`, r); },
  stays(r: Rng, k: number): Ex { return say(['How long does the Sun stay in one sign?', 'How long does the Moon stay in one sign?', 'How long does one sign go on rising?'][k], STAYS[k], STAYS.filter((_, n) => n !== k), ['The Sun takes a year to go round, so it spends about a month in each sign.', 'The Moon goes round in about 27 days, so it spends about two and a half days in each sign.', 'The earth turns once a day, so all twelve signs rise in 24 hours, about two hours each.'][k], r); },
  time: (r: Rng): Ex => say('Which of the three always needs a birth time?', THREE[2], [THREE[0], THREE[1]], 'The rising sign changes about every two hours. The date alone nearly always gives the Sun sign, and often the Moon sign.', r),
  heart(r: Rng, s: number): Ex { return { ...say(`The Sun is in ${signName(s)}. What are they like at heart?`, cap(HEART[s]), besideW(s, HEART, r), `${signName(s)} Sun: ${HEART[s]} at heart.`, r), sg: s } as Ex; },
  need(r: Rng, s: number): Ex { return { ...say(`The Moon is in ${signName(s)}. What soothes them?`, cap(SOOTHE[s]), besideW(s, SOOTHE, r), `${signName(s)} Moon: soothed by ${SOOTHE[s]}.`, r), sg: s } as Ex; },
  seems(r: Rng, s: number): Ex { return { ...say(`${signName(s)} is rising. How do they seem at first?`, cap(SEEM[s]), besideW(s, SEEM, r), `${signName(s)} rising: ${SEEM[s]} at first sight.`, r), sg: s } as Ex; },
  /** The same the other way: words, and the sign they belong to. */
  whichSun(r: Rng, s: number): Ex { return { t: 'choice', ask: 'Which Sun sign is this?', quote: `${cap(HEART[s])} at heart.`, ...asOpts(named(s), others(s, 2, r).map(named), r), why: `${signName(s)} Sun: ${HEART[s]} at heart.`, sg: s }; },
  whichMoon(r: Rng, s: number): Ex { return { t: 'choice', ask: 'Which Moon sign is this?', quote: `Soothed by ${SOOTHE[s]}.`, ...asOpts(named(s), others(s, 2, r).map(named), r), why: `${signName(s)} Moon: soothed by ${SOOTHE[s]}.`, sg: s }; },
  whichRise(r: Rng, s: number): Ex { return { t: 'choice', ask: 'Which sign is rising?', quote: `${cap(SEEM[s])} at first sight.`, ...asOpts(named(s), others(s, 2, r).map(named), r), why: `${signName(s)} rising: ${SEEM[s]} at first sight.`, sg: s }; },
  // ---- read from a chart ----
  find(r: Rng, c: Natal, p: number): Ex { const s = signAtLon(c.lon[p]); return { t: 'choice', ask: `In this chart, which sign is ${thep(p)} in?`, ...asOpts(named(s), farFrom(s, r).map(named), r), why: `${The(p)} stands in ${signName(s)}. Follow its line out to the ring of signs.`, fig: chartFig(c, [p]), sg: s }; },
  rises(r: Rng, c: Natal): Ex { const s = signAtLon(c.asc); return { t: 'choice', ask: 'In this chart, which sign is rising?', ...asOpts(named(s), farFrom(s, r).map(named), r), why: `Look to the left end of the horizon line. ${signName(s)} is there, so ${signName(s)} is rising.`, fig: chartFig(c, []), sg: s }; },
  houseIn(r: Rng, c: Natal, p: number): Ex { const h = houseAt(c.lon[p], c.cusps); return { t: 'choice', ask: `In this chart, which house is ${thep(p)} in?`, ...asOpts(hopt(h), farFrom(h, r).map(hopt), r), why: `${The(p)} is in the ${hn(h)}: ${low(HOUSES[h].title)}.`, fig: chartFig(c, [p]), hs: h }; },
  // ---- the planet that rules the chart ----
  ruler(r: Rng, s: number): Ex { const p = chartRuler(s), old = lore(s).classic; return { t: 'choice', ask: `${signName(s)} is rising. Which planet rules the chart?`, ...asOpts(pname(p), besideP(p, ALL_10.filter((k) => PLANETS[k] !== old), r).map(pname), r), why: `${The(p)} rules ${signName(s)}, so it rules the whole chart.${old ? ` ${old} is its older ruler.` : ''}`, pl: p }; },
  lead(r: Rng, p: number, h: number): Ex { return { ...say(`${The(p)} rules the chart, from the ${hn(h)}. Where does life lead?`, HOUSES[h].title, besideH(h, ALL_12, r).map((k) => HOUSES[k].title), `The ${hn(h)} is ${low(HOUSES[h].title)}, and the chart ruler draws life that way.`, r), hs: h } as Ex; },
  pairs(r: Rng): Ex { const four: number[] = []; for (const s of shuffle(ALL_12, r)) if (four.length < 4 && !four.some((q) => chartRuler(q) === chartRuler(s) || lore(q).classic === lore(s).ruler || lore(s).classic === lore(q).ruler)) four.push(s); return { t: 'pairs', ask: 'Match each rising sign to its chart ruler', pairs: four.map((s) => ({ l: named(s), r: PLANETS[chartRuler(s)] })), why: four.map((s) => `${signName(s)}: ${PLANETS[chartRuler(s)]}`).join('. ') + '.' }; },
  // ---- all three together ----
  part(r: Rng, s: number, m: number, a: number, k: number): Ex { const opts = [`Sun in ${signName(s)}`, `Moon in ${signName(m)}`, `${signName(a)} rising`], words = [`${HEART[s]} at heart`, `soothed by ${SOOTHE[m]}`, `${SEEM[a]} at first sight`][k]; return { t: 'choice', ask: `Which part gives “${words}”?`, quote: portrait(s, m, a), ...asOpts({ label: opts[k] }, opts.filter((_, n) => n !== k).map((label) => ({ label })), r), why: `${opts[k]}: ${low(ROLE[k])}.`, sg: [s, m, a][k] }; },
  /** Whose words are these? One wrong answer has the Sun and Moon signs changed about, the other a different sign rising. */
  whose(r: Rng, s: number, m: number, a: number): Ex { return { ...say('Whose big three is this?', threeOf(s, m, a), [threeOf(m, s, a), threeOf(s, m, others(a, 1, r, [s, m])[0])], `${signName(s)} is ${HEART[s]} at heart, ${signName(m)} is soothed by ${SOOTHE[m]}, and ${signName(a)} seems ${SEEM[a]}.`, r), quote: portrait(s, m, a) } as Ex; },
  build(r: Rng, s: number, m: number, a: number): Ex { const row = (i: number) => shuffle([i, ...others(i, 2, r)], r); return { t: 'build', three: true, say: portrait(s, m, a), planets: row(s), signs: row(m), third: row(a), p: s, s: m, h: a, why: `${signName(s)} is ${HEART[s]} at heart, ${signName(m)} is soothed by ${SOOTHE[m]}, and ${signName(a)} seems ${SEEM[a]}.` }; },
};
/** A birth chart as a figure: turned to its rising sign, with the horizon, its houses and some of its planets. */
const chartFig = (c: Natal, show: number[]): Fig => ({ glyphs: true, houses: { spin: c.asc, cusps: c.cusps, horizon: true }, sky: show.length ? { lon: c.lon, show } : undefined });
/** The chart a lesson reads: the learner's own if a birth time is saved, and otherwise that of someone born today. */
export const readFrom = (me: Me): { c: Natal; own: boolean } => (me.chart ? { c: me.chart, own: true } : { c: me.day ?? { asc: 15, cusps: ALL_12.map((i) => m12(i) * 30 + 15), lon: me.sky.lon }, own: false });
const WHOSE = 'This is the chart of someone born today in London, at this hour.';
const U9: Lesson[] = [
  { id: 'a9-1', title: 'Your Sun', kind: 'lesson', about: 'The first of the big three: what the Sun sign says, how long it lasts, and how to find it on a chart.', lights: 'Your Sun sign, at the centre', three: 0,
    build: (r, me) => {
      const { c, own } = readFrom(me), s = signAtLon(c.lon[0]), h = houseAt(c.lon[0], c.cusps), q = shuffle(ALL_12, r);
      const mine: Ex[] = !own && me.sun != null ? [{ t: 'teach', title: 'Your own Sun', text: `Your Sun is in ${signName(me.sun)}: ${HEART[me.sun]} at heart. With a birth time and place, Lumerian can find your Moon and rising sign too. You can add them at any time under Your sky. It is optional.`, marks: [{ glyph: me.sun, b: signName(me.sun), s: `${cap(HEART[me.sun])} at heart` }] }] : [];
      return [
        { t: 'teach', title: 'The big three', text: 'A chart holds ten planets, but three things are read first: the Sun, the Moon and the rising sign. Together they are called the big three. They say who you are, what you need, and how you seem.', marks: threeMarks(['Sun', 'Moon', 'Rising'], ['Who you are', 'What you need', 'How you seem']) },
        big.means(r, 0),
        { t: 'teach', title: 'Who you are at heart', text: `The Sun is what lights you up. Its sign says who you are at heart. It is the sign most people know, because a birthday is nearly always enough to find it. A ${signName(q[0])} Sun is ${HEART[q[0]]} at heart.`, orb: 0 },
        big.stays(r, 0), big.heart(r, q[1]), big.whichSun(r, q[2]),
        { t: 'teach', title: own ? 'Your Sun on the wheel' : 'A Sun on the wheel', text: `${own ? 'This is your own chart.' : WHOSE} The line from the Sun runs out through its house to its sign.`, fig: chartFig(c, [0]) },
        big.find(r, c, 0), big.houseIn(r, c, 0), hs.says(r, 0, s, h), ...mine,
      ];
    } },
  { id: 'a9-2', title: 'Your Moon', kind: 'lesson', about: 'The second of the big three: feelings, needs and what brings comfort. Then the Moon on a chart.', lights: 'Your Moon sign, at the centre', three: 1,
    build: (r, me) => {
      const { c, own } = readFrom(me), s = signAtLon(c.lon[1]), h = houseAt(c.lon[1], c.cusps), q = shuffle(ALL_12, r);
      return [
        { t: 'teach', title: 'What you feel and need', text: `The Moon sign is the private side: your moods, your habits and what makes you feel safe. Close friends see it more than strangers do. A ${signName(q[0])} Moon is soothed by ${SOOTHE[q[0]]}.`, orb: 1 },
        big.means(r, 1), big.need(r, q[1]), big.whichMoon(r, q[2]),
        { t: 'teach', title: 'It moves quickly', text: 'The Moon changes sign about every two and a half days. So two people born in the same week, with the same Sun sign, can have quite different Moons. On days when it changes sign, a birth time is needed to be sure.', marks: threeMarks(['Sun', 'Moon', 'Rising'], ['A month', 'Two or three days', 'Two hours']).slice(0, 2) },
        big.stays(r, 1),
        { t: 'teach', title: own ? 'Your Moon on the wheel' : 'A Moon on the wheel', text: `${own ? 'This is your own chart, with your Sun and Moon.' : `${WHOSE} It shows the Sun and the Moon.`} Read the Moon as you read the Sun: first its sign, then its house.`, fig: chartFig(c, [0, 1]) },
        big.find(r, c, 1), big.houseIn(r, c, 1), hs.whole(r, 1, s, h),
      ];
    } },
  { id: 'a9-3', title: 'Your rising sign', kind: 'lesson', about: 'The third of the big three: the sign coming up in the east at birth, and the first impression it gives.', lights: 'Your rising sign, at the centre', three: 2,
    build: (r, me) => {
      const { c, own } = readFrom(me), s = signAtLon(c.asc), q = shuffle(ALL_12, r);
      return [
        { t: 'teach', title: 'The sign in the east', text: 'The rising sign was coming up over the eastern horizon at the moment of birth. On the wheel it is always at the left end of the horizon line, where the 1st house begins. It is also called the Ascendant.', fig: { glyphs: true, houses: { spin: q[0] * 30 + 4, horizon: true, hot: [0] } } },
        big.stays(r, 2), big.time(r),
        { t: 'teach', title: 'At first sight', text: `The rising sign is your front door: how you greet the world, and what people notice before they know you. With ${signName(q[1])} rising, someone seems ${SEEM[q[1]]} at first.`, marks: threeMarks(['Sun', 'Moon', 'Rising'], ['At heart', 'In private', 'At first sight']) },
        big.means(r, 2), big.seems(r, q[2]), big.whichRise(r, q[3]),
        { t: 'teach', title: own ? 'Your rising sign' : 'Someone born today', text: own ? `This is your own chart. ${signName(s)} was rising, so people may find you ${SEEM[s]} at first.` : `${WHOSE} A few hours from now, another sign will be rising there.`, fig: chartFig(c, []) },
        ...(own ? [hs.starts(r)] : [big.rises(r, c)]), big.role(r, pick([0, 1, 2], r)),
      ];
    } },
  { id: 'a9-4', title: 'The planet that rules your chart', kind: 'lesson', about: 'The ruler of the rising sign speaks for the whole chart. How to name it, and what its house says.', lights: 'The ring round the centre, for your chart ruler', three: 3,
    build: (r, me) => {
      const { c, own } = readFrom(me), s = signAtLon(c.asc), p = chartRuler(s), h = houseAt(c.lon[p], c.cusps), q = shuffle(ALL_12.filter((k) => k !== s), r), ps = shuffle(ALL_10.filter((k) => k !== p), r), old = lore(s).classic;
      return [
        { t: 'teach', title: 'One planet in charge', text: 'Every sign has a ruling planet. The one that rules the rising sign is called the chart ruler, and it speaks for the whole chart. If Taurus is rising, Venus rules the chart, so love and pleasure matter all the way through.', marks: [{ glyph: 1, b: 'Taurus', s: 'Rising' }, { planet: 'venus', b: 'Venus', s: 'Chart ruler' }] },
        big.ruler(r, q[0]), big.ruler(r, q[1]), big.pairs(r),
        { t: 'teach', title: 'See where it lives', text: 'Then look for the house the chart ruler is in. Much of life leads that way. With Venus ruling from the 9th house, it leads to travel and study. Scorpio, Aquarius and Pisces have an older ruler too, and many astrologers look at both.', marks: [{ planet: 'venus', b: 'Venus', s: 'Chart ruler' }, { house: 8, b: '9th house', s: 'Where it leads' }] },
        big.lead(r, ps[0], q[2]), big.lead(r, ps[1], q[3]),
        { t: 'teach', title: own ? 'Your chart ruler' : 'Find the ruler', text: own ? `This is your own chart. ${signName(s)} was rising, so your chart ruler is ${thep(p)}.${old ? ` ${old} is the older ruler.` : ''}` : `${WHOSE} ${signName(s)} is rising, so the chart ruler is ${thep(p)}.${old ? ` ${old} is the older ruler.` : ''}`, fig: chartFig(c, [p]) },
        big.houseIn(r, c, p), big.lead(r, p, h),
      ];
    } },
  { id: 'a9-5', title: 'All three together', kind: 'lesson', about: 'Sun, Moon and rising sign read in one breath: at heart, in private, and at first sight.', lights: 'The three, joined in a triangle', three: -1,
    build: (r, me) => {
      const { c, own } = readFrom(me), q = shuffle(ALL_12, r), w = shuffle(ALL_12, r), k = shuffle([0, 1, 2], r), mine = [signAtLon(c.lon[0]), signAtLon(c.lon[1]), signAtLon(c.asc)] as const;
      return [
        { t: 'teach', title: 'Read in one breath', text: `Put the three in order: at heart, in private, at first sight. Leo Sun, Virgo Moon, Libra rising reads: ${low(portrait(4, 5, 6))}`, marks: [{ glyph: 4, b: 'Leo', s: 'Sun' }, { glyph: 5, b: 'Virgo', s: 'Moon' }, { glyph: 6, b: 'Libra', s: 'Rising' }] },
        big.part(r, q[0], q[1], q[2], k[0]), big.whose(r, q[3], q[4], q[5]), big.build(r, q[6], q[7], q[8]),
        { t: 'teach', title: 'Each in its place', text: `The place matters as much as the sign. Change two about and you have someone else. Virgo Sun, Leo Moon, Libra rising reads: ${low(portrait(5, 4, 6))}`, marks: [{ glyph: 5, b: 'Virgo', s: 'Sun' }, { glyph: 4, b: 'Leo', s: 'Moon' }, { glyph: 6, b: 'Libra', s: 'Rising' }] },
        big.whose(r, w[0], w[1], w[2]), big.part(r, w[3], w[4], w[5], k[1]), big.build(r, w[6], w[7], w[8]), big.role(r, k[2]),
        { t: 'teach', title: own ? 'Your big three' : 'Someone born today', text: `${own ? '' : 'In London, at this hour: '}${threeOf(...mine)}. ${portrait(...mine)}${own ? '' : ' With a birth time and place, you can read your own. It is optional.'}`, marks: [{ glyph: mine[0], b: signName(mine[0]), s: 'Sun' }, { glyph: mine[1], b: signName(mine[1]), s: 'Moon' }, { glyph: mine[2], b: signName(mine[2]), s: 'Rising' }] },
      ];
    } },
  { id: 'a9-6', title: 'The big three', kind: 'boss', about: 'Twelve questions on the Sun, the Moon, the rising sign and the planet that rules a chart. Nothing new.', lights: 'You, at the centre, in full light', three: -1,
    build: (r) => {
      const q = shuffle(ALL_12, r), w = shuffle(ALL_12, r), k = shuffle([0, 1, 2], r);
      return [big.role(r, k[0]), ...shuffle([big.means(r, k[1]), big.stays(r, k[2]), big.time(r), big.heart(r, q[0]), big.need(r, q[1]), big.whichRise(r, q[2]), big.ruler(r, q[3]), big.lead(r, chartRuler(q[4]), q[5]), big.part(r, w[0], w[1], w[2], k[0]), big.whose(r, w[3], w[4], w[5])], r), big.build(r, w[6], w[7], w[8])];
    } },
];

// ---------- Unit 10: your whole chart ----------
/** The order a chart is read in: each step's name, a short name for a tile, and the question it answers. */
export const STEPS: { name: string; short: string; ask: string }[] = [
  { name: 'The big three', short: 'Big three', ask: 'Who is this?' },
  { name: 'The chart ruler', short: 'Ruler', ask: 'What leads the way?' },
  { name: 'The busiest place', short: 'Busiest', ask: 'Where is life loudest?' },
  { name: 'The strongest line', short: 'Line', ask: 'Which two parts talk the most?' },
  { name: 'The story', short: 'Story', ask: 'What keeps coming up?' },
];
/** The fullest houses in a chart: those with the most planets, if any has three or more. `clear` when one leads alone, and none of its planets is so near the edge that the eye could put it next door. */
export function busiest(c: Natal): { houses: number[]; who: number[]; clear: boolean } {
  const by = ALL_12.map((h) => ALL_10.filter((k) => houseAt(c.lon[k], c.cusps) === h)), top = Math.max(...by.map((x) => x.length));
  if (top < 3) return { houses: [], who: [], clear: false };
  const houses = ALL_12.filter((h) => by[h].length === top); const edge = (k: number) => Math.min(...c.cusps.map((q) => Math.abs(((c.lon[k] - q + 540) % 360) - 180)));
  return { houses, who: by[houses[0]], clear: houses.length === 1 && by[houses[0]].every((k) => edge(k) > 1.5) };
}
/** The sign that holds the most planets, and which they are. The first round the wheel is taken if two are level. */
export function fullSign(lon: number[], from: number[] = ALL_10): { sign: number; who: number[] } { const by = ALL_12.map((s) => from.filter((k) => signAtLon(lon[k]) === s)), top = Math.max(...by.map((x) => x.length)), sign = by.findIndex((x) => x.length === top); return { sign, who: by[sign] }; }
/** The element that holds most planets, if it holds at least five and leads by two. */
export function leadEl(lon: number[], from: number[] = ALL_10): { el: Element; n: number } | null { const n = ELS.map((e) => from.filter((k) => elOf(signAtLon(lon[k])) === e).length), top = Math.max(...n), k = n.indexOf(top); return top >= 5 && n.every((x, i) => i === k || x <= top - 2) ? { el: ELS[k], n: top } : null; }
/** The strongest line in a chart: the closest aspect that has at least one of the five quick planets in it. Those between slow planets alone last for months or years, and belong to everyone born in that time. */
export const strongest = (lon: number[], from: number[] = ALL_10) => aspectsOf({ lon, retro: [] }).find((x) => x.p < 5 && from.includes(x.p) && from.includes(x.q)) ?? null;
const NUM = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'];
const joined = (p: number, q: number, k: number) => `${The(p)} is ${ADJ[k]} ${thep(q)}`;
/** A made-up chart with a crowd of four in one house, and the other six planets each alone and well away from it. The Sun, Mercury and Venus are always together in the sky, so they are of the crowd. */
export function crowdChart(r: Rng, h = Math.floor(r() * 12)): Natal {
  const asc = Math.floor(r() * 12) * 30 + 6 + Math.floor(r() * 19), cusps = ALL_12.map((i) => (asc + i * 30) % 360), slow = 5 + Math.floor(r() * 5), four = shuffle([0, 2, 3, slow], r), lon = Array.from({ length: 10 }, () => 0);
  four.forEach((k, n) => { lon[k] = (cusps[h] + 4 + n * 7) % 360; });
  const free = shuffle([2, 3, 4, 5, 6, 7, 8, 9, 10], r).map((d) => m12(h + d)); ALL_10.filter((k) => !four.includes(k)).forEach((k, n) => { lon[k] = (cusps[free[n]] + 9 + Math.floor(r() * 12)) % 360; });
  return { asc, cusps, lon };
}
/** Three famous moments, each with its real chart by the Placidus houses: worked out once by the calculator, which a test holds them to. */
export interface Moment { name: string; date: string; time: string; lat: number; lon: number; utc: string; meet: string; story: string; chart: Natal }
export const MOMENTS: Moment[] = [
  { name: 'The first Moon landing', date: '1969-07-20', time: '15:17', lat: 29.55, lon: -95.09, utc: '1969-07-20T20:17:00Z',
    meet: 'On 20 July 1969, two people landed on the Moon. This is the sky at that minute, seen from Mission Control in Houston, Texas. Read it as you would read a person’s chart.',
    story: 'The Sun is in the 9th house, of far travel. The crowd is in the 11th, of hopes that many share. The ruler is in the 10th, where everyone can see. Far travel, shared hopes, the whole world watching: the parts tell one story.',
    chart: { asc: 229.65, cusps: [229.65, 259.25, 291.5, 325.32, 357.57, 25.67, 49.65, 79.25, 111.5, 145.32, 177.57, 205.67], lon: [117.91, 187.87, 115.84, 75.04, 242.77, 180.75, 38.1, 180.69, 236.02, 173.01] } },
  { name: 'The first aeroplane flight', date: '1903-12-17', time: '10:35', lat: 36.02, lon: -75.67, utc: '1903-12-17T15:35:00Z',
    meet: 'On 17 December 1903, at 10:35 in the morning, Orville Wright flew for twelve seconds. This is the sky at that minute over the dunes near Kitty Hawk, North Carolina. Read it as you would read a person’s chart.',
    story: 'The Sun, the Moon and Uranus stand together in Sagittarius, the explorer, in the 10th house, where names are made. Uranus rules the chart, and it is the planet of sudden change. Something new, reaching far, that made a name: one story.',
    chart: { asc: 319.54, cusps: [319.54, 4.37, 39.19, 65.1, 87.29, 110.16, 139.54, 184.37, 219.19, 245.1, 267.29, 290.16], lon: [264.53, 250.21, 278.73, 218.83, 304.09, 345.78, 306.5, 265.73, 94.83, 79.6] } },
  { name: 'The top of Everest', date: '1953-05-29', time: '11:30', lat: 27.99, lon: 86.93, utc: '1953-05-29T06:00:00Z',
    meet: 'On 29 May 1953, at about 11:30 in the morning, Tenzing Norgay and Edmund Hillary became the first to stand on top of Mount Everest. This is the sky above them. Read it as you would read a person’s chart.',
    story: 'The Sun, Mercury and Mars crowd into the 10th house, the highest place on the wheel, and Mercury rules the whole chart from there. The 10th is the house of goals and the long climb. Every step of the reading points up: one story.',
    chart: { asc: 156.54, cusps: [156.54, 183.21, 213.35, 245.33, 277.16, 307.75, 336.54, 3.21, 33.35, 65.33, 97.16, 127.75], lon: [67.57, 254.19, 73.32, 24.66, 79.28, 64.6, 201.08, 106.3, 201.41, 140.96] } },
];
const smark = (k: number, s: string): Mark => ({ n: k + 1, b: STEPS[k].short, s });
export const full = {
  // ---- the busiest place ----
  loud(r: Rng, h: number, n = 3 + Math.floor(r() * 3)): Ex { return { ...say(`${NUM[n]} planets stand in the ${hn(h)}. Which part of life is loud?`, HOUSES[h].title, besideH(h, ALL_12, r).map((k) => HOUSES[k].title), `The ${hn(h)} is ${low(HOUSES[h].title)}, so much of life gathers there.`, r), hs: h } as Ex; },
  empty: (r: Rng): Ex => say('A house has no planets in it. What does that mean?', 'That part of life runs quietly', ['That part of life is missing', 'The chart is wrong'], 'There are twelve houses and only ten planets, so every chart has empty ones. Life still happens there, with less noise.', r),
  crowd: (r: Rng): Ex => say('What is a group of three or more planets in one sign or house called?', 'A stellium', ['An ascendant', 'A chart ruler'], 'Three or more together are a stellium. It makes that part of the chart loud.', r),
  /** Which house is fullest, counted on the wheel. The wrong answers are well away from it. */
  busy(r: Rng, c: Natal): Ex { const h = busiest(c).houses[0], n = busiest(c).who.length, by = (k: number) => ALL_10.filter((p) => houseAt(c.lon[p], c.cusps) === k).length, wrong = shuffle(ALL_12.filter((k) => ![h, m12(h + 1), m12(h - 1)].includes(k) && by(k) <= n - 2), r).sort((a, b) => by(b) - by(a)).slice(0, 2); return { t: 'choice', ask: 'In this chart, which house is the busiest?', ...asOpts(hopt(h), wrong.map(hopt), r), why: `${NUM[n]} planets are in the ${hn(h)}: ${low(HOUSES[h].title)}.`, fig: chartFig(c, ALL_10), hs: h }; },
  /** Four planets and their signs: which element leads? Three share one, the fourth has another. */
  leads(r: Rng, e = Math.floor(r() * 4)): Ex {
    const mine = shuffle(ALL_12.filter((k) => ELS.indexOf(elOf(k)) === e), r), odd = shuffle(ALL_12.filter((k) => ELS.indexOf(elOf(k)) !== e), r)[0], ps = shuffle([1, 4, 5, 6], r), list = shuffle([[ps[0], mine[0]], [ps[1], mine[1]], [ps[2], mine[2]], [ps[3], odd]], r);
    return { t: 'choice', ask: 'Which element leads here?', quote: `${list.map(([p, s]) => `${PLANETS[p]} in ${signName(s)}`).join(', ')}.`, opts: EL_OPTS, a: e, why: `${list3(mine.map(signName))} are all ${low(ELS[e])} signs, so ${low(ELS[e])} leads.` };
  },
  mood(r: Rng, e = Math.floor(r() * 4)): Ex { return say(`Six of the ten planets are in ${low(ELS[e])} signs. What is the chart like?`, MOOD[ELS[e]], shuffle(ELS.filter((_, k) => k !== e), r).slice(0, 2).map((x) => MOOD[x]), `${ELS[e]} leads, so the chart is ${low(MOOD[ELS[e]])}.`, r); },
  // ---- the strongest line ----
  /** Three lines and how close each is. The right one is the closest that has a quick planet in it; now and then a slow pair is closer still. */
  loudest(r: Rng, trap = r() < 0.5): Ex {
    const q = shuffle([0, 1, 4], r), s = shuffle([5, 6, 7, 8, 9], r), off = trap ? [1, 0, 4] : [1, 3, 5], ks = shuffle([1, 2, 3, 4], r), pair = (a: number, b: number, k: number) => ({ a: Math.min(a, b), b: Math.max(a, b), k });
    const rows = [pair(q[0], s[0], ks[0]), trap ? pair(...(shuffle([[7, 8], [8, 9], [7, 9]] as [number, number][], r)[0]), ks[1]) : pair(q[1], s[1], ks[1]), pair(q[2], s[2], ks[2])], o = (n: number): Opt => ({ label: `${PLANETS[rows[n].a]} ${ADJ[rows[n].k]} ${PLANETS[rows[n].b]}, ${off[n] ? `${off[n]} ${off[n] === 1 ? 'degree' : 'degrees'} off` : 'exact'}` });
    return { t: 'choice', ask: 'Which line matters most in this person’s chart?', ...asOpts(o(0), [o(1), o(2)], r), why: trap ? `${PLANETS[rows[1].a]} and ${PLANETS[rows[1].b]} are closer, but both are slow, so everyone born around then shares that line.` : 'The closest line is the strongest, and it has a quick planet in it.' };
  },
  shared(r: Rng): Ex { const [a, b] = pick([[7, 8], [8, 9], [7, 9]], r), q = shuffle([0, 1, 4], r), s = shuffle([5, 6, 7], r); return say('Which line does everyone your age have in their chart?', `${PLANETS[a]} with ${PLANETS[b]}`, [`${PLANETS[q[0]]} with ${PLANETS[s[0]]}`, `${PLANETS[q[1]]} with ${PLANETS[s[1]]}`], `${PLANETS[a]} and ${PLANETS[b]} move so slowly that a line between them lasts for years.`, r); },
  /** One line on a chart: which aspect is it? Told by how far apart its ends are. */
  kind(r: Rng, c: Natal, p: number, q: number, k: number): Ex { return { t: 'choice', ask: `In this chart, which aspect joins ${thep(p)} and ${thep(q)}?`, ...asOpts(aname(k), besideA(k, 2, r).map(aname), r), why: k ? `They are about ${ASPECTS[k].angle} degrees apart: ${ana(k)}.` : 'They stand side by side: a conjunction.', fig: { ...chartFig(c, [p, q]), lines: [{ a: c.lon[p], b: c.lon[q], kind: k }] }, as: k }; },
  // ---- from parts to a story ----
  order(r: Rng): Ex { const from = r() < 0.5 ? 0 : 1, four = [0, 1, 2, 3].map((q) => from + q); return { t: 'order', ask: 'Put these steps in the order you read them', items: four, steps: true, why: `${list3(STEPS.map((x, k) => (k ? low(x.name) : x.name)))}.` }; },
  next(r: Rng, k = Math.floor(r() * 4)): Ex { return say(`You have read ${low(STEPS[k].name)}. What comes next?`, STEPS[k + 1].name, shuffle(STEPS.filter((_, n) => n !== k && n !== k + 1), r).slice(0, 2).map((x) => x.name), `After ${low(STEPS[k].name)} comes ${low(STEPS[k + 1].name)}: ${low(STEPS[k + 1].ask)}`, r); },
  finds(r: Rng, k = Math.floor(r() * 5)): Ex { return { ...say('Which step answers this question?', STEPS[k].name, shuffle(STEPS.filter((_, n) => n !== k), r).slice(0, 2).map((x) => x.name), `${STEPS[k].name}: ${low(STEPS[k].ask)}`, r), quote: STEPS[k].ask } as Ex; },
  /** A sign rising and a planet in the house that takes after it: both say the same thing. */
  theme(r: Rng, i: number, p: number): Ex { return { ...say(`${signName(i)} is rising, and ${thep(p)} is in the ${hn(i)}. What do both point to?`, HOUSES[i].title, besideH(i, ALL_12, r).map((k) => HOUSES[k].title), `The ${hn(i)} takes after ${signName(i)}, so both point to ${HOUSES[i].area}.`, r), hs: i } as Ex; },
  both: (r: Rng): Ex => say('One part of a chart says bold, another says shy. How do you read it?', 'Both are true, at different times', ['Keep the one you like better', 'The chart must be wrong'], 'People are more than one thing. Bold at work and shy at parties is one person, not a mistake.', r),
  repeat: (r: Rng): Ex => say('Three parts of a chart all point to home. What do you do with that?', 'Put it at the heart of the story', ['Count it once and move on', 'Look for something more unusual'], 'What a chart says once may be small. What it says three times is the story.', r),
};
/** The chart's busiest place in words, for a lesson or a reading. */
export function busyText(c: Natal, own: boolean): string {
  const b = busiest(c), e = leadEl(c.lon), el = e ? ` ${NUM[e.n]} of the ten planets are in ${low(e.el)} signs: ${low(MOOD[e.el])}.` : '';
  if (!b.houses.length) return `No house holds a crowd here. The planets are spread out, so ${own ? 'your' : 'this'} life has many sides rather than one centre.${el}`;
  if (b.houses.length > 1) return `${NUM[b.who.length]} planets each stand in the ${list3x(b.houses.map((h) => ORD[h]))} houses. Life gathers round ${list3x(b.houses.map((h) => HOUSES[h].area))}.${el}`;
  return `${NUM[b.who.length]} planets stand in the ${hn(b.houses[0])}: ${list3(b.who.map(thep))}. Much of life gathers round ${HOUSES[b.houses[0]].area}.${el}`;
}
const allTen = (c: Natal): Fig => { const x = strongest(c.lon); return { ...chartFig(c, ALL_10), lines: x ? [{ a: c.lon[x.p], b: c.lon[x.q], kind: x.kind }] : undefined }; };
const lineOf = (c: Natal) => strongest(c.lon) ?? { p: 0, q: 6, kind: 2, off: 0 };
/** What a chart says, step by step, in a few plain sentences each. It speaks to whoever the chart belongs to. */
export interface Part { title: string; text: string }
export function readingOf(c: Natal, own: boolean): Part[] {
  const s = signAtLon(c.lon[0]), m = signAtLon(c.lon[1]), a = signAtLon(c.asc), p = chartRuler(a), h = houseAt(c.lon[p], c.cusps), x = strongest(c.lon), sg = (k: number) => signAtLon(c.lon[k]), ho = (k: number) => houseAt(c.lon[k], c.cusps);
  return [
    { title: own ? 'Your big three' : 'The big three', text: `${threeOf(s, m, a)}. ${portrait(s, m, a)}` },
    { title: 'What leads the way', text: `${signName(a)} was rising, so ${thep(p)} rules ${own ? 'your' : 'the'} chart. It is in the ${hn(h)}, and it draws life towards ${HOUSES[h].area}.` },
    { title: 'Where life is loudest', text: busyText(c, own) },
    { title: 'The strongest line', text: x ? `${joined(x.p, x.q, x.kind)}. ${talk(x.p, x.q, x.kind)}` : 'No line is close enough to stand out, so each part speaks for itself.' },
    { title: 'Love and action', text: `Venus in ${signName(sg(3))}: ${low(wholeOf(3, sg(3), ho(3)))} Mars in ${signName(sg(4))}: ${low(wholeOf(4, sg(4), ho(4)))}` },
  ];
}
/** A shorter reading, when no birth time is known. `lon` holds a planet's place only if it kept to one sign all that day. */
/* Without the hour the Moon's sign may be sure but not its degree, so no line is drawn to it; and a crowd of slow planets alone is shared by everyone of that age, so it is passed over. */
export function dayReading(sun: number, lon: (number | null)[]): Part[] {
  const known = ALL_10.filter((k) => k !== 0 && lon[k] != null), at = lon.map((x) => x ?? 0), moon = lon[1] != null ? signAtLon(lon[1]!) : null, from = lon[0] != null ? [0, ...known] : known, g = fullSign(at, from), x = strongest(at, from.filter((k) => k !== 1)), out: Part[] = [];
  out.push({ title: moon != null ? 'Your Sun and Moon' : 'Your Sun', text: `${signName(sun)} Sun${moon != null ? `, ${signName(moon)} Moon` : ''}. ${cap(HEART[sun])} at heart${moon != null ? `, soothed by ${SOOTHE[moon]}` : ''}. ${sentence(0, sun)}` });
  if (g.who.length >= 3 && g.who.some((k) => k < 5)) out.push({ title: 'Where life is loudest', text: `${NUM[g.who.length]} planets stand in ${signName(g.sign)}: ${list3(g.who.map(thep))}. That sign’s way of ${HOW[g.sign]} runs through your whole chart.` });
  if (x) out.push({ title: 'A strong line', text: `${joined(x.p, x.q, x.kind)}. ${talk(x.p, x.q, x.kind)}` });
  if (lon[3] != null && lon[4] != null) out.push({ title: 'Love and action', text: `Venus in ${signName(signAtLon(lon[3]!))}: ${low(sentence(3, signAtLon(lon[3]!)))} Mars in ${signName(signAtLon(lon[4]!))}: ${low(sentence(4, signAtLon(lon[4]!)))}` });
  return out;
}
const U10: Lesson[] = [
  { id: 'a10-1', title: 'Where the chart is busiest', kind: 'lesson', about: 'Look for the crowd: the house, the sign and the element that hold the most planets.', lights: 'A beam of light to the busiest sign today', whole: 0,
    build: (r, me) => {
      const { c, own } = readFrom(me), b = busiest(c), h = shuffle(ALL_12, r), eg1 = crowdChart(r, h[0]);
      return [
        { t: 'teach', title: 'Look for the crowd', text: `Stand back and see where the planets gather. Three or more in one house make that part of life loud. Here four stand in the ${hn(h[0])}: ${low(HOUSES[h[0]].title)}. Astrologers call such a group a stellium.`, fig: { ...chartFig(eg1, ALL_10), houses: { spin: eg1.asc, cusps: eg1.cusps, horizon: true, hot: [h[0]] } } },
        full.crowd(r), full.loud(r, h[1]), full.busy(r, crowdChart(r, h[2])),
        { t: 'teach', title: 'Quiet houses', text: 'With ten planets and twelve houses, some houses are always empty. Nothing is missing. Those parts of life simply run with less noise. Then count the elements too: if one holds five planets or more, it colours the whole chart.', lists: [['A crowd', ['Loud, busy, hard to ignore']], ['Empty', ['Quiet, and getting on with it']]] },
        full.empty(r), full.leads(r), full.mood(r),
        { t: 'teach', title: own ? 'Your busiest place' : 'Someone born today', text: `${own ? 'This is your own chart.' : WHOSE} ${busyText(c, own)}`, fig: { ...chartFig(c, ALL_10), houses: { spin: c.asc, cusps: c.cusps, horizon: true, hot: b.houses } } },
        b.clear ? full.busy(r, c) : full.loud(r, h[3]),
      ];
    } },
  { id: 'a10-2', title: 'Its strongest line', kind: 'lesson', about: 'Of all the lines in a chart, one speaks loudest. How to find it, and how to read it.', lights: 'The strongest line in today’s sky, shining', whole: 1,
    build: (r, me) => {
      const { c, own } = readFrom(me), x = lineOf(c), d = duos(r), k = shuffle(ALL_5, r);
      return [
        { t: 'teach', title: 'One line leads', text: 'A chart can hold a dozen lines. Do not try to read them all. The closest one is the strongest, so begin there. Name the two planets, name the aspect, and say what they do together.', marks: [{ planet: 'sun', b: 'Sun', s: 'Purpose' }, { aspect: 2, b: 'Square', s: 'Push' }, { planet: 'saturn', b: 'Saturn', s: 'Duty' }] },
        full.loudest(r, false), asp.reads(r, d[0], d[1], k[0]),
        { t: 'teach', title: 'Leave out the slow pairs', text: 'Uranus, Neptune and Pluto move so slowly that a line between two of them lasts for years. Everyone born in that time has it. For a line that is about one person, look for the Sun, the Moon, Mercury, Venus or Mars.', lists: [['Yours', ['Sun, Moon, Mercury, Venus, Mars']], ['Shared', ['Uranus, Neptune and Pluto, with each other']]] },
        full.shared(r), full.loudest(r, true), asp.heard(r, d[2], d[3], k[1]),
        { t: 'teach', title: own ? 'Your strongest line' : 'Someone born today', text: `${own ? 'This is your own chart.' : WHOSE} Its strongest line joins ${thep(x.p)} and ${thep(x.q)}.`, fig: { ...chartFig(c, [x.p, x.q]), lines: [{ a: c.lon[x.p], b: c.lon[x.q], kind: x.kind }] } },
        full.kind(r, c, x.p, x.q, x.kind), asp.reads(r, x.p, x.q, x.kind),
      ];
    } },
  { id: 'a10-3', title: 'From parts to a story', kind: 'lesson', about: 'Five steps, always in the same order, and what to do when the parts agree or disagree.', lights: 'Five bright marks round the centre, one for each step', whole: 2,
    build: (r) => {
      const i = shuffle(ALL_12, r), p = shuffle([1, 4, 5, 6], r), k = shuffle([0, 1, 2, 3], r);
      return [
        { t: 'teach', title: 'Five steps', text: 'Read every chart in the same order and you will never be lost. First who it is, then what leads the way, then where life is loudest, then which two parts talk the most. Last, look back over all four for what keeps coming up.', marks: STEPS.map((_, n) => smark(n, ['Who', 'What leads', 'Where', 'What talks', 'What repeats'][n])) },
        full.order(r), full.next(r, k[0]), full.finds(r, k[1]),
        { t: 'teach', title: 'Listen for repeats', text: 'A chart says the important things more than once. With Capricorn rising and the Moon in the 10th house, both point to career and a good name. When two or three parts agree, you have found the story.', marks: [{ glyph: 9, b: 'Capricorn', s: 'Rising' }, { house: 9, b: '10th house', s: 'Holds the Moon' }] },
        full.theme(r, i[0], p[0]), full.repeat(r), full.theme(r, i[1], p[1]),
        { t: 'teach', title: 'When parts disagree', text: 'They will, because people do. A brave Sun can come with a rising sign that seems shy. Do not choose between them. Say both, with “but” in the middle: brave at heart, but shy and kind at first sight.', marks: [{ glyph: 0, b: 'Aries', s: 'Sun' }, { d: RISE_D, b: 'Cancer', s: 'Rising' }] },
        full.both(r),
      ];
    } },
  { id: 'a10-4', title: 'A famous moment', kind: 'lesson', about: 'Practise on the sky of a day the world remembers. Play it again for a different one.', lights: 'Twelve stars round the rim', whole: 3,
    build: (r, me) => {
      const M = MOMENTS[(me.nth ?? 0) % MOMENTS.length], c = M.chart, a = signAtLon(c.asc), p = chartRuler(a), h = houseAt(c.lon[p], c.cusps), x = lineOf(c), old = lore(a).classic;
      return [
        { t: 'teach', title: M.name, text: M.meet, fig: allTen(c) },
        big.rises(r, c), big.find(r, c, 0), big.houseIn(r, c, 0),
        { t: 'teach', title: 'What leads the way', text: `${signName(a)} is rising. Its ruler is ${thep(p)}${old ? `, with ${old} as the older one` : ''}. It is in the ${hn(h)}: ${low(HOUSES[h].title)}.`, fig: chartFig(c, [p]) },
        big.lead(r, p, h), full.busy(r, c), full.kind(r, c, x.p, x.q, x.kind), asp.reads(r, x.p, x.q, x.kind),
        { t: 'teach', title: 'One story', text: M.story, fig: { ...chartFig(c, ALL_10), houses: { spin: c.asc, cusps: c.cusps, horizon: true, hot: busiest(c).houses } } },
      ];
    } },
  { id: 'a10-5', title: 'Your whole chart', kind: 'lesson', about: 'All five steps on one birth chart: your own if your birth time is saved, and otherwise that of someone born today.', lights: 'A whole birth chart, beside today’s sky', whole: 4,
    build: (r, me) => {
      const { c, own } = readFrom(me), s = signAtLon(c.lon[0]), m = signAtLon(c.lon[1]), a = signAtLon(c.asc), p = chartRuler(a), h = houseAt(c.lon[p], c.cusps), x = lineOf(c), b = busiest(c), k = pick([0, 1, 2], r), parts = readingOf(c, own), same = new Set([s, m, a]).size < 3;
      return [
        { t: 'teach', title: own ? 'Your chart, whole' : 'A whole chart', text: `${own ? 'This is your own chart, with every planet in its place.' : WHOSE} You can read all of it now. Take the five steps one at a time.`, fig: allTen(c) },
        same ? big.role(r, k) : big.part(r, s, m, a, k),
        big.ruler(r, a), big.houseIn(r, c, p), big.lead(r, p, h),
        { t: 'teach', title: 'Where life is loudest', text: parts[2].text, fig: { ...chartFig(c, ALL_10), houses: { spin: c.asc, cusps: c.cusps, horizon: true, hot: b.houses } } },
        b.clear ? full.loud(r, b.houses[0], b.who.length) : full.empty(r),
        full.kind(r, c, x.p, x.q, x.kind), asp.reads(r, x.p, x.q, x.kind),
        { t: 'teach', title: own ? 'Your story so far' : 'Their story so far', text: `${parts[0].text} ${cap(HOUSES[h].area)} ${/ and /.test(HOUSES[h].area) ? 'lead' : 'leads'} the way.${own ? ' Finish the last lesson, and your whole reading is written for you to keep.' : ' With a birth time and place, you can read your own. It is optional.'}`, marks: [{ glyph: s, b: signName(s), s: 'Sun' }, { glyph: m, b: signName(m), s: 'Moon' }, { glyph: a, b: signName(a), s: 'Rising' }] },
      ];
    } },
  { id: 'a10-6', title: 'The grand ending', kind: 'boss', about: 'Twelve questions from all ten units, and then the finished wheel turns. Nothing new.', lights: 'The whole wheel, finished, in full light', whole: -1,
    build: (r) => {
      const q = shuffle(ALL_12, r), w = shuffle(ALL_12, r), p = shuffle(ALL_10, r), d = duos(r), k = Math.floor(r() * 5);
      return [make.combo(r, q[0]), ...shuffle([sign2.whose(r, q[1], ALL_12), orb.which(r, p[0], ALL_10), ph.mean(r, Math.floor(r() * 8)), asp.reads(r, d[0], d[1], k), hs.event(r, q[2], ALL_12), hs.whole(r, p[1], q[3], q[4]), big.ruler(r, q[5]), full.loud(r, q[6]), full.loudest(r), full.theme(r, q[7], pick([1, 4, 5, 6], r))], r), big.build(r, w[0], w[1], w[2])];
    } },
];

export const UNITS: Unit[] = [
  { id: 'a1', name: 'The great wheel', line: 'How the sky is divided, and why', lessons: U1 },
  { id: 'a2', name: 'Aries to Virgo', line: 'The first six signs, one at a time', lessons: U2 },
  { id: 'a3', name: 'Libra to Pisces', line: 'The other six, and the wheel complete', lessons: U3 },
  { id: 'a4', name: 'The wanderers', line: 'The Sun, the Moon and eight planets', lessons: U4 },
  { id: 'a5', name: 'Today’s sky', line: 'The Moon’s phases, and the sky as it is now', lessons: U5 },
  { id: 'a6', name: 'How planets talk', line: 'The angles between them, easy and hard', lessons: U6 },
  { id: 'a7', name: 'Houses one to six', line: 'Where in a life it happens: self, home and work', lessons: U7 },
  { id: 'a8', name: 'Houses seven to twelve', line: 'Other people, the wider world and what is hidden', lessons: U8 },
  { id: 'a9', name: 'The big three', line: 'Your Sun, your Moon and your rising sign', lessons: U9 },
  { id: 'a10', name: 'Your whole chart', line: 'From parts to a story', lessons: U10 },
];
export const LESSONS = UNITS.flatMap((u) => u.lessons);
export const lessonById = (id: string) => LESSONS.find((l) => l.id === id);
export const unitOf = (id: string) => UNITS.find((u) => u.lessons.some((l) => l.id === id))!;
export const nextLesson = (done: Record<string, unknown>) => LESSONS.find((l) => !done[l.id]) ?? null;
export const isOpen = (id: string, done: Record<string, unknown>) => { const i = LESSONS.findIndex((l) => l.id === id); return i === 0 || (i > 0 && !!done[LESSONS[i - 1].id]); };
/** The last lesson of each unit, in order; a unit not yet written has none. */
export const ENDS = UNITS.map((u) => u.lessons[u.lessons.length - 1]?.id ?? `${u.id}-end`);

/** A practice round: eight questions drawn from the lessons already finished. */
const only = (f: (r: Rng) => Ex) => (r: Rng) => f(r);
const POOLS: Record<string, ((r: Rng, met: number[], orbs: number[]) => Ex)[]> = {
  'a1-2': [make.after, make.glyph, make.find, make.order, make.ringSign].map(only),
  'a1-3': [make.el, make.sortEl, make.ringEl, make.nextEl].map(only),
  'a1-4': [make.mode, make.combo, make.sortMode, make.ringCombo].map(only),
  'a1-5': [make.opp, make.pairsOpp, make.ringOpp].map(only),
  'a1-6': [make.day].map(only),
};
// each sign, once it has been met: its words, its voice, its ruler, its shadow, its story and its stars
[...U2, ...U3].forEach((x) => { const i = x.sign; if (i != null) POOLS[x.id] = [(r, met) => sign2.whose(r, i, met), (r, met) => sign2.says(r, i, met), (r) => sign2.ruler(r, i), (r) => sign2.shadow(r, i), (r, met) => sign2.stars(r, i, met), (r) => sign2.myth(r, i), (r) => sign2.gift(r, i),
  ...(i >= 6 ? [(r: Rng) => sign2.pull(r, i), (r: Rng) => sign2.share(r, i)] : []), ...(LORE[i]?.classic ? [(r: Rng) => sign2.rulers(r, i)] : [])]; });
// each planet, once it has been met: its words, what it shows, its glyph, its pace and its home
U4.forEach((x) => { if (!x.orbs) return; POOLS[x.id] = x.orbs.flatMap((i) => [orb.keys, orb.shows, orb.which, orb.reads, orb.find, orb.built].map((f) => (r: Rng, _m: number[], orbs: number[]) => f(r, i, orbs)).concat([(r: Rng) => orb.home(r, i), (r: Rng) => orb.round(r, i)])); });
POOLS['a4-3'].push((r, _m, orbs) => orb.order(r, orbs)); POOLS['a4-4'].push((r, _m, orbs) => orb.pace(r, orbs));
POOLS['a4-6'] = [orb.seen, (r: Rng) => orb.two(r, pick([2, 3], r)), (r: Rng) => orb.old(r, pick([4, 5, 6], r)), (r: Rng, _m: number[], orbs: number[]) => orb.pairsHome(r, orbs)];
// the phases, sentences and retrogrades, which need no sky to ask about
const anyPh = (r: Rng) => Math.floor(r() * 8);
POOLS['a5-1'] = [(r) => ph.name(r, anyPh(r)), (r) => ph.find(r, anyPh(r)), (r) => ph.mean(r, anyPh(r)), (r) => ph.does(r, anyPh(r)), (r) => ph.next(r, anyPh(r)), (r) => ph.order(r), (r) => ph.pairs(r)];
POOLS['a5-2'] = [(r) => sky5.mood(r, Math.floor(r() * 12)), (r) => sky5.reads(r, 1, Math.floor(r() * 12), [0, 1, 3]), (r) => sky5.build(r, 1, Math.floor(r() * 12), [0, 1, 3]), (r) => sky5.stay(r, 1)];
POOLS['a5-3'] = [(r) => sky5.reads(r, pick(QUICK, r), Math.floor(r() * 12), QUICK), (r) => sky5.build(r, pick(QUICK, r), Math.floor(r() * 12), QUICK)];
POOLS['a5-4'] = [(r) => sky5.reads(r, pick(SLOW, r), Math.floor(r() * 12), SLOW), (r) => sky5.build(r, pick(SLOW, r), Math.floor(r() * 12), SLOW), (r) => sky5.stay(r)];
POOLS['a5-5'] = [sky5.real, sky5.never, sky5.often, sky5.slow, sky5.means, (r) => sky5.review(r), sky5.can];
// the aspects
const anyTwo = duo;
POOLS['a6-1'] = [(r) => asp.name(r, pick([0, 4], r)), (r) => asp.find(r, pick([0, 4], r)), (r) => asp.does(r, pick([0, 4], r)), (r) => asp.apart(r, pick([0, 4], r)), (r) => asp.ring(r, 4), (r) => asp.sign(r, 4), (r) => { const [p, q] = anyTwo(r); return asp.reads(r, p, q, pick([0, 4], r)); }];
POOLS['a6-2'] = [(r) => asp.name(r, pick([2, 3], r)), (r) => asp.does(r, pick([2, 3], r)), (r) => asp.apart(r, pick([2, 3], r)), (r) => asp.ring(r, pick([2, 3], r)), (r) => asp.sign(r, pick([2, 3], r)), (r) => asp.share(r, pick([2, 3], r)), (r) => asp.between(r, pick([2, 3], r))];
POOLS['a6-3'] = [(r) => asp.does(r, 1), (r) => asp.ring(r, 1), (r) => asp.pairs(r), (r) => asp.order(r), (r) => asp.ease(r), (r) => asp.between(r, pick([1, 2, 3, 4], r)), (r) => asp.word(r, Math.floor(r() * 5)), (r) => asp.angle(r, Math.floor(r() * 5))];
POOLS['a6-4'] = [(r) => asp.counts(r), asp.stronger, asp.least, asp.most, asp.exact];
POOLS['a6-5'] = [(r) => { const [p, q] = anyTwo(r); return asp.reads(r, p, q, Math.floor(r() * 5)); }, (r) => { const [p, q] = anyTwo(r); return asp.heard(r, p, q, Math.floor(r() * 5)); }];
// the houses
POOLS['a7-1'] = [hs.count, hs.starts, hs.below, hs.still, hs.needs, (r) => hs.rising(r, Math.floor(r() * 12), 1 + Math.floor(r() * 5)), (r) => hs.lit(r, Math.floor(r() * 6))];
for (const [id, a] of [['a7-2', 0], ['a7-3', 2], ['a7-4', 4]] as const) POOLS[id] = [(r) => hs.about(r, pick([a, a + 1], r)), (r) => hs.event(r, pick([a, a + 1], r)), (r) => hs.nat(r, pick([a, a + 1], r)), (r) => hs.which(r, pick([a, a + 1], r)), (r) => hs.sort(r, a, a + 1), (r) => hs.lit(r, pick([a, a + 1], r))];
['a8-1', 'a8-2', 'a8-3'].forEach((id, n) => { const two = [6 + n * 2, 7 + n * 2], met = ALL_12.slice(0, 8 + n * 2); POOLS[id] = [hs.about, hs.which, hs.event].map((f) => (r: Rng) => f(r, pick(two, r), met)).concat([(r: Rng) => hs.nat(r, pick(two, r)), (r: Rng) => hs.lit(r, pick(two, r)), (r: Rng) => hs.sort(r, two[0], two[1])]); });
POOLS['a8-1'].push(hs.above); POOLS['a8-2'].push(hs.top, (r) => hs.sort(r, 2, 8)); POOLS['a8-3'].push((r) => hs.pairs(r, ALL_12));
const any12 = (r: Rng) => Math.floor(r() * 12), three12 = (r: Rng) => { const q = shuffle(ALL_12, r); return [q[0], q[1], q[2]] as const; };
POOLS['a9-1'] = [(r) => big.means(r, 0), (r) => big.heart(r, any12(r)), (r) => big.whichSun(r, any12(r)), (r) => big.stays(r, 0)];
POOLS['a9-2'] = [(r) => big.means(r, 1), (r) => big.need(r, any12(r)), (r) => big.whichMoon(r, any12(r)), (r) => big.stays(r, 1)];
POOLS['a9-3'] = [(r) => big.means(r, 2), (r) => big.seems(r, any12(r)), (r) => big.whichRise(r, any12(r)), big.time];
POOLS['a9-4'] = [(r) => big.ruler(r, any12(r)), big.pairs, (r) => big.lead(r, Math.floor(r() * 10), any12(r))];
POOLS['a9-5'] = [(r) => big.part(r, ...three12(r), Math.floor(r() * 3)), (r) => big.whose(r, ...three12(r)), (r) => big.build(r, ...three12(r))];
POOLS['a10-1'] = [full.crowd, full.empty, (r) => full.loud(r, any12(r)), (r) => full.busy(r, crowdChart(r)), (r) => full.leads(r), (r) => full.mood(r)];
POOLS['a10-2'] = [(r) => full.loudest(r), full.shared];
POOLS['a10-3'] = [full.order, (r) => full.next(r), (r) => full.finds(r), (r) => full.theme(r, any12(r), pick([1, 4, 5, 6], r)), full.both, full.repeat];
POOLS['a10-4'] = [(r) => big.houseIn(r, pick(MOMENTS, r).chart, pick([0, 1, 2], r))];
const any3 = (r: Rng) => [Math.floor(r() * 10), Math.floor(r() * 12), Math.floor(r() * 12)] as const;
POOLS['a8-4'] = [(r) => hs.whole(r, ...any3(r)), (r) => hs.says(r, ...any3(r)), (r) => hs.part(r, ...any3(r), pick([0, 1, 2] as const, r))];
POOLS['a7-5'] = [hs.hw, (r) => hs.build(r, Math.floor(r() * 10), Math.floor(r() * 6)), (r) => hs.reads(r, Math.floor(r() * 10), Math.floor(r() * 6)), (r) => hs.where(r, Math.floor(r() * 10), Math.floor(r() * 6)), (r) => hs.natHouse(r, Math.floor(r() * 6))];
/** The planets whose lesson is finished. */
export const metOrbs = (done: Record<string, unknown>) => LESSONS.flatMap((x) => (x.orbs && done[x.id] ? x.orbs : []));
/** The signs whose own lesson is finished. */
export const metSigns = (done: Record<string, unknown>) => LESSONS.flatMap((x) => (x.sign != null && done[x.id] ? [x.sign] : []));
/** The lessons that light a part of the wheel. */
export const LIGHTS = LESSONS.filter((x) => x.lights);
export const canPractise = (done: Record<string, unknown>) => !!done['a1-2'];
export function buildPractice(done: Record<string, unknown>, r: Rng): Ex[] {
  const pool = Object.entries(POOLS).flatMap(([id, fs]) => (done[id] ? fs : [])), met = metSigns(done), orbs = metOrbs(done);
  return [...shuffle(pool, r), ...shuffle(pool, r)].slice(0, 8).map((f) => f(r, met, orbs));
}
/** Everything there is to turn to gold, 47 in all, and the unit in which each kind is met. */
export const KINDS: { id: string; name: string; n: number; unit: number }[] = [
  { id: 'sign', name: 'Signs', n: 12, unit: 2 }, { id: 'planet', name: 'Planets', n: 10, unit: 4 }, { id: 'phase', name: 'Phases of the Moon', n: 8, unit: 5 }, { id: 'aspect', name: 'Aspects', n: 5, unit: 6 }, { id: 'house', name: 'Houses', n: 12, unit: 7 },
];
