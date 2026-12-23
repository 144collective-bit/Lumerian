// The full table: the ten places of the Celtic Cross, how a card reads in each, places that talk to one another, and the
// last reading of the Path. The names are the ones the Arcana's own Celtic Cross uses.
import type { Step } from './course';
import { SPREADS } from '../spreads';

const NAMES = SPREADS.find((s) => s.id === 'celtic')!.positions;
/** A place on the cloth: what it holds, the question it answers, how a card in it begins to speak, and where it lies. */
export interface Place { name: string; title: string; text: string; asks: string; opens: string; where: string }
export const PLACES: Place[] = [
  { title: 'The heart', text: 'The first card lies in the middle. It says what this is really about, just now. Read every other card beside it.', asks: 'What is this really about?', opens: 'At the heart of it', where: 'in the middle' },
  { title: 'What crosses it', text: 'The second card lies across the first. It is what you are up against. Always read it upright. Even a happy card can get in the way.', asks: 'What am I up against?', opens: 'In the way', where: 'across the middle' },
  { title: 'Below: the foundation', text: 'Under the heart lies what it all rests on. It is often old, and out of sight.', asks: 'Where did all this begin?', opens: 'Underneath it all', where: 'below the heart' },
  { title: 'Behind: the recent past', text: 'On the left lies what has just happened. It is passing, but you can still feel it.', asks: 'What have I just been through?', opens: 'Just behind you', where: 'on the left' },
  { title: 'Above: what crowns you', text: 'Over the heart lies what you are aiming for, or the best you can hope for here.', asks: 'What am I aiming for?', opens: 'Above you, to aim for', where: 'above the heart' },
  { title: 'Ahead: the near future', text: 'On the right lies what comes next, in the next few weeks. It is the next step, not the end.', asks: 'What happens next?', opens: 'Coming soon', where: 'on the right' },
  { title: 'Yourself', text: 'The staff begins at the bottom, with you: how you see yourself, and how you are behaving.', asks: 'How am I behaving in all this?', opens: 'You, just now', where: 'at the foot of the staff' },
  { title: 'Your surroundings', text: 'One step up are your home, your work and the people near you.', asks: 'What about the people near me?', opens: 'Around you', where: 'second up the staff' },
  { title: 'Hopes and fears', text: 'Next comes what you want and what you dread. Very often they are the same thing.', asks: 'What do I want, and also dread?', opens: 'In your hopes and fears', where: 'third up the staff' },
  { title: 'The outcome', text: 'At the top is where it is all heading, if nothing changes. It is not fixed. You can still change your mind.', asks: 'Where is all this going?', opens: 'Where it is heading', where: 'at the top of the staff' },
].map((p, i) => ({ name: NAMES[i], ...p }));
/** Where the middle of each place lies, counted in card heights from the top left; the second card lies on its side. */
export const SEATS: [number, number][] = [[1.13, 1.95], [1.13, 2.4], [1.13, 3.74], [0.285, 2.12], [1.13, 0.5], [1.975, 2.12], [2.75, 3.74], [2.75, 2.66], [2.75, 1.58], [2.75, 0.5]];
/** What a card says in a place: the place opens the sentence, and the card ends it. */
export const inPlace = (k: number, say: string) => `${PLACES[k].opens}: ${say[0].toLowerCase()}${say.slice(1)}`;

