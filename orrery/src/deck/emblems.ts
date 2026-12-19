// The pictures on a stage's journey (src/deck/journey.ts), drawn as the old emblem books drew them: in line, here in
// gold leaf, each line drawing itself in as its panel comes into view. Two sets:
//  EMBLEMS     the images the alchemists drew of each stage: the crow, the black sun, the dove, the dawn, the phoenix…
//  OPERATIONS  a small working scene for each operation of the Work: flames under the crucible, drops down the
//              alembic's beak, vapour rising and crystals forming, the ingot turning to gold.
// Every figure is in a 100 × 100 box. Lines carry pathLength 1 and a draw order (--i); what moves is SMIL, left out
// entirely when the reader asks for less motion, so every figure also reads as a still picture.

const still = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const TAU = Math.PI * 2;
const f1 = (n: number) => (Math.round(n * 10) / 10).toString();

/** A line that draws itself in. */
const d = (path: string, i = 0, cls = 'd') => `<path class="${cls}" d="${path}" pathLength="1" style="--i:${i}"/>`;
/** A circle that draws itself in. */
const c = (cx: number, cy: number, r: number, i = 0, cls = 'd') => `<circle class="${cls}" cx="${cx}" cy="${cy}" r="${r}" pathLength="1" style="--i:${i}"/>`;
/** A filled shape, fading in once the lines are drawn. */
const fl = (path: string, fill: string) => `<path class="fl" d="${path}" style="fill:${fill}"/>`;
const dot = (cx: number, cy: number, r: number, fill: string) => `<circle class="fl" cx="${cx}" cy="${cy}" r="${r}" style="fill:${fill}"/>`;

// motion, all of it SMIL on a group
const A = (s: string) => (still ? '' : s);
const spin = (cx: number, cy: number, secs: number) => A(`<animateTransform attributeName="transform" type="rotate" from="0 ${cx} ${cy}" to="${secs < 0 ? -360 : 360} ${cx} ${cy}" dur="${Math.abs(secs)}s" repeatCount="indefinite"/>`);
const sway = (cx: number, cy: number, deg: number, secs: number, begin = 0) => A(`<animateTransform attributeName="transform" type="rotate" values="0 ${cx} ${cy};${deg} ${cx} ${cy};0 ${cx} ${cy}" dur="${secs}s" begin="${begin}s" repeatCount="indefinite"/>`);
const move = (values: string, secs: number, begin = 0) => A(`<animateTransform attributeName="transform" type="translate" values="${values}" dur="${secs}s" begin="${begin}s" repeatCount="indefinite"/>`);
const scale = (values: string, secs: number, begin = 0) => A(`<animateTransform attributeName="transform" type="scale" values="${values}" dur="${secs}s" begin="${begin}s" repeatCount="indefinite"/>`);
const fade = (values: string, secs: number, begin = 0) => A(`<animate attributeName="opacity" values="${values}" dur="${secs}s" begin="${begin}s" repeatCount="indefinite"/>`);
const tint = (values: string, secs: number) => A(`<animate attributeName="fill" values="${values}" dur="${secs}s" repeatCount="indefinite"/>`);

/** Something rising (or, with y1 below y0, falling) and fading, over and over. */
function drift(x: number, y0: number, y1: number, r: number, fill: string, secs: number, begin: number, shape: 'dot' | 'drop' | 'diamond' = 'dot') {
  const body = shape === 'drop' ? `<path d="M${x} ${y0 - r * 2.2} C${x - r} ${y0 - r * 0.6} ${x - r} ${y0 + r} ${x} ${y0 + r} C${x + r} ${y0 + r} ${x + r} ${y0 - r * 0.6} ${x} ${y0 - r * 2.2} Z" style="fill:${fill}"/>`
    : shape === 'diamond' ? `<path d="M${x} ${y0 - r} L${x + r} ${y0} L${x} ${y0 + r} L${x - r} ${y0} Z" style="fill:${fill}"/>`
      : `<circle cx="${x}" cy="${y0}" r="${r}" style="fill:${fill}"/>`;
  if (still) return `<g opacity=".7">${body}</g>`;
  return `<g opacity="0">${move(`0 0;0 ${y1 - y0}`, secs, begin)}${fade('0;1;1;0', secs, begin)}${body}</g>`;
}
/** A flame standing at (x, y), flickering. */
const flame = (x: number, y: number, s: number, begin = 0, fill = 'rgba(255,140,60,.9)') =>
  `<g transform="translate(${x} ${y}) scale(${s})"><g>${scale('1 1;.86 1.16;1.06 .9;1 1', 0.9, begin)}<path d="M0 0 C-5 -5 -4 -10 0 -17 C4 -10 5 -5 0 0 Z" style="fill:${fill}"/><path d="M0 -1 C-2 -3 -2 -6 0 -9 C2 -6 2 -3 0 -1 Z" style="fill:rgba(255,236,170,.95)"/></g></g>`;
