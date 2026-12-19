/** A printer's product specification. All lengths in millimetres. */
export interface PrinterProfile {
  id: string;
  name: string;
  printer: string;
  /** Finished (trimmed) page size. */
  trim: { w: number; h: number };
  /** Bleed beyond the trim on every side, for interior and cover alike. */
  bleed: number;
  interior: {
    /** Keep-out zone inside the trim edge: no text or important elements. */
    quiet: { top: number; bottom: number; outer: number; spine: number };
    /** Extra spine-side quiet area per 10 pages. */
    spineGrowthMmPer10Pages: number;
    /** Pages already allowed for by `quiet.spine`. */
    spineGrowthBasePages: number;
  };
  cover: {
    /** Artwork that wraps round the board edges onto the inside. No text. */
    insideWrap: number;
    /** One cover board (front or back) as it appears on the outside. */
    board: { w: number; h: number };
    /** No text this close to the board edges or the spine. */
    wraparoundNoText: number;
    /** Further quiet area inside the wraparound zone. */
    quiet: number;
    /** Spine width the printer uses unless told otherwise. */
    defaultSpine: number;
    /** Working out the spine from the page count: block thickness plus the case. */
    spineCalc: {
      /** Boards, cloth and hinge added to the thickness of the pages. */
      caseAllowance: number;
      /** Narrowest spine the binding allows. */
      minimum: number;
      /** Paper used unless the book says otherwise (an id from PAPERS). */
      defaultPaper: string;
    };
  };
  output: {
    colour: 'CMYK' | 'RGB';
    minDpi: number;
    pdfStandard: string;
    outlineFonts: boolean;
    cropMarks: boolean;
  };
}
