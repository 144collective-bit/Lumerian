// The Path: learning the tarot a few minutes at a time. A trail of cards winds down through twelve units, each in its
// own weather; lessons are played over it (play.ts), and what they earn is kept with the rest of progress (state.ts).
import '@fontsource/cinzel/latin-400.css';
import '@fontsource/cinzel/latin-500.css';
import '@fontsource/cinzel/latin-600.css';
import '@fontsource/inter/latin-400.css';
import '@fontsource/inter/latin-500.css';
import '@fontsource/inter/latin-600.css';
import './learn.css';
import { DECK } from '../correspondences';
import { cardInfo } from '../cards';
import { Atmosphere, MATTER } from '../deck/atmosphere';
import { card as cardSize } from '../deck/scenes';
import { entry } from '../deck/signature';
import { loadProgress, save, dayKey, streak } from '../progress';
import { cardOfDay } from '../cardOfDay';
import { UNITS, LESSONS, LORE, READINGS, FORTY, COURT, lessonById, unitOf, nextLesson, isOpen, canJump, type Lesson, type Unit } from './course';
import { buildLesson, buildPractice, buildCrossed, buildDay, needPractice } from './make';
import { SUIT_UNITS, crossing, keepCourse, learnOf, openDay, finish, pathXp, levelInfo, levelOf, rankOf, RANKS, levelAt, UNIT_ENDS, unitXp, questById, stageOf, fading, isDue, QUEST_XP, ALL_QUESTS_XP, JUMP_PASS, type LearnState, type Result, type Reward } from './state';
import { SIDE, sideById, sideOpen, buildSide, WHEELS, type Side } from './side';
import { WAYS } from './turned';
import { own } from './own';
import { finaleHtml } from './finale';
import { unitArt, wakeArt, unitMedal, unitHue, lessonHue } from './unitArt';
import './path.css';
import './lesson.css';
import './pages.css';
import './rich.css';
import { mid, spray } from './fx';
import { PLACES } from './table';
import { play, esc, title, cardImg } from './play';
import { badgeItem } from '../badges/medal';
import { strikes, wireBadges } from '../badges/show';
import { sfx, isQuiet, setQuiet } from './sfx';

const $ = <T extends HTMLElement = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector<T>(s)!;
const root = document.documentElement, view = $('.view'), table = $('.play'), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const atmo = new Atmosphere($<HTMLCanvasElement>('.atmo'));
keepCourse('tarot');
const today = () => dayKey(new Date());
const read = (): LearnState => openDay(learnOf(loadProgress()), today());
const metCount = (l: LearnState) => Object.keys(l.cards).length;

// ---------- the weather ----------
let sky = '';
function weather(slug: string, from: HTMLElement | null, instant = false) {
  if (slug === sky) return;
  const e = entry(slug), [, body, light] = MATTER[e.element], r = from?.getBoundingClientRect();
  atmo.cx = r && r.width ? (r.left + r.width / 2) / innerWidth : 0.5; atmo.cy = r && r.height ? Math.min(0.7, (r.top + r.height / 2) / innerHeight) : 0.4;
  cardSize.w = Math.min(300, innerWidth * 0.55); cardSize.h = cardSize.w * 1.7576;
  root.style.setProperty('--el', body); root.style.setProperty('--el2', light);
  atmo.set(e.sig, instant || !sky); sky = slug;
}

// ---------- the head and the tabs ----------
type Tab = 'path' | 'practice' | 'deck' | 'rewards';
const TABS: Tab[] = ['path', 'practice', 'deck', 'rewards'];
let tab: Tab = 'path', shown = false, stopPlay: (() => void) | null = null;
function head(l: LearnState) {
  const v = levelInfo(l.xp, pathXp(l)), s = streak(today(), loadProgress());
  $('.rank').innerHTML = `<span class="ring" style="--k:${v.share.toFixed(3)}"><b>${v.level}</b></span><span class="r-txt"><b>${v.rank}</b><small>${v.into} / ${v.need} XP</small></span>`;
  $('.rank').setAttribute('aria-label', `Level ${v.level}, ${v.rank}: ${v.into} of ${v.need} XP to the next level`);
  const f = $('.flame'); f.classList.toggle('lit', s.today); f.innerHTML = `${FLAME}<b>${s.count}</b>`; f.setAttribute('aria-label', `${s.count} day streak${s.today ? ', practised today' : ''}`); f.title = s.today ? 'Practised today' : 'Finish a round today to keep your streak';
  $('.quiet-b').setAttribute('aria-pressed', String(!isQuiet())); $('.quiet-b').innerHTML = isQuiet() ? BELL_OFF : BELL;
  const due = Object.values(l.cards).filter((c) => isDue(c, today())).length;
  document.querySelectorAll<HTMLElement>('.tabs a').forEach((a) => { const on = a.dataset.tab === tab; if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); if (a.dataset.tab === 'practice') a.classList.toggle('dot', due > 0 && !l.day.practice); });
}
const FLAME = '<svg viewBox="0 0 20 24" aria-hidden="true"><path d="M10 1c1 4 6 6.500 6 13a6 6 0 0 1-12 0c0-3 1.500-4.500 2.500-6.500C7.500 9 8 10 8.500 11 10 8.500 10.500 5 10 1z"/></svg>';
const BELL = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.500v5h3.500L12 19V5L7.500 9.500zM15.500 9a4 4 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11"/></svg>';
const BELL_OFF = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.500v5h3.500L12 19V5L7.500 9.500zM16 9.500l5 5M21 9.500l-5 5"/></svg>';
const TICK = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8.500l3.200 3L13 4.500"/></svg>';

