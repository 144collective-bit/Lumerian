// What the calendar shows, gathered from every part of the app into one list of items: the person's own events, the
// sky, the Moon, the Chrism window, the people in their saved charts, transits to their chart, their practice, the
// symbols of each day, and their journal and readings. Each view draws from the same list, filtered by layer.
// The searches run in the worker and are kept per range, so stepping back to a month already seen is instant.
import { call } from '../rpc';
import { clock } from '../fmt';
import { geo, ASPECT_TYPES, type BodyId } from '../ephemeris';
import { BODIES, SIGNS, decanOf, ELEMENT_GLYPH, type TarotCard } from '../correspondences';
import { cardInfo } from '../cards';
import { PATH_TEXTS } from '../kabbalah/paths';
import { buildChart, natalPoints, loadStore, type Birth } from '../natal';
import { loadProfile } from '../profile';
import { loadProgress } from '../progress';
import { dueToday } from '../flashcards';
import { loadJournal, cardOfDay } from '../sheets';
import { spreadName } from '../spreads';
import { transitReading } from '../lore';
import type { SkyEvent, TimelineHit } from '../compute';
import type { LunarData, RetroSpan, PersonalHit, TransitSpan, SunDay, Person } from './astro';
import { allOccurrences, catOf, allCats, keyOf, noon, shiftDay, startOfDay, repeatLabel, type LunarIndex, type Occurrence } from './model';

export type Layer = 'mine' | 'sky' | 'moon' | 'chrism' | 'people' | 'transits' | 'practice' | 'symbols' | 'journal';
export const LAYERS: { id: Layer; name: string; glyph: string; line: string }[] = [
  { id: 'mine', name: 'Mine', glyph: '●', line: 'Your own events' },
  { id: 'sky', name: 'Sky', glyph: '☉', line: 'Sign changes, stations, retrogrades and exact aspects' },
  { id: 'moon', name: 'Moon', glyph: '☽', line: 'Phases, eclipses, the Moon’s signs and void-of-course spans' },
  { id: 'chrism', name: 'Chrism', glyph: '✧', line: 'The Moon in your Sun sign each month' },
  { id: 'people', name: 'People', glyph: '♁', line: 'Birthdays, returns and progressions from your saved charts' },
  { id: 'transits', name: 'Transits', glyph: '♄', line: 'The planets reaching your chart' },
  { id: 'practice', name: 'Practice', glyph: '🜍', line: 'Your streak, flashcards due, lessons and answers' },
  { id: 'symbols', name: 'Symbols', glyph: '✦', line: 'The decans as the Sun moves through them' },
  { id: 'journal', name: 'Journal', glyph: '✎', line: 'Days you wrote, and readings you drew' },
];

/** What a tap on an item can lead to; the detail sheet offers each one that applies. */
export interface Ref {
  t?: number; end?: number;
  body?: BodyId; other?: BodyId; sign?: number;
  natal?: string; angle?: number;
  card?: string; eventId?: string; occ?: string;
  reading?: number; href?: string; person?: string;
}
export interface CalItem {
  id: string; layer: Layer;
  /** first and last day it touches */
  date: string; last: string;
  start: number; end: number;
  /** a moment (shown with its time) or a stretch of days (all-day, or a span drawn as a band) */
  allDay: boolean; band?: boolean;
  glyph: string; title: string; sub?: string;
  color?: string;
  /** how much it matters, 0 to 5: orders a crowded day, and shades the year */
  weight: number;
  ref: Ref;
  /** longer words for the detail sheet */
  about?: string;
}

const hex = (c: number) => '#' + c.toString(16).padStart(6, '0');
const pad = (n: number) => String(n).padStart(2, '0');
const label = (id: string) => (id === 'asc' ? 'Ascendant' : id === 'mc' ? 'Midheaven' : BODIES[id as BodyId]?.name ?? id);
const glyphOf = (id: string) => (id === 'asc' ? 'AC' : id === 'mc' ? 'MC' : BODIES[id as BodyId]?.glyph ?? '');
const ordinal = (n: number) => `${n}${n % 100 >= 11 && n % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'}`;
const loadJson = <T>(k: string, d: T): T => { try { return JSON.parse(localStorage.getItem(k) ?? '') ?? d; } catch { return d; } };
const moment = (id: string, layer: Layer, t: number, o: Omit<CalItem, 'id' | 'layer' | 'date' | 'last' | 'start' | 'end' | 'allDay'>): CalItem =>
  ({ id, layer, date: keyOf(new Date(t)), last: keyOf(new Date(t)), start: t, end: t, allDay: false, ...o });
