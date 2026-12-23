// The course: twelve units along the Path, and what they teach. A unit without lessons is still being
// written and shows as such. Pictures and keywords come from the deck itself; what is here is the teaching.
import type { Element } from '../correspondences';
import { COURT, COURT_APART, COURT_LORE, COURT_READING, COURT_STEPS } from './court';
import { TABLE_STEPS } from './table';
import { TURNED_ALL, TURNED_READING, TURNED_STEPS, turnedOf, type WayId } from './turned';
export { COURT, CLUES } from './court';

export interface Lesson {
  id: string; title: string; kind: 'lesson' | 'speed' | 'boss' | 'own';
  /** The card on its stop along the Path. */
  face: string;
  /** Cards met for the first time, and cards gone over again. */
  meet?: string[]; again?: string[];
  /** A lesson about the deck itself, written out step by step. */
  steps?: Step[];
  /** Makes its rounds from other lessons' questions, the Fool's order, what is said of the feared cards, or a reading. */
  mix?: 'look' | 'order' | 'deck' | 'myths' | 'pattern' | 'who' | 'ways' | 'table' | 'talks' | 'spread';
  /** The places of the full table that this lesson teaches. */
  seats?: number[];
  /** One of the four ways to read a reversed card; and a speed round whose cards land either way up. */
  way?: WayId; turned?: true;
  /** Shows cards as examples only: they stay unmet until their own unit. */
  glimpse?: true;
  /** A speed round with a fire to keep alight, a great cup to fill, a vine to grow, or a hall of candles to light. */
  feed?: 'fire' | 'tide' | 'garden' | 'hall';
}
export interface Opt { label: string; sub?: string; img?: string; el?: Element }
export type Step =
  | { t: 'teach'; title: string; text: string; art: string[]; els?: Element[]; turned?: number; /** Shows the ten places, with these lit, in place of cards. */ seats?: number[] }
  | { t: 'ask'; ask: string; opts: Opt[]; why: string; img?: string; rev?: boolean; cards?: string[]; seats?: number[] }
  | { t: 'pairs'; ask: string; pairs: [string, string][]; why: string }
  /** Turn the two dials to a number and an element; and four cards, one of which does not share what the others do. */
  | { t: 'build'; n: number } | { t: 'odd'; by: 'suit' | 'number'; suit?: Suit; n?: number };
export interface Unit {
  id: string; name: string; line: string;
  /** The card whose weather stands behind the unit. */
  sky: string; lessons: Lesson[];
}

/** The Fool's journey in its three acts, in order. */
export const ACT_ONE = ['major-00', 'major-01', 'major-02', 'major-03', 'major-04', 'major-05', 'major-06', 'major-07'];
export const ACT_TWO = ['major-08', 'major-09', 'major-10', 'major-11', 'major-12', 'major-13', 'major-14'];
export const ACT_THREE = ['major-15', 'major-16', 'major-17', 'major-18', 'major-19', 'major-20', 'major-21'];
export const TRUMPS = [...ACT_ONE, ...ACT_TWO, ...ACT_THREE];

