// The curved shelf: the books stand as spines on an arc that recedes into depth, and the one at the centre
// turns to show its cover. Picking it opens its contents (see reader.ts). One requestAnimationFrame loop drives the shelf, the caption, the page ruler,
// the read button and the cursor; reveals are mask slides, clips and scales, never fades.
import { type Book, url, esc } from './data';
import { place } from './store';

const P = 1400;                                   // the CSS perspective on .shelf
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const smooth = (x: number) => x * x * (3 - 2 * x);
const ease = 'cubic-bezier(.2,.8,.2,1)';
// bindings for each of the orrery's styles: cloth or leather, and the colour of the lettering
type Binding = Record<string, [string, string]>;
const BINDINGS: Record<string, Binding> = {
  lumerian: { hall: ['#171717', '#f2f2f2'], bullinger: ['#232323', '#f2f2f2'], isis1: ['#0f0f0f', '#ededed'], isis2: ['#1c1c1c', '#ededed'] },
  observatory: { hall: ['#4b1915', '#dcb66c'], bullinger: ['#142443', '#d8b56e'], isis1: ['#1b3124', '#d6b26a'], isis2: ['#2e1f12', '#dcb66c'] },
  alchemical: { hall: ['#3a1410', '#c9a45c'], bullinger: ['#101a33', '#c9a45c'], isis1: ['#16261b', '#c9a45c'], isis2: ['#25190e', '#c9a45c'] },
  neon: { hall: ['#2a0f3d', '#c084fc'], bullinger: ['#0f1a3d', '#5ef2ff'], isis1: ['#1d0b33', '#e0b3ff'], isis2: ['#0c2230', '#5ef2ff'] },
};
const binding = (): Binding => BINDINGS[document.documentElement.dataset.theme ?? ''] ?? BINDINGS.lumerian;
const hash = (s: string) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return (h >>> 0) / 4294967296; };

interface Tape { el: HTMLElement; sp: HTMLElement; cv: HTMLElement; v: number; i: number; lift: number; shown: boolean }
export interface ShelfHooks { open(i: number): void; active(i: number): void }
const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));

export class Shelf {
  books: Book[] = [];
  n = 0;
  s = 0; T = 0;
  active = -1;
  detailOpen = false;
  /** a panel or the reader covers the shelf: no tilt, no cursor states, no wheel */
  covered = false;
  private tapes: Tape[] = [];
  private H = 400; private ws = 68; private d = 240; private gap = 14; private U = 520; private XS = new Float32Array(1);
  private W = innerWidth; private cy = innerHeight * 0.41;
  private tiltX = 0; private tiltY = 0;
  private mx = -1; private my = -1; private cx = -100; private cyc = -100;
  private seen = false;
  private hovered: Tape | null = null;
  private drag: { x: number; T0: number; moved: boolean; id: number } | null = null;
  private dragging = false; private suppressClick = false;
  private wheelTimer = 0;
  private rulerVal = NaN; private rFrom = 0; private rTo = 1;
  private last = performance.now();
  private stage = document.querySelector<HTMLElement>('.stage')!;
  private shelfEl = document.querySelector<HTMLElement>('.shelf')!;
  private play = document.querySelector<HTMLElement>('.play')!;
  private dot = document.querySelector<HTMLElement>('.ruler .dot')!;
  private ticks = document.querySelector<HTMLElement>('.ruler .ticks')!;
  private cursor = document.querySelector<HTMLElement>('.cursor')!;
  private masks = { sub: document.querySelector<HTMLElement>('.m-sub')!, title: document.querySelector<HTMLElement>('.m-title')!, meta: document.querySelector<HTMLElement>('.m-meta')! };

