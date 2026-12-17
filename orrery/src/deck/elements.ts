// The Alchemy page: five doors, Earth, Water, Air, Fire and Aether, each a window onto its own weather.
// Choosing one lets its weather flood the page, and the element's own page comes up out of it: its sign
// drawing itself, the two qualities it is made of, its signs and suit, and what the guide says of it.
import '@fontsource/cinzel/latin-400.css';
import '@fontsource/cinzel/latin-500.css';
import '@fontsource/inter/latin-400.css';
import '@fontsource/inter/latin-600.css';
import './hall.css';
import './elements.css';
import { Atmosphere, Weather, MATTER, type Signature } from './atmosphere';
import { card } from './scenes';
import { sigil, signSigil } from './sigils';
import { SIGNS, type Element } from '../correspondences';
import { ELEMENT_ARTICLES } from '../guide/alchemy';
import { loadProgress } from '../progress';

type Quality = 'Hot' | 'Cold' | 'Wet' | 'Dry';
interface Door { id: string; name: string; mark: string; element: Element | null; q: [Quality, Quality] | null; line: string; foot: string; suit?: [string, string]; el: string; el2: string; sig: Signature }
const four = (element: Element, q: [Quality, Quality], line: string, suit: [string, string], tempo: number): Door => ({
  id: element.toLowerCase(), name: element, mark: element, element, q, line, suit, el: MATTER[element][1], el2: MATTER[element][2],
  foot: `${suit[0]} · ${SIGNS.filter((s) => s.element === element).map((s) => s.name).join(' ')}`,
  sig: { element, planet: null, tempo, mode: 'Cardinal', force: 7, special: null },
});
const DOORS: Door[] = [
  four('Earth', ['Cold', 'Dry'], 'What holds, endures and makes real', ['Pentacles', 'pentacles'], 0.6),
  four('Water', ['Cold', 'Wet'], 'What dissolves, receives and remembers', ['Cups', 'cups'], 0.8),
  four('Air', ['Hot', 'Wet'], 'What moves between things and joins them', ['Swords', 'swords'], 1.25),
  four('Fire', ['Hot', 'Dry'], 'What rises, ripens and transforms', ['Wands', 'wands'], 1.1),
  { id: 'aether', name: 'Aether', mark: 'Spirit', element: null, q: null, line: 'The fifth: what the four come from, and what joins them', foot: 'Spirit · the quintessence', el: '176,150,255', el2: '236,226,255',
    // the World's scene: the turning wreath, and the four elements as lights at the corners of the sky
    sig: { element: 'Air', planet: '190,160,255', tempo: 0.6, mode: 'Fixed', force: 8, special: 21 } },
];
const QUALITY: Record<Quality, string> = {
  Hot: 'Heat is active: it expands, lifts and stirs things into motion.',
  Cold: 'Cold is active too: it contracts, settles and draws things together.',
  Wet: 'The wet is yielding: it flows, mingles and takes the shape of its vessel.',
  Dry: 'The dry is firm: it keeps its own shape and holds its edges.',
};
const LESSONS = ['elements', 'signs', 'cards', 'metals', 'work', 'spreads', 'decans', 'hours', 'chart', 'together'];

const TAU = Math.PI * 2;
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const $ = <T extends HTMLElement = HTMLElement>(s: string) => document.querySelector<T>(s)!;
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const lite = matchMedia('(max-width: 760px), (pointer: coarse)').matches || (navigator.hardwareConcurrency ?? 8) <= 4;
const canvas = $<HTMLCanvasElement>('.atmo'), g = canvas.getContext('2d', { alpha: false })!;
const nav = $('.portals'), view = $('.el-view'), body = document.body;
const atmo = new Atmosphere($<HTMLCanvasElement>('.atmo2'));

// the next lesson not yet passed, if the reader has begun them
try { const p = loadProgress(), next = LESSONS.find((id) => !p.lessons[id]?.done); if (next) $<HTMLAnchorElement>('[data-k="lesson"]').href = `./#p=alchemy&g=lessons/${next}`; } catch { /* no storage */ }

nav.innerHTML = DOORS.map((d, i) => `<a class="portal" href="#${d.id}" data-i="${i}" style="--el:${d.el};--el2:${d.el2};--n:${i}">
    <span class="fan big">${sigil(d.mark, '', d.name)}</span>
    <span class="p-txt"><small class="lbl">${d.q ? d.q.join(' · ') : 'The fifth'}</small><b>${d.name}</b><i>${d.line}</i><small class="lbl cnt">${d.foot}</small></span>
    <span class="enter lbl" aria-hidden="true">Enter ›</span></a>`).join('');
