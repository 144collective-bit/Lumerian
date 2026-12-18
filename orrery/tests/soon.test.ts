import { describe, it, expect } from 'vitest';
import { TREE_AT, TREE_PATHS } from '../src/soon/figures';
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
