// The Lumerian Library page: wires the shelf, the reader and the panel together, and keeps the address
// (library.html#b=hall for a book's contents, #b=hall&c=alchemy-and-its-exponents&p=12 for a place in a chapter) in step so a chapter can be linked to.
import '@fontsource/newsreader/latin-400.css';
import { registerOffline } from '../offline';
import '@fontsource/newsreader/latin-400-italic.css';
import '@fontsource/newsreader/latin-500.css';
// The orrery's faces, bundled rather than fetched from Google: each file is fetched only when text uses it.
import '@fontsource/cinzel/latin-400.css';
import '@fontsource/cinzel/latin-500.css';
import '@fontsource/cinzel/latin-600.css';
import '@fontsource/cinzel/latin-700.css';
import '@fontsource/inter/latin-400.css';
import '@fontsource/inter/latin-500.css';
import '@fontsource/inter/latin-600.css';
import '@fontsource/cormorant-garamond/latin-400.css';
import '@fontsource/cormorant-garamond/latin-500.css';
import '@fontsource/cormorant-garamond/latin-400-italic.css';
import './library.css';
import './room.css';
import { type Book, type Index, loadIndex, esc } from './data';
import { state, onSave, place } from './store';
import { byAuthor, volNo, fold } from './data';
import { blockOf, refOf, refLabel } from './refs';
import { Shelf } from './shelf';
import { Reader } from './reader';
import { Panel } from './panel';
import { Room, setTint } from './room';
import { stripHtml } from './strip';
import { reading } from '../reading';
import { Account } from '../sync';
import { watchBadges } from './badge';
import { applyStyle, onStyleChange } from './style';

applyStyle();

const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!;
const mod = (a: number, n: number) => ((a % n) + n) % n;

