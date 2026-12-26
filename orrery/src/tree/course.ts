// The Tree: the Kabbalah course, as the Hermetic Qabalah of the Golden Dawn teaches it. Ten units climb from the foot of the
// Tree of Life to its crown, and end with the learner's own. Lessons are built with the random source passed in, so they come
// out differently each time and the tests can check every one they could make.
import { PATHS, SEPHIROTH } from '../cards';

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
}
export interface Opt { label: string; /** A lamp shown beside the words. */ lamp?: number }
export type Ex =
  /** Something new, with a drawing of the Tree, or one sphere shown large. */
  | { t: 'teach'; title: string; text: string; fig?: Fig; sphere?: number }
  | { t: 'choice'; ask: string; opts: Opt[]; a: number; why: string; fig?: Fig; quote?: string; sp?: number }
  /** Tap the right lamp on the Tree. */
  | { t: 'tap'; ask: string; ok: number; why: string; fig: Fig; sp?: number }
  | { t: 'pairs'; ask: string; pairs: { lamp: number; r: string }[]; why: string }
  /** Build the Tree: put these lamps in their places, each told by its name or its meaning. The others are there already. */
  | { t: 'place'; ask: string; lamps: number[]; by: 'name' | 'meaning'; there?: number[]; why: string }
  /** Walk the paths: from one lamp to another in no more than so many steps. */
  | { t: 'walk'; ask: string; from: number; to: number; most: number; why: string };
export const SCORED = (x: Ex) => x.t !== 'teach';
export interface Lesson {
  id: string; title: string; kind: 'lesson' | 'boss'; about: string;
  /** What it changes on the learner's Tree, in words; the spheres it is about; and how its small drawing looks. */
  lights: string; spheres?: number[]; pic: Fig;
  build(r: Rng): Ex[];
}
export interface Unit { id: string; name: string; line: string; /** Its colour, and the bright one for its lines. */ hue: [string, string]; pic: Fig; lessons: Lesson[] }

