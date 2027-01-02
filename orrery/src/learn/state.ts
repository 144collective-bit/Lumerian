// What the Path keeps about a learner: experience and levels, lessons finished, how well each card is known, and the
// day's quests. It lives inside progress, so it follows the account and shares the app's one streak. No page code here:
// everything is worked out from the state, the day and the result of a lesson.
import { dayKey, loadProgress, practised, type Progress } from '../progress';

export interface CardKnown { b: number; d: string; f: string }
export interface DayLog { day: string; lessons: number; xp: number; right: number; perfect: number; run: number; symbols: number; practice: number; cod: number; /** Parts of the sky got right, and lessons of the Wheel finished for the first time. */ sky?: number; lit?: number; /** The same for the Tree: spheres got right, and lessons finished for the first time. */ tree?: number; kindled?: number; /** And for the Work: elements got right, and lessons finished for the first time. */ work?: number; made?: number; q: string[]; paid: string[] }
export interface LearnState {
  xp: number;
  /** Lessons finished: how many times, and the best share right first time. */
  done: Record<string, { n: number; best: number }>;
  /** Cards met: the box (1 met, 5 gold), the day due again, and the day first met. */
  cards: Record<string, CardKnown>;
  day: DayLog;
  /** Days on which all three quests were done, and the lessons finished without a mistake. */
  questDays: number; perfects: number;
  top: { run: number; speed: number };
  /** Everything ever answered: right first time, out of how many, over how many rounds. */
  all: { right: number; of: number; rounds: number };
  /** Units already rewarded for being finished. */
  units: string[];
  /** Small things that happened once, which some badges look for. */
  flags: string[];
  /** The last day anything was finished. */
  last: string;
  /** The astrology course (wheel.html). Its experience is part of `xp` above, so the two courses share one level. */
  sky?: SkyState;
  /** The Kabbalah course (tree.html), kept in the same way. */
  tree?: TreeState;
  /** The Hermetics course (hermetics-temple.html), kept in the same way. */
  work?: WorkState;
}
/** What the astrology course keeps of its own: its share of the experience, its lessons, and how well each sign, planet and house is known. */
export interface SkyState {
  xp: number; done: Record<string, { n: number; best: number }>; known: Record<string, CardKnown>; units: string[];
  /** The welcome card, with its offer to add birth details, has been answered. */
  asked?: boolean;
  /** The learner's Sun sign, 0 to 11, when they gave a birthday in a lesson and keep no chart. */
  sun?: number;
}
/** What the Kabbalah course, and the alchemy course, keep of their own: a share of the experience, the lessons, and how well each part is known. */
export interface TreeState { xp: number; done: Record<string, { n: number; best: number }>; known: Record<string, CardKnown>; units: string[]; /** The welcome has been read. */ asked?: boolean }
/** What the alchemy course keeps besides. Every field may be missing, and a version that does not know them leaves them be. */
export interface WorkState extends TreeState { /** The lesson last finished. */ at?: string; /** Lessons saved as open, so that a chapter added later shuts none of them. */ open?: string[]; /** Ids of the chapters there were when `open` was last worked out. */ rooms?: string[]; /** The note about the temple has been answered. */ told?: boolean }
export const treeOf = (l: LearnState): TreeState => ({ xp: 0, done: {}, known: {}, units: [], ...l.tree });
export const workOf = (l: LearnState): WorkState => ({ xp: 0, done: {}, known: {}, units: [], ...l.work });
export const skyOf = (l: LearnState): SkyState => ({ xp: 0, done: {}, known: {}, units: [], ...l.sky });
/** The experience earned on the tarot Path alone, which is what its ranks are counted from. */
export const pathXp = (l: LearnState) => Math.max(0, l.xp - (l.sky?.xp ?? 0) - (l.tree?.xp ?? 0) - (l.work?.xp ?? 0));

