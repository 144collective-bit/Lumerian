import { describe, expect, it } from 'vitest';
import { classify, readHeadings, tidyTitle, type SectionFacts } from '../src/epub/classify';
import { flowSection, newBook } from '../src/model/defaults';
import { applyHouseStyle, HOUSE_STYLES, relabel } from '../src/model/houseStyles';
import { chapterLabel, numberWords, parseHeading, parseNumber, publisherOrder, roman } from '../src/model/matter';
import { getProfile } from '../src/profiles';

describe('chapter numbers', () => {
  it('writes and reads numbers in every form', () => {
    expect(roman(14)).toBe('XIV');
    expect(roman(1999)).toBe('MCMXCIX');
    expect(numberWords(21)).toBe('Twenty-one');
    expect(numberWords(7)).toBe('Seven');
    expect(parseNumber('XII')).toBe(12);
    expect(parseNumber('twenty-one')).toBe(21);
    expect(parseNumber('the Twelfth')).toBe(12);
    expect(parseNumber('IIII')).toBeNull(); // not a well-formed numeral
    expect(parseNumber('Mix')).toBeNull();
  });

  it('labels chapters in each house way', () => {
    expect(chapterLabel(3, 'chapter-words')).toBe('Chapter Three');
    expect(chapterLabel(3, 'chapter-number')).toBe('Chapter 3');
    expect(chapterLabel(3, 'roman')).toBe('III');
    expect(chapterLabel(3, 'none')).toBe('');
  });

  it('splits headings into number and title', () => {
    expect(parseHeading('Chapter 12: The Ice')).toEqual({ number: 12, title: 'The Ice', kind: 'chapter' });
    expect(parseHeading('CHAPTER XII')).toEqual({ number: 12, title: '', kind: 'chapter' });
    expect(parseHeading('XII. The Ice')).toMatchObject({ number: 12, title: 'The Ice' });
    expect(parseHeading('Part Two — The Sea')).toMatchObject({ number: 2, title: 'The Sea', kind: 'part' });
    expect(parseHeading('Chapter 1. Loomings.')).toMatchObject({ number: 1, title: 'Loomings.' });
    expect(parseHeading('Mix and Match')).toMatchObject({ number: null, title: 'Mix and Match' });
  });

  it('reads heading groups the way ebooks write them', () => {
    expect(readHeadings(['I', 'The River Bank'], '')).toMatchObject({ number: 1, title: 'The River Bank' });
    expect(readHeadings(['190', 'A FOUR-LEAVED CLOVER'], '')).toMatchObject({ number: 190, title: 'A Four-Leaved Clover' });
    expect(readHeadings([], 'Chapter 3: The Wild Wood')).toMatchObject({ number: 3, title: 'The Wild Wood' });
    expect(readHeadings(['Chapter', 'Seven', 'Night'], '')).toMatchObject({ number: 7, title: 'Night' });
  });

  it('tidies shouting titles and leaves the rest alone', () => {
    expect(tidyTitle('THE KING OF THE GOLDEN RIVER')).toBe('The King of the Golden River');
    expect(tidyTitle('FAIRY STORIES—MODERN FANTASTIC TALES')).toBe('Fairy Stories—Modern Fantastic Tales');
    expect(tidyTitle('PART IV')).toBe('Part IV');
    expect(tidyTitle('Loomings.')).toBe('Loomings');
    expect(tidyTitle('A Tale of NASA')).toBe('A Tale of NASA');
  });
});

describe('publisher order', () => {
  it('sorts front and back matter and keeps the text in its own order', () => {
    const items = [
      { role: 'chapter', matter: 'body', k: 'c1' },
      { role: 'index', matter: 'back', k: 'idx' },
      { role: 'preface', matter: 'front', k: 'pre' },
      { role: 'chapter', matter: 'body', k: 'c2' },
      { role: 'notes', matter: 'back', k: 'notes' },
      { role: 'dedication', matter: 'front', k: 'ded' },
      { role: 'copyright', matter: 'front', k: 'cop' },
      { role: 'acknowledgements', matter: 'front', k: 'ack' },
      { role: 'part', matter: 'body', k: 'p2' },
    ] as const;
    expect(publisherOrder([...items]).map((i) => i.k)).toEqual(['cop', 'ded', 'pre', 'ack', 'c1', 'c2', 'p2', 'notes', 'idx']);
  });
});

