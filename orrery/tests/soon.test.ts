import { describe, it, expect } from 'vitest';
import { TREE_AT, TREE_PATHS, soonFig } from '../src/soon/figures';
import { SEPHIROTH, PATHS } from '../src/cards';

// The Kabbalah emblem (Home's door and its page) draws the same Tree as the Arcana sheet.
describe('Kabbalah emblem', () => {
  it('places the ten spheres where the Arcana Tree does', () => {
    expect(TREE_AT).toEqual(SEPHIROTH.map((s) => [s.x, s.y]));
  });
  it('draws the same twenty-two paths', () => {
    expect(TREE_PATHS).toEqual(PATHS.map((p) => [p.from, p.to]));
  });
});

// The Mysticism emblem: each layer is masked by the layers in front of it, so no line runs through another.
describe('the Mysticism emblem', () => {
  const svg = soonFig('mysticism', 'fig');
  it('defines every mask it uses, once each', () => {
    const used = [...svg.matchAll(/mask="url\(#([\w-]+)\)"/g)].map((m) => m[1]);
    const defined = [...svg.matchAll(/<mask id="([\w-]+)"/g)].map((m) => m[1]);
    expect(used.length).toBe(6);
    expect(new Set(defined).size).toBe(defined.length);
    for (const id of used) expect(defined).toContain(id);
  });
  it('keeps every point inside the box', () => {
    const nums = [...svg.replace(/<mask[\s\S]*?<\/mask>/g, '').matchAll(/ d="([^"]+)"/g)].flatMap((m) => m[1].match(/-?\d+(\.\d+)?/g)!.map(Number));
    expect(Math.max(...nums.map(Math.abs))).toBeLessThanOrEqual(104);
  });
});
