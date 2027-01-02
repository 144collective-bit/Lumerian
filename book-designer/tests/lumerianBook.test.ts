import { describe, expect, it } from 'vitest';
import { folio, tarotBook, type FrontText } from '../src/lumerian/tarotContents';
import type { IntroText } from '../src/lumerian/tarotIntro';
import { applyEdits, tarotSpreadBook, type CardAssets, type CardEdits, type CardInfo, type CardKey } from '../src/lumerian/tarotSpread';
import type { DesignPage } from '../src/model/types';
import introWords from '../content/lumerian/intro/intro.json';
import frontWords from '../content/lumerian/intro/front.json';

const front = frontWords as FrontText, intro = introWords as IntroText;
const asset = (id: string) => ({ id, name: id, type: 'image/png', w: 1000, h: 1000 });
const glob = <T>(found: Record<string, unknown>) => Object.fromEntries(Object.entries(found).map(([path, v]) => [path.split('/').at(-2)!, v as T]));
const allInfo = glob<CardInfo>(import.meta.glob('../content/lumerian/tarot/major-*/info.json', { eager: true, import: 'default' }));
const allKeys = glob<CardKey>(import.meta.glob('../content/lumerian/tarot/major-*/key.json', { eager: true, import: 'default' }));
const allEdits = glob<CardEdits>(import.meta.glob('../content/lumerian/tarot/major-*/edits.json', { eager: true, import: 'default' }));
const slugs = Object.keys(allInfo).sort();
const sigils = Object.keys(import.meta.glob('../content/lumerian/shared/intro/sig-*.png')).map((path) => path.split('/').at(-1)!.replace('.png', ''));

// the pictures the build script hands the opening pages: the scenes, the title shade, the sigils, each card's own picture
const cards = slugs.map((slug) => ({ info: allInfo[slug], key: allKeys[slug], edits: allEdits[slug], assets: { card: asset(`lum-${slug}-card`) } as CardAssets }));
const assets: CardAssets = Object.fromEntries([
  ...['contents-scene', 'intro-scene-1', 'intro-scene-2', 'shade', ...sigils].map((r) => [r, asset(`lum-${r}`)]),
  ...cards.map((c, i) => [`card-${i}`, c.assets.card!]),
]);
const book = tarotBook(cards, { text: front, intro, assets }, { year: '2026' });
const pages = book.pages as DesignPage[];
const plain = (html: string) => html.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&');
const textOf = (p: DesignPage) => p.elements.flatMap((e) => (e.type === 'text' ? [plain(e.html)] : [])).join(' ');
const named = (p: DesignPage, name: string) => p.elements.filter((e) => e.name === name);

