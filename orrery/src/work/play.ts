// Playing a lesson of the Work: one step at a time, over the glass. It looks and sounds like a lesson of the other courses (the
// styles are shared). A missed question comes back at the end until it is right.
import { sfx } from '../learn/sfx';
import { mid } from '../learn/fx';
import type { Kind, Result } from '../learn/state';
import { SCORED, shuffle, type Ex, type Opt } from './course';
import { FACTS, PRINS, TEMPERS, isEl, nameOf } from './facts';
import { HUE, burnSvg, dropSvg, flaskSvg, hexSvg, mixHtml, royalHtml, signSvg, starSvg, trioHtml, turnHtml, wheelSmall, wheelSvg } from './vessels';

export const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
export interface PlayOpts { host: HTMLElement; kind: Kind; id: string | null; rounds: Ex[]; done(r: Result): void; quit(): void }
const PRAISE = ['Yes', 'That’s it', 'Well seen', 'Exactly', 'You have it', 'Finely done'];
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const TWICE = 'Two slips on the way, so this one comes back. ';

/** Starts a lesson in its host and returns a way to stop it. */
export function play(o: PlayOpts): () => void {
  const { host } = o, queue: Ex[] = [...o.rounds], total = queue.filter(SCORED).length, tried = new Set<Ex>(), timers: number[] = [];
  let at = 0, right = 0, of = 0, run = 0, best = 0, cleared = 0, locked = false, stopped = false, next: (() => void) | null = null, keys: ((e: KeyboardEvent) => void) | null = null;
  /** Each element, quality and principle worked on, and whether it was missed. */
  const known: Record<string, boolean> = {}, note = (x: Ex, ok: boolean) => { if (x.t === 'teach' || x.t === 'pairs') return; for (const k of [x.sp && `el-${x.sp}`, x.ql && `ql-${x.ql}`, x.pr && `pr-${x.pr}`]) if (k) known[k] = (known[k] ?? false) || !ok; };
  const later = (fn: () => void, ms: number) => { timers.push(window.setTimeout(() => { if (!stopped) fn(); }, ms)); };
  host.innerHTML = `<div class="pl-top"><button class="pl-x" aria-label="Leave this lesson"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 4l12 12M16 4L4 16"/></svg></button>
      <div class="pl-bar" role="progressbar" aria-label="Progress" aria-valuemin="0" aria-valuemax="100"><i></i></div><span class="pl-run" aria-hidden="true"></span></div>
    <div class="pl-body" tabindex="-1"></div><div class="pl-foot" aria-live="polite"></div>`;
  const $ = <T extends Element = HTMLElement>(s: string) => host.querySelector<T>(s)!, body = $('.pl-body'), foot = $('.pl-foot'), bar = $('.pl-bar'), runEl = $('.pl-run');
  const setBar = (k: number) => { (bar.firstElementChild as HTMLElement).style.transform = `scaleX(${Math.max(0.02, Math.min(1, k))})`; bar.setAttribute('aria-valuenow', String(Math.round(k * 100))); };

  /** A few sparks in the element's own colour. */
  function sparks(from: Element, hue: string) {
    if (still) return; const p = mid(from), q = host.getBoundingClientRect(), box = document.createElement('div'); box.className = 'tl-sparks'; box.style.cssText = `left:${p.x - q.left}px;top:${p.y - q.top}px;--c:${hue}`;
    box.innerHTML = Array.from({ length: 12 }, (_, i) => `<i style="--a:${i * 30 + Math.random() * 18}deg;--d:${34 + Math.random() * 34}px"></i>`).join(''); host.append(box); later(() => box.remove(), 900);
  }
  function answered(x: Ex, ok: boolean, why: string, from?: Element | null, hue = '150,244,206') {
    locked = true; keys = null; host.dataset.ans = ok ? 'yes' : 'no';
    if (!tried.has(x)) { tried.add(x); of++; note(x, ok); if (ok) { right++; run++; best = Math.max(best, run); } else run = 0; }
    if (ok) { cleared++; sfx.right(Math.max(1, run)); if (from) sparks(from, hue); } else { sfx.wrong(); queue.push(x); }
    runEl.textContent = run >= 3 ? `${run} in a row` : ''; runEl.classList.toggle('hot', run >= 5); setBar(cleared / Math.max(1, total));
    say(ok ? PRAISE[(at + right) % PRAISE.length] : 'Not this time', why, ok ? 'yes' : 'no', ok ? 'Continue' : 'Got it');
  }
  function say(head: string, text: string, kind: 'yes' | 'no' | 'plain', label: string) {
    foot.innerHTML = `<div class="fb ${kind}"><div class="fb-txt">${head ? `<b>${head}</b>` : ''}${text ? `<p>${esc(text)}</p>` : ''}</div><button class="btn go">${label}</button></div>`;
    next = advance; const b = $<HTMLButtonElement>('.pl-foot .go'); b.addEventListener('click', () => next?.()); b.focus({ preventScroll: true });
  }
  function advance() {
    next = null; at++; sfx.tap();
    if (at >= queue.length) { stop(); o.done({ id: o.id, kind: o.kind, right, of, run: best, symbols: 0, cards: known }); return; }
    show(queue[at]);
  }
  function show(x: Ex) {
    locked = false; keys = null; delete host.dataset.ans; foot.innerHTML = ''; body.className = `pl-body k-play t-${x.t}`; body.scrollTop = 0;
    VIEW[x.t](x as never);
    body.classList.remove('in'); void body.offsetWidth; body.classList.add('in');
    if (x.t !== 'teach') body.focus({ preventScroll: true });
  }
  const optHtml = (p: Opt, i: number, bare = false) => (bare && p.sign ? `<button class="opt" data-i="${i}" style="--i:${i}" aria-label="A triangle pointing ${p.sign === 'fire' || p.sign === 'air' ? 'up' : 'down'}${p.sign === 'air' || p.sign === 'earth' ? ', with a line across' : ''}"><span>${signSvg(p.sign)}</span></button>` : `<button class="opt" data-i="${i}" style="--i:${i}"><span>${p.el ? flaskSvg(p.el) : p.q ? dropSvg(p.q) : ''}${esc(p.label)}</span></button>`);

  const VIEW: { [K in Ex['t']]: (x: Extract<Ex, { t: K }>) => void } = {
    teach(x) {
      const words = `<h2>${esc(x.title)}</h2>${x.text ? `<p class="teach">${esc(x.text)}</p>` : ''}`;
      if (x.duo) { const d = FACTS[x.duo]; body.innerHTML = `<span class="w-one live" style="--c:${HUE[x.duo]}">${flaskSvg(x.duo)}</span>${words}<div class="k-duo" style="--c:${HUE[x.duo]}"><div class="k-half"><small>Too much</small><b>${esc(d.much)}</b></div><div class="k-half dim"><small>Too little</small><b>${esc(d.little)}</b></div></div>`; }
      else if (x.temper) { const d = TEMPERS[x.temper], c = HUE[x.temper]; body.innerHTML = `<span class="w-one live" style="--c:${c}">${flaskSvg(x.temper)}</span>${words}<div class="k-duo" style="--c:${c}"><div class="k-half"><small>Too much of</small><b>${d.humour}</b></div><div class="k-half dim"><small>The word today</small><b>${d.now}</b></div></div>`; }
      else if (x.mix) body.innerHTML = mixHtml(x.mix) + words;
      else if (x.turn) body.innerHTML = turnHtml(x.turn.from, x.turn.to, x.turn.q) + words;
      else if (x.burn) body.innerHTML = `<div class="w-pic w-burnt">${burnSvg(x.burn)}</div>${words}`;
      else if (x.trio) body.innerHTML = trioHtml(x.trio) + words;
      else if (x.royal) body.innerHTML = royalHtml(x.royal) + words;
      else if (x.pr) body.innerHTML = `<div class="w-meet"><span class="w-one live" style="--c:${HUE[x.pr]}">${flaskSvg(x.pr)}</span></div>${words}`;
      else if (x.signs) body.innerHTML = `<div class="w-pair">${x.signs.map((e) => `<figure style="--c:${HUE[e]}">${signSvg(e)}<figcaption>${nameOf(e)}</figcaption></figure>`).join('')}</div>${words}`;
      else if (x.draw) body.innerHTML = `<div class="w-draw ${x.draw}">${x.draw === 'six' ? hexSvg() : starSvg()}</div>${words}`;
      else if (x.el) body.innerHTML = `<div class="w-meet"><span class="w-one live" style="--c:${HUE[x.el]}">${flaskSvg(x.el)}</span>${isEl(x.el) && x.title === nameOf(x.el) ? `<span class="w-where">${wheelSmall({ base: 'dark', lit: [x.el] })}</span>` : ''}</div>${words}`;
      else body.innerHTML = `${x.fig ? `<div class="k-fig live${x.fig.words ? ' worded' : ''}">${wheelSvg({ ...x.fig, label: 'The wheel of four vessels' })}</div>` : ''}${words}`;
      sfx.turn(); say('', '', 'plain', 'Continue');
    },
    choice(x) {
      const short = !x.pics && x.opts.length === 4 && x.opts.every((p) => p.label.length <= 13), art = x.fig ? `<div class="k-fig small">${wheelSvg({ ...x.fig, label: 'The wheel of four vessels' })}</div>` : x.art ? `<div class="k-ask" aria-hidden="true">${'sign' in x.art ? `<span class="w-tile">${signSvg(x.art.sign)}</span>` : `<span class="w-one">${flaskSvg(x.art.el)}</span>`}</div>` : x.quote ? '' : x.sp === 'spirit' ? `<div class="k-ask" aria-hidden="true"><span class="w-one">${flaskSvg('spirit')}</span></div>` : x.pics ? '' : `<div class="k-ask" aria-hidden="true"><span class="w-one plain">${wheelSmall(x.pr ? { base: 'tint', prins: PRINS } : { base: 'lit' })}</span></div>`;
      body.innerHTML = `${art}${x.quote ? `<blockquote class="quote k-quote">${esc(x.quote)}</blockquote>` : ''}<h2>${esc(x.ask)}</h2><div class="opts txts${short || x.pics ? ' sq' : ''}${x.pics ? ' w-signs' : ''} n${x.opts.length}">${x.opts.map((p, k) => optHtml(p, k, x.pics)).join('')}</div>`;
      const all = [...body.querySelectorAll<HTMLElement>('.opt')];
      const pick = (i: number) => { if (locked || !all[i]) return; all[i].classList.add(i === x.a ? 'yes' : 'no'); all[x.a].classList.add('yes'); answered(x, i === x.a, x.why, all[x.a], x.sp || x.pr ? HUE[(x.sp ?? x.pr)!] : undefined); };
      all.forEach((b, i) => b.addEventListener('click', () => pick(i)));
      keys = (e) => { const n = Number(e.key); if (n >= 1) pick(n - 1); };
    },
    tap(x) {
      body.innerHTML = `<h2>${esc(x.ask)}</h2><div class="k-fig press live">${wheelSvg({ ...x.fig, press: true, label: 'The wheel. Choose a vessel, or the centre' })}</div>`;
      const at = (k: string) => body.querySelector<SVGGElement>(`[data-el="${k}"]`)!, name = (k: string) => { if (isEl(k)) at(k).querySelector('.w-name')!.textContent = nameOf(k); };
      const press = (k: string) => {
        if (locked) return; const ok = k === x.ok || k === x.also; if (!ok) { at(k).classList.add('wrong'); name(k); }
        const g = at(ok ? k : x.ok); for (const v of x.also ? [x.ok, x.also] : [x.ok]) { at(v).classList.remove('dark', 'glass', 'tint'); at(v).classList.add('lit', 'hot'); name(v); } if (x.sp === 'spirit') body.querySelector('.w-spirit')?.classList.add('on');
        answered(x, ok, x.why, g.querySelector('.w-name') ?? g, x.sp ? HUE[x.sp] : HUE.spirit);
      };
      body.querySelectorAll<SVGGElement>('.wh [role="button"]').forEach((g) => { const k = g.dataset.el!; g.addEventListener('click', () => press(k)); g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); press(k); } }); });
    },
    pairs(x) {
      let words = shuffle(x.pairs, Math.random); if (words.every((w, i) => w === x.pairs[i])) words = [...x.pairs.slice(1), x.pairs[0]];
      body.innerHTML = `<h2>${esc(x.ask)}</h2><div class="k-pairs${x.by === 'sign' ? ' signs' : ''}"><div>${x.pairs.map((p, i) => `<button class="opt" data-k="${i}" style="--i:${i};--c:${HUE[p.el]}"${x.by === 'sign' ? ` aria-label="Sign ${i + 1}: a triangle pointing ${p.el === 'fire' || p.el === 'air' ? 'up' : 'down'}${p.el === 'air' || p.el === 'earth' ? ', with a line across' : ''}"` : ''}><span>${x.by === 'sign' && isEl(p.el) ? signSvg(p.el) : `${flaskSvg(p.el)}${nameOf(p.el)}`}</span></button>`).join('')}</div><div>${words.map((w, i) => `<button class="opt" data-k="${x.pairs.indexOf(w)}" style="--i:${i + 2}"><span>${esc(w.r)}</span></button>`).join('')}</div></div>`;
      let held: HTMLElement | null = null, left = x.pairs.length, slips = 0;
      body.querySelectorAll<HTMLElement>('.k-pairs .opt').forEach((b) => b.addEventListener('click', () => {
        if (locked || b.classList.contains('yes')) return;
        if (!held || held.parentElement === b.parentElement) { held?.classList.remove('held'); held = held === b ? null : b; held?.classList.add('held'); sfx.tap(); return; }
        const a = held; held = null; a.classList.remove('held');
        if (a.dataset.k === b.dataset.k) { a.classList.add('yes'); b.classList.add('yes'); if (--left) sfx.right(x.pairs.length - left); else answered(x, slips < 2, (slips < 2 ? '' : TWICE) + x.why, b); return; }
        slips++; sfx.wrong(); for (const el of [a, b]) { el.classList.add('no'); later(() => el.classList.remove('no'), 520); }
      }));
    },
  };

  const leave = () => {
    if (!of && !cleared) { stop(); o.quit(); return; }
    if (host.querySelector('.ask-leave')) return;
    const box = document.createElement('div'); box.className = 'ask-leave'; box.setAttribute('role', 'alertdialog'); box.setAttribute('aria-label', 'Leave this lesson?');
    box.innerHTML = `<div><h2>Leave the lesson?</h2><p class="teach">This round will not be kept.</p><button class="btn stay">Keep going</button><button class="lbl bye">Leave</button></div>`;
    host.append(box); const stay = box.querySelector<HTMLButtonElement>('.stay')!; stay.focus();
    stay.addEventListener('click', () => box.remove()); box.querySelector('.bye')!.addEventListener('click', () => { stop(); o.quit(); });
  };
  $('.pl-x').addEventListener('click', leave);
  const key = (e: KeyboardEvent) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const asking = host.querySelector('.ask-leave');
    if (e.key === 'Escape') { if (asking) asking.remove(); else leave(); return; }
    if (asking) return;
    if (e.key === 'Enter' && next && !(e.target as Element).closest?.('button, [role=button]')) { e.preventDefault(); next(); return; }
    if (!locked) keys?.(e);
  };
  document.addEventListener('keydown', key);
  function stop() { stopped = true; document.removeEventListener('keydown', key); timers.forEach((t) => clearTimeout(t)); delete host.dataset.ans; }
  setBar(0); show(queue[0]);
  return stop;
}
