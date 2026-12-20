// The calendar at a glance, for Home and the Today sheet: the next seven days with the Moon and your own events on
// each, and a short list of what is coming (your events, your next Chrism window, the next New and Full Moon). Every
// day and row opens the full Calendar there. On Home it opens with a countdown to your next Chrism window.
import { MoonPhase } from 'astronomy-engine';
import { geo, moonInfo } from '../ephemeris';
import { signOf } from '../correspondences';
import { call } from '../rpc';
import { hc } from '../fmt';
import { allOccurrences, catOf, allCats, keyOf, shiftDay, noon, startOfDay, EMPTY_LUNAR, type LunarIndex, type Occurrence } from './model';
import { buildChart, loadStore } from '../natal';
import { loadProfile } from '../profile';

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
const clock = (ms: number) => new Date(ms).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit', ...hc() });
// the Moon's moments are looked up a month ahead, so the next Chrism window is always among them
const DAYS = 7, AHEAD = 21, LOOK = 30;
/** A small Moon at its phase: the lit part as one path. */
function moon(angle: number): string {
  const r = 20, waxing = angle < 180, f = Math.cos((angle * Math.PI) / 180), rx = Math.abs(f) * r;
  const d = `M22 2 A${r} ${r} 0 0 ${waxing ? 1 : 0} 22 42 A${rx.toFixed(2)} ${r} 0 0 ${f > 0 ? (waxing ? 0 : 1) : (waxing ? 1 : 0)} 22 2Z`;
  return `<svg class="gl-moon" viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="22" r="${r}" class="dk"/><path d="${d}" class="lt"/></svg>`;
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

let cache: { key: string; idx: LunarIndex } | null = null;
let pending = '';
let waiting: (() => void)[] = [];
/** The Moon's moments from a day on (today unless given): kept for that day, looked up again when the chart changes.
 *  Null while they are being looked up; `onReady` is called once they are here. */
export function glanceLunar(onReady: () => void, day = new Date()): LunarIndex | null {
  const me = myNatal(), from = keyOf(day), key = `${from}|${me ? me.sun.toFixed(2) : ''}`;
  if (cache?.key === key) return cache.idx;
  if (pending === key) { waiting.push(onReady); return null; }
  pending = key; waiting = [onReady];
  call('lunar', startOfDay(from).getTime() - 864e5, LOOK + 2, me ? { sun: me.sun, moon: me.moon } : null, false)
    .then((l) => ({ quarters: l.quarters, moonIn: l.moonIn, chrism: l.chrism, returns: l.returns }))
    .catch(() => EMPTY_LUNAR)
    .then((idx) => { if (pending !== key) return; cache = { key, idx }; pending = ''; const w = waiting; waiting = []; w.forEach((f) => f()); });
  return null;
}
export function resetGlance() { cache = null; pending = ''; waiting = []; }

/** The Moon's phase at a moment, and its name when it is within about half a day of New, a quarter or Full. */
function phaseOf(d: Date): { angle: number; name: string } {
  const angle = MoonPhase(d), exact = [0, 90, 180, 270].findIndex((a) => Math.abs(((angle - a + 540) % 360) - 180) < 6);
  const names = ['New Moon', 'Waxing Crescent', 'First Quarter', 'Waxing Gibbous', 'Full Moon', 'Waning Gibbous', 'Last Quarter', 'Waning Crescent'];
  return { angle, name: exact >= 0 ? names[exact * 2] : names[Math.floor(angle / 90) * 2 + 1] };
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

interface Row { t: number; date: string; when: string; html: string; chrism?: boolean }
const dayName = (key: string) => `${noon(key).toLocaleDateString(undefined, { weekday: 'short' })} ${noon(key).getDate()}`;

function rows(now: Date, occ: Occurrence[], idx: LunarIndex | null): Row[] {
  const today = keyOf(now), cats = allCats(), out: Row[] = [];
  const label = (key: string) => key === today ? 'Today' : key === shiftDay(today, 1) ? 'Tomorrow' : dayName(key);
  // your own events still to come (an all-day one counts all day)
  for (const o of occ) {
    if (o.stop <= now.getTime()) continue;
    const date = o.date < today ? today : o.date;
    out.push({ t: Math.max(o.start, now.getTime() - 1), date, when: `${label(date)}${o.allDay ? '' : ` · ${clock(o.start)}`}`,
      html: `<span class="gl-dot" style="background:${catOf(o.ev.cat, cats).color}"></span><span class="gl-t">${esc(o.ev.text)}</span>` });
  }
  // the next Chrism window, or the one you are in
  const me = myNatal();
  const w = me && idx?.chrism.find((x) => x.end > now.getTime());
  if (me && w && w.start < startOfDay(shiftDay(today, AHEAD + 1)).getTime()) {
    const sign = signOf(me.sun), inNow = w.start <= now.getTime(), date = inNow ? today : keyOf(new Date(w.start));
    const until = `${dayName(keyOf(new Date(w.end)))}, ${clock(w.end)}`;
    out.push({ chrism: true, t: inNow ? now.getTime() - 2 : w.start, date, when: inNow ? 'Now' : `${label(date)} · ${clock(w.start)}`,
      html: `<span class="gl-g gl-chr" aria-hidden="true">${sign.glyph}</span><span class="gl-t">${inNow ? `Your Chrism window, until ${esc(until)}` : 'Your Chrism window begins'}<small>The Moon in ${sign.name}, your Sun sign</small></span>` });
  }
  // the next New and Full Moon
  const m = moonInfo(now);
  for (const [t, name, glyph] of [[m.nextNew, 'New Moon', '●'], [m.nextFull, 'Full Moon', '○']] as [Date | null, string, string][]) {
    if (!t) continue;
    const key = keyOf(t), sign = signOf(geo('moon', t).lon);
    out.push({ t: t.getTime(), date: key, when: `${label(key)} · ${clock(t.getTime())}`, html: `<span class="gl-g" aria-hidden="true">${glyph}</span><span class="gl-t">${name} in ${sign.name}</span>` });
  }
  return out.sort((a, b) => a.t - b.t);
}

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
  // a day by name: today, tomorrow, a weekday this week, or a date further off
  const day = (ms: number) => {
    const key = keyOf(new Date(ms)), n = Math.round((noon(key).getTime() - noon(today).getTime()) / 864e5), d = new Date(ms);
    return n === 0 ? 'today' : n === 1 ? 'tomorrow' : n < 7 ? d.toLocaleDateString(undefined, { weekday: 'long' }) : d.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' });
  };
  const at = (ms: number) => `${day(ms)} at ${clock(ms)}`;
  if (w.start <= t) {
    const h = Math.max(1, Math.round((w.end - t) / 36e5));
    const left = h < 48 ? `${h} hour${h === 1 ? '' : 's'} left` : `${Math.round(h / 12) / 2} days left`;
    const pass = w.exact && w.exact > t ? ` It passes over your Sun ${at(w.exact)}.` : '';
    return card(' on', ` data-gl="lunar/${today}"`, sign.glyph, (t - w.start) / (w.end - w.start), 'Your Chrism window', `Now <i>· ${left}</i>`,
      esc(`The Moon is in ${sign.name}, your Sun sign, until ${at(w.end)}.${pass}`));
  }
  const key = keyOf(new Date(w.start)), n = Math.round((noon(key).getTime() - noon(today).getTime()) / 864e5);
  // the ring: how far the Moon has come since it last left your sign
  const gone = ((geo('moon', now).lon - (Math.floor(me.sun / 30) * 30 + 30)) % 360 + 360) % 360;
  return card('', ` data-gl="lunar/${key}"`, sign.glyph, gone / 330, 'Next Chrism window', n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : `In ${n} days`,
    esc(`The Moon enters ${sign.name}, your Sun sign, ${at(w.start)}, and stays until ${at(w.end)}.`));
}

/** The glance itself. `idx` is null while the Moon's moments are still being looked up. With `countdown`, it opens
 *  with the Chrism countdown, which then stands in for the window's row in the list. */
export function glanceHtml(now: Date, idx: LunarIndex | null, opts: { max?: number; days?: boolean; countdown?: boolean } = {}): string {
  const today = keyOf(now), last = shiftDay(today, AHEAD);
  const occ = allOccurrences(today, last, idx ?? EMPTY_LUNAR);
  const strip = opts.days === false ? '' : `<ol class="gl-days">${Array.from({ length: DAYS }, (_, i) => {
    const key = shiftDay(today, i), d = noon(key), lun = idx?.quarters.find((x) => (x.q === 0 || x.q === 2) && keyOf(new Date(x.t)) === key)
      , mo = lun ? { angle: lun.q * 90, name: lun.q ? 'Full Moon' : 'New Moon' } : phaseOf(d), mine = occ.filter((o) => o.date <= key && o.last >= key);
    const chr = chrismMark(key, idx), q = mo.name === 'New Moon' || mo.name === 'Full Moon' ? ` gl-q` : '';
    const dots = mine.slice(0, 3).map((o) => `<i style="background:${catOf(o.ev.cat).color}"></i>`).join('') + (mine.length > 3 ? '<i class="more"></i>' : '');
    const title = `${d.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}: ${mo.name}${mine.length ? `, ${mine.length} event${mine.length === 1 ? '' : 's'}` : ''}${chr === 'chr' ? ', your Chrism window' : chr === 'chr-pre' ? ', the day before your Chrism window' : chr === 'chr-post' ? ', the day after your Chrism window' : ''}`;
    return `<li><button class="gl-d${i === 0 ? ' now' : ''}${chr ? ` ${chr}` : ''}${q}" data-gl="day/${key}" aria-label="${esc(title)}" title="${esc(title)}">
      <small>${i === 0 ? 'Today' : d.toLocaleDateString(undefined, { weekday: 'short' })}</small><b>${d.getDate()}</b>${moon(mo.angle)}<span class="gl-dots">${dots}</span></button></li>`;
  }).join('')}</ol>`;
  // the list runs in time order, but your Chrism window always has a place in it
  const all = rows(now, occ, idx).filter((r) => !(opts.countdown && r.chrism)), max = opts.max ?? 5, chr = all.find((r) => r.chrism);
  const list = all.slice(0, max);
  if (chr && !list.includes(chr)) list.splice(max - 1, 1, chr);
  const items = list.map((r) => `<li><button data-gl="day/${r.date}"><span class="gl-when">${esc(r.when)}</span>${r.html}</button></li>`).join('');
  return `${opts.countdown ? chrismCountdown(now, idx) : ''}${strip}<ul class="gl-next">${items || '<li class="gl-quiet">Nothing of yours in the next three weeks.</li>'}</ul>`;
}

/** What a `data-gl` button asks for: a calendar address ("day/2026-12-21", "month/…") or "add/2026-12-21". */
export function glanceAction(t: HTMLElement): { open?: string; add?: string } | null {
  const v = t.closest<HTMLElement>('[data-gl]')?.dataset.gl; if (!v) return null;
  return v.startsWith('add/') ? { add: v.slice(4) } : { open: v };
}
