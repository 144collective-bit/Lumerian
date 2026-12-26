// The Kabbalah page: the Tree of Life over a fall of light. At the top, the Tree as the sky stands now, with the path
// of the day and the reader's own three paths; below, five doors (the spheres, the paths, the four worlds, the three
// pillars and what is above the Crown), and a page for each of the forty-three things behind them. The writing is
// in spheres.ts, paths.ts and frame.ts; the Tree, its cards and its planets come from ../cards.
import '@fontsource/cinzel/latin-400.css';
import '@fontsource/cinzel/latin-500.css';
import '@fontsource/inter/latin-400.css';
import '@fontsource/inter/latin-600.css';
import './kabbalah.css';
import '../pageHeader.css';
import { SEPHIROTH, PATHS, cardInfo, pathWhy, sephirahWhy, type CardInfo } from '../cards';
import { SIGNS, BODIES, signOf, formatDegree, type Element } from '../correspondences';
import { geo, speed, type BodyId } from '../ephemeris';
import { Field } from '../soon/field';
import { SPHERES, type Sphere } from './spheres';
import { PATH_TEXTS, type PathText } from './paths';
import { WORLDS, PILLARS, VEILS, type FrameItem } from './frame';
import type { Chart } from '../natal';
import { shades, treeSmall } from '../tree/lamps';
import { keepFocusPlace, arrowsAcross } from '../focusReturn';

type Kind = 'spheres' | 'paths' | 'worlds' | 'pillars' | 'veils';
interface Door { id: Kind; name: string; over: string; line: string; foot: string }
const DOORS: Door[] = [
  { id: 'spheres', name: 'The Sephiroth', over: 'The ten', line: 'The spheres of the Tree, Crown to Kingdom', foot: 'Kether to Malkuth' },
  { id: 'paths', name: 'The Paths', over: 'The twenty-two', line: 'The Hebrew letters that join them, and the trumps that walk them', foot: 'Aleph to Tau' },
  { id: 'worlds', name: 'The Four Worlds', over: 'The four', line: 'Emanation, creation, formation and action', foot: 'Atziluth to Assiah' },
  { id: 'pillars', name: 'The Pillars', over: 'The three', line: 'Severity, Mercy and the middle way', foot: 'Boaz · Jachin · the Middle' },
  { id: 'veils', name: 'Ein Sof', over: 'Above the Crown', line: 'The three veils of the limitless, and the hidden sphere', foot: 'Ain · Ain Soph · Ain Soph Aur · Daath' },
];

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const $ = <T extends HTMLElement = HTMLElement>(s: string) => document.querySelector<T>(s)!;
const pad = (n: number) => String(n).padStart(2, '0');
const the = (id: BodyId) => (id === 'sun' || id === 'moon' ? `the ${BODIES[id].name}` : BODIES[id].name);
const SKY_BODIES: BodyId[] = ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto'];
const ELEMENT_SIGNS = (e: Element) => SIGNS.map((s, i) => ({ s, i })).filter((x) => x.s.element === e);

// ---- what the Tree holds, joined to its writing ----------------------------------------------------------------------
interface PathItem { t: PathText; info: CardInfo; from: Sphere; to: Sphere; number: number }
const PATH_ITEMS: PathItem[] = PATH_TEXTS.map((t) => {
  const p = PATHS[t.n];
  return { t, info: cardInfo(`major-${pad(t.n)}`), from: SPHERES[p.from - 1], to: SPHERES[p.to - 1], number: p.path };
});
const pathOfSign = (sign: number) => PATH_ITEMS.find((p) => p.info.kind === 'sign' && p.info.sign === sign)!;
const pathOfPlanet = (b: BodyId) => PATH_ITEMS.find((p) => p.info.kind === 'planet' && p.info.body === b);
/** what a path carries: a sign, a planet or an element, in words */
const carries = (p: PathItem) => p.info.kind === 'sign' ? `${SIGNS[p.info.sign!].glyph} ${SIGNS[p.info.sign!].name}` : p.info.kind === 'planet' ? `${BODIES[p.info.body!].glyph} ${BODIES[p.info.body!].name}` : `${p.info.element}`;

type Item = { kind: Kind; id: string; name: string; n: number } & ({ kind: 'spheres'; s: Sphere } | { kind: 'paths'; p: PathItem } | { kind: 'worlds' | 'pillars' | 'veils'; f: FrameItem });
const ITEMS: Item[] = [
  ...SPHERES.map((s, n): Item => ({ kind: 'spheres', id: s.id, name: s.name, n, s })),
  ...PATH_ITEMS.map((p, n): Item => ({ kind: 'paths', id: p.t.id, name: p.t.letter, n, p })),
  ...WORLDS.map((f, n): Item => ({ kind: 'worlds', id: f.id, name: f.name, n, f })),
  ...PILLARS.map((f, n): Item => ({ kind: 'pillars', id: f.id, name: f.name, n, f })),
  ...VEILS.map((f, n): Item => ({ kind: 'veils', id: f.id, name: f.name, n, f })),
];
const of = (k: Kind) => ITEMS.filter((x) => x.kind === k);
const item = (id: string) => ITEMS.find((x) => x.id === id);