/** Places read together: what they are, and what two or three cards in them say. */
export interface Talk { cards: string[]; right: string; wrong: [string, string]; why: string }
export const HEARTS: Talk[] = [
  { cards: ['major-00', 'pentacles-04'], right: 'You want to leap, and you are holding on too tight', wrong: ['You hold on tight, and you are glad of it', 'You have leapt already, and lost your money'], why: 'The Fool is the matter. The Four of Pentacles is what stops the leap.' },
  { cards: ['cups-02', 'swords-07'], right: 'A close bond, with something hidden between you', wrong: ['A secret that makes you both rich', 'Two strangers who will never meet'], why: 'The Two of Cups is the bond. The Seven of Swords is the thing kept quiet.' },
  { cards: ['pentacles-08', 'cups-07'], right: 'Good steady work, and a head full of other dreams', wrong: ['A dream job that asks for no work', 'Work that you have finished and sold'], why: 'The Eight of Pentacles is the work. The Seven of Cups keeps pulling your eyes away.' },
  { cards: ['wands-01', 'swords-09'], right: 'A new idea, and worry that keeps you awake', wrong: ['A new idea, and nothing in its way', 'An old worry that has gone for good'], why: 'The Ace of Wands is the spark. The Nine of Swords is the dread that crosses it.' },
];
export const TALKS: { at: number[]; title: string; text: string; ask: string; sets: [Talk, Talk] }[] = [
  { at: [4, 9], title: 'Hope and outcome', text: 'Look from the card above the heart to the card at the top of the staff. Do they agree? If they do, you are on course. If not, that gap is the reading.', ask: 'What you aim for, and where it is heading', sets: [
    { cards: ['cups-10', 'wands-04'], right: 'They agree. You are on course', wrong: ['They pull apart. Look again', 'It is all over already'], why: 'A happy family above, and a celebration at home ahead.' },
    { cards: ['cups-10', 'cups-08'], right: 'They pull apart. Look again', wrong: ['They agree. You are on course', 'It is all over already'], why: 'You aim for a happy home, but the last card is walking away.' }] },
  { at: [3, 5], title: 'Behind and ahead', text: 'Look from left to right, across the heart. That is time passing, and it shows you which way things are moving.', ask: 'What is behind, and what is ahead', sets: [
    { cards: ['wands-10', 'swords-04'], right: 'From too much work to a rest', wrong: ['From a rest to too much work', 'From one fight to another'], why: 'The Ten of Wands is behind, and the Four of Swords is ahead.' },
    { cards: ['swords-03', 'cups-02'], right: 'From a broken heart to a new bond', wrong: ['From a bond to a broken heart', 'From one sadness to another'], why: 'The Three of Swords is passing, and the Two of Cups is on its way.' }] },
  { at: [6, 7], title: 'You and the others', text: 'The two lowest cards of the staff are you and the people around you. Sometimes they do not see it the same way.', ask: 'You, and the people around you', sets: [
    { cards: ['major-09', 'cups-03'], right: 'You keep to yourself, while friends are close by', wrong: ['You are at every party, and nobody comes to yours', 'You are alone, and there is nobody near'], why: 'The Hermit is you. The Three of Cups is around you, waiting.' },
    { cards: ['wands-07', 'swords-05'], right: 'You are on your guard, and the people near you do fight', wrong: ['You have given in, and everyone is kind', 'You attack, and nobody minds'], why: 'The Seven of Wands holds its ground. The Five of Swords shows why it has to.' }] },
  { at: [1, 8], title: 'Is it your own fear?', text: 'What crosses you is often your own hope or fear, dressed up as something else. Compare the crossing card with the third card of the staff.', ask: 'What crosses you, and what you hope and fear', sets: [
    { cards: ['swords-02', 'major-11'], right: 'You won’t look at the choice, because you fear the truth', wrong: ['You have chosen, and you are proud of it', 'Someone else has chosen for you'], why: 'The Two of Swords wears a blindfold. Justice is what she would see.' },
    { cards: ['pentacles-04', 'pentacles-05'], right: 'You hold on tight, because you dread being poor', wrong: ['You give it all away, and fear nothing', 'You are poor already, and you don’t mind'], why: 'The Four clings to its coins. The Five is the cold it is afraid of.' }] },
  { at: [0, 1, 9], title: 'One sentence', text: 'When ten cards feel like too many, go back to three: the heart, what crosses it, and the outcome. Say them in one sentence. The rest fills in the picture.', ask: 'The heart, what crosses it, and the outcome', sets: [
    { cards: ['major-07', 'swords-08', 'wands-06'], right: 'You want to drive on, you feel trapped, and you do get there', wrong: ['You win at once, you set off, and then you are trapped', 'You feel trapped, so you give up, and nobody notices'], why: 'The Chariot is the heart, the Eight of Swords crosses it, and the Six of Wands is the win.' },
    { cards: ['cups-05', 'major-15', 'major-17'], right: 'You are grieving, an old hold keeps you there, and hope is ahead', wrong: ['You are in love, nothing is in the way, and it ends badly', 'You are hopeful now, and grief is ahead'], why: 'The Five of Cups is the heart, The Devil crosses it, and The Star is where it is heading.' }] },
];

