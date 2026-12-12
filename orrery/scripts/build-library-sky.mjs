// Links from the sky to the Library: for each sign and each planet, the chapters that speak of it most,
// each opened at its richest paragraph, and for each pair of planets the chapters that speak of them together.
// Reads what build-library.mjs wrote and writes public/library/sky.json and sky-pairs.json, which the orrery's
// panel reads (src/panel.ts).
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
  mars: ['Mars', 'Ares'], jupiter: ['Jupiter', 'Zeus', 'Jove'], saturn: ['Saturn', 'Kronos'],
  uranus: ['Uranus', 'Ouranos'], neptune: ['Neptune', 'Poseidon'], pluto: ['Pluto', 'Hades'],
  chiron: ['Chiron', 'centaur'], ceres: ['Ceres', 'Demeter'], pallas: ['Pallas', 'Athena', 'Minerva'], juno: ['Juno', 'Hera'],
  vesta: ['Vesta', 'Hestia'], node: ["Dragon's Head", 'Caput Draconis', 'nodes'], snode: ["Dragon's Tail", 'Cauda Draconis', 'nodes'],
  lilith: ['Lilith'],
};
const PER = 3;          // chapters per sign or body
const PAIR_PER = 2;     // chapters per pair of bodies
const MIN = 4;          // fewest mentions for a chapter to count
const PLATES = /Illustrations|Plates and/;   // chapters that are only plates and their captions

const chapters = search.c.map(([b, c]) => {
  const book = index.books.find((x) => x.id === b);
  const ch = book.chapters.find((x) => x.id === c);
  return { b, c, title: ch.title, words: ch.words, short: book.short };
});
const fold = (s) => s.replace(/[’‘]/g, "'");
// the Bible is left out: its sun and moon would crowd the esoteric books out of every panel
const paras = search.p.map(([ci, i, x], k) => ({ ci, i, x: fold(x), k })).filter((p) => !chapters[p.ci].b.startsWith('kjv'));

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

function links(names, first, only = null) {
  const re = regex(names);
  const per = new Map();
  for (const p of paras) {
    if (only && !only.has(p.ci)) continue;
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

/** A sentence that names both a and b, trimmed like snippet(); else a sentence around a. */
const sentencesOf = (x) => (x.match(/[^.!?]+[.!?]+[”’)]?\s*|[^.!?]+$/g) ?? [x]).map((t) => t.trim());
function pairSnippet(ra, rb, x) {
  const both = sentencesOf(x).find((t) => count(ra, t) && count(rb, t) && bodyRes.filter((re) => count(re, t)).length < 5);
  if (!both) return snippet(ra, x);
  if (both.length <= 260) return snippet(ra, both);
  // a long sentence: a window centred between the two names, so both show
  const at = (re) => { const r = re.upper ?? re.lower; r.lastIndex = 0; const m = r.exec(both) ?? (re.lower ? (re.lower.lastIndex = 0, re.lower.exec(both)) : null); return m ? m.index : 0; };
  const mid = (at(ra) + at(rb)) / 2, from = Math.max(0, Math.round(mid - 105));
  const cut = both.slice(from, from + 220).replace(/\s+\S*$/, '');
  return ((from ? '…' + cut.replace(/^\S*\s+/, '') : cut) + (from + 220 < both.length ? '…' : '')).replace(/([a-z][.,;:’”)]?)\d{1,3}(?=[\s.,;:]|$)/g, '$1');
}

/** Chapters where two bodies are spoken of together, for the aspect and transit panels. */
function pairLinks(aNames, bNames) {
  const ra = regex(aNames), rb = regex(bNames);
  const per = new Map();
  for (const p of paras) {
    if (p.x.length < 80 || !count(ra, p.x) || !count(rb, p.x)) continue;   // short lines are table rows and captions
    // only sentences that name both count: two names a page apart are not a connection
    // nor do sentences that list five or more planets, like the Pythagorean scale of the spheres
    const together = sentencesOf(p.x).filter((t) => count(ra, t) && count(rb, t) && bodyRes.filter((re) => count(re, t)).length < 5).length;
    if (!together) continue;
    // a passage that runs through every planet in a list says little about these two together
    const crowd = Math.max(0, crowds[p.k] - 2);
    const n = together / (1 + crowd);
    const e = per.get(p.ci) ?? { n: 0, best: p, bestN: -1 };
    e.n += n;
    const w = n + (p.x.length >= 160 ? 100 : 0);
    if (w > e.bestN) { e.best = p; e.bestN = w; }
    per.set(p.ci, e);
  }
  return [...per.entries()]
    .filter(([ci]) => !PLATES.test(chapters[ci].title))
    .sort((x, y) => y[1].n - x[1].n)
    .slice(0, PAIR_PER)
    .map(([ci, e]) => { const ch = chapters[ci]; return { b: ch.b, c: ch.c, p: e.best.i, t: ch.title, s: ch.short, x: pairSnippet(ra, rb, e.best.x) }; });
}

const bullinger = index.books.find((b) => b.id === 'bullinger');
const signChapter = (name) => {
  const c = bullinger.chapters.find((x) => x.glyph && x.title.toLowerCase().startsWith(name.slice(0, 6).toLowerCase()));
  return c ? { b: 'bullinger', c: c.id } : null;
};

