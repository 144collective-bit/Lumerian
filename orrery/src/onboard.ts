// The welcome, shown once on a first visit: a name, a birth date, time and place (which make the natal
// chart), the Sun, Moon and Rising revealed, and an optional emailed sign-in link to keep it all safe.
import { BODIES, signOf, formatDegree } from './correspondences';
import { buildChart, loadStore, saveStore, searchPlaces, zonedToUtc, type Place, type Birth } from './natal';
import { loadProfile, saveProfile } from './profile';
import { ELEMENT_LORE } from './alchemy';

const KEY = 'orrery.onboarded';
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));

/** A first visit: never welcomed, no charts, and the tour never taken (so people from before the welcome are left be). */
export function needsWelcome(toured: boolean): boolean {
  try { return !localStorage.getItem(KEY) && !toured && loadStore().charts.length === 0; } catch { return false; }
}
export const markWelcomed = () => { try { localStorage.setItem(KEY, '1'); } catch { /* storage unavailable */ } };

interface Hooks {
  /** Email a sign-in link; resolves to an error message, or null when sent. */
  sendLink: (email: string) => Promise<string | null>;
  signedIn: () => string | null;
  /** Called at the end, with whether a chart was made. */
  done: (madeChart: boolean) => void;
}

const SIGN_SAY: Record<string, string> = {
  Fire: 'warmth, courage and the will to begin', Earth: 'patience, craft and the sense of what is real',
  Air: 'ideas, words and the space between people', Water: 'feeling, memory and the pull of the tides',
};

export class Welcome {
  private el: HTMLElement;
  private step = 0;
  private name = '';
  private date = '';
  private time = '';
  private unknown = false;
  private place: Place | null = null;
  private results: Place[] = [];
  private searchTimer = 0;
  private searchTicket = 0;
  private message = '';
  private madeChart = false;
  private email = '';

  constructor(private hooks: Hooks) {
    this.el = document.createElement('div');
    this.el.id = 'welcome';
    this.el.setAttribute('role', 'dialog');
    this.el.setAttribute('aria-modal', 'true');
    this.el.setAttribute('aria-labelledby', 'welcome-title');
    document.body.append(this.el);
    this.el.addEventListener('click', (e) => this.onClick(e));
    this.el.addEventListener('input', (e) => this.onInput(e));
    this.el.addEventListener('submit', (e) => { e.preventDefault(); this.next(); });
    this.render();
    requestAnimationFrame(() => this.el.classList.add('in'));
  }

  private dots() { return `<div class="w-dots" aria-hidden="true">${[0, 1, 2, 3].map((i) => `<i class="${i === this.step ? 'on' : i < this.step ? 'past' : ''}"></i>`).join('')}</div>`; }

  private body(): string {
    const msg = this.message ? `<p class="w-msg" role="alert">${esc(this.message)}</p>` : '';
    if (this.step === 0) return `
      <div class="w-orb" aria-hidden="true"><i></i><i></i><i></i></div>
      <h1 id="welcome-title">Welcome to Lumerian</h1>
      <p class="w-lede">Astrology and tarot, read from the real sky above you and the sky the day you were born. And Hermetics: alchemy, one room at a time.</p>
      <form class="w-form"><label>What should we call you?<input name="name" autocomplete="given-name" maxlength="40" value="${esc(this.name)}" placeholder="Your first name"></label>${msg}
        <button class="primary w-go" type="submit">Begin</button></form>
      <button class="link w-skip" data-w="signin">I have an account: sign in</button>`;
    if (this.step === 1) return `
      <h1 id="welcome-title">When and where were you born${this.name ? `, ${esc(this.name)}` : ''}?</h1>
      <p class="w-lede">This casts your natal chart: the sky at your first breath. It stays on this device unless you sign in.</p>
      <form class="w-form">
        <label>Date of birth<input name="date" type="date" value="${this.date}" required></label>
        <label>Time of birth <small>as exact as you know it</small><input name="time" type="time" value="${this.time}" ${this.unknown ? 'disabled' : ''}></label>
        <label class="w-check"><input type="checkbox" name="unknown" ${this.unknown ? 'checked' : ''}><span>I don’t know my birth time <small>(no Rising sign or houses)</small></span></label>
        <label>Place of birth<input name="place" autocomplete="off" value="${esc(this.place?.label ?? '')}" placeholder="Start typing a town or city" aria-describedby="w-places"></label>
        <ul id="w-places" class="w-places" role="listbox">${this.results.map((r, i) => `<li><button type="button" data-w="place:${i}" role="option">${esc(r.label)}</button></li>`).join('')}</ul>
        ${msg}<button class="primary w-go" type="submit">Cast my chart</button></form>
      <button class="link w-skip" data-w="skipchart">Skip for now</button>`;
    if (this.step === 2) return this.reveal();
    const user = this.hooks.signedIn();
    return `
      <h1 id="welcome-title">${user ? 'You’re signed in' : 'Keep it safe'}</h1>
      ${user ? `<p class="w-lede">Signed in as ${esc(user)}. Your chart and everything you save follow you to every device.</p><button class="primary w-go" data-w="finish">Enter Lumerian</button>`
      : `<p class="w-lede">Sign in with just your email to keep your chart, journal and progress on every device. No password: we email you a link.</p>
      <form class="w-form"><label>Email<input name="email" type="email" autocomplete="email" value="${esc(this.email)}" placeholder="you@example.com"></label>${msg}
        <button class="primary w-go" type="submit">Email me a sign-in link</button></form>
      <button class="link w-skip" data-w="finish">Not now: enter Lumerian</button>`}`;
  }

