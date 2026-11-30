// Golden Dawn correspondences: planets, signs, decans, tarot, alchemy.
import type { BodyId } from './ephemeris';

const T = '︎'; // force text (non-emoji) glyph rendering

export type Element = 'Fire' | 'Earth' | 'Air' | 'Water';
export const ELEMENT_GLYPH: Record<Element, string> = { Fire: '🜂', Earth: '🜃', Air: '🜁', Water: '🜄' };
export const ELEMENT_QUALITIES: Record<Element, string> = {
  Fire: 'hot & dry', Earth: 'cold & dry', Air: 'hot & moist', Water: 'cold & moist',
};
const SUIT: Record<Element, string> = { Fire: 'Wands', Water: 'Cups', Air: 'Swords', Earth: 'Pentacles' };

export interface TarotCard { slug: string; numeral: string; title: string; subtitle?: string; glyph: string; meaning: string }

export interface Sign {
  name: string; glyph: string; element: Element; modality: 'Cardinal' | 'Fixed' | 'Mutable';
  ruler: BodyId; modernRuler?: BodyId; exalt?: BodyId; process: string; card: TarotCard; letter: string;
}

const MAJOR_MEANINGS = [
  'Beginnings · a leap of faith · innocence', 'Will · skill · manifestation', 'Intuition · mystery · inner knowing',
  'Abundance · nurture · fertility', 'Authority · structure · order', 'Tradition · teaching · belief',
  'Union · choice · harmony', 'Drive · victory · self-mastery', 'Courage · patience · gentle power',
  'Solitude · search · inner light', 'Cycles · fate · a turning point', 'Balance · truth · consequence',
  'Surrender · pause · a new view', 'Ending · transformation · release', 'Blending · moderation · alchemy',
  'Bondage · appetite · shadow', 'Upheaval · revelation · breakthrough', 'Hope · renewal · guidance',
  'Dreams · illusion · the unconscious', 'Vitality · joy · clarity', 'Awakening · reckoning · rebirth',
  'Completion · wholeness · arrival',
];
const major = (n: number, numeral: string, title: string, glyph: string): TarotCard =>
  ({ slug: `major-${String(n).padStart(2, '0')}`, numeral, title, glyph, meaning: MAJOR_MEANINGS[n] });

export const SIGNS: Sign[] = [
  { name: 'Aries', glyph: '♈' + T, element: 'Fire', modality: 'Cardinal', ruler: 'mars', exalt: 'sun', process: 'Calcination', letter: 'Heh', card: major(4, 'IV', 'The Emperor', '♈' + T) },
  { name: 'Taurus', glyph: '♉' + T, element: 'Earth', modality: 'Fixed', ruler: 'venus', exalt: 'moon', process: 'Congelation', letter: 'Vav', card: major(5, 'V', 'The Hierophant', '♉' + T) },
  { name: 'Gemini', glyph: '♊' + T, element: 'Air', modality: 'Mutable', ruler: 'mercury', process: 'Fixation', letter: 'Zayin', card: major(6, 'VI', 'The Lovers', '♊' + T) },
  { name: 'Cancer', glyph: '♋' + T, element: 'Water', modality: 'Cardinal', ruler: 'moon', exalt: 'jupiter', process: 'Dissolution', letter: 'Cheth', card: major(7, 'VII', 'The Chariot', '♋' + T) },
  { name: 'Leo', glyph: '♌' + T, element: 'Fire', modality: 'Fixed', ruler: 'sun', process: 'Digestion', letter: 'Teth', card: major(8, 'VIII', 'Strength', '♌' + T) },
  { name: 'Virgo', glyph: '♍' + T, element: 'Earth', modality: 'Mutable', ruler: 'mercury', exalt: 'mercury', process: 'Distillation', letter: 'Yod', card: major(9, 'IX', 'The Hermit', '♍' + T) },
  { name: 'Libra', glyph: '♎' + T, element: 'Air', modality: 'Cardinal', ruler: 'venus', exalt: 'saturn', process: 'Sublimation', letter: 'Lamed', card: major(11, 'XI', 'Justice', '♎' + T) },
  { name: 'Scorpio', glyph: '♏' + T, element: 'Water', modality: 'Fixed', ruler: 'mars', modernRuler: 'pluto', process: 'Separation', letter: 'Nun', card: major(13, 'XIII', 'Death', '♏' + T) },
  { name: 'Sagittarius', glyph: '♐' + T, element: 'Fire', modality: 'Mutable', ruler: 'jupiter', process: 'Ceration', letter: 'Samekh', card: major(14, 'XIV', 'Temperance', '♐' + T) },
  { name: 'Capricorn', glyph: '♑' + T, element: 'Earth', modality: 'Cardinal', ruler: 'saturn', exalt: 'mars', process: 'Fermentation', letter: 'Ayin', card: major(15, 'XV', 'The Devil', '♑' + T) },
  { name: 'Aquarius', glyph: '♒' + T, element: 'Air', modality: 'Fixed', ruler: 'saturn', modernRuler: 'uranus', process: 'Multiplication', letter: 'Tzaddi', card: major(17, 'XVII', 'The Star', '♒' + T) },
  { name: 'Pisces', glyph: '♓' + T, element: 'Water', modality: 'Mutable', ruler: 'jupiter', modernRuler: 'neptune', exalt: 'venus', process: 'Projection', letter: 'Qoph', card: major(18, 'XVIII', 'The Moon', '♓' + T) },
];

