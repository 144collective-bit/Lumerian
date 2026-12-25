// The Calendar page (#p=calendar&cv=month&d=2026-12-20): one place for the person's own events and everything the
// rest of the app knows about time. It keeps the state (view, day, layers, search), loads each range from the worker
// through data.ts, draws a view from views.ts, and opens the editor, the item sheet, the planner and the settings.
import './calendar.css';
import { SIGNS, BODIES } from '../correspondences';
import { geo, type BodyId } from '../ephemeris';
import { ASPECT_TYPES } from '../ephemeris';
import { call } from '../rpc';
import { choose, toast } from '../modal';
import { loadSky, skyData } from '../panel';
import { LAYERS, loadCalPrefs, saveCalPrefs, loadRange, itemsFor, myNatal, natals, clearCache, CHRISM_ABOUT, type CalItem, type CalPrefs, type Layer, type RangeData, type ViewId } from './data';
import { rangeOf, stepOf, titleOf, monthView, weekView, dayView, yearView, lunarView, chartView, agendaView, agendaOut, agendaSay, itemSheet, spanSheet, dayPanel, esc, type ViewCtx, type Chapter } from './views';
import { editorHtml, readEditor, syncEditor } from './editor';
import { plannerHtml, readPlanner, windowsHtml, PRESETS, TEMPLATES, DEFAULT_GOOD } from './planner';
import { icsFor, parseIcs, download } from './ics';
import { addCat, daysBetween, getEvent, isLunar, moveOccurrence, movesWhole, putEvent, removeEvent, shiftsWhole, skipDay, loadEvents, newId, keyOf, isKey, shiftDay, noon, type MyEvent } from './model';
import { blocks, isSearch, joined } from './search';
import { carryEvents, type Target } from './carry';
import { clock } from '../fmt';
import type { TransitSpan, GoodOpts } from './astro';

export interface CalHooks {
  goTo(ms: number): void;
  openDay(key: string): void;
  openTransitAt(ms: number, body: BodyId, natal: string): void;
  openPlanet(arg: string): void;
  openCard(slug: string): void;
  openReading(i: number): void;
  welcome(): void;
  place(): { lat: number; lon: number } | null;
  /** the view and day shown changed: the address follows */
  changed(): void;
  /** the person's own events changed: the sheet and the day page redraw */
  eventsChanged(): void;
}
const VIEWS: { id: ViewId; name: string }[] = [
  { id: 'month', name: 'Month' }, { id: 'week', name: 'Week' }, { id: 'day', name: 'Day' }, { id: 'year', name: 'Year' }, { id: 'lunar', name: 'Lunar' }, { id: 'chart', name: 'My chart' }, { id: 'agenda', name: 'Agenda' },
];
/** The number keys: 1 to 6 as they were before the Day view came, and 7 for the day. */
const KEYS: ViewId[] = ['month', 'week', 'year', 'lunar', 'chart', 'agenda', 'day'];
const isView = (v: string): v is ViewId => VIEWS.some((x) => x.id === v);
const narrowQ = window.matchMedia('(max-width: 720px)');

export class CalendarPage {
  view: ViewId;
  anchor = keyOf(new Date());
  private selected = keyOf(new Date());
  private prefs: CalPrefs = loadCalPrefs();
  private data: RangeData | null = null;
  private items: CalItem[] = [];
  private spans: TransitSpan[] | null = null;
  private query = '';
  private agendaDays = 60;
  /** the search of a year: the days asked for, and the items of each two-month block gone through so far */
  private seek: { from: string; to: string; off: boolean; got: Map<string, { to: string; data: RangeData; items: CalItem[] }>; all: CalItem[] | null } | null = null;
  private seeking = 0;
  private seekAt = '';
  private swiping = false;
  private loadKey = '';
  private built = false;
  private body!: HTMLElement;
  private dialog!: HTMLElement;
  private file!: HTMLInputElement;
  private lastFocus: HTMLElement | null = null;
  private good: GoodOpts = { ...DEFAULT_GOOD };
  private goodDays = 30;

  constructor(private el: HTMLElement, private hooks: CalHooks) {
    this.view = this.prefs.view;
    narrowQ.addEventListener('change', () => { if (!this.el.hidden) this.draw(); });
  }

  /** The address part: "month/2026-12-20". */
  get arg() { return `${this.view}/${this.anchor}`; }

  /** Shows the page at "view/day" (either may be missing). */
  show(arg = '') {
    const [v, d] = arg.split('/');
    if (v && isView(v)) this.view = v;
    if (d && isKey(d)) { this.anchor = d; this.selected = d; }
    if (!this.built) this.build();
    else if (!this.dialog.hidden) this.closeDialog(); // Back from inside a dialog leaves it, too
    this.prefs = loadCalPrefs();
    this.drawTop();
    this.load();
  }
  /** Forget what was worked out, after the chart, the zodiac or the place changed. */
  invalidate() { clearCache(); this.loadKey = ''; this.seek = null; this.seeking++; if (this.built && !this.el.hidden) this.load(); }
  /** Opens the editor on an event of the person's own (or a new one on a day), from elsewhere in the app. */
  openEditor(id: string | null, date?: string) { if (!this.built) this.build(); this.edit(id, date); }
  /** Redraw with the person's events as they are now (changed elsewhere). */
  refresh() {
    const s = this.seek; // the search keeps what it worked out, with the events as they are now
    if (s) { for (const [a, g] of s.got) g.items = itemsFor(g.data, a, g.to); s.all = null; }
    if (this.built && !this.el.hidden && this.data) { this.items = itemsFor(this.data, ...this.range()); this.draw(); }
  }

