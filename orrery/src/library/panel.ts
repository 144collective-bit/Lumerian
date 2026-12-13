// One side panel for search across the books, your marks (bookmarks, highlights, notes), and the menu.
import { type Index, type SearchIndex, loadSearch, esc, fold, termRe, hitRanges, byAuthor, volNo } from './data';
import { state, removeMark, removeHighlight, place } from './store';
import { parseRef, whereLabel } from './refs';

type Mode = 'search' | 'marks' | 'menu';
export interface PanelHooks {
  index: Index;
  current(): string;
  setBook(id: string): void;
  go(book: string, chapter: string, para?: number): void;
  changed(open: boolean): void;
}

/** lower case, with curly quotes made straight, so ' and ’ match */
const reduce = matchMedia('(prefers-reduced-motion: reduce)');

export class Panel {
  el = document.querySelector<HTMLElement>('.panel')!;
  private inner = this.el.querySelector<HTMLElement>('.panel-in')!;
  private title = this.el.querySelector<HTMLElement>('.ptitle')!;
  private body = this.el.querySelector<HTMLElement>('.pbody')!;
  mode: Mode | null = null;
  private query = '';
  private only = 'all';
  private lower: string[] | null = null;
  private search: SearchIndex | null = null;
  /** What had focus when the panel opened, to give it back on closing. */
  private opener: HTMLElement | null = null;
  private timer = 0;

  constructor(private hooks: PanelHooks, private account: HTMLElement) {
    this.el.addEventListener('click', (e) => {
      const t = e.target as HTMLElement;
      if (t === this.el) return this.hide();
      const a = t.closest<HTMLElement>('[data-act], [data-go], [data-book], [data-only], [data-rm]');
      if (!a) return;
      if (a.dataset.act === 'pclose') return this.hide();
      if (a.dataset.act === 'search' || a.dataset.act === 'marks') return this.show(a.dataset.act);
      if (a.dataset.book) { this.hooks.setBook(a.dataset.book); return this.hide(); }
      if (a.dataset.only) { this.only = a.dataset.only; this.renderSearch(); return; }
      if (a.dataset.rm) { const [kind, id] = a.dataset.rm.split(':'); if (kind === 'm') removeMark(id); else removeHighlight(id); this.renderMarks(); e.stopPropagation(); return; }
      if (a.dataset.go) { const [b, c, p] = a.dataset.go.split('|'); this.hide(false); this.hooks.go(b, c, p ? +p : undefined); }
    });
    this.el.addEventListener('input', (e) => {
      const t = e.target as HTMLInputElement; if (t.type !== 'search') return;
      if (t.closest('.mfind')) return this.filterMenu(t.value);
      this.query = t.value;
      clearTimeout(this.timer); this.timer = window.setTimeout(() => this.renderResults(), 140);
    });
  }

  show(mode: Mode) {
    const was = this.mode;
    this.mode = mode;
    this.title.textContent = mode === 'search' ? 'Search the library' : mode === 'marks' ? 'Your marks' : 'Library';
    if (mode === 'search') this.renderSearch();
    else if (mode === 'marks') this.renderMarks();
    else this.renderMenu();
    if (!was) {
      const at = document.activeElement as HTMLElement | null;
      this.opener = at && at !== document.body && !this.el.contains(at) ? at : null;
      this.el.hidden = false;
      this.inner.animate([{ clipPath: 'inset(0 0 0 100%)' }, { clipPath: 'inset(0 0 0 0)' }], { duration: reduce.matches ? 1 : 650, easing: 'cubic-bezier(.76,0,.18,1)', fill: 'both' });
      this.hooks.changed(true);
    }
    // the menu's filter waits to be tapped, so a phone's keyboard does not cover the list on opening
    if (mode !== 'menu') (this.body.querySelector('input[type=search]') as HTMLInputElement | null)?.focus();
    this.body.scrollTop = 0;
  }
  /** Close the panel; focus goes back to what opened it, unless `restore` is false (a result is about to open). */
  hide(restore = true) {
    if (!this.mode) return;
    this.mode = null;
    // focus must not stay in a hidden panel, where a keyboard or screen reader would be lost
    if (this.el.contains(document.activeElement)) {
      const back = restore && this.opener?.isConnected && this.opener.offsetParent !== null ? this.opener : null;
      if (back) back.focus(); else (document.activeElement as HTMLElement).blur();
    }
    this.opener = null;
    const a = this.inner.animate([{ clipPath: 'inset(0 0 0 0)' }, { clipPath: 'inset(0 0 0 100%)' }], { duration: reduce.matches ? 1 : 450, easing: 'cubic-bezier(.76,0,.18,1)', fill: 'both' });
    a.finished.then(() => { if (!this.mode) { this.el.hidden = true; if (this.account.parentElement) this.account.remove(); } }, () => {});
    this.hooks.changed(false);
  }

