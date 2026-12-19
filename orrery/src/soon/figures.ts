// The emblems of the three parts still to come, drawn the same way on Home's doors and on their own pages:
// Kabbalah's Tree of Life engraved in gold, Mysticism's eye in the triangle, and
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
// Kabbalah: the Tree in gold, as an engraved plate. An arched double frame on a floor, the two outer pillars as
// columns with capitals and bases, the twenty-two paths as channels of two fine lines, the ten spheres as ringed
// medallions, and Daath as a dashed ring on the middle path. Where paths cross, one passes over and the other stops
// short with a small gap: the middle pillar's paths (Gimel, Samekh) pass over the horizontals, Teth passes over the
// two diagonals into Tiphareth, and Gimel is broken by Daath, the abyss.
const TS = 0.34;
const T = (n: number) => { const [x, y] = TREE_AT[n - 1]; return [(x - 150) * TS, (y - 260) * TS] as const; };
/** Where sphere n (1 to 10) sits in the Kabbalah emblem's -104…104 box. */
export const treePoint = T;
const DAATH_Y = (146 - 260) * TS;
/** The path's two rails, cut back from the spheres at each end. */
function rails(a: number, b: number, d = 2.1, cut = 11) {
  const [ax, ay] = T(a), [bx, by] = T(b), len = Math.hypot(bx - ax, by - ay), ux = (bx - ax) / len, uy = (by - ay) / len, nx = -uy * d, ny = ux * d;
  const x0 = ax + ux * cut, y0 = ay + uy * cut, x1 = bx - ux * cut, y1 = by - uy * cut;
  return { one: `M${f1(x0 + nx)} ${f1(y0 + ny)} L${f1(x1 + nx)} ${f1(y1 + ny)}`, two: `M${f1(x0 - nx)} ${f1(y0 - ny)} L${f1(x1 - nx)} ${f1(y1 - ny)}`, mid: `M${f1(x0)} ${f1(y0)} L${f1(x1)} ${f1(y1)}` };
}
// which paths pass under which: the masks, and the paths each one cuts
const CUTS: [string, number[], number[]][] = [['sf-k0', [2, 14], [3, 8, 16]], ['sf-k2', [8], [4, 6]]];
const UNDER = new Set(CUTS.flatMap(([, , under]) => under));
function tree(): string {
  const disc = (x: number, y: number, r: number, fill: string) => `<circle cx="${f1(x)}" cy="${f1(y)}" r="${r}" style="fill:${fill};stroke:none"/>`;
  // the crossing paths cut the horizontal ones beneath them; the middle path is cut where it passes Daath
  const box = (id: string, inner: string) => `<mask id="${id}" maskUnits="userSpaceOnUse" x="-112" y="-112" width="224" height="224"><rect x="-112" y="-112" width="224" height="224" style="fill:#fff;stroke:none"/>${inner}</mask>`;
  const defs = '<defs>'
    + CUTS.map(([id, over]) => box(id, `<g style="fill:none;stroke:#000;stroke-width:8.6">${over.map((k) => `<path d="${rails(...TREE_PATHS[k]).mid}"/>`).join('')}</g>`)).join('')
    + box('sf-k1', disc(0, DAATH_Y, 8.4, '#000'))
    + '</defs>';
  // the frame: a round arch in two lines, on a floor of two lines
  let s = ln('M-72 95 L-72 -24 A72 72 0 0 1 72 -24 L72 95', 0) + ln('M-66.5 95 L-66.5 -24 A66.5 66.5 0 0 1 66.5 -24 L66.5 95', 0.2, 'faint')
    + ln('M-84 95 L84 95', 0.3) + ln('M-80 99.5 L80 99.5', 0.4, 'faint');
  // the two outer pillars, as columns: a base, a fluted shaft, a capital
  for (const x of [-55, 55]) s += ln(`M${x - 6} 95 L${x - 6} 90 L${x + 6} 90 L${x + 6} 95 M${x - 4.5} 90 L${x - 4.5} 86 L${x + 4.5} 86 L${x + 4.5} 90`, 0.6, 'col')
    + ln(`M${x - 3} 86 L${x - 3} -34 M${x + 3} 86 L${x + 3} -34`, 0.8, 'col') + ln(`M${x} 84 L${x} -32`, 0.9, 'col faint')
    + ln(`M${x - 3} -34 C${x - 3} -37 ${x - 6} -37 ${x - 6} -39 L${x + 6} -39 C${x + 6} -37 ${x + 3} -37 ${x + 3} -34 M${x - 7.5} -39 L${x - 7.5} -43 L${x + 7.5} -43 L${x + 7.5} -39`, 1, 'col');
  // the twenty-two paths as channels, horizontals underneath
  const path = (k: number) => { const [a, b] = TREE_PATHS[k], r = rails(a, b), i = 1.4 + (k % 6) * 0.3; return ln(r.one, i, 'ch') + ln(r.two, i, 'ch'); };
  s += CUTS.map(([id, , under]) => `<g mask="url(#${id})">${under.map(path).join('')}</g>`).join('');
  s += `<g mask="url(#sf-k1)">${path(2)}</g>` + TREE_PATHS.map((_, k) => (UNDER.has(k) || k === 2 ? '' : path(k))).join('');
  // Daath, the hidden sphere, in the abyss on the middle path
  s += `<circle class="ln veil" cx="0" cy="${f1(DAATH_Y)}" r="5.6" pathLength="1" style="--i:3"/>`;
  // the ten spheres: a ring, an inner ring, and a core
  for (let n = 1; n <= 10; n++) { const [x, y] = T(n); s += ring(9, 3 + n * 0.12, 'sph', x, y) + ring(6.4, 3.2 + n * 0.12, 'sph-in', x, y) + `<circle class="core" cx="${f1(x)}" cy="${f1(y)}" r="${n === 1 ? 2.8 : 2}"/>`; }
  return defs + s;
}

