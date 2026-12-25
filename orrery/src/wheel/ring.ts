// The wheel, drawn: twelve signs round a circle, running anticlockwise from Aries on the left as they do on a chart.
// One drawing serves the map, the pictures inside lessons, and the ring that is turned by hand.
import { SIGNS, type Element } from '../correspondences';
import { sigilPath } from '../deck/sigils';
import { ORBS, PLANETS, type Fig } from './course';
import { ORB_RGB } from './orbs';

export const EL_RGB: Record<Element, string> = { Fire: '255,134,74', Earth: '150,212,122', Air: '216,202,255', Water: '92,182,255' };
const R0 = 290, R1 = 232, f = (n: number) => n.toFixed(1);
/** A point at `lon` degrees round the wheel and `r` from the middle. */
export const at = (lon: number, r: number): [number, number] => { const a = (lon * Math.PI) / 180; return [-r * Math.cos(a), r * Math.sin(a)]; };
const p = (lon: number, r: number) => { const [x, y] = at(lon, r); return `${f(x)} ${f(y)}`; };
/** How far the ring is turned, in degrees clockwise, when sign `i` stands at the top; and the sign at the top of a ring turned so far. */
export const turnFor = (i: number) => 105 + 30 * i;
export const topAt = (turn: number) => Math.floor(((((turn - 90) % 360) + 360) % 360) / 30);
const MARK = { Cardinal: 'M0 -5.500L5 3.500H-5Z', Fixed: 'M-4 -4H4V4H-4Z', Mutable: 'M0 -4.500a4.500 4.500 0 1 0 .01 0Z' };

