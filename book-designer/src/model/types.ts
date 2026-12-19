/**
 * The book document. Every length is in millimetres. Element positions are
 * measured from the top-left corner of the page's trim (the finished edge), so
 * the bleed starts at -bleed and an element on a left page with x > trim width
 * continues onto the facing right page.
 */

export type Fill =
  | { type: 'none' }
  | { type: 'solid'; color: string }
  | { type: 'linear'; angle: number; from: string; to: string }
  | { type: 'radial'; from: string; to: string };

export interface ImageAdjust {
  brightness: number; // 1 = unchanged
  contrast: number;
  saturation: number;
  grayscale: number; // 0..1
  sepia: number; // 0..1
}

interface ElementBase {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  rotation: number;
  opacity: number;
  locked?: boolean;
  name?: string;
}

export interface ImageElement extends ElementBase {
  type: 'image';
  assetId: string | null;
  /** cover: fill the frame and crop; contain: show the whole image. */
  fit: 'cover' | 'contain';
  /** Zoom inside the frame, 1 = just fills it. */
  zoom: number;
  /** Pan, -1..1 across the cropped-off overflow. */
  panX: number;
  panY: number;
  flipX: boolean;
  adjust: ImageAdjust;
  radius: number;
  border: { width: number; color: string };
}

export interface TextElement extends ElementBase {
  type: 'text';
  /** Sanitised HTML: p, br, strong, em, u. */
  html: string;
  styleId: string;
  align?: 'left' | 'center' | 'right' | 'justify';
  valign: 'top' | 'middle' | 'bottom';
  color?: string;
  sizePt?: number;
  padding: number;
  fill: Fill;
  vertical?: boolean;
}

export interface ShapeElement extends ElementBase {
  type: 'shape';
  shape: 'rect' | 'ellipse' | 'line' | 'ornament';
  ornament?: string;
  fill: Fill;
  stroke: { width: number; color: string };
  radius: number;
  /** Second, inner line for frames. */
  double?: boolean;
}

/** Contents list, filled in from the page layout. */
export interface TocElement extends ElementBase {
  type: 'toc';
  styleId: string;
  color?: string;
  leader: boolean;
}

export type Element = ImageElement | TextElement | ShapeElement | TocElement;
export type ElementType = Element['type'];

export interface PageChrome {
  /** Page number. */
  folio: boolean;
  /** Running head. */
  header: boolean;
}

/** One hand-designed page. */
export interface DesignPage {
  id: string;
  type: 'design';
  name: string;
  background: Fill;
  elements: Element[];
  chrome: PageChrome;
  /** List this page in the contents under this title. */
  tocTitle?: string;
}

/** A text chapter that flows over as many pages as it needs. */
export interface FlowSection {
  id: string;
  type: 'flow';
  title: string;
  /** Markdown. Images: ![caption](asset:ID). */
  markdown: string;
  showTitle: boolean;
  /** Label above the title, e.g. "Chapter 1". Empty hides it. */
  label: string;
  startOnRight: boolean;
  dropCap: boolean;
  background: Fill;
  chrome: PageChrome;
  inToc: boolean;
}

export type PageEntry = DesignPage | FlowSection;

export interface TextStyle {
  id: string;
  name: string;
  font: string;
  sizePt: number;
  leading: number;
  tracking: number; // em
  weight: 400 | 700;
  italic: boolean;
  uppercase: boolean;
  color: string;
  align: 'left' | 'center' | 'right' | 'justify';
  spaceBefore: number; // mm
  spaceAfter: number; // mm
  indent: number; // em, first line
}

export interface Asset {
  id: string;
  name: string;
  type: string;
  w: number;
  h: number;
}

export interface Book {
  version: 2;
  id: string;
  profileId: string;
  /** Overrides for a custom trim size built on a printer's rules. */
  customTrim?: { w: number; h: number };
  meta: {
    title: string;
    subtitle: string;
    author: string;
    publisher: string;
    year: string;
    isbn: string;
  };
  styles: Record<string, TextStyle>;
  swatches: string[];
  /** Text block margins for text chapters and templates. */
  margins: { top: number; bottom: number; outside: number; inside: number };
  numbering: { startAt: number; position: 'outside' | 'center' };
  pages: PageEntry[];
  cover: {
    spine: number;
    background: Fill;
    elements: Element[];
  };
  assets: Record<string, Asset>;
  updated: number;
}
