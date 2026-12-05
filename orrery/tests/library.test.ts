// The Library's built data (public/library, from scripts/build-library.mjs) is complete and consistent.
import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const pub = join(import.meta.dirname, '..', 'public');
const index = JSON.parse(readFileSync(join(pub, 'library', 'index.json'), 'utf8'));
const search = JSON.parse(readFileSync(join(pub, 'library', 'search.json'), 'utf8'));

describe('library data', () => {
  it('holds the four volumes', () => {
    expect(index.books.map((b: { id: string }) => b.id)).toEqual(['hall', 'bullinger', 'isis1', 'isis2']);
  });
  for (const book of index.books) {
    it(`${book.short}: every chapter has its text, pages in order and its plate`, () => {
      expect(book.chapters.length).toBeGreaterThan(10);
      const ids = new Set();
      for (const c of book.chapters) {
        expect(ids.has(c.id), c.id).toBe(false); ids.add(c.id);
        expect(c.title.length).toBeGreaterThan(2);
        expect(c.to).toBeGreaterThanOrEqual(c.at);
        const file = join(pub, 'library', 'text', book.id, `${c.id}.json`);
        expect(existsSync(file), file).toBe(true);
        const body = JSON.parse(readFileSync(file, 'utf8'));
        expect(body.blocks.length).toBeGreaterThan(0);
        for (const b of body.blocks) if (b.t === 'img') expect(existsSync(join(pub, b.src)), b.src).toBe(true);
        if (c.plate) expect(existsSync(join(pub, c.plate)), c.plate).toBe(true);
      }
      if (book.cover) expect(existsSync(join(pub, book.cover))).toBe(true);
    });
  }
  it('indexes every chapter for search', () => {
    const chapters = index.books.reduce((s: number, b: { chapters: unknown[] }) => s + b.chapters.length, 0);
    expect(search.c.length).toBe(chapters);
    expect(search.p.length).toBeGreaterThan(8000);
  });
  it('reflows Hall’s PDF text into sentences, without running heads or split words', () => {
    const body = JSON.parse(readFileSync(join(pub, 'library', 'text', 'hall', 'alchemy-and-its-exponents.json'), 'utf8'));
    const text = body.blocks.filter((b: { t: string }) => b.t === 'p').map((b: { x: string }) => b.x).join(' ');
    expect(text.startsWith('Is the transmutation of base metals into gold possible?')).toBe(true);
    expect(text).not.toMatch(/THE SECRET TEACHINGS OF ALL AGES/);
    expect(text).not.toMatch(/\b[a-z]+- [a-z]+\b.*\bbeati- fied\b/);
    expect(text).toContain('beatified in 1622');
  });
});

describe('links from the sky', () => {
  const sky = JSON.parse(readFileSync(new URL('../public/library/sky.json', import.meta.url), 'utf8'));
  const index = JSON.parse(readFileSync(new URL('../public/library/index.json', import.meta.url), 'utf8'));
  it('opens each sign at Bullinger’s chapter on it first', () => {
    expect(Object.keys(sky.sign)).toHaveLength(12);
    expect(sky.sign.Virgo[0]).toMatchObject({ b: 'bullinger', t: 'Virgo' });
    expect(sky.sign.Capricorn[0]).toMatchObject({ b: 'bullinger', t: 'Capricornus' });
  });
  it('points every link at a chapter and paragraph that exist', () => {
    for (const list of [...Object.values(sky.sign), ...Object.values(sky.body)] as { b: string; c: string; p: number; x: string }[][]) {
      for (const l of list) {
        const ch = index.books.find((b: { id: string }) => b.id === l.b)?.chapters.find((c: { id: string }) => c.id === l.c);
        expect(ch, `${l.b}/${l.c}`).toBeTruthy();
        const text = JSON.parse(readFileSync(new URL(`../public/library/text/${l.b}/${l.c}.json`, import.meta.url), 'utf8'));
        expect(text.blocks[l.p], `${l.b}/${l.c}#${l.p}`).toBeTruthy();
        expect(l.x.length).toBeGreaterThan(20);
      }
    }
  });
  it('sends the Sun to Hall’s chapter on it', () => {
    expect(sky.body.sun[0].t).toBe('The Sun, A Universal Deity');
  });
});

describe('sky passages', () => {
  it('keeps the digits of real numbers while dropping footnote marks', () => {
    const sky = JSON.parse(readFileSync(new URL('../public/library/sky.json', import.meta.url), 'utf8'));
    const all = [...Object.values(sky.sign), ...Object.values(sky.body)].flat() as { x: string }[];
    expect(all.some((l) => l.x.includes('2,000 years'))).toBe(true);
    expect(all.every((l) => !/\d, years/.test(l.x))).toBe(true);
    expect(sky.sign.Aries[0].x).toContain('into Aries, slew a Ram');
  });
});

describe('links for aspects', () => {
  const pairs = JSON.parse(readFileSync(new URL('../public/library/sky-pairs.json', import.meta.url), 'utf8'));
  it('keys each pair by its two bodies in alphabetical order', () => {
    for (const k of Object.keys(pairs)) { const [a, b] = k.split('|'); expect(a < b, k).toBe(true); }
  });
  it('gives the great pairs a passage that speaks of both', () => {
    expect(pairs['jupiter|saturn'][0].x).toMatch(/Jupiter/);
    expect(pairs['jupiter|saturn'][0].x).toMatch(/Saturn/);
    expect(pairs['moon|sun'].length).toBeGreaterThan(0);
  });
  it('points every pair link at a paragraph that exists', () => {
    for (const list of Object.values(pairs) as { b: string; c: string; p: number }[][]) {
      for (const l of list) {
        const text = JSON.parse(readFileSync(new URL(`../public/library/text/${l.b}/${l.c}.json`, import.meta.url), 'utf8'));
        expect(text.blocks[l.p], `${l.b}/${l.c}#${l.p}`).toBeTruthy();
      }
    }
  });
});
