// The Tree of Life drawn as ten lamps joined by beams of light. Each sphere has its traditional colour (the Queen scale of the
// Golden Dawn), brightened where that is too dark to glow. A drawing is one <svg>; the shades it uses are kept once in the page.
import { PATHS, SEPHIROTH } from '../cards';
import { sigilPath } from '../deck/sigils';
import { FACTS, PILLARS, PILLAR_IDS, WORLDS, WORLD_IDS, type PillarId, type WorldId } from './facts';
import { LETTERS, OF_NAME, letterClips, pathHue, seatSvg, stackSvg } from './letters';
import { SHAPES } from './shapes';
import { sphere, type Fig, type Glow } from './course';

type C = [number, number, number];
/** The colour of each sphere, from the crown down. Binah's black is shown as a deep violet. */
const HUES: C[] = [[236, 242, 255], [168, 184, 214], [124, 96, 190], [46, 112, 255], [244, 48, 66], [255, 222, 92], [34, 204, 120], [255, 138, 44], [166, 104, 250], [158, 186, 98]];
const NIGHT: C = [6, 8, 26], WHITE: C = [255, 255, 255];
const mix = (a: C, b: C, k: number) => a.map((v, i) => Math.round(v + (b[i] - v) * k)) as C;
/** A sphere's colour as `r,g,b`, for a style. */
export const hueOf = (n: number) => HUES[n - 1].join(',');
/** The colour of the panels round a sphere’s lamp. Tiphareth’s yellow would turn a dark panel to gold, so its lamp glows on violet instead. */
export const groundOf = (n: number) => (n === 6 ? '150,142,255' : hueOf(n));
const at = (n: number) => SEPHIROTH[n - 1];
export const FRAME = { w: 300, h: 530 };

