// The calendar at a glance, for Home and the Today sheet: the next seven days with the Moon, your own events and the
// sky's turning points on each, and a short list of what is coming (your events, the sky, the Moon). On Home it opens
// with a countdown to your next Chrism window, a tapped day opens its page, one just added to or moved to shows in place, and one line of plain
// words adds an event.
import { MoonPhase, Illumination, Body } from 'astronomy-engine';
import { geo, moonInfo, type BodyId } from '../ephemeris';
import { BODIES, SIGNS, signOf } from '../correspondences';
import { call } from '../rpc';
import { clock, hc } from '../fmt';
import { cardOfDay } from '../sheets';
import type { SkyEvent } from '../compute';
import type { SunDay } from './astro';
import { allOccurrences, catOf, allCats, daysBetween, keyOf, shiftDay, noon, startOfDay, putEvent, newId, repeatLabel, EMPTY_LUNAR, type LunarIndex, type Occurrence, type MyEvent } from './model';
import { parseQuick, type Quick, type QuickCtx } from './quickadd';
import { buildChart, loadStore } from '../natal';
import { loadProfile } from '../profile';

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
// the Moon's moments are looked up a month ahead, so the next Chrism window is always among them; the sky's turning
// points and the void-of-course spans (the slow part) for the days the strip shows and a little more
const DAYS = 7, AHEAD = 21, LOOK = 30, SKY = 9;
const HOUR = 36e5, DAY_MS = 864e5;
/** The planet of each weekday, Sunday first. */
const DAY_RULER: BodyId[] = ['sun', 'moon', 'mars', 'mercury', 'jupiter', 'venus', 'saturn'];

/** A small Moon at its phase: the lit part as one path. */
function moon(angle: number, cls = 'gl-moon'): string {
  const r = 20, waxing = angle < 180, f = Math.cos((angle * Math.PI) / 180), rx = Math.abs(f) * r;
  const d = `M22 2 A${r} ${r} 0 0 ${waxing ? 1 : 0} 22 42 A${rx.toFixed(2)} ${r} 0 0 ${f > 0 ? (waxing ? 0 : 1) : (waxing ? 1 : 0)} 22 2Z`;
  return `<svg class="${cls}" viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="22" r="${r}" class="dk"/><path d="${d}" class="lt"/></svg>`;
}

let memo: { key: string; v: { sun: number; moon: number } | null } = { key: '?', v: null };
/** Your own chart's Sun and Moon (the chart marked as yours), worked out again only when that chart changes. */
function myNatal(): { sun: number; moon: number } | null {
  const store = loadStore(), me = loadProfile().me, b = store.charts.find((c) => c.id === me);
  const key = b ? `${JSON.stringify(b)}|${store.system}` : '';
  if (memo.key !== key) {
    const c = b ? buildChart(b, store.system) : null, at = (id: string) => c?.placements.find((p) => p.id === id)?.lon ?? 0;
    memo = { key, v: c ? { sun: at('sun'), moon: at('moon') } : null };
  }
  return memo.v;
}

// ---------- the data, looked up in the worker once a day ----------
export interface GlanceData {
  idx: LunarIndex;
  /** void-of-course spans over the next days */
  voc: { start: number; end: number; nextSign: number }[];
  /** the sky's turning points over the next days: sign changes, stations, lunations, eclipses (no aspects) */
  sky: SkyEvent[];
  /** sunrise, sunset and the planetary hours at your place, for yesterday and today (none without a place) */
  sun?: (SunDay | null)[];
}
export const EMPTY_GLANCE: GlanceData = { idx: EMPTY_LUNAR, voc: [], sky: [] };

/** Your place, as set in Settings: sunrise, sunset and the planetary hours are worked out for it. */
function myPlace(): { lat: number; lon: number } | null {
  try { const l = JSON.parse(localStorage.getItem('orrery.loc') ?? 'null'); return l && typeof l.lat === 'number' && typeof l.lon === 'number' ? l : null; } catch { return null; }
}

let cache: { key: string; data: GlanceData } | null = null;
let pending = '';
let waiting: (() => void)[] = [];
/** The glance's data from a day on (today unless given): kept for that day, looked up again when the chart changes.
 *  Null while it is being looked up; `onReady` is called once it is here. */
export function glanceData(onReady: () => void, day = new Date()): GlanceData | null {
  const me = myNatal(), from = keyOf(day), loc = myPlace(), key = `${from}|${me ? me.sun.toFixed(2) : ''}|${loc ? `${loc.lat},${loc.lon}` : ''}`;
  if (cache?.key === key) return cache.data;
  if (pending === key) { waiting.push(onReady); return null; }
  pending = key; waiting = [onReady];
  const t0 = startOfDay(from).getTime() - DAY_MS;
  Promise.all([
    call('lunar', t0, LOOK + 2, me ? { sun: me.sun, moon: me.moon } : null, false).then((l) => ({ quarters: l.quarters, moonIn: l.moonIn, chrism: l.chrism, returns: l.returns })).catch(() => EMPTY_LUNAR),
    call('eventsFor', t0, SKY + 1, false, false).catch(() => [] as SkyEvent[]),
    call('lunar', t0, SKY + 1, null, true).then((l) => l.voc).catch(() => []),
    loc ? call('sunDays', t0, 2, loc.lat, loc.lon).catch(() => []) : Promise.resolve([] as (SunDay | null)[]),
  ]).then(([idx, sky, voc, sun]) => {
    // a lookup overtaken by a reset (the chart changed) still wakes those waiting, who then ask again
    if (pending === key) { cache = { key, data: { idx, sky: sky.filter((e) => e.kind !== 'aspect'), voc, sun } }; pending = ''; }
    const w = waiting; waiting = []; w.forEach((f) => f());
  });
  return null;
}
export function resetGlance() { cache = null; pending = ''; months.clear(); monthPending.clear(); }

// ---------- a month's Moon, for the month grid: looked up when a month is first shown ----------
export interface MonthData { idx: LunarIndex; eclipses: { t: number; solar: boolean; kind: string }[] }
const months = new Map<string, MonthData>();
const monthPending = new Map<string, (() => void)[]>();
/** The Moon's moments (and the eclipses) for a month, "2026-12", with a few days either side; null while they are
 *  being looked up. */
