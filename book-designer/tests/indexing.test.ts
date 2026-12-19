import { describe, expect, it } from 'vitest';
import { flowSection, newBook } from '../src/model/defaults';
import {
  addIndexSection,
  compareTerms,
  findStrings,
  indexGroups,
  indexHtml,
  indexSection,
  type IndexHit,
  locators,
  newTerm,
  pageRange,
  removeIndexSection,
  suggestNames,
  termMatcher,
  termsFromLines,
} from '../src/model/indexing';
import { addEndnotes } from '../src/model/notes';
import type { Book } from '../src/model/types';

function book(...chapters: string[]): Book {
  const b = newBook({ meta: { title: 'T', subtitle: '', author: '', publisher: '', year: '2026', isbn: '' } });
  b.pages = chapters.map((md, i) => flowSection({ title: `Title ${i + 1}`, label: `Chapter ${i + 1}`, markdown: md, role: 'chapter', matter: 'body' }));
  return b;
}

const hit = (page: number, note = false, label = String(page)): IndexHit => ({ page, label, note, entryId: 'e', k: page });
const found = (terms: ReturnType<typeof newTerm>[], text: string) => termMatcher(terms).scan(text).map((f) => text.slice(f.start, f.end));

describe('what a term looks for', () => {
  it('uses its own words, else its subentry, else its heading and the name the right way round', () => {
    expect(findStrings(newTerm({ heading: 'Toad', find: ['Toad', 'Mr. Toad'] }))).toEqual(['Toad', 'Mr. Toad']);
    expect(findStrings(newTerm({ heading: 'Toad', sub: 'motor-cars' }))).toEqual(['motor-cars']);
    expect(findStrings(newTerm({ heading: 'Wollstonecraft, Mary' }))).toEqual(['Wollstonecraft, Mary', 'Mary Wollstonecraft']);
    expect(findStrings(newTerm({ heading: 'Water Rat', see: 'Rat' }))).toEqual([]);
  });

  it('matches whole words, plurals and possessives, any hyphen, and keeps capitals', () => {
    const rat = newTerm({ heading: 'Rat' });
    expect(found([rat], "The Rat's boat; the Rats; Ratty; a rat; Pirate.")).toEqual(["Rat's", 'Rats']);
    const car = newTerm({ heading: 'motor-car' });
    expect(found([car], 'A motor-car, a motorcar, a motor car and Motor-cars.')).toEqual(['motor-car', 'motorcar', 'motor car', 'Motor-cars']);
    const wood = newTerm({ heading: 'Wild Wood' });
    expect(found([wood], 'into the Wild\n  Wood they went')).toEqual(['Wild\n  Wood']);
  });

  it('takes the longest match and never overlaps', () => {
    const toad = newTerm({ heading: 'Toad' });
    const hall = newTerm({ heading: 'Toad Hall' });
    const m = termMatcher([toad, hall]);
    const text = 'Toad went home to Toad Hall.';
    expect(m.scan(text).map((f) => [text.slice(f.start, f.end), f.termId])).toEqual([
      ['Toad', toad.id],
      ['Toad Hall', hall.id],
    ]);
  });
});

describe('page references', () => {
  it('abbreviates ranges the Chicago way', () => {
    const cases: [string, string, string][] = [
      ['3', '10', '3–10'],
      ['71', '72', '71–72'],
      ['100', '104', '100–104'],
      ['101', '108', '101–8'],
      ['808', '833', '808–33'],
      ['321', '328', '321–28'],
      ['498', '532', '498–532'],
      ['1087', '1089', '1087–89'],
      ['1496', '1504', '1496–504'],
      ['xi', 'xiv', 'xi–xiv'],
    ];
    for (const [a, b, want] of cases) expect(pageRange(a, b)).toBe(want);
  });

  it('joins neighbouring pages, keeps one reference per page and marks notes', () => {
    const l = locators([hit(10), hit(11), hit(11), hit(12), hit(20), hit(30, true), hit(10, true)]);
    expect(l.map((x) => x.text)).toEqual(['10–12', '20', '30n']);
  });

  it('does not run roman pages into arabic ones', () => {
    const l = locators([hit(4, false, 'v'), hit(5, false, 'vi'), hit(6, false, '1')]);
    expect(l.map((x) => x.text)).toEqual(['v–vi', '1']);
  });
});

