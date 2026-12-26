// A card for each course on your own profile: its picture as you have lit it, your rank, and how far you are.
// Loaded after the page itself, because the pictures need all three courses.
import '../wheel/tile.css';
import '../tree/tile.css';
import { skySide } from '../wheel/tile';
import { LESSONS as SKY, metOrbs, metSigns } from '../wheel/course';
import { treeSide } from '../tree/tile';
import { LESSONS as TREE, metLetters, metSpheres } from '../tree/course';
import { LESSONS as PATH } from '../learn/course';
import { cardImg } from '../learn/play';
import { COURSES, rankSteps } from '../learn/ranks';
import { levelAt, skyOf, treeOf, type CourseId, type LearnState } from '../learn/state';

const several = (n: number, of: number, what: string) => `${n} of ${of} ${what}`;
/** `best` is the tarot card that stands for the reader. */
export function coursesHtml(l: LearnState, today: string, best: string): string {
  const steps = rankSteps(l), sky = skyOf(l), tree = treeOf(l), walked = (all: { id: string }[], done: Record<string, unknown>) => all.filter((x) => done[x.id]).length;
  const say: Record<CourseId, { art: string; to: string; done: number; of: number; lit: string }> = {
    tarot: { art: `<span class="cr-card">${cardImg(best)}</span>`, to: 'learn.html', done: walked(PATH, l.done), of: PATH.length, lit: several(Object.keys(l.cards).length, 78, 'cards met') },
    sky: { art: skySide(l, today).art, to: 'wheel.html', done: walked(SKY, sky.done), of: SKY.length, lit: `${several(metSigns(sky.done).length, 12, 'signs')}, ${several(metOrbs(sky.done).length, 10, 'planets')}` },
    tree: { art: treeSide(l, today).art, to: 'tree.html', done: walked(TREE, tree.done), of: TREE.length, lit: `${several(metSpheres(tree.done).length, 10, 'lamps')}, ${several(metLetters(tree.done).length, 22, 'letters')}` },
  };
  return COURSES.map((c) => {
    const x = say[c.id], step = steps[c.id], xp = c.own(l), next = c.ranks[(step ?? -1) + 1];
    return `<li><a class="cr ${c.id}" href="${x.to}"><span class="cr-art" aria-hidden="true">${x.art}</span><span class="cr-t"><small class="lbl">${c.name}</small><b>${step == null ? 'Not started yet' : c.ranks[step][1]}</b>
      <span class="cr-bar" aria-hidden="true"><i style="transform:scaleX(${(x.done / x.of).toFixed(3)})"></i></span><small>${several(x.done, x.of, 'lessons')}</small>${step == null ? '' : `<small>${x.lit}</small><small class="cr-n">${next ? `${(levelAt(next[0]) - xp).toLocaleString('en')} XP to ${next[1]}` : 'The highest rank'}</small>`}</span></a></li>`;
  }).join('');
}
