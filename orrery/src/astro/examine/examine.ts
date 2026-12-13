// Examine: one body at a time, full screen. Its globe turns behind a large title; the bodies before and after it
// sit at the screen's edges and are chosen with a tap (or ← and →). Below, the measured facts.
import { byId, esc, fmtNum, fmtDays, fmtKm, val, type Body } from '../data';
import { Globe, Portraits } from './globe';
import { ORDER, LEDE, GUIDE, eyebrow, liveLine, type ExamineId } from './bodies';
import './examine.css';

const isId = (s: string): s is ExamineId => (ORDER as readonly string[]).includes(s);
const up = (s: string) => s.toUpperCase();

export interface ExamineHooks { fly: (id: string) => string; guide: (path: string) => string; onShow?: (id: ExamineId) => void }

export class Examine {
  readonly el: HTMLElement;
  private globe: Globe;
  private portraits = new Portraits();
  private id?: ExamineId;
  get current(): ExamineId | undefined { return this.id; }
  private entT?: ReturnType<typeof setTimeout>;
  private q = <T extends HTMLElement>(s: string) => this.el.querySelector<T>(s)!;

  constructor(host: HTMLElement, private hooks: ExamineHooks) {
    const imgs = (slot: string) => ORDER.map((id) => `<img data-body="${id}" alt="" data-slot="${slot}">`).join('');
    host.insertAdjacentHTML('beforeend', `
      <section class="ex" aria-label="Examine a body" tabindex="-1">
        <div class="ex-stage">
          <canvas class="ex-globe" aria-hidden="true"></canvas>
          <div class="ex-scrim" aria-hidden="true"></div>
          <div class="ex-copy">
            <div class="ex-col ex-eyebrow"><span class="ent-mask"><span class="ent-line"></span></span></div>
            <h1 class="ex-col ex-title"><span class="ent-mask"><span class="ent-line"></span></span></h1>
            <div class="ex-col ex-rule"><span></span></div>
            <p class="ex-col ex-lede"><span class="ex-fact"></span><span class="ex-live"></span></p>
            <div class="ex-col ex-cta">
              <button class="ex-side ex-side-l" type="button" data-slot="l">${imgs('l')}</button>
              <button class="ex-side ex-side-r" type="button" data-slot="r">${imgs('r')}</button>
              <a class="ex-fly" href="#">FLY THERE</a>
              <span class="ex-label ex-label-l" aria-hidden="true"></span>
              <span class="ex-label ex-label-r" aria-hidden="true"></span>
            </div>
            <div class="ex-col ex-more"><a class="ex-guide" href="#">Read in the guide ›</a></div>
          </div>
          <div class="ex-count" aria-hidden="true"></div>
          <button class="ex-scroll" type="button" aria-label="Down to the facts">
            <svg viewBox="0 0 26 33" fill="none" aria-hidden="true"><path d="M13 1.5 V31.5 M1.9 20.4 L13 31.5 L24.1 20.4" stroke="currentColor" stroke-width="3" stroke-linecap="square"/></svg>
          </button>
        </div>
        <div class="ex-facts"><div class="ex-facts-in"></div></div>
      </section>`);
    this.el = host.lastElementChild as HTMLElement;
    this.globe = new Globe(this.q<HTMLCanvasElement>('.ex-globe'));

    for (const b of this.el.querySelectorAll<HTMLButtonElement>('.ex-side')) {
      b.addEventListener('click', () => { const id = b.dataset.body; if (id && isId(id)) this.show(id); });
      const warm = () => { const id = b.dataset.body; if (id && isId(id)) void this.globe.prefetch(id); };
      b.addEventListener('pointerenter', warm); b.addEventListener('focus', warm);
    }
    this.q('.ex-scroll').addEventListener('click', () => this.q('.ex-facts').scrollIntoView({ behavior: 'smooth' }));
    addEventListener('keydown', (e) => {
      if (!this.el.isConnected || this.el.closest('[hidden]') || (e.target as HTMLElement).closest?.('input, textarea')) return;
      if (e.key === 'ArrowRight') this.step(1); else if (e.key === 'ArrowLeft') this.step(-1);
    });
    this.entrance();
  }

  step(d: number) {
    const i = ORDER.indexOf(this.id ?? 'earth');
    this.show(ORDER[(i + d + ORDER.length) % ORDER.length]);
  }