describe('the entries', () => {
  it('sorts word by word, ignoring case and accents', () => {
    const list = ['Newark', 'New York', 'new deal', 'Émile', 'Eliot'].sort(compareTerms);
    expect(list).toEqual(['Eliot', 'Émile', 'new deal', 'New York', 'Newark']);
  });

  it('builds headings, subentries, see and see also, by letter', () => {
    const toad = newTerm({ heading: 'Toad', seeAlso: 'Toad Hall' });
    const cars = newTerm({ heading: 'Toad', sub: 'and motor-cars' });
    const hall = newTerm({ heading: 'Toad Hall' });
    const water = newTerm({ heading: 'Water Rat', see: 'Rat' });
    const rat = newTerm({ heading: 'Rat' });
    const ghost = newTerm({ heading: 'Unicorn' });
    const hits = { [toad.id]: [hit(5), hit(6), hit(40)], [cars.id]: [hit(40)], [hall.id]: [hit(90)], [rat.id]: [hit(1)] };
    const groups = indexGroups([toad, cars, hall, water, rat, ghost], hits);
    expect(groups.map((g) => g.letter)).toEqual(['R', 'T', 'W']);
    const html = indexHtml(groups, (s) => s);
    expect(html).toContain('<p class="ix-e">Toad, <span class="ix-l">5–6</span>, <span class="ix-l">40</span></p>');
    expect(html).toContain('<p class="ix-s">and motor-cars, <span class="ix-l">40</span></p>');
    expect(html).toContain('<p class="ix-s"><em>See also</em> Toad Hall</p>');
    expect(html).toContain('<p class="ix-e">Water Rat. <em>See</em> Rat</p>');
    expect(html).not.toContain('Unicorn');
  });

  it('puts see also on the heading line when there are no subentries, and splits only on semicolons', () => {
    const wood = newTerm({ heading: 'Wild Wood', seeAlso: 'Weasels; Badger, Mr.' });
    const html = indexHtml(indexGroups([wood], { [wood.id]: [hit(3)] }), (s) => s);
    expect(html).toContain('Wild Wood, <span class="ix-l">3</span>; <em>see also</em> Badger, Mr.; Weasels');
  });
});

describe('in the book', () => {
  it('adds one index section at the back, after the notes, and removes it', () => {
    const b = book('One', 'Two[^1]\n\n[^1]: ' + Array.from({ length: 80 }, () => 'w').join(' '));
    addEndnotes(b);
    const s = addIndexSection(b);
    expect(addIndexSection(b)).toBe(s);
    expect(b.pages[b.pages.length - 1]).toBe(s);
    expect(s.generated).toBe('index');
    expect(indexSection(b)).toBe(s);
    removeIndexSection(b);
    expect(indexSection(b)).toBeUndefined();
  });

  it('suggests names used often in mid-sentence', () => {
    const b = book(
      'Then the Mole met the Rat. The Rat and Mr. Badger talked. They saw Mr. Badger and the Rat at Toad Hall. ' +
        'Later Mr. Badger left Toad Hall, and the Mole stayed at Toad Hall. The Mole was happy.',
    );
    const names = suggestNames(b).map((n) => n.name);
    expect(names).toEqual(expect.arrayContaining(['Rat', 'Mr. Badger', 'Toad Hall', 'Mole']));
    expect(names).not.toContain('Then');
  });

  it('reads pasted lines with subentries', () => {
    const t = termsFromLines('Rousseau\n\neducation > of girls\n  Milton, John ');
    expect(t.map((x) => [x.heading, x.sub])).toEqual([
      ['Rousseau', undefined],
      ['education', 'of girls'],
      ['Milton, John', undefined],
    ]);
  });
});
