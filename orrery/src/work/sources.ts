// How old each teaching is, and where that is said. The label is about the claim made, not the age of the subject. Every source
// and note here is taken from the numbered list in docs/hermetics-course-plan.md; a note claims nothing that file does not.

export type Era = 'ancient' | 'later' | 'modern' | 'ours';
/** `src` may be missing only for our own ideas. */
export interface From { era: Era; note: string; src?: SourceId }
/** Ancient is before about 600, Later from then to 1850, Modern after that. */
export const ERA: Record<Era, string> = { ancient: 'Ancient', later: 'Later', modern: 'Modern', ours: 'Our idea' };

/** The plan's reference numbers, and two books of the Library that have none. */
export type SourceId = 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 15 | 18 | 21 | 25 | 26 | 30 | 31 | 'hymns' | 'dead';
const wiki = (page: string) => `https://en.wikipedia.org/wiki/${page}`;
/** A book with no link is in the Library. */
export const SOURCES: Record<SourceId, { title: string; url?: string }> = {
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
  21: { title: 'Lawrence M. Principe, “Alchemy Restored”, Isis', url: 'https://www.journals.uchicago.edu/doi/10.1086/660139' },
  25: { title: '“Rider-Waite-Smith tarot”, Victoria and Albert Museum', url: 'https://collections.vam.ac.uk/item/O1028236' },
  26: { title: '“Caduceus”, Wikipedia', url: wiki('Caduceus') },
  30: { title: 'The Book of Quinte Essence, ed. F. J. Furnivall' },
  31: { title: 'E. A. Wallis Budge, Legends of the Gods (1912)' },
  hymns: { title: 'The Homeric Hymns, Andrew Lang' },
  dead: { title: 'The Book of the Dead, E. A. Wallis Budge' },
};

const from = (era: Era, src: SourceId) => (note: string): From => ({ era, src, note });
const elements = from('ancient', 8), three = from('later', 10), metals = from('ancient', 11), colours = from('later', 12);
const wheel = 'Fire, Air, Water and Earth go back to Empedocles, and Aristotle gave each two qualities; the wheel and the everyday examples here are our own.';
const pairs = 'Aristotle, in ancient Greece, gave each element two of these qualities; the everyday examples here are our own.';
const seven = 'Matching metals to planets is old, but the list was not always the same: in the 6th century Olympiodorus gave Jupiter electrum and Mercury tin.';
const four = 'The four colours are old, with Greek names of their own, and from about the 15th century many writers kept only three; the tarot cards beside the colours are our idea.';
const signs = from('later', 15)('Matching each step to a sign of the zodiac comes from Pernety’s dictionary of 1758; what the steps mean in a person is modern.');

/** One label for each lesson of the first course. */
export const OLD: Record<string, From> = {
  'w1-1': from('later', 21)('Alchemy itself is far older, but reading it mainly as inner change owes much to Victorian occultists, as Principe and Newman argue; others dispute this.'),
  'w1-2': elements(wheel),
  'w1-3': elements(wheel),
  'w1-4': elements('The four elements are ancient, from Empedocles; our source does not date the triangle signs, so this label is not about them.'),
  'w1-5': elements('The four elements go back to Empedocles and Aristotle; the examples of a person with too much or too little are our own.'),
  'w1-6': from('later', 9)('Aristotle kept his fifth element for the heavens; John of Rupescissa called distilled alcohol a quintessence in the 14th century, and Spirit joining the four is a later reading.'),
  'w1-7': elements(wheel),
  'w2-1': elements(pairs),
  'w2-2': elements(pairs),
  'w2-3': elements('Aristotle, in ancient Greece, gave each element two qualities; the wheel that shows them is our own drawing.'),
  'w2-4': elements('Aristotle taught that changing one quality turns an element into its neighbour; our source for this says nothing about turning lead into gold.'),
  'w2-5': elements('The two qualities in each element are from Aristotle, but our source does not cover the four temperaments or what doctors did with them.'),
  'w2-6': elements('Aristotle, in ancient Greece, gave each element two qualities and said how one turns into another; the wheel is our own drawing.'),
  'w3-1': three('Sulphur and Mercury were already paired in Arabic alchemy; Paracelsus added Salt about 1530, and a burning log’s flame, smoke and ash show all three.'),
  'w3-2': three('Sulphur was already paired with Mercury in Arabic alchemy; Paracelsus, about 1530, added Salt and matched Sulphur to the soul.'),
  'w3-3': three('Mercury was already paired with Sulphur in Arabic alchemy; Paracelsus, about 1530, added Salt and matched Mercury to the spirit.'),
  'w3-4': three('Salt is the newest of the three: Paracelsus added it about 1530 to the older pair of Sulphur and Mercury, and matched it to the body.'),
  'w3-5': three('Paracelsus matched the three to soul, spirit and body about 1530; our source does not cover the King and Queen, and the words about your own life are ours.'),
  'w3-6': three('Sulphur and Mercury were already paired in Arabic alchemy; Paracelsus added Salt about 1530, and matched the three to soul, spirit and body.'),
  'w4-1': metals(seven),
  'w4-2': metals('These pairs are old but not always the same: in the 6th century Olympiodorus gave tin to Mercury, and gave Jupiter electrum instead.'),
  'w4-3': metals('The list of metals and planets is old but was not always the same; the tarot cards and what a metal means in a person are later additions.'),
  'w4-4': metals('The list of metals is old but not always the same: quicksilver was not always Mercury’s, and in the 6th century Olympiodorus gave Mercury tin.'),
  'w4-5': metals('The seven from lead to gold are old but not always the same: in the 6th century Olympiodorus counted electrum, and gave it to Jupiter.'),
  'w4-6': metals(seven),
  'w5-1': colours(four),
  'w5-2': colours('Black, called melanosis in Greek, is the first of the old colours; the tarot cards beside the colours are our idea.'),
  'w5-3': colours('White, called leukosis in Greek, is the second of the old colours; the tarot cards beside the colours are our idea.'),
  'w5-4': colours('Yellow, xanthosis in Greek, is one of the old four, but from about the 15th century many writers folded it into red; the tarot cards beside the colours are our idea.'),
  'w5-5': colours('Red, called iosis in Greek, is the last of the old four colours; the tarot cards beside the colours are our idea.'),
  'w5-6': colours(four),
  'w6-1': signs, 'w6-2': signs, 'w6-3': signs, 'w6-4': signs, 'w6-5': signs, 'w6-6': signs, 'w6-7': signs,
};
