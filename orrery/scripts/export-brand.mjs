// Exports the three emblems of the newer parts (Kabbalah, Mysticism, Quantum) as standalone logo files in brand/:
// for each, an SVG in colour on a clear ground, one on its own dark tile, and plain black and white ones (white or
// black lines on a clear ground, black on a white square, white on a black one), then PNGs of each at 512, 1024 and
// 2048 px; an icon (the tile with heavier lines, to hold up small) as SVG and as PNGs at 180, 192 and 512 px; and a
// file for cutting machines, the emblem simplified and traced into filled black outlines, as SVG and PDF (potrace).
//
// The emblems come from src/soon/figures.ts, the same drawings Home's doors and the pages use, drawn still: every
// line in and the eye open. Their look comes from the app's CSS there, so here it is written into each SVG as a
// <style>, with the glow as an SVG filter, so the files stand alone in any browser or design tool.
//
//   node scripts/export-brand.mjs          (Node 22.6 or later; the PNGs need Playwright and its Chromium, and Pillow
//                                           in Python to squeeze them)
import { mkdirSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { soonFig } from '../src/soon/figures.ts';

const OUT = new URL('../brand/', import.meta.url).pathname;
const LOOK = {
  kabbalah: { name: 'Kabbalah', line: '#f7d88e', core: '#fff1cc', glow: '236,190,96', width: 1, icon: 1.6, cut: 1.5, tile: ['#1a2670', '#0a0f33', '#03040e'] },
  mysticism: { name: 'Mysticism', line: 'url(#sf-myst)', core: '#cdfff0', glow: '40,214,170', width: 2, icon: 1.3, cut: 2.2, tile: ['#0b3a31', '#05201b', '#020a08'] },
  quantum: { name: 'Quantum', line: '#f4ecff', glow: '186,112,255', width: 1, icon: 1.6, cut: 1.6, tile: ['#2c1252', '#140826', '#05030c'] },
};

/** The parts' classes, as the app's CSS draws them (src/style.css and src/soon/soon.css), with nothing moving. With
 *  `ink` (a colour) it is drawn in that one colour alone, solid, with no tints: what the app shows as a fainter line
 *  is a finer one, and the soft fills go. */
function style(id, ink, m = 1, cut = false) {
  const w = (n) => +(n * m).toFixed(2), L = LOOK[id];
  // for cutting: heavier lines, none finer than 1.2 (0.6 mm with the emblem 10 cm wide, the least for vinyl), and the parts too fine
  // to cut left out: the dotted spokes, the centre flute of the columns, the spheres' inner rings; Daath solid
  if (cut) return `.logo{fill:none;stroke:${ink};stroke-width:${L.cut};stroke-linecap:round;stroke-linejoin:round}
.core{fill:${ink};stroke:none}.faint,.ch,.col,.back{stroke-width:1.2}.dots,.sph-in,.col.faint{display:none}`;
  if (ink) return `.logo{fill:none;stroke:${ink};stroke-width:${w(L.width)};stroke-linecap:round;stroke-linejoin:round}
.core{fill:${ink};stroke:none}.faint{stroke-width:${w(L.width * .5)}}.veil{stroke-dasharray:.05 .05}
.ch{stroke-width:${w(.75)}}.col{stroke-width:${w(.8)}}.col.faint{stroke-width:${w(.45)}}
.back{stroke-width:${w(L.width * .55)}}.dots{stroke-width:${w(1.1)};stroke-dasharray:0 3.6}`;
  return `.logo{fill:none;stroke:${L.line};stroke-width:${w(L.width)};stroke-linecap:round;stroke-linejoin:round}
.core{fill:${L.core ?? L.line};stroke:none}.faint{opacity:.4}.veil{stroke-dasharray:.05 .05;opacity:.6}
.sph{fill:rgba(${L.glow},.14)}.sph-in{opacity:.75}.ch{stroke-width:${w(.75)}}.col{stroke-width:${w(.8)}}
.lid{fill:rgba(${L.glow},.1)}.pupil{fill:rgba(220,255,240,.32)}
.back{opacity:.45}.dots{stroke-width:${w(1.1)};stroke-dasharray:0 3.6;opacity:.9}.node{opacity:.9}.node.mid{fill:#fff}`;
}

/** One logo as a standalone SVG: `tile` puts it on its own dark square and `icon` is that tile with heavier lines;
 *  `ink` draws it in one solid colour with no glow, and `paper` puts that on a plain square of another. */
function svg(id, { tile = false, icon = false, ink = '', paper = '', cut = false } = {}) {
  if (icon) tile = true;
  const L = LOOK[id], fig = soonFig(id, 'logo');
  let inner = fig.replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, ''), label = /aria-label="([^"]*)"/.exec(fig)[1];
  // in one colour the eye's tinted pupil would be a solid blot, so it becomes a small solid point inside the iris
  if (ink) inner = inner.replace(/(<circle class="core pupil"[^>]* r=")[\d.]+"/, '$13.6"');
  const box = tile || paper ? 128 : 112, glow = ink ? '' : `<filter id="glow" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur in="SourceAlpha" stdDeviation="2.6" result="b"/><feFlood flood-color="rgb(${L.glow})" flood-opacity=".9"/><feComposite in2="b" operator="in" result="g"/><feMerge><feMergeNode in="g"/><feMergeNode in="SourceGraphic"/></feMerge></filter>`;
  const ground = tile ? `<radialGradient id="ground" cx="50%" cy="38%" r="75%"><stop offset="0" stop-color="${L.tile[0]}"/><stop offset=".55" stop-color="${L.tile[1]}"/><stop offset="1" stop-color="${L.tile[2]}"/></radialGradient><radialGradient id="halo" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="rgb(${L.glow})" stop-opacity=".22"/><stop offset="1" stop-color="rgb(${L.glow})" stop-opacity="0"/></radialGradient>` : '';
  const under = tile ? `<rect x="${-box}" y="${-box}" width="${box * 2}" height="${box * 2}" fill="url(#ground)"/><circle r="104" fill="url(#halo)"/>`
    : paper ? `<rect x="${-box}" y="${-box}" width="${box * 2}" height="${box * 2}" fill="${paper}"/>` : '';
  const named = ink ? ` (${ink === '#000' ? 'black' : 'white'}${paper ? ` on ${paper === '#000' ? 'black' : 'white'}` : ''})` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-box} ${-box} ${box * 2} ${box * 2}" role="img" aria-label="${label}">
