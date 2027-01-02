// The front page of Hermetics: the Gate of the temple and the one button in (work/door.css), and under it reading that is never
// locked: the seven principles, the five elements, each a flask before its own weather with its share of today's sky
// (alchemyHall.css), the Three Essentials, the seven metals, and the four stages of the Great Work, each with its own vessel and
// the Stone as it is by then. Choosing one lets its weather flood the page, and its own page comes up out of it: for a principle
// what its book says and an everyday scene of it; for an element its sign, its two qualities, its signs and suit, and what the guide
// says of it; for a stage the whole of it, from the vessel to the sky (src/guide/alchemy-stages.ts).
import '@fontsource/cinzel/latin-400.css';
import '@fontsource/cinzel/latin-500.css';
import '@fontsource/inter/latin-400.css';
import '@fontsource/inter/latin-500.css';
import '@fontsource/inter/latin-600.css';
import './hermetics.css';
import { Atmosphere, Weather, MATTER, type Signature } from './atmosphere';
import { card } from './scenes';
import { sigil, signSigil, bodySigil } from './sigils';
import { SIGNS, BODIES, DECK, signOf, formatDegree, type Element } from '../correspondences';
import { METALS, ELEMENTS, skyBalance, balanceOf, strongest, weakest, type Balance, type Classical } from '../alchemy';
import { geo, speed, type BodyId } from '../ephemeris';
import { ELEMENT_ARTICLES, PRINCIPLE_ARTICLES } from '../guide/alchemy';
import { loadProgress } from '../progress';
import { STAGES, stageScene } from '../doorScenes';
import { STAGE_GUIDES } from '../guide/alchemy-stages';
import { WORK_ARTICLES } from '../guide/alchemy';
import { journeyHtml, mountJourney } from './journey';
import { gem, jewelHero, vesselHero, skyRing, mountHero } from './alchemyIn';
import { shades, eggPic, stonePic, signPic } from '../work/vessels';
import { STAGES as VESSELS, PRINCIPLES, type El, type Metal, type Prin } from '../work/facts';
import { KEY, KEYS, keySvg, keysMet, type Key } from '../work/keys';
import { ERA, SOURCES, keyFrom, type From } from '../work/sources';
import { sceneStill } from '../work/stills';
import { learnOf, workOf } from '../learn/state';
import { keepFocusPlace, arrowsAcross } from '../focusReturn';

type Quality = 'Hot' | 'Cold' | 'Wet' | 'Dry';
interface Door { kind?: 'metal' | 'principle' | 'stage' | 'key'; stage?: number; key?: Key; body?: Classical; what?: string; id: string; name: string; mark: string; element: Element | null; q: [Quality, Quality] | null; line: string; foot: string; suit?: [string, string]; el: string; el2: string; sig: Signature }
const four = (element: Element, q: [Quality, Quality], line: string, suit: [string, string], tempo: number): Door => ({
  id: element.toLowerCase(), name: element, mark: element, element, q, line, suit, el: MATTER[element][1], el2: MATTER[element][2],
  foot: `${suit[0]} · ${SIGNS.filter((s) => s.element === element).map((s) => s.name).join(' ')}`,
  sig: { element, planet: null, tempo, mode: 'Cardinal', force: 7, special: null },
});
const DOORS: Door[] = [
  four('Earth', ['Cold', 'Dry'], 'What holds, endures and makes real', ['Pentacles', 'pentacles'], 0.6),
  four('Water', ['Cold', 'Wet'], 'What dissolves, receives and remembers', ['Cups', 'cups'], 0.8),
  four('Air', ['Hot', 'Wet'], 'What moves between things and joins them', ['Swords', 'swords'], 1.25),
  four('Fire', ['Hot', 'Dry'], 'What rises, ripens and transforms', ['Wands', 'wands'], 1.1),
  { id: 'aether', name: 'Aether', mark: 'Spirit', element: null, q: null, line: 'The fifth: hidden in each of the four, old writers said', foot: 'Spirit · the quintessence', el: '176,150,255', el2: '236,226,255',
    sig: { element: 'Air', planet: '190,160,255', tempo: 0.6, mode: 'Fixed', force: 8, special: null } },
];
// Beyond the five doors: the seven metals, each a sign alone in its planet's colour,
// and the three principles. They have pages of their own, reached from the tiles under the doors.
const METAL_SKY: Record<Classical, [Element, string, number, Signature['mode'], number | null]> = {
  saturn: ['Earth', '150,128,214', 0.45, 'Fixed', null], jupiter: ['Air', '120,136,255', 0.7, 'Mutable', null], mars: ['Fire', '255,84,56', 1.35, 'Cardinal', null], sun: ['Fire', '255,200,96', 1, 'Fixed', null],
  venus: ['Earth', '140,232,170', 0.9, 'Fixed', null], mercury: ['Air', '236,222,150', 1.7, 'Mutable', null], moon: ['Water', '200,214,255', 0.8, 'Mutable', null],
};
const METAL_PAGES: Door[] = (Object.keys(METALS) as Classical[]).map((b) => { const [element, tint, tempo, mode, special] = METAL_SKY[b], m = METALS[b];
  return { kind: 'metal', body: b, id: m.id, name: m.name, mark: b, element: null, q: null, line: m.virtue, foot: BODIES[b].name, what: `The metal of ${b === 'sun' || b === 'moon' ? 'the ' : ''}${BODIES[b].name}`, el: tint, el2: tint, sig: { element, planet: tint, tempo, mode, force: 7, special } }; });
const PRINCIPLE_PAGES: Door[] = ([['sulphur', 'Sulphur', 'Sulphur', 'The soul', '255,170,70', 'Fire', 'Fixed', 1, null], ['mercury', 'mercury', 'Mercury', 'The spirit', '200,214,255', 'Air', 'Mutable', 1.5, null], ['salt', 'Salt', 'Salt', 'The body', '214,206,180', 'Earth', 'Fixed', 0.4, null]] as const)
  .map(([id, mark, name, what, col, element, mode, tempo, special]) => ({ kind: 'principle', id: id === 'mercury' ? 'spirit-mercury' : id, name, mark, element: null, q: null, line: what, foot: what, what: `${what} of the Work`, el: col, el2: col, sig: { element, planet: col, tempo, mode, force: 6, special } }));
