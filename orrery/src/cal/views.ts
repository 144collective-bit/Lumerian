// The calendar's views, each drawn as HTML from the same items: Month, Week, Year, Lunar, My chart and Agenda; and the
// day panel and item sheet they open into. Nothing here holds state: page.ts keeps it and redraws.
import * as A from 'astronomy-engine';
import { BODIES, SIGNS, ELEMENT_GLYPH } from '../correspondences';
import { ASPECT_TYPES, type BodyId } from '../ephemeris';
import { transitReading } from '../lore';
import { moonSvg } from '../poster';
import { clock, hc, ui } from '../fmt';
import { away, hits, isSearch } from './search';
import { LAYERS, byDay, isMajor, layerOf, symbolsOf, type CalItem, type RangeData, type Layer, type ViewId, type Natal } from './data';
import { keyOf, noon, shiftDay, startOfDay, daysBetween, getEvent, repeatLabel } from './model';
import { loadJournal } from '../sheets';
import type { TransitSpan } from './astro';

export const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
export { clock };
const dayLong = (k: string) => noon(k).toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const dayShort = (k: string) => noon(k).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' });
const dateTime = (t: number) => new Date(t).toLocaleString(undefined, { weekday: 'short', day: 'numeric', month: 'short', hour: ui.h24 ? '2-digit' : 'numeric', minute: '2-digit', ...hc() });
const WEEKDAYS = (() => { const f = new Intl.DateTimeFormat(undefined, { weekday: 'short' }); return [...Array(7)].map((_, i) => f.format(new Date(2024, 0, 1 + i))); })(); // Monday first
const MONTHS = (() => { const f = new Intl.DateTimeFormat(undefined, { month: 'long' }); return [...Array(12)].map((_, i) => f.format(new Date(2024, i, 1))); })();
const label = (id: string) => (id === 'asc' ? 'Ascendant' : id === 'mc' ? 'Midheaven' : BODIES[id as BodyId]?.name ?? id);
const glyphOf = (id: string) => (id === 'asc' ? 'AC' : id === 'mc' ? 'MC' : BODIES[id as BodyId]?.glyph ?? '');

/** A small Moon at a phase angle (0 New, 180 Full), drawn without ids so it can be repeated on a page. */
/** A time as short as it can be for a month cell: "6:09" and "18:30" on a 24-hour clock, "6:09a" and "6:30p" on a 12-hour one. */
export function short(ms: number): string {
  const d = new Date(ms), h = d.getHours(), m = String(d.getMinutes()).padStart(2, '0');
  return ui.h24 ? `${h}:${m}` : `${h % 12 || 12}:${m}${h < 12 ? 'a' : 'p'}`;
}
/** A void-of-course stretch as it touches one day: "void from 9:06 PM", "void until 3:08 AM", "void 7:12–9:40 PM" or "void all day". */
function vocText(v: { start: number; end: number }, k: string): string {
  const s = keyOf(new Date(v.start)) === k, e = keyOf(new Date(v.end)) === k;
  return s && e ? `void ${clock(v.start)}–${clock(v.end)}` : s ? `void from ${clock(v.start)}` : e ? `void until ${clock(v.end)}` : 'void all day';
}
export function miniMoon(angle: number, size = 14): string {
  const r = 10, a = ((angle % 360) + 360) % 360, rx = Math.abs(Math.cos((a * Math.PI) / 180)) * r, waxing = a < 180;
  const outer = waxing ? 1 : 0, term = waxing ? (a < 90 ? 0 : 1) : (a > 270 ? 1 : 0);
  const lit = a < 1 || a > 359 ? '' : `<path d="M12 2 A${r} ${r} 0 0 ${outer} 12 22 A${rx.toFixed(2)} ${r} 0 0 ${term} 12 2Z" class="mm-lit"/>`;
  return `<svg class="mm" viewBox="0 0 24 24" width="${size}" height="${size}" aria-hidden="true"><circle cx="12" cy="12" r="${r}" class="mm-dark"/>${a > 179 && a < 181 ? '<circle cx="12" cy="12" r="10" class="mm-lit"/>' : lit}</svg>`;
}

// ---------- ranges ----------
export const mondayOf = (k: string) => { const d = noon(k); return shiftDay(k, -((d.getDay() + 6) % 7)); };
const monthStart = (k: string) => `${k.slice(0, 7)}-01`;
const monthEnd = (k: string) => { const d = noon(monthStart(k)); return keyOf(new Date(d.getFullYear(), d.getMonth() + 1, 0, 12)); };

/** The lunation a day falls in: from the New Moon on or before it to the next. */
export function lunationOf(k: string): { from: string; to: string; start: number; end: number } {
  const t = noon(k).getTime();
  const prev = A.SearchMoonPhase(0, new Date(t - 31 * 864e5), 32);
  let start = prev ? prev.date.getTime() : t - 15 * 864e5;
  // the last New Moon at or before the day
  for (let g = 0; g < 3; g++) { const n = A.SearchMoonPhase(0, new Date(start + 864e5), 32); if (n && n.date.getTime() <= startOfDay(shiftDay(k, 1)).getTime() - 1) start = n.date.getTime(); else break; }
  const next = A.SearchMoonPhase(0, new Date(start + 864e5), 32)!.date.getTime();
  return { from: keyOf(new Date(start)), to: keyOf(new Date(next)), start, end: next };
}

/** The days a view covers, for an anchor day. */
export function rangeOf(view: ViewId, k: string, chartSpan = 90, agendaDays = 60): [string, string] {
  if (view === 'month') { const a = mondayOf(monthStart(k)); const b = shiftDay(mondayOf(monthEnd(k)), 6); return [a, b]; }
  if (view === 'week') { const a = mondayOf(k); return [a, shiftDay(a, 6)]; }
  if (view === 'day') return [k, k];
  if (view === 'year') return [`${k.slice(0, 4)}-01-01`, `${k.slice(0, 4)}-12-31`];
  if (view === 'lunar') { const l = lunationOf(k); return [l.from, l.to]; }
  if (view === 'chart') return [k, shiftDay(k, chartSpan - 1)];
  return [k, shiftDay(k, agendaDays - 1)];
}
/** The anchor a step forward or back leads to. */
export function stepOf(view: ViewId, k: string, dir: number, chartSpan = 90): string {
  if (view === 'month') { const d = noon(monthStart(k)); return keyOf(new Date(d.getFullYear(), d.getMonth() + dir, 1, 12)); }
  if (view === 'week') return shiftDay(k, 7 * dir);
  if (view === 'day') return shiftDay(k, dir);
  if (view === 'year') return `${Number(k.slice(0, 4)) + dir}-${k.slice(5)}`.replace(/-02-29$/, '-02-28');
  if (view === 'lunar') { const l = lunationOf(k); return dir > 0 ? shiftDay(l.to, 1) : shiftDay(l.from, -1); }
  if (view === 'chart') return shiftDay(k, dir * chartSpan);
  return shiftDay(k, dir * 30);
}
export function titleOf(view: ViewId, k: string): string {
  if (view === 'month') return noon(k).toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
  if (view === 'week') { const [a, b] = rangeOf('week', k); return `${noon(a).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })} – ${noon(b).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })}`; }
  if (view === 'day') return noon(k).toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'short', year: 'numeric' });
  if (view === 'year') return k.slice(0, 4);
  if (view === 'lunar') { const l = lunationOf(k); return `${noon(l.from).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })} – ${noon(l.to).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })}`; }
  return `From ${noon(k).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })}`;
}

