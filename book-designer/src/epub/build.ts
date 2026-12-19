import { marked } from 'marked';
import { requiredSpineQuiet } from '../geometry';
import { resolveProfile, type PrinterProfile } from '../profiles';
import { defaultStyles, designPage, flowSection, NO_FILL, para, shapeEl, solid, textEl, tocEl } from '../model/defaults';
import { applyHouseStyle, houseStyleById, relabel, styleCover, type HouseStyle } from '../model/houseStyles';
import { chapterLabel, roman, ROLES } from '../model/matter';
import { COVER_TEMPLATES, templateById, templateCtx } from '../model/templates';
import { newBook } from '../model/defaults';
import type { Book, BookDesign, DesignPage, Element, PageEntry, TextElement } from '../model/types';
import { imageSize } from '../render/assets';
import { loadFonts } from '../render/fonts';
import { installBookCss, usedFonts } from '../render/layout';
import { measureOverset } from '../editor/preflight';
import { storeImage } from '../store/db';
import type { EpubPlan, PlanItem } from './plan';

export interface BuildOptions {
  houseStyle: string;
  profileId: string;
  customTrim?: { w: number; h: number };
  chapterLabel: BookDesign['chapterLabel'];
  meta: Book['meta'];
  halfTitle: boolean;
  titlePage: boolean;
  /** Make a copyright page from the book details when the EPUB has none kept. */
  copyright: boolean;
  contents: boolean;
  cover: 'designed' | 'epub-art';
}

const PT = 0.3528;

/** Plain-text paragraphs of a section's Markdown, as text-box HTML. */
function mdToBoxHtml(md: string): string {
  const html = marked.parse(md, { async: false }) as string;
  const doc = new DOMParser().parseFromString(`<div>${html}</div>`, 'text/html');
  const out: string[] = [];
  doc.body.firstElementChild!.querySelectorAll('p, li, h2, h3, blockquote > p, .verse p').forEach((p) => {
    if (p.closest('blockquote') && p.localName !== 'p') return;
    const inner = p.innerHTML.replace(/<(?!\/?(strong|em|br|u)\b)[^>]+>/g, '');
    if (inner.trim()) out.push(`<p>${inner}</p>`);
  });
  return [...new Set(out)].join('');
}

function partLabel(n: number, style: BookDesign['chapterLabel']): string {
  if (style === 'roman') return `Part ${roman(n)}`;
  if (style === 'number' || style === 'chapter-number') return `Part ${n}`;
  return chapterLabel(n, 'chapter-words', 'Part');
}

/** Roughly how long the book will be in a house style and size, and the gutter the printer will ask for. */
export function estimateLength(hs: HouseStyle, profile: PrinterProfile, kept: { words: number }[]): { pages: number; gutter: number; tooLong: boolean } {
  const body = { ...defaultStyles().body, ...hs.styles.body };
  const { w, h } = profile.trim;
  const m = { inside: w * hs.margins.inside, outside: w * hs.margins.outside, top: h * hs.margins.top, bottom: h * hs.margins.bottom };
  const pagesAt = (inside: number) => {
    const textW = Math.max(20, w - Math.max(m.inside, inside) - m.outside);
    const textH = h - m.top - m.bottom;
    const charsPerLine = textW / (body.sizePt * PT * 0.46);
    const lines = textH / (body.sizePt * body.leading * PT);
    // Calibrated against laid-out books: about 6 characters a word with space, lines rarely full.
    const wordsPerPage = ((charsPerLine * lines) / 6) * 1.12;
    const words = kept.reduce((n, i) => n + i.words, 0);
    return Math.ceil(words / wordsPerPage + kept.length * 1.2 + 8);
  };
  // Follow the printer's rule round: more pages, wider gutter, more pages.
  const limit = w * 0.2;
  let pages = pagesAt(0);
  let gutter = requiredSpineQuiet(profile, pages);
  if (gutter > limit) return { pages, gutter, tooLong: true };
  for (let i = 0; i < 6; i++) {
    const more = pagesAt(gutter);
    const next = requiredSpineQuiet(profile, more);
    pages = more;
    if (next <= gutter) break;
    gutter = next;
    if (gutter > limit) return { pages, gutter, tooLong: true };
  }
  return { pages, gutter, tooLong: false };
}

