// The ten wanderers, each drawn as a disc in clean line on a field of 100 by 100, in the manner of the star-atlas
// figures: the Sun with its rays, the Moon as a crescent, Saturn with its rings. Numbered as in the course:
// Sun, Moon, Mercury, Venus, Mars, Jupiter, Saturn, Uranus, Neptune, Pluto.

/** The tint of each wanderer. */
export const ORB_RGB = ['255,214,140', '214,222,245', '192,200,222', '246,208,190', '238,130,100', '236,198,152', '230,208,150', '150,226,230', '126,166,250', '204,166,220'];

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

export interface OrbOpts { field?: boolean; label?: string }
/** One wanderer, or two set side by side: the first above and to the left, the second below and to the right. */
export function orbSvg(which: number | number[], o: OrbOpts = {}): string {
  const list = typeof which === 'number' ? [which] : which, one = (i: number) => `<g class="ob-l">${DRAW[i]()}</g>`;
  const inner = list.length === 1 ? `<g style="--c:${ORB_RGB[list[0]]}">${one(list[0])}</g>`
    : `<g style="--c:${ORB_RGB[list[0]]}" transform="translate(-6 -8) scale(.68)">${one(list[0])}</g><g style="--c:${ORB_RGB[list[1]]}" transform="translate(37 39) scale(.64)">${one(list[1])}</g>`;
  return `<svg class="ob${list.length > 1 ? ' duo' : ''}" viewBox="0 0 100 100"${o.label ? ` role="img" aria-label="${o.label}"` : ' aria-hidden="true"'}>${o.field ? field(list[0]) : ''}${inner}</svg>`;
}
