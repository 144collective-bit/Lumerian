// Playing an astrology lesson: one step at a time over the night sky. It looks and sounds like a lesson on the tarot
// Path (the styles are shared), but its rounds are about the wheel: choosing, matching, sorting, putting in order, and
// turning the ring by hand. A missed round comes back at the end until it is right.
import { elementSigil, sigilPath } from '../deck/sigils';
import { SIGNS } from '../correspondences';
import { sfx } from '../learn/sfx';
import { mid, spray } from '../learn/fx';
import type { Kind, Result } from '../learn/state';
import { ASPECTS, ORD, STEPS, quickHouse, DAYS_IN, EMBLEM, ORBS, PHASES, PLANETS, SCORED, elOf, modeOf, monthName, onEdge, quick, quickAsp, quickOrb, quickSky, shuffle, signName, signOfDay, type Ex, type Me, type Opt, type Step } from './course';
import { ASP_RGB, HOUSE_RGB, ORB_RGB, RISE_D, aspGl, aspSvg, moonRingSvg, orbSvg, phaseSvg } from './orbs';
import { FIGS, figSvg, joins } from './figures';
import { EL_RGB, ringSvg, topAt, turnFor } from './ring';

export const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
/** A sign's glyph, drawn in strokes. */
/** A planet's glyph, drawn in strokes. */
export const planetSvg = (name: string) => `<svg class="gl" viewBox="0 0 100 100" aria-hidden="true">${(sigilPath(name) ?? '').split(/(?=M)/).map((d) => `<path d="${d.trim()}"/>`).join('')}</svg>`;
export const glyphSvg = (i: number) => `<svg class="gl" viewBox="0 0 100 100" aria-hidden="true">${(sigilPath(SIGNS[i].name) ?? '').split(/(?=M)/).map((d) => `<path d="${d.trim()}"/>`).join('')}</svg>`;
export interface PlayOpts {
  host: HTMLElement; kind: Kind; id: string | null; rounds: Step[]; me: Me;
  /** A round against the clock, in place of the steps: quick questions on these signs for so many seconds. */
  speed?: { secs: number; signs: number[]; orbs?: number[]; sky?: boolean; asp?: boolean; hs?: boolean | 'all' };
  /** The learner gave a birthday: its sign is to be kept. */
  born(sign: number): void;
  done(r: Result): void; quit(): void;
}
const PRAISE = ['Yes', 'That’s it', 'Well seen', 'Exactly', 'You have it', 'Clear as the night'];
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const TWICE = 'Two slips on the way, so this one comes back. ';

