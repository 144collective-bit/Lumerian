// The grand doors at the top of Home: Tarot, Alchemy and Astrology, each in the look of its own page, and under them
// Kabbalah, Mysticism and Quantum, whose pages are still to come (src/soon).
// Tarot is a window onto weather behind a fan of cards, Alchemy a sign in gold leaf on the dark, Astrology
// the zodiac turning in starlight. Choosing one lets its look flood the screen before its page opens.
import { sigil } from './deck/sigils';
import { SIGNS, type Element } from './correspondences';
import type { Weather } from './deck/atmosphere';
import { soonFig } from './soon/figures';

const TAU = Math.PI * 2;
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const lite = matchMedia('(max-width: 760px), (pointer: coarse)').matches || (navigator.hardwareConcurrency ?? 8) <= 4;
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const P = (deg: number, r: number) => { const a = (deg * Math.PI) / 180; return `${(Math.cos(a) * r).toFixed(1)} ${(Math.sin(a) * r).toFixed(1)}`; };
const ln = (d: string, i = 0, style = '') => `<path class="ln" d="${d}" pathLength="1" style="--i:${i};${style}"/>`;
const ring = (r: number, i = 0) => `<circle class="ln" r="${r}" pathLength="1" style="--i:${i}"/>`;
const spin = (inner: string, secs: number) => `<g>${still ? '' : `<animateTransform attributeName="transform" type="rotate" from="0" to="${secs < 0 ? -360 : 360}" dur="${Math.abs(secs)}s" repeatCount="indefinite"/>`}${inner}</g>`;
const poly = (n: number, r: number, from: number) => Array.from({ length: n }, (_, k) => `${k ? 'L' : 'M'}${P(from + (k * 360) / n, r)}`).join(' ') + ' Z';
const EL: Record<Element, string> = { Fire: '255,150,112', Earth: '132,214,160', Air: '240,220,150', Water: '110,160,255' };

