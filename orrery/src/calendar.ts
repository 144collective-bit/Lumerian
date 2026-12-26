// The calendar: one month grid holding the sky's events, the person's own events, transits to their
// chart and the days they wrote in the journal; and the date page each day opens into.
import { spreadName } from './spreads';
import { geo, moonInfo, ASPECT_TYPES, type BodyId } from './ephemeris';
import { BODIES, signOf } from './correspondences';
import { loadStore } from './natal';
import { myPoints, mountPrompt } from './prompts';
import { loadProfile } from './profile';
import { allOccurrences, putEvent, removeEvent, skipDay, newId, catOf, allCats, repeatLabel, EMPTY_LUNAR, type LunarIndex, type MyEvent, type Occurrence } from './cal/model';
import { myNatal } from './cal/data';
import { choose } from './modal';
import { loadJournal, saveJournal, cardOfDay } from './sheets';
import { transitReading } from './lore';
import { moonSvg } from './poster';
import { call } from './rpc';
import { hc } from './fmt';
import { toast } from './modal';
import type { SkyEvent, TimelineHit } from './compute';

const SOON: BodyId[] = ['sun', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto', 'chiron'];
const pad = (n: number) => String(n).padStart(2, '0');
export const keyOf = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const startOf = (key: string) => new Date(key + 'T00:00:00');
const noon = (key: string) => new Date(key + 'T12:00:00');
const shift = (key: string, days: number) => { const d = noon(key); d.setDate(d.getDate() + days); return keyOf(d); };
const hex = (c: number) => '#' + c.toString(16).padStart(6, '0');
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
const clock = (ms: number) => new Date(ms).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit', ...hc() });
const WEEK = (() => { const f = new Intl.DateTimeFormat(undefined, { weekday: 'narrow' }); return [...Array(7)].map((_, i) => f.format(new Date(2024, 0, 1 + i))); })(); // Monday first
const label = (id: string) => (id === 'asc' ? 'Ascendant' : id === 'mc' ? 'Midheaven' : BODIES[id as BodyId]?.name ?? id);
const glyph = (id: string) => (id === 'asc' ? 'AC' : id === 'mc' ? 'MC' : BODIES[id as BodyId]?.glyph ?? '');
const loadJson = <T>(k: string, d: T): T => { try { return JSON.parse(localStorage.getItem(k) ?? '') ?? d; } catch { return d; } };

/** The quick add on the date page: a line of text and an optional time. Everything else is in the Calendar's editor. */
function addEvent(date: string, f: HTMLFormElement): MyEvent | null {
  const d = new FormData(f), text = String(d.get('text') ?? '').trim(), time = String(d.get('time') ?? '') || null;
  if (!text) return null;
  return putEvent({ id: newId(), date, time, text, created: Date.now() });
}
/** The Moon's moments for the lunar repeats ("every Full Moon") of the days from `from` (ms) for `days`. */
async function lunarFor(from: number, days: number): Promise<LunarIndex> {
  const me = myNatal();
  try { const l = await call('lunar', from, days, me ? { sun: me.sun, moon: me.moon } : null, false); return { quarters: l.quarters, moonIn: l.moonIn, chrism: l.chrism, returns: l.returns }; } catch { return EMPTY_LUNAR; }
}
const occTime = (o: Occurrence) => (o.allDay ? '' : `<b>${clock(o.start)}</b> `);
const occColor = (o: Occurrence, cats = allCats()) => catOf(o.ev.cat, cats).color;
/** One of the person's own events on a day, in a list: with its time, its colour and, for a repeat, how it repeats. */
const myEventRow = (o: Occurrence, edit: boolean) => `<li class="my-ev"><span class="ev-g" style="color:${occColor(o)}">●</span><span class="ev-t">${occTime(o)}${esc(o.ev.text)}${o.ev.repeat ? `<small>${esc(repeatLabel(o.ev.repeat))}</small>` : o.date !== o.ev.date ? '<small>continued</small>' : ''}</span>${edit ? `<span class="my-ev-act"><button class="link" data-edit-ev="${o.ev.id}" aria-label="Edit ${esc(o.ev.text)}">Edit</button><button class="link" data-del-ev="${o.ev.id}" aria-label="Remove ${esc(o.ev.text)}">Remove</button></span>` : ''}</li>`;
const skyRow = (e: SkyEvent) => `<li><button data-go="${e.t}"><span class="ev-g" ${e.color ? `style="color:${hex(e.color)}"` : ''}>${e.glyphs}</span><span class="ev-t">${e.text}</span><span class="p">${clock(e.t)}</span></button></li>`;
const transitRow = (h: TimelineHit) => {
  const type = ASPECT_TYPES.find((a) => a.angle === h.angle)!;
  return `<li><button data-transit="${h.t}|${h.a}|${h.b}"><span class="ev-g" style="color:${hex(type.color)}">${BODIES[h.a].glyph} ${type.glyph} ${glyph(h.b)}</span>
    <span class="ev-t">${BODIES[h.a].name} ${type.name.toLowerCase()} your ${label(h.b)}<small>${transitReading(h.a, h.b, h.angle)?.headline ?? ''}</small></span><span class="p">${clock(h.t)}</span></button></li>`;
};
const ofKind = (e: SkyEvent, kind: string) => kind === 'all' || e.kind === kind || (kind === 'moon' && (e.kind === 'lunation' || e.kind === 'eclipse'));

export interface CalendarHooks {
  goTo(ms: number): void;
  openDay(key: string): void;
  openTransitAt(ms: number, body: BodyId, natal: string): void;
}
export interface SheetHooks extends CalendarHooks {
  /** Opens the full Calendar page at a month. */
  openFull(key: string): void;
}

/** The month grid in the Calendar sheet, with the month's events listed beneath it. */
export class CalendarView {
  private month = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
  private kind = 'all';
  private data: { key: string; events: SkyEvent[] | null; hits: TimelineHit[] | null; lunar: LunarIndex } = { key: '', events: null, hits: null, lunar: EMPTY_LUNAR };
  private shown = false;
  private chartKey = '';

  constructor(private el: HTMLElement, filter: HTMLElement, hooks: SheetHooks) {
    el.addEventListener('click', (e) => {
      const t = e.target as HTMLElement, hit = (s: string) => t.closest<HTMLElement>(s);
      let x: HTMLElement | null;
      if ((x = hit('[data-month]'))) this.setMonth(new Date(this.month.getFullYear(), this.month.getMonth() + Number(x.dataset.month), 1));
      else if ((x = hit('[data-this-month]'))) this.setMonth(new Date(new Date().getFullYear(), new Date().getMonth(), 1));
      else if ((x = hit('[data-full]'))) hooks.openFull(keyOf(this.month));
      else if ((x = hit('[data-day]'))) hooks.openDay(x.dataset.day!);
      else if ((x = hit('[data-transit]'))) { const [ms, body, natal] = x.dataset.transit!.split('|'); hooks.openTransitAt(Number(ms), body as BodyId, natal); }
      else if ((x = hit('[data-go]'))) hooks.goTo(Number(x.dataset.go));
    });
    filter.addEventListener('click', (e) => {
      const b = (e.target as HTMLElement).closest<HTMLElement>('button[data-kind]'); if (!b) return;
      this.kind = b.dataset.kind!;
      filter.querySelectorAll('button').forEach((x) => x.classList.toggle('active', x === b));
      this.draw();
    });
  }

  /** The sky events currently listed, for the calendar file. */
  visible(): SkyEvent[] {
    if (this.kind === 'mine' || this.kind === 'transits') return [];
    const m = this.month, from = m.getTime(), to = new Date(m.getFullYear(), m.getMonth() + 1, 1).getTime();
    return (this.data.events ?? []).filter((e) => ofKind(e, this.kind) && e.t >= from && e.t < to);
  }
  invalidate() { this.data = { key: '', events: null, hits: null, lunar: EMPTY_LUNAR }; }
  /** Called while the sheet is open; the first time, the calendar turns to the orrery's month. */
  refresh(date: Date) {
    if (!this.shown) { this.shown = true; this.month = new Date(date.getFullYear(), date.getMonth(), 1); }
    const ck = `${loadProfile().me}${loadStore().system}`;
    if (ck !== this.chartKey) { this.chartKey = ck; this.invalidate(); }
    this.load(false);
  }
  /** Shows a given month, e.g. from a date page. */
  showMonth(key: string) { this.shown = true; const d = noon(key); this.setMonth(new Date(d.getFullYear(), d.getMonth(), 1)); }
  /** Redraws after the person's own events or journal change elsewhere. */
  redraw() { if (this.el.innerHTML) this.draw(); }

  private setMonth(m: Date) { this.month = m; this.load(true); }
  private load(redraw: boolean) {
    const m = this.month, key = `${m.getFullYear()}-${m.getMonth()}`;
    if (this.data.key === key) { if (redraw || !this.el.innerHTML) this.draw(); return; }
    this.data = { key, events: null, hits: null, lunar: EMPTY_LUNAR };
    this.draw();
    const from = m.getTime(), days = (new Date(m.getFullYear(), m.getMonth() + 1, 1).getTime() - from) / 864e5; // the month's real length, DST included
    void lunarFor(from, days).then((l) => { if (this.data.key === key) { this.data.lunar = l; this.draw(); } });
    call('eventsFor', from, days, false).then((events) => { if (this.data.key === key) { this.data.events = events; this.draw(); } })
      .catch(() => { if (this.data.key === key) { this.data.events = []; this.draw(); } });
    const pts = myPoints();
    if (!pts) { this.data.hits = []; return; }
    call('timeline', pts, from, days, SOON).then((hits) => { if (this.data.key === key) { this.data.hits = hits; this.draw(); } })
      .catch(() => { if (this.data.key === key) { this.data.hits = []; this.draw(); } });
  }

  private draw() {
    const m = this.month, days = new Date(m.getFullYear(), m.getMonth() + 1, 0).getDate(), lead = (m.getDay() + 6) % 7;
    const prefix = `${m.getFullYear()}-${pad(m.getMonth() + 1)}-`;
    const today = keyOf(new Date()), journal = loadJournal(), kind = this.kind;
    const mine = allOccurrences(prefix + '01', prefix + pad(days), this.data.lunar), cats = allCats();
    const sky = (this.data.events ?? []).filter((e) => kind !== 'mine' && kind !== 'transits' && ofKind(e, kind));
    const hits = kind === 'all' || kind === 'transits' ? this.data.hits ?? [] : [];
    const own = kind === 'all' || kind === 'mine' ? mine : [];
    const byDay = new Map<string, { sky: SkyEvent[]; hits: TimelineHit[]; own: Occurrence[] }>();
    const slot = (k: string) => { let s = byDay.get(k); if (!s) { s = { sky: [], hits: [], own: [] }; byDay.set(k, s); } return s; };
    for (const e of sky) slot(keyOf(new Date(e.t))).sky.push(e);
    for (const h of hits) slot(keyOf(new Date(h.t))).hits.push(h);
    for (const e of own) slot(e.date).own.push(e);
    let cells = '';
    for (let i = 0; i < lead; i++) cells += '<span class="cal-blank"></span>';
    for (let d = 1; d <= days; d++) {
      const k = prefix + pad(d), s = byDay.get(k), wrote = !!journal[k]?.trim();
      const dots = (s?.own.length ? '<em class="d-me"></em>' : '') + (s?.sky.length ? '<em class="d-sky"></em>' : '') + (s?.hits.length ? '<em class="d-tr"></em>' : '') + (wrote ? '<em class="d-jn"></em>' : '');
      const n = (s?.own.length ?? 0) + (s?.sky.length ?? 0) + (s?.hits.length ?? 0);
      cells += `<button class="cal-day${k === today ? ' today' : ''}" data-day="${k}" aria-label="${noon(k).toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}${n ? `, ${n} event${n > 1 ? 's' : ''}` : ''}${wrote ? ', journal entry' : ''}"><span>${d}</span><i class="dots">${dots}</i></button>`;
    }
    const isThis = m.getFullYear() === new Date().getFullYear() && m.getMonth() === new Date().getMonth();
    const loading = this.data.events === null;
    const agenda = [...byDay.entries()].filter(([k]) => k.startsWith(prefix)).sort(([a], [b]) => a.localeCompare(b)).map(([k, s]) => {
      const head = noon(k).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'long' });
      return `<h4><button class="day-link" data-day="${k}">${head}<span aria-hidden="true">›</span></button></h4><ul class="rows">${s.own.sort((a, b) => Number(b.allDay) - Number(a.allDay) || a.start - b.start).map((o) => `<li class="my-ev"><span class="ev-g" style="color:${occColor(o, cats)}">●</span><span class="ev-t">${occTime(o)}${esc(o.ev.text)}</span></li>`).join('')}${s.hits.map(transitRow).join('')}${s.sky.map(skyRow).join('')}</ul>`;
    }).join('');
    this.el.innerHTML = `<div class="cal-head"><button data-month="-1" aria-label="Previous month">‹</button><b>${m.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</b><button data-month="1" aria-label="Next month">›</button></div>
      <div class="cal-grid">${WEEK.map((w) => `<span class="cal-w">${w}</span>`).join('')}${cells}</div>
      <p class="cal-key"><em class="d-me"></em>yours <em class="d-sky"></em>sky <em class="d-tr"></em>transits <em class="d-jn"></em>journal</p>
      <div class="btn-row centre">${isThis ? '' : '<button data-this-month>Back to this month</button>'}<button class="primary" data-full>Open the full calendar</button></div>
      <p class="note centre">Tap a day to open its page: the sky, your events and your journal.</p>
      <div class="agenda">${agenda || `<p class="legend">${loading ? 'Calculating…' : 'Nothing of this kind this month.'}</p>`}</div>`;
  }
}

