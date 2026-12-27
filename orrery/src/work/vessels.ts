// The Work drawn in glass: the wheel of four great vessels round a ring for seven metals and a place for the Stone, and each
// element in a flask of its own. The shades and the shapes that cut the glass are kept once in the page.
import { sigilPath } from '../deck/sigils';
import { orbSvg } from '../wheel/orbs';
import { ELS, MADE, METAL, METALS, PRINCIPLES, PRINS, QUALITIES, QUALS, RING, STAGE, STAGES, OP, WEEK, acrossFrom, nameOf, type Any, type El, type Metal, type Op, type Prin, type Stage, type Qual, type Sub } from './facts';

/** Each vessel is empty and dark, clear and empty, filled but dim, or full of light. */
export type Glow = 'dark' | 'glass' | 'tint' | 'lit';
export interface Fig {
  /** How every vessel looks, and those that look otherwise. */
  base?: Glow; lit?: El[]; tint?: El[];
  names?: El[] | 'all'; signs?: El[] | 'all';
  /** A ring round these, or round the place for the Stone. */
  hot?: (El | 'stone' | 'metals')[];
  /** The light of the fifth element at the centre. */
  spirit?: boolean;
  /** The soft light of these qualities at the edges, brighter once all is learned, and their names beside it. */
  quals?: Qual[]; bright?: boolean; words?: boolean;
  /** The three principles as soft lights in the middle: these are lit, and the others only faint. Drawn together once all is learned. */
  prins?: Prin[]; one?: boolean;
  /** The metals set in their places round the middle, and whether all of them gleam. */
  metals?: Metal[]; gleam?: boolean;
  /** The stone in the middle, in the colour it has reached, and whether it glows. */
  stone?: Stage | 'raw'; glows?: boolean; /** How far the stone's light has spread over the vessels, from 1 to 7. */ spread?: number; /** How clear the stone has grown, from 1 to 7. */ clear?: number;
}
/** The colour of each element as `r,g,b`, for a style. */
export const HUE: Record<Sub, string> = { sulphur: '255,104,92', mercury: '178,202,244', salt: '236,244,248', fire: '255,96,72', air: '178,210,255', water: '58,138,255', earth: '142,186,92', spirit: '232,240,255' };
/** The light of each quality: coral, ice, clear mist and pale sand. */
export const QHUE: Record<Qual, string> = { hot: '255,120,98', cold: '104,184,255', wet: '176,236,244', dry: '226,206,192' };
const n = (v: number) => (Math.round(v * 10) / 10).toString();
/** Which corner of the wheel each stands in. Neighbours share a quality: hot above, wet to the right, cold below, dry to the left. */
const SIDE: Record<El, [number, number]> = { fire: [-1, -1], air: [1, -1], water: [1, 1], earth: [-1, 1] };
const C = 200, R = 188, r = 92, GAP = 7, ROUND = 20;
/** The outline of a vessel: a quarter of a ring, with every corner rounded. `by` draws it that much smaller. */
function chamber(e: El, by = 0): string {
  const [sx, sy] = SIDE[e], out = R - by, inn = r + by, g = GAP + by, c = Math.max(4, ROUND - by), sweep = sx * sy > 0 ? 1 : 0;
  const p = (x: number, y: number) => `${n(C + sx * x)} ${n(C + sy * y)}`, on = (rad: number, a: number) => p(rad * Math.cos(a), rad * Math.sin(a));
  const ao = Math.asin(g / out), ai = Math.asin(g / inn), xo = out * Math.cos(ao), xi = inn * Math.cos(ai), co = c / out, ci = c / inn;
  return `M${p(xi + c, g)}L${p(xo - c, g)}Q${p(xo, g)} ${on(out, ao + co)}A${n(out)} ${n(out)} 0 0 ${sweep} ${on(out, Math.PI / 2 - ao - co)}Q${p(g, xo)} ${p(g, xo - c)}L${p(g, xi + c)}Q${p(g, xi)} ${on(inn, Math.PI / 2 - ai - ci)}A${n(inn)} ${n(inn)} 0 0 ${1 - sweep} ${on(inn, ai + ci)}Q${p(xi, g)} ${p(xi + c, g)}Z`;
}
/** A gleam along the curve of the glass, on the side the light comes from. */
function gleam(e: El): string {
  const [sx, sy] = SIDE[e], top = sy < 0, rad = top ? R - 11 : r + 12, a = (d: number) => (d * Math.PI) / 180, on = (d: number) => `${n(C + sx * rad * Math.cos(a(d)))} ${n(C + sy * rad * Math.sin(a(d)))}`;
  const [from, to] = top ? (sx < 0 ? [24, 66] : [48, 80]) : (sx < 0 ? [50, 78] : [22, 50]);
  return `M${on(from)}A${n(rad)} ${n(rad)} 0 0 ${sx * sy > 0 ? 1 : 0} ${on(to)}`;
}
const middle = (e: El, d = 141): [number, number] => [C + SIDE[e][0] * d * Math.SQRT1_2, C + SIDE[e][1] * d * Math.SQRT1_2];

