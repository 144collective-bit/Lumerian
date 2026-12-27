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

// ---------- Unit 2: the four qualities, and the temperaments ----------
export type Qual = 'hot' | 'cold' | 'wet' | 'dry';
export const QUALS: Qual[] = ['hot', 'cold', 'wet', 'dry'];
export const QUALITIES: Record<Qual, { name: string; /** As a thing. */ noun: string; does: string; line: string; /** The other of its pair. */ other: Qual; els: [El, El]; scenes: string[] }> = {
  hot: { name: 'Hot', noun: 'heat', does: 'Opens and lifts', line: 'Heat opens things out, lifts them, and gets them moving.', other: 'cold', els: ['fire', 'air'], scenes: ['Popcorn jumps in the pan.', 'A balloon left in the sun swells.', 'The music gets going, and the whole room is up and dancing.'] },
  cold: { name: 'Cold', noun: 'cold', does: 'Slows and gathers', line: 'Cold slows things down, and draws them close together.', other: 'hot', els: ['water', 'earth'], scenes: ['Honey from the fridge will hardly pour.', 'People huddle together at a winter bus stop.', 'A pond goes still, and sets as ice.'] },
  wet: { name: 'Wet', noun: 'wetness', does: 'Gives way and mixes', line: 'What is wet has no shape of its own. It fits whatever holds it, and mixes easily.', other: 'dry', els: ['air', 'water'], scenes: ['Soup takes the shape of whichever bowl it is in.', 'Two colours of paint run into each other.', 'Somebody changes their plans to fit in with everyone else.'] },
  dry: { name: 'Dry', noun: 'dryness', does: 'Holds its own shape', line: 'What is dry keeps its own shape, and its own edges.', other: 'wet', els: ['earth', 'fire'], scenes: ['A brick is the same shape wherever you put it.', 'Every grain of sand stays separate from the next.', 'Somebody says no, and will not be talked round.'] },
};
export const MADE: Record<El, [Qual, Qual]> = { fire: ['hot', 'dry'], air: ['hot', 'wet'], water: ['cold', 'wet'], earth: ['cold', 'dry'] };
/** What an element is made of, in words: “hot and dry”. */
export const madeOf = (e: El) => MADE[e].join(' and ');
/** The element made of these two, whichever way round. */
export const elementOf = (a: Qual, b: Qual): El | undefined => ELS.find((e) => MADE[e].includes(a) && MADE[e].includes(b));
/** What an element becomes when one of its qualities turns into the other of its pair. */
export const turned = (e: El, q: Qual): El => elementOf(QUALITIES[q].other, MADE[e].find((x) => x !== q)!)!;
/** The four changes that go round the wheel, each with something it looks like. */
export const TURNS: { from: El; to: El; q: Qual; like: string }[] = [
  { from: 'fire', to: 'air', q: 'dry', like: 'A bonfire dies down, and warm smoke drifts away.' },
  { from: 'air', to: 'water', q: 'hot', like: 'The warm air of evening cools, and dew settles on the grass.' },
  { from: 'water', to: 'earth', q: 'wet', like: 'A puddle dries up, and leaves hard mud behind.' },
  { from: 'earth', to: 'fire', q: 'cold', like: 'A lump of coal is heated, until it glows and burns.' },
];
export const TEMPERS: Record<El, { name: string; humour: string; like: string; /** What the word means now. */ now: string; scenes: string[] }> = {
  fire: { name: 'Choleric', humour: 'Yellow bile', like: 'Quick, bold and easily angered', now: 'Bad-tempered', scenes: ['They decide in a second, and lose their temper almost as fast.', 'They have taken charge before anybody asks them to.'] },
  air: { name: 'Sanguine', humour: 'Blood', like: 'Cheerful, sociable and changeable', now: 'Hopeful', scenes: ['They know everyone at the party by the end of the night.', 'They have a new hobby every month, and love them all.'] },
  water: { name: 'Phlegmatic', humour: 'Phlegm', like: 'Calm, kind and slow to move', now: 'Hard to upset', scenes: ['The train is cancelled. They shrug, and open a book.', 'They listen for an hour, and never once interrupt.'] },
  earth: { name: 'Melancholic', humour: 'Black bile', like: 'Thoughtful, careful and given to worry', now: 'Sad', scenes: ['They check that the door is locked, then check it again.', 'They think it over for a week before they answer.'] },
};
