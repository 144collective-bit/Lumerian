// The kinds of link the checks, the quiz and the flashcards test, each with a page to review it on.
// The recap page shows the weakest of them.
export const TOPICS: Record<string, { name: string; review: string }> = {
  'sign-element': { name: 'Signs and their elements', review: 'alchemy/lessons/signs' },
  suit: { name: 'Suits and their elements', review: 'alchemy/tarot/suits' },
  metal: { name: 'Planets and their metals', review: 'alchemy/lessons/metals' },
  trump: { name: 'Signs and their trumps', review: 'alchemy/practice/map' },
  operation: { name: 'The twelve operations', review: 'alchemy/work/calcination' },
  court: { name: 'Court cards as elements', review: 'alchemy/tarot/courts' },
  qualities: { name: 'The qualities of the elements', review: 'alchemy/elements/qualities' },
  decan: { name: 'The decans', review: 'tarot/structure/decans' },
  'el-trump': { name: 'The elemental trumps', review: 'alchemy/tarot/elemental-trumps' },
  meeting: { name: 'Elemental dignities', review: 'alchemy/tarot/dignities' },
  weekday: { name: 'The planetary days', review: 'alchemy/lessons/hours' },
  ruler: { name: 'The rulers of the signs', review: 'alchemy/lessons/chart' },
  chain: { name: 'Whole chains', review: 'alchemy/lessons/together' },
};
/** The topic of each quiz question maker, by its position in alchemy-view's MAKERS. */
export const MAKER_TOPIC = ['sign-element', 'suit', 'metal', 'trump', 'operation', 'court', 'qualities', 'decan', 'el-trump', 'meeting', 'weekday', 'ruler', 'chain'];
/** The topic of a flashcard, by the label of the link it asks for. */
export const LABEL_TOPIC: Record<string, string> = {
  Qualities: 'qualities', Suit: 'suit', 'Court rank': 'court', 'Elemental trump': 'el-trump',
  Element: 'sign-element', Trump: 'trump', Ruler: 'ruler', 'Ruler’s metal': 'metal', Decan: 'decan',
};
