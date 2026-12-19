import { escapeHtml, flowSection, uid } from './defaults';
import { ROLES } from './matter';
import type { Book, FlowSection, IndexTerm } from './types';

/**
 * The book's index: a list of terms the designer finds in the text itself.
 * Each term is a main heading, or a subentry under one, with the words to
 * look for. After layout every place a term is found becomes a page
 * reference, set Chicago style: "Mole, 12, 45–48; see also Rat".
 */

// ---------- finding terms in text ----------

/** What a term looks for: its own words, or its subentry, or its heading (also as "First Last" for "Last, First"). */
export function findStrings(t: IndexTerm): string[] {
  const own = t.find.map((s) => s.trim()).filter(Boolean);
  if (own.length) return own;
  if (t.see && !t.sub) return [];
  const base = (t.sub || t.heading).trim();
  if (!base) return [];
  const inv = !t.sub && base.match(/^([^,]+),\s*([^,]+)$/);
  return inv ? [base, `${inv[2]} ${inv[1]}`] : [base];
}

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * A pattern for one search string. Whole words only, any run of spaces, either
 * apostrophe, a hyphen matching "motor-car", "motorcar" and "motor car", and the plural or possessive of the last word. A string with a
 * capital letter matches with that capital; an all-lowercase one in any case.
 */
export function termSource(s: string): string {
  const body = esc(s.trim())
    .replace(/\s+/g, '\\s+')
    .replace(/['’]/g, "['’]")
    .replace(/-/g, '(?:[-‐‑]|\\s+)?');
  const plural = /[\p{L}]$/u.test(s.trim()) ? "(?:e?s|['’]s)?" : '';
  return `(?<![\\p{L}\\p{N}])${body}${plural}(?![\\p{L}\\p{N}])`;
}

export const caseSensitive = (s: string) => /\p{Lu}/u.test(s);

export interface Matcher {
  /** Find every term in a run of text: non-overlapping, longest first. */
  scan(text: string): { start: number; end: number; termId: string }[];
  empty: boolean;
}

const matcherCache = new Map<string, Matcher>();

export function termMatcher(terms: IndexTerm[]): Matcher {
  const key = JSON.stringify(terms.map((t) => [t.id, findStrings(t)]));
  const hit = matcherCache.get(key);
  if (hit) return hit;
  const parts: { src: string; termId: string; cs: boolean; len: number }[] = [];
  const seen = new Set<string>();
  for (const t of terms)
    for (const s of findStrings(t)) {
      const id = `${caseSensitive(s) ? s : s.toLowerCase()}`;
      if (seen.has(id)) continue; // the first term with these words keeps them
      seen.add(id);
      parts.push({ src: termSource(s), termId: t.id, cs: caseSensitive(s), len: s.length });
    }
  parts.sort((a, b) => b.len - a.len);
  const build = (list: typeof parts, flags: string) => (list.length ? { re: new RegExp(list.map((p) => `(${p.src})`).join('|'), flags), ids: list.map((p) => p.termId) } : null);
  const sets = [build(parts.filter((p) => p.cs), 'gu'), build(parts.filter((p) => !p.cs), 'giu')].filter(Boolean) as { re: RegExp; ids: string[] }[];
  const m: Matcher = {
    empty: !sets.length,
    scan(text) {
      const found: { start: number; end: number; termId: string }[] = [];
      for (const { re, ids } of sets) {
        re.lastIndex = 0;
        for (let x = re.exec(text); x; x = re.exec(text)) {
          const g = x.findIndex((v, i) => i > 0 && v !== undefined);
          found.push({ start: x.index, end: x.index + x[0].length, termId: ids[g - 1] });
          if (!x[0].length) re.lastIndex++;
        }
      }
      found.sort((a, b) => a.start - b.start || b.end - a.end);
      const out: typeof found = [];
      let upTo = -1;
      for (const f of found) if (f.start >= upTo) {
        out.push(f);
        upTo = f.end;
      }
      return out;
    },
  };
  if (matcherCache.size > 20) matcherCache.clear();
  matcherCache.set(key, m);
  return m;
}

const SKIP = new Set(['SUP', 'SCRIPT', 'STYLE', 'HEADER', 'H1', 'CODE', 'svg', 'SVG']);
const SKIP_CLASS = /\b(noteref|fn-n|en-n|ix-cols|ix)\b/;

/**
 * Wrap every place a term is found in `root` in `<span class="ix" data-ix
 * data-k>`, numbering them from `k`. Returns the next number. Chapter titles,
 * note numbers and the index itself are left alone.
 */
export function markIndex(root: Element, m: Matcher, k = 0): number {
  if (m.empty) return k;
  const doc = root.ownerDocument;
  const walk = doc.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, {
    acceptNode(n) {
      if (n.nodeType === Node.TEXT_NODE) return NodeFilter.FILTER_ACCEPT;
      const e = n as Element;
      if (SKIP.has(e.tagName) || SKIP_CLASS.test(e.getAttribute('class') ?? '') || e.getAttribute('role') === 'doc-backlink') return NodeFilter.FILTER_REJECT;
      return NodeFilter.FILTER_SKIP;
    },
  });
  const texts: Text[] = [];
  for (let n = walk.nextNode(); n; n = walk.nextNode()) texts.push(n as Text);
  for (const t of texts) {
    const s = t.nodeValue ?? '';
    const found = m.scan(s);
    if (!found.length) continue;
    const frag = doc.createDocumentFragment();
    let at = 0;
    for (const f of found) {
      if (f.start > at) frag.appendChild(doc.createTextNode(s.slice(at, f.start)));
      const span = doc.createElement('span');
      span.className = 'ix';
      span.setAttribute('data-ix', f.termId);
      span.setAttribute('data-k', String(k++));
      span.textContent = s.slice(f.start, f.end);
      frag.appendChild(span);
      at = f.end;
    }
    if (at < s.length) frag.appendChild(doc.createTextNode(s.slice(at)));
    t.replaceWith(frag);
  }
  return k;
}