const span = (id: string, layer: Layer, start: number, end: number, o: Omit<CalItem, 'id' | 'layer' | 'date' | 'last' | 'start' | 'end' | 'allDay'>): CalItem =>
  ({ id, layer, date: keyOf(new Date(start)), last: keyOf(new Date(end - 1)), start, end, allDay: true, band: true, ...o });

// ---------- settings for the calendar (this device) ----------
export type ViewId = 'month' | 'week' | 'day' | 'year' | 'lunar' | 'chart' | 'agenda';
export const layerOf = (id: Layer) => LAYERS.find((l) => l.id === id)!;
export interface CalPrefs { layers: Record<Layer, boolean>; view: ViewId; people: string[] | null; chrismRemind: boolean; chartSpan: number;
  /** the month shows every sky event, and not only the major ones */
  monthAll: boolean }
const PREFS = 'orrery.calendar';
const DEFAULT_LAYERS: Record<Layer, boolean> = { mine: true, sky: true, moon: true, chrism: true, people: true, transits: true, practice: false, symbols: false, journal: true };
export function loadCalPrefs(): CalPrefs {
  const p = loadJson<Partial<CalPrefs>>(PREFS, {});
  return { layers: { ...DEFAULT_LAYERS, ...(p.layers ?? {}) }, view: p.view ?? 'month', people: Array.isArray(p.people) ? p.people : null, chrismRemind: !!p.chrismRemind, chartSpan: p.chartSpan === 365 || p.chartSpan === 180 ? p.chartSpan : 90, monthAll: !!p.monthAll };
}
export function saveCalPrefs(p: CalPrefs) { try { localStorage.setItem(PREFS, JSON.stringify(p)); } catch { /* storage unavailable */ } }

// ---------- the person and the people ----------
export interface Natal { birth: Birth; me: boolean; sun: number; moon: number; jupiter: number; saturn: number; points: { id: string; lon: number }[] }
/** The saved charts, the person's own first, with the longitudes the calendar needs. */
export function natals(): Natal[] {
  const store = loadStore(), me = loadProfile().me;
  return store.charts.map((b) => {
    const c = buildChart(b, store.system), at = (id: BodyId) => c.placements.find((p) => p.id === id)?.lon ?? 0;
    return { birth: b, me: b.id === me, sun: at('sun'), moon: at('moon'), jupiter: at('jupiter'), saturn: at('saturn'), points: natalPoints(c) };
  }).sort((a, b) => Number(b.me) - Number(a.me));
}
export const myNatal = () => natals().find((n) => n.me) ?? null;

