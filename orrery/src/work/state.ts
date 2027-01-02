// What the Work keeps, and how a finished round is recorded. Experience, the level, the streak and the day's quests are shared
// with the other courses (learn/state.ts); the lessons and what is known belong to alchemy alone.
import { loadProgress, save, type Progress } from '../progress';
import { finish, learnOf, workOf, type Result, type Reward, type WorkState } from '../learn/state';
import { ENDS, UNITS } from './course';
import { carry } from './rooms';

/** Records a finished round of the Work on a progress object that the caller saves. What was open is stored with it, worked out before
 *  the round is counted: opening a page writes nothing, or a device behind the account would look changed and be asked which to keep. */
export const finishWork = (p: Progress, r: Result, now = new Date()): Reward =>
  finish(p, r, now, (l) => { const s = workOf(l); carry(s); l.work = s; if (r.id !== null) s.at = r.id; return { done: s.done, cards: s.known, units: s.units, ends: ENDS, boss: 'Challenge', named: (n) => UNITS[n - 1].name, gain: (n) => { s.xp += n; } }; }, 'work');
/** Changes what the course keeps about the learner, and saves it. */
export function keepWork(change: (s: WorkState) => void) { const p = loadProgress(), l = learnOf(p), s = workOf(l); carry(s); change(s); l.work = s; p.learn = l; save(p); }

/** That the note about the temple was answered here. It has a place of its own, which never syncs: kept with the progress, it would make
 *  this device look changed, and someone with newer progress on another would be asked which to keep, and could lose lessons. */
export const NOTE = 'orrery.temple.note';
let answered = false;   // for this visit, where nothing can be stored
export const noteAnswered = (): boolean => { try { return answered || localStorage.getItem(NOTE) !== null; } catch { return answered; } };
export function answerNote() { answered = true; try { localStorage.setItem(NOTE, '1'); } catch { /* storage unavailable */ } }
