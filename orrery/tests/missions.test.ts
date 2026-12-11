import { describe, expect, it } from 'vitest';
import { C, VMAX } from '../src/astro/flight/physics';
import {
  MISSIONS, byMission, Runner, idealLeg, reached, reachOf, ringAt, bowWidth, STARBOW, HOLD, RANKS, MAX_STARS, rankOf, totalStars,
  merge, better, fmtBest, fmtT, loadRecords, saveRecords, setSaturnPole, type World, type Records,
} from '../src/astro/flight/missions';
import type { V3 } from '../src/astro/orbits';

const R: Record<string, number> = { sun: 695700, earth: 6371, moon: 1737, saturn: 58232, jupiter: 69911, neptune: 24622, io: 1821, europa: 1561, ganymede: 2634, callisto: 2410 };
function world(pos: Record<string, V3>): World {
  return { pos: (id) => pos[id], r: (id) => R[id] ?? 0, name: (id) => id[0].toUpperCase() + id.slice(1) };
}
/** Fly straight from `from` to the target the runner names, at speed v, in steps of dt, stopping when it arrives. */
function flyTo(run: Runner, w: World, from: V3, v: number, dt = 0.05, max = 2000) {
  let p = from;
  for (let i = 0; i < max && run.phase !== 'done' && run.phase !== 'failed'; i++) {
    const id = run.target; if (!id) break;
    const t = w.pos(id)!, d = Math.hypot(t[0] - p[0], t[1] - p[1], t[2] - p[2]);
    const reachR = reachOf(R[id] ?? 1000), step = Math.min(v * dt, Math.max(0, d - reachR * 0.5));
    const sp = d <= reachR * 1.01 ? 1 : v;
    p = [p[0] + ((t[0] - p[0]) / d) * step, p[1] + ((t[1] - p[1]) / d) * step, p[2] + ((t[2] - p[2]) / d) * step];
    run.step({ dt, v: sp, pos: p });
  }
  return p;
}

describe('the mission list', () => {
  it('has eleven missions in four families, with unique ids and 33 stars in all', () => {
    expect(MISSIONS).toHaveLength(11);
    expect(new Set(MISSIONS.map((m) => m.id)).size).toBe(11);
    expect(new Set(MISSIONS.map((m) => m.cat))).toEqual(new Set(['speed', 'precision', 'explore', 'relativity']));
    expect(MAX_STARS).toBe(33);
  });
});

describe('reaching and par', () => {
  it('counts a body as reached within four radii, at a speed that crosses that in a second or more', () => {
    expect(reachOf(6371)).toBe(25484);
    expect(reachOf(2)).toBe(5000);
    expect(reached(20000, 1000, 6371)).toBe(true);
    expect(reached(30000, 1000, 6371)).toBe(false);
    expect(reached(20000, 1e6, 6371)).toBe(false);
  });
  it('sets a par that grows with distance and suits the ship', () => {
    const near = idealLeg(3.8e5, 1737), far = idealLeg(4.3e9, 24622);
    expect(near).toBeGreaterThan(2); expect(near).toBeLessThan(12);
    expect(far).toBeGreaterThan(near);
    expect(far).toBeLessThan(40);
    // nothing can beat 1000c over the bulk of the distance
    expect(idealLeg(3e10, 0)).toBeGreaterThan(3e10 / VMAX);
  });
});

