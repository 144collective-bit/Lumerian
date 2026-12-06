// Checks the astronomy dataset (public/data/astro.json) and the positions the 3D view draws from it, against
// JPL Horizons vectors fetched by scripts/astro-reference.mjs.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { helioPos, jdOf, trackPos, TDB_UT } from '../src/astro/orbits';
import { type Body, type Data, type OrbitPath, decodeCraft, decodeOrbit } from '../src/astro/data';

const data: Data = JSON.parse(readFileSync(new URL('../public/data/astro.json', import.meta.url), 'utf8'));
const ref = JSON.parse(readFileSync(new URL('./astro-reference.json', import.meta.url), 'utf8'));
const craftFile = JSON.parse(readFileSync(new URL('../public/data/craft.json', import.meta.url), 'utf8'));
const craft: Body[] = craftFile.craft.map(decodeCraft);
const byId = new Map([...data.bodies, ...craft].map((b) => [b.id, b]));
const look = (id: string) => byId.get(id);
const jd = jdOf(new Date(ref.when.replace(' ', 'T') + ':00Z'));

describe('astronomy dataset', () => {
  it('holds the Sun, eight planets, the dwarf planets and every moon in the JPL table', () => {
    const n = (k: string) => data.bodies.filter((b) => b.kind === k).length;
    expect(n('star')).toBe(1); expect(n('planet')).toBe(8); expect(n('dwarf')).toBe(5);
    expect(n('moon')).toBeGreaterThan(400);
    for (const p of ['jupiter', 'saturn', 'uranus', 'neptune']) expect(data.bodies.filter((b) => b.parent === p).length).toBeGreaterThan(10);
  });
  it('gives every fact a source that is listed', () => {
    for (const b of data.bodies) for (const [k, f] of Object.entries(b.f)) {
      expect(data.sources[f[2]], `${b.id}.${k} -> ${f[2]}`).toBeDefined();
    }
  });
  it('agrees with known values', () => {
    const v = (id: string, k: string) => byId.get(id)!.f[k][0] as number;
    expect(v('earth', 'r')).toBeCloseTo(6371.0, 0);
    expect(v('jupiter', 'mass') / 1.898e27).toBeCloseTo(1, 2);
    expect(v('moon', 'r')).toBeCloseTo(1737.4, 1);
    expect(v('titan', 'r')).toBeCloseTo(2574.7, 0);
    expect(v('ceres', 'rho')).toBeCloseTo(2.16, 2);
    expect(v('saturn', 'rho')).toBeLessThan(1);           // the planet that would float
    expect(v('earth', 'a_au')).toBeCloseTo(1, 2);
    expect(v('pluto', 'P') / 365.25).toBeCloseTo(247.9, 0);
  });
  it('keeps densities physical (no unit slips)', () => {
    for (const b of data.bodies) { const r = b.f.rho?.[0]; if (typeof r === 'number') expect(r, b.id).toBeLessThan(10); }
  });
  it('marks every size it estimated, and keeps estimates out of derived values', () => {
    const est = data.bodies.filter((b) => b.f.r?.[2] === 'estimate');
    expect(est.length).toBeGreaterThan(0);
    for (const b of est) { expect(b.f.g, b.id).toBeUndefined(); expect(b.f.rho?.[2] === 'derived', b.id).toBe(false); }
    expect(byId.get('quaoar')!.f.r[2]).toBe('lit-quaoar');
    expect(byId.get('puck')!.f.r[0]).toBe(81); expect(byId.get('telesto')!.f.r[2]).toBe('lit-telesto');
  });
  it('gives each spacecraft a path inside the span Horizons holds', () => {
    expect(craft.length).toBeGreaterThanOrEqual(15);
    for (const c of craft) {
      const t = c.craft!.track;
      expect(t.jd.length, c.id).toBeGreaterThan(10);
      expect(t.jd[0], c.id).toBeCloseTo(t.from, 3); expect(t.jd[t.jd.length - 1], c.id).toBeCloseTo(t.to, 3);
      expect(data.missions.some((m) => m.name === c.craft!.mission), c.id).toBe(true);
    }
  });
  it('puts each spacecraft at its closest approach to a flyby target, as Horizons gives it', () => {
    let n = 0;
    for (const c of craft) for (const f of c.craft!.flybys) {
      const jdUT = f.ca - TDB_UT / 86400;
      const d = Math.hypot(...([0, 1, 2].map((k) => helioPos(c, jdUT, look)[k] - helioPos(byId.get(f.body)!, jdUT, look)[k]) as [number, number, number]));
      expect(Math.abs(d - f.dist) / f.dist, `${c.id} at ${f.body}: ${Math.round(d)} km, Horizons ${f.dist} km`).toBeLessThan(0.01);
      n++;
    }
    expect(n).toBeGreaterThan(20);
  });
  it('links every mission target to a body', () => {
    for (const m of data.missions) for (const t of m.targets) expect(byId.has(t.body), `${m.name} -> ${t.body}`).toBe(true);
  });
});