export interface BodyLore {
  name: string; glyph: string; kind: 'luminary' | 'planet' | 'modern' | 'minor' | 'point' | 'earth';
  blurb: string;
  card?: TarotCard; cardNote?: string;
  metal?: string; principle?: string; day?: string; colour?: string;
  sephirah?: string; letter?: string; deities?: string;
}

export const BODIES: Record<BodyId, BodyLore> = {
  sun: { name: 'Sun', glyph: '☉', kind: 'luminary', blurb: 'The vital spirit, the self and its will.',
    card: major(19, 'XIX', 'The Sun', '☉'), metal: 'Gold', principle: 'Sulphur — the soul', day: 'Sunday', colour: 'Orange',
    sephirah: 'Tiphareth (6) — Beauty', letter: 'Resh', deities: 'Helios · Sol · Ra · Shamash' },
  moon: { name: 'Moon', glyph: '☽', kind: 'luminary', blurb: 'The reflecting soul: memory, tides and instinct.',
    card: major(2, 'II', 'The High Priestess', '☽'), metal: 'Silver', principle: 'Salt — the body', day: 'Monday', colour: 'Blue',
    sephirah: 'Yesod (9) — Foundation', letter: 'Gimel', deities: 'Selene · Luna · Khonsu · Sin' },
  mercury: { name: 'Mercury', glyph: '☿', kind: 'planet', blurb: 'Mind, speech and the messenger between worlds.',
    card: major(1, 'I', 'The Magician', '☿'), metal: 'Quicksilver', principle: 'Mercury — the spirit', day: 'Wednesday', colour: 'Yellow',
    sephirah: 'Hod (8) — Splendour', letter: 'Beth', deities: 'Hermes · Mercurius · Thoth · Nabu' },
  venus: { name: 'Venus', glyph: '♀' + T, kind: 'planet', blurb: 'Attraction, harmony and the pleasure of form.',
    card: major(3, 'III', 'The Empress', '♀' + T), metal: 'Copper', day: 'Friday', colour: 'Emerald green',
    sephirah: 'Netzach (7) — Victory', letter: 'Daleth', deities: 'Aphrodite · Venus · Hathor · Ishtar' },
  earth: { name: 'Earth', glyph: '🜨', kind: 'earth', blurb: 'The observer’s ground. Every sign in this orrery is measured from here.',
    sephirah: 'Malkuth (10) — Kingdom', deities: 'Gaia · Terra · Geb · Ki' },
  mars: { name: 'Mars', glyph: '♂' + T, kind: 'planet', blurb: 'Force, severance and the courage to act.',
    card: major(16, 'XVI', 'The Tower', '♂' + T), metal: 'Iron', day: 'Tuesday', colour: 'Scarlet',
    sephirah: 'Geburah (5) — Severity', letter: 'Peh', deities: 'Ares · Mars · Horus · Nergal' },
  jupiter: { name: 'Jupiter', glyph: '♃', kind: 'planet', blurb: 'Expansion, law, fortune and generosity.',
    card: major(10, 'X', 'Wheel of Fortune', '♃'), metal: 'Tin', day: 'Thursday', colour: 'Violet',
    sephirah: 'Chesed (4) — Mercy', letter: 'Kaph', deities: 'Zeus · Iuppiter · Amun · Marduk' },
  saturn: { name: 'Saturn', glyph: '♄', kind: 'planet', blurb: 'Limit, time, structure and the weight of matter.',
    card: major(21, 'XXI', 'The World', '♄'), metal: 'Lead', day: 'Saturday', colour: 'Indigo',
    sephirah: 'Binah (3) — Understanding', letter: 'Tau', deities: 'Kronos · Saturnus · Sobek · Ninurta' },
  uranus: { name: 'Uranus', glyph: '♅', kind: 'modern', blurb: 'Rupture, invention and sudden awakening.',
    card: major(0, '0', 'The Fool', '♅'), cardNote: 'Modern attribution (the Golden Dawn gave this card to elemental Air).', letter: 'Aleph', deities: 'Ouranos · Caelus' },
  neptune: { name: 'Neptune', glyph: '♆', kind: 'modern', blurb: 'Dissolution, dream and the boundless.',
    card: major(12, 'XII', 'The Hanged Man', '♆'), cardNote: 'Modern attribution (the Golden Dawn gave this card to elemental Water).', letter: 'Mem', deities: 'Poseidon · Neptunus' },
  pluto: { name: 'Pluto', glyph: '♇', kind: 'modern', blurb: 'Death, the underworld and regeneration.',
    card: major(20, 'XX', 'Judgement', '♇'), cardNote: 'Modern attribution (the Golden Dawn gave this card to elemental Fire).', letter: 'Shin', deities: 'Hades · Pluto · Osiris' },
  chiron: { name: 'Chiron', glyph: '⚷', kind: 'minor', blurb: 'The wounded healer; the bridge between Saturn and Uranus.', deities: 'Kheiron the centaur' },
  ceres: { name: 'Ceres', glyph: '⚳', kind: 'minor', blurb: 'Nurture, grain, loss and return.', deities: 'Demeter · Ceres' },
  pallas: { name: 'Pallas', glyph: '⚴', kind: 'minor', blurb: 'Strategy, craft and pattern-seeing wisdom.', deities: 'Pallas Athena · Minerva' },
  juno: { name: 'Juno', glyph: '⚵', kind: 'minor', blurb: 'Covenant, partnership and fidelity.', deities: 'Hera · Iuno' },
  vesta: { name: 'Vesta', glyph: '⚶', kind: 'minor', blurb: 'The hearth flame: devotion and focus.', deities: 'Hestia · Vesta' },
  node: { name: 'North Node', glyph: '☊', kind: 'point', blurb: 'Caput Draconis — the Dragon’s Head, where the Moon rises across the Sun’s path.' },
  snode: { name: 'South Node', glyph: '☋', kind: 'point', blurb: 'Cauda Draconis — the Dragon’s Tail, where the Moon descends.' },
  lilith: { name: 'Black Moon Lilith', glyph: '⚸', kind: 'point', blurb: 'The mean lunar apogee: the Moon’s farthest, empty focus.' },
};

