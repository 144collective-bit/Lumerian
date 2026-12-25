// The opening page of the Major Arcana or a suit, between its door on the Tarot page and its cards: the drawing large on
// the left, what it stands for on the right, then its facts, its story told with its cards, and how far you have come in it.
import '@fontsource/cinzel/latin-400.css';
import '@fontsource/cinzel/latin-500.css';
import '@fontsource/inter/latin-400.css';
import '@fontsource/inter/latin-500.css';
import '@fontsource/inter/latin-600.css';
import './suit.css';
import '../pageHeader.css';
import { DECK } from '../correspondences';
import { Atmosphere, MATTER } from './atmosphere';
import { card as cardSize } from './scenes';
import { DOORS } from './doors';
import { wholeArt } from './doorArt';
import { DoorLife } from './doorLife';
import { SUIT_TEXT, slugsOf, type Beat } from './suitText';
import { loadProgress } from '../progress';
import { learnOf, stageOf } from '../learn/state';
import { UNITS, SAY_ALL, nextLesson } from '../learn/course';

const $ = <T extends HTMLElement = HTMLElement>(s: string) => document.querySelector<T>(s)!;
const root = document.documentElement, main = $('.suit'), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const atmo = new Atmosphere($<HTMLCanvasElement>('.atmo')), titles = new Map(DECK.map((c) => [c.slug, c.title]));
const deck = (id: string, slug: string) => `deck.html?g=${id}#${slug}`;
let life: DoorLife | null = null, seen = true;

