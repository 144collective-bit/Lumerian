// The practice page and its round. What the page says is ready to grow is read from the round itself, so the two always agree.
import { stageOf, type CardKnown } from '../learn/state';
import { subjects, type Ex } from './kit';

/** Up to four things that this round asks about and that are not yet at full light, the least known first, by the name each is kept under. */
export function growing(round: Ex[], known: Record<string, { b: number }>): string[] {
  const b = (k: string) => known[k]?.b ?? 0;
  return [...new Set(round.flatMap(subjects))].filter((k) => stageOf(known[k] as CardKnown | undefined) !== 'gold').sort((x, y) => b(x) - b(y)).slice(0, 4);
}
/** Keeps the round a page has shown until it is played. It is played once; without one waiting, a new one is built. */
export function table(build: () => Ex[]) {
  let waiting: Ex[] | null = null;
  return { show: (): Ex[] => (waiting = build()), take: (): Ex[] => { const x = waiting ?? build(); waiting = null; return x; }, clear: () => { waiting = null; } };
}
