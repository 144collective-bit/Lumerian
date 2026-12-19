import type { Book, BookDesign, Matter, PageEntry, SectionRole } from './types';

interface RoleInfo {
  label: string;
  matter: Matter;
  /** Position within its matter, from the Chicago Manual of Style order. Body roles keep their own order. */
  order: number;
  /** Starts on a right-hand page. */
  recto: boolean;
}

export const ROLES: Record<SectionRole, RoleInfo> = {
  'half-title': { label: 'Half-title', matter: 'front', order: 10, recto: true },
  'also-by': { label: 'Also by', matter: 'front', order: 11, recto: false },
  frontispiece: { label: 'Frontispiece', matter: 'front', order: 12, recto: false },
  title: { label: 'Title page', matter: 'front', order: 13, recto: true },
  copyright: { label: 'Copyright', matter: 'front', order: 14, recto: false },
  dedication: { label: 'Dedication', matter: 'front', order: 15, recto: true },
  epigraph: { label: 'Epigraph', matter: 'front', order: 16, recto: true },
  contents: { label: 'Contents', matter: 'front', order: 17, recto: true },
  foreword: { label: 'Foreword', matter: 'front', order: 19, recto: true },
  preface: { label: 'Preface', matter: 'front', order: 20, recto: true },
  acknowledgements: { label: 'Acknowledgements', matter: 'back', order: 61, recto: true },
  introduction: { label: 'Introduction', matter: 'front', order: 22, recto: true },
  prologue: { label: 'Prologue', matter: 'body', order: 30, recto: true },
  part: { label: 'Part', matter: 'body', order: 31, recto: true },
  chapter: { label: 'Chapter', matter: 'body', order: 32, recto: true },
  interlude: { label: 'Interlude', matter: 'body', order: 33, recto: true },
  epilogue: { label: 'Epilogue', matter: 'body', order: 40, recto: true },
  afterword: { label: 'Afterword', matter: 'back', order: 60, recto: true },
  appendix: { label: 'Appendix', matter: 'back', order: 62, recto: true },
  notes: { label: 'Notes', matter: 'back', order: 63, recto: true },
  glossary: { label: 'Glossary', matter: 'back', order: 64, recto: true },
  bibliography: { label: 'Bibliography', matter: 'back', order: 65, recto: true },
  index: { label: 'Index', matter: 'back', order: 66, recto: true },
  'about-author': { label: 'About the author', matter: 'back', order: 67, recto: true },
  colophon: { label: 'Colophon', matter: 'back', order: 69, recto: false },
  other: { label: 'Other', matter: 'body', order: 50, recto: true },
};

export const ROLE_LIST = Object.keys(ROLES) as SectionRole[];

/** Roles whose pages are set in the smaller text style. */
export const SMALL_TEXT_ROLES: SectionRole[] = ['notes', 'bibliography', 'index', 'glossary', 'colophon', 'copyright'];

/** Roles that open like a chapter, with a drop cap and small-caps lead. */
export const OPENER_ROLES: SectionRole[] = ['chapter', 'prologue', 'epilogue', 'interlude', 'introduction', 'foreword', 'preface', 'afterword'];

export function matterOf(e: PageEntry): Matter {
  if (e.matter) return e.matter;
  return e.role ? ROLES[e.role].matter : 'body';
}

export interface Orderable {
  role: SectionRole;
  matter: Matter;
}

/**
 * Put sections in publisher order: front matter in the standard sequence,
 * the main text in its own order, then back matter in the standard sequence.
 * Sections of the same kind keep their original order.
 */
export function publisherOrder<T extends Orderable>(items: T[]): T[] {
  const rank = (it: T): number => {
    if (it.matter === 'body') return 0; // the main text keeps the author's sequence
    if (it.role === 'acknowledgements') return it.matter === 'front' ? 21 : 61;
    if (it.role !== 'other' && ROLES[it.role].matter === it.matter) return ROLES[it.role].order;
    return it.matter === 'front' ? 23 : 68; // anything else goes last in its matter
  };
  const m = { front: 0, body: 1, back: 2 };
  return items
    .map((it, i) => ({ it, a: m[it.matter], r: rank(it), i }))
    .sort((x, y) => x.a - y.a || x.r - y.r || x.i - y.i)
    .map((x) => x.it);
}

