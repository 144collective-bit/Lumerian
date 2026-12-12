// Builds public/library/: the books on the Library shelf, as one contents file, one file per chapter
// and a search index. Run from the orrery folder: npm run library (then the images step converts the plates).
import { readdirSync, readFileSync, writeFileSync, mkdirSync, existsSync, rmSync } from 'node:fs';
import { join, basename } from 'node:path';

const VAULT = join(import.meta.dirname, '..', '..');
const OUT = join(import.meta.dirname, '..', 'public', 'library');
if (!existsSync(join(VAULT, 'Books'))) { console.log('vault not found, skipping'); process.exit(0); }

const BOOKS = [
  { id: 'hall', dir: 'Books/The Secret Teachings of All Ages (Manly P. Hall)', text: 'Text', title: 'The Secret Teachings of All Ages', short: 'Hall', author: 'Manly P. Hall', year: 1928,
    words: ['ΣΟΦΙΑ', 'סוד'], ruler: 'page', skip: /^(Front Matter|Table of Contents)\.md$/ },
  { id: 'bullinger', dir: 'Books/The Witness of the Stars (E. W. Bullinger)', text: 'Text', title: 'The Witness of the Stars', short: 'Bullinger', author: 'E. W. Bullinger', year: 1893,
    words: ['ΑΣΤΡΑ', 'מזלות'], ruler: 'page', skip: /^(00|01|22|23) / },
  { id: 'isis1', dir: 'Books/Isis Unveiled (H. P. Blavatsky)', text: 'Volume 1 Science/Text', title: 'Isis Unveiled', volume: 'Volume I · Science', short: 'Isis I', author: 'H. P. Blavatsky', year: 1877,
    words: ['ΓΝΩΣΙΣ', 'ספר'], ruler: 'page', keep: /^\d\d (Preface|Before the Veil|Chapter)/ },
  { id: 'isis2', dir: 'Books/Isis Unveiled (H. P. Blavatsky)', text: 'Volume 2 Theology/Text', title: 'Isis Unveiled', volume: 'Volume II · Theology', short: 'Isis II', author: 'H. P. Blavatsky', year: 1877,
    words: ['ΘΕΟΣ', 'אמת'], ruler: 'page', keep: /^\d\d (Preface|Chapter)/ },
];
// The King James Bible stands as two volumes. Each of its books (Genesis, Ruth…) is one entry in a volume's
// contents, its chapters as headings inside and each verse a numbered line. Built by bible() below.
const KJV = 'Books/King James Bible (Project Gutenberg 10)';
const TESTAMENTS = [
  { id: 'kjv1', title: 'The Holy Bible', volume: 'Volume I · Old Testament', short: 'Old Testament', author: 'King James Version', year: 1611, words: ['ΛΟΓΟΣ', 'תורה'], parts: 'books', from: 1, to: 39 },
  { id: 'kjv2', title: 'The Holy Bible', volume: 'Volume II · New Testament', short: 'New Testament', author: 'King James Version', year: 1611, words: ['ΛΟΓΟΣ', 'ברית'], parts: 'books', from: 40, to: 66 },
];

