// The drawn things of the Deck view: sigils that write themselves stroke by stroke, a sign's constellation
// traced star to star, and the dial that shows which ten degrees of the year a card owns.
import { SIGNS, BODIES, type Element } from '../correspondences';
import type { BodyId } from '../ephemeris';

/** Stroke paths on a 100 × 100 field. Anything not here falls back to its printed glyph. */
const PATHS: Record<string, string> = {
  Fire: 'M50 14 L88 82 H12 Z',
  Water: 'M50 86 L12 18 H88 Z',
  Air: 'M50 14 L88 82 H12 Z M22 52 H78',
  Earth: 'M50 86 L12 18 H88 Z M22 48 H78',
  sun: 'M50 16 a34 34 0 1 0 .01 0 Z M50 45 a5 5 0 1 0 .01 0 Z',
  moon: 'M62 14 A38 38 0 1 0 62 86 A46 46 0 0 1 62 14 Z',
  mercury: 'M32 12 A18 18 0 0 0 68 12 M50 30 a17 17 0 1 0 .01 0 Z M50 64 V92 M37 79 H63',
  venus: 'M50 14 a21 21 0 1 0 .01 0 Z M50 56 V92 M35 75 H65',
  mars: 'M42 36 a23 23 0 1 0 .01 0 Z M58 42 L84 16 M63 16 H84 V37',
  jupiter: 'M22 30 C22 12 50 12 50 32 C50 50 34 60 20 68 H82 M66 20 V90',
  saturn: 'M26 24 H54 M40 10 V64 C40 42 70 40 70 58 C70 70 60 76 64 90',
  Aquarius: 'M12 42 L28 28 L42 42 L58 28 L72 42 L88 28 M12 72 L28 58 L42 72 L58 58 L72 72 L88 58',
  Pisces: 'M24 12 A52 52 0 0 1 24 88 M76 12 A52 52 0 0 0 76 88 M18 50 H82',
  Virgo: 'M14 28 C20 18 28 22 28 32 V76 M28 32 C30 18 47 18 47 32 V76 M47 32 C49 18 66 18 66 32 V68 C66 84 78 92 88 82 M66 54 C88 40 90 68 60 88',
};

/** A sigil that draws itself when its parent gets the class "on". */
export function sigil(key: string, glyph: string, label: string): string {
  const d = PATHS[key];
  const mark = d
    ? d.split(/(?=M)/).map((seg, i) => `<path d="${seg.trim()}" pathLength="1" style="--i:${i}"/>`).join('')
    : `<text x="50" y="54" text-anchor="middle" dominant-baseline="middle">${glyph}</text>`;
  return `<svg class="sg" viewBox="0 0 100 100" role="img" aria-label="${label}">${mark}</svg>`;
}
export const elementSigil = (e: Element) => sigil(e, '', e);
export const bodySigil = (id: BodyId) => sigil(id, BODIES[id].glyph, BODIES[id].name);
export const signSigil = (i: number) => sigil(SIGNS[i].name, SIGNS[i].glyph, SIGNS[i].name);

const ABBR = ['Ari', 'Tau', 'Gem', 'Cnc', 'Leo', 'Vir', 'Lib', 'Sco', 'Sgr', 'Cap', 'Aqr', 'Psc'];
type Lines = Record<string, [number, number][][]>;
let sky: Promise<Lines> | null = null;
const lines = () => (sky ??= fetch('data/sky.json').then((r) => r.json()).then((j: { lines: Lines }) => j.lines));