  // ---------- the frame ----------
  private build() {
    this.built = true;
    this.el.innerHTML = `<div class="page-in cal-page">
      <header class="cal-top">
        <h2>Calendar</h2>
        <div class="segmented cal-views" role="tablist" aria-label="View">${VIEWS.map((v) => `<button role="tab" data-view="${v.id}">${v.name}</button>`).join('')}</div>
        <div class="cal-nav"><button data-step="-1" aria-label="Back">‹</button><h3 class="cal-title" aria-live="polite"></h3><button data-step="1" aria-label="Forward">›</button></div>
        <div class="cal-tools"><button class="cal-find" data-find aria-label="Search the calendar" title="Search (/)"><svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/></svg></button><button data-today>Today</button><button class="primary" data-new>+ Event</button><button data-plan>Plan</button>
          <details class="cal-more"><summary aria-label="More">More</summary><div class="cal-menu"><button data-export>Export the view (.ics)</button><button data-import>Import a calendar file</button><button data-settings>Calendar settings</button><button data-print>Print</button></div></details></div>
        <div class="chips cal-layers" role="group" aria-label="Layers"></div>
      </header>
      <div class="cal-body"></div>
    </div>
    <div class="cal-dialog" role="dialog" aria-modal="true" hidden><div class="cal-dlg-in"><button class="close" data-dlg-close aria-label="Close">×</button><div class="cal-dlg-body"></div></div></div>
    <input type="file" accept=".ics,text/calendar" class="sr" data-file tabindex="-1" aria-hidden="true">`;
    this.body = this.el.querySelector('.cal-body')!;
    this.dialog = this.el.querySelector('.cal-dialog')!;
    this.file = this.el.querySelector('[data-file]')!;
    this.el.addEventListener('click', (e) => void this.onClick(e));
    this.el.addEventListener('input', (e) => this.onInput(e));
    this.el.addEventListener('change', (e) => this.onChange(e));
    this.el.addEventListener('submit', (e) => { e.preventDefault(); void this.onSubmit(e.target as HTMLFormElement); });
    this.el.addEventListener('keydown', (e) => this.onKey(e));
    document.addEventListener('keydown', (e) => this.onGlobalKey(e));
    this.file.addEventListener('change', () => void this.importFile());
    this.swipes();
    let from = { anchor: '', selected: '' }; // where a carried event was taken up, to go back to if it is let go of
    carryEvents(this.el, {
      item: (id) => this.itemOf(id),
      listDay: () => (this.view === 'month' ? this.selected : this.anchor),
      lift: () => { this.swiping = false; from = { anchor: this.anchor, selected: this.selected }; },
      turn: (dir) => this.step(dir),
      when: (it, day, to) => this.movedTo(it, day, to).said,
      drop: (it, day, to) => void this.moveItem(it, day, to, from),
      cancel: () => this.goBack(from),
    });
  }

  private drawTop() {
    this.el.querySelectorAll<HTMLElement>('[data-view]').forEach((b) => { const on = b.dataset.view === this.view; b.classList.toggle('active', on); b.setAttribute('aria-selected', String(on)); });
    this.el.querySelector('.cal-title')!.textContent = titleOf(this.view, this.anchor);
    const me = !!myNatal();
    this.el.querySelector('.cal-layers')!.innerHTML = LAYERS.map((l) => {
      const off = (l.id === 'chrism' || l.id === 'transits') && !me;
      return `<button class="chip${this.prefs.layers[l.id] ? ' on' : ''} L-${l.id}" data-layer-t="${l.id}" aria-pressed="${this.prefs.layers[l.id]}" title="${esc(l.line)}${off ? ' (add your birth chart)' : ''}"><span aria-hidden="true">${l.glyph}</span> ${l.name}</button>`;
    }).join('');
  }

  private range(): [string, string] { return rangeOf(this.view, this.anchor, this.prefs.chartSpan, this.agendaDays); }

  private load() {
    if (this.view === 'agenda' && this.seekAt !== this.anchor) { this.seekAt = this.anchor; this.seek = null; }
    void this.runSeek();
    const [from, to] = this.range(), place = this.view === 'week' || this.view === 'day' ? this.hooks.place() : null;
    const opts = { aspects: this.view !== 'year', spans: this.view === 'chart', place, voc: this.view !== 'year' };
    const key = `${from}|${to}|${JSON.stringify(opts)}`;
    if (key === this.loadKey && this.data) { this.draw(); return; }
    this.loadKey = key;
    this.data = null; this.spans = null;
    this.items = [];
    this.draw();
    // the day view also needs the night before, whose planetary hours run on past midnight
    loadRange(this.view === 'day' ? shiftDay(from, -1) : from, to, opts).then((d) => {
      if (this.loadKey !== key) return;
      this.data = d; this.spans = d.spans;
      this.items = itemsFor(d, from, to);
      this.draw();
    }).catch(() => { if (this.loadKey === key) { this.body.querySelectorAll('.legend').forEach((x) => { x.textContent = 'The calculation did not finish. Try again.'; }); } });
  }

