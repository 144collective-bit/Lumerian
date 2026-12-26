// The Astrology page: one night sky, and five doors in it. Signs, Planets, Houses and Aspects each open on
// their own choice of pages, and every sign, planet, house and aspect has a page of its own: its figure
// drawing itself in starlight, what it is made of, where it stands today, and where it stands in the
// reader's own chart. The fifth door is that chart.
import '@fontsource/cinzel/latin-400.css';
import '@fontsource/cinzel/latin-500.css';
import '@fontsource/inter/latin-400.css';
import '@fontsource/inter/latin-600.css';
import './astrology.css';
import './atlas.css';
import '../pageHeader.css';
import { StarField } from '../starfield';
import { elementSigil } from './sigils';
import { EL, LIGHT, ORN, aspectFig, aspectsFig, chartFig, gy, houseFig, modeFig, orbitFig, plate, yearFig, zodiacFig } from './atlas';
import { SIGNS, BODIES, decanOf, signOf, formatDegree, type Element } from '../correspondences';
import { METALS, type Classical } from '../alchemy';
import { geo, speed, aspects, moonInfo, ASPECT_TYPES, type BodyId } from '../ephemeris';
import type { Orb } from './orb';
import type { Article } from '../guide/types';
import type { Chart, ChartAspect } from '../natal';
import { keepFocusPlace, arrowsAcross } from '../focusReturn';

type Kind = 'signs' | 'planets' | 'houses' | 'aspects';
interface Item { kind: Kind; id: string; name: string; glyph: string; tag: string; sub: string; el: string; el2: string; n: number; art?: Article }
interface Door { id: Kind | 'mychart'; name: string; one: string; over: string; line: string; foot: string; el: string; el2: string }

const TAU = Math.PI * 2;
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const $ = <T extends HTMLElement = HTMLElement>(s: string) => document.querySelector<T>(s)!;
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const lite = matchMedia('(max-width: 760px), (pointer: coarse)').matches || (navigator.hardwareConcurrency ?? 8) <= 4;
const pale = (c: string, k = 0.6) => c.split(',').map((v) => Math.round(Number(v) + (255 - Number(v)) * k)).join(',');
const hex = (n: number) => `${(n >> 16) & 255},${(n >> 8) & 255},${n & 255}`;
const fact = (a: Article | undefined, k: string) => a?.facts?.find((f) => f[0] === k)?.[1] ?? '';
const an = (w: string) => (/^[AEIOU]/i.test(w) ? 'an' : 'a');

const TEN: BodyId[] = ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto'];
/** What each house is about, and what each planet brings to whichever house it stands in. */
const TOPIC = ['yourself, your body and how you come across', 'money, possessions and what you value', 'conversations, errands, siblings and neighbours', 'home, family and your roots', 'pleasure, romance, creativity and play', 'work, health and daily routines',
  'partners and one-to-one relationships', 'shared resources, intimacy and change', 'travel, study and the bigger picture', 'career, ambition and your public face', 'friends, groups and your hopes', 'rest, solitude and what goes on behind the scenes'];
const BRINGS: Record<string, string> = { sun: 'Your identity and vitality shine through', moon: 'Your feelings and needs gather round', mercury: 'Your thinking and talk turn to', venus: 'Love, taste and pleasure are found in', mars: 'Drive, heat and conflict go into',
  jupiter: 'Growth, luck and confidence come through', saturn: 'Duty, limits and slow mastery belong to', uranus: 'Restlessness and sudden change shake up', neptune: 'Dreams, ideals and some haze surround', pluto: 'Intensity and deep remaking work on' };
const ROLE: Record<string, string> = { sun: 'what you are for', moon: 'what you need', asc: 'how you meet the world' };
const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
const WHAT: Record<string, string> = { luminary: 'A light', planet: 'A planet', modern: 'An outer planet' };
const the = (id: string, start = false) => (id === 'sun' || id === 'moon' ? (start ? 'The ' : 'the ') : '') + BODIES[id as BodyId].name;

const DOORS: Door[] = [
  { id: 'signs', name: 'Signs', one: 'sign', over: 'The twelve', line: 'Twelve ways of being, one for each month of the Sun’s year', foot: 'Aries to Pisces', el: '150,170,255', el2: '222,228,255' },
  { id: 'planets', name: 'Planets', one: 'planet', over: 'The ten', line: 'What moves: the two lights and the eight wanderers', foot: 'Sun to Pluto', el: '255,206,140', el2: '255,238,208' },
  { id: 'houses', name: 'Houses', one: 'house', over: 'The twelve', line: 'Where in a life it happens, set by the hour of birth', foot: 'First to Twelfth', el: '140,220,232', el2: '214,244,250' },
  { id: 'aspects', name: 'Aspects', one: 'aspect', over: 'The five', line: 'The angles planets make, and how they speak to each other', foot: 'Conjunction to opposition', el: '200,160,255', el2: '236,222,255' },
  { id: 'mychart', name: 'My chart', one: 'chart', over: 'Yours', line: 'The sky as it stood when you were born', foot: 'Cast it once, keep it', el: '226,232,255', el2: '255,255,255' },
];
// The written pages (signs, planets, houses, aspects: about 170 KB) load after the hall has painted, since the hall
// needs none of them; a door's list and an item's page wait for them (see render).
interface Prose { signs: Article[]; planets: Article[]; houses: Article[]; aspects: Article[] }
const build = ({ signs: SIGN_ARTICLES, planets: PLANETS, houses: HOUSES, aspects: ASPECTS }: Prose): Item[] => [
  ...SIGNS.map((s, n): Item => { const art = SIGN_ARTICLES.find((a) => a.id === s.name.toLowerCase()); return { kind: 'signs', id: s.name.toLowerCase(), name: s.name, glyph: s.glyph, tag: fact(art, 'Dates').replace(/^About /, ''), sub: `${s.element} · ${s.modality}`, el: EL[s.element], el2: pale(EL[s.element]), n, art }; }),
  ...TEN.map((b, n): Item => ({ kind: 'planets', id: b, name: BODIES[b].name, glyph: BODIES[b].glyph, tag: WHAT[BODIES[b].kind] ?? 'A planet', sub: BODIES[b].blurb, el: LIGHT[b], el2: pale(LIGHT[b]), n, art: PLANETS.find((a) => a.id === b) })),
  ...ROMAN.map((r, n): Item => { const art = HOUSES.find((a) => a.id === `house-${n + 1}`), e = EL[SIGNS[n].element]; return { kind: 'houses', id: `house-${n + 1}`, name: art?.title ?? `House ${n + 1}`, glyph: r, tag: fact(art, 'Type'), sub: (art?.keywords ?? '').split(' · ').slice(0, 3).join(' · '), el: e, el2: pale(e), n, art }; }),
  ...ASPECT_TYPES.filter((a) => !a.minor).map((a, n): Item => { const art = ASPECTS.find((x) => x.id === a.name.toLowerCase()); return { kind: 'aspects', id: a.name.toLowerCase(), name: a.name, glyph: a.glyph, tag: `${a.angle}°`, sub: art?.keywords ?? '', el: hex(a.color), el2: pale(hex(a.color)), n, art }; }),
];
let ITEMS = build({ signs: [], planets: [], houses: [], aspects: [] });
// the drawn figures of the signs and the pictures of the houses come with the written pages, since only those pages show them
let figSvg: typeof import('../wheel/figures').figSvg = () => '', houseArt: string[] = [];
let prose: Promise<void> | null = null, ready = false;
const loadProse = () => (prose ??= Promise.all([import('../guide/astro-signs'), import('../guide/astro-planets'), import('../guide/astro-houses'), import('../wheel/figures'), import('./houseArt')])
  .then(([s, p, h, f, a]) => { figSvg = f.figSvg; houseArt = a.HOUSE_ART; ITEMS = build({ signs: s.SIGN_ARTICLES, planets: p.PLANETS, houses: h.HOUSES, aspects: h.ASPECTS }); ready = true; })
  .catch((e) => { prose = null; throw e; }));