// The seven principles, all in the temple's own light. Each one's weather moves at a pace of its own.
const NTH = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh'];
const KEY_PAGES: Door[] = KEYS.map((k, i) => ({ kind: 'key', key: k, id: k, name: KEY[k].name, mark: k, element: null, q: null, line: KEY[k].does, foot: KEY[k].does, what: `The ${NTH[i]} principle`, el: '110,255,190', el2: '214,255,236', sig: { element: 'Air', planet: '60,190,140', tempo: 0.5 + i * 0.1, mode: 'Fixed', force: 5, special: null } }));
// The four stages of the Work. Each page's weather is its element's matter under the trump that
// pictures it: Death's ash for the blackening, the Star's poured water for the whitening, the Sun for the dawn, and
// the World's wreath for the red stone.
const ROMAN = ['I', 'II', 'III', 'IV'];
const STAGE_SKY: [Element, string, string, number, Signature['mode'], number, string][] = [
  ['Earth', '124,112,156', '186,178,204', 0.45, 'Fixed', 13, 'Saturn · lead · the crow'],
  ['Water', '196,214,255', '240,246,255', 0.7, 'Mutable', 17, 'The Moon · silver · the dove'],
  ['Air', '255,200,84', '255,232,150', 1, 'Cardinal', 19, 'The rising Sun · the dawn'],
  ['Fire', '255,74,40', '255,160,96', 1.2, 'Fixed', 21, 'The Sun · gold · the phoenix'],
];
const STAGE_PAGES: Door[] = STAGE_GUIDES.map((s, i) => { const [element, el, el2, tempo, mode, special, foot] = STAGE_SKY[i];
  return { kind: 'stage', stage: i, id: s.id, name: s.name, mark: s.id, element: null, q: null, line: s.line, foot, what: `Stage ${ROMAN[i]} of the Great Work · ${s.english.toLowerCase()}`, el, el2, sig: { element, planet: STAGES[i].glow.join(','), tempo, mode, force: 7, special } }; });
const PAGES: Door[] = [...DOORS, ...METAL_PAGES, ...PRINCIPLE_PAGES, ...STAGE_PAGES, ...KEY_PAGES];
/** The pages a page's arrows turn through: the four stages, the five elements, the seven metals, the Three Essentials or the seven principles. */
const groupOf = (d: Door) => (d.kind === 'metal' ? METAL_PAGES : d.kind === 'principle' ? PRINCIPLE_PAGES : d.kind === 'stage' ? STAGE_PAGES : d.kind === 'key' ? KEY_PAGES : DOORS);
/** The name of a door's jewel (public/signs), for all but the stages. */
const gemOf = (d: Door) => d.name.toLowerCase();
const artId = (d: Door) => (d.kind === 'principle' && d.id === 'spirit-mercury' ? 'mercury' : d.kind ? d.id : d.element ? d.id : 'spirit');
const QUALITY: Record<Quality, string> = {
  Hot: 'Heat is active: it expands, lifts and stirs things into motion.',
  Cold: 'Cold is active too: it contracts, settles and draws things together.',
  Wet: 'The wet is yielding: it flows, mingles and takes the shape of its vessel.',
  Dry: 'The dry is firm: it keeps its own shape and holds its edges.',
};
const LESSONS = ['elements', 'signs', 'cards', 'metals', 'work', 'spreads', 'decans', 'hours', 'chart', 'together'];

const TAU = Math.PI * 2;
/** The figure engraved behind every sign: circle, squares and triangles nested as in an old woodcut, with a slow ring of degrees round it. */
function engraving(): string {
  const tri = (r: number, up: boolean) => { const a = up ? -90 : 90; return [0, 120, 240].map((d, k) => { const t = ((a + d) * Math.PI) / 180; return `${k ? 'L' : 'M'}${(Math.cos(t) * r).toFixed(1)} ${(Math.sin(t) * r).toFixed(1)}`; }).join(' ') + ' Z'; };
  const ticks = Array.from({ length: 72 }, (_, k) => { const t = (k * 5 * Math.PI) / 180, r0 = k % 6 ? 96 : 92; return `M${(Math.cos(t) * r0).toFixed(1)} ${(Math.sin(t) * r0).toFixed(1)} L${(Math.cos(t) * 100).toFixed(1)} ${(Math.sin(t) * 100).toFixed(1)}`; }).join(' ');
  const line = (d: string, n: number) => `<path d="${d}" pathLength="1" style="--i:${n}"/>`, ring = (r: number, n: number) => line(`M0 ${-r} a${r} ${r} 0 1 0 .01 0 Z`, n);
  return `<svg class="engr" viewBox="-104 -104 208 208" aria-hidden="true"><g class="spin"><path class="tk" d="${ticks}"/>${ring(100, 5)}${ring(91, 5)}</g>
    ${line(tri(91, true), 4)}${line(tri(91, false), 4)}${ring(60, 3)}<g class="spin back">${line('M-42 -42 H42 V42 H-42 Z', 2)}${line('M0 -59.4 L59.4 0 L0 59.4 L-59.4 0 Z', 2)}</g>${ring(42, 1)}
    ${[0, 90, 180, 270].map((a) => `<circle class="dot" cx="${(Math.cos((a * Math.PI) / 180) * 76).toFixed(1)}" cy="${(Math.sin((a * Math.PI) / 180) * 76).toFixed(1)}" r="1.6"/>`).join('')}</svg>`;
}
// one strip of gold leaf for every sign on the page to be drawn in, with a sheen that crosses it slowly
document.body.insertAdjacentHTML('beforeend', `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><linearGradient id="leaf" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="160" y2="110" spreadMethod="repeat">
  <stop offset="0" stop-color="#b98a30"/><stop offset=".22" stop-color="#e6bd5c"/><stop offset=".4" stop-color="#ffe89a"/><stop offset=".5" stop-color="#ffffff"/><stop offset=".6" stop-color="#ffe89a"/><stop offset=".78" stop-color="#e6bd5c"/><stop offset="1" stop-color="#b98a30"/>
  ${matchMedia('(prefers-reduced-motion: reduce)').matches ? '' : '<animateTransform attributeName="gradientTransform" type="translate" from="0 0" to="160 110" dur="4.5s" repeatCount="indefinite"/>'}</linearGradient></defs></svg>`);
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const $ = <T extends HTMLElement = HTMLElement>(s: string) => document.querySelector<T>(s)!;
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const lite = matchMedia('(max-width: 760px), (pointer: coarse)').matches || (navigator.hardwareConcurrency ?? 8) <= 4;
const canvas = $<HTMLCanvasElement>('.atmo'), g = canvas.getContext('2d', { alpha: false })!;
const nav = $('.portals.elems'), stageNav = $('.portals.stages'), view = $('.el-view'), body = document.body;
const atmo = new Atmosphere($<HTMLCanvasElement>('.atmo2'));

