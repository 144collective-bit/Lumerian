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
import { UNITS, LORE, lessonById, unitOf, nextLesson, isOpen, canJump, type Lesson, type Unit } from './course';
import { buildLesson, buildPractice, buildDay, needPractice } from './make';
import { learnOf, openDay, finish, levelInfo, levelOf, rankOf, RANKS, levelAt, questById, stageOf, fading, isDue, QUEST_XP, ALL_QUESTS_XP, JUMP_PASS, type LearnState, type Result, type Reward } from './state';
import { play, esc, title, cardImg } from './play';
import { sfx, isQuiet, setQuiet } from './sfx';

const $ = <T extends HTMLElement = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector<T>(s)!;
const root = document.documentElement, view = $('.view'), table = $('.play'), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const atmo = new Atmosphere($<HTMLCanvasElement>('.atmo'));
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
  const v = levelInfo(l.xp), s = streak(today(), loadProgress());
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
const STEP = 154, WAVE = [0, 66, 84, 40, -36, -82, -64, 0], W = 320, TOP = 74;
const spot = (i: number) => ({ x: W / 2 + WAVE[i % WAVE.length], y: TOP + i * STEP });
/** The trail as a smooth line through its stops. */
const trail = (n: number) => Array.from({ length: n }, (_, i) => spot(i)).map((p, i, a) => (i ? `C${a[i - 1].x} ${a[i - 1].y + STEP * 0.5} ${p.x} ${p.y - STEP * 0.5} ${p.x} ${p.y}` : `M${p.x} ${p.y}`)).join(' ');
function unitHtml(u: Unit, i: number, l: LearnState): string {
  const n = u.lessons.length, done = u.lessons.filter((x) => l.done[x.id]).length, next = nextLesson(l.done), [, body, light] = MATTER[entry(u.sky).element];
  const top = `<header class="u-head"><span class="lbl">Unit ${i + 1}${n ? ` · ${done} of ${n}` : ' · being written'}</span><h2>${esc(u.name)}</h2><p>${esc(u.line)}</p>${n && canJump(u, l.done) ? `<button class="lbl jump" data-jump="${u.id}">I know this already: skip to the last reading</button>` : ''}</header>`;
  if (!n) return `<section class="unit soon" data-sky="${u.sky}" style="--el:${body};--el2:${light}">${top}<div class="soon-fan" aria-hidden="true"><i></i><i></i><i></i></div></section>`;
  const stops = u.lessons.map((x, k) => {
    const p = spot(k), d = l.done[x.id], open = isOpen(x.id, l.done), here = next?.id === x.id, state = d ? 'done' : open ? 'open' : 'shut';
    return `<button class="stop ${state} ${x.kind}${here ? ' here' : ''}${d && d.best >= 1 ? ' gilt' : ''}" data-lesson="${x.id}" style="left:${(p.x / W) * 100}%;top:${p.y}px;--n:${k}"${open ? '' : ' aria-disabled="true"'} aria-label="${esc(x.title)}${d ? ', finished' : open ? ', open' : ', locked'}">
      <span class="s-card">${open ? cardImg(x.face) : ''}${d ? `<em>${TICK}</em>` : ''}</span>${here ? '<span class="s-go lbl">Start</span>' : ''}<span class="s-name">${esc(x.title)}</span></button>`;
  }).join('');
  return `<section class="unit" data-sky="${u.sky}" style="--el:${body};--el2:${light}">${top}<div class="trail" style="height:${TOP + (n - 1) * STEP + 96}px">
    <svg viewBox="0 0 ${W} ${TOP + (n - 1) * STEP + 96}" aria-hidden="true"><path class="t0" d="${trail(n)}"/>${done > 0 ? `<path class="t1" d="${trail(Math.min(n, done + (done < n ? 1 : 0)))}" pathLength="1"/>` : ''}</svg>${stops}</div></section>`;
}
function questsHtml(l: LearnState): string {
  return l.day.q.map((id) => { const q = questById(id), at = Math.min(q.goal, q.of(l.day)), on = l.day.paid.includes(id); return `<li class="${on ? 'on' : ''}"><span class="q-ring" style="--k:${on ? 1 : at / q.goal}">${on ? TICK : ''}</span><span><b>${q.name}</b><small>${on ? 'Done' : `${at} of ${q.goal}`}</small></span><i class="lbl">+${QUEST_XP}</i></li>`; }).join('');
}
function pathHtml(l: LearnState): string {
  const cod = cardOfDay(new Date());
  return `<h1 class="sr">The Path: learn the tarot</h1><section class="today">
      <button class="cod" data-act="cod"><span class="cod-c">${cardImg(cod.slug)}</span><span><small class="lbl">Card of the day</small><b>${esc(cod.title)}</b><i>${l.day.cod ? 'Met today' : 'Meet it · +10 XP'}</i></span></button>
      <div class="quests"><p class="lbl">Today’s quests</p><ul>${questsHtml(l)}</ul></div></section>${UNITS.map((u, i) => unitHtml(u, i, l)).join('')}
    <p class="end">More of the Path is being written.</p>`;
}

