// Flight missions for the Lumen: what each asks, how it is judged, the stars it gives and the pilot rank they add up to.
// Everything here is plain arithmetic on the ship's state and the bodies' positions, so it can be tested without a
// browser. Targets for the timed missions are worked out when a mission starts, from a simulated best flight over the
// real distances of the day, so a far Neptune asks no more of the pilot than a near one.
import { C, VMAX, easeSpeed, standoff, TAU } from './physics';
import { clockRate } from './relativity';
import type { V3 } from '../orbits';

export type Cat = 'speed' | 'precision' | 'explore' | 'relativity';
export const CATS: { id: Cat; label: string; blurb: string }[] = [
  { id: 'speed', label: 'Speed runs', blurb: 'Race the clock, and light itself, across the solar system.' },
  { id: 'precision', label: 'Precision', blurb: 'Fly by hand: no autopilot, tight places, fine control.' },
  { id: 'explore', label: 'Exploration', blurb: 'Go and find the far and the small: spacecraft, dwarf planets, a comet.' },
  { id: 'relativity', label: 'Relativity', blurb: 'Learn special relativity by flying it: the twin paradox and the starbow.' },
];

type Goal =
  | { kind: 'seq'; ids: string[] }                 // reach these in order
  | { kind: 'set'; ids: string[] }                 // reach all of these, in any order
  | { kind: 'ring' }                               // cross Saturn's ring plane through the Cassini Division
  | { kind: 'twin'; out: number }                  // fly out past `out` km from the start, then come back to it
  | { kind: 'starbow' };                           // hold the speeds at which the sky narrows to a starbow

export interface MissionDef {
  id: string; cat: Cat; title: string; blurb: string;
  /** The body the ship starts beside. */
  start: string;
  goal: Goal;
  /** Fail the mission at or above this speed (km/s). */
  maxV?: number;
  /** One star is for beating light over the same trip. */
  light?: boolean;
  /** Switch relativity mode on for this mission. */
  rel?: boolean;
}

