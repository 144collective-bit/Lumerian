// The Wheel: the astrology course. Ten units lead from the empty circle to a whole chart; each lesson lights another
// part of the wheel. Lessons are built with the random source passed in, so they come out differently each time and
// the tests can check every one they could make.
import { SIGNS, type Element } from '../correspondences';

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
}
export interface Opt { label: string; sub?: string; /** A sign whose glyph is shown; `bare` shows the glyph alone. */ glyph?: number; bare?: boolean; el?: Element }
export type Ex =
  /** Something new, with a drawing of the wheel or a row of signs to meet. */
  | { t: 'teach'; title: string; text: string; fig?: Fig; cards?: number[] }
  | { t: 'choice'; ask: string; opts: Opt[]; a: number; why: string; /** A sign's glyph, shown large. */ big?: number; fig?: Fig }
  | { t: 'pairs'; ask: string; pairs: { l: Opt; r: string }[]; why: string }
  | { t: 'sort'; ask: string; bins: { label: string; note?: string; el?: Element }[]; items: { label: string; glyph?: number; bin: number }[]; why: string }
  | { t: 'order'; ask: string; items: number[]; why: string }
  /** Turn the wheel: any of the signs in `ok` under the marker is right. It starts with `from` at the top. */
  | { t: 'ring'; ask: string; ok: number[]; fig: Fig; from: number; why: string }
  /** The learner's birthday, asked for when no chart is kept. Not marked. */
  | { t: 'born' };
/** What is known of the learner and of the day: their Sun sign if any, and where the Sun is now. */
export interface Me { sun: number | null; todayLon: number }
/** A step that waits to see what is known of the learner. */
export type Step = Ex | ((me: Me) => Ex);
export const SCORED = (x: Step) => typeof x === 'function' || (x.t !== 'teach' && x.t !== 'born');
export interface Lesson { id: string; title: string; kind: 'lesson' | 'boss'; about: string; /** What it lights on the wheel. */ lights: string; build(r: Rng, me: Me): Step[] }
export interface Unit { id: string; name: string; line: string; lessons: Lesson[] }

// ---------- the makers ----------
export const shuffle = <T>(list: readonly T[], r: Rng): T[] => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = <T>(a: readonly T[], r: Rng): T => a[Math.floor(r() * a.length)];
const sign = (r: Rng) => Math.floor(r() * 12);
const others = (i: number, n: number, r: Rng, not: number[] = []) => shuffle(SIGNS.map((_, k) => k).filter((k) => k !== i && !not.includes(k)), r).slice(0, n);
const low = (s: string) => s.toLowerCase();
const list3 = (a: string[]) => `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}`;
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
      teach('Turn the wheel', 'On a chart the signs run anticlockwise from Aries. In this game you turn the ring yourself: drag it, or use the arrow keys, until the sign you want sits under the gold marker. Then press Check.', { names: true, glyphs: true, start: true }),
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
  { id: 'a1-7', title: 'The whole wheel', kind: 'boss', about: 'Twelve questions on everything so far: the order, the glyphs, elements, modes and opposites. Nothing new.', lights: 'The gold rim',
    build: (r) => {
      const s = shuffle(SIGNS.map((_, i) => i), r);
      return [make.ringSign(r, s[0]), ...shuffle([make.glyph(r, s[1]), make.el(r, s[2]), make.sortEl(r), make.mode(r, s[3]), make.combo(r, s[4]), make.ringEl(r), make.opp(r, s[5]), make.pairsOpp(r), make.order(r, s[6]), make.after(r, s[7])], r), make.ringOpp(r, s[8])];
    } },
];

export const UNITS: Unit[] = [
  { id: 'a1', name: 'The great wheel', line: 'How the sky is divided, and why', lessons: U1 },
  { id: 'a2', name: 'Aries to Virgo', line: 'The first six signs, one at a time', lessons: [] },
  { id: 'a3', name: 'Libra to Pisces', line: 'The other six, and the wheel complete', lessons: [] },
  { id: 'a4', name: 'The wanderers', line: 'The Sun, the Moon and eight planets', lessons: [] },
  { id: 'a5', name: 'Today’s sky', line: 'The Moon’s phases, and the sky as it is now', lessons: [] },
  { id: 'a6', name: 'How planets talk', line: 'The angles between them, easy and hard', lessons: [] },
  { id: 'a7', name: 'Houses one to six', line: 'Where in a life it happens: self, home and work', lessons: [] },
  { id: 'a8', name: 'Houses seven to twelve', line: 'Other people, the wider world and what is hidden', lessons: [] },
  { id: 'a9', name: 'The big three', line: 'Your Sun, your Moon and your rising sign', lessons: [] },
  { id: 'a10', name: 'Your whole chart', line: 'From parts to a story', lessons: [] },
];
export const LESSONS = UNITS.flatMap((u) => u.lessons);
export const lessonById = (id: string) => LESSONS.find((l) => l.id === id);
export const unitOf = (id: string) => UNITS.find((u) => u.lessons.some((l) => l.id === id))!;
export const nextLesson = (done: Record<string, unknown>) => LESSONS.find((l) => !done[l.id]) ?? null;
export const isOpen = (id: string, done: Record<string, unknown>) => { const i = LESSONS.findIndex((l) => l.id === id); return i === 0 || (i > 0 && !!done[LESSONS[i - 1].id]); };
/** The last lesson of each unit, in order; a unit not yet written has none. */
export const ENDS = UNITS.map((u) => u.lessons[u.lessons.length - 1]?.id ?? `${u.id}-end`);

/** A practice round: eight questions drawn from the lessons already finished. */
const POOLS: Record<string, ((r: Rng) => Ex)[]> = {
  'a1-2': [make.after, make.glyph, make.find, make.order, make.ringSign],
  'a1-3': [make.el, make.sortEl, make.ringEl, make.nextEl],
  'a1-4': [make.mode, make.combo, make.sortMode, make.ringCombo],
  'a1-5': [make.opp, make.pairsOpp, make.ringOpp],
  'a1-6': [make.day],
};
export const canPractise = (done: Record<string, unknown>) => !!done['a1-2'];
export function buildPractice(done: Record<string, unknown>, r: Rng): Ex[] {
  const pool = Object.entries(POOLS).flatMap(([id, fs]) => (done[id] ? fs : []));
  return [...shuffle(pool, r), ...shuffle(pool, r)].slice(0, 8).map((f) => f(r));
}
/** Everything there is to turn to gold, 47 in all, and the unit in which each kind is met. */
export const KINDS: { id: string; name: string; n: number; unit: number }[] = [
  { id: 'sign', name: 'Signs', n: 12, unit: 2 }, { id: 'planet', name: 'Planets', n: 10, unit: 4 }, { id: 'phase', name: 'Phases of the Moon', n: 8, unit: 5 }, { id: 'aspect', name: 'Aspects', n: 5, unit: 6 }, { id: 'house', name: 'Houses', n: 12, unit: 7 },
];
