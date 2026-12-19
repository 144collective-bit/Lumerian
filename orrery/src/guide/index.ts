// The guide, assembled: the written entries joined to the facts the app already holds about each
// planet, sign, card and spread. Loaded only when a guide page is first opened.
import type { Block, Article, CardGuide } from './types';
import { PLANETS_INTRO, PLANETS } from './astro-planets';
import { SIGNS_INTRO, SIGN_ARTICLES } from './astro-signs';
import { HOUSES_INTRO, HOUSES, ASPECTS_INTRO, ASPECTS, ELEMENTS_INTRO, ELEMENTS } from './astro-houses';
import { DIGNITIES_INTRO, DIGNITIES, CYCLES_INTRO, CYCLES, READING_INTRO, READING } from './astro-craft';
import { MAJORS_INTRO, MAJORS } from './tarot-majors';
import { WANDS, CUPS } from './tarot-wands-cups';
import { SWORDS, PENTACLES } from './tarot-swords-pentacles';
import { HOWTO_INTRO, HOWTO, SPREAD_GUIDES, HISTORY_INTRO, HISTORY } from './tarot-craft';
import { STRUCTURE_INTRO, STRUCTURE } from './tarot-structure';
import { BODIES, SIGNS, DECK, ELEMENT_GLYPH, ELEMENT_QUALITIES, decanOf, type Element } from '../correspondences';
import { ASPECT_TYPES, type BodyId } from '../ephemeris';
import { cardInfo, treeWhy } from '../cards';
import { cardText } from '../lore';
import { SPREADS } from '../spreads';
import { ELEMENTS_INTRO as ALC_EL_INTRO, ELEMENT_ARTICLES, PRINCIPLES_INTRO, PRINCIPLE_ARTICLES, WORK_INTRO, WORK_ARTICLES, TAROT_INTRO, TAROT_ARTICLES, PRACTICE_INTRO, PRACTICE_ARTICLES, LESSONS_INTRO, LESSON_ARTICLES, RECAP_ARTICLE } from './alchemy';
import { ELEMENT_LORE, METALS, courtRankOf, qualities, signsOf, type Classical } from '../alchemy';
export { wheel, balance, quizHtml, alchemyAct, pickElement, dignityDemo, connectionMap, myWork, lessonCheck, selectOnMap, flashcardsHtml, recapHtml, aspectElements } from './alchemy-view';
export { agesFigure, agesAct, yearAtFrac } from './ages-view';

export type Book = 'astrology' | 'tarot' | 'alchemy';
/** An entry ready to show: the article, and what in the app it is about. */
export interface Node extends Article {
  glyph?: string;
  /** A picture for the entry (tarot cards). */
  img?: string;
  kind?: 'planet' | 'sign' | 'card' | 'spread' | 'aspect' | 'element' | 'balance' | 'quiz' | 'dignity' | 'map' | 'work' | 'lesson' | 'cards' | 'recap' | 'aspel' | 'ages';
  /** The body id, sign index, card slug, spread id or aspect angle the entry is about. */
  ref?: string;
  /** The same thing seen through each art, for the Alchemy book's "three lenses" box: [label, guide path or ""]. */
  lenses?: { astrology: Lens[]; tarot: Lens[]; alchemy: Lens[] };
}
export type Lens = [string, string];
export interface Section { id: string; title: string; glyph: string; blurb: string; intro: Block[]; nodes: Node[]; cards?: boolean }

const T = '︎';
const lower = (s: string) => s.toLowerCase();
const body = (id: BodyId) => BODIES[id];

