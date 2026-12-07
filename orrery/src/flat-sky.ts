// The Sky as a flat chart wheel: the sky at this moment drawn the astrologer's way, as the 2D partner of
// the 3D orrery. Signs run round an outer band, the planets stand inside it with a tick at their exact
// degree, the houses are drawn for the place you are, and aspect lines cross the middle.
import { aspects, geo, speed, type BodyId } from './ephemeris';
import { BODIES, SIGNS, signOf, formatDegree } from './correspondences';
import { housesFor, type HouseSystem } from './natal';
import { spread } from './chart';

/** The bodies on the wheel, in order. */
export const FLAT_BODIES: BodyId[] = ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto', 'chiron', 'node'];

const C = 500, R_OUT = 470, R_BAND = 404, R_GLYPH = 352, R_ASP = 300, R_NUM = 118;
const rad = (d: number) => (d * Math.PI) / 180;
const f = (n: number) => n.toFixed(1);

export interface FlatInput {
  /** Longitudes, in the zodiac in use. */
  points: { id: BodyId; lon: number; retro: boolean }[];
  /** Houses, when a place is known. */
  houses: { asc: number; mc: number; cusps: number[] } | null;
  aspects: { a: BodyId; b: BodyId; color: number; strength: number; name: string }[];
}

/** Gather the wheel's data for a moment, from the ephemeris. */
export function flatInput(date: Date, place: { lat: number; lon: number } | null, system: HouseSystem): FlatInput {
  const points = FLAT_BODIES.map((id) => ({ id, lon: geo(id, date).lon, retro: id !== 'sun' && id !== 'moon' && id !== 'node' && speed(id, date) < 0 }));
  const h = place ? housesFor(date, place.lat, place.lon, system) : null;
  const asp = aspects(date).filter((a) => FLAT_BODIES.includes(a.a) && FLAT_BODIES.includes(a.b))
    .map((a) => ({ a: a.a, b: a.b, color: a.type.color, strength: Math.max(0, 1 - a.orb / a.type.orb), name: a.type.name }));
  return { points, houses: h ? { asc: h.asc, mc: h.mc, cusps: h.cusps } : null, aspects: asp };
}

