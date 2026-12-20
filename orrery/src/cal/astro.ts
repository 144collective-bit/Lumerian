// The calendar's searches, run in the calculation worker (see compute.ts and worker.ts): the Moon's month (quarters,
// sign changes, void-of-course spans, phase by day), retrograde spans, returns and progressions for saved charts, the
// Chrism window, transits to a chart as spans of time, sunrise and the planetary hours, and the "good time" finder,
// which works by intersecting spans of time rather than by sampling, so the windows it gives are exact.
// Everything here takes and returns plain numbers.
import * as A from 'astronomy-engine';
import { geo, speed, norm360, nextIngress, nextStation, voidOfCourse, type BodyId } from '../ephemeris';

const DAY = 864e5, HOUR = 36e5;
const wrap180 = (x: number) => { x = norm360(x); return x > 180 ? x - 360 : x; };
const sep = (x: number, y: number) => { const d = norm360(x - y); return d > 180 ? 360 - d : d; };
const lonOf = (id: BodyId, t: number) => geo(id, new Date(t)).lon;

/** The moment in [a, b] where f changes sign (f(a) and f(b) of opposite signs), to within about a second. */
function root(f: (t: number) => number, a: number, b: number, fa = f(a)): number {
  for (let i = 0; i < 40 && b - a > 1000; i++) { const m = (a + b) / 2, fm = f(m); if (fa * fm <= 0) b = m; else { a = m; fa = fm; } }
  return (a + b) / 2;
}

/** When a body reaches a longitude, between two times. `stepDays` must be short enough that it moves well under 180° a step. */
export function reaches(id: BodyId, lon: number, from: number, to: number, stepDays: number): number[] {
  const out: number[] = [], f = (t: number) => wrap180(lonOf(id, t) - lon);
  let t0 = from, f0 = f(t0);
  while (t0 < to) {
    const t1 = Math.min(to, t0 + stepDays * DAY), f1 = f(t1);
    if (f0 !== 0 && f0 * f1 <= 0 && Math.abs(f0) < 90 && Math.abs(f1) < 90) out.push(root(f, t0, t1, f0));
    t0 = t1; f0 = f1;
  }
  return out;
}

// ---------- the Moon's month ----------

export interface LunarData {
  quarters: { t: number; q: number; sign: number }[];
  moonIn: { t: number; sign: number }[];
  /** void-of-course spans: from the last exact aspect until the Moon changes sign */
  voc: { start: number; end: number; nextSign: number }[];
  eclipses: { t: number; solar: boolean; kind: string; sign: number }[];
  /** for each day from `from` (local noon): the phase angle (0 New, 180 Full), the part lit, and the Moon's sign */
  days: { angle: number; illum: number; sign: number }[];
  /** the Chrism window: the Moon in the sign of the natal Sun, with the moment it passes over the Sun itself */
  chrism: { start: number; end: number; exact: number | null }[];
  /** lunar returns: the Moon back at its natal place */
  returns: number[];
}

/** The Moon's month for a range of days, and, given a chart's Sun and Moon, its Chrism windows and lunar returns.
 *  The void-of-course spans are the slow part, and can be left out (for a whole year). */
