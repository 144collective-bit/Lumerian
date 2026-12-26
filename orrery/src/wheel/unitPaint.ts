// The ten unit pictures in paint: brushed silver, night glass and the painted globes, laid over the very lines of
// unitArt.ts, so that the paint can rise through the drawing without anything moving. No gold: the metal is silver, and
// the colours are those of the four elements, as on the wheel, and of the planets.
import { FIGS } from './figures';
import { PAINT, earthGlobe, globe, nextId, soft } from './globes';
import { moonAt } from './orbs';
import { every, figure, n, p, pt, rad, star } from './strokes';

interface Kit { /** Silver, for a stroke or a fill. */ silver: string; /** The same in shadow. */ dim: string; /** Night glass. */ glass: string; /** Silver on something round and upright. */ turned: string; defs: string }
/** The materials of one picture. `cx`, `cy` and `r` are the middle and the size of the thing pictured. */
function kit(cx = 60, cy = 75, r = 50): Kit {
  const id = nextId(), u = 'gradientUnits="userSpaceOnUse"', st = (o: number, c: string, a = 1) => `<stop offset="${o}" stop-color="${c}"${a < 1 ? ` stop-opacity="${a}"` : ''}/>`;
  return { silver: `url(#${id}s)`, dim: `url(#${id}d)`, glass: `url(#${id}g)`, turned: `url(#${id}t)`, defs: `<defs>
    <linearGradient id="${id}s" ${u} x1="${cx - r}" y1="${cy - r}" x2="${cx + r}" y2="${cy + r}">${st(0, '#ffffff')}${st(0.2, '#cdd6f2')}${st(0.38, '#8c99c8')}${st(0.5, '#eef2ff')}${st(0.66, '#a3afd8')}${st(0.84, '#6874a8')}${st(1, '#b9c4ea')}</linearGradient>
    <linearGradient id="${id}d" ${u} x1="${cx - r}" y1="${cy - r}" x2="${cx + r}" y2="${cy + r}">${st(0, '#8e9aca')}${st(0.5, '#5f6ba2')}${st(1, '#424c80')}</linearGradient>
    <linearGradient id="${id}t" ${u} x1="${cx - 19}" y1="0" x2="${cx + 19}" y2="0">${st(0, '#5a659a')}${st(0.3, '#c3cdee')}${st(0.42, '#ffffff')}${st(0.56, '#a6b2dc')}${st(0.8, '#56618f')}${st(1, '#39426f')}</linearGradient>
    <radialGradient id="${id}g" ${u} cx="${n(cx - r * 0.3)}" cy="${n(cy - r * 0.36)}" r="${n(r * 1.42)}">${st(0, '#7f90ec', 0.62)}${st(0.34, '#3a479f', 0.62)}${st(0.72, '#161d55', 0.82)}${st(1, '#0a0e33', 0.94)}</radialGradient></defs>` };
}
/** A flat ring of metal between two sizes, with a bright edge and a dark one. */
const hoop = (k: Kit, x: number, y: number, R: number, r: number) => `<path d="M${n(x - R)} ${y}a${R} ${R} 0 1 0 ${n(2 * R)} 0a${R} ${R} 0 1 0 ${n(-2 * R)} 0ZM${n(x - r)} ${y}a${r} ${r} 0 1 0 ${n(2 * r)} 0a${r} ${r} 0 1 0 ${n(-2 * r)} 0Z" fill="${k.silver}" fill-rule="evenodd"/>${edge(x, y, R, 0.9)}${edge(x, y, r, 0.45)}`;
const edge = (x: number, y: number, r: number, o: number) => `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="none" stroke="#fff" stroke-opacity="${o}" stroke-width=".35"/>`;
const fill = (x: number, y: number, r: number, f: string, o = 1) => `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="${f}"${o < 1 ? ` fill-opacity="${o}"` : ''}/>`;
/** A path as a rod of metal: a dark side, the silver, and a thread of light along it. */
const rod = (d: string, w: number, f: string, o = 1) => `<g fill="none" stroke-linecap="round" stroke-linejoin="round" opacity="${o}"><path d="${d}" stroke="#0b1036" stroke-width="${n(w + 0.7)}" stroke-opacity=".6"/><path d="${d}" stroke="${f}" stroke-width="${n(w)}"/><path d="${d}" stroke="#fff" stroke-opacity=".7" stroke-width="${n(w * 0.24)}"/></g>`;
const ink = (d: string, rgb: string, w: number, o = 1) => `<path d="${d}" fill="none" stroke="rgb(${rgb})" stroke-opacity="${o}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
/** One half of an oval: the far side, which is the upper, or the near one. */
const halfOval = (x: number, y: number, rx: number, ry: number, near: boolean) => `M${n(x - rx)} ${n(y)}A${n(rx)} ${n(ry)} 0 0 ${near ? 0 : 1} ${n(x + rx)} ${n(y)}`;
/** A soft light. */
const glow = (x: number, y: number, r: number, rgb: string, o: number, ry = r) => { const id = nextId(); return `<radialGradient id="${id}"><stop offset="0" stop-color="rgb(${rgb})" stop-opacity="${o}"/><stop offset=".45" stop-color="rgb(${rgb})" stop-opacity="${n(o * 0.36)}"/><stop offset="1" stop-color="rgb(${rgb})" stop-opacity="0"/></radialGradient><ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(r)}" ry="${n(ry)}" fill="url(#${id})"/>`; };
const lit = (x: number, y: number, r: number) => glow(x, y, r * 1.9, '176,192,255', 0.55) + star(x, y, r);
const bead = (x: number, y: number, r: number) => `${glow(x, y, r * 4, '190,204,255', 0.6)}${fill(x, y, r, '#fff')}`;
const dust = (at: [number, number, number][]) => at.map(([x, y, r]) => fill(x, y, r, '#dfe6ff', 0.75)).join('');
/** One of the painted globes, set at a point with a given size of disc. */
const HOME: Record<number, [number, number, number]> = { 0: [50, 50, 20.5], 4: [50, 51, 21], 5: [50, 50, 29], 6: [50, 50, 19.5], 8: [50, 51, 22] };
const orb = (i: number, x: number, y: number, r: number) => { const [a, b, c] = HOME[i], s = r / c; return `<g class="ob-l pt" transform="translate(${n(x - a * s)} ${n(y - b * s)}) scale(${n(s)})">${PAINT[i]()}</g>`; };
const luna = (x: number, y: number, r: number, e: number, plain = false) => `<g class="ob-l pt">${moonAt(x, y, r, e, plain)}</g>`;

/** Fire, earth, air and water, as deep glass. */
const EL = ['196,92,84', '92,150,112', '142,134,214', '62,126,206'];
const wedge = (cx: number, cy: number, R: number, r: number, a: number, b: number) => `M${p(pt(cx, cy, R, a))}A${R} ${R} 0 0 0 ${p(pt(cx, cy, R, b))}L${p(pt(cx, cy, r, b))}A${r} ${r} 0 0 1 ${p(pt(cx, cy, r, a))}Z`;
/** Six panes of coloured glass, side by side, from an angle round. */
const panes = (cx: number, cy: number, R: number, r: number, from: number, first: number, o: number) => every(30, from, from + 180).map((a, i) => `<path d="${wedge(cx, cy, R, r, a, a + 30)}" fill="rgb(${EL[(first + i) % 4]})" fill-opacity="${o}"/>`).join('');
/** Half a flat ring of metal. */
const halfHoop = (k: Kit, cx: number, cy: number, R: number, r: number, from: number) => `<path d="${wedge(cx, cy, R, r, from, from + 90)}${wedge(cx, cy, R, r, from + 90, from + 180)}" fill="${k.silver}"/><g fill="none" stroke="#fff" stroke-width=".35" stroke-opacity=".8">${[R, r].map((q) => `<path d="M${p(pt(cx, cy, q, from))}A${q} ${q} 0 0 0 ${p(pt(cx, cy, q, from + 180))}"/>`).join('')}</g>`;
/** The six signs of one half of the wheel, in the colours of their elements, set in silver. */
const signs = (k: Kit, cy: number, from: number, first: number) => `${panes(60, cy, 52, 46, from, first, 0.78)}<g fill="none" stroke="${k.silver}">${[52.4, 45.6].map((q) => `<path d="M${p(pt(60, cy, q, from))}A${q} ${q} 0 0 0 ${p(pt(60, cy, q, from + 180))}" stroke-width="1.3"/>`).join('')}${every(30, from, from + 181).map((a) => `<path d="M${p(pt(60, cy, 45.6, a))}L${p(pt(60, cy, 52.4, a))}" stroke-width=".9"/>`).join('')}</g>${every(30, from + 15, from + 180).map((a) => bead(...pt(60, cy, 49, a), 0.95)).join('')}`;
/** A figure of the sky in silver line, with moonlight in it and its stars alight and joined. */
/* `cx` and `cy` say where in the figure, on its own field of 100, the light is strongest */
const alight = (sign: number, x: number, y: number, size: number, cx: number, cy: number) => {
  const id = nextId(), s = size / 100, stars = FIGS[sign]!.stars;
  return `<defs><radialGradient id="${id}" gradientUnits="userSpaceOnUse" cx="${cx}" cy="${cy}" r="52"><stop offset="0" stop-color="#eef2ff" stop-opacity=".66"/><stop offset=".45" stop-color="#a3b2f8" stop-opacity=".42"/><stop offset="1" stop-color="#6474d6" stop-opacity=".2"/></radialGradient></defs>
    <g class="moonlit" style="--wash:url(#${id})">${figure(sign, x, y, size)}</g>${stars.map(([a, b, m]) => glow(x + a * s, y + b * s, m < 3 ? 6 : 4, '200,212,255', 0.7)).join('')}`;
};

export const UNIT_PAINT: Record<string, () => string> = {
  // an armillary sphere in silver, with the Earth in the middle of it
  a1: () => {
    const k = kit(60, 58, 46), T = 'transform="rotate(-23 60 58)"', rings = (near: boolean) => { const f = near ? k.silver : k.dim, o = near ? 1 : 0.85; return `<g ${T}>${rod(halfOval(60, 40, 36.8, 9, near), 0.9, f, o)}${rod(halfOval(60, 76, 36.8, 9, near), 0.9, f, o)}${rod(near ? 'M60 17A15 41 0 0 0 60 99' : 'M60 17A15 41 0 0 1 60 99', 0.9, f, o)}${rod(halfOval(60, 58, 41, 11, near), 1.8, f, o)}</g>${rod(halfOval(60, 58, 41, 15, near), 3, f, o)}${near ? ink(halfOval(60, 58, 41, 15, true), '20,27,82', 0.5, 0.5) : ''}`; };
    return `${k.defs}${glow(60, 58, 60, '120,140,255', 0.4)}${fill(60, 58, 43, k.glass)}${dust([[36, 36, 0.5], [82, 34, 0.6], [44, 84, 0.5], [78, 84, 0.45], [30, 62, 0.4], [70, 26, 0.4]])}<g ${T}>${rod('M60 5V111', 1, k.silver)}</g>${rings(false)}${glow(60, 58, 17, '130,180,255', 0.7)}<g class="ob-l pt">${earthGlobe(60, 58, 8.5)}</g>${rings(true)}
      ${hoop(k, 60, 58, 45.6, 41.4)}${ink(every(10).map((a) => `M${p(pt(60, 58, a % 30 ? 43.6 : 42.2, a))}L${p(pt(60, 58, 45, a))}`).join(''), '28,35,92', 0.45, 0.8)}<g ${T}>${bead(60, 5.5, 2)}${bead(60, 110.5, 2)}</g><path d="M27 34A41 41 0 0 1 51 18Q36 25 27 34Z" fill="#fff" fill-opacity=".34"/>
      <g fill="${k.turned}"><path d="M56 103.5V110Q52 113 56 118Q58 121 57 130H63Q62 121 64 118Q68 113 64 110V103.5Q60 104.6 56 103.5Z"/><path d="M57 130Q54 137 41 139V143.500H79V139Q66 137 63 130Z"/></g>${rod('M54 110H66', 1.6, k.turned)}${rod('M55 118.5H65', 1.1, k.turned)}${rod('M41 139.5Q60 142 79 139.5', 0.6, k.silver)}`;
  },
  // the lion beneath the first six signs, and the scales above the other six
  a2: () => { const k = kit(60, 60, 54); return `${k.defs}${glow(60, 104, 62, '130,150,255', 0.42, 44)}${glow(62, 136, 50, '170,186,255', 0.4, 6)}${signs(k, 66, 0, 0)}${rod('M4 66H12M108 66H116', 1.1, k.silver)}${alight(4, 3, 41, 113, 66, 26)}${lit(60, 6, 5)}`; },
  a3: () => { const k = kit(60, 90, 54); return `${k.defs}${glow(60, 62, 62, '130,150,255', 0.42, 52)}${signs(k, 86, 180, 2)}${rod('M4 86H12M108 86H116', 1.1, k.silver)}${alight(6, -5, -2, 128, 44, 60)}${lit(60, 145, 4)}`; },
  // the planets on their rounds, each at the place it has in the drawing
  a4: () => {
    const k = kit(60, 75, 58), T = 'transform="rotate(-24 60 75)"', R = [17, 29, 42, 56], at = (r: number, a: number): [number, number] => { const c = Math.cos(rad(a)) * r, d = -Math.sin(rad(a)) * r * 0.56, t = rad(-24); return [60 + c * Math.cos(t) - d * Math.sin(t), 75 + c * Math.sin(t) + d * Math.cos(t)]; };
    const way = (near: boolean) => `<g ${T}>${R.map((r, i) => rod(halfOval(60, 75, r, r * 0.56, near), i % 2 ? 0.6 : 0.95, near ? k.silver : k.dim, near ? 0.95 : 0.8)).join('')}</g>`;
    const [a, b] = [at(17, 200), at(29, 62)], [c, d] = [at(42, 318), at(56, 140)];
    return `${k.defs}<g ${T}><ellipse cx="60" cy="75" rx="56" ry="31.36" fill="${k.glass}" fill-opacity=".5"/></g>${way(false)}${glow(60, 75, 34, '255,232,214', 0.34)}${orb(0, 60, 75, 7.6)}${way(true)}
      ${globe({ cx: b[0], cy: b[1], r: 3.9, tone: ['255,246,240', '236,200,196', '140,98,122'] })}${globe({ cx: a[0], cy: a[1], r: 2.9, tone: ['238,238,244', '168,170,190', '84,88,120'] })}${orb(5, c[0], c[1], 6.4)}${orb(6, d[0], d[1], 7)}${lit(96, 22, 4.5)}${lit(22, 128, 4)}${bead(103, 118, 0.8)}${bead(16, 30, 0.8)}${dust([[40, 20, 0.5], [84, 134, 0.5], [110, 58, 0.4], [8, 74, 0.45]])}`;
  },
  // the Moon tonight in a ring of silver, with the month hung beneath it
  a5: () => {
    const k = kit(60, 58, 49), chain = [45, 90, 135, 180, 225, 270, 315].map((e, i) => { const t = (i + 0.5) / 7; return [12 + 96 * t, 116 + 2 * t * (1 - t) * 34, e] as const; });
    return `${k.defs}${glow(60, 58, 62, '130,150,255', 0.4)}${fill(60, 58, 47, k.glass)}${dust([[24, 40, 0.6], [30, 86, 0.5], [92, 90, 0.5], [60, 17, 0.5], [97, 40, 0.6], [19, 62, 0.4], [44, 98, 0.45]])}${glow(60, 58, 45, '200,212,255', 0.42)}${luna(60, 58, 34, 68)}${hoop(k, 60, 58, 49.6, 45.6)}${ink(every(12).map((a) => `M${p(pt(60, 58, a % 36 ? 47.2 : 46.2, a))}L${p(pt(60, 58, 49, a))}`).join(''), '28,35,92', 0.45, 0.8)}
      ${rod('M12 116Q60 150 108 116', 0.7, k.silver)}${chain.map(([x, y, e]) => `${glow(x, y, 10, '180,196,255', e === 180 ? 0.7 : 0.3)}${luna(+n(x), +n(y), 5.6, e, true)}`).join('')}`;
  },
  // five planets, and the angles between them in their own colours: blue for those that flow, red for those that test
  a6: () => {
    const cx = 60, cy = 75, r = 45, k = kit(cx, cy, 53), P = (a: number) => p(pt(cx, cy, r, a)), id = nextId(), beam = (d: string, rgb: string, w: number) => soft(d, rgb, w * 3.4, 0.3, 4) + ink(d, rgb, w) + ink(d, '255,255,255', w * 0.3, 0.75);
    const [x1, y1] = pt(cx, cy, r, 90), [x2, y2] = pt(cx, cy, r, 210), [x3, y3] = pt(cx, cy, r, 330), [x4, y4] = pt(cx, cy, r, 0), [x5, y5] = pt(cx, cy, r, 150);
    return `${k.defs}<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b6dcff" stop-opacity=".5"/><stop offset="1" stop-color="#3f86d8" stop-opacity=".16"/></linearGradient></defs>${glow(cx, cy, 62, '120,140,255', 0.36)}${fill(cx, cy, 50, k.glass)}${dust([[40, 60, 0.5], [84, 92, 0.5], [66, 112, 0.45], [82, 50, 0.4], [30, 92, 0.4]])}<path d="M${P(90)}L${P(210)}L${P(330)}Z" fill="url(#${id})"/>
      ${beam(`M${P(150)}L${P(90)}M${P(210)}L${P(150)}`, '120,190,240', 0.55)}${beam(`M${P(90)}L${P(0)}M${P(330)}L${P(150)}`, '240,124,104', 0.6)}${beam(`M${P(90)}L${P(210)}L${P(330)}Z`, '132,200,246', 1)}${hoop(k, cx, cy, 53.6, 48.8)}${ink(every(6).map((a) => `M${p(pt(cx, cy, a % 30 ? 51.4 : 49.4, a))}L${p(pt(cx, cy, 53, a))}`).join(''), '28,35,92', 0.45, 0.8)}
      ${orb(0, x1, y1, 6)}${orb(4, x2, y2, 6)}${orb(5, x3, y3, 6.6)}${orb(8, x4, y4, 5.4)}${glow(x5, y5, 11, '200,212,255', 0.5)}${luna(+n(x5), +n(y5), 5.6, 230)}${lit(60, 11, 5)}${lit(60, 139, 3.5)}`;
  },
  // the Sun coming over the horizon, with the six houses in coloured glass beneath it
  a7: () => {
    const k = kit(60, 75, 54), id = nextId();
    return `${k.defs}<defs><clipPath id="${id}"><path d="M-20 -20H140V59.600H-20Z"/></clipPath></defs><g clip-path="url(#${id})">${glow(60, 60, 62, '255,214,196', 0.4, 46)}${orb(0, 60, 60, 18)}</g>${glow(60, 60, 58, '255,226,208', 0.5, 3)}
      <path d="M8 60A52 52 0 0 0 112 60Z" fill="${k.glass}"/>${panes(60, 60, 47, 20, 180, 0, 0.5)}<path d="M40 60A20 20 0 0 0 80 60Z" fill="#0a0e33" fill-opacity=".85"/>${glow(60, 61, 17, '255,220,200', 0.4, 9)}<path d="M13 60A47 47 0 0 0 107 60Z" fill="${k.glass}" fill-opacity=".34"/>${halfHoop(k, 60, 60, 52.4, 47, 180)}${rod(`M${p(pt(60, 60, 20, 180))}A20 20 0 0 0 ${p(pt(60, 60, 20, 360))}`, 0.8, k.silver)}${every(30, 210, 360).map((a) => rod(`M${p(pt(60, 60, 20, a))}L${p(pt(60, 60, 47, a))}`, 0.8, k.silver)).join('')}
      ${every(30, 195, 360).map((a) => lit(...pt(60, 60, 34, a), 3.2)).join('')}${rod('M4 60H116', 1.4, k.silver)}${lit(60, 128, 4.5)}${bead(46, 125, 0.8)}${bead(74, 125, 0.8)}`;
  },
  // the other six above the horizon, the Moon beneath the dome, and its light on still water
  a8: () => {
    const k = kit(60, 60, 54), id = nextId();
    return `${k.defs}<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5468d8" stop-opacity=".62"/><stop offset=".5" stop-color="#2a3690" stop-opacity=".34"/><stop offset="1" stop-color="#121848" stop-opacity="0"/></linearGradient></defs>${glow(60, 80, 64, '120,140,255', 0.36, 60)}
      <path d="M8 86A52 52 0 0 1 112 86Z" fill="${k.glass}"/>${panes(60, 86, 47, 20, 0, 2, 0.5)}<path d="M40 86A20 20 0 0 1 80 86Z" fill="#0a0e33" fill-opacity=".9"/><path d="M13 86A47 47 0 0 1 107 86Z" fill="${k.glass}" fill-opacity=".34"/>${halfHoop(k, 60, 86, 52.4, 47, 0)}${rod(`M${p(pt(60, 86, 20, 0))}A20 20 0 0 0 ${p(pt(60, 86, 20, 180))}`, 0.8, k.silver)}${every(30, 30, 180).map((a) => rod(`M${p(pt(60, 86, 20, a))}L${p(pt(60, 86, 47, a))}`, 0.8, k.silver)).join('')}${every(30, 15, 180).map((a) => lit(...pt(60, 86, 34, a), 3.2)).join('')}
      ${glow(60, 76.5, 16, '200,212,255', 0.6)}${luna(60, 76.5, 7, 70)}<path d="M6 86.5H114Q106 116 78 130Q60 137 42 130Q14 116 6 86.5Z" fill="url(#${id})"/>${glow(60, 104, 9, '220,230,255', 0.55, 24)}
      ${([[94, 14, 106, 0.5], [102, 24, 96, 0.44], [110, 34, 86, 0.6], [118, 44, 76, 0.5], [126, 52, 68, 0.6]] as const).map(([y, a, b, o]) => { const w = (l: number, m: number) => `M${n(l)} ${y}Q${n(l + (m - l) / 4)} ${n(y - 2)} ${n((l + m) / 2)} ${y}T${n(m)} ${y}`; return ink(w(a, b), '176,192,250', 0.7, o) + ink(`M${n(60 - 3 - (b - a) * 0.07)} ${n(y - 0.2)}H${n(60 + 3 + (b - a) * 0.07)}`, '255,255,255', 0.9, 0.85); }).join('')}${rod('M4 86H116', 1.4, k.silver)}${lit(60, 20, 6)}${bead(44, 25, 0.8)}${bead(76, 25, 0.8)}`;
  },
  // the Sun, the Moon and the sign coming up over the horizon, joined in silver
  a9: () => {
    const k = kit(60, 78, 56), id = nextId();
    return `${k.defs}<defs><clipPath id="${id}c"><circle cx="95" cy="104" r="15"/></clipPath><clipPath id="${id}h"><path d="M70 80H120V110H70Z"/></clipPath><linearGradient id="${id}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1b2468"/><stop offset=".45" stop-color="#5a5cb4"/><stop offset=".72" stop-color="#e8b4b4"/></linearGradient><linearGradient id="${id}w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8a86cc"/><stop offset="1" stop-color="#141b52"/></linearGradient></defs>
      ${soft('M60 44L25 104L95 104Z', '150,168,255', 6, 0.34)}<path d="M60 44L25 104L95 104Z" fill="${k.glass}" fill-opacity=".5"/>${rod('M60 44L25 104L95 104Z', 0.9, k.silver)}${glow(60, 42, 36, '255,230,212', 0.32)}${orb(0, 60, 42, 14)}
      ${glow(25, 104, 25, '170,188,255', 0.42)}${fill(25, 104, 16, '#0d1240')}${luna(25, 104, 13, 72)}${hoop(k, 25, 104, 17.6, 15)}
      ${glow(95, 104, 25, '255,196,186', 0.34)}<g clip-path="url(#${id}c)"><rect x="79" y="88" width="32" height="23" fill="url(#${id}s)"/><g clip-path="url(#${id}h)">${orb(0, 95, 110, 6.5)}</g><rect x="79" y="110" width="32" height="10" fill="url(#${id}w)"/>${ink('M89 112.5H101M91 115H99M93 117.3H97', '255,240,232', 0.7, 0.9)}${ink('M79 110H111', '255,250,246', 0.6)}</g>${hoop(k, 95, 104, 17.6, 15)}${lit(60, 118, 5)}${lit(60, 135, 3)}`;
  },
  // an astrolabe in silver over night glass: every part in its place
  a10: () => {
    const cx = 60, cy = 86, k = kit(cx, cy, 50), q = pt(cx, cy, 47, 128), w = pt(cx, cy, 47, 308);
    return `${k.defs}${glow(cx, cy, 62, '120,140,255', 0.4)}${rod('M60 4.5A4.500 4.5 0 1 0 60 13.5A4.500 4.5 0 1 0 60 4.5', 1.5, k.silver)}<path d="M46 41Q50 32 54 31Q53 22 60 19Q67 22 66 31Q70 32 74 41Q60 36 46 41Z" fill="${k.silver}"/>${ink('M46 41Q50 32 54 31Q53 22 60 19Q67 22 66 31Q70 32 74 41', '255,255,255', 0.5, 0.8)}${rod('M60 13.5V19', 1.6, k.silver)}${fill(60, 28, 2, '#141a4e')}${edge(60, 28, 2, 0.8)}
      ${fill(cx, cy, 47, k.glass)}<g fill="none" stroke="#a9b8f6" stroke-opacity=".5" stroke-width=".5">${[34, 27, 20].map((r) => `<circle cx="${cx}" cy="${n(cy - 13 + (34 - r) * 0.2)}" r="${r}"/>`).join('')}</g>${dust([[34, 70, 0.5], [88, 104, 0.5], [50, 118, 0.5], [78, 62, 0.5], [40, 106, 0.4]])}
      ${hoop(k, cx, cy, 50.6, 45)}${ink(every(6).map((a) => `M${p(pt(cx, cy, a % 30 ? 48.4 : 46, a))}L${p(pt(cx, cy, 50, a))}`).join(''), '28,35,92', 0.5, 0.85)}${rod(`M${cx - 41} ${cy}A41 41 0 1 0 ${cx + 41} ${cy}A41 41 0 1 0 ${cx - 41} ${cy}`, 1.1, k.silver)}${panes(cx, cy - 13, 26, 22.5, 0, 0, 0.62)}${panes(cx, cy - 13, 26, 22.5, 180, 2, 0.62)}${rod(`M${cx - 26} ${cy - 13}a26 26 0 1 0 52 0a26 26 0 1 0 -52 0`, 0.9, k.silver)}${rod(`M${cx - 22.5} ${cy - 13}a22.500 22.5 0 1 0 45 0a22.500 22.5 0 1 0 -45 0`, 0.6, k.silver)}${ink(every(30).map((a) => `M${p(pt(cx, cy - 13, 22.5, a))}L${p(pt(cx, cy - 13, 26, a))}`).join(''), '236,241,255', 0.5, 0.9)}
      ${[[41, 34, 146], [58, 57, 123]].map(([y, a, b]) => rod(`M${p(pt(cx, cy + y, 41, a))}A41 41 0 0 0 ${p(pt(cx, cy + y, 41, b))}`, 0.8, k.silver)).join('')}${lit(cx - 27, cy + 14, 5)}${lit(cx + 30, cy - 8, 4)}${lit(cx + 4, cy - 24, 4)}${lit(cx - 6, cy + 31, 3.5)}
      ${rod(`M${p(q)}L${p(w)}`, 2.6, k.silver)}${rod(`M${p(pt(cx, cy, 44, 124))}L${p(pt(cx, cy, 44, 132))}M${p(pt(cx, cy, 44, 304))}L${p(pt(cx, cy, 44, 312))}`, 1.3, k.silver)}${globe({ cx, cy, r: 4.6, tone: ['255,255,255', '176,188,226', '70,80,128'] })}`;
  },
};
