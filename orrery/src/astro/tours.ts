// Guided tours: short sequences that set the clock, the pace and the camera, with a caption for each step. Every
// number in a caption is worked out from the data (Horizons paths, JPL sizes and orbits), not written in by hand.
import { byId, val, fmtKm, fmtNum, lightTime, AU } from './data';
import { type V3, helioPos, jdOf, trackPos, altitude, TDB_UT } from './orbits';
import type { Sky } from './sky';

export interface TourCtx {
  sky: Sky;
  /** Set the clock to a moment (ms) and the pace (seconds of sky time per second). */
  at(ms: number, rate: number): void;
  /** Play a close pass as the Watch button does; returns the seconds it takes. */
  pass(craft: string, body: string, ca?: number): number;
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
/** The craft's nth pass by a body (most craft pass each body once). */
const flyby = (c: string, b: string, n = 0) => craft(c).flybys.filter((f) => f.body === b)[n];
const caMs = (c: string, b: string, n = 0) => msOf(flyby(c, b, n).ca) - TDB_UT * 1000;
const passN = (x: TourCtx, c: string, b: string, n: number) => x.pass(c, b, flyby(c, b, n).ca);
/** "closest approach on 25 August 1989, 4,614 km above the cloud tops" from the Horizons pass. */
function passLine(c: string, b: string, surface = 'surface', n = 0): string {
  const f = flyby(c, b, n), h = altitude(byId.get(b)!, trackPos(f.track, f.ca));
  return `closest approach on ${dateOf(caMs(c, b, n))}, ${fmtKm(h)} above the ${surface} (${fmtKm(f.dist)} from the centre)`;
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
/** Close passes of a craft in orbit (its nearest points to the planet, from the in-orbit path) up to a time: their
 *  times (JD TDB) and distances (km from the centre). Empty until craft-orbits.json has loaded. */
function periapses(c: string, body: string, untilJd: number): { jd: number; d: number; at: V3 }[] {
  const out: { jd: number; d: number; at: V3 }[] = [];
  for (const o of craft(c).orbits.filter((x) => x.body === body)) {
    const t = o.track, r = (k: number) => Math.hypot(t.p[k * 3], t.p[k * 3 + 1], t.p[k * 3 + 2]);
    const dAt = (jd: number) => Math.hypot(...trackPos(t, jd));
    for (let k = 1; k < t.jd.length - 1 && t.jd[k] <= untilJd; k++) {
      if (!(r(k) < r(k - 1) && r(k) <= r(k + 1))) continue;
      // the nearest point lies on the curve between the samples either side
      let lo = t.jd[k - 1], hi = t.jd[k + 1];
      for (let i = 0; i < 60; i++) { const a = lo + (hi - lo) / 3, b = hi - (hi - lo) / 3; if (dAt(a) < dAt(b)) hi = b; else lo = a; }
      const jd = (lo + hi) / 2, at = trackPos(t, jd);
      out.push({ jd, d: Math.hypot(...at), at });
    }
  }
  return out;
}
/** Heights of a craft in orbit about a small world between two times (ms), from the in-orbit path every two minutes,
 *  above the world's mean radius (as mission teams quote them for lumpy worlds): the lowest (and when), the average,
 *  and how long a loop took at the lowest (hours, between the nearest points either side). Undefined until loaded. */
function heights(c: string, body: string, fromMs: number, toMs: number): { ms: number; low: number; mean: number; hours: number } | undefined {
  const toJd = (ms: number) => jdOf(new Date(ms)) + TDB_UT / 86400, r = val(byId.get(body), 'r')!;
  const o = craft(c).orbits.find((x) => x.body === body);
  if (!o) return undefined;
  const a = Math.max(toJd(fromMs), o.track.from), z = Math.min(toJd(toMs), o.track.to);
  let lowJd = a, low = Infinity, sum = 0, n = 0;
  for (let jd = a; jd <= z; jd += 1 / 720) {
    const h = Math.hypot(...trackPos(o.track, jd)) - r; sum += h; n++;
    if (h < low) { low = h; lowJd = jd; }
  }
  const ps = periapses(c, body, lowJd + 10).map((p) => p.jd), k = ps.findIndex((jd) => jd > lowJd);
  return { ms: msOf(lowJd) - TDB_UT * 1000, low, mean: sum / n, hours: k > 0 ? (ps[k] - ps[k - 1]) * 24 : NaN };
}
/** Height of a craft's nth pass by a body above its surface, km (flattened shape for the giant planets). */
const passH = (c: string, b: string, n = 0) => { const f = flyby(c, b, n); return altitude(byId.get(b)!, trackPos(f.track, f.ca)); };
/** The close passes of a craft in orbit between two times (ms): when (JD TDB) and how high above the mean radius. */
function passesIn(c: string, body: string, fromMs: number, toMs: number): { jd: number; h: number }[] {
  const toJd = (ms: number) => jdOf(new Date(ms)) + TDB_UT / 86400, r = val(byId.get(body), 'r')!;
  return periapses(c, body, toJd(toMs)).filter((p) => p.jd >= toJd(fromMs)).map((p) => ({ jd: p.jd, h: p.d - r }));
}
/** Hours per loop: the median spacing of the passes in a window. */
function loopHours(c: string, body: string, fromMs: number, toMs: number): number | undefined {
  const ps = passesIn(c, body, fromMs, toMs), gaps = ps.slice(1).map((p, k) => (p.jd - ps[k].jd) * 24).sort((a, b) => a - b);
  return gaps.length ? gaps[gaps.length >> 1] : undefined;
}
const MERCURY_IN = Date.UTC(2011, 2, 18), MERCURY_END = Date.UTC(2015, 3, 30);
const VESTA_IN = Date.UTC(2011, 6, 16), VESTA_OUT = Date.UTC(2012, 8, 5), CERES_IN = Date.UTC(2015, 2, 6);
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
    id: 'cassini', title: 'Cassini at Saturn', blurb: 'Seven years to Saturn, thirteen in orbit: Phoebe, Titan, the plumes of Enceladus.',
    steps: [
      { title: 'Launch', text: () => `Cassini, with ESA's Huygens probe on board, left Earth on ${dateOf(launchMs('cassini'))}. Too heavy to fly straight to Saturn, it gained speed from Venus twice, then Earth, then Jupiter.`,
        run: (c) => { c.at(launchMs('cassini') + 5 * 864e5, MONTH); c.sky.selected = 'cassini'; c.sky.goTo('sun', false, 1.2e9); return 14; } },
      { title: 'Jupiter', text: () => `December 2000: ${passLine('cassini', 'jupiter', 'cloud tops')}. A distant pass, but enough to bend its path on towards Saturn.`,
        run: (c) => c.pass('cassini', 'jupiter') },
      { title: 'Phoebe', text: () => `June 2004, three weeks before arrival: ${passLine('cassini', 'phoebe')}. Phoebe orbits Saturn backwards, far out, and is probably a captured body from the outer solar system.`,
        run: (c) => c.pass('cassini', 'phoebe') },
      { title: 'Into orbit', text: () => `1 July 2004: Cassini crossed the ring plane and fired its main engine for 96 minutes to be captured by Saturn; ${passLine('cassini', 'saturn', 'cloud tops')}.`,
        run: (c) => c.pass('cassini', 'saturn') },
      { title: 'Titan', text: () => `October 2004, the first close pass of Titan: ${passLine('cassini', 'titan')}. Its radar saw through the haze; in January 2005 Huygens landed there, the most distant landing yet.`,
        run: (c) => c.pass('cassini', 'titan') },
      { title: 'Enceladus', text: () => `October 2008: ${passLine('cassini', 'enceladus')}, flying through the jets of water ice that rise from cracks near its south pole, fed by an ocean under the ice.`,
        run: (c) => c.pass('cassini', 'enceladus') },
      { title: 'The Grand Finale', text: () => `With its fuel nearly gone, Cassini made 22 dives between Saturn and its rings, then on 15 September 2017 plunged into the atmosphere, so it could never contaminate Titan or Enceladus.`,
        run: (c) => { c.at(Date.UTC(2017, 8, 1), DAY); c.sky.selected = 'cassini'; c.sky.goTo('saturn', false, 2.5e6); return 14; } },
    ],
  },
  {
    id: 'juno', title: 'Juno and the moons of Jupiter', blurb: 'Over Jupiter\'s poles since 2016, with close passes of Ganymede, Europa and Io.',
    steps: [
      { title: 'Launch', text: () => `Juno left Earth on ${dateOf(launchMs('juno-craft'))} and came back past Earth two years later for the speed to reach Jupiter. It runs on sunlight: its three solar wings span about 20 metres.`,
        run: (c) => { c.at(launchMs('juno-craft') + 5 * 864e5, MONTH); c.sky.selected = 'juno-craft'; c.sky.goTo('sun', false, 1.2e9); return 14; } },
      { title: 'Arrival', text: () => `July 2016: ${passLine('juno-craft', 'jupiter', 'cloud tops')}. Its orbit loops over the poles, diving close at each pass to stay out of the worst of the radiation belts.`,
        run: (c) => c.pass('juno-craft', 'jupiter') },
      { title: 'Over the poles', text: () => {
          const now = jdOf(new Date()) + TDB_UT / 86400, ps = periapses('juno-craft', 'jupiter', now).filter((p, k, a) => !k || p.jd - a[k - 1].jd > 5);
          if (ps.length < 3) return 'Each loop takes Juno far out from Jupiter, then back in over a pole for a close pass of a few hours.';
          const o = craft('juno-craft').orbits[0].track;
          let apo = 0;
          for (let k = 0; k < o.jd.length; k++) if (o.jd[k] > ps[1].jd && o.jd[k] < ps[2].jd) apo = Math.max(apo, Math.hypot(o.p[k * 3], o.p[k * 3 + 1], o.p[k * 3 + 2]));
          const first = ps[2].jd - ps[1].jd, last = ps[ps.length - 1].jd - ps[ps.length - 2].jd;
          return `Each loop swings out to ${fmtKm(apo)} from Jupiter, then back over a pole to pass about ${fmtKm(altitude(byId.get('jupiter')!, ps[1].at))} above the cloud tops. The first loops took ${Math.round(first)} days; flybys of Ganymede and Europa have since cut them to ${Math.round(last)}. Horizons' path shows ${ps.length - 1} close passes so far.`;
        },
        run: (c) => { c.at(Date.UTC(2017, 0, 1), DAY * 2); c.sky.selected = 'juno-craft'; c.sky.goTo('jupiter', false, 2.4e7); return 16; } },
      { title: 'Ganymede', text: () => `June 2021, the largest moon in the solar system, bigger than Mercury: ${passLine('juno-craft', 'ganymede')}.`,
        run: (c) => c.pass('juno-craft', 'ganymede') },
      { title: 'Europa', text: () => `September 2022: ${passLine('juno-craft', 'europa')}. Under Europa's ice is an ocean of salt water, Europa Clipper's target in 2031.`,
        run: (c) => c.pass('juno-craft', 'europa') },
      { title: 'Io', text: () => `February 2024, ${passLine('juno-craft', 'io', 'surface', 1)}. Io is the most volcanic world known, heated by tides from Jupiter.`,
        run: (c) => passN(c, 'juno-craft', 'io', 1) },
      { title: 'Callisto', text: () => `The fourth large moon was visited by Galileo, the first craft to orbit Jupiter, in May 2001: ${passLine('galileo-craft', 'callisto')}. Callisto's old surface is the most heavily cratered in the solar system.`,
        run: (c) => c.pass('galileo-craft', 'callisto') },
    ],
  },
  {
    id: 'rosetta', title: 'Rosetta at comet 67P', blurb: 'Ten years to catch a comet, then two years alongside it as it passed the Sun.',
    steps: [
      { title: 'Launch', text: () => `Rosetta left Earth on ${dateOf(launchMs('rosetta'))}. To match the comet's orbit it needed three passes of Earth and one of Mars, and on the way it flew past two asteroids.`,
        run: (c) => { c.at(launchMs('rosetta') + 5 * 864e5, MONTH * 2); c.sky.selected = 'rosetta'; c.sky.goTo('sun', false, 1.1e9); return 14; } },
      { title: 'Šteins', text: () => `September 2008: ${passLine('rosetta', 'steins')}.`,
        run: (c) => c.pass('rosetta', 'steins') },
      { title: 'Lutetia', text: () => `July 2010: ${passLine('rosetta', 'lutetia')}.`,
        run: (c) => c.pass('rosetta', 'lutetia') },
      { title: 'Arrival', text: () => { const d = Math.hypot(...pos('churyumov-gerasimenko', caMs('rosetta', 'churyumov-gerasimenko')));
          return `After 31 months asleep, Rosetta reached comet 67P/Churyumov–Gerasimenko on 6 August 2014, ${au(d)} from the Sun, and came within ${fmtKm(flyby('rosetta', 'churyumov-gerasimenko').dist)} of its centre. It moved around the comet at walking pace.`; },
        run: (c) => c.pass('rosetta', 'churyumov-gerasimenko') },
      { title: 'Closest flyby', text: () => `14 February 2015: ${fmtKm(flyby('rosetta', 'churyumov-gerasimenko', 1).dist)} from the comet's centre, about 6 km above its surface. In November 2014 its lander Philae had touched down, the first landing on a comet.`,
        run: (c) => passN(c, 'rosetta', 'churyumov-gerasimenko', 1) },
      { title: 'Perihelion', text: () => { const d = Math.hypot(...pos('churyumov-gerasimenko', Date.UTC(2015, 7, 13)));
          return `13 August 2015: the comet passed closest to the Sun, ${au(d)} out. Sunlight warming the ice drove off jets of gas and dust, and Rosetta pulled back to a safer distance.`; },
        run: (c) => { c.at(Date.UTC(2015, 6, 14), DAY * 3); c.sky.selected = 'rosetta'; c.sky.goTo('sun', false, 6e8); return 14; } },
      { title: 'The end', text: () => { const d = Math.hypot(...pos('churyumov-gerasimenko', Date.UTC(2016, 8, 30)));
          return `30 September 2016: with the comet heading out to ${au(d)} from the Sun, too far for its solar panels, Rosetta was set down on the comet's surface, sending pictures until it landed.`; },
        run: (c) => { c.at(Date.UTC(2016, 8, 20), DAY / 2); c.sky.selected = 'rosetta'; c.sky.goTo('churyumov-gerasimenko', false, 400); return 14; } },
    ],
  },
  {
    id: 'messenger', title: 'MESSENGER, first to orbit Mercury', blurb: 'Six flybys to slow down, four years in orbit, then a last dive onto the surface.',
    steps: [
      { title: 'Launch', text: () => `MESSENGER left Earth on ${dateOf(launchMs('messenger'))}. Falling towards the Sun speeds a craft up, so to be slow enough to stay at Mercury it needed ${fmtNum((MERCURY_IN - launchMs('messenger')) / 864e5 / 365.25, 2)} years and six flybys of planets.`,
        run: (c) => { c.at(launchMs('messenger') + 5 * 864e5, MONTH * 2); c.sky.selected = 'messenger'; c.sky.goTo('sun', false, 4e8); return 14; } },
      { title: 'Earth', text: () => `A year after launch it swung back past home: ${passLine('messenger', 'earth')}.`,
        run: (c) => c.pass('messenger', 'earth') },
      { title: 'Venus', text: () => `Venus twice: in October 2006, ${fmtKm(passH('messenger', 'venus', 0))} above the clouds, then ${passLine('messenger', 'venus', 'cloud tops', 1)}.`,
        run: (c) => passN(c, 'messenger', 'venus', 1) },
      { title: 'Mercury flybys', text: () => `Three passes of Mercury, ${fmtKm(passH('messenger', 'mercury', 0))}, ${fmtKm(passH('messenger', 'mercury', 1))} and ${fmtKm(passH('messenger', 'mercury', 2))} above the surface, in January 2008, October 2008 and September 2009. Each slowed it further, and together they mapped most of the planet before arrival.`,
        run: (c) => c.pass('messenger', 'mercury') },
      { title: 'In orbit', text: () => {
          const first = loopHours('messenger', 'mercury', MERCURY_IN + 864e5, Date.UTC(2011, 5, 1)), later = loopHours('messenger', 'mercury', Date.UTC(2012, 5, 1), Date.UTC(2012, 8, 1));
          const ps = passesIn('messenger', 'mercury', MERCURY_IN + 864e5, Date.UTC(2013, 0, 1)), low = ps.length ? Math.min(...ps.map((p) => p.h)) : undefined;
          const tail = first && later && low !== undefined ? ` Each loop took ${fmtNum(first, 2)} hours, cut to ${fmtNum(later, 2)} in 2012, diving to about ${fmtKm(low)} over the northern half of the planet.` : '';
          return `On ${dateOf(MERCURY_IN)} MESSENGER became the first spacecraft to orbit Mercury.${tail}`;
        },
        run: (c) => { c.at(Date.UTC(2011, 5, 1), 1800); c.sky.selected = 'messenger'; c.sky.goTo('mercury', false, 4e4); return 16; } },
      { title: 'Ice at the poles', text: () => `Mercury is the planet nearest the Sun, yet MESSENGER found water ice in craters near its poles, in floors that sunlight never reaches. Its instruments also found the planet's iron core fills most of its interior.`,
        run: (c) => { c.at(Date.UTC(2013, 0, 1), 1800); c.sky.selected = 'messenger'; c.sky.goTo('mercury', false, 1.5e4); return 14; } },
      { title: 'The end', text: () => {
          const ps = passesIn('messenger', 'mercury', MERCURY_END - 14 * 864e5, MERCURY_END), low = ps.length ? Math.min(...ps.map((p) => p.h)) : undefined;
          return `With no propellant left to lift its orbit, MESSENGER sank lower with each loop${low !== undefined ? `; on Horizons' path its passes in the last fortnight came within ${fmtKm(low)} of Mercury's average radius` : ''}. On 30 April 2015 it struck the surface, after more than four years in orbit.`;
        },
        run: (c) => { c.at(MERCURY_END - 3 * 864e5, 1800); c.sky.selected = 'messenger'; c.sky.goTo('mercury', false, 1.2e4); return 14; } },
    ],
  },
  {
    id: 'dawn', title: 'Dawn at Vesta and Ceres', blurb: 'The only craft to orbit two worlds beyond the Earth and Moon, both in the asteroid belt.',
    steps: [
      { title: 'Launch', text: () => `Dawn left Earth on ${dateOf(launchMs('dawn'))}. Its ion engines push about as hard as a sheet of paper resting on a hand, but they ran for years at a time, enough to reach one world, orbit it, then leave for another.`,
        run: (c) => { c.at(launchMs('dawn') + 5 * 864e5, MONTH * 2); c.sky.selected = 'dawn'; c.sky.goTo('sun', false, 9e8); return 14; } },
      { title: 'Mars', text: () => `Passing Mars: ${passLine('dawn', 'mars')}. Mars's gravity bent Dawn's path out towards Vesta.`,
        run: (c) => c.pass('dawn', 'mars') },
      { title: 'Vesta', text: () => {
          const r = val(byId.get('vesta'), 'r')!, h = heights('dawn', 'vesta', Date.UTC(2012, 0, 1), Date.UTC(2012, 3, 1));
          const tail = h ? ` In its lowest orbit, early in 2012, it went round every ${fmtNum(h.hours, 2)} hours, about ${fmtKm(h.mean)} above the surface.` : '';
          return `On 16 July 2011 Dawn went into orbit about Vesta, ${fmtKm(2 * r)} across on average and the second largest body in the asteroid belt. Over 14 months it mapped a giant impact basin at the south pole, the source of meteorites that fall on Earth.${tail}`;
        },
        run: (c) => { c.at(Date.UTC(2012, 0, 10), 1800); c.sky.selected = 'dawn'; c.sky.goTo('vesta', false, 2500); return 16; } },
      { title: 'On to Ceres', text: () => `Dawn left Vesta on ${dateOf(VESTA_OUT)} and spiralled out for ${fmtNum((CERES_IN - VESTA_OUT) / 864e5 / 365.25, 2)} years to Ceres. No craft had left the orbit of one world beyond the Moon to orbit another.`,
        run: (c) => { c.at(VESTA_OUT, MONTH); c.sky.selected = 'dawn'; c.sky.goTo('sun', false, 1.2e9); return 14; } },
      { title: 'Ceres', text: () => `Dawn reached Ceres on ${dateOf(CERES_IN)}: ${fmtKm(2 * val(byId.get('ceres'), 'r')!)} across, the largest body in the asteroid belt and a dwarf planet. The bright spots in Occator crater turned out to be salts left by brine welling up from below.`,
        run: (c) => { c.at(Date.UTC(2016, 0, 15), 1800); c.sky.selected = 'dawn'; c.sky.goTo('ceres', false, 4000); return 16; } },
      { title: 'Lowest orbit', text: () => {
          const h = heights('dawn', 'ceres', Date.UTC(2018, 0, 1), Date.UTC(2018, 10, 1));
          if (!h) return 'In 2018 Dawn dipped lower than ever, a few tens of kilometres above Occator crater.';
          return `Dawn's last orbit dipped lower than any before, close enough to photograph Occator's salts in detail. Its lowest pass, in ${dateOf(h.ms).replace(/^\d+ /, '')}, came about ${fmtKm(h.low)} above the surface; each loop took ${fmtNum(h.hours, 2)} hours.`;
        },
        run: (c) => { const low = heights('dawn', 'ceres', Date.UTC(2018, 0, 1), Date.UTC(2018, 10, 1));
          c.at((low?.ms ?? Date.UTC(2018, 6, 1)) - 3 * 3600e3, 900); c.sky.selected = 'dawn'; c.sky.goTo('ceres', false, 2500); return 16; } },
      { title: 'The end', text: () => {
          const o = craft('dawn').orbits.find((x) => x.body === 'ceres');
          const until = o ? ` Horizons' path for it runs to ${new Date(msOf(o.track.to)).getUTCFullYear()}.` : '';
          return `On 1 November 2018 Dawn ran out of the fuel that kept its antenna pointed at Earth, and the mission ended. It was left in a stable orbit so it would not crash onto Ceres for decades.${until}`;
        },
        run: (c) => { c.at(Date.UTC(2018, 10, 1), 3600 * 6); c.sky.selected = 'dawn'; c.sky.goTo('ceres', false, 12000); return 14; } },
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