const where = (lon: number) => `${formatDegree(lon)} ${signOf(lon).name}`;
const of = (k: Kind) => ITEMS.filter((x) => x.kind === k);
const item = (id: string) => ITEMS.find((x) => x.id === id);

// ---- the sky as it stands now, and the reader's own chart ---------------------------------------------------------
const NOW = new Date();
const SKY = TEN.map((id) => ({ id, lon: geo(id, NOW).lon, retro: id !== 'sun' && id !== 'moon' && speed(id, NOW) < 0 }));
let skyAsp: ReturnType<typeof aspects> | null = null;
const nowAspects = () => (skyAsp ??= aspects(NOW).filter((a) => TEN.includes(a.a) && TEN.includes(a.b)));
interface Mine { name: string; chart: Chart; asp: ChartAspect[] }
let minePromise: Promise<Mine | null> | null = null;
const mine = () => (minePromise ??= (async () => {
  try {
    const [{ buildChart, loadStore, natalAspects }, { loadProfile }] = await Promise.all([import('../natal'), import('../profile')]);
    const p = loadProfile(), store = loadStore(), birth = store.charts.find((c) => c.id === p.me) ?? store.charts.find((c) => c.id === store.active) ?? (store.charts.length === 1 ? store.charts[0] : null);
    if (!birth) return null;
    const chart = buildChart(birth, store.system);
    return { name: birth.name, chart, asp: natalAspects(chart).filter((a) => a.a in LIGHT && a.b in LIGHT).sort((a, b) => a.orb - b.orb) };
  } catch { return null; }
})());

// ---- figures (the instruments themselves are drawn in atlas.ts) ----------------------------------------------------
const signFig = (i: number, field = false) => figSvg(i, { art: true, lines: true, field, label: `${SIGNS[i].name}, drawn over its stars` });
const housePic = (i: number) => `<svg class="hs" viewBox="0 0 100 100" aria-hidden="true">${houseArt[i] ?? ''}</svg>`;
const aspects5 = () => aspectsFig((id) => item(id)!.el);
const skyChart = () => chartFig(SKY, null, null, nowAspects().map((a) => ({ aLon: SKY.find((p) => p.id === a.a)!.lon, bLon: SKY.find((p) => p.id === a.b)!.lon, col: hex(a.type.color) })), 'The sky as it stands now');
const myChart = (m: Mine) => chartFig(m.chart.placements.filter((p) => p.id in LIGHT), m.chart.asc, m.chart.cusps, m.asp.slice(0, 18).map((a) => ({ aLon: a.aLon, bLon: a.bLon, col: hex(a.type.color) })), `${m.name}: the birth chart`);
/** A planet as a small turning world. */
const ball = (id: string) => `<span class="ball b-${id}" aria-hidden="true">${id === 'saturn' ? '<i class="rg"></i>' : ''}<i class="tx" style="background-image:url(textures/${id}.jpg)"></i>${id === 'saturn' ? '<i class="rg front"></i>' : ''}</span>`;
const doorFig = (id: Door['id']) => (id === 'signs' ? zodiacFig() : id === 'planets' ? orbitFig() : id === 'houses' ? houseFig() : id === 'aspects' ? aspects5() : skyChart());
function emblem(it: Item): string {
  if (it.kind === 'signs') return `${plate(it.name)}<span class="cn-box">${signFig(it.n, true)}</span>`;
  if (it.kind === 'planets') return `${plate(it.id)}${ball(it.id)}`;
  if (it.kind === 'houses') return houseFig(it.n + 1, houseArt[it.n]);
  return aspectFig(ASPECT_TYPES.find((a) => a.name === it.name)!.angle);
}
/** A longitude as it is written on a chart, kept on one line. */
const place = (lon: number, retro = false) => `<span class="deg-t">${formatDegree(lon)} ${signOf(lon).name}${retro ? ' <abbr title="retrograde">℞</abbr>' : ''}</span>`;

// ---- the hall ---------------------------------------------------------------------------------------------------
const body = document.body, hall = $('.hall'), view = $('.view'), nav = $('.doors');
$('.top .title').insertAdjacentHTML('beforeend', ORN);
nav.innerHTML = DOORS.map((d, i) => `<a class="door" href="#${d.id}" data-door="${d.id}" style="--el:${d.el};--el2:${d.el2};--n:${i}">
    <span class="emb">${doorFig(d.id)}</span>
    <span class="d-txt"><small class="lbl">${d.over}</small><b>${d.name}</b><i>${d.line}</i><small class="lbl cnt">${d.foot}</small></span>
    <span class="enter lbl" aria-hidden="true">Enter ›</span></a>`).join('');
