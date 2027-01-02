// The second room: the seven principles of The Kybalion. Each lesson says what the book says, as the book's saying, and gives it an
// everyday picture. Only principles already met are offered as answers, and in the last lesson every question makes sense alone.
import { KEY, KEYS, type Key } from './keys';
import { ask, mix, shuffle, type Ex, type Lesson, type Opt, type Rng } from './kit';
import { from, type From } from './sources';

const q = (r: Rng, asks: string, right: string, wrong: string[], why: string, ky?: Key, quote?: string): Ex => ask(asks, right, wrong, why, r, { art: { none: true }, ...(ky ? { ky } : {}), ...(quote ? { quote } : {}) });
const tell = (title: string, text: string, key: Key | 'all', f: From): Ex => ({ t: 'teach', title, text, key, from: f });
const pick = <T>(a: readonly T[], r: Rng): T => a[Math.floor(r() * a.length)];
const name = (k: Key): Opt => ({ label: KEY[k].name, ky: k });

/** For each scene, in the order of KEY: the principles it could not also be taken for. Only these are offered beside it. A tide has
 *  two ends, a cause and a movement of its own, for example, and a hand on a bell receives. */
export const CLEAR: Record<Key, Key[][]> = {
  mentalism: [['vibration', 'polarity', 'rhythm', 'gender'], ['vibration', 'polarity', 'rhythm', 'gender'], ['vibration', 'polarity', 'gender']],
  correspondence: [['mentalism', 'vibration', 'rhythm', 'cause', 'gender'], ['mentalism', 'vibration', 'rhythm', 'cause', 'gender'], ['mentalism', 'vibration', 'rhythm', 'cause', 'gender']],
  vibration: [['mentalism', 'correspondence', 'polarity', 'gender'], ['mentalism', 'correspondence', 'polarity', 'gender'], ['mentalism', 'correspondence', 'polarity']],
  polarity: [['mentalism', 'correspondence', 'cause'], ['mentalism', 'correspondence'], ['mentalism', 'correspondence', 'cause']],
  rhythm: [['mentalism', 'correspondence'], ['mentalism', 'correspondence'], ['mentalism', 'correspondence', 'gender']],
  cause: [['mentalism', 'correspondence', 'polarity', 'rhythm'], ['mentalism', 'correspondence', 'polarity', 'rhythm'], ['mentalism', 'correspondence', 'polarity', 'rhythm']],
  gender: [['mentalism', 'correspondence', 'vibration', 'rhythm'], ['mentalism', 'correspondence', 'vibration', 'rhythm'], ['mentalism', 'correspondence', 'vibration', 'rhythm']],
};
const clear = (k: Key, i: number, met: Key[]) => CLEAR[k][i].filter((x) => met.includes(x));
/** The scenes of a principle that leave at least two others to choose from. */
const scenes = (k: Key, met: Key[], not?: string) => KEY[k].scenes.flatMap((s, i) => (s !== not && clear(k, i, met).length > 1 ? [i] : []));
export const makeK = {
  /** A scene: which principle fits it best? */
  scene: (r: Rng, k: Key, met: Key[] = KEYS, not?: string): Ex => { const i = pick(scenes(k, met, not), r); return { t: 'choice', ask: 'Which of the seven principles fits best?', quote: KEY[k].scenes[i], ...mix(name(k), shuffle(clear(k, i, met), r).slice(0, 3).map(name), r), why: `${KEY[k].name}: ${KEY[k].does[0].toLowerCase()}${KEY[k].does.slice(1)}.${k === 'mentalism' ? ' Here the thought came first.' : ''}`, ky: k, art: { none: true } }; },
  /** What it says, in a few plain words. */
  says: (r: Rng, k: Key, met: Key[] = KEYS): Ex => q(r, `What does the principle of ${KEY[k].name} say?`, KEY[k].does, shuffle(met.filter((x) => x !== k), r).slice(0, 3).map((x) => KEY[x].does), `The book’s own line begins: “${KEY[k].says.split(';')[0].replace(/\.$/, '')}.”`, k),
  /** Its drawing. */
  drawn: (r: Rng, k: Key): Ex => ({ t: 'choice', ask: 'Which principle is this the sign of?', ...mix({ label: KEY[k].name }, shuffle(KEYS.filter((x) => x !== k), r).slice(0, 3).map((x) => ({ label: KEY[x].name })), r), why: DRAWN[k], ky: k, art: { key: k } }),
  pairs: (r: Rng): Ex => { const four = shuffle(KEYS, r).slice(0, 4); return { t: 'pairs', by: 'name', ask: 'Match each principle to what it says', pairs: four.map((el) => ({ el, r: KEY[el].does })), why: `${four.map((k) => `${KEY[k].name}: ${KEY[k].does[0].toLowerCase()}${KEY[k].does.slice(1)}`).join('; ')}.` }; },
};
/** What each drawing shows. */
const DRAWN: Record<Key, string> = {
  mentalism: 'The eye stands for the mind, with one thought in it.', correspondence: 'Two triangles, one above and one below, each like the other.', vibration: 'Ripples run out from a drop: nothing is ever quite still.', polarity: 'One bar with two ends, and steps between them.',
  rhythm: 'A pendulum swings out, and it swings back.', cause: 'Each stone is pushed by the one before it.', gender: 'The flame gives light, and the bowl holds it. Both are needed.',
};