// ---------- the trail ----------
// Cards zigzag down the page with their names beside them, on the open side, so the line never crosses a word.
const roomy = matchMedia('(min-width: 1000px)');
const shape = () => (roomy.matches ? { W: 520, card: 124, step: 240, off: [-92, 92] } : { W: 346, card: 96, step: 188, off: [-70, 70] });
interface Spot { x: number; y: number }
const spots = (n: number): Spot[] => { const { W, card, step, off } = shape(); return Array.from({ length: n }, (_, i) => ({ x: W / 2 + off[i % off.length], y: 24 + card * 0.88 + i * step })); };
const trail = (a: Spot[]) => a.map((p, i) => { const q = a[i - 1], h = q && (p.y - q.y) * 0.5; return q ? `C${q.x} ${q.y + h} ${p.x} ${p.y - h} ${p.x} ${p.y}` : `M${p.x} ${p.y}`; }).join(' ');
/** How long a speed round lasts: sixteen candles need more time than ten coins. */
const secsOf = (x?: Lesson) => (x?.feed === 'hall' ? 60 : 45);
/** A lesson of the Path, or one of its gold side quests. */
const anyLesson = (id: string): Lesson | undefined => lessonById(id) ?? sideById(id);
const canOpen = (id: string, l: LearnState) => (sideById(id) ? sideOpen(l.done) : isOpen(id, l.done));
function lessonLine(x: Lesson, l: LearnState): string {
  const d = l.done[x.id];
  if (x.kind === 'own') return d?.n ? 'Read in your own words' : 'A real reading, for you';
  if (d?.n) return d.best >= 1 ? 'Without a mistake' : `Best ${Math.round(d.best * 100)}%`;
  if (d) return 'Passed over';
  return x.kind === 'boss' ? 'The last reading' : x.kind === 'speed' ? `${secsOf(x)} seconds` : x.meet ? (x.meet.length > 1 ? `${x.meet.length} new cards` : 'One new card') : 'About 3 minutes';
}
/** How far each unit's drawing was coloured when last drawn, so that a finished lesson can be seen to raise it. */
const stood = new Map<string, number>();
const CHEV = '<svg class="uf-c" viewBox="0 0 16 16" aria-hidden="true"><path d="M4 6l4 4 4-4"/></svg>';
/** The units opened by hand, which stay open when the page is drawn again. */
const opened = new Set<string>();
/** The lessons of a unit: whole cards down a winding gold line, which is dotted where it has not been walked. */
function trailHtml(u: Unit, l: LearnState, next: Lesson | null): string {
  const n = u.lessons.length, { W, card, step } = shape(), at = spots(n), H = 24 + card * 1.76 + (n - 1) * step + 22;
  // the line runs to the first lesson not yet done
  const gap = u.lessons.findIndex((x) => !l.done[x.id]), far = gap < 0 ? n : gap + 1;
  const stops = u.lessons.map((x, k) => {
    const p = at[k], d = l.done[x.id], open = isOpen(x.id, l.done), here = next?.id === x.id;
    return `<button class="stop ${d ? 'done' : open ? 'open' : 'shut'} ${x.kind} ${p.x < W / 2 ? 'left' : 'right'}${here ? ' here' : ''}${d && d.best >= 1 ? ' gilt' : ''}" data-lesson="${x.id}" style="top:${p.y}px;--x:${(p.x / W) * 100}%;--cw:${card}px" aria-label="${esc(x.title)}${d ? ', finished' : open ? ', open' : ', locked'}">
      <span class="s-card">${here ? cardImg(x.face, true) : cardImg(x.face).replace('<img', '<img loading="lazy"')}${d ? `<em>${TICK}</em>` : ''}</span><span class="s-txt"><b>${esc(x.title)}</b><small>${open ? lessonLine(x, l) : 'Locked'}</small>${here ? '<i class="s-go lbl">Start</i>' : ''}</span></button>`;
  }).join('');
  return `<div class="trail" style="max-width:${W}px;height:${H}px"><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true"><path class="t0" d="${trail(at)}"/>${far > 1 ? `<path class="t1" d="${trail(at.slice(0, far))}"/><path class="t2" d="${trail(at.slice(0, far))}" pathLength="100"/>` : ''}</svg>${stops}</div>`;
}
/** Three of the cards a unit is about, held in a small fan: in colour once its lesson is open, in shade before. */
function unitCards(u: Unit, l: LearnState): string {
  const faces = [...new Set(u.lessons.map((x) => x.face))], pick = [0, Math.floor(faces.length / 2), faces.length - 1].map((i) => faces[i]);
  return `<span class="uf-f${isOpen(u.lessons[0].id, l.done) ? '' : ' shade'}" aria-hidden="true">${[...new Set(pick)].map((s, i, a) => `<span style="--k:${i - (a.length - 1) / 2}">${cardImg(s).replace('<img', '<img loading="lazy"')}</span>`).join('')}</span>`;
}
/** A unit of the Path. The one being learned stands open under its drawing; the rest are folded to a line each, and open when pressed. */
function unitHtml(u: Unit, i: number, l: LearnState): string {
  const n = u.lessons.length, done = u.lessons.filter((x) => l.done[x.id]).length, next = nextLesson(l.done), whole = done === n, here = !!next && unitOf(next.id) === u, clean = whole && u.lessons.every((x) => l.done[x.id].best >= 1), [, body, light] = MATTER[entry(u.sky).element], [hue, bright] = unitHue(u.id);
  const look = `data-sky="${u.sky}" style="--el:${body};--el2:${light};--uc:${hue};--ub:${bright}"`;
  const pay = `<span class="u-pay${whole ? ' got' : ''}">${whole ? `${TICK}${l.units.includes(u.lessons[n - 1].id) ? `${unitXp(i + 1)} XP earned` : `${unitXp(i + 1)} XP on its way`}` : `Finish it for +${unitXp(i + 1)} XP`}</span>${canJump(u, l.done) ? `<button class="jump" data-jump="${u.id}">I know this already</button>` : ''}`;
  // the side quests stand in the open while they are there to be done, and are put away with Unit 4 before and after
  const side = u.id === 'u4' ? sideHtml(l) : '', out = side && !here && sideOpen(l.done) && SIDE.some((q) => !l.done[q.id]);
  if (here) return `<section class="unit now" ${look}><header class="u-head"><span class="u-art">${unitArt(u.id, done / n, false, stood.get(u.id) ?? done / n)}</span><span class="lbl">Unit ${i + 1} · ${done} of ${n}</span><h2>${esc(u.name)}</h2><p>${esc(u.line)}</p>${pay}</header>${trailHtml(u, l, next)}${side}</section>`;
  const how = whole ? `${TICK}<i>${clean ? 'Perfect' : 'Finished'}</i>` : `<i>${done ? `${done} of ${n}` : `${n} lessons`}</i>`;
  return `<details class="u-fold${whole ? ' whole' : ''}" data-unit="${u.id}" ${look}${opened.has(u.id) ? ' open' : ''}><summary><span class="uf-a">${unitMedal(u.id)}</span><span class="uf-t"><small>Unit ${i + 1} · <span class="uf-n">${how}</span></small><b role="heading" aria-level="2">${esc(u.name)}</b></span>${unitCards(u, l)}<span class="uf-p" aria-hidden="true">${u.lessons.map((x) => `<i${l.done[x.id] ? ' class="on"' : ''}></i>`).join('')}</span><span class="uf-x">${whole ? '' : '+'}${unitXp(i + 1)} XP</span>${CHEV}</summary><div class="uf-in"><p>${esc(u.line)}</p>${pay}${trailHtml(u, l, next)}${out ? '' : side}</div></details>${out ? side : ''}`;
}
/** The gold side quests, branching off after the whole Major Arcana. */
function sideHtml(l: LearnState): string {
  const open = sideOpen(l.done);
  const one = (q: Side) => { const d = l.done[q.id], n = WHEELS[q.wheel].length; return `<button class="g-stop ${d ? 'done' : open ? 'open' : 'shut'}" data-lesson="${q.id}" aria-label="${esc(q.title)}${d ? ', finished' : open ? ', open' : ', locked'}"><span class="g-orb"><svg viewBox="0 0 80 80" aria-hidden="true"><circle cx="40" cy="40" r="37"/><circle cx="40" cy="40" r="27"/>${Array.from({ length: n }, (_, i) => `<path d="M40 3V13" transform="rotate(${(360 / n) * (i + 0.5)} 40 40)"/>`).join('')}<path class="g-star" d="M40 21L43.500 36.500L59 40L43.500 43.500L40 59L36.500 43.500L21 40L36.500 36.500Z"/></svg>${d ? `<em>${TICK}</em>` : ''}</span><b>${esc(q.title)}</b><small>${d ? lessonLine(q, l) : q.line}</small></button>`; };
  return `<div class="g-side"><p class="lbl">Gold side quests</p><div class="g-row">${SIDE.map(one).join('')}</div><p class="g-note">${open ? 'Extra, for the curious. The Path goes on without them.' : 'They open after The grand reading.'}</p></div>`;
}
function questsHtml(l: LearnState): string {
  return l.day.q.map((id) => { const q = questById(id), at = Math.min(q.goal, q.of(l.day)), on = l.day.paid.includes(id); return `<li class="${on ? 'on' : ''}"><span class="q-ring" style="--k:${on ? 1 : at / q.goal}">${on ? TICK : ''}</span><span class="q-txt"><b>${q.name}</b><small>${on ? 'Done' : `${at} of ${q.goal}`}</small></span><i class="lbl">+${QUEST_XP}</i></li>`; }).join('');
}
/** The cards that stand for a lesson: those it teaches, or a few of what it goes over. */
const cardsOf = (x: Lesson): string[] => x.meet ?? (x.again?.length ? x.again.slice(-3) : x.steps ? [...new Set(x.steps.flatMap((s) => (s.t === 'teach' ? s.art : [])))].slice(0, 3) : [x.face]);
const fan = (slugs: string[], hd = false) => `<span class="fan f${slugs.length}">${slugs.map((s, i) => `<span style="--k:${i - (slugs.length - 1) / 2}">${cardImg(s, hd)}</span>`).join('')}</span>`;
function contHtml(l: LearnState): string {
  const n = nextLesson(l.done);
  if (!n) return `<section class="cont">${fan(needPractice(l.cards, 3), true)}<div><p class="lbl over">The whole Path is walked</p><h2>The table is yours</h2><p>Lay your own cards whenever you like, and practise to turn them to gold.</p><button class="btn" data-start="u12-8">Lay my table</button><button class="btn ghost" data-act="practice">Practise</button><button class="lbl fin-again" data-act="finale">See the ending again</button></div></section>`;
  const u = unitOf(n.id), [, body, light] = MATTER[entry(u.sky).element];
  return `<section class="cont" style="--el:${body};--el2:${light};${wear(u.id)}"><span class="c-art">${unitArt(u.id, u.lessons.filter((x) => l.done[x.id]).length / u.lessons.length, false)}</span><div><p class="lbl over">Unit ${UNITS.indexOf(u) + 1} · lesson ${u.lessons.indexOf(n) + 1} of ${u.lessons.length}</p><h2>${esc(n.title)}</h2><p>${lessonLine(n, l)}</p><button class="btn" data-start="${n.id}">${pathXp(l) ? 'Continue' : 'Begin'}</button></div></section>`;
}
function pathHtml(l: LearnState): string {
  const cod = cardOfDay(new Date()), soon = UNITS.filter((u) => !u.lessons.length);
  return `<h1 class="sr">The Path: learn the tarot</h1><div class="path"><aside>${contHtml(l)}<div class="slim">
      <button class="cod" data-act="cod" style="${wear(partOf(cod.slug)[2])}"><span class="cod-c">${cardImg(cod.slug)}</span><span><small class="lbl">Card of the day</small><b>${esc(cod.title)}</b><i>${l.day.cod ? 'Met today' : '+10 XP'}</i></span></button>
      <a class="quests" href="#rewards" aria-label="Today’s quests: ${l.day.paid.length} of 3 done"><p class="lbl">Quests · ${l.day.paid.length} of 3</p><ul>${questsHtml(l)}</ul></a></div></aside>
    <div class="units">${UNITS.map((u, i) => (u.lessons.length ? unitHtml(u, i, l) : '')).join('')}
      ${soon.length ? `<section class="unit coming" data-sky="major-18"><header class="u-head"><span class="lbl">Being written</span><h2>Coming up</h2></header><ol>${soon.map((u) => `<li style="--c:${MATTER[entry(u.sky).element][1]}"><i>${UNITS.indexOf(u) + 1}</i><span><b>${esc(u.name)}</b><small>${esc(u.line)}</small></span></li>`).join('')}</ol></section>` : ''}</div></div>`;
}
/** Puts a panel or the table in the colour of a lesson's unit; anything else keeps the indigo. */
function tint(el: HTMLElement, lesson?: string, of = lessonHue) {
  const hue = of(lesson && lessonById(lesson) ? unitOf(lesson).id : '');
  el.style.setProperty('--uc', hue[0]); el.style.setProperty('--ub', hue[1]);
}
/** What a stop holds, before it is opened. */
function lessonSheet(x: Lesson, l: LearnState) {
  const side = sideById(x.id), open = canOpen(x.id, l), d = l.done[x.id], before = side ? lessonById('u4-9')! : LESSONS[LESSONS.indexOf(x) - 1], u = unitOf(side ? 'u4-9' : x.id);
  const about = side ? side.about : x.kind === 'own' ? 'A real shuffle, ten cards, and your own words. Nobody marks it. You can save it to your journal, and come back to lay another whenever you like.' : x.mix === 'table' ? (x.kind === 'boss' ? 'Someone at a turning point, a Celtic Cross of ten cards, and one honest answer.' : x.seats!.length ? `Learn ${x.seats!.length === 2 ? 'two' : 'four'} places of the Celtic Cross: ${x.seats!.map((k) => PLACES[k].name.toLowerCase()).join(', ')}. Then lay the cards in them.` : 'Lay the whole Celtic Cross, first by the names of the places, then by the questions they answer.') : x.mix === 'talks' ? 'Some places are best read together. Learn which cards to compare, and what they say to each other.' : x.kind === 'boss' ? (x.mix === 'spread' ? `A real question, ${READINGS[x.id].sets[0].turned ? 'five cards with some of them upside down' : READINGS[x.id].places.length > 3 ? `five cards from ${x.again === FORTY ? 'all four suits' : x.again === COURT ? 'the court' : 'the whole Major Arcana'}` : 'three cards'}, and one story to join them.` : 'Everything in this unit, shuffled together.') : x.feed === 'tide' ? 'A great cup stands under the cards. Fill it to the brim with right answers before 45 seconds are up.' : x.feed === 'hall' ? 'A dark throne room lies under the cards. Light its sixteen candles with right answers before 60 seconds are up.' : x.feed === 'garden' ? 'A vine climbs under the cards. Ripen ten gold coins on it with right answers before 45 seconds are up.' : x.feed ? 'A flame burns under the cards. Feed it with right answers, and keep it alight for 45 seconds.' : x.turned ? 'Each card lands upright or reversed. Say what it carries, as fast as you can. A slip costs two seconds.' : x.kind === 'speed' ? 'As many as you can before the time runs out. A slip costs two seconds.' : x.meet ? `Meet ${x.meet.map(title).join(' and ')}: ${x.meet.length > 1 ? 'their pictures, symbols and meanings' : 'its picture, its symbols and its meaning'}.` : x.mix === 'look' ? (x.again!.length > 4 ? `Go back over the first six ${unitOf(x.id).name}, find what you missed, and lay them along their road.` : 'Go back over the last four cards and find what you missed.') : x.mix === 'myths' ? 'Death, The Devil and The Tower: what people say about them, and what is true.' : x.mix === 'ways' ? (x.way ? `${WAYS.find((w) => w.id === x.way)!.text}` : 'All four ways at once: blocked, too much, turned inward or fading.') : x.mix === 'who' ? 'Someone is described to you, a line at a time. Name them as early as you can.' : x.mix === 'pattern' ? 'Ten numbers, four elements, and a pair of dials. Build the card you are asked for.' : x.mix === 'order' ? (x.again!.some((s) => s > 'major-07') ? 'Lay the journey out in its order, and finish the tales along the way.' : 'Lay the Fool’s journey out in its order.') : x.steps!.find((s) => s.t === 'teach')!.text;
  tint($('.sheet'), x.id, unitHue);
  $('.sheet').innerHTML = `<div class="sh-in les" role="dialog" aria-modal="true" aria-label="${esc(x.title)}">${CLOSE}${open ? fan(side ? side.intro.art : cardsOf(x), true) : '<span class="fan f1"><span class="mini unmet"></span></span>'}
    <div><p class="lbl over">${side ? 'Gold side quest' : `Unit ${UNITS.indexOf(u) + 1} · ${u.lessons.indexOf(x) + 1} of ${u.lessons.length}`}</p><h2>${esc(x.title)}</h2><p class="teach">${open ? esc(about) : `Finish “${esc(before.title)}” first, and ${side ? 'the gold side quests open' : 'this one opens'}.`}</p>
    ${d?.n ? `<p class="keys-l">${lessonLine(x, l)} · played ${d.n === 1 ? 'once' : `${d.n} times`}</p>` : ''}${open && UNIT_ENDS.includes(x.id) && !d ? `<p class="keys-l">Finishing the unit: +${unitXp(UNIT_ENDS.indexOf(x.id) + 1)} XP</p>` : ''}${open ? `<button class="btn" data-start="${x.id}">${d?.n ? 'Play again' : 'Start'}</button>` : ''}</div></div>`;
  $('.sheet').hidden = false; ($('.sheet').querySelector<HTMLElement>('[data-start]') ?? $('[data-close]')).focus();
}
const CLOSE = '<button class="pl-x" data-close aria-label="Close"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 4l12 12M16 4L4 16"/></svg></button>';

