import { useEffect, useRef } from 'preact/hooks';
import type { CSSProperties } from 'preact';
import { coverGeometry, type CoverGeometry, type Margins, type Rect } from '../geometry';
import type { Book, DesignPage, Element, FlowSection, ImageElement, PageEntry, ShapeElement, TextElement, TocElement } from '../model/types';
import type { PrinterProfile } from '../profiles';
import { assetUrl, assetsVersion, bakedUrl, filterCss } from './assets';
import { fillColor, fillCss } from './css';
import { flowClass, FLOW_GAP_MM } from './flow';
import { textBlock, type BookLayout, type PageInstance } from './layout';
import { ornamentSvg } from './ornaments';
import { roman } from '../model/matter';

/** `proof` is what prints, drawn with the screen copies of the pictures. */
export type RenderMode = 'edit' | 'print' | 'proof' | 'thumb';

const mm = (v: number) => `${+v.toFixed(3)}mm`;

/** Where an image sits inside its frame, in mm relative to the frame. */
export function imagePlacement(el: ImageElement, aw: number, ah: number) {
  const s = (el.fit === 'cover' ? Math.max(el.w / aw, el.h / ah) : Math.min(el.w / aw, el.h / ah)) * el.zoom;
  const dw = aw * s;
  const dh = ah * s;
  return { dw, dh, left: ((el.w - dw) / 2) * (1 + el.panX), top: ((el.h - dh) / 2) * (1 + el.panY) };
}

/** Effective print resolution of a placed image. */
export function placedDpi(el: ImageElement, book: Book): number | null {
  const a = el.assetId ? book.assets[el.assetId] : undefined;
  // a picture that is soft on purpose has no sharpness to lose
  if (!a || a.soft) return null;
  const { dw } = imagePlacement(el, a.w, a.h);
  return (a.w * 25.4) / dw;
}

interface ElProps {
  el: Element;
  book: Book;
  mode: RenderMode;
  ox: number;
  oy: number;
  layout?: BookLayout;
  pageId: string;
  editing?: boolean;
  onTextCommit?: (id: string, html: string) => void;
}

export function ElementView(p: ElProps) {
  const { el } = p;
  const style: CSSProperties = {
    position: 'absolute',
    left: mm(p.ox + el.x),
    top: mm(p.oy + el.y),
    width: mm(el.w),
    height: mm(el.h),
    transform: el.rotation ? `rotate(${el.rotation}deg)` : undefined,
    opacity: el.opacity,
  };
  const data: Record<string, string> = p.mode === 'edit' ? { 'data-el': el.id, 'data-page': p.pageId } : {};
  switch (el.type) {
    case 'image':
      return <ImageView {...p} el={el} style={style} data={data} />;
    case 'text':
      return <TextView {...p} el={el} style={style} data={data} />;
    case 'shape':
      return <ShapeView el={el} style={style} data={data} />;
    case 'toc':
      return <TocView {...p} el={el} style={style} data={data} />;
  }
}

type Inner<T> = ElProps & { el: T; style: CSSProperties; data: Record<string, string> };

function ImageView({ el, book, mode, style, data }: Inner<ImageElement>) {
  assetsVersion.value; // re-render when image URLs arrive
  const asset = el.assetId ? book.assets[el.assetId] : undefined;
  const paper = mode === 'print' || mode === 'proof';
  const src = asset ? (mode === 'print' ? bakedUrl(asset.id, el.adjust) ?? assetUrl(asset.id) : assetUrl(asset.id, 'preview')) : undefined;
  const frame: CSSProperties = {
    ...style,
    overflow: 'hidden',
    borderRadius: el.radius ? mm(el.radius) : undefined,
    boxShadow: el.border.width ? `inset 0 0 0 ${mm(el.border.width)} ${el.border.color}` : undefined,
  };
  if (!asset || !src) {
    return (
      <div class={paper ? '' : 'ph'} style={frame} {...data} data-empty={paper ? undefined : '1'}>
        {!paper && <span>{asset ? 'Loading…' : 'Picture'}</span>}
      </div>
    );
  }
  const pl = imagePlacement(el, asset.w, asset.h);
  const filter = mode === 'print' && bakedUrl(asset.id, el.adjust) ? 'none' : filterCss(el.adjust);
  return (
    <div style={frame} {...data}>
      <img
        src={src}
        alt=""
        draggable={false}
        style={{
          position: 'absolute',
          left: mm(pl.left),
          top: mm(pl.top),
          width: mm(pl.dw),
          height: mm(pl.dh),
          maxWidth: 'none',
          transform: el.flipX ? 'scaleX(-1)' : undefined,
          filter: filter === 'none' ? undefined : filter,
        }}
      />
      {el.border.width > 0 && <div style={{ position: 'absolute', inset: 0, boxShadow: frame.boxShadow, borderRadius: frame.borderRadius }} />}
    </div>
  );
}

