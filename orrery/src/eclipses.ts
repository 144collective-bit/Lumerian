// The next solar and lunar eclipses, for the gold notes on Home's Sun, Moon and Node tiles in eclipse week and the
// "Eclipses" section of those planets' pages. Searched once an hour and remembered.
import * as A from 'astronomy-engine';
import { geo } from './ephemeris';

export interface Eclipse {
  /** the moment of greatest eclipse */
  at: number;
  solar: boolean;
  /** total, annular, partial or penumbral */
  kind: string;
  /** where it falls: the Sun's longitude for a solar eclipse, the Moon's for a lunar one */
  lon: number;
}

const DAY = 864e5;
/** how long before an eclipse its tiles turn gold; they stay gold to the end of its day */
export const ECLIPSE_WEEK = 7 * DAY;

let memo: { key: string; v: { solar: Eclipse; lunar: Eclipse } } | null = null;

/** The next solar and the next lunar eclipse whose day (on this device's clock) has not yet ended. */
export function nextEclipses(now: Date): { solar: Eclipse; lunar: Eclipse } {
  const from = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const key = `${from.getTime()}:${Math.floor(now.getTime() / 36e5)}`;
  if (memo?.key === key) return memo.v;
  const se = A.SearchGlobalSolarEclipse(from), le = A.SearchLunarEclipse(from);
  const v = {
    solar: { at: se.peak.date.getTime(), solar: true, kind: String(se.kind), lon: geo('sun', se.peak.date).lon },
    lunar: { at: le.peak.date.getTime(), solar: false, kind: String(le.kind), lon: geo('moon', le.peak.date).lon },
  };
  memo = { key, v };
  return v;
}

/** The eclipse of this week, if there is one: within seven days ahead, or earlier today. */
export function eclipseWeek(now: Date): Eclipse | null {
  const { solar, lunar } = nextEclipses(now), t = now.getTime();
  const near = [solar, lunar].filter((e) => e.at - t <= ECLIPSE_WEEK).sort((a, b) => a.at - b.at);
  return near[0] ?? null;
}

/** "Annular solar eclipse", "Penumbral lunar eclipse" */
export const eclipseName = (e: Eclipse) => `${e.kind[0].toUpperCase()}${e.kind.slice(1)} ${e.solar ? 'solar' : 'lunar'} eclipse`;
export const eclipseGlyph = (e: Eclipse) => (e.solar ? '◑' : '◐');
/** the half-disc drawn in place of ◑ or ◐, which most fonts draw too small to read */
export const eclipseIcon = (solar: boolean) => `<i class="ecl-d ${solar ? 's' : 'l'}" aria-hidden="true"></i>`;
