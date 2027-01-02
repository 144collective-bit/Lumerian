/**
 * The title spreads: one before the Major Arcana, one before the Minor Arcana and one before each suit. The
 * left page is the scene with the section's name set large on it and nothing else. The right page is a short
 * guide to the section on the cards' glass, then every card in it with its name and the page it starts on.
 *
 * The words are in content/lumerian/intro/front.json, under `sections`. A suit's scene is its Ace's; the
 * others are blended by scripts/lumerian/blend-intro-scene.py. Above the name stands the section's emblem, cut
 * from the cards by scripts/lumerian/cut-emblems.py: a suit's own from its Ace, all four for the Minor Arcana,
 * and seven trump figures as one cast for the Major Arcana.
 */
import { escapeHtml, textEl } from '../model/defaults';
import type { DesignPage, Element } from '../model/types';
import type { ContentsEntry } from './tarotContents';
import { CW, done, fitted, glass, heading, leadPanel, prosePanel, type Sheet, type Tone } from './tarotIntro';
import { img, type CardAssets } from './tarotSpread';

/** One title spread's words. `sigil` is one of the opening pages' sigils (`sig-fire`). */
export interface SectionText {
  label: string; title: string; keys: string[]; sigil?: string; lead: string;
  proseTitle: string; prose: string[]; notes: { name: string; text: string }[]; cardsTitle: string;
}

/** The cards shown: one grid of them, or a row for each suit with the page its own title spread is on. */
export type SectionCards =
  | { cols: number; cards: ContentsEntry[]; /** "Ace" for "Ace of Wands": the spread has named the suit */ short?: boolean }
  | { rows: { name: string; page: number; cards: ContentsEntry[] }[] }
  /** Something of the caller's own, drawn in the glass: the room it is given, and the least height it needs. */
  | { need: number; draw: (s: Sheet, x: number, y: number, w: number, h: number) => void };

const t = (s: string) => `<p>${escapeHtml(s)}</p>`;
const CARD = 1392 / 792; // a card's height for its width

/**
 * The emblems above each title: the picture (`emblem-<name>` in the assets), the middle of its foot on the page
 * and its height, in mm. They are drawn in this order, so the last stands in front. A suit's emblem is as tall
 * as its picture prints sharply; the trumps' cast overlaps, The Fool in front.
 */
/** The middle of the page, where its title, its label and a single emblem stand. */
const MID = 105;
const ART: Record<string, Emblem[]> = {
  wands: [['wand', MID, 186, 132]],
  cups: [['cup-large', MID, 188, 127.4]],
  swords: [['sword-large', MID, 186, 130]],
  pentacles: [['pentacle-large', MID, 184, 80]],
  spreads: [['hand-of-cards', MID, 178, 112]],
  minor: [['wand', 64, 108, 80], ['cup', 146, 108, 76], ['sword', 64, 190, 80], ['pentacle', 146, 188, 66]],
  major: [['star', 51.5, 106, 86.2], ['sun', 106.5, 124, 108], ['death', 166.5, 128, 98], ['priestess', 79.5, 174, 96], ['magician', 41.5, 180, 95.9], ['empress', 155.5, 178, 96], ['fool', 115.5, 190, 98]],
};
export type Emblem = [name: string, cx: number, foot: number, h: number];
/** The emblems of a title page, where the book has their pictures. `dx` and `dy` move them all (the cover's front board is not a page). */
export function emblems(id: string | Emblem[], assets: CardAssets, dx = 0, dy = 0): Element[] {
  return (typeof id === 'string' ? ART[id] ?? [] : id).flatMap(([name, cx, foot, h]) => {
    const a = assets[`emblem-${name}`];
    if (!a) return [];
    const w = (h * a.w) / a.h;
    return img(assets, `emblem-${name}`, { x: dx + cx - w / 2, y: dy + foot - h, w, h }, { name: `Emblem · ${name}` });
  });
}

