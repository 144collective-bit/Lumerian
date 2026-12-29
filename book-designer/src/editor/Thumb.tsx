import { useEffect, useRef, useState } from 'preact/hooks';
import { coverGeometry } from '../geometry';
import { designPage } from '../model/defaults';
import { applyTemplate, templateCtx, type PageTemplate } from '../model/templates';
import type { Book, PageEntry } from '../model/types';
import type { PrinterProfile } from '../profiles';
import { styleDecl } from '../render/css';
import type { BookLayout, PageInstance } from '../render/layout';
import { CoverView, PageView } from '../render/views';

const PX_PER_MM = 96 / 25.4;

/**
 * Whether a box is on screen or near it. A long book's list of pages draws only the thumbnails around the
 * part in view: every page drawn at once is tens of thousands of boxes and every picture of the book decoded.
 */
function useNear<T extends HTMLElement>(lazy: boolean | string) {
  const ref = useRef<T>(null), [near, setNear] = useState(!lazy);
  useEffect(() => {
    if (!lazy || !ref.current || typeof IntersectionObserver === 'undefined') return setNear(true);
    const seen = new IntersectionObserver((hits) => setNear(hits[hits.length - 1].isIntersecting), { rootMargin: `${typeof lazy === 'string' ? lazy : '900px'} 0px` });
    seen.observe(ref.current);
    return () => seen.disconnect();
  }, [lazy]);
  return { ref, near };
}

/** A page drawn small: trim only, no bleed. With `lazy`, drawn only while it is on screen or near it (how near can be given). */
export function PageThumb({ book, profile, layout, page, width, lazy = false }: { book: Book; profile: PrinterProfile; layout: BookLayout; page: PageInstance; width: number; lazy?: boolean | string }) {
  const z = width / (profile.trim.w * PX_PER_MM), { ref, near } = useNear<HTMLDivElement>(lazy);
  return (
    <div ref={ref} class="thumb" style={{ width: `${width}px`, height: `${profile.trim.h * PX_PER_MM * z}px` }}>
      {near && (
        <div style={{ zoom: z, position: 'relative', left: `-${profile.bleed}mm`, top: `-${profile.bleed}mm` }}>
          <PageView book={book} profile={profile} layout={layout} page={page} mode="thumb" />
        </div>
      )}
    </div>
  );
}

export function CoverThumb({ book, profile, width }: { book: Book; profile: PrinterProfile; width: number }) {
  const g = coverGeometry(profile, book.cover.spine);
  const z = width / (g.trim.w * PX_PER_MM);
  return (
    <div class="thumb" style={{ width: `${width}px`, height: `${g.trim.h * PX_PER_MM * z}px` }}>
      <div style={{ zoom: z, position: 'relative', left: `-${profile.bleed}mm`, top: `-${profile.bleed}mm` }}>
        <CoverView book={book} profile={profile} mode="thumb" />
      </div>
    </div>
  );
}

/** The front cover alone, as the closed book shows it. */
export function FrontCover({ book, profile, width, back = false }: { book: Book; profile: PrinterProfile; width: number; back?: boolean }) {
  const g = coverGeometry(profile, book.cover.spine), side = back ? g.back : g.front, z = width / (side.w * PX_PER_MM);
  return (
    <div class="thumb" style={{ width: `${width}px`, height: `${side.h * PX_PER_MM * z}px` }}>
      <div style={{ zoom: z, position: 'relative', left: `-${side.x}mm`, top: `-${side.y}mm` }}>
        <CoverView book={book} profile={profile} mode="thumb" />
      </div>
    </div>
  );
}

/** Preview of a layout template, on one page or a spread, using the book's own styles. */
export function TemplatePreview({ template, book, profile, margins, width }: { template: PageTemplate; book: Book; profile: PrinterProfile; margins: BookLayout['margins']; width: number }) {
  const side = template.spread ? 'left' : 'right';
  const r = template.build(templateCtx(book, profile, margins, side));
  const left = applyTemplate(designPage({ id: 'tpl-l' }), r, false);
  const pages: PageEntry[] = template.spread ? [left, designPage({ id: 'tpl-r', elements: r.right?.elements ?? [], background: r.right?.background ?? r.background ?? left.background })] : [left];
  const fake: Book = { ...book, pages, ...(template.needs && { styles: { ...template.needs.styles, ...book.styles }, assets: { ...template.needs.assets, ...book.assets } }) };
  const insts: PageInstance[] = template.spread
    ? [
        { index: 0, side: 'right', entryId: null, entryIndex: -1, sub: 0, blank: true, folio: null, runningTitle: '' },
        { index: 1, side: 'left', entryId: 'tpl-l', entryIndex: 0, sub: 0, blank: false, folio: null, runningTitle: '' },
        { index: 2, side: 'right', entryId: 'tpl-r', entryIndex: 1, sub: 0, blank: false, folio: null, runningTitle: '' },
      ]
    : [{ index: 0, side: 'right', entryId: 'tpl-l', entryIndex: 0, sub: 0, blank: false, folio: null, runningTitle: '' }];
  const layout: BookLayout = { pages: insts, flows: {}, margins, raised: [], requiredSpine: 0, firstPage: {}, labels: [] };
  const w = template.spread ? width / 2 : width;
  // text styles this book lacks: they join it when the layout is used
  const lacking = Object.values(template.needs?.styles ?? {}).filter((s) => !book.styles[s.id]);
  return (
    <div class="tpl-pages">
      {lacking.length > 0 && <style>{lacking.map((s) => `.tpl-pages .ts-${s.id}{${styleDecl(s)}}.tpl-pages .ts-${s.id} p{margin:0 0 ${s.spaceAfter}mm}`).join('')}</style>}
      {insts
        .filter((i) => !i.blank)
        .map((i) => (
          <PageThumb book={fake} profile={profile} layout={layout} page={i} width={w} />
        ))}
    </div>
  );
}
