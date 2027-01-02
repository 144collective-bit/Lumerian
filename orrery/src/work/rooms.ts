// The eleven rooms of the temple, and the rules for what is open, what comes next and what the learner is called.
// One rule holds the rest: nothing new ever closes something already open. No page code here.
import { LESSONS, UNITS } from './course';
import type { Lesson } from './kit';
import type { WorkState } from '../learn/state';

export type Level = 'Neophyte' | 'Adept' | 'Master';
export interface Room { n: number; id: string; name: string; level: Level; line: string; chapters: string[]; still: 'gate' | 'hall' | 'black' | 'wall' }
const room = (n: number, id: string, name: string, line: string, chapters: string, still: Room['still'] = 'wall'): Room => ({ n, id, name, level: n <= 5 ? 'Neophyte' : n <= 7 ? 'Adept' : 'Master', line, chapters: chapters.split(' '), still });
export const ROOMS: Room[] = [
  room(1, 'gate', 'The Gate', 'Hermes and Thoth', 'h1', 'gate'),
  room(2, 'hall', 'The Hall of Seven Principles', 'All seven principles, together', 'h2', 'hall'),
  room(3, 'court', 'The Court of Elements', 'Fire, Air, Water, Earth and Ether', 'w1 w2'),
  room(4, 'fire', 'The Fire Room', 'Sulphur, Mercury and Salt', 'w3'),
  room(5, 'treasury', 'The Treasury', 'The seven metals', 'w4'),
  room(6, 'black', 'The Black Chamber', 'The four colours of the Work', 'w5', 'black'),
  room(7, 'below', 'The Workshop Below', 'The seven stages', 'h7'),
  room(8, 'star', 'The Star Ceiling', 'The twelve operations', 'w6 w7'),
  room(9, 'vault', 'The Hidden Vault', 'The Rosicrucians', 'h9'),
  room(10, 'pillars', 'The Two Pillars', 'The Golden Dawn', 'h10'),
  room(11, 'roof', 'The Roof at Sunrise', 'Your own Great Work', 'h11'),
];
export const roomOf = (lessonId: string) => ROOMS.find((r) => UNITS.some((u) => r.chapters.includes(u.id) && u.lessons.some((l) => l.id === lessonId)));

/** The lessons of a room that are written. A room without any cannot be entered. */
export const lessonsIn = (r: Room) => UNITS.filter((u) => r.chapters.includes(u.id)).flatMap((u) => u.lessons);
export const written = (r: Room) => lessonsIn(r).length > 0;
/** The room behind the next door: the one after this that can be entered. */
export const nextDoor = (r: Room) => ROOMS.find((x) => x.n > r.n && written(x));

/** Whether a lesson is open in a list of them: it is done or saved as open, it comes first, or the one before it is done.
 *  A chapter not yet written holds no lessons, so it is passed over by itself. */
const openIn = (list: Lesson[], id: string, s: Pick<WorkState, 'done' | 'open'>) => { const i = list.findIndex((l) => l.id === id); return i >= 0 && (i === 0 || !!s.done[id] || !!s.open?.includes(id) || !!s.done[list[i - 1].id]); };
export const opens = (id: string, s: Pick<WorkState, 'done' | 'open'>) => openIn(LESSONS, id, s);

/** The next lesson: the first open one still to be done after where the learner last was, or failing that the first of all. */
export function nextFor(s: Pick<WorkState, 'done' | 'open' | 'at'>): Lesson | null {
  // where they last were, or the furthest they have got, when that is not known
  const last = LESSONS.findIndex((l) => l.id === s.at && s.done[l.id]), from = last >= 0 ? last : LESSONS.reduce((a, l, i) => (s.done[l.id] ? i : a), -1);
  const due = (l: Lesson) => !s.done[l.id] && opens(l.id, s);
  return LESSONS.slice(from + 1).find(due) ?? LESSONS.find(due) ?? null;
}

/** The room the learner is in: where the next lesson is, and with none left the furthest that can be entered. */
export const roomNow = (s: Pick<WorkState, 'done' | 'open' | 'at'>): Room => { const n = nextFor(s); return (n && roomOf(n.id)) || [...ROOMS].reverse().find(written)!; };
/** What to do next in one room: the next lesson of all if it is here, or else the first open one still to be done. */
export const dueIn = (r: Room, s: Pick<WorkState, 'done' | 'open' | 'at'>): Lesson | null => { const here = lessonsIn(r), n = nextFor(s); return n && here.includes(n) ? n : here.find((l) => !s.done[l.id] && opens(l.id, s)) ?? null; };

/** The chapters there were before their ids were saved. */
const FIRST = ['w1', 'w2', 'w3', 'w4', 'w5', 'w6'];
/** When chapters arrive, marks as open whatever was open without them and would not be now. True when it changed `s`.
 *  It only ever gives `s` new lists, so it is safe on a copy that is read and never saved. */
export function carry(s: WorkState): boolean {
  const before = s.rooms ?? (Object.keys(s.done).length || s.asked ? FIRST : []);
  const old = UNITS.filter((u) => before.includes(u.id)).flatMap((u) => u.lessons);
  const kept = old.filter((l) => openIn(old, l.id, s) && !opens(l.id, s)).map((l) => l.id);
  // a chapter only a newer version knows stays on the list, so that version does not take it as new again
  const now = UNITS.filter((u) => u.lessons.length).map((u) => u.id), fresh = now.filter((id) => !s.rooms?.includes(id));
  if (kept.length) s.open = [...(s.open ?? []), ...kept];
  if (fresh.length) s.rooms = [...(s.rooms ?? []), ...fresh];
  return kept.length > 0 || fresh.length > 0;
}

/** The title comes from the two tests alone, however far someone has read. */
export const levelOfWork = (done: Record<string, unknown>): Level => (done['i2-1'] ? 'Master' : done['i1-1'] ? 'Adept' : 'Neophyte');
/** Someone who learned here before the temple. Whether they have been told of it is kept on the device (state.ts), and the page asks. */
export const isReturning = (s: WorkState) => !s.done['h1-1'] && Object.keys(s.done).some((id) => id.startsWith('w'));