const note = from('modern', 5);
const line = note('This line and its meaning come from The Kybalion, a book of 1908. It is the book’s teaching, and not a law of science.');
const book: From = { ...note('The Kybalion came out in 1908, signed “Three Initiates”; it is generally thought to be the work of William Walker Atkinson.'), more: 6 };
const age: From = { ...from('modern', 7)('Nicholas Chapel argues that the book’s ideas belong mostly to New Thought, a movement of its own time, and not to the old Hermetic texts.'), more: 6 };
const seven: From = { ...note('The seven come together as a set in The Kybalion, a book of 1908; some of the ideas in it are far older, and some are not.'), more: 7 };
const everyday = from('ours', 5)('The principle is from The Kybalion, a book of 1908; this everyday picture of it is our own.');
const tides = note('The Kybalion uses the tides as an example itself.');
const own = note('The Kybalion, a book of 1908, says this itself; we only put it in simpler words.');
const heat = note('The Kybalion, a book of 1908, counts heat as a kind of vibration; that warmth is the movement of tiny parts is also what science says today.');
const older = from('later', 4)('The Tablet’s oldest known copies are from about the year 800; The Kybalion’s line is close to it, but is worded in its own way.');
const gender = note('The names of the two sides are those of The Kybalion, a book of 1908; giving and receiving are our own simpler words for them.');
const wider = note('The Kybalion, a book of 1908, says that its meaning is wide, and that everything has both sides; giving and receiving are our words.');

/** The three that close a lesson: what it says, a scene of it, and one of an earlier principle. `used` is a scene already shown. */
const close = (r: Rng, k: Key, used?: string): Ex[] => { const met = KEYS.slice(0, KEYS.indexOf(k) + 1), back = met.filter((x) => x !== k && scenes(x, met).length > 0); return [makeK.says(r, k, met), ...shuffle([makeK.scene(r, k, met, used), makeK.scene(r, pick(back, r), met)], r)]; };

