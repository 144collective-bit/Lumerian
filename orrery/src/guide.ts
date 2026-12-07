// The guide's pages: the Astrology, Tarot and Alchemy books, each with sections and an entry for every
// planet, sign, house, aspect, card and spread. The writing is loaded on first use (./guide/index).
import { markSeen, loadProgress } from './progress';
/** The lessons in order, to know which are open (the same order as the guide's Lessons section; a test keeps them in step). */
export const LESSON_ORDER = ['elements', 'signs', 'cards', 'metals', 'work', 'spreads', 'decans', 'hours', 'chart', 'together'];
import { geo, speed, aspects, type BodyId } from './ephemeris';
import { BODIES, SIGNS, signOf, formatDegree, tiesOf } from './correspondences';
import { SPREADS, spreadGrid } from './spreads';
import type { Book, Node, Section } from './guide/index';
import type { Block } from './guide/types';

type Mod = typeof import('./guide/index');
let mod: Promise<Mod> | null = null;
const load = () => (mod ??= import('./guide/index'));

export interface GuideHooks {
  now(): Date;
  /** Go to a guide page: the book and the path within it ("" for the book's front page). */
  nav(book: Book, path: string): void;
  select(id: BodyId): void;
  openSign(index: number): void;
  openCard(slug: string): void;
  draw(spread: string): void;
  /** Open a sheet of the app, such as the Me sheet to cast a chart. */
  door(sheet: string): void;
}
export interface Front { title: string; glyph: string; intro: string[]; tiles: { title: string; text: string; glyph: string }[] }

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
const BOOK_TITLE: Record<Book, string> = { astrology: 'Astrology', tarot: 'Tarot', alchemy: 'Alchemy' };
const NEXT_BOOK: Record<Book, Book> = { astrology: 'tarot', tarot: 'alchemy', alchemy: 'astrology' };
const PLACEHOLDER: Record<Book, string> = { astrology: 'Saturn, Scorpio, square…', tarot: 'The Tower, Cups, reversals…', alchemy: 'Water, Sulphur, nigredo…' };
const SKY: BodyId[] = ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto'];
const PHASES = ['New Moon', 'Waxing crescent', 'First quarter', 'Waxing gibbous', 'Full Moon', 'Waning gibbous', 'Last quarter', 'Waning crescent'];
const link = (book: Book, path: string, inner: string, cls = '') => `<a href="#p=${book}${path ? `&g=${path}` : ''}" data-book="${book}" data-g="${path}"${cls ? ` class="${cls}"` : ''}>${inner}</a>`;
const blocks = (list: Block[]) => list.map((b) => {
  const inner = b.p.map((p) => `<p>${esc(p)}</p>`).join('');
  // "go deeper": history and detail a beginner can skip, folded until asked for
  return b.deep ? `<details class="g-deep"><summary>Go deeper${b.h ? `: ${esc(b.h)}` : ''}</summary>${inner}</details>` : `${b.h ? `<h3>${esc(b.h)}</h3>` : ''}${inner}`;
}).join('');
// ---------- the connection map, from any page ----------
const CLASSICAL = ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn'];
const SUIT_EL: Record<string, string> = { wands: 'Fire', cups: 'Water', swords: 'Air', pentacles: 'Earth' };
const EL_TRUMP: Record<string, string> = { 'major-00': 'Air', 'major-12': 'Water', 'major-20': 'Fire', 'major-21': 'Earth' };
const cap1 = (x: string) => x[0].toUpperCase() + x.slice(1);
/** Where an entry sits on the connection map ("p-mars", "s-3", "e-Fire"), or null when it has no place there. */
export function mapRef(book: Book, section: string, n: Node): string | null {
  if (n.kind === 'planet' && CLASSICAL.includes(n.ref!)) return `p-${n.ref}`;
  if (n.kind === 'sign') return `s-${n.ref}`;
  if (n.kind === 'element') return `e-${n.ref}`;
  if (book === 'astrology' && section === 'elements' && ['fire', 'air', 'water', 'earth'].includes(n.id)) return `e-${cap1(n.id)}`;
  if (book === 'tarot' && section === 'structure' && SUIT_EL[n.id]) return `e-${SUIT_EL[n.id]}`;
  if (n.kind === 'card') {
    const slug = n.ref!, [suit] = slug.split('-');
    if (suit !== 'major') return SUIT_EL[suit] ? `e-${SUIT_EL[suit]}` : null;
    if (EL_TRUMP[slug]) return `e-${EL_TRUMP[slug]}`;
    const sign = SIGNS.findIndex((x) => x.card.slug === slug);
    if (sign >= 0) return `s-${sign}`;
    const planet = CLASSICAL.find((id) => BODIES[id as BodyId].card?.slug === slug);
    return planet ? `p-${planet}` : null;
  }
  return null;
}

