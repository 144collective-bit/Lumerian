// The Work: the alchemy course. Ten units go from the four elements to the Philosopher's Stone, and end with the learner's own
// reading. Lessons are built with the random source passed in, so they come out differently each time and the tests can check
// every one they could make.
import { ELS, FACTS, MADE, METAL, METALS, LATER, OP, OPS, OPPOSITE, SIX, acrossFrom, PRINCIPLES, PRINS, QUALITIES, QUALS, STAGE, STAGES, TEMPERS, TURNS, madeOf, nameOf, prinOf, turned, type Any, type El, type Metal, type Op, type Prin, type Qual, type Stage, type Sub } from './facts';
import type { Fig } from './vessels';

export type Rng = () => number;
export interface Opt { label: string; /** An element's flask, or its sign, shown with the words or in place of them. */ el?: Sub; sign?: El; /** A quality, with a drop of its light. */ q?: Qual; /** A metal, or the planet of one, as a small picture. */ m?: Metal; orb?: Metal; /** A colour of the Work, with its vessel. */ st?: Stage; /** An operation, with its glassware; a sign of the zodiac. */ op?: Op; zo?: string }
export type Ex =
  /** Something new: with the wheel, one element shown large, a sign or two, a drawing, or what too much and too little of an element look like. */
  | { t: 'teach'; title: string; text: string; fig?: Fig; el?: Any; signs?: El[]; draw?: 'six' | 'five'; duo?: El; /** An element between its two qualities, one becoming another, or a temperament. */ mix?: El; turn?: (typeof TURNS)[number]; temper?: El; /** One of the three principles; the burning log, or one part of it; all three with a word each; the King, the Queen or their wedding. */ pr?: Prin; burn?: Prin | 'all'; trio?: 'name' | 'part'; royal?: 'sulphur' | 'mercury' | 'wed'; /** A metal beside its planet, or alone; the planets in their ring; the ladder from lead to gold; the cards of some metals. */ mt?: Metal; alone?: boolean; ring?: 'planet' | 'metal' | 'day'; ladder?: boolean; cards?: Metal[]; /** The closed vessel in one colour; all four in a row; a colour with its metal, or with its card. */ egg?: Stage | 'raw'; row?: 'name' | 'latin'; kin?: Stage; face?: Stage; /** An operation at work, with its sign, or with its card; the six together. */ op?: Op; zo?: Op; trump?: Op; rack?: Op[]; /** An operation and the one across the zodiac. */ duel?: Op }
  /** `pics` says that the answers are pictures alone; `art` is what stands above the question. */
  | { t: 'choice'; ask: string; opts: Opt[]; a: number; why: string; fig?: Fig; quote?: string; sp?: Any; /** The quality it is about, or the principle. */ ql?: Qual; pr?: Prin; /** The metal it is about, or the colour. */ mt?: Metal; st?: Stage; /** The operation. */ op?: Op; pics?: boolean; art?: { sign: El } | { el: Sub } | { m: Metal } | { orb: Metal } | { card: Metal } | { ring: 'planet' } | { st: Stage } | { face: Stage } | { op: Op } | { zo: Op } | { trump: Op } }
  /** Tap a vessel on the wheel, or the place at its centre. */
  | { t: 'tap'; ask: string; ok: El | 'stone'; /** Another vessel that is just as right. */ also?: El; why: string; fig: Fig; sp?: Any; ql?: Qual; pr?: Prin }
  | { t: 'pairs'; ask: string; by: 'name' | 'sign'; pairs: { el: El | Prin | Metal | Stage | Op; r: string }[]; why: string }
  /** Match the metal: the seven planets stand in a ring, and each metal in turn is carried to its own. */
  | { t: 'match'; ask: string; metals: Metal[]; why: string };
export const SCORED = (x: Ex) => x.t !== 'teach';
/** The small picture of a lesson: the wheel, a flask or a sign. */
export type Pic = { wheel: Fig } | { flask: Sub } | { sign: El } | { metal: Metal } | { stone: Stage | 'raw' } | { op: Op };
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

