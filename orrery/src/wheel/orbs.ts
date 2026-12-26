// The ten wanderers, each drawn as a disc in clean line on a field of 100 by 100, in the manner of the star-atlas
// figures: the Sun with its rays, the Moon as a crescent, Saturn with its rings. Numbered as in the course:
// Sun, Moon, Mercury, Venus, Mars, Jupiter, Saturn, Uranus, Neptune, Pluto.
import { sigilPath } from '../deck/sigils';

/** The tint of each wanderer. */
export const ORB_RGB = ['255,243,222', '214,222,245', '192,200,222', '244,208,214', '238,130,100', '226,206,204', '206,208,220', '150,226,230', '126,166,250', '204,166,220'];

const n1 = (n: number) => String(Math.round(n * 10) / 10);
const body = (cx: number, cy: number, r: number) => `<circle class="ob-k" cx="${cx}" cy="${cy}" r="${r}"/><circle class="ob-b" cx="${cx}" cy="${cy}" r="${r}"/>`;
const halo = (cx: number, cy: number, r: number) => `<circle class="ob-h" cx="${cx}" cy="${cy}" r="${r}"/>`;
/** A line across a disc from rim to rim, bowed like a line of latitude. */
const band = (cx: number, cy: number, r: number, dy: number, bow: number) => { const h = Math.sqrt(r * r - dy * dy); return `<path class="d" d="M${n1(cx - h)} ${n1(cy + dy)}Q${cx} ${n1(cy + dy + bow)} ${n1(cx + h)} ${n1(cy + dy)}"/>`; };
const dot = (cx: number, cy: number, r: number, cls = 'd') => `<circle class="${cls}" cx="${cx}" cy="${cy}" r="${r}"/>`;
/** A ring round a disc: the far half is drawn before the disc and the near half after it. */
const ring = (rx: number, ry: number, cls = ''): [string, string] => [`<path${cls ? ` class="${cls}"` : ''} d="M${50 - rx} 50A${rx} ${ry} 0 0 1 ${50 + rx} 50"/>`, `<path${cls ? ` class="${cls}"` : ''} d="M${50 - rx} 50A${rx} ${ry} 0 0 0 ${50 + rx} 50"/>`];