  // ---------- searching the year ----------
  /** Everything worked out for the search so far, once each. */
  private sought(): CalItem[] {
    const s = this.seek; if (!s) return [];
    return s.all ??= joined([...s.got.values()].map((g) => g.items), s.from, s.to);
  }
  private itemOf(id?: string) { return this.items.find((i) => i.id === id) ?? this.sought().find((i) => i.id === id); }
  /** Goes through the year for what is typed: two months at a time, so that what is near shows at once. Later words are
   *  looked for in what has been worked out already. */
  private async runSeek() {
    if (this.view !== 'agenda' || !isSearch(this.query)) { this.seeking++; return; }
    const s = this.seek ??= { from: this.anchor, to: shiftDay(this.anchor, 364), off: false, got: new Map(), all: null };
    const run = ++this.seeking, near = (a: string) => Math.abs(daysBetween(this.anchor, a) + 30);
    for (const [a, b] of blocks(s.from, s.to).filter(([a]) => !s.got.has(a)).sort((x, y) => near(x[0]) - near(y[0]))) {
      const data = await loadRange(a, b, { voc: false }).catch(() => null);
      if (run !== this.seeking || this.seek !== s) return;
      if (!data) { toast('Some of the year could not be searched. Try again.'); return; }
      s.got.set(a, { to: b, data, items: itemsFor(data, a, b) }); s.all = null;
      this.drawSeek();
    }
  }
  /** Redraws what is under the search box, and leaves the box itself alone. */
  private drawSeek() {
    const out = this.body.querySelector<HTMLElement>('.ag-out'), say = this.body.querySelector<HTMLElement>('.ag-say'); if (!out || !say) return;
    const c = this.ctx(), at = out.contains(document.activeElement) ? (document.activeElement as HTMLElement).dataset.item : undefined, text = agendaSay(c);
    out.innerHTML = agendaOut(c);
    if (say.innerHTML !== text) say.innerHTML = text;
    if (at) out.querySelector<HTMLElement>(`[data-item="${CSS.escape(at)}"]`)?.focus({ preventScroll: true });
  }
  /** From any view: the Agenda, with the search box ready. */
  private openSearch() {
    if (this.view !== 'agenda') { this.anchor = keyOf(new Date()); this.setView('agenda'); }
    const q = this.body.querySelector<HTMLInputElement>('[data-query]'); q?.focus(); q?.select();
  }

  private ctx(): ViewCtx {
    const [from, to] = this.range(), s = this.view === 'agenda' ? this.seek : null, parts = s ? blocks(s.from, s.to) : [];
    return { view: this.view, anchor: this.anchor, from, to, today: keyOf(new Date()), selected: this.selected, items: this.items, data: this.data, layers: this.prefs.layers,
      natal: myNatal(), narrow: narrowQ.matches, query: this.query, chartSpan: this.prefs.chartSpan, hasPlace: !!this.hooks.place(), all: this.prefs.monthAll,
      seek: s ? { from: s.from, to: s.to, off: s.off, items: this.sought(), done: parts.filter(([a]) => s.got.has(a)).length, of: parts.length } : undefined };
  }

  private draw() {
    if (this.view === 'agenda' && this.body.classList.contains('v-agenda')) { this.drawSeek(); return; } // the search box stays as it is, with the typing in it
    const c = this.ctx(), focusIn = this.body.contains(document.activeElement) && document.activeElement?.closest('[role="grid"]');
    const scroll = this.body.querySelector<HTMLElement>('[data-scroll]')?.scrollTop, across = this.body.querySelector<HTMLElement>('.cw')?.scrollLeft;
    const html = this.view === 'month' ? monthView(c) : this.view === 'week' ? weekView(c) : this.view === 'day' ? dayView(c) : this.view === 'year' ? yearView(c) : this.view === 'lunar' ? lunarView(c) : this.view === 'chart' ? chartView(c, this.spans) : agendaView(c);
    this.body.className = `cal-body v-${this.view}`;
    this.body.innerHTML = html;
    if (focusIn) this.body.querySelector<HTMLElement>(`[data-day="${this.selected}"][role="gridcell"]`)?.focus();
    const sc = this.body.querySelector<HTMLElement>('[data-scroll]');
    // a new week or day opens at 7 in the morning, or (today, in the day view) two hours before now
    const now = new Date(), early = this.view === 'day' && this.anchor === keyOf(now) ? Math.max(0, now.getHours() - 2) : 7;
    if (sc) sc.scrollTop = scroll ?? Math.max(0, this.view === 'week' ? 7 * 44 - 10 : this.view === 'day' ? early * 56 - 10 : 0);
    // a phone shows part of the week at a time: it opens on the chosen day, and stays where it was moved to
    const wk = this.body.querySelector<HTMLElement>('.cw'), day = wk?.querySelector<HTMLElement>('.cw-h.sel') ?? wk?.querySelector<HTMLElement>('.cw-h.today');
    if (wk) {
      const hidden = day && day.offsetLeft + day.offsetWidth > wk.clientWidth;
      wk.scrollLeft = across ?? (hidden ? day.offsetLeft - (wk.clientWidth - day.offsetWidth) / 2 : 0);
      const keep = () => wk.style.setProperty('--sx', `${wk.scrollLeft}px`); // the hours stay in sight beside the days
      wk.addEventListener('scroll', keep, { passive: true }); keep();
    }
  }

  // ---------- moving about ----------
  private setView(v: ViewId) {
    this.view = v; this.prefs.view = v; saveCalPrefs(this.prefs);
    if (v === 'month' || v === 'week' || v === 'day' || v === 'lunar') this.anchor = this.selected;
    this.drawTop(); this.load(); this.hooks.changed();
  }
  private step(dir: number) {
    this.anchor = stepOf(this.view, this.anchor, dir, this.prefs.chartSpan);
    if (this.view === 'month') this.selected = this.selected.slice(0, 7) === this.anchor.slice(0, 7) ? this.selected : (keyOf(new Date()).slice(0, 7) === this.anchor.slice(0, 7) ? keyOf(new Date()) : this.anchor);
    else this.selected = this.anchor;
    this.drawTop(); this.load(); this.hooks.changed();
  }
  private goToday() { const t = keyOf(new Date()); this.anchor = t; this.selected = t; this.drawTop(); this.load(); this.hooks.changed(); }
  private select(k: string) {
    if (this.view !== 'month') { this.openDayDialog(k); return; }
    const was = this.anchor.slice(0, 7); this.selected = k;
    if (k.slice(0, 7) !== was) { this.anchor = k; this.drawTop(); this.load(); this.hooks.changed(); }
    else this.draw();
  }

