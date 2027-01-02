// The artwork on Home's lower cards: each is drawn from what it stands beside (the planets where they are, the flame
// lit by the streak, the shelf filled by what has been read). Everything here returns markup and keeps nothing.
import { helio, geo, type BodyId } from './ephemeris';
import { SIGNS } from './correspondences';
import { TINT } from './planetTint';
import type { Book } from './library/data';
import type { Reading } from './reading';
import { bindingOf, coverSvg, spineMark } from './library/covers';

const esc = (x: string) => x.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
const f = (x: number) => x.toFixed(1);
const at = (r: number, deg: number) => [r * Math.cos((deg * Math.PI) / 180), -r * Math.sin((deg * Math.PI) / 180)] as const;
/** The gradients Home's rings are drawn in, each from its light to its shadow. Put on the page once. */
export const ringInks = () => `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${([['ember', '#ffe2a0', '#ff8a3a', '#7a2208'], ['green', '#c9ffe6', '#48ce96', '#0b4a36'], ['violet', '#fbd8ff', '#d66ee8', '#4b1259']] as const)
  .map(([id, a, b, c]) => `<linearGradient id="rc-g-${id}" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset=".45" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient>`).join('')}</defs></svg>`;
/** Where the slow movement has got to. Home is redrawn as the day goes on, and this lets the new picture carry on from
 *  the old one instead of starting again. */
const since = () => `--t:-${(performance.now() / 1000).toFixed(2)}s`;
/** The light that passes slowly over a card. It is kept out of .rc-art, whose mask would have to be worked out again with
 *  every step it takes. */
const light = () => `<i class="rc-glow" style="${since()}" aria-hidden="true"><u class="rc-lt"></u></i>`;
/** Lies behind a card's words, clipped to its corners. */
const layer = (inner: string) => `${light()}<i class="rc-art" style="${since()}" aria-hidden="true">${inner}</i>`;
/** The light alone, for a card with no picture of its own, or with a picture given as markup. */
export const lightArt = (inner = '') => (inner ? layer(inner) : light());

export const TEN: BodyId[] = ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto'];
/** A planet from the sheet of ten globes, or its symbol when it is not one of them (the angles of a chart). */
export function globe(id: string, glyph: string): string {
  const i = TEN.indexOf(id as BodyId);
  return i < 0 ? `<b class="rc-pt">${glyph}</b>` : `<span class="rc-globe" style="--gx:${i};--pl:${TINT[id]};${since()}"></span>`;
}

/** A zodiac wheel with planets standing in it: those of this moment, or a birth chart's own. With an Ascendant the wheel
 *  is turned to put it at the left, and with cusps the inner lines are the houses. No points gives an empty wheel. */
export function wheelArt(points: { id: string; lon: number }[], asc = 0, cusps: number[] | null = null): string {
  const turn = 180 - asc;
  let s = '<circle r="96"/><circle r="78"/><circle r="50" class="lo"/>';
  for (let k = 0; k < 72; k++) { const [a, b] = at(78, k * 5 + turn), [c, d] = at(k % 6 ? 75 : 96, k * 5 + turn); s += `<path d="M${f(a)} ${f(b)}L${f(c)} ${f(d)}"${k % 6 ? ' class="lo"' : ''}/>`; }
  SIGNS.forEach((x, i) => { const [a, b] = at(87, i * 30 + 15 + turn); s += `<text x="${f(a)}" y="${f(b)}">${x.glyph}\ufe0e</text>`; });
  cusps?.forEach((c, i) => { const [a, b] = at(78, c + turn); s += `<path d="M0 0L${f(a)} ${f(b)}"${i % 3 ? ' class="lo"' : ''}/>`; });
  for (const { id, lon } of points) {
    if (!TEN.includes(id as BodyId)) continue;
    const [x, y] = at(64, lon + turn), [a, b] = at(50, lon + turn);
    s += `${cusps ? '' : `<path d="M0 0L${f(a)} ${f(b)}" class="lo"/>`}<circle cx="${f(x)}" cy="${f(y)}" r="${id === 'sun' || id === 'moon' ? 5.5 : 3.8}" class="pl" style="--pl:${TINT[id]}"/>`;
  }
  return layer(`<svg class="rc-wheel" viewBox="-100 -100 200 200">${s}</svg>`);
}

/** The planets on their rings round the Sun, each at its true angle today (the rings are evenly spaced, not to scale). */
export function orbitArt(now: Date): string {
  const ids: BodyId[] = ['mercury', 'venus', 'earth' as BodyId, 'mars', 'jupiter', 'saturn', 'uranus', 'neptune'];
  let s = '<circle r="22" class="halo"/><circle r="9" class="sun"/>';
  ids.forEach((id, i) => {
    const r = 20 + i * 11;
    // the Earth stands opposite where the Sun is seen
    const deg = id === ('earth' as BodyId) ? geo('sun', now).lon + 180 : (() => { const [x, y] = helio(id, now, true); return (Math.atan2(y, x) * 180) / Math.PI; })();
    const [x, y] = at(r, deg);
    // it drifts a few degrees either side of where it truly is, the inner planets quicker
    s += `<circle r="${r}"/><g class="mv" style="--d:${14 + i * 5}s"><circle cx="${f(x)}" cy="${f(y)}" r="${[2.4, 3.2, 3.4, 2.8, 5.6, 5, 4.2, 4.2][i]}" class="pl" style="--pl:${TINT[id] ?? '110,170,255'}"/>${id === 'saturn' ? `<ellipse cx="${f(x)}" cy="${f(y)}" rx="9" ry="2.6" transform="rotate(-18 ${f(x)} ${f(y)})" class="rg"/>` : ''}</g>`;
  });
  return layer(`<svg class="rc-orbit" viewBox="-104 -104 208 208">${s}</svg>`);
}