const DRAW: (() => string)[] = [
  // the Sun: a disc within a disc, and sixteen rays, long and short by turns
  () => `${halo(50, 50, 40)}${Array.from({ length: 16 }, (_, i) => `<path${i % 2 ? ' class="d"' : ''} d="M50 ${i % 2 ? 23.5 : 22.5}V${i % 2 ? 17 : 10}" transform="rotate(${i * 22.5} 50 50)"/>`).join('')}${body(50, 50, 20)}${dot(50, 50, 14)}${dot(50, 50, 1.6, 'p')}`,
  // the Moon: a crescent with three craters, and the dark of the disc faintly seen
  () => `${halo(50, 50, 36)}<circle class="ob-k" cx="50" cy="50" r="22"/><circle class="d dash" cx="50" cy="50" r="22"/><path class="ob-b lit" d="M56 28.8A22 22 0 1 0 56 71.2A27 27 0 0 1 56 28.8Z"/>${dot(36, 46, 2.2)}${dot(39, 58, 1.5)}${dot(41, 37, 1.2)}`,
  // Mercury: small and cratered, with the streaks of its speed behind it
  () => `${halo(57, 50, 28)}<path class="d" d="M12 44H36M6 50H38M16 56H36"/><path d="M26 47H40M24 53H40"/>${body(57, 50, 14)}${dot(52, 45, 2.6)}${dot(62, 53, 3.2)}${dot(54, 58, 1.6)}${dot(63, 43, 1.3)}`,
  // Venus: veiled in cloud, with the morning star beside it
  () => `${halo(47, 53, 34)}${body(47, 53, 20)}${band(47, 53, 20, -11, 3)}${band(47, 53, 20, -3, -3.5)}${band(47, 53, 20, 6, 3.5)}${band(47, 53, 20, 14, -2)}<path class="p" d="M78 14Q79 23 88 24Q79 25 78 34Q77 25 68 24Q77 23 78 14Z"/>`,
  // Mars: an ice cap, a great scar of a canyon, and two small moons
  () => `${halo(50, 51, 31)}${body(50, 51, 18)}${band(50, 51, 18, -12.5, 2.6)}<path d="M38 53L44 51L50 54L57 52L62 54"/>${dot(43, 61, 2.4)}${dot(58, 43, 1.7)}${dot(52, 62, 1.1)}${dot(80, 33, 1.8, 'p')}${dot(19, 64, 1.3, 'p')}`,
  // Jupiter: the giant, banded, with its great storm and four moons in a line
  () => `${halo(50, 50, 42)}${body(50, 50, 27)}${[[-19, 1.6], [-11, 2.4], [-3, 3], [3, 3], [14, 2.6], [21, 1.6]].map(([dy, bow]) => band(50, 50, 27, dy, bow)).join('')}<ellipse cx="61" cy="59.5" rx="5.6" ry="3"/>${dot(7, 52, 1.1, 'p')}${dot(15, 51, 1.5, 'p')}${dot(87, 49, 1.3, 'p')}${dot(94, 48, 1, 'p')}`,
  // Saturn: two rings, tilted, passing behind the disc and in front of it
  () => { const a = ring(37, 9.5), b = ring(28, 6.6, 'd'); return `${halo(50, 50, 36)}<g transform="rotate(-17 50 50)">${a[0]}${b[0]}${body(50, 50, 17)}${band(50, 50, 17, -7, 2)}${band(50, 50, 17, 9, 2)}${a[1]}${b[1]}</g>`; },
  // Uranus: lying on its side, so that its thin ring stands almost upright
  () => `${halo(50, 50, 34)}<g transform="rotate(98 50 50)">${ring(31, 6, 'd')[0]}${body(50, 50, 17)}${band(50, 50, 17, -8, 1.6)}${band(50, 50, 17, 8, 1.6)}${ring(31, 6)[1]}</g>${dot(84, 24, 1.2, 'p')}${dot(16, 72, 1, 'p')}`,
  // Neptune: streaks of wind, a dark storm, and one moon
  () => `${halo(50, 51, 33)}${body(50, 51, 19)}${band(50, 51, 19, -12, 2.2)}<path class="d" d="M35 46Q41 44 47 46M53 55Q59 53 66 55M38 61Q46 63 54 61"/><ellipse cx="57" cy="45.5" rx="5.4" ry="2.8"/><path d="M42 54Q45 52.6 48 54"/>${dot(83, 27, 1.6, 'p')}`,
  // Pluto: small, with the pale heart on its face, and its companion close by
  () => `${halo(44, 54, 26)}<path class="d dash" d="M30 30Q52 14 78 26"/>${body(44, 54, 14)}<path class="ob-b lit" d="M46 63C39 57 37 52 41.5 50.3C44.4 49.2 46 52 46 53C46 52 47.6 49.2 50.5 50.3C55 52 53 57 46 63Z"/>${dot(36, 47, 1.4)}${body(76, 31, 6)}${dot(74.6, 30, 1.2)}`,
];
/** A few faint stars round the disc, the same every time. */
const field = (i: number) => { let a = (i + 3) * 7919; const next = () => { a = (a * 48271) % 2147483647; return a / 2147483647; }; let out = ''; for (let k = 0; k < 16; k++) { const x = 3 + next() * 94, y = 3 + next() * 94; if (Math.hypot(x - 50, y - 50) > 38) out += `<circle cx="${n1(x)}" cy="${n1(y)}" r="${n1(0.25 + next() * 0.45)}"/>`; } return `<g class="ob-field">${out}</g>`; };

export interface OrbOpts { field?: boolean; label?: string; /** The Moon alone, filling its frame, for a small picture. */ tight?: boolean }
/** One wanderer, or two set side by side: the first above and to the left, the second below and to the right. */
export function orbSvg(which: number | number[], o: OrbOpts = {}): string {
  const list = typeof which === 'number' ? [which] : which, one = (i: number) => `<g class="ob-l">${DRAW[i]()}</g>`;
  const inner = list.length === 1 ? `<g style="--c:${ORB_RGB[list[0]]}">${one(list[0])}</g>`
    : `<g style="--c:${ORB_RGB[list[0]]}" transform="translate(-6 -8) scale(.68)">${one(list[0])}</g><g style="--c:${ORB_RGB[list[1]]}" transform="translate(37 39) scale(.64)">${one(list[1])}</g>`;
  return `<svg class="ob${list.length > 1 ? ' duo' : ''}" viewBox="0 0 100 100"${o.label ? ` role="img" aria-label="${o.label}"` : ' aria-hidden="true"'}>${o.field ? field(list[0]) : ''}${inner}</svg>`;
}

