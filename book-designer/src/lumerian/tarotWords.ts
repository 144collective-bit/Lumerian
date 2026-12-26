/**
 * Your own words. Text changed in the designer is kept in content/lumerian/words.json and put back every time
 * the book is built, so a rebuild never loses it.
 *
 * `keepWords` reads a book file saved from the designer and finds every text box whose words differ from the
 * build. Each is traced back to where its words come from: a card's own data, the introduction or the opening
 * pages. The change is stored against that place (`at`), so the page is laid out again around the new words and
 * every other box that shows them follows. Text the layout writes itself (a panel's title, a page number) has
 * no such place: it is stored against its box, and put back after the page is laid out.
 *
 * Only words are kept. A box moved, resized or restyled in the designer is laid out afresh by the build.
 */
import { escapeHtml } from '../model/defaults';
import type { Book, DesignPage, TextElement } from '../model/types';
import { tarotBook, type FrontText } from './tarotContents';
import type { IntroText } from './tarotIntro';
import { applyEdits, lineMm, tarotSpreadBook, type CardAssets, type CardEdits, type CardInfo, type CardKey } from './tarotSpread';

/** A change to the words at one place in a card's data, the introduction or the opening pages. A list (keywords) is written with ` · ` between its items. */
export interface WordEdit { at: string; was: string; now: string }
/** A change to a box whose words the layout writes: the page's id, the box's name and which of that name (from 0). */
export interface BoxEdit { page: string; box: string; n: number; was: string; now: string; /** `now` with its bold and italics, where it has any. */ html?: string }
/** content/lumerian/words.json. A card's places start `info.` or `key.`. */
export interface Words { cards?: Record<string, WordEdit[]>; intro?: WordEdit[]; front?: WordEdit[]; boxes?: BoxEdit[] }

/** Everything the book is built from. `front` is the opening pages: without it the book is the cards alone. */
export interface TarotSource {
  cards: { slug: string; info: CardInfo; assets: CardAssets; key?: CardKey | null; edits?: CardEdits | null }[];
  front: { text: FrontText; intro: IntroText; assets: CardAssets } | null;
  meta?: Partial<Book['meta']>;
}

/** The words of a piece of HTML, as read: tags and entities gone, every run of space one space. */
export function plain(html: string): string {
  return html
    .replace(/<\/(p|div|li|h\d)>|<br\s*\/?>/gi, ' ')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&amp;/g, '&')
    .replace(/[\s\u00a0]+/g, ' ')
    .trim();
}
/** A box's HTML as one run, for a place that keeps its own bold and italics. */
const inner = (html: string) => html.replace(/<\/(p|div)>\s*<(p|div)[^>]*>/gi, ' ').replace(/<\/?(p|div|span|font)[^>]*>/gi, '').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
const marked = (s: string) => /<\/?(b|strong|em|i|u|br)\b/i.test(s);
const short = (s: string) => (s.length > 60 ? `${s.slice(0, 57)}…` : s);
const SEP = ' · ';
const items = (s: string) => s.split('·').map((q) => q.trim()).filter(Boolean);

// ---------- places in the data ----------
interface Place { at: string; value: string; list: boolean }
const isList = (v: unknown): v is string[] => Array.isArray(v) && v.length > 0 && v.every((q) => typeof q === 'string');

/** Every string in the data, and every list of strings as one run: the places a box's words can come from. */
function places(node: unknown, at = '', out: Place[] = []): Place[] {
  if (typeof node === 'string') out.push({ at, value: node, list: false });
  else if (Array.isArray(node)) {
    if (node.length > 1 && isList(node)) out.push({ at, value: node.join(SEP), list: true });
    node.forEach((v, i) => places(v, at ? `${at}.${i}` : String(i), out));
  } else if (node && typeof node === 'object') for (const [k, v] of Object.entries(node)) places(v, at ? `${at}.${k}` : k, out);
  return out;
}

/** Put the edits into the data. An edit whose place has gone, or whose words underneath have changed since, is noted. */
function put(data: unknown, edits: WordEdit[] | undefined, where: string, notes: string[]) {
  for (const e of edits ?? []) {
    const keys = e.at.split('.');
    let node = data as Record<string, unknown> | undefined;
    for (const k of keys.slice(0, -1)) node = node?.[k] as Record<string, unknown> | undefined;
    const last = keys[keys.length - 1], cur = node?.[last];
    if (node && typeof cur === 'string') {
      if (plain(cur) !== plain(e.was)) notes.push(`${where}: the wording under your change “${short(plain(e.now))}” has changed since you made it. Yours is kept; it replaced “${short(plain(cur))}”.`);
      node[last] = e.now;
    } else if (node && isList(cur)) {
      if (plain(cur.join(SEP)) !== plain(e.was)) notes.push(`${where}: the list under your change “${short(e.now)}” has changed since you made it. Yours is kept.`);
      node[last] = items(e.now);
    } else notes.push(`${where}: your change “${short(plain(e.now))}” has no place in the book any more (${e.at}) and was left out.`);
  }
}

