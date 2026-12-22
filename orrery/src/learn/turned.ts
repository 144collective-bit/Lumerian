// Turned cards: four ways to read a reversal, eight cards for each, and what someone might say with the card either way up.
import type { Reading, Step } from './course';

export type WayId = 'blocked' | 'much' | 'inward' | 'fading';
export interface Way { id: WayId; name: string; title: string; text: string; art: string[] }
export const WAYS: Way[] = [
  { id: 'blocked', name: 'Blocked', title: 'One: it is blocked', text: 'The energy of the card is there, but it cannot get through. Hope you can’t feel. News that doesn’t come. Ask what is in the way.', art: ['major-17', 'wands-08'] },
  { id: 'much', name: 'Too much', title: 'Two: there is too much of it', text: 'A good thing has been pushed too far. Care becomes fussing, and rules become a cage. Ask what could be turned down a little.', art: ['major-03', 'major-04'] },
  { id: 'inward', name: 'Turned inward', title: 'Three: it has turned inward', text: 'The energy is working inside, where nobody else can see it. A hidden gift, or a quarrel with yourself. Ask what is not being said.', art: ['major-01', 'wands-05'] },
  { id: 'fading', name: 'Fading', title: 'Four: it is fading', text: 'This is the kind one. When a hard card turns over, it is often losing its hold. The worst is passing. Ask what is getting easier.', art: ['major-15', 'swords-10'] },
];