  private reveal(): string {
    const store = loadStore(), b = store.charts.find((c) => c.id === loadProfile().me);
    if (!b) { this.step = 3; return this.body(); }
    const c = buildChart(b, store.system), at = (id: string) => c.placements.find((p) => p.id === id)!.lon;
    const card = (k: number, label: string, glyph: string, lon: number | null, line: string) => {
      if (lon === null) return `<div class="w-big" style="--d:${k}"><span class="g ac">AC</span><b>${label}</b><span>needs a birth time</span></div>`;
      const s = signOf(lon);
      return `<div class="w-big el-${s.element}" style="--d:${k}"><span class="g${glyph === 'AC' ? ' ac' : ''}" aria-hidden="true">${glyph}</span><b>${label}</b><span class="s">${s.glyph} ${s.name} <small>${formatDegree(lon)}</small></span><small class="w-line">${line} ${s.element.toLowerCase()}: ${SIGN_SAY[s.element]}.</small></div>`;
    };
    const sun = signOf(at('sun'));
    return `
      <h1 id="welcome-title">${this.name ? `${esc(this.name)}, here` : 'Here'} is your sky</h1>
      <div class="w-bigs">${card(0, 'Sun', BODIES.sun.glyph, at('sun'), 'Who you are becoming, in')}${card(1, 'Moon', BODIES.moon.glyph, at('moon'), 'What you need, in')}${card(2, 'Rising', 'AC', c.asc, 'How you meet the world, in')}</div>
      <p class="w-lede">Your Sun is in ${sun.name}, a ${sun.element} sign: ${esc(ELEMENT_LORE[sun.element].gift)}. Each day the app will read the moving sky against this chart.</p>
      <button class="primary w-go" data-w="next">Continue</button>`;
  }

  private render() {
    this.el.innerHTML = `<div class="w-card" data-step="${this.step}">${this.dots()}<div class="w-step">${this.body()}</div></div>`;
    requestAnimationFrame(() => this.el.querySelector<HTMLElement>('.w-step input:not([type=checkbox]), .w-step .w-go')?.focus());
  }
  /** Move to another step with a short crossfade. */
  private go(step: number) {
    const s = this.el.querySelector<HTMLElement>('.w-step');
    this.message = '';
    if (!s || matchMedia('(prefers-reduced-motion: reduce)').matches) { this.step = step; this.render(); return; }
    s.classList.add('out');
    window.setTimeout(() => { this.step = step; this.render(); }, 220);
  }

  private read() {
    const f = this.el.querySelector('form');
    if (!f) return;
    const d = new FormData(f);
    if (this.step === 0) this.name = String(d.get('name') ?? '').trim();
    if (this.step === 1) { this.date = String(d.get('date') ?? ''); this.time = String(d.get('time') ?? ''); this.unknown = d.get('unknown') === 'on'; }
    if (this.step === 3) this.email = String(d.get('email') ?? '').trim();
  }
  private say(m: string) { this.message = m; this.render(); }

