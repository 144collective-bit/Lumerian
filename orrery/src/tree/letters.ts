// The twenty-two Hebrew letters: three mothers, seven doubles and twelve singles, with what each means, says, counts and carries. Their
// shapes are in shapes.ts; the path each sits on, and its tarot card, share the letter's own number (PATHS in src/cards.ts).
import type { WorldId } from './facts';
import { FINALS, SHAPES, type FinalId, type LetterId } from './shapes';
export type { FinalId, LetterId } from './shapes';
export interface Letter {
  /** Its path in PATHS, which is also its trump's number. */ n: number; name: string; say: string; he: string; value: number;
  /** What its name means, alone and as it reads in a sentence. */ means: string; mean: string;
  kind: 'mother' | 'double' | 'single'; /** The element, planet or zodiac sign it carries, with its sign. */ of: string; sign: string;
  /** The sound it makes, short; and the question that asks for it. */ sound: string; heard: string;
  /** What to look for in its shape; and what it carries. */ look: string; carries: string;
  /** Its colour, as `r,g,b`. */ hue: string;
}
export const LETTERS: Record<LetterId, Letter> = {
  aleph: { n: 0, name: 'Aleph', say: 'AH-lef', he: 'א', value: 1, means: 'Ox', mean: 'the ox', kind: 'mother', of: 'Air', sign: 'Air', sound: 'Silent', heard: 'Which letter is silent?', hue: '150,214,255',
    look: 'Aleph means ox, the strength that pulls the plough. The oldest Aleph was a drawing of its horned head.', carries: 'Aleph is air: silent, like the breath before a word. Its card is The Fool, stepping out into the open.' },
  beth: { n: 1, name: 'Beth', say: 'BAYT', he: 'ב', value: 2, means: 'House', mean: 'the house', kind: 'double', of: 'Mercury', sign: 'mercury', sound: 'B or V', heard: 'Which letter sounds like B, or V?', hue: '255,138,44',
    look: 'Beth means house. It has a roof, a wall and a floor, and one side stands open.', carries: 'Beth is Mercury, the planet of words. Its card is The Magician, who says a thing and makes it real.' },
  gimel: { n: 2, name: 'Gimel', say: 'GIM-el', he: 'ג', value: 3, means: 'Camel', mean: 'the camel', kind: 'double', of: 'The Moon', sign: 'moon', sound: 'G', heard: 'Which letter sounds like G?', hue: '176,120,255',
    look: 'Gimel means camel, which carries you across the desert. Look for the long neck and the foot stepping out.', carries: 'Gimel is the Moon. Its card is The High Priestess, and its path is the longest, straight down across the gap.' },
  daleth: { n: 3, name: 'Daleth', say: 'DAH-let', he: 'ד', value: 4, means: 'Door', mean: 'the door', kind: 'double', of: 'Venus', sign: 'venus', sound: 'D', heard: 'Which letter sounds like D?', hue: '34,204,120',
    look: 'Daleth means door. The bar is the top of the frame, and the long line is the post it hangs on.', carries: 'Daleth is Venus. Its card is The Empress, and her door opens between Chokmah and Binah.' },
  heh: { n: 4, name: 'Heh', say: 'HAY', he: 'ה', value: 5, means: 'Window', mean: 'the window', kind: 'single', of: 'Aries', sign: 'Aries', sound: 'H', heard: 'Which letter sounds like H?', hue: '255,84,84',
    look: 'Heh means window. Look for the gap on the left, where the light gets in.', carries: 'Heh is Aries, the sign that goes first. Its card is The Emperor, who looks out over all he has built.' },
  vav: { n: 5, name: 'Vav', say: 'VAHV', he: 'ו', value: 6, means: 'Nail', mean: 'the nail', kind: 'single', of: 'Taurus', sign: 'Taurus', sound: 'V', heard: 'Which letter sounds like V?', hue: '255,116,72',
    look: 'Vav means nail: one straight line with a small head. At the start of a word it means “and”, joining two things.', carries: 'Vav is Taurus, steady and patient. Its card is The Hierophant, the teacher who brings people together.' },
  zayin: { n: 6, name: 'Zayin', say: 'ZAH-yin', he: 'ז', value: 7, means: 'Sword', mean: 'the sword', kind: 'single', of: 'Gemini', sign: 'Gemini', sound: 'Z', heard: 'Which letter sounds like Z?', hue: '255,150,84',
    look: 'Zayin means sword. The handle sits across the top, and a thin blade hangs below it.', carries: 'Zayin is Gemini, the twins. Its card is The Lovers: two people, and a choice to make.' },
  cheth: { n: 7, name: 'Cheth', say: 'KHET', he: 'ח', value: 8, means: 'Fence', mean: 'the fence', kind: 'single', of: 'Cancer', sign: 'Cancer', sound: 'KH', heard: 'Which letter sounds like KH, at the back of the throat?', hue: '255,186,156',
    look: 'Cheth means fence. It has two posts and a rail, with no gap anywhere.', carries: 'Cheth is Cancer, the crab in its shell. Its card is The Chariot, a strong wall that can move.' },
  teth: { n: 8, name: 'Teth', say: 'TET', he: 'ט', value: 9, means: 'Serpent', mean: 'the serpent', kind: 'single', of: 'Leo', sign: 'Leo', sound: 'T', heard: 'Which letter sounds like T?', hue: '226,248,140',
    look: 'Teth means serpent. It curls round on itself, with its head tucked inside.', carries: 'Teth is Leo, the lion. Its card is Strength, where a gentle hand calms a wild animal.' },
  yod: { n: 9, name: 'Yod', say: 'YOHD', he: 'י', value: 10, means: 'Hand', mean: 'the hand', kind: 'single', of: 'Virgo', sign: 'Virgo', sound: 'Y', heard: 'Which letter sounds like Y?', hue: '176,236,110',
    look: 'Yod means hand. It is the smallest letter, like a spark, and the other letters are said to be made from it.', carries: 'Yod is Virgo, careful and exact. Its card is The Hermit, who holds up one small lamp.' },
  kaph: { n: 10, name: 'Kaph', say: 'KAHF', he: 'כ', value: 20, means: 'Palm of the hand', mean: 'the palm', kind: 'double', of: 'Jupiter', sign: 'jupiter', sound: 'K or KH', heard: 'Which letter sounds like K, or KH?', hue: '92,146,255',
    look: 'Kaph means the palm of the hand. It curves, like a hand ready to hold something.', carries: 'Kaph is Jupiter, the planet of luck. Its card is the Wheel of Fortune, which turns for everyone.' },
  lamed: { n: 11, name: 'Lamed', say: 'LAH-med', he: 'ל', value: 30, means: 'Ox-goad', mean: 'the ox-goad', kind: 'single', of: 'Libra', sign: 'Libra', sound: 'L', heard: 'Which letter sounds like L?', hue: '52,214,120',
    look: 'Lamed means ox-goad, the stick that keeps an ox walking straight. It is the tallest letter.', carries: 'Lamed is Libra, the scales. Its card is Justice, which weighs things and keeps them fair.' },
  mem: { n: 12, name: 'Mem', say: 'MEM', he: 'מ', value: 40, means: 'Water', mean: 'water', kind: 'mother', of: 'Water', sign: 'Water', sound: 'M', heard: 'Which letter sounds like M?', hue: '52,122,255',
    look: 'Mem means water. The oldest Mem was a wavy line, like the top of the sea.', carries: 'Mem is water, and sounds like a hum. Its card is The Hanged Man, as calm as a still pool.' },
  nun: { n: 13, name: 'Nun', say: 'NOON', he: 'נ', value: 50, means: 'Fish', mean: 'the fish', kind: 'single', of: 'Scorpio', sign: 'Scorpio', sound: 'N', heard: 'Which letter sounds like N?', hue: '36,204,190',
    look: 'Nun means fish. It is slim and bent, like a fish turning in the water.', carries: 'Nun is Scorpio, at home in deep water. Its card is Death, which means change: one thing ends and another begins.' },
  samekh: { n: 14, name: 'Samekh', say: 'SAH-mekh', he: 'ס', value: 60, means: 'Prop', mean: 'the prop', kind: 'single', of: 'Sagittarius', sign: 'Sagittarius', sound: 'S', heard: 'Which letter sounds like S?', hue: '72,156,255',
    look: 'Samekh means prop, something that holds you up, like a tent pole. It is a closed ring.', carries: 'Samekh is Sagittarius, the archer. Its card is Temperance, and its path runs straight down, like an arrow.' },
  ayin: { n: 15, name: 'Ayin', say: 'AH-yin', he: 'ע', value: 70, means: 'Eye', mean: 'the eye', kind: 'single', of: 'Capricorn', sign: 'Capricorn', sound: 'Silent', heard: 'Which letter is silent?', hue: '120,126,255',
    look: 'Ayin means eye. The oldest Ayin was a plain circle, just like one.', carries: 'Ayin is Capricorn, the goat that climbs. Its card is The Devil. Look closely, and the chains are loose.' },
  peh: { n: 16, name: 'Peh', say: 'PAY', he: 'פ', value: 80, means: 'Mouth', mean: 'the mouth', kind: 'double', of: 'Mars', sign: 'mars', sound: 'P or F', heard: 'Which letter sounds like P, or F?', hue: '250,60,96',
    look: 'Peh means mouth. It is open on one side, with a small tongue curled inside.', carries: 'Peh is Mars. Its card is The Tower: one true word can bring down a wall.' },
  tzaddi: { n: 17, name: 'Tzaddi', say: 'TSAH-dee', he: 'צ', value: 90, means: 'Fish-hook', mean: 'the fish-hook', kind: 'single', of: 'Aquarius', sign: 'Aquarius', sound: 'TS', heard: 'Which letter sounds like TS?', hue: '178,118,255',
    look: 'Tzaddi means fish-hook. Its foot bends back, like a hook waiting under the water.', carries: 'Tzaddi is Aquarius, the water carrier. Its card is The Star, and hope poured out for everyone.' },
  qoph: { n: 18, name: 'Qoph', say: 'KOHF', he: 'ק', value: 100, means: 'Back of the head', mean: 'the back of the head', kind: 'single', of: 'Pisces', sign: 'Pisces', sound: 'K', heard: 'Which letter sounds like K?', hue: '240,92,190',
    look: 'Qoph means the back of the head. Its left leg hangs down below the line, like the neck.', carries: 'Qoph is Pisces, the dreamer. Its card is The Moon, and its path is walked by night.' },
  resh: { n: 19, name: 'Resh', say: 'RAYSH', he: 'ר', value: 200, means: 'Head', mean: 'the head', kind: 'double', of: 'The Sun', sign: 'sun', sound: 'R', heard: 'Which letter sounds like R?', hue: '255,242,160',
    look: 'Resh means head. The line runs over the top and down the back of the neck.', carries: 'Resh is the Sun, and so is its card. It is a face turned to the light.' },
  shin: { n: 20, name: 'Shin', say: 'SHEEN', he: 'ש', value: 300, means: 'Tooth', mean: 'the tooth', kind: 'mother', of: 'Fire', sign: 'Fire', sound: 'SH or S', heard: 'Which letter sounds like SH, or S?', hue: '255,72,84',
    look: 'Shin means tooth. Its three points stand up like the roots of a tooth, or like three flames.', carries: 'Shin is fire, and hisses like it. Its card is Judgement, the call that wakes everyone up.' },
  tau: { n: 21, name: 'Tau', say: 'TAHV', he: 'ת', value: 400, means: 'Mark', mean: 'the mark', kind: 'double', of: 'Saturn', sign: 'saturn', sound: 'T', heard: 'Which letter sounds like T?', hue: '152,128,232',
    look: 'Tau means a mark, like a signature. The oldest Tau was just a small cross.', carries: 'Tau is Saturn, and the earth as well. Its card is The World, and its path is the first you climb.' },
};
/** In the order of the alphabet. */
export const LETTER_IDS = Object.keys(LETTERS) as LetterId[];
export const MOTHERS = LETTER_IDS.filter((k) => LETTERS[k].kind === 'mother'), DOUBLES = LETTER_IDS.filter((k) => LETTERS[k].kind === 'double'), SINGLES = LETTER_IDS.filter((k) => LETTERS[k].kind === 'single');
/** The ten taught first: the mothers and the doubles. */
export const FIRST = LETTER_IDS.filter((k) => LETTERS[k].kind !== 'single');
/** What sort of thing a letter carries. */
export const CARRIES = { mother: 'Element', double: 'Planet', single: 'Sign' } as const;
export const cardOf = (k: LetterId) => `major-${String(LETTERS[k].n).padStart(2, '0')}`;
/** The four letters of the Name, one for each world. */
export const OF_NAME: Record<WorldId, LetterId> = { atziluth: 'yod', briah: 'heh', yetzirah: 'vav', assiah: 'heh' };
/** The five letters that change at the end of a word, and how. */
export const FINAL_IDS = Object.keys(FINALS) as FinalId[];
export const AT_END: Record<FinalId, string> = { kaph: 'Kaph straightens out into one long leg', mem: 'Mem closes up into a square box', nun: 'Nun straightens out into a single long line', peh: 'Peh unrolls into a long leg', tzaddi: 'Tzaddi drops a long, straight tail' };
/** Letters that are easily taken for each other: among the first ten, and with the singles. */
export const ALIKE: [LetterId, LetterId][] = [['beth', 'kaph'], ['daleth', 'resh'], ['kaph', 'peh'], ['resh', 'tau']], ALIKE_LATER: [LetterId, LetterId][] = [['vav', 'zayin'], ['heh', 'cheth'], ['gimel', 'nun'], ['ayin', 'tzaddi']];
/** Letters whose meanings are too near each other to be set side by side; and whether two share a sound. */
export const nearMeans = (a: LetterId, b: LetterId) => [['yod', 'kaph'], ['resh', 'qoph']].some((p) => p.includes(a) && p.includes(b));
const sounds = (k: LetterId) => LETTERS[k].sound.split(' or ');
export const sameSound = (a: LetterId, b: LetterId) => sounds(a).some((x) => sounds(b).includes(x));

