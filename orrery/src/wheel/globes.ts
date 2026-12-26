// The ten wanderers, painted: small globes lit from the upper left, with a dark night edge, their own true and quiet
// colours, and a fine line of silver round each. All of it is drawn here, in shapes; nothing is a photograph.
// Everything sits on a field of 100 by 100. The Moon keeps its real face, with its seas where they are in the sky.

const n2 = (n: number) => String(Math.round(n * 100) / 100);
let uid = 0;
/** A name for a gradient or a clip, never used twice on a page. */
export const nextId = () => `gb${++uid}`;
const NIGHT = '5,7,26';

/** A stroke with a soft edge, made of several laid over one another, each a little narrower. */
export const soft = (d: string, rgb: string, w: number, o: number, n = 5) => Array.from({ length: n }, (_, k) => `<path d="${d}" fill="none" stroke="rgb(${rgb})" stroke-opacity="${n2(1 - Math.pow(1 - Math.min(o, 0.97), 1.25 / n))}" stroke-width="${n2(w * (1.15 - (k * 0.95) / n))}"/>`).join('');
/** A patch that fades out at its edge. */
export const patch = (x: number, y: number, rx: number, ry: number, rgb: string, o: number, turn = 0) => { const id = nextId(); return `<radialGradient id="${id}"><stop offset=".45" stop-color="rgb(${rgb})" stop-opacity="${n2(o)}"/><stop offset="1" stop-color="rgb(${rgb})" stop-opacity="0"/></radialGradient><ellipse cx="${n2(x)}" cy="${n2(y)}" rx="${n2(rx * 1.2)}" ry="${n2(ry * 1.2)}" fill="url(#${id})"${turn ? ` transform="rotate(${turn} ${n2(x)} ${n2(y)})"` : ''}/>`; };

export interface Globe { cx: number; cy: number; r: number; /** Its colour in the light, between, and towards the dark. */ tone: [string, string, string]; /** Bands from pole to pole: how far down, and the colour. */ bands?: [number, string][]; tilt?: number; /** What is drawn on its face. */ face?: string; /** How deep the night side is, from 0 to 1. */ night?: number }
/** One globe: its colour, its face, the shadow over both, and the line round it. */
export function globe(g: Globe): string {
  const id = nextId(), { cx, cy, r } = g, at = `cx="${n2(cx)}" cy="${n2(cy)}" r="${n2(r)}"`, night = g.night ?? 0.92, turn = g.tilt ? ` transform="rotate(${g.tilt} ${cx} ${cy})"` : '';
  return `<defs><clipPath id="${id}c"><circle ${at}/></clipPath>
    <radialGradient id="${id}t" cx=".34" cy=".3" r=".84"><stop offset="0" stop-color="rgb(${g.tone[0]})"/><stop offset=".48" stop-color="rgb(${g.tone[1]})"/><stop offset="1" stop-color="rgb(${g.tone[2]})"/></radialGradient>
    ${g.bands ? `<linearGradient id="${id}b" x1="0" y1="0" x2="0" y2="1">${g.bands.map(([y, c]) => `<stop offset="${y}" stop-color="rgb(${c})"/>`).join('')}</linearGradient>` : ''}
    <radialGradient id="${id}s" cx=".33" cy=".29" r=".8"><stop offset="0" stop-color="#fff" stop-opacity=".2"/><stop offset=".28" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="rgb(${NIGHT})" stop-opacity=".04"/><stop offset=".76" stop-color="rgb(${NIGHT})" stop-opacity="${n2(night * 0.52)}"/><stop offset="1" stop-color="rgb(${NIGHT})" stop-opacity="${n2(night)}"/></radialGradient>
    <linearGradient id="${id}r" x1=".15" y1=".1" x2=".85" y2=".9"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset=".5" stop-color="#e2e8ff" stop-opacity=".55"/><stop offset="1" stop-color="#b4c0f0" stop-opacity=".3"/></linearGradient></defs>
    <circle ${at} fill="url(#${id}t)"/><g clip-path="url(#${id}c)"><g${turn}>${g.bands ? `<rect x="${n2(cx - r * 1.3)}" y="${n2(cy - r)}" width="${n2(r * 2.6)}" height="${n2(r * 2)}" fill="url(#${id}b)"/>` : ''}${g.face ?? ''}</g><circle ${at} fill="url(#${id}s)"/></g><circle class="rim" ${at} fill="none" stroke="url(#${id}r)"/>`;
}