// Mysticism: the logo it was given, traced from the drawing in its own 1024 square (centre 515, 510), tidied to be
// symmetric, and scaled into the box. Everything is drawn in double lines, as there: the two circles, the two
// triangles, the staff and its crossbar, the brow, and the Eye of Horus with the curl falling to its spiral and the
// mark falling below it. Where two parts cross, the one in front passes over with a small even gap and the one behind
// stops short of it, so no line runs through another: each layer is masked by the shapes of every layer above it.
// The lines run from teal at the top left to green at the foot. The eye is drawn shut and opens once the rest is in;
// then its pupil glows like a slow breath, and now and then it blinks.
const K = 0.245;
const at = (x: number, y: number) => `${f1((x - 515) * K)} ${f1((y - 510) * K)}`;
/** A path written in the logo's own numbers (absolute M, L, Q, C and Z only), brought into the box. */
const logo = (d: string) => d.replace(/(-?\d+(?:\.\d+)?) (-?\d+(?:\.\d+)?)/g, (_, x, y) => at(+x, +y));
const M = {
  tri: ['M515 95 L925 740 L105 740 Z', 'M515 157 L865 703 L165 703 Z'],
  arcs: ['M444 267 Q515 257 586 267', 'M416 310 Q515 286 614 310'],
  staff: 'M488 232 L542 232 L542 925 L488 925 Z',
  bar: 'M296 338 L734 338 L734 395 L296 395 Z',
  brow: 'M268 400 C340 392 420 356 512 356 C610 356 700 382 772 404 C700 397 610 375 512 375 C420 375 340 401 268 400 Z',
  eye: 'M250 476 C330 422 420 397 512 397 C620 397 700 425 775 458 C790 466 775 476 748 474 C730 478 700 488 640 530 L600 540 C575 548 540 555 500 555 C430 555 340 528 250 476 Z',
  almond: 'M307 477 C400 430 450 420 512 420 C574 420 630 435 700 471 C630 510 574 530 507 530 C440 530 380 515 307 477 Z',
  tail: 'M640 530 L465 722 C430 752 360 768 312 745 C270 724 258 660 290 628 C318 600 372 600 388 640 C394 655 392 668 388 676',
  curl: 'M600 540 L440 700 C415 724 380 730 350 722 C318 712 300 685 308 658 C316 630 350 620 370 635',
  inner: 'M355 648 C335 638 318 652 318 670 C318 690 338 700 356 692',
  tear: 'M640 530 C648 600 652 680 652 750 C680 690 715 630 748 588 C752 578 740 578 700 580 C670 582 660 560 668 530 C675 510 690 496 708 486',
};
/** The shapes each layer fills, for masking the layers beneath it. */
const AREA = {
  tri: `<path d="${logo(M.tri.join(' '))}"/>`,
  staff: `<path d="${logo(M.staff)}"/>`,
  bar: `<path d="${logo(M.bar)}"/>`,
  tail: `<path d="${logo(M.tail + ' L370 635 C350 620 316 630 308 658 C300 685 318 712 350 722 C380 730 415 724 440 700 L600 540 Z')}"/><circle cx="${f1((340 - 515) * K)}" cy="${f1((672 - 510) * K)}" r="${f1(40 * K)}"/>`
    + `<path d="${logo(M.tear + ' L640 530 Z')}"/>`,
  brow: `<path d="${logo(M.brow)}"/>`,
  eye: `<path d="${logo(M.eye)}"/>`,
};
function mystic(): string {
  const grad = '<defs><linearGradient id="sf-myst" gradientUnits="userSpaceOnUse" x1="-80" y1="-104" x2="80" y2="104"><stop offset="0" stop-color="#86e4fb"/><stop offset=".5" stop-color="#8af2d8"/><stop offset="1" stop-color="#9ef7b4"/></linearGradient>';
  // layers from the back: circles, triangles, staff, crossbar, tail and mark, brow, eye
  const above: (keyof typeof AREA)[][] = [['tri', 'staff', 'bar', 'tail', 'brow', 'eye'], ['staff', 'bar', 'tail', 'brow', 'eye'], ['bar', 'tail', 'brow', 'eye'], ['tail', 'brow', 'eye'], ['brow', 'eye'], ['eye']];
  const masks = above.map((ks, n) => `<mask id="sf-m${n}" maskUnits="userSpaceOnUse" x="-112" y="-112" width="224" height="224"><rect x="-112" y="-112" width="224" height="224" style="fill:#fff;stroke:none"/><g style="fill:#000;stroke:#000;stroke-width:5;stroke-linejoin:round;fill-rule:evenodd">${ks.map((k) => AREA[k]).join('')}</g></mask>`).join('');
  const L = (d: string, i: number, cls = '') => ln(logo(d), i, cls);
  const layer = (n: number, inner: string) => `<g mask="url(#sf-m${n})">${inner}</g>`;
  const [px, py] = at(512, 472).split(' ');
  // the pupil looks about inside the almond, so it is clipped to it
  const clip = `<clipPath id="sf-almond"><path d="${logo(M.almond)}"/></clipPath>`;
  return grad + masks + clip + '</defs>'
    + layer(0, ring(+f1(338 * K), 0, '', 0, 9 * K) + ring(+f1(306 * K), 0.3, '', 0, 9 * K))
    + layer(1, L(M.tri[0], 0.8) + L(M.tri[1], 1.1) + L(M.arcs[0], 1.4) + L(M.arcs[1], 1.5))
    + layer(2, L(M.staff, 1.6))
    + layer(3, L(M.bar, 2))
    + layer(4, L(M.tail, 3) + L(M.curl, 3.1) + L(M.inner, 3.2) + L(M.tear, 3.3))
    + layer(5, L(M.brow, 2.4))
    + L(M.eye, 2.7)
    + `<g class="eye">${L(M.almond, 2.9, 'lid')}<g clip-path="url(#sf-almond)"><g class="look"><circle class="core pupil" cx="${px}" cy="${py}" r="${f1(46 * K)}"/>${ring(+f1(46 * K), 3, 'iris', +px, +py)}</g></g></g>`;
}

