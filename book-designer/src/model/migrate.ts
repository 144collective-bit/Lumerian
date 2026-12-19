import { distributeNotes } from './notes';
import { resolveProfile } from '../profiles';
import { defaultStyles, designPage, flowSection, newBook, para, solid } from './defaults';
import { applyTemplate, COVER_TEMPLATES, templateById, templateCtx } from './templates';
import type { Book, PageEntry, TextElement } from './types';

/** Accept any saved book: current books get missing fields filled in; first-version projects are converted. */
export function migrate(input: any): Book {
  if (input?.version === 2) return normalise(input as Book);
  if (input?.version === 1 || typeof input?.text === 'string') return fromV1(input);
  throw new Error('Not a book file.');
}

function normalise(b: Book): Book {
  const base = newBook();
  return {
    ...base,
    ...b,
    meta: { ...base.meta, ...b.meta },
    styles: { ...defaultStyles(), ...b.styles },
    margins: { ...base.margins, ...b.margins },
    numbering: { ...base.numbering, ...b.numbering },
    cover: { ...base.cover, ...b.cover },
    assets: b.assets ?? {},
    pages: b.pages ?? [],
  };
}

/** Split Markdown at each `# Heading` into chapters. */
export function splitChapters(markdown: string): { title: string; body: string }[] {
  const parts = markdown.replace(/\r\n/g, '\n').split(/^# +/m);
  const out: { title: string; body: string }[] = [];
  parts.forEach((part, i) => {
    if (i === 0) {
      if (part.trim()) out.push({ title: '', body: part });
      return;
    }
    const nl = part.indexOf('\n');
    out.push({ title: (nl === -1 ? part : part.slice(0, nl)).trim(), body: nl === -1 ? '' : part.slice(nl + 1) });
  });
  return out;
}

/** Chapters from a Markdown manuscript, ready to add to a book. */
export function chaptersFromMarkdown(markdown: string, numbered = true): PageEntry[] {
  let n = 0;
  const parts = splitChapters(markdown);
  const bodies = distributeNotes(parts.map((c) => c.body.trim()));
  return parts.map((c, i) =>
    flowSection({ title: c.title, markdown: bodies[i], showTitle: Boolean(c.title), label: c.title && numbered ? `Chapter ${++n}` : '' }),
  );
}

function fromV1(v1: any): Book {
  const t = v1.typography ?? {};
  const book = newBook({
    meta: {
      title: v1.meta?.title ?? 'Untitled Book',
      subtitle: v1.meta?.subtitle ?? '',
      author: v1.meta?.author ?? '',
      publisher: v1.meta?.publisher ?? '',
      year: v1.meta?.year ?? String(new Date().getFullYear()),
      isbn: v1.meta?.isbn ?? '',
    },
  });
  if (t.margins) book.margins = { ...t.margins };
  const st = book.styles;
  if (t.bodyFont) st.body.font = st.caption.font = st.subtitle.font = st.folio.font = t.bodyFont;
  if (t.headingFont) st.chapter.font = st.heading.font = st.title.font = st.label.font = st.running.font = t.headingFont;
  if (t.fontSizePt) st.body.sizePt = t.fontSizePt;
  if (t.leading) st.body.leading = t.leading;
  if (t.justify === false) st.body.align = 'left';
  if (t.indentFirstLine === false) st.body.indent = 0;
  if (t.ink) for (const s of [st.body, st.chapter, st.heading, st.title, st.subtitle, st.folio]) s.color = t.ink;
  if (t.accent) st.label.color = st.running.color = t.accent;

  const profile = resolveProfile(book.profileId);
  const page = (id: string, side: 'left' | 'right') => {
    const r = templateById(id)!.build(templateCtx(book, profile, book.margins, side));
    return applyTemplate(designPage(), r, false);
  };
  const m = v1.matter ?? {};
  const pages: PageEntry[] = [];
  const side = () => (pages.length % 2 === 0 ? 'right' : 'left');
  if (m.halfTitle !== false) pages.push(page('half-title', side()), designPage({ name: 'Blank' }));
  if (m.titlePage !== false) pages.push(page('title-page', side()));
  if (m.copyrightPage !== false) pages.push(page('copyright', side()));
  if (m.dedication !== false && v1.meta?.dedication) {
    const d = page('dedication', side());
    (d.elements[0] as TextElement).html = para(v1.meta.dedication);
    pages.push(d);
  }
  if (m.toc !== false) pages.push(page('contents', side()));
  for (const ch of chaptersFromMarkdown(v1.text ?? '')) {
    if (ch.type === 'flow') {
      ch.dropCap = t.dropCaps !== false;
      ch.startOnRight = t.chapterOnRecto !== false;
      ch.chrome = { folio: t.folios !== false, header: t.runningHeads !== false };
    }
    pages.push(ch);
  }
  book.pages = pages;

  const c = v1.cover ?? {};
  book.cover.spine = c.spineMm ?? 10;
  const cover = COVER_TEMPLATES[0].build(book, profile, book.cover.spine);
  book.cover.background = solid(c.background ?? '#14122b');
  book.cover.elements = cover.elements.map((el) => {
    if (el.type === 'text' && el.styleId === 'lead' && c.backBlurb) return { ...el, html: para(c.backBlurb) };
    return el;
  });
  return book;
}