const facts = (f: Partial<SectionFacts>): SectionFacts => ({ types: [], tocTitle: '', headings: [], text: 'Some text.', words: 1500, images: 0, file: 'x.xhtml', position: 0.5, ...f });

describe('section recognition', () => {
  it('trusts semantic markup first', () => {
    expect(classify(facts({ types: ['chapter', 'bodymatter'], headings: ['I', 'The River Bank'] }))).toMatchObject({ role: 'chapter', matter: 'body', number: 1, title: 'The River Bank', include: true });
    expect(classify(facts({ types: ['endnotes', 'backmatter'], headings: ['Endnotes'] }))).toMatchObject({ role: 'notes', matter: 'back' });
    expect(classify(facts({ types: ['part'], headings: ['Part One'], words: 0 }))).toMatchObject({ role: 'part', include: true });
  });

  it('recognises sections by title, file name and content', () => {
    expect(classify(facts({ tocTitle: 'Acknowledgments', position: 0.95 }))).toMatchObject({ role: 'acknowledgements', matter: 'back' });
    expect(classify(facts({ tocTitle: 'Acknowledgments', position: 0.05 }))).toMatchObject({ role: 'acknowledgements', matter: 'front' });
    expect(classify(facts({ headings: ['Foreword'] }))).toMatchObject({ role: 'foreword', matter: 'front' });
    expect(classify(facts({ file: 'text/dedication.xhtml', words: 6, text: 'For Anna.', position: 0.05 }))).toMatchObject({ role: 'dedication' });
    expect(classify(facts({ words: 60, text: 'Copyright © 2021 A. Writer. All rights reserved. ISBN 978-1-23456-789-7', position: 0.05 }))).toMatchObject({ role: 'copyright', include: true });
    expect(classify(facts({ words: 5, text: 'For my mother.', position: 0.04 }))).toMatchObject({ role: 'dedication' });
  });

  it('drops what the print book makes fresh or should not carry', () => {
    expect(classify(facts({ types: ['toc'] }))).toMatchObject({ role: 'contents', include: false });
    expect(classify(facts({ types: ['titlepage'], words: 4 }))).toMatchObject({ role: 'title', include: false });
    expect(classify(facts({ types: ['cover'], words: 0, images: 1 }))).toMatchObject({ include: false });
    expect(classify(facts({ types: ['imprint'], words: 190, text: 'This ebook is the product of many hours of hard work by volunteers for Standard Ebooks.' }))).toMatchObject({ include: false });
  });

  it('treats a long "epigraph" as prose', () => {
    expect(classify(facts({ types: ['epigraph', 'frontmatter'], words: 3400, position: 0.02 }))).toMatchObject({ role: 'other', matter: 'front' });
  });

  it('makes a part of a short divider whose sections were split out', () => {
    expect(classify(facts({ headings: ['Section IV', 'Fairy Stories'], words: 7, container: true }))).toMatchObject({ role: 'part', title: 'Fairy Stories', number: 4 });
  });
});

describe('house styles', () => {
  it('restyles a book: styles, margins, labels, drop caps and small text', () => {
    const profile = getProfile('');
    const b = newBook();
    b.pages = [
      flowSection({ title: 'One', role: 'chapter', number: 1 }),
      flowSection({ title: 'Notes', role: 'notes' }),
      flowSection({ title: 'Preface', role: 'preface', matter: 'front' }),
    ];
    for (const hs of HOUSE_STYLES) {
      applyHouseStyle(b, hs, profile);
      expect(b.design?.houseStyle).toBe(hs.id);
      expect(b.styles['chapter-label']).toBeDefined();
      expect(b.styles.body.font).toBe(hs.styles.body!.font);
      // Margins clear the printer's quiet area everywhere.
      expect(b.margins.inside).toBeGreaterThanOrEqual(profile.interior.quiet.spine);
      expect(b.margins.outside).toBeGreaterThanOrEqual(profile.interior.quiet.outer);
      const [ch, notes, pre] = b.pages as ReturnType<typeof flowSection>[];
      expect(ch.label).toBe(chapterLabel(1, hs.design.chapterLabel));
      expect(ch.dropCap).toBe(hs.design.dropCaps);
      expect(pre.dropCap).toBe(hs.design.dropCaps);
      expect(notes.dropCap).toBe(false);
      expect(notes.small).toBe(true);
    }
    b.design!.chapterLabel = 'none';
    relabel(b);
    expect((b.pages[0] as ReturnType<typeof flowSection>).label).toBe('');
  });
});
