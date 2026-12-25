// The words on each part of the pack's opening page: what it means, a few facts, and its story from first card to last.
// The seasons follow the cardinal signs, as the guide's page on timing does.
export interface Beat { title: string; text: string; from: number; to: number }
export interface SuitText { meaning: string; facts: [string, string][]; story: string; beats: Beat[]; units: string[] }
export const SUIT_TEXT: Record<string, SuitText> = {
  major: {
    meaning: 'The Major Arcana are the great turns that every life goes through. When several fall in one reading, the matter is bigger than an ordinary week.',
    facts: [['Asks', 'What is this really about?'], ['At its best', 'Meaning, change and the long view'], ['Its shadow', 'Making too much of a small matter'], ['Cards', 'Twenty-two, numbered 0 to 21'], ['Linked to', 'The twelve signs, seven planets and three of the elements'], ['In the picture', 'The Magician, with a tool for each of the four suits on his table']],
    story: 'The Fool’s journey', units: ['u2', 'u3', 'u4'],
    beats: [
      { title: 'The world outside', from: 0, to: 7, text: 'The Fool sets out knowing nothing. Teachers, parents and rules show how the world works, and by the Chariot there is a will strong enough to drive.' },
      { title: 'The world within', from: 8, to: 14, text: 'Now the road turns inward. Strength must be gentle, the Hermit goes alone and the Wheel turns. Something old is let go, so that balance can come.' },
      { title: 'Dark night, bright morning', from: 15, to: 21, text: 'First chains, then a fall. After it come a star, a dim path and a clear sun. The call is answered, and the circle closes.' },
    ],
  },
  wands: {
    meaning: 'Wands are the urge to make, to lead and to go. When they fill a reading, something wants to begin, and it needs your energy.',
    facts: [['Asks', 'What do you want to do?'], ['At its best', 'Courage, warmth and drive'], ['Its shadow', 'Haste, temper and burning out'], ['Signs', 'Aries, Leo and Sagittarius'], ['Season', 'Spring, which opens with Aries'], ['In the picture', 'A living branch, still in leaf']],
    story: 'From a spark to a heavy load', units: ['u6'],
    beats: [
      { title: 'A spark catches', from: 1, to: 3, text: 'It begins with an idea too bright to ignore. You look at the map, choose a direction and send the first ships out.' },
      { title: 'Others join in', from: 4, to: 6, text: 'There is something to celebrate, and then everybody wants a say. Out of the scuffle comes a win that others can see.' },
      { title: 'The fire runs hard', from: 7, to: 10, text: 'Now you have a place to defend. Things speed up, you grow tired, and by the Ten you are carrying too much. Fire needs rest as well as fuel.' },
      { title: 'The people of fire', from: 11, to: 14, text: 'The Page is curious, the Knight charges ahead, the Queen warms the room and the King leads it.' },
    ],
  },
  cups: {
    meaning: 'Cups are love, friendship, dreams and the inner life. When they fill a reading, the heart of the matter is how people feel.',
    facts: [['Asks', 'What do you feel?'], ['At its best', 'Kindness, imagination and an open heart'], ['Its shadow', 'Moods, daydreams and clinging to the past'], ['Signs', 'Cancer, Scorpio and Pisces'], ['Season', 'Summer, which opens with Cancer'], ['In the picture', 'A cup that never stops running over']],
    story: 'From a full heart to a full house', units: ['u7'],
    beats: [
      { title: 'The heart opens', from: 1, to: 3, text: 'A feeling runs over. It finds another person, and then a circle of friends to laugh with.' },
      { title: 'It is let down', from: 4, to: 6, text: 'Pleasure goes flat, and an offer is missed. Something is lost and mourned, until an old kindness brings some sweetness back.' },
      { title: 'It learns what it wants', from: 7, to: 10, text: 'First come too many dreams, then the walk away from what was never enough. A wish comes true, and love becomes a home.' },
      { title: 'The people of water', from: 11, to: 14, text: 'The Page is surprised by a feeling, the Knight follows the heart, the Queen listens deeply and the King stays calm on a rough sea.' },
    ],
  },
  swords: {
    meaning: 'Swords are thought, words, truth and conflict. When they fill a reading, something needs to be seen clearly, even if it stings.',
    facts: [['Asks', 'What is true?'], ['At its best', 'Clear thinking, honesty and fairness'], ['Its shadow', 'Worry, harsh words and cutting people off'], ['Signs', 'Gemini, Libra and Aquarius'], ['Season', 'Autumn, which opens with Libra'], ['In the picture', 'A bare blade that wears a crown']],
    story: 'From a clear thought to a hard end', units: ['u8'],
    beats: [
      { title: 'A truth cuts through', from: 1, to: 3, text: 'A clear idea arrives like a blade. You put off the choice it asks for, and then the truth goes straight to the heart.' },
      { title: 'Rest, and a bad fight', from: 4, to: 6, text: 'The mind lies still to mend. A quarrel is won in a way that costs too much, and a quiet crossing leads away from it.' },
      { title: 'The mind turns on itself', from: 7, to: 10, text: 'There are secrets, then a trap made mostly of fear, then worry in the small hours. The Ten is the end of it, and behind it the sky is getting light.' },
      { title: 'The people of air', from: 11, to: 14, text: 'The Page watches and asks, the Knight rushes in, the Queen sees through excuses and the King judges by what is fair.' },
    ],
  },
  pentacles: {
    meaning: 'Pentacles are work, money, health and home. When they fill a reading, look at what is real, what it costs and what will last.',
    facts: [['Asks', 'What will last?'], ['At its best', 'Patience, skill and generosity'], ['Its shadow', 'Grasping, stubbornness and fear of going without'], ['Signs', 'Taurus, Virgo and Capricorn'], ['Season', 'Winter, which opens with Capricorn'], ['In the picture', 'One gold coin, held out and not yet spent']],
    story: 'From one coin to a family home', units: ['u9'],
    beats: [
      { title: 'A seed in the hand', from: 1, to: 3, text: 'A real chance is offered. You juggle it with everything else, and then learn to build it well with other people.' },
      { title: 'Holding on, going without', from: 4, to: 6, text: 'Fear of losing makes a tight fist. Hard times come, with help nearer than it looks, and then there is enough to share.' },
      { title: 'The slow harvest', from: 7, to: 10, text: 'You wait, and wonder whether it was worth it. You go back to the bench and get better. The garden grows, and in the end it shelters a whole family.' },
      { title: 'The people of earth', from: 11, to: 14, text: 'The Page studies, the Knight plods on and finishes, the Queen makes a place comfortable and the King has built something that stands.' },
    ],
  },
};
export const slugsOf = (id: string, from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => `${id}-${String(from + i).padStart(2, '0')}`);
