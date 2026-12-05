// Links from the sky to the Library: for each sign and each planet, the chapters that speak of it most,
// each opened at its richest paragraph. Reads what build-library.mjs wrote and writes public/library/sky.json,
// which the orrery's panel reads (src/panel.ts).
import { readFileSync, writeFileSync } from 'node:fs';

const root = new URL('../public/library/', import.meta.url);
const index = JSON.parse(readFileSync(new URL('index.json', root)));
const search = JSON.parse(readFileSync(new URL('search.json', root)));

// the names a body or sign goes by in these books; matched as whole words, ignoring case unless marked
const SIGNS = {
  Aries: ['Aries'], Taurus: ['Taurus'], Gemini: ['Gemini'], Cancer: ['Cancer'], Leo: ['Leo'], Virgo: ['Virgo'],
  Libra: ['Libra'], Scorpio: ['Scorpio', 'Scorpius'], Sagittarius: ['Sagittarius'], Capricorn: ['Capricorn', 'Capricornus'],
  Aquarius: ['Aquarius'], Pisces: ['Pisces'],
};
const BODIES = {
  sun: ['sun', 'solar'], moon: ['moon', 'lunar'], mercury: ['Mercury', 'Hermes'], venus: ['Venus', 'Aphrodite'],
  mars: ['Mars', 'Ares'], jupiter: ['Jupiter', 'Zeus', 'Jove'], saturn: ['Saturn', 'Kronos', 'Cronus', 'Chronos'],
  uranus: ['Uranus', 'Ouranos'], neptune: ['Neptune', 'Poseidon'], pluto: ['Pluto', 'Hades'],
  chiron: ['Chiron', 'centaur'], ceres: ['Ceres', 'Demeter'], pallas: ['Pallas', 'Athena', 'Minerva'], juno: ['Juno', 'Hera'],
  vesta: ['Vesta', 'Hestia'], node: ["Dragon's Head", 'Caput Draconis', 'nodes'], snode: ["Dragon's Tail", 'Cauda Draconis', 'nodes'],
  lilith: ['Lilith'],
};
const PER = 3;          // chapters per sign or body
const MIN = 4;          // fewest mentions for a chapter to count
const PLATES = /Illustrations|Plates and/;   // chapters that are only plates and their captions

const chapters = search.c.map(([b, c]) => {
  const book = index.books.find((x) => x.id === b);
  const ch = book.chapters.find((x) => x.id === c);
  return { b, c, title: ch.title, words: ch.words, short: book.short };
});
const fold = (s) => s.replace(/[’‘]/g, "'");
const paras = search.p.map(([ci, i, x]) => ({ ci, i, x: fold(x) }));

function regex(names) {
  // signs and the classical gods are proper names: match them with a capital; sun and moon in any case
  const lower = names.filter((n) => n === n.toLowerCase()), upper = names.filter((n) => n !== n.toLowerCase());
  const alt = (list) => list.map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
  const parts = [];
  if (upper.length) parts.push(`\\b(?:${alt(upper)})\\b`);
  if (lower.length) parts.push(`\\b(?:${alt(lower)})\\b`);
  return { upper: upper.length ? new RegExp(parts[0], 'g') : null, lower: lower.length ? new RegExp(parts[parts.length - 1], 'gi') : null };
}
const count = (re, x) => (re.upper ? (x.match(re.upper) ?? []).length : 0) + (re.lower ? (x.match(re.lower) ?? []).length : 0);

/** A sentence around the first mention, trimmed to about 200 characters. */
function snippet(re, x) {
  const r = re.upper ?? re.lower; r.lastIndex = 0;
  const m = r.exec(x) ?? (re.lower && re.upper ? (re.lower.lastIndex = 0, re.lower.exec(x)) : null);
  const at = m ? m.index : 0;
  const dot = x.lastIndexOf('. ', at);
  let s = dot < 0 ? 0 : dot + 2, e = x.indexOf('. ', at);
  if (e < 0) e = x.length; else e += 1;
  let out = x.slice(s, e);
  if (out.length > 220) {
    const from = Math.max(0, at - s - 90);
    const cut = out.slice(from, from + 210).replace(/\s+\S*$/, '');
    out = (from ? '…' + cut.replace(/^\S*\s+/, '') : cut) + '…';   // whole words at both ends
  }
  // footnote numbers run into the words they follow ("Aries,55"): drop them, but only after a letter, so
  // "2,000 years" keeps its digits
  return out.replace(/([a-z][.,;:’”)]?)\d{1,3}(?=[\s.,;:]|$)/g, '$1').trim();
}

function links(names, first) {
  const re = regex(names);
  const per = new Map();
  for (const p of paras) {
    const n = count(re, p.x);
    if (!n) continue;
    const e = per.get(p.ci) ?? { n: 0, best: p, bestN: -1 };
    e.n += n;
    // open at the paragraph that says most, preferring real prose to a caption under a plate
    const w = n + (p.x.length >= 160 ? 100 : 0);
    if (w > e.bestN) { e.best = p; e.bestN = w; }
    per.set(p.ci, e);
  }
  // mentions weighed against length, so a short chapter about the thing beats a long one that names it in passing
  const ranked = [...per.entries()]
    .filter(([ci, e]) => e.n >= MIN && !PLATES.test(chapters[ci].title))
    .map(([ci, e]) => ({ ci, e, score: e.n / Math.sqrt(chapters[ci].words) }))
    .sort((a, b) => b.score - a.score);
  const out = [];
  const add = (ci, e) => {
    const ch = chapters[ci];
    out.push({ b: ch.b, c: ch.c, p: e.best.i, t: ch.title, s: ch.short, x: snippet(re, e.best.x) });
  };
  if (first) {
    const ci = chapters.findIndex((ch) => ch.b === first.b && ch.c === first.c);
    const e = per.get(ci);
    if (e) add(ci, e);
  }
  for (const { ci, e } of ranked) {
    if (out.length >= PER) break;
    if (out.some((o) => o.b === chapters[ci].b && o.c === chapters[ci].c)) continue;
    add(ci, e);
  }
  return out;
}

const bullinger = index.books.find((b) => b.id === 'bullinger');
const signChapter = (name) => {
  const c = bullinger.chapters.find((x) => x.glyph && x.title.toLowerCase().startsWith(name.slice(0, 6).toLowerCase()));
  return c ? { b: 'bullinger', c: c.id } : null;
};

const sky = { sign: {}, body: {} };
for (const [name, names] of Object.entries(SIGNS)) sky.sign[name] = links(names, signChapter(name));
for (const [id, names] of Object.entries(BODIES)) sky.body[id] = links(names, null);
writeFileSync(new URL('sky.json', root), JSON.stringify(sky));
const n = (o) => Object.values(o).reduce((t, l) => t + l.length, 0);
console.log(`sky.json: ${n(sky.sign)} links for 12 signs, ${n(sky.body)} for ${Object.keys(BODIES).length} bodies`);
