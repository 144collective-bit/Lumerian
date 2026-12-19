import { addEndnotes, endnotesSection, longNoteCount } from './notes';
import { addIndexSection, indexSection } from './indexing';
import { requiredSpineQuiet } from '../geometry';
import type { PrinterProfile } from '../profiles';
import { contentsPages } from './contents';
import { para, textEl, uid } from './defaults';
import { matterOf, roman } from './matter';
import { templateCtx } from './templates';
import type { Book, DesignPage, Element, PageEntry, TextElement } from './types';

/**
 * Splitting a long book into volumes. Each volume is a book of its own with
 * its own half-title, title page ("Volume II"), copyright page and contents.
 * The rest of the front matter stays in Volume I and the back matter goes to
 * the last volume. Chapter numbers carry on; page numbers start again.
 */

export const volumeName = (n: number) => `Volume ${roman(n)}`;

/** The title with its volume, for file names, the library and ebook readers. */
export function fullTitle(meta: Book['meta']): string {
  return meta.volume && meta.volume.of > 1 ? `${meta.title || 'Untitled'}, ${volumeName(meta.volume.n)}` : meta.title;
}

/**
 * The longest a volume should be. Past this, the printer's gutter (which grows
 * with the page count) takes more than a fifth of the page width.
 */
export function maxVolumePages(profile: PrinterProfile): number {
  const limit = profile.trim.w * 0.2;
  if (profile.interior.spineGrowthMmPer10Pages <= 0) return Infinity;
  let p = profile.interior.spineGrowthBasePages;
  while (requiredSpineQuiet(profile, p + 10) <= limit) p += 10;
  return p + 9;
}

/** One piece of the main text the splitter weighs: a chapter, with any part page before it. */
export interface VolumeUnit {
  /** Words or pages, whichever the caller measures. */
  weight: number;
  /** A volume may begin here (never just after a part page). */
  canStart: boolean;
  /** A good place to begin: a new part. */
  preferStart: boolean;
}

/**
 * Where volumes 2…k begin (unit indexes), balancing their weight. Volumes
 * only begin where allowed and move to the start of a part when that costs
 * little balance.
 */
export function balanceSplits(units: VolumeUnit[], k: number): number[] {
  const n = units.length;
  const starts = units.map((u, i) => i > 0 && u.canStart);
  const allowed = starts.filter(Boolean).length;
  k = Math.max(1, Math.min(k, allowed + 1));
  if (k === 1) return [];
  const S = [0];
  for (const u of units) S.push(S[S.length - 1] + u.weight);
  // f[j][i]: the smallest possible heaviest volume, putting units 0…i-1 into j volumes.
  const f: number[][] = Array.from({ length: k + 1 }, () => new Array(n + 1).fill(Infinity));
  const back: number[][] = Array.from({ length: k + 1 }, () => new Array(n + 1).fill(-1));
  for (let i = 1; i <= n; i++) f[1][i] = S[i];
  for (let j = 2; j <= k; j++) {
    for (let i = j; i <= n; i++) {
      // The volume ends at unit i-1, so the next must be able to start at unit i.
      if (i < n && !starts[i]) continue;
      for (let p = j - 1; p < i; p++) {
        if (!starts[p] || f[j - 1][p] === Infinity) continue;
        const v = Math.max(f[j - 1][p], S[i] - S[p]);
        if (v < f[j][i]) {
          f[j][i] = v;
          back[j][i] = p;
        }
      }
    }
  }
  // Previous volumes must also end where a volume can start, which f[1] doesn't check.
  const splits: number[] = [];
  let i = n;
  for (let j = k; j > 1; j--) {
    const p = back[j][i];
    if (p < 0) return [];
    splits.unshift(p);
    i = p;
  }
  // Prefer the start of a part nearby when the volumes stay nearly as even.
  const best = f[k][n];
  const heaviest = (sp: number[]) => {
    const edges = [0, ...sp, n];
    let m = 0;
    for (let x = 1; x < edges.length; x++) m = Math.max(m, S[edges[x]] - S[edges[x - 1]]);
    return m;
  };
  for (let s = 0; s < splits.length; s++) {
    if (units[splits[s]].preferStart) continue;
    const lo = s === 0 ? 1 : splits[s - 1] + 1;
    const hi = s === splits.length - 1 ? n - 1 : splits[s + 1] - 1;
    let pick = -1;
    for (let p = lo; p <= hi; p++) {
      if (!units[p].preferStart || !starts[p]) continue;
      const trial = [...splits];
      trial[s] = p;
      if (heaviest(trial) <= best * 1.08 && (pick < 0 || Math.abs(p - splits[s]) < Math.abs(pick - splits[s]))) pick = p;
    }
    if (pick >= 0) splits[s] = pick;
  }
  return splits;
}

