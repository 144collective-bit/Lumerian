// The Sky as a flat chart wheel: the sky at this moment drawn the astrologer's way, as the 2D partner of
// the 3D orrery. Signs run round an outer band, the planets stand inside it with a tick at their exact
// degree, the houses are drawn for the place you are (or for your chart), and aspect lines cross the
// middle. With your chart shown, its planets sit on an inner ring and the lines become transits to it.
import { aspects, geo, speed, type BodyId } from './ephemeris';
import { BODIES, SIGNS, signOf, formatDegree } from './correspondences';
import { housesFor, transitAspects, type Chart, type HouseSystem } from './natal';
import { spread } from './chart';

/** The bodies on the wheel, in order. */
export const FLAT_BODIES: BodyId[] = ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto', 'chiron', 'node'];

const C = 500, R_OUT = 470, R_BAND = 404, R_GLYPH = 352, R_SKY = 300, R_NATAL_G = 262, R_CORE = 222, R_NUM = 118;
const rad = (d: number) => (d * Math.PI) / 180;
const f = (n: number) => n.toFixed(1);
const hex = (c: number) => '#' + c.toString(16).padStart(6, '0');

type Line = { a: string; b: string; aLon: number; bLon: number; color: number; strength: number; name: string };
export interface FlatInput {
  /** Longitudes, in the zodiac in use. */
  points: { id: BodyId; lon: number; retro: boolean }[];
  /** Houses: for the place you are, or for your chart. */
  houses: { asc: number; mc: number; cusps: number[] } | null;
  /** Your chart's planets, when shown. */
  natal: { id: BodyId; lon: number }[] | null;
  /** The sky's own aspects, or transits to your chart when it is shown. */
  lines: Line[];
  transits: boolean;
}

/** How each glyph is drawn so they all look the same size: a font size and an offset from the glyph's ink centre. */
export type GlyphFit = (glyph: string, size: number) => { size: number; dx: number; dy: number } | null;

/** Gather the wheel's data for a moment, from the ephemeris. */
export function flatInput(date: Date, place: { lat: number; lon: number } | null, system: HouseSystem, chart: Chart | null = null, houses: 'sky' | 'natal' | 'off' = 'sky'): FlatInput {
  const points = FLAT_BODIES.map((id) => ({ id, lon: geo(id, date).lon, retro: id !== 'sun' && id !== 'moon' && id !== 'node' && speed(id, date) < 0 }));
  let h: FlatInput['houses'] = null;
  if (houses === 'natal' && chart?.cusps && chart.asc !== null && chart.mc !== null) h = { asc: chart.asc, mc: chart.mc, cusps: chart.cusps };
  else if (houses === 'sky' && place) { const x = housesFor(date, place.lat, place.lon, system); h = { asc: x.asc, mc: x.mc, cusps: x.cusps }; }
  const lon = new Map(points.map((p) => [p.id as string, p.lon]));
  const lines: Line[] = chart
    ? transitAspects(chart, date).aspects.filter((a) => lon.has(a.a))
      .map((a) => ({ a: a.a, b: a.b, aLon: a.aLon, bLon: a.bLon, color: a.type.color, strength: Math.max(0, 1 - a.orb / (a.type.orb * (a.a === 'moon' ? 0.35 : 0.5))), name: a.type.name }))
    : aspects(date).filter((a) => lon.has(a.a) && lon.has(a.b))
      .map((a) => ({ a: a.a, b: a.b, aLon: lon.get(a.a)!, bLon: lon.get(a.b)!, color: a.type.color, strength: Math.max(0, 1 - a.orb / a.type.orb), name: a.type.name }));
  const natal = chart ? chart.placements.filter((p) => FLAT_BODIES.includes(p.id)).map((p) => ({ id: p.id, lon: p.lon })) : null;
  return { points, houses: h, natal, lines, transits: !!chart };
}

const NATAL_NAMES: Record<string, string> = { asc: 'Ascendant', mc: 'Midheaven' };
const nameOf = (id: string) => NATAL_NAMES[id] ?? BODIES[id as BodyId]?.name ?? id;

