// Small milestones along the way: the first lesson, a week's streak, the whole deck learned. They are
// worked out from what is already kept (progress, journal, readings, charts) and, once earned, stay earned
// in progress, so they follow the account and survive a broken streak.
import { loadProgress, save, dayKey, type Progress } from './progress';
import { stats, type Stats } from './stats';
import { feats, DAY_COUNTS, type Feats } from './reading';
import { learnOf, levelOf, pathXp, skyOf, stageOf, treeOf, type LearnState, SUIT_UNITS } from './learn/state';

interface Ctx { s: Stats; charts: number; l: LearnState; r: Feats }
export interface Badge { id: string; glyph: string; name: string; how: string; got: (c: Ctx) => boolean; tier?: 'silver' | 'gold';
  /** How far along: what has been done, of what is needed. */
  at?: (c: Ctx) => [number, number];
  /** Shown without its name or how it is earned until it is. */
  secret?: true }

const json = <T>(key: string, fallback: T): T => { try { return (JSON.parse(localStorage.getItem(key) ?? 'null') as T) ?? fallback; } catch { return fallback; } };

const walked = (l: LearnState, unit: string) => Object.keys(l.done).filter((id) => id.startsWith(unit)).length;
/** The last lesson of each unit on the Major Arcana. */
const MAJOR_UNITS = ['u2-8', 'u3-8', 'u4-9'];
/** The last lesson of each unit of the Wheel. The course itself is not loaded here, which would weigh on Home; a test holds the two together. */
export const SKY_ENDS = ['a1-7', 'a2-8', 'a3-8', 'a4-8', 'a5-7', 'a6-7', 'a7-7', 'a8-6', 'a9-6', 'a10-6'];
/** How many of a kind have been met on the Wheel: signs, planets, aspects or houses. */
const metSky = (l: LearnState, kind: string) => Object.keys(skyOf(l).known).filter((k) => k.startsWith(kind + '-')).length;
/** How many of an element's three signs are known in gold. Fire is 0, earth 1, air 2 and water 3. */
const goldSigns = (l: LearnState, el: number) => [el, el + 4, el + 8].filter((i) => stageOf(skyOf(l).known[`sign-${i}`]) === 'gold').length;
const skyMet = (id: string, kind: string, of: number, glyph: string, name: string, how: string): Badge => ({ id, glyph, name, how, got: (c) => metSky(c.l, kind) >= of, at: (c) => [metSky(c.l, kind), of], tier: 'silver' });
const skyGold = (id: string, el: number, glyph: string, name: string, signs: string): Badge => ({ id, glyph, name, how: `Bring ${signs} to full light`, got: (c) => goldSigns(c.l, el) >= 3, at: (c) => [goldSigns(c.l, el), 3], tier: 'gold' });
const skyUnit = (l: LearnState, unit: string) => Object.keys(skyOf(l).done).filter((id) => id.startsWith(unit)).length;
/** The last lesson of each unit of the Tree, and the letters called mothers and doubles: kept here for the same reason, and held to the course by a test. */
export const TREE_ENDS = ['t1-7', 't2-6', 't3-6', 't4-6', 't5-5', 't6-6', 't7-6', 't8-6', 't9-6', 't10-6'];
export const TREE_MOTHERS = ['aleph', 'mem', 'shin'], TREE_DOUBLES = ['beth', 'gimel', 'daleth', 'kaph', 'peh', 'resh', 'tau'];
/** The three lessons that walk the paths of the middle pillar: The World, Temperance and The High Priestess. */
export const TREE_MIDDLE = ['t9-1', 't9-2', 't9-4'];
const LAMP_KEYS = Array.from({ length: 10 }, (_, i) => `sphere-${i + 1}`), letterKeys = (ks: string[]) => ks.map((k) => `letter-${k}`);
const metLetters = (l: LearnState) => Object.keys(treeOf(l).known).filter((k) => k.startsWith('letter-'));
const brightTree = (l: LearnState, keys: string[]) => keys.filter((k) => stageOf(treeOf(l).known[k]) === 'gold').length;
const treeUnit = (id: string, end: string, of: number, glyph: string, name: string, how: string): Badge => ({ id, glyph, name, how, got: (c) => !!treeOf(c.l).done[end], at: (c) => [Object.keys(treeOf(c.l).done).filter((x) => x.startsWith(end.split('-')[0] + '-')).length, of], tier: 'silver' });
const treeGold = (id: string, keys: string[], glyph: string, name: string, what: string): Badge => ({ id, glyph, name, how: `Bring ${what} to full light`, got: (c) => brightTree(c.l, keys) >= keys.length, at: (c) => [brightTree(c.l, keys), keys.length], tier: 'gold' });
/** A badge of the Library, earned when `have` reaches `of`. */
const lib = (id: string, glyph: string, name: string, how: string, have: (r: Feats) => number, of: number, tier?: Badge['tier']): Badge => ({ id, glyph, name, how, got: (c) => have(c.r) >= of, ...(of > 1 ? { at: (c: Ctx): [number, number] => [have(c.r), of] } : {}), tier });
export const BADGES: Badge[] = [
  { id: 'chart', glyph: '◉', name: 'Cast', how: 'Cast your birth chart', got: (c) => c.charts > 0 },
  { id: 'read-1', glyph: '❧', name: 'First page', how: 'Read an entry in the guides', got: (c) => c.s.read >= 1 },
  { id: 'read-25', glyph: '❦', name: 'Reader', how: 'Read 25 guide entries', got: (c) => c.s.read >= 25, at: (c) => [c.s.read, 25], tier: 'silver' },
  { id: 'read-100', glyph: '✠', name: 'Scholar', how: 'Read 100 guide entries', got: (c) => c.s.read >= 100, tier: 'gold', at: (c) => [c.s.read, 100] },
  { id: 'lesson-1', glyph: '①', name: 'Initiate', how: 'Pass your first lesson', got: (c) => c.s.lessons.done >= 1 },
  { id: 'lesson-5', glyph: '⑤', name: 'Halfway', how: 'Pass five lessons', got: (c) => c.s.lessons.done >= 5, at: (c) => [c.s.lessons.done, 5], tier: 'silver' },
  { id: 'lesson-all', glyph: '☉', name: 'Adept', how: 'Pass all ten lessons', got: (c) => c.s.lessons.done >= c.s.lessons.total, tier: 'gold', at: (c) => [c.s.lessons.done, c.s.lessons.total] },
  { id: 'cards-1', glyph: '⧉', name: 'Shuffled', how: 'Review your first flashcard', got: (c) => c.s.cards.seen >= 1 },
  { id: 'cards-25', glyph: '♢', name: 'Linked', how: 'Learn 25 flashcards', got: (c) => c.s.cards.learned >= 25, at: (c) => [c.s.cards.learned, 25], tier: 'silver' },
  { id: 'cards-all', glyph: '♛︎', name: 'The whole chain', how: 'Learn all 100 flashcards', got: (c) => c.s.cards.learned >= c.s.cards.total, tier: 'gold', at: (c) => [c.s.cards.learned, c.s.cards.total] },
  { id: 'streak-3', glyph: '✶', name: 'Kindled', how: 'Practise three days in a row', got: (c) => c.s.streak >= 3, at: (c) => [c.s.streak, 3] },
  { id: 'streak-7', glyph: '✷', name: 'A week of days', how: 'Practise seven days in a row', got: (c) => c.s.streak >= 7, at: (c) => [c.s.streak, 7], tier: 'silver' },
  { id: 'streak-30', glyph: '✹', name: 'A lunar month', how: 'Practise thirty days in a row', got: (c) => c.s.streak >= 30, tier: 'gold', at: (c) => [c.s.streak, 30] },
  { id: 'journal-1', glyph: '✎', name: 'First words', how: 'Write in your journal', got: (c) => c.s.journal.entries >= 1 },
  { id: 'journal-10', glyph: '☾', name: 'Keeper of days', how: 'Write ten journal entries', got: (c) => c.s.journal.entries >= 10, at: (c) => [c.s.journal.entries, 10], tier: 'silver' },
  { id: 'reading-1', glyph: '✦', name: 'First spread', how: 'Save a tarot reading', got: (c) => c.s.readings >= 1 },
  { id: 'reading-10', glyph: '✧', name: 'Diviner', how: 'Save ten tarot readings', got: (c) => c.s.readings >= 10, at: (c) => [c.s.readings, 10], tier: 'silver' },
  // the tarot Path (learn.html)
  { id: 'path-1', glyph: '❂', name: 'First step', how: 'Finish a lesson on the tarot Path', got: (c) => Object.keys(c.l.done).length >= 1 },
  { id: 'path-u1', glyph: '▤', name: 'The deck, opened', how: 'Finish the Path’s first unit', got: (c) => !!c.l.done['u1-5'], at: (c) => [walked(c.l, 'u1-'), 5] },
  { id: 'path-u2', glyph: '✺', name: 'On the road', how: 'Finish The Fool sets out', got: (c) => !!c.l.done['u2-8'], at: (c) => [walked(c.l, 'u2-'), 8], tier: 'silver' },
  { id: 'path-u3', glyph: '✶', name: 'By lantern light', how: 'Finish Trials on the road', got: (c) => !!c.l.done['u3-8'], at: (c) => [walked(c.l, 'u3-'), 8], tier: 'silver' },
  { id: 'path-u4', glyph: '☼', name: 'Night into morning', how: 'Finish Dark night, bright morning', got: (c) => !!c.l.done['u4-9'], at: (c) => [walked(c.l, 'u4-'), 9], tier: 'silver' },
  { id: 'path-u5', glyph: '△', name: 'The pattern', how: 'Finish Numbers and elements', got: (c) => !!c.l.done['u5-8'], at: (c) => [walked(c.l, 'u5-'), 8], tier: 'silver' },
  { id: 'path-u6', glyph: '♨', name: 'Keeper of the fire', how: 'Finish Wands', got: (c) => !!c.l.done['u6-8'], at: (c) => [walked(c.l, 'u6-'), 8], tier: 'silver' },
  { id: 'path-u7', glyph: '♡', name: 'The full cup', how: 'Finish Cups', got: (c) => !!c.l.done['u7-8'], at: (c) => [walked(c.l, 'u7-'), 8], tier: 'silver' },
  { id: 'path-u8', glyph: '⚔', name: 'The plain truth', how: 'Finish Swords', got: (c) => !!c.l.done['u8-8'], at: (c) => [walked(c.l, 'u8-'), 8], tier: 'silver' },
  { id: 'path-u9', glyph: '✿', name: 'The harvest', how: 'Finish Pentacles', got: (c) => !!c.l.done['u9-8'], at: (c) => [walked(c.l, 'u9-'), 8], tier: 'silver' },
  { id: 'path-majors', glyph: '❋', name: 'The twenty-two', how: 'Walk the whole Major Arcana, to the grand reading', got: (c) => MAJOR_UNITS.every((u) => !!c.l.done[u]), at: (c) => [MAJOR_UNITS.filter((u) => c.l.done[u]).length, MAJOR_UNITS.length], tier: 'gold' },
  { id: 'path-u10', glyph: '♔', name: 'At court', how: 'Finish The court', got: (c) => !!c.l.done['u10-12'], at: (c) => [walked(c.l, 'u10-'), 12], tier: 'silver' },
  { id: 'path-u11', glyph: '⇅', name: 'Both ways up', how: 'Finish Turned cards', got: (c) => !!c.l.done['u11-8'], at: (c) => [walked(c.l, 'u11-'), 8], tier: 'silver' },
  { id: 'path-u12', glyph: '✢', name: 'The full table', how: 'Walk the whole Path, and lay your own table at the end', got: (c) => !!c.l.done['u12-8'], at: (c) => [walked(c.l, 'u12-'), 8], tier: 'gold' },
  { id: 'path-deck', glyph: '❖', name: 'Seventy-eight', how: 'Meet every card in the deck', got: (c) => Object.keys(c.l.cards).length >= 78, at: (c) => [Object.keys(c.l.cards).length, 78], tier: 'gold' },
  { id: 'path-forty', glyph: '✤', name: 'The forty', how: 'Finish all four suits: Wands, Cups, Swords and Pentacles', got: (c) => SUIT_UNITS.every((u) => !!c.l.done[u]), at: (c) => [SUIT_UNITS.filter((u) => c.l.done[u]).length, SUIT_UNITS.length], tier: 'gold' },
  { id: 'path-crossed', glyph: '✜', name: 'Crossroads', how: 'Finish “Four suits, crossed” without a mistake', got: (c) => c.l.flags.includes('crossed'), tier: 'silver' },
  { id: 'path-above', glyph: '☌', name: 'As above', how: 'Finish both gold side quests: the twelve signs and the seven lights', got: (c) => !!c.l.done['g-signs'] && !!c.l.done['g-lights'], at: (c) => [walked(c.l, 'g-'), 2], tier: 'gold' },
  { id: 'path-perfect', glyph: '◇', name: 'Unbroken', how: 'Finish a round without a mistake', got: (c) => c.l.perfects >= 1 },
  { id: 'path-perfect-10', glyph: '◆', name: 'Clear sight', how: 'Finish ten rounds without a mistake', got: (c) => c.l.perfects >= 10, tier: 'gold', at: (c) => [c.l.perfects, 10] },
  { id: 'path-speed', glyph: '➶', name: 'Quicksilver', how: 'Get 20 right in Quick hands', got: (c) => c.l.top.speed >= 20, at: (c) => [c.l.top.speed, 20], tier: 'silver' },
  { id: 'path-colour', glyph: '◐', name: 'In living colour', how: 'Bring eight cards into colour', got: (c) => Object.values(c.l.cards).filter((x) => stageOf(x) === 'colour' || stageOf(x) === 'gold').length >= 8, at: (c) => [Object.values(c.l.cards).filter((x) => stageOf(x) === 'colour' || stageOf(x) === 'gold').length, 8], tier: 'silver' },
  { id: 'path-gold', glyph: '✵', name: 'Gilded', how: 'Turn a card to gold', got: (c) => Object.values(c.l.cards).some((x) => stageOf(x) === 'gold'), tier: 'gold' },
  { id: 'path-quests', glyph: '⁂', name: 'Three for three', how: 'Finish all of a day’s quests', got: (c) => c.l.questDays >= 1 },
  { id: 'path-quests-10', glyph: '✽', name: 'Faithful', how: 'Finish all three quests on ten days', got: (c) => c.l.questDays >= 10, tier: 'gold', at: (c) => [c.l.questDays, 10] },
  { id: 'path-reader', glyph: '♕︎', name: 'Reader of cards', how: 'Reach level 6 on the Path', got: (c) => levelOf(pathXp(c.l)) >= 6, at: (c) => [levelOf(pathXp(c.l)), 6], tier: 'silver' },
  { id: 'path-thirteen', glyph: '♄︎', name: 'Thirteen', how: 'Thirteen right in a row: nothing ended', got: (c) => c.l.flags.includes('thirteen'), secret: true },
  { id: 'path-night', glyph: '☽', name: 'By moonlight', how: 'Finish a round between midnight and four', got: (c) => c.l.flags.includes('night'), secret: true },
  { id: 'path-return', glyph: '↻', name: 'The Fool returns', how: 'Come back to the Path after a week away', got: (c) => c.l.flags.includes('return'), secret: true },
  // the Wheel (wheel.html)
  { id: 'sky-first', glyph: '⟡', name: 'First light', how: 'Finish a lesson on the Wheel', got: (c) => Object.keys(skyOf(c.l).done).length >= 1 },
  skyMet('sky-signs', 'sign', 12, '♈︎', 'All the way round', 'Meet all twelve signs'),
  skyMet('sky-planets', 'planet', 10, '♃︎', 'Ten wanderers', 'Meet all ten planets'),
  { id: 'sky-today', glyph: '☉︎', name: 'Sky reader', how: 'Finish Unit 5 of the Wheel, Today’s sky', got: (c) => !!skyOf(c.l).done['a5-7'], at: (c) => [skyUnit(c.l, 'a5-'), 7], tier: 'silver' },
  skyMet('sky-aspects', 'aspect', 5, '⚹', 'Five ways to talk', 'Meet all five aspects'),
  skyMet('sky-houses', 'house', 12, '⌂', 'Twelve rooms', 'Meet all twelve houses'),
  { id: 'sky-three', glyph: '⚶', name: 'The big three', how: 'Finish Unit 9 of the Wheel', got: (c) => !!skyOf(c.l).done['a9-6'], at: (c) => [skyUnit(c.l, 'a9-'), 6], tier: 'silver' },
  skyGold('sky-fire', 0, '🜂', 'Bright fire', 'Aries, Leo and Sagittarius'),
  skyGold('sky-earth', 1, '🜃', 'Bright earth', 'Taurus, Virgo and Capricorn'),
  skyGold('sky-air', 2, '🜁', 'Bright air', 'Gemini, Libra and Aquarius'),
  skyGold('sky-water', 3, '🜄', 'Bright water', 'Cancer, Scorpio and Pisces'),
  { id: 'sky-chart', glyph: '⊕', name: 'The whole picture', how: 'Read a whole chart, start to finish', got: (c) => !!skyOf(c.l).done['a10-5'], tier: 'gold' },
  { id: 'sky-wheel', glyph: '☸︎', name: 'The wheel, finished', how: 'Finish all ten units and light the whole wheel', got: (c) => SKY_ENDS.every((id) => !!skyOf(c.l).done[id]), at: (c) => [SKY_ENDS.filter((id) => skyOf(c.l).done[id]).length, SKY_ENDS.length], tier: 'gold' },
  { id: 'sky-full', glyph: '○', name: 'High tide', how: 'Finish a lesson on the day of a full Moon', got: (c) => c.l.flags.includes('sky-full'), secret: true },
  { id: 'sky-season', glyph: '☼︎', name: 'Your season', how: 'Finish a lesson while the Sun is in your own Sun sign', got: (c) => c.l.flags.includes('sky-season'), secret: true },
  { id: 'sky-mercury', glyph: '☿︎', name: 'Nothing lost', how: 'Finish a round without a mistake while Mercury is retrograde', got: (c) => c.l.flags.includes('sky-mercury'), secret: true },
  { id: 'sky-ten', glyph: '⁙', name: 'All ten awake', how: 'Ten right in a row, one for each planet', got: (c) => c.l.flags.includes('sky-ten'), secret: true },
  // the Tree (tree.html)
  { id: 'tree-first', glyph: 'ת', name: 'At the foot', how: 'Finish a lesson on the Tree', got: (c) => Object.keys(treeOf(c.l).done).length >= 1 },
  treeUnit('tree-lamps', 't4-6', 6, 'י', 'Ten lamps lit', 'Finish Unit 4 of the Tree, The top of the Tree'),
  treeUnit('tree-pillars', 't5-5', 5, 'ש', 'Between the pillars', 'Finish Unit 5 of the Tree, The three pillars'),
  treeUnit('tree-worlds', 't6-6', 6, 'ד', 'Worlds within worlds', 'Finish Unit 6 of the Tree, The four worlds'),
  { id: 'tree-letters', glyph: 'א', name: 'Aleph to Tau', how: 'Meet all twenty-two letters', got: (c) => metLetters(c.l).length >= 22, at: (c) => [metLetters(c.l).length, 22], tier: 'silver' },
  treeUnit('tree-climb', 't9-6', 6, 'ל', 'From ground to crown', 'Finish Unit 9 of the Tree, Walking the paths'),
  treeGold('tree-mothers', letterKeys(TREE_MOTHERS), 'מ', 'Bright mothers', 'Aleph, Mem and Shin'),
  treeGold('tree-doubles', letterKeys(TREE_DOUBLES), 'כ', 'Seven bright doubles', 'the seven double letters'),
  treeGold('tree-bright', LAMP_KEYS, 'ר', 'Ten bright lamps', 'all ten lamps'),
  { id: 'tree-whole', glyph: 'ה', name: 'The Tree, finished', how: 'Finish all ten units and light the whole Tree', got: (c) => TREE_ENDS.every((id) => !!treeOf(c.l).done[id]), at: (c) => [TREE_ENDS.filter((id) => treeOf(c.l).done[id]).length, TREE_ENDS.length], tier: 'gold' },
  { id: 'tree-week', glyph: 'ז', name: 'Seven lamps, seven days', how: 'Learn on the Tree on every day of the week, one for each planet', got: (c) => [0, 1, 2, 3, 4, 5, 6].every((d) => c.l.flags.includes(`tree-day-${d}`)), secret: true },
  { id: 'tree-full', glyph: 'ק', name: 'Yesod’s own light', how: 'Finish a round on the Tree on the day of a full Moon', got: (c) => c.l.flags.includes('tree-full'), secret: true },
  { id: 'tree-middle', glyph: 'ס', name: 'Straight up the middle', how: 'Finish the three lessons that walk the middle pillar’s paths, each without a mistake', got: (c) => TREE_MIDDLE.every((id) => (treeOf(c.l).done[id]?.best ?? 0) >= 1), secret: true },
  { id: 'tree-all', glyph: 'לב', name: 'Thirty-two ways', how: 'Bring all ten lamps and all twenty-two letters to full light', got: (c) => { const ks = metLetters(c.l); return ks.length >= 22 && brightTree(c.l, [...LAMP_KEYS, ...ks]) >= 32; }, secret: true },
  // the Library (library.html); its reading time and days are its own, apart from practice
  lib('lib-1', '∩', 'The door opens', 'Finish a section in the Library', (r) => r.sections, 1),
  lib('lib-10', '❧︎', 'Ten leaves', 'Finish ten sections in the Library', (r) => r.sections, 10, 'silver'),
  { id: 'lib-book', glyph: '▮', name: 'Cover to cover', how: 'Finish every section of one book in the Library', got: (c) => c.r.book[0] >= c.r.book[1], at: (c) => c.r.book, tier: 'gold' },
  lib('lib-days-3', '¡', 'Candle lit', 'Read in the Library three days in a row', (r) => r.run, 3),
  lib('lib-days-7', '⁞', 'Seven candles', 'Read in the Library seven days in a row', (r) => r.run, 7, 'silver'),
  lib('lib-days-30', '♨︎', 'Keeper of the lamp', 'Read in the Library thirty days in a row', (r) => r.run, 30, 'gold'),
  lib('lib-hour', '◷', 'An hour’s quiet', 'Read in the Library for sixty minutes in all', (r) => Math.floor(r.secs / 60), 60),
  lib('lib-hours-10', '≡', 'Ten hours deep', 'Read in the Library for ten hours in all', (r) => Math.floor(r.secs / 3600), 10, 'gold'),
  lib('lib-marks', '¶', 'In the margins', 'Keep ten highlights in the Library', (r) => r.hl, 10, 'silver'),
  { id: 'lib-night', glyph: '☾︎', name: 'Midnight oil', how: 'Read in the Library between midnight and four', got: (c) => c.r.night >= DAY_COUNTS, secret: true },
];

