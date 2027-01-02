// The first room: Hermes and Thoth, who share the temple. The stories are told as they stand in Budge and in the Homeric Hymn; the
// gods are spoken of, and never speak. In the last lesson every question has to make sense alone, as it is also asked later on.
import { ask, shuffle, type Ex, type Lesson, type Rng } from './kit';
import { from, type From } from './sources';

/** A question in words, with no picture above it. */
const q = (r: Rng, asks: string, right: string, wrong: string[], why: string, quote?: string): Ex => ask(asks, right, wrong, why, r, { art: { none: true }, ...(quote ? { quote } : {}) });
/** Something new, told at the gate. */
const tell = (title: string, text: string, f: From): Ex => ({ t: 'teach', title, text, from: f, still: 'gate' });

const scribe = from('ancient', 'scribe')('Egyptian texts and pictures show this of Thoth, as Budge describes them; the texts are thousands of years old.');
const weighed = from('ancient', 'dead')('The weighing is painted in Egyptian copies of the Book of the Dead, such as the one made for a scribe named Ani.');
const horus = from('ancient', 31)('This story was carved on an Egyptian stone in the fourth century BCE; we tell it from Budge’s translation, and shorten it.');
const hymn = from('ancient', 'hymns')('This is told in the Homeric Hymn to Hermes, an ancient Greek poem; we tell it from Andrew Lang’s translation, and shorten it.');
const wand: From = { ...from('ancient', 26)('The herald’s staff belongs to ancient Greek myth and art; in the old poem Apollo promises Hermes a golden wand.'), more: 'hymns' };
const greeks = from('ancient', 2)('Greeks in Egypt named Thoth with their own Hermes in the centuries before our era; the link we draw between writing and messages is a simple one of our own.');
const title = from('ancient', 2)('The title “thrice great” is known from a record made in Egypt in 172 BCE, and it may go back to an Egyptian title of Thoth.');
const books = from('ancient', 2)('Scholars date most of these books to the first centuries of our era, and think that many unknown writers made them.');
const tablet = from('later', 4)('The Tablet was long said to be by Hermes, but its first known copies come from the late 8th or early 9th century.');
const vault = { ...from('later', 4)('The tale of the find is told in several ways; in an English book of 1597 the Tablet lies between his hands, in a dark vault.'), more: 'mirror' as const };
const copies: From = { ...from('later', 3)('The oldest known copies are in Arabic, from the late 8th or early 9th century; an earlier Greek or Syriac source is argued for, not proven.'), more: 4 };
const line: From = { ...from('later', 4)('These are the words of an English book of 1597, in today’s spelling; the Latin says the same. The oldest Arabic copies say that each comes from the other.'), more: 'mirror' };
const roman: From = { ...from('ancient', 'mercury')('Romans matched their own god Mercury with the Greek Hermes, and both are shown with the herald’s staff.'), more: 26 };
const planet = from('ancient', 'planet')('The Romans named the planet after Mercury, their quick messenger god, because it moves so fast.');
const metal = from('later', 'element')('In the Middle Ages alchemists matched each metal with a planet, and quicksilver with the quickest; the English name of the metal comes from the planet.');
const order: From = { ...from('modern', 18)('The Golden Dawn began in London in 1888 and taught the tarot to its members; Aleister Crowley, who had been a member, gave the Magician to Mercury as well.'), more: 'magician' };
const deck = from('modern', 25)('A. E. Waite asked Pamela Colman Smith for these pictures in 1909, and both of them belonged to the Golden Dawn.');
const hands = from('modern', 'magician')('This is what the card of 1909 shows; older Magician cards were drawn in other ways.');
const reading: From = { ...from('modern', 'waite')('Waite’s words are that the sign “shows the descent of grace, virtue and light”. We read them in a printing of 1918 by another publisher.'), more: 'magician' };
const recall: From = { era: 'ours', note: 'Using the picture to remember the Tablet’s line is our own idea. We cannot prove that it was meant that way.' };
const lake: From = { era: 'ours', note: 'The lake is our own picture, to make an old line easier to see. It is not in the Tablet.' };
const learn: From = { era: 'ours', note: 'This is our own plain way to use the line; readers have understood it in many ways.' };