// ---------- shared pieces ----------
const CARRY_HINT = '<span class="touch">Hold one of your events to move it.</span><span class="mouse">Drag one of your events to move it.</span>';
export interface ViewCtx {
  view: ViewId; anchor: string; from: string; to: string; today: string; selected: string;
  items: CalItem[]; data: RangeData | null; layers: Record<Layer, boolean>; natal: Natal | null; narrow: boolean;
  query: string; chartSpan: number; hasPlace: boolean;
  /** the month: every sky event, not only the major ones */
  all?: boolean;
  /** the Agenda's search: the days asked for, what is found in them so far, and how much of them has been gone through */
  seek?: { from: string; to: string; items: CalItem[]; done: number; of: number; off: boolean };
}
const shown = (c: ViewCtx) => c.items.filter((it) => c.layers[it.layer]);
const timeOf = (it: CalItem) => (it.allDay ? (it.date === it.last ? 'All day' : `${dayShort(it.date)} – ${dayShort(it.last)}`) : it.end > it.start ? `${clock(it.start)}–${clock(it.end)}` : clock(it.start));
const g = (it: CalItem) => `<span class="ev-g"${it.color ? ` style="color:${it.color}"` : ''}>${esc(it.glyph)}</span>`;

/** A row for an item in a list: its glyph, title and line beneath, and its time. */
export function itemRow(it: CalItem, day?: string): string {
  const t = it.allDay ? (it.date === it.last ? '' : day && day !== it.date ? 'cont.' : `${Math.max(1, daysBetween(it.date, it.last) + 1)} days`) : it.end > it.start && !it.band ? `${clock(it.start)}–${clock(it.end)}` : clock(it.start);
  return `<li><button class="ci" data-item="${esc(it.id)}" data-layer="${it.layer}"><span class="ci-g"${it.color ? ` style="--c:${it.color}"` : ''}>${esc(it.glyph)}</span><span class="ev-t">${esc(it.title)}${it.sub ? `<small>${esc(it.sub)}</small>` : ''}</span><span class="p">${t}</span></button></li>`;
}

/** The panel for one day: its symbols, the Moon, and everything on it. */
export function dayPanel(c: ViewCtx, k: string, items: CalItem[]): string {
  const s = symbolsOf(k), d = c.data, idx = d ? daysBetween(keyOf(new Date(d.from)), k) : -1, m = d && idx >= 0 ? d.lunar.days[idx] : null;
  const voc = d ? d.lunar.voc.filter((v) => keyOf(new Date(v.start)) <= k && keyOf(new Date(v.end - 1)) >= k) : [];
  const list = items.filter((it) => c.layers[it.layer] && !(it.layer === 'moon' && (it.id.startsWith('voc:') || it.id.startsWith('mi:'))));
  const moonLine = m ? `${miniMoon(m.angle, 16)} ${Math.round(m.illum * 100)}% lit · Moon in ${SIGNS[m.sign].name}${voc.map((v) => ` · <span class="voc">${vocText(v, k)}</span>`).join('')}` : '';
  return `<div class="dp-head"><h3>${esc(dayLong(k))}${k === c.today ? ' <b class="tag">Today</b>' : ''}</h3><p class="dp-moon">${moonLine}</p></div>
    <div class="dp-sym" aria-label="Symbols of the day">
      <button data-card="${s.card.slug}" title="Card of the day"><img src="tarot/${s.card.slug}.webp" alt="" loading="lazy"><span><small>Card of the day</small>${esc(s.card.title)}</span></button>
      <button data-card="${s.decan.card.slug}" title="The decan the Sun is in"><img src="tarot/${s.decan.card.slug}.webp" alt="" loading="lazy"><span><small>Sun’s decan</small>${esc(s.decan.card.title)}</span></button>
      <a href="kabbalah.html#${s.path.id}" title="The path of the Moon's sign"><b class="he" aria-hidden="true">${s.path.he}</b><span><small>Path of the day</small>${esc(s.path.letter)} · ${esc(s.path.trump)}</span></a>
      <a href="#p=alchemy&g=elements/${s.element.toLowerCase()}" title="The Moon's element"><b class="el" aria-hidden="true">${ELEMENT_GLYPH[s.element as keyof typeof ELEMENT_GLYPH]}</b><span><small>Element of the day</small>${s.element}</span></a>
    </div>
    <ul class="rows cal-rows">${list.length ? list.map((it) => itemRow(it, k)).join('') : `<li class="legend">${c.data ? 'Nothing on the layers shown.' : 'Calculating…'}</li>`}</ul>
    <div class="btn-row"><button class="primary" data-new="${k}">Add an event</button>${c.view === 'day' ? '' : `<button data-hours="${k}">Hour by hour</button>`}<button data-open-day="${k}">Day page</button><button data-orrery="${k}">See in the orrery</button></div>`;
}

/** How a day stands to the Chrism window: in it ('chr'), the day before ('chr-pre') or the day after ('chr-post'). */
const chrClass = (l: CalItem[]) => (l.some((it) => it.id.startsWith('chrism:')) ? 'chr' : l.some((it) => it.id.startsWith('chrismpre:')) ? 'chr-pre' : l.some((it) => it.id.startsWith('chrismpost:')) ? 'chr-post' : '');

