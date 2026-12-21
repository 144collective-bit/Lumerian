import { describe, expect, it } from 'vitest';
import { folio, tarotBook, type FrontText } from '../src/lumerian/tarotContents';
import type { IntroText } from '../src/lumerian/tarotIntro';
import { DECANS, SUITS, SUIT_ELEMENT, TRUMP, courtSpan, minorEdits, minorOf } from '../src/lumerian/tarotMinor';
import { applyEdits, tarotSpreadBook, type CardAssets, type CardEdits, type CardInfo, type CardKey } from '../src/lumerian/tarotSpread';
import type { DesignPage } from '../src/model/types';
import introWords from '../content/lumerian/intro/intro.json';
import frontWords from '../content/lumerian/intro/front.json';

const glob = <T>(found: Record<string, unknown>) => Object.fromEntries(Object.entries(found).map(([path, v]) => [path.split('/').at(-2)!, v as T]));
const allInfo = glob<CardInfo>(import.meta.glob('../content/lumerian/tarot/*/info.json', { eager: true, import: 'default' }));
const allKeys = glob<CardKey>(import.meta.glob('../content/lumerian/tarot/*/key.json', { eager: true, import: 'default' }));
const allEdits = glob<CardEdits>(import.meta.glob('../content/lumerian/tarot/*/edits.json', { eager: true, import: 'default' }));
// every picture on file, by card: content/lumerian/tarot/wands-05/sig-leo.png -> wands-05: [sig-leo, ...]
const onFile: Record<string, string[]> = {};
for (const path of Object.keys(import.meta.glob('../content/lumerian/tarot/*/*.{png,jpg}'))) {
  const [slug, file] = path.split('/').slice(-2);
  (onFile[slug] ??= []).push(file.replace(/\.(png|jpg)$/, '').replace(/^card-hd$/, 'card'));
}
const asset = (id: string) => ({ id, name: id, type: 'image/png', w: 1000, h: 1000 });
const majors = Object.keys(allInfo).filter((s) => s.startsWith('major-')).sort();
const minors = ['wands', 'cups', 'swords', 'pentacles'].flatMap((suit) => Array.from({ length: 14 }, (_, i) => `${suit}-${String(i + 1).padStart(2, '0')}`));
const card = (slug: string) => ({ slug, info: allInfo[slug], key: allKeys[slug], edits: allEdits[slug] ?? null, assets: Object.fromEntries(onFile[slug].map((r) => [r, asset(`lum-${slug}-${r}`)])) as CardAssets });
const deck = minors.map(card);
const printed = Object.fromEntries(deck.map((c) => [c.slug, applyEdits(c.info, c.edits)]));
const NUMBERS = ['', 'Ace', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Page', 'Knight', 'Queen', 'King'];
const plain = (html: string) => html.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&nbsp;/g, ' ');