const context = (p: Progress, now: Date): Ctx => ({ s: stats(now, p), charts: json<{ charts?: unknown[] }>('orrery.charts', {}).charts?.length ?? 0, l: learnOf(p), r: feats() });
/** Earns whatever is newly due, saves it, and returns the badges just earned (oldest first). */
export function checkBadges(now = new Date(), p: Progress = loadProgress()): Badge[] {
  const c = context(p, now);
  const fresh = BADGES.filter((b) => !p.badges[b.id] && b.got(c));
  if (fresh.length) { const day = dayKey(now); for (const b of fresh) p.badges[b.id] = day; save(p); }
  return fresh;
}

/** The same for the Library's own badges alone, as they are read for. The rest are left for the pages that celebrate them. */
export function checkReading(now = new Date()): Badge[] {
  const p = loadProgress(), left = BADGES.filter((b) => b.id.startsWith('lib-') && !p.badges[b.id]);
  if (!left.length) return [];
  const c = { r: feats() } as Ctx, fresh = left.filter((b) => b.got(c)), day = dayKey(now);
  if (fresh.length) { for (const b of fresh) p.badges[b.id] = day; save(p); }
  return fresh;
}

/** Every badge, with the day it was earned or how far along it is. */
export function allBadges(p: Progress = loadProgress(), now = new Date()): { b: Badge; on: string | null; at: [number, number] | null }[] {
  const c = context(p, now);
  return BADGES.map((b) => ({ b, on: p.badges[b.id] ?? null, at: b.at?.(c) ?? null }));
}
