// The "Me" sheet: one person's chart, journal, calendar and readings in one place.
// Everything is kept on this device under `orrery.profile` (and the existing journal, chart and
// reading stores), and syncs with the rest when the person is signed in.
import { geo, ASPECT_TYPES, type BodyId } from './ephemeris';
import { BODIES, SIGNS, DECK, signOf, formatDegree } from './correspondences';
import { transitReading } from './lore';
import { buildChart, transitAspects, natalPoints, loadStore, type Chart, type Birth } from './natal';
import { call } from './rpc';
import { hc } from './fmt';
import { ask, toast } from './modal';
import type { SkyEvent, TimelineHit } from './compute';

export interface MyEvent { id: string; date: string; time: string | null; text: string }
export interface Profile { name: string; me: string | null; starred: string[]; events: MyEvent[] }
const KEY = 'orrery.profile';

export function loadProfile(): Profile {
  try {
    const p = JSON.parse(localStorage.getItem(KEY) ?? '{}') ?? {};
    return { name: typeof p.name === 'string' ? p.name : '', me: p.me ?? null, starred: Array.isArray(p.starred) ? p.starred : [], events: Array.isArray(p.events) ? p.events : [] };
  } catch { return { name: '', me: null, starred: [], events: [] }; }
}
export function saveProfile(p: Profile) { try { localStorage.setItem(KEY, JSON.stringify(p)); } catch { /* storage unavailable */ } }
export function isStarred(slug: string) { return loadProfile().starred.includes(slug); }
export function toggleStar(slug: string): boolean {
  const p = loadProfile(), on = !p.starred.includes(slug);
  p.starred = on ? [slug, ...p.starred] : p.starred.filter((s) => s !== slug);
  saveProfile(p);
  return on;
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
const pad = (n: number) => String(n).padStart(2, '0');
const keyOf = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const noon = (key: string) => new Date(key + 'T12:00:00');
const hex = (c: number) => '#' + c.toString(16).padStart(6, '0');
const loadJson = <T>(k: string, d: T): T => { try { return JSON.parse(localStorage.getItem(k) ?? '') ?? d; } catch { return d; } };
const SPREAD_NAMES: Record<string, string> = { one: 'One card', three: 'Three cards', celtic: 'Celtic Cross' };
const WEEK = (() => { const f = new Intl.DateTimeFormat(undefined, { weekday: 'narrow' }); return [...Array(7)].map((_, i) => f.format(new Date(2024, 0, 1 + i))); })(); // Monday first

interface Hooks {
  goTo(ms: number): void;
  openChart(id: string | 'new'): void;
  setMe(id: string | null): void;
  openReading(index: number): void;
  openCard(slug: string): void;
  openAccount(): void;
  openDay(ms: number): void;
  openTransitAt(ms: number, body: BodyId, natal: string): void;
  journalChanged(): void;
  signedIn(): string | null;
  transitAlerts(): boolean;
  enableTransitAlerts(): Promise<boolean>;
}

/** The planets whose exact transits are worth announcing (the Moon moves too fast to be news). */
const SOON: BodyId[] = ['sun', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto', 'chiron'];
const SEEN = 'orrery.transits.seen';
const hitId = (h: TimelineHit) => `${h.a}|${h.b}|${h.angle}|${Math.round(h.t / 3600000)}`;
/** "Today 14:20", "Tomorrow 09:05", "Fri 18:40" or "12 Mar", measured against `now`. */
export function whenLabel(t: number, now: number): string {
  const day = (ms: number) => { const d = new Date(ms); return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(); };
  const diff = Math.round((day(t) - day(now)) / 864e5), time = new Date(t).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit', ...hc() });
  if (diff === 0) return `Today ${time}`;
  if (diff === 1) return `Tomorrow ${time}`;
  if (diff === -1) return `Yesterday ${time}`;
  if (diff > 1 && diff < 7) return `${new Date(t).toLocaleDateString(undefined, { weekday: 'short' })} ${time}`;
  return new Date(t).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
}
/** "in 3 h", "in 2 days", "within the hour", "just exact", "6 h ago". */
export function inLabel(t: number, now: number): string {
  const m = (t - now) / 60000, a = Math.abs(m);
  if (a < 50) return m >= 0 ? 'within the hour' : 'just exact';
  const v = a < 36 * 60 ? `${Math.round(a / 60)} h` : `${Math.round(a / 1440)} days`;
  return m >= 0 ? `in ${v}` : `${v} ago`;
}

export class ProfileSheet {
  tab: 'me' | 'transits' | 'journal' | 'calendar' | 'readings' = 'me';
  private transitsKey = '';
  private transitData: { soon: TimelineHit[]; year: TimelineHit[] } | null = null;
  private month = new Date();
  private day = keyOf(new Date());
  private query = '';
  private openEntry: string | null = null;
  private monthEvents: { key: string; events: SkyEvent[] } | null = null;
  private monthTransits: { key: string; hits: TimelineHit[] } | null = null;
  private date = new Date();
  private upcomingKey = '';
  private upcoming: TimelineHit[] | null = null;
  private badgeIds: string[] = [];

  constructor(private el: HTMLElement, private tabs: HTMLElement, private hooks: Hooks) {
    tabs.addEventListener('click', (e) => { const b = (e.target as HTMLElement).closest<HTMLElement>('button[data-tab]'); if (b) this.show(b.dataset.tab as ProfileSheet['tab']); });
    el.addEventListener('click', (e) => void this.onClick(e));
    el.addEventListener('input', (e) => this.onInput(e));
    el.addEventListener('submit', (e) => { e.preventDefault(); this.addEvent(e.target as HTMLFormElement); });
    el.addEventListener('change', (e) => {
      const t = e.target as HTMLSelectElement;
      if (t.dataset.act === 'me') { const p = loadProfile(); p.me = t.value || null; saveProfile(p); this.hooks.setMe(p.me); this.render(); }
    });
  }

  show(tab: ProfileSheet['tab']) {
    this.tab = tab;
    this.tabs.querySelectorAll('button').forEach((b) => b.classList.toggle('active', b.dataset.tab === tab));
    this.render();
  }
  refresh(date: Date) { this.date = date; }

  /** The chart marked as "me", if there is one. */
  myBirth(): Birth | null {
    const p = loadProfile(), store = loadStore();
    // someone with a single chart is taken to be its owner until they say otherwise
    if (!p.me && store.charts.length === 1) { p.me = store.charts[0].id; saveProfile(p); this.hooks.setMe(p.me); }
    return store.charts.find((c) => c.id === p.me) ?? null;
  }
  private myChart(): Chart | null { const b = this.myBirth(); return b ? buildChart(b, loadStore().system) : null; }

  render() {
    const title = document.getElementById('me-title'); if (title) title.textContent = loadProfile().name || 'Me';
    if (this.tab === 'me') { this.el.innerHTML = this.meHtml(); this.loadUpcoming(); }
    else if (this.tab === 'transits') { this.el.innerHTML = this.transitsShell(); this.loadTransits(); }
    else if (this.tab === 'journal') { this.el.innerHTML = this.journalShell(); this.drawJournal(); }
    else if (this.tab === 'calendar') { this.el.innerHTML = this.calendarHtml(); this.loadMonth(); }
    else this.el.innerHTML = this.readingsHtml();
  }

  // ---------- me ----------
  private meHtml(): string {
    const c = this.myChart(), p = loadProfile(), store = loadStore(), user = this.hooks.signedIn();
    const journal = loadJson<Record<string, string>>('orrery.journal', {}), readings = loadJson<unknown[]>('orrery.readings', []);
    const head = `<div class="me-head"><input class="me-name" data-act="name" maxlength="40" placeholder="Your name" value="${esc(p.name)}" aria-label="Your name">
      <p class="note">${user ? `Signed in as ${esc(user)}. Everything here syncs to your account.` : 'Kept on this device. <button class="link" data-act="account">Sign in to back it up and sync</button>'}</p></div>`;
    const stats = `<div class="me-stats"><button data-tab-go="journal"><b>${Object.keys(journal).length}</b><span>journal entries</span></button>
      <button data-tab-go="calendar"><b>${p.events.length}</b><span>events</span></button><button data-tab-go="readings"><b>${readings.length}</b><span>readings</span></button>
      <button data-tab-go="readings"><b>${p.starred.length}</b><span>starred cards</span></button></div>`;
    if (!store.charts.length) {
      return head + `<section class="me-empty"><h3>Your chart</h3><p>Cast your birth chart to see your Sun, Moon and Rising here, and how today’s sky touches them.</p>
        <div class="btn-row"><button class="primary" data-act="cast">Cast my chart</button></div></section>` + stats;
    }
    const pick = `<label class="field">This is my chart<select data-act="me"><option value="">Choose…</option>${store.charts.map((b) => `<option value="${b.id}" ${b.id === p.me ? 'selected' : ''}>${esc(b.name)}</option>`).join('')}</select></label>`;
    if (!c) return head + `<section><h3>Your chart</h3><p class="note">Which of the saved charts is yours? Its Sun, Moon and Rising will appear here.</p>${pick}<div class="btn-row"><button data-act="cast">Cast a new chart</button></div></section>` + stats;
    const place = (id: BodyId | 'asc', lon: number | null) => {
      if (lon === null) return `<div class="big3"><span class="g">AC</span><b>Rising</b><span class="s">needs a birth time</span></div>`;
      const s = signOf(lon), name = id === 'asc' ? 'Rising' : BODIES[id].name;
      return `<button class="big3" data-sign-go="${SIGNS.indexOf(s)}"><span class="g">${id === 'asc' ? s.glyph : BODIES[id].glyph}</span><b>${name}</b><span class="s">${s.glyph} ${s.name} <small>${formatDegree(lon)}</small></span></button>`;
    };
    const lon = (id: BodyId) => c.placements.find((x) => x.id === id)!.lon;
    const { aspects } = transitAspects(c, this.date);
    const top = aspects.filter((a) => a.a !== 'moon').slice(0, 5);
    const label = (id: string) => (id in BODIES ? BODIES[id as BodyId].name : id === 'asc' ? 'Ascendant' : id === 'mc' ? 'Midheaven' : id);
    const today = top.length
      ? `<ul class="rows">${top.map((a) => `<li><button data-act="chart"><span class="ev-g" style="color:${hex(a.type.color)}">${BODIES[a.a as BodyId]?.glyph ?? ''} ${a.type.glyph} ${BODIES[a.b as BodyId]?.glyph ?? a.b.toUpperCase()}</span><span class="ev-t">${label(a.a)} ${a.type.name.toLowerCase()} your ${label(a.b)}</span><span class="p">${a.orb.toFixed(1)}°</span></button></li>`).join('')}</ul>`
      : '<p class="note">No major transits to your chart within orb right now.</p>';
    return head + `<section class="me-chart"><div class="big3-row">${place('sun', lon('sun'))}${place('moon', lon('moon'))}${place('asc', c.asc)}</div>
        <p class="note centre">${esc(c.birth.name)} · ${noon(c.birth.date).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' })}${c.birth.time ? ` at ${c.birth.time}` : ''} · ${esc(c.birth.place.split(',')[0])}</p>
        <div class="btn-row centre"><button data-act="chart">Open my chart</button><button data-act="others">Other charts</button></div></section>
      <section><h3>Your sky today</h3>${today}</section>
      <section class="upcoming"><h3>Coming up <small>exact transits, next 7 days</small></h3><ul class="rows tlist" data-s="upcoming"><li class="legend">Calculating…</li></ul>
        <div class="up-foot" data-s="up-foot"></div></section>${stats}<section><h3>Settings</h3>${pick}</section>`;
  }

  // ---------- coming up ----------
  private loadUpcoming() {
    const c = this.myChart(); if (!c) return;
    const now = this.date.getTime(), from = this.transitsKeyFrom() - 864e5, key = `${c.birth.id}${from}${loadStore().system}`;
    const draw = () => this.drawUpcoming(now);
    if (key === this.upcomingKey && this.upcoming) { draw(); return; }
    this.upcomingKey = key; this.upcoming = null;
    call('timeline', natalPoints(c), from, 9, SOON).then((hits) => {
      if (this.upcomingKey !== key) return;
      this.upcoming = hits;
      if (this.tab === 'me') draw();
    }).catch(() => { const u = this.el.querySelector('[data-s="upcoming"]'); if (u) u.innerHTML = '<li class="legend">The transits could not be calculated.</li>'; });
  }
  private drawUpcoming(now: number) {
    const list = this.el.querySelector<HTMLElement>('[data-s="upcoming"]'), foot = this.el.querySelector<HTMLElement>('[data-s="up-foot"]');
    if (!list || !foot || !this.upcoming) return;
    // a transit stays "coming up" until twelve hours after it is exact
    const hits = this.upcoming.filter((h) => h.t >= now - 12 * 3600000 && h.t < now + 7 * 864e5);
    const label = (id: string) => (id === 'asc' ? 'Ascendant' : id === 'mc' ? 'Midheaven' : BODIES[id as BodyId]?.name ?? id);
    const glyph = (id: string) => (id === 'asc' ? 'AC' : id === 'mc' ? 'MC' : BODIES[id as BodyId]?.glyph ?? '');
    list.innerHTML = hits.length ? hits.map((h) => {
      const type = ASPECT_TYPES.find((x) => x.angle === h.angle)!, near = Math.abs(h.t - now) < 48 * 3600000;
      return `<li${near ? ' class="near"' : ''}><button data-transit="${h.t}|${h.a}|${h.b}"><span class="ev-g" style="color:${hex(type.color)}">${BODIES[h.a].glyph} ${type.glyph} ${glyph(h.b)}</span>
        <span class="ev-t">${BODIES[h.a].name} ${type.name.toLowerCase()} your ${label(h.b)}<small>${transitReading(h.a, h.b, h.angle)?.headline ?? ''}</small></span>
        <span class="p">${whenLabel(h.t, now)}<br><small>${inLabel(h.t, now)}</small></span></button></li>`;
    }).join('') : '<li class="legend">No exact transits to your chart this week. The slower planets are between contacts.</li>';
    foot.innerHTML = this.hooks.transitAlerts()
      ? '<p class="note">Transit alerts are on: this device will tell you before each one. <button class="link" data-tab-go="transits">See the year ahead</button></p>'
      : '<div class="btn-row"><button data-act="alert-me">Alert me before these</button><button data-tab-go="transits">The year ahead</button></div>';
    this.markSeen(hits.filter((h) => Math.abs(h.t - Date.now()) < 48 * 3600000));
  }
  private markSeen(hits: TimelineHit[]) {
    if (this.tab !== 'me') return;
    const seen = loadJson<string[]>(SEEN, []);
    for (const h of hits) if (!seen.includes(hitId(h))) seen.push(hitId(h));
    try { localStorage.setItem(SEEN, JSON.stringify(seen.slice(-120))); } catch { /* storage unavailable */ }
    this.badgeIds = []; this.paintBadge();
  }
  /** Counts exact transits in the next two days (real time) that the person has not yet looked at, for the dock. */
  async checkBadge() {
    const c = this.myChart();
    if (!c) { this.badgeIds = []; this.paintBadge(); return; }
    try {
      const now = Date.now(), hits: TimelineHit[] = await call('timeline', natalPoints(c), now - 12 * 3600000, 2.5, SOON);
      const seen = loadJson<string[]>(SEEN, []);
      this.badgeIds = hits.filter((h) => h.t >= now - 12 * 3600000 && h.t < now + 48 * 3600000).map(hitId).filter((id) => !seen.includes(id));
    } catch { this.badgeIds = []; }
    this.paintBadge();
  }
  private paintBadge() {
    const b = document.querySelector<HTMLElement>('#dock [data-sheet="me"]'); if (!b) return;
    let dot = b.querySelector<HTMLElement>('.dock-badge');
    const n = this.badgeIds.length;
    if (!n) { dot?.remove(); b.removeAttribute('aria-description'); return; }
    if (!dot) { dot = document.createElement('b'); dot.className = 'dock-badge'; dot.setAttribute('aria-hidden', 'true'); b.appendChild(dot); }
    dot.textContent = String(n);
    b.setAttribute('aria-description', `${n} transit${n > 1 ? 's' : ''} to your chart in the next two days`);
  }

  // ---------- transits ----------
  private transitsShell(): string {
    if (!this.myChart()) return `<section class="me-empty"><h3>Your transits</h3><p>Cast your birth chart, or choose which saved chart is yours on the Profile tab, to see when the planets reach your natal points.</p><div class="btn-row"><button class="primary" data-act="cast">Cast my chart</button></div></section>`;
    return `<p class="note">Exact transits to your chart, from today. Tap one to travel to that moment and read it.</p>
      <section><h3>Next 30 days <small>Sun to Pluto, and Chiron</small></h3><ul class="rows tlist" data-s="soon"><li class="legend">Calculating…</li></ul></section>
      <section><h3>The year ahead <small>Jupiter to Pluto, and Chiron</small></h3><div data-s="year"><p class="legend">Calculating…</p></div></section>`;
  }
  private loadTransits() {
    const c = this.myChart(); if (!c) return;
    const from = new Date(this.date.getFullYear(), this.date.getMonth(), this.date.getDate()).getTime(), key = `${c.birth.id}${from}${loadStore().system}`;
    if (key === this.transitsKey && this.transitData) { this.drawTransits(); return; }
    this.transitsKey = key; this.transitData = null;
    const pts = natalPoints(c);
    Promise.all([
      call('timeline', pts, from, 30, ['sun', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto', 'chiron'] as BodyId[]),
      call('timeline', pts, from - 400 * 864e5, 800, ['jupiter', 'saturn', 'uranus', 'neptune', 'pluto', 'chiron'] as BodyId[]),
    ]).then(([soon, wide]) => {
      if (this.transitsKey !== key) return;
      this.transitData = { soon, year: wide };
      if (this.tab === 'transits') this.drawTransits();
    }).catch(() => { const s = this.el.querySelector('[data-s="soon"]'); if (s) s.innerHTML = '<li class="legend">The transits could not be calculated.</li>'; });
  }
  private drawTransits() {
    const d = this.transitData!, soonEl = this.el.querySelector<HTMLElement>('[data-s="soon"]'), yearEl = this.el.querySelector<HTMLElement>('[data-s="year"]');
    if (!soonEl || !yearEl) return;
    const from = this.transitsKeyFrom(), end = from + 365 * 864e5;
    // passes: a slow planet often makes the same aspect three times as it turns retrograde and direct; the search
    // window reaches a year either side so the count is right at the edges
    const passKey = (h: TimelineHit) => `${h.a}|${h.b}|${h.angle}`, groups = new Map<string, number[]>();
    for (const h of d.year) { const k = passKey(h), g = groups.get(k) ?? []; g.push(h.t); groups.set(k, g); }
    const series = (h: TimelineHit) => {
      const all = (groups.get(passKey(h)) ?? []).sort((a, b) => a - b), mine: number[] = [];
      // passes belong together when they fall within 400 days of each other
      let run: number[] = []; for (const t of all) { if (run.length && t - run[run.length - 1] > 400 * 864e5) { if (run.includes(h.t)) break; run = []; } run.push(t); }
      mine.push(...run);
      return mine.length > 1 ? `pass ${mine.indexOf(h.t) + 1} of ${mine.length}` : '';
    };
    const t = (ms: number) => new Date(ms).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit', ...hc() });
    const label = (id: string) => (id === 'asc' ? 'Ascendant' : id === 'mc' ? 'Midheaven' : BODIES[id as BodyId]?.name ?? id);
    const glyph = (id: string) => (id === 'asc' ? 'AC' : id === 'mc' ? 'MC' : BODIES[id as BodyId]?.glyph ?? '');
    const row = (h: TimelineHit, withDay: boolean) => {
      const type = ASPECT_TYPES.find((x) => x.angle === h.angle)!, p = series(h);
      return `<li><button data-transit="${h.t}|${h.a}|${h.b}"><span class="ev-g" style="color:${hex(type.color)}">${BODIES[h.a].glyph} ${type.glyph} ${glyph(h.b)}</span>
        <span class="ev-t">${BODIES[h.a].name} ${type.name.toLowerCase()} your ${label(h.b)}<small>${transitReading(h.a, h.b, h.angle)?.headline ?? ''}${p ? ` · ${p}` : ''}</small></span>
        <span class="p">${withDay ? new Date(h.t).toLocaleDateString(undefined, { day: 'numeric', month: 'short' }) + '<br>' : ''}${t(h.t)}</span></button></li>`;
    };
    const soon = d.soon.filter((h) => h.t >= this.date.getTime());
    soonEl.innerHTML = soon.length ? soon.map((h) => row(h, true)).join('') : '<li class="legend">No exact transits to your chart in the next 30 days.</li>';
    const year = d.year.filter((h) => h.t >= from && h.t < end);
    if (!year.length) { yearEl.innerHTML = '<p class="note">No exact transits from the slower planets in the coming year.</p>'; return; }
    const months = new Map<string, TimelineHit[]>();
    for (const h of year) { const k = new Date(h.t).toLocaleDateString(undefined, { month: 'long', year: 'numeric' }); months.set(k, [...(months.get(k) ?? []), h]); }
    yearEl.innerHTML = [...months].map(([m, hs]) => `<h4 class="tmonth">${m}</h4><ul class="rows tlist">${hs.map((h) => row(h, true)).join('')}</ul>`).join('');
  }
  private transitsKeyFrom() { return new Date(this.date.getFullYear(), this.date.getMonth(), this.date.getDate()).getTime(); }

  // ---------- journal ----------
  private journalShell(): string {
    return `<input class="me-search" type="search" data-act="q" placeholder="Search your journal" value="${esc(this.query)}" aria-label="Search your journal"><ul class="rows journal-list" data-s="list"></ul>`;
  }
  private drawJournal() {
    const list = this.el.querySelector<HTMLElement>('[data-s="list"]')!;
    const j = loadJson<Record<string, string>>('orrery.journal', {}), q = this.query.trim().toLowerCase();
    const keys = Object.keys(j).filter((k) => j[k]?.trim() && (!q || j[k].toLowerCase().includes(q) || k.includes(q))).sort().reverse();
    if (!keys.length) { list.innerHTML = `<li class="legend">${q ? 'Nothing in your journal matches that.' : 'Your journal is empty. Write in it from the Today sheet; readings you draw are added here too.'}</li>`; return; }
    list.innerHTML = keys.map((k) => {
      const d = noon(k), sun = signOf(geo('sun', d).lon), moon = signOf(geo('moon', d).lon), open = this.openEntry === k;
      const text = esc(j[k]), shown = open ? text.replace(/\n/g, '<br>') : esc(j[k].replace(/\s+/g, ' ').slice(0, 110)) + (j[k].length > 110 ? '…' : '');
      return `<li class="jentry${open ? ' open' : ''}"><button data-entry="${k}"><span class="jdate"><b>${d.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })}</b><small>☉ ${sun.glyph} ☽ ${moon.glyph}</small></span><span class="jtext">${shown}</span></button>
        ${open ? `<div class="btn-row"><button data-go="${d.getTime()}">Go to this day</button><button data-act="edit-entry" data-key="${k}">Edit</button><button data-act="del-entry" data-key="${k}">Delete</button></div>` : ''}</li>`;
    }).join('');
  }

  // ---------- calendar ----------
  private calendarHtml(): string {
    const m = this.month, first = new Date(m.getFullYear(), m.getMonth(), 1), days = new Date(m.getFullYear(), m.getMonth() + 1, 0).getDate();
    const lead = (first.getDay() + 6) % 7, p = loadProfile(), todayKey = keyOf(new Date());
    const mine = new Set(p.events.map((e) => e.date));
    let cells = '';
    for (let i = 0; i < lead; i++) cells += '<span class="cal-blank"></span>';
    for (let d = 1; d <= days; d++) {
      const k = `${m.getFullYear()}-${pad(m.getMonth() + 1)}-${pad(d)}`;
      cells += `<button class="cal-day${k === this.day ? ' on' : ''}${k === todayKey ? ' today' : ''}" data-day="${k}"><span>${d}</span><i class="dots" data-dots="${k}">${mine.has(k) ? '<em class="d-me"></em>' : ''}</i></button>`;
    }
    return `<div class="cal-head"><button data-month="-1" aria-label="Previous month">‹</button><b>${m.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</b><button data-month="1" aria-label="Next month">›</button></div>
      <div class="cal-grid">${WEEK.map((w) => `<span class="cal-w">${w}</span>`).join('')}${cells}</div>
      <p class="cal-key"><em class="d-me"></em> yours <em class="d-sky"></em> sky <em class="d-tr"></em> transits to your chart</p>
      <div data-s="day">${this.dayHtml()}</div>`;
  }
  private dayHtml(): string {
    const k = this.day, d = noon(k), p = loadProfile();
    const mine = p.events.filter((e) => e.date === k).sort((a, b) => (a.time ?? '').localeCompare(b.time ?? ''));
    const sky = (this.monthEvents?.events ?? []).filter((e) => keyOf(new Date(e.t)) === k);
    const tr = (this.monthTransits?.hits ?? []).filter((h) => keyOf(new Date(h.t)) === k);
    const t = (ms: number) => new Date(ms).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit', ...hc() });
    const label = (id: string) => (id in BODIES ? BODIES[id as BodyId].name : id === 'asc' ? 'Ascendant' : id === 'mc' ? 'Midheaven' : id);
    return `<h3>${d.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}</h3>
      <ul class="rows">${mine.map((e) => `<li class="my-ev"><span class="ev-g">●</span><span class="ev-t">${e.time ? `<b>${e.time}</b> ` : ''}${esc(e.text)}</span><button class="link" data-act="del-ev" data-id="${e.id}" aria-label="Remove">Remove</button></li>`).join('')}
        ${tr.map((h) => { const type = ASPECT_TYPES.find((a) => a.angle === h.angle)!; return `<li><button data-go="${h.t}"><span class="ev-g" style="color:${hex(type.color)}">${BODIES[h.a].glyph} ${type.glyph}</span><span class="ev-t">${BODIES[h.a].name} ${type.name.toLowerCase()} your ${label(h.b)}</span><span class="p">${t(h.t)}</span></button></li>`; }).join('')}
        ${sky.map((e) => `<li><button data-go="${e.t}"><span class="ev-g">${e.glyphs}</span><span class="ev-t">${esc(e.text)}</span><span class="p">${t(e.t)}</span></button></li>`).join('')}
        ${!mine.length && !tr.length && !sky.length ? `<li class="legend">${this.monthEvents ? 'Nothing on this day yet.' : 'Calculating…'}</li>` : ''}</ul>
      <form class="ev-form"><input name="text" maxlength="120" placeholder="Add an event or note" aria-label="Event"><input name="time" type="time" aria-label="Time (optional)"><button class="primary" type="submit">Add</button></form>`;
  }
  /** Sky events for the month, and transits from the slower planets to the person's chart. */
  private loadMonth() {
    const m = this.month, from = new Date(m.getFullYear(), m.getMonth(), 1).getTime(), days = new Date(m.getFullYear(), m.getMonth() + 1, 0).getDate();
    const key = `${m.getFullYear()}-${m.getMonth()}`;
    const dots = () => {
      this.el.querySelectorAll<HTMLElement>('[data-dots]').forEach((el) => {
        const k = el.dataset.dots!, has = (list: { t: number }[] | undefined) => !!list?.some((e) => keyOf(new Date(e.t)) === k);
        el.innerHTML = (loadProfile().events.some((e) => e.date === k) ? '<em class="d-me"></em>' : '') + (has(this.monthEvents?.events) ? '<em class="d-sky"></em>' : '') + (has(this.monthTransits?.hits) ? '<em class="d-tr"></em>' : '');
      });
      const day = this.el.querySelector<HTMLElement>('[data-s="day"]'); if (day && !day.contains(document.activeElement)) day.innerHTML = this.dayHtml();
    };
    if (this.monthEvents?.key === key && this.monthTransits?.key === key) { dots(); return; }
    this.monthEvents = null; this.monthTransits = null;
    call('eventsFor', from, days, false).then((events) => { if (`${this.month.getFullYear()}-${this.month.getMonth()}` !== key) return; this.monthEvents = { key, events }; dots(); }).catch(() => { this.monthEvents = { key, events: [] }; dots(); });
    const c = this.myChart();
    if (!c) { this.monthTransits = { key, hits: [] }; return; }
    call('timeline', natalPoints(c), from, days).then((hits) => { if (`${this.month.getFullYear()}-${this.month.getMonth()}` !== key) return; this.monthTransits = { key, hits }; dots(); }).catch(() => { this.monthTransits = { key, hits: [] }; dots(); });
  }
  private addEvent(f: HTMLFormElement) {
    const d = new FormData(f), text = String(d.get('text') ?? '').trim(), time = String(d.get('time') ?? '') || null;
    if (!text) return;
    const p = loadProfile();
    p.events.push({ id: Math.random().toString(36).slice(2, 10), date: this.day, time, text });
    saveProfile(p); this.render(); toast('Added to your calendar');
  }

  // ---------- readings and starred cards ----------
  private readingsHtml(): string {
    const p = loadProfile();
    const readings = loadJson<{ t: number; spread: string; question: string; cards: { slug: string; rev: boolean }[] }[]>('orrery.readings', []);
    const starred = p.starred.map((s) => DECK.find((c) => c.slug === s)).filter(Boolean);
    return `<section><h3>Starred cards <small>${starred.length}</small></h3>${starred.length
      ? `<div class="grid">${starred.map((c) => `<button class="thumb" data-card="${c!.slug}"><img src="tarot/${c!.slug}.jpg" alt="" loading="lazy"><span>${esc(c!.title)}</span></button>`).join('')}</div>`
      : '<p class="note">Tap the star on any card’s page to keep it here.</p>'}</section>
      <section><h3>Readings <small>${readings.length}</small></h3>${readings.length
      ? `<ul class="rows readings">${readings.map((r, i) => `<li><button data-reading="${i}"><span class="ev-t"><b>${new Date(r.t).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })}</b> ${esc(SPREAD_NAMES[r.spread] ?? r.spread)}${r.question ? `: <i>${esc(r.question)}</i>` : ''}</span>
          <span class="mini">${r.cards.slice(0, 5).map((c) => `<img class="${c.rev ? 'rev' : ''}" src="tarot/${c.slug}.jpg" alt="" loading="lazy">`).join('')}</span></button></li>`).join('')}</ul>`
      : '<p class="note">Readings you draw in Arcana are kept here with the sky they were drawn under.</p>'}</section>`;
  }

  // ---------- events ----------
  private onInput(e: Event) {
    const t = e.target as HTMLInputElement;
    if (t.dataset.act === 'q') { this.query = t.value; this.drawJournal(); }
    else if (t.dataset.act === 'name') { const p = loadProfile(); p.name = t.value.trim(); saveProfile(p); const title = document.getElementById('me-title'); if (title) title.textContent = p.name || 'Me'; }
  }
  private async onClick(e: Event) {
    const t = e.target as HTMLElement, hit = (s: string) => t.closest<HTMLElement>(s);
    let x: HTMLElement | null;
    if ((x = hit('[data-transit]'))) { const [ms, body, natal] = x.dataset.transit!.split('|'); this.hooks.openTransitAt(Number(ms), body as BodyId, natal); }
    else if ((x = hit('[data-go]'))) this.hooks.goTo(Number(x.dataset.go));
    else if ((x = hit('[data-tab-go]'))) this.show(x.dataset.tabGo as ProfileSheet['tab']);
    else if ((x = hit('[data-sign-go]'))) document.dispatchEvent(new CustomEvent('orrery:sign', { detail: Number(x.dataset.signGo) }));
    else if ((x = hit('[data-entry]'))) { this.openEntry = this.openEntry === x.dataset.entry ? null : x.dataset.entry!; this.drawJournal(); }
    else if ((x = hit('[data-day]'))) { this.day = x.dataset.day!; this.el.querySelectorAll('.cal-day').forEach((b) => b.classList.toggle('on', (b as HTMLElement).dataset.day === this.day)); this.el.querySelector<HTMLElement>('[data-s="day"]')!.innerHTML = this.dayHtml(); }
    else if ((x = hit('[data-month]'))) { this.month = new Date(this.month.getFullYear(), this.month.getMonth() + Number(x.dataset.month), 1); this.day = keyOf(this.month); this.render(); }
    else if ((x = hit('[data-reading]'))) this.hooks.openReading(Number(x.dataset.reading));
    else if ((x = hit('[data-card]'))) this.hooks.openCard(x.dataset.card!);
    else if ((x = hit('[data-act]'))) {
      const act = x.dataset.act;
      if (act === 'cast') this.hooks.openChart('new');
      else if (act === 'chart') { const b = this.myBirth(); if (b) this.hooks.openChart(b.id); }
      else if (act === 'others') this.hooks.openChart(loadStore().active ?? 'new');
      else if (act === 'account') this.hooks.openAccount();
      else if (act === 'alert-me') {
        const on = await this.hooks.enableTransitAlerts();
        toast(on ? 'Transit alerts on: you will hear before each one' : 'Alerts are on, but only inside the app: notifications are blocked on this device');
        this.render();
      }
      else if (act === 'del-ev') { const p = loadProfile(); p.events = p.events.filter((ev) => ev.id !== x!.dataset.id); saveProfile(p); this.render(); }
      else if (act === 'del-entry') {
        if (!(await ask('Delete this journal entry? This cannot be undone.', 'Delete'))) return;
        const j = loadJson<Record<string, string>>('orrery.journal', {}); delete j[x.dataset.key!];
        try { localStorage.setItem('orrery.journal', JSON.stringify(j)); } catch { /* storage unavailable */ }
        this.openEntry = null; this.hooks.journalChanged(); this.drawJournal();
      } else if (act === 'edit-entry') this.hooks.openDay(noon(x.dataset.key!).getTime());
    }
  }
}
