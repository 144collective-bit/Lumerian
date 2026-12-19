import { describe, expect, it } from 'vitest';
import { stone } from '../src/stone';
import { jitterbug, foldAt, alchemyStage, STAGES, STILL_T } from '../src/doorScenes';
import { WORK_ARTICLES } from '../src/guide/alchemy';

describe('the squared circle', () => {
  const R = 90, s = stone(0, 0, R);
  it('stands the square on the triangle’s base and fits the inner circle in the square', () => {
    const nums = (d: string) => [...d.matchAll(/-?\d+(?:\.\d+)?/g)].map(Number);
    const tri = nums(s.tri), sq = nums(s.square);
    expect(tri[1]).toBeCloseTo(-R, 1);                     // apex on the outer circle
    expect(Math.hypot(tri[2], tri[3])).toBeCloseTo(R, 1);   // base corners on it too
    expect(sq[5]).toBeCloseTo(tri[3], 1);                   // square’s foot on the triangle’s base
    const side = sq[2] - sq[0];
    expect(s.core.r).toBeCloseTo(side / 2, 1);
    // the square’s top corners touch the triangle’s sides: at height y the triangle is (y + R) / √3 wide each way
    expect(sq[2]).toBeCloseTo((sq[1] + R) / Math.sqrt(3), 1);
  });
  it('draws each circle as two half arcs, so neither is empty', () => {
    for (const d of [s.outer, s.inner]) expect(d.match(/A/g)).toHaveLength(2);
  });
});

describe('the jitterbug', () => {
  const corners = (phi: number) => jitterbug(phi).flat();
  const distinct = (phi: number) => { const out: number[][] = []; for (const p of corners(phi)) if (!out.some((q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) < 1e-6)) out.push(p); return out; };
  it('opens as the vector equilibrium: twelve corners, each as far from the centre as from its neighbours', () => {
    const vs = distinct(0);
    expect(vs).toHaveLength(12);
    for (const v of vs) expect(Math.hypot(...v)).toBeCloseTo(Math.SQRT2, 9);
  });
  it('keeps every corner joined to a neighbour’s all the way down', () => {
    for (const phi of [0.1, 0.4, 0.7, 0.95]) {
      const tris = jitterbug(phi);
      tris.forEach((tri, i) => tri.forEach((p) => {
        const joined = tris.some((other, j) => j !== i && other.some((q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) < 1e-9));
        expect(joined).toBe(true);
      }));
      for (const tri of tris) expect(Math.hypot(tri[0][0] - tri[1][0], tri[0][1] - tri[1][1], tri[0][2] - tri[1][2])).toBeCloseTo(Math.SQRT2, 9);  // the triangles stay rigid
    }
  });
  it('closes into the octahedron at 60°', () => {
    const vs = distinct(Math.PI / 3);
    expect(vs).toHaveLength(6);
    for (const v of vs) expect(Math.hypot(...v)).toBeCloseTo(1, 9);
  });
  it('holds open, folds, holds shut and opens again', () => {
    expect(foldAt(0)).toBe(0);
    expect(foldAt(8)).toBeCloseTo(Math.PI / 3, 9);
    expect(foldAt(5)).toBeGreaterThan(0);
  });
});

describe('the four stages of the Work', () => {
  it('names them in order and blends one into the next', () => {
    expect(STAGES.map((s) => s.name)).toEqual(['Nigredo', 'Albedo', 'Citrinitas', 'Rubedo']);
    for (let t = 0; t < 60; t += 0.7) { const { w } = alchemyStage(t); expect(w.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 9); }
    expect(alchemyStage(1).i).toBe(0);
    expect(alchemyStage(STILL_T).i).toBe(3);   // at rest it stands finished, in the red
  });
});

describe('the card on each stage (Alchemy page)', () => {
  it('has a guide article for every stage, with a first paragraph to show', () => {
    for (const st of STAGES) {
      const a = WORK_ARTICLES.find((x) => x.id === st.name.toLowerCase());
      expect(a, st.name).toBeTruthy();
      expect(a!.title.toLowerCase()).toContain(st.line);
      expect(a!.body[0]?.p?.[0]?.length ?? 0).toBeGreaterThan(80);
    }
  });
});

describe('the four stage doors', async () => {
  const { STAGE_GUIDES } = await import('../src/guide/alchemy-stages');
  const { DECK } = await import('../src/correspondences');
  it('opens the four stages in order, each with the guide’s own article', () => {
    expect(STAGE_GUIDES.map((s) => s.id)).toEqual(['nigredo', 'albedo', 'citrinitas', 'rubedo']);
    STAGE_GUIDES.forEach((s, i) => { expect(s.name).toBe(STAGES[i].name); expect(WORK_ARTICLES.some((a) => a.id === s.id)).toBe(true); });
  });
  it('writes each stage out in full', () => {
    for (const s of STAGE_GUIDES) {
      expect(s.body.length).toBeGreaterThanOrEqual(4);
      for (const list of [s.operations, s.images, s.signs, s.practices, s.traps, s.cards, s.prompts]) expect(list.length).toBeGreaterThanOrEqual(4);
      expect(s.facts.length).toBe(8);
    }
  });
  it('names only cards that are in the deck', () => {
    for (const s of STAGE_GUIDES) for (const [slug] of s.cards) expect(DECK.some((c) => c.slug === slug), slug).toBe(true);
  });
});

describe('the journey through each stage', async () => {
  const { STAGE_GUIDES } = await import('../src/guide/alchemy-stages');
  const { EMBLEMS, OPERATIONS, opKey } = await import('../src/deck/emblems');
  it('has a working scene for every operation of every stage', () => {
    for (const s of STAGE_GUIDES) for (const [name] of s.operations) expect(OPERATIONS[opKey(name)], name).toMatch(/^<svg class="emb/);
  });
  it('draws all six images of every stage', () => {
    expect(Object.keys(EMBLEMS)).toHaveLength(24);
    for (const s of STAGE_GUIDES) expect(s.images).toHaveLength(6);
  });
});
