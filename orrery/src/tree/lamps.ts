// The Tree of Life drawn as ten lamps joined by beams of light. Each sphere has its traditional colour (the Queen scale of the
// Golden Dawn), brightened where that is too dark to glow. A drawing is one <svg>; the shades it uses are kept once in the page.
import { PATHS, SEPHIROTH } from '../cards';
import { sphere, type Fig, type Glow } from './course';

type C = [number, number, number];
/** The colour of each sphere, from the crown down. Binah's black is shown as a deep violet. */
const HUES: C[] = [[236, 242, 255], [168, 184, 214], [124, 96, 190], [46, 112, 255], [244, 48, 66], [255, 222, 92], [34, 204, 120], [255, 138, 44], [166, 104, 250], [158, 186, 98]];
const NIGHT: C = [6, 8, 26], WHITE: C = [255, 255, 255];
const mix = (a: C, b: C, k: number) => a.map((v, i) => Math.round(v + (b[i] - v) * k)) as C;
/** A sphere's colour as `r,g,b`, for a style. */
export const hueOf = (n: number) => HUES[n - 1].join(',');
const at = (n: number) => SEPHIROTH[n - 1];
export const FRAME = { w: 300, h: 530 };

const stops = (list: [number, C, number?][]) => list.map(([o, c, a]) => `<stop offset="${o}" stop-color="rgb(${c})"${a != null ? ` stop-opacity="${a}"` : ''}/>`).join('');
/** The shades of the lamps and beams, put into the page once. */
export function shades(): string {
  const lamps = HUES.map((c, i) => { const n = i + 1, ball = (id: string, s: string) => `<radialGradient id="tl-${id}${n}" cx=".36" cy=".28" r=".84">${s}</radialGradient>`;
    return ball('lit', stops([[0, mix(c, WHITE, .74)], [.34, c], [1, mix(c, NIGHT, .62)]])) + ball('tint', stops([[0, mix(c, NIGHT, .42)], [1, mix(c, NIGHT, .84)]])) + `<radialGradient id="tl-glow${n}">${stops([[0, c, .72], [.45, c, .25], [1, c, 0]])}</radialGradient>`; }).join('');
  const beams = PATHS.map((p, i) => { const a = at(p.from), b = at(p.to); return `<linearGradient id="tl-p${i}" gradientUnits="userSpaceOnUse" x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}">${stops([[0, HUES[p.from - 1]], [1, HUES[p.to - 1]]])}</linearGradient>`; }).join('');
  return `<svg class="tl-shades" aria-hidden="true" width="0" height="0"><defs><radialGradient id="tl-shine"><stop offset="0" stop-color="#fff" stop-opacity=".85"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>${lamps}${beams}<radialGradient id="tl-glass" cx=".36" cy=".28" r=".84"><stop offset="0" stop-color="#4a5488"/><stop offset="1" stop-color="#10142f"/></radialGradient><radialGradient id="tl-dark" cx=".36" cy=".28" r=".84"><stop offset="0" stop-color="#1b2048"/><stop offset="1" stop-color="#0a0c22"/></radialGradient></defs></svg>`;
}
const FLASH = `M${SEPHIROTH.map((s) => `${s.x} ${s.y}`).join('L')}`;
export const glowOf = (f: Fig, n: number): Glow => (f.lit?.includes(n) ? 'lit' : f.tint?.includes(n) ? 'tint' : f.base ?? 'dark');
const fillOf = (g: Glow, n: number) => `url(#tl-${g === 'lit' || g === 'tint' ? g + n : g})`;