describe('timed missions', () => {
  const w = world({ sun: [0, 0, 0], earth: [1.496e8, 0, 0], moon: [1.496e8 + 384400, 0, 0], neptune: [0, 4.5e9, 0] });
  it('Beat the light gives one star for beating light, more for beating the par', () => {
    const def = byMission.get('beat-light')!, start: V3 = [2.3e6, 0, 0];
    const run = new Runner(def, w, start);
    const [t1, t2, t3] = run.times!;
    expect(t1).toBeCloseTo(1.496e8 / C, 6);
    expect(t3).toBeLessThan(t2); expect(t2).toBeLessThan(t1);
    expect(run.criteria[0]).toMatch(/Beat light/);
    // waiting at rest does not start the clock
    run.step({ dt: 1, v: 0, pos: start }); expect(run.phase).toBe('ready'); expect(run.t).toBe(0);
    // a slow ship that still beats light gets one star
    flyTo(run, w, start, 1.496e8 / (t1 * 0.9), 0.5, 4000);
    expect(run.phase).toBe('done'); expect(run.result!.stars).toBe(1);
  });
  it('a fast run earns three stars, and a run slower than light none', () => {
    const def = byMission.get('beat-light')!, start: V3 = [2.3e6, 0, 0];
    const fast = new Runner(def, w, start); flyTo(fast, w, start, VMAX);
    expect(fast.result!.stars).toBe(3);
    const slow = new Runner(def, w, start); flyTo(slow, w, start, C * 0.5, 1, 4000);
    expect(slow.phase).toBe('done'); expect(slow.result!.stars).toBe(0);
  });
  it('Below the line fails at light speed', () => {
    const def = byMission.get('below-line')!, start: V3 = [1.496e8 + 20000, 0, 0];
    const run = new Runner(def, w, start);
    run.step({ dt: 0.1, v: 0.5 * C, pos: start }); expect(run.phase).toBe('run');
    run.step({ dt: 0.1, v: C, pos: start });
    expect(run.phase).toBe('failed'); expect(run.result!.failed).toMatch(/speed of light/);
    const ok = new Runner(def, w, start); flyTo(ok, w, start, 0.9 * C, 0.02);
    expect(ok.phase).toBe('done'); expect(ok.result!.stars).toBeGreaterThanOrEqual(2);
  });
  it('visits a sequence in order and a set in any order, nearest first', () => {
    const pos: Record<string, V3> = { jupiter: [0, 0, 0], io: [421700, 0, 0], europa: [0, 671000, 0], ganymede: [-1070400, 0, 0], callisto: [0, -1882700, 0] };
    const wj = world(pos), def = byMission.get('galilean')!, start: V3 = [230000, 0, 0];
    const run = new Runner(def, wj, start);
    expect(run.target).toBe('io');
    flyTo(run, wj, start, 3e5, 0.05, 4000);
    expect(run.phase).toBe('done');
    expect(run.result!.stars).toBeGreaterThanOrEqual(1);
    expect(run.progress().line).toBe('Done');
  });
});

describe('Saturn’s rings', () => {
  it('names the ring at each distance', () => {
    expect(ringAt(80000)).toBe('the C ring');
    expect(ringAt(100000)).toBe('the B ring');
    expect(ringAt(119000)).toBe('the Cassini Division');
    expect(ringAt(130000)).toBe('the A ring');
    expect(ringAt(70000)).toBe('inside the rings');
    expect(ringAt(200000)).toBe('outside the rings');
  });
  it('scores a crossing of the ring plane through the gap by speed, and coaches a miss', () => {
    setSaturnPole([0, 0, 1]);
    const w = world({ saturn: [0, 0, 0] }), def = byMission.get('cassini-gap')!;
    const miss = new Runner(def, w, [100000, 0, 5000]);
    miss.step({ dt: 0.1, v: 2000, pos: [100000, 0, 5000] });
    miss.step({ dt: 0.1, v: 2000, pos: [100000, 0, -5000] });
    expect(miss.phase).toBe('run'); expect(miss.progress().msg).toMatch(/B ring/);
    const hit = new Runner(def, w, [119000, 0, 5000]);
    hit.step({ dt: 0.1, v: 20000, pos: [119000, 0, 5000] });
    hit.step({ dt: 0.1, v: 20000, pos: [119500, 0, -3000] });
    expect(hit.phase).toBe('done'); expect(hit.result!.stars).toBe(3);
    const slow = new Runner(def, w, [119000, 0, 50]);
    slow.step({ dt: 0.1, v: 100, pos: [119000, 0, 50] }); slow.step({ dt: 0.1, v: 100, pos: [119000, 0, -50] });
    expect(slow.result!.stars).toBe(1);
  });
});

