// The Work: the alchemy course. Ten units go from the four elements to the Philosopher's Stone, and end with the learner's own
// reading. Lessons are built with the random source passed in, so they come out differently each time and the tests can check
// every one they could make.
import { ELS, FACTS, OPPOSITE, nameOf, type Any, type El } from './facts';
import type { Fig } from './vessels';

export type Rng = () => number;
export interface Opt { label: string; /** An element's flask, or its sign, shown with the words or in place of them. */ el?: Any; sign?: El }
export type Ex =
  /** Something new: with the wheel, one element shown large, a sign or two, a drawing, or what too much and too little of an element look like. */
  | { t: 'teach'; title: string; text: string; fig?: Fig; el?: Any; signs?: El[]; draw?: 'six' | 'five'; duo?: El }
  /** `pics` says that the answers are pictures alone; `art` is what stands above the question. */
  | { t: 'choice'; ask: string; opts: Opt[]; a: number; why: string; fig?: Fig; quote?: string; sp?: Any; pics?: boolean; art?: { sign: El } | { el: Any } }
  /** Tap a vessel on the wheel, or the place at its centre. */
  | { t: 'tap'; ask: string; ok: El | 'stone'; why: string; fig: Fig; sp?: Any }
  | { t: 'pairs'; ask: string; by: 'name' | 'sign'; pairs: { el: El; r: string }[]; why: string };
export const SCORED = (x: Ex) => x.t !== 'teach';
/** The small picture of a lesson: the wheel, a flask or a sign. */
export type Pic = { wheel: Fig } | { flask: Any } | { sign: El };
export interface Lesson { id: string; title: string; kind: 'lesson' | 'boss'; about: string; /** What it adds to the wheel, in words. */ lights: string; els?: Any[]; pic: Pic; build(r: Rng): Ex[] }
export interface Unit { id: string; name: string; line: string; /** Its colour, and the bright one for its lines. */ hue: [string, string]; /** What was learned, for when it is finished. */ won?: [string, string]; lessons: Lesson[] }

