// The court: sixteen people, four in each suit. Their teaching, the clues of "Who is this?", and their reading.
import type { Lore, Reading, Step } from './course';

const family = (suit: string) => [11, 12, 13, 14].map((n) => `${suit}-${n}`);
/** All sixteen in the order they are met: each suit's Page, Knight, Queen and King. */
export const COURT = ['wands', 'cups', 'swords', 'pentacles'].flatMap(family);

export const COURT_LORE: Record<string, Lore> = {
  'wands-11': {
    line: 'He holds up a budding staff and cannot stop looking at it.',
    more: 'The Page is the learner, and Wands are Fire. Here is someone with a new idea and no plan yet, only the wish to begin.',
    symbols: [
      { name: 'the budding staff', at: [[0.66, 0.07, 0.16, 0.8]], why: 'It is sprouting. The idea is alive, though it has not been used for anything yet.' },
      { name: 'the feather in his hat', at: [[0.25, 0.09, 0.27, 0.13]], why: 'A small red flame of a feather. He is pleased to be setting out.' },
      { name: 'the salamanders on his clothes', at: [[0.37, 0.33, 0.29, 0.28]], why: 'Old stories say that salamanders live in fire. All the Wands court but the Queen wear them.' },
    ],
    reading: { q: 'I want to try something new, but I’d be a complete beginner.', right: 'Then be a beginner. Let yourself be excited, and try it out.', wrong: ['Wait until you are already an expert.', 'You have finished. Now hand it on.'], why: 'The Page of Wands is the first excitement, before any skill.' },
  },
  'wands-12': {
    line: 'His horse rears up, his plumes fly, and he is already leaving.',
    more: 'The Knight is all movement, and Wands are Fire: fire on a horse. He is brave and exciting, and he may not stay to finish.',
    symbols: [
      { name: 'the rearing horse', at: [[0.02, 0.3, 0.5, 0.4]], why: 'It is full of power and hard to hold. So is he.' },
      { name: 'the plumes like flames', at: [[0.66, 0.11, 0.29, 0.17]], why: 'He looks as if he is on fire. That is his charm, and his trouble.' },
      { name: 'the far pyramids', at: [[0.02, 0.76, 0.38, 0.13]], why: 'He is crossing a desert. It is the journey he loves, more than getting there.' },
    ],
    reading: { q: 'Someone has asked me to drop everything and travel with them. Tonight.', right: 'It will be a real adventure. Just check who is planning the way home.', wrong: ['They will bore you with lists and timetables.', 'They are asking you to settle down.'], why: 'The Knight of Wands brings passion and adventure, and acts before thinking.' },
  },
  'wands-13': {
    line: 'She sits facing you, with a sunflower in her hand and a black cat at her feet.',
    more: 'The Queen knows her suit from the inside, and Wands are Fire. Hers is a steady warmth: she is sure of herself, and it makes others braver.',
    symbols: [
      { name: 'the sunflower', at: [[0.7, 0.25, 0.18, 0.22]], why: 'It turns to the sun, as people turn to her.' },
      { name: 'the black cat', at: [[0.34, 0.74, 0.16, 0.17]], why: 'The cat goes its own way. She is warm, but nobody owns her.' },
      { name: 'the lions on her throne', at: [[0.08, 0.6, 0.16, 0.2], [0.79, 0.6, 0.13, 0.2]], why: 'Lions stand for courage and the sun. She has both to lean on.' },
    ],
    reading: { q: 'How should I walk into that room full of strangers?', right: 'As yourself, warm and sure. People will come to you.', wrong: ['Quietly, by the back door.', 'With a list of their mistakes.'], why: 'The Queen of Wands is confidence that warms the people around it.' },
  },
  'wands-14': {
    line: 'He leans forward on his throne, as if he is about to get up.',
    more: 'The King uses his suit out in the world, and Wands are Fire. He sees where to go, and other people want to go with him.',
    symbols: [
      { name: 'the salamander on the ground', at: [[0.6, 0.83, 0.24, 0.1]], why: 'A little creature of fire, quite at home beside him. He has made friends with it.' },
      { name: 'the crown', at: [[0.35, 0.13, 0.22, 0.13]], why: 'Its points are shaped like flames. Fire is what he rules by.' },
      { name: 'the back of the throne', at: [[0.54, 0.02, 0.31, 0.3]], why: 'Lions and salamanders: courage, and fire that is not put out.' },
    ],
    reading: { q: 'My project has grown too big for one person. What now?', right: 'Lead it. Show people where it is going, and share out the work.', wrong: ['Keep it a secret and do it all yourself.', 'Go back to learning the basics.'], why: 'The King of Wands has the vision, and gets others to carry it with him.' },
  },
  'cups-11': {
    line: 'A fish looks out of his cup, and he is not at all surprised.',
    more: 'The Page is the learner, and Cups are Water. He is open and gentle, and he takes odd little messages seriously.',
    symbols: [
      { name: 'the fish in the cup', at: [[0.17, 0.2, 0.17, 0.12]], why: 'A feeling or an idea that pops up from nowhere. He listens to it.' },
      { name: 'the sea behind him', at: [[0.02, 0.71, 0.96, 0.12]], why: 'All that feeling is behind him. He has only a cupful of it so far.' },
      { name: 'the flowers on his clothes', at: [[0.4, 0.3, 0.3, 0.3]], why: 'They are soft and in bloom. He does not hide his tender side.' },
    ],
    reading: { q: 'I had a strange dream, and I can’t shake it off.', right: 'Listen to it. Something tender is trying to tell you something.', wrong: ['Ignore it, and get back to your accounts.', 'It proves that somebody is lying.'], why: 'The Page of Cups brings gentle messages from feeling and imagination.' },
  },
  'cups-12': {
    line: 'He rides up slowly and holds out a cup to you.',
    more: 'The Knight is on the move, and Cups are Water. He follows his heart, and he arrives with an offer. Ask whether he will stay.',
    symbols: [
      { name: 'the cup he holds out', at: [[0.56, 0.18, 0.2, 0.22]], why: 'It is an invitation: to love, to make up, or to dream a little.' },
      { name: 'the wings on his helmet', at: [[0.02, 0.05, 0.4, 0.18]], why: 'His thoughts fly. He can forget that the horse is on the ground.' },
      { name: 'the stream', at: [[0.12, 0.82, 0.84, 0.11]], why: 'He has water to cross. The feeling is real, and it is still ahead of him.' },
    ],
    reading: { q: 'They wrote me a poem on the second date. What are they like?', right: 'Romantic and sincere, for now. Enjoy it, and see what they do next.', wrong: ['Cold, and only after your money.', 'Practical, and planning the bills.'], why: 'The Knight of Cups is romance and charm, led by the heart.' },
  },
  'cups-13': {
    line: 'She sits where the sea meets the land and looks into a closed cup.',
    more: 'The Queen knows her suit from the inside, and Cups are Water. She feels what you feel, often before you say it.',
    symbols: [
      { name: 'the closed cup', at: [[0.18, 0.24, 0.32, 0.27]], why: 'It is the only cup in the suit with a lid. What she knows, she keeps safe.' },
      { name: 'the pebbles on the shore', at: [[0.1, 0.79, 0.76, 0.13]], why: 'Her feet are by the water, but she sits on land. She feels deeply and does not have to drown.' },
      { name: 'the children on her throne', at: [[0.48, 0.1, 0.17, 0.13], [0.78, 0.1, 0.17, 0.13], [0.75, 0.63, 0.2, 0.21]], why: 'Little sea children are carved there. She has room for the young and the hurt.' },
    ],
    reading: { q: 'My friend is grieving. What can I do for them?', right: 'Sit with them and listen. You do not have to fix it.', wrong: ['Tell them to cheer up by Friday.', 'Send them a list of the facts.'], why: 'The Queen of Cups is compassion: she understands before she speaks.' },
  },
  'cups-14': {
    line: 'His throne floats on a rough sea, and he does not spill a drop.',
    more: 'The King uses his suit out in the world, and Cups are Water. He has strong feelings, and he does not let them do the steering.',
    symbols: [
      { name: 'the cup in his hand', at: [[0.29, 0.37, 0.19, 0.2]], why: 'He holds it, but he does not stare into it. Feeling is one thing he knows, not the only thing.' },
      { name: 'the red ship', at: [[0.86, 0.56, 0.13, 0.14]], why: 'It is tossed about by the same sea that he sits on. He stays calm where others are thrown.' },
      { name: 'the leaping fish', at: [[0.01, 0.6, 0.14, 0.11]], why: 'Something from the deep comes up beside him. He knows it is there.' },
    ],
    reading: { q: 'Everyone in my family is shouting. What do I do?', right: 'Stay calm and kind. Let them feel it, and do not join the storm.', wrong: ['Shout louder than all of them.', 'Pretend that you have no feelings.'], why: 'The King of Cups is emotional balance: he feels it all, and stays steady.' },
  },
  'swords-11': {
    line: 'He stands in the wind with his sword up, looking over his shoulder.',
    more: 'The Page is the learner, and Swords are Air. His mind is quick and curious. He asks good questions, and some of them sting.',
    symbols: [
      { name: 'the raised sword', at: [[0.64, 0.02, 0.22, 0.33]], why: 'He holds it with both hands and is ready to use it. He is still learning how.' },
      { name: 'the birds', at: [[0.23, 0.03, 0.29, 0.09]], why: 'They are thoughts, small and quick, going every way at once.' },
      { name: 'his hair in the wind', at: [[0.4, 0.1, 0.31, 0.12]], why: 'Air is moving, and he faces one way while his sword leans the other. He is on the alert.' },
    ],
    reading: { q: 'Something about this offer sounds odd to me.', right: 'Ask more questions. You have noticed something, so look into it.', wrong: ['Say nothing, and sign.', 'Shout at them, and storm off.'], why: 'The Page of Swords is curious and watchful, and wants to find out.' },
  },
  'swords-12': {
    line: 'He charges straight into the wind with his sword in the air.',
    more: 'The Knight is on the move, and Swords are Air: a thought at full speed. He is brave and clever, and he will ride over people.',
    symbols: [
      { name: 'the lifted sword', at: [[0.16, 0.02, 0.21, 0.26]], why: 'His mind is made up. He is not here to talk it over.' },
      { name: 'the galloping horse', at: [[0.06, 0.36, 0.42, 0.2]], why: 'Even the horse looks alarmed. There is no slowing down now.' },
      { name: 'the bent trees', at: [[0.02, 0.56, 0.3, 0.24]], why: 'The wind is against him, and he goes anyway. It is brave, and it may not be wise.' },
    ],
    reading: { q: 'I’m furious, and I’ve written the email. Do I send it?', right: 'You may be right, but you are going too fast. Read it again tomorrow.', wrong: ['Yes, and send it to everyone.', 'You are too sleepy to have a view.'], why: 'The Knight of Swords is sharp and swift, and strikes before looking.' },
  },
  'swords-13': {
    line: 'She holds the sword quite straight, and holds out her other hand.',
    more: 'The Queen knows her suit from the inside, and Swords are Air. She has had sorrow, and it has made her clear. She will tell you the truth.',
    symbols: [
      { name: 'the upright sword', at: [[0.54, 0.04, 0.14, 0.45]], why: 'It does not lean to either side. Neither does she.' },
      { name: 'her open hand', at: [[0.68, 0.3, 0.16, 0.13]], why: 'Come closer, it says, and speak plainly. She is honest, but she is not cruel.' },
      { name: 'the crown of butterflies', at: [[0.19, 0.23, 0.24, 0.1]], why: 'A butterfly has been through a great change. So has she.' },
    ],
    reading: { q: 'Who should I ask to read my work?', right: 'Someone who will tell you the truth, even if it stings.', wrong: ['Someone who says that all of it is lovely.', 'Nobody. Hide it in a drawer.'], why: 'The Queen of Swords sees clearly and says so.' },
  },
  'swords-14': {
    line: 'He looks straight at you, and he is waiting for the facts.',
    more: 'The King uses his suit out in the world, and Swords are Air. He is the judge: he hears both sides, decides, and stands by it.',
    symbols: [
      { name: 'the sword in his hand', at: [[0.17, 0.02, 0.13, 0.2], [0.22, 0.2, 0.17, 0.28]], why: 'It leans a little, ready to act. The Queen’s sword is for seeing. His is for deciding.' },
      { name: 'the butterflies on the throne', at: [[0.3, 0.02, 0.41, 0.11]], why: 'Even here there is Air, and change. A good judge can still change his mind.' },
      { name: 'his level gaze', at: [[0.37, 0.18, 0.18, 0.1]], why: 'Of the four Kings, he is the one who looks you right in the eye.' },
    ],
    reading: { q: 'We both think we’re right. How do we settle it?', right: 'Put the facts on the table, and ask someone fair to decide.', wrong: ['Whoever cries first should win.', 'Toss a coin and never speak of it.'], why: 'The King of Swords is fair judgement: truth first, then a decision.' },
  },
  'pentacles-11': {
    line: 'He holds up one coin and studies it as if there were nothing else in the world.',
    more: 'The Page is the learner, and Pentacles are Earth. He starts small and means it: a course, a first job, a habit.',
    symbols: [
      { name: 'the coin he is studying', at: [[0.58, 0.1, 0.21, 0.14]], why: 'One thing at a time. He holds it lightly, to learn from it.' },
      { name: 'the ploughed field', at: [[0.5, 0.77, 0.47, 0.11]], why: 'The ground is ready, and nothing has come up yet. There is work to do.' },
      { name: 'the little wood', at: [[0.02, 0.66, 0.27, 0.12]], why: 'Those trees began small too. Good things take years.' },
    ],
    reading: { q: 'I’ve signed up for an evening course. Is it worth it?', right: 'Yes. Turn up, do the work, and it will grow into something.', wrong: ['Only if it makes you rich by Monday.', 'No, you know it all already.'], why: 'The Page of Pentacles is the good student: a small and practical start.' },
  },
  'pentacles-12': {
    line: 'His horse is standing still, and he is in no hurry.',
    more: 'The Knight is meant to be on the move, but Pentacles are Earth. He moves slowly, does what he said he would do, and gets there.',
    symbols: [
      { name: 'the still black horse', at: [[0.5, 0.33, 0.48, 0.24]], why: 'It is the only horse of the four with all its feet on the ground. It can pull all day.' },
      { name: 'the coin in his hand', at: [[0.56, 0.19, 0.21, 0.14]], why: 'He keeps his eyes on what he is working for.' },
      { name: 'the ploughed land', at: [[0.02, 0.77, 0.45, 0.12], [0.66, 0.76, 0.32, 0.12]], why: 'Row after row after row. He did that, and tomorrow he will do some more.' },
    ],
    reading: { q: 'They’re kind, but never exciting. Should I be worried?', right: 'They are steady, and they keep their word. That is worth a lot.', wrong: ['They will run off with a stranger.', 'They are planning a daring raid.'], why: 'The Knight of Pentacles is reliable: slow, hard-working and true.' },
  },
  'pentacles-13': {
    line: 'She sits in a garden with a coin in her lap, and holds it like a child.',
    more: 'The Queen knows her suit from the inside, and Pentacles are Earth. She looks after people in ways that you can touch: food, money, a bed made up.',
    symbols: [
      { name: 'the coin in her lap', at: [[0.19, 0.37, 0.26, 0.15]], why: 'She does not grip it or show it off. She takes care of it.' },
      { name: 'the roses overhead', at: [[0.02, 0.02, 0.95, 0.09]], why: 'Things grow well around her, because she gives them time.' },
      { name: 'the rabbit', at: [[0.78, 0.76, 0.19, 0.16]], why: 'A shy, wild thing that feels safe near her. It also stands for plenty.' },
    ],
    reading: { q: 'I look after everybody. What about me?', right: 'You are good at care. Put yourself on the list as well.', wrong: ['Stop caring about anyone at all.', 'Work harder, and sleep less.'], why: 'The Queen of Pentacles is practical care, and that includes her own.' },
  },
  'pentacles-14': {
    line: 'He sits among his vines with a coin on his knee, and has nothing left to prove.',
    more: 'The King uses his suit out in the world, and Pentacles are Earth. He built something that lasts, and other people can live on it.',
    symbols: [
      { name: 'the bulls on his throne', at: [[0.16, 0.15, 0.18, 0.15], [0.66, 0.15, 0.17, 0.15]], why: 'The bull is Taurus: strong, patient and fond of comfort.' },
      { name: 'the castle', at: [[0.82, 0.2, 0.16, 0.29]], why: 'He built it, or he looks after it. It will still be there tomorrow.' },
      { name: 'his golden coin', at: [[0.56, 0.42, 0.23, 0.14]], why: 'His hand rests on it, quite relaxed. He is rich, and he is not afraid of losing it.' },
    ],
    reading: { q: 'Who could give me good advice about money?', right: 'Someone who built it up slowly, and is generous with what they know.', wrong: ['Someone with a secret and a deadline.', 'Someone who has never paid a bill.'], why: 'The King of Pentacles is success made solid, and shared.' },
  },
};