// ---------- what is in the glass: each painted in a square of 100, and cut to its vessel ----------
const FLAME = 'M-8 112V66C2 60 1 46 9 35C11 48 18 51 20 61C28 50 25 33 37 17C38 34 49 40 49 55C57 46 58 32 68 23C68 39 79 46 78 62C86 55 88 47 95 39C96 52 108 60 108 68V112Z';
const wave = (y: number, h: number) => `M-30 112V${y}${Array.from({ length: 6 }, (_, i) => `q7 ${i % 2 ? h : -h} 14 0t14 0`).join('')}V112Z`;
const PAINT = {
  fire: `<rect x="-2" y="-2" width="104" height="104" fill="url(#wk-fire)"/><g class="mv a"><path d="${FLAME}" fill="url(#wk-fire1)"/></g><g class="mv b"><path d="${FLAME}" fill="url(#wk-fire2)" transform="translate(9 22) scale(.92 .9)"/></g><g class="mv c"><path d="${FLAME}" fill="url(#wk-fire3)" transform="translate(-4 50) scale(1.02 .66)"/></g><ellipse cx="42" cy="104" rx="62" ry="40" fill="url(#wk-ember)"/><g fill="#ffd3c4"><circle cx="28" cy="16" r=".9"/><circle cx="56" cy="11" r="1.1"/><circle cx="80" cy="19" r=".8"/><circle cx="13" cy="24" r=".7"/></g>`,
  air: `<rect x="-2" y="-2" width="104" height="104" fill="url(#wk-air)"/><g class="mv a" fill="#fff"><g opacity=".34"><ellipse cx="22" cy="80" rx="30" ry="11"/><ellipse cx="42" cy="72" rx="18" ry="11"/><ellipse cx="78" cy="88" rx="32" ry="12"/></g><g opacity=".22"><ellipse cx="82" cy="24" rx="22" ry="7"/><ellipse cx="70" cy="19" rx="12" ry="7"/></g></g><g class="mv b" fill="none" stroke="#fff" stroke-linecap="round" stroke-width="2.6"><path d="M4 40C24 28 42 48 62 38C76 31 76 17 66 17C58 17 57 27 65 28" opacity=".95"/><path d="M14 55C36 46 54 62 76 53C90 47 91 35 82 34" opacity=".8" stroke-width="2.1"/><path d="M2 26C14 20 26 28 38 23" opacity=".6" stroke-width="1.7"/><path d="M30 68C44 64 56 71 68 67" opacity=".5" stroke-width="1.7"/></g>`,
  water: `<rect x="-2" y="-2" width="104" height="104" fill="url(#wk-sky)"/><path d="M20 -2L52 -2L30 60L-6 60Z" fill="#fff" opacity=".07"/><g class="mv a"><path d="${wave(25, 5)}" fill="#7fc2ff" opacity=".6"/></g><g class="mv b"><path d="${wave(32, 6)}" fill="url(#wk-sea)"/></g><g class="mv c"><path d="${wave(54, 5)}" fill="url(#wk-deep)"/></g><g class="mv a"><path d="${wave(74, 5)}" fill="url(#wk-floor)"/></g><g fill="none" stroke="#e8f5ff" stroke-width=".9" opacity=".85"><circle cx="30" cy="66" r="2.6"/><circle cx="37" cy="75" r="1.6"/><circle cx="58" cy="66" r="2"/><circle cx="50" cy="73" r="1.4"/></g>`,
  earth: `<rect x="-2" y="-2" width="104" height="104" fill="url(#wk-dusk)"/><ellipse cx="60" cy="34" rx="60" ry="22" fill="url(#wk-haze)"/><path d="M-4 40C14 22 30 26 46 36C62 24 84 20 106 36V112H-4Z" fill="url(#wk-far)"/><path d="M-4 48C20 34 40 42 58 48C76 40 92 40 106 48V112H-4Z" fill="url(#wk-turf)"/><path d="M-4 63C18 56 42 66 62 60C80 55 94 60 106 63V112H-4Z" fill="url(#wk-clay)"/><path d="M-4 77C22 71 40 80 64 75C84 71 96 76 106 78V112H-4Z" fill="url(#wk-loam)"/><path d="M-4 91C24 86 48 94 72 89C88 86 98 90 106 91V112H-4Z" fill="#38231f"/><g fill="#a77a66"><ellipse cx="22" cy="70" rx="4" ry="2.4"/><ellipse cx="72" cy="68" rx="3" ry="2"/><ellipse cx="48" cy="85" rx="4.4" ry="2.4"/></g><path d="M80 84l3.400-6 3.400 6-3.400 7z" fill="#7df0c0"/><path d="M12 85l2.600-4.600 2.600 4.600-2.600 5.400z" fill="#7df0c0" opacity=".8"/>`,
} as Record<El | Prin, string>;
// the three principles: a red light that burns from inside, quicksilver under its own vapour, and clean white crystals
const crystal = (x: number, y: number, w: number, h: number, lean: number) => `<g transform="translate(${x} ${y}) rotate(${lean})"><path d="M${-w} 0V${-h}L0 ${-h - w * .9}V${w * .5}Z" fill="url(#wk-cry1)"/><path d="M${w} 0V${-h}L0 ${-h - w * .9}V${w * .5}Z" fill="url(#wk-cry2)"/><path d="M${-w} ${-h}L0 ${-h - w * .9}L${w} ${-h}L0 ${-h + w * .55}Z" fill="#fff" opacity=".8"/><path d="M0 ${-h + w * .55}V${w * .5}" stroke="#fff" stroke-opacity=".75" stroke-width=".7"/></g>`;
const drop = (x: number, y: number, rad: number) => `<circle cx="${x}" cy="${y}" r="${rad}" fill="url(#wk-hg1)"/><ellipse cx="${x - rad * .3}" cy="${y - rad * .42}" rx="${rad * .3}" ry="${rad * .18}" fill="#fff"/>`;
Object.assign(PAINT, {
  sulphur: `<rect x="-2" y="-2" width="104" height="104" fill="url(#wk-su0)"/><g class="mv a"><path d="${wave(30, 4)}" fill="url(#wk-su1)" opacity=".75"/></g><g class="mv b"><path d="${wave(41, 5)}" fill="url(#wk-su2)"/></g><circle cx="50" cy="64" r="40" fill="url(#wk-su3)"/><g class="mv c"><path d="${wave(76, 4)}" fill="#c01d3c" opacity=".42"/></g><g fill="#ffdcd2"><circle cx="34" cy="22" r="1"/><circle cx="62" cy="15" r="1.2"/><circle cx="48" cy="28" r=".8"/><circle cx="71" cy="26" r=".8"/></g>`,
  mercury: `<rect x="-2" y="-2" width="104" height="104" fill="url(#wk-hg0)"/><g class="mv a" fill="none" stroke="#fff" stroke-linecap="round"><path d="M34 52C22 42 46 36 36 24C31 17 40 10 45 6" stroke-width="3" opacity=".42"/><path d="M58 50C48 40 70 34 60 22C56 16 62 11 64 7" stroke-width="2.200" opacity=".32"/></g><g class="mv b"><path d="${wave(58, 3)}" fill="url(#wk-hg2)"/></g><g class="mv c"><path d="${wave(76, 3)}" fill="#fff" opacity=".2"/></g><path d="M8 65Q30 60 52 65T94 64" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".85"/>${drop(27, 51, 6)}${drop(70, 47, 4.4)}${drop(51, 39, 2.8)}`,
  salt: `<rect x="-2" y="-2" width="104" height="104" fill="url(#wk-na0)"/><ellipse cx="50" cy="62" rx="52" ry="30" fill="url(#wk-haze2)"/>${crystal(33, 84, 8, 26, -16)}${crystal(69, 84, 8, 22, 17)}${crystal(51, 86, 11, 40, 2)}${crystal(20, 92, 6, 14, -24)}${crystal(82, 92, 6, 12, 24)}<path d="M-4 88C14 80 30 87 46 84C64 80 84 84 106 88V112H-4Z" fill="url(#wk-na1)"/><g fill="#fff"><circle cx="24" cy="89" r="1.1"/><circle cx="44" cy="92" r="1.3"/><circle cx="63" cy="89" r="1"/><circle cx="78" cy="94" r="1.2"/></g>`,
});
const TRI: Record<El, string> = { fire: 'M50 14L90 84H10Z', water: 'M50 86L90 16H10Z', air: 'M50 14L90 84H10ZM25 58H75', earth: 'M50 86L90 16H10ZM25 42H75' };
/** An element's sign: a triangle up or down, plain or crossed. */
export const signSvg = (e: El, cls = '') => `<svg class="wsg ${cls}" viewBox="0 0 100 100" aria-hidden="true"><path d="${TRI[e]}"/></svg>`;
/** The four triangles laid together, and the five-pointed star with Spirit at its head. */
export const hexSvg = () => `<svg class="wsg six" viewBox="0 0 100 100" aria-hidden="true"><path d="M50 6L88 72H12Z" style="--c:${HUE.fire}"/><path d="M50 94L88 28H12Z" style="--c:${HUE.water}"/></svg>`;
const POINTS: Any[] = ['spirit', 'water', 'fire', 'earth', 'air'];
export function starSvg(): string {
  const at = (i: number, d: number): [number, number] => { const a = (-90 + i * 72) * (Math.PI / 180); return [150 + d * Math.cos(a), 150 + d * Math.sin(a)]; }, p = [0, 2, 4, 1, 3].map((i) => at(i, 104).map(n).join(' ')).join('L');
  return `<svg class="wstar" viewBox="0 0 300 300" role="img" aria-label="A five-pointed star, with Spirit at the top and an element at each of the other points"><circle cx="150" cy="150" r="128" fill="url(#wk-soft)"/><path d="M${p}Z"/>${POINTS.map((e, i) => { const [x, y] = at(i, 104), [tx, ty] = at(i, 141); return `<circle cx="${n(x)}" cy="${n(y)}" r="${e === 'spirit' ? 17 : 13}" fill="url(#wk-dot-${e})" style="--c:${HUE[e]}"/><text x="${n(tx)}" y="${n(ty + 5)}">${nameOf(e)}</text>`; }).join('')}</svg>`;
}

