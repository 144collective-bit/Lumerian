#!/usr/bin/env node
/**
 * Print-ready PDF exporter.
 *
 *   npm run export -- BOOK.bookpack [--out DIR] [--only interior|cover] [--cmyk [--keep-fonts]] [--marks]
 *
 * BOOK is a book file saved from the editor (Export → Save book file), or a
 * book's JSON. Renders the same print view the editor uses, in headless
 * Chromium, then:
 *  - sets each page's TrimBox and BleedBox so the printer's software sees the bleed;
 *  - --cmyk   converts colour to CMYK and turns text into outlines (needs Ghostscript `gs`);
 *    with --keep-fonts the fonts stay embedded (subset) instead, which keeps text-heavy books small;
 *  - --marks  adds crop marks outside the bleed.
 */
import { spawn, spawnSync } from 'node:child_process';
import { availableParallelism } from 'node:os';
import { mkdirSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { resolve, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { unzipSync, strFromU8 } from 'fflate';
import { createServer } from 'vite';
import { chromium } from 'playwright';
import { PDFDocument, cmyk } from 'pdf-lib';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const PT_PER_MM = 72 / 25.4;

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    out: { type: 'string', default: 'out' },
    only: { type: 'string' },
    cmyk: { type: 'boolean', default: false },
    'keep-fonts': { type: 'boolean', default: false },
    marks: { type: 'boolean', default: false },
  },
});

if (!positionals[0]) {
  console.error('Usage: npm run export -- BOOK.bookpack [--only interior|cover] [--cmyk [--keep-fonts]] [--marks] [--out DIR]\nSave the book file from the editor: Export → Save book file.');
  process.exit(1);
}

/** The book and its images, from a .bookpack zip or a JSON file. */
function readBook(path) {
  const bytes = readFileSync(path);
  const assets = new Map();
  if (bytes[0] === 0x50 && bytes[1] === 0x4b) {
    const files = unzipSync(new Uint8Array(bytes));
    if (!files['book.json']) throw new Error(`${path} has no book.json inside.`);
    const book = JSON.parse(strFromU8(files['book.json']));
    for (const [name, data] of Object.entries(files)) {
      const m = name.match(/^assets\/([^.]+)\./);
      if (m) assets.set(m[1], { data: Buffer.from(data), type: book.assets?.[m[1]]?.type ?? 'application/octet-stream' });
    }
    return { book, assets };
  }
  return { book: JSON.parse(bytes.toString('utf8')), assets };
}

const { book: project, assets } = readBook(resolve(positionals[0]));
const missing = Object.keys(project.assets ?? {}).filter((id) => !assets.has(id));
if (missing.length && project.version === 2) console.warn(`! ${missing.length} picture(s) are not in this file and will print empty. Save a .bookpack from the editor to include them.`);
const outDir = resolve(values.out);
const modes = values.only ? [values.only] : ['interior', 'cover'];
for (const m of modes) if (m !== 'interior' && m !== 'cover') throw new Error(`--only must be interior or cover, not ${m}`);

if (values.cmyk && spawnSync('gs', ['--version']).status !== 0) {
  console.error('--cmyk needs Ghostscript. Install it (e.g. `brew install ghostscript` or `apt-get install ghostscript`) and try again.');
  process.exit(1);
}

mkdirSync(outDir, { recursive: true });
const vol = project?.meta?.volume?.of > 1 ? `-vol-${project.meta.volume.n}` : '';
const baseName = `${project?.meta?.title ?? 'book'}${vol}`.replace(/[^\w-]+/g, '-').replace(/^-|-$/g, '').toLowerCase() || 'book';

const server = await createServer({ root, configFile: join(root, 'vite.config.ts'), logLevel: 'error', server: { port: 0 } });
await server.listen();
const base = server.resolvedUrls.local[0];
const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});

try {
  for (const mode of modes) {
    const page = await browser.newPage();
    page.on('pageerror', (e) => console.error(`[${mode}] ${e.message}`));
    await page.addInitScript((p) => {
      window.__BOOK__ = p;
      window.__ASSET_BASE__ = '/__asset/';
    }, project);
    await page.route('**/__asset/*', (route) => {
      const id = decodeURIComponent(new URL(route.request().url()).pathname.split('/').pop());
      const a = assets.get(id);
      return a ? route.fulfill({ body: a.data, contentType: a.type }) : route.fulfill({ status: 404, body: 'missing' });
    });
    await page.goto(`${base}print.html?mode=${mode}`);
    await page.waitForFunction(() => window.__BOOK_STATUS__, null, { timeout: 180_000 });
    const status = await page.evaluate(() => window.__BOOK_STATUS__);
    if (status.error) throw new Error(`${mode}: ${status.error}`);

    let pdf = await page.pdf({ preferCSSPageSize: true, printBackground: true });
    await page.close();

    if (values.cmyk) pdf = await toCmyk(pdf, join(outDir, `.${mode}-rgb.pdf`), !values['keep-fonts'], mode === 'interior' ? status.pages : 1);
    pdf = await finish(pdf, { trimMm: status.trimMm, marks: values.marks, title: `${project?.meta?.title ?? 'Book'} — ${mode}` });

    const file = join(outDir, `${baseName}-${mode}${values.cmyk ? '-cmyk' : ''}.pdf`);
    writeFileSync(file, pdf);
    const extra = mode === 'interior' ? `, ${status.pages} pages, gutter ${status.margins.inside} mm` : status.spineMm ? `, spine ${status.spineMm} mm (${status.spineFrom})` : '';
    console.log(`✓ ${file}${extra}`);
    if (values.cmyk && !values['keep-fonts'] && pdf.length > 100e6)
      console.warn(`  ! Outlined text made this file ${Math.round(pdf.length / 1e6)} MB. For a text-heavy book add --keep-fonts: the fonts stay embedded and the file stays small.`);
    if (status.gutterShort) console.warn(`  ! At ${status.pages} pages the printer asks for a ${status.gutterShort} mm gutter. Use a smaller text size or a larger page, or split the book.`);
  }
} finally {
  await browser.close();
  await server.close();
}