  // ---- search ----
  private renderSearch() {
    const books = this.hooks.index.books;
    this.body.innerHTML = `<input type="search" placeholder="Search Hall, Bullinger and Blavatsky…" value="${esc(this.query)}" aria-label="Search" autocomplete="off" spellcheck="false">
      <div class="chips" role="group" aria-label="Which books">${[['all', 'All books'], ...books.map((b) => [b.id, b.short])].map(([id, n]) => `<button class="box lbl" data-only="${id}" aria-pressed="${this.only === id}">${esc(n)}</button>`).join('')}</div>
      <div class="results"></div>`;
    void this.renderResults();
  }
  private async renderResults() {
    const out = this.body.querySelector<HTMLElement>('.results'); if (!out) return;
    const q = fold(this.query.trim());
    // a reference ("john 3:16", "ps 23") goes straight there, above whatever the words find
    const ref = parseRef(this.hooks.index.books, this.query);
    const goto = ref ? `<button class="res goto" data-go="${ref.book.id}|${ref.book.chapters[ref.i].id}|${ref.block}"><div class="rh"><span class="lbl">Go to ${esc(ref.label)}</span><span class="lbl">→</span></div><div class="rt">${esc(ref.book.title)}${ref.book.volume ? ', ' + esc(ref.book.volume.split(' · ')[1] ?? ref.book.volume) : ''}</div></button>` : '';
    if (q.length < 2) { out.innerHTML = `<p class="pnote">Words or a “quoted phrase”. Try <i>Hermes</i>, <i>philosopher’s stone</i> or <i>“astral light”</i>.</p>`; return; }
    if (!this.search) {
      out.innerHTML = goto + '<p class="pnote">Opening the index of every page…</p>';
      try { this.search = await loadSearch(); this.lower = this.search.p.map((p) => fold(p[2])); }
      catch { out.innerHTML = '<p class="pnote">The search index could not be loaded. Check the connection and try again.</p>'; return; }
      if (fold(this.query.trim()) !== q) return;
    }
    const terms = [...q.matchAll(/"([^"]+)"|(\S+)/g)].map((m) => (m[1] ?? m[2]).trim()).filter((t) => t.length > 1);
    if (!terms.length) { out.innerHTML = ''; return; }
    const S = this.search!, L = this.lower!, hits: number[] = [];
    const each = terms.map((t) => termRe([t]));
    let total = 0;
    for (let k = 0; k < L.length; k++) {
      if (this.only !== 'all' && S.c[S.p[k][0]][0] !== this.only) continue;
      if (terms.every((t, i) => L[k].includes(t) && each[i].test(L[k]))) { total++; if (hits.length < 150) hits.push(k); }
    }
    const books = new Map(this.hooks.index.books.map((b) => [b.id, b]));
    let html = goto + `<p class="pnote">${total ? `${total.toLocaleString()} passage${total === 1 ? '' : 's'}${total > hits.length ? `, the first ${hits.length} shown` : ''}.` : ref ? 'No other passages with those words.' : 'Nothing found. Try fewer or shorter words.'}</p>`;
    let lastBook = '';
    for (const k of hits) {
      const [ci, bi, text] = S.p[k], [bid, cid] = S.c[ci];
      const book = books.get(bid)!, ch = book.chapters.find((c) => c.id === cid);
      if (bid !== lastBook) { html += `<h3 class="group-h">${esc(book.title)}${book.volume ? ' · ' + esc(book.volume.split(' · ')[0]) : ''}</h3>`; lastBook = bid; }
      const ranges = hitRanges(L[k], terms), at = ranges[0]?.[0] ?? 0;
      let from = Math.max(0, at - 90), to = Math.min(text.length, at + 200);
      if (from > 0) { const sp = text.indexOf(' ', from); if (sp > 0 && sp < at) from = sp + 1; }
      if (to < text.length) { const sp = text.lastIndexOf(' ', to); if (sp > at) to = sp; }
      // mark the matches by their places in the folded text, which line up with the original's
      let snip = '', i = from;
      for (const [a, z] of ranges) { if (z <= from || a >= to || a < i) continue; snip += esc(text.slice(i, a)) + `<mark>${esc(text.slice(a, Math.min(z, to)))}</mark>`; i = Math.min(z, to); }
      snip = (from > 0 ? '…' : '') + snip + esc(text.slice(i, to)) + (to < text.length ? '…' : '');
      html += `<button class="res" data-go="${bid}|${cid}|${bi}"><div class="rh"><span class="lbl">${esc(ch ? whereLabel(ch, bi) : cid)}</span><span class="lbl">${ch?.sub ? esc(ch.sub) : ''}</span></div><div class="rt">${snip}</div></button>`;
    }
    out.innerHTML = html;
  }