const FLASK = 'M39 9V33A40 40 0 1 0 61 33V9';
/** One element in a flask of its own. */
export function flaskSvg(e: Sub, g: Glow = 'lit'): string {
  const inside = g === 'dark' || g === 'glass' ? '' : e === 'spirit' ? '<g clip-path="url(#wk-flask)"><circle cx="50" cy="72" r="52" fill="url(#wk-spirit)"/></g>' : `<g class="w-in" clip-path="url(#wk-flask)"><g transform="translate(8 29) scale(.84)">${PAINT[e]}</g><rect x="6" y="26" width="88" height="90" fill="url(#wk-round)"/></g>`;
  return `<svg class="wfl ${g}" viewBox="0 0 100 118" aria-hidden="true" style="--c:${HUE[e]}"><path class="w-body" d="${FLASK}Z"/>${inside}<path class="w-rim" d="${FLASK}"/><path class="w-lip" d="M34 8H66"/><path class="w-gl" d="M19 62A33 33 0 0 1 36 43"/><path class="w-gl s" d="M80 86A33 33 0 0 1 66 101"/></svg>`;
}
/** Each unit has a flask that fills as its lessons are finished. Its colours, from the bottom up. */
const LAYERS: string[][] = [['#4c8a54', '#2765e0', '#9cc4ff', '#ee5247'], ['#5fa8ea', '#a9dbe2', '#cdbbb0', '#ec6b58'], ['#dfe6ee', '#8fa9d8', '#ee5f54'], ['#4b5261', '#9a5a3c', '#4f8f7c', '#7aa0c8', '#c9d6e4'], ['#15171f', '#eef3f8', '#e9e39a', '#c4243c'], ['#22364e', '#3f7fa8'], ['#3a2450', '#a24a86'], ['#1c3f7a', '#4f86e8'], ['#1a2450', '#6a78d8'], ['#0f6b4e', '#5fe0ae', '#c4243c']];
export function unitFlask(i: number, share: number): string {
  const all = LAYERS[i], h = 74 / all.length;
  return `<svg class="wfl unit-f${share >= 1 ? ' lit' : ''}" viewBox="0 0 100 118" aria-hidden="true"><path class="w-body" d="${FLASK}Z"/><g clip-path="url(#wk-flask)"><g class="w-lev" style="--lv:${n(Math.max(0, Math.min(1, share)) * 100)}">${all.map((c, k) => { const y = 112 - (k + 1) * h; return `<path d="M0 ${n(y)}Q25 ${n(y - 4)} 50 ${n(y)}T100 ${n(y)}V120H0Z" fill="${c}"/><path d="M0 ${n(y)}Q25 ${n(y - 4)} 50 ${n(y)}T100 ${n(y)}V${n(y + h * .9)}H0Z" fill="url(#wk-top)"/><path d="M0 ${n(y)}Q25 ${n(y - 4)} 50 ${n(y)}T100 ${n(y)}" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="1.1"/>`; }).reverse().join('')}</g><rect x="6" y="26" width="88" height="90" fill="url(#wk-round)"/></g><path class="w-rim" d="${FLASK}"/><path class="w-lip" d="M34 8H66"/><path class="w-gl" d="M19 62A33 33 0 0 1 36 43"/><path class="w-gl s" d="M80 86A33 33 0 0 1 66 101"/></svg>`;
}

