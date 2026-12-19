import { escapeHtml, flowSection } from './defaults';
import { ROLES } from './matter';
import type { Book, FlowSection } from './types';

/**
 * Notes in a chapter's Markdown use footnote syntax: a reference `[^label]` in
 * the text and a definition `[^label]: The note.` on its own line, usually at
 * the end. Notes are numbered 1, 2, 3 in each chapter in the order they are
 * referenced. Short ones are set at the foot of the page; when the book has a
 * Notes section made from its notes, longer ones go there instead, under the
 * chapter they belong to.
 */

export type NoteKind = 'foot' | 'end';

export interface NoteInfo {
  label: string;
  n: number;
  /** The note's Markdown (inline). */
  text: string;
  kind: NoteKind;
  words: number;
}

export interface ParsedNotes {
  /** The chapter's Markdown without note definitions. */
  body: string;
  defs: Map<string, string>;
  /** Labels in the order they are first referenced. */
  order: string[];
}

const DEF = /^\[\^([^\]\s]+)\]:[ \t]*(.*(?:\n(?:[ ]{2,}|\t)\S.*)*)\n?/gm;
const REF = /(?<!\\)\[\^([^\]\s]+)\](?!:)/g;

export const DEFAULT_FOOT_MAX_WORDS = 60;

export function parseNotes(markdown: string): ParsedNotes {
  const defs = new Map<string, string>();
  const body = markdown
    .replace(DEF, (_, label: string, text: string) => {
      defs.set(label, text.replace(/\n\s+/g, ' ').trim());
      return '';
    })
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  const order: string[] = [];
  for (const m of body.matchAll(REF)) if (!order.includes(m[1])) order.push(m[1]);
  return { body, defs, order };
}

export const hasNotes = (markdown: string) => /(?<!\\)\[\^[^\]\s]+\]/.test(markdown);