const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI', 'XVII', 'XVIII', 'XIX', 'XX'];
const toRoman = (n) => { const v = [[50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']]; let s = ''; for (const [k, r] of v) while (n >= k) { s += r; n -= k; } return s; };
const GLYPH = { VIRGO: '♍', LIBRA: '♎', SCORPIO: '♏', SAGITTARIUS: '♐', CAPRICORNUS: '♑', AQUARIUS: '♒', PISCES: '♓', ARIES: '♈', TAURUS: '♉', GEMINI: '♊', CANCER: '♋', LEO: '♌' };
const slug = (s) => s.toLowerCase().normalize('NFKD').replace(/[^\w\s-]/g, '').trim().replace(/[\s_]+/g, '-').replace(/-+/g, '-');
const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const front = (text) => Object.fromEntries([...(text.match(/^---\n([\s\S]*?)\n---/)?.[1] ?? '').matchAll(/^(\w+):\s*"?(.*?)"?\s*$/gm)].map((m) => [m[1], m[2]]));
const titleCase = (s) => s.toLowerCase().replace(/(^|[\s(“-])([a-z])/g, (m, a, b) => a + b.toUpperCase()).replace(/\b(Of|And|The|In|To|A|As|Its|For|Or|On)\b(?!$)/g, (w, _x, i) => i === 0 ? w : w.toLowerCase());
const fixTitle = (s) => s.replace(/Godsof/, 'Gods of').replace(/Virginof/, 'Virgin of').replace(/,(?=\S)/g, ', ').replace(/^PREFACE$/, 'Preface').replace(/a factor in/, 'a Factor in')
  .replace(/^The Elements Elementals and Elementaries$/, 'The Elements, Elementals, and Elementaries').replace(/^The Church Where Is It$/, 'The Church: Where Is It?')
  .replace(/^India the Cradle/, 'India, the Cradle').replace(/^The Ether or Astral/, 'The Ether, or Astral')
  .replace(/Thoth Hermes/, 'Thoth Hermes').replace(/ Part One$/, ', Part I').replace(/ Part Two$/, ', Part II').replace(/ Part Three$/, ', Part III');

/** Markdown inline marks to the small set of tags the reader draws: i, b, sup. */
function inline(raw, fnPrefix) {
  let s = raw;
  const notes = [];
  // Obsidian footnote callouts: ![[…Footnotes#^…Footnote_113|[113]]]
  s = s.replace(/!?\[\[[^\]|]*Footnote_(\w+)\|\[[^\]]*\]\]\]/g, (_m, n) => { notes.push(n); return `\u0001${n}\u0002`; });
  s = s.replace(/!?\[\[[^\]|]*\|([^\]]*)\]\]/g, '$1').replace(/!?\[\[([^\]]*)\]\]/g, (_m, p) => basename(p).replace(/\.md$/, ''));
  s = esc(s);
  s = s.replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/(^|[^\w*])\*(?!\s)(.+?)\*(?!\w)/g, '$1<i>$2</i>').replace(/(^|\W)_(?!\s)(.+?)_(?!\w)/g, '$1<i>$2</i>');
  s = s.replace(/\u0001(\w+)\u0002/g, (_m, n) => `<sup data-fn="${n}">${n}</sup>`);
  return { html: s.replace(/\s+/g, ' ').trim(), notes };
}
const plain = (html) => html.replace(/<sup[^>]*>.*?<\/sup>/g, '').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"');
const ends = (t) => /[.!?:;”"’')\]—]\s*$/.test(plain(t));
const joinLines = (lines) => lines.map((l) => l.trim()).filter(Boolean).reduce((acc, l) => {
  if (!acc) return l;
  if (/[a-z]-$/.test(acc) && /^[a-z]/.test(l)) return acc.slice(0, -1) + l; // re-join a word split at the line end
  return acc + ' ' + l;
}, '');

const images = new Map(); // vault path → served path
function image(vaultPath, book) {
  const name = slug(basename(vaultPath).replace(/\.\w+$/, '')) + '.webp';
  const served = `library/img/${book.id.replace(/\d$/, '')}/${name}`;
  images.set(vaultPath, served);
  return served;
}

/** One chapter's source text as blocks: h (heading), p (paragraph), c (caption), q (quotation), img. */
function blocksFromMarkdown(body, book) {
  const blocks = [];
  let page = null, pendingPage = null;
  const paras = body.split(/\n\s*\n/);
  for (let chunk of paras) {
    chunk = chunk.replace(/^\s*\^[\w-]+\s*$/gm, (m) => { const pg = m.match(/Page_(\w+)/); if (pg && /^\d+$/.test(pg[1])) pendingPage = +pg[1]; return ''; }).trim();
    // Gutenberg page markers, "[pg 055]", on a line of their own or inside a paragraph
    chunk = chunk.replace(/\[pg (\d+)\]/gi, (_m, n) => { pendingPage ??= +n; return ''; }).trim();
    if (!chunk) continue;
    if (/^>\s*\[!/.test(chunk)) continue; // vault callouts are the editors' notes, not the book
    if (/^\|/.test(chunk)) continue;      // vault tables
    const img = chunk.match(/^!?\[\[([^\]|]+\.(?:png|jpe?g|gif))(?:\|[^\]]*)?\]\]$/i);
    if (img) { blocks.push({ t: 'img', src: image(img[1], book) }); continue; }
    const h = chunk.match(/^#{2,4}\s+(.+)$/);
    if (h) { blocks.push({ t: 'h', x: inline(h[1], '').html }); continue; }
    const quote = /^>/.test(chunk);
    const { html, notes } = inline(joinLines(chunk.split('\n').map((l) => l.replace(/^>\s?/, ''))), '');
    if (!html) continue;
    const b = { t: quote ? 'q' : 'p', x: html };
    if (notes.length) b.n = notes;
    if (pendingPage !== null) { b.pg = pendingPage; page = pendingPage; pendingPage = null; }
    blocks.push(b);
  }
  return blocks;
}

/** Hall's chapters are page-by-page PDF text: reflow each page's lines into paragraphs. */
function blocksFromPdf(text, book, title) {
  const blocks = [];
  const pages = text.split(/^## PDF page /m).slice(1);
  let first = true;
  for (const pageText of pages) {
    const head = pageText.match(/^(\d+)(?: \(printed footer (\d+)\))?/);
    const pg = head?.[2] ? +head[2] : head ? +head[1] - 1 : null;
    const fence = pageText.match(/```text\n([\s\S]*?)```/)?.[1] ?? '';
    let lines = fence.split('\n');
    while (lines.length && !lines[0].trim()) lines.shift();
    while (lines.length && !lines.at(-1).trim()) lines.pop();
    if (lines.length && /^\s*(THE SECRET TEACHINGS OF ALL AGES|Manly Palmer Hall)\s*$/i.test(lines[0])) lines.shift();
    if (lines.length && /^\s*\d{1,3}\s*$/.test(lines.at(-1))) lines.pop();
    const chunks = lines.join('\n').split(/\n\s*\n/).map((c) => c.split('\n'));
    let pageFirst = true;
    for (let ls of chunks) {
      ls = ls.filter((l) => l.trim());
      if (!ls.length) continue;
      if (first && pageFirst && ls.length <= 3 && slug(ls.join(' ')).replace(/-/g, '') === slug(title).replace(/-/g, '')) { continue; }
      if (ls.length > 1 && /^\s*[A-Z]\s*$/.test(ls[0])) ls = [ls[0].trim() + ls[1].trim(), ...ls.slice(2)]; // drop capital split from its word
      const raw = joinLines(ls);
      if (/^\d+$/.test(raw)) continue;
      const { html } = inline(raw, '');
      const letters = raw.replace(/[^A-Za-z]/g, '');
      const caps = letters && letters.replace(/[^A-Z]/g, '').length / letters.length > 0.8;
      const caption = (raw.length < 90 && (caps || /^(From |After |Courtesy )/.test(raw))) || (raw.length < 160 && /^[A-Z][A-Z ,.'’&-]{6,}\.\s+(From|After|Courtesy)\b/.test(raw));
      const prev = blocks.at(-1);
      // a paragraph that runs over the page break continues the one before
      if (pageFirst && prev?.t === 'p' && !ends(prev.x) && /^[a-z(“"‘]/.test(raw)) { prev.x += ' ' + html; pageFirst = false; continue; }
      const b = { t: caption ? 'c' : 'p', x: html };
      if (pageFirst && pg) b.pg = pg;
      blocks.push(b);
      pageFirst = false;
    }
    for (const m of pageText.matchAll(/!\[\[([^\]|]+\.(?:png|jpe?g))(?:\|[^\]]*)?\]\]/gi)) blocks.push({ t: 'img', src: image(m[1], book) });
    first = false;
  }
  return blocks;
}

/** Paragraphs split by a page anchor or a stray blank line are joined again. */
function mend(blocks) {
  const out = [];
  for (const b of blocks) {
    const prev = out.at(-1);
    if (b.t === 'p' && prev?.t === 'p' && !ends(prev.x) && /^[a-z]/.test(plain(b.x))) {
      prev.x += ' ' + b.x;
      if (b.n) prev.n = [...(prev.n ?? []), ...b.n];
      if (b.pg && !prev.pg2) prev.pg2 = b.pg; // the page turns inside this paragraph
      continue;
    }
    out.push(b);
  }
  // captions under plates: "Plate 9: SCORPIO (the Scorpion)"
  for (let i = 1; i < out.length; i++) if (out[i - 1].t === 'img' && out[i].t === 'p' && plain(out[i].x).length < 140 && /^(Plate|Fig\.?|Figure)\b/i.test(plain(out[i].x))) out[i].t = 'c';
  return out;
}

function footnotes(book) {
  const map = new Map();
  const dir = join(VAULT, book.dir, book.text);
  const file = readdirSync(dir).find((f) => /Footnotes\.md$/.test(f));
  if (!file) return map;
  const text = readFileSync(join(dir, file), 'utf8');
  for (const m of text.matchAll(/\^[\w-]*Footnote_(\w+)\s*\n+\s*\[\w+\]\s*([\s\S]*?)(?=\n\s*\^|\n## |$)/g)) map.set(m[1], inline(joinLines(m[2].split('\n')), '').html);
  return map;
}

rmSync(join(OUT, 'text'), { recursive: true, force: true });
mkdirSync(join(OUT, 'text'), { recursive: true });
const index = { built: new Date().toISOString().slice(0, 10), books: [] };
const search = { c: [], p: [] };

for (const book of BOOKS) {
  const dir = join(VAULT, book.dir, book.text);
  const notes = footnotes(book);
  let files = readdirSync(dir).filter((f) => f.endsWith('.md') && (book.keep ? book.keep.test(f) : !book.skip.test(f)));
  const units = files.map((f) => { const text = readFileSync(join(dir, f), 'utf8'); return { f, text, meta: front(text) }; });
  if (book.id === 'hall') units.sort((a, b) => +a.meta.pdf_page_start - +b.meta.pdf_page_start);
  mkdirSync(join(OUT, 'text', book.id), { recursive: true });
  const chapters = [];
  let chapterNo = 0;
  for (const u of units) {
    const name = u.f.replace(/\.md$/, '').replace(/^\d\d /, '');
    let title = fixTitle(name), sub = '';
    const ch = title.match(/^Chapter ([IVXL]+)\.? (.+)$/i);
    if (ch) { sub = `Chapter ${ch[1].toUpperCase()}`; title = ch[2]; }
    title = fixTitle(title);
    const sign = title.match(/^The Sign (\w+)$/);
    if (sign) title = titleCase(sign[1]);
    const part = title.match(/^The (First|Second|Third) Book (.+)$/);
    if (part) { sub = `The ${part[1]} Book`; title = part[2]; }
    if (book.id === 'hall') {
      const kind = u.meta.unit_kind;
      if (kind === 'chapter' && !/About the Author|Conclusion/.test(title)) { chapterNo++; sub = `Chapter ${toRoman(chapterNo)}`; }
    }
    title = title.replace(/\bLibra\b/, 'Libra').replace(/^Note on the Sign LIBRA$/, 'Note on the Sign Libra');
    if (/^Appendix /.test(title)) { sub = 'Appendix'; title = title.replace(/^Appendix /, '').replace('LIBRA', 'Libra'); }

    const body = u.text.replace(/^---[\s\S]*?\n---\n/, '');
    let blocks = book.id === 'hall' ? blocksFromPdf(body, book, name) : blocksFromMarkdown(body.slice(Math.max(0, body.search(/^\^[\w-]+\s*$/m))), book);
    blocks = mend(blocks);
    // drop a first heading that only repeats the chapter's title, and the text line that repeats it again
    const same = (x) => slug(plain(x)).replace(/-|chapter|the-sign|\b[ivxl]+\b/g, '').replace(/[^a-z]/g, '');
    while (blocks.length && (blocks[0].t === 'h' || blocks[0].t === 'p') && plain(blocks[0].x).length < 80 && (same(blocks[0].x) === same(title) || same(blocks[0].x) === same(sub + title) || same(blocks[0].x) === '' || same(title).includes(same(blocks[0].x)))) blocks.shift();
    // the first word is set in capitals after the drop capital: "IS the transmutation" → "Is the transmutation"
    const lead = blocks.find((b) => b.t === 'p');
    if (lead) lead.x = lead.x.replace(/^([“"‘]?)([A-Z])([A-Z]+)(?=[\s,;:.])/, (_m, q, a, b) => q + a + b.toLowerCase());
    const used = [...new Set(blocks.flatMap((b) => b.n ?? []))];
    const chNotes = used.filter((n) => notes.has(n)).map((n) => ({ n, x: notes.get(n) }));
    const words = blocks.reduce((s, b) => s + (b.t === 'img' ? 0 : plain(b.x).split(/\s+/).length), 0);
    if (words < 30 && !blocks.some((b) => b.t === 'img')) continue;
    const id = slug(name).slice(0, 60);
    const pages = blocks.map((b) => b.pg).filter(Boolean);
    const plate = blocks.find((b) => b.t === 'img')?.src ?? null;
    const c = { id, title, sub, words, plate };
    if (book.ruler === 'page') { c.at = pages[0] ?? (u.meta.pdf_page_start ? +u.meta.pdf_page_start - 1 : null); c.to = pages.at(-1) ?? c.at; }
    if (sign) c.glyph = GLYPH[sign[1].toUpperCase()];
    chapters.push(c);
    writeFileSync(join(OUT, 'text', book.id, id + '.json'), JSON.stringify({ blocks, notes: chNotes }));
    const ci = search.c.push([book.id, id]) - 1;
    blocks.forEach((b, i) => { if (b.t !== 'img') search.p.push([ci, i, plain(b.x)]); });
  }
  // a chapter with no page of its own sits where the one before it ended
  chapters.forEach((c, i) => { if (book.ruler === 'page' && c.at == null) c.at = c.to = chapters[i - 1]?.to ?? 1; });
  if (book.ruler === 'index') chapters.forEach((c, i) => { c.at = i; c.to = i; });
  const cover = ['cover.jpg', 'frontis.jpg'].map((f) => join(book.dir, 'Source Material', 'Images', book.id === 'isis1' ? 'v1' : book.id === 'isis2' ? 'v2' : '', f)).find((p) => existsSync(join(VAULT, p)));
  const { dir: _d, text: _t, skip: _s, keep: _k, ...meta } = book;
  index.books.push({ ...meta, cover: cover ? image(cover, book) : chapters.find((c) => c.plate)?.plate ?? null, chapters });
  console.log(`${book.short}: ${chapters.length} chapters, ${chapters.reduce((s, c) => s + c.words, 0).toLocaleString()} words`);
}

/** One volume of the Bible: its books from the vault's chapter files, a heading per chapter and a block per verse. */
function bible(vol) {
  if (!existsSync(join(VAULT, KJV))) return;
  mkdirSync(join(OUT, 'text', vol.id), { recursive: true });
  const chapters = [];
  for (const folder of readdirSync(join(VAULT, KJV)).filter((f) => /^\d\d /.test(f)).sort()) {
    const no = +folder.slice(0, 2);
    if (no < vol.from || no > vol.to) continue;
    const name = folder.slice(3), dir = join(VAULT, KJV, folder);
    const meta = front(readFileSync(join(dir, name + '.md'), 'utf8'));
    const files = readdirSync(dir).filter((f) => /\s\d{3}\.md$/.test(f)).sort();
    const blocks = [], vs = [];
    let words = 0;
    for (const f of files) {
      const before = blocks.length;
      const n = +f.match(/(\d{3})\.md$/)[1];
      const text = readFileSync(join(dir, f), 'utf8');
      const body = text.slice(text.indexOf('## Text'));
      if (files.length > 1) blocks.push({ t: 'h', x: `${name === 'Psalms' ? 'Psalm' : 'Chapter'} ${n}` });
      for (const m of body.matchAll(/^###### .+? \d+:(\d+)\s*\n+([\s\S]*?)\n+\^kjv-/gm)) {
        const x = esc(m[2].replace(/\s+/g, ' ').trim());
        if (!x) continue;
        words += x.split(' ').length;
        blocks.push({ t: 'p', x, v: +m[1] });
      }
      vs.push(blocks.length - before - (files.length > 1 ? 1 : 0));   // verses in this chapter (see src/library/refs.ts)
    }
    const verses = blocks.filter((b) => b.t === 'p').length;
    if (verses !== +meta.verses) console.warn(`${name}: ${verses} verses built, ${meta.verses} in the vault's note`);
    const id = slug(name);
    // the full title as the source prints it ("The First Book of Moses: Called Genesis"), in title case
    const full = titleCase(meta.full_title ?? name);
    chapters.push({ id, title: name, sub: '', full, words, plate: null, at: null, to: null, no: String(no - vol.from + 1), chs: files.length, vs });
    writeFileSync(join(OUT, 'text', vol.id, id + '.json'), JSON.stringify({ blocks, notes: [] }));
    const ci = search.c.push([vol.id, id]) - 1;
    blocks.forEach((b, i) => search.p.push([ci, i, b.x.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"')]));
  }
  const { from: _f, to: _t, ...meta } = vol;
  index.books.push({ ...meta, cover: null, chapters });
  console.log(`${vol.short}: ${chapters.length} books, ${chapters.reduce((s, c) => s + c.chs, 0)} chapters, ${chapters.reduce((s, c) => s + c.words, 0).toLocaleString()} words`);
}
TESTAMENTS.forEach(bible);

writeFileSync(join(OUT, 'index.json'), JSON.stringify(index));
writeFileSync(join(OUT, 'search.json'), JSON.stringify(search));
writeFileSync(join(import.meta.dirname, 'library-images.json'), JSON.stringify([...images].map(([from, to]) => [from, to]), null, 0));
console.log(`library: ${images.size} images to convert (python3 scripts/build-library-images.py)`);