/** Turn the reviewed plan into a book, in the chosen house style. */
export async function buildBook(plan: EpubPlan, items: PlanItem[], opts: BuildOptions, progress: (text: string) => void = () => {}): Promise<Book> {
  const hs = houseStyleById(opts.houseStyle)!;
  const profile = resolveProfile(opts.profileId, opts.customTrim);
  const book = newBook({ profileId: opts.profileId, customTrim: opts.customTrim, meta: { ...opts.meta } });
  applyHouseStyle(book, hs, profile);
  book.design!.chapterLabel = opts.chapterLabel;
  book.numbering = { startAt: 1, position: hs.folios, frontMatter: 'roman' };

  const kept = items.filter((i) => i.include);
  // Estimate the page count so the gutter meets the printer's rule from the
  // start, and front-matter pages placed now stay clear of the quiet area.
  // A book too long for the rule keeps its margins; the print check explains.
  const est = estimateLength(hs, profile, kept);
  if (!est.tooLong) book.margins.inside = Math.max(book.margins.inside, requiredSpineQuiet(profile, Math.ceil(est.pages * 1.2)));
  const ctx = (side: 'left' | 'right') => templateCtx(book, profile, book.margins, side);
  const area = (side: 'left' | 'right') => {
    const c = ctx(side);
    return { x: c.m.l, y: c.m.t, w: c.W - c.m.l - c.m.r, h: c.H - c.m.t - c.m.b };
  };
  const accent = book.styles['chapter-label']?.color ?? book.styles.label.color;
  const ornament = hs.design.chapterOrnament ?? hs.cover.ornament;
  const front: PageEntry[] = [];
  const body: PageEntry[] = [];
  const back: PageEntry[] = [];

  // ---------- front matter in the publisher's order ----------
  if (opts.halfTitle) {
    const r = templateById('half-title')!.build(ctx('right'));
    front.push(designPage({ name: 'Half-title', elements: r.elements, role: 'half-title', matter: 'front', startOnRight: true }));
  }
  for (const it of kept.filter((i) => i.role === 'also-by')) {
    const a = area('left');
    front.push(designPage({ name: it.title || 'Also by', role: 'also-by', matter: 'front', elements: [textEl({ x: a.x, y: a.y + 10, w: a.w, h: a.h * 0.6 }, mdToBoxHtml(it.markdown), 'small', { align: 'center' })] }));
  }
  if (opts.titlePage) {
    const r = templateById('title-page')!.build(ctx('right'));
    const { subtitle, publisher } = book.meta;
    const els = r.elements
      .filter((e) => !(e.type === 'text' && ((e.styleId === 'subtitle' && !subtitle) || (e.y > 150 && e.styleId === 'label' && !publisher))))
      .map((e) => (e.type === 'shape' && e.shape === 'ornament' ? { ...e, ornament: ornament === 'flourish' ? 'divider' : ornament, w: 40, h: 14, x: e.x + 10, fill: solid(accent), stroke: { ...e.stroke, color: accent } } : e));
    front.push(designPage({ name: 'Title page', elements: els, role: 'title', matter: 'front', startOnRight: true }));
  }
  const copyrights = kept.filter((i) => i.role === 'copyright');
  if (copyrights.length) {
    const a = area('left');
    const html = copyrights.map((c) => mdToBoxHtml(c.markdown)).join('');
    front.push(designPage({ name: 'Copyright', role: 'copyright', matter: 'front', elements: [textEl({ x: a.x, y: a.y + a.h * 0.25, w: a.w * 0.82, h: a.h * 0.75 }, html, 'small', { valign: 'bottom' })] }));
  } else if (opts.copyright) {
    const r = templateById('copyright')!.build(ctx('left'));
    const els = r.elements.map((e) => (e.type === 'text' ? { ...e, html: e.html.replace('<p>ISBN</p>', '') } : e));
    front.push(designPage({ name: 'Copyright', role: 'copyright', matter: 'front', elements: els }));
  }
  for (const it of kept.filter((i) => i.role === 'dedication' || i.role === 'epigraph')) {
    const a = area('right');
    const html = mdToBoxHtml(it.markdown);
    const long = it.words > 160;
    if (long) {
      front.push({ ...flowSection({ title: it.title, label: '', showTitle: true, markdown: it.markdown, role: it.role, matter: 'front', startOnRight: true, inToc: false, chrome: { folio: false, header: false } }), showTitle: !/^(dedication|epigraph)$/i.test(it.title) });
      continue;
    }
    const styleId = it.role === 'dedication' ? 'subtitle' : 'body';
    const el = textEl({ x: a.x + a.w * 0.1, y: a.y + a.h * 0.16, w: a.w * 0.8, h: a.h * 0.5 }, html, styleId, { align: 'center', valign: it.role === 'epigraph' ? 'middle' : 'top' });
    if (it.role === 'epigraph') (el as TextElement).sizePt = book.styles.body.sizePt;
    front.push(designPage({ name: ROLES[it.role].label, role: it.role, matter: 'front', startOnRight: true, elements: [el] }));
  }
  const contentsAt = front.length;

  const flowFor = (it: PlanItem, matter: 'front' | 'body' | 'back', number?: number) =>
    flowSection({
      title: it.title,
      label: '',
      markdown: it.markdown,
      showTitle: Boolean(it.title) || Boolean(number),
      role: it.role === 'other' ? 'chapter' : it.role,
      matter,
      number,
      startOnRight: ROLES[it.role].recto,
      inToc: Boolean(it.title || number),
      chrome: { folio: true, header: true },
    });

  for (const it of kept.filter((i) => i.matter === 'front' && !['also-by', 'copyright', 'dedication', 'epigraph', 'half-title', 'title', 'contents'].includes(i.role))) {
    front.push(flowFor(it, 'front'));
  }

  // ---------- the main text ----------
  let chapterNo = 0;
  let partNo = 0;
  for (const it of kept.filter((i) => i.matter === 'body')) {
    if (it.role === 'part') {
      partNo++;
      const a = area('right');
      const n = it.number ?? partNo;
      const label = partLabel(n, opts.chapterLabel);
      const title = it.title && !/^part\b/i.test(it.title) ? it.title : '';
      const top = a.y + a.h * 0.3;
      const els: Element[] = [
        textEl({ x: a.x, y: top, w: a.w, h: 14 }, para(label), 'chapter-label', { valign: 'bottom' }),
        ...(title ? [textEl({ x: a.x, y: top + 18, w: a.w, h: 30 }, para(title), 'chapter', { align: 'center' })] : []),
        shapeEl({ x: a.x + a.w / 2 - 14, y: top + (title ? 54 : 22), w: 28, h: 14 }, { shape: 'ornament', ornament: ornament === 'flourish' ? 'divider' : ornament, fill: solid(accent), stroke: { width: 1.4, color: accent } }),
      ];
      body.push(designPage({ name: label, role: 'part', matter: 'body', startOnRight: true, tocTitle: title ? `${label}: ${title}` : label, elements: els }));
      // A part page's own text, if any, follows as an unnumbered section.
      if (it.words > 30) body.push({ ...flowFor({ ...it, title: '' }, 'body'), showTitle: false, inToc: false, role: 'other' });
      continue;
    }
    const isChapter = it.role === 'chapter' || it.role === 'other';
    const n = isChapter && opts.chapterLabel !== 'none' ? ++chapterNo : undefined;
    body.push(flowFor(it, 'body', n));
  }

  // ---------- back matter ----------
  for (const it of kept.filter((i) => i.matter === 'back')) back.push(flowFor(it, 'back'));

  book.pages = [...front, ...body, ...back];

  // ---------- contents, over as many pages as it needs ----------
  if (opts.contents) {
    const listed = book.pages.filter((e) => (e.type === 'flow' ? e.inToc && Boolean(e.title || e.label) : Boolean((e as DesignPage).tocTitle)));
    const compact = listed.length > 20;
    const styleId = listed.length > 40 ? 'small' : 'body';
    const st = book.styles[styleId];
    const row = st.sizePt * st.leading * PT + (compact ? 1.3 : 3.2) + 0.4;
    const parts = listed.filter((e) => e.role === 'part').length;
    const pages: DesignPage[] = [];
    const a = area('right');
    const headH = 40;
    let from = 0;
    let first = true;
    let partsLeft = parts;
    while (from < listed.length || first) {
      const room = (first ? a.h - headH : a.h) - (partsLeft ? 5 : 0);
      let count = Math.max(1, Math.floor(room / row));
      // Parts take a little more room.
      const slice = listed.slice(from, from + count);
      const partRows = slice.filter((e) => e.role === 'part').length;
      count = Math.max(1, Math.floor((room - partRows * 5) / row));
      partsLeft -= listed.slice(from, from + count).filter((e) => e.role === 'part').length;
      const els: Element[] = first
        ? [textEl({ x: a.x, y: a.y + 10, w: a.w, h: 16 }, para('Contents'), 'chapter'), tocEl({ x: a.x, y: a.y + headH, w: a.w, h: a.h - headH }, { range: { from, count }, compact, styleId })]
        : [tocEl({ x: a.x, y: a.y, w: a.w, h: a.h }, { range: { from, count }, compact, styleId })];
      pages.push(designPage({ name: first ? 'Contents' : 'Contents (continued)', role: 'contents', matter: 'front', startOnRight: first, elements: els }));
      from += count;
      first = false;
    }
    book.pages.splice(contentsAt, 0, ...pages);
  }
  relabel(book);

  // ---------- pictures ----------
  const used = new Set<string>();
  for (const it of kept) for (const m of it.markdown.matchAll(/\(asset:([\w-]+)\)/g)) used.add(m[1]);
  const byId = new Map([...plan.imageIds].map(([path, id]) => [id, path]));
  const wantCover = opts.cover === 'epub-art' && plan.coverPath && plan.images.has(plan.coverPath);
  if (wantCover) used.add(plan.imageIds.get(plan.coverPath!)!);
  let done = 0;
  for (const id of used) {
    const path = byId.get(id);
    const img = path ? plan.images.get(path) : undefined;
    progress(`Adding pictures ${++done} of ${used.size}…`);
    if (!img) continue;
    try {
      let blob = new Blob([img.data as BlobPart], { type: img.type });
      let type = img.type;
      if (type === 'image/svg+xml') {
        blob = await rasterise(blob);
        type = 'image/png';
      }
      const { w, h } = await imageSize(blob);
      await storeImage(id, blob, type);
      book.assets[id] = { id, name: (path ?? id).split('/').pop()!.replace(/\.[^.]+$/, ''), type, w, h };
    } catch {
      /* an unreadable picture is left out; preflight reports the gap */
    }
  }

  // ---------- cover ----------
  book.cover = { spine: profile.cover.defaultSpine, ...makeCover(book, profile, hs, wantCover ? plan.imageIds.get(plan.coverPath!)! : null) };
  await fitText(book, profile);
  book.updated = Date.now();
  return book;
}