// ---------- Unit 2: hot, cold, wet and dry ----------
const cap = (s: string) => s[0].toUpperCase() + s.slice(1), drop = (q: Qual): Opt => ({ label: QUALITIES[q].name, q }), notQ = (q: Qual) => QUALS.filter((x) => x !== q);
const both = (a: El, b: El) => { const [x, y] = ELS.indexOf(a) < ELS.indexOf(b) ? [a, b] : [b, a]; return `${nameOf(x)} and ${nameOf(y)}`; };
const becomes = (q: Qual) => `${QUALITIES[q].name} becomes ${QUALITIES[q].other}`;
export const makeQ = {
  meet: (q: Qual): Ex => ({ t: 'teach', title: QUALITIES[q].name, text: QUALITIES[q].line, fig: { base: 'dark', lit: QUALITIES[q].els, names: QUALITIES[q].els, quals: [q], bright: true, words: true } }),
  /** One of a pair, or one of the four. */
  side: (r: Rng, q: Qual, scene: string): Ex => { const o = QUALITIES[q].other, [a, b] = QUALS.indexOf(q) < QUALS.indexOf(o) ? [q, o] : [o, q]; return { t: 'choice', ask: `${QUALITIES[a].name} or ${b}?`, quote: scene, ...mix(drop(q), [drop(o)], r), why: QUALITIES[q].line, ql: q }; },
  scene: (r: Rng, q: Qual, not?: string): Ex => ({ t: 'choice', ask: 'Which quality is at work?', quote: pick(QUALITIES[q].scenes.filter((s) => s !== not), r), ...mix(drop(q), notQ(q).map(drop), r), why: QUALITIES[q].line, ql: q }),
  does: (r: Rng, q: Qual): Ex => make.ask(`What does ${QUALITIES[q].noun} do?`, QUALITIES[q].does, notQ(q).map((x) => QUALITIES[x].does), QUALITIES[q].line, r, { ql: q, fig: { base: 'dark', lit: QUALITIES[q].els, quals: [q], bright: true } }),
  tap: (q: Qual): Ex => ({ t: 'tap', ask: `Tap a vessel that is ${q}`, ok: QUALITIES[q].els[0], also: QUALITIES[q].els[1], why: `${both(...QUALITIES[q].els)} are both ${q}.`, ql: q, fig: { base: 'tint' } }),
  two: (r: Rng, q: Qual): Ex => make.ask(`Which two elements are ${q}?`, both(...QUALITIES[q].els), notQ(q).map((x) => both(...QUALITIES[x].els)), `${both(...QUALITIES[q].els)} are ${q}. ${both(...QUALITIES[QUALITIES[q].other].els)} are ${QUALITIES[q].other}.`, r, { ql: q }),
  mix: (e: El): Ex => ({ t: 'teach', title: nameOf(e), text: `${nameOf(e)} is ${madeOf(e)}. ${{ fire: 'It leaps up, and it stays itself: nothing mixes with a flame.', air: 'It rises, and it fills whatever space you give it.', water: 'It sinks, and it takes the shape of whatever holds it.', earth: 'It settles, and it keeps the shape it has.' }[e]}`, mix: e }),
  made: (r: Rng, e: El): Ex => ({ ...make.ask(`What is ${nameOf(e)} made of?`, cap(madeOf(e)), rest(e).map((x) => cap(madeOf(x))), `${nameOf(e)} is ${madeOf(e)}.`, r, { sp: e, art: { el: e } }) }),
  which: (r: Rng, e: El): Ex => ({ t: 'choice', ask: `Which element is ${madeOf(e)}?`, ...mix(flask(e), rest(e).map(flask), r), why: `${nameOf(e)} is ${madeOf(e)}.`, sp: e }),
  share: (r: Rng, q: Qual): Ex => ({ t: 'choice', ask: `What do ${both(...QUALITIES[q].els)} share?`, ...mix(drop(q), notQ(q).map(drop), r), why: `${both(...QUALITIES[q].els)} are both ${q}.`, ql: q, fig: { base: 'dark', lit: QUALITIES[q].els, names: QUALITIES[q].els } }),
  apart: (r: Rng, e: El): Ex => make.ask('Which two have nothing in common?', both(e, OPPOSITE[e]), shuffle(QUALS, r).slice(0, 3).map((q) => both(...QUALITIES[q].els)), `${nameOf(e)} is ${madeOf(e)}, and ${nameOf(OPPOSITE[e])} is ${madeOf(OPPOSITE[e])}.`, r),
  turn: (t: (typeof TURNS)[number]): Ex => ({ t: 'teach', title: `${nameOf(t.from)} to ${nameOf(t.to)}`, text: `${nameOf(t.from)} is ${madeOf(t.from)}. ${becomes(t.q)}, and you have ${nameOf(t.to)}. ${t.like}`, turn: t }),
  becomes: (r: Rng, e: El, q: Qual): Ex => { const to = turned(e, q); return { t: 'choice', ask: `${nameOf(e)} is ${madeOf(e)}. ${becomes(q)}. What is it now?`, ...mix(flask(to), rest(to).filter((x) => x !== e).map(flask), r), why: `${cap(madeOf(to))}: that is ${nameOf(to)}.`, sp: to, art: { el: e } }; },
  change: (r: Rng, e: El, q: Qual): Ex => { const to = turned(e, q); return make.ask(`What turns ${nameOf(e)} into ${nameOf(to)}?`, becomes(q), notQ(q).map(becomes), `${nameOf(e)} is ${madeOf(e)}, and ${nameOf(to)} is ${madeOf(to)}. Only one thing has to change.`, r, { sp: to, art: { el: e } }); },
  like: (r: Rng, t: (typeof TURNS)[number]): Ex => ({ ...make.ask('Which change is this?', `${nameOf(t.from)} to ${nameOf(t.to)}`, TURNS.filter((x) => x !== t).map((x) => `${nameOf(x.from)} to ${nameOf(x.to)}`), `${becomes(t.q)}, so ${nameOf(t.from)} turns into ${nameOf(t.to)}.`, r), quote: t.like } as Ex),
  temper: (e: El): Ex => ({ t: 'teach', title: TEMPERS[e].name, text: `People with too much ${nameOf(e)} in them were called ${TEMPERS[e].name.toLowerCase()}: ${TEMPERS[e].like.toLowerCase()}.`, temper: e }),
  person: (r: Rng, e: El, scene?: string): Ex => ({ t: 'choice', ask: 'Which temperament is this?', quote: scene ?? pick(TEMPERS[e].scenes, r), ...mix({ label: TEMPERS[e].name }, rest(e).map((x) => ({ label: TEMPERS[x].name })), r), why: `${TEMPERS[e].name}: ${TEMPERS[e].like.toLowerCase()}.`, sp: e }),
  ofWhat: (r: Rng, e: El): Ex => ({ t: 'choice', ask: `Which element made a person ${TEMPERS[e].name.toLowerCase()}?`, ...mix(flask(e), rest(e).map(flask), r), why: `${TEMPERS[e].name} people were said to have too much ${nameOf(e)} in them: ${TEMPERS[e].like.toLowerCase()}.`, sp: e }),
  today: (r: Rng, e: El): Ex => make.ask(`What does “${TEMPERS[e].name.toLowerCase()}” mean today?`, TEMPERS[e].now, rest(e).map((x) => TEMPERS[x].now), `The medicine has gone, but the word has stayed. ${TEMPERS[e].name}: ${TEMPERS[e].now.toLowerCase()}.`, r, { sp: e }),
  pairs: (r: Rng, of: 'made' | 'temper'): Ex => { const say = (e: El) => (of === 'made' ? cap(madeOf(e)) : TEMPERS[e].name); return { t: 'pairs', by: 'name', ask: of === 'made' ? 'Match each element to its two qualities' : 'Match each element to its temperament', pairs: shuffle(ELS, r).map((el) => ({ el, r: say(el) })), why: `${ELS.map((e) => `${nameOf(e)}: ${say(e).toLowerCase()}`).join('; ')}.` }; },
};
const ALL_ROUND: Fig = { base: 'lit', names: 'all', quals: QUALS, bright: true, words: true };
const U2: Lesson[] = [
  { id: 'w2-1', title: 'Hot and cold', kind: 'lesson', about: 'The first pair of qualities: the two that make things happen.', lights: 'the light of hot and cold', pic: { wheel: { base: 'tint', quals: ['hot', 'cold'], bright: true } }, build: (r) => { const h = shuffle(QUALITIES.hot.scenes, r), c = shuffle(QUALITIES.cold.scenes, r); return [
    { t: 'teach', title: 'What elements are made of', text: 'Each element is made of two simpler things, called qualities. There are only four of them: hot, cold, wet and dry.', fig: ALL_ROUND },
    makeQ.meet('hot'), makeQ.does(r, 'hot'), makeQ.side(r, 'hot', h[0]),
    makeQ.meet('cold'), makeQ.does(r, 'cold'), makeQ.side(r, 'cold', c[0]),
    { t: 'teach', title: 'The pair that acts', text: 'Hot and cold were called the active qualities, because they do something to whatever they touch. Heat opens it out, and cold draws it in.', fig: { base: 'tint', quals: ['hot', 'cold'], bright: true, words: true } },
    make.ask('Why were hot and cold called active?', 'They change whatever they touch', ['They never stay in one place', 'They can only be felt outdoors', 'They were found first'], 'Heat opens things out, and cold draws them in. Either way, something happens.', r),
    makeQ.tap('hot'), makeQ.two(r, 'cold'),
    ...shuffle([makeQ.side(r, 'hot', h[1]), makeQ.side(r, 'cold', c[1])], r),
  ]; } },
  { id: 'w2-2', title: 'Wet and dry', kind: 'lesson', about: 'The second pair: what gives way, and what holds firm.', lights: 'the light of wet and dry', pic: { wheel: { base: 'tint', quals: ['wet', 'dry'], bright: true } }, build: (r) => { const w = shuffle(QUALITIES.wet.scenes, r), d = shuffle(QUALITIES.dry.scenes, r); return [
    makeQ.meet('wet'), makeQ.does(r, 'wet'), makeQ.side(r, 'wet', w[0]),
    { t: 'teach', title: 'Why Air is wet', text: 'It sounds odd, but wet does not only mean damp here. Air spreads out to fit any room you put it in, so alchemists counted it as wet, like Water.', el: 'air' },
    make.ask('Why did alchemists call Air wet?', 'It takes the shape of whatever holds it', ['It always has rain in it', 'It feels cool on the skin', 'It is heavier than it looks'], 'Wet means having no shape of your own. That is true of Air and of Water.', r, { sp: 'air' }),
    makeQ.meet('dry'), makeQ.does(r, 'dry'), makeQ.side(r, 'dry', d[0]),
    { t: 'teach', title: 'The pair that answers', text: 'Wet and dry were called the passive qualities. They are how a thing answers when something acts on it: it gives way, or it holds firm.', fig: { base: 'tint', quals: ['wet', 'dry'], bright: true, words: true } },
    makeQ.tap('dry'), makeQ.two(r, 'wet'),
    ...shuffle([makeQ.scene(r, 'wet', w[0]), makeQ.scene(r, 'dry', d[0]), makeQ.scene(r, pick(['hot', 'cold'] as const, r))], r),
  ]; } },
  { id: 'w2-3', title: 'Two for each', kind: 'lesson', about: 'Which two qualities make each element, and what neighbours share.', lights: 'the pair in every vessel', pic: { wheel: { base: 'lit', quals: QUALS, bright: true } }, build: (r) => { const [a, b, c, d] = shuffle(ELS, r), q = shuffle(QUALS, r); return [
    { t: 'teach', title: 'Read the edges', text: 'Look at the light round your wheel. Every vessel stands between two qualities, and those are the two it is made of.', fig: ALL_ROUND },
    makeQ.mix('fire'), makeQ.mix('air'), makeQ.made(r, pick(['fire', 'air'] as const, r)),
    makeQ.mix('water'), makeQ.mix('earth'), makeQ.made(r, pick(['water', 'earth'] as const, r)),
    makeQ.which(r, a), makeQ.which(r, b),
    { t: 'teach', title: 'Neighbours and opposites', text: 'Vessels side by side share one quality. Fire and Air are both hot. Vessels facing each other share nothing, which is why they are opposites.', fig: { base: 'dark', lit: ['fire', 'air'], names: ['fire', 'air'], quals: ['hot'], bright: true, words: true } },
    makeQ.share(r, q[0]), makeQ.share(r, q[1]), makeQ.apart(r, pick([c, d], r)),
    makeQ.pairs(r, 'made'),
  ]; } },
  { id: 'w2-4', title: 'One becomes another', kind: 'lesson', about: 'Change one quality, and one element turns into the next.', lights: 'the way round the wheel', pic: { wheel: { base: 'dark', lit: ['fire', 'air'], quals: ['hot'], bright: true } }, build: (r) => { const t = shuffle(TURNS, r), back = pick(ELS, r), q = MADE[back].find((x) => !TURNS.some((y) => y.from === back && y.q === x))!; return [
    { t: 'teach', title: 'Change one thing', text: 'An element is only two qualities. Change one of them, and you have a different element. This is how one thing turns into another.', fig: ALL_ROUND },
    makeQ.turn(TURNS[0]), makeQ.turn(TURNS[1]), makeQ.like(r, pick(TURNS.slice(0, 2), r)),
    makeQ.turn(TURNS[2]), makeQ.turn(TURNS[3]), makeQ.like(r, pick(TURNS.slice(2), r)),
    makeQ.becomes(r, t[0].from, t[0].q), makeQ.change(r, t[1].from, t[1].q),
    { t: 'teach', title: 'Why alchemists had hope', text: 'If Water can turn into Earth, perhaps one metal can turn into another. Lead might only need its mixture put right. This idea is what kept the furnaces burning.', fig: { base: 'tint', hot: ['metals'], quals: QUALS } },
    make.ask('Why did alchemists think lead could change?', 'Its mixture of qualities could be changed', ['It melts more easily than other metals', 'It was once found turning by itself', 'It is the rarest of the metals'], 'If everything is a mixture of the same few qualities, then changing the mixture changes the thing.', r),
    makeQ.becomes(r, back, q), makeQ.change(r, t[2].from, t[2].q),
  ]; } },
  { id: 'w2-5', title: 'Four temperaments', kind: 'lesson', about: 'The old idea that each person has a leading element, and the words it left us.', lights: 'the four temperaments', pic: { flask: 'air' }, build: (r) => { const [a, b, c, d] = shuffle(ELS, r); return [
    { t: 'teach', title: 'Four kinds of people', text: 'Doctors once used the same four for the body. They said that everyone has a mixture of four fluids, and that the leading one shapes what you are like.', fig: { base: 'lit', names: 'all', quals: QUALS } },
    makeQ.temper('fire'), makeQ.temper('air'), makeQ.person(r, pick(['fire', 'air'] as const, r)),
    makeQ.temper('water'), makeQ.temper('earth'), makeQ.person(r, pick(['water', 'earth'] as const, r)),
    { t: 'teach', title: 'Not medicine any more', text: 'This was taught for well over a thousand years, and it was wrong about the body. Doctors gave it up long ago. The four words are still with us.', fig: { base: 'tint', quals: QUALS } },
    make.ask('Do doctors still use the four temperaments?', 'No, but we still use the words', ['Yes, in most hospitals', 'Yes, but only for children', 'No, and the words are forgotten too'], 'It is a piece of history. It survives in words such as sanguine and melancholic.', r),
    makeQ.today(r, a), makeQ.ofWhat(r, b), makeQ.ofWhat(r, c), makeQ.today(r, d),
    makeQ.pairs(r, 'temper'),
  ]; } },
  { id: 'w2-6', title: 'The whole wheel', kind: 'boss', about: 'Everything in this unit, shuffled together. Finish it, and all four lights come up to full.', lights: 'all four lights, full', pic: { wheel: { base: 'lit', quals: QUALS, bright: true, spirit: true } }, build: (r) => { const [a, b, c, d] = shuffle(ELS, r), [p, q, s, u] = shuffle(QUALS, r), [t, v, w] = shuffle(TURNS, r); return [
    makeQ.scene(r, p), makeQ.which(r, a), makeQ.tap(q), makeQ.person(r, b),
    makeQ.pairs(r, 'made'), makeQ.becomes(r, t.from, t.q), makeQ.share(r, s), makeQ.today(r, c),
    makeQ.like(r, v), makeQ.scene(r, u), makeQ.made(r, d), makeQ.change(r, w.from, w.q),
    makeQ.pairs(r, 'temper'),
  ]; } },
];

