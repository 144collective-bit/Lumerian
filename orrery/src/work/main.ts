// The temple: learning alchemy a few minutes at a time, one room after another. What a room looks like is in temple.ts; this page moves
// between them, plays the lessons (play.ts), and keeps what they earn with the other courses' (state.ts).
import '@fontsource/cinzel/latin-400.css';
import '@fontsource/cinzel/latin-500.css';
import '@fontsource/cinzel/latin-600.css';
import '@fontsource/inter/latin-400.css';
import '@fontsource/inter/latin-500.css';
import '@fontsource/inter/latin-600.css';
import '../learn/learn.css';
import './page.css';
import { loadProgress, save, dayKey, streak } from '../progress';
import { learnOf, openDay, levelInfo, levelOf, unitXp, questById, workOf, stageOf, QUEST_XP, ALL_QUESTS_XP, type LearnState, type Result, type Reward } from '../learn/state';
import { sfx, isQuiet, setQuiet } from '../learn/sfx';
import { strikes, wireBadges } from '../badges/show';
import { metalsMet, opsMet, stagesMet, UNITS, LESSONS, ENDS, lessonById, unitOf, canPractise, buildPractice, metEls, qualsMet, signsKnown, type Lesson, type Pic, type Unit } from './course';
import { ELS, FACTS, METAL, METALS, OPPOSITE, PRINCIPLES, PRINS, QUALITIES, OP, OPS, STAGE as COLOUR, STAGES, TEMPERS, isEl, isMetal, isOp, isStage, madeOf, nameOf, prinOf, type Any, type Metal, type Op, type Prin, type Stage, type Qual, type Sub } from './facts';
import { play, esc } from './play';
import { growing, table as roundTable } from './practice';
import { KEY, KEYS, isKey, keysMet, keySvg, keysSvg, type Key } from './keys';
import { stillHtml } from './stills';
import { roundFor } from './round';
import { ROOMS, carry, isReturning, lessonsIn, levelOfWork, nextFor, opens, roomNow, roomOf, written, type Room } from './rooms';
import { MHUE, OHUE, SHUE, opPic, eggPic, metalPic, stonePic, HUE, QHUE, dropSvg, flaskPic, shades, signSvg, unitFlask, wheelSmall } from './vessels';
import { answerNote, finishWork, keepWork, noteAnswered } from './state';
import { TITLES, afterRoom, lessonLine, needs, noteHtml, roomHtml, roomListHtml, sceneHtml, titlesHtml, welcomeHtml, wordsMet } from './temple';

const $ = <T extends HTMLElement = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector<T>(s)!;
const view = $('.view'), scene = $('.scene'), bar = $('.bar'), table = $('.play'), sheet = $('.sheet'), roomsB = $<HTMLButtonElement>('.rooms-b'), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
document.body.insertAdjacentHTML('afterbegin', shades());
const today = () => dayKey(new Date());
/** What is saved, as it is shown: with what was open before saved as open, on this copy alone. It is stored with the next real save. */
const read = (): LearnState => { const l = openDay(learnOf(loadProgress()), today(), 'work'), s = workOf(l); carry(s); l.work = s; return l; };
const picSvg = (p: Pic) => ('wheel' in p ? wheelSmall(p.wheel) : 'flask' in p ? flaskPic(p.flask) : 'metal' in p ? metalPic(p.metal) : 'stone' in p ? stonePic(p.stone) : 'op' in p ? opPic(p.op) : 'key' in p ? keySvg(p.key, true) : 'still' in p ? stillHtml(p.still, true) : signSvg(p.sign));

