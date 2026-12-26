// What the course teaches of the four elements and the fifth, in everyday words. It agrees with the Alchemy guide (src/guide/alchemy.ts).
export type El = 'fire' | 'air' | 'water' | 'earth';
export type Any = El | 'spirit';
export const ELS: El[] = ['fire', 'air', 'water', 'earth'];
export interface ElementFact {
  name: string;
  /** What it does, in a few words; what it is; and what it is in a person. */
  does: string; line: string; us: string;
  /** When it has taken over, and when it has run dry. */
  much: string; little: string;
  /** Small scenes that show it at work. */
  scenes: string[];
  /** Someone who could do with more of it, and why. */
  need: [string, string];
  /** How its sign is drawn, and why. */
  sign: string;
}
export const FACTS: Record<El, ElementFact> = {
  fire: {
    name: 'Fire', does: 'Rises and transforms', line: 'Fire climbs, spreads, and changes whatever it touches.', us: 'Will and courage', much: 'Haste, temper and burning out', little: 'Nothing ever gets started',
    scenes: ['You finally begin the thing you have put off for months.', 'Somebody speaks up when nobody else dares to.', 'Raw clay goes into the kiln, and comes out as something new.'],
    need: ['Someone has a plan, the time and the money, and still has not begun.', 'Fire is the courage to begin.'],
    sign: 'A triangle pointing up, the way flames climb.',
  },
  air: {
    name: 'Air', does: 'Moves and connects', line: 'Air is never still. It passes between things and joins them up.', us: 'Thought and speech', much: 'Endless talk, and nothing decided', little: 'Stuck in one view of things',
    scenes: ['You talk a problem over with a friend, and it makes sense at last.', 'The smell of fresh bread reaches the end of the street.', 'You step back, and see both sides of the argument.'],
    need: ['Someone is so deep in a quarrel that they cannot see any other side of it.', 'Air steps back, and sees the whole picture.'],
    sign: 'It points up like Fire, because air rises too. The line tells them apart.',
  },
  water: {
    name: 'Water', does: 'Dissolves and gathers', line: 'Water sinks, softens and dissolves. It takes the shape of whatever holds it.', us: 'Feeling and memory', much: 'Drowning in moods', little: 'Feelings put off until later',
    scenes: ['An old song brings a whole summer back to you.', 'A spoonful of salt vanishes into a warm pan.', 'You have a good cry, and feel lighter afterwards.'],
    need: ['Someone copes with everything, and says they will be sad about it later.', 'Water lets a feeling run its course.'],
    sign: 'A triangle pointing down, the way rain falls and rivers run.',
  },
  earth: {
    name: 'Earth', does: 'Holds and lasts', line: 'Earth settles, keeps its shape, and stays where it is put.', us: 'The body and patience', much: 'Worry, and the same old routine', little: 'Plans that are never finished',
    scenes: ['A stone wall stands long after its builder has gone.', 'You put a little money aside every month for ten years.', 'You see the job through to the end, then sweep the floor.'],
    need: ['Someone has ten good ideas a day, and has never finished one of them.', 'Earth sees a thing through until it is real.'],
    sign: 'It points down like Water, because earth sinks too. The line tells them apart.',
  },
};
/** The element across the wheel, which shares nothing with this one. */
export const OPPOSITE: Record<El, El> = { fire: 'water', water: 'fire', air: 'earth', earth: 'air' };
export const nameOf = (e: Any) => (e === 'spirit' ? 'Spirit' : FACTS[e].name);
export const isEl = (s: string): s is El => (ELS as string[]).includes(s);