// ---------- the other tabs ----------
function practiceHtml(l: LearnState): string {
  const t = today(), met = Object.entries(l.cards), due = met.filter(([, c]) => isDue(c, t)), dim = met.filter(([, c]) => fading(c, t));
  if (met.length < 2) return `<section class="pane"><h1>Practice</h1><p class="teach">Meet a few cards on the Path first. They will wait for you here, and fade a little when it is time to see them again.</p><a class="btn" href="#path">To the Path</a></section>`;
  const list = needPractice(l.cards);
  return `<section class="pane"><p class="lbl over">${dim.length ? `${dim.length} fading` : due.length ? `${due.length} ready` : 'All bright'}</p><h1>Practice</h1>
    <div class="fan-row">${list.slice(0, 5).map((s, i, a) => `<span class="${fading(l.cards[s], t) ? 'dim' : ''}" style="--k:${i - (a.length - 1) / 2}">${cardImg(s)}</span>`).join('')}</div>
    <p class="teach">${due.length ? 'A short round with the cards that need you most. Each one you remember grows brighter, and stays bright longer.' : 'Nothing is fading today. Another round will not raise your cards, but it keeps your hand in and your streak alive.'}</p>
    <button class="btn" data-act="practice">Practise</button>
    ${l.done['u2-6'] ? `<button class="btn ghost" data-act="speed">Quick hands · best ${l.top.speed}</button>` : ''}</section>`;
}
const GROUPS: [string, string][] = [['Major Arcana', 'major'], ['Wands', 'wands'], ['Cups', 'cups'], ['Swords', 'swords'], ['Pentacles', 'pentacles']];
const STAGE_WORD = { unmet: 'Not met yet', met: 'Met', colour: 'In colour', gold: 'Gold' };
function deckHtml(l: LearnState): string {
  const t = today(), all = DECK.map((c) => stageOf(l.cards[c.slug])), n = (s: string) => all.filter((x) => x === s).length;
  return `<section class="pane wide"><h1>Your deck</h1><p class="teach">Every card starts face down. Meet it, bring it into colour, and in time turn it to gold.</p>
    <dl class="tally"><div><dt class="lbl">Met</dt><dd>${78 - n('unmet')}<small> / 78</small></dd></div><div><dt class="lbl">In colour</dt><dd>${n('colour') + n('gold')}</dd></div><div><dt class="lbl">Gold</dt><dd>${n('gold')}</dd></div></dl>
    ${GROUPS.map(([name, id]) => `<h2 class="g-name">${name}</h2><div class="grid">${DECK.filter((c) => c.slug.startsWith(id + '-')).map((c) => { const s = stageOf(l.cards[c.slug]); return `<button class="mini ${s}${fading(l.cards[c.slug], t) ? ' dim' : ''}" data-card="${c.slug}" aria-label="${s === 'unmet' ? 'A card you have not met' : `${esc(c.title)}: ${STAGE_WORD[s]}`}">${s === 'unmet' ? '' : cardImg(c.slug).replace('<img', '<img loading="lazy"')}</button>`; }).join('')}</div>`).join('')}</section>`;
}
function cardSheet(slug: string, l: LearnState) {
  const c = l.cards[slug], s = stageOf(c), i = cardInfo(slug), box = $('.sheet');
  const wait = c && c.d > today() ? Math.round((Date.parse(c.d) - Date.parse(today())) / 864e5) : 0;
  box.innerHTML = `<div class="sh-in" role="dialog" aria-modal="true" aria-label="${s === 'unmet' ? 'A card you have not met' : esc(i.card.title)}"><button class="pl-x" data-close aria-label="Close"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 4l12 12M16 4L4 16"/></svg></button><span class="mini ${s}">${s === 'unmet' ? '' : cardImg(slug, true)}</span>
    <div><p class="lbl over">${STAGE_WORD[s]}</p><h2>${s === 'unmet' ? 'Still face down' : esc(i.card.title)}</h2>
    ${s === 'unmet' ? '<p class="teach">Keep walking. You will meet this one on the Path, or as a card of the day.</p>' : `<p class="keys-l">${esc(i.upright)}</p><p class="teach">${esc(LORE[slug]?.line ?? '')}</p><p class="pips" aria-label="${c!.b} of 5">${[1, 2, 3, 4, 5].map((n) => `<i class="${n <= c!.b ? 'on' : ''}"></i>`).join('')}<small>${s === 'gold' && wait ? `Gold, for ${wait} more days` : wait ? `Next in ${wait} day${wait > 1 ? 's' : ''}` : 'Ready to practise'}</small></p><a class="btn ghost" href="deck.html#${slug}">See it in its weather</a>`}</div></div>`;
  box.hidden = false; $('[data-close]', box).focus();
}
async function rewardsHtml(l: LearnState): Promise<string> {
  const { allBadges } = await import('../achievements'), v = levelInfo(l.xp), badges = allBadges(loadProgress()).filter((x) => x.b.id.startsWith('path-'));
  return `<section class="pane wide"><p class="lbl over">Level ${v.level}</p><h1>${v.rank}</h1><p class="teach">${rankOf(v.level)[2]}</p>
    <div class="xpbar"><i style="transform:scaleX(${v.share.toFixed(3)})"></i></div><p class="lbl xpt">${v.need - v.into} XP to level ${v.level + 1}</p>
    <ol class="ranks">${RANKS.map(([n, name]) => `<li class="${v.level >= n ? 'on' : ''}"><i></i><b>${name}</b><small>${n === 1 ? 'Start' : `Level ${n} · ${levelAt(n).toLocaleString('en')} XP`}</small></li>`).join('')}</ol>
    <h2 class="g-name">Today’s quests</h2><div class="quests in-pane"><ul>${questsHtml(l)}</ul><p class="lbl all3">${l.day.paid.length === 3 ? 'All three done' : `All three: +${ALL_QUESTS_XP} more`}</p></div>
    <h2 class="g-name">Badges · ${badges.filter((x) => x.on).length} of ${badges.length}</h2><ul class="badges">${badges.map(({ b, on }) => `<li class="${on ? 'on' : ''}${b.tier ? ' gold' : ''}"><span aria-hidden="true">${on || !b.secret ? b.glyph : '?'}</span><b>${on || !b.secret ? esc(b.name) : 'A secret'}</b><small>${on || !b.secret ? esc(b.how) : 'You will know it when it happens'}</small></li>`).join('')}</ul></section>`;
}