const lines = (k: LetterId, cls: string) => `<g class="${cls}">${SHAPES[k].pic.map((d) => `<path d="${d}"/>`).join('')}</g>`;
/** The outline of each letter, kept once in the page, so that the lines of a drawing can darken where they cross it. */
export const letterClips = LETTER_IDS.map((k) => `<clipPath id="tl-in-${k}"><path d="${SHAPES[k].d}"/></clipPath>`).join('');
/** A letter by itself; plain, so that its colour does not give an answer away, or in its own colour. */
export const letterSvg = (k: LetterId, own = false) => `<svg class="rn" viewBox="14 8 72 84" aria-hidden="true"${own ? ` style="color:rgb(${LETTERS[k].hue})"` : ''}><path d="${SHAPES[k].d}"/></svg>`;
/** The shape a letter takes at the end of a word. */
export const finalSvg = (k: FinalId, own = false) => `<svg class="rn fin" viewBox="14 8 72 100" aria-hidden="true"${own ? ` style="color:rgb(${LETTERS[k].hue})"` : ''}><path d="${FINALS[k]}"/></svg>`;
/** A letter with the drawing of what it means: the drawing shows first, and the letter comes up through it. */
export const letterPic = (k: LetterId) => `<svg class="rn-pic" viewBox="3 3 94 94" role="img" aria-label="${LETTERS[k].name}, drawn over ${LETTERS[k].mean}" style="--w:${LETTERS[k].hue}">${lines(k, 'pc')}<g class="gl"><path class="rn-d" d="${SHAPES[k].d}"/><g clip-path="url(#tl-in-${k})">${lines(k, 'pc in')}</g></g></svg>`;
/** A letter to draw: faint at first, and filled with light along each line as it is followed. */
export const letterTrace = (k: LetterId) => `<svg class="rn-tr" viewBox="8 6 84 88" role="group" aria-label="${LETTERS[k].name}, to draw" style="--w:${LETTERS[k].hue}"><mask id="tl-tr" maskUnits="userSpaceOnUse" x="0" y="0" width="100" height="100">${SHAPES[k].lines.map((d, i) => `<path class="tr-m" data-l="${i}" d="${d}"/>`).join('')}</mask>
  <path class="tr-bg" d="${SHAPES[k].d}"/><path class="rn-d" d="${SHAPES[k].d}" mask="url(#tl-tr)"/>${SHAPES[k].lines.map((d, i) => `<path class="tr-l" data-l="${i}" d="${d}"/>`).join('')}${SHAPES[k].lines.map((_, i) => `<g class="tr-dot" data-l="${i}" role="button" tabindex="0" aria-label="Draw line ${i + 1} of ${SHAPES[k].lines.length}"><circle class="ht" r="10"/><circle class="bd" r="4.6"/><text y="1.9">${i + 1}</text></g>`).join('')}</svg>`;
