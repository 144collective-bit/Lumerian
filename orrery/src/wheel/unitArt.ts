// The drawing at the head of each unit of the Wheel: an instrument or a figure from an old star atlas, in clean gold line.
// It starts as plain line, and light rises through it from the ground up as the unit's lessons are done, as the tarot
// Path's drawings do (learn/unitArt.ts), whose rising mask it shares.
import '../learn/unitArt.css';
import { figSvg } from './figures';
import { litPath } from './orbs';

const n = (x: number) => String(Math.round(x * 100) / 100), rad = (a: number) => (a * Math.PI) / 180;
/** A point at an angle (0 to the right, 90 at the top) and a distance from a centre. */
const pt = (cx: number, cy: number, r: number, a: number): [number, number] => [cx + r * Math.cos(rad(a)), cy - r * Math.sin(rad(a))];
const p = (q: [number, number]) => `${n(q[0])} ${n(q[1])}`;
// l: a main line; f: a fine one; t: a tint that only light shows; k: a dark ground that hides what is behind; s: a star or a bead
const line = (d: string, c = 'l') => `<path class="${c}" d="${d}"/>`;
const disc = (x: number, y: number, r: number, c = 'l') => `<circle class="${c}" cx="${n(x)}" cy="${n(y)}" r="${n(r)}"/>`;
const oval = (x: number, y: number, rx: number, ry: number, turn = 0, c = 'l') => `<ellipse class="${c}" cx="${n(x)}" cy="${n(y)}" rx="${n(rx)}" ry="${n(ry)}"${turn ? ` transform="rotate(${turn} ${n(x)} ${n(y)})"` : ''}/>`;
/** A four-pointed star. */
const star = (x: number, y: number, r: number) => `<path class="s" d="M${n(x)} ${n(y - r)}Q${n(x + r * 0.12)} ${n(y - r * 0.12)} ${n(x + r)} ${n(y)}Q${n(x + r * 0.12)} ${n(y + r * 0.12)} ${n(x)} ${n(y + r)}Q${n(x - r * 0.12)} ${n(y + r * 0.12)} ${n(x - r)} ${n(y)}Q${n(x - r * 0.12)} ${n(y - r * 0.12)} ${n(x)} ${n(y - r)}Z"/>`;
const spokes = (cx: number, cy: number, r0: number, r1: number, angles: number[], c = 'f') => line(angles.map((a) => `M${p(pt(cx, cy, r0, a))}L${p(pt(cx, cy, r1, a))}`).join(''), c);
const every = (step: number, from = 0, to = 360) => Array.from({ length: Math.ceil((to - from) / step) }, (_, i) => from + i * step);
/** Part of a circle, from one angle round to another, anticlockwise. */
const arc = (cx: number, cy: number, r: number, a: number, b: number, c = 'l') => line(`M${p(pt(cx, cy, r, a))}A${r} ${r} 0 ${b - a > 180 ? 1 : 0} 0 ${p(pt(cx, cy, r, b))}`, c);
const figure = (sign: number, x: number, y: number, size: number) => `<g class="fig" transform="translate(${x} ${y}) scale(${size / 100})">${figSvg(sign, { art: true, lines: true }).replace(/^<svg[^>]*>|<\/svg>$/g, '')}</g>`;
/** Sun rays: long and short in turn. */
const rays = (cx: number, cy: number, r: number, long: number, short: number, count: number) => line(every(360 / count).map((a, i) => { const w = 180 / count * 0.62, [x, y] = pt(cx, cy, r + (i % 2 ? short : long), a + 90); return `M${p(pt(cx, cy, r, a + 90 - w))}L${n(x)} ${n(y)}L${p(pt(cx, cy, r, a + 90 + w))}`; }).join(''));