// ---------- the Moon's phases ----------
/** The lit part of a disc when the Moon stands `e` degrees ahead of the Sun: nothing at 0, the whole face at 180. It is lit on the right while it grows, as it is seen from the north. */
export function litPath(cx: number, cy: number, r: number, e: number): string {
  const a = ((e % 360) + 360) % 360, k = Math.cos((a * Math.PI) / 180), rx = n1(Math.abs(k) * r), wax = a < 180;
  // down the bright limb, then back up the edge of the shadow, which bows towards the limb for a crescent and away from it when gibbous
  return `M${cx} ${n1(cy - r)}A${r} ${r} 0 0 ${wax ? 1 : 0} ${cx} ${n1(cy + r)}A${rx} ${r} 0 0 ${wax === k > 0 ? 0 : 1} ${cx} ${n1(cy - r)}Z`;
}
const moon = (cx: number, cy: number, r: number, e: number) => { const a = ((e % 360) + 360) % 360, dark = a < 4 || a > 356; return `<circle class="ob-k" cx="${cx}" cy="${cy}" r="${r}"/><circle class="d dash" cx="${cx}" cy="${cy}" r="${r}"/>${dark ? '' : `<path class="ob-b lit" d="${litPath(cx, cy, r, a)}"/>`}`; };
/** The Moon as it looks when it stands `e` degrees ahead of the Sun. */
export const moonSvg = (e: number, o: OrbOpts = {}) => `<svg class="ob moon${o.tight ? ' tight' : ''}" viewBox="${o.tight ? '22 22 56 56' : '0 0 100 100'}"${o.label ? ` role="img" aria-label="${o.label}"` : ' aria-hidden="true"'}>${o.field ? field(1) : ''}<g style="--c:${ORB_RGB[1]}"><g class="ob-l">${o.tight ? '' : halo(50, 50, 38)}${moon(50, 50, 25, e)}</g></g></svg>`;
/** One of the eight phases, from the New Moon (0) round to the Waning Crescent (7). */
export const phaseSvg = (k: number, o: OrbOpts = {}) => moonSvg(k * 45, o);
/** The month, drawn: the Moon in its eight places round the Earth, each as it looks from here, with the Sun to the right. Those in `hot` are picked out. */
export function moonRingSvg(hot?: number[], label = 'The Moon in eight places round the Earth, with the Sun to the right. It is dark when it stands towards the Sun and full when it stands away from it.'): string {
  const cx = 104, cy = 100, R = 64, at = (k: number, r = R): [number, number] => { const a = (k * Math.PI) / 4; return [cx + r * Math.cos(a), cy - r * Math.sin(a)]; };
  const moons = Array.from({ length: 8 }, (_, k) => { const [x, y] = at(k); return `<g class="${hot && !hot.includes(k) ? 'dim' : ''}" style="--i:${k}">${moon(+n1(x), +n1(y), 13, k * 45)}</g>`; }).join('');
  const [ax, ay] = at(1.5, R), txt = (x: number, y: number, s: string, cls = '') => `<text class="ob-t${cls}" x="${x}" y="${y}">${s}</text>`;
  return `<svg class="ob mring" viewBox="0 0 250 200" role="img" aria-label="${label}"><g style="--c:${ORB_RGB[1]}"><g class="ob-l">
    <circle class="d dash" cx="${cx}" cy="${cy}" r="${R}"/><path class="d" d="M${n1(ax + 4.6)} ${n1(ay - 1.2)}L${n1(ax)} ${n1(ay)}L${n1(ax + 2.4)} ${n1(ay + 4.4)}"/>
    <g class="mr-rays">${[-58, -30, 0, 30, 58].map((dy) => `<path class="d" d="M214 ${cy + dy}H${dy ? 190 : 196}"/>`).join('')}</g>
    <g style="--c:${ORB_RGB[0]}"><path class="ob-b lit" d="M250 62A38 38 0 0 0 250 138"/><path class="d" d="M250 72A28 28 0 0 0 250 128"/></g>
    <circle class="ob-k" cx="${cx}" cy="${cy}" r="8"/><circle cx="${cx}" cy="${cy}" r="8"/><path class="d" d="M${cx - 8} ${cy}Q${cx} ${cy + 3} ${cx + 8} ${cy}M${cx} ${cy - 8}Q${cx + 4} ${cy} ${cx} ${cy + 8}"/>
    ${moons}</g></g>${txt(cx, cy + 18, 'Earth')}${txt(232, 150, 'Sun')}${txt(cx + R, cy + 24, 'New')}${txt(cx - R, cy + 24, 'Full')}${txt(cx, cy - R - 17, 'First quarter')}${txt(cx, cy + R + 23, 'Last quarter')}</svg>`;
}