/**
 * Convert to CMYK with Ghostscript, outlining every glyph unless fonts are kept (embedded, subset).
 *
 * A book of pictures takes Ghostscript about ten seconds a page, so a long one is converted in parts, one for
 * each processor, and the parts are joined again. A part begins on a left page, so two facing pages that share a
 * picture stay in one part and the picture is stored once. Pictures are kept as JPEG at Ghostscript's prepress
 * quality: left to choose, it stores soft pictures without loss and the file doubles in size.
 */
async function toCmyk(pdf, tmp, outline, pages) {
  writeFileSync(tmp, pdf);
  const jobs = Math.max(1, Math.min(availableParallelism(), Math.ceil(pages / 8)));
  const size = Math.ceil(pages / jobs / 2) * 2;
  const ranges = [];
  if (jobs === 1) ranges.push(null);
  else for (let a = 1; a <= pages; a = ranges.at(-1)[1] + 1) {
    const b = Math.min(pages, a === 1 ? size - 1 : a + size - 1);
    // a few pages left over go with the last part
    ranges.push([a, pages - b < size / 2 ? pages : b]);
  }
  const partFile = (n) => tmp.replace(/-rgb\.pdf$/, `-cmyk-${n}.pdf`);
  try {
    await Promise.all(ranges.map((r, n) => new Promise((done, fail) => {
      const gs = spawn('gs', [
        '-dBATCH', '-dNOPAUSE', '-dSAFER', '-dQUIET',
        '-sDEVICE=pdfwrite',
        '-dPDFSETTINGS=/prepress',
        '-dCompatibilityLevel=1.4',
        '-sColorConversionStrategy=CMYK',
        '-sProcessColorModel=DeviceCMYK',
        '-dAutoFilterColorImages=false', '-dColorImageFilter=/DCTEncode',
        ...(outline ? ['-dNoOutputFonts'] : []),
        ...(r ? [`-dFirstPage=${r[0]}`, `-dLastPage=${r[1]}`] : []),
        `-sOutputFile=${partFile(n)}`,
        tmp,
      ]);
      let said = '';
      gs.stdout.on('data', (d) => { said += d; });
      gs.stderr.on('data', (d) => { said += d; });
      gs.on('error', fail);
      gs.on('close', (code) => {
        if (code !== 0) return fail(new Error(`Ghostscript failed:\n${said}`));
        if (r) console.log(`  CMYK: pages ${r[0]} to ${r[1]} done`);
        done();
      });
    })));
    if (ranges.length === 1) return readFileSync(partFile(0));
    const whole = await PDFDocument.create();
    for (let n = 0; n < ranges.length; n++) {
      const part = await PDFDocument.load(readFileSync(partFile(n)));
      for (const page of await whole.copyPages(part, part.getPageIndices())) whole.addPage(page);
    }
    return Buffer.from(await whole.save());
  } finally {
    rmSync(tmp, { force: true });
    ranges.forEach((_, n) => rmSync(partFile(n), { force: true }));
  }
}

/**
 * Set TrimBox/BleedBox and, if asked, add crop marks around the bleed.
 * Chromium rounds page sizes to whole CSS pixels (up to ~0.1 mm out), so the
 * trim box is placed at its exact size, centred on the page.
 */
async function finish(bytes, { trimMm, marks, title }) {
  const src = await PDFDocument.load(bytes);
  const trimW = trimMm.w * PT_PER_MM;
  const trimH = trimMm.h * PT_PER_MM;
  let doc = src;

  if (marks) {
    // Marks start 3 mm outside the bleed and run 5 mm, so the sheet grows by 8 mm a side.
    const offset = 3 * PT_PER_MM;
    const length = 5 * PT_PER_MM;
    const slug = offset + length;
    doc = await PDFDocument.create();
    const embedded = await doc.embedPages(src.getPages());
    for (const ep of embedded) {
      const page = doc.addPage([ep.width + 2 * slug, ep.height + 2 * slug]);
      page.drawPage(ep, { x: slug, y: slug });
      const reg = cmyk(1, 1, 1, 1);
      const bx = (ep.width - trimW) / 2;
      const by = (ep.height - trimH) / 2;
      const t = { x0: slug + bx, y0: slug + by, x1: slug + bx + trimW, y1: slug + by + trimH };
      const line = (a, b) => page.drawLine({ start: a, end: b, thickness: 0.25, color: reg });
      for (const x of [t.x0, t.x1]) {
        line({ x, y: 0 }, { x, y: length });
        line({ x, y: page.getHeight() - length }, { x, y: page.getHeight() });
      }
      for (const y of [t.y0, t.y1]) {
        line({ x: 0, y }, { x: length, y });
        line({ x: page.getWidth() - length, y }, { x: page.getWidth(), y });
      }
    }
  }

  const slug = marks ? 8 * PT_PER_MM : 0;
  for (const page of doc.getPages()) {
    const { width, height } = page.getSize();
    page.setBleedBox(slug, slug, width - 2 * slug, height - 2 * slug);
    page.setTrimBox((width - trimW) / 2, (height - trimH) / 2, trimW, trimH);
  }
  doc.setTitle(title);
  doc.setCreator('Lumerian Book Designer');
  return Buffer.from(await doc.save());
}