const sky = { sign: {}, body: {} };
for (const [name, names] of Object.entries(SIGNS)) sky.sign[name] = links(names, signChapter(name));
for (const [id, names] of Object.entries(BODIES)) sky.body[id] = links(names, null);
// how many different bodies each paragraph names
const bodyRes = Object.entries(BODIES).filter(([id]) => id !== 'snode').map(([, names]) => regex(names));
const crowds = paras.map((p) => bodyRes.filter((re) => count(re, p.x)).length);

// pairs (written to their own file), keyed by the two ids in alphabetical order ("mars|saturn"); the South Node shares the Nodes' names
sky.pair = {};
const ids = Object.keys(BODIES).filter((id) => id !== 'snode');
for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) {
  const [a, b] = [ids[i], ids[j]].sort();
  const list = pairLinks(BODIES[a], BODIES[b]);
  if (list.length) sky.pair[`${a}|${b}`] = list;
}
const pairs = sky.pair; delete sky.pair;
writeFileSync(new URL('sky.json', root), JSON.stringify(sky));
writeFileSync(new URL('sky-pairs.json', root), JSON.stringify(pairs));   // only the aspect and transit panels load these

// ---------- the Alchemy book: for each entry, the chapters of the Library on it ----------
// Common words (gold, salt, iron) count only in chapters about alchemy, which are found first by their own vocabulary.
const ALC_CONTEXT = regex(['alchemy', 'alchemist', 'alchemists', 'alchemical', 'Hermetic', 'transmutation', "philosopher's stone", 'philosophers', 'Great Work', 'Magnum Opus']);
const alcCount = new Map();
for (const p of paras) { const n = count(ALC_CONTEXT, p.x); if (n) alcCount.set(p.ci, (alcCount.get(p.ci) ?? 0) + n); }
const alchemical = new Set([...alcCount.entries()].filter(([ci, n]) => n >= 6 && n / Math.sqrt(chapters[ci].words) >= 0.05).map(([ci]) => ci));
const ALCHEMY = {
  'elements/fire': [['salamanders', 'salamander', 'element of fire', 'elemental fire'], false],
  'elements/air': [['sylphs', 'sylph', 'element of air'], false],
  'elements/water': [['undines', 'undine', 'element of water'], false],
  'elements/earth': [['gnomes', 'gnome', 'element of earth'], false],
  'elements/spirit': [['quintessence', 'fifth element', 'aether', 'Azoth'], false],
  'elements/qualities': [['hot and dry', 'hot and moist', 'cold and dry', 'cold and moist', 'four elements'], false],
  'principles/sulphur': [['sulphur', 'sulfur'], true],
  'principles/mercury': [['quicksilver', 'philosophic Mercury', 'philosophical Mercury', 'Mercurius', 'Mercury of the Wise'], true],
  'principles/salt': [['salt'], true],
  'principles/as-above': [['Emerald Tablet', 'Emerald Table', 'Smaragdine', 'Trismegistus'], false],
  'metals/lead': [['lead', 'base metals', 'base metal'], true],
  'metals/tin': [['tin'], true],
  'metals/iron': [['iron'], true],
  'metals/gold': [['gold'], true],
  'metals/copper': [['copper'], true],
  'metals/quicksilver': [['quicksilver'], false],
  'metals/silver': [['silver'], true],
  'work/nigredo': [['nigredo', 'putrefaction', 'blackness', 'raven', 'crow'], true],
  'work/albedo': [['albedo', 'whiteness', 'white stone', 'white tincture', 'swan'], true],
  'work/citrinitas': [['citrinitas', 'yellowing'], true],
  'work/rubedo': [['rubedo', 'red stone', 'red tincture', 'red elixir', 'redness'], true],
  'work/solve-coagula': [['solve et coagula', 'solution', 'dissolution', 'dissolve'], true],
  'work/calcination': [['calcination', 'sublimation', 'distillation', 'separation', 'fermentation'], true],
  'work/coagulation': [["philosopher's stone", "philosophers' stone", 'stone of the wise', 'coagulation', 'elixir'], false],
  'tarot/alchemical-majors': [['Tarot', 'Tarot cards', 'Tarot trumps'], false],
};
const alchemy = {};
for (const [path, [names, inAlchemy]] of Object.entries(ALCHEMY)) {
  const list = links(names, null, inAlchemy ? alchemical : null);
  if (list.length) alchemy[path] = list;
}
writeFileSync(new URL('alchemy.json', root), JSON.stringify(alchemy));
const n = (o) => Object.values(o).reduce((t, l) => t + l.length, 0);
console.log(`alchemy.json: ${n(alchemy)} links for ${Object.keys(alchemy).length} of ${Object.keys(ALCHEMY).length} entries, from ${alchemical.size} chapters on alchemy`);
console.log(`sky.json: ${n(sky.sign)} links for 12 signs, ${n(sky.body)} for ${Object.keys(BODIES).length} bodies, ${n(pairs)} for ${Object.keys(pairs).length} pairs`);
