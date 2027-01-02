// What the Work keeps, and how a finished round is recorded. Experience, the level, the streak and the day's quests are shared
// with the other courses (learn/state.ts); the lessons, the ranks and what is known belong to alchemy alone.
import { loadProgress, save, type Progress } from '../progress';
import { finish, learnOf, workOf, type Result, type Reward, type WorkState } from '../learn/state';
import { ENDS } from './course';
import { carry } from './rooms';

export { WORK_RANKS, workRank } from '../learn/ranks';
/** Records a finished round of the Work on a progress object that the caller saves. What was open is stored with it, worked out before
 *  the round is counted: opening a page writes nothing, or a device behind the account would look changed and be asked which to keep. */
export const finishWork = (p: Progress, r: Result, now = new Date()): Reward =>
  finish(p, r, now, (l) => { const s = workOf(l); carry(s); l.work = s; if (r.id !== null) s.at = r.id; return { done: s.done, cards: s.known, units: s.units, ends: ENDS, boss: 'Challenge', gain: (n) => { s.xp += n; } }; }, 'work');
/** Changes what the course keeps about the learner, and saves it. */
export function keepWork(change: (s: WorkState) => void) { const p = loadProgress(), l = learnOf(p), s = workOf(l); carry(s); change(s); l.work = s; p.learn = l; save(p); }
