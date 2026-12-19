import { indexSection, indexTerms } from '../model/indexing';
import { noteProblems } from '../model/notes';
const MANY_REFS = 25;
import { coverGeometry, type Rect } from '../geometry';
import { paperName, spineBreakdown, spineSpecOf } from '../model/spine';
import type { Book, Element } from '../model/types';
import type { PrinterProfile } from '../profiles';
import type { BookLayout } from '../render/layout';
import { textBlock } from '../render/layout';
import { placedDpi } from '../render/views';

export interface Issue {
  level: 'error' | 'warn' | 'info';
  text: string;
  where: string;
  target: { kind: 'page'; entryId: string; elementId?: string } | { kind: 'cover'; elementId?: string } | null;
}

/** Axis-aligned bounds of a possibly rotated element. */
function bounds(e: Element): Rect {
  if (!e.rotation) return { x: e.x, y: e.y, w: e.w, h: e.h };
  const a = (e.rotation * Math.PI) / 180;
  const cw = Math.abs(e.w * Math.cos(a)) + Math.abs(e.h * Math.sin(a));
  const ch = Math.abs(e.w * Math.sin(a)) + Math.abs(e.h * Math.cos(a));
  return { x: e.x + e.w / 2 - cw / 2, y: e.y + e.h / 2 - ch / 2, w: cw, h: ch };
}
const inside = (r: Rect, box: Rect, tol = 0.05) => r.x >= box.x - tol && r.y >= box.y - tol && r.x + r.w <= box.x + box.w + tol && r.y + r.h <= box.y + box.h + tol;
const isText = (e: Element) => e.type === 'text' || e.type === 'toc';
const isArt = (e: Element) => e.type === 'image' || (e.type === 'shape' && e.shape !== 'ornament' && e.shape !== 'line' && e.fill.type !== 'none');

/**
 * Edges that come near the trim without reaching the bleed leave a white
 * sliver after trimming. `skip` lists edges that continue onto a facing page.
 */
function bleedGaps(r: Rect, W: number, H: number, b: number, skip: { left?: boolean; right?: boolean } = {}): string[] {
  const gaps: string[] = [];
  const near = 2; // mm inside the trim still counts as "meant to reach the edge"
  const check = (insideDist: number, name: string) => {
    if (insideDist < near && insideDist > -b + 0.05) gaps.push(name);
  };
  if (!skip.left) check(r.x, 'left');
  if (!skip.right) check(W - (r.x + r.w), 'right');
  check(r.y, 'top');
  check(H - (r.y + r.h), 'bottom');
  return gaps;
}

