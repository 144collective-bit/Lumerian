// The bindings: each book has its own cover, tooled in gilt. Everything here is drawn as SVG in the foil colour
// (currentColor), so a cover stays sharp at any size and takes each of the orrery's styles. The same drawing is
// the cover on the shelf and the book shown beside its contents in the reader.
import { type Book, esc } from './data';

/** cloth or leather, and the colour of the foil, for each of the orrery's styles */
type Binding = Record<string, [string, string]>;
const BINDINGS: Record<string, Binding> = {
  // the Lumerian page is black and white; its books keep their coloured leather and gold
  lumerian: { hall: ['#4b1915', '#dcb66c'], bullinger: ['#142443', '#d8b56e'], isis1: ['#1b3124', '#d6b26a'], isis2: ['#2e1f12', '#dcb66c'], kjv1: ['#0d0d0f', '#dcb66c'], kjv2: ['#2a1230', '#dcb66c'] },
  observatory: { hall: ['#4b1915', '#dcb66c'], bullinger: ['#142443', '#d8b56e'], isis1: ['#1b3124', '#d6b26a'], isis2: ['#2e1f12', '#dcb66c'], kjv1: ['#0d0d0f', '#dcb66c'], kjv2: ['#2a1230', '#dcb66c'] },
  alchemical: { hall: ['#3a1410', '#c9a45c'], bullinger: ['#101a33', '#c9a45c'], isis1: ['#16261b', '#c9a45c'], isis2: ['#25190e', '#c9a45c'], kjv1: ['#0b0a09', '#c9a45c'], kjv2: ['#221026', '#c9a45c'] },
  neon: { hall: ['#2a0f3d', '#c084fc'], bullinger: ['#0f1a3d', '#5ef2ff'], isis1: ['#1d0b33', '#e0b3ff'], isis2: ['#0c2230', '#5ef2ff'], kjv1: ['#0a0a14', '#5ef2ff'], kjv2: ['#2b0b33', '#e0b3ff'] },
};
export function bindingOf(id: string): [string, string] {
  const set = BINDINGS[document.documentElement.dataset.theme ?? ''] ?? BINDINGS.lumerian;
  return set[id] ?? set.hall;
}

export const W = 300;   // a cover is drawn 300 wide; its height follows the book
const f = (x: number) => x.toFixed(1);
const pt = (cx: number, cy: number, r: number, deg: number) => { const a = (deg * Math.PI) / 180; return [cx + r * Math.cos(a), cy + r * Math.sin(a)] as const; };
const poly = (ps: (readonly [number, number])[]) => ps.map(([x, y]) => `${f(x)},${f(y)}`).join(' ');
/** a star of n points */
const star = (cx: number, cy: number, n: number, R: number, r: number, rot = -90) =>
  poly(Array.from({ length: n * 2 }, (_, k) => pt(cx, cy, k % 2 ? r : R, rot + (k * 180) / n)));