/** How many of these cards the Path has introduced and turned to gold, and the one step that comes next. */
function progressHtml(id: string, all: string[]): string {
  const l = learnOf(loadProgress()), met = all.filter((s) => l.cards[s]).length, gold = all.filter((s) => stageOf(l.cards[s]) === 'gold').length;
  const units = UNITS.filter((u) => SUIT_TEXT[id].units.includes(u.id)), rest = units.flatMap((u) => u.lessons).filter((x) => !l.done[x.id]), n = nextLesson(l.done), here = !!n && rest.includes(n);
  const [line, go, href] = !rest.length ? ['You have finished this part of the Path.', 'Practise the cards', 'learn.html#practice']
    : here ? [`Next lesson: ${n!.title}.`, l.xp ? 'Go on learning' : 'Start learning', `learn.html#l=${n!.id}`]
    : [`On the Path, ${units.length > 1 ? 'these cards begin' : 'this suit is taught'} in Unit ${UNITS.indexOf(units[0]) + 1}. ${n ? `You are in Unit ${UNITS.findIndex((u) => u.lessons.includes(n)) + 1}.` : ''}`, 'Go to the Path', 'learn.html'];
  return `<section class="prog" aria-label="Your progress"><span class="ring" style="--k:${(met / all.length).toFixed(3)}" aria-hidden="true"><b>${met}</b></span>
    <div><h2>${met ? `${met} of ${all.length} cards met` : 'None of its cards met yet'}</h2><p>${gold ? `${gold} turned to gold. ` : ''}${line}</p></div><a class="btn ghost" href="${href}">${go}</a></section>`;
}
function beatHtml(id: string, b: Beat, i: number): string {
  const l = learnOf(loadProgress()).cards;
  return `<li class="beat"><div class="b-txt"><i class="lbl">${id === 'major' ? `Act ${['one', 'two', 'three'][i]}` : b.from > 10 ? 'The court' : `${b.from === 1 ? 'Ace' : b.from} to ${b.to}`}</i><h3>${b.title}</h3><p>${b.text}</p></div>
    <div class="b-cards n${b.to - b.from + 1}">${slugsOf(id, b.from, b.to).map((s) => `<a class="${stageOf(l[s])}" href="${deck(id, s)}"><img src="tarot/${s}.webp" alt="" width="264" height="464" loading="lazy" decoding="async" draggable="false"><b>${titles.get(s)}</b><small>${SAY_ALL[s]}</small></a>`).join('')}</div></li>`;
}
function render() {
  const d = DOORS.find((x) => x.id === location.hash.slice(1)) ?? DOORS[0], t = SUIT_TEXT[d.id], all = t.beats.flatMap((b) => slugsOf(d.id, b.from, b.to)), at = DOORS.indexOf(d);
  const [, body, light] = MATTER[d.sig.element], next = DOORS[(at + 1) % DOORS.length];
  root.style.setProperty('--el', d.sig.planet ?? body); root.style.setProperty('--el2', d.sig.planet ? '226,212,255' : light);
  document.title = `${d.name} · Lumerian`;
  $('.others').innerHTML = DOORS.map((x) => `<a class="lbl" href="#${x.id}"${x === d ? ' aria-current="page"' : ''}>${x.id === 'major' ? 'Majors' : x.name}</a>`).join('');
  main.innerHTML = `<section class="hero"><div class="art">${wholeArt(d.id)}</div>
    <div class="h-txt"><p class="lbl el">${d.kicker}</p><h1>${d.name}</h1><p class="line">${d.line}</p><p class="mean">${t.meaning}</p>
      <div class="acts"><a class="btn" href="${deck(d.id, all[0])}">Begin with ${d.id === 'major' ? 'The Fool' : 'the Ace'}</a><a class="lbl quiet" href="#story" data-to="story">The story</a></div></div></section>
    <dl class="facts">${t.facts.map(([k, v]) => `<div><dt class="lbl">${k}</dt><dd>${v}</dd></div>`).join('')}</dl>
    ${progressHtml(d.id, all)}
    <section class="story" id="s-story" tabindex="-1"><header><p class="lbl el">The story</p><h2>${t.story}</h2></header><ol>${t.beats.map((b, i) => beatHtml(d.id, b, i)).join('')}</ol></section>
    <footer class="foot"><a class="btn" href="${deck(d.id, all[0])}">Open the cards</a><a class="btn ghost" href="#${next.id}">Next: ${next.name}</a><a class="lbl quiet" href="./#p=tarot&g=${d.id === 'major' ? 'majors' : d.id}">${d.name} in the guide</a></footer>`;
  life = new DoorLife(d.id, $('.art'), atmo.lite); if (still) life.draw(2);
  // the light pools behind the drawing
  const r = $('.art').getBoundingClientRect(); atmo.cx = (r.left + r.width / 2) / innerWidth; atmo.cy = Math.min(0.6, (r.top + scrollY + r.height / 2) / innerHeight); cardSize.w = r.height * 0.5; cardSize.h = r.height * 0.88;
  atmo.set(d.sig); aim();
  main.classList.remove('in'); void main.offsetWidth; main.classList.add('in');
}
/** Scrolling down into the words quietens the weather. */
function aim() { atmo.hush = Math.min(0.85, scrollY / (innerHeight * 0.7)); seen = scrollY < innerHeight; atmo.nudge(); }
addEventListener('scroll', aim, { passive: true });
// a drawing that cannot be loaded in its large size, as when offline, shows its small one
main.addEventListener('error', (e) => { const im = e.target as HTMLImageElement; if (im.dataset?.low) { im.src = im.dataset.low; delete im.dataset.low; } }, true);
main.addEventListener('click', (e) => { const a = (e.target as HTMLElement).closest('[data-to]'); if (!a) return; e.preventDefault(); const to = $('#s-story'); to.scrollIntoView({ behavior: still ? 'auto' : 'smooth' }); to.focus({ preventScroll: true }); });
addEventListener('hashchange', () => { scrollTo(0, 0); render(); });
// back from a lesson with the back button, the count is read again
addEventListener('pageshow', (e) => { if (e.persisted) { const y = scrollY; render(); scrollTo(0, y); } });
render();
if (!still) { let last = 0; const step = (ms: number) => { requestAnimationFrame(step); if (!seen || (atmo.lite && ms - last < 30)) return; last = ms; life?.draw(ms / 1000); }; requestAnimationFrame(step); }
