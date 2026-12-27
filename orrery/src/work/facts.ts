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
export const nameOf = (e: Sub | Metal | Stage | Op) => (e === 'spirit' ? 'Spirit' : isOp(e) ? OP[e].name : isStage(e) ? STAGE[e].name : isMetal(e) ? METAL[e].name : isPrin(e) ? PRINCIPLES[e].name : FACTS[e].name);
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

// ---------- Units 6 and 7: the twelve operations, in the order of the signs ----------
export type Op = 'calcination' | 'congelation' | 'fixation' | 'dissolution' | 'digestion' | 'distillation' | 'sublimation' | 'separation' | 'ceration' | 'fermentation' | 'multiplication' | 'projection';
export const OPS: Op[] = ['calcination', 'congelation', 'fixation', 'dissolution', 'digestion', 'distillation', 'sublimation', 'separation', 'ceration', 'fermentation', 'multiplication', 'projection'];
export const SIX = OPS.slice(0, 6), LATER = OPS.slice(6);
export const isOp = (k: string): k is Op => (OPS as string[]).includes(k);
export interface OpFact { name: string; plain: string; /** Its place among the signs, Aries first. */ at: number; sign: string; signWhy: string; does: string; line: string; us: string; inUs: string; scenes: string[]; people: string[]; card: string; slug: string; cardWhy: string; /** How it answers the step across the zodiac; said once, in Unit 7. */ across?: string }
export const OP: Record<Op, OpFact> = {
  calcination: { name: 'Calcination', plain: 'Burning', at: 0, sign: 'Aries', signWhy: 'Aries is the first fire sign of the year, and burning is the first step.', does: 'The matter is burned to ash', line: 'The matter is heated in an open dish until nothing is left but dry, pale ash.',
    us: 'Losing your pride', inUs: 'Something shows you that you were wrong, and it stings. Whatever is still there afterwards is truly yours.', card: 'The Emperor', slug: 'major-04', cardWhy: 'The throne is bare stone, and the mountains behind it are bare too. Everything soft has gone, and what is left will stand.',
    scenes: ['The lump glows in an open dish, until only a pale powder is left.', 'Everything that could burn has gone. What is left will not burn again.', 'It went in as one solid lump, and it came out as fine, dry dust.'],
    people: ['They were told they were wrong, in front of everyone. It stung, and then it freed them.', 'They lost the grand title, and found that they could live without it.'] },
  congelation: { name: 'Congelation', plain: 'Setting', at: 1, sign: 'Taurus', signWhy: 'Taurus is an earth sign, slow and steady, and here the matter turns to earth.', does: 'A liquid turns solid', line: 'The warm liquid is left to cool and stand still, until it sets and crystals grow in it.',
    us: 'Settling down', inUs: 'A wild idea or a strong mood grows calm, and takes a shape that you can hold and use.', card: 'The Hierophant', slug: 'major-05', cardWhy: 'The teacher sits quite still between two stone pillars, and hands down what was settled long ago.',
    scenes: ['It is left to stand, and by morning it holds its own shape.', 'Nobody stirs it. Small, clear crystals are growing at the bottom.', 'It was runny and warm. Now you can tip the flask, and nothing spills.'],
    people: ['They had a hundred ideas a day. This week they chose one and wrote it down.', 'They stop rushing about, and at last the plan takes shape.'] },
  fixation: { name: 'Fixation', plain: 'Making it stay', at: 2, sign: 'Gemini', signWhy: 'Gemini is an air sign, always on the move. Here, what moves is taught to stay.', does: 'The matter no longer flies off', line: 'The matter is heated gently, many times, until no more vapour rises and it stays where it is.',
    us: 'Keeping your word', inUs: 'You make a choice, and you still stand by it when it gets hard.', card: 'The Lovers', slug: 'major-06', cardWhy: 'Two people stand under an angel. The card is about a choice, and about standing by it.',
    scenes: ['It used to turn to vapour at the first touch of heat. Now it sits over the flame and does not stir.', 'The flame burns below, and not a wisp rises from the matter.', 'It has been heated again and again, and now it does not escape.'],
    people: ['They said they would come every Sunday. It is raining hard, and here they are.', 'They wanted to give up many times. Each time, they chose to stay.'] },
  dissolution: { name: 'Dissolution', plain: 'Dissolving', at: 3, sign: 'Cancer', signWhy: 'Cancer is a water sign, and water loosens whatever is hard.', does: 'A solid melts away in water', line: 'The dry matter is put into water. Slowly it comes apart, until you cannot see it any more.',
    us: 'Letting feelings flow', inUs: 'You stop holding yourself together so tightly. You cry, or say it out loud, and something hard goes soft.', card: 'The Chariot', slug: 'major-07', cardWhy: 'The driver wears armour, and water runs behind. Like the crab of Cancer, the card is hard outside and soft within.',
    scenes: ['The lump gets smaller and smaller, until there is nothing left to see.', 'You cannot see it any more, but it is there in every drop.', 'What was hard comes apart, without any fire at all.'],
    people: ['They kept a brave face for months. Tonight they cried, and it helped.', 'They had been cold with a friend. They said sorry, and the coldness was gone.'] },
  digestion: { name: 'Digestion', plain: 'Slow warming', at: 4, sign: 'Leo', signWhy: 'Leo belongs to the Sun, which ripens fruit without burning it.', does: 'The matter ripens in gentle heat', line: 'The sealed vessel stands in warm water for weeks, and the matter slowly ripens inside.',
    us: 'Giving it time', inUs: 'You turn something over for weeks, kindly and without pushing, until it is ready.', card: 'Strength', slug: 'major-08', cardWhy: 'A woman closes a lion’s mouth with gentle hands. It is strength that does not force.',
    scenes: ['The vessel stands in warm water for forty days, and nobody hurries it.', 'The heat is no stronger than a hen sitting on her eggs.', 'It must never boil. It only has to stay warm, day and night.'],
    people: ['They do not answer at once. They carry the question about with them for weeks.', 'They are kind to the shy newcomer for months, and never push.'] },
  distillation: { name: 'Distillation', plain: 'Distilling', at: 5, sign: 'Virgo', signWhy: 'Virgo is the sign of sorting with care. Here the good part is kept, and the rest is left behind.', does: 'The pure part is drawn off', line: 'The liquid is heated until it rises as vapour. It cools in a long glass beak, and falls as clear drops into another flask.',
    us: 'Finding what matters', inUs: 'You go over it again and again, until only the part that counts is left.', card: 'The Hermit', slug: 'major-09', cardWhy: 'The Hermit has left everything below, and has kept one small, clear light.',
    scenes: ['It rises as vapour, runs down a long glass beak and falls, drop by drop.', 'What lands in the second flask is clearer than what was in the first.', 'They do it seven times over, and each time what they collect is purer.'],
    people: ['They cut the long speech down to three sentences, and everyone remembered them.', 'They went through every box in the house, and kept only what they love.'] },
  sublimation: { name: 'Sublimation', plain: 'Rising up', at: 6, sign: 'Libra', signWhy: 'Libra is an air sign, and its scales part the light from the heavy. Here the light part rises.', does: 'A solid rises as vapour, and settles', line: 'The dry matter is warmed until it turns straight to vapour. It rises, and settles as fine crystals at the top of the glass.',
    us: 'Rising above it', inUs: 'You step back from a quarrel and look down on it from higher up, where you can see both sides.', card: 'Justice', slug: 'major-11', cardWhy: 'The figure sits above the quarrel with level scales and a raised sword, and sees both sides.',
    across: 'Burning leaves ash at the bottom. Rising leaves crystals at the top.',
    scenes: ['It never turns to liquid. It goes straight up, and frosts the top of the glass.', 'The bottom is almost bare now, and fine white needles hang from the roof of the vessel.', 'The heavy part stays below. The light part has left it, without a single drop.'],
    people: ['They were furious. Then they went for a long walk, and began to see both sides.', 'They stop counting who did what, and look at the whole year instead.'] },
  separation: { name: 'Separation', plain: 'Parting', at: 7, sign: 'Scorpio', signWhy: 'Scorpio belongs to Mars, whose metal is iron. A blade parts one thing from another.', does: 'The matter is parted in two', line: 'The liquid stands until it falls into two layers. Then the lower one is drained off, and each is kept by itself.',
    us: 'Knowing what is yours', inUs: 'You see which worries are really your own, and you put the others down.', card: 'Death', slug: 'major-13', cardWhy: 'The rider moves on, and what is over is left behind. The card parts what has ended from what goes on.',
    across: 'One draws a liquid together into a solid. The other pulls it apart.',
    scenes: ['The cloudy mix has stood all night, and now there is a clean line across the middle.', 'A tap is opened. The lower layer runs out, and the upper one stays.', 'It looked like one thing. Now there are two, and each has a glass of its own.'],
    people: ['They used to carry the worries of the whole family. Now they carry only their own.', 'They have learned to say: that is your anger, and it is not mine.'] },
  ceration: { name: 'Ceration', plain: 'Softening', at: 8, sign: 'Sagittarius', signWhy: 'Sagittarius is a fire sign that can change and bend. Its fire melts the matter, and does not burn it.', does: 'Dry matter turns soft as wax', line: 'Drops of liquid are added to the hard, dry matter over a low flame, until it grows soft and flows like wax.',
    us: 'Becoming gentler', inUs: 'You have been stiff and certain. Little by little you bend, and let something new in.', card: 'Temperance', slug: 'major-14', cardWhy: 'An angel pours from cup to cup, a little at a time, until the mix is right.',
    across: 'One makes the matter firm, so that it stays. The other makes it soft, so that it can flow.',
    scenes: ['One drop at a time falls on the hard, dry cake, until it gives way under a finger.', 'It no longer cracks. It bends, and it takes the print of a thumb.', 'Over a low flame it begins to flow, slow and thick, and it still holds together.'],
    people: ['They were always sure that they were right. Lately they have begun to ask.', 'They had a strict rule for everything. Now they let the small things go.'] },
  fermentation: { name: 'Fermentation', plain: 'Bringing to life', at: 9, sign: 'Capricorn', signWhy: 'Capricorn begins at midwinter in the north. In the darkest days, the light starts to come back.', does: 'New life stirs in the matter', line: 'A little of something living is added to the quiet matter. It begins to bubble, and new life works all through it.',
    us: 'Finding new life', inUs: 'After a long, dull time something catches your interest, and soon it has changed everything.', card: 'The Devil', slug: 'major-15', cardWhy: 'It is the card of strong desire. That can chain us, but it is also the heat that sets things working.',
    across: 'One lets the old shape go. The other brings new life in.',
    scenes: ['Nothing had moved for weeks. Now small bubbles are rising, and a foam forms on top.', 'A pinch of the old batch is stirred in, and by evening the whole vessel is alive.', 'It froths and grows warm, though there is no flame beneath it.'],
    people: ['They had been dull all winter. Then a friend lent them a guitar, and now they play every night.', 'One good talk set them off, and now they are full of plans.'] },
  multiplication: { name: 'Multiplication', plain: 'Making more', at: 10, sign: 'Aquarius', signWhy: 'Aquarius is the water bearer, who pours out enough for everyone.', does: 'A little becomes a great deal', line: 'The finished matter is taken through the Work again. Each time it grows stronger, and there is more of it.',
    us: 'Passing it on', inUs: 'You teach what you know, or share what you have, and it grows instead of running out.', card: 'The Star', slug: 'major-17', cardWhy: 'Under the stars, water is poured on the land and into the pool. There is plenty, and it does not run out.',
    across: 'One keeps everything in a single closed vessel. The other makes enough for many.',
    scenes: ['From one flask they fill five more, and the first is still full.', 'It goes through the whole Work once again, and comes out ten times as strong.', 'Where there was only a pinch, there is now a whole jar.'],
    people: ['They taught two neighbours to bake, and now the whole street has bread.', 'They share every trick they know, and end up with more than they had.'] },
  projection: { name: 'Projection', plain: 'Casting it on', at: 11, sign: 'Pisces', signWhy: 'Pisces is the last sign, where all things flow into one. This is the last step.', does: 'A pinch of powder changes a metal', line: 'A pinch of the finished red powder is thrown on melted metal. It was said to turn the whole of it to gold.',
    us: 'Changing what you touch', inUs: 'What you have become shows in all you do, and it rubs off on the people near you.', card: 'The Moon', slug: 'major-18', cardWhy: 'In moonlight the whole land looks changed, though nobody has moved a stone.',
    across: 'One gathers the pure part, drop by drop. The other gives it away in a single throw.',
    scenes: ['A few red grains fall into the melted lead, and the colour begins to spread.', 'The stone is ground fine. A pinch of it is wrapped in wax, and dropped into the pot.', 'There is nothing left to do to the stone itself. Now they see what it can do.'],
    people: ['When they walk into a room, everyone breathes out.', 'They never preach. But the people near them slowly become kinder.'] },
};
/** The step on the other side of the zodiac. */
export const acrossFrom = (k: Op): Op => OPS[(OPS.indexOf(k) + 6) % 12];