/** The left page: the scene across both pages, and the name low on the page so the scene's light stands clear above it. */
function plate(id: string, tx: Pick<SectionText, 'label' | 'title' | 'keys' | 'sigil'>, assets: CardAssets, scene: string, tone: Tone, own?: Emblem[]): Element[] {
  // the emblem takes the place of the small sigil
  const art = emblems(own ?? id, assets), sigil = art.length ? undefined : tx.sigil;
  const mid = MID, big = tx.title.length <= 10, pt = big ? 60 : 38, pad = big ? 1.5 : 1, th = (big ? 25 : 16) + 2 * pad; // Cinzel's letters reach a little below their line, so the box is taller than it
  const top = 196, sy = top - (sigil ? 17 : 0), sw = big ? 198 : 246;
  return [
    ...img(assets, scene, { x: -3, y: -3, w: 426, h: 303 }, { fit: 'cover', locked: true, name: 'Scene (both pages)' }),
    // the title's shade, twice: one is too thin for words this large on a bright scene. A long title has a wider
    // one, which runs off the page's outside edge and a little way over the spine. (title-shade-large.png is the
    // cards' shade with enough pixels to print at this size.)
    ...[sy - 16, top - 4].flatMap((y) => img(assets, assets['shade-large'] ? 'shade-large' : 'shade', { x: mid - sw / 2, y: y - (sw / 3 - 66) / 2, w: sw, h: sw / 3 }, { name: 'Title shade', opacity: 0.5 })),
    ...art,
    ...(sigil ? img(assets, sigil, { x: mid - 6.5, y: sy, w: 13, h: 13 }, { name: `${tx.title} sigil` }) : []),
    textEl({ x: mid - 65, y: top, w: 130, h: 5 }, t(tx.label), 'lum-label', { align: 'center', sizePt: 8.6, name: 'Label' }),
    textEl({ x: 28, y: top + 6.5 - pad, w: 154, h: th }, t(tx.title), 'lum-title', { sizePt: pt, valign: 'middle', name: 'Title' }),
    textEl({ x: 28, y: top + 8.5 + th - 2 * pad, w: 154, h: 7 }, `<p>${tx.keys.map(escapeHtml).join(' &nbsp;·&nbsp; ')}</p>`, 'lum-keys', { sizePt: 12, name: 'Keywords' }),
  ];
}

/** A title page on its own: the scene, an emblem and the name. `own` are its emblems, where it is not one of the sections. */
export function platePage(id: string, tx: Pick<SectionText, 'label' | 'title' | 'keys' | 'sigil'>, assets: CardAssets, scene: string, tone: Tone, own?: Emblem[]): DesignPage {
  const page = done({ els: plate(id, tx, assets, scene, tone, own), x0: 14, tone, k: 1 }, tx.title, tx.title, 0).page;
  page.id = `lum-section-${id}-1`;
  delete page.matter;
  return page;
}

/** Under a card: its name, then its page in the section's gold. */
function cell(s: Sheet, assets: CardAssets, e: ContentsEntry, name: string, cx: number, y: number, cw: number, pitch: number, nameH: number, npt: number) {
  const gold = `rgb(${s.tone.el2})`, ch = cw * CARD;
  s.els.push(...img(assets, e.thumb ?? '', { x: cx - cw / 2, y, w: cw, h: ch }, { fit: 'cover', radius: 0.8, border: { width: 0.25, color: '#140b08' }, name: `${e.title} card` }));
  s.els.push(textEl({ x: cx - pitch / 2 + 0.4, y: y + ch + 1.6, w: pitch - 0.8, h: nameH }, t(name), 'lum-name', { sizePt: npt, align: 'center', name: `${e.title}: name` }));
  s.els.push(textEl({ x: cx - pitch / 2, y: y + ch + 1.6 + nameH + 0.2, w: pitch, h: 4.2 }, t(String(e.page)), 'lum-name', { sizePt: 8.6, align: 'center', color: gold, name: `${e.title}: page` }));
}