function sanitize(html: string): string {
  const doc = new DOMParser().parseFromString(`<div>${html}</div>`, 'text/html');
  const out = doc.createElement('div');
  let p: HTMLElement | null = null;
  const inline = (node: Node, into: HTMLElement) => {
    if (node.nodeType === Node.TEXT_NODE) {
      into.appendChild(doc.createTextNode(node.textContent ?? ''));
      return;
    }
    if (!(node instanceof HTMLElement)) return;
    const tag = node.tagName.toLowerCase();
    if (tag === 'br') {
      into.appendChild(doc.createElement('br'));
      return;
    }
    const map: Record<string, string> = { b: 'strong', strong: 'strong', i: 'em', em: 'em', u: 'u' };
    let target = into;
    if (map[tag]) {
      target = doc.createElement(map[tag]);
      into.appendChild(target);
    } else if (node.style?.fontWeight === 'bold' || node.style?.fontWeight === '700') {
      target = doc.createElement('strong');
      into.appendChild(target);
    } else if (node.style?.fontStyle === 'italic') {
      target = doc.createElement('em');
      into.appendChild(target);
    }
    node.childNodes.forEach((c) => inline(c, target));
  };
  doc.body.firstElementChild!.childNodes.forEach((node) => {
    const tag = node instanceof HTMLElement ? node.tagName.toLowerCase() : '';
    if (tag === 'p' || tag === 'div') {
      p = doc.createElement('p');
      out.appendChild(p);
      node.childNodes.forEach((c) => inline(c, p!));
      p = null;
    } else {
      if (!p) {
        p = doc.createElement('p');
        out.appendChild(p);
      }
      inline(node, p);
    }
  });
  out.querySelectorAll('p').forEach((para) => {
    if (!para.textContent && !para.querySelector('br')) para.appendChild(doc.createElement('br'));
  });
  return out.innerHTML;
}

function TextView({ el, mode, style, data, editing, onTextCommit }: Inner<TextElement>) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!editing || !ref.current) return;
    const node = ref.current;
    node.innerHTML = el.html;
    node.focus();
    const range = document.createRange();
    range.selectNodeContents(node);
    const sel = getSelection();
    sel?.removeAllRanges();
    sel?.addRange(range);
  }, [editing]);
  const box: CSSProperties = {
    ...style,
    background: fillCss(el.fill),
    padding: el.padding ? mm(el.padding) : undefined,
    boxSizing: 'border-box',
    display: 'flex',
    flexDirection: 'column',
    justifyContent: el.valign === 'middle' ? 'center' : el.valign === 'bottom' ? 'flex-end' : 'flex-start',
    writingMode: el.vertical ? 'vertical-rl' : undefined,
    alignItems: el.vertical ? 'center' : undefined,
    overflow: mode === 'edit' && !editing ? 'visible' : undefined,
  };
  const inner: CSSProperties = {
    textAlign: el.align,
    color: el.color,
    fontSize: el.sizePt ? `${el.sizePt}pt` : undefined,
    textWrap: el.tidy ? 'pretty' : undefined,
    outline: 'none',
    minHeight: editing ? '1em' : undefined,
    whiteSpace: el.vertical ? 'nowrap' : undefined,
    // spine lettering: as wide as its line, so the box's middle setting centres it across the spine
    width: el.vertical ? 'auto' : undefined,
  };
  return (
    <div class={`ts-${el.styleId} tbox`} style={box} {...data} data-text="1">
      {editing ? (
        <div
          ref={ref}
          class="tx"
          contentEditable
          style={inner}
          onBlur={(e) => onTextCommit?.(el.id, sanitize((e.currentTarget as HTMLElement).innerHTML))}
          onKeyDown={(e) => {
            if (e.key === 'Escape') (e.currentTarget as HTMLElement).blur();
            e.stopPropagation();
          }}
        />
      ) : (
        <div class="tx" style={inner} dangerouslySetInnerHTML={{ __html: el.html }} />
      )}
    </div>
  );
}

