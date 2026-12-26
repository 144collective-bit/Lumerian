import { describe, expect, it } from 'vitest';
import { introPages, INTRO_TONES, type IntroText } from '../src/lumerian/tarotIntro';
import { applyEdits, heroPage, readingPage, tarotSpreadBook, type CardAssets, type CardEdits, type CardInfo, type CardKey } from '../src/lumerian/tarotSpread';
import type { DesignPage } from '../src/model/types';
import words from '../content/lumerian/intro/intro.json';

const text = words as IntroText;
const asset = (id: string) => ({ id, name: id, type: 'image/png', w: 1000, h: 1000 });
// the pictures the build script hands the introduction: its two scenes, the title shade, the shared sigils, the trumps
const sigils = Object.keys(import.meta.glob('../content/lumerian/shared/intro/sig-*.png')).map((path) => path.split('/').at(-1)!.replace('.png', ''));
const assets: CardAssets = Object.fromEntries([
  ...['intro-scene-1', 'intro-scene-2', 'shade', ...sigils].map((r) => [r, asset(`lum-intro-${r}`)]),
  ...Array.from({ length: 22 }, (_, i) => [`card-${i}`, asset(`lum-major-${String(i).padStart(2, '0')}-card`)]),
]);
const pages = introPages(text, assets);
const textOf = (p: DesignPage) => p.elements.flatMap((e) => (e.type === 'text' ? [e.html] : [])).join(' ');

describe('Lumerian tarot: the introduction', () => {
  it('is four pages, a left and a right page twice, one for each element', () => {
    expect(pages.map((p) => p.name)).toEqual(['Introduction · What Tarot Is', 'Introduction · Seventy-Eight Cards', 'Introduction · The System Behind It', 'Introduction · How to Use This Book']);
    expect(pages.map((p) => p.tocTitle)).toEqual(['Introduction', undefined, undefined, undefined]);
    expect(Object.keys(INTRO_TONES)).toEqual(['fire', 'air', 'water', 'earth']);
    // each left page carries the scene under both pages, from bleed to bleed
    for (const [i, scene] of [[0, 'intro-scene-1'], [2, 'intro-scene-2']] as const) {
      expect(pages[i].elements[0]).toMatchObject({ type: 'image', assetId: `lum-intro-${scene}`, x: -3, y: -3, w: 426, h: 303 });
      expect(pages[i + 1].elements.some((e) => e.name === 'Scene (both pages)')).toBe(false);
    }
  });

  it('keeps every page inside its margins: 14 mm outside, 21 mm at the spine, clear of the foot', () => {
    for (const [i, p] of pages.entries()) for (const e of p.elements) {
      if (['Scene (both pages)', 'Title shade'].includes(e.name ?? '')) continue;
      expect(e.x, `${p.name}: ${e.name}`).toBeGreaterThanOrEqual(i % 2 ? 21 - 1.2 : 14 - 1.2);
      expect(e.x + e.w, `${p.name}: ${e.name}`).toBeLessThanOrEqual(i % 2 ? 196.5 : 189.5);
      expect(e.y + e.h, `${p.name}: ${e.name}`).toBeLessThanOrEqual(289);
    }
  });

  it('has a picture on file for every sigil it names, and shows all twenty-two trumps in a row', () => {
    const named = [...text.deck.suits, ...text.system.sources, ...text.system.groups.flatMap((g) => g.rows)].map((q) => q.sigil!);
    for (const s of named) expect(sigils, s).toContain(s);
    for (const p of pages) for (const e of p.elements) if (e.type === 'image') expect(Object.values(assets).some((a) => a.id === e.assetId), `${p.name}: ${e.name}`).toBe(true);
    expect(pages[1].elements.filter((e) => e.type === 'image' && /^Card /.test(e.name ?? ''))).toHaveLength(22);
    // with only some cards in the book, only those are shown
    const few = introPages(text, { ...Object.fromEntries(Object.entries(assets).filter(([k]) => !k.startsWith('card-'))), 'card-4': asset('x') });
    expect(few[1].elements.filter((e) => e.type === 'image' && /^Card /.test(e.name ?? ''))).toHaveLength(1);
  });

  it('numbers the parts of a spread one to eight, on the diagram and in the list', () => {
    const numbers = pages[3].elements.filter((e) => e.type === 'text' && e.styleId === 'lum-num').map((e) => (e.type === 'text' ? e.html.replace(/<[^>]+>/g, '') : ''));
    expect(numbers.sort()).toEqual(['1', '1', '2', '2', '3', '3', '4', '4', '5', '5', '6', '6', '7', '7', '8', '8']);
    expect(text.guide.steps).toHaveLength(8);
    // the names are the ones printed on the cards' pages
    for (const s of ['Reading the picture', 'What it means', 'Love, Work, Spirit', 'The meaning', 'What it is made of', 'On the Tree of Life']) expect(textOf(pages[3])).toContain(s);
  });

  it('says what the history supports, and nothing it does not', () => {
    const all = pages.map(textOf).join(' ');
    for (const s of ['1370s', 'c. 1440', '1781', '1888', '1909', 'Pamela Colman Smith', 'Arthur Edward Waite', 'Sefer Yetzirah', 'Uranus (1781), Neptune (1846) and Pluto (1930)',
      'felt as much as understood', 'your judgement decides what to do', 'Strength became VIII, for Leo, and Justice XI, for Libra', 'This book begins with them']) expect(all, s).toContain(s);
    for (const s of ['ancient Egypt', 'right now', 'today,', 'will tell you', 'What it is not', 'medical, legal']) expect(all.includes(s), s).toBe(false);
    expect(text.what.history.map((q) => q.year)).toEqual(['1370s', 'c. 1440', 'c. 1450', '1781', 'c. 1789', '1850s', '1888', '1909']);
  });
});