type Scope = { kind: 'cards'; slug: string } | { kind: 'intro' } | { kind: 'front' };
type Prepared = { cards: { slug: string; data: { info: CardInfo; key: CardKey | null }; assets: CardAssets }[]; front: { text: FrontText; intro: IntroText; assets: CardAssets } | null };

/** The data with the corrections files and then your words applied. */
function prepare(src: TarotSource, words: Words, notes: string[]): Prepared {
  const cards = src.cards.map((c) => {
    const data = structuredClone({ info: applyEdits(c.info, c.edits ?? null), key: c.key ?? null });
    put(data, words.cards?.[c.slug], data.info.title, notes);
    return { slug: c.slug, data, assets: c.assets };
  });
  if (!src.front) return { cards, front: null };
  const text = structuredClone(src.front.text), intro = structuredClone(src.front.intro);
  put(intro, words.intro, 'The introduction', notes);
  put(text, words.front, 'The credits and contents', notes);
  return { cards, front: { text, intro, assets: src.front.assets } };
}

/** The cover's boxes are read as one more page, so its words are kept as any page's are. */
const COVER = 'lum-cover';
const coverSheet = (b: Book): DesignPage[] => (b.cover.elements.some((e) => e.type === 'text' && e.styleId.startsWith('lum-')) ? [{ id: COVER, type: 'design', name: 'Cover', elements: b.cover.elements } as DesignPage] : []);
const design = (b: Book) => [...b.pages.filter((p): p is DesignPage => p.type === 'design'), ...coverSheet(b)];
const texts = (p: DesignPage) => p.elements.filter((e): e is TextElement => e.type === 'text');

/** Lay the book out from prepared data. Every element gets an id that is the same from build to build. */
function lay(src: TarotSource, pre: Prepared): Book {
  const cards = pre.cards.map((c) => ({ slug: c.slug, info: c.data.info, key: c.data.key, edits: null, assets: c.assets }));
  const book = pre.front ? tarotBook(cards, pre.front, src.meta) : tarotSpreadBook(cards, src.meta);
  for (const page of design(book)) page.elements.forEach((e, i) => { e.id = `${page.id}.${i}`; });
  return book;
}

// ---------- fitting ----------
/** Lines the words need and lines the box holds, by estimate: Inter at 0.52 em a letter, Cinzel and the capital labels wider. */
function fit(book: Book, el: TextElement, sizePt = el.sizePt): { lines: number; room: number } {
  const st = book.styles[el.styleId], pt = sizePt ?? st?.sizePt ?? 7.6, lead = st?.leading ?? 1.5;
  const em = st?.uppercase ? 0.62 + (st.tracking ?? 0) : st?.font === 'Cinzel' ? 0.66 + (st.tracking ?? 0) : 0.52;
  const perLine = Math.max(1, Math.floor((el.w - 2 * (el.padding || 0)) / (pt * 0.3528 * em)));
  let lines = 1, len = 0;
  for (const word of plain(el.html).split(' ')) {
    if (len && len + 1 + word.length > perLine) { lines++; len = word.length; } else len += (len ? 1 : 0) + word.length;
  }
  return { lines, room: Math.max(1, Math.floor((el.h + 0.4) / lineMm(pt, lead))) };
}

/** Put the box edits back, after the layout. */
function putBoxes(book: Book, boxes: BoxEdit[] | undefined, notes: string[]) {
  for (const b of boxes ?? []) {
    const page = design(book).find((p) => p.id === b.page);
    const el = page && texts(page).filter((e) => (e.name ?? '') === b.box)[b.n];
    if (!el) { notes.push(`Your change “${short(b.now)}” has no box in the book any more (${b.box}) and was left out.`); continue; }
    if (plain(el.html) !== b.was) notes.push(`${page.name}: the wording under your change “${short(b.now)}” has changed since you made it. Yours is kept; it replaced “${short(plain(el.html))}”.`);
    el.html = `<p>${b.html ?? escapeHtml(b.now)}</p>`;
  }
}

/** How far a box runs below the panel it starts in, in mm (0 where it stands on no panel). */
function belowPanel(page: DesignPage, el: TextElement): number {
  const on = page.elements.filter((e) => e.type === 'shape' && e.radius >= 5 && el.x >= e.x && el.x + el.w <= e.x + e.w + 0.1 && el.y >= e.y && el.y < e.y + e.h);
  return on.length ? el.y + el.h - Math.max(...on.map((e) => e.y + e.h)) : 0;
}

/**
 * Where your words made a box too full: set its type a little smaller (a title or a name down to 70%, a paragraph
 * to 85%), and say so if that is still not enough. A box that was as full before your words is left alone.
 */