describe('positions against JPL Horizons', () => {
  const err = (id: string) => {
    const c = ref.cases[id]; const b = byId.get(id)! as Body;
    const p = helioPos(b, jd, look);
    let q = p;
    if (c.center !== '500@10') { const par = helioPos(byId.get(b.parent!)!, jd, look); q = [p[0] - par[0], p[1] - par[1], p[2] - par[2]]; }
    const d = Math.hypot(q[0] - c.xyz[0], q[1] - c.xyz[1], q[2] - c.xyz[2]), r = Math.hypot(...(c.xyz as [number, number, number]));
    return { d, rel: d / r };
  };
  // the planets and Pluto from astronomy-engine: well under a thousandth of their distance
  for (const id of ['earth', 'neptune', 'pluto']) it(`${id}`, () => expect(err(id).rel).toBeLessThan(2e-4));
  // small bodies, as two-body orbits from JPL's elements: within a few thousandths over the years from their epochs
  for (const id of ['ceres', 'vesta', 'bennu', 'eros', 'halley', 'churyumov-gerasimenko', 'sedna']) it(`${id}`, () => expect(err(id).rel).toBeLessThan(0.01));
  // moons from Horizons osculating orbits taken at the build date: close to the reference near that date
  for (const id of ['titan', 'phobos', 'triton', 'charon', 'oberon', 'himalia', 'phoebe', 'nereid']) it(`${id}`, () => expect(err(id).rel).toBeLessThan(0.02));
  // spacecraft, from the cubic through the thinned Horizons samples: within the build's tolerance of the reference
  for (const id of ['voyager-1', 'juno-craft', 'parker', 'europa-clipper', 'psyche-craft', 'lucy']) it(`${id}`, () => {
    const e = err(id); expect(e.d < 5000 || e.rel < 5e-5, `${Math.round(e.d)} km`).toBe(true);
  });
  // craft in orbit, on their body-centred paths (one file per craft, listed in craft-orbits.json), on fixed dates
  // through each mission: within 15 km (a fiftieth of a small body's radius) or a thousandth of the distance
  const orbitIndex: { craft: string; file: string }[] = JSON.parse(readFileSync(new URL('../public/data/craft-orbits.json', import.meta.url), 'utf8')).orbits;
  const orbitRows = (craft: string) => [...new Set(orbitIndex.filter((x) => x.craft === craft).map((x) => x.file))]
    .flatMap((f) => JSON.parse(readFileSync(new URL(`../public/data/${f}`, import.meta.url), 'utf8')).orbits);
  it('lists each orbit file', () => {
    expect(new Set(orbitIndex.map((x) => x.craft))).toEqual(new Set(['galileo-craft', 'cassini', 'juno-craft', 'messenger', 'dawn', 'rosetta']));
  });
  for (const o of (ref.orbits ?? []) as { craft: string; body: string; when: string; jd: number; xyz: number[] }[]) it(`${o.craft} about ${o.body}, ${o.when}`, () => {
    const rows = orbitRows(o.craft).filter((x: { body: string }) => x.body === o.body).map(decodeOrbit);
    const jdT = o.jd + TDB_UT / 86400, path = rows.find((x: OrbitPath) => jdT >= x.track.from && jdT <= x.track.to);
    expect(path, 'an orbit path covering the date').toBeTruthy();
    const p = trackPos(path!.track, jdT), d = Math.hypot(p[0] - o.xyz[0], p[1] - o.xyz[1], p[2] - o.xyz[2]), r = Math.hypot(...o.xyz);
    const R = byId.get(o.body)!.f.r[0] as number;
    expect(d, `${Math.round(d * 1000).toLocaleString('en')} m off at ${Math.round(r).toLocaleString('en')} km`).toBeLessThan(Math.max(Math.min(15, 0.03 * R), 1e-3 * r));
  });
  // Dawn's lowest orbit of Vesta, early in 2012: NASA gives an average height of about 210 km (above the mean radius,
  // as for a lumpy world)
  it('dawn lowest orbit at vesta', () => {
    const t = orbitRows('dawn').filter((x: { body: string }) => x.body === 'vesta').map(decodeOrbit)[0].track, r = byId.get('vesta')!.f.r[0] as number;
    const a = jdOf(new Date(Date.UTC(2012, 0, 1))), b = jdOf(new Date(Date.UTC(2012, 3, 1)));
    let sum = 0, n = 0;
    for (let jd = a; jd < b; jd += 1 / 288) { sum += Math.hypot(...trackPos(t, jd)) - r; n++; }
    expect(sum / n).toBeGreaterThan(195); expect(sum / n).toBeLessThan(225);
  });
  it('report', () => {
    const rows = Object.keys(ref.cases).map((id) => `${id.padEnd(24)} ${(err(id).rel * 100).toFixed(3).padStart(8)} %  ${Math.round(err(id).d).toLocaleString('en').padStart(12)} km`);
    console.log('\n' + rows.join('\n'));
  });
});