/** The fewest volumes, up to `most`, whose every volume passes `fits`; and where each begins. */
export function autoVolumes(units: VolumeUnit[], fits: (splits: number[]) => boolean, most = 8): { count: number; splits: number[] } {
  let last = { count: 1, splits: [] as number[] };
  for (let k = 1; k <= most; k++) {
    const splits = balanceSplits(units, k);
    if (splits.length !== k - 1) break;
    last = { count: k, splits };
    if (fits(splits)) return last;
  }
  return last;
}

/** [start, end) unit ranges of each volume. */
export function volumeRanges(splits: number[], n: number): [number, number][] {
  const edges = [0, ...splits, n];
  return edges.slice(1).map((e, i) => [edges[i], e]);
}

// ---------- making the volumes ----------

/** Front-matter pages every volume repeats; the rest of the front matter stays in Volume I. */
export const EVERY_VOLUME = ['half-title', 'title', 'copyright', 'contents'];

/**
 * Units for a book already laid out: each main-text entry, with part pages
 * joined to what follows them. `pagesOf` gives each entry's page count.
 */
export function bookUnits(book: Book, pagesOf: (e: PageEntry) => number): { units: VolumeUnit[]; first: number[] } {
  const units: VolumeUnit[] = [];
  const first: number[] = [];
  // A part page, and any untitled text after it, stays with the chapter that follows.
  let lead = false;
  book.pages.forEach((e, i) => {
    if (matterOf(e) !== 'body') return;
    if (lead) units[units.length - 1].weight += pagesOf(e);
    else {
      units.push({ weight: pagesOf(e), canStart: true, preferStart: e.role === 'part' });
      first.push(i);
    }
    lead = e.role === 'part' || (lead && e.type === 'flow' && !e.title && !e.label);
  });
  return { units, first };
}

/**
 * Cut a laid-out book into volume books at the given main-text units. Design
 * pages are refitted when a volume needs a wider gutter; contents lists are
 * made again for each volume. The original book is not changed.
 */
export function splitBook(book: Book, profile: PrinterProfile, splits: number[], pagesOf: (e: PageEntry) => number): Book[] {
  const { units, first } = bookUnits(book, pagesOf);
  const ranges = volumeRanges(splits, units.length);
  const front = book.pages.filter((e) => matterOf(e) === 'front');
  const back = book.pages.filter((e) => matterOf(e) === 'back');
  const bodyIdx = (u: number) => first[u];
  const of = ranges.length;
  return ranges.map(([a, b], v) => {
    const vol: Book = structuredClone(book);
    vol.id = uid('b');
    vol.updated = Date.now();
    vol.meta.volume = { n: v + 1, of };
    // The main text of this volume: from its first unit up to the next volume's first, body entries only.
    const body = book.pages.slice(bodyIdx(a), b < first.length ? bodyIdx(b) : undefined).filter((e) => matterOf(e) === 'body');
    const fm = v === 0 ? front : front.filter((e) => EVERY_VOLUME.includes(e.role ?? ''));
    vol.pages = structuredClone([...fm, ...body, ...(v === of - 1 ? back : [])]);
    // Each volume keeps its own long notes at its back.
    if (endnotesSection(book) && !endnotesSection(vol) && longNoteCount(vol)) addEndnotes(vol);
    // And its own index, since its page numbers are its own.
    if (indexSection(book) && !indexSection(vol)) addIndexSection(vol);

    // A shorter book needs a narrower gutter; a longer one than the house margin, a wider one.
    const pages = vol.pages.reduce((n, e) => n + pagesOf(e), 0) + 2;
    widenGutter(vol, profile, requiredSpineQuiet(profile, Math.ceil(pages * 1.1)), pagesOf);
    remakeContents(vol, profile);
    markVolume(vol, v + 1, of);
    return vol;
  });
}