// ---------- Unit 3: Sulphur, Mercury and Salt ----------
const jar = (p: Prin): Opt => ({ label: PRINCIPLES[p].name, el: p }), others = (p: Prin) => PRINS.filter((x) => x !== p);
const partOf = (p: Prin) => `the ${PRINCIPLES[p].part.toLowerCase()}`, low = (s: string) => s[0].toLowerCase() + s.slice(1);
export const makeP = {
  meet: (p: Prin): Ex => ({ t: 'teach', title: PRINCIPLES[p].name, text: `${PRINCIPLES[p].line} Alchemists called it ${partOf(p)} of the thing.`, pr: p }),
  log: (p: Prin, text: string): Ex => ({ t: 'teach', title: `The ${PRINCIPLES[p].log.toLowerCase()} is ${PRINCIPLES[p].name}`, text, burn: p }),
  /** The three are only three, so each of these offers all of them. */
  ofLog: (r: Rng, p: Prin): Ex => ({ t: 'choice', ask: `Which of the three is the ${PRINCIPLES[p].log.toLowerCase()}?`, ...mix(jar(p), others(p).map(jar), r), why: PRINCIPLES[p].line, pr: p }),
  does: (r: Rng, p: Prin): Ex => ({ ...make.ask(`What does ${PRINCIPLES[p].name} do in a thing?`, PRINCIPLES[p].does, others(p).map((x) => PRINCIPLES[x].does), PRINCIPLES[p].line, r, { pr: p, art: { el: p } }) }),
  part: (r: Rng, p: Prin): Ex => ({ t: 'choice', ask: `Which one is ${partOf(p)} of a thing?`, ...mix(jar(p), others(p).map(jar), r), why: `${PRINCIPLES[p].name} is ${partOf(p)}. It ${low(PRINCIPLES[p].does).replace(',', '')}.`, pr: p }),
  scene: (r: Rng, p: Prin, not?: string): Ex => ({ t: 'choice', ask: 'Which of the three is this?', quote: pick(PRINCIPLES[p].scenes.filter((s) => s !== not), r), ...mix(jar(p), others(p).map(jar), r), why: PRINCIPLES[p].line, pr: p }),
  goes: (r: Rng, e: El): Ex => ({ t: 'choice', ask: `Which of the three goes with ${nameOf(e)}?`, ...mix(jar(prinOf(e)), others(prinOf(e)).map(jar), r), why: `${PRINCIPLES[prinOf(e)].name} goes with ${PRINCIPLES[prinOf(e)].els.map(nameOf).join(' and ')}.`, pr: prinOf(e), art: { el: e } }),
  us: (p: Prin): Ex => ({ t: 'teach', title: `${PRINCIPLES[p].name} in us`, text: `${PRINCIPLES[p].us}. ${PRINCIPLES[p].inUs}`, pr: p }),
  isUs: (r: Rng, p: Prin): Ex => ({ ...make.ask(`What is ${PRINCIPLES[p].name} in a person?`, PRINCIPLES[p].us, others(p).map((x) => PRINCIPLES[x].us), `${PRINCIPLES[p].us}. ${PRINCIPLES[p].inUs}`, r, { pr: p, art: { el: p } }) }),
  person: (r: Rng, p: Prin, not?: string): Ex => ({ t: 'choice', ask: 'Which of the three is strong here?', quote: pick(PRINCIPLES[p].people.filter((s) => s !== not), r), ...mix(jar(p), others(p).map(jar), r), why: `${PRINCIPLES[p].name} in us: ${low(PRINCIPLES[p].us)}.`, pr: p }),
  crown: (r: Rng, p: 'sulphur' | 'mercury'): Ex => ({ t: 'choice', ask: p === 'sulphur' ? 'Who is the Red King?' : 'Who is the White Queen?', ...mix(jar(p), others(p).map(jar), r), why: 'The Red King is Sulphur, and the White Queen is Mercury.', pr: p }),
  wed: (r: Rng): Ex => make.ask('What does the wedding of King and Queen mean?', 'Two opposites become one', ['One of them has won', 'A feast at the end of the Work', 'Two metals are being weighed'], 'Neither is lost. What was two is now one thing, with the best of both.', r),
  pairs: (r: Rng, of: 'log' | 'part' | 'us' | 'does'): Ex => ({ t: 'pairs', by: 'name', ask: { log: 'Match each of the three to the burning log', part: 'Match each of the three to its part', us: 'Match each of the three to what it is in us', does: 'Match each of the three to what it does' }[of], pairs: shuffle(PRINS, r).map((el) => ({ el, r: PRINCIPLES[el][of] })), why: `${PRINS.map((p) => `${PRINCIPLES[p].name}: ${low(PRINCIPLES[p][of])}`).join('; ')}.` }),
};
const core = (prins: Prin[], one = false): Fig => ({ base: 'tint', prins, one });
const U3: Lesson[] = [
  { id: 'w3-1', title: 'The burning log', kind: 'lesson', about: 'Watch a log burn, and see the three things it was made of all along.', lights: 'three faint lights in the middle', pic: { wheel: core([]) }, build: (r) => { const [a, b, c] = shuffle(PRINS, r); return [
    { t: 'teach', title: 'Three in everything', text: 'The four elements say how things behave. Alchemists also saw three parts in every single thing, and called them Sulphur, Mercury and Salt.', trio: 'name' },
    { t: 'teach', title: 'Watch a log burn', text: 'Three things come out of it: flame, smoke and ash. Alchemists thought that all three had been hidden in the wood from the start.', burn: 'all' },
    makeP.log('sulphur', 'Sulphur is whatever burns in a thing. It gives a thing its heat, its colour and its scent.'),
    makeP.ofLog(r, 'sulphur'),
    makeP.log('mercury', 'Mercury is whatever rises and flies off. It is light and quick, and you cannot keep hold of it.'),
    makeP.ofLog(r, 'mercury'),
    makeP.log('salt', 'Salt is whatever is left when the fire is out. It does not burn, and it does not fly away.'),
    makeP.ofLog(r, 'salt'),
    { t: 'teach', title: 'Not from the cupboard', text: 'These are old names for three ways that things behave. They do not mean the yellow powder, the liquid metal or the salt on your table.', trio: 'name' },
    make.ask('What did alchemists mean by Salt?', 'Whatever stays when the rest has gone', ['Something you put on food', 'A powder for lighting fires', 'Anything found in the sea'], 'It is a name for the part that lasts, in wood, in metal or in anything else.', r, { pr: 'salt', art: { el: 'salt' } }),
    ...[a, b, c].slice(0, 2).map((p) => makeP.scene(r, p)),
    makeP.pairs(r, 'log'),
  ]; } },
  { id: 'w3-2', title: 'Sulphur, the soul', kind: 'lesson', about: 'The part that burns, and makes a thing itself.', lights: 'the red light of Sulphur', pic: { flask: 'sulphur' }, build: (r) => { const s = shuffle(PRINCIPLES.sulphur.scenes, r); return [
    makeP.meet('sulphur'), makeP.does(r, 'sulphur'), makeP.scene(r, 'sulphur', s[0]),
    { t: 'teach', title: 'What soul means here', text: 'It means character: the scent of a rose, the colour of a ruby, the sharp taste of a lemon. Take that away, and it could be anything.', pr: 'sulphur' },
    make.ask('What is the Sulphur of a rose?', 'Its scent and colour', ['Its stem and thorns', 'The water inside it'], 'The scent and the colour are what make it a rose, and not some other plant.', r, { pr: 'sulphur', art: { el: 'sulphur' } }),
    { t: 'teach', title: 'It goes with Fire', text: 'Sulphur is hot and dry, as Fire is. Alchemists also gave it to the Sun, which warms everything and makes things grow.', fig: { base: 'dark', lit: ['fire'], names: ['fire'], prins: ['sulphur'] } },
    makeP.goes(r, 'fire'),
    { t: 'teach', title: 'Rough and clean', text: 'Rough Sulphur was said to flare up and smell foul. Cleaned by the Work, it burned with a steady light. The aim was never to put it out.', pr: 'sulphur' },
    make.ask('What did alchemists want to do with rough Sulphur?', 'Clean it, so that it burns steadily', ['Put it out for good', 'Keep it away from the furnace', 'Let it burn as wildly as it can'], 'The fire in a thing is worth keeping. It only needs to be made clear.', r, { pr: 'sulphur' }),
    makeP.part(r, 'sulphur'), { ...makeP.scene(r, 'sulphur'), quote: s[0] } as Ex,
  ]; } },
  { id: 'w3-3', title: 'Mercury, the spirit', kind: 'lesson', about: 'The quick part, which joins the other two together.', lights: 'the silver light of Mercury', pic: { flask: 'mercury' }, build: (r) => { const s = shuffle(PRINCIPLES.mercury.scenes, r); return [
    makeP.meet('mercury'), makeP.does(r, 'mercury'), makeP.scene(r, 'mercury', s[0]),
    { t: 'teach', title: 'Named after quicksilver', text: 'Quicksilver is a metal that is liquid in the hand. It runs, splits into beads and will not keep a shape. It is also poisonous, so please admire it from here.', pr: 'mercury' },
    make.ask('Why was quicksilver a good picture for Mercury?', 'It runs, and never keeps a shape', ['It is the heaviest metal', 'It burns with a bright flame', 'It grows in the ground like a plant'], 'Mercury is the part that moves. Quicksilver is a metal that cannot keep still.', r, { pr: 'mercury', art: { el: 'mercury' } }),
    { t: 'teach', title: 'The go-between', text: 'Mercury carries the soul into the body. Without it, Sulphur and Salt could never meet. That is why many alchemists called it the most important of the three.', trio: 'part' },
    make.ask('What is Mercury’s work among the three?', 'It joins the other two', ['It keeps them apart', 'It burns them both away', 'It weighs one against the other'], 'It moves between them, and so it can bring them together.', r, { pr: 'mercury' }),
    { t: 'teach', title: 'Not the fifth element', text: 'You have met Spirit already, at the centre of your wheel. Here the word is smaller. It means a breath or a vapour, as when strong drink is called spirits.', pr: 'mercury' },
    make.ask('What does “spirit” mean when it is said of Mercury?', 'A breath or a vapour', ['A ghost', 'The fifth element', 'A good mood'], 'Strong drink is called spirits because it was made by catching the vapour.', r, { pr: 'mercury' }),
    makeP.goes(r, pick(['air', 'water'] as const, r)),
    makeP.part(r, 'mercury'), { ...makeP.scene(r, 'mercury'), quote: s[0] } as Ex,
  ]; } },
  { id: 'w3-4', title: 'Salt, the body', kind: 'lesson', about: 'The part that stays, and gives a thing its form.', lights: 'the white light of Salt', pic: { flask: 'salt' }, build: (r) => { const s = shuffle(PRINCIPLES.salt.scenes, r); return [
    makeP.meet('salt'), makeP.does(r, 'salt'), makeP.scene(r, 'salt', s[0]),
    { t: 'teach', title: 'It makes things last', text: 'People have always salted food to keep it through the winter. Alchemists saw the same thing in their own Salt: it holds a thing together, and makes it last.', pr: 'salt' },
    make.ask('What would a thing be like without any Salt?', 'It would have nothing to hold it together', ['It would have no colour or scent', 'It would never move at all', 'It would be far too heavy'], 'Salt is the body. Without one, there is nothing for you to hold.', r, { pr: 'salt', art: { el: 'salt' } }),
    { t: 'teach', title: 'It goes with Earth', text: 'Salt is cold and dry, as Earth is, and it keeps its own shape. Mercury goes with Air and Water, the two that take any shape.', fig: { base: 'dark', lit: ['earth'], names: ['earth'], prins: ['salt'] } },
    makeP.goes(r, 'earth'),
    { t: 'teach', title: 'All three are needed', text: 'With no Salt, a thing burns up and is gone. With no Sulphur, it is only grey ash. With no Mercury, the two never meet.', trio: 'part' },
    make.ask('Which is missing, if all you have is grey ash?', 'Sulphur and Mercury', ['Salt and Sulphur', 'Mercury and Salt'], 'Ash is Salt on its own. The flame and the smoke have both gone.', r, { pr: 'salt' }),
    { ...makeP.scene(r, 'salt'), quote: s[0] } as Ex, makeP.scene(r, pick(['sulphur', 'mercury'] as const, r)),
    makeP.pairs(r, 'part'),
  ]; } },
  { id: 'w3-5', title: 'King, Queen and you', kind: 'lesson', about: 'The most famous wedding in alchemy, and the same three parts in a person.', lights: 'a wedding at the centre', pic: { wheel: core(PRINS) }, build: (r) => { const [a, b] = shuffle(PRINS, r); return [
    { t: 'teach', title: 'The Red King', text: 'Alchemists often drew pictures in place of plain words. Sulphur became a king dressed in red, as hot and bright as the Sun.', royal: 'sulphur' },
    { t: 'teach', title: 'The White Queen', text: 'Mercury became a queen dressed in white, cool and always changing, like the Moon.', royal: 'mercury' },
    makeP.crown(r, pick(['sulphur', 'mercury'] as const, r)),
    { t: 'teach', title: 'The wedding', text: 'When the King and Queen marry, two opposites become one, and neither is lost. Some old pictures show them as one person with two crowned heads.', royal: 'wed' },
    makeP.wed(r),
    makeP.us('sulphur'), makeP.us('mercury'), makeP.us('salt'),
    makeP.isUs(r, a), makeP.person(r, a), makeP.person(r, b),
    make.ask('What might joining King and Queen look like in a person?', 'Doing what you love, with a clear head', ['Never wanting anything', 'Winning every argument', 'Keeping the same habits for life'], 'What you want and how you think are pulling the same way.', r),
    makeP.pairs(r, 'us'),
  ]; } },
  { id: 'w3-6', title: 'Three in one', kind: 'boss', about: 'Everything in this unit, shuffled together. Finish it, and the three lights run into one.', lights: 'three lights, run together', pic: { wheel: { base: 'lit', prins: PRINS, one: true } }, build: (r) => { const [a, b, c] = shuffle(PRINS, r), s = pick(PRINCIPLES[a].scenes, r), p = pick(PRINCIPLES[b].people, r); return [
    { ...makeP.scene(r, a), quote: s } as Ex, makeP.does(r, b), makeP.goes(r, pick(ELS, r)), makeP.part(r, c),
    makeP.pairs(r, pick(['log', 'does'] as const, r)), makeP.crown(r, pick(['sulphur', 'mercury'] as const, r)), { ...makeP.person(r, b), quote: p } as Ex, makeP.scene(r, c),
    makeP.isUs(r, a), makeP.wed(r), makeP.scene(r, a, s), makeP.person(r, c),
    makeP.pairs(r, pick(['part', 'us'] as const, r)),
  ]; } },
];