const doors = [...nav.querySelectorAll<HTMLAnchorElement>('.portal')], marks = doors.map((d) => d.querySelector<HTMLElement>('.fan .sg')!);
const weather = DOORS.map((d) => new Weather(d.sig, lite));
const shade = DOORS.map(() => 0);
let hot = -1;
doors.forEach((d, i) => {
  d.addEventListener('pointerenter', () => { hot = i; }); d.addEventListener('pointerleave', () => { if (hot === i) hot = -1; });
  d.addEventListener('focus', () => { hot = i; }); d.addEventListener('blur', () => { if (hot === i) hot = -1; });
});

// ---- an element's own page ----------------------------------------------------------------------------------
let cur = -1; // which element's page is open; -1 is the five doors
function viewHtml(i: number): string {
  const d = DOORS[i], art = ELEMENT_ARTICLES.find((a) => a.id === (d.element ? d.id : 'spirit'));
  const panel = (h: string, inner: string, cls = '') => `<article class="panel ${cls}"><header><h2>${esc(h)}</h2></header>${inner}</article>`;
  let made = '';
  if (d.q && d.element) {
    const shares = (q: Quality) => DOORS.find((o) => o !== d && o.q?.includes(q))!, opp = DOORS.find((o) => o.q && !o.q.some((q) => d.q!.includes(q)))!;
    made = panel('The two qualities it is made of', `<div class="quals">${d.q.map((q) => `<div class="qual"><b>${q}</b><p>${QUALITY[q]}</p><button class="lbl" data-to="${shares(q).id}">Shared with ${shares(q).name} ›</button></div>`).join('')}</div>
      <p class="opp">Its opposite is <button data-to="${opp.id}">${opp.name}</button>, which is ${opp.q!.join(' and ').toLowerCase()}: the two share nothing, so one cannot turn into the other without passing through a neighbour.</p>`);
    const signs = SIGNS.map((s, n) => ({ s, n })).filter((x) => x.s.element === d.element);
    made += panel('Across the three arts', `<div class="arts">${signs.map(({ s, n }) => `<div class="art">${signSigil(n)}<b>${s.name}</b><small class="lbl">${s.modality}</small></div>`).join('')}
      <a class="art suit" href="deck.html?g=${d.suit![1]}#${d.suit![1]}-01"><img src="tarot/${d.suit![1]}-01.jpg" alt="" loading="lazy"/><b>${d.suit![0]}</b><small class="lbl">Its suit ›</small></a></div>`);
  } else {
    made = panel('The four it joins', `<div class="arts">${DOORS.filter((o) => o.element).map((o) => `<button class="art" data-to="${o.id}" style="--el:${o.el};--el2:${o.el2}">${sigil(o.mark, '', o.name)}<b>${o.name}</b><small class="lbl">${o.q!.join(' · ')}</small></button>`).join('')}</div>`);
  }
  const prose = (art?.body ?? []).map((b) => panel(b.h ?? d.name, b.p.map((p) => `<p>${esc(p)}</p>`).join(''), 'prose')).join('');
  return `<header class="bar"><a class="lbl back" href="#">← Alchemy</a><span class="lbl count">${i + 1} / ${DOORS.length}</span></header>
    <div class="el-stage">
      <div class="el-emb">${sigil(d.mark, '', d.name)}</div>
      <p class="lbl el-q">${d.q ? d.q.join(' · ') : 'The fifth element'}</p>
      <h1>${d.name}</h1>
      <p class="el-kick">${esc(art?.kicker ?? d.line)}</p>
      ${art?.keywords ? `<p class="lbl el-keys">${esc(art.keywords)}</p>` : ''}
      <div class="ctl"><button class="nav" data-step="-1" aria-label="Previous element"><svg viewBox="0 0 24 12" aria-hidden="true"><path d="M6 1L1 6l5 5M1 6h23"/></svg></button><button class="nav" data-step="1" aria-label="Next element"><svg viewBox="0 0 24 12" aria-hidden="true"><path d="M18 1l5 5-5 5M23 6H0"/></svg></button></div>
      <div class="hint lbl" aria-hidden="true"><span>Read on</span><i></i></div>
    </div>
    <main class="el-read">${made}${prose}
      <nav class="more"><a class="main lbl" href="./#p=alchemy&g=elements/${d.element ? d.id : 'spirit'}">Detailed view ›</a><a class="quiet lbl" href="./#p=alchemy">The Alchemy guide</a></nav>
    </main>`;
}
const seen = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) { e.target.classList.add('in'); seen.unobserve(e.target); } }, { threshold: 0.14 });
function aim() {
  const r = view.querySelector<HTMLElement>('.el-emb')?.getBoundingClientRect(); if (!r || !r.width) return;
  atmo.cx = (r.left + r.width / 2) / innerWidth; atmo.cy = (r.top + r.height / 2) / innerHeight; card.w = r.width * 0.62; card.h = r.height * 0.9;
}
/** Opens an element's page. With flood, its weather spreads over the one before; without, it is simply there. */
function openElement(i: number, flood: boolean) {
  const d = DOORS[i]; cur = i;
  view.hidden = false; view.style.setProperty('--el', d.el); view.style.setProperty('--el2', d.el2);
  view.classList.remove('on'); view.innerHTML = viewHtml(i);
  body.classList.add('elem'); body.classList.remove('leaving'); doors.forEach((x) => x.classList.remove('chosen'));
  document.title = `${d.name} · Alchemy · Lumerian`;
  scrollTo(0, 0); aim(); atmo.hush = 0; atmo.set(d.sig, !flood);
  view.querySelectorAll('.panel').forEach((p) => seen.observe(p));
  requestAnimationFrame(() => requestAnimationFrame(() => { aim(); view.classList.add('on'); }));
}
function openHall() {
  cur = -1; going = null; view.hidden = true; view.innerHTML = '';
  body.classList.remove('elem', 'leaving'); doors.forEach((x) => x.classList.remove('chosen'));
  document.title = 'Alchemy · Lumerian'; scrollTo(0, 0); start();
}
const fromHash = () => DOORS.findIndex((d) => d.id === location.hash.slice(1));
function route(flood = false) { const i = fromHash(); if (i < 0) { if (cur >= 0 || going) openHall(); } else if (i !== cur) openElement(i, flood && cur >= 0); }
addEventListener('hashchange', () => route(true));
view.addEventListener('click', (e) => {
  const b = (e.target as HTMLElement).closest<HTMLElement>('[data-step], [data-to]'); if (!b) return;
  const i = b.dataset.to ? DOORS.findIndex((d) => d.id === b.dataset.to) : (cur + Number(b.dataset.step) + DOORS.length) % DOORS.length;
  history.replaceState(null, '', `#${DOORS[i].id}`); openElement(i, true);
});
addEventListener('keydown', (e) => {
  if (cur < 0) return;
  if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { const i = (cur + (e.key === 'ArrowRight' ? 1 : -1) + DOORS.length) % DOORS.length; history.replaceState(null, '', `#${DOORS[i].id}`); openElement(i, true); }
  else if (e.key === 'Escape') location.hash = '';
});
let ticking = false;
addEventListener('scroll', () => {
  if (cur < 0 || ticking) return; ticking = true;
  requestAnimationFrame(() => { ticking = false; atmo.hush = Math.min(1, scrollY / (innerHeight * 0.7)); aim(); atmo.nudge(); });
}, { passive: true });
addEventListener('resize', () => { if (cur >= 0) { aim(); atmo.nudge(); } else if (still) frame(performance.now()); });