// ---------- the trumps ----------
/** A place on the picture as shares of its width and height: left, top, width, height. */
export type Box = [number, number, number, number];
export interface Sym { name: string; at: Box[]; why: string }
export interface Lore { line: string; more: string; symbols: Sym[]; reading: { q: string; right: string; wrong: [string, string]; why: string } }
/** A suit, Ace to Ten: the court comes later, in a unit of its own. */
const tens = (suit: string) => Array.from({ length: 10 }, (_, i) => `${suit}-${String(i + 1).padStart(2, '0')}`);
export const WANDS = tens('wands'), CUPS = tens('cups'), SWORDS = tens('swords'), PENTACLES = tens('pentacles');
/** Every numbered card, for the reading that brings the four suits together. */
export const FORTY = [...WANDS, ...CUPS, ...SWORDS, ...PENTACLES];
export const LORE: Record<string, Lore> = {
  ...COURT_LORE,
  'major-00': {
    line: 'He steps out before he knows how it will go.',
    more: 'Numbered nought, the Fool stands before anything has been counted, chosen or spoilt.',
    symbols: [
      { name: 'the white rose', at: [[0.79, 0.22, 0.17, 0.12]], why: 'The white rose is a desire not yet coloured by habit.' },
      { name: 'the little dog', at: [[0.64, 0.62, 0.34, 0.24]], why: 'The dog is instinct: warning him, or simply sharing his delight.' },
      { name: 'his bundle', at: [[0.64, 0.09, 0.2, 0.15]], why: 'The bundle is all he owns, and it is light.' },
    ],
    reading: { q: 'Should I take the job in a city where I know nobody?', right: 'A real fresh start. Go lightly, and look once before you step.', wrong: ['Stay put and hold on to what you have built.', 'Someone in charge has already decided for you.'], why: 'The Fool is the leap itself: open, unproven and alive.' },
  },
  'major-01': {
    line: 'One hand to the sky, one to the earth: he makes it real.',
    more: 'The Magician takes the Fool’s pure potential and turns it into intention and skill.',
    symbols: [
      { name: 'the sign of the endless', at: [[0.33, 0.15, 0.26, 0.09]], why: 'The figure eight on its side means a source that does not run out.' },
      { name: 'the raised wand', at: [[0.11, 0.03, 0.14, 0.2]], why: 'He draws power down from above, and points it into the world below.' },
      { name: 'the tools of the four suits', at: [[0.02, 0.44, 0.57, 0.23]], why: 'Wand, cup, sword and pentacle: he has the whole of life to work with.' },
    ],
    reading: { q: 'I have had this idea for years. Is it the right time?', right: 'You already have the tools. Focus, and begin making it.', wrong: ['Keep it secret and wait for a sign.', 'Let the idea go and grieve for it.'], why: 'The Magician is will joined to skill: everything needed is on the table.' },
  },
  'major-02': {
    line: 'She sits between the pillars and keeps what cannot be told.',
    more: 'The High Priestess is the still point between dark and light, where you know before you can explain.',
    symbols: [
      { name: 'the hidden scroll', at: [[0.35, 0.5, 0.28, 0.13]], why: 'The scroll is half covered: some of the teaching must be found, not told.' },
      { name: 'the crescent at her feet', at: [[0.42, 0.68, 0.4, 0.24]], why: 'The moon rules tides and dreams, and what moves below the surface.' },
      { name: 'the dark pillar', at: [[0.02, 0.1, 0.21, 0.78]], why: 'The dark and light pillars are severity and mercy. She sits between them.' },
    ],
    reading: { q: 'Everyone says this is a good deal, but something feels off.', right: 'Trust the feeling. There is something here not yet spoken.', wrong: ['Sign quickly, before the chance is gone.', 'Ask the loudest person and follow them.'], why: 'The High Priestess is inner knowing. She asks you to listen before you act.' },
  },
  'major-03': {
    line: 'Everything around her is growing.',
    more: 'The Empress is plenty: care, the senses, and the patience that lets things ripen.',
    symbols: [
      { name: 'the crown of stars', at: [[0.31, 0.08, 0.31, 0.13]], why: 'Twelve stars, for the signs or the months: she rules the round of the seasons.' },
      { name: 'the shield of Venus', at: [[0.07, 0.59, 0.31, 0.22]], why: 'A heart-shaped shield with the sign of Venus: love, beauty and the body.' },
      { name: 'the ripe wheat', at: [[0.02, 0.8, 0.95, 0.12]], why: 'The wheat is the harvest, and the feeding of others.' },
    ],
    reading: { q: 'My new project is growing slowly. What does it need?', right: 'Care and time. Feed it, enjoy it, and let it ripen.', wrong: ['A strict rulebook and a hard deadline.', 'To be ended cleanly, today.'], why: 'The Empress grows things through nurture, not force.' },
  },
  'major-04': {
    line: 'Stone, armour and rule: this is what endures.',
    more: 'Where the Empress grows, the Emperor builds the walls that let growing things last.',
    symbols: [
      { name: 'a ram’s head', at: [[0.07, 0.5, 0.23, 0.15], [0.74, 0.5, 0.23, 0.15], [0.11, 0.05, 0.18, 0.11], [0.75, 0.05, 0.17, 0.11]], why: 'The rams mark him as Aries, the first sign, ruled by Mars.' },
      { name: 'the sceptre of life', at: [[0.05, 0.24, 0.16, 0.3]], why: 'His sceptre is shaped like an ankh, the sign of life.' },
      { name: 'the armour he still wears', at: [[0.34, 0.57, 0.44, 0.3]], why: 'His peace was fought for, and he can defend it.' },
    ],
    reading: { q: 'My days feel like chaos. Where do I start?', right: 'With structure. Set a few firm rules, and keep them.', wrong: ['By drifting until something feels right.', 'By leaving everything for the open road.'], why: 'The Emperor is order: a frame strong enough to hold a life.' },
  },
  'major-05': {
    line: 'He hands on what was handed to him.',
    more: 'The High Priestess keeps silent behind a veil. The Hierophant sits in open view and teaches.',
    symbols: [
      { name: 'the crossed keys', at: [[0.37, 0.8, 0.24, 0.13]], why: 'The keys open the teaching: its outer part, and its inner one.' },
      { name: 'the triple cross', at: [[0.69, 0.16, 0.2, 0.37]], why: 'Three bars, for authority over three worlds.' },
      { name: 'the hand of blessing', at: [[0.13, 0.16, 0.18, 0.15]], why: 'Two fingers up and two down: what is shown, and what is kept back.' },
    ],
    reading: { q: 'I want to learn this craft properly. How?', right: 'Find a teacher or a tradition, and learn its ways first.', wrong: ['Ignore everyone and make up your own rules.', 'Wait until it comes to you in a dream.'], why: 'The Hierophant is teaching passed on: school, faith, custom, mentor.' },
  },
  'major-06': {
    line: 'A choice made with the whole heart, eyes open.',
    more: 'He looks to her, she looks to the angel. The Lovers are about union, and the choice that makes it.',
    symbols: [
      { name: 'the angel', at: [[0.02, 0.1, 0.96, 0.33]], why: 'The angel blesses the pair. Love here answers to something higher.' },
      { name: 'the serpent’s tree', at: [[0.01, 0.38, 0.15, 0.5]], why: 'The serpent on the tree of knowledge: every real choice has a consequence.' },
      { name: 'the tree of flames', at: [[0.84, 0.28, 0.15, 0.5]], why: 'Twelve flames for leaves, often linked to the signs of the zodiac.' },
    ],
    reading: { q: 'Two paths, and I can only take one. How do I choose?', right: 'Choose the one that matches what you truly value.', wrong: ['Pick whichever wins you the most power.', 'Refuse to choose, and hide the problem.'], why: 'The Lovers ask for a choice in harmony with the heart.' },
  },
  'major-07': {
    line: 'Two sphinxes, no reins. Will alone holds the course.',
    more: 'The Priestess’s two pillars come alive as sphinxes, and now they must be driven.',
    symbols: [
      { name: 'the two sphinxes', at: [[0.02, 0.61, 0.47, 0.31], [0.51, 0.61, 0.47, 0.31]], why: 'One black, one white: opposite pulls, held to one road by will.' },
      { name: 'the canopy of stars', at: [[0.17, 0.05, 0.64, 0.12]], why: 'He drives under the heavens and their tides.' },
      { name: 'the city left behind', at: [[0.01, 0.34, 0.2, 0.17], [0.78, 0.32, 0.21, 0.18]], why: 'The walled city is the home he has ridden out of.' },
    ],
    reading: { q: 'I am pulled two ways, and the race is close. Advice?', right: 'Take hold of both sides, aim, and drive forward.', wrong: ['Lie down and let it all pass you by.', 'Ask for a blessing, and do nothing more.'], why: 'The Chariot is victory by self-mastery: opposite forces, one direction.' },
  },
  // ---------- eight to fourteen ----------
  'major-08': {
    line: 'She closes the lion’s mouth with her bare hands, and she is smiling.',
    more: 'The Chariot wins by force of will. Strength wins by patience, and the lion lets her.',
    symbols: [
      { name: 'the sign of the endless', at: [[0.07, 0.14, 0.2, 0.1]], why: 'The Magician has the same sign. Her power comes from a source that does not run out.' },
      { name: 'the lion', at: [[0.26, 0.5, 0.7, 0.36]], why: 'The lion is appetite, anger and courage. She does not kill it, she befriends it.' },
      { name: 'the chain of flowers', at: [[0.36, 0.34, 0.28, 0.14]], why: 'She binds the lion with flowers. No iron is needed.' },
    ],
    reading: { q: 'My colleague keeps provoking me. How do I handle it?', right: 'Stay calm and kind, and hold your ground.', wrong: ['Shout louder, and win the argument.', 'Cut every tie before the day is out.'], why: 'Strength is gentle power: the feeling is met, and not let loose.' },
  },
  'major-09': {
    line: 'He has climbed alone, and he holds up a light.',
    more: 'The Hermit steps away from the noise to find what is true, then shows the way to whoever follows.',
    symbols: [
      { name: 'the lantern', at: [[0.02, 0.13, 0.19, 0.17]], why: 'A star burns in the lantern. It lights only the next few steps, and that is enough.' },
      { name: 'the long staff', at: [[0.32, 0.08, 0.14, 0.74]], why: 'The staff is what he has learnt on the road. He leans on it.' },
      { name: 'the snowy peak', at: [[0.02, 0.84, 0.96, 0.085]], why: 'He stands on the height he has reached, where it is cold, clear and quiet.' },
    ],
    reading: { q: 'Everybody has advice for me, and I am more confused than ever.', right: 'Take some time alone. The answer is quieter than they are.', wrong: ['Ask ten more people, and take a vote.', 'Throw a party and forget about it.'], why: 'The Hermit is a chosen solitude, with a light in it.' },
  },
  'major-10': {
    line: 'What was down goes up, and what was up comes round.',
    more: 'The Wheel turns for everyone. You cannot stop it, but you can learn where the middle is.',
    symbols: [
      { name: 'the sphinx', at: [[0.37, 0.1, 0.27, 0.21]], why: 'The sphinx keeps still at the top while everything turns beneath it.' },
      { name: 'the snake going down', at: [[0.02, 0.4, 0.16, 0.28]], why: 'One side of the wheel is always going down, while the other is rising.' },
      { name: 'a winged reader', at: [[0.03, 0.03, 0.33, 0.24], [0.65, 0.03, 0.32, 0.21], [0.02, 0.7, 0.42, 0.21], [0.53, 0.79, 0.44, 0.12]], why: 'Four creatures at the four corners, each with a book. The world changes, and they go on reading.' },
    ],
    reading: { q: 'Things have been stuck all year. Will anything change?', right: 'Yes, it is turning already. Be ready to move with it.', wrong: ['No. This is how it will always be.', 'Only if you control every detail.'], why: 'The Wheel is change itself, with its good turns and its bad ones.' },
  },
  'major-11': {
    line: 'She looks straight at you, and she has not made up her mind in advance.',
    more: 'Justice weighs what was done and what follows from it. She asks for the truth, yours included.',
    symbols: [
      { name: 'the raised sword', at: [[0.05, 0.02, 0.17, 0.4]], why: 'The sword stands upright and has two edges: a clear decision cuts both ways.' },
      { name: 'the scales', at: [[0.7, 0.44, 0.28, 0.2]], why: 'The scales weigh each side before anything is decided.' },
      { name: 'the crown', at: [[0.38, 0.19, 0.24, 0.1]], why: 'The square jewel in her crown stands for clear, ordered thought.' },
    ],
    reading: { q: 'We fell out, and we both think we are right. What now?', right: 'Look honestly at both sides, and own your part.', wrong: ['Wait for luck to settle it.', 'Say whatever makes you look best.'], why: 'Justice is balance and truth: every act has its consequence.' },
  },
  'major-12': {
    line: 'He hangs by one foot, and his face is perfectly calm.',
    more: 'The Hanged Man has stopped struggling. Upside down, he sees what everyone else walks past.',
    symbols: [
      { name: 'the light around his head', at: [[0.29, 0.68, 0.37, 0.15]], why: 'The light shows what the pause is for: he understands something new.' },
      { name: 'the crossed leg', at: [[0.23, 0.31, 0.48, 0.14]], why: 'One leg is tied and the other is folded, quite at ease. He is there by choice.' },
      { name: 'the living wood', at: [[0.01, 0.03, 0.97, 0.1]], why: 'The beam is still in leaf. Something is growing, even while he waits.' },
    ],
    reading: { q: 'I keep pushing, and nothing moves. What am I missing?', right: 'Stop pushing for now. Look at it from the other side.', wrong: ['Push twice as hard until it gives.', 'Blame whoever is standing nearest.'], why: 'The Hanged Man is a willing pause that changes how you see.' },
  },
  'major-13': {
    line: 'The rider comes for everyone, and the sun stands on the horizon.',
    more: 'This card is about endings. Something has run its course, and its going makes room.',
    symbols: [
      { name: 'the white rose', at: [[0.41, 0.02, 0.45, 0.26]], why: 'He carries a flower on his banner. It stands for life, made clean again.' },
      { name: 'the sun between two towers', at: [[0.79, 0.3, 0.19, 0.16]], why: 'Far behind the rider there is light. The ending is not the end of the road.' },
      { name: 'the bishop', at: [[0.69, 0.45, 0.25, 0.3]], why: 'Rank and prayer do not turn the rider back. He stands and meets him.' },
    ],
    reading: { q: 'My old life does not fit me any more. Is that bad?', right: 'No. Something is finished. Let it go, and make room.', wrong: ['Yes. Someone is in danger.', 'Go back, and make it fit again.'], why: 'Death is a chapter closing: ending, release, and the change that follows.' },
  },
  'major-14': {
    line: 'She pours one cup into the other and does not spill a drop.',
    more: 'After the ending comes the mixing. Temperance blends opposites slowly, until they become something new.',
    symbols: [
      { name: 'the two cups', at: [[0.23, 0.29, 0.56, 0.2]], why: 'The water flows between them at an impossible slant: patience can do surprising things.' },
      { name: 'the foot in the water', at: [[0.42, 0.74, 0.16, 0.12]], why: 'One foot is in the pool and one is on land: she stands in feeling and in fact.' },
      { name: 'the path to the light', at: [[0.02, 0.5, 0.3, 0.27]], why: 'A road runs from the water to the hills, and a crown of light is waiting there.' },
    ],
    reading: { q: 'I am all work one month and all rest the next. Help!', right: 'A little of each, every day. Find the mix that lasts.', wrong: ['Pick one and give up the other.', 'Leave both, and start somewhere new.'], why: 'Temperance is the middle way, found by careful mixing.' },
  },
  // ---------- fifteen to twenty-one ----------
  'major-15': {
    line: 'The chains are loose enough to lift off.',
    more: 'The Devil is whatever has a hold on you: a habit, a fear, a comfort. It is strongest when nobody names it.',
    symbols: [
      { name: 'the chain', at: [[0.28, 0.64, 0.38, 0.17]], why: 'The loops around their necks are wide. They could step out, if they looked.' },
      { name: 'the star turned over', at: [[0.37, 0.03, 0.24, 0.1]], why: 'The five-pointed star is upside down: matter above, and spirit underneath.' },
      { name: 'the lowered torch', at: [[0.83, 0.5, 0.15, 0.21]], why: 'His torch points down. It burns, and it gives no light to see by.' },
    ],
    reading: { q: 'I know it is bad for me, but I cannot seem to stop.', right: 'Name what it gives you. The chain is looser than it feels.', wrong: ['It is fate, so you may as well enjoy it.', 'You are a bad person, and this proves it.'], why: 'The Devil shows the hold. Seeing it clearly is how it begins to give.' },
  },
  'major-16': {
    line: 'Lightning takes the crown off, all at once.',
    more: 'The Tower was built too high on something untrue. It falls fast, and then you can see the sky.',
    symbols: [
      { name: 'the lightning', at: [[0.52, 0.03, 0.44, 0.15]], why: 'The lightning is sudden truth. It comes from outside, and it does not ask.' },
      { name: 'the falling crown', at: [[0.16, 0.02, 0.25, 0.15]], why: 'The crown on top was pride: the belief that this could never fall.' },
      { name: 'a falling figure', at: [[0.02, 0.36, 0.32, 0.35], [0.5, 0.38, 0.46, 0.35]], why: 'They are thrown out of the tower. They are also out of it at last.' },
    ],
    reading: { q: 'It all came out last night, and everything has changed.', right: 'It was going to fall. Now you can build on what is true.', wrong: ['Put it back exactly as it was.', 'Nothing has really happened. Carry on.'], why: 'The Tower is upheaval that shows the truth, and clears the ground.' },
  },
  'major-17': {
    line: 'After the storm, one bright star, and water for the ground.',
    more: 'The Star is hope that has seen the worst. She has nothing left to hide, and she gives freely.',
    symbols: [
      { name: 'the great star', at: [[0.25, 0.05, 0.53, 0.27]], why: 'One great light to steer by, however dark the road is.' },
      { name: 'a small white star', at: [[0.06, 0.03, 0.17, 0.12], [0.06, 0.16, 0.17, 0.12], [0.14, 0.29, 0.2, 0.1], [0.05, 0.38, 0.17, 0.12], [0.77, 0.03, 0.18, 0.12], [0.77, 0.16, 0.18, 0.12], [0.66, 0.29, 0.17, 0.1]], why: 'There are seven small stars, often linked to the seven old planets.' },
      { name: 'the poured water', at: [[0.18, 0.62, 0.14, 0.19], [0.8, 0.52, 0.13, 0.28]], why: 'She waters the pool and the land: the deep mind, and the everyday one.' },
    ],
    reading: { q: 'It has been a terrible year. Does it get better?', right: 'Yes, gently. You are healing, and there is a light ahead.', wrong: ['No, so expect nothing more.', 'Only if you defeat your rivals first.'], why: 'The Star is hope after hardship: calm, open and renewing.' },
  },
  'major-18': {
    line: 'The path is there, but the light keeps changing it.',
    more: 'By moonlight a coat on a door is a stranger. The Moon is dreams, fears, and what you cannot yet make out.',
    symbols: [
      { name: 'the dog or the wolf', at: [[0.14, 0.49, 0.34, 0.26], [0.54, 0.51, 0.41, 0.22]], why: 'One is tame and one is wild, and both of them howl at the same light.' },
      { name: 'the creature in the pool', at: [[0.32, 0.74, 0.28, 0.17]], why: 'Something crawls up out of the deep: an old feeling, finding its way to the surface.' },
      { name: 'a tower', at: [[0.02, 0.34, 0.17, 0.22], [0.82, 0.33, 0.16, 0.21]], why: 'The road runs between two towers, from the known into the unknown.' },
    ],
    reading: { q: 'I am sure they are all talking about me. Are they?', right: 'You cannot see clearly yet. Wait for daylight to decide.', wrong: ['Yes, so accuse them tonight.', 'Everything is plain, so trust what you see.'], why: 'The Moon is uncertainty. Fears look very real in this light.' },
  },
  'major-19': {
    line: 'Morning. A child on a white horse, and nothing to hide.',
    more: 'What The Moon blurred, The Sun makes plain. It is joy, health, and things being as good as they look.',
    symbols: [
      { name: 'the sunflowers', at: [[0.02, 0.41, 0.46, 0.1], [0.82, 0.51, 0.15, 0.1]], why: 'Sunflowers turn to the light. Here they lean over to see the child.' },
      { name: 'the red banner', at: [[0.49, 0.36, 0.49, 0.18], [0.8, 0.1, 0.17, 0.26]], why: 'The banner is life itself, carried lightly and in plain sight.' },
      { name: 'the white horse', at: [[0.14, 0.6, 0.62, 0.31]], why: 'No saddle and no reins. The Chariot had to steer, and this child simply rides.' },
    ],
    reading: { q: 'It is all going well. When will it go wrong?', right: 'Let it be good. Enjoy this, and share it.', wrong: ['Soon, so keep your joy to yourself.', 'It is an illusion, and you are being fooled.'], why: 'The Sun is joy in the open. Few cards are as warm.' },
  },
  'major-20': {
    line: 'The trumpet sounds, and they stand up.',
    more: 'Judgement is a call that you recognise as yours. You look back at it all honestly, and rise.',
    symbols: [
      { name: 'the trumpet', at: [[0.48, 0.2, 0.2, 0.34]], why: 'The trumpet is the call: loud, clear, and meant for you.' },
      { name: 'the flag with the red cross', at: [[0.22, 0.35, 0.26, 0.19]], why: 'The cross marks a meeting point, where the old life and the new one touch.' },
      { name: 'the people rising', at: [[0.04, 0.57, 0.28, 0.34], [0.33, 0.6, 0.32, 0.3], [0.66, 0.53, 0.28, 0.38]], why: 'They open their arms to it. Nobody is being dragged out.' },
    ],
    reading: { q: 'Something keeps calling me back to music. Is it too late?', right: 'It is calling because it is yours. Answer it.', wrong: ['Yes. That door closed years ago.', 'Hide it, in case somebody laughs.'], why: 'Judgement is awakening: you hear the call, and you get up.' },
  },
  'major-21': {
    line: 'She dances in the middle of it all, and the circle closes.',
    more: 'The Fool set out with a small bundle and a leap. The World is the same traveller, with nothing left out.',
    symbols: [
      { name: 'the wreath', at: [[0.28, 0.05, 0.44, 0.1], [0.28, 0.78, 0.42, 0.09], [0.03, 0.2, 0.14, 0.5], [0.8, 0.2, 0.14, 0.5], [0.13, 0.09, 0.16, 0.12], [0.71, 0.1, 0.16, 0.12], [0.1, 0.68, 0.18, 0.12], [0.7, 0.68, 0.17, 0.12]], why: 'The wreath is victory, and its shape is nearly a nought: the Fool’s number again.' },
      { name: 'a wand in her hand', at: [[0.17, 0.37, 0.13, 0.2], [0.7, 0.37, 0.13, 0.2]], why: 'The Magician raised one wand. She carries two, and holds them lightly.' },
      { name: 'one of the four watchers', at: [[0.01, 0.01, 0.24, 0.14], [0.71, 0.01, 0.28, 0.13], [0.01, 0.76, 0.24, 0.15], [0.71, 0.72, 0.28, 0.19]], why: 'The four creatures from the Wheel have put down their books. The lesson is learnt.' },
    ],
    reading: { q: 'I have finally finished. Why does it feel so strange?', right: 'You have come full circle. Celebrate before the next step.', wrong: ['It means you did it wrong.', 'Rush on, and do not look back.'], why: 'The World is completion: a whole thing, finished and enjoyed.' },
  },
  // ---------- the Wands ----------
  'wands-01': {
    line: 'A hand comes out of a cloud and offers you a living branch.',
    more: 'Fire at its very start: an urge, an idea, a yes. It has leaves on it already, but nobody has done anything with it yet.',
    symbols: [
      { name: 'the hand from the cloud', at: [[0.22, 0.47, 0.76, 0.28]], why: 'The spark is a gift. You did not make it, but you can take hold of it.' },
      { name: 'the falling leaves', at: [[0.14, 0.13, 0.22, 0.2], [0.44, 0.18, 0.18, 0.24], [0.14, 0.34, 0.2, 0.12]], why: 'The branch is alive and still growing. So is the idea.' },
      { name: 'the castle on the hill', at: [[0.07, 0.71, 0.21, 0.12]], why: 'What could be built from this, a long way off for now.' },
    ],
    reading: { q: 'I woke up with an idea and I can’t stop thinking about it.', right: 'That is the spark. Do one small thing with it today.', wrong: ['Put it away until you are older.', 'It is finished already, so rest.'], why: 'An Ace is a beginning. It needs a hand to take it up.' },
  },
  'wands-02': {
    line: 'He holds the whole world in one hand, and has not left home.',
    more: 'The spark has become a plan. He stands on his own castle wall and looks out, weighing what he has against what he might have.',
    symbols: [
      { name: 'the globe', at: [[0.26, 0.32, 0.17, 0.1]], why: 'The world looks small enough to hold while you are still planning.' },
      { name: 'the wand fixed to the wall', at: [[0.78, 0.2, 0.14, 0.7]], why: 'One wand is in his hand and one is fastened to home. He has to choose.' },
      { name: 'the roses and lilies', at: [[0.02, 0.69, 0.21, 0.24]], why: 'Red roses for wanting, white lilies for clear thought. A good plan needs both.' },
    ],
    reading: { q: 'I could stay here, or I could move abroad. I keep going round in circles.', right: 'Look at the whole map, and then choose a direction.', wrong: ['The move is over and done with.', 'Let somebody else decide for you.'], why: 'The Two is the moment of planning, before the first step.' },
  },
  'wands-03': {
    line: 'His ships are out at sea, and he watches for them from the cliff.',
    more: 'The plan has left the house. The first part is done, and now he looks further and waits for word to come back.',
    symbols: [
      { name: 'the small ships', at: [[0.02, 0.81, 0.15, 0.1], [0.7, 0.79, 0.28, 0.1]], why: 'What he sent out is on its way. It is out of his hands now.' },
      { name: 'the hand on the wand', at: [[0.7, 0.38, 0.2, 0.11]], why: 'He holds on lightly. He trusts what he began, and still keeps hold of it.' },
      { name: 'his turned back', at: [[0.26, 0.42, 0.36, 0.36]], why: 'We stand behind him, so we look where he looks: outward and ahead.' },
    ],
    reading: { q: 'I’ve sent out my first orders. Now it has all gone quiet.', right: 'The ships have sailed. Keep watch, and plan the next one.', wrong: ['Call everything back at once.', 'There is a fight coming at home.'], why: 'The Three is early growth, with the results still at sea.' },
  },
  'wands-04': {
    line: 'Four wands, a garland, and two people coming out to dance.',
    more: 'Fire stops to enjoy itself. Something is safely built, and everyone who helped is asked to the party.',
    symbols: [
      { name: 'the garland', at: [[0.2, 0.2, 0.62, 0.17]], why: 'Flowers and fruit, hung up like a doorway: come in, you are welcome.' },
      { name: 'the two dancers', at: [[0.3, 0.57, 0.34, 0.27]], why: 'They hold their flowers up high. Joy is better with company.' },
      { name: 'the castle', at: [[0.42, 0.42, 0.24, 0.14]], why: 'A real home stands behind the party. This happiness has walls and a roof.' },
    ],
    reading: { q: 'We’ve finally got the keys to our first home!', right: 'Hang the garland, and ask your friends round.', wrong: ['Say nothing, and wait for bad news.', 'Leave again before you unpack.'], why: 'The Four is a pause to celebrate what you have built.' },
  },
  'wands-05': {
    line: 'Five people swing five sticks, and nobody is hurt.',
    more: 'Everyone has fire and everyone wants to be heard. It may be a quarrel or it may be a game, but nothing gets built this way.',
    symbols: [
      { name: 'the crossed wands', at: [[0.42, 0.24, 0.52, 0.28]], why: 'They clash and block each other. Together, they could have made a frame.' },
      { name: 'the wand held up on the left', at: [[0.07, 0.05, 0.22, 0.34]], why: 'It is raised high and hits nobody. There is more noise here than harm.' },
      { name: 'the rough ground', at: [[0.05, 0.78, 0.82, 0.14]], why: 'Nobody has firm footing, so nobody can win for long.' },
    ],
    reading: { q: 'My team argues about everything. Is it hopeless?', right: 'Everyone cares, and nobody is listening. Agree on one aim.', wrong: ['A quiet week of rest is on its way.', 'You have already won, so enjoy it.'], why: 'The Five is friction: a lot of fire, all pulling different ways.' },
  },
  'wands-06': {
    line: 'He rides home through the crowd with a wreath on his wand.',
    more: 'The struggle is over and people have noticed. Enjoy the cheering, and remember who is walking beside the horse.',
    symbols: [
      { name: 'the wreath on the wand', at: [[0.51, 0.1, 0.32, 0.15]], why: 'The prize is held up high, where everybody can see it.' },
      { name: 'the wreath on his head', at: [[0.2, 0.28, 0.24, 0.11]], why: 'A laurel wreath is an old sign of the winner.' },
      { name: 'the horse', at: [[0.58, 0.47, 0.4, 0.27]], why: 'The horse lifts him above the crowd, for as long as the parade lasts.' },
    ],
    reading: { q: 'They want to give me an award. I feel a bit of a fraud.', right: 'You earned it. Let them cheer, and thank your helpers.', wrong: ['Hide until it has all blown over.', 'Start a new quarrel to feel better.'], why: 'The Six is success that other people can see.' },
  },
  'wands-07': {
    line: 'One man on a hill holds off six wands from below.',
    more: 'He won his place, and now others want it. It is hard work, but he has the higher ground.',
    symbols: [
      { name: 'the wands from below', at: [[0.02, 0.48, 0.22, 0.4], [0.34, 0.71, 0.24, 0.22], [0.66, 0.77, 0.3, 0.16]], why: 'We see six wands and no faces. The challenge can feel bigger than it is.' },
      { name: 'the wand in his hands', at: [[0.12, 0.13, 0.22, 0.17], [0.32, 0.3, 0.17, 0.15], [0.52, 0.43, 0.2, 0.15], [0.72, 0.57, 0.24, 0.18]], why: 'He holds it across his body, to guard and not to attack.' },
      { name: 'his face', at: [[0.5, 0.29, 0.18, 0.13]], why: 'He looks worried, and he stays. That is what courage looks like here.' },
    ],
    reading: { q: 'I got the promotion, and now everyone questions what I do.', right: 'Stand your ground. You are up there for a reason.', wrong: ['Give it back and say sorry.', 'Nobody has noticed you at all.'], why: 'The Seven is a test: hold on to what you have won.' },
  },
  'wands-08': {
    line: 'Eight wands fly through a clear sky, and nobody is there to stop them.',
    more: 'Suddenly it all moves: messages, news, travel. The wands are already coming down to land, so be ready.',
    symbols: [
      { name: 'the flying wands', at: [[0.02, 0.1, 0.95, 0.7]], why: 'All eight fly the same way. When fire is not fighting itself, it is fast.' },
      { name: 'the river', at: [[0.04, 0.885, 0.9, 0.095]], why: 'The water runs on too. Nothing in this picture stands in the way.' },
      { name: 'the house on the hill', at: [[0.02, 0.81, 0.3, 0.09]], why: 'Somebody lives where the wands will land. The news is for them.' },
    ],
    reading: { q: 'I’ve waited for months to hear. Will anything ever happen?', right: 'Yes, and quickly. Be ready to answer.', wrong: ['Expect another year of silence.', 'Build a wall and wait behind it.'], why: 'The Eight is speed: what was stuck is in the air.' },
  },
  'wands-09': {
    line: 'He has a bandage on his head, and he is still on his feet.',
    more: 'He has been hurt before and expects to be again. He is tired and wary, and one more push will see him through.',
    symbols: [
      { name: 'the bandage', at: [[0.54, 0.265, 0.2, 0.085]], why: 'The last fight cost him something. He has learnt from it too.' },
      { name: 'the wand he leans on', at: [[0.66, 0.36, 0.15, 0.2], [0.6, 0.56, 0.16, 0.36]], why: 'It is his weapon and his crutch. What tired you out can also hold you up.' },
      { name: 'the wands behind him', at: [[0.02, 0.1, 0.42, 0.72], [0.83, 0.14, 0.15, 0.68]], why: 'They stand like a fence. It keeps him safe, and it can also shut people out.' },
    ],
    reading: { q: 'I’m so close to finishing, but I have nothing left.', right: 'You are nearly there. Rest, and then stand up once more.', wrong: ['This is only the beginning.', 'Pick a fight with a friend.'], why: 'The Nine is the last stand: worn out, and not beaten.' },
  },
  'wands-10': {
    line: 'He carries all ten at once, and cannot see where he is going.',
    more: 'Fire took on everything it wanted, and now it is heavy. The town is close, but nobody said he had to carry it alone.',
    symbols: [
      { name: 'the bundle of wands', at: [[0.08, 0.04, 0.9, 0.3]], why: 'Each one was a good idea once. All together, they are a load.' },
      { name: 'his hidden face', at: [[0.48, 0.35, 0.22, 0.1]], why: 'His head is down behind the wands. Too much work, and you lose sight of why.' },
      { name: 'the town ahead', at: [[0.8, 0.69, 0.18, 0.16]], why: 'It is not far now. He can put the wands down when he gets there, or sooner.' },
    ],
    reading: { q: 'I said yes to everything, and now I can’t cope.', right: 'Put some of it down. Not all of this is yours to carry.', wrong: ['Say yes to one more thing.', 'Nothing has begun yet, so dream on.'], why: 'The Ten is the end of the story: fire that has turned into a burden.' },
  },
  // ---------- the Cups ----------
  'cups-01': {
    line: 'A cup held out by a hand from a cloud, and it is running over.',
    more: 'Water at its very start: a new feeling, before it has a name. There is more in the cup than it can hold.',
    symbols: [
      { name: 'the dove', at: [[0.35, 0.02, 0.32, 0.17]], why: 'It brings something down from above. Love like this feels like a gift.' },
      { name: 'the falling streams', at: [[0.31, 0.22, 0.13, 0.59], [0.55, 0.55, 0.17, 0.26]], why: 'The cup cannot keep it all in. A full heart spills over on to others.' },
      { name: 'the pond of lilies', at: [[0.02, 0.82, 0.96, 0.1]], why: 'Still, deep water, with something in flower on top. The feeling runs deeper than it looks.' },
    ],
    reading: { q: 'I’ve just met someone, and I can’t stop smiling.', right: 'Your heart has opened. Let it, and see where it flows.', wrong: ['It is over, so dry your eyes.', 'Think it through and feel nothing.'], why: 'The Ace is a feeling at its very beginning.' },
  },
  'cups-02': {
    line: 'Two people face each other and offer their cups.',
    more: 'The feeling has met its match. Neither one is higher than the other, and each gives as much as they take.',
    symbols: [
      { name: 'the winged lion', at: [[0.06, 0.07, 0.9, 0.15]], why: 'A lion for passion, wings for spirit. It watches over what passes between them.' },
      { name: 'the staff with two snakes', at: [[0.41, 0.225, 0.18, 0.12]], why: 'Two snakes wind round one staff: an old sign of balance and fair exchange.' },
      { name: 'the two cups', at: [[0.34, 0.35, 0.34, 0.2]], why: 'They are held level. This only works between equals.' },
    ],
    reading: { q: 'We’re thinking of going into this together. Is it a good match?', right: 'Yes, as long as you both give and both receive.', wrong: ['Only one of you can win here.', 'Keep your distance, and say nothing.'], why: 'The Two is a bond between equals, in love or in anything else.' },
  },
  'cups-03': {
    line: 'Three friends lift their cups and dance.',
    more: 'Love has grown past two people and become a circle. Good news is better when somebody shares it.',
    symbols: [
      { name: 'the raised cups', at: [[0.24, 0.05, 0.52, 0.21]], why: 'Three cups lifted together: here is to us.' },
      { name: 'the fruit', at: [[0.02, 0.69, 0.22, 0.22], [0.58, 0.88, 0.38, 0.1]], why: 'The harvest is in. There is plenty, and it is there to be shared.' },
      { name: 'the friend with her back to us', at: [[0.27, 0.32, 0.36, 0.52]], why: 'She faces the others and not us. They dance for each other, not for show.' },
    ],
    reading: { q: 'I’ve been so busy that I never see my friends.', right: 'Call them. Eat, laugh, and let them cheer you on.', wrong: ['Friends will only slow you down.', 'Stay in, and mourn what is gone.'], why: 'The Three is friendship, and joy that is shared.' },
  },
  'cups-04': {
    line: 'A cup is held out to him, and he does not look up.',
    more: 'He has three already and none of them pleases him. He may need this quiet time, or he may be missing something good.',
    symbols: [
      { name: 'the cup from the cloud', at: [[0.03, 0.39, 0.46, 0.25]], why: 'A new offer, right beside him. He only has to lift his eyes.' },
      { name: 'the three cups on the grass', at: [[0.02, 0.78, 0.6, 0.2]], why: 'What he already has. He is looking at it and feeling nothing.' },
      { name: 'his folded arms', at: [[0.52, 0.57, 0.38, 0.13]], why: 'Crossed arms keep the world out, the good along with the bad.' },
    ],
    reading: { q: 'Nothing excites me at the moment. I turn everything down.', right: 'Rest if you must, but look up. Something is being offered.', wrong: ['A great love has just walked in.', 'You are doing far too much at once.'], why: 'The Four is a still, bored mood that can hide an offer.' },
  },
  'cups-05': {
    line: 'Three cups have spilled. Two still stand behind them, unseen.',
    more: 'This is real grief, and it needs its time. The card does not say to cheer up. It only says that not everything is lost.',
    symbols: [
      { name: 'the spilled cups', at: [[0.02, 0.76, 0.36, 0.21]], why: 'What is gone is gone. It is right to look at it, and to be sad.' },
      { name: 'the cups still standing', at: [[0.72, 0.74, 0.24, 0.24]], why: 'Something is left. It will still be there when they turn round.' },
      { name: 'the bridge', at: [[0.7, 0.64, 0.28, 0.09]], why: 'There is a way over the river and home again, when the time comes.' },
    ],
    reading: { q: 'It’s been months since we broke up, and I still cry.', right: 'Grieve as long as you need. Two cups are still standing.', wrong: ['Forget it by tomorrow morning.', 'It is time to throw a big party.'], why: 'The Five is loss, with something left that is not seen yet.' },
  },
  'cups-06': {
    line: 'A child gives another child a cup full of flowers.',
    more: 'After the grief comes a kind memory. The past sends something sweet, and it asks for nothing back.',
    symbols: [
      { name: 'the cup being given', at: [[0.52, 0.49, 0.17, 0.25]], why: 'A present with no reason behind it. This is how children give.' },
      { name: 'the old tower', at: [[0.02, 0.16, 0.4, 0.21]], why: 'A home from long ago. In memory it is always safe and always sunny.' },
      { name: 'the four cups in front', at: [[0.06, 0.79, 0.88, 0.19]], why: 'The cups hold flowers now, not water. Old feelings can still bloom.' },
    ],
    reading: { q: 'An old school friend wrote to me out of the blue.', right: 'Write back. Something sweet from the past is at the door.', wrong: ['Expect a hard fight for your place.', 'It is a trap, so burn the letter.'], why: 'The Six is memory, kindness and old friends.' },
  },
  'cups-07': {
    line: 'Seven cups float in the clouds, and each one holds a different dream.',
    more: 'Everything looks possible and nothing is real yet. Dreaming is lovely, but he cannot drink from a cloud.',
    symbols: [
      { name: 'the cup with the snake', at: [[0.64, 0.02, 0.3, 0.24]], why: 'Not every wish is good for you. Look into the cup before you drink.' },
      { name: 'the figure under a cloth', at: [[0.3, 0.07, 0.33, 0.2]], why: 'It glows, but its face is covered. This is the one he cannot know yet.' },
      { name: 'the man who is looking', at: [[0.1, 0.55, 0.32, 0.42]], why: 'He is only a shadow. While he dreams, he is not quite there himself.' },
    ],
    reading: { q: 'I have ten ideas for my life and I can’t pick one.', right: 'Lovely dreams. Choose one, and see if it is real.', wrong: ['Try to do all ten by Friday.', 'You have no choices left at all.'], why: 'The Seven is a test: what do you want, once the mist clears?' },
  },
  'cups-08': {
    line: 'He leaves eight cups standing and walks off into the hills by night.',
    more: 'Nothing is broken. It is simply not enough any more, and he goes to look for what is missing.',
    symbols: [
      { name: 'the moon', at: [[0.12, 0.16, 0.24, 0.13]], why: 'He goes by night, quietly, led by a feeling more than by a plan.' },
      { name: 'the walker', at: [[0.5, 0.42, 0.32, 0.32]], why: 'His back is turned and he has a stick for the road. He has made up his mind.' },
      { name: 'the gap in the cups', at: [[0.49, 0.745, 0.2, 0.09]], why: 'There is a space where one more cup should be. That is what he is going to find.' },
    ],
    reading: { q: 'It’s a good job, and I feel empty there.', right: 'It can be good and still not be yours. You may go.', wrong: ['Stay, and never think of it again.', 'Somebody is about to propose.'], why: 'The Eight is walking away from something that no longer fills you.' },
  },
  'cups-09': {
    line: 'He sits with his arms folded in front of nine full cups, and he looks pleased.',
    more: 'Often called the wish card. He has what he wanted and he is enjoying it, though he has nobody beside him.',
    symbols: [
      { name: 'the row of cups', at: [[0.02, 0.14, 0.96, 0.21]], why: 'Lined up high like prizes. He has plenty, and he likes you to see it.' },
      { name: 'his folded arms', at: [[0.28, 0.53, 0.38, 0.1]], why: 'Compare the Four of Cups. There, crossed arms said no. Here they say: I am content.' },
      { name: 'his red hat', at: [[0.35, 0.36, 0.33, 0.1]], why: 'Dressed for a feast. Tonight he is going to enjoy himself.' },
    ],
    reading: { q: 'Will I get what I’m wishing for?', right: 'The signs are good. Enjoy it, and save someone a seat.', wrong: ['No, and it is your own fault.', 'Leave tonight, and tell no one.'], why: 'The Nine is a wish come true, and the pleasure of it.' },
  },
  'cups-10': {
    line: 'A rainbow of cups over a family, and the children are dancing.',
    more: 'The feeling that began in one cup now covers everyone. This is happiness that is shared, and that has come home.',
    symbols: [
      { name: 'the rainbow', at: [[0.02, 0.08, 0.96, 0.23]], why: 'It comes after rain. There was sadness on the way here too.' },
      { name: 'the children', at: [[0.62, 0.69, 0.3, 0.22]], why: 'They are not even looking at the rainbow. They are used to being happy.' },
      { name: 'the house', at: [[0.6, 0.6, 0.24, 0.085]], why: 'It is small, and it is theirs. Joy needs somewhere to live.' },
    ],
    reading: { q: 'What would being happy even look like for me?', right: 'People you love, close by, and nothing to prove.', wrong: ['A prize that you keep for yourself.', 'A long road, and nobody on it.'], why: 'The Ten is the end of the story: love that has become a home.' },
  },
  // ---------- the Swords: told straight ----------
  'swords-01': {
    line: 'A hand comes out of a cloud and holds a sword straight up through a crown.',
    more: 'Air at its very start: one clear thought. It cuts through a muddle, and it cuts whoever is standing in the way.',
    symbols: [
      { name: 'the crown', at: [[0.41, 0.02, 0.22, 0.14]], why: 'The blade goes right through it. The truth outranks whoever wears the crown.' },
      { name: 'the hanging branches', at: [[0.26, 0.07, 0.15, 0.28], [0.63, 0.05, 0.16, 0.35]], why: 'Olive for peace and palm for victory. A sword can win you either one.' },
      { name: 'the hand on the hilt', at: [[0.18, 0.58, 0.54, 0.21]], why: 'It is gripped hard. A sword has two edges, and it matters who holds it.' },
    ],
    reading: { q: 'Everyone tells me something different. What do I do?', right: 'Find the one fact that settles it, and say it out loud.', wrong: ['Agree with all of them, one by one.', 'Follow your feelings and ask nothing.'], why: 'The Ace is clear truth, cutting through the talk.' },
  },
  'swords-02': {
    line: 'She sits blindfolded, with a sword on each shoulder and the sea at her back.',
    more: 'She will not look and she will not choose. It is quiet, but nothing is settled, and those swords are heavy.',
    symbols: [
      { name: 'the blindfold', at: [[0.4, 0.32, 0.18, 0.1]], why: 'Nothing ties her hands. She could take it off, and she does not.' },
      { name: 'the two swords', at: [[0.02, 0.1, 0.38, 0.33], [0.6, 0.21, 0.36, 0.22]], why: 'Two sides of equal weight. Crossed over the heart, they also keep people away.' },
      { name: 'the moon', at: [[0.64, 0.09, 0.18, 0.1]], why: 'The light is poor. She does not have the whole picture, and she knows it.' },
    ],
    reading: { q: 'I’ve put off this decision for a year.', right: 'You are refusing to look. Not choosing is a choice too.', wrong: ['It has been settled, and you won.', 'Celebrate: the hard part is over.'], why: 'The Two is a stalemate, held in place by not looking.' },
  },
  'swords-03': {
    line: 'Three swords through a heart, and rain behind it.',
    more: 'There is nothing to decode. Someone is hurt: a betrayal, a parting, a truth they did not want to hear.',
    symbols: [
      { name: 'the heart', at: [[0.2, 0.34, 0.56, 0.33]], why: 'There is no person in this picture. When it hurts this much, the hurt is all there is.' },
      { name: 'the three swords', at: [[0.13, 0.09, 0.74, 0.24]], why: 'Swords are words and truth. This is what they can do.' },
      { name: 'the rain', at: [[0.02, 0.45, 0.16, 0.45], [0.8, 0.45, 0.18, 0.28]], why: 'Grief comes down like weather. You cannot argue with it.' },
    ],
    reading: { q: 'I found messages on their phone.', right: 'This is heartbreak, and you now know the truth.', wrong: ['It is a small matter, so laugh it off.', 'A new romance is about to begin.'], why: 'The Three is sorrow that comes with a painful truth.' },
  },
  'swords-04': {
    line: 'A knight lies on a tomb with his hands together.',
    more: 'He looks dead, and he is made of stone. The fight has stopped, because he had nothing left to fight with.',
    symbols: [
      { name: 'the praying hands', at: [[0.52, 0.53, 0.16, 0.14]], why: 'The hands that held the sword are empty now, and still.' },
      { name: 'the window', at: [[0.02, 0.02, 0.33, 0.33]], why: 'The only colour in the room. Life goes on outside, and he is not part of it.' },
      { name: 'the sword below him', at: [[0.03, 0.86, 0.94, 0.09]], why: 'Three swords hang over him, and one lies beneath. The trouble has not gone. It is waiting.' },
    ],
    reading: { q: 'I can’t face work this week.', right: 'Stop. You are worn out, and going on will make it worse.', wrong: ['Push harder and take on more.', 'Pick a fight and clear the air.'], why: 'The Four is rest that you need, whether you like it or not.' },
  },
  'swords-05': {
    line: 'He picks up the swords and smirks, and the other two walk away.',
    more: 'He won. It cost him the people he won against, and nobody is left to be impressed.',
    symbols: [
      { name: 'the smirk', at: [[0.52, 0.28, 0.24, 0.15]], why: 'He is looking at their backs, and enjoying it. That tells you what sort of win this was.' },
      { name: 'the ones who walk away', at: [[0.06, 0.6, 0.21, 0.26], [0.32, 0.7, 0.14, 0.16]], why: 'One has his head in his hands. Being beaten like this is not forgotten.' },
      { name: 'the swords on the ground', at: [[0.02, 0.87, 0.38, 0.11]], why: 'They stopped fighting. He carried on until he had everything.' },
    ],
    reading: { q: 'I proved him wrong in front of everyone.', right: 'You won, and it was ugly. Count what it cost you.', wrong: ['Well done: they all love you for it.', 'Nobody was hurt, so do it again.'], why: 'The Five is a hollow victory, or a defeat, depending on who is asking.' },
  },
  'swords-06': {
    line: 'A ferryman takes two bent figures over the water, with six swords in the boat.',
    more: 'They are leaving because they have to. It will be calmer over there, but nobody in this boat is happy.',
    symbols: [
      { name: 'the ferryman', at: [[0.08, 0.1, 0.36, 0.55]], why: 'Somebody else is doing the pushing. They could not have got away alone.' },
      { name: 'the hooded passenger', at: [[0.48, 0.6, 0.32, 0.27]], why: 'We never see the face. This is a sad journey, even when it is the right one.' },
      { name: 'the six swords', at: [[0.46, 0.28, 0.52, 0.3]], why: 'They come along too. You can leave a place and still carry what happened there.' },
    ],
    reading: { q: 'I’m moving out on Saturday. Why don’t I feel better?', right: 'You are leaving, not healed. Calmer water comes later.', wrong: ['Turn back, for nothing was wrong.', 'By Sunday it will all be forgotten.'], why: 'The Six is a passage away from trouble, with the trouble still aboard.' },
  },
  'swords-07': {
    line: 'He tiptoes out of the camp with five swords, and leaves two behind.',
    more: 'He is stealing. It may be clever and it may even be needed, but it is done behind somebody’s back.',
    symbols: [
      { name: 'his look back', at: [[0.43, 0.2, 0.21, 0.17]], why: 'He checks whether anyone has seen him. People with nothing to hide do not do that.' },
      { name: 'the swords in his arms', at: [[0.1, 0.4, 0.32, 0.28], [0.22, 0.24, 0.2, 0.16], [0.65, 0.2, 0.22, 0.17]], why: 'He holds them by the blades. Taken this way, they can cut the thief as well.' },
      { name: 'the two swords left behind', at: [[0.65, 0.38, 0.3, 0.47]], why: 'He could not carry it all. Something is always left that gives you away.' },
    ],
    reading: { q: 'My business partner has gone quiet about the money.', right: 'Someone is hiding something. Check the accounts.', wrong: ['All is well, so ask no questions.', 'They are planning you a party.'], why: 'The Seven is deception: yours, or somebody else’s.' },
  },
  'swords-08': {
    line: 'She stands tied and blindfolded inside a fence of swords.',
    more: 'She is trapped. But the ropes are loose and there is no guard, so a good part of this prison is in her own head.',
    symbols: [
      { name: 'the blindfold', at: [[0.27, 0.24, 0.21, 0.1]], why: 'The Two chose not to see. Here she cannot see, and she has stopped trying.' },
      { name: 'the ropes', at: [[0.23, 0.41, 0.3, 0.18]], why: 'Her legs are free. She could walk, if she believed that she could.' },
      { name: 'the castle', at: [[0.72, 0.45, 0.21, 0.16]], why: 'Help and safety are a long way off, and nobody up there is coming.' },
    ],
    reading: { q: 'I hate it here, but there is no way out.', right: 'You are stuck, and partly because you keep saying so.', wrong: ['You are free, and always have been.', 'Wait there, and someone will come.'], why: 'The Eight is a trap, and some of the knots are your own.' },
  },
  'swords-09': {
    line: 'She sits up in bed in the dark with her face in her hands.',
    more: 'It is the worst hour of the night. The swords hang on the wall and not one of them touches her, and still she cannot sleep.',
    symbols: [
      { name: 'the hands over her face', at: [[0.54, 0.43, 0.22, 0.2]], why: 'She is alone with it. Nobody else in the house knows.' },
      { name: 'the nine swords', at: [[0.02, 0.05, 0.96, 0.37]], why: 'One worry above another, like bars across the dark.' },
      { name: 'the quilt', at: [[0.45, 0.68, 0.52, 0.28]], why: 'Roses and star signs, sewn by somebody with care. It is no comfort to her tonight.' },
    ],
    reading: { q: 'I wake at three every night and go over it all.', right: 'This is dread. It is real pain, whatever the facts are.', wrong: ['You are sleeping very well indeed.', 'A letter full of good news did this.'], why: 'The Nine is anguish of the mind: worry, guilt and nightmares.' },
  },
  'swords-10': {
    line: 'He lies face down with ten swords in his back.',
    more: 'It is over, and it ended badly. This is ruin, or betrayal. The one plain fact in its favour is that it cannot get any worse.',
    symbols: [
      { name: 'the ten swords', at: [[0.02, 0.2, 0.96, 0.28]], why: 'One would have been enough. This is an ending that nobody can argue with.' },
      { name: 'the yellow sky', at: [[0.02, 0.49, 0.96, 0.12]], why: 'The black sky stops at the horizon. Day comes anyway, whether he sees it or not.' },
      { name: 'the red cloak', at: [[0.02, 0.74, 0.42, 0.14]], why: 'It is spread out like blood. The card does not look away, and nor should you.' },
    ],
    reading: { q: 'They’ve let me go, after eleven years.', right: 'It is finished. Do not try to bring it back to life.', wrong: ['Go in tomorrow as if nothing happened.', 'It is only a small delay.'], why: 'The Ten is the end of the story: rock bottom, with nothing left to lose.' },
  },
  // ---------- the Pentacles ----------
  'pentacles-01': {
    line: 'A hand comes out of a cloud and holds out one gold coin over a garden.',
    more: 'Earth at its very start: a real chance you can put in your pocket. A job, a home, some money, a healthy body. It still has to be planted.',
    symbols: [
      { name: 'the coin', at: [[0.37, 0.18, 0.51, 0.27]], why: 'It lies in an open hand. Nothing is being gripped or thrown. It is an offer.' },
      { name: 'the garden arch', at: [[0.56, 0.67, 0.28, 0.24]], why: 'The way out into the world stands open. The coin is for using out there.' },
      { name: 'the white lilies', at: [[0.02, 0.79, 0.34, 0.12], [0.82, 0.79, 0.16, 0.12]], why: 'Someone planted these and looked after them. Good ground needs both.' },
    ],
    reading: { q: 'I’ve been offered a small job. Is it worth taking?', right: 'It is a real chance. Plant it, and look after it.', wrong: ['It is a dream, and there is nothing in it.', 'It will make you rich by Friday.'], why: 'The Ace is a solid beginning that needs time and care.' },
  },
  'pentacles-02': {
    line: 'He dances with two coins in a green loop, while ships ride the waves.',
    more: 'Two things to keep in the air: work and home, or this bill and that one. He manages, as long as he keeps moving.',
    symbols: [
      { name: 'the green loop', at: [[0.02, 0.27, 0.9, 0.36]], why: 'A figure of eight on its side, with no end. The juggling does not finish. You get better at it.' },
      { name: 'the ships', at: [[0.16, 0.74, 0.15, 0.1], [0.64, 0.69, 0.2, 0.12]], why: 'Up one wave and down the next. Money and luck go the same way.' },
      { name: 'his dancing feet', at: [[0.37, 0.8, 0.34, 0.14]], why: 'One foot is off the ground. Balance here means shifting all the time, not standing still.' },
    ],
    reading: { q: 'Two jobs, two children, and one of me.', right: 'You can keep it going, if you stay light on your feet.', wrong: ['Drop everything and wait for a sign.', 'One big win will settle it for good.'], why: 'The Two is keeping things in balance while they move.' },
  },
  'pentacles-03': {
    line: 'A mason works in a church while two people hold the plan and look on.',
    more: 'Good work, done together. One has the skill, one has the plan and one has the need. None of them could build this alone.',
    symbols: [
      { name: 'the mason', at: [[0.02, 0.37, 0.4, 0.5]], why: 'He stands higher than the others. While the work goes on, skill is what counts.' },
      { name: 'the two with the plan', at: [[0.44, 0.43, 0.44, 0.5]], why: 'They have come to talk it over with him. Being asked is a sign of respect.' },
      { name: 'the stone coins', at: [[0.2, 0.1, 0.54, 0.2]], why: 'These three are carved, not gold. The worth is in the making.' },
    ],
    reading: { q: 'Should I do this on my own, or bring people in?', right: 'Bring them in. Each of you has a part of it.', wrong: ['Trust nobody, and hide your plans.', 'Give up, for you have no skill.'], why: 'The Three is skilled people building something together.' },
  },
  'pentacles-04': {
    line: 'He hugs one coin, stands on two, and wears another on his head.',
    more: 'What he has is safe. But he cannot move his arms or his feet, and nobody can get near him.',
    symbols: [
      { name: 'the coin in his arms', at: [[0.32, 0.47, 0.36, 0.15]], why: 'He holds it over his heart, like a shield. It guards him, and it shuts others out.' },
      { name: 'the coins under his feet', at: [[0.14, 0.81, 0.62, 0.12]], why: 'If he takes one step, he loses them. So he stays where he is.' },
      { name: 'the city behind him', at: [[0.02, 0.65, 0.25, 0.2], [0.7, 0.64, 0.28, 0.21]], why: 'The whole town is at his back. He has his money, and he sits alone.' },
    ],
    reading: { q: 'I’ve saved for years. Why am I still afraid to spend any?', right: 'You are safe, and gripping so hard that you cannot move.', wrong: ['You have nothing, so be afraid.', 'Give it all away before tonight.'], why: 'The Four is security, held so tight that it holds you.' },
  },
  'pentacles-05': {
    line: 'Two poor people walk through the snow, under a bright church window.',
    more: 'Out of money, out of health, or left out in the cold. There may be help close by, and they walk past without looking up.',
    symbols: [
      { name: 'the lit window', at: [[0.2, 0.02, 0.54, 0.4]], why: 'Someone is in there, and it is warm. Help is near, and they have not seen it.' },
      { name: 'the crutches', at: [[0.07, 0.7, 0.14, 0.26], [0.31, 0.65, 0.14, 0.23]], why: 'He is hurt, and he goes on. The Five is as much about the body as the purse.' },
      { name: 'the woman ahead', at: [[0.46, 0.42, 0.48, 0.53]], why: 'Head down, wrapped in a thin shawl. They are together, and each looks alone.' },
    ],
    reading: { q: 'I’ve lost my flat, and I haven’t told anyone.', right: 'This is hard, and you need not do it alone. Ask.', wrong: ['All is well, so enjoy the view.', 'You have plenty, so stop worrying.'], why: 'The Five is hardship, with help nearer than it looks.' },
  },
  'pentacles-06': {
    line: 'A rich man drops coins into open hands, with a pair of scales in his own.',
    more: 'Help arrives, and it is real. But one gives and two kneel. Notice who holds the scales, and which of them you are.',
    symbols: [
      { name: 'the scales', at: [[0.71, 0.34, 0.27, 0.22]], why: 'He measures what he gives. That can be fairness, and it can also be control.' },
      { name: 'the falling coins', at: [[0.2, 0.52, 0.16, 0.17]], why: 'The money really does change hands. This is help you can use.' },
      { name: 'the two who kneel', at: [[0.02, 0.55, 0.36, 0.41], [0.62, 0.56, 0.36, 0.41]], why: 'Only one of them is being given anything just now. Giving is always a choice.' },
    ],
    reading: { q: 'My aunt has offered to pay my rent.', right: 'Take the help, and be clear about what comes with it.', wrong: ['Nobody will ever help you.', 'She has stolen it, so call the police.'], why: 'The Six is giving and receiving, and the balance between them.' },
  },
  'pentacles-07': {
    line: 'He leans on his hoe and looks at the coins on the vine.',
    more: 'The hard work is done and the harvest is not in yet. It is time to stop and ask: is this growing the way I hoped?',
    symbols: [
      { name: 'the vine', at: [[0.02, 0.32, 0.46, 0.62]], why: 'It is heavy with coins and still growing. You cannot hurry it by staring.' },
      { name: 'his chin on his hands', at: [[0.42, 0.19, 0.32, 0.19]], why: 'He is tired and he is thinking. The card is a pause, not an ending.' },
      { name: 'the coin at his feet', at: [[0.64, 0.85, 0.23, 0.12]], why: 'One is already his. He could take it and go, or wait for the rest.' },
    ],
    reading: { q: 'Six months in, and I’ve hardly made a penny.', right: 'It is growing slowly. Look hard at it, then decide.', wrong: ['It has failed, so burn the lot.', 'You will be paid in full tomorrow.'], why: 'The Seven is patience, and an honest look at how it is going.' },
  },
  'pentacles-08': {
    line: 'He sits at his bench and hammers one coin after another.',
    more: 'This is practice. The same thing again, a little better each time. It is not exciting, and it is how people get good.',
    symbols: [
      { name: 'the hammer', at: [[0.5, 0.56, 0.16, 0.16]], why: 'His eyes are on this one stroke. Not on the money, and not on us.' },
      { name: 'the finished coins', at: [[0.68, 0.02, 0.3, 0.92]], why: 'Hung up in a row, where he can see how far he has come.' },
      { name: 'the far-off town', at: [[0.02, 0.7, 0.16, 0.14]], why: 'He has left the crowd behind for a while. Learning takes quiet.' },
    ],
    reading: { q: 'I want to be a potter. How do I start?', right: 'Make a pot. Then make a hundred more.', wrong: ['Wait until you feel ready, and do nothing.', 'Buy a shop first, and learn later.'], why: 'The Eight is skill, built by steady practice.' },
  },
  'pentacles-09': {
    line: 'A woman stands alone in her own vineyard with a falcon on her glove.',
    more: 'She has made a good life and it is hers. She is alone here and she is content, and nobody gave her this.',
    symbols: [
      { name: 'the falcon', at: [[0.63, 0.16, 0.22, 0.17]], why: 'A wild hunter, trained to sit still. She got here through discipline.' },
      { name: 'the coins in the vines', at: [[0.02, 0.55, 0.28, 0.36], [0.62, 0.66, 0.34, 0.22]], why: 'The Seven was waiting for this. The harvest has come in.' },
      { name: 'the flowered gown', at: [[0.32, 0.36, 0.34, 0.5]], why: 'Fine cloth, worn in her own garden with no one to impress. She enjoys what she has.' },
    ],
    reading: { q: 'I’ve bought my own place at last. Just me.', right: 'You earned this comfort yourself. Enjoy it.', wrong: ['You are lonely, so sell it.', 'Someone rich must have paid for it.'], why: 'The Nine is comfort and freedom that you made on your own.' },
  },
  'pentacles-10': {
    line: 'An old man sits at the gate with his dogs, and his family stands beyond him.',
    more: 'Earth, finished. It is more than money: a house, a name, people to leave it to. What you build here goes on without you.',
    symbols: [
      { name: 'the old man', at: [[0.02, 0.5, 0.36, 0.46]], why: 'He built it, and he sits at the edge of the picture now. The others live in it.' },
      { name: 'the two dogs', at: [[0.58, 0.69, 0.38, 0.28]], why: 'They know him. Loyalty is part of the wealth here.' },
      { name: 'the couple', at: [[0.48, 0.43, 0.4, 0.25]], why: 'The next in line, talking under the arch, with a child beside them. It is being handed on.' },
    ],
    reading: { q: 'What am I working so hard for, in the end?', right: 'For something that lasts, and people to share it with.', wrong: ['For nothing, as it all ends with you.', 'For one wild night in town.'], why: 'The Ten is lasting wealth: home, family and what you pass on.' },
  },
};

