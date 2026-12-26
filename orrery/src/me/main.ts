// Your profile: every number the app keeps about you, on one page, and the switch that shares a small part of it.
// Opened with #u=<handle>, the same page shows what someone else has chosen to make public.
import '@fontsource/cinzel/latin-400.css';
import '@fontsource/cinzel/latin-500.css';
import '@fontsource/cinzel/latin-600.css';
import '@fontsource/inter/latin-400.css';
import '@fontsource/inter/latin-500.css';
import '@fontsource/inter/latin-600.css';
import '../learn/learn.css';
import './me.css';
import { DECK, SIGNS, signOf } from '../correspondences';
import { Atmosphere, MATTER } from '../deck/atmosphere';
import { card as cardSize } from '../deck/scenes';
import { entry } from '../deck/signature';
import { loadProgress, dayKey } from '../progress';
import { loadProfile, saveProfile } from '../profile';
import { buildChart, loadStore } from '../natal';
import { stats } from '../stats';
import { badgeItem } from '../badges/medal';
import { wireBadges } from '../badges/show';
import { BADGES, allBadges, checkBadges } from '../achievements';
import { learnOf, levelInfo, stageOf, type CourseId, type LearnState, type Stage } from '../learn/state';
import { COURSES, rankSteps, type RankSteps } from '../learn/ranks';
import { esc, cardImg } from '../learn/play';
import { Account, sharedProfile } from '../sync';
import { ask, toast } from '../modal';
import { makeFace, readFace, HANDLE, type Face } from './face';

const $ = <T extends HTMLElement = HTMLElement>(s: string) => document.querySelector<T>(s)!;
const view = $('.view'), atmo = new Atmosphere($<HTMLCanvasElement>('.atmo'));
const num = (n: number) => n.toLocaleString('en');

function weather(slug: string) {
  const e = entry(slug), [, body, light] = MATTER[e.element], root = document.documentElement;
  atmo.cx = 0.5; atmo.cy = 0.2; atmo.hush = 1; cardSize.w = Math.min(260, innerWidth * 0.5); cardSize.h = cardSize.w * 1.7576;
  root.style.setProperty('--el', body); root.style.setProperty('--el2', light); atmo.set(e.sig, true);
}
/** The card that stands for someone: the one they know best, the most recent of equals. */
const ORDER: Stage[] = ['unmet', 'met', 'colour', 'gold'];
const best = (cards: Record<string, Stage>) => Object.keys(cards).sort((a, b) => ORDER.indexOf(cards[b]) - ORDER.indexOf(cards[a]))[0] ?? 'major-00';

const cell = (n: string | number, label: string) => `<div><dt>${label}</dt><dd>${typeof n === 'number' ? num(n) : n}</dd></div>`;
const group = (name: string, cells: string[]) => `<section class="grp"><h2 class="g-name">${name}</h2><dl class="nums">${cells.join('')}</dl></section>`;
function deckGrid(cards: Record<string, Stage>): string {
  const met = DECK.filter((c) => cards[c.slug]);
  return met.length ? `<div class="grid">${met.map((c) => `<span class="mini ${cards[c.slug]}">${cardImg(c.slug).replace('<img', '<img loading="lazy"')}</span>`).join('')}</div>` : '<p class="teach small">No cards met yet.</p>';
}
const badgeList = (ids: string[]) => `<ul class="bdgs">${BADGES.filter((b) => ids.includes(b.id)).map((b, i) => badgeItem(b, { on: true, hide: !!b.secret }, i)).join('')}</ul>`;
function mineBadges(): string {
  const all = allBadges(), on = all.filter((x) => x.on).sort((a, b) => b.on!.localeCompare(a.on!)), near = (x: (typeof all)[number]) => (x.at ? x.at[0] / x.at[1] : 0), off = all.filter((x) => !x.on).sort((a, b) => near(b) - near(a));
  const list = (xs: typeof all) => `<ul class="bdgs">${xs.map((x, i) => badgeItem(x.b, { on: !!x.on, hide: !!x.b.secret && !x.on, at: x.at, date: x.on }, i)).join('')}</ul>`;
  return `${on.length ? list(on) : '<p class="teach small">Your first is one lesson away.</p>'}${off.length ? `<details class="more"><summary>Still to earn, nearest first</summary>${list(off)}</details>` : ''}`;
}