/** The squared circle in a ring of lamps, one for each lesson: those passed are lit, and the next one is ringed. */
export function lessonArt(done: boolean[], next: number): string {
  let s = '<circle r="62"/><path d="M0 -62L53.7 31H-53.7Z"/><rect x="-22" y="-13" width="44" height="44"/><circle cy="9" r="15.5" class="core"/>';
  done.forEach((on, i) => { const [x, y] = at(84, 90 - (i * 360) / done.length); s += `<circle cx="${f(x)}" cy="${f(y)}" r="6" class="lamp${on ? ' on' : ''}"/>${i === next ? `<circle cx="${f(x)}" cy="${f(y)}" r="10.5" class="nx"/>` : ''}`; });
  return layer(`<svg class="rc-stone" viewBox="-104 -104 208 208">${s}</svg>`);
}

/** Three cards in a fan, the front one holding the next question. */
export const cardsArt = (known: string, ask: string) =>
  layer(`<span class="rc-fan"><b></b><b></b><b>${known ? `<em>${esc(known)}</em><small>${esc(ask)}</small>` : '<em>✓</em>'}</b></span>`);

/** The flame behind the streak, taller the longer it has been kept (a week is its full height). An ember when there is none. */
export function flameArt(days: number): string {
  const k = days ? 0.62 + 0.38 * Math.min(1, days / 7) : 0.5;
  return `<svg class="rc-flame${days ? '' : ' out'}" style="${since()}" viewBox="0 0 100 130" aria-hidden="true"><defs><linearGradient id="rc-fl" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#ffd98a"/><stop offset=".45" stop-color="#ff9a3d"/><stop offset="1" stop-color="#d8381c" stop-opacity=".55"/></linearGradient></defs>`
    + `<g style="transform:scale(${k.toFixed(2)})"><path fill="url(#rc-fl)" d="M52 4C58 30 88 46 88 82C88 108 71 126 50 126C29 126 12 108 12 84C12 64 25 56 30 38C36 46 39 52 40 60C50 46 54 26 52 4Z"/><path fill="#fff1c9" opacity=".85" d="M51 62C54 76 68 82 68 100C68 114 60 122 50 122C40 122 32 114 32 102C32 90 41 86 43 76C46 80 48 82 48 86C51 80 52 72 51 62Z"/></g></svg>`;
}

/** An instrument's engraved arcs, for the corner of the calendar. */
export function arcArt(): string {
  let s = '<circle r="60"/><circle r="92"/><circle r="97" class="lo"/><circle r="140" class="lo"/><circle r="180"/>';
  for (let k = 0; k < 120; k++) { const [a, b] = at(180, k * 3), [c, d] = at(k % 5 ? 174 : 166, k * 3); s += `<path d="M${f(a)} ${f(b)}L${f(c)} ${f(d)}"/>`; }
  return layer(`<svg class="rc-arcs" viewBox="-190 -190 380 380">${s}</svg>`);
}

/** A picture of the Library's own 3D book (scripts/build-bindings.mjs); if it does not come, the drawn one beneath shows. */
const real = (id: string, kind: 's' | 'sp') => `<img src="library/bindings/${id}-${kind}.webp" alt="" decoding="async" onerror="this.parentNode.classList.remove('real');this.remove()">`;

/** The Library's books as spines on a shelf. Each is gilded from the foot up by how much of it has been read. */
export function shelfHtml(books: Book[], read: Reading['books']): string {
  if (!books.length) return '';
  const tall = [100, 90, 94, 94, 98, 86];
  return `<ul class="rc-shelf" aria-label="Books in the Library">${books.map((b, i) => {
    const share = read.find((x) => x.id === b.id)?.f ?? 0, p = !share ? 0 : share >= 1 ? 100 : Math.min(99, Math.max(1, Math.round(share * 100))), [leather, gilt] = bindingOf(b.id);
    const name = `${b.title}${b.volume ? `, ${b.volume.split(' · ')[0]}` : ''}`;
    return `<li style="--lt:${leather};--gt:${gilt};--h:${tall[i % tall.length]}%;--p:${p}%;--im:url(library/bindings/${b.id}-sp.webp)"><a href="library.html#b=${encodeURIComponent(b.id)}" title="${esc(name)}" aria-label="${esc(name)}, ${p ? `${p}% read` : 'not begun'}"><i class="sp real${p ? ' on' : ''}">${real(b.id, 'sp')}${spineMark(b.id)}<span>${esc(b.short)}</span></i></a><small aria-hidden="true">${p ? `${p}%` : '–'}</small></li>`;
  }).join('')}</ul>`;
}

/** The book being read, as its cover. */
export function coverHtml(b: Book | undefined): string {
  if (!b) return '';
  const [leather, gilt] = bindingOf(b.id);
  return `<i class="rc-cover real" style="--lt:${leather};--gt:${gilt}" aria-hidden="true">${real(b.id, 's')}${coverSvg(b, 440)}</i>`;
}
