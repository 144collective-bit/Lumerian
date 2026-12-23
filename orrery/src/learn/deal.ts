// Your own table without its page: the shuffle, how it is written into the journal, and what stands out in it.
import { cardInfo } from '../cards';
import { DECK } from '../correspondences';
import { PLACES } from './table';

const title = (slug: string) => cardInfo(slug).card.title;
export interface Own { t: number; q: string; rev: boolean; cards: { slug: string; rev: boolean }[]; at: number; words: string[]; sum: string }

/** Ten cards from the whole deck, truly shuffled, some of them reversed if that was wanted. */
export function deal(rev: boolean, rnd = crypto.getRandomValues(new Uint32Array(DECK.length + 10))): Own['cards'] {
  const deck = DECK.map((c) => c.slug);
  for (let i = deck.length - 1; i > 0; i--) { const j = rnd[i] % (i + 1); [deck[i], deck[j]] = [deck[j], deck[i]]; }
  return PLACES.map((_, k) => ({ slug: deck[k], rev: rev && k !== 1 && rnd[deck.length + k] % 2 === 1 }));   // the crossing card is always read upright
}
/** The reading as it goes into the journal: the cards on one line, as the Arcana writes them, then whatever was written. */
export function journalText(o: Own): string {
  const name = (c: Own['cards'][number]) => title(c.slug) + (c.rev ? ' reversed' : '');
  return [`Celtic Cross${o.q.trim() ? ` (${o.q.trim()})` : ''}: ${o.cards.map(name).join(', ')}.`, ...o.cards.flatMap((c, k) => (o.words[k]?.trim() ? [`${PLACES[k].name}, ${name(c)}: ${o.words[k].trim()}`] : [])), ...(o.sum.trim() ? [`In one sentence: ${o.sum.trim()}`] : [])].join('\n');
}
/** What stands out before any card is read: the trumps, and the suit there is most of. */
export function stock(slugs: string[]): string {
  const n = (s: string) => slugs.filter((x) => x.startsWith(s)).length, big = n('major'), suits = (['wands', 'cups', 'swords', 'pentacles'] as const).map((s) => [s, n(s)] as const).sort((a, b) => b[1] - a[1]), [top, next] = suits;
  const OF = { wands: 'what you want to do', cups: 'what you feel', swords: 'what you think', pentacles: 'work, money and home' }, none = suits.filter(([, k]) => !k).map(([s]) => s[0].toUpperCase() + s.slice(1));
  return [big > 4 ? `${big} of your ten cards are from the Major Arcana, so this is a big matter.` : big ? `${big} of your ten cards ${big > 1 ? 'are' : 'is'} from the Major Arcana.` : 'No Major Arcana at all: this is about everyday life.',
    top[1] > next[1] && top[1] > 2 ? `Most of the rest are ${top[0][0].toUpperCase()}${top[0].slice(1)}: ${OF[top[0]]}.` : '', none.length === 1 ? `There are no ${none[0]}.` : ''].filter(Boolean).join(' ');
}
