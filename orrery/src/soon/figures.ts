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

// Mysticism: the logo it was given, traced from the drawing in its own 1024 square (centre 515, 510) and scaled
// into the box. Everything is drawn in double lines, as there: the two circles, the two triangles, the staff and its
// crossbar, the brow, and the Eye of Horus with the curl falling to its spiral and the mark falling below it.
// The lines run from teal at the top left to green at the foot. The eye is drawn shut and opens once the rest is in;
// then its pupil glows like a slow breath, and now and then it blinks.
const K = 0.245;
const at = (x: number, y: number) => `${f1((x - 515) * K)} ${f1((y - 510) * K)}`;
/** A path written in the logo's own numbers (absolute M, L, Q, C and Z only), brought into the box. */
const logo = (d: string) => d.replace(/(-?\d+(?:\.\d+)?) (-?\d+(?:\.\d+)?)/g, (_, x, y) => at(+x, +y));
function mystic(): string {
  const grad = '<defs><linearGradient id="sf-myst" gradientUnits="userSpaceOnUse" x1="-80" y1="-104" x2="80" y2="104"><stop offset="0" stop-color="#86e4fb"/><stop offset=".5" stop-color="#8af2d8"/><stop offset="1" stop-color="#9ef7b4"/></linearGradient></defs>';
  const L = (d: string, i: number, cls = '') => ln(logo(d), i, cls);
  const [px, py] = at(513, 472).split(' ');
  const c = (x: number, y: number, r: number, i: number) => ring(+f1(r * K), i, '', (x - 515) * K, (y - 510) * K);
  return grad + c(515, 519, 338, 0) + c(515, 519, 306, 0.3)
    + L('M517 95 L925 740 L105 740 Z', 0.8) + L('M517 157 L865 703 L165 703 Z', 1.1)
    + L('M458 250 Q515 240 572 250', 1.4) + L('M437 287 Q515 263 593 287', 1.5)
    // the staff, above the bar and below the eye, and the crossbar over it
    + L('M488 340 L488 208 L543 208 L543 340', 1.6) + L('M488 525 L488 925 L543 925 L543 545', 1.8)
    + L('M282 338 L445 338 C475 331 492 330 515 330 C538 330 555 331 585 338 L752 338 L752 395 L282 395 Z', 2)
    // the brow, the lids around the eye, the curl down to the spiral, and the mark below
    + L('M243 404 C330 396 420 362 510 362 C610 362 700 388 797 410 C700 402 610 380 510 380 C420 380 330 406 243 404 Z', 2.4)
    + L('M252 488 L252 466 C330 420 420 397 512 397 C620 397 700 425 775 458 C790 466 775 476 748 474', 2.7)
    + L('M275 490 C350 530 430 555 500 555 C540 555 575 548 600 540', 2.8) + L('M748 474 C730 478 700 488 640 530', 2.9)
    + L('M640 530 L465 722 C430 752 360 768 312 745 C270 724 258 660 290 628 C318 600 372 600 388 640 C394 655 392 668 388 676', 3)
    + L('M600 540 L440 700 C415 724 380 730 350 722 C318 712 300 685 308 658 C316 630 350 620 370 635', 3.1)
    + L('M355 648 C335 638 318 652 318 670 C318 690 338 700 356 692', 3.2)
    + L('M640 530 C648 600 652 680 652 750 C680 690 715 630 748 588 C752 578 740 578 700 580 C670 582 660 560 668 530 C675 510 690 496 708 486', 3.3)
    + `<g class="eye">${L('M307 477 C400 430 450 420 510 420 C570 420 630 435 700 471 C630 510 570 530 505 530 C440 530 380 515 307 477 Z', 2.9, 'lid')}<circle class="core pupil" cx="${px}" cy="${py}" r="${f1(46 * K)}"/>${ring(+f1(46 * K), 3, 'iris', +px, +py)}</g>`;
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
  const label = { kabbalah: 'The Tree of Life', mysticism: 'The Eye of Horus in the triangle, on the staff, within the circle', quantum: 'The vector equilibrium' }[id];
  const inner = id === 'kabbalah' ? tree() : id === 'mysticism' ? mystic() : equilibrium();
  return `<svg class="${cls} sf-${id}" viewBox="-104 -104 208 208" role="img" aria-label="${label}">${inner}</svg>`;
}