/** The wheel as SVG. The Ascendant sits at the left (or 0° Aries without a place) and the signs run anticlockwise. */
export function flatWheelSvg(d: FlatInput): string {
  const left = d.houses?.asc ?? 0;
  const at = (lon: number, r: number) => { const t = Math.PI + rad(lon - left); return [C + r * Math.cos(t), C - r * Math.sin(t)] as const; };
  const out: string[] = [];
  // rings
  out.push(`<circle class="fw-out" cx="${C}" cy="${C}" r="${R_OUT}"/><circle class="fw-ring" cx="${C}" cy="${C}" r="${R_BAND}"/><circle class="fw-inner" cx="${C}" cy="${C}" r="${R_ASP}"/>`);
  // sign band: dividers, names along the arc, and a tap target per sign
  SIGNS.forEach((s, i) => {
    const a = i * 30, [x1, y1] = at(a, R_BAND), [x2, y2] = at(a, R_OUT);
    out.push(`<line class="fw-div" x1="${f(x1)}" y1="${f(y1)}" x2="${f(x2)}" y2="${f(y2)}"/>`);
    // text runs left to right: along the top half clockwise, along the bottom half anticlockwise
    const mid = a + 15, [mx, my] = at(mid, 1), top = my < C, r = (R_OUT + R_BAND) / 2 + (top ? -6 : 6);
    const [sx, sy] = at(top ? a + 29 : a + 1, r), [ex, ey] = at(top ? a + 1 : a + 29, r);
    out.push(`<path id="fw-s${i}" d="M${f(sx)} ${f(sy)} A${r} ${r} 0 0 ${top ? 1 : 0} ${f(ex)} ${f(ey)}" fill="none"/>`
      + `<text class="fw-sign"><textPath href="#fw-s${i}" startOffset="50%">${s.name.toUpperCase()}</textPath></text>`);
    const [p1x, p1y] = at(a, R_BAND), [p2x, p2y] = at(a, R_OUT), [p3x, p3y] = at(a + 30, R_OUT), [p4x, p4y] = at(a + 30, R_BAND);
    out.push(`<path class="fw-hit" data-sign="${i}" d="M${f(p1x)} ${f(p1y)} L${f(p2x)} ${f(p2y)} A${R_OUT} ${R_OUT} 0 0 0 ${f(p3x)} ${f(p3y)} L${f(p4x)} ${f(p4y)} A${R_BAND} ${R_BAND} 0 0 1 ${f(p1x)} ${f(p1y)}Z"><title>${s.name}</title></path>`);
    void mx;
  });
  // degree ticks every 10° on the inside of the band
  for (let a = 0; a < 360; a += 10) { if (a % 30 === 0) continue; const [x1, y1] = at(a, R_BAND), [x2, y2] = at(a, R_BAND - 6); out.push(`<line class="fw-deg" x1="${f(x1)}" y1="${f(y1)}" x2="${f(x2)}" y2="${f(y2)}"/>`); }
  // houses: dotted cusps, dashed axes through the middle, numbers near the centre
  if (d.houses) {
    const cs = d.houses.cusps;
    cs.forEach((c, i) => {
      const axis = i % 3 === 0, [x1, y1] = at(c, axis ? R_BAND : R_ASP), [x2, y2] = at(c, axis ? 0 : 60);
      if (!axis) out.push(`<line class="fw-cusp" x1="${f(x1)}" y1="${f(y1)}" x2="${f(x2)}" y2="${f(y2)}"/>`);
      const next = cs[(i + 1) % 12], span = ((next - c + 360) % 360) || 30, [nx, ny] = at(c + span / 2, R_NUM);
      out.push(`<text class="fw-num" x="${f(nx)}" y="${f(ny)}">${i + 1}</text>`);
    });
    for (const [lon, lbl] of [[d.houses.asc, 'AC'], [d.houses.mc, 'MC']] as const) {
      const [x1, y1] = at(lon, R_BAND), [x2, y2] = at(lon + 180, R_BAND), [lx, ly] = at(lon, R_BAND - 18);
      out.push(`<line class="fw-axis" x1="${f(x1)}" y1="${f(y1)}" x2="${f(x2)}" y2="${f(y2)}"/><text class="fw-ax" x="${f(lx)}" y="${f(ly)}">${lbl}</text>`);
    }
  }
  // aspect lines, between the true degrees on the inner circle
  const lonOf = new Map(d.points.map((p) => [p.id, p.lon]));
  for (const a of [...d.aspects].sort((x, y) => x.strength - y.strength)) {
    const [x1, y1] = at(lonOf.get(a.a)!, R_ASP), [x2, y2] = at(lonOf.get(a.b)!, R_ASP);
    out.push(`<line class="fw-asp" data-a="${a.a}" data-b="${a.b}" stroke="#${a.color.toString(16).padStart(6, '0')}" stroke-opacity="${(0.25 + 0.65 * a.strength).toFixed(2)}" x1="${f(x1)}" y1="${f(y1)}" x2="${f(x2)}" y2="${f(y2)}"><title>${BODIES[a.a].name} ${a.name.toLowerCase()} ${BODIES[a.b].name}</title></line>`);
  }
  // planets: a tick at the exact degree, a dot on the aspect circle, the glyph spread out where crowded
  const shown = spread(d.points.map((p) => p.lon), 7.5);
  d.points.forEach((p, i) => {
    const [t1x, t1y] = at(p.lon, R_BAND), [t2x, t2y] = at(p.lon, R_BAND - 14), [dx, dy] = at(p.lon, R_ASP), [gx, gy] = at(shown[i], R_GLYPH);
    const s = signOf(p.lon), deg = formatDegree(p.lon);
    out.push(`<line class="fw-tick" x1="${f(t1x)}" y1="${f(t1y)}" x2="${f(t2x)}" y2="${f(t2y)}"/><circle class="fw-dot" cx="${f(dx)}" cy="${f(dy)}" r="3.2"/>`
      + `<g class="fw-pl" data-id="${p.id}" tabindex="0" role="button" aria-label="${BODIES[p.id].name}, ${deg} ${s.name}${p.retro ? ', retrograde' : ''}"><circle class="fw-pt" cx="${f(gx)}" cy="${f(gy)}" r="24"/>`
      + `<text class="fw-glyph" x="${f(gx)}" y="${f(gy)}">${BODIES[p.id].glyph}︎</text>${p.retro ? `<text class="fw-rx" x="${f(gx + 16)}" y="${f(gy + 14)}">℞</text>` : ''}</g>`);
  });
  out.push(`<circle class="fw-hub" cx="${C}" cy="${C}" r="4"/>`);
  return `<svg class="fw" viewBox="0 0 1000 1000" role="img" aria-label="Chart of the sky at this moment">${out.join('')}</svg>`;
}

/** The flat view on the Sky page: redraws when the sky has moved, and passes taps on. */
export class FlatSky {
  private key = '';
  onSelect: (id: BodyId) => void = () => {};
  onSelectSign: (i: number) => void = () => {};
  constructor(private el: HTMLElement) {
    el.addEventListener('click', (e) => {
      const t = e.target as Element, pl = t.closest<SVGGElement>('.fw-pl'), sg = t.closest<SVGElement>('[data-sign]');
      if (pl) this.onSelect(pl.dataset.id as BodyId); else if (sg) this.onSelectSign(Number(sg.dataset.sign));
    });
    el.addEventListener('keydown', (e) => {
      const pl = (e.target as Element).closest?.<SVGGElement>('.fw-pl');
      if (pl && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); this.onSelect(pl.dataset.id as BodyId); }
    });
  }
  /** Redraw for a moment; cheap when nothing visible has changed. */
  update(date: Date, place: { lat: number; lon: number } | null, system: HouseSystem, zodiac: string) {
    const d = flatInput(date, place, system);
    const k = `${zodiac}|${system}|${place ? `${place.lat},${place.lon}` : ''}|${d.points.map((p) => p.lon.toFixed(1) + (p.retro ? 'r' : '')).join(',')}|${d.houses ? d.houses.asc.toFixed(1) : ''}|${d.aspects.map((a) => a.a + a.b + a.strength.toFixed(1)).join(',')}`;
    if (k === this.key) return;
    this.key = k;
    this.el.innerHTML = flatWheelSvg(d) + (place ? '' : '<p class="fw-note">Set your location in Settings to add the houses.</p>');
  }
  invalidate() { this.key = ''; }
}