/** A card that turns: which way its reversal goes, what is said with it upright and reversed, and how it reads in a spread. */
export interface Turned { way: WayId; up: string; rev: string; why: string; say: string }
export const TURNS: Record<string, Turned> = {
  'major-17': { way: 'blocked', up: 'I can feel things getting better at last.', rev: 'Everyone says it will get better. I can’t feel it.', why: 'Reversed, The Star is hope that cannot get through. The star has not gone out.', say: 'Hope that is hard to feel just now' },
  'cups-01': { way: 'blocked', up: 'I’m falling in love, and I can’t hide it.', rev: 'I want to cry, and nothing comes.', why: 'Reversed, the Ace of Cups is a feeling that is there, and cannot get out.', say: 'A feeling that cannot get out' },
  'wands-08': { way: 'blocked', up: 'Everything is happening at once, and fast!', rev: 'I’m still waiting for that email. Still.', why: 'Reversed, the Eight of Wands is news that is held up on the way.', say: 'News and plans, held up on the way' },
  'major-07': { way: 'blocked', up: 'I know where I’m going, and I’m nearly there.', rev: 'I’ve got my foot down, and we’re not moving.', why: 'Reversed, The Chariot still has its drive, but the wheels are stuck.', say: 'Plenty of drive, and no movement' },
  'major-21': { way: 'blocked', up: 'It’s done. I really finished it.', rev: 'It’s nearly finished. It’s been nearly finished for two years.', why: 'Reversed, The World is a circle with one last step missing.', say: 'Nearly finished, and stuck there' },
  'swords-06': { way: 'blocked', up: 'I’ve left. It’s sad, but the water is calmer already.', rev: 'I’ve packed three times, and I’m still here.', why: 'Reversed, the boat in the Six of Swords cannot get away from the shore.', say: 'Ready to leave, and not leaving' },
  'wands-03': { way: 'blocked', up: 'I sent it out, and now the answers are coming in.', rev: 'I sent out ten offers, and not one has come back.', why: 'Reversed, the ships in the Three of Wands are late.', say: 'A good plan, and no answer yet' },
  'pentacles-11': { way: 'blocked', up: 'I’ve started the course, and I’m loving it.', rev: 'I’ll start on Monday. I said that last Monday.', why: 'Reversed, the Page of Pentacles means well, and never quite begins.', say: 'A start that keeps being put off' },

  'major-03': { way: 'much', up: 'Everything I look after is growing.', rev: 'I ring my son six times a day. He’s forty.', why: 'Reversed, The Empress can care so much that nobody has room to breathe.', say: 'So much care that nobody can breathe' },
  'major-04': { way: 'much', up: 'We have a plan and clear rules, and it works.', rev: 'Nobody moves a chair in here without asking me.', why: 'Reversed, The Emperor’s good order has set hard.', say: 'Rules held so tight that nothing moves' },
  'cups-03': { way: 'much', up: 'We laughed all evening. I needed that.', rev: 'That’s the fifth party this week, and I feel ill.', why: 'Reversed, the Three of Cups is a party that has gone on too long.', say: 'Too much party, and not enough rest' },
  'wands-12': { way: 'much', up: 'I’ve booked the ticket, and I can’t wait to go!', rev: 'I quit, sold the car and moved, all in one day. Oops.', why: 'Reversed, the Knight of Wands has more speed than sense.', say: 'Rushing in, and burning out' },
  'swords-13': { way: 'much', up: 'I told her the truth, kindly, and she thanked me.', rev: 'I told him just what I think of him. He cried. Good.', why: 'Reversed, the Queen of Swords has let her honesty turn cruel.', say: 'The truth, used to hurt' },
  'pentacles-08': { way: 'much', up: 'I practise every day, and I’m getting good.', rev: 'I’ve redone this page forty times. It’s still wrong.', why: 'Reversed, the Eight of Pentacles is care that has become perfectionism.', say: 'Work that is never good enough' },
  'cups-09': { way: 'much', up: 'I got what I wished for, and I’m happy.', rev: 'I’ve got the best of everything. Come and admire it.', why: 'Reversed, the Nine of Cups is contentment that has turned smug.', say: 'Pleased with yourself, and still wanting more' },
  'swords-12': { way: 'much', up: 'I know what has to be said, and I’m saying it today.', rev: 'I shouted at everyone. Then I found out I was wrong.', why: 'Reversed, the Knight of Swords charges before he has looked.', say: 'A sharp mind, going too fast to aim' },

  'major-08': { way: 'inward', up: 'I was scared, but I stayed gentle and I did it.', rev: 'They all say I’m strong. Inside, I don’t believe it.', why: 'Reversed, the lion in Strength is your own doubt.', say: 'Strong, and doubting it inside' },
  'major-02': { way: 'inward', up: 'I can’t explain how I know. I just know.', rev: 'Deep down I knew it was wrong. I didn’t listen.', why: 'Reversed, The High Priestess still knows. The voice is inside, and it is ignored.', say: 'Knowing the answer, and not listening to it' },
  'major-05': { way: 'inward', up: 'I’m learning it the old way, from a good teacher.', rev: 'I’ve stopped going with the others. I pray in my own way.', why: 'Reversed, The Hierophant is belief that you find for yourself.', say: 'Your own belief, kept in your own way' },
  'major-01': { way: 'inward', up: 'I had all the tools, so I made it.', rev: 'I write songs. I’ve never let anyone hear one.', why: 'Reversed, The Magician’s gift is real, but it is kept hidden.', say: 'A gift that is kept hidden' },
  'wands-05': { way: 'inward', up: 'Everyone’s arguing, and nobody is listening.', rev: 'I look calm. Inside, I’m arguing with myself.', why: 'Reversed, the fight in the Five of Wands goes on inside you.', say: 'An argument inside your own head' },
  'wands-13': { way: 'inward', up: 'I walked in, and I felt at home at once.', rev: 'I smiled all night, and inside I felt like a fake.', why: 'Reversed, the Queen of Wands still shines, and secretly doubts herself.', say: 'A bright smile, with doubt behind it' },
  'cups-14': { way: 'inward', up: 'It was a hard talk, and I stayed calm and kind.', rev: 'I said I was fine. I’m not fine.', why: 'Reversed, the King of Cups pushes the storm down where no one can see it.', say: 'A calm face, with a storm behind it' },
  'major-20': { way: 'inward', up: 'I heard the call, and I got up and went.', rev: 'Nobody else blames me for it. I do, every night.', why: 'Reversed, Judgement can be the judge inside your own head.', say: 'Judging yourself more harshly than anyone else does' },

  'major-15': { way: 'fading', up: 'I know it’s bad for me, and I can’t stop.', rev: 'I haven’t touched it for a month. I feel free.', why: 'Reversed, The Devil’s chains are coming off.', say: 'An old hold on you, coming loose' },
  'major-16': { way: 'fading', up: 'It all came down in one afternoon.', rev: 'It nearly all came down. We caught it just in time.', why: 'Reversed, The Tower is often a crash that you were spared.', say: 'A crash that is passing you by' },
  'wands-10': { way: 'fading', up: 'I’m carrying all of it, and my back is breaking.', rev: 'I gave half of it away, and I can stand up straight.', why: 'Reversed, the load in the Ten of Wands is being put down.', say: 'A heavy load, being put down' },
  'cups-05': { way: 'fading', up: 'I can’t stop thinking about what I lost.', rev: 'I still miss her. But today I noticed the sun.', why: 'Reversed, the mourner in the Five of Cups is beginning to look up.', say: 'Grief easing, and a head lifted' },
  'swords-03': { way: 'fading', up: 'He told me the truth, and it broke my heart.', rev: 'It still aches a bit, but it doesn’t stop me now.', why: 'Reversed, the Three of Swords is a heart on the mend.', say: 'A broken heart, on the mend' },
  'swords-08': { way: 'fading', up: 'I’m trapped, and I can’t see a way out.', rev: 'The door was never locked. I’m walking out.', why: 'Reversed, the ropes in the Eight of Swords are coming loose.', say: 'A trap, coming undone' },
  'swords-10': { way: 'fading', up: 'It’s over. It could not have gone worse.', rev: 'That was the bottom. I’m getting up now.', why: 'Reversed, the Ten of Swords says that the worst is behind you.', say: 'The worst, already behind you' },
  'pentacles-05': { way: 'fading', up: 'There’s no money, and nobody seems to see us.', rev: 'A neighbour brought soup, and I’ve found some work.', why: 'Reversed, the two in the Five of Pentacles have found the door.', say: 'Hard times easing, and help arriving' },
};
/** The cards of one way, or of all four. */
export const turnedOf = (way?: WayId) => Object.keys(TURNS).filter((s) => !way || TURNS[s].way === way);