const CHALDEAN: BodyId[] = ['mars', 'sun', 'venus', 'mercury', 'moon', 'saturn', 'jupiter'];
const MINOR_TITLES: Record<string, string[]> = {
  Wands: ['Dominion', 'Established Strength', 'Perfected Work', 'Strife', 'Victory', 'Valour', 'Swiftness', 'Great Strength', 'Oppression'],
  Cups: ['Love', 'Abundance', 'Blended Pleasure', 'Loss in Pleasure', 'Pleasure', 'Illusionary Success', 'Abandoned Success', 'Material Happiness', 'Perfected Success'],
  Swords: ['Peace Restored', 'Sorrow', 'Rest from Strife', 'Defeat', 'Earned Success', 'Unstable Effort', 'Shortened Force', 'Despair and Cruelty', 'Ruin'],
  Pentacles: ['Harmonious Change', 'Material Works', 'Earthly Power', 'Material Trouble', 'Material Success', 'Success Unfulfilled', 'Prudence', 'Material Gain', 'Wealth'],
};
const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];
const SUIT_GLYPH: Record<string, string> = { Wands: '🜂', Cups: '🜄', Swords: '🜁', Pentacles: '🜃' };

export interface Decan { index: number; ordinal: string; ruler: BodyId; card: TarotCard }