// ---- astrology ----
function planetNode(a: Article): Node {
  const b = BODIES[a.id as BodyId] as (typeof BODIES)[BodyId] | undefined, facts = [...(a.facts ?? [])];
  if (b) {
    const add = (k: string, v?: string) => { if (v) facts.push([k, v.replace(/ — /g, ': ')]); };
    add('Metal', b.metal); add('Day', b.day); add('Colour', b.colour); add('Alchemical principle', b.principle);
    add('Tarot card', b.card ? b.card.title : undefined); add('Sphere on the Tree', b.sephirah); add('Hebrew letter', b.letter); add('Gods', b.deities);
  }
  const see = [...(a.see ?? [])];
  if (b?.metal) see.push(`alchemy/metals/${lower(b.metal)}`);
  if (b?.principle) see.push(`alchemy/principles/${lower(b.principle.split(' ')[0])}`);
  return { ...a, facts, see, glyph: b?.glyph ?? '⚳', kind: b ? 'planet' : undefined, ref: b ? a.id : undefined };
}
function signNode(a: Article, i: number): Node {
  const s = SIGNS[i], ruler = body(s.ruler).name + (s.modernRuler ? ` (modern: ${body(s.modernRuler).name})` : '');
  const decans = [0, 1, 2].map((k) => { const d = decanOf(i * 30 + k * 10 + 5); return `${d.ordinal} ${body(d.ruler).name} (${d.card.title})`; }).join(' · ');
  const facts: [string, string][] = [['Element', `${s.element}: ${ELEMENT_QUALITIES[s.element].replace('&', 'and')}`], ['Mode', s.modality], ['Ruler', ruler]];
  if (s.exalt) facts.push(['Exaltation', body(s.exalt).name]);
  facts.push(...(a.facts ?? []), ['Tarot card', s.card.title], ['Hebrew letter', s.letter], ['Alchemical stage', s.process], ['Decans', decans]);
  return { ...a, facts, glyph: s.glyph, kind: 'sign', ref: String(i) };
}
const ASPECT_ANGLE: Record<string, number> = { conjunction: 0, sextile: 60, square: 90, trine: 120, opposition: 180 };
function aspectNode(a: Article): Node {
  const angle = ASPECT_ANGLE[a.id], type = ASPECT_TYPES.find((t) => t.angle === angle);
  return type ? { ...a, glyph: type.glyph, kind: 'aspect', ref: String(angle) } : { ...a, glyph: a.id === 'patterns' ? '△' : a.id === 'orbs' ? '°' : '⚻' };
}
const ELEMENT_ID: Record<string, Element> = { fire: 'Fire', earth: 'Earth', air: 'Air', water: 'Water' };
const MODE_GLYPH: Record<string, string> = { cardinal: '↑', fixed: '□', mutable: '∿', polarity: '☯' + T };
const elementNode = (a: Article): Node => ({ ...a, glyph: ELEMENT_ID[a.id] ? ELEMENT_GLYPH[ELEMENT_ID[a.id]] : MODE_GLYPH[a.id], see: ELEMENT_ID[a.id] ? [`alchemy/elements/${a.id}`, ...(a.see ?? [])] : a.see });
const numbered = (list: Article[]): Node[] => list.map((a, i) => ({ ...a, glyph: String(i + 1) }));

// ---- tarot ----
const SUITS = ['wands', 'cups', 'swords', 'pentacles'] as const;
const NUMBER_ID = ['aces', 'twos', 'threes', 'fours', 'fives', 'sixes', 'sevens', 'eights', 'nines', 'tens', 'pages', 'knights', 'queens', 'kings'];
const CARD_GUIDES: Record<string, CardGuide> = { ...MAJORS, ...WANDS, ...CUPS, ...SWORDS, ...PENTACLES };

