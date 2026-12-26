import { coverGeometry } from '../geometry';
import type { PrinterProfile } from '../profiles';
import type { Book, Element, SpineSpec } from './types';

/**
 * The spine of a hardback is the thickness of its pages plus the case (boards,
 * cloth, hinge). Page thickness comes from the paper: one leaf is two pages.
 * The figures are the printer's; its spine calculator has the final word, and
 * a fixed width keeps it.
 */
export interface Paper {
  id: string;
  name: string;
  /** Thickness of one leaf (two pages), in mm. */
  leafMm: number;
}

/**
 * YouLovePrint's own thicknesses, from the order form of its hardback books
 * (read in December 2026). 80gsm is not offered there: a typical figure.
 */
export const PAPERS: Paper[] = [
  { id: 'uncoated-80', name: '80gsm uncoated (novels)', leafMm: 0.1 },
  { id: 'uncoated-90', name: '90gsm uncoated', leafMm: 0.114 },
  { id: 'uncoated-120', name: '120gsm uncoated', leafMm: 0.143 },
  { id: 'uncoated-150', name: '150gsm uncoated', leafMm: 0.174 },
  { id: 'silk-115', name: '115gsm silk', leafMm: 0.095 },
  { id: 'silk-130', name: '130gsm silk', leafMm: 0.108 },
  { id: 'silk-150', name: '150gsm silk (picture books)', leafMm: 0.122 },
  { id: 'silk-170', name: '170gsm silk', leafMm: 0.138 },
  { id: 'silk-200', name: '200gsm silk', leafMm: 0.168 },
  { id: 'gloss-130', name: '130gsm gloss', leafMm: 0.095 },
  { id: 'gloss-150', name: '150gsm gloss', leafMm: 0.108 },
  { id: 'gloss-170', name: '170gsm gloss', leafMm: 0.122 },
];

export const paperById = (id: string) => PAPERS.find((p) => p.id === id);

/**
 * The book's spine settings. Books from before spines were worked out keep a
 * width someone typed in (fixed); one still at the printer's default follows
 * the page count.
 */
export function spineSpecOf(book: Book, profile: PrinterProfile): SpineSpec {
  return book.cover.spineSpec ?? { mode: book.cover.spine === profile.cover.defaultSpine ? 'auto' : 'fixed', paper: profile.cover.spineCalc.defaultPaper };
}

export function leafMmOf(spec: SpineSpec, profile: PrinterProfile): number {
  if (spec.paper === 'custom' && spec.leafMm && spec.leafMm > 0) return spec.leafMm;
  return (paperById(spec.paper) ?? paperById(profile.cover.spineCalc.defaultPaper) ?? PAPERS[0]).leafMm;
}

export function paperName(spec: SpineSpec, profile: PrinterProfile): string {
  if (spec.paper === 'custom') return `custom paper (${leafMmOf(spec, profile)} mm a leaf)`;
  return (paperById(spec.paper) ?? paperById(profile.cover.spineCalc.defaultPaper))?.name.replace(/ \(.*\)$/, '') ?? 'paper';
}

/** How the spine is worked out, for showing: leaves, block, case and the rounded width. */
export function spineBreakdown(pages: number, spec: SpineSpec, profile: PrinterProfile) {
  const { caseAllowance, minimum } = profile.cover.spineCalc;
  // Books print in pairs of pages, so an odd count gains a blank last page.
  const leaves = Math.ceil(Math.max(0, pages) / 2);
  const leafMm = leafMmOf(spec, profile);
  const block = leaves * leafMm;
  const raw = block + caseAllowance;
  // To a hundredth, as the printer's calculator shows it.
  const width = Math.max(minimum, Math.round(raw * 100) / 100);
  return { leaves, leafMm, block: Math.round(block * 100) / 100, caseAllowance, raw: Math.round(raw * 100) / 100, width, atMinimum: width === minimum && raw < minimum };
}

export const spineFor = (pages: number, spec: SpineSpec, profile: PrinterProfile) => spineBreakdown(pages, spec, profile).width;

/** The size spine lettering takes on a spine this wide: it has to fit across it. */
export const spineTextSize = (spine: number) => Math.round(Math.min(13, spine * 1.2) * 10) / 10;

/**
 * Change the spine width and re-fit the cover: the front moves with the spine,
 * spine items are re-centred, spine lettering resized to fit across it, and
 * full-wrap items stretch. Works on a book or an immer draft.
 */
export function setSpine(book: Book, profile: PrinterProfile, to: number): void {
  const from = book.cover.spine;
  if (Math.abs(to - from) < 0.001) return;
  book.cover.elements = respine(book.cover.elements, profile, from, to);
  book.cover.spine = to;
}

/**
 * When the spine width changes, keep the front cover where it was relative to
 * its board, centre spine items on the new spine and stretch full-wrap items.
 * Spine lettering that was sized to the spine follows it; any larger is brought
 * down so it still fits across.
 */
export function respine(elements: Element[], profile: PrinterProfile, from: number, to: number): Element[] {
  const d = to - from;
  if (!d) return elements;
  const g = coverGeometry(profile, from);
  const spineL = g.spineRect.x - profile.bleed;
  const spineR = spineL + from;
  return elements.map((el) => {
    const cx = el.x + el.w / 2;
    if (el.x <= spineL + 0.01 && el.x + el.w >= spineR - 0.01 && el.w > from + 0.01) return { ...el, w: el.w + d };
    if (cx > spineR) return { ...el, x: el.x + d };
    if (cx >= spineL) {
      const wasSpineWide = Math.abs(el.w - from) < 0.01;
      const w = wasSpineWide ? to : el.w;
      const x = wasSpineWide ? el.x : el.x + d / 2;
      if (el.type === 'text' && el.vertical) {
        const size = el.sizePt;
        const fitted = size === undefined || Math.abs(size - spineTextSize(from)) < 0.05 ? spineTextSize(to) : Math.min(size, to * 1.2);
        return { ...el, x, w, sizePt: fitted };
      }
      return { ...el, x, w };
    }
    return el;
  });
}

/**
 * Bring an automatic spine in step with the page count, saving the setting on
 * the book so it stays automatic once the width has moved off the default.
 * Returns whether anything changed.
 */
export function syncSpine(book: Book, profile: PrinterProfile, pages: number): boolean {
  const spec = spineSpecOf(book, profile);
  if (spec.mode !== 'auto') return false;
  const want = spineFor(pages, spec, profile);
  if (book.cover.spineSpec && Math.abs(want - book.cover.spine) < 0.005) return false;
  book.cover.spineSpec = { ...spec };
  setSpine(book, profile, want);
  return true;
}

/** The width the spine should be now: the page-count figure, or the fixed width. */
export function wantedSpine(book: Book, profile: PrinterProfile, pages: number): number {
  const spec = spineSpecOf(book, profile);
  return spec.mode === 'auto' ? spineFor(pages, spec, profile) : book.cover.spine;
}