export function decanOf(lon: number): Decan {
  const index = Math.floor(lon / 10) % 36;
  const sign = SIGNS[Math.floor(index / 3)];
  const within = index % 3;
  const base = sign.modality === 'Cardinal' ? 2 : sign.modality === 'Fixed' ? 5 : 8;
  const num = base + within;
  const suit = SUIT[sign.element];
  return {
    index, ordinal: ['First', 'Second', 'Third'][within], ruler: CHALDEAN[index % 7],
    card: {
      slug: `${suit.toLowerCase()}-${String(num).padStart(2, '0')}`, numeral: ROMAN[num],
      title: `${num} of ${suit}`, subtitle: `Lord of ${MINOR_TITLES[suit][num - 2]}`, glyph: SUIT_GLYPH[suit],
      meaning: `${MINOR_TITLES[suit][num - 2]} · ${sign.element} of ${sign.name} · ${['first', 'second', 'third'][within]} decan`,
    },
  };
}

export const signOf = (lon: number) => SIGNS[Math.floor((((lon % 360) + 360) % 360) / 30)];

export function formatDegree(lon: number): string {
  const within = (((lon % 360) + 360) % 360) % 30;
  let d = Math.floor(within), m = Math.floor((within - d) * 60);
  return `${d}°${String(m).padStart(2, '0')}′`;
}

/** Essential dignity of a body in a sign, if any. */
export function dignity(id: BodyId, signIndex: number): string | null {
  const s = SIGNS[signIndex], opp = SIGNS[(signIndex + 6) % 12];
  if (s.ruler === id || s.modernRuler === id) return 'Domicile — at home, at full strength';
  if (s.exalt === id) return 'Exaltation — honoured, elevated';
  if (opp.ruler === id || opp.modernRuler === id) return 'Detriment — away from home, strained';
  if (opp.exalt === id) return 'Fall — humbled, weakened';
  return null;
}

// ---- the full deck (for the card of the day) ----
const MAJOR_TITLES = ['The Fool', 'The Magician', 'The High Priestess', 'The Empress', 'The Emperor', 'The Hierophant', 'The Lovers', 'The Chariot', 'Strength', 'The Hermit', 'Wheel of Fortune',
  'Justice', 'The Hanged Man', 'Death', 'Temperance', 'The Devil', 'The Tower', 'The Star', 'The Moon', 'The Sun', 'Judgement', 'The World'];