export function preflight(book: Book, p: PrinterProfile, l: BookLayout, overset: Set<string>): Issue[] {
  const issues: Issue[] = [];
  const W = p.trim.w;
  const H = p.trim.h;
  const b = p.bleed;
  const q = p.interior.quiet;
  const min = p.output.minDpi;

  for (const entry of book.pages) {
    const first = l.firstPage[entry.id];
    const where = first === undefined ? '' : `Page ${first + 1}`;
    const side = first !== undefined && first % 2 === 1 ? 'left' : 'right';
    const target = (elementId?: string) => ({ kind: 'page' as const, entryId: entry.id, elementId });

    if (entry.type === 'flow') {
      const pages = l.flows[entry.id]?.count ?? 0;
      const wh = `${entry.title || 'Chapter'} (${where}${pages > 1 ? `–${first + pages}` : ''})`;
      if (!entry.markdown.trim() && !entry.generated) issues.push({ level: 'warn', text: 'This chapter has no text yet.', where: wh, target: target() });
      const np = noteProblems(entry);
      for (const label of np.missing) issues.push({ level: 'warn', text: `Note [^${label}] is referenced but has no text. Add a line “[^${label}]: …” to the chapter.`, where: wh, target: target() });
      if (np.unused.length) issues.push({ level: 'info', text: `${np.unused.length === 1 ? `Note [^${np.unused[0]}] is` : `${np.unused.length} notes are`} written but never referenced, so not printed.`, where: wh, target: target() });
      const tb = textBlock(p, l.margins, 'right');
      for (const m of entry.markdown.matchAll(/!\[[^\]]*\]\(asset:([\w-]+)\)/g)) {
        const a = book.assets[m[1]];
        if (!a) {
          issues.push({ level: 'error', text: 'A picture in this chapter is missing from the image library.', where: wh, target: target() });
          continue;
        }
        let w = tb.w;
        const h = (tb.w * a.h) / a.w;
        if (h > tb.h * 0.62) w = (w * tb.h * 0.62) / h;
        const dpi = (a.w * 25.4) / w;
        if (dpi < min) issues.push({ level: dpi < min / 2 ? 'error' : 'warn', text: `“${a.name}” prints at ${Math.round(dpi)} dpi (printer needs ${min}).`, where: wh, target: target() });
      }
      continue;
    }

    const spineQ = l.requiredSpine;
    const quiet: Rect = side === 'left' ? { x: q.outer, y: q.top, w: W - q.outer - spineQ, h: H - q.top - q.bottom } : { x: spineQ, y: q.top, w: W - spineQ - q.outer, h: H - q.top - q.bottom };
    const pageWhere = `${where}${entry.name ? ` · ${entry.name}` : ''}`;
    for (const el of entry.elements) {
      const r = bounds(el);
      const label = el.type === 'image' ? 'Picture' : el.type === 'text' ? 'Text' : el.type === 'toc' ? 'Contents list' : 'Shape';
      if (r.x > W + b || r.x + r.w < -b || r.y > H + b || r.y + r.h < -b) {
        if (!(side === 'left' && r.x < 2 * W + b && r.x + r.w > W)) {
          issues.push({ level: 'warn', text: `${label} is off the page and will not print.`, where: pageWhere, target: target(el.id) });
          continue;
        }
      }
      const crossesSpine = side === 'left' ? r.x + r.w > W + 0.5 : r.x < -0.5;
      if (isText(el)) {
        if (overset.has(el.id)) issues.push({ level: 'error', text: 'Text does not fit in its box. Some of it will not print.', where: pageWhere, target: target(el.id) });
        if (crossesSpine && (side === 'left' ? r.x < W : r.x + r.w > 0)) issues.push({ level: 'error', text: 'Text runs across the spine fold and will be lost in the binding.', where: pageWhere, target: target(el.id) });
        else if (!inside(r, quiet)) issues.push({ level: 'warn', text: `Text box reaches into the quiet area (${q.outer} mm from edges, ${spineQ} mm from the spine) and may be trimmed.`, where: pageWhere, target: target(el.id) });
        if (el.type === 'text' && !el.html.replace(/<[^>]+>/g, '').trim()) issues.push({ level: 'info', text: 'Empty text box.', where: pageWhere, target: target(el.id) });
      }
      if (el.type === 'image') {
        if (!el.assetId) issues.push({ level: 'warn', text: 'Empty picture frame. It prints as nothing.', where: pageWhere, target: target(el.id) });
        const dpi = placedDpi(el, book);
        if (dpi !== null && dpi < min) issues.push({ level: dpi < min / 2 ? 'error' : 'warn', text: `“${book.assets[el.assetId!]?.name}” prints at ${Math.round(dpi)} dpi (printer needs ${min}). Use a larger image or make it smaller on the page.`, where: pageWhere, target: target(el.id) });
      }
      if (isArt(el) && !el.rotation) {
        const gaps = bleedGaps(r, W, H, b, side === 'left' ? { right: crossesSpine } : { left: crossesSpine });
        if (gaps.length) issues.push({ level: 'warn', text: `${label} stops at the ${gaps.join(', ')} edge without reaching the ${b} mm bleed. A thin white line may show after trimming. Use “Fill page to bleed”.`, where: pageWhere, target: target(el.id) });
      }
    }
  }

  // ---------- cover ----------
  const g = coverGeometry(p, book.cover.spine);
  const o = (r: Rect): Rect => ({ x: r.x - b, y: r.y - b, w: r.w, h: r.h });
  const safes = [o(g.frontSafe), o(g.backSafe), o(g.spineSafe)];
  const CW = g.trim.w;
  const CH = g.trim.h;
  for (const el of book.cover.elements) {
    const r = bounds(el);
    const target = { kind: 'cover' as const, elementId: el.id };
    if (isText(el)) {
      if (overset.has(el.id)) issues.push({ level: 'error', text: 'Cover text does not fit in its box.', where: 'Cover', target });
      if (!safes.some((s) => inside(r, s, 0.3))) issues.push({ level: 'warn', text: 'Cover text sits outside the safe area (it may wrap round the board or be trimmed).', where: 'Cover', target });
    }
    if (el.type === 'image') {
      if (!el.assetId) issues.push({ level: 'warn', text: 'Empty picture frame on the cover.', where: 'Cover', target });
      const dpi = placedDpi(el, book);
      if (dpi !== null && dpi < min) issues.push({ level: dpi < min / 2 ? 'error' : 'warn', text: `Cover picture prints at ${Math.round(dpi)} dpi (printer needs ${min}).`, where: 'Cover', target });
    }
    if (isArt(el) && !el.rotation) {
      const gaps = bleedGaps(r, CW, CH, b);
      if (gaps.length) issues.push({ level: 'warn', text: `Cover artwork stops at the ${gaps.join(', ')} edge without reaching the bleed.`, where: 'Cover', target });
    }
  }
  if (book.meta.isbn && !book.cover.elements.some((e) => e.name === 'Barcode space')) issues.push({ level: 'info', text: 'You have an ISBN: leave space for the barcode on the back cover.', where: 'Cover', target: { kind: 'cover' } });

  // ---------- whole book ----------
  const pages = l.pages.length;
  if (pages % 2) issues.push({ level: 'info', text: `${pages} pages: books print in pairs, so a blank page will end the book.`, where: 'Book', target: null });
  const spec = spineSpecOf(book, p);
  const calc = spineBreakdown(pages, spec, p);
  if (spec.mode === 'auto') {
    // The editor keeps an automatic spine in step; this catches a book checked before it has.
    const w = calc.width;
    issues.push({ level: 'info', text: `Spine ${w} mm, worked out from ${pages} pages on ${paperName(spec, p)} (a typical thickness). Check it with ${p.printer}'s spine calculator; set their figure as a fixed width if it differs.`, where: 'Cover', target: { kind: 'cover' } });
  } else if (Math.abs(calc.width - book.cover.spine) > Math.max(2, calc.width * 0.15)) {
    issues.push({ level: 'warn', text: `Spine is fixed at ${book.cover.spine} mm, but ${pages} pages on ${paperName(spec, p)} come to about ${calc.width} mm. Check the width with ${p.printer}'s spine calculator.`, where: 'Cover', target: { kind: 'cover' } });
  }
  if (l.gutterShort) issues.push({ level: 'error', text: `At ${l.pages.length} pages the printer asks for a ${l.gutterShort} mm gutter, more than the page can give. Use a smaller text size or a larger page, or split it: Book panel → Split into volumes.`, where: 'Book', target: null });
  const terms = indexTerms(book);
  const ix = indexSection(book);
  if (terms.length && !ix) issues.push({ level: 'info', text: `You have ${terms.length} index term${terms.length === 1 ? '' : 's'} but no Index section, so no index prints. Add one in the Index list.`, where: 'Index', target: null });
  if (terms.length && ix && l.index) {
    const target = { kind: 'page' as const, entryId: ix.id };
    const missing = terms.filter((t) => !t.see?.trim() && !(l.index![t.id]?.length));
    if (missing.length && !((book.meta.volume?.of ?? 1) > 1)) issues.push({ level: 'warn', text: `${missing.length === 1 ? `Index term “${label(missing[0])}” is` : `${missing.length} index terms are`} not found in the text (${missing.slice(0, 4).map(label).join(', ')}${missing.length > 4 ? ', …' : ''}). Check the spelling, or the words to find.`, where: 'Index', target });
    const heads = new Map<string, Set<number>>();
    for (const t of terms) if (!t.sub?.trim()) for (const h of l.index[t.id] ?? []) (heads.get(t.heading) ?? heads.set(t.heading, new Set()).get(t.heading)!).add(h.page);
    for (const [h, pg] of heads) if (pg.size > MANY_REFS) issues.push({ level: 'info', text: `“${h}” has ${pg.size} page references: break it into subentries so readers can find what they want.`, where: 'Index', target });
  }
  if (l.raised.length) issues.push({ level: 'info', text: `Margins raised to the printer's quiet area: ${l.raised.join(', ')}.`, where: 'Book', target: null });
  issues.push({ level: 'info', text: `${p.printer} wants ${p.output.colour}, ${p.output.pdfStandard} and outlined fonts: use the command-line export with --cmyk for that.`, where: 'Export', target: null });

  const order = { error: 0, warn: 1, info: 2 };
  return issues.sort((a, c) => order[a.level] - order[c.level]);
}