// ---------- the makers ----------
export const shuffle = <T>(list: readonly T[], r: Rng): T[] => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = <T>(a: readonly T[], r: Rng): T => a[Math.floor(r() * a.length)];
const mix = (right: Opt, wrong: Opt[], r: Rng) => { const opts = shuffle([right, ...wrong], r); return { opts, a: opts.indexOf(right) }; };
const rest = (e: El) => ELS.filter((x) => x !== e);
const flask = (e: El): Opt => ({ label: FACTS[e].name, el: e });
const is = (e: El) => `${FACTS[e].line} In us it is ${FACTS[e].us.toLowerCase()}.`;
const listed = (a: string[]) => `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}`;
export const make = {
  meet: (e: El): Ex => ({ t: 'teach', title: FACTS[e].name, text: is(e), el: e }),
  ask: (ask: string, right: string, wrong: string[], why: string, r: Rng, more: Partial<Extract<Ex, { t: 'choice' }>> = {}): Ex => ({ t: 'choice', ask, ...mix({ label: right }, wrong.map((label) => ({ label })), r), why, ...more }),
  find: (e: El): Ex => ({ t: 'tap', ask: `Tap the vessel that holds ${FACTS[e].name}`, ok: e, why: FACTS[e].line, fig: { base: 'tint' }, sp: e }),
  does: (r: Rng, e: El): Ex => ({ t: 'choice', ask: `What does ${FACTS[e].name} do?`, ...mix({ label: FACTS[e].does }, rest(e).map((x) => ({ label: FACTS[x].does })), r), why: FACTS[e].line, sp: e, art: { el: e } }),
  us: (r: Rng, e: El): Ex => ({ t: 'choice', ask: `What is ${FACTS[e].name} in a person?`, ...mix({ label: FACTS[e].us }, rest(e).map((x) => ({ label: FACTS[x].us })), r), why: is(e), sp: e, art: { el: e } }),
  scene: (r: Rng, e: El, not?: string): Ex => ({ t: 'choice', ask: 'Which element is at work?', quote: pick(FACTS[e].scenes.filter((s) => s !== not), r), ...mix(flask(e), rest(e).map(flask), r), why: is(e), sp: e }),
  across: (r: Rng, e: El): Ex => ({ t: 'choice', ask: `Which element sits opposite ${FACTS[e].name}?`, ...mix(flask(OPPOSITE[e]), rest(OPPOSITE[e]).filter((x) => x !== e).map(flask), r), why: `${FACTS[e].name} and ${FACTS[OPPOSITE[e]].name} face each other across the wheel.`, sp: OPPOSITE[e], art: { el: e } }),
  /** A sign: whose is it, and which of four belongs to this one. */
  reads: (r: Rng, e: El): Ex => ({ t: 'choice', ask: 'Which element is this the sign of?', ...mix(flask(e), rest(e).map(flask), r), why: `${FACTS[e].name}: ${FACTS[e].sign[0].toLowerCase()}${FACTS[e].sign.slice(1)}`, sp: e, art: { sign: e } }),
  writes: (r: Rng, e: El): Ex => ({ t: 'choice', ask: `Which sign means ${FACTS[e].name}?`, ...mix({ label: FACTS[e].name, sign: e }, rest(e).map((x) => ({ label: FACTS[x].name, sign: x })), r), pics: true, why: FACTS[e].sign, sp: e }),
  much: (r: Rng, e: El): Ex => ({ t: 'choice', ask: 'Too much of which element?', quote: `${FACTS[e].much}.`, ...mix(flask(e), rest(e).map(flask), r), why: `Too much ${FACTS[e].name}: ${FACTS[e].much.toLowerCase()}.`, sp: e }),
  little: (r: Rng, e: El): Ex => ({ t: 'choice', ask: 'Too little of which element?', quote: `${FACTS[e].little}.`, ...mix(flask(e), rest(e).map(flask), r), why: `Too little ${FACTS[e].name}: ${FACTS[e].little.toLowerCase()}.`, sp: e }),
  need: (r: Rng, e: El): Ex => ({ t: 'choice', ask: 'Which element would help?', quote: FACTS[e].need[0], ...mix(flask(e), rest(e).map(flask), r), why: FACTS[e].need[1], sp: e }),
  duo: (e: El): Ex => ({ t: 'teach', title: FACTS[e].name, text: '', duo: e }),
  pairs: (r: Rng, of: 'does' | 'us', by: 'name' | 'sign' = 'name'): Ex => ({ t: 'pairs', by, ask: by === 'sign' ? 'Match each sign to its element' : of === 'does' ? 'Match each element to what it does' : 'Match each element to what it is in us', pairs: shuffle(ELS, r).map((el) => ({ el, r: by === 'sign' ? FACTS[el].name : FACTS[el][of] })),
    why: by === 'sign' ? 'Up for Fire and Air, down for Water and Earth, and a line across Air and Earth.' : `${listed(ELS.map((e) => `${FACTS[e].name}: ${FACTS[e][of].toLowerCase()}`)).replace(/, (?=[A-Z])/g, '; ').replace(/ and (?=Earth:)/, '; ')}.` }),
};