/** What is said of someone, from the vague to the plain. Only the last one looks at the picture, and none gives away the rank. */
export const CLUES: Record<string, [string, string, string]> = {
  'wands-11': ['Has a brand new idea, and has to tell you right now.', 'Loves to begin. Has not finished anything yet.', 'A feather in the hat, and eyes on a budding staff.'],
  'wands-12': ['Left already, while you were still packing.', 'Loves the adventure, and gets bored the day it is over.', 'A rearing horse, and plumes like flames.'],
  'wands-13': ['Comes into a room, and people sit up and smile.', 'Warm, sure, and nobody’s pet.', 'A sunflower in one hand, and a black cat in front.'],
  'wands-14': ['Can see where this will be in ten years, and gets you to come along.', 'Starts up something bold, and leads it.', 'Leans forward on the throne, with a salamander close by.'],
  'cups-11': ['Is easily moved, and not ashamed of it.', 'Brings you a small, kind message, or a strange dream.', 'A fish is looking out of the cup.'],
  'cups-12': ['Turns up with flowers and a beautiful speech.', 'Follows the heart, and may forget the rent.', 'Wings on the helmet, and a slow white horse.'],
  'cups-13': ['Knows how you feel before you have said it.', 'Takes in everyone’s sorrows, and must take care not to drown in them.', 'Looks into a cup with a lid on, beside the sea.'],
  'cups-14': ['Stays calm when everyone else is in tears.', 'Feels all of it, and is not ruled by it.', 'A stone throne that floats on a rough sea.'],
  'swords-11': ['Asks why, and then asks why again.', 'Notices everything, and is still learning what to do about it.', 'Windblown hair, and a sword held in both hands.'],
  'swords-12': ['Has decided, and will not hear another word.', 'Says the sharp thing first, and thinks about it later.', 'Full gallop into the wind, with a sword in the air.'],
  'swords-13': ['Says little, and misses nothing.', 'Has known sorrow, and will tell you the truth.', 'Seen from the side, with one hand held out and the sword quite straight.'],
  'swords-14': ['Hears both sides, and then rules on it.', 'Goes by the facts, whoever is asking.', 'Looks you right in the eye, sword in hand.'],
  'pentacles-11': ['Reads the whole manual, and takes notes.', 'Starts small, and means to get it right.', 'Holds up one coin in a green field, and studies it.'],
  'pentacles-12': ['Does what was promised, on the day it was promised.', 'Is slow, and never gives up.', 'A heavy black horse, standing quite still.'],
  'pentacles-13': ['Has put the kettle on already, and found you a blanket.', 'Looks after the home and the money, and makes it look easy.', 'A coin held in the lap, under an arch of roses.'],
  'pentacles-14': ['Built it up over many years, and is generous with it now.', 'Knows what things are worth, and pays for the whole table.', 'A robe covered in grapes, and a castle behind.'],
};