// ---------- the head and the picture ----------
/** The room, or one of the three pages behind the Rooms button. */
type Tab = 'work' | 'practice' | 'elements' | 'rewards';
const TABS: Tab[] = ['work', 'practice', 'elements', 'rewards'];
let tab: Tab = 'work', room: Room = ROOMS[0], shown = false, stopPlay: (() => void) | null = null;
const FLAME = '<svg viewBox="0 0 20 24" aria-hidden="true"><path d="M10 1c1 4 6 6.500 6 13a6 6 0 0 1-12 0c0-3 1.500-4.500 2.500-6.500C7.500 9 8 10 8.500 11 10 8.500 10.500 5 10 1z"/></svg>';
const BELL = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.500v5h3.500L12 19V5L7.500 9.500zM15.500 9a4 4 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11"/></svg>';
const BELL_OFF = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.500v5h3.500L12 19V5L7.500 9.500zM16 9.500l5 5M21 9.500l-5 5"/></svg>';
const TICK = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8.500l3.200 3L13 4.500"/></svg>';
const CLOSE = '<button type="button" class="pl-x" data-close aria-label="Close"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 4l12 12M16 4L4 16"/></svg></button>';
function head(l: LearnState) {
  const v = levelInfo(l.xp), s = streak(today(), loadProgress()), title = levelOfWork(workOf(l).done);
  $('.rank').innerHTML = `<span class="ring" style="--k:${v.share.toFixed(3)}"><b>${v.level}</b></span><b class="r-t">${title}</b>`;
  $('.rank').setAttribute('aria-label', `${title}, level ${v.level}: ${v.into} of ${v.need} XP to the next level`);
  const f = $('.flame'); f.classList.toggle('lit', s.today); f.innerHTML = `${FLAME}<b>${s.count}</b>`; f.setAttribute('aria-label', `${s.count} day streak${s.today ? ', practised today' : ''}`); f.title = s.today ? 'Practised today' : 'Finish a round today to keep your streak';
  $('.quiet-b').setAttribute('aria-pressed', String(!isQuiet())); $('.quiet-b').innerHTML = isQuiet() ? BELL_OFF : BELL;
}