// ---------- month ----------
/** The slow planets are retrograde for months on end: their spans sit in the day panel and the year's ribbons, not across every week. */
const SLOW_RX = /^retro:(jupiter|saturn|uranus|neptune|pluto|chiron):/;
function bandLanes(week: string[], items: CalItem[]): (CalItem | null)[][] {
  const bands = items.filter((it) => it.band && !SLOW_RX.test(it.id) && it.last >= week[0] && it.date <= week[6])
    .sort((a, b) => b.weight - a.weight || a.date.localeCompare(b.date) || daysBetween(b.date, b.last) - daysBetween(a.date, a.last));
  const lanes: (CalItem | null)[][] = [];
  for (const b of bands) {
    let lane = lanes.find((l) => week.every((k, i) => !(k >= b.date && k <= b.last) || !l[i]));
    if (!lane) { if (lanes.length >= 3) continue; lane = Array(7).fill(null); lanes.push(lane); }
    week.forEach((k, i) => { if (k >= b.date && k <= b.last) lane![i] = b; });
  }
  return lanes;
}
export function monthView(c: ViewCtx): string {
  const every = shown(c), items = c.all ? every : every.filter(isMajor), map = byDay(items), month = c.anchor.slice(0, 7), d = c.data;
  // the Moon changing sign or void of course is never written in the grid, and the slow retrogrades have no band there
  const drawn = (it: CalItem) => !it.id.startsWith('voc:') && !it.id.startsWith('mi:') && !SLOW_RX.test(it.id);
  const quieter = every.filter((it) => !isMajor(it) && drawn(it)).length;
  const bar = c.layers.sky || c.layers.moon || c.layers.transits ? `<div class="cm-bar"><span>${c.all ? 'Every sky event' : `Major sky events${quieter ? ` <small>· ${quieter} smaller hidden</small>` : ''}`}</span><button type="button" role="switch" aria-checked="${!!c.all}" data-month-all><i aria-hidden="true"></i>Show all</button></div>` : '';
  const weeks: string[][] = [];
  for (let k = c.from; k <= c.to; k = shiftDay(k, 7)) weeks.push([...Array(7)].map((_, i) => shiftDay(k, i)));
  const moonAt = (k: string) => { if (!d) return null; const i = daysBetween(keyOf(new Date(d.from)), k); return d.lunar.days[i] ?? null; };
  const quarterOn = new Map<string, number>(); for (const q of d?.lunar.quarters ?? []) quarterOn.set(keyOf(new Date(q.t)), q.q);
  const eclOn = new Set((d?.lunar.eclipses ?? []).map((e) => keyOf(new Date(e.t))));
  const rows = weeks.map((week) => {
    const lanes = bandLanes(week, items);
    return `<div class="cm-week" role="row">${week.map((k, i) => {
      const list = (map.get(k) ?? []).filter((it) => !it.band && !(it.layer === 'moon' && (it.id.startsWith('voc:') || it.id.startsWith('mi:'))));
      const top = [...list].sort((a, b) => Number(b.layer === 'mine') - Number(a.layer === 'mine') || b.weight - a.weight || a.start - b.start).slice(0, c.narrow ? 0 : 3).sort((a, b) => Number(b.layer === 'mine') - Number(a.layer === 'mine') || Number(b.allDay) - Number(a.allDay) || a.start - b.start);
      const more = list.length - top.length, m = moonAt(k), q = quarterOn.get(k);
      const stripes = lanes.map((l) => { const b = l[i]; if (!b) return '<i class="cb none"></i>'; const s = b.date === k || i === 0, e = b.last === k || i === 6; return `<i class="cb${s ? ' s' : ''}${e ? ' e' : ''} L-${b.layer}" style="--c:${b.color ?? 'var(--gold)'}" title="${esc(b.title)}"${b.layer === 'mine' ? ` data-carry="${esc(b.id)}"` : ''}>${s && !c.narrow ? esc(b.title) : ''}</i>`; }).join('');
      const dots = c.narrow ? [...new Set(list.map((it) => it.layer))].slice(0, 4).map((l) => `<em class="dl L-${l}"></em>`).join('') : '';
      const cls = ['cm-day', k.slice(0, 7) !== month ? 'out' : '', k === c.today ? 'today' : '', k === c.selected ? 'sel' : '', eclOn.has(k) ? 'ecl' : '', chrClass(map.get(k) ?? [])].filter(Boolean).join(' ');
      const n = list.length + lanes.filter((l) => l[i]).length;
      return `<div class="${cls}" role="gridcell" data-day="${k}" tabindex="${k === c.selected ? 0 : -1}" aria-selected="${k === c.selected}" aria-label="${esc(dayLong(k))}${n ? `, ${n} item${n > 1 ? 's' : ''}` : ''}">
        <div class="cm-top"><span class="cm-n">${Number(k.slice(8))}</span>${q !== undefined ? `<span class="cm-q" title="${['New Moon', 'First Quarter', 'Full Moon', 'Last Quarter'][q]}">${miniMoon(q * 90, 13)}</span>` : m && !c.narrow ? `<span class="cm-m">${miniMoon(m.angle, 11)}</span>` : ''}</div>
        <div class="cm-bands">${stripes}</div>
        ${top.map((it) => `<button class="cm-it L-${it.layer}" data-item="${esc(it.id)}" style="--c:${it.color ?? 'var(--dim)'}" tabindex="-1" title="${esc(it.title)}${it.allDay ? '' : ` · ${clock(it.start)}`}"><span class="ci-g">${esc(it.glyph.split(' ')[0])}</span>${it.allDay || it.layer !== 'mine' ? '' : `<span class="cm-t">${short(it.start)}</span>`}<span class="cm-x">${esc(it.title)}</span></button>`).join('')}
        ${more > 0 ? `<span class="cm-more">${c.narrow ? '' : `+${more} more`}</span>` : ''}<i class="dots">${dots}</i></div>`;
    }).join('')}</div>`;
  }).join('');
  const sel = every.filter((it) => it.date <= c.selected && it.last >= c.selected); // the day's own list keeps everything
  return `<div class="cm-wrap">${bar}<div class="cm${c.all ? '' : ' calm'}" role="grid" aria-label="${esc(titleOf('month', c.anchor))}" aria-readonly="true">
      <div class="cm-head" role="row">${WEEKDAYS.map((w) => `<span role="columnheader">${esc(w)}</span>`).join('')}</div>${rows}</div>
    <p class="cal-hint">${c.narrow ? 'Tap a day to open it.' : 'Click a day to open it · Arrow keys move between days · Enter opens the day page · N adds an event.'} ${CARRY_HINT}</p></div>
    <section class="dp" aria-live="polite">${dayPanel(c, c.selected, sel)}</section>`;
}