$('.gate .sc-in').innerHTML = sceneStill('gate');
// the guide's next lesson not yet passed, if the reader has begun them
try { const p = loadProgress(), next = LESSONS.find((id) => !p.lessons[id]?.done); if (next) $<HTMLAnchorElement>('[data-k="lesson"]').href = `./#p=alchemy&g=lessons/${next}`; } catch { /* no storage */ }

// ---- what each door holds: a stage's vessel with the Stone beside it, or the door's own sign as a solid thing, and what is so today ----
const today = new Date();
const inSign = (b: BodyId) => `${b === 'sun' || b === 'moon' ? 'The ' : ''}${BODIES[b].name} is in ${signOf(geo(b, today).lon).name} today`;
/** The planet each stage is worked under, for the line that says where it stands today. */
const STAGE_BODY: BodyId[] = ['saturn', 'moon', 'sun', 'sun'];
const pic = (inner: string, seal = '') => `<span class="v-pic live">${inner}${seal && `<i class="seal">${seal}</i>`}</span>`;
/** An element's share of today's sky and the planets that make it, or all four shares together for the Aether. */
function skyShare(d: Door): string {
  const b = skyBalance(today), pct = (e: Element) => (b.total ? Math.round((b.score[e] / b.total) * 100) : 0);
  const bar = (list: Door[]) => `<span class="v-bar" aria-hidden="true">${list.map((o) => `<u style="--el:${o.el};--el2:${o.el2};--w:${pct(o.element!)}%"></u>`).join('')}</span>`;
  if (!d.element) return `<span class="v-live">${bar(DOORS.filter((o) => o.element))}<span>${strongest(b)} is strongest in the sky today</span></span>`;
  const ids = b.who[d.element] as BodyId[];
  return `<span class="v-live">${bar([d])}<span>${pct(d.element)}% of the sky today</span>${ids.length ? `<span class="v-who" role="img" aria-label="${ids.map((id) => BODIES[id].name).join(', ')}">${ids.map((id) => `<em>${BODIES[id].glyph}\ufe0e</em>`).join('')}</span>` : ''}</span>`;
}
// the four stages, each door holding its own vessel, with the Stone as it is by then
stageNav.innerHTML = STAGE_PAGES.map((d, i) => `<a class="portal st-door" href="#${d.id}" data-page="${d.id}" style="--el:${d.el};--el2:${d.el2};--n:${i}">
    <span class="fan big">${engraving()}${pic(eggPic(VESSELS[i], true), stonePic(VESSELS[i]))}</span>
    <span class="p-txt"><small class="lbl">Stage ${ROMAN[i]} · ${STAGE_GUIDES[i].colour}</small><b>${d.name}</b><i>${d.line}</i><small class="lbl cnt">${d.foot}</small><span class="v-live"><span>${inSign(STAGE_BODY[i])}</span></span></span>
    <span class="enter lbl" aria-hidden="true">Enter ›</span></a>`).join('');
nav.innerHTML = DOORS.map((d, i) => `<a class="portal" href="#${d.id}" data-i="${i}" style="--el:${d.el};--el2:${d.el2};--n:${i + 2}">
    <span class="fan big">${engraving()}${pic(signPic(d.id as El | 'aether'))}</span>
    <span class="p-txt"><small class="lbl">${d.q ? d.q.join(' · ') : 'The fifth'}</small><b>${d.name}</b><i>${d.line}</i><small class="lbl cnt">${d.foot}</small>${skyShare(d)}</span>
    <span class="enter lbl" aria-hidden="true">Enter ›</span></a>`).join('');
// the seven principles, each by its drawing
$('.keys').innerHTML = KEY_PAGES.map((d, i) => `<a class="tile key" href="#${d.id}" data-page="${d.id}" style="--el:${d.el};--el2:${d.el2};--n:${i}"><span class="v-pic">${keySvg(d.key!, true)}</span><span class="t-txt"><b>${d.name}</b><small>${d.line}</small></span></a>`).join('');
// the seven metals, each under its planet's light, and the Three Essentials
const weekday = today.toLocaleDateString('en-GB', { weekday: 'long' }), isToday = (d: Door) => BODIES[d.body!].day === weekday;
$('.metals').innerHTML = METAL_PAGES.map((d, i) => `<a class="tile${isToday(d) ? ' now' : ''}" href="#${d.id}" data-page="${d.id}" style="--el:${d.el};--el2:${d.el2};--n:${i}">${pic(signPic(d.id as Metal))}<span class="t-txt"><b>${d.name}</b><small>${d.foot} in ${signOf(geo(d.body!, today).lon).name}</small>${isToday(d) ? `<small class="v-day">Today’s metal</small>` : ''}</span></a>`).join('');
$('.principles').innerHTML = PRINCIPLE_PAGES.map((d, i) => `<a class="tile wide" href="#${d.id}" data-page="${d.id}" style="--el:${d.el};--el2:${d.el2};--n:${i}">${pic(signPic(d.name.toLowerCase() as Prin))}<span class="t-txt"><b>${d.name}</b><small>${d.foot}</small><small class="v-does">${PRINCIPLES[d.name.toLowerCase() as Prin].does}</small></span></a>`).join('');
const rowsSeen = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) { e.target.classList.add('in'); rowsSeen.unobserve(e.target); } }, { threshold: 0.2 });
document.querySelectorAll('.row').forEach((r) => rowsSeen.observe(r));