/** Rays round (cx, cy) from r0 to r1, n of them, long and short by turns. */
function rays(cx: number, cy: number, n: number, r0: number, r1: number, from = 0, to = TAU) {
  let s = '';
  for (let k = 0; k < n; k++) { const a = from + ((to - from) * k) / n, r = k % 2 ? r0 + (r1 - r0) * 0.6 : r1; s += `M${f1(cx + Math.cos(a) * r0)} ${f1(cy + Math.sin(a) * r0)} L${f1(cx + Math.cos(a) * r)} ${f1(cy + Math.sin(a) * r)} `; }
  return s.trim();
}
const crown = (x: number, y: number, w: number, h: number) => `M${x} ${y + h} L${x + w * 0.06} ${y} L${x + w * 0.27} ${y + h * 0.55} L${x + w / 2} ${y - h * 0.15} L${x + w * 0.73} ${y + h * 0.55} L${x + w * 0.94} ${y} L${x + w} ${y + h} Z`;
const svg = (inner: string, label: string, cls = '') => `<svg class="emb${cls ? ' ' + cls : ''}" viewBox="0 0 100 100" role="img" aria-label="${label}">${inner}</svg>`;

const EL = 'rgba(var(--el),.55)', GOLD = 'rgba(var(--gold-hi),.9)', BLOOD = 'rgba(214,52,34,.95)', INK = '#0b0908';

