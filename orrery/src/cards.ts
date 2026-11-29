// The deck in depth: upright and reversed meanings, Golden Dawn titles, Tree of Life paths,
// and what each card stands for in the sky.
import { BODIES, SIGNS, DECK, decanOf, courtOf, tarotOpts, type Element, type TarotCard } from './correspondences';
import type { BodyId } from './ephemeris';


const MAJOR_REV = ['Recklessness · hesitation · naivety', 'Manipulation · scattered will · untapped skill', 'Secrets · ignored intuition · surface knowledge', 'Dependence · smothering · creative block',
  'Rigidity · domination · lack of discipline', 'Dogma · rebellion · personal belief', 'Disharmony · imbalance · an avoided choice', 'Lost direction · aggression · stalled will',
  'Self-doubt · raw impulse · weakness', 'Isolation · withdrawal · a lost way', 'Resistance to change · bad luck · a broken cycle', 'Unfairness · dishonesty · evaded accountability',
  'Stalling · needless sacrifice · resistance', 'Fear of change · stagnation · clinging', 'Excess · imbalance · discord', 'Release · breaking chains · reclaimed power',
  'Averted disaster · fear of change · delayed collapse', 'Despair · lost faith · disconnection', 'Released fear · confusion lifting · repressed feeling', 'Dimmed joy · over-optimism · delay',
  'Self-doubt · an ignored call · harsh judgement', 'Incompletion · shortcuts · delay'];