/** The wheel as SVG. The Ascendant sits at the left (or 0° Aries without houses) and the signs run anticlockwise. */
export function flatWheelSvg(d: FlatInput, fit: GlyphFit = () => null): string {
  const left = d.houses?.asc ?? 0, inner = d.natal ? R_CORE : R_SKY;
  const at = (lon: number, r: number) => { const t = Math.PI + rad(lon - left); return [C + r * Math.cos(t), C - r * Math.sin(t)] as const; };
  const glyph = (g: string, x: number, y: number, size: number, cls: string) => {
    const m = fit(g, size);
    return m ? `<text class="${cls} fit" style="font-size:${m.size.toFixed(1)}px" x="${f(x + m.dx)}" y="${f(y + m.dy)}">${g}</text>`
      : `<text class="${cls}" style="font-size:${size}px" x="${f(x)}" y="${f(y)}">${g}</text>`;
  };
  const out: string[] = [];
  out.push(`<circle class="fw-out" cx="${C}" cy="${C}" r="${R_OUT}"/><circle class="fw-ring" cx="${C}" cy="${C}" r="${R_BAND}"/><circle class="fw-inner" cx="${C}" cy="${C}" r="${R_SKY}"/>`);
  if (d.natal) out.push(`<circle class="fw-inner" cx="${C}" cy="${C}" r="${R_CORE}"/>`);
  // sign band: dividers, names along the arc, and a tap target per sign
  SIGNS.forEach((s, i) => {
    const a = i * 30, [x1, y1] = at(a, R_BAND), [x2, y2] = at(a, R_OUT);
    out.push(`<line class="fw-div" x1="${f(x1)}" y1="${f(y1)}" x2="${f(x2)}" y2="${f(y2)}"/>`);
    // text reads left to right: clockwise along the top half, anticlockwise along the bottom
    const top = at(a + 15, 1)[1] < C, r = (R_OUT + R_BAND) / 2 + (top ? -6 : 6);
    const [sx, sy] = at(top ? a + 29 : a + 1, r), [ex, ey] = at(top ? a + 1 : a + 29, r);
    out.push(`<path id="fw-s${i}" d="M${f(sx)} ${f(sy)} A${r} ${r} 0 0 ${top ? 1 : 0} ${f(ex)} ${f(ey)}" fill="none"/>`
      + `<text class="fw-sign"><textPath href="#fw-s${i}" startOffset="50%">${s.name.toUpperCase()}</textPath></text>`);
    const [p1x, p1y] = at(a, R_BAND), [p2x, p2y] = at(a, R_OUT), [p3x, p3y] = at(a + 30, R_OUT), [p4x, p4y] = at(a + 30, R_BAND);
    out.push(`<path class="fw-hit" data-sign="${i}" d="M${f(p1x)} ${f(p1y)} L${f(p2x)} ${f(p2y)} A${R_OUT} ${R_OUT} 0 0 0 ${f(p3x)} ${f(p3y)} L${f(p4x)} ${f(p4y)} A${R_BAND} ${R_BAND} 0 0 1 ${f(p1x)} ${f(p1y)}Z"><title>${s.name}</title></path>`);
  });
  for (let a = 0; a < 360; a += 10) { if (a % 30 === 0) continue; const [x1, y1] = at(a, R_BAND), [x2, y2] = at(a, R_BAND - 6); out.push(`<line class="fw-deg" x1="${f(x1)}" y1="${f(y1)}" x2="${f(x2)}" y2="${f(y2)}"/>`); }
  // houses: dotted cusps, dashed axes through the middle, numbers near the centre
  if (d.houses) {
    const cs = d.houses.cusps;
    cs.forEach((c, i) => {
      if (i % 3 !== 0) { const [x1, y1] = at(c, inner), [x2, y2] = at(c, 60); out.push(`<line class="fw-cusp" x1="${f(x1)}" y1="${f(y1)}" x2="${f(x2)}" y2="${f(y2)}"/>`); }
      const span = ((cs[(i + 1) % 12] - c + 360) % 360) || 30, [nx, ny] = at(c + span / 2, d.natal ? R_NUM - 18 : R_NUM);
      out.push(`<text class="fw-num" x="${f(nx)}" y="${f(ny)}">${i + 1}</text>`);
    });
    for (const [lon, lbl] of [[d.houses.asc, 'AC'], [d.houses.mc, 'MC']] as const) {
      const [x1, y1] = at(lon, R_BAND), [x2, y2] = at(lon + 180, R_BAND), [lx, ly] = at(lon, R_BAND - 18);
      out.push(`<line class="fw-axis" x1="${f(x1)}" y1="${f(y1)}" x2="${f(x2)}" y2="${f(y2)}"/><text class="fw-ax" x="${f(lx)}" y="${f(ly)}">${lbl}</text>`);
    }
  }
  // aspect lines between the true degrees on the innermost circle, each with a wide invisible strip to tap
  for (const a of [...d.lines].sort((x, y) => x.strength - y.strength)) {
    const [x1, y1] = at(a.aLon, inner), [x2, y2] = at(a.bLon, inner), co = `x1="${f(x1)}" y1="${f(y1)}" x2="${f(x2)}" y2="${f(y2)}"`;
    const what = d.transits ? `${nameOf(a.a)} ${a.name.toLowerCase()} your ${nameOf(a.b)}` : `${nameOf(a.a)} ${a.name.toLowerCase()} ${nameOf(a.b)}`;
    out.push(`<line class="fw-asp${d.transits ? ' tr' : ''}" stroke="${hex(a.color)}" stroke-opacity="${(0.25 + 0.65 * a.strength).toFixed(2)}" ${co}/>`
      + `<line class="fw-asp-hit" data-a="${a.a}" data-b="${a.b}" data-kind="${d.transits ? 'transit' : 'sky'}" ${co} tabindex="0" role="button" aria-label="${what}"><title>${what}</title></line>`);
  }
  // your chart's planets, on the inner ring
  if (d.natal) {
    const shown = spread(d.natal.map((p) => p.lon), 8.5);
    d.natal.forEach((p, i) => {
      const [t1x, t1y] = at(p.lon, R_SKY), [t2x, t2y] = at(p.lon, R_SKY - 10), [dx, dy] = at(p.lon, R_CORE), [gx, gy] = at(shown[i], R_NATAL_G);
      out.push(`<line class="fw-tick n" x1="${f(t1x)}" y1="${f(t1y)}" x2="${f(t2x)}" y2="${f(t2y)}"/><circle class="fw-dot n" cx="${f(dx)}" cy="${f(dy)}" r="2.6"/>`
        + `<g class="fw-natal" aria-label="Your ${BODIES[p.id].name}, ${formatDegree(p.lon)} ${signOf(p.lon).name}">${glyph(BODIES[p.id].glyph + '︎', gx, gy, 24, 'fw-glyph n')}</g>`);
    });
  }
  // the sky's planets: a tick at the exact degree, a dot where its lines start, the glyph spread out where crowded
  const shown = spread(d.points.map((p) => p.lon), 7.5);
  d.points.forEach((p, i) => {
    const [t1x, t1y] = at(p.lon, R_BAND), [t2x, t2y] = at(p.lon, R_BAND - 14), [gx, gy] = at(shown[i], R_GLYPH);
    const dot = d.natal ? (d.lines.some((l) => l.a === p.id) ? at(p.lon, R_CORE) : null) : at(p.lon, R_SKY);
    out.push(`<line class="fw-tick" x1="${f(t1x)}" y1="${f(t1y)}" x2="${f(t2x)}" y2="${f(t2y)}"/>${dot ? `<circle class="fw-dot" cx="${f(dot[0])}" cy="${f(dot[1])}" r="3.2"/>` : ''}`
      + `<g class="fw-pl" data-id="${p.id}" tabindex="0" role="button" aria-label="${BODIES[p.id].name}, ${formatDegree(p.lon)} ${signOf(p.lon).name}${p.retro ? ', retrograde' : ''}"><circle class="fw-pt" cx="${f(gx)}" cy="${f(gy)}" r="24"/>`
      + `${glyph(BODIES[p.id].glyph + '︎', gx, gy, 32, 'fw-glyph')}${p.retro ? `<text class="fw-rx" x="${f(gx + 18)}" y="${f(gy + 16)}">℞</text>` : ''}</g>`);
  });
  out.push(`<circle class="fw-hub" cx="${C}" cy="${C}" r="4"/>`);
  return `<svg class="fw" viewBox="0 0 1000 1000" role="img" aria-label="Chart of the sky at this moment${d.natal ? ', with your chart inside' : ''}">${out.join('')}</svg>`;
}