async function start() {
  let index: Index;
  try { index = await loadIndex(); }
  catch { $('.caption .m-title').innerHTML = '<span>The library could not be opened</span>'; return; }
  $('.built').textContent = `${index.books.reduce((s, b) => s + b.chapters.reduce((n, c) => n + (c.chs ?? 1), 0), 0).toLocaleString()} chapters`;

  // the books stand in the order they were published
  const books = [...index.books].sort((a, b) => a.year - b.year);
  index.books = books;
  const byId = (id: string) => books.find((b) => b.id === id);
  let book: Book = byId(state.last?.b ?? '') ?? books[0];

  const covered = () => reader.isOpen || !!panel.mode;
  const sync = () => {
    shelf.covered = covered(); shelf.detailOpen = reader.isOpen; shelf.wake(); room.rest(covered());
  };

  const room = new Room();
  const shelf = new Shelf({
    open: (i) => void reader.open(books[i]),
    active: (i) => { book = books[i]; markNav(); room.show(book.id); setTint(book.id); },
  });
  const reader = new Reader({
    coverRect: () => shelf.coverRect(),
    opened: (b, i) => { setTint(b.id); sync(); history.replaceState(null, '', i >= 0 ? `#b=${b.id}&c=${b.chapters[i].id}` : `#b=${b.id}`); },
    closed: () => { sync(); mark(); setTint(book.id); shelf.refreshCaption(); history.replaceState(null, '', location.pathname + location.search); },
  });
  const account = document.createElement('div');
  new Account(account).reloads = false;
  const panel = new Panel({
    index,
    current: () => book.id,
    setBook: (id) => setBook(id),
    go: (b, c, p) => go(b, c, p),
    changed: () => sync(),
  }, account);

  // the authors, down the left: one opens to show their books, and the open one follows the shelf
  const nav = $('.authors');
  const groups = byAuthor(books);
  nav.innerHTML = `<h2 class="lbl">Authors</h2><label class="aufind"><svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="7" cy="7" r="4.5"/><path d="M10.5 10.5L14 14"/></svg><input type="search" placeholder="Find an author or title" aria-label="Find an author or title" autocomplete="off" spellcheck="false"></label>`
    + `<div class="aulist"><p class="aunone" hidden>Nothing by that name.</p><ul>${groups.map((g, k) => `<li><button class="au" data-au="${k}" aria-expanded="false" aria-controls="au-${k}"><span>${esc(g.author)}</span><small>${g.books.length}</small></button>`
    + `<div class="aub" id="au-${k}"><ul>${g.books.map((b) => `<li><button data-book="${b.id}"><span>${esc(b.title)}${b.volume ? ' · ' + esc(volNo(b.volume)) : ''}</span><small>${b.year}</small></button></li>`).join('')}</ul></div></li>`).join('')}</ul></div>`;
  // typing narrows the list to the authors and titles that match; an author who matches keeps all their books
  const find = nav.querySelector<HTMLInputElement>('.aufind input')!;
  const filter = () => {
    const terms = fold(find.value).split(/\s+/).filter(Boolean);
    const has = (text: string) => { const t = fold(text); return terms.every((w) => t.includes(w)); };
    let shown = 0;
    groups.forEach((g, k) => {
      const whole = !terms.length || has(g.author);
      let any = false;
      g.books.forEach((b) => {
        const ok = whole || has(`${g.author} ${b.title} ${b.volume ?? ''}`);
        nav.querySelector<HTMLElement>(`[data-book="${b.id}"]`)!.parentElement!.hidden = !ok;
        any ||= ok;
      });
      nav.querySelector<HTMLElement>(`[data-au="${k}"]`)!.parentElement!.hidden = !any;
      if (any) shown++;
    });
    nav.classList.toggle('filtering', terms.length > 0);
    nav.querySelector<HTMLElement>('.aunone')!.hidden = shown > 0;
    nav.querySelector('.aulist')!.scrollTop = 0;
  };
  find.addEventListener('input', filter);
  find.addEventListener('keydown', (e) => {
    // Enter turns the shelf to the first book left in the list; Escape clears the box
    if (e.key === 'Enter') { const first = nav.querySelector<HTMLElement>('li:not([hidden]) > .aub li:not([hidden]) [data-book]'); if (first) { setBook(first.dataset.book!); find.blur(); } }
    else if (e.key === 'Escape' && find.value) { find.value = ''; filter(); e.stopPropagation(); }
  });
  let openAu = -1;
  const openAuthor = (k: number) => {
    openAu = k;
    nav.querySelectorAll<HTMLElement>('.au').forEach((a) => a.setAttribute('aria-expanded', String(+a.dataset.au! === k)));
  };
  nav.addEventListener('click', (e) => {
    const t = e.target as HTMLElement;
    const b = t.closest<HTMLElement>('[data-book]');
    if (b) return setBook(b.dataset.book!);
    const a = t.closest<HTMLElement>('.au'); if (!a) return;
    const k = +a.dataset.au!;
    // an author opens on their books; a second press on the open one closes it again
    if (k === openAu) return openAuthor(-1);
    openAuthor(k);
  });
  const markNav = () => {
    nav.querySelectorAll<HTMLElement>('[data-book]').forEach((b) => { if (b.dataset.book === book.id) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
    const k = groups.findIndex((g) => g.books.includes(book));
    nav.querySelectorAll<HTMLElement>('.au').forEach((a) => a.classList.toggle('on', +a.dataset.au! === k));
    openAuthor(k);
  };

  /** Turn the shelf to a book. */
  function setBook(id: string) {
    const i = books.findIndex((b) => b.id === id);
    if (i >= 0) shelf.goTo(i);
  }
  /** Open a chapter (from search or your marks), turning the shelf to its book first. */
  function go(b: string, c: string, p?: number) {
    const target = byId(b); if (!target) return;
    const i = target.chapters.findIndex((x) => x.id === c); if (i < 0) return;
    shelf.goTo(books.indexOf(target), true);
    book = target;
    void reader.open(target, i, p);
  }

  document.querySelector('.tools')!.addEventListener('click', (e) => {
    const act = (e.target as HTMLElement).closest<HTMLElement>('[data-act]')?.dataset.act;
    if (act === 'search' || act === 'marks' || act === 'menu') panel.show(act);
  });

  addEventListener('keydown', (e) => {
    if (document.querySelector('.bst-over, .bx')) return; // a badge has the screen
    if (panel.key(e) || reader.key(e)) { e.preventDefault(); return; }
    if (covered() || (e.target as HTMLElement).closest('input, textarea')) return;
    if (e.key === 'ArrowLeft') { shelf.step(-1); e.preventDefault(); }
    else if (e.key === 'ArrowRight') { shelf.step(1); e.preventDefault(); }
    else if (e.key === 'Enter' && !(e.target as HTMLElement).closest('button, a')) { if (shelf.settled) void reader.open(books[shelf.active]); }
    else if (e.key === '/') { panel.show('search'); e.preventDefault(); }
  });
  onStyleChange(() => shelf.restyle());
  // the strip in the top bar: the chapter you were last in, to take up again; once that one is finished, the next
  const resume = $('.resume');
  let resumeAt: { b: string; c: string } | null = null;
  const strip = $('.rs'), page = document.documentElement;
  const markResume = () => {
    const b = byId(state.last?.b ?? ''), i = b ? b.chapters.findIndex((c) => c.id === state.last!.c) : -1;
    let k = i, f = b && i >= 0 ? place(b.id, b.chapters[i].id)?.f ?? 0 : 0, next = false;
    if (b && i >= 0 && f > 0.97 && i + 1 < b.chapters.length) { k = i + 1; f = place(b.id, b.chapters[k].id)?.f ?? 0; next = true; }
    const done = !b || i < 0 || (f > 0.97 && !next);
    resume.hidden = done;
    if (done || !b) { resumeAt = null; return; }
    const c = b.chapters[k];
    resumeAt = { b: b.id, c: c.id };
    resume.querySelector('.rk')!.textContent = next ? 'Next' : 'Continue';
    // in the Bible, the chapter you were in: "Psalm 23"
    const r = refOf(c, place(b.id, c.id)?.p ?? 0);
    const name = r && c.vs!.length > 1 ? refLabel(c, { ch: r.ch, v: 0 }) : c.title;
    resume.querySelector('.rt')!.textContent = name;
    resume.querySelector('.rb')!.textContent = `${b.short} · ${Math.round(f * 100)}%`;
    resume.querySelector<SVGElement>('.arc')!.style.strokeDasharray = `${Math.round(f * 100)} 100`;
    resume.setAttribute('aria-label', `${next ? 'Next' : 'Continue'}: ${name}, ${b.title}${b.volume ? ', ' + b.volume : ''}, ${Math.round(f * 100)}% read`);
    resume.title = `${name} — ${b.title}${b.volume ? ', ' + b.volume : ''}`;
  };
  const goOn = () => { if (resumeAt) go(resumeAt.b, resumeAt.c); };
  resume.addEventListener('click', goOn);
  strip.addEventListener('click', (e) => { if ((e.target as HTMLElement).closest('.rs-go')) goOn(); });
  // your reading, beneath the books: the streak, the week, and the same chapter to go on with
  const markStrip = () => {
    const r = reading(index), had = page.classList.contains('has-read');
    page.classList.toggle('has-read', !r.fresh);
    const b = resumeAt && byId(resumeAt.b);
    strip.innerHTML = r.fresh ? '' : stripHtml(r, b ? { title: resume.querySelector('.rt')!.textContent!, book: b.short, f: place(b.id, resumeAt!.c)?.f ?? 0, next: resume.querySelector('.rk')!.textContent === 'Next' } : null);
    // the books stand a little higher over it, so the shelf is measured again
    if (had === r.fresh) dispatchEvent(new Event('resize'));
  };
  const mark = () => { markResume(); if (!reader.isOpen) markStrip(); };
  mark();
  onSave(() => { mark(); if (!reader.isOpen) shelf.refreshCaption(); });
  watchBadges();

  // open where the address points (a book's contents, or a chapter), or at the book you were last reading
  const h = new URLSearchParams(location.hash.slice(1));
  const hb = byId(h.get('b') ?? '');
  if (hb) book = hb;
  const hi = hb ? hb.chapters.findIndex((c) => c.id === h.get('c')) : -1;
  // p is a paragraph; v is a chapter and verse of the Bible, "3:16" or "3"
  let hp: number | undefined = hi >= 0 && h.has('p') ? +h.get('p')! : undefined;
  const hv = hi >= 0 ? h.get('v')?.match(/^(\d+)(?::(\d+))?$/) : null;
  if (hv) hp = blockOf(hb!.chapters[hi], +hv[1], hv[2] ? +hv[2] : 0) ?? undefined;
  shelf.build(books, books.indexOf(book), 1);
  void shelf.deepen();
  markNav();
  sync();
  if (hb) setTimeout(() => { shelf.goTo(books.indexOf(hb), true); void reader.open(hb, hi, hp); }, reduceMotion() ? 0 : 900);
}
const reduceMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

registerOffline();
void start();
