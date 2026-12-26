// The astrology side of the learning tile on Home: the learner's own wheel drawn small, the next lesson, and the sky today.
// Home loads this only when it is wanted, since it brings the whole course with it.
import './ring.css';
import './tile.css';
import { isDue, levelInfo, skyOf, stageOf, type LearnState } from '../learn/state';
import { KINDS, LESSONS, PHASES, UNITS, elOf, elongation, moonLine, nextLesson, phaseOf, signAtLon, signName, unitOf } from './course';
import { BODIES, skyNow, wheelFig, who } from './lit';
import { litPath } from './orbs';
import { EL_RGB, ringSvg } from './ring';
import { skyRank } from './state';

/** One course's share of the tile. Home adds what both share: the streak, the quests and the level bar. */
export interface Side {
  art: string; to: string; over: string; title: string; line: string; go: string;
  /** Nothing of this course has been done yet. */
  fresh: boolean;
  /** The row beneath: the card of the day, or the sky today. */
  daily: string;
  stats: [href: string, big: string, small: string, on?: boolean][];
  rewards: string; colour?: string;
}
export function skySide(l: LearnState, today: string): Side {
  const s = skyOf(l), me = who(l), n = nextLesson(s.done), u = n && unitOf(n.id), fresh = !s.xp, v = levelInfo(l.xp), known = Object.values(s.known), met = known.length, due = known.filter((c) => isDue(c, today)).length;
  const bright = known.filter((c) => ['colour', 'gold'].includes(stageOf(c))).length, sky = skyNow(), moon = signAtLon(sky.lon[BODIES.indexOf('moon')]), phase = PHASES[phaseOf(sky)].name, walked = LESSONS.filter((x) => s.done[x.id]).length;
  return {
    fresh, to: `wheel.html#${n ? `l=${n.id}` : 'practice'}`, go: fresh ? 'Begin' : n ? 'Continue' : 'Practise', rewards: 'wheel.html#rewards', colour: EL_RGB[elOf(moon)],
    art: `<span class="hp-wheel">${ringSvg({ ...wheelFig(l, me), open: false, names: false })}</span>`,
    over: fresh ? 'Learn astrology' : u && n ? `Unit ${UNITS.indexOf(u) + 1} · lesson ${u.lessons.indexOf(n) + 1} of ${u.lessons.length}` : 'The Wheel · finished',
    title: n?.title ?? 'Keep your sky bright',
    line: fresh ? 'Light a wheel of your own, a few minutes a day, from the twelve signs to a whole chart.' : `Level ${v.level} ${skyRank(s.xp)[1]}`,
    daily: `<a class="hp-cod sky" href="astrology.html"><svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="16"/><path d="${litPath(20, 20, 16, elongation(sky))}"/></svg><span><small><i class="wide">The sky today · </i>${phase}</small><b>Moon in ${signName(moon)}</b><small>${moonLine(moon)}</small></span></a>`,
    stats: [['profile.html', String(l.xp), `XP, ${v.need - v.into} to level ${v.level + 1}`], ['wheel.html#wheel', `${walked}<i>/${LESSONS.length}</i>`, 'lessons done'], ['wheel.html#sky', `${met}<i>/${KINDS.reduce((a, k) => a + k.n, 0)}</i>`, `parts of the sky met, ${bright} in colour`], ['wheel.html#practice', String(due), due ? 'ready to practise' : 'to practise, all bright', due > 0]],
  };
}
