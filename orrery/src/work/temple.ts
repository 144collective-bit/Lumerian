// The temple as it is seen: one room at a time, the plain list of all eleven, and the two notes that greet someone at the door.
// It only makes HTML from what it is given; what a press does is in main.ts.
import { LESSONS, SCORED, UNITS, canPractise, metEls, metalsMet, opsMet, prinsMet, qualsMet, stagesMet, type Lesson } from './course';
import { ELS, METAL, METALS, nameOf } from './facts';
import { keysMet } from './keys';
import { ROOMS, dueIn, isReturning, lessonsIn, nextDoor, nextFor, opens, roomNow, roomOf, written, type Level, type Room } from './rooms';
import { sceneStill } from './stills';
import { workOf, type LearnState, type WorkState } from '../learn/state';
import { sigilPath } from '../deck/sigils';
import { SIGNS } from '../correspondences';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
/** What each title says of its learner. */
export const TITLES: [Level, string][] = [['Neophyte', 'You are learning the language.'], ['Adept', 'You can read the Work.'], ['Master', 'You have come up into the light.']];

// ---------- the signs on the wall ----------
/** One sign, drawn in a square of 100, set in the wall at a place and a size. */
const sign = (d: string, x: number, y: number, w: number) => `<path style="--k:${w / 100}" transform="translate(${(x - w / 2).toFixed(1)} ${(y - w / 2).toFixed(1)}) scale(${w / 100})" d="${d}"/>`;
const ring = (x: number, y: number, r: number) => `<circle cx="${x}" cy="${y}" r="${r}"/>`;
const spot = (i: number, n: number, d: number) => { const a = (-90 + (i * 360) / n) * (Math.PI / 180); return [150 + d * Math.cos(a), 120 + d * Math.sin(a)] as const; };
const star = (n: number, by: number, d: number) => `<path d="M${Array.from({ length: n }, (_, i) => spot((i * by) % n, n, d).map((v) => v.toFixed(1)).join(' ')).join('L')}Z"/>`;
/** What is carved in a room that has no picture of its own yet: the signs it teaches, side by side, with nothing joining them. */
const SIGNS_IN: Partial<Record<string, () => string>> = {
  court: () => ELS.map((e) => { const [x, y] = { air: [150, 36], fire: [254, 120], water: [150, 204], earth: [46, 120] }[e]; return sign(sigilPath(nameOf(e))!, x, y, 74); }).join('') + ring(150, 120, 34) + star(5, 2, 27),
  fire: () => sign(sigilPath('Sulphur')!, 52, 120, 92) + sign(sigilPath('mercury')!, 150, 120, 98) + sign(sigilPath('Salt')!, 248, 120, 92),
  treasury: () => METALS.map((m) => METAL[m].planet.replace('the ', '').toLowerCase()).sort((a, b) => Number(b === 'sun') - Number(a === 'sun')).map((p, i) => { const [x, y] = i ? spot(i - 1, 6, 86) : [150, 120]; return sign(sigilPath(p)!, x, y, i ? 50 : 66); }).join(''),
  star: () => ring(150, 120, 116) + ring(150, 120, 70) + SIGNS.map((s, i) => { const [x, y] = spot(i, 12, 93); return sign(sigilPath(s.name)!, x, y, 27); }).join('') + star(7, 3, 56),
};
/** The room as a picture, and what is carved on its wall. A shut room is dark, and its signs hold no light. */
export function sceneHtml(room: Room, l: LearnState): string {
  const open = lessonsIn(room).some((x) => opens(x.id, workOf(l))), cut = SIGNS_IN[room.id]?.();
  return `<div class="sc-in${open ? '' : ' shut'}" data-still="${room.still}">${sceneStill(room.still)}${cut ? `<svg class="sc-cut" viewBox="0 0 300 240" aria-hidden="true">${['lip', 'cut', 'halo', 'neon'].map((c) => `<g class="${c}">${cut}</g>`).join('')}</svg>` : ''}</div>`;
}

