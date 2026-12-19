import { FLOW_GAP_MM } from './flow';

/**
 * Footnotes at the foot of the page.
 *
 * A chapter is set as a row of page-sized columns. Each footnote's text waits
 * in a hidden store; this walks the columns in turn, gathers the notes
 * referenced on each one, measures them, and opens a gap at the foot of that
 * column by putting a spacer at the start of the first line that would run
 * into them. The spacer holds the notes and reaches to the bottom of the
 * column, so the text after it carries on at the top of the next page.
 *
 * Notes that would take more than half the page carry over to the next one,
 * split between words if a single note is that long. The result is plain HTML
 * that sets the same way in the editor and in print.
 */

const BLOCKS = new Set(['P', 'LI', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'BLOCKQUOTE', 'FIGURE', 'FIGCAPTION', 'DIV', 'UL', 'OL', 'TABLE', 'DL', 'DT', 'DD', 'HEADER', 'PRE', 'SECTION']);
const MAX_SHARE = 0.5;
const NOTE_PROBE = '<span class="fn">x</span>';

type Point = { node: Node; offset: number };

export function placeFootnotes(el: HTMLElement, wMm: number, hMm: number, px: number): void {
  const store = el.querySelector<HTMLElement>('.fn-store');
  if (!store) return;
  const notes = new Map<string, string>();
  store.querySelectorAll<HTMLElement>('.fn').forEach((n) => notes.set(n.dataset.fn!, n.outerHTML));
  store.remove();
  const body = el.querySelector<HTMLElement>('.flow-body');
  if (!body || !notes.size) return;

  const origin = el.getBoundingClientRect();
  const step = (wMm + FLOW_GAP_MM) * px;
  const H = hMm * px;
  const colBottom = origin.top + H;
  const colOf = (r: DOMRect) => Math.floor((r.left + Math.min(r.width, 2) - origin.left + 1) / step);
  const columns = () => Math.max(1, Math.round((el.scrollWidth + FLOW_GAP_MM * px) / step));

  // Notes are measured in a plain block the width of the text.
  const meas = document.createElement('div');
  meas.className = el.className;
  meas.lang = el.lang;
  meas.style.cssText = `position:absolute;left:0;top:0;width:${wMm}mm;visibility:hidden`;
  el.parentElement!.appendChild(meas);
  const areaHeight = (items: string[]) => {
    if (!items.length) return 0;
    meas.innerHTML = areaHtml(items);
    return (meas.firstElementChild as HTMLElement).getBoundingClientRect().height;
  };

  const noteLine = areaHeight([NOTE_PROBE, NOTE_PROBE]) - areaHeight([NOTE_PROBE]);
  const done = new Set<string>();
  let carry: string[] = [];
  try {
    for (let p = 0; p < 5000; p++) {
      const count = columns();
      const waiting = [...body.querySelectorAll<HTMLElement>('sup.fnref')].filter((r) => !done.has(r.dataset.fn!) && notes.has(r.dataset.fn!));
      if (p >= count && !carry.length && !waiting.length) break;
      const here = waiting.filter((r) => colOf(r.getBoundingClientRect()) <= p);
      if (!here.length && !carry.length) continue;

      // Which notes go on this page, and where the text must stop for them.
      const fit = (k: number) => {
        let items = [...carry, ...here.slice(0, k).map((r) => notes.get(r.dataset.fn!)!)];
        const rest: string[] = [];
        let F = areaHeight(items);
        while (F > H * MAX_SHARE && items.length > 1) {
          rest.unshift(items.pop()!);
          F = areaHeight(items);
        }
        if (F > H * MAX_SHARE) {
          const [first, more] = splitLast(meas, items, H * MAX_SHARE);
          if (first) items = [first];
          if (more) rest.unshift(more);
          F = areaHeight(items);
        }
        const pos = p >= count ? null : findBreak(body, p, colBottom - F, colOf);
        const before = here.filter((r) => !pos || isBefore(r, pos)).length;
        return { k, items, rest, pos, before };
      };
      // A note that begins on its reference's page and runs on to the next.
      const runOn = (b: number) => {
        const lead = [...carry, ...here.slice(0, b).map((r) => notes.get(r.dataset.fn!)!)];
        const note = notes.get(here[b].dataset.fn!)!;
        const least = areaHeight([...lead, NOTE_PROBE, NOTE_PROBE]);
        for (let target = H * MAX_SHARE; target >= least; target -= noteLine) {
          const [first, more] = splitLast(meas, [...lead, note], target);
          if (!first || !more) continue;
          const items = [...lead, first];
          const F = areaHeight(items);
          const pos = findBreak(body, p, colBottom - F, colOf);
          if (!pos) continue;
          const before = here.filter((r) => isBefore(r, pos)).length;
          if (before === b + 1) return { k: b + 1, items, rest: [more], pos, before };
          if (before <= b) continue;
        }
        return null;
      };
      let take = fit(here.length);
      let gap = false;
      if (take.before < take.k) {
        // Some references fall below the notes: those lines go over to the
        // next page with their notes, or a note starts here and runs on.
        const b = take.before;
        const fewer = b || carry.length ? fit(b) : null;
        const run = fewer && fewer.before === fewer.k ? null : p < count ? runOn(b) : null;
        if (fewer && fewer.before === fewer.k) take = fewer;
        else if (run) take = run;
        else {
          // Leave a short page so the notes start on the page of their references.
          take = { ...fit(b), pos: take.pos };
          gap = true;
        }
      }
      for (const r of here.slice(0, take.k)) done.add(r.dataset.fn!);
      if (!take.items.length && !(gap && take.pos)) continue;
      carry = take.rest;
      insertSpacer(body, take.items, take.pos, p, p >= count, colBottom, colOf, px);
    }
  } finally {
    meas.remove();
  }
}