// ---------- the makers ----------
export const shuffle = <T>(list: readonly T[], r: Rng): T[] => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = <T>(a: readonly T[], r: Rng): T => a[Math.floor(r() * a.length)];
const mix = (right: Opt, wrong: Opt[], r: Rng) => { const opts = shuffle([right, ...wrong], r); return { opts, a: opts.indexOf(right) }; };
/** Other spheres to choose between: from those met if there are enough, and otherwise from all ten. */
const others = (n: number, k: number, r: Rng, from: number[], not: number[] = []) => { const ok = (x: number) => x !== n && !not.includes(x), near = shuffle(from.filter(ok), r); return [...near, ...shuffle(ALL.filter((x) => ok(x) && !near.includes(x)), r)].slice(0, k); };
const lamp = (n: number): Opt => ({ label: sphere(n).name, lamp: n });
const list = (a: string[]) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}`);
const is = (n: number) => `${sphere(n).name} is ${sphere(n).meaning}. ${sphere(n).line}`;
const NUMBER = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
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
  place: (r: Rng, lamps: number[], by: 'name' | 'meaning' = 'name', there?: number[]): Ex => ({ t: 'place', ask: lamps.length === 10 ? 'Build the whole Tree' : 'Build this part of the Tree', lamps: shuffle(lamps, r), by, there, why: lamps.length === 10 ? 'All ten, each in its own place.' : `${list([...lamps].sort((a, b) => b - a).map((n) => sphere(n).name))}: every one in its place.` }),
  walk: (from: number, to: number): Ex => { const most = steps(from, to); return { t: 'walk', ask: `Walk from ${sphere(from).name} to ${sphere(to).name} in ${NUMBER[most]} step${most > 1 ? 's' : ''}`, from, to, most, why: `${NUMBER[most][0].toUpperCase()}${NUMBER[most].slice(1)} path${most > 1 ? 's' : ''} from ${sphere(from).name} to ${sphere(to).name}.` }; },
};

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

const INDIGO: [string, string] = ['86,80,236', '164,168,255'];
export const UNITS: Unit[] = [
  { id: 't1', name: 'How the Tree is made', line: 'Ten lamps, their names, and the lines between them', hue: INDIGO, pic: { base: 'lit', paths: true }, lessons: U1 },
  { id: 't2', name: 'The lower lamps', line: 'Malkuth, Yesod, Hod and Netzach, one at a time', hue: ['122,72,226', '200,164,255'], pic: { lit: LOW }, lessons: [] },
  { id: 't3', name: 'The middle lamps', line: 'Tiphareth, Geburah and Chesed', hue: ['214,40,76', '255,150,162'], pic: { lit: HEART }, lessons: [] },
  { id: 't4', name: 'The top of the Tree', line: 'Binah, Chokmah, Kether, and the hidden gap below them', hue: ['74,104,196', '176,198,255'], pic: { lit: TOP }, lessons: [] },
  { id: 't5', name: 'The three pillars', line: 'Severity, Mercy and the way between', hue: INDIGO, pic: { lit: [1, 6, 9, 10] }, lessons: [] },
  { id: 't6', name: 'The four worlds', line: 'From a first spark to a finished thing', hue: ['14,122,246', '104,200,255'], pic: { lit: [1, 3, 6, 10] }, lessons: [] },
  { id: 't7', name: 'The first ten letters', line: 'Three mothers and seven doubles', hue: ['24,150,150', '120,232,224'], pic: { base: 'glass', paths: true }, lessons: [] },
  { id: 't8', name: 'The twelve single letters', line: 'One for every sign of the zodiac', hue: ['24,160,92', '112,240,152'], pic: { base: 'glass', paths: true, lit: [6] }, lessons: [] },
  { id: 't9', name: 'Walking the paths', line: 'The Major Arcana, laid along the Tree', hue: ['222,84,34', '255,172,120'], pic: { lit: [10, 9, 6, 1], paths: true }, lessons: [] },
  { id: 't10', name: 'Your own Tree', line: 'The paths of your Sun, Moon and rising sign', hue: INDIGO, pic: { base: 'lit', flash: true }, lessons: [] },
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
/** The spheres fully lit: Malkuth when Unit 1 is finished, and the rest as each has a unit of its own. */
export const litSpheres = (done: Record<string, unknown>) => (done['t1-7'] ? [10] : []);
/** The learner's Tree, as far as it has been learned. */
export const mapOf = (done: Record<string, unknown>): Fig => ({ base: done['t1-1'] ? 'glass' : 'dark', tint: metSpheres(done), lit: litSpheres(done), names: metSpheres(done), flash: !!done['t1-5'], paths: !!done['t1-6'] });

/** A practice round of eight questions, on the spheres met and the parts of the Tree already learned. */
export const canPractise = (done: Record<string, unknown>) => !!done['t1-2'];
export function buildPractice(done: Record<string, unknown>, known: Record<string, { b: number }>, r: Rng): Ex[] {
  const met = metSpheres(done), weak = shuffle(met, r).sort((a, b) => (known[`sphere-${a}`]?.b ?? 0) - (known[`sphere-${b}`]?.b ?? 0)), at = (i: number) => weak[i % weak.length];
  const more = shuffle([...(done['t1-5'] ? [() => make.after(pick([1, 2, 3, 4, 5, 6, 7, 8, 9], r)), () => make.number(r, at(5))] : []), ...(done['t1-6'] ? [() => make.join(r, pick([10, 9, 5, 4, 1], r)), () => make.walk(...pick([[10, 1], [8, 4], [7, 3], [9, 2], [10, 5]] as [number, number][], r))] : []), () => make.named(r, at(6), met), () => make.means(r, at(5), met)], r).slice(0, 2).map((f) => f());
  return [...shuffle([make.find(at(0)), make.about(r, at(1), met), make.which(r, at(2), met), make.means(r, at(3), met), make.pairs(r, met.length < 5 ? met : shuffle(met, r).slice(0, 4), pick(['meaning', 'brief'] as const, r)), ...more], r), make.place(r, shuffle(met, r).slice(0, 6), pick(['name', 'meaning'] as const, r), ALL.filter((n) => !met.includes(n)))];
}
