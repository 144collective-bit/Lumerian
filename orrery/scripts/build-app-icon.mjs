// Builds the app's logo, a white capital L in Cinzel on black, and every icon made from it:
//   public/icons/lumerian.svg           the manifest's scalable icon
//   public/icons/lumerian-192.png, -512.png
//                                       install icons; the 512 is also the maskable one, as the L sits well inside
//                                       the safe circle any mask keeps (40% of the side from the centre)
//   public/icons/apple-touch-icon.png   the 180 px icon iPhone and iPad use on the home screen
//   public/icons/lumerian-tab.svg       the browser tab icon, with a larger L so it still reads at 16 px
//   public/favicon.ico                  the same at 16, 32 and 48 px, for older browsers and anything that asks for it
//   public/og.png                       the 1200 x 630 picture shown when a link to the app is shared
//   brand/lumerian/                     the logo as SVG on black, and the L alone in white and in black, with PNGs at
//                                       512, 1024 and 2048 px
//
// The L is Cinzel's own outline (medium, 500, from @fontsource/cinzel), read with fontTools and written as a path, so
// the files need no font. It stands 44% of the square tall (60% on the tab icon), centred by eye rather than by its
// box: an L's weight sits in its stem and foot, to the left and low, so it is moved partway towards centring that
// weight, and lifted a little, as the eye takes a shape a touch below centre to be low.
//
//   node scripts/build-app-icon.mjs     (Node 22.6 or later, Python 3 with fontTools and Pillow, and Playwright with
//                                        its Chromium)
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';

const ROOT = new URL('../', import.meta.url).pathname;
const FONT = `${ROOT}node_modules/@fontsource/cinzel/files/cinzel-latin-500-normal.woff`;
const ICONS = `${ROOT}public/icons/`, BRAND = `${ROOT}brand/lumerian/`;

/** Text in Cinzel as one SVG path: its outline scaled to `cap` units of capital height, with `track` units between
 *  letters, the baseline at y = 0 and the first letter's edge at x = 0. Returns the path, its width, and the centre of
 *  its ink (mx from the left edge, my up from the baseline). */
function outline(text, cap, track = 0) {
  const py = `import sys, json
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.statisticsPen import StatisticsPen
f = TTFont(sys.argv[1]); gs = f.getGlyphSet(); cmap = f.getBestCmap()
text, cap, track = sys.argv[2], float(sys.argv[3]), float(sys.argv[4])
b = BoundsPen(gs); gs[cmap[ord('H')]].draw(b); s = cap / b.bounds[3]
pen = SVGPathPen(gs, lambda v: ('%.2f' % v).rstrip('0').rstrip('.'))
stats = StatisticsPen(gs)
x, first = 0.0, None
for i, ch in enumerate(text):
    g = cmap[ord(ch)]; bb = BoundsPen(gs); gs[g].draw(bb)
    if first is None: first = bb.bounds[0] * s
    gs[g].draw(TransformPen(pen, (s, 0, 0, -s, x - first, 0)))
    gs[g].draw(TransformPen(stats, (s, 0, 0, s, x - first, 0)))
    last = x - first + bb.bounds[2] * s
    x += gs[g].width * s + track
print(json.dumps({'d': pen.getCommands(), 'width': last, 'mx': stats.meanX, 'my': stats.meanY}))`;
  return JSON.parse(execFileSync('python3', ['-c', py, FONT, text, String(cap), String(track)], { encoding: 'utf8' }));
}

/** Where to put a letter `h` tall so it looks centred on (x, y): its box centred there, then moved `k` of the way
 *  towards centring its ink, and lifted `up`. Returns the translate for its left edge and baseline. */
function place(o, h, x, y, k = 0.55, up = 0) {
  const bx = x - o.width / 2, by = y + h / 2;
  return [bx - (o.mx - o.width / 2) * k, by - (h / 2 - o.my) * k - up];
}
const at = ([x, y]) => `translate(${x.toFixed(2)} ${y.toFixed(2)})`;