export const COURT_APART: { pair: [string, string]; says: [string, string]; why: string }[] = [
  { pair: ['wands-11', 'wands-12'], says: ['I’ve had an idea! What do you think?', 'No time to think. Are you coming?'], why: 'The Page has just caught the spark. The Knight is already riding off with it.' },
  { pair: ['wands-13', 'wands-14'], says: ['Come and sit by me. You’ll be brilliant.', 'That’s where we’re going. Follow me.'], why: 'The Queen warms the people near her. The King points them at something and leads.' },
  { pair: ['wands-12', 'wands-14'], says: ['I’m off! I’ll work it out on the way.', 'I know the way, and I’m taking everyone with me.'], why: 'Both are bold. The Knight rides alone and fast, and the King has people to lead.' },
  { pair: ['cups-11', 'cups-12'], says: ['Oh! Hello, little fish.', 'I’ve come a long way to give you this.'], why: 'The Page is surprised by a feeling. The Knight rides out to declare one.' },
  { pair: ['cups-13', 'cups-14'], says: ['I can feel how much it hurts.', 'It’s a storm. We will sit through it.'], why: 'The Queen feels it with you. The King keeps steady while you feel it.' },
  { pair: ['cups-12', 'cups-14'], says: ['My heart says yes, so here I am!', 'I feel it too. Let’s not rush.'], why: 'The Knight goes where the feeling takes him. The King has the feeling and stays put.' },
  { pair: ['swords-11', 'swords-12'], says: ['Wait. What did you mean by that?', 'I’ve heard enough. Charge!'], why: 'The Page is still asking questions. The Knight has stopped asking.' },
  { pair: ['swords-13', 'swords-14'], says: ['I’ll tell you honestly what I see.', 'I have heard you both. This is my decision.'], why: 'The Queen sees the truth and says it. The King makes a ruling out of it.' },
  { pair: ['swords-12', 'swords-14'], says: ['I’m right, so get out of the way!', 'First, the facts. Then I’ll decide.'], why: 'Both are sharp. The Knight strikes at once, and the King hears the case.' },
  { pair: ['pentacles-11', 'pentacles-12'], says: ['So this is how it works. I’m learning.', 'Same as yesterday, and same again tomorrow.'], why: 'The Page is new to the work. The Knight has done it every day for years.' },
  { pair: ['pentacles-13', 'pentacles-14'], says: ['Have you eaten? Sit down.', 'It’s all paid for. My door is open.'], why: 'The Queen looks after you with her own hands. The King provides the house.' },
  { pair: ['pentacles-12', 'pentacles-14'], says: ['One more row, and then I’ll stop.', 'All this began with one row.'], why: 'The Knight is still at work. The King sits in what the work became.' },
];

