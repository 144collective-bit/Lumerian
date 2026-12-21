#!/usr/bin/env node
/**
 * Keeps the text you changed in the designer, so a rebuild never loses it.
 *
 *   node scripts/lumerian/keep-edits.mjs path/to/your-saved.bookpack [--dry-run] [--no-build]
 *   npm run tarot:keep -- path/to/your-saved.bookpack
 *
 * Save the book from the designer (Save book file), then give that file to this script. It compares every text
 * box with the build, stores the words you changed in content/lumerian/words.json, and builds the book again
 * with them in. Only words are kept: boxes you moved or restyled are laid out afresh.
 *
 * --dry-run shows what would be kept and writes nothing. --no-build keeps the words but does not rebuild.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { resolve, dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { unzipSync, strFromU8 } from 'fflate';
import { createServer } from 'vite';
import { capturedMajors, loadSource, readWords, wordsFile } from './tarot-source.mjs';

const here = dirname(fileURLToPath(import.meta.url)), root = resolve(here, '../..');
const { values, positionals } = parseArgs({ allowPositionals: true, options: {
  content: { type: 'string', default: join(root, 'content/lumerian/tarot') },
  words: { type: 'string' },
  out: { type: 'string', default: join(root, 'out/lumerian-tarot.bookpack') },
  'dry-run': { type: 'boolean', default: false },
  'no-build': { type: 'boolean', default: false },
} });
if (positionals.length !== 1) {
  console.error('Give the book file you saved from the designer:\n  npm run tarot:keep -- path/to/your-saved.bookpack');
  process.exit(1);
}

// the saved book: a .bookpack (a zip with book.json inside) or a bare book.json
const bytes = readFileSync(positionals[0]);
const zipped = bytes[0] === 0x50 && bytes[1] === 0x4b;
const json = zipped ? unzipSync(new Uint8Array(bytes), { filter: (f) => f.name === 'book.json' })['book.json'] : new Uint8Array(bytes);
if (!json) { console.error('This file has no book.json inside: it is not a book file from the designer.'); process.exit(1); }
const edited = JSON.parse(strFromU8(json));
if (!Array.isArray(edited.pages)) { console.error('This is not a book file from the designer.'); process.exit(1); }

// the cards in it, in its order, and whether it has the opening pages
const majors = capturedMajors(values.content);
const titles = new Map(majors.map((slug) => [JSON.parse(readFileSync(join(values.content, slug, 'info.json'), 'utf8')).title, slug]));
let slugs = edited.pages.map((p) => /^lum-(.+)-card$/.exec(p.id ?? '')?.[1] ?? titles.get(/^(.*) · card$/.exec(p.name ?? '')?.[1])).filter(Boolean);
if (!slugs.length) slugs = majors;
const intro = edited.pages.some((p) => /^lum-(intro-|credits|contents)/.test(p.id ?? '') || /^(Introduction ·|Contents$)/.test(p.name ?? ''));

const file = values.words ?? wordsFile(values.content);
const vite = await createServer({ root, logLevel: 'error', server: { middlewareMode: true }, appType: 'custom' });
let result;
try {
  const { keepWords, buildTarot } = await vite.ssrLoadModule('/src/lumerian/tarotWords.ts');
  const { source } = loadSource({ content: values.content, slugs, intro, pictures: false });
  result = keepWords(source, readWords(file), edited);
  result.warnings = buildTarot(source, result.words).warnings;
} finally {
  await vite.close();
}

const { words, kept, missed, warnings } = result;
if (!kept.length) console.log('Nothing new to keep: every text change in your file is already saved.');
else {
  console.log(`${kept.length} ${kept.length === 1 ? 'change' : 'changes'} read from your file:\n`);
  for (const k of kept) console.log(`  ${k.page}, “${k.box || k.was}”${k.how === 'box' ? ' (a label the layout writes: kept for this box only)' : ''}\n    was: ${k.was}\n    now: ${k.now}\n`);
}
for (const m of missed) console.log(`  not carried over: ${m}`);
for (const w of warnings) console.log(`  check: ${w}`);
if (values['dry-run']) { console.log('\nDry run: nothing was written.'); process.exit(0); }
if (kept.length) {
  writeFileSync(file, `${JSON.stringify(words, null, 2)}\n`);
  console.log(`Saved in ${relative(root, file)}.`);
}
if (!values['no-build'] && kept.length) {
  const made = spawnSync(process.execPath, [join(here, 'build-tarot.mjs'), ...slugs, '--out', values.out, '--content', values.content, '--words', file, ...(intro ? [] : ['--no-intro'])], { stdio: ['ignore', 'pipe', 'inherit'] });
  if (made.status !== 0) process.exit(made.status ?? 1);
  console.log(`\nThe book is built again with your words: ${relative(root, values.out)}\nOpen that file in the designer to carry on, and run Print check there: it measures every box.`);
}
