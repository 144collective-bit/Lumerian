import { publisherOrder } from '../model/matter';
import type { Matter, SectionRole } from '../model/types';
import { classify } from './classify';
import { blocksText, blocksToMarkdown, countWords, isNoteref, noteBody, noteMarkdown, takeHeadings, type ConvertCtx } from './convert';
import { readEpub, type EpubImage, type EpubMeta } from './read';

/** One section of the imported book, as the review screen shows and edits it. */
export interface PlanItem {
  key: string;
  include: boolean;
  role: SectionRole;
  matter: Matter;
  title: string;
  /** Number found in the source heading. */
  number: number | null;
  words: number;
  images: number;
  markdown: string;
  note: string;
  source: string;
  excerpt: string;
}

export interface EpubPlan {
  fileName: string;
  meta: EpubMeta;
  coverPath: string | null;
  items: PlanItem[];
  images: Map<string, EpubImage>;
  /** Image path inside the EPUB → asset id in the new book. */
  imageIds: Map<string, string>;
}

/** Read an EPUB and work out what each section is and where it belongs. */
export function analyseEpub(bytes: Uint8Array, fileName: string): EpubPlan {
  const doc = readEpub(bytes);
  const imageIds = new Map<string, string>();
  let n = 0;
  const stamp = Date.now().toString(36).slice(-4);
  for (const path of doc.images.keys()) imageIds.set(path, `ep${(n++).toString(36)}${stamp}`);

  // Notes: each reference that leads to a note's text. The notes are set with
  // their chapters, so the text they came from is not set a second time.
  const noteOf = new Map<Element, Element>();
  const noteEls = new Set<Element>();
  for (const s of doc.sections) {
    for (const b of s.blocks) {
      const links = [...(b.el.localName === 'a' ? [b.el] : []), ...b.el.querySelectorAll('a[href*="#"], [epub\\:type~="noteref"], [role="doc-noteref"]')];
      for (const a of links) {
        if (!isNoteref(a)) continue;
        const href = a.getAttribute('href') ?? '';
        const t = doc.target(href, b.file);
        const body = t && noteBody(t);
        if (!body || body.contains(a) || (body.textContent ?? '').length > 8000) continue;
        noteOf.set(a, body);
        noteEls.add(body);
      }
    }
  }
  const isNote = (el: Element) => {
    if (!noteEls.size) return false;
    for (let e: Element | null = el; e; e = e.parentElement) if (noteEls.has(e)) return true;
    return false;
  };

  const total = doc.sections.length;
  const items: PlanItem[] = doc.sections.map((s, i) => {
    const defs: string[] = [];
    const labelOf = new Map<Element, string>();
    let consumed = 0;
    const ctx: ConvertCtx = {
      imageId: (p) => imageIds.get(p) ?? null,
      used: new Set(),
      isNote: noteEls.size ? isNote : undefined,
      noteref: noteOf.size
        ? (a, file) => {
            const body = noteOf.get(a);
            if (!body) return null;
            let label = labelOf.get(body);
            if (!label) {
              const text = noteMarkdown(body, ctx, file);
              if (!text) return null;
              label = `n${labelOf.size + 1}`;
              labelOf.set(body, label);
              defs.push(`[^${label}]: ${text}`);
            }
            return `[^${label}]`;
          }
        : undefined,
    };
    const { headings, rest } = takeHeadings(s.blocks);
    if (noteEls.size) for (const b of rest) if (isNote(b.el) || [...b.el.querySelectorAll('li, aside, p')].some((e) => noteEls.has(e))) consumed++;
    const own = blocksToMarkdown(rest, ctx);
    const markdown = defs.length ? `${own}\n\n${defs.join('\n\n')}` : own;
    const text = blocksText(rest);
    const words = countWords(markdown.replace(/\(asset:[^)]*\)|<[^>]+>/g, ''));
    const c = classify({ types: s.types, tocTitle: s.tocTitle, headings, text, words, images: ctx.used.size, file: s.file, position: total > 1 ? i / (total - 1) : 0, container: s.container });
    // A notes section whose notes have all gone to their chapters.
    if (consumed && countWords(own.replace(/<[^>]+>/g, '')) < 40) {
      c.include = false;
      c.note = 'Its notes are set with their chapters now: short ones as footnotes, long ones in a new Notes section.';
    }
    const excerpt = text.replace(/\s+/g, ' ').trim().slice(0, 180);
    return {
      key: `s${i}`,
      include: c.include,
      role: c.role,
      matter: c.matter,
      title: c.title,
      number: c.number,
      words,
      images: ctx.used.size,
      markdown,
      note: c.note,
      source: s.file.split('/').pop() ?? s.file,
      excerpt,
    };
  });

  // Chapters set apart by the book's own markup as front or back matter keep
  // that place; a "chapter" before the first numbered one with a front-matter
  // sounding title has already been caught by the classifier.
  // The ebook's producer is not the print book's publisher.
  const meta = { ...doc.meta };
  if (/standard ebooks|project gutenberg|distributed proofread|feedbooks|calibre/i.test(meta.publisher)) meta.publisher = '';
  return { fileName, meta, coverPath: doc.coverPath, items: arrange(items), images: doc.images, imageIds };
}

/** Publisher order, keeping excluded sections where they were relative to their neighbours. */
export function arrange(items: PlanItem[]): PlanItem[] {
  return publisherOrder(items);
}

/** Sensible chapter label style for the book: none for anthologies of titled pieces. */
export function suggestLabels(items: PlanItem[]): 'auto' | 'none' {
  const chapters = items.filter((i) => i.include && i.role === 'chapter');
  if (!chapters.length) return 'auto';
  const numbered = chapters.filter((c) => c.number !== null).length;
  const titled = chapters.filter((c) => c.title).length;
  // Mostly titled pieces with no chapter numbers, or numbers that are clearly not 1..n.
  const firstNum = chapters.find((c) => c.number !== null)?.number ?? 1;
  if (numbered < chapters.length / 2 && titled > chapters.length / 2) return 'none';
  if (firstNum > 20) return 'none';
  return 'auto';
}