// ---------- chapter numbers ----------

const ONES = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

export function numberWords(n: number): string {
  if (n < 20) return ONES[n] || String(n);
  if (n < 100) return TENS[Math.floor(n / 10)] + (n % 10 ? `-${ONES[n % 10].toLowerCase()}` : '');
  if (n < 1000) return `${ONES[Math.floor(n / 100)]} Hundred${n % 100 ? ` and ${numberWords(n % 100).toLowerCase()}` : ''}`;
  return String(n);
}

export function roman(n: number): string {
  const map: [number, string][] = [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];
  let out = '';
  for (const [v, s] of map) while (n >= v) (out += s), (n -= v);
  return out;
}

export function parseRoman(s: string): number | null {
  // Numerals are written all in capitals or all in lower case; "Mix" and "Civil" are words.
  if (!/^[MDCLXVI]+$/.test(s) && !/^[mdclxvi]+$/.test(s)) return null;
  const v: Record<string, number> = { I: 1, V: 5, X: 10, L: 50, C: 100, D: 500, M: 1000 };
  const u = s.toUpperCase();
  let n = 0;
  for (let i = 0; i < u.length; i++) n += v[u[i]] < (v[u[i + 1]] ?? 0) ? -v[u[i]] : v[u[i]];
  return roman(n) === u ? n : null;
}

const WORD_VALUES: Record<string, number> = Object.fromEntries([
  ...ONES.map((w, i) => [w.toLowerCase(), i]),
  ...TENS.map((w, i) => [w.toLowerCase(), i * 10]),
  ...['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth', 'eleventh', 'twelfth'].map((w, i) => [w, i + 1]),
].filter(([w]) => w));

export function parseNumberWord(s: string): number | null {
  const parts = s.toLowerCase().replace(/^the\s+/, '').split(/[\s-]+/);
  let n = 0;
  for (const p of parts) {
    if (!(p in WORD_VALUES)) return null;
    n += WORD_VALUES[p];
  }
  return n || null;
}

/** A number written as digits, roman numerals or words. */
export function parseNumber(s: string): number | null {
  const t = s.trim().replace(/[.:]$/, '');
  if (/^\d+$/.test(t)) return parseInt(t, 10);
  return parseRoman(t) ?? parseNumberWord(t);
}

/**
 * Split a heading such as "Chapter 12: The Ice", "CHAPTER XII", "XII. The Ice",
 * "Chapter the Twelfth" or "12" into its number and title.
 */
export function parseHeading(text: string): { number: number | null; title: string; kind: 'chapter' | 'part' | null } {
  const t = text.replace(/\s+/g, ' ').trim();
  const m = t.match(/^(chapter|ch\.|part|book|section)\s+(?:the\s+)?([\w-]+(?:[\s-](?:one|two|three|four|five|six|seven|eight|nine))?)\b\.?\s*(?:[:.—–\-]\s*)?(.*)$/i);
  if (m) {
    const n = parseNumber(m[2]);
    if (n !== null) {
      const kind = /^part|^book/i.test(m[1]) ? 'part' : 'chapter';
      return { number: n, title: m[3].trim(), kind };
    }
  }
  const lead = t.match(/^([0-9]+|[MDCLXVI]+)(?:[.:—–\-]\s*|\s+(?=[A-Z“"‘']))(.*)$/);
  if (lead) {
    const n = parseNumber(lead[1]);
    if (n !== null && lead[2].trim()) return { number: n, title: lead[2].trim(), kind: null };
  }
  const only = parseNumber(t);
  if (only !== null && t.length < 24) return { number: only, title: '', kind: null };
  return { number: null, title: t, kind: null };
}

/** The label over a chapter heading in a book's chosen style. */
export function chapterLabel(n: number | undefined, style: BookDesign['chapterLabel'], word = 'Chapter'): string {
  if (!n) return '';
  switch (style) {
    case 'chapter-words':
      return `${word} ${numberWords(n)}`;
    case 'chapter-number':
      return `${word} ${n}`;
    case 'words':
      return numberWords(n);
    case 'number':
      return String(n);
    case 'roman':
      return roman(n);
    default:
      return '';
  }
}
