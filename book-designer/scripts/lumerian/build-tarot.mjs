#!/usr/bin/env node
/**
 * Builds a book file of tarot spreads from cards captured with capture-card.mjs.
 *
 *   node scripts/lumerian/build-tarot.mjs [major-04 more slugs...] [--out out/lumerian-tarot.bookpack] [--no-intro] [--no-words]
 *   npm run tarot
 *
 * With no card named, the book is every captured card: the trumps in order, then Wands, Cups, Swords and
 * Pentacles. It opens with the credits, the contents and
 * the introduction (content/lumerian/intro/), and carries page numbers, unless --no-intro is given: then it is
 * the title page and the cards' spreads alone.
 *
 * Text you changed in the designer and kept with keep-edits.mjs (content/lumerian/words.json) is put back in,
 * unless --no-words is given.
 *
 * Open the result in the designer (Open book file...) to edit it, or print it with
 *   npm run export -- out/lumerian-tarot.bookpack --only interior
 */
import { writeFileSync, mkdirSync } from 'node:fs';
import { resolve, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { zipSync, strToU8 } from 'fflate';
import { createServer } from 'vite';
import { capturedCards, loadSource, readWords, wordsFile } from './tarot-source.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const { values, positionals } = parseArgs({ allowPositionals: true, options: {
  out: { type: 'string', default: join(root, 'out/lumerian-tarot.bookpack') },
  content: { type: 'string', default: join(root, 'content/lumerian/tarot') },
  words: { type: 'string' },
  'no-intro': { type: 'boolean', default: false },
  'no-words': { type: 'boolean', default: false },
} });
const slugs = positionals.length ? positionals : capturedCards(values.content);

const vite = await createServer({ root, logLevel: 'error', server: { middlewareMode: true }, appType: 'custom' });
try {
  const { buildTarot } = await vite.ssrLoadModule('/src/lumerian/tarotWords.ts');
  const { source, files } = loadSource({ content: values.content, slugs, intro: !values['no-intro'] });
  const words = values['no-words'] ? {} : readWords(values.words ?? wordsFile(values.content));
  const { book, notes, warnings } = buildTarot(source, words);
  // each card is captured with every sigil; the book file keeps only the pictures its pages and cover show
  const used = new Set(JSON.stringify([book.pages, book.cover]).match(/"assetId":\s*"[^"]+"/g)?.map((m) => m.split('"')[3]) ?? []);
  for (const id of Object.keys(book.assets)) if (!used.has(id)) delete book.assets[id];
  for (const f of Object.keys(files)) if (!used.has(f.slice('assets/'.length).replace(/\.(jpg|png)$/, ''))) delete files[f];
  files['book.json'] = strToU8(JSON.stringify(book, null, 1));
  mkdirSync(dirname(values.out), { recursive: true });
  writeFileSync(values.out, zipSync(files, { level: 0 }));
  console.log(`${values.out}: ${book.pages.length} pages, ${Object.keys(book.assets).length} pictures`);
  const mine = [...Object.values(words.cards ?? {}), words.intro ?? [], words.front ?? [], words.boxes ?? []].reduce((a, q) => a + q.length, 0);
  if (mine) console.log(`Your words: ${mine} ${mine === 1 ? 'change' : 'changes'} put back in.`);
  for (const n of notes) console.log(`  note: ${n}`);
  for (const w of warnings) console.log(`  check: ${w}`);
} finally {
  await vite.close();
}
