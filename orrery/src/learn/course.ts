// The course: twelve units along the Path, and what the first two teach. A unit without lessons is still being
// written and shows as such. Pictures and keywords come from the deck itself; what is here is the teaching.
import type { Element } from '../correspondences';

export interface Lesson {
  id: string; title: string; kind: 'lesson' | 'speed' | 'boss';
  /** The card on its stop along the Path. */
  face: string;
  /** Cards met for the first time, and cards gone over again. */
  meet?: string[]; again?: string[];
  /** A lesson about the deck itself, written out step by step. */
  steps?: Step[];
  /** Makes its rounds from other lessons' questions, the Fool's order, or a reading. */
  mix?: 'look' | 'order' | 'deck' | 'spread';
}
export interface Opt { label: string; sub?: string; img?: string; el?: Element }
export type Step =
  | { t: 'teach'; title: string; text: string; art: string[]; els?: Element[]; turned?: number }
  | { t: 'ask'; ask: string; opts: Opt[]; why: string; img?: string; rev?: boolean; cards?: string[] }
  | { t: 'pairs'; ask: string; pairs: [string, string][]; why: string };
export interface Unit {
  id: string; name: string; line: string;
  /** The card whose weather stands behind the unit. */
  sky: string; lessons: Lesson[];
}

/** The first act of the Fool's journey, in order. */
export const ACT_ONE = ['major-00', 'major-01', 'major-02', 'major-03', 'major-04', 'major-05', 'major-06', 'major-07'];

// ---------- the first eight trumps ----------
/** A place on the picture as shares of its width and height: left, top, width, height. */
export type Box = [number, number, number, number];
export interface Sym { name: string; at: Box[]; why: string }
export interface Lore { line: string; more: string; symbols: Sym[]; reading: { q: string; right: string; wrong: [string, string]; why: string } }
export const LORE: Record<string, Lore> = {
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
};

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
  { id: 'u3', name: 'Trials on the road', line: 'Strength to Temperance', sky: 'major-08', lessons: [] },
  { id: 'u4', name: 'Dark night, bright morning', line: 'The Devil to The World', sky: 'major-18', lessons: [] },
  { id: 'u5', name: 'Numbers and elements', line: 'The pattern under the suits', sky: 'major-10', lessons: [] },
  { id: 'u6', name: 'Wands', line: 'Fire: will, drive and the spark', sky: 'wands-01', lessons: [] },
  { id: 'u7', name: 'Cups', line: 'Water: feeling, love and the deep', sky: 'cups-01', lessons: [] },
  { id: 'u8', name: 'Swords', line: 'Air: mind, truth and the edge', sky: 'swords-01', lessons: [] },
  { id: 'u9', name: 'Pentacles', line: 'Earth: body, work and what lasts', sky: 'pentacles-01', lessons: [] },
  { id: 'u10', name: 'The court', line: 'Sixteen people, sixteen ways to be', sky: 'cups-13', lessons: [] },
  { id: 'u11', name: 'Turned cards', line: 'Reading reversals with care', sky: 'major-12', lessons: [] },
  { id: 'u12', name: 'The full table', line: 'Spreads, stories and your own voice', sky: 'major-21', lessons: [] },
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
  const n = nextLesson(done); return !!n && u.lessons.includes(n) && n !== u.lessons[u.lessons.length - 1];
};

/** The reading that ends unit two: three cards, three places, and what they say together. */
export const FIRST_READING = {
  q: '“I want to leave my job and start something of my own.”',
  sets: [
    { cards: ['major-04', 'major-00', 'major-01'], together: 'From a rigid order, through a leap, to making something with your own hands.', wrong: ['From love, through grief, to a wedding.', 'Nothing moves: every card says wait.'] },
    { cards: ['major-05', 'major-02', 'major-07'], together: 'From doing it the taught way, through listening inward, to driving your own course.', wrong: ['From wealth, through a quarrel, to losing it all.', 'Every card says to stay where you are.'] },
    { cards: ['major-03', 'major-06', 'major-04'], together: 'From something growing quietly, through a choice of the heart, to building it a firm frame.', wrong: ['From a sudden leap, through a secret, to a race.', 'Three cards about money, and nothing else.'] },
  ],
  places: ['Behind you', 'Here now', 'Ahead'],
  /** Each card in each place, as a reader might say it. */
  say: {
    'major-00': 'A leap into the unknown, light and open', 'major-01': 'Using your skill and will to make it real', 'major-02': 'Listening to what you already know inside', 'major-03': 'Something cared for, growing in its own time',
    'major-04': 'Order, rules and a firm hand', 'major-05': 'Tradition, and learning the accepted way', 'major-06': 'A choice between paths, made from the heart', 'major-07': 'Taking the reins and driving forward',
  } as Record<string, string>,
};
