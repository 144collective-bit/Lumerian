// What the Wheel keeps, and how a finished round is recorded. Experience, the level, the streak and the day's quests are
// shared with the tarot Path (learn/state.ts); the lessons, the ranks and what is known belong to astrology alone.
import { loadProgress, save, type Progress } from '../progress';
import { finish, learnOf, levelOf, skyOf, type Result, type Reward, type SkyState } from '../learn/state';
import { ENDS, signAtLon, type Sky } from './course';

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
export const finishSky = (p: Progress, r: Result, now = new Date(), seen: string[] = []): Reward =>
  finish(p, r, now, (l) => { const s = skyOf(l); l.sky = s; for (const f of seen) if (!l.flags.includes(f)) l.flags.push(f); return { done: s.done, cards: s.known, units: s.units, ends: ENDS, boss: 'Challenge', gain: (n) => { s.xp += n; } }; });
/** The small things some secret badges look for, in a round finished under this sky. `moon` is how far the Moon stood ahead of the
 *  Sun, 0 to 360, as the learner's own day began and as it ends; `sun` is the learner's Sun sign, where it is known. */
export function omens(r: Result, sky: Sky, moon: [number, number], sun: number | null): string[] {
  const out: string[] = [];
  if (moon[0] < 180 && moon[1] >= 180) out.push('sky-full');
  if (sun !== null && signAtLon(sky.lon[0]) === sun) out.push('sky-season');
  if (sky.retro[2] && r.of > 0 && r.right === r.of) out.push('sky-mercury');
  if (r.run >= 10) out.push('sky-ten');
  return out;
}
/** Changes what the course keeps about the learner, and saves it. */
export function keepSky(change: (s: SkyState) => void) { const p = loadProgress(), l = learnOf(p), s = skyOf(l); change(s); l.sky = s; p.learn = l; save(p); }