export function monthData(month: string, onReady: () => void): MonthData | null {
  const me = myNatal(), key = `${month}|${me ? me.sun.toFixed(2) : ''}`;
  const got = months.get(key); if (got) return got;
  const w = monthPending.get(key); if (w) { w.push(onReady); return null; }
  monthPending.set(key, [onReady]);
  call('lunar', startOfDay(`${month}-01`).getTime() - 8 * DAY_MS, 48, me ? { sun: me.sun, moon: me.moon } : null, false)
    .then((l) => ({ idx: { quarters: l.quarters, moonIn: l.moonIn, chrism: l.chrism, returns: l.returns }, eclipses: l.eclipses }))
    .catch(() => ({ idx: EMPTY_LUNAR, eclipses: [] }))
    .then((d) => { const ws = monthPending.get(key) ?? []; monthPending.delete(key); months.set(key, d); ws.forEach((f) => f()); });
  return null;
}
/** The month a day is in, and the months either side: "2026-12" → "2027-01". */
export const monthOf = (key: string) => key.slice(0, 7);
export function shiftMonth(month: string, n: number): string { const d = new Date(Number(month.slice(0, 4)), Number(month.slice(5, 7)) - 1 + n, 15); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; }

/** A month as a small grid, Monday first: each day with your events as dots, the Moon on the days of its quarters,
 *  an eclipse ringed, and your Chrism window with the days before and after it tinted. */
export function monthHtml(month: string, now: Date, md: MonthData | null, sel: string | null): string {
  const today = keyOf(now), first = `${month}-01`, lead = (noon(first).getDay() + 6) % 7;
  const days = new Date(Number(month.slice(0, 4)), Number(month.slice(5, 7)), 0).getDate();
  const start = shiftDay(first, -lead), cells = Math.ceil((lead + days) / 7) * 7, end = shiftDay(start, cells - 1);
  const idx = md?.idx ?? null, occ = allOccurrences(start, end, idx ?? EMPTY_LUNAR), cats = allCats();
  const QN = ['New Moon', 'First Quarter', 'Full Moon', 'Last Quarter'];
  const names = Array.from({ length: 7 }, (_, i) => noon(shiftDay('2024-01-01', i)).toLocaleDateString(undefined, { weekday: 'narrow' }));
  const grid = Array.from({ length: cells }, (_, i) => {
    const key = shiftDay(start, i), d = noon(key), mine = occ.filter((o) => o.date <= key && o.last >= key);
    const q = idx?.quarters.find((x) => keyOf(new Date(x.t)) === key), ecl = md?.eclipses.find((e) => keyOf(new Date(e.t)) === key);
    const chr = chrismMark(key, idx);
    const dots = mine.slice(0, 3).map((o) => `<i style="background:${catOf(o.ev.cat, cats).color}"></i>`).join('') + (mine.length > 3 ? '<i class="more"></i>' : '');
    const said = [q ? `${QN[q.q]} at ${clock(q.t)}` : '', ecl ? `${ecl.solar ? 'solar' : 'lunar'} eclipse` : '', mine.length ? `${mine.length} event${mine.length === 1 ? '' : 's'}: ${mine.map((o) => o.ev.text).join(', ')}` : '', CHR_TEXT[chr]].filter(Boolean).join('; ');
    const label = `${d.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}${said ? `: ${said}` : ''}`;
    const cls = ['gl-mc', key.slice(0, 7) !== month ? 'out' : '', key === today ? 'now' : '', key === sel ? 'sel' : '', chr, q && (q.q === 0 || q.q === 2) ? 'gl-q' : '', ecl ? 'gl-ecl' : ''].filter(Boolean).join(' ');
    return `<button class="${cls}" data-gl="day/${key}" aria-label="${esc(label)}" title="${esc(label)}" aria-pressed="${key === sel}"><b>${d.getDate()}</b>${q ? moon(q.q * 90) : '<span class="gl-mc-m"></span>'}<span class="gl-dots">${dots}</span></button>`;
  }).join('');
  return `<div class="gl-month${md ? '' : ' wait'}"><div class="gl-mw" aria-hidden="true">${names.map((n) => `<span>${esc(n)}</span>`).join('')}</div><div class="gl-mg" role="group" aria-label="${esc(noon(first).toLocaleDateString(undefined, { month: 'long', year: 'numeric' }))}">${grid}</div></div>`;
}

// ---------- the list's filter, kept on this device ----------
export type GlanceFilter = 'all' | 'mine' | 'moon' | 'sky';
const FILTER_KEY = 'orrery.glance';
export type GlanceMode = 'week' | 'month';
const prefs = (): { f?: unknown; mode?: unknown; held?: unknown } => { try { return JSON.parse(localStorage.getItem(FILTER_KEY) ?? '{}') ?? {}; } catch { return {}; } };
const savePrefs = (p: object) => { try { localStorage.setItem(FILTER_KEY, JSON.stringify({ ...prefs(), ...p })); } catch { /* storage unavailable */ } };
export function glanceFilter(): GlanceFilter { const f = prefs().f as GlanceFilter; return ['all', 'mine', 'moon', 'sky'].includes(f) ? f : 'all'; }
export function setGlanceFilter(f: GlanceFilter) { savePrefs({ f }); }
/** Whether the glance shows the coming week or a month. */
export function glanceMode(): GlanceMode { return prefs().mode === 'month' ? 'month' : 'week'; }
export function setGlanceMode(mode: GlanceMode) { savePrefs({ mode }); }
/** Whether an opened day stays open in what is shown now: the month it belongs to, or the coming week. */
export function staysOpen(sel: string, mode: GlanceMode, month: string, today: string): boolean {
  return mode === 'month' ? monthOf(sel) === month : sel >= today && sel < shiftDay(today, DAYS);
}
const BIN = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2.5 4.5h11M6 4.5V3a.8.8 0 0 1 .8-.8h2.4A.8.8 0 0 1 10 3v1.5M4 4.5l.6 8.2a1 1 0 0 0 1 .9h4.8a1 1 0 0 0 1-.9l.6-8.2M6.7 7v4M9.3 7v4"/></svg>';
const GRIP = `<svg viewBox="0 0 10 16" aria-hidden="true">${[3, 8, 13].map((y) => `<circle cx="2.5" cy="${y}" r="1.4"/><circle cx="7.5" cy="${y}" r="1.4"/>`).join('')}</svg>`;
/** Holding a day (or right-clicking it) adds to it; the hint under the month goes once that has been done. */
export function noteHeld() { if (!prefs().held) savePrefs({ held: true }); }
const HOLD_HINT = '<p class="gl-mhint"><span class="touch">Tap a day to open it · hold it to add to it</span><span class="mouse">Click a day to open it · right-click it to add to it</span></p>';