function ShapeView({ el, style, data }: { el: ShapeElement; style: CSSProperties; data: Record<string, string> }) {
  if (el.shape === 'ornament') {
    const { viewBox, inner } = ornamentSvg(el.ornament, el.stroke.width || 1.6);
    return (
      <div style={{ ...style, color: fillColor(el.fill) }} {...data}>
        <svg viewBox={viewBox} preserveAspectRatio="xMidYMid meet" width="100%" height="100%" dangerouslySetInnerHTML={{ __html: inner }} />
      </div>
    );
  }
  if (el.shape === 'line') {
    return (
      <div style={style} {...data}>
        <div style={{ position: 'absolute', left: 0, right: 0, top: '50%', height: mm(Math.max(el.stroke.width, 0.1)), transform: 'translateY(-50%)', background: el.stroke.color }} />
      </div>
    );
  }
  const box: CSSProperties = {
    ...style,
    background: fillCss(el.fill),
    borderRadius: el.shape === 'ellipse' ? '50%' : el.radius ? mm(el.radius) : undefined,
    boxShadow: el.stroke.width ? `inset 0 0 0 ${mm(el.stroke.width)} ${el.stroke.color}` : undefined,
  };
  return (
    <div style={box} {...data}>
      {el.double && el.stroke.width > 0 && (
        <div
          style={{
            position: 'absolute',
            inset: mm(el.stroke.width * 3),
            boxShadow: `inset 0 0 0 ${mm(el.stroke.width / 2)} ${el.stroke.color}`,
            borderRadius: el.shape === 'ellipse' ? '50%' : el.radius ? mm(Math.max(0, el.radius - el.stroke.width * 3)) : undefined,
          }}
        />
      )}
    </div>
  );
}

/** Entries listed in a contents page, with their printed page numbers. */
export function tocEntries(book: Book, layout?: BookLayout): { title: string; folio: string; num: string; part: boolean }[] {
  return book.pages
    .filter((e): e is PageEntry => (e.type === 'flow' ? e.inToc && Boolean(e.title || e.label) : Boolean(e.tocTitle)))
    .filter((e) => !(e.type === 'flow' && layout?.flows[e.id]?.count === 0))
    .map((e) => {
      const first = layout?.firstPage[e.id];
      const folio = first === undefined ? '' : (layout?.labels?.[first] ?? String(first + 1));
      const isChapter = e.type === 'flow' && e.role === 'chapter' && e.number;
      const num = isChapter && book.design?.chapterLabel !== 'none' ? (book.design?.chapterLabel === 'roman' ? roman(e.number!) : String(e.number)) : '';
      const title = e.type === 'flow' ? e.title || e.label : e.tocTitle!;
      return { title, folio, num, part: e.role === 'part' };
    });
}

function TocView({ el, book, layout, style, data }: Inner<TocElement>) {
  const all = tocEntries(book, layout);
  const numbered = all.some((e) => e.num);
  const entries = el.range ? all.slice(el.range.from, el.range.from + el.range.count) : all;
  return (
    <div class={`ts-${el.styleId} toc${el.compact ? ' compact' : ''}`} style={{ ...style, color: el.color }} {...data}>
      {all.length === 0 && <p style={{ opacity: 0.5 }}>Chapters and pages with a contents title appear here.</p>}
      {entries.map((e) =>
        e.part ? (
          <p class="toc-row toc-part">
            <span class="toc-title">{e.title}</span>
          </p>
        ) : (
          <p class={`toc-row${el.leader ? ' leader' : ''}`}>
            {numbered && <span class="toc-num">{e.num}</span>}
            <span class="toc-title">{e.title}</span>
            <span class="toc-dots" />
            <span class="toc-folio">{e.folio}</span>
          </p>
        ),
      )}
    </div>
  );
}

// ---------- pages ----------

