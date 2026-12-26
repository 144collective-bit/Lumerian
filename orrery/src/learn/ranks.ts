// The ranks of the courses. Each counts only what was earned in its own course; the level is shared (learn/state.ts).
// They are kept apart from the lessons, so that a profile can name a rank without loading a whole course.
import { RANKS, levelOf, pathXp, skyOf, treeOf, type LearnState, type ShownId } from './state';

/** The level of astrology's own experience at which each rank begins. */
export const SKY_RANKS: [number, string, string][] = [
  [1, 'Stargazer', 'You have looked up.'],
  [3, 'Skywatcher', 'The wheel has begun to turn for you.'],
  [5, 'Navigator', 'You can find your way round the sky.'],
  [8, 'Chart reader', 'A chart is a sentence you can read.'],
  [12, 'Astrologer', 'The sky and the chart speak together.'],
];
export const skyRank = (xp: number) => [...SKY_RANKS].reverse().find(([from]) => levelOf(xp) >= from)!;
/** The level of the Tree's own experience at which each rank begins. */
export const TREE_RANKS: [number, string, string][] = [
  [1, 'Wanderer', 'You have found the foot of the Tree.'],
  [3, 'Lamplighter', 'The first lamps are burning.'],
  [5, 'Climber', 'You know the way from branch to branch.'],
  [8, 'Pathwalker', 'The letters open to you as you go.'],
  [12, 'Keeper of the Tree', 'Every lamp is lit, from the ground to the crown.'],
];
export const treeRank = (xp: number) => [...TREE_RANKS].reverse().find(([from]) => levelOf(xp) >= from)!;
/** The level of the Work's own experience at which each rank begins. */
export const WORK_RANKS: [number, string, string][] = [
  [1, 'Apprentice', 'You have lit the furnace.'],
  [3, 'Fire-keeper', 'You know how much heat a thing can bear.'],
  [5, 'Distiller', 'You can draw the fine from the coarse.'],
  [8, 'Alchemist', 'The metals answer to you.'],
  [12, 'Maker of the Stone', 'The Work is whole, and so are you.'],
];
export const workRank = (xp: number) => [...WORK_RANKS].reverse().find(([from]) => levelOf(xp) >= from)!;

export const COURSES: { id: ShownId; name: string; ranks: [number, string, string][]; own: (l: LearnState) => number }[] = [
  { id: 'tarot', name: 'Tarot', ranks: RANKS, own: pathXp },
  { id: 'sky', name: 'Astrology', ranks: SKY_RANKS, own: (l) => skyOf(l).xp },
  { id: 'tree', name: 'Kabbalah', ranks: TREE_RANKS, own: (l) => treeOf(l).xp },
];
/** Which rank has been reached in each course that has been started, counted from 0. */
export type RankSteps = Partial<Record<ShownId, number>>;
export function rankSteps(l: LearnState): RankSteps {
  const out: RankSteps = {};
  for (const c of COURSES) { const xp = c.own(l); if (xp > 0) out[c.id] = c.ranks.filter(([from]) => levelOf(xp) >= from).length - 1; }
  return out;
}