// ---------- week ----------
export function weekView(c: ViewCtx): string {
  const items = shown(c), days = [...Array(7)].map((_, i) => shiftDay(c.from, i)), d = c.data, H = 44;
  const startMs = (k: string) => startOfDay(k).getTime(), pos = (k: string, t: number) => ((t - startMs(k)) / 36e5) * H;
  const lanes = bandLanes(days, items);
  const allDay = items.filter((it) => it.allDay && !it.band);
  const head = days.map((k, i) => {
    const sd = d?.sun?.[daysBetween(keyOf(new Date(d.from)), k)] ?? null, m = d?.lunar.days[daysBetween(keyOf(new Date(d.from)), k)];
    return `<button class="cw-h${k === c.today ? ' today' : ''}${k === c.selected ? ' sel' : ''}" data-day="${k}" style="grid-column:${i + 2}"><span>${esc(WEEKDAYS[i])}</span><b>${Number(k.slice(8))}</b><small>${m ? miniMoon(m.angle, 12) : ''}${sd ? `<span class="rul" title="Day of ${BODIES[sd.ruler].name}">${BODIES[sd.ruler].glyph}</span>` : ''}</small></button>`;
  }).join('');
  const bands = lanes.map((l, li) => l.map((b, i) => { if (!b || (i > 0 && l[i - 1] === b)) return ''; let n = 1; while (i + n < 7 && l[i + n] === b) n++; return `<button class="cw-band L-${b.layer}" data-item="${esc(b.id)}" style="grid-column:${i + 2} / span ${n};grid-row:${li + 1};--c:${b.color ?? 'var(--gold)'}">${esc(b.glyph)} ${esc(b.title)}</button>`; }).join('')).join('');
  const singles = days.map((k, i) => { const l = allDay.filter((it) => it.date <= k && it.last >= k); return l.length ? `<div class="cw-ad" style="grid-column:${i + 2};grid-row:${lanes.length + 1}">${l.map((it) => `<button class="cw-chip L-${it.layer}" data-item="${esc(it.id)}" style="--c:${it.color ?? 'var(--dim)'}">${esc(it.glyph.split(' ')[0])} ${esc(it.title)}</button>`).join('')}</div>` : ''; }).join('');
  const cols = days.map((k) => {
    const s = startMs(k), e = startMs(shiftDay(k, 1)), on = items.filter((it) => !it.allDay && it.end >= s && it.start < e);
    const sd = d?.sun?.[daysBetween(keyOf(new Date(d.from)), k)] ?? null;
    const night = sd ? `<i class="cw-night" style="top:0;height:${pos(k, sd.rise)}px"></i><i class="cw-night" style="top:${pos(k, sd.set)}px;height:${Math.max(0, 24 * H - pos(k, sd.set))}px"></i>` : '';
    const hours = sd && c.layers.moon ? sd.hours.filter((h) => h.t >= s && h.t < e).map((h) => `<i class="cw-ph" style="top:${pos(k, h.t)}px" title="Hour of ${BODIES[h.ruler].name} from ${clock(h.t)}">${BODIES[h.ruler].glyph}</i>`).join('') : '';
    const voc = on.filter((it) => it.id.startsWith('voc:')).map((it) => `<button class="cw-voc" data-item="${esc(it.id)}" style="top:${pos(k, Math.max(s, it.start))}px;height:${Math.max(6, pos(k, Math.min(e, it.end)) - pos(k, Math.max(s, it.start)))}px" title="${esc(it.title)} ${timeOf(it)}"><span>v/c</span></button>`).join('');
    const timed = on.filter((it) => !it.id.startsWith('voc:') && it.end > it.start), points = on.filter((it) => it.end <= it.start || it.start === it.end);
    // timed events side by side where they overlap
    const lane: number[] = [], ends: number[] = [];
    timed.sort((a, b) => a.start - b.start).forEach((it, i) => { let l = ends.findIndex((x) => x <= it.start); if (l < 0) { l = ends.length; ends.push(0); } ends[l] = it.end; lane[i] = l; });
    const w = Math.max(1, ends.length);
    const blocks = timed.map((it, i) => { const top = pos(k, Math.max(s, it.start)), h = Math.max(20, pos(k, Math.min(e, it.end)) - top); return `<button class="cw-ev L-${it.layer}" data-item="${esc(it.id)}" style="top:${top}px;height:${h}px;left:calc(${(lane[i] / w) * 100}% + 14px);width:calc(${100 / w}% - 16px);--c:${it.color ?? 'var(--gold)'}"><b>${esc(it.title)}</b><small>${timeOf(it)}</small></button>`; }).join('');
    const pins = points.filter((it) => !it.id.startsWith('mi:')).map((it) => `<button class="cw-pin L-${it.layer}" data-item="${esc(it.id)}" style="top:${pos(k, it.start)}px;--c:${it.color ?? 'var(--gold)'}" title="${esc(it.title)} · ${clock(it.start)}"><span>${esc(it.glyph)}</span><em>${esc(it.title)}</em></button>`).join('');
    const ingress = points.filter((it) => it.id.startsWith('mi:')).map((it) => `<i class="cw-mi" style="top:${pos(k, it.start)}px" title="${esc(it.title)} · ${clock(it.start)}">${esc(it.glyph)}</i>`).join('');
    const nowLine = k === c.today ? `<i class="cw-now" style="top:${pos(k, Date.now())}px"></i>` : '';
    return `<div class="cw-col${k === c.today ? ' today' : ''}" data-col="${k}">${night}${hours}${voc}${ingress}${blocks}${pins}${nowLine}</div>`;
  }).join('');
  const gutter = [...Array(24)].map((_, h) => `<span style="top:${h * H}px">${h ? new Date(2024, 0, 1, h).toLocaleTimeString(undefined, { hour: 'numeric', ...hc() }) : ''}</span>`).join('');
  return `<div class="cw" style="--H:${H}px">
    <div class="cw-top"><span></span>${head}</div>
    <div class="cw-all" style="grid-template-rows:repeat(${lanes.length + 1}, auto)"><span class="cw-allk" style="grid-row:1 / span ${lanes.length + 1}">all day</span>${bands}${singles}</div>
    <div class="cw-scroll" data-scroll><div class="cw-grid" style="height:${24 * H}px"><div class="cw-gut">${gutter}</div>${cols}</div></div>
    <p class="cal-hint">${c.hasPlace ? 'Shaded hours are night; the small glyphs mark each planetary hour. ' : 'Set your location in Settings to see sunrise, sunset and the planetary hours. '}Tap a day’s name to open it. ${CARRY_HINT}</p></div>`;
}