/** The shades, and the shapes that cut the glass, put into the page once. */
export function shades(): string {
  const line = (id: string, s: string, more = 'x2="0" y2="1"') => `<linearGradient id="wk-${id}" ${more}>${s}</linearGradient>`, st = (o: number, c: string, a?: number) => `<stop offset="${o}" stop-color="${c}"${a != null ? ` stop-opacity="${a}"` : ''}/>`;
  return `<svg class="tl-shades" aria-hidden="true" width="0" height="0"><defs>
    ${line('fire', st(0, '#2c0a1c') + st(.6, '#7a1430') + st(1, '#d8362f'))}${line('fire2', st(0, '#ffb08c', .35) + st(.3, '#ff7a52') + st(.8, '#e8322f'))}${line('fire1', st(0, '#ff5a5a', .2) + st(.35, '#d8264a', .9) + st(1, '#b0183a'))}<radialGradient id="wk-ember">${st(0, '#fff0e6', .75)}${st(.5, '#ffa184', .3)}${st(1, '#ff7a52', 0)}</radialGradient>${line('fire3', st(0, '#ffe2d4', .5) + st(.4, '#ff8a66') + st(1, '#ff5f45'))}
    ${line('air', st(0, '#4a78c8') + st(.6, '#92b8f0') + st(1, '#d3e4ff'))}${line('sky', st(0, '#0c2350') + st(.5, '#2f6fc0'))}${line('sea', st(0, '#55a8ff') + st(.45, '#2a6cf0') + st(1, '#0b2488'))}
    ${line('top', st(0, '#fff', .34) + st(.5, '#fff', .04) + st(1, '#001018', .3))}${line('dusk', st(0, '#17384a') + st(.5, '#6fb09c'))}${line('far', st(0, '#7fc0a0') + st(.5, '#2f6a50'))}${line('clay', st(0, '#9a6a54') + st(.5, '#6a4436'))}${line('loam', st(0, '#6b463a') + st(.6, '#3c2722'))}<radialGradient id="wk-haze">${st(0, '#eafff2', .7)}${st(1, '#bfe8d0', 0)}</radialGradient>${line('deep', st(0, '#4a90ff', .9) + st(.4, '#1a55d6', .85))}${line('floor', st(0, '#2458d8', .9) + st(.7, '#0a1f7a'))}${line('turf', st(0, '#a8d873') + st(.5, '#5c9a4c'))}
    <radialGradient id="wk-round" cx=".36" cy=".3" r=".8">${st(0, '#fff', .3)}${st(.3, '#fff', .04)}${st(.62, '#020a10', 0)}${st(1, '#020a10', .66)}</radialGradient>
    <radialGradient id="wk-spirit" cx=".5" cy=".5" r=".5">${st(0, '#fff')}${st(.3, '#dcebff', .9)}${st(.7, '#8fb6ff', .4)}${st(1, '#6f9cff', .12)}</radialGradient>
    <radialGradient id="wk-soft">${st(0, '#d8fff0', .34)}${st(.5, '#5fe0b0', .12)}${st(1, '#2fae84', 0)}</radialGradient>
    <radialGradient id="wk-pane" gradientUnits="userSpaceOnUse" cx="${C}" cy="${C}" r="${R}">${st(.48, '#02100c', .6)}${st(.6, '#02100c', 0)}${st(.88, '#02100c', 0)}${st(1, '#02100c', .5)}</radialGradient>
    <radialGradient id="wk-clear" gradientUnits="userSpaceOnUse" cx="${C}" cy="${C}" r="${R}">${st(.46, '#a8ffe0', .2)}${st(.7, '#4fd0a4', .07)}${st(1, '#b8ffe6', .24)}</radialGradient>
    <radialGradient id="wk-warm">${[[0, .9], [.4, .8], [.62, .5], [.82, .17], [1, 0]].map(([o, a]) => `<stop offset="${o}" stop-color="#ff5468" stop-opacity="${a}"/>`).join('')}</radialGradient>
    <radialGradient id="wk-well" cx=".5" cy=".42" r=".6">${st(0, '#0d4a3a')}${st(.7, '#062a22')}${st(1, '#041a16')}</radialGradient>
    <radialGradient id="wk-bead" cx=".36" cy=".28" r=".8">${st(0, '#7fd8bc', .55)}${st(.4, '#1a5b4a', .6)}${st(1, '#04201a', .9)}</radialGradient>
    ${([...ELS, 'spirit', 'sulphur'] as Sub[]).map((e) => `<radialGradient id="wk-glow-${e}">${st(0, `rgb(${HUE[e]})`, .6)}${st(.5, `rgb(${HUE[e]})`, .2)}${st(1, `rgb(${HUE[e]})`, 0)}</radialGradient><radialGradient id="wk-dot-${e}" cx=".36" cy=".28" r=".84">${st(0, '#fff')}${st(.4, `rgb(${HUE[e]})`)}${st(1, `rgb(${HUE[e].split(',').map((v) => Math.round(+v * .35)).join(',')})`)}</radialGradient>`).join('')}
    ${line('su0', st(0, '#2c0a1c') + st(.7, '#8a1636'))}${line('su1', st(0, '#ff7a66', .8) + st(.6, '#c8203f'))}${line('su2', st(0, '#ff9a86') + st(.25, '#f0483f') + st(1, '#8e1236'))}<radialGradient id="wk-su3">${st(0, '#fff2ec', .95)}${st(.3, '#ffb4a4', .6)}${st(1, '#ff5a4a', 0)}</radialGradient>
    ${line('hg0', st(0, '#1b2740') + st(1, '#5a7095'))}${line('hg2', st(0, '#f8fbff') + st(.16, '#aebdd4') + st(.36, '#5e7090') + st(.58, '#dfe8f6') + st(.8, '#8496b4') + st(1, '#3b4964'))}<radialGradient id="wk-hg1" cx=".38" cy=".3" r=".8">${st(0, '#fff')}${st(.35, '#c4d0e2')}${st(.75, '#5e7090')}${st(1, '#b4c4dc')}</radialGradient>
    ${line('na0', st(0, '#123038') + st(1, '#4e7c88'))}${line('na1', st(0, '#fff') + st(1, '#b6cad4'))}${line('cry1', st(0, '#fff') + st(1, '#c4dae6'))}${line('cry2', st(0, '#d8e8f2') + st(1, '#86a8bc'))}<radialGradient id="wk-haze2">${st(0, '#fff', .55)}${st(1, '#d8f0ff', 0)}</radialGradient>
    ${PRINS.map((p) => { const c = p === 'mercury' ? '132,176,255' : HUE[p]; return `<radialGradient id="wk-core-${p}">${st(0, { sulphur: '#ff9c8c', mercury: '#c9dcff', salt: '#fff' }[p])}${st(.34, `rgb(${c})`, .84)}${st(.7, `rgb(${c})`, .26)}${st(1, `rgb(${c})`, 0)}</radialGradient>`; }).join('')}${METALS.map((m) => `<radialGradient id="wk-mt-${m}" cx=".36" cy=".28" r=".82">${st(0, TONE[m][0])}${st(.4, TONE[m][1])}${st(.86, TONE[m][2])}${st(1, TONE[m][1])}</radialGradient>`).join('')}<clipPath id="wk-cut-well"><circle cx="${C}" cy="${C}" r="83"/></clipPath>
    ${line('red', st(0, '#ff9482') + st(.5, '#dc3344') + st(1, '#7c1030'))}${line('white', st(0, '#fff') + st(.5, '#cfdcee') + st(1, '#7f94b4'))}${line('bark', st(0, '#8a5a48') + st(.5, '#5a382e') + st(1, '#2c1a18'))}${line('lick', st(0, '#ff6a5a', .2) + st(.4, '#ff5a48') + st(1, '#ffd6ca'))}${line('lick2', st(0, '#ffb8a6', .5) + st(1, '#fff6f2'))}<filter id="wk-mist" x="-60%" y="-40%" width="220%" height="180%"><feGaussianBlur stdDeviation="5"/></filter>
    ${QUALS.map((q) => `<radialGradient id="wk-drop-${q}" cx=".36" cy=".3" r=".8">${st(0, '#fff')}${st(.35, `rgb(${QHUE[q]})`)}${st(1, `rgb(${QHUE[q].split(',').map((v) => Math.round(+v * .38)).join(',')})`)}</radialGradient>`).join('')}<filter id="wk-blur" filterUnits="userSpaceOnUse" x="-90" y="-90" width="580" height="580"><feGaussianBlur stdDeviation="13"/></filter>
    ${ELS.map((e) => `<clipPath id="wk-cut-${e}"><path d="${chamber(e)}"/></clipPath>`).join('')}<clipPath id="wk-flask"><path d="${FLASK}Z"/></clipPath></defs></svg>`;
}

