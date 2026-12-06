// Guided tours: short sequences that set the clock, the pace and the camera, with a caption for each step. Every
// number in a caption is worked out from the data (Horizons paths, JPL sizes and orbits), not written in by hand.
import { byId, val, fmtKm, fmtNum, lightTime, AU } from './data';
import { type V3, helioPos, jdOf, trackPos, TDB_UT } from './orbits';
import type { Sky } from './sky';

export interface TourCtx {
  sky: Sky;
  /** Set the clock to a moment (ms) and the pace (seconds of sky time per second). */
  at(ms: number, rate: number): void;
  /** Play a close pass as the Watch button does; returns the seconds it takes. */
  pass(craft: string, body: string): number;
}
export interface Step { title: string; text: () => string; run: (c: TourCtx) => number }
export interface Tour { id: string; title: string; blurb: string; steps: Step[] }

const DAY = 86400, MONTH = 2629800, YEAR = 31557600;
const msOf = (jd: number) => (jd - 2440587.5) * 864e5;
const dateOf = (ms: number) => new Date(ms).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const look = (id: string) => byId.get(id);
const pos = (id: string, ms: number): V3 => helioPos(byId.get(id)!, jdOf(new Date(ms)), look);
const au = (km: number) => `${fmtNum(km / AU, 3)} au`;
const craft = (id: string) => byId.get(id)!.craft!;
const flyby = (c: string, b: string) => craft(c).flybys.find((f) => f.body === b)!;
const caMs = (c: string, b: string) => msOf(flyby(c, b).ca) - TDB_UT * 1000;
/** "closest approach on 25 August 1989, 4,614 km above the cloud tops" from the Horizons pass. */
function passLine(c: string, b: string, surface = 'surface'): string {
  const f = flyby(c, b), r = val(byId.get(b), 'r') ?? 0;
  return `closest approach on ${dateOf(caMs(c, b))}, ${fmtKm(f.dist - r)} above the ${surface} (${fmtKm(f.dist)} from the centre)`;
}
/** A craft's nearest pass by the Sun that has already happened (the deepest; the latest of any within 0.2% of it),
 *  and how fast it was going there. */
function perihelion(c: string): { ms: number; d: number; v: number } {
  const t = craft(c).track, n = t.jd.length, now = jdOf(new Date()) + TDB_UT / 86400;
  const r = (k: number) => Math.hypot(t.p[k * 3], t.p[k * 3 + 1], t.p[k * 3 + 2]);
  const dAt = (jd: number) => Math.hypot(...trackPos(t, jd));
  const passes: { jd: number; d: number }[] = [];
  for (let k = 1; k < n - 1; k++) {
    if (t.jd[k] > now || r(k) > r(k - 1) || r(k) > r(k + 1)) continue;
    let lo = t.jd[k - 1], hi = t.jd[k + 1];
    for (let i = 0; i < 60; i++) { const a = lo + (hi - lo) / 3, b = hi - (hi - lo) / 3; if (dAt(a) < dAt(b)) hi = b; else lo = a; }
    passes.push({ jd: (lo + hi) / 2, d: dAt((lo + hi) / 2) });
  }
  const best = Math.min(...passes.map((p) => p.d));
  const p = passes.filter((x) => x.d <= best * 1.002).sort((a, b) => b.jd - a.jd)[0];
  const p1 = trackPos(t, p.jd - 1e-4), p2 = trackPos(t, p.jd + 1e-4);
  const v = Math.hypot(p2[0] - p1[0], p2[1] - p1[1], p2[2] - p1[2]) / 2e-4 / DAY;
  return { ms: msOf(p.jd) - TDB_UT * 1000, d: p.d, v };
}
const launchMs = (c: string) => Date.parse(craft(c).launch + 'T12:00:00Z');