// ---------- day ----------
/** What each planet's hour is traditionally used for, and its metal: the hours as the alchemists timed their work by them. */
export const HOUR_USES: Record<string, { use: string; metal: string }> = {
  sun: { use: 'success, health, people in authority', metal: 'gold' },
  moon: { use: 'home, dreams, journeys, the public', metal: 'silver' },
  mercury: { use: 'study, writing, messages, trade', metal: 'quicksilver' },
  venus: { use: 'love, beauty, art, friendship', metal: 'copper' },
  mars: { use: 'courage, exercise, cutting and clearing', metal: 'iron' },
  jupiter: { use: 'growth, generosity, plans, the law', metal: 'tin' },
  saturn: { use: 'endings, discipline, lasting work', metal: 'lead' },
};
/** As many of an hour's uses as fit on one line of the day view, whole. */
export const useBrief = (use: string, max = 25) => use.split(', ').reduce((s, x) => (!s ? x : s.length + 2 + x.length <= max ? `${s}, ${x}` : s), '');
export interface PlanetHour { start: number; end: number; ruler: BodyId; night: boolean }
/** The planetary hours that touch a day, from local midnight to midnight: the end of the night before, then the day's own. */
export function hoursOf(c: ViewCtx, k: string): PlanetHour[] {
  const d = c.data; if (!d?.sun) return [];
  const i = daysBetween(keyOf(new Date(d.from)), k), prev = d.sun[i - 1] ?? null, cur = d.sun[i] ?? null;
  const s = startOfDay(k).getTime(), e = startOfDay(shiftDay(k, 1)).getTime(), out: PlanetHour[] = [];
  for (const sd of [prev, cur]) {
    if (!sd) continue;
    sd.hours.forEach((h, j) => { const end = sd.hours[j + 1]?.t ?? sd.next; if (end > s && h.t < e) out.push({ start: h.t, end, ruler: h.ruler, night: j >= 12 }); });
  }
  return out;
}
export function dayView(c: ViewCtx): string {
  const k = c.anchor, items = shown(c), d = c.data, H = 56;
  const s = startOfDay(k).getTime(), e = startOfDay(shiftDay(k, 1)).getTime(), pos = (t: number) => ((Math.max(s, Math.min(e, t)) - s) / 36e5) * H;
  const idx = d ? daysBetween(keyOf(new Date(d.from)), k) : -1, sd = d?.sun?.[idx] ?? null, m = d && idx >= 0 ? d.lunar.days[idx] : null;
  const onDay = items.filter((it) => it.date <= k && it.last >= k);
  const allDay = onDay.filter((it) => it.allDay && !SLOW_RX.test(it.id));
  const on = items.filter((it) => !it.allDay && it.end >= s && it.start < e);
  const now = Date.now(), hours = c.layers.moon ? hoursOf(c, k) : [];
  const chrism = onDay.find((it) => it.id.startsWith('chrism:'));
  // the strip above: the Moon, the Sun's day, the Chrism
  const strip = [
    m ? `<span>${miniMoon(m.angle, 18)} ${Math.round(m.illum * 100)}% lit · Moon in ${SIGNS[m.sign].name}</span>` : '',
    sd ? `<span>☀︎ up ${clock(sd.rise)} · down ${clock(sd.set)}</span><span>Day of ${BODIES[sd.ruler].glyph} ${BODIES[sd.ruler].name}</span>` : '',
    chrism ? `<button class="chip L-chrism" data-item="${esc(chrism.id)}">✧ In your Chrism window</button>` : '',
  ].filter(Boolean).join('');
  const chips = allDay.map((it) => `<button class="cw-chip L-${it.layer}" data-item="${esc(it.id)}" style="--c:${it.color ?? 'var(--dim)'}">${esc(it.glyph.split(' ')[0])} ${esc(it.title)}${it.date !== it.last ? ` <small>${esc(timeOf(it))}</small>` : ''}</button>`).join('');
  const rail = hours.map((h) => {
    const u = HOUR_USES[h.ruler], live = now >= h.start && now < h.end, top = pos(h.start), ht = pos(h.end) - top;
    return `<div class="cd-h${h.night ? ' night' : ''}${live ? ' now' : ''}" style="top:${top}px;height:${ht}px" title="Hour of ${BODIES[h.ruler].name}, ${clock(h.start)}–${clock(h.end)}: ${u.use}">
      <b>${BODIES[h.ruler].glyph} ${BODIES[h.ruler].name}</b>${ht >= 34 ? `<small>${esc(useBrief(u.use))}</small>` : ''}${ht >= 50 ? `<small class="mt">${clock(h.start)} · ${u.metal}</small>` : ''}</div>`;
  }).join('');
  const night = sd ? `<i class="cw-night" style="top:0;height:${pos(sd.rise)}px"></i><i class="cw-night" style="top:${pos(sd.set)}px;height:${Math.max(0, 24 * H - pos(sd.set))}px"></i>` : '';
  const sunMarks = sd ? ([[sd.rise, 'Sunrise'], [sd.set, 'Sunset']] as [number, string][]).filter(([t]) => t >= s && t < e).map(([t, n]) => `<i class="cd-sun" style="top:${pos(t)}px">${n} ${clock(t)}</i>`).join('') : '';
  const voc = on.filter((it) => it.id.startsWith('voc:')).map((it) => `<button class="cd-voc" data-item="${esc(it.id)}" style="top:${pos(it.start)}px;height:${Math.max(8, pos(it.end) - pos(it.start))}px"><span>Moon void of course · ${esc(timeOf(it))}</span></button>`).join('');
  const timed = on.filter((it) => !it.id.startsWith('voc:') && it.end > it.start), points = on.filter((it) => it.end <= it.start);
  const lane: number[] = [], ends: number[] = [];
  timed.sort((a, b) => a.start - b.start).forEach((it, i) => { let l = ends.findIndex((x) => x <= it.start); if (l < 0) { l = ends.length; ends.push(0); } ends[l] = it.end; lane[i] = l; });
  const w = Math.max(1, ends.length);
  const blocks = timed.map((it, i) => { const top = pos(it.start), h = Math.max(24, pos(it.end) - top); return `<button class="cw-ev cd-ev L-${it.layer}" data-item="${esc(it.id)}" style="top:${top}px;height:${h}px;left:calc(${(lane[i] / w) * 58}% + 16px);width:calc(${58 / w}% - 18px);--c:${it.color ?? 'var(--gold)'}"><b>${esc(it.title)}</b><small>${timeOf(it)}${it.sub ? ` · ${esc(it.sub)}` : ''}</small></button>`; }).join('');
  // moments down the right-hand side, nudged apart so they never sit on one another
  let last = -99;
  const pins = points.filter((it) => !it.id.startsWith('mi:')).sort((a, b) => a.start - b.start).map((it) => { const top = Math.max(pos(it.start), last + 24); last = top;
    return `<button class="cd-pin${timed.length ? '' : ' cd-roomy'} L-${it.layer}" data-item="${esc(it.id)}" style="top:${top}px;--c:${it.color ?? 'var(--gold)'}"><span class="ci-g">${esc(it.glyph)}</span><em>${esc(it.title)}</em><time>${clock(it.start)}</time></button>`; }).join('');
  const ingress = points.filter((it) => it.id.startsWith('mi:')).map((it) => `<i class="cw-mi cd-mi" style="top:${pos(it.start)}px">${esc(it.glyph)} ${esc(it.title)} · ${clock(it.start)}</i>`).join('');
  const nowLine = k === c.today ? `<i class="cw-now" style="top:${pos(now)}px"></i>` : '';
  const gutter = [...Array(24)].map((_, h) => `<span style="top:${h * H}px">${h ? new Date(2024, 0, 1, h).toLocaleTimeString(undefined, { hour: 'numeric', ...hc() }) : ''}</span>`).join('');
  const text = (loadJournal()[k] ?? '').trim();
  const journal = `<section class="cd-jn"><h4>Journal</h4>${text ? `<p>${esc(text.length > 280 ? text.slice(0, 280).trimEnd() + '…' : text)}</p>` : '<p class="legend">Nothing written for this day yet.</p>'}<button class="link" data-open-day="${k}">${text ? 'Read and write on the day page ›' : 'Write on the day page ›'}</button></section>`;
  return `<div class="cd">
    <div class="cd-main">
      <div class="cd-strip">${strip}</div>
      ${chips ? `<div class="cd-all"><span class="cw-allk">all day</span><div>${chips}</div></div>` : ''}
      <div class="cw-scroll cd-scroll" data-scroll><div class="cd-grid" style="--H:${H}px;height:${24 * H}px">
        <div class="cw-gut">${gutter}</div>
        ${c.hasPlace && hours.length ? `<div class="cd-rail" aria-label="Planetary hours">${rail}</div>` : ''}
        <div class="cw-col cd-col${k === c.today ? ' today' : ''}" data-col="${k}">${night}${sunMarks}${voc}${ingress}${blocks}${pins}${nowLine}</div>
      </div></div>
      <p class="cal-hint">${c.hasPlace ? `Each band on the left is a planetary hour, sunrise to sunrise; the shaded hours are night. <a href="#p=alchemy&g=lessons/hours">About the planetary hours ›</a> ` : 'Set your location in Settings to see sunrise, sunset and the planetary hours. '}Tap an empty hour to add an event there. ${CARRY_HINT}</p>
    </div>
    <aside class="dp cd-side">${dayPanel(c, k, onDay)}${journal}</aside>
  </div>`;
}

// ---------- year ----------
export function yearView(c: ViewCtx): string {
  const items = shown(c), map = byDay(items), y = Number(c.anchor.slice(0, 4)), d = c.data;
  const retro = items.filter((it) => it.id.startsWith('retro:'));
  const score = (k: string) => (map.get(k) ?? []).filter((it) => !it.band || it.layer === 'mine').reduce((s, it) => s + it.weight, 0);
  const lvl = (n: number) => (n <= 0 ? 0 : n < 4 ? 1 : n < 8 ? 2 : n < 12 ? 3 : 4);
  const months = MONTHS.map((name, mi) => {
    const first = `${y}-${String(mi + 1).padStart(2, '0')}-01`, last = monthEnd(first), lead = (noon(first).getDay() + 6) % 7;
    let cells = '<span class="cy-b"></span>'.repeat(lead);
    for (let k = first; k <= last; k = shiftDay(k, 1)) {
      const l = map.get(k) ?? [], ecl = l.some((it) => it.id.startsWith('ecl:')), bday = l.some((it) => it.id.startsWith('bday:')), mine = l.some((it) => it.layer === 'mine'), chr = chrClass(l), lun = l.find((it) => it.id.startsWith('q:') && (it.glyph === '●' || it.glyph === '○'));
      cells += `<button class="cy-d v${lvl(score(k))}${k === c.today ? ' today' : ''}${ecl ? ' ecl' : ''}${chr ? ` ${chr}` : ''}" data-day="${k}" aria-label="${esc(dayLong(k))}${l.length ? `, ${l.length} items` : ''}">${Number(k.slice(8))}${bday ? '<i class="cy-bd"></i>' : ''}${mine ? '<i class="cy-me"></i>' : ''}${lun ? `<i class="cy-lun">${lun.glyph}</i>` : ''}</button>`;
    }
    const dn = daysBetween(first, last) + 1;
    // retrogrades that overlap take a line each, so that every ribbon and its glyph can be read
    const ends: string[] = [];
    const ribbons = retro.filter((r) => r.last >= first && r.date <= last).sort((p, q) => p.date.localeCompare(q.date)).map((r) => {
      const a = Math.max(0, daysBetween(first, r.date)), b = Math.min(dn - 1, daysBetween(first, r.last));
      let l = ends.findIndex((x) => x < r.date); if (l < 0) l = ends.length; ends[l] = r.last;
      return `<button class="cy-rx" data-item="${esc(r.id)}" aria-label="${esc(r.title)}" style="top:${4 + l * 14}px;left:${(a / dn) * 100}%;width:${((b - a + 1) / dn) * 100}%" title="${esc(r.title)}">${esc(r.glyph.split(' ')[0])}</button>`;
    });
    return `<section class="cy-m"><h4><button data-month="${first}">${esc(name)}</button></h4><div class="cy-g">${WEEKDAYS.map((w) => `<span class="cy-w">${esc(w[0])}</span>`).join('')}${cells}</div>${ribbons.length ? `<div class="cy-rxs" style="height:${4 + ends.length * 14}px">${ribbons.join('')}</div>` : ''}</section>`;
  }).join('');
  const big = items.filter((it) => it.weight >= 4 && it.layer !== 'mine' && !it.id.startsWith('decan')).slice(0, 60);
  return `<div class="cy">${months}</div>
    <p class="cy-key"><i class="k v1"></i><i class="k v2"></i><i class="k v3"></i><i class="k v4"></i> busier skies · <i class="k ecl"></i> eclipse · <i class="k chr"></i> Chrism (fainter: the day before and after) · <i class="cy-bd k2"></i> birthday · <i class="cy-me k2"></i> yours · ℞ ribbons: retrogrades</p>
    <section class="cy-hl"><h3>The year’s turning points</h3>${d ? (big.length ? `<ul class="rows cal-rows">${big.map((it) => itemRow(it)).join('')}</ul>` : '<p class="legend">Nothing major on the layers shown.</p>') : '<p class="legend">Calculating the year…</p>'}</section>`;
}