// the L on its square: 44% of it tall for the icons, 60% for the tab, centred by eye
const S = 512, LIFT = S * 0.012;
const letter = (frac) => { const h = S * frac, o = outline('L', h); return { o, pos: place(o, h, S / 2, S / 2, 0.55, LIFT) }; };
const ICON = letter(0.44), TAB = letter(0.6);
const mark = (fill, l = ICON) => `<path fill="${fill}" transform="${at(l.pos)}" d="${l.o.d}"/>`;
const svg = (body, title) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${S} ${S}" role="img" aria-label="Lumerian">
<title>${title}</title>
${body}
</svg>
`;
const ground = `<rect width="${S}" height="${S}" fill="#000"/>`;
const logo = svg(`${ground}\n${mark('#fff')}`, 'Lumerian');
const tab = svg(`${ground}\n${mark('#fff', TAB)}`, 'Lumerian');

// the link picture: the L, and the name beneath it in spaced capitals, the pair centred by eye
const OW = 1200, OH = 630, oCap = 240, gap = 72, nCap = 34;
const big = outline('L', oCap), name = outline('LUMERIAN', nCap, 22);
const top = (OH - (oCap + gap + nCap)) / 2 - 6;
const bigAt = place(big, oCap, OW / 2, top + oCap / 2, 0.55, 0);
const og = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${OW} ${OH}">
<rect width="${OW}" height="${OH}" fill="#000"/>
<path fill="#fff" transform="${at([bigAt[0], top + oCap])}" d="${big.d}"/>
<path fill="#fff" fill-opacity=".86" transform="${at([(OW - name.width) / 2, top + oCap + gap + nCap])}" d="${name.d}"/>
</svg>
`;

mkdirSync(ICONS, { recursive: true }); mkdirSync(BRAND, { recursive: true });
const write = (path, text) => { writeFileSync(path, text); return path; };
write(`${ICONS}lumerian.svg`, logo);
const tabSvg = write(`${ICONS}lumerian-tab.svg`, tab);
const brand = {
  lumerian: write(`${BRAND}lumerian.svg`, logo),
  'lumerian-white': write(`${BRAND}lumerian-white.svg`, svg(mark('#fff'), 'Lumerian (white)')),
  'lumerian-black': write(`${BRAND}lumerian-black.svg`, svg(mark('#000'), 'Lumerian (black)')),
};
const ogSvg = write(`${BRAND}lumerian-og.svg`, og);

// the PNGs, drawn by Chromium
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch(), page = await browser.newPage();
const pngs = [];
async function png(svgPath, w, h, out) {
  await page.setViewportSize({ width: w, height: h });
  const src = readFileSync(svgPath, 'utf8').replace('<svg ', `<svg width="${w}" height="${h}" `);
  await page.setContent(`<!doctype html><html><body style="margin:0;background:transparent">${src}</body></html>`);
  await page.screenshot({ path: out, omitBackground: true, clip: { x: 0, y: 0, width: w, height: h } });
  pngs.push(out);
}
await png(brand.lumerian, 192, 192, `${ICONS}lumerian-192.png`);
await png(brand.lumerian, 512, 512, `${ICONS}lumerian-512.png`);
await png(brand.lumerian, 180, 180, `${ICONS}apple-touch-icon.png`);
await png(tabSvg, 256, 256, `${BRAND}.ico-256.png`);
await png(ogSvg, OW, OH, `${ROOT}public/og.png`);
for (const [name, path] of Object.entries(brand)) for (const size of [512, 1024, 2048]) await png(path, size, size, `${BRAND}${name}-${size}.png`);
await browser.close();

// favicon.ico from the 256 px drawing, then every PNG squeezed losslessly
execFileSync('python3', ['-c', `import sys, os
from PIL import Image
src, ico = sys.argv[1], sys.argv[2]
Image.open(src).convert('RGBA').save(ico, sizes=[(16, 16), (32, 32), (48, 48)])
os.remove(src)
for f in sys.argv[3:]:
    Image.open(f).save(f, 'PNG', optimize=True)`, `${BRAND}.ico-256.png`, `${ROOT}public/favicon.ico`, ...pngs.filter((p) => !p.includes('.ico-256'))]);
console.log(`Wrote the app icon, favicon.ico, og.png and ${Object.keys(brand).length * 4 + 1} files in brand/lumerian/.`);