/** The picture behind everything. It is changed only for another room or when this one opens, so that it stays still otherwise. */
function paint(r: Room, l: LearnState) { const html = sceneHtml(r, l); document.body.dataset.level = r.level; if (scene.dataset.now === html) return; scene.dataset.now = html; scene.innerHTML = html; }
const hues = (u: Unit) => `--uc:${u.hue[0]};--ub:${u.hue[1]}`;
const questsHtml = (l: LearnState) => l.day.q.map((id) => { const q = questById(id), at = Math.min(q.goal, q.of(l.day)), on = l.day.paid.includes(id); return `<li class="${on ? 'on' : ''}"><span class="q-ring" style="--k:${on ? 1 : at / q.goal}">${on ? TICK : ''}</span><span class="q-txt"><b>${q.name}</b><small>${on ? 'Done' : `${at} of ${q.goal}`}</small></span><i class="lbl">+${QUEST_XP}</i></li>`; }).join('');
// ---------- the sheets ----------
let opener: HTMLElement | null = null, onShut: (() => void) | null = null;
/** Opens a sheet over the page, which cannot be reached until it is closed. `after` runs once, however it is closed. */
function openSheet(html: string, focus = '[data-start], .btn, [data-close]', after: (() => void) | null = null) { sheet.innerHTML = html; sheet.hidden = false; onShut = after; for (const x of [view, bar]) x.inert = true; ($(focus, sheet) ?? $('[data-close]', sheet))?.focus({ preventScroll: true }); }
function shut() {
  if (sheet.hidden) return; const after = onShut; onShut = null;
  sheet.hidden = true; sheet.innerHTML = ''; sheet.classList.remove('door'); roomsB.setAttribute('aria-expanded', 'false'); for (const x of [view, bar]) x.inert = false;
  after?.(); (opener?.isConnected ? opener : $('.rm-go .btn', view))?.focus({ preventScroll: true }); opener = null;
}
function lessonSheet(x: Lesson, l: LearnState) {
  const s = workOf(l), open = opens(x.id, s), d = s.done[x.id], r = roomOf(x.id)!, all = lessonsIn(r);
  openSheet(`<div class="sh-in les" style="${hues(unitOf(x.id))}" role="dialog" aria-modal="true" aria-label="${esc(x.title)}">${CLOSE}<span class="k-sh">${picSvg(x.pic)}</span>
    <div><p class="lbl over">${esc(r.name)} · ${all.indexOf(x) + 1} of ${all.length}</p><h2>${esc(x.title)}</h2><p class="teach">${open ? esc(x.about) : `${esc(needs(x))}, and this one opens.`}</p>
    ${d?.n ? `<p class="keys-l">${lessonLine(x, l)} · played ${d.n === 1 ? 'once' : `${d.n} times`}</p>` : ''}${open && ENDS.includes(x.id) && !d ? `<p class="keys-l">Finishing this chapter: +${unitXp(ENDS.indexOf(x.id) + 1)} XP</p>` : ''}${open ? `<button class="btn" data-start="${x.id}">${d?.n ? 'Play again' : 'Start'}</button>` : ''}</div></div>`);
}
/** The list of rooms, and the way to the other pages. */
function roomsSheet() { opener = roomsB; roomsB.setAttribute('aria-expanded', 'true'); openSheet(`<div class="sh-in rooms" role="dialog" aria-modal="true" aria-label="Rooms">${CLOSE}<h2>Rooms</h2>${roomListHtml(read(), tab === 'work' ? room.id : '')}</div>`, tab === 'work' ? '[aria-current]' : '.rl-row[href]'); document.activeElement?.scrollIntoView({ block: 'nearest' }); }
/** Greets someone at the door: once if they are new, and once if they learned here before it was a temple. Either way the Gate stands behind. */
function greet(l: LearnState) {
  const s = workOf(l), back = isReturning(s) && !noteAnswered(); if (!back && (s.asked || Object.keys(s.done).length)) return;
  paint(ROOMS[0], l); opener = null; sheet.classList.add('door'); document.body.classList.add('greeted');
  openSheet(`<div class="sh-in les" role="dialog" tabindex="-1" aria-modal="true" aria-label="${back ? 'The Work has become a temple' : 'Welcome to Hermetics'}">${CLOSE}<div>${back ? noteHtml(s) : welcomeHtml()}</div></div>`, '[role="dialog"]',
    () => { document.body.classList.remove('greeted'); if (back) answerNote(); else keepWork((w) => { w.asked = true; }); paint(room, read()); });
}
const STAGE = { unmet: 'Not met yet', met: 'Met', colour: 'In colour', gold: 'Full light' } as const;
const stageE = (l: LearnState, e: Any) => { if (!metEls(workOf(l).done).includes(e)) return 'unmet'; const g = stageOf(workOf(l).known[`el-${e}`]); return g === 'unmet' ? 'met' : g; };
const stageQ = (l: LearnState, q: Qual) => { const g = stageOf(workOf(l).known[`ql-${q}`]); return g === 'unmet' ? 'met' : g; };
const stageOp = (l: LearnState, k: Op) => { const g = stageOf(workOf(l).known[`op-${k}`]); return g === 'unmet' ? 'met' : g; };
const stageS = (l: LearnState, k: Stage) => { const g = stageOf(workOf(l).known[`st-${k}`]); return g === 'unmet' ? 'met' : g; };
const stageM = (l: LearnState, m: Metal) => { const g = stageOf(workOf(l).known[`mt-${m}`]); return g === 'unmet' ? 'met' : g; };
const stageK = (l: LearnState, k: Key) => { const g = stageOf(workOf(l).known[`ky-${k}`]); return g === 'unmet' ? 'met' : g; };
const stageP = (l: LearnState, p: Prin) => { const g = stageOf(workOf(l).known[`pr-${p}`]); return g === 'unmet' ? 'met' : g; };
const SPIRIT = { line: 'It is found in all four of the other elements.', facts: [['Also called', 'Aether, or the quintessence'], ['On the star', 'The point at the top']] as [string, string][] };
/** Reading about one element. What it is like in excess is told once that lesson is finished. */
function elementSheet(e: Any, l: LearnState) {
  const g = stageE(l, e), done = workOf(l).done, from = LESSONS.find((x) => x.els?.includes(e))!, hue = HUE[e];
  if (g === 'unmet') { openSheet(`<div class="sh-in les k-sphere" role="dialog" aria-modal="true" aria-label="Not met yet">${CLOSE}<span class="w-one">${flaskPic(e, 'glass')}</span><div><h2>Not met yet</h2><p class="teach">You will meet this one in “${esc(from.title)}”.</p></div></div>`, '[data-close]'); return; }
  const rows: [string, string][] = isEl(e) ? [['What it does', FACTS[e].does], ...(done['w2-3'] ? [['Made of', madeOf(e)[0].toUpperCase() + madeOf(e).slice(1)]] as [string, string][] : []), ['In us', FACTS[e].us], ['Opposite', nameOf(OPPOSITE[e])], ...(done['w1-5'] ? [['Too much', FACTS[e].much], ['Too little', FACTS[e].little]] as [string, string][] : []), ...(done['w2-5'] ? [['Temperament', TEMPERS[e].name]] as [string, string][] : []), ...(done['w3-4'] ? [['Goes with', `${nameOf(prinOf(e))}, the ${PRINCIPLES[prinOf(e)].part.toLowerCase()}`]] as [string, string][] : [])] : [...SPIRIT.facts, ...(done['w3-4'] ? [['Around it', 'Sulphur, Mercury and Salt']] as [string, string][] : [])];
  openSheet(`<div class="sh-in les k-sphere" style="--c:${hue};--uc:${hue};--ub:${hue}" role="dialog" aria-modal="true" aria-label="${nameOf(e)}">${CLOSE}<span class="w-one live">${flaskPic(e, 'lit', true)}</span>
    <div><p class="lbl over">${e === 'spirit' ? 'The fifth element' : 'Element'}</p><h2>${nameOf(e)}</h2><p class="teach">${isEl(e) ? FACTS[e].line : SPIRIT.line}</p>${isEl(e) && signsKnown(done) ? `<p class="w-how">${signSvg(e)}<span>${FACTS[e].sign}</span></p>` : ''}<dl class="k-facts">${rows.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl><p class="keys-l">${STAGE[g]}</p><a class="btn ghost" href="./#p=alchemy&g=elements/${e}">Read more about ${nameOf(e)}</a></div></div>`, '.btn, [data-close]');
}
sheet.addEventListener('click', (e) => {
  const t = e.target as HTMLElement, b = t.closest<HTMLElement>('button, a');
  if (b?.hasAttribute('data-go')) { e.preventDefault(); const to = b.getAttribute('href')!; shut(); sfx.tap(); if (!b.hasAttribute('aria-current')) location.hash = to; return; }
  if (b?.dataset.start) { shut(); sfx.tap(); go(b.dataset.start); return; }
  if (t === sheet || b?.hasAttribute('data-close') || b?.hasAttribute('data-hello')) shut();
});
addEventListener('keydown', (e) => { if (e.key === 'Escape' && !sheet.hidden) shut(); });

