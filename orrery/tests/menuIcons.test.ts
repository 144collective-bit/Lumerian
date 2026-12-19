import { describe, it, expect } from 'vitest';
import { MENU_ICONS, menuIcon, type MenuIconId } from '../src/menuIcons';
import { soonFig } from '../src/soon/figures';

describe('menu emblems', () => {
  const ids = Object.keys(MENU_ICONS) as MenuIconId[];
  it('draws every place in the menu', () => expect([...ids].sort()).toEqual(['alchemy', 'astrology', 'astronomy', 'home', 'kabbalah', 'library', 'mysticism', 'quantum', 'sky', 'tarot']));
  it('each is a small square SVG drawn in the tile’s colour, with no NaN', () => {
    for (const id of ids) {
      const s = menuIcon(id);
      expect(s).toMatch(/^<svg viewBox="0 0 24 24" aria-hidden="true"/);
      expect(s).toContain('currentColor');
      expect(s).not.toMatch(/NaN|undefined/);
    }
  });
  it('the Tree has its ten spheres and the equilibrium its twelve corners and centre', () => {
    expect(menuIcon('kabbalah').match(/<circle/g)).toHaveLength(10);
    expect(menuIcon('quantum').match(/<circle/g)).toHaveLength(13);
  });
  it('mask ids are unique, and never shared with the emblems on Home’s doors', () => {
    const all = [...ids.map(menuIcon), ...(['kabbalah', 'mysticism', 'quantum'] as const).map((id) => soonFig(id, 'x'))].join('');
    const defs = [...all.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]);
    expect(new Set(defs).size).toBe(defs.length);
    for (const [, ref] of all.matchAll(/url\(#([^)]+)\)/g)) expect(defs).toContain(ref);
  });
});
