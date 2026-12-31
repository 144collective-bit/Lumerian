// The reader: a sheet of paper grows out of the open cover to fill the screen and shows the book's
// contents; a chapter picked there opens in the same sheet, its plate inking in beside the text, and the
// text remembers where you stopped. Bookmarks, highlights and notes live here too.
import { type Book, type ChapterText, loadChapter, url, esc, ROMAN } from './data';
import { reached, readFor, FINISHED } from '../reading';
import { state, save, onLeave, addTime, setPlace, place, addMark, addHighlight, removeHighlight, noteHighlight, removeMark, type Highlight } from './store';
import { toast } from '../modal';
import { boundBook } from './covers';
import { refOf, refLabel, whereLabel } from './refs';

const reduce = matchMedia('(prefers-reduced-motion: reduce)');
/** in place of a plate: the bound book itself, drawn (see covers.ts) */
const BOOK = '@book';
const SHEET = 'cubic-bezier(.76,0,.18,1)', EASE = 'cubic-bezier(.2,.8,.2,1)';
// ink blots that bleed the plate in: centre x, centre y (in a 600 × 800 box) and delay in ms
const BLOTS: [number, number, number][] = [[190, 293, 0], [430, 533, 120], [316, 107, 220], [114, 676, 300], [506, 222, 360], [329, 764, 420], [291, 418, 180]];

