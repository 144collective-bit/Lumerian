import { geo } from '../ephemeris';
/** How far the Moon stands ahead of the Sun, 0 to 360, as the learner's own day begins and as it ends. It passes 180 on the day of a full Moon. */
export function moonToday(now = new Date()): [number, number] {
  const a = new Date(now), b = new Date(now); a.setHours(0, 0, 0, 0); b.setHours(24, 0, 0, 0);
  const e = (d: Date) => (((geo('moon', d).lonTrop - geo('sun', d).lonTrop) % 360) + 360) % 360; return [e(a), e(b)];
}