// Quantum: the vector equilibrium, Fuller's name for the cuboctahedron, seen flat down one of its axes: the hexagon
// of its middle, the triangle on top and the one behind it, the faces between, and every corner the same distance
// from the centre, which the dotted spokes show. It is drawn as the solid it is: the front triangle and its faces
// pass over the back ones with a small gap, and the spokes sit behind everything, stopping short of every line and
// corner. Lines that meet at a corner still meet there. It draws itself in and then holds still.
function equilibrium(): string {
  const R = 92, r = R / Math.sqrt(3), H = (k: number) => P(60 * k, R), I = (k: number) => P(30 + 60 * k, r);
  const hex = Array.from({ length: 6 }, (_, k) => `${k ? 'L' : 'M'}${H(k)}`).join(' ') + ' Z';
  const face = (k: number) => `M${H(k)} L${I(k)} L${H(k + 1)}`;
  const front = [hex, `M${I(0)} L${I(2)} L${I(4)} Z`, face(0), face(2), face(4)];
  const back = [`M${I(1)} L${I(3)} L${I(5)} Z`, face(1), face(3), face(5)];
  const corners = Array.from({ length: 6 }, (_, k) => [H(k), I(k)]).flat();
  const disc = (at: string, rad: number, fill: string) => { const [x, y] = at.split(' '); return `<circle cx="${x}" cy="${y}" r="${rad}" style="fill:${fill};stroke:none"/>`; };
  const cut = (ds: string[]) => `<g style="fill:none;stroke:#000;stroke-width:3.8;stroke-linejoin:round">${ds.map((d) => `<path d="${d}"/>`).join('')}</g>`;
  const mask = (id: string, inner: string) => `<mask id="${id}" maskUnits="userSpaceOnUse" x="-112" y="-112" width="224" height="224"><rect x="-112" y="-112" width="224" height="224" style="fill:#fff;stroke:none"/>${inner}</mask>`;
  const defs = '<defs>'
    // the spokes stop short of every line and every corner
    + mask('sf-q0', cut([...front, ...back]) + corners.map((c) => disc(c, 4.6, '#000')).join('') + disc('0 0', 5.6, '#000'))
    // the back lines pass under the front ones, but still reach the corners they share
    + mask('sf-q1', cut(front) + corners.map((c) => disc(c, 3.2, '#fff')).join(''))
    + '</defs>';
  let spokes = '';
  for (let k = 0; k < 6; k++) spokes += `<path class="dots" d="M0 0 L${H(k)} M0 0 L${I(k)}" style="--i:${(0.6 + k * 0.12).toFixed(2)}"/>`;
  const behind = ln(back[0], 1.6, 'back') + [1, 3, 5].map((k) => ln(face(k), 2 + k * 0.2, 'back')).join('');
  const before = ln(hex, 0) + ln(front[1], 1.2) + [0, 2, 4].map((k) => ln(face(k), 2 + k * 0.2)).join('');
  // the twelve corners and the centre, lit once the lines are in
  const dot = (at: string, rad: number, i: number) => { const [x, y] = at.split(' '); return `<circle class="core node" cx="${x}" cy="${y}" r="${rad}" style="--i:${i.toFixed(2)}"/>`; };
  let dots = '';
  for (let k = 0; k < 6; k++) dots += dot(H(k), 2.4, 3 + k * 0.08) + dot(I(k), 2, 3.1 + k * 0.08);
  return defs + `<g mask="url(#sf-q0)">${spokes}</g><g mask="url(#sf-q1)">${behind}</g>` + before + dots + '<circle class="core node mid" r="3.6" style="--i:3.6"/>';
}

/** The emblem as an SVG element with the given class. */
export function soonFig(id: SoonId, cls: string): string {
  const label = { kabbalah: 'The Tree of Life, in gold, between two pillars under an arch', mysticism: 'The Eye of Horus in the triangle, on the staff, within the circle', quantum: 'The vector equilibrium' }[id];
  const inner = id === 'kabbalah' ? tree() : id === 'mysticism' ? mystic() : equilibrium();
  return `<svg class="${cls} sf-${id}" viewBox="-104 -104 208 208" role="img" aria-label="${label}">${inner}</svg>`;
}
