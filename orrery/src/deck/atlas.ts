// The instruments of the Astrology page, drawn like the plates of a star atlas: gold rims with their degrees marked,
// the twelve signs in the colours of their elements, and every symbol a drawn stroke rather than a letter from a font.
// All of them stand on one field, 208 across with its middle at 0, so any of them can sit where another does.
import { SIGNS, type Element } from '../correspondences';
import { sigilPath } from './sigils';

export const EL: Record<Element, string> = { Fire: '255,150,112', Earth: '132,214,160', Air: '240,220,150', Water: '110,160,255' };
export const LIGHT: Record<string, string> = { sun: '255,200,110', moon: '200,214,255', mercury: '214,206,180', venus: '240,214,170', mars: '255,124,92', jupiter: '232,190,150', saturn: '226,204,150', uranus: '150,226,236', neptune: '110,150,255', pluto: '206,176,196' };
const ASPECT_D: Record<string, string> = {
  conjunction: 'M36 40a22 22 0 1 0 .01 0ZM51 46L82 14', sextile: 'M50 12V88M17 31L83 69M83 31L17 69', square: 'M20 20H80V80H20Z', trine: 'M50 14L90 82H10Z', opposition: 'M26 54a17 17 0 1 0 .01 0ZM74 12a17 17 0 1 0 .01 0ZM38 59L62 41',
};
const strokes = (key: string) => sigilPath(key) ?? ASPECT_D[key] ?? '';
const n = (x: number) => String(Math.round(x * 100) / 100);
/** A symbol to stand in a line of text, in the colour of the words around it. */
export const gy = (key: string): string => `<svg class="gy" viewBox="0 0 100 100" aria-hidden="true"><path d="${strokes(key)}"/></svg>`;

const pt = (deg: number, r: number): [number, number] => { const a = (deg * Math.PI) / 180; return [Math.cos(a) * r, Math.sin(a) * r]; };
const P = (deg: number, r: number) => pt(deg, r).map(n).join(' ');
const ring = (r: number, i = 0, cls = '') => `<circle class="ln ${cls}" r="${r}" pathLength="1" style="--i:${i}"/>`;
const ln = (d: string, i = 0, cls = '', style = '') => `<path class="ln ${cls}" d="${d}" pathLength="1" style="--i:${i}${style}"/>`;
const poly = (k: number, r: number, from: number) => Array.from({ length: k }, (_, i) => `${i ? 'L' : 'M'}${P(from + (i * 360) / k, r)}`).join('') + 'Z';
const mark = (key: string, deg: number, r: number, size: number, i = 0, cls = '') => { const [x, y] = pt(deg, r), s = size / 100; return `<g class="gl ${cls}" style="--i:${i}"><path transform="translate(${n(x - size / 2)} ${n(y - size / 2)}) scale(${s})" d="${strokes(key)}"/></g>`; };
const still = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
/** A group that turns slowly about the middle of its figure. */
const spin = (inner: string, secs: number, from = 0) => `<g transform="rotate(${from})">${still ? '' : `<animateTransform attributeName="transform" type="rotate" from="${from}" to="${from + (secs < 0 ? -360 : 360)}" dur="${Math.abs(secs)}s" repeatCount="indefinite"/>`}${inner}</g>`;
const fig = (cls: string, inner: string, label: string) => `<svg class="fig ${cls}" viewBox="-104 -104 208 208" role="img" aria-label="${label}">${inner}</svg>`;