describe('The Minor Arcana: the scheme', () => {
  it('has all fifty-six suit cards captured, each with a picture key', () => {
    for (const slug of minors) {
      expect(allInfo[slug], slug).toBeDefined();
      expect(allKeys[slug], slug).toBeDefined();
    }
  });

  it('names every card in words, in the book’s order', () => {
    minors.forEach((slug, i) => {
      const suit = SUITS[Math.floor(i / 14)], n = (i % 14) + 1;
      expect(minorOf(allInfo[slug]), slug).toMatchObject({ suit, number: n, court: n > 10 });
      expect(printed[slug].title, slug).toBe(`${NUMBERS[n]} of ${suit}`);
    });
    expect(minorOf(allInfo['major-00'])).toBeNull();
    expect(minorEdits(allInfo['major-00'])).toEqual({});
  });

  it('gives the cards from Two to Ten the thirty-six decans, exactly as the app has them', () => {
    expect(DECANS).toHaveLength(36);
    expect(DECANS[0]).toEqual({ sign: 'Aries', from: 0, suit: 'Wands', number: 2, planet: 'Mars' });
    expect(DECANS[35]).toEqual({ sign: 'Pisces', from: 20, suit: 'Cups', number: 10, planet: 'Mars' });
    expect(new Set(DECANS.map((d) => `${d.number} of ${d.suit}`)).size).toBe(36);
    for (const d of DECANS) {
      const slug = `${d.suit.toLowerCase()}-${String(d.number).padStart(2, '0')}`;
      const ordinal = ['first', 'second', 'third'][d.from / 10];
      expect(allInfo[slug].madeLabel, slug).toBe(`${d.planet} in ${d.sign}: ${ordinal} decan, ${d.from}°–${d.from + 10}°`);
    }
  });

  it('gives each Knight, Queen and King the thirty degrees the app gives it, and the Pages none', () => {
    for (const suit of SUITS) {
      for (const rank of ['Knight', 'Queen', 'King']) {
        const slug = `${suit.toLowerCase()}-${NUMBERS.indexOf(rank)}`, span = courtSpan(rank, suit)!;
        expect(allInfo[slug].madeLabel, slug).toBe(span.label);
        // the last decan of one sign and the first two of the next
        expect(span.decans.map((d) => `${d.sign} ${d.from}`)).toEqual([`${span.from} 20`, `${span.to} 0`, `${span.to} 10`]);
      }
      expect(courtSpan('Page', suit)).toBeNull();
    }
    // every decan is held by exactly one court card
    const held = SUITS.flatMap((suit) => ['Knight', 'Queen', 'King'].flatMap((rank) => courtSpan(rank, suit)!.decans));
    expect(new Set(held).size).toBe(36);
  });
});