// ---------- a room ----------
/** What a lesson has come to, or what it asks of you. */
export function lessonLine(x: Lesson, l: LearnState): string {
  const s = workOf(l), d = s.done[x.id];
  if (d) return d.best >= 1 ? 'Finished without a mistake' : `Finished, best ${Math.round(d.best * 100)}%`;
  return !opens(x.id, s) ? needs(x) : x.kind === 'boss' ? `Challenge, ${x.build(Math.random).filter(SCORED).length} questions` : 'About 3 minutes';
}
/** What has to be finished before a lesson opens; said with its room, when that is another one. */
export function needs(x: Lesson): string {
  const before = LESSONS[LESSONS.indexOf(x) - 1], there = roomOf(before.id)!;
  return there === roomOf(x.id) ? `Finish “${before.title}” first` : `Finish ${there.name} first`;
}
function rowHtml(x: Lesson, l: LearnState, due: Lesson | null): string {
  const s = workOf(l), how = s.done[x.id] ? 'done' : x === due ? 'next' : opens(x.id, s) ? 'open' : 'shut';
  return `<li><button class="rm-row ${how}" data-lesson="${x.id}"><i class="ic ${{ done: 'tick', next: 'go', open: 'dot', shut: 'lock' }[how]}" aria-hidden="true"></i><span><b>${esc(x.title)}</b><small>${how === 'next' ? 'Next. ' : ''}${esc(lessonLine(x, l))}</small></span></button></li>`;
}
/** A shut room: the one button leads to where there is something to do, and the line under it says how that leads here. */
function lockedHtml(room: Room, s: WorkState): string {
  const now = roomNow(s), before = roomOf(LESSONS[LESSONS.indexOf(lessonsIn(room)[0]) - 1].id)!, to = dueIn(before, s) ? before : now;
  const why = to === before ? `Finish ${before.name} first.` : `You are in ${now.name} now; ${nextDoor(now) === before ? `${before.name} comes next` : `this one opens after ${before.name}`}.`;
  return `<a class="btn" href="${to === now ? '#work' : `#r=${to.id}`}">Go to ${esc(to.name)}</a><p class="rm-word"><i class="ic lock" aria-hidden="true"></i>This room is locked. ${esc(why)}</p>`;
}
export function roomHtml(room: Room, l: LearnState): string {
  const s = workOf(l), all = lessonsIn(room), got = all.filter((x) => s.done[x.id]).length, due = dueIn(room, s), next = nextFor(s), door = nextDoor(room);
  const units = UNITS.filter((u) => room.chapters.includes(u.id)), word = (t: string) => `<p class="rm-word">${esc(t)}</p>`;
  const carry = (but?: Room) => { const r = next && roomOf(next.id); return next && r && r !== but ? `<button class="rm-too" data-start="${next.id}">Or carry on in ${esc(r.name)}</button>` : ''; };
  const go = due ? `<button class="btn" data-start="${due.id}">${got ? 'Continue' : 'Begin'}</button>${word(`Lesson ${all.indexOf(due) + 1} of ${all.length}: ${due.title}`)}`
    : !got ? lockedHtml(room, s)
      : door && opens(lessonsIn(door)[0].id, s) ? `<a class="btn" href="#r=${door.id}">Through the next door</a>${word(`This room is finished. Next: ${door.name}`)}${carry(door)}`
        : `<button class="btn" data-act="practice">Practise</button>${word('This room is finished. The next one is not built yet.')}${carry()}`;
  return `<section class="room${!due && !got ? ' locked' : ''}" data-room="${room.id}" aria-labelledby="rm-name">
    <header class="rm-head"><p class="rm-at">${room.level} level · Room ${room.n} of ${ROOMS.length}</p><h1 id="rm-name" tabindex="-1">${esc(room.name)}</h1><p class="rm-line">${esc(room.line)}</p></header>
    <div class="rm-body"><div class="rm-go"><div class="rm-far" role="img" aria-label="${got} of ${all.length} lessons finished">${all.map((x) => `<i class="${s.done[x.id] ? 'on' : x === due ? 'now' : ''}"></i>`).join('')}</div>${go}</div>
    ${units.map((u) => `${units.length > 1 ? `<h2 class="rm-ch">${esc(u.name)}${u.lessons.length ? '' : '<small>Not built yet</small>'}</h2>` : ''}${u.lessons.length ? `<ol class="rm-list" aria-label="${esc(u.name)}">${u.lessons.map((x) => rowHtml(x, l, due)).join('')}</ol>` : ''}`).join('')}</div></section>`;
}

