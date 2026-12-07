// The astronomy dataset (public/data/astro.json, built by scripts/build-astro.py from NASA and JPL tables) and
// the formatting of its values. Every fact is [value, sigma, source id, the source's own reference].

export type Kind = 'star' | 'planet' | 'dwarf' | 'moon' | 'tno' | 'centaur' | 'asteroid' | 'comet' | 'interstellar' | 'craft';
export type Fact = [number | string | boolean, number | null, string, string | null];

export interface Orbit {
  frame: 'helio' | 'ecl' | 'laplace' | 'equ';
  epoch: number;               // JD (TDB)
  a?: number; e: number; i: number; om: number; w: number; ma?: number;
  q?: number; tp?: number; n?: number;          // heliocentric orbits (au, JD, deg/day)
  P?: number; Pw?: number; Pn?: number;         // moons: period (d), apsidal and nodal periods (yr)
  pole?: [number, number];                       // moons: pole of the reference plane, RA/Dec (deg)
  src: string; ref?: string;
  sbdb?: { epoch?: number; ref?: string; src?: string };   // small bodies: the SBDB solution the facts come from
  mean?: { frame: string; a?: number; e?: number; i?: number; ref?: string };   // moons: JPL's mean elements, kept beside the osculating orbit
}
export interface Discovery { date?: string; year?: number; by?: string; where?: string; text?: string; cite?: string; src: string; ref?: string }
export interface Body {
  id: string; name: string; kind: Kind; parent?: string; f: Record<string, Fact>;
  des?: string; alt?: string; numeral?: string; spk?: string; code?: string; cls?: string; clsCode?: string; neo?: boolean; pha?: boolean;
  orb?: Orbit; disc?: Discovery; atm?: { text: string; src: string };
  txt?: Record<string, [string, string, string | null]>;
  arc?: { first?: string; last?: string; nobs?: number };
  craft?: Craft;   // spacecraft only: where it came from and its sampled path
}
/** A spacecraft's path from JPL Horizons: samples at jd (days), heliocentric ecliptic positions (km) and velocities (km/day). */
export interface Track { jd: Float64Array; p: Float64Array; v: Float64Array; from: number; to: number }
/** A close pass: the craft's path relative to the body over the days around it, and the closest approach (JD TDB, km from the centre). */
export interface Flyby { body: string; ca: number; dist: number; track: Track }
/** Years in orbit about a planet: the craft's path relative to it, sampled finely enough to draw each loop. */
export interface OrbitPath { body: string; track: Track }
export interface Craft {
  agency: string; launch: string; end?: string; note: string; mission: string; horizons: string; hname: string; samples: number; track: Track;
  flybys: Flyby[]; orbits: OrbitPath[];
}
export interface Source { title: string; url: string | null; retrieved: string }
export interface Target { body: string; type: string; year: number; note?: string; planned?: boolean }
export interface Mission { name: string; agency: string; launch: number; crewed?: boolean; targets: Target[] }
export interface Data {
  built: string; units: Record<string, string>; sources: Record<string, Source>; bodies: Body[];
  populations: { code: string; name: string; n: number; comet: boolean }[]; totals: Record<string, number>; missions: Mission[];
}

export let DATA: Data;
export const byId = new Map<string, Body>();
export const childrenOf = new Map<string, Body[]>();

export async function load(): Promise<Data> {
  const r = await fetch(new URL('data/astro.json', document.baseURI));
  if (!r.ok) throw new Error(String(r.status));
  DATA = await r.json();
  for (const b of DATA.bodies) {
    byId.set(b.id, b);
    if (b.parent) { const l = childrenOf.get(b.parent) ?? []; l.push(b); childrenOf.set(b.parent, l); }
  }
  return DATA;
}

export const KIND_NAME: Record<Kind, string> = {
  star: 'Star', planet: 'Planet', dwarf: 'Dwarf planet', moon: 'Moon', tno: 'Trans-Neptunian object', centaur: 'Centaur',
  asteroid: 'Asteroid', comet: 'Comet', interstellar: 'Interstellar object', craft: 'Spacecraft',
};
export const KIND_PLURAL: Record<Kind, string> = {
  star: 'The Sun', planet: 'Planets', dwarf: 'Dwarf planets', moon: 'Moons', tno: 'Trans-Neptunian', centaur: 'Centaurs',
  asteroid: 'Asteroids', comet: 'Comets', interstellar: 'Interstellar', craft: 'Spacecraft',
};

// ---------------------------------------------------------------- spacecraft (public/data/craft.json, built by scripts/build-craft.py)
type CraftRow = { id: string; name: string; agency: string; launch: string; end?: string; note: string; mission: string; horizons: string; hname: string;
  from: number; to: number; jd0: number; t: number[]; p: number[]; v: number[];
  flybys?: { body: string; ca: number; dist: number; jd0: number; t: number[]; p: number[]; v: number[] }[] };
interface CraftFile { built: string; source: Source; craft: CraftRow[] }
export const CRAFT: Body[] = [];

