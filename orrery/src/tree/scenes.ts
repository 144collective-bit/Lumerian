// The picture at the head of each unit of the Tree: one plain thing in painted light and glass, in the colours of the
// lamps and with no gold. Each is drawn once, by a pen that can work in faint line or in paint, so that the paint can rise
// through the very same lines as the unit's lessons are done, as on the Path and the Wheel (learn/unitArt.css).
import '../learn/unitArt.css';
import './scenes.css';
import { PATHS, SEPHIROTH } from '../cards';
import { WORLD_IDS, type PillarId } from './facts';
import { hueOf, worldHue } from './lamps';
import { LETTERS, SINGLES, pathHue } from './letters';
import { SHAPES, type LetterId } from './shapes';

type Pt = [number, number];
const n = (x: number) => String(Math.round(x * 100) / 100), p = (q: Pt) => `${n(q[0])} ${n(q[1])}`;
const pt = (cx: number, cy: number, r: number, a: number): Pt => [cx + r * Math.cos((a * Math.PI) / 180), cy - r * Math.sin((a * Math.PI) / 180)];
const mix = (a: string, b: string, k: number) => { const y = b.split(',').map(Number); return a.split(',').map((v, i) => Math.round(+v + (y[i] - +v) * k)).join(','); };
const WHITE = '255,255,255', NIGHT = '6,8,30', PALE = '206,212,255', SILVER = '214,222,250', INDIGO = '112,104,250';
let uid = 0;

