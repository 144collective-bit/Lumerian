// The Work: learning alchemy a few minutes at a time. The map is an old stone wheel in four quarters, asleep at first; each lesson fills
// more of it. Lessons are played in play.ts, and what they earn is kept with the other courses' (state.ts).
import '@fontsource/cinzel/latin-400.css';
import '@fontsource/cinzel/latin-500.css';
import '@fontsource/cinzel/latin-600.css';
import '@fontsource/inter/latin-400.css';
import '@fontsource/inter/latin-500.css';
import '@fontsource/inter/latin-600.css';
import '../learn/learn.css';
import '../tree/tree.css';
import './glass.css';
import './work.css';
import { StarField } from '../starfield';
import { loadProgress, save, dayKey, streak } from '../progress';
import { learnOf, openDay, levelInfo, levelOf, levelAt, unitXp, questById, workOf, stageOf, QUEST_XP, ALL_QUESTS_XP, type LearnState, type Result, type Reward } from '../learn/state';
import { sfx, isQuiet, setQuiet } from '../learn/sfx';
import { strikes, wireBadges } from '../badges/show';
import { metalsMet, opsMet, stagesMet, stoneOf, UNITS, LESSONS, ENDS, lessonById, unitOf, canPractise, buildPractice, mapOf, metEls, qualsMet, signsKnown, SCORED, type Lesson, type Pic, type Unit } from './course';
import { ELS, FACTS, METAL, METALS, OPPOSITE, PRINCIPLES, PRINS, QUALITIES, OP, OPS, STAGE as COLOUR, STAGES, TEMPERS, isEl, isMetal, isOp, isStage, madeOf, nameOf, prinOf, type Any, type Metal, type Op, type Prin, type Stage, type Qual, type Sub } from './facts';
import { play, esc } from './play';
import { growing, table as roundTable } from './practice';
import { KEY, KEYS, isKey, keySvg, keysSvg, type Key } from './keys';
import { stillHtml } from './stills';
import { roundFor } from './round';
import { carry, nextFor, opens } from './rooms';
import { MHUE, OHUE, SHUE, opPic, eggPic, metalPic, stonePic, HUE, QHUE, dropSvg, flaskPic, shades, signSvg, unitFlask, wheelSmall, wheelSvg } from './vessels';
import { WORK_RANKS, workRank, finishWork, keepWork } from './state';

const $ = <T extends HTMLElement = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector<T>(s)!;
const view = $('.view'), table = $('.play'), sheet = $('.sheet'), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
document.body.insertAdjacentHTML('afterbegin', shades());
new StarField($<HTMLCanvasElement>('.atmo'), () => true).start();
const today = () => dayKey(new Date());
/** What is saved, as it is shown: with what was open before saved as open, on this copy alone. It is stored with the next real save. */
const read = (): LearnState => { const l = openDay(learnOf(loadProgress()), today(), 'work'), s = workOf(l); carry(s); l.work = s; return l; };
const picSvg = (p: Pic) => ('wheel' in p ? wheelSmall(p.wheel) : 'flask' in p ? flaskPic(p.flask) : 'metal' in p ? metalPic(p.metal) : 'stone' in p ? stonePic(p.stone) : 'op' in p ? opPic(p.op) : 'key' in p ? keySvg(p.key, true) : 'still' in p ? stillHtml(p.still, true) : signSvg(p.sign));