export interface DayHooks extends CalendarHooks {
  openCard(slug: string): void;
  openReading(index: number): void;
  openMonth(key: string): void;
  /** Opens the Calendar's hour-by-hour Day view. */
  openHours(key: string): void;
  /** Opens the Calendar's editor on one of the person's events (or a new one when `id` is null) on a day. */
  editEvent(id: string | null, key: string): void;
  eventsChanged(): void;
  journalChanged(): void;
  signedIn(): boolean;
  /** Leaves the page, back to where it was opened. */
  close(): void;
}

/** A page for one day: the sky, the person's events and transits, readings drawn, and the journal. */
export class DayPage {
  key = keyOf(new Date());
  private saveTimer = 0;
  private loaded: { key: string; events: SkyEvent[] | null; hits: TimelineHit[] | null } = { key: '', events: null, hits: null };

  constructor(private el: HTMLElement, private hooks: DayHooks) {
    el.addEventListener('click', (e) => {
      const t = e.target as HTMLElement, hit = (s: string) => t.closest<HTMLElement>(s);
      let x: HTMLElement | null;
      if ((x = hit('[data-dstep]'))) this.step(Number(x.dataset.dstep));
      else if (hit('[data-dtoday]')) hooks.openDay(keyOf(new Date()));
      else if (hit('[data-dmonth]')) hooks.openMonth(this.key);
      else if (hit('[data-dhours]')) hooks.openHours(this.key);
      else if (hit('[data-dorrery]')) hooks.goTo(noon(this.key).getTime());
      else if ((x = hit('[data-del-ev]'))) void this.remove(x.dataset.delEv!);
      else if ((x = hit('[data-edit-ev]'))) hooks.editEvent(x.dataset.editEv!, this.key);
      else if (hit('[data-more-ev]')) hooks.editEvent(null, this.key);
      else if ((x = hit('[data-transit]'))) { const [ms, body, natal] = x.dataset.transit!.split('|'); hooks.openTransitAt(Number(ms), body as BodyId, natal); }
      else if ((x = hit('[data-go]'))) hooks.goTo(Number(x.dataset.go));
      else if ((x = hit('[data-card]'))) hooks.openCard(x.dataset.card!);
      else if ((x = hit('[data-reading]'))) hooks.openReading(Number(x.dataset.reading));
    });
    // the x is fixed in the corner, over the page, so that it stays in reach however far the page is scrolled
    const x = document.createElement('button'); x.className = 'day-x'; x.type = 'button'; x.title = 'Close'; x.setAttribute('aria-label', 'Close the day page');
    x.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>'; x.addEventListener('click', () => this.close());
    document.body.append(x); // outside the pages, whose layer lies under the fade beneath the title
    this.swipes();
    el.addEventListener('submit', (e) => {
      e.preventDefault();
      const f = e.target as HTMLFormElement;
      const ev = addEvent(this.key, f);
      if (ev) { f.reset(); this.drawMine(); this.hooks.eventsChanged(); this.offerUndo(`Added “${ev.text}”`, () => removeEvent(ev.id)); }
    });
    el.addEventListener('input', (e) => {
      const ta = e.target as HTMLTextAreaElement;
      if (!ta.matches('[data-journal]')) return;
      const status = el.querySelector<HTMLElement>('[data-jstatus]');
      if (status) status.textContent = 'Saving…';
      window.clearTimeout(this.saveTimer);
      this.saveTimer = window.setTimeout(() => this.saveJournal(ta), 350);
    });
    // a half-typed entry is saved when the person leaves the page
    el.addEventListener('focusout', (e) => { const ta = e.target as HTMLTextAreaElement; if (ta.matches?.('[data-journal]')) { window.clearTimeout(this.saveTimer); this.saveJournal(ta); } });
  }