// ---------- the other pages ----------
/** How bright something has become, as three small lights. */
const pips = (g: keyof typeof STAGE) => `<i class="k-pips" aria-hidden="true">${['met', 'colour', 'gold'].map((x, i) => `<i class="${['unmet', 'met', 'colour', 'gold'].indexOf(g) > i ? 'on' : ''}"></i>`).join('')}</i>`;
const ALL: Any[] = [...ELS, 'spirit'];
/** The picture, the name and the colour of anything a round can ask about, from the name it is kept under. */
function thing(slug: string): { pic: string; name: string; hue: string } {
  const k = slug.slice(3);
  if (slug.startsWith('ky-') && isKey(k)) return { pic: keySvg(k, true), name: KEY[k].name, hue: '132,240,200' };
  if (slug.startsWith('ql-')) return { pic: dropSvg(k as Qual), name: QUALITIES[k as Qual].name, hue: QHUE[k as Qual] };
  return isMetal(k) ? { pic: metalPic(k), name: nameOf(k), hue: MHUE[k] } : isStage(k) ? { pic: eggPic(k), name: nameOf(k), hue: SHUE[k] } : isOp(k) ? { pic: opPic(k), name: nameOf(k), hue: OHUE[k] } : { pic: flaskPic(k as Any), name: nameOf(k as Sub), hue: HUE[k as Any] };
}
/** The round the practice page has shown is the one that Practise plays. */
const desk = roundTable(() => { const s = workOf(read()); return buildPractice(s.done, s.known, Math.random); });
function practiceHtml(l: LearnState): string {
  const s = workOf(l), ok = canPractise(s.done), way = `<a class="rm-back" href="#work">${esc(roomNow(s).name)}</a>`;
  const list = ok ? growing(desk.show(), s.known) : [], glow = list.map((x) => { const t = thing(x), g = stageOf(s.known[x]); return `<li style="--c:${t.hue}"><span>${t.pic}</span><b>${t.name}</b>${pips(g === 'unmet' ? 'met' : g)}</li>`; });
  return `<section class="pane k-pane">${way}<h1 tabindex="-1">Practice</h1>
    ${ok ? `<p class="teach">Eight questions from what you have learned so far.</p><span class="w-prac">${keysSvg()}</span><button class="btn" data-act="practice">Practise</button>${glow.length ? `<h2 class="g-name">Ready to grow brighter</h2><ul class="k-need${list.every((x) => x.startsWith('el-')) ? '' : ' wide'}">${glow.join('')}</ul>` : ''}` : '<span class="w-prac off">' + keysSvg() + '</span><p class="teach">Practice is not open yet. Finish the seven principles, or the first three lessons on the elements, and a short round opens here.</p><a class="btn" href="#work">Back to your room</a>'}</section>`;
}
function elementsHtml(l: LearnState): string {
  const s = workOf(l), n = wordsMet(s.done);
  return `<section class="pane k-pane wide"><a class="rm-back" href="#work">${esc(roomNow(s).name)}</a><h1 tabindex="-1">Language</h1><p class="teach">${n ? `${n} ${n === 1 ? 'word' : 'words'} so far. Get one right in lessons and practice, and it grows brighter.` : 'Every word you learn in the temple is kept here. Get one right in lessons and practice, and it grows brighter.'}</p>
    ${keysHtml(l)}<h2 class="g-name">The elements</h2><ul class="w-els">${ALL.map((e) => { const g = stageE(l, e), ok = g !== 'unmet'; return `<li><button class="k-sp ${g}" data-e="${e}" style="--c:${HUE[e]};--g:${HUE[e]}"><span class="w-one">${flaskPic(e, ok ? 'lit' : 'glass')}</span><b>${ok ? nameOf(e) : 'Not met yet'}</b><small>${ok ? (isEl(e) ? FACTS[e].does : 'Hidden in each of the four') : e === 'spirit' ? 'The fifth element' : 'One of the four'}</small>${ok ? `<em>${pips(g)}${STAGE[g]}</em>` : ''}</button></li>`; }).join('')}</ul>${qualsHtml(l)}${prinsHtml(l)}${metalsHtml(l)}${stagesHtml(l)}${opsHtml(l)}</section>`;
}
/** The seven principles, which come first: everything after them is said in their words. */
const keysHtml = (l: LearnState) => { const met = keysMet(workOf(l).done); return `<h2 class="g-name">The seven principles</h2><ul class="w-quals seven">${KEYS.map((k) => (met.includes(k) ? `<li>${keySvg(k, true)}<b>${KEY[k].name}</b><small>${KEY[k].does}</small>${pips(stageK(l, k))}</li>` : `<li class="off">${keySvg(k)}<b>Not met yet</b></li>`)).join('')}</ul>`; };
/** The operations, in the same way. */
const opsHtml = (l: LearnState) => { const s = workOf(l), met = opsMet(s.done); return met.length ? `<h2 class="g-name">The operations</h2><ul class="w-quals stages opers">${OPS.map((k) => (met.includes(k) ? `<li style="--c:${OHUE[k]}">${opPic(k)}<b>${OP[k].name}</b><small>${OP[k].does}</small><em>${OP[k].sign}<br>Card: ${OP[k].card}</em>${pips(stageOp(l, k))}</li>` : `<li class="off">${opPic(k)}<b>Not met yet</b></li>`)).join('')}</ul>` : ''; };
/** The four colours, in the same way. */
const stagesHtml = (l: LearnState) => { const s = workOf(l), met = stagesMet(s.done); return s.done['w5-1'] ? `<h2 class="g-name">The four colours</h2><ul class="w-quals stages">${STAGES.map((k) => (met.includes(k) ? `<li style="--c:${SHUE[k]}">${eggPic(k)}<b>${COLOUR[k].name}</b><small>${COLOUR[k].does}</small><em>${COLOUR[k].metal ? `${METAL[COLOUR[k].metal!].name}. ` : ''}Card: ${COLOUR[k].card}</em>${pips(stageS(l, k))}</li>` : `<li class="off">${eggPic('raw')}<b>Not met yet</b></li>`)).join('')}</ul>` : ''; };
/** The seven metals, once their unit is begun; those still to come are left dark. */
const metalsHtml = (l: LearnState) => { const s = workOf(l), met = metalsMet(s.done); return s.done['w4-1'] ? `<h2 class="g-name">The seven metals</h2><ul class="w-quals metals">${METALS.map((m) => (met.includes(m) ? `<li style="--c:${MHUE[m]}">${metalPic(m)}<b>${METAL[m].name}</b><small>${METAL[m].us}</small><em>${METAL[m].planet[0].toUpperCase()}${METAL[m].planet.slice(1)}, ${METAL[m].day}</em>${pips(stageM(l, m))}</li>` : `<li class="off">${metalPic(m)}<b>Not met yet</b></li>`)).join('')}</ul>` : ''; };
/** The Three Essentials, once the burning log has been seen. */
const prinsHtml = (l: LearnState) => (workOf(l).done['w3-1'] ? `<h2 class="g-name">The Three Essentials</h2><ul class="w-quals three">${PRINS.map((p) => `<li style="--c:${HUE[p]}">${flaskPic(p)}<b>${nameOf(p)}</b><small>${PRINCIPLES[p].does}</small><em>The ${PRINCIPLES[p].part.toLowerCase()}</em>${pips(stageP(l, p))}</li>`).join('')}</ul>` : '');
/** The qualities met so far, to look back at. */
function qualsHtml(l: LearnState): string {
  const met = qualsMet(workOf(l).done); if (!met.length) return '';
  return `<h2 class="g-name">${met.length > 2 ? 'The four qualities' : 'Two of the four qualities'}</h2><ul class="w-quals">${met.map((q) => `<li style="--c:${QHUE[q]}">${dropSvg(q)}<b>${QUALITIES[q].name}</b><small>${QUALITIES[q].does}</small><em>${QUALITIES[q].els.map(nameOf).join(' and ')}</em>${pips(stageQ(l, q))}</li>`).join('')}</ul>`;
}
const stairHtml = (on: boolean[], fresh: number[] = []) => `<div class="uw-stair k-stair" style="grid-template-columns:repeat(${on.length},1fr);gap:3px" role="img" aria-label="${on.filter(Boolean).length} of ${on.length} chapters finished">${on.map((x, i) => `<i class="${x ? 'on' : ''}${fresh.includes(i + 1) ? ' new' : ''}" style="--i:${i};--h:${(i + 1) / on.length}"><small>${i + 1}</small></i>`).join('')}</div>`;
function rewardsHtml(l: LearnState): string {
  const s = workOf(l), v = levelInfo(l.xp), mine = levelOfWork(s.done);
  return `<section class="pane k-pane wide"><a class="rm-back" href="#work">${esc(roomNow(s).name)}</a><h1 tabindex="-1">Rewards</h1><p class="lbl over">${mine} · level ${v.level}</p>
    <div class="xpbar"><i style="transform:scaleX(${v.share.toFixed(3)})"></i></div><p class="lbl xpt">${v.need - v.into} XP to level ${v.level + 1}</p>
    <h2 class="g-name">Your title</h2>${titlesHtml(mine)}
    <p class="teach small">Your level counts everything you learn in Lumerian. ${s.xp.toLocaleString('en')} XP of it comes from the temple.</p>
    <h2 class="g-name">Today’s quests</h2><div class="quests in-pane"><ul>${questsHtml(l)}</ul><p class="lbl all3">${l.day.paid.length === 3 ? 'All three done' : `All three: +${ALL_QUESTS_XP} more`}</p></div>
    <h2 class="g-name">Chapter rewards</h2><ol class="k-pay named">${UNITS.map((u, i) => { if (!u.lessons.length) return ''; const on = s.units.includes(ENDS[i]); return `<li class="${on ? 'on' : ''}" style="${hues(u)}">${unitFlask(u.id, on ? 1 : 0)}<span>${esc(u.name)}</span><b>${on ? 'Earned' : `+${unitXp(i + 1)} XP`}</b></li>`; }).join('')}</ol>
    <a class="btn ghost" href="profile.html">Your profile and stats</a></section>`;
}
function draw(keep = false) {
  const l = read(); head(l); document.body.dataset.tab = tab; desk.clear(); paint(tab === 'work' ? room : roomNow(workOf(l)), l);
  view.innerHTML = tab === 'work' ? roomHtml(room, l) : tab === 'practice' ? practiceHtml(l) : tab === 'elements' ? elementsHtml(l) : rewardsHtml(l);
  view.classList.remove('in'); void view.offsetWidth; view.classList.add('in');
  if (!keep) scrollTo(0, 0);
}