/** Where each letter sits on the Tree: near the middle of its path, clear of the lamps and their names. */
export const SEATS: Record<LetterId, [number, number]> = { aleph: [200, 65], beth: [100, 65], gimel: [150, 176], daleth: [150, 96], kaph: [250, 278], mem: [50, 278], peh: [150, 340], resh: [100, 371], shin: [100, 413], tau: [150, 455],
  heh: [208, 164], vav: [250, 158], zayin: [92, 164], cheth: [50, 158], teth: [112, 196], yod: [200, 227], lamed: [100, 227], nun: [200, 299], samekh: [150, 367], ayin: [100, 299], tzaddi: [200, 371], qoph: [200, 413] };
/** A letter in its place on the Tree. */
export const seatSvg = (k: LetterId, cls = '') => `<g class="tl-rune${cls}" data-rune="${k}" style="--w:${LETTERS[k].hue}" transform="translate(${SEATS[k].join(' ')})"><circle r="10"/><path d="${SHAPES[k].d}" transform="scale(.19) translate(-50 -50)"/></g>`;
/** The colour of the letter on a path, by the path’s place in PATHS. */
export const pathHue = (i: number) => LETTERS[LETTER_IDS[i]].hue;
/** Letters stacked over a drawing 268 wide, for a lesson's small picture. */
export function stackSvg(ids: LetterId[]): string {
  if (ids.length > 10) return `<g class="stk">${ids.map((k, i) => `<path d="${SHAPES[k].d}" style="fill:rgb(${LETTERS[k].hue})" transform="translate(${[228, 150, 72][i % 3] - (i === ids.length - 1 && i % 3 === 0 ? 78 : 0)} ${32 + 65 * Math.floor(i / 3)}) scale(.8) translate(-50 -50)"/>`).join('')}</g>`;
  const two = ids.length > 3, h = two ? 98 : ids.length === 1 ? 230 : 160, rows = two ? Math.ceil(ids.length / 2) : ids.length, top = 260 - (rows * h) / 2;
  return `<g class="stk">${ids.map((k, i) => { const x = two ? (i % 2 ? 90 : 210) : 150, y = top + h * ((two ? Math.floor(i / 2) : i) + .5), s = two ? 1.18 : ids.length === 1 ? 2.7 : 2; return `<path d="${SHAPES[k].d}" style="fill:rgb(${LETTERS[k].hue})" transform="translate(${x} ${y}) scale(${s}) translate(-50 -50)"/>`; }).join('')}</g>`;
}