// ---------- games for the later trumps ----------
/** Two cards that are often taken for each other, a line that belongs to each, and what tells them apart. */
/** Cards of different suits that are easily taken for each other, for the round that crosses the four. */
export const CROSSED: { pair: [string, string]; says: [string, string]; why: string }[] = [
  { pair: ['wands-02', 'swords-02'], says: ['I look out at it all, and make my plan.', 'I won’t look at all.'], why: 'Both must choose. The Two of Wands looks ahead, and the Two of Swords covers her eyes.' },
  { pair: ['wands-03', 'pentacles-07'], says: ['I sent it off. Now I watch for it to come back.', 'I planted it. Is it growing as I hoped?'], why: 'Both wait. Wands wait for news from far away, and Pentacles wait for a harvest.' },
  { pair: ['cups-03', 'wands-04'], says: ['To us, my friends, and to good company!', 'We’ve built it, so come and dance at the gate.'], why: 'Both celebrate. The Three of Cups is about the friends, and the Four of Wands is about what has been reached.' },
  { pair: ['cups-05', 'swords-03'], says: ['I can’t stop staring at what is gone.', 'The truth went straight through me.'], why: 'Both grieve. The Five of Cups mourns afterwards, and the Three of Swords is the blow itself.' },
  { pair: ['cups-04', 'swords-04'], says: ['I’m bored, and I don’t want what you’re offering.', 'I’m worn out. Let me lie still.'], why: 'Both have stopped. The Four of Cups has lost interest, and the Four of Swords has lost strength.' },
  { pair: ['wands-05', 'swords-05'], says: ['We’re all at it, and nobody is winning.', 'I won, and they’ve walked away from me.'], why: 'Both fight. The Five of Wands is a scuffle, and the Five of Swords is a win that did harm.' },
  { pair: ['cups-06', 'pentacles-06'], says: ['Take these flowers, for old times’ sake.', 'I weigh out what I give you.'], why: 'Both give. Cups give out of fondness, and Pentacles give money, with care.' },
  { pair: ['cups-08', 'swords-06'], says: ['I’m going, because something is missing.', 'I’m going, because I can’t stay here.'], why: 'Both leave. The Eight of Cups goes looking for more, and the Six of Swords gets away from trouble.' },
  { pair: ['wands-07', 'swords-07'], says: ['Come on, then. I’m not moving.', 'I’ll be gone before they notice.'], why: 'Both are up against others. The Seven of Wands stands his ground, and the Seven of Swords sneaks off.' },
  { pair: ['wands-08', 'pentacles-08'], says: ['Everything is happening at once!', 'One more, and a little better than the last.'], why: 'Both are busy. The Eight of Wands is speed, and the Eight of Pentacles is patient practice.' },
  { pair: ['wands-09', 'swords-09'], says: ['I’m hurt, but I’m still on guard.', 'Nothing has touched me, and I still can’t sleep.'], why: 'Both are near the end of their strength. One is worn down by the fight, and the other by worry.' },
  { pair: ['cups-09', 'pentacles-09'], says: ['I got my wish. Just look at me!', 'I worked for this garden, and I like it quiet.'], why: 'Both are content. The Nine of Cups had a wish granted, and the Nine of Pentacles earned it by discipline.' },
  { pair: ['wands-10', 'swords-10'], says: ['It’s far too heavy, but I’m nearly there.', 'It’s over. There is nothing left to carry.'], why: 'Both have gone too far. The Ten of Wands is still walking, and the Ten of Swords has fallen.' },
  { pair: ['cups-10', 'pentacles-10'], says: ['We have each other, and that is plenty.', 'This house will still be here for my grandchildren.'], why: 'Both are home. Cups fill it with love, and Pentacles build it to last.' },
];
export const APART: { pair: [string, string]; says: [string, string]; why: string }[] = [
  { pair: ['major-07', 'major-08'], says: ['Take the reins, and drive it forward.', 'Rest your hand on it, until it trusts you.'], why: 'The Chariot masters by will. Strength masters by patience.' },
  { pair: ['major-02', 'major-09'], says: ['I know, and I keep it behind the veil.', 'I went to look, and I hold up what I found.'], why: 'The High Priestess keeps the secret. The Hermit carries a light for others.' },
  { pair: ['major-10', 'major-11'], says: ['It just came round. Nobody chose it.', 'This is what your own choice led to.'], why: 'The Wheel is chance and change. Justice is cause and consequence.' },
  { pair: ['major-09', 'major-12'], says: ['I walk away from the crowd to search.', 'I stay where I am, and see it upside down.'], why: 'The Hermit seeks. The Hanged Man stops, and lets the view change.' },
  { pair: ['major-12', 'major-13'], says: ['Not yet. Hang here a little longer.', 'It is over now. Let it go.'], why: 'The Hanged Man is a pause. Death is an ending.' },
  { pair: ['major-11', 'major-14'], says: ['Weigh the two sides, and decide.', 'Pour the two together, and blend.'], why: 'Justice keeps the two sides apart to weigh them. Temperance mixes them.' },
  { pair: ['major-08', 'major-14'], says: ['I calm the wild thing in me.', 'I mix a little of this into a little of that.'], why: 'Strength meets one fierce feeling. Temperance balances several things at once.' },
  { pair: ['major-06', 'major-15'], says: ['We chose this freely.', 'We could leave, and we stay chained.'], why: 'The same two people stand in both cards. In one they choose, and in the other they are held.' },
  { pair: ['major-13', 'major-16'], says: ['It ran its course, and now it closes.', 'Nobody saw it coming. It fell in a night.'], why: 'Death ends what is finished. The Tower breaks what looked solid.' },
  { pair: ['major-14', 'major-17'], says: ['Cup to cup: I keep it in balance.', 'Out onto the ground: I give it all away.'], why: 'Both pour water. Temperance blends it, and The Star lets it go freely.' },
  { pair: ['major-17', 'major-18'], says: ['A small, clear light to steer by.', 'A strange light that plays tricks.'], why: 'The Star guides. The Moon confuses.' },
  { pair: ['major-18', 'major-19'], says: ['Something moved. I cannot tell what.', 'Everything is out in the open.'], why: 'The Moon hides things. The Sun shows them.' },
  { pair: ['major-17', 'major-19'], says: ['It will be all right, in time.', 'It is all right, and it is wonderful.'], why: 'The Star hopes for the morning. The Sun is the morning.' },
  { pair: ['major-11', 'major-20'], says: ['What is fair here?', 'What are you being called to be?'], why: 'Justice weighs an act. Judgement wakes a whole life.' },
  { pair: ['major-10', 'major-21'], says: ['Round it goes again, up and down.', 'The circle is complete, and I am in the middle.'], why: 'The Wheel keeps turning. The World has come to rest.' },
  { pair: ['major-19', 'major-21'], says: ['A bright, happy morning.', 'The long journey, finished at last.'], why: 'The Sun is joy today. The World is the whole road, completed.' },
  { pair: ['wands-02', 'wands-03'], says: ['I have the map in my hand. I have not gone yet.', 'I have sent it out. Now I watch the sea.'], why: 'The Two is still planning at home. The Three has begun, and waits for news.' },
  { pair: ['wands-05', 'wands-07'], says: ['Everyone against everyone, and no one in charge.', 'All of them against me, and I am staying.'], why: 'The Five is a scramble on level ground. The Seven defends a place already won.' },
  { pair: ['wands-09', 'wands-10'], says: ['I am worn out, but I am still on guard.', 'I took on too much, and I am bent under it.'], why: 'The Nine is tired from fighting. The Ten is tired from carrying.' },
  { pair: ['cups-04', 'cups-07'], says: ['There is an offer, and I don’t even look up.', 'There are so many offers, and I want them all.'], why: 'The Four wants nothing. The Seven wants everything, and has not chosen.' },
  { pair: ['cups-05', 'cups-08'], says: ['It spilled, and I can’t look away.', 'It is all still standing, and I am leaving.'], why: 'In the Five something was lost. In the Eight nothing broke, and leaving is a choice.' },
  { pair: ['cups-09', 'cups-10'], says: ['I got what I wished for.', 'We have everything we need.'], why: 'The Nine is one person’s wish come true. The Ten is happiness for the whole family.' },
  { pair: ['swords-02', 'swords-08'], says: ['I won’t look, and I won’t choose.', 'I can’t see, and I can’t move.'], why: 'The Two holds still because she chooses to. The Eight believes that she has no choice.' },
  { pair: ['swords-05', 'swords-07'], says: ['I beat them, and I wanted them to know it.', 'I took it, and I hope nobody saw.'], why: 'The Five wins in the open and gloats. The Seven does it behind their backs.' },
  { pair: ['swords-03', 'swords-09'], says: ['It happened, and it broke my heart.', 'I lie here thinking what might happen.'], why: 'The Three is a wound from outside. The Nine is the mind hurting itself at night.' },
  { pair: ['swords-09', 'swords-10'], says: ['I can’t stop dreading it.', 'It is over. This is as bad as it gets.'], why: 'The Nine fears the worst. In the Ten the worst has come.' },
  { pair: ['pentacles-04', 'pentacles-09'], says: ['It’s mine, and nobody is touching it.', 'It’s mine, and I enjoy it.'], why: 'The Four grips what it has. The Nine is at ease with it.' },
  { pair: ['pentacles-05', 'pentacles-06'], says: ['We are out in the cold, and nobody sees us.', 'Someone is putting coins into my hand.'], why: 'In the Five help is near but not found. In the Six it arrives.' },
  { pair: ['pentacles-07', 'pentacles-08'], says: ['I’ve stopped to see how it is growing.', 'Head down. One more, and then one more.'], why: 'The Seven rests and takes stock. The Eight keeps on working.' },
  { pair: ['pentacles-09', 'pentacles-10'], says: ['I made this by myself, for myself.', 'All of this will go to my grandchildren.'], why: 'The Nine is one person’s comfort. The Ten is wealth that a family shares and hands on.' },
  ...COURT_APART,
];
/** Things people say about the feared cards: some true, most not. */
export const MYTHS: { slug: string; say: string; so: boolean; why: string }[] = [
  { slug: 'major-12', say: 'He is being punished.', so: false, why: 'Look at his face: he is at peace. The pause is his own choice.' },
  { slug: 'major-12', say: 'Waiting can be the right move.', so: true, why: 'Some things only show themselves once you stop pushing.' },
  { slug: 'major-13', say: 'This card means somebody will die.', so: false, why: 'Readers very rarely take it that way. It speaks of a chapter closing.' },
  { slug: 'major-13', say: 'This card can be a relief.', so: true, why: 'It is often the end of something that had gone on too long.' },
  { slug: 'major-13', say: 'The king is spared.', so: false, why: 'He already lies under the horse. Change comes to everyone, crowned or not.' },
  { slug: 'major-13', say: 'There is light in this picture.', so: true, why: 'The sun stands between two towers, far behind the rider.' },
  { slug: 'major-15', say: 'These two can never get free.', so: false, why: 'The chains hang loose. They could lift them off.' },
  { slug: 'major-15', say: 'Drawing it makes you a bad person.', so: false, why: 'It points at a habit or a hold. Everybody has some.' },
  { slug: 'major-15', say: 'It can be about something you enjoy.', so: true, why: 'What we enjoy can come to hold us. That is why it is hard to see.' },
  { slug: 'major-15', say: 'This picture echoes The Lovers.', so: true, why: 'Two people stand under a winged figure in both cards. Here they are chained.' },
  { slug: 'major-16', say: 'It always means a disaster.', so: false, why: 'It is a sudden change. Sometimes it is the shock that sets you free.' },
  { slug: 'major-16', say: 'Draw this, and you should stay at home.', so: false, why: 'A card is not a forecast. It asks what in your life is already cracking.' },
  { slug: 'major-16', say: 'Hope comes straight after it.', so: true, why: 'The Tower is sixteen and The Star is seventeen.' },
  { slug: 'major-16', say: 'It strikes what was not built to last.', so: true, why: 'The Tower takes down what was false. What is true stays standing.' },
];
/** A tale that stops short: the cards told so far, and the one that comes next. */
export const TALES: { before: string[]; text: string; right: string; wrong: [string, string]; why: string }[] = [
  { before: ['major-07'], text: 'He won every race, and it left him shouting at everyone. Then a friend showed him a quieter way to hold on.', right: 'major-08', wrong: ['major-10', 'major-04'], why: 'After The Chariot’s will comes Strength, and its gentle hand.' },
  { before: ['major-08'], text: 'The house was full of voices, all of them kind. She needed to hear her own. She took a lamp and climbed.', right: 'major-09', wrong: ['major-06', 'major-10'], why: 'The Hermit goes up alone, with a light.' },
  { before: ['major-09'], text: 'Nothing had changed for years. Then came a letter, a missed train and a stranger, and by evening everything was moving.', right: 'major-10', wrong: ['major-12', 'major-05'], why: 'The Wheel turns, and nobody is asked first.' },
  { before: ['major-10'], text: 'The luck had come and gone. Now they sat down with the facts, and each was given what they had earned.', right: 'major-11', wrong: ['major-00', 'major-14'], why: 'Justice weighs what was done.' },
  { before: ['major-04', 'major-07'], text: 'He had pushed at that door for months. One day he let go, hung there a while, and saw that it opened inwards.', right: 'major-12', wrong: ['major-11', 'major-03'], why: 'The Hanged Man stops, and sees it the other way round.' },
  { before: ['major-12'], text: 'Then came the part she had been putting off. She swept the empty rooms, and left the key on the table.', right: 'major-13', wrong: ['major-03', 'major-10'], why: 'Death is the chapter closing, and the key left behind.' },
  { before: ['major-12', 'major-13'], text: 'She kept a little of the old life and took a little of the new, and poured one into the other until it tasted right.', right: 'major-14', wrong: ['major-07', 'major-11'], why: 'Temperance blends what the ending left.' },
  { before: ['major-14'], text: 'He told himself he could stop whenever he liked. The chain was loose. He never tried it.', right: 'major-15', wrong: ['major-08', 'major-17'], why: 'The Devil holds best when nobody tests the chain.' },
  { before: ['major-15'], text: 'They had all agreed not to mention the crack in the wall. Then one night the roof came off.', right: 'major-16', wrong: ['major-12', 'major-19'], why: 'The Tower falls all at once, along the crack nobody mentioned.' },
  { before: ['major-15', 'major-16'], text: 'When the dust settled there was no roof at all. She lay on her back in the grass, and found one light to steer by.', right: 'major-17', wrong: ['major-11', 'major-04'], why: 'The Star comes straight after The Tower.' },
  { before: ['major-16', 'major-17'], text: 'She walked on by that small light. The path ran between two towers, and something howled. Was it a dog, or a wolf?', right: 'major-18', wrong: ['major-19', 'major-21'], why: 'The Moon’s road is real, but it is hard to see.' },
  { before: ['major-17', 'major-18'], text: 'It had only been a dog. The dark thinned out, the garden was warm, and there was nothing left to be afraid of.', right: 'major-19', wrong: ['major-16', 'major-13'], why: 'The Sun shows what The Moon had hidden.' },
  { before: ['major-18', 'major-19'], text: 'In the full light he heard his own name, called out loud. He knew what it was for. He got up.', right: 'major-20', wrong: ['major-15', 'major-09'], why: 'Judgement is the call, and the answer.' },
  { before: ['major-00', 'major-20'], text: 'She had been all the way round. And here she was dancing, on the very spot she had leapt from.', right: 'major-21', wrong: ['major-12', 'major-16'], why: 'The World closes the circle that The Fool began.' },
];