/** a chapter's reading time at 230 words a minute */
const mins = (w: number) => { const m = Math.max(1, Math.round(w / 230)); return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}`; };

/** how often time read is counted */
const TICK = 15_000;

export interface ReaderHooks {
  /** the open cover on the shelf, to grow out of and shrink back into */
  coverRect(): DOMRect | null;
  /** i is the chapter, or -1 for the book's contents */
  opened(book: Book, i: number): void;
  closed(): void;
}

export class Reader {
  el = document.querySelector<HTMLElement>('.detail')!;
  private text = this.el.querySelector<HTMLElement>('.text')!;
  private pimg = this.el.querySelector<SVGImageElement>('.pimg')!;
  private pbook = this.el.querySelector<SVGGElement>('.pbook')!;
  private blots = this.el.querySelector<SVGGElement>('#inkmask g')!;
  private pct = this.el.querySelector<HTMLElement>('.pct')!;
  private tip = document.querySelector<HTMLElement>('.tip')!;
  private pop = document.querySelector<HTMLElement>('.pop')!;
  book: Book | null = null;
  /** the open chapter, or -1 while the contents show */
  i = -1;
  private shown = '';
  private hoverTimer = 0;
  isOpen = false;
  /** when time read was last counted, and when the page was last touched */
  private counted = Date.now(); private touched = Date.now();
  private body: ChapterText | null = null;
  private inkStart = 0; private inkRaf = 0;
  private scrollRaf = 0;
  private token = 0;
  private atCh = 0; private linkTimer = 0; private settleAt = 0;

  constructor(private hooks: ReaderHooks) {
    this.blots.innerHTML = BLOTS.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="0"/>`).join('');
    this.prefs();
    this.el.addEventListener('click', (e) => this.onClick(e));
    this.el.addEventListener('scroll', () => { if (!this.scrollRaf) this.scrollRaf = requestAnimationFrame(() => { this.scrollRaf = 0; this.track(); }); }, { passive: true });
    document.addEventListener('selectionchange', () => this.selection());
    // time read: counted while a chapter is open and on show, and someone is there (see readFor)
    for (const k of ['scroll', 'pointerdown', 'pointermove', 'keydown', 'wheel', 'touchmove']) this.el.addEventListener(k, () => { this.touched = Date.now(); }, { passive: true });
    window.setInterval(() => this.count(), TICK);
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.count(true); else this.touched = this.counted = Date.now(); });
    onLeave(() => this.count(true));
    this.tip.addEventListener('pointerdown', (e) => e.preventDefault()); // keep the selection while the toolbar is pressed
    this.tip.addEventListener('click', (e) => this.onTip(e));
    this.pop.addEventListener('click', (e) => this.onPop(e));
    // pointing at a chapter in the contents inks its plate into the picture beside them
    this.text.addEventListener('pointerover', (e) => {
      if (this.i >= 0 || e.pointerType !== 'mouse') return;
      const row = (e.target as HTMLElement).closest<HTMLElement>('[data-ch]');
      const c = row ? this.book!.chapters[+row.dataset.ch!] : null;
      clearTimeout(this.hoverTimer);
      this.hoverTimer = window.setTimeout(() => { if (this.i < 0 && this.isOpen) this.ink(c?.plate ?? BOOK, 0); }, c ? 160 : 500);
    });
    document.addEventListener('pointerdown', (e) => { if (!this.pop.hidden && !this.pop.contains(e.target as Node) && !(e.target as HTMLElement).closest('mark, sup')) this.pop.hidden = true; });
  }

  private prefs() {
    this.el.style.setProperty('--fs', `${state.prefs.size}px`);
    this.el.classList.toggle('night', state.prefs.night);
    const lh = [1.45, 1.62, 1.85][state.prefs.lh] ?? 1.62;
    this.el.style.setProperty('--lh', String(lh));
    const sp = this.el.querySelector<HTMLElement>('[data-act=spacing]'); if (sp) sp.setAttribute('aria-label', `Line spacing: ${['snug', 'normal', 'airy'][state.prefs.lh] ?? 'normal'}. Tap to change`);
    const n = this.el.querySelector<HTMLElement>('[data-act=night]'); if (n) n.textContent = state.prefs.night ? 'Paper' : 'Night';
  }

  /** Open a book at its contents, or at chapter i; para jumps to a paragraph. */
  async open(book: Book, i = -1, para?: number) {
    const first = !this.isOpen, from = this.i;
    this.track(); this.count(); this.touched = Date.now();
    this.isOpen = true;
    this.book = book; this.i = i;
    this.tip.hidden = this.pop.hidden = true;
    this.el.hidden = false;
    this.el.classList.toggle('toc-mode', i < 0);
    this.hooks.opened(book, i);
    this.fillMeta();
    const c = i >= 0 ? book.chapters[i] : null;
    this.ink(c?.plate ?? BOOK, first ? 520 : 60);
    const lines = [...this.el.querySelectorAll<HTMLElement>('.dmeta .mask > *')];
    if (first) {
      const r = this.hooks.coverRect();
      const from = r ? `inset(${r.top}px ${innerWidth - r.right}px ${innerHeight - r.bottom}px ${r.left}px round 3px)` : 'inset(50% 50% 50% 50% round 3px)';
      this.el.getAnimations().forEach((a) => a.cancel());
      this.el.animate([{ clipPath: from }, { clipPath: 'inset(0 0 0 0 round 0px)' }], { duration: reduce.matches ? 1 : 1050, easing: SHEET, fill: 'both' });
      this.el.focus({ preventScroll: true });
    }
    lines.forEach((l, k) => l.animate([{ transform: 'translateY(110%)' }, { transform: 'none' }], { duration: reduce.matches ? 1 : 900, delay: reduce.matches ? 0 : (first ? 620 : 120) + k * 75, easing: EASE, fill: 'both' }));
    if (i < 0) this.contents(from, first ? 700 : 200);
    else await this.loadText(para, first ? 700 : 200);
  }

  /** The chapter you were in most recently in this book. */
  private lastIn(b: Book): number {
    let best = -1, t = 0;
    b.chapters.forEach((c, k) => { const pl = place(b.id, c.id); if (pl && pl.t > t) { t = pl.t; best = k; } });
    return best;
  }

  private fillMeta() {
    const b = this.book!, c = this.i >= 0 ? b.chapters[this.i] : null;
    const q = (s: string) => this.el.querySelector<HTMLElement>(s)!;
    const btns = q('.dbtns > div');
    // a book of the Bible lists its chapters, to jump to one
    const chs = q('.dchs'); chs.hidden = !c || (c.chs ?? 0) < 2;
    chs.innerHTML = chs.hidden ? '' : Array.from({ length: c!.chs! }, (_, k) => `<button data-act="jump" data-n="${k}" aria-label="${c!.title === 'Psalms' ? 'Psalm' : 'Chapter'} ${k + 1}">${k + 1}</button>`).join('');
    if (!c) {
      const cs = b.chapters, words = cs.reduce((t, x) => t + x.words, 0);
      const last = this.lastIn(b);
      q('.dsub').textContent = `${b.author}${b.volume ? ' · ' + b.volume : ''}`;
      q('.dtitle').textContent = b.title;
      q('.dinfo').textContent = `${cs.length} ${b.parts ?? 'chapters'} · ${Math.round(words / 1000)}k words · about ${Math.max(1, Math.round(words / 230 / 60))} hours`;
      q('.dcredit').textContent = `First published in ${b.year}.`;
      btns.innerHTML = last >= 0
        ? `<button class="box lbl" data-act="go" data-i="${last}">Continue: ${esc(clip(cs[last].title, 34))} →</button>`
        : `<button class="box lbl" data-act="go" data-i="0">Begin reading →</button>`;
      document.title = `${b.title}${b.volume ? ' · ' + b.volume.split(' · ')[0] : ''} · Lumerian Library`;
      this.pct.textContent = '';
      return;
    }
    q('.dsub').textContent = c.full && c.full !== c.title ? c.full : `${c.sub ? c.sub + ' / ' : ''}${b.title}${b.volume ? ' · ' + b.volume : ''}`;
    q('.dtitle').textContent = c.title;
    q('.dinfo').textContent = `${c.at == null ? `${c.chs} ${c.chs === 1 ? 'chapter' : 'chapters'}` : `pp. ${c.at}${c.to! > c.at ? '–' + c.to : ''}`} · ${c.words.toLocaleString()} words · ${Math.max(1, Math.round(c.words / 230))} min`;
    q('.dcredit').textContent = b.parts === 'books' ? `From ${b.title}, ${b.author} (${b.year}).` : `From ${b.title}, by ${b.author} (${b.year}).`;
    btns.innerHTML = '<button class="box lbl" data-act="contents">☰ Contents</button><button class="box lbl" data-act="prevch" aria-label="Previous chapter">← Previous</button><button class="box lbl" data-act="nextch" aria-label="Next chapter">Next →</button>';
    document.title = `${c.title} · Lumerian Library`;
  }

  /** The whole book at a glance, once it is begun: a piece for each chapter, filled as far as it is read. */
  private whole(b: Book) {
    const at = b.chapters.map((c) => reached(place(b.id, c.id))), done = at.filter((f) => f > FINISHED).length, begun = b.chapters.filter((c) => place(b.id, c.id)).length - done;
    if (!done && !begun) return '';
    const all = Math.max(1, Math.round((at.reduce((t, f) => t + f, 0) / at.length) * 100)), left = at.length - done - begun;
    return `<div class="toc-prog"><div aria-hidden="true">${at.map((f) => `<i style="--f:${f > FINISHED ? 100 : Math.round(f * 100)}%"></i>`).join('')}</div><p><span><b>${all}%</b> of the book</span>${done ? `<span><b>${done}</b> finished</span>` : ''}${begun ? `<span><b>${begun}</b> begun</span>` : ''}${left ? `<span><b>${left}</b> to go</span>` : ''}</p></div>`;
  }

  /** The book's table of contents: numeral, title, first page, and how far you have read. */
  private contents(from: number, delay: number) {
    const b = this.book!, last = this.lastIn(b);
    ++this.token; this.body = null;
    let prev = '';
    const rows = b.chapters.map((c, k) => {
      const pl = place(b.id, c.id);
      // a chapter's plates come after it under the same numeral; show that numeral once
      const num = c.no ?? c.glyph ?? ROMAN(c.sub), repeat = !!num && num === prev; prev = num;
      const st = !pl ? '' : reached(pl) > FINISHED ? '<span class="st done" aria-label="read">✓</span>' : `<span class="st part" style="--f:${Math.max(1, Math.round(reached(pl) * 100))}%">${Math.max(1, Math.round(reached(pl) * 100))}%</span>`;
      const n = repeat ? '' : num;
      const kind = c.sub && !ROMAN(c.sub) ? `<small>${esc(c.sub)}</small>` : '';
      return `<li><button class="row${k === last ? ' cur' : ''}${n ? '' : ' plain'}" data-ch="${k}"><span class="n${c.glyph ? ' glyph' : ''}">${n || (repeat ? '' : '❦')}</span><span class="tt">${kind}${esc(c.title)}</span><span class="mn">${mins(c.words)}</span><span class="pp">${c.at ?? (c.chs ? `${c.chs} ch.` : '')}</span>${st || '<span class="st"></span>'}${pl && reached(pl) <= FINISHED ? `<i class="bar" style="--f:${reached(pl).toFixed(3)}"></i>` : ''}</button></li>`;
    }).join('');
    this.text.innerHTML = `${this.whole(b)}<div class="toc-head"><span class="lbl">Contents</span><span class="lbl">${b.chapters.length} ${b.parts ?? 'chapters'}</span></div><ol class="toc">${rows}</ol>`;
    const back = from >= 0 ? this.text.querySelector<HTMLElement>(`[data-ch="${from}"]`) : null;
    this.el.scrollTop = back ? Math.max(0, back.getBoundingClientRect().top + this.el.scrollTop - innerHeight * 0.4) : 0;
    if (back) back.classList.add('was');
    this.text.animate([{ clipPath: 'inset(0 0 100% 0)', transform: 'translateY(24px)' }, { clipPath: 'inset(0 0 0 0)', transform: 'none' }], { duration: reduce.matches ? 1 : 900, delay: reduce.matches ? 0 : delay, easing: EASE, fill: 'backwards' });
  }

  /** The plate bleeds in like ink: seven blots grow behind a turbulent edge. */
  private ink(src: string | null, delay: number) {
    const key = src === BOOK ? `${BOOK}:${this.i < 0}:${this.book!.id}:${document.documentElement.dataset.theme}` : src ?? '';
    if (key === this.shown) return;
    this.shown = key;
    const poster = this.pimg.ownerSVGElement!;
    poster.classList.toggle('bound', src === BOOK);
    this.pbook.innerHTML = '';
    // beside a chapter it is the drawn book; beside the contents, a picture of the shelf's own 3D one, if that can be had
    if (src === BOOK && this.i >= 0) this.pbook.innerHTML = boundBook(this.book!, 40, 24, 520, 740);
    else if (src === BOOK) {
      const b = this.book!, im = document.createElementNS('http://www.w3.org/2000/svg', 'image');
      for (const [k, v] of Object.entries({ x: 0, y: 0, width: 600, height: 800, href: `library/bindings/${b.id}.webp` })) im.setAttribute(k, String(v));
      im.addEventListener('error', () => { if (im.isConnected) this.pbook.innerHTML = boundBook(b, 40, 24, 520, 740); });
      this.pbook.append(im);
    }
    if (src && src !== BOOK) this.pimg.setAttribute('href', url(src)); else this.pimg.removeAttribute('href');
    const circles = [...this.blots.children] as SVGCircleElement[];
    circles.forEach((ci) => ci.setAttribute('r', '0'));
    cancelAnimationFrame(this.inkRaf);
    this.inkStart = performance.now() + (reduce.matches ? -5000 : delay);
    const tick = (now: number) => {
      let done = true;
      circles.forEach((ci, k) => {
        const t = Math.min(1, Math.max(0, (now - this.inkStart - BLOTS[k][2]) / 1250));
        if (t < 1) done = false;
        ci.setAttribute('r', (800 * (1 - (1 - t) ** 3)).toFixed(1));
      });
      if (!done) this.inkRaf = requestAnimationFrame(tick);
    };
    this.inkRaf = requestAnimationFrame(tick);
  }

  private async loadText(para: number | undefined, delay: number) {
    const b = this.book!, c = b.chapters[this.i], token = ++this.token;
    this.text.innerHTML = '<p class="loading">Opening the chapter…</p>';
    let body: ChapterText;
    try { body = await loadChapter(b.id, c.id); }
    catch { if (token === this.token) this.text.innerHTML = '<p class="loading">This chapter could not be loaded. Check the connection and try again.</p>'; return; }
    if (token !== this.token) return;
    this.body = body; this.atCh = 0;
    this.text.innerHTML = this.render(body);
    this.paintAll();
    // go back to the place you stopped, or to the paragraph asked for
    const pl = place(b.id, c.id);
    const target = para ?? (pl && pl.f < 0.97 && pl.p > 0 ? pl.p : undefined);
    if (target !== undefined) {
      const p = this.text.querySelector<HTMLElement>(`[data-i="${target}"]`);
      if (p) { this.el.scrollTop = p.getBoundingClientRect().top + this.el.scrollTop - 110; if (para !== undefined) { p.classList.remove('flash'); void p.offsetWidth; p.classList.add('flash'); } }
    } else this.el.scrollTop = 0;
    // the address names the verse opened at; while the text slides in, its place on screen is not yet a true reading
    this.settleAt = performance.now() + (reduce.matches ? 0 : delay + 1000);
    const at = target !== undefined ? refOf(c, target) : null;
    if (at) history.replaceState(null, '', `#b=${b.id}&c=${c.id}&v=${at.ch}${at.v ? ':' + at.v : ''}`);
    this.text.animate([{ clipPath: 'inset(0 0 100% 0)', transform: 'translateY(24px)' }, { clipPath: 'inset(0 0 0 0)', transform: 'none' }], { duration: reduce.matches ? 1 : 900, delay: reduce.matches ? 0 : delay, easing: EASE, fill: 'backwards' });
    this.track(false);
  }

  private render(body: ChapterText): string {
    const out: string[] = [];
    body.blocks.forEach((b, i) => {
      if (b.t === 'img') { out.push(`<figure data-i="${i}"><img src="${url(b.src)}" alt="" loading="lazy" decoding="async"></figure>`); return; }
      const pg = b.pg ? ` data-pg="${b.pg}"` : '';
      if (b.t === 'h') out.push(`<h2 data-i="${i}"${pg}>${b.x}</h2>`);
      else out.push(`<p data-i="${i}"${pg}${b.v ? ` class="verse" data-v="${b.v}"` : b.t === 'c' ? ' class="cap"' : b.t === 'q' ? ' class="quote"' : ''}>${b.x}</p>`);
    });
    if (body.notes.length) out.push(`<section class="notes"><h3>Notes</h3>${body.notes.map((n) => `<p id="fn-${esc(n.n)}"><b>${esc(n.n)}</b>${n.x}</p>`).join('')}</section>`);
    const c = this.book!.chapters, i = this.i;
    out.push(`<div class="end"><button class="box lbl" data-act="prevch">← ${i > 0 ? esc(c[i - 1].title) : 'Contents'}</button><button class="box lbl" data-act="contents">☰ Contents</button><button class="box lbl" data-act="nextch">${i < c.length - 1 ? esc(c[i + 1].title) : 'Contents'} →</button></div>`);
    return out.join('');
  }

  /** Add the time since the last count to today's reading. `leaving` counts up to the moment the page is hidden. */
  private count(leaving = false) {
    const now = Date.now(), reading = this.isOpen && this.i >= 0 && !!this.body && (leaving || !document.hidden);
    const secs = reading ? readFor(now, this.counted, this.touched, TICK) : 0;
    this.counted = now;
    if (secs >= 1) addTime(secs);
  }

  /** Remember the place: the first paragraph at the top of the screen, and how far through. */
  private track(store = true) {
    if (!this.isOpen || !this.body || !this.book || this.i < 0) return;
    const max = this.el.scrollHeight - this.el.clientHeight;
    const f = max > 0 ? Math.min(1, this.el.scrollTop / max) : 1;
    const c = this.book.chapters[this.i], p = this.topPara(), ref = refOf(c, p);
    // in the Bible the bar names the chapter on the page, its number is lit in the list beside the text, and the
    // address follows the verse at the top, so the link reopens it
    this.pct.textContent = `${ref ? refLabel(c, { ch: ref.ch, v: 0 }) + ' · ' : ''}${Math.round(f * 100)}%`;
    if (ref && ref.ch !== this.atCh) {
      this.atCh = ref.ch;
      this.el.querySelectorAll<HTMLElement>('.dchs button').forEach((b, k) => { if (k === ref.ch - 1) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
      // keep the lit number in view within the list, without moving the page (the list sits above the text on a phone)
      const list = this.el.querySelector<HTMLElement>('.dchs')!, cur = list.children[ref.ch - 1] as HTMLElement | undefined;
      if (cur && (cur.offsetTop < list.scrollTop || cur.offsetTop + cur.offsetHeight > list.scrollTop + list.clientHeight)) list.scrollTop = cur.offsetTop - list.clientHeight / 2;
    }
    const bar = this.el.querySelector<HTMLElement>('.dprog');
    if (bar) { (bar.firstElementChild as HTMLElement).style.width = `${(f * 100).toFixed(1)}%`; bar.setAttribute('aria-valuenow', String(Math.round(f * 100))); }
    if (!store) return;
    setPlace(this.book.id, c.id, p, f);
    if (ref && performance.now() > this.settleAt) {
      clearTimeout(this.linkTimer);
      const b = this.book, i = this.i;
      this.linkTimer = window.setTimeout(() => { if (this.isOpen && this.book === b && this.i === i) history.replaceState(null, '', `#b=${b.id}&c=${c.id}&v=${ref.ch}${ref.v ? ':' + ref.v : ''}`); }, 400);
    }
  }
  private topPara(): number {
    const els = this.text.querySelectorAll<HTMLElement>('[data-i]');
    for (const el of els) if (el.getBoundingClientRect().bottom > 106) return +el.dataset.i!;   // a paragraph opened at is set 110 down, so the one before it has just left
    return 0;
  }

  close() {
    if (!this.isOpen) return;
    this.count();
    this.isOpen = false;
    this.tip.hidden = this.pop.hidden = true;
    this.track();
    save(true);
    this.hooks.closed();
    document.title = 'Lumerian Library';
    const r = this.hooks.coverRect();
    const to = r ? `inset(${r.top}px ${innerWidth - r.right}px ${innerHeight - r.bottom}px ${r.left}px round 3px)` : 'inset(50% 50% 50% 50% round 3px)';
    this.el.getAnimations().forEach((a) => a.cancel());
    const a = this.el.animate([{ clipPath: 'inset(0 0 0 0 round 0px)' }, { clipPath: to }], { duration: reduce.matches ? 1 : 850, easing: SHEET, fill: 'both' });
    a.finished.then(() => { if (!this.isOpen) { this.el.hidden = true; this.el.getAnimations().forEach((x) => x.cancel()); cancelAnimationFrame(this.inkRaf); this.shown = ''; } }, () => {});
  }

  /** The next or previous chapter; past either end, back to the contents. */
  private chapterStep(d: number) {
    const j = this.i + d;
    void this.open(this.book!, j >= 0 && j < this.book!.chapters.length ? j : -1);
  }

  private onClick(e: MouseEvent) {
    const t = e.target as HTMLElement;
    const act = t.closest<HTMLElement>('[data-act]')?.dataset.act;
    if (act === 'close') return this.close();
    if (act === 'jump') {
      const h = this.text.querySelectorAll<HTMLElement>('h2')[+t.closest<HTMLElement>('[data-n]')!.dataset.n!];
      if (h) this.el.scrollTop = h.getBoundingClientRect().top + this.el.scrollTop - 96;
      return;
    }
    if (act === 'nextch') return this.chapterStep(1);
    if (act === 'prevch') return this.chapterStep(-1);
    if (act === 'contents') return void this.open(this.book!);
    if (act === 'go') return void this.open(this.book!, +t.closest<HTMLElement>('[data-i]')!.dataset.i!);
    const row = t.closest<HTMLElement>('[data-ch]');
    if (row) return void this.open(this.book!, +row.dataset.ch!);
    if (act === 'bigger' || act === 'smaller') { state.prefs.size = Math.max(15, Math.min(26, state.prefs.size + (act === 'bigger' ? 1 : -1))); save(); this.prefs(); return; }
    if (act === 'spacing') { state.prefs.lh = ((state.prefs.lh ?? 1) + 1) % 3; save(); this.prefs(); return; }
    if (act === 'night') { state.prefs.night = !state.prefs.night; save(); this.prefs(); return; }
    if (act === 'bookmark') { if (this.i >= 0) this.bookmark(); return; }
    const sup = t.closest<HTMLElement>('sup[data-fn]');
    if (sup) { const n = this.body?.notes.find((x) => x.n === sup.dataset.fn); if (n) this.showPop(sup, `<p class="q" style="font-style:normal">${n.x}</p><div class="row"><button class="box lbl" data-pop="close">Close</button></div>`); return; }
    const mark = t.closest<HTMLElement>('mark[data-h]');
    if (mark && !getSelection()?.toString()) { this.editHighlight(mark.dataset.h!, mark); return; }
  }

  private bookmark() {
    const b = this.book!, c = b.chapters[this.i];
    const p = this.topPara();
    const existing = state.marks.find((m) => m.b === b.id && m.c === c.id && m.p === p);
    if (existing) { removeMark(existing.id); this.paintAll(); toast('Bookmark removed'); return; }
    const el = this.text.querySelector<HTMLElement>(`[data-i="${p}"]`);
    addMark(b.id, c.id, p, el?.textContent?.trim() || c.title);
    this.paintAll();
    toast(`Bookmarked${c.vs ? ' ' + whereLabel(c, p) : el?.dataset.pg ? ' p. ' + el.dataset.pg : ''}`);
  }

  // ---- highlights ----
  private mine(): Highlight[] { const b = this.book!, c = b.chapters[this.i]; return state.hl.filter((h) => h.b === b.id && h.c === c.id); }
  private paintAll() {
    // clear old marks, then paint each highlight into its paragraph
    this.text.querySelectorAll('mark[data-h]').forEach((m) => m.replaceWith(...m.childNodes));
    this.text.normalize();
    for (const h of this.mine()) { const el = this.text.querySelector<HTMLElement>(`[data-i="${h.p}"]`); if (el) paint(el, h.s, h.e, h.id, !!h.note); }
    const b = this.book!, c = b.chapters[this.i];
    this.text.querySelectorAll('.marked').forEach((m) => m.classList.remove('marked'));
    state.marks.filter((m) => m.b === b.id && m.c === c.id).forEach((m) => this.text.querySelector(`[data-i="${m.p}"]`)?.classList.add('marked'));
  }

  private pending: { p: number; s: number; e: number; x: string }[] = [];
  private selection() {
    if (!this.isOpen || this.i < 0) return;
    const sel = getSelection();
    if (!sel || sel.isCollapsed || !sel.rangeCount) { this.tip.hidden = true; return; }
    const r = sel.getRangeAt(0);
    if (!this.text.contains(r.commonAncestorContainer)) { this.tip.hidden = true; return; }
    const parts: typeof this.pending = [];
    this.text.querySelectorAll<HTMLElement>('p[data-i], h2[data-i]').forEach((el) => {
      if (!r.intersectsNode(el)) return;
      const s = el.contains(r.startContainer) ? offsetIn(el, r.startContainer, r.startOffset) : 0;
      const e = el.contains(r.endContainer) ? offsetIn(el, r.endContainer, r.endOffset) : (el.textContent ?? '').length;
      if (e > s) parts.push({ p: +el.dataset.i!, s, e, x: (el.textContent ?? '').slice(s, e) });
    });
    if (!parts.length) { this.tip.hidden = true; return; }
    this.pending = parts;
    const rect = r.getBoundingClientRect();
    this.tip.hidden = false;
    this.tip.style.left = `${Math.min(innerWidth - 110, Math.max(110, rect.left + rect.width / 2))}px`;
    this.tip.style.top = `${Math.max(70, rect.top - 10)}px`;
  }
  private onTip(e: MouseEvent) {
    const act = (e.target as HTMLElement).closest<HTMLElement>('[data-act]')?.dataset.act;
    if (!act || !this.pending.length) return;
    const b = this.book!, c = b.chapters[this.i];
    const made = this.pending.map((p) => addHighlight({ b: b.id, c: c.id, p: p.p, s: p.s, e: p.e, x: p.x.slice(0, 600), note: '' }));
    getSelection()?.removeAllRanges();
    this.tip.hidden = true; this.pending = [];
    this.paintAll();
    if (act === 'hlnote') { const m = this.text.querySelector<HTMLElement>(`mark[data-h="${made[0].id}"]`); if (m) this.editHighlight(made[0].id, m); }
    else toast('Highlighted');
  }
  private editHighlight(id: string, anchor: HTMLElement) {
    const h = state.hl.find((x) => x.id === id); if (!h) return;
    this.showPop(anchor, `<p class="q">“${esc(h.x)}”</p><textarea placeholder="A note on this passage…" data-id="${id}">${esc(h.note)}</textarea>
      <div class="row"><button class="box lbl" data-pop="remove" data-id="${id}">Remove</button><button class="box lbl" data-pop="save" data-id="${id}">Save note</button></div>`);
    this.pop.querySelector('textarea')?.focus();
  }
  private showPop(anchor: HTMLElement, html: string) {
    this.pop.innerHTML = html; this.pop.hidden = false;
    const r = anchor.getBoundingClientRect(), w = this.pop.offsetWidth, h = this.pop.offsetHeight;
    this.pop.style.left = `${Math.max(12, Math.min(innerWidth - w - 12, r.left + r.width / 2 - w / 2))}px`;
    this.pop.style.top = `${r.bottom + h + 16 < innerHeight ? r.bottom + 10 : Math.max(12, r.top - h - 10)}px`;
  }
  private onPop(e: MouseEvent) {
    const b = (e.target as HTMLElement).closest<HTMLElement>('[data-pop]'); if (!b) return;
    const id = b.dataset.id!;
    if (b.dataset.pop === 'save') { noteHighlight(id, this.pop.querySelector('textarea')!.value); toast('Note saved'); }
    if (b.dataset.pop === 'remove') { removeHighlight(id); toast('Highlight removed'); }
    this.pop.hidden = true;
    this.paintAll();
  }

  /** Keys while reading. Returns true if it used the key. */
  key(e: KeyboardEvent): boolean {
    if (!this.isOpen) return false;
    if ((e.target as HTMLElement).closest('textarea, input')) return false;
    if (e.key === 'Escape') { if (!this.pop.hidden) this.pop.hidden = true; else this.close(); return true; }
    return false;
  }
}

const clip = (s: string, n: number) => (s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s);

/** Character offset of (node, off) within el's text. */
function offsetIn(el: HTMLElement, node: Node, off: number): number {
  const r = document.createRange(); r.selectNodeContents(el); r.setEnd(node, off); return r.toString().length;
}
/** Wrap characters s..e of el's text in a mark, across any tags in between. */
function paint(el: HTMLElement, s: number, e: number, id: string, noted: boolean) {
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  const nodes: Text[] = []; for (let n = walker.nextNode(); n; n = walker.nextNode()) nodes.push(n as Text);
  let pos = 0;
  for (const n of nodes) {
    const len = n.data.length, a = Math.max(s, pos), b = Math.min(e, pos + len);
    if (a < b) {
      let mid = n;
      if (a > pos) mid = mid.splitText(a - pos);
      if (b < pos + len) mid.splitText(b - a);
      const m = document.createElement('mark'); m.dataset.h = id; if (noted) m.className = 'noted';
      mid.replaceWith(m); m.appendChild(mid);
    }
    pos += len;
  }
}