// ---------- the seven metals ----------
/** Each metal in the light, between, and in the shade. The gold is the metal's own: nothing else in the course is this colour. */
const TONE: Record<Metal, [string, string, string]> = { lead: ['#a3aec2', '#626d82', '#282e3c'], tin: ['#ffffff', '#c6d2dc', '#74838f'], iron: ['#b2bac4', '#59616c', '#1e2329'], copper: ['#ffd4bc', '#d27a5c', '#6a2c22'], quicksilver: ['#ffffff', '#b4c4dc', '#3f4c66'], silver: ['#ffffff', '#d8e1ef', '#7f8daa'], gold: ['#ffefb4', '#eab93f', '#87560f'] };
/** The light each one throws round itself. */
export const MHUE: Record<Metal, string> = { lead: '150,164,192', tin: '214,228,238', iron: '164,172,188', copper: '244,150,122', quicksilver: '178,202,240', silver: '222,232,252', gold: '255,238,210' };
/** The metal itself, to look at or to carry: sculpted and lit once, and kept as a picture. */
export const metalPic = (m: Metal) => `<img class="w-met" src="metals/${m}.webp" alt="" width="440" height="440" decoding="async" draggable="false"/>`;
const cap1 = (s: string) => s[0].toUpperCase() + s.slice(1);
/** A metal beside its planet, with the day under it. */
export const mateHtml = (m: Metal) => `<div class="w-pic w-mate"><span style="--c:${MHUE[m]}">${metalPic(m)}</span><span style="--c:${MHUE[m]}">${orbSvg(METAL[m].orb)}<b>${cap1(METAL[m].planet)}</b><small>${METAL[m].day}</small></span></div>`;
/** The cards of some metals, each with its metal. */
export const cardsHtml = (ms: Metal[]) => `<div class="w-pic w-cards n${ms.length}">${ms.map((m) => `<figure style="--c:${MHUE[m]}"><img src="tarot/${METAL[m].slug}.webp" alt="${METAL[m].card}"/><figcaption>${metalPic(m)}<b>${METAL[m].name}</b></figcaption></figure>`).join('')}</div>`;
/** The seven planets in a ring, slowest first, with the planets' names, the metals or the days. */
export function ringHtml(say: 'planet' | 'metal' | 'day', press = false): string {
  const at = (i: number, d: number) => { const a = (-90 + (i * 360) / 7) * (Math.PI / 180); return [50 + d * Math.cos(a), 50 + d * Math.sin(a)]; }, tag = press ? 'button' : 'span';
  const star = say === 'day' ? `<svg class="wr-star" viewBox="0 0 100 100" aria-hidden="true"><path d="M${WEEK.map((m) => at(RING.indexOf(m), 25).map(n).join(' ')).join('L')}Z"/></svg>` : '';
  return `${star}${RING.map((m, i) => { const [x, y] = at(i, 38.5), d = METAL[m], word = say === 'planet' ? cap1(d.planet).replace('The ', '') : say === 'metal' ? d.name : d.day; return `<${tag} class="wr-p" ${press ? 'type="button" ' : ''}data-m="${m}" style="left:${n(x)}%;top:${n(y)}%;--c:${MHUE[m]}">${say === 'metal' ? metalPic(m) : orbSvg(d.orb)}<b>${word}</b></${tag}>`; }).join('')}`;
}
/** From lead up to gold, each a step higher than the last. */
export const ladderHtml = () => `<div class="w-pic w-ladder" role="img" aria-label="Seven metals, each a step higher: ${METALS.map(nameOf).join(', ')}">${METALS.map((m, i) => `<span style="--i:${i};--c:${MHUE[m]}">${metalPic(m)}${i === 0 || i === 6 ? `<b>${nameOf(m)}</b>` : ''}</span>`).join('')}</div>`;