describe('The Minor Arcana: each card as printed', () => {
  it('links a number card to its planet’s trump, its sign’s trump and the court card that holds it', () => {
    const five = printed['wands-05'];
    expect(five.links!.map((l) => l.name)).toEqual(['The World', 'Strength', 'King of Wands']);
    expect(five.sigs.map((q) => q.name)).toEqual(['Fire', 'Saturn', 'Leo']);
    expect(five.treeRows.at(-1)).toEqual(['Old title', 'Lord of Strife']);
    for (const d of DECANS) {
      const c = printed[`${d.suit.toLowerCase()}-${String(d.number).padStart(2, '0')}`];
      expect(c.links!.slice(0, 2).map((l) => l.name), c.title).toEqual([TRUMP[d.planet], TRUMP[d.sign]]);
      expect(c.parts.map((q) => q.name), c.title).toEqual([SUIT_ELEMENT[d.suit], d.planet, d.sign]);
    }
  });

  it('links a court card to the three number cards whose degrees it holds, and each of them back to it', () => {
    expect(printed['cups-13'].links!.map((l) => l.name)).toEqual(['Ten of Swords', 'Two of Cups', 'Three of Cups']);
    for (const slug of minors.filter((s) => /-1[234]$/.test(s))) {
      const court = printed[slug];
      for (const l of court.links!) {
        const other = Object.values(printed).find((c) => c.title === l.name)!;
        expect(other.links!.at(-1)!.name, `${l.name} back to ${court.title}`).toBe(court.title);
      }
    }
    // the app prints K for Knight and King alike
    expect(printed['wands-12'].numeral).toBe('Kn');
    expect(printed['wands-12'].head).toMatch(/^Kn · 20° Scorpio/);
    expect(printed['wands-14'].numeral).toBe('K');
  });

  it('shows an Ace and a Page their element’s three signs, and no motion or degrees of their own', () => {
    const ace = printed['cups-01'], page = printed['cups-11'];
    expect(ace.links!.map((l) => l.name)).toEqual(['The Chariot', 'Death', 'The Moon']);
    expect(ace.wheel!.html).toContain('<strong>Cancer</strong>, <strong>Scorpio</strong> and <strong>Pisces</strong>');
    expect(page.links!.map((l) => l.name)).toEqual(['Ace of Cups', 'The Hanged Man', 'The World']);
    expect(page.madeLabel).toBe('Earth of Water');
    expect(printed['pentacles-11'].links!.map((l) => l.name)).toEqual(['Ace of Pentacles', 'The World']);
    for (const slug of minors.filter((s) => /-(01|11)$/.test(s))) {
      expect(printed[slug].parts.map((q) => q.label), slug).not.toContain('Motion');
      expect(printed[slug].parts, slug).toHaveLength(2);
    }
  });

  it('links only to cards in the deck, never to itself', () => {
    const titles = [...majors.map((s) => allInfo[s].title), ...Object.values(printed).map((c) => c.title)];
    for (const c of Object.values(printed)) for (const l of c.links!) {
      expect(titles, `${c.title} links to ${l.name}`).toContain(l.name);
      expect(l.name).not.toBe(c.title);
    }
  });

  it('gives the same card however many times the rules are applied', () => {
    for (const c of deck) expect(applyEdits(printed[c.slug], c.edits), c.slug).toEqual(printed[c.slug]);
  });

  it('has a picture on file for every sigil a card names', () => {
    for (const c of deck) {
      const p = printed[c.slug];
      const named = [...p.sigs.map((q) => q.sigil), ...p.parts.map((q) => q.sigil), ...p.links!.map((q) => q.sigil)];
      for (const sigil of named) expect(c.assets[sigil!], `${c.slug}: ${sigil}`).toBeDefined();
      for (const role of ['scene', 'card', 'dial', 'tree']) expect(c.assets[role], `${c.slug}: ${role}`).toBeDefined();
    }
  });

  it('numbers each key from the top of the card down, with every marker on the card face and no two on top of each other', () => {
    for (const c of deck) {
      const marks = c.key.marks;
      expect(marks.length, c.slug).toBeGreaterThanOrEqual(5);
      expect(marks.length, c.slug).toBeLessThanOrEqual(7);
      marks.forEach((m, i) => {
        for (const v of [m.x, m.y]) { expect(v, `${c.slug}: ${m.name}`).toBeGreaterThan(0.02); expect(v, `${c.slug}: ${m.name}`).toBeLessThan(0.98); }
        if (i) expect(m.y, `${c.slug}: ${m.name}`).toBeGreaterThanOrEqual(marks[i - 1].y);
        for (const o of marks.slice(0, i)) expect(Math.hypot((m.x - o.x) * 0.58, m.y - o.y), `${c.slug}: ${m.name} and ${o.name}`).toBeGreaterThan(0.05);
        expect(m.text.length, `${c.slug}: ${m.name}`).toBeLessThanOrEqual(80);
      });
    }
  });

  it('keeps every card inside its pages, and prints nothing that dates the page', () => {
    const pages = tarotSpreadBook(deck).pages as DesignPage[];
    expect(pages).toHaveLength(1 + 2 * 56);
    for (const [i, p] of pages.slice(1).entries()) {
      for (const e of p.elements) {
        if (['Scene (both pages)', 'Constellation', 'Planet', 'Title shade'].includes(e.name ?? '')) continue;
        expect(e.x, `${p.name}: ${e.name}`).toBeGreaterThanOrEqual(i % 2 ? 14 : 0);
        expect(e.x + e.w, `${p.name}: ${e.name}`).toBeLessThanOrEqual(i % 2 ? 200 : 190);
        expect(e.y + e.h, `${p.name}: ${e.name}`).toBeLessThanOrEqual(289);
      }
      const words = p.elements.flatMap((e) => (e.type === 'text' ? [plain(e.html)] : [])).join(' ');
      expect(words, p.name).not.toMatch(/degrees today|signs today|° \w+ today|right now|moving retrograde|Here everything|and the pace/);
    }
  });
});

