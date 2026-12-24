// The Tarot page: five doors, the Major Arcana and the four suits, each a window onto its own weather.
// Choosing one lets its weather flood the whole page, and the Deck opens on that part of the pack.
import '@fontsource/cinzel/latin-400.css';
import '@fontsource/cinzel/latin-500.css';
import '@fontsource/inter/latin-400.css';
import '@fontsource/inter/latin-600.css';
import './hall.css';
import '../pageHeader.css';
import { Weather, MATTER, type Signature } from './atmosphere';
import { card } from './scenes';
import { sigil } from './sigils';
import { doorArt } from './doorArt';
import { DoorLife } from './doorLife';
import type { Element } from '../correspondences';
import { arrowsAcross } from '../focusReturn';
import { loadProgress } from '../progress';
import { learnOf, levelInfo } from '../learn/state';
import { nextLesson } from '../learn/course';

interface Door { id: string; name: string; kicker: string; line: string; count: string; mark: string; sig: Signature }
const suit = (id: string, name: string, element: Element, line: string, tempo: number): Door => ({
  id, name, kicker: element, line, count: '14 cards · Ace to King', mark: element,
  sig: { element, planet: null, tempo, mode: 'Cardinal', force: 7, special: null },
});
const DOORS: Door[] = [
  { id: 'major', name: 'Major Arcana', kicker: 'Spirit', line: 'The twenty-two trumps: the great turns of a life', count: '22 cards · Fool to World', mark: 'Spirit',
    sig: { element: 'Air', planet: '176,140,255', tempo: 0.7, mode: 'Fixed', force: 8, special: null } },
  suit('wands', 'Wands', 'Fire', 'Will, drive and the spark that starts things', 1.1),
  suit('cups', 'Cups', 'Water', 'Feeling, love and what moves under the surface', 0.8),
  suit('swords', 'Swords', 'Air', 'Mind, truth and the edge that divides', 1.25),
  suit('pentacles', 'Pentacles', 'Earth', 'Body, work and what is built to last', 0.6),
];

const TAU = Math.PI * 2;
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const lite = matchMedia('(max-width: 760px), (pointer: coarse)').matches || (navigator.hardwareConcurrency ?? 8) <= 4;
const canvas = document.querySelector<HTMLCanvasElement>('.atmo')!, g = canvas.getContext('2d', { alpha: false })!;
const nav = document.querySelector<HTMLElement>('.portals')!;

nav.innerHTML = DOORS.map((d, i) => {
  const [, body, light] = MATTER[d.sig.element], tint = d.sig.planet ?? body;
  return `<a class="portal" href="deck.html?g=${d.id}#${d.id}-${d.id === 'major' ? '00' : '01'}" data-i="${i}" style="--el:${tint};--el2:${d.sig.planet ? '226,212,255' : light};--n:${i}">
    <span class="p-sig">${sigil(d.mark, '', d.kicker)}</span>
    <span class="art">${doorArt(d.id)}</span>
    <span class="p-txt"><small class="lbl">${d.kicker}</small><b>${d.name}</b><i>${d.line}</i><small class="lbl cnt">${d.count}</small></span>
    <span class="enter lbl" aria-hidden="true">Enter ›</span></a>`;
}).join('');
// the way into the Path says how far along it this reader is
{
  const l = learnOf(loadProgress()), way = document.querySelector<HTMLElement>('.way')!;
  if (l.xp > 0) {
    const v = levelInfo(l.xp), n = nextLesson(l.done);
    way.querySelector<HTMLElement>('.w-ring')!.style.setProperty('--k', v.share.toFixed(3)); way.querySelector('.w-ring i')!.textContent = String(v.level);
    way.querySelector('b')!.textContent = `The Path · ${v.rank}`; way.querySelector('small')!.textContent = n ? `Next: ${n.title}` : 'Practise, and turn your cards to gold'; way.querySelector('.w-go')!.textContent = 'Go on ›';
  }
}
const doors = [...nav.querySelectorAll<HTMLAnchorElement>('.portal')], arts = doors.map((d) => d.querySelector<HTMLElement>('.art')!);
const weather = DOORS.map((d) => new Weather(d.sig, lite));
const life = DOORS.map((d, i) => new DoorLife(d.id, arts[i], i, lite));
const shade = DOORS.map(() => 0); // how far each door is dimmed while another is looked at
let hot = -1;
doors.forEach((d, i) => {
  d.addEventListener('pointerenter', () => { hot = i; }); d.addEventListener('pointerleave', () => { if (hot === i) hot = -1; life[i].aim = [0, 0]; });
  d.addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse') return; const r = d.getBoundingClientRect(); life[i].aim = [((e.clientX - r.left) / r.width) * 2 - 1, ((e.clientY - r.top) / r.height) * 2 - 1]; });
  d.addEventListener('focus', () => { hot = i; }); d.addEventListener('blur', () => { if (hot === i) hot = -1; });
});

