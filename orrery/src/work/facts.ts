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
export const nameOf = (e: Sub | Metal | Stage) => (e === 'spirit' ? 'Spirit' : isStage(e) ? STAGE[e].name : isMetal(e) ? METAL[e].name : isPrin(e) ? PRINCIPLES[e].name : FACTS[e].name);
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

// ---------- Unit 3: the three principles ----------
export type Prin = 'sulphur' | 'mercury' | 'salt';
export const PRINS: Prin[] = ['sulphur', 'mercury', 'salt'];
/** Anything that has a flask of its own. */
export type Sub = Any | Prin;
export const isPrin = (k: string): k is Prin => (PRINS as string[]).includes(k);
export const PRINCIPLES: Record<Prin, { name: string; part: string; does: string; line: string; /** What it is of a burning log. */ log: string; els: El[]; us: string; inUs: string; scenes: string[]; people: string[] }> = {
  sulphur: { name: 'Sulphur', part: 'Soul', does: 'Burns, and gives character', line: 'Sulphur is what burns in a thing, and what makes it itself: its colour, its scent, its character.', log: 'Flame', els: ['fire'], us: 'What you want', inUs: 'It is the longing that gets you out of bed, and the thing you would argue for.',
    scenes: ['A candle flame dances on its wick.', 'You know the rose by its scent, before you see it.', 'Lamp oil catches light, and flares up.'], people: ['They have wanted to sing since they were four, and still do.', 'They care about this so much that their voice shakes.'] },
  mercury: { name: 'Mercury', part: 'Spirit', does: 'Moves, and joins', line: 'Mercury is what moves in a thing. It is light and quick, and it slips away when you try to hold it.', log: 'Smoke', els: ['air', 'water'], us: 'How you think and connect', inUs: 'It is the quick part, always running between what you want and what you do.',
    scenes: ['Steam curls up from a cup of tea.', 'Your breath shows on a cold morning, then it is gone.', 'By noon the puddle has vanished into the air.'], people: ['They explain each friend to the other, and the quarrel ends.', 'They change the subject six times before the tea is cool.'] },
  salt: { name: 'Salt', part: 'Body', does: 'Stays, and gives form', line: 'Salt is what stays. It gives a thing a solid form, so that it can last and be held.', log: 'Ash', els: ['earth'], us: 'Your body and habits', inUs: 'It is slow to change, and it is what keeps you steady.',
    scenes: ['The shell lasts long after the creature in it has gone.', 'The fire went out last night. The grey powder is still in the grate.', 'The sea pool dries up, and leaves white crystals on the rock.'], people: ['They walk the same road every morning, whatever the weather.', 'They eat, sleep and rest, and slowly feel like themselves again.'] },
};
/** Which of the three an element goes with. */
export const prinOf = (e: El): Prin => PRINS.find((p) => PRINCIPLES[p].els.includes(e))!;