// ---- the sky now, and the reader's chart ---------------------------------------------------------------------------
const NOW = new Date();
const SKY = SKY_BODIES.map((id) => ({ id, lon: geo(id, NOW).lon, retro: id !== 'sun' && id !== 'moon' && speed(id, NOW) < 0 }));
const skyIn = (sign: number) => SKY.filter((p) => Math.floor(p.lon / 30) === sign);
const where = (lon: number) => `${formatDegree(lon)} ${signOf(lon).name}`;
const moonSign = Math.floor(SKY[1].lon / 30), TODAY = pathOfSign(moonSign);
/** paths lit in the sky now: a sign's path when a planet stands in that sign */
const LIT = new Set(PATH_ITEMS.filter((p) => p.info.kind === 'sign' && skyIn(p.info.sign!).length).map((p) => p.t.n));

interface Mine { name: string; chart: Chart }
let minePromise: Promise<Mine | null> | null = null;
const mine = () => (minePromise ??= (async () => {
  try {
    const [{ buildChart, loadStore }, { loadProfile }] = await Promise.all([import('../natal'), import('../profile')]);
    const p = loadProfile(), store = loadStore(), birth = store.charts.find((c) => c.id === p.me) ?? store.charts.find((c) => c.id === store.active) ?? (store.charts.length === 1 ? store.charts[0] : null);
    return birth ? { name: birth.name, chart: buildChart(birth, store.system) } : null;
  } catch { return null; }
})());
const cast = (what: string) => `<p>Cast your birth chart to see ${what}.</p><a class="lbl go" href="./#chart=1">Cast my chart ›</a>`;

// ---- the Tree, drawn ------------------------------------------------------------------------------------------------
// the plate of src/arcana.ts: 300 × 554, spheres at their SEPHIROTH places; letters sit off the midpoint where paths cross
const BADGE_AT: Record<number, number> = { 2: 0.37, 4: 0.42, 6: 0.42, 14: 0.3, 17: 0.55, 19: 0.55 };
/** the order the paths are drawn in, back to front: the diagonals under Teth, the horizontals under the middle pillar */
const PATH_ORDER = [4, 6, 3, 8, 16, ...PATHS.map((_, n) => n).filter((n) => ![4, 6, 3, 8, 16].includes(n))];
interface TreeOpts { big?: boolean; spheres?: number[]; paths?: number[]; lit?: Set<number>; pillars?: boolean; veils?: boolean; worlds?: boolean; today?: number; label: string }
function tree(o: TreeOpts): string {
  const S = SEPHIROTH, hotS = new Set(o.spheres ?? []), hotP = new Set(o.paths ?? []), dim = (o.spheres?.length || o.paths?.length) ? ' dimmed' : '';
  let g = '';
  if (o.veils) g += [0, 1, 2].map((k) => `<path class="veil v${k}" d="M${40 - k * 22} ${30 - k * 12} Q150 ${-54 - k * 26} ${260 + k * 22} ${30 - k * 12}"/>`).join('');
  if (o.worlds) g += [[0, 60, 'atz'], [60, 146, 'bri'], [146, 430, 'yet'], [430, 554, 'ass']].map(([a, b, c]) => `<rect class="world w-${c}" x="6" y="${a}" width="288" height="${(b as number) - (a as number)}" rx="14"/>`).join('');
  for (const [x, k] of [[50, 0], [150, 2], [250, 1]] as const) g += `<line class="pillar${o.pillars ? ` pl-${k}` : ''}" x1="${x}" y1="24" x2="${x}" y2="520"/>`;
  let badges = '';
  // each path a channel of two gold rails (a gold stroke with a dark one down its middle), laid over a dark band that
  // hides whatever it crosses: drawn in PATH_ORDER, so the middle pillar's paths pass over the horizontals and Teth
  // over the two diagonals into Tiphareth, as on Home's emblem
  for (const n of PATH_ORDER) {
    const p = PATHS[n], a = S[p.from - 1], b = S[p.to - 1], f = BADGE_AT[n] ?? 0.5, mx = a.x + (b.x - a.x) * f, my = a.y + (b.y - a.y) * f;
    const cls = `${hotP.has(n) ? ' hot' : ''}${o.lit?.has(n) ? ' lit' : ''}${o.today === n ? ' today' : ''}`, xy = `x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}"`;
    g += `<g class="tp${cls}" style="--i:${n}"><line class="gap" ${xy}/><line class="rim" ${xy}/><line class="core" ${xy}/></g>`;
    if (o.big) badges += `<g class="tb${cls}" data-to="${PATH_TEXTS[n].id}" role="button" tabindex="0" aria-label="Path ${p.path}, ${p.letter}"><circle class="ring" cx="${mx.toFixed(1)}" cy="${my.toFixed(1)}" r="13.5"/><circle cx="${mx.toFixed(1)}" cy="${my.toFixed(1)}" r="10.5"/><text x="${mx.toFixed(1)}" y="${(my + 0.5).toFixed(1)}">${PATH_TEXTS[n].he}</text></g>`;
  }
  // Daath, the hidden sphere in the abyss: a dark well that the middle path falls through
  g += `<circle class="daath" cx="150" cy="146" r="16"/>` + badges;
  for (const s of S) {
    const sp = SPHERES[s.n - 1], cls = hotS.has(s.n) ? ' hot' : '', r = o.big ? 25 : 22;
    const glyph = s.body && s.body !== 'earth' ? BODIES[s.body].glyph : s.n === 1 ? '✦' : s.n === 2 ? '✶' : '⊕';
    g += `<g class="ts${cls}" style="--k:${sp.king[1]};--q:${sp.queen[1]}"${o.big ? ` data-to="${sp.id}" role="button" tabindex="0" aria-label="${sp.name}, ${sp.meaning}"` : ''}><circle class="halo" cx="${s.x}" cy="${s.y}" r="${r + 5}"/><circle class="orb" cx="${s.x}" cy="${s.y}" r="${r}"/><circle class="band" cx="${s.x}" cy="${s.y}" r="${r - 4}"/>`
      + (o.big ? `<text class="gl" x="${s.x}" y="${s.y - 7}">${glyph}</text><text class="nm" x="${s.x}" y="${s.y + 9}">${sp.name}</text>` : `<text class="he" x="${s.x}" y="${s.y + 1}">${sp.he}</text>`) + '</g>';
  }
  return `<svg class="tree${o.big ? ' big' : ''}${dim}" viewBox="${o.veils ? '0 -120 300 674' : '0 0 300 554'}" role="${o.big ? 'group' : 'img'}" aria-label="${esc(o.label)}">${g}</svg>`;
}
const doorTree = (id: Kind) => id === 'spheres' ? tree({ spheres: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], label: 'The ten spheres' })
  : id === 'paths' ? tree({ paths: PATHS.map((_, n) => n), label: 'The twenty-two paths' })
  : id === 'worlds' ? tree({ worlds: true, label: 'The four worlds' }) : id === 'pillars' ? tree({ pillars: true, label: 'The three pillars' })
  : tree({ veils: true, spheres: [1], label: 'The three veils above the Crown' });