/** A crater on a globe: dark on the side near the light, bright on the far wall, and flattened as it nears the edge. */
const crater = (g: { cx: number; cy: number; r: number }, x: number, y: number, s: number, o = 1, lit = '255,255,255', dim = '24,26,54') => {
  const d = Math.min(0.96, Math.hypot(x, y)), k = Math.sqrt(1 - d * d), a = (Math.atan2(y, x) * 180) / Math.PI, X = g.cx + x * g.r, Y = g.cy + y * g.r, q = s * g.r;
  return `<g transform="translate(${n2(X)} ${n2(Y)}) rotate(${n2(a)}) scale(${n2(Math.max(k, 0.35))} 1) rotate(${n2(-a)})"><circle r="${n2(q)}" fill="rgb(${lit})" fill-opacity="${n2(0.34 * o)}"/><circle cx="${n2(-q * 0.1)}" cy="${n2(-q * 0.1)}" r="${n2(q * 0.86)}" fill="rgb(${dim})" fill-opacity="${n2(0.44 * o)}"/><circle cx="${n2(q * 0.16)}" cy="${n2(q * 0.16)}" r="${n2(q * 0.64)}" fill="rgb(${lit})" fill-opacity="${n2(0.24 * o)}"/></g>`;
};
/** A small moon, or a far one: a point with a lit side. */
const speck = (x: number, y: number, r: number, rgb = '224,230,250') => `<circle cx="${x}" cy="${y}" r="${r}" fill="rgb(${rgb})"/><path d="M${n2(x + r * 0.55)} ${n2(y - r * 0.84)}A${r} ${r} 0 0 1 ${n2(x - r * 0.84)} ${n2(y + r * 0.55)}A${n2(r * 1.5)} ${n2(r * 1.5)} 0 0 0 ${n2(x + r * 0.55)} ${n2(y - r * 0.84)}Z" fill="rgb(${NIGHT})" fill-opacity=".6"/>`;
/** A ray that narrows to a point, turned about the middle. */
const ray = (from: number, to: number, w: number, a: number, o: number) => `<path d="M${n2(50 - w)} ${50 - from}Q50 ${n2(50 - from - (to - from) * 0.3)} 50 ${50 - to}Q50 ${n2(50 - from - (to - from) * 0.3)} ${n2(50 + w)} ${50 - from}Z" fill="rgb(255,247,236)" fill-opacity="${o}" transform="rotate(${a} 50 50)"/>`;
/** Half of a flat ring seen from the side, between two sizes. */
const hoop = (R: number, r: number, k: number, front: boolean, fill: string, o: number) => { const s = front ? 0 : 1; return `<path d="M${n2(50 - R)} 50A${n2(R)} ${n2(R * k)} 0 0 ${s} ${n2(50 + R)} 50H${n2(50 + r)}A${n2(r)} ${n2(r * k)} 0 0 ${1 - s} ${n2(50 - r)} 50Z" fill="${fill}" fill-opacity="${o}"/>`; };