export const COURT_STEPS: Step[] = [
  { t: 'teach', title: 'Sixteen people', text: 'You know the forty numbered cards. The court is different: these cards are people. Each suit has a family of four, a Page, a Knight, a Queen and a King.', art: ['wands-11', 'cups-12', 'swords-13', 'pentacles-14'] },
  { t: 'teach', title: 'Page and Knight', text: 'The Page is learning: curious, new, and often bringing news. The Knight is on the move: all action, and sometimes too much of it.', art: ['cups-11', 'cups-12'] },
  { t: 'ask', ask: 'Who has only just begun, and wants to know everything?', opts: [{ label: 'The Page' }, { label: 'The Knight' }, { label: 'The Queen' }, { label: 'The King' }], why: 'The Page is the learner of the family.' },
  { t: 'ask', ask: 'Three of the Knights are moving. What do Knights do with their suit?', opts: [{ label: 'Rush off with it' }, { label: 'Study it quietly' }, { label: 'Make laws about it' }], why: 'A Knight takes the energy of the suit and rides. Only one of them stands still, and you will meet him.' },
  { t: 'teach', title: 'Queen and King', text: 'The Queen knows the suit from the inside, and cares for people with it. The King uses it out in the world: he decides, he leads, and he answers for it.', art: ['swords-13', 'swords-14'] },
  { t: 'pairs', ask: 'Match each rank to what it does', pairs: [['wands-11', 'Learns it'], ['wands-12', 'Chases it'], ['wands-13', 'Knows it within'], ['wands-14', 'Leads with it']], why: 'Learn, chase, know, lead. Then add the suit.' },
  { t: 'teach', title: 'Rank and suit together', text: 'Put the two together. Cups are feeling, and a King leads, so the King of Cups is someone who can lead with feeling and stay steady.', art: ['cups-14'], els: ['Water'] },
  { t: 'ask', ask: 'Swords are the mind. Which one is a mind in a great hurry?', opts: [{ label: 'Knight of Swords' }, { label: 'Queen of Swords' }, { label: 'King of Swords' }, { label: 'Page of Cups' }], why: 'A Knight rushes, and Swords are the mind.' },
  { t: 'ask', ask: 'Pentacles are home, work and money. Who cares for people with them?', opts: [{ label: 'Queen of Pentacles' }, { label: 'Knight of Pentacles' }, { label: 'Queen of Swords' }, { label: 'Page of Wands' }], why: 'A Queen cares for people with her suit, and Pentacles are home and bread.' },
  { t: 'teach', title: 'Who is it, then?', text: 'It may be someone you know. It may be a side of you. Or it may be advice: be like this for a while. See which one fits the question.', art: ['wands-13', 'cups-13', 'pentacles-13'] },
  { t: 'ask', ask: 'You draw a King. Must it be a man, and an older one?', opts: [{ label: 'No. Anyone can act like a King' }, { label: 'Yes. A King is always an older man' }, { label: 'Yes, but only in Swords' }], why: 'The rank is a way of acting. A young woman who leads well can be a King, and an old man who has just taken up the piano can be a Page.' },
];

