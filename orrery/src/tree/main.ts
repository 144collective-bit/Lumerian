// The Tree: learning Kabbalah a few minutes at a time. The map is the Tree of Life, dark at first; each lesson lights more of it,
// from the foot to the crown. Lessons are played in play.ts, and what they earn is kept with the other courses' (state.ts).
import '@fontsource/cinzel/latin-400.css';
import '@fontsource/cinzel/latin-500.css';
import '@fontsource/cinzel/latin-600.css';
import '@fontsource/inter/latin-400.css';
import '@fontsource/inter/latin-500.css';
import '@fontsource/inter/latin-600.css';
import '../learn/learn.css';
import './tree.css';
import { StarField } from '../starfield';
import { loadProgress, save, dayKey, streak } from '../progress';
import { keepCourse, learnOf, openDay, levelInfo, levelOf, levelAt, unitXp, questById, treeOf, stageOf, QUEST_XP, ALL_QUESTS_XP, type LearnState, type Result, type Reward } from '../learn/state';
import { sfx, isQuiet, setQuiet } from '../learn/sfx';
import { badgeItem } from '../badges/medal';
import { strikes, wireBadges } from '../badges/show';
import { UNITS, LESSONS, ENDS, SPHERES, sphere, joined, lessonById, unitOf, nextLesson, isOpen, canPractise, buildPractice, mapOf, metSpheres, metLetters, metPaths, litSpheres, SCORED, deepSpheres, type Lesson, type Unit } from './course';
import { play, esc } from './play';
import { FITS, climb } from './arcana';
import { nameOf, signOfOwn, type Own } from './own';
import { CARRIES, LETTERS, LETTER_IDS, cardOf, letterPic, letterSvg, type LetterId } from './letters';
import { PATHS } from '../cards';
import { cardName, FACTS, PLURAL, court, PILLARS, WORLDS, pillarOf, worldOf } from './facts';
import { tarotOpts } from '../correspondences';
import { groundOf, hueOf, lampSvg, shades, treeSmall, treeSvg } from './lamps';
import { scene, sceneSmall } from './scenes';
import { TREE_RANKS, treeRank, finishTree, keepTree, omens } from './state';

const $ = <T extends HTMLElement = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector<T>(s)!;
const view = $('.view'), table = $('.play'), sheet = $('.sheet'), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
// The reader’s own choice, made in the main settings, of which court cards sit at the centre.
try { tarotOpts.knightsFixed = !!JSON.parse(localStorage.getItem('orrery.prefs') ?? '{}')?.knightsFixed; } catch { /* the usual setting */ }
document.body.insertAdjacentHTML('afterbegin', shades());
keepCourse('tree');
new StarField($<HTMLCanvasElement>('.atmo'), () => true).start();
const today = () => dayKey(new Date());
const read = (): LearnState => openDay(learnOf(loadProgress()), today(), 'tree');

// ---------- the learner's own three paths, needed from the last unit on ----------
let sky: typeof import('./mine') | null = null;
const needsSky = (done: Record<string, unknown>) => !!done['t9-6'];
async function loadSky(): Promise<boolean> { try { sky ??= await import('./mine'); return true; } catch { return false; } }
const mine = (l: LearnState): Own[] | undefined => { try { return sky && needsSky(treeOf(l).done) ? sky.myThree(l) : undefined; } catch { return undefined; } };
const myMap = (l: LearnState) => mapOf(treeOf(l).done, mine(l));
/** The three paths written out: what lights each, its letter and card, and the two lamps it joins. */
function ownRows(own: Own[]): string {
  return `<ul class="k-mine">${own.map((o, i) => { const t = LETTERS[o.k], [a, b] = climb(o.k); return `<li style="--c:${t.hue};--i:${i}"><img src="tarot/${cardOf(o.k)}.webp" alt=""/><span><small>${nameOf(o)}</small><b>${signOfOwn(o)}</b><i>${letterSvg(o.k, true)}${t.name}, ${cardName(cardOf(o.k))}</i><i>${lampSvg(a)}${sphere(a).name}${lampSvg(b)}${sphere(b).name}</i></span></li>`; }).join('')}</ul>`;
}
const askBirth = (own: Own[]) => (own.every((o) => o.yours) ? '' : `<p class="teach small">${own.some((o) => o.yours) ? 'What your birth details do not tell yet is taken from the sky now.' : 'These come from the sky now.'} <a href="wheel.html#sky">Add your birth details</a> under Astrology to make them yours. It is optional, and they stay private.</p>`);
function ownHtml(l: LearnState): string {
  const own = mine(l)?.filter((_, i) => treeOf(l).done[`t10-${i + 1}`]); if (!own?.length) return '';
  return `<section class="k-own"><h2>${own.every((o) => o.yours) ? 'Your own Tree' : 'The Tree and the sky'}</h2>${ownRows(own)}${askBirth(own)}</section>`;
}

