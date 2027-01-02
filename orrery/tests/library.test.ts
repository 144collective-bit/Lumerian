// The Library's built data (public/library, from scripts/build-library.mjs) is complete and consistent.
import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { refOf, blockOf, parseRef, refLabel, whereLabel } from '../src/library/refs';
import { breakable } from '../src/library/data';

const pub = join(import.meta.dirname, '..', 'public');
const index = JSON.parse(readFileSync(join(pub, 'library', 'index.json'), 'utf8'));
const search = JSON.parse(readFileSync(join(pub, 'library', 'search.json'), 'utf8'));

describe('chapter and verse', () => {
  const books = index.books;
  const ch = (vol: string, id: string) => books.find((b: { id: string }) => b.id === vol).chapters.find((c: { id: string }) => c.id === id);
  const verse = (vol: string, id: string, block: number) => JSON.parse(readFileSync(join(pub, 'library', 'text', vol, `${id}.json`), 'utf8')).blocks[block];
  it('finds the block of a reference, and the reference of a block, for every verse', () => {
    for (const vol of books.filter((b: { id: string }) => b.id.startsWith('kjv'))) for (const c of vol.chapters) {
      const blocks = JSON.parse(readFileSync(join(pub, 'library', 'text', vol.id, `${c.id}.json`), 'utf8')).blocks;
      expect(c.vs.length).toBe(c.chs);
      let chapter = c.chs > 1 ? 0 : 1;
      blocks.forEach((b: { t: string; v?: number }, i: number) => {
        if (b.t === 'h') chapter++;
        expect(refOf(c, i), `${c.title} block ${i}`).toEqual({ ch: chapter, v: b.v ?? 0 });
        expect(blockOf(c, chapter, b.v ?? 0)).toBe(i);
      });
    }
  });
  it('reads typed references, with short names and ordinals', () => {
    const at = (q: string) => { const f = parseRef(books, q); return f ? [f.label, verse(f.book.id, f.book.chapters[f.i].id, f.block).x.slice(0, 28)] : null; };
    expect(at('john 3:16')).toEqual(['John 3:16', 'For God so loved the world, ']);
    expect(at('Ps 23.4')?.[0]).toBe('Psalm 23:4');
    expect(at('ps 23')).toEqual(['Psalm 23', 'Psalm 23']);
    expect(at('gen 1 1')).toEqual(['Genesis 1:1', 'In the beginning God created']);
    expect(at('1 cor 13:13')?.[0]).toBe('1 Corinthians 13:13');
    expect(at('II Kings 2:11')?.[0]).toBe('2 Kings 2:11');
    expect(at('1jn 4:8')?.[0]).toBe('1 John 4:8');
    expect(at('jude 5')?.[0]).toBe('Jude 5');
    expect(at('song 2:1')?.[0]).toBe('Song of Solomon 2:1');
    expect(at('rev 22:21')?.[0]).toBe('Revelation 22:21');
    expect(at('isaiah 53')?.[0]).toBe('Isaiah 53');
    expect(at('jonah 1:1')?.[0]).toBe('Jonah 1:1');
  });
  it('turns away what is not a reference, or is past the end of a book or chapter', () => {
    for (const q of ['hermes', 'chapter 7', 'mars 3', 'the 7 seals', 'john', 'john 22', 'john 3:37', 'ps 151', 'jude 26', 'john 3:0', 'a 1', '1877']) expect(parseRef(books, q), q).toBeNull();
  });
  it('labels a place in words', () => {
    expect(whereLabel(ch('kjv1', 'psalms'), 322)).toBe('Psalm 23:4');
    expect(whereLabel(ch('kjv2', 'jude'), 0)).toBe('Jude 1');
    expect(whereLabel(ch('hall', 'preface'), 3)).toBe('Preface');
    expect(refLabel(ch('kjv2', 'john'), { ch: 3, v: 0 })).toBe('John 3');
  });
});

