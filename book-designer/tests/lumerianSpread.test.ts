import { describe, expect, it } from 'vitest';
import { chipW, linesOf, planetHomes, tarotSpreadBook, type CardAssets, type CardInfo, type CardKey } from '../src/lumerian/tarotSpread';
import type { DesignPage } from '../src/model/types';
import captured from '../content/lumerian/tarot/major-04/info.json';
import pictureKey from '../content/lumerian/tarot/major-04/key.json';
import empressInfo from '../content/lumerian/tarot/major-03/info.json';
import empressKey from '../content/lumerian/tarot/major-03/key.json';
import hierophantInfo from '../content/lumerian/tarot/major-05/info.json';
import hierophantKey from '../content/lumerian/tarot/major-05/key.json';

const info = captured as unknown as CardInfo;
const roles = ['scene', 'card', 'constellation', 'dial', 'tree', 'sig-element', 'sig-sign', 'sig-mode', 'sig-sun', 'sig-mars'];
const assets: CardAssets = Object.fromEntries(roles.map((r) => [r, { id: `lum-major-04-${r}`, name: r, type: 'image/png', w: 1000, h: 1000 }]));

describe('Lumerian tarot spread', () => {
  const book = tarotSpreadBook([{ info, assets, key: pictureKey }]);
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

  it('puts the card where its scene was painted, with a numbered marker on each symbol in the key', () => {
    const card = hero.elements.find((e) => e.type === 'image' && e.assetId === 'lum-major-04-card')!;
    expect(card).toMatchObject(info.cardBox!);
    const numbers = hero.elements.filter((e) => e.type === 'text' && e.styleId === 'lum-num');
    expect(numbers).toHaveLength(pictureKey.marks.length * 2); // once on the card, once in the key
    for (const m of hero.elements.filter((e) => e.name?.startsWith('Marker ') && e.type === 'shape').slice(0, pictureKey.marks.length)) {
      expect(m.x).toBeGreaterThanOrEqual(card.x - 3);
      expect(m.x + m.w).toBeLessThanOrEqual(card.x + card.w + 3);
    }
  });

  it('explains the card under it: what it means, then love, work and spirit', () => {
    const text = hero.elements.flatMap((e) => (e.type === 'text' ? [e.html] : [])).join(' ');
    for (const s of ['Reading the picture', 'What it means', 'He is four', 'Love', 'Work', 'Spirit', 'Self-government']) expect(text).toContain(s);
  });

  it('keeps the card page clear of the spine and the trim', () => {
    for (const e of hero.elements) {
      // the scene, the sky picture in the corner and the feathered title shade may run wide: they have no edge to cut
      if (['Scene (both pages)', 'Constellation', 'Planet', 'Title shade'].includes(e.name ?? '')) continue;
      expect(e.x + e.w).toBeLessThanOrEqual(210 - 20);
      expect(e.y + e.h).toBeLessThanOrEqual(297 - 8);
    }
  });

  it('estimates lines and chip widths sensibly', () => {
    expect(linesOf('short', 50, 8)).toBe(1);
    expect(linesOf('word '.repeat(60), 50, 8)).toBeGreaterThan(3);
    expect(chipW('lack of discipline')).toBeGreaterThan(chipW('order'));
  });
});

const assetsFor = (slug: string, roles: string[]): CardAssets =>
  Object.fromEntries([...roles, 'scene', 'card', 'dial', 'tree', 'shade', 'sig-element', 'sig-sign', 'sig-mode'].map((r) => [r, { id: `lum-${slug}-${r}`, name: r, type: 'image/png', w: 1000, h: 1000 }]));
const three = [
  { info: empressInfo as unknown as CardInfo, assets: assetsFor('major-03', ['planet', 'sig-taurus', 'sig-libra', 'sig-pisces']), key: empressKey as CardKey },
  { info, assets: assetsFor('major-04', ['constellation', 'sig-sun', 'sig-mars']), key: pictureKey as CardKey },
  { info: hierophantInfo as unknown as CardInfo, assets: assetsFor('major-05', ['constellation', 'sig-moon', 'sig-venus']), key: hierophantKey as CardKey },
];

