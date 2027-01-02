import { sigilPath } from '../deck/sigils';
// The engraving on each badge: line drawings about a centre at 0,0, reaching 28 or so each way. `f` marks what is
// filled rather than drawn in line; the a- classes give each emblem its one small movement (badges.css).
const f = (n: number) => +n.toFixed(2);
const L = (d: string, c = '', x = '') => `<path d="${d}"${c ? ` class="${c}"` : ''}${x}/>`;
const O = (x: number, y: number, r: number, c = '') => `<circle cx="${f(x)}" cy="${f(y)}" r="${r}"${c ? ` class="${c}"` : ''}/>`;
const G = (c: string, body: string, x = '') => `<g class="${c}"${x}>${body}</g>`;
const at = (deg: number, r: number) => [Math.sin((deg * Math.PI) / 180) * r, -Math.cos((deg * Math.PI) / 180) * r];
const p = ([x, y]: number[]) => `${f(x)} ${f(y)}`;
/** `n` lines like the spokes of a wheel, from r0 to r1. */
const rays = (n: number, r0: number, r1: number, off = 0) => Array.from({ length: n }, (_, i) => `M${p(at((360 / n) * i + off, r0))}L${p(at((360 / n) * i + off, r1))}`).join('');
export const star = (n: number, R: number, r: number, x = 0, y = 0) => `M${Array.from({ length: n * 2 }, (_, i) => { const q = at((180 / n) * i, i % 2 ? r : R); return p([q[0] + x, q[1] + y]); }).join('L')}Z`;
const spark = (x: number, y: number, r = 4, c = 'f a-twinkle') => L(star(4, r, r * 0.3, x, y), c);
const card = (x: number, y: number, w = 15, h = 25) => `M${f(x - w / 2)} ${f(y - h / 2)}h${w}v${h}h${-w}Z`;
const FLAME = 'M0 14C-9 14-13 7-11 0C-10-4-6-6-6-12C-1-9 1-5 1-1C4-3 5-6 5-10C10-5 12 0 11 5C10 11 6 14 0 14Z';
const CRESCENT = 'M9-20A21 21 0 1 0 20 9A17 17 0 0 1 9-20Z';
const BOOK = 'M0 16C-7 11-16 10-25 12V-10C-16-12-7-11 0-6C7-11 16-12 25-10V12C16 10 7 11 0 16ZM0-6V16';
const crown = (y: number, s = 1) => `M${f(-20 * s)} ${f(y + 10 * s)}L${f(-24 * s)} ${f(y - 8 * s)}L${f(-11 * s)} ${f(y)}L0 ${f(y - 15 * s)}L${f(11 * s)} ${f(y)}L${f(24 * s)} ${f(y - 8 * s)}L${f(20 * s)} ${f(y + 10 * s)}Z`;
const link = (x: number, y: number, deg: number, w = 18, h = 11) => `<rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="${h / 2}" transform="translate(${f(x)} ${f(y)}) rotate(${deg})"/>`;

/** A sign's or planet's glyph, `s` units across, centred on x, y. */
const glyph = (name: string, x: number, y: number, s: number, w = 1.7) => `<path d="${sigilPath(name) ?? ''}" transform="translate(${f(x - s / 2)} ${f(y - s / 2)}) scale(${f(s / 100)})" stroke-width="${f((w * 100) / s)}"/>`;
/** An element's own triangle, alight, with its three signs at the corners. */
const element = (signs: string[], up: boolean, bar: boolean) => {
  const k = up ? 1 : -1, tri = `M0 ${-10.5 * k}L10 ${6.5 * k}H-10Z`;
  return L(`M5 ${-11 * k}L15 ${5 * k}M-5 ${-11 * k}L-15 ${5 * k}M-10 ${14.5 * k}H10`, 'thin') + G('a-glow', L(tri, bar ? '' : 'f') + (bar ? L(`M-7 ${-1.6 * k}H7`) : ''))
    + [[0, -20.5], [20, 13.5], [-20, 13.5]].map(([x, y], i) => glyph(signs[i], x, y * k, 16.5, 1.9)).join('');
};

/** Hebrew letters as the strokes that draw them, the same ones the lessons trace (tree/shapes.ts), in a box of 100. */
export const STROKES = { aleph: 'M27 22L72 79M58 19C59 28 65 29 69 31C61 41 57 45 57 54M38 46C30 56 29 61 32 69C34 76 35 81 28 83', mem: 'M29 18C29 27 34 30 41 32C33 45 29 62 29 83M46 37C50 26 60 26 66 38C71 48 71 60 68 77H43', shin: 'M21 18C22 28 30 29 29 38C25 50 29 66 33 77H60M44 18C45 28 53 29 52 38L38 72M67 18C68 28 79 29 78 36C72 50 63 60 60 76', beth: 'M32 18C32 27 35 29 42 29H58C68 29 70 38 69 50C69 60 67 66 64 76M31 78H71', gimel: 'M42 18C42 27 46 30 58 30C59 42 56 48 59 56C62 65 67 71 67 83M57 64C53 73 50 78 33 78', daleth: 'M31 18C31 27 35 29 42 29H71M66 33C60 42 62 54 62 66C62 74 62 80 58 83', kaph: 'M34 18C33 27 36 29 43 29H56C68 29 70 44 70 54C70 68 64 78 53 78H30', peh: 'M31 18C31 27 35 29 42 29H58C69 29 72 44 71 56C70 67 69 78 64 78H28M39 35C32 43 31 50 31 60M33 52H40C45 52 45 55 45 59', resh: 'M30 18C30 27 35 29 42 29H56C68 29 69 35 69 47V74C69 80 68 83 65 84', tau: 'M34 18C33 27 38 29 45 29H60C74 29 73 36 74 48L75 74C75 80 74 83 71 84M42 35C34 45 36 54 39 64C41 74 38 78 24 78', lamed: 'M33 12C34 19 38 18 35 27C32 37 37 41 44 41H58C67 42 68 52 63 59C56 66 46 72 48 87' };
const letter = (k: keyof typeof STROKES, x: number, y: number, s: number, w: number) => `<path d="${STROKES[k]}" transform="translate(${f(x - s / 2)} ${f(y - s / 2)}) scale(${f(s / 100)})" stroke-width="${f((w * 100) / s)}"/>`;
/** The Tree of Life at the size of a coin: its ten lamps, and the pairs that a path joins. */
const NODES = [[0, -26], [14.5, -18], [-14.5, -18], [14.5, -5], [-14.5, -5], [0, 1.5], [14.5, 9], [-14.5, 9], [0, 15.5], [0, 25.5]];
export const WAYS = [[1, 2], [1, 3], [1, 6], [2, 3], [2, 4], [2, 6], [3, 5], [3, 6], [4, 5], [4, 6], [4, 7], [5, 6], [5, 8], [6, 7], [6, 8], [6, 9], [7, 8], [7, 9], [7, 10], [8, 9], [8, 10], [9, 10]];

