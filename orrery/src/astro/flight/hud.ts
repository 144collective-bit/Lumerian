// The flight HUD: glass panels in the section's style. Target strip, speed and gears, a comparison with light, the
// view, autopilot and brake buttons, and on a touch screen a steering stick and a throttle. Text is refreshed about
// ten times a second; a polite live region speaks only changes of target, gear and arrival.
import { GEARS, gearOf, fmtSpeed } from './physics';
import { fmtClock } from './relativity';
import { fmtT, type Progress } from './missions';

export interface HudState {
  speed: number; u: number; target?: string; dist?: string; eta?: string; auto: 'off' | 'turn' | 'cruise' | 'arrive' | 'parked';
  view: 'chase' | 'cockpit'; note?: string; lightLabel: string; lightTime: string; youTime: string; nearest: string;
  /** Relativity mode, when on: β the sky is drawn for, the clock rate (γ, or 1 in the warp bubble), and both clocks. */
  rel?: { beta: number; rate: number; warp: boolean; ship: number; home: number };
  /** Whether the warp effects (star streaks and the gold bubble) are drawn. */
  warpFx: boolean;
}
export interface HudActions { view: (v: 'chase' | 'cockpit') => void; autopilot: () => void; brake: () => void; leave: () => void; relativity: () => void; warp: () => void; retry: () => void; free: () => void; stick: (x: number, y: number) => void; throttle: (u: number) => void }

const AUTO_TEXT: Record<HudState['auto'], string> = { off: 'Autopilot off', turn: 'Autopilot · turning', cruise: 'Autopilot · cruising', arrive: 'Autopilot · arriving', parked: 'Holding station' };

export class Hud {
  el: HTMLElement; private last = ''; private live: HTMLElement; private spoken = '';
  private q = <T extends HTMLElement>(s: string) => this.el.querySelector<T>(s)!;