export const noteWords = (s: string) => (s.replace(/<[^>]+>|[*_`]/g, ' ').match(/[\p{L}\p{N}’']+/gu) ?? []).length;

export const footMaxWords = (book: Book) => book.notes?.footMaxWords ?? DEFAULT_FOOT_MAX_WORDS;

/** The Notes section made from the book's long notes, if it has one. */
export const endnotesSection = (book: Book) => book.pages.find((e): e is FlowSection => e.type === 'flow' && e.generated === 'endnotes');

/** A chapter's notes, numbered, each marked for the foot of the page or the Notes section. */
export function sectionNotes(section: FlowSection, book: Book, parsed = parseNotes(section.markdown)): NoteInfo[] {
  if (section.generated) return [];
  const toBack = Boolean(endnotesSection(book));
  const max = footMaxWords(book);
  return parsed.order
    .filter((label) => parsed.defs.has(label))
    .map((label, i) => {
      const text = parsed.defs.get(label)!;
      const w = noteWords(text);
      return { label, n: i + 1, text, words: w, kind: toBack && w > max ? 'end' : 'foot' };
    });
}

/**
 * Replace a chapter's note references for output. `mark` writes each
 * reference; a reference with no definition is left as typed so it shows.
 */
export function withRefs(parsed: ParsedNotes, notes: NoteInfo[], mark: (note: NoteInfo) => string): string {
  const byLabel = new Map(notes.map((n) => [n.label, n]));
  return parsed.body.replace(REF, (m, label: string) => {
    const note = byLabel.get(label);
    return note ? mark(note) : m;
  });
}

/** A chapter's Markdown ready to set: references as superscript numbers, definitions taken out. */
export function chapterMarkdown(section: FlowSection, book: Book): { markdown: string; notes: NoteInfo[] } {
  if (section.generated === 'endnotes') return { markdown: endnotesMarkdown(book), notes: [] };
  if (!hasNotes(section.markdown)) return { markdown: section.markdown, notes: [] };
  const parsed = parseNotes(section.markdown);
  const notes = sectionNotes(section, book, parsed);
  const markdown = withRefs(parsed, notes, (n) => (n.kind === 'foot' ? `<sup class="fnref" data-fn="${n.n}">${n.n}</sup>` : `<sup class="enref">${n.n}</sup>`));
  return { markdown, notes };
}

/** How a chapter is headed in the Notes section: "Chapter Three: The Wild Wood". */
export function noteHeading(section: FlowSection): string {
  return [section.label, section.title].filter(Boolean).join(': ') || 'Untitled chapter';
}

/** The Notes section's text: each chapter's long notes under its heading, with their numbers. */
export function endnotesMarkdown(book: Book, mark: (section: FlowSection, note: NoteInfo) => string = (_, n) => `<span class="en-n">${n.n}.</span> ${n.text}`): string {
  const parts: string[] = [];
  for (const e of book.pages) {
    if (e.type !== 'flow' || e.generated || !hasNotes(e.markdown)) continue;
    const long = sectionNotes(e, book).filter((n) => n.kind === 'end');
    if (!long.length) continue;
    parts.push(`### ${escapeHtml(noteHeading(e)).replace(/[*_[\]]/g, '\\$&')}`);
    for (const n of long) parts.push(mark(e, n));
  }
  return parts.join('\n\n');
}

/** Notes problems to report: references without a note, notes never referenced. */
export function noteProblems(section: FlowSection): { missing: string[]; unused: string[] } {
  if (section.generated || !section.markdown.includes('[^')) return { missing: [], unused: [] };
  const p = parseNotes(section.markdown);
  return { missing: p.order.filter((l) => !p.defs.has(l)), unused: [...p.defs.keys()].filter((l) => !p.order.includes(l)) };
}

/** How many of the book's notes are long enough to go to the back. */
export function longNoteCount(book: Book): number {
  const max = footMaxWords(book);
  let n = 0;
  for (const e of book.pages) {
    if (e.type !== 'flow' || e.generated || !hasNotes(e.markdown)) continue;
    const p = parseNotes(e.markdown);
    for (const label of p.order) if (p.defs.has(label) && noteWords(p.defs.get(label)!) > max) n++;
  }
  return n;
}

export const noteCount = (book: Book) =>
  book.pages.reduce((n, e) => {
    if (e.type !== 'flow' || e.generated || !hasNotes(e.markdown)) return n;
    const p = parseNotes(e.markdown);
    return n + p.order.filter((l) => p.defs.has(l)).length;
  }, 0);

/**
 * Give the book a Notes section for its long notes, in the back matter where
 * publishers put notes (after any appendix, before a glossary or index).
 */
export function addEndnotes(book: Book): FlowSection {
  const have = endnotesSection(book);
  if (have) return have;
  const notes = flowSection({
    title: 'Notes',
    label: '',
    markdown: '',
    showTitle: true,
    role: 'notes',
    matter: 'back',
    startOnRight: true,
    inToc: true,
    dropCap: false,
    small: true,
    generated: 'endnotes',
    chrome: { folio: true, header: true },
  });
  const order = ROLES.notes.order;
  let at = book.pages.findIndex((e) => e.matter === 'back' && e.role && ROLES[e.role].order > order);
  if (at < 0) at = book.pages.length;
  book.pages.splice(at, 0, notes);
  return notes;
}

export function removeEndnotes(book: Book): void {
  book.pages = book.pages.filter((e) => !(e.type === 'flow' && e.generated === 'endnotes'));
}

/**
 * A manuscript split into chapters keeps its note definitions wherever they
 * were written, often all at the end. Give each chapter the notes it refers to.
 */
export function distributeNotes(chapters: string[]): string[] {
  if (!chapters.some(hasNotes)) return chapters;
  const parsed = chapters.map(parseNotes);
  const all = new Map<string, string>();
  for (const p of parsed) for (const [k, v] of p.defs) if (!all.has(k)) all.set(k, v);
  return parsed.map((p, i) => {
    if (!hasNotes(chapters[i]) && !p.defs.size) return chapters[i];
    const defs = p.order.filter((l) => all.has(l)).map((l) => `[^${l}]: ${p.defs.get(l) ?? all.get(l)}`);
    return defs.length ? `${p.body}\n\n${defs.join('\n\n')}` : p.body;
  });
}