// ---------- the table ----------
function openTable(o: { id: string | null; kind: Result['kind']; lesson?: Lesson }) {
  table.hidden = false; playing = o.id; document.body.classList.add('playing'); void import('../achievements');
  const l = read(), s = workOf(l); table.style.cssText = hues(o.id ? unitOf(o.id) : UNITS[0]); paint((o.id && roomOf(o.id)) || roomNow(s), l);
  const rounds = o.lesson ? roundFor(o.lesson, s, Math.random) : desk.take(); desk.clear();
  stopPlay = play({ host: table, kind: o.kind, id: o.id, rounds, quit: leaveTable, done: (r) => void settle(r) });
}
let playing: string | null = null;   // the lesson on the table
/** The address a lesson was opened from, one step back in the history. It is kept in the lesson's own place there, so that it outlasts a
 *  reload, and Back then Forward. Null when the lesson was come to by its address. */
const cameFrom = (): string | null => (history.state as { from?: string } | null)?.from ?? null;
/** The room an address stands for just now, or else the page. `#work` moves on as rooms are finished. */
const placeOf = (h: string) => (h.startsWith('#r=') ? h.slice(3) : !h || h === '#work' ? roomNow(workOf(read())).id : h);
/** To the room the lesson is in, or the page a practice round began on. That is one step back when it began there, and otherwise it takes
 *  the lesson's own place in the history, so that no press of Back is ever wasted. */