// ---------- the deck itself ----------
const ACES = ['wands-01', 'cups-01', 'swords-01', 'pentacles-01'];
const el = (e: Element, sub: string): Opt => ({ label: e, sub, el: e });
const ELS = [el('Fire', 'Will'), el('Water', 'Feeling'), el('Air', 'Mind'), el('Earth', 'Body')];
const first = (e: Element) => [ELS.find((o) => o.label === e)!, ...ELS.filter((o) => o.label !== e)];
const o = (...labels: string[]): Opt[] => labels.map((label) => ({ label }));

/** In every question the right answer is written first; it is shuffled before it is shown. */
const DECK_STEPS: Record<string, Step[]> = {
  whole: [
    { t: 'teach', title: 'Seventy-eight cards', text: 'A tarot deck is a book of seventy-eight pictures. It has two parts, and once you can tell them apart you are already reading.', art: ['major-17', 'cups-10', 'major-19'] },
    { t: 'teach', title: 'The Major Arcana', text: 'Twenty-two cards, from The Fool to The World. These are the great turns of a life: love, loss, hope, change. Arcana means “secrets”.', art: ['major-00', 'major-10', 'major-21'] },
    { t: 'ask', ask: 'How many cards are in the Major Arcana?', opts: o('22', '14', '56', '78'), why: 'Twenty-two trumps, numbered 0 to 21.' },
    { t: 'teach', title: 'The Minor Arcana', text: 'The other fifty-six cards are ordinary days: work, feelings, arguments, money. They come in four suits, much like playing cards.', art: ['wands-06', 'cups-02', 'pentacles-03'] },
    { t: 'ask', ask: 'What do the Minor Arcana speak about?', opts: o('Everyday life', 'Fate and destiny', 'Dreams and secrets', 'The distant past'), why: 'The Minors are the business of living: what happens in days and weeks.' },
    { t: 'ask', ask: 'Which of these is a Major?', opts: [{ label: '', img: 'major-18' }, { label: '', img: 'cups-05' }, { label: '', img: 'wands-03' }, { label: '', img: 'pentacles-08' }], why: 'The Moon has a name and a numeral of its own. It belongs to no suit.' },
    { t: 'ask', ask: 'Several Majors land in one reading. What does it suggest?', opts: o('Something larger is at work', 'A quiet, ordinary week', 'Other people are in charge', 'Money is the main theme'), why: 'Majors carry weight. Several together often mark a turning point.' },
    { t: 'ask', ask: 'Which card begins the journey?', opts: [{ label: '', img: 'major-00' }, { label: '', img: 'major-21' }, { label: '', img: 'major-13' }, { label: '', img: 'major-04' }], why: 'The Fool, numbered nought, sets out before anything has been counted.' },
  ],
  suits: [
    { t: 'teach', title: 'Four suits, four elements', text: 'Each suit is one element, and one part of being human. Learn these four and you hold a clue to fifty-six cards at once.', art: ACES, els: ['Fire', 'Water', 'Air', 'Earth'] },
    { t: 'teach', title: 'Wands and Cups', text: 'Wands are Fire: will, drive, the spark that starts things. Cups are Water: feeling, love, what moves under the surface.', art: ['wands-01', 'cups-01'], els: ['Fire', 'Water'] },
    { t: 'ask', ask: 'Which element are Wands?', img: 'wands-01', opts: first('Fire'), why: 'Wands are Fire: living branches, still sprouting.', cards: ['wands-01'] },
    { t: 'ask', ask: 'Which element are Cups?', img: 'cups-01', opts: first('Water'), why: 'A cup holds water, and water is feeling.', cards: ['cups-01'] },
    { t: 'teach', title: 'Swords and Pentacles', text: 'Swords are Air: mind, truth, the edge that divides. Pentacles are Earth: body, work, money, what is built to last.', art: ['swords-01', 'pentacles-01'], els: ['Air', 'Earth'] },
    { t: 'ask', ask: 'Which element are Swords?', img: 'swords-01', opts: first('Air'), why: 'Swords are Air: thought that cuts, for good or ill.', cards: ['swords-01'] },
    { t: 'ask', ask: 'Which element are Pentacles?', img: 'pentacles-01', opts: first('Earth'), why: 'Pentacles are Earth: a coin, a craft, a harvest.', cards: ['pentacles-01'] },
    { t: 'pairs', ask: 'Match each Ace to its part of life', pairs: [['wands-01', 'Drive'], ['cups-01', 'Love'], ['swords-01', 'Truth'], ['pentacles-01', 'Work']], why: 'Fire drives, Water loves, Air thinks, Earth builds.' },
    { t: 'ask', ask: 'A reading full of Cups. What is it mostly about?', opts: o('Feelings', 'Contracts', 'Competition', 'Savings'), why: 'Many Cups on the table: the heart is doing the talking.' },
  ],
  ranks: [
    { t: 'teach', title: 'Ace to Ten', text: 'In each suit the numbers tell a small story. The Ace is a seed, the middle cards meet trouble, and the Ten is as far as it goes.', art: ['pentacles-01', 'pentacles-05', 'pentacles-10'] },
    { t: 'ask', ask: 'What is an Ace?', img: 'cups-01', opts: o('A seed, a beginning', 'The final result', 'A person you know', 'A warning'), why: 'An Ace is the whole suit in one gift, before anything is done with it.', cards: ['cups-01'] },
    { t: 'ask', ask: 'Which card is the end of its story?', opts: [{ label: '', img: 'wands-10' }, { label: '', img: 'wands-01' }, { label: '', img: 'wands-03' }, { label: '', img: 'wands-06' }], why: 'The Ten of Wands: the spark of the Ace has become a heavy load.' },
    { t: 'teach', title: 'The court', text: 'Each suit has a family of four: Page, Knight, Queen and King. They can be people around you, or ways of being yourself.', art: ['cups-11', 'cups-12', 'cups-13', 'cups-14'] },
    { t: 'ask', ask: 'Which of these is the student, just starting out?', opts: [{ label: 'Page' }, { label: 'Knight' }, { label: 'Queen' }, { label: 'King' }], why: 'The Page is curious and new. The Knight rides out, the Queen masters within, the King rules without.' },
    { t: 'pairs', ask: 'Match each court card to its way of acting', pairs: [['cups-11', 'Learns'], ['cups-12', 'Pursues'], ['cups-13', 'Understands'], ['cups-14', 'Leads']], why: 'Page learns, Knight pursues, Queen understands, King leads.' },
    { t: 'ask', ask: 'How many cards are in one suit?', opts: o('14', '10', '22', '13'), why: 'Ten numbered cards and four court cards. Four suits make fifty-six.' },
    { t: 'ask', ask: 'The Queen of Swords. Mind or feeling?', img: 'swords-13', opts: o('Mind, held with mastery', 'Feeling, poured out', 'Money, well kept', 'A spark, just lit'), why: 'Queen is inner mastery, Swords are Air. Put rank and suit together and you can read a court card.' },
  ],
  turned: [
    { t: 'teach', title: 'When a card turns over', text: 'Shuffle, and some cards land upside down. That is a reversed card. The picture has not changed, but its energy has.', art: ['major-17'], turned: 0 },
    { t: 'teach', title: 'Blocked, hidden or too much', text: 'A reversed card is not a bad card. Its meaning may be blocked, turned inward, delayed, or overdone. Sometimes it is a hard thing finally letting go.', art: ['major-19', 'major-16'], turned: 1 },
    { t: 'ask', ask: 'The Star means hope. What might it say reversed?', img: 'major-17', rev: true, opts: o('Hope is hard to feel just now', 'A wish is about to come true', 'A friendship is ending', 'It is time to travel'), why: 'The same theme, with its flow blocked.' },
    { t: 'ask', ask: 'The Tower is upheaval. Reversed, it could be…', img: 'major-16', rev: true, opts: o('A crash avoided, or put off', 'A sudden shock, right now', 'A long-planned celebration', 'A gift of money'), why: 'A hard card reversed is often a softer landing, or a change being resisted.' },
    { t: 'ask', ask: 'Is a reversed card always bad news?', opts: o('No, it shifts the meaning', 'No, it means nothing', 'Yes, every time', 'Yes, if it is a Major'), why: 'Read it as the same card, speaking differently.' },
    { t: 'ask', ask: 'Which card is reversed?', opts: [{ label: '', img: 'cups-02', sub: 'rev' }, { label: '', img: 'cups-06' }, { label: '', img: 'cups-09' }, { label: '', img: 'cups-03' }], why: 'The Two of Cups has turned over: a bond out of balance.' },
    { t: 'ask', ask: 'Do you have to read reversals?', opts: o('No, it is the reader’s choice', 'No, only professionals should', 'Yes, every reader must', 'Yes, but only for the Majors'), why: 'Many readers keep every card upright. Decide before you shuffle, and keep to it.' },
  ],
};