// ---------- drawing ----------
let watch: IntersectionObserver | null = null, drawn = 0;
async function draw(keep = false) {
  const my = ++drawn, l = read(); head(l); document.body.dataset.tab = tab;
  const html = tab === 'path' ? pathHtml(l) : tab === 'practice' ? practiceHtml(l) : tab === 'deck' ? deckHtml(l) : await rewardsHtml(l);
  if (my !== drawn) return;
  watch?.disconnect(); view.innerHTML = html; atmo.hush = tab === 'path' ? 0.7 : 1;
  view.classList.remove('in'); void view.offsetWidth; view.classList.add('in');
  if (tab === 'path') {
    // each unit's weather takes the page as it reaches the middle
    watch = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting && table.hidden) weather((e.target as HTMLElement).dataset.sky!, null); }, { rootMargin: '-48% 0px -48% 0px' });
    view.querySelectorAll('.unit').forEach((u) => watch!.observe(u));
    const here = view.querySelector('.here');
    if (!keep) { if (here && Object.keys(l.done).length) here.scrollIntoView({ block: 'center' }); else scrollTo(0, 0); }
    if (!sky) { const n = nextLesson(l.done); weather(n ? unitOf(n.id).sky : UNITS[0].sky, null, true); }
  } else { if (!keep) scrollTo(0, 0); if (!sky) weather('major-17', null, true); }
}