  // ---------- input ----------
  private async onClick(e: MouseEvent) {
    const t = e.target as HTMLElement, hit = (s: string) => t.closest<HTMLElement>(s);
    let x: HTMLElement | null;
    if (!hit('.cal-more')) this.el.querySelector<HTMLDetailsElement>('.cal-more')?.removeAttribute('open');
    if (hit('[data-dlg-close]') || t === this.dialog) { this.closeDialog(); return; }
    if ((x = hit('[data-view]'))) return this.setView(x.dataset.view as ViewId);
    if ((x = hit('[data-step]'))) return this.step(Number(x.dataset.step));
    if (hit('[data-today]')) return this.goToday();
    if ((x = hit('[data-layer-t]'))) { const l = x.dataset.layerT as Layer; this.prefs.layers[l] = !this.prefs.layers[l]; saveCalPrefs(this.prefs); if (this.seek) this.seek.off = false; this.drawTop(); this.draw(); return; }
    if (hit('[data-month-all]')) { this.prefs.monthAll = !this.prefs.monthAll; saveCalPrefs(this.prefs); this.draw(); this.body.querySelector<HTMLElement>('[data-month-all]')?.focus({ preventScroll: true }); return; }
    if ((x = hit('[data-new]'))) { e.preventDefault(); return this.edit(null, x.dataset.new || (this.view === 'month' ? this.selected : this.anchor)); }
    if (hit('[data-plan]')) return this.openPlanner();
    if (hit('[data-export]')) return this.exportView();
    if (hit('[data-import]')) { this.file.value = ''; this.file.click(); return; }
    if (hit('[data-settings]')) return this.openSettings();
    if (hit('[data-print]')) { window.print(); return; }
    if (hit('[data-welcome]')) { this.closeDialog(); this.hooks.welcome(); return; }
    if ((x = hit('[data-chartspan]'))) { this.prefs.chartSpan = Number(x.dataset.chartspan); saveCalPrefs(this.prefs); this.drawTop(); this.load(); return; }
    if (hit('[data-find]')) return this.openSearch();
    if (this.seek && hit('[data-seek-off]')) { this.seek.off = true; this.drawSeek(); return; }
    if (this.seek && (x = hit('[data-seek-back], [data-seek-on]'))) {
      const s = this.seek; if (x.matches('[data-seek-back]')) s.from = shiftDay(s.from, -365); else s.to = shiftDay(s.to, 365);
      s.all = null; this.drawSeek(); void this.runSeek();
      this.body.querySelector<HTMLElement>('.ag-say')?.focus({ preventScroll: true }); // the button is gone while it searches
      if (x.matches('[data-seek-back]')) this.el.scrollTo({ top: 0 }); // what is earlier comes in at the top
      return;
    }
    if (hit('[data-more]')) { this.agendaDays += 60; this.load(); return; }
    if ((x = hit('[data-month]'))) { this.anchor = x.dataset.month!; this.selected = x.dataset.month!; this.setView('month'); return; }
    // inside the item sheet, the day dialog and the views
    if ((x = hit('[data-hours]'))) { this.closeDialog(); this.selected = x.dataset.hours!; this.setView('day'); return; }
    if ((x = hit('[data-item]'))) { const it = this.itemOf(x.dataset.item); if (it) this.openItem(it); return; }
    if ((x = hit('[data-span]'))) { const s = this.spans?.find((s) => `span:${s.a}:${s.b}:${s.angle}:${Math.round(s.start / 6e4)}` === x!.dataset.span); if (s) this.openDialog(spanSheet(s), 'item'); return; }
    if ((x = hit('[data-edit]'))) { this.closeDialog(); return this.edit(x.dataset.edit!, x.dataset.occ); }
    if ((x = hit('[data-dup]'))) { const ev = getEvent(x.dataset.dup!); if (ev) { this.closeDialog(); this.edit(null, ev.date, { ...ev, id: newId(), created: undefined, skip: undefined, text: ev.text }); } return; }
    if ((x = hit('[data-del]'))) return this.remove(x.dataset.del!, x.dataset.occ);
    if ((x = hit('[data-go]'))) { this.closeDialog(); this.hooks.goTo(Number(x.dataset.go)); return; }
    if ((x = hit('[data-transit]'))) { const [ms, body, natal] = x.dataset.transit!.split('|'); this.closeDialog(); this.hooks.openTransitAt(Number(ms), body as BodyId, natal); return; }
    if ((x = hit('[data-planet]'))) { this.closeDialog(); this.hooks.openPlanet(x.dataset.planet!); return; }
    if ((x = hit('[data-card]'))) { this.closeDialog(); this.hooks.openCard(x.dataset.card!); return; }
    if ((x = hit('[data-reading]'))) { this.closeDialog(); this.hooks.openReading(Number(x.dataset.reading)); return; }
    if ((x = hit('[data-open-day]'))) { this.closeDialog(); this.hooks.openDay(x.dataset.openDay!); return; }
    if ((x = hit('[data-orrery]'))) { this.closeDialog(); this.hooks.goTo(noon(x.dataset.orrery!).getTime()); return; }
    if ((x = hit('[data-addfrom]'))) { const it = this.itemOf(x.dataset.addfrom); if (it) { this.closeDialog(); this.edit(null, it.date, this.fromItem(it)); } return; }
    if ((x = hit('[data-spanadd]'))) { const [a, b, angle, s, en] = x.dataset.spanadd!.split('|'); this.closeDialog(); this.edit(null, keyOf(new Date(Number(s))), this.fromSpan(a as BodyId, b, Number(angle), Number(s), Number(en))); return; }
    if ((x = hit('[data-preset]'))) { const p = PRESETS.find((p) => p.id === x!.dataset.preset)!; this.good = { ...DEFAULT_GOOD, phase: 'any', direct: [], noEclipse: false, ...p.o, signs: p.o.signs ?? [] }; this.openPlanner(true); return; }
    if ((x = hit('[data-book]'))) { const [s, en] = x.dataset.book!.split('|').map(Number); this.book(s, en); return; }
    if ((x = hit('[data-tpl]'))) return this.useTemplate(x.dataset.tpl!);
    if ((x = hit('[data-ed-cancel]'))) { this.closeDialog(); return; }
    if ((x = hit('[data-ed-del]'))) { const id = this.dialog.dataset.editing; if (id) return this.remove(id, this.dialog.dataset.occ); return; }
    if ((x = hit('[data-ed-dup]'))) { const f = this.dialog.querySelector<HTMLFormElement>('form.ed'); const base = getEvent(this.dialog.dataset.editing ?? ''); if (f && base) { const r = readEditor(f, base); if (typeof r !== 'string') this.edit(null, r.date, { ...r, id: newId(), created: undefined, skip: undefined }); } return; }
    // a day in a grid
    if ((x = hit('[data-day]')) && !hit('.cal-dialog')) {
      if (this.view === 'week' && x.classList.contains('cw-h')) { this.selected = x.dataset.day!; this.setView('day'); return; }
      if (this.view === 'year') { this.anchor = x.dataset.day!; this.selected = x.dataset.day!; this.setView('month'); return; }
      if (this.view === 'agenda') { this.hooks.openDay(x.dataset.day!); return; }
      this.select(x.dataset.day!);
      return;
    }
    if ((x = hit('.cw-col')) && (this.view === 'week' || this.view === 'day') && !hit('button')) {
      // a tap on an empty hour of the week or the day: a new event at that hour
      const r = x.getBoundingClientRect(), h = Math.max(0, Math.min(23, Math.floor((e.clientY - r.top) / (this.view === 'day' ? 56 : 44))));
      this.edit(null, x.dataset.col!, { id: newId(), date: x.dataset.col!, time: `${String(h).padStart(2, '0')}:00`, end: `${String((h + 1) % 24).padStart(2, '0')}:00`, text: '' });
    }
  }
  private onInput(e: Event) {
    const t = e.target as HTMLInputElement;
    if (t.matches('[data-query]')) {
      this.query = t.value; if (this.seek) this.seek.off = false;
      void this.runSeek(); this.drawSeek();
    }
    const f = t.closest<HTMLFormElement>('form.ed'); if (f) syncEditor(f);
  }
  private onChange(e: Event) {
    const t = e.target as HTMLInputElement;
    const f = t.closest<HTMLFormElement>('form.ed');
    if (f) { syncEditor(f); if (t.name === 'remind' && t.value !== '') void this.askNotify(); }
    if (t.matches('[data-person]')) { const ids = [...this.dialog.querySelectorAll<HTMLInputElement>('[data-person]')].filter((i) => i.checked).map((i) => i.dataset.person!); this.prefs.people = ids; saveCalPrefs(this.prefs); this.invalidate(); }
    if (t.matches('[data-chrism-remind]')) { this.prefs.chrismRemind = t.checked; saveCalPrefs(this.prefs); if (t.checked) void this.askNotify(); }
  }
  private onKey(e: KeyboardEvent) {
    const t = e.target as HTMLElement;
    if (e.key === 'Escape' && !this.dialog.hidden) { e.preventDefault(); this.closeDialog(); return; }
    if (!this.dialog.hidden && e.key === 'Tab') this.trap(e);
    if (!t.matches('[role="gridcell"]')) return;
    const k = t.dataset.day!, move = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key];
    if (move) { e.preventDefault(); this.select(shiftDay(k, move)); this.body.querySelector<HTMLElement>(`[data-day="${this.selected}"][role="gridcell"]`)?.focus(); return; }
    if (e.key === 'Enter') { e.preventDefault(); this.hooks.openDay(k); }
    else if (e.key === ' ') { e.preventDefault(); this.select(k); }
    else if (e.key === 'Home') { e.preventDefault(); this.select(shiftDay(k, -((noon(k).getDay() + 6) % 7))); }
    else if (e.key === 'End') { e.preventDefault(); this.select(shiftDay(k, 6 - ((noon(k).getDay() + 6) % 7))); }
  }
  /** Keys that work anywhere on the page (not while typing, or with a dialog open). */
  private onGlobalKey(e: KeyboardEvent) {
    if (e.key === 'Escape' && !this.el.hidden && !this.dialog.hidden && !e.defaultPrevented) { e.preventDefault(); this.closeDialog(); return; } // the focus had left the dialog
    if (this.el.hidden || !this.dialog.hidden || e.altKey || e.ctrlKey || e.metaKey) return;
    const t = e.target as HTMLElement | null;
    if (t?.closest?.('input, textarea, select, [contenteditable]')) return;
    if (e.key === 'PageUp' || (e.key === 'ArrowLeft' && !t?.matches?.('[role="gridcell"]'))) { e.preventDefault(); this.step(-1); }
    else if (e.key === 'PageDown' || (e.key === 'ArrowRight' && !t?.matches?.('[role="gridcell"]'))) { e.preventDefault(); this.step(1); }
    else if (e.key === 'n' || e.key === 'N') { e.preventDefault(); this.edit(null, this.view === 'month' ? this.selected : this.anchor); }
    else if (e.key === '/') { e.preventDefault(); this.openSearch(); }
    else if (e.key === 't' || e.key === 'T') { e.preventDefault(); this.goToday(); }
    else if (/^[1-7]$/.test(e.key)) { e.preventDefault(); this.setView(KEYS[Number(e.key) - 1]); }
  }
  /** Swiping left or right steps the month, day, year or lunation; not the week, which scrolls sideways on a phone. */
  private swipes() {
    let x0 = 0, y0 = 0;
    this.el.addEventListener('touchstart', (e) => { const t = e.target as HTMLElement; this.swiping = e.touches.length === 1 && ['month', 'day', 'year', 'lunar'].includes(this.view) && !!t.closest('.cal-body') && !t.closest('input, textarea, .cal-dialog'); x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
    this.el.addEventListener('touchend', (e) => {
      if (!this.swiping) return; this.swiping = false;
      const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0;
      if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.6) this.step(dx < 0 ? 1 : -1);
    });
  }

  // ---------- dialogs ----------
  private openDialog(html: string, kind: string) {
    if (this.dialog.hidden) this.lastFocus = document.activeElement as HTMLElement | null;
    this.dialog.dataset.kind = kind;
    this.dialog.querySelector('.cal-dlg-body')!.innerHTML = html;
    this.dialog.hidden = false;
    document.body.classList.add('cal-dlg-open');
    requestAnimationFrame(() => (this.dialog.querySelector<HTMLElement>('input:not([type=hidden]):not([type=radio]):not([type=checkbox]), .btn-row .primary, button:not(.close)') ?? this.dialog.querySelector<HTMLElement>('.close'))?.focus());
  }
  private closeDialog() {
    if (this.dialog.hidden) return;
    this.dialog.hidden = true; delete this.dialog.dataset.editing; delete this.dialog.dataset.occ;
    document.body.classList.remove('cal-dlg-open');
    this.lastFocus?.focus?.();
  }
  private trap(e: KeyboardEvent) {
    const f = [...this.dialog.querySelectorAll<HTMLElement>('button, input, select, textarea, a[href], summary')].filter((x) => !x.hasAttribute('disabled') && x.offsetParent !== null);
    if (!f.length) return;
    if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
    else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
  }

  private openItem(it: CalItem) {
    const chapters = (): Chapter[] => {
      const sky = skyData(); if (!sky) return [];
      const r = it.ref, out: Chapter[] = [];
      if (r.sign !== undefined) out.push(...(sky.sign[SIGNS[r.sign].name] ?? []));
      if (r.body) out.push(...(sky.body[r.body] ?? []));
      return out.filter((c, i) => out.findIndex((d) => d.b === c.b && d.c === c.c) === i);
    };
    this.openDialog(itemSheet(it, chapters()), 'item');
    if (!skyData()) loadSky(() => { if (!this.dialog.hidden && this.dialog.dataset.kind === 'item') this.openDialog(itemSheet(it, chapters()), 'item'); });
  }
  /** The month view's day panel, in a sheet, for the other views. */
  private openDayDialog(k: string) {
    const c = this.ctx(), list = k >= c.from && k <= c.to ? this.items.filter((it) => it.date <= k && it.last >= k) : [];
    this.openDialog(`<section class="dp">${dayPanel({ ...c, selected: k }, k, list)}</section>`, 'day');
  }

  // ---------- the person's own events ----------
  /** Opens the editor: on an event of the person's own (and, for a repeat, the day it was opened on), or a new one. */
  private edit(id: string | null, date: string | undefined, preset?: MyEvent) {
    const base = id ? getEvent(id) : null, day = date && isKey(date) ? date : keyOf(new Date());
    const ev: MyEvent = base ?? preset ?? { id: newId(), date: day, time: null, text: '' };
    this.openDialog(editorHtml(ev, !base, !!myNatal()), 'editor');
    if (base) this.dialog.dataset.editing = base.id; else delete this.dialog.dataset.editing;
    if (base?.repeat && date && isKey(date)) this.dialog.dataset.occ = date; else delete this.dialog.dataset.occ;
    this.dialog.dataset.draft = JSON.stringify(ev);
    const f = this.dialog.querySelector<HTMLFormElement>('form.ed')!;
    syncEditor(f);
    f.querySelector<HTMLInputElement>('[name=text]')?.focus();
  }
  private async onSubmit(f: HTMLFormElement) {
    if (f.matches('form.pl-form')) return this.findTimes(f);
    if (!f.matches('form.ed')) return;
    const editing = this.dialog.dataset.editing, base: MyEvent = editing ? getEvent(editing)! : JSON.parse(this.dialog.dataset.draft ?? '{}');
    // a category made here first
    const name = (f.elements.namedItem('catname') as HTMLInputElement | null)?.value.trim();
    if (name) { const c = addCat(name, (f.elements.namedItem('catcolor') as HTMLInputElement).value); const r = f.querySelector<HTMLInputElement>('input[name=cat]:checked'); if (r) r.checked = false; f.insertAdjacentHTML('beforeend', `<input type="hidden" name="cat" value="${esc(c.id)}">`); }
    const r = readEditor(f, base);
    const err = f.querySelector<HTMLElement>('[data-err]')!;
    if (typeof r === 'string') { err.textContent = r; err.hidden = false; return; }
    const occ = this.dialog.dataset.occ;
    if (editing && base.repeat && occ) {
      const only = await choose('Change only this day, or every time it repeats?', 'Every time', 'Only this day', true);
      if (only === null) return;
      if (only === false) {
        // one day changed: taken out of the repeat, and kept as an event of its own
        const was = getEvent(editing)!, one = newId();
        skipDay(editing, occ);
        putEvent({ ...r, id: one, date: r.date === base.date ? occ : r.date, repeat: undefined, skip: undefined, created: undefined });
        this.closeDialog(); this.eventsChanged(); this.offerUndo(`Changed “${r.text}” for this day`, () => { removeEvent(one); putEvent(was); }); return;
      }
    }
    const was = editing ? getEvent(editing) : null;
    putEvent(r);
    this.closeDialog(); this.eventsChanged();
    this.offerUndo(was ? `Saved “${r.text}”` : `Added “${r.text}”`, () => { if (was) putEvent(was); else removeEvent(r.id); });
    if (!editing && (r.date < this.range()[0] || r.date > this.range()[1]) && this.view !== 'agenda') { this.anchor = r.date; this.selected = r.date; this.drawTop(); this.load(); this.hooks.changed(); }
  }
  /** Where an event carried from one day to a target would begin, and that in words. */
  private movedTo(it: CalItem, from: string, to: Target): { day: string; time?: string; said: string } {
    // the day it was taken from goes to the day chosen: an event over several days keeps its length
    const day = to.start === undefined ? shiftDay(it.date, daysBetween(from, to.day)) : keyOf(new Date(to.start));
    const say = (k: string) => noon(k).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' });
    const last = it.allDay && it.last > it.date ? ` – ${say(shiftDay(day, daysBetween(it.date, it.last)))}` : '';
    return { day, time: to.start === undefined ? undefined : timeOf(to.start), said: `${say(day)}${last}${to.start === undefined ? '' : `, ${clock(to.start)}`}` };
  }
  private goBack(to: { anchor: string; selected: string }) {
    if (this.anchor === to.anchor) return;
    this.anchor = to.anchor; this.selected = to.selected; this.drawTop(); this.load(); this.hooks.changed();
  }
  /** Moves an event let go on another day or hour: a repeating one asks whether every time moves. Offers to undo. */
  private async moveItem(it: CalItem, from: string, target: Target, back: { anchor: string; selected: string }) {
    const ev = it.ref.eventId ? getEvent(it.ref.eventId) : null; if (!ev) { this.goBack(back); return; }
    const to = this.movedTo(it, from, target), was = it.allDay ? undefined : timeOf(it.start), time = to.time === was ? undefined : to.time;
    if (to.day === it.date && !time) { this.goBack(back); return; }
    let whole = false;
    if (to.day === it.date ? shiftsWhole(ev) : movesWhole(ev)) {
      const all = await choose(`Move “${ev.text}” on this day only, or every time it repeats?`, 'Every time', 'This day only', true);
      if (all === null) { this.goBack(back); return; }
      whole = all;
    }
    const o = { ev, date: it.date, last: it.last, start: it.start, stop: it.end, allDay: it.allDay, time: was ?? null, end: was && (ev.end || ev.exact) ? timeOf(it.end) : null };
    const done = moveOccurrence(o, to.day, whole, time); if (!done) { this.goBack(back); return; }
    const view = this.view;
    if (view === 'month') this.selected = target.day;
    this.eventsChanged(); this.hooks.changed();
    this.offerUndo(whole ? `Moved every “${ev.text}”: this one is now ${to.said}` : `Moved “${ev.text}” to ${to.said}${isLunar(ev.repeat) ? '; the others still follow the Moon' : ''}`,
      () => { done.undo(); if (this.view !== view) return; if (this.anchor === back.anchor) this.selected = back.selected; else this.goBack(back); });
  }
  private async remove(id: string, occ?: string) {
    const ev = getEvent(id); if (!ev) return;
    if (ev.repeat && occ) {
      const all = await choose(`Delete “${ev.text}” on this day only, or every time it repeats?`, 'Every time', 'This day only', true);
      if (all === null) return;
      if (!all) { skipDay(id, occ); this.closeDialog(); this.eventsChanged(); this.offerUndo('Removed from this day', () => putEvent(ev)); return; }
    }
    removeEvent(id);
    this.closeDialog(); this.eventsChanged();
    this.offerUndo(`Deleted “${ev.text}”`, () => putEvent(ev));
  }
  private offerUndo(text: string, undo: () => void) { toast(text, 7000, { label: 'Undo', run: () => { undo(); this.eventsChanged(); } }); }
  private eventsChanged() { this.refresh(); this.hooks.eventsChanged(); }

  /** An event made from an item of the sky (or anything else on the calendar), linked back to it. */
  private fromItem(it: CalItem): MyEvent {
    const ev: MyEvent = { id: newId(), date: it.date, time: it.allDay ? null : timeOf(it.start), text: it.title, cat: it.layer === 'chrism' ? 'ritual' : 'personal', remind: 60 };
    if (!it.allDay && it.end > it.start && it.last === it.date) ev.end = timeOf(it.end);
    if (it.allDay && it.last > it.date) ev.endDate = it.last;
    if (it.ref.body) ev.link = { kind: 'planet', id: it.ref.body, label: `${BODIES[it.ref.body].name}’s page` };
    if (it.ref.card) ev.link = { kind: 'card', id: it.ref.card, label: 'The card' };
    return ev;
  }
  private fromSpan(a: BodyId, b: string, angle: number, s: number, e: number): MyEvent {
    const type = ASPECT_TYPES.find((x) => x.angle === angle)!, name = b === 'asc' ? 'Ascendant' : b === 'mc' ? 'Midheaven' : BODIES[b as BodyId].name;
    return { id: newId(), date: keyOf(new Date(s)), time: null, endDate: keyOf(new Date(e)), text: `${BODIES[a].name} ${type.name.toLowerCase()} my ${name}`, cat: 'personal', link: { kind: 'planet', id: a, label: `${BODIES[a].name}’s page` } };
  }

  // ---------- planning ----------
  /** The planner; with `run`, it searches at once (after a preset is chosen). */
  private openPlanner(run = false) {
    this.openDialog(plannerHtml(this.good, this.goodDays, !!this.hooks.place(), !!myNatal()), 'planner');
    if (run) { const f = this.dialog.querySelector<HTMLFormElement>('form.pl-form'); if (f) void this.findTimes(f); }
  }
  private async findTimes(f: HTMLFormElement) {
    const { o, days } = readPlanner(f); this.good = o; this.goodDays = days;
    const out = this.dialog.querySelector<HTMLElement>('.pl-out')!; out.innerHTML = '<p class="legend">Searching the sky…</p>';
    const me = myNatal(), place = this.hooks.place(), from = Date.now();
    try {
      const w = await call('goodTimes', o, from, days, { place, points: me?.points ?? null, sun: me?.sun ?? null, moon: me?.moon ?? null });
      out.innerHTML = windowsHtml(w, (t) => Math.floor(geo('moon', new Date(t)).lon / 30));
    } catch { out.innerHTML = '<p class="legend">The search did not finish. Try a shorter stretch.</p>'; }
  }
  private book(s: number, e: number) {
    const sameDay = keyOf(new Date(s)) === keyOf(new Date(e - 1)), dur = e - s;
    const end = sameDay ? (dur > 2 * 36e5 ? s + 36e5 : e) : s + 36e5;
    this.edit(null, keyOf(new Date(s)), { id: newId(), date: keyOf(new Date(s)), time: timeOf(roundUp(s)), end: timeOf(roundUp(end)), text: '', remind: 60, notes: `A good time, found by: ${describe(this.good)}.` });
  }
  private useTemplate(id: string) {
    const t = TEMPLATES.find((x) => x.id === id)!, me = myNatal();
    const ev = t.make(keyOf(new Date()), me ? { date: me.birth.date } : null);
    this.closeDialog();
    this.edit(null, ev.date, ev);
  }

  // ---------- settings, export, import ----------
  private openSettings() {
    const all = natals(), sel = this.prefs.people;
    this.openDialog(`<div class="cal-set"><h3>Calendar settings</h3>
      <h4>People</h4><p class="note">Birthdays, solar returns and Jupiter and Saturn returns for the charts you choose. Your own is always shown.</p>
      ${all.length ? all.map((n) => `<label class="switch"><input type="checkbox" data-person="${esc(n.birth.id)}"${n.me || sel === null || sel.includes(n.birth.id) ? ' checked' : ''}${n.me ? ' disabled' : ''}><span>${esc(n.birth.name)}${n.me ? ' <small>you</small>' : ''}</span></label>`).join('') : '<p class="legend">No saved charts yet.</p><div class="btn-row"><button data-welcome>Add a birth chart</button></div>'}
      <h4>The Chrism</h4><p class="is-about">${esc(CHRISM_ABOUT)}</p>
      <label class="switch"><input type="checkbox" data-chrism-remind${this.prefs.chrismRemind ? ' checked' : ''}${myNatal() ? '' : ' disabled'}><span>Remind me as each window begins${myNatal() ? '' : ' <small>add your chart first</small>'}</span></label>
      <h4>Keys</h4><p class="note">1–6 switch views · ← → step back and forward · T today · N new event · / search · in the month: arrow keys move between days, Enter opens the day page.</p></div>`, 'settings');
  }
  private exportView() {
    const [from, to] = this.range(), items = this.items.filter((it) => this.prefs.layers[it.layer] && !it.id.startsWith('mi:'));
    if (!items.length) { toast('Nothing on the layers shown to export'); return; }
    const { text, count } = icsFor(items, loadEvents(), Date.now(), `Lumerian ${titleOf(this.view, this.anchor)}`);
    download(text, `lumerian-${this.view}-${from}-to-${to}.ics`);
    toast(`${count} entries saved as a calendar file. Your repeating events keep repeating there.`, 4200);
  }
  private async importFile() {
    const f = this.file.files?.[0]; if (!f) return;
    if (f.size > 4 * 1024 * 1024) { toast('That file is too large to import'); return; }
    const { events, simplified, skipped } = parseIcs(await f.text());
    if (!events.length) { toast('No events found in that file'); return; }
    const known = new Set(loadEvents().map((e) => e.id)), again = events.filter((e) => known.has(e.id)).length;
    const ok = await choose(`Import ${events.length} event${events.length === 1 ? '' : 's'} from “${f.name}”?${again ? ` ${again} were imported before and will be updated.` : ''}${simplified ? ` ${simplified} repeat in ways Lumerian keeps simpler (for example on several weekdays): they will repeat on their first day’s pattern.` : ''}${skipped ? ` ${skipped} could not be read.` : ''}`, 'Import', 'Cancel');
    if (!ok) return;
    for (const e of events) putEvent({ ...e, cat: e.cat ?? 'personal' });
    this.eventsChanged();
    const first = events.map((e) => e.date).sort().find((d) => d >= keyOf(new Date())) ?? events[0].date;
    this.anchor = first; this.selected = first; this.drawTop(); this.load(); this.hooks.changed();
    toast(`${events.length} event${events.length === 1 ? '' : 's'} imported`);
  }
  private async askNotify() {
    if (!('Notification' in window) || Notification.permission !== 'default') return;
    try { await Notification.requestPermission(); } catch { /* in-app reminders only */ }
  }
}

const pad = (n: number) => String(n).padStart(2, '0');
const timeOf = (t: number) => { const d = new Date(t); return `${pad(d.getHours())}:${pad(d.getMinutes())}`; };
const roundUp = (t: number) => Math.ceil(t / (5 * 60000)) * 5 * 60000;
function describe(o: GoodOpts): string {
  const p: string[] = [];
  if (o.phase !== 'any') p.push(`a ${o.phase} Moon`);
  if (o.notVoid) p.push('the Moon not void');
  if (o.signs.length) p.push(`the Moon in ${o.signs.map((s) => SIGNS[s].name).join(' or ')}`);
  if (o.direct.length) p.push(`${o.direct.map((b) => BODIES[b].name).join(', ')} direct`);
  if (o.noEclipse) p.push('clear of eclipses');
  if (o.hour) p.push(`the hour of ${BODIES[o.hour].name}`);
  if (o.noHard) p.push('no hard transits to my chart');
  if (o.chrism) p.push('my Chrism window');
  return p.join(', ') || 'any time';
}
