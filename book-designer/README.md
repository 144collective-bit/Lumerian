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
| Styles | House styles, chapter openings, font pairings, editable text styles (change one and the whole book follows), and the book's colour swatches. |
| Find | Find and replace in the whole book (see *Around the editor*). |
| Words | Spelling and consistency checks (see *Around the editor*). |
| Notes | Your notes on the pages, to tick off. They never print. |
| Book | Title and credits, language, back-cover description, size and printer facts, margins, page numbering (roman front matter or continuous), manuscript import. |

On the page: drag to move, handles to resize (Shift keeps proportions) and rotate (clicks to 45° angles, Shift for 15° steps). Things snap to the trim, bleed, margins, centre lines and each other (hold Alt to turn snapping off). Double-click text to type, double-click a picture to crop it (drag to move, scroll to zoom). The inspector on the right holds everything else: colour adjustments for pictures (brightness, contrast, saturation, black & white, sepia), crop zoom and flip, borders and rounded corners, text style and size, panels behind text, gradients, opacity, layering, locking, alignment and **Fill page to bleed**. Press **?** for keyboard shortcuts. Ctrl + and Ctrl − zoom the page (Ctrl 0 fits the spread again), Home and End go to the first and last spread, and number fields step with Up and Down (Shift for ten steps).

**Guides** shows the printer's zones in the template's colours: bleed (dark teal), quiet area (light blue), trim (dashed red), fold and spine (dashed orange), inside wrap (mustard), wraparound no-text band (navy). **Preview** hides everything that will not print.

### Around the editor

- **Dark or light.** The sun or moon button in the top bar (and in the library) switches the designer's own look. It is remembered in this browser, and starts with the computer's own setting. The book's pages are the same in both. `src/editor/editor.css` holds both sets of colours at its top; nothing further down names a colour except what stands on artwork.
- **Search** (Ctrl/⌘ K, or `/`). Type a page number, a page's name or what you want to do ("add a title", "print check") and press Enter.
- **Find and replace** (Ctrl/⌘ F, or the Find tab). Searches every text box, chapter, page name in the contents and the cover. Matches are marked on the page. *Replace* changes the chosen one and *Replace all* every one, keeping bold, italics and links; one undo puts them back.
- **All pages** (`O`). Every page on one screen. Click one to open it, drag to change the order. *Facing pages* moves both pages of a spread; *One page* moves one, and the pages after it change sides. With the keyboard, Alt and an arrow key moves the page in focus.
- **Reading view** (`R`). The book full screen with nothing around it, from its cover. Arrow keys, a click on either side or a swipe turns the page.
- **Notes** (`N`). A numbered pin on a page with words of your own, to tick off when done. Drag it anywhere. Notes travel in the book file and never print: they are not drawn by the print view, the exporter or the EPUB writer.
- **Saved versions** (Ctrl/⌘ S). A named copy of the book to go back to. Going back saves the book as it is first. Versions stay in this browser and are not in the book file. With *Keep versions while I work* on, one is kept when you start changing a book and one every half hour; the last six stay, and the last of each day for two weeks. Give one a name of its own to keep it for good.
- **Compare** (in Saved versions). What changed between a version and the book now, page by page: both pages side by side, words taken out and put in, and what else changed. *Put this page back* returns one page and leaves the rest.
- **Spelling** (the Words tab). Checks the whole book against a British or American dictionary, in the browser. Doubtful words are listed rarest first, since a slip usually occurs once; each has suggestions, a box to type your own, and *It is right*, which adds it to the book's own word list.
- **Consistency** (the Words tab). The same thing written two ways (capitals, hyphens, accents, -ise and -ize), doubled words and stray spaces. Choose one to use everywhere, or leave it as it is.
- **Change a colour all over** (Styles tab, or Search). Swaps one colour for another in the whole book, on one page or on some pages, keeping how see-through each is. Pictures keep their colours.
- **Repeat on pages** (settings of any item). The same item on every page, the left-hand or right-hand pages, or pages you list. A change on one is made on all; *Unlink this one* lets one go its own way.
- **Rulers** (`L`). Pull a line out of either ruler and items snap to it; pull it back to remove it. The lines are the same on every page, as mirror images on facing pages. They travel in the book file and never print.
- **Your own layouts.** *Save as layout* in a page's settings keeps a page, or two facing pages, in the Layouts tab under *Yours*, for any book in this browser. In a book of another size it is scaled to fit.
- **Pictures, a proof and the words** (Export). A page, a spread, the cover or several pages as JPG or PNG; a small PDF to read and send, with its pages as pictures (not for the printer); and all the words in one Word file for a proofreader.
- **Backup reminder.** After 40 changes without saving the book file, a bar offers to save it. Export says when it was last saved and holds the switch for the reminder.
- **Several items.** Drag a box from an empty part of the page, or from a locked scene, to choose everything it touches. *Group* (Ctrl/⌘ G) makes them move as one; a Ctrl/⌘ click picks one out of a group. *Line up with each other* and *Space evenly* are in the settings on the right.
- **Copy look** (the brush, or Ctrl/⌘ Alt C). Takes the colours, type and frame of one item, not its words or size; then click the items to give it to, on any page, and press Esc.

### Format an EPUB

**Format an EPUB** (in the library) turns an ebook into a print book laid out to publishing-house conventions, and can write a restyled EPUB back out.

1. **Ebook.** Choose or drop a `.epub` (EPUB 2 or 3, without DRM). It is read in the browser and not uploaded anywhere.
2. **Arrange.** Every section is recognised as front matter, main text or back matter. The formatter uses the ebook's semantic markup (`epub:type`, DPUB-ARIA roles), then the contents and headings, file names and finally the text itself, such as a © line or a short "For…". Sections go into the standard order (Chicago Manual of Style):
   - **Front matter:** half-title, also-by, title page, copyright, dedication, epigraph, contents, foreword, preface, acknowledgements, introduction.
   - **Main text:** prologue, parts and chapters, epilogue.
   - **Back matter:** afterword, acknowledgements, appendices, notes, glossary, bibliography, index, about the author, colophon.

   Headings such as "CHAPTER XII", "Chapter 12: The Ice", "XII. The Ice" and `<hgroup>` pairs are split into a number and a title, and shouting titles are put in title case. Pages the print book makes fresh are left out: the ebook's cover, title page and contents. So are ebook-producer pages (Standard Ebooks, Project Gutenberg). Where one heading only divides others, as a part does, its sections are split out under a part page. Sub-sections of a chapter stay inside it as headings. Everything can be renamed, re-labelled, reordered or left out. **Publisher order** sorts it again, and ticks add a half-title, title page, copyright page and contents.