// suit -> [upright, reversed] for Ace, 2..10, Page, Knight, Queen, King
const MINOR: Record<string, [string, string][]> = {
  wands: [['Inspiration · new energy · a spark', 'Delay · lack of direction · a false start'], ['Planning · decision · looking outward', 'Fear of the unknown · poor planning'],
    ['Expansion · foresight · ships coming in', 'Obstacles · delay · frustration'], ['Celebration · homecoming · stability', 'Instability · transition · lack of support'],
    ['Conflict · competition · friction', 'Avoided conflict · inner tension · truce'], ['Victory · recognition · progress', 'Fall from grace · ego · delayed reward'],
    ['Defending ground · perseverance · challenge', 'Overwhelm · giving up · exhaustion'], ['Swift movement · news · momentum', 'Delay · frustration · scattered energy'],
    ['Resilience · a last stand · guardedness', 'Fatigue · paranoia · stubbornness'], ['Burden · responsibility · overwork', 'Release of burden · collapse · delegation'],
    ['Enthusiasm · discovery · a free spirit', 'Hasty words · lack of direction · bad news'], ['Passion · adventure · impulsive action', 'Recklessness · impatience · burnout'],
    ['Confidence · warmth · determination', 'Jealousy · selfishness · insecurity'], ['Vision · leadership · bold enterprise', 'Arrogance · impulsiveness · tyranny']],
  cups: [['New feeling · love · an overflowing heart', 'Blocked emotion · emptiness · repression'], ['Partnership · mutual attraction · union', 'Imbalance · a broken bond · distrust'],
    ['Friendship · celebration · community', 'Overindulgence · gossip · isolation'], ['Apathy · contemplation · a missed offer', 'New awareness · acceptance · moving on'],
    ['Loss · grief · regret', 'Acceptance · forgiveness · moving forward'], ['Nostalgia · childhood · innocence', 'Stuck in the past · leaving home'],
    ['Choices · fantasy · illusion', 'Clarity · decision · wishes sorted'], ['Walking away · seeking more · withdrawal', 'Fear of leaving · drifting · return'],
    ['Contentment · wishes granted · satisfaction', 'Smugness · dissatisfaction · excess'], ['Harmony · family · lasting happiness', 'A broken home · discord · misaligned values'],
    ['Sensitivity · a gentle message · imagination', 'Emotional immaturity · escapism'], ['Romance · charm · following the heart', 'Moodiness · unrealistic ideals · jealousy'],
    ['Compassion · intuition · emotional depth', 'Dependence · insecurity · martyrdom'], ['Emotional balance · diplomacy · generosity', 'Manipulation · volatility · coldness']],
  swords: [['Clarity · truth · breakthrough', 'Confusion · harsh words · clouded judgement'], ['Stalemate · a difficult choice · truce', 'Indecision released · information overload'],
    ['Heartbreak · sorrow · a painful truth', 'Recovery · forgiveness · releasing pain'], ['Rest · recovery · contemplation', 'Restlessness · burnout · return to action'],
    ['Conflict · hollow victory · defeat', 'Reconciliation · regret · lingering resentment'], ['Transition · moving on · calmer waters', 'Stuck · unfinished business · resistance'],
    ['Stealth · strategy · deception', 'Coming clean · conscience · getting caught'], ['Restriction · self-imposed limits · feeling trapped', 'Release · a new perspective · freedom'],
    ['Anxiety · nightmares · worry', 'Hope returning · facing fear · despair'], ['A painful ending · rock bottom · betrayal', 'Recovery · the worst is over · resisting an end'],
    ['Curiosity · vigilance · new ideas', 'Gossip · all talk · scattered thought'], ['Ambition · swift action · sharp intellect', 'Recklessness · aggression · no direction'],
    ['Clear perception · independence · honesty', 'Bitterness · coldness · harsh judgement'], ['Authority · intellect · truth', 'Abuse of power · manipulation · cruelty']],
  pentacles: [['Opportunity · prosperity · a new venture', 'A missed chance · poor planning · scarcity'], ['Balance · adaptability · juggling priorities', 'Overwhelm · disorganisation · overextension'],
    ['Teamwork · craft · skilled collaboration', 'Poor workmanship · lack of teamwork'], ['Security · control · holding on', 'Greed · letting go · financial insecurity'],
    ['Hardship · poverty · isolation', 'Recovery · help arriving · renewed faith'], ['Generosity · giving and receiving · charity', 'Strings attached · debt · one-sided giving'],
    ['Patience · the long view · assessment', 'Impatience · poor return · wasted effort'], ['Diligence · mastery · apprenticeship', 'Perfectionism · dull routine · careless work'],
    ['Self-sufficiency · luxury · well-earned comfort', 'Overwork · dependence · superficiality'], ['Legacy · wealth · a family foundation', 'Family dispute · loss · fragile security'],
    ['Study · ambition · a practical start', 'Procrastination · lack of progress'], ['Reliability · hard work · routine', 'Stagnation · boredom · perfectionism'],
    ['Nurturing · practicality · comfort', 'Self-neglect · imbalance of work and home · smothering'], ['Abundance · security · sound leadership', 'Greed · stubbornness · materialism']],
};

const GD_TITLES = ['The Spirit of Aether', 'The Magus of Power', 'The Priestess of the Silver Star', 'The Daughter of the Mighty Ones', 'Sun of the Morning, Chief among the Mighty', 'The Magus of the Eternal',
  'The Children of the Voice, Oracle of the Mighty Gods', 'The Child of the Powers of the Waters, Lord of the Triumph of Light', 'The Daughter of the Flaming Sword',
  'The Prophet of the Eternal, Magus of the Voice of Power', 'The Lord of the Forces of Life', 'The Daughter of the Lords of Truth, Ruler of the Balance', 'The Spirit of the Mighty Waters',
  'The Child of the Great Transformers, Lord of the Gates of Death', 'The Daughter of the Reconcilers, Bringer-forth of Life', 'The Lord of the Gates of Matter, Child of the Forces of Time',
  'The Lord of the Hosts of the Mighty', 'The Daughter of the Firmament, Dweller between the Waters', 'The Ruler of Flux and Reflux, Child of the Sons of the Mighty', 'The Lord of the Fire of the World',
  'The Spirit of the Primal Fire', 'The Great One of the Night of Time'];

