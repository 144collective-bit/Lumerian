// The four stages of the Work over the Alchemy page's title, carried on from Home's door: the squared circle turns
// from lead to silver, gold and red gold, a pool of the stage's light lies behind it with its ash, flakes, motes or
// embers (the same scene as the door, src/doorScenes.ts), and the stage is named under the title.
// Tapping the Stone opens a card on the stage it is in, from the guide's Great Work articles; its arrows step through
// the four, and the Stone and its light follow to the stage being read.
import { stone } from '../stone';
import { SCENES, STAGES, alchemyStage, STILL_T } from '../doorScenes';
import { WORK_ARTICLES } from '../guide/alchemy';

const IDS = ['nigredo', 'albedo', 'citrinitas', 'rubedo'];
const HOLD = 7;                     // seconds in each stage, as on the door
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

/** How much of each layer shows in a stage held still, as the Stone over the title mixes them (see dress). */
export function stoneLayers(i: number): string {
  const w = [0, 1, 2, 3].map((k) => (k === i ? 1 : 0)), st = STAGES[i];
  return `--ag:${Math.min(1, w[1] + w[2] * 0.35)};--au:${Math.min(1, w[2] * 0.8 + w[3])};--ru:${w[3] * 0.62};--sa:${st.strength};--sg:${st.glow.join(',')}`;
}
/** The Stone in four layers, lead under silver under gold leaf under red gold. `style` holds a stage still (stoneLayers). */
export function stoneSvg(style = ''): string {
  const st = stone(50, 50, 44), parts = [st.outer, st.tri, st.square, st.inner];
  const layer = (cls: string) => `<g class="${cls}">${parts.map((d, i) => `<path d="${d}" pathLength="1" style="--i:${i}"/>`).join('')}</g>`;
  return `<svg class="sg stone-sg" viewBox="0 0 100 100" aria-hidden="true"${style ? ` style="${style}"` : ''}>${layer('lead')}${layer('silver')}${layer('gold')}${layer('ruby')}</svg>`;
}
// the red gold's gradient, once for every Stone on the page, kept outside the hall so it still paints while the hall is hidden
document.body.insertAdjacentHTML('beforeend', '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><linearGradient id="st-ruby" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="100" y2="100"><stop offset="0" stop-color="#b8321a"/><stop offset=".4" stop-color="#ff6a3a"/><stop offset=".5" stop-color="#ffc58a"/><stop offset=".6" stop-color="#ff6a3a"/><stop offset="1" stop-color="#9c2410"/></linearGradient></defs></svg>');