// ---------- the pattern under the suits ----------
export type Suit = 'wands' | 'cups' | 'swords' | 'pentacles';
export const SUITS: { id: Suit; el: Element; where: string }[] = [
  { id: 'wands', el: 'Fire', where: 'in your drive' }, { id: 'cups', el: 'Water', where: 'in the heart' }, { id: 'swords', el: 'Air', where: 'in the mind' }, { id: 'pentacles', el: 'Earth', where: 'in work and money' },
];
/** What each number says, whatever its suit. */
export const NUMBERS: { word: string; many: string; idea: string }[] = [
  { word: 'Ace', many: 'Aces', idea: 'A seed' }, { word: 'Two', many: 'Twos', idea: 'A pair' }, { word: 'Three', many: 'Threes', idea: 'First growth' }, { word: 'Four', many: 'Fours', idea: 'A pause' }, { word: 'Five', many: 'Fives', idea: 'Trouble' },
  { word: 'Six', many: 'Sixes', idea: 'Relief' }, { word: 'Seven', many: 'Sevens', idea: 'A test' }, { word: 'Eight', many: 'Eights', idea: 'Momentum' }, { word: 'Nine', many: 'Nines', idea: 'Nearly there' }, { word: 'Ten', many: 'Tens', idea: 'The end of the story' },
];
/** Cards that go against their number, so they are taught as exceptions and never asked for by the pattern. */
export const OFF_PATTERN = ['swords-03', 'swords-08', 'swords-09'];