3. **Style.** Pick a house style, a page size and how chapters are numbered (Chapter One / Chapter 1 / One / 1 / I / none). Then choose a cover, either designed in the house colours or the ebook's cover art, and set the back-cover description. The step estimates the page count and warns when a book is too long for the printer's gutter rule.

The result is an ordinary book in the editor, built like this:
- Chapters open on right-hand pages, with blank versos added where needed.
- Front matter is numbered i, ii, iii and the text from 1.
- Part pages carry no page number.
- Contents lists the parts and chapter numbers, and runs over as many pages as it needs.
- Notes, bibliography and index are set in the smaller text style.
- Long titles are shrunk to fit their boxes.
- The gutter is set from the estimated page count.

| House style | Type | Chapter openings | Scene breaks |
|---|---|---|---|
| Classic literary | EB Garamond, classic page proportions | "Chapter One", flourish, drop cap, small-caps first line, old-style figures | ⁂ |
| Modern minimal | Crimson Pro with Josefin Sans | large red numeral, left-aligned capitals, no ornament | short rule |
| Esoteric / mystic | Cormorant Garamond with Cinzel | roman numeral, sun ornament, gold drop cap | star ornament |
| Children's / gift | Nunito with Fredoka and Patrick Hand | "Chapter 1", star, larger airy type, space between paragraphs | stars |

**Styles → House style** restyles any book later, imported or not. **Chapter openings** fine-tunes:
- chapter numbering
- drop caps and small-caps first lines
- old-style figures
- space above chapter titles
- the scene-break mark
- what the left-hand running head shows

**Export → Save EPUB** writes a reflowable EPUB 3 in the same order and style. It includes:
- semantic sections and landmarks
- a linked contents page, plus an NCX for older readers
- the house fonts, embedded as WOFF2 files (latin subset)
- pictures
- a cover image drawn in the house colours

