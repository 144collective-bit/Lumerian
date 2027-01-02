// The Astrology page: one night sky, and five doors in it. Signs, Planets, Houses and Aspects each open on
// their own choice of pages, and every sign, planet, house and aspect has a page of its own: its figure
// drawing itself in starlight, what it is made of, where it stands today, and where it stands in the
// reader's own chart. The fifth door is that chart.
import '@fontsource/cinzel/latin-400.css';
import '@fontsource/cinzel/latin-500.css';
import '@fontsource/inter/latin-400.css';
import '@fontsource/inter/latin-600.css';
import './astrology.css';
import './astroHall.css';
import './astroIn.css';
import '../pageHeader.css';
import { StarField } from '../starfield';
import { signSigil, elementSigil, constellation, dial } from './sigils';
import { SIGNS, BODIES, signOf, formatDegree, type Element } from '../correspondences';
import { METALS, type Classical } from '../alchemy';
import { geo, speed, aspects, moonInfo, ASPECT_TYPES, type BodyId } from '../ephemeris';
import type { Orb } from './orb';
import type { Article } from '../guide/types';
import type { Chart, ChartAspect } from '../natal';
import { signsLine, planetsLine, aspectsLine, housesLine, chartLine, kindLine, off, type Near } from './astroLive';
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
/** The same colour with the milk taken out of it, for grounds that fade to near black. */
const rich = (c: string) => { const v = c.split(',').map(Number), low = Math.min(...v) * 0.6; return v.map((x) => Math.min(255, Math.round((x - low) * 1.25))).join(','); };
const hex = (n: number) => `${(n >> 16) & 255},${(n >> 8) & 255},${n & 255}`;
const fact = (a: Article | undefined, k: string) => a?.facts?.find((f) => f[0] === k)?.[1] ?? '';
const an = (w: string) => (/^[AEIOU]/i.test(w) ? 'an' : 'a');