// ---------- Unit 4: the seven metals ----------
const bar = (m: Metal): Opt => ({ label: METAL[m].name, m });
const star = (m: Metal): Opt => ({ label: planetOf(m), orb: m });
const planetOf = (m: Metal) => METAL[m].planet.replace('the ', '');
/** Three other metals, to choose among. */
const threeOf = (m: Metal, r: Rng) => shuffle(METALS.filter((x) => x !== m), r).slice(0, 3);
export const makeM = {
  meet: (m: Metal): Ex => ({ t: 'teach', title: METAL[m].name, text: `${METAL[m].line} ${METAL[m].why}`, mt: m }),
  rules: (r: Rng, m: Metal): Ex => ({ t: 'choice', ask: `Which planet does ${METAL[m].name} belong to?`, ...mix(star(m), threeOf(m, r).map(star), r), why: METAL[m].why, mt: m, art: { m } }),
  owns: (r: Rng, m: Metal): Ex => ({ t: 'choice', ask: `Which metal belongs to ${METAL[m].planet}?`, ...mix(bar(m), threeOf(m, r).map(bar), r), why: METAL[m].why, mt: m, art: { orb: m } }),
  bond: (r: Rng, m: Metal): Ex => make.ask(`What do ${METAL[m].name} and ${METAL[m].planet} have in common?`, METAL[m].bond, threeOf(m, r).slice(0, 2).map((x) => METAL[x].bond), METAL[m].why, r, { mt: m, art: { m } }),
  us: (m: Metal): Ex => ({ t: 'teach', title: `${METAL[m].name} in us`, text: `${METAL[m].us}. ${METAL[m].inUs}`, mt: m, alone: true }),
  isUs: (r: Rng, m: Metal): Ex => make.ask(`What is ${METAL[m].name} in a person?`, METAL[m].us, threeOf(m, r).map((x) => METAL[x].us), `${METAL[m].us}. ${METAL[m].inUs}`, r, { mt: m, art: { m } }),
  person: (r: Rng, m: Metal, not?: string): Ex => ({ t: 'choice', ask: 'Which metal is at work in them?', quote: pick(METAL[m].people.filter((s) => s !== not), r), ...mix(bar(m), threeOf(m, r).map(bar), r), why: `${METAL[m].name} in us: ${low(METAL[m].us)}.`, mt: m }),
  day: (r: Rng, m: Metal): Ex => ({ t: 'choice', ask: `Which metal goes with ${METAL[m].day}?`, ...mix(bar(m), threeOf(m, r).map(bar), r), why: `${METAL[m].day} is the day of ${METAL[m].planet}, and ${METAL[m].name} is its metal.`, mt: m, art: { orb: m } }),
  cards: (ms: Metal[], text: string): Ex => ({ t: 'teach', title: ms.length > 1 ? 'Their cards' : 'Its card', text, cards: ms }),
  card: (r: Rng, m: Metal): Ex => ({ t: 'choice', ask: 'Which metal goes with this card?', ...mix(bar(m), threeOf(m, r).map(bar), r), why: `${theCard(m)} is the card of ${METAL[m].planet}, and ${METAL[m].name} is its metal.`, mt: m, art: { card: m } }),
  match: (r: Rng, ms: Metal[]): Ex => ({ t: 'match', ask: 'Match the metal', metals: shuffle(ms, r), why: `${listed(METALS.filter((m) => ms.includes(m)).map((m) => `${METAL[m].name} to ${METAL[m].planet}`))}.` }),
  pairs: (r: Rng, of: 'us' | 'day', ms: Metal[]): Ex => ({ t: 'pairs', by: 'name', ask: of === 'us' ? 'Match each metal to what it is in us' : 'Match each metal to its day', pairs: shuffle(ms, r).map((el) => ({ el, r: METAL[el][of] })), why: `${ms.map((m) => `${METAL[m].name}: ${of === 'us' ? low(METAL[m].us) : METAL[m].day}`).join('; ')}.` }),
};
const theCard = (m: Metal) => (/^(The|Wheel)/.test(METAL[m].card) ? METAL[m].card.replace('Wheel', 'The Wheel') : `The ${METAL[m].card}`);
const beads = (metals: Metal[], gleam = false): Fig => ({ base: 'tint', metals, gleam });
const U4: Lesson[] = [
  { id: 'w4-1', title: 'Seven and seven', kind: 'lesson', about: 'Seven metals, seven planets and seven days, and why they belong together.', lights: 'seven beads, waiting for their metal', pic: { wheel: { base: 'tint', metals: [], hot: ['metals'] } }, build: (r) => { const [a, b] = shuffle(METALS, r); return [
    { t: 'teach', title: 'Seven metals', text: 'For a very long time, people knew seven metals well: lead, tin, iron, copper, quicksilver, silver and gold.', ladder: true },
    { t: 'teach', title: 'Seven lights', text: 'They also saw seven lights that move among the stars: Saturn, Jupiter, Mars, the Sun, Venus, Mercury and the Moon. The old word planet meant a wanderer, so the Sun and Moon were counted too.', ring: 'planet' },
    make.ask('Why did people once call the Sun and the Moon planets?', 'They move among the stars', ['They are made of metal', 'They are the same size as Mars', 'They shine only at night'], 'Planet meant a wanderer. Anything that moved among the fixed stars was one.', r),
    { t: 'teach', title: 'As above, so below', text: 'Seven in the sky, and seven in the ground. Alchemists did not think that was chance. They gave each metal to the planet it was most like.', ring: 'metal' },
    make.ask('How did alchemists pair the metals with the planets?', 'By what they have in common', ['By how much each one costs', 'By the first letter of the name', 'By drawing lots'], 'A heavy metal went to a slow planet, and a shining metal to a shining light.', r),
    { t: 'teach', title: 'Seven days', text: 'Each day of the week belongs to a planet too. Saturday is Saturn’s, Sunday is the Sun’s, and Monday is the Moon’s.', ring: 'day' },
    make.ask('Which day belongs to the Moon?', 'Monday', ['Friday', 'Saturday', 'Wednesday'], 'You can still hear the Moon in the word Monday.', r, { art: { orb: 'silver' } }),
    { t: 'teach', title: 'Why that order?', text: 'The ring runs from the slowest planet to the fastest. Start at Saturn and count on three places, again and again. You get the days in order.', ring: 'day' },
    make.ask('Count on three places from Saturn. Whose day comes next?', 'The Sun’s', ['Jupiter’s', 'The Moon’s', 'Mars’s'], 'From Saturn: Jupiter, Mars, the Sun. After Saturday comes Sunday.', r, { art: { ring: 'planet' } }),
    { t: 'teach', title: 'Now try it by hand', text: 'In this unit you will carry each metal to its own planet. Here are the two easiest: gold belongs to the Sun, and silver to the Moon.', fig: { base: 'glass', metals: [], hot: ['metals'] } },
    makeM.match(r, ['gold', 'silver']),
    make.ask(`Which of these did people count among the seven metals?`, METAL[a].name, ['Steel', 'Bronze', 'Brass'], `Steel, bronze and brass are all mixtures. ${METAL[a].name} is one of the seven, and so is ${METAL[b].name.toLowerCase()}.`, r),
  ]; } },
  { id: 'w4-2', title: 'Lead and tin', kind: 'lesson', about: 'The heavy metal of Saturn, and the bright one of Jupiter.', lights: 'lead and tin', pic: { metal: 'lead' }, build: (r) => { const p = shuffle(METAL.lead.people, r), q = shuffle(METAL.tin.people, r); return [
    makeM.meet('lead'), makeM.rules(r, 'lead'), makeM.us('lead'), makeM.person(r, 'lead', p[0]),
    { t: 'teach', title: 'Where the Work begins', text: 'Lead was the humblest of the seven, so alchemists began with it. They believed that something precious was asleep inside.', mt: 'lead', alone: true },
    make.ask('Why did alchemists begin with lead?', 'They thought something precious slept in it', ['It was the hardest metal of all', 'It was the one most like the Sun', 'It could not be melted'], 'It was a hopeful idea: the dullest thing may have the most in it.', r, { mt: 'lead' }),
    makeM.meet('tin'), makeM.bond(r, 'tin'), makeM.us('tin'), makeM.person(r, 'tin', q[0]),
    makeM.cards(['lead', 'tin'], 'In the tarot, Saturn’s card is the World, and Jupiter’s is the Wheel of Fortune. So lead and tin go with them.'),
    makeM.card(r, pick(['lead', 'tin'] as const, r)),
    ...shuffle([makeM.isUs(r, 'lead'), makeM.day(r, 'tin'), { ...makeM.person(r, 'lead'), quote: p[0] } as Ex], r),
    makeM.match(r, ['lead', 'tin', 'gold', 'silver']),
  ]; } },
  { id: 'w4-3', title: 'Iron and copper', kind: 'lesson', about: 'The hard metal of Mars, and the rosy one of Venus.', lights: 'iron and copper', pic: { metal: 'copper' }, build: (r) => { const p = shuffle(METAL.iron.people, r), q = shuffle(METAL.copper.people, r); return [
    makeM.meet('iron'), makeM.bond(r, 'iron'), makeM.us('iron'), makeM.person(r, 'iron', p[0]),
    makeM.meet('copper'), makeM.rules(r, 'copper'), makeM.us('copper'), makeM.person(r, 'copper', q[0]),
    { t: 'teach', title: 'War and love', text: 'In the old stories Mars and Venus are lovers. Iron and copper make a good pair as well: one holds its ground, and the other reaches out.', ring: 'metal' },
    make.ask('What does copper have that iron lacks?', 'The wish to reach out', ['The strength to say no', 'A hard, sharp edge', 'The colour of rust'], 'Iron defends and copper draws close. A person needs both.', r, { mt: 'copper', art: { m: 'copper' } }),
    makeM.cards(['iron', 'copper'], 'Mars has the Tower, where lightning breaks what was badly built. Venus has the Empress, at ease in her garden.'),
    makeM.card(r, pick(['iron', 'copper'] as const, r)),
    ...shuffle([makeM.day(r, 'iron'), makeM.isUs(r, 'copper'), { ...makeM.person(r, 'iron'), quote: p[0] } as Ex], r),
    makeM.match(r, ['lead', 'tin', 'iron', 'copper']),
  ]; } },
  { id: 'w4-4', title: 'Quicksilver and silver', kind: 'lesson', about: 'The metal that runs, and the metal that shines back.', lights: 'quicksilver and silver', pic: { metal: 'quicksilver' }, build: (r) => { const p = shuffle(METAL.quicksilver.people, r), q = shuffle(METAL.silver.people, r); return [
    makeM.meet('quicksilver'), makeM.rules(r, 'quicksilver'),
    { t: 'teach', title: 'One name, three things', text: 'Mercury is a planet, a metal and one of the three principles. Alchemists saw the same quickness in all of them.', mt: 'quicksilver' },
    make.ask('What do the planet, the metal and the principle called Mercury share?', 'They are all quick', ['They are all heavy', 'They are all red', 'They all stay put'], 'The planet races round the Sun, the metal runs, and the principle flies off.', r, { mt: 'quicksilver' }),
    makeM.us('quicksilver'), makeM.person(r, 'quicksilver', p[0]),
    makeM.meet('silver'), makeM.bond(r, 'silver'), makeM.us('silver'), makeM.person(r, 'silver', q[0]),
    makeM.cards(['quicksilver', 'silver'], 'Mercury has the Magician, quick with hands and words. The Moon has the High Priestess, who sits still and remembers.'),
    makeM.card(r, pick(['quicksilver', 'silver'] as const, r)),
    ...shuffle([makeM.day(r, 'quicksilver'), makeM.isUs(r, 'silver'), { ...makeM.person(r, 'silver'), quote: q[0] } as Ex], r),
    makeM.match(r, ['iron', 'copper', 'quicksilver', 'silver']),
  ]; } },
  { id: 'w4-5', title: 'From lead to gold', kind: 'lesson', about: 'The metal of the Sun, and the long ladder that leads up to it.', lights: 'gold', pic: { metal: 'gold' }, build: (r) => { const p = shuffle(METAL.gold.people, r); return [
    makeM.meet('gold'), makeM.owns(r, 'gold'), makeM.us('gold'), makeM.person(r, 'gold', p[0]),
    makeM.cards(['gold'], 'The Sun has a card of its own name: a child riding out into the daylight, with nothing to hide.'),
    makeM.day(r, 'gold'),
    { t: 'teach', title: 'The ladder', text: 'Alchemists ranked the metals from the humblest to the finest. Lead stood at the bottom, silver near the top, and gold above them all.', ladder: true },
    make.ask('Which metal stood one step below gold?', 'Silver', ['Lead', 'Iron', 'Tin'], 'The Moon comes second to the Sun, and silver comes second to gold.', r, { mt: 'silver' }),
    { t: 'teach', title: 'Metals that ripen', text: 'Many people believed that metals grew in the ground, like fruit on a tree. Lead was gold that was not ripe yet. An alchemist only hoped to speed it up.', ladder: true },
    make.ask('What did many alchemists think lead was?', 'Gold that was not ripe yet', ['Silver that had been burned', 'A kind of stone', 'A metal that was dying'], 'We know now that metals do not ripen. But it shows how they saw the world: everything on its way to its best.', r, { mt: 'lead' }),
    { t: 'teach', title: 'The same road in us', text: 'You start with what is heavy and slow, and you work on it with patience. At the other end is a person who is fully themselves. No step can be skipped.', ladder: true },
    make.ask('What does turning lead into gold mean in a person?', 'Working patiently on what is heavy', ['Getting rich in the end', 'Hiding whatever is dark', 'Swapping one mood for another'], 'Nothing is thrown away. The heavy thing itself is what changes.', r),
    { ...makeM.person(r, 'gold'), quote: p[0] } as Ex,
    makeM.pairs(r, 'us', ['lead', 'iron', 'copper', 'gold']),
    makeM.match(r, METALS),
  ]; } },
  { id: 'w4-6', title: 'All seven', kind: 'boss', about: 'Everything in this unit, shuffled together. Finish it, and all seven metals gleam.', lights: 'seven metals, gleaming', pic: { wheel: { base: 'lit', metals: METALS, gleam: true } }, build: (r) => { const m = shuffle(METALS, r); return [
    makeM.person(r, m[0]), makeM.rules(r, m[1]), makeM.card(r, m[2]), makeM.isUs(r, m[3]),
    makeM.match(r, METALS), makeM.day(r, m[4]), makeM.person(r, m[5]), makeM.bond(r, m[6]),
    makeM.pairs(r, 'day', m.slice(0, 4)), makeM.owns(r, m[3]), makeM.person(r, m[1]), makeM.card(r, m[0]),
    makeM.pairs(r, 'us', m.slice(3, 7)),
  ]; } },
];