/** A sign's constellation as it lies in the sky, traced line by line with a star at every joint. */
export async function constellation(sign: number): Promise<string> {
  const polys = (await lines())[ABBR[sign]]; if (!polys) return '';
  // right ascension wraps at ±180°, so everything is measured from the first star
  const ra0 = polys[0][0][0], un = (ra: number) => ra0 + ((((ra - ra0) % 360) + 540) % 360) - 180;
  const all = polys.flat(), decMid = all.reduce((s, p) => s + p[1], 0) / all.length, k = Math.cos((decMid * Math.PI) / 180);
  // east is to the left, as when looking up
  const pts = polys.map((poly) => poly.map(([ra, dec]) => [-un(ra) * k, -dec] as [number, number]));
  const flat = pts.flat(), xs = flat.map((p) => p[0]), ys = flat.map((p) => p[1]);
  const x0 = Math.min(...xs), y0 = Math.min(...ys), w = Math.max(...xs) - x0 || 1, h = Math.max(...ys) - y0 || 1, s = 84 / Math.max(w, h);
  const ox = (100 - w * s) / 2, oy = (100 - h * s) / 2, f = (n: number) => n.toFixed(2);
  const at = ([x, y]: [number, number]) => [ox + (x - x0) * s, oy + (y - y0) * s];
  let i = 0; const seen = new Set<string>(); let stars = '';
  const paths = pts.map((poly) => {
    const d = poly.map((p, j) => { const [x, y] = at(p), key = `${f(x)},${f(y)}`; if (!seen.has(key)) { seen.add(key); stars += `<circle cx="${f(x)}" cy="${f(y)}" r="${j % 3 ? 0.7 : 1.1}" style="--i:${seen.size}"/>`; } return `${j ? 'L' : 'M'}${key}`; }).join(' ');
    return `<path d="${d}" pathLength="1" style="--i:${i++}"/>`;
  }).join('');
  return `<svg class="cn" viewBox="0 0 100 100" role="img" aria-label="The constellation ${SIGNS[sign].name}">${paths}${stars}</svg>`;
}

export interface Dial { range?: [number, number]; lit?: [number, number][]; marks: { id: BodyId; lon: number; hot: boolean }[] }
/** The wheel of the year with a card's own degrees alight, and today's planets standing where they are. */
export function dial(d: Dial): string {
  const C = 100, pt = (lon: number, r: number) => { const a = (lon * Math.PI) / 180; return `${(C - r * Math.cos(a)).toFixed(2)} ${(C + r * Math.sin(a)).toFixed(2)}`; };
  const arc = (a: number, b: number, r: number) => `M${pt(a, r)} A${r} ${r} 0 ${b - a > 180 ? 1 : 0} 0 ${pt(b, r)}`;
  let s = `<svg class="dial" viewBox="0 0 200 200" role="img" aria-label="The card's place on the wheel of the year"><circle class="r1" cx="100" cy="100" r="92"/><circle class="r1" cx="100" cy="100" r="70"/>`;
  for (let i = 0; i < 36; i++) { const big = i % 3 === 0; s += `<path class="${big ? 'tk big' : 'tk'}" d="M${pt(i * 10, big ? 92 : 76)} L${pt(i * 10, 70)}"/>`; }
  SIGNS.forEach((sg, i) => { const [x, y] = pt(i * 30 + 15, 81).split(' '); s += `<text class="sn" x="${x}" y="${y}">${sg.glyph}</text>`; });
  for (const [a, b] of d.lit ?? []) s += `<path class="lit soft" pathLength="1" d="${arc(a, b, 81)}"/>`;
  if (d.range) {
    const [a, b] = d.range;
    s += `<path class="lit" pathLength="1" d="${arc(a, b, 81)}"/><path class="beam" d="M100 100 L${pt(a, 70)} ${`A70 70 0 0 0 ${pt(b, 70)}`} Z"/><path class="edge" pathLength="1" d="M100 100 L${pt(a, 96)}"/><path class="edge" pathLength="1" d="M100 100 L${pt(b, 96)}"/>`;
  }
  for (const m of d.marks) { const [x, y] = pt(m.lon, 58).split(' '); s += `<g class="mk${m.hot ? ' hot' : ''}"><path d="M${pt(m.lon, 70)} L${pt(m.lon, 64)}"/><text x="${x}" y="${y}">${BODIES[m.id].glyph}</text></g>`; }
  return s + '<circle class="hub" cx="100" cy="100" r="2.2"/></svg>';
}
