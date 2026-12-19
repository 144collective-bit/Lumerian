/**
 * Original vector ornaments. Each draws in `currentColor`, so an ornament
 * takes the colour of its shape's fill; `sw` is the line weight.
 */
export interface Ornament {
  id: string;
  name: string;
  viewBox: string;
  /** Inner SVG markup; {sw} is replaced by the line weight. */
  svg: string;
}

const ray = (n: number, r1: number, r2: number, cx = 50, cy = 50) =>
  Array.from({ length: n }, (_, i) => {
    const a = (i * 2 * Math.PI) / n - Math.PI / 2;
    const p = (r: number) => `${(cx + r * Math.cos(a)).toFixed(2)} ${(cy + r * Math.sin(a)).toFixed(2)}`;
    return `M${p(r1)}L${p(r2)}`;
  }).join('');

const starPath = (points: number, outer: number, inner: number, cx = 50, cy = 50) =>
  Array.from({ length: points * 2 }, (_, i) => {
    const r = i % 2 ? inner : outer;
    const a = (i * Math.PI) / points - Math.PI / 2;
    return `${i ? 'L' : 'M'}${(cx + r * Math.cos(a)).toFixed(2)} ${(cy + r * Math.sin(a)).toFixed(2)}`;
  }).join('') + 'Z';

const S = 'fill="none" stroke="currentColor" stroke-width="{sw}" stroke-linecap="round" stroke-linejoin="round"';