// ---------- Unit 5: the four colours ----------
const tint = (k: Stage): Opt => ({ label: STAGE[k].name, st: k });
const kins = (k: Stage) => STAGES.filter((x) => x !== k);
const after = (k: Stage) => STAGES[STAGES.indexOf(k) + 1];
const face = (k: Stage) => (STAGE[k].card.startsWith('The') ? STAGE[k].card : `The ${STAGE[k].card} card`);
export const makeS = {
  meet: (k: Stage): Ex => ({ t: 'teach', title: STAGE[k].name, text: `${STAGE[k].line} The old name is ${STAGE[k].latin.toLowerCase()}, ${low(STAGE[k].ing)}.`, egg: k }),
  does: (r: Rng, k: Stage): Ex => make.ask(`What happens in the ${k} stage?`, STAGE[k].does, kins(k).map((x) => STAGE[x].does), STAGE[k].line, r, { st: k, art: { st: k } }),
  latin: (r: Rng, k: Stage): Ex => ({ t: 'choice', ask: `Which colour is the ${STAGE[k].latin.toLowerCase()}?`, ...mix(tint(k), kins(k).map(tint), r), why: `${STAGE[k].latin} means ${low(STAGE[k].ing)}.`, st: k }),
  scene: (r: Rng, k: Stage, not?: string): Ex => ({ t: 'choice', ask: 'Which colour has the vessel reached?', quote: pick(STAGE[k].scenes.filter((s) => s !== not), r), ...mix(tint(k), kins(k).map(tint), r), why: STAGE[k].line, st: k }),
  next: (r: Rng, k: Stage): Ex => ({ t: 'choice', ask: `Which colour comes straight after ${k}?`, ...mix(tint(after(k)), kins(after(k)).filter((x) => x !== k).map(tint), r), why: 'Black, white, yellow, red. The order never changes.', st: after(k), art: { st: k } }),
  metal: (r: Rng, k: 'black' | 'white' | 'red'): Ex => { const m = STAGE[k].metal!; return { t: 'choice', ask: `Which metal goes with the ${k} stage?`, ...mix(bar(m), threeOf(m, r).map(bar), r), why: `${STAGE[k].name} goes with ${METAL[m].name.toLowerCase()}, and so with ${METAL[m].planet}.`, st: k, art: { st: k } }; },
  card: (r: Rng, k: Stage): Ex => ({ t: 'choice', ask: 'Which colour goes with this card?', ...mix(tint(k), kins(k).map(tint), r), why: `${face(k)} goes with ${k}. ${STAGE[k].does}.`, st: k, art: { face: k } }),
  pairs: (r: Rng, of: 'latin' | 'does' | 'card'): Ex => ({ t: 'pairs', by: 'name', ask: { latin: 'Match each colour to its old name', does: 'Match each colour to what happens', card: 'Match each colour to its card' }[of], pairs: shuffle(STAGES, r).map((el) => ({ el, r: STAGE[el][of] })), why: `${STAGES.map((k) => `${STAGE[k].name}: ${of === 'does' ? low(STAGE[k][of]) : STAGE[k][of]}`).join('; ')}.` }),
};
const rough = (stone: Stage | 'raw', glows = false): Fig => ({ base: 'tint', metals: METALS, stone, glows });
const U5: Lesson[] = [
  { id: 'w5-1', title: 'The vessel changes colour', kind: 'lesson', about: 'One closed vessel, a low fire, and four colours that come in the same order every time.', lights: 'a rough stone in the middle', pic: { stone: 'raw' }, build: (r) => { const [a, b] = shuffle(STAGES, r); return [
    { t: 'teach', title: 'One closed vessel', text: 'For the Great Work, alchemists sealed their matter in a round glass vessel and kept it over a low fire. It could stay there for months. They called the vessel the philosopher’s egg.', egg: 'raw' },
    make.ask('Why did they call the vessel an egg?', 'Something new was growing inside it', ['It was made from eggshell', 'It was used for cooking', 'It broke very easily'], 'It was round, closed and kept warm, like an egg under a hen.', r),
    { t: 'teach', title: 'Watch the colour', text: 'They could not open the vessel to see how the work was going. But they could look through the glass, and the colour told them.', egg: 'raw' },
    make.ask('How did an alchemist know how far the work had come?', 'By the colour in the vessel', ['By weighing it every morning', 'By opening it to taste it', 'By the sound it made'], 'Each stage of the Work had a colour of its own.', r),
    { t: 'teach', title: 'Four colours', text: 'Black, then white, then yellow, then red. If they came in another order, something had gone wrong.', row: 'name' },
    { ...makeS.next(r, 'black'), art: undefined } as Ex,
    make.ask('Which colour comes last of all?', 'Red', ['Black', 'White', 'Yellow'], 'Red is the end of the Work. Black is where it starts.', r),
    { t: 'teach', title: 'Their old names', text: 'You will meet these Latin words in old books. Nigredo is the blackening, albedo the whitening, citrinitas the yellowing and rubedo the reddening.', row: 'latin' },
    makeS.latin(r, a), makeS.latin(r, b),
    { t: 'teach', title: 'A stone for your wheel', text: 'There is a rough glass stone at the centre now. It is not the Philosopher’s Stone yet. It will change colour with every lesson in this unit.', fig: { ...rough('raw'), hot: [] } },
    makeS.pairs(r, 'latin'),
  ]; } },
  { id: 'w5-2', title: 'Black', kind: 'lesson', about: 'The first stage. The matter breaks down, and the Work has truly begun.', lights: 'a black stone', pic: { stone: 'black' }, build: (r) => { const s = shuffle(STAGE.black.scenes, r); return [
    makeS.meet('black'), makeS.does(r, 'black'), makeS.scene(r, 'black', s[0]),
    { t: 'teach', title: 'A good sign', text: 'A beginner might think it was ruined and throw it away. An old hand was pleased. If the matter had not turned black, nothing had started.', egg: 'black' },
    make.ask('What did an old alchemist think on seeing black?', 'The work has begun', ['The work is ruined', 'The fire is far too low', 'The work is finished'], 'Something has to come apart before it can be made again.', r, { st: 'black' }),
    { t: 'teach', title: 'Lead and Saturn', text: 'Black goes with lead, the dark and heavy metal, and so with slow Saturn. This stage could not be hurried.', kin: 'black' },
    makeS.metal(r, 'black'),
    { t: 'teach', title: 'Its card', text: 'Black goes with the Death card, which is about endings rather than dying. Look behind the rider: the sun is on the horizon, between two towers.', face: 'black' },
    make.ask('What does the Death card share with the black stage?', 'An ending that makes room', ['A journey over water', 'A prize for hard work', 'A secret that is kept'], 'The old shape has to go. Only then can there be a new one.', r, { st: 'black', art: { face: 'black' } }),
    makeS.latin(r, 'black'), { ...makeS.scene(r, 'black'), quote: s[0] } as Ex, makeS.next(r, 'black'),
  ]; } },
  { id: 'w5-3', title: 'White', kind: 'lesson', about: 'The second stage. The dark matter is washed until it shines.', lights: 'a white stone', pic: { stone: 'white' }, build: (r) => { const s = shuffle(STAGE.white.scenes, r); return [
    makeS.meet('white'), makeS.does(r, 'white'), makeS.scene(r, 'white', s[0]),
    { t: 'teach', title: 'Washed from inside', text: 'How do you wash something in a closed vessel? The heat drives the moisture up. It cools on the glass, runs back down like rain, and rinses what lies below.', egg: 'white' },
    make.ask('What washed the matter, if the vessel stayed closed?', 'Its own moisture, falling like rain', ['Water poured in from a jug', 'A cloth on a long stick', 'Snow gathered in winter'], 'It rose, cooled on the glass and fell again, many times over.', r, { st: 'white' }),
    { t: 'teach', title: 'Silver and the Moon', text: 'White goes with silver, the bright metal, and so with the Moon. The white matter was said to turn other metals into silver.', kin: 'white' },
    makeS.metal(r, 'white'),
    { t: 'teach', title: 'Its card', text: 'White goes with the Moon card. Its light is clear and lovely, but it is borrowed, and the road runs on between the towers. White is not the end.', face: 'white' },
    make.ask('Why is white not the end of the Work?', 'It shines, but it has no warmth yet', ['It is still dirty', 'It has not been sealed up', 'It turns back to lead at night'], 'Moonlight is borrowed from the Sun. The matter still needs a fire of its own.', r, { st: 'white', art: { face: 'white' } }),
    makeS.latin(r, 'white'), ...shuffle([{ ...makeS.scene(r, 'white'), quote: s[0] } as Ex, makeS.scene(r, 'black')], r), makeS.next(r, 'white'),
  ]; } },
  { id: 'w5-4', title: 'Yellow', kind: 'lesson', about: 'The third stage, the shortest of them, when the first warmth comes.', lights: 'a pale yellow stone', pic: { stone: 'yellow' }, build: (r) => { const s = shuffle(STAGE.yellow.scenes, r); return [
    makeS.meet('yellow'), makeS.does(r, 'yellow'), makeS.scene(r, 'yellow', s[0]),
    { t: 'teach', title: 'The one that was left out', text: 'The early alchemists counted four colours. Many later ones went straight from white to red, and counted three. So some old books never mention yellow.', row: 'name' },
    make.ask('Which colour did many later alchemists leave out?', 'Yellow', ['Black', 'White', 'Red'], 'They saw it as a short step between white and red.', r, { st: 'yellow' }),
    { t: 'teach', title: 'No metal of its own', text: 'Yellow stands between silver and gold, as dawn stands between the Moon and the Sun. So it has no metal to itself. Some books give it Mercury, the planet that goes between.', kin: 'yellow' },
    make.ask('Which two metals does yellow stand between?', 'Silver and gold', ['Lead and tin', 'Iron and copper', 'Lead and iron'], 'White was silver, and red will be gold. Yellow is the step from one to the other.', r, { st: 'yellow', art: { st: 'yellow' } }),
    { t: 'teach', title: 'Its card', text: 'Yellow goes with the Sun card. The night is over, and a child rides out into the morning. The matter now gives a little light of its own.', face: 'yellow' },
    make.ask('What is new about the light in the yellow stage?', 'It begins to be the matter’s own', ['It comes from the Moon', 'It comes from outside the glass', 'It has gone out for good'], 'White only gave light back. Yellow is the first warmth from within.', r, { st: 'yellow', art: { face: 'yellow' } }),
    makeS.latin(r, 'yellow'), ...shuffle([{ ...makeS.scene(r, 'yellow'), quote: s[0] } as Ex, makeS.scene(r, pick(['black', 'white'] as const, r))], r), makeS.next(r, 'yellow'),
  ]; } },
  { id: 'w5-5', title: 'Red', kind: 'lesson', about: 'The last stage. The fire is turned up, and the matter changes for good.', lights: 'a red stone', pic: { stone: 'red' }, build: (r) => { const s = shuffle(STAGE.red.scenes, r); return [
    makeS.meet('red'), makeS.does(r, 'red'), makeS.scene(r, 'red', s[0]),
    { t: 'teach', title: 'Red to stay', text: 'The other colours came and went. Red did not. You could heat it or cool it, and it stayed the same. That is how they knew that the Work was done.', egg: 'red' },
    make.ask('How did they know that red was the end?', 'It no longer changed', ['It cooled down at once', 'It turned back to white', 'It grew too heavy to lift'], 'Fire could do nothing more to it.', r, { st: 'red' }),
    { t: 'teach', title: 'Gold and the Sun', text: 'Red goes with gold, the metal that never fades, and so with the Sun. The red stone was said to turn lead into gold. Nobody has ever shown one that did.', kin: 'red' },
    makeS.metal(r, 'red'),
    { t: 'teach', title: 'Its card', text: 'Red goes with the World, the last card of the great journey. It is also Saturn’s card, and Saturn’s lead was the start. The end reaches back to the beginning.', face: 'red' },
    make.ask('Why does the World suit the end of the Work?', 'It is the last card, and closes the circle', ['It is the first card of all', 'It shows a king with a red robe', 'It is the card of the Moon'], 'It ends the journey, and as Saturn’s card it points back to lead, where you began.', r, { st: 'red', art: { face: 'red' } }),
    makeS.latin(r, 'red'), { ...makeS.scene(r, 'red'), quote: s[0] } as Ex, makeS.scene(r, pick(['black', 'white', 'yellow'] as const, r)),
    makeS.pairs(r, 'card'),
  ]; } },
  { id: 'w5-6', title: 'Black to red', kind: 'boss', about: 'Everything in this unit, shuffled together. Finish it, and the red stone glows.', lights: 'a red stone, glowing', pic: { wheel: { base: 'lit', metals: METALS, gleam: true, stone: 'red', glows: true } }, build: (r) => { const [a, b, c, d] = shuffle(STAGES, r), q = pick(STAGE[a].scenes, r), [m, n] = shuffle(['black', 'white', 'red'] as const, r); return [
    { ...makeS.scene(r, a), quote: q } as Ex, makeS.next(r, pick(['black', 'white', 'yellow'] as const, r)), makeS.metal(r, m), makeS.card(r, b),
    makeS.pairs(r, 'does'), makeS.scene(r, c), makeS.latin(r, d), makeS.card(r, a), makeS.metal(r, n), makeS.does(r, b),
    makeS.scene(r, a, q), makeS.scene(r, d), makeS.pairs(r, pick(['latin', 'card'] as const, r)),
  ]; } },
];

