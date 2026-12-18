// The emblems of the three parts still to come, drawn the same way on Home's doors and on their own pages:
// Kabbalah's Tree of Life with the lightning flash coming down it, Mysticism's eye in the triangle, and
// Quantum's vector equilibrium. Each is SVG in a -104…104 box; lines carry class "ln" and an
// order --i so the page can draw them in one after another, and filled marks carry class "core".

export type SoonId = 'kabbalah' | 'mysticism' | 'quantum';

const f1 = (n: number) => n.toFixed(1);
const P = (deg: number, r: number) => { const a = (deg * Math.PI) / 180; return `${f1(Math.cos(a) * r)} ${f1(Math.sin(a) * r)}`; };
const ln = (d: string, i = 0, cls = '') => `<path class="ln${cls ? ` ${cls}` : ''}" d="${d}" pathLength="1" style="--i:${i}"/>`;
const ring = (r: number, i = 0, cls = '', x = 0, y = 0) => `<circle class="ln${cls ? ` ${cls}` : ''}" cx="${f1(x)}" cy="${f1(y)}" r="${r}" pathLength="1" style="--i:${i}"/>`;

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

// Mysticism: the circle, the triangle and the staff with its crossbar, and in the middle the Eye of Horus, the
// eye that sees inward. Its lines run from teal at the top to green at the foot. The eye is drawn shut, as one line,
// and opens once the rest is drawn; then its pupil glows like a slow breath.
function mystic(): string {
  const tri = (top: number, base: number) => { const hw = ((base - top) / Math.sqrt(3)); return `M0 ${top} L${f1(hw)} ${base} L${f1(-hw)} ${base} Z`; };
  const grad = '<defs><linearGradient id="sf-myst" gradientUnits="userSpaceOnUse" x1="0" y1="-104" x2="0" y2="104"><stop offset="0" stop-color="#8eeefb"/><stop offset=".55" stop-color="#8ff5d2"/><stop offset="1" stop-color="#a2fbb0"/></linearGradient></defs>';
  const almond = 'M-31 4 Q0 -20 31 4 Q0 26 -31 4 Z';
  return grad + ring(72, 0, '', 0, 8)
    + ln(tri(-96, 60), 0.6) + ln(tri(-81, 52.5), 1.2, 'thin')
    + ln('M0 -102 V-25 M0 24 V100', 1.8) + ln('M-60 -44 H60', 2.2)
    // the brow, the curl falling behind the eye, and the mark falling below it
    + ln('M-35 -13 Q0 -33 37 -15', 2.6, 'brow')
    + ln('M-16 14 C-18 28 -31 34 -35 26 C-38 19 -30 15 -27 21 C-25 25 -30 27 -31 24', 3.2)
    + ln('M13 12 C14 21 16 29 12 37', 3.4)
    + `<g class="eye">${ln(almond, 3, 'lid')}<circle class="core pupil" cx="0" cy="4" r="7.5"/></g>`;
}

// Quantum: the vector equilibrium, Fuller's name for the cuboctahedron, seen flat down one of its axes: the hexagon
// of its middle, the triangle on top and the one behind it, the faces between, and every corner the same distance
// from the centre, which the dotted spokes show. It draws itself in and then holds still.
function equilibrium(): string {
  const R = 92, r = R / Math.sqrt(3), H = (k: number) => P(60 * k, R), I = (k: number) => P(30 + 60 * k, r);
  const hex = Array.from({ length: 6 }, (_, k) => `${k ? 'L' : 'M'}${H(k)}`).join(' ') + ' Z';
  let s = '';
  // the spokes first, faint and dotted, under everything
  for (let k = 0; k < 6; k++) s += `<path class="dots" d="M0 0 L${H(k)} M0 0 L${I(k)}" style="--i:${(0.6 + k * 0.12).toFixed(2)}"/>`;
  s += ln(hex, 0);
  // the triangle in front (pointing up) and the one behind it (pointing down, fainter)
  s += ln(`M${I(1)} L${I(3)} L${I(5)} Z`, 1.6, 'back') + ln(`M${I(0)} L${I(2)} L${I(4)} Z`, 1.2);
  // from each corner of the triangles to the two ends of the hexagon's edge it faces: the faces between
  for (let k = 0; k < 6; k++) s += ln(`M${H(k)} L${I(k)} L${H(k + 1)}`, 2 + k * 0.2, k % 2 ? 'back' : '');
  // the twelve corners and the centre, lit once the lines are in
  const dot = (at: string, rad: number, i: number) => { const [x, y] = at.split(' '); return `<circle class="core node" cx="${x}" cy="${y}" r="${rad}" style="--i:${i.toFixed(2)}"/>`; };
  for (let k = 0; k < 6; k++) s += dot(H(k), 2.4, 3 + k * 0.08) + dot(I(k), 2, 3.1 + k * 0.08);
  return s + '<circle class="core node mid" r="3.6" style="--i:3.6"/>';
}

/** The emblem as an SVG element with the given class. */
export function soonFig(id: SoonId, cls: string): string {
  const label = { kabbalah: 'The Tree of Life', mysticism: 'The eye in the triangle, on the staff and the circle', quantum: 'The vector equilibrium' }[id];
  const inner = id === 'kabbalah' ? tree() : id === 'mysticism' ? mystic() : equilibrium();
  return `<svg class="${cls} sf-${id}" viewBox="-104 -104 208 208" role="img" aria-label="${label}">${inner}</svg>`;
}