export const ORNAMENTS: Ornament[] = [
  {
    id: 'sun',
    name: 'Sun',
    viewBox: '0 0 100 100',
    svg: `<g ${S}><circle cx="50" cy="50" r="22"/><path d="${ray(12, 30, 44)}"/></g><circle cx="50" cy="50" r="3.5" fill="currentColor"/>`,
  },
  { id: 'star8', name: 'Eight-point star', viewBox: '0 0 100 100', svg: `<path d="${starPath(8, 46, 20)}" fill="currentColor"/>` },
  { id: 'star4', name: 'Compass star', viewBox: '0 0 100 100', svg: `<path d="${starPath(4, 48, 10)}" fill="currentColor"/><path d="${starPath(4, 26, 7).replace(/(\d+\.\d+) (\d+\.\d+)/g, (_, x, y) => `${(100 - +y).toFixed(2)} ${x}`)}" fill="currentColor" opacity=".55"/>` },
  {
    id: 'moon',
    name: 'Crescent moon',
    viewBox: '0 0 100 100',
    svg: '<path d="M62 8A44 44 0 1 0 62 92A36 36 0 1 1 62 8Z" fill="currentColor"/>',
  },
  {
    id: 'phases',
    name: 'Moon phases',
    viewBox: '0 0 260 60',
    svg: `<g ${S}><circle cx="30" cy="30" r="20"/><circle cx="130" cy="30" r="20"/><circle cx="230" cy="30" r="20"/></g>
      <path d="M80 10A20 20 0 0 1 80 50Z" fill="currentColor"/><circle cx="130" cy="30" r="20" fill="currentColor"/><path d="M180 10A20 20 0 0 0 180 50Z" fill="currentColor"/>
      <g ${S}><circle cx="80" cy="30" r="20"/><circle cx="180" cy="30" r="20"/></g>`,
  },
  {
    id: 'eye',
    name: 'Eye',
    viewBox: '0 0 100 60',
    svg: `<path d="M4 30Q50 -12 96 30Q50 72 4 30Z" ${S}/><circle cx="50" cy="30" r="13" ${S}/><circle cx="50" cy="30" r="5.5" fill="currentColor"/>`,
  },
  {
    id: 'hexagram',
    name: 'Hexagram',
    viewBox: '0 0 100 100',
    svg: `<g ${S}><path d="M50 6L88 72H12Z"/><path d="M50 94L12 28H88Z"/></g>`,
  },
  {
    id: 'seed',
    name: 'Seed of life',
    viewBox: '0 0 100 100',
    svg: `<g ${S}><circle cx="50" cy="50" r="16"/>${Array.from({ length: 6 }, (_, i) => {
      const a = (i * Math.PI) / 3;
      return `<circle cx="${(50 + 16 * Math.cos(a)).toFixed(2)}" cy="${(50 + 16 * Math.sin(a)).toFixed(2)}" r="16"/>`;
    }).join('')}<circle cx="50" cy="50" r="32"/></g>`,
  },
  { id: 'fire', name: 'Triangle up', viewBox: '0 0 100 100', svg: `<path d="M50 10L92 86H8Z" ${S}/>` },
  { id: 'water', name: 'Triangle down', viewBox: '0 0 100 100', svg: `<path d="M50 90L92 14H8Z" ${S}/>` },
  {
    id: 'circle-dot',
    name: 'Circle and point',
    viewBox: '0 0 100 100',
    svg: `<circle cx="50" cy="50" r="40" ${S}/><circle cx="50" cy="50" r="6" fill="currentColor"/>`,
  },
  {
    id: 'divider',
    name: 'Divider',
    viewBox: '0 0 240 24',
    svg: `<g ${S}><path d="M8 12H96M144 12H232"/><path d="M120 2L130 12L120 22L110 12Z"/></g><circle cx="120" cy="12" r="2.6" fill="currentColor"/><circle cx="100" cy="12" r="2" fill="currentColor"/><circle cx="140" cy="12" r="2" fill="currentColor"/>`,
  },
  {
    id: 'stars3',
    name: 'Three stars',
    viewBox: '0 0 150 50',
    svg: `<path d="${starPath(5, 12, 5, 25, 25)}${starPath(5, 16, 6.5, 75, 25)}${starPath(5, 12, 5, 125, 25)}" fill="currentColor"/>`,
  },
  {
    id: 'flourish',
    name: 'Flourish',
    viewBox: '0 0 240 40',
    svg: `<g ${S}><path d="M120 20C100 2 72 2 60 20S20 38 6 20"/><path d="M120 20C140 2 168 2 180 20S220 38 234 20"/><path d="M60 20C66 12 76 12 80 20S70 30 64 24"/><path d="M180 20C174 12 164 12 160 20S170 30 176 24"/></g><circle cx="120" cy="20" r="4" fill="currentColor"/>`,
  },
  {
    id: 'corner',
    name: 'Corner',
    viewBox: '0 0 100 100',
    svg: `<g ${S}><path d="M6 94V30Q6 6 30 6H94"/><path d="M18 94V40Q18 18 40 18H94"/><path d="M30 30Q44 30 44 44Q30 44 30 30Z"/></g><circle cx="18" cy="18" r="4" fill="currentColor"/>`,
  },
  {
    id: 'wreath',
    name: 'Laurel',
    viewBox: '0 0 100 100',
    svg: `<g ${S}><path d="M50 90C22 84 10 60 16 30"/><path d="M50 90C78 84 90 60 84 30"/></g>${[0, 1, 2, 3, 4]
      .map((i) => {
        const t = 0.18 + i * 0.16;
        const lx = 16 + (50 - 16) * t * 0.6;
        const ly = 30 + 60 * t;
        return `<ellipse cx="${(lx - 4).toFixed(1)}" cy="${(ly - 2).toFixed(1)}" rx="7" ry="3.2" transform="rotate(-50 ${lx - 4} ${ly - 2})" fill="currentColor"/><ellipse cx="${(100 - lx + 4).toFixed(1)}" cy="${(ly - 2).toFixed(1)}" rx="7" ry="3.2" transform="rotate(50 ${100 - lx + 4} ${ly - 2})" fill="currentColor"/>`;
      })
      .join('')}`,
  },
];

export function ornamentSvg(id: string | undefined, lineWeight = 1.6): { viewBox: string; inner: string } {
  const o = ORNAMENTS.find((x) => x.id === id) ?? ORNAMENTS[0];
  return { viewBox: o.viewBox, inner: o.svg.replaceAll('{sw}', String(lineWeight)) };
}