function leaveTable() { const r = playing && roomOf(playing), back = cameFrom(); stopPlay = null; if (back !== null && (!r || placeOf(back) === r.id)) history.back(); else location.replace(r ? `#r=${r.id}` : '#work'); }
function closeTable() { stopPlay?.(); stopPlay = null; if (table.hidden) return; table.hidden = true; table.innerHTML = ''; table.onclick = null; document.body.classList.remove('playing'); }

// ---------- what a round earned ----------
const count = (el: HTMLElement, to: number) => { if (still) { el.textContent = `+${to}`; return; } const t0 = performance.now(), step = (t: number) => { const k = Math.min(1, (t - t0) / 900); el.textContent = `+${Math.round(to * (1 - (1 - k) ** 3))}`; if (k < 1) requestAnimationFrame(step); }; requestAnimationFrame(step); };
const NEXT = '<button class="btn go">Continue</button>';
async function settle(r: Result) {
  stopPlay = null;
  const before = read(), firstTime = !!r.id && !workOf(before).done[r.id], p = loadProgress(), w: Reward = finishWork(p, r); save(p);
  const { checkBadges } = await import('../achievements'), got = checkBadges(), after = learnOf(p), was = levelOfWork(workOf(before).done), now = levelOfWork(workOf(after).done);
  const screens: (() => void)[] = [() => earned(r, w, firstTime)];
  if (w.units.length) screens.push(() => unitDone(w));
  if (levelOf(w.to) > levelOf(w.from) || was !== now) screens.push(() => levelUp(w, was !== now));
  if (got.length) for (const s of strikes(got)) screens.push(() => s(table, NEXT));
  const next = r.id ? nextFor(workOf(after)) : null;
  const away = r.id ? 'Back to the room' : 'Back to the temple';
  let i = 0;
  const step = () => {
    screens[i]();
    if (i === screens.length - 1) { const b = $('.go', table); if (next) b.outerHTML = `<button class="btn go" data-next="${next.id}"><span>Next: ${esc(next.title)}</span></button><button class="btn ghost go">${away}</button>`; else b.textContent = away; }
    $('.go', table).focus({ preventScroll: true }); table.scrollTop = 0;
  };
  table.onclick = (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('.go'); if (!b) return;
    if (++i < screens.length) { step(); return; }
    table.onclick = null; sfx.tap();
    if (b.dataset.next) { history.replaceState(history.state, '', `#l=${b.dataset.next}`); route(); } else leaveTable();   // in the same place, which still knows where they came from
  };
  step();
}
function earned(r: Result, w: Reward, firstTime: boolean) {
  const l = read(), v = levelInfo(w.to), x = r.id ? lessonById(r.id) : null, share = r.of ? Math.round((r.right / r.of) * 100) : 100;
  const headline = r.of && r.right === r.of ? 'Without a mistake' : r.kind === 'boss' ? 'The challenge is met' : share < 60 ? 'You made it through' : 'Well done';
  const rose = w.cards.filter((c) => c.was !== c.now).map((c) => { const t = thing(c.slug); return `<li>${t.pic}<span>${t.name}</span><small>${STAGE[c.now]}</small></li>`; }).join('');
  table.innerHTML = `<div class="won"><p class="lbl over">${x ? esc(x.title) : 'Practice'}</p><h2>${headline}</h2><p class="teach">${r.right} of ${r.of} right first time.</p>
    ${x && firstTime ? `<div class="k-lit"><span>${picSvg(x.pic)}</span><span><small class="lbl">Added</small><b>${esc(x.lights)}</b></span></div>` : ''}${rose ? `<ul class="k-rose">${rose}</ul>` : ''}
    <p class="big-xp"><b>+0</b> XP</p><ul class="parts">${w.parts.map(([n, k], i) => `<li style="--i:${i}"><span>${esc(n)}</span><b>+${k}</b></li>`).join('')}</ul>
    <div class="xpbar"><i style="transform:scaleX(${v.share.toFixed(3)})"></i></div><p class="lbl xpt">Level ${v.level} · ${levelOfWork(workOf(l).done)}</p>${NEXT}</div>`;
  sfx.done(); count($('.big-xp b', table), w.xp);
}
/** A chapter finished: its flask fills to the top, over what was learned and what comes next. */
function unitDone(w: Reward) {
  const s = workOf(read()), n = w.units[w.units.length - 1], u = UNITS[n - 1], paid = w.units.reduce((a, k) => a + unitXp(k), 0), on = ENDS.map((id) => s.units.includes(id)), [title, learned] = u.won ?? [u.name, u.line];
  const here = roomOf(ENDS[n - 1])!, whole = lessonsIn(here).every((x) => s.done[x.id]), more = UNITS.slice(n).find((x) => here.chapters.includes(x.id) && x.lessons.length)?.name, next = whole ? afterRoom(here, s) : more && `Next: ${more}`;
  table.innerHTML = `<div class="won unit-won k-fin" style="${hues(u)}"><div class="kf-art">${unitFlask(u.id, still ? 1 : 0.3)}</div>
    <p class="lbl over">${esc(u.name)} finished</p><h2>${esc(title)}</h2><p class="teach">${esc(learned)}</p><p class="big-xp"><b>+0</b> XP</p>${stairHtml(on, w.units)}
    ${next ? `<p class="kf-door">${esc(next)}</p>` : ''}${NEXT}</div>`;
  const lev = table.querySelector<SVGGElement>('.kf-art .w-lev')!; void table.offsetWidth; lev.style.setProperty('--lv', '100');
  sfx.level(); count($('.big-xp b', table), paid);
}
function levelUp(w: Reward, rose: boolean) {
  const v = levelInfo(w.to), mine = levelOfWork(workOf(read()).done);
  table.innerHTML = `<div class="won level"><p class="lbl over">${rose ? 'A new title' : 'Level up'}</p><p class="lv">${v.level}</p>${rose ? `<h2>${mine}</h2>` : ''}<p class="teach">${rose ? TITLES.find(([t]) => t === mine)![1] : `${v.need} XP to the next level.`}</p>${NEXT}</div>`;
  sfx.level();
}