// ---------- mine ----------
function bigThree(): string {
  const store = loadStore(), p = loadProfile(), b = store.charts.find((c) => c.id === p.me) ?? (store.charts.length === 1 ? store.charts[0] : null);
  if (!b) return '';
  const c = buildChart(b, store.system), at = (id: string) => signOf(c.placements.find((x) => x.id === id)!.lon);
  const one = (label: string, s: (typeof SIGNS)[number]) => `<li><small>${label}</small><b><i aria-hidden="true">${s.glyph}</i> ${s.name}</b></li>`;
  return `<ul class="three">${one('Sun', at('sun'))}${one('Moon', at('moon'))}${c.asc !== null ? one('Rising', signOf(c.asc)) : ''}</ul>`;
}
/** The last twelve weeks, one dot a day, today at the end. */
function daysHtml(days: string[]): string {
  const on = new Set(days), now = new Date();
  const cells = Array.from({ length: 84 }, (_, i) => { const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 83 + i); return `<i class="${on.has(dayKey(d)) ? 'on' : ''}"></i>`; });
  const n = cells.filter((c) => c.includes('on')).length;
  return `<div class="days" role="img" aria-label="Practised on ${n} of the last 84 days">${cells.join('')}</div><p class="legend"><span>12 weeks ago</span><span>${n} day${n === 1 ? '' : 's'} practised</span><span>Today</span></p>`;
}
function mine() {
  checkBadges();
  const p = loadProgress(), l = learnOf(p), v = levelInfo(l.xp), s = stats(new Date(), p), prof = loadProfile(), cards = Object.fromEntries(Object.entries(l.cards).map(([k, c]) => [k, stageOf(c)]));
  const n = (...w: Stage[]) => Object.values(cards).filter((x) => w.includes(x)).length;
  view.innerHTML = `<section class="who"><span class="mini gold">${cardImg(best(cards), true)}</span><div>
      <label class="sr" for="name">Your name</label><input id="name" maxlength="40" placeholder="Your name" autocomplete="nickname" value="${esc(prof.name)}">
      <p class="lbl over">Level ${v.level}</p><div class="xpbar"><i style="transform:scaleX(${v.share.toFixed(3)})"></i></div><p class="tiny">${num(l.xp)} XP · ${v.need - v.into} to level ${v.level + 1}</p>${bigThree()}</div></section>
    <section class="priv" aria-live="polite"></section>
    <section class="grp"><h2 class="g-name">Your courses</h2><ul class="crs">${COURSES.map((c) => `<li class="wait"><span class="cr"><span class="cr-t"><small class="lbl">${c.name}</small></span></span></li>`).join('')}</ul></section>
    <section class="grp"><h2 class="g-name">Your days</h2>${daysHtml(p.days)}</section>
    ${group('Across your courses', [cell(s.streak, 'day streak'), cell(l.all.rounds, 'rounds finished'), cell(l.all.of ? `${Math.round((l.all.right / l.all.of) * 100)}%` : '–', 'right first time'), cell(l.perfects, 'perfect rounds'), cell(l.top.run, 'best run'), cell(l.top.speed, 'best in Quick hands'), cell(l.questDays, 'full quest days'), cell(p.days.length, 'days practised')])}
    ${group('Across Lumerian', [cell(s.cards.learned, 'flashcards learned'), cell(`${s.lessons.done}<small> / ${s.lessons.total}</small>`, 'alchemy lessons'), cell(s.read, 'guide entries read'), cell(s.journal.entries, 'journal entries'), cell(s.readings, 'readings saved'), cell(prof.starred.length, 'starred cards'), cell(loadStore().charts.length, 'charts cast'), cell(prof.events.length, 'calendar events')])}
    <section class="grp"><h2 class="g-name">Your deck</h2><p class="tiny">${n('met', 'colour', 'gold')} of 78 met · ${n('colour', 'gold')} in colour · ${n('gold')} gold</p>${deckGrid(cards)}</section>
    <section class="grp"><h2 class="g-name">Badges · ${BADGES.filter((b) => p.badges[b.id]).length} of ${BADGES.length}</h2>${mineBadges()}</section>`;
  weather(best(cards)); privacy(); void fillCourses(l, best(cards));
}
/** The three courses, once they have loaded. Out of reach, their ranks are named without the pictures. */
async function fillCourses(l: LearnState, card: string) {
  const at = view.querySelector('.crs')!; let html: string;
  try { html = (await import('./courses')).coursesHtml(l, dayKey(new Date()), card); }
  catch { const on = rankSteps(l); html = COURSES.map((c) => `<li><span class="cr"><span class="cr-t"><small class="lbl">${c.name}</small><b>${rankName(c.id, on) ?? 'Not started yet'}</b></span></span></li>`).join(''); }
  if (at.isConnected) at.innerHTML = html;
}
const rankName = (id: CourseId, on: RankSteps) => { const c = COURSES.find((x) => x.id === id)!, step = on[id]; return step == null ? null : c.ranks[step][1]; };
/** Each course's rank as others see it, with five small lights for how far up it is. */
const ranksRow = (on: RankSteps) => `<ul class="rks">${COURSES.filter((c) => on[c.id] != null).map((c) => `<li class="${c.id}"><small class="lbl">${c.name}</small><b>${rankName(c.id, on)}</b><span role="img" aria-label="Rank ${on[c.id]! + 1} of ${c.ranks.length}">${c.ranks.map((_, i) => `<i class="${i <= on[c.id]! ? 'on' : ''}"></i>`).join('')}</span></li>`).join('')}</ul>`;

