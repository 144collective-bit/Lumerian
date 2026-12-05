// The alchemy of the four elements, as the app uses it outside the guide: each element's qualities,
// signs, suit and court, the element of a moment's sky, and the day's prompt on the Today sheet.
// Small on purpose: the guide's prose lives in ./guide/alchemy.ts and loads only with the guide.
import { geo, type BodyId } from './ephemeris';
import { SIGNS, ELEMENT_GLYPH, tarotOpts, type Element } from './correspondences';

export const ELEMENTS: Element[] = ['Fire', 'Air', 'Water', 'Earth'];

export interface ElementLore {
  hot: boolean; wet: boolean;
  temperament: string; humour: string; season: string; direction: string;
  suit: 'wands' | 'cups' | 'swords' | 'pentacles';
  /** The elemental trump of the Golden Dawn. */
  trump: string;
  /** The Hebrew mother letter (Earth has none of its own). */
  letter: string;
  /** In a word or two: what the element does. */
  verb: string;
  /** What it gives, and what too much of it costs. */
  gift: string; excess: string;
  /** Ways to bring the element in when a chart or a day lacks it. */
  bring: string[];
  /** Questions for the day's prompt. */
  prompts: string[];
}

export const ELEMENT_LORE: Record<Element, ElementLore> = {
  Fire: {
    hot: true, wet: false, temperament: 'Choleric', humour: 'Yellow bile', season: 'Summer', direction: 'South',
    suit: 'wands', trump: 'major-20', letter: 'Shin', verb: 'rises and transforms',
    gift: 'will, courage, vision and the spark that starts things', excess: 'haste, temper and burning out',
    bring: ['Begin one thing you have been putting off, today', 'Move your body until you are warm', 'Sit with a candle and name what you want', 'Work with the Wands, the Sun card or Judgement'],
    prompts: ['What do you want badly enough to start today?', 'Where is your energy going, and is it going where you mean it to?', 'What would you do now if you were not afraid of getting it wrong?', 'What needs burning away so something new can grow?'],
  },
  Air: {
    hot: true, wet: true, temperament: 'Sanguine', humour: 'Blood', season: 'Spring', direction: 'East',
    suit: 'swords', trump: 'major-00', letter: 'Aleph', verb: 'moves and connects',
    gift: 'thought, words, perspective and connection', excess: 'scattered attention, coldness and endless talk',
    bring: ['Write the thing down before you decide', 'Talk it through with someone who disagrees', 'Breathe slowly: four counts in, four out', 'Work with the Swords, the Fool or Justice'],
    prompts: ['What story are you telling yourself about today?', 'What needs saying plainly, and to whom?', 'Where would a step back show you the whole picture?', 'Which idea keeps returning to you? Follow it.'],
  },
  Water: {
    hot: false, wet: true, temperament: 'Phlegmatic', humour: 'Phlegm', season: 'Winter', direction: 'West',
    suit: 'cups', trump: 'major-12', letter: 'Mem', verb: 'dissolves and feels',
    gift: 'feeling, intuition, memory and compassion', excess: 'drowning in moods, drifting and losing your edges',
    bring: ['Let yourself feel the thing you have been managing', 'Take a long bath, swim or walk by water', 'Record a dream or a memory before it fades', 'Work with the Cups, the Moon or the Hanged Man'],
    prompts: ['What are you feeling under what you are doing?', 'What does your body know that your mind has not caught up with?', 'Who needs your tenderness today, including you?', 'What could you let dissolve instead of holding together?'],
  },
  Earth: {
    hot: false, wet: false, temperament: 'Melancholic', humour: 'Black bile', season: 'Autumn', direction: 'North',
    suit: 'pentacles', trump: 'major-21', letter: 'Tav (shared with Saturn)', verb: 'holds and makes real',
    gift: 'patience, the body, craft and what lasts', excess: 'stubbornness, worry and being stuck in the material',
    bring: ['Finish one practical task with your hands', 'Eat slowly, and notice it', 'Put a date and a number on a plan', 'Work with the Pentacles, the World or the Hermit'],
    prompts: ['What can you make real today, however small?', 'What does your body need that you keep postponing?', 'What would steady, unglamorous effort build here?', 'What are you holding onto that has stopped serving you?'],
  },
};