/** Trumps with a page of their own in the Alchemy book. */
const ALC_MAJOR: Record<number, string[]> = {
  0: ['alchemy/tarot/elemental-trumps'], 1: ['alchemy/principles/mercury'], 6: ['alchemy/tarot/alchemical-majors'], 12: ['alchemy/tarot/elemental-trumps'],
  13: ['alchemy/work/nigredo'], 14: ['alchemy/work/solve-coagula'], 15: ['alchemy/work/solve-coagula'], 16: ['alchemy/work/nigredo'], 17: ['alchemy/work/albedo'],
  18: ['alchemy/work/albedo'], 19: ['alchemy/work/citrinitas'], 20: ['alchemy/tarot/elemental-trumps'], 21: ['alchemy/work/rubedo'],
};
function cardNode(slug: string): Node {
  const g = CARD_GUIDES[slug], i = cardInfo(slug), c = i.card, [suit, num] = slug.split('-'), n = Number(num);
  const facts: [string, string][] = [['Number', suit === 'major' ? c.numeral : n <= 10 ? String(n) : c.title.split(' ')[0]]];
  const title = i.gdTitle ?? c.subtitle; if (title) facts.push(['Golden Dawn title', title]);
  facts.push(['Astrology', i.attribution.replace(/–/g, ' to ')]);
  if (i.element) facts.push(['Element', i.element]);
  if (i.path) facts.push(['Hebrew letter', `${i.path.letter}, path ${i.path.path}`]);
  if (i.sephirah) facts.push(['Sphere on the Tree', `${i.sephirah.name} (${i.sephirah.meaning})`]);
  if (i.world) facts.push(['World', i.world]);
  facts.push(['Upright', i.upright], ['Reversed', i.reversed]);
  const see: string[] = [];
  if (i.kind === 'planet' && i.body) see.push(`astrology/planets/${i.body}`);
  if (i.sign !== undefined) see.push(`astrology/signs/${lower(SIGNS[i.sign].name)}`);
  if (i.kind === 'decan' && i.body) see.push(`astrology/planets/${i.body}`, 'tarot/structure/decans');
  if (i.kind === 'element' && i.element) see.push(`astrology/elements/${lower(i.element)}`);
  if (suit !== 'major') see.push(`tarot/structure/${suit}`, `tarot/structure/${NUMBER_ID[n - 1]}`);
  else see.push('tarot/structure/fools-journey');
  if (suit !== 'major' && (n === 1 || n > 10)) see.push(n === 1 ? 'alchemy/tarot/aces' : 'alchemy/tarot/courts');
  if (suit === 'major' && ALC_MAJOR[n]) see.push(...ALC_MAJOR[n]);
  const blocks: Block[] = g ? [
    { h: 'The picture', p: g.image }, { h: 'Upright', p: g.meaning }, { h: 'Reversed', p: [g.reversed] },
    { h: 'In love', p: [g.love] }, { h: 'In work and money', p: [g.work] }, { h: 'In the inner life', p: [g.spirit] }, { h: 'What it advises', p: [g.advice] },
  ] : [];
  blocks.push({ h: 'On the Tree of Life', p: [treeWhy(i)] });
  return { id: slug, title: c.title, kicker: cardText(slug), keywords: i.upright, facts, body: blocks, see, glyph: c.glyph, img: `tarot/${slug}.webp`, kind: 'card', ref: slug };
}
const cardsOf = (suit: string) => DECK.filter((c) => c.slug.startsWith(suit + '-')).map((c) => cardNode(c.slug));
const structure = (id: string) => STRUCTURE.find((a) => a.id === id);

function spreadNodes(): Node[] {
  return SPREADS.map((s) => {
    const g = SPREAD_GUIDES[s.id];
    return {
      id: s.id, title: s.name, kicker: g?.kicker ?? '', facts: [['Cards', String(s.positions.length)]] as [string, string][], kind: 'spread' as const, ref: s.id, glyph: String(s.positions.length),
      body: [...(g?.body ?? []), { h: 'The positions', p: s.positions.map((name, k) => `${k + 1}. ${name}. ${g?.positions[k] ?? ''}`) }, ...(g?.tip ? [{ h: 'A tip', p: [g.tip] }] : [])],
      see: ['tarot/reading/laying-out', 'tarot/reading/combinations'],
    };
  });
}