// ---- the flood from a door ------------------------------------------------------------------------------------
let going: { i: number; x: number; y: number; k: number; w: Weather } | null = null;
nav.addEventListener('click', (e) => {
  const a = (e.target as HTMLElement).closest<HTMLAnchorElement>('.portal'); if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
  if (still) return; // no animation: the address changes and the page simply opens
  e.preventDefault(); if (going) return;
  const i = Number(a.dataset.i), r = marks[i].getBoundingClientRect();
  going = { i, x: e.clientX || r.left + r.width / 2, y: e.clientY || r.top + r.height / 2, k: 0, w: new Weather(DOORS[i].sig, lite) };
  a.classList.add('chosen'); body.classList.add('leaving');
});

// ---- drawing the doors ------------------------------------------------------------------------------------------
let w = 0, h = 0, dpr = 1, raf = 0, last = 0, t = 0;
function size() {
  const cw = canvas.clientWidth, ch = canvas.clientHeight, d = Math.min(lite ? 1.25 : 1.5, devicePixelRatio || 1);
  if (cw === w && ch === h && d === dpr) return;
  w = cw; h = ch; dpr = d; canvas.width = Math.round(w * d); canvas.height = Math.round(h * d);
}
function frame(ms: number) {
  size(); if (!w) return;
  const dt = still ? 0 : Math.min(0.05, (ms - (last || ms)) / 1000); last = ms; t += dt;
  g.setTransform(dpr, 0, 0, dpr, 0, 0); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
  g.fillStyle = '#020306'; g.fillRect(0, 0, w, h);
  doors.forEach((el, i) => {
    const r = el.getBoundingClientRect(); if (r.bottom < 0 || r.top > h || r.width < 2) return;
    const f = marks[i].getBoundingClientRect(), rad = parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0;
    shade[i] += ((hot >= 0 && hot !== i ? 1 : 0) - shade[i]) * Math.min(1, dt * 5 || 1);
    g.save(); g.beginPath();
    if (g.roundRect) g.roundRect(r.left, r.top, r.width, r.height, rad); else g.rect(r.left, r.top, r.width, r.height);
    g.clip(); g.translate(r.left, r.top);
    const ring = r.width > r.height * 1.4 ? 0.62 : 1; card.w = f.width * 0.88 * ring; card.h = f.width * 1.36 * ring; // the Aether's wreath stays inside a wide, short door
    weather[i].draw(g, r.width, r.height, f.left + f.width / 2 - r.left, f.top + f.height / 2 - r.top, t, dt, 1);
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
    const foot = g.createLinearGradient(0, 0, 0, r.height); foot.addColorStop(0, 'rgba(2,3,6,.2)'); foot.addColorStop(0.3, 'rgba(2,3,6,0)'); foot.addColorStop(0.6, 'rgba(2,3,6,.1)'); foot.addColorStop(1, 'rgba(2,3,6,.72)');
    g.fillStyle = foot; g.fillRect(0, 0, r.width, r.height);
    if (shade[i] > 0.01) { g.fillStyle = `rgba(2,3,6,${0.42 * shade[i]})`; g.fillRect(0, 0, r.width, r.height); }
    g.restore();
  });
  if (going) {
    going.k = Math.min(1, going.k + dt / 1.25);
    const k = going.k * going.k * (3 - 2 * going.k), R = k * Math.hypot(Math.max(going.x, w - going.x), Math.max(going.y, h - going.y)) * 1.06;
    card.w = Math.min(300, w * 0.6); card.h = card.w * 1.2;
    g.save(); g.beginPath(); g.arc(going.x, going.y, R, 0, TAU); g.clip();
    going.w.draw(g, w, h, w * 0.5, h * 0.36, t, dt, 1);
    g.restore(); g.globalAlpha = 1; g.globalCompositeOperation = 'lighter';
    const d = DOORS[going.i], fade = 1 - going.k * going.k, edge = g.createRadialGradient(going.x, going.y, Math.max(0, R - 170), going.x, going.y, R + 30);
    edge.addColorStop(0, `rgba(${d.el},0)`); edge.addColorStop(0.7, `rgba(${d.el},${0.5 * fade})`); edge.addColorStop(0.83, `rgba(${d.el2},${0.95 * fade})`); edge.addColorStop(0.86, `rgba(255,255,255,${0.8 * fade})`); edge.addColorStop(1, `rgba(${d.el},0)`);
    g.fillStyle = edge; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'source-over';
    if (going.k >= 1) { const i = going.i; going = null; history.pushState(null, '', `#${DOORS[i].id}`); openElement(i, false); }
  }
}
function start() {
  if (still) { frame(performance.now()); return; }
  if (raf) return;
  const tick = (ms: number) => {
    if (document.hidden || cur >= 0) { raf = 0; return; } // an element's page has its own weather
    raf = requestAnimationFrame(tick);
    if (lite && ms - last < 30) return;
    frame(ms);
  };
  raf = requestAnimationFrame(tick);
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && cur < 0) start(); });
addEventListener('popstate', () => route(false));
if (still) { addEventListener('scroll', () => { if (cur < 0) frame(performance.now()); }, { passive: true }); addEventListener('load', () => { if (cur < 0) frame(performance.now()); }); }
route(); if (cur < 0) start();
requestAnimationFrame(() => requestAnimationFrame(() => body.classList.add('on')));