// ---------- playing ----------
function openTable(o: { id: string | null; kind: Result['kind']; lesson?: Lesson; jump?: string[]; slugs?: string[] }) {
  table.hidden = false; document.body.classList.add('playing'); atmo.hush = 0.45;
  const l = read(), les = o.lesson, speed = o.kind === 'speed' ? { slugs: les?.again ?? o.slugs!, secs: 45 } : undefined;
  weather(les ? unitOf(les.id).sky : o.kind === 'practice' ? 'major-18' : 'major-17', null);
  const rounds = speed ? undefined : les ? buildLesson(les) : o.kind === 'cod' ? buildDay(cardOfDay(new Date()).slug) : buildPractice(needPractice(l.cards));
  stopPlay = play({ host: table, kind: o.kind, id: o.id, jump: o.jump, rounds, speed, weather, quit: leaveTable, done: (r) => void settle(r) });
}
let came = false;   // the lesson was opened from this page, so leaving it goes back
function leaveTable() { stopPlay = null; if (came) { came = false; history.back(); } else location.hash = '#path'; }
function closeTable() { stopPlay?.(); stopPlay = null; if (table.hidden) return; table.hidden = true; table.innerHTML = ''; document.body.classList.remove('playing'); }

// ---------- what a round earned ----------
const count = (el: HTMLElement, to: number) => { if (still) { el.textContent = `+${to}`; return; } const t0 = performance.now(), go = (t: number) => { const k = Math.min(1, (t - t0) / 900); el.textContent = `+${Math.round(to * (1 - (1 - k) ** 3))}`; if (k < 1) requestAnimationFrame(go); }; requestAnimationFrame(go); };
async function settle(r: Result) {
  stopPlay = null;
  const p = loadProgress(), w: Reward = finish(p, r); save(p);
  const screens: (() => void)[] = [() => earned(r, w)];
  if (levelOf(w.to) > levelOf(w.from)) screens.push(() => levelUp(w));
  screens[0]();
  let i = 0;
  const { checkBadges } = await import('../achievements'), got = checkBadges();
  if (got.length) screens.push(() => {
    table.innerHTML = `<div class="won badge-won"><p class="lbl over">${got.length > 1 ? `${got.length} badges earned` : 'Badge earned'}</p><ul class="badges">${got.map((b, n) => `<li class="on${b.tier ? ' gold' : ''}" style="--i:${n}"><span aria-hidden="true">${b.glyph}</span><b>${esc(b.name)}</b><small>${esc(b.how)}</small></li>`).join('')}</ul><button class="btn go">Continue</button></div>`; sfx.done(); table.querySelector<HTMLElement>('.go')!.focus();
  });
  table.onclick = (e) => { if (!(e.target as HTMLElement).closest('.go')) return; if (++i < screens.length) screens[i](); else { table.onclick = null; leaveTable(); } };
}
function earned(r: Result, w: Reward) {
  const v = levelInfo(w.to), share = r.of ? Math.round((r.right / r.of) * 100) : 100, grew = w.cards.filter((c) => c.was !== c.now);
  const head = !w.passed ? 'Nearly there' : r.kind === 'speed' ? `${r.right} right` : r.of && r.right === r.of ? 'Without a mistake' : r.kind === 'boss' ? 'The reading is done' : share < 60 ? 'You made it through' : 'Well walked';
  const line = !w.passed ? `You had ${share}% right first time. ${JUMP_PASS * 100}% opens the way ahead. Walk the lessons, or try again whenever you like.` : r.kind === 'speed' ? `${r.of} answered in 45 seconds.` : `${r.right} of ${r.of} right first time.`;
  table.innerHTML = `<div class="won"><p class="lbl over">${r.id ? esc(lessonById(r.id)!.title) : r.kind === 'cod' ? 'Card of the day' : r.kind === 'speed' ? 'Quick hands' : 'Practice'}</p><h2>${head}</h2><p class="teach">${line}</p>
    <p class="big-xp"><b>+0</b> XP</p><ul class="parts">${w.parts.map(([n, x], i) => `<li style="--i:${i}"><span>${esc(n)}</span><b>+${x}</b></li>`).join('')}</ul>
    ${grew.length ? `<div class="grew">${grew.slice(0, 6).map((c, i) => `<figure style="--i:${i}"><span class="mini ${c.now}">${cardImg(c.slug)}</span><figcaption>${esc(title(c.slug))}<small>${STAGE_WORD[c.now]}</small></figcaption></figure>`).join('')}</div>` : ''}
    <div class="xpbar"><i style="transform:scaleX(${v.share.toFixed(3)})"></i></div><p class="lbl xpt">Level ${v.level} · ${v.rank}</p><button class="btn go">Continue</button></div>`;
  sfx.done(); count(table.querySelector<HTMLElement>('.big-xp b')!, w.xp); table.querySelector<HTMLElement>('.go')!.focus({ preventScroll: true }); table.scrollTop = 0;
}
function levelUp(w: Reward) {
  const v = levelInfo(w.to), was = rankOf(levelOf(w.from))[1], rose = was !== v.rank;
  table.innerHTML = `<div class="won level"><div class="burst" aria-hidden="true">${Array.from({ length: 16 }, (_, i) => `<i style="--i:${i}"></i>`).join('')}</div><p class="lbl over">${rose ? 'A new rank' : 'Level up'}</p><p class="lv">${v.level}</p><h2>${v.rank}</h2><p class="teach">${rose ? rankOf(v.level)[2] : `${v.need} XP to the next level.`}</p><button class="btn go">Continue</button></div>`;
  sky = ''; weather('major-19', null); sfx.level(); table.querySelector<HTMLElement>('.go')!.focus();
}