/** A dark edge round a shape, so that it stands in front of what it crosses. */
const CASED = ' style="paint-order:stroke;stroke:var(--lo);stroke-width:2.2"';
const TREE = (r: number) => `<g opacity=".7">${L(WAYS.map(([a, b]) => `M${p(NODES[a - 1])}L${p(NODES[b - 1])}`).join(''), 'thin')}</g>` + NODES.map(([x, y]) => O(x, y, r, 'f')).join('');
/** A serpent winding up: thin at the tail and full in the body. Its two sides are set out from the line it follows. */
const SERPENT = (() => {
  const N = 72, mid = (t: number) => [Math.sin(t * Math.PI * 3.3 - 0.35) * (12.5 - 3 * t), 25 - 40 * t], half = (t: number) => (t > 0.85 ? 2.15 - 3.2 * (t - 0.85) : 0.3 + 1.85 * Math.min(1, t / 0.5) ** 0.8);
  const way = (t: number) => { const a = mid(t - 0.004), b = mid(t + 0.004); return Math.atan2(b[1] - a[1], b[0] - a[0]); };
  const side = (k: number) => Array.from({ length: N + 1 }, (_, i) => { const t = i / N, [x, y] = mid(t), h = half(t) * k; return p([x - Math.sin(way(t)) * h, y + Math.cos(way(t)) * h]); });
  const body = `M${[...side(1), ...side(-1).reverse()].join('L')}Z`, HEAD = 'M-2.500-1.600C-0.500-3.400 2.500-3.200 6.500-0.300V0.300C2.500 3.200-0.500 3.400-2.500 1.600Z', head = (x: string) => `<g transform="translate(${p(mid(1))}) rotate(${f((way(1) * 180) / Math.PI)})">${x}</g>`;
  return head(L(HEAD, 'f', CASED)) + L(body, 'f', CASED) + head(L(HEAD, 'f') + '<circle cx="1.800" cy="0" r="0.900" style="fill:var(--lo);stroke:none"/>');
})();