// ---------- loading a range ----------
export interface RangeData {
  from: number; to: number; days: number;
  sky: SkyEvent[]; lunar: LunarData; retro: RetroSpan[]; personal: PersonalHit[]; hits: TimelineHit[];
  spans: TransitSpan[] | null; sun: (SunDay | null)[] | null;
}
const cache = new Map<string, Promise<RangeData>>();
/** Forgets what was worked out, after a chart, the zodiac or the location changes. */
export function clearCache() { cache.clear(); }
const SOON: BodyId[] = ['sun', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto', 'chiron'];

/** Everything the searches find for the days from `fromKey` to `toKey` (inclusive). */
export function loadRange(fromKey: string, toKey: string, opts: { aspects?: boolean; spans?: boolean; voc?: boolean; place?: { lat: number; lon: number } | null } = {}): Promise<RangeData> {
  const me = myNatal(), prefs = loadCalPrefs();
  const people: Person[] = natals().filter((n) => n.me || prefs.people === null || prefs.people.includes(n.birth.id))
    .map((n) => ({ id: n.birth.id, utc: n.birth.utc, sun: n.sun, moon: n.moon, jupiter: n.jupiter, saturn: n.saturn, me: n.me }));
  const place = opts.place ?? null;
  const key = [fromKey, toKey, opts.aspects !== false, !!opts.spans, opts.voc !== false, place ? `${place.lat.toFixed(2)},${place.lon.toFixed(2)}` : '', me?.birth.id ?? '', people.map((p) => p.id).join('.')].join('|');
  let p = cache.get(key);
  if (!p) {
    const from = startOfDay(fromKey).getTime(), to = startOfDay(shiftDay(toKey, 1)).getTime(), days = (to - from) / 864e5;
    const safe = <T>(q: Promise<T>, d: T) => q.catch(() => d);
    p = Promise.all([
      safe(call('eventsFor', from, days, false, opts.aspects !== false), [] as SkyEvent[]),
      safe(call('lunar', from, days, me ? { sun: me.sun, moon: me.moon } : null, opts.voc !== false), { quarters: [], moonIn: [], voc: [], eclipses: [], days: [], chrism: [], returns: [] } as LunarData),
      safe(call('retroSpans', from, days), [] as RetroSpan[]),
      safe(call('personal', people, from, days), [] as PersonalHit[]),
      me ? safe(call('timeline', me.points, from, days, SOON), [] as TimelineHit[]) : Promise.resolve([] as TimelineHit[]),
      me && opts.spans ? safe(call('transitSpans', me.points, from, days), [] as TransitSpan[]) : Promise.resolve(null),
      place ? safe(call('sunDays', from, days, place.lat, place.lon), null) : Promise.resolve(null),
    ]).then(([sky, lunar, retro, personal, hits, spans, sun]) => ({ from, to, days, sky, lunar, retro, personal, hits, spans, sun }));
    cache.set(key, p);
    if (cache.size > 40) cache.delete(cache.keys().next().value!);
    p.catch(() => cache.delete(key));
  }
  return p;
}
export const lunarIndex = (d: RangeData): LunarIndex => ({ quarters: d.lunar.quarters, moonIn: d.lunar.moonIn, chrism: d.lunar.chrism, returns: d.lunar.returns });

// ---------- the items ----------
const QUARTER = ['New Moon', 'First Quarter', 'Full Moon', 'Last Quarter'], QGLYPH = ['●', '◐', '○', '◑'];

export function itemsFor(d: RangeData, fromKey: string, toKey: string): CalItem[] {
  const out: CalItem[] = [], inRange = (it: CalItem) => it.last >= fromKey && it.date <= toKey;
  const cats = allCats();
  // your own
  for (const o of allOccurrences(fromKey, toKey, lunarIndex(d))) out.push(occItem(o, cats));
  // the sky: sign changes, stations and exact aspects; the Moon's lunations and eclipses go to the Moon's layer
  for (const e of d.sky) {
    if (e.kind === 'lunation' || e.kind === 'eclipse') continue;
    const slow = e.body && ['jupiter', 'saturn', 'uranus', 'neptune', 'pluto'].includes(e.body);
    const weight = e.kind === 'station' ? 3 : e.kind === 'ingress' ? (slow ? 4 : e.body === 'sun' ? 3 : 2) : 1;
    const b = e.glyphs.split(' ')[2];
    const other = e.kind === 'aspect' ? (Object.keys(BODIES) as BodyId[]).find((id) => BODIES[id].glyph === b) : undefined;
    const sign = e.kind === 'ingress' || e.kind === 'station' ? Math.floor(geo(e.body!, new Date(e.t + 60000)).lon / 30) : undefined;
    out.push(moment(`sky:${e.kind}:${e.t}:${e.body}`, 'sky', e.t, { glyph: e.glyphs, title: e.text, color: e.color ? hex(e.color) : undefined, weight, ref: { t: e.t, body: e.body, other, sign } }));
  }
  for (const r of d.retro) {
    const it = span(`retro:${r.body}:${r.start}`, 'sky', r.start, r.end, {
      glyph: `${BODIES[r.body].glyph} ℞`, title: `${BODIES[r.body].name} retrograde`,
      sub: Math.floor(r.startLon / 30) === Math.floor(r.endLon / 30) ? `in ${SIGNS[Math.floor(r.startLon / 30)].name}` : `${SIGNS[Math.floor(r.startLon / 30)].name} back to ${SIGNS[Math.floor(r.endLon / 30)].name}`, weight: r.body === 'mercury' ? 3 : 2, ref: { t: r.start, end: r.end, body: r.body, sign: Math.floor(r.startLon / 30) },
      about: `From its station retrograde on ${fmtDay(r.start)} to its station direct on ${fmtDay(r.end)}: ${Math.round((r.end - r.start) / 864e5)} days.`,
    });
    if (inRange(it)) out.push(it);
  }
  // the Moon
  for (const q of d.lunar.quarters) {
    const it = moment(`q:${q.t}`, 'moon', q.t, { glyph: QGLYPH[q.q], title: `${QUARTER[q.q]} in ${SIGNS[q.sign].name}`, weight: q.q % 2 ? 1 : 3, ref: { t: q.t, body: 'moon', sign: q.sign } });
    if (inRange(it)) out.push(it);
  }
  for (const e of d.lunar.eclipses) {
    const name = `${e.kind[0].toUpperCase()}${e.kind.slice(1)} ${e.solar ? 'solar' : 'lunar'} eclipse`;
    const it = moment(`ecl:${e.t}`, 'moon', e.t, { glyph: e.solar ? '☉ ◑' : '☽ ◐', title: `${name} in ${SIGNS[e.sign].name}`, weight: 5, ref: { t: e.t, body: e.solar ? 'sun' : 'moon', sign: e.sign, href: `#p=planet&id=${e.solar ? 'sun' : 'moon'}&s=eclipse` } });
    if (inRange(it)) out.push(it);
    const wk = span(`eclweek:${e.t}`, 'moon', e.t - 7 * 864e5, e.t, { glyph: '◌', title: 'Eclipse week', sub: name, weight: 1, ref: { t: e.t, body: e.solar ? 'sun' : 'moon' }, about: 'The seven days before an eclipse, when Home turns the Sun, Moon and Node tiles gold.' });
    if (inRange(wk)) out.push(wk);
  }
  for (const m of d.lunar.moonIn) {
    const it = moment(`mi:${m.t}`, 'moon', m.t, { glyph: `☽ → ${SIGNS[m.sign].glyph}`, title: `Moon enters ${SIGNS[m.sign].name}`, weight: 0, ref: { t: m.t, body: 'moon', sign: m.sign } });
    if (inRange(it)) out.push(it);
  }
  for (const v of d.lunar.voc) {
    const it = { ...span(`voc:${v.start}`, 'moon', v.start, v.end, { glyph: '☽ v/c', title: 'Moon void of course', sub: `until it enters ${SIGNS[v.nextSign].name}`, weight: 0, ref: { t: v.start, end: v.end, body: 'moon' as BodyId, sign: v.nextSign },
      about: 'From the Moon’s last exact aspect to a planet until it leaves its sign. Tradition holds it a time to rest and finish things, rather than begin them.' }), allDay: false, band: false };
    if (inRange(it)) out.push(it);
  }
  // the Chrism window
  for (const w of d.lunar.chrism) {
    const it = span(`chrism:${w.start}`, 'chrism', w.start, w.end, { glyph: '✧', title: 'Chrism window', sub: `Moon in ${SIGNS[Math.floor(geo('moon', new Date((w.start + w.end) / 2)).lon / 30)].name}, your Sun sign`, color: '#e8d7a6', weight: 3, ref: { t: w.start, end: w.end, body: 'moon' }, about: CHRISM_ABOUT });
    if (inRange(it)) out.push(it);
    // the day before it opens and the day after it closes, marked so the window can be prepared for and left with care
    const first = keyOf(new Date(w.start)), lastDay = keyOf(new Date(w.end)), signName = SIGNS[Math.floor(geo('moon', new Date((w.start + w.end) / 2)).lon / 30)].name;
    const pre = shiftDay(first, -1), post = shiftDay(lastDay, 1);
    const day = (id: string, k: string, o: Omit<CalItem, 'id' | 'layer' | 'date' | 'last' | 'start' | 'end' | 'allDay'>): CalItem => ({ id, layer: 'chrism', date: k, last: k, start: startOfDay(k).getTime(), end: startOfDay(shiftDay(k, 1)).getTime(), allDay: true, ...o });
    const before = day(`chrismpre:${w.start}`, pre, { glyph: '✧', title: 'Before the Chrism window', sub: `The Moon enters ${signName} ${fmtWhen(w.start)}`, color: '#e8d7a6', weight: 2, ref: { t: w.start, body: 'moon' }, about: CHRISM_ABOUT });
    const after = day(`chrismpost:${w.start}`, post, { glyph: '✧', title: 'After the Chrism window', sub: `The Moon left ${signName} ${fmtWhen(w.end)}`, color: '#e8d7a6', weight: 2, ref: { t: w.end, body: 'moon' }, about: CHRISM_ABOUT });
    if (inRange(before)) out.push(before);
    if (inRange(after)) out.push(after);
    if (w.exact) { const x = moment(`chrismx:${w.exact}`, 'chrism', w.exact, { glyph: '☽ ☌ ☉', title: 'The Moon over your Sun', sub: 'the heart of the Chrism window', color: '#e8d7a6', weight: 3, ref: { t: w.exact, body: 'moon', natal: 'sun', angle: 0 } }); if (inRange(x)) out.push(x); }
  }
  // people
  const all = natals(), prefs = loadCalPrefs(), byId = new Map(all.map((n) => [n.birth.id, n]));
  for (const n of all) {
    if (!n.me && prefs.people !== null && !prefs.people.includes(n.birth.id)) continue;
    const [by, bm, bd] = n.birth.date.split('-').map(Number);
    for (let y = Number(fromKey.slice(0, 4)); y <= Number(toKey.slice(0, 4)); y++) {
      let k = `${y}-${pad(bm)}-${pad(bd)}`;
      if (keyOf(noon(k)) !== k) k = `${y}-02-28`; // a leap-day birthday is kept on the 28th
      if (k < fromKey || k > toKey || y < by) continue;
      const age = y - by, who = n.me ? 'Your' : `${n.birth.name}’s`;
      out.push({ id: `bday:${n.birth.id}:${y}`, layer: 'people', date: k, last: k, start: startOfDay(k).getTime(), end: startOfDay(shiftDay(k, 1)).getTime(), allDay: true,
        glyph: '✷', title: `${who} birthday`, sub: age > 0 ? `${ordinal(age)}` : 'born', color: '#f3dfae', weight: n.me ? 4 : 3, ref: { person: n.birth.id } });
    }
  }
  for (const h of d.personal) {
    const n = byId.get(h.who); if (!n) continue;
    const whose = n.me ? 'Your' : `${n.birth.name}’s`;
    const t = h.kind === 'solar' ? `${whose} solar return` : h.kind === 'jupiter' ? `${whose} Jupiter return` : h.kind === 'saturn' ? `${whose} Saturn return`
      : h.kind === 'progmoon' ? `Your progressed Moon enters ${SIGNS[h.sign!].name}` : `Your progressed Sun enters ${SIGNS[h.sign!].name}`;
    const glyph = h.kind === 'solar' ? '☉ ↺' : h.kind === 'jupiter' ? '♃ ↺' : h.kind === 'saturn' ? '♄ ↺' : h.kind === 'progmoon' ? '☽ p' : '☉ p';
    out.push(moment(`pers:${h.kind}:${h.who}:${h.t}`, 'people', h.t, { glyph, title: t, sub: h.pass ? `pass ${h.pass}` : undefined, color: '#f3dfae', weight: h.kind === 'saturn' || h.kind === 'progsun' ? 5 : h.kind === 'solar' ? 4 : 3,
      ref: { t: h.t, body: h.kind === 'jupiter' ? 'jupiter' : h.kind === 'saturn' ? 'saturn' : h.kind === 'progmoon' ? 'moon' : 'sun', natal: h.kind === 'jupiter' || h.kind === 'saturn' ? h.kind : undefined, angle: 0, person: h.who, sign: h.sign },
      about: PERSONAL_ABOUT[h.kind] }));
  }
  const me = all.find((n) => n.me);
  for (const t of d.lunar.returns) out.push(moment(`lret:${t}`, 'people', t, { glyph: '☽ ↺', title: 'Your lunar return', sub: `Moon back at ${SIGNS[Math.floor((me?.moon ?? 0) / 30)].name}`, color: '#f3dfae', weight: 1, ref: { t, body: 'moon', natal: 'moon', angle: 0 }, about: 'The Moon back at the place it held when you were born: the start of your own month. A chart for this moment is read for the four weeks ahead.' }));
  // transits to your chart
  for (const h of d.hits) {
    const type = ASPECT_TYPES.find((a) => a.angle === h.angle)!;
    out.push(moment(`tr:${h.a}:${h.b}:${h.angle}:${Math.round(h.t / 6e4)}`, 'transits', h.t, { glyph: `${BODIES[h.a].glyph} ${type.glyph} ${glyphOf(h.b)}`, title: `${BODIES[h.a].name} ${type.name.toLowerCase()} your ${label(h.b)}`,
      sub: transitReading(h.a, h.b, h.angle)?.headline, color: hex(type.color), weight: ['jupiter', 'saturn', 'uranus', 'neptune', 'pluto'].includes(h.a) ? 3 : 1, ref: { t: h.t, body: h.a, natal: h.b, angle: h.angle } }));
  }
  // practice
  const prog = loadProgress(), today = keyOf(new Date());
  for (const k of prog.days) if (k >= fromKey && k <= toKey) out.push(dayItem(`prac:${k}`, 'practice', k, '✓', 'Practised', 0, { href: '#p=alchemy&g=lessons/recap' }));
  for (const [k, v] of Object.entries(prog.log)) if (k >= fromKey && k <= toKey && v.a?.trim()) out.push(dayItem(`log:${k}`, 'practice', k, ELEMENT_GLYPH[v.e] ?? '🜍', `Answered the day’s ${v.e} prompt`, 0, { href: '#p=alchemy&g=lessons/recap' }, v.q));
  for (const [id, k] of Object.entries(prog.badges)) if (k >= fromKey && k <= toKey) out.push(dayItem(`badge:${id}`, 'practice', k, '★', 'Badge earned', 1, { href: '#p=alchemy&g=lessons/recap' }, id.replace(/-/g, ' ')));
  const due = new Map<string, number>();
  for (const c of Object.values(prog.cards)) if (c.d > today) due.set(c.d, (due.get(c.d) ?? 0) + 1);
  if (today >= fromKey && today <= toKey) { const n = dueToday(today, prog).length; if (n) due.set(today, n); }
  for (const [k, n] of due) if (k >= fromKey && k <= toKey) out.push(dayItem(`due:${k}`, 'practice', k, '🂠', `${n} flashcard${n === 1 ? '' : 's'} due`, 1, { href: '#p=alchemy&g=practice/flashcards' }));
  // the decans: the Sun enters a new one every ten days or so, and with it a minor card of the tarot
  for (let k = fromKey; k <= toKey; k = shiftDay(k, 1)) {
    const a = decanOf(geo('sun', startOfDay(k)).lon), b = decanOf(geo('sun', startOfDay(shiftDay(k, 1))).lon);
    if (a.index === b.index) continue;
    const sign = SIGNS[Math.floor(b.index / 3)];
    out.push(dayItem(`decan:${k}`, 'symbols', shiftDay(k, 0), '✦', `Sun enters the ${b.ordinal.toLowerCase()} decan of ${sign.name}`, 2, { card: b.card.slug, body: b.ruler }, `${b.card.title} · ${b.card.subtitle} · ruled by ${BODIES[b.ruler].name}`));
  }
  // journal and readings
  const j = loadJournal();
  for (const [k, text] of Object.entries(j)) if (k >= fromKey && k <= toKey && text.trim()) out.push(dayItem(`jn:${k}`, 'journal', k, '✎', 'Journal', 0, {}, text.trim().split('\n')[0].slice(0, 90)));
  loadJson<{ t: number; spread: string; question: string; cards: { slug: string }[] }[]>('orrery.readings', []).forEach((r, i) => {
    const k = keyOf(new Date(r.t)); if (k < fromKey || k > toKey) return;
    out.push(moment(`rd:${r.t}`, 'journal', r.t, { glyph: '🂡', title: spreadName(r.spread), sub: r.question || undefined, weight: 1, ref: { reading: i, card: r.cards[0]?.slug } }));
  });
  return out.sort(byTime);
}
export const byTime = (a: CalItem, b: CalItem) => (a.allDay === b.allDay ? a.start - b.start || b.weight - a.weight : a.allDay ? -1 : 1);

const SLOW = ['jupiter', 'saturn', 'uranus', 'neptune', 'pluto'];
/** Whether an item stays in the calmer month. Of the sky, the Moon and the transits, that is what shapes a month: New and
 *  Full Moons, eclipses, stations, the Sun and the slow planets changing sign or meeting each other, retrogrades, and the
 *  slow planets reaching your chart. What is your own (events, the Chrism, people, practice, journal) always stays. */
export function isMajor(it: CalItem): boolean {
  if (it.layer !== 'sky' && it.layer !== 'moon' && it.layer !== 'transits') return true;
  if (it.id.startsWith('retro:')) return true;
  if (it.id.startsWith('sky:aspect:')) return SLOW.includes(it.ref.body ?? '') && SLOW.includes(it.ref.other ?? '');
  return it.weight >= 3;
}

function occItem(o: Occurrence, cats = allCats()): CalItem {
  const c = catOf(o.ev.cat, cats);
  return { id: `ev:${o.ev.id}:${o.date}`, layer: 'mine', date: o.date, last: o.last, start: o.start, end: o.stop, allDay: o.allDay, band: o.allDay && o.last > o.date,
    glyph: '●', title: o.ev.text, sub: [c.name, repeatLabel(o.ev.repeat, (i) => SIGNS[i].name)].filter(Boolean).join(' · '), color: c.color, weight: 4,
    ref: { eventId: o.ev.id, occ: o.date, t: o.allDay ? undefined : o.start, card: o.ev.link?.kind === 'card' ? o.ev.link.id : undefined }, about: o.ev.notes };
}
function dayItem(id: string, layer: Layer, k: string, glyph: string, title: string, weight: number, ref: Ref, sub?: string): CalItem {
  return { id, layer, date: k, last: k, start: startOfDay(k).getTime(), end: startOfDay(shiftDay(k, 1)).getTime(), allDay: true, glyph, title, sub, weight, ref };
}
/** A moment as "on Thu, Dec 17 at 03:09 AM". */
const fmtWhen = (t: number) => `on ${new Date(t).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' })} at ${clock(t)}`;
const fmtDay = (t: number) => new Date(t).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' });

export const CHRISM_ABOUT = 'In the teaching of George W. Carey and Inez Eudora Perry (God-Man: The Word Made Flesh, 1920), and of later writers who followed them, '
  + 'each month, when the Moon passes through the sign the Sun held at your birth, a “seed” or chrism is said to be born in the body. The two and a half days '
  + 'are kept quietly, with moderation, prayer or meditation, so that the seed may rise rather than be spent. Lumerian marks the window from the Moon’s '
  + 'entry into your Sun sign until it leaves, and the moment it passes over your Sun itself. This is a teaching to explore, not a claim of the sciences.';
const PERSONAL_ABOUT: Record<PersonalHit['kind'], string> = {
  solar: 'The Sun back at its exact place in the birth chart: the astrological new year. A chart for this moment is read for the year ahead.',
  jupiter: 'Jupiter back where it stood at birth, about every twelve years: a new cycle of growth, faith and opportunity.',
  saturn: 'Saturn back where it stood at birth, around 29, 58 and 87: the reckoning that marks a new stage of adult life. When Saturn turns retrograde near the point, it is crossed three times.',
  progmoon: 'By secondary progression (a day after birth for each year of life) the Moon moves about one sign every two and a half years. A change of sign colours the emotional weather of the years that follow.',
  progsun: 'The progressed Sun changes sign about once every thirty years: a slow turn in what you are learning to become.',
};

// ---------- the symbols of a day ----------
export interface DaySymbols { card: TarotCard; decan: ReturnType<typeof decanOf>; path: { id: string; letter: string; he: string; trump: string; ask: string }; element: string; moonSign: number }
/** The card of the day, the decan of the Sun and its card, the path of the day on the Tree (the path of the Moon's sign) and the day's element (the Moon's). */
export function symbolsOf(key: string): DaySymbols {
  const d = noon(key), moonSign = Math.floor(geo('moon', d).lon / 30);
  const p = PATH_TEXTS.find((x) => { const i = cardInfo(`major-${pad(x.n)}`); return i.kind === 'sign' && i.sign === moonSign; })!;
  return { card: cardOfDay(d), decan: decanOf(geo('sun', d).lon), path: { id: p.id, letter: p.letter, he: p.he, trump: cardInfo(`major-${pad(p.n)}`).card.title, ask: p.ask }, element: SIGNS[moonSign].element, moonSign };
}

/** Each day's items, keyed by day: an item over several days is listed on each of them. */
export function byDay(items: CalItem[]): Map<string, CalItem[]> {
  const m = new Map<string, CalItem[]>();
  for (const it of items) for (let k = it.date, guard = 0; k <= it.last && guard < 400; k = shiftDay(k, 1), guard++) { let l = m.get(k); if (!l) m.set(k, (l = [])); l.push(it); }
  return m;
}
