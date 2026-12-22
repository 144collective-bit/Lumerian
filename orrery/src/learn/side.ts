// The gold side quests: which sign, planet or element stands behind each card of the Major Arcana, learnt by lighting
// a wheel. They branch off the Path after Unit 4, are never needed to go on, and leave the cards' own marks alone.
import { BODIES, SIGNS, type Element } from '../correspondences';
import type { BodyId } from '../ephemeris';
import { shuffle, type Exercise, type Rng } from './make';
import type { Lesson } from './course';

/** A place on a wheel: the card that belongs there, and what it is called. */
export interface Seat { slug: string; name: string; glyph: string; el: Element; /** An element rather than a body in the sky. */ bare?: true }
export type WheelId = 'signs' | 'lights';
const LIGHTS: [BodyId, Element][] = [['sun', 'Fire'], ['moon', 'Water'], ['mercury', 'Air'], ['venus', 'Earth'], ['mars', 'Fire'], ['jupiter', 'Air'], ['saturn', 'Earth']];
export const WHEELS: Record<WheelId, Seat[]> = {
  signs: SIGNS.map((s) => ({ slug: s.card.slug, name: s.name, glyph: s.glyph, el: s.element })),
  lights: [
    ...LIGHTS.map(([id, el]) => ({ slug: BODIES[id].card!.slug, name: BODIES[id].name, glyph: BODIES[id].glyph.replace('\uFE0E', '') + '\uFE0E', el })),
    { slug: 'major-00', name: 'Air', glyph: '', el: 'Air', bare: true }, { slug: 'major-12', name: 'Water', glyph: '', el: 'Water', bare: true }, { slug: 'major-20', name: 'Fire', glyph: '', el: 'Fire', bare: true },
  ],
};

interface Part { title: string; text: string; slugs: string[] }
export interface Side extends Lesson { wheel: WheelId; line: string; about: string; intro: { title: string; text: string; art: string[] }; parts: Part[]; asks: { ask: string; right: string; why: string }[]; end: string }
export const SIDE: Side[] = [
  { id: 'g-signs', title: 'Light the wheel', kind: 'lesson', face: 'major-17', wheel: 'signs', line: 'The twelve signs',
    about: 'Twelve cards of the Major Arcana each belong to a sign of the zodiac. Put them in their places, and the wheel lights up and turns.',
    intro: { title: 'Twelve signs, twelve cards', text: 'Long ago, readers matched twelve of the cards to the twelve signs of the zodiac. You know the cards already. Now find out where each one sits in the sky.', art: ['major-04', 'major-17', 'major-08'] },
    parts: [
      { title: 'The fire signs', text: 'Aries is the ram, and rams’ heads are carved on The Emperor’s throne. Leo is the lion that Strength holds. Sagittarius is the archer, and Temperance has the same steady hand.', slugs: ['major-04', 'major-08', 'major-14'] },
      { title: 'The earth signs', text: 'Taurus is the bull, as steady as The Hierophant’s old rules. Virgo is careful and works alone, like The Hermit. Capricorn is the goat: look at The Devil’s horns.', slugs: ['major-05', 'major-09', 'major-15'] },
      { title: 'The air signs', text: 'Gemini is the twins, and The Lovers stand side by side. Libra is the scales in Justice’s hand. Aquarius carries water, and The Star pours it out.', slugs: ['major-06', 'major-11', 'major-17'] },
      { title: 'The water signs', text: 'Cancer is the crab, in its shell as The Chariot’s driver is in his armour. Scorpio is the sign of endings, so it goes to Death. Pisces is the fish, down in the deep water of The Moon.', slugs: ['major-07', 'major-13', 'major-18'] },
    ],
    asks: [
      { ask: 'Which card belongs to Leo, the lion?', right: 'major-08', why: 'Strength closes the lion’s mouth with her bare hands.' },
      { ask: 'Which card belongs to Capricorn, the goat?', right: 'major-15', why: 'The Devil has a goat’s horns.' },
      { ask: 'Which card belongs to Libra, the scales?', right: 'major-11', why: 'Justice holds the scales in her left hand.' },
      { ask: 'Which card belongs to Pisces, the fish?', right: 'major-18', why: 'The Moon shines on deep water, where Pisces is at home.' },
    ], end: 'All twelve signs are in their places, and the wheel is turning.' },
  { id: 'g-lights', title: 'The seven lights', kind: 'lesson', face: 'major-19', wheel: 'lights', line: 'Planets and elements',
    about: 'The other ten cards of the Major Arcana: seven for the old planets, and three for the elements. Light them all.',
    intro: { title: 'The ten that are left', text: 'Twelve cards went to the signs. Seven more went to the lights that people could see moving in the sky: the Sun, the Moon and five planets. The last three went to elements.', art: ['major-19', 'major-02', 'major-01'] },
    parts: [
      { title: 'The Sun and the Moon', text: 'The Sun is simply The Sun. But watch out: the Moon in the sky is The High Priestess, who has a crescent at her feet. The card called The Moon belongs to Pisces.', slugs: ['major-19', 'major-02'] },
      { title: 'Mercury and Venus', text: 'Mercury is quick, clever and good with words, like The Magician. Venus is love and beauty, and her sign is on The Empress’s shield.', slugs: ['major-01', 'major-03'] },
      { title: 'Mars, Jupiter and Saturn', text: 'Mars is force, and it strikes The Tower. Jupiter is luck and growth, and it turns the Wheel of Fortune. Saturn is slow and comes last, and so does The World.', slugs: ['major-16', 'major-10', 'major-21'] },
      { title: 'Three elements', text: 'The Fool steps out onto thin Air. The Hanged Man is as still as Water. Judgement is Fire, the call that wakes everyone up. Earth has no card of its own here.', slugs: ['major-00', 'major-12', 'major-20'] },
    ],
    asks: [
      { ask: 'Which card belongs to the Moon in the sky?', right: 'major-02', why: 'The High Priestess has the crescent at her feet. The card called The Moon is Pisces.' },
      { ask: 'Which card belongs to Venus?', right: 'major-03', why: 'The sign of Venus is on The Empress’s shield.' },
      { ask: 'Which card belongs to Mars?', right: 'major-16', why: 'Mars is sudden force, and The Tower is struck by it.' },
      { ask: 'Which card belongs to Saturn, the slowest?', right: 'major-21', why: 'Saturn was the last of the old planets, and The World is the last card.' },
    ], end: 'Seven lights and three elements. With the twelve signs, that is the whole Major Arcana.' },
];
export const sideById = (id: string) => SIDE.find((s) => s.id === id);
/** They open once the whole Major Arcana has been walked. */
export const sideOpen = (done: Record<string, unknown>) => !!done['u4-9'];