export function lunar(from: number, days: number, natal: { sun: number; moon: number } | null = null, withVoc = true): LunarData {
  const end = from + days * DAY, pre = from - 3 * DAY;
  const quarters: LunarData['quarters'] = [];
  let q = A.SearchMoonQuarter(new Date(pre));
  while (q.time.date.getTime() <= end + DAY) {
    const t = q.time.date.getTime();
    quarters.push({ t, q: q.quarter, sign: Math.floor(lonOf('moon', t) / 30) });
    q = A.NextMoonQuarter(q);
  }
  const moonIn: LunarData['moonIn'] = [];
  for (let t = pre, guard = 0; guard < 200; guard++) {
    const r = nextIngress('moon', new Date(t), (end - t) / DAY + 3);
    if (!r) break;
    moonIn.push({ t: r.date.getTime(), sign: r.sign });
    if (r.date.getTime() > end) break;
    t = r.date.getTime() + HOUR;
  }
  // a void-of-course span is looked for in each stay of the Moon in a sign; with no exact aspect at all in a sign
  // (it happens) the whole stay is void
  const voc: LunarData['voc'] = [];
  for (let i = 0; i + 1 < moonIn.length && withVoc; i++) {
    const v = voidOfCourse(new Date(moonIn[i].t + 60000));
    if (!v) continue;
    const start = v.begins ? v.begins.getTime() : moonIn[i].t, stop = v.ends.getTime();
    if (stop > from && start < end) voc.push({ start, end: stop, nextSign: v.nextSign });
  }
  const eclipses: LunarData['eclipses'] = [];
  let le = A.SearchLunarEclipse(new Date(pre));
  while (le.peak.date.getTime() <= end) { const t = le.peak.date.getTime(); if (t >= from) eclipses.push({ t, solar: false, kind: String(le.kind), sign: Math.floor(lonOf('moon', t) / 30) }); le = A.NextLunarEclipse(le.peak); }
  let se = A.SearchGlobalSolarEclipse(new Date(pre));
  while (se.peak.date.getTime() <= end) { const t = se.peak.date.getTime(); if (t >= from) eclipses.push({ t, solar: true, kind: String(se.kind), sign: Math.floor(lonOf('sun', t) / 30) }); se = A.NextGlobalSolarEclipse(se.peak); }
  eclipses.sort((a, b) => a.t - b.t);
  const daily: LunarData['days'] = [];
  for (let d = 0; d < Math.ceil(days); d++) {
    const at = new Date(from); at.setDate(at.getDate() + d); at.setHours(12, 0, 0, 0);
    daily.push({ angle: A.MoonPhase(at), illum: A.Illumination(A.Body.Moon, at).phase_fraction, sign: Math.floor(lonOf('moon', at.getTime()) / 30) });
  }
  const chrism: LunarData['chrism'] = [], returns: number[] = [];
  if (natal) {
    const sunSign = Math.floor(norm360(natal.sun) / 30);
    // a window already open when the range starts began with the Moon's entry before it; windows up to a day either
    // side of the range are kept too, for the days before and after them that the calendar marks
    for (let i = 0; i < moonIn.length; i++) {
      if (moonIn[i].sign !== sunSign) continue;
      const start = moonIn[i].t, stop = moonIn[i + 1]?.t ?? nextIngress('moon', new Date(start + HOUR))?.date.getTime() ?? start + 2.5 * DAY;
      if (stop <= from - DAY || start >= end + DAY) continue;
      const hit = reaches('moon', natal.sun, start, stop, 0.25);
      chrism.push({ start, end: stop, exact: hit[0] ?? null });
    }
    // and one whose entry fell before the three days searched (rare: only at the very start of the range)
    const sNow = Math.floor(lonOf('moon', from) / 30);
    if (sNow === sunSign && !chrism.some((w) => w.start <= from)) {
      let t = from; for (let k = 0; k < 16 && Math.floor(lonOf('moon', t - 6 * HOUR) / 30) === sunSign; k++) t -= 6 * HOUR;
      const startRoot = root((x) => (Math.floor(lonOf('moon', x) / 30) === sunSign ? 1 : -1), t - 6 * HOUR, t);
      const stop = moonIn.find((m) => m.t > from)?.t ?? from + 2.5 * DAY;
      chrism.unshift({ start: startRoot, end: stop, exact: reaches('moon', natal.sun, startRoot, stop, 0.25)[0] ?? null });
    }
    returns.push(...reaches('moon', natal.moon, from, end, 0.25));
  }
  return { quarters, moonIn, voc, eclipses, days: daily, chrism, returns };
}

// ---------- retrograde spans ----------
export const RETRO_BODIES: BodyId[] = ['mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto', 'chiron'];
export interface RetroSpan { body: BodyId; start: number; end: number; startLon: number; endLon: number }

/** Each retrograde of the planets that overlaps a range, from its station retrograde to its station direct. */
export function retroSpans(from: number, days: number, bodies: BodyId[] = RETRO_BODIES): RetroSpan[] {
  const end = from + days * DAY, out: RetroSpan[] = [];
  for (const id of bodies) {
    const rx = (t: number) => speed(id, new Date(t)) < 0;
    let t = from;
    // retrograde already: walk back to where it began
    if (rx(from)) {
      let a = from;
      for (let k = 0; k < 200 && rx(a); k++) a -= 2 * DAY;
      t = root((x) => (rx(x) ? 1 : -1), a, a + 2 * DAY);
    }
    for (let guard = 0; guard < 12 && t < end; guard++) {
      let start = t;
      if (!rx(t + 60000)) { const s = nextStation(id, new Date(t), (end - t) / DAY + 1); if (!s || s.date.getTime() > end) break; start = s.date.getTime(); }
      const d = nextStation(id, new Date(start + DAY), 400);
      const stop = d ? d.date.getTime() : start + 160 * DAY;
      out.push({ body: id, start, end: stop, startLon: lonOf(id, start), endLon: lonOf(id, stop) });
      t = stop + DAY;
    }
  }
  return out.sort((a, b) => a.start - b.start);
}