/** The gold edge of an instrument: two circles, with a mark at every fifth degree and a longer one at every thirtieth. */
export const rim = (r = 101, from = 0): string => `${ring(r, 0, 'au')}${ring(r - 5, 1, 'au fine')}<path class="deg" d="${Array.from({ length: 72 }, (_, k) => (k % 6 ? `M${P(from + k * 5, r)}L${P(from + k * 5, r - (k % 2 ? 2.4 : 3.6))}` : '')).join('')}"/><path class="deg big" d="${Array.from({ length: 12 }, (_, k) => `M${P(from + k * 30, r)}L${P(from + k * 30, r - 5)}`).join('')}"/>`;
const sector = (a: number, b: number, r0: number, r1: number) => `M${P(a, r1)}A${r1} ${r1} 0 0 0 ${P(b, r1)}L${P(b, r0)}A${r0} ${r0} 0 0 1 ${P(a, r0)}Z`;
/** The band of the twelve signs. `th` says at what angle a longitude stands; with `lit`, one sign is alight and the rest are dimmed. */
function band(th: (lon: number) => number, r0: number, r1: number, size: number, lit = -1): string {
  let s = '';
  SIGNS.forEach((g, k) => { s += `<path class="bd${lit >= 0 ? (lit === k ? ' lit' : ' low') : ''}" style="--c:${EL[g.element]}" d="${sector(th(k * 30), th(k * 30 + 30), r0, r1)}"/>`; });
  return s + ring(r0, 1, 'au') + ring(r1, 1, 'au fine') + SIGNS.map((g, k) => ln(`M${P(th(k * 30), r0)}L${P(th(k * 30), r1)}`, 2, 'au fine') + mark(g.name, th(k * 30 + 15), (r0 + r1) / 2, lit === k ? size * 1.15 : size, k, `sgn${lit >= 0 && lit !== k ? ' low' : ''}`)).join('');
}
/** Moves neighbours apart round the circle until none stands nearer than `gap` degrees to the next, keeping their order. */
export function spread(lons: number[], gap: number): number[] {
  const order = lons.map((_, i) => i).sort((a, b) => lons[a] - lons[b]), at = order.map((i) => lons[i]), k = at.length;
  if (k < 2) return [...lons];
  for (let pass = 0; pass < 80; pass++) {
    let moved = false;
    for (let i = 0; i < k; i++) {
      const j = (i + 1) % k, d = at[j] + (j ? 0 : 360) - at[i];
      if (d < gap - 0.01) { const by = (gap - d) / 2; at[i] -= by; at[j] += by; moved = true; }
    }
    if (!moved) break;
  }
  const out: number[] = []; order.forEach((i, m) => { out[i] = at[m]; }); return out;
}
export interface Body { id: string; lon: number }
export interface Line { aLon: number; bLon: number; col: string }
/** Planets as small seals, each tied by a fine line to the exact degree it stands at. */
function seals(pts: Body[], th: (lon: number) => number, edge: number, r: number, size: number, hot?: (p: Body) => boolean): string {
  const at = spread(pts.map((p) => p.lon), (size * 2 + 1.6) / r * (180 / Math.PI));
  return pts.map((p, i) => { const [x, y] = pt(th(at[i]), r);
    return `<g class="seal${hot ? (hot(p) ? ' hot' : ' low') : ''}" style="--c:${LIGHT[p.id] ?? '226,232,255'}"><path class="tie" d="M${P(th(p.lon), edge)}L${P(th(p.lon), edge - 4)}L${P(th(at[i]), r + size)}"/><circle cx="${n(x)}" cy="${n(y)}" r="${size}"/>${mark(p.id, th(at[i]), r, size * 1.24, 6 + i, 'body')}</g>`; }).join('');
}

/** The zodiac, for the door of the signs: the band turning one way, and the four triangles of the elements the other. */
export function zodiacFig(): string {
  const th = (lon: number) => 180 - lon;
  const tri = (['Fire', 'Earth', 'Air', 'Water'] as Element[]).map((e, k) => ln(poly(3, 68, -(k * 30 + 15) + 180), 3 + k, 'tri', `;stroke:rgb(${EL[e]})`)).join('');
  return fig('wheel', spin(rim() + band(th, 72, 94, 13.5), 260) + spin(tri + SIGNS.map((g, k) => { const [x, y] = pt(th(k * 30 + 15), 68); return `<circle class="bead" cx="${n(x)}" cy="${n(y)}" r="1.9" style="--c:${EL[g.element]}"/>`; }).join(''), -340) + rose(17), 'The zodiac');
}
/** A star of eight points, the hub of an instrument. */
const rose = (r: number) => `<g class="rose">${[0, 45].map((t, k) => { const R = k ? r * 0.62 : r, w = R * 0.16; return `<path transform="rotate(${t})" d="M0 ${n(-R)}L${n(w)} ${n(-w)}L${n(R)} 0L${n(w)} ${n(w)}L0 ${n(R)}L${n(-w)} ${n(w)}L${n(-R)} 0L${n(-w)} ${n(-w)}Z"/>`; }).reverse().join('')}<circle r="${n(r * 0.13)}"/></g>`;

/** The planets on their rounds, each a small lit world with its own path. */
export function orbitFig(): string {
  const ids = Object.keys(LIGHT).slice(1), size: Record<string, number> = { jupiter: 5.4, saturn: 4.6, uranus: 3.6, neptune: 3.6, venus: 3, moon: 2.2, pluto: 2 };
  const rays = Array.from({ length: 16 }, (_, k) => `M${P(k * 22.5 - 5, 9)}L${P(k * 22.5, k % 2 ? 12.5 : 15.5)}L${P(k * 22.5 + 5, 9)}`).join('');
  return fig('orbits', rim() + ids.map((b, k) => { const r = 20 + k * 8.4, q = size[b] ?? 2.6; return spin(`${ring(r, k, 'thin')}<g class="pl" style="--i:${k};--c:${LIGHT[b]}"><circle class="glow" cx="${n(r)}" cy="0" r="${n(q * 1.9)}"/>${b === 'saturn' ? `<ellipse class="hoop" cx="${n(r)}" cy="0" rx="${n(q * 1.8)}" ry="${n(q * 0.6)}" transform="rotate(-24 ${n(r)} 0)"/>` : ''}<circle cx="${n(r)}" cy="0" r="${q}"/></g>`, 14 + k * k * 4.2, (k * 137) % 360); }).join('') + `<path class="rays" d="${rays}"/><circle class="core sun" r="7.4"/>`, 'The planets on their rounds');
}