// ---------- the address: #work for the room you are in, #r=gate for a room, #practice, #elements, #rewards, and #l=w1-1 for a lesson ----------
function route() {
  shut();   // first, as closing the note at the door saves that it was seen
  const h = location.hash.slice(1), l = read(), s = workOf(l);
  if (h.startsWith('l=')) {
    const id = h.slice(2), les = lessonById(id);
    if (les && opens(id, s)) { closeTable(); openTable({ id, kind: les.kind, lesson: les }); return; }
    if (id === 'practice' && canPractise(s.done)) { closeTable(); openTable({ id: null, kind: 'practice' }); return; }
    location.replace(les ? `#r=${roomOf(id)!.id}` : '#work'); return;
  }
  const to = h.startsWith('r=') ? ROOMS.find((r) => r.id === h.slice(2) && written(r)) : undefined;
  if (h && !to && !TABS.includes(h as Tab)) { location.replace('#work'); return; }
  const was = tab, old = room, played = !table.hidden; closeTable(); tab = to || !h ? 'work' : (h as Tab); room = to ?? roomNow(s);
  const moved = was !== tab || old !== room || played; draw(shown && !moved); if ((shown || played) && moved) $('h1', view).focus({ preventScroll: true }); shown = true;
  if (tab === 'work') greet(l);
}
addEventListener('hashchange', route);
const go = (h: string) => { if (location.hash.startsWith('#l=')) return; history.pushState({ from: location.hash }, '', `#l=${h}`); route(); };
view.addEventListener('click', (e) => {
  const b = (e.target as Element).closest<HTMLElement>('button'); if (!b) return; opener = b;
  if (b.dataset.start) { sfx.tap(); go(b.dataset.start); }
  else if (b.dataset.lesson) lessonSheet(lessonById(b.dataset.lesson)!, read());
  else if (b.dataset.e) elementSheet(b.dataset.e as Any, read());
  else if (b.dataset.act) go(b.dataset.act);
});
roomsB.addEventListener('click', () => { sfx.tap(); roomsSheet(); });
$('.quiet-b').addEventListener('click', () => { setQuiet(!isQuiet()); head(read()); if (!isQuiet()) sfx.right(1); });
// a new day, or another tab's lesson, while this page was away
document.addEventListener('visibilitychange', () => { if (!document.hidden && table.hidden && sheet.hidden) draw(true); });
route();
wireBadges();