// ---------- the four colours ----------
/** The light of each colour. The yellow is the pale one of the sky before sunrise, with no gold in it. */
export const SHUE: Record<Stage | 'raw', string> = { raw: '168,206,190', black: '150,150,176', white: '222,234,255', yellow: '240,238,170', red: '255,84,104' };
/** The closed vessel with its matter in one of the colours. Made once, in glass and light, and kept as a picture. */
export const eggPic = (k: Stage | 'raw') => `<img class="w-egg" src="stages/${k}.webp" alt="" width="377" height="608" decoding="async" draggable="false"/>`;
export const stonePic = (k: Stage | 'raw', clear = 0) => `<img class="w-rock" src="stages/${clear ? `clear-${clear}` : `stone-${k}`}.webp" alt="" width="280" height="280" decoding="async" draggable="false"/>`;
/** One vessel, turning from the colour before into this one. */
export const vialHtml = (k: Stage | 'raw') => { const was = k === 'raw' ? null : k === 'black' ? 'raw' : STAGES[STAGES.indexOf(k) - 1]; return `<div class="w-pic w-vial" style="--c:${SHUE[k]}">${was ? `<span class="was">${eggPic(was)}</span>` : ''}<span class="${was ? 'now' : ''}">${eggPic(k)}</span></div>`; };
/** All four in their order, with their names or their old names. */
export const rowHtml = (say: 'name' | 'latin') => `<div class="w-pic w-row" role="img" aria-label="Four vessels: ${STAGES.map((k) => STAGE[k][say]).join(', ')}">${STAGES.map((k) => `<span style="--c:${SHUE[k]}">${eggPic(k)}<b>${STAGE[k][say]}</b></span>`).join('')}</div>`;
/** A colour with its metal and its planet; yellow stands between silver and gold. */
export const kinHtml = (k: Stage) => { const m = STAGE[k].metal, side = (x: Metal) => `<span style="--c:${MHUE[x]}">${metalPic(x)}<b>${METAL[x].name}</b></span>`; return `<div class="w-pic w-kin"><span style="--c:${SHUE[k]}">${eggPic(k)}</span>${m ? `${side(m)}<span style="--c:${MHUE[m]}">${orbSvg(METAL[m].orb)}<b>${cap1(METAL[m].planet)}</b></span>` : `${side('silver')}${side('gold')}`}</div>`; };
/** The card of a colour, with its vessel beside it. */
export const faceHtml = (k: Stage) => `<div class="w-pic w-cards w-face"><span class="w-by" style="--c:${SHUE[k]}">${eggPic(k)}</span><figure style="--c:${SHUE[k]}"><img src="tarot/${STAGE[k].slug}.webp" alt="${STAGE[k].card}"/></figure></div>`;
// ---------- the operations ----------
/** The light of each one: the colour of what is in its glass. */
export const OHUE: Record<Op, string> = { calcination: '255,132,104', congelation: '132,226,232', fixation: '190,140,255', dissolution: '122,188,255', digestion: '255,124,150', distillation: '118,232,184', sublimation: '208,194,255', separation: '150,180,255', ceration: '255,126,92', fermentation: '240,134,232', multiplication: '104,236,218', projection: '255,98,116' };
export const opPic = (k: Op) => `<img class="w-opp" src="ops/${k}.webp" alt="" width="540" height="540" decoding="async" draggable="false"/>`;
/** The mark of a sign of the zodiac, by its name, in plain line. */
export const zoSvg = (sign: string) => `<svg class="w-zo" viewBox="-6 -6 112 112" aria-hidden="true"><path d="${sigilPath(sign) ?? ''}"/></svg>`;
export const workHtml = (k: Op) => `<div class="w-pic w-atwork" style="--c:${OHUE[k]}">${opPic(k)}</div>`;
/** Several in their order: six, or all twelve. */
export const rackHtml = (ks: Op[]) => `<div class="w-pic w-six${ks.length > 6 ? ' twelve' : ''}" role="img" aria-label="Glassware: ${ks.map((k) => OP[k].name).join(', ')}">${ks.map((k) => `<span style="--c:${OHUE[k]}">${opPic(k)}</span>`).join('')}</div>`;
/** Two steps that face each other across the zodiac. */
export const duelHtml = (k: Op) => `<div class="w-pic w-kin w-duel">${[acrossFrom(k), k].map((x) => `<span style="--c:${OHUE[x]}">${opPic(x)}<b>${OP[x].name}</b><small>${OP[x].sign}</small></span>`).join('')}</div>`;
/** An operation with its sign, or with its card. */
export const zoHtml = (k: Op) => `<div class="w-pic w-kin w-sig"><span style="--c:${OHUE[k]}">${opPic(k)}</span><span style="--c:${OHUE[k]}">${zoSvg(OP[k].sign)}<b>${OP[k].sign}</b></span></div>`;
export const trumpHtml = (k: Op) => `<div class="w-pic w-cards w-face w-opf"><span class="w-by" style="--c:${OHUE[k]}">${opPic(k)}</span><figure style="--c:${OHUE[k]}"><img src="tarot/${OP[k].slug}.webp" alt="${OP[k].card}"/></figure></div>`;
/** The stone's light on the four vessels. It has no edge: it only thins out. */
const warmth = (f: Fig) => (f.spread ? `<circle class="w-warm" cx="${C}" cy="${C}" r="${84 + f.spread * 17}" fill="url(#wk-warm)"/>` : '');
const rock = (f: Fig, r: number) => (f.stone ? `${f.glows ? `<circle class="w-ember" cx="${C}" cy="${C}" r="${r + 12}" style="--c:${SHUE[f.stone]}"/>` : ''}<image class="w-rough" href="stages/${f.clear ? `clear-${f.clear}` : `stone-${f.stone}`}.webp" x="${C - r}" y="${C - r}" width="${r * 2}" height="${r * 2}"/>` : '');

/** Where each quality's light falls: over the two vessels that have it. */
const WAY: Record<Qual, number> = { hot: -90, wet: 0, cold: 90, dry: 180 };
/** The light of the qualities, as soft strokes along the edge with nothing hard in them: `over` is what falls on the glass. */
function lights(f: Fig, over: boolean): string {
  if (!f.quals?.length) return '';
  const arc = (q: Qual, rad: number, half: number) => { const a = (d: number) => ((WAY[q] + d) * Math.PI) / 180, on = (d: number) => `${n(C + rad * Math.cos(a(d)))} ${n(C + rad * Math.sin(a(d)))}`; return `M${on(-half)}A${rad} ${rad} 0 0 1 ${on(half)}`; };
  return `<g class="w-lights${over ? ' over' : ''}${f.bright ? ' bright' : ''}" filter="url(#wk-blur)">${f.quals.map((q) => `<g data-q="${q}" style="--c:${QHUE[q]}">${[44, 30, 15].map((half) => `<path d="${arc(q, over ? R - 9 : R + 3, half)}"/>`).join('')}</g>`).join('')}</g>`;
}
const AT: Record<Qual, [number, number, string]> = { hot: [C, -14, 'middle'], cold: [C, 432, 'middle'], wet: [408, C + 8, 'start'], dry: [-8, C + 8, 'end'] };
const qualWords = (f: Fig) => (f.words ? (f.quals ?? []).map((q) => `<text class="w-q" x="${AT[q][0]}" y="${AT[q][1]}" text-anchor="${AT[q][2]}" style="--c:${QHUE[q]}">${QUALITIES[q].name}</text>`).join('') : '');
/** A drop of a quality's light, to stand beside its name. */
export const dropSvg = (q: Qual) => `<svg class="w-drop" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="17" fill="url(#wk-drop-${q})"/><path d="M11 17A11 11 0 0 1 19 10"/></svg>`;
/** An element between the two qualities it is made of. */
export const mixHtml = (e: El) => { const side = (q: Qual) => `<span class="w-half" style="--c:${QHUE[q]}">${dropSvg(q)}<b>${QUALITIES[q].name}</b></span>`; return `<div class="w-mix live" style="--c:${HUE[e]}">${side(MADE[e][0])}<span class="w-one">${flaskSvg(e)}</span>${side(MADE[e][1])}</div>`; };
/** One element becoming another, with the quality that changes between them. */
export const turnHtml = (from: El, to: El, q: Qual) => `<div class="w-turn live"><span class="w-one" style="--c:${HUE[from]}">${flaskSvg(from)}<b>${nameOf(from)}</b></span><span class="w-by">${dropSvg(q)}<svg class="w-arr" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4V19M6 13.500l6 6 6-6"/></svg>${dropSvg(QUALITIES[q].other)}<small>${QUALITIES[q].name} to ${QUALITIES[q].other}</small></span><span class="w-one" style="--c:${HUE[to]}">${flaskSvg(to)}<b>${nameOf(to)}</b></span></div>`;