// ---- the Tree of Life ----
export const SEPHIROTH: { n: number; name: string; meaning: string; body?: BodyId; sphere: string; x: number; y: number }[] = [
  { n: 1, name: 'Kether', meaning: 'Crown', sphere: 'First Motion', x: 150, y: 34 },
  { n: 2, name: 'Chokmah', meaning: 'Wisdom', sphere: 'The Zodiac', x: 250, y: 96 },
  { n: 3, name: 'Binah', meaning: 'Understanding', body: 'saturn', sphere: 'Saturn', x: 50, y: 96 },
  { n: 4, name: 'Chesed', meaning: 'Mercy', body: 'jupiter', sphere: 'Jupiter', x: 250, y: 196 },
  { n: 5, name: 'Geburah', meaning: 'Severity', body: 'mars', sphere: 'Mars', x: 50, y: 196 },
  { n: 6, name: 'Tiphareth', meaning: 'Beauty', body: 'sun', sphere: 'Sun', x: 150, y: 258 },
  { n: 7, name: 'Netzach', meaning: 'Victory', body: 'venus', sphere: 'Venus', x: 250, y: 340 },
  { n: 8, name: 'Hod', meaning: 'Splendour', body: 'mercury', sphere: 'Mercury', x: 50, y: 340 },
  { n: 9, name: 'Yesod', meaning: 'Foundation', body: 'moon', sphere: 'Moon', x: 150, y: 402 },
  { n: 10, name: 'Malkuth', meaning: 'Kingdom', body: 'earth', sphere: 'Earth', x: 150, y: 486 },
];
/** The 22 paths: trump number -> Hebrew letter, path number and the two sephiroth it joins. */
export const PATHS: { letter: string; path: number; from: number; to: number }[] = [
  { letter: 'Aleph', path: 11, from: 1, to: 2 }, { letter: 'Beth', path: 12, from: 1, to: 3 }, { letter: 'Gimel', path: 13, from: 1, to: 6 }, { letter: 'Daleth', path: 14, from: 2, to: 3 },
  { letter: 'Heh', path: 15, from: 2, to: 6 }, { letter: 'Vav', path: 16, from: 2, to: 4 }, { letter: 'Zayin', path: 17, from: 3, to: 6 }, { letter: 'Cheth', path: 18, from: 3, to: 5 },
  { letter: 'Teth', path: 19, from: 4, to: 5 }, { letter: 'Yod', path: 20, from: 4, to: 6 }, { letter: 'Kaph', path: 21, from: 4, to: 7 }, { letter: 'Lamed', path: 22, from: 5, to: 6 },
  { letter: 'Mem', path: 23, from: 5, to: 8 }, { letter: 'Nun', path: 24, from: 6, to: 7 }, { letter: 'Samekh', path: 25, from: 6, to: 9 }, { letter: 'Ayin', path: 26, from: 6, to: 8 },
  { letter: 'Peh', path: 27, from: 7, to: 8 }, { letter: 'Tzaddi', path: 28, from: 7, to: 9 }, { letter: 'Qoph', path: 29, from: 7, to: 10 }, { letter: 'Resh', path: 30, from: 8, to: 9 },
  { letter: 'Shin', path: 31, from: 8, to: 10 }, { letter: 'Tau', path: 32, from: 9, to: 10 },
];
const SUIT_ELEMENT: Record<string, Element> = { wands: 'Fire', cups: 'Water', swords: 'Air', pentacles: 'Earth' };
const WORLDS: Record<string, string> = { wands: 'Atziluth, the world of emanation', cups: 'Briah, the world of creation', swords: 'Yetzirah, the world of formation', pentacles: 'Assiah, the world of action' };
const ELEMENT_OF_TRUMP: Record<number, Element> = { 0: 'Air', 12: 'Water', 20: 'Fire' };

export interface CardInfo {
  card: TarotCard; upright: string; reversed: string; gdTitle?: string;
  kind: 'planet' | 'sign' | 'element' | 'decan' | 'court' | 'ace' | 'page';
  body?: BodyId; sign?: number; element?: Element; decan?: number; range?: [number, number];
  path?: (typeof PATHS)[number]; sephirah?: (typeof SEPHIROTH)[number]; world?: string;
  attribution: string;
}

