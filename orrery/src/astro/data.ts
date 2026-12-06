// The astronomy dataset (public/data/astro.json, built by scripts/build-astro.py from NASA and JPL tables) and
// the formatting of its values. Every fact is [value, sigma, source id, the source's own reference].

export type Kind = 'star' | 'planet' | 'dwarf' | 'moon' | 'tno' | 'centaur' | 'asteroid' | 'comet' | 'interstellar';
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
  asteroid: 'Asteroid', comet: 'Comet', interstellar: 'Interstellar object',
};
export const KIND_PLURAL: Record<Kind, string> = {
  star: 'The Sun', planet: 'Planets', dwarf: 'Dwarf planets', moon: 'Moons', tno: 'Trans-Neptunian', centaur: 'Centaurs',
  asteroid: 'Asteroids', comet: 'Comets', interstellar: 'Interstellar',
};

export const val = (b: Body | undefined, k: string): number | undefined => {
  const f = b?.f[k]; return f && typeof f[0] === 'number' ? f[0] : undefined;
};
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
};