// ---- the introduction against the cards themselves ----
const glob = <T>(found: Record<string, unknown>) => Object.fromEntries(Object.entries(found).map(([path, v]) => [path.split('/').at(-2)!, v as T]));
const allInfo = glob<CardInfo>(import.meta.glob('../content/lumerian/tarot/major-*/info.json', { eager: true, import: 'default' }));
const allKeys = glob<CardKey>(import.meta.glob('../content/lumerian/tarot/major-*/key.json', { eager: true, import: 'default' }));
const allEdits = glob<CardEdits>(import.meta.glob('../content/lumerian/tarot/major-*/edits.json', { eager: true, import: 'default' }));
const slugs = Object.keys(allInfo).sort();

describe('Lumerian tarot: the introduction and the cards', () => {
  it('draws a spread in small as the cards’ pages really are: the same panels, the card and its key in the same places', () => {
    const slug = 'major-04', card: CardAssets = Object.fromEntries(['scene', 'card', 'dial', 'tree'].map((r) => [r, asset(r)]));
    const info = applyEdits(allInfo[slug], allEdits[slug]), real = [heroPage(info, card, allKeys[slug]), readingPage(info, card)];
    const small = (name: string) => pages[3].elements.find((e) => e.name === `Diagram: ${name}`)!, left = small('left page'), k = left.w / 210;
    const box = (name: string) => { const e = small(name); return [(e.x - left.x) / k, (e.y - left.y) / k, e.w / k, e.h / k]; };
    const glass = (p: DesignPage) => p.elements.filter((e) => e.type === 'shape' && e.radius === 5);
    const near = (a: number[], b: number[], by: number) => a.forEach((v, i) => expect(Math.abs(v - b[i]), `${a} against ${b}`).toBeLessThan(by));
    const key = glass(real[0])[0], means = glass(real[0])[1];
    near(box('card'), [25, 67.5, 62, 109], 0.5);
    near(box('key'), [key.x, key.y, key.w, key.h], 1);
    near(box('what it means'), [means.x, means.y, means.w, means.h], 3);
    // the panels: two on the left page, three on the right
    expect(glass(real[0])).toHaveLength(2);
    expect(glass(real[1])).toHaveLength(3);
    const drawn = pages[3].elements.filter((e) => /^Diagram: (key|what it means|the meaning|made of|wheel and tree)$/.test(e.name ?? ''));
    expect(drawn).toHaveLength(5);
  });

  it('lists every trump once in its table, under the element, planet or sign its own page gives it', () => {
    const rows = text.system.groups.flatMap((g) => g.rows);
    expect(text.system.groups.map((g) => g.rows.length)).toEqual([3, 7, 12]);
    expect(rows).toHaveLength(22);
    for (const slug of slugs) {
      const card = applyEdits(allInfo[slug], allEdits[slug]);
      const row = rows.filter((r) => r.card === `${card.numeral} · ${card.title}`);
      expect(row, card.title).toHaveLength(1);
      expect(card.sigs.map((q) => q.name), `${card.title}: ${row[0].to}`).toContain(row[0].to);
    }
  });

  it('goes between the opening page and The Fool, and leaves every card on a left and a right page', () => {
    const cards = slugs.map((slug) => ({ info: allInfo[slug], key: allKeys[slug], edits: allEdits[slug], assets: { card: asset(`lum-${slug}-card`) } as CardAssets }));
    const book = tarotSpreadBook(cards, {}, { pages, assets });
    const names = (book.pages as DesignPage[]).map((p) => p.name);
    expect(names).toHaveLength(49);
    expect(names.slice(0, 6)).toEqual(['Tarot', ...pages.map((p) => p.name), 'The Fool · card']);
    // page 1 is a right page, so an odd index is a left page: every card page is one
    names.forEach((n, i) => { if (n.endsWith(' · card')) expect(i % 2, n).toBe(1); });
    for (const a of Object.values(assets)) expect(book.assets[a.id]).toBeDefined();
    // without the introduction the book is as it was
    expect(tarotSpreadBook(cards).pages).toHaveLength(45);
  });
});