function emblem(it: Item): string {
  if (it.kind === 'spheres') return tree({ spheres: [it.s.n], paths: PATHS.map((p, n) => (p.from === it.s.n || p.to === it.s.n ? n : -1)).filter((n) => n >= 0), label: `${it.s.name} on the Tree` });
  if (it.kind === 'paths') return tree({ paths: [it.p.t.n], spheres: [it.p.from.n, it.p.to.n], label: `Path ${it.p.number} on the Tree` });
  if (it.kind === 'worlds') return tree({ spheres: it.f.lit, worlds: true, label: `${it.f.name} on the Tree` });
  if (it.kind === 'pillars') return tree({ spheres: it.f.lit, pillars: true, label: `${it.f.name}` });
  return tree({ veils: true, spheres: it.f.lit, label: it.f.name });
}

// ---- small pieces ---------------------------------------------------------------------------------------------------
const panel = (h: string, inner: string, cls = '') => `<article class="panel ${cls}"><header><h2>${esc(h)}</h2></header>${inner}</article>`;
const facts = (rows: [string, string][]) => `<dl class="facts">${rows.filter(([, v]) => v).map(([k, v]) => `<div><dt class="lbl">${esc(k)}</dt><dd>${v}</dd></div>`).join('')}</dl>`;
const heb = (t: string) => `<span class="hb" lang="he" dir="rtl">${t}</span>`;
const to = (id: string, text: string) => `<button class="to" data-to="${id}">${text}</button>`;
const cardTile = (slug: string, under: string) => { const c = cardInfo(slug).card; return `<a class="crd" href="deck.html#${slug}"><img src="tarot/${slug}.webp" alt="" loading="lazy"/><b>${esc(c.title)}</b><small class="lbl">${esc(under)} ›</small></a>`; };
const live = (h: string) => `<article class="panel live" data-live><header><h2>${esc(h)}</h2></header><div class="live-in"><p class="dim">Reading the sky…</p></div></article>`;
const col = (h: string, inner: string) => `<div class="live-col"><h3 class="lbl">${h}</h3>${inner}</div>`;
const arrows = `<div class="ctl"><button class="nav" data-step="-1" aria-label="Previous"><svg viewBox="0 0 24 12" aria-hidden="true"><path d="M6 1L1 6l5 5M1 6h23"/></svg></button><button class="nav" data-step="1" aria-label="Next"><svg viewBox="0 0 24 12" aria-hidden="true"><path d="M18 1l5 5-5 5M23 6H0"/></svg></button></div>`;
const ask = (q: string) => panel('To sit with', `<p class="ask">${esc(q)}</p><a class="lbl go" href="./#p=me">Write in my journal ›</a>`, 'quiet-panel');
const roots = (r?: string) => (r ? panel('In the Jewish sources', `<p>${esc(r)}</p>`, 'roots') : '');
const prose = (h: string, ps: string[]) => panel(h, ps.map((p) => `<p>${esc(p)}</p>`).join(''), 'prose');

