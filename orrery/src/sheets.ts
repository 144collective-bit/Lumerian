// Contents of the Today, Sky and Calendar sheets.
import { dayAlchemy, ELEMENT_LORE, METALS, isClassical } from './alchemy';
import { loadProgress, logAnswer, elementsWorked, streak } from './progress';
import { dueToday } from './flashcards';
import { loadRemind, saveRemind } from './remind';
import { geo, speed, aspects, moonInfo, planetaryHour, type BodyId } from './ephemeris';
import { declinations, parallels, midpoints, skyPoints, starHits, starLon, FIXED_STARS } from './tools';
import { arabicParts, type Houses } from './natal';
import { BODIES, SIGNS, DECK, signOf, formatDegree, dignityLabel, ELEMENT_GLYPH, type Element } from './correspondences';
import { patterns, type SkyEvent } from './compute';
import { call } from './rpc';
import { hc } from './fmt';
import { OPERATIONS } from './arcana';
import { cardInfo } from './cards';
import { cardText } from './lore';
import { moonSvg, drawPoster, sharePoster } from './poster';
import { toast } from './modal';
import { mountPrompt } from './prompts';
import { loadProfile } from './profile';
import { glanceHtml, glanceData, glanceAction } from './cal/glance';

export interface Ctx {
  goTo(ms: number): void;
  select(id: BodyId): void;
  loc(): { lat: number; lon: number } | null;
  isLive(): boolean;
  hidden(id: BodyId): boolean;
  /** Houses for the orrery's moment at the saved location, when there is one. */
  houses(date: Date): Houses | null;
  parts(): boolean;
}

const hex = (c: number) => '#' + c.toString(16).padStart(6, '0');
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
const fmtTime = (d: Date) => d.toLocaleString(undefined, { weekday: 'short', hour: '2-digit', minute: '2-digit', ...hc() });
const fmtDay = (d: Date) => d.toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', ...hc() });
const fmtClock = (d: Date) => d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit', ...hc() });
const ordinal = (n: number) => n + (['th', 'st', 'nd', 'rd'][n % 100 > 10 && n % 100 < 14 ? 0 : n % 10] ?? 'th');
export const dayKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export function setHtml(el: HTMLElement, html: string, flash = false) {
  if (el.innerHTML === html) return;
  const first = el.innerHTML === '';
  el.innerHTML = html;
  if (flash && !first) el.animate([{ opacity: 0.35 }, { opacity: 1 }], { duration: 500, easing: 'ease-out' });
}

function eventRow(e: SkyEvent, withDate: boolean): string {
  const d = new Date(e.t);
  return `<li><button data-go="${e.t}"><span class="ev-g" ${e.color ? `style="color:${hex(e.color)}"` : ''}>${e.glyphs}</span><span class="ev-t">${e.text}</span><span class="p">${withDate ? fmtTime(d) : fmtClock(d)}</span></button></li>`;
}

/** The metal of the hour (and of the day, when it differs): what each asks for, with links to their pages. */
function hourMetal(hour: BodyId, day: BodyId): string {
  if (!isClassical(hour)) return '';
  const m = METALS[hour], link = (x: typeof m) => `<a href="#p=alchemy&amp;g=metals/${x.id}">${x.name}</a>`;
  const d = isClassical(day) && day !== hour ? METALS[day] : null;
  return `<p class="hour-metal"><span class="alc-g" aria-hidden="true">${m.glyph}</span> An hour of ${link(m)}: a time for ${m.virtue}.${d ? ` The day is ${link(d)}’s, for ${d.virtue}.` : ''}</p>`;
}

// ---------- journal (this device only) ----------
export type Journal = Record<string, string>;
export function loadJournal(): Journal { try { return JSON.parse(localStorage.getItem('orrery.journal') ?? '{}') ?? {}; } catch { return {}; } }
export function saveJournal(j: Journal) { try { localStorage.setItem('orrery.journal', JSON.stringify(j)); } catch { /* storage unavailable */ } }

