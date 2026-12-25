// The drawn things of the Deck view: sigils that write themselves stroke by stroke, a sign's constellation
// traced star to star, and the dial that shows which ten degrees of the year a card owns.
import { SIGNS, BODIES, decanOf, type Element } from '../correspondences';
import { SEPHIROTH, PATHS as TREE_PATHS } from '../cards';
import type { BodyId } from '../ephemeris';
import { stone } from '../stone';

/** Stroke paths on a 100 × 100 field. Anything not here falls back to its printed glyph. */
const PATHS: Record<string, string> = {
  Fire: 'M50 14 L88 82 H12 Z',
  Water: 'M50 86 L12 18 H88 Z',
  Air: 'M50 14 L88 82 H12 Z M22 52 H78',
  Earth: 'M50 86 L12 18 H88 Z M22 48 H78',
  Stone: (({ outer, tri, square, inner }) => outer + tri + square + inner)(stone(50, 50, 44)),
  Spirit: 'M50 6 L59 41 L94 50 L59 59 L50 94 L41 59 L6 50 L41 41 Z M50 36 a14 14 0 1 0 .01 0 Z M22 22 L34 34 M78 22 L66 34 M22 78 L34 66 M78 78 L66 66',
  Sulphur: 'M50 10 L80 56 H20 Z M50 56 V92 M35 75 H65',
  Salt: 'M50 14 a36 36 0 1 0 .01 0 Z M14 50 H86',
  sun: 'M50 16 a34 34 0 1 0 .01 0 Z M50 45 a5 5 0 1 0 .01 0 Z',
  moon: 'M62 14 A38 38 0 1 0 62 86 A46 46 0 0 1 62 14 Z',
  mercury: 'M32 12 A18 18 0 0 0 68 12 M50 30 a17 17 0 1 0 .01 0 Z M50 64 V92 M37 79 H63',
  venus: 'M50 14 a21 21 0 1 0 .01 0 Z M50 56 V92 M35 75 H65',
  mars: 'M42 36 a23 23 0 1 0 .01 0 Z M58 42 L84 16 M63 16 H84 V37',
  jupiter: 'M22 30 C22 12 50 12 50 32 C50 50 34 60 20 68 H82 M66 20 V90',
  saturn: 'M26 24 H54 M40 10 V64 C40 42 70 40 70 58 C70 70 60 76 64 90',
  uranus: 'M28 12 V48 M72 12 V48 M28 30 H72 M50 12 V62 M50 62 a13 13 0 1 0 .01 0 Z',
  neptune: 'M24 16 C24 52 76 52 76 16 M50 14 V90 M34 72 H66 M17 24 L24 14 L31 24 M43 24 L50 14 L57 24 M69 24 L76 14 L83 24',
  pluto: 'M50 12 a10 10 0 1 0 .01 0 Z M26 22 A24 24 0 0 0 74 22 M50 46 V90 M35 70 H65',
  Aries: 'M20 42 C18 14 48 12 50 46 V90 M80 42 C82 14 52 12 50 46',
  Taurus: 'M50 40 a24 24 0 1 0 .01 0 Z M18 12 C22 32 40 40 50 40 C60 40 78 32 82 12',
  Gemini: 'M20 14 C40 23 60 23 80 14 M20 86 C40 77 60 77 80 86 M38 21 V79 M62 21 V79',
  Cancer: 'M22 40 C32 14 72 14 88 34 M32 32 a10 10 0 1 0 .01 0 Z M78 60 C68 86 28 86 12 66 M68 48 a10 10 0 1 0 .01 0 Z',
  Leo: 'M34 50 a11 11 0 1 0 .01 0 Z M44 58 C38 30 44 12 60 12 C78 12 80 34 70 50 C64 62 62 80 72 84 C80 87 86 82 86 76',
  Libra: 'M12 84 H88 M12 66 H36 C26 56 28 28 50 28 C72 28 74 56 64 66 H88',
  Scorpio: 'M12 30 C18 20 26 22 26 32 V76 M26 32 C28 20 44 20 44 32 V76 M44 32 C46 20 62 20 62 32 V70 C62 82 74 84 88 74 M78 62 L88 74 L74 82',
  Sagittarius: 'M18 82 L82 18 M52 18 H82 V48 M30 44 L56 70',
  Capricorn: 'M12 22 L30 64 C34 40 40 24 48 24 C56 24 56 40 56 56 C56 76 48 88 38 88 M56 62 C60 50 74 48 78 58 C82 68 74 80 64 78 C58 76 56 68 56 62',
  Aquarius: 'M12 42 L28 28 L42 42 L58 28 L72 42 L88 28 M12 72 L28 58 L42 72 L58 58 L72 72 L88 58',
  Pisces: 'M24 12 A52 52 0 0 1 24 88 M76 12 A52 52 0 0 0 76 88 M18 50 H82',
  Virgo: 'M14 28 C20 18 28 22 28 32 V76 M28 32 C30 18 47 18 47 32 V76 M47 32 C49 18 66 18 66 32 V68 C66 84 78 92 88 82 M66 54 C88 40 90 68 60 88',
};

