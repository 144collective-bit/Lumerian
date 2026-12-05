// The Lumerian Library page: wires the shelf, the reader and the panel together, and keeps the address
// (library.html#b=hall&c=alchemy-and-its-exponents&p=12) in step so a chapter can be linked to.
import '@fontsource/newsreader/latin-400.css';
import '@fontsource/newsreader/latin-400-italic.css';
import '@fontsource/newsreader/latin-500.css';
import './library.css';
import { type Book, type Index, loadIndex, esc } from './data';
import { state, save, onSave } from './store';
import { Shelf } from './shelf';
import { Reader } from './reader';
import { Panel } from './panel';
import { Account } from '../sync';
import { applyStyle, onStyleChange } from './style';

applyStyle();

const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!;
const mod = (a: number, n: number) => ((a % n) + n) % n;

async function start() {
  let index: Index;
  try { index = await loadIndex(); }
  catch { $('.caption .m-title').innerHTML = '<span>The library could not be opened</span>'; return; }
  $('.built').textContent = `${index.books.reduce((s, b) => s + b.chapters.length, 0)} chapters`;

  const byId = (id: string) => index.books.find((b) => b.id === id);
  let book: Book = byId(state.last?.b ?? '') ?? index.books[0];
  const startAt = (b: Book) => { const saved = b.chapters.findIndex((c) => c.id === state.shelf[b.id]); return saved >= 0 ? saved : Math.max(0, b.chapters.findIndex((c) => c.plate)); };

  const fine = matchMedia('(pointer: fine)');
  const covered = () => reader.isOpen || !!panel.mode;
  const sync = () => {
    shelf.covered = covered(); shelf.detailOpen = reader.isOpen;
    document.body.classList.toggle('custom-cursor', fine.matches && !covered());
  };

  const shelf = new Shelf({
    open: (i) => void reader.open(book, i),
    active: (i) => { state.shelf[book.id] = book.chapters[i].id; save(); },
  });
  const reader = new Reader({
    coverRect: () => shelf.coverRect(),
    step: (d) => { const i = mod(shelf.active + d, book.chapters.length); shelf.goTo(i, true); return i; },
    opened: (b, i) => { sync(); history.replaceState(null, '', `#b=${b.id}&c=${b.chapters[i].id}`); },
    closed: () => { sync(); shelf.refreshCaption(); history.replaceState(null, '', location.pathname + location.search); },
  });
  const account = document.createElement('div');
  new Account(account);
  const panel = new Panel({
    index,
    current: () => book.id,
    setBook: (id) => setBook(id),
    go: (b, c, p) => go(b, c, p),
    changed: () => sync(),
  }, account);

  // the book switcher
  const nav = $('.books');
  nav.innerHTML = index.books.map((b) => `<button class="lbl" data-book="${b.id}" title="${esc(b.title + (b.volume ? ', ' + b.volume : '') + ' — ' + b.author)}">${esc(b.short)}</button>`).join('');
  nav.addEventListener('click', (e) => { const b = (e.target as HTMLElement).closest<HTMLElement>('[data-book]'); if (b) setBook(b.dataset.book!); });
  const markNav = () => nav.querySelectorAll<HTMLElement>('[data-book]').forEach((b) => { if (b.dataset.book === book.id) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });

  function setBook(id: string, at?: number) {
    const next = byId(id); if (!next) return;
    if (next === book && at === undefined) return;
    const dir = next === book ? 0 : index.books.indexOf(next) > index.books.indexOf(book) ? 1 : -1;
    book = next;
    shelf.build(book, at ?? startAt(book), dir);
    markNav();
  }
  function go(b: string, c: string, p?: number) {
    const target = byId(b); if (!target) return;
    const i = target.chapters.findIndex((x) => x.id === c); if (i < 0) return;
    if (target !== book) { book = target; shelf.build(book, i, 0); markNav(); }
    shelf.goTo(i, true);
    void reader.open(book, i, p);
  }

  document.querySelector('.tools')!.addEventListener('click', (e) => {
    const act = (e.target as HTMLElement).closest<HTMLElement>('[data-act]')?.dataset.act;
    if (act === 'search' || act === 'marks' || act === 'menu') panel.show(act);
  });

  addEventListener('keydown', (e) => {
    if (panel.key(e) || reader.key(e)) { e.preventDefault(); return; }
    if (covered() || (e.target as HTMLElement).closest('input, textarea')) return;
    if (e.key === 'ArrowLeft') { shelf.step(-1); e.preventDefault(); }
    else if (e.key === 'ArrowRight') { shelf.step(1); e.preventDefault(); }
    else if (e.key === 'Enter' && !(e.target as HTMLElement).closest('button, a')) { if (shelf.settled) void reader.open(book, shelf.active); }
    else if (e.key === '/') { panel.show('search'); e.preventDefault(); }
  });
  fine.addEventListener('change', sync);
  onStyleChange(() => shelf.restyle());
  onSave(() => { if (!reader.isOpen) shelf.refreshCaption(); });

  // open where the address points, or where you left off
  const h = new URLSearchParams(location.hash.slice(1));
  const hb = byId(h.get('b') ?? '');
  if (hb) book = hb;
  const hi = hb ? hb.chapters.findIndex((c) => c.id === h.get('c')) : -1;
  shelf.build(book, hi >= 0 ? hi : startAt(book), 1);
  markNav();
  sync();
  if (hb && hi >= 0) setTimeout(() => { shelf.goTo(hi, true); void reader.open(book, hi, h.has('p') ? +h.get('p')! : undefined); }, reduceMotion() ? 0 : 900);
}
const reduceMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

if ('serviceWorker' in navigator && import.meta.env.PROD) navigator.serviceWorker.register('sw.js').catch(() => {});
void start();