/** A log on the fire, with its flame, its smoke and its ash. One of them can be picked out, and the rest left dim. */
export function burnSvg(p: Prin | 'all'): string {
  const on = (k: Prin) => (p === 'all' || p === k ? 'on' : 'off'), lick = (x: number, y: number, k: number, f: string) => `<path transform="translate(${x} ${y}) scale(${k})" d="M0 0C-26 -8 -30 -34 -16 -52C-14 -40 -8 -38 -6 -44C-10 -66 2 -84 12 -98C10 -76 28 -62 28 -34C28 -14 18 -4 0 0Z" fill="url(#wk-${f})"/>`;
  const log = (turn: number, y: number) => `<g transform="translate(150 ${y}) rotate(${turn})"><rect x="-92" y="-15" width="184" height="30" rx="14" fill="url(#wk-bark)"/><path d="M-70 -5H10M-30 5H60M24 -7H72" stroke="#1d100f" stroke-opacity=".55" stroke-width="2" stroke-linecap="round"/><ellipse cx="${turn < 0 ? -84 : 84}" cy="0" rx="9" ry="14.500" fill="#c69a86"/><ellipse cx="${turn < 0 ? -84 : 84}" cy="0" rx="5" ry="8.500" fill="none" stroke="#7a4e40" stroke-width="1.500"/></g>`;
  return `<svg class="w-burn live" viewBox="0 0 300 300" role="img" aria-label="${p === 'all' ? 'A log burning, with flame, smoke and ash' : `The ${PRINCIPLES[p].log.toLowerCase()} of a burning log`}">
    <g class="${on('mercury')}"><g class="mv a" fill="none" stroke="#dbe7fa" stroke-linecap="round" filter="url(#wk-mist)"><path d="M142 150C110 122 176 100 146 70C130 54 144 34 154 18" stroke-width="17" opacity=".62"/><path d="M182 146C158 122 204 104 184 78C174 64 184 50 192 40" stroke-width="11" opacity=".5"/><path d="M110 142C92 122 124 108 110 88C102 76 108 64 114 56" stroke-width="9" opacity=".42"/></g></g>
    <g class="${on('salt')}"><path d="M48 272C70 248 112 254 150 247C190 254 232 248 252 272C222 286 78 286 48 272Z" fill="url(#wk-na1)"/><g fill="#8ea4b0"><circle cx="96" cy="268" r="2.4"/><circle cx="134" cy="274" r="1.900"/><circle cx="176" cy="267" r="2.500"/><circle cx="210" cy="273" r="2"/></g></g>
    <g class="log">${log(-11, 232)}${log(12, 228)}</g>
    <g class="${on('sulphur')}"><circle cx="150" cy="184" r="96" fill="url(#wk-glow-sulphur)"/><g class="mv b">${lick(112, 226, .66, 'lick')}${lick(188, 226, .72, 'lick')}</g><g class="mv c">${lick(148, 230, 1.16, 'lick')}</g><g class="mv a">${lick(149, 228, .6, 'lick2')}</g></g></svg>`;
}
/** A crown for the King or the Queen, in their own colour. */
const crownSvg = (p: 'sulphur' | 'mercury') => { const f = p === 'sulphur' ? 'red' : 'white', gem = p === 'sulphur' ? '#fff0ec' : '#7fa4e0'; return `<svg class="w-crown" viewBox="0 0 120 96" aria-hidden="true"><path d="M14 74L7 26L34 46L60 10L86 46L113 26L106 74Z" fill="url(#wk-${f})" stroke="#fff" stroke-opacity=".8" stroke-width="1.800" stroke-linejoin="round"/><path d="M60 10L86 46L113 26L106 74H60Z" fill="#06121c" opacity=".14"/><rect x="12" y="72" width="96" height="16" rx="7" fill="url(#wk-${f})" stroke="#fff" stroke-opacity=".8" stroke-width="1.800"/><g fill="${gem}"><circle cx="7" cy="23" r="5"/><circle cx="60" cy="8" r="6"/><circle cx="113" cy="23" r="5"/><circle cx="34" cy="80" r="3.200"/><circle cx="60" cy="80" r="4"/><circle cx="86" cy="80" r="3.200"/></g></svg>`; };
/** The King over red Sulphur, the Queen over white Mercury, or the two of them with one flask between. */
export function royalHtml(p: 'sulphur' | 'mercury' | 'wed'): string {
  const one = (k: 'sulphur' | 'mercury', word: string) => `<span class="w-reign" style="--c:${HUE[k]}">${crownSvg(k)}<span class="w-one">${flaskSvg(k)}</span>${p === 'wed' ? `<b>${word}</b>` : ''}</span>`;
  return p === 'wed' ? `<div class="w-pic w-wed live">${one('sulphur', 'King')}<span class="w-one" style="--c:255,190,196"><svg class="wfl lit" viewBox="0 0 100 118" aria-hidden="true"><path class="w-body" d="${FLASK}Z"/><g clip-path="url(#wk-flask)"><rect x="6" y="26" width="88" height="90" fill="url(#wk-hg2)"/><rect x="6" y="26" width="88" height="16" fill="#5e7090" opacity=".8"/><g class="mv b"><path d="M50 26C84 44 78 66 50 72C24 78 22 100 50 116H0V26Z" fill="url(#wk-su2)"/><path d="M50 26C84 44 78 66 50 72C24 78 22 100 50 116" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="1.600"/></g><circle cx="50" cy="72" r="30" fill="url(#wk-core-salt)" opacity=".55"/><rect x="6" y="26" width="88" height="90" fill="url(#wk-round)"/></g><path class="w-rim" d="${FLASK}"/><path class="w-lip" d="M34 8H66"/><path class="w-gl" d="M19 62A33 33 0 0 1 36 43"/></svg></span>${one('mercury', 'Queen')}</div>` : `<div class="w-pic w-solo live">${one(p, '')}</div>`;
}
/** The three flasks side by side, each with what it is called. */
export const trioHtml = (say: 'name' | 'part') => `<div class="w-pic w-trio live">${PRINS.map((p) => `<span class="w-one" style="--c:${HUE[p]}">${flaskSvg(p)}<b>${nameOf(p)}</b>${say === 'part' ? `<small>${PRINCIPLES[p].part}</small>` : ''}</span>`).join('')}</div>`;