/** Puts the stages over the title. `shown` says whether the hall (not an element's page) is on show. */
export function mountStages(title: HTMLElement, shown: () => boolean) {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const lite = matchMedia('(max-width: 760px), (pointer: coarse)').matches || (navigator.hardwareConcurrency ?? 8) <= 4;
  title.insertAdjacentHTML('afterbegin', `<button class="stone-mark" type="button" aria-haspopup="dialog" aria-expanded="false" aria-label="The squared circle, the sign of the Stone: read about the stage of the Work">${stoneSvg()}</button>`);
  title.insertAdjacentHTML('beforeend', '<p class="lbl stage-name" aria-hidden="true"></p>');
  const hall = title.closest<HTMLElement>('.hall')!;
  hall.insertAdjacentHTML('afterbegin', '<canvas class="stage-sky" aria-hidden="true"></canvas>');
  const head = title.closest<HTMLElement>('.top') ?? title;   // the card floats under the header, over the doors
  head.insertAdjacentHTML('afterend', '<div class="stage-card" role="dialog" aria-labelledby="stage-h" hidden></div>');
  const mark = title.querySelector<HTMLButtonElement>('.stone-mark')!, svg = mark.querySelector<SVGElement>('svg')!, name = title.querySelector<HTMLElement>('.stage-name')!;
  const cv = hall.querySelector<HTMLCanvasElement>('.stage-sky')!, card = hall.querySelector<HTMLElement>('.stage-card')!;

  // the Work's own clock, and the stage the card holds it at while it is open
  let T = still ? STILL_T : 0, held: number | null = null, raf = 0, last = 0;
  const put = (k: string, v: string) => { if (svg.style.getPropertyValue(k) !== v) svg.style.setProperty(k, v); };
  function dress() {
    const { i, w } = alchemyStage(T);
    put('--ag', Math.min(1, w[1] + w[2] * 0.35).toFixed(2)); put('--au', Math.min(1, w[2] * 0.8 + w[3]).toFixed(2)); put('--ru', (w[3] * 0.62).toFixed(2));
    put('--sa', STAGES.reduce((a, st, k) => a + st.strength * w[k], 0).toFixed(2));
    const rgb = [0, 1, 2].map((c) => Math.round(STAGES.reduce((a, st, k) => a + st.glow[c] * w[k], 0))).join(',');
    put('--sg', rgb); name.style.setProperty('--sg', rgb); card.style.setProperty('--sg', rgb);
    const txt = `${STAGES[i].name} · ${STAGES[i].line}`; if (name.textContent !== txt) name.textContent = txt;
  }
  function draw(dt: number) {
    const hr = hall.getBoundingClientRect(), tr = title.getBoundingClientRect(), mr = mark.getBoundingClientRect();
    const w = hr.width, h = Math.max(220, tr.bottom - hr.top + 120);
    if (tr.bottom < -40) return false;   // scrolled away
    const dpr = Math.min(lite ? 1 : 1.5, devicePixelRatio || 1);
    if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); cv.style.height = `${h}px`; }
    const g = cv.getContext('2d')!; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h);
    SCENES.alchemy({ g, w, h, cx: mr.left + mr.width / 2 - hr.left, cy: mr.top + mr.height / 2 - hr.top, size: Math.max(150, mr.width * 2.6), t: T, dt, lite });
    dress();
    return true;
  }
  function frame(ms: number) {
    const dt = Math.min(0.05, (ms - (last || ms)) / 1000); last = ms;
    if (held === null) T += dt;
    else { // run the Work on, or back, to the stage the card is open at, a stage a second
      let target = held * HOLD + 2; while (target - T > 14) target -= 28; while (T - target > 14) target += 28;
      T += Math.max(-dt * 7, Math.min(dt * 7, target - T));
    }
    draw(dt);
  }
  function start() {
    if (still) { draw(0); return; }
    if (raf) return;
    const tick = (ms: number) => {
      if (document.hidden || !shown()) { raf = 0; last = 0; return; }
      raf = requestAnimationFrame(tick);
      if (ms - last < (lite ? 40 : 30)) return;
      frame(ms);
    };
    raf = requestAnimationFrame(tick);
  }

  // the card on a stage
  function fill(i: number) {
    const a = WORK_ARTICLES.find((x) => x.id === IDS[i])!, first = a.body[0]?.p?.[0] ?? '';
    card.innerHTML = `<button class="sc-x" type="button" aria-label="Close">×</button>
      <p class="lbl sc-k">The Great Work · stage ${i + 1} of 4</p><h2 id="stage-h">${esc(a.title)}</h2><p class="sc-kick">${esc(a.kicker)}</p>
      <p class="sc-body">${esc(first)}</p>${a.keywords ? `<p class="lbl sc-keys">${esc(a.keywords)}</p>` : ''}
      <div class="sc-foot"><button class="sc-step" type="button" data-step="-1" aria-label="The stage before">‹</button>
        <span class="sc-links"><a class="lbl sc-go" href="#${IDS[i]}">Enter the stage ›</a><a class="lbl sc-go" href="./#p=alchemy&g=work/${IDS[i]}">In the guide ›</a><a class="lbl sc-go" href="./#work=1">The Great Work ›</a></span>
        <button class="sc-step" type="button" data-step="1" aria-label="The stage after">›</button></div>`;
    held = i; if (still) { T = i * HOLD + 2; draw(0); }
  }
  function open() { fill(alchemyStage(T).i); card.style.top = `${head.offsetTop + head.offsetHeight + 6}px`; card.hidden = false; mark.setAttribute('aria-expanded', 'true'); requestAnimationFrame(() => card.classList.add('on')); card.querySelector<HTMLElement>('#stage-h')?.setAttribute('tabindex', '-1'); card.querySelector<HTMLElement>('#stage-h')?.focus({ preventScroll: true }); }
  function close(back = true) { if (card.hidden) return; card.classList.remove('on'); card.hidden = true; held = null; mark.setAttribute('aria-expanded', 'false'); if (still) { T = STILL_T; draw(0); } if (back) mark.focus({ preventScroll: true }); }
  mark.addEventListener('click', () => (card.hidden ? open() : close()));
  card.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('.sc-x, .sc-step'); if (!b) return;
    if (b.classList.contains('sc-x')) { close(); return; }
    const step = b.dataset.step!; fill((held! + Number(step) + 4) % 4); card.querySelector<HTMLElement>(`.sc-step[data-step="${step}"]`)?.focus();
  });
  addEventListener('keydown', (e) => {
    if (card.hidden) return;
    if (e.key === 'Escape') close();
    else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.stopPropagation(); fill((held! + (e.key === 'ArrowRight' ? 1 : -1) + 4) % 4); }
  }, true);
  document.addEventListener('pointerdown', (e) => { if (!card.hidden && !card.contains(e.target as Node) && !mark.contains(e.target as Node)) close(false); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) start(); });
  addEventListener('resize', () => { if (still) draw(0); });
  return { start, close: () => close(false) };
}
