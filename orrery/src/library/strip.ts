// Your reading, on the shelf: the streak, the last seven days and the chapter to go on with, beneath the books.
// It is there once something has been read; the counts are those of the card on Home (src/reading.ts).
import { esc } from './data';
import { span, type Reading } from '../reading';

export interface Next { title: string; book: string; f: number; next: boolean }

/** The bars' heights in per cent: the longest day fills the space, and a day with any reading shows. */
export const bars = (days: { secs: number }[]) => { const top = Math.max(600, ...days.map((d) => d.secs)); return days.map((d) => (d.secs ? Math.max(12, Math.round((d.secs / top) * 100)) : 0)); };

export function stripHtml(r: Reading, n: Next | null): string {
  const h = bars(r.days);
  const day = (d: string, how: 'narrow' | 'long') => new Date(d + 'T12:00:00').toLocaleDateString([], { weekday: how });
  const word = r.today ? 'Read today' : r.streak ? 'Read today to keep it' : 'Read today to start one';
  const pct = n ? Math.round(n.f * 100) : 0;
  return `<div class="rs-streak"><b>${r.streak}</b><p><span>day streak</span><small>${word}</small></p></div>`
    + `<ul class="rs-week" aria-label="${span(r.week)} read in the last seven days">${r.days.map((d, k) => `<li class="${d.secs ? 'on' : ''}${k === 6 ? ' now' : ''}" title="${day(d.day, 'long')}: ${span(d.secs)}"><i style="--v:${h[k]}%"></i><small aria-hidden="true">${day(d.day, 'narrow')}</small><span class="sr-only">${day(d.day, 'long')}: ${span(d.secs)}</span></li>`).join('')}</ul>`
    + (n ? `<button class="rs-go" aria-label="${n.next ? 'Next' : 'Continue'}: ${esc(n.title)}, ${esc(n.book)}, ${pct}% read"><span class="rs-ring" style="--f:${pct}%"></span><span class="rs-t"><small>${n.next ? 'Next' : 'Continue'} · ${esc(n.book)}</small><b>${esc(n.title)}</b></span><em>${pct}%</em></button>` : '');
}
