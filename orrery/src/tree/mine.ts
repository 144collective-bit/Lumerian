// Whose Tree it is: the Sun, Moon and rising sign of a saved birth chart, or, for whatever is not known, those of today's sky. It is
// worked out on the device, and only once the last unit is reached, because it needs the planets' positions.
import { signAtLon } from '../wheel/course';
import { threeOfMe, who } from '../wheel/lit';
import type { LearnState } from '../learn/state';
import { letterOfSign, type Own } from './own';
export function myThree(l: LearnState): Own[] {
  const me = who(l), known = threeOfMe(me), now = [signAtLon(me.sky.lon[0]), signAtLon(me.sky.lon[1]), me.day ? signAtLon(me.day.asc) : 0];
  return (['sun', 'moon', 'rise'] as const).map((w, i) => ({ who: w, k: letterOfSign(known[i] ?? now[i]), yours: known[i] != null }));
}