// ---------- small helpers ----------
/** The Moon's phase at a moment, and its name when it is within about half a day of New, a quarter or Full. */
function phaseOf(d: Date): { angle: number; name: string } {
  const angle = MoonPhase(d), exact = [0, 90, 180, 270].findIndex((a) => Math.abs(((angle - a + 540) % 360) - 180) < 6);
  const names = ['New Moon', 'Waxing Crescent', 'First Quarter', 'Waxing Gibbous', 'Full Moon', 'Waning Gibbous', 'Last Quarter', 'Waning Crescent'];
  return { angle, name: exact >= 0 ? names[exact * 2] : names[Math.floor(angle / 90) * 2 + 1] };
}
/** The phase for a day's tile: exact on the day of a New or Full Moon, otherwise at noon. */
function dayPhase(key: string, idx: LunarIndex | null) {
  const lun = idx?.quarters.find((x) => (x.q === 0 || x.q === 2) && keyOf(new Date(x.t)) === key);
  return lun ? { angle: lun.q * 90, name: lun.q ? 'Full Moon' : 'New Moon', t: lun.t as number | null } : { ...phaseOf(noon(key)), t: null as number | null };
}

/** Where a day falls around a Chrism window: in it, the day before, or the day after. */
function chrismMark(key: string, idx: LunarIndex | null): '' | 'chr' | 'chr-pre' | 'chr-post' {
  for (const w of idx?.chrism ?? []) {
    const a = keyOf(new Date(w.start)), b = keyOf(new Date(w.end - 1));
    if (key >= a && key <= b) return 'chr';
    if (key === shiftDay(a, -1)) return 'chr-pre';
    if (key === shiftDay(b, 1)) return 'chr-post';
  }
  return '';
}
const CHR_TEXT = { '': '', chr: 'your Chrism window', 'chr-pre': 'the day before your Chrism window', 'chr-post': 'the day after your Chrism window' };

const inDay = (t: number, key: string) => t >= startOfDay(key).getTime() && t < startOfDay(shiftDay(key, 1)).getTime();
/** The parts of the void-of-course spans that fall in a day. */
function vocOn(key: string, data: GlanceData | null): { start: number; end: number; nextSign: number; from: number; to: number }[] {
  const a = startOfDay(key).getTime(), b = startOfDay(shiftDay(key, 1)).getTime();
  return (data?.voc ?? []).filter((v) => v.end > a && v.start < b).map((v) => ({ ...v, from: Math.max(v.start, a), to: Math.min(v.end, b) }));
}
const dayName = (key: string) => `${noon(key).toLocaleDateString(undefined, { weekday: 'short' })} ${noon(key).getDate()}`;
/** A day for a sentence: today, tomorrow, a weekday this week, or a date further off. */
function dayWord(key: string, today: string): string {
  const n = Math.round((noon(key).getTime() - noon(today).getTime()) / DAY_MS), d = noon(key);
  return n === 0 ? 'today' : n === 1 ? 'tomorrow' : n > 0 && n < 7 ? d.toLocaleDateString(undefined, { weekday: 'long' }) : d.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' });
}
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

// ---------- the list ----------
type RowKind = 'mine' | 'moon' | 'sky' | 'voc';
interface Row { /** an event of your own, as `readMove` reads it: it can be dragged to another day */ mv?: string; t: number; date: string; when: string; html: string; kind: RowKind; chrism?: boolean }

function rows(now: Date, occ: Occurrence[], data: GlanceData | null): Row[] {
  const today = keyOf(now), cats = allCats(), out: Row[] = [], t = now.getTime(), idx = data?.idx ?? null;
  const label = (key: string) => key === today ? 'Today' : key === shiftDay(today, 1) ? 'Tomorrow' : dayName(key);
  // your own events still to come (an all-day one counts all day)
  for (const o of occ) {
    if (o.stop <= t) continue;
    const date = o.date < today ? today : o.date;
    out.push({ kind: 'mine', mv: `${o.ev.id}/${o.date}/${date}`, t: Math.max(o.start, t - 1), date, when: `${label(date)}${o.allDay ? '' : ` · ${clock(o.start)}`}`,
      html: `<span class="gl-dot" style="background:${catOf(o.ev.cat, cats).color}"></span><span class="gl-t">${esc(o.ev.text)}</span>` });
  }
  // the next Chrism window, or the one you are in
  const me = myNatal();
  const w = me && idx?.chrism.find((x) => x.end > t);
  if (me && w && w.start < startOfDay(shiftDay(today, AHEAD + 1)).getTime()) {
    const sign = signOf(me.sun), inNow = w.start <= t, date = inNow ? today : keyOf(new Date(w.start));
    const until = `${dayName(keyOf(new Date(w.end)))}, ${clock(w.end)}`;
    out.push({ kind: 'moon', chrism: true, t: inNow ? t - 2 : w.start, date, when: inNow ? 'Now' : `${label(date)} · ${clock(w.start)}`,
      html: `<span class="gl-g gl-chr" aria-hidden="true">${sign.glyph}</span><span class="gl-t">${inNow ? `Your Chrism window, until ${esc(until)}` : 'Your Chrism window begins'}<small>The Moon in ${sign.name}, your Sun sign</small></span>` });
  }
  // the next New and Full Moon
  const m = moonInfo(now);
  for (const [at, name, glyph] of [[m.nextNew, 'New Moon', '●'], [m.nextFull, 'Full Moon', '○']] as [Date | null, string, string][]) {
    if (!at) continue;
    const key = keyOf(at), sign = signOf(geo('moon', at).lon);
    out.push({ kind: 'moon', t: at.getTime(), date: key, when: `${label(key)} · ${clock(at.getTime())}`, html: `<span class="gl-g" aria-hidden="true">${glyph}</span><span class="gl-t">${name} in ${sign.name}</span>` });
  }
  // the sky's turning points: planets changing sign, turning retrograde or direct, and eclipses
  for (const e of data?.sky ?? []) {
    if (e.t <= t || e.kind === 'lunation' || e.kind === 'aspect') continue;
    const key = keyOf(new Date(e.t));
    out.push({ kind: 'sky', t: e.t, date: key, when: `${label(key)} · ${clock(e.t)}`, html: `<span class="gl-g gl-sky" aria-hidden="true">${esc(e.glyphs)}</span><span class="gl-t">${esc(e.text)}</span>` });
  }
  // the Moon's void-of-course spans over the next three days (shown only when the Moon is asked for)
  for (const v of data?.voc ?? []) {
    if (v.end <= t || v.start > t + 3 * DAY_MS) continue;
    const key = v.start <= t ? today : keyOf(new Date(v.start)), next = SIGNS[v.nextSign];
    out.push({ kind: 'voc', t: Math.max(v.start, t - 1), date: key, when: v.start <= t ? 'Now' : `${label(key)} · ${clock(v.start)}`,
      html: `<span class="gl-g" aria-hidden="true">∅</span><span class="gl-t">Moon void of course<small>until ${esc(dayWord(keyOf(new Date(v.end)), today))} ${clock(v.end)}, when it enters ${next.glyph} ${next.name}</small></span>` });
  }
  return out.sort((a, b) => a.t - b.t);
}