// ---------- page references ----------

/** One place a term was found, after layout. */
export interface IndexHit {
  /** Physical page, counted from 0. */
  page: number;
  /** The number printed on that page. */
  label: string;
  /** In a footnote. */
  note: boolean;
  entryId: string;
  k: number;
}

export interface Locator {
  text: string;
  /** The first place it refers to, for links. */
  first: IndexHit;
}

const isRoman = (s: string) => /^[ivxlcdm]+$/i.test(s);

/**
 * Chicago's abbreviated page ranges: 3–10, 71–72, 100–104, 101–8, 321–28,
 * 498–532, 1087–89. Roman numerals stay in full.
 */
export function pageRange(a: string, b: string): string {
  const full = `${a}–${b}`;
  if (!/^\d+$/.test(a) || !/^\d+$/.test(b) || a.length !== b.length) return full;
  const x = Number(a);
  if (x < 100 || x % 100 === 0) return full;
  let diff = 0;
  while (diff < a.length && a[diff] === b[diff]) diff++;
  if (diff === 0) return full;
  // 101–109 of a hundred: only the part that changes. Otherwise at least two digits.
  const keep = x % 100 < 10 ? b.length - diff : Math.max(2, b.length - diff);
  return `${a}–${b.slice(b.length - keep).replace(/^0+(?=\d)/, '')}`;
}