/** What the end of a room leads to. A door is only said to open when nobody has been through it yet. */
export function afterRoom(room: Room, s: WorkState): string {
  const next = nextFor(s), to = next && roomOf(next.id); if (!to) return 'Every lesson here is finished. More rooms are coming.';
  return to.n > room.n && !lessonsIn(to).some((x) => s.done[x.id] || s.open?.includes(x.id)) ? `The next door is open: ${to.name}` : `Next: ${to.name}`;
}

// ---------- the list of rooms ----------
/** How many words of the language have been met so far. */
export const wordsMet = (done: WorkState['done']) => [keysMet, metEls, qualsMet, prinsMet, metalsMet, stagesMet, opsMet].reduce((n, met) => n + met(done).length, 0);
/** Eleven names under three headings, and below them the three other pages. Nothing joins the names. */
export function roomListHtml(l: LearnState, here: string): string {
  const s = workOf(l), words = wordsMet(s.done);
  const line = (r: Room) => {
    const all = lessonsIn(r), got = all.filter((x) => s.done[x.id]).length, open = all.some((x) => opens(x.id, s)), whole = got > 0 && got === all.length;
    const name = `<span class="rl-n" aria-hidden="true">${r.n}</span><b>${esc(r.name)}</b>`;
    if (!written(r)) return `<li><span class="rl-row none">${name}<small>Not built yet</small></span></li>`;
    const state = `${r.id === here ? '<em>Here</em>' : ''}${whole ? '<i class="ic tick" role="img" aria-label="Finished"></i>' : !open ? '<i class="ic lock" role="img" aria-label="Locked"></i>' : r.id === here ? '' : `<small>${got} of ${all.length}</small>`}`;
    return `<li><a class="rl-row${whole ? ' whole' : open ? '' : ' shut'}" href="#r=${r.id}" data-go${r.id === here ? ' aria-current="true"' : ''}>${name}${state}</a></li>`;
  };
  const page = (to: string, name: string, say: string) => `<a class="rl-page" href="#${to}" data-go><b>${name}</b><small>${say}</small></a>`;
  return `<div class="rl">${TITLES.map(([level]) => `<section data-level="${level}"><h3>${level}</h3><ul>${ROOMS.filter((r) => r.level === level).map(line).join('')}</ul></section>`).join('')}</div>
    <nav class="rl-pages" aria-label="More in the temple">${page('practice', 'Practice', canPractise(s.done) ? '8 questions' : 'Not open yet')}${page('elements', 'Language', words ? `${words} ${words === 1 ? 'word' : 'words'}` : 'No words yet')}${page('rewards', 'Rewards', `${l.day.paid.length} of 3 quests`)}</nav>`;
}

// ---------- at the door ----------
/** For someone who learned here before there was a temple. Empty for everyone else. */
export function noteHtml(s: WorkState): string {
  if (!isReturning(s)) return '';
  const on = nextFor(s), back = on && !on.id.startsWith('h') ? on : null;
  return `<p class="rm-at">Something new</p><h2>The Work has become a temple</h2><p class="teach">Your finished lessons are safe. Two new rooms now come first. Your level and points stay; the old titles are now three: Neophyte, Adept and Master.</p>
    <button class="btn" data-start="h1-1">Start at the Gate</button>${back ? `<button class="btn ghost" data-start="${back.id}">Carry on where I was</button>` : ''}`;
}
export const welcomeHtml = () => `<p class="rm-at">Welcome</p><h2>Hermetics</h2><p class="teach">Alchemy, told by Hermes. Walk into an old temple, learn its language room by room, and use it to understand the Great Work.</p>
    <p class="teach small">This is alchemy as history and symbol. There is nothing here to mix or heat at home.</p><button class="btn" data-hello>Enter</button>`;
/** The three titles. They come from the two tests, neither of them built yet, and not from experience. */
export const titlesHtml = (mine: Level) => `<ol class="ti">${TITLES.map(([t, line], i) => `<li data-level="${t}" class="${t === mine ? 'now' : TITLES.findIndex(([x]) => x === mine) > i ? 'on' : ''}"><b>${t}</b><span>${line}</span><small>${t === mine ? 'You are here' : ['Where everyone starts', 'After the first test, not built yet', 'After the second test, not built yet'][i]}</small></li>`).join('')}</ol>`;
