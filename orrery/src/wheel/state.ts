// What the Wheel keeps, and how a finished round is recorded. Experience, the level, the streak and the day's quests are
// shared with the tarot Path (learn/state.ts); the lessons, the ranks and what is known belong to astrology alone.
import { loadProgress, save, type Progress } from '../progress';
import { finish, learnOf, levelOf, skyOf, type Result, type Reward, type SkyState } from '../learn/state';
import { ENDS } from './course';

/** The level of astrology's own experience at which each rank begins. */
export const SKY_RANKS: [number, string, string][] = [
  [1, 'Stargazer', 'You have looked up.'],
  [3, 'Skywatcher', 'The wheel has begun to turn for you.'],
  [5, 'Navigator', 'You can find your way round the sky.'],
  [8, 'Chart reader', 'A chart is a sentence you can read.'],
  [12, 'Astrologer', 'The sky and the chart speak together.'],
];
export const skyRank = (xp: number) => [...SKY_RANKS].reverse().find(([from]) => levelOf(xp) >= from)!;
/** Records a finished round of the Wheel on a progress object that the caller saves. */
export const finishSky = (p: Progress, r: Result, now = new Date()): Reward =>
  finish(p, r, now, (l) => { const s = skyOf(l); l.sky = s; return { done: s.done, cards: s.known, units: s.units, ends: ENDS, boss: 'Challenge', gain: (n) => { s.xp += n; } }; });
/** Changes what the course keeps about the learner, and saves it. */
export function keepSky(change: (s: SkyState) => void) { const p = loadProgress(), l = learnOf(p), s = skyOf(l); change(s); l.sky = s; p.learn = l; save(p); }