  constructor(private hooks: ShelfHooks) {
    this.measure();
    addEventListener('resize', () => { this.measure(); if (this.n) this.build(this.books, this.at, 0); });
    this.inputs();
    // the loop sleeps once the shelf has come to rest and nothing has been touched for a moment, so an idle page costs
    // nothing; any input, a turn of the shelf or a resize wakes it
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - this.last) / 1000); this.last = now; this.frame(dt);
      if (now < this.awakeUntil || Math.abs(this.T - this.s) > 1e-3 || this.dragging) requestAnimationFrame(loop);
      else this.running = false;
    };
    this.loop = loop;
    for (const ev of ['pointermove', 'pointerdown', 'pointerup', 'wheel', 'keydown', 'touchstart', 'focusin'] as const) addEventListener(ev, () => this.wake(), { capture: true, passive: true });
    this.wake();
  }
  private loop: FrameRequestCallback = () => {};
  private running = false;
  private awakeUntil = 0;
  /** Keep the shelf animating for a little while (it sleeps again once at rest). */
  wake(ms = 1500) {
    this.awakeUntil = Math.max(this.awakeUntil, performance.now() + ms);
    if (!this.running) { this.running = true; this.last = performance.now(); requestAnimationFrame(this.loop); }
  }

  /** Read the tape height from CSS and work out the arc. */
  private measure() {
    const probe = document.createElement('div');
    probe.style.cssText = 'position:fixed;visibility:hidden;height:var(--H);width:1px';
    document.body.appendChild(probe);
    this.H = probe.offsetHeight || 400; probe.remove();
    document.documentElement.style.setProperty('--Hp', `${this.H}px`);
    this.W = innerWidth;
    const r = this.shelfEl.getBoundingClientRect(); this.cy = r.top + r.height / 2;
    const H = this.H;
    this.ws = H * 0.21; this.d = H * 0.6; this.gap = H * 0.035;
    this.U = H * (innerWidth < 768 ? 1.05 : 1.3);
    // screen x is the integral of the on-screen scale, so far spines pack closer
    const steps = Math.ceil((3 * this.U) / 2) + 2, XS = new Float32Array(steps);
    let acc = 0; for (let i = 0; i < steps; i++) { XS[i] = acc; acc += 2 / (1 + ((i * 2) / this.U) ** 1.6); }
    this.XS = XS;
  }
  private scl(u: number) { return 1 / (1 + (Math.abs(u) / this.U) ** 1.6); }
  private xsc(u: number) { const i = Math.min(this.XS.length - 1, Math.floor(Math.abs(u) / 2)); return Math.sign(u) * this.XS[i]; }
  private F(r: number) {
    const B = Math.abs(r) < 1 ? (r + Math.sin(Math.PI * r) / Math.PI) / 2 : Math.sign(r) * 0.5;
    return r * (this.ws + this.gap) + (this.d - this.ws + 1.4 * this.gap) * B;
  }
  private rel(v: number) { return v - this.s; }
  /** the book nearest the centre */
  private get at() { return clamp(Math.round(this.T), 0, this.n - 1); }
  /** past either end of the shelf the drag gives, then springs back */
  private soft(T: number) { const hi = this.n - 1; return T < 0 ? T * 0.3 : T > hi ? hi + (T - hi) * 0.3 : T; }

  /** Stand the books on the shelf, with book `at` at the centre. dir sweeps them in from one side. */
  build(books: Book[], at: number, dir: number) {
    this.wake();
    this.books = books; this.n = books.length;
    const bind = binding();
    this.stage.innerHTML = '';
    this.tapes = [];
    const frag = document.createDocumentFragment();
    books.forEach((b, v) => {
      const [leather, gilt] = bind[b.id] ?? bind.hall;
      const el = document.createElement('div');
      el.className = 'tape'; el.dataset.v = String(v); el.hidden = true;
      el.style.setProperty('--leather', leather);
      el.style.setProperty('--gilt', gilt);
      const hf = 0.94 + hash(b.id + 'h') * 0.06;
      el.innerHTML = this.spineHtml(b, hf) + this.coverHtml(b, hf) + this.backHtml(hf);
      frag.appendChild(el);
      this.tapes.push({ el, sp: el.children[0] as HTMLElement, cv: el.children[1] as HTMLElement, v, i: v, lift: 0, shown: false });
    });
    this.stage.appendChild(frag);
    at = clamp(at, 0, this.n - 1);
    this.T = at; this.s = reduce.matches || !dir ? at : at + dir * 3;
    this.active = -1;
    this.rulerVal = NaN;
    this.buildRuler();
  }

  private spineHtml(b: Book, hf: number) {
    const H = this.H, ws = this.ws, d = this.d;
    const vol = b.volume?.match(/Volume ([IVX]+)/)?.[1];
    const label = `<span class="num${vol ? '' : ' orn'}">${vol ?? '❦'}</span>`;
    const L = H * hf * 0.6, len = b.title.length;
    const one = L / (len * 0.72);
    const fs = one >= ws * 0.26 ? Math.min(one, ws * 0.42) : Math.max(H * 0.018, Math.min(ws * 0.28, (2 * L) / (len * 0.74)));
    const surname = b.author.split(' ').pop()!;
    return `<div class="face sp" style="width:${ws}px;left:${-ws / 2}px;height:${H * hf}px;top:${-H / 2 + H * (1 - hf)}px;transform:translateZ(${d / 2}px)">`
      + `<i class="band"></i>${label}<span class="t" style="font-size:${fs.toFixed(1)}px">${esc(b.title)}</span><i class="band"></i><span class="a">${esc(surname)}</span></div>`;
  }
  /** the back board, on the side away from the cover, so both sides of the arc look like books */
  private backHtml(hf: number) {
    const H = this.H, ws = this.ws, d = this.d;
    return `<div class="face bk" style="width:${d}px;left:${-d / 2}px;height:${H * hf}px;top:${-H / 2 + H * (1 - hf)}px;transform:rotateY(-90deg) translateZ(${ws / 2}px)"></div>`;
  }
  private coverHtml(b: Book, hf: number) {
    const H = this.H, ws = this.ws, d = this.d, len = b.title.length;
    const ctf = len < 16 ? 0.042 : len < 28 ? 0.035 : len < 44 ? 0.029 : 0.024;
    const win = b.cover
      ? `<img src="${url(b.cover)}" alt="" loading="lazy" decoding="async" draggable="false">`
      : `<div class="emb"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="46"/><circle cx="50" cy="50" r="38"/></svg>❦</div>`;
    return `<div class="face cv" style="width:${d}px;left:${-d / 2}px;height:${H * hf}px;top:${-H / 2 + H * (1 - hf)}px;--ctf:${ctf};transform:rotateY(90deg) translateZ(${ws / 2}px)">`
      + `<div class="who">${esc(b.author)}</div><div class="win">${win}</div><div class="ct">${esc(b.title)}</div><div class="cs">${esc(b.volume ?? String(b.year))}</div></div>`;
  }

  /** The giant halftone words behind the shelf slide out and the next book's slide in. */
  private words(book: Book, dir: number) {
    document.querySelectorAll<HTMLElement>('.halftone').forEach((host, k) => {
      const len = [...book.words[k]].length;
      const fit = ((k ? 66 : 64) / (len * 1.36)).toFixed(1); // upright letters advance about 1.36em each
      host.style.setProperty('--hs', `min(15vh, 10vw, ${fit}vh)`);
      host.style.setProperty('--hfit', `${fit}vh`);
      if (host.lastElementChild?.textContent === book.words[k]) return;
      const next = document.createElement('span'); next.textContent = book.words[k];
      const old = [...host.children] as HTMLElement[];
      host.appendChild(next);
      if (reduce.matches || !old.length) { old.forEach((o) => o.remove()); return; }
      host.style.display = 'grid'; next.style.gridArea = '1/1'; old.forEach((o) => (o.style.gridArea = '1/1'));
      next.animate([{ transform: `translateY(${dir * 105}%)` }, { transform: 'none' }], { duration: 900, easing: ease, fill: 'both' });
      old.forEach((o) => o.animate([{ transform: getComputedStyle(o).transform === 'none' ? 'none' : getComputedStyle(o).transform }, { transform: `translateY(${-dir * 105}%)` }], { duration: 900, easing: ease, fill: 'both' }).finished.then(() => o.remove(), () => o.remove()));
    });
  }

  // ---- caption ----
  private caption(i: number, dir: number) {
    const b = this.books[i], cs = b.chapters;
    const words = cs.reduce((t, c) => t + c.words, 0);
    const done = cs.filter((c) => (place(b.id, c.id)?.f ?? 0) > 0.97).length;
    const begun = cs.some((c) => place(b.id, c.id));
    const read = done ? ` — ${done} of ${cs.length} read` : begun ? ' — begun' : '';
    this.swap(this.masks.sub, `${b.author} / ${b.year}${b.volume ? ' / ' + b.volume : ''}`, dir);
    this.swap(this.masks.title, b.title, dir);
    this.swap(this.masks.meta, `${cs.length} chapters — ${Math.round(words / 1000)}k words${read}`, dir);
  }
  refreshCaption() { if (this.active >= 0) this.caption(this.active, 0); this.markRuler(); }
  private swap(mask: HTMLElement, text: string, dir: number) {
    const olds = [...mask.children] as HTMLElement[];
    if (olds.length && olds[olds.length - 1].textContent === text) return;
    const span = document.createElement('span'); span.textContent = text;
    mask.appendChild(span);
    if (reduce.matches || dir === 0) { olds.forEach((o) => o.remove()); return; }
    span.animate([{ transform: `translateY(${dir * 105}%)` }, { transform: 'none' }], { duration: 650, easing: ease, fill: 'both' });
    for (const o of olds) {
      const from = getComputedStyle(o).transform;
      o.getAnimations().forEach((a) => a.cancel());
      o.animate([{ transform: from === 'none' ? 'none' : from }, { transform: `translateY(${-dir * 105}%)` }], { duration: 650, easing: ease, fill: 'both' })
        .finished.then(() => o.remove(), () => o.remove());
    }
  }

  // ---- the year ruler: when each book was first published ----
  private buildRuler() {
    const ys = this.books.map((b) => b.year);
    const from = Math.min(...ys), to = Math.max(...ys);
    const span = Math.max(1, to - from);
    const major = [5, 10, 25, 50, 100].find((m) => span / m <= 8) ?? 100, minor = major / 5;
    this.rFrom = Math.floor(from / major) * major - minor; this.rTo = Math.ceil(to / major) * major + minor;
    const pct = (y: number) => ((y - this.rFrom) / (this.rTo - this.rFrom)) * 100;
    let html = '', k = 0;
    for (let y = this.rFrom; y <= this.rTo + 1e-6; y += minor) {
      const maj = Math.abs(y / major - Math.round(y / major)) < 1e-6;
      html += `<i class="tick ${maj ? 'maj' : 'min'}" style="left:${pct(y)}%"></i>`;
      if (maj) { html += `<span class="yr${k % 2 ? ' odd' : ''}" style="left:${pct(y)}%">${y}</span>`; k++; }
    }
    // one tick per book; books of the same year share it
    const seen = new Set<number>();
    this.books.forEach((b, i) => {
      if (seen.has(b.year)) return; seen.add(b.year);
      const names = this.books.filter((x) => x.year === b.year).map((x) => x.short);
      const name = names.length > 1 && names.every((x) => x.startsWith(names[0].split(' ')[0])) ? `${names[0]} · ${names.slice(1).map((x) => x.split(' ').pop()).join(' · ')}` : names.join(' · ');
      html += `<i class="tick ch" data-i="${i}" style="left:${pct(b.year)}%"></i><span class="bkl" style="left:${pct(b.year)}%">${esc(name)}</span>`;
    });
    this.ticks.innerHTML = html;
    this.markRuler();
  }
  /** Books you have begun show a brighter tick. */
  private markRuler() {
    this.ticks.querySelectorAll<HTMLElement>('.tick.ch').forEach((t) => {
      const y = this.books[+t.dataset.i!].year;
      t.classList.toggle('read', this.books.some((b) => b.year === y && b.chapters.some((c) => place(b.id, c.id))));
    });
  }

  // ---- movement ----
  /** Rebind the books after the style changes, keeping the place. */
  restyle() { if (this.n) this.build(this.books, this.at, 0); }
  step(d: number) { this.T = clamp(Math.round(this.T) + d, 0, this.n - 1); this.wake(); }
  /** Glide to book i. */
  goTo(i: number, instant = false) {
    this.wake();
    this.T = clamp(i, 0, this.n - 1);
    if (instant) { this.s = this.T; this.frame(0); }
  }
  get settled() { return Math.abs(this.T - this.s) < 0.3; }
  /** The open cover's outline on screen, for the reader to grow out of. */
  coverRect(): DOMRect | null {
    const t = this.tapes.find((x) => Math.abs(this.rel(x.v)) < 0.5);
    return t ? t.cv.getBoundingClientRect() : null;
  }

  private inputs() {
    const shelf = this.shelfEl;
    addEventListener('pointermove', (e) => {
      this.mx = e.clientX; this.my = e.clientY;
      // the drawn cursor appears with the first movement, and only then is the system pointer hidden
      if (!this.seen && e.pointerType === 'mouse') { this.seen = true; this.cx = e.clientX; this.cyc = e.clientY; this.cursor.classList.add('live'); document.body.classList.add('cursor-live'); }
      if (this.drag && e.pointerId === this.drag.id) {
        const dx = e.clientX - this.drag.x;
        if (!this.drag.moved && Math.abs(dx) > 5) { this.drag.moved = true; this.dragging = true; }
        if (this.drag.moved) this.T = this.soft(this.drag.T0 - dx / (this.ws + this.gap));
      }
      const t = (e.target as HTMLElement).closest?.('.tape') as HTMLElement | null;
      this.hovered = t ? this.tapes[+t.dataset.v!] ?? null : null;
    }, { passive: true });
    shelf.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      this.drag = { x: e.clientX, T0: this.T, moved: false, id: e.pointerId };
      shelf.setPointerCapture(e.pointerId);
    });
    const end = (e: PointerEvent) => {
      if (!this.drag || e.pointerId !== this.drag.id) return;
      const moved = this.drag.moved;
      this.drag = null; this.dragging = false;
      if (moved) { this.T = this.at; this.suppressClick = true; setTimeout(() => (this.suppressClick = false), 0); return; }
      if (e.type === 'pointercancel') return;
      // a click. The turned cover is tested by its outline, since browsers do not reliably hit-test a face
      // turned edge-on inside its parent; spines are found under the pointer.
      const cr = this.coverRect();
      if (cr && e.clientX >= cr.left && e.clientX <= cr.right && e.clientY >= cr.top && e.clientY <= cr.bottom) { if (this.settled) this.hooks.open(this.active); return; }
      const under = document.elementFromPoint(e.clientX, e.clientY)?.closest('.tape') as HTMLElement | null;
      if (!under) return;
      const r = this.rel(+under.dataset.v!);
      if (Math.abs(r) < 0.5) { if (this.settled) this.hooks.open(this.active); else this.T = +under.dataset.v!; }
      else this.T = +under.dataset.v!;
    };
    shelf.addEventListener('pointerup', end);
    shelf.addEventListener('pointercancel', end);
    addEventListener('wheel', (e) => {
      if (this.covered) return;
      e.preventDefault();
      const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      const px = e.deltaMode === 1 ? delta * 16 : e.deltaMode === 2 ? delta * innerHeight : delta;
      this.T = clamp(this.T + (px / (this.ws + this.gap)) * 0.5, -0.35, this.n - 0.65);
      clearTimeout(this.wheelTimer);
      this.wheelTimer = window.setTimeout(() => (this.T = this.at), 160);
    }, { passive: false });
    document.querySelector('.arrow.prev')!.addEventListener('click', () => this.step(-1));
    document.querySelector('.arrow.next')!.addEventListener('click', () => this.step(1));
    this.play.addEventListener('click', () => { if (this.settled) this.hooks.open(this.active); });
    document.querySelector('.ruler .hit')!.addEventListener('click', (e) => {
      const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
      const year = this.rFrom + ((((e as MouseEvent).clientX - r.left) / r.width) * (this.rTo - this.rFrom));
      const bs = this.books, d = (i: number) => Math.abs(bs[i].year - year);
      // the nearest year; of books sharing it, the next one along from where the shelf stands
      let best = 0; bs.forEach((_, i) => { if (d(i) < d(best)) best = i; });
      const same = bs.map((_, i) => i).filter((i) => bs[i].year === bs[best].year);
      this.goTo(same.includes(this.active) ? same[(same.indexOf(this.active) + 1) % same.length] : same[0]);
    });
  }

  private frame(dt: number) {
    if (!this.n) return;
    const H = this.H, W = this.W, cy = this.cy, d = this.d;
    // spring toward the target
    if (reduce.matches) this.s = this.T;
    else this.s += (this.T - this.s) * (1 - Math.exp(-(this.dragging ? 18 : 5.2) * dt));
    const active = clamp(Math.round(this.s), 0, this.n - 1);
    if (active !== this.active) {
      const dir = Math.sign(this.T - this.s) || 1;
      const first = this.active < 0;
      this.active = active;
      this.caption(active, first ? 0 : dir);
      this.words(this.books[active], first ? 1 : dir);
      this.hooks.active(active);
    }
    const settled = this.settled;

    // the cover leans toward the pointer
    const onCover = !this.covered && !this.detailOpen && settled && Math.abs(this.mx - W / 2) < 0.55 * d && Math.abs(this.my - cy) < 0.55 * H;
    const tyT = this.mx < 0 || this.covered ? 0 : onCover ? ((this.mx - W / 2) / (0.55 * d)) * 8 : ((this.mx - W / 2) / W) * 4;
    const txT = onCover ? (-(this.my - cy) / (H / 2)) * 5 : 0;
    const kt = reduce.matches ? 1 : 1 - Math.exp(-7 * dt);
    this.tiltY += (tyT - this.tiltY) * kt; this.tiltX += (txT - this.tiltX) * kt;

    const kl = reduce.matches ? 1 : 1 - Math.exp(-12 * dt);
    for (const t of this.tapes) {
      const r = this.rel(t.v);
      const u = this.F(r);
      if (Math.abs(u) > this.U * 1.95) { if (t.shown) { t.el.hidden = true; t.shown = false; } continue; }
      if (!t.shown) { t.el.hidden = false; t.shown = true; }
      const o = smooth(Math.max(0, 1 - Math.abs(r)));
      const target = t === this.hovered && Math.abs(r) > 0.5 && !this.covered && !this.dragging ? 1 : 0;
      t.lift += (target - t.lift) * kl;
      const sc = this.scl(u), k = 1 / sc;
      const z = P * (1 - k) + o * H * 0.1;
      const x = this.xsc(u) * k;
      const y = (H * 0.5 * (1 - sc) * 0.42 + o * H * 0.012 - t.lift * H * 0.05) * k;
      const ry = Math.sign(u) * Math.min(1, Math.abs(u) / this.U) * 26 * (1 - o) - 90 * o + this.tiltY * o;
      const rx = this.tiltX * o;
      t.el.style.transform = `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,${z.toFixed(2)}px) rotateX(${rx.toFixed(3)}deg) rotateY(${ry.toFixed(3)}deg)`;
      t.el.style.zIndex = String(Math.round(3000 + z));
      t.sp.style.setProperty('--shade', Math.min(0.6, o * 0.55 + (1 - sc) * 0.32).toFixed(3));
      t.cv.style.setProperty('--shade', ((1 - o) * 0.82).toFixed(3));
    }

    // the read button on the cover's corner
    const ps = this.detailOpen ? 0 : smooth(Math.max(0, 1 - Math.abs(this.T - this.s) * 3));
    this.play.style.left = `${W / 2 - d / 2 + 15}px`; this.play.style.top = `${cy + 0.36 * H}px`;
    this.play.style.transform = `translate(-50%,-50%) scale(${ps.toFixed(3)})`;
    this.play.style.visibility = ps < 0.01 ? 'hidden' : '';

    // the dot on the page ruler
    const sc = clamp(this.s, 0, this.n - 1), f0 = Math.floor(sc), f = sc - f0;
    const y0 = this.books[f0].year, y1 = this.books[Math.min(this.n - 1, f0 + 1)].year;
    const want = y0 + (y1 - y0) * f;
    const span = this.rTo - this.rFrom;
    if (!Number.isFinite(this.rulerVal) || Math.abs(want - this.rulerVal) > span * 0.17 || reduce.matches) this.rulerVal = want;
    else this.rulerVal += (want - this.rulerVal) * (1 - Math.exp(-14 * dt));
    this.dot.style.left = `${(((this.rulerVal - this.rFrom) / span) * 100).toFixed(3)}%`;

    // the cursor
    if (!this.seen) return;
    const kc = 1 - Math.exp(-16 * dt);
    this.cx += (this.mx - this.cx) * kc; this.cyc += (this.my - this.cyc) * kc;
    this.cursor.style.transform = `translate3d(${this.cx.toFixed(1)}px,${this.cyc.toFixed(1)}px,0)`;
    const over = this.mx >= 0 ? document.elementFromPoint(this.mx, this.my) : null;
    const isBtn = !!over?.closest('button, a, .ruler .hit, input, textarea');
    const state = onCover && !isBtn ? 'open' : isBtn ? 'btn' : over?.closest('.tape') && !this.covered ? 'spine' : '';
    if (this.cursor.dataset.s !== state) {
      this.cursor.dataset.s = state;
      this.cursor.classList.toggle('open', state === 'open'); this.cursor.classList.toggle('btn', state === 'btn'); this.cursor.classList.toggle('spine', state === 'spine');
    }
  }
}