// ---- the hall ------------------------------------------------------------------------------------------------------
const body = document.body, view = $('.view'), hall = $('.hall');
function hallHtml(): string {
  const t = TODAY, mS = SIGNS[moonSign];
  return `<header class="top"><a class="lbl back" href="./">← Lumerian</a><div class="title"><p class="lbl">The Tree of Life · and its paths</p><h1>Kabbalah</h1></div><span class="lbl back ghost" aria-hidden="true">← Lumerian</span></header>
  <a class="learn" href="tree.html"><span class="ln-t">${treeSmall({ base: 'lit', paths: true })}</span><span class="ln-x"><b>The Tree</b><small>Learn Kabbalah in short lessons, and light the ten lamps</small></span><span class="ln-g lbl">Begin ›</span></a>
  <section class="now" aria-label="The Tree as the sky stands now">
    <figure class="now-tree">${tree({ big: true, lit: LIT, today: t.t.n, label: 'The Tree of Life, lit by today’s sky' })}<figcaption class="lbl">Paths glow where a planet stands in their sign today · tap any sphere or letter</figcaption></figure>
    <div class="now-side">
      <article class="today" style="--k:${t.from.king[1]}">
        <p class="lbl">Path of the day</p>
        <div class="td-head"><span class="td-he" lang="he">${t.t.he}</span><div><h2>${t.t.letter}</h2><p class="dim">Path ${t.number} · ${esc(t.t.means)} · ${t.from.name} to ${t.to.name}</p></div></div>
        <p class="td-why">The Moon is in ${mS.glyph} ${mS.name} today, and ${mS.name}’s letter is ${t.t.letter}, so this is the path to walk. Its trump is <b>${esc(t.info.card.title)}</b>.</p>
        <a class="td-card" href="deck.html#${t.info.card.slug}"><img src="tarot/${t.info.card.slug}.webp" alt="${esc(t.info.card.title)}"/></a>
        <p class="ask">${esc(t.t.ask)}</p>
        <div class="row"><button class="lbl go" data-to="${t.t.id}">Walk the path ›</button><a class="lbl go quiet" href="./#p=me">Journal ›</a></div>
      </article>
      <article class="mine" data-mine><p class="lbl">Your Tree</p><div class="mine-in"><p class="dim">Looking for your chart…</p></div></article>
    </div>
  </section>
  <nav class="doors" aria-label="The parts of the Kabbalah">${DOORS.map((d, i) => `<a class="door" href="#${d.id}" style="--n:${i}"><span class="emb">${doorTree(d.id)}</span><span class="d-txt"><small class="lbl">${d.over}</small><b>${d.name}</b><i>${d.line}</i><small class="lbl cnt">${d.foot}</small></span></a>`).join('')}</nav>
  <footer class="foot"><a class="lbl pill" href="./#tree">The Tree in Arcana</a><a class="lbl pill" href="library.html#b=hall&c=the-tree-of-the-sephiroth">Hall on the Tree</a><a class="lbl quiet" href="./">Back to Lumerian</a></footer>`;
}
function fillMine() {
  const host = $('[data-mine] .mine-in');
  void mine().then((m) => {
    if (!m) { host.innerHTML = cast('the three paths your Sun, Moon and Rising sign walk'); return; }
    const c = m.chart, lon = (id: string) => c.placements.find((p) => p.id === id)!.lon;
    const three: [string, number | null][] = [['Sun', lon('sun')], ['Moon', lon('moon')], ['Rising', c.asc]];
    host.innerHTML = `<p class="dim">${esc(m.name)}: the paths of your Sun, Moon and Rising signs.</p><div class="three">${three.filter(([, l]) => l !== null).map(([k, l]) => {
      const p = pathOfSign(Math.floor(l! / 30));
      return `<button class="mp" data-to="${p.t.id}"><span class="he" lang="he">${p.t.he}</span><b>${p.t.letter}</b><small>${k} in ${SIGNS[Math.floor(l! / 30)].name}</small><small class="dim">${esc(p.info.card.title)}</small></button>`;
    }).join('')}</div>`;
  });
}

