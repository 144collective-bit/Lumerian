import { ROLES, parseHeading, parseNumber } from '../model/matter';
import type { Matter, SectionRole } from '../model/types';

/** What the classifier sees of one section. Plain data, so it can be tested without a browser. */
export interface SectionFacts {
  types: string[];
  tocTitle: string;
  /** Texts of the headings at the top of the section, in order. */
  headings: string[];
  /** Plain text of the body (the start is enough). */
  text: string;
  words: number;
  images: number;
  file: string;
  /** Position in the book, 0..1. */
  position: number;
  /** Its sub-sections in the contents were split out: a part or division heading. */
  container?: boolean;
}

export interface Classified {
  role: SectionRole;
  matter: Matter;
  title: string;
  number: number | null;
  /** Keep it in the formatted book. */
  include: boolean;
  /** Why it was dropped or how it was recognised. */
  note: string;
}

const TYPE_ROLES: [string[], SectionRole][] = [
  [['cover'], 'other'],
  [['halftitlepage', 'halftitle'], 'half-title'],
  [['titlepage', 'fulltitle'], 'title'],
  [['copyright-page', 'imprint', 'copyright'], 'copyright'],
  [['dedication'], 'dedication'],
  [['epigraph'], 'epigraph'],
  [['toc', 'loi', 'lot', 'landmarks'], 'contents'],
  [['foreword'], 'foreword'],
  [['preface'], 'preface'],
  [['introduction'], 'introduction'],
  [['acknowledgments', 'acknowledgements'], 'acknowledgements'],
  [['prologue'], 'prologue'],
  [['part', 'volume', 'division'], 'part'],
  [['interlude'], 'interlude'],
  [['epilogue'], 'epilogue'],
  [['afterword', 'conclusion'], 'afterword'],
  [['appendix'], 'appendix'],
  [['endnotes', 'footnotes', 'rearnotes', 'notes'], 'notes'],
  [['glossary'], 'glossary'],
  [['bibliography'], 'bibliography'],
  [['index'], 'index'],
  [['colophon', 'uncopyright'], 'colophon'],
  [['contributors', 'z3998:biography'], 'about-author'],
  [['chapter'], 'chapter'],
];