// ---------- lunar ----------
export function lunarView(c: ViewCtx): string {
  const items = shown(c), map = byDay(items), d = c.data, l = lunationOf(c.anchor);
  const newQ = d?.lunar.quarters.find((q) => q.q === 0 && Math.abs(q.t - l.start) < 864e5), fullQ = d?.lunar.quarters.find((q) => q.q === 2 && q.t > l.start && q.t < l.end);
  const now = Date.now(), frac = Math.min(1, Math.max(0, (now - l.start) / (l.end - l.start))), inThis = now >= l.start && now < l.end;
  const own = items.filter((it) => it.layer === 'mine');
  const chrism = items.filter((it) => it.id.startsWith('chrism:')), ret = items.find((it) => it.id.startsWith('lret:'));
  const rows: string[] = [];
  for (let k = l.from; k <= l.to; k = shiftDay(k, 1)) {
    const i = d ? daysBetween(keyOf(new Date(d.from)), k) : -1, m = d?.lunar.days[i], list = map.get(k) ?? [];
    const ing = list.find((it) => it.id.startsWith('mi:')), voc = list.filter((it) => it.id.startsWith('voc:'));
    const marks = list.filter((it) => !it.id.startsWith('mi:') && !it.id.startsWith('voc:') && !it.id.startsWith('chrism:') && (it.layer !== 'sky' || it.weight >= 3) && it.layer !== 'journal' && it.layer !== 'practice');
    const sym = symbolsOf(k), chr = list.some((it) => it.id.startsWith('chrism:'));
    rows.push(`<li class="cl-row${k === c.today ? ' today' : ''}${chr ? ' chr' : ''}"><button class="cl-day" data-day="${k}" aria-label="${esc(dayLong(k))}">
      <span class="cl-n"><b>${Number(k.slice(8))}</b><small>${esc(WEEKDAYS[(noon(k).getDay() + 6) % 7])}</small></span>
      <span class="cl-moon">${m ? miniMoon(m.angle, 26) : ''}<small>${m ? `${Math.round(m.illum * 100)}%` : ''}</small></span>
      <span class="cl-sign">${m ? `${SIGNS[m.sign].glyph} ${SIGNS[m.sign].name}` : ''}${ing ? `<small>enters ${ing.glyph.split(' ').pop()} ${clock(ing.start)}</small>` : ''}${voc.map((v) => `<small class="voc">${vocText(v, k)}</small>`).join('')}</span>
      <span class="cl-sym" title="Element and path of the day">${ELEMENT_GLYPH[sym.element as keyof typeof ELEMENT_GLYPH]} <span class="he">${sym.path.he}</span></span>
      </button>${marks.length ? `<ul class="cl-marks">${marks.map((it) => `<li><button data-item="${esc(it.id)}" style="--c:${it.color ?? 'var(--gold)'}"><span class="ci-g">${esc(it.glyph)}</span> ${esc(it.title)}${it.allDay ? '' : ` <small>${clock(it.start)}</small>`}</button></li>`).join('')}</ul>` : ''}</li>`);
  }
  const ring = `<svg class="cl-ring" viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="52" class="cl-track"/>${inThis ? `<circle cx="60" cy="60" r="52" class="cl-prog" style="stroke-dasharray:${(frac * 326.7).toFixed(1)} 400"/>` : ''}<g transform="translate(36 36) scale(2)">${miniMoon(inThis ? frac * 360 : 0, 24).replace('class="mm"', 'class="mm big"')}</g></svg>`;
  return `<div class="cl">
    <section class="cl-head">${ring}<div>
      <h3>${newQ ? `The lunation of the New Moon in ${SIGNS[newQ.sign].name}` : 'This lunation'}</h3>
      <p class="note">${newQ ? `New Moon ${dateTime(newQ.t)}` : ''}${fullQ ? ` · Full Moon in ${SIGNS[fullQ.sign].name} ${dateTime(fullQ.t)}` : ''}${inThis ? ` · day ${Math.floor((now - l.start) / 864e5) + 1} of ${Math.round((l.end - l.start) / 864e5)}` : ''}</p>
      <div class="cl-you">${c.natal ? `${chrism.length ? chrism.map((w) => `<button class="chip" data-item="${esc(w.id)}">✧ Chrism ${esc(dayShort(w.date))} – ${esc(dayShort(w.last))}</button>`).join('') : c.layers.chrism ? '<span class="chip">✧ No Chrism window this lunation</span>' : ''}${ret ? `<button class="chip" data-item="${esc(ret.id)}">☽ ↺ Lunar return ${esc(dateTime(ret.start))}</button>` : ''}`
        : '<button class="chip" data-welcome>Add your birth chart to see your Chrism windows and lunar returns</button>'}
        ${own.filter((it) => getEvent(it.ref.eventId ?? '')?.repeat && ['new', 'first', 'full', 'last', 'chrism', 'moonsign', 'lunarreturn'].includes(getEvent(it.ref.eventId!)!.repeat!.f)).map((it) => `<button class="chip" data-item="${esc(it.id)}">● ${esc(it.title)} · ${esc(dayShort(it.date))}</button>`).join('')}</div>
    </div></section>
    <ol class="cl-days">${rows.join('')}</ol>
    <p class="cal-hint">Each day at noon: the Moon’s phase and sign, when it changes sign and goes void of course, and the element and path of the Tree it brings.</p></div>`;
}

