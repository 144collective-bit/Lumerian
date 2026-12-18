// The geometry of the Quantum explorer, all on one lattice: the face-centred cubic lattice (points whose coordinates
// are integers with an even sum). Nothing here draws; scene.ts draws it and tests/quantum.test.ts checks it.
//
//   The vector equilibrium (cuboctahedron): the 12 permutations of (±1, ±1, 0). Radius √2, edge √2.
//   In each of the 8 octants o = (±1, ±1, ±1), a star tetrahedron centred on o:
//     U, the gold one, points out: o + (o, …) with its apex at 2o. Its base lies in the plane of the vector
//        equilibrium's triangle in that octant, and has that triangle as its middle triangle.
//     D, the violet one, points in: o − (o, …) with its apex at the singularity.
//   Each star is an octahedron (vertices o ± the unit axes) with a small tetrahedron on each of its 8 faces: 64 in all.
//   The 8 small tetrahedra that meet at the centre are exactly the vector equilibrium cut into its 8 corner pieces.
//   Seen straight down (1, 1, 1), every one of these points falls on a flat triangular lattice of spacing √(2/3), and
//   the Flower of Life, the Fruit of Life, Metatron's Cube and the Tree of Life are drawn on that lattice.

export type V3 = [number, number, number];
export type V2 = [number, number];

export const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
export const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const len = (a: V3) => Math.hypot(a[0], a[1], a[2]);
export const mix = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
export const unit = (a: V3) => mul(a, 1 / len(a));
const d2 = (a: V3, b: V3) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;
export const key3 = (p: V3) => p.map((v) => Math.round(v * 1000)).join(',');
const edgeKey = (a: V3, b: V3) => [key3(a), key3(b)].sort().join('|');

/** Turns v about axis by th (Rodrigues). */
export function turn(v: V3, axis: V3, th: number): V3 {
  const n = unit(axis), c = Math.cos(th), s = Math.sin(th), d = dot(n, v), x = cross(n, v);
  return [0, 1, 2].map((i) => v[i] * c + x[i] * s + n[i] * d * (1 - c)) as V3;
}

// ---- the vector equilibrium ----
export const ORIGIN: V3 = [0, 0, 0];
export const VE: V3[] = [];
for (const a of [-1, 1]) for (const b of [-1, 1]) VE.push([a, b, 0], [a, 0, b], [0, a, b]);
export const VE_EDGES: [V3, V3][] = [];
for (let i = 0; i < 12; i++) for (let j = i + 1; j < 12; j++) if (Math.abs(d2(VE[i], VE[j]) - 2) < 1e-9) VE_EDGES.push([VE[i], VE[j]]);
export const OCTANTS: V3[] = [];
for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) OCTANTS.push([x, y, z]);
/** the triangle of the vector equilibrium in octant o, and its centre */
export const veTriangle = (o: V3) => VE.filter((v) => Math.abs(dot(v, o) - 2) < 1e-9);
/** the square faces: one on each axis, centred at ±1 along it */
export const SQUARES: V3[] = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
export const veSquare = (c: V3) => VE.filter((v) => Math.abs(dot(v, c) - 1) < 1e-9);