// ---- the flood -------------------------------------------------------------------------------------------
let going: { i: number; x: number; y: number; k: number; w: Weather; href: string } | null = null;
nav.addEventListener('click', (e) => {
  const a = (e.target as HTMLElement).closest<HTMLAnchorElement>('.portal'); if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
  if (still) return; // no animation: the link simply opens
  e.preventDefault(); if (going) return;
  const i = Number(a.dataset.i), r = arts[i].getBoundingClientRect();
  going = { i, x: e.clientX || r.left + r.width / 2, y: e.clientY || r.top + r.height / 2, k: 0, w: new Weather(DOORS[i].sig, lite), href: a.href };
  a.classList.add('chosen'); document.body.classList.add('leaving');
});
// coming back with the back button, the page is as it was before the flood
addEventListener('pageshow', (e) => { if (e.persisted) { going = null; document.body.classList.remove('leaving'); doors.forEach((d) => d.classList.remove('chosen')); start(); } });

// ---- drawing ----------------------------------------------------------------------------------------------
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
    const f = arts[i].getBoundingClientRect(), rad = parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0;
    shade[i] += ((hot >= 0 && hot !== i ? 1 : 0) - shade[i]) * Math.min(1, dt * 5 || 1);
    g.save(); g.beginPath();
    if (g.roundRect) g.roundRect(r.left, r.top, r.width, r.height, rad); else g.rect(r.left, r.top, r.width, r.height);
    g.clip(); g.translate(r.left, r.top);
    card.w = f.width * 0.62; card.h = f.height;
    weather[i].draw(g, r.width, r.height, f.left + f.width / 2 - r.left, f.top + f.height / 2 - r.top, t, dt, 1);
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
    // every door is darker at its foot, where its words are, and darker still while another is looked at
    const foot = g.createLinearGradient(0, 0, 0, r.height); foot.addColorStop(0, 'rgba(2,3,6,.28)'); foot.addColorStop(0.3, 'rgba(2,3,6,0)'); foot.addColorStop(0.6, 'rgba(2,3,6,.1)'); foot.addColorStop(1, 'rgba(2,3,6,.72)');
    g.fillStyle = foot; g.fillRect(0, 0, r.width, r.height);
    if (shade[i] > 0.01) { g.fillStyle = `rgba(2,3,6,${0.42 * shade[i]})`; g.fillRect(0, 0, r.width, r.height); }
    g.restore();
    life[i].draw(t, dt, !still);
  });
  if (going) {
    going.k = Math.min(1, going.k + dt / 1.25);
    const k = going.k * going.k * (3 - 2 * going.k), R = k * Math.hypot(Math.max(going.x, w - going.x), Math.max(going.y, h - going.y)) * 1.06;
    card.w = Math.min(300, w * 0.62); card.h = card.w * 1.7576;
    g.save(); g.beginPath(); g.arc(going.x, going.y, R, 0, TAU); g.clip();
    going.w.draw(g, w, h, w * 0.5, h * 0.42, t, dt, 1);
    g.restore(); g.globalAlpha = 1; g.globalCompositeOperation = 'lighter';
    const [, body, light] = MATTER[DOORS[going.i].sig.element], fade = 1 - going.k * going.k, edge = g.createRadialGradient(going.x, going.y, Math.max(0, R - 170), going.x, going.y, R + 30);
    edge.addColorStop(0, `rgba(${body},0)`); edge.addColorStop(0.7, `rgba(${body},${0.5 * fade})`); edge.addColorStop(0.83, `rgba(${light},${0.95 * fade})`); edge.addColorStop(0.86, `rgba(255,255,255,${0.8 * fade})`); edge.addColorStop(1, `rgba(${body},0)`);
    g.fillStyle = edge; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'source-over';
    if (going.k >= 1) { const href = going.href; going.k = 2; cancelAnimationFrame(raf); raf = 0; location.href = href; }
  }
}
function start() {
  if (still) { frame(performance.now()); return; }
  if (raf) return;
  const tick = (ms: number) => {
    if (document.hidden) { raf = 0; return; }
    raf = requestAnimationFrame(tick);
    if (lite && ms - last < 30) return;
    if (!going || going.k <= 1) frame(ms);
  };
  raf = requestAnimationFrame(tick);
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) start(); });
addEventListener('resize', () => { if (still) frame(performance.now()); });
if (still) { addEventListener('scroll', () => frame(performance.now()), { passive: true }); addEventListener('load', () => frame(performance.now())); }
start();
// the doors rise into place and their signs draw themselves
requestAnimationFrame(() => requestAnimationFrame(() => document.body.classList.add('on')));
arrowsAcross('.portal');
