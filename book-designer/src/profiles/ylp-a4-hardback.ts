import type { PrinterProfile } from './types';

/**
 * YouLovePrint — A4 Portrait Hardback Book.
 * Taken from the printer's two InDesign templates (Cover + Inner pages, 2023).
 * Every length is in millimetres.
 *
 * Cover flat size with bleed: 480 × 343 mm at the default 10 mm spine.
 *   width  = 2×bleed(3) + 2×insideWrap(17) + 2×board(215) + spine(10) = 480
 *   height = 2×bleed(3) + 2×insideWrap(17) + board(303)              = 343
 * The board size (215 × 303) is measured from the template's guide layer;
 * the PDF's TrimBox (474 × 337 mm) confirms it.
 */
export const ylpA4Hardback: PrinterProfile = {
  id: 'ylp-a4-hardback',
  name: 'A4 Portrait Hardback',
  printer: 'YouLovePrint',
  trim: { w: 210, h: 297 },
  bleed: 3,
  interior: {
    // "Set 7mm from the spine and 5mm on all other sides"
    quiet: { top: 5, bottom: 5, outer: 5, spine: 7 },
    // "For every 10 pages you add, you need to increase the width of the
    //  non quiet area from the spine by 1mm."
    spineGrowthMmPer10Pages: 1,
    // Page count the 7 mm figure already covers. The template does not say,
    // so growth is counted from zero pages (the safe reading).
    spineGrowthBasePages: 0,
  },
  cover: {
    insideWrap: 17,
    board: { w: 215, h: 303 },
    wraparoundNoText: 5,
    quiet: 5,
    defaultSpine: 10,
    // Not in the template. The order page's calculator adds 5 mm to the pages:
    // 192 pages A4 come to 16.71 mm on 150gsm silk and 18.25 mm on 170gsm silk,
    // and 400 pages to 46.40 mm on 190gsm uncoated.
    spineCalc: { caseAllowance: 5, minimum: 6, defaultPaper: 'silk-150' },
  },
  output: {
    colour: 'CMYK',
    minDpi: 300,
    pdfStandard: 'PDF/X-1a:2001',
    outlineFonts: true,
    cropMarks: true,
  },
};