/** Page references for a term: one per page, consecutive pages joined into ranges, notes marked "n". */
export function locators(hits: IndexHit[]): Locator[] {
  const text = hits.filter((h) => !h.note && h.label);
  const notes = hits.filter((h) => h.note && h.label);
  const byPage = new Map<number, IndexHit>();
  for (const h of text) if (!byPage.has(h.page)) byPage.set(h.page, h);
  const pages = [...byPage.keys()].sort((a, b) => a - b);
  const out: { at: number; loc: Locator }[] = [];
  for (let i = 0; i < pages.length; ) {
    let j = i;
    while (j + 1 < pages.length && pages[j + 1] === pages[j] + 1 && isRoman(byPage.get(pages[j + 1])!.label) === isRoman(byPage.get(pages[i])!.label)) j++;
    const a = byPage.get(pages[i])!;
    const b = byPage.get(pages[j])!;
    out.push({ at: pages[i], loc: { text: i === j ? a.label : pageRange(a.label, b.label), first: a } });
    i = j + 1;
  }
  const notePages = new Set<number>();
  for (const h of notes) {
    if (byPage.has(h.page) || notePages.has(h.page)) continue;
    notePages.add(h.page);
    out.push({ at: h.page + 0.5, loc: { text: `${h.label}n`, first: h } });
  }
  return out.sort((a, b) => a.at - b.at).map((o) => o.loc);
}

// ---------- the entries ----------