// ---------- returns and progressions for saved charts ----------
export interface Person { id: string; utc: number; sun: number; moon: number; jupiter: number; saturn: number; me: boolean }
export interface PersonalHit { t: number; who: string; kind: 'solar' | 'jupiter' | 'saturn' | 'progmoon' | 'progsun'; sign?: number; pass?: number }

/** Solar returns, Jupiter and Saturn returns (each pass of a retrograde return), and, for the person's own chart,
 *  the progressed Moon and Sun changing sign. */
export function personal(people: Person[], from: number, days: number): PersonalHit[] {
  const end = from + days * DAY, out: PersonalHit[] = [];
  for (const p of people) {
    for (const t of reaches('sun', p.sun, from, end, 2)) out.push({ t, who: p.id, kind: 'solar' });
    for (const [body, kind] of [['jupiter', 'jupiter'], ['saturn', 'saturn']] as const) {
      const lon = body === 'jupiter' ? p.jupiter : p.saturn;
      // only near a real return (not the yearly brush past an aspect): the planet must be back within its sign of birth
      if (Math.abs(wrap180(lonOf(body, from) - lon)) > 40 && Math.abs(wrap180(lonOf(body, end) - lon)) > 40) continue;
      const hits = reaches(body, lon, from - 300 * DAY, end + 300 * DAY, 2);
      hits.forEach((t, i) => { if (t >= from && t < end) out.push({ t, who: p.id, kind, pass: hits.length > 1 ? i + 1 : undefined }); });
    }
    if (!p.me) continue;
    for (const body of ['moon', 'sun'] as const) {
      const prog = (t: number) => lonOf(body, p.utc + (t - p.utc) / 365.2422);
      const s0 = Math.floor(prog(from) / 30), s1 = Math.floor(prog(end) / 30);
      if (s0 === s1) continue;
      const t = root((x) => (Math.floor(prog(x) / 30) === s0 ? -1 : 1), from, end);
      out.push({ t, who: p.id, kind: body === 'moon' ? 'progmoon' : 'progsun', sign: s1 });
    }
  }
  return out.sort((a, b) => a.t - b.t);
}

// ---------- transits as spans ----------
/** How close a transit has to be to be counted as in force, by the moving planet. */
export const SPAN_ORB: Partial<Record<BodyId, number>> = { sun: 1, mercury: 1, venus: 1, mars: 1.5, jupiter: 2, saturn: 2, uranus: 1.5, neptune: 1.5, pluto: 1.5, chiron: 1.5 };
const SPAN_PAD: Partial<Record<BodyId, number>> = { sun: 3, mercury: 20, venus: 45, mars: 80, jupiter: 200, saturn: 300, uranus: 400, neptune: 400, pluto: 400, chiron: 400 };
export const SPAN_BODIES: BodyId[] = ['mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto', 'chiron'];
const MAJORS = [0, 60, 90, 120, 180];
export interface TransitSpan { a: BodyId; b: string; angle: number; start: number; end: number; exact: number[] }

/** Each transit of the moving planets to a chart's points that is in force at some time in a range: when it comes into
 *  orb, every moment it is exact (a retrograde can make it three times), and when it leaves. */