// ---------- the other tabs ----------
function practiceHtml(l: LearnState): string {
  const t = today(), met = Object.entries(l.cards), due = met.filter(([, c]) => isDue(c, t)), dim = met.filter(([, c]) => fading(c, t));
  if (met.length < 2) return `<section class="pane prac"><div class="p-main"><h1>Practice</h1><div class="fan-row" aria-hidden="true">${GROUPS.map(([, , unit], i) => `<span style="${wear(unit)};--k:${i - 2}"><i class="p-back"></i></span>`).join('')}</div><p class="teach">Meet a few cards on the Path first. They will wait for you here, and fade a little when it is time to see them again.</p><a class="btn" href="#path">To the Path</a></div></section>`;
  const list = needPractice(l.cards);
  return `<section class="pane prac"><div class="p-main"><p class="lbl over">${dim.length ? `${dim.length} fading` : due.length ? `${due.length} ready` : 'All bright'}</p><h1>Practice</h1>
    <div class="fan-row">${list.slice(0, 5).map((s, i, a) => `<span class="${fading(l.cards[s], t) ? 'dim' : ''}" style="${wear(partOf(s)[2])};--k:${i - (a.length - 1) / 2}">${cardImg(s)}</span>`).join('')}</div>
    <p class="teach">${due.length ? 'A short round with the cards that need you most. Each one you remember grows brighter, and stays bright longer.' : 'Nothing is fading today. Another round will not raise your cards, but it keeps your hand in and your streak alive.'}</p>
    <button class="btn" data-act="practice">Practise</button></div>
    ${crossedHtml(l)}
    ${l.done['u2-6'] ? `<div class="p-more hands"><span class="p-best"><b>${l.top.speed}</b><small>best</small></span><div><h2>Quick hands</h2><p class="teach">As many as you can in ${secsOf()} seconds.</p><button class="btn ghost" data-act="speed">Start the clock</button></div></div>` : ''}</section>`;
}
/** The way into the crossed round, or what is still needed before it opens. */
function crossedHtml(l: LearnState): string {
  const x = crossing(l);
  if (!x.suits) return '';
  const line = x.open ? 'The same number in Fire, Water, Air and Earth, and cards that look alike. Twelve questions.' : x.suits < 4 ? `Opens when you finish all four suits. ${x.suits} of 4 so far.` : `Opens when you have met every numbered card. ${x.met} of 40 so far.`;
  return `<div class="p-more four${x.open ? '' : ' shut'}"><span class="p-suits" aria-hidden="true">${GROUPS.slice(1).map(([, , unit], i) => { const whole = !!l.done[SUIT_UNITS[i]]; return `<span class="uf-a${whole ? ' lit' : ''}" style="${wear(unit)}">${unitMedal(unit)}</span>`; }).join('')}</span>
    <div><h2>Four suits, crossed</h2><p class="teach">${line}</p>${x.open ? '<button class="btn ghost" data-act="crossed">Cross the suits</button>' : ''}</div></div>`;
}
/** The parts of the deck: name, how its cards are called, and the unit whose colour and drawing it wears. */
const GROUPS: [string, string, string][] = [['Major Arcana', 'major', 'u2'], ['Wands', 'wands', 'u6'], ['Cups', 'cups', 'u7'], ['Swords', 'swords', 'u8'], ['Pentacles', 'pentacles', 'u9']];
const partOf = (slug: string) => GROUPS.find(([, id]) => slug.startsWith(id + '-'))!;
const wear = (unit: string) => { const [a, b] = unitHue(unit); return `--uc:${a};--ub:${b}`; };
const STAGE_WORD = { unmet: 'Not met yet', met: 'Met', colour: 'In colour', gold: 'Gold' };
function deckHtml(l: LearnState): string {
  const t = today(), all = DECK.map((c) => stageOf(l.cards[c.slug])), n = (s: string) => all.filter((x) => x === s).length;
  return `<section class="pane wide"><h1>Your deck</h1><p class="teach">Every card starts face down. Meet it, bring it into colour, and in time turn it to gold.</p>
    <dl class="tally"><div><dt class="lbl">Met</dt><dd>${78 - n('unmet')}<small> / 78</small></dd></div><div><dt class="lbl">In colour</dt><dd>${n('colour') + n('gold')}</dd></div><div><dt class="lbl">Gold</dt><dd>${n('gold')}</dd></div></dl>
    ${GROUPS.map(([name, id, unit]) => {
      const cards = DECK.filter((c) => c.slug.startsWith(id + '-')), met = cards.filter((c) => l.cards[c.slug]).length;
      return `<section class="d-part" style="${wear(unit)}"><header><span class="uf-a">${unitMedal(unit)}</span><div><h2>${name}</h2><p>${met === cards.length ? `All ${met} met` : `${met} of ${cards.length} met`}</p><span class="d-bar"><i style="transform:scaleX(${(met / cards.length).toFixed(3)})"></i></span></div></header>
        <div class="grid">${cards.map((c) => { const st = stageOf(l.cards[c.slug]); return `<button class="mini ${st}${fading(l.cards[c.slug], t) ? ' dim' : ''}" data-card="${c.slug}" aria-label="${st === 'unmet' ? 'A card you have not met' : `${esc(c.title)}: ${STAGE_WORD[st]}`}">${st === 'unmet' ? '' : cardImg(c.slug).replace('<img', '<img loading="lazy"')}</button>`; }).join('')}</div></section>`; }).join('')}</section>`;
}
function cardSheet(slug: string, l: LearnState) {
  const c = l.cards[slug], s = stageOf(c), i = cardInfo(slug), box = $('.sheet');
  const wait = c && c.d > today() ? Math.round((Date.parse(c.d) - Date.parse(today())) / 864e5) : 0;
  box.style.cssText = wear(partOf(slug)[2]);
  box.innerHTML = `<div class="sh-in one" role="dialog" aria-modal="true" aria-label="${s === 'unmet' ? 'A card you have not met' : esc(i.card.title)}"><button class="pl-x" data-close aria-label="Close"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 4l12 12M16 4L4 16"/></svg></button><span class="mini ${s}">${s === 'unmet' ? '' : cardImg(slug, true)}</span>
    <div><p class="lbl over">${STAGE_WORD[s]}</p><h2>${s === 'unmet' ? 'Still face down' : esc(i.card.title)}</h2>
    ${s === 'unmet' ? '<p class="teach">Keep walking. You will meet this one on the Path, or as a card of the day.</p>' : `<p class="keys-l">${esc(i.upright)}</p><p class="teach">${esc(LORE[slug]?.line ?? '')}</p><p class="pips" aria-label="${c!.b} of 5">${[1, 2, 3, 4, 5].map((n) => `<i class="${n <= c!.b ? 'on' : ''}"></i>`).join('')}<small>${s === 'gold' && wait ? `Gold, for ${wait} more days` : wait ? `Next in ${wait} day${wait > 1 ? 's' : ''}` : 'Ready to practise'}</small></p><a class="btn ghost" href="deck.html#${slug}">See it in its weather</a>`}</div></div>`;
  box.hidden = false; $('[data-close]', box).focus();
}
async function rewardsHtml(l: LearnState): Promise<string> {
  const { allBadges } = await import('../achievements'), own = pathXp(l), mine = levelOf(own), v = levelInfo(l.xp, own), badges = allBadges(loadProgress()).filter((x) => x.b.id.startsWith('path-'));
  return `<section class="pane wide"><div class="rw-top"><span class="rw-ring" style="--k:${v.share.toFixed(3)}" aria-hidden="true"><b>${v.level}</b></span><p class="lbl over">Level ${v.level}</p><h1>${v.rank}</h1><p class="teach">${rankOf(mine)[2]}</p>
    <div class="xpbar"><i style="transform:scaleX(${v.share.toFixed(3)})"></i></div><p class="lbl xpt">${v.need - v.into} XP to level ${v.level + 1}</p></div>
    <h2 class="g-name">Your ranks</h2><ol class="ranks">${RANKS.map(([n, name]) => `<li class="${mine >= n ? 'on' : ''}"><i></i><b>${name}</b><small>${n === 1 ? 'Start' : own === l.xp ? `Level ${n} · ${levelAt(n).toLocaleString('en')} XP` : `${levelAt(n).toLocaleString('en')} XP on the Path`}</small></li>`).join('')}</ol>
    <h2 class="g-name">Today’s quests</h2><div class="quests in-pane"><ul>${questsHtml(l)}</ul><p class="lbl all3">${l.day.paid.length === 3 ? 'All three done' : `All three: +${ALL_QUESTS_XP} more`}</p></div>
    <a class="btn ghost" href="profile.html">Your profile and stats</a><h2 class="g-name">Badges · ${badges.filter((x) => x.on).length} of ${badges.length}</h2><ul class="bdgs">${badges.map(({ b, on, at }, i) => badgeItem(b, { on: !!on, hide: !!b.secret && !on, at, date: on }, i)).join('')}</ul></section>`;
}