const blankDay = (day = ''): DayLog => ({ day, lessons: 0, xp: 0, right: 0, perfect: 0, run: 0, symbols: 0, practice: 0, cod: 0, q: [], paid: [] });
export function learnOf(p: Progress): LearnState {
  const l = (p.learn ?? {}) as Partial<LearnState>;
  // whatever else is there is kept as it is: it may belong to a course that a newer version has added
  return { ...l, xp: l.xp ?? 0, done: l.done ?? {}, cards: l.cards ?? {}, day: { ...blankDay(), ...l.day }, questDays: l.questDays ?? 0, perfects: l.perfects ?? 0, top: { run: 0, speed: 0, ...l.top }, all: { right: 0, of: 0, rounds: 0, ...l.all }, units: l.units ?? [], flags: l.flags ?? [], last: l.last ?? '' };
}

// ---------- levels ----------
/** The experience at which a level begins: 0, 50, 150, 300, 500 … each step 50 longer than the last. */
export const levelAt = (level: number) => 25 * (level - 1) * level;
export function levelOf(xp: number): number { let n = 1; while (levelAt(n + 1) <= xp) n++; return n; }
export const RANKS: [number, string, string][] = [
  [1, 'Seeker', 'You have picked up the deck.'],
  [3, 'Initiate', 'The pictures have begun to speak.'],
  [6, 'Reader', 'You see a card and know its weather.'],
  [10, 'Adept', 'The whole deck answers when you call.'],
  [15, 'Magus', 'As above, so below. The table is yours.'],
];
export const rankOf = (level: number) => [...RANKS].reverse().find(([from]) => level >= from)!;
/** The level comes from all experience; the rank from `own`, the part earned on the tarot Path. */
export function levelInfo(xp: number, own = xp) {
  const level = levelOf(xp), from = levelAt(level), to = levelAt(level + 1);
  return { level, rank: rankOf(levelOf(own))[1], into: xp - from, need: to - from, share: (xp - from) / (to - from) };
}

/** The lesson that ends each unit, and what finishing one is worth: more with every unit, so that the whole Path makes an Adept. */
export const UNIT_ENDS = ['u1-5', 'u2-8', 'u3-8', 'u4-9', 'u5-8', 'u6-8', 'u7-8', 'u8-8', 'u9-8', 'u10-12', 'u11-8', 'u12-8'];
export const unitXp = (n: number) => 15 * n;

// ---------- how well a card is known ----------
export const GOLD = 5, COLOUR = 2;
/** Days until a card in each box is due again. */
const WAIT = [0, 0, 1, 3, 7, 16];
const addDays = (day: string, n: number) => { const d = new Date(day + 'T12:00:00'); d.setDate(d.getDate() + n); return dayKey(d); };
export type Stage = 'unmet' | 'met' | 'colour' | 'gold';
export const stageOf = (c?: CardKnown): Stage => (!c ? 'unmet' : c.b >= GOLD ? 'gold' : c.b >= COLOUR ? 'colour' : 'met');
/** A card fades when the day it was due has gone by. */
export const fading = (c: CardKnown | undefined, today: string) => !!c && c.b >= COLOUR && c.d < today;
export const isDue = (c: CardKnown | undefined, today: string) => !!c && c.d <= today;
/** One lesson's work on a card. It rises a box when it was due and nothing was missed, so gold takes days, not taps. */
export function practise(c: CardKnown | undefined, missed: boolean, today: string): CardKnown {
  if (!c) return { b: 1, d: today, f: today };
  if (missed) { const b = Math.max(1, c.b - 1); return { ...c, b, d: today }; }
  if (c.d > today) return c;
  const b = Math.min(GOLD, c.b + 1);
  return { ...c, b, d: addDays(today, WAIT[b]) };
}

// ---------- the four suits, crossed ----------
/** The last lesson of each suit. */
export const SUIT_UNITS = ['u6-8', 'u7-8', 'u8-8', 'u9-8'];
/** Whether the round that crosses the suits is open: all four finished, and all forty numbered cards met. */
export function crossing(l: LearnState) {
  const suits = SUIT_UNITS.filter((u) => l.done[u]).length, met = Object.keys(l.cards).filter((s) => /^(wands|cups|swords|pentacles)-(0\d|10)$/.test(s)).length;
  return { suits, met, open: suits === 4 && met === 40 };
}

