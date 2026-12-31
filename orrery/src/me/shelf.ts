// What the profile page lays out from plain numbers: the last twelve weeks with the months over them, the whole deck in
// its five parts with what has not been met face down, a number with its small picture, and the badges nearest to earning.
import { DECK } from '../correspondences';
import { dayKey } from '../progress';
import { EMBLEMS } from '../badges/emblems';
import { cardImg } from '../learn/play';
import type { Stage } from '../learn/state';
import type { Badge } from '../achievements';

export const WEEKS = 12;
/** The 84 days that end today, oldest first. */
export const lastDays = (now: Date) => Array.from({ length: WEEKS * 7 }, (_, i) => new Date(now.getFullYear(), now.getMonth(), now.getDate() - (WEEKS * 7 - 1) + i));
/** The month to write over each of the twelve columns: where a month begins, and over the first if the next is not too near. */
export function monthMarks(days: Date[]): (number | null)[] {
  const at = Array.from({ length: WEEKS }, (_, w) => days.slice(w * 7, w * 7 + 7).find((d) => d.getDate() === 1)?.getMonth() ?? null);
  if (at[0] === null && at[1] === null) at[0] = days[0].getMonth();
  return at;
}
export function daysHtml(practised: string[], now = new Date()): string {
  const on = new Set(practised), all = lastDays(now), n = all.filter((d) => on.has(dayKey(d))).length;
  return `<div class="months" aria-hidden="true">${monthMarks(all).map((m) => `<span>${m === null ? '' : new Date(2026, m, 1).toLocaleDateString('en-GB', { month: 'short' })}</span>`).join('')}</div>
    <div class="days" role="img" aria-label="Practised on ${n} of the last 84 days">${all.map((d, i) => `<i class="${on.has(dayKey(d)) ? 'on' : ''}${i === all.length - 1 ? ' now' : ''}" style="--w:${Math.floor(i / 7)}"></i>`).join('')}</div>
    <p class="legend"><span>12 weeks ago</span><span>${n} day${n === 1 ? '' : 's'} practised</span><span>Today</span></p>`;
}

const PARTS: [string, string][] = [['major', 'Major Arcana'], ['wands', 'Wands'], ['cups', 'Cups'], ['swords', 'Swords'], ['pentacles', 'Pentacles']];
/** Every card there is: those met as they are known, the rest face down. */
export function deckHtml(cards: Record<string, Stage>): string {
  return PARTS.map(([id, name]) => { const all = DECK.filter((c) => c.slug.startsWith(`${id}-`)), met = all.filter((c) => (cards[c.slug] ?? 'unmet') !== 'unmet').length;
    return `<div class="part p-${id}"><p class="part-h"><b>${name}</b><span>${met} of ${all.length}</span></p><div class="spread" role="img" aria-label="${name}: ${met} of ${all.length} cards met">${all.map((c) => { const s = cards[c.slug] ?? 'unmet'; return `<span class="mini ${s}">${s === 'unmet' ? '' : cardImg(c.slug).replace('<img', '<img loading="lazy"')}</span>`; }).join('')}</div></div>`; }).join('');
}

/** A badge's line drawing on a small dome of glass. */
export const seal = (emblem: string) => `<span class="seal" aria-hidden="true"><svg viewBox="-32 -32 64 64"><g class="em lo" transform="translate(.9 1.3)">${EMBLEMS[emblem]}</g><g class="em up">${EMBLEMS[emblem]}</g></svg></span>`;
export interface Num { n: string | number; label: string; pic: string; big?: boolean; of?: number }
export const numHtml = ({ n, label, pic, big, of }: Num) => `<div${big ? ' class="big"' : ''}><dt>${label}</dt><dd>${typeof n === 'number' ? `<span data-n="${n}">${n.toLocaleString('en')}</span>` : n}${of ? `<small> / ${of}</small>` : ''}</dd>${seal(pic)}</div>`;

/** The badges closest to being earned, never a secret one, nor one that has not been begun unless there is nothing else. */
export function nearest<T extends { b: Badge; on?: unknown; at?: [number, number] | null }>(all: T[], n = 3): T[] {
  const share = (x: T) => (x.at ? x.at[0] / x.at[1] : 0);
  return all.filter((x) => !x.on && !x.b.secret).sort((a, b) => share(b) - share(a)).slice(0, n);
}
