// Builds the app's logo, a white capital L in Cinzel on black, and every icon made from it:
//   public/icons/lumerian.svg           the tab icon (favicon) and the manifest's scalable icon
//   public/icons/lumerian-192.png, -512.png
//                                       install icons; the 512 is also the maskable one, as the L sits well inside
//                                       the safe circle any mask keeps (40% of the side from the centre)
//   public/icons/apple-touch-icon.png   the 180 px icon iPhone and iPad use on the home screen
//   public/favicon.ico                  16, 32 and 48 px, for older browsers and anything that asks for /favicon.ico
//   public/og.png                       the 1200 x 630 picture shown when a link to the app is shared
//   brand/lumerian/                     the logo as SVG on black, and the L alone in white and in black, with PNGs at
//                                       512, 1024 and 2048 px
//
// The L is Cinzel's own outline (medium, 500, from @fontsource/cinzel), read with fontTools and written as a path, so
// the files need no font. It stands 57% of the square tall, centred, as in the picture it was drawn from.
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
 *  letters, the baseline at y = 0 and the first letter's edge at x = 0. Returns the path and its width. */
function outline(text, cap, track = 0) {
  const py = `import sys, json
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.boundsPen import BoundsPen
f = TTFont(sys.argv[1]); gs = f.getGlyphSet(); cmap = f.getBestCmap()
text, cap, track = sys.argv[2], float(sys.argv[3]), float(sys.argv[4])
b = BoundsPen(gs); gs[cmap[ord('H')]].draw(b); s = cap / b.bounds[3]
pen = SVGPathPen(gs, lambda v: ('%.2f' % v).rstrip('0').rstrip('.'))
x, first = 0.0, None
for i, ch in enumerate(text):
    g = cmap[ord(ch)]; bb = BoundsPen(gs); gs[g].draw(bb)
    if first is None: first = bb.bounds[0] * s
    gs[g].draw(TransformPen(pen, (s, 0, 0, -s, x - first, 0)))
    last = x - first + bb.bounds[2] * s
    x += gs[g].width * s + track
print(json.dumps({'d': pen.getCommands(), 'width': last}))`;
  return JSON.parse(execFileSync('python3', ['-c', py, FONT, text, String(cap), String(track)], { encoding: 'utf8' }));
}

// the L: 57% of the square tall, its box centred (Cinzel's L has no descent, so its cap height is its height)
const S = 512, H = S * 0.57, L = outline('L', H);
const lx = (S - L.width) / 2, ly = (S + H) / 2;
const mark = (fill) => `<path fill="${fill}" transform="translate(${lx.toFixed(2)} ${ly.toFixed(2)})" d="${L.d}"/>`;
const svg = (body, title) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${S} ${S}" role="img" aria-label="Lumerian">
<title>${title}</title>
${body}
</svg>
`;
const logo = svg(`<rect width="${S}" height="${S}" fill="#000"/>\n${mark('#fff')}`, 'Lumerian');

// the link picture: the L, and the name beneath it in spaced capitals
const OW = 1200, OH = 630, oCap = 300, name = outline('LUMERIAN', 34, 22);
const big = outline('L', oCap);
const og = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${OW} ${OH}">
<rect width="${OW}" height="${OH}" fill="#000"/>
<path fill="#fff" transform="translate(${((OW - big.width) / 2).toFixed(2)} 400)" d="${big.d}"/>
<path fill="#fff" fill-opacity=".86" transform="translate(${((OW - name.width) / 2).toFixed(2)} 508)" d="${name.d}"/>
</svg>
`;

mkdirSync(ICONS, { recursive: true }); mkdirSync(BRAND, { recursive: true });
const write = (path, text) => { writeFileSync(path, text); return path; };
write(`${ICONS}lumerian.svg`, logo);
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
await png(brand.lumerian, 256, 256, `${BRAND}.ico-256.png`);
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