// ---------- Unit 6: the first six operations ----------
const tool = (k: Op): Opt => ({ label: OP[k].name, op: k }), zodiac = (k: Op): Opt => ({ label: OP[k].sign, zo: OP[k].sign });
/** Wrong answers come from the same unit, unless a wider choice is given. */
const threeOps = (k: Op, r: Rng, from: Op[] = SIX.includes(k) ? SIX : LATER) => shuffle(from.filter((x) => x !== k), r).slice(0, 3);
export const makeO = {
  meet: (k: Op): Ex => ({ t: 'teach', title: OP[k].name, text: `${OP[k].line} In plain words: ${low(OP[k].plain)}.`, op: k }),
  does: (r: Rng, k: Op): Ex => make.ask(`What happens in ${low(OP[k].name)}?`, OP[k].does, threeOps(k, r).map((x) => OP[x].does), OP[k].line, r, { op: k, art: { op: k } }),
  plain: (r: Rng, k: Op): Ex => ({ t: 'choice', ask: `Which operation is “${low(OP[k].plain)}”?`, ...mix(tool(k), threeOps(k, r).map(tool), r), why: OP[k].line, op: k }),
  scene: (r: Rng, k: Op, not?: string, from?: Op[]): Ex => ({ t: 'choice', ask: 'Which operation is this?', quote: pick(OP[k].scenes.filter((s) => s !== not), r), ...mix(tool(k), threeOps(k, r, from).map(tool), r), why: OP[k].line, op: k }),
  sign: (k: Op): Ex => ({ t: 'teach', title: `The sign of ${OP[k].sign}`, text: `${OP[k].name} goes with ${OP[k].sign}. ${OP[k].signWhy}`, zo: k }),
  isSign: (r: Rng, k: Op, from?: Op[]): Ex => ({ t: 'choice', ask: `Which sign goes with ${low(OP[k].name)}?`, ...mix(zodiac(k), threeOps(k, r, from).map(zodiac), r), why: OP[k].signWhy, op: k, art: { op: k } }),
  ofSign: (r: Rng, k: Op): Ex => ({ t: 'choice', ask: `Which operation goes with ${OP[k].sign}?`, ...mix(tool(k), threeOps(k, r).map(tool), r), why: OP[k].signWhy, op: k, art: { zo: k } }),
  us: (k: Op): Ex => ({ t: 'teach', title: `${OP[k].name} in us`, text: `${OP[k].us}. ${OP[k].inUs}`, op: k }),
  isUs: (r: Rng, k: Op): Ex => make.ask(`What is ${low(OP[k].name)} in a person?`, OP[k].us, threeOps(k, r).map((x) => OP[x].us), `${OP[k].us}. ${OP[k].inUs}`, r, { op: k, art: { op: k } }),
  person: (r: Rng, k: Op, not?: string): Ex => ({ t: 'choice', ask: 'Which operation is at work in them?', quote: pick(OP[k].people.filter((s) => s !== not), r), ...mix(tool(k), threeOps(k, r).map(tool), r), why: `${OP[k].name} in us: ${low(OP[k].us)}.`, op: k }),
  trump: (k: Op): Ex => ({ t: 'teach', title: 'Its card', text: `${OP[k].sign} is the sign of ${trump(k)}. ${OP[k].cardWhy}`, trump: k }),
  duel: (k: Op): Ex => ({ t: 'teach', title: 'Its opposite step', text: `${OP[k].sign} faces ${OP[acrossFrom(k)].sign} across the zodiac, so ${low(OP[k].name)} faces ${low(OP[acrossFrom(k)].name)}. ${OP[k].across}`, duel: k }),
  faces: (r: Rng, k: Op): Ex => { const a = acrossFrom(k), late = LATER.includes(k) ? k : a; return { t: 'choice', ask: `Which operation faces ${low(OP[k].name)}?`, ...mix(tool(a), threeOps(a, r).map(tool), r), why: `${OP[k].sign} and ${OP[a].sign} face each other. ${OP[late].across}`, op: k, art: { op: k } }; },
  card: (r: Rng, k: Op, from?: Op[]): Ex => ({ t: 'choice', ask: 'Which operation goes with this card?', ...mix(tool(k), threeOps(k, r, from).map(tool), r), why: `${trump(k).replace(/^t/, 'T')} belongs to ${OP[k].sign}, and so to ${low(OP[k].name)}.`, op: k, art: { trump: k } }),
  pairs: (r: Rng, of: 'plain' | 'sign' | 'us', from: Op[] = SIX): Ex => { const four = shuffle(from, r).slice(0, 4); return { t: 'pairs', by: 'name', ask: { plain: 'Match each operation to its plain name', sign: 'Match each operation to its sign', us: 'Match each operation to what it is in us' }[of], pairs: four.map((el) => ({ el, r: OP[el][of] })), why: `${OPS.filter((k) => four.includes(k)).map((k) => `${OP[k].name}: ${of === 'sign' ? OP[k].sign : low(OP[k][of])}`).join('; ')}.` }; },
};
const trump = (k: Op) => (OP[k].card.startsWith('The') ? low(OP[k].card) : `the ${OP[k].card} card`);
const lit6 = (spread: number): Fig => ({ base: 'lit', metals: METALS, gleam: true, stone: 'red', glows: true, spread });
/** One operation, taught the same way each time, with something of its own in the middle and one from before near the end. */
const step = (r: Rng, k: Op, own: [Ex, Ex], open: Ex[] = []): Ex[] => {
  const s = shuffle(OP[k].scenes, r), p = shuffle(OP[k].people, r), old = OPS.slice(0, OPS.indexOf(k));
  return [...open, makeO.meet(k), makeO.does(r, k), { ...makeO.scene(r, k), quote: s[0] } as Ex, ...own, makeO.sign(k), open.length ? makeO.ofSign(r, k) : makeO.isSign(r, k), makeO.us(k), { ...makeO.person(r, k), quote: p[0] } as Ex,
    makeO.trump(k), ...(old.length ? shuffle([makeO.card(r, k), makeO.scene(r, pick(old, r)), r() < .5 ? makeO.isUs(r, pick(old, r)) : makeO.ofSign(r, pick(old, r))], r) : [makeO.card(r, k)]), { ...makeO.scene(r, k), quote: s[1] } as Ex];
};
const U6: Lesson[] = [
  { id: 'w6-1', title: 'Calcination', kind: 'lesson', about: 'The first step, a strong fire. The matter burns until only ash is left.', lights: 'the stone’s first light on the vessels', pic: { op: 'calcination' }, build: (r) => step(r, 'calcination', [
    { t: 'teach', title: 'What is left', text: 'Ash cannot be burned again. Alchemists saw that as good news. The fire had taken all that was weak, and what stayed behind was the matter’s true body.', op: 'calcination' },
    make.ask('Why did alchemists value the ash?', 'Fire could take nothing more from it', ['It was worth a lot of money', 'It smelled of spices', 'It was easy to carry'], 'All that was weak had burned away. The ash was the part that lasts.', r, { op: 'calcination' }),
  ], [
    { t: 'teach', title: 'What they did', text: 'The colours told alchemists how far the Work had come. The operations are what they did to get there. Many lists give twelve, one for each sign of the zodiac. Here are the first six.', rack: SIX },
    make.ask('What is an operation?', 'A step in the Work', ['A colour in the vessel', 'A kind of metal', 'A tool made of glass'], 'Burning, dissolving and distilling are all operations. There are twelve in our list.', r),
  ]) },
  { id: 'w6-2', title: 'Congelation', kind: 'lesson', about: 'After the fire, rest. A liquid cools, stands still and turns solid.', lights: 'a little more of the stone’s light', pic: { op: 'congelation' }, build: (r) => step(r, 'congelation', [
    { t: 'teach', title: 'Leave it alone', text: 'Calcination needs a strong fire. Congelation needs cold and quiet. The less you disturb the flask, the larger and clearer the crystals grow.', op: 'congelation' },
    make.ask('What does congelation need?', 'Cold and quiet', ['A strong fire', 'A lot of stirring', 'A pinch of gold'], 'It sets by itself, if it is left to cool in peace.', r, { op: 'congelation' }),
  ]) },
  { id: 'w6-3', title: 'Fixation', kind: 'lesson', about: 'The matter learns to stay in the fire, and no longer flies off as vapour.', lights: 'a little more of the stone’s light', pic: { op: 'fixation' }, build: (r) => step(r, 'fixation', [
    { t: 'teach', title: 'Volatile and fixed', text: 'You will meet these two words in old books. Volatile means it flies off as vapour. Fixed means it stays, even over a flame. Congelation makes a thing solid. Fixation makes it stay.', op: 'fixation' },
    make.ask('What does “volatile” mean in an old book?', 'It flies off as vapour', ['It stays in the fire', 'It is solid and hard', 'It shines at night'], 'Its opposite is fixed: it stays, even over a flame.', r, { op: 'fixation' }),
  ]) },
  { id: 'w6-4', title: 'Dissolution', kind: 'lesson', about: 'The hard matter goes into water and slowly comes apart.', lights: 'the stone’s light, half way out', pic: { op: 'dissolution' }, build: (r) => step(r, 'dissolution', [
    { t: 'teach', title: 'Apart, then together', text: 'Alchemists had a motto in Latin: solve et coagula. It means dissolve, and make solid again. They went from one to the other many times, and each time the matter was a little purer.', op: 'dissolution' },
    make.ask('What does the motto “solve et coagula” mean?', 'Dissolve, and make solid again', ['Burn it, and throw it away', 'Wait, and say nothing', 'Mix it, and drink it'], 'Take it apart, put it together, and do it again.', r, { op: 'dissolution' }),
  ]) },
  { id: 'w6-5', title: 'Digestion', kind: 'lesson', about: 'A gentle warmth that lasts for weeks, while the matter ripens.', lights: 'a little more of the stone’s light', pic: { op: 'digestion' }, build: (r) => step(r, 'digestion', [
    { t: 'teach', title: 'Mary’s bath', text: 'The vessel does not touch the fire. It stands in a bowl of warm water, which can never get too hot. The bath is said to be named after Mary, one of the first alchemists we know of. Cooks still call it a bain-marie.', op: 'digestion' },
    make.ask('Why did the vessel stand in water?', 'So that it could never get too hot', ['So that it would stay clean', 'So that nobody could see it', 'So that it would cool down fast'], 'Water passes the heat on gently. The matter must ripen, and never boil.', r, { op: 'digestion' }),
  ]) },
  { id: 'w6-6', title: 'Distillation', kind: 'lesson', about: 'Vapour rises, cools and falls as clear drops. The pure part is drawn off.', lights: 'the stone’s light, almost at the rim', pic: { op: 'distillation' }, build: (r) => step(r, 'distillation', [
    { t: 'teach', title: 'The alembic', text: 'This glass is called an alembic. Its round head catches the vapour, and its long beak leads the drops down into a second flask. The coarse part stays behind.', op: 'distillation' },
    make.ask('What is the long beak of the alembic for?', 'It leads the drops to another flask', ['It lets the smoke out', 'It is for pouring water in', 'It is a handle to hold'], 'The vapour cools on its way down, and falls as clear drops.', r, { op: 'distillation' }),
  ]) },
  { id: 'w6-7', title: 'Aries to Virgo', kind: 'boss', about: 'All six operations, shuffled together. Finish it, and the stone’s light reaches all four vessels.', lights: 'the stone’s light on all four vessels', pic: { wheel: lit6(7) }, build: (r) => { const [a, b, c, d, e, f] = shuffle(SIX, r), q = pick(OP[a].scenes, r); return [
    { ...makeO.scene(r, a), quote: q } as Ex, makeO.ofSign(r, b), makeO.person(r, c), makeO.card(r, d), makeO.pairs(r, 'plain'),
    makeO.scene(r, e), makeO.isUs(r, f), makeO.isSign(r, a), makeO.card(r, c), makeO.person(r, b), makeO.scene(r, d), makeO.does(r, f), makeO.pairs(r, pick(['sign', 'us'] as const, r)),
  ]; } },
];

