# Book Designer

A standalone tool for laying out print books: interior pages and the hardback cover wrap, set up to the printer's template.

**Kept apart from the app.** This folder has its own `package.json` and build. It imports nothing from `orrery/`, is not part of the orrery Vercel deployment, and lives on its own branch (`claude/adoring-thompson-pah4da`). That branch is not meant to be merged into `main`.

## Run it

```bash
cd book-designer
npm install
npm run dev          # editor at http://localhost:5180
```

- **Left panel:** book details, manuscript (Markdown), front matter, typography, cover.
- **Preview:** interior spreads or the flat cover. **Guides** shows the printer's zones in the template's colours: bleed (dark teal), quiet area (light blue), trim (dashed red), fold and spine (dashed orange), inside wrap (mustard), wraparound no-text band (navy).
- **Print checks** (bottom bar): page count, the gutter the printer needs for that count, margins that were raised to meet the minimum, cover image resolution.
- Work saves itself in the browser. **Save project** downloads a `.book.json` file, and **Open…** loads one.

### Manuscript format

Markdown. `# Heading` starts a chapter (opens on a right-hand page with a drop cap), `## Heading` starts a section, `---` is a scene break, and `*italic*` / `**bold**` work as usual. Use **Import .md / .txt…** to bring in a whole manuscript.

## Export print PDFs

**From the editor:** **Export PDF** opens a print view and the browser's print dialog. Choose *Save as PDF*, Margins *None*, and tick *Background graphics*. This gives you the right page size with bleed.

**From the command line:** this gives print-ready files with TrimBox and BleedBox set.

```bash
npm run export -- my-book.book.json                 # RGB PDFs in ./out
npm run export -- my-book.book.json --cmyk          # CMYK, text converted to outlines (needs Ghostscript)
npm run export -- my-book.book.json --cmyk --marks  # also adds crop marks outside the bleed
npm run export -- --only cover my-book.book.json
```

Leave out the project file to export the sample book. The exporter uses Playwright's Chromium. On a new machine, run `npx playwright install chromium` once, or set `CHROMIUM_PATH` to an existing Chrome or Chromium. `--cmyk` needs Ghostscript (`brew install ghostscript` / `apt-get install ghostscript`).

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

To add a printer or trim size, copy the profile file, change the numbers, and register it in `src/profiles/index.ts`.

## Known limits

- Browsers can only make RGB PDFs. `--cmyk` converts with Ghostscript's default profiles and outlines the text. The result is not a certified PDF/X-1a file. The printer's template says they will optimise a PDF that wasn't made in desktop publishing software, but check the online proof.
- Near-black text becomes four-colour (rich) black when converted to CMYK.
- The spine width is entered by hand, because the printer's calculator is not public.
- The "+1 mm per 10 pages" rule is counted from zero pages, which is the safe reading. If the printer counts from a base page count, change `spineGrowthBasePages` in the profile.

## Layout

```
index.html, src/editor.ts      editor UI
print.html, src/print.ts       print view (Paged.js) used by the preview and both exports
src/interior.ts                manuscript → pages, front matter, typography CSS
src/cover.ts                   flat cover wrap
src/guides.ts                  guide overlays (screen only, never printed)
src/geometry.ts                all the printer arithmetic
src/profiles/                  printer specifications
scripts/export.mjs             command-line PDF exporter
tests/                         vitest
```
