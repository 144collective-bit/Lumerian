// The wheel, drawn: twelve signs round a circle, running anticlockwise from Aries on the left as they do on a chart.
// One drawing serves the map, the pictures inside lessons, and the ring that is turned by hand.
import { SIGNS, type Element } from '../correspondences';
import { sigilPath } from '../deck/sigils';
import { ORBS, PLANETS, type Fig, type Sky } from './course';
import { ASP_D, ASP_RGB, HOUSE_RGB, ORB_RGB, RISE_D, THREE_AT, litPath } from './orbs';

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
  /** Today's sky on the map: the planets that have moved to where they are now, the Moon's phase in the middle, marks on those moving backwards, and its gold edge. */
  now?: { sky: Sky; moved: number[]; moon?: boolean; back?: boolean; gold?: boolean; fresh?: boolean };
  /** The ring that is turned by hand: its marker, and how far it starts turned. */
  turn?: number; label?: string;
  /** The lines and spokes in the middle softened, once the rest of the wheel is full. */
  calm?: boolean;
  /** You, at the centre: your Sun, Moon and rising signs (null where one is not known), how many of them are lit, and whether they are ringed, joined in a triangle and gold. The planet that rules the chart is ringed too. */
  trio?: { signs: (number | null)[]; n: number; ring?: boolean; joined?: boolean; gold?: boolean; ruler?: number | null; /** Five marks on the ring, one for each step of a reading. */ steps?: boolean };
  /** A beam of light to one sign; twelve stars round the rim; and the wheel finished, with a gold band outside it all. */
  beam?: number; stars?: boolean; fin?: boolean;
}
/** Each ring's shading has a name of its own, since several can stand on one page. */
let rings = 0;
export function ringSvg(o: RingOpts): string {
  const id = `rg${++rings}`;
  const hot = o.hot, seg = SIGNS.map((s, i) => {
    const a = i * 30, b = a + 30, m = a + 15, [cx, cy] = at(m, 261), [mx, my] = at(o.houses ? a + 22.5 : m, R1 - 14), d = (sigilPath(s.name) ?? '').split(/(?=M)/).map((q) => `<path d="${q.trim()}"/>`).join('');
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
  // Each planet sits in the ring inside the signs: at the middle of the first sign it rules, or where the sky has it.
  // Planets that stand close together step inwards, lane by lane, so that none hides another.
  const big = !!o.sky, PR = big ? 24 : 19, LANES = big ? [172, 118, 64] : o.trio ? [150, 103] : [150, 100, 52], need = (n: number) => (2 * Math.asin(PR / LANES[n]) * 180) / Math.PI + 2, apart = (a: number, b: number) => Math.abs(((a - b + 540) % 360) - 180), m360 = (x: number) => ((x % 360) + 360) % 360;
  // With the ring of houses drawn, each planet's tick runs right across it, so that its house can be read off.
  const HB = 32, tickIn = R1 - (o.houses ? HB : 11);
  const sky = o.sky ?? (o.now ? { lon: o.now.sky.lon, retro: o.now.back ? o.now.sky.retro : undefined, show: o.now.moved, phase: true } : null);
  const spots = (o.sky ? o.sky.show : o.orbs ?? []).map((k) => (sky?.show.includes(k) ? { k, lon: sky.lon[k], real: true } : { k, lon: ORBS[k].homes[0] * 30 + 15, real: false }));
  // A planet at home, or the one a question is about, stays exactly where it is. The rest take the first lane with room,
  // and then ease sideways until none touches its neighbour: a line still ties each to its true degree on the rim.
  const pos = spots.map((s) => s.lon), fixed = spots.map((s) => !s.real || s.k === o.sky?.mark), lanes: number[] = [], all = spots.map((_, i) => i), placed: number[] = [];
  for (const i of [...all].sort((a, b) => Number(fixed[b]) - Number(fixed[a]) || spots[a].k - spots[b].k)) {
    // the lane where it would have to push its neighbours least
    let best = 0, least = Infinity;
    for (let n = 0; n < LANES.length && least > 0; n++) { const cost = placed.filter((j) => lanes[j] === n).reduce((c, j) => c + Math.max(0, need(n) - apart(pos[j], pos[i])), 0); if (cost < least) { least = cost; best = n; } }
    lanes[i] = best; placed.push(i);
  }
  for (let n = 0; n < LANES.length; n++) {
    const inl = all.filter((i) => lanes[i] === n), sep = need(n);
    for (let it = 0; it < 160 && inl.length > 1; it++) {
      let any = false; inl.sort((a, b) => m360(pos[a]) - m360(pos[b]));
      for (let j = 0; j < inl.length; j++) { const a = inl[j], b = inl[(j + 1) % inl.length], d = m360(pos[b] - pos[a]); if (d >= sep - 0.05 || (fixed[a] && fixed[b])) continue; const push = (sep - d) / (fixed[a] || fixed[b] ? 1 : 2); if (!fixed[a]) pos[a] -= push; if (!fixed[b]) pos[b] += push; any = true; }
      if (!any) break;
    }
  }
  const elong = sky ? (((sky.lon[1] - sky.lon[0]) % 360) + 360) % 360 : 0, gs = PR / 65.5;
  const orbs = spots.length ? `<g class="rg-orbs${o.now?.gold ? ' gold' : ''}">${spots.map((s, i) => (s.real ? `<path class="rg-at" style="--c:${ORB_RGB[s.k]}" d="M${p(s.lon, R1)}L${p(s.lon, tickIn)}"/><path class="rg-ray" d="M${p(s.lon, tickIn)}L${p(pos[i], LANES[lanes[i]] + PR)}"/>` : '')).join('')}${spots.map((s, i) => `<g class="rg-orb${o.freshOrbs?.includes(s.k) ? ' fresh' : ''}${s.real ? ' now' : ''}${o.trio?.ring && o.trio.ruler === s.k ? ' ruler' : ''}${o.sky?.mark === s.k ? ' mark' : o.sky?.mark != null ? ' dim' : ''}" data-p="${s.k}" style="--c:${ORB_RGB[s.k]};--i:${s.k}" transform="translate(${p(pos[i], LANES[lanes[i]])})"><circle r="${PR}"/><g class="up">${s.k === 1 && s.real && sky?.phase ? `<circle class="rg-mk" r="${PR - 6}"/><path class="rg-ph" d="${litPath(0, 0, PR - 6, elong)}"/>` : `<g transform="translate(${f(-50 * gs)} ${f(-50 * gs)}) scale(${gs.toFixed(3)})">${(sigilPath(PLANETS[s.k].toLowerCase()) ?? '').split(/(?=M)/).map((q) => `<path d="${q.trim()}"/>`).join('')}</g>`}${s.real && sky?.retro?.[s.k] ? `<g class="rg-back" transform="translate(${f(PR * 0.78)} ${f(-PR * 0.78)})"><circle r="${f(PR * 0.42)}"/><text y="${f(PR * 0.15)}" font-size="${f(PR * 0.56)}">R</text></g>` : ''}</g></g>`).join('')}</g>` : '';
  // Aspects: lines under the discs, each in the colour of its kind. When every planet in question stands at its own degree in the
  // outer lane, a line runs from disc to disc. In a fuller sky, where planets have stepped inwards or aside, the lines run as they
  // do on a chart, between the true degrees on the rim. Planets together are too close for a line, so theirs is a band and an arc.
  const spot = (lon: number) => spots.findIndex((s) => s.real && s.lon === lon), disc = (lon: number): [number, number] | null => { const i = spot(lon); return i < 0 ? null : at(pos[i], LANES[lanes[i]]); };
  const onDiscs = !!o.lines?.every((l) => [l.a, l.b].every((lon) => { const i = spot(lon); return i < 0 || (lanes[i] === 0 && apart(pos[i], lon) < 0.5); }));
  const ends = (lon: number): { x: number; y: number; r: number } => { const d = onDiscs ? disc(lon) : null, [x, y] = d ?? at(lon, onDiscs ? R1 - 34 : tickIn); return { x, y, r: d ? PR : 0 }; };
  const badges: [number, number][] = [], discs = spots.map((_, i) => at(pos[i], LANES[lanes[i]]));
  const web = o.lines?.length ? `<g class="rg-web${o.pins ? ' gold' : ''}">${o.lines.map((l, n) => {
    const A = ends(l.a), B = ends(l.b), len = Math.hypot(B.x - A.x, B.y - A.y) || 1, ux = (B.x - A.x) / len, uy = (B.y - A.y) / len, cls = `rg-ln k${l.kind}${l.tight ? ' tight' : ''}${l.best ? ' best' : ''}`, st = `style="--c:${ASP_RGB[l.kind]};--i:${n}"`;
    const d = Math.abs(((l.a - l.b + 540) % 360) - 180), lo = ((l.a - l.b + 540) % 360) - 180 > 0 ? l.b : l.a;
    const line = l.kind ? `<path class="${cls}" ${st} d="M${f(A.x)} ${f(A.y)}L${f(B.x)} ${f(B.y)}" pathLength="1"/>` : `<path class="${cls}" ${st} d="M${p(lo - 1.5, R1 - 5)}A${R1 - 5} ${R1 - 5} 0 0 0 ${p(lo + d + 1.5, R1 - 5)}" pathLength="1"/>${disc(l.a) && disc(l.b) ? `<path class="${cls} tie" ${st} d="M${disc(l.a)!.map(f).join(' ')}L${disc(l.b)!.map(f).join(' ')}"/>` : ''}`;
    const pins = o.pins && l.kind ? `<circle class="rg-pin" cx="${f(A.x + ux * A.r)}" cy="${f(A.y + uy * A.r)}" r="4"/><circle class="rg-pin" cx="${f(B.x - ux * B.r)}" cy="${f(B.y - uy * B.r)}" r="4"/>` : '';
    return line + pins;
  }).join('')}</g>` : '';
  // The glyph of an aspect rides on the middle of its line, moved along it if a planet or another glyph is in the way.
  const marks = o.lines?.some((l) => l.glyph) ? `<g class="rg-asp">${o.lines.filter((l) => l.glyph).map((l) => {
    const A = ends(l.a), B = ends(l.b), free = (x: number, y: number) => discs.every(([dx, dy]) => Math.hypot(x - dx, y - dy) > PR + 19) && badges.every(([bx, by]) => Math.hypot(x - bx, y - by) > 36);
    const room = (x: number, y: number) => Math.min(...discs.map(([dx, dy]) => Math.hypot(x - dx, y - dy) - PR - 19), ...badges.map(([bx, by]) => Math.hypot(x - bx, y - by) - 36), 99);
    const tries: [number, number][] = [];
    if (!l.kind) { const mid = (Math.atan2(A.y + B.y, -(A.x + B.x)) * 180) / Math.PI, da = disc(l.a) ?? [A.x, A.y], db = disc(l.b) ?? [B.x, B.y], r0 = Math.min(Math.hypot(da[0], da[1]), Math.hypot(db[0], db[1])); for (const da of [0, 9, -9, 18, -18, 28, -28, 40, -40]) for (let r = r0 - PR - 24; r >= 0; r -= 14) tries.push(at(mid + da, r)); if (!tries.length) tries.push([0, 0]); }
    else for (const t of [0.5, 0.42, 0.58, 0.34, 0.66, 0.26, 0.74, 0.2, 0.8]) tries.push([A.x + (B.x - A.x) * t, A.y + (B.y - A.y) * t]);
    const [x, y] = tries.find(([qx, qy]) => free(qx, qy)) ?? tries.reduce((best, q) => (room(q[0], q[1]) > room(best[0], best[1]) ? q : best));
    badges.push([x, y]);
    return `<g class="rg-ag" style="--c:${ASP_RGB[l.kind]}" transform="translate(${f(x)} ${f(y)})"><g class="up"><circle r="17"/><g transform="translate(-12.5 -12.5) scale(.25)">${ASP_D[l.kind].split(/(?=M)/).map((d) => `<path d="${d.trim()}"/>`).join('')}</g></g></g>`;
  }).join('')}</g>` : '';
  // The houses: twelve slices in a band inside the signs, the 1st beginning on the left and the count running anticlockwise.
  // They do not turn with the signs, so when the wheel is spun to a rising sign the band is turned back by as much.
  const H = o.houses, spin = H?.spin ?? 0, cuspAt = (i: number) => m360((H?.cusps ? H.cusps[i % 12] : spin + i * 30) - spin), sweep = (i: number) => m360(cuspAt(i + 1) - cuspAt(i)) || 30;
  const hband = H ? `<g class="rg-hs${H.gold ? ' gold' : ''}"${spin ? ` transform="rotate(${f(-spin)})"` : ''}>${Array.from({ length: 12 }, (_, i) => {
    const a0 = cuspAt(i), a1 = a0 + sweep(i), cls = `hw${H.lit?.includes(i) ? ' lit' : ''}${H.hot?.includes(i) ? ' hot' : ''}${H.fresh?.includes(i) ? ' fresh' : ''}`;
    // the number sits in the middle of its slice, or to one side if a planet's tick crosses there
    const taken = [...spots.filter((s) => s.real).map((s) => m360(s.lon - spin)), ...(o.modes ? SIGNS.map((_, k) => m360(k * 30 + 22.5 - spin)) : [])], w = sweep(i), at0 = [0.5, 0.26, 0.74].map((t) => a0 + w * t).sort((x, y) => Math.min(...taken.map((t) => apart(t, y)), 99) - Math.min(...taken.map((t) => apart(t, x)), 99))[0], [nx, ny] = at(at0, R1 - HB / 2);
    return `<path class="${cls}" style="--c:${HOUSE_RGB(i)};--i:${i}" d="M${p(a0, R1)}A${R1} ${R1} 0 0 0 ${p(a1, R1)}L${p(a1, R1 - HB)}A${R1 - HB} ${R1 - HB} 0 0 1 ${p(a0, R1 - HB)}Z"/>${H.nums === false ? '' : `<text class="hn${H.lit?.includes(i) || H.hot?.includes(i) ? ' on' : ''}" x="${f(nx)}" y="${f(ny)}">${i + 1}</text>`}`;
  }).join('')}<circle class="hi" r="${R1 - HB}"/>${H.gold === 'all' ? `<circle class="hg" r="${R1 - HB}"/>` : H.gold ? `<path class="hg" d="M${p(0, R1 - HB)}A${R1 - HB} ${R1 - HB} 0 0 0 ${p(180, R1 - HB)}"/>` : ''}${H.horizon === 'ends' ? `<path class="hz" d="M${p(0, R0 + 15)}L${p(0, R1 - HB - 8)}M${p(180, R0 + 15)}L${p(180, R1 - HB - 8)}"/>` : H.horizon ? `<path class="hz" d="M${p(0, R0 + 15)}L${p(180, R0 + 15)}"/>` : ''}${H.mid ? `<path class="hz mid" d="M${p(90, R0 + 15)}L${p(90, R1 - HB - 8)}M${p(270, R0 + 15)}L${p(270, R1 - HB - 8)}"/>` : ''}</g>` : '';
  // The big three take the place of the Moon in the middle: the Moon is still on the ring, in its phase.
  const T = o.trio, trio = T ? `<g class="rg-trio up${T.gold ? ' gold' : ''}"><circle class="k${T.ring ? ' on' : ''}" r="74"/>${T.joined ? `<path class="tj" d="M${THREE_AT.map(([x, y]) => `${f(x * 38)} ${f(y * 38)}`).join('L')}Z" pathLength="1"/>` : ''}${T.signs.slice(0, T.n).map((s, i) => { const [x, y] = THREE_AT[i], d = s != null ? sigilPath(SIGNS[s].name) ?? '' : i === 2 ? RISE_D : sigilPath(i ? 'moon' : 'sun') ?? ''; return `<g class="t3${s == null ? ' none' : ''}" data-t="${i}" transform="translate(${f(x * 38)} ${f(y * 38)})"><circle r="25"/><g transform="translate(-17 -17) scale(.34)">${d.split(/(?=M)/).map((q) => `<path d="${q.trim()}"/>`).join('')}</g></g>`; }).join('')}${T.steps ? `<g class="st">${[0, 1, 2, 3, 4].map((i) => { const [x, y] = at(i * 36 + 288, 74); return `<circle cx="${f(x)}" cy="${f(y)}" r="4.6"/>`; }).join('')}</g>` : ''}</g>` : '';
  const moonMid = T ? trio : o.now?.moon ? `<g class="rg-moon${o.now.gold ? ' gold' : ''}"><circle class="k" r="36"/><circle class="rg-mk" r="26"/><path class="rg-ph" d="${litPath(0, 0, 26, (((o.now.sky.lon[1] - o.now.sky.lon[0]) % 360) + 360) % 360)}"/></g>` : '';
  const pring = o.pring ? `<g class="rg-pr${o.pgold ? ' gold' : ''}"><circle r="176"/><circle r="124"/></g>` : '';
  const beam = o.beam != null ? `<path class="rg-beam" d="M${p(o.beam * 30, 74)}L${p(o.beam * 30, tickIn)}A${tickIn} ${tickIn} 0 0 0 ${p(o.beam * 30 + 30, tickIn)}L${p(o.beam * 30 + 30, 74)}A74 74 0 0 1 ${p(o.beam * 30, 74)}Z"/>` : '';
  const stars = o.stars ? `<g class="rg-stars">${SIGNS.map((_, i) => { const [x, y] = at(i * 30 + 15, R0 + 17.5); return `<path style="--i:${i}" transform="translate(${f(x)} ${f(y)})" d="M0 -9L2 -2L9 0L2 2L0 9L-2 2L-9 0L-2 -2Z"/>`; }).join('')}</g>` : '';
  const fin = o.fin ? `<g class="rg-fin"><circle r="${R0 + 29}"/></g>` : '';
  const deep = `<defs><radialGradient id="${id}" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="${R0}"><stop offset="0" stop-color="#2b3377" stop-opacity=".62"/><stop offset=".5" stop-color="#141a48" stop-opacity=".72"/><stop offset=".793" stop-color="#070a22" stop-opacity=".92"/><stop offset=".804" stop-color="#0b0f2e" stop-opacity=".95"/><stop offset="1" stop-color="#28306a" stop-opacity=".9"/></radialGradient></defs><circle class="rg-deep" r="${R0}" fill="url(#${id})"/>`;
  const body = `${deep}<g class="rg-ticks">${ticks}</g><circle class="rg-rim" r="${R0}"/><circle class="rg-rim in" r="${R1}"/>${inner}${seg}${o.whole ? `<circle class="rg-half whole" r="${R1}"/>` : o.half ? `<path class="rg-half" d="M${p(0.8, R1)}A${R1} ${R1} 0 0 0 ${p(179.2, R1)}"/>` : ''}${axes}${pring}${beam}${hband}${web}${moonMid}${orbs}${marks}${link}${start}${sun}${fin}${stars}`;
  const turned = o.turn != null, spun = !turned && !!spin;
  return `<svg class="rg${o.map ? ' map' : ''}${o.rim === false ? ' unlit' : ''}${o.gold ? ' gold' : ''}${o.els ? ' els' : ''}${turned ? ' turns' : ''}${spun ? ' spun' : ''}${o.calm ? ' calm' : ''}" viewBox="-322 -322 644 644"${turned ? ` style="--rot:${o.turn}deg"` : spun ? ` style="--rot:${f(spin)}deg"` : ''} role="img" aria-label="${o.label ?? 'The wheel of the twelve signs'}">
    ${turned ? `<g class="rg-turn">${body}</g><path class="rg-mark" d="M-13 -321H13L0 -297Z"/>` : spun ? `<g class="rg-turn">${body}</g>` : body}</svg>`;
}