// ---------- the Moon ----------
const SEA = '74,82,118';
/** The near side of the Moon on a disc of radius 1, north at the top: the seas, and the bright young craters with their rays. */
const moonFace = () => {
  const seas: [number, number, number, number, number, number?][] = [[-0.3, -0.42, 0.31, 0.27, 0.62], [0.2, -0.4, 0.2, 0.18, 0.6], [0.37, -0.1, 0.25, 0.2, 0.66, 20], [0.7, -0.28, 0.09, 0.12, 0.7], [0.61, 0.13, 0.12, 0.19, 0.5, -12], [0.4, 0.25, 0.09, 0.09, 0.5], [-0.64, -0.12, 0.21, 0.42, 0.56, 8], [-0.52, 0.39, 0.12, 0.13, 0.56], [-0.2, 0.33, 0.24, 0.17, 0.46, 12], [-0.28, 0.06, 0.2, 0.16, 0.34], [0.05, -0.74, 0.36, 0.06, 0.24]];
  const g = { cx: 0, cy: 0, r: 1 }, rays = (x: number, y: number, len: number, n: number, o: number) => Array.from({ length: n }, (_, i) => { const a = (i * 2 * Math.PI) / n + 0.3, l = len * (i % 2 ? 0.62 : 1); return `<path d="M${n2(x)} ${n2(y)}L${n2(x + Math.cos(a) * l)} ${n2(y + Math.sin(a) * l)}" fill="none" stroke="#fff" stroke-opacity="${o}" stroke-width=".022" stroke-linecap="round"/>`; }).join('');
  return seas.map(([x, y, a, b, o, t]) => patch(x, y, a, b, SEA, o, t)).join('') + rays(-0.12, 0.7, 0.5, 11, 0.26) + rays(-0.33, -0.15, 0.18, 9, 0.3) + rays(-0.6, -0.13, 0.12, 7, 0.26)
    + ([[-0.12, 0.7, 0.055], [-0.33, -0.15, 0.055], [-0.6, -0.13, 0.035], [-0.12, -0.72, 0.045], [0.12, 0.52, 0.06], [0.3, 0.6, 0.07], [0.05, 0.3, 0.05], [0.52, 0.5, 0.06], [-0.4, 0.66, 0.06], [0.1, 0.06, 0.035], [0.3, 0.42, 0.04], [0.5, -0.62, 0.045], [0.78, 0.3, 0.05]] as [number, number, number][]).map(([x, y, s]) => crater(g, x, y, s)).join('') + '<circle cx="-.66" cy="-.38" r=".026" fill="#fff" fill-opacity=".8"/>';
};
/** The Moon with the lit part of it given as a path. The rest is left in the faint light that the Earth sends back. */
export function moonGlobe(cx: number, cy: number, r: number, lit: string | null, edge: string | null, wide = 1, plain = false): string {
  const id = nextId(), at = `cx="${cx}" cy="${cy}" r="${r}"`, face = `<use href="#${id}f"/>`;
  return `<defs><clipPath id="${id}c"><circle ${at}/></clipPath>${lit ? `<clipPath id="${id}l"><path d="${lit}"/></clipPath>` : ''}
    <g id="${id}f" transform="translate(${cx} ${cy}) scale(${r})">${plain ? '' : moonFace()}</g><radialGradient id="${id}t" gradientUnits="userSpaceOnUse" cx="${n2(cx - r * 0.2)}" cy="${n2(cy - r * 0.3)}" r="${n2(r * 1.4)}"><stop offset="0" stop-color="#fdfdff"/><stop offset=".55" stop-color="#dfe4f4"/><stop offset="1" stop-color="#a5aecb"/></radialGradient></defs>
    <circle class="ob-k" ${at}/><g clip-path="url(#${id}c)" opacity=".2"><circle ${at} fill="#8ea2ee"/>${face}</g>${lit ? `<path class="ob-b lit" d="${lit}" style="fill:url(#${id}t);stroke:none"/><g clip-path="url(#${id}l)">${face}${edge ? soft(edge, '30,36,70', r * 0.36 * wide, 0.8, 9) : ''}</g>${edge ? `<g clip-path="url(#${id}c)"><path d="${edge}" fill="none" stroke="rgb(33,39,70)" stroke-width="${n2(r * 0.035)}"/></g>` : ''}` : ''}<circle class="rim" ${at} fill="none" stroke="#dfe6ff" stroke-opacity=".42"/>`;
}

/** The Earth, for the middle of the month. */
export const earthGlobe = (cx: number, cy: number, r: number) => { const at = (x: number, y: number, a: number, b: number, c: string, o: number, t = 0) => patch(cx + x * r, cy + y * r, a * r, b * r, c, o, t); return globe({ cx, cy, r, tone: ['196,226,255', '70,128,220', '18,40,104'], face: `${at(-0.3, -0.3, 0.34, 0.26, '122,178,130', 0.95, 20)}${at(-0.12, 0.3, 0.2, 0.36, '122,178,130', 0.95, -14)}${at(0.52, -0.2, 0.26, 0.4, '150,176,120', 0.9)}${at(0, -0.94, 0.5, 0.14, '255,255,255', 0.95)}${at(0.1, 0, 0.6, 0.09, '255,255,255', 0.7, -14)}${at(-0.3, 0.62, 0.5, 0.08, '255,255,255', 0.6, 10)}` }); };