export function transitSpans(points: { id: string; lon: number }[], from: number, days: number, bodies: BodyId[] = SPAN_BODIES): TransitSpan[] {
  const end = from + days * DAY, out: TransitSpan[] = [];
  for (const a of bodies) {
    const orb = SPAN_ORB[a] ?? 1.5, pad = (SPAN_PAD[a] ?? 200) * DAY, step = (['sun', 'mercury', 'venus'].includes(a) ? 0.5 : a === 'mars' ? 1 : 2) * DAY;
    const t0 = from - pad, n = Math.ceil((end + pad - t0) / step);
    const ts = Array.from({ length: n + 1 }, (_, i) => t0 + i * step), lons = ts.map((t) => lonOf(a, t));
    for (const p of points) for (const angle of MAJORS) {
      const g = (lon: number) => Math.abs(sep(lon, p.lon) - angle) - orb; // ≤ 0 while in orb
      const gt = (t: number) => g(lonOf(a, t));
      let i = 0;
      while (i <= n) {
        if (g(lons[i]) > 0) { i++; continue; }
        const s = i === 0 ? ts[0] : root(gt, ts[i - 1], ts[i]);
        let j = i; while (j <= n && g(lons[j]) <= 0) j++;
        const e = j > n ? ts[n] : root(gt, ts[j - 1], ts[j]);
        if (e > from && s < end) {
          // the exact moments inside: where the signed distance to the aspect crosses zero
          const exact: number[] = [];
          for (const T of angle === 0 || angle === 180 ? [angle] : [angle, -angle]) {
            const f = (t: number) => wrap180(lonOf(a, t) - p.lon - T);
            let ta = s, fa = f(ta);
            for (let t = Math.min(e, s + step); ta < e; t = Math.min(e, t + step)) {
              const fb = f(t);
              if (fa !== 0 && fa * fb <= 0 && Math.abs(fa) < 20 && Math.abs(fb) < 20) exact.push(root(f, ta, t, fa));
              ta = t; fa = fb; if (t >= e) break;
            }
          }
          out.push({ a, b: p.id, angle, start: s, end: e, exact: exact.sort((x, y) => x - y) });
        }
        i = j + 1;
      }
    }
  }
  return out.sort((x, y) => x.start - y.start);
}

// ---------- sunrise, sunset and the planetary hours ----------
const CHALDEAN: BodyId[] = ['saturn', 'jupiter', 'mars', 'sun', 'venus', 'mercury', 'moon'];
const DAY_RULERS: BodyId[] = ['sun', 'moon', 'mars', 'mercury', 'jupiter', 'venus', 'saturn'];
export interface SunDay { rise: number; set: number; next: number; ruler: BodyId; hours: { t: number; ruler: BodyId }[] }

/** For each day from `from` (local midnight): sunrise and sunset at a place, and the twenty-four planetary hours that
 *  run from that sunrise to the next. Null for a day with no sunrise (the polar winter). */
export function sunDays(from: number, days: number, lat: number, lon: number): (SunDay | null)[] {
  const obs = new A.Observer(lat, lon, 0), out: (SunDay | null)[] = [];
  for (let d = 0; d < Math.ceil(days); d++) {
    const day = new Date(from); day.setDate(day.getDate() + d); day.setHours(0, 0, 0, 0);
    const rise = A.SearchRiseSet(A.Body.Sun, obs, +1, day, 1);
    const set = rise ? A.SearchRiseSet(A.Body.Sun, obs, -1, rise.date, 1) : null;
    const next = rise ? A.SearchRiseSet(A.Body.Sun, obs, +1, rise.AddDays(0.01), 1.5) : null;
    if (!rise || !set || !next) { out.push(null); continue; }
    const r = rise.date.getTime(), s = set.date.getTime(), n = next.date.getTime();
    const ruler = DAY_RULERS[new Date(r + (lon / 15) * HOUR).getUTCDay()], base = CHALDEAN.indexOf(ruler);
    const hours = Array.from({ length: 24 }, (_, i) => ({ t: i < 12 ? r + (i * (s - r)) / 12 : s + ((i - 12) * (n - s)) / 12, ruler: CHALDEAN[(base + i) % 7] }));
    out.push({ rise: r, set: s, next: n, ruler, hours });
  }
  return out;
}

// ---------- finding a good time ----------
export type Span = [number, number];
/** The parts of a that are also in b (both sorted, non-overlapping). */
export function intersect(a: Span[], b: Span[]): Span[] {
  const out: Span[] = [];
  for (let i = 0, j = 0; i < a.length && j < b.length;) {
    const s = Math.max(a[i][0], b[j][0]), e = Math.min(a[i][1], b[j][1]);
    if (e > s) out.push([s, e]);
    if (a[i][1] < b[j][1]) i++; else j++;
  }
  return out;
}
/** The parts of [from, to] outside the given spans. */
export function outside(spans: Span[], from: number, to: number): Span[] {
  const sorted = spans.filter((s) => s[1] > from && s[0] < to).sort((x, y) => x[0] - y[0]), out: Span[] = [];
  let t = from;
  for (const [s, e] of sorted) { if (s > t) out.push([t, Math.min(s, to)]); t = Math.max(t, e); }
  if (t < to) out.push([t, to]);
  return out;
}