// ---- the choosers --------------------------------------------------------------------------------------------------
function chooserHtml(d: Door): string {
  const list = of(d.id);
  const tile = (it: Item, i: number) => {
    let mark = '', over = '', under = '';
    if (it.kind === 'spheres') { mark = `<span class="mk" lang="he">${it.s.he}</span>`; over = `${it.s.n} · ${it.s.meaning}`; under = it.s.body ? `${it.s.heaven[1].replace(/^the /, '')}` : ''; }
    else if (it.kind === 'paths') { mark = `<span class="mk" lang="he">${it.p.t.he}</span>`; over = `Path ${it.p.number} · ${it.p.t.means}`; under = `${carries(it.p)} · ${it.p.info.card.title}`; }
    else { mark = it.f.he ? `<span class="mk" lang="he">${it.f.he}</span>` : `<span class="mk">☩</span>`; over = it.f.meaning; under = it.f.kicker; }
    const tint = it.kind === 'spheres' ? `--k:${it.s.king[1]}` : it.kind === 'paths' ? `--k:${it.p.from.king[1]}` : '';
    return `<a class="tile${it.kind === 'paths' && LIT.has(it.p.t.n) ? ' lit' : ''}${it.kind === 'paths' && it.p.t.n === TODAY.t.n ? ' today' : ''}" href="#${it.id}" style="--n:${i};${tint}">${mark}<span class="t-txt"><small class="lbl">${esc(over)}</small><b>${esc(it.name)}</b><i>${esc(under)}</i></span></a>`;
  };
  const intro: Record<Kind, string> = {
    spheres: 'Ten spheres, read from the top down as the light comes into the world, or from the bottom up as the way back. Each has a divine name, an archangel, a choir of angels and a planet.',
    paths: 'The twenty-two letters of the Hebrew alphabet join the spheres: three mother letters for the elements, seven doubles for the planets, twelve singles for the signs. The Golden Dawn set a trump on each. These are the Golden Dawn’s placings, after Athanasius Kircher’s Tree of 1652; the Jewish tradition of the Vilna Gaon draws the paths differently.',
    worlds: 'The Tree repeats in four worlds, one for each letter of the divine Name YHVH, from pure emanation down to the world of things.',
    pillars: 'Seen from the front, the spheres stand in three columns: force on one side, form on the other, and balance in the middle.',
    veils: 'Above Kether the Qabalah places three veils of what it calls negative existence, from which the light of the Crown comes; and in the gulf below the Supernals, a hidden sphere.',
  };
  return `<header class="bar"><a class="lbl back" href="#">← Kabbalah</a><span class="lbl count">${list.length} ${d.name.replace(/^The /, '').toLowerCase()}</span></header>
    <div class="stage small"><div class="emb">${doorTree(d.id)}</div><p class="lbl tag">${d.over}</p><h1>${d.name}</h1><p class="kick">${esc(intro[d.id])}</p></div>
    <main class="grid g-${d.id}">${list.map(tile).join('')}</main>`;
}