/** One card for each calendar day, the same all day and on every device. */
export function cardOfDay(d: Date) {
  let h = 2166136261;
  for (const ch of dayKey(d)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
  return DECK[(h >>> 0) % DECK.length];
}

// ---------- Today ----------
export class TodaySheet {
  private voc: { from: number; until: number; html: string } | null = null;
  private vocPending = false;
  private soon: { day: string; html: string } | null = null;
  private soonPending = '';
  private glance = '';
  private journal = loadJournal();
  private shell = '';

  constructor(private el: HTMLElement, private title: HTMLElement, private ctx: Ctx) {
    el.addEventListener('click', (e) => {
      const t = e.target as HTMLElement;
      const go = t.closest<HTMLElement>('[data-go]'), body = t.closest<HTMLElement>('[data-body]');
      if (go) ctx.goTo(Number(go.dataset.go)); else if (body) ctx.select(body.dataset.body as BodyId);
      else if (t.closest('.card-flip')) t.closest('.card-flip')!.classList.toggle('flipped');
      else if (t.closest('[data-share]')) void this.share(t.closest<HTMLButtonElement>('[data-share]')!);
      else if (t.closest('[data-gl]')) {
        // here a day opens the Calendar on it, hour by hour
        const g = glanceAction(t)!;
        document.dispatchEvent(new CustomEvent('orrery:calendar', { detail: g.kind === 'add' ? { add: g.arg } : { open: `${g.kind === 'day' || g.kind === 'hours' ? 'day' : g.kind}/${g.arg}` } }));
      }
      else if (t.closest('[data-daypage]')) document.dispatchEvent(new CustomEvent('orrery:day', { detail: t.closest<HTMLElement>('[data-daypage]')!.dataset.daypage }));
    });
    el.addEventListener('change', (e) => {
      const t = e.target as HTMLInputElement;
      if (t.id !== 'remind-on' && t.id !== 'remind-at') return;
      const r = loadRemind();
      if (t.id === 'remind-at') { r.at = t.value || '19:00'; r.last = ''; }
      else {
        r.on = t.checked;
        this.el.querySelector<HTMLInputElement>('#remind-at')!.disabled = !r.on;
        if (r.on && 'Notification' in window && Notification.permission === 'default') void Notification.requestPermission();
        if (r.on) toast(`A reminder at ${r.at} on days you haven’t practised`);
      }
      saveRemind(r);
    });
    el.addEventListener('input', (e) => {
      const ta = e.target as HTMLTextAreaElement;
      if (ta.id === 'alc-log') {
        logAnswer(ta.dataset.day!, { e: ta.dataset.el as Element, q: ta.dataset.q!, a: ta.value });
        const host = this.el.querySelector<HTMLElement>('[data-s="alc-month"]');
        if (host) host.innerHTML = this.alcMonth(ta.dataset.day!);
        return;
      }
      if (ta.id !== 'journal-text') return;
      const key = ta.dataset.day!;
      if (ta.value.trim()) this.journal[key] = ta.value; else delete this.journal[key];
      saveJournal(this.journal);
    });
  }

  private day = new Date();
  /** Draw the poster for the day on show and pass it to the share sheet, or save it. */
  private async share(btn: HTMLButtonElement) {
    if (btn.disabled) return;
    btn.disabled = true;
    try {
      const d = this.day, stage = Math.floor(geo('sun', d).lon / 30);
      const how = await sharePoster(await drawPoster(d, cardOfDay(d), { name: SIGNS[stage].process, n: stage + 1 }), d);
      if (how === 'saved') toast('Poster saved to your downloads');
    } catch { toast('The poster could not be made on this device'); }
    btn.disabled = false;
  }

  /** The practice log: an answer to the day's prompt, kept with the elements worked this month. */
  private alcLog(key: string, date: Date): string {
    const al = dayAlchemy(date), saved = loadProgress().log[key];
    return `<label class="alc-log"><span>Your answer <small>kept in your practice log</small></span>
      <textarea id="alc-log" rows="3" data-day="${key}" data-el="${al.element}" data-q="${esc(al.prompt)}" placeholder="${esc(al.prompt)}">${esc(saved?.a ?? '')}</textarea></label>
      <div data-s="alc-month">${this.alcMonth(key)}</div>${this.remindHtml()}`;
  }
  private remindHtml(): string {
    const r = loadRemind();
    return `<div class="remind"><label class="switch"><input type="checkbox" id="remind-on"${r.on ? ' checked' : ''}><span>Remind me to practise <small>once a day, only if you haven’t yet</small></span></label>
      <label class="field remind-at">at <input type="time" id="remind-at" value="${r.at}"${r.on ? '' : ' disabled'}></label></div>`;
  }
  /** The streak and today's flashcards: one line, kept above the month's elements. */
  private practiceLine(key: string): string {
    const s = streak(key), due = dueToday(key).length;
    const st = s.count ? `<span class="streak">🔥 <b>${s.count}</b>-day streak${s.today ? ' · practised today ✓' : ' · practise today to keep it'}${s.rests ? ` <small>(${s.rests} rest day${s.rests === 1 ? '' : 's'})</small>` : ''}</span>`
      : `<span class="streak">Start a streak: practise today</span>`;
    return `<p class="legend-line practice-line">${st} · <a href="#p=alchemy&amp;g=practice/flashcards">${due ? `${due} flashcard${due === 1 ? '' : 's'} due ›` : 'Flashcards ✓'}</a> · <a href="#p=alchemy&amp;g=lessons/recap">calendar ›</a></p>`;
  }
  private alcMonth(key: string): string {
    const c = elementsWorked(key), total = Object.values(c).reduce((a, b) => a + b, 0), line = this.practiceLine(key);
    if (!total) return line + '<p class="legend-line">Answer the prompt on any day and your practice log will show which elements you have worked with this month.</p>';
    const order: Element[] = ['Fire', 'Air', 'Water', 'Earth'], least = order.slice().sort((a, b) => c[a] - c[b])[0];
    return `${line}<p class="legend-line">Your last 30 days: ${order.map((e) => `<span class="el-chip el-${e}${c[e] ? '' : ' off'}">${ELEMENT_GLYPH[e]} ${c[e]}</span>`).join(' ')}</p>
      ${c[least] === 0 ? `<p class="legend-line">No ${least} days answered yet: <a href="#p=alchemy&amp;g=elements/${least.toLowerCase()}">ways to bring in ${least}</a>.</p>` : ''}`;
  }

  reloadJournal() { this.journal = loadJournal(); this.shell = ''; }
  invalidate() { this.voc = null; this.soon = null; }

  refresh(date: Date) {
    const t = date.getTime(), key = dayKey(date);
    this.day = date;
    this.title.textContent = this.ctx.isLive() ? 'Today' : date.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
    // The sheet is laid out once per day; live values are then updated in place so typing in the journal is never interrupted.
    if (this.shell !== key) {
      this.shell = key; this.glance = '';
      const card = cardOfDay(date);
      const past = Object.keys(this.journal).filter((k) => k !== key).sort().reverse().slice(0, 5);
      this.el.innerHTML = `
        <section class="hero-sec"><div data-s="head"></div><div class="chips" data-s="retro"></div>
          <div class="btn-row"><button data-share><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V4M8 8l4-4 4 4M5 13v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5"/></svg>Share today\u2019s sky</button></div></section>
        <section><h3>Card of the day</h3>
          <div class="day-card"><figure class="card"><button class="card-flip tilt" aria-label="${card.title}: turn the card over"><span class="card-inner">
            <span class="card-face foil"><img src="tarot/${card.slug}.webp" alt="${card.title}" loading="lazy"></span>
            <span class="card-face card-back"><span class="num">${card.numeral}</span><span class="cm">${card.meaning.split(' · ').join('<br>')}</span><span class="ct">${card.title}</span></span>
          </span></button></figure>
          <div><p class="state">${card.title}</p>${card.subtitle ? `<p class="gd">${card.subtitle}</p>` : ''}<p>${cardInfo(card.slug).upright}</p></div></div><p class="lore">${cardText(card.slug)}</p><p class="legend-line">One card for each date. Tap it to turn it over.</p></section>
        <section><h3>Moon</h3><div data-s="moon"></div><div data-s="voc"></div></section>
        <section><h3>Planetary hour</h3><div data-s="hour"></div></section>
        <section><h3>Tightest aspects</h3><ul class="rows" data-s="aspects"></ul><div data-s="patterns"></div></section>
        <section><h3>Today’s alchemy</h3><div data-s="work"></div>${this.alcLog(key, date)}</section>
        <section class="glance"><h3>Your calendar <small><button class="link" data-gl="add/${key}">+ Add</button> · <button class="link" data-gl="month/${key}">Open the calendar ›</button></small></h3><div data-s="glance"></div></section>
        <section><h3>Next 48 hours</h3><ul class="rows" data-s="soon"><li class="legend">Calculating…</li></ul></section>
        <section><h3>Journal <small>${date.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}</small></h3>
          <div data-jp-host></div>
          <textarea id="journal-text" data-day="${key}" rows="4" placeholder="Notes for this day.">${esc(this.journal[key] ?? '')}</textarea>
          <div class="btn-row"><button data-daypage="${key}">Open this day’s page</button></div>
          ${past.length ? `<ul class="rows past">${past.map((k) => `<li><button data-go="${new Date(k + 'T12:00:00').getTime()}"><span class="ev-t"><b>${new Date(k + 'T12:00:00').toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })}</b> ${esc(this.journal[k].slice(0, 70))}</span></button></li>`).join('')}</ul>` : ''}</section>`;
      mountPrompt(this.el.querySelector<HTMLElement>('[data-jp-host]')!, key, card, () => this.el.querySelector<HTMLTextAreaElement>('#journal-text'));
    }
    const part = (name: string) => this.el.querySelector<HTMLElement>(`[data-s="${name}"]`)!;

    const sun = signOf(geo('sun', date).lon), m = moonInfo(date), ms = signOf(geo('moon', date).lon);
    setHtml(part('head'), `<div class="hero"><div class="hero-moon">${moonSvg(Math.round(m.angle))}</div><div>
      <p class="car-role">${date.toLocaleDateString(undefined, { weekday: 'long' })}</p>
      <p class="hero-date">${date.toLocaleDateString(undefined, { day: 'numeric', month: 'long' })}</p>
      <p class="hero-line"><span class="g">${BODIES.sun.glyph}</span> Sun in ${sun.name} <i>${sun.glyph}</i></p>
      <p class="hero-line"><span class="g">☽</span> Moon in ${ms.name} <i>${ms.glyph}</i></p>
      <p class="hero-sub">${m.name} · ${(m.illum * 100).toFixed(0)}% lit</p></div></div>`);
    const retro = (['mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto', 'chiron'] as BodyId[]).filter((id) => speed(id, date) < 0);
    setHtml(part('retro'), retro.length ? `<span class="chip-label">Retrograde</span>${retro.map((id) => `<button class="chip rx" data-body="${id}">${BODIES[id].glyph} ${BODIES[id].name}</button>`).join('')}` : '<span class="chip-label">No planets are retrograde</span>');
    setHtml(part('moon'), `<p class="state">${m.name}</p><div class="meter" aria-hidden="true"><i style="width:${(m.illum * 100).toFixed(0)}%"></i></div>
      <p>${(m.illum * 100).toFixed(0)}% lit · New ${m.nextNew ? fmtDay(m.nextNew) : '—'} · Full ${m.nextFull ? fmtDay(m.nextFull) : '—'}</p>`);

    if ((!this.voc || t < this.voc.from || t > this.voc.until) && !this.vocPending) {
      this.vocPending = true;
      call('voc', t).then((v) => {
        this.vocPending = false;
        const html = !v ? '' : v.voidNow
          ? `<p class="state on">Void of course</p><p>until the Moon enters ${SIGNS[v.nextSign].glyph} ${SIGNS[v.nextSign].name}, ${fmtTime(new Date(v.ends))}</p>`
          : `<p>Not void. After ${BODIES[v.body as BodyId].glyph} ${BODIES[v.body as BodyId].name} at ${fmtTime(new Date(v.begins!))} the Moon runs void until ${SIGNS[v.nextSign].glyph} ${SIGNS[v.nextSign].name}, ${fmtTime(new Date(v.ends))}.</p>`;
        this.voc = { from: t, until: v ? (v.voidNow ? v.ends : v.begins!) : t + 3600000, html };
        setHtml(part('voc'), html);
      }).catch(() => { this.vocPending = false; });
    }

    const loc = this.ctx.loc();
    const h = loc ? planetaryHour(date, loc.lat, loc.lon) : null;
    setHtml(part('hour'), !loc ? `<p>Planetary hours run from your local sunrise and sunset. Set a location in Settings to see them.</p>`
      : h ? `<p class="state">${BODIES[h.hourRuler].glyph} Hour of ${BODIES[h.hourRuler].name}</p>
         <p>${ordinal((h.index % 12) + 1)} hour of the ${h.isDay ? 'day' : 'night'}, until ${fmtClock(h.end)}. Next: ${BODIES[h.nextRuler].glyph} ${BODIES[h.nextRuler].name}.</p>
         <p>${BODIES[h.dayRuler].glyph} Day of ${BODIES[h.dayRuler].name} · sunrise ${fmtClock(h.sunrise)} · sunset ${fmtClock(h.sunset)}</p>${hourMetal(h.hourRuler, h.dayRuler)}`
      : `<p>The Sun does not rise or set at this latitude today, so there are no planetary hours.</p>`);

    const sunLon = geo('sun', date).lon, stage = Math.floor(sunLon / 30);
    const al = dayAlchemy(date), el = al.element, lore = ELEMENT_LORE[el];
    setHtml(part('work'), `<p class="state"><span class="alc-g" aria-hidden="true">${ELEMENT_GLYPH[el]}</span> A ${el} day <small>Moon in ${al.moonSign.name}</small></p>
      <p>${lore.verb[0].toUpperCase() + lore.verb.slice(1)}: ${lore.gift}.</p><p class="alc-prompt">${al.prompt}</p>
      <p class="state">${SIGNS[stage].process} <small>the Sun’s stage, ${stage + 1} of 12</small></p><div class="meter" aria-hidden="true"><i style="width:${(((sunLon % 30) / 30) * 100).toFixed(0)}%"></i></div><p>${OPERATIONS[stage]}</p>
      <p class="legend-line"><a href="#p=alchemy&amp;g=elements/${el.toLowerCase()}">About ${el}</a> · <a href="#p=alchemy">The elements wheel</a> · <a href="#p=alchemy&amp;g=practice/quiz">Quiz</a></p>`);
    const month = this.el.querySelector<HTMLElement>('[data-s="alc-month"]');
    if (month) setHtml(month, this.alcMonth(key));
    const list = aspects(date);
    setHtml(part('aspects'), list.slice(0, 4).map((a) => `<li><button data-body="${a.a}"><span class="ev-g" style="color:${hex(a.type.color)}">${BODIES[a.a].glyph} ${a.type.glyph} ${BODIES[a.b].glyph}</span>
      <span class="ev-t">${BODIES[a.a].name} ${a.type.name.toLowerCase()} ${BODIES[a.b].name}</span><span class="p">${a.orb.toFixed(1)}° ${a.applying ? 'applying' : 'separating'}</span></button></li>`).join('') || '<li class="legend">No major aspects are in range right now.</li>');
    const pts = (['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto'] as BodyId[]).map((id) => ({ id, lon: geo(id, date).lon }));
    setHtml(part('patterns'), patterns(pts).slice(0, 3).map((p) => `<p class="pattern"><b>${p.name}</b> ${p.bodies.map((b) => BODIES[b as BodyId].glyph).join(' ')}</p>`).join(''));

    // the calendar at a glance: drawn again when the hour turns, the Moon's moments arrive or your events change
    const gd = glanceData(() => { this.glance = ''; if (this.el.isConnected) this.refresh(this.day); }, date);
    const gKey = `${key}${date.getHours()}|${gd ? 1 : 0}|${JSON.stringify(loadProfile().events)}`;
    if (this.glance !== gKey) { this.glance = gKey; setHtml(part('glance'), glanceHtml(date, gd, { max: 4 })); }

    // upcoming events: recomputed when the hour changes
    const hourKey = key + date.getHours();
    if (this.soon?.day !== hourKey && this.soonPending !== hourKey) {
      this.soonPending = hourKey;
      call('eventsFor', t, 2, true).then((ev) => {
        if (this.soonPending !== hourKey) return;
        this.soon = { day: hourKey, html: ev.map((e) => eventRow(e, true)).join('') || '<li class="legend">A quiet two days: no sign changes, stations or exact aspects.</li>' };
        setHtml(part('soon'), this.soon.html);
      }).catch(() => { this.soonPending = ''; });
    }
  }
}

// ---------- Sky ----------
export class SkySheet {
  tab = 'positions';
  private rows = new Map<BodyId, { li: HTMLElement; p: HTMLElement }>();
  private extra = document.createElement('li');

  constructor(private lists: Record<'positions' | 'aspects' | 'dignities' | 'declination' | 'midpoints' | 'stars', HTMLElement>, tabs: HTMLElement, ids: BodyId[], private ctx: Ctx, onChange: () => void) {
    for (const id of ids) {
      const li = document.createElement('li');
      li.innerHTML = `<button><span class="g">${BODIES[id].glyph}</span><span class="n">${BODIES[id].name}</span><span class="p"></span></button>`;
      li.querySelector('button')!.addEventListener('click', () => ctx.select(id));
      lists.positions.appendChild(li);
      this.rows.set(id, { li, p: li.querySelector('.p')! });
    }
    this.extra.className = 'extra';
    lists.positions.appendChild(this.extra);
    tabs.addEventListener('click', (e) => {
      const b = (e.target as HTMLElement).closest<HTMLElement>('button[data-tab]');
      if (!b) return;
      this.tab = b.dataset.tab!;
      b.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
      tabs.querySelectorAll('button').forEach((x) => x.classList.toggle('active', x === b));
      for (const [k, el] of Object.entries(lists)) el.hidden = k !== this.tab;
      onChange();
    });
    lists.aspects.addEventListener('click', (e) => {
      const b = (e.target as HTMLElement).closest<HTMLElement>('button[data-a]');
      if (b) ctx.select(b.dataset.a as BodyId);
    });
    for (const el of [lists.dignities, lists.declination, lists.midpoints, lists.stars]) el.addEventListener('click', (e) => {
      const b = (e.target as HTMLElement).closest<HTMLElement>('[data-body]');
      if (b) ctx.select(b.dataset.body as BodyId);
    });
  }

  refresh(date: Date, flash: boolean) {
    if (this.tab === 'positions') {
      for (const [id, row] of this.rows) {
        row.li.hidden = this.ctx.hidden(id);
        if (row.li.hidden) continue;
        const lon = geo(id, date).lon, s = signOf(lon);
        const retro = id !== 'node' && id !== 'snode' && id !== 'sun' && id !== 'moon' && speed(id, date) < 0;
        setHtml(row.p, `<span class="sg el-${s.element}">${s.glyph}</span> ${formatDegree(lon)}${retro ? ' <span class="rx">℞</span>' : ''}`, flash);
      }
      // angles and Arabic Parts need a place as well as a time
      const h = this.ctx.houses(date);
      const pt = (glyph: string, name: string, lon: number) => { const s = signOf(lon); return `<div class="pt"><span class="g">${glyph}</span><span class="n">${name}</span><span class="p"><span class="sg el-${s.element}">${s.glyph}</span> ${formatDegree(lon)}</span></div>`; };
      let html = '';
      if (h) {
        html = pt('AC', 'Ascendant', h.asc) + pt('MC', 'Midheaven', h.mc);
        if (this.ctx.parts()) { const p = arabicParts(h.asc, geo('sun', date).lon, geo('moon', date).lon); html += pt('⊗', 'Part of Fortune', p.fortune) + pt('⊕', 'Part of Spirit', p.spirit); }
      }
      setHtml(this.extra, html);
    } else if (this.tab === 'aspects') {
      const list = aspects(date);
      const pts = (['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto'] as BodyId[]).map((id) => ({ id, lon: geo(id, date).lon }));
      const pats = patterns(pts).slice(0, 4).map((p) => `<li class="pattern"><b>${p.name}</b> ${p.bodies.map((b) => BODIES[b as BodyId].glyph).join(' ')}</li>`).join('');
      setHtml(this.lists.aspects, pats + (list.length ? list.map((a) =>
        `<li><button data-a="${a.a}"><span class="g">${BODIES[a.a].glyph}</span><span class="ag" style="color:${hex(a.type.color)}" title="${a.type.name}">${a.type.glyph}</span><span class="g">${BODIES[a.b].glyph}</span>
          <span class="n">${BODIES[a.a].name} ${a.type.name.toLowerCase()} ${BODIES[a.b].name}</span><span class="p">${a.orb.toFixed(1)}° ${a.applying ? 'applying' : 'separating'}</span></button></li>`).join('')
        : '<li class="legend">No major aspects are in range right now.</li>'));
    } else if (this.tab === 'declination') {
      const list = declinations(date), par = parallels(list);
      setHtml(this.lists.declination, `<p class="note">Distance north or south of the celestial equator. Beyond the Sun’s own limit a planet is out of bounds.</p>
        <table class="dig"><tbody>${list.map((d) => `<tr data-body="${d.id}"><td class="g">${BODIES[d.id].glyph}</td><td>${BODIES[d.id].name}</td><td class="num">${Math.abs(d.dec).toFixed(2)}° ${d.dec >= 0 ? 'N' : 'S'}</td><td class="dg ${d.oob ? 'dg-Fall' : 'dg-Peregrine'}">${d.oob ? 'Out of bounds' : ''}</td></tr>`).join('')}</tbody></table>
        <h3>Parallels</h3>${par.length ? `<ul class="rows">${par.map((p) => `<li><button data-body="${p.a}"><span class="ev-g">${BODIES[p.a].glyph} ${p.contra ? '#' : '∥'} ${BODIES[p.b].glyph}</span><span class="ev-t">${BODIES[p.a].name} ${p.contra ? 'contra-parallel' : 'parallel'} ${BODIES[p.b].name}</span><span class="p">${p.orb.toFixed(2)}°</span></button></li>`).join('')}</ul>` : '<p class="note">No parallels within one degree right now.</p>'}`);
    } else if (this.tab === 'midpoints') {
      const all = midpoints(skyPoints(date)), live = all.filter((m) => m.hits.length);
      const g = (id: string) => BODIES[id as BodyId].glyph;
      setHtml(this.lists.midpoints, `<p class="note">A midpoint is activated when another planet sits on its axis (conjunct, opposite or square), within 1.5°.</p>
        <h3>Activated now</h3>${live.length ? `<ul class="rows">${live.map((m) => m.hits.map((h) => `<li><button data-body="${h.id}"><span class="ev-g">${g(h.id)} = ${g(m.a)}/${g(m.b)}</span><span class="ev-t">${BODIES[h.id as BodyId].name} on ${BODIES[m.a as BodyId].name}/${BODIES[m.b as BodyId].name}</span><span class="p">${h.orb.toFixed(1)}°</span></button></li>`).join('')).join('')}</ul>` : '<p class="note">No midpoint is activated right now.</p>'}
        <h3>All midpoints</h3><table class="dig"><tbody>${all.map((m) => { const s = signOf(m.lon); return `<tr><td class="g">${g(m.a)}/${g(m.b)}</td><td>${BODIES[m.a as BodyId].name} / ${BODIES[m.b as BodyId].name}</td><td class="num"><span class="sg el-${s.element}">${s.glyph}</span> ${formatDegree(m.lon)}</td></tr>`; }).join('')}</tbody></table>`);
    } else if (this.tab === 'stars') {
      const hits = starHits(skyPoints(date), date, 1.5);
      setHtml(this.lists.stars, `<h3>Conjunctions now</h3>${hits.length ? `<ul class="rows">${hits.map((h) => `<li><button data-body="${h.id}"><span class="ev-g">${BODIES[h.id as BodyId].glyph} ☌ ✶</span><span class="ev-t">${BODIES[h.id as BodyId].name} with ${h.star} <small>${h.nature}</small></span><span class="p">${h.orb.toFixed(1)}°</span></button></li>`).join('')}</ul>` : '<p class="note">No planet is within 1.5° of a major fixed star.</p>'}
        <h3>Star positions</h3><table class="dig"><tbody>${FIXED_STARS.map((st) => { const lon = starLon(st, date), s = signOf(lon); return `<tr><td class="g">✶</td><td>${st.name}</td><td class="num"><span class="sg el-${s.element}">${s.glyph}</span> ${formatDegree(lon)}</td><td class="dg dg-Peregrine">${st.nature}</td></tr>`; }).join('')}</tbody></table>`);
    } else {
      const ids: BodyId[] = ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto'];
      setHtml(this.lists.dignities, `<p class="note">Essential dignity: how well placed each planet is in its present sign.</p><table class="dig"><tbody>${ids.map((id) => {
        const lon = geo(id, date).lon, i = Math.floor(lon / 30), label = dignityLabel(id, i);
        return `<tr data-body="${id}"><td class="g">${BODIES[id].glyph}</td><td>${BODIES[id].name}</td><td><span class="sg el-${SIGNS[i].element}">${SIGNS[i].glyph}</span> ${SIGNS[i].name}</td><td class="dg dg-${label}">${label}</td></tr>`;
      }).join('')}</tbody></table><p class="note">Peregrine means no special strength or weakness. Rulerships of the outer planets are the modern ones.</p>`);
    }
  }
}

// ---------- Calendar ----------