// ---------- the day's quests ----------
export interface Quest { id: string; name: string; goal: number; of: (d: DayLog) => number; when?: (l: LearnState) => boolean; /** A quest of the Wheel, the Tree or the Work: offered only to someone learning astrology, Kabbalah or alchemy. */ sky?: boolean; tree?: boolean; work?: boolean }
const majors = (l: LearnState) => Object.keys(l.cards).filter((s) => s.startsWith('major')).length;
export const QUESTS: Quest[] = [
  { id: 'lessons', name: 'Finish two rounds', goal: 2, of: (d) => d.lessons },
  { id: 'xp', name: 'Earn 40 XP', goal: 40, of: (d) => d.xp },
  { id: 'right', name: 'Answer 20 right', goal: 20, of: (d) => d.right },
  { id: 'perfect', name: 'Finish without a mistake', goal: 1, of: (d) => d.perfect },
  { id: 'run', name: 'Get 8 right in a row', goal: 8, of: (d) => d.run },
  { id: 'cod', name: 'Meet the card of the day', goal: 1, of: (d) => d.cod },
  { id: 'symbols', name: 'Find 3 symbols', goal: 3, of: (d) => d.symbols, when: (l) => majors(l) >= 2 },
  { id: 'practice', name: 'Do a practice round', goal: 1, of: (d) => d.practice, when: (l) => Object.keys(l.cards).length >= 4 },
  { id: 'sky-lit', name: 'Light a new part of the wheel', goal: 1, of: (d) => d.lit ?? 0, sky: true, when: (l) => Object.keys(skyOf(l).done).length < SKY_LESSONS },
  { id: 'sky-right', name: 'Get 5 parts of the sky right', goal: 5, of: (d) => d.sky ?? 0, sky: true, when: (l) => Object.keys(skyOf(l).known).length >= 4 },
  { id: 'tree-lit', name: 'Finish a new lesson on the Tree', goal: 1, of: (d) => d.kindled ?? 0, tree: true, when: (l) => Object.keys(treeOf(l).done).length < TREE_LESSONS },
  { id: 'tree-right', name: 'Get 5 parts of the Tree right', goal: 5, of: (d) => d.tree ?? 0, tree: true, when: (l) => Object.keys(treeOf(l).known).length >= 4 },
  { id: 'work-lit', name: 'Finish a new Hermetics lesson', goal: 1, of: (d) => d.made ?? 0, work: true, when: (l) => Object.keys(workOf(l).done).length < WORK_LESSONS },
  { id: 'work-right', name: 'Get 5 parts of the Work right', goal: 5, of: (d) => d.work ?? 0, work: true, when: (l) => Object.keys(workOf(l).known).length >= 4 },
  { id: 'sky-practice', name: 'Practise on the Wheel', goal: 1, of: (d) => d.practice, sky: true, when: (l) => Object.keys(skyOf(l).known).length >= 4 },
];
/** How many lessons the Wheel has: kept here so that Home need not load the course to know. */
export const SKY_LESSONS = 70;
/** The same for the Tree, counting the lessons written so far. */
export const TREE_LESSONS = 60;
export const WORK_LESSONS = 52;
/** The quests that only the tarot Path can finish. */
const TAROT_ONLY = ['cod', 'symbols', 'practice'];
export const questById = (id: string) => QUESTS.find((q) => q.id === id)!;
export const QUEST_XP = 10, ALL_QUESTS_XP = 15;
const hash = (s: string) => { let h = 2166136261; for (const ch of s) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } h ^= h >>> 15; return h >>> 0; };
/** Turns the log over to a new day and picks its three quests, from those this learner can do. Someone learning astrology alone gets
 *  none that need the cards, and always one of the Wheel's own; `here` says that a course is being opened, before anything in it is done. */