/** Text boxes anywhere in the book whose text does not fit, measured offscreen. */
export async function measureOverset(book: Book): Promise<Set<string>> {
  await document.fonts.ready;
  const host = document.createElement('div');
  host.style.cssText = 'position:absolute;left:-10000px;top:0;visibility:hidden;contain:layout';
  document.body.appendChild(host);
  const pxPerMm = 96 / 25.4;
  const found: { id: string; box: HTMLElement; tx: HTMLElement; pad: number }[] = [];
  const scopes: Element[][] = [book.cover.elements, ...book.pages.map((p) => (p.type === 'design' ? p.elements : []))];
  for (const els of scopes) {
    for (const el of els) {
      if (el.type !== 'text' || el.vertical) continue;
      const box = document.createElement('div');
      box.className = `ts-${el.styleId} tbox`;
      box.style.cssText = `position:relative;width:${el.w}mm;height:${el.h}mm;padding:${el.padding || 0}mm;box-sizing:border-box;display:flex;flex-direction:column`;
      const tx = document.createElement('div');
      tx.className = 'tx';
      tx.style.textAlign = el.align ?? '';
      if (el.sizePt) tx.style.fontSize = `${el.sizePt}pt`;
      tx.innerHTML = el.html;
      box.appendChild(tx);
      host.appendChild(box);
      found.push({ id: el.id, box, tx, pad: (el.padding || 0) * pxPerMm });
    }
  }
  const over = new Set<string>();
  for (const f of found) if (f.tx.scrollHeight > f.box.clientHeight - 2 * f.pad + 2) over.add(f.id);
  host.remove();
  return over;
}

function label(t: { heading: string; sub?: string }) {
  return t.sub?.trim() ? `${t.heading}, ${t.sub}` : t.heading;
}
