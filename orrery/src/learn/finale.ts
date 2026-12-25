// The end of the whole Path: the deck laid out in three turning rings about The World, and what was done along the way.
import { DECK } from '../correspondences';
import { levelInfo, pathXp, stageOf, type LearnState } from './state';
import { cardImg } from './play';

/** What the ending says of the way walked: only what is true of this learner. */
export function walkedLine(l: LearnState): [string, string][] {
  const cards = Object.values(l.cards), gold = cards.filter((c) => stageOf(c) === 'gold').length, n = (x: number) => x.toLocaleString('en');
  return [[n(cards.length), cards.length === 1 ? 'card met' : 'cards met'], [n(l.all.right), 'right first time'], [n(l.top.run), 'best run'], gold ? [n(gold), gold === 1 ? 'card turned gold' : 'cards turned gold'] : [n(l.all.rounds), l.all.rounds === 1 ? 'round played' : 'rounds played']];
}
const RINGS: [number, number, number][] = [[0, 21, 23], [21, 49, 34.5], [49, 77, 46]];   // from, to, and how far out in hundredths
export function finaleHtml(l: LearnState, button: string): string {
  const mid = 'major-21', rest = DECK.map((c) => c.slug).filter((s) => s !== mid), v = levelInfo(l.xp, pathXp(l)), all = Object.keys(l.cards).length >= 78;
  const ring = ([a, b, out]: [number, number, number], k: number) => `<div class="fin-ring r${k}">${rest.slice(a, b).map((s, i) => { const st = stageOf(l.cards[s]); return `<span class="${st}" style="--a:${((360 / (b - a)) * i).toFixed(2)}deg;--o:${out};--i:${a + i}">${st === 'unmet' ? '' : cardImg(s)}</span>`; }).join('')}</div>`;
  return `<div class="won fin"><div class="fin-sky" aria-hidden="true"><div class="fin-mid">${cardImg(mid, true)}</div>${RINGS.map(ring).join('')}</div>
    <p class="lbl over">The end of the Path</p><h2>${all ? 'The whole deck is yours' : 'You walked the whole Path'}</h2><p class="teach">You set out like The Fool, with nothing but curiosity. Now the circle is closed, and you can sit down at any table and read.</p>
    <dl class="fin-n">${walkedLine(l).map(([a, b], i) => `<div style="--i:${i}"><dd>${a}</dd><dt>${b}</dt></div>`).join('')}</dl><p class="lbl xpt">Level ${v.level} · ${v.rank}</p><button class="btn go">${button}</button></div>`;
}
