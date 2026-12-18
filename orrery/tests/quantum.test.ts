import { describe, it, expect } from 'vitest';
import { VE, VE_EDGES, STARS, SUB, SMALL, SPHERES, SPHERE_R, FLOWER, FRUIT, METATRON, HEXAGRAM, TREE, DAATH, A, RING1, onMatrix, flat, veTriangle, dot, len, sub, mix, key3, type V3 } from '../src/quantum/geometry';
import { STAGES, PARTS } from '../src/quantum/content';
import { PATHS } from '../src/cards';

const close = (a: number, b: number) => Math.abs(a - b) < 1e-9;
const onLattice = (p: V3) => p.every((v) => close(v, Math.round(v))) && Math.round(p[0] + p[1] + p[2]) % 2 === 0;

// The explorer's geometry must be the real thing: one lattice, exact lengths, and every 2D figure on the 3D matrix's points.
describe('quantum geometry', () => {
  it('the vector equilibrium: 12 vectors, 24 edges, each edge as long as the radius', () => {
    expect(VE).toHaveLength(12);
    expect(VE_EDGES).toHaveLength(24);
    for (const v of VE) expect(close(len(v), Math.SQRT2)).toBe(true);
    for (const [a, b] of VE_EDGES) expect(close(len(sub(a, b)), Math.SQRT2)).toBe(true);
  });
  it('every point lies on the face-centred cubic lattice', () => {
    for (const s of STARS) for (const p of [...s.U, ...s.D]) expect(onLattice(p)).toBe(true);
    for (const e of SUB) { expect(onLattice(e.a)).toBe(true); expect(onLattice(e.b)).toBe(true); }
  });
  it('the gold tetrahedra point out, rise from the triangles, and hold each triangle as their middle triangle', () => {
    for (const s of STARS) {
      expect(s.U[0]).toEqual(s.o.map((x) => 2 * x));
      const base = s.U.slice(1), mids = [mix(base[0], base[1], .5), mix(base[0], base[2], .5), mix(base[1], base[2], .5)].map(key3).sort();
      expect(mids).toEqual(veTriangle(s.o).map(key3).sort());
      for (const p of base) expect(close(dot(p, s.o), 2)).toBe(true); // in the triangle's plane
    }
  });
  it('the violet tetrahedra all meet at the singularity', () => {
    for (const s of STARS) expect(s.D[0].map(Math.abs)).toEqual([0, 0, 0]);
  });
  it('counts 64 small tetrahedra, and the 8 at the core are the vector equilibrium', () => {
    expect(SMALL).toHaveLength(64);
    const core = SMALL.filter((s) => s.core);
    expect(core).toHaveLength(8);
    for (const c of core) for (const m of c.M) expect(VE.some((v) => key3(v) === key3(m))).toBe(true);
  });
  it('13 spheres that touch: centre to each of the 12 is twice the radius', () => {
    expect(SPHERES).toHaveLength(13);
    for (const p of SPHERES.slice(1)) expect(close(len(p), 2 * SPHERE_R)).toBe(true);
  });
  it('seen from above, every circle, line end and sephirah sits on a point of the matrix', () => {
    for (const s of SPHERES) expect(onMatrix(flat(s))).toBe(true);
    for (const f of FLOWER) expect(onMatrix(f.c)).toBe(true);
    for (const c of FRUIT) expect(onMatrix(c)).toBe(true);
    for (const [a, b] of METATRON) { expect(onMatrix(a)).toBe(true); expect(onMatrix(b)).toBe(true); }
    for (const t of HEXAGRAM) for (const p of t) expect(onMatrix(p)).toBe(true);
    for (const p of [...TREE, DAATH]) expect(onMatrix(p)).toBe(true);
  });
  it('the Flower has 19 circles, 13 of them the spheres’ shadows, each through its neighbours’ centres', () => {
    expect(FLOWER).toHaveLength(19);
    expect(FLOWER.filter((f) => f.sphere)).toHaveLength(13);
    for (const p of RING1) expect(close(Math.hypot(...p), A)).toBe(true);
  });
  it('Metatron’s Cube joins 13 centres with 78 lines', () => {
    expect(FRUIT).toHaveLength(13);
    expect(METATRON).toHaveLength(78);
  });
  it('the Tree sits on the Flower: Tiphareth at the centre, every sphere a circle centre', () => {
    expect(TREE).toHaveLength(10);
    expect(TREE[5]).toEqual([0, 0]);
    for (const p of TREE) expect(FLOWER.some((f) => Math.hypot(f.c[0] - p[0], f.c[1] - p[1]) < 1e-6)).toBe(true);
    expect(TREE[1][0]).toBeGreaterThan(0); // Chokmah on the right, as the Arcana Tree draws it
    expect(PATHS).toHaveLength(22);
  });
});

describe('quantum content', () => {
  it('has eight stages, each with all four layers written', () => {
    expect(STAGES).toHaveLength(8);
    for (const s of STAGES) for (const tab of ['geometry', 'physics', 'traditions', 'symbols'] as const) expect(s.deeper[tab].length).toBeGreaterThan(0);
  });
  it('writes a card for every kind of part the scene can pick', () => {
    for (const s of STAGES) for (const k of s.parts) expect(PARTS[k], k).toBeDefined();
  });
  it('links only to pages that exist', () => {
    const ok = /^(kabbalah|alchemy|astrology|library|astronomy)\.html(#.*)?$|^quantum\/black-whole\.html#s=\d+$|^quantum\/singularity\.html$/;
    for (const s of STAGES) for (const tab of Object.values(s.deeper)) for (const b of tab) for (const l of b.links ?? []) expect(l.href, l.href).toMatch(ok);
    for (const p of Object.values(PARTS)) for (const l of p.links ?? []) expect(l.href, l.href).toMatch(ok);
  });
});