const SUIT_GLYPHS: Record<string, string> = { wands: ELEMENT_GLYPH.Fire, cups: ELEMENT_GLYPH.Water, swords: ELEMENT_GLYPH.Air, pentacles: ELEMENT_GLYPH.Earth };
const SUIT_BLURB: Record<string, string> = { wands: 'Fire: will, energy and enterprise', cups: 'Water: feeling, love and imagination', swords: 'Air: thought, truth and conflict', pentacles: 'Earth: body, work and money' };
const STRUCT_ALC: Record<string, string[]> = {
  wands: ['alchemy/elements/fire', 'alchemy/tarot/suits'], cups: ['alchemy/elements/water', 'alchemy/tarot/suits'], swords: ['alchemy/elements/air', 'alchemy/tarot/suits'], pentacles: ['alchemy/elements/earth', 'alchemy/tarot/suits'],
  aces: ['alchemy/tarot/aces'], pages: ['alchemy/tarot/courts'], knights: ['alchemy/tarot/courts'], queens: ['alchemy/tarot/courts'], kings: ['alchemy/tarot/courts'], 'fools-journey': ['alchemy/tarot/alchemical-majors'],
};
const STRUCT_GLYPH = (a: Article, i: number): string => (SUIT_GLYPHS[a.id] ?? (i >= 4 && i < 14 ? String(i - 3) : { pages: 'P', knights: 'Kn', queens: 'Q', kings: 'K', 'fools-journey': '0', decans: '36' }[a.id] ?? '✦'));