function areaHtml(items: string[]): string {
  if (!items.length) return '';
  return `<span class="fn-area"><span class="fn-rule"></span>${items.join('')}</span>`;
}

/** Atoms in reading order: text with something visible in it, and pictures. */
function atoms(body: HTMLElement): Node[] {
  const out: Node[] = [];
  const walk = document.createTreeWalker(body, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, {
    acceptNode(n) {
      if (n.nodeType === Node.TEXT_NODE) return /\S/.test(n.nodeValue ?? '') ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP;
      const e = n as Element;
      if (e.classList.contains('fn-spacer') || e.tagName === 'SUP') return NodeFilter.FILTER_REJECT;
      if (e.tagName === 'IMG' || e.tagName === 'svg' || e.tagName === 'SVG') return NodeFilter.FILTER_ACCEPT;
      return NodeFilter.FILTER_SKIP;
    },
  });
  for (let n = walk.nextNode(); n; n = walk.nextNode()) out.push(n);
  return out;
}

let shared: Range | null = null;
const getRange = () => (shared ??= document.createRange());

function charRect(node: Node, i: number): DOMRect | null {
  const range = getRange();
  range.setStart(node, i);
  range.setEnd(node, i + 1);
  const rs = range.getClientRects();
  return rs.length ? rs[rs.length - 1] : null;
}

function nonSpace(node: Node): number[] {
  const s = node.nodeValue ?? '';
  const out: number[] = [];
  for (let i = 0; i < s.length; i++) if (/\S/.test(s[i])) out.push(i);
  return out;
}

/**
 * The first place in column `p` whose line reaches below `limit`, moved back
 * to the start of its line and of its word. Null when everything up to the
 * end of the chapter fits above it.
 */