const PATTERN_STEPS: Record<string, Step[]> = {
  fire: [
    { t: 'teach', title: 'Half of a code', text: 'Forty of the cards are a number and a suit. The suit says where in life something happens, and the number says what is happening. We begin with where.', art: ACES, els: ['Fire', 'Water', 'Air', 'Earth'] },
    { t: 'teach', title: 'Fire, the Wands', text: 'Fire is wanting: will, courage, the urge to begin. It is quick and bright, and it burns out when nothing feeds it.', art: ['wands-03', 'wands-08', 'wands-05'] },
    { t: 'ask', ask: 'Which of these is a Fire question?', img: 'wands-01', opts: o('Do I dare to start?', 'Do they love me?', 'Is it true?', 'Can I afford it?'), why: 'Daring and starting belong to Fire.' },
    { t: 'odd', by: 'suit', suit: 'wands' },
    { t: 'teach', title: 'Water, the Cups', text: 'Water is feeling: love, grief, memory, dreams. It takes the shape of whatever holds it, and it runs deeper than it looks.', art: ['cups-02', 'cups-05', 'cups-10'] },
    { t: 'ask', ask: 'Which of these is a Water question?', img: 'cups-01', opts: o('How do I feel about this?', 'What is the plan?', 'Who will win?', 'What does it cost?'), why: 'Feeling comes first in the Cups.' },
    { t: 'odd', by: 'suit', suit: 'cups' },
    { t: 'ask', ask: 'Fire that burns too hot looks like…', opts: o('Temper and burnout', 'Tears and longing', 'Endless doubts', 'Clinging to savings'), why: 'Too much Fire is drive with nothing left to burn.' },
    { t: 'pairs', ask: 'Match each picture to its word', pairs: [['wands-08', 'Speed'], ['cups-02', 'Love'], ['wands-05', 'Struggle'], ['cups-05', 'Grief']], why: 'Fire moves and fights. Water loves and mourns.' },
  ],
  air: [
    { t: 'teach', title: 'Air, the Swords', text: 'Air is the mind: words, truth, decisions, worry. A sword cuts through a muddle, and it can also cut you.', art: ['swords-01', 'swords-02', 'swords-06'] },
    { t: 'ask', ask: 'Which of these is an Air question?', img: 'swords-01', opts: o('What is really true here?', 'What do I long for?', 'Where will I live?', 'What excites me?'), why: 'Truth and clear thinking belong to Air.' },
    { t: 'odd', by: 'suit', suit: 'swords' },
    { t: 'teach', title: 'Earth, the Pentacles', text: 'Earth is what you can touch: the body, home, work, money. It is slow and steady, and it lasts.', art: ['pentacles-03', 'pentacles-08', 'pentacles-10'] },
    { t: 'ask', ask: 'Which of these is an Earth question?', img: 'pentacles-01', opts: o('Will this pay the rent?', 'Am I in love?', 'Who is right?', 'Where is my courage?'), why: 'Rent, food and health all belong to Earth.' },
    { t: 'odd', by: 'suit', suit: 'pentacles' },
    { t: 'ask', ask: 'Too much Air looks like…', opts: o('Overthinking', 'Overspending', 'Weeping', 'Picking fights for fun'), why: 'When the mind will not stop, there is too much Air about.' },
    { t: 'pairs', ask: 'Match each picture to its word', pairs: [['swords-06', 'Moving on'], ['pentacles-08', 'Craft'], ['swords-09', 'Worry'], ['pentacles-05', 'Hardship']], why: 'Air thinks and frets. Earth works and provides.' },
    { t: 'ask', ask: 'A reading full of Swords. What is it mostly about?', opts: o('Thoughts and decisions', 'Romance', 'A house move', 'Adventure'), why: 'Many Swords: the mind is hard at work.' },
  ],
  meet: [
    { t: 'teach', title: 'Good company', text: 'Laid side by side, cards affect each other. Air feeds a flame, so Fire and Air are friends. Rain feeds the soil, so Water and Earth are friends too.', art: ['wands-01', 'swords-01'], els: ['Fire', 'Air'] },
    { t: 'ask', ask: 'Which element helps Fire?', img: 'wands-01', opts: [el('Air', 'Mind'), el('Water', 'Feeling'), el('Earth', 'Body')], why: 'Air feeds the flame: an idea and the will to act on it.' },
    { t: 'ask', ask: 'Which element helps Water?', img: 'cups-01', opts: [el('Earth', 'Body'), el('Fire', 'Will'), el('Air', 'Mind')], why: 'Earth holds water and is fed by it: love with a home to live in.' },
    { t: 'teach', title: 'Opposites', text: 'Water puts out Fire, and Fire boils Water away. Air and Earth pull apart in the same way: one drifts, and the other will not move. Side by side, opposites weaken each other.', art: ['wands-01', 'cups-01'], els: ['Fire', 'Water'] },
    { t: 'ask', ask: 'Which element is the opposite of Earth?', img: 'pentacles-01', opts: [el('Air', 'Mind'), el('Water', 'Feeling'), el('Fire', 'Will')], why: 'Air drifts and Earth stays put. Each one weakens the other.' },
    { t: 'ask', ask: 'A Wand lies beside a Cup. What happens?', opts: o('Each weakens the other', 'Each strengthens the other', 'The Wand always wins'), why: 'Fire and Water are opposites, so both speak more quietly.' },
    { t: 'ask', ask: 'Two Cups lie side by side. What happens?', opts: o('The feeling grows stronger', 'They cancel out', 'One of them is ignored'), why: 'An element beside itself is strengthened.' },
    { t: 'teach', title: 'The rest', text: 'Fire with Earth, and Air with Water, are neither friends nor rivals. They simply share the table. You will not need to work this out for every reading, but it is good to know when two cards seem to argue.', art: ['wands-01', 'pentacles-01'], els: ['Fire', 'Earth'] },
    { t: 'odd', by: 'suit' },
    { t: 'ask', ask: 'Which pair are friends?', opts: o('Water and Earth', 'Fire and Water', 'Air and Earth'), why: 'Rain and soil. The other two pairs are opposites.' },
  ],
  low: [
    { t: 'teach', title: 'Now the numbers', text: 'Each number tells the same small part of a story in every suit. Learn ten ideas and four elements, and you can begin to read forty cards.', art: ['wands-01', 'cups-02', 'pentacles-03'] },
    { t: 'teach', title: 'Aces: a seed', text: 'One of something, whole and new. A hand reaches out of a cloud and offers it. Nothing has been done with it yet.', art: ACES, els: ['Fire', 'Water', 'Air', 'Earth'] },
    { t: 'build', n: 1 },
    { t: 'teach', title: 'Twos: a pair', text: 'Now there are two, and they must deal with each other: two lovers, two choices, two swords crossed, two coins kept in the air.', art: ['wands-02', 'cups-02', 'swords-02', 'pentacles-02'] },
    { t: 'odd', by: 'number', n: 2 },
    { t: 'build', n: 2 },
    { t: 'teach', title: 'Threes: first growth', text: 'Two things meet, and a third comes of it. Ships set out, friends dance, a team builds a church. Something has begun to grow.', art: ['wands-03', 'cups-03', 'pentacles-03'] },
    { t: 'odd', by: 'number', n: 3 },
    { t: 'build', n: 3 },
    { t: 'pairs', ask: 'Match each card to its idea', pairs: [['pentacles-01', 'A seed'], ['cups-02', 'A pair'], ['wands-03', 'First growth']], why: 'One begins, two meet, three grow.' },
  ],
  mid: [
    { t: 'teach', title: 'Fours: a pause', text: 'Four corners make a room. Here the story stops for a while: a feast, a sulk under a tree, a rest, a tight hold on what you have.', art: ['wands-04', 'cups-04', 'swords-04', 'pentacles-04'] },
    { t: 'odd', by: 'number', n: 4 },
    { t: 'build', n: 4 },
    { t: 'teach', title: 'Fives: trouble', text: 'Halfway along, something breaks. A brawl, a loss, a mean victory, two people out in the snow. All four Fives are hard.', art: ['wands-05', 'cups-05', 'swords-05', 'pentacles-05'] },
    { t: 'ask', ask: 'Three Fives land in one reading. What does it suggest?', opts: o('A rough patch', 'A wedding', 'A quiet week', 'A fresh start'), why: 'Fives are the trouble in the middle of the story. The Sixes come next.' },
    { t: 'build', n: 5 },
    { t: 'teach', title: 'Sixes: relief', text: 'The trouble passes, and somebody helps. A welcome home, a gift between children, a boat to calmer water, coins for those in need.', art: ['wands-06', 'cups-06', 'swords-06', 'pentacles-06'] },
    { t: 'odd', by: 'number', n: 6 },
    { t: 'build', n: 6 },
    { t: 'pairs', ask: 'Match each card to its idea', pairs: [['swords-04', 'A pause'], ['wands-05', 'Trouble'], ['pentacles-06', 'Relief']], why: 'Four rests, five breaks, six mends.' },
  ],
  high: [
    { t: 'teach', title: 'Sevens: a test', text: 'How much do you want it? One holds a hill, one is dazzled by seven cups, one creeps off with the swords, one waits on the harvest.', art: ['wands-07', 'cups-07', 'swords-07', 'pentacles-07'] },
    { t: 'build', n: 7 },
    { t: 'teach', title: 'Eights: momentum', text: 'Things are moving again. Eight wands fly, a traveller walks on into the night, a craftsman makes one coin after another.', art: ['wands-08', 'cups-08', 'pentacles-08'] },
    { t: 'odd', by: 'number', n: 8 },
    { t: 'teach', title: 'Nines: nearly there', text: 'Look at all four. Each one shows a single person, on their own, close to the end: weary, content, sleepless or at ease in a garden.', art: ['wands-09', 'cups-09', 'swords-09', 'pentacles-09'] },
    { t: 'ask', ask: 'What do the four Nines have in common?', opts: o('One person, alone', 'A crowd celebrating', 'A hand from a cloud', 'A journey by boat'), why: 'Each Nine shows one person, near the end of the road.' },
    { t: 'teach', title: 'Tens: the end of the story', text: 'The suit has gone as far as it can. Fire is a heavy load, Water is a happy home, Air is rock bottom with dawn behind it, Earth is three generations under one arch.', art: ['wands-10', 'cups-10', 'swords-10', 'pentacles-10'] },
    { t: 'build', n: 10 },
    { t: 'teach', title: 'When the pattern breaks', text: 'The pattern is a clue, and some cards go against it. Three is growth, but the Three of Swords is heartbreak. Eight moves, but the Eight of Swords is tied up. Always look at the picture.', art: ['swords-03', 'swords-08'] },
    { t: 'ask', ask: 'The number says one thing and the picture says another. Which do you trust?', opts: o('The picture', 'The number', 'Neither, so draw again'), why: 'The number gets you started. The picture has the last word.' },
    { t: 'pairs', ask: 'Match each card to its idea', pairs: [['pentacles-07', 'A test'], ['wands-08', 'Momentum'], ['cups-09', 'Nearly there'], ['swords-10', 'The end of the story']], why: 'Seven tests, eight moves, nine almost arrives, ten ends.' },
  ],
};
/** How the cards of the pattern reading are said, by number and element. */
const PATTERN_SAY: Record<string, string> = {
  'cups-01': 'A new feeling, just beginning', 'cups-02': 'Two people, and love between them', 'cups-10': 'A happy home, with everyone in it',
  'pentacles-04': 'Holding tight to what you have', 'pentacles-05': 'Hard times with money', 'pentacles-07': 'Waiting to see if the work pays off', 'pentacles-08': 'Steady work, one piece at a time',
  'swords-02': 'Two sides, and a mind not made up', 'wands-03': 'A plan that has begun to grow',
};