// ---------- Unit 1: the four elements ----------
const U1: Lesson[] = [
  { id: 'w1-1', title: 'What alchemy is', kind: 'lesson', about: 'Where alchemy came from, what it was for, and the wheel you are going to fill.', lights: 'four clear vessels', pic: { wheel: { base: 'glass' } }, build: (r) => [
    { t: 'teach', title: 'The art of change', text: 'Alchemists heated, dissolved and mixed things in their workshops. They hoped to turn a plain metal, such as lead, into a precious one.', fig: { base: 'lit' } },
    make.ask('What is alchemy the art of?', 'Changing one thing into another', ['Reading the stars', 'Telling the future', 'Carving precious stones'], 'Alchemy is about change: taking something rough and turning it into something finer.', r),
    { t: 'teach', title: 'And of people', text: 'Many alchemists thought a person could be changed in the same way: something heavy in us, slowly made clear. You will learn both sides, the workshop and the meaning.', el: 'spirit' },
    { t: 'teach', title: 'A long history', text: 'Alchemy was practised in Egypt, the Islamic world and Europe for well over a thousand years. The word comes from Arabic, al-kimiya. Modern chemistry grew out of it.', fig: { base: 'tint' } },
    make.ask('Which modern science grew out of alchemy?', 'Chemistry', ['Astronomy', 'Geology', 'Botany'], 'The names are nearly the same. Alchemists gave chemistry many of its first tools and methods.', r),
    make.ask('Did an alchemist ever turn lead into gold?', 'No, but they learned a lot by trying', ['Yes, but the method was lost', 'Yes, but only once, in Egypt'], 'No furnace can do it. What they did leave us was real skill, such as how to distil a liquid.', r),
    { t: 'teach', title: 'Four elements', text: 'Alchemists thought that everything was made of four elements. These are not the elements of modern chemistry. They are four ways that things behave.', fig: { base: 'lit', names: 'all' } },
    make.ask('What did alchemists mean by an element?', 'A way that things behave', ['A substance in modern chemistry', 'A kind of precious stone', 'A step in a recipe'], 'Fire is whatever rises and transforms. Water is whatever flows and dissolves. It is about behaviour.', r),
    { ...make.find(pick(ELS, r)), sp: undefined } as Ex,
    { t: 'teach', title: 'Your wheel', text: 'Four empty vessels, one for each element. You will fill them in this unit. Later come seven metals round the middle, and the Stone at the centre.', fig: { base: 'glass', hot: ['metals', 'stone'] } },
    { t: 'tap', ask: 'Tap the place where the Stone will go', ok: 'stone', why: 'The Philosopher’s Stone is what the whole Work is for. You reach it at the end of the course.', fig: { base: 'glass' } },
  ] },
  { id: 'w1-2', title: 'Fire and Water', kind: 'lesson', about: 'The element that climbs and the element that sinks.', lights: 'Fire and Water', els: ['fire', 'water'], pic: { wheel: { base: 'dark', lit: ['fire', 'water'] } }, build: (r) => { const s = shuffle(FACTS.fire.scenes, r), w = shuffle(FACTS.water.scenes, r); return [
    make.meet('fire'), make.does(r, 'fire'),
    make.scene(r, 'fire', s[0]),
    make.meet('water'), make.find('water'), make.does(r, 'water'),
    make.scene(r, 'water', w[0]),
    { t: 'teach', title: 'Opposites', text: 'Fire and Water face each other across the wheel. Fire climbs, and Water sinks. Each can undo the other: water puts out a fire, and fire boils water away.', fig: { base: 'dark', lit: ['fire', 'water'], names: ['fire', 'water'] } },
    make.across(r, 'fire'),
    ...shuffle([make.us(r, 'fire'), make.us(r, 'water')], r),
    ...shuffle([{ ...make.scene(r, 'fire'), quote: s[0] } as Ex, { ...make.scene(r, 'water'), quote: w[0] } as Ex], r),
  ]; } },
  { id: 'w1-3', title: 'Air and Earth', kind: 'lesson', about: 'The element that never keeps still, and the one that stays.', lights: 'Air and Earth', els: ['air', 'earth'], pic: { wheel: { base: 'dark', lit: ['air', 'earth'] } }, build: (r) => { const s = shuffle(FACTS.air.scenes, r), w = shuffle(FACTS.earth.scenes, r); return [
    make.meet('air'), make.does(r, 'air'), make.scene(r, 'air', s[0]),
    make.meet('earth'), make.find('earth'), make.does(r, 'earth'),
    make.scene(r, 'earth', w[0]),
    { t: 'teach', title: 'Opposites again', text: 'Air and Earth face each other too. Air is always on its way somewhere else. Earth stays where it is.', fig: { base: 'dark', lit: ['air', 'earth'], names: ['air', 'earth'] } },
    make.across(r, pick(['air', 'earth'] as El[], r)),
    { ...make.scene(r, 'air'), quote: s[0] } as Ex, make.us(r, 'earth'),
    make.pairs(r, 'does'), make.pairs(r, 'us'),
  ]; } },
  { id: 'w1-4', title: 'Four signs', kind: 'lesson', about: 'The triangles alchemists used to write the elements down.', lights: 'the four signs', pic: { sign: 'fire' }, build: (r) => [
    { t: 'teach', title: 'A secret shorthand', text: 'Alchemists wrote their recipes in signs. It was quicker, and it kept them private. Each element is a triangle.', fig: { base: 'lit', signs: 'all' } },
    { t: 'teach', title: 'Up and down', text: 'Fire points up, the way flames climb. Water points down, the way rain falls and rivers run.', signs: ['fire', 'water'] },
    make.reads(r, 'water'), make.writes(r, 'fire'),
    { t: 'teach', title: 'A line across', text: 'Air rises like Fire, and Earth sinks like Water. A line across the triangle tells them apart.', signs: ['air', 'earth'] },
    make.reads(r, 'air'), make.writes(r, 'earth'),
    make.ask('What do the two signs that point up have in common?', 'Both elements rise', ['Both elements are heavy', 'Both elements are wet', 'Both elements are rare'], 'Fire and Air rise. Water and Earth sink.', r, { fig: { base: 'dark', lit: ['fire', 'air'], signs: ['fire', 'air'] } }),
    { t: 'teach', title: 'All four at once', text: 'Lay Fire over Water and you get a six-pointed star, with all four signs inside it. Alchemists used it for the elements joined together. The same star has other meanings elsewhere, above all in Judaism.', draw: 'six' },
    // the signs not yet asked for in that way round
    make.reads(r, pick(['fire', 'earth'] as const, r)), make.writes(r, pick(['water', 'air'] as const, r)),
    make.pairs(r, 'does', 'sign'),
  ] },
  { id: 'w1-5', title: 'Too much, too little', kind: 'lesson', about: 'What happens in a person when one element takes over, or runs dry.', lights: 'the balance of the four', pic: { flask: 'water' }, build: (r) => { const [a, b, c, d] = shuffle(ELS, r); return [
    { t: 'teach', title: 'A mixture', text: 'Nobody is made of one element. You have all four, and the mixture changes from day to day. Trouble starts when one takes over, or runs dry.', fig: { base: 'tint', lit: ['fire'] } },
    make.duo('fire'), make.much(r, 'fire'),
    make.duo('air'), make.little(r, 'air'),
    make.duo('water'), make.little(r, 'water'),
    make.duo('earth'), make.much(r, 'earth'),
    make.need(r, a), make.need(r, b),
    // the side of it not asked about yet
    c === 'fire' || c === 'earth' ? make.little(r, c) : make.much(r, c), make.need(r, d),
  ]; } },
  { id: 'w1-6', title: 'The fifth element', kind: 'lesson', about: 'Spirit, which has no vessel of its own because it is in all of them.', lights: 'the light at the centre', els: ['spirit'], pic: { flask: 'spirit' }, build: (r) => [
    { t: 'teach', title: 'Something more', text: 'The Greek philosopher Aristotle added a fifth element, finer than the other four. He thought that the sky and the stars were made of it.', el: 'spirit' },
    make.ask('What did Aristotle think the fifth element made up?', 'The sky and the stars', ['The sea', 'The inside of the Earth', 'Living things'], 'The four elements belonged to the Earth. The heavens were made of the fifth.', r, { sp: 'spirit' }),
    { t: 'teach', title: 'Its names', text: 'It has been called aether, Spirit, and the fifth essence. In Latin that is quinta essentia, which gives us the word quintessence.', fig: { base: 'tint', spirit: true } },
    make.ask('What does “quintessence” mean, word for word?', 'Fifth essence', ['First fire', 'Finest gold', 'Hidden stone'], 'Quinta is Latin for fifth. Today the word means the purest example of something.', r, { sp: 'spirit' }),
    { t: 'teach', title: 'Drawing it out', text: 'Alchemists tried to collect it by distilling. They boiled a liquid, cooled the vapour back into drops, and did it again and again, until only the finest part was left.', el: 'spirit' },
    make.ask('How did alchemists try to collect the fifth essence?', 'By distilling, again and again', ['By digging very deep', 'By freezing water', 'By grinding up stones'], 'Each time, something coarse was left behind, and what came over was finer.', r, { sp: 'spirit' }),
    { t: 'teach', title: 'The five-pointed star', text: 'In the five-pointed star, four of the points are the elements. Spirit is the one at the top, set over the rest.', draw: 'five' },
    make.ask('Which point of the star is Spirit?', 'The one at the top', ['The one on the left', 'The one on the right', 'None of them'], 'Spirit stands at the top, with the four elements below it.', r, { sp: 'spirit' }),
    { t: 'tap', ask: 'Tap where Spirit shines on your wheel', ok: 'stone', why: 'Spirit is at the centre, where the light reaches all four vessels. The Stone will go there too.', fig: { base: 'tint' }, sp: 'spirit' },
    make.ask('Why has Spirit no vessel of its own?', 'It is in all four of them', ['It is too heavy to hold', 'It was never found', 'It is the same as Air'], 'Spirit is what the four have in common, and what holds them together.', r, { sp: 'spirit' }),
    make.scene(r, pick(ELS, r)), make.writes(r, pick(ELS, r)),
  ] },
  { id: 'w1-7', title: 'Fill the vessels', kind: 'boss', about: 'Everything in this unit, shuffled together. Finish it, and all four vessels fill with light.', lights: 'all four vessels, full', pic: { wheel: { base: 'lit', spirit: true } }, build: (r) => { const [a, b, c, d] = shuffle(ELS, r), [e, f, g, h] = shuffle(ELS, r); return [
    make.scene(r, a), make.writes(r, b), make.find(c), make.us(r, d),
    make.pairs(r, 'us'), make.need(r, e), make.reads(r, f), make.across(r, g),
    make.ask('Which element has no vessel of its own?', 'Spirit', ['Fire', 'Air', 'Earth'], 'Spirit is in all four of them, so it shines at the centre.', r, { sp: 'spirit' }),
    make.much(r, h), make.scene(r, b), make.little(r, a),
    make.pairs(r, 'does', pick(['name', 'sign'] as const, r)),
  ]; } },
];