// every door on the page: the five elements first, each with its weather, then the four stages, each with its scene
const doors = [...nav.querySelectorAll<HTMLAnchorElement>('.portal'), ...stageNav.querySelectorAll<HTMLAnchorElement>('.portal')], marks = doors.map((d) => d.querySelector<HTMLElement>('.fan .v-pic')!);
const weather = DOORS.map((d) => new Weather(d.sig, lite));
const shade = doors.map(() => 0);
let hot = -1;
doors.forEach((d, i) => {
  d.addEventListener('pointerenter', () => { hot = i; }); d.addEventListener('pointerleave', () => { if (hot === i) hot = -1; });
  d.addEventListener('focus', () => { hot = i; }); d.addEventListener('blur', () => { if (hot === i) hot = -1; });
});

// ---- an element's own page ----------------------------------------------------------------------------------
let cur = -1; // which element's page is open; -1 is the five doors
let ready = false; // the first page is drawn
let journey: (() => void) | null = null; // a stage's journey, while its page is open (./journey.ts)
/** How old a teaching is and who says so, as the lessons label it, already open. */
const labelHtml = (f: From) => `<div class="ky-from"><span class="k-era era-${f.era}">${ERA[f.era]}</span><p>${esc(f.note)}</p>${f.src ? `<a href="${SOURCES[f.src].url}" target="_blank" rel="noopener">${esc(SOURCES[f.src].title)}</a>` : ''}</div>`;
/** Whether the learner may begin in the Hall, where the seven are taught. Someone new may not, and showWay finds out for everyone else. */
let hallOpen = false;
const wayHtml = () => `<nav class="more"><a class="main" href="hermetics-temple.html#r=hall">${hallOpen ? 'Learn' : 'See'} it in the temple</a>${hallOpen ? '' : '<p>The Gate comes first. Its last lesson opens the Hall, where this is taught.</p>'}</nav>`;
/** A principle's own page: what its book says, one everyday scene, and the other six. */
function keyHtml(d: Door): string {
  const k = d.key!, at = KEY_PAGES.indexOf(d), { line, scene } = keyFrom(k), step = (n: number) => KEY_PAGES[(at + n + 7) % 7].name;
  return `<header class="bar"><a class="lbl back" href="#">← Hermetics</a><span class="lbl count">${at + 1} / 7</span></header>
    <div class="el-stage"><div class="el-emb">${keySvg(k, true)}</div><p class="el-q">${d.what}</p><h1 id="el-name" tabindex="-1">${d.name}</h1><p class="el-kick">${esc(d.line)}</p></div>
    <main class="el-read"><article class="panel"><h2>What the book says</h2><blockquote>“${esc(KEY[k].says.replace(/\.$/, ''))}.”</blockquote>${labelHtml(line)}</article>
      <article class="panel"><h2>An everyday scene</h2><p class="ky-scene">${esc(KEY[k].scenes[0])}</p>${labelHtml(scene)}</article>
      <nav class="ky-turn" aria-label="The other principles">${[-1, 1].map((n) => `<button data-step="${n}" aria-describedby="el-name"><small>${n < 0 ? 'Before' : 'Next'}</small><b>${step(n)}</b></button>`).join('')}</nav>
      ${wayHtml()}</main>`;
}
function viewHtml(i: number): string {
  if (PAGES[i].kind === 'key') return keyHtml(PAGES[i]);
  const d = PAGES[i], group = groupOf(d), art = (d.kind === 'stage' ? WORK_ARTICLES : d.kind ? PRINCIPLE_ARTICLES : ELEMENT_ARTICLES).find((a) => a.id === artId(d));
  const sg = d.kind === 'stage' ? STAGE_GUIDES[d.stage!] : null;
  const panel = (h: string, inner: string, cls = '') => `<article class="panel ${cls}"><header><h2>${esc(h)}</h2></header>${inner}</article>`;
  let made = '';
  if (d.kind === 'metal') {
    const b = d.body!, m = METALS[b], trump = DECK.find((c) => c.slug === m.trump)!;
    made = panel('Its planet, its day and its card', `<div class="arts three"><div class="art">${bodySigil(b)}<b>${BODIES[b].name}</b><small class="lbl">Its planet</small></div>
      <div class="art"><span class="day">${esc((BODIES[b].day ?? '').slice(0, 3))}</span><b>${esc(BODIES[b].day ?? '')}</b><small class="lbl">Its day</small></div>
      <a class="art suit" href="deck.html#${m.trump}"><img src="tarot/${m.trump}.webp" alt="" loading="lazy"/><b>${esc(trump.title)}</b><small class="lbl">Its trump ›</small></a></div>
      <p class="opp">Its virtue: ${esc(m.virtue)}.</p>`);
    made += `<article class="panel live" data-live><header><h2>${BODIES[b].name} in the sky, and in you</h2></header><div class="live-in"><p class="dim">Reading the sky…</p></div></article>`;
  } else if (sg) {
    made = journeyHtml(d.stage!, STAGE_PAGES.map((o) => ({ id: o.id, name: o.name, el: o.el, el2: o.el2 })));
  } else if (d.kind === 'principle') {
    made = panel('The three together', `<div class="arts three">${PRINCIPLE_PAGES.map((o) => `<button class="art${o === d ? ' here' : ''}" data-to="${o.id}" style="--el:${o.el};--el2:${o.el2}">${gem(gemOf(o))}<b>${o.name}</b><small class="lbl">${o.foot}</small></button>`).join('')}</div>
      <p class="opp">Everything, the alchemists said, is made of these three: a soul that burns, a spirit that moves, and a body that stays.</p>`);
  } else if (d.q && d.element) {
    const shares = (q: Quality) => DOORS.find((o) => o !== d && o.q?.includes(q))!, opp = DOORS.find((o) => o.q && !o.q.some((q) => d.q!.includes(q)))!;
    made = panel('The two qualities it is made of', `<div class="quals">${d.q.map((q) => `<div class="qual"><b>${q}</b><p>${QUALITY[q]}</p><button class="lbl" data-to="${shares(q).id}">${gem(gemOf(shares(q)))}Shared with ${shares(q).name} ›</button></div>`).join('')}</div>
      <p class="opp">Its opposite is <button data-to="${opp.id}">${opp.name}</button>, which is ${opp.q!.join(' and ').toLowerCase()}: the two share nothing, so one cannot turn into the other without passing through a neighbour.</p>`);
    const signs = SIGNS.map((s, n) => ({ s, n })).filter((x) => x.s.element === d.element);
    made += panel('Across the three arts', `<div class="arts">${signs.map(({ s, n }) => `<div class="art">${signSigil(n)}<b>${s.name}</b><small class="lbl">${s.modality}</small></div>`).join('')}
      <a class="art suit" href="suit.html#${d.suit![1]}"><img src="tarot/${d.suit![1]}-01.webp" alt="" loading="lazy"/><b>${d.suit![0]}</b><small class="lbl">Its suit ›</small></a></div>`);
  } else {
    made = panel('The four it is hidden in', `<div class="arts">${DOORS.filter((o) => o.element).map((o) => `<button class="art" data-to="${o.id}" style="--el:${o.el};--el2:${o.el2}">${gem(gemOf(o))}<b>${o.name}</b><small class="lbl">${o.q!.join(' · ')}</small></button>`).join('')}</div>`);
  }
  if (!d.kind) made += `<article class="panel live" data-live><header><h2>${d.element ? `${d.name} in the sky, and in you` : 'The four in the sky, and in you'}</h2></header><div class="live-in"><p class="dim">Reading the sky…</p></div></article>`;
  const prose = sg ? '' : (art?.body ?? []).map((b) => panel(b.h ?? d.name, b.p.map((p) => `<p>${esc(p)}</p>`).join(''), 'prose')).join('');
  // the rest of its company, each by its jewel (the principles, the Aether and the stages have theirs above)
  const kin = d.kind === 'metal' || d.element ? panel(d.kind ? 'The seven metals' : 'The five elements', `<div class="kin">${group.map((o) => `<button data-to="${o.id}"${o === d ? ' class="here" aria-current="page"' : ''} style="--el:${o.el};--el2:${o.el2}">${gem(gemOf(o))}<b>${o.name}</b></button>`).join('')}</div>`) : '';
  return `<header class="bar"><a class="lbl back" href="#">← Hermetics</a><span class="lbl count">${group.indexOf(d) + 1} / ${group.length}</span></header>
    <div class="el-stage">
      <div class="el-emb">${engraving()}${sg ? vesselHero(VESSELS[d.stage!]) : jewelHero(gemOf(d))}</div>
      <p class="lbl el-q">${d.what ?? (d.q ? d.q.join(' · ') : 'The fifth element')}</p>
      <h1 id="el-name" tabindex="-1">${d.name}</h1>
      <p class="el-kick">${esc(sg?.kicker ?? art?.kicker ?? d.line)}</p>
      ${art?.keywords ? `<p class="lbl el-keys">${esc(art.keywords).replace(/ · /g, '\u00a0· ')}</p>` : ''}
      <div class="ctl"><button class="nav" data-step="-1" aria-label="Previous"><svg viewBox="0 0 24 12" aria-hidden="true"><path d="M6 1L1 6l5 5M1 6h23"/></svg></button><button class="nav" data-step="1" aria-label="Next"><svg viewBox="0 0 24 12" aria-hidden="true"><path d="M18 1l5 5-5 5M23 6H0"/></svg></button></div>
      <div class="hint lbl" aria-hidden="true"><span>Read on</span><i></i></div>
    </div>
    <main class="el-read">${made}${prose}${kin}
      <nav class="more"><a class="main lbl" href="./#p=alchemy&g=${d.kind === 'metal' ? 'metals' : d.kind === 'principle' ? 'principles' : d.kind === 'stage' ? 'work' : 'elements'}/${artId(d)}">Detailed view ›</a>${sg ? '<a class="quiet lbl" href="./#work=1">The Great Work, live</a>' : ''}<a class="quiet lbl" href="./#p=alchemy">The Alchemy guide</a></nav>
    </main>`;
}
/** The live panel: which planets stand in this element's signs today, and how much of it is in the reader's own chart. */
async function fillLive(i: number) {
  const d = PAGES[i], now = new Date(), sky = skyBalance(now);
  if (d.kind === 'principle' || d.kind === 'stage' || d.kind === 'key') return;
  let mine: { b: Balance; name: string } | null = null, natal: number | null = null;
  try {
    const [{ buildChart, loadStore }, { loadProfile }] = await Promise.all([import('../natal'), import('../profile')]);
    const p = loadProfile(), store = loadStore(), birth = store.charts.find((c) => c.id === p.me) ?? (store.charts.length === 1 ? store.charts[0] : null);
    if (birth) { const c = buildChart(birth, store.system), pts: { id: string; lon: number }[] = c.placements.map((x) => ({ id: x.id, lon: x.lon })); if (c.asc !== null) pts.push({ id: 'asc', lon: c.asc }); mine = { b: balanceOf(pts), name: birth.name }; if (d.body) natal = c.placements.find((x) => x.id === d.body)?.lon ?? null; }
  } catch { /* no chart, or it cannot be read: the panel says so */ }
  const host = view.querySelector<HTMLElement>('[data-live] .live-in'); if (!host || cur !== i) return;
  if (d.kind === 'metal') {
    const b = d.body!, lon = geo(b, now).lon, sg = signOf(lon), back = b !== 'sun' && b !== 'moon' && speed(b, now) < 0, the = b === 'sun' || b === 'moon' ? 'The ' : '';
    host.innerHTML = `${skyRing(b, lon, d.id, natal)}<div class="live-col"><h3 class="lbl">In the sky today</h3><div class="whos"><span class="who"><b>${BODIES[b].glyph}</b> ${formatDegree(lon)}</span>${back ? '<span class="who"><b>℞</b> Retrograde</span>' : ''}</div>
      <p>${the}${BODIES[b].name} stands in ${sg.name}, ${/^[AEIOU]/.test(sg.element) ? 'an' : 'a'} ${sg.element.toLowerCase()} sign${back ? ', and is moving backwards: a time to rework its metal, not to push it' : ''}. Its ${d.name.toLowerCase()} is being worked by ${sg.process.toLowerCase()}.</p></div>
      <div class="live-col"><h3 class="lbl">In your chart</h3>${natal !== null ? `<div class="whos"><span class="who"><b>${BODIES[b].glyph}</b> ${formatDegree(natal)}</span></div><p>You were born with ${the.toLowerCase()}${BODIES[b].name} in ${signOf(natal).name}: your ${d.name.toLowerCase()} is ${signOf(natal).element.toLowerCase()} by nature, and its work in you is ${esc(METALS[b].virtue)}.</p>` : `<p>Cast your birth chart to see where your own ${BODIES[b].name} stands.</p><a class="lbl go" href="./">Open Lumerian to cast it ›</a>`}</div>`;
    return;
  }
  const pct = (b: Balance, e: Element) => (b.total ? Math.round((b.score[e] / b.total) * 100) : 0);
  const bars = (b: Balance) => `<ul class="bars">${ELEMENTS.map((e) => { const o = DOORS.find((x) => x.element === e)!; return `<li class="${e === d.element ? 'me' : ''}" style="--el:${o.el};--el2:${o.el2};--w:${pct(b, e)}%"><span>${e}</span><i><u></u></i><em>${pct(b, e)}%</em></li>`; }).join('')}</ul>`;
  const who = (ids: string[]) => ids.map((id) => id === 'asc' ? '<span class="who"><b>AC</b> Ascendant</span>' : `<span class="who"><b>${BODIES[id as BodyId].glyph}</b> ${BODIES[id as BodyId].name}${d.element ? '' : ''}</span>`).join('');
  let html = '<div class="live-col"><h3 class="lbl">In the sky today</h3>';
  if (d.element) {
    const ids = sky.who[d.element];
    html += bars(sky) + (ids.length ? `<div class="whos">${ids.map((id) => `<span class="who"><b>${BODIES[id as BodyId].glyph}</b> ${BODIES[id as BodyId].name} <small>in ${signOf(geo(id as BodyId, now).lon).name}</small></span>`).join('')}</div>` : `<p>No planet stands in ${/^[AEIOU]/.test(d.name) ? 'an' : 'a'} ${d.name} sign today.</p>`);
    html += `<p class="dim">${d.name} carries ${pct(sky, d.element)}% of the sky’s weight today${strongest(sky) === d.element ? ': it is the strongest element now' : weakest(sky) === d.element ? ': it is the weakest element now' : ''}.</p>`;
  } else html += bars(sky) + `<p class="dim">The sky leans to ${strongest(sky)} today, and is lightest in ${weakest(sky)}.</p>`;
  html += '</div><div class="live-col"><h3 class="lbl">In your chart</h3>';
  if (mine) {
    const b = mine.b;
    html += bars(b);
    if (d.element) html += `<p>${strongest(b) === d.element ? `You lead with ${d.name}: it is the strongest element in your chart.` : weakest(b) === d.element ? (b.score[d.element] === 0 ? `There is no ${d.name} in your chart: it is the element to bring in on purpose.` : `${d.name} is the weakest element in your chart: the one to bring in on purpose.`) : `${d.name} is ${pct(b, d.element)}% of your chart.`}</p>${b.who[d.element].length ? `<div class="whos">${who(b.who[d.element])}</div>` : ''}`;
    else html += `<p>You lead with ${strongest(b)} and carry least ${weakest(b)}.</p>`;
  } else html += `<p>Cast your birth chart to see how much ${d.element ? d.name : 'of each element'} you carry.</p><a class="lbl go" href="./">Open Lumerian to cast it ›</a>`;
  host.innerHTML = html + '</div>';
}
const seen = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) { e.target.classList.add('in'); seen.unobserve(e.target); } }, { threshold: 0.14 });
function aim() {
  const r = view.querySelector<HTMLElement>('.el-emb')?.getBoundingClientRect(); if (!r || !r.width) return;
  atmo.cx = (r.left + r.width / 2) / innerWidth; atmo.cy = (r.top + r.height / 2) / innerHeight; card.w = r.width * 0.62; card.h = r.height * 0.9;
}
/** Opens an element's page. With flood, its weather spreads over the one before; without, it is simply there. */
function openElement(i: number, flood: boolean) {
  const d = PAGES[i]; cur = i;
  view.hidden = false; view.style.setProperty('--el', d.el); view.style.setProperty('--el2', d.el2);
  view.classList.remove('on'); view.innerHTML = viewHtml(i);
  body.classList.add('elem'); body.classList.remove('leaving'); doors.forEach((x) => x.classList.remove('chosen'));
  view.classList.toggle('stage-view', d.kind === 'stage'); view.classList.toggle('key-view', d.kind === 'key');
  document.title = `${d.name} · Hermetics · Lumerian`;
  scrollTo(0, 0); aim(); atmo.hush = 0; atmo.set(d.sig, !flood);
  mountHero(view, still);
  view.querySelectorAll('.panel').forEach((p) => seen.observe(p));
  journey?.(); journey = d.kind === 'stage' ? mountJourney(view) : null;
  void fillLive(i);
  if (ready) view.querySelector<HTMLElement>('h1')!.focus({ preventScroll: true }); // the page opened at an address moves no focus
  requestAnimationFrame(() => requestAnimationFrame(() => { aim(); view.classList.add('on'); }));
}
function openHall() {
  journey?.(); journey = null;
  cur = -1; going = null; view.hidden = true; view.innerHTML = '';
  body.classList.remove('elem', 'leaving'); document.querySelectorAll('.chosen').forEach((x) => x.classList.remove('chosen'));
  document.title = 'Hermetics · Lumerian'; scrollTo(0, 0); start();
}
/** The page a step along from the open one, within its own group. */
function beside(step: number) { const grp = groupOf(PAGES[cur]); return PAGES.indexOf(grp[(grp.indexOf(PAGES[cur]) + step + grp.length) % grp.length]); }
const fromHash = () => PAGES.findIndex((d) => d.id === location.hash.slice(1));
function route(flood = false) { const i = fromHash(); if (i < 0) { if (cur >= 0 || going) openHall(); } else if (i !== cur) openElement(i, flood && cur >= 0); }
addEventListener('hashchange', () => route(true));
view.addEventListener('click', (e) => {
  const b = (e.target as HTMLElement).closest<HTMLElement>('[data-step], [data-to]'); if (!b) return;
  const i = b.dataset.to ? PAGES.findIndex((d) => d.id === b.dataset.to) : beside(Number(b.dataset.step));
  history.replaceState(null, '', `#${PAGES[i].id}`); openElement(i, true);
});
addEventListener('keydown', (e) => {
  if (cur < 0) return;
  if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { const i = beside(e.key === 'ArrowRight' ? 1 : -1); history.replaceState(null, '', `#${PAGES[i].id}`); openElement(i, true); }
  else if (e.key === 'Escape') location.hash = '';
});
let ticking = false;
addEventListener('scroll', () => {
  if (cur < 0 || ticking) return; ticking = true;
  requestAnimationFrame(() => { ticking = false; atmo.hush = Math.min(1, scrollY / (innerHeight * 0.7)); aim(); atmo.nudge(); });
}, { passive: true });
addEventListener('resize', () => { if (cur >= 0) { aim(); atmo.nudge(); } else if (still) frame(performance.now()); });