// ---------- drawing ----------
let watch: IntersectionObserver | null = null, drawn = 0, sleep = () => {};
async function draw(keep = false, back = false) {
  const my = ++drawn, l = read(); head(l); document.body.dataset.tab = tab;
  const html = tab === 'path' ? pathHtml(l) : tab === 'practice' ? practiceHtml(l) : tab === 'deck' ? deckHtml(l) : await rewardsHtml(l);
  if (my !== drawn) return;
  watch?.disconnect(); sleep(); view.innerHTML = html; atmo.hush = 1;
  view.classList.remove('in'); void view.offsetWidth; view.classList.add('in');
  if (tab === 'path') {
    // each unit's weather takes the page as it reaches the middle
    watch = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting && table.hidden) weather((e.target as HTMLElement).dataset.sky!, null); }, { rootMargin: '-48% 0px -48% 0px' });
    view.querySelectorAll('.unit, .u-fold[open]').forEach((u) => watch!.observe(u));
    sleep = wakeArt(view, still, () => !table.hidden); for (const u of UNITS) stood.set(u.id, u.lessons.filter((x) => l.done[x.id]).length / u.lessons.length);
    // back from a lesson, the page shows how far the trail has come; otherwise it opens on what is next
    if (!keep) { const here = view.querySelector('.stop.here'); if (back && here) here.scrollIntoView({ block: 'center' }); else scrollTo(0, 0); }
    if (!sky) { const n = nextLesson(l.done); weather(n ? unitOf(n.id).sky : UNITS[0].sky, null, true); }
  } else { if (!keep) scrollTo(0, 0); if (!sky) weather('major-17', null, true); }
}

