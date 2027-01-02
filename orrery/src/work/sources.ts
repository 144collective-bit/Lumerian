// How old each teaching is, and where that is said. The label is about the claim made, not the age of the subject. The sources
// are those of the numbered list in docs/hermetics-course-plan.md, and a few more named below.

import type { Key } from './keys';

export type Era = 'ancient' | 'later' | 'modern' | 'ours';
/** `src` may be missing only for our own ideas; `more` is a second source the same note leans on. */
export interface From { era: Era; note: string; src?: SourceId; more?: SourceId }
/** Ancient is before about 600, Later from then to 1850, Modern after that. */
export const ERA: Record<Era, string> = { ancient: 'Ancient', later: 'Later', modern: 'Modern', ours: 'Our idea' };

/** The plan's reference numbers, the books of the Library that have none, and four pages on the Magician's card and on the name Mercury. */
export type SourceId = 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 15 | 18 | 19 | 21 | 25 | 26 | 30 | 31 | 33 | 34 | 'hymns' | 'dead' | 'scribe' | 'mirror' | 'magician' | 'waite' | 'mercury' | 'planet' | 'element';
const wiki = (page: string) => `https://en.wikipedia.org/wiki/${page}`;
const gutenberg = (n: number) => `https://www.gutenberg.org/ebooks/${n}`;
export const SOURCES: Record<SourceId, { title: string; url: string }> = {
  2: { title: '“Hermes Trismegistus”, Wikipedia', url: wiki('Hermes_Trismegistus') },
  3: { title: 'Joseph Azize, “The Emerald Tablet in Arabic, Latin, and English”, Literature & Aesthetics', url: 'https://openjournals.library.sydney.edu.au/LA/article/view/21007' },
  4: { title: '“Emerald Tablet”, Wikipedia', url: wiki('Emerald_Tablet') },
  5: { title: 'Three Initiates, The Kybalion (1908), Project Gutenberg', url: 'https://www.gutenberg.org/ebooks/14209' },
  6: { title: 'William Walker Atkinson, The Kybalion: The Definitive Edition, ed. Philip Deslippe (2011)', url: 'https://www.penguinrandomhouse.com/books/530627/the-kybalion-by-william-walker-atkinson/' },
  7: { title: 'Nicholas E. Chapel, “The Kybalion’s New Clothes”, Journal of the Western Mystery Tradition (2013)', url: 'https://ou.academia.edu/NicholasChapel' },
  8: { title: 'Aristotle, On Generation and Corruption and On the Heavens, annotated extracts', url: 'https://web.lemoyne.edu/GIUNTA/ea/ARISTOTLEann.HTML' },
  9: { title: 'Leah DeVun, Prophecy, Alchemy, and the End of Time (2009)', url: 'https://www.jstor.org/stable/10.7312/devu14538' },
  10: { title: '“Alchemy, the Four Elements, and the Tria Prima”, Cabinet, University of Oxford', url: 'https://www.cabinet.ox.ac.uk/node/3388' },
  11: { title: 'Yannis Almirantis, “The Paradox of the Planetary Metals”', url: 'https://www.researchgate.net/publication/228613308_The_Paradox_of_the_Planetary_Metals' },
  12: { title: '“Magnum opus (alchemy)”, Wikipedia', url: wiki('Magnum_opus_(alchemy)') },
  15: { title: 'Pernety, Dictionnaire mytho-hermétique (1758), as listed in “Alchemical symbol”, Wikipedia', url: wiki('Alchemical_symbol') },
  18: { title: '“Hermetic Order of the Golden Dawn”, Wikipedia', url: wiki('Hermetic_Order_of_the_Golden_Dawn') },
  19: { title: 'Matteo Martelli, The Four Books of Pseudo-Democritus', url: 'https://www.routledge.com/products/9781909662285' },
  21: { title: 'Lawrence M. Principe, “Alchemy Restored”, Isis', url: 'https://www.journals.uchicago.edu/doi/10.1086/660139' },
  25: { title: '“Rider-Waite-Smith tarot”, Victoria and Albert Museum', url: 'https://collections.vam.ac.uk/item/O1028236' },
  26: { title: '“Caduceus”, Wikipedia', url: wiki('Caduceus') },
  30: { title: 'The Book of Quinte Essence, ed. F. J. Furnivall', url: gutenberg(17179) },
  31: { title: 'E. A. Wallis Budge, Legends of the Gods (1912)', url: gutenberg(9411) },
  hymns: { title: 'The Homeric Hymns, Andrew Lang', url: gutenberg(16338) },
  33: { title: '“The microcosm: The four humours of Galenic medicine”, Cabinet, University of Oxford', url: 'https://www.cabinet.ox.ac.uk/node/12761' },
  34: { title: '“Rosary of the Philosophers”, Wikipedia', url: wiki('Rosary_of_the_Philosophers') },
  dead: { title: 'The Book of the Dead, E. A. Wallis Budge', url: gutenberg(7145) },
  scribe: { title: 'E. A. Wallis Budge, The Literature of the Ancient Egyptians', url: gutenberg(15932) },
  mirror: { title: 'The Mirror of Alchimy (1597)', url: gutenberg(58393) },
  waite: { title: 'A. E. Waite’s words on the cards, in The Illustrated Key to the Tarot (de Laurence printing, 1918)', url: gutenberg(43548) },
  mercury: { title: '“Mercury (mythology)”, Wikipedia', url: wiki('Mercury_(mythology)') },
  planet: { title: '“Mercury (planet)”, Wikipedia', url: wiki('Mercury_(planet)') },
  element: { title: '“Mercury (element)”, Wikipedia', url: wiki('Mercury_(element)') },
  magician: { title: '“The Magician (tarot card)”, Wikipedia', url: wiki('The_Magician_(tarot_card)') },
};