// ---------- the aspects ----------
/** The glyph of each aspect, in strokes on a field of 100 by 100: conjunction, sextile, square, trine, opposition. */
export const ASP_D = [
  'M36 64m-17 0a17 17 0 1 0 34 0a17 17 0 1 0-34 0M48 52L80 20',
  'M50 16V84M20.600 33L79.400 67M79.400 33L20.600 67',
  'M23 23H77V77H23Z',
  'M50 19L82 76H18Z',
  'M27 73m-14 0a14 14 0 1 0 28 0a14 14 0 1 0-28 0M73 27m-14 0a14 14 0 1 0 28 0a14 14 0 1 0-28 0M37 63L63 37',
];
/** The colour of each aspect's line: white for planets together, blue for the two that flow, red for the two that test. */
export const ASP_RGB = ['232,237,255', '111,183,232', '232,108,84', '111,183,232', '232,108,84'];
const aspPaths = (k: number) => ASP_D[k].split(/(?=M)/).map((d) => `<path d="${d.trim()}"/>`).join('');
/** An aspect's glyph alone, to sit in a line of text or on a button. */
export const aspGl = (k: number) => `<svg class="gl asp" viewBox="0 0 100 100" aria-hidden="true">${aspPaths(k)}</svg>`;
/** An aspect drawn as a seal: its glyph on a disc of its own colour. */
export const aspSvg = (k: number, o: OrbOpts = {}) => `<svg class="ob asp" viewBox="0 0 100 100"${o.label ? ` role="img" aria-label="${o.label}"` : ' aria-hidden="true"'}>${o.field ? field(k + 4) : ''}<g style="--c:${ASP_RGB[k]}"><g class="ob-l">${halo(50, 50, 42)}${body(50, 50, 31)}<g class="ob-a" transform="translate(27 27) scale(.46)">${aspPaths(k)}</g></g></g></svg>`;

// ---------- the houses ----------
/** The colour of each house: that of the element of the sign it takes after. */
const EL4 = ['255,134,74', '150,212,122', '216,202,255', '92,182,255'];
export const HOUSE_RGB = (i: number) => EL4[((i % 4) + 4) % 4];
const hp = (a: number, r: number) => `${(50 - r * Math.cos((a * Math.PI) / 180)).toFixed(2)} ${(50 + r * Math.sin((a * Math.PI) / 180)).toFixed(2)}`;
const slice = (i: number, r: number) => `M50 50L${hp(i * 30, r)}A${r} ${r} 0 0 0 ${hp(i * 30 + 30, r)}Z`;
/** A house drawn as a seal: the wheel in twelve slices, counted anticlockwise from the left, with one of them lit and its number in the middle.
 *  With -1 the lower six are lit together, with -2 all twelve, and no number is written. */
export function houseSvg(i: number, o: OrbOpts = {}): string {
  const lit = i === -2 ? [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11] : i < 0 ? [0, 1, 2, 3, 4, 5] : [i], spokes = Array.from({ length: 12 }, (_, k) => `<path class="d" d="M${hp(k * 30, i < 0 ? 0 : 13)}L${hp(k * 30, 31)}"/>`).join('');
  return `<svg class="ob hs" viewBox="0 0 100 100"${o.label ? ` role="img" aria-label="${o.label}"` : ' aria-hidden="true"'}>${o.field ? field(i + 20) : ''}<g style="--c:${HOUSE_RGB(Math.max(i, 0))}"><g class="ob-l">${halo(50, 50, 42)}${body(50, 50, 31)}${lit.map((k) => `<path class="ob-w" style="--c:${HOUSE_RGB(k)}" d="${slice(k, 31)}"/>`).join('')}${spokes}<path d="M${hp(0, 37)}L${hp(180, 37)}"/>${i < 0 ? '' : `<circle class="ob-k" cx="50" cy="50" r="13"/><circle cx="50" cy="50" r="13"/><text class="ob-n" x="50" y="50">${i + 1}</text>`}</g></g></svg>`;
}