/** Knights and Kings trade places when the reader prefers Knights for the fixed signs. */
const courtRank = (rank: number) => (tarotOpts.knightsFixed && (rank === 12 || rank === 14) ? 26 - rank : rank);
const COURT_SIGNS: [number, string][] = [[13, 'wands'], [14, 'pentacles'], [12, 'swords'], [13, 'cups'], [14, 'wands'], [12, 'pentacles'], [13, 'swords'], [14, 'cups'], [12, 'wands'], [13, 'pentacles'], [14, 'swords'], [12, 'cups']];
/** The court card governing a longitude under the convention in use. */
export const courtFor = (lon: number): TarotCard => courtOf(lon);

export function cardInfo(slug: string): CardInfo {
  const card = DECK.find((c) => c.slug === slug)!;
  const [suit, numText] = slug.split('-'), n = Number(numText);
  if (suit === 'major') {
    const path = PATHS[n], base = { card, upright: card.meaning, reversed: MAJOR_REV[n], gdTitle: GD_TITLES[n], path };
    const planet = (Object.keys(BODIES) as BodyId[]).find((id) => BODIES[id].card?.slug === slug && BODIES[id].kind !== 'modern');
    const modern = (Object.keys(BODIES) as BodyId[]).find((id) => BODIES[id].card?.slug === slug && BODIES[id].kind === 'modern');
    const sign = SIGNS.findIndex((s) => s.card.slug === slug);
    if (planet) return { ...base, kind: 'planet', body: planet, attribution: `The planet ${BODIES[planet].name}` };
    if (sign >= 0) return { ...base, kind: 'sign', sign, attribution: `The sign ${SIGNS[sign].name}` };
    const element = ELEMENT_OF_TRUMP[n];
    return { ...base, kind: 'element', element, body: modern, attribution: `The element of ${element}${modern ? `; in modern use, ${BODIES[modern].name}` : ''}` };
  }
  const [upright, reversed] = MINOR[suit][n - 1], element = SUIT_ELEMENT[suit], world = WORLDS[suit];
  if (n === 1) return { card, upright, reversed, kind: 'ace', element, sephirah: SEPHIROTH[0], world, attribution: `The root of the powers of ${element}` };
  if (n <= 10) {
    const modality = n <= 4 ? 'Cardinal' : n <= 7 ? 'Fixed' : 'Mutable';
    const sign = SIGNS.findIndex((s) => s.element === element && s.modality === modality);
    const within = n - (n <= 4 ? 2 : n <= 7 ? 5 : 8), decan = sign * 3 + within;
    return { card, upright, reversed, kind: 'decan', element, sign, decan, body: decanOf(decan * 10 + 5).ruler, range: [decan * 10, decan * 10 + 10], sephirah: SEPHIROTH[n - 1], world,
      attribution: `${BODIES[decanOf(decan * 10 + 5).ruler].name} in ${SIGNS[sign].name}: ${['first', 'second', 'third'][within]} decan, ${within * 10}°–${within * 10 + 10}°` };
  }
  if (n === 11) return { card, upright, reversed, kind: 'page', element, sephirah: SEPHIROTH[9], world, attribution: `Earth of ${element}: the Golden Dawn’s Princess, who rules a quarter of the heavens around the pole rather than zodiac degrees` };
  // courts: find the thirty degrees this card governs under the convention in use
  const idx = COURT_SIGNS.findIndex(([rank, s]) => s === suit && courtRank(rank) === n);
  const start = (idx * 30 - 10 + 360) % 360;
  const sephirah = n === 13 ? SEPHIROTH[2] : (n === 14) !== tarotOpts.knightsFixed ? SEPHIROTH[5] : SEPHIROTH[1];
  const a = SIGNS[Math.floor(start / 30)], b = SIGNS[(Math.floor(start / 30) + 1) % 12];
  return { card, upright, reversed, kind: 'court', element, range: [start, (start + 30) % 360], sephirah, world, attribution: `20° ${a.name} to 20° ${b.name}` };
}