/** What a scene is drawn with. Every colour is `r,g,b`. */
class Pen {
  constructor(private paint: boolean) {}
  private shade(kind: 'linear' | 'radial', at: string, stops: [number, string, number][]) {
    const id = `ks${++uid}`; return { id: `url(#${id})`, def: `<${kind}Gradient id="${id}" ${at}>${stops.map(([o, c, a]) => `<stop offset="${o}" stop-color="rgb(${c})" stop-opacity="${a}"/>`).join('')}</${kind}Gradient>` };
  }
  /** A pane of coloured glass: bright towards the upper left, deep towards the foot, with a lit rim. */
  glass(d: string, hue: string, o = 0.9, rim = 0.8, fine = false) {
    if (!this.paint) return `<path class="${fine ? 'f' : 'l'}" d="${d}"/>`;
    const f = this.shade('linear', 'x1=".15" y1="0" x2=".8" y2="1"', [[0, mix(hue, WHITE, 0.52), o], [0.36, hue, o], [1, mix(hue, NIGHT, 0.62), o]]), e = this.shade('linear', 'x1="0" y1="0" x2="1" y2="1"', [[0, WHITE, rim], [0.5, mix(hue, WHITE, 0.5), rim * 0.62], [1, mix(hue, WHITE, 0.3), rim * 0.8]]);
    return `${f.def}${e.def}<path d="${d}" fill="${f.id}" stroke="${e.id}" stroke-width="${fine ? 0.5 : 0.85}" stroke-linejoin="round"/>`;
  }
  /** A lamp: a round of glass with its own light about it. */
  ball(x: number, y: number, r: number, hue: string, halo = 2.6, deep = 0.58) {
    if (!this.paint) return `<circle class="l" cx="${n(x)}" cy="${n(y)}" r="${n(r)}"/>`;
    const f = this.shade('radial', 'cx=".36" cy=".28" r=".84"', [[0, mix(hue, WHITE, 0.76), 1], [0.34, hue, 1], [1, mix(hue, NIGHT, deep), 1]]);
    return `${halo ? this.glow(x, y, r * halo, hue, 0.7) : ''}${f.def}<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="${f.id}" stroke="rgb(${mix(hue, WHITE, 0.55)})" stroke-width="${n(Math.min(0.7, r * 0.13))}"/>`;
  }
  /** A soft light, which only paint shows. */
  glow(x: number, y: number, r: number, hue: string, o: number, ry = r, live = false) {
    if (!this.paint) return '';
    const same = r === ry; r = Math.min(r, x, 120 - x); ry = Math.min(ry, y, 150 - y); if (same && r < 30) r = ry = Math.min(r, ry);   // so that the frame never cuts a light off square
    const f = this.shade('radial', '', [[0, hue, o], [0.42, hue, o * 0.4], [1, hue, 0]]);
    return `${f.def}<ellipse${live ? ' class="br"' : ''} cx="${n(x)}" cy="${n(y)}" rx="${n(r)}" ry="${n(ry)}" fill="${f.id}"/>`;
  }
  /** A line of light. */
  beam(d: string, hue: string, w = 0.9, o = 1) {
    return this.paint ? `<g fill="none" stroke-linecap="round" stroke-linejoin="round" opacity="${o}"><path d="${d}" stroke="rgb(${hue})" stroke-width="${n(w * 3)}" stroke-opacity=".28"/><path d="${d}" stroke="rgb(${mix(hue, WHITE, 0.45)})" stroke-width="${n(w)}"/></g>` : `<path class="f" d="${d}"/>`;
  }
  /** A gleam on glass, which only paint shows. */
  gleam(d: string, o = 0.5) { return this.paint ? `<path d="${d}" fill="#fff" fill-opacity="${o}"/>` : ''; }
  /** The side of a facet that is turned from the light, which only paint shows. */
  dark(d: string, o = 0.3) { return this.paint ? `<path d="${d}" fill="rgb(${NIGHT})" fill-opacity="${o}"/>` : ''; }
  /** A bubble of glass: clear in the middle, and deep and bright towards its rim. */
  bubble(x: number, y: number, r: number, hue: string) {
    if (!this.paint) return `<circle class="l" cx="${n(x)}" cy="${n(y)}" r="${n(r)}"/>`;
    const f = this.shade('radial', 'cx=".5" cy=".62" r=".62"', [[0, mix(hue, WHITE, 0.3), 0.75], [0.45, hue, 0.62], [0.78, mix(hue, NIGHT, 0.5), 0.86], [0.93, hue, 0.95], [1, mix(hue, WHITE, 0.55), 1]]);
    return `${f.def}<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="${f.id}" stroke="rgb(${mix(hue, WHITE, 0.62)})" stroke-width=".8"/>`;
  }
  letter(k: LetterId, x: number, y: number, size: number, hue: string) {
    const at = `transform="translate(${n(x)} ${n(y)}) scale(${n(size / 100)}) translate(-50 -50)"`;
    return this.paint ? `<path d="${SHAPES[k].d}" ${at} fill="rgb(${hue})"/>` : `<path class="t" d="${SHAPES[k].d}" ${at}/>`;
  }
  star(x: number, y: number, r: number) {
    const k = r * 0.12, d = `M${n(x)} ${n(y - r)}Q${n(x + k)} ${n(y - k)} ${n(x + r)} ${n(y)}Q${n(x + k)} ${n(y + k)} ${n(x)} ${n(y + r)}Q${n(x - k)} ${n(y + k)} ${n(x - r)} ${n(y)}Q${n(x - k)} ${n(y - k)} ${n(x)} ${n(y - r)}Z`;
    return this.glow(x, y, r * 1.7, PALE, 0.5) + `<path class="s" d="${d}"/>`;
  }
  dust(at: [number, number, number][]) { return at.map(([x, y, r]) => `<circle class="s" cx="${x}" cy="${y}" r="${r}"/>`).join(''); }
  /** The whole Tree, lit, with its first lamp at a point and at a given scale. */
  tree(x: number, y: number, k: number, r: number) {
    const at = (i: number): Pt => { const s = SEPHIROTH[i - 1]; return [x + (s.x - 150) * k, y + (s.y - SEPHIROTH[0].y) * k]; };
    return PATHS.map((q) => { const d = `M${p(at(q.from))}L${p(at(q.to))}`; return this.paint ? `<path d="${d}" stroke="rgb(${PALE})" stroke-opacity=".8" stroke-width=".55"/>` : `<path class="f" d="${d}"/>`; }).join('') + SEPHIROTH.map((s) => this.ball(...at(s.n), r, hueOf(s.n))).join('');
  }
}