/** The figure engraved behind the alchemists' sign, as on the Alchemy page. */
function engraving(): string {
  const ticks = Array.from({ length: 72 }, (_, k) => `M${P(k * 5, k % 6 ? 96 : 92)} L${P(k * 5, 100)}`).join(' ');
  return `<svg class="gd-fig gd-engr" viewBox="-104 -104 208 208" aria-hidden="true">${spin(`<path class="tk" d="${ticks}"/>${ring(100, 5)}${ring(91, 5)}`, 220)}
    ${ln(poly(3, 91, -90), 4)}${ln(poly(3, 91, 90), 4)}${ring(60, 3)}${spin(ln('M-42 -42 H42 V42 H-42 Z', 2) + ln(poly(4, 59.4, 0), 2), -280)}${ring(42, 1)}</svg>`;
}
/** The zodiac, as on the Astrology page: twelve signs round a ring and the four triangles of the elements. */
function zodiac(): string {
  let s = ring(98) + ring(76, 1), t = '';
  for (let k = 0; k < 12; k++) s += ln(`M${P(k * 30, 76)} L${P(k * 30, 98)}`, 2) + `<text class="gl" x="${P(-(k * 30 + 15) + 180, 87).split(' ')[0]}" y="${P(-(k * 30 + 15) + 180, 87).split(' ')[1]}">${SIGNS[k].glyph}</text>`;
  (['Fire', 'Earth', 'Air', 'Water'] as Element[]).forEach((e, k) => { t += ln(poly(3, 73, -(k * 30 + 15) + 180), 3 + k, `stroke:rgb(${EL[e]});stroke-width:.8`); });
  return `<svg class="gd-fig gd-zod" viewBox="-104 -104 208 208" aria-hidden="true">${spin(s, 260)}${spin(t, -340)}<circle class="core" r="3"/></svg>`;
}
const LEAF = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><linearGradient id="gd-leaf" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="160" y2="110" spreadMethod="repeat">
  <stop offset="0" stop-color="#b98a30"/><stop offset=".22" stop-color="#e6bd5c"/><stop offset=".4" stop-color="#ffe89a"/><stop offset=".5" stop-color="#fff"/><stop offset=".6" stop-color="#ffe89a"/><stop offset=".78" stop-color="#e6bd5c"/><stop offset="1" stop-color="#b98a30"/>
  ${still ? '' : '<animateTransform attributeName="gradientTransform" type="translate" from="0 0" to="160 110" dur="4.5s" repeatCount="indefinite"/>'}</linearGradient></defs></svg>`;

export interface GrandHints { tarot: string; alchemy: string; astrology: string; kabbalah: string }
/** The six doors. */
export function grandHtml(hints: GrandHints): string {
  const door = (id: string, n: number, emb: string, over: string, name: string, line: string, foot: string) => `<a class="gd gd-${id}" href="${id}.html" data-grand="${id}" style="--n:${n}">
    ${id === 'tarot' ? '<canvas class="gd-c" aria-hidden="true"></canvas>' : ''}<span class="gd-emb">${emb}</span>
    <span class="gd-txt"><small>${over}</small><b>${name}</b><i>${line}</i><small class="gd-foot">${esc(foot)}</small></span><span class="gd-enter" aria-hidden="true">Enter ›</span></a>`;
  const fan = ['major-18', 'major-19', 'major-17'];
  return `<nav class="g-doors" aria-label="Tarot, Alchemy, Astrology, Kabbalah, Mysticism and Quantum">
    ${door('tarot', 0, `<span class="gd-fan">${fan.map((s) => `<img src="tarot/${s}.jpg" alt="" draggable="false"/>`).join('')}</span>`, 'Seventy-eight cards', 'Tarot', 'Every card under its own weather', hints.tarot)}
    ${door('alchemy', 1, `${LEAF}${engraving()}${sigil('Spirit', '', 'Alchemy')}`, 'Four elements · and the fifth', 'Alchemy', 'The Work, written in gold on the dark', hints.alchemy)}
    ${door('astrology', 2, zodiac(), 'The sky · and how to read it', 'Astrology', 'Signs, planets, houses and aspects', hints.astrology)}
    ${door('kabbalah', 3, soonFig('kabbalah', 'gd-fig gd-soon gd-open'), 'The Tree of Life · and its paths', 'Kabbalah', 'Ten spheres, twenty-two paths, one light', hints.kabbalah)}
    ${door('mysticism', 4, soonFig('mysticism', 'gd-fig gd-soon'), 'The inner way · east and west', 'Mysticism', 'The direct meeting with the sacred', 'Coming soon')}
    ${door('quantum', 5, soonFig('quantum', 'gd-fig gd-soon gd-open'), 'The geometry of the vacuum', 'Quantum', 'From one point to the Flower and the Tree', 'Eight stages to explore')}</nav>`;
}

const LOOK: Record<string, { fill: string; lip: string; glow: string }> = {
  tarot: { fill: '#05060d', lip: '236,226,255', glow: '176,140,255' },
  alchemy: { fill: '#050403', lip: '255,240,200', glow: '214,170,84' },
  astrology: { fill: '#04050f', lip: '236,240,255', glow: '150,170,255' },
  kabbalah: { fill: '#03040e', lip: '255,240,200', glow: '236,190,96' },
  mysticism: { fill: '#020a08', lip: '214,255,240', glow: '40,214,170' },
  quantum: { fill: '#05030c', lip: '244,236,255', glow: '186,112,255' },
};
let wired = false;
/** Starts the weather behind Tarot's door and the flood from whichever door is chosen. `root` is Home; `shown` says whether it is on show. */
export function wireGrand(root: HTMLElement, shown: () => boolean) {
  if (wired) return; wired = true;
  let weather: Weather | null = null, card: { w: number; h: number } | null = null, raf = 0, last = 0, t = 0;
  let going: { id: string; href: string; x: number; y: number; k: number; rays: number[][] } | null = null, fc: HTMLCanvasElement | null = null;
  void Promise.all([import('./deck/atmosphere'), import('./deck/scenes')]).then(([a, s]) => {
    weather = new a.Weather({ element: 'Air', planet: '176,140,255', tempo: 0.7, mode: 'Fixed', force: 8, special: 17 }, lite); card = s.card; start();
  });
  function frame(ms: number) {
    const dt = still ? 0 : Math.min(0.05, (ms - (last || ms)) / 1000); last = ms; t += dt;
    const c = root.querySelector<HTMLCanvasElement>('.gd-c');
    if (c && weather && card && !going) { // the weather in Tarot's window
      const r = c.getBoundingClientRect();
      if (r.width > 2 && r.bottom > 0 && r.top < innerHeight) {
        const dpr = Math.min(lite ? 1 : 1.5, devicePixelRatio || 1), W = Math.round(r.width * dpr), H = Math.round(r.height * dpr);
        if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
        const g = c.getContext('2d')!, f = c.parentElement!.querySelector('.gd-fan')!.getBoundingClientRect();
        g.setTransform(dpr, 0, 0, dpr, 0, 0); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
        card.w = f.width * 0.62; card.h = f.height;
        weather.draw(g, r.width, r.height, f.left + f.width / 2 - r.left, f.top + f.height / 2 - r.top, t, dt, 1);
      }
    }
    if (going && fc) flood(dt);
  }
  function flood(dt: number) {
    const f = going!, g = fc!.getContext('2d')!, w = innerWidth, h = innerHeight, dpr = Math.min(1.5, devicePixelRatio || 1), look = LOOK[f.id];
    if (fc!.width !== Math.round(w * dpr)) { fc!.width = Math.round(w * dpr); fc!.height = Math.round(h * dpr); }
    f.k = Math.min(1, f.k + (dt || 0.05) / 1.1);
    const e = f.k * f.k * (3 - 2 * f.k), R = e * Math.hypot(Math.max(f.x, w - f.x), Math.max(f.y, h - f.y)) * 1.06, fade = 1 - f.k * f.k;
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
    g.save(); g.beginPath(); g.arc(f.x, f.y, R, 0, TAU); g.clip();
    g.fillStyle = look.fill; g.fillRect(0, 0, w, h);
    if (f.id === 'tarot' && weather && card) { card.w = Math.min(300, w * 0.62); card.h = card.w * 1.7576; weather.draw(g, w, h, w * 0.5, h * 0.42, t, dt, 1); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; }
    else if (f.id === 'kabbalah' || f.id === 'mysticism') { // golden light from the Crown above, or the eye's green light rising from below
      const up = f.id === 'kabbalah', cy = up ? -h * 0.05 : h * 0.95, glow = g.createRadialGradient(w / 2, cy, 0, w / 2, cy, Math.hypot(w, h) * 0.7);
      glow.addColorStop(0, up ? 'rgba(255,234,186,.3)' : 'rgba(150,250,200,.28)'); glow.addColorStop(0.35, up ? 'rgba(50,72,190,.16)' : 'rgba(40,190,170,.13)'); glow.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = glow; g.fillRect(0, 0, w, h); }
    else if (f.id === 'alchemy') { const warm = g.createRadialGradient(w / 2, h * 0.36, 0, w / 2, h * 0.36, Math.hypot(w, h) * 0.5); warm.addColorStop(0, 'rgba(214,170,84,.3)'); warm.addColorStop(0.4, 'rgba(120,80,30,.12)'); warm.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = warm; g.fillRect(0, 0, w, h); }
    else { g.globalCompositeOperation = 'lighter'; g.lineCap = 'round'; // stars drawn out into streaks as the night rushes past
      const ray = f.id === 'quantum' ? '220,190,255' : '206,218,255';
      for (const [a, at, br] of f.rays) { const r0 = R * at, r1 = r0 + R * 0.16 * br; g.strokeStyle = `rgba(${ray},${0.5 * br * (1 - e * 0.6)})`; g.lineWidth = 0.6 + br; g.beginPath(); g.moveTo(f.x + Math.cos(a) * r0, f.y + Math.sin(a) * r0); g.lineTo(f.x + Math.cos(a) * r1, f.y + Math.sin(a) * r1); g.stroke(); } }
    g.restore(); g.globalCompositeOperation = 'lighter';
    const lip = g.createRadialGradient(f.x, f.y, Math.max(0, R - 160), f.x, f.y, R + 28);
    lip.addColorStop(0, `rgba(${look.glow},0)`); lip.addColorStop(0.72, `rgba(${look.glow},${0.4 * fade})`); lip.addColorStop(0.85, `rgba(${look.lip},${0.95 * fade})`); lip.addColorStop(1, `rgba(${look.glow},0)`);
    g.fillStyle = lip; g.fillRect(0, 0, w, h);
    if (f.k >= 1) { const href = f.href; going = null; location.href = href; }
  }
  function start() {
    if (raf) return;
    if (still) { frame(performance.now()); return; }
    const tick = (ms: number) => {
      if (document.hidden || (!shown() && !going)) { raf = 0; return; }
      raf = requestAnimationFrame(tick);
      if (!going && ms - last < (lite ? 40 : 30)) return;
      frame(ms);
    };
    raf = requestAnimationFrame(tick);
  }
  root.addEventListener('click', (e) => {
    const a = (e.target as HTMLElement).closest<HTMLAnchorElement>('a[data-grand]'); if (!a || e.metaKey || e.ctrlKey || e.shiftKey || still) return;
    e.preventDefault(); if (going) return;
    const r = a.getBoundingClientRect();
    if (!fc) { fc = document.createElement('canvas'); fc.className = 'gd-flood'; fc.setAttribute('aria-hidden', 'true'); document.body.append(fc); }
    fc.hidden = false; a.classList.add('chosen');
    going = { id: a.dataset.grand!, href: a.getAttribute('href')!, x: e.clientX || r.left + r.width / 2, y: e.clientY || r.top + r.height / 2, k: 0, rays: Array.from({ length: 90 }, () => [Math.random() * TAU, 0.12 + Math.random() * 0.7, 0.3 + Math.random() * 0.7]) };
    start();
  });
  // coming back with the browser's Back button: the flood is put away and the doors are as they were
  addEventListener('pageshow', (e) => { if (!e.persisted) return; going = null; if (fc) { fc.hidden = true; fc.getContext('2d')!.clearRect(0, 0, fc.width, fc.height); } root.querySelectorAll('.gd.chosen').forEach((x) => x.classList.remove('chosen')); start(); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) start(); });
  new MutationObserver(() => start()).observe(root, { attributes: true, attributeFilter: ['hidden', 'class'] });
  wireGrand.wake = start;
}
/** Starts the doors' weather again after Home has been away. */
wireGrand.wake = () => {};