// ---------- the big three ----------
/** Where the three sit about a centre, on a circle of radius 1: the Sun at the top, the Moon to the right and the rising sign to the left, where it rises. */
export const THREE_AT: [number, number][] = [[0, -1], [0.866, 0.5], [-0.866, 0.5]];
/** A line for the horizon with an arrow going up from it: the sign that rises. */
export const RISE_D = 'M12 72H88M50 72V20M30 40L50 20L70 40';
const T_D = () => [sigilPath('sun') ?? '', sigilPath('moon') ?? '', RISE_D], T_RGB = ['255,243,222', '200,212,255', '255,158,120'];
/** The three small discs of the Sun, the Moon and the rising sign, one of them lit; with 3 the ring round them, with -1 all three and the triangle that joins them. */
export function bigSvg(k: number, o: OrbOpts = {}): string {
  const at = THREE_AT.map(([x, y]) => [50 + x * 21, 53 + y * 21]), all = k === -1;
  return `<svg class="ob big3" viewBox="0 0 100 100"${o.label ? ` role="img" aria-label="${o.label}"` : ' aria-hidden="true"'}>${o.field ? field(k + 40) : ''}<g class="ob-l">${halo(50, 53, 42)}${k === 3 || all ? '<circle class="b3-r" cx="50" cy="53" r="40"/>' : ''}${all ? `<path class="b3-t" d="M${at.map((q) => q.map((n) => n.toFixed(1)).join(' ')).join('L')}Z"/>` : ''}${at.map(([x, y], i) => `<g class="b3${all || i === k ? ' on' : ''}" style="--c:${T_RGB[i]}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)})"><circle class="bk" r="14"/><circle r="14"/><g transform="translate(-9.5 -9.5) scale(.19)">${T_D()[i].split(/(?=M)/).map((d) => `<path d="${d.trim()}"/>`).join('')}</g></g>`).join('')}</g></svg>`;
}

// ---------- the whole chart ----------
/** The whole chart in small: a crowd in one house, one bright line, five steps joined, a star over the horizon, every planet in its place; and with -1 the finished wheel, ringed and rayed. */
export function wholeSvg(k: number, o: OrbOpts = {}): string {
  const dot = (a: number, r: number, on = true) => { const [x, y] = hp(a, r).split(' '); return `<circle class="wh-d${on ? ' on' : ''}" cx="${x}" cy="${y}" r="${on ? 2.6 : 1.7}"/>`; };
  const spokes = Array.from({ length: 12 }, (_, i) => `<path class="d" d="M${hp(i * 30, 26)}L${hp(i * 30, 36)}"/>`).join(''), five = [198, 126, 54, -18, 270].map((a) => hp(a + 0, 18));
  const star = (x: number, y: number, r: number) => `<path class="wh-s" d="M${x} ${y - r}L${n1(x + r * 0.24)} ${n1(y - r * 0.24)}L${x + r} ${y}L${n1(x + r * 0.24)} ${n1(y + r * 0.24)}L${x} ${y + r}L${n1(x - r * 0.24)} ${n1(y + r * 0.24)}L${x - r} ${y}L${n1(x - r * 0.24)} ${n1(y - r * 0.24)}Z"/>`;
  const within = k === 0 ? `<path class="wh-w" d="${slice(9, 36)}"/>${dot(277, 31)}${dot(284, 22)}${dot(292, 30)}${dot(287, 13)}${dot(30, 20, false)}${dot(105, 21, false)}${dot(170, 20, false)}`
    : k === 1 ? `<path class="wh-l" d="M${hp(20, 26)}L${hp(200, 26)}"/><path class="d" d="M${hp(80, 26)}L${hp(170, 26)}M${hp(300, 26)}L${hp(80, 26)}"/>${dot(20, 26)}${dot(200, 26)}${dot(80, 26, false)}${dot(170, 26, false)}${dot(300, 26, false)}`
    : k === 2 ? `<path class="wh-l" d="M${five.join('L')}"/>${five.map((q) => { const [x, y] = q.split(' '); return `<circle class="wh-d on" cx="${x}" cy="${y}" r="3.2"/>`; }).join('')}`
    : k === 3 ? `<path d="M${hp(0, 42)}L${hp(180, 42)}"/>${star(50, 36, 13)}${dot(30, 18, false)}${dot(75, 20, false)}${dot(130, 19, false)}`
    : `${k < 0 ? Array.from({ length: 12 }, (_, i) => `<path class="wh-r" d="M${hp(i * 30 + 15, 38.5)}L${hp(i * 30 + 15, i % 3 ? 43 : 46)}"/>`).join('') : ''}<path class="d" d="M${hp(12, 24)}L${hp(130, 24)}L${hp(250, 24)}ZM${hp(75, 24)}L${hp(210, 24)}"/>${[12, 48, 75, 105, 130, 168, 210, 250, 290, 330].map((a) => dot(a, 24)).join('')}${k < 0 ? star(50, 50, 9) : ''}`;
  return `<svg class="ob whole${k < 0 ? ' fin' : ''}" viewBox="0 0 100 100"${o.label ? ` role="img" aria-label="${o.label}"` : ' aria-hidden="true"'}>${o.field ? field(k + 60) : ''}<g class="ob-l">${halo(50, 50, 44)}${body(50, 50, 36)}<circle class="d" cx="50" cy="50" r="26"/>${spokes}${within}</g></svg>`;
}
