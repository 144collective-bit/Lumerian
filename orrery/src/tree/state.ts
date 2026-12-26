// What the Tree keeps, and how a finished round is recorded. Experience, the level, the streak and the day's quests are shared
// with the other courses (learn/state.ts); the lessons, the ranks and what is known belong to Kabbalah alone.
import { loadProgress, save, type Progress } from '../progress';
import { finish, learnOf, levelOf, treeOf, type Result, type Reward, type TreeState } from '../learn/state';
import { ENDS } from './course';

/** The level of the Tree's own experience at which each rank begins. */
export const TREE_RANKS: [number, string, string][] = [
  [1, 'Wanderer', 'You have found the foot of the Tree.'],
  [3, 'Lamplighter', 'The first lamps are burning.'],
  [5, 'Climber', 'You know the way from branch to branch.'],
  [8, 'Pathwalker', 'The letters open to you as you go.'],
  [12, 'Keeper of the Tree', 'Every lamp is lit, from the ground to the crown.'],
];
export const treeRank = (xp: number) => [...TREE_RANKS].reverse().find(([from]) => levelOf(xp) >= from)!;
/** Records a finished round of the Tree on a progress object that the caller saves. */
export const finishTree = (p: Progress, r: Result, now = new Date(), seen: string[] = []): Reward =>
  finish(p, r, now, (l) => { const s = treeOf(l); l.tree = s; for (const f of seen) if (!l.flags.includes(f)) l.flags.push(f); return { done: s.done, cards: s.known, units: s.units, ends: ENDS, boss: 'Challenge', gain: (n) => { s.xp += n; } }; }, 'tree');
/** What two of the secret badges look for: the day of the week, and a full Moon. `moon` is how far the Moon stood ahead of the Sun, 0 to
 *  360, as the learner's own day began and as it ends; it is left out when that is not known. */
export const omens = (now: Date, moon?: [number, number] | null): string[] => [`tree-day-${now.getDay()}`, ...(moon && moon[0] < 180 && moon[1] >= 180 ? ['tree-full'] : [])];
/** Changes what the course keeps about the learner, and saves it. */
export function keepTree(change: (s: TreeState) => void) { const p = loadProgress(), l = learnOf(p), s = treeOf(l); change(s); l.tree = s; p.learn = l; save(p); }