const PLANETS = ['mercury', 'venus', 'earth', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune'];
export const MISSIONS: MissionDef[] = [
  { id: 'beat-light', cat: 'speed', title: 'Beat the light', start: 'sun', goal: { kind: 'seq', ids: ['earth'] }, light: true,
    blurb: 'Sunlight takes about 8 min 20 s to reach Earth. Leave the Sun and get there first.' },
  { id: 'grand-tour', cat: 'speed', title: 'Grand tour', start: 'sun', goal: { kind: 'seq', ids: PLANETS },
    blurb: 'All eight planets, in order from the Sun: Mercury to Neptune, wherever they are today.' },
  { id: 'neptune-dash', cat: 'speed', title: 'Neptune dash', start: 'earth', goal: { kind: 'seq', ids: ['neptune'] },
    blurb: 'Four billion kilometres. Climb to 1000c, then trust the brakes.' },
  { id: 'galilean', cat: 'precision', title: 'The Galilean moons', start: 'jupiter', goal: { kind: 'set', ids: ['io', 'europa', 'ganymede', 'callisto'] },
    blurb: 'Stop at Io, Europa, Ganymede and Callisto, the four moons Galileo saw in 1610, in any order.' },
  { id: 'cassini-gap', cat: 'precision', title: 'Through the Cassini Division', start: 'saturn', goal: { kind: 'ring' },
    blurb: 'Cross Saturn’s rings through the 4,600 km gap between the B and A rings. The faster, the better.' },
  { id: 'below-line', cat: 'precision', title: 'Below the line', start: 'earth', goal: { kind: 'seq', ids: ['moon'] }, maxV: C,
    blurb: 'Earth to the Moon as fast as you can without reaching the speed of light. Touch c and it is over.' },
  { id: 'voyager', cat: 'explore', title: 'Catch Voyager 1', start: 'earth', goal: { kind: 'seq', ids: ['voyager-1'] },
    blurb: 'Launched in 1977 and still sending, the farthest spacecraft. Find it where it is today, past the heliopause.' },
  { id: 'far-reaches', cat: 'explore', title: 'Far reaches', start: 'earth', goal: { kind: 'set', ids: ['ceres', 'pluto', 'haumea', 'makemake', 'eris'] },
    blurb: 'Visit the five dwarf planets: Ceres in the asteroid belt and four beyond Neptune, in any order.' },
  { id: 'comet-chase', cat: 'explore', title: 'Comet chase', start: 'earth', goal: { kind: 'seq', ids: ['churyumov-gerasimenko'] },
    blurb: 'Find 67P/Churyumov–Gerasimenko, the comet Rosetta orbited and Philae landed on: four kilometres of dusty ice.' },
  { id: 'twin', cat: 'relativity', title: 'The twin paradox', start: 'earth', goal: { kind: 'twin', out: 1e6 }, rel: true,
    blurb: 'Fly out and come home younger than Earth. Only speeds below light count: inside the warp bubble the clocks agree.' },
  { id: 'starbow', cat: 'relativity', title: 'Starbow', start: 'earth', goal: { kind: 'starbow' }, rel: true,
    blurb: 'Go fast enough that the whole sky ahead crowds into a narrow ring of light. Hold it, then stop to finish.' },
];
export const byMission = new Map(MISSIONS.map((m) => [m.id, m]));

// ---------------------------------------------------------------- reaching a body

/** Spacecraft have no size here; the ship treats one as a 1,000 km sphere so it can brake for it. */
export const CRAFT_R = 1000;
/** Close enough to count as reaching a body: within four of its radii of its centre, or 5,000 km for a small one. */
export const reachOf = (r: number) => Math.max(4 * r, 5000);
/** Reached: within reach, and slow enough to cross it in no less than a second. */
export const reached = (d: number, v: number, r: number) => d <= reachOf(r) && v <= reachOf(r);

/** The time of the best possible straight run of `d` km to a body of radius r: full throttle from rest, held under the
 *  ship's braking limit, until it is reached. The par for the timed missions is built from these. */
export function idealLeg(d: number, r: number, dt = 1 / 30): number {
  let x = d, v = 0, t = 0;
  const R = standoff(r);
  while (t < 3600) {
    if (reached(x, v, r)) return t;
    v = Math.min(easeSpeed(v, VMAX, dt), Math.max(0, x - R) / TAU);
    x -= v * dt; t += dt;
  }
  return t;
}
/** Seconds allowed per leg for turning to face the next target. */
export const TURN = 2;

// ---------------------------------------------------------------- Saturn's rings

/** Saturn's main rings, km from its centre (C ring inner edge to F ring). */
export const RINGS: [number, number, string][] = [
  [74658, 92000, 'the C ring'], [92000, 117580, 'the B ring'], [117580, 122170, 'the Cassini Division'], [122170, 136775, 'the A ring'],
  [136775, 140220, 'the F ring region'],
];
export const ringAt = (rr: number) => RINGS.find(([a, b]) => rr >= a && rr < b)?.[2] ?? (rr < RINGS[0][0] ? 'inside the rings' : 'outside the rings');

// ---------------------------------------------------------------- the starbow

/** The speeds (β) at which the whole forward half of the sky fits in a cone 60°, 30° and 17° wide. */
export const STARBOW = [0.866, 0.966, 0.989];
/** The full width of the cone the forward half of the sky is seen in at β, in degrees: 2 acos β. */
export const bowWidth = (b: number) => (2 * Math.acos(Math.min(1, b)) * 180) / Math.PI;
/** Seconds a starbow speed must be held. */
export const HOLD = 3;

// ---------------------------------------------------------------- running a mission

export interface World { pos(id: string): V3 | undefined; r(id: string): number; name(id: string): string }
export interface Snapshot { dt: number; v: number; pos: V3; usedAutopilot?: boolean }
export interface Result { stars: number; value: number; text: string; failed?: string }
export interface Progress {
  phase: 'ready' | 'run' | 'done' | 'failed';
  t: number; line: string; target?: string; count?: [number, number]; msg?: string; result?: Result;
}

const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const len = (a: V3) => Math.hypot(a[0], a[1], a[2]);
const bodyR = (w: World, id: string) => w.r(id) || CRAFT_R;

/** A duration as the missions write it: 8.4 s, 1 min 12 s. */
export function fmtT(s: number): string {
  if (!Number.isFinite(s)) return '—';
  return s < 60 ? `${s.toFixed(1)} s` : `${Math.floor(s / 60)} min ${String(Math.floor(s % 60)).padStart(2, '0')} s`;
}
const kms = (v: number) => (v >= 0.1 * C ? `${(v / C).toPrecision(3)}c` : `${Math.round(v).toLocaleString('en-GB')} km/s`);

export class Runner {
  phase: Progress['phase'] = 'ready'; t = 0;
  /** The three star targets, in words. */
  criteria: [string, string, string];
  /** Timed missions: the seconds for one (light only), two and three stars. */
  times?: [number, number, number];
  private left: string[] = []; private k = 0; private msg?: string; private msgT = 0;
  private hPrev?: number; private relPrev?: V3;
  private ship = 0; private home = 0; private out = false;
  private held = [0, 0, 0]; private bow = 0; private moved = false;
  result?: Result;

  constructor(readonly def: MissionDef, private w: World, startPos: V3) {
    const g = def.goal;
    if (g.kind === 'seq' || g.kind === 'set') {
      this.left = [...g.ids];
      // the par: the best straight runs between the targets (nearest first, for a set), and a turn before each
      let at = startPos, par = 0; const todo = [...g.ids];
      while (todo.length) {
        const i = g.kind === 'seq' ? 0 : todo.reduce((b, id, j) => (len(sub(w.pos(id)!, at)) < len(sub(w.pos(todo[b])!, at)) ? j : b), 0);
        const id = todo.splice(i, 1)[0], p = w.pos(id)!;
        // the ship starts facing its first target, so only the later legs need a turn
        par += idealLeg(len(sub(p, at)), bodyR(w, id)) + (at === startPos ? 0 : TURN); at = p;
      }
      const t3 = Math.ceil(par * 1.15 + 1), t2 = Math.ceil(par * 2 + 2);
      const t1 = def.light ? len(sub(w.pos(g.ids[0])!, w.pos(def.start)!)) / C : Infinity;
      this.times = [t1, t2, t3];
      this.criteria = [def.light ? `Beat light: under ${fmtT(t1)}` : def.maxV ? 'Arrive, staying below light speed' : 'Finish',
        `Under ${fmtT(t2)}`, `Under ${fmtT(t3)}`];
    } else if (g.kind === 'ring') this.criteria = ['Cross through the Cassini Division', 'Cross at 1,000 km/s or faster', 'Cross at 10,000 km/s or faster'];
    else if (g.kind === 'twin') this.criteria = ['Come home 10 s younger', '30 s younger', '60 s younger'];
    else this.criteria = STARBOW.map((b) => `Hold ${b}c for ${HOLD} s: a ${Math.round(bowWidth(b))}° starbow`) as [string, string, string];
  }

  /** The body the ship should head for now, if any. */
  get target(): string | undefined {
    const g = this.def.goal;
    if (g.kind === 'seq') return this.left[0];
    if (g.kind === 'set') return this.left[0] && this.left.reduce((b, id) => (len(sub(this.w.pos(id)!, this.at)) < len(sub(this.w.pos(b)!, this.at)) ? id : b));
    if (g.kind === 'ring') return 'saturn';
    if (g.kind === 'twin') return this.out ? this.def.start : undefined;
    return undefined;
  }
  private at: V3 = [0, 0, 0];

  private say(m: string) { this.msg = m; this.msgT = 2.5; }
  private finish(stars: number, value: number, text: string, failed?: string) {
    this.phase = failed ? 'failed' : 'done'; this.result = { stars, value, text, failed };
  }

  step(s: Snapshot): Progress {
    this.at = s.pos;
    if (this.phase === 'done' || this.phase === 'failed') return this.progress();
    if (this.phase === 'ready') { if (s.v > 0) this.phase = 'run'; else return this.progress(); }
    this.t += s.dt; this.msgT -= s.dt;
    this.ship += s.dt / clockRate(s.v); this.home += s.dt;
    const g = this.def.goal, w = this.w;
    if (this.def.maxV && s.v >= this.def.maxV) { this.finish(0, this.t, fmtT(this.t), 'You reached the speed of light'); return this.progress(); }

    if (g.kind === 'seq' || g.kind === 'set') {
      const ids = g.kind === 'seq' ? this.left.slice(0, 1) : this.left;
      for (const id of ids) {
        const p = w.pos(id); if (!p) continue;
        if (reached(len(sub(p, s.pos)), s.v, bodyR(w, id))) {
          this.left.splice(this.left.indexOf(id), 1); this.k++;
          if (this.left.length) this.say(`${w.name(id)} ✓`);
          break;
        }
      }
      if (!this.left.length) {
        const [t1, t2, t3] = this.times!;
        const stars = this.t <= t3 ? 3 : this.t <= t2 ? 2 : this.def.light ? (this.t <= t1 ? 1 : 0) : 1;
        this.finish(stars, this.t, fmtT(this.t));
      }
    } else if (g.kind === 'ring') {
      const sat = w.pos('saturn')!, rel = sub(s.pos, sat), h = dot(rel, SATURN_POLE);
      if (this.hPrev !== undefined && this.relPrev && Math.sign(h) !== Math.sign(this.hPrev) && h !== 0) {
        const f = this.hPrev / (this.hPrev - h);
        const x = this.relPrev.map((c, i) => c + (rel[i] - c) * f) as V3, rr = len(x);
        const where = ringAt(rr);
        if (where === 'the Cassini Division') this.finish(s.v >= 1e4 ? 3 : s.v >= 1000 ? 2 : 1, s.v, kms(s.v));
        else if (rr >= RINGS[0][0] && rr < RINGS[RINGS.length - 1][1]) this.say(`Through ${where}: aim for the dark gap`);
        else this.say(`Crossed ${where}: the gap is 117,580–122,170 km out`);
      }
      this.hPrev = h; this.relPrev = rel;
    } else if (g.kind === 'twin') {
      const p = w.pos(this.def.start)!, d = len(sub(p, s.pos));
      if (!this.out && d > g.out) { this.out = true; this.say('Now turn for home'); }
      if (this.out && reached(d, s.v, w.r(this.def.start))) {
        const lag = this.home - this.ship;
        this.finish(lag >= 60 ? 3 : lag >= 30 ? 2 : lag >= 10 ? 1 : 0, lag, `${fmtT(lag)} younger`);
      }
    } else {
      const b = s.v < C ? s.v / C : 0;
      if (s.v >= C && s.v > 0) this.held = [0, 0, 0];
      STARBOW.forEach((th, i) => { this.held[i] = b >= th ? this.held[i] + s.dt : 0; if (this.held[i] >= HOLD && i + 1 > this.bow) { this.bow = i + 1; this.say(`${'★'.repeat(i + 1)} starbow ${Math.round(bowWidth(th))}° wide`); } });
      if (s.v > 0) this.moved = true;
      if (this.bow === 3 || (this.bow > 0 && this.moved && s.v === 0)) {
        const th = STARBOW[this.bow - 1]; this.finish(this.bow, th, `${Math.round(bowWidth(th))}° starbow`);
      }
    }
    return this.progress();
  }

  progress(): Progress {
    const g = this.def.goal, w = this.w;
    let line = '', count: [number, number] | undefined;
    if (g.kind === 'seq' || g.kind === 'set') {
      const n = g.ids.length; count = n > 1 ? [this.k, n] : undefined;
      line = this.target ? `${g.kind === 'set' ? 'Nearest left' : 'Next'}: ${w.name(this.target)}${n > 1 ? ` · ${this.k} of ${n}` : ''}` : 'Done';
    } else if (g.kind === 'ring') line = 'Cross the rings through the Cassini Division';
    else if (g.kind === 'twin') line = this.out ? `Home to ${w.name(this.def.start)} · ${fmtT(this.home - this.ship)} younger so far` : `Fly out past ${(g.out / 1e6).toLocaleString('en-GB')} million km`;
    else line = this.bow ? `${'★'.repeat(this.bow)} so far · brake to a stop to finish` : `Hold ${STARBOW[0]}c or more for ${HOLD} s, staying below light`;
    if (this.phase === 'ready') line = `${line} · the clock starts when you move`;
    return { phase: this.phase, t: this.t, line, target: this.target, count, msg: this.msgT > 0 ? this.msg : undefined, result: this.result };
  }
}

/** Saturn's rotation pole, which its rings circle, as a unit vector in ecliptic J2000 (set from the IAU pole). */
export let SATURN_POLE: V3 = [0, 0, 1];
export function setSaturnPole(p: V3) { SATURN_POLE = p; }

// ---------------------------------------------------------------- records and rank

export interface Rec { stars: number; best: number; when: number }
export type Records = Record<string, Rec>;
/** Whether a result's value beats another: a shorter time, or more speed, youth or starbow. */
export function better(def: MissionDef, a: number, b: number): boolean {
  const k = def.goal.kind;
  return k === 'seq' || k === 'set' ? a < b : a > b;
}
/** Fold a result into the record: the most stars ever, and the best value among finished runs. */
export function merge(def: MissionDef, rec: Rec | undefined, res: Result, when = Date.now()): Rec {
  if (res.failed) return rec ?? { stars: 0, best: NaN, when };
  if (!rec || Number.isNaN(rec.best)) return { stars: res.stars, best: res.value, when };
  return { stars: Math.max(rec.stars, res.stars), best: better(def, res.value, rec.best) ? res.value : rec.best, when: better(def, res.value, rec.best) ? when : rec.when };
}
/** How a record's best value is written. */
export function fmtBest(def: MissionDef, v: number): string {
  if (Number.isNaN(v)) return '—';
  const k = def.goal.kind;
  return k === 'ring' ? kms(v) : k === 'twin' ? `${fmtT(v)} younger` : k === 'starbow' ? `${Math.round(bowWidth(v))}° starbow` : fmtT(v);
}

export const RANKS = [{ name: 'Cadet', at: 0 }, { name: 'Pilot', at: 5 }, { name: 'Navigator', at: 12 }, { name: 'Captain', at: 20 }, { name: 'Commander', at: 28 }];
export const MAX_STARS = MISSIONS.length * 3;
export const totalStars = (r: Records) => MISSIONS.reduce((n, m) => n + (r[m.id]?.stars ?? 0), 0);
export function rankOf(stars: number): { name: string; at: number; next?: { name: string; at: number } } {
  let k = 0; RANKS.forEach((x, i) => { if (stars >= x.at) k = i; });
  return { ...RANKS[k], next: RANKS[k + 1] };
}

const KEY = 'lumen.flights';
export function loadRecords(store: Pick<Storage, 'getItem'> | undefined = globalThis.localStorage): Records {
  try { const r = JSON.parse(store?.getItem(KEY) ?? '{}'); return r && typeof r === 'object' ? r : {}; } catch { return {}; }
}
export function saveRecords(r: Records, store: Pick<Storage, 'setItem'> | undefined = globalThis.localStorage) {
  try { store?.setItem(KEY, JSON.stringify(r)); } catch { /* private mode */ }
}