// ---------- the head and the tabs ----------
type Tab = 'tree' | 'practice' | 'spheres' | 'rewards';
const TABS: Tab[] = ['tree', 'practice', 'spheres', 'rewards'];
let tab: Tab = 'tree', shown = false, stopPlay: (() => void) | null = null;
const FLAME = '<svg viewBox="0 0 20 24" aria-hidden="true"><path d="M10 1c1 4 6 6.500 6 13a6 6 0 0 1-12 0c0-3 1.500-4.500 2.500-6.500C7.500 9 8 10 8.500 11 10 8.500 10.500 5 10 1z"/></svg>';
const BELL = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.500v5h3.500L12 19V5L7.500 9.500zM15.500 9a4 4 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11"/></svg>';
const BELL_OFF = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.500v5h3.500L12 19V5L7.500 9.500zM16 9.500l5 5M21 9.500l-5 5"/></svg>';
const TICK = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8.500l3.200 3L13 4.500"/></svg>';
const CHEV = '<svg class="uf-c" viewBox="0 0 16 16" aria-hidden="true"><path d="M4 6l4 4 4-4"/></svg>';
const CLOSE = '<button type="button" class="pl-x" data-close aria-label="Close"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 4l12 12M16 4L4 16"/></svg></button>';
function head(l: LearnState) {
  const v = levelInfo(l.xp), s = streak(today(), loadProgress()), rank = treeRank(treeOf(l).xp)[1];
  $('.rank').innerHTML = `<span class="ring" style="--k:${v.share.toFixed(3)}"><b>${v.level}</b></span><span class="r-txt"><b>${rank}</b><small>${v.into} / ${v.need} XP</small></span>`;
  $('.rank').setAttribute('aria-label', `Level ${v.level}, ${rank}: ${v.into} of ${v.need} XP to the next level`);
  const f = $('.flame'); f.classList.toggle('lit', s.today); f.innerHTML = `${FLAME}<b>${s.count}</b>`; f.setAttribute('aria-label', `${s.count} day streak${s.today ? ', practised today' : ''}`); f.title = s.today ? 'Practised today' : 'Finish a round today to keep your streak';
  $('.quiet-b').setAttribute('aria-pressed', String(!isQuiet())); $('.quiet-b').innerHTML = isQuiet() ? BELL_OFF : BELL;
  document.querySelectorAll<HTMLElement>('.tabs a').forEach((a) => { if (a.dataset.tab === tab) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
}

// ---------- the Tree ----------
function lessonLine(x: Lesson, l: LearnState): string {
  const done = treeOf(l).done, d = done[x.id];
  if (d?.n) return d.best >= 1 ? 'Without a mistake' : `Best ${Math.round(d.best * 100)}%`;
  return !isOpen(x.id, done) ? 'Locked' : x.kind === 'boss' ? `${x.build(Math.random).filter(SCORED).length} questions` : 'About 3 minutes';
}
const hues = (u: Unit) => `--uc:${u.hue[0]};--ub:${u.hue[1]}`;
/** The units opened by hand, which stay open when the page is drawn again. */
const opened = new Set<string>();
/** The lessons of a unit, each a lantern with its own small Tree, left and right in turn along a beam of light. */
function trailHtml(u: Unit, l: LearnState, next: Lesson | null): string {
  const done = treeOf(l).done;
  return `<ol class="k-les">${u.lessons.map((x, k) => {
    const d = done[x.id], open = isOpen(x.id, done), here = next?.id === x.id, a = k % 2 ? 78 : 22, end = k === u.lessons.length - 1;
    return `<li class="${a < 50 ? 'lf' : 'rt'}" style="--x:${a}">${end ? '' : `<svg class="k-way${d ? ' lit' : ''}" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M${a} 0L${100 - a} 100"/></svg>`}<button class="k-row ${d ? 'done' : open ? 'open' : 'shut'}${here ? ' here' : ''}${d && d.best >= 1 ? ' full' : ''} ${x.kind}" data-lesson="${x.id}" aria-label="${esc(x.title)}${d ? ', finished' : open ? ', open' : ', locked'}"><span class="k-n">${treeSmall(x.pic)}${d ? `<i class="k-tick">${TICK}</i>` : ''}</span><span class="k-t"><b>${esc(x.title)}</b>${open ? `<small>${lessonLine(x, l)}</small>` : ''}${here ? '<i class="s-go lbl">Start</i>' : ''}</span></button></li>`; }).join('')}</ol>`;
}
/** A unit. The one being learned stands open; a finished one is folded to a line; and one still to be written is only named. */
function unitHtml(u: Unit, i: number, l: LearnState): string {
  const done = treeOf(l).done, n = u.lessons.length, got = u.lessons.filter((x) => done[x.id]).length, next = nextLesson(done), whole = n > 0 && got === n, clean = whole && u.lessons.every((x) => done[x.id].best >= 1);
  const face = (words: string) => `<span class="uf-a">${sceneSmall(u.id, got === n && n > 0)}</span><span class="uf-t"><small>Unit ${i + 1}${words}</small><b role="heading" aria-level="2">${esc(u.name)}</b>${n ? '' : `<i>${esc(u.line)}</i>`}</span>`;
  if (!n) return `<div class="u-fold soon" style="${hues(u)}"><div class="uf-s">${face(' · on its way')}</div></div>`;
  const pay = `<span class="u-pay${whole ? ' got' : ''}">${whole ? `${TICK}${unitXp(i + 1)} XP earned` : `Finish it for +${unitXp(i + 1)} XP`}</span>`, rows = trailHtml(u, l, next);
  if (next && unitOf(next.id) === u) return `<section class="unit now" style="${hues(u)}"><header class="u-head"><span class="u-art">${scene(u.id, got / n)}</span><span class="lbl">Unit ${i + 1} · ${got} of ${n}</span><h2>${esc(u.name)}</h2><p>${esc(u.line)}</p>${pay}</header>${rows}</section>`;
  return `<details class="u-fold${whole ? ' whole' : ''}" style="${hues(u)}" data-unit="${u.id}"${opened.has(u.id) ? ' open' : ''}><summary>${face(` · <span class="uf-n">${whole ? `${TICK}<i>${clean ? 'Perfect' : 'Finished'}</i>` : `<i>${n} lessons</i>`}</span>`)}${CHEV}</summary><div class="uf-in"><p>${esc(u.line)}</p>${pay}${rows}</div></details>`;
}
const questsHtml = (l: LearnState) => l.day.q.map((id) => { const q = questById(id), at = Math.min(q.goal, q.of(l.day)), on = l.day.paid.includes(id); return `<li class="${on ? 'on' : ''}"><span class="q-ring" style="--k:${on ? 1 : at / q.goal}">${on ? TICK : ''}</span><span class="q-txt"><b>${q.name}</b><small>${on ? 'Done' : `${at} of ${q.goal}`}</small></span><i class="lbl">+${QUEST_XP}</i></li>`; }).join('');
/** The day's quests on one line: how far along each is, and the next one to do. All three are told in full under Rewards. */
function questLine(l: LearnState): string {
  const q = l.day.q.map((id) => ({ q: questById(id), on: l.day.paid.includes(id) })), next = q.find((x) => !x.on);
  return `<a class="k-q3" href="#rewards"><span class="k-q3r" aria-hidden="true">${q.map((x) => `<i class="q-ring${x.on ? ' on' : ''}" style="--k:${x.on ? 1 : Math.min(x.q.goal, x.q.of(l.day)) / x.q.goal}">${x.on ? TICK : ''}</i>`).join('')}</span><span><b>Today’s quests</b><small>${next ? next.q.name : 'All three done'}</small></span><em>${l.day.paid.length} of 3</em></a>`;
}
function contHtml(l: LearnState): string {
  const s = treeOf(l), n = nextLesson(s.done), written = UNITS.filter((u) => u.lessons.length).length;
  if (!n && written === UNITS.length) return `<section class="cont k-cont" style="${hues(UNITS[9])}"><span class="kc-a">${sceneSmall('t10', true)}</span><div><p class="lbl over">All ten units finished</p><h2>The whole Tree</h2><p>Practise now and then to keep it bright</p><button class="btn" data-act="practice">Practise</button></div></section>`;
  if (!n) return `<section class="cont k-cont"><div><p class="lbl over">Unit ${written} is finished</p><h2>More on its way</h2><p>Next: ${esc(UNITS[written]?.name ?? 'the rest')}</p></div><button class="btn" data-act="practice">Practise</button></section>`;
  const u = unitOf(n.id);
  return `<section class="cont k-cont" style="${hues(u)}"><span class="kc-a">${scene(u.id, u.lessons.indexOf(n) / u.lessons.length)}</span><div><p class="lbl over">Unit ${UNITS.indexOf(u) + 1} · lesson ${u.lessons.indexOf(n) + 1} of ${u.lessons.length}</p><h2>${esc(n.title)}</h2><div class="kc-go"><button class="btn" data-start="${n.id}">${s.xp ? 'Continue' : 'Begin'}</button><p>${lessonLine(n, l).replace('About ', '')}</p></div></div></section>`;
}
const NUMBER = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'];
/** What the Tree has come to so far, in one line. */
function soFar(l: LearnState): string {
  const done = treeOf(l).done, met = metSpheres(done).length, lit = litSpheres(done).length;
  if (lit === 10) return 'All ten lamps lit';
  if (lit) return `${NUMBER[lit]} of ten lamps lit`;
  return met ? `${met} of 10 spheres met` : 'Ten lamps, waiting to be lit';
}
function treeHtml(l: LearnState): string {
  const f = myMap(l);
  return `<div class="k-page"><section class="k-map"><p class="lbl k-sofar">${soFar(l)}</p><h1>The Tree</h1><div class="k-tree">${treeSvg({ ...f, press: true, label: 'Your Tree of Life. Press a lamp to read about it' })}</div></section>
    <div class="k-side">${contHtml(l)}${ownHtml(l)}${questLine(l)}</div>
    <div class="k-units">${UNITS.map((u, i) => unitHtml(u, i, l)).join('')}</div></div>`;
}

// ---------- the sheets ----------
let opener: HTMLElement | null = null;
function openSheet(html: string, focus = '[data-start], .btn, [data-close]') { sheet.innerHTML = html; sheet.hidden = false; ($(focus, sheet) ?? $('[data-close]', sheet))?.focus({ preventScroll: true }); }
const shut = () => { if (sheet.hidden) return; if (sheet.querySelector('.hello')) keepTree((s) => { s.asked = true; }); sheet.hidden = true; sheet.innerHTML = ''; opener?.focus({ preventScroll: true }); };
function lessonSheet(x: Lesson, l: LearnState) {
  const s = treeOf(l), open = isOpen(x.id, s.done), d = s.done[x.id], u = unitOf(x.id), k = u.lessons.indexOf(x), before = LESSONS[LESSONS.indexOf(x) - 1];
  openSheet(`<div class="sh-in les" style="${hues(u)}" role="dialog" aria-modal="true" aria-label="${esc(x.title)}">${CLOSE}<span class="k-sh">${treeSmall(x.pic, open)}</span>
    <div><p class="lbl over">Unit ${UNITS.indexOf(u) + 1} · ${k + 1} of ${u.lessons.length}</p><h2>${esc(x.title)}</h2><p class="teach">${open ? esc(x.about) : `Finish “${esc(before.title)}” first, and this one opens.`}</p>
    ${open ? `<p class="keys-l">Adds to your Tree: ${esc(x.lights)}</p>` : ''}${d?.n ? `<p class="keys-l">${lessonLine(x, l)} · played ${d.n === 1 ? 'once' : `${d.n} times`}</p>` : ''}${open && ENDS.includes(x.id) && !d ? `<p class="keys-l">Finishing the unit: +${unitXp(ENDS.indexOf(x.id) + 1)} XP</p>` : ''}${open ? `<button class="btn" data-start="${x.id}">${d?.n ? 'Play again' : 'Start'}</button>` : ''}</div></div>`);
}
const STAGE = { unmet: 'Not met yet', met: 'Met', colour: 'In colour', gold: 'Full light' } as const;
const stageN = (l: LearnState, n: number) => (metSpheres(treeOf(l).done).includes(n) ? stageOf(treeOf(l).known[`sphere-${n}`]) : 'unmet');
/** What belongs to a sphere, once its own lesson is finished. */
function factsHtml(n: number, l: LearnState): string {
  if (!deepSpheres(treeOf(l).done).includes(n)) return '';
  const f = FACTS[n], c = court(n), rows: [string, string][] = [[[10, 2, 1].includes(n) ? 'Holds' : 'Planet', f.planet], ['Strength', f.strength], ['Shadow', f.shadow || 'None'], ['Archangel', f.angel], ['Tarot cards', `The four ${PLURAL[n]}`], ...(c && (n < 10 || treeOf(l).done['t4-5']) ? [['Court cards', `The four ${c.name}`] as [string, string]] : []), ...(mapOf(treeOf(l).done).pillars!.includes(pillarOf(n)) ? [['Pillar', PILLARS[pillarOf(n)].short.replace('The m', 'M')] as [string, string]] : []), ...(mapOf(treeOf(l).done).worlds!.includes(worldOf(n)) ? [['World', WORLDS[worldOf(n)].name] as [string, string]] : [])];
  return `<dl class="k-facts">${rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>`;
}
function sphereSheet(n: number, l: LearnState) {
  const s = sphere(n), g = stageN(l, n), met = g !== 'unmet';
  const from = LESSONS.find((x) => x.spheres?.includes(n))!;
  openSheet(`<div class="sh-in les k-sphere" style="--uc:${groundOf(n)};--ub:${groundOf(n)};--c:${hueOf(n)}" role="dialog" aria-modal="true" aria-label="${met ? s.name : `Lamp ${n}`}">${CLOSE}<span class="k-lamp">${lampSvg(n, met ? 'lit' : 'glass')}</span>
    <div><p class="lbl over">Sphere ${n}${met ? ` · say “${s.say}”` : ''}</p><h2>${met ? s.name : 'Not met yet'}</h2>${met ? `<p class="k-mean">${s.meaning}</p><p class="teach">${s.line}</p><p class="keys-l">${joined(n).length} paths, to ${joined(n).map((k) => sphere(k).name).join(', ')}</p>${factsHtml(n, l)}<p class="keys-l">${STAGE[g]}</p><a class="btn ghost" href="kabbalah.html#${s.name.toLowerCase()}">Read more about ${s.name}</a>` : `<p class="teach">You will meet this one in “${esc(from.title)}”.</p>`}</div></div>`, '.btn, [data-close]');
}
const stageL = (l: LearnState, k: LetterId) => (metLetters(treeOf(l).done).includes(k) ? stageOf(treeOf(l).known[`letter-${k}`]) : 'unmet');
function letterSheet(k: LetterId, l: LearnState) {
  const t = LETTERS[k], g = stageL(l, k), p = PATHS[t.n], from = LESSONS.find((x) => x.runes?.includes(k))!;
  if (g === 'unmet') { openSheet(`<div class="sh-in les k-sphere" role="dialog" aria-modal="true" aria-label="A letter not met yet">${CLOSE}<span class="k-big">${letterSvg(k)}</span><div><h2>Not met yet</h2><p class="teach">You will meet this one in “${esc(from.title)}”.</p></div></div>`, '[data-close]'); return; }
  const rows: [string, string][] = [['Means', t.means], [CARRIES[t.kind], t.of], ['Tarot card', cardName(cardOf(k))], ['Path', `${sphere(p.from).name} to ${sphere(p.to).name}`], ['Number', String(t.value)], ['Sound', t.sound]];
  openSheet(`<div class="sh-in les k-sphere k-letter" style="${hues(UNITS[t.kind === 'single' ? 7 : 6])}" role="dialog" aria-modal="true" aria-label="${t.name}">${CLOSE}<span class="k-meets still">${letterPic(k)}</span>
    <div><p class="lbl over">A ${t.kind} letter · say “${t.say}”</p><h2>${t.name}</h2><p class="teach">${t.look}</p>${metPaths(treeOf(l).done).includes(k) ? `<p class="teach"><b>${cardName(cardOf(k))}.</b> ${FITS[k].why}</p>` : ''}<dl class="k-facts">${rows.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl><p class="keys-l">${STAGE[g]}</p><a class="btn ghost" href="kabbalah.html#${k}">Read more about ${t.name}</a></div></div>`, '.btn, [data-close]');
}
function welcome() {
  openSheet(`<div class="sh-in les hello" style="${hues(UNITS[0])}" role="dialog" aria-modal="true" aria-label="Welcome to the Tree"><span class="k-sh">${treeSmall({ base: 'lit', paths: true })}</span>
    <div><p class="lbl over">Welcome</p><h2>The Tree</h2><p class="teach">Learn Kabbalah a few minutes at a time. You start at the foot of the Tree of Life, in the everyday world, and climb to its crown, lighting ten lamps on the way.</p>
    <p class="teach small">This course follows the Hermetic Qabalah of the Golden Dawn, the tradition that joins the Tree to tarot and astrology. Jewish Kabbalah is older, and a religious tradition of its own.</p><button class="btn" data-hello>Begin</button></div></div>`);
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
function practiceHtml(l: LearnState): string {
  const s = treeOf(l), done = s.done, ok = canPractise(done), met = metSpheres(done), bright = met.filter((n) => ['colour', 'gold'].includes(stageN(l, n)));
  const all = [...met.map((n) => ({ key: `sphere-${n}`, name: sphere(n).name, hue: hueOf(n), art: lampSvg(n), g: stageN(l, n) })), ...metLetters(done).map((k) => ({ key: `letter-${k}`, name: LETTERS[k].name, hue: LETTERS[k].hue, art: letterSvg(k, true), g: stageL(l, k) }))];
  const weak = all.filter((x) => x.g !== 'gold').sort((a, b) => (s.known[a.key]?.b ?? 0) - (s.known[b.key]?.b ?? 0)).slice(0, 4);
  return `<section class="pane k-pane"><p class="lbl over">${ok ? 'Eight questions' : 'Not open yet'}</p><h1>Practice</h1><span class="k-prac">${treeSmall({ base: 'glass', lit: bright, tint: met.filter((n) => !bright.includes(n)), paths: true })}</span>
    ${ok ? `<p class="teach">A short round from what you have learned so far, ending with a Tree to build.</p><button class="btn" data-act="practice">Practise</button>${weak.length ? `<h2 class="g-name">Ready to grow brighter</h2><ul class="k-need">${weak.map((x) => `<li style="--c:${x.hue}"><span>${x.art}</span><b>${x.name}</b>${pips(x.g)}</li>`).join('')}</ul>` : '<p class="teach small">Everything you have met is at full light.</p>'}` : '<p class="teach">Finish the first two lessons, and a short practice round opens here.</p><a class="btn" href="#tree">To the Tree</a>'}</section>`;
}
/** The light round a letter: its own colour, but violet where that is a pale yellow, which would turn the glass gold. */
const coolOf = (hue: string) => { const [r, g, b] = hue.split(',').map(Number); return r > 170 && g > 200 && b < 180 ? '150,146,255' : hue; };
const FAMILIES: [kind: 'mother' | 'double' | 'single', name: string, holds: string][] = [['mother', 'Three mothers', 'One each for fire, water and air'], ['double', 'Seven doubles', 'One each for the old planets'], ['single', 'Twelve singles', 'One each for the signs of the zodiac']];
function spheresHtml(l: LearnState): string {
  const met = metSpheres(treeOf(l).done).length, letters = metLetters(treeOf(l).done);
  return `<section class="pane k-pane wide"><p class="lbl over">${met} of 10 met</p><h1>Spheres</h1><p class="teach">From the crown to the foot. Get a sphere right in lessons and practice, and its lamp grows brighter.</p>
    <ul class="k-spheres">${SPHERES.map((s) => { const g = stageN(l, s.n), ok = g !== 'unmet'; return `<li><button class="k-sp ${g}" data-sphere="${s.n}" style="--c:${hueOf(s.n)};--g:${groundOf(s.n)}"><span class="sp-l">${lampSvg(s.n, ok ? 'lit' : 'glass')}</span><b>${ok ? s.name : 'Not met yet'}</b><small>${ok ? s.meaning : `Lamp ${s.n} from the top`}</small>${ok ? `<em>${pips(g)}${STAGE[g]}</em>` : ''}</button></li>`; }).join('')}</ul>
    <h2 class="k-h">Letters</h2><p class="lbl k-lm">${letters.length} of 22 met</p>
    ${FAMILIES.map(([kind, name, holds]) => `<div class="k-fam"><h3>${name}</h3><p>${holds}</p><ul class="k-runes">${LETTER_IDS.filter((k) => LETTERS[k].kind === kind).map((k) => { const g = stageL(l, k), ok = g !== 'unmet'; return `<li><button class="${g}" data-rune="${k}" style="--c:${LETTERS[k].hue};--g:${coolOf(LETTERS[k].hue)}" aria-label="${ok ? `${LETTERS[k].name}, ${LETTERS[k].means}. ${STAGE[g]}` : 'A letter not met yet'}">${letterSvg(k, ok)}${ok ? `<b>${LETTERS[k].name}</b>${pips(g)}` : ''}</button></li>`; }).join('')}</ul></div>`).join('')}</section>`;
}
const stairHtml = (on: boolean[], fresh: number[] = []) => `<div class="uw-stair k-stair" role="img" aria-label="${on.filter(Boolean).length} of ${on.length} unit rewards earned">${on.map((x, i) => `<i class="${x ? 'on' : ''}${fresh.includes(i + 1) ? ' new' : ''}" style="--i:${i};--h:${(i + 1) / on.length}"><small>${i + 1}</small></i>`).join('')}</div>`;
/** Each rank has a lamp of its own, from the ground up to the crown. */
const RANK_LAMPS = [10, 9, 7, 4, 1];
function rewardsHtml(l: LearnState): string {
  const s = treeOf(l), v = levelInfo(l.xp), mine = levelOf(s.xp), rank = treeRank(s.xp);
  return `<section class="pane k-pane wide"><p class="lbl over">Level ${v.level}</p><h1>${rank[1]}</h1><p class="teach">${rank[2]}</p>
    <div class="xpbar"><i style="transform:scaleX(${v.share.toFixed(3)})"></i></div><p class="lbl xpt">${v.need - v.into} XP to level ${v.level + 1}</p>
    <ol class="k-ranks">${TREE_RANKS.map(([n, name], i) => `<li class="${mine >= n ? 'on' : ''}${name === rank[1] ? ' now' : ''}" style="--c:${hueOf(RANK_LAMPS[i])}">${lampSvg(RANK_LAMPS[i], mine >= n ? 'lit' : 'glass')}<b>${name}</b><small>${n === 1 ? 'Start' : `${levelAt(n).toLocaleString('en')} XP`}</small></li>`).join('')}</ol>
    <p class="teach small">Your level counts everything you learn in Lumerian. This rank counts Kabbalah alone: ${s.xp.toLocaleString('en')} XP so far.</p>
    <h2 class="g-name">Today’s quests</h2><div class="quests in-pane"><ul>${questsHtml(l)}</ul><p class="lbl all3">${l.day.paid.length === 3 ? 'All three done' : `All three: +${ALL_QUESTS_XP} more`}</p></div>
    <h2 class="g-name">Unit rewards</h2><ol class="k-pay">${ENDS.map((id, i) => { const on = s.units.includes(id); return `<li class="${on ? 'on' : ''}" style="${hues(UNITS[i])}" aria-label="Unit ${i + 1}, ${unitXp(i + 1)} XP${on ? ', earned' : ''}">${sceneSmall(UNITS[i].id, on)}<b>+${unitXp(i + 1)}</b></li>`; }).join('')}</ol>
    <a class="btn ghost" href="profile.html">Your profile and stats</a><div class="rw-bdg"></div></section>`;
}
/** The Tree's own badges, below the rest of the page. What earlier lessons had already earned is given as they are first shown. */
async function badgesIn() {
  const { allBadges, checkBadges } = await import('../achievements'), got = new Set(checkBadges().map((b) => b.id)), box = view.querySelector('.rw-bdg'); if (!box) return;
  const all = allBadges().filter((x) => x.b.id.startsWith('tree-'));
  box.innerHTML = `<h2 class="g-name">Badges · ${all.filter((x) => x.on).length} of ${all.length}</h2><ul class="bdgs">${all.map(({ b, on, at }, i) => badgeItem(b, { on: !!on, hide: !!b.secret && !on, at, date: on, fresh: got.has(b.id) }, i)).join('')}</ul>`;
}
function draw(keep = false) {
  const l = read(); head(l); document.body.dataset.tab = tab;
  view.innerHTML = tab === 'tree' ? treeHtml(l) : tab === 'practice' ? practiceHtml(l) : tab === 'spheres' ? spheresHtml(l) : rewardsHtml(l);
  if (tab === 'rewards') void badgesIn();
  view.querySelectorAll<SVGGElement>('.k-tree .tl-lamp').forEach((g) => { const n = Number(g.dataset.n); g.setAttribute('aria-label', stageN(l, n) === 'unmet' ? `Lamp ${n} from the top, not met yet` : `${sphere(n).name}, ${sphere(n).meaning}`); });
  view.classList.remove('in'); void view.offsetWidth; view.classList.add('in');
  if (!keep) scrollTo(0, 0);
}

// ---------- the table ----------
let moonToday: (() => [number, number]) | null = null;   // needs the planets' positions, so it is fetched while the lesson is played
function openTable(o: { id: string | null; kind: Result['kind']; lesson?: Lesson }) {
  table.hidden = false; document.body.classList.add('playing'); void import('../achievements'); void import('../learn/moon').then((m) => { moonToday = m.moonToday; }, () => { /* no Moon today */ });
  const s = treeOf(read()), u = o.id ? unitOf(o.id) : UNITS[0]; table.style.cssText = hues(u);
  stopPlay = play({ host: table, kind: o.kind, id: o.id, rounds: o.lesson ? o.lesson.build(Math.random, mine(read())) : buildPractice(s.done, s.known, Math.random), quit: leaveTable, done: (r) => void settle(r) });
}
let came = false;   // the lesson was opened from this page, so leaving it goes back
function leaveTable() { stopPlay = null; if (came) { came = false; history.back(); } else location.hash = '#tree'; }
function closeTable() { stopPlay?.(); stopPlay = null; if (table.hidden) return; table.hidden = true; table.innerHTML = ''; table.onclick = null; document.body.classList.remove('playing'); }

// ---------- what a round earned ----------
const count = (el: HTMLElement, to: number) => { if (still) { el.textContent = `+${to}`; return; } const t0 = performance.now(), step = (t: number) => { const k = Math.min(1, (t - t0) / 900); el.textContent = `+${Math.round(to * (1 - (1 - k) ** 3))}`; if (k < 1) requestAnimationFrame(step); }; requestAnimationFrame(step); };
const NEXT = '<button class="btn go">Continue</button>';
async function settle(r: Result) {
  stopPlay = null;
  const before = read(), firstTime = !!r.id && !treeOf(before).done[r.id], p = loadProgress(), w: Reward = finishTree(p, r, new Date(), omens(new Date(), moonToday?.())); save(p);
  const { checkBadges } = await import('../achievements'), got = checkBadges(), after = learnOf(p), was = treeRank(treeOf(before).xp)[1], now = treeRank(treeOf(after).xp)[1];
  const screens: (() => void)[] = [() => earned(r, w, firstTime)];
  if (w.units.length) screens.push(() => (w.units.includes(UNITS.length) ? finale(w) : unitDone(w)));
  if (levelOf(w.to) > levelOf(w.from) || was !== now) screens.push(() => levelUp(w, was !== now));
  if (got.length) for (const s of strikes(got)) screens.push(() => s(table, NEXT));
  const next = r.id ? nextLesson(treeOf(after).done) : null;
  let i = 0;
  const step = () => {
    screens[i]();
    if (i === screens.length - 1) { const b = $('.go', table); if (next) b.outerHTML = `<button class="btn go" data-next="${next.id}"><span>Next: ${esc(next.title)}</span></button><button class="btn ghost go">Back to the Tree</button>`; else b.textContent = 'Back to the Tree'; }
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
  const rose = w.cards.filter((c) => c.was !== c.now && /^(sphere|letter)-/.test(c.slug)).map((c) => { if (c.slug.startsWith('letter-')) { const k = c.slug.slice(7) as LetterId; return `<li>${letterSvg(k, true)}<span>${LETTERS[k].name}</span><small>${STAGE[c.now]}</small></li>`; } const n = Number(c.slug.slice(7)); return `<li>${lampSvg(n, c.now === 'met' ? 'tint' : 'lit')}<span>${sphere(n).name}</span><small>${STAGE[c.now]}</small></li>`; }).join('');
  table.innerHTML = `<div class="won"><p class="lbl over">${x ? esc(x.title) : 'Practice'}</p><h2>${headline}</h2><p class="teach">${r.right} of ${r.of} right first time.</p>
    ${x && firstTime ? `<div class="k-lit"><span>${treeSmall(x.paths || x.id.startsWith('t10-') ? x.pic : { ...mapOf(treeOf(l).done), lit: x.spheres ?? x.pic.lit, beams: undefined, stack: x.pic.stack })}</span><span><small class="lbl">Added to your Tree</small><b>${esc(x.lights)}</b></span></div>` : ''}${rose ? `<ul class="k-rose">${rose}</ul>` : ''}
    <p class="big-xp"><b>+0</b> XP</p><ul class="parts">${w.parts.map(([n, k], i) => `<li style="--i:${i}"><span>${esc(n)}</span><b>+${k}</b></li>`).join('')}</ul>
    <div class="xpbar"><i style="transform:scaleX(${v.share.toFixed(3)})"></i></div><p class="lbl xpt">Level ${v.level} · ${treeRank(treeOf(l).xp)[1]}</p>${NEXT}</div>`;
  sfx.done(); count($('.big-xp b', table), w.xp);
}
/** A unit finished: the Tree as it now stands, with its new lamp burning, and what the unit paid. */
/** A unit finished: the paint rises through the rest of its picture and settles, over what was learned, the Tree so far, and what comes next. */
function unitDone(w: Reward) {
  const s = treeOf(read()), n = w.units[w.units.length - 1], u = UNITS[n - 1], paid = w.units.reduce((a, k) => a + unitXp(k), 0), on = ENDS.map((id) => s.units.includes(id)), next = UNITS[on.indexOf(false)], lit = litSpheres(s.done), [title, learned] = u.won ?? [u.name, u.line];
  table.innerHTML = `<div class="won unit-won k-fin" style="${hues(u)}"><div class="kf-art">${scene(u.id, still ? 1 : 0.3)}</div>
    <p class="lbl over">Unit ${n} finished</p><h2>${esc(title)}</h2><p class="teach">${esc(learned)}</p><p class="big-xp"><b>+0</b> XP</p>${stairHtml(on, w.units)}
    <div class="kf-two"><div><span>${treeSmall({ base: 'glass', lit, paths: true })}</span><p><small class="lbl">Your Tree</small><b>${lit.length === 10 ? 'All ten lamps' : `${lit.length} of 10 lamps`}</b></p></div>
      ${next ? `<div style="${hues(next)}"><span>${sceneSmall(next.id, false)}</span><p><small class="lbl">Next</small><b>${esc(next.name)}</b></p></div>` : ''}</div>${NEXT}</div>`;
  const art = $('.k-ua', table); void art.offsetWidth; art.style.setProperty('--ua', '1');
  sfx.level(); count($('.big-xp b', table), paid);
}
/** The end of the course: the lamps light one by one from the ground up, then the paths, then the learner's own three. */
function finale(w: Reward) {
  const l = read(), own = mine(l) ?? [], paid = w.units.reduce((a, k) => a + unitXp(k), 0), yours = own.every((o) => o.yours);
  table.innerHTML = `<div class="won k-end"><div class="k-done">${treeSvg({ ...myMap(l), climb: false, label: 'The whole Tree of Life, lit, with three paths brightest' })}</div>
    <p class="lbl over">All ten units finished</p><h2>${yours ? 'Your own Tree' : 'The whole Tree is lit'}</h2>${ownRows(own)}${askBirth(own)}<p class="big-xp"><b>+0</b> XP</p>${NEXT}</div>`;
  sfx.level(); count($('.big-xp b', table), paid);
}
function levelUp(w: Reward, rose: boolean) {
  const v = levelInfo(w.to), rank = treeRank(treeOf(read()).xp);
  table.innerHTML = `<div class="won level"><p class="lbl over">${rose ? 'A new rank' : 'Level up'}</p><p class="lv">${v.level}</p><h2>${rank[1]}</h2><p class="teach">${rose ? rank[2] : `${v.need} XP to the next level.`}</p>${NEXT}</div>`;
  sfx.level();
}

// ---------- the address: #tree, #practice, #spheres, #rewards, and #l=t1-1 for a lesson ----------
function route() {
  const h = location.hash.slice(1), l = read(), done = treeOf(l).done; shut();
  if (h.startsWith('l=')) {
    const id = h.slice(2), les = lessonById(id);
    if (les && isOpen(id, done)) { if (needsSky(done) && !sky) { void loadSky().then((ok) => { if (ok) route(); else location.replace('#tree'); }); return; } closeTable(); openTable({ id, kind: les.kind, lesson: les }); return; }
    if (id === 'practice' && canPractise(done)) { closeTable(); openTable({ id: null, kind: 'practice' }); return; }
    location.replace('#tree'); return;
  }
  const was = tab, played = !table.hidden; closeTable(); tab = TABS.includes(h as Tab) ? (h as Tab) : 'tree';
  draw(shown && was === tab && !played); shown = true;
  if (!treeOf(l).asked && !Object.keys(done).length) welcome();
}
addEventListener('hashchange', route);
const go = (h: string) => { came = true; location.hash = `#l=${h}`; };
view.addEventListener('click', (e) => {
  const t = e.target as Element, b = t.closest<HTMLElement>('button'), lampAt = t.closest<SVGGElement>('.k-tree .tl-lamp'); opener = b ?? (lampAt as unknown as HTMLElement);
  if (lampAt) { sfx.tap(); sphereSheet(Number(lampAt.dataset.n), read()); return; }
  if (!b) return;
  if (b.dataset.start) { sfx.tap(); go(b.dataset.start); }
  else if (b.dataset.lesson) lessonSheet(lessonById(b.dataset.lesson)!, read());
  else if (b.dataset.sphere) sphereSheet(Number(b.dataset.sphere), read());
  else if (b.dataset.rune) letterSheet(b.dataset.rune as LetterId, read());
  else if (b.dataset.act) go(b.dataset.act);
});
view.addEventListener('toggle', (e) => { const f = e.target as HTMLDetailsElement; if (f.dataset?.unit) { if (f.open) opened.add(f.dataset.unit); else opened.delete(f.dataset.unit); } }, true);
view.addEventListener('keydown', (e) => { const g = (e.target as Element).closest<SVGGElement>('.k-tree .tl-lamp'); if (g && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); opener = g as unknown as HTMLElement; sphereSheet(Number(g.dataset.n), read()); } });
$('.quiet-b').addEventListener('click', () => { setQuiet(!isQuiet()); head(read()); if (!isQuiet()) sfx.right(1); });
// a new day, or another tab's lesson, while this page was away
document.addEventListener('visibilitychange', () => { if (!document.hidden && table.hidden && sheet.hidden) draw(true); });
route();
if (needsSky(treeOf(read()).done)) void loadSky().then((ok) => { if (ok && table.hidden && sheet.hidden && !location.hash.startsWith('#l=')) draw(true); });
wireBadges();