export interface TreeOpts extends Fig {
  /** What it is, for a reader that cannot see it; and whether each lamp can be pressed. */
  label?: string; press?: boolean | 'socket';
  /** Lamps not yet put in: an empty place is shown. */
  empty?: number[];
}
/** The whole Tree. Its lamps are groups with `data-n`, and its beams have `data-p`, so that a lesson can light them. */
export function treeSvg(o: TreeOpts): string {
  const on = (n: number) => glowOf(o, n) === 'lit', names = o.names === 'all' ? SEPHIROTH.map((s) => s.n) : o.names ?? [];
  const beams = PATHS.map((p, i) => { const a = at(p.from), b = at(p.to), xy = `x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}"`, bright = !!o.paths && on(p.from) && on(p.to);
    return `<g class="tl-beam${bright ? ' lit' : o.paths ? ' on' : ''}" data-p="${i}" style="--i:${i}"><line class="b0" ${xy}/><line class="b1" ${xy} stroke="url(#tl-p${i})"/><line class="b2" ${xy}/></g>`; }).join('');
  const lamps = SEPHIROTH.map((s) => { const g = glowOf(o, s.n), gone = o.empty?.includes(s.n), n = s.n;
    return `<g class="tl-lamp ${gone ? 'gone' : g}${o.hot?.includes(n) ? ' hot' : ''}" data-n="${n}" style="--c:${hueOf(n)};--i:${n}"${o.press ? ` role="button" tabindex="0" aria-label="${gone ? `Empty place ${n}` : names.includes(n) ? sphere(n).name : `Lamp ${n} from the top`}"` : ''}>
      <circle class="l-glow" cx="${s.x}" cy="${s.y}" r="52" fill="url(#tl-glow${n})"/><circle class="l-ring" cx="${s.x}" cy="${s.y}" r="27"/><circle class="l-ball" cx="${s.x}" cy="${s.y}" r="20" fill="${fillOf(g, n)}"/><ellipse class="l-shine" cx="${s.x - 6}" cy="${s.y - 9}" rx="6.5" ry="3.6" transform="rotate(-32 ${s.x - 6} ${s.y - 9})"/>${o.nums ? `<text class="l-num" x="${s.x}" y="${s.y + 5.5}">${n}</text>` : ''}<text class="l-name" x="${s.x}" y="${s.y + 36}">${names.includes(n) && !gone ? s.name : ''}</text>${o.press ? `<circle class="l-hit" cx="${s.x}" cy="${s.y}" r="34"/>` : ''}</g>`; }).join('');
  return `<svg class="tl" viewBox="0 0 ${FRAME.w} ${FRAME.h}" ${o.press ? 'role="group"' : o.label ? 'role="img"' : 'aria-hidden="true"'}${o.label ? ` aria-label="${o.label}"` : ''}>${beams}${o.flash ? `<path class="tl-flash f0" d="${FLASH}"/><path class="tl-flash" pathLength="1" d="${FLASH}"/>` : ''}${lamps}</svg>`;
}
/** A small Tree, for a lesson or a unit: beams as hairlines and lamps as plain discs. */
export function treeSmall(f: Fig, show = true): string {
  const line = PATHS.map((p) => { const a = at(p.from), b = at(p.to); return `<line${f.paths && glowOf(f, p.from) === 'lit' && glowOf(f, p.to) === 'lit' ? ' class="on"' : ''} x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}"/>`; }).join('');
  return `<svg class="tsm" viewBox="16 0 268 520" aria-hidden="true">${line}${f.flash ? `<path d="${FLASH}"/>` : ''}${SEPHIROTH.map((s) => { const g = show ? glowOf(f, s.n) : 'dark', lit = g === 'lit'; return `${lit ? `<circle class="g" cx="${s.x}" cy="${s.y}" r="56" fill="url(#tl-glow${s.n})"/>` : ''}<circle class="${lit ? 'l' : 'd'}" cx="${s.x}" cy="${s.y}" r="${lit ? 27 : 20}" fill="${fillOf(g, s.n)}"/>`; }).join('')}</svg>`;
}
/** One lamp by itself, lit. */
export const lampSvg = (n: number, glow: Glow = 'lit') => `<svg class="lmp" viewBox="3 3 42 42" aria-hidden="true"><circle cx="24" cy="24" r="20" fill="${fillOf(glow, n)}" stroke="rgb(${mix(HUES[n - 1], WHITE, .4)})" stroke-width="1.4"/>${glow === 'lit' ? '<ellipse cx="17.5" cy="14.5" rx="8" ry="5" fill="url(#tl-shine)" transform="rotate(-32 17.5 14.5)"/>' : ''}</svg>`;
