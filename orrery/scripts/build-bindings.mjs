// Prepares the bindings of the Library's 3D books (src/library/books3d.ts): for each book a cover and a spine, as a
// colour picture (<id>-cover.webp) and beside it a grey one twice as wide (<id>-cover-d.webp), whose left half is how
// high the surface stands and whose right half is where the gold is; and a small plain one of the back.
// Last, a picture of each finished book (<id>.webp) for the contents page.
//   node scripts/build-bindings.mjs [id ...] [--out dir] [--photo hall=/path/to/cover.jpg]
// Two are made from scans of the original cloth in the vault: The Witness of the Stars, with its gold redrawn sharp and
// a library's sticker taken off, and Isis Unveiled, whose front is plain, so its gold title is ours. The rest are
// leather, tooled with the designs in src/library/covers.ts. --photo prints a picture on a book's cover as it is.
import { createServer } from 'vite';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright');

const root = resolve(import.meta.dirname, '..'), vault = resolve(root, '../Books');
const args = process.argv.slice(2), opt = (k) => { const i = args.indexOf(k); return i < 0 ? null : args.splice(i, 2)[1]; };
const out = resolve(root, opt('--out') ?? 'public/library/bindings'), photo = opt('--photo')?.split('=');
const SCAN = {
  bullinger: 'The Witness of the Stars (E. W. Bullinger)/Source Material/Images/cover.jpg',
  isis1: 'Isis Unveiled (H. P. Blavatsky)/Source Material/Images/v2/bluecover.jpg',
};
SCAN.isis2 = SCAN.isis1;
const data = (f) => `data:image/${/png$/i.test(f) ? 'png' : 'jpeg'};base64,${readFileSync(f).toString('base64')}`;
const books = JSON.parse(readFileSync(resolve(root, 'public/library/index.json'), 'utf8')).books.map(({ chapters, ...b }) => b);

const server = await createServer({ root, server: { port: 5231 }, logLevel: 'error' }); await server.listen();
const browser = await chromium.launch(), page = await browser.newPage({ viewport: { width: 1000, height: 1640 } });
page.on('pageerror', (e) => console.error(e.message));
await page.goto('http://localhost:5231/library.html'); await page.waitForTimeout(2500);
await page.evaluate(async () => {
  const link = [...document.querySelectorAll('style,link[rel=stylesheet]')]; void link;
  document.body.innerHTML = ''; document.body.style.cssText = 'background:#000;margin:0';
  await Promise.all(['600 30px Cinzel', '700 30px Cinzel', '600 30px Inter'].map((f) => document.fonts.load(f)));
});
await page.addScriptTag({ path: resolve(import.meta.dirname, 'bindings-page.js') });
mkdirSync(out, { recursive: true });

for (const b of books.filter((b) => !args.length || args.includes(b.id))) {
  // the gold is drawn by the browser as white on black, with the page's own typefaces, and photographed
  const mask = async (part) => {
    const [w, h] = await page.evaluate(([b, part]) => window.stageGold(b, part), [b, part]);
    return `data:image/png;base64,${(await page.screenshot({ clip: { x: 0, y: 0, width: w, height: h } })).toString('base64')}`;
  };
  const isPhoto = photo?.[0] === b.id;
  const scan = isPhoto ? data(photo[1]) : SCAN[b.id] ? data(resolve(vault, SCAN[b.id])) : null;
  const files = await page.evaluate((x) => window.bake(x), { b, scan, isPhoto, cover: await mask('cover'), spine: await mask('spine') });
  for (const [name, url] of Object.entries(files)) { const buf = Buffer.from(url.split(',')[1], 'base64'); writeFileSync(resolve(out, `${b.id}-${name}.webp`), buf); console.log(b.id, name, `${(buf.length / 1024).toFixed(0)} KB`); }
}
// then each book as the shelf shows it, photographed for the contents page (<id>.webp); these read public/library/bindings
if (out === resolve(root, 'public/library/bindings')) {
  await page.reload(); await page.waitForTimeout(1500);
  const shots = await page.evaluate(async (ids) => {
    const { Books3D } = await import('/src/library/books3d.ts'), host = document.body.appendChild(document.createElement('div')), t = new Books3D(host);
    await t.bind(ids, ids.map(() => 1)); return ids.map((id, i) => [id, t.portrait(i)]);
  }, books.map((b) => b.id));
  for (const [id, url] of shots) { const buf = Buffer.from(url.split(',')[1], 'base64'); writeFileSync(resolve(out, `${id}.webp`), buf); console.log(id, 'portrait', `${(buf.length / 1024).toFixed(0)} KB`); }
}
await browser.close(); await server.close();
