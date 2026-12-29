#!/usr/bin/env node
/**
 * Finishes the build for a private page on claude.ai (`npm run build:page`): drops the old .woff copy of each
 * font (every browser that runs the designer reads .woff2) and the letters of other scripts (a page is published
 * at most 256 files at a time; text in Greek or Cyrillic falls back to the device's fonts there), describes the
 * page, and adds the sample book if scripts/lumerian/build-sample.py has made one in out/sample.
 */
import { cpSync, existsSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const page = resolve(import.meta.dirname, '../out/page'), assets = join(page, 'assets');
const OTHER = /-(cyrillic|cyrillic-ext|greek|greek-ext|vietnamese|hebrew|math|symbols)-\d/;
for (const f of readdirSync(assets)) {
  const at = join(assets, f);
  if (f.endsWith('.woff') || (f.endsWith('.woff2') && OTHER.test(f))) rmSync(at);
  else if (f.endsWith('.css'))
    writeFileSync(
      at,
      readFileSync(at, 'utf8')
        .replace(/@font-face\s*\{[^}]*\}/g, (face) => (OTHER.test(face) ? '' : face))
        .replace(/,\s*url\([^)]*\.woff\)\s*format\(["']?woff["']?\)/g, ''),
    );
}
// short names, since a publish lists every file
const fonts = readdirSync(assets).filter((f) => f.endsWith('.woff2')).sort();
const short = new Map(fonts.map((f, i) => [f, `f${i}.woff2`]));
for (const [f, name] of short) renameSync(join(assets, f), join(assets, name));
for (const f of readdirSync(assets).filter((n) => n.endsWith('.css'))) {
  const at = join(assets, f);
  writeFileSync(at, readFileSync(at, 'utf8').replace(/[^/("']+\.woff2/g, (n) => short.get(n) ?? n));
}
const about = 'A book designer that runs in the browser: open or start an illustrated book, edit its pages, text, pictures and cover, find and replace words, check the spelling, compare it with an earlier version, read it as it will be printed, check it for print, and save the book file, a proof PDF, pictures of its pages or its words as a Word file. Opens with a short tarot sample to try.';
const html = join(page, 'index.html');
writeFileSync(html, readFileSync(html, 'utf8').replace('</title>', `</title>\n    <meta name="claude:search" content="${about}" />`));
const sample = resolve(page, '../sample');
if (existsSync(join(sample, 'book.json'))) cpSync(sample, join(page, 'sample'), { recursive: true });
else console.warn('! No sample book: run scripts/lumerian/build-sample.py first to include one.');
const css = readdirSync(assets).filter((f) => f.endsWith('.css')).map((f) => readFileSync(join(assets, f), 'utf8')).join('');
for (const [, url] of css.matchAll(/url\(["']?(?!data:|#)([^"')]+)/g)) if (!existsSync(join(assets, url))) throw new Error(`the styles name ${url}, which is not there`);
console.log(`✓ ${page}: ${readdirSync(page, { recursive: true, withFileTypes: true }).filter((f) => f.isFile()).length} files`);