const stops = (list: [number, C, number?][]) => list.map(([o, c, a]) => `<stop offset="${o}" stop-color="rgb(${c})"${a != null ? ` stop-opacity="${a}"` : ''}/>`).join('');
/** The shades of the lamps and beams, put into the page once. */
export function shades(): string {
  const lamps = HUES.map((c, i) => { const n = i + 1, ball = (id: string, s: string) => `<radialGradient id="tl-${id}${n}" cx=".36" cy=".28" r=".84">${s}</radialGradient>`;
    return ball('lit', stops([[0, mix(c, WHITE, .74)], [.34, c], [1, mix(c, NIGHT, .62)]])) + ball('tint', stops([[0, mix(c, NIGHT, .42)], [1, mix(c, NIGHT, .84)]])) + `<radialGradient id="tl-glow${n}">${stops([[0, c, .72], [.45, c, .25], [1, c, 0]])}</radialGradient>`; }).join('');
  const beams = PATHS.map((p, i) => { const a = at(p.from), b = at(p.to); return `<linearGradient id="tl-p${i}" gradientUnits="userSpaceOnUse" x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}">${stops([[0, HUES[p.from - 1]], [1, HUES[p.to - 1]]])}</linearGradient>`; }).join('');
  return `<svg class="tl-shades" aria-hidden="true" width="0" height="0"><defs>${PILLAR_IDS.map(colShade).join('')}${ENDS}<radialGradient id="tl-halo"><stop offset="0" stop-color="#c9ccff" stop-opacity=".5"/><stop offset=".5" stop-color="#8f8bff" stop-opacity=".24"/><stop offset="1" stop-color="#6d66f2" stop-opacity="0"/></radialGradient><radialGradient id="tl-shine"><stop offset="0" stop-color="#fff" stop-opacity=".85"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>${lamps}${beams}${letterClips}<radialGradient id="tl-glass" cx=".36" cy=".28" r=".84"><stop offset="0" stop-color="#4a5488"/><stop offset="1" stop-color="#10142f"/></radialGradient><radialGradient id="tl-dark" cx=".36" cy=".28" r=".84"><stop offset="0" stop-color="#1b2048"/><stop offset="1" stop-color="#0a0c22"/></radialGradient></defs></svg>`;
}
/** Signs drawn for this course: the Sun with a plain dot, the wheel of the zodiac, and the first motion as a turning line. */
const wheel = (n: number) => `M50 6 a44 44 0 1 0 .01 0 Z M50 27 a23 23 0 1 0 .01 0 Z ${Array.from({ length: n }, (_, i) => { const a = ((i + .5) * 2 * Math.PI) / n, p = (d: number) => `${(50 + d * Math.sin(a)).toFixed(1)} ${(50 - d * Math.cos(a)).toFixed(1)}`; return `M${p(23)} L${p(44)}`; }).join(' ')}`;
const OWN: Record<string, string> = {
  sun: 'M50 14 a36 36 0 1 0 .01 0 Z M50 47.5 a2.5 2.5 0 1 0 .01 0 Z',
  zodiac: wheel(12), 'zodiac-small': wheel(6),
  motion: 'M51 50 a9 9 0 0 1 18 0 a19 19 0 0 1 -38 0 a29 29 0 0 1 58 0 a39 39 0 0 1 -78 0',
};
const signOf = (sign: string) => OWN[sign] ?? sigilPath(sign)!;
const EARTH = 'M50 8 a42 42 0 1 0 .01 0 Z M8 50 H92 M50 8 V92';
/** The sign of what a sphere holds: its planet, or the Earth. */
const signPath = (n: number) => (FACTS[n].sign === 'elements' ? EARTH : signOf(FACTS[n].sign === 'zodiac' ? 'zodiac-small' : FACTS[n].sign));
const markAt = (n: number, x: number, y: number, w: number) => `<path class="l-mark" d="${signPath(n)}" transform="translate(${x - w / 2} ${y - w / 2}) scale(${w / 100})"/>`;
const ELEMENTS: [string, string][] = [['Fire', '255,104,76'], ['Water', '70,150,255'], ['Air', '255,222,110'], ['Earth', '96,206,120']];
/** A planet's sign, small, or the four elements together. */
export function signSvg(sign: string): string {
  if (sign === 'elements') return `<svg class="sgn" viewBox="0 0 216 216" aria-hidden="true">${ELEMENTS.map(([e, c], i) => `<path d="${sigilPath(e)}" stroke="rgb(${c})" transform="translate(${(i % 2) * 112 + 2} ${Math.floor(i / 2) * 112 + 2})"/>`).join('')}</svg>`;
  return `<svg class="sgn" viewBox="0 0 100 100" aria-hidden="true"><path d="${signOf(sign)}"/></svg>`;
}
/** A lamp with wings of light, for an archangel. */
export function wingsSvg(n: number): string {
  const side = [0, 1, 2, 3, 4].map((i) => `<path style="--i:${i}" d="M${126 + i * 1.5} ${78 + i * 7}C${150 + i * 2} ${40 + i * 13} ${190 - i * 8} ${26 + i * 17} ${228 - i * 17} ${20 + i * 23}C${214 - i * 14} ${58 + i * 17} ${176 - i * 7} ${84 + i * 10} ${126 + i * 1.5} ${88 + i * 7}Z"/>`).join('');
  return `<svg class="wng" viewBox="0 0 200 150" aria-hidden="true"><g transform="translate(0 8) scale(.833)"><g>${side}</g><g transform="translate(240 0) scale(-1 1)">${side}</g></g><circle cx="100" cy="84" r="46" fill="url(#tl-glow${n})"/><circle cx="100" cy="84" r="24" fill="url(#tl-lit${n})"/><ellipse cx="92" cy="73" rx="9" ry="5.5" fill="url(#tl-shine)" transform="rotate(-32 92 73)"/></svg>`;
}
/** Daath, the hidden sphere: an empty ring where the flash crosses the gap. It is never a lamp, and cannot be pressed. */
export const GAP = { x: 150, y: 146 };
const gapSvg = (bright: boolean) => `<g class="tl-gap${bright ? ' bright' : ''}"><circle cx="${GAP.x}" cy="${GAP.y}" r="15"/>${bright ? `<text class="l-name" x="${GAP.x}" y="${GAP.y + 31}">Daath</text>` : ''}</g>`;
/** The pillars, as soft columns of light behind the lamps: deep violet for the black one, pale silver for the white, and clear blue between. */
const COLS: Record<PillarId, C> = { severity: [122, 78, 236], middle: [110, 186, 255], mercy: [218, 226, 248] };
const colShade = (id: PillarId) => `<linearGradient id="tl-col-${id}">${stops([[0, COLS[id], 0], [.14, COLS[id], .1], [.17, COLS[id], .3], [.21, COLS[id], .14], [.5, COLS[id], .36], [.79, COLS[id], .14], [.83, COLS[id], .3], [.86, COLS[id], .1], [1, COLS[id], 0]])}</linearGradient>`;
const ENDS = `<linearGradient id="tl-fade" x2="0" y2="1">${stops([[0, WHITE, 0], [.12, WHITE, 1], [.88, WHITE, 1], [1, WHITE, 0]])}</linearGradient><mask id="tl-ends" maskContentUnits="objectBoundingBox"><rect width="1" height="1" fill="url(#tl-fade)"/></mask><filter id="tl-soft" filterUnits="userSpaceOnUse" x="-140" y="-90" width="580" height="710"><feGaussianBlur stdDeviation="17"/></filter><linearGradient id="tl-side" gradientUnits="userSpaceOnUse" x1="-56" x2="356" y1="0" y2="0">${stops(Array.from({ length: 21 }, (_, i): [number, C, number] => [i / 20, WHITE, Number((.92 * Math.sin((Math.PI * i) / 20) ** 1.5).toFixed(3))]))}</linearGradient><mask id="tl-sides" maskUnits="userSpaceOnUse" x="-160" y="-90" width="620" height="710"><rect x="-160" y="-90" width="620" height="710" fill="url(#tl-side)"/></mask>`;
const colSvg = (id: PillarId, cls = '') => `<rect class="tl-col${cls}" data-col="${id}" x="${PILLARS[id].x - 43}" y="-14" width="86" height="548" fill="url(#tl-col-${id})" mask="url(#tl-ends)"/>`;
const colsOf = (f: Fig) => bandsOf(f) + PILLAR_IDS.filter((k) => f.pillars?.includes(k)).map((k) => colSvg(k, f.worlds?.length ? ' back' : f.strong?.includes(k) ? ' strong' : '')).join('');
/** The worlds, as bands of light in the colours of their elements. Chokmah and Binah stand level but belong to different worlds, so the second row is parted between them. */
const BANDS: Record<WorldId, { c: C; d: string; at: [number, number] }> = {
  atziluth: { c: [255, 58, 84], d: 'M-90 -30H390V134H176L150 74H-90Z', at: [300, 34] }, briah: { c: [34, 92, 255], d: 'M-90 78H128L146 132H-90Z', at: [2, 60] },
  yetzirah: { c: [104, 200, 255], d: 'M-90 168H390V434H-90Z', at: [304, 268] }, assiah: { c: [40, 206, 116], d: 'M-90 466H390V536H-90Z', at: [300, 478] },
};
export const worldHue = (id: WorldId) => BANDS[id].c.join(',');
const bandsOf = (f: Fig) => { const on = WORLD_IDS.filter((k) => f.worlds?.includes(k)); if (!on.length) return '';
  return `<g mask="url(#tl-sides)"><g filter="url(#tl-soft)">${on.map((k) => `<path class="tl-band${f.vivid ? ' strong' : ''}" data-band="${k}" style="--w:${worldHue(k)}" d="${BANDS[k].d}"/>`).join('')}</g></g>${f.letters ? on.map((k) => `<path class="tl-he" d="${SHAPES[OF_NAME[k]].d}" style="--w:${worldHue(k)}" transform="translate(${BANDS[k].at.join(' ')}) scale(.36) translate(-50 -50)"/>`).join('') : ''}`; };