// ---------- Unit 7: the last six operations ----------
/** As in Unit 6, with the step that each one faces across the zodiac. */
const turn = (r: Rng, k: Op, own: [Ex, Ex], open: Ex[] = []): Ex[] => {
  const s = shuffle(OP[k].scenes, r), p = shuffle(OP[k].people, r), old = LATER.slice(0, LATER.indexOf(k)), back = old.length ? pick(old, r) : pick(SIX, r);
  return [...open, makeO.meet(k), makeO.does(r, k), { ...makeO.scene(r, k), quote: s[0] } as Ex, ...own, makeO.sign(k), makeO.ofSign(r, k), makeO.duel(k), makeO.faces(r, k), makeO.us(k), { ...makeO.person(r, k), quote: p[0] } as Ex,
    makeO.trump(k), ...shuffle([makeO.card(r, k), pick([() => makeO.scene(r, back), () => makeO.person(r, back), () => makeO.faces(r, back)].slice(0, old.length ? 3 : 2), r)()], r), { ...makeO.scene(r, k), quote: s[1] } as Ex];
};
const U7: Lesson[] = [
  { id: 'w7-1', title: 'Sublimation', kind: 'lesson', about: 'Dry matter turns straight to vapour and settles at the top of the glass.', lights: 'a clearer stone', pic: { op: 'sublimation' }, build: (r) => turn(r, 'sublimation', [
    { t: 'teach', title: 'Flowers in the glass', text: 'Alchemists called the fine crystals at the top of the glass flowers. The name has lasted: a yellow powder made in this way is still sold as flowers of sulphur.', op: 'sublimation' },
    make.ask('What were “flowers” to an alchemist?', 'Fine crystals at the top of the glass', ['Herbs dried over the fire', 'Sparks that fly from the lamp', 'Bubbles in the liquid'], 'They bloomed at the top of the vessel, where the vapour settled.', r, { op: 'sublimation' }),
  ], [
    { t: 'teach', title: 'The other half', text: 'You know six steps of the Work. The other six run from Libra to Pisces. Each of them faces one of the steps you know, straight across the zodiac.', rack: LATER },
  ]) },
  { id: 'w7-2', title: 'Separation', kind: 'lesson', about: 'What was mixed falls into two layers, and each is kept by itself.', lights: 'a clearer stone', pic: { op: 'separation' }, build: (r) => turn(r, 'separation', [
    { t: 'teach', title: 'The spagyric art', text: 'This is another old name for alchemy. It is thought to come from two Greek words, for pulling apart and bringing together. First you part things, and clean each part. Then you join them again.', op: 'separation' },
    make.ask('Which two things does the spagyric art do?', 'Pull apart, and bring together', ['Heat up, and cool down', 'Buy cheap, and sell dear', 'Dig up, and bury again'], 'Things are parted so that each part can be cleaned. Then they are joined again.', r, { op: 'separation' }),
  ]) },
  { id: 'w7-3', title: 'Ceration', kind: 'lesson', about: 'The hard, dry matter is fed with drops until it is soft as wax.', lights: 'a clearer stone', pic: { op: 'ceration' }, build: (r) => turn(r, 'ceration', [
    { t: 'teach', title: 'A word from wax', text: 'Cera is Latin for wax. To test the matter, a little was put on a hot metal plate. If it melted like wax and gave off no smoke, the step was done.', op: 'ceration' },
    make.ask('How could they tell that ceration was done?', 'It melted like wax, without smoke', ['It rang like a small bell', 'It floated on cold water', 'It fell to a dry powder'], 'It had to be soft enough to flow, and steady enough not to smoke away.', r, { op: 'ceration' }),
  ]) },
  { id: 'w7-4', title: 'Fermentation', kind: 'lesson', about: 'Something living is stirred in, and the quiet matter begins to bubble.', lights: 'a clearer stone', pic: { op: 'fermentation' }, build: (r) => turn(r, 'fermentation', [
    { t: 'teach', title: 'Like makes like', text: 'To start it off, they added a little of whatever they hoped to end with. A grain of gold was meant to teach the rest of the matter how to become gold.', op: 'fermentation' },
    make.ask('What did they add if they hoped to make gold?', 'A little gold', ['A little ash', 'A little rain water', 'A little salt'], 'Like makes like, they thought: a small part would teach the whole.', r, { op: 'fermentation' }),
  ]) },
  { id: 'w7-5', title: 'Multiplication', kind: 'lesson', about: 'The finished matter goes round again, and a little becomes a great deal.', lights: 'a clearer stone', pic: { op: 'multiplication' }, build: (r) => turn(r, 'multiplication', [
    { t: 'teach', title: 'Ten, a hundred, a thousand', text: 'The old books said that each new round made the powder ten times as strong: ten, then a hundred, then a thousand. It was a claim, and nobody has shown that it is true.', op: 'multiplication' },
    make.ask('What was each new round said to do?', 'Make the powder ten times as strong', ['Turn the powder black for good', 'Use the powder up', 'Make the powder smell of roses'], 'Ten, then a hundred, then a thousand. That is what the books claimed.', r, { op: 'multiplication' }),
  ]) },
  { id: 'w7-6', title: 'Projection', kind: 'lesson', about: 'The last step. A pinch of red powder is thrown on melted metal.', lights: 'a clearer stone', pic: { op: 'projection' }, build: (r) => turn(r, 'projection', [
    { t: 'teach', title: 'Did it work?', text: 'Many people said they had seen it. Some had been tricked, and some were doing the tricking. Nobody has ever been able to show it. What lasted is the picture: one small thing, made with care, can change a great deal.', op: 'projection' },
    make.ask('What can we honestly say about projection?', 'Nobody has ever been able to show it', ['It works only under a full Moon', 'It works, but only with silver', 'It works if you wait long enough'], 'As chemistry it never worked. As a picture of change, it has lasted for centuries.', r, { op: 'projection' }),
  ]) },
  { id: 'w7-7', title: 'All twelve', kind: 'boss', about: 'The last six operations first, and then all twelve together. Finish it, and the stone is clear.', lights: 'a clear red stone', pic: { wheel: { ...lit6(7), clear: 7 } }, build: (r) => { const [a, b, c, d, e, f] = shuffle(LATER, r), [g, h, i, j] = shuffle(SIX, r), q = pick(OP[a].scenes, r); return [
    { ...makeO.scene(r, a), quote: q } as Ex, makeO.ofSign(r, b), makeO.person(r, c), makeO.card(r, d), makeO.pairs(r, 'plain', LATER), makeO.scene(r, e), makeO.isUs(r, f), makeO.does(r, b), makeO.faces(r, c),
    { t: 'teach', title: 'Now all twelve', text: 'The whole Work, from the first fire to the last pinch of powder. These questions mix all twelve steps.', rack: OPS },
    makeO.scene(r, g, undefined, OPS), makeO.card(r, h, OPS), makeO.isSign(r, i, OPS), makeO.scene(r, d, undefined, OPS), makeO.faces(r, j), makeO.pairs(r, pick(['sign', 'us'] as const, r), OPS),
  ]; } },
];