/** One spacecraft from craft.json, unpacked: times and positions are stored as steps from the previous sample. */
export function decodeCraft(c: CraftRow): Body {
  const n = c.t.length, jd = new Float64Array(n), p = new Float64Array(n * 3), v = new Float64Array(n * 3);
  let t = c.jd0, x = 0, y = 0, z = 0;
  for (let k = 0; k < n; k++) {
    t += c.t[k]; jd[k] = t;
    x += c.p[k * 3]; y += c.p[k * 3 + 1]; z += c.p[k * 3 + 2];
    p[k * 3] = x * 100; p[k * 3 + 1] = y * 100; p[k * 3 + 2] = z * 100;
    for (let a = 0; a < 3; a++) v[k * 3 + a] = (c.v[k * 3 + a] / 1000) * 86400;   // m/s -> km/day
  }
  // flybys: times from jd0, positions relative to the body in km, velocities in m/s
  const flybys = (c.flybys ?? []).map((f) => {
    const m = f.t.length, fj = new Float64Array(m), fp = Float64Array.from(f.p), fv = new Float64Array(m * 3);
    for (let k = 0; k < m; k++) fj[k] = f.jd0 + f.t[k];
    for (let k = 0; k < m * 3; k++) fv[k] = (f.v[k] / 1000) * 86400;
    return { body: f.body, ca: f.ca, dist: f.dist, track: { jd: fj, p: fp, v: fv, from: fj[0], to: fj[m - 1] } };
  });
  return {
    id: c.id, name: c.name, kind: 'craft', f: {},
    craft: { agency: c.agency, launch: c.launch, end: c.end, note: c.note, mission: c.mission, horizons: c.horizons, hname: c.hname,
      samples: n, track: { jd, p, v, from: c.from, to: c.to }, flybys, orbits: [] },
  };
}

/** Load the spacecraft paths and add each craft to byId. A failure leaves the rest of the page working. */
export async function loadCraft(): Promise<void> {
  try {
    const r = await fetch(new URL('data/craft.json', document.baseURI));
    if (!r.ok) return;
    const d: CraftFile = await r.json();
    DATA.sources['horizons-craft'] = d.source;
    for (const c of d.craft) { const b = decodeCraft(c); CRAFT.push(b); byId.set(b.id, b); }
  } catch { /* the page works without spacecraft */ }
}

/** One orbit path from craft-orbits.json: times in days from jd0 (TDB), positions in km from the planet, velocities in m/s. */
export function decodeOrbit(o: { body: string; jd0: number; unit?: number; t: number[]; p: number[]; v: number[] }): OrbitPath {
  // positions in km and velocities in m/s, each times `unit` (1000 about a small body: metres and mm/s)
  const n = o.t.length, u = o.unit ?? 1, jd = new Float64Array(n), p = new Float64Array(n * 3), v = new Float64Array(n * 3);
  for (let k = 0; k < n; k++) jd[k] = o.jd0 + o.t[k];
  for (let k = 0; k < n * 3; k++) { p[k] = o.p[k] / u; v[k] = (o.v[k] / 1000 / u) * 86400; }
  return { body: o.body, track: { jd, p, v, from: jd[0], to: jd[n - 1] } };
}
/** Which craft orbit which body, and when, with the file holding each craft's paths (large: fetched only when needed). */
export interface OrbitEntry { craft: string; body: string; from: number; to: number; arrive?: number; file: string }   // arrive: the date it entered orbit (paths start a month before)
let orbitIndex: OrbitEntry[] | undefined;
const orbitFiles = new Set<string>();
export async function loadOrbitIndex(): Promise<OrbitEntry[]> {
  try {
    const r = await fetch(new URL('data/craft-orbits.json', document.baseURI));
    orbitIndex = r.ok ? (await r.json()).orbits : [];
  } catch { orbitIndex = []; }
  return orbitIndex!;
}
/** Fetch the in-orbit paths of each craft in orbit within `pad` days of jd, once, and attach them to the craft;
 *  returns the craft that gained paths. */
export async function loadOrbitsNear(jd: number, pad = 60): Promise<Body[]> {
  const files = [...new Set((orbitIndex ?? []).filter((o) => jd >= o.from - pad && jd <= o.to + pad && !orbitFiles.has(o.file)).map((o) => o.file))];
  if (!files.length) return [];
  for (const f of files) orbitFiles.add(f);
  const got = new Set<Body>();
  await Promise.all(files.map(async (f) => {
    try {
      const r = await fetch(new URL(`data/${f}`, document.baseURI));
      if (!r.ok) { orbitFiles.delete(f); return; }
      const d: { orbits: { craft: string; body: string; jd0: number; unit?: number; t: number[]; p: number[]; v: number[] }[] } = await r.json();
      for (const o of d.orbits) { const b = byId.get(o.craft); if (b?.craft) { b.craft.orbits.push(decodeOrbit(o)); got.add(b); } }
    } catch { orbitFiles.delete(f); }
  }));
  return [...got];
}