/** Every card of the section in rows, on one glass that runs to the foot of the page. */
function grid(s: Sheet, assets: CardAssets, title: string, show: SectionCards, y: number): number {
  const h = 283 - y, inner = CW - 14, x = s.x0 + 7, gold = `rgb(${s.tone.el2})`;
  glass(s, s.x0, y, CW, h, title);
  heading(s, x, y + 6, inner, title);
  const top = y + 15, room = h - 15 - 4;
  if ('draw' in show) {
    show.draw(s, x, top, inner, room);
    return y + h + 4;
  }
  if ('rows' in show) {
    // a row to a suit: its name and the page of its own title spread, then its fourteen cards
    const n = show.rows.length, rowH = room / n, pitch = inner / 14, cw = Math.min(pitch - 1.6, (rowH - 6.5 - 3) / CARD);
    show.rows.forEach((r, i) => {
      const ry = top + i * rowH;
      s.els.push(textEl({ x, y: ry, w: inner - 14, h: 4.6 }, t(r.name), 'lum-name', { sizePt: 9, valign: 'middle', name: r.name }));
      s.els.push(textEl({ x: x + inner - 14, y: ry, w: 14, h: 4.6 }, t(String(r.page)), 'lum-name', { sizePt: 10, align: 'right', valign: 'middle', color: gold, name: `${r.name}: page` }));
      r.cards.forEach((e, c) => s.els.push(...img(assets, e.thumb ?? '', { x: x + c * pitch + (pitch - cw) / 2, y: ry + 6.5, w: cw, h: cw * CARD }, { fit: 'cover', radius: 0.5, border: { width: 0.2, color: '#140b08' }, name: `${e.title} card` })));
    });
    return y + h + 4;
  }
  const { cols, cards } = show, rows = Math.ceil(cards.length / cols), pitch = inner / cols, rowH = room / rows;
  // a trump's name can take two lines ("The High Priestess"); a suit card's short name takes one
  const npt = show.short ? 7.4 : 6, nameH = show.short ? 3.6 : 6.4, under = 1.6 + nameH + 0.2 + 4.2;
  const cw = Math.min(pitch - (show.short ? 2.4 : 3.4), (rowH - under - 3) / CARD);
  cards.forEach((e, i) => {
    const r = Math.floor(i / cols), inRow = Math.min(cols, cards.length - r * cols);
    // a short last row sits in the middle
    const cx = x + (inner - inRow * pitch) / 2 + (i % cols + 0.5) * pitch;
    cell(s, assets, e, show.short ? e.title.replace(/ of \w+$/, '') : e.title, cx, top + r * rowH + (rowH - under - cw * CARD - 3) / 2, cw, pitch, nameH, npt);
  });
  return y + h + 4;
}

/** The right page at one type size. `bottom` is where the cards would end at the size they need to be read. */
function guide(tx: SectionText, assets: CardAssets, tone: Tone, show: SectionCards, k: number, soft?: string, exact = false): { els: Element[]; bottom: number; panels: number } {
  const s: Sheet = { els: [], x0: 21, tone, k, exact, ...(soft ? { soft: { assets, key: soft, page: 'right' as const } } : {}) };
  let y = leadPanel(s, tx.lead, 14);
  y = prosePanel(s, tx.proseTitle, tx.prose, y, tx.notes);
  // the least the cards need: four small rows of suits, or rows of cards wide enough to keep their names apart
  const need = 'draw' in show ? show.need : 'rows' in show ? 15 + show.rows.length * 24 + 4 : 15 + Math.ceil(show.cards.length / show.cols) * (show.short ? 42 : 40) + 4;
  grid(s, assets, tx.cardsTitle, show, y);
  return { els: s.els, bottom: y + need, panels: 3 };
}

/**
 * The two pages of a title spread. The guide sets its type as large as leaves the cards their room. `soft` names
 * the scene's softened picture, to set behind the panels where the scene has drawings that would cross the words.
 */
export function sectionPages(id: string, tx: SectionText, assets: CardAssets, scene: string, tone: Tone, show: SectionCards, soft?: string): DesignPage[] {
  // the cards take whatever the words leave, so no air is wanted
  // the suits' guides: no paragraph ends with one word alone, and the space round the rule is even
  const exact = id !== 'major' && id !== 'spreads';
  const right = fitted((k) => guide(tx, assets, tone, show, k, soft, exact), 1.3, 0.92);
  const left: Sheet = { els: plate(id, tx, assets, scene, tone), x0: 14, tone, k: 1 };
  const pages = [done(left, tx.title, tx.title, 0).page, done({ ...left, els: right.els.map((e) => (exact && e.type === 'text' && e.name !== 'Lead' ? { ...e, tidy: true } : e)) }, `${tx.title} · the cards`, undefined, 0).page];
  pages.forEach((p, i) => { p.id = `lum-section-${id}-${i + 1}`; delete p.matter; });
  return pages;
}