// ---- the star tetrahedra ----
export const TET_PAIRS: [number, number][] = [[0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [2, 3]];
const tri = ([x, y, z]: V3): V3[] => [[x, y, z], [x, -y, -z], [-x, y, -z], [-x, -y, z]];
export interface Star { o: V3; U: V3[]; D: V3[] }
/** U[0] is the gold apex (2o); D[0] is the violet apex (the singularity). */
export const STARS: Star[] = OCTANTS.map((o) => ({ o, U: tri(o).map((t) => add(o, t)), D: tri(o).map((t) => sub(o, t)) }));

// ---- the octahedra and the 64 small tetrahedra ----
export interface SubEdge { a: V3; b: V3; d: number; core: boolean; t: number }
const isVE = (p: V3) => VE.some((v) => key3(v) === key3(p));
export const SUB: SubEdge[] = [];
{
  const seen = new Set<string>();
  for (const s of STARS) {
    const ov = SQUARES.map((e) => add(s.o, e));
    for (let i = 0; i < 6; i++) for (let j = i + 1; j < 6; j++) {
      if (Math.abs(d2(ov[i], ov[j]) - 2) > 1e-9) continue;
      const k = edgeKey(ov[i], ov[j]); if (seen.has(k)) continue; seen.add(k);
      SUB.push({ a: ov[i], b: ov[j], d: len(mix(ov[i], ov[j], .5)), core: isVE(ov[i]) && isVE(ov[j]), t: 0 });
    }
  }
  // the order they are drawn in: from the centre outward, 0…1
  const ds = SUB.filter((e) => !e.core).map((e) => e.d), lo = Math.min(...ds), hi = Math.max(...ds);
  for (const e of SUB) e.t = e.core ? -1 : ((e.d - lo) / (hi - lo)) * .92;
}
export interface Small { P: V3; M: V3[]; gold: boolean; core: boolean; star: number; c: V3; t: number }
/** Each corner of each U and D, cut off by the midpoints of its three edges. */
export const SMALL: Small[] = [];
STARS.forEach((s, si) => {
  for (const [T4, gold] of [[s.U, true], [s.D, false]] as [V3[], boolean][]) for (let c = 0; c < 4; c++) {
    const P = T4[c], M = [0, 1, 2, 3].filter((i) => i !== c).map((i) => mix(P, T4[i], .5));
    const ts = [[M[0], M[1]], [M[0], M[2]], [M[1], M[2]]].map(([a, b]) => SUB.find((e) => edgeKey(e.a, e.b) === edgeKey(a, b))?.t ?? -1);
    SMALL.push({ P, M, gold, core: !gold && c === 0, star: si, c: mul(add(add(P, M[0]), add(M[1], M[2])), .25), t: Math.max(...ts) });
  }
});

/** The 13 spheres: one at the centre and one at each point of the vector equilibrium, each touching its neighbours. */
export const SPHERE_R = Math.SQRT1_2;
export const SPHERES: V3[] = [ORIGIN, ...VE];
/** The sphere through the 8 gold points. */
export const BOUNDARY_R = 2 * Math.sqrt(3);

// ---- looking straight down (1, 1, 1) ----
export const AXIS = unit([1, 1, 1]);
/** up on the flat view: the shadow of (1, 1, 0); right: up × axis. With the axis towards the viewer this is a right-handed frame. */
export const FLAT_UP = unit(sub([1, 1, 0], mul(AXIS, dot([1, 1, 0], AXIS))));
export const FLAT_RIGHT = cross(FLAT_UP, AXIS);
export const flat = (p: V3): V2 => [dot(p, FLAT_RIGHT), dot(p, FLAT_UP)];
export const A = Math.sqrt(2 / 3);
const ang = (p: V2) => Math.atan2(p[1], p[0]);
export const RING1: V2[] = ([[1, 1, 0], [1, 0, 1], [0, 1, 1], [-1, -1, 0], [-1, 0, -1], [0, -1, -1]] as V3[]).map(flat).sort((a, b) => ang(a) - ang(b));
export const lat = (i: number, j: number): V2 => [RING1[0][0] * i + RING1[1][0] * j, RING1[0][1] * i + RING1[1][1] * j];
export const same2 = (a: V2, b: V2) => Math.hypot(a[0] - b[0], a[1] - b[1]) < 1e-6;

/** Every point of the matrix (vector equilibrium, both tetrahedra of every star, the octahedra), seen from above. */
export const MATRIX_POINTS: V3[] = (() => {
  const m = new Map<string, V3>();
  for (const p of [...VE, ...STARS.flatMap((s) => [...s.U, ...s.D]), ...SUB.flatMap((e) => [e.a, e.b])]) m.set(key3(p), p);
  return [...m.values()];
})();
export const MATRIX_2D: V2[] = (() => {
  const out: V2[] = [];
  for (const p of MATRIX_POINTS) { const q = flat(p); if (!out.some((x) => same2(x, q))) out.push(q); }
  return out;
})();
export const onMatrix = (q: V2) => MATRIX_2D.some((x) => same2(x, q));

/** The Flower of Life: 19 circles of radius A on the lattice, out to the second ring. `sphere`: one of the 13 spheres' shadows. */
export interface Circle { c: V2; ring: number; sphere: boolean }
const SPHERES_2D = SPHERES.map(flat);
export const FLOWER: Circle[] = [];
for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) if (Math.abs(i + j) <= 2) {
  const c = lat(i, j); FLOWER.push({ c, ring: Math.max(Math.abs(i), Math.abs(j), Math.abs(i + j)), sphere: SPHERES_2D.some((q) => same2(q, c)) });
}
FLOWER.sort((a, b) => a.ring - b.ring || ang(a.c) - ang(b.c));
export const FLOWER_BOUND = 3 * A;
/** The Fruit of Life: 13 circles of radius A/2 at the centre, the first ring, and twice the first ring. */
export const FRUIT: V2[] = [[0, 0], ...RING1, ...RING1.map(([x, y]) => [2 * x, 2 * y] as V2)];
export const FRUIT_R = A / 2;
/** Metatron's Cube: every centre of the Fruit joined to every other, shortest first. */
export const METATRON: [V2, V2][] = [];
for (let i = 0; i < 13; i++) for (let j = i + 1; j < 13; j++) METATRON.push([FRUIT[i], FRUIT[j]]);
METATRON.sort((a, b) => Math.hypot(...a[0]) + Math.hypot(...a[1]) - Math.hypot(...b[0]) - Math.hypot(...b[1]));
/** The hexagram on the Fruit's outer six: the two big triangles. They are the shadows of (±2, 0, 0) and its kin. */
export const HEXAGRAM: V2[][] = [[0, 2, 4], [1, 3, 5]].map((ix) => ix.map((i) => [2 * RING1[i][0], 2 * RING1[i][1]] as V2));

/** The Tree of Life on the Flower: Tiphareth on the singularity, the pillars one step either side, all on lattice points.
 *  In the order of src/cards.ts SEPHIROTH: Kether, Chokmah, Binah, Chesed, Geburah, Tiphareth, Netzach, Hod, Yesod, Malkuth. */
const S3 = (A * Math.sqrt(3)) / 2;
export const TREE: V2[] = [[0, 2 * A], [S3, 1.5 * A], [-S3, 1.5 * A], [S3, .5 * A], [-S3, .5 * A], [0, 0], [S3, -.5 * A], [-S3, -.5 * A], [0, -A], [0, -2 * A]];
/** Daath, the hidden sphere, between the Supernals and the rest. */
export const DAATH: V2 = [0, A];
