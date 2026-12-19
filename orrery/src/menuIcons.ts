// The menu's emblems: one small drawing for each place in the app, all in the same fine line on a 24 unit square,
// drawn in currentColor so each takes its own colour from its tile (style.css, #menu .mg-*). The three newer parts
// are simplified from their full drawings in src/soon/figures.ts so they read in a 40 px tile; where one line
// passes behind another it stops short with a small gap, as in those drawings, so nothing crosses.
import { TREE_AT, TREE_PATHS } from './soon/figures';

export type MenuIconId = 'home' | 'sky' | 'astrology' | 'tarot' | 'alchemy' | 'kabbalah' | 'mysticism' | 'quantum' | 'library' | 'astronomy';
const f = (n: number) => +n.toFixed(2);
const svg = (body: string) => `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">${body}</svg>`;
const line = (d: string, w = 1.15, extra = '') => `<path d="${d}" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${extra}/>`;
const dot = (x: number, y: number, r: number, extra = '') => `<circle cx="${f(x)}" cy="${f(y)}" r="${r}" fill="currentColor"${extra}/>`;
const ring = (x: number, y: number, r: number, w = 1.15, extra = '') => `<circle cx="${f(x)}" cy="${f(y)}" r="${r}" fill="none" stroke="currentColor" stroke-width="${w}"${extra}/>`;
const mask = (id: string, cut: string) => `<defs><mask id="${id}" maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24"><rect width="24" height="24" fill="#fff"/>${cut}</mask></defs>`;
/** A point at `deg` (0 to the right, clockwise) and radius `r` from (x, y). */
const at = (x: number, y: number, deg: number, r: number) => { const a = (deg * Math.PI) / 180; return [x + Math.cos(a) * r, y + Math.sin(a) * r]; };
const pt = ([x, y]: number[]) => `${f(x)} ${f(y)}`;
/** A four-pointed star, its points `r` from the centre. */
const star = (x: number, y: number, r: number, extra = '') => { const k = r * 0.28; return `<path d="M${f(x)} ${f(y - r)}Q${f(x + k)} ${f(y - k)} ${f(x + r)} ${f(y)}Q${f(x + k)} ${f(y + k)} ${f(x)} ${f(y + r)}Q${f(x - k)} ${f(y + k)} ${f(x - r)} ${f(y)}Q${f(x - k)} ${f(y - k)} ${f(x)} ${f(y - r)}Z" fill="currentColor"${extra}/>`; };

/** Home: the day, as the Sun rising over the horizon, its rays fanned above. */
function home(): string {
  const rays = [-160, -125, -90, -55, -20].map((d) => `M${pt(at(12, 16.5, d, 7.9))}L${pt(at(12, 16.5, d, 10))}`).join('');
  return svg(line('M6.6 16.5A5.4 5.4 0 0 1 17.4 16.5') + line('M2.6 16.5H21.4') + line(rays) + line('M6.5 20H17.5', 1.15, ' opacity=".5"'));
}

/** Sky: the orrery, the Sun at the centre and two planets on tilted orbits. */
function sky(): string {
  const tilt = ' transform="rotate(-22 12 12)"';
  return svg(`<ellipse cx="12" cy="12" rx="10" ry="4.3" fill="none" stroke="currentColor" stroke-width="1.15"${tilt}/>`
    + `<ellipse cx="12" cy="12" rx="6.1" ry="2.6" fill="none" stroke="currentColor" stroke-width=".85" opacity=".6"${tilt}/>`
    + dot(12, 12, 2.3) + dot(...(at(12, 12, -22, 10) as [number, number]), 1.45) + dot(...(at(12, 12, 158 + 0, 6.1) as [number, number]), 1.05));
}

/** Astrology: the wheel of the twelve signs, with a trine across it. */
function astrology(): string {
  const ticks = Array.from({ length: 12 }, (_, k) => `M${pt(at(12, 12, k * 30, 6.9))}L${pt(at(12, 12, k * 30, 10))}`).join('');
  const trine = [0, 1, 2].map((k) => at(12, 12, -90 + k * 120, 6.9));
  return svg(ring(12, 12, 10) + ring(12, 12, 6.9, 0.9) + line(ticks, 0.8, ' opacity=".7"')
    + line(`M${pt(trine[0])}L${pt(trine[1])}L${pt(trine[2])}Z`, 0.85, ' opacity=".75"') + dot(12, 12, 1.15));
}

/** Tarot: three cards fanned, the front one with a star; the cards behind stop short of the front one's edge. */
function tarot(): string {
  const card = 'M8.1 4.2H15.9A1.7 1.7 0 0 1 17.6 5.9V18.6A1.7 1.7 0 0 1 15.9 20.3H8.1A1.7 1.7 0 0 1 6.4 18.6V5.9A1.7 1.7 0 0 1 8.1 4.2Z';
  return svg(mask('mi-card', `<path d="${card}" fill="#000" stroke="#000" stroke-width="2.9" stroke-linejoin="round"/>`)
    + `<g mask="url(#mi-card)" opacity=".6">${line(card, 1, ' transform="rotate(-18 12 21)"')}${line(card, 1, ' transform="rotate(18 12 21)"')}</g>`
    + line(card) + star(12, 12.2, 3.6));
}

/** Alchemy: the squared circle, the Work's figure: a circle, a square within it, a triangle within that, and a
 *  last small circle within the triangle. */
