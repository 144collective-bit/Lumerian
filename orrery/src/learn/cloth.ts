// The cloth with the ten places of the Celtic Cross, drawn the same way wherever it is shown.
import { cardImg } from './play';
import { SEATS } from './table';

export interface Cloth { /** A card for each place, or nothing. */ slugs?: string[]; lit?: number[]; turned?: number[]; /** Cards lying face down. */ down?: number[] }
export function clothHtml(c: Cloth, seat?: (k: number) => string, cls = ''): string {
  return `<div class="cloth ${cls}">${SEATS.map(([x, y], k) => {
    const s = c.slugs?.[k], a = `class="seat10 k${k}${c.lit?.includes(k) ? ' lit' : ''}${s ? ' full' : ''}${c.turned?.includes(k) ? ' over' : ''}${c.down?.includes(k) ? ' down' : ''}" data-k="${k}" style="--x:${x};--y:${y};--i:${k}"`, inner = c.down?.includes(k) ? '' : s ? cardImg(s) : `<i>${k + 1}</i>`;
    return seat ? `<button ${a} aria-label="${seat(k)}">${s ? inner : ''}</button>` : `<span ${a}>${inner}</span>`;
  }).join('')}</div>`;
}