// ---- the pages -----------------------------------------------------------------------------------------------------
function sphereHtml(s: Sphere): string {
  const S = SEPHIROTH[s.n - 1], paths = PATH_ITEMS.filter((p) => p.from.n === s.n || p.to.n === s.n);
  const names = panel('Its names', `<div class="names">
    <div class="nm"><small class="lbl">Divine name · Atziluth</small>${heb(s.god[1])}<b>${s.god[0]}</b></div>
    <div class="nm"><small class="lbl">Archangel · Briah</small>${heb(s.archangel[1])}<b>${s.archangel[0]}</b></div>
    <div class="nm"><small class="lbl">Choir of angels · Yetzirah</small>${heb(s.choir[1])}<b>${s.choir[0]}</b><i>${esc(s.choir[2])}</i></div>
    <div class="nm"><small class="lbl">Heaven · Assiah</small><b>${s.heaven[0]}</b><i>${esc(s.heaven[1])}</i></div></div>`);
  const glance = panel('At a glance', facts([
    ['Number', `${s.n}`], ['Titles', esc(s.titles)], ['Virtue', esc(s.virtue)], ['Vice', esc(s.vice)], ['Spiritual experience', esc(s.experience)], ['Magical image', esc(s.image)],
    ['Colours', `<span class="sw" style="--c:${s.king[1]}"></span>${esc(s.king[0])} (King scale) · <span class="sw" style="--c:${s.queen[1]}"></span>${esc(s.queen[0])} (Queen scale)`],
    ['Its intelligence', esc(s.intelligence)], ['Pillar', S.x < 150 ? to('severity', 'Severity') : S.x > 150 ? to('mercy', 'Mercy') : to('mildness', 'The Middle Pillar')],
  ]));
  const suits = ['wands', 'cups', 'swords', 'pentacles'];
  const cards = panel('Its cards', `<div class="crds">${suits.map((u) => cardTile(`${u}-${pad(s.n)}`, `${u[0].toUpperCase()}${u.slice(1)}`)).join('')}</div><p class="why">${esc(sephirahWhy(s.n))}</p>`);
  const ways = panel('Its paths', `<div class="ways">${paths.map((p) => { const o = p.from.n === s.n ? p.to : p.from; return `<button class="learn" data-to="${p.t.id}"><span class="he" lang="he">${p.t.he}</span><span><b>${p.t.letter}</b><small>to ${o.name} · ${esc(p.info.card.title)}</small></span></button>`; }).join('')}</div>`);
  return names + glance + prose(`${s.name}`, s.body) + live(`${s.name} in the sky, and in you`) + cards + ways + roots(s.roots) + ask(s.ask);
}
function pathHtml(p: PathItem): string {
  const kind = p.t.kind === 'mother' ? 'One of the three mother letters' : p.t.kind === 'double' ? 'One of the seven double letters' : 'One of the twelve single letters';
  const glance = panel('At a glance', facts([
    ['Path', `${p.number} of the 32 (the ten spheres count as the first ten)`], ['Letter', `${heb(p.t.he)} ${p.t.letter}, “${esc(p.t.means)}”`], ['Number', `${p.t.value}`], ['Kind', kind],
    ['Joins', `${to(p.from.id, `${p.from.name} (${p.from.meaning})`)} and ${to(p.to.id, `${p.to.name} (${p.to.meaning})`)}`],
    ['Carries', p.info.kind === 'sign' ? `${SIGNS[p.info.sign!].glyph} ${SIGNS[p.info.sign!].name}` : p.info.kind === 'planet' ? `${BODIES[p.info.body!].glyph} ${BODIES[p.info.body!].name}${p.t.n === 21 ? ', and the element of Earth' : ''}` : `The element of ${p.info.element}`],
    ['Its intelligence', esc(p.t.intelligence)],
  ]));
  const card = panel('Its trump', `<div class="trump">${cardTile(p.info.card.slug, `${p.info.card.numeral}`)}<p class="why">${esc(pathWhy(p.t.n))}</p></div>`);
  return glance + card + prose(`The path of ${p.t.letter}`, p.t.body) + live(`${p.t.letter} in the sky, and in you`) + ask(p.t.ask);
}
function frameHtml(f: FrameItem): string {
  const spheres = f.lit.length ? panel('Its spheres', `<div class="ways">${f.lit.map((n) => SPHERES[n - 1]).map((s) => `<button class="learn" data-to="${s.id}"><span class="he" lang="he">${s.he}</span><span><b>${s.name}</b><small>${s.meaning}</small></span></button>`).join('')}</div>`) : '';
  return panel('At a glance', facts(f.facts.map(([k, v]) => [k, esc(v)])), f.lit.length ? '' : 'wide') + spheres + prose(f.name, f.body) + roots(f.roots);
}
function itemHtml(it: Item): string {
  const list = of(it.kind), d = DOORS.find((x) => x.id === it.kind)!;
  const he = it.kind === 'spheres' ? it.s.he : it.kind === 'paths' ? it.p.t.he : it.f.he ?? '';
  const tag = it.kind === 'spheres' ? `Sphere ${it.s.n} · ${it.s.meaning}` : it.kind === 'paths' ? `Path ${it.p.number} · ${it.p.t.means} · ${carries(it.p)}` : it.f.meaning;
  const kick = it.kind === 'spheres' ? it.s.kicker : it.kind === 'paths' ? `From ${it.p.from.name} to ${it.p.to.name}: the path of ${it.p.info.card.title}.` : it.f.kicker;
  const k = it.kind === 'spheres' ? it.s.king[1] : it.kind === 'paths' ? it.p.from.king[1] : '232,188,96';
  const main = it.kind === 'spheres' ? sphereHtml(it.s) : it.kind === 'paths' ? pathHtml(it.p) : frameHtml(it.f);
  return `<header class="bar"><a class="lbl back" href="#${it.kind}">← ${d.name.replace(/^The /, '')}</a><span class="lbl count">${it.n + 1} / ${list.length}</span></header>
    <div class="stage k-${it.kind}" style="--k:${k}"><div class="emb-row${he.length > 2 ? ' word' : ''}"><div class="emb">${emblem(it)}</div>${he ? `<span class="big-he" lang="he" dir="rtl">${he}</span>` : ''}</div>
      <p class="lbl tag">${esc(tag)}</p><h1>${esc(it.name)}</h1><p class="kick">${esc(kick)}</p>${arrows}</div>
    <main class="read">${main}<nav class="more"><a class="main lbl" href="#${it.kind}">All ${d.name.replace(/^The /, '').toLowerCase()} ›</a><a class="quiet lbl" href="#">The Kabbalah</a></nav></main>`;
}