  private close() { this.keep(); this.hooks.close(); }
  /** Saves what is being typed in the journal, before the page is left or the day turns. */
  private keep() { const ta = this.el.querySelector<HTMLTextAreaElement>('[data-journal]'); if (ta) { window.clearTimeout(this.saveTimer); this.saveJournal(ta); } }
  private slide = 0;
  /** Moves a day forward or back; the new day slides in from the side it came from. */
  private step(dir: number) {
    this.keep();
    this.slide = dir;
    this.hooks.openDay(shift(this.key, dir));
    try { navigator.vibrate?.(6); } catch { /* no haptics */ }
  }
  /** Swiping left or right on the page changes the day; the arrow keys do the same when not typing. */
  private swipes() {
    let x0 = 0, y0 = 0, t0 = 0, on = false;
    const typing = (t: EventTarget | null) => t instanceof HTMLElement && !!t.closest('textarea, input, select, [contenteditable]');
    this.el.addEventListener('touchstart', (e) => {
      if (e.touches.length !== 1 || typing(e.target)) { on = false; return; }
      on = true; x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; t0 = performance.now();
    }, { passive: true });
    this.el.addEventListener('touchmove', (e) => {
      if (!on) return;
      const dx = e.touches[0].clientX - x0, dy = e.touches[0].clientY - y0, inner = this.el.firstElementChild as HTMLElement | null;
      if (Math.abs(dy) > Math.abs(dx) * 1.2 && Math.abs(dy) > 12) { on = false; if (inner) inner.style.transform = ''; return; } // a scroll, not a swipe
      if (inner && Math.abs(dx) > 10) inner.style.transform = `translateX(${dx * 0.35}px)`;
    }, { passive: true });
    this.el.addEventListener('touchend', (e) => {
      const inner = this.el.firstElementChild as HTMLElement | null;
      if (inner) { inner.style.transition = 'transform 0.25s'; inner.style.transform = ''; window.setTimeout(() => { inner.style.transition = ''; }, 260); }
      if (!on) return; on = false;
      const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0, fast = performance.now() - t0 < 600;
      if (Math.abs(dx) > (fast ? 50 : 90) && Math.abs(dx) > Math.abs(dy) * 1.5) this.step(dx < 0 ? 1 : -1);
    });
    document.addEventListener('keydown', (e) => {
      // Escape leaves a field first, and then the page; the menu and a question that is open take it for themselves
      if (e.key === 'Escape' && !this.el.hidden && !e.defaultPrevented && document.querySelector('#menu')?.hasAttribute('hidden') !== false) {
        e.preventDefault(); if (typing(e.target)) (e.target as HTMLElement).blur(); else this.close(); return;
      }
      if (this.el.hidden || typing(e.target) || e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.key === 'ArrowLeft') { e.preventDefault(); this.step(-1); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); this.step(1); }
    });
  }

  private saveJournal(ta: HTMLTextAreaElement) {
    const key = ta.dataset.journal!, j = loadJournal(), had = j[key] ?? '';
    if (ta.value.trim()) j[key] = ta.value; else delete j[key];
    if ((j[key] ?? '') === had) { this.status('Saved'); return; }
    saveJournal(j);
    this.hooks.journalChanged();
    this.status(this.hooks.signedIn() ? 'Saved · syncs to your account' : 'Saved on this device');
  }
  private status(text: string) { const s = this.el.querySelector<HTMLElement>('[data-jstatus]'); if (s) s.textContent = text; }

  /** Draws the page for a day, given as YYYY-MM-DD. */
  show(key: string) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(key) || isNaN(noon(key).getTime())) key = keyOf(new Date());
    else key = keyOf(noon(key)); // an impossible day such as Feb 30 becomes the day the browser reads it as, so the key and the page agree
    this.key = key; this.el.dataset.day = key;
    const d = noon(key), today = keyOf(new Date());
    const sun = signOf(geo('sun', d).lon), moon = signOf(geo('moon', d).lon), m = moonInfo(d), card = cardOfDay(d);
    const rel = key === today ? 'Today' : key === shift(today, 1) ? 'Tomorrow' : key === shift(today, -1) ? 'Yesterday' : '';
    const text = loadJournal()[key] ?? '';
    const readings = loadJson<{ t: number; spread: string; question: string; cards: { slug: string; rev: boolean }[] }[]>('orrery.readings', [])
      .map((r, i) => ({ r, i })).filter(({ r }) => keyOf(new Date(r.t)) === key);
    this.el.innerHTML = `<div class="page-in day-page">
      <div class="day-nav"><button data-dstep="-1" aria-label="Previous day">‹</button>
        <div class="day-title"><div class="day-moon" aria-hidden="true">${moonSvg(Math.round(m.angle))}</div>
          <h2>${d.toLocaleDateString(undefined, { weekday: 'long' })}</h2><p class="day-date">${d.toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' })}${rel ? ` · <b>${rel}</b>` : ''}</p></div>
        <button data-dstep="1" aria-label="Next day">›</button></div>
      <p class="page-live">${BODIES.sun.glyph} Sun in ${sun.name} · ${BODIES.moon.glyph} Moon in ${moon.name} · ${m.name} <small>(at noon)</small></p>
      <div class="btn-row centre"><button data-dmonth>Month</button><button data-dhours>Hour by hour</button>${key === today ? '' : '<button data-dtoday>Today</button>'}<button data-dorrery>See this day in the orrery</button></div>
      <p class="day-hint">Swipe left or right for the next or previous day</p>
      <div class="day-cols">
        <section class="day-journal"><h3>Journal</h3><div data-jp-host></div>
          <textarea data-journal="${key}" rows="7" placeholder="What happened, what you noticed, what you drew. Write as much as you like." aria-label="Journal entry for ${d.toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' })}">${esc(text)}</textarea>
          <p class="note" data-jstatus>${text ? 'Saved' : this.hooks.signedIn() ? 'Saves as you type and syncs to your account.' : 'Saves as you type, on this device.'}</p></section>
        <section><h3>Your events</h3><ul class="rows" data-s="mine"></ul>
          <form class="ev-form"><input name="text" maxlength="120" placeholder="Add an event" aria-label="Event"><input name="time" type="time" aria-label="Time (optional)"><button class="primary" type="submit">Add</button></form>
          <p class="note"><button class="link" data-more-ev>More options</button>: repeats, reminders, colours, or every Full Moon.</p></section>
        <section><h3>Transits to your chart</h3><ul class="rows" data-s="hits"><li class="legend">Calculating…</li></ul></section>
        <section><h3>The sky</h3><ul class="rows" data-s="sky"><li class="legend">Calculating…</li></ul></section>
        <section><h3>Card of the day</h3><button class="day-card" data-card="${card.slug}"><img src="tarot/${card.slug}.webp" alt="" loading="lazy"><span><b>${esc(card.title)}</b><small>The card for ${rel ? rel.toLowerCase() : 'this day'}, the same on every device.</small></span></button>
          ${readings.length ? `<h3 class="sub">Readings drawn</h3><ul class="rows readings">${readings.map(({ r, i }) => `<li><button data-reading="${i}"><span class="ev-t"><b>${clock(r.t)}</b> ${esc(spreadName(r.spread))}${r.question ? `: <i>${esc(r.question)}</i>` : ''}</span><span class="mini">${r.cards.slice(0, 5).map((c) => `<img class="${c.rev ? 'rev' : ''}" src="tarot/${c.slug}.webp" alt="" loading="lazy">`).join('')}</span></button></li>`).join('')}</ul>` : ''}</section>
      </div></div>`;
    mountPrompt(this.el.querySelector<HTMLElement>('[data-jp-host]')!, key, card, () => this.el.querySelector<HTMLTextAreaElement>('[data-journal]'));
    if (this.slide) { this.el.firstElementChild?.classList.add(this.slide > 0 ? 'from-right' : 'from-left'); this.slide = 0; }
    this.drawMine();
    this.load();
  }

  private lunar: { key: string; idx: LunarIndex } = { key: '', idx: EMPTY_LUNAR };
  private drawMine() {
    const ul = this.el.querySelector<HTMLElement>('[data-s="mine"]'); if (!ul) return;
    const key = this.key, mine = allOccurrences(key, key, this.lunar.key === key ? this.lunar.idx : EMPTY_LUNAR)
      .sort((a, b) => Number(b.allDay) - Number(a.allDay) || a.start - b.start);
    ul.innerHTML = mine.length ? mine.map((o) => myEventRow(o, true)).join('') : '<li class="legend">Nothing planned. Add an event below.</li>';
    // the Moon's moments for "every Full Moon" and the like, looked up once a day is shown
    if (this.lunar.key !== key && loadProfile().events.some((e) => e.repeat && !['day', 'week', 'month', 'year'].includes(e.repeat.f))) {
      this.lunar.key = key;
      void lunarFor(startOf(key).getTime(), 1).then((idx) => { if (this.key === key) { this.lunar = { key, idx }; this.drawMine(); } });
    }
  }
  /** Removes an event; for a repeat, asks whether to skip only this day or remove every time. */
  private async remove(id: string) {
    const ev = loadProfile().events.find((e) => e.id === id); if (!ev) return;
    if (ev.repeat) {
      const all = await choose(`Remove “${ev.text}” on this day only, or every time it repeats?`, 'Every time', 'This day only', true);
      if (all === null) return;
      if (all) removeEvent(id); else skipDay(id, this.key);
    } else removeEvent(id);
    this.drawMine(); this.hooks.eventsChanged();
    this.offerUndo(`Deleted “${ev.text}”`, () => putEvent(ev));
  }
  private offerUndo(text: string, undo: () => void) { toast(text, 7000, { label: 'Undo', run: () => { undo(); this.drawMine(); this.hooks.eventsChanged(); } }); }
  private load() {
    const key = this.key;
    if (this.loaded.key !== key) {
      this.loaded = { key, events: null, hits: null };
      // the day's real length: 23 or 25 hours when the clocks change
      const from = startOf(key).getTime(), len = (startOf(shift(key, 1)).getTime() - from) / 864e5;
      call('eventsFor', from, len, false).then((ev) => { if (this.loaded.key === key) { this.loaded.events = ev.filter((e) => keyOf(new Date(e.t)) === key); this.drawLoaded(); } })
        .catch(() => { if (this.loaded.key === key) { this.loaded.events = []; this.drawLoaded(); } });
      const pts = myPoints();
      if (!pts) this.loaded.hits = [];
      else call('timeline', pts, from, len, SOON).then((h) => { if (this.loaded.key === key) { this.loaded.hits = h.filter((x) => keyOf(new Date(x.t)) === key); this.drawLoaded(); } })
        .catch(() => { if (this.loaded.key === key) { this.loaded.hits = []; this.drawLoaded(); } });
    }
    this.drawLoaded();
  }
  private drawLoaded() {
    const sky = this.el.querySelector<HTMLElement>('[data-s="sky"]'), hits = this.el.querySelector<HTMLElement>('[data-s="hits"]');
    if (!sky || !hits) return;
    const l = this.loaded;
    if (l.events) sky.innerHTML = l.events.length ? l.events.map(skyRow).join('') : '<li class="legend">No sign changes, stations, lunations or exact aspects on this day.</li>';
    if (l.hits) hits.innerHTML = !myPoints() ? '<li class="legend">Choose your own chart under Me to see transits here.</li>'
      : l.hits.length ? l.hits.map(transitRow).join('') : '<li class="legend">No exact transits to your chart on this day.</li>';
  }
}