/** a small four-rayed sparkle */
const spark = (x: number, y: number, s: number) => `<polygon points="${star(x, y, 4, s, s * 0.28)}" fill="currentColor" stroke="none"/>`;
const rnd = (seed: number) => () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
const roman = (n: number) => [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']]
  .reduce((s, [v, r]) => { while (n >= (v as number)) { s += r; n -= v as number; } return s; }, '');

// ---- the emblems ----

/** Hall: the stone of the philosophers (circle, triangle, square, circle) in a glory of rays, the eye at its heart. */
function hall(cx: number, cy: number, R: number) {
  let rays = '';
  for (let k = 0; k < 72; k++) {
    const long = k % 6 === 0, mid = k % 3 === 0;
    const [x1, y1] = pt(cx, cy, R + 5, k * 5 - 90), [x2, y2] = pt(cx, cy, R + (long ? 24 : mid ? 15 : 10), k * 5 - 90);
    rays += `<path d="M${f(x1)} ${f(y1)}L${f(x2)} ${f(y2)}" stroke-width="${long ? 1.5 : 0.8}"/>`;
  }
  const tri = [-90, 30, 150].map((a) => pt(cx, cy, R, a));
  const r = R / 2, s = r / Math.SQRT2, e = s * 0.62;
  return `<g fill="none" stroke="currentColor" stroke-width="1.3">${rays}`
    + `<circle cx="${cx}" cy="${cy}" r="${R}" stroke-width="2"/><circle cx="${cx}" cy="${cy}" r="${R - 5}" stroke-width=".6"/>`
    + `<polygon points="${poly(tri)}" stroke-width="1.6"/>`
    + `<circle cx="${cx}" cy="${cy}" r="${f(r)}" stroke-width=".7"/>`
    + `<rect x="${f(cx - s)}" y="${f(cy - s)}" width="${f(2 * s)}" height="${f(2 * s)}" stroke-width="1.4"/>`
    + `<circle cx="${cx}" cy="${cy}" r="${f(s)}" fill="currentColor" fill-opacity=".1"/>`
    // the eye
    + `<path d="M${f(cx - e)} ${cy}Q${cx} ${f(cy - e * 0.82)} ${f(cx + e)} ${cy}Q${cx} ${f(cy + e * 0.82)} ${f(cx - e)} ${cy}Z" stroke-width="1.4"/>`
    + `<circle cx="${cx}" cy="${cy}" r="${f(e * 0.36)}"/><circle cx="${cx}" cy="${cy}" r="${f(e * 0.15)}" fill="currentColor" stroke="none"/>`
    + tri.map(([x, y]) => `<circle cx="${f(x)}" cy="${f(y)}" r="3.2" fill="currentColor" stroke="none"/>`).join('')
    + `</g>`;
}

/** Bullinger: the circle of the twelve signs, a few stars joined in each house, and the star in the midst. */
function bullinger(cx: number, cy: number, R: number) {
  const r1 = R - 4, r2 = R - 30, r3 = R - 35;
  let out = `<g fill="none" stroke="currentColor" stroke-width="1.2"><circle cx="${cx}" cy="${cy}" r="${R}" stroke-width="2"/><circle cx="${cx}" cy="${cy}" r="${r1}" stroke-width=".6"/>`
    + `<circle cx="${cx}" cy="${cy}" r="${r2}"/><circle cx="${cx}" cy="${cy}" r="${r3}" stroke-width=".5"/>`;
  const next = rnd(1893);
  for (let k = 0; k < 12; k++) {
    const a = k * 30 - 90;
    const [x1, y1] = pt(cx, cy, r2, a), [x2, y2] = pt(cx, cy, r1, a);
    out += `<path d="M${f(x1)} ${f(y1)}L${f(x2)} ${f(y2)}" stroke-width=".8"/>`;
    // a little constellation in this house
    const n = 3 + Math.floor(next() * 2);
    const stars = Array.from({ length: n }, (_, j) => pt(cx, cy, r2 + 6 + next() * (r1 - r2 - 12), a + 5 + ((j + next() * 0.6) * 20) / n));
    out += `<polyline points="${poly(stars)}" stroke-width=".5" opacity=".8"/>`
      + stars.map(([x, y], j) => `<circle cx="${f(x)}" cy="${f(y)}" r="${j === 1 ? 1.9 : 1.2}" fill="currentColor" stroke="none"/>`).join('');
  }
  // degree ticks outside the ring
  for (let k = 0; k < 72; k++) { const [x1, y1] = pt(cx, cy, R + 4, k * 5), [x2, y2] = pt(cx, cy, R + (k % 6 ? 8 : 12), k * 5); out += `<path d="M${f(x1)} ${f(y1)}L${f(x2)} ${f(y2)}" stroke-width=".7"/>`; }
  out += `<polygon points="${star(cx, cy, 8, r3 - 6, (r3 - 6) * 0.2, -67.5)}" stroke-width=".7" opacity=".75"/>`
    + `<polygon points="${star(cx, cy, 8, r3 - 3, (r3 - 3) * 0.3)}" fill="currentColor" fill-opacity=".12" stroke-width="1.4"/>`
    + `<circle cx="${cx}" cy="${cy}" r="${f(r3 * 0.2)}"/><circle cx="${cx}" cy="${cy}" r="2.6" fill="currentColor" stroke="none"/></g>`;
  return out;
}

/** Isis: the gate of the temple under her crown. In the first volume the veil is drawn aside on her star; in the second the ankh stands in the gate. */
function isis(cx: number, cy: number, R: number, second: boolean) {
  const k = R / 100, X = (x: number) => f(cx + x * k), Y = (y: number) => f(cy + y * k);
  let out = `<g fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round" stroke-linecap="round">`;
  // her crown: the disc of the sun between the horns
  out += `<circle cx="${X(0)}" cy="${Y(-97)}" r="${f(13 * k)}" fill="currentColor" fill-opacity=".14" stroke-width="1.6"/>`
    + `<path d="M${X(-9)} ${Y(-80)}C${X(-30)} ${Y(-84)} ${X(-36)} ${Y(-104)} ${X(-27)} ${Y(-122)}C${X(-27)} ${Y(-104)} ${X(-22)} ${Y(-92)} ${X(-9)} ${Y(-80)}Z" fill="currentColor" fill-opacity=".5"/>`
    + `<path d="M${X(9)} ${Y(-80)}C${X(30)} ${Y(-84)} ${X(36)} ${Y(-104)} ${X(27)} ${Y(-122)}C${X(27)} ${Y(-104)} ${X(22)} ${Y(-92)} ${X(9)} ${Y(-80)}Z" fill="currentColor" fill-opacity=".5"/>`;
  // the cornice, flaring outward, and its torus
  out += `<path d="M${X(-78)} ${Y(-58)}L${X(-90)} ${Y(-76)}L${X(90)} ${Y(-76)}L${X(78)} ${Y(-58)}Z" fill="currentColor" fill-opacity=".1" stroke-width="1.6"/>`;
  for (let i = -7; i <= 7; i++) out += `<path d="M${X(i * 10.4)} ${Y(-60)}L${X(i * 11.6)} ${Y(-74)}" stroke-width=".6"/>`;
  out += `<rect x="${X(-78)}" y="${Y(-58)}" width="${f(156 * k)}" height="${f(7 * k)}" stroke-width="1.1"/>`;
  // the two towers, leaning in as a pylon does, and the threshold
  out += `<path d="M${X(-74)} ${Y(-51)}L${X(-52)} ${Y(-51)}L${X(-48)} ${Y(92)}L${X(-82)} ${Y(92)}Z" stroke-width="1.5"/><path d="M${X(74)} ${Y(-51)}L${X(52)} ${Y(-51)}L${X(48)} ${Y(92)}L${X(82)} ${Y(92)}Z" stroke-width="1.5"/>`;
  for (const s of [-1, 1]) for (let j = 0; j < 4; j++) out += `<path d="M${X(s * (55.5 + j * 0.8))} ${Y(-28 + j * 30)}L${X(s * (72.5 + j * 1.9))} ${Y(-28 + j * 30)}" stroke-width=".6" opacity=".8"/>`;
  out += `<path d="M${X(-92)} ${Y(92)}H${X(92)}M${X(-98)} ${Y(99)}H${X(98)}" stroke-width="1.6"/>`;
  if (!second) {
    // the veil, parted: folds falling from the lintel to either tower
    for (const s of [-1, 1]) for (let j = 0; j < 5; j++) {
      const top = 3 + j * 11, low = 49 - j * 0.6;
      out += `<path d="M${X(s * top)} ${Y(-51)}C${X(s * (top + 4))} ${Y(-6 + j * 7)} ${X(s * (low - 16 + j * 3))} ${Y(44 + j * 5)} ${X(s * low)} ${Y(62 + j * 7)}" stroke-width="${j ? 0.8 : 1.5}"/>`;
    }
    // Sothis, her star, in the gate
    let rays = '';
    for (let j = 0; j < 16; j++) { const [x1, y1] = pt(cx, cy + 34 * k, 25 * k, j * 22.5), [x2, y2] = pt(cx, cy + 34 * k, (j % 2 ? 30 : 36) * k, j * 22.5); rays += `<path d="M${f(x1)} ${f(y1)}L${f(x2)} ${f(y2)}" stroke-width=".7"/>`; }
    out += rays + `<polygon points="${star(cx, cy + 34 * k, 8, 21 * k, 7.5 * k)}" fill="currentColor" fill-opacity=".85" stroke-width="1"/>`;
  } else {
    // the veil gathered up under the lintel
    for (const s of [-1, 1]) for (let j = 0; j < 3; j++) out += `<path d="M${X(s * 2)} ${Y(-51)}C${X(s * 14)} ${Y(-30 + j * 7)} ${X(s * 38)} ${Y(-30 + j * 7)} ${X(s * 51.5)} ${Y(-44 + j * 10)}" stroke-width="${j === 2 ? 1.4 : 0.8}"/>`;
    // the ankh
    out += `<path d="M${X(0)} ${Y(22)}C${X(-26)} ${Y(4)} ${X(-17)} ${Y(-24)} ${X(0)} ${Y(-24)}C${X(17)} ${Y(-24)} ${X(26)} ${Y(4)} ${X(0)} ${Y(22)}Z" stroke-width="${f(5.5 * k)}"/>`
      + `<path d="M${X(-27)} ${Y(27)}H${X(27)}M${X(0)} ${Y(24)}V${Y(84)}" stroke-width="${f(6.5 * k)}" stroke-linecap="butt"/>`;
    out += spark(cx - 31 * k, cy + 60 * k, 4 * k) + spark(cx + 31 * k, cy + 60 * k, 4 * k);
  }
  return out + `</g>`;
}

/** The glory both volumes of the Bible share: a circle of rays, long at the four quarters. */
function glory(cx: number, cy: number, R: number) {
  let out = '';
  for (let k = 0; k < 48; k++) {
    const q = k % 12 === 0, m = k % 4 === 0;
    const [x1, y1] = pt(cx, cy, R + 5, k * 7.5 - 90), [x2, y2] = pt(cx, cy, R + (q ? 26 : m ? 15 : 9), k * 7.5 - 90);
    out += `<path d="M${f(x1)} ${f(y1)}L${f(x2)} ${f(y2)}" stroke-width="${q ? 1.6 : 0.8}"/>`;
  }
  return out + `<circle cx="${cx}" cy="${cy}" r="${R}" stroke-width="2"/><circle cx="${cx}" cy="${cy}" r="${R - 5}" stroke-width=".6"/>`;
}

/** The Old Testament: the two tables of the law in their glory. */
function tablets(cx: number, cy: number, R: number) {
  const w = R * 0.48, h = R * 1.02, g = R * 0.05, top = cy - h * 0.56;
  let out = `<g fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round">${glory(cx, cy, R)}`;
  for (const s of [-1, 1]) {
    const x0 = s < 0 ? cx - g - w : cx + g, r = w / 2;
    out += `<path d="M${f(x0)} ${f(top + h)}V${f(top + r)}A${f(r)} ${f(r)} 0 0 1 ${f(x0 + w)} ${f(top + r)}V${f(top + h)}Z" fill="currentColor" fill-opacity=".1" stroke-width="1.7"/>`
      + `<path d="M${f(x0 + 4)} ${f(top + h - 4)}V${f(top + r)}A${f(r - 4)} ${f(r - 4)} 0 0 1 ${f(x0 + w - 4)} ${f(top + r)}V${f(top + h - 4)}Z" stroke-width=".6"/>`;
    // five commandments to a table
    for (let j = 0; j < 5; j++) { const y = top + r + 6 + j * ((h - r - 16) / 4.6); out += `<path d="M${f(x0 + w * 0.24)} ${f(y)}H${f(x0 + w * (j % 2 ? 0.66 : 0.76))}" stroke-width="1.5"/>`; }
  }
  return out + `<path d="M${f(cx - g - w - 8)} ${f(top + h + 6)}H${f(cx + g + w + 8)}" stroke-width="1.6"/></g>`;
}

/** The New Testament: the cross in the same glory. */
function cross(cx: number, cy: number, R: number) {
  const t = R * 0.1, up = R * 0.68, down = R * 0.74, arm = R * 0.46, at = cy - R * 0.22, fl = t * 0.7;
  // a cross whose arms flare a little at their ends
  const d = `M${f(cx - t)} ${f(at - t)}L${f(cx - t - fl)} ${f(cy - up)}H${f(cx + t + fl)}L${f(cx + t)} ${f(at - t)}L${f(cx + arm)} ${f(at - t - fl)}V${f(at + t + fl)}L${f(cx + t)} ${f(at + t)}`
    + `L${f(cx + t + fl)} ${f(cy + down)}H${f(cx - t - fl)}L${f(cx - t)} ${f(at + t)}L${f(cx - arm)} ${f(at + t + fl)}V${f(at - t - fl)}Z`;
  return `<g fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round">${glory(cx, cy, R)}`
    + `<circle cx="${cx}" cy="${f(at)}" r="${f(R * 0.3)}" stroke-width=".8"/><circle cx="${cx}" cy="${f(at)}" r="${f(R * 0.3 + 4)}" stroke-width=".5" stroke-dasharray="1 4" stroke-linecap="round"/>`
    + `<path d="${d}" fill="currentColor" fill-opacity=".85" stroke-width="1.2"/></g>`;
}

// ---- the frames ----
function frame(id: string, h: number) {
  const w = W;
  let out = `<g fill="none" stroke="currentColor">`
    // a blind line pressed into the board, then the gilt rules
    + `<rect x="7" y="7" width="${w - 14}" height="${h - 14}" stroke="#000" stroke-opacity=".35" stroke-width="2"/>`
    + `<rect x="13" y="13" width="${w - 26}" height="${h - 26}" stroke-width="2.2"/><rect x="18.5" y="18.5" width="${w - 37}" height="${h - 37}" stroke-width=".7"/>`;
  const corners: [number, number, number, number][] = [[27, 27, 1, 1], [w - 27, 27, -1, 1], [27, h - 27, 1, -1], [w - 27, h - 27, -1, -1]];
  if (id === 'hall') {
    // an inner panel with hollowed corners, a point of the triangle set in each
    const a = 27, b = w - 27, c = h - 27, q = 16;
    out += `<path d="M${a + q} ${a}H${b - q}A${q} ${q} 0 0 0 ${b} ${a + q}V${c - q}A${q} ${q} 0 0 0 ${b - q} ${c}H${a + q}A${q} ${q} 0 0 0 ${a} ${c - q}V${a + q}A${q} ${q} 0 0 0 ${a + q} ${a}Z" stroke-width=".9"/>`;
    for (const [x, y, sx, sy] of corners) out += `<polygon points="${star(x + sx * 2.5, y + sy * 2.5, 3, 5.5, 2.75, sy > 0 ? -90 : 90)}" fill="currentColor" stroke="none"/>`;
  } else if (id === 'bullinger') {
    out += `<rect x="27" y="27" width="${w - 54}" height="${h - 54}" stroke-width=".9" stroke-dasharray="1 5" stroke-linecap="round"/>`;
    for (const [x, y, sx, sy] of corners) out += `<circle cx="${x + sx * 9}" cy="${y + sy * 9}" r="9" stroke-width=".8" fill="none"/><polygon points="${star(x + sx * 9, y + sy * 9, 8, 7, 2.6)}" fill="currentColor" stroke="none"/>`;
  } else if (id.startsWith('kjv')) {
    // a plain inner rule, a small cross set in each corner
    out += `<rect x="27" y="27" width="${w - 54}" height="${h - 54}" stroke-width=".9"/><rect x="31" y="31" width="${w - 62}" height="${h - 62}" stroke-width=".4"/>`;
    for (const [x, y, sx, sy] of corners) { const a = x + sx * 13, b = y + sy * 13; out += `<circle cx="${a}" cy="${b}" r="8.5" fill="var(--leather, none)" stroke-width=".8"/><path d="M${a - 5} ${b}H${a + 5}M${a} ${b - 5}V${b + 5}" stroke-width="1.8"/>`; }
  } else {
    // stepped corners, as on a temple door
    const a = 27, b = w - 27, c = h - 27, q = 11;
    out += `<path d="M${a + q} ${a}H${b - q}V${a + q}H${b}V${c - q}H${b - q}V${c}H${a + q}V${c - q}H${a}V${a + q}H${a + q}Z" stroke-width=".9"/>`;
    for (const [x, y, sx, sy] of corners) out += `<rect x="${x + (sx > 0 ? 0 : -6)}" y="${y + (sy > 0 ? 0 : -6)}" width="6" height="6" fill="currentColor" stroke="none"/>`;
  }
  return out + `</g>`;
}

const LINES: Record<string, string[]> = {
  hall: ['The Secret', 'Teachings', 'of All Ages'],
  bullinger: ['The Witness', 'of the Stars'],
  isis1: ['Isis', 'Unveiled'], isis2: ['Isis', 'Unveiled'],
  kjv1: ['The Holy', 'Bible'], kjv2: ['The Holy', 'Bible'],
};
/** A title broken into lines of about a dozen letters, for a book with no lines of its own. */
function lines(title: string) {
  const out: string[] = [];
  for (const word of title.split(' ')) { if (out.length && (out[out.length - 1] + ' ' + word).length <= 13) out[out.length - 1] += ' ' + word; else out.push(word); }
  return out.slice(0, 4);
}

/** The inside of a cover's drawing, 300 wide and h high, in currentColor. */
export function coverArt(b: Book, h: number) {
  const cx = W / 2;
  const ls = LINES[b.id] ?? lines(b.title);
  const longest = Math.max(...ls.map((l) => l.length));
  const fs = Math.min(ls.length > 2 ? 23 : 27, 205 / (longest * 0.74)), lh = fs * 1.2;
  const footY = h - 42;
  const titleBottom = footY - 22, titleTop = titleBottom - (ls.length - 1) * lh - fs * 0.75;
  const top = 74, room = titleTop - 16 - top, cy = top + room / 2;
  const sans = `font-family:var(--sans);font-weight:600`;
  let out = frame(b.id, h)
    + `<text x="${cx}" y="56" text-anchor="middle" fill="currentColor" style="${sans};font-size:10.5px;letter-spacing:.24em">${esc(b.author.toUpperCase())}</text>`;
  if (b.id === 'hall') out += hall(cx, cy, Math.min(84, room / 2 - 28));
  else if (b.id === 'bullinger') out += bullinger(cx, cy, Math.min(100, room / 2 - 14))
    + [[52, top + 4, 4.5], [248, top + 10, 3.5], [44, titleTop - 20, 3.5], [256, titleTop - 26, 4.5], [70, top + 30, 2.2], [232, titleTop - 4, 2.2]].map(([x, y, s]) => spark(x, y, s)).join('');
  else if (b.id === 'kjv1') out += tablets(cx, cy, Math.min(88, room / 2 - 30));
  else if (b.id === 'kjv2') out += cross(cx, cy, Math.min(88, room / 2 - 30));
  else { const R = Math.min(100, room / 2 / 1.12); out += isis(cx, cy + R * 0.115, R, b.id === 'isis2'); }
  // a small device between the emblem and the title
  out += `<g stroke="currentColor" stroke-width=".9" fill="currentColor"><path d="M${cx - 44} ${f(titleTop - 14)}H${cx - 8}M${cx + 8} ${f(titleTop - 14)}H${cx + 44}" fill="none"/><polygon points="${star(cx, titleTop - 14, 4, 4.5, 1.6)}" stroke="none"/></g>`;
  ls.forEach((l, k) => {
    out += `<text x="${cx}" y="${f(titleBottom - (ls.length - 1 - k) * lh)}" text-anchor="middle" fill="currentColor" style="font-family:var(--title);font-weight:600;font-size:${f(fs)}px;letter-spacing:.05em">${esc(l.toUpperCase())}</text>`;
  });
  const foot = b.volume ? b.volume.toUpperCase() : roman(b.year);
  out += `<text x="${cx}" y="${footY}" text-anchor="middle" fill="currentColor" style="${sans};font-size:${foot.length > 20 ? 8.5 : 9.5}px;letter-spacing:${foot.length > 20 ? '.16em' : '.26em'}">${esc(foot)}</text>`;
  return out;
}

/** A cover as a whole SVG, for the shelf. */
/** The name at the foot of the spine: the author's surname, or for the Bible its version. */
export const spineFoot = (b: Book) => (b.id.startsWith('kjv') ? 'A.D. 1611' : b.author.split(' ').pop()!);

export const coverSvg = (b: Book, h: number) => `<svg class="art" viewBox="0 0 ${W} ${f(h)}" aria-hidden="true">${coverArt(b, h)}</svg>`;

/** The bound book standing on its own, for the reader's contents page: placed in a box x, y, w, h of the poster. */
export function boundBook(b: Book, x: number, y: number, w: number, h: number) {
  const [leather, gilt] = bindingOf(b.id);
  const H = 492, k = Math.min(w / W, h / H), bw = W * k, bh = H * k, bx = x + (w - bw) / 2, by = y + (h - bh) / 2;
  return `<defs><linearGradient id="bb-light" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="#000" stop-opacity=".5"/><stop offset=".05" stop-color="#fff" stop-opacity=".1"/><stop offset=".09" stop-color="#000" stop-opacity=".22"/><stop offset=".13" stop-color="#000" stop-opacity="0"/><stop offset=".9" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".3"/></linearGradient>`
    + `<radialGradient id="bb-glow" cx=".5" cy=".3" r=".7"><stop offset="0" stop-color="#fff" stop-opacity=".09"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>`
    + `<rect x="${f(bx + 10)}" y="${f(by + 16)}" width="${f(bw)}" height="${f(bh)}" rx="4" fill="#000" opacity=".28" style="filter:blur(12px)"/>`
    + `<svg x="${f(bx)}" y="${f(by)}" width="${f(bw)}" height="${f(bh)}" viewBox="0 0 ${W} ${H}" color="${gilt}">`
    + `<rect width="${W}" height="${H}" rx="3" fill="${leather}"/><rect width="${W}" height="${H}" rx="3" fill="url(#bb-glow)"/>${coverArt(b, H)}<rect width="${W}" height="${H}" rx="3" fill="url(#bb-light)"/></svg>`;
}

/** A book's emblem on its own, about cx, cy, in currentColor. */
export const emblem = (id: string, cx: number, cy: number, R: number) =>
  (id === 'hall' ? hall : id === 'bullinger' ? bullinger : id === 'kjv1' ? tablets : id === 'kjv2' ? cross : (x: number, y: number, r: number) => isis(x, y, r, id === 'isis2'))(cx, cy, R);

/** The small device tooled on a book's spine. */
export function spineMark(id: string) {
  const c = 20;
  let art: string;
  if (id === 'hall') art = `<polygon points="${poly([-90, 30, 150].map((a) => pt(c, c + 2, 15, a)))}" stroke-width="1.6"/><circle cx="${c}" cy="${c + 2}" r="4.2" stroke-width="1.3"/><circle cx="${c}" cy="${c + 2}" r="1.5" fill="currentColor" stroke="none"/>`;
  else if (id === 'bullinger') art = `<circle cx="${c}" cy="${c}" r="16" stroke-width="1"/><polygon points="${star(c, c, 8, 13, 4.4)}" fill="currentColor" stroke="none"/>`;
  else if (id === 'kjv1') art = `<path d="M${c - 13} ${c + 15}V${c - 5}a6 6 0 0 1 12 0V${c + 15}ZM${c + 1} ${c + 15}V${c - 5}a6 6 0 0 1 12 0V${c + 15}Z" fill="currentColor" fill-opacity=".25" stroke-width="1.5"/>`;
  else if (id === 'kjv2') art = `<circle cx="${c}" cy="${c}" r="16" stroke-width="1"/><path d="M${c} ${c - 11}V${c + 12}M${c - 8} ${c - 4}H${c + 8}" stroke-width="3.4"/>`;
  else art = `<circle cx="${c}" cy="${c + 3}" r="7" fill="currentColor" fill-opacity=".25" stroke-width="1.5"/><path d="M${c - 6} ${c + 12}C${c - 19} ${c + 8} ${c - 20} ${c - 6} ${c - 14} ${c - 16}C${c - 15} ${c - 4} ${c - 12} ${c + 4} ${c - 6} ${c + 12}ZM${c + 6} ${c + 12}C${c + 19} ${c + 8} ${c + 20} ${c - 6} ${c + 14} ${c - 16}C${c + 15} ${c - 4} ${c + 12} ${c + 4} ${c + 6} ${c + 12}Z" fill="currentColor" stroke-width=".8"/>`;
  return `<svg class="mark" viewBox="0 0 40 40" fill="none" stroke="currentColor" aria-hidden="true">${art}</svg>`;
}