/** Measures glyphs in the browser so every one is drawn at the same ink height and truly centred, whichever font supplies it. */
export function inkFit(font: string): GlyphFit {
  const cache = new Map<string, { k: number; cx: number; cy: number }>();
  let ctx: CanvasRenderingContext2D | null = null;
  return (g, size) => {
    let m = cache.get(g);
    if (!m) {
      ctx ??= document.createElement('canvas').getContext('2d');
      if (!ctx) return null;
      ctx.font = `400 100px ${font}`;
      const t = ctx.measureText(g), h = t.actualBoundingBoxAscent + t.actualBoundingBoxDescent, w = t.actualBoundingBoxLeft + t.actualBoundingBoxRight;
      if (!h || !w) return null;
      // scale so every glyph covers about the same area: tall narrow ones (♄) and wide ones (☊) then look alike
      const k = Math.min(1.6, Math.max(0.6, 64 / Math.sqrt(h * w)));
      m = { k, cx: (t.actualBoundingBoxRight - t.actualBoundingBoxLeft) / 2 / 100, cy: (t.actualBoundingBoxDescent - t.actualBoundingBoxAscent) / 2 / 100 };
      cache.set(g, m);
    }
    const s = size * m.k;
    return { size: s, dx: -m.cx * s, dy: -m.cy * s };
  };
}