function refit(book: Book, plainBook: Book, warnings: string[]) {
  const before = new Map(design(plainBook).map((p) => [p.id, p]));
  design(book).forEach((page) => {
    const was = before.get(page.id), mine = texts(page), theirs = was ? texts(was) : [];
    const number = book.pages.indexOf(page) + 1, low: string[] = [];
    mine.forEach((el, i) => {
      if (el.name === 'Page number') return;
      const old = mine.length === theirs.length ? theirs[i] : undefined;
      const full = (e: TextElement, b: Book) => { const f = fit(b, e); return f.lines > f.room; };
      const where = `${page.id === COVER ? 'The cover' : `Page ${number}, ${page.name}`}: “${el.name ?? short(plain(el.html))}”`;
      if (full(el, book) && !(old && full(old, plainBook))) {
        const size = el.sizePt ?? book.styles[el.styleId]?.sizePt ?? 7.6, oneLine = fit(book, el).room === 1;
        const steps = oneLine ? [0.95, 0.9, 0.85, 0.8, 0.75, 0.7] : [0.96, 0.92, 0.88, 0.85];
        const k = steps.find((q) => { const f = fit(book, el, size * q); return f.lines <= f.room; });
        el.sizePt = Math.round(size * (k ?? steps[steps.length - 1]) * 10) / 10;
        if (!k) { const f = fit(book, el); warnings.push(`${where} may not fit its box, even set smaller: about ${f.lines} ${f.lines === 1 ? 'line' : 'lines'} for a box that holds ${f.room}. Shorten it a little.`); }
      }
      const past = (e: TextElement, p: DesignPage) => e.y + e.h > 288.2 || belowPanel(p, e) > 1;
      if (page.id !== COVER && past(el, page) && !(old && was && past(old, was))) low.push(el.name ?? short(plain(el.html)));
    });
    if (low.length) warnings.push(`Page ${number}, ${page.name}: the page is too full with your words. “${low[0]}”${low.length > 1 ? ` and ${low.length - 1} more` : ''} run${low.length > 1 ? '' : 's'} past the foot of the page or of ${low.length > 1 ? 'their' : 'its'} panel. Shorten the text on this page a little.`);
  });
}

/** Build the book with your words in it. `notes` say where an edit met changed wording; `warnings` where text may not fit. */
export function buildTarot(src: TarotSource, words: Words = {}): { book: Book; notes: string[]; warnings: string[] } {
  const notes: string[] = [], warnings: string[] = [];
  const book = lay(src, prepare(src, words, notes));
  putBoxes(book, words.boxes, notes);
  const any = Boolean(words.boxes?.length || words.intro?.length || words.front?.length || Object.values(words.cards ?? {}).some((q) => q.length));
  if (any) refit(book, lay(src, prepare(src, {}, [])), warnings);
  // each box remembers the words it was built with: a box that still says them was not changed in the designer
  for (const page of design(book)) for (const el of texts(page)) el.built = plain(el.html);
  return { book, notes, warnings };
}

// ---------- reading a saved book ----------
export interface Kept { page: string; box: string; was: string; now: string; how: 'words' | 'box' }

const scopeOf = (pageId: string): string => (/^lum-intro-/.test(pageId) ? 'intro' : pageId === 'lum-credits' || /^lum-(contents|section-|cover$)/.test(pageId) ? 'front' : pageId.replace(/^lum-/, '').replace(/-(card|reading)$/, ''));
const listOf = (w: Words, s: Scope): WordEdit[] => (s.kind === 'cards' ? w.cards?.[s.slug] : w[s.kind]) ?? [];

/** The words with one place changed. Changing a place back to what it was drops the edit. */
function withEdit(w: Words, s: Scope, at: string, raw: string, now: string): Words {
  const old = listOf(w, s), had = old.find((e) => e.at === at), was = had?.was ?? raw;
  const list = [...old.filter((e) => e.at !== at), ...(plain(was) === plain(now) ? [] : [{ at, was, now }])];
  return s.kind === 'cards' ? { ...w, cards: { ...w.cards, [s.slug]: list } } : { ...w, [s.kind]: list };
}

function tidy(w: Words): Words {
  const cards = Object.fromEntries(Object.entries(w.cards ?? {}).filter(([, v]) => v.length).sort(([a], [b]) => a.localeCompare(b)));
  return {
    ...(Object.keys(cards).length ? { cards } : {}),
    ...(w.intro?.length ? { intro: w.intro } : {}),
    ...(w.front?.length ? { front: w.front } : {}),
    ...(w.boxes?.length ? { boxes: w.boxes } : {}),
  };
}

/**
 * Read the text changed in a book saved from the designer, and add it to your words. `kept` lists each change
 * and how it is stored; `missed` what could not be carried over (a box you added, a page you removed).
 */
