// What belongs to each sphere beyond its name: its planet, its strength and its shadow, its archangel and its tarot cards, as the
// Golden Dawn sets them out, with a few everyday moments to know it by.
import { tarotOpts } from '../correspondences';
export type Sign = 'moon' | 'mercury' | 'venus' | 'sun' | 'mars' | 'jupiter' | 'saturn' | 'zodiac' | 'motion' | 'elements';
export interface Facts {
  deep: string;
  sign: Sign; /** What it holds, as an answer and as it stands in a sentence. */ planet: string; ofPlanet: string; planetLine: string;
  strength: string; strengthLine: string; /** Empty for the two highest, which have none. */ shadow: string; shadowLine: string;
  angel: string; angelLine: string; cardsLine: string;
  /** Moments that belong to it, and someone showing its strength, and its shadow. */
  moments: string[]; does: string[]; slips: string[];
  /** A quiet question to end its lesson on. */ reflect?: string;
}
export const FACTS: Record<number, Facts> = {
  1: {
    deep: 'This is the crown, the single point where everything begins. It is not anything in particular yet, so it still holds everything.',
    sign: 'motion', planet: 'The First Motion', ofPlanet: 'the First Motion', planetLine: 'Kether has no planet. The Golden Dawn calls it the First Motion: the first stirring of all, before there were any stars.',
    strength: 'Attainment', strengthLine: 'Reaching the end of the climb, with nothing left out.', shadow: '', shadowLine: 'Nothing here has gone wrong yet.',
    angel: 'Metatron', angelLine: 'In old stories, Metatron was once Enoch, who walked with God and was taken up to heaven. This is the angel nearest the throne.',
    cardsLine: 'The Aces belong to Kether, the first sphere. Each Ace is a whole suit still folded up in one card, like a seed.',
    moments: ['You look up at the stars and forget yourself', 'Nothing has begun, and anything could happen', 'You wake, and for a second you are nobody in particular', 'Everything goes silent, and so do you'],
    does: ['They have finished the climb, and want for nothing', 'They have no need to be anyone in particular'], slips: [],
    reflect: 'Who are you when you are not being anyone in particular?',
  },
  2: {
    deep: 'This is the flash before the thought: pure energy, with no words yet and no shape. It comes all at once, and it cannot be forced.',
    sign: 'zodiac', planet: 'The zodiac', ofPlanet: 'the zodiac', planetLine: 'Chokmah has no planet of its own. It holds the whole zodiac, the great wheel of stars, so all twelve signs belong here.',
    strength: 'Devotion', strengthLine: 'Giving your whole heart to it at once. Tiphareth shares this strength, a little every day.', shadow: '', shadowLine: 'Nothing here has gone wrong yet.',
    angel: 'Ratziel', angelLine: 'Ratziel’s name is often read as “secret of God”. In old stories, Ratziel gave Adam a book of all the secrets of creation.',
    cardsLine: 'The Twos belong to Chokmah, the second sphere, the first step out from the beginning. Think of the Two of Wands, holding the world in one hand.',
    moments: ['An idea arrives while you are in the shower', 'You suddenly see the answer, and cannot say how', 'A burst of energy gets you out of your chair', 'You set off before you know where it will lead'],
    does: ['They catch the spark, and drop everything to follow it', 'They give their whole heart from the very first moment'], slips: [],
    reflect: 'When did an answer last arrive before you could explain it?',
  },
  3: {
    deep: 'Binah is like a deep, dark sea. It takes in the first spark and holds it until it has a shape. Nothing becomes real without a limit.',
    sign: 'saturn', planet: 'Saturn', ofPlanet: 'Saturn', planetLine: 'Saturn is the slowest of the planets you can see, and the keeper of time. It stands for limits, patience and things built to last.',
    strength: 'Silence', strengthLine: 'Being quiet for long enough to understand.', shadow: 'Avarice', shadowLine: 'Holding on so tightly that nothing can grow.',
    angel: 'Tzaphkiel', angelLine: 'Tzaphkiel’s name is often read as “contemplation of God”. This is the angel of quiet, patient looking.',
    cardsLine: 'The Threes belong to Binah, the third sphere, where an idea first takes shape. Think of the Three of Pentacles, building to a plan.',
    moments: ['You finally understand why they did it', 'You wait until you are ready to answer', 'You give a loose idea its first outline', 'You let a sadness teach you something'],
    does: ['They let a friend talk, and do not rush to fix it', 'They stay quiet until they have understood'], slips: ['They save so hard that they never enjoy a thing', 'They keep every good idea to themselves, just in case'],
    reflect: 'What in your life is waiting to be given a shape?',
  },
  4: {
    deep: 'Here is the open hand: kindness, welcome, and more than enough. Chesed builds, feeds and forgives, like a good ruler in a time of peace.',
    sign: 'jupiter', planet: 'Jupiter', ofPlanet: 'Jupiter', planetLine: 'Jupiter is the largest planet. In astrology it brings growth, good fortune and a generous heart.',
    strength: 'Obedience', strengthLine: 'Keeping to what is right, even when you are the one in charge.', shadow: 'Tyranny', shadowLine: 'Giving, so long as everyone does as you say.',
    angel: 'Tzadkiel', angelLine: 'Tzadkiel’s name is often read as “righteousness of God”. This is the angel of mercy and of plenty.',
    cardsLine: 'The Fours belong to Chesed, the fourth sphere, where things settle and feel safe. Think of the Four of Wands, a garland hung for a celebration.',
    moments: ['You lay an extra place at the table', 'You forgive a debt and forget about it', 'You say yes before they finish asking', 'You give someone a second chance'],
    does: ['They run the club, and keep its rules like everyone else', 'They made the promise as leader, and are the first to keep it'], slips: ['They pay for everything, and expect to decide everything', 'They give help nobody asked for, and will not hear no'],
    reflect: 'Who has been generous to you, and how did it feel?',
  },
  5: {
    deep: 'Here is the power to stop, to choose and to cut away. A garden needs pruning, a day needs an end, and some things deserve a firm no.',
    sign: 'mars', planet: 'Mars', ofPlanet: 'Mars', planetLine: 'Mars is the red planet: courage, drive, and the will to stand and fight when something is worth it.',
    strength: 'Courage', strengthLine: 'Doing the hard thing that needs doing.', shadow: 'Cruelty', shadowLine: 'Using your strength to hurt.',
    angel: 'Khamael', angelLine: 'Khamael’s name is often read as “one who sees God”. This is the guardian, the angel of courage and protection.',
    cardsLine: 'The Fives belong to Geburah, the fifth sphere, where things are tested and sometimes broken. Think of the Five of Cups: three spilled, two still standing.',
    moments: ['You say no, and mean it', 'You keep to a limit you set yourself', 'You stand up for someone smaller than you', 'You tell a noisy neighbour that enough is enough'],
    does: ['They step in when a stranger is being bullied', 'They end a plan that is only causing harm'], slips: ['They go on shouting after the other person has said sorry', 'They mock someone who cannot answer back'],
    reflect: 'What is one thing you could say no to this week?',
  },
  6: {
    deep: 'This is the middle of the Tree, and the middle of you: the calm self beneath all the moods and opinions. It holds everything else together.',
    sign: 'sun', planet: 'The Sun', ofPlanet: 'the Sun', planetLine: 'The planets circle the Sun and are lit by it. Tiphareth sits in the middle of the Tree in the same way.',
    strength: 'Devotion', strengthLine: 'Giving yourself, a little every day, to becoming whole.', shadow: 'Pride', shadowLine: 'Being at the centre, and thinking it is all about you.',
    angel: 'Raphael', angelLine: 'Raphael’s name means “God heals”. This is the healer, who makes things whole again.',
    cardsLine: 'The Sixes belong to Tiphareth, the sixth sphere, where things come back into balance. Look for the scales on the Six of Pentacles.',
    moments: ['For a minute, everything seems to fit together', 'You make peace between two friends', 'You stop pretending, and feel like yourself', 'You feel calm in the middle of a busy day'],
    does: ['They come back to what matters most to them, year after year', 'They give an hour each day to their life’s work'], slips: ['They take the credit for what the whole team did', 'They turn every story back to themselves'],
    reflect: 'When do you feel most like yourself?',
  },
  10: {
    deep: 'This is where the light finally lands: stones, weather, bread, your own two hands. An idea becomes real once it has happened here.',
    sign: 'elements', planet: 'The four elements', ofPlanet: 'the four elements', planetLine: 'Malkuth has no planet in the sky, because it is the Earth itself. It holds the four elements: fire, water, air and earth.',
    strength: 'Discernment', strengthLine: 'Seeing what is really there, not what you wish were there.', shadow: 'Inertia', shadowLine: 'Staying put because moving is a bother.',
    angel: 'Sandalphon', angelLine: 'In old stories, Sandalphon gathers up people’s prayers and weaves them into a garland.',
    cardsLine: 'Ten is as far as a suit can go. The Tens belong to Malkuth, the tenth sphere, where things are finished and solid.',
    moments: ['You cook a meal and sit down to eat it', 'You feel the grass under your bare feet', 'You plant a bulb in cold soil', 'You carry the shopping up the stairs'],
    does: ['They look under the bonnet before buying the car', 'They count what is in the purse, not what they hope is there'], slips: ['They stay in a job they dislike because leaving is a bother', 'They keep a broken chair for years and never mend it'],
  },
  9: {
    deep: 'Just behind the everyday world are the pictures you carry: dreams, memories, moods, and habits you never chose. They shape what you do before you notice.',
    sign: 'moon', planet: 'The Moon', ofPlanet: 'the Moon', planetLine: 'The Moon has no light of its own. It reflects, and it changes every night, just as moods and dreams do.',
    strength: 'Independence', strengthLine: 'Standing on your own feet, whatever mood is passing.', shadow: 'Idleness', shadowLine: 'Drifting from one mood to the next, and never beginning.',
    angel: 'Gabriel', angelLine: 'Gabriel is the messenger, who brings news in visions and dreams.',
    cardsLine: 'The Nines belong to Yesod, the ninth sphere. Here everything is gathered together, one step before it becomes real.',
    moments: ['You wake from a dream that stays with you all day', 'An old smell brings back a whole summer', 'You reach for your phone without deciding to', 'You walk into a room and sense its mood'],
    does: ['They feel low today, and go for their run all the same', 'They make up their own mind, whatever the crowd feels'], slips: ['They daydream about the plan all afternoon and never start it', 'They wait for the right mood, and the week goes by'],
  },
  8: {
    deep: 'Here the world is given names. Lists, maps, sums, recipes and clever arguments all live in Hod. So does magic, which works through words and signs.',
    sign: 'mercury', planet: 'Mercury', ofPlanet: 'Mercury', planetLine: 'Mercury is the quick messenger: the planet of words, learning and trade.',
    strength: 'Truthfulness', strengthLine: 'Using words to show how things are.', shadow: 'Dishonesty', shadowLine: 'Using clever words to hide it, even from yourself.',
    angel: 'Michael', angelLine: 'Michael’s name asks a question: “Who is like God?” The Golden Dawn places Michael here, though some other systems choose Raphael.',
    cardsLine: 'The Eights belong to Hod, the eighth sphere, where things are worked out with care. Think of the Eight of Pentacles, practising a craft.',
    moments: ['You write a list before you go to the shops', 'You find the exact word you were looking for', 'You work out the quickest way across town', 'You read the instructions twice'],
    does: ['They own up that the mistake was theirs', 'They say plainly what the small print means'], slips: ['They word the advert so that nobody spots the fault', 'They talk their way out of an apology'],
  },
  7: {
    deep: 'Here is what you love before you can say why: music, colour, desire, a friend you would cross the country for. It keeps you going when reason gives up.',
    sign: 'venus', planet: 'Venus', ofPlanet: 'Venus', planetLine: 'Venus is the planet of love, beauty and pleasure, and of whatever draws you closer.',
    strength: 'Unselfishness', strengthLine: 'Loving without keeping count.', shadow: 'Selfish desire', shadowLine: 'Wanting so much that other people stop mattering.',
    angel: 'Haniel', angelLine: 'Haniel’s name is often read as “grace of God”. This is the angel of love and of lovely things.',
    cardsLine: 'The Sevens belong to Netzach, the seventh sphere, where desire is put to the test. Think of the Seven of Cups, full of tempting things.',
    moments: ['A song comes on and you have to dance', 'You keep painting long past bedtime', 'You fall in love with a colour', 'You travel for hours just to hug a friend'],
    does: ['They cook for a sick neighbour and never mention it', 'They give away the last slice, and gladly'], slips: ['They take the bigger share and hope nobody minds', 'They chase a thrill and forget who is waiting at home'],
  },
};
/** Spheres whose moments (m), strengths (d) or shadows (s) are close enough to be argued over are never offered against each other. */
const NEAR: Record<'moments' | 'does' | 'slips', [number, number][]> = {
  moments: [[4, 7], [4, 6], [1, 2], [1, 3], [1, 6], [1, 9], [2, 3], [2, 6], [2, 8], [2, 9], [3, 5], [3, 6], [3, 8], [3, 9]], does: [[5, 8], [6, 9], [1, 3], [1, 6], [2, 6]], slips: [[9, 10], [4, 5], [6, 7], [6, 8], [3, 7], [3, 10]],
};
export const near = (of: keyof typeof NEAR, a: number, b: number) => NEAR[of].some(([x, y]) => (x === a && y === b) || (x === b && y === a));
/** Two spheres that sit across from each other, and what becomes of each when it is left on its own. */
export interface Side { n: number; head: string; line: string; why: string }
export const SIDES: Record<number, [Side, Side]> = {
  8: [{ n: 8, head: 'Clever and cold', line: 'Every feeling is explained away.', why: 'Hod thinks: it works with words, lists and plans.' }, { n: 7, head: 'Warm and swept along', line: 'Nothing is ever finished.', why: 'Netzach feels: it goes where love and beauty lead.' }],
  3: [{ n: 3, head: 'All shape', line: 'Everything is planned, and nothing begins.', why: 'Binah takes its time: it waits, understands and gives things a shape.' }, { n: 2, head: 'All spark', line: 'A hundred ideas, and not one is made.', why: 'Chokmah is sudden: a flash of energy, before there are any words.' }],
  5: [{ n: 5, head: 'Strict and feared', line: 'Every mistake is punished.', why: 'Geburah holds back: it says no, sets limits and stands firm.' }, { n: 4, head: 'Kind and worn out', line: 'Nobody is ever told no.', why: 'Chesed gives: it says yes, welcomes and forgives.' }],
};
/** The court cards that belong to a sphere, as the Golden Dawn’s royal family sits on the Tree. The Kings and Knights change places if the reader’s settings say so. */
export function court(n: number): { rank: number; name: string; other?: string; part: string } | null {
  const swap = tarotOpts.knightsFixed, king = { rank: 14, name: 'Kings', other: 'Knights' }, knight = { rank: 12, name: 'Knights', other: 'Kings' };
  return n === 2 ? { ...(swap ? king : knight), part: 'Father' } : n === 3 ? { rank: 13, name: 'Queens', part: 'Mother' } : n === 6 ? { ...(swap ? knight : king), part: 'Prince' } : n === 10 ? { rank: 11, name: 'Pages', part: 'Princess' } : null;
}
/** The three pillars the lamps stand in, from left to right as the Tree is drawn, with a name short enough for a button. */
export type PillarId = 'severity' | 'middle' | 'mercy';
export interface Pillar { name: string; short: string; spheres: number[]; /** Where it stands on the drawing. */ x: number; share: string; shareWhy: string }
export const PILLARS: Record<PillarId, Pillar> = {
  severity: { name: 'The Pillar of Severity', short: 'Severity', spheres: [3, 5, 8], x: 50, share: 'They set limits', shareWhy: 'Binah gives a shape, Geburah says no, and Hod finds the exact word.' },
  middle: { name: 'The Middle Pillar', short: 'The middle', spheres: [1, 6, 9, 10], x: 150, share: 'They bring two sides together', shareWhy: 'The middle lamps are where the left and the right are brought into balance.' },
  mercy: { name: 'The Pillar of Mercy', short: 'Mercy', spheres: [2, 4, 7], x: 250, share: 'They pour out', shareWhy: 'Chokmah sends the spark, Chesed gives, and Netzach loves.' },
};
export const PILLAR_IDS = Object.keys(PILLARS) as PillarId[];
export const pillarOf = (n: number) => PILLAR_IDS.find((k) => PILLARS[k].spheres.includes(n))!;
/** Moments out of balance, by the pillar that would put them right. */
export const NEEDS: Record<PillarId, { label: string; why: string; when: string[] }> = {
  severity: { label: 'More firmness', why: 'There are no limits here. A little of the Pillar of Severity would help.', when: ['They say yes to everyone, and have no evening left.', 'They start six projects, and finish none.', 'They keep lending to a friend who never pays it back.', 'Their day has no plan, and it slips away again.'] },
  mercy: { label: 'More kindness', why: 'It is all limits here. A little of the Pillar of Mercy would help.', when: ['They find one small mistake, and throw the whole thing out.', 'They keep to the rule, even when it hurts someone.', 'They tell themselves off for every little slip.', 'They never say “well done”, only what is missing.'] },
  middle: { label: 'A middle way', why: 'This pulls to both sides. The middle pillar holds the two together.', when: ['They work all night, then do nothing for a week.', 'They are strict on Monday, and let everything go by Tuesday.', 'One of them wants only rules, and the other wants none.', 'They spend a fortune, then refuse to buy a coffee.'] },
};
/** The four worlds, from the top down: each is a stage a thing passes through on its way to being real. */
export type WorldId = 'atziluth' | 'briah' | 'yetzirah' | 'assiah';
export interface World {
  name: string; say: string; /** What it is the world of, and what that means in plain words. */ of: string; gist: string; spheres: number[]; placeLine: string;
  element: string; suit: string; suitLine: string;
  /** Its letter of the Name, what to call it, and the character. */ letter: string; he: string; letterLine: string;
  /** The stage as an answer, and four moments of it. The same place in each world’s list is the same story: a café, a book, a garden, a song. */
  stage: string; why: string; when: string[];
}
export const WORLDS: Record<WorldId, World> = {
  atziluth: {
    name: 'Atziluth', say: 'ah-tsi-LOOT', of: 'Emanation', gist: 'Emanation means flowing out, as light flows from a lamp. Nothing has a form yet.', spheres: [1, 2], placeLine: 'Atziluth is at the top, with Kether and Chokmah: the first point, and the first flash that comes from it.',
    element: 'Fire', suit: 'wands', suitLine: 'Atziluth is the world of fire. In the tarot it is the suit of Wands: drive, courage and the wish to begin.',
    letter: 'Yod', he: 'י', letterLine: 'In the Hebrew Bible, God’s Name has four letters, one for each world. The first is Yod, the smallest letter of all, like a single spark.',
    stage: 'A spark', why: 'There is only a pull towards something, with no form yet. That is Atziluth.', when: ['They long to bring people together, and cannot say how.', 'Something stirs in them, and there are no words for it yet.', 'They want to make something grow. That is all they know.', 'They wake up full of a feeling that has no name.'],
  },
  briah: {
    name: 'Briah', say: 'bree-AH', of: 'Creation', gist: 'Here the spark becomes one clear idea. You know what it is, though not yet how it will look.', spheres: [3], placeLine: 'Briah is Binah, the deep sea that takes in the spark and gives it a shape.',
    element: 'Water', suit: 'cups', suitLine: 'Briah is the world of water. In the tarot it is the suit of Cups: the water takes in the fire and holds it.',
    letter: 'The first Heh', he: 'ה', letterLine: 'The second letter of the Name is Heh. It is open at the bottom, like something ready to receive.',
    stage: 'A clear idea', why: 'They know what it is, and none of the details. That is Briah.', when: ['It will be a café. They know that much, and nothing more.', 'It will be a love story. There are no characters yet.', 'They decide on a rose garden, and have not drawn a thing.', 'It is going to be a song, though not a note is written.'],
  },
  yetzirah: {
    name: 'Yetzirah', say: 'yet-si-RAH', of: 'Formation', gist: 'Here the idea takes on its details. You can picture every part of it, but you cannot touch it yet.', spheres: [4, 5, 6, 7, 8, 9], placeLine: 'Yetzirah is the largest: the six lamps from Chesed down to Yesod, where thoughts, feelings and dreams take shape.',
    element: 'Air', suit: 'swords', suitLine: 'Yetzirah is the world of air. In the tarot it is the suit of Swords: thinking it through, and cutting it to shape.',
    letter: 'Vav', he: 'ו', letterLine: 'The third letter of the Name is Vav, one straight line down. Its name means a nail or a hook, and it joins what is above to what is below.',
    stage: 'A detailed plan', why: 'Every detail is there, but only in the mind or on paper. That is Yetzirah.', when: ['They draw the café, with every table in its place.', 'They plan each chapter on a card, and move the cards round.', 'The garden is all on paper, down to the last rose.', 'The tune and the words come together in their head.'],
  },
  assiah: {
    name: 'Assiah', say: 'ah-see-YAH', of: 'Action', gist: 'Here the plan is carried out. The thing is real, and other people can touch it.', spheres: [10], placeLine: 'Assiah is Malkuth, the world you can touch. Everything above it is on its way here.',
    element: 'Earth', suit: 'pentacles', suitLine: 'Assiah is the world of earth. In the tarot it is the suit of Pentacles: work, craft and things you can hold.',
    letter: 'The last Heh', he: 'ה', letterLine: 'The Name ends with a second Heh. What the first one took in at the top is now real, here on the ground.',
    stage: 'A finished thing', why: 'It is out in the world, and real. That is Assiah.', when: ['The café opens, and someone buys the first coffee.', 'The book is printed, and sits on a shelf.', 'They plant the last rose, and wash the mud from their hands.', 'They sing it to a room full of people.'],
  },
};
export const WORLD_IDS = Object.keys(WORLDS) as WorldId[];
export const worldOf = (n: number) => WORLD_IDS.find((k) => WORLDS[k].spheres.includes(n))!;
/** The four stories in a few words, one for each world. */
export const STORIES: { name: string; steps: string[] }[] = [
  { name: 'the café', steps: ['A wish for company', '“A café!”', 'The floor plan', 'Opening day'] },
  { name: 'the book', steps: ['A stirring', '“A love story!”', 'The chapter plan', 'On the shelf'] },
  { name: 'the garden', steps: ['A wish to grow', '“Roses!”', 'The drawing', 'In flower'] },
  { name: 'the song', steps: ['A feeling', '“A song!”', 'Tune and words', 'Sung aloud'] },
];
/** What goes wrong when a world is left out. */
export const SKIPPED: { id: WorldId; when: string; why: string }[] = [
  { id: 'atziluth', when: 'Everything is done to plan, and nobody cares about it.', why: 'It has a plan and a result, but no spark. That comes from Atziluth.' },
  { id: 'yetzirah', when: 'They buy the bricks before they have drawn a single wall.', why: 'They went from the idea straight to the building. The plan is made in Yetzirah.' },
  { id: 'assiah', when: 'The plans are perfect, and nothing is ever built.', why: 'It never leaves the page. Things become real in Assiah.' },
];
export const PLURAL = ['', 'Aces', 'Twos', 'Threes', 'Fours', 'Fives', 'Sixes', 'Sevens', 'Eights', 'Nines', 'Tens'];
export const SINGLE = ['', 'Ace', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Page', 'Knight', 'Queen', 'King'];
export const SUITS = ['wands', 'cups', 'swords', 'pentacles'] as const;
export const slugOf = (n: number, suit: string) => `${suit}-${String(n).padStart(2, '0')}`;
/** “a Six”, “an Ace”, “an Eight”. */
export const aCard = (n: number) => `${n === 1 || n === 8 ? 'an' : 'a'} ${SINGLE[n]}`;
/** The Major Arcana this course has shown so far. */
const MAJORS: Record<string, string> = { 'major-00': 'The Fool', 'major-10': 'Wheel of Fortune', 'major-12': 'The Hanged Man', 'major-16': 'The Tower', 'major-19': 'The Sun', 'major-20': 'Judgement', 'major-21': 'The World', 'major-01': 'The Magician', 'major-02': 'The High Priestess', 'major-03': 'The Empress', 'major-04': 'The Emperor', 'major-05': 'The Hierophant', 'major-06': 'The Lovers', 'major-07': 'The Chariot', 'major-08': 'Strength', 'major-11': 'Justice', 'major-13': 'Death', 'major-14': 'Temperance', 'major-15': 'The Devil', 'major-17': 'The Star', 'major-18': 'The Moon', 'major-09': 'The Hermit' };
export const cardName = (slug: string) => { if (MAJORS[slug]) return MAJORS[slug]; const [suit, n] = slug.split('-'); return `${SINGLE[Number(n)]} of ${suit[0].toUpperCase()}${suit.slice(1)}`; };
