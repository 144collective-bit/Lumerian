// The two moments a badge has to itself: being struck (the ceremony), and being picked up and turned over (the inspector).
import './badges.css';
import { BADGES, type Badge } from '../achievements';
import { EMBLEMS } from './emblems';
import { coin, medal, metals, tierOf, lookOf, LOOK_NAME, badgeItem, type Look, type Tier } from './medal';
import { sfx } from '../learn/sfx';

const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
const GLOW: Record<Look, string> = { calf: '236,178,110', oxblood: '236,120,110', gilt: '255,214,120', steel: '150,176,240', star: '206,218,255', crystal: '208,156,255', bronze: '255,178,120', silver: '214,228,255', gold: '255,214,120', secret: '190,140,255' };
const dayText = (d: string) => new Date(d + 'T12:00:00').toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });

// ---------- picked up ----------
/** What is struck on the back: the metal, and the day it was earned. */
function back(tier: Look, on: boolean, date?: string): string {
  const [a, b, c] = on ? ['EARNED', date ? dayText(date) : 'on the way', LOOK_NAME[tier].toUpperCase()] : ['NOT YET', 'still to earn', LOOK_NAME[tier].toUpperCase()];
  const words = `<text y="-12" class="s">${a}</text><text y="4" class="d">${esc(b)}</text><text y="20" class="s">${c}</text>`;
  return coin(tier, '', on, `<g transform="translate(60 60)" class="bk"><g class="lo" transform="translate(.6 .9)">${words}</g><g class="up">${words}<path d="M-20-22H20M-20 27H20" fill="none"/></g></g>`);
}
export function inspect(from: HTMLElement) {
  const b = BADGES.find((x) => x.id === from.dataset.badge); if (!b || document.querySelector('.bx')) return;
  metals();
  const on = 'on' in from.dataset, hide = 'hide' in from.dataset, tier = lookOf(b), part = from.dataset.part, name = hide ? 'A secret' : b.name;
  const box = document.createElement('div'); box.className = `bx ${tier}`; box.style.setProperty('--gl', GLOW[tier]);
  // the coin's thickness is a short stack of its own outline between the two faces
  box.innerHTML = `<div class="bx-in" role="dialog" aria-modal="true" aria-label="${esc(name)}"><button class="bx-x" aria-label="Close"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 4l12 12M16 4L4 16"/></svg></button>
    <div class="bx-stage"><div class="bx-coin${on ? '' : ' off'}"><div class="bx-f md ${tier}${on ? ' on' : ' off'}">${coin(tier, EMBLEMS[hide ? '?' : b.id], on)}<i class="md-sheen"></i></div>${[-4, -2, 0, 2, 4].map((z) => `<i class="bx-e" style="transform:translateZ(${z}px)"></i>`).join('')}<div class="bx-f bk-f md ${tier}">${back(tier, on, from.dataset.date)}</div></div></div>
    <p class="bx-t">${LOOK_NAME[tier]}${on ? '' : ' · not earned yet'}</p><h2>${esc(name)}</h2><p class="bx-h">${hide ? 'You will know it when it happens.' : `${esc(b.how)}.`}</p>
    ${on && from.dataset.date ? `<p class="bx-d">Earned ${dayText(from.dataset.date)}</p>` : part ? `<p class="bx-d">${part}</p>` : ''}<button class="bx-turn">Turn it over</button></div>`;
  document.body.append(box); if (on) sfx.turn();
  const c = box.querySelector<HTMLElement>('.bx-coin')!, stage = box.querySelector<HTMLElement>('.bx-stage')!;
  let y = still ? 0 : -200, x = 0, goal: number | null = 0, vy = 0, held: { id: number; x: number; y: number; t: number } | null = null, raf = 0, last = 0, idle = 0;
  const pose = () => { c.style.transform = `rotateX(${x.toFixed(2)}deg) rotateY(${y.toFixed(2)}deg)`; c.style.setProperty('--sh', `${(((y % 360) + 360) % 180) - 90}`); };
  const tick = (ms: number) => {
    if (!box.isConnected) return;
    raf = requestAnimationFrame(tick);
    const dt = Math.min(0.05, (ms - (last || ms)) / 1000); last = ms;
    if (!held) {
      if (goal === null) { y += vy * dt; vy *= Math.exp(-dt * 2.2); if (Math.abs(vy) < 30) goal = Math.round(y / 180) * 180; }   // let go: it spins on, then settles on a face
      else { idle += dt; const rest = goal + (still ? 0 : Math.sin(idle * 0.9) * 13); y += (rest - y) * (1 - Math.exp(-dt * 4.5)); }
      x += ((still ? 0 : Math.sin(idle * 0.7) * 5) - x) * (1 - Math.exp(-dt * 4));
    }
    pose();
  };
  pose(); raf = requestAnimationFrame(tick);
  const turn = () => { goal = Math.round((goal ?? y) / 180) * 180 + 180; idle = 0; if (still) y = goal; sfx.turn(); };
  stage.addEventListener('pointerdown', (e) => { held = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now() }; vy = 0; stage.setPointerCapture(e.pointerId); });
  stage.addEventListener('pointermove', (e) => {
    if (!held || e.pointerId !== held.id) return; const now = performance.now(), dx = e.clientX - held.x, dy = e.clientY - held.y;
    y += dx * 0.75; x = Math.max(-40, Math.min(40, x - dy * 0.4)); vy = 0.6 * vy + 0.4 * ((dx * 0.75) / Math.max(0.008, (now - held.t) / 1000)); held = { id: held.id, x: e.clientX, y: e.clientY, t: now }; goal = null;
  });
  const drop = (e: PointerEvent) => { if (!held || e.pointerId !== held.id) return; if (performance.now() - held.t > 90) vy = 0; held = null; vy = Math.max(-1400, Math.min(1400, vy)); };
  stage.addEventListener('pointerup', drop); stage.addEventListener('pointercancel', drop);
  const close = () => { cancelAnimationFrame(raf); removeEventListener('keydown', key, true); box.remove(); if (from.isConnected) from.focus({ preventScroll: true }); };
  const key = (e: KeyboardEvent) => {
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); }
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); e.stopPropagation(); turn(); }
    else if (e.key === 'Tab') { const all = [...box.querySelectorAll<HTMLElement>('button')], i = all.indexOf(document.activeElement as HTMLElement); e.preventDefault(); all[(i + (e.shiftKey ? all.length - 1 : 1)) % all.length].focus(); }
  };
  addEventListener('keydown', key, true);
  box.addEventListener('click', (e) => { const t = e.target as HTMLElement; e.stopPropagation(); if (t === box || t.closest('.bx-x')) close(); else if (t.closest('.bx-turn')) turn(); });
  box.querySelector<HTMLElement>('.bx-turn')!.focus({ preventScroll: true });
}
let wired = false;
/** Any badge on the page opens when it is tapped. */
export function wireBadges() {
  metals(); if (wired) return; wired = true;
  document.addEventListener('click', (e) => { const b = (e.target as HTMLElement).closest?.<HTMLElement>('[data-badge]'); if (b) inspect(b); });
}