describe('relativity missions', () => {
  it('the twin comes home younger by the time dilation of the trip', () => {
    const w = world({ earth: [0, 0, 0] }), def = byMission.get('twin')!, start: V3 = [20000, 0, 0];
    const run = new Runner(def, w, start);
    expect(run.target).toBeUndefined();
    // out at 0.99c for 40 s, then home at 0.99c
    let x = 20000;
    for (let i = 0; i < 400; i++) { x += 0.99 * C * 0.1; run.step({ dt: 0.1, v: 0.99 * C, pos: [x, 0, 0] }); }
    expect(run.target).toBe('earth');
    for (let i = 0; i < 1000 && run.phase === 'run'; i++) { x = Math.max(10000, x - 0.99 * C * 0.1); run.step({ dt: 0.1, v: x <= 10000 ? 100 : 0.99 * C, pos: [x, 0, 0] }); }
    expect(run.phase).toBe('done');
    // the lag is (1 − 1/γ) of Earth's time spent at 0.99c, about 86%
    expect(run.result!.value).toBeGreaterThan(60); expect(run.result!.stars).toBe(3);
  });
  it('warp speed does not age the twin less', () => {
    const w = world({ earth: [0, 0, 0] }), run = new Runner(byMission.get('twin')!, w, [20000, 0, 0]);
    run.step({ dt: 1, v: 100 * C, pos: [2e6, 0, 0] }); run.step({ dt: 1, v: 100, pos: [10000, 0, 0] });
    expect(run.phase).toBe('done'); expect(run.result!.value).toBeLessThan(1e-6); expect(run.result!.stars).toBe(0);
  });
  it('the starbow is held for stars, lost in warp, and finished by stopping', () => {
    expect(bowWidth(0)).toBeCloseTo(180, 9);
    expect(Math.round(bowWidth(STARBOW[0]))).toBe(60);
    expect(Math.round(bowWidth(STARBOW[1]))).toBe(30);
    expect(Math.round(bowWidth(STARBOW[2]))).toBe(17);
    const w = world({ earth: [0, 0, 0] }), run = new Runner(byMission.get('starbow')!, w, [20000, 0, 0]);
    for (let i = 0; i < (HOLD + 1) * 10; i++) run.step({ dt: 0.1, v: 0.9 * C, pos: [0, 0, 0] });
    expect(run.phase).toBe('run');
    for (let i = 0; i < 20; i++) run.step({ dt: 0.1, v: 2 * C, pos: [0, 0, 0] });   // in warp: no starbow
    run.step({ dt: 0.1, v: 0, pos: [0, 0, 0] });
    expect(run.phase).toBe('done'); expect(run.result!.stars).toBe(1);
    const best = new Runner(byMission.get('starbow')!, w, [20000, 0, 0]);
    for (let i = 0; i < (HOLD + 1) * 10 && best.phase === 'run' || i < 1; i++) best.step({ dt: 0.1, v: 0.995 * C, pos: [0, 0, 0] });
    expect(best.phase).toBe('done'); expect(best.result!.stars).toBe(3);
  });
});

describe('records and rank', () => {
  const tour = byMission.get('grand-tour')!, ring = byMission.get('cassini-gap')!;
  it('keeps the most stars and the best value', () => {
    let r = merge(tour, undefined, { stars: 1, value: 90, text: '' }, 1);
    r = merge(tour, r, { stars: 3, value: 40, text: '' }, 2); expect(r).toEqual({ stars: 3, best: 40, when: 2 });
    r = merge(tour, r, { stars: 2, value: 60, text: '' }, 3); expect(r).toEqual({ stars: 3, best: 40, when: 2 });
    r = merge(tour, r, { stars: 0, value: 5, text: '', failed: 'x' }, 4); expect(r.best).toBe(40);
    expect(better(ring, 2000, 1000)).toBe(true); expect(better(tour, 2000, 1000)).toBe(false);
    expect(merge(ring, undefined, { stars: 0, value: 0, text: '', failed: 'x' }).stars).toBe(0);
  });
  it('writes bests by kind', () => {
    expect(fmtBest(tour, 72.5)).toBe('1 min 12 s');
    expect(fmtBest(ring, 12000)).toBe('12,000 km/s');
    expect(fmtBest(ring, 0.5 * C)).toBe('0.500c');
    expect(fmtBest(tour, NaN)).toBe('—');
    expect(fmtT(8.44)).toBe('8.4 s');
  });
  it('ranks by stars', () => {
    expect(RANKS[0].name).toBe('Cadet');
    expect(rankOf(0).name).toBe('Cadet'); expect(rankOf(0).next!.name).toBe('Pilot');
    expect(rankOf(5).name).toBe('Pilot'); expect(rankOf(19).name).toBe('Navigator');
    expect(rankOf(33).name).toBe('Commander'); expect(rankOf(33).next).toBeUndefined();
    const recs: Records = { 'beat-light': { stars: 3, best: 4, when: 0 }, twin: { stars: 2, best: 40, when: 0 }, nope: { stars: 3, best: 0, when: 0 } };
    expect(totalStars(recs)).toBe(5);
  });
  it('stores and loads records, surviving junk', () => {
    const m = new Map<string, string>(), store = { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) };
    saveRecords({ twin: { stars: 1, best: 12, when: 5 } }, store);
    expect(loadRecords(store)).toEqual({ twin: { stars: 1, best: 12, when: 5 } });
    m.set('lumen.flights', '{oops'); expect(loadRecords(store)).toEqual({});
  });
});