const COURT_SAY: Record<string, string> = {
  'wands-11': 'Someone new and eager, bursting with ideas', 'wands-12': 'Someone bold, who rushes ahead', 'wands-13': 'Someone warm and sure, who lifts the others', 'wands-14': 'Someone with a vision, who leads the way',
  'cups-11': 'Someone tender, with a small kind message', 'cups-12': 'Someone charming, who follows the heart', 'cups-13': 'Someone who feels what the others feel', 'cups-14': 'Someone calm while others are upset',
  'swords-11': 'Someone curious, who asks awkward questions', 'swords-12': 'Someone sharp, who charges in to win', 'swords-13': 'Someone clear and honest, who misses nothing', 'swords-14': 'Someone fair, who weighs it up and decides',
  'pentacles-11': 'Someone careful, still learning the job', 'pentacles-12': 'Someone steady, who will not be hurried', 'pentacles-13': 'Someone practical, who looks after everyone', 'pentacles-14': 'Someone solid, who built this and pays for it',
};
export const COURT_READING: Reading = {
  q: '“There are five of us in this team, and we can’t agree on anything.”',
  intro: 'Five cards, and all of them are people. Work out who is sitting at that table, and what each of them needs.',
  places: ['Who pushes', 'Who digs in', 'Who is quiet', 'Who is hurt', 'Who can help'],
  sets: [
    { cards: ['wands-12', 'pentacles-12', 'swords-13', 'cups-11', 'cups-14'], together: 'One races ahead, and one will not be hurried. One sees it all and says little, and a gentle one is hurt. Let the calm one lead the talk.', wrong: ['All five agree already. Give them a prize, and send them home.', 'The gentle one is the trouble. Take the fast one’s side, and vote tonight.'] },
    { cards: ['swords-12', 'pentacles-14', 'pentacles-11', 'cups-13', 'swords-14'], together: 'One wants to win, and the one who built it will not budge. The learner is afraid to speak, and the kind one is worn out. Let someone fair hear them all.', wrong: ['Everyone is new here. Nobody has built anything, so start again.', 'The learner has taken over. The others only want to dance.'] },
    { cards: ['wands-14', 'swords-14', 'cups-11', 'pentacles-13', 'wands-13'], together: 'One has a grand plan, and one wants proof. The gentle one has an idea that nobody heard, and the one who looks after them all needs thanks. Warmth will bring them round.', wrong: ['Two lovers and three rivals. It ends with a wedding.', 'No one has a plan, and no one minds. Leave them to sleep.'] },
    { cards: ['cups-12', 'swords-13', 'pentacles-12', 'wands-11', 'pentacles-13'], together: 'One is chasing a dream, and one keeps saying what is wrong with it. The steady one just gets on, and the eager one feels squashed. Feed them, and make a simple plan.', wrong: ['One of them is a thief. Lock the door, and trust nobody.', 'The steady one is about to run off. The rest are bored with winning.'] },
  ],
  end: 'You looked at five difficult people and saw what each one needed. With the court, you can now read a whole deck.',
  say: COURT_SAY,
};