export interface RingOpts extends Fig {
  /** The map: the dark rings still to come, a rim that is lit or gold, and signs that can be opened. */
  map?: boolean; rim?: boolean; gold?: boolean; open?: boolean;
  /** The signs that have been met, which shine with a star each; one of them met just now; and the first half edged in gold. */
  met?: number[]; fresh?: number; half?: boolean;
  /** The whole wheel edged in gold, once all twelve signs are met. */
  whole?: boolean;
  /** The ring of the planets, lit and then gold; and planets that have just come into it. */
  pring?: boolean; pgold?: boolean; freshOrbs?: number[];
  /** The ring that is turned by hand: its marker, and how far it starts turned. */
  turn?: number; label?: string;
}
export function ringSvg(o: RingOpts): string {
  const hot = o.hot, seg = SIGNS.map((s, i) => {
    const a = i * 30, b = a + 30, m = a + 15, [cx, cy] = at(m, 261), [mx, my] = at(m, R1 - 14), d = (sigilPath(s.name) ?? '').split(/(?=M)/).map((q) => `<path d="${q.trim()}"/>`).join('');
    const cls = `zs e-${s.element.toLowerCase()}${hot ? (hot.includes(i) ? ' hot' : ' dim') : ''}${o.you === i ? ' you' : ''}${o.met?.includes(i) ? ' met' : ''}${o.fresh === i ? ' fresh' : ''}`, [sx, sy] = at(m, R0 - 9);
    // the glyph and the name stand upright however the ring is turned: the name under the glyph, both inside the band
    return `<g class="${cls}" data-s="${i}" style="--c:${EL_RGB[s.element]};--i:${i}"${o.open ? ` tabindex="0" role="button" aria-label="${s.name}"` : ''}>
      <path class="zs-b" d="M${p(a, R0)}A${R0} ${R0} 0 0 0 ${p(b, R0)}L${p(b, R1)}A${R1} ${R1} 0 0 1 ${p(a, R1)}Z"/>
      ${o.you === i ? `<path class="zs-you" d="M${p(a + 1.5, R0 + 8)}A${R0 + 8} ${R0 + 8} 0 0 0 ${p(b - 1.5, R0 + 8)}"/>` : ''}
      ${o.glyphs || o.names ? `<g transform="translate(${f(cx)} ${f(cy)})"><g class="up">${o.glyphs ? `<g class="zs-g" transform="${o.names ? 'translate(-14 -26) scale(.28)' : 'translate(-20 -20) scale(.4)'}">${d}</g>` : ''}${o.names ? `<text class="zs-n" y="${o.glyphs ? 17 : 1}">${s.name}</text>` : ''}</g></g>` : ''}
      ${o.met?.includes(i) ? `<circle class="zs-star" cx="${f(sx)}" cy="${f(sy)}" r="3.6"/>` : ''}
      ${o.modes ? `<g transform="translate(${f(mx)} ${f(my)})"><path class="up zs-m" d="${MARK[s.modality as keyof typeof MARK]}"/></g>` : ''}</g>`;
  }).join('');
  const ticks = Array.from({ length: 72 }, (_, i) => `<path d="M${p(i * 5, R0)}L${p(i * 5, R0 + (i % 6 ? 4 : 9))}"/>`).join('');
  const axes = o.axes ? `<g class="rg-axes">${[0, 1, 2, 3, 4, 5].map((i) => `<path class="${hot ? (hot.includes(i) ? 'hot' : 'dim') : ''}" style="--c:${EL_RGB[SIGNS[i].element]};--i:${i}" d="M${p(i * 30 + 15, R1 - 34)}L${p(i * 30 + 195, R1 - 34)}" pathLength="1"/>`).join('')}</g>` : '';
  const link = o.link ? `<path class="rg-link" style="--c:${EL_RGB[SIGNS[o.link[0]].element]}" d="M${o.link.map((i) => p(i * 30 + 15, R1 - 34)).join('L')}Z" pathLength="1"/>` : '';
  const start = o.start ? `<g class="rg-start"><path d="M${p(0, R1 - 8)}L${p(0, R0 + 16)}"/><g transform="translate(${p(-5.5, R0 + 15)})"><text class="up">start</text></g></g>` : '';
  const sun = o.sun != null ? `<g class="${o.orbit ? 'rg-orbit' : ''}"><g class="rg-sun" transform="translate(${p(o.sun, R1 - 34)})"><circle r="16" class="halo"/><circle r="8"/><circle r="2" class="dot"/></g></g>` : '';
  const inner = o.map ? `<g class="rg-dark"><circle r="176"/><circle r="124"/><circle r="74"/>${Array.from({ length: 12 }, (_, i) => `<path d="M${p(i * 30, 74)}L${p(i * 30, 124)}"/>`).join('')}<circle r="5" class="mid"/></g>` : '';
  // each planet sits in the ring inside the signs, at the middle of the first sign it rules
  const orbs = o.orbs?.length ? `<g class="rg-orbs">${o.orbs.map((k) => `<g class="rg-orb${o.freshOrbs?.includes(k) ? ' fresh' : ''}" style="--c:${ORB_RGB[k]};--i:${k}" transform="translate(${p(ORBS[k].homes[0] * 30 + 15, 150)})"><circle r="19"/><g class="up"><g transform="translate(-14.5 -14.5) scale(.29)">${(sigilPath(PLANETS[k].toLowerCase()) ?? '').split(/(?=M)/).map((q) => `<path d="${q.trim()}"/>`).join('')}</g></g></g>`).join('')}</g>` : '';
  const pring = o.pring ? `<g class="rg-pr${o.pgold ? ' gold' : ''}"><circle r="176"/><circle r="124"/></g>` : '';
  const body = `<g class="rg-ticks">${ticks}</g><circle class="rg-rim" r="${R0}"/><circle class="rg-rim in" r="${R1}"/>${inner}${seg}${o.whole ? `<circle class="rg-half whole" r="${R1}"/>` : o.half ? `<path class="rg-half" d="M${p(0.8, R1)}A${R1} ${R1} 0 0 0 ${p(179.2, R1)}"/>` : ''}${axes}${pring}${orbs}${link}${start}${sun}`;
  const turned = o.turn != null;
  return `<svg class="rg${o.map ? ' map' : ''}${o.rim === false ? ' unlit' : ''}${o.gold ? ' gold' : ''}${o.els ? ' els' : ''}${turned ? ' turns' : ''}" viewBox="-322 -322 644 644"${turned ? ` style="--rot:${o.turn}deg"` : ''} role="img" aria-label="${o.label ?? 'The wheel of the twelve signs'}">
    ${turned ? `<g class="rg-turn">${body}</g><path class="rg-mark" d="M-13 -321H13L0 -297Z"/>` : body}</svg>`;
}