export function openDay(l: LearnState, today: string, here?: CourseId): LearnState {
  l.day.q = l.day.q.filter((id) => QUESTS.some((x) => x.id === id));   // a quest this version does not know, from a newer one
  if (l.day.day === today && l.day.q.length) return l;
  const sky = !!l.sky?.xp || here === 'sky', tree = !!l.tree?.xp || here === 'tree', work = !!l.work?.xp || here === 'work', alone = (sky || tree || work) && !pathXp(l);
  const pool = QUESTS.filter((x) => (!x.sky || sky) && (!x.tree || tree) && (!x.work || work) && (!alone || !TAROT_ONLY.includes(x.id)) && (!x.when || x.when(l))).map((x) => ({ x, k: hash(`${today}|${x.id}`) })).sort((a, b) => a.k - b.k).map((o) => o.x);
  // both kinds of practice are finished by the same round, so only one of them is ever asked for
  const both = pool.filter((x) => x.id.endsWith('practice'))[1], from = pool.filter((x) => x !== both), mine = here && here !== 'tarot' ? from.find((x) => x[here]) : undefined, own = alone ? mine ?? from.find((x) => x.sky || x.tree || x.work) : undefined;
  l.day = { ...blankDay(today), q: (own ? [own, ...from.filter((x) => x !== own)] : from).slice(0, 3).map((x) => x.id) };
  return l;
}

// ---------- finishing ----------
export type Kind = 'lesson' | 'speed' | 'boss' | 'practice' | 'cod' | 'own';
export interface Result {
  /** The lesson, or null for practice and the card of the day. */
  id: string | null; kind: Kind;
  /** Right first time, out of how many; the longest run; symbols found first time. */
  right: number; of: number; run: number; symbols: number;
  /** Each card worked on, and whether it was missed. */
  cards: Record<string, boolean>;
  /** Taking a unit's last reading early: the lessons it would clear. */
  jump?: string[];
  /** A practice round with a name of its own. */
  round?: 'crossed';
  /** Where there was a fire to feed, a cup to fill, a vine to grow or candles to light: whether it was alight, or full, at the end. */
  feed?: { what: 'fire' | 'tide' | 'garden' | 'hall'; won: boolean };
  /** People named at the very first clue. */
  keen?: number;
}
export const JUMP_PASS = 0.8;
export interface Reward {
  xp: number; parts: [string, number][]; from: number; to: number;
  quests: string[]; allQuests: boolean; cards: { slug: string; was: Stage; now: Stage }[]; passed: boolean;
  /** Units finished with this round and rewarded, by number. */
  units: number[];
}