export function partnerIndex(page: PageInstance, layout: BookLayout): number | null {
  const i = page.side === 'left' ? page.index + 1 : page.index - 1;
  return i >= 0 && i < layout.pages.length && page.index !== 0 ? i : null;
}

interface PageProps {
  book: Book;
  profile: PrinterProfile;
  layout: BookLayout;
  page: PageInstance;
  mode: RenderMode;
  guides?: boolean;
  /** Hide the bleed on the spine side, for side-by-side spreads in the editor. */
  clipSpine?: boolean;
  editingId?: string | null;
  onTextCommit?: (id: string, html: string) => void;
  overlay?: preact.ComponentChildren;
}

export function PageView(p: PageProps) {
  const { book, profile, layout, page, mode } = p;
  const b = profile.bleed;
  const W = profile.trim.w + 2 * b;
  const H = profile.trim.h + 2 * b;
  const entry = page.blank ? null : book.pages[page.entryIndex];
  const pi = partnerIndex(page, layout);
  const partner = pi !== null ? layout.pages[pi] : null;
  const partnerEntry = partner && !partner.blank ? book.pages[partner.entryIndex] : null;
  const partnerOffset = page.side === 'left' ? profile.trim.w : -profile.trim.w;
  const sheet: CSSProperties = {
    position: 'relative',
    width: mm(W),
    height: mm(H),
    overflow: 'hidden',
    background: entry ? fillCss(entry.background) : '#fff',
    clipPath: p.clipSpine ? (page.side === 'left' ? `inset(0 ${mm(b)} 0 0)` : `inset(0 0 0 ${mm(b)})`) : undefined,
  };
  const els = (e: PageEntry | null, offset: number) =>
    e?.type === 'design'
      ? e.elements.map((el) => (
          <ElementView
            key={`${e.id}-${el.id}`}
            el={el}
            book={book}
            mode={mode}
            ox={b + offset}
            oy={b}
            layout={layout}
            pageId={e.id}
            editing={p.editingId === el.id && offset === 0}
            onTextCommit={p.onTextCommit}
          />
        ))
      : null;
  // A design page's background continues into the facing page's spine bleed.
  const partnerBg =
    partnerEntry && entry ? (
      <div
        style={{
          position: 'absolute',
          top: 0,
          height: '100%',
          width: mm(b),
          [page.side === 'left' ? 'right' : 'left']: 0,
          background: fillCss(partnerEntry.background),
        }}
      />
    ) : null;
  return (
    <div class="sheet" style={sheet} data-page-index={page.index} data-side={page.side}>
      {partnerBg}
      {partnerEntry?.type === 'design' && <div class="partner">{els(crossing(partnerEntry, page.side, profile), partnerOffset)}</div>}
      {els(entry, 0)}
      {entry?.type === 'flow' && <FlowView section={entry} page={page} layout={layout} profile={profile} book={book} />}
      {entry && <Chrome book={book} profile={profile} layout={layout} page={page} entry={entry} />}
      {p.guides && <PageGuides profile={profile} side={page.side} margins={layout.margins} requiredSpine={layout.requiredSpine} />}
      {p.overlay}
    </div>
  );
}

/**
 * The facing page's elements that really cross the spine. Artwork that only
 * runs into its own page's spine-side bleed stays on its own page; drawing it
 * on this page would put a sliver of it inside this page's trim.
 */
function crossing(entry: DesignPage, side: 'left' | 'right', profile: PrinterProfile): DesignPage {
  const W = profile.trim.w;
  const b = profile.bleed;
  const reach = (el: DesignPage['elements'][number]) => {
    const a = ((el.rotation || 0) * Math.PI) / 180;
    const half = (Math.abs(el.w * Math.cos(a)) + Math.abs(el.h * Math.sin(a))) / 2;
    const cx = el.x + el.w / 2;
    return [cx - half, cx + half];
  };
  // This page is on the right: the partner is the left page, so keep what passes its spine bleed.
  const keep = side === 'right' ? (el: DesignPage['elements'][number]) => reach(el)[1] > W + b + 0.01 : (el: DesignPage['elements'][number]) => reach(el)[0] < -b - 0.01;
  return { ...entry, elements: entry.elements.filter(keep) };
}

