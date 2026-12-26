/**
 * House rules for the 56 suit cards. The app gives each one the same kinds of words as a trump; these rules
 * turn them into a book page the same way the trumps' corrections files do, but by rule, since the Minor Arcana
 * is built on one scheme: the Golden Dawn's. Wands, Cups, Swords and Pentacles are Fire, Water, Air and Earth.
 * An Ace is the root of its element. The cards from Two to Ten are the thirty-six decans of the zodiac, ten
 * degrees each, every one with a ruling planet. Each Knight, Queen and King holds thirty degrees: the last
 * decan of one sign and the first two of the next. A Page is the earthy part of its suit and holds no degrees.
 *
 * A card's own corrections file (edits.json) is applied after these and wins.
 */
import type { CardEdits, CardInfo, CardLink } from './tarotSpread';

export type Suit = 'Wands' | 'Cups' | 'Swords' | 'Pentacles';
export const SUITS: Suit[] = ['Wands', 'Cups', 'Swords', 'Pentacles'];
export const SUIT_ELEMENT: Record<Suit, 'Fire' | 'Water' | 'Air' | 'Earth'> = { Wands: 'Fire', Cups: 'Water', Swords: 'Air', Pentacles: 'Earth' };
const NUMBER = ['', 'Ace', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'];
export const SIGNS = ['Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo', 'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces'];

/** The trump the Golden Dawn gave to each sign and planet. */
export const TRUMP: Record<string, string> = {
  Aries: 'The Emperor', Taurus: 'The Hierophant', Gemini: 'The Lovers', Cancer: 'The Chariot', Leo: 'Strength', Virgo: 'The Hermit',
  Libra: 'Justice', Scorpio: 'Death', Sagittarius: 'Temperance', Capricorn: 'The Devil', Aquarius: 'The Star', Pisces: 'The Moon',
  Sun: 'The Sun', Moon: 'The High Priestess', Mercury: 'The Magician', Venus: 'The Empress', Mars: 'The Tower', Jupiter: 'Wheel of Fortune', Saturn: 'The World',
};

/** The decans in order from 0° Aries: the suit card and the planet that rules each ten degrees (the planets run in the Chaldean order, from Mars). */
const CHALDEAN = ['Mars', 'Sun', 'Venus', 'Mercury', 'Moon', 'Saturn', 'Jupiter'];
const SIGN_SUIT: Suit[] = ['Wands', 'Pentacles', 'Swords', 'Cups'];
export const DECANS = Array.from({ length: 36 }, (_, i) => {
  const sign = Math.floor(i / 3), third = i % 3;
  // cardinal signs take Two to Four, fixed signs Five to Seven, mutable signs Eight to Ten
  return { sign: SIGNS[sign], from: third * 10, suit: SIGN_SUIT[sign % 4], number: 2 + (sign % 3) * 3 + third, planet: CHALDEAN[i % 7] };
});
/** Each element's three signs, in the order its suit walks through them: cardinal, fixed, mutable. */
const TRINE: Record<string, [string, string, string]> = {
  Fire: ['Aries', 'Leo', 'Sagittarius'], Water: ['Cancer', 'Scorpio', 'Pisces'], Air: ['Libra', 'Aquarius', 'Gemini'], Earth: ['Capricorn', 'Taurus', 'Virgo'],
};
/** What each sign's trump shows of its element, for an Ace's linked cards. */
const AS: Record<string, string> = {
  Aries: 'fire as command', Leo: 'fire as courage', Sagittarius: 'fire as aim',
  Cancer: 'water as shelter', Scorpio: 'water as depth', Pisces: 'water as dream',
  Libra: 'air as a fair weighing', Aquarius: 'air as hope', Gemini: 'air as a choice between two',
  Capricorn: 'earth as what binds', Taurus: 'earth as what lasts', Virgo: 'earth as careful search',
};
const MOTION: Record<string, string> = {
  Cardinal: 'Cardinal signs begin things. Each one opens a season, at an equinox or a solstice.',
  Fixed: 'Fixed signs hold. Each falls in the middle of a season, when it is most settled.',
  Mutable: 'Mutable signs change and adapt. Each closes a season, as it turns into the next.',
};
const sig = (name: string) => `sig-${name.toLowerCase()}`;
/** A planet's name in a sentence's first words: the Sun and the Moon take their article. */
const theBody = (name: string) => (name === 'Sun' || name === 'Moon' ? `The ${name}` : name);
const possessive = (name: string) => `${theBody(name)}’s`;
const list3 = (a: string[]) => `<strong>${a[0]}</strong>, <strong>${a[1]}</strong> and <strong>${a[2]}</strong>`;

/** What a suit card is, read from its title: "2 of Wands", "Ace of Wands", "Queen of Wands". Null for a trump. */
export function minorOf(info: Pick<CardInfo, 'title'>): { suit: Suit; number: number; rank: string; court: boolean; title: string } | null {
  const m = /^(\d+|Ace|Two|Three|Four|Five|Six|Seven|Eight|Nine|Ten|Page|Knight|Queen|King) of (Wands|Cups|Swords|Pentacles)$/.exec(info.title);
  if (!m) return null;
  const suit = m[2] as Suit, court = ['Page', 'Knight', 'Queen', 'King'].includes(m[1]);
  const number = court ? 11 + ['Page', 'Knight', 'Queen', 'King'].indexOf(m[1]) : /^\d+$/.test(m[1]) ? Number(m[1]) : NUMBER.indexOf(m[1]);
  const rank = court ? m[1] : NUMBER[number];
  return { suit, number, rank, court, title: `${rank} of ${suit}` };
}

/**
 * The thirty degrees a Knight, Queen or King holds: from 20° of the sign before to 20° of one of its suit's
 * own signs. Queens take the cardinal sign, Kings the fixed (they stand for the Golden Dawn's Princes) and
 * Knights the mutable. Pages hold no degrees.
 */
export function courtSpan(rank: string, suit: Suit): { from: string; to: string; label: string; decans: typeof DECANS } | null {
  const k = ['Queen', 'King', 'Knight'].indexOf(rank);
  if (k < 0) return null;
  const to = SIGNS.indexOf(TRINE[SUIT_ELEMENT[suit]][k]), from = (to + 11) % 12;
  return { from: SIGNS[from], to: SIGNS[to], label: `20° ${SIGNS[from]} to 20° ${SIGNS[to]}`, decans: [0, 1, 2].map((n) => DECANS[(from * 3 + 2 + n) % 36]) };
}
/** The court card that holds a decan. */
function courtOver(decan: (typeof DECANS)[number]): { title: string; suit: Suit; label: string } {
  for (const suit of SUITS) for (const rank of ['Knight', 'Queen', 'King']) {
    const span = courtSpan(rank, suit)!;
    if (span.decans.includes(decan)) return { title: `${rank} of ${suit}`, suit, label: span.label };
  }
  throw new Error('every decan has a court card');
}
/** The trump of each element. Earth has none of its own: the World carries it with Saturn. */
const ELEMENT_TRUMP: Record<string, string> = { Fire: 'Judgement', Water: 'The Hanged Man', Air: 'The Fool', Earth: 'The World' };
/** The element each court rank stands for inside its suit. */
const RANK_ELEMENT: Record<string, string> = { Page: 'Earth', Knight: 'Fire', Queen: 'Water', King: 'Air' };
const PAGE_AS: Record<string, string> = {
  Fire: 'the spark given something to burn', Water: 'feeling given a shape', Air: 'thought put to the test of fact', Earth: 'matter studied for its own sake',
};

/** The rules for one suit card, as a corrections file. Empty for a trump. */
export function minorEdits(info: CardInfo): CardEdits {
  const m = minorOf(info);
  if (!m) return {};
  const element = SUIT_ELEMENT[m.suit], el = element.toLowerCase();
  // the app's "2 of Wands" is "Two of Wands" in print, in the title and wherever a line names the card
  const named = (s: string) => s.replace(new RegExp(`\\b${m.number} of ${m.suit}\\b`, 'g'), m.title);
  const out: CardEdits = { title: m.title, attribution: named(info.detail.attribution) };
  // the app prints K for Knight and King alike
  if (m.rank === 'Knight') { out.numeral = 'Kn'; out.head = info.head.replace(/^K ·/, 'Kn ·'); }
  // the picture is described in the key on the same page: the upright line keeps what the card means
  const said = info.upright.text.match(/^[^.]+\. (The .+)$/);
  if (said) out.upright = said[1];
  // motion is a sign's: where the app describes how its own picture moves, say what the motion is
  const parts = info.parts.map((q) => ({ ...q, text: q.label === 'Motion' && MOTION[q.name] ? MOTION[q.name] : q.text, scene: q.scene.replace(/, and the pace\..*$/, '.') }));

  if (m.number === 1) {
    const trine = TRINE[element];
    out.attribution = `${m.suit} are the suit of ${element}. The Ace is the root of that element: ${element} in its purest form.`;
    out.sigs = [{ key: 'Element', name: element, sigil: 'sig-element' }, ...trine.map((s) => ({ key: 'Sign', name: s, sigil: sig(s) }))];
    out.parts = [
      { ...parts[0], sigil: 'sig-element' },
      {
        label: `The ${el} signs`, name: trine.join(', '), sigil: sig(trine[0]), scene: '',
        text: `${element} has three signs. ${trine[0]} begins it, ${trine[1]} holds it and ${trine[2]} hands it on. The Ace is the element before it is shared among them: the ${m.suit} from Two to Ten walk through these three signs in that order, three cards to a sign.`,
      },
    ];
    out.wheel = { html: `The ${el} signs are ${list3(trine)}.`, key: `The ${el} signs`, title: 'Its signs on the wheel' };
    out.links = trine.map((s) => ({ sigil: sig(s), via: s, link: '', name: TRUMP[s], text: `${possessive(s)} card: ${AS[s]}.` }));
    return out;
  }

  if (m.rank === 'Page') {
    const trine = TRINE[element], ace = `Ace of ${m.suit}`;
    out.head = `P · Earth of ${element}`;
    out.madeLabel = `Earth of ${element}`;
    out.attribution = `The ${m.title} is Earth of ${element}: the earthy part of its suit. The Golden Dawn called this card the Princess of ${m.suit} and gave her a quarter of the sky around the pole, not degrees of the zodiac.`;
    out.sigs = [{ key: 'Element', name: element, sigil: 'sig-element' }, { key: 'Part', name: `Earth of ${element}`, sigil: 'sig-earth' }];
    out.parts = [
      { ...parts[0], sigil: 'sig-element' },
      {
        label: 'Its part of the suit', name: `Earth of ${element}`, sigil: 'sig-earth', scene: '',
        text: `Each court card is one element at work inside its suit. Knights are the fire of the suit, Queens its water, Kings its air and Pages its earth: ${PAGE_AS[element]}. A Page is where the suit first becomes something you can hold, which is why Pages are read as students, messengers and beginnings.`,
      },
    ];
    out.wheel = { html: `Pages hold no degrees of their own. The ${el} signs are ${list3(trine)}.`, key: `The ${el} signs`, title: 'Its signs on the wheel' };
    const links: CardLink[] = [{ sigil: 'sig-element', via: element, link: 'the root', name: ace, text: `${element} whole and undivided. The Golden Dawn called the Page its throne.` }];
    if (element !== 'Earth') links.push({ sigil: 'sig-element', via: element, link: 'its trump', name: ELEMENT_TRUMP[element], text: `The trump the Golden Dawn gave to ${element}.` });
    links.push({ sigil: 'sig-earth', via: 'Earth', link: 'with Saturn', name: 'The World', text: 'Earth has no trump of its own. The World carries it.' });
    out.links = links;
    return out;
  }

  if (!m.court) {
    const decan = DECANS.find((d) => d.suit === m.suit && d.number === m.number)!;
    const court = courtOver(decan);
    // element, ruling planet, sign: the sign's label already says its motion
    out.parts = parts.slice(0, 3).map((q, i) => ({ ...q, sigil: ['sig-element', sig(decan.planet), sig(decan.sign)][i] }));
    out.sigs = [{ key: 'Element', name: element, sigil: 'sig-element' }, { key: 'Ruler', name: decan.planet, sigil: sig(decan.planet) }, { key: 'Sign', name: decan.sign, sigil: sig(decan.sign) }];
    out.links = [
      { sigil: sig(decan.planet), via: decan.planet, link: 'ruler', name: TRUMP[decan.planet], text: `${possessive(decan.planet)} card, the planet of these ten degrees.` },
      { sigil: sig(decan.sign), via: decan.sign, link: `${decan.from}°–${decan.from + 10}°`, name: TRUMP[decan.sign], text: `${possessive(decan.sign)} card, the sign they lie in.` },
      { sigil: sig(SUIT_ELEMENT[court.suit]), via: 'Court card', link: 'holds it', name: court.title, text: `Holds ${court.label}.` },
    ];
  } else {
    const span = courtSpan(m.rank, m.suit)!;
    out.attribution = `The ${m.title} holds ${span.label}: the last ten degrees of ${span.from} and the first twenty of ${span.to}. It is the ${RANK_ELEMENT[m.rank].toLowerCase()} of ${element}.`;
    // "Mostly in · cardinal water" runs to two lines over the sign's name; the columns beside it say the rest
    out.parts = parts.slice(0, 3).map((q, i) => ({ ...q, label: i === 1 ? 'Mostly in' : q.label, sigil: ['sig-element', sig(span.to), 'sig-mode'][i] }));
    out.sigs = [{ key: 'Element', name: element, sigil: 'sig-element' }, { key: 'Mostly in', name: span.to, sigil: sig(span.to) }, { key: 'Begins in', name: span.from, sigil: sig(span.from) }];
    out.links = span.decans.map((d) => ({
      sigil: sig(d.sign), via: d.sign, link: `${d.from}°–${d.from + 10}°`,
      name: `${NUMBER[d.number]} of ${d.suit}`, text: `${theBody(d.planet)} rules the ${['first', 'second', 'last'][d.from / 10]} ten degrees of ${d.sign}.`,
    }));
  }
  // the Golden Dawn's title for the card, beside its place on the Tree
  if (info.subtitle && !info.treeRows.some((r) => r[0] === 'Old title')) out.treeRows = [...info.treeRows, ['Old title', info.subtitle]];
  return out;
}