const FILTERS: { id: GlanceFilter; name: string }[] = [{ id: 'all', name: 'All' }, { id: 'mine', name: 'Mine' }, { id: 'moon', name: 'Moon' }, { id: 'sky', name: 'Sky' }];
const EMPTY_TEXT: Record<GlanceFilter, string> = {
  all: 'Nothing of yours in the next three weeks.', mine: 'Nothing of yours in the next three weeks: add something below.',
  moon: 'No Moon moments ahead.', sky: 'No planet changes sign or turns in the next week.',
};

/** The list for a filter: in time order, with your Chrism window (unless the countdown shows it) and, in "All", the
 *  sky's next turning point always given a place. */
function listHtml(now: Date, occ: Occurrence[], data: GlanceData | null, max: number, filter: GlanceFilter, countdown: boolean): string {
  const all = rows(now, occ, data).filter((r) => !(countdown && r.chrism))
    .filter((r) => filter === 'all' ? r.kind !== 'voc' : filter === 'moon' ? r.kind === 'moon' || r.kind === 'voc' : r.kind === filter);
  const list = all.slice(0, max);
  if (filter === 'all') {
    for (const keep of [all.find((r) => r.kind === 'sky' && r.t < now.getTime() + 7 * DAY_MS), all.find((r) => r.chrism)]) {
      if (!keep || list.includes(keep)) continue;
      const out = [...list].reverse().find((r) => r.kind === 'mine' || (r.kind === 'moon' && !r.chrism));
      if (out) list.splice(list.indexOf(out), 1, keep); else if (list.length < max) list.push(keep);
    }
    list.sort((a, b) => a.t - b.t);
  }
  const items = list.map((r) => `<li${r.mv ? ` data-mv="${esc(r.mv)}"` : ''}><button data-gl="day/${r.date}"><span class="gl-when">${esc(r.when)}</span>${r.html}</button></li>`).join('');
  return `<ul class="gl-next">${items || `<li class="gl-quiet">${data ? EMPTY_TEXT[filter] : 'Reading the sky…'}</li>`}</ul>`;
}

// ---------- the countdown ----------
/** A ring filled to `frac`, for the countdown. */
function ring(frac: number): string {
  const r = 19, c = 2 * Math.PI * r, f = Math.max(0, Math.min(1, frac));
  return `<svg class="gl-ring" viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="22" r="${r}" class="tr"/><circle cx="22" cy="22" r="${r}" class="fg" stroke-dasharray="${c.toFixed(2)}" stroke-dashoffset="${(c * (1 - f)).toFixed(2)}"/></svg>`;
}

/** The countdown to your next Chrism window: how many days until the Moon enters your Sun sign, or, while it is
 *  there, how long the window has left. The ring is the Moon's way round the zodiac back to your sign. */
export function chrismCountdown(now: Date, idx: LunarIndex | null): string {
  const me = myNatal();
  const card = (cls: string, attr: string, glyph: string, frac: number, eyebrow: string, big: string, line: string) =>
    `<${attr ? 'button' : 'div'} class="gl-chrism${cls}"${attr}><span class="gl-cr">${ring(frac)}<span>${glyph}</span></span>
      <span class="gl-ct"><span class="gl-ce">${eyebrow}</span><b>${big}</b><small>${line}</small></span>${attr ? '<span class="gl-cn" aria-hidden="true">›</span>' : ''}</${attr ? 'button' : 'div'}>`;
  if (!me) return card(' none', ' data-h="cast"', '?', 0, 'Your Chrism window', 'Add your chart', 'Your birth chart gives the sign the Moon returns to each month: then this counts the days.');
  const sign = signOf(me.sun), t = now.getTime(), today = keyOf(now);
  if (!idx) return card(' wait', '', sign.glyph, 0, 'Next Chrism window', '…', `Finding the Moon’s next pass through ${sign.name}`);
  const w = idx.chrism.find((x) => x.end > t);
  if (!w) return '';
  const at = (ms: number) => `${dayWord(keyOf(new Date(ms)), today)} at ${clock(ms)}`;
  if (w.start <= t) {
    const h = Math.max(1, Math.round((w.end - t) / HOUR));
    const left = h < 48 ? `${h} hour${h === 1 ? '' : 's'} left` : `${Math.round(h / 12) / 2} days left`;
    const pass = w.exact && w.exact > t ? ` It passes over your Sun ${at(w.exact)}.` : '';
    return card(' on', ` data-gl="lunar/${today}"`, sign.glyph, (t - w.start) / (w.end - w.start), 'Your Chrism window', `Now <i>· ${left}</i>`,
      esc(`The Moon is in ${sign.name}, your Sun sign, until ${at(w.end)}.${pass}`));
  }
  const key = keyOf(new Date(w.start)), n = Math.round((noon(key).getTime() - noon(today).getTime()) / DAY_MS);
  // the ring: how far the Moon has come since it last left your sign
  const gone = ((geo('moon', now).lon - (Math.floor(me.sun / 30) * 30 + 30)) % 360 + 360) % 360;
  return card('', ` data-gl="lunar/${key}"`, sign.glyph, gone / 330, 'Next Chrism window', n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : `In ${n} days`,
    esc(`The Moon enters ${sign.name}, your Sun sign, ${at(w.start)}, and stays until ${at(w.end)}.`));
}

/** The same window in one line, for the Today card: only from three days before it opens until it closes, and only for
 *  your own chart. Null the rest of the time. `key` is the day it opens on, or today while it is open. */
export function chrismLine(now: Date, idx: LunarIndex | null): { glyph: string; text: string; key: string; open: boolean } | null {
  const me = myNatal(), t = now.getTime(), today = keyOf(now), w = me && idx?.chrism.find((x) => x.end > t); if (!me || !w) return null;
  const open = w.start <= t, key = open ? today : keyOf(new Date(w.start)); if (daysBetween(today, key) > 3) return null;
  const at = (ms: number) => `${dayWord(keyOf(new Date(ms)), today)} at ${clock(ms)}`;
  return { glyph: signOf(me.sun).glyph, key, open, text: open ? `Your Chrism window is open until ${at(w.end)}` : `Your Chrism window opens ${at(w.start)}` };
}

// ---------- the week ----------
/** One day's tile: the date, the Moon at its phase and in its sign, your events as dots, and marks for the sky's
 *  turning points (a planet changing sign or turning, an eclipse), the Moon void of course and the Chrism window. */