// ═══════════════════════════════ the images of the four stages ═══════════════════════════════
export const EMBLEMS: Record<string, string> = {
  // ── Nigredo ──
  crow: svg(
    d('M30 82 L78 82', 0)
    + d('M41 45 C52 40 66 44 73 54 C78 61 86 70 92 77 L81 75 C73 71 61 71 51 67 C43 64 38 56 41 45 Z', 1)
    + d('M48 51 C57 51 66 57 74 66 M52 56 C60 58 66 62 70 68', 2) + d('M51 67 L48 82 M57 69 L57 82', 3)
    + `<g>${sway(38, 44, -9, 5)}${c(35, 40, 7, 1)}${d('M28.5 38 L15 41.5 L28.5 43', 2)}${dot(33.5, 38.5, 1.4, GOLD)}</g>`
    + d('M80 12 A9 9 0 1 0 89 25 A7 7 0 1 1 80 12 Z', 4),
    'The crow'),
  blacksun: svg(
    `<g>${spin(50, 50, 90)}${d(rays(50, 50, 24, 25, 46), 2)}</g>`
    + `<g>${fade('.35;.8;.35', 5)}<circle class="fl" cx="50" cy="50" r="28" style="fill:none;stroke:rgba(var(--el),.8);stroke-width:5"/></g>`
    + `<circle class="fl" cx="50" cy="50" r="22" style="fill:${INK}"/>` + c(50, 50, 22, 1) + c(50, 50, 15, 3, 'd faint'),
    'The black sun'),
  wolf: svg(
    d('M8 92 L92 92', 0)
    + d('M14 80 L22 60 L18 36 L33 47 L39 33 L46 47 L62 49 L92 57 L73 61 L64 61 L86 71 L61 74 L45 82 Z', 1)
    + d('M73 61 L71 64.5 L69 61 L67 64.5 L65 61', 3) + dot(50, 53, 1.6, GOLD) + d('M28 60 C34 64 40 64 46 60', 3, 'd faint')
    + `<g>${move('0 0;0 0;-8 34;-8 34', 5)}${fade('1;1;0;0', 5)}${d(crown(70, 12, 20, 10), 2)}${fl(crown(70, 12, 20, 10), 'rgba(var(--gold),.35)')}</g>`,
    'The king devoured by the wolf'),
  skull: svg(
    d('M20 90 L20 42 C20 18 80 18 80 42 L80 90', 0, 'd faint') + d('M8 90 L92 90', 0)
    + d('M36 46 C36 28 64 28 64 46 C64 54 60 56 60 61 L40 61 C40 56 36 54 36 46 Z', 1)
    + c(44, 46, 4, 2) + c(56, 46, 4, 2) + `<g>${fade('.2;.9;.2', 4)}${dot(44, 46, 2.2, EL)}${dot(56, 46, 2.2, EL)}</g>`
    + d('M50 50 L47.5 55 L52.5 55 Z', 3) + d('M43 61 L43 66 L57 66 L57 61 M47 61 L47 66 M50 61 L50 66 M53 61 L53 66', 3)
    + d('M28 73 L72 85 M28 85 L72 73', 4) + c(27, 72, 2.4, 5) + c(27, 86, 2.4, 5) + c(73, 72, 2.4, 5) + c(73, 86, 2.4, 5),
    'The skull and the grave'),
  dragon: svg(
    d('M8 74 C20 52 34 84 50 64 C62 48 70 68 80 56 C84 50 87 47 91 45', 1) + d('M8 74 C22 62 34 92 52 70 C64 56 72 74 82 62 C86 58 88 55 91 52', 1)
    + d('M91 45 L99 48 L91 52', 2) + dot(90, 47.5, 1.2, GOLD)
    + `<g>${sway(52, 64, 6, 3.4)}${d('M50 64 C44 40 52 26 66 22 C62 32 68 36 72 30 C70 40 74 44 78 40 C76 50 70 56 62 58', 2)}</g>`
    + `<g>${fade('0;1;0;0', 1.6)}${d('M99 48 L104 46 M99 48 L104 50', 3)}</g>`
    + d('M20 70 L23 67 M30 74 L33 71 M40 74 L43 71 M62 60 L65 57 M72 64 L75 61', 4, 'd faint'),
    'The dragon'),
  dunghill: svg(
    d('M4 84 L96 84', 0) + d('M10 84 Q24 62 40 66 Q54 54 66 62 Q80 60 90 84', 1)
    + d('M24 76 Q32 72 40 75 M58 70 Q66 66 74 70 M44 80 Q50 77 56 80', 3, 'd faint')
    + drift(36, 54, 24, 1.6, 'rgba(200,190,180,.6)', 3.6, 0) + drift(50, 50, 20, 1.8, 'rgba(200,190,180,.6)', 3.6, -1.2) + drift(64, 54, 26, 1.6, 'rgba(200,190,180,.6)', 3.6, -2.4)
    + `<g>${fade('.3;1;.3', 3)}<circle class="fl" cx="52" cy="73" r="7" style="fill:rgba(var(--el),.5)"/></g>` + c(52, 73, 5, 2) + d('M52 68.5 L56 75 L48 75 Z', 3),
    'The dunghill, with the stone hidden in it'),
  // ── Albedo ──
  dove: svg(
    d('M30 56 C40 50 60 50 72 54 L86 49 L81 58 L88 65 L72 60 C60 64 42 64 30 56 Z', 1)
    + c(27, 53, 6, 1) + d('M21.5 52.5 L14.5 54.5 L21.5 56.5', 2) + dot(26, 51.5, 1.2, GOLD)
    + `<g>${sway(50, 54, 9, 2.6)}${d('M44 54 C40 36 46 24 58 14 C56 30 58 42 62 54', 2)}${d('M52 54 C56 40 66 30 80 24 C74 38 72 46 66 56', 3)}</g>`
    + d('M15 56 C12 62 10 67 8 76', 4) + d('M12 63 C8 60 5 62 5 65 C8 66 10 65 12 63 Z M10 70 C14 68 16 70 16 73 C13 73 11 72 10 70 Z', 5),
    'The white dove'),
  swan: svg(
    `<g>${move('0 0;-6 0;0 0', 6)}${d('M10 76 Q22 72 34 76 T58 76 T82 76 T106 76', 0, 'd faint')}</g>` + d('M14 84 Q30 80 46 84 T78 84', 0, 'd faint')
    + d('M28 62 C38 72 66 74 82 62 C86 58 84 52 78 52 C72 56 62 58 52 56 C44 55 36 58 28 62 Z', 1)
    + d('M46 58 C56 50 68 48 80 52', 2)
    + `<g>${sway(32, 60, -4, 6)}${d('M32 60 C26 50 24 40 30 32 C34 26 42 26 42 32', 2)}${c(39, 30, 4, 2)}${d('M42.5 29 L50 31.5 L42.5 33', 3)}</g>`,
    'The swan'),
  luna: svg(
    `<g>${fade('.25;.6;.25', 6)}<path class="fl" d="M58 18 A32 32 0 1 0 58 82 A25 25 0 1 1 58 18 Z" style="fill:rgba(230,236,255,.35)"/></g>`
    + d('M58 18 A32 32 0 1 0 58 82 A25 25 0 1 1 58 18 Z', 1) + d(crown(30, 8, 22, 10), 2)
    + d('M34 50 C36 48 40 48 42 50 M36 58 C38 61 42 61 44 58', 3, 'd faint')
    + [[78, 30], [86, 54], [74, 74], [90, 18]].map(([x, y], k) => `<g>${fade('.2;1;.2', 2.6, -k * 0.7)}${d(`M${x} ${y - 4} L${x} ${y + 4} M${x - 4} ${y} L${x + 4} ${y}`, 4)}</g>`).join(''),
    'The White Queen, Luna'),
  dew: svg(
    d('M24 26 C20 16 34 12 38 18 C42 8 58 8 60 18 C66 12 80 16 76 26 Z', 1)
    + [30, 44, 58, 70].map((x, k) => drift(x, 32, 60, 1.8, 'rgba(210,226,255,.95)', 2.4, -k * 0.6, 'drop')).join('')
    + d('M16 66 L84 66 L82 70 L18 70 Z', 2) + d('M18 70 L82 70 L78 88 L22 88 Z', 2) + d('M30 76 L70 76 M30 81 L70 81', 3, 'd faint')
    + `<g>${move('0 -18;0 6;0 6', 6)}${fade('0;1;0', 6)}${c(50, 46, 3, 4)}${d('M50 46 L42 40 M50 46 L58 40', 4)}</g>`,
    'Dew falling on the dead'),
  lily: svg(
    d('M50 92 C50 72 48 58 50 40', 1) + d('M50 78 C40 72 34 62 32 54 C40 60 46 66 50 72 M50 70 C60 64 66 56 68 48 C60 54 54 60 50 66', 2)
    + `<g>${sway(50, 40, 3, 7)}${d('M50 40 C42 34 36 26 34 16 C42 22 48 28 50 36 M50 40 C58 34 64 26 66 16 C58 22 52 28 50 36 M50 40 C46 30 46 20 50 10 C54 20 54 30 50 40', 3)}</g>`
    + [[18, 22], [82, 30], [22, 62], [80, 70]].map(([x, y], k) => `<g>${move('0 -6;0 6;0 -6', 7, -k * 1.3)}${d(rays(x, y, 6, 0, 5), 4)}</g>`).join(''),
    'The lily and the snow'),
  peacock: svg(
    `<defs><linearGradient id="e-iris" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3be0c8"/><stop offset=".35" stop-color="#3a6bff"/><stop offset=".65" stop-color="#b44dff"/><stop offset="1" stop-color="#ffd35a"/>${A('<animateTransform attributeName="gradientTransform" type="rotate" from="0 .5 .5" to="360 .5 .5" dur="5s" repeatCount="indefinite"/>')}</linearGradient></defs>`
    + d('M8 88 L92 88', 0)
    + Array.from({ length: 7 }, (_, k) => { const a = (-160 + k * (140 / 6)) * (Math.PI / 180), x = 50 + Math.cos(a) * 50, y = 84 + Math.sin(a) * 50;
      return d(`M50 84 L${f1(x)} ${f1(y)}`, 1) + `<circle class="fl" cx="${f1(x)}" cy="${f1(y)}" r="6" style="fill:url(#e-iris)"/>` + c(+f1(x), +f1(y), 6, 2) + dot(+f1(x), +f1(y), 2.2, INK); }).join('')
    + d('M44 88 C44 76 56 76 56 88', 3) + c(50, 72, 3, 3),
    'The peacock’s tail'),
  // ── Citrinitas ──
  dawn: svg(
    `<defs><clipPath id="e-dawn"><rect x="0" y="0" width="100" height="66"/></clipPath></defs>`
    + `<g clip-path="url(#e-dawn)"><g>${move('0 26;0 0;0 0;0 26', 12, -4)}<circle class="fl" cx="50" cy="66" r="15" style="fill:rgba(255,206,96,.7)"/>${c(50, 66, 15, 1)}<g>${spin(50, 66, 60)}${d(rays(50, 66, 20, 19, 34), 2)}</g></g></g>`
    + d('M6 66 L94 66', 0) + d('M10 74 L40 74 M60 74 L90 74 M22 82 L78 82', 3, 'd faint')
    + `<g>${move('0 0;10 -3;0 0', 8)}${d('M18 32 q4 -4 8 0 q4 -4 8 0 M70 22 q3 -3 6 0 q3 -3 6 0', 4)}</g>`,
    'The dawn'),
  cock: svg(
    d('M20 84 L80 84', 0)
    + d('M40 36 C48 40 52 50 48 60 C44 68 34 66 34 58 C34 50 36 42 40 36 Z', 1)
    + `<g>${sway(56, 56, 4, 4)}${d('M50 50 C58 30 76 26 84 36 M50 54 C64 40 82 42 86 54 M48 58 C62 52 76 58 80 70', 2)}</g>`
    + c(37, 30, 6, 1) + d('M33 24.5 Q34 18 36.5 23.5 Q38.5 17 40.5 23.5 Q43.5 19 42.5 26', 2) + d('M31.5 29 L24 31.5 L31.5 33', 2) + d('M33.5 35.5 Q32 41 35.5 40', 3)
    + d('M42 66 L40 84 M48 66 L50 84', 3) + dot(36, 28.5, 1.2, GOLD)
    + `<g>${fade('0;1;0;0', 2.4)}${d('M20 22 Q16 28 20 34 M14 18 Q8 28 14 38', 4)}</g>`,
    'The cock crowing'),
  eagle: svg(
    `<g>${spin(84, 15, 40)}${d(rays(84, 15, 12, 8, 13), 4)}</g>` + `<circle class="fl" cx="84" cy="15" r="6" style="fill:rgba(255,206,96,.75)"/>` + c(84, 15, 6, 4)
    + `<g>${move('0 0;0 -3;0 0', 3)}`
    + d('M50 32 L46 42 L46 62 L50 70 L54 62 L54 42 Z', 1) + c(50, 27, 5, 1) + d('M54.5 26 L60 28 L54.5 30', 2)
    + d('M46 44 C36 36 22 32 10 36 L18 40 L10 44 L18 48 L12 54 L24 54 C32 54 40 52 46 52', 2) + d('M54 44 C64 36 78 32 90 36 L82 40 L90 44 L82 48 L88 54 L76 54 C68 54 60 52 54 52', 2)
    + d('M46 66 L42 78 L50 74 L58 78 L54 66', 3) + `</g>`,
    'The eagle flying sunwards'),
  flower: svg(
    `<g transform="translate(50 50)"><g>${scale('1;1.07;1', 5)}${Array.from({ length: 8 }, (_, k) => `<path class="d" d="M0 0 C-6 -12 -6 -24 0 -36 C6 -24 6 -12 0 0" transform="rotate(${k * 45})" pathLength="1" style="--i:${1 + (k % 2)}"/>`).join('')}`
    + Array.from({ length: 8 }, (_, k) => `<path class="d faint" d="M0 0 C-4 -8 -4 -16 0 -24 C4 -16 4 -8 0 0" transform="rotate(${k * 45 + 22.5})" pathLength="1" style="--i:3"/>`).join('')
    + `</g></g>` + `<circle class="fl" cx="50" cy="50" r="8" style="fill:rgba(255,206,96,.85)"/>` + c(50, 50, 8, 4),
    'The golden flower'),
  rider: svg(
    `<g>${spin(18, 18, 50)}${d(rays(18, 18, 12, 9, 15), 4)}</g>` + `<circle class="fl" cx="18" cy="18" r="7" style="fill:rgba(255,206,96,.7)"/>` + c(18, 18, 7, 4)
    + d('M8 84 L92 84', 0)
    + `<g>${move('0 0;0 -1.5;0 0', 1.2)}`
    + d('M30 60 C34 50 62 48 70 54 C72 46 74 40 78 34 L88 38 L86 44 L78 44 C76 48 74 54 72 60 C70 62 60 66 42 66 C36 66 32 64 30 60 Z', 1)
    + d('M72 40 C68 44 66 48 66 54 M30 56 C22 56 18 64 16 74', 2) + d('M36 64 L34 82 M42 66 L44 82 M62 64 L60 82 M68 62 L72 80', 2)
    + c(52, 36, 4, 3) + d('M52 40 L52 52 M52 44 L44 34 M52 44 L60 34 M52 52 L46 58 M52 52 L58 58', 3) + `</g>`,
    'The child on the white horse'),
  leaven: svg(
    d('M10 80 L90 80 L82 94 L18 94 Z', 0)
    + `<g transform="translate(50 80)"><g>${scale('1 .9;1 1.05;1 .9', 4)}${d('M-34 0 C-34 -32 34 -32 34 0 Z', 1)}${d('M-16 -18 L-8 -26 M-4 -20 L4 -28 M8 -18 L16 -26', 2)}</g></g>`
    + drift(34, 60, 34, 1.4, 'rgba(255,226,150,.8)', 3, 0) + drift(52, 56, 26, 1.8, 'rgba(255,226,150,.8)', 3, -1) + drift(66, 60, 32, 1.4, 'rgba(255,226,150,.8)', 3, -2),
    'Leaven rising in bread'),
  // ── Rubedo ──
  king: svg(
    `<g>${fade('.4;.9;.4', 4)}${fl(crown(34, 14, 32, 16), 'rgba(var(--gold),.5)')}</g>` + d(crown(34, 14, 32, 16), 1)
    + c(50, 40, 10, 1) + d('M42 44 C44 56 56 56 58 44', 2)
    + `<path class="fl" d="M24 94 C26 66 38 56 50 56 C62 56 74 66 76 94 Z" style="fill:rgba(200,40,28,.45)"/>` + d('M24 94 C26 66 38 56 50 56 C62 56 74 66 76 94', 2)
    + d('M44 62 L50 94 L56 62', 3, 'd faint') + d('M80 40 L86 94', 3) + c(79, 36, 4, 4) + d('M79 28 L79 32 M77 30 L81 30', 4),
    'The Red King'),
  rebis: svg(
    d('M30 64 C14 56 8 40 10 26 C20 36 26 44 32 52 M70 64 C86 56 92 40 90 26 C80 36 74 44 68 52', 3, 'd faint')
    + `<path class="fl" d="M50 56 C40 56 30 64 30 94 L50 94 Z" style="fill:rgba(200,40,28,.4)"/><path class="fl" d="M50 56 C60 56 70 64 70 94 L50 94 Z" style="fill:rgba(220,230,255,.3)"/>`
    + d('M30 94 C30 64 40 56 50 56 C60 56 70 64 70 94', 1) + d('M50 56 L50 94', 2, 'd faint')
    + c(40, 40, 9, 1) + c(60, 40, 9, 1) + d(crown(30, 18, 40, 11), 2)
    + `<g>${sway(16, 74, 10, 6)}${c(16, 74, 6, 4)}${dot(16, 74, 1.6, GOLD)}</g>` + `<g>${sway(84, 74, -10, 6)}${d('M86 67 A7 7 0 1 0 86 81 A5.5 5.5 0 1 1 86 67 Z', 4)}</g>`,
    'The rebis, the two in one'),
  phoenix: svg(
    flame(30, 98, 1.5, 0, 'rgba(255,90,40,.85)') + flame(50, 98, 2.1, -0.3, 'rgba(255,110,40,.9)') + flame(70, 98, 1.5, -0.6, 'rgba(255,90,40,.85)')
    + `<g>${move('0 0;0 -3;0 0', 2.4)}`
    + d('M50 30 C46 40 46 54 50 64 C54 54 54 40 50 30 Z', 1) + c(50, 24, 5, 1) + d('M50 19 C48 12 44 10 40 10 M50 19 C52 12 56 10 60 10', 2) + d('M54.5 23.5 L59 25.5 L54.5 27', 2)
    + `<g>${sway(48, 44, -8, 2.2)}${d('M48 42 C36 30 22 22 8 20 C14 26 16 30 20 32 C14 34 12 38 14 42 C24 42 34 44 46 50', 2)}</g>`
    + `<g>${sway(52, 44, 8, 2.2)}${d('M52 42 C64 30 78 22 92 20 C86 26 84 30 80 32 C86 34 88 38 86 42 C76 42 66 44 54 50', 2)}</g>`
    + d('M50 64 C44 72 40 76 34 78 M50 64 C56 72 60 76 66 78 M50 64 L50 78', 3) + `</g>`,
    'The phoenix'),
  pelican: svg(
    d('M18 80 Q50 94 82 80', 0) + d('M22 84 L30 78 M34 88 L40 80 M60 88 L64 80 M74 84 L78 78', 0, 'd faint')
    + d('M40 56 C40 40 56 34 64 40 C72 46 72 60 64 66 C56 70 44 68 40 56 Z', 1)
    + d('M60 40 C58 30 52 24 46 24', 1) + c(44, 22, 5, 1) + d('M40 22 L36 30 L54 46', 2)
    + d('M46 50 C54 48 62 54 66 62 M66 62 L80 70', 2)
    + [[36, 76], [50, 74], [64, 76]].map(([x, y], k) => `<g>${sway(x, y + 4, k % 2 ? 8 : -8, 1.4, -k * 0.4)}${c(x, y, 3.5, 3)}${d(`M${x - 1.5} ${y - 3} L${x} ${y - 8} L${x + 1.5} ${y - 3}`, 3)}</g>`).join('')
    + drift(53, 50, 70, 1.4, BLOOD, 2.2, 0, 'drop') + drift(53, 50, 70, 1.2, BLOOD, 2.2, -1.1, 'drop'),
    'The pelican feeding its young'),
  lion: svg(
    `<g>${sway(50, 54, 4, 5)}${Array.from({ length: 18 }, (_, k) => { const a = (k / 18) * TAU, r0 = 18, r1 = 32 + (k % 2) * 4, b = a + 0.25;
      return `M${f1(50 + Math.cos(a) * r0)} ${f1(54 + Math.sin(a) * r0)} Q${f1(50 + Math.cos(b) * (r0 + 8))} ${f1(54 + Math.sin(b) * (r0 + 8))} ${f1(50 + Math.cos(a) * r1)} ${f1(54 + Math.sin(a) * r1)}`; }).map((p, k) => d(p, 2 + (k % 3))).join('')}</g>`
    + `<circle class="fl" cx="50" cy="54" r="16" style="fill:rgba(200,50,28,.45)"/>` + c(50, 54, 16, 1)
    + dot(44, 50, 1.8, GOLD) + dot(56, 50, 1.8, GOLD) + d('M47 56 L50 59 L53 56 M50 59 L50 62 M45 63 Q50 67 55 63', 3)
    + d(crown(38, 8, 24, 10), 4),
    'The red lion'),
  ouroboros: svg(
    `<g>${spin(50, 52, 50)}${c(50, 52, 34, 1)}${c(50, 52, 24, 1)}`
    + d(Array.from({ length: 16 }, (_, k) => { const a = (k / 16) * TAU + 0.3; return `M${f1(50 + Math.cos(a) * 25)} ${f1(52 + Math.sin(a) * 25)} L${f1(50 + Math.cos(a + 0.12) * 33)} ${f1(52 + Math.sin(a + 0.12) * 33)}`; }).join(' '), 3, 'd faint')
    + `<path class="fl" d="M40 14 C46 8 58 10 62 18 L60 28 C54 32 44 30 40 24 Z" style="fill:${INK}"/>` + d('M40 14 C46 8 58 10 62 18 L60 28 C54 32 44 30 40 24 Z', 2) + dot(55, 18, 1.4, GOLD) + `</g>`
    + `<text class="emb-tx" x="50" y="55" text-anchor="middle">ἓν τὸ πᾶν</text>`,
    'The Ouroboros'),
};