// ---------- the other nine ----------
const at = (cx: number, cy: number, r: number) => ({ cx, cy, r });
export const PAINT: Record<number, () => string> = {
  // the Sun: white, with a warm edge, and rays that narrow to nothing
  0: () => {
    const id = nextId(), g = at(50, 50, 20.5);
    return `<defs><radialGradient id="${id}h" cx=".5" cy=".5" r=".5"><stop offset=".38" stop-color="#fff1e0" stop-opacity=".62"/><stop offset=".6" stop-color="#ffd9c0" stop-opacity=".2"/><stop offset="1" stop-color="#c9c4ff" stop-opacity="0"/></radialGradient>
      <radialGradient id="${id}s" cx=".46" cy=".44" r=".56"><stop offset="0" stop-color="#fff"/><stop offset=".55" stop-color="#fffaf2"/><stop offset=".84" stop-color="#fde6d3"/><stop offset="1" stop-color="#eebfa4"/></radialGradient><clipPath id="${id}c"><circle cx="50" cy="50" r="20.5"/></clipPath></defs>
      <circle cx="50" cy="50" r="46" fill="url(#${id}h)"/>${Array.from({ length: 32 }, (_, i) => (i % 4 === 0 ? ray(22.6, 45, 1.5, i * 11.25, 0.95) : i % 4 === 2 ? ray(22.6, 37, 1.15, i * 11.25, 0.82) : ray(22.8, 29.5, 0.5, i * 11.25, 0.6))).join('')}
      <circle cx="50" cy="50" r="20.5" fill="url(#${id}s)"/><g clip-path="url(#${id}c)">${soft('M31 43Q41 38 50 42T70 40', '244,196,166', 3, 0.34)}${soft('M30 55Q40 60 52 55T71 58', '244,196,166', 3.4, 0.36)}${soft('M37 65Q47 62 60 66', '240,186,156', 2.4, 0.34)}${patch(59, 47, 2.2, 1.3, '214,150,120', 0.6, -12)}${patch(63, 48.4, 1.1, 0.8, '214,150,120', 0.6)}${patch(42, 58, 1.5, 1, '214,150,120', 0.5)}</g><circle class="rim" cx="${g.cx}" cy="${g.cy}" r="${g.r}" fill="none" stroke="#fff" stroke-opacity=".9"/>`;
  },
  // Mercury: grey and pitted, with the streaks of its speed behind it
  2: () => {
    const g = at(57, 50, 17.5), id = nextId(), streak = (y: number, x: number, w: number, o: number) => `<path d="M${x} ${y}L48 ${n2(y - w)}V${n2(y + w)}Z" fill="url(#${id})" fill-opacity="${o}"/>`;
    return `<defs><linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="4" y1="0" x2="46" y2="0"><stop offset="0" stop-color="#cfd9ff" stop-opacity="0"/><stop offset="1" stop-color="#eef2ff"/></linearGradient></defs>${streak(41, 18, 0.6, 0.6)}${streak(46.5, 5, 0.9, 0.9)}${streak(51, 14, 0.6, 0.7)}${streak(55, 8, 0.8, 0.75)}${streak(60, 22, 0.5, 0.5)}
      ${globe({ ...g, tone: ['236,234,238', '168,168,184', '92,94,122'], face: `${patch(50, 46, 7, 5, '96,96,120', 0.4, 20)}${patch(63, 56, 8, 6, '96,96,120', 0.42, -20)}${patch(58, 40, 5, 3, '240,236,232', 0.5)}${([[-0.36, -0.3, 0.17], [0.2, 0.06, 0.24], [-0.3, 0.42, 0.14], [0.12, -0.55, 0.12], [-0.68, 0.08, 0.13], [0.5, -0.36, 0.13], [0.14, 0.62, 0.14], [-0.08, -0.08, 0.07], [0.62, 0.34, 0.12], [-0.5, -0.62, 0.08], [-0.1, 0.24, 0.06], [0.36, -0.14, 0.05], [-0.62, 0.36, 0.06]] as [number, number, number][]).map(([x, y, s]) => crater(g, x, y, s, 1.15)).join('')}` })}`;
  },
  // Venus: wrapped in pale cloud that streams back from the middle, with the morning star beside it
  3: () => {
    const v = (y: number, w: number, c: string, o: number) => soft(`M24 ${y - 9}Q40 ${y - 1} 50 ${y}T74 ${y - 7}`, c, w, o);
    return `${globe({ ...at(47, 53, 22), tone: ['255,248,244', '240,210,204', '156,112,136'], tilt: -10, face: `${v(38, 4, '255,250,246', 0.7)}${v(44, 3.4, '206,150,152', 0.5)}${v(49, 4.4, '255,248,242', 0.75)}${v(56, 4, '204,146,150', 0.55)}${v(62, 4.2, '255,244,238', 0.66)}${v(68, 3.6, '196,138,148', 0.55)}${v(74, 4, '250,232,228', 0.5)}${soft('M26 58Q38 57 47 52T66 45', '255,252,250', 1.3, 0.55)}${soft('M28 66Q42 66 52 60T70 54', '255,252,250', 1, 0.4)}` })}
      <path d="M80 11Q81 21.5 91 23Q81 24.5 80 35Q79 24.5 69 23Q79 21.5 80 11Z" fill="#fff"/>`;
  },
  // Mars: rust red, with ice at the pole, old dark plains, the long canyon and the four great volcanoes
  4: () => {
    const g = at(50, 51, 21);
    return `${globe({ ...g, tone: ['246,178,146', '204,104,78', '104,42,50'], tilt: 12, face: `${patch(60, 47, 8, 5, '104,46,48', 0.62, 32)}${patch(65, 54, 5, 8, '104,46,48', 0.5, 12)}${patch(43, 64, 13, 4, '112,50,50', 0.58, -8)}${patch(35, 58, 6, 3, '112,50,50', 0.4)}${patch(42, 43, 9, 5, '250,196,160', 0.5)}${patch(52, 58, 7, 3, '246,186,150', 0.45)}
      ${soft('M41 50.6Q45 49.4 49 50.8T59 52.4', '78,28,36', 1.2, 0.5)}<path d="M42 50.4Q45 49.5 49 50.8T58 52.3M46 50L44.8 48.7M51 51.6L51.6 53.2M55 52.3L56.6 50.8" fill="none" stroke="rgb(66,22,32)" stroke-opacity=".5" stroke-width=".36" stroke-linecap="round"/>
      ${crater(g, -0.62, -0.22, 0.1, 1, '255,206,176', '92,32,38')}${crater(g, -0.36, -0.12, 0.05, 1, '255,206,176', '92,32,38')}${crater(g, -0.29, -0.23, 0.05, 1, '255,206,176', '92,32,38')}${crater(g, -0.22, -0.34, 0.05, 1, '255,206,176', '92,32,38')}${crater(g, 0.32, 0.5, 0.12, 0.8, '255,206,176', '92,32,38')}${crater(g, -0.12, 0.42, 0.06, 0.8, '255,206,176', '92,32,38')}${crater(g, 0.14, -0.4, 0.05, 0.8, '255,206,176', '92,32,38')}
      <path d="M38 34.2Q41 35.5 44 34.9T50 36.2T56 34.7T62 34.5V26H38Z" fill="#fff" fill-opacity=".94"/><path d="M38 35.4Q41 36.7 44 36.1T50 37.4T56 35.9T62 35.7" fill="none" stroke="#fff" stroke-opacity=".34" stroke-width="1.2"/>${patch(50, 72, 6, 1.6, '255,240,236', 0.8)}` })}${speck(84, 30, 2.2, '208,190,186')}${speck(16, 66, 1.5, '208,190,186')}`;
  },
  // Jupiter: cream and rose bands, the great red storm, and four moons in a line
  5: () => {
    const c = '248,240,234', b = '186,132,120', l = '222,190,178', w = (y: number, o: number, rgb = '255,250,246') => `<path d="M16 ${y}q3 -1.3 6 0t6 0q3 1.2 6 .3t6 -.4q3 -1.1 6 0t6 .5q3 1 6 0t6 -.3q3 -1 6 0t6 0t6 0t6 0" fill="none" stroke="rgb(${rgb})" stroke-opacity="${o}" stroke-width=".6"/>`;
    return `${globe({ ...at(50, 50, 29), tone: ['255,248,242', '228,204,192', '122,92,108'], tilt: -9, bands: [[0, '176,150,156'], [0.12, '206,184,180'], [0.2, c], [0.27, l], [0.31, b], [0.4, '172,112,102'], [0.43, c], [0.52, '255,250,244'], [0.57, c], [0.6, b], [0.67, '176,118,108'], [0.71, l], [0.77, c], [0.83, l], [0.88, '196,164,160'], [1, '150,124,138']],
      face: `${w(38.4, 0.6)}${w(41, 0.4, '132,78,78')}${w(43.5, 0.7)}${w(46.6, 0.3, '188,140,128')}${w(54.2, 0.6, '150,96,90')}${w(57.2, 0.65)}${w(60.4, 0.5, '140,86,84')}${w(65.5, 0.4, '190,150,140')}${w(69, 0.5)}${w(33, 0.4)}${patch(61, 60.5, 8, 4.8, '255,248,242', 0.95)}<ellipse cx="61" cy="60.5" rx="5.6" ry="3.2" fill="rgb(206,112,92)"/><ellipse cx="60.6" cy="60.2" rx="3.7" ry="1.9" fill="rgb(228,146,122)"/><path d="M57.600 60.4Q60 58.7 63 60T62 61.7T59.400 61" fill="none" stroke="rgb(158,70,62)" stroke-opacity=".7" stroke-width=".5"/>${[34, 39, 44, 50].map((x, i) => `<ellipse cx="${x}" cy="${n2(66.8 + (i % 2) * 0.6)}" rx="1.3" ry=".8" fill="#fff" fill-opacity=".75"/>`).join('')}` })}${speck(5.5, 54.5, 1.3)}${speck(13.5, 53, 1.8, '244,224,196')}${speck(87, 46.5, 1.7)}${speck(95, 45, 1.2)}`;
  },
  // Saturn: pale bands, and rings that pass behind it, through its shadow, and in front
  6: () => {
    const id = nextId(), K = 0.27, half = (front: boolean) => `${hoop(27.2, 24, K, front, `url(#${id})`, 0.34)}${hoop(35.6, 27.6, K, front, `url(#${id})`, 0.95)}${hoop(33, 32.6, K, front, 'rgb(90,88,120)', 0.4)}${hoop(30.5, 30.2, K, front, 'rgb(90,88,120)', 0.34)}${hoop(42.5, 37, K, front, `url(#${id})`, 0.7)}${hoop(41, 40.7, K, front, 'rgb(20,22,56)', 0.6)}`;
    return `<defs><linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="8" y1="0" x2="92" y2="0"><stop offset="0" stop-color="#e9e3ea"/><stop offset=".3" stop-color="#fbf6f4"/><stop offset=".62" stop-color="#d5cbd6"/><stop offset="1" stop-color="#a9a5c4"/></linearGradient><linearGradient id="${id}k" gradientUnits="userSpaceOnUse" x1="56" y1="0" x2="84" y2="0"><stop offset="0" stop-color="rgb(${NIGHT})" stop-opacity="0"/><stop offset=".2" stop-color="rgb(${NIGHT})" stop-opacity=".84"/><stop offset=".6" stop-color="rgb(${NIGHT})" stop-opacity=".78"/><stop offset="1" stop-color="rgb(${NIGHT})" stop-opacity="0"/></linearGradient></defs>
      <g transform="rotate(-17 50 50)">${half(false)}${hoop(43, 23.5, K, false, `url(#${id}k)`, 1)}
      ${globe({ ...at(50, 50, 19.5), tone: ['255,250,244', '226,212,208', '116,104,136'], bands: [[0, '168,164,184'], [0.14, '204,194,200'], [0.26, '244,234,228'], [0.36, '214,192,188'], [0.45, '250,242,234'], [0.56, '232,216,208'], [0.64, '206,184,182'], [0.76, '240,228,222'], [0.88, '198,184,192'], [1, '150,142,168']], face: `<path d="M28 45.5Q50 51.5 72 45.5" fill="none" stroke="rgb(${NIGHT})" stroke-opacity=".34" stroke-width="2.2"/>` })}${half(true)}</g>${speck(85, 71, 1.2)}${speck(13, 31, 0.9)}`;
  },
  // Uranus: smooth sea-green, lying on its side, so that its thin rings stand almost upright
  7: () => {
    const line = (R: number, k: number, front: boolean, w: number, o: number) => `<path d="M${n2(50 - R)} 50A${n2(R)} ${n2(R * k)} 0 0 ${front ? 0 : 1} ${n2(50 + R)} 50" fill="none" stroke="#e4f6ff" stroke-opacity="${o}" stroke-width="${w}"/>`, set = (f: boolean) => `${line(38, 0.2, f, 0.9, f ? 0.95 : 0.5)}${line(35.5, 0.2, f, 0.35, f ? 0.6 : 0.3)}${line(33.8, 0.2, f, 0.35, f ? 0.5 : 0.26)}`;
    return `<g transform="rotate(99 50 50)">${set(false)}</g>${globe({ ...at(50, 50, 21), tone: ['236,255,252', '144,214,216', '44,96,128'], tilt: 9, face: `${patch(37, 50, 9, 17, '246,255,253', 0.5)}${soft('M46 28Q42 50 46 72', '96,178,188', 3.5, 0.34)}${soft('M55 28Q52 50 55 72', '218,250,248', 3, 0.36)}${soft('M62 30Q60 50 62 70', '84,164,180', 3.5, 0.36)}${patch(43, 41, 2.6, 0.9, '255,255,255', 0.9, -70)}` })}<g transform="rotate(99 50 50)">${set(true)}</g>${speck(84, 25, 1.6)}${speck(17, 73, 1.2)}${speck(80, 80, 0.9)}`;
  },
  // Neptune: deep blue, with a dark storm, white streaks of high cloud, and one moon
  8: () => `${globe({ ...at(50, 51, 22), tone: ['190,220,255', '84,134,232', '22,34,110'], tilt: -14, face: `${soft('M26 37Q50 42 74 37', '52,92,196', 4, 0.5)}${soft('M26 47Q50 52 74 47', '150,190,255', 3.4, 0.42)}${soft('M26 58Q50 63 74 58', '44,78,184', 5, 0.52)}${soft('M28 67Q50 71 72 67', '128,170,250', 3, 0.4)}${patch(56, 51, 7.4, 4, '18,34,112', 0.95, -4)}
      ${soft('M49 55.8Q55 57.8 63 55.2', '255,255,255', 1.2, .9)}${soft('M35 43Q41 41.5 47 43.4', '255,255,255', 0.95, 0.85)}${soft('M37 45.2Q42 44.2 46 45.4', '255,255,255', 0.8, 0.8)}${soft('M57 38.5Q62 37.8 66 39.3', '255,255,255', 1, 0.8)}${soft('M38 64Q43 65.6 49 65', '255,255,255', 0.9, 0.75)}` })}${speck(84, 27, 2.1, '222,228,250')}${speck(18, 70, 0.9)}`,
  // Pluto: small and pale, with the great heart of ice on its face, and Charon close by
  9: () => {
    const g = at(44, 55, 19), c = at(79, 28, 7.5);
    return `<path d="M27 25Q53 6 79 28Q90 39 84 56" fill="none" stroke="#cfd9ff" stroke-opacity=".5" stroke-width=".5" stroke-dasharray="1.2 1.8"/>${globe({ ...g, tone: ['250,238,236', '206,178,182', '98,76,112'], face: `${patch(29, 58, 8, 5, '92,56,74', 0.8, 8)}${patch(34, 64, 8, 3.5, '92,56,74', 0.6, 12)}${patch(60, 64, 7, 4, '104,68,88', 0.6, -20)}${patch(44, 39, 10, 3.5, '196,140,128', 0.6)}
      <path d="M47.500 69C39.500 63 36.3 57.5 38.8 53.6C41 50.3 45.6 50.9 47.2 54.4C48.400 50.4 53.8 49 56.4 52.2C59.500 56.2 55.5 63.5 47.5 69Z" fill="rgb(255,248,244)" fill-opacity=".95"/><path d="M41 57.5Q44 59.5 45.5 63M46.500 56Q47 60 49.5 62.5M52 54.5Q51.500 58 54 59.5" fill="none" stroke="rgb(190,160,176)" stroke-opacity=".6" stroke-width=".5" stroke-linecap="round"/>${crater(g, -0.45, -0.42, 0.1, 1, '255,242,240', '96,62,86')}${crater(g, 0.1, -0.6, 0.07, 1, '255,242,240', '96,62,86')}${crater(g, -0.12, -0.42, 0.05, 1, '255,242,240', '96,62,86')}${crater(g, 0.48, -0.36, 0.08, 1, '255,242,240', '96,62,86')}${crater(g, -0.2, 0.7, 0.07, 1, '255,242,240', '96,62,86')}` })}
      ${globe({ ...c, tone: ['234,234,244', '160,162,186', '72,74,110'], face: `${patch(77, 22, 4.5, 2, '150,92,92', 0.8)}${crater(c, 0.1, 0.1, 0.16)}${crater(c, -0.4, 0.2, 0.11)}${crater(c, 0.3, 0.5, 0.11)}` })}`;
  },
};
