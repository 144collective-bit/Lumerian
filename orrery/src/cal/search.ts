// Finding any event or moment of the sky across a year, from the search box of the Agenda. A year takes the worker some
// seconds, so it is worked out two months at a time, nearest first, and what is found shows as it comes (see
// `CalendarPage.seek`). What was typed is matched by the beginnings of its words, in any order: "full moon cancer",
// "mercury march", "sam 2027".
import { daysBetween, noon, shiftDay } from './model';
import { layerOf, type CalItem, type Layer } from './data';

const plain = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’‘]/g, "'").toLowerCase();
export const wordsOf = (q: string) => plain(q).split(/[\s,.;:!?"“”()·–—-]+/).filter(Boolean);
/** Whether there is enough typed to search a year for: two letters, or one planet's glyph. */
export const isSearch = (q: string) => { const t = plain(q).trim(); return t.length > 1 || /[^\x00-\x7f]/.test(t); };

const months = new Map<string, string[]>(); // "2027-03" → the names its days go by
function monthNames(ym: string): string[] {
  let n = months.get(ym);
  if (!n) { const d = noon(`${ym}-01`); months.set(ym, n = [d.toLocaleDateString(undefined, { month: 'long' }), d.toLocaleDateString('en', { month: 'long' }), d.toLocaleDateString(undefined, { month: 'short' }), d.toLocaleDateString('en', { month: 'short' })].map(plain)); }
  return n;
}
const texts = new WeakMap<CalItem, string[]>();
function textOf(it: CalItem): string[] {
  let t = texts.get(it);
  if (!t) texts.set(it, t = wordsOf(`${it.title} ${it.sub ?? ''} ${it.glyph} ${layerOf(it.layer).name} ${it.layer === 'mine' ? it.about ?? '' : ''}`).flatMap((w) => (w.includes("'") ? [w, ...w.split("'").filter(Boolean)] : [w])));
  return t;
}
/** Whether every word is found in an item: in its title, the line beneath, its glyph, its layer, the notes of an event of
 *  one's own, or its day, month or year. A month's short name counts beside other words, so that "mar" alone still means Mars. */
export function found(it: CalItem, words: string[]): boolean {
  if (!words.length) return false;
  const text = textOf(it);
  return words.every((w) => {
    if (text.some((t) => t.startsWith(w))) return true;
    if (/^\d{4}$/.test(w)) return it.date.startsWith(w) || it.last.startsWith(w);
    if (/^\d{1,2}$/.test(w)) return words.length > 1 && (Number(it.date.slice(8)) === Number(w));
    if (w.length < 3) return false;
    return [it.date.slice(0, 7), it.last.slice(0, 7)].some((ym) => { const [a, b, c, d] = monthNames(ym); return w === a || w === b || (w.length > 3 && (a.startsWith(w) || b.startsWith(w))) || (words.length > 1 && (w === c || w === d)); });
  });
}

/** The two-month blocks that cover the days from one to another, in order. */
export function blocks(from: string, to: string): [string, string][] {
  const out: [string, string][] = [];
  let y = Number(from.slice(0, 4)), m = Math.floor((Number(from.slice(5, 7)) - 1) / 2) * 2;
  const key = () => `${y}-${String(m + 1).padStart(2, '0')}-01`;
  while (key() <= to) { const a = key(); m += 2; if (m > 11) { m = 0; y++; } out.push([a, shiftDay(key(), -1)]); }
  return out;
}
/** The items of several blocks as one list: what runs over the edge of a block is in both, and kept once. */
export function joined(lists: CalItem[][], from: string, to: string): CalItem[] {
  const seen = new Set<string>(), out: CalItem[] = [];
  for (const l of lists) for (const it of l) {
    if (it.last < from || it.date > to || it.id.startsWith('voc:') || it.id.startsWith('mi:')) continue;
    const k = it.layer === 'mine' || it.layer === 'journal' ? it.id : `${it.layer}|${it.title}|${it.date}|${it.last}|${it.glyph}`;
    if (!seen.has(k)) { seen.add(k); out.push(it); }
  }
  return out.sort((a, b) => a.date.localeCompare(b.date) || Number(b.allDay) - Number(a.allDay) || a.start - b.start);
}

export interface Hit { it: CalItem; /** how many more times a repeating event comes in the days searched */ more: number }
/** What the words find, a repeating event of one's own once with the count of its other times, and how many more there are
 *  on layers that are switched off. */
export function hits(items: CalItem[], q: string, layers: Record<Layer, boolean> | null): { list: Hit[]; off: number } {
  const words = wordsOf(q), list: Hit[] = [], own = new Map<string, Hit>(); let off = 0;
  for (const it of items) {
    if (!found(it, words)) continue;
    if (layers && !layers[it.layer]) { off++; continue; }
    const id = it.ref.eventId, was = id ? own.get(id) : undefined;
    if (was) { was.more++; continue; }
    const h = { it, more: 0 }; list.push(h); if (id) own.set(id, h);
  }
  return { list, off };
}
/** "Today", "Tomorrow", "In 5 days", "In 3 months", "2 months ago". */
export function away(k: string, today: string): string {
  const n = daysBetween(today, k), a = Math.abs(n);
  if (!n) return 'Today'; if (n === 1) return 'Tomorrow'; if (n === -1) return 'Yesterday';
  const [c, unit] = a < 14 ? [a, 'day'] : a < 60 ? [Math.round(a / 7), 'week'] : [Math.round(a / 30.44), 'month'], s = `${c} ${unit}${c === 1 ? '' : 's'}`;
  return n > 0 ? `In ${s}` : `${s} ago`;
}
