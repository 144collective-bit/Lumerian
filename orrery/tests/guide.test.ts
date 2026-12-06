import { describe, it, expect } from 'vitest';
import { GUIDE, find, resolve, search, type Book } from '../src/guide/index';
import { SPREADS } from '../src/spreads';
import { DECK } from '../src/correspondences';

const books: Book[] = ['astrology', 'tarot'];
const words = (n: { body: { p: string[] }[] }) => n.body.flatMap((b) => b.p).join(' ').split(/\s+/).length;
const all = books.flatMap((book) => GUIDE[book].flatMap((section) => section.nodes.map((node) => ({ book, section, node }))));

describe('the guide', () => {
  it('has every section and entry it promises', () => {
    const ids = (book: Book, s: string) => GUIDE[book].find((x) => x.id === s)!.nodes.map((n) => n.id);
    expect(ids('astrology', 'planets')).toEqual(['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto', 'chiron', 'node', 'lilith', 'asteroids']);
    expect(ids('astrology', 'signs')).toHaveLength(12);
    expect(ids('astrology', 'houses')).toHaveLength(12);
    expect(ids('astrology', 'aspects')).toEqual(['conjunction', 'sextile', 'square', 'trine', 'opposition', 'minor', 'orbs', 'patterns']);
    expect(ids('astrology', 'elements')).toHaveLength(8);
    expect(ids('astrology', 'dignities')).toHaveLength(8);
    expect(ids('astrology', 'cycles')).toHaveLength(7);
    expect(ids('astrology', 'reading')).toHaveLength(7);
    expect(ids('tarot', 'majors')).toHaveLength(22);
    for (const s of ['wands', 'cups', 'swords', 'pentacles']) expect(ids('tarot', s)).toHaveLength(14);
    expect(ids('tarot', 'structure')).toHaveLength(20);
    expect(ids('tarot', 'reading')).toHaveLength(9);
    expect(ids('tarot', 'spreads')).toEqual(SPREADS.map((s) => s.id));
    expect(ids('tarot', 'history')).toHaveLength(6);
  });

  it('has a full written entry for every one of the 78 cards', () => {
    const cards = all.filter((x) => x.node.kind === 'card');
    expect(cards.map((x) => x.node.id).sort()).toEqual(DECK.map((c) => c.slug).sort());
    for (const { node } of cards) {
      expect(node.body.map((b) => b.h), node.id).toContain('The picture');
      expect(words(node), node.id).toBeGreaterThan(250);
    }
  });

  it('gives every entry a title, a summary and real depth', () => {
    for (const { node, section } of all) {
      expect(node.title, node.id).toBeTruthy();
      expect(node.kicker, `${section.id}/${node.id}`).toBeTruthy();
      expect(words(node), `${section.id}/${node.id}`).toBeGreaterThan(180);
    }
    for (const book of books) for (const s of GUIDE[book]) expect(s.intro.length, s.id).toBeGreaterThan(0);
  });

  it('links only to entries that exist', () => {
    const every = (['astrology', 'tarot', 'alchemy'] as Book[]).flatMap((book) => GUIDE[book].flatMap((section) => section.nodes.map((node) => ({ book, section, node }))));
    for (const { node, section } of every) for (const p of node.see ?? []) expect(resolve(p), `${section.id}/${node.id} -> ${p}`).not.toBeNull();
  });

  it('describes every position of every spread', () => {
    for (const s of SPREADS) {
      const n = find('tarot', `spreads/${s.id}`).node!;
      const list = n.body.find((b) => b.h === 'The positions')!.p;
      expect(list).toHaveLength(s.positions.length);
      for (const line of list) expect(line.length, s.id).toBeGreaterThan(60);
      if (s.at.length) {
        expect(s.at).toHaveLength(s.positions.length);
        expect(new Set(s.at.map((a) => a.join())).size, s.id).toBe(s.at.length);
        for (const [c, r] of s.at) { expect(c * 2 % 1).toBe(0); expect(r * 2 % 1).toBe(0); expect(c).toBeLessThanOrEqual(s.cols); }
      }
    }
  });

  it('keeps to the house style: no long dashes, exclamation marks or markup', () => {
    for (const { node, section } of all) {
      const text = [node.title, node.kicker, ...node.body.flatMap((b) => [b.h ?? '', ...b.p]), ...(node.facts ?? []).flat()].join('\n');
      expect(/[–—!<>]/.test(text), `${section.id}/${node.id}`).toBe(false);
    }
  });

  it('finds entries by search and by path', () => {
    expect(search('astrology', 'saturn')[0].node.id).toBe('saturn');
    expect(search('tarot', 'tower')[0].node.id).toBe('major-16');
    expect(search('tarot', 'zzzz')).toHaveLength(0);
    expect(find('astrology', 'planets/mars').node?.title).toBe('Mars');
    expect(find('astrology', 'planets/nowhere').node).toBeUndefined();
    expect(resolve('nonsense/x/y')).toBeNull();
  });
});