/** Starts a lesson in its host and returns a way to stop it. */
export function play(o: PlayOpts): () => void {
  const { host, me } = o, queue: Step[] = [...o.rounds], total = queue.filter(SCORED).length, tried = new Set<Step>(), timers: number[] = [];
  let at = 0, right = 0, of = 0, run = 0, best = 0, cleared = 0, hits = 0, locked = false, stopped = false, next: (() => void) | null = null, keys: ((e: KeyboardEvent) => void) | null = null, cur: Ex | null = null;
  /** Each sign worked on, and whether it was missed. */
  const known: Record<string, boolean> = {}, note = (ok: boolean) => { const c = cur as { sg?: number; pl?: number; ph?: number; as?: number } | null, slug = c?.sg != null ? `sign-${c.sg}` : c?.pl != null ? `planet-${c.pl}` : c?.ph != null ? `phase-${c.ph}` : c?.as != null ? `aspect-${c.as}` : (c as { hs?: number } | null)?.hs != null ? `house-${(c as { hs?: number }).hs}` : null; if (slug) known[slug] = (known[slug] ?? false) || !ok; };
  const finishUp = () => { stop(); o.done({ id: o.id, kind: o.kind, right: o.speed ? hits : right, of, run: best, symbols: 0, cards: known }); };
  let quickly: ((ok: boolean) => void) | null = null;
  const later = (fn: () => void, ms: number) => { timers.push(window.setTimeout(() => { if (!stopped) fn(); }, ms)); };
  host.innerHTML = `<div class="pl-top"><button class="pl-x" aria-label="Leave this lesson"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 4l12 12M16 4L4 16"/></svg></button>
      <div class="pl-bar" role="progressbar" aria-label="Progress" aria-valuemin="0" aria-valuemax="100"><i></i></div><span class="pl-run" aria-hidden="true"></span></div>
    <div class="pl-body" tabindex="-1"></div><div class="pl-foot" aria-live="polite"></div>`;
  const $ = <T extends HTMLElement = HTMLElement>(s: string) => host.querySelector<T>(s)!, body = $('.pl-body'), foot = $('.pl-foot'), bar = $('.pl-bar'), runEl = $('.pl-run');
  const setBar = (k: number) => { (bar.firstElementChild as HTMLElement).style.transform = `scaleX(${Math.max(0.02, Math.min(1, k))})`; bar.setAttribute('aria-valuenow', String(Math.round(k * 100))); };

  function answered(step: Step, ok: boolean, why: string, from?: Element | null) {
    locked = true; keys = null; host.dataset.ans = ok ? 'yes' : 'no';
    if (!tried.has(step)) { tried.add(step); of++; note(ok); if (ok) { right++; run++; best = Math.max(best, run); } else run = 0; }
    if (ok) { cleared++; sfx.right(Math.max(1, run)); if (from && !still) spray(host, mid(from), 'gold', 12, 74); } else { sfx.wrong(); queue.push(step); }
    runEl.textContent = run >= 3 ? `${run} in a row` : ''; runEl.classList.toggle('hot', run >= 5); setBar(cleared / Math.max(1, total));
    say(ok ? PRAISE[(at + right) % PRAISE.length] : 'Not this time', why, ok ? 'yes' : 'no', ok ? 'Continue' : 'Got it');
  }
  function say(head: string, text: string, kind: 'yes' | 'no' | 'plain', label: string, then: () => void = advance) {
    foot.innerHTML = `<div class="fb ${kind}"><div class="fb-txt">${head ? `<b>${head}</b>` : ''}${text ? `<p>${esc(text)}</p>` : ''}</div><button class="btn go">${label}</button></div>`;
    next = then; const b = foot.querySelector<HTMLButtonElement>('.go')!; b.addEventListener('click', () => next?.()); if (kind !== 'plain' || label === 'Continue') b.focus({ preventScroll: true });
  }
  function advance() {
    next = null; at++; sfx.tap();
    if (at >= queue.length) { finishUp(); return; }
    show(queue[at]);
  }
  function show(step: Step) {
    const x = typeof step === 'function' ? step(me) : step;
    cur = x; locked = false; keys = null; delete host.dataset.ans; foot.innerHTML = ''; body.className = `pl-body w-play t-${x.t}`; body.scrollTop = 0;
    VIEW[x.t](x as never, step);
    body.classList.remove('in'); void body.offsetWidth; body.classList.add('in');
    if (x.t !== 'teach') body.focus({ preventScroll: true });
  }
  const optHtml = (p: Opt, i: number) => `<button class="opt${p.bare ? ' g' : ''}" data-i="${i}" style="--i:${i}${p.el ? `;--c:${EL_RGB[p.el]}` : ''}"${p.bare ? ` aria-label="${p.label}"` : ''}>${p.el ? `${elementSigil(p.el)}<b>${p.label}</b><small>${p.sub ?? ''}</small>` : p.bare ? (p.aspect != null ? aspGl(p.aspect) : p.phase != null ? phaseSvg(p.phase, { tight: true }) : p.planet ? planetSvg(p.planet) : glyphSvg(p.glyph!)) : p.sub ? `<b>${p.label}</b><small>${p.sub}</small>` : `<span${p.aspect != null ? ` class="as" style="--c:${ASP_RGB[p.aspect]}"` : ''}>${p.aspect != null ? aspGl(p.aspect) : p.glyph != null ? glyphSvg(p.glyph) : p.planet ? planetSvg(p.planet) : ''}${esc(p.label)}</span>`}</button>`;
  const chip = (label: string, glyph?: number, planet?: string, phase?: number, aspect?: number) => `<span${aspect != null ? ` class="as" style="--c:${ASP_RGB[aspect]}"` : ''}>${aspect != null ? aspGl(aspect) : phase != null ? phaseSvg(phase, { tight: true }) : glyph != null ? glyphSvg(glyph) : planet ? planetSvg(planet) : ''}${esc(label)}</span>`;
  const phchip = (k: number) => chip(PHASES[k % 8].name, undefined, undefined, k % 8);
  const achip = (k: number) => chip(ASPECTS[k].name, undefined, undefined, undefined, k);
  const hchip = (k: number) => `<span class="hs" style="--c:${HOUSE_RGB(k)}"><i class="hn">${k + 1}</i>${ORD[k]} house</span>`;
  const pchip = (k: number) => chip(PLANETS[k], undefined, PLANETS[k].toLowerCase());

  const VIEW: { [K in Ex['t']]: (x: Extract<Ex, { t: K }>, step: Step) => void } = {
    teach(x) {
      const top = x.moons ? `<div class="w-moons">${moonRingSvg(x.moons.length ? x.moons : undefined)}</div>` : x.cards ? `<div class="w-cards">${x.cards.map((s, i) => `<span style="--i:${i}">${glyphSvg(s)}<b>${signName(s)}</b><small>${EMBLEM[s]}</small></span>`).join('')}</div>` : x.fig ? `<div class="w-fig">${ringSvg(x.fig)}</div>`
        : x.art != null ? `<div class="w-art">${figSvg(x.art, { art: true, lines: true, field: true, label: `${EMBLEM[x.art]}, drawn over the stars of ${signName(x.art)}` })}</div>` : x.planet ? `<div class="w-big planet">${planetSvg(x.planet)}</div>`
        : x.orb != null ? `<div class="w-orb" style="--c:${ORB_RGB[x.orb]}">${orbSvg(x.orb, { field: true, label: `${PLANETS[x.orb]}, drawn as a disc` })}<span class="w-orb-g">${planetSvg(PLANETS[x.orb].toLowerCase())}</span></div>`
        : x.marks ? `<div class="w-marks n${x.marks.length}">${x.marks.map((m, i) => `<span style="--i:${i}">${m.n != null ? `<i class="hn sn">${m.n}</i>` : m.house != null ? `<i class="hn" style="--c:${HOUSE_RGB(m.house)}">${m.house + 1}</i>` : m.aspect != null ? `<i class="as" style="--c:${ASP_RGB[m.aspect]}">${aspGl(m.aspect)}</i>` : m.phase != null ? phaseSvg(m.phase, { tight: true }) : m.glyph != null ? glyphSvg(m.glyph) : m.planet ? planetSvg(m.planet) : `<svg class="gl" viewBox="0 0 100 100" aria-hidden="true">${m.d!.split(/(?=M)/).map((d) => `<path d="${d.trim()}"/>`).join('')}</svg>`}<b>${esc(m.b)}</b><small>${esc(m.s)}</small></span>`).join('')}</div>` : '';
      const lists = x.lists ? `<div class="w-lists">${x.lists.map(([name, items], k) => `<div class="${k ? 'over' : 'best'}"><p class="lbl">${esc(name)}</p><ul>${items.map((it) => `<li>${esc(it)}</li>`).join('')}</ul></div>`).join('')}</div>` : '';
      body.innerHTML = `${top}<h2>${esc(x.title)}</h2><p class="teach">${esc(x.text)}</p>${lists}`;
      sfx.turn(); say('', '', 'plain', 'Continue');
    },
    choice(x, step) {
      const kind = x.opts[0].el || x.opts[0].sub ? 'els' : x.opts[0].bare ? 'gls' : x.opts.length === 4 && x.opts.every((o) => o.label.length <= 12) ? 'txts sq' : 'txts';
      const top = x.big != null ? `<div class="w-big">${glyphSvg(x.big)}</div>` : x.bigP ? `<div class="w-big planet">${planetSvg(x.bigP)}</div>` : x.bigPh != null ? `<div class="w-big moon">${phaseSvg(x.bigPh, { label: 'The Moon, as it looks in this phase' })}</div>` : x.bigA != null ? `<div class="w-big asp">${aspSvg(x.bigA, { label: 'The glyph of an aspect' })}</div>` : x.trio ? `<div class="bs-slots on three"><span class="bs-slot">${pchip(x.trio[0])}</span><span class="bs-slot as" style="--c:${ASP_RGB[x.trio[1]]}">${achip(x.trio[1])}</span><span class="bs-slot">${pchip(x.trio[2])}</span></div>` : x.whole ? `<div class="bs-slots on three"><span class="bs-slot">${pchip(x.whole[0])}</span><span class="bs-slot">${chip(signName(x.whole[1]), x.whole[1])}</span><span class="bs-slot">${hchip(x.whole[2])}</span></div>` : x.htiles ? `<div class="bs-slots on"><span class="bs-slot">${pchip(x.htiles[0])}</span><i>in the</i><span class="bs-slot">${hchip(x.htiles[1])}</span></div>` : x.tiles ? `<div class="bs-slots on"><span class="bs-slot">${pchip(x.tiles[0])}</span><i>in</i><span class="bs-slot">${chip(signName(x.tiles[1]), x.tiles[1])}</span></div>` : x.fig ? `<div class="w-fig">${ringSvg(x.fig)}</div>` : x.stars != null ? `<div class="w-art small">${figSvg(x.stars, { lines: true, label: 'A pattern of stars, joined by lines' })}</div>` : x.quote ? `<blockquote class="w-quote"><p>${esc(x.quote)}</p></blockquote>` : '';
      body.innerHTML = `${top}<h2>${esc(x.ask)}</h2><div class="opts ${kind} n${x.opts.length}">${x.opts.map(optHtml).join('')}</div>`;
      const all = [...body.querySelectorAll<HTMLElement>('.opt')];
      const pick = (i: number) => { if (locked || !all[i]) return; all[i].classList.add(i === x.a ? 'yes' : 'no'); all[x.a].classList.add('yes'); if (quickly) quickly(i === x.a); else answered(step, i === x.a, x.why, all[x.a]); };
      all.forEach((b, i) => b.addEventListener('click', () => pick(i)));
      keys = (e) => { const n = Number(e.key); if (n >= 1) pick(n - 1); };
    },
    pairs(x, step) {
      let words = shuffle(x.pairs, Math.random); if (words.filter((w, i) => w === x.pairs[i]).length > 1) words = [...x.pairs.slice(1), x.pairs[0]];
      body.innerHTML = `<h2>${esc(x.ask)}</h2><div class="w-pairs"><div>${x.pairs.map(({ l }, i) => `<button class="opt${l.bare ? ' g' : ''}" data-k="${i}" style="--i:${i}"${l.bare ? ` aria-label="The glyph of ${l.label}"` : ''}>${l.bare ? glyphSvg(l.glyph!) : chip(l.label, l.glyph, l.planet, l.phase, l.aspect)}</button>`).join('')}</div><div>${words.map((w, i) => `<button class="opt" data-k="${x.pairs.indexOf(w)}" style="--i:${i + 2}"><span>${esc(w.r)}</span></button>`).join('')}</div></div>`;
      let held: HTMLElement | null = null, left = x.pairs.length, slips = 0;
      body.querySelectorAll<HTMLElement>('.w-pairs .opt').forEach((b) => b.addEventListener('click', () => {
        if (locked || b.classList.contains('yes')) return;
        if (!held || held.parentElement === b.parentElement) { held?.classList.remove('held'); held = held === b ? null : b; held?.classList.add('held'); sfx.tap(); return; }
        const a = held; held = null; a.classList.remove('held');
        if (a.dataset.k === b.dataset.k) { a.classList.add('yes'); b.classList.add('yes'); if (--left) sfx.right(x.pairs.length - left); else answered(step, slips < 2, (slips < 2 ? '' : TWICE) + x.why, b); return; }
        slips++; sfx.wrong(); for (const el of [a, b]) { el.classList.add('no'); later(() => el.classList.remove('no'), 520); }
      }));
    },
    sort(x, step) {
      const todo = [...x.items]; let slips = 0, done = 0;
      body.innerHTML = `<h2>${esc(x.ask)}</h2><div class="so-hand"><span class="so-item"></span></div><p class="teach small so-line" aria-live="polite">Tap where it belongs.</p>
        <div class="so-bins n${x.bins.length}">${x.bins.map((b, i) => `<button class="so-bin" data-k="${i}" style="${b.el ? `--c:${EL_RGB[b.el]}` : ''}">${b.el ? elementSigil(b.el) : ''}<b>${esc(b.label)}</b>${b.note ? `<i class="so-note">${esc(b.note)}</i>` : ''}<span class="so-in"></span></button>`).join('')}</div>`;
      const hand = $('.so-item'), line = $('.so-line'), bins = [...body.querySelectorAll<HTMLElement>('.so-bin')];
      const deal = () => { hand.innerHTML = chip(todo[0].label, todo[0].glyph, todo[0].planet); hand.classList.remove('dealt'); void hand.offsetWidth; hand.classList.add('dealt'); };
      const drop = (k: number) => {
        if (locked || !todo.length || !bins[k]) return; const it = todo[0], b = bins[k];
        if (it.bin !== k) { slips++; sfx.wrong(); b.classList.remove('no'); void b.offsetWidth; b.classList.add('no'); line.textContent = `Not there. Try ${x.bins.length === 2 ? 'the other one' : 'another'}.`; return; }
        if (!still) spray(host, mid(b), 'gold', 9, 60);
        b.classList.remove('no', 'took'); void b.offsetWidth; b.classList.add('took'); b.querySelector('.so-in')!.insertAdjacentHTML('beforeend', `<small>${esc(it.label)}</small>`); todo.shift(); done++;
        if (todo.length) { sfx.right(Math.min(8, done)); line.textContent = `${todo.length} left`; deal(); return; }
        hand.innerHTML = ''; line.textContent = 'All in place'; answered(step, slips < 2, (slips < 2 ? '' : TWICE) + x.why, b);
      };
      bins.forEach((b, k) => b.addEventListener('click', () => drop(k)));
      keys = (e) => { const n = Number(e.key); if (n >= 1) drop(n - 1); };
      deal();
    },
    order(x, step) {
      const mixed = shuffle(x.items, Math.random); if (mixed.every((v, i) => v === x.items[i])) mixed.reverse();
      body.innerHTML = `<h2>${esc(x.ask)}</h2><ol class="w-line${x.phases || x.aspects ? ' ph' : ''}${x.steps ? ' st' : ''}">${x.items.map((_, i) => `<li><i>${i + 1}</i></li>`).join('')}</ol><div class="w-ord">${mixed.map((s, i) => `<button class="opt" data-s="${s}" style="--i:${i}">${x.planets ? pchip(s) : x.phases ? phchip(s) : x.aspects ? achip(s) : x.steps ? `<b>${STEPS[s].name}</b>` : chip(signName(s), s)}</button>`).join('')}</div>${x.planets ? '<p class="teach small">Fastest first.</p>' : x.phases ? '<p class="teach small">Earliest first.</p>' : x.aspects ? '<p class="teach small">Narrowest first.</p>' : x.steps ? '<p class="teach small">First step first.</p>' : ''}`;
      let n = 0, slips = 0; const slots = [...body.querySelectorAll<HTMLElement>('.w-line li')];
      body.querySelectorAll<HTMLElement>('.w-ord .opt').forEach((b) => b.addEventListener('click', () => {
        if (locked || b.classList.contains('yes')) return;
        if (Number(b.dataset.s) !== x.items[n]) { slips++; sfx.wrong(); b.classList.add('no'); later(() => b.classList.remove('no'), 520); return; }
        b.classList.add('yes'); slots[n].innerHTML = x.planets ? `${pchip(x.items[n])}<small>${esc(ORBS[x.items[n]].round)}</small>` : x.phases ? phchip(x.items[n]) : x.aspects ? achip(x.items[n]) : x.steps ? `<b>${STEPS[x.items[n]].name}</b>` : chip(signName(x.items[n]), x.items[n]); slots[n].classList.add('on'); n++;
        if (n < x.items.length) sfx.right(n); else answered(step, slips < 2, (slips < 2 ? '' : TWICE) + x.why, slots[n - 1]);
      }));
    },
    build(x, step) {
      type Row = 'p' | 's' | 'h'; const face = (row: Row, k: number) => (x.three ? `<span><svg class="gl r3" viewBox="0 0 100 100" aria-hidden="true">${(row === 'h' ? RISE_D : sigilPath(row === 'p' ? 'sun' : 'moon') ?? '').split(/(?=M)/).map((d) => `<path d="${d.trim()}"/>`).join('')}</svg>${esc(signName(k))}</span>` : row === 'p' ? pchip(k) : row === 'h' || x.houses ? hchip(k) : chip(signName(k), k)), rows: Row[] = x.third ? ['p', 's', 'h'] : ['p', 's'];
      const tile = (row: Row, k: number, i: number) => `<button class="opt bs-t" data-row="${row}" data-k="${k}" style="--i:${i}">${face(row, k)}</button>`;
      body.innerHTML = `<h2>${x.three ? 'Find the three signs' : 'Build this sentence'}</h2><blockquote class="w-quote"><p>${esc(x.say)}</p></blockquote>
        <div class="bs-slots${x.third ? ' three' : ''}" aria-live="polite"><span class="bs-slot" data-row="p"><small class="lbl">${x.three ? 'Sun' : 'Planet'}</small></span>${x.third ? '' : `<i>${x.houses ? 'in the' : 'in'}</i>`}<span class="bs-slot" data-row="s"><small class="lbl">${x.three ? 'Moon' : x.houses ? 'House' : 'Sign'}</small></span>${x.third ? `<span class="bs-slot" data-row="h"><small class="lbl">${x.three ? 'Rising' : 'House'}</small></span>` : ''}</div>
        <div class="bs-rows${x.third ? ' three' : ''}"><div class="bs-row" role="group" aria-label="${x.three ? 'The Sun in which sign?' : 'Which planet?'}">${x.planets.map((k, i) => tile('p', k, i)).join('')}</div><div class="bs-row" role="group" aria-label="${x.three ? 'The Moon in which sign?' : x.houses ? 'In which house?' : 'In which sign?'}">${x.signs.map((k, i) => tile('s', k, i + 3)).join('')}</div>${x.third ? `<div class="bs-row" role="group" aria-label="${x.three ? 'Which sign is rising?' : 'In which house?'}">${x.third.map((k, i) => tile('h', k, i + 6)).join('')}</div>` : ''}</div>`;
      const got: Record<Row, number | null> = { p: null, s: null, h: null }, want: Record<Row, number | null> = { p: x.p, s: x.s, h: x.h ?? null }, tiles = [...body.querySelectorAll<HTMLElement>('.bs-t')];
      const check = () => {
        if (locked || rows.some((q) => got[q] == null)) return; const ok = rows.every((q) => got[q] === want[q]);
        tiles.forEach((b) => { const row = b.dataset.row as Row, k = Number(b.dataset.k); if (k === want[row]) b.classList.add('yes'); else if (k === got[row]) b.classList.add('no'); });
        // the right tiles are put in the slots, so the answer is seen built
        if (!ok) rows.forEach((q) => fill(q, want[q]!)); body.querySelector('.bs-slots')!.classList.add(ok ? 'on' : 'fixed');
        answered(step, ok, x.why, body.querySelector('.bs-slots'));
      };
      const fill = (row: Row, k: number) => { const slot = body.querySelector<HTMLElement>(`.bs-slot[data-row="${row}"]`)!; slot.innerHTML = face(row, k); slot.classList.remove('in'); void slot.offsetWidth; slot.classList.add('in'); };
      const pick = (b: HTMLElement | undefined) => {
        if (locked || !b) return; const row = b.dataset.row as Row, k = Number(b.dataset.k); got[row] = k; sfx.tap();
        tiles.forEach((q) => { if (q.dataset.row === row) { q.classList.toggle('held', q === b); q.setAttribute('aria-pressed', String(q === b)); } }); fill(row, k);
        if (rows.every((q) => got[q] != null) && !foot.querySelector('.go')) say('', '', 'plain', 'Check', check);
      };
      tiles.forEach((b) => b.addEventListener('click', () => pick(b)));
      keys = (e) => { const n = Number(e.key); if (n >= 1 && n <= tiles.length) pick(tiles[n - 1]); };
    },
    ring(x, step) {
      let rot = turnFor(x.from);
      body.innerHTML = `<h2>${esc(x.ask)}</h2><div class="tw"><button class="tw-b" data-d="-1" aria-label="Turn the wheel one sign anticlockwise"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>
        <div class="tw-ring" tabindex="0" role="slider" aria-label="The wheel. Turn it with the left and right arrow keys" aria-valuemin="1" aria-valuemax="12">${ringSvg({ ...x.fig, turn: rot })}${x.fig.names ? '<p class="tw-top" aria-hidden="true"><small class="lbl">At the top</small><b></b></p>' : ''}</div>
        <button class="tw-b" data-d="1" aria-label="Turn the wheel one sign clockwise"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button></div><p class="teach small">Drag the wheel, or use the arrows.</p>`;
      const ring = $('.tw-ring'), svg = ring.querySelector<SVGElement>('svg')!, named = ring.querySelector('.tw-top b');
      const set = (snap: boolean) => { if (snap) rot = 105 + 30 * Math.round((rot - 105) / 30); svg.style.setProperty('--rot', `${rot}deg`); const top = topAt(rot); ring.setAttribute('aria-valuenow', String(top + 1)); ring.setAttribute('aria-valuetext', `${signName(top)} at the top`); if (named) named.textContent = signName(top); };
      const step1 = (d: number) => { if (locked) return; svg.classList.add('snap'); rot += 30 * d; set(true); sfx.tap(); };
      const angle = (e: PointerEvent) => { const q = ring.getBoundingClientRect(); return (Math.atan2(e.clientY - q.top - q.height / 2, e.clientX - q.left - q.width / 2) * 180) / Math.PI; };
      let last: number | null = null;
      ring.addEventListener('pointerdown', (e) => { if (locked) return; last = angle(e); ring.setPointerCapture(e.pointerId); svg.classList.remove('snap'); ring.classList.add('held'); });
      ring.addEventListener('pointermove', (e) => { if (last == null || locked) return; const a = angle(e); rot += ((a - last + 540) % 360) - 180; last = a; set(false); });
      const drop = () => { if (last == null) return; last = null; ring.classList.remove('held'); svg.classList.add('snap'); set(true); };
      ring.addEventListener('pointerup', drop); ring.addEventListener('pointercancel', drop);
      body.querySelectorAll<HTMLElement>('.tw-b').forEach((b) => b.addEventListener('click', () => step1(Number(b.dataset.d))));
      keys = (e) => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); step1(e.key === 'ArrowLeft' ? -1 : 1); } };
      set(true);
      say('', '', 'plain', 'Check', () => {
        if (locked) return; drop();
        const top = topAt(rot), ok = x.ok.includes(top);
        // a wrong turn is put right, so the answer can be seen where it belongs
        if (!ok) { const want = x.ok.map((s) => { const d = ((turnFor(s) - rot + 540) % 360) - 180; return { s, d }; }).sort((a, b) => Math.abs(a.d) - Math.abs(b.d))[0]; svg.classList.add('snap'); rot += want.d; set(true); }
        const hit = svg.querySelector(`.zs[data-s="${topAt(rot)}"]`); svg.classList.add('picked'); hit?.classList.add('hot');
        answered(step, ok, x.why, ok ? svg.querySelector('.rg-mark') : null);
      });
    },
    stars(x) {
      const g = FIGS[x.sign]!, js = joins(g), name = signName(x.sign), [chief, star, what] = g.chief;
      body.innerHTML = `<h2>Join the stars of ${name}</h2><div class="js">${figSvg(x.sign, { field: true, label: `The stars of ${name}` })}<button class="js-next" aria-label="Join the next star"></button></div><p class="teach small js-line" aria-live="polite">Tap the star that glows.</p>`;
      const box = $('.js'), svg = box.querySelector<SVGElement>('svg')!, btn = $<HTMLButtonElement>('.js-next'), line = $('.js-line'), lit = new Set<number>(), dots = [...svg.querySelectorAll<SVGElement>('.fg-stars circle')], segs = [...svg.querySelectorAll<SVGElement>('.fg-join path')];
      // the stars in the order they are reached: the first of all, then the far end of every join that reaches a new star
      const order: number[] = []; for (const pair of js) for (const k of pair) if (!order.includes(k)) order.push(k);
      let n = 0;
      const aim = () => { const [sx, sy] = g.stars[order[n]]; btn.style.left = `${sx}%`; btn.style.top = `${sy}%`; dots.forEach((d, k) => d.classList.toggle('next', k === order[n])); };
      const tap = () => {
        if (n >= order.length) return; const s = order[n]; lit.add(s); dots[s].classList.add('on'); n++;
        js.forEach(([a, b], k) => { if (lit.has(a) && lit.has(b)) segs[k].classList.add('on'); });
        sfx.right(Math.min(8, n)); if (!still) spray(host, mid(dots[s]), 'gold', 5, 34);
        if (n < order.length) { line.textContent = s === chief && n > 1 ? `${star}: ${what}.` : `${order.length - n} to go`; aim(); return; }
        btn.remove(); dots.forEach((d) => d.classList.remove('next')); svg.classList.add('shown', 'done'); svg.setAttribute('aria-label', `${EMBLEM[x.sign]}, drawn over the stars of ${name}`);
        line.textContent = `${EMBLEM[x.sign]}. Its brightest star is ${star}, ${what}.`; sfx.done(); say('', '', 'plain', 'Continue');
      };
      btn.addEventListener('click', tap); aim(); btn.focus({ preventScroll: true });
      keys = (e) => { if ((e.key === ' ' || e.key === 'Enter') && n < order.length && document.activeElement !== btn) { e.preventDefault(); tap(); } };
    },
    born() {
      const days = (m: number) => Array.from({ length: DAYS_IN[m - 1] }, (_, i) => `<option>${i + 1}</option>`).join('');
      body.innerHTML = `<div class="w-fig">${ringSvg({ glyphs: true, els: true, sun: me.todayLon })}</div><h2>When is your birthday?</h2><p class="teach">Give the day and the month, and see where the Sun was. Only your sign is kept, not the date.</p>
        <div class="w-born"><label><span class="lbl">Day</span><select name="d">${days(1)}</select></label><label><span class="lbl">Month</span><select name="m">${Array.from({ length: 12 }, (_, i) => `<option value="${i + 1}">${monthName(i + 1)}</option>`).join('')}</select></label></div>`;
      const d = $<HTMLSelectElement>('select[name=d]'), m = $<HTMLSelectElement>('select[name=m]');
      m.addEventListener('change', () => { const was = Number(d.value); d.innerHTML = days(Number(m.value)); d.value = String(Math.min(was, DAYS_IN[Number(m.value) - 1])); });
      foot.innerHTML = `<div class="fb plain duo"><button class="btn go">Show my sign</button><button class="lbl skip">Skip this</button></div>`;
      next = null; foot.querySelector('.skip')!.addEventListener('click', advance);
      foot.querySelector('.go')!.addEventListener('click', () => {
        const month = Number(m.value), day = Number(d.value), s = signOfDay(month, day); me.sun = s; o.born(s);
        body.innerHTML = `<div class="w-fig">${ringSvg({ glyphs: true, els: true, modes: true, hot: [s], you: s })}</div><h2>Your Sun is in ${signName(s)}</h2><p class="teach">${signName(s)} is the ${modeOf(s).toLowerCase()} ${elOf(s).toLowerCase()} sign. ${onEdge(month, day) ? 'You were born just where one sign gives way to the next, so the year and the hour decide. Your birth details would settle it.' : 'From now on it is marked on your wheel.'}</p>`;
        body.classList.remove('in'); void body.offsetWidth; body.classList.add('in'); sfx.right(3); say('', '', 'plain', 'Continue');
      });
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
    const el = e.target as HTMLElement;
    if (e.key === 'Enter' && next && !el.closest?.('button, select')) { e.preventDefault(); next(); return; }
    if (!locked && el.tagName !== 'SELECT') keys?.(e);
  };
  document.addEventListener('keydown', key);
  function stop() { stopped = true; timers.forEach(clearTimeout); document.removeEventListener('keydown', key); }

  // ---------- against the clock ----------
  function rush(signs: number[], secs: number, orbs?: number[], sky?: boolean, asp?: boolean, hs?: boolean | 'all') {
    let leftMs = secs * 1000, last = 0, prev: number | undefined, over = false; bar.classList.add('clock'); runEl.textContent = '0'; runEl.classList.add('score');
    const ask = () => {
      const x = (hs ? quickHouse(Math.random, hs === 'all' ? [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11] : undefined, prev) : asp ? quickAsp(Math.random, prev) : sky ? quickSky(Math.random, prev) : orbs ? quickOrb(Math.random, orbs, prev) : quick(Math.random, signs, prev)) as Extract<Ex, { t: 'choice' }>; prev = hs ? x.hs : asp ? x.as : sky ? x.ph : orbs ? x.pl : x.sg; cur = x; locked = false; delete host.dataset.ans; body.className = 'pl-body w-play t-choice rush';
      VIEW.choice(x, x); body.classList.remove('in'); void body.offsetWidth; body.classList.add('in');
    };
    // an answer in this round is counted and the next question follows at once, with no word in between
    quickly = (ok) => {
      locked = true; keys = null; of++; note(ok);
      if (ok) { hits++; run++; best = Math.max(best, run); sfx.right(run); } else { run = 0; leftMs -= 2000; sfx.wrong(); }   // so guessing does not pay
      runEl.textContent = String(hits); runEl.classList.toggle('hot', run >= 5);
      later(() => { if (!over) ask(); }, ok ? 280 : 1000);
    };
    const tick = (ms: number) => {
      if (stopped) return;
      if (last && !document.hidden) leftMs -= Math.min(250, ms - last);
      last = ms; setBar(leftMs / (secs * 1000)); bar.classList.toggle('low', leftMs < 10000);
      if (leftMs <= 0) { over = true; locked = true; keys = null; later(finishUp, 500); return; }
      requestAnimationFrame(tick);
    };
    body.className = 'pl-body w-play t-teach'; body.innerHTML = `<div class="ready"><p class="lbl over">Quick hands</p><h2>${secs} seconds</h2><p class="teach">Answer as many as you can. A slip costs you two seconds.</p></div>`; body.classList.add('in');
    say('', '', 'plain', 'Begin', () => { next = null; foot.innerHTML = ''; ask(); requestAnimationFrame(tick); });
  }

  setBar(o.speed ? 1 : 0); if (o.speed) rush(o.speed.signs, o.speed.secs, o.speed.orbs, o.speed.sky, o.speed.asp, o.speed.hs); else show(queue[0]);
  return stop;
}