// ---------- the address: #path, #practice, #deck, #rewards, and #l=u2-1 for a lesson ----------
function route() {
  const h = location.hash.slice(1), l = read(); $('.sheet').hidden = true;
  const start = h.startsWith('l=') ? h.slice(2) : '';
  if (start) {
    const [id, how] = start.split('.'), les = lessonById(id);
    if (les && how === 'jump' && canJump(unitOf(id), l.done)) { closeTable(); openTable({ id, kind: les.kind, lesson: les, jump: unitOf(id).lessons.filter((x) => x.id !== id && !l.done[x.id]).map((x) => x.id) }); return; }
    if (les && !how && isOpen(id, l.done)) { closeTable(); openTable({ id, kind: les.kind, lesson: les }); return; }
    if (id === 'cod') { closeTable(); openTable({ id: null, kind: 'cod' }); return; }
    if (id === 'practice' && metCount(l) >= 2) { closeTable(); openTable({ id: null, kind: 'practice' }); return; }
    if (id === 'speed' && l.done['u2-6']) { closeTable(); openTable({ id: null, kind: 'speed', slugs: lessonById('u2-6')!.again }); return; }
    location.replace('#path'); return;
  }
  const was = tab, played = !table.hidden; closeTable(); tab = TABS.includes(h as Tab) ? (h as Tab) : 'path';
  if (played) sky ||= 'major-17';
  void draw(shown && was === tab && !played); shown = true;
}
addEventListener('hashchange', route);
const go = (h: string) => { came = true; location.hash = `#l=${h}`; };
view.addEventListener('click', (e) => {
  const b = (e.target as HTMLElement).closest<HTMLElement>('button'); if (!b) return;
  if (b.dataset.lesson) { if (b.getAttribute('aria-disabled')) { b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); return; } sfx.tap(); go(b.dataset.lesson); }
  else if (b.dataset.jump) { const u = UNITS.find((x) => x.id === b.dataset.jump)!; go(`${u.lessons[u.lessons.length - 1].id}.jump`); }
  else if (b.dataset.act) go(b.dataset.act);
  else if (b.dataset.card) cardSheet(b.dataset.card, read());
});
const sheet = $('.sheet');
let opener: HTMLElement | null = null;
view.addEventListener('click', (e) => { opener = (e.target as HTMLElement).closest('[data-card]'); });
const shut = () => { sheet.hidden = true; opener?.focus(); };
sheet.addEventListener('click', (e) => { if (e.target === sheet || (e.target as HTMLElement).closest('[data-close]')) shut(); });
addEventListener('keydown', (e) => { if (e.key === 'Escape' && !sheet.hidden) shut(); });
$('.quiet-b').addEventListener('click', () => { setQuiet(!isQuiet()); head(read()); if (!isQuiet()) sfx.right(1); });
// a new day, or another tab's lesson, while this page was away
document.addEventListener('visibilitychange', () => { if (!document.hidden && table.hidden) void draw(true); });
route();