// ---------- my chart ----------
export function chartView(c: ViewCtx, spans: TransitSpan[] | null): string {
  if (!c.natal) return `<div class="cal-empty"><p>Your chart is the key to this view: the planets reaching it as spans of weeks and months, your returns and progressions.</p><div class="btn-row centre"><button class="primary" data-welcome>Add my birth chart</button></div></div>`;
  const from = startOfDay(c.from).getTime(), to = startOfDay(shiftDay(c.to, 1)).getTime(), W = to - from;
  const x = (t: number) => Math.max(0, Math.min(100, ((t - from) / W) * 100));
  const ticks: string[] = [];
  for (let k = monthStart(c.from); k <= c.to; k = keyOf(new Date(noon(k).getFullYear(), noon(k).getMonth() + 1, 1, 12))) if (k >= c.from) ticks.push(`<span style="left:${x(startOfDay(k).getTime())}%">${esc(noon(k).toLocaleDateString(undefined, { month: 'short' }))}</span>`);
  const todayX = Date.now() >= from && Date.now() < to ? `<i class="gc-now" style="left:${x(Date.now())}%"></i>` : '';
  const rows = (spans ?? []).filter((s) => c.layers.transits).map((s) => {
    const type = ASPECT_TYPES.find((a) => a.angle === s.angle)!, col = '#' + type.color.toString(16).padStart(6, '0');
    const id = `span:${s.a}:${s.b}:${s.angle}:${Math.round(s.start / 6e4)}`;
    return { s, html: `<div class="gc-row"><button class="gc-label" data-span="${esc(id)}"><span class="ev-g" style="color:${col}">${BODIES[s.a].glyph} ${type.glyph} ${glyphOf(s.b)}</span> ${esc(BODIES[s.a].name)} ${esc(type.name.toLowerCase())} your ${esc(label(s.b))}</button>
      <div class="gc-track"><button class="gc-bar${s.start < from ? ' open-l' : ''}${s.end > to ? ' open-r' : ''}" data-span="${esc(id)}" style="left:${x(s.start)}%;width:${Math.max(0.6, x(s.end) - x(s.start))}%;--c:${col}" aria-label="${esc(`${dayShort(keyOf(new Date(s.start)))} to ${dayShort(keyOf(new Date(s.end)))}`)}">${s.exact.filter((t) => t >= from && t < to).map((t) => `<i style="left:${((t - Math.max(from, s.start)) / (Math.min(to, s.end) - Math.max(from, s.start))) * 100}%"></i>`).join('')}</button></div></div>` };
  });
  const order: BodyId[] = ['pluto', 'neptune', 'uranus', 'chiron', 'saturn', 'jupiter', 'mars'];
  const groups = order.map((b) => { const r = rows.filter((x) => x.s.a === b); return r.length ? `<h4 class="gc-h">${BODIES[b].glyph} ${esc(BODIES[b].name)}</h4>${r.map((x) => x.html).join('')}` : ''; }).join('');
  const ppl = shown(c).filter((it) => (it.layer === 'people' && (it.id.includes(c.natal!.birth.id) || it.id.startsWith('lret:'))) || it.layer === 'chrism');
  const lret = ppl.filter((it) => it.id.startsWith('lret:')), chr = ppl.filter((it) => it.id.startsWith('chrism:'));
  const big = ppl.filter((it) => !it.id.startsWith('lret:') && !it.id.startsWith('chrism'));
  return `<div class="gc">
    <div class="segmented gc-span" role="group" aria-label="How far ahead">${[[90, '3 months'], [180, '6 months'], [365, 'A year']].map(([n, t]) => `<button data-chartspan="${n}" class="${c.chartSpan === n ? 'active' : ''}">${t}</button>`).join('')}</div>
    <section><h3>Transits to your chart</h3><p class="note">Each bar runs from when the planet comes within orb of the point in your chart to when it leaves; the marks are the exact moments. A retrograde can make it exact three times.</p>
      <div class="gc-axis">${ticks.join('')}</div>
      <div class="gc-rows">${todayX}${spans === null ? '<p class="legend">Calculating…</p>' : groups || `<p class="legend">${c.layers.transits ? 'No slow transits to your chart in this span.' : 'Switch on the Transits layer to see them.'}</p>`}</div></section>
    <section><h3>Returns and progressions</h3>${big.length ? `<ul class="rows cal-rows">${big.map((it) => itemRow(it)).join('')}</ul>` : `<p class="legend">${c.data ? 'None in this span.' : 'Calculating…'}</p>`}</section>
    <section><h3>Your lunar months</h3><p class="note">${lret.length} lunar return${lret.length === 1 ? '' : 's'} and ${chr.length} Chrism window${chr.length === 1 ? '' : 's'} in this span.</p>
      ${chr.length || lret.length ? `<ul class="rows cal-rows">${[...chr, ...lret].sort((a, b) => a.start - b.start).map((it) => itemRow(it)).join('')}</ul>` : ''}</section></div>`;
}

// ---------- agenda ----------
export function agendaView(c: ViewCtx): string {
  return `<div class="cal-ag"><label class="ag-search"><span class="sr">Search a year of the calendar</span><input type="search" data-query value="${esc(c.query)}" placeholder="Search the year: Full Moon, Mercury, birthday…" autocomplete="off" enterkeyhint="search"></label>
    <p class="ag-say" role="status" tabindex="-1">${agendaSay(c)}</p><div class="ag-out">${agendaOut(c)}</div></div>`;
}
/** The line under the search box: how much was found, and in which days. */
export function agendaSay(c: ViewCtx): string {
  const s = c.seek; if (!s || !isSearch(c.query)) return '';
  if (s.done < s.of) return 'Searching…';
  const n = hits(s.items, c.query, s.off ? null : c.layers).list.length;
  return `${n ? `${n} found` : `Nothing matches “${esc(c.query.trim())}”`} from ${esc(dayYear(s.from))} to ${esc(dayYear(s.to))}`;
}
const dayYear = (k: string) => noon(k).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
/** What a search finds, month by month, each with its day and how far off it is. */
function seekOut(c: ViewCtx, s: NonNullable<ViewCtx['seek']>): string {
  const { list, off } = hits(s.items, c.query, s.off ? null : c.layers), months = new Map<string, string[]>();
  for (const { it, more } of list) {
    const now = it.date <= c.today && it.last >= c.today, m = it.date.slice(0, 7), sub = [it.sub, it.last > it.date ? `until ${dayShort(it.last)}` : '', more ? `and ${more} more time${more === 1 ? '' : 's'}` : ''].filter(Boolean).join(' · ');
    (months.get(m) ?? months.set(m, []).get(m)!).push(`<li><button class="ci" data-item="${esc(it.id)}" data-layer="${it.layer}"><span class="ci-g"${it.color ? ` style="--c:${it.color}"` : ''}>${esc(it.glyph)}</span><span class="ev-t">${esc(it.title)}${sub ? `<small>${esc(sub)}</small>` : ''}</span><span class="p">${esc(dayShort(it.date))}<small>${now ? (it.date === it.last ? 'Today' : 'Now') : away(it.date, c.today)}</small></span></button></li>`);
  }
  const busy = s.done < s.of;
  return `<div class="ag-bar${busy ? '' : ' done'}" aria-hidden="true"><i style="width:${Math.round((s.done / s.of) * 100)}%"></i></div>
    <div class="ag-list">${[...months].map(([m, rows]) => `<h4 class="ag-h"><button data-month="${m}-01" title="Open this month">${esc(noon(`${m}-01`).toLocaleDateString(undefined, { month: 'long', year: 'numeric' }))}</button></h4><ul class="rows cal-rows">${rows.join('')}</ul>`).join('')}</div>
    ${busy ? '' : `<div class="btn-row centre">${off ? `<button data-seek-off>Show ${off} more on hidden layers</button>` : ''}<button data-seek-back>Search a year earlier</button><button data-seek-on>Search a year later</button></div>`}`;
}
/** What is under the search box: the days ahead, or what the search finds. */
export function agendaOut(c: ViewCtx): string {
  if (c.seek && isSearch(c.query)) return seekOut(c, c.seek);
  const items = shown(c).filter((it) => !it.id.startsWith('voc:') && !it.id.startsWith('mi:'));
  const map = byDay(items.filter((it) => !it.band || it.layer === 'mine' || it.layer === 'chrism')), keys = [...map.keys()].filter((k) => k >= c.from && k <= c.to).sort();
  const bands = items.filter((it) => it.band && it.layer !== 'mine' && it.layer !== 'chrism' && it.date >= c.from);
  for (const b of bands) { const l = map.get(b.date) ?? []; if (!l.includes(b)) { l.push(b); map.set(b.date, l); if (!keys.includes(b.date)) keys.push(b.date); } }
  keys.sort();
  const body = keys.map((k) => { const l = (map.get(k) ?? []).filter((it) => it.date === k || it.layer === 'mine' || it.layer === 'chrism'); return l.length ? `<h4 class="ag-h${k === c.today ? ' today' : ''}"><button data-day="${k}">${esc(dayLong(k))}</button></h4><ul class="rows cal-rows">${l.map((it) => itemRow(it, k)).join('')}</ul>` : ''; }).join('');
  return `<div class="ag-list">${c.data ? body || '<p class="legend">Nothing on the layers shown.</p>' : '<p class="legend">Calculating…</p>'}</div>
    <div class="btn-row centre"><button data-more>Show 60 more days</button></div>`;
}

