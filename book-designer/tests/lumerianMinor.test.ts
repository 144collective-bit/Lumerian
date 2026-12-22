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

const EMBLEMS = Object.keys(import.meta.glob('../content/lumerian/shared/emblems/*.png')).map((path) => path.split('/').at(-1)!.replace('.png', ''));

describe('The whole deck in one book', () => {
  const cards = [...majors, ...minors].map(card);
  const sigils = Object.keys(import.meta.glob('../content/lumerian/shared/intro/sig-*.png')).map((path) => path.split('/').at(-1)!.replace('.png', ''));
  const assets: CardAssets = Object.fromEntries([
    ...['contents-scene', 'suits-scene', 'major-scene', 'intro-scene-1', 'intro-scene-2', 'shade', ...sigils].map((r) => [r, asset(`lum-${r}`)]),
    ...cards.map((c, i) => [i < 22 ? `card-${i}` : `card-${c.slug}`, c.assets.card!]),
    // a suit's title spread stands on its Ace's scene
    ...['wands', 'cups', 'swords', 'pentacles'].map((s) => [`scene-${s}`, asset(`lum-${s}-01-scene`)]),
    // the spreads chapter stands on the scenes of the cards it names
    ...[frontWords.spreads.opener.scene, ...frontWords.spreads.layouts.map((q) => q.scene)].map((s) => [`scene-${s}`, asset(`lum-${s}-scene`)]),
    // the emblems above the title spreads' names
    ...EMBLEMS.map((n) => [`emblem-${n}`, asset(`lum-emblem-${n}`)]),
  ]);
  const text = frontWords as FrontText;
  const intro = introWords as IntroText;
  const book = tarotBook(cards, { text: frontWords as FrontText, intro, assets }, { year: '2026' });
  const pages = book.pages as DesignPage[];

  it('opens with two contents spreads, then the introduction, then seventy-eight spreads and six title spreads, and ends with the spreads chapter', () => {
    expect(pages).toHaveLength(1 + 2 + 2 + 4 + 2 * 78 + 2 * 6 + 2 * 4);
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
    // (and the page of each section's title spread, on its panel's heading)
    // and the spreads chapter's four openings beside the introduction's
    expect(pages[2].elements.filter((e) => /: page$/.test(e.name ?? ''))).toHaveLength(4 + 22 + 1 + 4);
    expect(pages[3].elements.filter((e) => /: page$/.test(e.name ?? ''))).toHaveLength(28 + 2);
    expect(pages[4].elements.filter((e) => /: page$/.test(e.name ?? ''))).toHaveLength(28 + 2);
  });

  // ---- the title spreads ----
  const SECTIONS = [['major', 'The Major Arcana', 'lum-major-scene'], ['minor', 'The Minor Arcana', 'lum-suits-scene'], ['wands', 'Wands', 'lum-wands-01-scene'],
    ['cups', 'Cups', 'lum-cups-01-scene'], ['swords', 'Swords', 'lum-swords-01-scene'], ['pentacles', 'Pentacles', 'lum-pentacles-01-scene']] as const;
  const at = (id: string) => pages.findIndex((p) => p.id === id);
  const say = (p: DesignPage, name: string) => p.elements.filter((e) => e.name === name).map((e) => (e.type === 'text' ? plain(e.html) : ''));

  it('puts a title spread before the trumps, before the suits and before each suit, on its own scene', () => {
    const before = ['The Fool', 'Wands', 'Ace of Wands', 'Ace of Cups', 'Ace of Swords', 'Ace of Pentacles'];
    SECTIONS.forEach(([id, title, scene], n) => {
      const i = at(`lum-section-${id}-1`);
      expect(i % 2, title).toBe(1);
      expect(pages[i].name).toBe(title);
      expect(pages[i + 1].id).toBe(`lum-section-${id}-2`);
      expect(pages[i + 2].name.replace(' · card', ''), title).toBe(before[n]);
      expect(pages[i].elements[0], title).toMatchObject({ type: 'image', assetId: scene, x: -3, y: -3, w: 426, h: 303 });
      // the left page is the scene and the name: no panels
      expect(pages[i].elements.filter((e) => e.type === 'shape')).toHaveLength(1); // the page number's plate
      expect(say(pages[i], 'Title')).toEqual([title]);
    });
  });

  it('shows every card of a section on its title spread, with the page the card is really on', () => {
    const section = (id: string) => pages[at(`lum-section-${id}-2`)];
    const titles = (from: number, to: number) => cards.slice(from, to).map((c) => applyEdits(c.info, c.edits).title);
    const check = (id: string, list: string[], short: boolean) => {
      const p = section(id);
      expect(p.elements.filter((e) => e.type === 'image' && / card$/.test(e.name ?? '')).map((e) => (e.name ?? '').replace(/ card$/, '')), id).toEqual(list);
      for (const title of list) {
        expect(pages[Number(say(p, `${title}: page`)[0]) - 1].name, title).toBe(`${title} · card`);
        expect(say(p, `${title}: name`), title).toEqual([short ? title.replace(/ of \w+$/, '') : title]);
      }
    };
    check('major', titles(0, 22), false);
    SUITS.forEach((suit, n) => check(suit.toLowerCase(), titles(22 + 14 * n, 36 + 14 * n), true));
    // the Minor Arcana's own spread: a row to a suit, with the page of that suit's title spread
    const minor = section('minor');
    expect(minor.elements.filter((e) => e.type === 'image' && / card$/.test(e.name ?? ''))).toHaveLength(56);
    for (const suit of SUITS) expect(Number(say(minor, `${text.contents.suits!.names[suit]}: page`)[0]), suit).toBe(at(`lum-section-${suit.toLowerCase()}-1`) + 1);
  });

  it('gives each title spread’s page in the contents', () => {
    expect(Number(say(pages[2], `${text.contents.cardsTitle}: page`)[0])).toBe(at('lum-section-major-1') + 1);
    expect(say(pages[3], 'Opens on')).toEqual([`Opens on page ${at('lum-section-minor-1') + 1}`]);
    SUITS.forEach((suit, n) => expect(Number(say(pages[n < 2 ? 3 : 4], `${text.contents.suits!.names[suit]}: page`)[0]), suit).toBe(at(`lum-section-${suit.toLowerCase()}-1`) + 1));
  });

  it('keeps each title spread inside its margins: the name clear of the spine, the guide above the page number', () => {
    for (const [id] of SECTIONS) {
      const left = pages[at(`lum-section-${id}-1`)], right = pages[at(`lum-section-${id}-2`)];
      for (const e of left.elements) if (e.type === 'text' && e.name !== 'Page number') {
        expect(e.x, `${id}: ${e.name}`).toBeGreaterThanOrEqual(14);
        expect(e.x + e.w, `${id}: ${e.name}`).toBeLessThanOrEqual(182);
      }
      for (const e of right.elements) if (!(e.name ?? '').startsWith('Page number')) {
        expect(e.x, `${id}: ${e.name}`).toBeGreaterThanOrEqual(21);
        expect(e.x + e.w, `${id}: ${e.name}`).toBeLessThanOrEqual(196.1);
        expect(e.y, `${id}: ${e.name}`).toBeGreaterThanOrEqual(13.8);
        expect(e.y + e.h, `${id}: ${e.name}`).toBeLessThanOrEqual(283.1);
      }
      // every paragraph of the guide is there
      const words = right.elements.flatMap((e) => (e.type === 'text' ? [plain(e.html)] : [])).join(' | ');
      const tx = text.sections![id === 'major' || id === 'minor' ? id : SUITS.find((s) => s.toLowerCase() === id)!];
      for (const q of [tx.lead, ...tx.prose, ...tx.notes.map((n) => n.text), tx.proseTitle, tx.cardsTitle]) expect(words, id).toContain(q);
    }
  });

  it('sets each section’s emblem above its name: a suit’s own, all four for the suits, seven figures for the trumps', () => {
    expect(EMBLEMS.sort()).toEqual(['cup', 'death', 'empress', 'fool', 'magician', 'pentacle', 'priestess', 'star', 'sun', 'sword', 'wand']);
    const art = (id: string) => pages[at(`lum-section-${id}-1`)].elements.filter((e) => (e.name ?? '').startsWith('Emblem · '));
    const names = (id: string) => art(id).map((e) => (e.type === 'image' ? e.assetId : '')!.replace('lum-emblem-', ''));
    expect(names('wands')).toEqual(['wand']);
    expect(names('cups')).toEqual(['cup']);
    expect(names('swords')).toEqual(['sword']);
    expect(names('pentacles')).toEqual(['pentacle']);
    expect(names('minor')).toEqual(['wand', 'cup', 'sword', 'pentacle']);
    // the Fool is drawn last, so he stands in front
    expect(names('major')).toEqual(['star', 'sun', 'death', 'priestess', 'magician', 'empress', 'fool']);
    for (const [id] of SECTIONS) {
      const left = pages[at(`lum-section-${id}-1`)], label = left.elements.find((e) => e.name === 'Label')!;
      for (const e of art(id)) {
        // on the page, and above the name (the pictures here are stand-ins, so only an emblem's middle is its own)
        expect(e.x + e.w / 2, `${id}: ${e.name}`).toBeGreaterThanOrEqual(30);
        expect(e.x + e.w / 2, `${id}: ${e.name}`).toBeLessThanOrEqual(180);
        expect(e.y, `${id}: ${e.name}`).toBeGreaterThanOrEqual(10);
        expect(e.y + e.h, `${id}: ${e.name}`).toBeLessThanOrEqual(label.y);
      }
      // the emblem takes the small sigil's place, and is drawn under the words
      expect(left.elements.filter((e) => / sigil$/.test(e.name ?? '')), id).toHaveLength(0);
      expect(left.elements.indexOf(art(id).at(-1)!), id).toBeLessThan(left.elements.indexOf(label));
    }
  });

  // ---- the spreads chapter ----
  const sp = text.spreads!;
  const bySlug = (slug: string) => applyEdits(allInfo[slug], allEdits[slug] ?? null).title;

  it('ends with the spreads chapter: a title spread, then two pages a layout, each on its own scene', () => {
    const start = at('lum-section-spreads-1');
    expect(start % 2).toBe(1);
    expect(pages[start - 1].name).toBe('King of Pentacles · reading');
    expect(pages.slice(start).map((p) => p.id)).toEqual(['lum-section-spreads-1', 'lum-section-spreads-2', ...sp.layouts.flatMap((q) => [`lum-section-layout-${q.id}-1`, `lum-section-layout-${q.id}-2`])]);
    expect(pages[start].elements[0]).toMatchObject({ type: 'image', assetId: `lum-${sp.opener.scene}-scene`, x: -3, y: -3, w: 426, h: 303 });
    expect(say(pages[start], 'Title')).toEqual([sp.opener.title]);
    sp.layouts.forEach((q, n) => {
      const i = at(`lum-section-layout-${q.id}-1`);
      expect(i).toBe(start + 2 + 2 * n);
      expect(pages[i].elements[0], q.title).toMatchObject({ type: 'image', assetId: `lum-${q.scene}-scene`, x: -3, y: -3, w: 426, h: 303 });
      expect(say(pages[i], 'Title')).toEqual([q.title]);
      // the contents and the chapter's own title spread both give the page it is on
      expect(Number(say(pages[2], `${q.title}: page`)[0]), q.title).toBe(i + 1);
      expect(Number(say(pages[start + 1], `${q.title}: page`)[0]), q.title).toBe(i + 1);
      // the title spread draws the layout in small: an outline for each place
      expect(pages[start + 1].elements.filter((e) => (e.name ?? '').startsWith(`${q.title}: place `)), q.title).toHaveLength(q.positions.length);
    });
    expect(Number(say(pages[2], `${sp.opener.title}: page`)[0])).toBe(start + 1);
  });

  it('lays each sample’s cards in their places, with the card’s own picture, name and page', () => {
    for (const q of sp.layouts) {
      const left = pages[at(`lum-section-layout-${q.id}-1`)];
      expect(q.cards).toHaveLength(q.positions.length);
      const shown = left.elements.filter((e) => e.type === 'image' && / card$/.test(e.name ?? ''));
      expect(shown.map((e) => (e.type === 'image' ? e.assetId : '')), q.title).toEqual(q.cards.map((c) => `lum-${c.slug}-card`));
      q.cards.forEach((c, i) => {
        const title = bySlug(c.slug), e = shown[i];
        // dealt upside down, a card is drawn upside down; the Celtic Cross's second card lies across the first
        expect(e.rotation, `${q.title}: ${title}`).toBe(q.shape === 'cross' && i === 1 ? 90 : c.reversed ? 180 : 0);
        expect(e.h / e.w).toBeCloseTo(1392 / 792, 3);
        // a card's picture prints sharply up to 92 mm wide
        expect(e.w).toBeLessThanOrEqual(92);
        expect(say(left, `Place ${i + 1}`)).toEqual([`${i + 1} · ${q.positions[i].name}`]);
        expect(say(left, `${title}: name`), title).toEqual([title]);
        const page = /(\d+)$/.exec(say(left, `${title}: page`)[0])!;
        expect(pages[Number(page[1]) - 1].name, title).toBe(`${title} · card`);
        expect(say(left, `${title}: page`)[0].startsWith(sp.reversed)).toBe(Boolean(c.reversed));
      });
      if (q.shape === 'cross') {
        const [c1, c2, c3, c4, c5, c6, c7, , , c10] = shown, mid = (e: typeof c1) => [e.x + e.w / 2, e.y + e.h / 2];
        expect(mid(c2)).toEqual(mid(c1));
        expect(mid(c3)[1]).toBeLessThan(mid(c1)[1]);
        expect(mid(c4)[1]).toBeGreaterThan(mid(c1)[1]);
        expect(mid(c5)[0]).toBeLessThan(mid(c1)[0]);
        expect(mid(c6)[0]).toBeGreaterThan(mid(c1)[0]);
        // the staff stands to the right, the seventh card at its foot
        expect(mid(c7)[0]).toBeGreaterThan(c6.x + c6.w);
        expect(mid(c10)[1]).toBeLessThan(mid(c7)[1]);
      }
      // everything but the scene and the title's shade is on the page, clear of the spine and above the page number
      for (const e of left.elements) if (!['Scene (both pages)', 'Title shade', 'Page number', 'Page number plate'].includes(e.name ?? '')) {
        expect(e.x, `${q.title}: ${e.name}`).toBeGreaterThanOrEqual(14);
        expect(e.x + e.w, `${q.title}: ${e.name}`).toBeLessThanOrEqual(189.1);
        expect(e.y + e.h, `${q.title}: ${e.name}`).toBeLessThanOrEqual(283.1);
      }
    }
  });

  it('says on the facing page what each place means, then reads the sample, inside the margins', () => {
    for (const q of sp.layouts) {
      const right = pages[at(`lum-section-layout-${q.id}-2`)];
      const words = right.elements.flatMap((e) => (e.type === 'text' ? [plain(e.html)] : [])).join(' | ');
      for (const s of [q.lead, ...q.positions.flatMap((p) => [p.name, p.text]), ...q.tips.flatMap((p) => [p.name, p.text]), ...(q.extra ? [q.extra.title, ...q.extra.rows.flat()] : []), q.question, ...q.reading, sp.positionsTitle, sp.sampleTitle]) expect(words, q.title).toContain(s);
      expect(right.elements.filter((e) => /^Marker \d+$/.test(e.name ?? '')).length, q.title).toBeGreaterThanOrEqual(q.positions.length);
      for (const e of right.elements) if (!(e.name ?? '').startsWith('Page number')) {
        expect(e.x, `${q.title}: ${e.name}`).toBeGreaterThanOrEqual(21);
        expect(e.x + e.w, `${q.title}: ${e.name}`).toBeLessThanOrEqual(196.1);
        expect(e.y, `${q.title}: ${e.name}`).toBeGreaterThanOrEqual(13.8);
        expect(e.y + e.h, `${q.title}: ${e.name}`).toBeLessThanOrEqual(283.1);
      }
      // the sample only reads cards that are in it
      for (const c of q.cards) expect(q.reading.join(' ').replace(/^The /, 'the '), `${q.title}: ${c.slug}`).toContain(bySlug(c.slug).replace(/^The /, ''));
    }
  });

  it('leaves the spreads chapter out of a book that lacks one of its cards', () => {
    const fewer = tarotBook(cards.filter((c) => c.slug !== 'cups-06'), { text, intro, assets }, { year: '2026' });
    expect((fewer.pages as DesignPage[]).some((p) => p.id.startsWith('lum-section-spreads') || p.id.startsWith('lum-section-layout'))).toBe(false);
    expect(fewer.pages).toHaveLength(pages.length - 2 - 8);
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
