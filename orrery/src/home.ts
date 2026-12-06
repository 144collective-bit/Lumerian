// The home page: a live readout of the day for you (your strongest transits, the Moon through your houses,
// a forecast for your Sun sign from the real sky) and glass doors into every part of the app, each with a
// live hint of what is waiting behind it.
import { geo, moonInfo } from './ephemeris';
import { SIGNS, BODIES, signOf, type Sign } from './correspondences';
import { buildChart, loadStore, type Chart } from './natal';
import { loadProfile } from './profile';
import { dayTransits, moonDay, signForecast, pointName } from './daily';
import { cardOfDay } from './sheets';
import { loadProgress, dayKey, streak } from './progress';
import { dueToday } from './flashcards';
import { LESSON_ORDER } from './guide';
import { stats } from './stats';
import { checkBadges, allBadges, type Badge } from './achievements';
import { toast } from './modal';
import { Backdrop } from './backdrop';
import { recapDue, recapWeek, putAway, weekStats, weekLine } from './week';
import { call } from './rpc';
import { natalPoints } from './natal';
import { ASPECT_TYPES } from './ephemeris';
import type { SkyEvent, TimelineHit } from './compute';
import { initInstall, installHtml, installAct } from './install';
import type { Door, BookId } from './pages';

export interface HomeHooks {
  open(door: Door): void;
  sky(): void;
  book(book: BookId, path?: string): void;
  openChart(): void;
  welcome(): void;
}

const esc = (x: string) => x.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
const SUN_KEY = 'orrery.sunsign';
const LESSON_NAMES: Record<string, string> = { elements: 'The four elements', signs: 'The signs', cards: 'The cards', metals: 'The metals', work: 'The Great Work', spreads: 'Spreads', decans: 'The decans', hours: 'Planetary hours', chart: 'Your chart', together: 'All together' };