export const TURNED_STEPS: Step[] = [
  { t: 'teach', title: 'Upside down', text: 'You met reversed cards on your first day. Now you know all seventy-eight, so you can read them properly. Same card, same subject, but something has changed. Even The Hanged Man seems to stand up.', art: ['major-12'], turned: 0 },
  { t: 'ask', ask: 'The Two of Cups is a bond. What is it about, reversed?', img: 'cups-02', rev: true, opts: [{ label: 'Still the bond, but it is out of balance' }, { label: 'Something else, such as money' }, { label: 'Nothing. A reversed card is empty' }], why: 'The subject stays the same. A reversal tells you how it is going.' },
  { t: 'teach', title: 'It is not bad luck', text: 'A reversed card is not a curse, and not a plain “no”. Quite often it is good news: when a hard card turns over, it may be letting you go.', art: ['swords-10', 'pentacles-05'], turned: 0 },
  { t: 'ask', ask: 'Which would you like to see reversed?', opts: [{ label: '', img: 'major-15' }, { label: '', img: 'major-19' }, { label: '', img: 'cups-10' }, { label: '', img: 'wands-04' }], why: 'The Devil upside down is a hold coming loose. The other three are happy cards that you would like to keep upright.' },
  { t: 'teach', title: 'Four ways to turn', text: 'So what has changed? Try four questions. Is it blocked? Is there too much of it? Has it turned inward? Or is it fading? The next four lessons take them one at a time.', art: ['major-17', 'major-04', 'major-01', 'major-15'], turned: 0 },
  { t: 'ask', ask: 'Someone has stayed in alone for a year. Which way has The Hermit turned?', img: 'major-09', rev: true, opts: [{ label: 'There is too much of it' }, { label: 'It is fading' }, { label: 'It is blocked' }], why: 'The Hermit goes off alone to think, and that is good. A year of it is too much.' },
  { t: 'ask', ask: 'Someone has slept well at last. Which way has the Nine of Swords turned?', img: 'swords-09', rev: true, opts: [{ label: 'It is fading' }, { label: 'There is too much of it' }, { label: 'It has turned inward' }], why: 'The Nine of Swords is worry at night, and it is losing its hold.' },
  { t: 'teach', title: 'Your table, your rules', text: 'Some good readers never use reversals. They turn every card upright and read the ones around it. You can choose. Just decide before you shuffle, not after you see the card.', art: ['major-10'] },
  { t: 'ask', ask: 'You draw a reversed card and don’t like it. What is the honest thing to do?', opts: [{ label: 'Read it, as you had decided to' }, { label: 'Quietly turn it the right way up' }, { label: 'Put it back and draw again' }], why: 'Choose your rules before you shuffle, and then keep to them. That is how you stay fair.' },
  { t: 'ask', ask: 'A reversed card could be read in two ways. How do you choose?', opts: [{ label: 'By the question, and the cards around it' }, { label: 'Always take the worst one' }, { label: 'Always take the nicest one' }], why: 'Try each of the four ways against the question. One of them usually fits.' },
];