const TITLE_ROLES: [RegExp, SectionRole][] = [
  [/^(table of )?contents$/i, 'contents'],
  [/^copyright/i, 'copyright'],
  [/^dedicat/i, 'dedication'],
  [/^epigraph/i, 'epigraph'],
  [/^foreword/i, 'foreword'],
  [/^preface|^author'?s note/i, 'preface'],
  [/^introduc/i, 'introduction'],
  [/^prologue/i, 'prologue'],
  [/^epilogue/i, 'epilogue'],
  [/^interlude/i, 'interlude'],
  [/^afterword|^postscript|^conclusion/i, 'afterword'],
  [/^acknowledg/i, 'acknowledgements'],
  [/^appendi/i, 'appendix'],
  [/^(end)?notes$|^notes (on|to)/i, 'notes'],
  [/^glossary/i, 'glossary'],
  [/^bibliograph|^references$|^further reading|^works cited|^sources$/i, 'bibliography'],
  [/^index$/i, 'index'],
  [/^about the authors?$|^about the illustrator/i, 'about-author'],
  [/^(also by|by the same author|other books by)/i, 'also-by'],
  [/^colophon/i, 'colophon'],
  [/^(part|book|volume)\s+([\w-]+)\b/i, 'part'],
];

const FILE_ROLES: [RegExp, SectionRole][] = [
  [/(^|[-_])half-?title/i, 'half-title'],
  [/(^|[-_])title-?page|^title\./i, 'title'],
  [/(^|[-_])copyright|^imprint/i, 'copyright'],
  [/(^|[-_])dedication/i, 'dedication'],
  [/(^|[-_])epigraph/i, 'epigraph'],
  [/(^|[-_])(toc|contents)\b/i, 'contents'],
  [/(^|[-_])cover\b/i, 'other'],
  [/(^|[-_])colophon|uncopyright/i, 'colophon'],
  [/(^|[-_])endnotes/i, 'notes'],
];

/** Pages made by whoever produced the ebook, not part of the book itself. */
const PRODUCER = /project gutenberg|standard ebooks|this ebook is the product of|produced by .* (distributed proofreading|online distributed)|www\.gutenberg\.org/i;

const SMALL_WORDS = new Set(['a', 'an', 'and', 'as', 'at', 'but', 'by', 'for', 'from', 'in', 'into', 'nor', 'of', 'on', 'or', 'over', 'the', 'to', 'up', 'with', 'upon', 'o\'er']);

/** "THE REAL PRINCESS" → "The Real Princess". Leaves mixed-case titles alone. */
export function tidyTitle(s: string): string {
  let t = s.replace(/\s+/g, ' ').trim().replace(/\.$/, '').replace(/^[\s:.—–-]+|[\s:—–-]+$/g, '');
  const letters = t.replace(/[^A-Za-z]/g, '');
  const upper = letters.replace(/[^A-Z]/g, '').length;
  if (letters.length > 2 && upper / letters.length > 0.6) {
    // Mostly capitals: title-case the words in capitals and leave the rest.
    t = t
      .split(' ')
      .map((w) => (w.replace(/[^A-Za-z]/g, '') === w.replace(/[^A-Za-z]/g, '').toUpperCase() ? w.toLowerCase() : w))
      .map((w, i, all) => {
        if (/^(i{1,3}|iv|v|vi{0,3}|ix|x{1,3}|xi{0,3}|xiv|xv|xvi{0,3}|xix|xx)[.:]?$/.test(w)) return w.toUpperCase(); // roman numerals
        if (i > 0 && i < all.length - 1 && SMALL_WORDS.has(w)) return w;
        return w.replace(/^([“"‘'(\[]*)(\p{L})/u, (_m, pre, c) => pre + c.toUpperCase()).replace(/([-’'])(\p{L})(?=\p{L}{2})/gu, (_m, sep, c) => sep + (sep === '-' ? c.toUpperCase() : c));
      })
      .join(' ')
      .replace(/([—–])(\p{L})/gu, (_m, d, c) => d + c.toUpperCase());
  }
  return t;
}

/** Turn the headings at the top of a section into a number and a title. */
export function readHeadings(headings: string[], tocTitle: string): { number: number | null; title: string; kind: 'chapter' | 'part' | null } {
  const hs = headings.map((h) => h.replace(/\s+/g, ' ').trim()).filter(Boolean);
  if (hs.length >= 2) {
    const a = parseHeading(hs[0]);
    if (a.number !== null && !a.title) return { number: a.number, title: tidyTitle(hs.slice(1).join(': ')), kind: a.kind };
    const n = parseNumber(hs[1]);
    if (n !== null && a.number === null && /^(chapter|part|book)$/i.test(hs[0])) return { number: n, title: tidyTitle(hs.slice(2).join(': ')), kind: /chapter/i.test(hs[0]) ? 'chapter' : 'part' };
  }
  const src = hs[0] ?? tocTitle;
  const h = parseHeading(src);
  if (h.number !== null && !h.title && tocTitle && tocTitle !== src) {
    const t = parseHeading(tocTitle);
    return { number: h.number, title: tidyTitle(t.title || ''), kind: h.kind ?? t.kind };
  }
  return { number: h.number, title: tidyTitle(h.title), kind: h.kind };
}

export function classify(f: SectionFacts): Classified {
  const head = readHeadings(f.headings, f.tocTitle);
  const titleText = (f.headings[0] ?? f.tocTitle ?? '').trim();
  const lowTitle = tidyTitle(f.tocTitle || titleText);
  let role: SectionRole | null = null;
  let how = '';

  // 1. Semantic markup.
  for (const t of f.types) {
    const hit = TYPE_ROLES.find(([names]) => names.includes(t.replace(/^z3998:/, '')) || names.includes(t));
    if (hit) {
      role = hit[1];
      how = `marked ${t}`;
      break;
    }
  }
  // 2. The title.
  if (!role || role === 'chapter') {
    const byTitle = TITLE_ROLES.find(([re]) => re.test(lowTitle) || re.test(titleText));
    if (byTitle && !(byTitle[1] === 'part' && role === 'chapter' && head.kind !== 'part')) {
      role = byTitle[1];
      how = 'by its title';
    }
  }
  if ((head.kind === 'part' || f.container) && (!role || role === 'chapter') && f.words < 400) {
    role = 'part';
    how = 'by its title';
  }
  // 3. The file name.
  if (!role) {
    const name = f.file.split('/').pop() ?? '';
    const byFile = FILE_ROLES.find(([re]) => re.test(name));
    if (byFile) {
      role = byFile[1];
      how = 'by its file name';
    }
  }
  // 4. The content.
  const text = f.text;
  if (!role) {
    if (f.words < 450 && /©|\(c\)\s*\d{4}|all rights reserved|isbn[\s:-]*[\dx-]{10}/i.test(text)) role = 'copyright';
    else if (f.words < 60 && f.images === 0 && /^(for|to)\s/i.test(text.trim()) && f.position < 0.2) role = 'dedication';
    else if (f.words < 140 && f.position < 0.2 && /(^|\n|\s)[—–-]\s?[A-Z][\w.' ]+$/.test(text.trim()) && !f.headings.length) role = 'epigraph';
    else if (f.words < 8 && f.images > 0 && f.position < 0.15) role = 'other';
    if (role) how = 'by its content';
  }
  if (!role) {
    role = f.headings.length || f.tocTitle ? 'chapter' : 'other';
    how = role === 'chapter' ? 'a numbered or titled section' : 'unrecognised';
  }

  // Matter: the book's own markup wins, else the role decides.
  let matter: Matter = ROLES[role].matter;
  if (f.types.includes('frontmatter')) matter = 'front';
  else if (f.types.includes('backmatter')) matter = 'back';
  else if (f.types.includes('bodymatter')) matter = ROLES[role].matter === 'body' ? 'body' : ROLES[role].matter;
  if (role === 'acknowledgements' && f.position < 0.4) matter = 'front';
  // A long "epigraph" (a page of extracts, a prefatory note) is prose, not an epigraph page.
  if ((role === 'epigraph' || role === 'dedication') && f.words > 400) {
    role = 'other';
    how += ', long enough to be prose';
  }
  if (role === 'other') matter = f.position < 0.1 ? 'front' : f.position > 0.9 ? 'back' : 'body';

  // What to drop by default.
  let include = true;
  let note = how;
  const isCover = f.types.includes('cover') || (/cover/i.test(f.file.split('/').pop() ?? '') && f.words < 40);
  if (isCover) {
    include = false;
    note = 'Ebook cover: the print book gets its own';
  } else if (role === 'title' || role === 'half-title') {
    include = false;
    note = 'Made fresh in the chosen style';
  } else if (role === 'contents') {
    include = false;
    note = 'Made fresh with page numbers';
  } else if (role === 'index') {
    include = false;
    note = 'Ebook index has no page numbers: build a print index in the Index list';
  } else if (PRODUCER.test(text) && (role === 'copyright' || role === 'colophon' || role === 'other' || f.words < 600 || /licen[cs]e/i.test(lowTitle))) {
    include = false;
    note = "Ebook producer's page";
  } else if (f.words === 0 && f.images === 0 && role !== 'part') {
    include = false;
    note = 'Empty';
  }

  let title = head.title;
  if (!title && role !== 'chapter' && role !== 'part') title = ROLES[role].label;
  if (role === 'copyright' || role === 'dedication' || role === 'epigraph') title = title || ROLES[role].label;
  return { role, matter, title, number: head.number, include, note };
}