/** The story a suit tells from Ace to Ten, a line to each card, said as the road is walked. */
export const STORY: Record<string, string> = {
  'wands-01': 'A hand holds out a spark.', 'wands-02': 'He makes a plan, and looks at the world.', 'wands-03': 'The first ships sail.', 'wands-04': 'It works, and everyone dances.', 'wands-05': 'Then they all want a say.',
  'wands-06': 'He comes through it, and rides home a winner.', 'wands-07': 'Now others want his place.', 'wands-08': 'Suddenly it all moves at once.', 'wands-09': 'He is hurt and tired, and still standing.', 'wands-10': 'He carries it all home, bent double.',
  'cups-01': 'A heart fills up and runs over.', 'cups-02': 'It meets another, and they share a cup.', 'cups-03': 'Friends come to drink to them.', 'cups-04': 'Then it all goes flat, and he looks away.', 'cups-05': 'Something is lost, and there are tears.',
  'cups-06': 'A sweet memory comes to the door.', 'cups-07': 'He dreams of everything at once.', 'cups-08': 'He leaves by night to find what is missing.', 'cups-09': 'His wish comes true.', 'cups-10': 'And he has a home to share it with.',
  'swords-01': 'A clear thought, sharp as a blade.', 'swords-02': 'She will not look, and she will not choose.', 'swords-03': 'Then the truth goes through the heart.', 'swords-04': 'He lies down, because he has nothing left.', 'swords-05': 'He fights again, and wins, and is alone.',
  'swords-06': 'They leave by boat, and take the swords along.', 'swords-07': 'Someone creeps off with what is not his.', 'swords-08': 'She is tied up and cannot see.', 'swords-09': 'She sits awake in the dark.', 'swords-10': 'And it ends, face down.',
  'pentacles-01': 'A hand gives him one coin to plant.', 'pentacles-02': 'He juggles to keep it all going.', 'pentacles-03': 'Others join him, and they build it well.', 'pentacles-04': 'He is afraid to lose it, and holds on tight.', 'pentacles-05': 'Then hard times come, and it snows.',
  'pentacles-06': 'Someone shares, and he is on his feet again.', 'pentacles-07': 'He plants, and waits, and wonders.', 'pentacles-08': 'He works, one coin after another.', 'pentacles-09': 'The vines are full, and there is time to enjoy them.', 'pentacles-10': 'And he leaves it all to those he loves.',
};
const WANDS_SAY: Record<string, string> = {
  'wands-01': 'A fresh spark, and the urge to begin', 'wands-02': 'Looking at the map before setting out', 'wands-03': 'The first ships sent out, and a wait for news', 'wands-04': 'A happy pause to celebrate with others', 'wands-05': 'Everybody pushing at once, and no one listening',
  'wands-06': 'A win that other people can see', 'wands-07': 'Holding your place when others want it', 'wands-08': 'Fast news, and everything moving', 'wands-09': 'Tired and wary, with one push left', 'wands-10': 'Too much carried by one person',
};
const CUPS_SAY: Record<string, string> = {
  'cups-01': 'A new feeling, running over', 'cups-02': 'Two people meeting as equals', 'cups-03': 'Friends to laugh with and lean on', 'cups-04': 'An offer that has not been noticed yet', 'cups-05': 'A loss that still hurts',
  'cups-06': 'A sweet memory, and an old kindness', 'cups-07': 'A head full of dreams, and nothing chosen', 'cups-08': 'Walking away from what was not enough', 'cups-09': 'A wish that comes true', 'cups-10': 'Love that has become a home',
};
const SWORDS_SAY: Record<string, string> = {
  'swords-01': 'One clear truth that cuts through', 'swords-02': 'A choice you refuse to look at', 'swords-03': 'A truth that broke your heart', 'swords-04': 'Worn out, and in need of rest', 'swords-05': 'A win that costs more than it is worth',
  'swords-06': 'Leaving, with the trouble still aboard', 'swords-07': 'Something being done behind a back', 'swords-08': 'Trapped, and partly by yourself', 'swords-09': 'Dread that keeps you awake', 'swords-10': 'A bad ending, and nothing left to save',
};
const PENTACLES_SAY: Record<string, string> = {
  'pentacles-01': 'A real chance, ready to be planted', 'pentacles-02': 'Keeping two things in the air', 'pentacles-03': 'Good work, done with skilled people', 'pentacles-04': 'Holding so tight that you cannot move', 'pentacles-05': 'Hard times, and feeling left out in the cold',
  'pentacles-06': 'Help that is given, and taken', 'pentacles-07': 'Slow growth, and a pause to judge it', 'pentacles-08': 'Getting good at it by steady practice', 'pentacles-09': 'Comfort you earned by yourself', 'pentacles-10': 'Something solid to pass on to others',
};
/** The whole deck, by the time the full table is laid. */
const DECKED = [...TRUMPS, ...FORTY, ...COURT];
export const UNITS: Unit[] = [
  { id: 'u1', name: 'Open the deck', line: 'How seventy-eight cards fit together', sky: 'major-17', lessons: [
    { id: 'u1-1', title: 'Seventy-eight cards', kind: 'lesson', face: 'major-21', steps: DECK_STEPS.whole },
    { id: 'u1-2', title: 'Four suits', kind: 'lesson', face: 'cups-01', steps: DECK_STEPS.suits },
    { id: 'u1-3', title: 'Numbers and courts', kind: 'lesson', face: 'pentacles-10', steps: DECK_STEPS.ranks },
    { id: 'u1-4', title: 'Upright and reversed', kind: 'lesson', face: 'major-12', steps: DECK_STEPS.turned },
    { id: 'u1-5', title: 'The deck, opened', kind: 'boss', face: 'major-10', mix: 'deck' },
  ] },
  { id: 'u2', name: 'The Fool sets out', line: 'The Fool to The Chariot', sky: 'major-00', lessons: [
    { id: 'u2-1', title: 'The leap and the will', kind: 'lesson', face: 'major-00', meet: ['major-00', 'major-01'] },
    { id: 'u2-2', title: 'Veil and garden', kind: 'lesson', face: 'major-02', meet: ['major-02', 'major-03'], again: ['major-00', 'major-01'] },
    { id: 'u2-3', title: 'Look closer', kind: 'lesson', face: 'major-01', again: ACT_ONE.slice(0, 4), mix: 'look' },
    { id: 'u2-4', title: 'Throne and temple', kind: 'lesson', face: 'major-04', meet: ['major-04', 'major-05'], again: ['major-02', 'major-03'] },
    { id: 'u2-5', title: 'Heart and reins', kind: 'lesson', face: 'major-06', meet: ['major-06', 'major-07'], again: ['major-04', 'major-05'] },
    { id: 'u2-6', title: 'Quick hands', kind: 'speed', face: 'major-07', again: ACT_ONE },
    { id: 'u2-7', title: 'The road so far', kind: 'lesson', face: 'major-05', again: ACT_ONE, mix: 'order' },
    { id: 'u2-8', title: 'Your first reading', kind: 'boss', face: 'major-03', again: ACT_ONE, mix: 'spread' },
  ] },
  { id: 'u3', name: 'Trials on the road', line: 'Strength to Temperance', sky: 'major-08', lessons: [
    { id: 'u3-1', title: 'Lion and lantern', kind: 'lesson', face: 'major-08', meet: ['major-08', 'major-09'], again: ['major-06', 'major-07'] },
    { id: 'u3-2', title: 'Wheel and scales', kind: 'lesson', face: 'major-10', meet: ['major-10', 'major-11'], again: ['major-08', 'major-09'] },
    { id: 'u3-3', title: 'Look closer', kind: 'lesson', face: 'major-09', again: ACT_TWO.slice(0, 4), mix: 'look' },
    { id: 'u3-4', title: 'Letting go', kind: 'lesson', face: 'major-13', meet: ['major-12', 'major-13'], again: ['major-10', 'major-11'] },
    { id: 'u3-5', title: 'Cup to cup', kind: 'lesson', face: 'major-14', meet: ['major-14'], again: ['major-12', 'major-13'] },
    { id: 'u3-6', title: 'Quick hands', kind: 'speed', face: 'major-11', again: ACT_TWO },
    { id: 'u3-7', title: 'Tales of the road', kind: 'lesson', face: 'major-12', again: ACT_TWO, mix: 'order' },
    { id: 'u3-8', title: 'A reading at the crossroads', kind: 'boss', face: 'major-07', again: ACT_TWO, mix: 'spread' },
  ] },
  { id: 'u4', name: 'Dark night, bright morning', line: 'The Devil to The World', sky: 'major-18', lessons: [
    { id: 'u4-1', title: 'Chain and lightning', kind: 'lesson', face: 'major-16', meet: ['major-15', 'major-16'], again: ['major-13', 'major-14'] },
    { id: 'u4-2', title: 'What they are not', kind: 'lesson', face: 'major-15', again: ['major-13', 'major-15', 'major-16'], mix: 'myths' },
    { id: 'u4-3', title: 'Star and moon', kind: 'lesson', face: 'major-17', meet: ['major-17', 'major-18'], again: ['major-15', 'major-16'] },
    { id: 'u4-4', title: 'Look closer', kind: 'lesson', face: 'major-18', again: ACT_THREE.slice(0, 4), mix: 'look' },
    { id: 'u4-5', title: 'Morning and the call', kind: 'lesson', face: 'major-19', meet: ['major-19', 'major-20'], again: ['major-17', 'major-18'] },
    { id: 'u4-6', title: 'Full circle', kind: 'lesson', face: 'major-21', meet: ['major-21'], again: ['major-19', 'major-20'] },
    { id: 'u4-7', title: 'Quick hands', kind: 'speed', face: 'major-20', again: ACT_THREE },
    { id: 'u4-8', title: 'The whole journey', kind: 'lesson', face: 'major-00', again: TRUMPS, mix: 'order' },
    { id: 'u4-9', title: 'The grand reading', kind: 'boss', face: 'major-01', again: TRUMPS, mix: 'spread' },
  ] },
  { id: 'u5', name: 'Numbers and elements', line: 'The pattern under the suits', sky: 'major-10', lessons: [
    { id: 'u5-1', title: 'Fire and Water', kind: 'lesson', face: 'wands-08', steps: PATTERN_STEPS.fire, glimpse: true },
    { id: 'u5-2', title: 'Air and Earth', kind: 'lesson', face: 'pentacles-08', steps: PATTERN_STEPS.air, glimpse: true },
    { id: 'u5-3', title: 'Friends and opposites', kind: 'lesson', face: 'swords-01', steps: PATTERN_STEPS.meet, glimpse: true },
    { id: 'u5-4', title: 'Ace, Two, Three', kind: 'lesson', face: 'cups-02', steps: PATTERN_STEPS.low, glimpse: true },
    { id: 'u5-5', title: 'Four, Five, Six', kind: 'lesson', face: 'swords-06', steps: PATTERN_STEPS.mid, glimpse: true },
    { id: 'u5-6', title: 'Seven to Ten', kind: 'lesson', face: 'pentacles-09', steps: PATTERN_STEPS.high, glimpse: true },
    { id: 'u5-7', title: 'Build the card', kind: 'lesson', face: 'wands-04', mix: 'pattern', glimpse: true },
    { id: 'u5-8', title: 'Reading by the pattern', kind: 'boss', face: 'cups-10', again: Object.keys(PATTERN_SAY), mix: 'spread', glimpse: true },
  ] },
  { id: 'u6', name: 'Wands', line: 'Fire: will, drive and the spark', sky: 'wands-01', lessons: [
    { id: 'u6-1', title: 'Spark and plan', kind: 'lesson', face: 'wands-01', meet: ['wands-01', 'wands-02'], again: ['major-08', 'major-19'] },
    { id: 'u6-2', title: 'Ships and garlands', kind: 'lesson', face: 'wands-03', meet: ['wands-03', 'wands-04'], again: ['wands-01', 'wands-02'] },
    { id: 'u6-3', title: 'Clash and crown', kind: 'lesson', face: 'wands-05', meet: ['wands-05', 'wands-06'], again: ['wands-03', 'wands-04'] },
    { id: 'u6-4', title: 'Look closer', kind: 'lesson', face: 'wands-04', again: WANDS.slice(0, 6), mix: 'look' },
    { id: 'u6-5', title: 'Hold and fly', kind: 'lesson', face: 'wands-07', meet: ['wands-07', 'wands-08'], again: ['wands-05', 'wands-06'] },
    { id: 'u6-6', title: 'The last stretch', kind: 'lesson', face: 'wands-09', meet: ['wands-09', 'wands-10'], again: ['wands-07', 'wands-08'] },
    { id: 'u6-7', title: 'Feed the fire', kind: 'speed', face: 'wands-08', again: WANDS, feed: 'fire' },
    { id: 'u6-8', title: 'A reading by firelight', kind: 'boss', face: 'wands-06', again: WANDS, mix: 'spread' },
  ] },
  { id: 'u7', name: 'Cups', line: 'Water: feeling, love and the deep', sky: 'cups-01', lessons: [
    { id: 'u7-1', title: 'A heart runs over', kind: 'lesson', face: 'cups-01', meet: ['cups-01', 'cups-02'], again: ['wands-03', 'major-17'] },
    { id: 'u7-2', title: 'Dance and doubt', kind: 'lesson', face: 'cups-03', meet: ['cups-03', 'cups-04'], again: ['cups-01', 'cups-02'] },
    { id: 'u7-3', title: 'Spilled and given', kind: 'lesson', face: 'cups-05', meet: ['cups-05', 'cups-06'], again: ['cups-03', 'cups-04'] },
    { id: 'u7-4', title: 'Look closer', kind: 'lesson', face: 'cups-02', again: CUPS.slice(0, 6), mix: 'look' },
    { id: 'u7-5', title: 'Dream and leave', kind: 'lesson', face: 'cups-08', meet: ['cups-07', 'cups-08'], again: ['cups-05', 'cups-06'] },
    { id: 'u7-6', title: 'Wish and home', kind: 'lesson', face: 'cups-10', meet: ['cups-09', 'cups-10'], again: ['cups-07', 'cups-08'] },
    { id: 'u7-7', title: 'Rising tide', kind: 'speed', face: 'cups-07', again: CUPS, feed: 'tide' },
    { id: 'u7-8', title: 'A reading for the heart', kind: 'boss', face: 'cups-06', again: CUPS, mix: 'spread' },
  ] },
  { id: 'u8', name: 'Swords', line: 'Air: mind, truth and the edge', sky: 'swords-01', lessons: [
    { id: 'u8-1', title: 'The blade and the blindfold', kind: 'lesson', face: 'swords-01', meet: ['swords-01', 'swords-02'], again: ['cups-03', 'major-11'] },
    { id: 'u8-2', title: 'Wound and rest', kind: 'lesson', face: 'swords-03', meet: ['swords-03', 'swords-04'], again: ['swords-01', 'swords-02'] },
    { id: 'u8-3', title: 'Win and leave', kind: 'lesson', face: 'swords-06', meet: ['swords-05', 'swords-06'], again: ['swords-03', 'swords-04'] },
    { id: 'u8-4', title: 'Look closer', kind: 'lesson', face: 'swords-02', again: SWORDS.slice(0, 6), mix: 'look' },
    { id: 'u8-5', title: 'Thief and prisoner', kind: 'lesson', face: 'swords-07', meet: ['swords-07', 'swords-08'], again: ['swords-05', 'swords-06'] },
    { id: 'u8-6', title: 'Night and the end', kind: 'lesson', face: 'swords-09', meet: ['swords-09', 'swords-10'], again: ['swords-07', 'swords-08'] },
    { id: 'u8-7', title: 'Quick hands', kind: 'speed', face: 'swords-05', again: SWORDS },
    { id: 'u8-8', title: 'A reading at three in the morning', kind: 'boss', face: 'swords-04', again: SWORDS, mix: 'spread' },
  ] },
  { id: 'u9', name: 'Pentacles', line: 'Earth: body, work and what lasts', sky: 'pentacles-01', lessons: [
    { id: 'u9-1', title: 'Seed and juggle', kind: 'lesson', face: 'pentacles-01', meet: ['pentacles-01', 'pentacles-02'], again: ['swords-09', 'major-03'] },
    { id: 'u9-2', title: 'Craft and grip', kind: 'lesson', face: 'pentacles-03', meet: ['pentacles-03', 'pentacles-04'], again: ['pentacles-01', 'pentacles-02'] },
    { id: 'u9-3', title: 'Snow and coins', kind: 'lesson', face: 'pentacles-05', meet: ['pentacles-05', 'pentacles-06'], again: ['pentacles-03', 'pentacles-04'] },
    { id: 'u9-4', title: 'Look closer', kind: 'lesson', face: 'pentacles-02', again: PENTACLES.slice(0, 6), mix: 'look' },
    { id: 'u9-5', title: 'Wait and work', kind: 'lesson', face: 'pentacles-08', meet: ['pentacles-07', 'pentacles-08'], again: ['pentacles-05', 'pentacles-06'] },
    { id: 'u9-6', title: 'Garden and home', kind: 'lesson', face: 'pentacles-09', meet: ['pentacles-09', 'pentacles-10'], again: ['pentacles-07', 'pentacles-08'] },
    { id: 'u9-7', title: 'Grow the garden', kind: 'speed', face: 'pentacles-07', again: PENTACLES, feed: 'garden' },
    { id: 'u9-8', title: 'The four suits reading', kind: 'boss', face: 'pentacles-10', again: FORTY, mix: 'spread' },
  ] },
  { id: 'u10', name: 'The court', line: 'Sixteen people, sixteen ways to be', sky: 'cups-13', lessons: [
    { id: 'u10-1', title: 'Four ranks', kind: 'lesson', face: 'swords-14', steps: COURT_STEPS },
    { id: 'u10-2', title: 'Spark and charge', kind: 'lesson', face: 'wands-12', meet: ['wands-11', 'wands-12'], again: ['wands-01', 'wands-10'] },
    { id: 'u10-3', title: 'Sunflower and salamander', kind: 'lesson', face: 'wands-13', meet: ['wands-13', 'wands-14'], again: ['wands-11', 'wands-12'] },
    { id: 'u10-4', title: 'The fish and the wings', kind: 'lesson', face: 'cups-11', meet: ['cups-11', 'cups-12'], again: ['wands-13', 'wands-14'] },
    { id: 'u10-5', title: 'Deep water', kind: 'lesson', face: 'cups-14', meet: ['cups-13', 'cups-14'], again: ['cups-11', 'cups-12'] },
    { id: 'u10-6', title: 'Who is this?', kind: 'lesson', face: 'cups-13', again: COURT.slice(0, 8), mix: 'who' },
    { id: 'u10-7', title: 'Into the wind', kind: 'lesson', face: 'swords-12', meet: ['swords-11', 'swords-12'], again: ['cups-13', 'cups-14'] },
    { id: 'u10-8', title: 'Two clear minds', kind: 'lesson', face: 'swords-13', meet: ['swords-13', 'swords-14'], again: ['swords-11', 'swords-12'] },
    { id: 'u10-9', title: 'Slow and sure', kind: 'lesson', face: 'pentacles-12', meet: ['pentacles-11', 'pentacles-12'], again: ['swords-13', 'swords-14'] },
    { id: 'u10-10', title: 'Garden and castle', kind: 'lesson', face: 'pentacles-13', meet: ['pentacles-13', 'pentacles-14'], again: ['pentacles-11', 'pentacles-12'] },
    { id: 'u10-11', title: 'Fill the hall', kind: 'speed', face: 'pentacles-14', again: COURT, feed: 'hall' },
    { id: 'u10-12', title: 'Trouble in the team', kind: 'boss', face: 'wands-14', again: COURT, mix: 'spread' },
  ] },
  { id: 'u11', name: 'Turned cards', line: 'Reading reversals with care', sky: 'major-12', lessons: [
    { id: 'u11-1', title: 'Same card, upside down', kind: 'lesson', face: 'major-12', steps: TURNED_STEPS },
    { id: 'u11-2', title: 'Blocked', kind: 'lesson', face: 'major-17', way: 'blocked', again: turnedOf('blocked'), mix: 'ways' },
    { id: 'u11-3', title: 'Too much', kind: 'lesson', face: 'major-04', way: 'much', again: turnedOf('much'), mix: 'ways' },
    { id: 'u11-4', title: 'Turned inward', kind: 'lesson', face: 'major-01', way: 'inward', again: turnedOf('inward'), mix: 'ways' },
    { id: 'u11-5', title: 'Fading', kind: 'lesson', face: 'major-15', way: 'fading', again: turnedOf('fading'), mix: 'ways' },
    { id: 'u11-6', title: 'Which way?', kind: 'lesson', face: 'major-10', again: turnedOf(), mix: 'ways' },
    { id: 'u11-7', title: 'Quick hands', kind: 'speed', face: 'wands-08', again: turnedOf(), turned: true },
    { id: 'u11-8', title: 'A reading with turned cards', kind: 'boss', face: 'major-16', again: TURNED_ALL, mix: 'spread' },
  ] },
  { id: 'u12', name: 'The full table', line: 'Spreads, stories and your own voice', sky: 'major-21', lessons: [
    { id: 'u12-1', title: 'Ten cards, one question', kind: 'lesson', face: 'major-02', steps: TABLE_STEPS },
    { id: 'u12-2', title: 'The heart, and what crosses it', kind: 'lesson', face: 'major-06', again: DECKED, mix: 'table', seats: [0, 1] },
    { id: 'u12-3', title: 'Below, behind, above, ahead', kind: 'lesson', face: 'major-10', again: DECKED, mix: 'table', seats: [2, 3, 4, 5] },
    { id: 'u12-4', title: 'Climbing the staff', kind: 'lesson', face: 'major-09', again: DECKED, mix: 'table', seats: [6, 7, 8, 9] },
    { id: 'u12-5', title: 'All ten places', kind: 'lesson', face: 'major-01', again: DECKED, mix: 'table', seats: [] },
    { id: 'u12-6', title: 'Cards that talk', kind: 'lesson', face: 'major-14', again: DECKED, mix: 'talks' },
    { id: 'u12-7', title: 'A new life by the sea', kind: 'boss', face: 'major-17', again: DECKED, mix: 'table' },
    { id: 'u12-8', title: 'Your own table', kind: 'own', face: 'major-21' },
  ] },
];
export const LESSONS = UNITS.flatMap((u) => u.lessons);
export const lessonById = (id: string) => LESSONS.find((l) => l.id === id);
export const unitOf = (id: string) => UNITS.find((u) => u.lessons.some((l) => l.id === id))!;
/** The lesson a learner is up to, and whether one can be opened: each opens when the one before it is done. */
export const nextLesson = (done: Record<string, unknown>) => LESSONS.find((l) => !done[l.id]) ?? null;
export function isOpen(id: string, done: Record<string, unknown>): boolean {
  const i = LESSONS.findIndex((l) => l.id === id);
  return i === 0 || !!done[id] || (i > 0 && !!done[LESSONS[i - 1].id]);
}
/** Whether a unit's last reading may be taken early, to pass over its lessons: any unit up to the one in progress. */
export const canJump = (u: Unit, done: Record<string, unknown>) => {
  const n = nextLesson(done), last = u.lessons[u.lessons.length - 1]; return !!n && u.lessons.includes(n) && n !== last && last.kind === 'boss';
};