describe('Lumerian tarot: several cards', () => {
  const book = tarotSpreadBook(three);
  const pages = book.pages as DesignPage[];
  const textOf = (p: DesignPage) => p.elements.flatMap((e) => (e.type === 'text' ? [e.html] : [])).join(' ');

  it('gives each card its own spread, card on the left, reading on the right', () => {
    expect(pages).toHaveLength(7);
    expect(pages.slice(1).map((p) => p.name)).toEqual([
      'The Empress · card', 'The Empress · reading', 'The Emperor · card', 'The Emperor · reading', 'The Hierophant · card', 'The Hierophant · reading',
    ]);
  });

  it('keeps every card inside its pages', () => {
    for (const [i, p] of pages.slice(1).entries()) for (const e of p.elements) {
      if (['Scene (both pages)', 'Constellation', 'Planet', 'Title shade'].includes(e.name ?? '')) continue;
      expect(e.x, `${p.name}: ${e.name}`).toBeGreaterThanOrEqual(i % 2 ? 14 : 0);
      expect(e.x + e.w, `${p.name}: ${e.name}`).toBeLessThanOrEqual(i % 2 ? 200 : 190);
      expect(e.y + e.h, `${p.name}: ${e.name}`).toBeLessThanOrEqual(289);
    }
  });

  it('shows a planet card its planet, and the signs it rules on the wheel, never where it is today', () => {
    const [hero, reading] = [pages[1], pages[2]];
    expect(hero.elements.some((e) => e.name === 'Planet')).toBe(true);
    expect(hero.elements.some((e) => e.name === 'Constellation')).toBe(false);
    const text = textOf(reading);
    expect(text).toContain('Venus rules <strong>Taurus</strong> and <strong>Libra</strong>, and is exalted in <strong>Pisces</strong>.');
    expect(text).toContain('Signs it rules or is exalted in');
    expect(text).not.toContain('today');
    for (const z of ['taurus', 'libra', 'pisces']) expect(reading.elements.some((e) => e.type === 'image' && e.assetId === `lum-major-03-sig-${z}`)).toBe(true);
  });

  it('keys each card with its own markers', () => {
    for (const [i, key] of [empressKey, pictureKey, hierophantKey].entries()) {
      const hero = pages[1 + i * 2];
      expect(hero.elements.filter((e) => e.type === 'text' && e.styleId === 'lum-num')).toHaveLength(key.marks.length * 2);
      expect(textOf(hero)).toContain(key.marks[0].name);
    }
  });

  // The lock: every element's name and box, to a tenth of a millimetre. A change to the layout shows up here;
  // if it was meant, run `npx vitest -u` and commit the new snapshot with it.
  it('keeps the locked layout', () => {
    const r = (n: number) => Math.round(n * 10) / 10;
    const layout = pages.map((p) => ({ page: p.name, elements: p.elements.map((e) => `${e.type} ${e.name ?? ''} @ ${r(e.x)},${r(e.y)} ${r(e.w)}×${r(e.h)}`) }));
    expect(layout).toMatchSnapshot();
  });
});

describe('planetHomes', () => {
  it('reads the signs a planet rules and is exalted in from the connections', () => {
    expect(planetHomes([{ title: 'Taurus Ruler: Venus' }, { title: 'Libra Ruler: Venus' }, { title: 'Pisces Exalts Venus' }])).toEqual({
      html: 'Venus rules <strong>Taurus</strong> and <strong>Libra</strong>, and is exalted in <strong>Pisces</strong>.',
      key: 'Signs it rules or is exalted in',
    });
    expect(planetHomes([{ title: 'Moon Exalted in Taurus' }])).toBeNull();
    expect(planetHomes([{ title: 'Leo Ruler: Sun' }])?.key).toBe('Signs it rules');
  });
});