// ---- the flood from a door ------------------------------------------------------------------------------------
let going: { i: number; x: number; y: number; k: number; w: Weather } | null = null;
$('.hall').addEventListener('click', (e) => {
  const a = (e.target as HTMLElement).closest<HTMLAnchorElement>('.portal, .tile'); if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
  if (still) return; // no animation: the address changes and the page simply opens
  e.preventDefault(); if (going) return;
  const i = a.dataset.page ? PAGES.findIndex((d) => d.id === a.dataset.page) : Number(a.dataset.i), r = a.getBoundingClientRect();
  going = { i, x: e.clientX || r.left + r.width / 2, y: e.clientY || r.top + r.height / 2, k: 0, w: new Weather(PAGES[i].sig, lite) };
  a.classList.add('chosen'); body.classList.add('leaving');
});

// ---- drawing the doors ------------------------------------------------------------------------------------------
let w = 0, h = 0, dpr = 1, raf = 0, last = 0, t = 0;
function size() {
  const cw = canvas.clientWidth, ch = canvas.clientHeight, d = Math.min(lite ? 1.25 : 1.5, devicePixelRatio || 1);
  if (cw === w && ch === h && d === dpr) return;
  w = cw; h = ch; dpr = d; canvas.width = Math.round(w * d); canvas.height = Math.round(h * d);
}
function frame(ms: number) {
  size(); if (!w) return;
  const dt = still ? 0 : Math.min(0.05, (ms - (last || ms)) / 1000); last = ms; t += dt;
  g.setTransform(dpr, 0, 0, dpr, 0, 0); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
  g.fillStyle = '#0a0705'; g.fillRect(0, 0, w, h);
  doors.forEach((el, i) => {
    const r = el.getBoundingClientRect(); if (r.bottom < 0 || r.top > h || r.width < 2) return;
    const f = marks[i].getBoundingClientRect(), rad = parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0;
    shade[i] += ((hot >= 0 && hot !== i ? 1 : 0) - shade[i]) * Math.min(1, dt * 5 || 1);
    g.save(); g.beginPath();
    if (g.roundRect) g.roundRect(r.left, r.top, r.width, r.height, rad); else g.rect(r.left, r.top, r.width, r.height);
    g.clip(); g.translate(r.left, r.top);
    const mx = f.left + f.width / 2 - r.left, my = f.top + f.height / 2 - r.top;
    if (i >= DOORS.length) { // a stage: the Stone's own light, held at its stage, with its ash, flakes, motes or embers
      g.fillStyle = '#040303'; g.fillRect(0, 0, r.width, r.height);
      stageScene({ g, w: r.width, h: r.height, cx: mx, cy: my, size: f.width * 1.05, t, dt, lite }, i - DOORS.length);
      const dark = g.createRadialGradient(mx, my, f.width * 0.3, mx, my, Math.max(r.width, r.height) * 0.95);
      dark.addColorStop(0, 'rgba(5,4,3,0)'); dark.addColorStop(0.45, 'rgba(5,4,3,.2)'); dark.addColorStop(1, 'rgba(4,3,3,.6)');
      g.fillStyle = dark; g.fillRect(0, 0, r.width, r.height);
      if (shade[i] > 0.01) { g.fillStyle = `rgba(2,3,6,${0.42 * shade[i]})`; g.fillRect(0, 0, r.width, r.height); }
      g.restore(); return;
    }
    const ring = r.width > r.height * 1.4 ? 0.62 : 1; card.w = f.width * 0.88 * ring; card.h = f.width * 1.36 * ring; // the Aether's wreath stays inside a wide, short door
    weather[i].draw(g, r.width, r.height, f.left + f.width / 2 - r.left, f.top + f.height / 2 - r.top, t, dt, 1);
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
    // alchemy is worked in the dark: the weather is only a glow behind the sign, and the rest of the door is night
    const dark = g.createRadialGradient(mx, my, f.width * 0.2, mx, my, Math.max(r.width, r.height) * 0.9);
    dark.addColorStop(0, 'rgba(5,4,3,.2)'); dark.addColorStop(0.3, 'rgba(5,4,3,.46)'); dark.addColorStop(1, 'rgba(4,3,3,.8)');
    g.fillStyle = dark; g.fillRect(0, 0, r.width, r.height);
    if (shade[i] > 0.01) { g.fillStyle = `rgba(2,3,6,${0.42 * shade[i]})`; g.fillRect(0, 0, r.width, r.height); }
    g.restore();
  });
  if (going) {
    going.k = Math.min(1, going.k + dt / 1.25);
    const k = going.k * going.k * (3 - 2 * going.k), R = k * Math.hypot(Math.max(going.x, w - going.x), Math.max(going.y, h - going.y)) * 1.06;
    card.w = Math.min(300, w * 0.6); card.h = card.w * 1.2;
    g.save(); g.beginPath(); g.arc(going.x, going.y, R, 0, TAU); g.clip();
    going.w.draw(g, w, h, w * 0.5, h * 0.36, t, dt, 1);
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
    const veil = g.createRadialGradient(w * 0.5, h * 0.36, 0, w * 0.5, h * 0.36, Math.hypot(w, h) * 0.6); veil.addColorStop(0, 'rgba(5,4,3,.38)'); veil.addColorStop(0.36, 'rgba(5,4,3,.76)'); veil.addColorStop(1, 'rgba(4,3,3,.94)');
    g.fillStyle = veil; g.fillRect(0, 0, w, h);
    g.restore(); g.globalAlpha = 1; g.globalCompositeOperation = 'lighter';
    const d = PAGES[going.i], fade = 1 - going.k * going.k, edge = g.createRadialGradient(going.x, going.y, Math.max(0, R - 170), going.x, going.y, R + 30);
    edge.addColorStop(0, `rgba(${d.el},0)`); edge.addColorStop(0.7, `rgba(${d.el},${0.3 * fade})`); edge.addColorStop(0.83, `rgba(214,170,84,${0.9 * fade})`); edge.addColorStop(0.86, `rgba(255,240,200,${0.8 * fade})`); edge.addColorStop(1, `rgba(${d.el},0)`);
    g.fillStyle = edge; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'source-over';
    if (going.k >= 1) { const i = going.i; going = null; history.pushState(null, '', `#${PAGES[i].id}`); openElement(i, false); }
  }
}
function start() {
  if (still) { frame(performance.now()); return; }
  if (raf) return;
  const tick = (ms: number) => {
    if (document.hidden || cur >= 0) { raf = 0; return; } // an element's page has its own weather
    raf = requestAnimationFrame(tick);
    if (lite && ms - last < 30) return;
    frame(ms);
  };
  raf = requestAnimationFrame(tick);
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && cur < 0) start(); });
addEventListener('popstate', () => route(false));
if (still) { addEventListener('scroll', () => { if (cur < 0) frame(performance.now()); }, { passive: true }); addEventListener('load', () => { if (cur < 0) frame(performance.now()); }); new ResizeObserver(() => { if (cur < 0) frame(performance.now()); }).observe(document.querySelector('.hall')!); }
route(); ready = true; if (cur < 0) start();
requestAnimationFrame(() => requestAnimationFrame(() => body.classList.add('on')));

