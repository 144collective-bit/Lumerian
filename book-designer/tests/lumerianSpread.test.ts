import { describe, expect, it } from 'vitest';
import { applyEdits, linesOf, planetHomes, tarotSpreadBook, type CardAssets, type CardEdits, type CardInfo, type CardKey } from '../src/lumerian/tarotSpread';
import type { DesignPage } from '../src/model/types';
import captured from '../content/lumerian/tarot/major-04/info.json';
import pictureKey from '../content/lumerian/tarot/major-04/key.json';
import empressInfo from '../content/lumerian/tarot/major-03/info.json';
import empressKey from '../content/lumerian/tarot/major-03/key.json';
import hierophantInfo from '../content/lumerian/tarot/major-05/info.json';
import hierophantKey from '../content/lumerian/tarot/major-05/key.json';
import empressEdits from '../content/lumerian/tarot/major-03/edits.json';
import emperorEdits from '../content/lumerian/tarot/major-04/edits.json';
import hierophantEdits from '../content/lumerian/tarot/major-05/edits.json';
import loversInfo from '../content/lumerian/tarot/major-06/info.json';
import loversKey from '../content/lumerian/tarot/major-06/key.json';
import loversEdits from '../content/lumerian/tarot/major-06/edits.json';
import chariotInfo from '../content/lumerian/tarot/major-07/info.json';
import chariotKey from '../content/lumerian/tarot/major-07/key.json';
import chariotEdits from '../content/lumerian/tarot/major-07/edits.json';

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
    expect(text).toContain('21\u00a0March to 19\u00a0April');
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

  it('stands the card and its key level, with the same room on both sides of the card', () => {
    const card = hero.elements.find((e) => e.name === 'Card')!, key = hero.elements.find((e) => e.type === 'shape' && e.name === pictureKey.title)!, under = hero.elements.find((e) => e.type === 'shape' && e.name === 'What it means')!;
    expect([key.y, key.h]).toEqual([card.y, card.h]);
    expect(key.x - (card.x + card.w)).toBeCloseTo(card.x - under.x);
    expect(key.x + key.w).toBeCloseTo(under.x + under.w);
  });

  it('keeps the card page clear of the spine and the trim', () => {
    for (const e of hero.elements) {
      // the scene, the sky picture in the corner and the feathered glass behind the title may run wide: they have no edge to cut
      if (['Scene (both pages)', 'Constellation', 'Planet', 'Title glass'].includes(e.name ?? '')) continue;
      expect(e.x + e.w).toBeLessThanOrEqual(210 - 20);
      expect(e.y + e.h).toBeLessThanOrEqual(297 - 8);
    }
  });

  it('estimates lines sensibly', () => {
    expect(linesOf('short', 50, 8)).toBe(1);
    expect(linesOf('word '.repeat(60), 50, 8)).toBeGreaterThan(3);
  });
});

const assetsFor = (slug: string, roles: string[]): CardAssets =>
  Object.fromEntries([...roles, 'scene', 'card', 'dial', 'tree', 'shade', 'sig-element', 'sig-sign', 'sig-mode'].map((r) => [r, { id: `lum-${slug}-${r}`, name: r, type: 'image/png', w: 1000, h: 1000 }]));
const five = [
  { info: empressInfo as unknown as CardInfo, assets: assetsFor('major-03', ['planet', 'sig-venus', 'sig-taurus', 'sig-libra', 'sig-pisces']), key: empressKey as CardKey, edits: empressEdits as CardEdits },
  { info, assets: assetsFor('major-04', ['constellation', 'sig-sun', 'sig-mars']), key: pictureKey as CardKey, edits: emperorEdits as CardEdits },
  { info: hierophantInfo as unknown as CardInfo, assets: assetsFor('major-05', ['constellation', 'sig-moon', 'sig-venus']), key: hierophantKey as CardKey, edits: hierophantEdits as CardEdits },
  { info: loversInfo as unknown as CardInfo, assets: assetsFor('major-06', ['constellation', 'sig-mercury']), key: loversKey as CardKey, edits: loversEdits as CardEdits },
  { info: chariotInfo as unknown as CardInfo, assets: assetsFor('major-07', ['constellation', 'sig-moon', 'sig-jupiter']), key: chariotKey as CardKey, edits: chariotEdits as CardEdits },
];