// ---------- struck ----------
/** Sparks thrown from the coin as it lands: they fall, bounce once and go out. */
function sparks(canvas: HTMLCanvasElement, rgb: string, delay: number) {
  const g = canvas.getContext('2d'); if (!g || still) return;
  const w = canvas.clientWidth, h = canvas.clientHeight, dpr = Math.min(1.5, devicePixelRatio || 1); canvas.width = w * dpr; canvas.height = h * dpr;
  const cx = w / 2, coinEl = canvas.parentElement!.querySelector('.bst-coin')!.getBoundingClientRect(), r0 = canvas.getBoundingClientRect(), cy = coinEl.top + coinEl.height / 2 - r0.top;
  const all = Array.from({ length: 120 }, (_, i) => { const a = Math.random() * Math.PI * 2, s = 140 + Math.random() ** 2 * 620; return { x: cx + Math.cos(a) * 60, y: cy + Math.sin(a) * 60, vx: Math.cos(a) * s, vy: Math.sin(a) * s * 0.85 - 90, r: 0.8 + Math.random() * 1.900, life: 0.9 + Math.random() * 1.6, age: 0, white: i % 4 === 0 }; });
  const dust = Array.from({ length: 34 }, () => ({ x: Math.random() * w, y: h * (0.3 + Math.random() * 0.8), v: 8 + Math.random() * 22, r: 0.6 + Math.random() * 1.300, o: Math.random() * 6 }));
  const t0 = performance.now(); let last = t0;
  const tick = (ms: number) => {
    if (!canvas.isConnected || document.hidden && ms - t0 > 6000) return;
    const dt = Math.min(0.04, (ms - last) / 1000), t = (ms - t0) / 1000 - delay; last = ms;
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
    for (const d of dust) { d.y -= d.v * dt; if (d.y < -5) d.y = h + 5; g.fillStyle = `rgba(${rgb},${0.22 + 0.2 * Math.sin(ms / 700 + d.o)})`; g.beginPath(); g.arc(d.x + Math.sin(ms / 1900 + d.o) * 9, d.y, d.r, 0, 7); g.fill(); }
    if (t > 0) for (const s of all) {
      s.age += dt; if (s.age > s.life) continue; const k = 1 - s.age / s.life;
      s.vy += 620 * dt; s.vx *= 1 - 0.9 * dt; s.x += s.vx * dt; s.y += s.vy * dt; if (s.y > h - 8 && s.vy > 0) { s.y = h - 8; s.vy *= -0.35; }
      g.strokeStyle = `rgba(${s.white ? '255,255,255' : rgb},${k})`; g.lineWidth = s.r * (0.5 + k); g.beginPath(); g.moveTo(s.x, s.y); g.lineTo(s.x - s.vx * 0.022, s.y - s.vy * 0.022); g.stroke();
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
/** Draws the striking of one badge into `host`, over whatever the caller adds below it. */
export function strike(host: HTMLElement, b: Badge, foot: string, over = 'Badge earned') {
  metals(); const t = lookOf(b);
  host.innerHTML = `<div class="bst ${t}" style="--gl:${GLOW[t]}"><canvas class="bst-s" aria-hidden="true"></canvas><i class="bst-flash" aria-hidden="true"></i><i class="bst-ring" aria-hidden="true"></i><i class="bst-ring two" aria-hidden="true"></i>
    <div class="bst-in"><div class="bst-stage"><i class="bst-rays" aria-hidden="true"></i><div class="bst-coin">${medal(b, { on: true })}</div></div><p class="bst-o">${over} · ${LOOK_NAME[t]}</p><h2>${esc(b.name)}</h2><p class="bst-h">${esc(b.how)}</p>${foot}</div></div>`;
  sparks(host.querySelector('canvas')!, GLOW[t], 0.5);
  const act = (navigator as Navigator & { userActivation?: { hasBeenActive: boolean } }).userActivation;
  if (!act || act.hasBeenActive) sfx.strike(still ? 0 : 0.5);
}
const RANK: Tier[] = ['bronze', 'silver', 'gold', 'secret'];
/** The screens for a handful of badges: one each for up to two, otherwise the finest and then the rest together. */
export function strikes(got: Badge[]): ((host: HTMLElement, foot: string) => void)[] {
  const best = [...got].sort((a, b) => RANK.indexOf(tierOf(b)) - RANK.indexOf(tierOf(a)));
  if (best.length <= 2) return best.map((b) => (host, foot) => strike(host, b, foot));
  return [(host, foot) => strike(host, best[0], foot), (host, foot) => { metals(); host.innerHTML = `<div class="bst more"><div class="bst-in"><p class="bst-o">And ${best.length - 1} more</p><ul class="bdgs">${best.slice(1).map((b, i) => badgeItem(b, { on: true, fresh: true }, i)).join('')}</ul>${foot}</div></div>`; sfx.done(); }];
}
/** The same, over any page: used on Home, where badges are found on opening it. */
export function celebrate(got: Badge[]) {
  if (!got.length || document.querySelector('.bst-over')) return;
  const was = document.activeElement as HTMLElement | null, box = document.createElement('div'); box.className = 'bst-over'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', 'Badge earned');
  document.body.append(box);
  const all = strikes(got); let i = 0;
  const show = () => { all[i](box, `<button class="bst-go">${i < all.length - 1 ? 'Next' : 'Lovely'}</button>`); box.querySelector<HTMLElement>('.bst-go')!.focus({ preventScroll: true }); };
  const close = () => { removeEventListener('keydown', key, true); box.remove(); was?.focus?.({ preventScroll: true }); };
  const key = (e: KeyboardEvent) => { if (document.querySelector('.bx')) return; if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); } else if (e.key === 'Tab') { const f = [...box.querySelectorAll<HTMLElement>('button')], n = f.indexOf(document.activeElement as HTMLElement); e.preventDefault(); f[(n + (e.shiftKey ? f.length - 1 : 1)) % f.length].focus(); } };
  addEventListener('keydown', key, true);
  box.addEventListener('click', (e) => { if ((e.target as HTMLElement).closest('.bst-go')) { if (++i < all.length) show(); else close(); } });
  show();
}