const HOUSE_EL: Element[] = ['Fire', 'Earth', 'Air', 'Water'];
/** The twelve houses. With `lit`, that house alone is alight, and `inner` is what stands in the middle. */
export function houseFig(lit = 0, inner = ''): string {
  const r0 = inner ? 50 : 26, th = (k: number) => 180 - k * 30;
  let s = rim();
  for (let k = 0; k < 12; k++) s += `<path class="bd${lit ? (lit === k + 1 ? ' lit' : ' low') : k < 6 ? ' low' : ''}" style="--c:${EL[HOUSE_EL[k % 4]]}" d="${sector(th(k), th(k + 1), r0, 96)}"/>`;
  s += ring(r0, 1, 'au');
  for (let k = 0; k < 12; k++) s += ln(`M${P(k * 30, r0)}L${P(k * 30, 96)}`, 2, k % 3 ? 'au fine' : 'axis');
  for (let k = 0; k < 12; k++) { const [x, y] = pt(th(k + 0.5), inner ? 73 : 64); s += `<text class="gl num${lit === k + 1 ? ' hot' : ''}" x="${n(x)}" y="${n(y)}" style="--i:${k}">${k + 1}</text>`; }
  if (!inner) s += rose(15);
  return fig('houses', s + (inner ? `<svg class="hs" x="-43" y="-43" width="86" height="86" viewBox="0 0 100 100">${inner}</svg>` : ''), lit ? `House ${lit} on the wheel` : 'The twelve houses');
}