function tileHtml(key: string, i: number, today: string, occ: Occurrence[], data: GlanceData | null, sel: string | null): string {
  const d = noon(key), idx = data?.idx ?? null, mo = dayPhase(key, idx), mine = occ.filter((o) => o.date <= key && o.last >= key);
  const chr = chrismMark(key, idx), q = mo.name === 'New Moon' || mo.name === 'Full Moon';
  const msign = signOf(geo('moon', d).lon), enters = idx?.moonIn.find((x) => inDay(x.t, key));
  const sky = (data?.sky ?? []).filter((e) => inDay(e.t, key) && (e.kind === 'station' || e.kind === 'eclipse' || (e.kind === 'ingress' && e.body !== 'moon')));
  const ecl = sky.some((e) => e.kind === 'eclipse'), voc = vocOn(key, data).filter((v) => v.to - v.from >= HOUR);
  const marks = sky.filter((e) => e.kind !== 'eclipse').map((e) => `<i class="${e.kind === 'station' ? 'st' : 'in'}">${BODIES[e.body!].glyph}${e.kind === 'station' ? `<sup>${e.glyphs.endsWith('℞') ? '℞' : 'D'}</sup>` : ''}</i>`);
  const dots = mine.slice(0, 3).map((o) => `<i style="background:${catOf(o.ev.cat).color}"></i>`).join('') + (mine.length > 3 ? '<i class="more"></i>' : '');
  const said = [
    `${mo.name}, the Moon in ${msign.name}${enters ? `, entering ${SIGNS[enters.sign].name} at ${clock(enters.t)}` : ''}`,
    ...sky.map((e) => e.text),
    ...voc.map((v) => `the Moon void of course ${v.from === v.start ? `from ${clock(v.start)}` : ''}${v.to === v.end ? ` until ${clock(v.end)}` : ' all evening'}`.replace('  ', ' ')),
    mine.length ? `${mine.length} event${mine.length === 1 ? '' : 's'} of yours` : '',
    CHR_TEXT[chr],
  ].filter(Boolean);
  const title = `${d.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}: ${said.join('; ')}`;
  const cls = ['gl-d', i === 0 ? 'now' : '', chr, q ? 'gl-q' : '', ecl ? 'gl-ecl' : '', voc.length ? 'voc' : '', sel === key ? 'sel' : ''].filter(Boolean).join(' ');
  return `<li><button class="${cls}" data-gl="day/${key}" aria-label="${esc(title)}" title="${esc(title)}" aria-pressed="${sel === key}">
    <small>${i === 0 ? 'Today' : d.toLocaleDateString(undefined, { weekday: 'short' })}</small><b>${d.getDate()}</b>
    <span class="gl-mo">${moon(mo.angle)}<em aria-hidden="true">${msign.glyph}</em></span>
    <span class="gl-mk" aria-hidden="true">${marks.slice(0, 2).join('')}${marks.length > 2 ? '<i class="in">+</i>' : ''}</span>
    <span class="gl-dots">${dots}</span></button></li>`;
}

// ---------- the day preview ----------
/** A day opened in place: the Moon through the day, the planet and card of the day, the sky's events, where it falls
 *  around your Chrism window, your own events (each to edit), and the ways on into the Calendar. */
export function previewHtml(key: string, now: Date, data: GlanceData | null): string {
  const d = noon(key), today = keyOf(now), idx = data?.idx ?? null, ruler = DAY_RULER[d.getDay()];
  const mo = dayPhase(key, idx), lit = Math.round(Illumination(Body.Moon, d).phase_fraction * 100);
  const first = signOf(geo('moon', startOfDay(key)).lon), enters = idx?.moonIn.filter((x) => inDay(x.t, key)) ?? [];
  const moonLine = enters.length ? `The Moon in ${first.glyph} ${first.name}, entering ${enters.map((x) => `${SIGNS[x.sign].glyph} ${SIGNS[x.sign].name} at ${clock(x.t)}`).join(', then ')}` : `The Moon in ${first.glyph} ${first.name} all day`;
  const voc = vocOn(key, data);
  const vocLine = voc.length ? voc.map((v) => `Void of course ${v.from === v.start ? `from ${clock(v.start)}` : 'from the night before'} ${v.to === v.end ? `until ${clock(v.end)}` : 'on into the night'}`).join('; ')
    : data && key >= today && noon(key).getTime() < startOfDay(today).getTime() + (SKY - 1) * DAY_MS ? 'Never void of course' : '';
  const chr = chrismMark(key, idx), w = idx?.chrism.find((x) => keyOf(new Date(x.start)) <= key && keyOf(new Date(x.end - 1)) >= key);
  const me = myNatal();
  const chrLine = chr === 'chr' && w ? `Your Chrism window: the Moon in ${me ? signOf(me.sun).name : 'your Sun sign'}${w.exact && inDay(w.exact, key) ? `, passing over your Sun at ${clock(w.exact)}` : ''}`
    : chr ? cap(CHR_TEXT[chr]) : '';
  const sky = [
    ...(data?.sky ?? []).filter((e) => inDay(e.t, key) && e.kind !== 'aspect' && !(e.kind === 'ingress' && e.body === 'moon')),
    ...(mo.t && !(data?.sky ?? []).some((e) => e.kind === 'lunation' && inDay(e.t, key)) ? [{ t: mo.t, glyphs: mo.name === 'New Moon' ? '●' : '○', text: `${mo.name} in ${signOf(geo('moon', new Date(mo.t)).lon).name}` }] : []),
  ].sort((a, b) => a.t - b.t);
  const occ = allOccurrences(key, key, idx ?? EMPTY_LUNAR), cats = allCats();
  const card = cardOfDay(d);
  const mine = occ.map((o) => `<li data-mv="${esc(`${o.ev.id}/${o.date}/${key}`)}"><span class="gl-dot" style="background:${catOf(o.ev.cat, cats).color}"></span><span class="gl-t">${o.allDay ? '' : `<b>${clock(o.start)}</b> `}${esc(o.ev.text)}${o.ev.repeat ? `<small>${esc(repeatLabel(o.ev.repeat))}</small>` : ''}</span><button class="link" data-gl="edit/${o.ev.id}/${key}" aria-label="Edit ${esc(o.ev.text)}">Edit</button><button class="gl-del" data-gl="del/${esc(`${o.ev.id}/${o.date}/${key}`)}" aria-label="Delete ${esc(o.ev.text)}" title="Delete">${BIN}</button><button class="gl-grip" data-gl="move/${esc(`${o.ev.id}/${o.date}/${key}`)}" aria-label="Move ${esc(o.ev.text)} to another day" title="Drag to another day, or tap and choose one">${GRIP}</button></li>`).join('');
  return `<div class="gl-pv" role="region" aria-label="${esc(d.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' }))}">
    <header class="gl-pv-h"><span><b>${key === today ? 'Today · ' : key === shiftDay(today, 1) ? 'Tomorrow · ' : ''}${esc(d.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'short' }))}</b>
      <small>Day of ${BODIES[ruler].name} <i aria-hidden="true">${BODIES[ruler].glyph}</i></small></span><button class="gl-pv-x" data-gl="close/" aria-label="Close the day">×</button></header>
    <div class="gl-pv-body">
      <div class="gl-pv-moon">${moon(mo.angle, 'gl-pv-m')}<p><b>${mo.name}</b> · ${lit}% lit<small>${esc(moonLine)}</small>${vocLine ? `<small>${esc(vocLine)}</small>` : ''}</p></div>
      <a class="gl-pv-card" href="deck.html#${card.slug}"><img src="tarot/${card.slug}.webp" alt="" loading="lazy"><span><small>Card of the day</small><b>${esc(card.title)}</b></span></a>
    </div>
    ${chrLine ? `<p class="gl-pv-chr"><i aria-hidden="true">${me ? signOf(me.sun).glyph : '✶'}</i>${esc(chrLine)}</p>` : ''}
    ${sky.length ? `<ul class="gl-pv-sky">${sky.map((e) => `<li><span class="gl-g gl-sky" aria-hidden="true">${esc(e.glyphs)}</span><span class="gl-t">${esc(e.text)}</span><span class="gl-when">${clock(e.t)}</span></li>`).join('')}</ul>` : ''}
    <ul class="gl-pv-mine">${mine || '<li class="gl-quiet">Nothing of yours on this day.</li>'}</ul>
    <div class="gl-pv-acts"><button data-gl="add/${key}">+ Add on this day</button><button data-gl="hours/${key}">Hour by hour</button><button data-gl="month/${key}">Open in Calendar ›</button></div>
  </div>`;
}