/** The band of six signs that arches over one half of the zodiac or lies beneath the other. */
const half = (cy: number, from: number) => arc(60, cy, 52, from, from + 180) + arc(60, cy, 46, from, from + 180, 'f') + spokes(60, cy, 46, 52, every(30, from, from + 181)) + every(30, from + 15, from + 180).map((a) => { const [x, y] = pt(60, cy, 49, a); return disc(x, y, 1.1, 's'); }).join('');
const DRAW: Record<string, () => string> = {
  // an armillary sphere on its stand
  a1: () => `${disc(60, 58, 45, 't')}<g transform="rotate(-23 60 58)">${line('M60 5V111', 'f')}${oval(60, 58, 41, 11)}${oval(60, 40, 36.8, 9, 0, 'f')}${oval(60, 76, 36.8, 9, 0, 'f')}<g transform="rotate(23 60 58)">${oval(60, 58, 41, 15, 0)}${oval(60, 58, 41, 11.500, 0, 'f')}</g>${oval(60, 58, 15, 41, 0, 'f')}${disc(60, 5.500, 1.8, 's')}${disc(60, 110.500, 1.8, 's')}</g>
    ${disc(60, 58, 45)}${disc(60, 58, 41.500, 'f')}${spokes(60, 58, 41.500, 45, every(10))}${disc(60, 58, 5.500, 'k')}${disc(60, 58, 5.500)}${line('M54.500 58H65.500M60 52.500V63.500', 'f')}
    ${line('M56.500 103V110Q52 113 56 118Q58 121 57 130M63.500 103V110Q68 113 64 118Q62 121 63 130')}${line('M54 110H66M55.500 118H64.500', 'f')}${line('M57 130Q54 137 41 139V143H79V139Q66 137 63 130Z')}`,
  // the lion beneath the first six signs, and the scales above the other six
  a2: () => `${half(66, 0)}${line('M4 66H12M108 66H116', 'f')}${figure(4, 3, 41, 113)}${star(60, 6, 5)}`,
  a3: () => `${figure(6, -5, -2, 128)}${half(86, 180)}${line('M4 86H12M108 86H116', 'f')}${star(60, 145, 4)}`,
  // the planets on their rounds
  a4: () => `<g transform="rotate(-24 60 75)">${[17, 29, 42, 56].map((r, i) => oval(60, 75, r, r * 0.56, 0, i % 2 ? 'f' : 'l')).join('')}</g>${rays(60, 75, 7, 6, 3.500, 16)}${disc(60, 75, 6.500, 'k')}${disc(60, 75, 6.500, 't')}${disc(60, 75, 6.500)}
    ${([[17, 200, 2.4], [29, 62, 3.4], [42, 318, 4.6], [56, 140, 6.2]] as const).map(([r, a, s], i) => { const c = Math.cos(rad(a)) * r, d = -Math.sin(rad(a)) * r * 0.56, t = rad(-24), x = 60 + c * Math.cos(t) - d * Math.sin(t), y = 75 + c * Math.sin(t) + d * Math.cos(t); return (i === 3 ? `<g transform="rotate(-18 ${n(x)} ${n(y)})">${line(`M${n(x - 12)} ${n(y)}A12 3.600 0 0 1 ${n(x + 12)} ${n(y)}`)}${disc(x, y, s, 'k')}${disc(x, y, s, 't')}${disc(x, y, s)}${line(`M${n(x - 12)} ${n(y)}A12 3.600 0 0 0 ${n(x + 12)} ${n(y)}`)}</g>` : disc(x, y, s, 'k') + disc(x, y, s, 't') + disc(x, y, s) + (s > 4 ? line(`M${n(x - s * 0.95)} ${n(y - 1.2)}H${n(x + s * 0.95)}M${n(x - s * 0.95)} ${n(y + 1.4)}H${n(x + s * 0.95)}`, 'f') : '')); }).join('')}${star(96, 22, 4.500)}${star(22, 128, 4)}${disc(103, 118, 0.9, 's')}${disc(16, 30, 0.9, 's')}`,
  // the Moon tonight, with the month beneath it
  a5: () => { const cx = 60, cy = 58; return `${disc(cx, cy, 46, 'f')}${spokes(cx, cy, 46, 49, every(12))}${disc(cx, cy, 49)}<path class="t" d="${litPath(cx, cy, 34, 68)}"/><path class="l" d="${litPath(cx, cy, 34, 68)}"/>${line(`M${cx} ${cy - 34}A34 34 0 0 0 ${cx} ${cy + 34}`, 'f dash')}${disc(cx + 24, cy - 8, 3, 'f')}${disc(cx + 27, cy + 7, 2, 'f')}${disc(cx + 19, cy + 18, 2.6, 'f')}${star(44, 46, 5)}${disc(52, 70, 0.9, 's')}${disc(38, 64, 0.9, 's')}
    ${line('M12 116Q60 150 108 116', 'f')}${[45, 90, 135, 180, 225, 270, 315].map((e, i) => { const t = (i + 0.5) / 7, x = 12 + 96 * t, y = 116 + 2 * t * (1 - t) * 34; return `${disc(x, y, 5.4, 'k')}<path class="s" d="${litPath(+n(x), +n(y), 5.4, e)}"/>${disc(x, y, 5.4, 'l')}`; }).join('')}`; },
  // five planets, and the angles between them
  a6: () => { const cx = 60, cy = 75, r = 45, at = [90, 210, 330, 0, 150]; return `${disc(cx, cy, 53)}${disc(cx, cy, 49, 'f')}${spokes(cx, cy, 49, 53, every(30))}${spokes(cx, cy, 49, 51, every(6))}${line(`M${p(pt(cx, cy, r, 90))}L${p(pt(cx, cy, r, 210))}L${p(pt(cx, cy, r, 330))}Z`, 't')}${line(`M${p(pt(cx, cy, r, 90))}L${p(pt(cx, cy, r, 210))}L${p(pt(cx, cy, r, 330))}Z`)}${line(`M${p(pt(cx, cy, r, 90))}L${p(pt(cx, cy, r, 0))}M${p(pt(cx, cy, r, 330))}L${p(pt(cx, cy, r, 150))}M${p(pt(cx, cy, r, 150))}L${p(pt(cx, cy, r, 90))}M${p(pt(cx, cy, r, 210))}L${p(pt(cx, cy, r, 150))}`, 'f')}${at.map((a, i) => { const [x, y] = pt(cx, cy, r, a), s = i ? 4 : 5; return disc(x, y, s, 'k') + disc(x, y, s, 't') + disc(x, y, s) + disc(x, y, 1.3, 's'); }).join('')}${star(60, 12, 5)}${star(60, 139, 3.500)}`; },
  // the horizon, with the six houses beneath it and the Sun about to rise
  a7: () => `${line('M4 60H116')}${arc(60, 60, 18, 0, 180)}<path class="t" d="M42 60A18 18 0 0 1 78 60Z"/>${line(every(22.5, 22.5, 180).map((a, i) => `M${p(pt(60, 60, 23, a))}L${p(pt(60, 60, i % 2 ? 38 : 31, a))}`).join(''), 'l')}
    ${[52, 47].map((r, i) => arc(60, 60, r, 180, 360, i ? 'f' : 'l')).join('')}${arc(60, 60, 20, 180, 360, 'f')}${spokes(60, 60, 20, 52, every(30, 210, 360), 'l')}${line('M8 60A52 52 0 0 0 112 60H80A20 20 0 0 1 40 60Z', 't')}${every(30, 195, 360).map((a) => { const [x, y] = pt(60, 60, 34, a); return star(x, y, 3.2); }).join('')}${star(60, 128, 4.500)}${disc(46, 125, 0.9, 's')}${disc(74, 125, 0.9, 's')}`,
  // the horizon again, with the other six above it and still water below
  a8: () => `${line('M4 86H116')}${[52, 47].map((r, i) => arc(60, 86, r, 0, 180, i ? 'f' : 'l')).join('')}${arc(60, 86, 20, 0, 180, 'f')}${spokes(60, 86, 20, 52, every(30, 30, 180), 'l')}${line('M8 86A52 52 0 0 1 112 86H80A20 20 0 0 0 40 86Z', 't')}${every(30, 15, 180).map((a) => { const [x, y] = pt(60, 86, 34, a); return star(x, y, 3.2); }).join('')}<path class="s" d="${litPath(60, 76, 6, 70)}"/>${star(60, 20, 6)}${disc(44, 25, 0.9, 's')}${disc(76, 25, 0.9, 's')}
    ${([[94, 14, 106], [102, 24, 96], [110, 34, 86], [118, 44, 76], [126, 52, 68]] as const).map(([y, a, b], i) => line(`M${a} ${y}Q${n(a + (b - a) / 4)} ${n(y - 2.6)} ${n((a + b) / 2)} ${y}T${b} ${y}`, i % 2 ? 'f' : 'l')).join('')}`,
  // the Sun, the Moon and the sign coming up over the horizon
  a9: () => `${line('M60 44L25 104L95 104Z', 'f')}${rays(60, 42, 15, 14, 8, 24)}${disc(60, 42, 14, 'k')}${disc(60, 42, 14, 't')}${disc(60, 42, 14)}${disc(60, 42, 10.500, 'f')}${disc(60, 42, 1.6, 's')}
    ${disc(25, 104, 17, 'k')}${disc(25, 104, 17)}<path class="t" d="${litPath(25, 104, 13, 72)}"/><path class="l" d="${litPath(25, 104, 13, 72)}"/>${disc(20, 101, 0.9, 's')}
    ${disc(95, 104, 17, 'k')}${disc(95, 104, 17)}${line('M81 110H109')}${arc(95, 110, 6.500, 0, 180)}<path class="t" d="M88.500 110A6.500 6.500 0 0 1 101.500 110Z"/>${spokes(95, 110, 9, 13, every(36, 18, 180), 'l')}${line('M85 114H105M89 117.500H101', 'f')}${star(60, 116, 5)}${star(60, 134, 3)}`,
  // an astrolabe: every part in its place
  a10: () => { const cx = 60, cy = 86; return `${disc(60, 9, 5)}${line('M60 14V19')}${line('M46 41Q50 32 54 31Q53 22 60 19Q67 22 66 31Q70 32 74 41')}${disc(60, 28, 2, 's')}${disc(cx, cy, 50, 't')}${disc(cx, cy, 50)}${disc(cx, cy, 45, 'f')}${spokes(cx, cy, 45, 50, every(30), 'l')}${spokes(cx, cy, 47.500, 50, every(6))}
    ${disc(cx, cy, 41)}${disc(cx, cy - 13, 26)}${disc(cx, cy - 13, 22.500, 'f')}${spokes(cx, cy - 13, 22.500, 26, every(30))}${arc(cx, cy + 41, 41, 34, 146, 'f')}${arc(cx, cy + 58, 41, 57, 123, 'f')}${line(`M${p(pt(cx, cy, 47, 128))}L${p(pt(cx, cy, 47, 308))}`)}${line(`M${p(pt(cx, cy, 44, 124))}L${p(pt(cx, cy, 44, 132))}M${p(pt(cx, cy, 44, 304))}L${p(pt(cx, cy, 44, 312))}`)}${disc(cx, cy, 4, 'k')}${disc(cx, cy, 4)}${disc(cx, cy, 1.4, 's')}${star(cx - 27, cy + 14, 5)}${star(cx + 30, cy - 8, 4)}${star(cx + 4, cy - 24, 4)}${star(cx - 6, cy + 31, 3.500)}`; },
};
const kept = new Map<string, string>();
const svg = (unit: string, c: string) => { let s = kept.get(unit); if (s == null) { s = DRAW[unit]?.() ?? ''; kept.set(unit, s); } return `<svg class="ly ${c}" viewBox="0 0 120 150" aria-hidden="true">${s}</svg>`; };
/** A unit's drawing, with light risen to `share` of its height. */
export const skyArt = (unit: string, share: number) => `<span class="ua sky-ua${share >= 1 ? ' whole' : ''}" style="--ua:${share}" aria-hidden="true">${svg(unit, 'line')}<span class="ua-in">${svg(unit, 'lit')}</span></span>`;
/** The same drawing once, small, for a folded unit. */
export const skyArtSmall = (unit: string) => svg(unit, 'lit');