The output passes [epubcheck](https://github.com/w3c/epubcheck) 5.2 with no errors or warnings.

### Split into volumes

This printer's gutter grows 1 mm for every 10 pages, so a long book runs out of page width. At A4 portrait, keep each volume under about 360 pages. A book can be split in two places:
- in the EPUB formatter's **Style** step, where a book that is too long gets a volume suggestion;
- for any book in the editor, from **Book → Split into volumes…**.

How the split works:
- **Where volumes begin.** It suggests the fewest volumes that fit, balanced at chapter breaks, and moves a break to the start of a part when that keeps the volumes nearly even. A part page always stays with the chapter after it. You can change the number of volumes or move where each begins; each volume's length is shown as you go.
- **Each volume is its own book.** It has its own half-title, a title page reading "Volume II", a copyright page ("Volume II of III") and a contents list of its own chapters. The cover says "Volume II" under the title, and the spine says "Vol. II".
- **Front and back matter.** The dedication, epigraph, preface and other front matter stay in Volume I. Notes, appendices and other back matter go in the last volume.
- **Numbering.** Chapter numbers carry on from one volume to the next (Volume II opens at Chapter XLIV); page numbers start again at 1.
- **Gutter.** Each volume gets the gutter its own page count needs. Pages that were designed by hand are moved and narrowed to fit it.

Splitting in the editor keeps the original book and adds the volumes to the library. Ebooks saved from a volume are titled "Title, Volume II" and are grouped as a set, so ebook readers show them together.

### Spine width

The cover's spine follows the page count. Choose the paper in the cover's **Spine** section. The width is worked out like this:

> spine = leaves (pages ÷ 2, rounded up) × thickness of one leaf + 5 mm for the hardback case

It is given to a hundredth of a millimetre, and never goes below 6 mm (a typical minimum). The section shows the working, for example "192 pages = 96 leaves × 0.122 mm = 11.71 mm, + 5 mm for the case".

| Paper | One leaf |
|---|---|
| 80gsm uncoated (novels; a typical figure, not offered for hardbacks) | 0.1 mm |
| 90gsm uncoated | 0.114 mm |
| 120gsm uncoated | 0.143 mm |
| 150gsm uncoated | 0.174 mm |
| 115gsm silk | 0.095 mm |
| 130gsm silk | 0.108 mm |
| 150gsm silk (picture books; the default) | 0.122 mm |
| 170gsm silk | 0.138 mm |
| 200gsm silk | 0.168 mm |
| 130gsm gloss | 0.095 mm |
| 150gsm gloss | 0.108 mm |
| 170gsm gloss | 0.122 mm |

Custom thickness takes any other paper.

- **Updates live.** As pages are added or removed, the spine changes and the cover re-fits to match:
  - the front board moves;
  - anything on the spine is re-centred;
  - spine lettering is resized to fit across the spine (a size you set by hand is kept unless it would no longer fit);
  - full-wrap artwork stretches.

  The spine change is part of whatever edit caused it, so undo brings the old width back.
- **Fixed width.** Set the width yourself and it stays put, for example the figure from the printer's spine calculator. The section warns if it is far from what the page count suggests.
- **Volume books.** Volumes and other books exported without being opened still get the right spine: the export works it out from the laid-out page count. The cover export prints the width it used, for example `spine 16.71 mm (192 pages on 150gsm silk)`.
- **Print check.** Notes the spine and where it came from, and warns when a fixed width doesn't match the page count.

The paper thicknesses and the 5 mm for the case are YouLovePrint's own, read in December 2026 from the calculator on their hardback books order page (under *Weight and Dimensions*). Look at the figure there again before ordering, in case they have changed.

### Footnotes and endnotes

Short notes are set at the foot of the page they are referenced on. Long ones go to a Notes section at the back, under the chapter they belong to. Notes are numbered 1, 2, 3 in each chapter.

- **Writing a note.** In a chapter's text, click **¹ Note**: it puts a number at the caret (after any punctuation there) and a line `[^1]: ` at the end of the chapter, ready to type the note. Or type the Markdown yourself: `[^label]` where the note belongs and `[^label]: The note.` on a line of its own. Labels can be anything; the printed numbers come from the order of the references. A Markdown manuscript with all its notes at the end is shared out to the chapters that refer to them when it is imported.
- **Where they go.** Book tab → Notes. *To a Notes section* keeps notes over 60 words (change the number there) for a Notes section in the back matter, placed where publishers put notes: after any appendix, before a glossary or index. *At the foot too* sets every note at the foot of its page. The Notes section is made from the notes and keeps itself up to date; edit a note in its chapter.
- **On the page.** The text stops above the notes, which sit at the foot of the text block under a short rule. A note never takes more than half the page: more notes carry on to the next page, and a long note starts under its reference and runs on. A reference never lands on a page after its note's start.
- **EPUB formatter.** Note references in the ebook (EPUB 3 `noteref` links, `<sup>` links and bracketed numbers that lead to a note) become footnotes, and the ebook's own notes section is left out once its notes have moved. The review step shows how many notes were found and how many go to the back.
- **EPUB output.** Footnotes are EPUB 3 pop-up footnotes (`aside epub:type="footnote"`), shown at the end of the chapter by readers without pop-ups. Long notes link to the Notes section and back.
- **Print check** warns about a reference with no note and mentions notes that are never referenced.

### Index

An index at the back, made from a list of terms. The designer finds every place each term appears and prints the page numbers in two columns, Chicago style. The page numbers update whenever the pages move.

- **Making the list.** Book tab → Index → *Make an index…*. Add terms one by one (*+ Term*), from the names the book uses most (*Suggest names*: capitalised words and phrases that recur mid-sentence), or by pasting a list, one per line, with `Heading > subentry` for subentries. In a chapter's text, select a word or name and click **Index** to add it from there.
- **What a term finds.** Its heading, or its own words in *Find* (comma-separated). A heading written `Wollstonecraft, Mary` also finds "Mary Wollstonecraft". A word with a capital matches that capital ("Rat", not "rat"); an all-lowercase word matches any case. Plurals and possessives count ("Rats", "Rat's"), and a hyphenated word also finds the closed and spaced forms ("motor-car", "motorcar", "motor car"). Chapter titles, note numbers and running heads are never indexed.
- **Entries.** One level of subentries; terms with the same heading are joined into one entry. Pages that follow on are joined into ranges, abbreviated the Chicago way (101–8, 321–28, 1087–89); a place in a footnote is marked "n" (35n). *see* sends a heading elsewhere ("Emilius. *See* Rousseau"); *see also* adds a reference after the pages. Several headings are separated by semicolons. Headings are sorted word by word under letter headings.
- **The list** shows each term's pages as you work, and flags terms not found and headings with more than 25 references.
- **EPUB output.** The ebook's index links every page number to the place in the text it stands for, and *see* references to their entries.
- **EPUB formatter.** An ebook's own index has no page numbers, so it is left out by default; build the print index in the Index list.
- **Volumes.** Each volume gets its own index, with its own page numbers.
- **Print check** warns about terms not found in the text and suggests subentries for headings with more than 25 references.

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
npm run export -- my-book.bookpack --cmyk --keep-fonts  # CMYK with fonts embedded: use for novels and other text-heavy books
npm run export -- my-book.bookpack --only cover
```

Picture colour adjustments are applied to the pixels before printing, and pictures print from the full-size files, not the screen previews. The exporter uses Playwright's Chromium. On a new machine, run `npx playwright install chromium` once, or set `CHROMIUM_PATH` to an existing Chrome or Chromium. `--cmyk` needs Ghostscript (`brew install ghostscript` / `apt-get install ghostscript`).

## The designer as a private page

`npm run build:page` builds the editor alone into `out/page`, ready to publish as a private page on claude.ai, which runs a page in a closed frame. There it differs a little (`src/hosted.ts`):

- It opens with a twelve-page sample of the tarot book, made first by `python3 scripts/lumerian/build-sample.py` (its pictures are cut down to 300 dpi where they are used). **Fresh tarot sample** in the library puts the original back.
- PDFs cannot be made there: save the book file and export it here. Book files are saved as `.bookpack.zip`, which is the same file and opens the same way.
- Books stay in that browser on that device. Where the browser stores nothing, the library says so.
- Greek, Cyrillic and Vietnamese letters show in the device's own fonts.

Publish the folder's files, then declare the page's `downloads` and `ui` capabilities.

## Lumerian books: pages from the app

The designer can lay out the Lumerian app's own pages as illustrated book spreads. It only **reads** the app: a capture script opens the app's page in a browser, copies its pictures and words into `content/lumerian/`, and the book is built from that copy. The designer never links to the app, and the app is never changed.

**Tarot.** Each card becomes a two-page spread. The left page is the card standing in its own painted scene, with its title, keywords and signs. Numbered markers sit on the card's symbols, and a *Reading the picture* key beside the card explains each one. The key is exactly as tall as the card, and the card has the same room on both sides. Under them one panel holds *What it means* and, below a rule, love, work and spirit, taken from the app's Tarot guide. The type is the largest that fits the panel. The markers and their notes are written by hand for each card in `content/lumerian/tarot/SLUG/key.json`: `x` and `y` are fractions of the card face. The right page is the app's reading in the same dark glass panels: the meaning upright and reversed (in the guide's fuller words), what the card is made of, its sign on the wheel, how it is connected, and its place on the Tree of Life. The scene runs under both pages, from bleed to bleed. It is painted by the app at print resolution, around the card's place on the left page. The wheel leaves out the day's planets, so a printed page never goes out of date.

```bash
cd ../orrery && npx vite --port 5190            # run the app (in its own terminal)
node scripts/lumerian/capture-card.mjs major-04   # copy one card's scene, drawings and words (The Emperor)
node scripts/lumerian/capture-card.mjs major-03   # The Empress, a planet card
node scripts/lumerian/build-tarot.mjs major-04    # make out/lumerian-tarot.bookpack
npm run export -- out/lumerian-tarot.bookpack --only interior
```

The scene is painted at 450 dpi (7547 × 5368 pixels for the spread with bleed), so fine lines and stars stay crisp. `--dpi 300` paints a smaller one. `--only scene` repaints just the scene and leaves the card's drawings, words and `card.png` alone. The embers are random each time the app paints, so a repainted scene has them in new places.

Give `build-tarot.mjs` several cards to put several spreads in one book, in the order given. All 78 cards are captured and keyed, so `npm run tarot` (the build script with no card named) makes the whole deck: 192 pages and its cover, with the credits, two contents spreads, the introduction and the Major Arcana's title spread before The Fool on page 12, then the 22 trumps and Wands, Cups, Swords and Pentacles, Ace to King, each section behind its own title spread, the spreads chapter after the King of Pentacles, from page 178, and the closing pages from page 186 (157 pages, cards only, with `--no-intro`). The book file is about 280 MB, so the designer takes about half a minute to open it the first time, and says how far it is ("Making the pictures ready: 120 of 818"). `npm run tarot -- major-00 major-01 ...` still builds any smaller book; one with trumps only has a single contents page and starts The Fool on page 10. Open the `.bookpack` in the editor (**Open book file**) to adjust anything. Every panel, word and chip is an ordinary element, and the text uses the `Lumerian ·` styles in the Styles panel.

Sign cards, planet cards and the three element trumps differ in a few places, and the capture and the layout handle each:

- **Sign cards** (The Emperor is Aries) show the sign's constellation in the top corner. The wheel lights the card's degrees, with the dates the Sun crosses the sign.
- **Planet cards** (The Empress is Venus) show the app's planet instead. The wheel lights the signs the planet rules or is exalted in, read from *How it is connected*, and the line beside it says so: "Venus rules Taurus and Libra, and is exalted in Pisces." Up to three connections are shown, in narrower columns.
- **Element trumps** (The Fool is Air, The Hanged Man Water, Judgement Fire) show the modern planet the app gives them (Uranus, Neptune, Pluto) in the corner, and are made of the element, that planet, and the sign it rules in modern use. The wheel lights the element's three signs. The World is Saturn's card and stands for Earth as well, so it shows both. Their wheel line is written in the corrections file, because the app's connections don't spell it out.
- **Suit cards** (`wands-01` to `pentacles-14`, Ace to Ten, then Page, Knight, Queen, King) follow one scheme, the Golden Dawn's, so they need no corrections file: `src/lumerian/tarotMinor.ts` holds the rules. Wands, Cups, Swords and Pentacles are Fire, Water, Air and Earth. The cards from Two to Ten are the 36 decans, ten degrees of the zodiac each with a ruling planet: such a card is made of its element, planet and sign, shows the sign's constellation, lights its ten degrees on the wheel, and is linked to the planet's trump, the sign's trump and the court card that holds its degrees. A Knight, Queen or King holds thirty degrees (the last ten of one sign and the first twenty of the next) and is linked to the three number cards inside them. An Ace is the root of its element and a Page its earthy part: both light the element's three signs. The card's name is spelled out ("Two of Wands" for the app's "2 of Wands"), a Knight's letter is Kn (the app prints K for Knight and King alike), the Golden Dawn's title ("Lord of Dominion") joins the Tree of Life panel, and lines that describe how the app's picture moves are replaced by what the motion means. An `edits.json` in a suit card's folder still wins over the rules. Each card is captured with every planet, sign and element sigil in its own colours, since its linked cards need them; `capture-card.mjs SLUG --only sigils` adds them to a card captured before. `tests/lumerianMinor.test.ts` checks the decans and the courts' degrees against what the app says of every card.
- **Behind the title.** The scene is softened behind the title, keywords and signs, so no ray or pillar crosses them, and a scene that is too bright for small light words is dimmed there, only as much as it needs, by a wide veil with no edge to see. Both are in one picture, `title-soft.png` in each card's folder, made with the softened scene by `soften-scene.py`. `python3 scripts/lumerian/measure-titles.py` measures every line of words at the head of these pages in a built book and fails if one has a contrast under 4.5 (3 for the large title). The opening pages, the spreads chapter and the closing pages have the same behind their titles: `soften-scene.py --shared` makes one for each page of every shared scene (`contents-scene-title-left.png` and the like) and one for each layout. The sections' large names stand on a soft shade (`content/lumerian/shared/title-shade-large.png`).
- **Panels off the cards.** The opening pages, the title spreads and the spreads chapter keep to three or four panels a page, as the cards' pages do: short notes stand in a row under a rule (`noteRow`), not on glass of their own, and every panel has its scene softened behind it. Each page takes the largest type that fits, and what room is left goes into the panels so that the page ends at the same foot (`fitted` in `tarotIntro.ts`).
- **The trumps' diagrams.** The app draws a trump's wheel and Tree of Life in much fainter lines than a suit card's. `python3 scripts/lumerian/strengthen-diagrams.py` makes the stronger copies the book uses (`dial-strong.png`, `tree-strong.png`); run it again for a trump that is captured again.
- **Glass.** The panels are dark glass, and about a fifth of the scene shows through them. Its colour should and its line drawings should not: a throne's outline or a row of sprouts behind the words reads as clutter. So each panel on a card's spread has a piece of the softened scene behind it (`glass` in `tarotSpread.ts`), set exactly where the scene itself lies, as frosted glass would show it. The heading of the right page has one too, feathered at its edge. The softened scene is `scene-soft.jpg` in each card's folder, made by `python3 scripts/lumerian/soften-scene.py all` (run it again for a card whose scene is captured again). It is blurred on purpose and kept small, so it is marked `soft` and the print check does not ask it to be sharp. A book built without it simply has no glass pieces.
- **Court cards' scenes.** The app paints a court card's scene for a screen, where nothing lies over it. In the book three of its drawings ran into the title block: a Page's star threw a ray straight up through the large title, two of the seven stars over a Queen's throne stood in the line of keywords (one read as a mark in front of the first word), and a King's crown outline lay across the start of the line of signs. `python3 scripts/lumerian/retouch-scene.py all` takes them out of `scene.jpg`, for the Page, Queen and King of each suit. It finds them from the way the app draws them (`orrery/src/deck/scenes.ts`) and the card's place on the page. The ray is light added to the scene, so the script measures how much was added and subtracts it, which keeps whatever lies behind. A star is filled from the glow it stands in, and the glow stays. The crown is filled along the rays that fan out behind it, so they run on unbroken. Everything else in those scenes stays, and the ray is left in below the top of the key's panel, which covers it. A scene already retouched is left alone, so the script can be run again; run it after capturing one of these scenes again, and then `soften-scene.py`.
- **Glints under words.** An earth card's scene (the Pentacles, and the trumps whose element is earth) has small four-pointed glints scattered over it, wherever the app's dust happened to be at the moment of capture. A few fell on words: a cross through a keyword, or through the small gold label over a title, reads as a stray character. `python3 scripts/lumerian/retouch-scene.py all --glints out/lumerian-full/lumerian-tarot-interior.pdf` reads where the lines of words stand from an export of the whole interior (the numeral, title and keywords of a card's page; the label, title and opening sentence of its reading page), finds the glints from the way the app draws them (`orrery/src/deck/atmosphere.ts`: two thin arms of one length about a white dot) and fills each one that touches a line of words from the scene around it. Twelve were taken out, on six cards: The Empress, The Devil, and the Three, Eight, Ten and King of Pentacles. Every other glint stays, and so do the scene's other small lights (a fire card's embers, the Chariot's stars), which are soft or belong to the picture. Panels need none of this, since the scene behind them is softened. Run it again when a title line's words change or an earth card's scene is captured again: export, run it, then `soften-scene.py`, then build the book again.
- **Embers under words.** A fire card's scene has round embers in the same way, and two lay behind words, in the opening sentences of the Page and the Knight of Wands (pages 81 and 83). `python3 scripts/lumerian/retouch-scene.py --embers` fills them from the scene around them. Embers are listed by place in the script (`EMBERS`), so look again if a scene is captured again.
- **Three trumps' scenes.** `python3 scripts/lumerian/retouch-scene.py --majors` repairs what the page shows badly and the app's screen does not: a glint behind The Hierophant's page number, The Hermit's lantern cut by the page's edge (its light and rays stay), and Death's pure white sun, toned to a soft grey-white. Run `soften-scene.py` for the three after it.
- **Court drawings beside the boxes.** `python3 scripts/lumerian/retouch-scene.py --courts` takes out what the page's boxes left showing of four drawings: the Page's sprout that the lower box cut in half (and the last of the star's ray, over the key), the Knight's lance, the foot of the Queen's arch and of the King's throne (both now fade away above the lower box), and the King's pillar, which ran down through the title. Each is looked for first, so a second run changes nothing. Run `soften-scene.py` for the 16 cards after it.
- **Bubbles behind the Cups' titles.** `python3 scripts/lumerian/retouch-scene.py --bubbles` takes the bubbles out from behind the words of the suit's title page (which stands on the Ace's scene) and makes whole the ones behind the King's title that `--courts` cut into. They are listed by place (`BUBBLES`). Run it after `--courts`, then `soften-scene.py cups-01 cups-14`.
- **Scraps of line beside the boxes.** `python3 scripts/lumerian/retouch-scene.py --strays` takes out what shows of longer lines at the edge of a box, where it reads as a scratch: the tip of a wind arc beside the key's box (every Sword, and the five trumps of Air), the end of a ring beside a Queen's lower box (all four suits), a white dash of The Fool's, and two wind lines beside the small label on the Swords' title page. Run `soften-scene.py` for those scenes after it.
- **Glints cut by a box.** `python3 scripts/lumerian/retouch-scene.py --halves` takes out nine glints of the Pentacles' scenes that a box or the card covered in part, so that only a tick showed at its edge, two glints at the suit's title, and the lines of the scene's squares that ran through that title and across the King's throne. They are listed by place (`HALF`, `SQUARES`). Run `soften-scene.py` on those scenes after it.
- **The figure eight.** The Magician's and Strength's pages tell the reader to look for the figure eight over the card, and its upper half ran under the softened title block. `soften-scene.py` leaves the block open along that line (`EIGHTS`).
- **Uranus, Neptune and Pluto.** The app draws these three symbols at half the size of the others. `python3 scripts/lumerian/planet-symbols.py` brings them up to size, and gives Death's Pluto the blue of its page.
- **Line ends and dates.** A card page's text boxes are `tidy`: no paragraph ends with one word alone where there is room to avoid it (`text-wrap: pretty`). Dates are written day first, "22 November to 21 December", and a day is never parted from its month.
- **Room for lines.** A box that has something standing under its text (a picture key, "What it is made of", the Sun's dates, the linked cards' names) is given the lines the browser really sets: `setLines` in `tarotSpread.ts` counts Inter's pair kerning and its bold's own widths, so no blank line is left (on a suit card it also counts the line that names an Ace's or a Page's signs). The type size is still chosen by the older, roomier count (`fitLines`), which keeps the pages already reviewed as they are.
- **The line of signs.** Centred under the title by Cinzel's own letter widths (`cinzelMm` in `tarotSpread.ts`), with the same space between each.
- **Numerals.** The trumps and the number cards carry theirs over the title. The Aces and the court cards do not: a letter over "Page of Wands" says nothing.
- **Number markers.** A marker should stand beside a small thing it names, not on it (`marks` in each card's `key.json`), and they are numbered from the top down. The trumps, the Wands, the Cups and the Swords have been gone through for this; the Pentacles follow in the page review.
- **The card and the figure.** "The Fool", with a capital T, is the card; "the Fool" is the person in it.
- **The spreads chapter's scenes.** Each layout stands on the scene of a card it names, and the chapter's opener on the Magician's. Three things keep those scenes' drawings from behind the words. The panels and the cards' captions have the scene softened behind them, as a card's own panels do (`Sheet.soft` in `tarotIntro.ts`; the softened pictures are the cards' `scene-soft.jpg`). The Star's great star threw a ray up and to the right through the title, on its own page and on "One Card": `retouch-scene.py major-17` (or `all`) fades that ray out a little past the star's point. It also fades out the end of the ray that points down and to the right, which stopped short with a square cut end beside the card, and the stub of the upward ray at the top edge; the star and its other rays stay. And the Celtic Cross is laid on the Knight of Pentacles' scene, where his lance ran behind card 3 and up to card 10 like a pointer between them: `python3 scripts/lumerian/retouch-scene.py --layouts` writes `content/lumerian/shared/layout-cross-scene.jpg`, a copy of that scene without the lance and the star at its tip (the glow stays), and its softened copy. `tarot-source.mjs` uses `shared/layout-<id>-scene.jpg` for a layout when it is there, so the Knight's own spread keeps his lance. Run `--layouts` again after capturing the Knight of Pentacles' scene again. A caption under a small card keeps room for a name of two lines ("Four of Pentacles" in the narrow middle of the cross) with air between it and the page number.
- **The constellation and a long title.** A sign card's constellation stands in the top corner of its page in a 44 mm square. A long title ("Knight of Pentacles") starts inside that square and ran into the drawing. `constellationBox()` in `tarotSpread.ts` works out where the title starts from Cinzel's letter widths and, when it would come within 3 mm of the drawing's last star, makes the constellation smaller towards the corner (never under six tenths). Twelve cards are affected today: the Knights of Wands and Swords, and ten of the Pentacles, whose titles are the longest in the book. A drawing that stops short of its square's edge (Cancer, Libra, Sagittarius) is allowed for, so the Queen of Swords keeps hers whole.
- **Level pages.** Both pages of a card's spread end on the same line, 283 mm down. The reading page's last row takes the room it has. On the card page a short guide entry leaves room over, which goes into the *What it means* panel and the three tiles; a long one gives up a little of their padding instead.
- **Type sizes.** Body text is 7.6 pt. Nothing on a card's spread is smaller than 7 pt, except the small capital labels and the marker numbers, which are 6 pt. Heights are counted by Inter's own letter widths (`interLines`), so the panels are as tall as their text and no taller. When a card's guide entry is long, the paragraphs under the card step down, no further than 7 pt, until they fit above the bottom margin; the notes keep their size. The reading page does the same when a card has a lot to say, so the wheel, its linked cards and the Tree of Life always end inside their panels. A key or a link line too long for its place takes a second line.

**Sharper card pictures.** The app's card pictures are 792 × 1392 pixels, about 324 dpi at the 62 mm the card is printed. `scripts/lumerian/sharpen-card.py SLUG...` makes a sharper one from Wikimedia Commons' larger public-domain scan of the same 1909 Rider–Waite art (Pamela Colman Smith). The script lines the scan up with the app's card, feature by feature, so the numbered markers keep their places. It cuts the scan to the same frame and gives it the app's dark rounded edge. Light and shade come from the scan; colour comes from the app's copy, pixel by pixel, so the colours are the app's. The result is `card-hd.jpg` (1089 × 1914, about 446 dpi), with `card-hd.json` recording the source, licence and how well the two lined up. The book uses `card-hd.jpg` when it is there, and `capture-card.mjs` never touches it. The script needs Python with numpy, Pillow and OpenCV (`pip install opencv-python-headless`), and waits politely when Wikimedia asks it to.

One card is cut a little wider than the app cuts it (`RECUT` in the script). The app's picture leaves out a narrow strip down each side of the printed card, and on The Tower that strip holds the left column of the falling sparks: the card has twenty-two, as its key says, and the app's cut shows twenty-one. The Tower's sides are set on the scan itself, which makes the picture about 2% narrower in the same frame; the strip the app never showed takes its colour from beside it, and the app's yellow where the scan is yellow. Its `key.json` markers were moved with the picture, and `card-hd.json` records the cut.

The 1909 cards were printed with a fine screen of dots, which the scans show as grain; the script smooths it away except on the ink lines. `sharpen-card.py all` does the whole deck (22 trumps and the 56 suit cards: Commons' `Wands01.jpg` to `Pents14.jpg`, Ace to 10, then Page, Knight, Queen, King). Each card gets a folder with the app's original picture as `card.jpg`, the reference, and `card-hd.jpg`; a card that already has one is skipped unless `--force` is given, and `--cache DIR` keeps the downloads. `capture-card.mjs` keeps an existing `card.jpg`.

One scan is damaged: the Three of Pentacles' has lost the ink of a corner of the arch and of the top coin, where the app's own picture is whole. The script draws that corner again from `card.jpg` (`MEND`). `sharpen-card.py pentacles-03 --mend` does only that, to the `card-hd.jpg` that is there, and fetches nothing. The app's sharper picture of the card still has the damage.

```bash
python3 scripts/lumerian/sharpen-card.py all --cache /tmp/rws-scans   # every card in the deck
python3 scripts/lumerian/install-app-cards.py all                       # put them into the app
```

`install-app-cards.py` writes each `card-hd.jpg` into the app as its large card (`orrery/public/tarot/hd/SLUG.jpg` and `.webp`, 1089 × 1914) and its small card (`SLUG.jpg` and `.webp`, 264 × 464). It only writes image files; the designer still never talks to the app while it runs. The app's offline cache keeps card pictures for good, so give `orrery/public/sw.js` a new `CACHE` name after installing.

**Corrections.** The book's text is fact-checked against Waite's *Pictorial Key to the Tarot* and the Golden Dawn's attributions. Where the app's wording is wrong for print, `content/lumerian/tarot/SLUG/edits.json` corrects it, and its `why` list says what changed and why. The app is never changed. The file can replace the upright line, patch any guide text, replace or patch the *What it is made of* columns, set the sign row under the title, and list the linked cards shown under the wheel (the cards that share the card's planet or sign). It can also replace the heading label (`head`), the attribution line, the Tree of Life note (`treeWhy`), the wheel's line, key and title (`wheel`), and the keywords (`keys`, `reversedKeys`). A `replace` list changes a few words wherever the card's text has them (`{"was": "…", "now": "…"}`), which is how the fact-check's corrections are kept; a correction whose words are no longer in the card stops the build and says so. Lines that many cards share, such as a planet's text, are corrected once in `SHARED_FIXES` in `tarotSpread.ts`. A picture key's corrections are made in the card's `key.json` itself. Two rules apply to every card: the reversed text doesn't repeat the word "Reversed", and the Sun's dates read "about", because they move by a day from year to year. The reading page also prints the guide's **Advice**. Upright's keywords appear only under the title, not again on the reading page.

**The introduction.** The book opens with four pages in the cards' own design: *What Tarot Is* (a dated history and the deck the book shows), *Seventy-Eight Cards* (the two parts of the deck, the four suits, what a reading is, and reading with discernment), *The System Behind It* (elements, planets, signs, and a table of all 22 trumps) and *How to Use This Book* (a spread in small, with its eight parts numbered; it is drawn in `miniSpread`, and a test holds it to the cards' real layout). The words are in `content/lumerian/intro/intro.json`; `src/lumerian/tarotIntro.ts` lays them out, and each page sets its type as large as fits. The background is one scene that runs from fire through air and water to earth across the two spreads. `python3 scripts/lumerian/blend-intro-scene.py` paints it from four cards' captured scenes (Strength, The Fool, The Moon, The Empress), leaving each card's own emblems out, and writes `content/lumerian/shared/intro-scene-1.jpg` and `-2.jpg`. The sigils the pages use are copies in `content/lumerian/shared/intro/`. `tests/lumerianIntro.test.ts` checks the table against each card's own page.

**Credits, contents and page numbers.** Before the introduction come two more pages in the same design. *Sources and Credits* (page 2) names where everything comes from: the 1909 deck and its makers, the Wikimedia Commons scans, the Lumerian app's words and scenes, the planet textures and constellation figures with their licences, the Golden Dawn's system and the two typefaces. It ends with an imprint and a rights line, filled in from the book's title, year and author. *Contents* (page 3) lists the introduction's four pages and every trump with its small picture, number, keywords and page. When the book holds the suit cards, a second spread follows (pages 4 and 5): Wands and Cups on the left, Swords and Pentacles on the right, fourteen cards each, on glass of the suit's own element colour. Its background runs fire, water, air and earth across the spread, blended from the four Aces' scenes (`content/lumerian/shared/suits-scene.jpg`), and the introduction then starts on page 6. The words are in `content/lumerian/intro/front.json`, and `src/lumerian/tarotContents.ts` lays the pages out and puts the book together (`tarotBook`). The page numbers in the contents are worked out when the book is built, so they are right for any set of cards; if you add or remove pages in the editor, build again to refresh them. Every page but the title page carries a small page number at its outside foot, on a plate of the panels' glass so it reads on any scene. The numbers are ordinary elements added at build time, below the panels and inside the printer's quiet area. The background is a third blended scene, The Hermit's gold meeting The Chariot's night sky, written by the same `blend-intro-scene.py` to `content/lumerian/shared/contents-scene.jpg`. `tests/lumerianBook.test.ts` checks that each entry's page number is the page it is really on.

**Title spreads.** Each section opens with a spread of its own: *The Major Arcana* before The Fool, *The Minor Arcana* before the suits, then *Wands*, *Cups*, *Swords* and *Pentacles* before their Aces. The left page is the scene alone with the section's name set large and low on it, over a soft shade (`content/lumerian/shared/title-shade-large.png`), and the section's emblem above it (below). The right page is a short guide on the cards' glass (a lead, two paragraphs and three notes, under 200 words), then every card of the section with its name and the page it starts on: the 22 trumps in three rows, a suit's 14 cards in two, and for the Minor Arcana a row to each suit with the page of that suit's title spread. A suit stands on its Ace's scene, the Minor Arcana on the four-suit blend, and the Major Arcana on a blend of The Sun, The Star, the Wheel of Fortune and The World (`major-scene.jpg`, by `blend-intro-scene.py`, its right half dimmed for the panels). The words are under `sections` in `content/lumerian/intro/front.json`, the layout is `src/lumerian/tarotSections.ts`, and the guide sets its type as large as leaves the cards their room. The contents show where each title spread opens: on the heading of the trumps' panel and of each suit's, and under the keywords of the suits' contents for the Minor Arcana. A book built from fewer cards gets the title spreads of the sections it holds.

**Emblems on the title pages.** Above each title stands a picture cut out of the 1909 cards (the cover and the last page use them too). A suit has the hand from its Ace, holding the wand, cup, sword or pentacle, about 130 mm tall (the pentacle 80 mm). The Minor Arcana has all four together. The Major Arcana has a group of seven figures: The Star, The Sun, Death, The High Priestess, The Magician and The Empress, with The Fool in front. `python3 scripts/lumerian/cut-emblems.py` cuts them from each card's `card-hd.jpg` and writes `content/lumerian/shared/emblems/*.png` with a see-through background (`--sheet FILE` also writes them side by side for checking). It finds the flat sky by its colour, follows outlines drawn by hand in the script where the sky is not flat, fades a picture where the card's own edge cuts it (the Aces' clouds, the Cup's dove), and bakes in a thin dark edge so the figures stand off a bright scene. It needs Python with numpy and OpenCV. Sizes and places are the `ART` table in `tarotSections.ts`; each emblem is kept small enough to print at 300 dpi. The Cups' own title page uses `cup-large`, cut from the same card with its cloud and dove faded out further, since a straight edge shows at 130 mm, and the Swords' and Pentacles' use `sword-large` and `pentacle-large` for the same reason; everywhere smaller uses `cup`, `sword` and `pentacle`. The *Spreads* title page has `hand-of-cards`, three whole cards from the chapter's own sample readings fanned out: the Ace of Wands, The Star and the Page of Cups. The last page has `fool-large`, The Fool alone on the card's own ledge with his whole bundle and his dog, and none of the card's sky or mountains; the montage and the cover use `fool`. Without the emblem files, a suit's title page shows its small element sigil as before.

**The spreads chapter.** After the last card comes a chapter on reading: a title spread (*Spreads*: how to ask, shuffle, draw and read reversed cards, with the three layouts drawn as outlines and their pages, each in a column as wide as its drawing needs, so the Celtic Cross has the most room), then two pages for each layout: *One Card*, *Three Cards* (past, present, next step) and *The Celtic Cross* (ten cards in Waite's order). A layout's left page shows it dealt on a scene with real cards in numbered places, each with its place's name, the card's name and the page the card is on; a reversed card is drawn upside down, and the Celtic Cross's second card lies across the first. The three cards of *Three Cards* stand close together, 53 mm wide each: as wide as the page allows, since the last card's caption has to stay out of the quiet area beside the spine. A caption's plate is as wide as its card there and on *One Card*, its words a little narrower; in the cross's middle row the four plates stand the same distance apart. The right page says what each place means, gives three notes on reading the layout, and ends with a sample: a question and a short reading of the cards shown. The words, the scene and the sample cards of each layout are under `spreads` in `content/lumerian/intro/front.json`, and `src/lumerian/tarotLayouts.ts` lays the pages out (`spots()` holds the shapes). The contents list the chapter beside the introduction. A book that lacks any of the sample cards is built without the chapter.

**The closing pages.** Seven pages end the book, so it has an even 192 and no blank last page. The *Quick Reference* takes four: the 22 trumps, then Wands and Cups, then Swords and Pentacles, each card with its picture, what the Golden Dawn gave it (in short: "Aries", "Saturn in Leo", "Root of Fire"), its upright keywords, its reversed keywords in italics and its page. The fourth page, *Numbers and Courts*, sets the four suits side by side: a row for each number and rank with what it stands for, and in each place the card's first keyword and its page. Nothing in the reference is smaller than the smallest type of a card's own pages: the line of what a card is made of is 6 pt and the keywords are 7 pt, and a line of keywords too long for its place at that size (the Queen of Pentacles reversed) is set a little smaller so it stays on one line. The *Glossary* takes two pages, its terms shared evenly between their four columns, about forty terms in four columns, set as large as lets them all in; its line breaks are counted from Inter's own letter widths (with a small allowance for kerning, which sets a line a little narrower than its letters add up to), so the entries sit evenly. Every panel of the reference and the glossary has its spread's scene softened behind it, as a card's panels have: `python3 scripts/lumerian/soften-scene.py --shared` writes `<scene>-soft.jpg` beside each blended scene in `content/lumerian/shared`. The first panels of the reference's pages start at one height (`REF_TOP`). The last page shows The Fool on his own scene, turned over so that the cliff rises on the right and he stands at its edge about to step off, with the sun at the top right as on the card. It stands on a copy of that scene, `content/lumerian/shared/end-scene.jpg`, so The Fool's own spread is left alone: `python3 scripts/lumerian/retouch-scene.py --end` turns it over, moves it 6 mm to the right so that the cliff's edge clears the title, fades out the sun's short rays (drawn with square cut ends) and takes out a fleck that stood in the title. Run it again after capturing The Fool's scene again. His figure there is `fool-large`. The words are under `closing` in `content/lumerian/intro/front.json`, and `src/lumerian/tarotClosing.ts` lays the pages out. The cards' names, keywords and pages are read from the cards, so the reference is right for the book that was built. The contents list the reference and the glossary with the spreads chapter. The closing pages need the whole deck; a smaller book is built without them.

**The title page.** Page 1 is painted with the cover's scene: the half that lies under the front board, turned the same way, with the title low on the page so the scene's light stands clear above it. The contents' introduction list begins with the credits (page 2), and its lines stand level with those of the list beside it. The trumps carry their numbers there; a suit card does not, since its number is the first word of its name. On the contents and introduction pages, as in the reference, no label is under 6 pt and no note under 7 pt.

**The cover.** `npm run tarot` also sets the book's cover (`src/lumerian/tarotCover.ts`), on YouLovePrint's hardback template. One scene wraps round the whole case: the four suits' scene, turned so that fire stands at the front's outer edge. The front has the seven trump figures of the Major Arcana's title page, then the title, the subtitle and a line of description, with the author at the foot. The spine carries the title on a darker band, with the author's name small at its foot. The back has the four suits' emblems in a row over a short description on the cards' glass; the two are one block, set above the middle of the board, and the description is 12 pt. Its side margins are chosen so that no paragraph ends on a word or two alone. The spine is as wide as the page count makes it (18.5 mm at 192 pages on 150gsm silk), and the front and the spine's band follow it if the book grows. Every word is inside the template's safe areas. The cover's words are under `cover` in `front.json`; the title and the author are the book's own. Words changed on the cover in the designer are kept on a rebuild like any page's. A blank white space for the barcode (50 × 30 mm, named *Barcode space*) stands at the foot of the back by the spine. The book has no ISBN yet: put the barcode's picture on it when it has one, or delete the box.

**Nothing is locked.** While the book is still being built, the build script owns the layout and only your words are carried across rebuilds (below). The word edits are finished (four lists, all approved and in the source), so the book file is now the master copy: edit it in the designer and save it there. Rebuilding stops, and everything you do in the designer stays, including moved or resized boxes, new boxes and the cover.

**Editing the words yourself.** Every word in the book is an ordinary text box, so you can retype any of it in the designer. Text you change is kept in `content/lumerian/words.json` and put back every time the book is built, so a rebuild never loses it.

1. Build the book: `npm run tarot`. It writes `out/lumerian-tarot.bookpack`.
2. Start the designer: `npm run dev`, then open http://localhost:5180 and choose **Open book file** with that file.
3. Double-click any text and retype it (or select the box and press **Edit text**). Click outside the box when you are done.
4. Save your work: **Export → Save book file**. The browser downloads `lumerian-tarot.bookpack`.
5. Keep your words: `npm run tarot:keep -- path/to/the/downloaded/lumerian-tarot.bookpack`. It lists each change it read, saves them in `words.json`, and builds the book again with them in.
6. Open the rebuilt `out/lumerian-tarot.bookpack` to carry on, and run **Print check**, which measures every box. Each **Open book file** adds a copy to the library, so delete the older one there.

How it works: each box you changed is traced back to where its words come from (a card's own data, the introduction, or the credits and contents), and the change is stored against that place. The build then lays the page out around your words, so a longer paragraph gets a taller panel, and everything that shows the same words follows: change a card's title on its own page and the facing page and the contents change with it. Text the layout writes itself (a panel's title such as *What it means*, the imprint line) has no such place, so it is stored against that one box and put back after the page is laid out. Where your words make a title or a label too wide, the build sets it a little smaller. Where a page is still too full it says which page and which box, and Print check in the designer shows the same.

Only words are kept. A box you moved, resized, restyled or added in the designer is not carried over, and neither is a cover made there: the build lays the pages out afresh. A line break you add inside a paragraph is read as a space. To undo a change, retype the original words in the rebuilt file and keep again, or delete its entry from `words.json`. `npm run tarot:keep -- FILE --dry-run` shows what would be kept without writing anything, and `npm run tarot -- --no-words` builds the book without your words. `words.json` is yours: commit it with the rest, and it applies on any computer. `src/lumerian/tarotWords.ts` does the work and `tests/lumerianWords.test.ts` covers it.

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
| Spine | Worked out from the page count and paper (see Spine width), or fixed by hand. The printer's order page shows its own figure under *Weight and Dimensions* |
| Artwork | CMYK, images at 300 dpi, fonts outlined, PDF/X-1a:2001, crop marks |

Other sizes (A4 landscape, square, large square, A5) are offered when you start a book. They reuse these rules on a different page size and are marked as unverified: check them with the printer before ordering.

To add a printer or trim size, copy the profile file, change the numbers, and register it in `src/profiles/index.ts`.

## Known limits

- Ghostscript drops a gradient that fades to transparent, without a word. The print view turns each one into a small picture first (`src/render/fades.ts`), so it comes through `--cmyk` and any other conversion. A gradient between solid colours stays as it is.
- Browsers can only make RGB PDFs. `--cmyk` converts with Ghostscript's default profiles and outlines the text. A book of pictures takes Ghostscript about ten seconds a page, so a long book is converted in parts, one for each processor, and the parts are joined again (a 192-page picture book takes about a quarter of an hour on four processors); pictures are kept as JPEG at Ghostscript's prepress quality. Outlining a novel makes a very large file (a 176-page novel is about 375 MB). `--keep-fonts` keeps the fonts embedded instead, about 1 MB for the same book; most printers accept embedded fonts, so check with yours. The result is not a certified PDF/X-1a file. The printer's template says they will optimise a PDF that wasn't made in desktop publishing software, but check the online proof.
- Near-black text becomes four-colour (rich) black when converted to CMYK.
- The printer's order page gives a cover spread 337 mm high; its template, still the one offered for download there, is 343 mm with bleed. The widths agree. The designer follows the template. If the printer wants 337 mm, `--cover-height 337` on the export trims 3 mm off the top and bottom of the finished cover and writes it as a separate file.
- **Large books.** A book with hundreds of print-size pictures opens in about 2 GB of memory. The designer reads a book file picture by picture straight from the file (`unpackBook` in `src/store/bundle.ts`, for a file whose pictures are stored uncompressed, as the designer and the build scripts write them), makes the pictures' screen copies three at a time (`loadAssetUrls` in `src/store/db.ts`), and draws only the page thumbnails near the part of the list in view. The whole 192-page tarot book opens and passes **Print check** this way; before, making every screen copy at once took over 12 GB.
- Books live in the browser's storage. Save a book file now and then as a backup; clearing site data deletes them.
- Books from the first version of the designer are converted when the library opens.
- The EPUB formatter reads EPUBs without DRM. Notes are found by their links; notes written as plain text with no link back to the text ("* See Appendix") stay where they are. A note's paragraphs are joined into one. Complex ebook layouts (fixed-layout comics, sidebars, multi-column tables) come through as plain text and pictures.
- This printer's gutter grows 1 mm for every 10 pages, so it suits books up to roughly 300–400 A4 pages. Longer books need smaller type, or splitting into volumes (see above). The formatter and the print check both say so.
- The "+1 mm per 10 pages" rule is counted from zero pages, which is the safe reading. If the printer counts from a base page count, change `spineGrowthBasePages` in the profile.

## Layout

```
index.html, src/editor/        editor UI (Preact): library, canvas, panels, inspector, dialogs, print check
print.html, src/print.tsx      print view used by the browser export and the command-line exporter
src/model/                     book format, defaults, page and cover layouts, house styles, publisher order, contents lists, volumes, spine width, notes, index, loading older books
src/epub/                      EPUB reading, section recognition, conversion to chapters, building a book, writing EPUB 3
src/render/                    page rendering shared by editor, thumbnails and print; text flow; footnote placement; index page references; fonts; ornaments
src/store/                     undo history, autosave, browser storage, .bookpack files
src/sample/                    the illustrated sample book and its generated artwork
src/geometry.ts                all the printer arithmetic
src/profiles/                  printer specifications and page sizes
scripts/export.mjs             command-line PDF exporter
src/lumerian/                  book spreads laid out from the Lumerian app's pages (tarot)
scripts/lumerian/              capture a card from the running app; build a book of spreads
content/lumerian/              what was captured: scenes, card scans, drawings and words
tests/                         vitest
```
