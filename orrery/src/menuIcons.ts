// Small emblems for the menu: the Tree of Life, the eye over the cross, and the vector equilibrium, each simplified
// from its full drawing in src/soon/figures.ts so it reads in a 40 px tile. Each draws in its own colour (gold, sea
// green, violet), set in style.css by the .mg-kabbalah, .mg-mysticism and .mg-quantum tiles.
import { TREE_AT, TREE_PATHS } from './soon/figures';

export type MenuIconId = 'kabbalah' | 'mysticism' | 'quantum';
const f = (n: number) => +n.toFixed(2);
const svg = (body: string) => `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">${body}</svg>`;

/** The Tree: the twenty-two paths as fine lines and the ten spheres as discs, 21 units tall. */
function tree(): string {
  const s = 20.6 / (486 - 34), at = (n: number) => { const [x, y] = TREE_AT[n - 1]; return [12 + (x - 150) * s, 1.7 + (y - 34) * s]; };
  const paths = TREE_PATHS.map(([a, b]) => { const [x1, y1] = at(a), [x2, y2] = at(b); return `M${f(x1)} ${f(y1)}L${f(x2)} ${f(y2)}`; }).join('');
  const spheres = TREE_AT.map((_, i) => { const [x, y] = at(i + 1); return `<circle cx="${f(x)}" cy="${f(y)}" r="1.45"/>`; }).join('');
  return svg(`<path d="${paths}" fill="none" stroke="currentColor" stroke-width=".7" opacity=".75"/><g fill="currentColor">${spheres}</g>`);
}

/** The eye over the cross: the triangle, the staff and its crossbar, a ring behind, and the eye on top with its
 *  pupil, the lines beneath cut away around the eye so nothing crosses it. */
function eye(): string {
  const almond = 'M4.2 12.2Q12 5.4 19.8 12.2Q12 18 4.2 12.2Z';
  const back = '<circle cx="12" cy="13" r="9.3" opacity=".55"/><path d="M12 2.2L21.6 19.4H2.4Z"/><path d="M12 4.6V23M7.6 8.3H16.4"/>';
  return svg(`<defs><mask id="mi-eye" maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24"><rect width="24" height="24" fill="#fff"/><path d="${almond}" fill="#000" stroke="#000" stroke-width="2.6" stroke-linejoin="round"/></mask></defs>`
    + `<g fill="none" stroke="currentColor" stroke-width="1.15" stroke-linejoin="round" stroke-linecap="round"><g mask="url(#mi-eye)">${back}</g><path d="${almond}" stroke-width="1.25"/></g>`
    + '<circle cx="12" cy="12" r="1.9" fill="currentColor"/>');
}

/** The vector equilibrium seen down an axis: the hexagon, the front triangle and its three faces, the back ones
 *  fainter, the twelve corners and the centre as points. */
function equilibrium(): string {
  const R = 10.4, r = R / Math.sqrt(3), P = (deg: number, rad: number) => { const a = (deg * Math.PI) / 180; return [12 + Math.cos(a) * rad, 12 + Math.sin(a) * rad]; };
  const pt = ([x, y]: number[]) => `${f(x)} ${f(y)}`;
  const H = (k: number) => pt(P(60 * k, R)), I = (k: number) => pt(P(30 + 60 * k, r));
  const hex = Array.from({ length: 6 }, (_, k) => `${k ? 'L' : 'M'}${H(k)}`).join('') + 'Z';
  const face = (k: number) => `M${H(k)}L${I(k)}L${H(k + 1)}`;
  const front = `${hex}M${I(0)}L${I(2)}L${I(4)}Z${face(0)}${face(2)}${face(4)}`;
  const back = `M${I(1)}L${I(3)}L${I(5)}Z${face(1)}${face(3)}${face(5)}`;
  const dots = Array.from({ length: 6 }, (_, k) => [P(60 * k, R), P(30 + 60 * k, r)]).flat().map(([x, y]) => `<circle cx="${f(x)}" cy="${f(y)}" r=".95"/>`).join('');
  return svg(`<g fill="none" stroke="currentColor" stroke-linejoin="round"><path d="${back}" stroke-width=".75" opacity=".45"/><path d="${front}" stroke-width="1.1"/></g>`
    + `<g fill="currentColor">${dots}<circle cx="12" cy="12" r="1.35"/></g>`);
}

export const MENU_ICONS: Record<MenuIconId, () => string> = { kabbalah: tree, mysticism: eye, quantum: equilibrium };
export const menuIcon = (id: MenuIconId) => MENU_ICONS[id]();