describe('Lumerian tarot: several cards', () => {
  const book = tarotSpreadBook(five);
  const pages = book.pages as DesignPage[];
  const textOf = (p: DesignPage) => p.elements.flatMap((e) => (e.type === 'text' ? [e.html] : [])).join(' ');

  it('gives each card its own spread, card on the left, reading on the right', () => {
    expect(pages).toHaveLength(11);
    expect(pages.slice(1).map((p) => p.name)).toEqual([
      'The Empress · card', 'The Empress · reading', 'The Emperor · card', 'The Emperor · reading', 'The Hierophant · card', 'The Hierophant · reading',
      'The Lovers · card', 'The Lovers · reading', 'The Chariot · card', 'The Chariot · reading',
    ]);
  });

  it('keeps every card inside its pages', () => {
    for (const [i, p] of pages.slice(1).entries()) for (const e of p.elements) {
      if (['Scene (both pages)', 'Constellation', 'Planet', 'Title glass'].includes(e.name ?? '')) continue;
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
    for (const [i, key] of [empressKey, pictureKey, hierophantKey, loversKey, chariotKey].entries()) {
      const hero = pages[1 + i * 2];
      expect(hero.elements.filter((e) => e.type === 'text' && e.styleId === 'lum-num')).toHaveLength(key.marks.length * 2);
      expect(textOf(hero)).toContain(key.marks[0].name);
    }
  });

  it('prints the corrected text: fact-checked, and nothing that only makes sense in the moving app', () => {
    const all = pages.map(textOf).join(' ');
    for (const gone of ['pushes outward', 'slows, hangs', 'the pace', 'her own skin', '>Reversed, ', 'and The Emperor is the trump of Aries', 'Here everything', 'begins at the summer solstice']) expect(all).not.toContain(gone);
    for (const kept of ['your own skin', 'northern spring equinox', 'northern autumn equinox', 'northern summer solstice', 'about <strong>21\u00a0March to 19\u00a0April</strong>', 'about <strong>21\u00a0May to 20\u00a0June</strong>', 'about <strong>21\u00a0June to 22\u00a0July</strong>', 'Each one opens a season', 'Each closes a season', 'Advice']) expect(all).toContain(kept);
    // the Empress is made of Venus and the two signs Venus rules, not an element borrowed from Taurus
    const empress = textOf(pages[2]);
    expect(empress).toContain('Planet · moist &amp; mild');
    expect(empress).not.toContain('Pentacles');
    for (const card of ['The Hierophant', 'Justice', 'The Moon']) expect(empress).toContain(card);
    for (const card of ['The Tower', 'The Sun']) expect(textOf(pages[4])).toContain(card);
    for (const card of ['The Empress', 'The High Priestess']) expect(textOf(pages[6])).toContain(card);
    for (const card of ['The Magician', 'The Fool']) expect(textOf(pages[8])).toContain(card);
    for (const card of ['The High Priestess', 'Wheel of Fortune']) expect(textOf(pages[10])).toContain(card);
    // Upright's keywords are on the facing page already; only Reversed has its own on the reading page
    expect(pages[2].elements.some((e) => e.name === 'Upright keywords')).toBe(false);
    expect((pages[2].elements.find((e) => e.name === 'Reversed keywords') as { html: string }).html).toContain('Dependence');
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

describe('applyEdits', () => {
  it('replaces or patches the captured text, and never changes the captured card', () => {
    const patched = applyEdits(info, { parts: { '2': { text: 'New motion.' } }, upright: 'Short.' });
    expect(patched.parts[2].text).toBe('New motion.');
    expect(patched.parts[0]).toEqual(info.parts[0]);
    expect(patched.upright.text).toBe('Short.');
    expect(info.upright.text).not.toBe('Short.');
    expect(applyEdits(info).guide!.reversed).toMatch(/^Authority has gone wrong/);
  });
});

// ---- the whole Major Arcana, as build-tarot.mjs makes it: every card's captured words, key and corrections ----
const glob = <T>(found: Record<string, unknown>) =>
  Object.fromEntries(Object.entries(found).map(([path, v]) => [path.split('/').at(-2)!, v as T]));
const allInfo = glob<CardInfo>(import.meta.glob('../content/lumerian/tarot/major-*/info.json', { eager: true, import: 'default' }));
const allKeys = glob<CardKey>(import.meta.glob('../content/lumerian/tarot/major-*/key.json', { eager: true, import: 'default' }));
const allEdits = glob<CardEdits>(import.meta.glob('../content/lumerian/tarot/major-*/edits.json', { eager: true, import: 'default' }));
// the pictures in each card's folder, by role (only their names are read here)
const pictures: Record<string, string[]> = {};
for (const path of Object.keys(import.meta.glob('../content/lumerian/tarot/major-*/*.{png,jpg}'))) {
  const [slug, file] = path.split('/').slice(-2);
  (pictures[slug] ??= []).push(file.replace(/\.(png|jpg)$/, '').replace(/^card-hd$/, 'card'));
}
const slugs = Object.keys(allInfo).sort();
const deck = slugs.map((slug) => ({
  slug,
  info: allInfo[slug],
  key: allKeys[slug],
  edits: allEdits[slug],
  assets: Object.fromEntries([...new Set([...pictures[slug], 'shade'])].map((r) => [r, { id: `lum-${slug}-${r}`, name: r, type: 'image/png', w: 1000, h: 1000 }])) as CardAssets,
}));

describe('Lumerian tarot: the Major Arcana', () => {
  const book = tarotSpreadBook(deck);
  const pages = book.pages as DesignPage[];
  const textOf = (p: DesignPage) => p.elements.flatMap((e) => (e.type === 'text' ? [e.html] : [])).join(' ');
  const titles = deck.map((c) => c.info.title);

  it('has all twenty-two trumps in deck order, The Fool first, each with a key and its corrections', () => {
    expect(slugs).toEqual(Array.from({ length: 22 }, (_, i) => `major-${String(i).padStart(2, '0')}`));
    expect(titles[0]).toBe('The Fool');
    expect(titles[21]).toBe('The World');
    expect(pages).toHaveLength(45);
    expect(pages.slice(1).map((p) => p.name)).toEqual(titles.flatMap((t) => [`${t} · card`, `${t} · reading`]));
    for (const c of deck) {
      expect(c.key, c.slug).toBeDefined();
      expect(c.edits, c.slug).toBeDefined();
      expect(c.edits.why!.length, c.slug).toBeGreaterThan(0);
    }
  });

  it('keeps every card inside its pages', () => {
    for (const [i, p] of pages.slice(1).entries()) for (const e of p.elements) {
      if (['Scene (both pages)', 'Constellation', 'Planet', 'Title glass'].includes(e.name ?? '')) continue;
      expect(e.x, `${p.name}: ${e.name}`).toBeGreaterThanOrEqual(i % 2 ? 14 : 0);
      expect(e.x + e.w, `${p.name}: ${e.name}`).toBeLessThanOrEqual(i % 2 ? 200 : 190);
      expect(e.y + e.h, `${p.name}: ${e.name}`).toBeLessThanOrEqual(289);
    }
  });

  it('has a picture on file for every sigil a card names, and a sky picture for its corner', () => {
    for (const c of deck) {
      const printed = applyEdits(c.info, c.edits);
      const named = [...printed.sigs.map((q) => q.sigil), ...printed.parts.map((q) => q.sigil), ...(printed.links ?? []).map((q) => q.sigil)].filter(Boolean) as string[];
      for (const sigil of named) expect(c.assets[sigil], `${c.slug}: ${sigil}`).toBeDefined();
      for (const role of ['scene', 'card', 'dial', 'tree', 'sig-element', 'sig-sign', 'sig-mode']) expect(c.assets[role], `${c.slug}: ${role}`).toBeDefined();
      expect(Boolean(c.assets.constellation) !== Boolean(c.assets.planet), `${c.slug}: a constellation or a planet`).toBe(true);
    }
  });

  it('links each card to two or three other trumps, never to itself', () => {
    for (const c of deck) {
      const links = applyEdits(c.info, c.edits).links!;
      expect(links.length, c.slug).toBeGreaterThanOrEqual(2);
      expect(links.length, c.slug).toBeLessThanOrEqual(3);
      for (const l of links) {
        expect(titles, `${c.slug} links to ${l.name}`).toContain(l.name);
        expect(l.name).not.toBe(c.info.title);
      }
    }
  });

  it('numbers each key from the top of the card down, with every marker on the card face', () => {
    for (const [i, c] of deck.entries()) {
      const marks = c.key.marks;
      expect(marks.length, c.slug).toBeGreaterThanOrEqual(5);
      expect(marks.length, c.slug).toBeLessThanOrEqual(7);
      expect(marks.map((m) => m.y), c.slug).toEqual([...marks.map((m) => m.y)].sort((a, b) => a - b));
      for (const m of marks) {
        expect(m.x, `${c.slug}: ${m.name}`).toBeGreaterThan(0.03);
        expect(m.x, `${c.slug}: ${m.name}`).toBeLessThan(0.97);
        expect(m.y, `${c.slug}: ${m.name}`).toBeLessThan(0.9); // above the card's title strip
      }
      expect(pages[1 + i * 2].elements.filter((e) => e.type === 'text' && e.styleId === 'lum-num')).toHaveLength(marks.length * 2);
    }
  });

  it('prints nothing that dates the page or only makes sense in the moving app', () => {
    const all = pages.map(textOf).join(' ');
    expect(/ is at \d+°/.test(all), 'a planet’s place today').toBe(false);
    for (const gone of ['right now', 'No planet stands', 'pushes outward', 'slows, hangs', 'turns about the card', 'the pace', '>Reversed, ', 'knew only seven planets',
      'The planet Sun', 'The planet Moon', 'height of summer', 'at the winter solstice', 'at the autumn equinox', 'the one metal', 'has always been read as yes']) expect(all.includes(gone), gone).toBe(false);
    for (const kept of ['northern winter solstice', 'height of the northern summer', 'in the north, the season', 'is usually read as yes',
      'The Golden Dawn gave The Fool to the element of Air. Modern practice adds Uranus.', 'whose card is The High Priestess']) expect(all.includes(kept), kept).toBe(true);
    // every sign card gives the Sun's dates as "about", and every reading has its Advice
    expect(all.match(/each year from about <strong>/g)).toHaveLength(12);
    expect(pages.filter((p) => p.elements.some((e) => e.name === 'Advice label'))).toHaveLength(22);
  });

  it('shows the element trumps their element’s signs on the wheel, and the planet beside the Golden Dawn’s element', () => {
    for (const [slug, signs, planet] of [['major-00', 'Gemini', 'Uranus'], ['major-12', 'Cancer', 'Neptune'], ['major-20', 'Aries', 'Pluto']] as const) {
      const i = slugs.indexOf(slug), text = textOf(pages[2 + i * 2]);
      expect(text).toContain('Its element on the wheel');
      expect(text).toContain(`<strong>${signs}</strong>`);
      expect(text).toContain('Planet · modern use');
      expect(text).toContain(planet);
      expect(pages[1 + i * 2].elements.some((e) => e.name === 'Planet')).toBe(true);
    }
    const world = textOf(pages[2 + 21 * 2]);
    for (const s of ['Saturn rules <strong>Capricorn</strong> and <strong>Aquarius</strong>', 'the trump of Earth', 'Element · cold &amp; dry']) expect(world).toContain(s);
  });

  it('keeps a last word company on the card pages, and a day with its month', () => {
    const texts = pages.find((p) => p.name === 'Temperance · reading')!.elements.filter((e) => e.type === 'text') as { name?: string; html: string; tidy?: boolean }[];
    expect(texts.length).toBeGreaterThan(10);
    expect(texts.every((e) => e.tidy)).toBe(true);
    expect(texts.find((e) => e.name === 'Sun crosses')!.html).toContain('22\u00a0November to 21\u00a0December');
  });

  it('steps a crowded reading page down a size, and leaves a roomy one alone', () => {
    const body = (title: string) => pages.find((p) => p.name === `${title} · reading`)!.elements.find((e) => e.name === 'Upright meaning')! as { sizePt?: number };
    expect(body('Strength').sizePt).toBeGreaterThan(7.6);
    expect(body('The Magician').sizePt).toBe(7.6);
    // the same card with a longer reversed meaning than its page has room for at that size
    const c = deck.find((q) => q.slug === 'major-07')!, long = `${c.info.guide!.reversed}${' The reins were never there to pick up, and pulling harder on nothing moves nobody.'.repeat(5)}`;
    const [, , crowded] = tarotSpreadBook([{ ...c, info: { ...c.info, guide: { ...c.info.guide!, reversed: long } } }]).pages as DesignPage[];
    const size = (crowded.elements.find((e) => e.name === 'Upright meaning') as { sizePt?: number }).sizePt;
    // it steps down no further than the notes' size
    expect(size).toBeLessThan(7.6);
    expect(size).toBeGreaterThanOrEqual(7);
  });
});

describe('applyEdits: headings and the wheel', () => {
  it('replaces the keywords wherever a card gives them', () => {
    const e = applyEdits(info, { keys: ['A', 'b'], reversedKeys: ['C'] });
    expect([e.keys, e.upright.words, e.reversed.words]).toEqual([['A', 'b'], ['A', 'b'], ['C']]);
    expect(e.reversed.text).toBe(info.reversed.text);
    expect(info.keys).not.toContain('b');
  });

  it('replaces the heading, the attribution, the tree note and the wheel line', () => {
    const e = applyEdits(info, { head: 'IV · Aries', attribution: 'A.', treeWhy: 'T.', wheel: { html: '<strong>Aries</strong>.', key: 'K', title: 'Its signs' } });
    expect([e.head, e.detail.attribution, e.treeWhy, e.wheel?.key, e.wheelTitle]).toEqual(['IV · Aries', 'A.', 'T.', 'K', 'Its signs']);
    expect(e.detail.connected).toBe(info.detail.connected);
    expect(info.detail.attribution).not.toBe('A.');
  });
});