function findBreak(body: HTMLElement, p: number, limit: number, colOf: (r: DOMRect) => number): Point | null {
  const list = atoms(body);
  const before = (r: DOMRect | null) => !r || colOf(r) < p || (colOf(r) === p && r.bottom <= limit + 0.5);
  const first = (n: Node) => (n.nodeType === Node.TEXT_NODE ? charRect(n, nonSpace(n)[0]) : (n as Element).getBoundingClientRect());
  // The first atom that starts beyond the limit.
  let lo = 0;
  let hi = list.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (before(first(list[mid]))) lo = mid + 1;
    else hi = mid;
  }
  let at: Point | null = lo < list.length ? { node: list[lo], offset: list[lo].nodeType === Node.TEXT_NODE ? nonSpace(list[lo])[0] : 0 } : null;
  // Or a point inside the atom before it.
  const prev = list[lo - 1];
  if (prev && prev.nodeType === Node.TEXT_NODE) {
    const idx = nonSpace(prev);
    let a = 0;
    let b = idx.length;
    while (a < b) {
      const mid = (a + b) >> 1;
      if (before(charRect(prev, idx[mid]))) a = mid + 1;
      else b = mid;
    }
    if (a < idx.length) at = { node: prev, offset: idx[a] };
  }
  if (!at || at.node.nodeType !== Node.TEXT_NODE) return at;

  // Back to the start of the line.
  const node = at.node;
  const s = node.nodeValue ?? '';
  const here = charRect(node, at.offset)!;
  let i = at.offset;
  for (let j = i - 1; j >= 0; j--) {
    if (!/\S/.test(s[j])) continue;
    const r = charRect(node, j);
    if (!r || colOf(r) !== colOf(here) || r.bottom <= here.top + 1 || r.top >= here.bottom - 1) break;
    i = j;
  }
  // Back to the start of the word, if the line begins inside a hyphenated one.
  while (i > 0 && /[\p{L}\p{N}’'-]/u.test(s[i - 1])) i--;
  return { node, offset: i };
}

function isBefore(el: Element, pos: Point): boolean {
  const range = getRange();
  range.setStart(pos.node, pos.offset);
  range.collapse(true);
  return range.comparePoint(el, 0) < 0;
}

function blockOf(n: Node, body: HTMLElement): HTMLElement {
  let e = (n.nodeType === Node.ELEMENT_NODE ? n : n.parentNode) as HTMLElement;
  while (e !== body && !BLOCKS.has(e.tagName)) e = e.parentElement!;
  return e;
}

/** Whether nothing visible comes before `pos` in `block`. */
function atStart(block: HTMLElement, pos: Point): boolean {
  const r = document.createRange();
  r.setStart(block, 0);
  r.setEnd(pos.node, pos.offset);
  const frag = r.cloneContents();
  return !(frag.textContent ?? '').trim() && !frag.querySelector('img,svg');
}

function insertSpacer(
  body: HTMLElement,
  items: string[],
  pos: Point | null,
  p: number,
  newPage: boolean,
  colBottom: number,
  colOf: (r: DOMRect) => number,
  px: number,
): void {
  let spacer: HTMLElement;
  if (!pos) {
    spacer = document.createElement('div');
    spacer.className = 'fn-spacer fn-block';
    if (newPage) spacer.style.breakBefore = 'column';
    body.appendChild(spacer);
  } else {
    let block = blockOf(pos.node, body);
    if (block !== body && atStart(block, pos)) {
      while (block.parentElement && block.parentElement !== body && atStart(block.parentElement, pos)) block = block.parentElement;
      spacer = document.createElement('div');
      spacer.className = 'fn-spacer fn-block';
      const prev = block.previousElementSibling;
      if (block.tagName === 'P' && prev?.tagName === 'P') block.classList.add('ind');
      block.before(spacer);
    } else {
      spacer = document.createElement('span');
      spacer.className = 'fn-spacer';
      // The paragraph now breaks here whatever its widow and orphan settings.
      block.style.orphans = '1';
      block.style.widows = '1';
      const tail = pos.node.nodeType === Node.TEXT_NODE ? (pos.node as Text).splitText(pos.offset) : pos.node;
      tail.parentNode!.insertBefore(spacer, tail);
    }
  }
  spacer.innerHTML = areaHtml(items);
  spacer.style.height = '0px';
  const top = spacer.getBoundingClientRect().top;
  let room = colBottom - top - 0.5;
  for (let tries = 0; tries < 6; tries++) {
    spacer.style.height = `${(Math.max(room, 1) / px).toFixed(3)}mm`;
    const r = spacer.getBoundingClientRect();
    if (colOf(r) === p || newPage) break;
    room -= 2;
  }
}

/**
 * Split the last of `items` between words so the notes take no more than
 * `maxH`: the part that fits, and the rest to carry over (set without its
 * number). The first part is null when not even a word fits.
 */
function splitLast(meas: HTMLElement, items: string[], maxH: number): [string | null, string | null] {
  meas.innerHTML = areaHtml(items);
  const all = meas.querySelectorAll<HTMLElement>('.fn');
  const note = all[all.length - 1];
  const limit = (meas.firstElementChild as HTMLElement).getBoundingClientRect().top + maxH;
  const texts: Text[] = [];
  const walk = document.createTreeWalker(note, NodeFilter.SHOW_TEXT);
  for (let n = walk.nextNode(); n; n = walk.nextNode()) texts.push(n as Text);
  // The first word that ends below the limit.
  let cut: Point | null = null;
  let words = 0;
  for (const t of texts) {
    if (t.parentElement?.classList.contains('fn-n')) continue;
    const s = t.nodeValue ?? '';
    for (const m of s.matchAll(/\S+/g)) {
      const r = charRect(t, m.index! + m[0].length - 1);
      if (r && r.bottom > limit + 0.5) {
        cut = { node: t, offset: m.index! };
        break;
      }
      words++;
    }
    if (cut) break;
  }
  if (!cut) return [note.outerHTML, null];
  if (!words) return [null, note.outerHTML];
  const head = document.createRange();
  head.setStart(note, 0);
  head.setEnd(cut.node, cut.offset);
  const tail = document.createRange();
  tail.setStart(cut.node, cut.offset);
  tail.setEnd(note, note.childNodes.length);
  const wrap = (frag: DocumentFragment, cls: string) => {
    const d = document.createElement('span');
    d.className = cls;
    d.appendChild(frag);
    return d.outerHTML;
  };
  const restFrag = tail.cloneContents();
  restFrag.querySelectorAll('.fn-n').forEach((e) => e.remove());
  return [wrap(head.cloneContents(), `${note.className} fn-runs`), wrap(restFrag, 'fn fn-cont')];
}