// ---- the live panels: the sky now, and the reader's chart ------------------------------------------------------------
function fill(it: Item) {
  const host = view.querySelector<HTMLElement>('[data-live] .live-in'); if (!host) return;
  const who = (ids: { id: BodyId; lon: number; retro?: boolean }[]) => ids.map((p) => `<span class="who"><b>${BODIES[p.id].glyph}</b> ${BODIES[p.id].name} <small>${where(p.lon)}${p.retro ? ' ℞' : ''}</small></span>`).join('');
  void mine().then((m) => {
    const pl = m?.chart.placements.filter((p) => SKY_BODIES.includes(p.id)) ?? [];
    let sky = '', you = '';
    if (it.kind === 'spheres') {
      const s = it.s, b = SEPHIROTH[s.n - 1].body;
      if (b && b !== 'earth') {
        const now = SKY.find((p) => p.id === b)!, sp = pathOfSign(Math.floor(now.lon / 30)), natal = pl.find((p) => p.id === b);
        sky = `<div class="whos">${who([now])}</div><p>${the(b)[0].toUpperCase() + the(b).slice(1)}, the planet of ${s.name}, is in ${signOf(now.lon).name}${now.retro ? ', retrograde' : ''} today: the sign of the path of ${to(sp.t.id, sp.t.letter)}, ${esc(sp.info.card.title)}.</p>`;
        you = natal ? (() => { const np = pathOfSign(Math.floor(natal.lon / 30)); return `<div class="whos">${who([natal])}</div><p>You were born with ${the(b)} in ${signOf(natal.lon).name}${natal.house ? `, in your ${natal.house}${['th', 'st', 'nd', 'rd'][natal.house % 10 > 3 || [11, 12, 13].includes(natal.house) ? 0 : natal.house % 10]} house` : ''}. ${signOf(natal.lon).name} is the sign of the path of ${to(np.t.id, np.t.letter)}, ${esc(np.info.card.title)}.</p>`; })() : '';
      } else if (s.n === 2) {
        const sun = SKY[0], sp = pathOfSign(Math.floor(sun.lon / 30));
        sky = `<p>Chokmah holds the whole Zodiac. The Sun is in ${signOf(sun.lon).name} today, turning the wheel through the path of ${to(sp.t.id, sp.t.letter)}.</p>`;
        you = m ? `<p>Your Sun is in ${signOf(lon(pl, 'sun')).name}: your place on the great wheel, the path of ${to(pathOfSign(Math.floor(lon(pl, 'sun') / 30)).t.id, pathOfSign(Math.floor(lon(pl, 'sun') / 30)).t.letter)}.</p>` : '';
      } else if (s.n === 10) {
        const e = SIGNS[moonSign].element;
        sky = `<p>Malkuth is the sphere of the four elements. Today the Moon, which pours Yesod into Malkuth, is in ${SIGNS[moonSign].name}, a sign of ${e}.</p>`;
        you = m ? elementBalance(pl) : '';
      } else {
        sky = `<p>Kether is the First Swirlings, beyond every planet. No body in the sky stands for it; all of them are turned by it.</p>`;
        you = m ? `<p>Kether is in everyone alike: the one point every chart turns around.</p>` : '';
      }
    } else if (it.kind === 'paths') {
      const p = it.p, i = p.info;
      if (i.kind === 'sign') {
        const here = skyIn(i.sign!), mineHere = pl.filter((x) => Math.floor(x.lon / 30) === i.sign), rising = m?.chart.asc != null && Math.floor(m.chart.asc / 30) === i.sign;
        sky = here.length ? `<div class="whos">${who(here)}</div><p>${here.length === 1 ? 'This planet is' : 'These planets are'} in ${SIGNS[i.sign!].name} now, so the path of ${p.t.letter} is lit.${i.sign === moonSign ? ' The Moon is here: this is the path of the day.' : ''}</p>` : `<p>No planet stands in ${SIGNS[i.sign!].name} today, so the path is quiet.</p>`;
        you = m ? (mineHere.length || rising ? `<div class="whos">${rising ? '<span class="who"><b>AC</b> Rising</span>' : ''}${who(mineHere)}</div><p>You were born with ${[...(rising ? ['your Rising sign'] : []), ...mineHere.map((x) => the(x.id))].join(', ')} in ${SIGNS[i.sign!].name}: this is one of your paths.</p>` : `<p>You have no planet in ${SIGNS[i.sign!].name}. Its path is still yours to walk, through ${esc(p.info.card.title)}.</p>`) : '';
      } else if (i.kind === 'planet') {
        const b = i.body!, now = SKY.find((x) => x.id === b)!, natal = pl.find((x) => x.id === b);
        sky = `<div class="whos">${who([now])}</div><p>${the(b)[0].toUpperCase() + the(b).slice(1)}, the planet of ${p.t.letter}, is in ${signOf(now.lon).name} today${now.retro ? ', retrograde' : ''}.</p>`;
        you = m && natal ? `<div class="whos">${who([natal])}</div><p>You were born with ${the(b)} in ${signOf(natal.lon).name}.</p>` : '';
      } else {
        const e = i.element!, here = SKY.filter((x) => SIGNS[Math.floor(x.lon / 30)].element === e);
        sky = `<p>${p.t.letter} is elemental ${e}. ${here.length ? `${here.length} of the ten planets are in ${e} signs (${ELEMENT_SIGNS(e).map((x) => x.s.name).join(', ')}) now:` : `No planet is in a sign of ${e} today.`}</p>${here.length ? `<div class="whos">${who(here)}</div>` : ''}`;
        you = m ? (() => { const mineE = pl.filter((x) => SIGNS[Math.floor(x.lon / 30)].element === e); return `<p>You were born with ${mineE.length} of the ten in ${e} signs.</p>${mineE.length ? `<div class="whos">${who(mineE)}</div>` : ''}`; })() : '';
      }
    }
    host.innerHTML = col('In the sky today', sky) + col('In your chart', m ? you || '<p class="dim">Nothing of yours stands here.</p>' : cast('where your own planets fall on the Tree'));
  });
}
const lon = (pl: { id: string; lon: number }[], id: string) => pl.find((p) => p.id === id)!.lon;
function elementBalance(pl: { id: BodyId; lon: number }[]) {
  const n: Record<string, number> = { Fire: 0, Water: 0, Air: 0, Earth: 0 };
  pl.forEach((p) => { n[SIGNS[Math.floor(p.lon / 30)].element]++; });
  return `<div class="bal">${Object.entries(n).map(([e, k]) => `<div><b>${k}</b><small class="lbl">${e}</small></div>`).join('')}</div><p class="dim">How your ten planets fall among the four elements of Malkuth.</p>`;
}