const collator = new Intl.Collator('en', { sensitivity: 'base', numeric: true });
const sortWords = (s: string) =>
  s
    .replace(/<[^>]+>|[*_]/g, '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, '')
    .trim()
    .split(/\s+/);

/** Word-by-word order, as Chicago prefers: "New York" before "Newark". */
export function compareTerms(a: string, b: string): number {
  const x = sortWords(a);
  const y = sortWords(b);
  for (let i = 0; i < Math.min(x.length, y.length); i++) {
    const c = collator.compare(x[i], y[i]);
    if (c) return c;
  }
  return x.length - y.length || collator.compare(a, b);
}

export interface IndexEntry {
  heading: string;
  /** Anchor for cross-references to this heading. */
  slug: string;
  locs: Locator[];
  see: string[];
  seeAlso: string[];
  subs: { text: string; locs: Locator[] }[];
}

export interface IndexGroup {
  letter: string;
  entries: IndexEntry[];
}

const headKey = (s: string) => s.trim().toLowerCase().replace(/\s+/g, ' ');
export const slugOf = (s: string) => `ixe-${sortWords(s).join('-').replace(/[^\p{L}\p{N}-]/gu, '') || 'x'}`;

/** Cross-references are separated by semicolons, since headings can hold commas ("Badger, Mr."). */
export const splitRefs = (s: string | undefined) => (s ?? '').split(';').map((x) => x.trim()).filter(Boolean);

/** The book's index, grouped by letter, from its terms and where each was found. */
export function indexGroups(terms: IndexTerm[], hits: Record<string, IndexHit[]>): IndexGroup[] {
  type Raw = { heading: string; hits: IndexHit[]; see: string[]; seeAlso: string[]; subs: Map<string, { text: string; hits: IndexHit[] }> };
  const raw = new Map<string, Raw>();
  for (const t of terms) {
    if (!t.heading.trim()) continue;
    const key = headKey(t.heading);
    let e = raw.get(key);
    if (!e) raw.set(key, (e = { heading: t.heading.trim(), hits: [], see: [], seeAlso: [], subs: new Map() }));
    const found = hits[t.id] ?? [];
    if (t.sub?.trim()) {
      const sk = headKey(t.sub);
      const sub = e.subs.get(sk) ?? { text: t.sub.trim(), hits: [] };
      sub.hits.push(...found);
      e.subs.set(sk, sub);
      continue;
    }
    if (t.see?.trim()) e.see.push(...splitRefs(t.see).filter((x) => !e!.see.includes(x)));
    else e.hits.push(...found);
    for (const x of splitRefs(t.seeAlso)) if (!e.seeAlso.includes(x)) e.seeAlso.push(x);
  }
  const list: IndexEntry[] = [];
  for (const r of raw.values()) {
    const subs = [...r.subs.values()].map((s) => ({ text: s.text, locs: locators(s.hits) })).filter((s) => s.locs.length);
    const e: IndexEntry = { heading: r.heading, slug: slugOf(r.heading), locs: r.see.length ? [] : locators(r.hits), see: r.see, seeAlso: r.seeAlso, subs };
    // A heading that leads nowhere is left out.
    if (!e.locs.length && !e.see.length && !e.subs.length && !e.seeAlso.length) continue;
    e.subs.sort((a, b) => compareTerms(a.text, b.text));
    e.see.sort(compareTerms);
    e.seeAlso.sort(compareTerms);
    list.push(e);
  }
  list.sort((a, b) => compareTerms(a.heading, b.heading));
  const groups: IndexGroup[] = [];
  for (const e of list) {
    const c = sortWords(e.heading)[0]?.[0] ?? '';
    const letter = /\p{L}/u.test(c) ? c.toUpperCase() : '';
    const last = groups[groups.length - 1];
    if (last && last.letter === letter) last.entries.push(e);
    else groups.push({ letter, entries: [e] });
  }
  return groups;
}

/**
 * The index as HTML, ready for a page or an ebook. `inline` sets a heading's
 * own Markdown (italics for titles); `loc` writes a page reference, `xref`
 * a cross-reference, so the ebook can link them.
 */
export function indexHtml(
  groups: IndexGroup[],
  inline: (md: string) => string,
  loc: (l: Locator) => string = (l) => `<span class="ix-l">${l.text}</span>`,
  xref: (heading: string, text: string) => string = (_, text) => text,
  idFor: (e: IndexEntry) => string = () => '',
): string {
  const refs = (locs: Locator[]) => locs.map(loc).join(', ');
  const xs = (list: string[]) => list.map((h) => xref(h, inline(h))).join('; ');
  const out: string[] = [];
  for (const g of groups) {
    const rows: string[] = [];
    for (const e of g.entries) {
      const head = inline(e.heading);
      const id = idFor(e);
      let line = head;
      if (e.locs.length) line += `, ${refs(e.locs)}`;
      if (e.see.length && !e.locs.length && !e.subs.length) line += `. <em>See</em> ${xs(e.see)}`;
      else if (e.see.length) line += `; <em>see</em> ${xs(e.see)}`;
      if (e.seeAlso.length && !e.subs.length) line += `${e.locs.length || e.see.length ? ';' : '.'} <em>see also</em> ${xs(e.seeAlso)}`;
      rows.push(`<p class="ix-e"${id ? ` id="${id}"` : ''}>${line}</p>`);
      for (const s of e.subs) rows.push(`<p class="ix-s">${inline(s.text)}, ${refs(s.locs)}</p>`);
      if (e.seeAlso.length && e.subs.length) rows.push(`<p class="ix-s"><em>See also</em> ${xs(e.seeAlso)}</p>`);
    }
    out.push(`${g.letter ? `<p class="ix-letter">${escapeHtml(g.letter)}</p>` : ''}${rows.join('')}`);
  }
  return out.join('');
}

// ---------- the book ----------

export const indexTerms = (book: Book): IndexTerm[] => book.index?.terms ?? [];

export const indexSection = (book: Book) => book.pages.find((e): e is FlowSection => e.type === 'flow' && e.generated === 'index');

export function newTerm(init: Partial<IndexTerm> = {}): IndexTerm {
  return { id: uid('t'), heading: '', find: [], ...init };
}

/** Give the book an Index section at the back, where publishers put it: after notes and bibliography, before an author's note. */
export function addIndexSection(book: Book): FlowSection {
  const have = indexSection(book);
  if (have) return have;
  const ix = flowSection({
    title: 'Index',
    label: '',
    markdown: '',
    showTitle: true,
    role: 'index',
    matter: 'back',
    startOnRight: true,
    inToc: true,
    dropCap: false,
    small: true,
    generated: 'index',
    chrome: { folio: true, header: true },
  });
  const order = ROLES.index.order;
  let at = book.pages.findIndex((e) => e.matter === 'back' && e.role && ROLES[e.role].order > order);
  if (at < 0) at = book.pages.length;
  book.pages.splice(at, 0, ix);
  return ix;
}

export function removeIndexSection(book: Book): void {
  book.pages = book.pages.filter((e) => !(e.type === 'flow' && e.generated === 'index'));
}

// ---------- suggestions ----------

const NOT_NAMES = new Set(
  'I Mr Mrs Ms Dr Sir Lady Lord Miss St The A An And But Or Nor For So Yet If Then When While Where What Who Why How This That These Those It Its He She They We You His Her Their Our Your My Me Him Them Us Oh O Yes No Not All Some Any Each Every One Two Three Chapter Part Book Volume Section Page Monday Tuesday Wednesday Thursday Friday Saturday Sunday January February March April May June July August September October November December There Here Now Well Ah Alas Even Still At In On Of To By With From As After Before Upon Into Then Though Although Because Since Until Unless'.split(' '),
);

/**
 * Names worth indexing: capitalised words and phrases that turn up several
 * times in the middle of sentences, and rarely in lower case.
 */
export function suggestNames(book: Book, max = 60): { name: string; count: number }[] {
  const counts = new Map<string, number>();
  const lower = new Map<string, number>();
  for (const e of book.pages) {
    if (e.type !== 'flow' || e.generated) continue;
    const text = e.markdown
      .replace(/^\[\^[^\]]+\]:.*$/gm, ' ')
      .replace(/!\[[^\]]*\]\([^)]*\)|<[^>]+>|[*_#>`]|\[\^[^\]]+\]/g, ' ');
    for (const sentence of text.split(/(?<!\b(?:Mr|Mrs|Ms|Dr|St)\.)(?<=[.!?:;“"‘(—])\s+|\n+/)) {
      const words = [...sentence.matchAll(/[\p{L}][\p{L}’'-]*\.?/gu)];
      for (let i = 1; i < words.length; i++) {
        const w = words[i][0].replace(/[’']s$|\.$/, '');
        if (/^\p{Ll}/u.test(w)) {
          lower.set(w, (lower.get(w) ?? 0) + 1);
          continue;
        }
        if (!/^\p{Lu}\p{Ll}/u.test(w) || NOT_NAMES.has(w)) continue;
        // A run of capitalised words is one name: Toad Hall, Wild Wood.
        let name = w;
        let j = i + 1;
        while (j < words.length && j < i + 3) {
          const n = words[j][0].replace(/[’']s$|\.$/, '');
          if (!/^\p{Lu}\p{Ll}/u.test(n) || NOT_NAMES.has(n)) break;
          name += ` ${n}`;
          j++;
        }
        // Titles join the name after them: Mr. Badger.
        const prev = words[i - 1][0];
        if (/^(Mr|Mrs|Ms|Dr|Sir|Lady|Lord|Miss|St)\.?$/.test(prev)) name = `${prev.replace(/\.?$/, /^(Sir|Lady|Lord|Miss)$/.test(prev) ? '' : '.')} ${name}`;
        counts.set(name, (counts.get(name) ?? 0) + 1);
        if (name.includes(' ')) i = j - 1;
      }
    }
  }
  const have = new Set(indexTerms(book).flatMap((t) => findStrings(t).map((s) => s.toLowerCase())));
  return [...counts]
    .filter(([n, c]) => c >= 3 && (lower.get(n.toLowerCase()) ?? 0) < c / 3 && !have.has(n.toLowerCase()))
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, max)
    .map(([name, count]) => ({ name, count }));
}

/** Terms from pasted lines: "Heading" or "Heading > subentry". */
export function termsFromLines(text: string): IndexTerm[] {
  return text
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l) => {
      const [heading, sub] = l.split(/\s*>\s*/, 2);
      return newTerm({ heading, sub: sub || undefined });
    });
}