// ---------- playing ----------
function openTable(o: { id: string | null; kind: Result['kind']; lesson?: Lesson; jump?: string[]; slugs?: string[]; round?: Result['round'] }) {
  table.hidden = false; document.body.classList.add('playing'); atmo.hush = 0.6; void import('../achievements');
  const l = read(), les = o.lesson; tint(table, les?.id);
  if (les?.kind === 'own') { weather(les.face, null); stopPlay = own({ id: les.id, host: table, weather, quit: leaveTable, done: (r, saved) => { kept = saved; void settle(r); } }); return; }
  const speed = o.kind === 'speed' ? { slugs: les?.again ?? o.slugs!, secs: secsOf(les), feed: les?.feed, turned: les?.turned } : undefined;
  const side = les && sideById(les.id);
  weather(side ? side.face : les ? unitOf(les.id).sky : o.round ? 'major-10' : o.kind === 'practice' ? 'major-18' : 'major-17', null);
  const rounds = speed ? undefined : side ? buildSide(side) : les ? buildLesson(les) : o.kind === 'cod' ? buildDay(cardOfDay(new Date()).slug) : o.round ? buildCrossed(needPractice(l.cards, 78)) : buildPractice(needPractice(l.cards));
  stopPlay = play({ host: table, kind: o.kind, id: o.id, jump: o.jump, rounds, speed, weather, quit: leaveTable, done: (r) => void settle(o.round ? { ...r, round: o.round } : r) });
}
let kept = false;   // whether your own table was saved
let came = false;   // the lesson was opened from this page, so leaving it goes back
function leaveTable() { stopPlay = null; if (came) { came = false; history.back(); } else location.hash = '#path'; }
function closeTable() { stopPlay?.(); stopPlay = null; if (table.hidden) return; table.hidden = true; table.innerHTML = ''; document.body.classList.remove('playing'); }

