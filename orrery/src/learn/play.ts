// Playing a lesson: one round at a time over the living weather. A right answer lets that card's own weather flood in;
// a missed one comes back at the end until it is right.
import { cardInfo } from '../cards';
import type { Element } from '../correspondences';
import { elementSigil } from '../deck/sigils';
import { edge, fly, mid, spray, type At } from './fx';
import { again, coinWord, quick, quickTurned, shuffle, SCORED, type Exercise } from './make';
import { flame, type Feed } from './flame';
import { tide } from './tide';
import { garden } from './garden';
import { hall } from './hall';
import { LORE, NUMBERS, STORY, SUITS, type Opt } from './course';
import { WHEELS } from './side';
import { PLACES, SEATS } from './table';
import { clothHtml } from './cloth';
import type { Kind, Result } from './state';
import { sfx } from './sfx';

export const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
export const title = (slug: string) => cardInfo(slug).card.title;
export const cardImg = (slug: string, hd = false) => `<img src="tarot/${hd ? 'hd/' : ''}${slug}.webp"${hd ? ` onerror="this.onerror=null;this.src='tarot/${slug}.webp'"` : ''} alt="" draggable="false"/>`;

/** What a speed round can have under its cards: where it starts, what an answer is worth, and whether it is filled up or kept going. */
const FEEDS = {
  fire: { draw: flame, from: 0.6, gain: 0.18, loss: 0.08, fills: false, name: 'Feed the fire', how: 'Every right answer feeds the flame. Slips and slow answers let it sink. Keep it alight to the end.' },
  tide: { draw: tide, from: 0.1, gain: 0.09, loss: 0.045, fills: true, name: 'Rising tide', how: 'Every right answer pours water into the great cup. A slip spills some. Fill it to the brim before the time runs out.' },
  garden: { draw: garden, from: 0, gain: 0.1, loss: 0.05, fills: true, name: 'Grow the garden', how: 'Every right answer grows the vine and ripens a gold coin. A slip withers some of it. Ripen all ten before the time runs out.' },
  hall: { draw: hall, from: 0, gain: 1 / 16, loss: 1 / 16, fills: true, name: 'Fill the hall', how: 'Every right answer lights a candle on the way to the throne. A slip blows one out. Light all sixteen before the time runs out.' },
};

