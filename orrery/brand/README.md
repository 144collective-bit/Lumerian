# Brand

## The app logo: Lumerian

A white capital **L** in Cinzel (medium) on black, in `brand/lumerian/`. The L is the font's own outline written as
a path, so the files need no font installed. It stands 44% of the square tall, centred by eye: nudged right and up
from its box centre, since an L's weight sits in its stem and foot. The browser tab icon uses a larger L (60%) so it
stays readable at 16 px.

| File | What it is |
| --- | --- |
| `lumerian.svg`, `lumerian-512/1024/2048.png` | The logo: white L on a black square |
| `lumerian-white.svg`, `-white-*.png` | The L alone in white, transparent |
| `lumerian-black.svg`, `-black-*.png` | The L alone in black, transparent |
| `lumerian-og.svg` | The link preview picture (1200 × 630) with the name beneath |

The app's icons are made from it: `public/icons/lumerian-tab.svg` (tab icon), `lumerian.svg` (scalable install icon), `lumerian-192.png` and `lumerian-512.png`
(install icons, the 512 also maskable), `apple-touch-icon.png` (180), `public/favicon.ico` (16/32/48) and
`public/og.png` (link previews). Rebuild them all with `npm run icon` (needs Python with fontTools and Pillow, and
Playwright).

# Emblems

Standalone logo files for the three new doors: **Kabbalah**, **Mysticism** and **Quantum**.
They are drawn from the same source as the app (`src/soon/figures.ts`), so they always match what's on screen.

## What's in each folder

| File | What it is |
| --- | --- |
| `{name}.svg` | Colour emblem, transparent background, soft glow |
| `{name}-tile.svg` | Colour emblem on its dark tile (midnight blue, deep green, violet-black) |
| `{name}-mono.svg` | Pure white lines, transparent, for dark backgrounds and overlays |
| `{name}-black.svg` | Pure black lines, transparent, for print, documents and light backgrounds |
| `{name}-black-on-white.svg` | Black lines on a solid white square |
| `{name}-white-on-black.svg` | White lines on a solid black square |
| `{name}-icon.svg` | App-icon tile with heavier lines so it reads at small sizes |
| `{name}-512/1024/2048.png` | Colour, transparent |
| `{name}-tile-512/1024/2048.png` | Colour on tile |
| `{name}-mono-512/1024/2048.png` | White, transparent |
| `{name}-black-512/1024/2048.png` | Black, transparent |
| `{name}-black-on-white-512/1024/2048.png` | Black on white |
| `{name}-white-on-black-512/1024/2048.png` | White on black |
| `{name}-cut.svg`, `{name}-cut.pdf` | For cutting machines, vinyl, embroidery and laser: solid black filled outlines only, no lines, 10 cm wide (scales freely) |
| `{name}-icon-180.png` | Apple touch icon |
| `{name}-icon-192.png`, `{name}-icon-512.png` | Android / PWA manifest icons |

## Black and white

The black and white files use one solid colour only, with no grey tints, so they print cleanly and work as stamps,
embroidery or laser engraving. Lines that look faint in colour are drawn finer, the soft fills are left out, and the
eye's pupil is a small solid dot.

## Cutting files

`-cut.svg` and `-cut.pdf` contain filled shapes only, with no strokes, so Cricut Design Space, Silhouette, Inkscape,
Illustrator and embroidery software read them as solid shapes ready to cut. They are simplified so they cut cleanly:

- lines are heavier, and none is finer than 0.6 mm when the emblem is 10 cm wide
- Quantum's dotted spokes, the Kabbalah spheres' inner rings and the columns' centre flutes are left out
- Daath is a solid ring rather than dashed

For vinyl, cut them at least **10 cm wide**; below that the finest lines get hard to weed. For print or laser
engraving any size works. They are one colour (black); recolour them in your cutting software.

## Colours

| Emblem | Line | Glow | Tile |
| --- | --- | --- | --- |
| Kabbalah | `#f7d88e` gold | `rgb(236,190,96)` | `#1a2670` → `#03040e` |
| Mysticism | sea-green gradient (`#86e4fb` → `#8af2d8` → `#9ef7b4`) | `rgb(40,214,170)` | `#0b3a31` → `#020a08` |
| Quantum | `#f4ecff` violet-white | `rgb(186,112,255)` | `#2c1252` → `#05030c` |

## Regenerate

After changing an emblem in `src/soon/figures.ts`:

```bash
npm run brand
```

This rewrites everything in `brand/`. It needs Node 22+ (it imports the TypeScript source directly), Playwright with Chromium for the PNGs, Python with Pillow to compress them, and [potrace](https://potrace.sourceforge.net/) for the cutting files (`apt install potrace` or `brew install potrace`). Anything missing is skipped with a note.