export function keepWords(src: TarotSource, words: Words, edited: Book): { words: Words; kept: Kept[]; missed: string[] } {
  const missed: string[] = [], kept: Kept[] = [];
  const base = buildTarot(src, words).book, theirs = design(edited);
  const stamped = theirs.some((p) => texts(p).some((e) => typeof e.built === 'string'));

  // 1. every box whose words differ from the build
  const changes: { id: string; page: DesignPage; now: string; html: string }[] = [];
  for (const page of design(base)) {
    const saved = theirs.find((p) => p.id === page.id) ?? theirs.find((p) => p.name === page.name);
    if (!saved) { missed.push(`“${page.name}” is not in your file, so nothing was read for it.`); continue; }
    const mine = texts(page), yours = texts(saved);
    // boxes are matched by id; a file from before the ids, or a page whose make-up has changed, by name and order
    const byId = new Map(mine.map((e) => [e.id, e]));
    const paired = yours.filter((e) => byId.has(e.id));
    const trust = paired.length > 0 && paired.every((e) => byId.get(e.id)!.styleId === e.styleId) && paired.filter((e) => byId.get(e.id)!.name === e.name).length >= paired.length * 0.9;
    const seen = new Map<string, number>();
    for (const e of yours) {
      const name = e.name ?? '', n = seen.get(name) ?? 0, said = plain(e.html);
      seen.set(name, n + 1);
      const match = trust ? byId.get(e.id) : mine.filter((q) => (q.name ?? '') === name)[n];
      // A box that still says what its file was built with was not touched, even where the build has moved on
      // since (a title changed on one page changes it on the others). A file from before the stamps is compared
      // with the build instead.
      if (stamped && typeof e.built !== 'string') { if (said) missed.push(`${page.name}: the text box “${short(said)}” is one you added. It is not carried over.`); continue; }
      if (stamped && said === e.built) continue;
      if (!match) { if (said) missed.push(`${page.name}: “${short(said)}” could not be placed, because its box is not in the book any more.`); continue; }
      if (said !== plain(match.html)) changes.push({ id: match.id, page, now: said, html: e.html });
    }
  }

  // 2. trace each to the place its words come from, and check by building that the box then says what you wrote
  let now: Words = { ...words, boxes: undefined };
  const find = (book: Book, id: string) => design(book).flatMap(texts).find((e) => e.id === id);
  for (const c of changes) {
    const pre = prepare(src, now, []), el = find(lay(src, pre), c.id);
    if (!el || plain(el.html) === c.now) continue;
    const showing = plain(el.html), own = scopeOf(c.page.id);
    const scopes: { scope: Scope; key: string; data: unknown }[] = [
      ...pre.cards.map((q) => ({ scope: { kind: 'cards', slug: q.slug } as Scope, key: q.slug, data: q.data })),
      ...(pre.front ? [{ scope: { kind: 'intro' } as Scope, key: 'intro', data: pre.front.intro }, { scope: { kind: 'front' } as Scope, key: 'front', data: pre.front.text }] : []),
    ].sort((a, b) => Number(b.key === own) - Number(a.key === own));
    search: for (const s of scopes) {
      for (const place of places(s.data)) {
        if (plain(place.value) !== showing) continue;
        const trial = withEdit(now, s.scope, place.at, place.value, !place.list && marked(place.value) ? inner(c.html) : c.now);
        const made = find(lay(src, prepare(src, trial, [])), c.id);
        if (made && plain(made.html) === c.now) {
          now = trial;
          kept.push({ page: c.page.name, box: el.name ?? '', was: showing, now: c.now, how: 'words' });
          break search;
        }
      }
    }
  }

  // 3. whatever still does not say what you wrote is written by the layout: keep it against its box
  const laid = lay(src, prepare(src, now, []));
  const key = (b: BoxEdit) => `${b.page}|${b.box}|${b.n}`;
  const boxes = new Map((words.boxes ?? []).map((b) => [key(b), b]));
  for (const c of changes) {
    const page = design(laid).find((p) => p.id === c.page.id), el = page && texts(page).find((e) => e.id === c.id);
    if (!page || !el) { missed.push(`${c.page.name}: “${short(c.now)}” could not be placed, because the page is made up differently with your other changes.`); continue; }
    const box = el.name ?? '', n = texts(page).filter((e) => (e.name ?? '') === box).indexOf(el), was = plain(el.html);
    const edit: BoxEdit = { page: page.id, box, n, was, now: c.now, ...(marked(c.html) ? { html: inner(c.html) } : {}) };
    if (was === c.now) { boxes.delete(key(edit)); continue; }
    boxes.set(key(edit), edit);
    kept.push({ page: page.name, box, was, now: c.now, how: 'box' });
  }
  return { words: tidy({ ...now, boxes: [...boxes.values()] }), kept, missed };
}