const EMERALD: [string, string] = ['14,146,104', '132,240,200'];
export const UNITS: Unit[] = [
  { id: 'w1', name: 'The four elements', line: 'Fire, Air, Water and Earth, and the fifth that joins them', hue: EMERALD, won: ['Four vessels, full', 'You can tell the four elements by what they do, read their signs, and see when there is too much or too little of one.'], lessons: U1 },
  { id: 'w2', name: 'Hot, cold, wet and dry', line: 'How one element turns into another', hue: ['196,70,74', '255,170,156'], lessons: [] },
  { id: 'w3', name: 'Sulphur, Mercury and Salt', line: 'Soul, spirit and body', hue: ['64,116,186', '172,208,255'], lessons: [] },
  { id: 'w4', name: 'The seven metals', line: 'From lead to gold, one for each old planet', hue: ['70,112,128', '176,220,232'], lessons: [] },
  { id: 'w5', name: 'The four colours', line: 'Black, white, yellow and red: the stages of the Work', hue: ['176,40,76', '255,158,172'], lessons: [] },
  { id: 'w6', name: 'Breaking down', line: 'The first six of the twelve operations', hue: ['36,96,140', '136,204,248'], lessons: [] },
  { id: 'w7', name: 'Building up', line: 'The last six of the twelve operations', hue: ['130,58,150', '224,166,248'], lessons: [] },
  { id: 'w8', name: 'Alchemy in the tarot', line: 'The four suits, and the cards that carry the Work', hue: ['44,86,200', '160,186,255'], lessons: [] },
  { id: 'w9', name: 'Alchemy in the sky', line: 'The elements of the signs, and the metals of the planets', hue: ['72,76,190', '182,186,255'], lessons: [] },
  { id: 'w10', name: 'The Great Work', line: 'The Stone, and a reading of your own', hue: EMERALD, lessons: [] },
];
export const LESSONS = UNITS.flatMap((u) => u.lessons);
export const lessonById = (id: string) => LESSONS.find((l) => l.id === id);
export const unitOf = (id: string) => UNITS.find((u) => u.lessons.some((l) => l.id === id))!;
export const nextLesson = (done: Record<string, unknown>) => LESSONS.find((l) => !done[l.id]) ?? null;
export const isOpen = (id: string, done: Record<string, unknown>) => { const i = LESSONS.findIndex((l) => l.id === id); return i === 0 || (i > 0 && !!done[LESSONS[i - 1].id]); };
/** The last lesson of each unit, in order; a unit not yet written has none. */
export const ENDS = UNITS.map((u) => u.lessons[u.lessons.length - 1]?.id ?? `${u.id}-end`);