// ---------- private or public ----------
let account: Account | null = null, handle: string | null | undefined, busy = false, asked = '';
const link = () => `${location.origin}${location.pathname}#u=${handle}`;
function privacy() {
  const el = view.querySelector<HTMLElement>('.priv'); if (!el) return;
  const inn = !!account?.user, open = !!handle, told = loadProfile().ranks === true, on = rankSteps(learnOf(loadProgress())), names = COURSES.filter((c) => on[c.id] != null).map((c) => `${c.name}: ${rankName(c.id, on)}`).join(', ');
  el.innerHTML = `<div class="pv-top"><div><h2>${open ? 'Public profile' : 'Private profile'}</h2><p>${open ? `Anyone with your link can see your name, level, ${told ? 'rank in each course, ' : ''}streak, badges and deck. Everything else on this page stays private.` : 'Only you can see this page.'}</p></div>
      ${inn && handle !== undefined ? `<button class="sw" role="switch" aria-checked="${open}" aria-label="Public profile" data-act="switch"${busy ? ' disabled' : ''}><i></i></button>` : ''}</div>
    ${open && names ? `<div class="pv-top pv-rk"><div><h3>Show my course ranks</h3><p>${told ? 'Visitors see' : 'Hidden for now. Turn this on and visitors will also see'} ${names}.</p></div><button class="sw" role="switch" aria-checked="${told}" aria-label="Show my course ranks" data-act="ranks"${busy ? ' disabled' : ''}><i></i></button></div>` : ''}
    ${open ? '<div class="pv-acts"><button class="btn" data-act="copy">Copy link</button><a class="btn ghost" href="#u=' + handle + '">See what others see</a></div>'
      : !inn ? '<div class="pv-acts"><button class="btn ghost" data-act="signin">Sign in to share it</button></div>' : handle === undefined ? `<p class="tiny">${asked === 'failed' ? 'Your account could not be reached, so this cannot be changed just now. <button class="under" data-act="retry">Try again</button>' : 'Checking your account…'}</p>` : ''}`;
}
async function lookUp() {
  if (!account?.user) { handle = undefined; asked = ''; privacy(); return; }
  asked = 'asking'; privacy();
  handle = await account.shared(); asked = handle === undefined ? 'failed' : ''; privacy();
}
async function flip() {
  if (busy || !account) return;
  const going = !handle, had = loadProfile().ranks, told = had !== false;   // someone who has hidden their ranks before is not shown them again
  if (going && !(await ask(`Make your profile public? Anyone with the link will see ${loadProfile().name ? `the name “${loadProfile().name}”` : 'no name (you have not set one)'}, your level, ${told ? 'your rank in each course you have started, ' : ''}streak, badges and deck. You can make it private again at any time.`, 'Make it public'))) return;
  busy = true; privacy();
  if (going) setRanks(told);
  const r = await account.share(going); busy = false;
  if (r === undefined) { if (going) setRanks(had); toast('That did not work. Nothing has changed.'); } else { handle = r; toast(going ? 'Your profile is public' : 'Your profile is private: the link no longer works'); }
  privacy(); view.querySelector<HTMLElement>('.sw')?.focus();
}

