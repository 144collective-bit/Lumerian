import { describe, expect, it } from 'vitest';
import { chipW, linesOf, tarotSpreadBook, type CardAssets, type CardInfo } from '../src/lumerian/tarotSpread';
import type { DesignPage } from '../src/model/types';
import captured from '../content/lumerian/tarot/major-04/info.json';

const info = captured as unknown as CardInfo;
const roles = ['scene', 'card', 'constellation', 'dial', 'tree', 'sig-element', 'sig-sign', 'sig-mode', 'sig-sun', 'sig-mars'];
const assets: CardAssets = Object.fromEntries(roles.map((r) => [r, { id: `lum-major-04-${r}`, name: r, type: 'image/png', w: 1000, h: 1000 }]));

describe('Lumerian tarot spread', () => {
  const book = tarotSpreadBook([{ info, assets }]);
  const [opener, hero, reading] = book.pages as DesignPage[];

  it('puts the card on a left page and its reading on the facing right page', () => {
    expect(book.pages).toHaveLength(3);
    expect(opener.role).toBe('half-title');
    expect(hero.name).toContain('The Emperor');
    expect(reading.name).toContain('reading');
  });

  it('runs the scene under both pages, from bleed to bleed', () => {
    const scene = hero.elements.find((e) => e.type === 'image' && e.assetId === 'lum-major-04-scene')!;
    expect(scene).toMatchObject({ x: -3, y: -3, w: 426, h: 303 });
  });

  it('only uses pictures the book carries, and every style it names', () => {
    for (const p of [hero, reading]) for (const e of p.elements) {
      if (e.type === 'image') expect(book.assets[e.assetId!]).toBeDefined();
      if (e.type === 'text') expect(book.styles[e.styleId]).toBeDefined();
    }
  });

  it('prints the reversed meaning, the connections and the attribution, but not the day’s planets', () => {
    const text = reading.elements.flatMap((e) => (e.type === 'text' ? [e.html] : [])).join(' ');
    expect(text).toContain('Rigidity');
    expect(text).toContain('Mars');
    expect(text).toContain('Golden Dawn');
    expect(text).toContain('March 21 to April 19');
    expect(text).not.toContain('right now');
  });

  it('keeps the reading inside the right page, clear of the spine and the trim', () => {
    for (const e of reading.elements) {
      expect(e.x).toBeGreaterThanOrEqual(14);
      expect(e.x + e.w).toBeLessThanOrEqual(210 - 10);
      expect(e.y + e.h).toBeLessThanOrEqual(297 - 10);
    }
  });

  it('estimates lines and chip widths sensibly', () => {
    expect(linesOf('short', 50, 8)).toBe(1);
    expect(linesOf('word '.repeat(60), 50, 8)).toBeGreaterThan(3);
    expect(chipW('lack of discipline')).toBeGreaterThan(chipW('order'));
  });
});