// ---- alchemy ----
const ALC_ELEMENT: Record<string, Element> = { fire: 'Fire', air: 'Air', water: 'Water', earth: 'Earth' };
function alcElement(a: Article): Node {
  const e = ALC_ELEMENT[a.id];
  if (!e) return a.id === 'aspects' ? { ...a, glyph: '△', kind: 'aspel' } : { ...a, glyph: a.id === 'spirit' ? '✦' : a.id === 'qualities' ? '◇' : '↻' };
  const L = ELEMENT_LORE[e], facts: [string, string][] = [
    ['Qualities', qualities(e)], ['Signs', signsOf(e).map(({ s }) => `${s.name} (${lower(s.modality)})`).join(', ')],
    ['Tarot suit', L.suit[0].toUpperCase() + L.suit.slice(1)], ['Elemental trump', DECK.find((c) => c.slug === L.trump)!.title],
    ['Hebrew letter', L.letter], ['Temperament', `${L.temperament} (${lower(L.humour)})`], ['Season and quarter', `${L.season}, ${L.direction}`],
  ];
  return { ...a, facts, glyph: ELEMENT_GLYPH[e], kind: 'element', ref: e, lenses: elementLenses(e) };
}
const major = (slug: string): Lens => [DECK.find((c) => c.slug === slug)!.title, `tarot/majors/${slug}`];
const RANK = { 11: 'pages', 12: 'knights', 13: 'queens', 14: 'kings' } as Record<number, string>;
const PRINCIPLE_OF: Record<Element, Lens> = { Fire: ['Sulphur, the soul', 'alchemy/principles/sulphur'], Air: ['Mercury, the spirit', 'alchemy/principles/mercury'], Water: ['Mercury, the spirit', 'alchemy/principles/mercury'], Earth: ['Salt, the body', 'alchemy/principles/salt'] };
const STAGE_OF: Record<Element, Lens> = { Fire: ['Calcination: burning down', 'alchemy/work/calcination'], Air: ['Sublimation: lifting up', 'alchemy/work/calcination'], Water: ['Solution: dissolving', 'alchemy/work/solve-coagula'], Earth: ['Coagulation: making it last', 'alchemy/work/coagulation'] };
/** An element through the three arts: its signs, its cards, and its place in the Work. */
function elementLenses(e: Element): Node['lenses'] {
  const L = ELEMENT_LORE[e], suit = L.suit, Suit = suit[0].toUpperCase() + suit.slice(1), rank = RANK[courtRankOf(e)];
  return {
    astrology: [...signsOf(e).map(({ s }): Lens => [`${s.glyph} ${s.name}`, `astrology/signs/${s.name.toLowerCase()}`]), [`${e} in a chart`, `astrology/elements/${e.toLowerCase()}`]],
    tarot: [[`The suit of ${Suit}`, `tarot/structure/${suit}`], [`Ace of ${Suit}, its root`, `tarot/${suit}/${suit}-01`], major(L.trump), ...signsOf(e).map(({ s }) => major(s.card.slug)), [`The ${rank[0].toUpperCase() + rank.slice(1)}, ${lower(e)} in every suit`, `tarot/structure/${rank}`]],
    alchemy: [[`${ELEMENT_GLYPH[e]} ${qualities(e)}`, 'alchemy/elements/qualities'], PRINCIPLE_OF[e], STAGE_OF[e], [`${L.temperament} temperament`, '']],
  };
}
/** A metal through the three arts: its planet and signs, its trump and decans, and its stage of the Work. */
function metalLenses(id: Classical): Node['lenses'] {
  const m = METALS[id], b = BODIES[id], ruled = SIGNS.filter((s) => s.ruler === id);
  const decans = Array.from({ length: 36 }, (_, i) => decanOf(i * 10 + 5)).filter((d) => d.ruler === id);
  const stage = METAL_STAGE[m.id];
  return {
    astrology: [[`${b.glyph} ${b.name}`, `astrology/planets/${id}`], ...ruled.map((s): Lens => [`${s.glyph} ${s.name}, its sign`, `astrology/signs/${s.name.toLowerCase()}`]), [`${b.day ?? ''}`, '']].filter((x) => x[0]) as Lens[],
    tarot: [major(m.trump), ...decans.slice(0, 3).map((d): Lens => [d.card.title, `tarot/${d.card.slug.split('-')[0]}/${d.card.slug}`]), ...(decans.length > 3 ? [[`and ${decans.length - 3} more decans`, ''] as Lens] : [])],
    alchemy: [[`${m.name}: ${m.virtue}`, ''], stage],
  };
}
const METAL_STAGE: Record<string, Lens> = {
  lead: ['Nigredo, the blackening', 'alchemy/work/nigredo'], tin: ['Albedo, the whitening', 'alchemy/work/albedo'], iron: ['Solve et coagula', 'alchemy/work/solve-coagula'],
  gold: ['Rubedo, the reddening', 'alchemy/work/rubedo'], copper: ['Albedo, the whitening', 'alchemy/work/albedo'], quicksilver: ['Solve et coagula', 'alchemy/work/solve-coagula'], silver: ['Albedo, the whitening', 'alchemy/work/albedo'],
};
const METAL_BODY: Record<string, BodyId> = { lead: 'saturn', tin: 'jupiter', iron: 'mars', gold: 'sun', copper: 'venus', quicksilver: 'mercury', silver: 'moon' };
const PRINCIPLE_GLYPH: Record<string, string> = { sulphur: '🜍', mercury: '☿', salt: '🜔', 'as-above': '⚝' };
function alcPrinciple(a: Article): Node {
  const id = METAL_BODY[a.id];
  if (!id) return { ...a, glyph: PRINCIPLE_GLYPH[a.id] ?? '✦' };
  const b = BODIES[id], facts: [string, string][] = [['Planet', b.name], ['Day', b.day ?? ''], ['Colour', b.colour ?? '']];
  if (b.card) facts.push(['Tarot card', b.card.title]);
  return { ...a, facts, glyph: b.glyph, kind: 'planet', ref: id, lenses: metalLenses(id as Classical) };
}
const WORK_GLYPH: Record<string, string> = { nigredo: '●', albedo: '○', citrinitas: '◐', rubedo: '◉', 'solve-coagula': '⇅', calcination: '12', coagulation: '▣' };
const ALC_TAROT_GLYPH: Record<string, string> = { suits: '♣' + T, courts: '♛' + T, aces: 'A', 'elemental-trumps': '0', 'alchemical-majors': '✦', dignities: '⚖' + T };
const PRACTICE_KIND: Record<string, [string, Node['kind']]> = { quiz: ['?', 'quiz'], 'my-elements': ['◑', 'balance'], map: ['✺', 'map'], 'my-work': ['◉', 'work'], flashcards: ['⧉', 'cards'] };
const practice = (a: Article): Node => ({ ...a, glyph: PRACTICE_KIND[a.id]?.[0] ?? '◎', kind: PRACTICE_KIND[a.id]?.[1] });