// the fifth door shows the reader's own chart, once it has been cast
void mine().then((m) => {
  if (!m) return; const door = nav.querySelector<HTMLElement>('[data-door="mychart"]')!, c = m.chart, lon = (id: string) => c.placements.find((p) => p.id === id)!.lon;
  door.querySelector('.emb')!.innerHTML = myChart(m);
  door.querySelector('i')!.textContent = `Sun in ${signOf(lon('sun')).name}, Moon in ${signOf(lon('moon')).name}${c.asc !== null ? `, ${signOf(c.asc).name} rising` : ''}`;
  door.querySelector('.cnt')!.textContent = m.name;
});
// ---- today's sky, at the top of the hall: the Moon as it looks tonight, the date and hour, and the chart of this moment ----
/** The Moon's face with the part in shadow tonight laid over it. `angle` runs 0 (new) through 180 (full) to 360. */
function moonFig(angle: number): string {
  const R = 100, wax = angle <= 180, a = wax ? angle : 360 - angle, rx = Math.abs(Math.cos((a * Math.PI) / 180)) * R;
  return `<svg class="moon" viewBox="-106 -106 212 212" role="img" aria-label="The Moon tonight"><defs><clipPath id="m-clip"><circle r="100"/></clipPath><filter id="m-soft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="2.4"/></filter></defs>
    <image href="${innerWidth < 760 ? 'textures/moon-640.jpg' : 'textures/moon.jpg'}" x="-200" y="-100" width="400" height="200" preserveAspectRatio="none" clip-path="url(#m-clip)"/>
    <g clip-path="url(#m-clip)"><path d="M0 -104 A104 104 0 0 0 0 104 A${rx.toFixed(1)} 104 0 0 ${a < 90 ? 0 : 1} 0 -104 Z" fill="rgba(3,4,12,.94)" filter="url(#m-soft)"${wax ? '' : ' transform="scale(-1 1)"'}/></g><circle class="rim" r="100"/></svg>`;
}
const nowEl = $('.now'), short = (d: Date | null) => (d ? d.toLocaleDateString([], { day: 'numeric', month: 'short' }) : '');
const clock = (d: Date) => d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
function drawNow() {
  const d = new Date(), m = moonInfo(d), pts = TEN.map((id) => ({ id, lon: geo(id, d).lon, retro: id !== 'sun' && id !== 'moon' && speed(id, d) < 0 })), moon = pts[1].lon;
  const asp = aspects(d).filter((a) => TEN.includes(a.a) && TEN.includes(a.b)).map((a) => ({ aLon: pts.find((p) => p.id === a.a)!.lon, bLon: pts.find((p) => p.id === a.b)!.lon, col: hex(a.type.color) }));
  nowEl.innerHTML = `<div class="now-moon">${moonFig(m.angle)}</div>
    <div class="now-txt"><p class="lbl">Today’s sky</p><p class="now-date">${d.toLocaleDateString([], { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p><p class="now-time" data-clock>${clock(d)}</p>
      <p class="now-phase"><b>${m.name}</b> · ${Math.round(m.illum * 100)}% lit</p><p class="now-pos">Moon at ${formatDegree(moon)} <button data-to="${signOf(moon).name.toLowerCase()}">${signOf(moon).name}</button></p>
      <p class="now-next lbl">Full ${short(m.nextFull)} · New ${short(m.nextNew)}</p></div>
    <div class="now-chips">${pts.map((p) => `<button class="chip" data-to="${p.id}" style="--el:${LIGHT[p.id]}" aria-label="${BODIES[p.id].name} at ${where(p.lon)}${p.retro ? ', retrograde' : ''}">${gy(p.id)}<span>${Math.floor(p.lon % 30)}°${gy(signOf(p.lon).name)}</span>${p.retro ? '<em>℞</em>' : ''}</button>`).join('')}</div>
    <figure class="now-chart"><div>${chartFig(pts, null, null, asp, 'The chart of this moment')}</div><figcaption class="lbl">The chart of this moment</figcaption></figure>`;
}
drawNow();
setInterval(() => { if (document.hidden || shown) return; const c = nowEl.querySelector('[data-clock]'), d = new Date(); if (d.getSeconds() === 0) drawNow(); else if (c) c.textContent = clock(d); }, 1000);
const sky = new StarField($<HTMLCanvasElement>('.stars'), () => true);
sky.start();
addEventListener('scroll', () => { sky.shift = scrollY; sky.nudge(); body.classList.toggle('scrolled', scrollY > 24); }, { passive: true });