describe('Lumerian tarot: the whole book', () => {
  it('opens with the title, the credits and the contents, then the introduction, the title spread, then the cards', () => {
    const names = pages.map((p) => p.name);
    expect(names).toHaveLength(53);
    expect(names.slice(0, 10)).toEqual(['Tarot', 'Sources and Credits', 'Contents', 'Introduction · What Tarot Is', 'Introduction · Seventy-Eight Cards',
      'Introduction · The System Behind It', 'Introduction · How to Use This Book', 'The Major Arcana', 'The Major Arcana · the cards', 'The Fool · card']);
    // page 1 is a right page, so an odd index is a left page: the credits, each introduction spread, the title spread and every card start on one
    names.forEach((n, i) => { if (n.endsWith(' · card') || n === 'Sources and Credits' || n === 'The Major Arcana') expect(i % 2, n).toBe(1); });
    expect(pages[1].elements[0]).toMatchObject({ type: 'image', assetId: 'lum-contents-scene', x: -3, y: -3, w: 426, h: 303 });
    for (const a of Object.values(assets)) expect(book.assets[a.id]).toBeDefined();
  });

  it('gives every entry in the contents the page it is really on', () => {
    const contents = pages[2];
    const pageOf = (title: string) => {
      const found = named(contents, `${title}: page`);
      expect(found, title).toHaveLength(1);
      return Number(plain(found[0].type === 'text' ? found[0].html : ''));
    };
    for (const [i, q] of [intro.what, intro.deck, intro.system, intro.guide].entries()) {
      expect(pageOf(q.title), q.title).toBe(4 + i);
      expect(pages[pageOf(q.title) - 1].name).toBe(`Introduction · ${q.title}`);
    }
    for (const slug of slugs) {
      const card = applyEdits(allInfo[slug], allEdits[slug]);
      expect(pages[pageOf(card.title) - 1].name, card.title).toBe(`${card.title} · card`);
      // its row shows the card's own picture, number and keywords
      expect(named(contents, `${card.title} card`)[0]).toMatchObject({ type: 'image', assetId: `lum-${slug}-card` });
      expect(textOf({ ...contents, elements: named(contents, `${card.title} number`) })).toBe(card.numeral);
      expect(textOf({ ...contents, elements: named(contents, `${card.title} keywords`) })).toBe(card.keys.join(' · '));
    }
    expect(pageOf('The Fool')).toBe(10);
    expect(pageOf('The World')).toBe(52);
    // the heading of the trumps' panel carries the page of their title spread
    expect(pageOf(front.contents.cardsTitle)).toBe(8);
    expect(pages[7].name).toBe('The Major Arcana');
  });

  it('numbers every page but the title page, at the outside foot and inside the quiet area', () => {
    pages.forEach((p, i) => {
      const number = named(p, 'Page number'), plate = named(p, 'Page number plate');
      if (!i) return expect(number.length + plate.length, p.name).toBe(0);
      expect(number, p.name).toHaveLength(1);
      expect(plate, p.name).toHaveLength(1);
      expect(textOf({ ...p, elements: number })).toBe(String(i + 1));
      const b = plate[0];
      // a left page's outside edge is its left: 14 mm in on either side, and 5 mm clear of the trim at the foot
      expect(i % 2 ? b.x : 210 - (b.x + b.w), p.name).toBeCloseTo(14, 5);
      expect(b.y + b.h, p.name).toBeLessThanOrEqual(292);
      // nothing else on the page reaches down into it
      for (const e of p.elements) {
        if (e === b || e === number[0] || e.y < 0) continue;
        expect(e.y + e.h, `${p.name}: ${e.name}`).toBeLessThanOrEqual(b.y);
      }
    });
    expect(folio(12, 'left')[0].x).toBe(14);
    expect(folio(13, 'right')[0].x + folio(13, 'right')[0].w).toBe(196);
  });

  it('keeps the credits and contents inside their margins', () => {
    for (const i of [1, 2]) for (const e of pages[i].elements) {
      if (['Scene (both pages)', 'Title shade'].includes(e.name ?? '')) continue;
      expect(e.x, `${pages[i].name}: ${e.name}`).toBeGreaterThanOrEqual(i % 2 ? 14 - 1.2 : 21 - 1.2);
      expect(e.x + e.w, `${pages[i].name}: ${e.name}`).toBeLessThanOrEqual(i % 2 ? 189.5 : 196.5);
      expect(e.y + e.h, `${pages[i].name}: ${e.name}`).toBeLessThanOrEqual(292);
    }
  });

  it('credits every source by name and licence, and fills in the imprint', () => {
    const credits = textOf(pages[1]);
    for (const s of ['Pamela Colman Smith (1878–1951)', 'Arthur Edward Waite (1857–1942)', 'William Rider & Son', 'December 1909', 'Wikimedia Commons', 'public-domain',
      'Solar System Scope', 'Creative Commons Attribution 4.0', 'USGS', 'd3-celestial', '© 2015 Olaf Frohn', 'BSD 3-Clause', 'Golden Dawn', 'Cinzel', 'Inter', 'SIL Open Font License']) expect(credits, s).toContain(s);
    expect(credits).toContain(`${book.meta.title}: ${book.meta.subtitle}. Text and design © 2026 ${book.meta.author}.`);
    expect(credits).toContain(`All rights reserved. First edition, ${book.meta.year}.`);
    // a book's title is in italics
    expect(pages[1].elements.some((e) => e.type === 'text' && e.html.includes('<i>The Pictorial Key to the Tarot</i>'))).toBe(true);
    expect(credits).not.toMatch(/\{\w+\}/);
    expect(front.credits.sections.map((q) => q.name)).toEqual(['The cards', 'The words', 'The scenes', 'The sky', 'The system', 'The type']);
  });

  it('lists only the cards in the book, and leaves a book without the opening pages as it was', () => {
    const few = tarotBook(cards.slice(4, 6), { text: front, intro, assets }).pages as DesignPage[];
    expect(few).toHaveLength(13);
    // the credits lead the introduction's list
    expect(few[2].elements.filter((e) => /: page$/.test(e.name ?? ''))).toHaveLength(1 + 4 + 1 + 2);
    expect(textOf({ ...few[2], elements: named(few[2], `${front.credits.title}: page`) })).toBe('2');
    expect(textOf({ ...few[2], elements: named(few[2], 'The Hierophant: page') })).toBe('12');
    // without the title spreads' words the book has none
    expect(tarotBook(cards.slice(4, 6), { text: { ...front, sections: undefined }, intro, assets }).pages).toHaveLength(11);
    const plainBook = tarotSpreadBook(cards).pages as DesignPage[];
    expect(plainBook).toHaveLength(45);
    expect(plainBook.some((p) => named(p, 'Page number').length)).toBe(false);
  });
});