// the button says where this learner has reached. Nothing is saved here: what was open before is worked out on a copy
body.insertAdjacentHTML('afterbegin', shades());
const gate = $('.gate');
function showWay() {
  const s = workOf(learnOf(loadProgress())), fill = (sel: string, t: string) => { const el = gate.querySelector<HTMLElement>(sel)!; el.textContent = t; el.hidden = false; };
  if (!Object.keys(s.done).length) return;
  // all the lines are there at once, so that nothing moves when their words arrive
  if (!gate.querySelector('.gate-far')) { fill('.btn', 'Continue'); fill('.rm-at', '\u00a0'); fill('.rm-word', '\u00a0'); gate.querySelector('.gate-go')!.insertAdjacentHTML('beforeend', '<p class="gate-far"><i></i><span>\u00a0</span></p>'); }
  void Promise.all([import('../work/course'), import('../work/rooms')]).then(([course, rooms]) => {
    rooms.carry(s); hallOpen = rooms.opens('h2-1', s); const way = view.querySelector('.key-view .more'); if (way) way.outerHTML = wayHtml();
    const next = rooms.nextFor(s), all = course.LESSONS.length, got = course.LESSONS.filter((x) => s.done[x.id]).length;
    fill('.rm-at', rooms.levelOfWork(s.done)); fill('.rm-word', next ? `Next: ${next.title}` : 'Every lesson is finished. Practise to keep them bright.');
    fill('.gate-far span', `${got} of ${all} lessons finished`); gate.querySelector<HTMLElement>('.gate-far i')!.style.setProperty('--w', `${((got / all) * 100).toFixed(1)}%`);
    // and everything the lessons have already opened wears a tick
    const met = new Set<string>([...keysMet(s.done), ...course.stagesMet(s.done).map((k) => STAGE_PAGES[VESSELS.indexOf(k)].id), ...course.metEls(s.done).map((k) => (k === 'spirit' ? 'aether' : k)), ...course.metalsMet(s.done), ...course.prinsMet(s.done).map((k) => (k === 'mercury' ? 'spirit-mercury' : k))]);
    document.querySelectorAll<HTMLElement>('.portal, .tile').forEach((a) => { if (met.has(a.getAttribute('href')!.slice(1)) && !a.querySelector('.v-met')) a.insertAdjacentHTML('beforeend', '<span class="v-met" title="Learned in the temple">✓<span class="vh"> Learned</span></span>'); });
  }).catch(() => {});
}
showWay();
addEventListener('pageshow', (e) => { if (e.persisted) showWay(); }); // brought back whole by the browser's Back, after a lesson

keepFocusPlace();
arrowsAcross('.portal, .tile');