  constructor(private act: HudActions) {
    this.el = document.createElement('div'); this.el.className = 'flight-hud'; this.el.hidden = true;
    this.el.innerHTML = `
      <div class="fh-brand surface">Lumen <span>LX-01</span><em class="fh-rank"></em></div>
      <div class="fh-mission surface" role="group" aria-label="Mission" hidden>
        <div class="fh-lbl fh-mk"></div>
        <div class="fh-mhead"><b class="fh-mt"></b><span class="fh-mclock">0.0 s</span></div>
        <div class="fh-mline"></div>
        <ol class="fh-mstars"></ol>
        <div class="fh-mmsg" aria-live="polite"></div>
      </div>
      <div class="fh-result surface" role="dialog" aria-modal="false" aria-labelledby="fh-rt" hidden>
        <div class="fh-lbl fh-rk"></div>
        <h3 id="fh-rt" class="fh-rt"></h3>
        <div class="fh-rstars" aria-hidden="true"></div>
        <p class="fh-rtext"></p>
        <p class="fh-rrank"></p>
        <div class="fh-rbtn"><button data-f="retry" class="pri">Fly again</button><a href="#/flights">All flights</a><button data-f="free">Keep flying</button></div>
      </div>
      <button class="fh-exit surface" data-f="leave" aria-label="Leave the ship"><span>✕</span><b>Leave ship</b><kbd>Esc</kbd></button>
      <div class="fh-target surface" role="group" aria-label="Target">
        <span class="fh-t"><i class="fh-dot"></i><span class="fh-lbl">Target</span> <b class="fh-name">None</b></span>
        <span class="fh-dist"></span><span class="fh-eta"></span><span class="fh-lbl fh-auto"></span>
      </div>
      <div class="fh-note surface" hidden></div>
      <div class="fh-speed surface" role="group" aria-label="Speed">
        <div class="fh-lbl">Speed</div>
        <div class="fh-big"><span class="fh-v">0</span><small class="fh-u">km/s</small></div>
        <div class="fh-sub"></div>
        <div class="fh-gears">${GEARS.map((g, i) => `<span data-g="${i}">${g.label}</span>`).join('')}</div>
        <div class="fh-bar"><i></i></div>
      </div>
      <div class="fh-right">
      <div class="fh-rel surface" role="group" aria-label="Relativity" hidden>
        <div class="fh-lbl">Relativity <span class="fh-rs"></span></div>
        <div class="fh-row"><span>Lorentz factor γ</span><b class="fh-g"></b></div>
        <div class="fh-row"><span>1 s aboard is</span><span class="fh-gr"></span></div>
        <div class="fh-row"><span>Ship clock · Earth clock</span><span class="fh-ck"></span></div>
      </div>
      <div class="fh-light surface" role="group" aria-label="Against light">
        <div class="fh-lbl">Against light</div>
        <div class="fh-row"><span class="fh-ll"></span><span class="fh-lt"></span></div>
        <div class="fh-row"><span>You, at this speed</span><b class="fh-yt"></b></div>
        <div class="fh-row"><span>Nearest</span><span class="fh-near"></span></div>
      </div>
      </div>
      <div class="fh-ctl surface" role="toolbar" aria-label="Flight">
        <button data-f="chase">Chase<kbd>C</kbd></button><button data-f="cockpit">Cockpit<kbd>C</kbd></button>
        <button data-f="auto">Autopilot<kbd>F</kbd></button><button data-f="brake">Brake<kbd>Space</kbd></button>
        <button data-f="rel" aria-pressed="false" title="Relativity: how the sky and the ship's clock look at speed">Relativity<kbd>R</kbd></button>
        <button data-f="warp" aria-pressed="false" title="Warp effects: star streaks and the gold field about the ship at speed">Warp FX<kbd>V</kbd></button>
      </div>
      <div class="fh-stick surface" aria-hidden="true"><i></i></div>
      <div class="fh-thr surface" role="slider" aria-label="Throttle" aria-valuemin="0" aria-valuemax="100" tabindex="0"><b>Thrust</b><i></i></div>
      <p class="fh-help">Drag or arrow keys to steer · Q/E roll · W/S or wheel for speed · click a body to target it · Tab for the next · R relativity</p>
      <div class="fh-flash" aria-hidden="true"></div>
      <p class="fh-live" aria-live="polite"></p>`;
    document.body.append(this.el);
    this.live = this.q('.fh-live');
    this.el.addEventListener('click', (e) => {
      const f = (e.target as HTMLElement).closest<HTMLElement>('[data-f]')?.dataset.f;
      if (f === 'chase' || f === 'cockpit') this.act.view(f);
      else if (f === 'auto') this.act.autopilot();
      else if (f === 'brake') this.act.brake();
      else if (f === 'leave') this.act.leave();
      else if (f === 'rel') this.act.relativity();
      else if (f === 'warp') this.act.warp();
      else if (f === 'retry') this.act.retry();
      else if (f === 'free') this.act.free();
    });
    // the stick: drag from its centre, springs back on release
    const stick = this.q('.fh-stick'), knob = stick.querySelector<HTMLElement>('i')!;
    let sid = -1;
    const moveStick = (e: PointerEvent) => {
      const r = stick.getBoundingClientRect(), R = r.width / 2;
      let x = (e.clientX - r.left - R) / R, y = (e.clientY - r.top - R) / R; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; }
      knob.style.transform = `translate(${x * R * 0.55}px, ${y * R * 0.55}px)`; this.act.stick(x, y);
    };
    stick.addEventListener('pointerdown', (e) => { sid = e.pointerId; stick.setPointerCapture(sid); moveStick(e); });
    stick.addEventListener('pointermove', (e) => { if (e.pointerId === sid) moveStick(e); });
    const end = () => { sid = -1; knob.style.transform = ''; this.act.stick(0, 0); };
    stick.addEventListener('pointerup', end); stick.addEventListener('pointercancel', end);
    // the throttle: drag up and down; snaps to a gear when near one
    const thr = this.q('.fh-thr');
    let tid = -1;
    const setThr = (e: PointerEvent) => {
      const r = thr.getBoundingClientRect(); const u = Math.max(0, Math.min(1, 1 - (e.clientY - r.top - 10) / (r.height - 20)));
      this.act.throttle(u < 0.03 ? 0 : u);
    };
    thr.addEventListener('pointerdown', (e) => { tid = e.pointerId; thr.setPointerCapture(tid); setThr(e); });
    thr.addEventListener('pointermove', (e) => { if (e.pointerId === tid) setThr(e); });
    thr.addEventListener('pointerup', () => { tid = -1; });
  }

  show(on: boolean) { this.el.hidden = !on; document.body.classList.toggle('flying', on); }

  /** Light flashes gold across the screen as the ship passes the speed of light. */
  flash() { const f = this.q('.fh-flash'); f.classList.remove('on'); void f.offsetWidth; f.classList.add('on'); this.say('Faster than light'); }

  say(t: string) { if (t !== this.spoken) { this.spoken = t; this.live.textContent = t; } }

  update(s: HudState) {
    const sp = fmtSpeed(s.speed), g = gearOf(s.speed);
    const key = [sp.big, sp.unit, s.target, s.dist, s.eta, s.auto, s.view, s.note, s.lightTime, s.youTime, s.nearest, g, s.u.toFixed(3), s.warpFx, s.rel ? [s.rel.beta.toFixed(3), s.rel.rate.toPrecision(3), s.rel.warp, Math.floor(s.rel.ship), Math.floor(s.rel.home)].join(',') : ''].join('|');
    if (key === this.last) return; this.last = key;
    this.q('.fh-v').textContent = sp.big; this.q('.fh-u').textContent = sp.unit; this.q('.fh-sub').textContent = sp.sub;
    this.el.querySelectorAll<HTMLElement>('[data-g]').forEach((x) => { const i = +x.dataset.g!; x.className = i === g ? 'on' : i < g ? 'past' : ''; });
    this.q<HTMLElement>('.fh-bar i').style.width = `${Math.max(0, Math.min(100, s.u * 100))}%`;
    this.q<HTMLElement>('.fh-thr i').style.height = `${Math.max(4, s.u * 100)}%`;
    this.q('.fh-thr').setAttribute('aria-valuenow', String(Math.round(s.u * 100)));
    this.q('.fh-name').textContent = s.target ?? 'None — click a body';
    this.q('.fh-dist').textContent = s.dist ?? '';
    this.q('.fh-eta').innerHTML = s.eta ? `ETA <b>${s.eta}</b>` : '';
    this.q('.fh-auto').textContent = s.target ? AUTO_TEXT[s.auto] : '';
    const note = this.q('.fh-note'); note.hidden = !s.note; note.textContent = s.note ?? '';
    this.q('.fh-ll').textContent = s.lightLabel; this.q('.fh-lt').textContent = s.lightTime; this.q('.fh-yt').textContent = s.youTime; this.q('.fh-near').textContent = s.nearest;
    this.el.querySelectorAll<HTMLElement>('[data-f]').forEach((b) => {
      const f = b.dataset.f;
      b.classList.toggle('on', f === s.view || (f === 'auto' && s.auto !== 'off' && s.auto !== 'parked'));
      if (f === 'chase' || f === 'cockpit' || f === 'auto') b.setAttribute('aria-pressed', String(b.classList.contains('on')));
    });
    const rel = this.q('.fh-rel'); rel.hidden = !s.rel;
    const rb = this.q<HTMLElement>('[data-f="rel"]'); rb.classList.toggle('on', !!s.rel); rb.setAttribute('aria-pressed', String(!!s.rel));
    const wb = this.q<HTMLElement>('[data-f="warp"]'); wb.classList.toggle('on', s.warpFx); wb.setAttribute('aria-pressed', String(s.warpFx));
    if (s.rel) {
      const r = s.rel, g = r.rate < 10 ? r.rate.toFixed(3) : r.rate.toPrecision(3);
      this.q('.fh-rs').textContent = r.warp ? '· warp bubble' : `· β ${r.beta.toFixed(3)}`;
      this.q('.fh-g').textContent = r.warp ? '1 in the bubble' : g;
      this.q('.fh-gr').textContent = r.warp ? '1 s on Earth' : `${r.rate < 10 ? r.rate.toFixed(2) : r.rate.toPrecision(3)} s on Earth`;
      this.q('.fh-ck').textContent = `${fmtClock(r.ship)} · ${fmtClock(r.home)}`;
    }
    this.el.dataset.view = s.view;
    if (s.auto === 'parked' && s.target) this.say(`Arrived at ${s.target}`);
    else if (g >= 0) this.say(`${GEARS[g].label}${s.target ? `, target ${s.target}` : ''}`);
  }

  /** The pilot's rank, on the ship's name plate. */
  rank(name: string) { this.q('.fh-rank').textContent = name; }

  /** Show a mission's strip (or hide it): its family, title and star targets. */
  mission(m?: { kind: string; title: string; criteria: string[] }) {
    const el = this.q('.fh-mission'); el.hidden = !m; this.el.toggleAttribute('data-mission', !!m);
    this.q('.fh-result').hidden = true;
    if (!m) return;
    this.q('.fh-mk').textContent = `Mission · ${m.kind}`; this.q('.fh-mt').textContent = m.title;
    this.q('.fh-mstars').innerHTML = m.criteria.map((c, i) => `<li data-s="${i}"><i>${'★'.repeat(i + 1)}</i> ${c}</li>`).join('');
    this.q('.fh-mmsg').textContent = ''; this.say(`Mission: ${m.title}`);
  }
  /** Refresh the strip: the clock, what to do next, and which star times are still in reach. */
  missionUpdate(p: Progress, times?: number[]) {
    this.q('.fh-mclock').textContent = fmtT(p.t); this.q('.fh-mline').textContent = p.line;
    const msg = this.q('.fh-mmsg'); if ((p.msg ?? '') !== msg.textContent) msg.textContent = p.msg ?? '';
    if (times) this.el.querySelectorAll<HTMLElement>('.fh-mstars li').forEach((li) => li.classList.toggle('gone', p.t > times[+li.dataset.s!]));
  }
  /** The result card at the end of a mission. */
  result(r: { title: string; kind: string; stars: number; text: string; failed?: string; best?: string; newBest: boolean; rank: string; total: number; max: number; rankUp: boolean }) {
    const el = this.q('.fh-result'); el.hidden = false;
    this.q('.fh-rk').textContent = r.failed ? 'Mission failed' : 'Mission complete';
    this.q('.fh-rt').textContent = r.title;
    this.q('.fh-rstars').innerHTML = [0, 1, 2].map((i) => `<i class="${i < r.stars ? 'on' : ''}">★</i>`).join('');
    this.q('.fh-rtext').textContent = r.failed ? r.failed : `${r.text}${r.newBest ? ' · new best' : r.best ? ` · best ${r.best}` : ''}`;
    this.q('.fh-rrank').innerHTML = `${r.rankUp ? '<b>Promoted!</b> ' : ''}Rank: <b>${r.rank}</b> · ${r.total} of ${r.max} stars`;
    this.say(r.failed ? `Mission failed: ${r.failed}` : `Mission complete, ${r.stars} star${r.stars === 1 ? '' : 's'}${r.rankUp ? `, promoted to ${r.rank}` : ''}`);
    el.querySelector<HTMLElement>('[data-f="retry"]')!.focus({ preventScroll: true });
  }

  dispose() { this.el.remove(); }
}