<title>Lumerian · ${L.name}${named}</title>
<defs><style>${style(id, ink, icon ? L.icon : 1, cut)}</style>${glow}${ground}</defs>
${under}<g class="logo"${ink ? '' : ' filter="url(#glow)"'}>${inner}</g>
</svg>
`;
}

const KINDS = [['', {}], ['-tile', { tile: true }], ['-icon', { icon: true }], ['-mono', { ink: '#fff' }], ['-black', { ink: '#000' }],
  ['-black-on-white', { ink: '#000', paper: '#fff' }], ['-white-on-black', { ink: '#fff', paper: '#000' }]];
const files = [];
for (const id of Object.keys(LOOK)) {
  mkdirSync(OUT + id, { recursive: true });
  for (const [kind, opts] of KINDS) {
    const path = `${OUT}${id}/${id}${kind}.svg`;
    writeFileSync(path, svg(id, opts)); files.push(path);
  }
}

// the PNGs, drawn by Chromium from the SVGs above
let chromium;
try { ({ chromium } = createRequire(import.meta.url)('playwright')); } catch { console.log(`Wrote ${files.length} SVGs. Playwright is not installed, so no PNGs were made.`); process.exit(0); }
const browser = await chromium.launch(), page = await browser.newPage();
async function png(svgPath, size, out) {
  await page.setViewportSize({ width: size, height: size });
  const src = readFileSync(svgPath, 'utf8').replace('<svg ', `<svg width="${size}" height="${size}" `);
  await page.setContent(`<!doctype html><html><body style="margin:0;background:transparent">${src}</body></html>`);
  await page.screenshot({ path: out, omitBackground: true, clip: { x: 0, y: 0, width: size, height: size } });
  files.push(out);
}
for (const id of Object.keys(LOOK)) {
  const at = (k) => `${OUT}${id}/${id}${k}`;
  for (const size of [512, 1024, 2048]) for (const [k] of KINDS.filter(([k]) => k !== '-icon')) await png(at(`${k}.svg`), size, at(`${k}-${size}.png`));
  for (const size of [180, 192, 512]) await png(at('-icon.svg'), size, at(`-icon-${size}.png`));
}
// the cutting files: the emblem drawn for cutting, rendered large, traced by potrace into filled outlines, as SVG and
// PDF, 10 cm wide (they scale to any size)
const CUT = 4096, tmp = `${OUT}.cut/`;
let potrace = true;
try { execFileSync('potrace', ['--version']); } catch { potrace = false; console.log('potrace is not installed, so no cutting files were made.'); }
if (potrace) {
  mkdirSync(tmp, { recursive: true });
  for (const id of Object.keys(LOOK)) {
    writeFileSync(`${tmp}${id}.svg`, svg(id, { ink: '#000', paper: '#fff', cut: true }));
    await png(`${tmp}${id}.svg`, CUT, `${tmp}${id}.png`); files.pop();
    // to one bit, cropped to the drawing with a small margin
    execFileSync('python3', ['-c', `import sys
from PIL import Image
im = Image.open(sys.argv[1]).convert('L').point(lambda v: 0 if v < 128 else 255, '1')
x0, y0, x1, y1 = Image.eval(im.convert('L'), lambda v: 255 - v).getbbox()
m = 40
im.crop((x0 - m, y0 - m, x1 + m, y1 + m)).save(sys.argv[2])`, `${tmp}${id}.png`, `${tmp}${id}.pbm`]);
    const opts = ['-t', '6', '-a', '1', '-O', '0.2', '-u', '10', '-W', '10cm', `${tmp}${id}.pbm`];
    const out = `${OUT}${id}/${id}-cut`;
    execFileSync('potrace', ['-b', 'svg', '-o', `${out}.svg`, ...opts]);
    execFileSync('potrace', ['-b', 'pdf', '-o', `${out}.pdf`, ...opts]);
    // potrace's SVG, given a title
    writeFileSync(`${out}.svg`, readFileSync(`${out}.svg`, 'utf8').replace(/(<svg[^>]*>)/, `$1\n<title>Lumerian · ${LOOK[id].name} (for cutting)</title>`));
    files.push(`${out}.svg`, `${out}.pdf`);
  }
  rmSync(tmp, { recursive: true });
}
await browser.close();
// squeeze the PNGs losslessly, if Python with Pillow is at hand
try {
  execFileSync('python3', ['-c', 'import sys\nfrom PIL import Image\nfor f in sys.argv[1:]:\n  Image.open(f).save(f, "PNG", optimize=True)', ...files.filter((f) => f.endsWith('.png'))]);
} catch { console.log('Pillow is not installed, so the PNGs are left as Chromium wrote them.'); }
console.log(`Wrote ${files.length} files to brand/.`);