/** The rounds of a side quest: a few cards at a time, a question between, then the whole wheel from dark. */
export function buildSide(q: Side, r: Rng = Math.random): Exercise[] {
  const all = WHEELS[q.wheel].map((s) => s.slug), lit: string[] = [], out: Exercise[] = [{ t: 'teach', cards: [], step: { t: 'teach', ...q.intro } }], asks = [...q.asks];
  const wheel = (slugs: string[], why: string, whole?: true): Exercise => ({ t: 'wheel', cards: [], of: q.wheel, slugs: shuffle(slugs, r), lit: [...lit], why, whole });
  for (const p of q.parts) {
    out.push({ t: 'teach', cards: [], step: { t: 'teach', title: p.title, text: p.text, art: p.slugs } }, wheel(p.slugs, `${p.slugs.length === 2 ? 'Two' : 'Three'} more lights on the wheel.`)); lit.push(...p.slugs);
    // a question only about what has been taught, among cards that have been taught
    const i = asks.findIndex((a) => lit.includes(a.right)); if (i < 0 || lit.length < 4) continue; const [a] = asks.splice(i, 1), opts = shuffle([a.right, ...pick(lit.filter((s) => s !== a.right), 3, r)], r);
    out.push({ t: 'choice', cards: [], ask: a.ask, opts: opts.map((img) => ({ label: '', img })), a: opts.indexOf(a.right), why: a.why });
  }
  for (const a of asks) { const opts = shuffle([a.right, ...pick(all.filter((s) => s !== a.right), 3, r)], r); out.push({ t: 'choice', cards: [], ask: a.ask, opts: opts.map((img) => ({ label: '', img })), a: opts.indexOf(a.right), why: a.why }); }
  lit.length = 0; out.push(wheel(all, q.end, true)); return out;
}
const pick = <T>(list: readonly T[], n: number, r: Rng) => shuffle(list, r).slice(0, n);