// ---------- the item sheet ----------
export interface Chapter { b: string; c: string; p: number; t: string; s: string; x: string }
export function itemSheet(it: CalItem, chapters: Chapter[]): string {
  const r = it.ref, ev = r.eventId ? getEvent(r.eventId) : null;
  const when = it.allDay ? (it.date === it.last ? dayLong(it.date) : `${dayLong(it.date)} – ${dayLong(it.last)}`) : it.end > it.start ? `${dateTime(it.start)} – ${keyOf(new Date(it.start)) === keyOf(new Date(it.end)) ? clock(it.end) : dateTime(it.end)}` : dateTime(it.start);
  const reading = r.natal && r.body && r.angle !== undefined && !r.person ? transitReading(r.body, r.natal, r.angle) : null;
  const acts: string[] = [];
  if (ev) acts.push(`<button class="primary" data-edit="${ev.id}" data-occ="${r.occ}">Edit</button>`, `<button data-dup="${ev.id}">Duplicate</button>`, `<button data-del="${ev.id}" data-occ="${r.occ}">Delete</button>`);
  if (r.t !== undefined) acts.push(`<button data-go="${r.t}">See in the orrery</button>`);
  if (r.natal && r.body && r.t !== undefined && !r.person && r.natal !== 'jupiter' && r.natal !== 'saturn') acts.push(`<button data-transit="${r.t}|${r.body}|${r.natal}">Open the transit</button>`);
  if (r.body) acts.push(`<button data-planet="${r.body}${r.href?.includes('s=eclipse') ? '/eclipse' : ''}">${esc(BODIES[r.body].name)}’s page</button>`);
  if (r.reading !== undefined) acts.push(`<button data-reading="${r.reading}">Open the reading</button>`);
  if (r.card && !r.reading) acts.push(`<button data-card="${r.card}">Open the card</button>`);
  if (r.href && !r.href.includes('s=eclipse')) acts.push(`<a class="btn" href="${esc(r.href)}">Open</a>`);
  acts.push(`<button data-open-day="${it.date}">Day page</button>`);
  if (!ev) acts.push(`<button data-addfrom="${esc(it.id)}">Add to my events</button>`);
  return `<div class="is-head"><span class="is-g"${it.color ? ` style="color:${it.color}"` : ''}>${esc(it.glyph)}</span><div><p class="is-layer">${esc(layerOf(it.layer).name)}</p><h3>${esc(it.title)}</h3><p class="is-when">${esc(when)}</p></div></div>
    ${it.sub ? `<p class="is-sub">${esc(it.sub)}</p>` : ''}
    ${ev?.repeat ? `<p class="note">${esc(repeatLabel(ev.repeat, (i) => SIGNS[i].name))}${ev.remind !== undefined && ev.remind !== null ? ` · reminder ${ev.remind ? `${ev.remind >= 1440 ? `${ev.remind / 1440} day` : ev.remind >= 60 ? `${ev.remind / 60} h` : `${ev.remind} min`} before` : 'at the time'}` : ''}</p>` : ''}
    ${reading ? `<p class="is-about"><b>${esc(reading.headline)}.</b> ${esc(reading.text)}</p>` : ''}
    ${it.about ? `<p class="is-about">${esc(it.about).replace(/\n/g, '<br>')}</p>` : ''}
    ${ev?.link ? `<p class="note">Linked: ${ev.link.kind === 'card' ? `<button class="link" data-card="${esc(ev.link.id)}">${esc(ev.link.label)}</button>` : ev.link.kind === 'planet' ? `<button class="link" data-planet="${esc(ev.link.id)}">${esc(ev.link.label)}</button>` : `<a href="${esc(ev.link.id)}">${esc(ev.link.label)}</a>`}</p>` : ''}
    ${r.card && !ev ? `<button class="is-card" data-card="${r.card}"><img src="tarot/${r.card}.webp" alt="" loading="lazy"></button>` : ''}
    ${chapters.length ? `<h4>From the Library</h4><div class="lib-links">${chapters.slice(0, 3).map((l) => `<a class="lib-link" href="library.html#b=${l.b}&c=${l.c}&p=${l.p}"><span class="lib-src">${esc(l.s)} · ${esc(l.t)}</span><span class="lib-x">${esc(l.x)}</span><span class="lib-go" aria-hidden="true">Read ›</span></a>`).join('')}</div>` : ''}
    <div class="btn-row">${acts.join('')}</div>`;
}

/** The sheet for one transit span in the My chart view. */
export function spanSheet(s: TransitSpan): string {
  const type = ASPECT_TYPES.find((a) => a.angle === s.angle)!, r = transitReading(s.a, s.b, s.angle);
  return `<div class="is-head"><span class="is-g" style="color:#${type.color.toString(16).padStart(6, '0')}">${BODIES[s.a].glyph} ${type.glyph} ${glyphOf(s.b)}</span><div><p class="is-layer">Transit to your chart</p><h3>${esc(BODIES[s.a].name)} ${esc(type.name.toLowerCase())} your ${esc(label(s.b))}</h3>
    <p class="is-when">In orb ${esc(dayLong(keyOf(new Date(s.start))))} – ${esc(dayLong(keyOf(new Date(s.end))))}</p></div></div>
    ${s.exact.length ? `<p class="is-sub">Exact ${s.exact.map((t) => esc(dateTime(t))).join(' · ')}</p>` : ''}
    ${r ? `<p class="is-about"><b>${esc(r.headline)}.</b> ${esc(r.text)}</p>` : ''}
    <div class="btn-row">${s.exact[0] ? `<button class="primary" data-transit="${s.exact[0]}|${s.a}|${s.b}">Open the transit</button><button data-go="${s.exact[0]}">See in the orrery</button>` : ''}<button data-planet="${s.a}">${esc(BODIES[s.a].name)}’s page</button><button data-spanadd="${s.a}|${s.b}|${s.angle}|${s.start}|${s.end}">Add to my events</button></div>`;
}