const MAJOR_NUMERALS = ['0', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI', 'XVII', 'XVIII', 'XIX', 'XX', 'XXI'];
const SUIT_ELEMENT: Record<string, Element> = { Wands: 'Fire', Cups: 'Water', Swords: 'Air', Pentacles: 'Earth' };
const COURT = [['Page', 'Messenger · student · first steps in'], ['Knight', 'Movement · pursuit · the drive of'], ['Queen', 'Inner mastery · care · the depth of'], ['King', 'Outer mastery · authority · command of']];

export const DECK: TarotCard[] = [
  ...MAJOR_TITLES.map((title, n) => ({ slug: `major-${String(n).padStart(2, '0')}`, numeral: MAJOR_NUMERALS[n], title, glyph: '✦', meaning: MAJOR_MEANINGS[n] })),
  ...Object.keys(SUIT_ELEMENT).flatMap((suit) => {
    const el = SUIT_ELEMENT[suit], slug = (n: number) => `${suit.toLowerCase()}-${String(n).padStart(2, '0')}`;
    return [
      { slug: slug(1), numeral: 'A', title: `Ace of ${suit}`, glyph: SUIT_GLYPH[suit], meaning: `Root of the powers of ${el} · a seed · pure potential` },
      ...MINOR_TITLES[suit].map((t, i) => ({ slug: slug(i + 2), numeral: ROMAN[i + 2], title: `${i + 2} of ${suit}`, subtitle: `Lord of ${t}`, glyph: SUIT_GLYPH[suit], meaning: `${t} · ${el}` })),
      ...COURT.map(([rank, m], i) => ({ slug: slug(11 + i), numeral: rank[0], title: `${rank} of ${suit}`, glyph: SUIT_GLYPH[suit], meaning: `${m} ${el}` })),
    ];
  }),
];

/** Classical essential dignities, as a short label for tables. */
export function dignityLabel(id: BodyId, signIndex: number): string {
  const d = dignity(id, signIndex);
  return d ? d.split(' — ')[0] : 'Peregrine';
}

// ---- every card connected to a planet or sign ----
const BY_SLUG = new Map(DECK.map((c) => [c.slug, c]));
const deckCard = (slug: string) => BY_SLUG.get(slug)!;
const majorCard = (c: TarotCard) => deckCard(c.slug);

/**
 * Court cards each govern thirty degrees, from 20° of one sign to 20° of the next (Golden Dawn, Book T):
 * Queens the cardinal signs, Princes the fixed, Knights the mutable. The Rider-Waite deck draws the
 * Golden Dawn's Prince as its King, so Kings stand for the fixed signs here.
 */
const COURT_ORDER: [rank: number, suit: string][] = [
  [13, 'wands'], [14, 'pentacles'], [12, 'swords'], [13, 'cups'], [14, 'wands'], [12, 'pentacles'],
  [13, 'swords'], [14, 'cups'], [12, 'wands'], [13, 'pentacles'], [14, 'swords'], [12, 'cups'],
];
/** Reader-selectable conventions. `knightsFixed` gives the fixed signs to the Knights instead of the Kings. */
export const tarotOpts = { knightsFixed: false, gdTitles: false };
/** The court card governing a longitude; index 0 runs from 20° Pisces to 20° Aries. */
export function courtOf(lon: number): TarotCard {
  const [rank, suit] = COURT_ORDER[Math.floor(((((lon + 10) % 360) + 360) % 360) / 30)];
  return deckCard(`${suit}-${tarotOpts.knightsFixed && rank !== 13 ? 26 - rank : rank}`);
}
/** The Golden Dawn's three elemental trumps (it names no separate trump for Earth, which shares The World with Saturn). */
const ELEMENT_TRUMP: Record<Element, string> = { Fire: 'major-20', Water: 'major-12', Air: 'major-00', Earth: 'major-21' };

/** `why` says in a sentence how the card comes to be tied to the planet or sign being looked at. */
export interface Linked { card: TarotCard; role: string; why: string }
const ORD = ['first', 'second', 'third'];
const the = (c: TarotCard) => (/^The /.test(c.title) ? c.title : /^\d|^Ace|^Page|^Knight|^Queen|^King/.test(c.title) ? `The ${c.title}` : c.title);
/** A body's name as it reads in a sentence: the Sun and the Moon take an article. */
const nm = (id: BodyId, start = false) => (id === 'sun' || id === 'moon' ? `${start ? 'The' : 'the'} ${BODIES[id].name}` : BODIES[id].name);
/** The thirty degrees a court card governs, in words, for the card covering this longitude. */
function courtSpan(lon: number): string {
  const start = Math.floor(((((lon + 10) % 360) + 360) % 360) / 30) * 30 - 10;
  return `20° ${SIGNS[((Math.floor(start / 30) % 12) + 12) % 12].name} to 20° ${SIGNS[(Math.floor(start / 30) + 13) % 12].name}`;
}
/** A numbered card is a planet in a sign: the ruler of one ten-degree decan. */
function decanWhy(lon: number): string {
  const d = decanOf(lon), sign = signOf(lon), k = d.index % 3;
  return `${the(d.card)} is ${nm(d.ruler)} in ${sign.name}: the ${ORD[k]} decan, ${k * 10}°–${k * 10 + 10}° ${sign.name}, which ${nm(d.ruler)} rules.`;
}

/** All the cards tied to a body: its own trump, where it is now, and everything it rules. */
export function cardsForBody(id: BodyId, lon: number | null): Linked[] {
  const out: Linked[] = [], lore = BODIES[id], me = nm(id, true), mid = nm(id);
  if (lore.card) {
    const c = majorCard(lore.card);
    out.push({ card: c, role: `${lore.name}\u2019s trump`, why: lore.kind === 'modern'
      ? `Modern practice gives ${the(c)} to ${me}. The Golden Dawn knew only seven planets and assigned this trump to an element.`
      : `${the(c)} is ${mid}\u2019s own card: the Golden Dawn assigns this trump to ${mid === lore.name ? 'the planet ' + mid : mid}.` });
  }
  if (id === 'earth') {
    out.push({ card: deckCard('major-21'), role: 'Element of Earth', why: 'The Golden Dawn has no separate trump for Earth. The World, Saturn\u2019s card, stands for the element of Earth as well.' },
      { card: deckCard('pentacles-01'), role: 'Root of Earth', why: 'Pentacles are the suit of Earth, and the Ace is the root of its element: Earth in its purest form.' },
      { card: deckCard('pentacles-11'), role: 'Earth of Earth', why: 'Pages are the earthy part of each suit. The Page of Pentacles is Earth of Earth, the most material card in the deck.' });
    return out;
  }
  if (lon !== null) {
    const sign = signOf(lon), decan = decanOf(lon), court = courtOf(lon), at = `${formatDegree(lon)} ${sign.name}`, sc = majorCard(sign.card);
    out.push({ card: sc, role: `In ${sign.name} now`, why: `${me} is at ${at}. ${the(sc)} is the trump of ${sign.name}, so it colours ${mid} for as long as it stays in this sign.` },
      { card: decan.card, role: `${decan.ordinal} decan of ${sign.name} now`, why: `${decanWhy(lon)} ${me} at ${at} is passing through those degrees now.` },
      { card: court, role: 'Court card of this degree', why: `${the(court)} governs ${courtSpan(lon)}. ${me} at ${at} falls inside that span.` });
  }
  for (const s of SIGNS) if (s.ruler === id) out.push({ card: majorCard(s.card), role: `Rules ${s.name}`, why: `${me} rules ${s.name}, and ${the(majorCard(s.card))} is the trump of ${s.name}.` });
  for (const s of SIGNS) if (s.modernRuler === id) out.push({ card: majorCard(s.card), role: `Rules ${s.name}`, why: `${me} is the modern ruler of ${s.name}, and ${the(majorCard(s.card))} is the trump of ${s.name}. Traditionally ${s.name} belongs to ${nm(s.ruler)}.` });
  for (const s of SIGNS) if (s.exalt === id) out.push({ card: majorCard(s.card), role: `Exalted in ${s.name}`, why: `${me} is exalted in ${s.name}, where it is honoured and at its best. ${the(majorCard(s.card))} is the trump of ${s.name}.` });
  for (let d = 0; d < 36; d++) {
    const decan = decanOf(d * 10 + 5);
    if (decan.ruler === id) out.push({ card: decan.card, role: `Rules the ${ORD[d % 3]} decan of ${SIGNS[Math.floor(d / 3)].name}`, why: decanWhy(d * 10 + 5) });
  }
  return out;
}

/** All the cards tied to a sign: its trump, its rulers, its element, its three decans and its court cards. */
export function cardsForSign(index: number): Linked[] {
  const s = SIGNS[index], trump = majorCard(s.card);
  const out: Linked[] = [{ card: trump, role: `${s.name}\u2019s trump`, why: `${the(trump)} is ${s.name}\u2019s own card: the Golden Dawn assigns this trump to the sign ${s.name}.` }];
  const ruler = BODIES[s.ruler];
  if (ruler.card) out.push({ card: majorCard(ruler.card), role: `Ruler: ${ruler.name}`, why: `${nm(s.ruler, true)} rules ${s.name}, and ${the(majorCard(ruler.card))} is ${nm(s.ruler)}\u2019s trump.` });
  if (s.modernRuler && BODIES[s.modernRuler].card) { const m = BODIES[s.modernRuler]; out.push({ card: majorCard(m.card!), role: `Modern ruler: ${m.name}`, why: `${m.name} is the modern ruler of ${s.name}, and modern practice gives ${the(majorCard(m.card!))} to ${m.name}.` }); }
  if (s.exalt && BODIES[s.exalt].card) { const x = BODIES[s.exalt]; out.push({ card: majorCard(x.card!), role: `Exalts ${x.name}`, why: `${nm(s.exalt, true)} is exalted in ${s.name}, and ${the(majorCard(x.card!))} is ${nm(s.exalt)}\u2019s trump.` }); }
  for (let k = 0; k < 3; k++) { const lon = index * 30 + k * 10 + 5, d = decanOf(lon); out.push({ card: d.card, role: `${d.ordinal} decan, ${k * 10}°–${k * 10 + 10}°`, why: decanWhy(lon) }); }
  const c1 = courtOf(index * 30 + 5), c2 = courtOf(index * 30 + 25);
  out.push({ card: c1, role: `Court card, 0°–20°`, why: `${the(c1)} governs ${courtSpan(index * 30 + 5)}, so it holds the first twenty degrees of ${s.name}.` },
    { card: c2, role: `Court card, 20°–30°`, why: `${the(c2)} governs ${courtSpan(index * 30 + 25)}, so it holds the last ten degrees of ${s.name}.` });
  const suit = SUIT[s.element], et = deckCard(ELEMENT_TRUMP[s.element]), ace = deckCard(`${suit.toLowerCase()}-01`);
  out.push({ card: et, role: `Element of ${s.element}`, why: s.element === 'Earth'
      ? `${s.name} is an Earth sign. The Golden Dawn names no separate trump for Earth, so The World, Saturn\u2019s card, stands for it.`
      : `${s.name} is ${s.element === 'Air' ? 'an' : 'a'} ${s.element} sign, and ${the(et)} is the Golden Dawn\u2019s trump of elemental ${s.element}.` },
    { card: ace, role: `Root of ${s.element}`, why: `${suit} are the suit of ${s.element}, ${s.name}\u2019s element. The Ace is the root of that element: ${s.element} in its purest form.` });
  return out;
}

/** One reason a card belongs to a planet or sign, seen from the card's side. `live` ties depend on where the planet is now. */
export interface Tie { body?: BodyId; sign?: number; role: string; why: string; live: boolean }
/** Every planet and sign a card is tied to, the defining attribution first. `lons` gives the planets to consider and where they are. */
export function tiesOf(slug: string, lons: Partial<Record<BodyId, number>>): Tie[] {
  const out: Tie[] = [], seen = new Set<string>();
  const add = (t: Tie) => { if (!seen.has(t.why)) { seen.add(t.why); out.push(t); } };
  const bodies: Tie[] = [];
  for (const id of Object.keys(lons) as BodyId[]) for (const l of cardsForBody(id, lons[id] ?? null)) if (l.card.slug === slug)
    bodies.push({ body: id, role: l.role, why: l.why, live: /now$/.test(l.role) || l.role === 'Court card of this degree' });
  for (const l of cardsForBody('earth', null)) if (l.card.slug === slug) bodies.push({ body: 'earth', role: l.role, why: l.why, live: false });
  const signs: Tie[] = [];
  for (let i = 0; i < 12; i++) for (const l of cardsForSign(i)) if (l.card.slug === slug) signs.push({ sign: i, role: l.role, why: l.why, live: false });
  const own = (t: Tie) => /’s trump$/.test(t.role);
  [...bodies.filter((t) => own(t) && BODIES[t.body!].kind !== 'modern'), ...signs.filter(own), ...bodies.filter((t) => own(t) && BODIES[t.body!].kind === 'modern'),
    ...signs.filter((t) => !own(t)), ...bodies.filter((t) => !own(t))].forEach(add);
  return out;
}