export const GUIDE: Record<Book, Section[]> = {
  astrology: [
    { id: 'planets', title: 'The planets', glyph: '☉', blurb: 'What moves: the Sun, Moon, planets and points', intro: PLANETS_INTRO, nodes: PLANETS.map(planetNode) },
    { id: 'signs', title: 'The signs', glyph: '♈' + T, blurb: 'The twelve styles of the zodiac', intro: SIGNS_INTRO, nodes: SIGN_ARTICLES.map(signNode) },
    { id: 'houses', title: 'The houses', glyph: '⌂', blurb: 'Twelve areas of life, set by time and place', intro: HOUSES_INTRO, nodes: numbered(HOUSES) },
    { id: 'aspects', title: 'The aspects', glyph: '△', blurb: 'The angles between planets, orbs and patterns', intro: ASPECTS_INTRO, nodes: ASPECTS.map(aspectNode) },
    { id: 'elements', title: 'Elements and modes', glyph: ELEMENT_GLYPH.Fire, blurb: 'Fire, earth, air and water; cardinal, fixed and mutable', intro: ELEMENTS_INTRO, nodes: ELEMENTS.map(elementNode) },
    { id: 'dignities', title: 'Dignities', glyph: '♛' + T, blurb: 'How strong a planet is where it stands', intro: DIGNITIES_INTRO, nodes: numbered(DIGNITIES) },
    { id: 'cycles', title: 'Transits and cycles', glyph: '↻', blurb: 'Transits, retrogrades, returns, eclipses and the Moon', intro: CYCLES_INTRO, nodes: numbered(CYCLES).map((n) => (n.id === 'precession' ? { ...n, kind: 'ages' as const } : n)) },
    { id: 'reading', title: 'Reading a chart', glyph: '◎', blurb: 'A method, step by step, for your own chart', intro: READING_INTRO, nodes: numbered(READING) },
  ],
  tarot: [
    { id: 'majors', title: 'The Major Arcana', glyph: '✦', blurb: 'The twenty-two trumps, from the Fool to the World', intro: MAJORS_INTRO, nodes: cardsOf('major'), cards: true },
    ...SUITS.map((s) => ({ id: s, title: `The suit of ${s[0].toUpperCase() + s.slice(1)}`, glyph: SUIT_GLYPHS[s], blurb: SUIT_BLURB[s], intro: (structure(s)?.body ?? []).slice(0, 1), nodes: cardsOf(s), cards: true })),
    { id: 'structure', title: 'Suits, numbers and courts', glyph: '☷', blurb: 'The system behind the seventy-eight cards', intro: STRUCTURE_INTRO, nodes: STRUCTURE.map((a, i) => ({ ...a, glyph: STRUCT_GLYPH(a, i), see: [...(a.see ?? []), ...(STRUCT_ALC[a.id] ?? [])] })) },
    { id: 'reading', title: 'How to read', glyph: '◎', blurb: 'From the first shuffle to a reading you can trust', intro: HOWTO_INTRO, nodes: numbered(HOWTO) },
    { id: 'spreads', title: 'Spreads', glyph: '▦', blurb: 'Twelve layouts, position by position, ready to draw', intro: [{ p: ['A spread gives each card a job. Choose the smallest one that fits the question: a single card for a day, three for a situation, a larger layout when a matter has many sides. Every spread here can be drawn in the app, and each reading is kept with the sky at that moment.'] }], nodes: spreadNodes() },
    { id: 'history', title: 'History and traditions', glyph: '⧖', blurb: 'From a card game in Italy to the decks of today', intro: HISTORY_INTRO, nodes: numbered(HISTORY) },
  ],
  alchemy: [
    { id: 'lessons', title: 'Start here: ten lessons', glyph: '①', blurb: 'A guided path through the three arts, each lesson ending with a check', intro: LESSONS_INTRO, nodes: [...LESSON_ARTICLES.map((a, k) => ({ ...a, glyph: String(k + 1), kind: 'lesson' as const, ref: a.id })), { ...RECAP_ARTICLE, glyph: '▦', kind: 'recap' as const }] },
    { id: 'elements', title: 'The elements', glyph: ELEMENT_GLYPH.Fire, blurb: 'Fire, Air, Water, Earth and Spirit, and how they turn', intro: ALC_EL_INTRO, nodes: ELEMENT_ARTICLES.map(alcElement) },
    { id: 'principles', title: 'Three principles', glyph: '🜍', blurb: 'Sulphur, Mercury and Salt: soul, spirit and body', intro: PRINCIPLES_INTRO, nodes: PRINCIPLE_ARTICLES.filter((a) => !METAL_BODY[a.id]).map(alcPrinciple) },
    { id: 'metals', title: 'The seven metals', glyph: '☉', blurb: 'Lead to gold, each ruled by a planet', intro: [{ p: ['Each of the seven planets the ancients could see rules a metal, from Saturn’s lead, the heaviest and dullest, to the Sun’s gold, which never tarnishes. The order is a ladder of refinement, and also a map of the soul: every chart has all seven, and the Work is to bring each one to its best.'] }], nodes: PRINCIPLE_ARTICLES.filter((a) => METAL_BODY[a.id]).map(alcPrinciple) },
    { id: 'work', title: 'The Great Work', glyph: '◉', blurb: 'Black, white, yellow, red, and the twelve operations', intro: WORK_INTRO, nodes: WORK_ARTICLES.map((a) => ({ ...a, glyph: WORK_GLYPH[a.id] ?? '✦' })) },
    { id: 'tarot', title: 'Tarot as alchemy', glyph: '♣' + T, blurb: 'Suits, courts, Aces and the alchemical trumps', intro: TAROT_INTRO, nodes: TAROT_ARTICLES.map((a) => ({ ...a, glyph: ALC_TAROT_GLYPH[a.id] ?? '✦', kind: a.id === 'dignities' ? ('dignity' as const) : undefined })) },
    { id: 'practice', title: 'Practice', glyph: '◑', blurb: 'Your elements, the connection map, your Great Work, a method, flashcards and a quiz', intro: PRACTICE_INTRO, nodes: PRACTICE_ARTICLES.map(practice) },
  ],
};