/** The element of a world by itself, small, in its colour. */
export const worldSvg = (id: WorldId) => `<svg class="sgn wld" viewBox="0 0 100 100" aria-hidden="true" style="color:rgb(${worldHue(id)})"><path d="${sigilPath(WORLDS[id].element)}"/></svg>`;
/** One pillar by itself, small, to stand beside its name. */
export const pillarSvg = (id: PillarId) => `<svg class="plr" viewBox="0 0 14 26" aria-hidden="true"><rect x="3.500" y="4" width="7" height="18" fill="rgb(${COLS[id]})"/><path d="M1.500 2.500H12.500M1.500 23.500H12.500" stroke="rgb(${mix(COLS[id], WHITE, .35)})"/></svg>`;
const FLASH = `M${SEPHIROTH.map((s) => `${s.x} ${s.y}`).join('L')}`;
export const glowOf = (f: Fig, n: number): Glow => (f.lit?.includes(n) ? 'lit' : f.tint?.includes(n) ? 'tint' : f.base ?? 'dark');
const fillOf = (g: Glow, n: number) => `url(#tl-${g === 'lit' || g === 'tint' ? g + n : g})`;

/** One small light, which climbs the flash the other way: from the ground to the crown, lamp by lamp. */
const CLIMBER = `<g class="tl-climb" style="offset-path:path('M${[...SEPHIROTH].reverse().map((s) => `${s.x} ${s.y}`).join('L')}')"><circle class="c0" r="9"/><circle r="3"/></g>`;
const HALO = '<ellipse class="tl-halo" cx="150" cy="256" rx="205" ry="300" fill="url(#tl-halo)"/>';
export interface TreeOpts extends Fig {
  /** What it is, for a reader that cannot see it; and whether each lamp can be pressed. */
  label?: string; press?: boolean | 'socket';
  /** Lamps not yet put in: an empty place is shown. */
  empty?: number[];
  /** Only this part of the Tree, from its top edge to its bottom one; and anything to draw over the paths. */
  part?: [number, number]; over?: string;
}
/** The whole Tree. Its lamps are groups with `data-n`, and its beams have `data-p`, so that a lesson can light them. */
export function treeSvg(o: TreeOpts): string {
  const on = (n: number) => glowOf(o, n) === 'lit', names = o.names === 'all' ? SEPHIROTH.map((s) => s.n) : o.names ?? [];
  const beams = PATHS.map((p, i) => { const a = at(p.from), b = at(p.to), own = o.glow && (!o.beams || o.beams.some(([x, y]) => x === p.from && y === p.to)), xy = `x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}"`, bright = !!o.paths && on(p.from) && on(p.to) && (!o.beams || o.beams.some(([x, y]) => x === p.from && y === p.to));
    return `<g class="tl-beam${o.walked?.some((k) => LETTERS[k].n === i) ? ' walked' : ''}${o.mine?.some((k) => LETTERS[k].n === i) ? ' mine' : ''}${own ? ' own' : ''}${bright ? ' lit' : o.paths ? ' on' : ''}" data-p="${i}" style="--i:${i}${own ? `;--w:${pathHue(i)}` : ''}">${own ? `<line class="b9" ${xy}/>` : ''}<line class="b0" ${xy}/><line class="b1" ${xy} stroke="url(#tl-p${i})"/><line class="b2" ${xy}/></g>`; }).join('');
  const lamps = SEPHIROTH.map((s) => { const g = glowOf(o, s.n), gone = o.empty?.includes(s.n), n = s.n;
    return `<g class="tl-lamp ${gone ? 'gone' : g}${o.hot?.includes(n) ? ' hot' : ''}" data-n="${n}" style="--c:${hueOf(n)};--i:${n}"${o.press ? ` role="button" tabindex="0" aria-label="${gone ? `Empty place ${n}` : names.includes(n) ? sphere(n).name : `Lamp ${n} from the top`}"` : ''}>
      <circle class="l-glow" cx="${s.x}" cy="${s.y}" r="52" fill="url(#tl-glow${n})"/><circle class="l-ring" cx="${s.x}" cy="${s.y}" r="27"/><circle class="l-ball" cx="${s.x}" cy="${s.y}" r="20" fill="${fillOf(g, n)}"/><ellipse class="l-shine" cx="${s.x - 6}" cy="${s.y - 9}" rx="6.5" ry="3.6" transform="rotate(-32 ${s.x - 6} ${s.y - 9})"/>${o.marks?.includes(n) && !gone ? markAt(n, s.x, s.y, 21) : ''}${o.nums ? `<text class="l-num" x="${s.x}" y="${s.y + 5.5}">${n}</text>` : ''}<text class="l-name" x="${s.x}" y="${s.y + 36}">${names.includes(n) && !gone ? s.name : ''}</text>${o.press ? `<circle class="l-hit" cx="${s.x}" cy="${s.y}" r="34"/>` : ''}</g>`; }).join('');
  return `<svg class="tl${o.shine ? ' shine' : ''}" viewBox="0 ${o.part?.[0] ?? 0} ${FRAME.w} ${o.part ? o.part[1] - o.part[0] : FRAME.h}" ${o.press ? 'role="group"' : o.label ? 'role="img"' : 'aria-hidden="true"'}${o.label ? ` aria-label="${o.label}"` : ''}>${o.halo ? HALO : ''}${colsOf(o)}${beams}${o.flash ? `<path class="tl-flash f0" d="${FLASH}"/><path class="tl-flash" pathLength="1" d="${FLASH}"/>` : ''}${o.gap ? gapSvg(o.gap === 'bright') : ''}${o.runes?.map((k) => seatSvg(k, `${o.rings?.includes(k) ? ' ringed' : ''}${o.bright?.includes(k) ? ' bright' : ''}${o.mine?.includes(k) ? ' mine' : ''}`)).join('') ?? ''}${o.climb ? CLIMBER : ''}${lamps}${o.over ?? ''}</svg>`;
}
/** A small Tree, for a lesson or a unit: beams as hairlines and lamps as plain discs. */
export function treeSmall(f: Fig, show = true): string {
  if (f.stack) return `<svg class="tsm" viewBox="16 0 268 520" aria-hidden="true">${PATHS.map((p) => `<line class="dim" x1="${at(p.from).x}" y1="${at(p.from).y}" x2="${at(p.to).x}" y2="${at(p.to).y}"/>`).join('')}${stackSvg(f.stack)}</svg>`;
  const line = PATHS.map((p, i) => { const a = at(p.from), b = at(p.to), mine = !f.beams || !f.glow || f.beams.some(([x, y]) => x === p.from && y === p.to); return `<line${mine && f.paths && glowOf(f, p.from) === 'lit' && glowOf(f, p.to) === 'lit' ? ' class="on"' : ''}${f.glow && mine ? ` style="stroke:rgb(${pathHue(i)});stroke-width:7"` : ''} x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}"/>`; }).join('');
  return `<svg class="tsm" viewBox="16 0 268 520" aria-hidden="true">${f.halo ? HALO : ''}${colsOf(f)}${line}${f.flash ? `<path d="${FLASH}"/>` : ''}${f.gap ? `<circle class="gp" cx="${GAP.x}" cy="${GAP.y}" r="19"/>` : ''}${SEPHIROTH.map((s) => { const g = show ? glowOf(f, s.n) : 'dark', lit = g === 'lit'; return `${lit ? `<circle class="g" cx="${s.x}" cy="${s.y}" r="56" fill="url(#tl-glow${s.n})"/>` : ''}<circle class="${lit ? 'l' : 'd'}" cx="${s.x}" cy="${s.y}" r="${lit ? 27 : 20}" fill="${fillOf(g, s.n)}"/>`; }).join('')}</svg>`;
}
/** One lamp by itself, lit. */
export const lampSvg = (n: number, glow: Glow = 'lit') => `<svg class="lmp" viewBox="3 3 42 42" aria-hidden="true"><circle cx="24" cy="24" r="20" fill="${fillOf(glow, n)}" stroke="rgb(${mix(HUES[n - 1], WHITE, .4)})" stroke-width="1.4"/>${glow === 'lit' ? '<ellipse cx="17.5" cy="14.5" rx="8" ry="5" fill="url(#tl-shine)" transform="rotate(-32 17.5 14.5)"/>' : ''}</svg>`;