/** The flat view on the Sky page: redraws when the sky has moved, and passes taps on. */
export class FlatSky {
  private key = '';
  private fit: GlyphFit;
  private wheel: HTMLElement;
  private chip: HTMLButtonElement;
  showNatal = false;
  onSelect: (id: BodyId) => void = () => {};
  onSelectSign: (i: number) => void = () => {};
  onSelectAspect: (a: BodyId, b: BodyId) => void = () => {};
  onSelectTransit: (body: BodyId, natal: string) => void = () => {};
  onNatalToggle: (on: boolean) => void = () => {};
  constructor(el: HTMLElement) {
    el.innerHTML = '<div class="fw-wrap"></div><div class="fw-bar"><button type="button" class="fw-chip" aria-pressed="false" hidden>Your chart</button><p class="fw-note" hidden>Set your location in Settings to add the houses.</p></div>';
    this.wheel = el.querySelector('.fw-wrap')!;
    this.chip = el.querySelector('.fw-chip')!;
    this.fit = inkFit(`'Inter', 'Segoe UI Symbol', 'Noto Sans Symbols', 'Noto Sans Symbols 2', system-ui, sans-serif`);
    // measure again once the web fonts have arrived, in case they supply any of the glyphs
    void document.fonts?.ready.then(() => { this.fit = inkFit(`'Inter', 'Segoe UI Symbol', 'Noto Sans Symbols', 'Noto Sans Symbols 2', system-ui, sans-serif`); this.key = ''; });
    this.chip.addEventListener('click', () => { this.showNatal = !this.showNatal; this.key = ''; this.onNatalToggle(this.showNatal); });
    const act = (t: Element) => {
      const pl = t.closest<SVGGElement>('.fw-pl'), sg = t.closest<SVGElement>('[data-sign]'), ln = t.closest<SVGElement>('.fw-asp-hit');
      if (pl) { this.onSelect(pl.dataset.id as BodyId); return true; }
      if (ln) { if (ln.dataset.kind === 'transit') this.onSelectTransit(ln.dataset.a as BodyId, ln.dataset.b!); else this.onSelectAspect(ln.dataset.a as BodyId, ln.dataset.b as BodyId); return true; }
      if (sg) { this.onSelectSign(Number(sg.dataset.sign)); return true; }
      return false;
    };
    this.wheel.addEventListener('click', (e) => act(e.target as Element));
    this.wheel.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && act(e.target as Element)) e.preventDefault(); });
  }
  /** Redraw for a moment; cheap when nothing visible has changed. */
  update(date: Date, place: { lat: number; lon: number } | null, system: HouseSystem, zodiac: string, chart: Chart | null, houses: 'sky' | 'natal' | 'off') {
    this.chip.hidden = !chart;
    const natal = this.showNatal && chart ? chart : null;
    this.chip.setAttribute('aria-pressed', String(!!natal));
    const d = flatInput(date, place, system, natal, houses);
    const k = `${zodiac}|${system}|${houses}|${place ? `${place.lat},${place.lon}` : ''}|${natal?.birth.id ?? ''}|${d.points.map((p) => p.lon.toFixed(1) + (p.retro ? 'r' : '')).join(',')}|${d.houses ? d.houses.asc.toFixed(1) : ''}|${d.lines.map((a) => a.a + a.b + a.strength.toFixed(1)).join(',')}`;
    if (k === this.key) return;
    this.key = k;
    this.wheel.innerHTML = flatWheelSvg(d, this.fit);
    this.wheel.parentElement!.querySelector<HTMLElement>('.fw-note')!.hidden = !(houses === 'sky' && !place);
  }
  invalidate() { this.key = ''; }
}