// ---------- quick add ----------
/** What quick add needs to know: the next New and Full Moon and your next Chrism window, as days. */
export function quickCtx(now: Date, data: GlanceData | null): QuickCtx {
  const m = moonInfo(now), t = now.getTime(), w = myNatal() ? data?.idx.chrism.find((x) => x.end > t) : undefined;
  return { now, nextNew: m.nextNew ? keyOf(m.nextNew) : null, nextFull: m.nextFull ? keyOf(m.nextFull) : null, nextChrism: w ? (w.start <= t ? keyOf(now) : keyOf(new Date(w.start))) : null, cats: allCats() };
}
/** The line as read, with a chosen day (from a chip or an opened day) in place of the one in the words. */
export function readQuick(text: string, now: Date, data: GlanceData | null, day: string | null): Quick | null {
  const q = parseQuick(text, quickCtx(now, data));
  return q && day ? { ...q, date: day } : q;
}
/** The chips that choose a day for quick add. */
export function quickChipsHtml(now: Date, data: GlanceData | null, chosen: string | null, opened: string | null): string {
  const c = quickCtx(now, data), today = keyOf(now);
  const chips: [string, string][] = [[today, 'Today'], [shiftDay(today, 1), 'Tomorrow']];
  for (const k of [opened, chosen]) if (k && !chips.some(([c]) => c === k)) chips.push([k, cap(dayWord(k, today))]);
  if (c.nextFull) chips.push([c.nextFull, `○ Full Moon · ${dayName(c.nextFull)}`]);
  if (c.nextNew) chips.push([c.nextNew, `● New Moon · ${dayName(c.nextNew)}`]);
  if (c.nextChrism) chips.push([c.nextChrism, `${signOf(myNatal()!.sun).glyph} Chrism · ${c.nextChrism === today ? 'now' : dayName(c.nextChrism)}`]);
  const seen = new Set<string>();
  return chips.filter(([k, n]) => { const id = k + n.slice(0, 2); if (seen.has(id)) return false; seen.add(id); return true; })
    .map(([k, n]) => `<button type="button" class="gl-chip${chosen === k ? ' on' : ''}" data-gl="qa-day/${k}" aria-pressed="${chosen === k}">${esc(n)}</button>`).join('');
}
/** What the line will add, shown under it as it is typed. */
export function quickPreviewHtml(text: string, now: Date, data: GlanceData | null, day: string | null): string {
  if (!text.trim() && day) return `<span class="gl-qa-hint">For <b>${esc(dayWord(day, keyOf(now)))}</b>: say what it is, and a time if it has one.</span>`;
  if (!text.trim()) return '<span class="gl-qa-hint">Try “Tea with Sam tomorrow 3pm”, “Ritual every Full Moon #ritual” or “Rest in my Chrism window”.</span>';
  const q = readQuick(text, now, data, day);
  if (!q) return '<span class="gl-qa-hint">Add a few words for what it is.</span>';
  const when = `${cap(dayWord(q.date, keyOf(now)))}${q.time ? ` · ${clock(noon(q.date).setHours(+q.time.slice(0, 2), +q.time.slice(3), 0, 0))}${q.end ? `–${clock(noon(q.date).setHours(+q.end.slice(0, 2), +q.end.slice(3), 0, 0))}` : ''}` : ' · all day'}`;
  const cat = catOf(q.cat);
  return `<span class="gl-qa-read"><span class="gl-dot" style="background:${cat.color}"></span><b>${esc(q.title)}</b> · ${esc(when)}${q.repeat ? ` · ${esc(repeatLabel(q.repeat))}` : ''} · ${esc(cat.name)}</span>${q.problem ? `<span class="gl-qa-warn">${esc(q.problem)}</span>` : ''}`;
}
/** Adds the line as an event; returns it, or null when there is nothing to add. */
export function quickSave(text: string, now: Date, data: GlanceData | null, day: string | null): MyEvent | null {
  const q = readQuick(text, now, data, day); if (!q || q.problem) return null;
  return putEvent({ id: newId(), date: q.date, time: q.time, end: q.end, text: q.title, cat: q.cat ?? 'personal', ...(q.repeat ? { repeat: q.repeat } : {}) });
}
/** The quick-add form: the line, the day chips and what it will add. */
export function quickAddHtml(now: Date, data: GlanceData | null, text: string, chosen: string | null, opened: string | null): string {
  return `<form class="gl-qa" data-qa autocomplete="off">
    <div class="gl-qa-row"><span class="gl-qa-plus" aria-hidden="true">+</span><input data-qa-in type="text" enterkeyhint="done" maxlength="200" value="${esc(text)}" placeholder="Add to your calendar…" aria-label="Add to your calendar: a title, a day and a time"><button type="submit" class="gl-qa-go">Add</button></div>
    <div class="gl-qa-chips" data-qa-chips>${quickChipsHtml(now, data, chosen, opened)}<button type="button" class="gl-chip more" data-gl="qa-more/">More options…</button></div>
    <p class="gl-qa-prev" data-qa-prev aria-live="polite">${quickPreviewHtml(text, now, data, chosen)}</p>
  </form>`;
}