const ABOVE = 'That which is beneath is like that which is above';

export const H1: Lesson[] = [
  { id: 'h1-1', title: 'Thoth, who knows the words', kind: 'lesson', about: 'The Egyptian god of writing, the scale he stands beside, and a child brought back to life.', lights: 'Thoth, at the gate', pic: { still: 'gate' }, build: (r) => [
    tell('Two gods at the gate', 'Two gods share this temple. One comes from Egypt and one from Greece. The first is Thoth, the Egyptian god of writing.', scribe),
    q(r, 'Where does Thoth come from?', 'Egypt', ['Greece', 'Rome', 'Persia'], 'Thoth is Egyptian. The other god of this temple is the Greek one.'),
    tell('The head of an ibis', 'Egyptians often drew Thoth with a human body and the head of an ibis. An ibis is a wading bird with a long, curved beak.', scribe),
    q(r, 'Which bird’s head does Thoth have?', 'An ibis', ['A falcon', 'An owl', 'A swan'], 'Look for the long, curved beak. That is how you can tell Thoth in Egyptian pictures.'),
    tell('Writing and reckoning', 'Egyptians said that Thoth invented writing. They said he gave them numbers as well, and set the paths of the Sun, the Moon and the stars.', scribe),
    q(r, 'What did Egyptians say Thoth invented?', 'Writing', ['The wheel', 'The plough', 'Glass'], 'Writing and numbers were both his. He was the god of everything you can set down and count.'),
    tell('The weighing of the heart', 'Egyptians believed that after death your heart was laid on a scale. In the other pan lay a feather, which stood for truth. A good heart balanced with the feather.', weighed),
    q(r, 'What was the heart weighed against?', 'A feather', ['A gold coin', 'A stone', 'A lamp'], 'The feather stood for truth. A bad heart did not balance.'),
    tell('The one who writes it down', 'Thoth stood by the scale and wrote down the result. He was called the scribe of the gods. A scribe is someone whose work is writing.', weighed),
    q(r, 'What did Thoth do at the weighing?', 'He wrote down the result', ['He took the heart away', 'He chose the feather', 'He held up the scale'], 'He was the scribe of the gods, so what happened was put in writing.'),
    tell('A child in the reeds', 'Isis hid her baby son Horus in a marsh, among tall reeds, to keep him safe. While she was away a scorpion stung him, and she found him without life. She cried out to the sky.', horus),
    tell('Words of power', 'The boat of the Sun stopped in the sky, and Thoth came down from it. He brought words of power. The poison lost its strength, and the child lived.', horus),
    q(r, 'What brought Horus back to life?', 'Thoth’s words of power', ['Water from the river', 'A ring made of gold', 'A long, deep sleep'], 'For Egyptians, the right words could do things. Thoth knew the words.'),
    q(r, 'Who cried out to the sky for help?', 'Isis, his mother', ['Thoth', 'The scorpion', 'Horus himself'], 'Her cry was so strong that the boat of the Sun stood still.'),
    q(r, 'Which of these would belong to Thoth?', 'A page full of writing', ['A field of ripe corn', 'A fishing net', 'A soldier’s shield'], 'Letters, numbers and records are his.'),
  ] },
  { id: 'h1-2', title: 'Hermes, the messenger', kind: 'lesson', about: 'The quick Greek god with the golden wand, and what he did when he was one day old.', lights: 'Hermes, at the gate', pic: { still: 'gate' }, build: (r) => [
    tell('The messenger', 'The second god is Hermes. He carries messages for the Greek gods, so he is always on the road, and he is very quick.', hymn),
    q(r, 'What is Hermes’ work among the Greek gods?', 'He carries their messages', ['He rules over them', 'He forges their swords', 'He guards the sea'], 'A messenger goes back and forth. Keep that in mind: it is why people link him with words, roads and trade.'),
    tell('The golden wand', 'Hermes carries a golden wand. It is the staff of a herald, someone who brings important news. In pictures, two snakes often wind around it.', wand),
    q(r, 'What does Hermes carry?', 'A golden wand', ['A silver sword', 'A burning torch', 'A heavy shield'], 'The wand showed that he came with a message.'),
    tell('Born at dawn', 'An old Greek poem tells of his first day. He was born at dawn. By midday he was playing music. By evening he had stolen fifty cows.', hymn),
    tell('The tortoise', 'Outside his cave he met a tortoise, and laughed with joy. He killed it, and from its shell he made the first lyre. A lyre is like a small harp that you hold in your arms.', hymn),
    q(r, 'What did Hermes make from the shell?', 'A lyre', ['A drum', 'A bowl', 'A helmet'], 'He stretched seven strings across it, and it sang.'),
    q(r, 'How old was Hermes when he first played the lyre?', 'Less than a day', ['Seven years', 'A year and a day', 'He was a grown god'], 'Born at dawn, playing by midday. He is quick from the very start.'),
    tell('Fifty cows', 'The cows belonged to his brother Apollo. Hermes made them walk backwards, so that their tracks pointed the wrong way. Then he climbed back into his cradle.', hymn),
    q(r, 'Why did Hermes make the cows walk backwards?', 'So their tracks pointed the wrong way', ['So they would not be afraid', 'So they would walk faster', 'So he could count them'], 'Anyone following the tracks would go the wrong way. Hermes is a trickster as well as a messenger.'),
    tell('Peace between brothers', 'Apollo was angry, until Hermes played for him. He loved the music. Hermes gave him the lyre, Apollo let him look after the herds, and the two became friends.', hymn),
    q(r, 'What made peace between the two brothers?', 'The music of the lyre', ['A race between them', 'A bag of gold', 'A long war'], 'Apollo said the song was worth fifty cows.'),
    q(r, 'Who had the lyre in the end?', 'Apollo', ['Hermes', 'The tortoise', 'Nobody'], 'Hermes gave it away, and got a friend for it.'),
    q(r, 'Which of these sounds most like Hermes?', 'Quick, clever and full of tricks', ['Slow, careful and silent', 'Proud, strong and angry'], 'On his first day he made music and stole a herd. Soon after, he made a friend.'),
  ] },
  { id: 'h1-3', title: 'Two become one', kind: 'lesson', about: 'How the Greeks in Egypt came to see Hermes and Thoth as the same god.', lights: 'one name for two gods', pic: { still: 'gate' }, build: (r) => [
    tell('Greeks in Egypt', 'More than two thousand years ago, Greek kings ruled Egypt, and many Greeks lived there. They met Egyptian gods, and looked for their own gods in them.', greeks),
    q(r, 'What did Greeks in Egypt look for in Egyptian gods?', 'Their own gods', ['Gods with no names', 'New kings', 'Gods of the sea'], 'It was a common habit: a new god was understood through one they knew already.'),
    tell('Hermes in Thoth', 'In Thoth they saw their own Hermes. Thoth was the god of writing, and Hermes carried messages. Both of them have to do with words.', greeks),
    q(r, 'In which Egyptian god did the Greeks see Hermes?', 'Thoth', ['Horus', 'Isis', 'Osiris'], 'Greeks in Egypt treated the two as one god. The link between writing and messages is our own way to remember it.'),
    q(r, 'What do Thoth and Hermes have in common?', 'Both have to do with words', ['Both rule the sea', 'Both make thunder', 'Both grow corn'], 'One writes words down, and the other carries them.'),
    tell('One temple', 'In time the two were worshipped as one, in a temple that had been Thoth’s. Greeks called the city around it Hermopolis, the city of Hermes.', greeks),
    q(r, 'What does “Hermopolis” mean?', 'City of Hermes', ['House of the Sun', 'Gate of Egypt', 'Hill of the ibis'], 'Polis is Greek for city. You can hear it in the word metropolis, too.'),
    tell('Thrice great', 'This double god was given a title: thrice great. Thrice means three times. In Greek that is Trismegistus, so he is called Hermes Trismegistus.', title),
    q(r, 'What does “Trismegistus” mean?', 'Three times great', ['Third in line', 'Teacher of three', 'Three gods in one'], 'It is praise, said three times over. It does not mean that there are three of him.'),
    tell('A figure of legend', 'Later, people spoke of Hermes Trismegistus as a wise teacher of long ago. He is a figure of legend. We know of no real person behind the name.', books),
    q(r, 'Who was Hermes Trismegistus?', 'A figure of legend', ['A king of Egypt', 'A Greek general', 'A doctor in Rome'], 'He grew out of two gods, and people told of him as if he had lived.'),
    tell('Many books', 'A great many old books were said to be his. Many people wrote them, and their names are lost. The books are called the Hermetica, and the word Hermetic comes from Hermes too.', books),
    q(r, 'Who really wrote the books of Hermes?', 'Many writers, whose names are lost', ['One priest, in one night', 'Apollo, with his brother', 'Nobody: there are no such books'], 'They put the name of Hermes on their work, not their own.'),
    q(r, 'Where does the word “Hermetic” come from?', 'The name Hermes', ['A Latin word for gold', 'The word for heat', 'A town in Greece'], 'Hermetic means to do with Hermes. So does the name of this course.'),
  ] },
  { id: 'h1-4', title: 'The Emerald Tablet', kind: 'lesson', about: 'A very short text with a very famous line, and what we do and do not know about it.', lights: 'one line from the Tablet', pic: { still: 'gate' }, build: (r) => [
    tell('A very short text', 'One of the most famous texts said to be by Hermes is the Emerald Tablet. It is so short that it fits on one page.', tablet),
    q(r, 'Who was said to have written the Emerald Tablet?', 'Hermes', ['Aristotle', 'Apollo', 'A queen of Egypt'], 'It was said to be his. That is the legend, and no one can show that it is true.'),
    tell('The legend of the find', 'An emerald is a green stone. The story goes that the text was cut into emerald, and found in a dark vault, between the hands of Hermes. No such stone is known today.', vault),
    q(r, 'In the legend, what was the text cut into?', 'A green stone', ['A sheet of lead', 'A temple door', 'A tortoise shell'], 'Emerald is green, and that is where the Tablet gets its name.'),
    tell('How old is it?', 'The oldest copies we know of are in Arabic, from about the year 800. Some scholars argue that there was an older one, in Greek. That has not been proven.', copies),
    q(r, 'In which language are the oldest copies we know of?', 'Arabic', ['Latin', 'English', 'Egyptian'], 'Scholars writing in Arabic kept the text. It was put into Latin later, in the 12th century.'),
    q(r, 'Was there an older copy in Greek?', 'Perhaps, but it is not proven', ['Yes, and it is in a museum', 'No, everyone agrees on that'], 'Some good arguments point that way. Until one is found, we cannot be sure.'),
    tell('Stars in a lake', 'Think of a lake on a calm night. There are stars above you. There are stars below you as well, shining in the water. What is below looks like what is above.', lake),
    q(r, 'In a calm lake at night, what do you see below you?', 'The same stars as above', ['Stars of another colour', 'The bottom of the lake', 'Only the dark'], 'The water gives the sky back. Hold on to this picture for the next step.'),
    tell('The famous line', `An English book of 1597 gives the line like this: “${ABOVE}.” Beneath is another word for below. It is the lake again: below is like above.`, line),
    q(r, 'What does “beneath” mean?', 'Below', ['Behind', 'Beside', 'Before'], 'So the line says that what is below is like what is above.'),
    q(r, 'Which of these lines is from the Emerald Tablet?', ABOVE, ['All that is above will one day fall', 'What is beneath is hidden from what is above'], 'The line says that the two are alike.'),
    tell('From picture to idea', 'Now take it as an idea. If two things are alike, the one near you can teach you about the one far away. You can look down at the lake, and learn about the sky.', learn),
    q(r, 'Which of these uses the Tablet’s line?', 'You study a small thing to understand a great one', ['You keep a secret from everyone you know', 'You climb a hill to get away from the sea'], 'The small thing is near, and the great one is like it.'),
  ] },
  { id: 'h1-5', title: 'His card, the Magician', kind: 'lesson', about: 'Why Hermes is also called Mercury, and how he came to have a card in the tarot.', lights: 'the Magician’s card', pic: { metal: 'quicksilver' }, build: (r) => [
    tell('A Roman god', 'The Romans had a god called Mercury. They saw Hermes in him: the same quick messenger, with the same staff.', roman),
    q(r, 'In which Roman god did people see Hermes?', 'Mercury', ['Mars', 'Jupiter', 'Saturn'], 'Hermes is the Greek god, and Mercury is the Roman one. Each is a quick messenger.'),
    tell('The quickest planet', 'His Roman name was given to the quickest planet. Mercury goes round the Sun faster than any other.', planet),
    { t: 'teach', title: 'A metal that runs', text: 'Much later, a metal that runs like water was named after the planet: mercury, or quicksilver.', mt: 'quicksilver', from: metal },
    q(r, 'What is quicksilver?', 'A metal that runs like water', ['A silver coin', 'A fast planet', 'A kind of glass'], 'Quick once meant alive. The metal moves as if it were.'),
    q(r, 'What do the god, the planet and the metal share?', 'The name Mercury', ['The colour red', 'A temple in London', 'A birthday'], 'All three were thought of as quick.'),
    { t: 'teach', title: 'A card for Mercury', text: 'The Golden Dawn was a society founded in London in 1888. Its members studied old teachings, and the tarot too. They matched the Magician’s card with Mercury.', cards: ['quicksilver'], from: order },
    q(r, 'Which card did the Golden Dawn match with Mercury?', 'The Magician', ['The Tower', 'The Moon', 'The World'], 'That makes the Magician the card of Hermes as well.'),
    q(r, 'What was the Golden Dawn?', 'A society founded in London', ['A temple beside the Nile', 'A ship full of old books', 'A Greek poem about morning'], 'It began in 1888, so this match is modern. It does not come from Egypt or Greece.'),
    { t: 'teach', title: 'Who made this picture', text: 'Pamela Colman Smith drew this card in 1909, for A. E. Waite. Both of them belonged to the Golden Dawn.', cards: ['quicksilver'], from: deck },
    ask('Who drew this card?', 'Pamela Colman Smith', ['Hermes Trismegistus', 'Aristotle', 'A painter in old Egypt'], 'She drew the whole deck, and it is now one of the best known in the world.', r, { art: { card: 'quicksilver' } }),
    { t: 'teach', title: 'One hand up, one hand down', text: 'Look at his hands. One lifts a wand towards the sky. The other points down to the ground.', cards: ['quicksilver'], from: hands },
    q(r, 'How does the Magician hold his hands?', 'One up and one down', ['Both up to the sky', 'Folded in front of him', 'Both behind his back'], 'One hand is for above, and one for below.'),
    { t: 'teach', title: 'Above and below', text: 'Many readers see the Tablet’s line in those hands. Waite wrote that they show light coming down from above. He did not name the Tablet.', cards: ['quicksilver'], from: reading },
    q(r, 'Which old text do many readers see in his hands?', 'The Emerald Tablet', ['The poem about the lyre', 'The Book of the Dead'], 'One hand above and one below, as in the Tablet’s line.'),
    { t: 'teach', title: 'A way to remember', text: 'One hand is above and one is below. We use them to remember the line: what is beneath is like what is above.', cards: ['quicksilver'], from: recall },
    q(r, 'How sure can we be that his hands show the Tablet’s line?', 'It is a common reading, not a fact', ['It is proven by a letter', 'It is printed on the card'], 'It is good to know which things are facts, and which are ways of reading a picture.'),
  ] },
  { id: 'h1-6', title: 'The two gods wake', kind: 'boss', about: 'Everything from this room, shuffled together. Finish it, and the way into the temple is open.', lights: 'both gods, awake', pic: { still: 'gate' }, build: (r) => shuffle([
    r() < .5 ? q(r, 'Who was the Egyptian god of writing?', 'Thoth', ['Hermes', 'Apollo', 'Horus'], 'Thoth was said to have invented writing, and numbers too.') : q(r, 'Which god is shown with the head of an ibis?', 'Thoth', ['Hermes', 'Apollo', 'Horus'], 'The long, curved beak belongs to Thoth of Egypt.'),
    q(r, 'In Egypt, what was a dead person’s heart weighed against?', 'A feather, for truth', ['A coin, for wealth', 'A sword, for courage', 'A loaf, for plenty'], 'A good heart balanced with the feather.'),
    q(r, 'At the weighing of the heart, what was Thoth’s part?', 'To write down the result', ['To carry the heart', 'To guard the door', 'To light the lamps'], 'He was the scribe of the gods.'),
    q(r, 'In the Egyptian story, what saves the child?', 'Thoth’s words of power', ['A drink of cold water', 'The feather of truth', 'The music of a lyre'], 'The poison loses its strength, and Horus lives.', 'A scorpion has stung the child Horus, and he lies without life.'),
    q(r, 'What did Hermes make on the day he was born?', 'A lyre, from a tortoise shell', ['A boat, from tall reeds', 'A crown, from gold', 'A scale, from bronze'], 'He was born at dawn, and was playing it by midday.'),
    q(r, 'Hermes stole Apollo’s cows. How did they make peace?', 'Hermes played him the lyre', ['Hermes beat him in a race', 'Apollo stole them back', 'Their father hid the cows'], 'Apollo loved the music, and the brothers became friends.'),
    q(r, 'Where did people begin to see Hermes and Thoth as one god?', 'In Egypt', ['In London', 'In Persia', 'In Rome'], 'Greeks who lived in Egypt saw their own Hermes in Thoth.'),
    q(r, 'Hermes was called “Trismegistus”. What does it mean?', 'Three times great', ['Born three times', 'Keeper of three keys', 'Third son of Apollo'], 'It is a title of praise, from Egypt and Greece together.'),
    q(r, 'How old are the oldest known copies of the Emerald Tablet?', 'From about the year 800', ['From about the year 1900', 'As old as the pyramids'], 'They are in Arabic. An older Greek one is argued for, but not proven.'),
    q(r, 'What does the Emerald Tablet say about above and below?', 'Each is like the other', ['Each is the other’s enemy', 'Above is good and below is bad', 'Nobody can know either one'], `“${ABOVE}.”`),
    q(r, 'In which Roman god did people see Hermes?', 'Mercury', ['Jupiter', 'Mars', 'Neptune'], 'Both are quick messengers with the same staff. A planet and a liquid metal share the name Mercury.'),
    q(r, 'Which card did the Golden Dawn match with Mercury?', 'The Magician', ['The Empress', 'The Sun', 'Death'], 'The Golden Dawn made that match, more than a hundred years ago.', 'In a picture of 1909, one hand lifts a wand to the sky, and the other points to the ground.'),
  ], r) },
];
