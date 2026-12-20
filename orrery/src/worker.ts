import { api, setOptions } from './compute';
import { ephemerisReady } from './ephemeris-data';
import { ensureEphemeris } from './ephemeris';

const DAY = 864e5;
/** The span of time a search covers, so the right Swiss Ephemeris blocks are loaded before it runs. */
function span(fn: string, args: unknown[]): [number, number] | null {
  const n = (i: number) => Number(args[i]);
  if (fn === 'eventsFor') return [n(0), n(0) + n(1) * DAY];
  if (fn === 'timeline') return [n(1), n(1) + n(2) * DAY];
  if (fn === 'ahead') return [n(1), n(1) + 3 * 365 * DAY];
  if (fn === 'cycle') return [n(1) - 3 * 365 * DAY, n(1) + 3 * 365 * DAY];
  if (fn === 'voc') return [n(0) - 3 * DAY, n(0) + 4 * DAY];
  if (fn === 'solarReturn') return [n(1), n(1) + 400 * DAY];
  // the calendar's searches reach back and ahead of their range: a window open at its start, a retrograde begun before it
  if (fn === 'lunar' || fn === 'sunDays') return [n(0) - 5 * DAY, n(0) + (n(1) + 5) * DAY];
  if (fn === 'goodTimes') return [n(1) - 420 * DAY, n(1) + (n(2) + 420) * DAY];
  if (fn === 'retroSpans') return [n(0) - 420 * DAY, n(0) + (n(1) + 420) * DAY];
  if (fn === 'personal') return [n(1) - 320 * DAY, n(1) + (n(2) + 320) * DAY];
  if (fn === 'transitSpans') return [n(1) - 420 * DAY, n(1) + (n(2) + 420) * DAY];
  return null;
}

self.onmessage = async (e: MessageEvent<{ id: number; fn: keyof typeof api; args: unknown[]; opts: { trueNode: boolean; zodiac: 'tropical' | 'lahiri' | 'fagan' } }>) => {
  const { id, fn, args, opts } = e.data;
  // searches always run on the full-precision tables
  await ephemerisReady;
  const range = span(fn, args); if (range) await ensureEphemeris(range[0], range[1]);
  try {
    setOptions(opts);
    const result = (api[fn] as (...a: unknown[]) => unknown)(...args);
    (self as unknown as Worker).postMessage({ id, result });
  } catch (err) {
    (self as unknown as Worker).postMessage({ id, error: String(err) });
  }
};