const poly = (...q: Pt[]) => `M${q.map(p).join('L')}Z`, round = (x: number, y: number, r: number) => `M${n(x - r)} ${n(y)}a${n(r)} ${n(r)} 0 1 1 ${n(2 * r)} 0a${n(r)} ${n(r)} 0 1 1 ${n(-2 * r)} 0Z`;
const wedge = (x: number, y: number, R: number, r: number, a: number, b: number) => `M${p(pt(x, y, R, a))}A${R} ${R} 0 0 0 ${p(pt(x, y, R, b))}L${p(pt(x, y, r, b))}A${r} ${r} 0 0 1 ${p(pt(x, y, r, a))}Z`;
const slab = (x0: number, y0: number, x1: number, y1: number, r = 1.2) => `M${n(x0 + r)} ${y0}H${n(x1 - r)}Q${x1} ${y0} ${x1} ${n(y0 + r)}V${n(y1 - r)}Q${x1} ${y1} ${n(x1 - r)} ${y1}H${n(x0 + r)}Q${x0} ${y1} ${x0} ${n(y1 - r)}V${n(y0 + r)}Q${x0} ${y0} ${n(x0 + r)} ${y0}Z`;

/** One temple pillar, standing at `x`, and the colours of the three. */
const post = (k: Pen, x: number, hue: string) => `${k.glow(x, 74, 22, hue, 0.42, 66)}${k.glass(`M${x - 9} 34H${x + 9}L${x + 10} 118H${x - 10}Z`, hue, 0.96)}${[-4.5, 0, 4.5].map((d) => k.beam(`M${x + d} 38V114`, mix(hue, WHITE, 0.4), 0.3, 0.5)).join('')}${k.glass(`M${x - 9} 34C${x - 10} 29 ${x - 15} 27 ${x - 15} 21H${x + 15}C${x + 15} 27 ${x + 10} 29 ${x + 9} 34Z`, hue, 1)}${k.glass(slab(x - 16, 16, x + 16, 21), hue, 1)}${k.glass(slab(x - 13, 118, x + 13, 124), hue, 1)}${k.gleam(`M${x - 7} 36H${x - 5}L${x - 6} 116H${x - 8}Z`, 0.5)}`;
const POSTS: Record<PillarId, string> = { severity: '104,58,226', middle: '110,186,255', mercy: '218,226,250' };