/** Keeps whether the course ranks may be shown; undefined is not having been asked. */
function setRanks(on: boolean | undefined) { const p = loadProfile(); if (on === undefined) delete p.ranks; else p.ranks = on; saveProfile(p); }
async function flipRanks() {
  if (busy || !account || !handle) return;
  const had = loadProfile().ranks, on = had !== true;
  busy = true; setRanks(on); privacy();
  const ok = await account.reshare(); busy = false;
  if (!ok) { setRanks(had); toast('That did not work. Nothing has changed.'); } else toast(on ? 'Your course ranks are showing' : 'Your course ranks are hidden');
  privacy(); view.querySelector<HTMLElement>('[data-act="ranks"]')?.focus();
}

// ---------- someone else's ----------
let turn = 0;
async function theirs(h: string) {
  const my = ++turn;
  view.innerHTML = '<section class="pane"><p class="teach" role="status">Opening the profile…</p></section>'; weather('major-17');
  let got: Awaited<ReturnType<typeof sharedProfile>> | undefined;
  try { got = HANDLE.test(h) ? await sharedProfile(h) : null; } catch { got = undefined; }
  if (my !== turn) return;
  if (!got) { view.innerHTML = `<section class="pane"><h1>${got === null ? 'Private' : 'Out of reach'}</h1><p class="teach">${got === null ? 'This profile is private, or the link is not quite right.' : 'The profile could not be loaded. Check your connection and try again.'}</p>${got === null ? '' : '<button class="btn" data-act="reopen">Try again</button>'}<a class="btn ghost" href="learn.html">Walk the Path</a></section>`; return; }
  const f: Face = readFace(got.data), name = String(got.name ?? '').slice(0, 40).trim() || 'A reader', met = Object.keys(f.cards).length;
  view.innerHTML = `<section class="who"><span class="mini gold">${cardImg(best(f.cards), true)}</span><div><h1>${esc(name)}</h1><p class="lbl over">Level ${f.level}</p></div></section>${f.ranks ? ranksRow(f.ranks) : ''}
    ${group('In Lumerian', [cell(f.streak, 'day streak'), cell(met, 'cards met'), cell(Object.values(f.cards).filter((x) => x === 'gold').length, 'gold cards'), cell(f.badges.length, 'badges')])}
    <section class="grp"><h2 class="g-name">Deck</h2>${deckGrid(f.cards)}</section>
    <section class="grp"><h2 class="g-name">Badges</h2>${f.badges.length ? badgeList(f.badges) : '<p class="teach small">None yet.</p>'}</section>
    <section class="pane"><a class="btn" href="learn.html">Walk the Path yourself</a></section>`;
  weather(best(f.cards));
}

// ---------- the page ----------
function route() {
  const h = new URLSearchParams(location.hash.slice(1)).get('u'); scrollTo(0, 0);
  $('.acct').hidden = h !== null; $('.bar .title').textContent = h !== null ? 'Shared profile' : 'Your profile';
  if (h !== null) { void theirs(h); return; }
  turn++; mine();
  if (!account) { account = new Account($('#account'), makeFace); account.onChange = () => void lookUp(); }
}
view.addEventListener('change', (e) => {
  const t = e.target as HTMLInputElement; if (t.id !== 'name') return;
  const p = loadProfile(); p.name = t.value.trim(); saveProfile(p); t.value = p.name; toast('Name saved');
});
view.addEventListener('keydown', (e) => { if (e.key === 'Enter' && (e.target as HTMLElement).id === 'name') (e.target as HTMLElement).blur(); });
view.addEventListener('click', (e) => {
  const act = (e.target as HTMLElement).closest<HTMLElement>('[data-act]')?.dataset.act;
  if (act === 'switch') void flip();
  else if (act === 'ranks') void flipRanks();
  else if (act === 'signin') { $('.acct').scrollIntoView({ block: 'center' }); $('#account').querySelector<HTMLElement>('input')?.focus({ preventScroll: true }); }
  else if (act === 'retry') void lookUp();
  else if (act === 'reopen') route();
  else if (act === 'copy') navigator.clipboard.writeText(link()).then(() => toast('Link copied'), () => { prompt('Copy your link', link()); });
});
addEventListener('hashchange', route);
route();
wireBadges();
