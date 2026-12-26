// The Major Arcana on the paths of the Tree: why each card fits between the two lamps it joins. The path and card of a letter
// share its number (letters.ts), so these are kept by letter too.
import { PATHS } from '../cards';
import { cardName } from './facts';
import { LETTERS, cardOf, type LetterId } from './letters';
/** Why a card fits its path, in full for its lesson, and in a line for a question. */
export const FITS: Record<LetterId, { why: string; line: string }> = {
  tau: { why: 'Malkuth is the finished world, and Yesod is the dream beneath it. On the card a dancer steps lightly through a wreath, at home in both.', line: 'A dancer, at home in the solid world and in dreams' },
  shin: { why: 'Malkuth is daily life, and Hod is the clear mind. On the card a trumpet wakes everyone up, as one clear thought can.', line: 'A trumpet wakes daily life with one clear thought' },
  qoph: { why: 'Malkuth is the body, and Netzach is feeling. On the card a path winds off into the night, and you find your way by instinct.', line: 'Body and feeling, finding a way through the dark' },
  resh: { why: 'Yesod is the dreaming mind, and Hod is the thinking one. Between them the sun comes up, and what was dim is easy to see.', line: 'Daylight falls on a dream, and the mind can see it' },
  tzaddi: { why: 'Yesod holds your dreams, and Netzach holds what you love. Under a great star, water is poured out freely: that is hope, and it joins the two.', line: 'Hope pours out between your dreams and what you love' },
  peh: { why: 'Hod thinks, and Netzach feels. When they pull apart for too long, the wall between them comes down.', line: 'Thought and feeling clash, and a wall comes down' },
  samekh: { why: 'Yesod is the dreamer, and Tiphareth is the heart. The angel pours from cup to cup, mixing the two slowly until they agree.', line: 'An angel slowly mixes the dream with the heart' },
  ayin: { why: 'Hod is the clever mind, and Tiphareth is the heart. Without the heart, a clever mind ties its own chains. Look again, and they lift off.', line: 'A clever mind ties its own chains, and the heart lifts them off' },
  nun: { why: 'Netzach holds on to what it loves, and Tiphareth knows when to let go. On the card a rider passes, and the sun shines behind.', line: 'Love lets something go, and the heart begins again' },
  mem: { why: 'Hod wants an answer now, and Geburah says wait. The figure hangs calmly upside down, and sees it all another way.', line: 'The busy mind is made to stop, and sees another way' },
  lamed: { why: 'Tiphareth keeps the balance, and Geburah cuts away what is wrong. Justice holds both: scales in one hand, and a sword in the other.', line: 'Scales for balance, and a sword for being strict' },
  kaph: { why: 'Netzach wants, and Chesed gives. The wheel turns between them: some days you ask, and some days you are given more than you asked for.', line: 'Wanting and being given, taking turns' },
  yod: { why: 'Tiphareth is the light in the heart, and Chesed is kindness. The Hermit climbs alone, then holds the lamp up for whoever comes next.', line: 'A light from the heart, held up in kindness for others' },
  teth: { why: 'Geburah is force, and Chesed is gentleness. On the card gentle hands hold a lion’s jaws. It takes both at once.', line: 'Gentle hands on a lion: force and kindness together' },
  cheth: { why: 'Geburah is force, and Binah is the patience that gives it a shape. The driver has no reins, only a steady will.', line: 'Great force, held steady by patience' },
  zayin: { why: 'Tiphareth is the heart, and Binah is deep understanding. Two people stand under one angel, and a real choice needs both.', line: 'A choice that needs both heart and understanding' },
  vav: { why: 'Chesed is kindness, and Chokmah is wisdom. The Hierophant hands wisdom down, kindly, to the two who kneel and ask.', line: 'Wisdom, handed down kindly to those who ask' },
  heh: { why: 'Tiphareth is the centre, and Chokmah is raw power. The Emperor sits between them, and turns power into order.', line: 'Raw power reaches the centre, and becomes order' },
  gimel: { why: 'This is the longest path, from the heart straight up to the crown. It crosses the gap, and The High Priestess sits there before her veil.', line: 'A veil across the long way from heart to crown' },
  daleth: { why: 'Chokmah is the first spark, and Binah gives it a shape. Where they meet, things grow: The Empress sits among ripe corn.', line: 'A spark and a shape meet, and things grow' },
  beth: { why: 'Binah gives things a shape, and Kether is where they come from. The Magician points up with one hand and down with the other.', line: 'One hand points to the source, the other to the shape it takes' },
  aleph: { why: 'Kether is perfectly still, and Chokmah is the first movement. The Fool is that movement: one step, with nothing decided yet.', line: 'The very first step, with nothing decided yet' },
};
/** The card on a path, by name, and as it reads in the middle of a sentence. */
export const arcanum = (k: LetterId) => cardName(cardOf(k));
export const theCard = (k: LetterId) => arcanum(k).replace(/^Wheel/, 'the Wheel');
/** The two lamps a path joins, the lower one first, as it is climbed. */
export const climb = (k: LetterId): [number, number] => { const p = PATHS[LETTERS[k].n]; return [p.to, p.from]; };
/** The lamps passed in following these cards from a lamp; or null, if one of them does not lead on from the last. */
export function follow(from: number, via: LetterId[]): number[] | null {
  const way = [from]; for (const k of via) { const here = way[way.length - 1], [a, b] = climb(k); if (here !== a && here !== b) return null; way.push(here === a ? b : a); } return way;
}
/** Where a card is laid on its path: clear of the lamps and of every other card. */
export const LAID = { w: 22, h: 38 };
export const PLACES: Record<LetterId, [number, number]> = {
  aleph: [200, 65], beth: [100, 65], gimel: [150, 136], daleth: [150, 96], heh: [208, 164], vav: [250, 146], zayin: [92, 164], cheth: [50, 146], teth: [150, 196], yod: [200, 227], kaph: [250, 268],
  lamed: [100, 227], mem: [50, 268], nun: [200, 299], samekh: [150, 330], ayin: [100, 299], peh: [108, 340], tzaddi: [188, 378.4], qoph: [194, 421.8], resh: [112, 378.4], shin: [106, 421.8], tau: [150, 444],
};
/** An empty place for a card on its path, which its card is put into. */
export const placeSvg = (k: LetterId) => { const [x, y] = PLACES[k];
  return `<g class="ly" data-k="${k}" role="button" tabindex="0" style="--w:${LETTERS[k].hue}" transform="translate(${x} ${y})"><rect x="${-LAID.w / 2}" y="${-LAID.h / 2}" width="${LAID.w}" height="${LAID.h}" rx="3.2"/></g>`; };