const EMERALD: [string, string] = ['14,146,104', '132,240,200'];
export const UNITS: Unit[] = [
  { id: 'w1', name: 'The four elements', line: 'Fire, Air, Water and Earth, and the fifth that joins them', hue: EMERALD, won: ['Four vessels, full', 'You can tell the four elements by what they do, read their signs, and see when there is too much or too little of one.'], lessons: U1 },
  { id: 'w2', name: 'Hot, cold, wet and dry', line: 'How one element turns into another', hue: ['196,70,74', '255,170,156'], won: ['The wheel has edges', 'You know which two qualities make each element, how to turn one into the next, and where the four temperaments came from.'], lessons: U2 },
  { id: 'w3', name: 'Sulphur, Mercury and Salt', line: 'Soul, spirit and body', hue: ['64,116,186', '172,208,255'], won: ['Three in one', 'You can find the soul, the spirit and the body in a burning log, in a rose and in yourself, and you know why the King marries the Queen.'], lessons: U3 },
  { id: 'w4', name: 'The seven metals', line: 'From lead to gold, one for each old planet', hue: ['70,112,128', '176,220,232'], won: ['Seven metals, seven planets', 'You can carry each metal to its planet, its day and its card, and you know what the road from lead to gold means in a person.'], lessons: U4 },
  { id: 'w5', name: 'The four colours', line: 'Black, white, yellow and red: the stages of the Work', hue: ['176,40,76', '255,158,172'], won: ['Black, white, yellow, red', 'You know the four colours of the Work in their order, what happens in the vessel at each one, and which metal and tarot card goes with it.'], lessons: U5 },
  { id: 'w6', name: 'The first six steps', line: 'The operations of the Work, from Aries to Virgo', hue: ['36,96,140', '136,204,248'], won: ['Six steps of the Work', 'You know six of the twelve operations: what happens in the glass, what each one is in a person, and which sign and tarot card goes with it.'], lessons: U6 },
  { id: 'w7', name: 'The last six steps', line: 'The operations of the Work, from Libra to Pisces', hue: ['130,58,150', '224,166,248'], won: ['All twelve steps', 'You know all twelve operations of the Work: what happens in the glass, what each one is in a person, its sign and card, and which steps face each other.'], lessons: U7 },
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
/** The qualities met so far. */
export const qualsMet = (done: Record<string, unknown>): Qual[] => [...(done['w2-1'] ? ['hot', 'cold'] as Qual[] : []), ...(done['w2-2'] ? ['wet', 'dry'] as Qual[] : [])];
/** The principles learned so far, each in a lesson of its own. */
export const prinsMet = (done: Record<string, unknown>): Prin[] => PRINS.filter((_, i) => done[`w3-${i + 2}`]);
/** The metals met so far, each in its own lesson. */
export const metalsMet = (done: Record<string, unknown>): Metal[] => METALS.filter((m) => done[{ lead: 'w4-2', tin: 'w4-2', iron: 'w4-3', copper: 'w4-3', quicksilver: 'w4-4', silver: 'w4-4', gold: 'w4-5' }[m]]);
/** The colours met so far, each in a lesson of its own, and the one the stone has now. */
export const stagesMet = (done: Record<string, unknown>): Stage[] => STAGES.filter((_, i) => done[`w5-${i + 2}`]);
export const stoneOf = (done: Record<string, unknown>): Stage | 'raw' | undefined => { const met = stagesMet(done); return done['w5-1'] ? met[met.length - 1] ?? 'raw' : undefined; };
/** The operations met so far, each in a lesson of its own. */
export const opsMet = (done: Record<string, unknown>): Op[] => OPS.filter((_, i) => done[i < 6 ? `w6-${i + 1}` : `w7-${i - 5}`]);
/** How clear the stone has grown: one step for each lesson of Unit 7. */
export const clearOf = (done: Record<string, unknown>) => [1, 2, 3, 4, 5, 6, 7].filter((i) => done[`w7-${i}`]).length;
/** The learner's wheel, as far as it has been filled. */
export function mapOf(done: Record<string, unknown>): Fig {
  const met = metEls(done), four = ELS.filter((e) => met.includes(e)), full = !!done['w1-7'];
  return { base: done['w1-1'] ? 'glass' : 'dark', ...(full ? { lit: ELS } : { tint: four }), names: four, spirit: met.includes('spirit'), quals: qualsMet(done), bright: !!done['w2-6'], prins: done['w3-1'] ? prinsMet(done) : undefined, one: !!done['w3-6'], metals: done['w4-1'] ? metalsMet(done) : undefined, gleam: !!done['w4-6'], stone: stoneOf(done), glows: !!done['w5-6'], spread: opsMet(done).filter((k) => SIX.includes(k)).length + (done['w6-7'] ? 1 : 0), clear: clearOf(done) };
}
export const signsKnown = (done: Record<string, unknown>) => !!done['w1-4'];

/** A practice round of eight questions, on what has been learned so far. */
export const canPractise = (done: Record<string, unknown>) => !!done['w1-3'];
export function buildPractice(done: Record<string, unknown>, known: Record<string, { b: number }>, r: Rng): Ex[] {
  const weak = shuffle(ELS, r).sort((a, b) => (known[`el-${a}`]?.b ?? 0) - (known[`el-${b}`]?.b ?? 0)), at = (i: number) => weak[i % 4];
  // from Unit 2 on, two of the eight are about the newer things
  const q = qualsMet(done), t = shuffle(TURNS, r), newer = shuffle([...(q.length ? [() => makeQ.two(r, pick(q, r)), () => makeQ.tap(pick(q, r))] : []), ...(q.length > 2 ? [() => makeQ.scene(r, pick(q, r))] : []), ...(done['w2-3'] ? [() => makeQ.made(r, at(1)), () => makeQ.which(r, at(2)), () => makeQ.share(r, pick(q, r))] : []), ...(done['w2-4'] ? [() => makeQ.becomes(r, t[0].from, t[0].q), () => makeQ.change(r, t[1].from, t[1].q), () => makeQ.like(r, t[2])] : []), ...(done['w2-5'] ? [() => makeQ.person(r, at(0)), () => makeQ.today(r, at(3))] : [])], r).slice(0, 2).map((f) => f());
  // and from Unit 3 on, one more is about the three principles, led by the one known least
  const [p, p2] = shuffle(PRINS, r).sort((a, b) => (known[`pr-${a}`]?.b ?? 0) - (known[`pr-${b}`]?.b ?? 0));
  const three = done['w3-1'] ? shuffle([() => makeP.scene(r, p), () => makeP.ofLog(r, p), ...(done['w3-4'] ? [() => makeP.does(r, p2), () => makeP.part(r, p), () => makeP.goes(r, at(2))] : []), ...(done['w3-5'] ? [() => makeP.person(r, p), () => makeP.isUs(r, p2)] : [])], r).slice(0, 2).map((f) => f()) : [];
  const more = shuffle([() => make.us(r, at(1)), () => make.does(r, at(2)), () => make.across(r, at(3)), ...(done['w1-4'] ? [() => make.reads(r, at(0)), () => make.writes(r, at(1))] : []), ...(done['w1-5'] ? [() => make.much(r, at(2)), () => make.little(r, at(3)), () => make.need(r, at(0))] : []),
    ...(done['w1-6'] ? [() => make.ask('Which element has no vessel of its own?', 'Spirit', ['Fire', 'Air', 'Earth'], 'Spirit is in all four of them, so it shines at the centre.', r, { sp: 'spirit' })] : [])], r).slice(0, 3 - newer.length - (three.length ? 1 : 0)).map((f) => f());
  // and once a lesson of Unit 4 is done, two of them are about the metals
  const ms = shuffle(metalsMet(done), r).sort((a, b) => (known[`mt-${a}`]?.b ?? 0) - (known[`mt-${b}`]?.b ?? 0)), m = (i: number) => ms[i % ms.length];
  const metal = ms.length ? shuffle([() => makeM.person(r, m(0)), () => makeM.rules(r, m(1)), () => makeM.day(r, m(0)), () => makeM.card(r, m(1)), () => makeM.isUs(r, m(0)), () => makeM.owns(r, m(1))], r).slice(0, 2).map((f) => f()) : [];
  const first = make.scene(r, at(0)) as Extract<Ex, { t: 'choice' }>;
  // the same for the colours of Unit 5
  const cs = shuffle(stagesMet(done), r).sort((a, b) => (known[`st-${a}`]?.b ?? 0) - (known[`st-${b}`]?.b ?? 0)), k = (i: number) => cs[i % cs.length], ore = cs.filter((x): x is 'black' | 'white' | 'red' => x !== 'yellow');
  const colour = cs.length ? shuffle([() => makeS.scene(r, k(0)), () => makeS.does(r, k(1)), () => makeS.latin(r, k(0)), () => makeS.metal(r, pick(ore, r)), ...(done['w5-5'] ? [() => makeS.card(r, k(1))] : [])], r).slice(0, 2).map((f) => f()) : [];
  // and for the operations of Unit 6: from then on, one about a metal, one about a colour and two about these
  const os = shuffle(opsMet(done), r).sort((a, b) => (known[`op-${a}`]?.b ?? 0) - (known[`op-${b}`]?.b ?? 0)), o = (i: number) => os[i % os.length];
  const acts = os.length ? shuffle([() => makeO.scene(r, o(0)), () => makeO.person(r, o(1)), () => makeO.ofSign(r, o(1)), () => makeO.isUs(r, o(0)), () => makeO.card(r, o(1)), () => makeO.does(r, o(0)), ...(os.length > 6 ? os.filter((k) => os.includes(acrossFrom(k))).slice(0, 1).map((k) => () => makeO.faces(r, k)) : [])], r).slice(0, 2).map((f) => f()) : [], late = os.length ? [metal[0], colour[0], ...acts] : [...metal, ...colour];
  const old = [first, make.scene(r, at(1)), make.find(at(2)), ...(three.length ? [] : [make.scene(r, at(0), first.quote)]), ...more, ...newer, ...three];
  return [...shuffle(late.length ? [...late, ...shuffle(old, r).slice(0, 7 - late.length)] : old, r), os.length > 3 && r() < .35 ? makeO.pairs(r, pick(['plain', 'sign', 'us'] as const, r), os) : done['w5-5'] && r() < .35 ? makeS.pairs(r, pick(['latin', 'does', 'card'] as const, r)) : ms.length > 1 && r() < .5 ? makeM.match(r, ms.slice(0, 4)) : done['w3-1'] && r() < .4 ? makeP.pairs(r, done['w3-5'] ? pick(['log', 'does', 'part', 'us'] as const, r) : done['w3-4'] ? pick(['log', 'part'] as const, r) : 'log') : done['w2-3'] && r() < .5 ? makeQ.pairs(r, done['w2-5'] ? pick(['made', 'temper'] as const, r) : 'made') : make.pairs(r, pick(['does', 'us'] as const, r), done['w1-4'] ? pick(['name', 'sign'] as const, r) : 'name')];
}
export { ELS, FACTS, METALS, OPS, PRINS, QUALS, STAGES, nameOf, type Any, type El, type Metal, type Op, type Prin, type Qual, type Stage, type Sub };