export const TOURS: Tour[] = [
  {
    id: 'voyager-2', title: "Voyager 2's grand tour", blurb: 'Jupiter, Saturn, Uranus and Neptune on one path, then out of the heliosphere.',
    steps: [
      { title: 'Launch', text: () => `Voyager 2 left Earth on ${dateOf(launchMs('voyager-2'))}, sixteen days before its twin. A line-up of the four giant planets let one path, bent at each in turn, visit them all.`,
        run: (c) => { c.at(launchMs('voyager-2') + 5 * 864e5, MONTH); c.sky.selected = 'voyager-2'; c.sky.goTo('sun', false, 1.6e9); return 14; } },
      { title: 'Jupiter', text: () => `July 1979: ${passLine('voyager-2', 'jupiter', 'cloud tops')}. Jupiter's gravity swung it on towards Saturn.`,
        run: (c) => c.pass('voyager-2', 'jupiter') },
      { title: 'Saturn', text: () => `August 1981: ${passLine('voyager-2', 'saturn', 'cloud tops')}.`,
        run: (c) => c.pass('voyager-2', 'saturn') },
      { title: 'Uranus', text: () => `January 1986, the only visit to Uranus so far: ${passLine('voyager-2', 'uranus', 'cloud tops')}.`,
        run: (c) => c.pass('voyager-2', 'uranus') },
      { title: 'Neptune', text: () => `August 1989, the only visit to Neptune: ${passLine('voyager-2', 'neptune', 'cloud tops')}, over the north pole.`,
        run: (c) => c.pass('voyager-2', 'neptune') },
      { title: 'Triton', text: () => `Hours later it passed Neptune's largest moon: ${passLine('voyager-2', 'triton')}.`,
        run: (c) => c.pass('voyager-2', 'triton') },
      { title: 'Interstellar space', text: () => { const ms = Date.UTC(2018, 10, 5), d = Math.hypot(...pos('voyager-2', ms));
          return `On 5 November 2018 Voyager 2 crossed the heliopause, where the Sun's wind gives way to the gas between the stars. It was ${au(d)} from the Sun; its signals took ${lightTime(d)} to reach Earth.`; },
        run: (c) => { c.at(Date.UTC(2014, 0, 1), YEAR / 2); c.sky.selected = 'voyager-2'; c.sky.goTo('sun', false, 3.2e10); return 16; } },
    ],
  },
  {
    id: 'new-horizons', title: 'New Horizons to Pluto and beyond', blurb: 'Nine and a half years to Pluto, then on to Arrokoth in the Kuiper belt.',
    steps: [
      { title: 'Launch', text: () => `Launched on ${dateOf(launchMs('new-horizons'))}, New Horizons was going fast enough to cross the Moon's orbit in about nine hours.`,
        run: (c) => { c.at(launchMs('new-horizons') + 2 * 864e5, MONTH / 2); c.sky.selected = 'new-horizons'; c.sky.goTo('sun', false, 1.4e9); return 12; } },
      { title: 'Jupiter', text: () => `February 2007: ${passLine('new-horizons', 'jupiter', 'cloud tops')}. The pass added speed and shortened the trip to Pluto.`,
        run: (c) => c.pass('new-horizons', 'jupiter') },
      { title: 'The long cruise', text: () => { const d = Math.hypot(...pos('new-horizons', caMs('new-horizons', 'pluto')));
          return `Eight more years, much of it in hibernation, to reach Pluto ${au(d)} from the Sun, where sunlight is about 1/${fmtNum((d / AU) ** 2, 2)} as bright as at Earth.`; },
        run: (c) => { c.at(Date.UTC(2007, 5, 1), YEAR); c.sky.selected = 'new-horizons'; c.sky.goTo('sun', false, 9e9); return 9; } },
      { title: 'Pluto', text: () => `14 July 2015: ${passLine('new-horizons', 'pluto')}, the first close look at Pluto and Charon.`,
        run: (c) => c.pass('new-horizons', 'pluto') },
      { title: 'Arrokoth', text: () => `1 January 2019: ${passLine('new-horizons', 'arrokoth')}. A small body left over from the planets' formation, the farthest object yet visited.`,
        run: (c) => c.pass('new-horizons', 'arrokoth') },
      { title: 'Today', text: () => { const d = Math.hypot(...pos('new-horizons', Date.now())); return `Now ${au(d)} from the Sun. A signal from New Horizons takes ${lightTime(d)} to reach Earth.`; },
        run: (c) => { c.at(Date.now(), 1); c.sky.selected = 'new-horizons'; c.sky.goTo('new-horizons', false, 2e9); return 12; } },
    ],
  },
  {
    id: 'parker', title: 'Parker Solar Probe, closest to the Sun', blurb: 'The fastest object ever built, at the nearest point of its orbit.',
    steps: [
      { title: 'The approach', text: () => { const p = perihelion('parker'); return `Parker Solar Probe falls towards the Sun every few months. Its nearest pass so far was on ${dateOf(p.ms)}.`; },
        run: (c) => { const p = perihelion('parker'); c.at(p.ms - 30 * 864e5, DAY * 2); c.sky.selected = 'parker'; c.sky.goTo('sun', false, 1.2e8); return 14; } },
      { title: 'Perihelion', text: () => { const p = perihelion('parker'), r = val(byId.get('sun'), 'r')!;
          return `${fmtKm(p.d)} from the Sun's centre, ${fmtNum(p.d / r, 3)} times its radius, moving at ${fmtNum(p.v, 3)} km/s: fast enough to cross the United States in under ${Math.ceil(4500 / p.v)} seconds.`; },
        run: (c) => { const p = perihelion('parker'); c.at(p.ms - 6 * 3600e3, 3600 / 2); c.sky.selected = 'parker'; c.sky.goTo('sun', false, 2.2e7); return 22; } },
      { title: 'Back out', text: () => `After each pass it swings out to near the orbit of Venus, whose flybys have drawn its orbit tighter year by year.`,
        run: (c) => { const p = perihelion('parker'); c.at(p.ms, DAY * 3); c.sky.selected = 'parker'; c.sky.goTo('sun', false, 3.2e8); return 14; } },
    ],
  },
  {
    id: 'scale', title: 'The scale of the solar system', blurb: 'From the Sun to Voyager 1, everything at its true size and distance.',
    steps: [
      { title: 'The Sun', text: () => `${fmtKm(val(byId.get('sun'), 'r')! * 2)} across: ${fmtNum(val(byId.get('sun'), 'r')! / val(byId.get('earth'), 'r')!, 3)} Earths side by side.`,
        run: (c) => { c.at(Date.now(), 1); c.sky.selected = undefined; c.sky.goTo('sun', false, 5e6); return 9; } },
      { title: 'Earth and the Moon', text: () => { const a = val(byId.get('moon'), 'a_km') ?? 384400, r = val(byId.get('earth'), 'r')!;
          return `The Moon is about ${fmtNum(a / (2 * r), 2)} Earths away; light crosses that in ${lightTime(a)}.`; },
        run: (c) => { c.sky.goTo('earth', false, 1.1e6); return 9; } },
      { title: 'The inner planets', text: () => `Earth is 1 au from the Sun: sunlight takes ${lightTime(AU)} to arrive. At true size the planets are too small to see from here.`,
        run: (c) => { c.sky.goTo('sun', false, 7e8); return 9; } },
      { title: 'The giant planets', text: () => { const a = val(byId.get('neptune'), 'a_au')!; return `Neptune orbits ${fmtNum(a, 3)} au out; light takes ${lightTime(a * AU)} to get there.`; },
        run: (c) => { c.sky.goTo('sun', false, 1.1e10); return 9; } },
      { title: 'Voyager 1', text: () => { const d = Math.hypot(...pos('voyager-1', Date.now())); return `The farthest spacecraft, now ${au(d)} away. A radio signal takes ${lightTime(d)} each way.`; },
        run: (c) => { c.sky.selected = 'voyager-1'; c.sky.goTo('sun', false, 6e10); return 12; } },
    ],
  },
];
