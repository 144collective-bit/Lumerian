// Flashcards that train the links between the three arts as chains: a sign, its element, its trump, its ruler
// and the ruler's metal; an element, its qualities, its suit, its court rank and its trump. Each card shows the
// chain so far and asks for the next link. Spaced by Leitner boxes, kept with the rest of progress.
import { SIGNS, BODIES, DECK } from './correspondences';
import { cardInfo } from './cards';
import { LABEL_TOPIC } from './topics';
import { ELEMENTS, ELEMENT_LORE, SUIT_OF, courtRankOf, qualities, elementGlyph } from './alchemy';
import { loadProgress, save, practised, dayKey, tally, type Progress } from './progress';

export interface Link { label: string; is: string }
export interface Flashcard { id: string; chain: Link[]; step: number; ask: string }

const title = (slug: string) => DECK.find((c) => c.slug === slug)!.title;
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
const RANKS: Record<number, string> = { 11: 'Pages', 12: 'Knights', 13: 'Queens', 14: 'Kings' };

function elementChain(e: (typeof ELEMENTS)[number]): Link[] {
  return [
    { label: 'Element', is: `${elementGlyph(e)} ${e}` },
    { label: 'Qualities', is: cap(qualities(e)) },
    { label: 'Suit', is: cap(SUIT_OF[e]) },
    { label: 'Court rank', is: RANKS[courtRankOf(e)] },
    { label: 'Elemental trump', is: title(ELEMENT_LORE[e].trump) },
  ];
}
function signChain(i: number): Link[] {
  const s = SIGNS[i], r = BODIES[s.ruler];
  return [
    { label: 'Sign', is: `${s.glyph} ${s.name}` },
    { label: 'Element', is: `${elementGlyph(s.element)} ${s.element}` },
    { label: 'Trump', is: s.card.title },
    { label: 'Ruler', is: `${r.glyph} ${r.name}` },
    { label: 'Ruler’s metal', is: r.metal! },
  ];
}
const ASK: Record<string, string> = {
  Qualities: 'Which two qualities?', Suit: 'Which suit?', 'Court rank': 'Which court rank?', 'Elemental trump': 'Which trump carries it?',
  Element: 'Which element?', Trump: 'Which trump?', Ruler: 'Which planet rules it?', 'Ruler’s metal': 'And that planet’s metal?',
  Decan: 'Which sign, and which planet rules this decan?',
};
/** The 36 decan cards, Two to Ten of each suit, in zodiac order: card, then its sign and planet. */
function decans(): Flashcard[] {
  const out: { i: number; n: number; f: Flashcard }[] = [];
  for (const suit of ['wands', 'cups', 'swords', 'pentacles']) for (let n = 2; n <= 10; n++) {
    const slug = `${suit}-${String(n).padStart(2, '0')}`, info = cardInfo(slug), s = SIGNS[info.sign!], b = BODIES[info.body!];
    const chain = [{ label: 'Card', is: title(slug) }, { label: 'Decan', is: `${b.glyph} ${b.name} in ${s.glyph} ${s.name}` }];
    out.push({ i: info.sign!, n, f: { id: `d-${slug}`, chain, step: 1, ask: ASK.Decan } });
  }
  return out.sort((a, b) => a.i - b.i || a.n - b.n).map((x) => x.f);
}
const make = (id: string, chain: Link[]): Flashcard[] => [1, 2, 3, 4].map((step) => ({ id: `${id}.${step}`, chain, step, ask: ASK[chain[step].label] }));

/**
 * Every card, in the order new ones are introduced: the four elements first, then the signs round the zodiac,
 * then the 36 decans.
 * Built on each call, since the court ranks follow the Knights-or-Kings setting.
 */
export const allCards = (): Flashcard[] => [
  ...ELEMENTS.flatMap((e) => make(`e-${e.toLowerCase()}`, elementChain(e))),
  ...SIGNS.flatMap((_, i) => make(`s-${i}`, signChain(i))),
  ...decans(),
];
export const cardById = (id: string) => allCards().find((c) => c.id === id);

/** Days until a card in each box comes round again. */
export const INTERVAL = [0, 1, 3, 7, 14, 30, 60];
export const NEW_PER_DAY = 8;
const add = (day: string, n: number) => { const d = new Date(day + 'T12:00:00'); d.setDate(d.getDate() + n); return dayKey(d); };

/** Today's cards: those due, then new ones up to the day's allowance. */
export function dueToday(today: string, p: Progress = loadProgress()): Flashcard[] {
  const CARDS = allCards();
  const due = CARDS.filter((c) => p.cards[c.id] && p.cards[c.id].d <= today);
  const newToday = Object.values(p.cards).filter((s) => s.f === today).length;
  const fresh = CARDS.filter((c) => !p.cards[c.id]).slice(0, Math.max(0, NEW_PER_DAY - newToday));
  return [...due, ...fresh];
}
export type Grade = 'again' | 'good' | 'easy';
/** Grade a card: again sends it back to the start (and keeps it in today's round), good moves it up a box, easy two. */
export function grade(id: string, g: Grade, today: string, p: Progress = loadProgress()): Progress {
  const was = p.cards[id], b = g === 'again' ? 0 : Math.min(INTERVAL.length - 1, (was?.b ?? 0) + (g === 'easy' ? 2 : 1));
  p.cards[id] = { b, d: add(today, INTERVAL[b]), f: was?.f ?? today };
  const c = cardById(id);
  if (c) tally(LABEL_TOPIC[c.chain[c.step].label], g !== 'again', p);
  practised(p, today); save(p);
  return p;
}
/** How many cards are learned (box 3 or more: remembered a week or longer), seen, and in all. */
export function deckStats(p: Progress = loadProgress()) {
  const s = Object.values(p.cards);
  return { learned: s.filter((x) => x.b >= 3).length, seen: s.length, total: allCards().length };
}
