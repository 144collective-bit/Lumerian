// The strokes that the unit drawings share, in line (unitArt.ts) and in paint (unitPaint.ts). Angles run anticlockwise
// from the right, as they do on the wheel.
import { figSvg } from './figures';

export const n = (x: number) => String(Math.round(x * 100) / 100), rad = (a: number) => (a * Math.PI) / 180;
/** A point at an angle (0 to the right, 90 at the top) and a distance from a centre. */
export const pt = (cx: number, cy: number, r: number, a: number): [number, number] => [cx + r * Math.cos(rad(a)), cy - r * Math.sin(rad(a))];
export const p = (q: [number, number]) => `${n(q[0])} ${n(q[1])}`;
// l: a main line; f: a fine one; t: a tint that only light shows; k: a dark ground that hides what is behind; s: a star or a bead
export const line = (d: string, c = 'l') => `<path class="${c}" d="${d}"/>`;
export const disc = (x: number, y: number, r: number, c = 'l') => `<circle class="${c}" cx="${n(x)}" cy="${n(y)}" r="${n(r)}"/>`;
export const oval = (x: number, y: number, rx: number, ry: number, turn = 0, c = 'l') => `<ellipse class="${c}" cx="${n(x)}" cy="${n(y)}" rx="${n(rx)}" ry="${n(ry)}"${turn ? ` transform="rotate(${turn} ${n(x)} ${n(y)})"` : ''}/>`;
/** A four-pointed star. */
export const star = (x: number, y: number, r: number) => `<path class="s" d="M${n(x)} ${n(y - r)}Q${n(x + r * 0.12)} ${n(y - r * 0.12)} ${n(x + r)} ${n(y)}Q${n(x + r * 0.12)} ${n(y + r * 0.12)} ${n(x)} ${n(y + r)}Q${n(x - r * 0.12)} ${n(y + r * 0.12)} ${n(x - r)} ${n(y)}Q${n(x - r * 0.12)} ${n(y - r * 0.12)} ${n(x)} ${n(y - r)}Z"/>`;
export const spokes = (cx: number, cy: number, r0: number, r1: number, angles: number[], c = 'f') => line(angles.map((a) => `M${p(pt(cx, cy, r0, a))}L${p(pt(cx, cy, r1, a))}`).join(''), c);
export const every = (step: number, from = 0, to = 360) => Array.from({ length: Math.ceil((to - from) / step) }, (_, i) => from + i * step);
/** Part of a circle, from one angle round to another, anticlockwise. */
export const arc = (cx: number, cy: number, r: number, a: number, b: number, c = 'l') => line(`M${p(pt(cx, cy, r, a))}A${r} ${r} 0 ${b - a > 180 ? 1 : 0} 0 ${p(pt(cx, cy, r, b))}`, c);
export const figure = (sign: number, x: number, y: number, size: number) => `<g class="fig" transform="translate(${x} ${y}) scale(${size / 100})">${figSvg(sign, { art: true, lines: true }).replace(/^<svg[^>]*>|<\/svg>$/g, '')}</g>`;
/** Sun rays: long and short in turn. */
export const rays = (cx: number, cy: number, r: number, long: number, short: number, count: number) => line(every(360 / count).map((a, i) => { const w = 180 / count * 0.62, [x, y] = pt(cx, cy, r + (i % 2 ? short : long), a + 90); return `M${p(pt(cx, cy, r, a + 90 - w))}L${n(x)} ${n(y)}L${p(pt(cx, cy, r, a + 90 + w))}`; }).join(''));
