import { describe, expect, it } from 'vitest';
import { flowSection, newBook } from '../src/model/defaults';
import { chaptersFromMarkdown } from '../src/model/migrate';
import {
  addEndnotes,
  chapterMarkdown,
  distributeNotes,
  endnotesMarkdown,
  endnotesSection,
  longNoteCount,
  noteProblems,
  parseNotes,
  removeEndnotes,
  sectionNotes,
} from '../src/model/notes';
import type { Book, FlowSection } from '../src/model/types';

const long = Array.from({ length: 80 }, (_, i) => `word${i}`).join(' ');

function book(...chapters: string[]): Book {
  const b = newBook({ meta: { title: 'T', subtitle: '', author: '', publisher: '', year: '2026', isbn: '' } });
  b.pages = chapters.map((md, i) => flowSection({ title: `Title ${i + 1}`, label: `Chapter ${i + 1}`, markdown: md, role: 'chapter', matter: 'body' }));
  return b;
}

describe('reading notes', () => {
  it('takes definitions out and keeps the order of first reference', () => {
    const p = parseNotes('Alpha[^b] beta[^a] gamma[^b].\n\n[^a]: First.\n[^b]: Second\n  carries on.\n');
    expect(p.body).toBe('Alpha[^b] beta[^a] gamma[^b].');
    expect(p.order).toEqual(['b', 'a']);
    expect(p.defs.get('b')).toBe('Second carries on.');
  });

  it('numbers notes 1, 2, 3 in each chapter', () => {
    const b = book('One[^x] two[^y].\n\n[^x]: X.\n\n[^y]: Y.', 'Three[^z].\n\n[^z]: Z.');
    const n1 = sectionNotes(b.pages[0] as FlowSection, b);
    const n2 = sectionNotes(b.pages[1] as FlowSection, b);
    expect(n1.map((n) => n.n)).toEqual([1, 2]);
    expect(n2.map((n) => [n.label, n.n])).toEqual([['z', 1]]);
  });

  it('sets references as superscript numbers and leaves a missing note visible', () => {
    const b = book('Here[^a] and there[^gone].\n\n[^a]: A note.');
    const { markdown, notes } = chapterMarkdown(b.pages[0] as FlowSection, b);
    expect(markdown).toBe('Here<sup class="fnref" data-fn="1">1</sup> and there[^gone].');
    expect(notes).toHaveLength(1);
    expect(noteProblems(b.pages[0] as FlowSection)).toEqual({ missing: ['gone'], unused: [] });
  });
});

describe('long notes', () => {
  it('stay at the foot of the page when the book has no Notes section', () => {
    const b = book(`Text[^1].\n\n[^1]: ${long}`);
    expect(sectionNotes(b.pages[0] as FlowSection, b)[0].kind).toBe('foot');
  });

  it('go to the Notes section under their chapter when there is one', () => {
    const b = book(`Text[^1] and[^2].\n\n[^1]: Short.\n\n[^2]: ${long}`, 'Plain.');
    addEndnotes(b);
    expect(longNoteCount(b)).toBe(1);
    const notes = sectionNotes(b.pages[0] as FlowSection, b);
    expect(notes.map((n) => n.kind)).toEqual(['foot', 'end']);
    expect(chapterMarkdown(b.pages[0] as FlowSection, b).markdown).toContain('<sup class="enref">2</sup>');
    const md = endnotesMarkdown(b);
    expect(md.startsWith('### Chapter 1: Title 1')).toBe(true);
    expect(md).toContain('<span class="en-n">2.</span> word0');
    // The section is set from the notes, whatever it holds itself.
    expect(chapterMarkdown(endnotesSection(b)!, b).markdown).toBe(md);
  });

  it('follow the book’s own limit', () => {
    const b = book(`Text[^1].\n\n[^1]: one two three four five six.`);
    addEndnotes(b);
    expect(longNoteCount(b)).toBe(0);
    b.notes = { footMaxWords: 5 };
    expect(longNoteCount(b)).toBe(1);
  });

  it('puts the Notes section in the back matter before a glossary', () => {
    const b = book('A[^1].\n\n[^1]: n');
    b.pages.push(flowSection({ title: 'Appendix', role: 'appendix', matter: 'back' }), flowSection({ title: 'Glossary', role: 'glossary', matter: 'back' }));
    addEndnotes(b);
    expect(b.pages.map((e) => (e.type === 'flow' ? e.title : ''))).toEqual(['Title 1', 'Appendix', 'Notes', 'Glossary']);
    expect(addEndnotes(b)).toBe(endnotesSection(b));
    removeEndnotes(b);
    expect(endnotesSection(b)).toBeUndefined();
  });
});

describe('manuscripts', () => {
  it('gives each chapter the notes it refers to', () => {
    const out = distributeNotes(['One[^1].', 'Two[^2] and[^1].\n\n[^1]: First.\n\n[^2]: Second.']);
    expect(out[0]).toBe('One[^1].\n\n[^1]: First.');
    expect(out[1]).toBe('Two[^2] and[^1].\n\n[^2]: Second.\n\n[^1]: First.');
  });

  it('when a Markdown manuscript is split into chapters', () => {
    const entries = chaptersFromMarkdown('# A\n\nAlpha[^1].\n\n# B\n\nBeta[^2].\n\n[^1]: Note one.\n[^2]: Note two.\n') as FlowSection[];
    expect(entries.map((e) => parseNotes(e.markdown).defs.size)).toEqual([1, 1]);
    expect(entries[1].markdown).toContain('[^2]: Note two.');
  });
});