export const EMBLEMS: Record<string, string> = {
  // the birth chart: its wheel turning about the aspects
  chart: G('a-spin', O(0, 0, 27) + O(0, 0, 19) + L(rays(12, 19, 27))) + L(`M${p(at(20, 18))}L${p(at(140, 18))}L${p(at(262, 18))}Z`) + O(0, 0, 3.5, 'f a-pulse') + O(...(at(20, 18) as [number, number]), 2.6, 'f') + O(...(at(140, 18) as [number, number]), 2.6, 'f') + O(...(at(262, 18) as [number, number]), 2.6, 'f'),
  'read-1': L(BOOK) + L('M-19-4C-14-5-9-4-5-2M-19 3C-14 2-9 3-5 5M19-4C14-5 9-4 5-2M19 3C14 2 9 3 5 5', 'thin') + spark(0, -18, 7),
  'read-25': L('M-22 21H18V11H-22ZM-17 11H22V1H-17ZM-21 1H15V-9H-21Z') + L('M-15 21V11M-10 11V1M-14 1V-9', 'thin') + spark(2, -19, 8),
  'read-100': G('', L(BOOK), ' transform="translate(0 9)"') + G('a-pulse', L('M-15-14C-8-23 8-23 15-14C8-6-8-6-15-14Z') + O(0, -14, 4.5, 'f')) + L('M0-28V-24M-13-25L-11-22M13-25L11-22'),
  'lesson-1': G('a-sway', O(0, -15, 10) + O(0, -15, 4) + L('M0-5V26M0 25H10V19M0 16H7V11') + L('M-4-1H4')),
  'lesson-5': L('M0-17A17 17 0 0 0 0 17Z', 'f') + L('M0-17A17 17 0 0 1 0 17') + G('a-glow', L(`M${[200, 230, 260, 280, 310, 340].map((d) => `${p(at(d, 21))}L${p(at(d, 28))}`).join('M')}`)) + spark(9, -4, 3.5) + spark(8, 7, 2.6) + spark(23, -14, 3.5) + spark(24, 12, 3),
  'lesson-all': O(0, 0, 27) + L('M0-26L22.500 13H-22.500Z') + L('M-11.200-6.500H11.200V13H-11.200Z') + O(0, 3.2, 9.6) + G('a-glow', O(0, 3.2, 4, 'f')),
  'cards-1': G('a-fan-l', L(card(0, -1)), ' transform="rotate(-22 0 22)"') + G('a-fan-r', L(card(0, -1)), ' transform="rotate(22 0 22)"') + `<path d="${card(0, -2, 16, 27)}" class="solid"/>` + L(star(8, 6, 2.6, 0, -2), 'f a-twinkle'),
  'cards-25': G('a-sway', link(-11, -11, 45, 27, 15) + link(11, 11, 45, 27, 15) + link(0, 0, 45, 16, 5)) + spark(17, -17, 5) + spark(-17, 17, 5),
  'cards-all': G('a-spin', Array.from({ length: 10 }, (_, i) => link(...(at(i * 36, 24) as [number, number]), i * 36, 17, 8)).join('')) + L(crown(2, 0.52)) + L('M-10 10H10'),
  'streak-3': G('a-flame', L(FLAME) + L('M0 12C-4 11-5 7-2 3C2 6 4 9 0 12Z', 'f'), ' transform="translate(0 -7)"') + L('M-19 12H19C17 20 10 23 0 23S-17 20-19 12ZM-9 27H9'),
  'streak-7': G('a-spin', L(star(7, 28, 17))) + G('a-flame', L(FLAME, 'f'), ' transform="translate(0 0) scale(.72)"'),
  'streak-30': G('a-spin', Array.from({ length: 8 }, (_, i) => { const [x, y] = at(i * 45, 24), k = Math.min(i, 8 - i); return O(x, y, 3.8) + (k ? O(x, y, k * 0.95, 'f') : ''); }).join('')) + G('a-pulse', L(CRESCENT, 'f'), ' transform="scale(.6) rotate(12)"'),
  'journal-1': G('a-write', L('M20-26C4-22-8-8-12 12L-15 21M20-26C23-12 12 4-10 10') + L('M12-15L-11 11M4-15L6-9M-2-9L1-3', 'thin')) + L('M-19 25C-12 21-8 27-1 24S10 22 19 25'),
  'journal-10': L('M-17-24H14C17-24 19-22 19-19V24H-14C-17 24-19 22-19 19V-22C-19-23-18-24-17-24ZM-12-24V24') + L('M9 24V29L12 27L15 29V24', 'f') + G('a-pulse', L(CRESCENT, 'f'), ' transform="translate(3 -2) scale(.46)"') + spark(11, -13, 3),
  'reading-1': L(card(-18, 6, 13, 22) + card(18, 6, 13, 22)) + L(card(0, 3, 14, 25)) + G('a-glow', L(star(8, 8, 3.4, 0, -20), 'f')) + spark(0, 3, 4.5) + L('M-18 1V11M-22 6H-14M18 1V11M14 6H22', 'thin'),
  'reading-10': O(0, -5, 20) + L('M-13 13L-18 24H18L13 13M-22 27H22') + L('M-13-9A14 14 0 0 1-4-18', 'thin') + G('a-spin-c', spark(0, -5, 9) + O(-8, 2, 1.500, 'f') + O(9, -11, 1.500, 'f')),
  // the tarot Path
  'path-1': G('a-glow', O(0, -14, 6, 'f') + L(`M${[-90, -60, -30, 0, 30, 60, 90].map((d) => { const a = at(d, 9.5), b = at(d, 14); return `${f(a[0])} ${f(a[1] - 14)}L${f(b[0])} ${f(b[1] - 14)}`; }).join('M')}`)) + L('M-28 2C-20-5-13-6-6-1M6-1C13-7 21-6 28 2M-6-1H6') + L('M-1-1C-5 5 7 7 3 13C0 18-13 19-15 27H11C10 20 17 17 15 11C13 6 3 4 2-1Z', 'f'),
  'path-u1': L(card(-6, 5, 25, 37)) + `<path d="${card(-1, 1, 25, 37)}" class="solid"/>` + `<path d="${card(4, -4, 25, 37)}" class="solid"/>` + L(card(4, -4, 19, 31), 'thin') + G('a-glow', L(star(8, 8, 3.2, 4, -4), 'f')),
  'path-u2': G('a-sway', L('M-20 26L17-19') + L('M17-19C26-18 29-9 24-3C18 3 8 0 7-8C7-14 11-19 17-19ZM17-19C12-24 14-28 18-27C22-26 21-22 17-19Z') + O(14, -9, 1.500, 'f') + O(20, -7, 1.500, 'f')) + spark(-15, -12, 5) + spark(12, 17, 4),
  // the Hermit's lantern; the sun coming up over the moon; the wreath of The World
  'path-u3': G('a-sway', L('M-7-22A7 7 0 0 1 7-22M-12-14L-8-20H8L12-14ZM-11-14V16M11-14V16M-14 16H14V22H-14Z') + L(star(6, 9, 4.6, 0, 1), 'f a-pulse')) + G('a-glow', L('M-17-4L-26-8M-18 4H-27M-17 11L-25 15M17-4L26-8M18 4H27M17 11L25 15')),
  'path-u4': G('a-glow', L(`M${[-75, -50, -25, 0, 25, 50, 75].map((d) => { const a = at(d, 17), b = at(d, 24); return `${f(a[0])} ${f(a[1])}L${f(b[0])} ${f(b[1])}`; }).join('M')}`)) + L('M-12 3A12 12 0 0 1 12 3Z', 'f') + L('M-28 3H28') + L('M-15 9A17 17 0 0 0 15 9A22 22 0 0 1-15 9Z', 'f') + spark(-22, 14, 3.5) + spark(22, 14, 3.5),
  // the four elements, two pointing up and two down, about a turning number wheel
  'path-u5': G('a-spin', O(0, 0, 27) + L(rays(10, 23, 27))) + G('a-glow', L('M-9-17L-1-3H-17ZM-9 17L-1 3H-17Z') + L('M9-17L17-3H1ZM4.500-9H13.500M9 17L17 3H1ZM4.500 9H13.500')) + O(0, 0, 2, 'f a-pulse'),
  // three crossed wands, budding, with a flame above where they meet
  'path-u6': L('M-17 25L11-1M17 25L-11-1M0 26V6M-20 28L-14 22M20 28L14 22') + L('M-10 18Q-17 17-18 11Q-11 11-10 18ZM10 18Q17 17 18 11Q11 11 10 18Z', 'f') + G('a-glow', L(FLAME, 'f'), ' transform="translate(0 -13)"') + spark(-20, -12, 3.5) + spark(20, -12, 3.5),
  // a brimming cup, and a heart rising out of it
  'path-u7': L('M-17-4C-17 8-8 13 0 13C8 13 17 8 17-4ZM0 13V22M-10 26Q0 18 10 26Z') + L('M-15.500 1C-10-2-5 4 0 1C5-2 10 4 15.500 1C14 8 7 11.500 0 11.500C-7 11.500-14 8-15.500 1Z', 'f') + G('a-pulse', L('M0-9C-8-15-9-19-7-22C-5-25-1-24 0-20C1-24 5-25 7-22C9-19 8-15 0-9Z', 'f')) + spark(-18, -15, 3.5) + spark(18, -15, 3.5),
  // an upright sword through a crown, with the light running off its edge
  'path-u8': L('M-3-24L0-28L3-24V10H-3ZM0-23V8') + L('M-12 10H12V14H-12ZM-2 14H2V22H-2Z', 'f') + O(0, 25, 2.6, 'f') + L('M-14-6L-17-17L-9-12M14-6L17-17L9-12M-14-6H-3M3-6H14M-13-2H-3M3-2H13') + G('a-glow', L('M-20 4L-26 7M20 4L26 7M-19-1H-26M19-1H26')),
  // a coin ripe on the vine, with leaves about it
  'path-u9': G('a-sway', L('M0 28C-3 20-20 20-22 6C-24-8-14-22 0-23C14-22 24-8 22 6C20 20 3 20 0 28') + L([[-22, 6, -100], [-17, -13, -50], [17, -13, 50], [22, 6, 100], [-14, 19, -140], [14, 19, 140]].map(([x, y, d]) => { const [a, b] = at(d, 9), [c, e] = at(d + 90, 3.4); return `M${f(x)} ${f(y)}Q${f(x + a / 2 + c)} ${f(y + b / 2 + e)} ${f(x + a)} ${f(y + b)}Q${f(x + a / 2 - c)} ${f(y + b / 2 - e)} ${f(x)} ${f(y)}Z`; }).join(''), 'f')) + O(0, 0, 13) + G('a-glow', L(`M${[0, 144, 288, 72, 216].map((d) => p(at(d, 12))).join('L')}Z`)),
  // a crown over an empty throne; and a fan of cards inside a ring of seventy-eight points
  'path-u10': L('M-12 26V-4L0-10L12-4V26M-12 12H12M-17 26V8M17 26V8M-20 26H20') + G('a-glow', L(crown(-17, 0.5), 'f')) + spark(-20, -8, 3.5) + spark(20, -8, 3.5),
  'path-deck': G('a-spin', Array.from({ length: 78 }, (_, i) => O(...(at(i * (360 / 78), i % 2 ? 24.6 : 27.2) as [number, number]), 0.75, 'f')).join('')) + L(card(0, 0, 13, 22), '', ' transform="rotate(-34 0 14)"') + L(card(0, 0, 13, 22), '', ' transform="rotate(34 0 14)"') + `<path d="${card(0, -3, 15, 25)}" class="solid"/>` + G('a-pulse', L(star(8, 6, 2.4, 0, -3), 'f')),
  // one card, the same whichever way up it lies, and the way round between them
  'path-u11': L(card(0, 0, 21, 35)) + L(star(5, 5.5, 2.3, 0, -8), 'f') + L(star(5, 5.5, 2.3), 'f', ' transform="translate(0 8) rotate(180)"') + L('M-7 0H7', 'thin') + G('a-spin', L('M-14-20A24.500 24.500 0 0 1 14-20M14 20A24.500 24.500 0 0 1-14 20') + L('M19-15.500L11.500-17L16-23.500ZM-19 15.500L-11.500 17L-16 23.500Z', 'f')),
  // a whole Celtic Cross under a turning sun: six cards and the staff of four
  'path-u12': G('a-spin', L(rays(24, 24.500, 27.500)) + O(0, 0, 24)) + L([[-6, 0], [-6, -11.500], [-6, 11.500], [-14, 0], [2, 0], [11.500, -13.500], [11.500, -4.500], [11.500, 4.500], [11.500, 13.500]].map(([x, y]) => card(x, y, 4.800, 7.800)).join('')) + G('a-glow', L(card(-6, 0, 8.500, 3.200), 'f')),
  // forty points around the four suits: a wand, a cup, a sword and a coin
  'path-forty': G('a-spin', Array.from({ length: 40 }, (_, i) => O(...(at(i * 9, i % 10 ? 26.5 : 25.5) as [number, number]), i % 10 ? 1 : 2, 'f')).join('')) + L('M0-3V3M-3 0H3', 'thin') + L('M0-21V-7M0-17L4-20M0-13L-4-16') + L('M8-5H20C20 2 17 4 14 4C11 4 8 2 8-5ZM14 4V8M10 9H18') + L('M0 7L2 10V18H-2V10ZM-5 18H5M0 18V22') + O(-14, 0, 6.5) + G('a-glow', L(`M${[0, 144, 288, 72, 216].map((d) => { const q = at(d, 6); return p([q[0] - 14, q[1]]); }).join('L')}Z`)),
  // four roads that meet, with a suit's sign at the end of each
  'path-crossed': L('M-3.500-14V-3.500H-14M3.500-14V-3.500H14M-3.500 14V3.500H-14M3.500 14V3.500H14') + G('a-spin', L(star(4, 7, 2.2), 'f')) + L('M0-27C-5-22-4-17 0-17C4-17 5-22 0-27ZM0 27C-6 21-4 17 0 17C4 17 6 21 0 27Z', 'f') + L('M17-4L27 0L17 4L20 0Z', 'f') + O(-22, 0, 5) + O(-22, 0, 1.6, 'f') + G('a-glow', L('M-12-12L-19-19M12-12L19-19M-12 12L-19 19M12 12L19 19')),
  // the wheel of twelve signs about the seven old lights
  'path-above': G('a-spin', O(0, 0, 27) + O(0, 0, 20) + L(rays(12, 20, 27, 15)) + Array.from({ length: 12 }, (_, i) => O(...(at(i * 30, 23.5) as [number, number]), 1.3, 'f')).join('')) + G('a-glow', L(rays(8, 7.5, 11))) + O(0, 0, 5, 'f') + Array.from({ length: 6 }, (_, i) => O(...(at(i * 60 + 30, 14.5) as [number, number]), 1.9, 'f')).join(''),
  'path-majors': G('', Array.from({ length: 22 }, (_, i) => { const d = (360 / 22) * (i + 0.5), a = (d * Math.PI) / 180; return `<path class="f" d="M0-4.600C2.400-1.500 2.400 1.500 0 4.600C-2.400 1.500-2.400-1.500 0-4.600Z" transform="translate(${f(Math.sin(a) * 19)} ${f(-Math.cos(a) * 24.5)}) rotate(${f(d + (d < 180 ? -62 : -118))})"/>`; }).join('')) + G('a-spin', L(star(8, 12, 5))) + O(0, 0, 3, 'f a-pulse'),
  'path-perfect': L('M-14-18H14L26-4L0 26L-26-4ZM-26-4H26M-14-18L-8-4L0 26L8-4L14-18M-8-4L0-18L8-4') + spark(20, -22, 5),
  'path-perfect-10': G('a-glow', L(rays(16, 21, 28))) + L('M-25 0C-13-15 13-15 25 0C13 15-13 15-25 0Z') + O(0, 0, 9) + L('M0-6L5 0L0 6L-5 0Z', 'f a-pulse'),
  'path-speed': L('M0-8V27M-8 20H8') + G('a-wing-l', L('M-3-10C-12-22-22-22-28-19C-26-13-20-11-16-11C-19-8-13-4-9-5C-9-1-5 0-3-2')) + G('a-wing-r', L('M3-10C12-22 22-22 28-19C26-13 20-11 16-11C19-8 13-4 9-5C9-1 5 0 3-2')) + O(0, -13, 4.5, 'f') + L('M0 2C-9 4-9 10 0 12S7 18 0 20M0 2C9 4 9 10 0 12S-7 18 0 20'),
  'path-colour': L('M-4-20L15 14H-23Z') + L('M-30 5L-13-1', '') + G('a-glow', ['#ff7a6b', '#ffcf5e', '#7fe39a', '#6cc4ff', '#c79bff'].map((c, i) => L(`M5 ${f(-3 + i * 1.1)}L29 ${f(-8 + i * 5.2)}`, 'hue', ` style="--h:${c}"`)).join('')),
  'path-gold': G('a-glow', L(rays(20, 23, 28, 9))) + `<path d="${card(0, 0, 22, 34)}" class="solid"/>` + L(crown(1, 0.36)) + L('M-7.500 8H7.500') + L(card(0, 0, 17, 29), 'thin'),
  'path-quests': G('a-spin', [0, 120, 240].map((d) => O(...(at(d, 11) as [number, number]), 14)).join('')) + O(0, 0, 3, 'f a-pulse'),
  'path-quests-10': G('a-pulse', L('M0 24C-26 6-22-10-11-10C-5-10-1-6 0-3C1-6 5-10 11-10C22-10 26 6 0 24Z')) + G('a-flame', L(FLAME, 'f'), ' transform="translate(0 -18) scale(.62)"') + L('M-28 2L-22 3M28 2L22 3M-23 17L-18 14M23 17L18 14'),
  'path-reader': L(crown(2, 1.05)) + L('M-20 18H20M-20 22H20') + O(0, 3, 3.5, 'f a-twinkle') + O(-11, 6, 2.2, 'f') + O(11, 6, 2.2, 'f') + O(0, -17, 2.4, 'f') + O(-25, -9, 2.2, 'f') + O(25, -9, 2.2, 'f'),
  'path-thirteen': L('M-17-26H17M-17 26H17M-13-26C-13-10-3-6-3 0S-13 10-13 26M13-26C13-10 3-6 3 0S13 10 13 26') + L('M-9 25C-7 17 7 17 9 25Z', 'f') + L('M-8-14H8L0-4Z', 'f') + L('M0-2V20', 'a-sand'),
  'path-night': G('a-rock', L(CRESCENT, 'f'), ' transform="translate(-3 -2)"') + spark(13, -14, 6) + spark(20, 1, 3.5) + spark(6, -2, 3) + L('M-24 24C-22 18-15 18-12 21C-9 15 1 16 3 21C7 18 13 20 13 24Z', 'solid'),
  'path-return': G('a-spin', L('M8-23A24 24 0 1 0 23-8') + L('M10-29L23-22L12-15C13-20 13-24 10-29Z', 'f') + L('M23-8C24-12 23-15 20-18', 'thin')) + L(star(8, 10, 4), 'f a-pulse'),
  // ---- the Wheel ----
  // a telescope on its stand, and the first star it finds
  'sky-first': L('M-3 6L-13 27M-3 6L7 27M-3 6V27') + G('', L('M-20-5H6V5H-20ZM6-7H21V7H6ZM-25-3H-20V3H-25Z') + L('M0-5V5', 'thin'), ' transform="translate(-3 3) rotate(-34)"') + O(-3, 3, 2.4, 'f') + G('a-twinkle', L(star(4, 7, 1.9, 21, -20), 'f')) + O(6, -25, 1.1, 'f') + O(27, -5, 1.1, 'f'),
  // an armillary sphere, with the band of the signs about it
  'sky-signs': O(0, -4, 20) + L('M0-28V20M0 20V25M-10 27H10') + L('M-20-4A20 6 0 0 0 20-4M-20-4A20 6 0 0 1 20-4', 'thin') + G('', L('M-25 0A25 8.500 0 0 0 25 0M-25 0A25 8.500 0 0 1 25 0') + L('M-19.500 0A19.500 5 0 0 0 19.500 0', 'thin') + L('M-20 5.100L-16 2.900M-12 7.500L-9 4.400M-3 8.400L-2 5M5 8.300L4 4.900M14 7L11 4.100M21 4.600L17 2.500', 'thin'), ' transform="translate(0 -4) rotate(-24)"') + O(0, -4, 3.2, 'f a-pulse'),
  // Saturn and its ring, with the other nine going round
  'sky-planets': G('a-spin', O(0, 0, 25.5) + [[0, 3.6], [38, 2], [74, 2.4], [112, 1.7], [150, 3], [196, 2], [236, 2.2], [276, 1.6], [318, 2.6]].map(([d, r]) => O(...(at(d, 25.5) as [number, number]), r, 'f')).join('')) + G('', L('M-16.500 0A16.500 4.600 0 0 1 16.500 0', 'thin') + `<circle r="8.500" class="solid"/>` + L('M-16.500 0A16.500 4.600 0 0 0 16.500 0') + L('M-7.300-4.200Q0-2 7.300-4.200', 'thin'), ' transform="rotate(-18)"'),
  // an observatory with its dome open to a star
  'sky-today': L('M-20 6A20 20 0 0 1-3.500-13.700V6M5-13.400A20 20 0 0 1 20 6M-23 6H23M-19 6V25H19V6M-24 25H24') + L('M-4 25V16A4 4 0 0 1 4 16V25', 'f') + spark(3, -23, 6.5) + O(-13, -21, 1.2, 'f') + O(23, -13, 1.2, 'f'),
  // five planets on one ring, and the lines between them
  'sky-aspects': O(0, 0, 23) + G('a-glow', L(`M${[0, 120, 240].map((d) => p(at(d, 23))).join('L')}Z`)) + L(`M${[0, 60, 180, 240].map((d) => p(at(d, 23))).join('L')}M${p(at(60, 23))}L${p(at(120, 23))}`, 'thin') + [0, 60, 120, 180, 240].map((d) => O(...(at(d, 23) as [number, number]), d ? 3 : 4.4, 'f')).join(''),
  // the old square chart, its twelve rooms, with a lamp lit in the first
  'sky-houses': L('M-23-23H23V23H-23ZM0-23L23 0L0 23L-23 0Z') + L('M-11.500-11.500H11.500V11.500H-11.500ZM-23-23L-11.500-11.500M23-23L11.500-11.500M23 23L11.500 11.500M-23 23L-11.500 11.500', 'thin') + G('a-glow', L('M-23 0L-11.500-11.500V11.500Z', 'f')) + spark(0, 0, 7),
  // the Sun, the Moon and the rising sign, joined at the middle
  'sky-three': L('M-5.500-6L-9 0.500M5.500-6L9 0.500M-5 11H5', 'thin') + O(0, -15, 10.5) + O(-14.5, 11, 10.5) + O(14.5, 11, 10.5) + G('a-glow', O(0, -15, 3.6, 'f') + L(`M${Array.from({ length: 8 }, (_, i) => { const a = at(i * 45, 5.6), b = at(i * 45, 7.6); return `${f(a[0])} ${f(a[1] - 15)}L${f(b[0])} ${f(b[1] - 15)}`; }).join('M')}`, 'thin')) + L('M12.500 4.500A7 7 0 1 0 20.500 14A6 6 0 0 1 12.500 4.500Z', 'f') + L('M-20.500 15H-8.500M-14.500 15V5.500M-18 9L-14.500 5.500L-11 9'),
  'sky-fire': element(['Aries', 'Leo', 'Sagittarius'], true, false),
  'sky-earth': element(['Taurus', 'Virgo', 'Capricorn'], false, true),
  'sky-air': element(['Gemini', 'Libra', 'Aquarius'], true, true),
  'sky-water': element(['Cancer', 'Scorpio', 'Pisces'], false, false),
  // a chart drawn on an unrolled scroll
  'sky-chart': L('M-19-20V20M19-20V20') + L('M-22-26H22A3 3 0 0 1 22-20H-22A3 3 0 0 1-22-26ZM-22 20H22A3 3 0 0 1 22 26H-22A3 3 0 0 1-22 20Z') + O(0, 0, 14.5) + O(0, 0, 9.5) + L(rays(12, 9.5, 14.5), 'thin') + G('a-glow', L(`M${[40, 165, 285].map((d) => p(at(d, 9.5))).join('L')}Z`, 'thin')) + O(0, 0, 2, 'f a-pulse'),
  // the whole wheel, every part of it lit
  'sky-wheel': G('a-spin', L(Array.from({ length: 12 }, (_, i) => star(4, 3, 0.9, ...(at(i * 30 + 15, 27) as [number, number]))).join(''), 'f') + O(0, 0, 22.5) + O(0, 0, 15.5) + L(rays(12, 15.5, 22.5), 'thin') + Array.from({ length: 12 }, (_, i) => O(...(at(i * 30 + 15, 19) as [number, number]), 1.7, 'f')).join('')) + G('a-glow', L(`M${Array.from({ length: 8 }, (_, i) => `${p(at(i * 45 - 9, 6.8))}L${p(at(i * 45, 12.6))}L${p(at(i * 45 + 9, 6.8))}Z`).join('M')}`, 'f')) + O(0, 0, 4.8, 'f'),
  // the full Moon, and the sea drawn up under it
  'sky-full': O(0, -8, 14.5, 'f') + `<g style="fill:var(--lo);stroke:none" opacity=".4"><circle cx="-5" cy="-12" r="3.800"/><circle cx="4.500" cy="-15" r="2"/><circle cx="5.500" cy="-5" r="3"/><circle cx="-4" cy="-1" r="1.700"/><circle cx="1" cy="-9.500" r="1.100"/></g>` + G('a-glow', O(0, -8, 19.5, 'thin')) + G('a-sway', L('M-25 18Q-20 13-15 18T-5 18T5 18T15 18T25 18') + L('M-17 24.500Q-12.500 20.500-8 24.500T1 24.500T10 24.500T17 23.500', 'thin')),
  // a birthday candle that burns with the Sun
  'sky-season': L('M-5-1H5V20H-5ZM-15 20H15C15 25 9 27 0 27S-15 25-15 20Z') + L('M-5 6L5 2M-5 12L5 8M-5 18L5 14', 'thin') + L('M0-1V-5') + G('a-glow', L(`M${Array.from({ length: 12 }, (_, i) => { const a = at(i * 30, 9), b = at(i * 30, i % 2 ? 11.5 : 14); return `${f(a[0])} ${f(a[1] - 14)}L${f(b[0])} ${f(b[1] - 14)}`; }).join('M')}`)) + O(0, -14, 6, 'f'),
  // the loop a planet draws when it seems to turn back
  'sky-mercury': L('M-28 20C-12 21 17 13 18-6C18-20 0-25-10-16C-20-6-9 10 6 15C13 17 21 17.500 28 16') + glyph('mercury', 3, -6, 19, 1.9) + O(-28, 20, 2.4, 'f') + O(28, 16, 4.2, 'f a-pulse') + spark(-22, -19, 4.5) + spark(24, -21, 3.5),
  // ten lights in four rows
  'sky-ten': L('M0-21L-21 15H21ZM-7-9H7L-14 3L-7 15L14 3H-14L7 15L14 3L-7-9', 'thin') + [[0, -21], [-7, -9], [7, -9], [-14, 3], [0, 3], [14, 3], [-21, 15], [-7, 15], [7, 15], [21, 15]].map(([x, y], i) => G('a-pulse', O(x, y, i ? 3.4 : 4.4, 'f'))).join(''),
  // ---- the Tree ----
  // the lowest lamp, standing on the ground, and the three ways up from it
  'tree-first': L('M-27 24C-16 20-9 21-5 21M5 21C9 21 16 20 27 24') + L('M-7.500 4.500L-17-14M0 2V-16M7.500 4.500L17-14', 'thin') + O(-19, -18.500, 3.6) + O(0, -21, 3.6) + O(19, -18.500, 3.6) + O(0, 12, 10.5) + G('a-glow', L('M0 1.500V22.500M-10.500 12H10.500') + O(0, 12, 4, 'f')),
  // the Tree in fine line, with the lightning flash bright across it
  'tree-lamps': TREE(2.7) + G('a-glow', L('M9.500-29L-8 2.500H-1.200L-9.500 28L9.500-4.500H2.600Z', 'f', CASED)),
  // a dark pillar and a pale one, with a light between them
  'tree-pillars': L('M-22-15H-10V19H-22Z', 'f') + L('M10-15H22V19H10ZM14-15V19M18-15V19') + L('M-25 19H-7V24H-25ZM7 19H25V24H7ZM-25-20H-7V-15H-25ZM7-20H25V-15H7Z') + O(-16, -24, 3.2) + O(16, -24, 3.2) + G('a-glow', L(star(8, 7.5, 2.4, 0, -4), 'f')) + L('M0 6V24', 'thin'),
  // four worlds, one inside the other, and the light they all share
  'tree-worlds': O(0, 0, 27) + O(0, 6, 21) + O(0, 12, 15) + O(0, 18, 9, 'solid') + G('a-glow', L(star(8, 6.5, 2.2, 0, 18), 'f')) + L('M-3-23.500H3M-2.500-11.500L0-14L2.500-11.500M-2.500 0.500L0 3L2.500 0.500'),
  // the first letter, on an open scroll
  'tree-letters': L('M-17-19H17M-17 19H17M-17-19V19M17-19V19') + L('M-24-22H-17V22H-24ZM17-22H24V22H17Z') + L('M-20.500-22V-27M-20.500 22V27M20.500-22V-27M20.500 22V27') + O(-20.5, 0, 1.4, 'f') + O(20.5, 0, 1.4, 'f') + G('a-glow', letter('aleph', 0, 0, 33, 3.4)),
  // the serpent that climbs the Tree, from the ground to the crown
  'tree-climb': TREE(2.2) + SERPENT + G('a-glow', L(star(8, 7, 2.2, 0, -26), 'f', CASED)),
  // air, water and fire: the three mothers
  'tree-mothers': L('M0-9L-9.500 6.500H9.500Z', 'thin') + O(0, -15, 11.5) + O(-14.5, 11, 11.5) + O(14.5, 11, 11.5) + G('a-glow', letter('aleph', 0, -15, 17, 2.2) + letter('mem', -14.5, 11, 17, 2.2) + letter('shin', 14.5, 11, 17, 2.2)),
  // the seven letters that carry the seven planets
  'tree-doubles': O(0, 0, 13) + G('a-glow', L(star(7, 9.5, 3.8), 'f')) + (['beth', 'gimel', 'daleth', 'kaph', 'peh', 'resh', 'tau'] as const).map((k, i) => letter(k, ...(at((360 / 7) * i, 21.5) as [number, number]), 13.5, 2)).join(''),
  // one great lamp, with ten small ones about it
  'tree-bright': G('a-spin', Array.from({ length: 10 }, (_, i) => O(...(at(i * 36, 25) as [number, number]), 2.5, 'f')).join('') + L(rays(10, 15.5, 20.5))) + O(0, 0, 11.5) + G('a-glow', O(0, 0, 7.5, 'f')) + L('M-8.500-3A9 9 0 0 1-3-8.500', 'thin'),
  // the whole Tree: ten lamps and twenty-two paths
  'tree-whole': L(WAYS.map(([a, b]) => `M${p(NODES[a - 1])}L${p(NODES[b - 1])}`).join(''), 'thin') + G('a-glow', NODES.map(([x, y]) => O(x, y, 3.6, 'f')).join('')) + L('M-22-12C-27-3-27 8-20 18M22-12C27-3 27 8 20 18') + spark(-9, -27, 2.6) + spark(9, -27, 2.6),
  // the star of the week, drawn through the seven planets in the order of their days
  'tree-week': G('', L(`M${[0, 3, 6, 2, 5, 1, 4].map((i) => p(at((360 / 7) * i, 22))).join('L')}Z`)) + O(0, 0, 27, 'thin') + Array.from({ length: 7 }, (_, i) => G('a-pulse', O(...(at((360 / 7) * i, 22) as [number, number]), i ? 3.4 : 4.6, 'f'))).join('') + O(0, 0, 2.2, 'f'),
  // a full Moon over two towers, and the path that runs up between them
  'tree-full': G('a-glow', O(0, -12, 14.5, 'thin')) + O(0, -12, 10, 'f') + `<g style="fill:var(--lo);stroke:none" opacity=".4"><circle cx="-3.500" cy="-15" r="2.700"/><circle cx="3.500" cy="-16.500" r="1.400"/><circle cx="3" cy="-8.500" r="2.200"/></g>` + L('M-25 21V-1H-14V21M25 21V-1H14V21M-26-1V-5H-22.500V-3H-21.250V-5H-17.750V-3H-16.500V-5H-13V-1M26-1V-5H22.500V-3H21.250V-5H17.750V-3H16.500V-5H13V-1') + L('M-19.500 6V10M19.500 6V10') + L('M-7 27C-9 20 8 18 4 12C2 9-3 9-2 5.500M7 27C5 22 12 18 9.500 12C8 8 3 9 2.500 5.500', 'thin'),
  // an arrow loosed straight up through the four lamps of the middle pillar
  'tree-middle': L('M-24 7C-20-7-9-13 0-13S20-7 24 7M-24 7C-26 10-22 12-21 9M24 7C26 10 22 12 21 9') + L('M-23 8L0 21L23 8', 'thin') + L('M0-19V25') + L('M0-28L5-18L0-20.500L-5-18Z', 'f') + L('M0 21L-4 25V28M0 21L4 25V28M0 24V28') + [-8, 3, 13].map((y) => G('a-pulse', O(0, y, 3.6, 'f'))).join(''),
  // thirty-two lights round a heart, which is what the number spells in Hebrew
  'tree-all': G('a-spin', Array.from({ length: 32 }, (_, i) => O(...(at(i * 11.25, 26.2) as [number, number]), 1.4, 'f')).join('')) + G('a-glow', L('M0 17C-21 3-19-13-9-13C-4-13-1-10 0-7C1-10 4-13 9-13C19-13 21 3 0 17Z')) + letter('lamed', 5, 0, 15, 2.2) + letter('beth', -5.5, 0, 14, 2.2),
  // the Library: a door ajar, a sprig of ten leaves, a clasped book, candles, a lamp, a clock, a pile of books, a marked page
  'lib-1': L('M-16 24V-9A16 16 0 0 1 16-9V24') + L('M-23 24H23') + G('a-glow', L('M8 1L13-3M8 9H14M8 17L13 21', 'thin')) + L('M-16 24V-9A16 16 0 0 1-2-24.900L3-17V27Z', 'solid') + O(-2, 4, 1.6, 'f'),
  'lib-10': G('a-sway', L('M0 27C-2 12 2-4 0-23') + [20, 11, 2, -7, -16].map((y, i) => { const s = f(1.15 - i * 0.1), leaf = 'M0 0C4-7 11-8 18-5C13 3 6 4 0 0Z'; return `<path class="f" d="${leaf}" transform="translate(0 ${y}) scale(${s})"/><path class="f" d="${leaf}" transform="translate(0 ${y}) scale(${-s} ${s})"/>`; }).join('')),
  'lib-book': L('M-18-20A5 5 0 0 1-13-25H18V17H-13A5 5 0 0 0-18 22Z', 'solid') + L('M-18 22A5 5 0 0 0-13 27H18M18 17V27') + L('M-10-19H12V11H-10Z', 'thin') + G('a-glow', L(star(8, 8, 3.4, 1, -4), 'f')) + L('M18-15H23V-9H18M18 1H23V7H18'),
  'lib-days-3': L('M-5.500 17V-5H5.500V17') + L('M5.500-1C3 1 3 5 1 6', 'thin') + L('M-17 17H17C15 25-15 25-17 17Z', 'solid') + O(20.5, 18, 3.6) + G('a-flame', `<path class="f" d="${FLAME}" transform="translate(0 -17) scale(.68)"/>`),
  'lib-days-7': L('M-27 22H27') + [-24, -16, -8, 0, 8, 16, 24].map((x, i) => { const y = Math.abs(3 - i) * 5 - 9; return L(`M${x} 22V${y}`) + G('a-flame', `<path class="f" d="${FLAME}" transform="translate(${x} ${y - 7}) scale(.34)"/>`); }).join(''),
  'lib-days-30': L('M-13 6C-20 5-24 0-25-5C-19-5-16-2-11-2H15C15 8 9 14 1 14C-5 14-10 11-13 6Z', 'solid') + L('M-6 23H9L5 14H-2Z') + L('M14 0C27-8 28 11 10 9') + L('M-6-2C-4-9 7-9 9-2M1.500-7V-11') + G('a-flame', `<path class="f" d="${FLAME}" transform="translate(-24 -15) scale(.62)"/>`) + spark(6, -22, 4),
  'lib-hour': O(0, 0, 25) + L(rays(12, 19.5, 22.5), 'thin') + L('M0-15A15 15 0 0 1 7.500-13L0 0Z', 'f a-glow') + L('M0 0V-17M0 0L6-10.400') + O(0, 0, 2, 'f'),
  'lib-hours-10': [[-21, 17, 42], [-16, 8.5, 34], [-20, 0, 36], [-12, -8.5, 27]].map(([x, y, w], i) => L(`M${x} ${y}H${x + w}V${y + 8.5}H${x}Z`, i % 2 ? 'solid' : '') + L(`M${x + 5} ${y}V${y + 8.5}M${x + w - 5} ${y}V${y + 8.5}`, 'thin')).join('') + spark(1.5, -18.5, 8),
  'lib-marks': L('M-19-25H12V25H-19Z') + L('M-11-25V25M-7-17H7M-7-11H4M-7 7H5M-7 13H2M-7 19H4', 'thin') + L('M-7-5.500H8V2H-7Z', 'f a-glow') + L(star(5, 3.4, 1.4, -15, -2), 'f') + G('a-write', L('M9 13L22-10L27-7L14 16L8 20Z', 'solid')),
  'lib-night': `<path d="${BOOK}" transform="translate(0 12) scale(.98 .85)"/>` + G('a-glow', `<path class="f" d="${CRESCENT}" transform="translate(-1 -13) scale(.5)"/>`) + spark(13, -17, 4.5) + spark(-16, -11, 3),
  // a secret still kept
  '?': O(0, -7, 9) + L('M-4 1L-8 20H8L4 1') + G('a-twinkle', O(0, -7, 3, 'f')),
};