/** One aspect: two lights on the circle, the angle opened between them, and the figure that angle closes into. */
export function aspectFig(angle: number): string {
  const gap = angle || 17, a = -90 - gap / 2, b = -90 + gap / 2, big = gap > 179 ? 1 : 0, R = 84;
  const light = (deg: number, col: string) => { const [x, y] = pt(deg, R); return `<g class="lamp" style="--c:${col}"><circle class="glow" cx="${n(x)}" cy="${n(y)}" r="16"/><circle cx="${n(x)}" cy="${n(y)}" r="7"/><circle class="shine" cx="${n(x - 2)}" cy="${n(y - 2.2)}" r="2"/></g>`; };
  return fig('aspect', `${rim()}<path class="wedge" d="M0 0L${P(a, R)}A${R} ${R} 0 ${big} 1 ${P(b, R)}Z"/>${ring(R, 1, 'thin')}${angle && angle < 180 ? ln(poly(360 / angle, R, a), 3, 'faint') + Array.from({ length: 360 / angle - 2 }, (_, k) => { const [x, y] = pt(b + (k + 1) * angle, R); return `<circle class="bead" cx="${n(x)}" cy="${n(y)}" r="2.2"/>`; }).join('') : ''}
    ${ln(`M0 0L${P(a, R)}`, 1, 'fine-el')}${ln(`M0 0L${P(b, R)}`, 1, 'fine-el')}${angle ? ln(`M${P(a, R)}L${P(b, R)}`, 2, 'hot') : ''}${ln(`M${P(a, 24)}A24 24 0 ${big} 1 ${P(b, 24)}`, 4, 'hot thin')}${ln(`M${P(a, 98.5)}A98.500 98.500 0 ${big} 1 ${P(b, 98.5)}`, 3, 'span')}${light(a, '255,214,140')}${light(b, '214,224,255')}${rose(8)}`, `An angle of ${angle} degrees`);
}
/** Every aspect at once, for the door: the triangle, the square, the hexagon and the line across. */
export function aspectsFig(col: (id: string) => string): string {
  const R = 88, side = (id: string, d: string, i: number) => ln(d, i, 'web', `;stroke:rgb(${col(id)})`);
  const beads = [...new Set([...Array.from({ length: 6 }, (_, k) => k * 60), 90, 180, 270].map((x) => x % 360))].map((x) => { const [px, py] = pt(x - 90, R); return `<circle class="bead" cx="${n(px)}" cy="${n(py)}" r="3"/>`; }).join('');
  return fig('aspects', rim() + spin(ring(R, 1, 'thin') + side('sextile', poly(6, R, -90), 1) + side('square', poly(4, R, -90), 2) + side('trine', poly(3, R, -90), 3) + side('opposition', `M${P(-90, R)}L${P(90, R)}`, 4) + beads, 300) + rose(14), 'The aspects');
}
/** A chart: the zodiac turned so the rising degree is on the left, the houses, the planets and the lines between them. */
export function chartFig(pts: Body[], asc: number | null, cusps: number[] | null, asp: Line[], label: string): string {
  const th = (lon: number) => 180 - (lon - (asc ?? 0));
  let s = `<circle class="floor" r="78"/>${ring(101, 0, 'au')}${band(th, 80, 97, 11)}<path class="deg" d="${Array.from({ length: 72 }, (_, k) => `M${P(th(k * 5), 80)}L${P(th(k * 5), k % 2 ? 78.4 : 77)}`).join('')}"/>${ring(44, 2, 'au fine')}`;
  if (cusps) cusps.forEach((c, k) => { s += ln(`M${P(th(c), 44)}L${P(th(c), 80)}`, 3, k % 3 ? 'thin' : 'axis'); });
  asp.forEach((a, k) => { s += ln(`M${P(th(a.aLon), 44)}L${P(th(a.bLon), 44)}`, 5 + k * 0.4, 'asp', `;stroke:rgb(${a.col})`); });
  pts.forEach((p) => { const [x, y] = pt(th(p.lon), 44); s += `<circle class="bead" cx="${n(x)}" cy="${n(y)}" r="1.5" style="--c:${LIGHT[p.id] ?? '226,232,255'}"/>`; });
  return fig('chart', s + seals(pts, th, 80, 62, 7.4), label);
}
/** A sign's place in the year: its thirty degrees alight on the wheel, its three decans, and where the planets stand. */
export function yearFig(sign: number, rulers: string[], pts: Body[]): string {
  const th = (lon: number) => 180 - lon, a = sign * 30, inside = (p: Body) => Math.floor(p.lon / 30) === sign;
  return fig('year', `<path class="wedge" d="M0 0L${P(th(a), 64)}A64 64 0 0 0 ${P(th(a + 30), 64)}Z"/>${rim()}${band(th, 80, 96, 11, sign)}${ring(66, 2, 'au fine')}
    ${rulers.map((r, k) => `<path class="bd lit" style="--c:${EL[SIGNS[sign].element]};--o:.${2 + k}" d="${sector(th(a + k * 10), th(a + k * 10 + 10), 66, 80)}"/>${ln(`M${P(th(a + k * 10), 66)}L${P(th(a + k * 10), 80)}`, 3, 'au fine')}${mark(r, th(a + k * 10 + 5), 73, 8, k, 'sgn')}`).join('')}
    ${ln(`M0 0L${P(th(a), 96)}`, 1, 'fine-el')}${ln(`M0 0L${P(th(a + 30), 96)}`, 1, 'fine-el')}${seals(pts, th, 66, 46, 7, inside)}${rose(8)}`, `${SIGNS[sign].name} on the wheel of the year`);
}
/** How a sign acts: the four signs that share its way of acting, squared on the wheel, with this one alight. */
export function modeFig(sign: number): string {
  const at = (k: number) => 180 - (k * 30 + 15), m = sign % 3;
  return `<svg class="fig mode" viewBox="-54 -54 108 108" aria-hidden="true"><circle class="au" r="48"/>${Array.from({ length: 12 }, (_, k) => { const [x, y] = pt(at(k), 48); return k % 3 === m ? '' : `<circle class="tick" cx="${n(x)}" cy="${n(y)}" r="2"/>`; }).join('')}<path class="web" d="${poly(4, 48, at(m))}"/>${[0, 3, 6, 9].map((k) => { const [x, y] = pt(at(k + m), 48); return `<circle class="bead${k + m === sign ? ' here' : ''}" cx="${n(x)}" cy="${n(y)}" r="${k + m === sign ? 7.5 : 4}"/>`; }).join('')}</svg>`;
}
/** The gold rim alone, to stand round a figure or a planet, with a symbol set into its foot. */
export const plate = (key: string): string => `<svg class="fig plate" viewBox="-104 -104 208 208" aria-hidden="true">${rim()}${key ? `<circle class="boss" cy="98.500" r="13"/><circle class="au" cy="98.500" r="13"/>${mark(key, 90, 98.5, 14, 0, 'body')}` : ''}</svg>`;
/** A fine rule with a star at its middle, to stand beneath a title. */
export const ORN = '<svg class="orn" viewBox="0 0 200 12" aria-hidden="true"><path d="M8 6H84M116 6H192"/><path class="s" d="M100 0Q100.800 5.200 106 6Q100.800 6.800 100 12Q99.200 6.800 94 6Q99.200 5.200 100 0Z"/><circle cx="88" cy="6" r="1.100"/><circle cx="112" cy="6" r="1.100"/></svg>';
