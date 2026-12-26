// What belongs to each sphere beyond its name: its planet, its strength and its shadow, its archangel and its tarot cards, as the
// Golden Dawn sets them out, with a few everyday moments to know it by. The four lower lamps so far; a sphere is added with its unit.
export type Sign = 'moon' | 'mercury' | 'venus' | 'elements';
export interface Facts {
  deep: string;
  sign: Sign; /** What it holds, as an answer and as it stands in a sentence. */ planet: string; ofPlanet: string; planetLine: string;
  strength: string; strengthLine: string; shadow: string; shadowLine: string;
  angel: string; angelLine: string; cardsLine: string;
  /** Moments that belong to it, and someone showing its strength, and its shadow. */
  moments: string[]; does: string[]; slips: string[];
}
export const FACTS: Record<number, Facts> = {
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
export const PLURAL = ['', 'Aces', 'Twos', 'Threes', 'Fours', 'Fives', 'Sixes', 'Sevens', 'Eights', 'Nines', 'Tens'];
export const SINGLE = ['', 'Ace', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'];
export const SUITS = ['wands', 'cups', 'swords', 'pentacles'] as const;
export const slugOf = (n: number, suit: string) => `${suit}-${String(n).padStart(2, '0')}`;
export const cardName = (slug: string) => { const [suit, n] = slug.split('-'); return `${SINGLE[Number(n)]} of ${suit[0].toUpperCase()}${suit.slice(1)}`; };