export interface PlayOpts {
  host: HTMLElement; kind: Kind; id: string | null; jump?: string[];
  rounds?: Exercise[];
  /** A speed round draws from these cards for this many seconds. */
  speed?: { slugs: string[]; secs: number; feed?: keyof typeof FEEDS; /** Its cards land either way up. */ turned?: boolean };
  /** Brings a card's weather in behind the round, from where the card stands. */
  weather(slug: string, from: HTMLElement | null): void;
  done(r: Result): void; quit(): void;
}
const PRAISE = ['Yes', 'That’s it', 'Well seen', 'Exactly', 'You have it', 'Clear as day'];
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Starts a lesson in its host and returns a way to stop it. */
export function play(o: PlayOpts): () => void {
  const { host } = o, queue: Exercise[] = [...(o.rounds ?? [])], total = queue.filter(SCORED).length, cards: Record<string, boolean> = {};
  let at = 0, right = 0, of = 0, run = 0, best = 0, symbols = 0, cleared = 0, locked = false, next: (() => void) | null = null, stopped = false, hits = 0, keen = 0, won = false, feed: Feed | null = null;
  const firstTry = new Set(queue), timers: number[] = [];
  const later = (f: () => void, ms: number) => { timers.push(window.setTimeout(() => { if (!stopped) f(); }, ms)); };

  host.innerHTML = `<div class="pl-top"><button class="pl-x" aria-label="Leave this lesson"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 4l12 12M16 4L4 16"/></svg></button>
      <div class="pl-bar" role="progressbar" aria-label="Progress" aria-valuemin="0" aria-valuemax="100"><i></i></div><span class="pl-run" aria-hidden="true"></span></div>
    <div class="pl-body" tabindex="-1"></div>
    <div class="pl-foot" aria-live="polite"></div>`;
  const body = host.querySelector<HTMLElement>('.pl-body')!, foot = host.querySelector<HTMLElement>('.pl-foot')!, bar = host.querySelector<HTMLElement>('.pl-bar')!, runEl = host.querySelector<HTMLElement>('.pl-run')!;
  const setBar = (k: number) => { (bar.firstElementChild as HTMLElement).style.transform = `scaleX(${Math.max(0.02, Math.min(1, k))})`; bar.setAttribute('aria-valuenow', String(Math.round(k * 100))); };
  const setRun = () => { runEl.textContent = run >= 3 ? `${run} in a row` : ''; runEl.classList.toggle('hot', run >= 5); if (run >= 3 && !still) { runEl.classList.remove('pop'); void runEl.offsetWidth; runEl.classList.add('pop'); } };

  // ---------- answering ----------
  function answered(x: Exercise, ok: boolean, why: string, slug?: string, from?: HTMLElement | null, slips?: Set<string>) {
    locked = true; host.dataset.ans = ok ? 'yes' : 'no';
    if (firstTry.has(x)) {
      of++;
      if (ok) { right++; run++; best = Math.max(best, run); if (x.t === 'symbol') symbols++; } else run = 0;
      for (const c of x.cards) cards[c] = (cards[c] ?? false) || (slips ? slips.has(c) : !ok);
    }
    if (ok) { cleared++; sfx.right(Math.max(1, run)); if (slug) o.weather(slug, from ?? null); } else { sfx.wrong(); queue.push(again(x)); }
    setRun(); setBar(cleared / Math.max(1, total));
    say(ok ? PRAISE[(at + right) % PRAISE.length] : 'Not this time', why, ok ? 'yes' : 'no', ok ? 'Continue' : 'Got it');
    // the words below may have risen over the right answer: bring it back into sight
    (body.querySelector('.opts .yes') ?? body.querySelector('.spot.lit'))?.scrollIntoView({ block: 'nearest', behavior: still ? 'auto' : 'smooth' });
  }
  function say(head: string, text: string, kind: 'yes' | 'no' | 'plain', label: string) {
    foot.innerHTML = `<div class="fb ${kind}"><div class="fb-txt">${head ? `<b>${head}</b>` : ''}${text ? `<p>${esc(text)}</p>` : ''}</div><button class="btn go">${label}</button></div>`;
    next = advance; const b = foot.querySelector<HTMLButtonElement>('.go')!; b.addEventListener('click', () => next?.()); b.focus({ preventScroll: true });
  }
  function advance() {
    next = null; at++; sfx.tap();
    if (at >= queue.length) { finishUp(); return; }
    show(queue[at]);
  }
  function finishUp() { stop(); o.done({ id: o.id, kind: o.kind, right: o.speed ? hits : right, of, run: best, symbols, cards, jump: o.jump, ...(keen ? { keen } : {}), ...(o.speed?.feed ? { feed: { what: o.speed.feed, won } } : {}) }); }

  // ---------- the rounds ----------
  const face = (slug: string, cls = '', hd = true) => `<div class="q-card ${cls}${slug.startsWith('major') ? '' : ' pip'}" data-slug="${slug}"><div class="q-face">${cardImg(slug, hd)}<span class="strip"></span></div></div>`;
  function show(x: Exercise) {
    locked = false; delete host.dataset.ans; foot.innerHTML = ''; body.className = `pl-body t-${x.t}`; body.classList.toggle('on-cloth', (x.t === 'choice' && !!x.cloth) || (x.t === 'spread' && x.slugs.length === 10) || (x.t === 'teach' && !!x.step.seats)); body.scrollTop = 0;
    VIEW[x.t](x as never);
    body.classList.remove('in'); void body.offsetWidth; body.classList.add('in');
    if (x.t !== 'teach' && x.t !== 'meet' && x.t !== 'spread') body.focus({ preventScroll: true });
  }
  function options(x: { opts: Opt[] }, pickd: (i: number, b: HTMLElement) => void) {
    const kind = x.opts[0].img ? 'imgs' : x.opts[0].el ? 'els' : 'txts';
    const opt = (p: Opt, i: number) => `<button class="opt" data-i="${i}" style="--i:${i}${p.el ? `;--c:${ELC[p.el]}` : ''}"${p.img ? ` aria-label="${esc(title(p.img))}${p.sub === 'rev' ? ', reversed' : ''}"` : ''}>${p.img ? `<span class="${p.sub === 'rev' ? 'rev' : ''}">${cardImg(p.img)}</span>` : p.el ? `${elementSigil(p.el)}<b>${p.label}</b><small>${p.sub ?? ''}</small>` : `<span>${esc(p.label)}</span>`}</button>`;
    body.querySelector('.opts')!.outerHTML = `<div class="opts ${kind} n${x.opts.length}">${x.opts.map(opt).join('')}</div>`;
    body.querySelectorAll<HTMLElement>('.opt').forEach((b) => b.addEventListener('click', () => { if (!locked) pickd(Number(b.dataset.i), b); }));
  }
  const ELC: Record<Element, string> = { Fire: '255,140,80', Water: '100,190,255', Air: '190,210,255', Earth: '170,210,120' };
  const laidRow = (l: { slugs: string[]; at: number; places: string[]; turned?: number[] }) => `<div class="laid n${l.slugs.length}">${l.slugs.map((s, i) => `<figure class="${l.at === i || l.at < 0 ? 'lit' : ''}${l.turned?.includes(i) ? ' over' : ''}" style="--i:${i}">${cardImg(s)}<figcaption class="lbl">${l.places[i]}</figcaption></figure>`).join('')}</div>`;

  /** The tale so far: its cards, and the empty place the next one will take. */
  const taleRow = (before: string[]) => `<div class="laid tale">${before.map((s, i) => `<figure class="lit" style="--i:${i}">${cardImg(s)}</figure>`).join('')}<figure class="gap" style="--i:${before.length}"><span>?</span></figure></div>`;

  const VIEW: { [K in Exercise['t']]: (x: Extract<Exercise, { t: K }>) => void } = {
    teach({ step: s }) {
      const n = s.art.length;
      body.innerHTML = `${s.seats ? clothHtml({ lit: s.seats }, undefined, 'show') : `<div class="art n${n}">${s.art.map((c, i) => `<div class="a-card${s.turned != null ? ' turns' : ''}" style="--i:${i};--k:${i - (n - 1) / 2}">${cardImg(c, true)}${s.els?.[i] ? `<span class="a-el" style="--c:${ELC[s.els[i]]}">${elementSigil(s.els[i])}</span>` : ''}</div>`).join('')}</div>`}
        <h2>${esc(s.title)}</h2><p class="teach">${esc(s.text)}</p>`;
      if (n) o.weather(s.art[n >> 1], body.querySelector('.art')); sfx.turn(); say('', '', 'plain', 'Continue');
    },
    meet({ slug }) {
      const i = cardInfo(slug), l = LORE[slug];
      body.innerHTML = `<p class="lbl over">A new card</p><button class="flipper" aria-label="Turn the card over">${face(slug)}<span class="facedown" aria-hidden="true"></span></button>
        <div class="m-txt"><h2>${esc(i.card.title)}</h2><ul class="keys">${i.upright.split(' · ').map((k, n) => `<li style="--i:${n}">${esc(k)}</li>`).join('')}</ul><p class="teach">${esc(l ? `${l.line} ${l.more}` : i.card.subtitle ?? '')}</p></div>
        <p class="lbl tapit">Tap to turn it over</p>`;
      const f = body.querySelector<HTMLElement>('.flipper')!;
      const open = () => { if (body.classList.contains('open')) return; body.classList.add('open'); sfx.turn(); o.weather(slug, f); later(() => say('', '', 'plain', 'Continue'), still ? 0 : 900); };
      f.addEventListener('click', open); next = open; f.focus({ preventScroll: true });
    },
    spread({ q, intro, slugs, places, turned }) {
      body.innerHTML = `<p class="lbl over">Someone sits down across from you</p><h2 class="said">${esc(q)}</h2>${slugs.length === 10 ? clothHtml({ slugs, turned, lit: PLACES.map((_, k) => k) }, undefined, 'dealt') : laidRow({ slugs, at: -1, places, turned })}<p class="teach">${esc(intro)}</p>`;
      o.weather(slugs[1], body.querySelector('.laid, .cloth')); sfx.turn(); say('', '', 'plain', 'Read the cards');
    },
    choice(x) {
      if (x.game) body.classList.add(`g-${x.game}`);
      body.innerHTML = `${x.game === 'myth' ? '<p class="lbl over">True, or not so?</p>' : ''}${x.before ? taleRow(x.before) : ''}${x.quote ? `<p class="quote">${x.before ? esc(x.quote) : `“${esc(x.quote)}”`}</p>` : ''}${x.laid ? laidRow(x.laid) : ''}${x.cloth ? `<div class="ct-by">${clothHtml(x.cloth)}` : ''}${x.slug ? face(x.slug, `${x.hide ? 'hide' : ''} ${x.slow && !still ? 'slow' : ''} ${x.rev ? 'rev' : ''}`) : ''}${x.cloth ? '</div>' : ''}<h2>${esc(x.ask)}</h2><div class="opts"></div>`;
      options(x, (i, b) => {
        const ok = i === x.a, all = body.querySelectorAll<HTMLElement>('.opt');
        b.classList.add(ok ? 'yes' : 'no'); all[x.a].classList.add('yes'); body.querySelector('.q-card')?.classList.remove('slow', 'hide');
        const gap = body.querySelector<HTMLElement>('.gap'); if (gap) { gap.className = 'gap lit full'; gap.innerHTML = cardImg(x.opts[x.a].img!); }
        const slug = x.slug ?? x.opts[x.a].img ?? x.laid?.slugs[Math.max(0, x.laid.at)] ?? x.cloth?.slugs?.[x.cloth.lit?.[0] ?? 0];
        answered(x, ok, x.why, slug, body.querySelector<HTMLElement>('.q-card, .laid .lit') ?? all[x.a]);
      });
    },
    build(x) {
      // two rings about a face-down card: turn them by dragging, or tap what you want
      const right = { n: x.n - 1, e: SUITS.findIndex((s) => s.id === x.suit) }, now = { n: (right.n + 1 + Math.floor(Math.random() * 9)) % 10, e: (right.e + 1 + Math.floor(Math.random() * 3)) % 4 };
      const size = { n: 10, e: 4 }, turned = { n: -now.n * 36, e: -now.e * 90 }, name = (i: number) => (i ? String(i + 1) : 'A');
      const item = (k: 'n' | 'e', i: number) => `<button type="button" data-k="${k}" data-i="${i}" style="--a:${i * (360 / size[k])}deg${k === 'e' ? `;--c:${ELC[SUITS[i].el]}` : ''}" aria-label="${k === 'n' ? NUMBERS[i].word : SUITS[i].el}">${k === 'n' ? name(i) : elementSigil(SUITS[i].el)}</button>`;
      body.innerHTML = `<p class="lbl over">Build the card</p><h2>${esc(x.ask)}</h2><div class="dials"><i class="d-at" aria-hidden="true"></i><div class="d-ring rn" role="group" aria-label="Number">${NUMBERS.map((_, i) => item('n', i)).join('')}</div><div class="d-ring re" role="group" aria-label="Element">${SUITS.map((_, i) => item('e', i)).join('')}</div><div class="d-card"><span class="d-back" aria-hidden="true"></span></div></div>
        <p class="d-say" aria-live="polite"></p><button class="btn d-go">Turn the card</button>`;
      const box = body.querySelector<HTMLElement>('.dials')!, rings = { n: box.querySelector<HTMLElement>('.rn')!, e: box.querySelector<HTMLElement>('.re')! }, card = box.querySelector<HTMLElement>('.d-card')!;
      const draw = () => {
        for (const k of ['n', 'e'] as const) { rings[k].style.setProperty('--r', `${turned[k]}deg`); rings[k].querySelectorAll('button').forEach((b, i) => { b.classList.toggle('on', i === now[k]); b.setAttribute('aria-pressed', String(i === now[k])); }); }
        box.style.setProperty('--c', ELC[SUITS[now.e].el]); card.firstElementChild!.innerHTML = `<b>${name(now.n)}</b>${elementSigil(SUITS[now.e].el)}`; body.querySelector('.d-say')!.textContent = `${NUMBERS[now.n].word} · ${SUITS[now.e].el}`;
      };
      /** Turns a ring to one of its marks, the short way round. */
      const to = (k: 'n' | 'e', i: number) => { const s = 360 / size[k], want = -i * s; turned[k] = want + Math.round((turned[k] - want) / 360) * 360; now[k] = i; draw(); };
      let held: { id: number; k: 'n' | 'e'; from: number; was: number; moved: boolean } | null = null, dragged = false;
      const angle = (e: PointerEvent) => { const r = box.getBoundingClientRect(); return { a: (Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2) * 180) / Math.PI, d: Math.hypot(e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2) / (r.width / 2) }; };
      box.addEventListener('pointerdown', (e) => { dragged = false; if (locked || held) return; const { a, d } = angle(e); if (d < 0.46 || d > 1.06) return; held = { id: e.pointerId, k: d > 0.77 ? 'n' : 'e', from: a, was: turned[d > 0.77 ? 'n' : 'e'], moved: false }; });
      box.addEventListener('pointermove', (e) => {
        if (!held || e.pointerId !== held.id || locked) return; const { a } = angle(e); let by = a - held.from; by -= Math.round(by / 360) * 360;
        if (!held.moved) { if (Math.abs(by) < 6) return; held.moved = true; box.setPointerCapture(e.pointerId); rings[held.k].classList.add('held'); }
        held.was += by; held.from = a; turned[held.k] = held.was;
        const n = size[held.k], i = (((Math.round(-held.was / (360 / n)) % n) + n) % n); if (i !== now[held.k]) { now[held.k] = i; sfx.tap(); } draw();
      });
      const drop = (e: PointerEvent) => { if (!held || e.pointerId !== held.id) return; const h = held; held = null; if (!h.moved) return; dragged = true; window.setTimeout(() => { dragged = false; }); rings[h.k].classList.remove('held'); to(h.k, now[h.k]); };
      box.addEventListener('pointerup', drop); box.addEventListener('pointercancel', drop);
      box.addEventListener('click', (e) => { const b = (e.target as HTMLElement).closest<HTMLElement>('button'); if (!b || locked || dragged) return; sfx.tap(); to(b.dataset.k as 'n' | 'e', Number(b.dataset.i)); });
      body.querySelector('.d-go')!.addEventListener('click', () => {
        if (locked) return; const ok = now.n === right.n && now.e === right.e, made = `${SUITS[now.e].id}-${String(now.n + 1).padStart(2, '0')}`;
        to('n', right.n); to('e', right.e); card.innerHTML = cardImg(x.slug, true); box.classList.add('made', ok ? 'yes' : 'no'); sfx.turn(); body.querySelector('.d-say')!.textContent = title(x.slug);
        body.querySelectorAll<HTMLButtonElement>('.dials button, .d-go').forEach((b) => { b.disabled = true; });
        answered(x, ok, ok ? x.why : `You built the ${title(made)}. ${x.why}`, x.slug, card);
      });
      draw();
    },
    who(x) {
      // three things said of someone: the fewer you need, the more stars. One wrong guess is allowed, and it brings the next line
      let shown = 1, wrong = 0;
      body.innerHTML = `<p class="lbl over">Who is this?</p><div class="who-top"><div class="who-fig" data-n="1">${cardImg(x.slug, true)}</div><p class="who-stars" role="img"></p></div><ol class="who-said" aria-live="polite"></ol><div class="opts"></div>`; foot.innerHTML = '<button class="who-more lbl">Tell me more</button>';
      const fig = body.querySelector<HTMLElement>('.who-fig')!, stars = body.querySelector<HTMLElement>('.who-stars')!, list = body.querySelector<HTMLElement>('.who-said')!, more = foot.querySelector<HTMLButtonElement>('.who-more')!;
      const draw = () => { const n = 4 - shown; stars.innerHTML = [1, 2, 3].map((i) => `<i class="${i <= n ? 'on' : ''}">★</i>`).join(''); stars.setAttribute('aria-label', `Worth ${n} ${n === 1 ? 'star' : 'stars'}`); fig.dataset.n = String(shown); more.disabled = shown === 3; };
      const tell = () => { const li = document.createElement('li'); li.textContent = x.clues[shown - 1]; list.append(li); draw(); };
      const next = () => { if (shown >= 3) return; shown++; tell(); };
      more.addEventListener('click', () => { if (locked) return; sfx.turn(); next(); });
      options(x, (i, b) => {
        if (b.classList.contains('no')) return; const ok = i === x.a;
        if (!ok && !wrong) { wrong++; b.classList.add('no'); b.setAttribute('aria-disabled', 'true'); sfx.wrong(); next(); return; }
        b.classList.add(ok ? 'yes' : 'no'); body.querySelectorAll<HTMLElement>('.opt')[x.a].classList.add('yes'); fig.dataset.n = '4'; if (!ok) { stars.querySelectorAll('.on').forEach((s) => s.classList.remove('on')); stars.setAttribute('aria-label', 'No stars this time'); }
        if (ok && shown === 1 && firstTry.has(x)) keen++;
        answered(x, ok, ok && shown === 1 ? `At the very first clue. ${x.why}` : ok ? x.why : `It is the ${title(x.slug)}. ${x.why}`, x.slug, fig);
      });
      tell();
    },
    sort(x) {
      // One word or card at a time: drag it into the place it belongs to, or tap the place
      const todo = [...x.items]; let slips = 0, done = 0; const words = !x.items[0].img;
      body.classList.add(words ? 'g-pour' : 'g-sort');
      body.innerHTML = `<h2>${esc(x.ask)}</h2><div class="so-hand"><span class="so-item"></span></div><p class="teach small so-line" aria-live="polite">Drag it to its place, or tap the place.</p><div class="so-bins n${x.bins.length}">${x.bins.map((b, i) => `<button class="so-bin" data-k="${i}" style="${b.el ? `--c:${ELC[b.el]}` : ''}">${b.img ? `<span class="so-img">${cardImg(b.img)}<i></i></span>` : b.el ? elementSigil(b.el) : ''}<b>${esc(b.label)}</b>${b.note ? `<i class="so-note">${esc(b.note)}</i>` : ''}<span class="so-in"></span></button>`).join('')}</div>`;
      const hand = body.querySelector<HTMLElement>('.so-item')!, line = body.querySelector<HTMLElement>('.so-line')!, bins = [...body.querySelectorAll<HTMLElement>('.so-bin')];
      const next1 = () => { const it = todo[0]; hand.innerHTML = it.img ? cardImg(it.img, true) : `<span>${esc(it.label)}</span>`; hand.setAttribute('aria-label', it.label); hand.classList.remove('dealt'); void hand.offsetWidth; hand.classList.add('dealt'); if (it.img) line.textContent = it.label; };
      const drop = (k: number, at0?: At) => {
        if (locked || !todo.length) return; const it = todo[0], b = bins[k];
        if (it.bin !== k) { slips++; sfx.wrong(); b.classList.remove('no'); void b.offsetWidth; b.classList.add('no'); line.textContent = `Not there. Try ${x.bins.length === 2 ? 'the other one' : 'another'}.`; return; }
        const cup = b.querySelector('.so-img');
        if (cup) { const q = cup.getBoundingClientRect(), to = { x: q.left + q.width / 2, y: q.top + q.height * 0.55 }; fly(host, at0 ?? mid(hand), to, 'fx-word', `<span>${esc(it.label)}</span>`, 300); later(() => { spray(host, to, 'drop', 16, 62); }, still ? 0 : 270); sfx.pour(); }
        else spray(host, mid(b), 'gold', 9, 60);
        b.classList.remove('no', 'took'); void b.offsetWidth; b.classList.add('took'); b.querySelector('.so-in')!.insertAdjacentHTML('beforeend', it.img ? cardImg(it.img) : `<small>${esc(it.label)}</small>`); todo.shift(); done++;
        b.style.setProperty('--full', String(b.querySelectorAll('.so-in > *').length / x.items.filter((y) => y.bin === k).length));
        if (todo.length) { sfx.right(Math.min(8, done)); line.textContent = `${todo.length} left`; next1(); return; }
        hand.innerHTML = ''; line.textContent = 'All in place'; answered(x, slips < 2, slips < 2 ? x.why : `Two slips on the way, so this one comes back. ${x.why}`, x.cards[0] ?? it.img, b);
      };
      bins.forEach((b, k) => b.addEventListener('click', () => drop(k)));
      let from: { id: number; x: number; y: number; lift: number } | null = null, over = -1, last: At = { x: 0, y: 0 };
      const aim = (k: number) => { if (k === over) return; bins[over]?.classList.remove('aim'); over = k; bins[k]?.classList.add('aim'); };
      // The nearest place, from well outside it. With only two, leaning to one side is enough
      const near = (p: At) => {
        const top = bins[0].getBoundingClientRect().top;
        if (p.y < top - 40) return bins.length === 2 && Math.abs(p.x - from!.x) > 64 ? (p.x < from!.x ? 0 : 1) : -1;
        const far = bins.map((b) => { const m = mid(b); return Math.hypot(p.x - m.x, p.y - m.y); }); return far.indexOf(Math.min(...far));
      };
      hand.addEventListener('pointerdown', (e) => { if (locked || from) return; from = { id: e.pointerId, x: e.clientX, y: e.clientY, lift: e.pointerType === 'touch' ? 22 : 0 }; hand.setPointerCapture(e.pointerId); hand.classList.add('held'); });
      hand.addEventListener('pointermove', (e) => { if (!from || e.pointerId !== from.id) return; const dx = e.clientX - from.x, dy = e.clientY - from.y; if (over < 0 && Math.hypot(dx, dy) < 8) return; hand.style.transform = `translate(${dx}px, ${dy - from.lift}px) rotate(${Math.max(-9, Math.min(9, dx / 14))}deg)`; last = { x: e.clientX, y: e.clientY }; aim(near(last)); });
      const let1 = (e: PointerEvent) => { if (!from || e.pointerId !== from.id) return; from = null; const k = over, was = mid(hand); aim(-1); hand.classList.toggle('held', k >= 0 && todo[0]?.bin === k); hand.style.transform = ''; void hand.offsetWidth; hand.classList.remove('held'); if (e.type === 'pointerup' && k >= 0) drop(k, was); };
      hand.addEventListener('pointerup', let1); hand.addEventListener('pointercancel', let1);
      next1();
    },
    light(x) {
      // The card lies in the dark, and every true word lights it a little more
      let slips = 0, lit = 0;
      body.innerHTML = `<p class="lbl over">Strike the light</p><div class="li-card" style="--lit:0"><span class="li-fire" aria-hidden="true">${'<i></i>'.repeat(9)}</span>${face(x.slug)}</div><h2>${esc(title(x.slug))}</h2><p class="teach small" aria-live="polite">Three of these are true of it. Light them.</p><div class="li-words">${x.words.map((w, i) => `<button class="li-word" data-w="${esc(w)}" style="--i:${i}"><span>${esc(w)}</span></button>`).join('')}</div>`;
      const card = body.querySelector<HTMLElement>('.li-card')!, line = body.querySelector<HTMLElement>('.small')!;
      body.querySelectorAll<HTMLButtonElement>('.li-word').forEach((b) => b.addEventListener('click', () => {
        if (locked || b.disabled) return; const good = x.mine.includes(b.dataset.w!); b.disabled = true;
        if (!good) { slips++; b.classList.add('out'); sfx.wrong(); line.textContent = 'That one will not catch.'; return; }
        b.classList.add('on'); lit++; line.textContent = lit < 3 ? `${3 - lit} to go` : 'Burning bright'; sfx.flare();
        // a flame leaps from the word to the card, and the card catches
        const now = lit, to = mid(card), wait = still ? 0 : 330; spray(host, mid(b), 'spark', 8, 40); fly(host, mid(b), to, 'fx-flame', '', wait);
        later(() => { card.style.setProperty('--lit', String(now / x.mine.length)); card.classList.remove('caught'); void card.offsetWidth; card.classList.add('caught'); spray(host, to, 'spark', 12 + now * 8, 70 + now * 30); }, wait);
        if (lit < x.mine.length) { sfx.right(lit); return; }
        locked = true; later(() => answered(x, slips < 2, slips < 2 ? x.why : `Two would not catch, so this one comes back. ${x.why}`, x.slug, card), still ? 100 : 700);
      }));
    },
    cut(x) {
      // Words on ribbons: the false ones are cut, by a stroke across them or a tap
      let slips = 0, left = x.words.length - x.mine.length;
      body.innerHTML = `<p class="lbl over">Cut what is not true</p>${face(x.slug)}<h2>${esc(title(x.slug))}</h2><p class="teach small" aria-live="polite">Two do not belong. Swipe or tap them.</p><div class="cu-list">${x.words.map((w, i) => `<button class="cu" data-w="${esc(w)}" style="--i:${i}"><span class="cu-a">${esc(w)}</span><span class="cu-b" aria-hidden="true">${esc(w)}</span></button>`).join('')}</div>`;
      const line = body.querySelector<HTMLElement>('.small')!;
      const cut = (b: HTMLButtonElement, tilt = 9) => {
        if (locked || b.disabled) return;
        if (x.mine.includes(b.dataset.w!)) { slips++; sfx.wrong(); b.classList.remove('no'); void b.offsetWidth; b.classList.add('no'); line.textContent = `“${b.dataset.w}” is true. Leave it hanging.`; return; }
        b.disabled = true; b.classList.add('gone'); sfx.slash(); left--; { const q = b.getBoundingClientRect(), c = mid(b); edge(host, { x: q.left - 20, y: c.y + tilt }, { x: q.right + 20, y: c.y - tilt }, 'fx-blade', 420); spray(host, c, 'shard', 14, 90); } line.textContent = left ? 'One more to cut' : 'Only the truth is left';
        if (left) return; locked = true; body.querySelectorAll('.cu:not(.gone)').forEach((c) => c.classList.add('true'));
        later(() => answered(x, slips < 2, slips < 2 ? x.why : `Two true ones were cut at, so this one comes back. ${x.why}`, x.slug, body.querySelector<HTMLElement>('.q-card')), still ? 150 : 450);
      };
      // One stroke cuts one ribbon: the first it has run along far enough, wherever the stroke began
      const list = body.querySelector<HTMLElement>('.cu-list')!, all = [...list.querySelectorAll<HTMLButtonElement>('.cu')]; let id = -1, last: At | null = null, ran: number[] = [], cutNow = false;
      list.addEventListener('pointerdown', (e) => { if (id >= 0) return; id = e.pointerId; last = { x: e.clientX, y: e.clientY }; ran = all.map(() => 0); cutNow = false; });
      list.addEventListener('pointermove', (e) => {
        if (e.pointerId !== id || !last) return; const p = { x: e.clientX, y: e.clientY }; edge(host, last, p, 'fx-trail', 260);
        const y = (last.y + p.y) / 2, k = all.findIndex((b) => { const q = b.getBoundingClientRect(); return y >= q.top - 4 && y <= q.bottom + 4; });
        if (k >= 0) ran[k] += Math.abs(p.x - last.x); const tilt = Math.max(-16, Math.min(16, (last.y - p.y) * 2)); last = p;
        if (!cutNow && !locked && k >= 0 && !all[k].disabled && ran[k] > 56) { cutNow = true; cut(all[k], tilt); }
      });
      const end = (e: PointerEvent) => { if (e.pointerId === id) { id = -1; last = null; } }; list.addEventListener('pointerup', end); list.addEventListener('pointercancel', end); list.addEventListener('pointerleave', end);
      all.forEach((b) => b.addEventListener('click', (e) => { if (cutNow && e.detail) { cutNow = false; return; } cutNow = false; cut(b); }));
    },
    coins(x) {
      // A game of memory. Only forgetting counts as a slip: turning two coins that were both seen before, and do not match
      const tiles = shuffle(x.slugs.flatMap((s) => [{ s, w: false }, { s, w: true }]), Math.random), seen = new Set<number>(); let open: number[] = [], found = 0, slips = 0, shutNow: (() => void) | null = null;
      body.innerHTML = `<p class="lbl over">Turn the coins</p><p class="teach small" aria-live="polite">Find each card and its word.</p><div class="co-grid">${tiles.map((_, i) => `<button class="co" data-i="${i}" style="--i:${i}" aria-label="Coin ${i + 1}, face down"><span class="co-in"><span class="co-back"><svg viewBox="0 0 60 60" aria-hidden="true"><circle cx="30" cy="30" r="26"/><circle cx="30" cy="30" r="21"/><path d="M30 11L41.200 45.400L11.900 24.100H48.100L18.800 45.400Z"/></svg></span><span class="co-front"></span></span></button>`).join('')}</div>`;
      const line = body.querySelector<HTMLElement>('.small')!, all = [...body.querySelectorAll<HTMLElement>('.co')];
      const label = (i: number) => (tiles[i].w ? coinWord(tiles[i].s) : title(tiles[i].s));
      const shut = (i: number) => { all[i].classList.remove('open', 'no'); all[i].setAttribute('aria-label', `Coin ${i + 1}, face down`); later(() => { if (!all[i].classList.contains('open')) all[i].querySelector('.co-front')!.innerHTML = ''; }, still ? 0 : 300); };
      all.forEach((b, i) => b.addEventListener('click', () => {
        if (locked) return; shutNow?.(); if (b.classList.contains('open')) return;   // no need to wait for a wrong pair to close
        b.querySelector('.co-front')!.innerHTML = tiles[i].w ? `<b>${esc(coinWord(tiles[i].s))}</b>` : cardImg(tiles[i].s); b.classList.add('open'); b.setAttribute('aria-label', label(i)); open.push(i);
        if (open.length < 2) { sfx.turn(); line.textContent = label(i); return; }
        const [p, q] = open; open = []; line.textContent = `${label(p)}, and ${label(q)}`;
        if (tiles[p].s === tiles[q].s) { found++; for (const k of [p, q]) { all[k].classList.add('pair'); later(() => spray(host, mid(all[k]), 'gold', 14, 74), still ? 0 : 260); } sfx.coin(); if (found < x.slugs.length) { sfx.right(found); return; } answered(x, slips < 2, slips < 2 ? x.why : `You had seen those before, so the coins come back once more. ${x.why}`, x.slugs[0], body.querySelector<HTMLElement>('.co-grid')); return; }
        if (seen.has(p) && seen.has(q)) slips++; seen.add(p); seen.add(q); sfx.wrong(); for (const k of [p, q]) all[k].classList.add('no'); const close = () => { if (shutNow !== close) return; shutNow = null; shut(p); shut(q); }; shutNow = close; later(close, 1300);
      }));
    },
    lay(x) {
      // One card at a time, called by its place: drag it there, or tap the place. Two misses, and the place shows itself
      const todo = [...x.seats], slips = new Map<number, number>(), put = PLACES.map((_, k) => (x.set.includes(k) ? x.slugs[k] : '')); let done = 0;
      body.innerHTML = `${clothHtml({ slugs: put }, (k) => `Place ${PLACES[k].where}`, 'play10')}<div class="ly-hand"><span class="ly-card"></span><div><p class="lbl over">Lay the table</p><h2 class="ly-name" aria-live="polite"></h2><p class="teach small"></p></div></div>`;
      const box = body.querySelector<HTMLElement>('.cloth')!, hand = body.querySelector<HTMLElement>('.ly-card')!, name = body.querySelector<HTMLElement>('.ly-name')!, hint = body.querySelector<HTMLElement>('.ly-hand .small')!, seat = (k: number) => box.querySelector<HTMLElement>(`.k${k}`)!;
      x.set.forEach((k) => { (seat(k) as HTMLButtonElement).disabled = true; });
      const call = () => { const p = PLACES[todo[0]]; name.textContent = x.by === 'name' ? p.name : p.asks; hint.textContent = done ? `${todo.length} left` : 'Drag the card to its place, or tap the place.'; hand.innerHTML = cardImg(x.slugs[todo[0]]); hand.classList.remove('dealt'); void hand.offsetWidth; hand.classList.add('dealt'); };
      const lay = (k: number) => {
        if (locked || !todo.length) return; const want = todo[0], b = seat(k);
        if (k !== want) { const n = (slips.get(want) ?? 0) + 1; slips.set(want, n); sfx.wrong(); b.classList.remove('no'); void b.offsetWidth; b.classList.add('no'); hint.textContent = n > 1 ? `It goes ${PLACES[want].where}.` : 'Not that place. Try another.'; if (n > 1) seat(want).classList.add('hint'); return; }
        b.classList.remove('no', 'hint'); b.classList.add('full', 'laid10'); b.innerHTML = cardImg(x.slugs[k]); b.setAttribute('aria-label', `${PLACES[k].name}: ${title(x.slugs[k])}`); (b as HTMLButtonElement).disabled = true; todo.shift(); done++;
        if (todo.length) { sfx.right(done); call(); return; }
        locked = true; x.missed = [...slips.keys()]; const ok = !slips.size || (x.seats.length > 6 && slips.size < 3); hand.innerHTML = ''; hint.textContent = ''; name.textContent = 'Laid'; box.classList.add('all10'); body.querySelector('.ly-hand')!.classList.add('empty');
        later(() => answered(x, ok, ok ? x.why : `${slips.size === 1 ? 'One place comes' : `${slips.size} places come`} back at the end: ${x.missed!.slice(0, 2).map((y) => `${PLACES[y].name.toLowerCase()} is ${PLACES[y].where}`).join(', and ')}.`, x.slugs[k], b), still ? 200 : 650);
      };
      box.addEventListener('click', (e) => { const b = (e.target as HTMLElement).closest<HTMLElement>('.seat10'); if (b && !b.classList.contains('full')) lay(Number(b.dataset.k)); });
      let from: { id: number; x: number; y: number } | null = null, over = -1;
      /** The open place nearest to where the card is held, if it is near one at all. */
      const under = (px: number, py: number) => { const q = box.getBoundingClientRect(), h = q.height / 4.24; let best = -1, far = h * 0.8; SEATS.forEach(([a, c], k) => { if (seat(k).classList.contains('full')) return; const d = Math.hypot(px - q.left - a * h, py - q.top - c * h); if (d < far) { far = d; best = k; } }); return best; };
      const aim = (k: number) => { if (k === over) return; if (over >= 0) seat(over).classList.remove('aim'); over = k; if (k >= 0) seat(k).classList.add('aim'); };
      hand.addEventListener('pointerdown', (e) => { if (locked || from) return; from = { id: e.pointerId, x: e.clientX, y: e.clientY }; hand.setPointerCapture(e.pointerId); hand.classList.add('held'); });
      hand.addEventListener('pointermove', (e) => { if (!from || e.pointerId !== from.id) return; hand.style.transform = `translate(${e.clientX - from.x}px, ${e.clientY - from.y}px) scale(1.06)`; aim(under(e.clientX, e.clientY)); });
      const drop = (e: PointerEvent) => { if (!from || e.pointerId !== from.id) return; from = null; const k = over; aim(-1); hand.classList.toggle('held', k === todo[0]); hand.style.transform = ''; void hand.offsetWidth; hand.classList.remove('held');   // laid: the next card is in hand at once; else it glides back
        if (e.type === 'pointerup' && k >= 0) lay(k); };
      hand.addEventListener('pointerup', drop); hand.addEventListener('pointercancel', drop);
      call();
    },
    turn(x) {
      // the card lies on its side: drag it round, or tap it, until it fits what is said
      const side = Math.random() < 0.5 ? -90 : 90; let deg = side, held: { id: number; from: number; far: number } | null = null, dragged = false;
      body.innerHTML = `<p class="lbl over">Turn the card</p><p class="quote">“${esc(x.quote)}”</p><button class="tc-ring" aria-label="Turn ${esc(title(x.slug))}"><span class="tc-card q-card">${cardImg(x.slug, true)}</span></button><p class="tc-say lbl" aria-live="polite">Turn it to fit the words</p>`;
      foot.innerHTML = '<button class="btn tc-ok" disabled>That fits</button>';
      const ring = body.querySelector<HTMLElement>('.tc-ring')!, card = body.querySelector<HTMLElement>('.tc-card')!, line = body.querySelector<HTMLElement>('.tc-say')!, ok = foot.querySelector<HTMLButtonElement>('.tc-ok')!;
      const flat = () => Math.round(deg / 180) * 180, isRev = () => Math.abs(flat() / 180) % 2 === 1;
      const draw = () => { card.style.transform = `rotate(${deg}deg)`; };
      const rest = () => { deg = flat(); draw(); line.textContent = isRev() ? 'Reversed' : 'Upright'; ok.disabled = false; sfx.turn(); };
      const angle = (e: PointerEvent) => { const r = ring.getBoundingClientRect(); return (Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2) * 180) / Math.PI; };
      ring.addEventListener('pointerdown', (e) => { dragged = false; if (locked || held) return; held = { id: e.pointerId, from: angle(e), far: 0 }; ring.setPointerCapture(e.pointerId); });
      ring.addEventListener('pointermove', (e) => {
        if (!held || held.id !== e.pointerId || locked) return; const a = angle(e); let by = a - held.from; by -= Math.round(by / 360) * 360; held.from = a; held.far += Math.abs(by); if (held.far < 5) return;
        dragged = true; ring.classList.add('held'); deg += by; draw();
      });
      const drop = (e: PointerEvent) => { if (!held || held.id !== e.pointerId) return; held = null; ring.classList.remove('held'); if (dragged && !locked) rest(); };
      ring.addEventListener('pointerup', drop); ring.addEventListener('pointercancel', drop);
      ring.addEventListener('click', () => { if (dragged) { dragged = false; return; } if (locked) return; deg += deg % 180 ? 90 : 180; rest(); });
      ok.addEventListener('click', () => {
        if (locked) return; const good = isRev() === x.rev; if (!good) deg += 180; draw(); ring.classList.add(good ? 'yes' : 'no'); line.textContent = x.rev ? 'Reversed' : 'Upright';
        answered(x, good, x.why, x.slug, ring);
      });
      draw();
    },
    symbol(x) {
      const all = LORE[x.slug].symbols;
      body.innerHTML = `<h2>Tap ${esc(x.sym.name)}</h2><div class="q-card big" data-slug="${x.slug}"><div class="q-face">${cardImg(x.slug, true)}${all.flatMap((s) => s.at.map(([l, t, w, h]) => `<button class="spot" data-n="${esc(s.name)}" aria-label="${esc(s.name)}" style="left:${l * 100}%;top:${t * 100}%;width:${w * 100}%;height:${h * 100}%"></button>`)).join('')}</div></div><p class="nudge lbl" aria-live="polite"></p>`;
      const card = body.querySelector<HTMLElement>('.q-card')!, hint = body.querySelector<HTMLElement>('.nudge')!; let free = 1;
      const spots = [...body.querySelectorAll<HTMLElement>('.spot')], mine = spots.filter((s) => s.dataset.n === x.sym.name);
      card.addEventListener('click', (e) => {
        if (locked) return;
        const r = card.getBoundingClientRect(), px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height, key = e.detail === 0;
        const hit = key ? mine.includes(e.target as HTMLElement) : x.sym.at.some(([l, t, w, h]) => px >= l - 0.02 && px <= l + w + 0.02 && py >= t - 0.015 && py <= t + h + 0.015);
        // open ground costs nothing the first time: look again
        if (!hit && !(e.target as HTMLElement).closest('.spot') && free-- > 0) { hint.textContent = 'Not quite there. Look again.'; card.classList.remove('shake'); void card.offsetWidth; card.classList.add('shake'); return; }
        hint.textContent = ''; mine.forEach((s) => s.classList.add('lit')); card.classList.add('seen');
        answered(x, hit, x.sym.why, x.slug, card);
      });
    },
    swipe(x) {
      body.innerHTML = `<h2>Upright or reversed?</h2><p class="saying">${esc(x.text)}</p><div class="swipe">${face(x.slug, 'drag')}<span class="way l lbl">Reversed</span><span class="way r lbl">Upright</span></div>
        <div class="opts two"><button class="opt" data-rev="1"><span>‹ Reversed</span></button><button class="opt" data-rev="0"><span>Upright ›</span></button></div>`;
      const card = body.querySelector<HTMLElement>('.q-card')!, box = body.querySelector<HTMLElement>('.swipe')!;
      const choose = (rev: boolean) => {
        if (locked) return; const ok = rev === x.rev;
        card.classList.remove('held'); card.style.transform = ''; box.style.removeProperty('--s'); card.classList.toggle('rev', x.rev); sfx.turn();
        body.querySelectorAll<HTMLElement>('.opt').forEach((b) => { const r = b.dataset.rev === '1'; if (r === x.rev) b.classList.add('yes'); else if (r === rev) b.classList.add('no'); });
        answered(x, ok, x.why, x.slug, card);
      };
      body.querySelectorAll<HTMLElement>('.opt').forEach((b) => b.addEventListener('click', () => choose(b.dataset.rev === '1')));
      let from: { id: number; x: number; t: number } | null = null;
      card.addEventListener('pointerdown', (e) => { if (locked) return; from = { id: e.pointerId, x: e.clientX, t: performance.now() }; card.setPointerCapture(e.pointerId); card.classList.add('held'); });
      card.addEventListener('pointermove', (e) => { if (!from || e.pointerId !== from.id) return; const dx = e.clientX - from.x; card.style.transform = `translateX(${dx}px) rotate(${dx * 0.06}deg)`; box.style.setProperty('--s', String(Math.max(-1, Math.min(1, dx / 90)))); });
      const drop = (e: PointerEvent) => {
        if (!from || e.pointerId !== from.id) return; const dx = e.clientX - from.x, fast = Math.abs(dx) / (performance.now() - from.t) > 0.5; from = null;
        if (e.type === 'pointerup' && (Math.abs(dx) > 80 || (fast && Math.abs(dx) > 30))) choose(dx < 0);
        else { card.classList.remove('held'); card.style.transform = ''; box.style.removeProperty('--s'); }
      };
      card.addEventListener('pointerup', drop); card.addEventListener('pointercancel', drop);
    },
    order(x) {
      const right = [...x.slugs].sort(), put: string[] = [];
      body.innerHTML = `<h2>Lay the journey in order</h2><p class="teach small">Tap the card that comes first, then the next. Tap a laid card to take it back.</p><div class="slots">${right.map((_, i) => `<button class="slot" data-i="${i}" aria-label="Place ${i + 1}"><i>${i + 1}</i></button>`).join('')}</div><div class="hand">${x.slugs.map((s, i) => `<button class="opt h" data-s="${s}" style="--i:${i}" aria-label="${esc(title(s))}"><span class="hide">${cardImg(s)}</span><small>${esc(title(s))}</small></button>`).join('')}</div>`;
      const slots = [...body.querySelectorAll<HTMLElement>('.slot')], hand = [...body.querySelectorAll<HTMLElement>('.hand .opt')];
      const draw = () => {
        slots.forEach((el, i) => { el.innerHTML = put[i] ? `<span class="hide">${cardImg(put[i])}</span>` : `<i>${i + 1}</i>`; el.classList.toggle('full', !!put[i]); });
        hand.forEach((b) => b.classList.toggle('gone', put.includes(b.dataset.s!)));
      };
      hand.forEach((b) => b.addEventListener('click', () => {
        if (locked || put.includes(b.dataset.s!)) return; put.push(b.dataset.s!); sfx.tap(); draw();
        if (put.length < right.length) return;
        const ok = put.every((s, i) => s === right[i]);
        slots.forEach((el, i) => el.classList.add(put[i] === right[i] ? 'yes' : 'no'));
        answered(x, ok, x.why, right[0], body.querySelector<HTMLElement>('.slots'));
      }));
      slots.forEach((el, i) => el.addEventListener('click', () => { if (locked || !put[i]) return; put.splice(i, 1); sfx.tap(); draw(); }));
    },
    walk(x) {
      // A road that winds back and forth; each right tap brings the next card home, by changing places with the one there
      const right = [...x.slugs].sort(), n = right.length, cols = n > 6 ? (matchMedia('(min-width: 700px)').matches ? 5 : 4) : 3, rows = Math.ceil(n / cols), at = [...x.slugs], slips = new Set<string>(); let put = 0;
      const spot = (i: number) => { const row = Math.floor(i / cols), k = i % cols; return { x: ((row % 2 ? cols - 1 - k : k) + 0.5) / cols, y: (row + 0.5) / rows }; };
      const road = right.map((_, i) => { const p = spot(i), q = i ? spot(i - 1) : p, X = p.x * 100, Y = p.y * 100; if (!i) return ''; const from = `M${q.x * 100} ${q.y * 100}`, out = X > 50 ? 100 : 0; return from + (q.y === p.y ? `L${X} ${Y}` : `C${out} ${q.y * 100 + 8} ${out} ${Y - 8} ${X} ${Y}`); }).slice(1);
      body.innerHTML = `<h2>Walk the suit</h2><p class="w-say teach" aria-live="polite">The cards are out of order. Tap the Ace, then the Two, and so on up the road.</p>
        <div class="walk c${cols}" style="--cols:${cols};--rows:${rows}"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path class="w0" d="${road.join('')}"/>${road.map((d) => `<path class="w1" d="${d}"/>`).join('')}</svg>${x.slugs.map((s) => `<button class="w-card" data-s="${s}" aria-label="${esc(title(s))}"><span>${cardImg(s)}</span><i></i></button>`).join('')}</div>`;
      const box = body.querySelector<HTMLElement>('.walk')!, line = body.querySelector<HTMLElement>('.w-say')!, card = (s: string) => box.querySelector<HTMLElement>(`[data-s="${s}"]`)!;
      const draw = () => { at.forEach((s, i) => { const p = spot(i), b = card(s); b.style.left = `${p.x * 100}%`; b.style.top = `${p.y * 100}%`; b.classList.toggle('home', i < put); }); box.querySelectorAll('.w1').forEach((l, i) => l.classList.toggle('on', i < put - 1)); };
      box.addEventListener('click', (e) => {
        const b = (e.target as HTMLElement).closest<HTMLElement>('.w-card'); if (!b || locked) return; const s = b.dataset.s!, i = at.indexOf(s); if (i < put) return;
        if (s !== right[put]) { slips.add(right[put]); sfx.wrong(); b.classList.remove('no'); void b.offsetWidth; b.classList.add('no'); line.textContent = `Not that one yet. Look for the ${NUMBERS[Number(right[put].split('-')[1]) - 1].word}, and count the ${right[0].split('-')[0]}.`; return; }
        [at[put], at[i]] = [at[i], at[put]]; put++; b.classList.remove('no'); b.querySelector('i')!.textContent = put === 1 ? 'A' : String(put); line.textContent = STORY[s] ?? ''; line.classList.remove('new'); void line.offsetWidth; line.classList.add('new'); draw();
        if (put < n) { sfx.right(put); return; }
        locked = true; right.forEach((c, k) => card(c).style.setProperty('--n', String(k))); box.classList.add('walked');
        const ok = slips.size <= (n > 6 ? 2 : 1); later(() => answered(x, ok, ok ? x.why : `A few wrong turns, so this road comes back. ${x.why}`, right[n - 1], box, slips), still ? 400 : 1700);
      });
      draw();
    },
    wheel(x) {
      // The card in the middle belongs to one of the places round the rim. The right tap lights it; when all are lit the wheel turns
      const seats = WHEELS[x.of], n = seats.length, todo = [...x.slugs], slips = new Map<string, number>(); let done = 0;
      const at = (deg: number, q: number) => `${(100 + Math.sin((deg * Math.PI) / 180) * q).toFixed(2)} ${(100 - Math.cos((deg * Math.PI) / 180) * q).toFixed(2)}`, wide = 360 / n;
      const slice = (i: number) => { const a = (i - 0.5) * wide + 0.8, b = (i + 0.5) * wide - 0.8; return `M${at(a, 98)}A98 98 0 0 1 ${at(b, 98)}L${at(b, 60)}A60 60 0 0 0 ${at(a, 60)}Z`; };
      body.innerHTML = `<h2 class="wh-name" aria-live="polite"></h2><div class="wheel"><div class="wh-turn"><svg viewBox="0 0 200 200" aria-hidden="true">${seats.map((s, i) => `<path d="${slice(i)}" style="--c:${ELC[s.el]}" data-p="${s.slug}"/>`).join('')}</svg>
        ${seats.map((s, i) => `<button class="seat" data-s="${s.slug}" style="left:${50 + Math.sin((i * wide * Math.PI) / 180) * 39.5}%;top:${50 - Math.cos((i * wide * Math.PI) / 180) * 39.5}%;--c:${ELC[s.el]};--n:${i}"><i>${s.bare ? elementSigil(s.el) : s.glyph}</i><span>${cardImg(s.slug)}</span><b>${s.name}</b></button>`).join('')}</div><div class="wh-card"></div></div>`;
      const box = body.querySelector<HTMLElement>('.wheel')!, name = body.querySelector<HTMLElement>('.wh-name')!, mid = body.querySelector<HTMLElement>('.wh-card')!;
      const seat = (s: string) => box.querySelector<HTMLElement>(`.seat[data-s="${s}"]`)!;
      const light = (s: string) => { const b = seat(s), e = seats.find((y) => y.slug === s)!; b.classList.remove('no', 'hint'); b.classList.add('on'); b.setAttribute('aria-label', `${e.name}: ${title(s)}`); box.querySelector(`[data-p="${s}"]`)!.classList.add('on'); };
      seats.forEach((e) => { if (x.lit.includes(e.slug)) light(e.slug); else if (x.slugs.includes(e.slug)) box.querySelector(`[data-p="${e.slug}"]`)!.classList.add('open'); else { seat(e.slug).classList.add('shut'); (seat(e.slug) as HTMLButtonElement).disabled = true; } });
      const deal = () => { name.textContent = title(todo[0]); mid.innerHTML = cardImg(todo[0], true); };
      box.addEventListener('click', (e) => {
        const b = (e.target as HTMLElement).closest<HTMLElement>('.seat'); if (!b || locked || !todo.length || b.classList.contains('on')) return; const s = todo[0];
        if (b.dataset.s !== s) { const k = (slips.get(s) ?? 0) + 1; slips.set(s, k); sfx.wrong(); b.classList.remove('no'); void b.offsetWidth; b.classList.add('no'); if (k > 1) seat(s).classList.add('hint'); return; }   // two misses, and the place shows itself
        light(s); todo.shift(); done++;
        if (todo.length) { sfx.right(done); deal(); return; }
        locked = true; name.textContent = x.whole ? 'The whole wheel' : 'Lit'; mid.innerHTML = ''; box.classList.add('all'); if (x.whole) { box.classList.add('turning'); sfx.done(); }
        const ok = slips.size <= (x.slugs.length > 6 ? 2 : 0); x.missed = [...slips.keys()];
        later(() => answered(x, ok, ok ? x.why : `${slips.size === 1 ? 'One card comes' : `${slips.size} cards come`} back at the end: ${[...slips.keys()].map((y) => `${title(y)} is ${seats.find((z) => z.slug === y)!.name}`).join(', ')}.`, s, box), still ? 300 : box.classList.contains('turning') ? 2900 : 700);
      });
      deal();
    },
    pairs(x) {
      // never side by side with its card all the way down
      let words = shuffle(x.pairs, Math.random); if (words.filter((w, i) => w === x.pairs[i]).length > 1) words = [...x.pairs.slice(1), x.pairs[0]];
      body.innerHTML = `<h2>${esc(x.ask)}</h2><div class="pairs"><div class="p-l">${x.pairs.map(([s], i) => `<button class="opt h" data-k="${i}" style="--i:${i}" aria-label="${esc(title(s))}"><span>${cardImg(s)}</span></button>`).join('')}</div><div class="p-r">${words.map((w, i) => `<button class="opt" data-k="${x.pairs.indexOf(w)}" style="--i:${i + 2}"><span>${esc(w[1])}</span></button>`).join('')}</div></div>`;
      let held: HTMLElement | null = null, left = x.pairs.length, slips = 0;
      body.querySelectorAll<HTMLElement>('.pairs .opt').forEach((b) => b.addEventListener('click', () => {
        if (locked || b.classList.contains('yes')) return;
        if (!held || held.parentElement === b.parentElement) { held?.classList.remove('held'); held = held === b ? null : b; held?.classList.add('held'); sfx.tap(); return; }
        const a = held; held = null; a.classList.remove('held');
        if (a.dataset.k === b.dataset.k) { a.classList.add('yes'); b.classList.add('yes'); if (--left) sfx.right(x.pairs.length - left); else answered(x, slips < 2, slips < 2 ? x.why : `Two slips on the way, so this one comes back. ${x.why}`, x.pairs[0][0], body.querySelector<HTMLElement>('.p-l')); return; }
        slips++; sfx.wrong(); for (const el of [a, b]) { el.classList.add('no'); later(() => el.classList.remove('no'), 520); }
      }));
    },
  };

  // ---------- against the clock ----------
  function rush(slugs: string[], secs: number, what?: keyof typeof FEEDS) {
    const f = what && FEEDS[what];
    let leftMs = secs * 1000, last = 0, prev: string | undefined, over = false, fuel = f?.from ?? 0; bar.classList.add('clock'); if (f) { feed = f.draw(host, still); feed.set(fuel); host.classList.add('fed'); }
    runEl.textContent = '0'; runEl.classList.add('score');
    const ask = () => {
      const x = (o.speed?.turned ? quickTurned : quick)(slugs, Math.random, prev); prev = x.cards[0]; locked = false; delete host.dataset.ans; body.className = 'pl-body t-choice rush';
      body.innerHTML = `${x.slug ? face(x.slug, x.rev ? 'rev' : '') : ''}<h2>${esc(x.ask)}</h2><div class="opts"></div>`;
      options(x, (i, b) => {
        locked = true; const ok = i === x.a; of++;
        cards[x.cards[0]] = (cards[x.cards[0]] ?? false) || !ok;
        b.classList.add(ok ? 'yes' : 'no'); body.querySelectorAll<HTMLElement>('.opt')[x.a].classList.add('yes');
        if (f) { fuel = Math.max(0, Math.min(1, fuel + (ok ? f.gain : -f.loss))); if (fuel > 0.995) fuel = 1; feed?.set(fuel); if (ok) feed?.leap(); else feed?.slip(); }
        if (ok) { hits++; run++; best = Math.max(best, run); sfx.right(run); if (run % 5 === 0) o.weather(x.cards[0], body.querySelector('.q-card')); } else { run = 0; if (!f) leftMs -= 2000; sfx.wrong(); }   // so guessing does not pay
        runEl.textContent = String(hits); runEl.classList.toggle('hot', run >= 5);
        if (f?.fills && fuel >= 1) { over = won = true; sfx.done(); later(finishUp, still ? 500 : 1500); return; }   // full to the brim, or all ten coins ripe
        later(() => { if (!over) ask(); }, ok ? 260 : 950);
      });
      body.classList.add('in');
    };
    const tick = (ms: number) => {
      if (stopped || won) return;
      if (last && !document.hidden) {
        const by = Math.min(250, ms - last); leftMs -= by;
        // the fire grows hungrier as the round goes on
        if (what === 'fire' && !over) { fuel -= (by / 1000) * (0.025 + 0.025 * (1 - leftMs / (secs * 1000))); feed?.set(fuel); host.classList.toggle('embers', fuel < 0.22); if (fuel <= 0) leftMs = 0; }
      }
      last = ms;
      setBar(leftMs / (secs * 1000)); bar.classList.toggle('low', leftMs < 10000);
      if (leftMs <= 0) { won = what === 'fire' && fuel > 0; over = true; locked = true; later(finishUp, 500); return; }
      requestAnimationFrame(tick);
    };
    body.innerHTML = `<div class="ready"><p class="lbl over">${f?.name ?? 'Quick hands'}</p><h2>${secs} seconds</h2><p class="teach">${f?.how ?? 'Answer as many as you can. A slip costs you two seconds.'}</p></div>`; body.classList.add('in');
    say('', '', 'plain', 'Begin'); next = () => { next = null; foot.innerHTML = ''; ask(); requestAnimationFrame(tick); };
  }

  // ---------- leaving, and the keyboard ----------
  const leave = () => {
    if (!of && !cleared) { stop(); o.quit(); return; }
    if (host.querySelector('.ask-leave')) return;
    const box = document.createElement('div'); box.className = 'ask-leave'; box.setAttribute('role', 'alertdialog'); box.setAttribute('aria-label', 'Leave this lesson?');
    box.innerHTML = `<div><h2>Leave the table?</h2><p class="teach">This round will not be kept.</p><button class="btn stay">Keep going</button><button class="lbl bye">Leave</button></div>`;
    host.append(box); const stay = box.querySelector<HTMLButtonElement>('.stay')!; stay.focus();
    stay.addEventListener('click', () => box.remove()); box.querySelector('.bye')!.addEventListener('click', () => { stop(); o.quit(); });
  };
  host.querySelector('.pl-x')!.addEventListener('click', leave);
  const key = (e: KeyboardEvent) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const asking = host.querySelector('.ask-leave');
    if (e.key === 'Escape') { if (asking) asking.remove(); else leave(); return; }
    if (asking) return;
    const onButton = (e.target as HTMLElement).closest?.('button');
    if (e.key === 'Enter' && next && !onButton) { e.preventDefault(); next(); return; }
    if (locked) return;
    if (body.classList.contains('t-swipe') && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) body.querySelector<HTMLElement>(`.opt[data-rev="${e.key === 'ArrowLeft' ? 1 : 0}"]`)?.click();
    if (body.classList.contains('t-turn') && /^Arrow/.test(e.key)) { e.preventDefault(); body.querySelector<HTMLElement>('.tc-ring')!.click(); return; }
    const n = Number(e.key); if (n >= 1 && (body.classList.contains('t-choice') || body.classList.contains('t-who'))) body.querySelectorAll<HTMLElement>('.opt')[n - 1]?.click();
  };
  document.addEventListener('keydown', key);
  function stop() { stopped = true; timers.forEach(clearTimeout); document.removeEventListener('keydown', key); feed?.stop(); host.classList.remove('fed', 'embers'); }

  setBar(0);
  if (o.speed) rush(o.speed.slugs, o.speed.secs, o.speed.feed); else show(queue[0]);
  return stop;
}