function bigThree(c: Chart): string {
  const at = (id: string) => signOf(c.placements.find((p) => p.id === id)!.lon);
  return `☉ ${at('sun').name} · ☽ ${at('moon').name}${c.asc !== null ? ` · AC ${signOf(c.asc).name}` : ''}`;
}
/** A progress ring: `frac` of the circle drawn, with text in the middle. */
export function ring(frac: number, inner: string, size = 64): string {
  const r = 26, c = 2 * Math.PI * r, f = Math.max(0, Math.min(1, frac));
  return `<span class="hp-ring" style="--c:${c.toFixed(1)};--o:${(c * (1 - f)).toFixed(1)};width:${size}px;height:${size}px"><svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="${r}" class="tr"/><circle cx="32" cy="32" r="${r}" class="fg"/></svg><span>${inner}</span></span>`;
}
const BODIES_GLYPH = (id: string) => (BODIES as Record<string, { glyph: string }>)[id]?.glyph ?? '';
function greeting(h: number) { return h < 5 ? 'Good night' : h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'; }

/** A small Moon drawn at its phase: the lit part as an SVG path. */
export function moonSvg(angle: number, size = 44): string {
  const r = 20, waxing = angle < 180, f = Math.cos((angle * Math.PI) / 180); // 1 new, -1 full
  const rx = Math.abs(f) * r, outer = waxing ? 1 : 0, inner = f > 0 ? (waxing ? 0 : 1) : (waxing ? 1 : 0);
  const d = `M22 2 A${r} ${r} 0 0 ${outer} 22 42 A${rx.toFixed(2)} ${r} 0 0 ${inner} 22 2Z`;
  return `<svg class="h-moon" viewBox="0 0 44 44" width="${size}" height="${size}" aria-hidden="true"><circle cx="22" cy="22" r="${r}" class="dark"/><path d="${d}" class="lit"/></svg>`;
}

export class Home {
  private el: HTMLElement | null = null;
  private drawnAt = 0;
  private clock = 0;
  private allBadges = false;
  private backdrop = new Backdrop();
  private weekOpen = false;
  private weekSky: { key: string; past: SkyEvent[] | null; ahead: SkyEvent[] | null; mine: TimelineHit[] | null } = { key: '', past: null, ahead: null, mine: null };
  private fresh = new Set<string>();

  constructor(private hooks: HomeHooks) {
    initInstall(() => { if (this.el && !this.el.closest('section')?.hidden) this.draw(true); });
  }

  private myChart(): Chart | null {
    const p = loadProfile(), store = loadStore();
    const b = store.charts.find((c) => c.id === p.me) ?? (store.charts.length === 1 ? store.charts[0] : null);
    try { return b ? buildChart(b, store.system) : null; } catch { return null; }
  }

  private sunSign(chart: Chart | null): Sign | null {
    if (chart) return signOf(chart.placements.find((p) => p.id === 'sun')!.lon);
    const n = Number(localStorage.getItem(SUN_KEY));
    return localStorage.getItem(SUN_KEY) !== null && SIGNS[n] ? SIGNS[n] : null;
  }

  /** Draws the page into its section. Called each time Home is shown. */
  render(section: HTMLElement) {
    const el = section.querySelector<HTMLElement>('.page-in') ?? section;
    const first = !this.el;
    this.el = el;
    el.classList.remove('guide');
    el.classList.add('home');
    if (first) section.addEventListener('click', (e) => this.click(e));
    this.draw();
    this.backdrop.start(section);
    window.clearInterval(this.clock);
    this.clock = window.setInterval(() => this.tick(section), 30000);
  }

  private tick(section: HTMLElement) {
    if (section.hidden) { window.clearInterval(this.clock); return; }
    // the readout itself changes slowly: redraw it every ten minutes, and when the day turns
    if (Date.now() - this.drawnAt > 10 * 60000) this.draw(true);
  }

  private draw(quiet = false) {
    const el = this.el; if (!el) return;
    const now = new Date(); this.drawnAt = now.getTime();
    const got = checkBadges(now);
    if (got.length) { this.fresh = new Set(got.map((b) => b.id)); this.celebrate(got); }
    const chart = this.myChart(), sun = this.sunSign(chart), name = loadProfile().name;
    const moon = moonInfo(now), moonSign = signOf(geo('moon', now).lon), sunNow = signOf(geo('sun', now).lon);
    const date = now.toLocaleDateString([], { weekday: 'long', day: 'numeric', month: 'long' });

    const hero = `<header class="h-hero">
      <p class="h-date">${esc(date)}</p>
      <h2 class="h-greet">${greeting(now.getHours())}${name ? `, <em>${esc(name)}</em>` : ''}</h2>
      <div class="h-sky">${moonSvg(moon.angle)}<p><b>${esc(moon.name)}</b> in ${moonSign.glyph} ${moonSign.name}<br><small>Sun in ${sunNow.glyph} ${sunNow.name} · ${Math.round(moon.illum * 100)}% lit</small></p></div>
    </header>`;

    let day = '';
    if (chart) {
      const tr = dayTransits(chart, now).slice(0, 3), md = moonDay(chart, now);
      const top = tr[0];
      day = `<section class="h-card h-day" style="--i:0">
        <h3><span aria-hidden="true">✶</span> Your day</h3>
        ${top ? `<p class="h-head">${esc(top.headline)}</p><p>${esc(top.text)}</p>
          <p class="h-tag">${pointName(top.a.a)} ${top.a.type.glyph ?? ''} your ${pointName(top.a.b)} · ${top.a.orb.toFixed(1)}°</p>` : '<p class="h-head">A quiet sky for you</p><p>No major transits are close to your chart today: a day that is yours to shape.</p>'}
        ${tr.length > 1 ? `<ul class="h-more">${tr.slice(1).map((t) => `<li><b>${esc(t.headline)}</b> <small>${pointName(t.a.a)} to your ${pointName(t.a.b)}</small></li>`).join('')}</ul>` : ''}
        <button class="h-link" data-h="transits">All your transits ›</button>
      </section>
      <section class="h-card h-moonday" style="--i:1">
        <h3>${moonSvg(moon.angle, 22)} The Moon in your ${md.solar ? 'solar ' : ''}houses</h3>
        <p>${esc(md.text)}</p>
        <button class="h-link" data-h="chart">Your chart ›</button>
      </section>`;
    } else {
      day = `<section class="h-card h-cast" style="--i:0">
        <h3><span aria-hidden="true">✶</span> Make it yours</h3>
        <p>Add your birth date, time and place and this page becomes a daily reading of your own chart: the planets touching it today and where the Moon is passing through your houses.</p>
        <button class="w-go" data-h="cast">Cast my chart</button>
      </section>`;
    }

    let fc = '';
    if (sun) {
      const f = signForecast(sun, now);
      fc = `<section class="h-card h-fc" style="--i:2">
        <h3><span class="h-sg" aria-hidden="true">${sun.glyph}</span> ${sun.name} today ${chart ? '' : '<button class="h-chg" data-h="unsign" aria-label="Change sign">change</button>'}</h3>
        ${f.lines.map((l) => `<p>${esc(l)}</p>`).join('')}
        <p class="h-src">Read from today’s real sky, not a stock horoscope.</p>
      </section>`;
    } else {
      fc = `<section class="h-card h-fc" style="--i:2">
        <h3>Your Sun sign today</h3>
        <p>Pick your sign for a forecast read from the planets as they stand right now.</p>
        <div class="h-signs">${SIGNS.map((s, i) => `<button data-sign="${i}" title="${s.name}"><span aria-hidden="true">${s.glyph}</span><small>${s.name}</small></button>`).join('')}</div>
      </section>`;
    }

    el.innerHTML = `${hero}${this.progress(now)}${this.weekHtml(now, chart)}<div class="h-read">${day}${fc}</div>${installHtml()}<h3 class="h-doors-t">Explore</h3><div class="h-doors">${this.doors(now, chart)}</div>`;
    el.classList.toggle('quiet', quiet);
  }

  private progress(now: Date): string {
    const st = stats(now), done = st.rituals.filter((r) => r.done).length;
    const wd = (k: string) => new Date(k + 'T12:00:00').toLocaleDateString([], { weekday: 'narrow' });
    const tile = (h: string, ringHtml: string, label: string, sub: string) => `<button class="hp-tile" data-h="${h}">${ringHtml}<b>${label}</b><small>${sub}</small></button>`;
    const count = (n: number) => `<span class="hp-num">${n}</span>`;
    return `<section class="h-card h-prog" style="--i:3">
      <h3><span aria-hidden="true">✶</span> Your progress ${this.weekOpen || recapDue(now) ? '' : '<button class="h-chg" data-h="week">Your week ›</button>'}</h3>
      <div class="hp-top">
        <div class="hp-today">${ring(done / st.rituals.length, `<b>${done}/${st.rituals.length}</b><small>today</small>`, 70)}
          <ul>${st.rituals.map((r) => `<li><button data-h="r-${r.id}" class="${r.done ? 'done' : ''}"><span class="ck" aria-hidden="true">${r.done ? '✓' : ''}</span>${r.label} <small>${esc(r.hint)}</small></button></li>`).join('')}</ul>
        </div>
        <div class="hp-week" aria-label="${st.streak}-day streak">
          <p class="hp-streak"><b>${st.streak}</b> day${st.streak === 1 ? '' : 's'} in a row</p>
          <ol>${st.week.map((d, i) => `<li class="${d.on ? 'on' : ''}${i === 6 ? ' now' : ''}" title="${d.day}"><i></i><small>${wd(d.day)}</small></li>`).join('')}</ol>
        </div>
      </div>
      <div class="hp-stats">
        ${tile('alchemy', ring(st.lessons.done / st.lessons.total, `${st.lessons.done}`, 50), 'Lessons', `of ${st.lessons.total} passed`)}
        ${tile('cards', ring(st.cards.learned / st.cards.total, `${st.cards.learned}`, 50), 'Cards', 'learned')}
        ${tile('read', count(st.read), 'Read', 'entries')}
        ${tile('today', count(st.journal.entries), 'Journal', st.journal.today ? 'today ✓' : 'entries')}
        ${tile('readings', count(st.readings), 'Readings', 'saved')}
      </div>
      ${this.badgesHtml()}
      ${st.weak ? `<p class="hp-weak">Weakest link: <b>${esc(st.weak.name)}</b> (${st.weak.pct}% right) <button class="h-link" data-h="weak" data-path="${esc(st.weak.review)}">Review ›</button></p>` : ''}
    </section>`;
  }

  private weekHtml(now: Date, chart: Chart | null): string {
    if (!this.weekOpen && !recapDue(now)) return '';
    const w = recapWeek(now), st = weekStats(now);
    this.loadWeekSky(now, chart, w.key);
    const fmt = (d: Date) => d.toLocaleDateString([], { month: 'short', day: 'numeric' });
    const chips = [
      st.newCards && `${st.newCards} new card${st.newCards === 1 ? '' : 's'}`,
      st.answers && `${st.answers} daily question${st.answers === 1 ? '' : 's'} answered`,
      st.journal && `${st.journal} journal entr${st.journal === 1 ? 'y' : 'ies'}`,
      st.readings && `${st.readings} reading${st.readings === 1 ? '' : 's'}`,
    ].filter(Boolean) as string[];
    const dn = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
    return `<section class="h-card h-week" style="--i:3">
      <h3><span aria-hidden="true">☷</span> Your week · ${fmt(w.from)} – ${fmt(w.to)} <button class="h-chg" data-h="week-away">${recapDue(now) ? 'Done' : 'Close'}</button></h3>
      <p class="h-head">${esc(weekLine(st))}</p>
      <ol class="wk-days">${st.days.map((d, i) => `<li class="${d ? 'on' : d === null ? 'later' : ''}"><i></i><small>${dn[i]}</small></li>`).join('')}</ol>
      ${chips.length ? `<p class="wk-chips">${chips.map((c) => `<span>${esc(c)}</span>`).join('')}</p>` : ''}
      ${st.badges.length ? `<p class="wk-badges">Badges earned: ${st.badges.map((b) => `<b><span aria-hidden="true">${b.glyph}</span> ${esc(b.name)}</b>`).join(' ')}</p>` : ''}
      <div class="wk-cols">
        <div><h4>The sky this week</h4><ul class="wk-ev" data-wk="past">${this.eventsHtml(this.weekSky.past)}</ul></div>
        <div><h4>The week ahead</h4><ul class="wk-ev" data-wk="ahead">${this.eventsHtml(this.weekSky.ahead, this.weekSky.mine)}</ul></div>
      </div>
    </section>`;
  }

  private eventsHtml(ev: SkyEvent[] | null, mine: TimelineHit[] | null = null): string {
    if (!ev) return '<li class="wk-wait">Reading the sky…</li>';
    const day = (t: number) => new Date(t).toLocaleDateString([], { weekday: 'short', day: 'numeric' });
    // sign changes, stations, lunations and eclipses first; exact aspects only fill a quiet week
    const main = ev.filter((e) => e.kind !== 'aspect'), big = (main.length >= 4 ? main : [...main, ...ev.filter((e) => e.kind === 'aspect').slice(0, 4 - main.length)].sort((x, y) => x.t - y.t)).slice(0, 5);
    const items = big.map((e) => ({ t: e.t, html: `<li><span class="wk-d">${day(e.t)}</span><span class="wk-g" aria-hidden="true">${e.glyphs}</span>${esc(e.text)}</li>` }));
    for (const h of (mine ?? []).slice(0, 3)) {
      const type = ASPECT_TYPES.find((a) => a.angle === h.angle);
      items.push({ t: h.t, html: `<li class="mine"><span class="wk-d">${day(h.t)}</span><span class="wk-g" aria-hidden="true">${BODIES_GLYPH(h.a)} ${type?.glyph ?? ''}</span>${esc(pointName(h.a))} ${esc(type?.name.toLowerCase() ?? '')} your ${esc(pointName(h.b))}</li>` });
    }
    const rows = items.sort((x, y) => x.t - y.t).map((x) => x.html);
    return rows.length ? rows.join('') : '<li class="wk-wait">A quiet week in the sky: no sign changes, stations or lunations.</li>';
  }

  private loadWeekSky(now: Date, chart: Chart | null, key: string) {
    if (this.weekSky.key === key) return;
    this.weekSky = { key, past: null, ahead: null, mine: null };
    const w = recapWeek(now), start = w.from.getTime(), soFar = Math.min(7, Math.max(0.1, (now.getTime() - start) / 864e5));
    const fill = () => {
      if (this.weekSky.key !== key || !this.el) return;
      const p = this.el.querySelector('[data-wk="past"]'), a = this.el.querySelector('[data-wk="ahead"]');
      if (p) p.innerHTML = this.eventsHtml(this.weekSky.past);
      if (a) a.innerHTML = this.eventsHtml(this.weekSky.ahead, this.weekSky.mine);
    };
    const t0 = now.getTime();
    void call('eventsFor', start, soFar, false).then((ev) => { if (this.weekSky.key === key) { this.weekSky.past = ev; fill(); } }).catch(() => {});
    void Promise.all([
      call('eventsFor', t0, 7, false),
      chart ? call('timeline', natalPoints(chart), t0, 7, ['sun', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto']) : Promise.resolve([] as TimelineHit[]),
    ]).then(([ev, mine]) => { if (this.weekSky.key === key) { this.weekSky.ahead = ev; this.weekSky.mine = mine.filter((h) => ['sun', 'moon', 'asc', 'mc', 'mercury', 'venus', 'mars'].includes(h.b)); fill(); } }).catch(() => {});
  }

  private celebrate(got: Badge[]) {
    window.setTimeout(() => toast(got.length === 1 ? `${got[0].glyph}  Badge earned: ${got[0].name}` : got.length <= 3 ? `✦  Badges earned: ${got.map((b) => b.name).join(', ')}` : `✦  ${got.length} badges earned: see them under Your progress`), 900);
  }

  private badgesHtml(): string {
    const all = allBadges(), earned = all.filter((x) => x.on).sort((a, b) => (b.on! < a.on! ? -1 : b.on! > a.on! ? 1 : 0)), locked = all.filter((x) => !x.on);
    const medal = (x: { b: Badge; on: string | null }, i: number) => `<li class="hb${x.on ? ' on' : ''}${x.b.tier ? ' gold' : ''}${this.fresh.has(x.b.id) ? ' new' : ''}" style="--j:${i}" title="${esc(x.b.name)}: ${esc(x.b.how)}${x.on ? ` (earned ${x.on})` : ''}">
      <span class="hb-m" aria-hidden="true">${x.b.glyph}</span>${this.allBadges ? `<b>${esc(x.b.name)}</b><small>${esc(x.b.how)}</small>` : `<small>${esc(x.b.name)}</small>`}</li>`;
    const shown = this.allBadges ? [...earned, ...locked] : [...earned.slice(0, 5), ...locked.slice(0, Math.max(1, 6 - Math.min(5, earned.length)))];
    return `<div class="hp-badges">
      <p class="hp-bh"><b>Badges</b> <small>${earned.length} of ${all.length}</small><button class="h-link" data-h="badges">${this.allBadges ? 'Fewer' : 'See all'} ›</button></p>
      <ul class="${this.allBadges ? 'all' : 'row'}">${shown.map(medal).join('')}</ul>
    </div>`;
  }

  private doors(now: Date, chart: Chart | null): string {
    const today = dayKey(now), p = loadProgress();
    const card = cardOfDay(now), st = streak(today, p), due = dueToday(today, p).length;
    const next = LESSON_ORDER.find((id) => !p.lessons[id]?.done);
    const moon = moonInfo(now), mercury = (() => { const a = geo('mercury', now).lon, b = geo('mercury', new Date(now.getTime() + 864e5)).lon; return ((b - a + 540) % 360) - 180 < 0; })();
    const doors: { id: string; glyph: string; title: string; hint: string }[] = [
      { id: 'sky', glyph: '☉', title: 'Sky', hint: 'The solar system in 3D, live' },
      { id: 'today', glyph: '☽', title: 'Today', hint: `${moon.name}${mercury ? ' · Mercury retrograde' : ''}` },
      { id: 'chart', glyph: '◉', title: 'My chart', hint: chart ? bigThree(chart) : 'Cast your birth chart' },
      { id: 'astrology', glyph: '♈︎', title: 'Astrology', hint: 'Signs, planets, houses, aspects' },
      { id: 'tarot', glyph: '✦', title: 'Tarot', hint: `Card of the day: ${card.title}` },
      { id: 'alchemy', glyph: '🜂', title: 'Alchemy', hint: next ? `Next lesson: ${LESSON_NAMES[next] ?? next}` : 'All ten lessons passed' },
      { id: 'cards', glyph: '⧉', title: 'Flashcards', hint: `${due ? `${due} due today` : 'All caught up'}${st.count ? ` · ${st.count}-day streak` : ''}` },
      { id: 'calendar', glyph: '☷', title: 'Calendar', hint: 'Moons, stations and ingresses' },
      { id: 'library', glyph: '❦', title: 'Library', hint: 'Hall, Bullinger and Blavatsky' },
    ];
    return doors.map((d, i) => `<${d.id === 'library' ? 'a href="library.html"' : 'button'} class="h-door" data-h="${d.id}" style="--i:${i + 4}">
      <span class="h-dg" aria-hidden="true">${d.glyph}</span><b>${d.title}</b><small>${esc(d.hint)}</small></${d.id === 'library' ? 'a' : 'button'}>`).join('');
  }

  private click(e: Event) {
    const t = e.target as HTMLElement;
    const s = t.closest<HTMLElement>('[data-sign]');
    if (s) { try { localStorage.setItem(SUN_KEY, s.dataset.sign!); } catch { /* storage unavailable */ } this.draw(); return; }
    const h = t.closest<HTMLElement>('[data-h]')?.dataset.h; if (!h) return;
    if (h.startsWith('install')) { void installAct(h).then((again) => { if (again) this.draw(true); }); return; }
    switch (h) {
      case 'badges': this.allBadges = !this.allBadges; this.fresh.clear(); { const b = this.el?.querySelector('.hp-badges'); if (b) b.outerHTML = this.badgesHtml(); } break;
      case 'week': this.weekOpen = true; this.draw(true); this.el?.querySelector('.h-week')?.scrollIntoView({ behavior: 'smooth', block: 'center' }); break;
      case 'week-away': if (recapDue(new Date())) putAway(new Date()); this.weekOpen = false; this.draw(true); break;
      case 'unsign': try { localStorage.removeItem(SUN_KEY); } catch { /* storage unavailable */ } this.draw(); break;
      case 'cast': this.hooks.welcome(); break;
      case 'sky': this.hooks.sky(); break;
      case 'today': this.hooks.open({ sheet: 'today' }); break;
      case 'calendar': this.hooks.open({ sheet: 'calendar' }); break;
      case 'transits': this.hooks.open({ sheet: 'me', tab: 'transits' }); break;
      case 'chart': if (this.myChart()) this.hooks.openChart(); else this.hooks.welcome(); break;
      case 'astrology': this.hooks.book('astrology'); break;
      case 'tarot': this.hooks.book('tarot'); break;
      case 'alchemy': this.hooks.book('alchemy'); break;
      case 'cards': case 'r-cards': this.hooks.book('alchemy', 'practice/flashcards'); break;
      case 'r-journal': this.hooks.open({ sheet: 'today' }); break;
      case 'r-lesson': { const next = LESSON_ORDER.find((id) => !loadProgress().lessons[id]?.done); this.hooks.book('alchemy', next ? `lessons/${next}` : 'practice/quiz'); break; }
      case 'read': this.hooks.book('astrology'); break;
      case 'readings': this.hooks.open({ sheet: 'me', tab: 'readings' }); break;
      case 'weak': { const [b, ...rest] = (t.closest<HTMLElement>('[data-path]')?.dataset.path ?? '').split('/'); if (b === 'astrology' || b === 'tarot' || b === 'alchemy') this.hooks.book(b, rest.join('/')); break; }
      default: return; // the Library is a plain link
    }
  }
}