/** The section and entry a path such as "planets/mars" leads to. */
export function find(book: Book, path: string): { section?: Section; node?: Node; index: number } {
  const [sid, nid] = path.split('/'), section = GUIDE[book].find((s) => s.id === sid);
  const index = section && nid ? section.nodes.findIndex((n) => n.id === nid) : -1;
  return { section, node: index >= 0 ? section!.nodes[index] : undefined, index };
}
/** Whether a "book/section/entry" path (as used in `see`) exists. */
export function resolve(full: string): { book: Book; section: Section; node: Node } | null {
  const [book, ...rest] = full.split('/'), b = book as Book;
  if (!GUIDE[b]) return null;
  const { section, node } = find(b, rest.join('/'));
  return section && node ? { book: b, section, node } : null;
}
/** Entries whose title, key words or summary contain every word of the query. */
export function search(book: Book, query: string): { section: Section; node: Node }[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean), out: { section: Section; node: Node; score: number }[] = [];
  if (!words.length) return [];
  for (const section of GUIDE[book]) for (const node of section.nodes) {
    const title = node.title.toLowerCase(), rest = `${node.keywords ?? ''} ${node.kicker}`.toLowerCase();
    if (words.every((w) => title.includes(w) || rest.includes(w))) out.push({ section, node, score: words.every((w) => title.includes(w)) ? (title.startsWith(words[0]) ? 0 : 1) : 2 });
  }
  return out.sort((a, b) => a.score - b.score).slice(0, 40);
}