describe('the alchemy book', () => {
  const ids = (s: string) => GUIDE.alchemy.find((x) => x.id === s)!.nodes.map((n) => n.id);
  it('has its sections and entries', () => {
    expect(GUIDE.alchemy.map((s) => s.id)).toEqual(['lessons', 'elements', 'principles', 'metals', 'work', 'tarot', 'practice']);
    expect(ids('elements').slice(0, 4)).toEqual(['fire', 'air', 'water', 'earth']);
    expect(ids('metals')).toEqual(['lead', 'tin', 'iron', 'gold', 'copper', 'quicksilver', 'silver']);
    expect(ids('practice')).toEqual(['my-elements', 'map', 'my-work', 'method', 'flashcards', 'quiz']);
    for (const s of GUIDE.alchemy) for (const n of s.nodes) { expect(n.kicker, n.id).toBeTruthy(); expect(words(n), n.id).toBeGreaterThan(40); }
  });
  it('is linked from the planets, the elements and the suits', () => {
    expect(find('astrology', 'planets/saturn').node!.see).toContain('alchemy/metals/lead');
    expect(find('astrology', 'elements/water').node!.see).toContain('alchemy/elements/water');
    expect(find('tarot', 'structure/cups').node!.see).toContain('alchemy/elements/water');
    expect(find('tarot', 'majors/major-13').node!.see).toContain('alchemy/work/nigredo');
  });
  it('finds alchemy entries in its search', () => {
    expect(search('alchemy', 'nigredo')[0].node.id).toBe('nigredo');
  });
});

describe('the Library in the Alchemy book', () => {
  it('links only to entries that exist, and to chapters the Library has', async () => {
    const { readFileSync } = await import('node:fs');
    const all = JSON.parse(readFileSync('public/library/alchemy.json', 'utf8')) as Record<string, { b: string; c: string }[]>;
    const index = JSON.parse(readFileSync('public/library/index.json', 'utf8')) as { books: { id: string; chapters: { id: string }[] }[] };
    expect(Object.keys(all).length).toBeGreaterThan(15);
    for (const [path, list] of Object.entries(all)) {
      expect(resolve(`alchemy/${path}`), path).toBeTruthy();
      for (const l of list) expect(index.books.find((b) => b.id === l.b)?.chapters.some((c) => c.id === l.c), `${path} → ${l.b}/${l.c}`).toBe(true);
    }
  });
});

describe('Library search', () => {
  it('folds case, quotes and accents without changing length', async () => {
    const { fold } = await import('../src/library/data');
    for (const s of ['Éther and the Philosopher’s “Stone”', 'Pythagoré, ÆTHER', 'naïve']) expect(fold(s).length).toBe(s.length);
    expect(fold('Éther')).toBe('ether');
    expect(fold('Philosopher’s')).toBe("philosopher's");
  });
  it('matches terms at the start of words only, and marks where they are', async () => {
    const { fold, termRe, hitRanges } = await import('../src/library/data');
    const t = fold('The heart of art: artists, parts and Art.');
    expect(termRe(['art']).test(fold('the heart and parts'))).toBe(false);
    expect(hitRanges(t, ['art']).map(([a, z]) => t.slice(a, z))).toEqual(['art', 'art', 'art']);
    expect(hitRanges(t, ['art']).map(([a]) => a)).toEqual([13, 18, 37]);
  });
});
