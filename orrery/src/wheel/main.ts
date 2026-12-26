// The Wheel: learning astrology a few minutes at a time. The map is a wheel that starts dark and is lit lesson by lesson
// until it is a chart that can be read. Lessons are played over the night sky (play.ts); what they earn is kept with the
// rest of progress, beside the tarot Path's (state.ts).
import '@fontsource/cinzel/latin-400.css';
import '@fontsource/cinzel/latin-500.css';
import '@fontsource/cinzel/latin-600.css';
import '@fontsource/inter/latin-400.css';
import '@fontsource/inter/latin-500.css';
import '@fontsource/inter/latin-600.css';
import '../learn/learn.css';
import './wheel.css';
import { StarField } from '../starfield';
import { geo, speed, type BodyId } from '../ephemeris';
import { loadStore, saveStore, searchPlaces, zonedToUtc, buildChart, type Birth, type Place } from '../natal';
import { loadProgress, save, dayKey, streak } from '../progress';
import { learnOf, openDay, levelInfo, levelOf, levelAt, unitXp, questById, skyOf, stageOf, QUEST_XP, ALL_QUESTS_XP, type LearnState, type Result, type Reward } from '../learn/state';
import { sfx, isQuiet, setQuiet } from '../learn/sfx';
import { mid, spray } from '../learn/fx';
import { strikes, wireBadges } from '../badges/show';
import { badgeItem } from '../badges/medal';
import { UNITS, LESSONS, LIGHTS, LORE, EMBLEM, ENDS, KINDS, AXES, GLYPH, lessonById, unitOf, nextLesson, isOpen, canPractise, buildPractice, metSigns, metOrbs, ORBS, PLANETS, PHASES, phaseOf, elongation, signAtLon, ASPECTS, APART, aspectsOf, linesOf, The, thep, HOUSES, ORD, houseAt, chartRuler, busiest, fullSign, strongest, readingOf, dayReading, wholeOf, type Part, type Natal, signName, elOf, modeOf, opposite, datesOf, type Lesson, type Me, type Sky, type Unit } from './course';
import { play, esc, glyphSvg, planetSvg } from './play';
import { FIGS, figSvg } from './figures';
import { ringSvg, at, EL_RGB, type RingOpts } from './ring';
import { ASP_RGB, HOUSE_RGB, ORB_RGB, bigSvg, houseSvg, wholeSvg, aspGl, aspSvg, moonSvg, orbSvg, phaseSvg } from './orbs';
import { SKY_RANKS, skyRank, finishSky, keepSky, omens } from './state';

const $ = <T extends HTMLElement = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector<T>(s)!;
const view = $('.view'), table = $('.play'), sheet = $('.sheet'), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
new StarField($<HTMLCanvasElement>('.atmo'), () => true).start();
const today = () => dayKey(new Date());
const read = (): LearnState => openDay(learnOf(loadProgress()), today());
const signAt = (id: 'sun' | 'moon', when: Date) => Math.floor(geo(id, when).lonTrop / 30) % 12;

// ---------- the learner: a saved chart if there is one, or the sign of a birthday given in a lesson ----------
function myBirth(): Birth | null {
  const store = loadStore(); let me: string | null = null;
  try { me = JSON.parse(localStorage.getItem('orrery.profile') ?? '{}').me ?? null; } catch { /* storage unavailable */ }
  return store.charts.find((c) => c.id === me) ?? store.charts.find((c) => c.id === store.active) ?? (store.charts.length === 1 ? store.charts[0] : null);
}
/** The sky now: where the ten planets stand and which are moving backwards. Worked out afresh once a minute. */
const BODIES = PLANETS.map((p) => p.toLowerCase()) as BodyId[];
let skyAt = 0, skyKept: Sky | null = null;
function skyNow(): Sky {
  const t = Date.now();
  if (!skyKept || t - skyAt > 60000) { const d = new Date(t); skyKept = { lon: BODIES.map((b) => geo(b, d).lonTrop), retro: BODIES.map((b, i) => i > 1 && speed(b, d) < 0) }; skyAt = t; }
  return skyKept;
}
/** How far the Moon stands ahead of the Sun as this day begins and as it ends, by the learner's own clock. */
function moonToday(): [number, number] {
  const a = new Date(), b = new Date(); a.setHours(0, 0, 0, 0); b.setHours(24, 0, 0, 0);
  const e = (d: Date) => (((geo('moon', d).lonTrop - geo('sun', d).lonTrop) % 360) + 360) % 360; return [e(a), e(b)];
}
/** The birth chart of whoever is learning, if a birth time is known: worked out on the device, by the house system chosen on the Chart page. */
let natalFor = '', natalKept: Natal | null = null;
function natalOf(birth: Birth | null): Natal | null {
  if (!birth?.time) return null;
  const sys = loadStore().system, key = `${birth.id}/${birth.utc}/${birth.lat}/${birth.lon}/${sys}`;
  if (key !== natalFor) { const c = buildChart(birth, sys); natalFor = key; natalKept = c.cusps && c.asc != null ? { asc: c.asc, cusps: c.cusps, lon: BODIES.map((b) => c.placements.find((x) => x.id === b)?.lon ?? 0) } : null; }
  return natalKept;
}
/** The chart of someone born today in London, at this hour: an example for whoever has no birth time saved. */
let dayFor = 0, dayKept: Natal | null = null;
function dayChart(): Natal | null {
  const hour = Math.floor(Date.now() / 3600000) * 3600000;
  if (hour !== dayFor) { const d = new Date(hour).toISOString(), c = buildChart({ id: 'today', name: '', date: d.slice(0, 10), time: d.slice(11, 16), place: 'London', lat: 51.507, lon: -0.128, tz: 'Europe/London', utc: hour }, 'placidus'); dayFor = hour; dayKept = c.cusps && c.asc != null ? { asc: c.asc, cusps: c.cusps, lon: BODIES.map((b) => c.placements.find((x) => x.id === b)?.lon ?? 0) } : null; }
  return dayKept;
}
/** The big three as far as they are known. Without a birth time there is no rising sign, and the Moon's is given only if it kept to one sign all that day. */
function threeOfMe(me: Me & { birth: Birth | null }): (number | null)[] {
  if (me.chart) return [signAtLon(me.chart.lon[0]), signAtLon(me.chart.lon[1]), signAtLon(me.chart.asc)];
  const at = (h: number) => signAt('moon', new Date(me.birth!.utc + h * 3600000));
  return [me.sun, me.birth && at(-12) === at(12) ? at(0) : null, null];
}
const threeText = (t: (number | null)[]) => [t[0] != null ? `Sun in ${signName(t[0])}` : '', t[1] != null ? `Moon in ${signName(t[1])}` : '', t[2] != null ? `${signName(t[2])} rising` : ''].filter(Boolean);
function who(l = read()): Me & { birth: Birth | null } {
  const birth = myBirth();
  return { birth, sun: birth ? signAt('sun', new Date(birth.utc)) : skyOf(l).sun ?? null, todayLon: geo('sun', new Date()).lonTrop, sky: skyNow(), chart: natalOf(birth), day: dayChart() };
}