/** The last reading of the unit. `turned` marks the places whose cards lie upside down. */
export const TURNED_READING: Reading = {
  q: '“Why does nothing ever work out for me?”',
  intro: 'Five cards, and three of them have landed upside down. Take your time. It is a sad question, so be honest and be kind.',
  places: ['Behind you', 'Here now', 'In the way', 'What helps', 'Ahead'],
  sets: [
    { cards: ['cups-08', 'major-08', 'wands-12', 'cups-03', 'swords-08'], turned: [1, 2, 4], together: 'You walked away from something, and you have doubted yourself since. You rush at things and burn out. Lean on your friends, and the trap comes undone.', wrong: ['You stayed too long, and you are sure of yourself. Go faster, and go alone.', 'Three cards are upside down, so the answer is no. Stop trying.'] },
    { cards: ['swords-03', 'wands-05', 'pentacles-08', 'pentacles-06', 'major-15'], turned: [1, 2, 4], together: 'Your heart was broken, and you argue with yourself. Nothing you do feels good enough. Let someone help, and the old hold comes loose.', wrong: ['You won every fight, and now you are bored. Work twice as hard.', 'The Devil is ahead of you, so things will get worse and worse.'] },
    { cards: ['major-16', 'major-01', 'major-17', 'cups-06', 'pentacles-05'], turned: [1, 2, 4], together: 'It all fell down once, and you have hidden your gift since. Hope is hard to feel. An old kindness helps, and the hard times are easing.', wrong: ['Nothing ever happened to you, and you show off too much. You will be poor.', 'You are full of hope already. Knock it all down, and start again.'] },
    { cards: ['pentacles-05', 'major-02', 'major-04', 'wands-01', 'cups-05'], turned: [1, 2, 4], together: 'Times were hard. You know what you need, and you don’t listen. You hold on to the rules too tightly. Try something new, and the grief will ease.', wrong: ['You were always rich. Make more rules, and trust no feelings.', 'Every one of these cards says that you will lose what you love.'] },
  ],
  end: 'You didn’t promise them luck. You showed them what was stuck, and that some of it was already moving.',
};
/** Every card that can turn up in that reading. */
export const TURNED_ALL = [...new Set([...turnedOf(), ...TURNED_READING.sets.flatMap((s) => s.cards)])];
