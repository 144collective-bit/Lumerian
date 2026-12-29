import { useLayoutEffect, useRef, useState } from 'preact/hooks';
import type { RefObject } from 'preact';
import type { GuideLines } from '../model/types';
import { book, update } from '../store/state';

/** Rulers along the top and left of the pages. A line pulled out of one stays where it is let go, and items snap to it. */
export const RULER = 22;

/** Your lines on the spread in view, in spread millimetres. `n` is the line's place in the book's list. */
export function linesOn(g: GuideLines | undefined, cover: boolean, bl: number, W: number): { x: { at: number; n: number }[]; y: { at: number; n: number }[] } {
  // on pages, x is counted from the outside edge, so facing pages have it as mirror images
  return {
    x: (g?.x ?? []).flatMap((v, n) => (cover ? [{ at: bl + v, n }] : [{ at: bl + v, n }, { at: bl + 2 * W - v, n }])),
    y: (g?.y ?? []).map((v, n) => ({ at: bl + v, n })),
  };
}
/** Where a line let go at a place on the spread is kept. */
export const keptAt = (axis: 'x' | 'y', at: number, cover: boolean, bl: number, W: number) => Math.round((axis === 'x' && !cover && at > bl + W ? bl + 2 * W - at : at - bl) * 100) / 100;

/** Add, move or (with `to` null) take away one of your lines. */
export function setLine(cover: boolean, axis: 'x' | 'y', n: number, to: number | null) {
  if (to === null && n < 0) return;
  update((d) => {
    const g = ((d.guides ??= {})[cover ? 'cover' : 'pages'] ??= { x: [], y: [] })[axis];
    if (to === null) g.splice(n, 1);
    else if (n < 0) g.push(to);
    else g[n] = to;
  });
}
export const hasLines = () => Object.values(book.value?.guides ?? {}).some((g) => g.x.length + g.y.length > 0);
export const clearLines = () => update((d) => void delete d.guides);

const STEPS = [1, 2, 5, 10, 20, 50, 100];

function Strip({ axis, start, px, zeros, length }: { axis: 'x' | 'y'; start: number; px: number; zeros: { at: number; from: number; to: number }[]; length: number }) {
  // numbers no closer than 46 px, and a fine mark no closer than 5
  const big = STEPS.find((s) => s * px >= 46) ?? 200, small = [1, 2, 5, 10, 20, 50].find((s) => s * px >= 5 && big % s === 0) ?? big;
  const marks: { p: number; n: number; told: boolean }[] = [];
  for (const [i, z] of zeros.entries())
    for (let n = Math.ceil(z.from / small) * small; n <= z.to + 1e-6; n += small) {
      const p = start + (z.at + n) * px;
      if (p >= 0 && p <= length) marks.push({ p, n, told: n % big === 0 && (i === zeros.length - 1 || (z.to - n) * px > 30) });
    }
  const across = axis === 'x';
  return (
    <svg class={`ruler ${axis}`} data-ruler={axis} width={across ? length : RULER} height={across ? RULER : length}>
      <path d={marks.map(({ p, n }) => { const s = n % big === 0 ? 9 : 5, q = Math.round(p) + 0.5; return across ? `M${q} ${RULER}v${-s}` : `M${RULER} ${q}h${-s}`; }).join('')} />
      {marks.filter((m) => m.told).map(({ p, n }) => (across ? <text key={p} x={p + 3} y={11}>{n}</text> : <text key={p} transform={`translate(11 ${p + 3}) rotate(90)`}>{n}</text>))}
    </svg>
  );
}

/** `size` is the spread's, in millimetres with its bleed, and `px` how many pixels a millimetre takes on screen. */
export function Rulers({ stage, spread, px, size, bl, pages }: { stage: RefObject<HTMLDivElement | null>; spread: RefObject<HTMLDivElement | null>; px: number; size: { w: number; h: number }; bl: number; pages: { W: number; H: number } | null }) {
  const [at, setAt] = useState({ x: 0, y: 0, w: 0, h: 0 }), last = useRef(at);
  const look = () => {
    const s = stage.current?.getBoundingClientRect(), r = spread.current?.getBoundingClientRect();
    if (!s || !r) return;
    const now = { x: r.left - s.left, y: r.top - s.top, w: s.width, h: s.height }, was = last.current;
    if (Math.abs(now.x - was.x) + Math.abs(now.y - was.y) + Math.abs(now.w - was.w) + Math.abs(now.h - was.h) < 0.3) return;
    last.current = now;
    setAt(now);
  };
  // after every draw: the pages may have moved
  useLayoutEffect(look);
  useLayoutEffect(() => {
    const scroller = stage.current?.querySelector('.stage-scroll');
    scroller?.addEventListener('scroll', look);
    return () => scroller?.removeEventListener('scroll', look);
  }, []);
  // each page is measured from its own left edge, as the settings on the right give it
  const across = pages ? [{ at: bl, from: 0, to: pages.W - 0.01 }, { at: bl + pages.W, from: 0, to: pages.W }] : [{ at: bl, from: 0, to: size.w - 2 * bl }];
  return (
    <>
      <Strip axis="x" start={at.x} px={px} zeros={across} length={at.w} />
      <Strip axis="y" start={at.y} px={px} zeros={[{ at: bl, from: 0, to: size.h - 2 * bl }]} length={at.h} />
      <i class="ruler-corner" title="Pull a line out of a ruler. Pull it back to remove it." />
    </>
  );
}