// ---------- today, hour by hour ----------
/** Today as one bar from midnight to midnight: night and day from your sunrise and sunset, the planetary hours, the
 *  Moon void of course, your timed events, the sky's moments and a line for now. Above it, the hour you are in. */
export function todayBarHtml(now: Date, data: GlanceData | null): string {
  const today = keyOf(now), a = startOfDay(today).getTime(), b = startOfDay(shiftDay(today, 1)).getTime(), t = now.getTime();
  const pct = (ms: number) => Math.max(0, Math.min(100, ((ms - a) / (b - a)) * 100));
  const seg = (from: number, to: number) => `left:${pct(from).toFixed(2)}%;width:${Math.max(0.35, pct(to) - pct(from)).toFixed(2)}%`;
  const place = myPlace(), [y, d] = data?.sun ?? [];
  // the planetary hours that touch today: yesterday's night ones run on until this morning's sunrise
  const hours = [y, d].flatMap((sd) => sd ? sd.hours.map((h, i) => ({ ...h, end: sd.hours[i + 1]?.t ?? sd.next, day: i < 12 })) : []).filter((h) => h.end > a && h.t < b);
  const cur = hours.find((h) => h.t <= t && t < h.end);
  const rise = d?.rise ?? null, set = d?.set ?? null;
  const voc = vocOn(today, data);
  const occ = allOccurrences(today, today, data?.idx ?? EMPTY_LUNAR), cats = allCats();
  const timed = occ.filter((o) => !o.allDay), allDay = occ.filter((o) => o.allDay);
  const moments = [
    ...(data?.sky ?? []).filter((e) => inDay(e.t, today) && e.kind !== 'aspect').map((e) => ({ t: e.t, glyph: e.glyphs.split(' ')[0], text: e.text })),
    ...(data?.idx.moonIn ?? []).filter((x) => inDay(x.t, today)).map((x) => ({ t: x.t, glyph: SIGNS[x.sign].glyph, text: `The Moon enters ${SIGNS[x.sign].name}` })),
  ].sort((p, q) => p.t - q.t);
  // the sky behind: night, then the day between sunrise and sunset
  const sky = rise && set ? `background:linear-gradient(90deg,var(--tl-n) 0,var(--tl-n) ${Math.max(0, pct(rise) - 2.5).toFixed(2)}%,var(--tl-d) ${(pct(rise) + 2.5).toFixed(2)}%,var(--tl-d) ${(pct(set) - 2.5).toFixed(2)}%,var(--tl-n) ${Math.min(100, pct(set) + 2.5).toFixed(2)}%,var(--tl-n) 100%)` : '';
  const head = cur ? `<span class="gl-tl-cur"><i aria-hidden="true">${BODIES[cur.ruler].glyph}</i>Hour of ${BODIES[cur.ruler].name}<small>until ${clock(cur.end)}</small></span>`
    : place ? '<span class="gl-tl-cur"><small>Working out the hours…</small></span>' : '<button class="gl-tl-place" data-gl="settings/">Set your place for sunrise and the planetary hours ›</button>';
  const sunTimes = rise && set ? `<span class="gl-tl-sun"><span title="Sunrise">↑ ${clock(rise)}</span><span title="Sunset">↓ ${clock(set)}</span></span>` : '';
  // what comes next today, for the line under the bar
  const next = [
    ...timed.filter((o) => o.start > t).map((o) => ({ t: o.start, text: o.ev.text })),
    ...voc.filter((v) => v.start > t).map((v) => ({ t: v.start, text: 'The Moon goes void of course' })),
    ...moments.filter((m) => m.t > t),
    ...(set && set > t ? [{ t: set, text: 'Sunset' }] : rise && rise > t ? [{ t: rise, text: 'Sunrise' }] : []),
  ].sort((p, q) => p.t - q.t)[0];
  const vocNow = voc.find((v) => v.start <= t && t < v.end);
  const said = [
    cur ? `Now the hour of ${BODIES[cur.ruler].name}, until ${clock(cur.end)}` : '',
    vocNow ? `the Moon is void of course until ${clock(vocNow.end)}` : '',
    rise && set ? `sunrise ${clock(rise)}, sunset ${clock(set)}` : '',
    ...voc.filter((v) => v !== vocNow).map((v) => `the Moon void of course ${clock(v.from)} to ${clock(v.to)}`),
    ...timed.map((o) => `${o.ev.text} at ${clock(o.start)}`),
    ...moments.map((m) => `${m.text} at ${clock(m.t)}`),
  ].filter(Boolean).join('; ');
  const axis = [0, 6, 12, 18].map((h) => { const at = new Date(a); at.setHours(h); return `<span style="left:${pct(at.getTime()).toFixed(2)}%">${at.toLocaleTimeString(undefined, { hour: 'numeric', ...hc() }).replace(':00', '')}</span>`; }).join('');
  return `<div class="gl-tl">
    <div class="gl-tl-head"><span class="gl-tl-k">Today</span>${head}${sunTimes}</div>
    <button class="gl-tl-bar" data-gl="hours/${today}" aria-label="${esc(`Today hour by hour: ${said || 'nothing marked'}. Open the day hour by hour.`)}" style="${sky}">
      <span class="gl-tl-hours" aria-hidden="true">${hours.map((h, i) => `<span class="${[h.day ? 'd' : 'n', i % 2 ? 'odd' : '', h === cur ? 'on' : ''].filter(Boolean).join(' ')}" style="${seg(h.t, h.end)}" title="${esc(`Hour of ${BODIES[h.ruler].name}, ${clock(h.t)}–${clock(h.end)}`)}"><i>${BODIES[h.ruler].glyph}</i></span>`).join('')}</span>
      ${voc.map((v) => `<span class="gl-tl-voc" style="${seg(v.from, v.to)}" title="${esc(`The Moon void of course, ${clock(v.from)}–${clock(v.to)}`)}"></span>`).join('')}
      <span class="gl-tl-evs" aria-hidden="true">${timed.map((o) => `<span style="${seg(o.start, o.stop)};background:${catOf(o.ev.cat, cats).color}" title="${esc(`${o.ev.text}, ${clock(o.start)}–${clock(o.stop)}`)}"></span>`).join('')}</span>
      ${moments.map((m) => `<span class="gl-tl-mo" style="left:${pct(m.t).toFixed(2)}%" title="${esc(`${m.text}, ${clock(m.t)}`)}" aria-hidden="true">${m.glyph}</span>`).join('')}
      ${rise && set ? [rise, set].map((x) => `<span class="gl-tl-sunmk" style="left:${pct(x).toFixed(2)}%" aria-hidden="true"></span>`).join('') : ''}
      <span class="gl-tl-now" data-tl-now style="left:${pct(t).toFixed(2)}%" aria-hidden="true"></span>
    </button>
    <div class="gl-tl-axis" aria-hidden="true">${axis}</div>
    <p class="gl-tl-next">${vocNow ? `<span class="gl-tl-v">Moon void of course until ${clock(vocNow.end)}</span>` : ''}${next ? `<span>Next today: <b>${esc(next.text)}</b> at ${clock(next.t)}</span>` : '<span>Nothing more marked for today</span>'}${allDay.length ? `<span>All day: ${allDay.map((o) => esc(o.ev.text)).join(', ')}</span>` : ''}</p>
  </div>`;
}

