// A lesson as it is played: what it builds, with a question from before put first, and the step that says it in the language put
// just before the last. Neither is scored. No page code here.
import { UNITS } from './course';
import { subjects, type Ex, type Lesson, type Rng } from './kit';
import { ROOMS, roomOf } from './rooms';
import { IN_WORDS } from './sources';
import type { WorkState } from '../learn/state';

type Choice = Extract<Ex, { t: 'choice' }>;
type Learnt = Pick<WorkState, 'done' | 'known'>;
const asked = (x: Choice) => `${x.ask}|${x.quote ?? ''}`;

/** A question from the challenge of a finished chapter in an earlier room, on what is known least. Those questions stand alone. */
function fromBefore(x: Lesson, today: Ex[], s: Learnt, r: Rng): Choice | undefined {
  const here = roomOf(x.id)!.n;
  if (x.kind === 'boss' || here === 1) return;
  const ends = ROOMS.filter((room) => room.n < here).flatMap((room) => room.chapters).flatMap((c) => UNITS.find((u) => u.id === c)?.lessons.slice(-1) ?? []).filter((l) => s.done[l.id]);
  const now = new Set(today.flatMap((y) => (y.t === 'choice' ? [asked(y)] : [])));
  const pool = ends.flatMap((l) => l.build(r)).filter((y): y is Choice => y.t === 'choice' && !now.has(asked(y)));
  // one of no subject comes after every other, and those equally weak are drawn by lot
  const weak = (y: Choice) => Math.min(99, ...subjects(y).map((k) => s.known[k]?.b ?? 0)), low = Math.min(...pool.map(weak)), least = pool.filter((y) => weak(y) === low);
  return least[Math.floor(r() * least.length)];
}

export function roundFor(x: Lesson, s: Learnt, r: Rng): Ex[] {
  const xs = x.build(r), back = fromBefore(x, xs, s, r);
  if (x.words && s.done['h2-8']) xs.splice(-1, 0, { t: 'teach', title: x.words[0], text: x.words[1], from: IN_WORDS });
  return back ? [{ ...back, free: true }, ...xs] : xs;
}
