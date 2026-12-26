// The learner's own wheel: who they are, the sky as it stands, and how much of the wheel their lessons have lit.
// The Wheel's own page draws it large, and Home draws it small (tile.ts).
import { geo, speed, type BodyId } from '../ephemeris';
import { loadStore, buildChart, type Birth } from '../natal';
import { skyOf, type LearnState } from '../learn/state';
import { UNITS, LIGHTS, PLANETS, metSigns, metOrbs, signAtLon, signName, linesOf, strongest, fullSign, chartRuler, type Lesson, type Me, type Natal, type Sky } from './course';
import type { RingOpts } from './ring';

export const signAt = (id: 'sun' | 'moon', when: Date) => Math.floor(geo(id, when).lonTrop / 30) % 12;

// ---------- the learner: a saved chart if there is one, or the sign of a birthday given in a lesson ----------
export function myBirth(): Birth | null {
  const store = loadStore(); let me: string | null = null;
  try { me = JSON.parse(localStorage.getItem('orrery.profile') ?? '{}').me ?? null; } catch { /* storage unavailable */ }
  return store.charts.find((c) => c.id === me) ?? store.charts.find((c) => c.id === store.active) ?? (store.charts.length === 1 ? store.charts[0] : null);
}
/** The sky now: where the ten planets stand and which are moving backwards. Worked out afresh once a minute. */
export const BODIES = PLANETS.map((p) => p.toLowerCase()) as BodyId[];
let skyAt = 0, skyKept: Sky | null = null;
export function skyNow(): Sky {
  const t = Date.now();
  if (!skyKept || t - skyAt > 60000) { const d = new Date(t); skyKept = { lon: BODIES.map((b) => geo(b, d).lonTrop), retro: BODIES.map((b, i) => i > 1 && speed(b, d) < 0) }; skyAt = t; }
  return skyKept;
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
export function threeOfMe(me: Me & { birth: Birth | null }): (number | null)[] {
  if (me.chart) return [signAtLon(me.chart.lon[0]), signAtLon(me.chart.lon[1]), signAtLon(me.chart.asc)];
  const at = (h: number) => signAt('moon', new Date(me.birth!.utc + h * 3600000));
  return [me.sun, me.birth && at(-12) === at(12) ? at(0) : null, null];
}
export const threeText = (t: (number | null)[]) => [t[0] != null ? `Sun in ${signName(t[0])}` : '', t[1] != null ? `Moon in ${signName(t[1])}` : '', t[2] != null ? `${signName(t[2])} rising` : ''].filter(Boolean);
export function who(l: LearnState): Me & { birth: Birth | null } {
  const birth = myBirth();
  return { birth, sun: birth ? signAt('sun', new Date(birth.utc)) : skyOf(l).sun ?? null, todayLon: geo('sun', new Date()).lonTrop, sky: skyNow(), chart: natalOf(birth), day: dayChart() };
}

// ---------- the wheel, as far as it is lit ----------
/** How much of the wheel is lit: one more part for every lesson finished. */
export const litCount = (l: LearnState) => UNITS[0].lessons.filter((x) => skyOf(l).done[x.id]).length;
export function mapFig(n: number, me: Me): RingOpts {
  return { map: true, rim: n >= 1, glyphs: n >= 2, els: n >= 3, modes: n >= 4, axes: n >= 5, you: n >= 6 ? me.sun : null, sun: n >= 1 ? me.todayLon : null, gold: n >= 7, open: n >= 2,
    label: 'Your wheel' };
}
/** The planets that each lesson of Unit 5 moves from the sign it rules to where it stands today. */
export const MOVES: Record<string, number[]> = { 'a5-2': [1], 'a5-3': [0, 2, 3, 4], 'a5-4': [5, 6, 7, 8, 9] };
/** The houses each lesson lights on the map. */
export const HLIT: Record<string, number[]> = { 'a7-2': [0, 1], 'a7-3': [2, 3], 'a7-4': [4, 5], 'a8-1': [6, 7], 'a8-2': [8, 9], 'a8-3': [10, 11] };
/** The kinds of aspect that each lesson draws on the map, and the most lines it will carry. */
export const WEB: Record<string, number[]> = { 'a6-1': [0, 4], 'a6-2': [2, 3], 'a6-3': [1] }, WEB_MAX = 10;
/** The wheel as far as it is lit: the parts of Unit 1, the signs met since, and the gold edge of the first half. */
export function wheelFig(l: LearnState, me: Me & { birth: Birth | null }): RingOpts {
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
export function chartWheel(l: LearnState, me: Me & { birth: Birth | null }, c: Natal): RingOpts {
  const w = wheelFig(l, me), top = strongest(c.lon), a = signAtLon(c.asc);
  return { ...w, axes: false, modes: false, you: null, sun: null, beam: undefined, calm: true, now: { sky: { lon: c.lon, retro: [] }, moved: BODIES.map((_, k) => k), moon: true, gold: true },
    lines: linesOf({ lon: c.lon, retro: [] }).filter((x, n) => n < WEB_MAX || (top && x.a === c.lon[top.p] && x.b === c.lon[top.q])).map((x) => ({ ...x, best: !!top && x.a === c.lon[top.p] && x.b === c.lon[top.q] })),
    houses: { lit: BODIES.map((_, k) => k).concat([10, 11]), spin: c.asc || 360, cusps: c.cusps, horizon: 'ends', gold: 'all' },
    trio: { signs: [signAtLon(c.lon[0]), signAtLon(c.lon[1]), a], n: 3, ring: true, joined: true, gold: true, ruler: chartRuler(a), steps: true }, label: me.chart === c ? 'Your birth chart, on the wheel' : 'The chart of someone born today in London' };
}
/** What a lesson lights, as it reads in the middle of a sentence: a sign keeps its capital. */
export const lightsOf = (x: Lesson) => (x.sign != null || x.orbs ? x.lights! : /^a([5-9]|10)/.test(x.id) ? x.lights![0].toLowerCase() + x.lights!.slice(1) : x.lights!.toLowerCase());
