import { publisherOrder } from '../model/matter';
import type { Matter, SectionRole } from '../model/types';
import { classify } from './classify';
import { blocksText, blocksToMarkdown, countWords, takeHeadings, type ConvertCtx } from './convert';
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

  const total = doc.sections.length;
  const items: PlanItem[] = doc.sections.map((s, i) => {
    const ctx: ConvertCtx = { imageId: (p) => imageIds.get(p) ?? null, used: new Set() };
    const { headings, rest } = takeHeadings(s.blocks);
    const markdown = blocksToMarkdown(rest, ctx);
    const text = blocksText(rest);
    const words = countWords(markdown.replace(/\(asset:[^)]*\)|<[^>]+>/g, ''));
    const c = classify({ types: s.types, tocTitle: s.tocTitle, headings, text, words, images: ctx.used.size, file: s.file, position: total > 1 ? i / (total - 1) : 0, container: s.container });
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