export const val = (b: Body | undefined, k: string): number | undefined => {
  const f = b?.f[k]; return f && typeof f[0] === 'number' ? f[0] : undefined;
};
/** True when the value is an estimate made here (a size from brightness), not a measurement. */
export const isEst = (b: Body | undefined, k: string) => b?.f[k]?.[2] === 'estimate';
/** The value only if it was measured: charts plot measurements, not estimates. */
export const measured = (b: Body | undefined, k: string) => (isEst(b, k) ? undefined : val(b, k));
export const esc = (s: unknown) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

/** A number to about `sig` significant figures, with thin-space thousands and ×10ⁿ for the very large or small. */
export function fmtNum(v: number, sig = 4): string {
  if (!isFinite(v)) return '—';
  if (v === 0) return '0';
  const a = Math.abs(v);
  if (a >= 1e7 || a < 1e-3) {
    const e = Math.floor(Math.log10(a)), m = v / 10 ** e;
    return `${trim(m.toPrecision(Math.min(sig, 4)))} × 10${sup(e)}`;
  }
  const digits = Math.max(0, sig - 1 - Math.floor(Math.log10(a)));
  const s = v.toFixed(Math.min(digits, 6));
  const [i, d] = trim(s).split('.');
  return i.replace(/\B(?=(\d{3})+(?!\d))/g, ',') + (d ? '.' + d : '');
}
const trim = (s: string) => (s.includes('.') ? s.replace(/0+$/, '').replace(/\.$/, '') : s);
const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
export const sup = (n: number) => (n < 0 ? '⁻' : '') + String(Math.abs(n)).split('').map((d) => SUP[+d]).join('');

/** How many significant figures the source gave (so 5.97217 stays 5.97217, and 0.1 is not shown as 0.1000). */
const sigOf = (v: number) => {
  const s = Math.abs(v).toExponential(10).split('e')[0].replace('.', '').replace(/0+$/, '');
  return Math.max(1, Math.min(7, s.length));
};

export function fmtFact(k: string, f: Fact, units: Record<string, string>): string {
  const [v, s] = f;
  if (typeof v === 'boolean') return v ? 'Yes' : 'No';
  if (typeof v === 'string') return esc(v);
  const u = units[k] ? ` ${units[k]}` : '';
  if (f[2] === 'estimate') return `≈ ${fmtNum(v, 2)}${u ? `<span class="u">${u}</span>` : ''} <span class="pm">estimate</span>`;
  const sig = f[2] === 'derived' ? 4 : Math.max(3, sigOf(v));
  const main = fmtNum(v, sig);
  const sigma = s ? ` <span class="pm">± ${fmtNum(s, 2)}</span>` : '';
  return `${main}${sigma}${u ? `<span class="u">${u}</span>` : ''}`;
}

/** Days into a readable span. */
export function fmtDays(d: number): string {
  const a = Math.abs(d);
  if (a < 2) return `${fmtNum(a * 24, 3)} hours`;
  if (a < 800) return `${fmtNum(a, 4)} days`;
  return `${fmtNum(a / 365.25, 4)} years`;
}
export function fmtKm(km: number): string {
  const a = Math.abs(km);
  if (a >= 0.05 * 149597870.7) return `${fmtNum(km / 149597870.7, 3)} au`;
  if (a >= 1e6) return `${fmtNum(km / 1e6, 3)} million km`;
  if (a < 1) return `${fmtNum(km * 1000, 3)} m`;
  return `${fmtNum(km, 3)} km`;
}
export const AU = 149597870.7;
export const C_KMS = 299792.458;
export function lightTime(km: number): string {
  const s = km / C_KMS;
  if (s < 1) return `${fmtNum(s * 1000, 2)} ms`;
  if (s < 120) return `${fmtNum(s, 3)} s`;
  if (s < 7200) return `${fmtNum(s / 60, 3)} min`;
  if (s < 86400 * 3) return `${fmtNum(s / 3600, 3)} h`;
  return `${fmtNum(s / 86400, 3)} days`;
}

/** Bodies that are drawn with an image of their surface. */
export const TEXTURE: Record<string, string> = {
  sun: 'sun.jpg', mercury: 'mercury.jpg', venus: 'venus.jpg', earth: 'earth.jpg', moon: 'moon.jpg', mars: 'mars.jpg',
  jupiter: 'jupiter.jpg', saturn: 'saturn.jpg', uranus: 'uranus.jpg', neptune: 'neptune.jpg',
  // USGS global mosaics (scripts/build-maps.py)
  io: 'io.jpg', europa: 'europa.jpg', ganymede: 'ganymede.jpg', callisto: 'callisto.jpg', titan: 'titan.jpg', enceladus: 'enceladus.jpg',
  tethys: 'tethys.jpg', dione: 'dione.jpg', rhea: 'rhea.jpg', iapetus: 'iapetus.jpg', triton: 'triton.jpg', pluto: 'pluto.jpg',
  charon: 'charon.jpg', ceres: 'ceres.jpg', vesta: 'vesta.jpg',
};