const EL: Record<Element, string> = { Fire: '255,150,112', Earth: '132,214,160', Air: '240,220,150', Water: '110,160,255' };
const TEN: BodyId[] = ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto'];
const LIGHT: Record<string, string> = { sun: '255,200,110', moon: '200,214,255', mercury: '214,206,180', venus: '240,214,170', mars: '255,124,92', jupiter: '232,190,150', saturn: '226,204,150', uranus: '150,226,236', neptune: '110,150,255', pluto: '206,176,196' };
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
let prose: Promise<void> | null = null, ready = false;
const loadProse = () => (prose ??= Promise.all([import('../guide/astro-signs'), import('../guide/astro-planets'), import('../guide/astro-houses')])
  .then(([s, p, h]) => { ITEMS = build({ signs: s.SIGN_ARTICLES, planets: p.PLANETS, houses: h.HOUSES, aspects: h.ASPECTS }); ready = true; })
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

// ---- figures, each drawn line by line ---------------------------------------------------------------------------
const P = (deg: number, r: number) => { const a = (deg * Math.PI) / 180; return `${(Math.cos(a) * r).toFixed(1)} ${(Math.sin(a) * r).toFixed(1)}`; };
const xy = (deg: number, r: number) => { const a = (deg * Math.PI) / 180; return `x="${(Math.cos(a) * r).toFixed(1)}" y="${(Math.sin(a) * r).toFixed(1)}"`; };
const ring = (r: number, i = 0, cls = '') => `<circle class="ln ${cls}" r="${r}" pathLength="1" style="--i:${i}"/>`;
const ln = (d: string, i = 0, cls = '') => `<path class="ln ${cls}" d="${d}" pathLength="1" style="--i:${i}"/>`;
const poly = (n: number, r: number, from: number) => Array.from({ length: n }, (_, k) => `${k ? 'L' : 'M'}${P(from + (k * 360) / n, r)}`).join(' ') + ' Z';
/** A group that turns slowly about the middle of its figure. */
const spin = (inner: string, secs: number, from = 0, cls = '') => `<g${cls ? ` class="${cls}"` : ''} transform="rotate(${from})">${still ? '' : `<animateTransform attributeName="transform" type="rotate" from="${from}" to="${from + (secs < 0 ? -360 : 360)}" dur="${Math.abs(secs)}s" repeatCount="indefinite"/>`}${inner}</g>`;
const fig = (cls: string, inner: string, label: string) => `<svg class="fig ${cls}" viewBox="-104 -104 208 208" role="img" aria-label="${label}">${inner}</svg>`;

/** One coloured piece of a ring, from angle `a` back round to `b`. */
const sec = (a: number, b: number, r0: number, r1: number, col: string, cls = '') => `<path class="sec ${cls}" d="M${P(a, r1)} A${r1} ${r1} 0 0 0 ${P(b, r1)} L${P(b, r0)} A${r0} ${r0} 0 0 1 ${P(a, r0)} Z" style="fill:rgb(${col})"/>`;
const signCol = (k: number) => EL[SIGNS[k].element];

/** The zodiac: twelve signs round a ring, and the four triangles that join the signs of one element. */
function wheelFig(): string {
  let s = `${ring(98)}${ring(76, 1)}`, t = '';
  for (let k = 0; k < 12; k++) s += sec(180 - k * 30, 150 - k * 30, 76, 98, signCol(k), signOf(SKY[0].lon) === SIGNS[k] ? 'lit' : '') + ln(`M${P(k * 30, 76)} L${P(k * 30, 98)}`, 2) + `<text class="gl" ${xy(-(k * 30 + 15) + 180, 87)} style="--i:${k}">${SIGNS[k].glyph}</text>`;
  for (let k = 0; k < 72; k++) if (k % 6) s += `<path class="tk" d="M${P(k * 5, 76)} L${P(k * 5, 73)}"/>`;
  (['Fire', 'Earth', 'Air', 'Water'] as Element[]).forEach((e, k) => { t += `<path class="ln tri" d="${poly(3, 73, -(k * 30 + 15) + 180)}" pathLength="1" style="--i:${3 + k};stroke:rgb(${EL[e]})"/>`; });
  return fig('wheel', spin(s, 260) + spin(t, -340) + `<circle class="core" r="3"/>`, 'The zodiac');
}
/** The planets on their rounds: a sun, and nine circles each with a world going round it at its own pace. */
function orbitFig(): string {
  let s = `<circle class="core sun" r="7"/>`;
  TEN.slice(1).forEach((b, k) => { const r = 16 + k * 10.2, start = (k * 137) % 360;
    s += spin(`${ring(r, k, 'thin')}<circle class="pl" cx="${r}" cy="0" r="${b === 'jupiter' || b === 'saturn' ? 3.4 : 2.4}" style="fill:rgb(${LIGHT[b]});--i:${k}"/><circle class="pl hi" cx="${r - 0.8}" cy="-0.8" r="${b === 'jupiter' || b === 'saturn' ? 1.2 : 0.9}" style="--i:${k}"/>`, 14 + k * k * 4.2, start); });
  return fig('orbits', s, 'The planets on their rounds');
}
const houseAt = (k: number) => 180 - (k - 0.5) * 30; // houses run anticlockwise from the eastern horizon, on the left
/** The twelve houses: the horizon across, the meridian up, and one house alight if a number is given. */
function houseFig(lit = 0): string {
  let s = '';
  for (let k = 0; k < 12; k++) s += sec(180 - k * 30, 150 - k * 30, 30, 98, signCol(k), k % 3 ? 'soft' : '');
  s += ring(98) + ring(30, 1);
  if (lit) { const a = 180 - (lit - 1) * 30, b = a - 30; s += `<path class="seg" d="M${P(a, 98)} A98 98 0 0 0 ${P(b, 98)} L${P(b, 30)} A30 30 0 0 1 ${P(a, 30)} Z"/>`; }
  for (let k = 0; k < 12; k++) s += ln(`M${P(k * 30, 30)} L${P(k * 30, 98)}`, 2, k % 3 ? 'thin' : 'axis');
  for (let k = 1; k <= 12; k++) s += `<text class="gl num${k === lit ? ' hot' : ''}" ${xy(houseAt(k), 66)} style="--i:${k}">${k}</text>`;
  s += `<text class="ax" x="-108" y="0" style="text-anchor:end">AC</text><text class="ax" x="108" y="0">DC</text><text class="ax" x="0" y="-110" style="text-anchor:middle">MC</text><text class="ax" x="0" y="111" style="text-anchor:middle">IC</text>`;
  return fig('houses', s + '<circle class="core" r="2.4"/>', lit ? `House ${lit} on the wheel` : 'The twelve houses');
}
/** One aspect: two planets on the circle, the angle between them, and the figure that angle closes into. */
function aspectFig(angle: number): string {
  const gap = angle || 9, a = -90 - gap / 2, b = -90 + gap / 2;
  let s = ring(92);
  for (let k = 0; k < 12; k++) s += `<circle class="tick" cx="${P(k * 30 - 90, 92).split(' ')[0]}" cy="${P(k * 30 - 90, 92).split(' ')[1]}" r="1.3"/>`;
  if (angle && angle < 180) s += ln(poly(360 / angle, 92, a), 3, 'faint');
  s += ln(`M0 0 L${P(a, 92)}`, 1) + ln(`M0 0 L${P(b, 92)}`, 1);
  if (angle) s += ln(`M${P(a, 92)} L${P(b, 92)}`, 2, 'hot') + ln(`M${P(a, 26)} A26 26 0 ${angle > 179 ? 1 : 0} 1 ${P(b, 26)}`, 4, 'hot thin');
  s += `<circle class="node" cx="${P(a, 92).split(' ')[0]}" cy="${P(a, 92).split(' ')[1]}" r="6.5"/><circle class="node" cx="${P(b, 92).split(' ')[0]}" cy="${P(b, 92).split(' ')[1]}" r="6.5"/><circle class="core" r="2.4"/>`;
  return fig('aspect', s, `An angle of ${angle} degrees`);
}
/** Every aspect at once, for the door: the triangle, the square, the hexagon and the line across. */
function aspectsFig(): string {
  let s = ring(96);
  for (let k = 0; k < 12; k++) s += `<circle class="tick" cx="${P(k * 30, 96).split(' ')[0]}" cy="${P(k * 30, 96).split(' ')[1]}" r="1.6"/>`;
  const col = (n: string) => `rgb(${item(n)!.el})`;
  s += `<path class="ln" d="${poly(6, 96, -90)}" pathLength="1" style="--i:1;stroke:${col('sextile')}"/><path class="ln" d="${poly(4, 96, -90)}" pathLength="1" style="--i:2;stroke:${col('square')}"/>
    <path class="ln" d="${poly(3, 96, -90)}" pathLength="1" style="--i:3;stroke:${col('trine')}"/><path class="ln" d="M${P(-90, 96)} L${P(90, 96)}" pathLength="1" style="--i:4;stroke:${col('opposition')}"/>`;
  return fig('aspects', spin(s, 300) + '<circle class="core" r="3"/>', 'The aspects');
}
/** A chart: the zodiac turned so the rising degree is on the left, the houses, the planets and the lines between them. */
function chartFig(pts: { id: string; lon: number }[], asc: number | null, cusps: number[] | null, asp: { aLon: number; bLon: number; col: string }[], label: string): string {
  const th = (lon: number) => 180 - (lon - (asc ?? 0));
  let s = ring(98) + ring(80, 1) + ring(34, 2, 'thin');
  for (let k = 0; k < 12; k++) s += sec(th(k * 30), th(k * 30) - 30, 80, 98, signCol(k)) + ln(`M${P(th(k * 30), 80)} L${P(th(k * 30), 98)}`, 2) + `<text class="gl" ${xy(th(k * 30 + 15), 89)} style="--i:${k}">${SIGNS[k].glyph}</text>`;
  if (cusps) cusps.forEach((c, k) => { s += ln(`M${P(th(c), 34)} L${P(th(c), 80)}`, 3, k % 3 ? 'thin' : 'axis'); });
  asp.forEach((a, k) => { s += `<path class="ln asp" d="M${P(th(a.aLon), 50)} L${P(th(a.bLon), 50)}" pathLength="1" style="--i:${5 + k * 0.4};stroke:rgb(${a.col})"/>`; });
  let last = -99, step = 0;
  [...pts].sort((m, n) => m.lon - n.lon).forEach((m, k) => {
    step = m.lon - last < 11 ? step + 1 : 0; last = m.lon; const r = 69 - (step % 3) * 10;
    s += `<path class="tk" d="M${P(th(m.lon), 80)} L${P(th(m.lon), 76)}"/><circle class="tick" cx="${P(th(m.lon), 50).split(' ')[0]}" cy="${P(th(m.lon), 50).split(' ')[1]}" r="1.1"/><text class="gl body" ${xy(th(m.lon), r)} style="--i:${6 + k};fill:rgb(${pale(LIGHT[m.id] ?? '226,232,255', 0.35)})">${BODIES[m.id as BodyId].glyph}</text>`;
  });
  return fig('chart', s, label);
}
/** One planet on the ring of the signs: where it stands now, where it stood at the reader's birth, and the planet itself in the middle. */
function whereFig(id: BodyId, lon: number, natal: number | null): string {
  const now = Math.floor(lon / 30), gap = natal === null ? 180 : Math.abs(((lon - natal + 540) % 360) - 180);
  let s = ring(98) + ring(76, 1);
  for (let k = 0; k < 12; k++) s += sec(180 - k * 30, 150 - k * 30, 76, 98, signCol(k), k === now ? 'lit' : '') + ln(`M${P(k * 30, 76)} L${P(k * 30, 98)}`, 2) + `<text class="gl${k === now ? ' hot' : ''}" ${xy(165 - k * 30, 87)}>${SIGNS[k].glyph}</text>`;
  const bead = (l: number, r: number, cls: string) => { const [x, y] = P(180 - l, r).split(' '); return `<g class="bead ${cls}"><path d="M${P(180 - l, 76)} L${P(180 - l, r + 9)}"/><circle cx="${x}" cy="${y}" r="9"/><text x="${x}" y="${y}">${BODIES[id].glyph}</text></g>`; };
  if (natal !== null) s += bead(natal, gap < 19 ? 45 : 63, 'then');
  return `<figure class="where"><div class="mini disc">${fig('ringed', s + bead(lon, 63, 'now-b'), `${BODIES[id].name} is in ${SIGNS[now].name} today${natal === null ? '' : `, and was in ${signOf(natal).name} when you were born`}`)}${ball(id)}<i class="glint"></i></div>
    <figcaption><span><i></i>Today</span>${natal === null ? '' : '<span><i class="then"></i>At your birth</span>'}</figcaption></figure>`;
}
const skyChart = () => chartFig(SKY, null, null, nowAspects().map((a) => ({ aLon: SKY.find((p) => p.id === a.a)!.lon, bLon: SKY.find((p) => p.id === a.b)!.lon, col: hex(a.type.color) })), 'The sky as it stands now');
const myChart = (m: Mine) => chartFig(m.chart.placements.filter((p) => p.id in LIGHT), m.chart.asc, m.chart.cusps, m.asp.slice(0, 18).map((a) => ({ aLon: a.aLon, bLon: a.bLon, col: hex(a.type.color) })), `${m.name}: the birth chart`);
/** A planet as a small turning world. */
const ball = (id: string) => `<span class="ball b-${id}" aria-hidden="true">${id === 'saturn' ? '<i class="rg"></i>' : ''}<i class="tx" style="background-image:url(textures/${id}.jpg)"></i>${id === 'saturn' ? '<i class="rg front"></i>' : ''}</span>`;
const doorFig = (id: Door['id']) => (id === 'signs' ? wheelFig() : id === 'planets' ? orbitFig() : id === 'houses' ? houseFig() : id === 'aspects' ? aspectsFig() : skyChart());
function emblem(it: Item): string {
  if (it.kind === 'signs') return `<span class="cn-box" data-cn="${it.n}"></span>`;
  if (it.kind === 'planets') return ball(it.id);
  if (it.kind === 'houses') return houseFig(it.n + 1);
  return aspectFig(ASPECT_TYPES.find((a) => a.name === it.name)!.angle);
}

// ---- the hall ---------------------------------------------------------------------------------------------------
const body = document.body, hall = $('.hall'), view = $('.view'), nav = $('.doors');
nav.innerHTML = DOORS.map((d, i) => `<a class="door" href="#${d.id}" data-door="${d.id}" style="--el:${d.el};--el2:${d.el2};--dp:${rich(d.el)};--n:${i}">
    <span class="emb disc">${doorFig(d.id)}<i class="glint"></i></span>
    <span class="d-txt"><small class="lbl">${d.over}</small><b>${d.name}</b><i>${d.line}</i><small class="lbl cnt">${d.foot}</small><span class="d-live" data-live-door="${d.id}"></span></span>
    <span class="enter lbl" aria-hidden="true">Enter ›</span></a>`).join('');
// what is true of each door at this moment, kept up with the clock
const near = (xs: { a: string; b: string; orb: number; type: { name: string } }[]): Near[] => xs.map((x) => ({ a: x.a, b: x.b, orb: x.orb, name: x.type.name }));
const liveDoor = (id: Door['id'], text: string) => { const e = nav.querySelector(`[data-live-door="${id}"]`); if (e && e.textContent !== text) e.textContent = text; };
let toMe: Near[] | null = null, houseOfMoon: ((lon: number) => number) | null = null;
function drawLive(pts: typeof SKY, asp: Near[]) {
  liveDoor('signs', signsLine(pts)); liveDoor('planets', planetsLine(pts)); liveDoor('houses', housesLine(houseOfMoon?.(pts[1].lon) ?? null)); liveDoor('aspects', aspectsLine(asp));
  liveDoor('mychart', toMe ? chartLine(toMe) : 'Add your birth details to see it');
}
drawLive(SKY, near(nowAspects()));
// the fifth door shows the reader's own chart, once it has been cast
void mine().then(async (m) => {
  if (!m) return;
  const natal = await import('../natal'), cusps = m.chart.cusps;
  toMe = near(natal.transitAspects(m.chart, NOW).aspects.filter((a) => a.a in LIGHT && (a.b in LIGHT || a.b === 'asc' || a.b === 'mc'))); if (cusps) houseOfMoon = (lon) => natal.houseOf(lon, cusps); drawLive(SKY, near(nowAspects()));
  const door = nav.querySelector<HTMLElement>('[data-door="mychart"]')!, c = m.chart, lon = (id: string) => c.placements.find((p) => p.id === id)!.lon;
  door.querySelector('.emb')!.innerHTML = `${myChart(m)}<i class="glint"></i>`;
  door.querySelector('.d-txt i')!.textContent = `Sun in ${signOf(lon('sun')).name}, Moon in ${signOf(lon('moon')).name}${c.asc !== null ? `, ${signOf(c.asc).name} rising` : ''}`;
  door.querySelector('.cnt')!.textContent = m.name;
});
// ---- today's sky, at the top of the hall: the Moon as it looks tonight, the date and hour, and the chart of this moment ----
/** The Moon's face with the part in shadow tonight laid over it. `angle` runs 0 (new) through 180 (full) to 360. */
function moonFig(angle: number): string {
  const R = 100, wax = angle <= 180, a = wax ? angle : 360 - angle, rx = Math.abs(Math.cos((a * Math.PI) / 180)) * R;
  return `<svg class="moon" viewBox="-106 -106 212 212" role="img" aria-label="The Moon tonight"><defs><radialGradient id="m-limb"><stop offset=".62" stop-color="#03040c" stop-opacity="0"/><stop offset="1" stop-color="#03040c" stop-opacity=".62"/></radialGradient><clipPath id="m-clip"><circle r="100"/></clipPath><filter id="m-soft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="2.4"/></filter></defs>
    <image href="${innerWidth < 760 ? 'textures/moon-640.jpg' : 'textures/moon.jpg'}" x="-200" y="-100" width="400" height="200" preserveAspectRatio="none" clip-path="url(#m-clip)"/>
    <g clip-path="url(#m-clip)"><path d="M0 -104 A104 104 0 0 0 0 104 A${rx.toFixed(1)} 104 0 0 ${a < 90 ? 0 : 1} 0 -104 Z" fill="rgba(5,7,20,.9)" filter="url(#m-soft)"${wax ? '' : ' transform="scale(-1 1)"'}/></g><circle class="limb" r="100" fill="url(#m-limb)"/><circle class="rim" r="100"/></svg>`;
}
const nowEl = $('.now'), short = (d: Date | null) => (d ? d.toLocaleDateString([], { day: 'numeric', month: 'short' }) : '');
const clock = (d: Date) => d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
function drawNow() {
  const d = new Date(), m = moonInfo(d), pts = TEN.map((id) => ({ id, lon: geo(id, d).lon, retro: id !== 'sun' && id !== 'moon' && speed(id, d) < 0 })), moon = pts[1].lon;
  const inForce = aspects(d).filter((a) => TEN.includes(a.a) && TEN.includes(a.b));
  drawLive(pts, near(inForce)); nowEl.style.setProperty('--at', `${(-performance.now() / 1000).toFixed(1)}s`); // the slow drift carries on where it was
  const asp = inForce.map((a) => ({ aLon: pts.find((p) => p.id === a.a)!.lon, bLon: pts.find((p) => p.id === a.b)!.lon, col: hex(a.type.color) }));
  nowEl.innerHTML = `<div class="now-moon">${moonFig(m.angle)}</div>
    <div class="now-txt"><p class="lbl">Today’s sky</p><p class="now-date">${d.toLocaleDateString([], { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p><p class="now-time" data-clock>${clock(d)}</p>
      <p class="now-phase"><b>${m.name}</b> · ${Math.round(m.illum * 100)}% lit</p><p class="now-pos">Moon at ${formatDegree(moon)} <button data-to="${signOf(moon).name.toLowerCase()}">${signOf(moon).name}</button></p>
      <p class="now-next lbl">Full ${short(m.nextFull)} · New ${short(m.nextNew)}</p></div>
    <div class="now-chips">${pts.map((p, k) => `<button class="chip" data-to="${p.id}" style="--el:${LIGHT[p.id]};--dp:${rich(LIGHT[p.id])}" aria-label="${BODIES[p.id].name} at ${where(p.lon)}${p.retro ? ', moving backwards' : ''}"><span class="globe" style="--gx:${k}" aria-hidden="true"></span><span><b>${BODIES[p.id].name}</b><small>${Math.floor(p.lon % 30)}° ${signOf(p.lon).name}${p.retro ? ' <em>℞</em>' : ''}</small></span></button>`).join('')}</div>
    <figure class="now-chart"><div>${chartFig(pts, null, null, asp, 'The chart of this moment')}<i class="glint"></i></div><figcaption class="lbl">The chart of this moment</figcaption></figure>`;
}
drawNow();
setInterval(() => { if (document.hidden || shown) return; const c = nowEl.querySelector('[data-clock]'), d = new Date(); if (d.getSeconds() === 0) drawNow(); else if (c) c.textContent = clock(d); }, 1000);
const sky = new StarField($<HTMLCanvasElement>('.stars'), () => true);
sky.start();
addEventListener('scroll', () => { sky.shift = scrollY; sky.nudge(); body.classList.toggle('scrolled', scrollY > 24); }, { passive: true });

// ---- the pages --------------------------------------------------------------------------------------------------
const panel = (h: string, inner: string, cls = '') => `<article class="panel ${cls}"><header><h2>${esc(h)}</h2></header>${inner}</article>`;
const art = (to: string, top: string, name: string, under: string, style = '') => `<button class="art" data-to="${to}"${style ? ` style="${style}"` : ''}>${top}<b>${esc(name)}</b><small class="lbl">${esc(under)} ›</small></button>`;
const tint = (it: { el: string; el2: string }) => `--el:${it.el};--el2:${it.el2};--dp:${rich(it.el)}`;
const signArt = (n: number, under: string) => art(SIGNS[n].name.toLowerCase(), signSigil(n), SIGNS[n].name, under, tint(item(SIGNS[n].name.toLowerCase())!));
const bodyArt = (b: string, under: string) => art(b, ball(b), BODIES[b as BodyId].name, under, tint(item(b)!));
const who = (b: string, text: string, to = b) => `<button class="who" data-to="${to}">${globe(b)} ${text}</button>`;
const facts = (a?: Article) => (a?.facts?.length ? panel('At a glance', `<dl class="facts">${a.facts.slice(0, 8).map(([k, v]) => `<div><dt class="lbl">${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>`) : '');
const live = (h: string) => `<article class="panel live" data-live><header><h2>${esc(h)}</h2></header><div class="live-in"><p class="dim">Reading the sky…</p></div></article>`;
const arrows = `<div class="ctl"><button class="nav" data-step="-1" aria-label="Previous"><svg viewBox="0 0 24 12" aria-hidden="true"><path d="M6 1L1 6l5 5M1 6h23"/></svg></button><button class="nav" data-step="1" aria-label="Next"><svg viewBox="0 0 24 12" aria-hidden="true"><path d="M18 1l5 5-5 5M23 6H0"/></svg></button></div>`;

/** The line at the foot of a tile: what stands there today, and what stands there in the reader's own chart. */
const globe = (id: string) => `<span class="globe" style="--gx:${TEN.indexOf(id as BodyId)}" title="${BODIES[id as BodyId].name}"></span>`;
function tileLive(it: Item, m: Mine | null): string {
  const own = m?.chart.placements.filter((p) => p.id in LIGHT) ?? [];
  const row = (ids: string[], word: string) => (ids.length ? `<span class="t-row"><span class="t-glb" role="img" aria-label="${ids.map((x) => BODIES[x as BodyId].name).join(', ')}">${ids.map(globe).join('')}</span><small>${word}</small></span>` : '');
  if (it.kind === 'signs') { const s = SIGNS[it.n]; return row(SKY.filter((p) => signOf(p.lon) === s).map((p) => p.id), 'here today') + row(own.filter((p) => signOf(p.lon) === s).map((p) => p.id), 'in your chart'); }
  if (it.kind === 'planets') { const p = SKY.find((x) => x.id === it.id)!, o = own.find((x) => x.id === it.id); return `<small><b>${where(p.lon)}</b> today${p.retro ? ', moving backwards' : ''}</small>${o ? `<small><b>${signOf(o.lon).name}</b> in your chart</small>` : ''}`; }
  if (it.kind === 'houses') { const c = m?.chart.cusps; return c ? row(own.filter((p) => p.house === it.n + 1).map((p) => p.id), 'in your chart') : ''; }
  const now = near(nowAspects()), first = now.find((x) => x.name === it.name); return `<small><b>${kindLine(now, it.name)}</b>${first ? `<br>${off(first.orb)}` : ''}</small>`;
}
/** Adds the reader's own chart to a list of tiles, once it has been worked out. */
async function ownTiles(key: string) { const m = await mine(); if (!m || shown !== key) return; view.querySelectorAll<HTMLElement>('[data-tile]').forEach((e) => { e.innerHTML = tileLive(item(e.dataset.tile!)!, m); }); }

function chooserHtml(d: Door): string {
  const list = of(d.id as Kind);
  return `<header class="bar"><a class="lbl back" href="#">← Astrology</a><span class="lbl count">${list.length} ${d.name.toLowerCase()}</span></header>
    <div class="stage small"><div class="emb disc">${doorFig(d.id)}<i class="glint"></i></div><p class="lbl tag">${d.over}</p><h1>${d.name}</h1><p class="kick">${esc(d.line)}.</p></div>
    <main class="grid g-${d.id}">${list.map((it, i) => `<a class="tile" href="#${it.id}" style="${tint(it)};--n:${i}">
      <span class="t-emb">${it.kind === 'signs' ? `<span class="cn-box" data-cn="${it.n}"></span>` : it.kind === 'planets' ? ball(it.id) : it.kind === 'houses' ? `<span class="numeral">${it.glyph}</span>` : aspectFig(ASPECT_TYPES.find((a) => a.name === it.name)!.angle)}</span>
      <span class="t-txt"><small class="lbl">${it.kind === 'signs' || it.kind === 'aspects' ? `${it.glyph} ` : ''}${esc(it.kind === 'signs' ? it.tag.replace(/([A-Z][a-z]{2})[a-z]+/g, '$1').replace(' to ', ' – ') : it.tag)}</small><b>${esc(it.kind === 'houses' ? it.name.replace(/^The /, '').replace(/ House$/, '') : it.name)}</b><i>${esc(it.sub)}</i></span><span class="t-live" data-tile="${it.id}">${tileLive(it, null)}</span></a>`).join('')}</main>
    <nav class="more"><a class="main lbl" href="./#p=astrology&g=${d.id}">The ${d.name.toLowerCase()} in the guide ›</a></nav>`;
}
/** The signs' colours round the year wheel, which runs anticlockwise from the left. */
const yearRing = () => `conic-gradient(from 270deg,${SIGNS.map((_, k) => `rgb(${signCol(11 - k)}) ${k * 30}deg ${k * 30 + 30}deg`).join(',')})`;
/** The whole family in a row, at the foot of each of its pages. */
function kinHtml(it: Item): string {
  if (it.kind === 'aspects') return '';
  return panel(it.kind === 'signs' ? 'The twelve signs' : it.kind === 'planets' ? 'The ten planets' : 'The twelve houses', `<div class="kin kin-${it.kind}">${of(it.kind).map((o) =>
    `<button data-to="${o.id}" style="${tint(o)}"${o === it ? ' class="here" aria-current="page"' : ''}>${o.kind === 'signs' ? signSigil(o.n) : o.kind === 'planets' ? globe(o.id) : `<span class="day">${o.glyph}</span>`}<b>${esc(o.kind === 'houses' ? o.name.replace(/^The /, '').replace(/ House$/, '') : o.name)}</b></button>`).join('')}</div>`);
}
/** What a page has at its head: a sign's stars in their own deep cloud, a planet, or a figure on its dish. */
const headFig = (it: Item) => (it.kind === 'signs' ? `<div class="emb"><i class="cloud"></i><i class="dust far"></i><i class="dust near"></i>${emblem(it)}<span class="over">${signSigil(it.n)}</span></div>`
  : it.kind === 'planets' ? `<div class="emb">${emblem(it)}</div>` : `<div class="emb disc">${emblem(it)}<i class="glint"></i></div>`);
function itemHtml(it: Item): string {
  const list = of(it.kind), d = DOORS.find((x) => x.id === it.kind)!, a = it.art;
  let made = '';
  if (it.kind === 'signs') {
    const s = SIGNS[it.n], opp = SIGNS[(it.n + 6) % 12];
    made = panel('What it is made of', `<div class="arts"><div class="art">${elementSigil(s.element)}<b>${s.element}</b><small class="lbl">Its element</small></div>
      <div class="art"><span class="mode m-${s.modality.toLowerCase()}"></span><b>${s.modality}</b><small class="lbl">Its mode</small></div>
      ${bodyArt(s.ruler, 'Its ruler')}${s.modernRuler ? bodyArt(s.modernRuler, 'Modern ruler') : ''}
      <a class="art card" href="deck.html#${s.card.slug}"><img src="tarot/${s.card.slug}.webp" alt="" loading="lazy"/><b>${esc(s.card.title)}</b><small class="lbl">Its trump ›</small></a></div>
      <p class="opp">Across the wheel stands <button data-to="${opp.name.toLowerCase()}">${opp.name}</button>, its opposite: the two face each other and each holds what the other lacks.</p>`);
    made += panel('Its place in the year', `<div class="made"><div class="yr disc" style="--yr:${yearRing()}">${dial({ range: [it.n * 30, it.n * 30 + 30], marks: SKY.map((p) => ({ id: p.id, lon: p.lon, hot: signOf(p.lon) === s })) })}<i class="glint"></i></div>
      <div><p>${esc(fact(a, 'Dates') || it.tag)}. ${esc(fact(a, 'Season'))}${fact(a, 'Season') ? '.' : ''}</p><p class="dim">The wheel shows the thirty degrees that belong to ${s.name}, the three decans inside them, and where the planets stand today.</p></div></div>`);
    made += live(`${s.name} in the sky, and in you`);
  } else if (it.kind === 'planets') {
    const b = it.id as BodyId, lore = BODIES[b], rules = SIGNS.map((s, n) => ({ s, n })).filter((x) => x.s.ruler === b || x.s.modernRuler === b), ex = SIGNS.findIndex((s) => s.exalt === b), metal = METALS[b as Classical];
    made = panel('Where it is at home', `<div class="arts">${rules.map((x) => signArt(x.n, x.s.ruler === b ? 'It rules' : 'Modern ruler')).join('')}${ex >= 0 ? signArt(ex, 'Exalted in') : ''}
      ${lore.day ? `<div class="art"><span class="day">${esc(lore.day.slice(0, 3))}</span><b>${esc(lore.day)}</b><small class="lbl">Its day</small></div>` : ''}
      ${metal ? `<a class="art" href="hermetics.html#${metal.id}"><span class="day gl">${lore.glyph}</span><b>${esc(metal.name)}</b><small class="lbl">Its metal ›</small></a>` : ''}
      ${lore.card ? `<a class="art card" href="deck.html#${lore.card.slug}"><img src="tarot/${lore.card.slug}.webp" alt="" loading="lazy"/><b>${esc(lore.card.title)}</b><small class="lbl">Its trump ›</small></a>` : ''}</div>`);
    made += live(`${the(b, true)} in the sky, and in you`) + facts(a);
  } else if (it.kind === 'houses') {
    const n = it.n, opp = of('houses')[(n + 6) % 12], type = fact(a, 'Type');
    made = panel('Its place on the wheel', `<div class="arts">${signArt(n, 'Natural sign')}${bodyArt(SIGNS[n].ruler, 'Natural ruler')}
      ${art(opp.id, `<span class="day">${opp.glyph}</span>`, opp.name.replace(/^The /, ''), 'Opposite house', tint(opp))}</div>
      <p class="opp">${type ? `${an(type) === 'an' ? 'An' : 'A'} ${type.toLowerCase()} house: ${type === 'Angular' ? 'one of the four corners of the chart, where planets act most openly' : type === 'Succedent' ? 'it follows a corner and holds what that corner began' : 'it falls away from a corner: a place of passage, learning and change'}.` : ''} The houses are counted from the degree rising in the east at birth, so they need the hour as well as the day.</p>`);
    made += live(`${it.name} in your chart`);
    made += panel('Each planet in this house', `<div class="says">${TEN.map((b) => `<div class="say" data-pl="${b}" style="--el:${LIGHT[b]};--dp:${rich(LIGHT[b])}"><button data-to="${b}">${globe(b)}<span>${BODIES[b].name}</span></button><p>${BRINGS[b]} ${TOPIC[n]}.</p></div>`).join('')}</div>
      <p class="dim">A planet works through the house it stands in. The ones you were born with here are marked.</p>`) + facts(a);
  } else {
    made = facts(a) + live(`${it.name}s in the sky, and in you`);
    made += panel('The five together', `<div class="arts">${of('aspects').map((o) => `<button class="art${o === it ? ' here' : ''}" data-to="${o.id}" style="${tint(o)}"><span class="day gl">${o.glyph}</span><b>${o.name}</b><small class="lbl">${o.tag}</small></button>`).join('')}</div>`);
  }
  const prose = (a?.body ?? []).filter((b) => !b.deep).slice(0, 3).map((b) => panel(b.h ?? it.name, b.p.map((p) => `<p>${esc(p)}</p>`).join(''), 'prose')).join('');
  return `<header class="bar"><a class="lbl back" href="#${it.kind}">← ${d.name}</a><span class="lbl count">${it.n + 1} / ${list.length}</span></header>
    <div class="stage k-${it.kind}">${headFig(it)}
      <p class="lbl tag">${it.kind === 'houses' ? `House ${it.glyph} · ${esc(it.tag)}` : it.kind === 'aspects' ? `${it.glyph} · ${esc(it.tag)}` : esc(it.tag)}</p>
      <h1>${esc(it.kind === 'planets' ? a?.title ?? it.name : it.name)}</h1><p class="kick">${esc(a?.kicker ?? it.sub)}</p>
      ${a?.keywords ? `<p class="lbl keys">${esc(a.keywords).replace(/ · /g, '\u00a0· ')}</p>` : ''}${arrows}<div class="hint lbl" aria-hidden="true"><span>Read on</span><i></i></div></div>
    <main class="read">${made}${prose}${kinHtml(it)}<nav class="more"><a class="main lbl" href="./#p=astrology&g=${it.kind}/${it.id}">Detailed view ›</a><a class="quiet lbl" href="./#p=astrology">The Astrology guide</a></nav></main>`;
}
function chartHtml(): string {
  return `<header class="bar"><a class="lbl back" href="#">← Astrology</a><span class="lbl count">My chart</span></header>
    <div class="stage k-chart"><div class="emb big disc" data-wheel>${skyChart()}<i class="glint"></i></div><p class="lbl tag" data-tag>The sky as it stands now</p><h1 data-name>My chart</h1>
      <p class="kick" data-kick>The sky as it stood at the moment and place you were born: every planet in a sign and a house.</p><div class="hint lbl" aria-hidden="true"><span>Read on</span><i></i></div></div>
    <main class="read" data-chart><article class="panel"><div class="live-in"><p class="dim">Reading the sky…</p></div></article></main>`;
}
const signBtn = (lon: number) => `<button data-to="${signOf(lon).name.toLowerCase()}">${signOf(lon).name}</button>`;
const aspRow = (a: { a: string; b: string; type: { name: string; glyph: string; color: number }; orb: number }, extra = '') => `<button class="row" data-to="${a.type.name.toLowerCase()}" style="--el:${hex(a.type.color)};--dp:${rich(hex(a.type.color))}">${globe(a.a)}<i>${a.type.glyph}</i>${globe(a.b)}<span>${BODIES[a.a as BodyId].name} ${a.type.name.toLowerCase()} ${BODIES[a.b as BodyId].name}</span><em>${a.orb.toFixed(1)}°${extra}</em></button>`;
const cast = (what: string) => `<p>Cast your birth chart to see ${what}.</p><a class="lbl go" href="./#chart=1">Cast my chart ›</a>`;

/** Fills what has to be worked out: constellations, the planets today, and the reader's own chart. */
async function fill(key: string) {
  view.querySelectorAll<HTMLElement>('[data-cn]').forEach((el) => { void constellation(Number(el.dataset.cn)).then((svg) => { if (el.isConnected) { el.innerHTML = svg; requestAnimationFrame(() => el.classList.add('drawn')); } }); });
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
    host.innerHTML = whereFig(it.id as BodyId, p.lon, natal?.lon ?? null) + col('In the sky today', `<div class="whos"><span class="who"><b>${signOf(p.lon).glyph}</b> ${where(p.lon)}</span>${p.retro ? '<span class="who"><b>℞</b> Retrograde</span>' : ''}</div><p>${the(it.id, true)} stands in ${signBtn(p.lon)}, ${an(sg.element)} ${sg.element.toLowerCase()} sign ruled by ${the(sg.ruler)}${p.retro ? ', and is moving backwards: a time to go over its matters again' : ''}.</p>`)
      + col('In your chart', natal ? `<div class="whos"><span class="who"><b>${signOf(natal.lon).glyph}</b> ${where(natal.lon)}</span>${natal.house ? `<button class="who" data-to="house-${natal.house}"><b>${ROMAN[natal.house - 1]}</b> House ${natal.house}</button>` : ''}${natal.retro ? '<span class="who"><b>℞</b> Retrograde</span>' : ''}</div><p>You were born with ${the(it.id)} in ${signBtn(natal.lon)}${natal.house ? `, in your ${of('houses')[natal.house - 1].name.replace(/^The /, '').toLowerCase()}` : ''}.</p>` : cast(`where ${the(it.id)} stood when you were born`));
  } else if (it.kind === 'houses') {
    const c = m?.chart, n = it.n + 1;
    if (!m || !c) host.innerHTML = col('In your chart', cast('which sign this house falls in for you, and which planets you have in it'));
    else if (!c.cusps) host.innerHTML = col('In your chart', `<p>${esc(m.name)}’s chart has no birth time, so its houses cannot be drawn.</p><a class="lbl go" href="./#chart=1">Add the time ›</a>`);
    else { const cusp = c.cusps[it.n], sg = signOf(cusp), inside = pl.filter((p) => p.house === n), ruler = pl.find((p) => p.id === sg.ruler);
      view.querySelectorAll<HTMLElement>('.say').forEach((el) => { if (inside.some((p) => p.id === el.dataset.pl)) { el.classList.add('mine'); el.querySelector('button')!.insertAdjacentHTML('beforeend', '<em class="lbl">Yours</em>'); el.parentElement!.prepend(el); } });
      host.innerHTML = col('Its sign for you', `<div class="whos"><button class="who" data-to="${sg.name.toLowerCase()}"><b>${sg.glyph}</b> ${where(cusp)}</button></div><p>Your ${it.name.replace(/^The /, '').toLowerCase()} begins in ${signBtn(cusp)}, so ${the(sg.ruler)} looks after it${ruler ? `: find it in ${signBtn(ruler.lon)}${ruler.house ? `, in house ${ruler.house}` : ''}` : ''}.</p>`)
        + col('Planets you have here', inside.length ? `<div class="whos">${inside.map((p) => who(p.id, `${BODIES[p.id].name} <small>${where(p.lon)}</small>`)).join('')}</div><p class="dim">${inside.length === 1 ? 'This planet does its' : 'These planets do their'} work in this part of your life.</p>` : '<p>No planet stands here in your chart.</p><p class="dim">An empty house is not an empty part of life: read it by its sign and that sign’s ruler.</p>'); }
  } else {
    const nowA = nowAspects().filter((a) => a.type.name === it.name).sort((a, b) => a.orb - b.orb), mineA = m?.asp.filter((a) => a.type.name === it.name) ?? [];
    const wheel = (svg: string) => `<div class="mini disc">${svg}<i class="glint"></i></div>`, only = (list: { aLon: number; bLon: number }[]) => list.map((x) => ({ aLon: x.aLon, bLon: x.bLon, col: it.el }));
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
  const rows = `<div class="rows wide">${pts.map((p) => `<div class="row" style="--el:${LIGHT[p.id]};--dp:${rich(LIGHT[p.id])}"><button data-to="${p.id}">${globe(p.id)}<span>${BODIES[p.id].name}</span></button><button data-to="${signOf(p.lon).name.toLowerCase()}"><i>${signOf(p.lon).glyph}</i><span>${where(p.lon)}${p.retro ? ' ℞' : ''}</span></button>${p.house ? `<button data-to="house-${p.house}"><em>House ${p.house}</em></button>` : '<em></em>'}</div>`).join('')}</div>`;
  if (!m) {
    host.innerHTML = panel('Your chart is not cast yet', `<p>Give the day, the hour and the place you were born, and Lumerian draws the sky of that moment: your Sun, your Moon, your rising sign and all the rest. It is kept on this device.</p><a class="lbl go" href="./#chart=1">Cast my chart ›</a>`)
      + panel('Meanwhile, the sky right now', `${rows}<p class="dim">Touch a planet or a sign to open its page.</p>`) + `<nav class="more"><a class="quiet lbl" href="./#p=astrology&g=reading">How to read a chart</a></nav>`;
  } else {
    const c = m.chart, lon = (id: string) => c.placements.find((p) => p.id === id)!.lon, three = [['sun', 'Your Sun', lon('sun')], ['moon', 'Your Moon', lon('moon')], ...(c.asc !== null ? [['asc', 'Rising', c.asc]] : [])] as [string, string, number][];
    view.querySelector('[data-wheel]')!.innerHTML = `${myChart(m)}<i class="glint"></i>`; view.querySelector('[data-tag]')!.textContent = `${longDate(m.chart.birth.date)} · ${m.chart.birth.place}`;
    view.querySelector('[data-name]')!.textContent = m.name; view.querySelector('[data-kick]')!.textContent = `Sun in ${signOf(lon('sun')).name}, Moon in ${signOf(lon('moon')).name}${c.asc !== null ? `, ${signOf(c.asc).name} rising` : ''}.`;
    host.innerHTML = panel('The three to know first', `<div class="arts">${three.map(([id, label, l]) => { const n = SIGNS.indexOf(signOf(l)); return art(SIGNS[n].name.toLowerCase(), signSigil(n), SIGNS[n].name, label, tint(item(SIGNS[n].name.toLowerCase())!) + (id === 'asc' ? '' : '')); }).join('')}</div>
        <p class="opp">The Sun is what you are for, the Moon is what you need, and the rising sign is how you meet the world.${c.asc === null ? ' Add a birth time to find your rising sign and your houses.' : ''}</p>`)
      + panel('What the three say', `<div class="reads">${three.map(([id, label, l]) => { const sg = signOf(l), a = item(sg.name.toLowerCase())!; return `<div class="read1" style="${tint(a)}"><h3>${id === 'asc' ? '<i>AC</i>' : globe(id)}${label.replace('Your ', '')} in ${sg.name}<small class="lbl">${ROLE[id]}</small></h3><p>${esc(a.art?.kicker ?? '')}</p><p class="lbl keys">${esc(a.art?.keywords ?? '')}</p></div>`; }).join('')}</div>`)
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
  body.style.setProperty('--el', c.el); body.style.setProperty('--el2', c.el2); body.style.setProperty('--dp', rich(c.el)); body.classList.add('in');
  view.hidden = false; view.classList.remove('on'); view.innerHTML = it ? itemHtml(it) : d!.id === 'mychart' ? chartHtml() : chooserHtml(d!);
  document.title = `${it ? (it.art?.title ?? it.name) : d!.name} · Astrology · Lumerian`;
  scrollTo(0, 0); view.querySelectorAll('.panel, .tile').forEach((p) => seen.observe(p));
  if (!it) void ownTiles(key);
  void fill(key); if (it?.kind === 'planets') void showOrb(it.id as BodyId, key);
  requestAnimationFrame(() => requestAnimationFrame(() => view.classList.add('on')));
}
addEventListener('hashchange', () => { if (location.hash.slice(1) !== shown) render(); });
addEventListener('popstate', () => { if (location.hash.slice(1) !== shown) render(); });
const beside = (step: number) => { const it = item(shown); if (!it) return null; const l = of(it.kind); return l[(it.n + step + l.length) % l.length]; };

// a sign's near stars and far ones slide past each other a little as the page is scrolled or the pointer moves over it
if (!still) {
  let mx = 0, my = 0, asked = false;
  const shift = () => { asked = false; const e = view.querySelector<HTMLElement>('.k-signs .emb'); if (!e || scrollY > innerHeight) return; e.style.setProperty('--px', `${mx.toFixed(1)}px`); e.style.setProperty('--py', `${(my - scrollY * 0.05).toFixed(1)}px`); };
  const ask = () => { if (!asked && shown) { asked = true; requestAnimationFrame(shift); } };
  addEventListener('scroll', ask, { passive: true });
  view.addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse') return; mx = (e.clientX / innerWidth - 0.5) * -26; my = (e.clientY / innerHeight - 0.5) * -20; ask(); });
}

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