// ---------- Unit 4: the seven metals ----------
export type Metal = 'lead' | 'tin' | 'iron' | 'copper' | 'quicksilver' | 'silver' | 'gold';
/** From the humblest to the finest, as the alchemists ranked them. */
export const METALS: Metal[] = ['lead', 'tin', 'iron', 'copper', 'quicksilver', 'silver', 'gold'];
/** Round the ring, from the slowest planet to the fastest. Counting on three places gives the days of the week. */
export const RING: Metal[] = ['lead', 'tin', 'iron', 'gold', 'copper', 'quicksilver', 'silver'];
export const WEEK: Metal[] = [0, 1, 2, 3, 4, 5, 6].map((i) => RING[(i * 3) % 7]);
export const isMetal = (k: string): k is Metal => (METALS as string[]).includes(k);
export interface MetalFact { name: string; planet: string; /** Its number among the painted planets. */ orb: number; line: string; why: string; /** What it shares with its planet, in a few words. */ bond: string; us: string; inUs: string; people: string[]; day: string; card: string; slug: string }
export const METAL: Record<Metal, MetalFact> = {
  lead: { name: 'Lead', planet: 'Saturn', orb: 6, line: 'Lead is dark, soft and very heavy, and it soon grows dull.', why: 'It belongs to Saturn, the slowest of the old planets.', bond: 'Both are slow, heavy and dull', us: 'Weight and patience', inUs: 'It is whatever you would rather put off, and also the patience that gets it done.', day: 'Saturday', card: 'The World', slug: 'major-21',
    people: ['They have put this off for a year, and it sits on them like a stone.', 'They wait for years, and do not give up.'] },
  tin: { name: 'Tin', planet: 'Jupiter', orb: 5, line: 'Tin is bright and light, and soft enough to bend.', why: 'It belongs to Jupiter, the great giver, because it makes other metals stronger when it joins them.', bond: 'Both give strength to others', us: 'Hope and generosity', inUs: 'It makes you open-handed, and sure that things will work out. Too much of it, and you promise more than you can give.', day: 'Thursday', card: 'Wheel of Fortune', slug: 'major-10',
    people: ['They buy supper for the whole table, and ask for nothing back.', 'They are quite certain that it will all turn out well.'] },
  iron: { name: 'Iron', planet: 'Mars', orb: 4, line: 'Iron is hard, dark and strong. Left in the damp, it rusts red.', why: 'It belongs to Mars, the red planet, named after the god of war.', bond: 'Both turn red, and both mean a fight', us: 'Courage and anger', inUs: 'They are the same strength. It can defend, begin or wound, and it needs to be used with care.', day: 'Tuesday', card: 'The Tower', slug: 'major-16',
    people: ['They stand up and say no, while everyone else looks at the floor.', 'They slam the door, and shout through it.'] },
  copper: { name: 'Copper', planet: 'Venus', orb: 3, line: 'Copper is warm and rosy, and over the years it turns green.', why: 'It belongs to Venus, the goddess of love. Her island was Cyprus, and copper is named after it.', bond: 'Her island gave the metal its name', us: 'Love and beauty', inUs: 'It is what draws you to people, and to whatever you find beautiful.', day: 'Friday', card: 'The Empress', slug: 'major-03',
    people: ['They cross the whole city to see one person for an hour.', 'They stop in the street to look at somebody’s roses.'] },
  quicksilver: { name: 'Quicksilver', planet: 'Mercury', orb: 2, line: 'Quicksilver is a liquid metal. It runs like water, shines like a mirror, and is poisonous.', why: 'It belongs to Mercury, the quick planet, and today it goes by the same name.', bond: 'Both are quick, and they share a name', us: 'A quick mind', inUs: 'It learns, talks and jokes. It can slip out of a hard question just as fast.', day: 'Wednesday', card: 'The Magician', slug: 'major-01',
    people: ['They have an answer ready before you finish asking.', 'They pick up the language in a month.'] },
  silver: { name: 'Silver', planet: 'the Moon', orb: 1, line: 'Silver is pale, and makes the best of mirrors. It darkens with time, and can be polished bright again.', why: 'It belongs to the Moon, which gives back the light of the Sun.', bond: 'Both give back the light of others', us: 'Memory and reflection', inUs: 'It shows you your own life, as still water shows the Moon.', day: 'Monday', card: 'The High Priestess', slug: 'major-02',
    people: ['They sit by the window, and think over the whole day.', 'They still remember what you wore when you met.'] },
  gold: { name: 'Gold', planet: 'the Sun', orb: 0, line: 'Gold never rusts or fades, and fire only makes it purer.', why: 'It belongs to the Sun, which shines with a light of its own.', bond: 'Both shine, and never grow dull', us: 'Being fully yourself', inUs: 'It is what shines in you when nothing is hidden, and nothing is forced.', day: 'Sunday', card: 'The Sun', slug: 'major-19',
    people: ['They sing it in their own way, and the room goes quiet.', 'They know who they are, and have no need to prove it.'] },
};

// ---------- Unit 5: the four colours ----------
export type Stage = 'black' | 'white' | 'yellow' | 'red';
/** In the order the vessel turns them. */
export const STAGES: Stage[] = ['black', 'white', 'yellow', 'red'];
export const isStage = (k: string): k is Stage => (STAGES as string[]).includes(k);
export interface StageFact { name: string; latin: string; ing: string; does: string; line: string; scenes: string[]; card: string; slug: string; /** Yellow has none: it stands between silver and gold. */ metal?: Metal }
export const STAGE: Record<Stage, StageFact> = {
  black: { name: 'Black', latin: 'Nigredo', ing: 'The blackening', does: 'The matter breaks down', line: 'Heated in its closed vessel, the matter falls apart, rots and turns black.', card: 'Death', slug: 'major-13', metal: 'lead',
    scenes: ['The lump in the vessel has fallen to pieces, and nothing is left of its old shape.', 'The matter has rotted, and no light gets through the glass.', 'It looks as if the whole thing has gone wrong. The work has only just begun.'] },
  white: { name: 'White', latin: 'Albedo', ing: 'The whitening', does: 'The matter is washed clean', line: 'The dark matter is washed, again and again, until it shines white.', card: 'The Moon', slug: 'major-18', metal: 'silver',
    scenes: ['It has been washed for the seventh time, and now it shines like snow.', 'All the dirt is gone. What is left is as pale as moonlight.', 'Drops run down the glass and rinse the matter, over and over.'] },
  yellow: { name: 'Yellow', latin: 'Citrinitas', ing: 'The yellowing', does: 'The matter begins to warm', line: 'The clean matter starts to warm, like the sky just before sunrise.', card: 'The Sun', slug: 'major-19',
    scenes: ['The pale matter takes on its first warmth, like the sky at dawn.', 'It is no longer cold, and it is not finished yet.', 'Some alchemists saw this stage, and others left it out of their books.'] },
  red: { name: 'Red', latin: 'Rubedo', ing: 'The reddening', does: 'The matter is finished', line: 'The fire is turned up, and the matter turns a deep, steady red that no longer changes.', card: 'The World', slug: 'major-21', metal: 'gold',
    scenes: ['The fire is at its strongest, and the matter no longer changes.', 'It is as deep as a ruby, and the long work is over.', 'At last the vessel can be opened.'] },
};