/** Where a course keeps its lessons, what is known and the units rewarded; the last lesson of each of its units; and what it calls a unit's last round. */
export interface Course { done: LearnState['done']; cards: LearnState['cards']; units: string[]; ends: string[]; boss?: string; gain?: (xp: number) => void; /** What to call a finished unit by its number, where units go by name. */ named?: (n: number) => string }
/** Records a finished round on a progress object that the caller saves, and says what it earned. Without `of` it is a round of the tarot Path. */
export function finish(p: Progress, r: Result, now = new Date(), of?: (l: LearnState) => Course, id: CourseId = of ? 'sky' : 'tarot'): Reward {
  const today = dayKey(now), l = openDay(learnOf(p), today, id), from = l.xp, d = l.day, c: Course = of?.(l) ?? { done: l.done, cards: l.cards, units: l.units, ends: UNIT_ENDS };
  const share = r.of ? r.right / r.of : 1, perfect = r.of > 0 && r.right === r.of && r.kind !== 'cod';
  const passed = !r.jump || share >= JUMP_PASS, again = !!r.id && !!c.done[r.id];
  const base = r.kind === 'cod' ? (d.cod ? 0 : 10) : !passed || again ? 5 : { lesson: 10, speed: 10, boss: 20, practice: 8, own: 30 }[r.kind];
  const parts: [string, number][] = [];
  if (base) parts.push([r.id?.startsWith('g-') ? 'Side quest' : { lesson: 'Lesson', speed: 'Speed round', boss: c.boss ?? 'Reading', practice: 'Practice', cod: 'Card of the day', own: 'Your own reading' }[r.kind], base]);
  if (perfect) parts.push(['No mistakes', 5]);
  if (r.kind === 'speed' && r.right >= 2) parts.push(['Quick hands', Math.min(10, Math.floor(r.right / 2))]);
  else if (r.run >= 5) parts.push([`${r.run} in a row`, Math.min(3, Math.floor(r.run / 5))]);

  if (r.keen) parts.push([r.keen === 1 ? 'Named at the first clue' : `${r.keen} named at the first clue`, Math.min(5, r.keen)]);

  // the secret things, before the last day is moved on
  const flag = (f: string) => { if (!l.flags.includes(f)) l.flags.push(f); };
  if (l.last && (Date.parse(today + 'T12:00:00Z') - Date.parse(l.last + 'T12:00:00Z')) / 864e5 >= 7) flag('return');
  if (now.getHours() < 4) flag('night');
  if (r.run >= 13) flag('thirteen');
  if (r.round === 'crossed' && perfect) flag('crossed');
  l.last = today;

  const fresh = r.id && !c.done[r.id] ? 1 : 0, known = Object.values(r.cards).filter((missed) => !missed).length;
  if (id === 'sky') { d.lit = (d.lit ?? 0) + fresh; d.sky = (d.sky ?? 0) + known; }
  if (id === 'tree') { d.kindled = (d.kindled ?? 0) + fresh; d.tree = (d.tree ?? 0) + known; }
  if (id === 'work') { d.made = (d.made ?? 0) + fresh; d.work = (d.work ?? 0) + known; }
  if (r.id && passed) for (const id of [r.id, ...(r.jump ?? [])]) {
    const was = c.done[id], mine = id === r.id;
    c.done[id] = { n: (was?.n ?? 0) + (mine ? 1 : 0), best: Math.max(was?.best ?? 0, mine ? share : 0) };
  }
  // units finished and not yet rewarded, which takes in any finished before there was a reward
  const ends = c.ends.flatMap((id, i) => (c.done[id] && !c.units.includes(id) ? [i + 1] : []));
  if (ends.length) { c.units.push(...ends.map((n) => c.ends[n - 1])); parts.push([c.named ? `${ends.map(c.named).join(', ')} finished` : ends.length > 1 ? `${ends.length} units finished` : `Unit ${ends[0]} finished`, ends.reduce((a, n) => a + unitXp(n), 0)]); }
  const cards: Reward['cards'] = [];
  for (const [slug, missed] of Object.entries(r.cards)) {
    const was = stageOf(c.cards[slug]);
    c.cards[slug] = practise(c.cards[slug], missed, today);
    cards.push({ slug, was, now: stageOf(c.cards[slug]) });
  }
  l.all.right += r.right; l.all.of += r.of; l.all.rounds++;
  l.top.run = Math.max(l.top.run, r.run);
  if (r.kind === 'speed') l.top.speed = Math.max(l.top.speed, r.right);
  if (perfect) l.perfects++;

  const earned = parts.reduce((a, [, n]) => a + n, 0);
  d.lessons++; d.xp += earned; d.right += r.right; d.run = Math.max(d.run, r.run); d.symbols += r.symbols;
  if (perfect) d.perfect++;
  if (r.kind === 'practice') d.practice++;
  if (r.kind === 'cod') d.cod = 1;
  const quests = d.q.filter((id) => !d.paid.includes(id) && questById(id).of(d) >= questById(id).goal);
  for (const id of quests) { d.paid.push(id); parts.push([`Quest: ${questById(id).name}`, QUEST_XP]); }
  const allQuests = quests.length > 0 && d.paid.length === d.q.length;
  if (allQuests) { l.questDays++; parts.push(['All three quests', ALL_QUESTS_XP]); }

  const xp = parts.reduce((a, [, n]) => a + n, 0);
  l.xp += xp; c.gain?.(xp); p.learn = l; practised(p, today);
  return { units: ends, xp, parts, from, to: l.xp, quests, allQuests, cards, passed };
}

// ---------- the courses ----------
export type CourseId = 'tarot' | 'sky' | 'tree' | 'work';
/** The courses that Home and the profile show. Alchemy joins them once more of it is written. */
export type ShownId = Exclude<CourseId, 'work'>;
const COURSE = 'orrery.course';
/** The course opened last, so that Home can offer it first; before there is one, the first of them that has been started. */
export function courseNow(): ShownId {
  let c: string | null = null; try { c = localStorage.getItem(COURSE); } catch { /* storage unavailable */ }
  if (c) return c === 'sky' || c === 'tree' ? c : 'tarot';
  const l = learnOf(loadProgress()); return pathXp(l) ? 'tarot' : l.sky?.xp ? 'sky' : l.tree?.xp ? 'tree' : 'tarot';
}
export function keepCourse(c: ShownId) { try { localStorage.setItem(COURSE, c); } catch { /* storage unavailable */ } }
