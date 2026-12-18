import { describe, it, expect } from 'vitest';
import { SPHERES } from '../src/kabbalah/spheres';
import { PATH_TEXTS } from '../src/kabbalah/paths';
import { WORLDS, PILLARS, VEILS } from '../src/kabbalah/frame';
import { SEPHIROTH, PATHS, cardInfo } from '../src/cards';
import { SIGNS } from '../src/correspondences';

// The Kabbalah page's writing has to agree with the Tree the rest of Lumerian uses (src/cards.ts).
describe('Kabbalah writing', () => {
  it('has the ten spheres in order, named as the Tree names them', () => {
    expect(SPHERES.map((s) => [s.n, s.name, s.meaning])).toEqual(SEPHIROTH.map((s) => [s.n, s.name, s.meaning]));
  });
  it('has the twenty-two paths in order, one per Hebrew letter as the Tree gives them', () => {
    expect(PATH_TEXTS.map((p) => [p.n, p.letter])).toEqual(PATHS.map((p, n) => [n, p.letter]));
    expect(new Set(PATH_TEXTS.map((p) => p.he)).size).toBe(22);
  });
  it('gives each sign the path its letter belongs to', () => {
    for (const s of SIGNS) {
      const p = PATH_TEXTS.find((x) => x.letter === s.letter)!;
      const i = cardInfo(`major-${String(p.n).padStart(2, '0')}`);
      expect(i.kind).toBe('sign'); expect(SIGNS[i.sign!].name).toBe(s.name);
      expect(p.kind).toBe('single');
    }
  });
  it('sorts the letters into three mothers, seven doubles and twelve singles', () => {
    const count = (k: string) => PATH_TEXTS.filter((p) => p.kind === k).length;
    expect([count('mother'), count('double'), count('single')]).toEqual([3, 7, 12]);
    expect(PATH_TEXTS.reduce((a, p) => a + p.value, 0)).toBe(1495); // the sum of the 22 letters' values
  });
  it('gives every page its own address and some writing', () => {
    const ids = [...SPHERES.map((s) => s.id), ...PATH_TEXTS.map((p) => p.id), ...WORLDS, ...PILLARS, ...VEILS].map((x) => (typeof x === 'string' ? x : x.id));
    expect(new Set(ids).size).toBe(ids.length);
    for (const x of [...SPHERES, ...PATH_TEXTS, ...WORLDS, ...PILLARS, ...VEILS]) expect(x.body.join(' ').length).toBeGreaterThan(200);
    for (const x of [...SPHERES, ...PATH_TEXTS]) expect(x.ask).toMatch(/\?$/);
  });
});
