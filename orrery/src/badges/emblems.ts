// The engraving on each badge: line drawings about a centre at 0,0, reaching 28 or so each way. `f` marks what is
// filled rather than drawn in line; the a- classes give each emblem its one small movement (badges.css).
const f = (n: number) => +n.toFixed(2);
const L = (d: string, c = '', x = '') => `<path d="${d}"${c ? ` class="${c}"` : ''}${x}/>`;
const O = (x: number, y: number, r: number, c = '') => `<circle cx="${f(x)}" cy="${f(y)}" r="${r}"${c ? ` class="${c}"` : ''}/>`;
const G = (c: string, body: string, x = '') => `<g class="${c}"${x}>${body}</g>`;
const at = (deg: number, r: number) => [Math.sin((deg * Math.PI) / 180) * r, -Math.cos((deg * Math.PI) / 180) * r];
const p = ([x, y]: number[]) => `${f(x)} ${f(y)}`;
/** `n` lines like the spokes of a wheel, from r0 to r1. */
const rays = (n: number, r0: number, r1: number, off = 0) => Array.from({ length: n }, (_, i) => `M${p(at((360 / n) * i + off, r0))}L${p(at((360 / n) * i + off, r1))}`).join('');
export const star = (n: number, R: number, r: number, x = 0, y = 0) => `M${Array.from({ length: n * 2 }, (_, i) => { const q = at((180 / n) * i, i % 2 ? r : R); return p([q[0] + x, q[1] + y]); }).join('L')}Z`;
const spark = (x: number, y: number, r = 4, c = 'f a-twinkle') => L(star(4, r, r * 0.3, x, y), c);
const card = (x: number, y: number, w = 15, h = 25) => `M${f(x - w / 2)} ${f(y - h / 2)}h${w}v${h}h${-w}Z`;
const FLAME = 'M0 14C-9 14-13 7-11 0C-10-4-6-6-6-12C-1-9 1-5 1-1C4-3 5-6 5-10C10-5 12 0 11 5C10 11 6 14 0 14Z';
const CRESCENT = 'M9-20A21 21 0 1 0 20 9A17 17 0 0 1 9-20Z';
const BOOK = 'M0 16C-7 11-16 10-25 12V-10C-16-12-7-11 0-6C7-11 16-12 25-10V12C16 10 7 11 0 16ZM0-6V16';
const crown = (y: number, s = 1) => `M${f(-20 * s)} ${f(y + 10 * s)}L${f(-24 * s)} ${f(y - 8 * s)}L${f(-11 * s)} ${f(y)}L0 ${f(y - 15 * s)}L${f(11 * s)} ${f(y)}L${f(24 * s)} ${f(y - 8 * s)}L${f(20 * s)} ${f(y + 10 * s)}Z`;
const link = (x: number, y: number, deg: number, w = 18, h = 11) => `<rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="${h / 2}" transform="translate(${f(x)} ${f(y)}) rotate(${deg})"/>`;