const ALL = PLACES.map((_, i) => i), CROSS = [0, 1, 2, 3, 4, 5], STAFF = [6, 7, 8, 9];
export const TABLE_STEPS: Step[] = [
  { t: 'teach', title: 'The full table', text: 'This is the Celtic Cross, the best known spread of all. Ten cards, and each has its own place. You know the cards already. Now learn the places.', art: [], seats: ALL },
  { t: 'teach', title: 'The cross', text: 'Six cards make a cross. They show what is going on: the matter itself, and everything around it.', art: [], seats: CROSS },
  { t: 'ask', ask: 'What do these six cards show?', seats: CROSS, opts: [{ label: 'What is going on' }, { label: 'Only the person who asks' }, { label: 'The next ten years' }], why: 'The cross is a picture of the matter. The person comes next.' },
  { t: 'teach', title: 'The staff', text: 'Four cards stand beside the cross, like a staff. They turn from the matter to the person. You read them from the bottom up.', art: [], seats: STAFF },
  { t: 'ask', ask: 'Which way do you read the staff?', seats: STAFF, opts: [{ label: 'From the bottom up' }, { label: 'From the top down' }, { label: 'In any order' }], why: 'It climbs from you, at the bottom, to the outcome at the top.' },
  { t: 'teach', title: 'Keep it for big questions', text: 'Ten cards say a lot. Save them for a question with some weight and some history. For a small one, one card or three will do better.', art: ['major-09', 'major-21'] },
  { t: 'ask', ask: 'Which question deserves ten cards?', opts: [{ label: '“Should I leave the work I’ve done for twenty years?”' }, { label: '“Will it rain on Saturday?”' }, { label: '“Shall I wear the red shoes?”' }], why: 'It has weight, and it has a history. The others need one card, or a window.' },
  { t: 'teach', title: 'The place asks, the card answers', text: 'The same card says different things in different places. With The Tower behind you, the fall is over. With The Tower ahead, it is still to come.', art: ['major-16'] },
  { t: 'ask', ask: 'The Tower lies in the recent past. What does it say?', img: 'major-16', opts: [{ label: 'The fall has already happened' }, { label: 'A fall is on its way' }, { label: 'You are hoping for a fall' }], why: 'The place says when. The card says what.' },
  { t: 'ask', ask: 'Someone lays ten cards every night about the same worry. What do you tell them?', opts: [{ label: 'Lay them once, then give it time' }, { label: 'Keep going until the answer is nice' }, { label: 'Use twenty cards instead' }], why: 'Things need time to change. Laying them again only muddles the first answer.' },
];

export interface Table { cards: string[]; turned: number[]; talk: { at: number[]; ask: string; right: string; wrong: [string, string]; why: string }; together: string; wrong: [string, string] }
export const TABLE_READING: { q: string; intro: string; end: string; sets: Table[] } = {
  q: '“I’ve been offered a new life by the sea. I’m fifty-two. Am I mad to think of it?”',
  intro: 'Ten cards, and a whole life behind the question. Go one place at a time. You know all of this already.',
  sets: [
    { cards: ['major-00', 'pentacles-04', 'cups-06', 'swords-04', 'major-19', 'wands-08', 'major-08', 'cups-03', 'cups-08', 'wands-04'], turned: [5, 6],
      talk: { at: [4, 9], ask: 'What they aim for, and where it is heading', right: 'They agree: joy above, and a celebration ahead', wrong: ['They pull apart: joy above, and a loss ahead', 'They pull apart: grief above, and a party ahead'], why: 'The Sun and the Four of Wands are both happy cards. The hope and the outcome match.' },
      together: 'You long to leap, and you are holding on too tight. You are tired, and you doubt yourself. Loosen your grip, and a warm welcome is ahead.', wrong: ['You are bored, and nothing is in your way. Stay exactly where you are.', 'You have left already, and you are sorry. It ends in a quarrel with your friends.'] },
    { cards: ['major-06', 'swords-09', 'pentacles-05', 'pentacles-08', 'major-17', 'wands-08', 'cups-14', 'pentacles-10', 'cups-08', 'swords-06'], turned: [5, 6],
      talk: { at: [1, 8], ask: 'What crosses them, and what they hope and fear', right: 'They lie awake because they long to leave, and dread it', wrong: ['They sleep well, because there is nothing to decide', 'They lie awake because someone else is leaving'], why: 'The Nine of Swords is the sleepless night. The Eight of Cups is the leaving they think about.' },
      together: 'You have a real choice, and dread keeps you awake. You look calm, and you are not. You can go, but the worry will travel with you, so talk about it first.', wrong: ['There is no choice here. It has been made for you, and you are glad.', 'You have stopped hoping. The cards say that you must never leave home.'] },
    { cards: ['cups-04', 'major-04', 'swords-03', 'wands-10', 'wands-01', 'major-13', 'major-09', 'wands-13', 'major-02', 'pentacles-01'], turned: [3, 8],
      talk: { at: [3, 5], ask: 'What is behind them, and what is ahead', right: 'A load put down, then an ending: they are getting lighter', wrong: ['A load picked up, then a fight: it is getting heavier', 'A party, then a wedding: nothing has to end'], why: 'The Ten of Wands, reversed, is a load put down. Death is something finished, and let go.' },
      together: 'A good offer is waiting, and the rules you live by are in the way. You know your answer, and you don’t listen to it. Let something end, and there is a real chance to plant.', wrong: ['Nobody has offered you anything. Keep the rules, and wait a few more years.', 'You rushed in without thinking. It is all lost, and nobody is near you.'] },
  ],
  end: 'Ten cards, and one honest answer. You didn’t tell them to go or to stay. You showed them what they were carrying. Now it is your turn.',
};
