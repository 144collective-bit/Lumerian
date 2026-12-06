// The home page: a live readout of the day for you (your strongest transits, the Moon through your houses,
// a forecast for your Sun sign from the real sky) and glass doors into every part of the app, each with a
// live hint of what is waiting behind it.
import { geo, moonInfo } from './ephemeris';
import { SIGNS, signOf, type Sign } from './correspondences';
import { buildChart, loadStore, type Chart } from './natal';
import { loadProfile } from './profile';
import { dayTransits, moonDay, signForecast, pointName } from './daily';
import { cardOfDay } from './sheets';
import { loadProgress, dayKey, streak } from './progress';
import { dueToday } from './flashcards';
import { LESSON_ORDER } from './guide';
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

  constructor(private hooks: HomeHooks) {}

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

    el.innerHTML = `${hero}<div class="h-read">${day}${fc}</div><h3 class="h-doors-t">Explore</h3><div class="h-doors">${this.doors(now, chart)}</div>`;
    el.classList.toggle('quiet', quiet);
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
    return doors.map((d, i) => `<${d.id === 'library' ? 'a href="library.html"' : 'button'} class="h-door" data-h="${d.id}" style="--i:${i + 3}">
      <span class="h-dg" aria-hidden="true">${d.glyph}</span><b>${d.title}</b><small>${esc(d.hint)}</small></${d.id === 'library' ? 'a' : 'button'}>`).join('');
  }

  private click(e: Event) {
    const t = e.target as HTMLElement;
    const s = t.closest<HTMLElement>('[data-sign]');
    if (s) { try { localStorage.setItem(SUN_KEY, s.dataset.sign!); } catch { /* storage unavailable */ } this.draw(); return; }
    const h = t.closest<HTMLElement>('[data-h]')?.dataset.h; if (!h) return;
    switch (h) {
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
      case 'cards': this.hooks.book('alchemy', 'practice/flashcards'); break;
      default: return; // the Library is a plain link
    }
  }
}