// ---- the pages --------------------------------------------------------------------------------------------------
const panel = (h: string, inner: string, cls = '') => `<article class="panel ${cls}"><header><h2>${esc(h)}</h2></header>${inner}</article>`;
/** Pictures side by side, in rows that come out even however many there are. */
const arts = (inner: string, cls = '') => `<div class="arts n${inner.match(/class="art[ "]/g)?.length ?? 0} ${cls}">${inner}</div>`;
const art = (to: string, top: string, name: string, under: string, style = '') => `<button class="art" data-to="${to}"${style ? ` style="${style}"` : ''}>${top}<b>${esc(name)}</b><small class="lbl">${esc(under)} ›</small></button>`;
const tint = (it: { el: string; el2: string }) => `--el:${it.el};--el2:${it.el2}`;
const signArt = (n: number, under: string) => art(SIGNS[n].name.toLowerCase(), `<span class="a-fig">${signFig(n)}</span>`, SIGNS[n].name, under, tint(item(SIGNS[n].name.toLowerCase())!));
const bodyArt = (b: string, under: string) => art(b, ball(b), BODIES[b as BodyId].name, under, tint(item(b)!));
const who = (b: string, text: string, to = b) => `<button class="who" data-to="${to}">${gy(b)} ${text}</button>`;
const facts = (a?: Article) => (a?.facts?.length ? panel('At a glance', `<dl class="facts">${a.facts.slice(0, 8).map(([k, v]) => `<div><dt class="lbl">${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>`) : '');
const live = (h: string) => `<article class="panel live" data-live><header><h2>${esc(h)}</h2></header><div class="live-in"><p class="dim">Reading the sky…</p></div></article>`;
const ARROW = { back: '<svg viewBox="0 0 24 12" aria-hidden="true"><path d="M6 1L1 6l5 5M1 6h23"/></svg>', on: '<svg viewBox="0 0 24 12" aria-hidden="true"><path d="M18 1l5 5-5 5M23 6H0"/></svg>' };
const brief = (it: Item) => (it.kind === 'houses' ? it.name.replace(/^The /, '').replace(/ House$/, '') : it.name);
/** The way to the page before and the page after, by name. */
const turns = (it: Item) => { const l = of(it.kind), a = l[(it.n - 1 + l.length) % l.length], b = l[(it.n + 1) % l.length];
  return `<div class="ctl"><button class="nav" data-step="-1" aria-label="Previous: ${esc(a.name)}">${ARROW.back}<span>${esc(brief(a))}</span></button><button class="nav" data-step="1" aria-label="Next: ${esc(b.name)}"><span>${esc(brief(b))}</span>${ARROW.on}</button></div>`; };

function chooserHtml(d: Door): string {
  const list = of(d.id as Kind);
  return `<header class="bar"><a class="lbl back" href="#">← Astrology</a><span class="lbl count">${list.length} ${d.name.toLowerCase()}</span></header>
    <div class="stage small"><div class="emb">${doorFig(d.id)}</div><p class="lbl tag">${d.over}</p><h1>${d.name}</h1>${ORN}<p class="kick">${esc(d.line)}.</p></div>
    <main class="grid g-${d.id}">${list.map((it, i) => `<a class="tile" href="#${it.id}" style="${tint(it)};--n:${i}">
      <span class="t-emb">${it.kind === 'signs' ? signFig(it.n) : it.kind === 'planets' ? ball(it.id) : it.kind === 'houses' ? housePic(it.n) : aspectFig(ASPECT_TYPES.find((a) => a.name === it.name)!.angle)}</span>
      <span class="t-txt"><small class="lbl">${it.kind === 'houses' ? `${it.glyph} · ` : gy(it.kind === 'signs' ? it.name : it.id)}${esc(it.kind === 'signs' ? it.tag.replace(/([A-Z][a-z]{2})[a-z]+/g, '$1').replace(' to ', ' – ') : it.tag)}</small><b>${esc(brief(it))}</b><i>${esc(it.sub)}</i></span></a>`).join('')}</main>
    <nav class="more"><a class="main lbl" href="./#p=astrology&g=${d.id}">The ${d.name.toLowerCase()} in the guide ›</a></nav>`;
}
function itemHtml(it: Item): string {
  const list = of(it.kind), d = DOORS.find((x) => x.id === it.kind)!, a = it.art;
  let made = '';
  if (it.kind === 'signs') {
    const s = SIGNS[it.n], opp = SIGNS[(it.n + 6) % 12];
    made = panel('What it is made of', `${arts(`<div class="art">${elementSigil(s.element)}<b>${s.element}</b><small class="lbl">Its element</small></div>
      <div class="art"><span class="a-mode">${modeFig(it.n)}</span><b>${s.modality}</b><small class="lbl">Its mode</small></div>
      ${bodyArt(s.ruler, 'Its ruler')}${s.modernRuler ? bodyArt(s.modernRuler, 'Modern ruler') : ''}
      <a class="art card" href="deck.html#${s.card.slug}"><img src="tarot/${s.card.slug}.webp" alt="" loading="lazy"/><b>${esc(s.card.title)}</b><small class="lbl">Its trump ›</small></a>`)}
      <p class="opp">Across the wheel stands <button data-to="${opp.name.toLowerCase()}">${opp.name}</button>, its opposite: the two face each other and each holds what the other lacks.</p>`);
    made += panel('Its place in the year', `<div class="made"><div class="year-box">${yearFig(it.n, [5, 15, 25].map((d) => decanOf(it.n * 30 + d).ruler), SKY)}</div>
      <div><p>${esc(fact(a, 'Dates') || it.tag)}. ${esc(fact(a, 'Season'))}${fact(a, 'Season') ? '.' : ''}</p><p class="dim">The wheel shows the thirty degrees that belong to ${s.name}, the three decans inside them, and where the planets stand today.</p></div></div>`);
    made += live(`${s.name} in the sky, and in you`);
  } else if (it.kind === 'planets') {
    const b = it.id as BodyId, lore = BODIES[b], rules = SIGNS.map((s, n) => ({ s, n })).filter((x) => x.s.ruler === b || x.s.modernRuler === b), ex = SIGNS.findIndex((s) => s.exalt === b), metal = METALS[b as Classical];
    made = panel('Where it is at home', `${arts(`${rules.map((x) => signArt(x.n, x.s.ruler === b ? 'It rules' : 'Modern ruler')).join('')}${ex >= 0 ? signArt(ex, 'Exalted in') : ''}
      ${lore.day ? `<div class="art"><span class="day">${esc(lore.day.slice(0, 3))}</span><b>${esc(lore.day)}</b><small class="lbl">Its day</small></div>` : ''}
      ${metal ? `<a class="art" href="alchemy.html#${metal.id}"><span class="day gl">${gy(b)}</span><b>${esc(metal.name)}</b><small class="lbl">Its metal ›</small></a>` : ''}
      ${lore.card ? `<a class="art card" href="deck.html#${lore.card.slug}"><img src="tarot/${lore.card.slug}.webp" alt="" loading="lazy"/><b>${esc(lore.card.title)}</b><small class="lbl">Its trump ›</small></a>` : ''}`)}`);
    made += live(`${the(b, true)} in the sky, and in you`) + facts(a);
  } else if (it.kind === 'houses') {
    const n = it.n, opp = of('houses')[(n + 6) % 12], type = fact(a, 'Type');
    made = panel('Its place on the wheel', `${arts(`${signArt(n, 'Natural sign')}${bodyArt(SIGNS[n].ruler, 'Natural ruler')}
      ${art(opp.id, `<span class="a-fig">${housePic(opp.n)}</span>`, brief(opp), 'Opposite', tint(opp))}`)}
      <p class="opp">${type ? `${an(type) === 'an' ? 'An' : 'A'} ${type.toLowerCase()} house: ${type === 'Angular' ? 'one of the four corners of the chart, where planets act most openly' : type === 'Succedent' ? 'it follows a corner and holds what that corner began' : 'it falls away from a corner: a place of passage, learning and change'}.` : ''} The houses are counted from the degree rising in the east at birth, so they need the hour as well as the day.</p>`);
    made += live(`${it.name} in your chart`);
    made += panel('Each planet in this house', `<div class="says">${TEN.map((b) => `<div class="say" data-pl="${b}" style="--el:${LIGHT[b]}"><button data-to="${b}">${gy(b)}<span>${BODIES[b].name}</span></button><p>${BRINGS[b]} ${TOPIC[n]}.</p></div>`).join('')}</div>
      <p class="dim">A planet works through the house it stands in. The ones you were born with here are marked.</p>`) + facts(a);
  } else {
    made = facts(a) + live(`${it.name}s in the sky, and in you`);
    made += panel('The five together', `${arts(of('aspects').map((o) => `<button class="art${o === it ? ' here' : ''}" data-to="${o.id}" style="${tint(o)}"><span class="day gl">${gy(o.id)}</span><b>${o.name}</b><small class="lbl">${o.tag}</small></button>`).join(''))}`);
  }
  const prose = (a?.body ?? []).filter((b) => !b.deep).slice(0, 3).map((b) => panel(b.h ?? it.name, b.p.map((p) => `<p>${esc(p)}</p>`).join(''), 'prose')).join('');
  return `<header class="bar"><a class="lbl back" href="#${it.kind}">← ${d.name}</a><span class="lbl count">${it.n + 1} / ${list.length}</span></header>
    <div class="stage k-${it.kind}"><div class="emb">${emblem(it)}</div>
      <p class="lbl tag">${it.kind === 'houses' ? `House ${it.glyph} · ${esc(it.tag)}` : it.kind === 'aspects' ? `${gy(it.id)} ${esc(it.tag)}` : esc(it.tag)}</p>
      <h1>${esc(it.kind === 'planets' ? a?.title ?? it.name : it.name)}</h1>${ORN}<p class="kick">${esc(a?.kicker ?? it.sub)}</p>
      ${a?.keywords ? `<p class="lbl keys">${esc(a.keywords)}</p>` : ''}${turns(it)}<div class="hint lbl" aria-hidden="true"><span>Read on</span><i></i></div></div>
    <main class="read">${made}${prose}${turns(it)}<nav class="more"><a class="main lbl" href="./#p=astrology&g=${it.kind}/${it.id}">Detailed view ›</a><a class="quiet lbl" href="./#p=astrology">The Astrology guide</a></nav></main>`;
}
function chartHtml(): string {
  return `<header class="bar"><a class="lbl back" href="#">← Astrology</a><span class="lbl count">My chart</span></header>
    <div class="stage k-chart"><div class="emb big" data-wheel>${skyChart()}</div><p class="lbl tag" data-tag>The sky as it stands now</p><h1 data-name>My chart</h1>${ORN}
      <p class="kick" data-kick>The sky as it stood at the moment and place you were born: every planet in a sign and a house.</p><div class="hint lbl" aria-hidden="true"><span>Read on</span><i></i></div></div>
    <main class="read" data-chart><article class="panel"><div class="live-in"><p class="dim">Reading the sky…</p></div></article></main>`;
}
const signBtn = (lon: number) => `<button data-to="${signOf(lon).name.toLowerCase()}">${signOf(lon).name}</button>`;
const aspRow = (a: { a: string; b: string; type: { name: string; glyph: string; color: number }; orb: number }, extra = '') => `<button class="row" data-to="${a.type.name.toLowerCase()}" style="--el:${hex(a.type.color)}">${gy(a.a)}<i>${gy(a.type.name.toLowerCase())}</i>${gy(a.b)}<span>${BODIES[a.a as BodyId].name} ${a.type.name.toLowerCase()} ${BODIES[a.b as BodyId].name}</span><em>${a.orb.toFixed(1)}°${extra}</em></button>`;
const cast = (what: string) => `<p>Cast your birth chart to see ${what}.</p><a class="lbl go" href="./#chart=1">Cast my chart ›</a>`;

/** Fills what has to be worked out: constellations, the planets today, and the reader's own chart. */
async function fill(key: string) {
  // the chart's own page can be the first one opened, before the written pages it quotes have come
  const [m] = await Promise.all([mine(), loadProse().catch(() => {})]); if (shown !== key) return;
  const host = view.querySelector<HTMLElement>('[data-live] .live-in'), it = item(key), col = (h: string, inner: string) => `<div class="live-col"><h3 class="lbl">${h}</h3>${inner}</div>`;
  if (key === 'mychart') { fillChart(m); return; }
  if (!host || !it) return;
  const pl = m?.chart.placements.filter((p) => p.id in LIGHT) ?? [];
  if (it.kind === 'signs') {
    const s = SIGNS[it.n], here = SKY.filter((p) => signOf(p.lon) === s), mineHere = pl.filter((p) => signOf(p.lon) === s), rising = m && m.chart.asc !== null && signOf(m.chart.asc) === s;
    host.innerHTML = col('In the sky today', here.length ? `<div class="whos">${here.map((p) => who(p.id, `${BODIES[p.id].name} <small>${formatDegree(p.lon)}${p.retro ? ' ℞' : ''}</small>`)).join('')}</div><p class="dim">${here.length === 1 ? 'One planet is' : `${here.length} planets are`} passing through ${s.name} now, and ${here.length === 1 ? 'takes' : 'take'} on its manner while ${here.length === 1 ? 'it does' : 'they do'}.</p>` : `<p>No planet stands in ${s.name} today.</p><p class="dim">Its ruler, ${the(s.ruler)}, is in ${signOf(SKY.find((p) => p.id === s.ruler)!.lon).name}.</p>`)
      + col('In your chart', m ? (mineHere.length || rising ? `<div class="whos">${rising ? '<span class="who"><b>AC</b> Rising</span>' : ''}${mineHere.map((p) => who(p.id, `${BODIES[p.id].name}${p.house ? ` <small>house ${p.house}</small>` : ''}`)).join('')}</div><p>${mineHere.some((p) => p.id === 'sun') ? `${s.name} is your Sun sign. ` : ''}${rising ? `${s.name} was rising when you were born: it is the manner you meet the world with. ` : ''}${mineHere.length ? `You were born with ${mineHere.map((p) => the(p.id)).join(', ')} here.` : ''}</p>` : `<p>You have no planet in ${s.name}.</p><p class="dim">${m.chart.cusps ? `It still falls somewhere in your houses: look for its ruler, ${the(s.ruler)}, in ${signOf(pl.find((p) => p.id === s.ruler)!.lon).name}.` : `Its ruler, ${the(s.ruler)}, is in ${signOf(pl.find((p) => p.id === s.ruler)!.lon).name} in your chart.`}</p>`) : cast(`what you carry in ${s.name}`));
  } else if (it.kind === 'planets') {
    const p = SKY.find((x) => x.id === it.id)!, sg = signOf(p.lon), natal = pl.find((x) => x.id === it.id);
    host.innerHTML = col('In the sky today', `<div class="whos"><span class="who">${gy(it.id)} ${where(p.lon)}</span>${p.retro ? '<span class="who"><b>℞</b> Retrograde</span>' : ''}</div><p>${the(it.id, true)} stands in ${signBtn(p.lon)}, ${an(sg.element)} ${sg.element.toLowerCase()} sign ruled by ${the(sg.ruler)}${p.retro ? ', and is moving backwards: a time to go over its matters again' : ''}.</p>`)
      + col('In your chart', natal ? `<div class="whos"><span class="who">${gy(it.id)} ${where(natal.lon)}</span>${natal.house ? `<button class="who" data-to="house-${natal.house}"><b>${ROMAN[natal.house - 1]}</b> House ${natal.house}</button>` : ''}${natal.retro ? '<span class="who"><b>℞</b> Retrograde</span>' : ''}</div><p>You were born with ${the(it.id)} in ${signBtn(natal.lon)}${natal.house ? `, in your ${of('houses')[natal.house - 1].name.replace(/^The /, '').toLowerCase()}` : ''}.</p>` : cast(`where ${the(it.id)} stood when you were born`));
  } else if (it.kind === 'houses') {
    const c = m?.chart, n = it.n + 1;
    if (!m || !c) host.innerHTML = col('In your chart', cast('which sign this house falls in for you, and which planets you have in it'));
    else if (!c.cusps) host.innerHTML = col('In your chart', `<p>${esc(m.name)}’s chart has no birth time, so its houses cannot be drawn.</p><a class="lbl go" href="./#chart=1">Add the time ›</a>`);
    else { const cusp = c.cusps[it.n], sg = signOf(cusp), inside = pl.filter((p) => p.house === n), ruler = pl.find((p) => p.id === sg.ruler);
      view.querySelectorAll<HTMLElement>('.say').forEach((el) => { if (inside.some((p) => p.id === el.dataset.pl)) { el.classList.add('mine'); el.querySelector('button')!.insertAdjacentHTML('beforeend', '<em class="lbl">Yours</em>'); el.parentElement!.prepend(el); } });
      host.innerHTML = col('Its sign for you', `<div class="whos"><button class="who" data-to="${sg.name.toLowerCase()}">${gy(sg.name)} ${where(cusp)}</button></div><p>Your ${it.name.replace(/^The /, '').toLowerCase()} begins in ${signBtn(cusp)}, so ${the(sg.ruler)} looks after it${ruler ? `: find it in ${signBtn(ruler.lon)}${ruler.house ? `, in house ${ruler.house}` : ''}` : ''}.</p>`)
        + col('Planets you have here', inside.length ? `<div class="whos">${inside.map((p) => who(p.id, `${BODIES[p.id].name} <small>${where(p.lon)}</small>`)).join('')}</div><p class="dim">${inside.length === 1 ? 'This planet does its' : 'These planets do their'} work in this part of your life.</p>` : '<p>No planet stands here in your chart.</p><p class="dim">An empty house is not an empty part of life: read it by its sign and that sign’s ruler.</p>'); }
  } else {
    const nowA = nowAspects().filter((a) => a.type.name === it.name).sort((a, b) => a.orb - b.orb), mineA = m?.asp.filter((a) => a.type.name === it.name) ?? [];
    const wheel = (svg: string) => `<div class="mini">${svg}</div>`, only = (list: { aLon: number; bLon: number }[]) => list.map((x) => ({ aLon: x.aLon, bLon: x.bLon, col: it.el }));
    const skyW = wheel(chartFig(SKY, null, null, only(nowA.map((x) => ({ aLon: SKY.find((p) => p.id === x.a)!.lon, bLon: SKY.find((p) => p.id === x.b)!.lon }))), `Today’s sky with its ${it.name.toLowerCase()}s`));
    const mineW = m ? wheel(chartFig(pl, m.chart.asc, m.chart.cusps, only(mineA), `Your chart with its ${it.name.toLowerCase()}s`)) : '';
    host.innerHTML = col('In the sky today', skyW + (nowA.length ? `<div class="rows">${nowA.slice(0, 6).map((a) => aspRow(a, a.applying ? ' · closing' : ' · parting')).join('')}</div>` : `<p>No two planets stand in ${it.name.toLowerCase()} today.</p>`))
      + col('In your chart', m ? mineW + (mineA.length ? `<div class="rows">${mineA.slice(0, 6).map((a) => aspRow(a)).join('')}</div>` : `<p>There is no ${it.name.toLowerCase()} between the planets of your chart.</p>`) : cast(`the ${it.name.toLowerCase()}s you were born with`));
  }
}
/** How the chart's ten planets and rising degree fall among the elements and the modes, and which planet rules the whole. */
function balanceHtml(c: Chart): string {
  const pts = [...c.placements.filter((p) => p.id in LIGHT).map((p) => p.lon), ...(c.asc !== null ? [c.asc] : [])], n = pts.length;
  const bars = (keys: string[], of: (lon: number) => string, tints: (k: string) => string) => `<ul class="bars">${keys.map((k) => { const v = pts.filter((l) => of(l) === k).length; return `<li style="--el:${tints(k)};--w:${Math.round((v / n) * 100)}%"><span>${k}</span><i><u></u></i><em>${v}</em></li>`; }).join('')}</ul>`;
  const el = bars(['Fire', 'Earth', 'Air', 'Water'], (l) => signOf(l).element, (k) => EL[k as Element]), mode = bars(['Cardinal', 'Fixed', 'Mutable'], (l) => signOf(l).modality, () => '214,222,248');
  const top = (['Fire', 'Earth', 'Air', 'Water'] as Element[]).map((e) => [e, pts.filter((l) => signOf(l).element === e).length] as const).sort((x, y) => y[1] - x[1]);
  let ruler = '';
  if (c.asc !== null) { const sg = signOf(c.asc), r = c.placements.find((p) => p.id === sg.ruler);
    if (r) ruler = `<p class="opp">Your chart ruler is <button data-to="${sg.ruler}">${the(sg.ruler)}</button>, because it rules ${sg.name}, your rising sign. It stands in <button data-to="${signOf(r.lon).name.toLowerCase()}">${signOf(r.lon).name}</button>${r.house ? `, in your <button data-to="house-${r.house}">${of('houses')[r.house - 1].name.replace(/^The /, '').toLowerCase()}</button>` : ''}: read it as the planet that steers the whole chart.</p>`; }
  return `<div class="live-in"><div class="live-col"><h3 class="lbl">The four elements</h3>${el}</div><div class="live-col"><h3 class="lbl">The three modes</h3>${mode}</div></div>
    <p class="dim">You lead with ${top[0][0]}${top[3][1] === 0 ? `, and have no ${top[3][0]} at all: the element to bring in on purpose` : `, and carry least ${top[3][0]}`}. Counted from your ten planets${c.asc !== null ? ' and your rising degree' : ''}.</p>${ruler}`;
}
/** A birth date as people write it, in the reader's own language. */
const longDate = (iso: string) => { const [y, mo, d] = iso.split('-').map(Number); if (!y || !mo || !d) return iso; const at = new Date(2000, mo - 1, d); at.setFullYear(y); return at.toLocaleDateString([], { day: 'numeric', month: 'long', year: 'numeric' }); };
function fillChart(m: Mine | null) {
  const host = view.querySelector<HTMLElement>('[data-chart]')!, pts = m ? m.chart.placements.filter((p) => p.id in LIGHT) : SKY.map((p) => ({ ...p, house: null as number | null }));
  const rows = `<div class="rows wide${m?.chart.cusps ? '' : ' two'}"><div class="row head lbl" aria-hidden="true"><span>Planet</span><span>Sign</span>${m?.chart.cusps ? '<span>House</span>' : ''}</div>${pts.map((p) => `<div class="row" style="--el:${LIGHT[p.id]}"><button data-to="${p.id}">${gy(p.id)}<span>${BODIES[p.id].name}</span></button><button data-to="${signOf(p.lon).name.toLowerCase()}">${gy(signOf(p.lon).name)}${place(p.lon, p.retro)}</button>${p.house ? `<button class="h-no" data-to="house-${p.house}" aria-label="House ${p.house}">${ROMAN[p.house - 1]}</button>` : ''}</div>`).join('')}</div>`;
  if (!m) {
    host.innerHTML = panel('Your chart is not cast yet', `<p>Give the day, the hour and the place you were born, and Lumerian draws the sky of that moment: your Sun, your Moon, your rising sign and all the rest. It is kept on this device.</p><a class="lbl go" href="./#chart=1">Cast my chart ›</a>`)
      + panel('Meanwhile, the sky right now', `${rows}<p class="dim">Touch a planet or a sign to open its page.</p>`) + `<nav class="more"><a class="quiet lbl" href="./#p=astrology&g=reading">How to read a chart</a></nav>`;
  } else {
    const c = m.chart, lon = (id: string) => c.placements.find((p) => p.id === id)!.lon, three = [['sun', 'Your Sun', lon('sun')], ['moon', 'Your Moon', lon('moon')], ...(c.asc !== null ? [['asc', 'Rising', c.asc]] : [])] as [string, string, number][];
    view.querySelector('[data-wheel]')!.innerHTML = myChart(m); view.querySelector('[data-tag]')!.textContent = `${longDate(m.chart.birth.date)} · ${m.chart.birth.place}`;
    view.querySelector('[data-name]')!.textContent = m.name; view.querySelector('[data-kick]')!.textContent = `Sun in ${signOf(lon('sun')).name}, Moon in ${signOf(lon('moon')).name}${c.asc !== null ? `, ${signOf(c.asc).name} rising` : ''}.`;
    host.innerHTML = panel('The three to know first', `<div class="reads">${three.map(([id, label, l]) => { const sg = signOf(l), k = SIGNS.indexOf(sg), a = item(sg.name.toLowerCase())!; return `<button class="read1" data-to="${a.id}" style="${tint(a)}"><span class="a-fig">${signFig(k)}</span><span class="r-txt"><small class="lbl">${id === 'asc' ? '' : gy(id)}${label}</small><b>${sg.name}</b><em>${ROLE[id]}</em><i>${esc(a.art?.kicker ?? '')}</i></span></button>`; }).join('')}</div>
        ${c.asc === null ? '<p class="opp">Add a birth time to find your rising sign and your houses.</p>' : ''}`)
      + panel('Your balance', balanceHtml(c))
      + panel('Every planet, its sign and its house', `${rows}<p class="dim">Touch a planet, a sign or a house to open its page.</p>`)
      + (m.asp.length ? panel('The closest aspects', `<div class="rows">${m.asp.slice(0, 8).map((a) => aspRow(a)).join('')}</div>`) : '')
      + `<nav class="more"><a class="main lbl" href="./#chart=1">Open the full chart ›</a><a class="quiet lbl" href="./#p=astrology&g=reading">How to read a chart</a></nav>`;
    requestAnimationFrame(() => view.querySelector('[data-wheel]')!.classList.add('redrawn'));
  }
  host.querySelectorAll('.panel').forEach((p) => seen.observe(p));
}

// ---- finding the way --------------------------------------------------------------------------------------------
const seen = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) { e.target.classList.add('in'); seen.unobserve(e.target); } }, { threshold: 0.12 });
let shown = ''; // the hash of the page on show; empty is the hall
// a planet's page shows the planet itself, turning: one small 3D scene kept and moved from page to page
let orb: Orb | null = null, orbCanvas: HTMLCanvasElement | null = null, orbOff = false;
async function showOrb(id: BodyId, key: string) {
  if (orbOff) return;
  try {
    if (!orb) { const c = document.createElement('canvas'); c.className = 'orb'; c.setAttribute('aria-hidden', 'true'); const made = new (await import('./orb')).Orb(c, lite); orb = made; orbCanvas = c; }
    const emb = view.querySelector<HTMLElement>('.k-planets .emb'); if (shown !== key || !emb) return;
    orbCanvas!.dataset.on = '0'; emb.append(orbCanvas!); await orb.show(id);
    if (shown !== key) return;
    orbCanvas!.dataset.on = '1'; emb.classList.add('has-orb'); orb.start();
  } catch { orbOff = true; orbCanvas?.remove(); } // no WebGL: the flat disc stays
}
function render() {
  const key = location.hash.slice(1), d = DOORS.find((x) => x.id === key), it = item(key);
  if (!ready && (it || (d && d.id !== 'mychart'))) { // the written pages are still on their way: show this once they are here
    loadProse().then(() => { if (location.hash.slice(1) === key) render(); }, () => { view.hidden = false; view.innerHTML = '<p class="dim">This page could not be loaded. Check the connection and try again.</p>'; });
    return;
  }
  if (!d && !it) {
    shown = ''; view.hidden = true; view.innerHTML = ''; body.classList.remove('in'); document.querySelectorAll('.chosen').forEach((x) => x.classList.remove('chosen')); body.style.removeProperty('--el'); document.title = 'Astrology · Lumerian'; scrollTo(0, 0); return;
  }
  shown = key; const c = it ?? d!;
  body.style.setProperty('--el', c.el); body.style.setProperty('--el2', c.el2); body.classList.add('in');
  view.hidden = false; view.classList.remove('on'); view.innerHTML = it ? itemHtml(it) : d!.id === 'mychart' ? chartHtml() : chooserHtml(d!);
  document.title = `${it ? (it.art?.title ?? it.name) : d!.name} · Astrology · Lumerian`;
  scrollTo(0, 0); view.querySelectorAll('.panel, .tile').forEach((p) => seen.observe(p));
  void fill(key); if (it?.kind === 'planets') void showOrb(it.id as BodyId, key);
  requestAnimationFrame(() => requestAnimationFrame(() => view.classList.add('on')));
}
addEventListener('hashchange', () => { if (location.hash.slice(1) !== shown) render(); });
addEventListener('popstate', () => { if (location.hash.slice(1) !== shown) render(); });
const beside = (step: number) => { const it = item(shown); if (!it) return null; const l = of(it.kind); return l[(it.n + step + l.length) % l.length]; };

// ---- nightfall: the dark that spreads from where you touched, and the stars that come back through it --------------
const fc = $<HTMLCanvasElement>('.flood'), fg = fc.getContext('2d')!;
let going: { x: number; y: number; k: number; phase: 0 | 1; col: string; done: () => void; rays: number[][] } | null = null, fl = 0;
function flood(x: number, y: number, col: string, done: () => void) {
  if (still) { done(); return; }
  if (going) return;
  going = { x, y, k: 0, phase: 0, col, done, rays: Array.from({ length: 90 }, () => [Math.random() * TAU, 0.12 + Math.random() * 0.7, 0.3 + Math.random() * 0.7]) };
  fc.classList.add('on'); fl = 0; requestAnimationFrame(floodFrame);
}
function floodFrame(ms: number) {
  const f = going; if (!f) return;
  const w = innerWidth, h = innerHeight, dpr = Math.min(1.5, devicePixelRatio || 1);
  if (fc.width !== Math.round(w * dpr) || fc.height !== Math.round(h * dpr)) { fc.width = Math.round(w * dpr); fc.height = Math.round(h * dpr); }
  const dt = Math.min(0.05, (ms - (fl || ms)) / 1000); fl = ms; f.k = Math.min(1, f.k + dt / (f.phase ? 0.55 : 0.75));
  fg.setTransform(dpr, 0, 0, dpr, 0, 0); fg.clearRect(0, 0, w, h); fg.globalCompositeOperation = 'source-over';
  const far = Math.hypot(Math.max(f.x, w - f.x), Math.max(f.y, h - f.y)) * 1.08, e = f.k * f.k * (3 - 2 * f.k);
  if (f.phase === 0) {
    const R = e * far;
    fg.fillStyle = '#04050f'; fg.beginPath(); fg.arc(f.x, f.y, R, 0, TAU); fg.fill();
    fg.globalCompositeOperation = 'lighter'; fg.lineCap = 'round';
    for (const [a, at, br] of f.rays) { // stars drawn out into streaks as the night rushes past
      const r0 = R * at, r1 = r0 + R * 0.16 * br; fg.strokeStyle = `rgba(206,218,255,${0.5 * br * (1 - e * 0.6)})`; fg.lineWidth = 0.6 + br;
      fg.beginPath(); fg.moveTo(f.x + Math.cos(a) * r0, f.y + Math.sin(a) * r0); fg.lineTo(f.x + Math.cos(a) * r1, f.y + Math.sin(a) * r1); fg.stroke();
    }
    const lip = fg.createRadialGradient(f.x, f.y, Math.max(0, R - 150), f.x, f.y, R + 26), fade = 1 - e * e;
    lip.addColorStop(0, `rgba(${f.col},0)`); lip.addColorStop(0.72, `rgba(${f.col},${0.34 * fade})`); lip.addColorStop(0.85, `rgba(236,240,255,${0.9 * fade})`); lip.addColorStop(1, `rgba(${f.col},0)`);
    fg.fillStyle = lip; fg.fillRect(0, 0, w, h);
    if (f.k >= 1) { f.phase = 1; f.k = 0; f.done(); }
  } else {
    fg.globalAlpha = 1 - e; fg.fillStyle = '#04050f'; fg.fillRect(0, 0, w, h); fg.globalAlpha = 1;
    if (f.k >= 1) { going = null; fc.classList.remove('on'); fg.clearRect(0, 0, w, h); return; }
  }
  requestAnimationFrame(floodFrame);
}
/** Goes to a page of this one, with nightfall from the point touched. */
function go(key: string, e: MouseEvent | null, push: boolean) {
  const c = item(key) ?? DOORS.find((x) => x.id === key), x = e?.clientX || innerWidth / 2, y = e?.clientY || innerHeight / 2;
  flood(x, y, c?.el ?? '150,170,255', () => { history[push ? 'pushState' : 'replaceState'](null, '', `#${key}`); render(); });
}
document.addEventListener('click', (e) => {
  const t = e.target as HTMLElement; if (e.metaKey || e.ctrlKey || e.shiftKey) return;
  const b = t.closest<HTMLElement>('[data-step], [data-to]');
  if (b) { const key = b.dataset.to ?? beside(Number(b.dataset.step))?.id; if (key && key !== shown) go(key, e, !!b.dataset.to); return; }
  const a = t.closest<HTMLAnchorElement>('a.door, a.tile'); if (!a || still) return;
  e.preventDefault(); a.classList.add('chosen'); go(a.getAttribute('href')!.slice(1), e, true);
});
addEventListener('keydown', (e) => {
  if (!shown || going) return;
  if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { const n = beside(e.key === 'ArrowRight' ? 1 : -1); if (n) go(n.id, null, false); }
  else if (e.key === 'Escape') { const it = item(shown); location.hash = it ? it.kind : ''; }
});
// the doors dim when one is under the hand
nav.addEventListener('pointerover', (e) => { const d = (e.target as HTMLElement).closest('.door'); nav.classList.toggle('hot', !!d); nav.querySelectorAll('.door').forEach((x) => x.classList.toggle('lit', x === d)); });
nav.addEventListener('pointerleave', () => { nav.classList.remove('hot'); nav.querySelectorAll('.lit').forEach((x) => x.classList.remove('lit')); });
addEventListener('pageshow', (e) => { if (e.persisted) { going = null; fc.classList.remove('on'); document.querySelectorAll('.chosen').forEach((x) => x.classList.remove('chosen')); sky.start(); } });
void hall;
render();
// the way into the Wheel says how far round it this learner is
void Promise.all([import('../progress'), import('../learn/state'), import('../wheel/course'), import('../wheel/state')]).then(([pr, st, course, sky]) => {
  const l = st.learnOf(pr.loadProgress()), s = st.skyOf(l), way = document.querySelector<HTMLElement>('.way');
  if (!way || !s.xp) return;
  const v = st.levelInfo(l.xp), n = course.nextLesson(s.done);
  way.querySelector<HTMLElement>('.w-ring')!.style.setProperty('--k', v.share.toFixed(3)); way.querySelector('.w-ring i')!.textContent = String(v.level);
  way.querySelector('b')!.textContent = `The Wheel · ${sky.skyRank(s.xp)[1]}`; way.querySelector('small')!.textContent = n ? `Next: ${n.title}` : 'Practise, and keep your wheel bright'; way.querySelector('.w-go')!.textContent = 'Go on ›';
});
requestAnimationFrame(() => requestAnimationFrame(() => body.classList.add('on')));
// fetch the written pages once the hall is up, so a door opens at once; a door under the hand asks for them sooner
(window.requestIdleCallback ?? ((f: () => void) => setTimeout(f, 300)))(() => void loadProse().catch(() => {}));
nav.addEventListener('pointerdown', () => void loadProse().catch(() => {}), { once: true });

keepFocusPlace();
arrowsAcross('.door, .tile');
