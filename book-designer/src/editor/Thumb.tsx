import { coverGeometry } from '../geometry';
import { designPage } from '../model/defaults';
import { applyTemplate, templateCtx, type PageTemplate } from '../model/templates';
import type { Book, PageEntry } from '../model/types';
import type { PrinterProfile } from '../profiles';
import type { BookLayout, PageInstance } from '../render/layout';
import { CoverView, PageView } from '../render/views';

const PX_PER_MM = 96 / 25.4;

/** A page drawn small: trim only, no bleed. */
export function PageThumb({ book, profile, layout, page, width }: { book: Book; profile: PrinterProfile; layout: BookLayout; page: PageInstance; width: number }) {
  const z = width / (profile.trim.w * PX_PER_MM);
  return (
    <div class="thumb" style={{ width: `${width}px`, height: `${profile.trim.h * PX_PER_MM * z}px` }}>
      <div style={{ zoom: z, position: 'relative', left: `-${profile.bleed}mm`, top: `-${profile.bleed}mm` }}>
        <PageView book={book} profile={profile} layout={layout} page={page} mode="thumb" />
      </div>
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

/** Preview of a layout template, on one page or a spread, using the book's own styles. */
export function TemplatePreview({ template, book, profile, margins, width }: { template: PageTemplate; book: Book; profile: PrinterProfile; margins: BookLayout['margins']; width: number }) {
  const side = template.spread ? 'left' : 'right';
  const r = template.build(templateCtx(book, profile, margins, side));
  const left = applyTemplate(designPage({ id: 'tpl-l' }), r, false);
  const pages: PageEntry[] = template.spread ? [left, designPage({ id: 'tpl-r', elements: r.right?.elements ?? [], background: r.right?.background ?? r.background ?? left.background })] : [left];
  const fake: Book = { ...book, pages };
  const insts: PageInstance[] = template.spread
    ? [
        { index: 0, side: 'right', entryId: null, entryIndex: -1, sub: 0, blank: true, folio: null, runningTitle: '' },
        { index: 1, side: 'left', entryId: 'tpl-l', entryIndex: 0, sub: 0, blank: false, folio: null, runningTitle: '' },
        { index: 2, side: 'right', entryId: 'tpl-r', entryIndex: 1, sub: 0, blank: false, folio: null, runningTitle: '' },
      ]
    : [{ index: 0, side: 'right', entryId: 'tpl-l', entryIndex: 0, sub: 0, blank: false, folio: null, runningTitle: '' }];
  const layout: BookLayout = { pages: insts, flows: {}, margins, raised: [], requiredSpine: 0, firstPage: {}, labels: [] };
  const w = template.spread ? width / 2 : width;
  return (
    <div class="tpl-pages">
      {insts
        .filter((i) => !i.blank)
        .map((i) => (
          <PageThumb book={fake} profile={profile} layout={layout} page={i} width={w} />
        ))}
    </div>
  );
}