export const from = (era: Era, src: SourceId) => (note: string): From => ({ era, src, note });

const book = from('modern', 5);
/** The labels of the seven principles, used both in their lessons and on the front page. */
export const KYBALION = {
  line: book('This line and its meaning come from The Kybalion, a book of 1908. It is the book’s teaching, and not a law of science.'),
  gender: book('The names of the two sides are those of The Kybalion, a book of 1908; giving and receiving are our own simpler words for them.'),
  own: book('The Kybalion, a book of 1908, says this itself; we only put it in simpler words.'),
  tides: book('The Kybalion uses the tides as an example itself.'),
  everyday: from('ours', 5)('The principle is from The Kybalion, a book of 1908; this everyday picture of it is our own.'),
};
/** How old a principle's own line is, and where the first of its everyday scenes comes from. */
export const keyFrom = (k: Key): { line: From; scene: From } => ({ line: k === 'gender' ? KYBALION.gender : KYBALION.line, scene: k === 'rhythm' ? KYBALION.tides : k === 'polarity' ? KYBALION.own : KYBALION.everyday });

const elements = from('ancient', 8), three = from('later', 10), metals = from('ancient', 11), colours = from('ancient', 12);
const wheel = 'Fire, Air, Water and Earth go back to Empedocles, and Aristotle gave each two qualities; the wheel and the everyday examples here are our own.';
const pairs = 'Aristotle, in ancient Greece, gave each element two of these qualities; the everyday examples here are our own.';
const seven = 'Matching metals to planets is old, but the list was not always the same: in the 6th century Olympiodorus gave Jupiter electrum and Mercury tin.';
const four = 'The four colours go back to about the first century and have Greek names; after the 15th century many writers kept only three; the tarot cards beside the colours are our idea.';
const signs = from('later', 15)('Matching each step to a sign of the zodiac comes from Pernety’s dictionary of 1758; what the steps mean in a person is modern, and the tarot cards beside the steps are our own idea.');

/** The label of the step on the writers after Aristotle. */
export const LATER: From = { ...from('later', 9)('Aristotle kept the fifth element for the heavens; finding it inside the other four is a thought of later writers on alchemy, in the Middle Ages.'), more: 30 };
/** The label of the step on the three things called Mercury. */
export const QUICK = from('later', 'element')('In the Middle Ages alchemists matched each metal with a planet, and quicksilver with the quickest one.');