  // ---- marks ----
  private renderMarks() {
    const books = this.hooks.index.books;
    const find = (b: string, c: string) => { const book = books.find((x) => x.id === b); return { book, ch: book?.chapters.find((x) => x.id === c) }; };
    let html = '';
    const last = state.last && find(state.last.b, state.last.c);
    if (last?.ch && state.last) {
      const pl = place(state.last.b, state.last.c);
      html += `<h3 class="group-h">Continue reading</h3><button class="res" data-go="${state.last.b}|${state.last.c}|"><div class="rh"><span class="lbl">${esc(pl ? whereLabel(last.ch, pl.p) : last.ch.title)}</span><span class="lbl">${pl ? Math.round(pl.f * 100) + '%' : ''}</span></div><div class="rt">${esc(last.book!.title)}${last.book!.volume ? ', ' + esc(last.book!.volume) : ''}</div></button>`;
    }
    const marks = state.marks.filter((m) => find(m.b, m.c).ch), hl = state.hl.filter((h) => find(h.b, h.c).ch);
    html += `<h3 class="group-h">Bookmarks</h3>`;
    html += marks.length ? marks.map((m) => { const { book, ch } = find(m.b, m.c); return `<button class="res" data-go="${m.b}|${m.c}|${m.p}"><div class="rh"><span class="lbl">${esc(whereLabel(ch!, m.p))} · ${esc(book!.short)}</span><span class="lbl" data-rm="m:${m.id}" role="button" tabindex="0">Remove</span></div><div class="rt">${esc(m.x.slice(0, 180))}${m.x.length > 180 ? '…' : ''}</div></button>`; }).join('')
      : '<p class="pnote">None yet. While reading, the Bookmark button keeps your place at the top of the screen.</p>';
    html += `<h3 class="group-h">Highlights and notes</h3>`;
    html += hl.length ? hl.map((h) => { const { book, ch } = find(h.b, h.c); return `<button class="res" data-go="${h.b}|${h.c}|${h.p}"><div class="rh"><span class="lbl">${esc(whereLabel(ch!, h.p))} · ${esc(book!.short)}</span><span class="lbl" data-rm="h:${h.id}" role="button" tabindex="0">Remove</span></div><div class="rt">“${esc(h.x.slice(0, 260))}${h.x.length > 260 ? '…' : ''}”</div>${h.note ? `<div class="rn">${esc(h.note)}</div>` : ''}</button>`; }).join('')
      : '<p class="pnote">None yet. Select any passage while reading to highlight it or add a note.</p>';
    this.body.innerHTML = html;
  }