// ---------- what a round earned ----------
const count = (el: HTMLElement, to: number) => { if (still) { el.textContent = `+${to}`; return; } const t0 = performance.now(), go = (t: number) => { const k = Math.min(1, (t - t0) / 900); el.textContent = `+${Math.round(to * (1 - (1 - k) ** 3))}`; if (k < 1) requestAnimationFrame(go); }; requestAnimationFrame(go); };
async function settle(r: Result) {
  stopPlay = null;
  const p = loadProgress(), w: Reward = finish(p, r); save(p);
  const { checkBadges } = await import('../achievements'), got = checkBadges();
  const screens: (() => void)[] = [() => earned(r, w)];
  if (w.units.length) screens.push(() => unitDone(w));
  const sx = w.to - pathXp(learnOf(p));   // what the other course has earned, which this round did not change
  if (levelOf(w.to) > levelOf(w.from) || rankOf(levelOf(w.to - sx))[1] !== rankOf(levelOf(w.from - sx))[1]) screens.push(() => levelUp(w, sx));
  if (got.length) for (const s of strikes(got)) screens.push(() => s(table, NEXT));
  if (r.kind === 'own' && learnOf(p).done[r.id!]?.n === 1) screens.push(() => { table.innerHTML = finaleHtml(learnOf(p), 'Continue'); sky = ''; weather('major-21', null); sfx.level(); });
  // the last screen leads straight on to the next lesson, for whoever wants it
  const next = r.id && !sideById(r.id) && w.passed ? nextLesson(learnOf(p).done) : null;
  let i = 0;
  const step = () => {
    screens[i]();
    if (i === screens.length - 1) { const b = table.querySelector<HTMLElement>('.go')!; if (next) b.outerHTML = `<button class="btn go" data-next="${next.id}"><span>Next: ${esc(next.title)}</span></button><button class="btn ghost go">Back to the Path</button>`; else b.textContent = 'Back to the Path'; }
    table.querySelector<HTMLElement>('.go')!.focus({ preventScroll: true }); table.scrollTop = 0;
  };
  table.onclick = (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('.go'); if (!b) return;
    if (++i < screens.length) { step(); return; }
    table.onclick = null; sfx.tap();
    if (b.dataset.next) location.replace(`#l=${b.dataset.next}`); else leaveTable();
  };
  step();
}
const NEXT = '<button class="btn go">Continue</button>';
/** How a round with a fire, a great cup or a vine went. */
function fedLine(r: Result): string {
  const n = `${r.right} right answer${r.right === 1 ? '' : 's'}`;
  if (r.feed!.what === 'tide') return r.feed!.won ? `${n} filled the cup, and it is running over.` : `${r.right ? `You poured in ${n}. ` : ''}The lesson still counts, and you can fill it again whenever you like.`;
  if (r.feed!.what === 'hall') return r.feed!.won ? `${n} lit all sixteen candles.` : `${r.right ? `You gave ${n}. ` : ''}The lesson still counts, and you can light the hall again whenever you like.`;
  if (r.feed!.what === 'garden') return r.feed!.won ? `${n} ripened all ten coins.` : `${r.right ? `You gave the vine ${n}. ` : ''}The lesson still counts, and you can grow it again whenever you like.`;
  return r.feed!.won ? `You fed it ${n} out of ${r.of}, all the way to the end.` : `${r.right ? `You fed it ${n}. ` : ''}The lesson still counts, and you can light it again whenever you like.`;
}
function earned(r: Result, w: Reward) {
  const v = levelInfo(w.to, pathXp(read())), share = r.of ? Math.round((r.right / r.of) * 100) : 100, grew = w.cards.filter((c) => c.was !== c.now);
  const head = r.kind === 'own' ? 'The Path is walked' : !w.passed ? 'Nearly there' : r.feed ? (r.feed.what === 'tide' ? (r.feed.won ? 'Full to the brim' : 'Not quite full') : r.feed.what === 'hall' ? (r.feed.won ? 'The hall is lit' : 'Some corners are still dark') : r.feed.what === 'garden' ? (r.feed.won ? 'A golden harvest' : 'Not quite ripe') : r.feed.won ? 'Still burning' : 'The fire went out') : r.kind === 'speed' ? `${r.right} right` : r.of && r.right === r.of ? 'Without a mistake' : r.kind === 'boss' ? 'The reading is done' : share < 60 ? 'You made it through' : 'Well walked';
  const line = r.kind === 'own' ? (kept ? 'You read ten cards in your own words. They are in your journal, and with your readings.' : 'You read ten cards for yourself. Nothing was saved.') : !w.passed ? `You had ${share}% right first time. ${JUMP_PASS * 100}% opens the way ahead. Walk the lessons, or try again whenever you like.` : r.feed ? fedLine(r) : r.kind === 'speed' ? `Out of ${r.of} answered.` : `${r.right} of ${r.of} right first time.`;
  table.innerHTML = `<div class="won"><p class="lbl over">${r.id ? esc(anyLesson(r.id)!.title) : r.kind === 'cod' ? 'Card of the day' : r.kind === 'speed' ? 'Quick hands' : r.round ? 'Four suits, crossed' : 'Practice'}</p><h2>${head}</h2><p class="teach">${line}</p>
    <p class="big-xp"><b>+0</b> XP</p><ul class="parts">${w.parts.map(([n, x], i) => `<li style="--i:${i}"><span>${esc(n)}</span><b>+${x}</b></li>`).join('')}</ul>
    ${grew.length ? `<div class="grew">${grew.slice(0, 6).map((c, i) => `<figure class="${c.was === 'unmet' ? 'new' : 'up'}" style="--i:${i}"><span class="g-flip"><span class="mini ${c.now === 'gold' ? 'gold' : ''}">${cardImg(c.slug)}</span><span class="g-back"></span></span><figcaption>${esc(title(c.slug))}<small>${c.was === 'unmet' ? 'Joins your deck' : c.now === 'gold' ? 'Turned to gold' : c.now === 'colour' ? 'Now in colour' : 'Needs a little care'}</small></figcaption></figure>`).join('')}</div>${grew.length > 6 ? `<p class="teach small">and ${grew.length - 6} more</p>` : ''}` : ''}
    <div class="xpbar"><i style="transform:scaleX(${v.share.toFixed(3)})"></i></div><p class="lbl xpt">Level ${v.level} · ${v.rank}</p><button class="btn go">Continue</button></div>`;
  sfx.done(); count(table.querySelector<HTMLElement>('.big-xp b')!, w.xp);
}
/** A unit finished: its seal, what it paid, and the stair of rewards climbing towards the end of the Path. */
function unitDone(w: Reward) {
  const n = w.units[w.units.length - 1], u = UNITS[n - 1], many = w.units.length > 1, paid = w.units.reduce((a, k) => a + unitXp(k), 0), had = learnOf(loadProgress()).units, on = UNIT_ENDS.map((id) => had.includes(id)), next = on.indexOf(false), [c, c2] = lessonHue(u.id);
  table.innerHTML = `<div class="won unit-won" style="--el:${c};--el2:${c2}"><div class="uw-seal"><svg viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="95"/><circle cx="100" cy="100" r="82"/>${u.lessons.map((_, i) => `<circle class="uw-dot" style="--i:${i}" cx="100" cy="11.500" r="4.500" transform="rotate(${(360 / u.lessons.length) * i} 100 100)"/>`).join('')}${Array.from({ length: 48 }, (_, i) => `<path d="M100 5V${i % 4 ? 9 : 13}" transform="rotate(${i * 7.5 + 3.75} 100 100)"/>`).join('')}</svg><span class="uw-art">${unitArt(u.id, 1, false, 0)}</span></div>
    <p class="lbl over">${many ? `${w.units.length} units finished` : `Unit ${n} finished`}</p><h2>${many ? 'Your bonuses have arrived' : esc(u.name)}</h2><p class="big-xp"><b>+0</b> XP</p>
    <div class="uw-stair" role="img" aria-label="${on.filter(Boolean).length} of ${on.length} unit rewards earned">${on.map((x, i) => `<i class="${x ? 'on' : ''}${w.units.includes(i + 1) ? ' new' : ''}" style="--i:${i};--h:${(i + 1) / on.length}"><small>${i + 1}</small></i>`).join('')}</div>
    <p class="teach">${next < 0 ? 'Every reward on the Path is yours.' : `Next: ${esc(UNITS[next].name)}, worth ${unitXp(next + 1)} XP.`}</p><button class="btn go">Continue</button></div>`;
  const rest = wakeArt(table, still, () => false); table.querySelector('.go')!.addEventListener('click', rest);
  sky = ''; weather(u.sky, null); sfx.level(); count(table.querySelector<HTMLElement>('.big-xp b')!, paid);
  setTimeout(() => { const seal = table.querySelector('.uw-art'); if (seal) spray(table, mid(seal), 'gold', 44, 190); }, still ? 0 : 1650);
}
function levelUp(w: Reward, sx: number) {
  const v = levelInfo(w.to, w.to - sx), was = rankOf(levelOf(w.from - sx))[1], rose = was !== v.rank;
  table.innerHTML = `<div class="won level"><div class="burst" aria-hidden="true">${Array.from({ length: 16 }, (_, i) => `<i style="--i:${i}"></i>`).join('')}</div><p class="lbl over">${rose ? 'A new rank' : 'Level up'}</p><p class="lv">${v.level}</p><h2>${v.rank}</h2><p class="teach">${rose ? rankOf(levelOf(w.to - sx))[2] : `${v.need} XP to the next level.`}</p><button class="btn go">Continue</button></div>`;
  sky = ''; weather('major-19', null); sfx.level();
}