function FlowView({ section, page, layout, profile, book }: { section: FlowSection; page: PageInstance; layout: BookLayout; profile: PrinterProfile; book: Book }) {
  const flow = layout.flows[section.id];
  if (!flow) return null;
  const tb = textBlock(profile, layout.margins, page.side);
  const b = profile.bleed;
  return (
    <div style={{ position: 'absolute', left: mm(b + tb.x), top: mm(b + tb.y), width: mm(tb.w), height: mm(tb.h), overflow: 'hidden' }} data-flow={section.id}>
      <div
        class={flowClass(section)}
        lang={book.meta.language || 'en'}
        style={{
          width: mm(tb.w),
          height: mm(tb.h),
          columnWidth: mm(tb.w),
          columnGap: mm(FLOW_GAP_MM),
          columnFill: 'auto',
          transform: `translateX(-${mm(page.sub * (tb.w + FLOW_GAP_MM))})`,
        }}
        dangerouslySetInnerHTML={{ __html: flow.html }}
      />
    </div>
  );
}

function Chrome({ book, profile, layout, page, entry }: { book: Book; profile: PrinterProfile; layout: BookLayout; page: PageInstance; entry: PageEntry }) {
  const m = layout.margins;
  const b = profile.bleed;
  const tb = textBlock(profile, m, page.side);
  const outsideAlign = page.side === 'left' ? 'left' : 'right';
  const firstOfChapter = entry.type === 'flow' && page.sub === 0 && entry.showTitle;
  const verso = book.design?.versoHead === 'author' && book.meta.author ? book.meta.author : book.meta.title;
  const headText = page.side === 'left' ? verso : page.runningTitle || book.meta.title;
  const showHead = entry.chrome.header && !firstOfChapter && headText;
  const folioAlign = book.numbering.position === 'center' ? 'center' : outsideAlign;
  return (
    <>
      {showHead && (
        <div
          class="ts-running"
          style={{ position: 'absolute', left: mm(b + tb.x), width: mm(tb.w), top: mm(b + m.top / 2), transform: 'translateY(-50%)', textAlign: outsideAlign, whiteSpace: 'nowrap', overflow: 'hidden' }}
        >
          {headText}
        </div>
      )}
      {page.folio !== null && (
        <div
          class="ts-folio"
          style={{ position: 'absolute', left: mm(b + tb.x), width: mm(tb.w), top: mm(b + profile.trim.h - m.bottom / 2), transform: 'translateY(-50%)', textAlign: folioAlign }}
        >
          {page.folio}
        </div>
      )}
    </>
  );
}

// ---------- guides ----------

export const GUIDE = {
  bleed: '#2c6e8a',
  quiet: '#5fcbe0',
  trim: '#e0245e',
  margin: '#8b8bd0',
  wrap: '#e0a72b',
  wraparound: '#0d1b2a',
  spine: '#bfeaf0',
  fold: '#f08c00',
};
const r3 = (n: number) => +n.toFixed(3);
const rectPath = (r: Rect) => `M${r3(r.x)} ${r3(r.y)}h${r3(r.w)}v${r3(r.h)}h${r3(-r.w)}z`;
const inset = (r: Rect, d: number): Rect => ({ x: r.x + d, y: r.y + d, w: r.w - 2 * d, h: r.h - 2 * d });
function Ring({ outer, inner, fill, opacity }: { outer: Rect; inner: Rect; fill: string; opacity: number }) {
  return <path d={rectPath(outer) + rectPath(inner)} fill={fill} fill-opacity={opacity} fill-rule="evenodd" />;
}

