# Brand emblems

Standalone logo files for the three new doors: **Kabbalah**, **Mysticism** and **Quantum**.
They are drawn from the same source as the app (`src/soon/figures.ts`), so they always match what's on screen.

## What's in each folder

| File | What it is |
| --- | --- |
| `{name}.svg` | Colour emblem, transparent background, soft glow |
| `{name}-tile.svg` | Colour emblem on its dark tile (midnight blue, deep green, violet-black) |
| `{name}-mono.svg` | All-white single-colour version, transparent, for dark backgrounds, stamps and overlays |
| `{name}-icon.svg` | App-icon tile with heavier lines so it reads at small sizes |
| `{name}-512/1024/2048.png` | Colour, transparent |
| `{name}-tile-512/1024/2048.png` | Colour on tile |
| `{name}-mono-512/1024/2048.png` | White, transparent |
| `{name}-icon-180.png` | Apple touch icon |
| `{name}-icon-192.png`, `{name}-icon-512.png` | Android / PWA manifest icons |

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

This rewrites everything in `brand/`. It needs Node 22+ (it imports the TypeScript source directly), Playwright with Chromium for the PNGs, and Python with Pillow to compress them.