describe('library data', () => {
  it('holds the six volumes', () => {
    expect(index.books.map((b: { id: string }) => b.id)).toEqual(['hall', 'bullinger', 'isis1', 'isis2', 'kjv1', 'kjv2']);
  });
  it('holds the whole King James Bible: 66 books, 1,189 chapters, 31,102 verses, each numbered from 1', () => {
    const vols = index.books.filter((b: { id: string }) => b.id.startsWith('kjv'));
    expect(vols.map((v: { chapters: unknown[] }) => v.chapters.length)).toEqual([39, 27]);
    let chapters = 0, verses = 0;
    for (const v of vols) for (const c of v.chapters) {
      const body = JSON.parse(readFileSync(join(pub, 'library', 'text', v.id, `${c.id}.json`), 'utf8'));
      chapters += c.chs;
      let want = 1;
      for (const b of body.blocks) {
        if (b.t === 'h') { want = 1; continue; }
        expect(b.v, `${c.title} ${b.x.slice(0, 30)}`).toBe(want++); verses++;
      }
      // a book of one chapter has no chapter heading
      expect(body.blocks.filter((b: { t: string }) => b.t === 'h').length).toBe(c.chs > 1 ? c.chs : 0);
    }
    expect([chapters, verses]).toEqual([1189, 31102]);
    const text = (id: string, book: string, i: number) => JSON.parse(readFileSync(join(pub, 'library', 'text', id, `${book}.json`), 'utf8')).blocks[i].x;
    expect(text('kjv1', 'genesis', 1)).toBe('In the beginning God created the heaven and the earth.');
    expect(text('kjv2', 'jude', 0)).toMatch(/^Jude, the servant of Jesus Christ/);
  });
  for (const book of index.books) {
    it(`${book.short}: every chapter has its text, pages in order and its plate`, () => {
      expect(book.chapters.length).toBeGreaterThan(10);
      const ids = new Set();
      for (const c of book.chapters) {
        expect(ids.has(c.id), c.id).toBe(false); ids.add(c.id);
        expect(c.title.length).toBeGreaterThan(2);
        if (c.at != null) expect(c.to).toBeGreaterThanOrEqual(c.at);   // a book of the Bible has no printed pages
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

describe('very long words in a chapter', () => {
  it('break to fit the page instead of pushing it off the side', () => {
    const css = readFileSync(join(import.meta.dirname, '..', 'src', 'library', 'library.css'), 'utf8');
    expect(css).toMatch(/^\.text p, \.text h2 \{[^}]*overflow-wrap: anywhere/m);
  });
  it('let a very long number break after its commas, with its text unchanged', () => {
    const intro = JSON.parse(readFileSync(join(pub, 'library', 'text', 'hall', 'introduction.json'), 'utf8')).blocks[15].x;
    const out = breakable(intro);
    expect(out).toContain('1,273,<wbr>726,<wbr>838,');
    expect(out.replace(/<wbr>/g, '')).toBe(intro);
  });
  it('leave ordinary numbers whole', () => {
    for (const x of ['2,000 years', '1,273,726 stars', 'pages 1, 2, 3, 4, 5']) expect(breakable(x)).toBe(x);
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

describe('the buttons at the end of a chapter', () => {
  const src = (f: string) => readFileSync(join(import.meta.dirname, '..', 'src', 'library', f), 'utf8');
  it('grow with a long chapter title instead of letting it spill out', () => {
    const rule = src('library.css').match(/^\.text \.end \.box \{([^}]*)\}/m)![1];
    expect(rule).toMatch(/[; ]height: auto/); expect(rule).toMatch(/min-height: 44px/);
  });
  it('never leave an arrow on a line of its own', () => {
    const end = src('reader.ts').match(/<div class="end">.*<\/div>/)![0];
    expect(end).toContain('←&nbsp;'); expect(end).toContain('&nbsp;→');
  });
});

describe('the contents list on an upright tablet', () => {
  const css = readFileSync(join(import.meta.dirname, '..', 'src', 'library', 'room.css'), 'utf8');
  it('draws its columns in, so the longest title does not push it off the side', () => {
    const tablet = css.slice(css.indexOf('/* an upright tablet'));
    expect(tablet).toMatch(/@media \(min-width: 768px\) and \(max-width: 1023px\) \{\s*\.toc \.row \{ grid-template-columns: 2\.2em 1fr auto 54px;[^}]*\}\s*\.toc \.mn \{ display: none; \}/);
  });
  it('lets "Continue" go on to a line of its own after a long word', () => {
    expect(css).toMatch(/\.toc \.cur \.tt::after \{ display: inline-block;/);
  });
});