// ---------- the head and the tabs ----------
type Tab = 'work' | 'practice' | 'elements' | 'rewards';
const TABS: Tab[] = ['work', 'practice', 'elements', 'rewards'];
let tab: Tab = 'work', shown = false, stopPlay: (() => void) | null = null;
const FLAME = '<svg viewBox="0 0 20 24" aria-hidden="true"><path d="M10 1c1 4 6 6.500 6 13a6 6 0 0 1-12 0c0-3 1.500-4.500 2.500-6.500C7.500 9 8 10 8.500 11 10 8.500 10.500 5 10 1z"/></svg>';
const BELL = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.500v5h3.500L12 19V5L7.500 9.500zM15.500 9a4 4 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11"/></svg>';
const BELL_OFF = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.500v5h3.500L12 19V5L7.500 9.500zM16 9.500l5 5M21 9.500l-5 5"/></svg>';
const TICK = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8.500l3.200 3L13 4.500"/></svg>';
const CHEV = '<svg class="uf-c" viewBox="0 0 16 16" aria-hidden="true"><path d="M4 6l4 4 4-4"/></svg>';
const CLOSE = '<button type="button" class="pl-x" data-close aria-label="Close"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 4l12 12M16 4L4 16"/></svg></button>';
function head(l: LearnState) {
  const v = levelInfo(l.xp), s = streak(today(), loadProgress()), rank = workRank(workOf(l).xp)[1];
  $('.rank').innerHTML = `<span class="ring" style="--k:${v.share.toFixed(3)}"><b>${v.level}</b></span><span class="r-txt"><b>${rank}</b><small>${v.into} / ${v.need} XP</small></span>`;
  $('.rank').setAttribute('aria-label', `Level ${v.level}, ${rank}: ${v.into} of ${v.need} XP to the next level`);
  const f = $('.flame'); f.classList.toggle('lit', s.today); f.innerHTML = `${FLAME}<b>${s.count}</b>`; f.setAttribute('aria-label', `${s.count} day streak${s.today ? ', practised today' : ''}`); f.title = s.today ? 'Practised today' : 'Finish a round today to keep your streak';
  $('.quiet-b').setAttribute('aria-pressed', String(!isQuiet())); $('.quiet-b').innerHTML = isQuiet() ? BELL_OFF : BELL;
  document.querySelectorAll<HTMLElement>('.tabs a').forEach((a) => { if (a.dataset.tab === tab) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
}

// ---------- the wheel and the units ----------
function lessonLine(x: Lesson, l: LearnState): string {
  const done = workOf(l).done, d = done[x.id];
  if (d?.n) return d.best >= 1 ? 'Without a mistake' : `Best ${Math.round(d.best * 100)}%`;
  return !opens(x.id, workOf(l)) ? 'Locked' : x.kind === 'boss' ? `${x.build(Math.random).filter(SCORED).length} questions` : 'About 3 minutes';
}
const hues = (u: Unit) => `--uc:${u.hue[0]};--ub:${u.hue[1]}`;
/** The units opened by hand, which stay open when the page is drawn again. */
const opened = new Set<string>();
/** The lessons of a unit, each a round of glass with its own small picture, left and right in turn along a beam of light. */
function trailHtml(u: Unit, l: LearnState, next: Lesson | null): string {
  const done = workOf(l).done;
  return `<ol class="k-les">${u.lessons.map((x, k) => {
    const d = done[x.id], open = opens(x.id, workOf(l)), here = next?.id === x.id, a = k % 2 ? 78 : 22, end = k === u.lessons.length - 1;
    return `<li class="${a < 50 ? 'lf' : 'rt'}" style="--x:${a}">${end ? '' : `<svg class="k-way${d ? ' lit' : ''}" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M${a} 0L${100 - a} 100"/></svg>`}<button class="k-row ${d ? 'done' : open ? 'open' : 'shut'}${here ? ' here' : ''}${d && d.best >= 1 ? ' full' : ''} ${x.kind}" data-lesson="${x.id}" aria-label="${esc(x.title)}${d ? ', finished' : open ? ', open' : ', locked'}"><span class="k-n">${picSvg(x.pic)}${d ? `<i class="k-tick">${TICK}</i>` : ''}</span><span class="k-t"><b>${esc(x.title)}</b>${open ? `<small>${lessonLine(x, l)}</small>` : ''}${here ? '<i class="s-go lbl">Start</i>' : ''}</span></button></li>`; }).join('')}</ol>`;
}
/** A unit. The one being learned stands open; a finished one is folded to a line; and one still to be written is only named. */
function unitHtml(u: Unit, i: number, l: LearnState): string {
  const done = workOf(l).done, n = u.lessons.length, got = u.lessons.filter((x) => done[x.id]).length, next = nextFor(workOf(l)), whole = n > 0 && got === n, clean = whole && u.lessons.every((x) => done[x.id].best >= 1);
  const face = (words: string) => `<span class="uf-a">${unitFlask(u.id, n ? got / n : 0)}</span><span class="uf-t"><small>Unit ${i + 1}${words}</small><b role="heading" aria-level="2">${esc(u.name)}</b>${n ? '' : `<i>${esc(u.line)}</i>`}</span>`;
  if (!n) return `<div class="u-fold soon" style="${hues(u)}"><div class="uf-s">${face(' · on its way')}</div></div>`;
  const pay = `<span class="u-pay${whole ? ' got' : ''}">${whole ? `${TICK}Reward earned` : `Finish it for +${unitXp(i + 1)} XP`}</span>`, rows = trailHtml(u, l, next);
  if (next && unitOf(next.id) === u) return `<section class="unit now" style="${hues(u)}"><header class="u-head"><span class="u-art">${unitFlask(u.id, got / n)}</span><span class="lbl">Unit ${i + 1} · ${got} of ${n}</span><h2>${esc(u.name)}</h2><p>${esc(u.line)}</p>${pay}</header>${rows}</section>`;
  return `<details class="u-fold${whole ? ' whole' : ''}" style="${hues(u)}" data-unit="${u.id}"${opened.has(u.id) ? ' open' : ''}><summary>${face(` · <span class="uf-n">${whole ? `${TICK}<i>${clean ? 'Perfect' : 'Finished'}</i>` : `<i>${n} lessons</i>`}</span>`)}${CHEV}</summary><div class="uf-in"><p>${esc(u.line)}</p>${pay}${rows}</div></details>`;
}
const questsHtml = (l: LearnState) => l.day.q.map((id) => { const q = questById(id), at = Math.min(q.goal, q.of(l.day)), on = l.day.paid.includes(id); return `<li class="${on ? 'on' : ''}"><span class="q-ring" style="--k:${on ? 1 : at / q.goal}">${on ? TICK : ''}</span><span class="q-txt"><b>${q.name}</b><small>${on ? 'Done' : `${at} of ${q.goal}`}</small></span><i class="lbl">+${QUEST_XP}</i></li>`; }).join('');
/** The day's quests on one line: how far along each is, and the next one to do. All three are told in full under Rewards. */
function questLine(l: LearnState): string {
  const q = l.day.q.map((id) => ({ q: questById(id), on: l.day.paid.includes(id) })), next = q.find((x) => !x.on);
  return `<a class="k-q3" href="#rewards"><span class="k-q3r" aria-hidden="true">${q.map((x) => `<i class="q-ring${x.on ? ' on' : ''}" style="--k:${x.on ? 1 : Math.min(x.q.goal, x.q.of(l.day)) / x.q.goal}">${x.on ? TICK : ''}</i>`).join('')}</span><span><b>Today’s quests</b><small>${next ? next.q.name : 'All three done'}</small></span><em>${l.day.paid.length} of 3</em></a>`;
}
function contHtml(l: LearnState): string {
  const s = workOf(l), n = nextFor(s);
  if (!n) {
    // the last unit with lessons, which is not the count of them: some before it are still empty
    const last = [...UNITS].reverse().find((u) => u.lessons.length)!, k = UNITS.indexOf(last) + 1;
    return `<section class="cont k-cont" style="${hues(last)}"><span class="kc-a">${unitFlask(last.id, 1)}</span><div><p class="lbl over">Unit ${k} is finished</p><h2>More on its way</h2><p>Next: ${esc(UNITS[k]?.name ?? 'the rest')}</p><button class="btn" data-act="practice">Practise</button></div></section>`;
  }
  const u = unitOf(n.id);
  return `<section class="cont k-cont" style="${hues(u)}"><span class="kc-a">${unitFlask(u.id, u.lessons.indexOf(n) / u.lessons.length)}</span><div><p class="lbl over">Unit ${UNITS.indexOf(u) + 1} · lesson ${u.lessons.indexOf(n) + 1} of ${u.lessons.length}</p><h2>${esc(n.title)}</h2><div class="kc-go"><button class="btn" data-start="${n.id}">${s.xp ? 'Continue' : 'Begin'}</button><p>${lessonLine(n, l).replace('About ', '')}</p></div></div></section>`;
}
/** What the wheel has come to so far, in one line. */
const ROCK: Record<Stage | 'raw', string> = { raw: 'A rough stone', black: 'A black stone', white: 'A white stone', yellow: 'A pale yellow stone', red: 'A red stone' };
function soFar(l: LearnState): string {
  const done = workOf(l).done, met = metEls(done).filter(isEl).length;
  const ms = metalsMet(done).length, rock = stoneOf(done);
  const os = opsMet(done).length;
  return done['w6-7'] ? 'The stone lights all four quarters' : os ? `${os} of 6 steps` : done['w5-6'] ? 'A red stone, glowing' : rock ? ROCK[rock] : done['w4-6'] ? 'Seven metals, gleaming' : ms === 7 ? 'All seven metals' : ms ? `${ms} of 7 metals` : done['w3-6'] ? 'Three lights at the centre' : done['w2-6'] ? 'Four quarters and four lights' : done['w1-7'] ? 'Four quarters, all awake' : met ? `${met} of 4 quarters awake` : 'A stone in four, still asleep';
}
function workHtml(l: LearnState): string {
  return `<div class="k-page"><section class="k-map"><p class="lbl k-sofar">${soFar(l)}</p><h1>The Work</h1><div class="w-wheel live">${wheelSvg({ ...mapOf(workOf(l).done), press: true, live: true, label: 'Your wheel. Press a quarter to read about it' })}</div></section>
    <div class="k-side">${contHtml(l)}${questLine(l)}</div>
    <div class="k-units">${UNITS.map((u, i) => unitHtml(u, i, l)).join('')}</div></div>`;
}

// ---------- the sheets ----------
let opener: HTMLElement | null = null;
function openSheet(html: string, focus = '[data-start], .btn, [data-close]') { sheet.innerHTML = html; sheet.hidden = false; ($(focus, sheet) ?? $('[data-close]', sheet))?.focus({ preventScroll: true }); }
const shut = () => { if (sheet.hidden) return; if (sheet.querySelector('.hello')) keepWork((s) => { s.asked = true; }); sheet.hidden = true; sheet.innerHTML = ''; opener?.focus({ preventScroll: true }); };
function lessonSheet(x: Lesson, l: LearnState) {
  const s = workOf(l), open = opens(x.id, s), d = s.done[x.id], u = unitOf(x.id), k = u.lessons.indexOf(x), before = LESSONS[LESSONS.indexOf(x) - 1];
  openSheet(`<div class="sh-in les" style="${hues(u)}" role="dialog" aria-modal="true" aria-label="${esc(x.title)}">${CLOSE}<span class="k-sh">${picSvg(x.pic)}</span>
    <div><p class="lbl over">Unit ${UNITS.indexOf(u) + 1} · ${k + 1} of ${u.lessons.length}</p><h2>${esc(x.title)}</h2><p class="teach">${open ? esc(x.about) : `Finish “${esc(before.title)}” first, and this one opens.`}</p>
    ${open ? `<p class="keys-l">Adds: ${esc(x.lights)}</p>` : ''}${d?.n ? `<p class="keys-l">${lessonLine(x, l)} · played ${d.n === 1 ? 'once' : `${d.n} times`}</p>` : ''}${open && ENDS.includes(x.id) && !d ? `<p class="keys-l">Finishing the unit: +${unitXp(ENDS.indexOf(x.id) + 1)} XP</p>` : ''}${open ? `<button class="btn" data-start="${x.id}">${d?.n ? 'Play again' : 'Start'}</button>` : ''}</div></div>`);
}
const STAGE = { unmet: 'Not met yet', met: 'Met', colour: 'In colour', gold: 'Full light' } as const;
const stageE = (l: LearnState, e: Any) => { if (!metEls(workOf(l).done).includes(e)) return 'unmet'; const g = stageOf(workOf(l).known[`el-${e}`]); return g === 'unmet' ? 'met' : g; };
const stageQ = (l: LearnState, q: Qual) => { const g = stageOf(workOf(l).known[`ql-${q}`]); return g === 'unmet' ? 'met' : g; };
const stageOp = (l: LearnState, k: Op) => { const g = stageOf(workOf(l).known[`op-${k}`]); return g === 'unmet' ? 'met' : g; };
const stageS = (l: LearnState, k: Stage) => { const g = stageOf(workOf(l).known[`st-${k}`]); return g === 'unmet' ? 'met' : g; };
const stageM = (l: LearnState, m: Metal) => { const g = stageOf(workOf(l).known[`mt-${m}`]); return g === 'unmet' ? 'met' : g; };
const stageK = (l: LearnState, k: Key) => { const g = stageOf(workOf(l).known[`ky-${k}`]); return g === 'unmet' ? 'met' : g; };
const stageP = (l: LearnState, p: Prin) => { const g = stageOf(workOf(l).known[`pr-${p}`]); return g === 'unmet' ? 'met' : g; };
const SPIRIT = { line: 'It is found in all four of the other elements.', facts: [['Also called', 'Aether, or the quintessence'], ['Stands', 'At the centre of your wheel'], ['On the star', 'The point at the top']] as [string, string][] };
/** Reading about one element. What it is like in excess is told once that lesson is finished. */
function elementSheet(e: Any, l: LearnState) {
  const g = stageE(l, e), done = workOf(l).done, from = LESSONS.find((x) => x.els?.includes(e))!, hue = HUE[e];
  if (g === 'unmet') { openSheet(`<div class="sh-in les k-sphere" role="dialog" aria-modal="true" aria-label="Not met yet">${CLOSE}<span class="w-one">${flaskPic(e, 'glass')}</span><div><h2>Not met yet</h2><p class="teach">You will meet this one in “${esc(from.title)}”.</p></div></div>`, '[data-close]'); return; }
  const rows: [string, string][] = isEl(e) ? [['What it does', FACTS[e].does], ...(done['w2-3'] ? [['Made of', madeOf(e)[0].toUpperCase() + madeOf(e).slice(1)]] as [string, string][] : []), ['In us', FACTS[e].us], ['Opposite', nameOf(OPPOSITE[e])], ...(done['w1-5'] ? [['Too much', FACTS[e].much], ['Too little', FACTS[e].little]] as [string, string][] : []), ...(done['w2-5'] ? [['Temperament', TEMPERS[e].name]] as [string, string][] : []), ...(done['w3-4'] ? [['Goes with', `${nameOf(prinOf(e))}, the ${PRINCIPLES[prinOf(e)].part.toLowerCase()}`]] as [string, string][] : [])] : [...SPIRIT.facts, ...(done['w3-4'] ? [['Around it', 'Sulphur, Mercury and Salt']] as [string, string][] : [])];
  openSheet(`<div class="sh-in les k-sphere" style="--c:${hue};--uc:${hue};--ub:${hue}" role="dialog" aria-modal="true" aria-label="${nameOf(e)}">${CLOSE}<span class="w-one live">${flaskPic(e, 'lit', true)}</span>
    <div><p class="lbl over">${e === 'spirit' ? 'The fifth element' : 'Element'}</p><h2>${nameOf(e)}</h2><p class="teach">${isEl(e) ? FACTS[e].line : SPIRIT.line}</p>${isEl(e) && signsKnown(done) ? `<p class="w-how">${signSvg(e)}<span>${FACTS[e].sign}</span></p>` : ''}<dl class="k-facts">${rows.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl><p class="keys-l">${STAGE[g]}</p><a class="btn ghost" href="./#p=alchemy&g=elements/${e}">Read more about ${nameOf(e)}</a></div></div>`, '.btn, [data-close]');
}
/** The place at the centre: the Stone's, and until then Spirit's. */
function stoneSheet(l: LearnState) {
  const done = workOf(l).done, rock = stoneOf(done);
  if (rock) { openSheet(`<div class="sh-in les k-sphere" style="--c:${SHUE[rock]};--uc:${SHUE[rock]};--ub:${SHUE[rock]}" role="dialog" aria-modal="true" aria-label="${ROCK[rock]}">${CLOSE}<span class="w-one">${stonePic(rock)}</span><div><p class="lbl over">The centre</p><h2>${ROCK[rock]}</h2><p class="teach">${rock === 'raw' ? 'It is rough, and has no colour yet. It takes a new one with each lesson of the four colours.' : COLOUR[rock].line}</p><p class="teach small">This is not the Philosopher’s Stone yet. You make that at the end of the course.</p></div></div>`, '[data-close]'); return; }
  if (metEls(workOf(l).done).includes('spirit')) { elementSheet('spirit', l); return; }
  openSheet(`<div class="sh-in les k-sphere" role="dialog" aria-modal="true" aria-label="The centre">${CLOSE}<span class="w-one">${flaskPic('spirit', 'glass')}</span><div><h2>The centre</h2><p class="teach">This is the place for the Philosopher’s Stone, which you make at the end of the course.</p></div></div>`, '[data-close]');
}
function welcome() {
  openSheet(`<div class="sh-in les hello" style="${hues(UNITS[0])}" role="dialog" aria-modal="true" aria-label="Welcome to the Work"><span class="k-sh">${wheelSmall({ base: 'lit' })}</span>
    <div><p class="lbl over">Welcome</p><h2>The Work</h2><p class="teach">Learn alchemy a few minutes at a time. You start with Hermes and Thoth, and with seven simple ideas about how things move. Then you wake an old stone wheel, and work your way to the Philosopher’s Stone.</p>
    <p class="teach small">This is alchemy as history and symbol. There is nothing here to mix or heat at home.</p><button class="btn" data-hello>Begin</button></div></div>`);
}
sheet.addEventListener('click', (e) => {
  const t = e.target as HTMLElement, b = t.closest<HTMLElement>('button, a');
  if (b?.dataset.start) { shut(); sfx.tap(); go(b.dataset.start); return; }
  if (t === sheet || b?.hasAttribute('data-close') || b?.hasAttribute('data-hello')) shut();
});
addEventListener('keydown', (e) => { if (e.key === 'Escape' && !sheet.hidden) shut(); });

// ---------- the other tabs ----------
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
  const s = workOf(l), ok = canPractise(s.done), met = metEls(s.done), only = ok && !s.done['w1-3'];   // until the elements are begun, the page is on the seven principles
  const list = ok ? growing(desk.show(), s.known) : [], glow = list.map((x) => { const t = thing(x), g = stageOf(s.known[x]); return `<li style="--c:${t.hue}"><span>${t.pic}</span><b>${t.name}</b>${pips(g === 'unmet' ? 'met' : g)}</li>`; });
  return `<section class="pane k-pane"><p class="lbl over">${ok ? 'Eight questions' : 'Not open yet'}</p><h1>Practice</h1><span class="w-prac live">${only ? keysSvg() : wheelSvg({ live: true, base: 'glass', tint: ELS.filter((e) => met.includes(e) && stageE(l, e) === 'met'), lit: ELS.filter((e) => ['colour', 'gold'].includes(stageE(l, e))), spirit: met.includes('spirit'), label: 'Your wheel. The brighter a vessel, the better you know it' })}</span>
    ${ok ? `<p class="teach">A short round from what you have learned so far.</p><button class="btn" data-act="practice">Practise</button>${glow.length ? `<h2 class="g-name">Ready to grow brighter</h2><ul class="k-need${list.every((x) => x.startsWith('el-')) ? '' : ' wide'}">${glow.join('')}</ul>` : ''}` : '<p class="teach">Finish the seven principles, or the first three lessons on the elements, and a short practice round opens here.</p><a class="btn" href="#work">To the Work</a>'}</section>`;
}
function elementsHtml(l: LearnState): string {
  const met = metEls(workOf(l).done);
  return `<section class="pane k-pane wide"><p class="lbl over">${met.length} of 5 met</p><h1>Elements</h1><p class="teach">Get an element right in lessons and practice, and it grows brighter.</p>
    <ul class="w-els">${ALL.map((e) => { const g = stageE(l, e), ok = g !== 'unmet'; return `<li><button class="k-sp ${g}" data-e="${e}" style="--c:${HUE[e]};--g:${HUE[e]}"><span class="w-one">${flaskPic(e, ok ? 'lit' : 'glass')}</span><b>${ok ? nameOf(e) : 'Not met yet'}</b><small>${ok ? (isEl(e) ? FACTS[e].does : 'Joins the other four') : e === 'spirit' ? 'The fifth element' : 'One of the four'}</small>${ok ? `<em>${pips(g)}${STAGE[g]}</em>` : ''}</button></li>`; }).join('')}</ul>${qualsHtml(l)}${prinsHtml(l)}${metalsHtml(l)}${stagesHtml(l)}${opsHtml(l)}</section>`;
}
/** The operations, in the same way. */
const opsHtml = (l: LearnState) => { const s = workOf(l), met = opsMet(s.done); return met.length ? `<h2 class="g-name">The operations</h2><ul class="w-quals stages opers">${OPS.map((k) => (met.includes(k) ? `<li style="--c:${OHUE[k]}">${opPic(k)}<b>${OP[k].name}</b><small>${OP[k].does}</small><em>${OP[k].sign}<br>Card: ${OP[k].card}</em>${pips(stageOp(l, k))}</li>` : `<li class="off">${opPic(k)}<b>Not met yet</b></li>`)).join('')}</ul>` : ''; };
/** The four colours, in the same way. */
const stagesHtml = (l: LearnState) => { const s = workOf(l), met = stagesMet(s.done); return s.done['w5-1'] ? `<h2 class="g-name">The four colours</h2><ul class="w-quals stages">${STAGES.map((k) => (met.includes(k) ? `<li style="--c:${SHUE[k]}">${eggPic(k)}<b>${COLOUR[k].name}</b><small>${COLOUR[k].does}</small><em>${COLOUR[k].metal ? `${METAL[COLOUR[k].metal!].name}. ` : ''}Card: ${COLOUR[k].card}</em>${pips(stageS(l, k))}</li>` : `<li class="off">${eggPic('raw')}<b>Not met yet</b></li>`)).join('')}</ul>` : ''; };
/** The seven metals, once their unit is begun; those still to come are left dark. */
const metalsHtml = (l: LearnState) => { const s = workOf(l), met = metalsMet(s.done); return s.done['w4-1'] ? `<h2 class="g-name">The seven metals</h2><ul class="w-quals metals">${METALS.map((m) => (met.includes(m) ? `<li style="--c:${MHUE[m]}">${metalPic(m)}<b>${METAL[m].name}</b><small>${METAL[m].us}</small><em>${METAL[m].planet[0].toUpperCase()}${METAL[m].planet.slice(1)}, ${METAL[m].day}</em>${pips(stageM(l, m))}</li>` : `<li class="off">${metalPic(m)}<b>Not met yet</b></li>`)).join('')}</ul>` : ''; };
/** The three principles, once the burning log has been seen. */
const prinsHtml = (l: LearnState) => (workOf(l).done['w3-1'] ? `<h2 class="g-name">The Three Essentials</h2><ul class="w-quals three">${PRINS.map((p) => `<li style="--c:${HUE[p]}">${flaskPic(p)}<b>${nameOf(p)}</b><small>${PRINCIPLES[p].does}</small><em>The ${PRINCIPLES[p].part.toLowerCase()}</em>${pips(stageP(l, p))}</li>`).join('')}</ul>` : '');
/** The qualities met so far, to look back at. */
function qualsHtml(l: LearnState): string {
  const met = qualsMet(workOf(l).done); if (!met.length) return '';
  return `<h2 class="g-name">${met.length > 2 ? 'The four qualities' : 'Two of the four qualities'}</h2><ul class="w-quals">${met.map((q) => `<li style="--c:${QHUE[q]}">${dropSvg(q)}<b>${QUALITIES[q].name}</b><small>${QUALITIES[q].does}</small><em>${QUALITIES[q].els.map(nameOf).join(' and ')}</em>${pips(stageQ(l, q))}</li>`).join('')}</ul>`;
}
const stairHtml = (on: boolean[], fresh: number[] = []) => `<div class="uw-stair k-stair" style="grid-template-columns:repeat(${on.length},1fr);gap:3px" role="img" aria-label="${on.filter(Boolean).length} of ${on.length} unit rewards earned">${on.map((x, i) => `<i class="${x ? 'on' : ''}${fresh.includes(i + 1) ? ' new' : ''}" style="--i:${i};--h:${(i + 1) / on.length}"><small>${i + 1}</small></i>`).join('')}</div>`;
/** Each rank has a flask of its own, from earth up to spirit. */
const RANK_FLASKS: Any[] = ['earth', 'water', 'air', 'fire', 'spirit'];
function rewardsHtml(l: LearnState): string {
  const s = workOf(l), v = levelInfo(l.xp), mine = levelOf(s.xp), rank = workRank(s.xp);
  return `<section class="pane k-pane wide"><p class="lbl over">Level ${v.level}</p><h1>${rank[1]}</h1><p class="teach">${rank[2]}</p>
    <div class="xpbar"><i style="transform:scaleX(${v.share.toFixed(3)})"></i></div><p class="lbl xpt">${v.need - v.into} XP to level ${v.level + 1}</p>
    <ol class="k-ranks">${WORK_RANKS.map(([n, name], i) => `<li class="${mine >= n ? 'on' : ''}${name === rank[1] ? ' now' : ''}" style="--c:${HUE[RANK_FLASKS[i]]}">${flaskPic(RANK_FLASKS[i], mine >= n ? 'lit' : 'glass')}<b>${name}</b><small>${n === 1 ? 'Start' : `${levelAt(n).toLocaleString('en')} XP`}</small></li>`).join('')}</ol>
    <p class="teach small">Your level counts everything you learn in Lumerian. This rank counts alchemy alone: ${s.xp.toLocaleString('en')} XP so far.</p>
    <h2 class="g-name">Today’s quests</h2><div class="quests in-pane"><ul>${questsHtml(l)}</ul><p class="lbl all3">${l.day.paid.length === 3 ? 'All three done' : `All three: +${ALL_QUESTS_XP} more`}</p></div>
    <h2 class="g-name">Unit rewards</h2><ol class="k-pay">${ENDS.map((id, i) => { const on = s.units.includes(id); return `<li class="${on ? 'on' : ''}" style="${hues(UNITS[i])}" aria-label="Unit ${i + 1}, ${on ? 'reward earned' : `${unitXp(i + 1)} XP`}">${unitFlask(UNITS[i].id, on ? 1 : 0)}<b>${on ? 'Earned' : `+${unitXp(i + 1)}`}</b></li>`; }).join('')}</ol>
    <a class="btn ghost" href="profile.html">Your profile and stats</a></section>`;
}
function draw(keep = false) {
  const l = read(); head(l); document.body.dataset.tab = tab; desk.clear();
  view.innerHTML = tab === 'work' ? workHtml(l) : tab === 'practice' ? practiceHtml(l) : tab === 'elements' ? elementsHtml(l) : rewardsHtml(l);
  view.classList.remove('in'); void view.offsetWidth; view.classList.add('in');
  if (!keep) scrollTo(0, 0);
}

// ---------- the table ----------
function openTable(o: { id: string | null; kind: Result['kind']; lesson?: Lesson }) {
  table.hidden = false; document.body.classList.add('playing'); void import('../achievements');
  const s = workOf(read()), u = o.id ? unitOf(o.id) : UNITS[0]; table.style.cssText = hues(u);
  const rounds = o.lesson ? roundFor(o.lesson, s, Math.random) : desk.take(); desk.clear();
  stopPlay = play({ host: table, kind: o.kind, id: o.id, rounds, quit: leaveTable, done: (r) => void settle(r) });
}
let came = false;   // the lesson was opened from this page, so leaving it goes back
function leaveTable() { stopPlay = null; if (came) { came = false; history.back(); } else location.hash = '#work'; }
function closeTable() { stopPlay?.(); stopPlay = null; if (table.hidden) return; table.hidden = true; table.innerHTML = ''; table.onclick = null; document.body.classList.remove('playing'); }

// ---------- what a round earned ----------
const count = (el: HTMLElement, to: number) => { if (still) { el.textContent = `+${to}`; return; } const t0 = performance.now(), step = (t: number) => { const k = Math.min(1, (t - t0) / 900); el.textContent = `+${Math.round(to * (1 - (1 - k) ** 3))}`; if (k < 1) requestAnimationFrame(step); }; requestAnimationFrame(step); };
const NEXT = '<button class="btn go">Continue</button>';
async function settle(r: Result) {
  stopPlay = null;
  const before = read(), firstTime = !!r.id && !workOf(before).done[r.id], p = loadProgress(), w: Reward = finishWork(p, r); save(p);
  const { checkBadges } = await import('../achievements'), got = checkBadges(), after = learnOf(p), was = workRank(workOf(before).xp)[1], now = workRank(workOf(after).xp)[1];
  const screens: (() => void)[] = [() => earned(r, w, firstTime)];
  if (w.units.length) screens.push(() => unitDone(w));
  if (levelOf(w.to) > levelOf(w.from) || was !== now) screens.push(() => levelUp(w, was !== now));
  if (got.length) for (const s of strikes(got)) screens.push(() => s(table, NEXT));
  const next = r.id ? nextFor(workOf(after)) : null;
  let i = 0;
  const step = () => {
    screens[i]();
    if (i === screens.length - 1) { const b = $('.go', table); if (next) b.outerHTML = `<button class="btn go" data-next="${next.id}"><span>Next: ${esc(next.title)}</span></button><button class="btn ghost go">Back to the Work</button>`; else b.textContent = 'Back to the Work'; }
    $('.go', table).focus({ preventScroll: true }); table.scrollTop = 0;
  };
  table.onclick = (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('.go'); if (!b) return;
    if (++i < screens.length) { step(); return; }
    table.onclick = null; sfx.tap();
    if (b.dataset.next) location.replace(`#l=${b.dataset.next}`); else leaveTable();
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
    <div class="xpbar"><i style="transform:scaleX(${v.share.toFixed(3)})"></i></div><p class="lbl xpt">Level ${v.level} · ${workRank(workOf(l).xp)[1]}</p>${NEXT}</div>`;
  sfx.done(); count($('.big-xp b', table), w.xp);
}
/** A unit finished: its flask fills to the top, over what was learned, the wheel so far, and what comes next. */
function unitDone(w: Reward) {
  const l = read(), s = workOf(l), n = w.units[w.units.length - 1], u = UNITS[n - 1], paid = w.units.reduce((a, k) => a + unitXp(k), 0), on = ENDS.map((id) => s.units.includes(id)), next = UNITS.slice(n).find((x) => x.lessons.length) ?? UNITS[n], [title, learned] = u.won ?? [u.name, u.line];
  table.innerHTML = `<div class="won unit-won k-fin" style="${hues(u)}"><div class="kf-art">${unitFlask(u.id, still ? 1 : 0.3)}</div>
    <p class="lbl over">Unit ${n} finished</p><h2>${esc(title)}</h2><p class="teach">${esc(learned)}</p><p class="big-xp"><b>+0</b> XP</p>${stairHtml(on, w.units)}
    <div class="kf-two"><div><span>${wheelSmall(mapOf(s.done))}</span><p><small class="lbl">Your wheel</small><b>${soFar(l).split(',')[0]}</b></p></div>
      ${next ? `<div style="${hues(next)}"><span>${unitFlask(next.id, 0)}</span><p><small class="lbl">Next</small><b>${esc(next.name)}</b></p></div>` : ''}</div>${NEXT}</div>`;
  const lev = table.querySelector<SVGGElement>('.kf-art .w-lev')!; void table.offsetWidth; lev.style.setProperty('--lv', '100');
  sfx.level(); count($('.big-xp b', table), paid);
}
function levelUp(w: Reward, rose: boolean) {
  const v = levelInfo(w.to), rank = workRank(workOf(read()).xp);
  table.innerHTML = `<div class="won level"><p class="lbl over">${rose ? 'A new rank' : 'Level up'}</p><p class="lv">${v.level}</p><h2>${rank[1]}</h2><p class="teach">${rose ? rank[2] : `${v.need} XP to the next level.`}</p>${NEXT}</div>`;
  sfx.level();
}

// ---------- the address: #work, #practice, #elements, #rewards, and #l=w1-1 for a lesson ----------
function route() {
  const h = location.hash.slice(1), l = read(), done = workOf(l).done; shut();
  if (h.startsWith('l=')) {
    const id = h.slice(2), les = lessonById(id);
    if (les && opens(id, workOf(l))) { closeTable(); openTable({ id, kind: les.kind, lesson: les }); return; }
    if (id === 'practice' && canPractise(done)) { closeTable(); openTable({ id: null, kind: 'practice' }); return; }
    location.replace('#work'); return;
  }
  const was = tab, played = !table.hidden; closeTable(); tab = TABS.includes(h as Tab) ? (h as Tab) : 'work';
  draw(shown && was === tab && !played); shown = true;
  if (!workOf(l).asked && !Object.keys(done).length) welcome();
}
addEventListener('hashchange', route);
const go = (h: string) => { came = true; location.hash = `#l=${h}`; };
/** A vessel on the wheel, or the place at its centre, has been pressed. */
const vesselAt = (t: Element) => t.closest<SVGGElement>('.w-wheel [role="button"]');
const openVessel = (g: SVGGElement) => { opener = g as unknown as HTMLElement; const k = g.dataset.el!; if (isEl(k)) elementSheet(k, read()); else stoneSheet(read()); };
view.addEventListener('click', (e) => {
  const t = e.target as Element, b = t.closest<HTMLElement>('button'), g = vesselAt(t);
  if (g) { sfx.tap(); openVessel(g); return; }
  if (!b) return; opener = b;
  if (b.dataset.start) { sfx.tap(); go(b.dataset.start); }
  else if (b.dataset.lesson) lessonSheet(lessonById(b.dataset.lesson)!, read());
  else if (b.dataset.e) elementSheet(b.dataset.e as Any, read());
  else if (b.dataset.act) go(b.dataset.act);
});
view.addEventListener('keydown', (e) => { const g = vesselAt(e.target as Element); if (g && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); openVessel(g); } });
view.addEventListener('toggle', (e) => { const f = e.target as HTMLDetailsElement; if (f.dataset?.unit) { if (f.open) opened.add(f.dataset.unit); else opened.delete(f.dataset.unit); } }, true);
$('.quiet-b').addEventListener('click', () => { setQuiet(!isQuiet()); head(read()); if (!isQuiet()) sfx.right(1); });
// a new day, or another tab's lesson, while this page was away
document.addEventListener('visibilitychange', () => { if (!document.hidden && table.hidden && sheet.hidden) draw(true); });
route();
wireBadges();