export interface GoodOpts {
  phase: 'any' | 'waxing' | 'waning';
  notVoid: boolean;
  /** signs the Moon may be in (empty for any) */
  signs: number[];
  /** planets that must be direct */
  direct: BodyId[];
  /** keep three days clear either side of an eclipse */
  noEclipse: boolean;
  /** a planetary hour to keep to (needs a place) */
  hour: BodyId | null;
  /** waking hours, minutes after local midnight: [start, end] */
  waking: [number, number] | null;
  /** no hard transit (square, opposition, or a conjunction of Mars, Saturn, Uranus, Neptune or Pluto) to the chart in force */
  noHard: boolean;
  /** the Moon over the Sun of the chart: within the Chrism window */
  chrism: boolean;
  minMinutes: number;
}
export interface GoodCtx { place: { lat: number; lon: number } | null; points: { id: string; lon: number }[] | null; sun: number | null; moon: number | null }

/** The windows in a range that meet every chosen condition, longest stretch first within each day, at most 40. */
export function goodTimes(o: GoodOpts, from: number, days: number, ctx: GoodCtx): { start: number; end: number }[] {
  const end = from + days * DAY;
  let ok: Span[] = [[from, end]];
  const need = (s: Span[]) => { ok = intersect(ok, s); };
  const L = lunar(from, days, ctx.sun !== null && ctx.moon !== null ? { sun: ctx.sun, moon: ctx.moon } : null);
  if (o.phase !== 'any') {
    // waxing from New to Full; waning from Full to New
    const marks = L.quarters.filter((q) => q.q === 0 || q.q === 2), spans: Span[] = [];
    const startWaxing = A.MoonPhase(new Date(from)) < 180;
    let t = from, waxing = startWaxing;
    for (const m of marks) { if (m.t <= from) continue; if ((o.phase === 'waxing') === waxing) spans.push([t, Math.min(m.t, end)]); t = m.t; waxing = m.q === 0; if (t >= end) break; }
    if (t < end && (o.phase === 'waxing') === waxing) spans.push([t, end]);
    need(spans);
  }
  if (o.notVoid) need(outside(L.voc.map((v) => [v.start, v.end] as Span), from, end));
  if (o.signs.length) {
    const spans: Span[] = [];
    let sign = Math.floor(lonOf('moon', from) / 30), t = from;
    for (const m of L.moonIn) { if (m.t <= from) continue; if (o.signs.includes(sign)) spans.push([t, Math.min(m.t, end)]); t = m.t; sign = m.sign; if (t >= end) break; }
    if (t < end && o.signs.includes(sign)) spans.push([t, end]);
    need(spans);
  }
  if (o.direct.length) need(outside(retroSpans(from, days, o.direct).map((r) => [r.start, r.end] as Span), from, end));
  if (o.noEclipse) need(outside(L.eclipses.map((e) => [e.t - 3 * DAY, e.t + 3 * DAY] as Span), from, end));
  if (o.chrism) need(L.chrism.map((w) => [w.start, w.end] as Span));
  if (o.hour && ctx.place) {
    const sd = sunDays(from - DAY, days + 2, ctx.place.lat, ctx.place.lon), spans: Span[] = [];
    for (const d of sd) if (d) d.hours.forEach((h, i) => { if (h.ruler === o.hour) spans.push([h.t, d.hours[i + 1]?.t ?? d.next]); });
    need(spans.sort((x, y) => x[0] - y[0]));
  }
  if (o.waking) {
    const spans: Span[] = [];
    for (let d = -1; d <= days + 1; d++) { const day = new Date(from); day.setDate(day.getDate() + d); day.setHours(0, 0, 0, 0); const t = day.getTime(); spans.push([t + o.waking[0] * 60000, t + o.waking[1] * 60000]); }
    need(spans);
  }
  if (o.noHard && ctx.points) {
    const hard = transitSpans(ctx.points, from, days, ['mars', 'saturn', 'uranus', 'neptune', 'pluto']).filter((s) => s.angle === 90 || s.angle === 180 || s.angle === 0);
    need(outside(hard.map((s) => [s.start, s.end] as Span), from, end));
  }
  return ok.filter(([s, e]) => e - s >= o.minMinutes * 60000).slice(0, 40).map(([start, e]) => ({ start, end: e }));
}