/** The strokes of a sign, planet or element on a 100 × 100 field, for drawings that place them themselves. */
export const sigilPath = (key: string): string | undefined => PATHS[key];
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
/** The wheel of the year: the twelve signs, the thirty-six decans with the planet that rules each, the card's
 *  own degrees alight, and today's planets standing where they are. */
export function dial(d: Dial): string {
  const C = 100, xy = (lon: number, r: number) => { const a = (lon * Math.PI) / 180; return [(C - r * Math.cos(a)).toFixed(2), (C + r * Math.sin(a)).toFixed(2)]; };
  const pt = (lon: number, r: number) => xy(lon, r).join(' ');
  const arc = (a: number, b: number, r: number) => `M${pt(a, r)} A${r} ${r} 0 ${b - a > 180 ? 1 : 0} 0 ${pt(b, r)}`;
  const cell = (a: number, b: number, r0: number, r1: number) => `M${pt(a, r1)} A${r1} ${r1} 0 0 0 ${pt(b, r1)} L${pt(b, r0)} A${r0} ${r0} 0 0 1 ${pt(a, r0)} Z`;
  let s = `<svg class="dial" viewBox="0 0 200 200" role="img" aria-label="The card's place on the wheel of the year"><circle class="r1" cx="100" cy="100" r="96"/><circle class="r1" cx="100" cy="100" r="78"/><circle class="r1" cx="100" cy="100" r="62"/>`;
  for (let i = 0; i < 36; i++) {
    const big = i % 3 === 0, mine = d.range && d.range[1] - d.range[0] === 10 && d.range[0] === i * 10, [x, y] = xy(i * 10 + 5, 70);
    s += `<path class="${big ? 'tk big' : 'tk'}" d="M${pt(i * 10, big ? 96 : 78)} L${pt(i * 10, 62)}"/>`;
    if (mine) s += `<path class="mine" d="${cell(i * 10, i * 10 + 10, 62, 78)}"/>`;
    s += `<text class="dc${mine ? ' on' : ''}" x="${x}" y="${y}">${BODIES[decanOf(i * 10 + 5).ruler].glyph}</text>`;
  }
  SIGNS.forEach((sg, i) => { const [x, y] = xy(i * 30 + 15, 87); s += `<text class="sn" x="${x}" y="${y}">${sg.glyph}</text>`; });
  // a court card's thirty degrees can run through 0° Aries
  if (d.range && d.range[1] < d.range[0]) d = { ...d, range: [d.range[0], d.range[1] + 360] };
  for (const [a, b] of d.lit ?? []) s += `<path class="lit soft" pathLength="1" d="${arc(a, b, 87)}"/>`;
  if (d.range) {
    const [a, b] = d.range;
    s += `<path class="lit" pathLength="1" d="${arc(a, b, 87)}"/><path class="beam" d="M100 100 L${pt(a, 62)} A62 62 0 0 0 ${pt(b, 62)} Z"/><path class="edge" pathLength="1" d="M100 100 L${pt(a, 99)}"/><path class="edge" pathLength="1" d="M100 100 L${pt(b, 99)}"/>`;
  }
  // planets that stand close together are stepped inward, so their glyphs do not pile up
  const marks = [...d.marks].sort((m, n) => m.lon - n.lon); let last = -99, step = 0;
  for (const m of marks) {
    step = m.lon - last < 14 ? step + 1 : 0; last = m.lon;
    const r = 50 - (step % 3) * 13, [x, y] = xy(m.lon, r);
    s += `<g class="mk${m.hot ? ' hot' : ''}"><path d="M${pt(m.lon, 62)} L${pt(m.lon, r + 7)}"/><text x="${x}" y="${y}">${BODIES[m.id].glyph}</text></g>`;
  }
  return s + '<circle class="hub" cx="100" cy="100" r="2.2"/></svg>';
}

/** The Tree of Life with the card's own sphere or path alight. */
export function tree(sephirah?: number, path?: number): string {
  const at = (n: number) => SEPHIROTH[n - 1];
  let s = '<svg class="tree" viewBox="0 0 300 520" role="img" aria-label="The card on the Tree of Life">';
  TREE_PATHS.forEach((p, i) => { const a = at(p.from), b = at(p.to); s += `<path class="${p.path === path ? 'tp on' : 'tp'}" pathLength="1" style="--i:${i}" d="M${a.x} ${a.y} L${b.x} ${b.y}"/>`; });
  for (const q of SEPHIROTH) s += `<g class="${q.n === sephirah ? 'ts on' : 'ts'}" style="--i:${q.n}"><circle cx="${q.x}" cy="${q.y}" r="24"/><text x="${q.x}" y="${q.y}">${q.n}</text></g>`;
  return s + '</svg>';
}