  private next() {
    this.read();
    if (this.step === 0) {
      if (this.name) { const p = loadProfile(); p.name = this.name; saveProfile(p); }
      this.go(1);
    } else if (this.step === 1) this.cast();
    else if (this.step === 2) this.go(3);
    else if (this.step === 3) void this.link();
  }

  private cast() {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(this.date)) return this.say('Enter your date of birth.');
    if (!this.unknown && !/^\d{2}:\d{2}/.test(this.time)) return this.say('Enter your birth time, or tick “I don’t know my birth time”.');
    if (!this.place) return this.say('Type your birthplace and choose it from the list.');
    const time = this.unknown ? null : this.time.slice(0, 5);
    let utc: number;
    try { utc = zonedToUtc(this.date, time ?? '12:00', this.place.tz); } catch { return this.say('That time zone is not known to this browser.'); }
    if (!isFinite(utc)) return this.say('That date could not be read.');
    const store = loadStore();
    const birth: Birth = { id: Date.now().toString(36), name: this.name || 'Me', date: this.date, time, place: this.place.label, lat: this.place.lat, lon: this.place.lon, tz: this.place.tz, utc };
    store.charts.push(birth); store.active = birth.id;
    if (!saveStore(store)) return this.say('This device would not save the chart.');
    const p = loadProfile(); p.me = birth.id; saveProfile(p);
    this.madeChart = true;
    this.go(2);
  }

  private async link() {
    const err = await this.hooks.sendLink(this.email);
    if (err) return this.say(err);
    this.el.querySelector('.w-step')!.innerHTML = `<h1 id="welcome-title">Check your email</h1>
      <p class="w-lede">A sign-in link is on its way to ${esc(this.email)}. Open it on this device to finish signing in; until then, everything is kept here.</p>
      <button class="primary w-go" data-w="finish">Enter Lumerian</button>`;
    this.el.querySelector<HTMLElement>('.w-go')?.focus();
  }

  private onInput(e: Event) {
    const t = e.target as HTMLInputElement;
    if (t.name === 'unknown') { const time = this.el.querySelector<HTMLInputElement>('input[name=time]'); if (time) time.disabled = t.checked; return; }
    if (t.name !== 'place') return;
    this.place = null;
    clearTimeout(this.searchTimer);
    const q = t.value.trim();
    if (q.length < 2) { this.results = []; this.drawPlaces(); return; }
    this.searchTimer = window.setTimeout(async () => {
      const ticket = ++this.searchTicket;
      try { const r = await searchPlaces(q); if (ticket === this.searchTicket) { this.results = r; this.drawPlaces(); } }
      catch { if (ticket === this.searchTicket) { this.results = []; this.drawPlaces('The place lookup could not be reached. Check the connection.'); } }
    }, 350);
  }
  private drawPlaces(note = '') {
    const ul = this.el.querySelector('.w-places');
    if (ul) ul.innerHTML = note ? `<li class="w-note">${esc(note)}</li>` : this.results.map((r, i) => `<li><button type="button" data-w="place:${i}" role="option">${esc(r.label)}</button></li>`).join('');
  }

  private onClick(e: Event) {
    const t = (e.target as HTMLElement).closest<HTMLElement>('[data-w]');
    if (!t) return;
    const [act, arg] = t.dataset.w!.split(':');
    if (act === 'place') {
      this.place = this.results[Number(arg)];
      const input = this.el.querySelector<HTMLInputElement>('input[name=place]');
      if (input) input.value = this.place.label;
      this.results = []; this.drawPlaces();
      this.el.querySelector<HTMLElement>('.w-go')?.focus();
    } else if (act === 'next') this.next();
    else if (act === 'skipchart') this.go(3);
    else if (act === 'signin') this.go(3);
    else if (act === 'finish') this.finish();
  }

  private finish() {
    markWelcomed();
    this.el.classList.remove('in');
    this.el.classList.add('leaving');
    window.setTimeout(() => this.el.remove(), matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 450);
    this.hooks.done(this.madeChart);
  }
}