export const H2: Lesson[] = [
  { id: 'h2-1', title: 'Seven keys', kind: 'lesson', about: 'Seven ideas about how things move, the book they come from, and the first of them: Mentalism.', lights: 'the key of Mentalism', pic: { key: 'mentalism' }, build: (r) => [
    tell('Seven keys', 'This hall holds seven ideas about how things move and change. They are called principles. A principle is a simple rule that fits many things. Think of each one as a key.', 'all', seven),
    q(r, 'What is a principle?', 'A simple rule that fits many things', ['A secret that must be kept', 'A person who rules a land', 'A prayer said at dawn'], 'One key, many doors: that is why a principle is useful.'),
    tell('The book they come from', 'All seven come together in one book: The Kybalion, from 1908. The writer did not give a real name. The book is signed “Three Initiates”.', 'all', book),
    q(r, 'When did The Kybalion come out?', 'In 1908', ['In 1597', 'About the year 800', 'In the time of the pyramids'], 'It is a little over a hundred years old.'),
    tell('How old are they?', 'The book says that its teaching is from ancient Egypt. Scholars who have studied it find a modern book, with the ideas of its own time. It can still be useful, and we use it here.', 'all', age),
    q(r, 'What do scholars find when they study The Kybalion?', 'A modern book', ['A book older than Egypt', 'A copy of the Emerald Tablet', 'A book by Thoth himself'], 'The book says one thing about its age, and the scholars say another. It is good to know both.'),
    tell('Mentalism', `The first key says: “${KEY.mentalism.says}” Mental means to do with the mind. The book says that the whole world is held in one great mind. So everything begins in mind.`, 'mentalism', line),
    q(r, 'In Mentalism, where is the whole world held?', 'In one great mind', ['On a giant’s shoulders', 'On the back of a turtle', 'In a bowl of fire'], 'That is the book’s own picture. You are free to agree with it or not.', 'mentalism'),
    tell('A drawing before a house', 'The book speaks of the whole world. Here is our own everyday way in: first a thought, then a thing. Someone pictures a house, and then draws it. Only then is it built.', 'mentalism', everyday),
    q(r, 'What is a house before it is built?', 'A thought, and then a drawing', ['A family, and then a door', 'A roof, and then a wall', 'Nothing at all'], 'The thought came first, and the house came last.', 'mentalism'),
    q(r, 'What came first here?', 'The thought of the cake', ['The eggs', 'The oven', 'The first slice'], 'The cake was in the baker’s mind before it was on the table.', 'mentalism', KEY.mentalism.scenes[0]),
    q(r, 'Which of these shows Mentalism?', 'You plan a trip, and then you go', ['A stone rolls down a hill', 'Ice melts in the sun', 'The Moon pulls at the sea'], 'The plan is the thought, and the trip is the thing.', 'mentalism'),
    q(r, 'What does the principle of Mentalism say?', KEY.mentalism.does, ['Everything begins in fire', 'Everything begins in water', 'Everything begins by luck'], 'The book’s own line begins: “THE ALL is MIND.”', 'mentalism'),
  ] },
  { id: 'h2-2', title: 'Correspondence', kind: 'lesson', about: 'Why a map can tell you about a land, and a leaf can look like a river.', lights: 'the key of Correspondence', pic: { key: 'correspondence' }, build: (r) => [
    tell('Correspondence', `The second key says: “${KEY.correspondence.says}” Two things correspond when they match. The book finds the same patterns, great and small, at every level. So small things can mirror great ones.`, 'correspondence', line),
    q(r, 'What does it mean that two things correspond?', 'They match each other', ['They fight each other', 'They follow each other', 'They hide each other'], 'They match, part for part, the way a face matches its reflection.', 'correspondence'),
    tell('A map and a land', 'A map is small, and the land is great. But the roads and rivers lie in the same places on both. Read the small one, and you can find your way in the great one.', 'correspondence', everyday),
    q(r, 'Why can a small map help you in a great land?', 'Both have the same shape', ['Both are the same size', 'The map is newer', 'Paper is light to carry'], 'What you find on the map, you can find in the land.', 'correspondence'),
    tell('A leaf and a river', 'Hold a leaf up to the light. Its veins branch and branch again. A river does the same with its streams, when you see it from high above.', 'correspondence', everyday),
    q(r, 'What do the veins of a leaf look like?', 'A river with its streams', ['A ring around the Moon', 'A flight of stairs', 'A row of stones'], 'One fits in your hand, and one crosses a country. The pattern is much the same.', 'correspondence'),
    tell('You have met this line before', 'In an old English copy, the Emerald Tablet says: “That which is beneath is like that which is above.” The first half of this key is very close to it. The Tablet is about eleven hundred years older.', 'correspondence', older),
    q(r, 'Which old text has a line very close to this key?', 'The Emerald Tablet', ['The Book of the Dead', 'The poem about Hermes'], 'The book of 1908 took up a much older thought.', 'correspondence'),
    tell('What it is good for', 'The book says that this key helps us to go from what we know to what we do not know. If a thing is too great or too far away, look for something near that is like it.', 'correspondence', own),
    q(r, 'How does this use Correspondence?', 'A small thing shows a great one', ['A cold thing grows warm', 'A thought becomes a thing', 'A loud thing goes quiet'], 'A full storm is too big to see at once. A bowl of water fits on the table.', 'correspondence', 'You want to see how a storm turns, so you stir a bowl of water and watch.'),
    q(r, 'Which of these shows Correspondence?', KEY.correspondence.scenes[0], ['A cup of tea goes cold on the table.', 'A door blows shut in the wind.', 'A dog barks at the postman.'], 'The globe is small and the Earth is great, and they match.', 'correspondence'),
    q(r, 'What does the principle of Correspondence say?', KEY.correspondence.does, [KEY.mentalism.does, 'Great things swallow small ones', 'Small things never last'], 'The book’s own line begins: “As above, so below.”', 'correspondence'),
    q(r, 'Think back to the first key. Which of these shows Mentalism?', KEY.mentalism.scenes[1], [KEY.correspondence.scenes[1], KEY.correspondence.scenes[2]], 'The song was a thought first. The other two show a likeness, and that is Correspondence.', 'mentalism'),
  ] },
  { id: 'h2-3', title: 'Vibration', kind: 'lesson', about: 'A humming string, a warm cup, and why nothing is ever quite still.', lights: 'the key of Vibration', pic: { key: 'vibration' }, build: (r) => [
    tell('Vibration', `The third key says: “${KEY.vibration.says}” To vibrate is to shake very quickly, back and forth. The book means that nothing is ever quite still.`, 'vibration', line),
    q(r, 'What does it mean to vibrate?', 'To shake quickly, back and forth', ['To shine in the dark', 'To fall without a sound', 'To grow a little each day'], 'Often it is too quick or too small to see, but you may feel it or hear it.', 'vibration'),
    tell('A plucked string', 'Pluck a string, and it turns into a blur. It is shaking too fast for you to follow. You hear that shaking as a note. The faster it shakes, the higher the note.', 'vibration', everyday),
    q(r, 'What do you hear when someone plucks a string?', 'The string’s quick shaking', ['The wood growing warm', 'The string getting longer', 'The air standing still'], 'The string shakes the air, and the air reaches your ear.', 'vibration'),
    q(r, 'A string shakes faster. What happens to the note?', 'It gets higher', ['It gets lower', 'It stays the same'], 'Quick shaking makes a high note, and slow shaking a low one.', 'vibration'),
    tell('Warmth is movement', 'Everything is made of parts too small to see, and they are never still. In a hot cup they move more. In a cold one they move less. That movement is what we feel as warmth.', 'vibration', heat),
    q(r, 'What is warmth, if you could look closely enough?', 'Tiny parts moving more', ['Light that got stuck inside', 'Air that has been shut in', 'A liquid that fills things'], 'Science says so too. Rub your hands together, and you can feel movement turn into warmth.', 'vibration'),
    q(r, 'Is a stone on the ground really still?', 'No, its tiniest parts are moving', ['Yes, because it is heavy', 'Yes, until someone kicks it'], 'It looks still because the movement is far too small to see.', 'vibration'),
    tell('Where the book goes further', 'The book says that thoughts and moods vibrate as well, each at its own speed. That is the book’s belief. Science has not shown it.', 'vibration', own),
    q(r, 'Which of these is the book’s belief, and not shown by science?', 'Moods vibrate at their own speed', ['A ringing bell shakes', 'Hot things have faster parts'], 'You can like an idea, and still know what has been shown and what has not.', 'vibration'),
    ...close(r, 'vibration', KEY.vibration.scenes[0]),
  ] },
  { id: 'h2-4', title: 'Polarity', kind: 'lesson', about: 'Why hot and cold are not two things, and where on a thermometer cold begins.', lights: 'the key of Polarity', pic: { key: 'polarity' }, build: (r) => [
    tell('Polarity', `The fourth key says: “${KEY.polarity.says}.” Dual means double. Poles are the two ends of a thing. So opposites are two ends of one scale.`, 'polarity', line),
    q(r, 'What are the poles of a thing?', 'Its two ends', ['Its two colours', 'Its weight and its price', 'Its oldest parts'], 'The Earth has two poles as well, one at each end.', 'polarity'),
    tell('One thermometer', 'Hot and cold feel like two different things. Now look at a thermometer. There is only one line. At one end there is more warmth, and at the other there is less.', 'polarity', own),
    q(r, 'How many scales do you need to measure hot and cold?', 'One', ['Two', 'Three', 'None'], 'One line does for both. They are two ends of the same thing.', 'polarity'),
    tell('Where does cold begin?', 'Look along the line for the place where hot stops and cold begins. You will not find it. There is no such mark. There is only a little warmer, and a little cooler.', 'polarity', own),
    q(r, 'Where on a thermometer does cold begin?', 'Nowhere: there is no such mark', ['Exactly halfway up', 'At the very top', 'One step below hot'], 'Water freezes at a certain point, but even ice can get colder, or less cold.', 'polarity'),
    tell('Other pairs', 'The book says the same of light and dark, and of loud and quiet. It even says it of courage and fear: two ends of one line, with many steps between.', 'polarity', own),
    q(r, 'Which pair is two ends of one scale?', 'Loud and quiet', ['Salt and pepper', 'Hammer and nail', 'Apple and pear'], 'Turn one dial, and you go from quiet to loud. No dial turns an apple into a pear.', 'polarity'),
    tell('What it is good for', 'If two opposites are on one scale, you can move along it, a step at a time. A cold room does not have to become a different room. It only needs more warmth.', 'polarity', everyday),
    q(r, 'You are afraid of deep water. What would this key suggest?', 'Move one small step along the scale', ['Wait until all fear is gone', 'Decide that fear is not real'], 'Courage and fear are on one line, says the book. So a small step counts.', 'polarity'),
    ...close(r, 'polarity', KEY.polarity.scenes[0]),
  ] },
  { id: 'h2-5', title: 'Rhythm', kind: 'lesson', about: 'A pendulum, the tides and your own breath: what goes out comes back.', lights: 'the key of Rhythm', pic: { key: 'rhythm' }, build: (r) => [
    tell('Rhythm', `The fifth key says: “${KEY.rhythm.says}.” Things go out and come back, again and again. What swings one way swings back. That coming and going is a rhythm.`, 'rhythm', line),
    q(r, 'What is a rhythm, in this key?', 'A going out and a coming back', ['A road with no end', 'A sudden stop', 'A song with no words'], 'It goes one way, then the other, and then it starts again.', 'rhythm'),
    tell('The pendulum', 'A pendulum is a weight that hangs and swings. The book says that the swing to the right is as wide as the swing to the left. A wide swing one way brings a wide swing back.', 'rhythm', own),
    q(r, 'A pendulum swings far to the left. What comes next?', 'A wide swing to the right', ['It stays on the left', 'It swings even further left', 'It drops to the floor'], 'What swings one way swings back.', 'rhythm'),
    tell('The tides', 'The sea climbs up the beach, and some hours later it draws back. Then it climbs again. No tide stays in, and no tide stays out.', 'rhythm', tides),
    q(r, 'The tide is very low. What can you expect?', 'It will rise again', ['The sea is drying up', 'It will stay low all year', 'It will sink further every day'], 'Low tide is one end of a swing, not the end of the sea.', 'rhythm'),
    tell('Your own breath', 'You do not have to go to the sea to find a rhythm. Breathe in. Now breathe out. Each one makes room for the other.', 'rhythm', everyday),
    q(r, 'Which of these moves like the tide?', 'Day and night', ['A wall and its paint', 'A box and its lid', 'A chair and a table'], 'Day goes, night comes, and then day is back again.', 'rhythm'),
    tell('Moods have tides too', 'The book says that our moods swing as well. That does not make a hard day easy. But it can help to remember that a low tide is not the end of the sea.', 'rhythm', own),
    q(r, 'What does the book say about our moods?', 'They swing, like tides', ['They never change', 'They are made by the stars', 'They should be hidden'], 'It is an idea to lean on, not a cure. If low days go on and on, talk to someone.', 'rhythm'),
    ...close(r, 'rhythm', KEY.rhythm.scenes[0]),
  ] },
  { id: 'h2-6', title: 'Cause and Effect', kind: 'lesson', about: 'A row of falling stones, and what we really mean when we say “by chance”.', lights: 'the key of Cause and Effect', pic: { key: 'cause' }, build: (r) => [
    tell('Cause and Effect', `The sixth key says: “${KEY.cause.says}.” A cause makes something happen. An effect is what happens. Nothing happens without a cause.`, 'cause', line),
    q(r, 'What is an effect?', 'What happens because of a cause', ['What makes something happen', 'A thing with no reason', 'A trick of the light'], 'First the cause, then the effect.', 'cause'),
    tell('A row of stones', 'Stand some flat stones in a row, close together, and push the first. It pushes the second over, the second pushes the third, and so on to the end.', 'cause', everyday),
    q(r, 'In a falling row, what pushes the third stone over?', 'The second stone', ['The last stone', 'The wind', 'Nothing at all'], 'Each stone gets its push from the one before.', 'cause'),
    q(r, 'The second stone is pushed, and pushes the third. What is it?', 'Both an effect and a cause', ['Only a cause', 'Only an effect', 'Neither of the two'], 'It falls because of the first, and the third falls because of it. Most things are both.', 'cause'),
    tell('What about chance?', 'We say “by chance” when we cannot see why a thing happened. The book says that chance is only a name for a cause we have not seen.', 'cause', own),
    q(r, 'What does the book say that chance is?', 'A cause we have not seen', ['A gift from the gods', 'A thing with no cause', 'A mistake in nature'], 'The dice fall as they do because of how they were thrown. We just cannot follow it.', 'cause'),
    tell('A stone on a mountain', 'A stone comes loose and rolls down a mountain. It seems to happen for no reason. But rain had softened the earth that held it.', 'cause', own),
    q(r, 'A stone rolls down for “no reason”. What does this key ask?', 'What made it come loose?', ['Is it a lucky stone?', 'Who was it meant for?', 'How much is it worth?'], 'Look for the small cause that nobody noticed.', 'cause'),
    ...close(r, 'cause', KEY.cause.scenes[0]),
  ] },
  { id: 'h2-7', title: 'Gender', kind: 'lesson', about: 'The book’s word for two sides that create together, and why a lamp needs its oil.', lights: 'the key of Gender', pic: { key: 'gender' }, build: (r) => [
    tell('Gender', `The seventh key says: “${KEY.gender.says}.” The book calls the two sides masculine and feminine. It says both are in everything, and that together they create. We call them giving and receiving.`, 'gender', gender),
    q(r, 'What does this book mean by Gender?', 'A giving side and a receiving side', ['A rule about clothes', 'A kind of family name', 'A way to count things'], 'Giving and receiving are our words for them. The book says that the two sides create together, and it means something much wider than people.', 'gender'),
    tell('A wider word', 'Today the word is mostly used about people. The book says that its own meaning is much wider, and is not the same as sex. One side gives, one receives, and both are needed. Everyone has both.', 'gender', wider),
    q(r, 'Where does the book find these two sides?', 'In everything', ['Only in animals', 'Only in the sky', 'Only in old stories'], 'And each thing has both sides, the book says. You have both as well.', 'gender'),
    tell('Lamp and oil', 'Oil is poured into a lamp. The oil is given, and the lamp receives it. Oil with no lamp runs away. A lamp with no oil stays dark. Together they can give light.', 'gender', everyday),
    q(r, 'What does a lamp need before it can give light?', 'Oil to receive', ['A darker room', 'A second lamp', 'A louder voice'], 'The lamp receives first, and then it gives. A thing can do both.', 'gender'),
    tell('Seed and soil', 'A seed falls into the soil. The seed gives the start of a plant. The soil receives it, and holds it while it grows. Neither can do it alone.', 'gender', everyday),
    q(r, 'With a seed and soil, which one receives?', 'The soil', ['The seed', 'Neither of them'], 'The soil takes the seed in. That is real work: without it, nothing grows.', 'gender'),
    tell('Speaking and listening', 'When you speak, you give. When you listen, you receive. In a good talk you keep changing places.', 'gender', everyday),
    q(r, 'Which side are you on here?', 'The receiving side', ['The giving side', 'Neither side'], 'Your friend gives the words, and you take them in. In a minute it may be the other way round.', 'gender', 'A friend tells you about their day, and you listen.'),
    q(r, 'Which side is better: giving or receiving?', 'Neither: both are needed', ['Giving', 'Receiving'], 'The book says that neither side can do anything without the other.', 'gender'),
    ...close(r, 'gender', KEY.gender.scenes[2]),
  ] },
  { id: 'h2-8', title: 'The star complete', kind: 'boss', about: 'All seven keys, shuffled together. Finish it, and the whole star is lit.', lights: 'a star with seven points', pic: { still: 'hall' }, build: (r) => { const k = shuffle(KEYS, r), [a, b] = shuffle(KEYS, r), s = k.map((x) => makeK.scene(r, x)); return [
    ...s.slice(0, 3), makeK.says(r, a), s[3], makeK.drawn(r, b), s[4],
    q(r, 'Where do the seven principles come together?', 'In The Kybalion, a book of 1908', ['In the Emerald Tablet', 'In the Egyptian Book of the Dead', 'In a poem about Hermes'], 'The book calls them ancient. Scholars find a modern book, and it can still be useful.'),
    ...s.slice(5), makeK.pairs(r),
  ]; } },
];
