// The emblems of the three parts still to come, drawn the same way on Home's doors and on their own pages:
// Kabbalah's Tree of Life with the lightning flash coming down it, Mysticism's flame in the vesica, and
// Quantum's orbitals inside a standing wave. Each is SVG in a -104…104 box; lines carry class "ln" and an
// order --i so the page can draw them in one after another, and filled marks carry class "core".

export type SoonId = 'kabbalah' | 'mysticism' | 'quantum';

const still = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const f1 = (n: number) => n.toFixed(1);
const P = (deg: number, r: number) => { const a = (deg * Math.PI) / 180; return `${f1(Math.cos(a) * r)} ${f1(Math.sin(a) * r)}`; };
const ln = (d: string, i = 0, cls = '') => `<path class="ln${cls ? ` ${cls}` : ''}" d="${d}" pathLength="1" style="--i:${i}"/>`;
const ring = (r: number, i = 0, cls = '', x = 0, y = 0) => `<circle class="ln${cls ? ` ${cls}` : ''}" cx="${f1(x)}" cy="${f1(y)}" r="${r}" pathLength="1" style="--i:${i}"/>`;
const spin = (inner: string, secs: number) => `<g>${still ? '' : `<animateTransform attributeName="transform" type="rotate" from="0" to="${secs < 0 ? -360 : 360}" dur="${Math.abs(secs)}s" repeatCount="indefinite"/>`}${inner}</g>`;

/** The ten spheres, placed as on the Arcana sheet's Tree (src/cards.ts, SEPHIROTH: x 50…250, y 34…486), scaled into the box. */
export const TREE_AT: [number, number][] = [[150, 34], [250, 96], [50, 96], [250, 196], [50, 196], [150, 258], [250, 340], [50, 340], [150, 402], [150, 486]];
/** The 22 paths between them, as sphere numbers (src/cards.ts, PATHS). */
export const TREE_PATHS: [number, number][] = [[1, 2], [1, 3], [1, 6], [2, 3], [2, 6], [2, 4], [3, 6], [3, 5], [4, 5], [4, 6], [4, 7], [5, 6], [5, 8], [6, 7], [6, 9], [6, 8], [7, 8], [7, 9], [7, 10], [8, 9], [8, 10], [9, 10]];
const T = (n: number) => { const [x, y] = TREE_AT[n - 1]; return [(x - 150) * 0.41, (y - 260) * 0.41] as const; };

function tree(): string {
  let s = '';
  // the three pillars, faint, then the paths, then the spheres over them
  for (const x of [50, 150, 250]) s += ln(`M${f1((x - 150) * 0.41)} -92 V92`, 0, 'pillar');
  TREE_PATHS.forEach(([a, b], k) => { const [ax, ay] = T(a), [bx, by] = T(b); s += ln(`M${f1(ax)} ${f1(ay)} L${f1(bx)} ${f1(by)}`, 1 + (k % 6) * 0.35); });
  // Daath, the hidden sphere, between the supernals and the rest
  s += `<circle class="ln veil" cx="0" cy="${f1((146 - 260) * 0.41)}" r="5.5" pathLength="1" style="--i:3"/>`;
  for (let n = 1; n <= 10; n++) { const [x, y] = T(n); s += ring(8.6, 3 + n * 0.12, 'sph', x, y) + `<circle class="core" cx="${f1(x)}" cy="${f1(y)}" r="${n === 1 ? 3 : 2.2}"/>`; }
  // the lightning flash: the light coming down the spheres in their order, Crown to Kingdom
  const flash = Array.from({ length: 10 }, (_, k) => { const [x, y] = T(k + 1); return `${k ? 'L' : 'M'}${f1(x)} ${f1(y)}`; }).join(' ');
  s += `<path class="flash" d="${flash}" pathLength="1"/>`;
  return s;
}

function flame(): string {
  let rays = '';
  for (let k = 0; k < 36; k++) rays += `M${P(k * 10, k % 3 ? 84 : 80)} L${P(k * 10, k % 3 ? 92 : 98)} `;
  // a candle flame: round at its foot, drawn up to a tip that leans as it burns
  const outer = 'M2 -50 C 1 -38, 21 -26, 20 -4 C 19 12, 10 22, 0 22 C -10 22, -19 12, -19 -3 C -19 -18, -8 -24, -5 -34 C -3 -40, -1 -45, 2 -50 Z';
  const inner = 'M1 -22 C 1 -14, 10 -8, 9 4 C 8 11, 4 14, 0 14 C -4 14, -8 11, -8 4 C -8 -5, -2 -10, 1 -22 Z';
  return spin(`<path class="tk" d="${rays}"/>`, 240) + ring(100, 0) + ring(76, 1)
    // the vesica: two circles, each through the other's centre; the flame burns in the almond they share
    + ring(48, 2, '', -24, 0) + ring(48, 2.3, '', 24, 0)
    + ln('M0 -41.6 L0 -76 M0 41.6 L0 76', 3)
    + `<g class="flame">${ln(outer, 3.4, 'fl')}${ln(inner, 4, 'fl in')}</g><path class="ln" d="M0 22 L0 30" pathLength="1" style="--i:4.2"/><circle class="core" cx="0" cy="33" r="2"/>`;
}

function orbitals(): string {
  // a standing wave on a ring: exactly eight wavelengths fit, the rule that sets an electron's levels
  const wave = Array.from({ length: 241 }, (_, k) => { const a = (k / 240) * 360, r = 90 + 4.5 * Math.sin((a * 8 * Math.PI) / 180); return `${k ? 'L' : 'M'}${P(a, r)}`; }).join(' ');
  const lobe = 'M0 0 C 18 -22, 62 -24, 70 0 C 62 24, 18 22, 0 0 Z';
  let lobes = '';
  for (let k = 0; k < 3; k++) lobes += `<g transform="rotate(${k * 60})">${ln(lobe, 1.4 + k * 0.4)}<g transform="rotate(180)">${ln(lobe, 1.6 + k * 0.4)}</g></g>`;
  return spin(ln(wave, 0, 'wave'), 90) + ring(100, 0.4, 'faint') + spin(lobes, -160) + ring(18, 3, 'faint') + `<circle class="core nuc" r="4"/>`;
}

/** The emblem as an SVG element with the given class. */
export function soonFig(id: SoonId, cls: string): string {
  const label = { kabbalah: 'The Tree of Life', mysticism: 'A flame in the vesica', quantum: 'Orbitals in a standing wave' }[id];
  const inner = id === 'kabbalah' ? tree() : id === 'mysticism' ? flame() : orbitals();
  return `<svg class="${cls} sf-${id}" viewBox="-104 -104 208 208" role="img" aria-label="${label}">${inner}</svg>`;
}