function alchemy(): string {
  const h = 7.07, top = 12 - h, base = 12 + h, l = 12 - h, r = 12 + h;
  // the circle inscribed in the triangle: its sides 2h (base) and √5·h (legs), its area 2h²
  const inr = (2 * h * h) / ((2 * h + 2 * Math.sqrt(5) * h) / 2);
  return svg(ring(12, 12, 10) + line(`M${f(l)} ${f(top)}H${f(r)}V${f(base)}H${f(l)}Z`, 1) + line(`M12 ${f(top)}L${f(r)} ${f(base)}H${f(l)}Z`, 1) + ring(12, base - inr, f(inr), 0.95));
}

/** Kabbalah: the Tree, the twenty-two paths as fine lines and the ten spheres as discs, 21 units tall. */
function kabbalah(): string {
  const s = 20.6 / (486 - 34), p = (n: number) => { const [x, y] = TREE_AT[n - 1]; return [12 + (x - 150) * s, 1.7 + (y - 34) * s]; };
  const paths = TREE_PATHS.map(([a, b]) => `M${pt(p(a))}L${pt(p(b))}`).join('');
  return svg(line(paths, 0.7, ' opacity=".75"') + TREE_AT.map((_, i) => { const [x, y] = p(i + 1); return dot(x, y, 1.45); }).join(''));
}

/** Mysticism: the eye over the cross: the triangle, the staff and its crossbar, a ring behind, and the eye on top
 *  with its pupil, the lines beneath cut away around the eye. */
function mysticism(): string {
  const almond = 'M4.2 12.2Q12 5.4 19.8 12.2Q12 18 4.2 12.2Z';
  return svg(mask('mi-eye', `<path d="${almond}" fill="#000" stroke="#000" stroke-width="2.6" stroke-linejoin="round"/>`)
    + `<g mask="url(#mi-eye)">${ring(12, 13, 9.3, 1.15, ' opacity=".55"')}${line('M12 2.2L21.6 19.4H2.4Z')}${line('M12 4.6V23M7.6 8.3H16.4')}</g>`
    + line(almond, 1.25) + dot(12, 12, 1.9));
}

/** Quantum: the vector equilibrium seen down an axis: the hexagon, the front triangle and its faces, the back ones
 *  fainter, the twelve corners and the centre as points. */
function quantum(): string {
  const R = 10.4, r = R / Math.sqrt(3);
  const H = (k: number) => pt(at(12, 12, 60 * k, R)), I = (k: number) => pt(at(12, 12, 30 + 60 * k, r));
  const hex = Array.from({ length: 6 }, (_, k) => `${k ? 'L' : 'M'}${H(k)}`).join('') + 'Z';
  const face = (k: number) => `M${H(k)}L${I(k)}L${H(k + 1)}`;
  const corners = Array.from({ length: 6 }, (_, k) => [at(12, 12, 60 * k, R), at(12, 12, 30 + 60 * k, r)]).flat();
  return svg(line(`M${I(1)}L${I(3)}L${I(5)}Z${face(1)}${face(3)}${face(5)}`, 0.75, ' opacity=".45"')
    + line(`${hex}M${I(0)}L${I(2)}L${I(4)}Z${face(0)}${face(2)}${face(4)}`, 1.1)
    + corners.map(([x, y]) => dot(x, y, 0.95)).join('') + dot(12, 12, 1.35));
}

/** Library: an open book, its pages lined. */
function library(): string {
  const book = 'M12 6.6C9.2 4.9 5.9 4.6 2.8 5.3V18.7C5.9 18 9.2 18.3 12 20C14.8 18.3 18.1 18 21.2 18.7V5.3C18.1 4.6 14.8 4.9 12 6.6Z';
  const text = 'M5.4 9.2H9.4M5.4 11.7H9.4M5.4 14.2H8.4M14.6 9.2H18.6M14.6 11.7H18.6M15.6 14.2H18.6';
  return svg(line(book) + line('M12 6.6V20') + line(text, 0.85, ' opacity=".55"'));
}

/** Astronomy: a ringed planet and a star: the ring passes behind the planet and in front of it, with a gap where
 *  it crosses the planet's edge. */
function astronomy(): string {
  const cx = 10.8, cy = 13.2, rx = 9.4, ry = 2.9, t = -20, R = 5.1;
  const e = (deg: number) => { const a = (deg * Math.PI) / 180, c = Math.cos((t * Math.PI) / 180), s = Math.sin((t * Math.PI) / 180); const x = Math.cos(a) * rx, y = Math.sin(a) * ry; return [cx + x * c - y * s, cy + x * s + y * c]; };
  const front = `M${pt(e(0))}A${rx} ${ry} ${t} 0 1 ${pt(e(180))}`;
  return svg(mask('mi-ring', `<circle cx="${cx}" cy="${cy}" r="${R + 1.3}" fill="#000"/>`) + mask('mi-globe', `<path d="${front}" fill="none" stroke="#000" stroke-width="3"/>`)
    + `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" transform="rotate(${t} ${cx} ${cy})" fill="none" stroke="currentColor" stroke-width="1.15" mask="url(#mi-ring)"/>`
    + ring(cx, cy, R, 1.15, ' mask="url(#mi-globe)"') + line(front) + star(19.6, 4.6, 2.6));
}

export const MENU_ICONS: Record<MenuIconId, () => string> = { home, sky, astrology, tarot, alchemy, kabbalah, mysticism, quantum, library, astronomy };
export const menuIcon = (id: MenuIconId) => MENU_ICONS[id]();