/** Shrink text on the generated pages and cover until it fits its box: long titles, long copyright notices. */
async function fitText(book: Book, profile: PrinterProfile): Promise<void> {
  await loadFonts(usedFonts(book));
  installBookCss(book, profile, book.margins);
  const all = () => [...book.cover.elements, ...book.pages.flatMap((p) => (p.type === 'design' ? p.elements : []))];
  for (let round = 0; round < 10; round++) {
    const over = await measureOverset(book);
    if (!over.size) return;
    let changed = false;
    for (const el of all()) {
      if (el.type !== 'text' || !over.has(el.id)) continue;
      const base = book.styles[el.styleId]?.sizePt ?? 12;
      const now = el.sizePt ?? base;
      const next = Math.round(now * 0.9 * 10) / 10;
      if (next < Math.max(6.5, base * 0.5)) continue;
      el.sizePt = next;
      changed = true;
    }
    if (!changed) return;
  }
}

function makeCover(book: Book, profile: PrinterProfile, hs: HouseStyle, artId: string | null): { background: Book['cover']['background']; elements: Element[] } {
  const spine = profile.cover.defaultSpine;
  const blurb = book.meta.description?.trim();
  const fixBlurb = (els: Element[]) =>
    els.flatMap((e) => {
      if (e.type === 'text' && e.html.includes('A short description')) {
        if (!blurb) return [];
        const size = blurb.length > 900 ? 11 : blurb.length > 500 ? 12.5 : 14;
        return [{ ...e, html: para(blurb), sizePt: size, align: 'justify' as const, h: Math.max(e.h, 150) }];
      }
      return [e];
    });
  if (artId && book.assets[artId]) {
    const t = COVER_TEMPLATES.find((c) => c.id === 'front-art')!.build(book, profile, spine);
    const bg = hs.cover.background;
    const els = t.elements.map((e) => {
      if (e.type === 'image') return { ...e, assetId: artId };
      if (e.type === 'text') return { ...e, color: hs.cover.ink, fill: e.fill.type === 'solid' ? solid(`${bg}e6`) : NO_FILL };
      return e;
    });
    return { background: solid(bg), elements: fixBlurb(els) };
  }
  const t = COVER_TEMPLATES.find((c) => c.id === 'classic')!.build(book, profile, spine);
  const styled = styleCover(t, hs);
  return { background: styled.background, elements: fixBlurb(styled.elements) };
}

/** Draw an SVG to a PNG, so it can be printed and measured like any picture. */
async function rasterise(svg: Blob): Promise<Blob> {
  const url = URL.createObjectURL(svg);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const w0 = img.naturalWidth || 1400;
    const h0 = img.naturalHeight || 2100;
    const k = 2400 / Math.max(w0, h0);
    const c = document.createElement('canvas');
    c.width = Math.round(w0 * k);
    c.height = Math.round(h0 * k);
    const g = c.getContext('2d')!;
    g.fillStyle = '#fff';
    g.fillRect(0, 0, c.width, c.height);
    g.drawImage(img, 0, 0, c.width, c.height);
    return await new Promise((r) => c.toBlob((b) => r(b!), 'image/png'));
  } finally {
    URL.revokeObjectURL(url);
  }
}