  // ---- menu ----
  private renderMenu() {
    const cur = this.hooks.current();
    this.body.innerHTML = `<label class="aufind mfind"><svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="7" cy="7" r="4.5"/><path d="M10.5 10.5L14 14"/></svg><input type="search" placeholder="Find an author or title" aria-label="Find an author or title" autocomplete="off" spellcheck="false" enterkeyhint="go"></label>
    <div class="menu-list">
      <p class="aunone" hidden>Nothing by that name.</p>
      ${byAuthor(this.hooks.index.books).map((g, k) => `<h3 class="group-h" data-mg="${k}">${esc(g.author)}</h3>` + g.books.map((b) => `<button class="lbl" data-book="${b.id}" ${b.id === cur ? 'aria-current="true"' : ''}><span>${esc(b.title)}${b.volume ? ' · ' + esc(volNo(b.volume)) : ''}</span><small>${b.year}</small></button>`).join('')).join('')}
      <h3 class="group-h">Library</h3>
      <button class="lbl" data-act="search"><span>Search</span><small>Every page of every book</small></button>
      <button class="lbl" data-act="marks"><span>Your marks</span><small>Bookmarks, highlights and notes</small></button>
      <a class="lbl" href="./"><span>Lumerian</span><small>Back to the sky</small></a>
    </div>
    <div class="acct-host"><div class="acct"><h3 class="lbl">Account</h3></div></div>
    <p class="pnote">The texts are in the public domain: the King James Bible (1611), Blavatsky (1877), Bullinger (1893) and Hall (1928), from the Lumerian vault. Your place, bookmarks, highlights and notes stay on this device, and follow you to others when you sign in.</p>`;
    this.body.querySelector('.acct')!.appendChild(this.account);
    this.body.querySelector<HTMLInputElement>('.mfind input')!.addEventListener('keydown', (e) => {
      const t = e.target as HTMLInputElement;
      // Enter turns the shelf to the first book left (and must not go on to press the menu button, which gets the focus back); Escape clears the box before it closes the menu
      if (e.key === 'Enter') { const first = this.body.querySelector<HTMLElement>('[data-book]:not([hidden])'); e.preventDefault(); if (first && t.value.trim()) { this.hooks.setBook(first.dataset.book!); this.hide(); } }
      else if (e.key === 'Escape' && t.value) { t.value = ''; this.filterMenu(''); e.stopPropagation(); }
    });
  }
  /** Narrow the menu to the authors and titles that match; an author who matches keeps all their books. */
  private filterMenu(text: string) {
    const terms = fold(text).split(/\s+/).filter(Boolean);
    const has = (t: string) => { const f = fold(t); return terms.every((w) => f.includes(w)); };
    let shown = 0;
    byAuthor(this.hooks.index.books).forEach((g, k) => {
      const whole = !terms.length || has(g.author);
      let any = false;
      for (const b of g.books) {
        const ok = whole || has(`${g.author} ${b.title} ${b.volume ?? ''}`);
        this.body.querySelector<HTMLElement>(`[data-book="${b.id}"]`)!.hidden = !ok;
        any ||= ok;
      }
      this.body.querySelector<HTMLElement>(`[data-mg="${k}"]`)!.hidden = !any;
      if (any) shown++;
    });
    this.body.querySelector<HTMLElement>('.menu-list .aunone')!.hidden = shown > 0;
    this.body.scrollTop = 0;
  }

  /** Keys while the panel is open. Returns true if it used the key. */
  key(e: KeyboardEvent): boolean {
    if (!this.mode) return false;
    if (e.key === 'Escape') { this.hide(); return true; }
    return false;
  }
}