/**
 * Widen a book's gutter to at least `inside` mm, moving and narrowing what sits
 * on its designed pages to match and making its contents list again.
 */
export function widenGutter(book: Book, profile: PrinterProfile, inside: number, pagesOf: (e: PageEntry) => number): boolean {
  if (inside <= book.margins.inside) return false;
  const old = { ...book.margins };
  book.margins.inside = inside;
  refitDesignPages(book, profile, old, pagesOf);
  remakeContents(book, profile);
  return true;
}

/** Which side each design page lands on, counting pages as the layout does. */
function designSides(book: Book, pagesOf: (e: PageEntry) => number): Map<string, 'left' | 'right'> {
  const sides = new Map<string, 'left' | 'right'>();
  let n = 0;
  for (const e of book.pages) {
    if (e.startOnRight && n % 2 === 1) n++;
    if (e.type === 'design') sides.set(e.id, n % 2 === 0 ? 'right' : 'left');
    n += Math.max(1, e.type === 'design' ? 1 : pagesOf(e));
  }
  return sides;
}

/** Move and narrow what sits in the text block so it fits new margins. Full-bleed pictures stay put. */
function refitDesignPages(book: Book, profile: PrinterProfile, old: Book['margins'], pagesOf: (e: PageEntry) => number): void {
  const sides = designSides(book, pagesOf);
  const W = profile.trim.w;
  const span = (m: Book['margins'], side: 'left' | 'right') => (side === 'right' ? [m.inside, W - m.outside] : [m.outside, W - m.inside]);
  for (const e of book.pages) {
    if (e.type !== 'design') continue;
    const side = sides.get(e.id) ?? 'right';
    const [oL, oR] = span(old, side);
    const [nL, nR] = span(book.margins, side);
    const k = (nR - nL) / (oR - oL);
    for (const el of e.elements) {
      if (el.x < oL - 0.5 || el.x + el.w > oR + 0.5) continue;
      if (el.type === 'text' || el.type === 'toc') {
        el.x = nL + (el.x - oL) * k;
        el.w *= k;
      } else {
        const cx = nL + (el.x + el.w / 2 - oL) * k;
        el.x = cx - el.w / 2;
      }
    }
  }
}

/** Make the contents pages again for this volume's entries, when they were made by the formatter (ranged lists). */
function remakeContents(book: Book, profile: PrinterProfile): void {
  const at = book.pages.findIndex((e) => e.role === 'contents');
  if (at < 0) return;
  const generated = book.pages.filter((e) => e.role === 'contents').every((e) => e.type === 'design' && e.elements.some((el) => el.type === 'toc' && el.range));
  if (!generated) return;
  book.pages = book.pages.filter((e) => e.role !== 'contents');
  const area = (side: 'left' | 'right') => {
    const c = templateCtx(book, profile, book.margins, side);
    return { x: c.m.l, y: c.m.t, w: c.W - c.m.l - c.m.r, h: c.H - c.m.t - c.m.b };
  };
  book.pages.splice(at, 0, ...contentsPages(book, area));
}