/** Each trump in any place of a reading, as a reader might say it. */
export const SAY: Record<string, string> = {
  'major-00': 'A leap into the unknown, light and open', 'major-01': 'Using your skill and will to make it real', 'major-02': 'Listening to what you already know inside', 'major-03': 'Something cared for, growing in its own time',
  'major-04': 'Order, rules and a firm hand', 'major-05': 'Tradition, and learning the accepted way', 'major-06': 'A choice between paths, made from the heart', 'major-07': 'Taking the reins and driving forward',
  'major-08': 'Patience, and a gentle hand on something wild', 'major-09': 'Time alone, with a light to search by', 'major-10': 'Luck turning, and things on the move', 'major-11': 'The truth weighed, and a fair answer',
  'major-12': 'A pause that turns the view upside down', 'major-13': 'Something finished, and let go', 'major-14': 'Two things slowly blended into one', 'major-15': 'A hold on you that is looser than it feels',
  'major-16': 'A sudden fall that shows what is true', 'major-17': 'Quiet hope, and healing after a hard time', 'major-18': 'A dim path, where fears look real', 'major-19': 'Warmth, joy, and nothing hidden',
  'major-20': 'A call you recognise, and getting up to answer', 'major-21': 'The circle closed, and a thing made whole',
};
export interface Reading { q: string; intro: string; places: string[]; sets: { cards: string[]; /** Places whose cards lie reversed. */ turned?: number[]; together: string; wrong: [string, string] }[]; end: string; /** Its own wording, for cards that are not trumps. */ say?: Record<string, string> }
/** The readings that end a unit: what is asked, the places, and what the cards say together. */
/** Every card of the deck, as a reader might say it. */
export const SAY_ALL: Record<string, string> = { ...SAY, ...WANDS_SAY, ...CUPS_SAY, ...SWORDS_SAY, ...PENTACLES_SAY, ...COURT_READING.say };
export const READINGS: Record<string, Reading> = {
  'u10-12': COURT_READING,
  'u11-8': { ...TURNED_READING, say: SAY_ALL },
  'u2-8': {
  q: '“I want to leave my job and start something of my own.”',
  intro: 'Three cards: what lies behind, where things stand, and where they lead. Read each in its place, then tell the story.',
  sets: [
    { cards: ['major-04', 'major-00', 'major-01'], together: 'From a rigid order, through a leap, to making something with your own hands.', wrong: ['From love, through grief, to a wedding.', 'Nothing moves: every card says wait.'] },
    { cards: ['major-05', 'major-02', 'major-07'], together: 'From doing it the taught way, through listening inward, to driving your own course.', wrong: ['From wealth, through a quarrel, to losing it all.', 'Every card says to stay where you are.'] },
    { cards: ['major-03', 'major-06', 'major-04'], together: 'From something growing quietly, through a choice of the heart, to building it a firm frame.', wrong: ['From a sudden leap, through a secret, to a race.', 'Three cards about money, and nothing else.'] },
  ],
  places: ['Behind you', 'Here now', 'Ahead'],
  end: 'You read three cards as one sentence. That is a reading.',
  },
  'u3-8': {
    q: '“I have been running on empty for months. What needs to change?”',
    intro: 'Three cards again: behind, now and ahead. These are weightier ones, so take your time with each.',
    places: ['Behind you', 'Here now', 'Ahead'],
    sets: [
      { cards: ['major-10', 'major-09', 'major-08'], together: 'From a wheel that never stopped, through time alone, to a quiet strength.', wrong: ['From a wedding, through a feast, to a long voyage.', 'Three warnings: trust nobody, and stay indoors.'] },
      { cards: ['major-11', 'major-12', 'major-14'], together: 'From weighing everything up, through a real pause, to a mix you can live with.', wrong: ['From a sudden win, through a race, to a crown.', 'Three cards that all tell you to push harder.'] },
      { cards: ['major-08', 'major-13', 'major-14'], together: 'From patiently holding on, through an honest ending, to a calmer balance.', wrong: ['From a secret, through a quarrel, to a trial.', 'Someone will die, and nothing can be done.'] },
    ],
    end: 'Hard cards, kindly read. That is what people come to a reader for.',
  },
  'u4-9': {
    q: '“I have come to the end of something big. What was it all for?”',
    intro: 'Five cards, from the whole Major Arcana. Read each in its place, then bring them together.',
    places: ['The start', 'The test', 'Here now', 'What helps', 'Ahead'],
    sets: [
      { cards: ['major-00', 'major-16', 'major-12', 'major-17', 'major-21'], together: 'You leapt, and it fell apart. Now you pause, with hope beside you and a full circle ahead.', wrong: ['You were rich, then famous. Now you rest, and nothing more will happen.', 'Five cards of bad luck. Best to stop here.'] },
      { cards: ['major-03', 'major-15', 'major-13', 'major-08', 'major-19'], together: 'Something you loved took hold of you. It is ending now, and gentle courage leads you to the light.', wrong: ['You followed the rules, and the rules saved you. Keep following them.', 'A stranger did this to you. Wait for them to put it right.'] },
      { cards: ['major-05', 'major-18', 'major-09', 'major-11', 'major-20'], together: 'You began by the book and got lost in the dark. Now you search alone, and the truth helps you hear your call.', wrong: ['You won a race and lost a friend. Now you travel, and a wedding follows.', 'Nothing here is connected. Shuffle and try again.'] },
      { cards: ['major-06', 'major-10', 'major-07', 'major-14', 'major-21'], together: 'You chose with your heart, and luck turned it over. Now you hold the reins, and patience brings it full circle.', wrong: ['You hid from every choice. Now it is too late, and the road is closed.', 'Five cards about money, and how to keep it.'] },
    ],
    end: 'Twenty-two cards, and you can make them speak. The Major Arcana is yours.',
  },
  'u6-8': {
    q: '“I still want to leave my steady job and start my own thing. Is there enough fire in it?”',
    intro: 'You know this voice: it is the person from your very first reading, back again. This time there are only Wands on the table.',
    places: ['The spark', 'The test', 'Where it leads'],
    sets: [
      { cards: ['wands-01', 'wands-07', 'wands-04'], together: 'A real spark, a time of standing your ground, and then something worth a party.', wrong: ['A long sleep, a lost letter, and a quiet end.', 'No fire at all: stay exactly where you are.'] },
      { cards: ['wands-02', 'wands-03', 'wands-06'], together: 'A plan made at home, a first try sent out into the world, and a win that people notice.', wrong: ['A quarrel, then a wound, then a heavy load.', 'Everything at once, with no plan behind it.'] },
      { cards: ['wands-01', 'wands-05', 'wands-10'], together: 'A real spark, plenty of rivals, and a warning: do not carry all of it alone.', wrong: ['A feast, then a parade, then a long rest.', 'Nobody else wants this, so take your time.'] },
    ],
    end: 'You read a whole question with one suit. Fire gives the push, and the numbers say how far along it is.',
    say: WANDS_SAY,
  },
  'u7-8': {
    q: '“I’ve met someone lovely, but I still cry over the last one. Am I ready?”',
    intro: 'Three Cups, for a question about the heart. Go gently, and do not hurry past the sad ones.',
    places: ['What you carry', 'Here now', 'What could be'],
    sets: [
      { cards: ['cups-05', 'cups-01', 'cups-02'], together: 'A loss that still hurts, a new feeling all the same, and the chance to meet as equals.', wrong: ['A party, then a prize, then a long sleep.', 'You are not allowed to love again.'] },
      { cards: ['cups-08', 'cups-04', 'cups-03'], together: 'You left what was not enough, an offer waits for you to look up, and friends will help you on.', wrong: ['A wedding, then a house, then a child.', 'You should go back to the last one tonight.'] },
      { cards: ['cups-05', 'cups-07', 'cups-10'], together: 'A loss still mourned, a head full of dreams, and a real home if you choose what is true.', wrong: ['A win, then a race, then a crown.', 'Nothing was ever lost, so stop crying.'] },
    ],
    end: 'You did not tell them what to do. You showed them what was there, the sad and the good together.',
    say: CUPS_SAY,
  },
  'u8-8': {
    q: '“I can’t sleep. Every night I go over it: do I sign, or do I walk away?”',
    intro: 'Three Swords, for a mind that will not stop. Say what the cards say. They came for the truth.',
    places: ['What keeps you up', 'What is true', 'What to do'],
    sets: [
      { cards: ['swords-09', 'swords-02', 'swords-01'], together: 'Dread keeps you awake, because you will not look at the choice. Find the one fact that settles it.', wrong: ['A party, then a present, then a long holiday.', 'Your dreams are sweet, and the money is safe.'] },
      { cards: ['swords-08', 'swords-05', 'swords-06'], together: 'You feel trapped, and winning would cost more than it is worth. Leave, sad as that is.', wrong: ['You are free, you are loved, and you should stay.', 'A new romance, then a wedding, then a child.'] },
      { cards: ['swords-07', 'swords-10', 'swords-04'], together: 'Someone is hiding something, and the deal is already dead. Stop, and get some rest.', wrong: ['Everyone is honest, so sign it tonight.', 'A small delay, then riches, then a crown.'] },
    ],
    end: 'You said the hard thing plainly. That is what the Swords ask of a reader.',
    say: SWORDS_SAY,
  },
  'u9-8': {
    q: '“It’s me again. I left the job a year ago, and I’ve built my own thing. Will it last?”',
    intro: 'The person from your very first reading is back, and they did it. Five cards this time, from all four suits.',
    places: ['The start', 'The cost', 'Here now', 'What helps', 'What lasts'],
    sets: [
      { cards: ['wands-01', 'swords-03', 'pentacles-07', 'cups-03', 'pentacles-10'], together: 'A true spark, and a heart hurt on the way. It is growing slowly now. Friends help, and it can last.', wrong: ['A long sleep, then a lucky win. Now you travel, and a stranger pays for it all.', 'Nothing was risked and nothing was gained. Go back to your old desk.'] },
      { cards: ['wands-03', 'pentacles-05', 'swords-04', 'pentacles-03', 'cups-10'], together: 'You sent your plan out, and went short for it. You are worn out now. Rest, let skilled people help, and it leads home.', wrong: ['You were rich from the start. Now you fight, and it ends with a theft.', 'Everyone turned you down. Work harder, and tell no one.'] },
      { cards: ['swords-06', 'wands-10', 'pentacles-08', 'cups-06', 'pentacles-09'], together: 'You left with a heavy heart, and carried too much. Now you are getting good at it. Old kindness helps, and the comfort will be your own.', wrong: ['You left laughing, and it was easy. Now you are bored, and you will move again.', 'You never left at all. Every card is still waiting for you to choose.'] },
      { cards: ['cups-08', 'pentacles-02', 'wands-07', 'swords-01', 'pentacles-04'], together: 'You walked away, and have juggled ever since. Now you defend your place. Be honest about the facts, and do not grip so hard that nothing grows.', wrong: ['You ran home to a party. Now all is still, and a wedding is on the way.', 'Five happy cards. Spend it all, for more will come.'] },
    ],
    end: 'Three readings, and one person’s whole story. You can now read all forty numbered cards.',
    say: { ...WANDS_SAY, ...CUPS_SAY, ...SWORDS_SAY, ...PENTACLES_SAY },
  },
  'u5-8': {
    q: '“I want to move in with someone I love, but money is tight.”',
    intro: 'You have not been taught these cards one by one. Look at the number, the suit and the picture, and read them anyway.',
    places: ['Behind you', 'Here now', 'Ahead'],
    sets: [
      { cards: ['cups-02', 'pentacles-05', 'pentacles-08'], together: 'Two people in love, short of money for now, and steady work that builds a way through.', wrong: ['A quarrel, then a long journey, then a crown.', 'Three cards that say love is not worth it.'] },
      { cards: ['pentacles-04', 'swords-02', 'wands-03'], together: 'Holding on tight, then two sides to weigh, then a plan that starts to grow.', wrong: ['A wild party, then a wedding, then a storm.', 'Everything is settled, and nothing will change.'] },
      { cards: ['cups-01', 'pentacles-07', 'cups-10'], together: 'A new love, a wait while the work pays off, and a happy home at the end of it.', wrong: ['A sudden loss, a secret, and a lonely road.', 'A fortune won, and then lost in a day.'] },
    ],
    end: 'You read three cards from their number and their element. Now you have a way into forty of them.',
    say: PATTERN_SAY,
  },
};