describe('The whole deck in one book', () => {
  const cards = [...majors, ...minors].map(card);
  const sigils = Object.keys(import.meta.glob('../content/lumerian/shared/intro/sig-*.png')).map((path) => path.split('/').at(-1)!.replace('.png', ''));
  const assets: CardAssets = Object.fromEntries([
    ...['contents-scene', 'suits-scene', 'intro-scene-1', 'intro-scene-2', 'shade', ...sigils].map((r) => [r, asset(`lum-${r}`)]),
    ...cards.map((c, i) => [i < 22 ? `card-${i}` : `card-${c.slug}`, c.assets.card!]),
  ]);
  const intro = introWords as IntroText;
  const book = tarotBook(cards, { text: frontWords as FrontText, intro, assets }, { year: '2026' });
  const pages = book.pages as DesignPage[];

  it('opens with two contents spreads, then the introduction, then seventy-eight spreads', () => {
    expect(pages).toHaveLength(1 + 2 + 2 + 4 + 2 * 78);
    expect(pages.slice(0, 6).map((p) => p.name)).toEqual(['Tarot', 'Sources and Credits', 'Contents', 'The Minor Arcana: Wands and Cups', 'The Minor Arcana: Swords and Pentacles', 'Introduction · What Tarot Is']);
    expect(pages[3].elements[0]).toMatchObject({ type: 'image', assetId: 'lum-suits-scene', x: -3, y: -3, w: 426, h: 303 });
    expect(book.meta.subtitle).toBe('The Major and Minor Arcana');
    // page 1 is a right page, so an odd index is a left page: every card starts on one
    pages.forEach((p, i) => { if (p.name.endsWith(' · card')) expect(i % 2, p.name).toBe(1); });
    expect(pages.filter((p) => p.name.endsWith(' · card')).map((p) => p.name.replace(' · card', ''))).toEqual(cards.map((c) => applyEdits(c.info, c.edits).title));
    expect(new Set(pages.map((p) => p.id)).size).toBe(pages.length);
  });

  it('gives every card in the contents the page it is really on, with its own picture', () => {
    const pageOf = (title: string) => {
      const found = pages.slice(2, 5).flatMap((p) => p.elements.filter((e) => e.name === `${title}: page`));
      expect(found, title).toHaveLength(1);
      return Number(plain(found[0].type === 'text' ? found[0].html : ''));
    };
    for (const [i, q] of [intro.what, intro.deck, intro.system, intro.guide].entries()) expect(pageOf(q.title), q.title).toBe(6 + i);
    for (const c of cards) {
      const title = applyEdits(c.info, c.edits).title;
      expect(pages[pageOf(title) - 1].name, title).toBe(`${title} · card`);
      const thumb = pages.slice(2, 5).flatMap((p) => p.elements.filter((e) => e.name === `${title} card`));
      expect(thumb[0], title).toMatchObject({ type: 'image', assetId: `lum-${c.slug}-card` });
    }
    // the trumps on the first contents page, each suit on its own glass on the next two
    expect(pages[2].elements.filter((e) => /: page$/.test(e.name ?? ''))).toHaveLength(4 + 22);
    expect(pages[3].elements.filter((e) => /: page$/.test(e.name ?? ''))).toHaveLength(28);
    expect(pages[4].elements.filter((e) => /: page$/.test(e.name ?? ''))).toHaveLength(28);
  });

  it('keeps the contents inside their margins and numbers every page from the contents on', () => {
    for (const i of [2, 3, 4]) for (const e of pages[i].elements) {
      if (['Scene (both pages)', 'Title shade'].includes(e.name ?? '')) continue;
      expect(e.x, `${pages[i].name}: ${e.name}`).toBeGreaterThanOrEqual(i % 2 ? 14 : 20);
      expect(e.x + e.w, `${pages[i].name}: ${e.name}`).toBeLessThanOrEqual(i % 2 ? 190 : 196.1);
      expect(e.y + e.h, `${pages[i].name}: ${e.name}`).toBeLessThanOrEqual(292);
    }
    pages.forEach((p, i) => {
      const no = p.elements.filter((e) => e.name === 'Page number');
      expect(no, p.name).toHaveLength(i >= 2 ? 1 : 0);
      if (i >= 2) expect(no[0]).toMatchObject({ x: folio(i + 1, i % 2 ? 'left' : 'right')[1].x });
    });
  });
});