export const SCENES: Record<string, (k: Pen) => string> = {
  // a seed of glass, with the whole Tree folded up inside it
  t1: (k) => `${k.glow(60, 80, 62, INDIGO, 0.5, 70, true)}${k.glass('M60 5C88 31 103 60 103 86C103 116 84 135 60 135C36 135 17 116 17 86C17 60 32 31 60 5Z', INDIGO, 0.5, 0.95)}${k.tree(60, 27, 0.196, 3.7)}
    ${k.gleam('M53 17C34 38 23 62 22.500 84C22.300 92 24 99 26.500 104C25.500 74 36 42 53 17Z', 0.34)}${k.beam('M60 135C60 140 58 143 53 146M60 135C61 140 65 143 70 145M60 135V148', hueOf(10), 0.8)}`,
  // a lantern set down on the ground: violet in the middle, orange and green at its sides, and the green earth beneath
  t2: (k) => `${k.glow(60, 78, 62, hueOf(9), 0.5, 66, true)}${k.glass('M2 134Q60 116 118 134Q60 152 2 134Z', hueOf(10), 0.92, 0.7)}${k.glow(60, 129, 40, WHITE, 0.4, 8)}
    ${k.beam('M60 20C46 20 42 8 60 5C78 8 74 20 60 20', SILVER, 1.1)}${k.glass('M52 20H68L72 27H48Z', SILVER, 1)}${k.glass('M48 27H72Q86 33 91 44H29Q34 33 48 27Z', SILVER, 1)}
    ${k.glass('M31 47H45L43 116H37Z', hueOf(8), 0.92)}${k.glass('M75 47H89L83 116H77Z', hueOf(7), 0.92)}${k.glass('M47.500 47H72.500L74.500 116H45.500Z', hueOf(9), 0.86)}${k.glow(60, 84, 21, WHITE, 0.95, 32, true)}${k.glass('M60 62C68 73 71 81 71 88C71 96 66 101 60 101C54 101 49 96 49 88C49 81 52 73 60 62Z', '236,220,255', 0.94, 1, true)}${k.glow(60, 89, 15, WHITE, 1, 19)}${k.glow(60, 91, 8, WHITE, 1, 11)}
    ${k.glass(slab(27, 43.5, 93, 47.5), SILVER, 1, 0.8, true)}${k.glass(slab(33, 116, 87, 120.5), SILVER, 1)}${k.glass('M37 120.500H83L88 127H32Z', SILVER, 1)}${k.gleam('M34 50H37.500L39.500 112H38.400Z', 0.5)}${k.gleam('M49.500 50H52L49.500 112H48Z', 0.42)}${k.dust([[14, 40, 0.7], [105, 30, 0.8], [18, 86, 0.6], [107, 82, 0.6], [98, 62, 0.5]])}`,
  // a burning sun: its rays run from the red of Geburah on one side to the blue of Chesed on the other
  t3: (k) => { const ray = (a: number, r: number, w: number, hue: string, o: number) => `${k.glass(poly(pt(60, 75, 17, a - w), pt(60, 75, r, a), pt(60, 75, 17, a + w)), hue, o, 0.75)}${k.dark(poly(pt(60, 75, 17, a), pt(60, 75, r, a), pt(60, 75, 17, a - w)), 0.42)}`, hue = (a: number) => { const t = (1 - Math.cos((a * Math.PI) / 180)) / 2; return t < 0.5 ? mix(hueOf(4), '186,64,232', t * 2) : mix('186,64,232', hueOf(5), t * 2 - 1); };
    return `${k.glow(26, 75, 46, hueOf(5), 0.5, 56)}${k.glow(94, 75, 46, hueOf(4), 0.55, 56)}${Array.from({ length: 12 }, (_, i) => ray(i * 30 + 15, 44, 12, hue(i * 30 + 15), 0.8)).join('')}${Array.from({ length: 12 }, (_, i) => ray(i * 30, i % 3 ? 51 : 58, 14, hue(i * 30), 1)).join('')}
    ${k.glow(60, 75, 36, '255,250,224', 0.9, 36, true)}${k.ball(60, 75, 20, '255,236,104', 0, 0.1)}${k.glow(60, 78, 17, '255,252,214', 0.85)}${k.gleam('M45 70C46 62 53 56.500 61 56.500C54 60 49 64 45 70Z', 0.8)}`; },
  // a crown of light with the three highest lamps set in it, over the empty ring of the gap
  t4: (k) => `${k.glow(60, 60, 62, '120,150,255', 0.5, 56, true)}${k.glass('M19 82L15 42L37 62L60 21L83 62L105 42L101 82Q60 70 19 82Z', '96,118,214', 0.4, 0.4, true)}${k.glass('M18 84L15 42L37 62L60 21L83 62L105 42L102 84Q60 96 18 84Z', '140,166,255', 0.8, 1)}
    ${k.dark('M15 42L18 84Q24 86 31 87.500ZM60 21L60 90Q71 90 81 88.300ZM105 42L102 84Q96 86 91 87Z', 0.3)}${k.gleam('M60 21L60 90Q49 90 39 88.300Z', 0.26)}${k.gleam('M15 42L37 62L31 87.500ZM105 42L83 62L91 87Z', 0.1)}${k.glass('M18 84Q60 96 102 84L101 95Q60 107 19 95Z', '190,206,255', 0.96, 1)}
    ${[34, 60, 86].map((x) => k.ball(x, x === 60 ? 97.5 : 94.6, 2.4, WHITE, 2)).join('')}${k.ball(15, 39, 6.2, hueOf(3))}${k.ball(105, 39, 6.2, hueOf(2))}${k.ball(60, 17, 8.6, hueOf(1))}
    ${k.glow(60, 129, 24, '110,96,240', 0.42)}<circle class="gap" cx="60" cy="129" r="10"/>${k.dust([[30, 20, 0.8], [91, 18, 0.7], [22, 122, 0.6], [99, 120, 0.7], [84, 136, 0.5], [36, 138, 0.5]])}`,
  // two temple pillars, dark and bright, and the way of light that runs up between them
  t5: (k) => {
    return `${k.glow(60, 70, 34, '110,186,255', 0.6, 76, true)}${k.glass('M55 14H65L74 128H46Z', '110,186,255', 0.34, 0.4, true)}${k.glass('M14 124H106L112 131H8Z', '132,140,236', 0.95)}${k.glass('M8 131H112L118 139H2Z', '104,108,214', 0.95)}${post(k, 25, POSTS.severity)}${post(k, 95, POSTS.mercy)}${([[1, 22], [6, 62], [9, 91], [10, 115]] as const).map(([i, y]) => k.ball(60, y, i === 6 ? 6.6 : 5.4, hueOf(i))).join('')}`; },
  // four worlds, each inside the last: fire, water, air, and the green earth in the middle of them all
  t6: (k) => `${k.glow(60, 78, 64, '150,90,255', 0.45, 70, true)}${WORLD_IDS.map((id, i) => { const r = [55, 41, 27.5, 14][i], y = 138 - i * 6 - r; return `${i < 3 ? k.bubble(60, y, r, worldHue(id)) : k.ball(60, y, r, worldHue(id), 1.9)}${k.gleam(`M${n(60 - r * 0.86)} ${n(y - r * 0.1)}A${n(r * 0.88)} ${n(r * 0.88)} 0 0 1 ${n(60 - r * 0.1)} ${n(y - r * 0.86)}A${n(r * 1.25)} ${n(r * 1.25)} 0 0 0 ${n(60 - r * 0.86)} ${n(y - r * 0.1)}Z`, 0.5)}`; }).join('')}${k.star(60, 14, 8)}`,
  // a scroll, opened at the three mother letters
  t7: (k) => `${k.glow(60, 75, 60, '40,200,196', 0.45, 72, true)}${k.glass('M25 21H95C92 40 98 60 95 78C92 96 97 112 95 129H25C28 110 22 92 25 74C28 56 23 40 25 21Z', '26,120,150', 0.86, 0.7)}${k.gleam('M29 25H36C33 45 38 58 35 76C32 94 37 108 34.500 126H29C31.500 108 26 92 29 74C32 56 27 40 29 25Z', 0.12)}
    ${k.beam('M88 26C85 42 91 60 88 78C85 96 90 110 88 125M32 26C35 42 29 60 32 78C35 96 30 110 32 125', '120,232,224', 0.35, 0.6)}${(['shin', 'mem', 'aleph'] as const).map((x, i) => `${k.glow(60, 44 + i * 31, 21, pathHue(LETTERS[x].n), 0.5, 16)}${k.letter(x, 60, 44 + i * 31, 27, mix(pathHue(LETTERS[x].n), WHITE, 0.3))}`).join('')}
    ${[17, 133].map((y) => `${k.glass(slab(19, y - 5, 101, y + 5, 4), SILVER, 1)}${k.ball(14, y, 4.6, '120,232,224', 0)}${k.ball(106, y, 4.6, '120,232,224', 0)}`).join('')}`,
  // the twelve single letters in a ring, each in the colour of its sign, about one white light
  t8: (k) => `${k.glow(60, 75, 66, '90,130,255', 0.4, 66, true)}${SINGLES.map((x, i) => k.glass(wedge(60, 75, 56, 33, 105 - i * 30 - 29, 105 - i * 30 - 1), pathHue(LETTERS[x].n), 0.92)).join('')}${SINGLES.map((x, i) => k.letter(x, ...pt(60, 75, 44.5, 90 - i * 30), 15, WHITE)).join('')}
    ${k.glass(round(60, 75, 29), '58,60,170', 0.6, 0.7, true)}${k.glow(60, 75, 27, WHITE, 0.6, 27, true)}${k.star(60, 75, 23)}${k.dark('M60 52Q57.200 72.200 60 75ZM83 75Q62.800 72.200 60 75ZM60 98Q62.800 77.800 60 75ZM37 75Q57.200 77.800 60 75Z', 0.28)}`,
  // a stairway of cards, winding up to a light
  t9: (k) => { const hues = [10, 7, 8, 9, 6, 5, 4, 3].map(hueOf), steps = hues.map((hue, i) => { const t = i / 7, w = 33 - 24 * Math.pow(t, 0.8), x = 60 + Math.sin(t * Math.PI * 1.9) * 25 * (1 - t * 0.5), y = 133 - 98 * Math.pow(t, 0.82), h = w * 0.42, q = (a: number, b: number): Pt => [x + a * w * (b < 0 ? 0.8 : 1), y + b * h]; return `${k.glow(x, y + h, w * 1.1, hue, 0.4, h * 1.2)}${k.glass(poly(q(-1, 0.62), q(1, 0.62), [x + w, y + h * 0.62 + w * 0.1], [x - w, y + h * 0.62 + w * 0.1]), mix(hue, NIGHT, 0.35), 1, 0.4, true)}${k.glass(poly(q(-1, -0.62), q(1, -0.62), q(1, 0.62), q(-1, 0.62)), hue, 0.96, 1)}${i < 6 ? `${k.beam(poly([x - w * 0.71, y - h * 0.44], [x + w * 0.71, y - h * 0.44], [x + w * 0.8, y + h * 0.42], [x - w * 0.8, y + h * 0.42]), WHITE, 0.3, 0.7)}<path class="s" d="${poly([x, y - h * 0.3], [x + w * 0.14, y], [x, y + h * 0.3], [x - w * 0.14, y])}"/>` : ''}`; });
    return `${k.glow(60, 40, 52, '190,196,255', 0.55, 40, true)}${steps.reverse().join('')}${k.ball(60, 17, 8, hueOf(1), 3.4)}${k.dust([[20, 26, 0.7], [101, 38, 0.8], [16, 66, 0.6], [108, 96, 0.6], [30, 48, 0.5]])}`; },
  // the Tree on its own hill, beneath a sky that holds the Sun, the Moon and the rising star
  t10: (k) => { const R = 55, y = 78, sky = `M${60 - R} 128V${y}A${R} ${R} 0 0 1 ${60 + R} ${y}V128Z`;
    return `${k.glow(60, 78, 64, INDIGO, 0.5, 72, true)}${k.glass(sky, '66,58,206', 0.62, 1)}${k.glow(60, 90, 38, '150,190,255', 0.5, 50)}${k.glass(`M${60 - R} 128V121Q60 101 ${60 + R} 121V128Q60 146 ${60 - R} 128Z`, hueOf(7), 0.95)}${k.tree(60, 46, 0.158, 3.1)}
    ${k.ball(24, 58, 6.6, '255,238,120', 2.6, 0.14)}${k.glass('M95 50A8 8 0 1 0 101.500 63.500A9.500 9.500 0 0 1 95 50Z', '226,232,255', 1, 1)}${k.star(60, 31, 6)}${k.dust([[38, 40, 0.7], [80, 38, 0.6], [16, 82, 0.6], [103, 84, 0.7], [30, 84, 0.5], [90, 100, 0.5]])}${k.gleam(`M${60 - R + 3} 100V${y}A${R - 3} ${R - 3} 0 0 1 34 34A62 62 0 0 0 ${60 - R + 6} 100Z`, 0.16)}`; },
};
const wrap = (c: string, s: string) => `<svg class="ly ks ${c}" viewBox="0 0 120 150" aria-hidden="true">${s}</svg>`;
/* made afresh each time, so that no two on a page share the names of their colours */
const drawn = (unit: string) => wrap('line', SCENES[unit](new Pen(false))), painted = (unit: string) => wrap('paint', SCENES[unit](new Pen(true)));
/** A unit's picture, painted to `share` of its height and in line above that. */
export const scene = (unit: string, share: number) => `<span class="ua k-ua${share >= 1 ? ' whole' : ''}" style="--ua:${share}" aria-hidden="true">${drawn(unit)}<span class="ua-in">${painted(unit)}</span></span>`;
/** The same picture once, small, for a folded unit: painted when the unit is finished. */
export const sceneSmall = (unit: string, whole: boolean) => (whole ? painted(unit) : drawn(unit));
/** One pillar by itself, in paint. */
export const pillarArt = (id: PillarId) => `<svg class="ka-p" viewBox="5 12 40 116" aria-hidden="true">${post(new Pen(true), 25, POSTS[id])}</svg>`;
