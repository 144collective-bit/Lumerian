import type { PrinterProfile } from './profiles';

/** Rectangle in millimetres, origin top-left of the full sheet (bleed included). */
export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Margins {
  top: number;
  bottom: number;
  outside: number;
  inside: number;
}

export const MM_PER_INCH = 25.4;
export const PT_PER_MM = 72 / MM_PER_INCH;

/** Spine-side quiet area the printer requires for a given page count. */
export function requiredSpineQuiet(profile: PrinterProfile, pages: number): number {
  const { quiet, spineGrowthMmPer10Pages, spineGrowthBasePages } = profile.interior;
  const extraPages = Math.max(0, pages - spineGrowthBasePages);
  return quiet.spine + Math.floor(extraPages / 10) * spineGrowthMmPer10Pages;
}

/**
 * Text-block margins that honour the printer's quiet areas.
 * Anything the designer set too small is raised to the minimum and reported.
 */
export function interiorMargins(
  profile: PrinterProfile,
  wanted: Margins,
  pages: number,
): { margins: Margins; raised: (keyof Margins)[] } {
  const q = profile.interior.quiet;
  const minimum: Margins = {
    top: q.top,
    bottom: q.bottom,
    outside: q.outer,
    inside: requiredSpineQuiet(profile, pages),
  };
  const margins = { ...wanted };
  const raised: (keyof Margins)[] = [];
  for (const key of Object.keys(minimum) as (keyof Margins)[]) {
    if (margins[key] < minimum[key]) {
      margins[key] = minimum[key];
      raised.push(key);
    }
  }
  return { margins, raised };
}

/** Interior quiet-area rectangle for one page, in sheet coordinates (bleed included). */
export function interiorQuietRect(profile: PrinterProfile, side: 'left' | 'right', pages: number): Rect {
  const { trim, bleed } = profile;
  const q = profile.interior.quiet;
  const spine = requiredSpineQuiet(profile, pages);
  // A left (verso) page has the spine on its right edge; a right (recto) page on its left.
  const leftInset = side === 'left' ? q.outer : spine;
  const rightInset = side === 'left' ? spine : q.outer;
  return {
    x: bleed + leftInset,
    y: bleed + q.top,
    w: trim.w - leftInset - rightInset,
    h: trim.h - q.top - q.bottom,
  };
}

export interface CoverGeometry {
  /** Full flat sheet, bleed included. */
  width: number;
  height: number;
  spine: number;
  /** Finished flat size (what remains after trimming the bleed). */
  trim: Rect;
  back: Rect;
  spineRect: Rect;
  front: Rect;
  /** Where text and important elements may go. */
  backSafe: Rect;
  frontSafe: Rect;
  spineSafe: Rect;
}

export function coverGeometry(profile: PrinterProfile, spine: number): CoverGeometry {
  const { bleed } = profile;
  const { insideWrap, board, wraparoundNoText, quiet } = profile.cover;
  const width = 2 * bleed + 2 * insideWrap + 2 * board.w + spine;
  const height = 2 * bleed + 2 * insideWrap + board.h;
  const top = bleed + insideWrap;
  const back: Rect = { x: bleed + insideWrap, y: top, w: board.w, h: board.h };
  const spineRect: Rect = { x: back.x + board.w, y: top, w: spine, h: board.h };
  const front: Rect = { x: spineRect.x + spine, y: top, w: board.w, h: board.h };
  const inset = wraparoundNoText + quiet;
  const shrink = (r: Rect): Rect => ({ x: r.x + inset, y: r.y + inset, w: r.w - 2 * inset, h: r.h - 2 * inset });
  return {
    width,
    height,
    spine,
    trim: { x: bleed, y: bleed, w: width - 2 * bleed, h: height - 2 * bleed },
    back,
    spineRect,
    front,
    backSafe: shrink(back),
    frontSafe: shrink(front),
    spineSafe: { x: spineRect.x, y: spineRect.y + inset, w: spine, h: board.h - 2 * inset },
  };
}

/**
 * Effective resolution of an image scaled to cover an area (CSS object-fit: cover).
 * The shorter side relative to the area decides.
 */
export function effectiveDpi(pxW: number, pxH: number, mmW: number, mmH: number): number {
  return Math.min(pxW / (mmW / MM_PER_INCH), pxH / (mmH / MM_PER_INCH));
}

/** Pixels needed to reach a target dpi over an area. */
export function pixelsNeeded(mmW: number, mmH: number, dpi: number): { w: number; h: number } {
  return { w: Math.ceil((mmW / MM_PER_INCH) * dpi), h: Math.ceil((mmH / MM_PER_INCH) * dpi) };
}
