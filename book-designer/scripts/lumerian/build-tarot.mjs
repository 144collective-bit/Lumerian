#!/usr/bin/env node
/**
 * Builds a book file of tarot spreads from cards captured with capture-card.mjs.
 *
 *   node scripts/lumerian/build-tarot.mjs major-04 [more slugs...] [--out out/lumerian-tarot.bookpack] [--no-intro]
 *
 * The book opens with the introduction (content/lumerian/intro/intro.json) unless --no-intro is given.
 *
 * Open the result in the designer (Open book file...) to edit it, or print it with
 *   npm run export -- out/lumerian-tarot.bookpack --only interior
 */
import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync } from 'node:fs';
import { resolve, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { zipSync, strToU8 } from 'fflate';
import { createServer } from 'vite';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const { values, positionals } = parseArgs({ allowPositionals: true, options: {
  out: { type: 'string', default: join(root, 'out/lumerian-tarot.bookpack') },
  content: { type: 'string', default: join(root, 'content/lumerian/tarot') },
  'no-intro': { type: 'boolean', default: false },
} });
const slugs = positionals.length ? positionals : ['major-04'];

/** Pixel size of a PNG or JPEG, from its header. */
function size(buf) {
  if (buf[0] === 0x89) return { w: buf.readUInt32BE(16), h: buf.readUInt32BE(20) };
  let i = 2;
  while (i < buf.length) {
    const marker = buf[i + 1], len = buf.readUInt16BE(i + 2);
    if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) return { w: buf.readUInt16BE(i + 7), h: buf.readUInt16BE(i + 5) };
    i += 2 + len;
  }
  throw new Error('Not a PNG or JPEG');
}

const vite = await createServer({ root, logLevel: 'error', server: { middlewareMode: true }, appType: 'custom' });
try {
  const { tarotSpreadBook } = await vite.ssrLoadModule('/src/lumerian/tarotSpread.ts');
  const files = {};
  const cards = slugs.map((slug) => {
    const dir = join(values.content, slug);
    if (!existsSync(join(dir, 'info.json'))) throw new Error(`${slug} has not been captured: node scripts/lumerian/capture-card.mjs ${slug}`);
    const info = JSON.parse(readFileSync(join(dir, 'info.json'), 'utf8'));
    const assets = {};
    const roles = ['scene', 'card', 'constellation', 'planet', 'dial', 'tree', 'sig-element', 'sig-sign', 'sig-mode', 'sig-sun', 'sig-moon', 'sig-mercury', 'sig-venus', 'sig-mars', 'sig-jupiter', 'sig-saturn', 'sig-uranus', 'sig-neptune', 'sig-pluto',
      ...['aries', 'taurus', 'gemini', 'cancer', 'leo', 'virgo', 'libra', 'scorpio', 'sagittarius', 'capricorn', 'aquarius', 'pisces'].map((z) => `sig-${z}`)];
    for (const role of roles) {
      // a sharper card picture made by sharpen-card.py takes the place of the app's own
      const names = role === 'card' ? ['card-hd', 'card'] : [role];
      const file = names.flatMap((n) => ['jpg', 'png'].map((e) => join(dir, `${n}.${e}`))).find(existsSync);
      if (!file) continue;
      const data = readFileSync(file), jpg = file.endsWith('.jpg');
      const id = `lum-${slug}-${role}`;
      const { w, h } = size(data);
      assets[role] = { id, name: `${info.title} · ${role}`, type: jpg ? 'image/jpeg' : 'image/png', w, h };
      files[`assets/${id}.${jpg ? 'jpg' : 'png'}`] = new Uint8Array(data);
    }
    // a feathered shade that sits under each card's title block (shared by every card)
    const shade = join(values.content, '..', 'shared', 'title-shade.png');
    if (existsSync(shade)) {
      const data = readFileSync(shade), { w, h } = size(data);
      assets.shade = { id: 'lum-title-shade', name: 'Title shade', type: 'image/png', w, h };
      files['assets/lum-title-shade.png'] = new Uint8Array(data);
    }
    // the numbered markers on the card and their key, written by hand from the app's guide
    const key = existsSync(join(dir, 'key.json')) ? JSON.parse(readFileSync(join(dir, 'key.json'), 'utf8')) : null;
    // corrections to the app's wording, applied by the book (the app is never changed)
    const edits = existsSync(join(dir, 'edits.json')) ? JSON.parse(readFileSync(join(dir, 'edits.json'), 'utf8')) : null;
    return { info, assets, key, edits };
  });
  // the introduction: its words, its two scenes and the sigils its tables use (all shared, none a card's own)
  let front = null;
  const introFile = join(values.content, '..', 'intro', 'intro.json'), shared = join(values.content, '..', 'shared');
  if (!values['no-intro'] && existsSync(introFile)) {
    const { introPages } = await vite.ssrLoadModule('/src/lumerian/tarotIntro.ts');
    const assets = {};
    const add = (role, file, id) => {
      const data = readFileSync(file), jpg = file.endsWith('.jpg'), { w, h } = size(data);
      assets[role] = { id, name: `Introduction · ${role}`, type: jpg ? 'image/jpeg' : 'image/png', w, h };
      files[`assets/${id}.${jpg ? 'jpg' : 'png'}`] = new Uint8Array(data);
    };
    for (const n of [1, 2]) add(`intro-scene-${n}`, join(shared, `intro-scene-${n}.jpg`), `lum-intro-scene-${n}`);
    add('shade', join(shared, 'title-shade.png'), 'lum-title-shade');
    for (const f of readdirSync(join(shared, 'intro')).filter((f) => f.endsWith('.png')).sort()) add(f.slice(0, -4), join(shared, 'intro', f), `lum-intro-${f.slice(0, -4)}`);
    // the trumps in a row on the introduction's second page: the cards' own pictures, already in the book
    slugs.forEach((slug, i) => { const m = /^major-(\d+)$/.exec(slug); if (m && cards[i].assets.card) assets[`card-${Number(m[1])}`] = cards[i].assets.card; });
    front = { pages: introPages(JSON.parse(readFileSync(introFile, 'utf8')), assets), assets };
  }
  const book = tarotSpreadBook(cards, {}, front);
  files['book.json'] = strToU8(JSON.stringify(book, null, 1));
  mkdirSync(dirname(values.out), { recursive: true });
  writeFileSync(values.out, zipSync(files, { level: 0 }));
  console.log(`${values.out}: ${book.pages.length} pages, ${Object.keys(book.assets).length} pictures`);
} finally {
  await vite.close();
}