// ---------- the head and the tabs ----------
type Tab = 'wheel' | 'practice' | 'sky' | 'rewards';
const TABS: Tab[] = ['wheel', 'practice', 'sky', 'rewards'];
let tab: Tab = 'wheel', shown = false, stopPlay: (() => void) | null = null;
const FLAME = '<svg viewBox="0 0 20 24" aria-hidden="true"><path d="M10 1c1 4 6 6.500 6 13a6 6 0 0 1-12 0c0-3 1.500-4.500 2.500-6.500C7.500 9 8 10 8.500 11 10 8.500 10.500 5 10 1z"/></svg>';
const BELL = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.500v5h3.500L12 19V5L7.500 9.500zM15.500 9a4 4 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11"/></svg>';
const BELL_OFF = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.500v5h3.500L12 19V5L7.500 9.500zM16 9.500l5 5M21 9.500l-5 5"/></svg>';
const TICK = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8.500l3.200 3L13 4.500"/></svg>';
const CLOSE = '<button type="button" class="pl-x" data-close aria-label="Close"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 4l12 12M16 4L4 16"/></svg></button>';
function head(l: LearnState) {
  const v = levelInfo(l.xp), s = streak(today(), loadProgress()), rank = skyRank(skyOf(l).xp)[1];
  $('.rank').innerHTML = `<span class="ring" style="--k:${v.share.toFixed(3)}"><b>${v.level}</b></span><span class="r-txt"><b>${rank}</b><small>${v.into} / ${v.need} XP</small></span>`;
  $('.rank').setAttribute('aria-label', `Level ${v.level}, ${rank}: ${v.into} of ${v.need} XP to the next level`);
  const f = $('.flame'); f.classList.toggle('lit', s.today); f.innerHTML = `${FLAME}<b>${s.count}</b>`; f.setAttribute('aria-label', `${s.count} day streak${s.today ? ', practised today' : ''}`); f.title = s.today ? 'Practised today' : 'Finish a round today to keep your streak';
  $('.quiet-b').setAttribute('aria-pressed', String(!isQuiet())); $('.quiet-b').innerHTML = isQuiet() ? BELL_OFF : BELL;
  document.querySelectorAll<HTMLElement>('.tabs a').forEach((a) => { if (a.dataset.tab === tab) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
}

// ---------- the wheel ----------
/** How much of the wheel is lit: one more part for every lesson finished. */
const litCount = (l: LearnState) => UNITS[0].lessons.filter((x) => skyOf(l).done[x.id]).length;
function mapFig(n: number, me: Me): RingOpts {
  return { map: true, rim: n >= 1, glyphs: n >= 2, els: n >= 3, modes: n >= 4, axes: n >= 5, you: n >= 6 ? me.sun : null, sun: n >= 1 ? me.todayLon : null, gold: n >= 7, open: n >= 2,
    label: 'Your wheel' };
}
/** The planets that each lesson of Unit 5 moves from the sign it rules to where it stands today. */
const MOVES: Record<string, number[]> = { 'a5-2': [1], 'a5-3': [0, 2, 3, 4], 'a5-4': [5, 6, 7, 8, 9] };
/** What else a lesson of Unit 5 lights: the Moon in the middle, the marks on planets moving backwards, and the gold. */
const NEWS: Record<string, string> = { 'a5-1': 'moon', 'a5-5': 'back', 'a5-7': 'skygold', 'a6-1': 'web', 'a6-2': 'web', 'a6-3': 'web', 'a6-4': 'tight', 'a6-5': 'aspg', 'a6-7': 'webgold', 'a7-1': 'houses', 'a7-2': 'house', 'a7-3': 'house', 'a7-4': 'house', 'a7-5': 'hz', 'a7-7': 'hgold', 'a8-1': 'house', 'a8-2': 'house', 'a8-3': 'house', 'a8-4': 'mid', 'a8-6': 'hgold', 'a9-1': 't0', 'a9-2': 't1', 'a9-3': 't2', 'a9-4': 'tring', 'a9-5': 'tjoin', 'a9-6': 'tgold', 'a10-1': 'beam', 'a10-2': 'best', 'a10-3': 'steps', 'a10-4': 'stars', 'a10-5': 'chart', 'a10-6': 'fin' };
/** The houses each lesson lights on the map. */
const HLIT: Record<string, number[]> = { 'a7-2': [0, 1], 'a7-3': [2, 3], 'a7-4': [4, 5], 'a8-1': [6, 7], 'a8-2': [8, 9], 'a8-3': [10, 11] };
/** The kinds of aspect that each lesson draws on the map, and the most lines it will carry. */
const WEB: Record<string, number[]> = { 'a6-1': [0, 4], 'a6-2': [2, 3], 'a6-3': [1] }, WEB_MAX = 10;
/** The wheel as far as it is lit: the parts of Unit 1, the signs met since, and the gold edge of the first half. */
function wheelFig(l: LearnState, me: Me & { birth: Birth | null }): RingOpts {
  const d = skyOf(l).done, lit = LIGHTS.filter((x) => d[x.id]);
  const moved = Object.keys(MOVES).filter((id) => d[id]).flatMap((id) => MOVES[id]), base = mapFig(litCount(l), me);
  const kinds = Object.keys(WEB).filter((id) => d[id]).flatMap((id) => WEB[id]);
  // only planets that stand where the sky has them are joined, and how close each line is does not show until that lesson is done
  const top = d['a10-2'] ? strongest(me.sky.lon) : null, best = (x: { a: number; b: number }) => !!top && x.a === me.sky.lon[top.p] && x.b === me.sky.lon[top.q];
  const lines = kinds.length ? linesOf(me.sky, kinds).filter((x) => [x.a, x.b].every((lon) => moved.some((k) => me.sky.lon[k] === lon))).filter((x, n) => n < WEB_MAX || best(x)).map((x, n) => ({ ...x, tight: !!d['a6-4'] && x.tight, glyph: !!d['a6-5'] && (top ? best(x) : !n), best: best(x) })) : undefined;
  const houses = d['a7-1'] ? { lit: Object.keys(HLIT).filter((id) => d[id]).flatMap((id) => HLIT[id]), horizon: d['a7-5'] ? 'ends' as const : undefined, gold: d['a8-6'] ? 'all' as const : !!d['a7-7'], mid: !!d['a8-4'] } : undefined;
  const three = d['a9-1'] ? threeOfMe(me) : null, trio = three ? { signs: three, n: d['a9-3'] ? 3 : d['a9-2'] ? 2 : 1, ring: !!d['a9-4'], joined: !!d['a9-5'], gold: !!d['a9-6'], ruler: three[2] != null ? chartRuler(three[2]) : null, steps: !!d['a10-3'] } : undefined;
  return { ...base, trio, beam: d['a10-1'] ? fullSign(me.sky.lon).sign : undefined, stars: !!d['a10-4'], fin: !!d['a10-6'], lines, pins: !!d['a6-7'], houses, calm: !!d['a8-6'], sun: moved.includes(0) ? null : base.sun, met: metSigns(d), half: !!d['a2-8'], whole: !!d['a3-8'], orbs: metOrbs(d), pring: !!d['a4-6'], pgold: !!d['a4-8'], now: d['a5-1'] ? { sky: me.sky, moved, moon: true, back: !!d['a5-5'], gold: !!d['a5-7'] } : undefined, label: lit.length ? `Your wheel: ${lit.map(lightsOf).join(', ')}` : 'Your wheel, still dark' };
}
/** A birth chart drawn on the finished wheel: turned to its rising sign, with its own houses, planets, strongest lines and big three. */
function chartWheel(l: LearnState, me: Me & { birth: Birth | null }, c: Natal): RingOpts {
  const w = wheelFig(l, me), top = strongest(c.lon), a = signAtLon(c.asc);
  return { ...w, axes: false, modes: false, you: null, sun: null, beam: undefined, calm: true, now: { sky: { lon: c.lon, retro: [] }, moved: BODIES.map((_, k) => k), moon: true, gold: true },
    lines: linesOf({ lon: c.lon, retro: [] }).filter((x, n) => n < WEB_MAX || (top && x.a === c.lon[top.p] && x.b === c.lon[top.q])).map((x) => ({ ...x, best: !!top && x.a === c.lon[top.p] && x.b === c.lon[top.q] })),
    houses: { lit: BODIES.map((_, k) => k).concat([10, 11]), spin: c.asc || 360, cusps: c.cusps, horizon: 'ends', gold: 'all' },
    trio: { signs: [signAtLon(c.lon[0]), signAtLon(c.lon[1]), a], n: 3, ring: true, joined: true, gold: true, ruler: chartRuler(a), steps: true }, label: me.chart === c ? 'Your birth chart, on the wheel' : 'The chart of someone born today in London' };
}
/** What a lesson lights, as it reads in the middle of a sentence: a sign keeps its capital. */
const lightsOf = (x: Lesson) => (x.sign != null || x.orbs ? x.lights! : /^a([5-9]|10)/.test(x.id) ? x.lights![0].toLowerCase() + x.lights!.slice(1) : x.lights!.toLowerCase());
/** The drawing that stands for a lesson, if it has one of its own: a sign's figure, or its planets as discs. */
const artOf = (x: Lesson, field = false) => (x.sign != null && FIGS[x.sign] ? (field ? figArt(x.sign) : figSvg(x.sign, { art: true, lines: true })) : x.orbs || x.pic ? orbSvg(x.orbs ?? x.pic!, { field }) : x.moon != null ? phaseSvg(x.moon, { field, tight: !field }) : x.asp != null ? aspSvg(x.asp, { field }) : x.house != null ? houseSvg(x.house, { field }) : x.three != null ? bigSvg(x.three, { field }) : x.whole != null ? wholeSvg(x.whole, { field }) : '');
const figArt = (sign: number) => figSvg(sign, { art: true, lines: true, field: true, label: `${EMBLEM[sign]}, drawn over the stars of ${signName(sign)}` });
function lessonLine(x: Lesson, l: LearnState): string {
  const d = skyOf(l).done[x.id];
  if (d?.n) return d.best >= 1 ? 'Without a mistake' : `Best ${Math.round(d.best * 100)}%`;
  return !isOpen(x.id, skyOf(l).done) ? 'Locked' : x.kind === 'boss' ? 'Twelve questions' : x.kind === 'speed' ? `${x.speed!.secs} seconds` : 'About 3 minutes';
}
function unitHtml(u: Unit, i: number, l: LearnState): string {
  const done = skyOf(l).done, n = u.lessons.length, got = u.lessons.filter((x) => done[x.id]).length, next = nextLesson(done);
  return `<section class="unit w-unit"><header class="u-head"><span class="lbl">Unit ${i + 1} · ${got} of ${n}</span><h2>${esc(u.name)}</h2><p>${esc(u.line)}</p>
      <span class="u-pay${got === n ? ' got' : ''}">${got === n ? `${TICK}${unitXp(i + 1)} XP earned` : `Finish it for +${unitXp(i + 1)} XP`}</span></header>
    <ol class="w-les">${u.lessons.map((x, k) => { const d = done[x.id], open = isOpen(x.id, done), here = next?.id === x.id; return `<li><button class="w-row ${d ? 'done' : open ? 'open' : 'shut'}${here ? ' here' : ''}${d && d.best >= 1 ? ' gilt' : ''} ${x.kind}" data-lesson="${x.id}" aria-label="${esc(x.title)}${d ? ', finished' : open ? ', open' : ', locked'}"><span class="w-n${artOf(x) ? ' fig' : ''}">${artOf(x) || (d ? TICK : k + 1)}${d && artOf(x) ? `<i class="w-tick">${TICK}</i>` : ''}</span><span class="w-t"><b>${esc(x.title)}</b><small>${lessonLine(x, l)}</small></span>${here ? '<i class="s-go lbl">Start</i>' : ''}</button></li>`; }).join('')}</ol></section>`;
}
function questsHtml(l: LearnState): string {
  return l.day.q.map((id) => { const q = questById(id), at = Math.min(q.goal, q.of(l.day)), on = l.day.paid.includes(id); return `<li class="${on ? 'on' : ''}"><span class="q-ring" style="--k:${on ? 1 : at / q.goal}">${on ? TICK : ''}</span><span class="q-txt"><b>${q.name}</b><small>${on ? 'Done' : `${at} of ${q.goal}`}</small></span><i class="lbl">+${QUEST_XP}</i></li>`; }).join('');
}
function contHtml(l: LearnState): string {
  const s = skyOf(l), n = nextLesson(s.done), written = UNITS.filter((u) => u.lessons.length).length;
  if (!n && written === UNITS.length) return `<section class="cont"><div><p class="lbl over">All ten units</p><h2>The Wheel is finished</h2><p>The reading is written, and you can open it whenever you like. Practice keeps what you know bright, and in time turns it to gold.</p><button class="btn" data-reading>Open the reading</button><button class="btn ghost" data-act="practice">Practise</button></div></section>`;
  if (!n) return `<section class="cont"><div><p class="lbl over">Unit ${written} is finished</p><h2>More of the wheel is on its way</h2><p>Next up: ${esc(UNITS[written]?.name ?? 'the rest')}. Practice keeps what you know bright.</p><button class="btn" data-act="practice">Practise</button></div></section>`;
  const u = unitOf(n.id), art = artOf(n) ? `<span class="c-fig">${artOf(n, true)}</span>` : '';
  return `<section class="cont${art ? ' figd' : ''}">${art}<div><p class="lbl over">Unit ${UNITS.indexOf(u) + 1} · lesson ${u.lessons.indexOf(n) + 1} of ${u.lessons.length}</p><h2>${esc(n.title)}</h2><p>${lessonLine(n, l)}</p><button class="btn" data-start="${n.id}">${s.xp ? 'Continue' : 'Begin'}</button></div></section>`;
}
/** Beneath the wheel: the three signs at its centre, in words, and what would fill any that are missing. */
function threeLine(me: Me & { birth: Birth | null }): string {
  const t = threeOfMe(me), text = threeText(t);
  return `<p class="wm-three">${text.map((x) => `<b>${x}</b>`).join('')}${t.every((x) => x != null) ? '' : `<button class="lbl" data-birth>${text.length ? 'Fill in the rest' : 'Add your birth details'}<small>Optional</small></button>`}</p>`;
}
/** Which sky the wheel shows, once a whole chart has been read: today's, or a birth chart. */
let showing: 'today' | 'chart' = 'today';
// ---------- the reading ----------
/** What can be said of the learner: a whole reading with a birth time, a shorter one without, and an example for whoever has saved nothing. */
function myReading(me: Me & { birth: Birth | null }): { title: string; note: string; parts: Part[]; chart: Natal | null; ask: boolean } {
  if (me.chart) return { title: 'Your reading', note: 'From your own birth chart.', parts: readingOf(me.chart, true), chart: me.chart, ask: false };
  if (me.sun != null) {
    // a planet that changed sign that day is left out, since the hour would decide
    const at = (b: BodyId, h: number) => geo(b, new Date(me.birth!.utc + h * 3600000)).lonTrop, lon = BODIES.map((b) => (me.birth && signAtLon(at(b, -12)) === signAtLon(at(b, 12)) ? at(b, 0) : null));
    return { title: 'Your reading', note: me.birth ? 'From your day of birth. A birth time would add your rising sign, your houses and your chart ruler.' : 'From your birthday. A time and a place would give you a whole chart.', parts: dayReading(me.sun, lon), chart: null, ask: true };
  }
  return { title: 'A reading', note: 'Written for someone born today in London, at this hour. Add your birth details, and it is written for you instead.', parts: me.day ? readingOf(me.day, false) : [], chart: me.day ?? null, ask: true };
}
const partsHtml = (parts: Part[]) => parts.map((p, i) => `<section style="--i:${i}"><h3>${esc(p.title)}</h3><p>${esc(p.text)}</p></section>`).join('');
function readingHtml(me: Me & { birth: Birth | null }): string {
  const R = myReading(me), c = R.chart;
  return `<div class="rd-text"><p class="lbl over">${esc(R.note)}</p>${partsHtml(R.parts)}
    ${c ? `<details><summary>All ten planets, one by one</summary><ul>${PLANETS.map((_, k) => { const s = signAtLon(c.lon[k]), h = houseAt(c.lon[k], c.cusps); return `<li><b>${The(k)} in ${signName(s)}, ${ORD[h]} house</b>${esc(wholeOf(k, s, h))}</li>`; }).join('')}</ul></details>` : me.day ? `<details><summary>A whole reading, for someone born today</summary>${partsHtml(readingOf(me.day, false))}</details>` : ''}</div>`;
}
/** The finished wheel for the reading: the learner's own chart if there is one, today's sky if only a birthday is known, and otherwise the example. A turn of 360 leaves it where it is, but lets it be turned. */
function lastWheel(l: LearnState, me: Me & { birth: Birth | null }): string {
  const c = myReading(me).chart, w = c ? chartWheel(l, me, c) : ((x: RingOpts) => ({ ...x, houses: { ...x.houses, spin: 360 } }))(wheelFig(l, me));
  return `<div class="gr-wheel" style="--r0:${(w.houses!.spin ?? 0).toFixed(1)}deg">${ringSvg({ ...w, open: false })}</div>`;
}
function readingSheet(l: LearnState) {
  const me = who(l), R = myReading(me);
  openSheet(`<div class="sh-in rd" role="dialog" aria-modal="true" aria-label="${R.title}">${CLOSE}<div class="rd-side">${lastWheel(l, me)}${still ? '' : '<button class="btn ghost" data-turn>Turn the wheel again</button>'}</div>
    <div><h2>${R.title}</h2>${readingHtml(me)}${R.ask ? '<button class="btn ghost" data-birth>Add your birth details<small>Optional</small></button>' : ''}</div></div>`, '[data-close]');
}
/** How far the wheel was lit when last drawn, so that a finished lesson can be seen to light its part. */
let stood = -1;
function wheelHtml(l: LearnState): string {
  const me = who(l), done = skyOf(l).done, n = LIGHTS.filter((x) => done[x.id]).length, next = nextLesson(done), now = new Date(), rose = stood >= 0 && n > stood, fresh = rose && n <= 7 ? n : 0, soon = UNITS.filter((u) => !u.lessons.length);
  const last = rose ? LIGHTS.filter((x) => done[x.id])[n - 1] : null;
  stood = n;
  return `<h1 class="sr">The Wheel: learn astrology</h1><div class="wpage">
    <section class="w-map" aria-label="Your wheel"><div class="wm"${fresh ? ` data-new="${fresh}"` : last && n > 7 ? ` data-new="${last.sign != null ? 'sign' : last.orbs || MOVES[last.id] ? 'orb' : NEWS[last.id] ?? (last.id.startsWith('a4') ? 'pring' : 'half')}"` : ''}>${((w: RingOpts) => ringSvg({ ...w, fresh: last?.sign, freshOrbs: last ? last.orbs ?? MOVES[last.id] : undefined, houses: w.houses && last && HLIT[last.id] ? { ...w.houses, fresh: HLIT[last.id] } : w.houses }))(done['a10-5'] && showing === 'chart' && (me.chart ?? me.day) ? chartWheel(l, me, (me.chart ?? me.day)!) : wheelFig(l, me))}</div>
      ${done['a10-5'] ? `<div class="wm-sw" role="group" aria-label="Which sky the wheel shows"><button data-show="today" aria-pressed="${showing === 'today'}">Today’s sky</button><button data-show="chart" aria-pressed="${showing === 'chart'}">${me.chart ? 'Your chart' : 'Example chart'}</button></div>` : ''}
      <p class="wm-cap"><span class="lbl">${n} of ${LIGHTS.length} parts lit</span>${next ? `<span>Next: ${esc(next.lights ? lightsOf(next) : next.title.toLowerCase())}</span>` : `<span>${soon.length ? 'All that is written is lit' : 'The wheel is finished'}</span>`}</p>${done['a9-1'] ? threeLine(me) : ''}${done['a3-8'] ? `<div class="wm-btns">${done['a10-6'] ? '<button class="btn ghost sm-open" data-reading>The reading</button>' : ''}<button class="btn ghost sm-open" data-map>${done['a10-6'] ? 'Star-map' : 'Open the star-map'}</button></div>` : ''}</section>
    <aside>${contHtml(l)}<div class="slim">
      <a class="cod now" href="astrology.html"><span class="cod-c">${glyphSvg(signAt('sun', now))}</span><span><small class="lbl">The sky today</small><b>Sun in ${signName(signAt('sun', now))}</b><i>Moon in ${signName(signAt('moon', now))}${done['a5-1'] ? ` · ${PHASES[phaseOf(me.sky)].name}` : ''}</i></span></a>
      <a class="quests" href="#rewards" aria-label="Today’s quests: ${l.day.paid.length} of 3 done"><p class="lbl">Quests · ${l.day.paid.length} of 3</p><ul>${questsHtml(l)}</ul></a></div></aside>
    <div class="units">${UNITS.map((u, i) => (u.lessons.length ? unitHtml(u, i, l) : '')).join('')}
      ${soon.length ? `<section class="unit coming"><header class="u-head"><span class="lbl">Being written</span><h2>Coming up</h2></header><ol>${soon.map((u) => `<li><i>${UNITS.indexOf(u) + 1}</i><span><b>${esc(u.name)}</b><small>${esc(u.line)}</small></span></li>`).join('')}</ol></section>` : ''}</div></div>`;
}

// ---------- the sheets: a lesson, a sign, the welcome and the birth details ----------
let opener: HTMLElement | null = null;
function openSheet(html: string, focus = '[data-start], .btn, [data-close]') { sheet.innerHTML = html; sheet.hidden = false; ($(focus, sheet) ?? $('[data-close]', sheet))?.focus(); }
const shut = () => { if (sheet.hidden) return; if (sheet.querySelector('.hello')) keepSky((s) => { s.asked = true; }); sheet.hidden = true; sheet.innerHTML = ''; opener?.focus(); };
function lessonSheet(x: Lesson, l: LearnState) {
  const s = skyOf(l), open = isOpen(x.id, s.done), d = s.done[x.id], u = unitOf(x.id), k = u.lessons.indexOf(x), before = LESSONS[LESSONS.indexOf(x) - 1];
  openSheet(`<div class="sh-in les" role="dialog" aria-modal="true" aria-label="${esc(x.title)}">${CLOSE}<span class="sh-art${artOf(x) ? ' fig' : ''}">${x.sign != null && FIGS[x.sign] ? figSvg(x.sign, open ? { art: true, lines: true, field: true } : { field: true }) : artOf(x) ? artOf(x, true) : ringSvg({ ...(u === UNITS[0] ? mapFig(open ? k + 1 : 0, who(l)) : wheelFig(l, who(l))), map: false, open: false })}</span>
    <div><p class="lbl over">Unit ${UNITS.indexOf(u) + 1} · ${k + 1} of ${u.lessons.length}</p><h2>${esc(x.title)}</h2><p class="teach">${open ? esc(x.about) : `Finish “${esc(before.title)}” first, and this one opens.`}</p>
    ${open && x.lights ? `<p class="keys-l">Lights on your wheel: ${esc(lightsOf(x))}</p>` : ''}${d?.n ? `<p class="keys-l">${lessonLine(x, l)} · played ${d.n === 1 ? 'once' : `${d.n} times`}</p>` : ''}${open && ENDS.includes(x.id) && !d ? `<p class="keys-l">Finishing the unit: +${unitXp(ENDS.indexOf(x.id) + 1)} XP</p>` : ''}${open ? `<button class="btn" data-start="${x.id}">${d?.n ? 'Play again' : 'Start'}</button>` : ''}</div></div>`);
}
function signSheet(i: number, l: LearnState) {
  const n = litCount(l), o = opposite(i), ax = AXES[i % 6], mine = who(l).sun === i && n >= 6, done = skyOf(l).done, L = LORE[i], les = LESSONS.find((x) => x.sign === i), met = !!les && !!done[les.id], stage = stageOf(skyOf(l).known[`sign-${i}`]);
  const facts = [n >= 3 ? `${elOf(i)} sign` : '', n >= 4 ? modeOf(i) : '', n >= 5 ? `Opposite ${signName(o)}` : ''].filter(Boolean).join(' · ');
  const head = `<p class="lbl over">${mine ? 'Your Sun sign · ' : ''}${datesOf(i)}</p><h2>${signName(i)}</h2>${facts ? `<p class="keys-l">${facts}</p>` : ''}`, link = `<a class="btn ghost" href="astrology.html#${signName(i).toLowerCase()}">${signName(i)} in Astrology</a>`;
  if (met && L) {
    openSheet(`<div class="sh-in les sgn" role="dialog" aria-modal="true" aria-label="${signName(i)}" style="--c:${EL_RGB[elOf(i)]}">${CLOSE}<span class="sh-art fig">${figArt(i)}</span>
      <div>${head}<p class="teach">${esc(L.line)}</p>
      <dl class="sg-facts"><div><dt class="lbl">Key words</dt><dd>${L.keys.join(', ')}</dd></div><div><dt class="lbl">At its best</dt><dd>${L.best.join(', ')}</dd></div><div><dt class="lbl">Overdone</dt><dd>${L.over.join(', ')}</dd></div><div><dt class="lbl">Ruler</dt><dd><span class="sg-pl">${planetSvg(L.ruler.toLowerCase())}</span>${L.ruler === 'Sun' || L.ruler === 'Moon' ? 'The ' : ''}${L.ruler}${L.classic ? `, and ${L.classic} before it` : ''}</dd></div><div><dt class="lbl">Brightest star</dt><dd>${FIGS[i]!.chief[1]}, ${FIGS[i]!.chief[2]}</dd></div></dl>
      <p class="keys-l">${stage === 'gold' ? 'Known in gold' : stage === 'colour' ? 'In colour: practise on other days to turn it gold' : 'Met: practise it to bring it into colour'}</p>
      <div class="duo"><button class="btn" data-start="${les!.id}">Play again</button>${link}</div></div></div>`, '[data-close]');
    return;
  }
  const open = !!les && isOpen(les.id, done);
  openSheet(`<div class="sh-in les" role="dialog" aria-modal="true" aria-label="${signName(i)}" style="--c:${n >= 3 ? EL_RGB[elOf(i)] : '226,228,240'}">${CLOSE}<span class="sh-art sign">${glyphSvg(i)}</span>
    <div>${head}<p class="teach">${GLYPH[i]}.${n >= 5 ? ` ${i < 6 ? ax[0] : ax[1]}, facing ${signName(o)}: ${(i < 6 ? ax[1] : ax[0]).toLowerCase()}.` : ''}</p>
    <p class="teach small">${les ? (open ? `${signName(i)} has a lesson of its own, and it is open.` : `You meet ${signName(i)} in Unit ${UNITS.indexOf(unitOf(les.id)) + 1}, after the lessons before it.`) : `You will meet ${signName(i)} properly in Unit ${i < 6 ? 2 : 3}, which is still being written.`}</p>${open ? `<button class="btn" data-start="${les!.id}">Start</button>` : link}</div></div>`);
}
/** The first visit: what the Wheel is, and the offer to make it the learner's own. Both answers weigh the same. */
/** All twelve figures in their places round the wheel, each of which opens its sign. */
function starMap(l: LearnState) {
  const known = skyOf(l).known, figs = EMBLEM.map((what, i) => { const [x, y] = at(i * 30 + 15, 40); return `<button type="button" class="sm-fig ${stageOf(known[`sign-${i}`])}" data-sign="${i}" style="--x:${(50 + x).toFixed(1)}%;--y:${(50 + y).toFixed(1)}%;--c:${EL_RGB[elOf(i)]};--i:${i}" aria-label="${signName(i)}, ${what.toLowerCase()}">${FIGS[i] ? figSvg(i, { art: true, lines: true }) : glyphSvg(i)}<small>${signName(i)}</small></button>`; }).join('');
  openSheet(`<div class="sh-in smap" role="dialog" aria-modal="true" aria-label="Your star-map">${CLOSE}<div><p class="lbl over">All twelve signs</p><h2>Your star-map</h2></div>
    <div class="sm-stage"><span class="sm-ring">${ringSvg({ glyphs: true, whole: true, label: 'The wheel, with its twelve figures round it' })}</span>${figs}</div>
    <p class="teach small">The twelve figures, each in its place round the wheel. Tap one to open it.</p></div>`, '[data-close]');
}
/** What is known of one house: its theme, its sign, and what stands in it. */
function houseSheet(i: number, l: LearnState) {
  const Hh = HOUSES[i], stage = stageOf(skyOf(l).known[`house-${i}`]), me = who(l), sky = skyNow(), names = (ks: number[]) => (ks.length ? ks.map((k, n) => (n ? thep(k) : The(k))).join(', ') : 'No planets');
  const plain = BODIES.map((_, k) => k).filter((k) => signAtLon(sky.lon[k]) === i), own = me.chart ? BODIES.map((_, k) => k).filter((k) => houseAt(me.chart!.lon[k], me.chart!.cusps) === i) : null;
  openSheet(`<div class="sh-in les sgn" role="dialog" aria-modal="true" aria-label="${ORD[i]} house" style="--c:${HOUSE_RGB(i)}">${CLOSE}<span class="sh-art fig">${houseSvg(i, { field: true, label: `The ${ORD[i]} house, lit on the wheel` })}</span>
    <div><p class="lbl over">${i < 6 ? 'Below the horizon' : 'Above the horizon'}</p><h2>${ORD[i]} house</h2><p class="teach">${esc(Hh.about)}.</p>
    <dl class="sg-facts"><div><dt class="lbl">Its theme</dt><dd>${esc(Hh.title)}</dd></div><div><dt class="lbl">Takes after</dt><dd>${signName(i)}: ${esc(Hh.like)}</dd></div><div><dt class="lbl">On the plain wheel today</dt><dd>${esc(names(plain))}</dd></div>${own ? `<div><dt class="lbl">In your chart</dt><dd>${esc(names(own))}</dd></div>` : ''}</dl>
    <p class="keys-l">${stage === 'gold' ? 'Known in gold' : stage === 'colour' ? 'In colour: practise on other days to turn it gold' : 'Met: practise it to bring it into colour'}</p>
    <div class="duo"><button class="btn" data-start="${Object.keys(HLIT).find((id) => HLIT[id].includes(i))}">Play again</button><a class="btn ghost" href="astrology.html">The sky today</a></div></div></div>`, '[data-close]');
}
/** What is known of one aspect, and where it stands in the sky today. */
function aspectSheet(k: number, l: LearnState) {
  const A = ASPECTS[k], stage = stageOf(skyOf(l).known[`aspect-${k}`]), now = aspectsOf(skyNow()).filter((x) => x.kind === k), two = now.slice(0, 2).map((x) => `${thep(x.p)} and ${thep(x.q)}`);
  const today = now.length ? `${['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six'][now.length] ?? now.length} today: ${two.join(', ')}${now.length > 2 ? ' and more' : ''}` : 'None today';
  openSheet(`<div class="sh-in les sgn" role="dialog" aria-modal="true" aria-label="${A.name}" style="--c:${ASP_RGB[k]}">${CLOSE}<span class="sh-art fig">${aspSvg(k, { field: true, label: `The glyph of the ${A.name.toLowerCase()}: ${A.glyph.toLowerCase()}` })}</span>
    <div><p class="lbl over">${A.flows == null ? 'It joins' : A.flows ? 'It flows' : 'It tests'}</p><h2>${A.name}</h2><p class="teach">${esc(A.does)}.</p>
    <dl class="sg-facts"><div><dt class="lbl">Its word</dt><dd>${esc(A.word)}</dd></div><div><dt class="lbl">How far apart</dt><dd>${esc(APART[A.signs])}${k ? `, ${A.angle} degrees` : ''}</dd></div><div><dt class="lbl">Room</dt><dd>About ${A.room} degrees either side</dd></div><div><dt class="lbl">Its signs share</dt><dd>${esc(A.share)}</dd></div><div><dt class="lbl">In the sky</dt><dd>${esc(today)}</dd></div></dl>
    <p class="keys-l">${stage === 'gold' ? 'Known in gold' : stage === 'colour' ? 'In colour: practise on other days to turn it gold' : 'Met: practise it to bring it into colour'}</p>
    <div class="duo"><button class="btn" data-start="${['a6-1', 'a6-3', 'a6-2', 'a6-2', 'a6-1'][k]}">Play again</button><a class="btn ghost" href="astrology.html">The sky today</a></div></div></div>`, '[data-close]');
}
/** What is known of one phase of the Moon, and how far off it is today. */
function phaseSheet(k: number, l: LearnState) {
  const P = PHASES[k], stage = stageOf(skyOf(l).known[`phase-${k}`]), sky = skyNow(), now = phaseOf(sky), days = Math.round((((k * 45 - elongation(sky)) % 360 + 360) % 360) / 12.19);
  openSheet(`<div class="sh-in les sgn" role="dialog" aria-modal="true" aria-label="${P.name}" style="--c:${ORB_RGB[1]}">${CLOSE}<span class="sh-art fig">${phaseSvg(k, { field: true, label: `The Moon: ${P.look.toLowerCase()}` })}</span>
    <div><p class="lbl over">${k < 4 && k ? 'The light is growing' : k > 4 ? 'The light is shrinking' : k ? 'The turning point' : 'The beginning'}</p><h2>${P.name}</h2><p class="teach">${esc(P.look)}.</p>
    <dl class="sg-facts"><div><dt class="lbl">Its word</dt><dd>${esc(P.word)}</dd></div><div><dt class="lbl">A time for</dt><dd>${esc(P.does)}</dd></div><div><dt class="lbl">On the wheel</dt><dd>${['The Moon is with the Sun, in the same sign', 'The Moon is a little ahead of the Sun', 'The Moon is a quarter of the wheel ahead of the Sun', 'The Moon is nearing the sign opposite the Sun', 'The Moon is opposite the Sun', 'The Moon has passed the sign opposite the Sun', 'The Moon is a quarter of the wheel behind the Sun', 'The Moon is closing on the Sun again'][k]}</dd></div><div><dt class="lbl">Next</dt><dd>${now === k ? 'This is the Moon today' : days <= 1 ? 'About a day away' : `In about ${days} days`}</dd></div></dl>
    <p class="keys-l">${stage === 'gold' ? 'Known in gold' : stage === 'colour' ? 'In colour: practise on other days to turn it gold' : 'Met: practise it to bring it into colour'}</p>
    <div class="duo"><button class="btn" data-start="a5-1">Play again</button><a class="btn ghost" href="astrology.html">The sky today</a></div></div></div>`, '[data-close]');
}
let mapDue = false;   // the star-map opens by itself, once, when the last sign lesson's unit is finished
/** What is known of one planet, once it has been met. */
function orbSheet(i: number, l: LearnState) {
  const O = ORBS[i], stage = stageOf(skyOf(l).known[`planet-${i}`]), les = LESSONS.find((x) => x.orbs?.includes(i))!, name = i < 2 ? `The ${PLANETS[i]}` : PLANETS[i];
  openSheet(`<div class="sh-in les sgn" role="dialog" aria-modal="true" aria-label="${name}" style="--c:${ORB_RGB[i]}">${CLOSE}<span class="sh-art fig">${orbSvg(i, { field: true, label: `${PLANETS[i]}, drawn as a disc` })}</span>
    <div><p class="lbl over">${esc(O.title)}</p><h2>${name}</h2><p class="teach">${esc(O.line)}</p>
    <dl class="sg-facts"><div><dt class="lbl">Key words</dt><dd>${O.keys.join(', ')}</dd></div><div><dt class="lbl">Glyph</dt><dd><span class="sg-pl">${planetSvg(PLANETS[i].toLowerCase())}</span>${esc(O.parts)}</dd></div><div><dt class="lbl">Rules</dt><dd>${O.homes.map(signName).join(' and ')}${O.old ? `, and ${signName(O.old[0])} of old` : ''}</dd></div><div><dt class="lbl">Round the wheel</dt><dd>${esc(O.round[0].toUpperCase() + O.round.slice(1))}. ${esc(O.stay[0].toUpperCase() + O.stay.slice(1))} in each sign.</dd></div></dl>
    <p class="keys-l">${stage === 'gold' ? 'Known in gold' : stage === 'colour' ? 'In colour: practise on other days to turn it gold' : 'Met: practise it to bring it into colour'}</p>
    <div class="duo"><button class="btn" data-start="${les.id}">Play again</button><a class="btn ghost" href="astrology.html">The sky today</a></div></div></div>`, '[data-close]');
}
function welcome() {
  const b = myBirth();
  openSheet(`<div class="sh-in hello" role="dialog" aria-modal="true" aria-label="Welcome to the Wheel"><span class="sh-art">${ringSvg({ glyphs: true, els: true })}</span>
    <div><p class="lbl over">Welcome</p><h2>The Wheel</h2><p class="teach">Learn astrology a few minutes at a time. Each lesson lights another part of the wheel, until it is a chart you can read.</p>
    ${b ? `<p class="teach">Your saved chart${b.name && b.name !== 'Me' ? `, ${esc(b.name)},` : ''} will be used in the lessons about you.</p><button class="btn" data-hello="no">Begin</button>`
      : `<p class="teach">Lessons can use your own birth details, so that the wheel becomes yours. This is optional, and you can add them at any time.</p><div class="duo"><button class="btn ghost" data-hello="add">Add my birth details</button><button class="btn ghost" data-hello="no">Not now</button></div>`}</div></div>`, '[data-hello]');
}
let place: Place | null = null, seek = 0;
function birthSheet() {
  place = null;
  openSheet(`<form class="sh-in birth" role="dialog" aria-modal="true" aria-label="Your birth details" novalidate>${CLOSE}<div><p class="lbl over">Optional</p><h2>Your birth details</h2>
    <label><span class="lbl">Date of birth</span><input type="date" name="date" min="1900-01-01" max="${today()}" required></label>
    <label><span class="lbl">Time of birth</span><input type="time" name="time"></label>
    <label class="chk"><input type="checkbox" name="unknown"><span>I don’t know the time</span></label>
    <label><span class="lbl">Place of birth</span><input type="search" name="place" autocomplete="off" placeholder="Town or city" aria-describedby="b-note"></label><ul class="b-places" aria-label="Places found"></ul>
    <p class="teach small" id="b-note">Kept on this device with My chart, and in your private account only if you are signed in. Finding the place sends its name, and nothing else, to a map service. With a date alone, only your Sun sign is kept.</p>
    <p class="b-msg" role="alert"></p><button class="btn">Save</button></div></form>`, 'input[name=date]');
}
function saveBirth(f: HTMLFormElement) {
  const d = new FormData(f), date = String(d.get('date') ?? ''), unknown = d.get('unknown') === 'on', t = String(d.get('time') ?? ''), msg = (m: string) => { $('.b-msg', f).textContent = m; };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date > today() || date < '1900-01-01') return msg('Enter your date of birth.');
  if (!place) {
    if (String(d.get('place') ?? '').trim()) return msg('Choose your birthplace from the list, or clear it to keep your Sun sign alone.');
    const sun = signAt('sun', new Date(`${date}T12:00:00Z`)); keepSky((s) => { s.sun = sun; s.asked = true; });
  } else {
    if (!unknown && !/^\d{2}:\d{2}/.test(t)) return msg('Enter your birth time, or tick “I don’t know the time”.');
    const time = unknown ? null : t.slice(0, 5); let utc: number;
    try { utc = zonedToUtc(date, time ?? '12:00', place.tz); } catch { return msg('That time zone is not known to this browser.'); }
    if (!isFinite(utc)) return msg('That date could not be read.');
    const store = loadStore(), birth: Birth = { id: Date.now().toString(36), name: 'Me', date, time, place: place.label, lat: place.lat, lon: place.lon, tz: place.tz, utc };
    store.charts.push(birth); store.active = birth.id;
    if (!saveStore(store)) return msg('This device would not save the chart.');
    void import('../profile').then(({ loadProfile, saveProfile }) => { const p = loadProfile(); p.me = birth.id; if (p.name) { birth.name = p.name; saveStore(store); } saveProfile(p); });
    keepSky((s) => { s.asked = true; });
  }
  const sun = who().sun!;
  openSheet(`<div class="sh-in les" role="dialog" aria-modal="true" aria-label="Saved" style="--c:${EL_RGB[elOf(sun)]}"><span class="sh-art sign">${glyphSvg(sun)}</span><div><p class="lbl over">Saved</p><h2>Your Sun is in ${signName(sun)}</h2><p class="teach">${place ? 'Your chart is saved with My chart, and the lessons about you will use it.' : 'Your Sun sign is kept. Add a time and a place whenever you like, for the lessons on the Moon and the rising sign.'}</p><button class="btn" data-close>Continue</button></div></div>`);
  void draw(true);
}
sheet.addEventListener('input', (e) => {
  const el = e.target as HTMLInputElement; if (el.name !== 'place') return;
  const q = el.value.trim(), list = $('.b-places', sheet), my = ++seek; place = null;
  if (q.length < 2) { list.innerHTML = ''; return; }
  window.setTimeout(() => { if (my !== seek) return; searchPlaces(q).then((found) => { if (my !== seek) return; list.innerHTML = found.length ? found.map((p, i) => `<li><button type="button" data-place="${i}">${esc(p.label)}</button></li>`).join('') : '<li class="none">No place found by that name.</li>'; (list as HTMLElement & { found?: Place[] }).found = found; }, () => { if (my === seek) list.innerHTML = '<li class="none">The place could not be looked up just now. You can save the date alone, and add the place later.</li>'; }); }, 350);
});
sheet.addEventListener('submit', (e) => { e.preventDefault(); saveBirth(e.target as HTMLFormElement); });
sheet.addEventListener('click', (e) => {
  const t = e.target as HTMLElement, b = t.closest<HTMLElement>('button, a');
  if (b?.dataset.place) { const list = $('.b-places', sheet) as HTMLElement & { found?: Place[] }; place = list.found![Number(b.dataset.place)]; $<HTMLInputElement>('input[name=place]', sheet).value = place.label; list.innerHTML = ''; seek++; return; }
  if (b?.dataset.hello) { keepSky((s) => { s.asked = true; }); if (b.dataset.hello === 'add') birthSheet(); else shut(); return; }
  if (b?.dataset.start) { shut(); sfx.tap(); go(b.dataset.start); return; }
  if (b?.hasAttribute('data-turn')) { const w = $('.gr-wheel', sheet); w.classList.remove('turning'); void w.offsetWidth; w.classList.add('turning'); sfx.turn(); sheet.scrollTo({ top: 0, behavior: 'smooth' }); return; }
  if (b?.hasAttribute('data-birth')) { birthSheet(); return; }
  if (b?.dataset.sign) { sfx.tap(); signSheet(Number(b.dataset.sign), read()); return; }
  if (t === sheet || b?.hasAttribute('data-close')) shut();
});
addEventListener('keydown', (e) => { if (e.key === 'Escape' && !sheet.hidden) shut(); });

// ---------- the other tabs ----------
function practiceHtml(l: LearnState): string {
  const ok = canPractise(skyOf(l).done);
  return `<section class="pane"><p class="lbl over">${ok ? 'Eight questions' : 'Not open yet'}</p><h1>Practice</h1><span class="p-art">${ringSvg({ ...wheelFig(l, who(l)), map: false, open: false })}</span>
    ${ok ? '<p class="teach">A short round drawn from the lessons you have finished: the wheel, and every sign, planet, phase, aspect and house you have met. It keeps your hand in, your streak alive, and turns what you know to gold.</p><button class="btn" data-act="practice">Practise</button>'
      : '<p class="teach">Finish the first two lessons, and a short practice round opens here.</p><a class="btn" href="#wheel">To the Wheel</a>'}</section>`;
}
function skyHtml(l: LearnState): string {
  const s = skyOf(l), me = who(l), all = Object.values(s.known).map((c) => stageOf(c)), n = (x: string) => all.filter((y) => y === x).length, total = KINDS.reduce((a, k) => a + k.n, 0), glyphs = !!s.done['a1-2'];
  return `<section class="pane wide"><h1>Your sky</h1><p class="teach">Every sign, planet and house starts dark. Meet it in a lesson, bring it into colour with practice, and in time turn it to gold.</p>
    <dl class="tally"><div><dt class="lbl">Met</dt><dd>${all.length}<small> / ${total}</small></dd></div><div><dt class="lbl">In colour</dt><dd>${n('colour') + n('gold')}</dd></div><div><dt class="lbl">Gold</dt><dd>${n('gold')}</dd></div></dl>
    <div class="you"${me.sun != null ? ` style="--c:${EL_RGB[elOf(me.sun)]}"` : ''}>${me.sun != null ? `<span class="you-g">${glyphSvg(me.sun)}</span><span><small class="lbl">${me.birth ? 'From your chart' : 'From your birthday'}</small><b>Your Sun is in ${signName(me.sun)}</b><i>${me.birth ? `${esc(me.birth.place)}${me.birth.time ? '' : ' · birth time not known'}` : 'A time and a place would add your Moon and rising sign'}</i></span>${me.birth ? '<a class="lbl" href="astrology.html#mychart">My chart</a>' : '<button class="lbl" data-birth>Add details</button>'}`
      : '<span class="you-g"></span><span><small class="lbl">Optional</small><b>Make the wheel yours</b><i>Add your birth details, and lessons will use your own chart</i></span><button class="lbl" data-birth>Add details</button>'}</div>
    ${KINDS.map((k) => `<h2 class="g-name">${k.name}<small>Unit ${k.unit}${k.id === 'sign' ? ' and 3' : k.id === 'house' ? ' and 8' : ''}</small></h2><div class="tiles">${Array.from({ length: k.n }, (_, i) => { const st = k.id === 'sign' || k.id === 'planet' || k.id === 'phase' || k.id === 'aspect' || k.id === 'house' ? stageOf(s.known[`${k.id}-${i}`]) : 'unmet'; if (k.id === 'house') return st !== 'unmet' && HOUSES[i] ? `<button class="tile orb hs ${st}" data-house="${i}" style="--c:${HOUSE_RGB(i)}" aria-label="${ORD[i]} house, ${st === 'gold' ? 'known in gold' : st === 'colour' ? 'in colour' : 'met'}">${houseSvg(i)}<small>${HOUSES[i].title.split(' ')[0]}</small></button>` : `<span class="tile unmet" role="img" aria-label="Not met yet"></span>`; if (k.id === 'aspect') return st !== 'unmet' ? `<button class="tile orb as ${st}" data-aspect="${i}" style="--c:${ASP_RGB[i]}" aria-label="${ASPECTS[i].name}, ${st === 'gold' ? 'known in gold' : st === 'colour' ? 'in colour' : 'met'}">${aspSvg(i)}<small>${ASPECTS[i].name}</small></button>` : `<span class="tile unmet" role="img" aria-label="Not met yet"></span>`; if (k.id === 'phase') return st !== 'unmet' ? `<button class="tile orb ph ${st}" data-phase="${i}" style="--c:${ORB_RGB[1]}" aria-label="${PHASES[i].name}, ${st === 'gold' ? 'known in gold' : st === 'colour' ? 'in colour' : 'met'}">${phaseSvg(i, { tight: true })}<small>${['New', 'Crescent', 'First quarter', 'Gibbous', 'Full', 'Gibbous', 'Last quarter', 'Crescent'][i]}</small></button>` : `<span class="tile unmet ph" role="img" aria-label="Not met yet"></span>`; if (k.id === 'planet') return st !== 'unmet' ? `<button class="tile orb ${st}" data-orb="${i}" style="--c:${ORB_RGB[i]}" aria-label="${PLANETS[i]}, ${st === 'gold' ? 'known in gold' : st === 'colour' ? 'in colour' : 'met'}">${orbSvg(i)}<small>${PLANETS[i]}</small></button>` : `<span class="tile unmet" role="img" aria-label="${s.done['a3-8'] ? `${PLANETS[i]}, not met yet` : 'Not met yet'}">${s.done['a3-8'] ? planetSvg(PLANETS[i].toLowerCase()) : ''}</span>`; return st !== 'unmet' && FIGS[i] ? `<button class="tile ${st}" data-sign="${i}" style="--c:${EL_RGB[elOf(i)]}" aria-label="${signName(i)}, ${st === 'gold' ? 'known in gold' : st === 'colour' ? 'in colour' : 'met'}">${figSvg(i, { art: true, lines: true })}<small>${signName(i)}</small></button>` : `<span class="tile unmet" role="img" aria-label="${k.id === 'sign' && glyphs ? `${signName(i)}, not met yet` : 'Not met yet'}">${k.id === 'sign' && glyphs ? glyphSvg(i) : ''}</span>`; }).join('')}</div>`).join('')}</section>`;
}
function rewardsHtml(l: LearnState): string {
  const s = skyOf(l), v = levelInfo(l.xp), mine = levelOf(s.xp), rank = skyRank(s.xp), paid = ENDS.map((id) => s.units.includes(id));
  return `<section class="pane wide"><p class="lbl over">Level ${v.level}</p><h1>${rank[1]}</h1><p class="teach">${rank[2]}</p>
    <div class="xpbar"><i style="transform:scaleX(${v.share.toFixed(3)})"></i></div><p class="lbl xpt">${v.need - v.into} XP to level ${v.level + 1}</p>
    <ol class="ranks">${SKY_RANKS.map(([n, name]) => `<li class="${mine >= n ? 'on' : ''}"><i></i><b>${name}</b><small>${n === 1 ? 'Start' : `${levelAt(n).toLocaleString('en')} XP on the Wheel`}</small></li>`).join('')}</ol>
    <p class="teach small">Your level counts everything you learn in Lumerian. This rank counts astrology alone: ${s.xp.toLocaleString('en')} XP so far.</p>
    <h2 class="g-name">Today’s quests</h2><div class="quests in-pane"><ul>${questsHtml(l)}</ul><p class="lbl all3">${l.day.paid.length === 3 ? 'All three done' : `All three: +${ALL_QUESTS_XP} more`}</p></div>
    <h2 class="g-name">Unit rewards</h2><div class="uw-stair ten" role="img" aria-label="${paid.filter(Boolean).length} of ${paid.length} unit rewards earned">${paid.map((x, i) => `<i class="${x ? 'on' : ''}" style="--i:${i};--h:${(i + 1) / paid.length}"><small>${i + 1}</small></i>`).join('')}</div>
    <a class="btn ghost" href="profile.html">Your profile and stats</a><div class="rw-bdg"></div></section>`;
}
/** The Wheel's own badges, below the rest of the page. What earlier lessons had already earned is given as they are first shown. */
async function badgesIn() {
  const { allBadges, checkBadges } = await import('../achievements'), got = new Set(checkBadges().map((b) => b.id)), box = view.querySelector('.rw-bdg'); if (!box) return;
  const all = allBadges().filter((x) => x.b.id.startsWith('sky-'));
  box.innerHTML = `<h2 class="g-name">Badges · ${all.filter((x) => x.on).length} of ${all.length}</h2><ul class="bdgs">${all.map(({ b, on, at }, i) => badgeItem(b, { on: !!on, hide: !!b.secret && !on, at, date: on, fresh: got.has(b.id) }, i)).join('')}</ul>`;
}

// ---------- drawing ----------
function draw(keep = false) {
  const l = read(); head(l); document.body.dataset.tab = tab;
  view.innerHTML = tab === 'wheel' ? wheelHtml(l) : tab === 'practice' ? practiceHtml(l) : tab === 'sky' ? skyHtml(l) : rewardsHtml(l);
  if (tab === 'rewards') void badgesIn();
  view.classList.remove('in'); void view.offsetWidth; view.classList.add('in');
  if (!keep) scrollTo(0, 0);
  if (mapDue && tab === 'wheel' && table.hidden) { mapDue = false; setTimeout(() => { if (tab === 'wheel' && table.hidden && sheet.hidden) starMap(read()); }, still ? 200 : 2400); }
}

// ---------- playing ----------
function openTable(o: { id: string | null; kind: Result['kind']; lesson?: Lesson }) {
  table.hidden = false; document.body.classList.add('playing'); void import('../achievements');
  const l = read(), me = { ...who(l), nth: o.id ? skyOf(l).done[o.id]?.n ?? 0 : 0 };
  stopPlay = play({ host: table, kind: o.kind, id: o.id, me, rounds: o.lesson ? o.lesson.build(Math.random, me) : buildPractice(skyOf(l).done, Math.random), speed: o.lesson?.speed, born: (sun) => keepSky((s) => { s.sun = sun; }), quit: leaveTable, done: (r) => void settle(r) });
}
let came = false;   // the lesson was opened from this page, so leaving it goes back
function leaveTable() { stopPlay = null; if (came) { came = false; history.back(); } else location.hash = '#wheel'; }
function closeTable() { stopPlay?.(); stopPlay = null; if (table.hidden) return; table.hidden = true; table.innerHTML = ''; table.onclick = null; document.body.classList.remove('playing'); }

// ---------- what a round earned ----------
const count = (el: HTMLElement, to: number) => { if (still) { el.textContent = `+${to}`; return; } const t0 = performance.now(), step = (t: number) => { const k = Math.min(1, (t - t0) / 900); el.textContent = `+${Math.round(to * (1 - (1 - k) ** 3))}`; if (k < 1) requestAnimationFrame(step); }; requestAnimationFrame(step); };
const NEXT = '<button class="btn go">Continue</button>';
async function settle(r: Result) {
  stopPlay = null;
  const before = read(), firstTime = !!r.id && !skyOf(before).done[r.id], p = loadProgress(), w: Reward = finishSky(p, r, new Date(), omens(r, skyNow(), moonToday(), who(before).sun)); save(p);
  const { checkBadges } = await import('../achievements'), got = checkBadges(), after = learnOf(p), was = skyRank(skyOf(before).xp)[1], now = skyRank(skyOf(after).xp)[1];
  const screens: (() => void)[] = [() => earned(r, w, firstTime)];
  if (w.units.length) screens.push(() => unitDone(w));
  if (levelOf(w.to) > levelOf(w.from) || was !== now) screens.push(() => levelUp(w, was !== now));
  if (got.length) for (const s of strikes(got)) screens.push(() => s(table, NEXT));
  if (r.id === 'a10-6' && firstTime) screens.push(grand);
  const next = r.id ? nextLesson(skyOf(after).done) : null;
  let i = 0;
  const step = () => {
    screens[i]();
    if (i === screens.length - 1) { const b = table.querySelector<HTMLElement>('.go')!; if (next) b.outerHTML = `<button class="btn go" data-next="${next.id}"><span>Next: ${esc(next.title)}</span></button><button class="btn ghost go">Back to the Wheel</button>`; else b.textContent = 'Back to the Wheel'; }
    (table.querySelector<HTMLElement>('.gr-skip') ?? table.querySelector<HTMLElement>('.go')!).focus({ preventScroll: true }); table.scrollTop = 0;
  };
  table.onclick = (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('.go'); if (!b) return;
    if (++i < screens.length) { step(); return; }
    table.onclick = null; sfx.tap();
    if (b.dataset.next) location.replace(`#l=${b.dataset.next}`); else leaveTable();
  };
  step();
}
function earned(r: Result, w: Reward, firstTime: boolean) {
  const l = read(), v = levelInfo(w.to), x = r.id ? lessonById(r.id) : null, share = r.of ? Math.round((r.right / r.of) * 100) : 100, me = who(l);
  const headline = r.kind === 'speed' ? 'Time' : r.of && r.right === r.of ? 'Without a mistake' : r.kind === 'boss' ? 'The challenge is met' : share < 60 ? 'You made it through' : 'Well done';
  const rose = w.cards.filter((c) => c.was !== c.now).map((c) => { const pl = c.slug.startsWith('planet-'), ph = c.slug.startsWith('phase-'), as = c.slug.startsWith('aspect-'), ho = c.slug.startsWith('house-'), i = Number(c.slug.slice(c.slug.indexOf('-') + 1)); return `<li class="${c.now}${ph ? ' ph' : ''}" style="--c:${ho ? HOUSE_RGB(i) : as ? ASP_RGB[i] : ph ? ORB_RGB[1] : pl ? ORB_RGB[i] : EL_RGB[elOf(i)]}">${ho ? `<i class="hn">${i + 1}</i>` : as ? aspGl(i) : ph ? phaseSvg(i, { tight: true }) : pl ? planetSvg(PLANETS[i].toLowerCase()) : glyphSvg(i)}<span>${ho ? `${ORD[i]} house` : as ? ASPECTS[i].name : ph ? PHASES[i].name : pl ? PLANETS[i] : signName(i)}</span><small>${c.now === 'gold' ? 'Gold' : c.now === 'colour' ? 'In colour' : 'Met'}</small></li>`; }).join('');
  table.innerHTML = `<div class="won"><p class="lbl over">${x ? esc(x.title) : 'Practice'}</p><h2>${headline}</h2><p class="teach">${r.kind === 'speed' ? `${r.right} right in ${x?.speed?.secs ?? 60} seconds.` : `${r.right} of ${r.of} right first time.`}</p>
    ${x?.lights && firstTime ? `<div class="w-lit"><span class="wl-art${artOf(x) ? ' fig' : ''}">${artOf(x) || ringSvg({ ...wheelFig(l, me), map: false, open: false })}</span><span><small class="lbl">Now lit on your wheel</small><b>${esc(x.lights)}</b></span></div>` : ''}${rose ? `<ul class="w-rose">${rose}</ul>` : ''}
    <p class="big-xp"><b>+0</b> XP</p><ul class="parts">${w.parts.map(([n, k], i) => `<li style="--i:${i}"><span>${esc(n)}</span><b>+${k}</b></li>`).join('')}</ul>
    <div class="xpbar"><i style="transform:scaleX(${v.share.toFixed(3)})"></i></div><p class="lbl xpt">Level ${v.level} · ${skyRank(skyOf(l).xp)[1]}</p>${NEXT}</div>`;
  sfx.done(); count($('.big-xp b', table), w.xp);
}
/** A unit finished: its seal, what it paid, and the stair of rewards climbing towards the end of the course. */
function unitDone(w: Reward) {
  const l = read(), n = w.units[w.units.length - 1], u = UNITS[n - 1], paid = w.units.reduce((a, k) => a + unitXp(k), 0), on = ENDS.map((id) => skyOf(l).units.includes(id)), next = on.indexOf(false);
  table.innerHTML = `<div class="won unit-won"><div class="uw-seal"><svg viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="95"/><circle cx="100" cy="100" r="82"/>${u.lessons.map((_, i) => `<circle class="uw-dot" style="--i:${i}" cx="100" cy="11.500" r="4.500" transform="rotate(${(360 / u.lessons.length) * i} 100 100)"/>`).join('')}${Array.from({ length: 48 }, (_, i) => `<path d="M100 5V${i % 4 ? 9 : 13}" transform="rotate(${i * 7.5 + 3.75} 100 100)"/>`).join('')}</svg><span class="uw-art">${ringSvg({ ...wheelFig(l, who(l)), map: false, open: false })}</span></div>
    <p class="lbl over">Unit ${n} finished</p><h2>${esc(u.name)}</h2><p class="big-xp"><b>+0</b> XP</p>
    <div class="uw-stair ten" role="img" aria-label="${on.filter(Boolean).length} of ${on.length} unit rewards earned">${on.map((x, i) => `<i class="${x ? 'on' : ''}${w.units.includes(i + 1) ? ' new' : ''}" style="--i:${i};--h:${(i + 1) / on.length}"><small>${i + 1}</small></i>`).join('')}</div>
    <p class="teach">${n === 3 ? 'All twelve signs are yours, and your star-map is ready. ' : ''}${next < 0 ? 'Every reward on the Wheel is yours.' : `Next: ${esc(UNITS[next].name)}, worth ${unitXp(next + 1)} XP${UNITS[next].lessons.length ? '' : ' when it is written'}.`}</p>${NEXT}</div>`;
  sfx.level(); count($('.big-xp b', table), paid); if (n === 3) mapDue = true;
  setTimeout(() => { const seal = table.querySelector('.uw-art'); if (seal) spray(table, mid(seal), 'gold', 44, 190); }, still ? 0 : 1650);
}
/** The grand ending: the finished wheel lights ring by ring as it makes one slow turn, and then the reading is written beneath it. */
function grand() {
  const l = read(), me = who(l), R = myReading(me);
  table.innerHTML = `<div class="won grand${still ? '' : ' wait'}"><p class="lbl over">All ${LIGHTS.length} parts are lit</p><h2>The wheel is finished</h2>${lastWheel(l, me)}
    ${still ? '' : '<button class="btn ghost gr-skip">Go to the reading</button>'}<div class="gr-read"><h2>${R.title}</h2>${readingHtml(me)}<p class="teach small">${R.ask ? 'You can add your birth details at any time under Your sky. It is optional. ' : ''}The reading stays with your wheel. Open it whenever you like.</p>${NEXT}</div></div>`;
  const host = $('.grand', table), wheel = $('.gr-wheel', table); sfx.level(); if (still) return;
  wheel.classList.add('turning');
  let over = false; const settleDown = (skipped: boolean) => { if (over || !host.isConnected) return; over = true; host.classList.remove('wait'); $('.gr-skip', table).remove(); if (skipped) wheel.classList.remove('turning'); else spray(table, mid(wheel), 'gold', 60, 230); sfx.done(); $('.go', table).focus({ preventScroll: true }); if (skipped) $('.gr-read', table).scrollIntoView({ block: 'start' }); };
  $('.gr-skip', table).addEventListener('click', () => settleDown(true)); setTimeout(() => settleDown(false), 12400);
}
function levelUp(w: Reward, rose: boolean) {
  const v = levelInfo(w.to), rank = skyRank(skyOf(read()).xp);
  table.innerHTML = `<div class="won level"><div class="burst" aria-hidden="true">${Array.from({ length: 16 }, (_, i) => `<i style="--i:${i}"></i>`).join('')}</div><p class="lbl over">${rose ? 'A new rank' : 'Level up'}</p><p class="lv">${v.level}</p><h2>${rank[1]}</h2><p class="teach">${rose ? rank[2] : `${v.need} XP to the next level.`}</p>${NEXT}</div>`;
  sfx.level();
}

// ---------- the address: #wheel, #practice, #sky, #rewards, and #l=a1-1 for a lesson ----------
function route() {
  const h = location.hash.slice(1), l = read(), done = skyOf(l).done; shut();
  if (h.startsWith('l=')) {
    const id = h.slice(2), les = lessonById(id);
    if (les && isOpen(id, done)) { closeTable(); openTable({ id, kind: les.kind, lesson: les }); return; }
    if (id === 'practice' && canPractise(done)) { closeTable(); openTable({ id: null, kind: 'practice' }); return; }
    location.replace('#wheel'); return;
  }
  const was = tab, played = !table.hidden; closeTable(); tab = TABS.includes(h as Tab) ? (h as Tab) : 'wheel';
  draw(shown && was === tab && !played); shown = true;
  if (!skyOf(l).asked && !Object.keys(done).length) welcome();
}
addEventListener('hashchange', route);
const go = (h: string) => { came = true; location.hash = `#l=${h}`; };
view.addEventListener('click', (e) => {
  const t = e.target as Element, b = t.closest<HTMLElement>('button'), seg = t.closest<SVGElement>('.wm .zs[role=button]'); opener = b ?? (seg as unknown as HTMLElement);
  if (seg) { signSheet(Number(seg.dataset.s), read()); return; }
  if (!b) return;
  if (b.dataset.start) { sfx.tap(); go(b.dataset.start); }
  else if (b.dataset.lesson) lessonSheet(lessonById(b.dataset.lesson)!, read());
  else if (b.dataset.act) go(b.dataset.act);
  else if (b.hasAttribute('data-birth')) birthSheet();
  else if (b.dataset.sign) signSheet(Number(b.dataset.sign), read());
  else if (b.dataset.orb) orbSheet(Number(b.dataset.orb), read());
  else if (b.dataset.phase) phaseSheet(Number(b.dataset.phase), read());
  else if (b.dataset.aspect) aspectSheet(Number(b.dataset.aspect), read());
  else if (b.dataset.house) houseSheet(Number(b.dataset.house), read());
  else if (b.hasAttribute('data-map')) starMap(read());
  else if (b.hasAttribute('data-reading')) readingSheet(read());
  else if (b.dataset.show) { showing = b.dataset.show as typeof showing; sfx.turn(); draw(true); view.querySelector<HTMLElement>(`[data-show="${showing}"]`)?.focus({ preventScroll: true }); }
});
view.addEventListener('keydown', (e) => { const seg = (e.target as Element).closest<SVGElement>('.wm .zs[role=button]'); if (seg && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); opener = seg as unknown as HTMLElement; signSheet(Number(seg.dataset.s), read()); } });
$('.quiet-b').addEventListener('click', () => { setQuiet(!isQuiet()); head(read()); if (!isQuiet()) sfx.right(1); });
// a new day, or another tab's lesson, while this page was away
document.addEventListener('visibilitychange', () => { if (!document.hidden && table.hidden && sheet.hidden) draw(true); });
route();
wireBadges();
