// The Kabbalah side of the learning tile on Home: the learner's own Tree drawn small, the next lesson, and the lamp of the day.
// Home loads this only when it is wanted, since it brings the whole course with it.
import './tile.css';
import { isDue, levelInfo, stageOf, treeOf, type LearnState } from '../learn/state';
import type { Side } from '../wheel/tile';
import { LESSONS, UNITS, mapOf, nextLesson, sphere, unitOf } from './course';
import { hueOf, lampSvg, shades, treeSmall } from './lamps';
import { treeRank } from './state';

/** Each day of the week, from Sunday, belongs to one of the seven old planets, and so to its lamp. */
export const LAMP_OF_DAY: [lamp: number, line: string][] = [
  [6, 'The Sun’s day: find your balance'],
  [9, 'The Moon’s day: notice your dreams'],
  [5, 'Mars’s day: do the hard thing first'],
  [8, 'Mercury’s day: put it into words'],
  [4, 'Jupiter’s day: give a little more'],
  [7, 'Venus’s day: do something you love'],
  [3, 'Saturn’s day: finish one thing'],
];
export function treeSide(l: LearnState, today: string): Side {
  if (typeof document !== 'undefined' && !document.querySelector('.tl-shades')) document.body.insertAdjacentHTML('afterbegin', shades());
  const s = treeOf(l), n = nextLesson(s.done), u = n && unitOf(n.id), fresh = !s.xp, v = levelInfo(l.xp), known = Object.values(s.known), due = known.filter((c) => isDue(c, today)).length;
  const bright = known.filter((c) => ['colour', 'gold'].includes(stageOf(c))).length, [lamp, line] = LAMP_OF_DAY[new Date(`${today}T12:00:00`).getDay()], name = sphere(lamp).name;
  return {
    fresh, to: `tree.html#${n ? `l=${n.id}` : 'practice'}`, go: fresh ? 'Begin' : n ? 'Continue' : 'Practise', rewards: 'tree.html#rewards',
    art: `<span class="hp-tree">${treeSmall(mapOf(s.done))}</span>`,
    over: fresh ? 'Learn Kabbalah' : u && n ? `Unit ${UNITS.indexOf(u) + 1} · lesson ${u.lessons.indexOf(n) + 1} of ${u.lessons.length}` : 'The Tree · finished',
    title: n?.title ?? 'Keep your Tree bright',
    line: fresh ? 'Light the Tree of Life lamp by lamp, a few minutes a day, from the ground to the crown.' : `Level ${v.level} ${treeRank(s.xp)[1]}`,
    daily: `<a class="hp-cod lamp" style="--c:${hueOf(lamp)}" href="kabbalah.html#${name.toLowerCase()}">${lampSvg(lamp)}<span><small>Lamp of the day</small><b>${name}</b><small>${line}</small></span></a>`,
    stats: [['profile.html', String(l.xp), `XP, ${v.need - v.into} to level ${v.level + 1}`], ['tree.html#tree', `${LESSONS.filter((x) => s.done[x.id]).length}<i>/${LESSONS.length}</i>`, 'lessons done'], ['tree.html#spheres', `${known.length}<i>/32</i>`, `lamps and letters met, ${bright} in colour`], ['tree.html#practice', String(due), due ? 'ready to practise' : 'to practise, all bright', due > 0]],
  };
}