/** The same thing through astrology, the tarot and alchemy, side by side: the first thing a beginner sees. */
const LENS_TITLE = { astrology: 'Astrology', tarot: 'Tarot', alchemy: 'Alchemy' } as const;
const lenses = (n: { lenses?: Record<'astrology' | 'tarot' | 'alchemy', [string, string][]> }) => (n.lenses
  ? `<section class="lenses" aria-label="At a glance, in the three arts">${(Object.keys(LENS_TITLE) as (keyof typeof LENS_TITLE)[]).map((k) => `<div class="lens lens-${k}"><h3>${LENS_TITLE[k]}</h3><ul>${n.lenses![k].map(([label, path]) => {
    const [book, ...rest] = path.split('/');
    return `<li>${path ? link(book as Book, rest.join('/'), esc(label)) : esc(label)}</li>`;
  }).join('')}</ul></div>`).join('')}</section>`
  : '');

/** Chapters of the Library on each Alchemy entry, built by scripts/build-library-sky.mjs; loaded the first time one shows. */
interface LibLink { b: string; c: string; p: number; t: string; s: string; x: string }
let libAlchemy: Promise<Record<string, LibLink[]>> | null = null;
function fillLibrary(root: HTMLElement) {
  const host = root.querySelector<HTMLElement>('[data-lib]'); if (!host) return;
  libAlchemy ??= fetch('library/alchemy.json').then((r) => (r.ok ? r.json() : {})).catch(() => { libAlchemy = null; return {}; });
  void libAlchemy.then((all) => {
    const list = all[host.dataset.lib!];
    if (!list?.length || !host.isConnected) return;
    host.innerHTML = `<h3 class="g-head">In the Library</h3><div class="lib-links">${list.map((l) => `<a class="lib-link" href="library.html#b=${l.b}&amp;c=${l.c}&amp;p=${l.p}"><span class="lib-src">${esc(l.s)} · ${esc(l.t)}</span><span class="lib-x">${esc(l.x)}</span><span class="lib-go" aria-hidden="true">Read ›</span></a>`).join('')}</div>`;
  });
}

export class GuideView {
  private token = 0;
  constructor(private hooks: GuideHooks, private fronts: Record<Book, Front>) {}