export const EMBLEMS: Record<string, string> = {
  // the birth chart: its wheel turning about the aspects
  chart: G('a-spin', O(0, 0, 27) + O(0, 0, 19) + L(rays(12, 19, 27))) + L(`M${p(at(20, 18))}L${p(at(140, 18))}L${p(at(262, 18))}Z`) + O(0, 0, 3.5, 'f a-pulse') + O(...(at(20, 18) as [number, number]), 2.6, 'f') + O(...(at(140, 18) as [number, number]), 2.6, 'f') + O(...(at(262, 18) as [number, number]), 2.6, 'f'),
  'read-1': L(BOOK) + L('M-19-4C-14-5-9-4-5-2M-19 3C-14 2-9 3-5 5M19-4C14-5 9-4 5-2M19 3C14 2 9 3 5 5', 'thin') + spark(0, -18, 7),
  'read-25': L('M-22 21H18V11H-22ZM-17 11H22V1H-17ZM-21 1H15V-9H-21Z') + L('M-15 21V11M-10 11V1M-14 1V-9', 'thin') + spark(2, -19, 8),
  'read-100': G('', L(BOOK), ' transform="translate(0 9)"') + G('a-pulse', L('M-15-14C-8-23 8-23 15-14C8-6-8-6-15-14Z') + O(0, -14, 4.5, 'f')) + L('M0-28V-24M-13-25L-11-22M13-25L11-22'),
  'lesson-1': G('a-sway', O(0, -15, 10) + O(0, -15, 4) + L('M0-5V26M0 25H10V19M0 16H7V11') + L('M-4-1H4')),
  'lesson-5': L('M0-17A17 17 0 0 0 0 17Z', 'f') + L('M0-17A17 17 0 0 1 0 17') + G('a-glow', L(`M${[200, 230, 260, 280, 310, 340].map((d) => `${p(at(d, 21))}L${p(at(d, 28))}`).join('M')}`)) + spark(9, -4, 3.5) + spark(8, 7, 2.6) + spark(23, -14, 3.5) + spark(24, 12, 3),
  'lesson-all': O(0, 0, 27) + L('M0-26L22.500 13H-22.500Z') + L('M-11.200-6.500H11.200V13H-11.200Z') + O(0, 3.2, 9.6) + G('a-glow', O(0, 3.2, 4, 'f')),
  'cards-1': G('a-fan-l', L(card(0, -1)), ' transform="rotate(-22 0 22)"') + G('a-fan-r', L(card(0, -1)), ' transform="rotate(22 0 22)"') + `<path d="${card(0, -2, 16, 27)}" class="solid"/>` + L(star(8, 6, 2.6, 0, -2), 'f a-twinkle'),
  'cards-25': G('a-sway', link(-11, -11, 45, 27, 15) + link(11, 11, 45, 27, 15) + link(0, 0, 45, 16, 5)) + spark(17, -17, 5) + spark(-17, 17, 5),
  'cards-all': G('a-spin', Array.from({ length: 10 }, (_, i) => link(...(at(i * 36, 24) as [number, number]), i * 36, 17, 8)).join('')) + L(crown(2, 0.52)) + L('M-10 10H10'),
  'streak-3': G('a-flame', L(FLAME) + L('M0 12C-4 11-5 7-2 3C2 6 4 9 0 12Z', 'f'), ' transform="translate(0 -7)"') + L('M-19 12H19C17 20 10 23 0 23S-17 20-19 12ZM-9 27H9'),
  'streak-7': G('a-spin', L(star(7, 28, 17))) + G('a-flame', L(FLAME, 'f'), ' transform="translate(0 0) scale(.72)"'),
  'streak-30': G('a-spin', Array.from({ length: 8 }, (_, i) => { const [x, y] = at(i * 45, 24), k = Math.min(i, 8 - i); return O(x, y, 3.8) + (k ? O(x, y, k * 0.95, 'f') : ''); }).join('')) + G('a-pulse', L(CRESCENT, 'f'), ' transform="scale(.6) rotate(12)"'),
  'journal-1': G('a-write', L('M20-26C4-22-8-8-12 12L-15 21M20-26C23-12 12 4-10 10') + L('M12-15L-11 11M4-15L6-9M-2-9L1-3', 'thin')) + L('M-19 25C-12 21-8 27-1 24S10 22 19 25'),
  'journal-10': L('M-17-24H14C17-24 19-22 19-19V24H-14C-17 24-19 22-19 19V-22C-19-23-18-24-17-24ZM-12-24V24') + L('M9 24V29L12 27L15 29V24', 'f') + G('a-pulse', L(CRESCENT, 'f'), ' transform="translate(3 -2) scale(.46)"') + spark(11, -13, 3),
  'reading-1': L(card(-18, 6, 13, 22) + card(18, 6, 13, 22)) + L(card(0, 3, 14, 25)) + G('a-glow', L(star(8, 8, 3.4, 0, -20), 'f')) + spark(0, 3, 4.5) + L('M-18 1V11M-22 6H-14M18 1V11M14 6H22', 'thin'),
  'reading-10': O(0, -5, 20) + L('M-13 13L-18 24H18L13 13M-22 27H22') + L('M-13-9A14 14 0 0 1-4-18', 'thin') + G('a-spin-c', spark(0, -5, 9) + O(-8, 2, 1.500, 'f') + O(9, -11, 1.500, 'f')),
  // the tarot Path
  'path-1': G('a-glow', O(0, -14, 6, 'f') + L(`M${[-90, -60, -30, 0, 30, 60, 90].map((d) => { const a = at(d, 9.5), b = at(d, 14); return `${f(a[0])} ${f(a[1] - 14)}L${f(b[0])} ${f(b[1] - 14)}`; }).join('M')}`)) + L('M-28 2C-20-5-13-6-6-1M6-1C13-7 21-6 28 2M-6-1H6') + L('M-1-1C-5 5 7 7 3 13C0 18-13 19-15 27H11C10 20 17 17 15 11C13 6 3 4 2-1Z', 'f'),
  'path-u1': L(card(-6, 5, 25, 37)) + `<path d="${card(-1, 1, 25, 37)}" class="solid"/>` + `<path d="${card(4, -4, 25, 37)}" class="solid"/>` + L(card(4, -4, 19, 31), 'thin') + G('a-glow', L(star(8, 8, 3.2, 4, -4), 'f')),
  'path-u2': G('a-sway', L('M-20 26L17-19') + L('M17-19C26-18 29-9 24-3C18 3 8 0 7-8C7-14 11-19 17-19ZM17-19C12-24 14-28 18-27C22-26 21-22 17-19Z') + O(14, -9, 1.500, 'f') + O(20, -7, 1.500, 'f')) + spark(-15, -12, 5) + spark(12, 17, 4),
  // the Hermit's lantern; the sun coming up over the moon; the wreath of The World
  'path-u3': G('a-sway', L('M-7-22A7 7 0 0 1 7-22M-12-14L-8-20H8L12-14ZM-11-14V16M11-14V16M-14 16H14V22H-14Z') + L(star(6, 9, 4.6, 0, 1), 'f a-pulse')) + G('a-glow', L('M-17-4L-26-8M-18 4H-27M-17 11L-25 15M17-4L26-8M18 4H27M17 11L25 15')),
  'path-u4': G('a-glow', L(`M${[-75, -50, -25, 0, 25, 50, 75].map((d) => { const a = at(d, 17), b = at(d, 24); return `${f(a[0])} ${f(a[1])}L${f(b[0])} ${f(b[1])}`; }).join('M')}`)) + L('M-12 3A12 12 0 0 1 12 3Z', 'f') + L('M-28 3H28') + L('M-15 9A17 17 0 0 0 15 9A22 22 0 0 1-15 9Z', 'f') + spark(-22, 14, 3.5) + spark(22, 14, 3.5),
  // the four elements, two pointing up and two down, about a turning number wheel
  'path-u5': G('a-spin', O(0, 0, 27) + L(rays(10, 23, 27))) + G('a-glow', L('M-9-17L-1-3H-17ZM-9 17L-1 3H-17Z') + L('M9-17L17-3H1ZM4.500-9H13.500M9 17L17 3H1ZM4.500 9H13.500')) + O(0, 0, 2, 'f a-pulse'),
  // three crossed wands, budding, with a flame above where they meet
  'path-u6': L('M-17 25L11-1M17 25L-11-1M0 26V6M-20 28L-14 22M20 28L14 22') + L('M-10 18Q-17 17-18 11Q-11 11-10 18ZM10 18Q17 17 18 11Q11 11 10 18Z', 'f') + G('a-glow', L(FLAME, 'f'), ' transform="translate(0 -13)"') + spark(-20, -12, 3.5) + spark(20, -12, 3.5),
  // a brimming cup, and a heart rising out of it
  'path-u7': L('M-17-4C-17 8-8 13 0 13C8 13 17 8 17-4ZM0 13V22M-10 26Q0 18 10 26Z') + L('M-15.500 1C-10-2-5 4 0 1C5-2 10 4 15.500 1C14 8 7 11.500 0 11.500C-7 11.500-14 8-15.500 1Z', 'f') + G('a-pulse', L('M0-9C-8-15-9-19-7-22C-5-25-1-24 0-20C1-24 5-25 7-22C9-19 8-15 0-9Z', 'f')) + spark(-18, -15, 3.5) + spark(18, -15, 3.5),
  // an upright sword through a crown, with the light running off its edge
  'path-u8': L('M-3-24L0-28L3-24V10H-3ZM0-23V8') + L('M-12 10H12V14H-12ZM-2 14H2V22H-2Z', 'f') + O(0, 25, 2.6, 'f') + L('M-14-6L-17-17L-9-12M14-6L17-17L9-12M-14-6H-3M3-6H14M-13-2H-3M3-2H13') + G('a-glow', L('M-20 4L-26 7M20 4L26 7M-19-1H-26M19-1H26')),
  // a coin ripe on the vine, with leaves about it
  'path-u9': G('a-sway', L('M0 28C-3 20-20 20-22 6C-24-8-14-22 0-23C14-22 24-8 22 6C20 20 3 20 0 28') + L([[-22, 6, -100], [-17, -13, -50], [17, -13, 50], [22, 6, 100], [-14, 19, -140], [14, 19, 140]].map(([x, y, d]) => { const [a, b] = at(d, 9), [c, e] = at(d + 90, 3.4); return `M${f(x)} ${f(y)}Q${f(x + a / 2 + c)} ${f(y + b / 2 + e)} ${f(x + a)} ${f(y + b)}Q${f(x + a / 2 - c)} ${f(y + b / 2 - e)} ${f(x)} ${f(y)}Z`; }).join(''), 'f')) + O(0, 0, 13) + G('a-glow', L(`M${[0, 144, 288, 72, 216].map((d) => p(at(d, 12))).join('L')}Z`)),
  // a crown over an empty throne; and a fan of cards inside a ring of seventy-eight points
  'path-u10': L('M-12 26V-4L0-10L12-4V26M-12 12H12M-17 26V8M17 26V8M-20 26H20') + G('a-glow', L(crown(-17, 0.5), 'f')) + spark(-20, -8, 3.5) + spark(20, -8, 3.5),
  'path-deck': G('a-spin', Array.from({ length: 78 }, (_, i) => O(...(at(i * (360 / 78), i % 2 ? 24.6 : 27.2) as [number, number]), 0.75, 'f')).join('')) + L(card(0, 0, 13, 22), '', ' transform="rotate(-34 0 14)"') + L(card(0, 0, 13, 22), '', ' transform="rotate(34 0 14)"') + `<path d="${card(0, -3, 15, 25)}" class="solid"/>` + G('a-pulse', L(star(8, 6, 2.4, 0, -3), 'f')),
  // one card, the same whichever way up it lies, and the way round between them
  'path-u11': L(card(0, 0, 21, 35)) + L(star(5, 5.5, 2.3, 0, -8), 'f') + L(star(5, 5.5, 2.3), 'f', ' transform="translate(0 8) rotate(180)"') + L('M-7 0H7', 'thin') + G('a-spin', L('M-14-20A24.500 24.500 0 0 1 14-20M14 20A24.500 24.500 0 0 1-14 20') + L('M19-15.500L11.500-17L16-23.500ZM-19 15.500L-11.500 17L-16 23.500Z', 'f')),
  // a whole Celtic Cross under a turning sun: six cards and the staff of four
  'path-u12': G('a-spin', L(rays(24, 24.500, 27.500)) + O(0, 0, 24)) + L([[-6, 0], [-6, -11.500], [-6, 11.500], [-14, 0], [2, 0], [11.500, -13.500], [11.500, -4.500], [11.500, 4.500], [11.500, 13.500]].map(([x, y]) => card(x, y, 4.800, 7.800)).join('')) + G('a-glow', L(card(-6, 0, 8.500, 3.200), 'f')),
  // forty points around the four suits: a wand, a cup, a sword and a coin
  'path-forty': G('a-spin', Array.from({ length: 40 }, (_, i) => O(...(at(i * 9, i % 10 ? 26.5 : 25.5) as [number, number]), i % 10 ? 1 : 2, 'f')).join('')) + L('M0-3V3M-3 0H3', 'thin') + L('M0-21V-7M0-17L4-20M0-13L-4-16') + L('M8-5H20C20 2 17 4 14 4C11 4 8 2 8-5ZM14 4V8M10 9H18') + L('M0 7L2 10V18H-2V10ZM-5 18H5M0 18V22') + O(-14, 0, 6.5) + G('a-glow', L(`M${[0, 144, 288, 72, 216].map((d) => { const q = at(d, 6); return p([q[0] - 14, q[1]]); }).join('L')}Z`)),
  // four roads that meet, with a suit's sign at the end of each
  'path-crossed': L('M-3.500-14V-3.500H-14M3.500-14V-3.500H14M-3.500 14V3.500H-14M3.500 14V3.500H14') + G('a-spin', L(star(4, 7, 2.2), 'f')) + L('M0-27C-5-22-4-17 0-17C4-17 5-22 0-27ZM0 27C-6 21-4 17 0 17C4 17 6 21 0 27Z', 'f') + L('M17-4L27 0L17 4L20 0Z', 'f') + O(-22, 0, 5) + O(-22, 0, 1.6, 'f') + G('a-glow', L('M-12-12L-19-19M12-12L19-19M-12 12L-19 19M12 12L19 19')),
  // the wheel of twelve signs about the seven old lights
  'path-above': G('a-spin', O(0, 0, 27) + O(0, 0, 20) + L(rays(12, 20, 27, 15)) + Array.from({ length: 12 }, (_, i) => O(...(at(i * 30, 23.5) as [number, number]), 1.3, 'f')).join('')) + G('a-glow', L(rays(8, 7.5, 11))) + O(0, 0, 5, 'f') + Array.from({ length: 6 }, (_, i) => O(...(at(i * 60 + 30, 14.5) as [number, number]), 1.9, 'f')).join(''),
  'path-majors': G('', Array.from({ length: 22 }, (_, i) => { const d = (360 / 22) * (i + 0.5), a = (d * Math.PI) / 180; return `<path class="f" d="M0-4.600C2.400-1.500 2.400 1.500 0 4.600C-2.400 1.500-2.400-1.500 0-4.600Z" transform="translate(${f(Math.sin(a) * 19)} ${f(-Math.cos(a) * 24.5)}) rotate(${f(d + (d < 180 ? -62 : -118))})"/>`; }).join('')) + G('a-spin', L(star(8, 12, 5))) + O(0, 0, 3, 'f a-pulse'),
  'path-perfect': L('M-14-18H14L26-4L0 26L-26-4ZM-26-4H26M-14-18L-8-4L0 26L8-4L14-18M-8-4L0-18L8-4') + spark(20, -22, 5),
  'path-perfect-10': G('a-glow', L(rays(16, 21, 28))) + L('M-25 0C-13-15 13-15 25 0C13 15-13 15-25 0Z') + O(0, 0, 9) + L('M0-6L5 0L0 6L-5 0Z', 'f a-pulse'),
  'path-speed': L('M0-8V27M-8 20H8') + G('a-wing-l', L('M-3-10C-12-22-22-22-28-19C-26-13-20-11-16-11C-19-8-13-4-9-5C-9-1-5 0-3-2')) + G('a-wing-r', L('M3-10C12-22 22-22 28-19C26-13 20-11 16-11C19-8 13-4 9-5C9-1 5 0 3-2')) + O(0, -13, 4.5, 'f') + L('M0 2C-9 4-9 10 0 12S7 18 0 20M0 2C9 4 9 10 0 12S-7 18 0 20'),
  'path-colour': L('M-4-20L15 14H-23Z') + L('M-30 5L-13-1', '') + G('a-glow', ['#ff7a6b', '#ffcf5e', '#7fe39a', '#6cc4ff', '#c79bff'].map((c, i) => L(`M5 ${f(-3 + i * 1.1)}L29 ${f(-8 + i * 5.2)}`, 'hue', ` style="--h:${c}"`)).join('')),
  'path-gold': G('a-glow', L(rays(20, 23, 28, 9))) + `<path d="${card(0, 0, 22, 34)}" class="solid"/>` + L(crown(1, 0.36)) + L('M-7.500 8H7.500') + L(card(0, 0, 17, 29), 'thin'),
  'path-quests': G('a-spin', [0, 120, 240].map((d) => O(...(at(d, 11) as [number, number]), 14)).join('')) + O(0, 0, 3, 'f a-pulse'),
  'path-quests-10': G('a-pulse', L('M0 24C-26 6-22-10-11-10C-5-10-1-6 0-3C1-6 5-10 11-10C22-10 26 6 0 24Z')) + G('a-flame', L(FLAME, 'f'), ' transform="translate(0 -18) scale(.62)"') + L('M-28 2L-22 3M28 2L22 3M-23 17L-18 14M23 17L18 14'),
  'path-reader': L(crown(2, 1.05)) + L('M-20 18H20M-20 22H20') + O(0, 3, 3.5, 'f a-twinkle') + O(-11, 6, 2.2, 'f') + O(11, 6, 2.2, 'f') + O(0, -17, 2.4, 'f') + O(-25, -9, 2.2, 'f') + O(25, -9, 2.2, 'f'),
  'path-thirteen': L('M-17-26H17M-17 26H17M-13-26C-13-10-3-6-3 0S-13 10-13 26M13-26C13-10 3-6 3 0S13 10 13 26') + L('M-9 25C-7 17 7 17 9 25Z', 'f') + L('M-8-14H8L0-4Z', 'f') + L('M0-2V20', 'a-sand'),
  'path-night': G('a-rock', L(CRESCENT, 'f'), ' transform="translate(-3 -2)"') + spark(13, -14, 6) + spark(20, 1, 3.5) + spark(6, -2, 3) + L('M-24 24C-22 18-15 18-12 21C-9 15 1 16 3 21C7 18 13 20 13 24Z', 'solid'),
  'path-return': G('a-spin', L('M8-23A24 24 0 1 0 23-8') + L('M10-29L23-22L12-15C13-20 13-24 10-29Z', 'f') + L('M23-8C24-12 23-15 20-18', 'thin')) + L(star(8, 10, 4), 'f a-pulse'),
  // a secret still kept
  '?': O(0, -7, 9) + L('M-4 1L-8 20H8L4 1') + G('a-twinkle', O(0, -7, 3, 'f')),
};