export const qualities = (e: Element) => `${ELEMENT_LORE[e].hot ? 'hot' : 'cold'} and ${ELEMENT_LORE[e].wet ? 'wet' : 'dry'}`;
/** The element opposite: it shares no quality. */
export const opposite = (e: Element): Element => ELEMENTS.find((x) => ELEMENT_LORE[x].hot !== ELEMENT_LORE[e].hot && ELEMENT_LORE[x].wet !== ELEMENT_LORE[e].wet)!;
/** The two neighbours on the circle, each sharing one quality, with what changes on the way. */
export function neighbours(e: Element): { to: Element; keeps: string; change: string }[] {
  const L = ELEMENT_LORE[e];
  return ELEMENTS.filter((x) => x !== e && x !== opposite(e)).map((to) => {
    const T = ELEMENT_LORE[to], sameHeat = T.hot === L.hot;
    return sameHeat
      ? { to, keeps: L.hot ? 'heat' : 'cold', change: T.wet ? 'takes on moisture' : 'dries out' }
      : { to, keeps: L.wet ? 'moisture' : 'dryness', change: T.hot ? 'is warmed' : 'cools' };
  });
}
export const signsOf = (e: Element) => SIGNS.map((s, i) => ({ s, i })).filter((x) => x.s.element === e);
/** The court rank that is the element of its suit: the fiery, watery, airy and earthy part. */
export function courtRankOf(e: Element): number {
  const fiery = tarotOpts.knightsFixed ? 14 : 12;   // the Golden Dawn's Kings: Knights in Rider-Waite-Smith by default
  return e === 'Fire' ? fiery : e === 'Water' ? 13 : e === 'Air' ? 26 - fiery : 11;
}
export const SUIT_OF: Record<Element, string> = { Fire: 'wands', Water: 'cups', Air: 'swords', Earth: 'pentacles' };
export const elementGlyph = (e: Element) => ELEMENT_GLYPH[e];

/** How much each placement weighs in an element count: the lights and the Ascendant most, the slow planets least. */
export const WEIGHT: Partial<Record<BodyId | 'asc', number>> = {
  sun: 3, moon: 3, asc: 3, mercury: 2, venus: 2, mars: 2, jupiter: 1.5, saturn: 1.5, uranus: 0.5, neptune: 0.5, pluto: 0.5,
};
export interface Balance { score: Record<Element, number>; total: number; who: Record<Element, string[]> }
/** The four elements in a set of placements (longitudes), weighted. */
export function balanceOf(points: { id: string; lon: number }[]): Balance {
  const score = { Fire: 0, Air: 0, Water: 0, Earth: 0 } as Record<Element, number>, who = { Fire: [], Air: [], Water: [], Earth: [] } as Record<Element, string[]>;
  let total = 0;
  for (const p of points) {
    const w = WEIGHT[p.id as BodyId | 'asc']; if (!w) continue;
    const e = SIGNS[Math.floor((((p.lon % 360) + 360) % 360) / 30)].element;
    score[e] += w; total += w; who[e].push(p.id);
  }
  return { score, total, who };
}
export const strongest = (b: Balance) => ELEMENTS.slice().sort((x, y) => b.score[y] - b.score[x])[0];
export const weakest = (b: Balance) => ELEMENTS.slice().sort((x, y) => b.score[x] - b.score[y])[0];

const SKY: BodyId[] = ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto'];
export const skyBalance = (d: Date) => balanceOf(SKY.map((id) => ({ id, lon: geo(id, d).lon })));

/** The day's alchemy: the Moon's element, which changes every two or three days, and a question from it. */
export function dayAlchemy(d: Date) {
  const moon = SIGNS[Math.floor((((geo('moon', d).lon % 360) + 360) % 360) / 30)], e = moon.element, L = ELEMENT_LORE[e];
  const day = Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 864e5);
  return { element: e, moonSign: moon, prompt: L.prompts[day % L.prompts.length], sky: skyBalance(d) };
}