const has = <T extends string>(list: T[] | 'all' | undefined, e: T) => list === 'all' || !!list?.includes(e);
const glowOf = (f: Fig, e: El): Glow => (f.lit?.includes(e) ? 'lit' : f.tint?.includes(e) ? 'tint' : f.base ?? 'dark');
/** The seven beads for the metals, one for each of the old planets, slowest first from the top. */
const beads = (f: Fig) => RING.map((m, i) => { const a = (-90 + (i * 360) / 7) * (Math.PI / 180), x = C + 60 * Math.cos(a), y = C + 60 * Math.sin(a), on = f.metals?.includes(m); return `${on && f.gleam ? `<circle class="w-aura" cx="${n(x)}" cy="${n(y)}" r="19" style="--c:${MHUE[m]}"/>` : ''}<circle${on ? ` class="on" style="fill:url(#wk-mt-${m})"` : ''} cx="${n(x)}" cy="${n(y)}" r="${on ? 12.5 : 10.5}"/>${on ? `<ellipse class="w-pip" cx="${n(x - 4)}" cy="${n(y - 5)}" rx="3" ry="1.9"/>` : ''}`; }).join('');
/** The three principles in the middle of the wheel: soft lights that run into each other, nearer together once all is learned. */
const CORE: Record<Prin, number> = { sulphur: -90, mercury: 150, salt: 30 };
const coreOf = (f: Fig) => (!f.prins ? '' : `<g class="w-core${f.one ? ' one' : ''}" clip-path="url(#wk-cut-well)">${(['salt', 'sulphur', 'mercury'] as Prin[]).map((p, i) => { const a = (CORE[p] * Math.PI) / 180, d = f.one ? 35 : 41; return `<circle class="${f.prins!.includes(p) ? 'on' : ''} m${i}" cx="${n(C + d * Math.cos(a))}" cy="${n(C + d * Math.sin(a))}" r="${f.one ? 66 : 58}" fill="url(#wk-core-${p})"/>`; }).join('')}</g>`);
/** The wheel. `press` makes each vessel, and the place for the Stone, something to choose. */
export function wheelSvg(f: Fig & { press?: boolean; label: string }): string {
  const spot = (name: string, k: string) => (f.press ? ` role="button" tabindex="0" aria-label="${name}" data-el="${k}"` : ` data-el="${k}"`);
  const where: Record<El, string> = { fire: 'Top left', air: 'Top right', water: 'Bottom right', earth: 'Bottom left' };
  const vessel = (e: El) => {
    const g = glowOf(f, e), full = g === 'lit' || g === 'tint', [sx, sy] = SIDE[e], [x, y] = middle(e), named = has(f.names, e), signed = has(f.signs, e);
    return `<g class="w-v ${g}${f.hot?.includes(e) ? ' hot' : ''}" style="--c:${HUE[e]}"${spot(`${where[e]} vessel${named ? `, ${nameOf(e)}` : ''}`, e)}><circle class="w-halo" cx="${n(x)}" cy="${n(y)}" r="132" fill="url(#wk-glow-${e})"/>
      <path class="w-body" d="${chamber(e)}"/><g class="w-in" clip-path="url(#wk-cut-${e})">${full || f.press ? `<g transform="translate(${sx < 0 ? C - R - 2 : C + 2} ${sy < 0 ? C - R - 2 : C + 2}) scale(1.86)">${PAINT[e]}</g>` : ''}<rect x="0" y="0" width="400" height="400" fill="url(#wk-pane)"/></g>
      <path class="w-rim" d="${chamber(e)}"/><path class="w-edge" d="${chamber(e, 5)}"/><path class="w-gl" d="${gleam(e)}"/>${signed ? `<path class="w-sign" d="${TRI[e]}" transform="translate(${n(x - 25)} ${n(y - (named ? 40 : 25))}) scale(.5)"/>` : ''}<text class="w-name" x="${n(x)}" y="${n(y + (signed ? 32 : 6))}">${named ? nameOf(e) : ''}</text></g>`; };
  return `<svg class="wh" viewBox="${f.words ? '-58 -58 516 516' : '0 0 400 400'}" ${f.press ? 'role="group"' : 'role="img"'} aria-label="${f.label}">${lights(f, false)}${ELS.map(vessel).join('')}${lights(f, true)}${warmth(f)}${qualWords(f)}
    <circle class="w-well" cx="${C}" cy="${C}" r="84" fill="url(#wk-well)"/>${f.spirit ? `<circle class="w-spirit${f.prins ? ' under' : ''}" cx="${C}" cy="${C}" r="86" fill="url(#wk-spirit)"/>` : ''}${coreOf(f)}<g class="w-beads${f.hot?.includes('metals') ? ' hot' : ''}${f.metals ? ' ready' : ''}">${beads(f)}</g><g class="w-stone${f.hot?.includes('stone') ? ' hot' : ''}"${spot('The centre', 'stone')}><circle${f.stone ? ' class="full"' : ''} cx="${C}" cy="${C}" r="27"/>${rock(f, 38)}<circle class="w-hit" cx="${C}" cy="${C}" r="44"/></g></svg>`;
}
/** The wheel, small enough that only its shapes and colours are kept. */
export function wheelSmall(f: Fig): string {
  return `<svg class="whs" viewBox="6 6 388 388" aria-hidden="true">${lights(f, false)}${ELS.map((e) => { const g = glowOf(f, e), full = g === 'lit' || g === 'tint'; return `<g class="${g}" style="--c:${HUE[e]}"><path class="w-body" d="${chamber(e)}"/>${full ? `<g class="w-in" clip-path="url(#wk-cut-${e})"><g transform="translate(${SIDE[e][0] < 0 ? 10 : 202} ${SIDE[e][1] < 0 ? 10 : 202}) scale(1.86)">${PAINT[e]}</g></g>` : ''}<path class="w-rim" d="${chamber(e)}"/></g>`; }).join('')}${warmth(f)}<circle class="w-well" cx="${C}" cy="${C}" r="80" fill="url(#${f.spirit && !f.prins ? 'wk-spirit' : 'wk-well'})"/>${coreOf(f)}${f.metals?.length ? `<g class="w-beads">${beads(f)}</g>` : ''}${rock(f, 40)}</svg>`;
}