/**
 * Put the volume on the title page, the copyright page and the cover, and
 * record it in the book's details.
 */
export function markVolume(book: Book, n: number, of: number): void {
  book.meta.volume = { n, of };
  if (of < 2) return;
  const name = volumeName(n);
  const labelStyle = book.styles['chapter-label'] ? 'chapter-label' : 'label';

  // Title page: "Volume II" under the title, the rest moved down to make room.
  const title = book.pages.find((e): e is DesignPage => e.type === 'design' && e.role === 'title');
  const head = title?.elements.find((el): el is TextElement => el.type === 'text' && el.styleId === 'title');
  if (title && head) insertUnder(book, title.elements, head, name, labelStyle, 14);

  // Copyright page.
  const copy = book.pages.find((e): e is DesignPage => e.type === 'design' && e.role === 'copyright');
  const notice = copy?.elements.find((el): el is TextElement => el.type === 'text');
  if (notice && !notice.html.includes(`${name} of`)) notice.html += `<p>${name} of ${roman(of)}</p>`;

  // Cover: under the title on the front, and on the spine.
  const front = book.cover.elements.find((el): el is TextElement => el.type === 'text' && el.styleId === 'title' && !el.vertical);
  if (front) insertUnder(book, book.cover.elements, front, name, 'label', 14);
  const spine = book.cover.elements.find((el): el is TextElement => el.type === 'text' && el.name === 'Spine');
  if (spine) spine.html = para([book.meta.title, `Vol. ${roman(n)}`, book.meta.author].filter(Boolean).join('  ·  '));
}

/** Roughly how tall a text box's text runs, in mm, from its length and style. */
function textHeight(book: Book, el: TextElement): number {
  const st = book.styles[el.styleId];
  const size = el.sizePt ?? st?.sizePt ?? 12;
  const pad = el.padding ?? 0;
  const text = el.html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  // Average glyph width: capitals run wider than lower case; tracking adds to each.
  const glyph = size * 0.3528 * ((st?.uppercase ? 0.68 : 0.5) + (st?.tracking ?? 0));
  const lines = Math.max(1, Math.ceil((text.length * glyph) / Math.max(10, el.w - 2 * pad)));
  return Math.min(el.h, lines * size * 0.3528 * (st?.leading ?? 1.2) + 2 * pad);
}

/** Add a one-line label under a title's text, moving what is just below it down if they would meet. */
function insertUnder(book: Book, els: Element[], head: TextElement, text: string, styleId: string, room: number): void {
  if (els.some((el) => el.type === 'text' && el.name === 'Volume')) return;
  const th = textHeight(book, head);
  const bottom = head.valign === 'bottom' ? head.y + head.h : head.valign === 'middle' ? head.y + (head.h + th) / 2 : head.y + th;
  const below = els.filter((el) => el !== head && !(el.type === 'shape' && el.name === 'Barcode space') && el.x < head.x + head.w && el.x + el.w > head.x && el.y >= bottom - 0.5 && el.y < bottom + 60);
  if (below.some((el) => el.y < bottom + room)) for (const el of below) el.y += room;
  // Match the author line on covers and title pages: its colour, and on a cover its size.
  const byline = els.find((el): el is TextElement => el.type === 'text' && el.styleId === 'label' && !el.vertical && el.name !== 'Spine');
  const ink = byline?.color ?? head.color;
  const sizePt = styleId === 'label' ? byline?.sizePt : undefined;
  const fill = head.fill?.type === 'solid' ? head.fill : undefined;
  els.push(textEl({ x: head.x, y: bottom + 3, w: head.w, h: room - 5 }, para(text), styleId, { name: 'Volume', align: head.align ?? 'center', valign: 'middle', ...(ink ? { color: ink } : {}), ...(sizePt ? { sizePt } : {}), ...(fill ? { fill, padding: head.padding } : {}) }));
}