// ---------- the address: #path, #practice, #deck, #rewards, and #l=u2-1 for a lesson ----------
function route() {
  const h = location.hash.slice(1), l = read(); $('.sheet').hidden = true;
  const start = h.startsWith('l=') ? h.slice(2) : '';
  if (start) {
    const [id, how] = start.split('.'), les = anyLesson(id);
    if (les && how === 'jump' && lessonById(id) && canJump(unitOf(id), l.done)) { closeTable(); openTable({ id, kind: les.kind, lesson: les, jump: unitOf(id).lessons.filter((x) => x.id !== id && !l.done[x.id]).map((x) => x.id) }); return; }
    if (les && !how && canOpen(id, l)) { closeTable(); openTable({ id, kind: les.kind, lesson: les }); return; }
    if (id === 'finale' && l.done['u12-8']) { closeTable(); table.hidden = false; document.body.classList.add('playing'); table.innerHTML = finaleHtml(l, 'Back to the Path'); weather('major-21', null); sfx.level(); const go1 = table.querySelector<HTMLElement>('.go')!; go1.focus({ preventScroll: true }); go1.addEventListener('click', leaveTable); return; }
    if (id === 'cod') { closeTable(); openTable({ id: null, kind: 'cod' }); return; }
    if (id === 'practice' && metCount(l) >= 2) { closeTable(); openTable({ id: null, kind: 'practice' }); return; }
    if (id === 'crossed' && crossing(l).open) { closeTable(); openTable({ id: null, kind: 'practice', round: 'crossed' }); return; }
    if (id === 'speed' && l.done['u2-6']) { closeTable(); openTable({ id: null, kind: 'speed', slugs: LESSONS.filter((x) => x.kind === 'speed' && l.done[x.id]).flatMap((x) => x.again!) }); return; }
    location.replace('#path'); return;
  }
  const was = tab, played = !table.hidden; closeTable(); tab = TABS.includes(h as Tab) ? (h as Tab) : 'path';
  if (played) sky ||= 'major-17';
  void draw(shown && was === tab && !played, played); shown = true;
}
addEventListener('hashchange', route);
const go = (h: string) => { came = true; location.hash = `#l=${h}`; };
view.addEventListener('click', (e) => {
  const b = (e.target as HTMLElement).closest<HTMLElement>('button'); if (!b) return;
  if (b.dataset.start) { sfx.tap(); go(b.dataset.start); }
  else if (b.dataset.lesson) lessonSheet(anyLesson(b.dataset.lesson)!, read());
  else if (b.dataset.jump) { const u = UNITS.find((x) => x.id === b.dataset.jump)!; go(`${u.lessons[u.lessons.length - 1].id}.jump`); }
  else if (b.dataset.act) go(b.dataset.act);
  else if (b.dataset.card) cardSheet(b.dataset.card, read());
});
// a unit opened by hand brings its own weather, and stays open when the page is drawn again
view.addEventListener('toggle', (e) => { const f = e.target as HTMLDetailsElement; if (!f.dataset?.unit) return; if (f.open) { opened.add(f.dataset.unit); watch?.observe(f); } else { opened.delete(f.dataset.unit); watch?.unobserve(f); } }, true);
const sheet = $('.sheet');
let opener: HTMLElement | null = null;
view.addEventListener('click', (e) => { opener = (e.target as HTMLElement).closest('[data-card], [data-lesson]'); });
const shut = () => { sheet.hidden = true; opener?.focus(); };
sheet.addEventListener('click', (e) => { const s = (e.target as HTMLElement).closest<HTMLElement>('[data-start]'); if (s) { sheet.hidden = true; sfx.tap(); go(s.dataset.start!); return; } if (e.target === sheet || (e.target as HTMLElement).closest('[data-close]')) shut(); });
addEventListener('keydown', (e) => { if (e.key === 'Escape' && !sheet.hidden) shut(); });
$('.quiet-b').addEventListener('click', () => { setQuiet(!isQuiet()); head(read()); if (!isQuiet()) sfx.right(1); });
roomy.addEventListener('change', () => { if (table.hidden) void draw(true); });
// a new day, or another tab's lesson, while this page was away
document.addEventListener('visibilitychange', () => { if (!document.hidden && table.hidden) void draw(true); });
route();
wireBadges();