  show(id: string) {
    if (!isId(id) || id === this.id) return;
    const first = !this.id;
    this.id = id;
    const b = byId.get(id)!, i = ORDER.indexOf(id);
    void this.globe.show(id);
    const set = (sel: string, html: string) => { this.q(sel).innerHTML = html; };
    set('.ex-eyebrow .ent-line', esc(up(eyebrow(b))));
    set('.ex-title .ent-line', esc(up(b.name)));
    set('.ex-fact', esc(LEDE[id]));
    set('.ex-live', liveLine(id));
    this.q('.ex-count').textContent = `${String(i + 1).padStart(2, '0')} / ${ORDER.length}`;
    this.q<HTMLAnchorElement>('.ex-fly').href = this.hooks.fly(id);
    this.q<HTMLAnchorElement>('.ex-fly').setAttribute('aria-label', `Fly to ${b.name}`);
    const g = GUIDE[id], more = this.q('.ex-more');
    more.hidden = !g;
    if (g) { const a = this.q<HTMLAnchorElement>('.ex-guide'); a.href = this.hooks.guide(g); a.setAttribute('aria-label', `Read about ${b.name} in the astrology guide`); }

    // the bodies either side: their portraits are already in place, so choosing one shows it in the same frame
    const sides: [string, ExamineId][] = [['l', ORDER[(i - 1 + ORDER.length) % ORDER.length]], ['r', ORDER[(i + 1) % ORDER.length]]];
    for (const [slot, sid] of sides) {
      const btn = this.q<HTMLButtonElement>(`.ex-side-${slot}`), name = byId.get(sid)!.name;
      btn.dataset.body = sid; btn.setAttribute('aria-label', `Show ${name}`);
      for (const img of btn.querySelectorAll<HTMLImageElement>('img')) img.classList.toggle('is-shown', img.dataset.body === sid);
      this.q(`.ex-label-${slot}`).textContent = up(name);
      void this.portrait(sid);
    }
    // paint the next few portraits in the background, a little at a time
    for (const d of [2, -2, 3, -3]) { const n = ORDER[(i + d + ORDER.length) % ORDER.length]; setTimeout(() => void this.portrait(n), 400); }
    this.facts(b);
    if (!first) this.replay();
    this.hooks.onShow?.(id);
  }

  private async portrait(id: ExamineId) {
    const url = await this.portraits.get(id);
    for (const img of this.el.querySelectorAll<HTMLImageElement>(`img[data-body="${id}"]`)) if (!img.src) img.src = url;
  }

  /** The title rises out of its mask again, and the line under it is drawn again, for each new body. */
  private replay() {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    this.el.classList.remove('ex-swap'); void this.el.offsetWidth; this.el.classList.add('ex-swap');
  }

  /** The opening sequence: run when the page is first shown, and each time it is opened again. */
  entrance() {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    this.el.classList.remove('ex-play', 'ex-swap'); this.el.classList.add('ex-anim');
    const go = () => requestAnimationFrame(() => requestAnimationFrame(() => {
      this.el.classList.add('ex-play');
      clearTimeout(this.entT); this.entT = setTimeout(() => this.el.classList.remove('ex-anim', 'ex-play'), 2150);
    }));
    Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 500))]).then(go);
  }

  private facts(b: Body) {
    const v = (k: string) => val(b, k);
    const rows: [string, string | undefined][] = [
      ['Radius', v('r') !== undefined ? `${fmtNum(v('r')!, 4)} km` : undefined],
      ['Mass', v('mass') !== undefined ? `${fmtNum(v('mass')!, 4)} kg` : undefined],
      ['Surface gravity', v('g') !== undefined ? `${fmtNum(v('g')!, 3)} m/s²` : undefined],
      ['Density', v('rho') !== undefined ? `${fmtNum(v('rho')!, 3)} g/cm³` : undefined],
      ['Length of day', v('day') !== undefined ? fmtDays(v('day')! / 24) : v('rot') !== undefined ? fmtDays(Math.abs(v('rot')!) / 24) : undefined],
      [b.kind === 'moon' ? 'Orbit around ' + (byId.get(b.parent ?? '')?.name ?? '') : 'Year', v('P') !== undefined ? fmtDays(v('P')!) : undefined],
      [b.kind === 'moon' ? 'Distance from ' + (byId.get(b.parent ?? '')?.name ?? '') : 'Distance from the Sun', v('a_km') !== undefined ? fmtKm(v('a_km')!) : v('a_au') !== undefined ? `${fmtNum(v('a_au')!, 4)} au` : undefined],
      ['Moons', v('moons') !== undefined ? String(v('moons')) : undefined],
      ['Mean temperature', v('temp') !== undefined ? `${fmtNum(v('temp')!, 3)} °C` : v('teff') !== undefined ? `${fmtNum(v('teff')!, 4)} K at the surface` : undefined],
      ['Axial tilt', v('obl') !== undefined ? `${fmtNum(v('obl')!, 3)}°` : undefined],
    ];
    this.q('.ex-facts-in').innerHTML = `
      <p class="ex-facts-k">${esc(eyebrow(b))}</p>
      <h2 class="ex-facts-h">${esc(b.name)} in numbers</h2>
      <dl class="ex-grid">${rows.filter((r) => r[1]).map(([k, x]) => `<div><dt>${esc(k)}</dt><dd>${x!.replace(/^-/, '−')}</dd></div>`).join('')}</dl>
      <p class="ex-facts-src">Measured values from NASA and JPL. <a href="#/body/${esc(b.id)}">Full page ›</a></p>`;
  }
}