// ---------- the whole glance ----------
export interface GlanceOpts {
  max?: number; days?: boolean; countdown?: boolean; filters?: boolean; sel?: string | null; bar?: boolean;
  /** offer the week or month toggle; in month mode, the month shown ("2026-12", this month unless given) and its Moon */
  toggle?: boolean; month?: string; monthData?: MonthData | null;
  /** the event waiting for its new day to be chosen, by name */
  moving?: string | null;
}
/** The chip that takes the month grid to your next Chrism window: its first day, or today while you are in it. */
function chrismJump(now: Date, data: GlanceData | null, month: string, sel: string | null): string {
  const key = quickCtx(now, data).nextChrism; if (!key) return '';
  const t = now.getTime(), inIt = !!data?.idx.chrism.some((w) => w.start <= t && w.end > t), d = noon(key), there = sel === key && monthOf(key) === month;
  const long = d.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' });
  return `<button class="gl-chip gl-jump${there ? ' on' : ''}" data-gl="chrism/${key}" aria-label="${esc(inIt ? 'Show your Chrism window: it is now' : `Show your next Chrism window, from ${long}`)}"><i aria-hidden="true">${signOf(myNatal()!.sun).glyph}</i> Chrism · ${inIt ? 'now' : esc(d.toLocaleDateString(undefined, { day: 'numeric', month: 'short' }))}</button>`;
}
/** The glance in two parts: the top (countdown, week, an opened day) and the list (filters and what is next). */
export function glanceParts(now: Date, data: GlanceData | null, opts: GlanceOpts = {}): { top: string; list: string } {
  const today = keyOf(now), idx = data?.idx ?? null;
  const occ = allOccurrences(today, shiftDay(today, AHEAD), idx ?? EMPTY_LUNAR);
  const mode = opts.toggle ? glanceMode() : 'week', month = opts.month ?? monthOf(today), md = opts.monthData ?? null;
  const week = `<ol class="gl-days">${Array.from({ length: DAYS }, (_, i) => tileHtml(shiftDay(today, i), i, today, occ, data, opts.sel ?? null)).join('')}</ol>`;
  const head = !opts.toggle ? '' : `<div class="gl-sh"><div class="gl-seg" role="group" aria-label="Show the week or a month">${(['week', 'month'] as const).map((m) => `<button data-gl="mode/${m}" aria-pressed="${mode === m}"${mode === m ? ' class="on"' : ''}>${m === 'week' ? 'Week' : 'Month'}</button>`).join('')}</div>${mode === 'month' ? chrismJump(now, data, month, opts.sel ?? null) : ''}
    ${mode === 'week' ? '<span class="gl-sh-t">The next seven days</span>' : `<span class="gl-mnav"><button data-gl="mon/prev" aria-label="The month before">‹</button><b>${esc(noon(`${month}-01`).toLocaleDateString(undefined, { month: 'long', year: 'numeric' }))}</b><button data-gl="mon/next" aria-label="The month after">›</button>${month !== monthOf(today) ? '<button class="gl-chip" data-gl="mon/now">This month</button>' : ''}</span>`}</div>`;
  const ask = opts.moving ? `<p class="gl-moving"><span>Moving <b>${esc(opts.moving)}</b>: choose its new day</span><button class="gl-chip" data-gl="move-off/">Cancel</button></p>` : '';
  const strip = opts.days === false ? '' : head + ask + (mode === 'month' ? monthHtml(month, now, md, opts.sel ?? null) + (opts.toggle && !ask && !prefs().held ? HOLD_HINT : '') : week);
  // a day opened from the month grid takes the Moon's moments from that month's lookup
  const pvData = mode === 'month' && md && opts.sel && opts.sel.slice(0, 7) === month ? { ...(data ?? EMPTY_GLANCE), idx: md.idx } : data;
  const filter = opts.filters ? glanceFilter() : 'all';
  const chips = opts.filters ? `<div class="gl-filters" role="group" aria-label="Show">${FILTERS.map((f) => `<button class="gl-chip${filter === f.id ? ' on' : ''}" data-gl="filter/${f.id}" aria-pressed="${filter === f.id}">${f.name}</button>`).join('')}</div>` : '';
  return {
    top: `${opts.countdown ? chrismCountdown(now, idx) : ''}${opts.bar ? `<div data-gl-tl>${todayBarHtml(now, data)}</div>` : ''}${strip}${opts.sel ? previewHtml(opts.sel, now, pvData) : ''}`,
    list: `${chips}${listHtml(now, occ, data, opts.max ?? 5, filter, !!opts.countdown)}`,
  };
}
/** The glance in one piece (the Today sheet). `data` is null while it is still being looked up. */
export function glanceHtml(now: Date, data: GlanceData | null, opts: GlanceOpts = {}): string {
  const p = glanceParts(now, data, opts); return p.top + p.list;
}

/** What a `data-gl` button asks for: "day/2026-12-21", "hours/…", "month/…", "lunar/…", "add/…", "edit/<id>/<day>",
 *  "filter/moon", "chrism/2027-01-13", "close/", "move/<id>/<begins>/<opened>", "del/…" (the same),
 *  "move-off/", "qa-day/…", "qa-more/". */
export function glanceAction(t: HTMLElement): { kind: string; arg: string } | null {
  const v = t.closest<HTMLElement>('[data-gl]')?.dataset.gl; if (!v) return null;
  const i = v.indexOf('/'); return { kind: v.slice(0, i), arg: v.slice(i + 1) };
}
