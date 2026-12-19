# Book Designer

A standalone tool for laying out print books: interior pages and the hardback cover wrap, set up to the printer's template.

**Kept apart from the app.** This folder has its own `package.json` and build. It imports nothing from `orrery/`, is not part of the orrery Vercel deployment, and lives on its own branch (`claude/adoring-thompson-pah4da`). That branch is not meant to be merged into `main`.

## Run it

```bash
cd book-designer
npm install
npm run dev          # editor at http://localhost:5180
```

Start from the library: **New book** asks for a title, author and size, and offers an **Illustrated sample** (a finished 12-page book with pictures, spreads, chapters and a wrap cover) or a **Blank book**. Books save themselves in the browser as you work.

### Making a book

A book is a list of two kinds of page:

- **Designed pages**: pictures, text boxes, shapes and ornaments placed freely. Start each one from a layout (full-bleed picture, picture with caption, framed plate, picture and text, grids, vignettes, text over picture, chapter openers, quotes, title, copyright, dedication, contents) or a **spread** across two facing pages. Change a page's layout later and its pictures and text move across.
- **Text chapters**: written in Markdown in the writing drawer and flowed across as many pages as they need, with drop caps, running heads, page numbers, section headings, pull quotes, scene breaks and pictures with captions (`![Caption](asset:…)`, inserted from the drawer's **Picture** button). A chapter can start on a right-hand page; a blank page is added when needed.

The editor:

| Panel | What it does |
|---|---|
| Pages | Every spread and the cover as thumbnails. Drag to reorder. **+ Page** opens the layout gallery, **+ Chapter** adds a text chapter. |
| Layouts | Apply a layout to the current page (or add it as a new page), and pick a cover design. |
| Images | Upload or drop pictures. Shows how large each can print at 300 dpi. Click to place, or drag onto the page or into a frame. |
| Insert | Text presets, picture frames, boxes, circles, lines, page frames, gradients, a contents list and 16 ornaments. |
| Styles | Font pairings, 12 editable text styles (change one and the whole book follows), and the book's colour swatches. |
| Book | Title and credits, size and printer facts, margins, page numbering, manuscript import. |

On the page: drag to move, handles to resize (Shift keeps proportions) and rotate (clicks to 45° angles, Shift for 15° steps). Things snap to the trim, bleed, margins, centre lines and each other (hold Alt to turn snapping off). Double-click text to type, double-click a picture to crop it (drag to move, scroll to zoom). The inspector on the right holds everything else: colour adjustments for pictures (brightness, contrast, saturation, black & white, sepia), crop zoom and flip, borders and rounded corners, text style and size, panels behind text, gradients, opacity, layering, locking, alignment and **Fill page to bleed**. Press **?** for keyboard shortcuts.

**Guides** shows the printer's zones in the template's colours: bleed (dark teal), quiet area (light blue), trim (dashed red), fold and spine (dashed orange), inside wrap (mustard), wraparound no-text band (navy). **Preview** hides everything that will not print.

### Print check

The **Print check** button (top right, with a count of problems) checks the whole book before you export:

- pictures under 300 dpi at the size they are placed (under 150 dpi is an error)
- empty picture frames
- artwork that stops just short of the trim instead of running into the bleed
- text in the printer's quiet area, across the spine, or that does not fit its box
- empty chapters, missing pictures, cover text outside the safe areas, the spine width and page count

Click **Show** on any item to jump to it.

## Export print PDFs

**From the editor:** **Export → Interior PDF / Cover PDF** opens a print view and the browser's print dialog. Choose *Save as PDF*, Margins *None*, and tick *Background graphics*. Good for proofs: right size with bleed, but RGB and without trim boxes.

**Print-ready, from the command line.** In the editor, **Export → Save book file** downloads a `.bookpack` (the layout plus every picture at full size; it is also your backup, and **Open book file** in the library loads it on any computer). Then:

```bash
npm run export -- my-book.bookpack                 # RGB PDFs in ./out, TrimBox and BleedBox set
npm run export -- my-book.bookpack --cmyk          # CMYK, text converted to outlines (needs Ghostscript)
npm run export -- my-book.bookpack --cmyk --marks  # also adds crop marks outside the bleed
npm run export -- my-book.bookpack --only cover
```

Picture colour adjustments are applied to the pixels before printing, and pictures print from the full-size files, not the screen previews. The exporter uses Playwright's Chromium. On a new machine, run `npx playwright install chromium` once, or set `CHROMIUM_PATH` to an existing Chrome or Chromium. `--cmyk` needs Ghostscript (`brew install ghostscript` / `apt-get install ghostscript`).

## Printer profile: YouLovePrint A4 Portrait Hardback

Taken from the printer's InDesign templates (Cover and Inner pages). Stored in `src/profiles/ylp-a4-hardback.ts` and checked by `npm test`.

| | |
|---|---|
| Finished page | 210 × 297 mm (A4 portrait) |
| Bleed | 3 mm on every side, interior and cover |
| Interior quiet area | 5 mm top, bottom and outside; 7 mm from the spine, **+1 mm for every 10 pages** |
| Cover flat size | 480 × 343 mm with bleed, at a 10 mm spine |
| Cover boards | 215 × 303 mm each (measured from the template guides) |
| Inside wrap | 17 mm round every edge. Artwork runs into it, but no text |
| Wraparound | No text within 5 mm of the board edges or the spine, plus 5 mm of quiet area. That leaves 195 × 283 mm for text on each board |
| Spine | 10 mm by default. Get the real width from the printer's Spine Width Calculator for your page count |
| Artwork | CMYK, images at 300 dpi, fonts outlined, PDF/X-1a:2001, crop marks |

Other sizes (A4 landscape, square, large square, A5) are offered when you start a book. They reuse these rules on a different page size and are marked as unverified: check them with the printer before ordering.

To add a printer or trim size, copy the profile file, change the numbers, and register it in `src/profiles/index.ts`.

## Known limits

- Browsers can only make RGB PDFs. `--cmyk` converts with Ghostscript's default profiles and outlines the text. The result is not a certified PDF/X-1a file. The printer's template says they will optimise a PDF that wasn't made in desktop publishing software, but check the online proof.
- Near-black text becomes four-colour (rich) black when converted to CMYK.
- The spine width is entered by hand, because the printer's calculator is not public.
- Books live in the browser's storage. Save a book file now and then as a backup; clearing site data deletes them.
- Books from the first version of the designer are converted when the library opens.
- The "+1 mm per 10 pages" rule is counted from zero pages, which is the safe reading. If the printer counts from a base page count, change `spineGrowthBasePages` in the profile.

## Layout

```
index.html, src/editor/        editor UI (Preact): library, canvas, panels, inspector, dialogs, print check
print.html, src/print.tsx      print view used by the browser export and the command-line exporter
src/model/                     book format, defaults, page and cover layouts, loading older books
src/render/                    page rendering shared by editor, thumbnails and print; text flow; fonts; ornaments
src/store/                     undo history, autosave, browser storage, .bookpack files
src/sample/                    the illustrated sample book and its generated artwork
src/geometry.ts                all the printer arithmetic
src/profiles/                  printer specifications and page sizes
scripts/export.mjs             command-line PDF exporter
tests/                         vitest
```