// ═══════════════════════════════ the operations, at work ═══════════════════════════════
const EGG = 'M50 12 C64 12 72 38 72 58 C72 78 62 90 50 90 C38 90 28 78 28 58 C28 38 36 12 50 12 Z';
const FLASK = 'M42 12 L42 36 C24 42 20 66 30 80 C38 90 62 90 70 80 C80 66 76 42 58 36 L58 12';
const fire3 = (y: number, s = 1) => flame(40, y, 0.9 * s, 0) + flame(50, y, 1.2 * s, -0.3) + flame(60, y, 0.9 * s, -0.6);

export const OPERATIONS: Record<string, string> = {
  calcination: svg(
    `<path d="M34 48 L66 48 L62 66 L38 66 Z" style="fill:#8a7f74">${tint('#8a7f74;#2e2826;#8a7f74', 6)}</path>` + d('M32 42 L38 68 L62 68 L68 42 Z', 1) + d('M28 74 L72 74', 2)
    + fire3(90, 1.3) + [38, 46, 54, 62].map((x, k) => drift(x, 44, 10, 1.3, 'rgba(190,180,170,.85)', 3, -k * 0.75)).join(''),
    'Calcination: burned to ash', 'op'),
  putrefaction: svg(
    `<defs><clipPath id="op-put"><path d="${EGG}"/></clipPath></defs><g clip-path="url(#op-put)"><rect x="20" y="54" width="60" height="40" style="fill:#3a3240">${tint('#4a4050;#140f16;#4a4050', 8)}</rect>`
    + [36, 46, 56, 64].map((x, k) => drift(x, 86, 58, 2.2, 'rgba(120,100,140,.8)', 4.5, -k * 1.1)).join('') + `</g>`
    + d(EGG, 1) + d('M45 12 L55 12 L55 6 L45 6 Z', 2) + d('M18 96 L82 96', 0, 'd faint'),
    'Putrefaction: rotting in the sealed egg', 'op'),
  mortification: svg(
    `<path d="M18 60 C18 86 82 86 82 60 Z" style="fill:#1a1418"/>` + d('M18 60 C18 86 82 86 82 60 Z', 1)
    + `<g>${move('0 0;0 0;0 28;0 28', 5)}${fade('1;1;0;0', 5)}${d(crown(38, 30, 24, 12), 2)}</g>`
    + `<ellipse cx="50" cy="60" rx="4" ry="1.2" style="fill:none;stroke:rgba(var(--gold),.7);stroke-width:.8">${A('<animate attributeName="rx" values="2;30;30" dur="5s" begin="2.3s" repeatCount="indefinite"/><animate attributeName="opacity" values="1;0;0" dur="5s" begin="2.3s" repeatCount="indefinite"/>')}</ellipse>`,
    'Mortification: the old king goes down', 'op'),
  dissolution: svg(
    `<rect x="28" y="44" width="44" height="40" style="fill:rgba(var(--el),.25)"/>` + d('M28 20 L28 84 L72 84 L72 20', 1) + d('M22 20 L34 20 M66 20 L78 20', 2)
    + `<g transform="translate(50 66)"><g>${scale('1;.12;1', 6)}<rect x="-10" y="-10" width="20" height="20" style="fill:rgba(var(--gold),.7)"/></g></g>`
    + `<ellipse cx="50" cy="44" rx="4" ry="1.4" style="fill:none;stroke:rgba(var(--gold-hi),.8);stroke-width:.8">${A('<animate attributeName="rx" values="3;20" dur="2.2s" repeatCount="indefinite"/><animate attributeName="opacity" values="1;0" dur="2.2s" repeatCount="indefinite"/>')}</ellipse>`,
    'Dissolution: the solid loosens in its waters', 'op'),
  ablution: svg(
    d('M30 16 C28 8 40 6 42 12 C46 4 58 4 60 12 C66 8 74 12 70 18 Z', 1)
    + [40, 50, 60].map((x, k) => drift(x, 22, 60, 1.8, 'rgba(210,226,255,.95)', 2.2, -k * 0.7, 'drop')).join('')
    + `<ellipse cx="50" cy="72" rx="20" ry="7" style="fill:#2a2428">${tint('#2a2428;#2a2428;#d9dde6;#d9dde6;#2a2428', 9)}</ellipse>` + d('M18 66 C18 92 82 92 82 66', 2),
    'Ablution: washed until it whitens', 'op'),
  distillation: svg(
    `<ellipse cx="26" cy="76" rx="12" ry="7" style="fill:rgba(var(--el),.3)"/>` + d('M14 84 C6 70 14 56 26 56 C38 56 46 70 38 84 Z', 1) + d('M22 56 L22 40 C22 30 34 30 34 40 L34 56', 1)
    + d('M32 36 L74 60', 2) + d('M70 60 L70 68 C60 72 60 90 76 90 C92 90 92 72 82 68 L82 60', 1)
    + `<ellipse cx="76" cy="84" rx="10" ry="3" style="fill:rgba(var(--el),.5)">${A('<animate attributeName="ry" values="1.5;4.5;1.5" dur="8s" repeatCount="indefinite"/>')}</ellipse>`
    + drift(26, 54, 38, 1.8, 'rgba(230,236,255,.6)', 2.4, 0) + drift(29, 54, 38, 1.4, 'rgba(230,236,255,.6)', 2.4, -1.2)
    + A(`<circle r="1.8" style="fill:rgba(210,226,255,.95)"><animateMotion path="M33 37 L72 59 L76 82" dur="2.4s" repeatCount="indefinite"/></circle>`)
    + flame(26, 98, 0.9),
    'Distillation: lifted off and brought down purer', 'op'),
  sublimation: svg(
    `<rect x="30" y="74" width="40" height="10" style="fill:rgba(var(--el),.35)"/>` + d('M40 8 L40 40 C26 46 22 70 30 84 L70 84 C78 70 74 46 60 40 L60 8', 1)
    + [42, 50, 58].map((x, k) => drift(x, 76, 16, 2, 'rgba(230,236,255,.55)', 3.4, -k * 1.1)).join('')
    + [[44, 14], [50, 11], [56, 15], [47, 19], [54, 20]].map(([x, y], k) => `<g>${fade('0;0;1;1;0', 6, -k * 0.5)}${d(`M${x} ${y - 2.5} L${x + 2} ${y} L${x} ${y + 2.5} L${x - 2} ${y} Z`, 3)}</g>`).join('')
    + flame(50, 98, 1),
    'Sublimation: the volatile rises and settles pure', 'op'),
  separation: svg(
    `<defs><clipPath id="op-sep"><path d="M30 20 L30 84 L70 84 L70 20 Z"/></clipPath></defs><g clip-path="url(#op-sep)">`
    + [36, 44, 52, 60, 66].map((x, k) => drift(x, 76, 30, 1.6, 'rgba(236,240,255,.9)', 4, -k * 0.8)).join('')
    + [40, 48, 56, 64].map((x, k) => drift(x, 30, 78, 1.8, 'rgba(40,32,36,.95)', 4, -k * 0.9)).join('') + `</g>`
    + d('M30 20 L30 84 L70 84 L70 20', 1) + `<g>${fade('.2;.8;.2', 4)}${d('M30 54 L70 54', 2, 'd faint')}</g>`,
    'Separation: the pure from the impure', 'op'),
  fermentation: svg(
    `<defs><clipPath id="op-fer"><path d="${FLASK} Z"/></clipPath></defs><g clip-path="url(#op-fer)"><g transform="translate(50 90)"><g>${scale('1 .85;1 1.08;1 .85', 3.6)}<rect x="-30" y="-34" width="60" height="34" style="fill:rgba(240,210,110,.65)"/></g></g>`
    + [40, 48, 56, 62].map((x, k) => drift(x, 84, 46, 1.6, 'rgba(255,236,170,.95)', 1.8, -k * 0.45)).join('') + `</g>`
    + d(FLASK, 1) + `<g>${fade('0;1;0', 3.6)}${d('M26 28 C22 22 26 16 22 10 M74 28 C78 22 74 16 78 10', 3, 'd faint')}</g>`,
    'Fermentation: the leaven makes it rise', 'op'),
  cibation: svg(
    `<defs><clipPath id="op-cib"><path d="${FLASK} Z"/></clipPath></defs><g clip-path="url(#op-cib)"><rect x="20" y="70" width="60" height="30" style="fill:rgba(240,210,110,.6)">${A('<animate attributeName="y" values="74;74;64;64;74" keyTimes="0;.3;.45;.9;1" dur="6s" repeatCount="indefinite"/>')}</rect></g>`
    + d(FLASK, 1) + d('M36 4 C40 0 60 0 64 4 L58 8 L42 8 Z', 2)
    + drift(50, 6, 64, 2, 'rgba(255,214,120,.95)', 6, 0, 'drop') + drift(50, 6, 64, 1.6, 'rgba(255,214,120,.95)', 6, -3, 'drop'),
    'Cibation: fed a little at a time', 'op'),
  exaltation: svg(
    d(FLASK.replace('M42 12 L42 36', 'M42 36').replace('L58 12', ''), 1) + `<rect x="34" y="70" width="32" height="12" style="fill:rgba(240,210,110,.45)"/>`
    + `<g opacity="0">${move('0 0;0 -40', 4)}${fade('0;1;1;0', 4)}<circle cx="50" cy="50" r="3" style="fill:rgba(255,240,190,1)"/>${d(rays(50, 50, 8, 5, 11), 3)}</g>`
    + `<g opacity="0">${move('0 0;0 -40', 4, -2)}${fade('0;1;1;0', 4, -2)}<circle cx="50" cy="50" r="3" style="fill:rgba(255,240,190,1)"/>${d(rays(50, 50, 8, 5, 11), 3)}</g>`
    + d('M44 8 L50 2 L56 8', 4, 'd faint'),
    'Exaltation: raised into finer light', 'op'),
  illumination: svg(
    `<g>${spin(50, 62, 30)}${d(rays(50, 62, 16, 26, 42), 3)}</g>` + `<g>${fade('.35;.9;.35', 3)}<circle cx="50" cy="66" r="18" style="fill:rgba(255,206,96,.45)"/></g>`
    + d(FLASK, 1) + `<rect x="30" y="66" width="40" height="14" style="fill:rgba(255,220,120,.6)"/>`,
    'Illumination: the matter gives off its own light', 'op'),
  coagulation: svg(
    [[18, 20], [82, 22], [16, 76], [84, 78], [50, 10], [50, 92], [10, 50], [90, 50]].map(([x, y], k) => `<g>${move(`0 0;${50 - x} ${50 - y};${50 - x} ${50 - y}`, 4, -k * 0.25)}${fade('1;1;0', 4, -k * 0.25)}<circle cx="${x}" cy="${y}" r="2" style="fill:rgba(255,120,70,.95)"/></g>`).join('')
    + `<g>${fade('.3;1;.3', 4)}<path d="M50 34 L66 50 L50 66 L34 50 Z" style="fill:rgba(200,40,28,.55)"/></g>` + d('M50 34 L66 50 L50 66 L34 50 Z', 1) + d('M50 34 L50 66 M34 50 L66 50', 2, 'd faint') + c(50, 50, 24, 3, 'd faint'),
    'Coagulation: bound into a form the fire cannot break', 'op'),
  conjunction: svg(
    `<g>${move('-22 0;0 0;0 0;-22 0', 6)}${c(50, 50, 11, 1)}${dot(50, 50, 2.4, GOLD)}<circle cx="50" cy="50" r="11" style="fill:rgba(255,120,60,.35)"/></g>`
    + `<g>${move('22 0;0 0;0 0;22 0', 6)}${d('M52 39 A11 11 0 1 0 52 61 A8.5 8.5 0 1 1 52 39 Z', 1)}</g>`
    + `<g opacity="0">${fade('0;0;1;0', 6)}<circle cx="50" cy="50" r="22" style="fill:rgba(255,200,120,.35)"/>${d(rays(50, 50, 16, 16, 28), 2)}</g>`,
    'Conjunction: Sun and Moon made one', 'op'),
  multiplication: svg(
    [[-26, -26], [26, -26], [-26, 26], [26, 26]].map(([x, y], k) => `<g opacity="0">${move(`0 0;${x} ${y};${x} ${y}`, 4, -k * 0.2)}${fade('0;1;0', 4, -k * 0.2)}${c(50, 50, 9, 2)}${d('M50 41 L57.8 54.5 L42.2 54.5 Z', 2)}</g>`).join('')
    + `<circle cx="50" cy="50" r="12" style="fill:rgba(200,40,28,.45)"/>` + c(50, 50, 12, 1) + d('M50 38 L60.4 56 L39.6 56 Z', 1) + d('M45 45 L55 45 L55 56 L45 56 Z', 2),
    'Multiplication: the Stone made stronger, again and again', 'op'),
  projection: svg(
    [38, 46, 54, 62].map((x, k) => drift(x, 12, 56, 1.4, 'rgba(230,80,50,.95)', 1.6, -k * 0.4)).join('')
    + d('M40 6 C44 2 56 2 60 6 L56 10 L44 10 Z', 2)
    + `<path d="M24 62 L76 62 L70 78 L30 78 Z" style="fill:#7c7f88">${tint('#7c7f88;#7c7f88;#e8c25a;#e8c25a;#7c7f88', 7)}</path>` + d('M24 62 L76 62 L70 78 L30 78 Z', 1) + d('M14 84 L86 84', 0, 'd faint'),
    'Projection: lead turned to gold', 'op'),
};
/** The operation a name like “Ablution (washing)” or “Coagulation and fixation” stands for. */
export const opKey = (name: string) => name.toLowerCase().split(/[\s(]/)[0];
