// The learner's own Tree: the paths of the Sun, the Moon and the rising sign. Each sign of the zodiac has a letter, and each letter
// a path, so where something stands in the sky says which path it lights. Whose sky it is, is worked out in mine.ts.
import { PATHS } from '../cards';
import { climb } from './arcana';
import { LETTERS, SINGLES, type LetterId } from './letters';
export type Who = 'sun' | 'moon' | 'rise';
/** One of the three: its path, and whether it comes from the learner's own birth or from today's sky. */
export interface Own { who: Who; k: LetterId; yours: boolean }
/** The letter of a sign, counted from Aries: the twelve single letters run in the order of the zodiac. */
export const letterOfSign = (s: number): LetterId => SINGLES[((s % 12) + 12) % 12];
/** An example, for when the sky has not been worked out. */
export const SAMPLE: Own[] = [{ who: 'sun', k: 'teth', yours: false }, { who: 'moon', k: 'qoph', yours: false }, { who: 'rise', k: 'lamed', yours: false }];
export const signOfOwn = (o: Own) => LETTERS[o.k].of;
/** What it is called: Your Sun, Today’s Moon, The sign rising now. */
export const nameOf = (o: Own) => (o.who === 'rise' ? (o.yours ? 'Your rising sign' : 'The sign rising now') : `${o.yours ? 'Your' : 'Today’s'} ${o.who === 'sun' ? 'Sun' : 'Moon'}`);
/** The same, in the middle of a sentence. */
export const inWords = (o: Own) => nameOf(o).replace(/^Your/, 'your').replace(/^The/, 'the').replace(/^Today/, 'today');
export const standsIn = (o: Own) => (o.who === 'rise' ? `${signOfOwn(o)} rising` : `${o.who === 'sun' ? 'Sun' : 'Moon'} in ${signOfOwn(o)}`);
/** The paths themselves, each once: two of the three can share a sign. */
export const pathsOf = (own: Own[]) => [...new Set(own.map((o) => o.k))];
export const lampsOf = (own: Own[]) => [...new Set(pathsOf(own).flatMap(climb))].sort((a, b) => b - a);
/** The fewest paths from one lamp to another, keeping clear of some lamps on the way. */
export function wayTo(from: number, to: number, clear: number[] = []): LetterId[] {
  const seen = new Map<number, [number, LetterId] | null>([[from, null]]), queue = [from], ids = Object.keys(LETTERS) as LetterId[];
  while (queue.length) { const at = queue.shift()!; if (at === to) break; PATHS.forEach((p, i) => { const on = p.from === at ? p.to : p.to === at ? p.from : 0; if (on && !seen.has(on) && !clear.includes(on)) { seen.set(on, [at, ids[i]]); queue.push(on); } }); }
  const way: LetterId[] = []; for (let at = to, s = seen.get(at); s; s = seen.get(at)) { way.unshift(s[1]); at = s[0]; } return way;
}
/** The climb from the ground up to a path and along it: at least two cards, so a path that starts at the ground goes on to the heart. */
export function climbAlong(k: LetterId): LetterId[] { const [low, top] = climb(k), way = [...wayTo(10, low, [top]), k]; return way.length > 1 ? way : [...way, ...wayTo(top, 6, [10])]; }