export function PageGuides({ profile, side, margins, requiredSpine }: { profile: PrinterProfile; side: 'left' | 'right'; margins: Margins; requiredSpine: number }) {
  const b = profile.bleed;
  const W = profile.trim.w + 2 * b;
  const H = profile.trim.h + 2 * b;
  const trim: Rect = { x: b, y: b, w: profile.trim.w, h: profile.trim.h };
  const q = profile.interior.quiet;
  const qLeft = side === 'left' ? q.outer : requiredSpine;
  const qRight = side === 'left' ? requiredSpine : q.outer;
  const quiet: Rect = { x: b + qLeft, y: b + q.top, w: profile.trim.w - qLeft - qRight, h: profile.trim.h - q.top - q.bottom };
  const tb = textBlock(profile, margins, side);
  const foldX = side === 'left' ? b + profile.trim.w : b;
  return (
    <svg class="guides" viewBox={`0 0 ${r3(W)} ${r3(H)}`} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none', zIndex: 40 }}>
      <Ring outer={{ x: 0, y: 0, w: W, h: H }} inner={trim} fill={GUIDE.bleed} opacity={0.28} />
      <Ring outer={trim} inner={quiet} fill={GUIDE.quiet} opacity={0.2} />
      <rect x={b + tb.x} y={b + tb.y} width={tb.w} height={tb.h} fill="none" stroke={GUIDE.margin} stroke-width="0.3" stroke-dasharray="1 1" />
      <rect x={b} y={b} width={profile.trim.w} height={profile.trim.h} fill="none" stroke={GUIDE.trim} stroke-width="0.35" stroke-dasharray="2 1.2" />
      <line x1={foldX} y1={0} x2={foldX} y2={H} stroke={GUIDE.fold} stroke-width="0.45" stroke-dasharray="2.5 1.2" />
    </svg>
  );
}

// ---------- cover ----------

export function CoverView({ book, profile, mode, guides, editingId, onTextCommit, overlay }: Omit<PageProps, 'layout' | 'page'> & { layout?: BookLayout }) {
  const g = coverGeometry(profile, book.cover.spine);
  const b = profile.bleed;
  return (
    <div class="sheet cover-sheet" style={{ position: 'relative', width: mm(g.width), height: mm(g.height), overflow: 'hidden', background: fillCss(book.cover.background) }}>
      {book.cover.elements.map((el) => (
        <ElementView key={el.id} el={el} book={book} mode={mode} ox={b} oy={b} pageId="cover" editing={editingId === el.id} onTextCommit={onTextCommit} />
      ))}
      {guides && <CoverGuides profile={profile} g={g} />}
      {overlay}
    </div>
  );
}

export function CoverGuides({ profile, g }: { profile: PrinterProfile; g: CoverGeometry }) {
  const sheet: Rect = { x: 0, y: 0, w: g.width, h: g.height };
  const boards: Rect = { x: g.back.x, y: g.back.y, w: g.front.x + g.front.w - g.back.x, h: g.back.h };
  const nt = profile.cover.wraparoundNoText;
  const q = profile.cover.quiet;
  const label = (x: number, y: number, t: string, c: string) => (
    <text x={x} y={y} fill={c} font-size="3.2" font-family="Inter, sans-serif" font-weight="600" text-anchor="middle" letter-spacing="0.3">
      {t}
    </text>
  );
  return (
    <svg class="guides" viewBox={`0 0 ${r3(g.width)} ${r3(g.height)}`} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none', zIndex: 40 }}>
      <Ring outer={sheet} inner={g.trim} fill={GUIDE.bleed} opacity={0.35} />
      <Ring outer={g.trim} inner={boards} fill={GUIDE.wrap} opacity={0.3} />
      <rect x={g.spineRect.x} y={g.spineRect.y} width={g.spineRect.w} height={g.spineRect.h} fill={GUIDE.spine} fill-opacity="0.18" />
      {[g.back, g.front].map((panel) => (
        <>
          <Ring outer={panel} inner={inset(panel, nt)} fill={GUIDE.wraparound} opacity={0.3} />
          <Ring outer={inset(panel, nt)} inner={inset(panel, nt + q)} fill={GUIDE.quiet} opacity={0.22} />
        </>
      ))}
      <rect x={g.trim.x} y={g.trim.y} width={g.trim.w} height={g.trim.h} fill="none" stroke={GUIDE.trim} stroke-width="0.5" stroke-dasharray="3 1.6" />
      {[g.spineRect.x, g.spineRect.x + g.spineRect.w].map((x) => (
        <line x1={x} y1={0} x2={x} y2={g.height} stroke={GUIDE.fold} stroke-width="0.5" stroke-dasharray="3 1.6" />
      ))}
      {label(g.back.x + g.back.w / 2, g.trim.y + 11, 'BACK', GUIDE.wraparound)}
      {label(g.front.x + g.front.w / 2, g.trim.y + 11, 'FRONT', GUIDE.wraparound)}
      {label(g.width / 2, g.trim.y + 11, 'SPINE', GUIDE.wraparound)}
    </svg>
  );
}

export type { DesignPage };