  /** Wire a page element once: links inside it move through the guide. */
  attach(el: HTMLElement, book: Book) {
    el.addEventListener('click', (e) => {
      const t = e.target as HTMLElement, alc = t.closest<HTMLElement>('[data-alc]');
      const ag = t.closest<HTMLElement>('[data-ages-act]');
      if (ag) { const fig = ag.closest<HTMLElement>('.ag-fig')!; void load().then((m) => m.agesAct(fig, ag.dataset.agesAct as 'play' | 'now')); return; }
      if (alc) { void load().then((m) => m.alchemyAct(el, alc.dataset.alc!, this.hooks.now())); return; }
      const a = t.closest<HTMLElement>('a[data-g]');
      if (a) { e.preventDefault(); this.hooks.nav(a.dataset.book as Book, a.dataset.g ?? ''); return; }
      const b = t.closest<HTMLElement>('[data-gact]'); if (!b) return;
      const [act, ref] = [b.dataset.gact!, b.dataset.ref ?? ''];
      if (act === 'select') this.hooks.select(ref as BodyId);
      else if (act === 'sign') this.hooks.openSign(Number(ref));
      else if (act === 'card') this.hooks.openCard(ref);
      else if (act === 'draw') this.hooks.draw(ref);
      else if (act === 'door') this.hooks.door(ref);
    });
    // drag along the ages timeline to move through the centuries
    const agesDrag = (e: PointerEvent) => {
      const d = (e.target as Element).closest?.<HTMLElement>('[data-ages-drag]'); if (!d) return;
      if (e.type === 'pointermove' && !d.hasPointerCapture(e.pointerId)) return;
      if (e.type === 'pointerdown') d.setPointerCapture(e.pointerId);
      const r = d.getBoundingClientRect(), fig = d.closest<HTMLElement>('.ag-fig')!;
      void load().then((m) => m.agesAct(fig, 'input', m.yearAtFrac((e.clientX - r.left) / r.width)));
    };
    el.addEventListener('pointerdown', agesDrag);
    el.addEventListener('pointermove', agesDrag);
    // the wheel's elements are SVG groups: Enter and Space press them like buttons
    el.addEventListener('keydown', (e) => {
      const g = (e.target as Element).closest?.<HTMLElement>('g[data-alc]');
      if (g && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); void load().then((m) => m.alchemyAct(el, g.dataset.alc!, this.hooks.now())); }
    });
    el.addEventListener('input', (e) => {
      const t = e.target as HTMLInputElement;
      if (t.matches('[data-ages]')) { const fig = t.closest<HTMLElement>('.ag-fig')!; void load().then((m) => m.agesAct(fig, 'input', Number(t.value))); return; }
      if (!t.matches('[data-gsearch]')) return;
      void load().then((m) => this.results(el, book, m, t.value));
    });
  }

  /** Draws the page for a path: "" is the book's front page, "planets" a section, "planets/mars" an entry. */
  render(el: HTMLElement, book: Book, path: string) {
    const token = ++this.token, inner = el.querySelector<HTMLElement>('.page-in') ?? el;
    if (!path) inner.innerHTML = this.front(book, null); // the front page shows at once; its contents list follows
    else if (!inner.dataset.path) inner.innerHTML = '<p class="legend centre">Opening the guide…</p>';
    inner.dataset.path = path || '/';
    void load().then((m) => {
      if (token !== this.token) return;
      this.order[book] = m.GUIDE[book].map((x) => ({ id: x.id, title: x.title }));
      const wheel = book === 'alchemy' && path.startsWith('wheel/'), onMap = book === 'alchemy' && path.startsWith('map/');
      if (wheel) m.pickElement(path.slice(6));
      if (onMap) m.selectOnMap(path.slice(4));
      const { section, node, index } = m.find(book, wheel ? '' : onMap ? 'practice/map' : path);
      if (node && section) markSeen(`${book}/${section.id}/${node.id}`);
      inner.className = `page-in guide${node ? ' g-entry' : ''}`;
      inner.innerHTML = !path || !section ? this.front(book, m) : node ? this.entry(book, section, node, index, m) : this.section(book, section);
      fillLibrary(inner);
      if (onMap) inner.querySelector<HTMLElement>('[data-s="alc-map"]')?.scrollIntoView({ block: 'start' });
      if (wheel) inner.querySelector<HTMLElement>('[data-s="alc-wheel"]')?.scrollIntoView({ block: 'start' });
    }).catch(() => { if (token === this.token && path) inner.innerHTML = `<p class="legend centre">The guide could not be loaded. Check your connection and try again.</p><p class="centre">${link(book, '', 'Back to ' + BOOK_TITLE[book])}</p>`; });
  }

  // ---------- front page ----------
  private front(book: Book, m: Mod | null): string {
    const f = this.fronts[book], other = NEXT_BOOK[book];
    const sections = m ? m.GUIDE[book].map((s) => link(book, s.id, `<span class="tg" aria-hidden="true">${s.glyph}</span><b>${esc(s.title)}</b><span>${esc(s.blurb)} <small>${s.nodes.length} ${s.cards ? 'cards' : 'entries'}</small></span>`, 'tile')).join('')
      : '<p class="legend">Opening the guide…</p>';
    return `<p class="page-glyph" aria-hidden="true">${f.glyph}</p><h2>${f.title}</h2>
      ${book === 'astrology' ? `<p class="page-live">${esc(this.skyLine())}</p>` : ''}
      ${f.intro.map((x) => `<p class="page-intro">${esc(x)}</p>`).join('')}
      ${book === 'alchemy' && m ? this.progress(m) : ''}
      ${book === 'alchemy' ? (m ? m.wheel(this.hooks.now()) : '<div class="alc-wait"></div>') : ''}
      <label class="g-search"><span class="sr">Search the guide</span><input type="search" data-gsearch placeholder="Search the ${book} guide: ${PLACEHOLDER[book]}" autocomplete="off"></label>
      <div data-s="results"></div>
      <div data-s="contents"><h3 class="g-head">The guide</h3><div class="tiles">${sections}</div>
        <h3 class="g-head">In the app</h3><div class="tiles">${f.tiles.map((t, i) => `<button class="tile" data-door="${i}"><span class="tg" aria-hidden="true">${t.glyph}</span><b>${esc(t.title)}</b><span>${esc(t.text)}</span></button>`).join('')}</div>
        <p class="page-more">${link(other, '', `Continue to the ${BOOK_TITLE[other]} guide ›`)}</p></div>`;
  }
  private results(el: HTMLElement, book: Book, m: Mod, query: string) {
    const out = el.querySelector<HTMLElement>('[data-s="results"]'), contents = el.querySelector<HTMLElement>('[data-s="contents"]');
    if (!out || !contents) return;
    const q = query.trim();
    contents.hidden = !!q;
    if (!q) { out.innerHTML = ''; return; }
    const hits = m.search(book, q);
    out.innerHTML = hits.length ? `<ul class="g-list">${hits.map(({ section, node }) => `<li>${link(book, `${section.id}/${node.id}`, `${this.badge(node)}<span><b>${esc(node.title)}</b><small>${esc(section.title)} · ${esc(node.keywords ?? node.kicker).slice(0, 90)}</small></span>`)}</li>`).join('')}</ul>`
      : `<p class="legend">Nothing in the ${book} guide matches “${esc(q)}”.</p>`;
  }
  private skyLine(): string {
    try {
      const d = this.hooks.now(), sun = geo('sun', d).lon, moon = geo('moon', d).lon;
      return `Now: ${BODIES.sun.glyph} Sun in ${signOf(sun).name} · ${BODIES.moon.glyph} Moon in ${signOf(moon).name} · ${PHASES[Math.floor((((moon - sun) % 360 + 360) % 360 + 22.5) / 45) % 8]}`;
    } catch { return ''; }
  }

  // ---------- a section ----------
  /** A small mark on an entry in a list: read, or for a lesson passed or still locked. */
  private mark(book: Book, section: string, n: Node): string {
    const p = loadProgress();
    if (n.kind === 'lesson') {
      const l = p.lessons[n.ref!], k = LESSON_ORDER.indexOf(n.ref!), open = k <= 0 || !!p.lessons[LESSON_ORDER[k - 1]]?.done;
      return l?.done ? ' <span class="g-mark done" title="Passed">✓ passed</span>' : open ? '' : ' <span class="g-mark lock" title="Opens after the lesson before">🔒</span>';
    }
    return p.seen.includes(`${book}/${section}/${n.id}`) ? ' <span class="g-mark" title="Read" aria-label="read">✓</span>' : '';
  }
  /** The Alchemy front page's progress: the lessons, what has been read, and each element mastered. */
  private progress(m: Mod): string {
    const p = loadProgress(), all = m.GUIDE.alchemy.flatMap((s) => s.nodes.map((n) => `alchemy/${s.id}/${n.id}`));
    const read = all.filter((x) => p.seen.includes(x)).length, passed = LESSON_ORDER.filter((id) => p.lessons[id]?.done).length;
    const next = m.GUIDE.alchemy[0].nodes.find((n) => n.kind === 'lesson' && !p.lessons[n.id]?.done);
    const els = (['Fire', 'Air', 'Water', 'Earth'] as const).map((e) => {
      const suit = { Fire: 'wands', Air: 'swords', Water: 'cups', Earth: 'pentacles' }[e], lo = e.toLowerCase();
      const steps = [`alchemy/elements/${lo}`, `astrology/elements/${lo}`, `tarot/structure/${suit}`].filter((x) => p.seen.includes(x)).length;
      const lessons = ['elements', 'signs', 'cards'].every((id) => p.lessons[id]?.done);
      const done = steps === 3 && lessons;
      return `<li class="${done ? 'done' : ''}" title="${done ? `${e} mastered` : `Read ${e} in all three books and pass lessons 1 to 3`}">${link('alchemy', `elements/${lo}`, `${{ Fire: '🜂', Air: '🜁', Water: '🜄', Earth: '🜃' }[e]} ${e}`)} <small>${done ? '✓ mastered' : `${steps}/3 read${lessons ? '' : ' · lessons 1–3'}`}</small></li>`;
    }).join('');
    return `<section class="g-progress" aria-label="Your progress"><h3 class="g-head">Your progress</h3>
      <p><b>${passed}/${LESSON_ORDER.length}</b> lessons passed · <b>${read}/${all.length}</b> entries read${next ? ` · ${link('alchemy', `lessons/${next.id}`, `${passed ? 'Continue' : 'Start'}: ${esc(next.title)} ›`)}` : ' · the path is complete'}</p>
      <div class="meter" aria-hidden="true"><i style="width:${Math.round((read / Math.max(1, all.length)) * 100)}%"></i></div>
      <ul class="g-mastery">${els}</ul><p class="legend-line">${link('alchemy', 'lessons/recap', 'Your recap and practice calendar ›')}</p></section>`;
  }
  private badge(n: Node): string { return n.img ? `<img src="${n.img}" alt="" loading="lazy">` : `<span class="g-badge" aria-hidden="true">${n.glyph ?? '✦'}</span>`; }
  private crumbs(book: Book, section?: Section, node?: Node): string {
    return `<nav class="crumbs" aria-label="You are here">${link(book, '', BOOK_TITLE[book])}${section ? ` <i aria-hidden="true">›</i> ${node ? link(book, section.id, esc(section.title)) : `<span>${esc(section.title)}</span>`}` : ''}${node ? ` <i aria-hidden="true">›</i> <span>${esc(node.title)}</span>` : ''}</nav>`;
  }
  private section(book: Book, s: Section): string {
    const list = s.cards
      ? `<div class="g-cards">${s.nodes.map((n) => link(book, `${s.id}/${n.id}`, `<img src="${n.img}" alt="" loading="lazy"><b>${esc(n.title)}</b>`, 'g-card')).join('')}</div>`
      : `<div class="tiles g-entries">${s.nodes.map((n) => link(book, `${s.id}/${n.id}`, `<span class="tg" aria-hidden="true">${n.glyph ?? ''}</span><b>${esc(n.title)}${this.mark(book, s.id, n)}</b><span>${esc(n.kicker)}</span>`, 'tile')).join('')}</div>`;
    const all = this.sectionsOf(book), i = all.indexOf(s.id);
    return `${this.crumbs(book, s)}<p class="page-glyph" aria-hidden="true">${s.glyph}</p><h2>${esc(s.title)}</h2><p class="page-live">${esc(s.blurb)}</p>
      ${list}<div class="g-prose g-intro">${blocks(s.intro)}</div>${this.pager(book, i > 0 ? all[i - 1] : null, i < all.length - 1 ? all[i + 1] : null)}`;
  }
  private order: Partial<Record<Book, { id: string; title: string }[]>> = {};
  private sectionsOf(book: Book): string[] { return (this.order[book] ?? []).map((s) => s.id); }
  private pager(book: Book, prev: string | null, next: string | null, titles?: (id: string) => string): string {
    const name = titles ?? ((id: string) => this.order[book]?.find((s) => s.id === id)?.title ?? id);
    return `<nav class="g-pager" aria-label="More">${prev ? link(book, prev, `<small>‹ Before</small><b>${esc(name(prev))}</b>`, 'prev') : '<span></span>'}${next ? link(book, next, `<small>Next ›</small><b>${esc(name(next))}</b>`, 'next') : '<span></span>'}</nav>`;
  }

  // ---------- an entry ----------
  private entry(book: Book, s: Section, n: Node, i: number, m: Mod): string {
    const see = (n.see ?? []).map((p) => { const r = m.resolve(p); return r ? link(r.book, `${r.section.id}/${r.node.id}`, `${this.badge(r.node)}<span><b>${esc(r.node.title)}</b><small>${esc(r.section.title)}</small></span>`) : ''; }).filter(Boolean);
    const facts = n.facts?.length ? `<dl class="facts">${n.facts.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>` : '';
    const before = i > 0 ? s.nodes[i - 1] : null, after = i < s.nodes.length - 1 ? s.nodes[i + 1] : null;
    const title = (id: string) => s.nodes.find((x) => `${s.id}/${x.id}` === id)?.title ?? id;
    return `${this.crumbs(book, s, n)}
      <header class="g-hero${n.img ? ' with-img' : ''}">${n.img ? `<img class="g-card-img" src="${n.img}" alt="${esc(n.title)}">` : `<p class="page-glyph" aria-hidden="true">${n.glyph ?? ''}</p>`}
        <div><h2>${esc(n.title)}</h2><p class="g-kicker">${esc(n.kicker)}</p>${n.keywords ? `<p class="g-keys">${n.keywords.split(' · ').map((k) => `<span>${esc(k)}</span>`).join('')}</p>` : ''}</div></header>
      <div class="g-cols"><article class="g-prose">${lenses(n)}${n.kind === 'lesson' || n.kind === 'recap' ? blocks(n.body) + this.figure(n, m) : this.figure(n, m) + blocks(n.body)}</article>
        <aside>${this.live(n)}${(() => { const r = mapRef(book, s.id, n); return r ? `<p class="g-onmap">${link('alchemy', `map/${r}`, '✺ See it on the connection map ›')}</p>` : ''; })()}${facts}${book === 'alchemy' ? `<section class="g-lib" data-lib="${s.id}/${n.id}"></section>` : ''}${see.length ? `<h3 class="g-head">See also</h3><ul class="g-list">${see.map((x) => `<li>${x}</li>`).join('')}</ul>` : ''}</aside></div>
      ${this.pager(book, before ? `${s.id}/${before.id}` : null, after ? `${s.id}/${after.id}` : null, title)}`;
  }
  /** A diagram at the head of an entry: a spread's layout. */
  private figure(n: Node, m: Mod): string {
    if (n.kind === 'balance') return `<figure class="g-figure alc-fig">${m.balance(this.hooks.now())}</figure>`;
    if (n.kind === 'quiz') return `<figure class="g-figure alc-fig">${m.quizHtml()}</figure>`;
    if (n.kind === 'dignity') return `<figure class="g-figure alc-fig">${m.dignityDemo()}</figure>`;
    if (n.kind === 'map') return `<figure class="g-figure alc-fig">${m.connectionMap()}</figure>`;
    if (n.kind === 'lesson') return `<figure class="g-figure alc-fig g-after">${m.lessonCheck(n.ref!)}</figure>`;
    if (n.kind === 'work') return `<figure class="g-figure alc-fig">${m.myWork()}</figure>`;
    if (n.kind === 'aspel') return `<figure class="g-figure alc-fig">${m.aspectElements()}</figure>`;
    if (n.kind === 'recap') return `<figure class="g-figure alc-fig g-after">${m.recapHtml()}</figure>`;
    if (n.kind === 'cards') return `<figure class="g-figure alc-fig">${m.flashcardsHtml()}</figure>`;
    if (n.kind === 'ages') return m.agesFigure(this.hooks.now());
    if (n.kind !== 'spread') return '';
    const s = SPREADS.find((x) => x.id === n.ref)!;
    return `<figure class="g-figure">${spreadGrid(s, (k, place) => `<i class="pos slot p${k + 1}" style="${place}" title="${esc(s.positions[k])}"><b>${k + 1}</b></i>`, 'g-spread')}<figcaption>The layout, in the order the cards are dealt.</figcaption></figure>`;
  }
  /** What the sky is doing now, for the thing the entry is about, and a way into the app. */
  private live(n: Node): string {
    try {
      const d = this.hooks.now(), at = (id: BodyId) => { const l = geo(id, d).lon; return `${formatDegree(l)} ${signOf(l).name}`; };
      const box = (head: string, text: string, btn: string) => `<section class="g-live"><h3 class="g-head">${head}</h3>${text}${btn}</section>`;
      const button = (act: string, ref: string, label: string) => `<div class="btn-row"><button data-gact="${act}" data-ref="${ref}">${label}</button></div>`;
      if (n.kind === 'planet') {
        const id = n.ref as BodyId, retro = !['sun', 'moon', 'node', 'lilith'].includes(id) && speed(id, d) < 0, extra = id === 'node' ? ` <br>South Node at ${at('snode')}` : '';
        return box('In the sky now', `<p><b>${BODIES[id].glyph} ${BODIES[id].name}</b> at ${at(id)}${retro ? ', retrograde' : ''}${extra}</p>`, button('select', id, 'Show it in the orrery'));
      }
      if (n.kind === 'sign') {
        const i = Number(n.ref), here = SKY.filter((id) => signOf(geo(id, d).lon) === SIGNS[i]);
        return box('In the sky now', `<p>${here.length ? here.map((id) => `<b>${BODIES[id].glyph} ${BODIES[id].name}</b> ${formatDegree(geo(id, d).lon)}`).join('<br>') : `No planet is in ${SIGNS[i].name} at the moment.`}</p>`, button('sign', String(i), 'Show the sign in the orrery'));
      }
      if (n.kind === 'card') {
        const lons = Object.fromEntries(SKY.concat(['chiron', 'node'] as BodyId[]).map((id) => [id, geo(id, d).lon])) as Partial<Record<BodyId, number>>;
        const ids = [...new Set(tiesOf(n.ref!, lons).filter((x) => x.live && x.body).map((x) => x.body!))];
        return box('In the sky now', `<p>${ids.length ? `${ids.map((id) => `<b>${BODIES[id].glyph} ${BODIES[id].name}</b> at ${at(id)}`).join('<br>')}<br><small>${ids.length > 1 ? 'These planets stand' : 'This planet stands'} on this card now.</small>` : 'No planet stands on this card at the moment.'}</p>`, button('card', n.ref!, 'Open the card in Arcana'));
      }
      if (n.kind === 'element') {
        const here = SKY.filter((id) => signOf(geo(id, d).lon).element === n.ref);
        return box('In the sky now', `<p>${here.length ? here.map((id) => `<b>${BODIES[id].glyph} ${BODIES[id].name}</b> in ${signOf(geo(id, d).lon).name}`).join('<br>') : `No planet is in a ${String(n.ref).toLowerCase()} sign at the moment.`}</p>`, '');
      }
      if (n.kind === 'spread') return box('Try it', `<p>Hold a question in mind. The reading is saved with the sky at this moment.</p>`, button('draw', n.ref!, `Draw ${n.title === 'One card' ? 'one card' : 'this spread'}`));
      if (n.kind === 'aspect') {
        const now = aspects(d).filter((a) => a.type.angle === Number(n.ref)).sort((a, b) => a.orb - b.orb).slice(0, 5);
        return box('In the sky now', `<p>${now.length ? now.map((a) => `<b>${BODIES[a.a].glyph} ${a.type.glyph} ${BODIES[a.b].glyph}</b> ${BODIES[a.a].name} and ${BODIES[a.b].name}, ${a.orb.toFixed(1)}° ${a.applying ? 'applying' : 'separating'}`).join('<br>') : `No ${n.title.toLowerCase()} is within orb at the moment.`}</p>`, '');
      }
    } catch { /* the live note is an extra; the entry stands without it */ }
    return '';
  }
}
