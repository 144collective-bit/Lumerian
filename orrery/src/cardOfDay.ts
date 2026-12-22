import { DECK } from './correspondences';
import { dayKey } from './progress';

/** One card for each calendar day, the same all day and on every device. */
export function cardOfDay(d: Date) {
  let h = 2166136261;
  for (const ch of dayKey(d)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
  return DECK[(h >>> 0) % DECK.length];
}