// ---- moving between pages ------------------------------------------------------------------------------------------
let shown = '';
const seen = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) { e.target.classList.add('in'); seen.unobserve(e.target); } }, { threshold: 0.1 });
function render() {
  const key = location.hash.slice(1), d = DOORS.find((x) => x.id === key), it = item(key);
  shown = key;
  if (!d && !it) { view.hidden = true; view.innerHTML = ''; hall.hidden = false; body.classList.remove('in'); document.title = 'Kabbalah · Lumerian'; return; }
  hall.hidden = true; view.hidden = false; view.classList.remove('on'); body.classList.add('in');
  view.innerHTML = it ? itemHtml(it) : chooserHtml(d!);
  document.title = `${it ? it.name : d!.name} · Kabbalah · Lumerian`;
  scrollTo(0, 0); view.querySelectorAll('.panel, .tile').forEach((p) => seen.observe(p));
  if (it && (it.kind === 'spheres' || it.kind === 'paths')) fill(it);
  requestAnimationFrame(() => requestAnimationFrame(() => view.classList.add('on')));
}
const beside = (step: number) => { const it = item(shown); if (!it) return null; const l = of(it.kind); return l[(it.n + step + l.length) % l.length]; };
const go = (key: string, push: boolean) => { history[push ? 'pushState' : 'replaceState'](null, '', key ? `#${key}` : location.pathname); render(); };
addEventListener('hashchange', () => { if (location.hash.slice(1) !== shown) render(); });
addEventListener('popstate', () => { if (location.hash.slice(1) !== shown) render(); });
document.addEventListener('click', (e) => {
  if (e.metaKey || e.ctrlKey || e.shiftKey) return;
  const b = (e.target as HTMLElement).closest<HTMLElement>('[data-step], [data-to]'); if (!b) return;
  const key = b.dataset.to ?? beside(Number(b.dataset.step))?.id; if (key && key !== shown) go(key, !!b.dataset.to);
});
document.addEventListener('keydown', (e) => {
  const t = e.target as HTMLElement;
  if ((e.key === 'Enter' || e.key === ' ') && t.matches('[role="button"][data-to]')) { e.preventDefault(); go(t.dataset.to!, true); return; }
  if (!item(shown)) { if (e.key === 'Escape' && shown) location.hash = ''; return; }
  if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { const n = beside(e.key === 'ArrowRight' ? 1 : -1); if (n) go(n.id, false); }
  else if (e.key === 'Escape') location.hash = item(shown)!.kind;
});

body.insertAdjacentHTML('afterbegin', shades());
hall.innerHTML = hallHtml(); fillMine();
// the way into the course says where this learner has reached
void Promise.all([import('../progress'), import('../learn/state'), import('../tree/course'), import('../tree/state')]).then(([pr, st, course, own]) => {
  const s = st.treeOf(st.learnOf(pr.loadProgress())), way = $('.learn'), n = course.nextLesson(s.done); if (!s.xp) return;
  way.querySelector('.ln-t')!.innerHTML = treeSmall({ ...course.mapOf(s.done), lit: course.metSpheres(s.done) });
  way.querySelector('b')!.textContent = `The Tree · ${own.treeRank(s.xp)[1]}`; way.querySelector('small')!.textContent = n ? `Next: ${n.title}` : 'Practise, and keep your lamps bright'; way.querySelector('.ln-g')!.textContent = 'Go on ›';
}).catch(() => {});
const field = new Field($<HTMLCanvasElement>('.field'), 'kabbalah'); field.start();
addEventListener('pageshow', (e) => { if (e.persisted) field.start(); });
render();
requestAnimationFrame(() => requestAnimationFrame(() => body.classList.add('on')));

keepFocusPlace();
arrowsAcross('.door, .tile');
