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
  /** Items on a page with the same group are chosen and moved together. */
  group?: string;
  /** One item shown on many pages: a change to one copy is made to them all (model/repeat.ts). `flip`: this copy is the mirror image, for facing pages. */
  repeat?: { id: string; flip?: boolean };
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
  /** Break the lines so that no paragraph ends with one word alone, where there is room to avoid it. */
  tidy?: boolean;
  /** In a book made by a build script: the words this box was built with, so text changed since can be found again. */
  built?: string;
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
  /** Show only part of the list, for contents running over several pages. */
  range?: { from: number; count: number };
  /** Tighter rows, for long contents lists. */
  compact?: boolean;
}

export type Element = ImageElement | TextElement | ShapeElement | TocElement;
export type ElementType = Element['type'];

export interface PageChrome {
  /** Page number. */
  folio: boolean;
  /** Running head. */
  header: boolean;
}

/** What a page or section is, in publishing terms. Decides its place in the book and its page numbering. */
export type SectionRole =
  | 'half-title' | 'also-by' | 'frontispiece' | 'title' | 'copyright' | 'dedication' | 'epigraph' | 'contents'
  | 'foreword' | 'preface' | 'introduction' | 'acknowledgements'
  | 'prologue' | 'part' | 'chapter' | 'interlude' | 'epilogue'
  | 'afterword' | 'appendix' | 'notes' | 'glossary' | 'bibliography' | 'index' | 'about-author' | 'colophon'
  | 'other';

/** Front matter, the main text, or back matter. */
export type Matter = 'front' | 'body' | 'back';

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
  role?: SectionRole;
  matter?: Matter;
  /** Begin on a right-hand page, adding a blank page before it if needed. */
  startOnRight?: boolean;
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
  role?: SectionRole;
  matter?: Matter;
  /** Chapter number, used to write the label in the book's chosen style. */
  number?: number;
  /** Set in the smaller text style: notes, bibliographies, indexes. */
  small?: boolean;
  /** Made by the designer, not typed: `endnotes` gathers the chapters' long notes, `index` is the book's index. */
  generated?: 'endnotes' | 'index';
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
  /** A picture that is soft on purpose (a blurred backdrop). It is not checked for sharpness in print. */
  soft?: boolean;
}

/** Book-wide typographic treatment, set by a house style and adjustable after. */
export interface BookDesign {
  houseStyle: string;
  /** Space above a chapter heading, as a fraction of the text block height. */
  chapterSink: number;
  /** How chapter labels are written: "Chapter One", "Chapter 1", "One", "1", "I", or none. */
  chapterLabel: 'chapter-words' | 'chapter-number' | 'words' | 'number' | 'roman' | 'none';
  /** Ornament under chapter titles. */
  chapterOrnament: string | null;
  /** First line of a chapter in small capitals. */
  leadSmallCaps: boolean;
  dropCaps: boolean;
  sceneBreak: 'asterism' | 'bullets' | 'ornament' | 'rule' | 'space';
  sceneOrnament: string;
  /** What the running head says on left-hand pages; right-hand pages show the chapter. */
  versoHead: 'title' | 'author';
  /** Old-style (text) figures in running text. */
  oldstyleNums: boolean;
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
    /** Language code for hyphenation, e.g. en, en-GB. */
    language?: string;
    /** Back-cover description. */
    description?: string;
    /** One volume of a book split into several. */
    volume?: { n: number; of: number };
  };
  design?: BookDesign;
  /** Footnotes: notes longer than this many words go to the Notes section, when the book has one. */
  notes?: { footMaxWords: number };
  /** Index terms, found in the text after layout. */
  index?: { terms: IndexTerm[] };
  styles: Record<string, TextStyle>;
  swatches: string[];
  /** Text block margins for text chapters and templates. */
  margins: { top: number; bottom: number; outside: number; inside: number };
  numbering: {
    startAt: number;
    position: 'outside' | 'center';
    /** Publisher style: front matter in roman numerals (i, ii, iii), the main text from 1. */
    frontMatter?: 'roman' | 'continuous';
  };
  pages: PageEntry[];
  cover: {
    spine: number;
    /** How the spine width is set: from the page count and paper, or fixed by hand. */
    spineSpec?: SpineSpec;
    background: Fill;
    elements: Element[];
  };
  assets: Record<string, Asset>;
  /** Notes to self, pinned to pages. Shown in the designer only: never printed, and never in an ebook. */
  pins?: Pin[];
  /** Your own lines to place things by, in mm. Shown in the designer only. */
  guides?: {
    /** On every page. `x` counts from the outside edge, so facing pages mirror each other; `y` from the top. */
    pages?: GuideLines;
    /** On the cover, from the top-left corner of the finished sheet. */
    cover?: GuideLines;
  };
  /** What the word checks have been told: words that are right, and findings to leave alone. */
  checked?: { words?: string[]; fine?: string[] };
  updated: number;
}

export interface GuideLines { x: number[]; y: number[] }

export interface Pin {
  id: string;
  /** The page it is on, by id, or `cover`. */
  on: string;
  /** For a chapter, which of its pages. */
  sub?: number;
  /** Where on the page, in mm from its top-left corner. */
  x: number;
  y: number;
  text: string;
  done?: boolean;
  made: number;
}

/** One index entry or subentry, and the words that find it in the text. */
export interface IndexTerm {
  id: string;
  /** Main heading, e.g. "Toad" or "Badger, Mr." */
  heading: string;
  /** Subentry under the heading, e.g. "and motor-cars". */
  sub?: string;
  /** Words or phrases to find. Empty: the subentry, else the heading. */
  find: string[];
  /** "See" these headings instead of page numbers (separated by ;). */
  see?: string;
  /** "See also" these headings (separated by ;). */
  seeAlso?: string;
}

export interface SpineSpec {
  /** `auto` follows the page count; `fixed` keeps the width as set (e.g. the printer's own figure). */
  mode: 'auto' | 'fixed';
  /** A paper id from PAPERS, or `custom` with `leafMm`. */
  paper: string;
  /** Thickness of one leaf (two pages) for custom paper, in mm. */
  leafMm?: number;
}