/** The elements met so far, with the fifth last. */
export const metEls = (done: Record<string, unknown>): Any[] => LESSONS.filter((x) => done[x.id]).flatMap((x) => x.els ?? []);
/** The learner's wheel, as far as it has been filled. */
export function mapOf(done: Record<string, unknown>): Fig {
  const met = metEls(done), four = ELS.filter((e) => met.includes(e)), full = !!done['w1-7'];
  return { base: done['w1-1'] ? 'glass' : 'dark', ...(full ? { lit: ELS } : { tint: four }), names: four, spirit: met.includes('spirit') };
}
export const signsKnown = (done: Record<string, unknown>) => !!done['w1-4'];

/** A practice round of eight questions, on what has been learned so far. */
export const canPractise = (done: Record<string, unknown>) => !!done['w1-3'];
export function buildPractice(done: Record<string, unknown>, known: Record<string, { b: number }>, r: Rng): Ex[] {
  const weak = shuffle(ELS, r).sort((a, b) => (known[`el-${a}`]?.b ?? 0) - (known[`el-${b}`]?.b ?? 0)), at = (i: number) => weak[i % 4];
  const more = shuffle([() => make.us(r, at(1)), () => make.does(r, at(2)), () => make.across(r, at(3)), ...(done['w1-4'] ? [() => make.reads(r, at(0)), () => make.writes(r, at(1))] : []), ...(done['w1-5'] ? [() => make.much(r, at(2)), () => make.little(r, at(3)), () => make.need(r, at(0))] : []),
    ...(done['w1-6'] ? [() => make.ask('Which element has no vessel of its own?', 'Spirit', ['Fire', 'Air', 'Earth'], 'Spirit is in all four of them, so it shines at the centre.', r, { sp: 'spirit' })] : [])], r).slice(0, 3).map((f) => f());
  const first = make.scene(r, at(0)) as Extract<Ex, { t: 'choice' }>;
  return [...shuffle([first, make.scene(r, at(1)), make.find(at(2)), make.scene(r, at(0), first.quote), ...more], r), make.pairs(r, pick(['does', 'us'] as const, r), done['w1-4'] ? pick(['name', 'sign'] as const, r) : 'name')];
}
export { ELS, FACTS, nameOf, type Any, type El };