/** The label of the step that says a lesson in the language. */
export const IN_WORDS: From = { era: 'ours', note: 'Putting the Work in these words is our own teaching idea, not an old one.' };

/** One label for each lesson of the first course. */
export const OLD: Record<string, From> = {
  'w1-1': { ...from('ancient', 19)('The oldest alchemy texts we know are from about the first century; some historians argue that reading alchemy mainly as inner change is much newer, and others disagree.'), more: 21 },
  'w1-2': elements(wheel),
  'w1-3': elements(wheel),
  'w1-4': elements('The four elements are ancient, going back to Empedocles. This label is not about the triangle signs, whose age we do not know.'),
  'w1-5': elements('The four elements go back to Empedocles and Aristotle; the examples of a person with too much or too little are our own.'),
  'w1-6': from('later', 9)('Aristotle kept his fifth element for the heavens; later writers found it inside the other four, and in the 14th century John of Rupescissa called distilled alcohol a quintessence.'),
  'w1-7': elements(wheel),
  'w2-1': elements(pairs),
  'w2-2': elements(pairs),
  'w2-3': elements('Aristotle, in ancient Greece, gave each element two qualities; the wheel that shows them is our own drawing.'),
  'w2-4': elements('Aristotle, in ancient Greece, taught that changing one quality turns an element into its neighbour.'),
  'w2-5': from('ancient', 33)('The four temperaments grew out of ancient Greek medicine, and are linked with Galen; doctors no longer use them.'),
  'w2-6': elements('Aristotle, in ancient Greece, gave each element two qualities and said how one turns into another; the wheel is our own drawing.'),
  'w3-1': three('Sulphur and Mercury were already paired in Arabic alchemy; Paracelsus added Salt about 1530, and a burning log’s flame, smoke and ash show all three.'),
  'w3-2': three('Sulphur was already paired with Mercury in Arabic alchemy; Paracelsus, about 1530, added Salt and matched Sulphur to the soul.'),
  'w3-3': three('Mercury was already paired with Sulphur in Arabic alchemy; Paracelsus, about 1530, added Salt and matched Mercury to the spirit.'),
  'w3-4': three('Salt is the newest of the three: Paracelsus added it about 1530 to the older pair of Sulphur and Mercury, and matched it to the body.'),
  'w3-5': { ...three('Paracelsus matched the three to soul, spirit and body about 1530; a book printed in 1550, in the same age, shows alchemy’s sacred wedding in pictures.'), more: 34 },
  'w3-6': three('Sulphur and Mercury were already paired in Arabic alchemy; Paracelsus added Salt about 1530, and matched the three to soul, spirit and body.'),
  'w4-1': metals(seven),
  'w4-2': metals('These pairs are old but not always the same: in the 6th century Olympiodorus gave tin to Mercury, and gave Jupiter electrum instead.'),
  'w4-3': metals('The list of metals and planets is old but was not always the same; the tarot cards and what a metal means in a person are our own idea.'),
  'w4-4': metals('The list of metals is old but not always the same: quicksilver was not always Mercury’s, and in the 6th century Olympiodorus gave Mercury tin.'),
  'w4-5': metals('The seven from lead to gold are old but not always the same: in the 6th century Olympiodorus counted electrum, and gave it to Jupiter.'),
  'w4-6': metals(seven),
  'w5-1': colours(four),
  'w5-2': colours('Black, called melanosis in Greek, is the first of the old colours; the tarot cards beside the colours are our idea.'),
  'w5-3': colours('White, called leukosis in Greek, is the second of the old colours; the tarot cards beside the colours are our idea.'),
  'w5-4': colours('Yellow, xanthosis in Greek, is one of the old four, but after the 15th century many writers folded it into red; the tarot cards beside the colours are our idea.'),
  'w5-5': colours('Red, called iosis in Greek, is the last of the old four colours; the tarot cards beside the colours are our idea.'),
  'w5-6': colours(four),
  'w6-1': signs, 'w6-2': signs, 'w6-3': signs, 'w6-4': signs, 'w6-5': signs, 'w6-6': signs, 'w6-7': signs,
};
