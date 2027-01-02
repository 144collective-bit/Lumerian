// Playing a lesson of the Tree: one step at a time, over the lamps. It looks and sounds like a lesson of the other courses (the
// styles are shared), and has rounds of its own: tapping a lamp, building the Tree, walking its paths, laying cards on them, and drawing a letter. A missed round
// comes back at the end until it is right.
import { sfx } from '../learn/sfx';
import { mid } from '../learn/fx';
import type { Kind, Result } from '../learn/state';
import { SCORED, joined, pathFig, shuffle, sphere, type Ex, type Opt } from './course';
import { LAID, PLACES, arcanum, climb, placeSvg, theCard } from './arcana';
import { CARRIES, FINAL_IDS, LETTERS, OF_NAME, cardOf, finalSvg, letterPic, letterSvg, letterTrace } from './letters';
import { FRAME, groundOf, hueOf, lampSvg, pillarSvg, signSvg, treeSvg, wingsSvg, worldHue, worldSvg } from './lamps';
import { askArt } from './ask';
import { FACTS, PILLARS, WORLDS, WORLD_IDS, SIDES, SUITS, cardName, court, slugOf } from './facts';
import { PATHS, SEPHIROTH } from '../cards';

export const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
export interface PlayOpts { host: HTMLElement; kind: Kind; id: string | null; rounds: Ex[]; done(r: Result): void; quit(): void }
const PRAISE = ['Yes', 'That’s it', 'Well seen', 'Exactly', 'You have it', 'Brightly done'];
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const TWICE = 'Two slips on the way, so this one comes back. ';

/** Starts a lesson in its host and returns a way to stop it. */
export function play(o: PlayOpts): () => void {
  const { host } = o, queue: Ex[] = [...o.rounds], total = queue.filter(SCORED).length, tried = new Set<Ex>(), timers: number[] = [];
  let at = 0, right = 0, of = 0, run = 0, best = 0, cleared = 0, locked = false, stopped = false, next: (() => void) | null = null, keys: ((e: KeyboardEvent) => void) | null = null;
  /** Each sphere and letter worked on, and whether it was missed. */
  const known: Record<string, boolean> = {}, note = (x: Ex, ok: boolean) => { const n = 'sp' in x ? x.sp : undefined; if (n) known[`sphere-${n}`] = (known[`sphere-${n}`] ?? false) || !ok; if ('lt' in x && x.lt) known[`letter-${x.lt}`] = (known[`letter-${x.lt}`] ?? false) || !ok; };
  const later = (fn: () => void, ms: number) => { timers.push(window.setTimeout(() => { if (!stopped) fn(); }, ms)); };
  host.innerHTML = `<div class="pl-top"><button class="pl-x" aria-label="Leave this lesson"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 4l12 12M16 4L4 16"/></svg></button>
      <div class="pl-bar" role="progressbar" aria-label="Progress" aria-valuemin="0" aria-valuemax="100"><i></i></div><span class="pl-run" aria-hidden="true"></span></div>
    <div class="pl-body" tabindex="-1"></div><div class="pl-foot" aria-live="polite"></div>`;
  const $ = <T extends Element = HTMLElement>(s: string) => host.querySelector<T>(s)!, body = $('.pl-body'), foot = $('.pl-foot'), bar = $('.pl-bar'), runEl = $('.pl-run');
  const setBar = (k: number) => { (bar.firstElementChild as HTMLElement).style.transform = `scaleX(${Math.max(0.02, Math.min(1, k))})`; bar.setAttribute('aria-valuenow', String(Math.round(k * 100))); };

  /** A few sparks in the lamp's own colour. */
  function sparks(from: Element, hue: string) {
    if (still) return; const p = mid(from), q = host.getBoundingClientRect(), box = document.createElement('div'); box.className = 'tl-sparks'; box.style.cssText = `left:${p.x - q.left}px;top:${p.y - q.top}px;--c:${hue}`;
    box.innerHTML = Array.from({ length: 12 }, (_, i) => `<i style="--a:${i * 30 + Math.random() * 18}deg;--d:${34 + Math.random() * 34}px"></i>`).join(''); host.append(box); later(() => box.remove(), 900);
  }
  function answered(x: Ex, ok: boolean, why: string, from?: Element | null, hue = '164,168,255') {
    locked = true; keys = null; host.dataset.ans = ok ? 'yes' : 'no';
    if (!tried.has(x)) { tried.add(x); of++; note(x, ok); if (ok) { right++; run++; best = Math.max(best, run); } else run = 0; }
    if (ok) { cleared++; sfx.right(Math.max(1, run)); if (from) sparks(from, hue); } else { sfx.wrong(); const last = queue[queue.length - 1]; queue.splice(queue.length - (last.t === 'teach' && last.of === 'reflect' ? 1 : 0), 0, x); }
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
  const optHtml = (p: Opt, i: number) => `<button class="opt" data-i="${i}" style="--i:${i}${p.lamp ? `;--c:${hueOf(p.lamp)}` : ''}"><span>${p.rune ? `${letterSvg(p.rune)}${p.bare ? `<i class="sr">${esc(p.label)}</i>` : esc(p.label)}` : p.card ? `<img src="tarot/${p.card}.webp" alt="${esc(p.label)}"/>` : `${p.lamp ? lampSvg(p.lamp) : p.sign ? signSvg(p.sign) : p.pillar ? pillarSvg(p.pillar) : p.world ? worldSvg(p.world) : p.letter ? letterSvg(OF_NAME[p.letter]) : ''}${esc(p.label)}`}</span></button>`;
  const lampEl = (n: number) => body.querySelector<SVGGElement>(`.tl-lamp[data-n="${n}"]`)!;
  /** Every lamp that can be pressed answers a tap, and the Enter and space keys. */
  const onLamp = (press: (n: number) => void) => body.querySelectorAll<SVGGElement>('.tl-lamp').forEach((g) => {
    g.addEventListener('click', () => press(Number(g.dataset.n)));
    g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); press(Number(g.dataset.n)); } });
  });
  const slip = (el: Element) => { el.classList.remove('slip'); void el.getBoundingClientRect(); el.classList.add('slip'); };
  /** Lights a lamp where it stands, and writes its name under it. */
  const light = (n: number, name = true) => { const g = lampEl(n); g.classList.remove('dark', 'glass', 'tint', 'gone'); g.classList.add('lit', 'new'); g.querySelector('.l-ball')!.setAttribute('fill', `url(#tl-lit${n})`); if (name) g.querySelector('.l-name')!.textContent = sphere(n).name; };

  /** One thing that belongs to a sphere: its sign, its strength and shadow, its four cards, or its archangel. */
  function partHtml(n: number, of: NonNullable<Extract<Ex, { t: 'teach' }>['of']>, title: string, text: string): string {
    const f = FACTS[n], half = (k: number, dark: boolean, small: string, head: string, line: string) => `<div class="k-half${dark ? ' dim' : ''}" style="--c:${groundOf(k)}">${lampSvg(k, dark ? 'tint' : 'lit')}<small class="lbl">${small}</small><b>${esc(head)}</b><p>${esc(line)}</p></div>`;
    const art = of === 'sign' ? `<div class="k-sign">${signSvg(f.sign)}</div>` : of === 'angel' ? `<div class="k-wings">${wingsSvg(n)}</div>`
      : of === 'reflect' ? `<div class="k-still">${lampSvg(n)}</div>` : of === 'cards' || of === 'court' ? `<div class="k-cards">${SUITS.map((s) => slugOf(of === 'court' ? court(n)!.rank : n, s)).map((s, i) => `<img src="tarot/${s}.webp" alt="${cardName(s)}" style="--k:${i - 1.5}"/>`).join('')}</div>` : '';
    const under = of === 'duo' ? `<div class="k-duo">${half(n, false, 'Strength', f.strength, f.strengthLine)}${half(n, true, 'Shadow', f.shadow || 'None', f.shadowLine)}</div>`
      : of === 'sides' ? `<div class="k-duo">${SIDES[n].map((x) => half(x.n, false, `Only ${sphere(x.n).name}`, x.head, x.line)).join('')}</div>` : '';
    const over = of === 'sides' ? SIDES[n].map((x) => sphere(x.n).name).join(' and ') : of === 'reflect' ? 'A question to carry with you' : of === 'angel' ? `The archangel of ${sphere(n).name}` : sphere(n).name;
    return `<div class="k-part" style="--c:${of === 'sides' ? 'var(--ub)' : groundOf(n)}">${art}<div class="k-txt"><p class="lbl over">${over}</p><h2>${esc(title)}</h2><p class="teach">${esc(text)}</p></div>${under}</div>`;
  }
  const VIEW: { [K in Ex['t']]: (x: Extract<Ex, { t: K }>) => void } = {
    teach(x) {
      if (x.sphere && x.of) body.innerHTML = partHtml(x.sphere, x.of, x.title, x.text);
      else if (x.sphere) { const s = sphere(x.sphere); body.innerHTML = `<div class="k-meet" style="--c:${hueOf(s.n)}"><span class="k-orb">${lampSvg(s.n)}</span><span class="k-where">${treeSvg({ base: 'dark', lit: [s.n] })}</span></div><p class="lbl over">Say “${esc(s.say)}”</p><h2>${esc(s.name)}<small>${esc(s.meaning)}</small></h2><p class="teach">${esc(x.text)}</p>`; }
      else if (x.path) { const [a, b] = climb(x.path), end = (n: number) => `<li style="--c:${hueOf(n)}">${lampSvg(n)}<span><b>${sphere(n).name}</b><small>${sphere(n).meaning}</small></span></li>`; body.innerHTML = `<div class="k-part k-one"><div class="k-holds"><img src="tarot/${cardOf(x.path)}.webp" alt="${esc(arcanum(x.path))}"/><span>${treeSvg({ ...pathFig([x.path]), names: [], runes: [x.path], rings: [x.path], bright: [x.path], label: `The path between ${sphere(a).name} and ${sphere(b).name}` })}</span></div><div class="k-txt"><p class="lbl over">The path of ${LETTERS[x.path].name}</p><h2>${esc(x.title)}</h2><ul class="k-ends">${end(a)}${end(b)}</ul><p class="teach">${esc(x.text)}</p></div></div>`; }
      else if (x.finals) body.innerHTML = `<div class="k-part k-one"><div class="k-fins" dir="rtl">${FINAL_IDS.map((k) => `<figure>${letterSvg(k)}${finalSvg(k, true)}<figcaption dir="ltr">${LETTERS[k].name}</figcaption></figure>`).join('')}</div><div class="k-txt"><h2>${esc(x.title)}</h2><p class="teach">${esc(x.text)}</p></div></div>`;
      else if (x.runes) body.innerHTML = `<div class="k-part k-one"><div class="k-row-l n${x.runes.length}" dir="rtl">${x.runes.map((k) => `<figure>${letterSvg(k, true)}<figcaption dir="ltr">${LETTERS[k].name}</figcaption></figure>`).join('')}</div><div class="k-txt"><h2>${esc(x.title)}</h2><p class="teach">${esc(x.text)}</p></div></div>`;
      else if (x.rune && x.holds) { const t = LETTERS[x.rune]; body.innerHTML = `<div class="k-part k-one"><div class="k-holds"><img src="tarot/${cardOf(x.rune)}.webp" alt="${esc(cardName(cardOf(x.rune)))}"/><span>${treeSvg({ ...pathFig([x.rune]), names: [], runes: [x.rune], rings: [x.rune], bright: [x.rune], label: `The path of ${t.name} on the Tree` })}</span></div><div class="k-txt"><p class="lbl over">What it carries</p><h2>${esc(x.title)}</h2><p class="teach">${esc(x.text)}</p><dl class="k-three"><div><dt>${CARRIES[t.kind]}</dt><dd>${signSvg(t.sign)}${t.of}</dd></div><div><dt>Number</dt><dd>${t.value}</dd></div><div><dt>Sound</dt><dd>${t.sound}</dd></div></dl></div></div>`; }
      else if (x.rune) body.innerHTML = `<div class="k-part k-one"><div class="k-meets">${letterPic(x.rune)}</div><div class="k-txt"><p class="lbl over">Say “${esc(LETTERS[x.rune].say)}”</p><h2>${esc(x.title)}</h2><p class="teach">${esc(x.text)}</p></div></div>`;
      else if (x.letter) { const ids = x.letter === 'all' ? WORLD_IDS : [x.letter]; body.innerHTML = `<div class="k-part k-one"><div class="k-letters${ids.length > 1 ? ' all' : ''}" dir="rtl" role="img" aria-label="${ids.map((k) => WORLDS[k].letter).join(', ')}">${ids.map((k) => `<b style="--w:${worldHue(k)}">${letterSvg(OF_NAME[k])}</b>`).join('')}</div><div class="k-txt"><h2>${esc(x.title)}</h2><p class="teach">${esc(x.text)}</p></div></div>`; }
      else if (x.card) body.innerHTML = `<div class="k-part k-one"><div class="k-card"><img src="tarot/${x.card}.webp" alt="${esc(cardName(x.card))}"/></div><div class="k-txt"><h2>${esc(x.title)}</h2><p class="teach">${esc(x.text)}</p></div></div>`;
      else body.innerHTML = `${x.fig ? `<div class="k-fig">${treeSvg({ ...x.fig, label: 'The Tree of Life' })}</div>` : ''}<h2>${esc(x.title)}</h2><p class="teach">${esc(x.text)}</p>`;
      sfx.turn(); say('', '', 'plain', 'Continue');
    },
    choice(x) {
      const pics = !!x.opts[0].card, bare = !!x.opts[0].bare, short = !pics && (!!x.card || x.opts.length === 2 || (x.opts.length === 4 && x.opts.every((p) => p.label.length <= 18 && !p.label.includes(' and '))));
      body.innerHTML = `${askArt(x, o.id?.split('-')[0] ?? null)}${x.card ? `<div class="k-fig asks"><img src="tarot/${x.card}.webp" alt="${esc(cardName(x.card))}"/></div>` : ''}${x.rune || x.final ? `<div class="k-big">${x.final ? finalSvg(x.final) : letterSvg(x.rune!)}</div>` : ''}${x.fig ? `<div class="k-fig small${x.lt ? ' onway' : ''}">${treeSvg({ ...x.fig, label: x.lt ? 'The Tree, with one path lit' : 'The Tree, with one lamp lit' })}</div>` : ''}${x.quote ? `<blockquote class="quote k-quote">${esc(x.quote)}</blockquote>` : ''}<h2>${esc(x.ask)}</h2><div class="opts ${pics ? 'imgs' : 'txts'}${short ? ' sq' : ''}${bare ? ' bare' : ''} n${x.opts.length}">${x.opts.map(optHtml).join('')}</div>`;
      const all = [...body.querySelectorAll<HTMLElement>('.opt')];
      const pick = (i: number) => { if (locked || !all[i]) return; all[i].classList.add(i === x.a ? 'yes' : 'no'); all[x.a].classList.add('yes'); answered(x, i === x.a, x.why, all[x.a], x.sp ? hueOf(x.sp) : undefined); };
      all.forEach((b, i) => b.addEventListener('click', () => pick(i)));
      keys = (e) => { const n = Number(e.key); if (n >= 1) pick(n - 1); };
    },
    /** Draws a letter: a finger follows each line, in any order, or its number is pressed and the line draws itself. */
    trace(x) {
      body.innerHTML = `<h2>${esc(x.ask)}</h2><div class="k-trace">${letterTrace(x.lt)}</div><p class="teach small k-how" aria-live="polite">Follow each line, or tap its number.</p>`;
      const svg = $<SVGSVGElement>('.rn-tr'), hue = LETTERS[x.lt].hue, ways = [...svg.querySelectorAll<SVGPathElement>('.tr-l')], light = [...svg.querySelectorAll<SVGPathElement>('.tr-m')], dots = [...svg.querySelectorAll<SVGGElement>('.tr-dot')];
      const long = ways.map((w) => w.getTotalLength()), at = long.map(() => 0), done = long.map(() => false);
      const set = (i: number, d: number) => { at[i] = d; light[i].style.strokeDashoffset = String(d > 0 ? long[i] - d : long[i] + 30); const p = ways[i].getPointAtLength(d); dots[i].style.transform = `translate(${p.x}px, ${p.y}px)`; };
      light.forEach((m, i) => { m.style.strokeDasharray = `${long[i]} ${long[i] + 60}`; set(i, 0); });
      const finish = (i: number) => {
        if (done[i] || locked) return; done[i] = true; set(i, long[i]); dots[i].classList.add('gone'); dots[i].removeAttribute('tabindex'); dots[i].setAttribute('aria-disabled', 'true'); ways[i].classList.add('gone');
        const n = done.filter(Boolean).length; if (n < done.length) { sfx.right(n); return; }
        svg.classList.add('whole'); $('.k-how').textContent = ''; answered(x, true, x.why, $('.k-trace'), hue);
      };
      let held: number | null = null, last: DOMPoint | null = null, moved = false, down: [number, number] = [0, 0];
      const spot = (e: PointerEvent) => new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM()!.inverse());
      const away = (i: number, d: number, p: DOMPoint) => { const q = ways[i].getPointAtLength(d); return Math.hypot(q.x - p.x, q.y - p.y); };
      /** The unfinished line whose light is nearest this point. */
      const nearest = (p: DOMPoint, within: number) => { const c = ways.map((_, i) => ({ i, d: done[i] ? Infinity : away(i, at[i], p) })).sort((a, b) => a.d - b.d)[0]; return c.d < within ? c.i : null; };
      const follow = (p: DOMPoint) => {
        if (held == null) held = nearest(p, 9); if (held == null) return; const i = held; let best = at[i], near = 13;
        for (let d = at[i]; d <= Math.min(long[i], at[i] + 20); d += 1.5) { const k = away(i, d, p); if (k < near) { near = k; best = d; } }
        if (best > at[i]) set(i, best); if (at[i] >= long[i] - 5) { finish(i); held = null; }
      };
      svg.addEventListener('pointerdown', (e) => { if (locked) return; last = spot(e); down = [e.clientX, e.clientY]; moved = false; held = nearest(last, 16); svg.setPointerCapture(e.pointerId); });
      svg.addEventListener('pointermove', (e) => {
        if (!last || locked) return; if (!moved && Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 6) return; moved = true; const to = spot(e), n = Math.max(1, Math.ceil(Math.hypot(to.x - last.x, to.y - last.y) / 3)), a = last;
        for (let k = 1; k <= n && !locked; k++) follow(new DOMPoint(a.x + ((to.x - a.x) * k) / n, a.y + ((to.y - a.y) * k) / n)); last = to;
      });
      const up = (e: PointerEvent) => { if (last && !moved && e.type === 'pointerup' && held != null) draw(held); last = null; held = null; };
      svg.addEventListener('pointerup', up); svg.addEventListener('pointercancel', up);
      /** Draws the rest of a line by itself. */
      const busy = new Set<number>(), draw = (i: number) => {
        if (done[i] || busy.has(i) || locked) return; if (still) { finish(i); return; } busy.add(i); const from = at[i], t0 = performance.now(), ms = Math.max(200, (long[i] - from) * 7);
        const step = (t: number) => { if (stopped || done[i]) return; const k = Math.min(1, (t - t0) / ms); if (k < 1) { set(i, Math.max(at[i], from + (long[i] - from) * k)); requestAnimationFrame(step); } else finish(i); }; requestAnimationFrame(step);
      };
      dots.forEach((g, i) => g.addEventListener('keydown', (e) => { if (e.key !== 'Enter' && e.key !== ' ') return; e.preventDefault(); e.stopPropagation(); draw(i); const to = dots.find((_, k) => k !== i && !done[k] && !busy.has(k)); to?.focus(); }));
      keys = (e) => { const n = Number(e.key); if (n >= 1 && n <= dots.length) draw(n - 1); };
    },
    tap(x) {
      body.innerHTML = `<h2>${esc(x.ask)}</h2><div class="k-fig press">${treeSvg({ ...x.fig, press: true, label: 'The Tree. Choose a lamp' })}</div>`;
      onLamp((n) => {
        if (locked) return; const ok = n === x.ok; if (!ok) { const g = lampEl(n); g.classList.add('wrong'); g.querySelector('.l-name')!.textContent = sphere(n).name; }
        light(x.ok); answered(x, ok, x.why, lampEl(x.ok).querySelector('.l-ball'), hueOf(x.ok));
      });
    },
    pairs(x) {
      let words = shuffle(x.pairs, Math.random); if (words.every((w, i) => w === x.pairs[i])) words = [...x.pairs.slice(1), x.pairs[0]];
      body.innerHTML = `<h2>${esc(x.ask)}</h2><div class="k-pairs"><div>${x.pairs.map((p, i) => `<button class="opt" data-k="${i}" style="--i:${i};--c:${p.lamp ? hueOf(p.lamp) : 'var(--ub)'}"><span>${p.lamp ? `${lampSvg(p.lamp)}${sphere(p.lamp).name}` : p.rune ? `${letterSvg(p.rune)}${LETTERS[p.rune].name}` : esc(p.l!)}</span></button>`).join('')}</div><div>${words.map((w, i) => `<button class="opt" data-k="${x.pairs.indexOf(w)}" style="--i:${i + 2}"><span>${esc(w.r)}</span></button>`).join('')}</div></div>`;
      let held: HTMLElement | null = null, left = x.pairs.length, slips = 0;
      body.querySelectorAll<HTMLElement>('.k-pairs .opt').forEach((b) => b.addEventListener('click', () => {
        if (locked || b.classList.contains('yes')) return;
        if (!held || held.parentElement === b.parentElement) { held?.classList.remove('held'); held = held === b ? null : b; held?.classList.add('held'); sfx.tap(); return; }
        const a = held; held = null; a.classList.remove('held');
        if (a.dataset.k === b.dataset.k) { a.classList.add('yes'); b.classList.add('yes'); if (--left) sfx.right(x.pairs.length - left); else answered(x, slips < 2, (slips < 2 ? '' : TWICE) + x.why, b); return; }
        slips++; sfx.wrong(); for (const el of [a, b]) { el.classList.add('no'); later(() => el.classList.remove('no'), 520); }
      }));
    },
    place(x) {
      const there = x.there ?? []; let left = [...x.lamps], held: number | null = null, slips = 0;
      const face = (n: number) => (x.by === 'name' ? sphere(n).name : x.by === 'planet' ? FACTS[n].planet : sphere(n).meaning);
      body.innerHTML = `<h2>${esc(x.ask)}</h2><div class="k-build"><div class="k-fig press">${treeSvg({ base: 'dark', lit: there, names: there, empty: x.lamps, paths: true, pillars: x.raise, worlds: x.fill, press: true, label: 'The Tree, with empty places' })}</div>
        <div class="k-tray${x.lamps.length > 9 ? ' many ten' : x.lamps.length > 5 ? ' many' : ''}" role="group" aria-label="Lamps to put in place">${x.lamps.map((n) => `<button class="k-chip" data-n="${n}" style="--c:${hueOf(n)}" aria-pressed="false">${x.by === 'planet' ? signSvg(FACTS[n].sign) : lampSvg(n)}<b>${face(n)}</b></button>`).join('')}</div></div><p class="sr k-line" aria-live="polite"></p>`;
      const svg = $<SVGSVGElement>('.k-build .tl'), line = $('.k-line'), chips = [...body.querySelectorAll<HTMLElement>('.k-chip')], chip = (n: number) => chips.find((c) => Number(c.dataset.n) === n)!;
      const hold = (n: number | null) => { held = n; chips.forEach((c) => { const on = Number(c.dataset.n) === n; c.classList.toggle('held', on); c.setAttribute('aria-pressed', String(on)); }); svg.classList.toggle('choosing', n != null); };
      const drop = (n: number, spot: number) => {
        if (locked || !left.includes(n) || !left.includes(spot)) return;
        if (n !== spot) { slips++; sfx.wrong(); slip(lampEl(spot)); line.textContent = 'Not there. Try another place.'; return; }
        left = left.filter((k) => k !== n); hold(null); light(n); chip(n).classList.add('gone'); chip(n).setAttribute('disabled', ''); line.textContent = `${sphere(n).name} is in place. ${left.length} left.`;
        PATHS.forEach((p, i) => { if ([p.from, p.to].includes(n) && ![p.from, p.to].some((k) => left.includes(k))) svg.querySelector(`[data-p="${i}"]`)!.classList.add('lit'); });
        x.raise?.forEach((k) => { if (!PILLARS[k].spheres.some((m) => left.includes(m))) svg.querySelector(`[data-col="${k}"]`)!.classList.add('strong'); });
        x.fill?.forEach((k) => { if (!WORLDS[k].spheres.some((m) => left.includes(m))) svg.querySelector(`[data-band="${k}"]`)!.classList.add('strong'); });
        const ball = lampEl(n).querySelector('.l-ball')!; if (left.length) { sfx.right(Math.min(8, x.lamps.length - left.length)); sparks(ball, hueOf(n)); } else answered(x, slips < 2, (slips < 2 ? '' : TWICE) + x.why, ball, hueOf(n));
      };
      onLamp((n) => { if (locked) return; if (held == null) { if (left.includes(n)) { slip($('.k-tray')); line.textContent = 'Choose a lamp first.'; } return; } drop(held, n); });
      // a lamp can be dragged to its place, or pressed and then its place pressed
      const spotAt = (cx: number, cy: number) => { const q = svg.getBoundingClientRect(), k = FRAME.w / q.width, px = (cx - q.left) * k, py = (cy - q.top) * k; const near = SEPHIROTH.map((s) => ({ n: s.n, d: Math.hypot(s.x - px, s.y - py) })).sort((a, b) => a.d - b.d)[0]; return near.d < 46 ? near.n : null; };
      chips.forEach((c) => {
        const n = Number(c.dataset.n); let from: [number, number] | null = null, moved = false;
        c.addEventListener('pointerdown', (e) => { if (locked) return; from = [e.clientX, e.clientY]; moved = false; c.setPointerCapture(e.pointerId); });
        c.addEventListener('pointermove', (e) => { if (!from || locked) return; const dx = e.clientX - from[0], dy = e.clientY - from[1]; if (!moved && Math.hypot(dx, dy) < 8) return; if (!moved) { moved = true; hold(n); c.classList.add('drag'); } c.style.transform = `translate(${dx}px, ${dy}px)`; const s = spotAt(e.clientX, e.clientY); svg.querySelectorAll('.over').forEach((g) => g.classList.remove('over')); if (s && left.includes(s)) lampEl(s).classList.add('over'); });
        const up = (e: PointerEvent) => { if (!from) return; from = null; c.classList.remove('drag'); c.style.transform = ''; svg.querySelectorAll('.over').forEach((g) => g.classList.remove('over')); if (moved && e.type === 'pointerup') { const s = spotAt(e.clientX, e.clientY); if (s) drop(n, s); hold(null); } };
        c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
        c.addEventListener('click', () => { if (locked || moved) { moved = false; return; } sfx.tap(); hold(held === n ? null : n); });
      });
    },
    walk(x) {
      let here = x.from, way = [x.from], slips = 0, lost = 0;
      body.innerHTML = `<h2>${esc(x.ask)}</h2>${x.via ? `<ol class="k-via">${x.via.map((k) => `<li data-k="${k}"><img src="tarot/${cardOf(k)}.webp" alt="${esc(arcanum(k))}"/></li>`).join('')}</ol>` : ''}<div class="k-fig press">${treeSvg({ base: 'glass', lit: [x.from], names: 'all', paths: true, press: true, label: 'The Tree. Walk along its paths' })}</div><p class="teach small k-steps" aria-live="polite"></p>`;
      const line = $('.k-steps'), mark = () => { body.querySelectorAll('.tl-lamp').forEach((g) => { const n = Number((g as SVGGElement).dataset.n); g.classList.toggle('here', n === here); g.classList.toggle('goal', !x.via && n === x.to && here !== x.to); }); body.querySelectorAll('.k-via li').forEach((e, i) => { e.classList.toggle('now', i === way.length - 1); e.classList.toggle('done', i < way.length - 1); }); };
      const left = () => { if (x.via) return `You are at ${sphere(here).name}. Where does ${theCard(x.via[way.length - 1])} lead?`; const k = x.most - way.length + 1; return `Tap a lamp that is joined to ${sphere(here).name}. ${k} step${k === 1 ? '' : 's'} left.`; };
      const reset = () => { here = x.from; way = [x.from]; body.querySelectorAll('.tl-beam.lit').forEach((g) => g.classList.remove('lit')); body.querySelectorAll<SVGGElement>('.tl-lamp').forEach((g) => { const n = Number(g.dataset.n); if (n !== x.from) { g.classList.remove('lit', 'new'); g.classList.add('glass'); g.querySelector('.l-ball')!.setAttribute('fill', 'url(#tl-glass)'); } }); mark(); };
      mark(); line.textContent = left();
      let busy = false;
      onLamp((n) => {
        if (locked || busy || n === here) return;
        if (x.via) { const [a, b] = climb(x.via[way.length - 1]), to = here === a ? b : a; if (n !== to) { slips++; lost++; sfx.wrong(); slip(lampEl(n)); line.textContent = joined(here).includes(n) ? `That path has another card. ${left()}` : `No path joins ${sphere(here).name} to ${sphere(n).name}. ${left()}`; if (lost > 1) lampEl(to).classList.add('goal'); return; } lost = 0; }
        const i = PATHS.findIndex((p) => (p.from === here && p.to === n) || (p.to === here && p.from === n));
        if (i < 0 || !joined(here).includes(n)) { slips++; sfx.wrong(); slip(lampEl(n)); line.textContent = `No path joins ${sphere(here).name} to ${sphere(n).name}. Try another lamp.`; return; }
        body.querySelector(`[data-p="${i}"]`)!.classList.add('lit'); light(n); here = n; way.push(n); mark();
        if (n === x.to) { line.textContent = ''; answered(x, slips < 2, (slips < 2 ? '' : TWICE) + x.why, lampEl(n).querySelector('.l-ball'), hueOf(n)); return; }
        if (way.length > x.most) { slips++; busy = true; sfx.wrong(); line.textContent = `That is ${x.most} steps, and you are not there yet. Back to ${sphere(x.from).name}.`; later(() => { busy = false; reset(); line.textContent = left(); }, still ? 900 : 1500); return; }
        sfx.right(way.length); line.textContent = left();
      });
    },
    /** Lays cards on their paths: a card is dragged to its place, or pressed and then its place pressed. */
    lay(x) {
      const order = shuffle(x.cards, Math.random), [top, foot] = x.part; let left = [...x.cards], held: (typeof left)[number] | null = null, slips = 0, lost = 0;
      body.innerHTML = `<h2>${esc(x.ask)}</h2><div class="k-build k-lay"><div class="k-fig press" style="--ar:${(FRAME.w / (foot - top)).toFixed(3)}">${treeSvg({ base: 'lit', paths: true, beams: [], marks: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], part: x.part, over: x.cards.map((k) => placeSvg(k)).join(''), label: 'Part of the Tree, with an empty place on each path' })}</div>
        <div class="k-hand" role="group" aria-label="Cards to lay">${order.map((k) => `<button data-k="${k}" aria-pressed="false"><img src="tarot/${cardOf(k)}.webp" alt="${esc(arcanum(k))}" draggable="false"/></button>`).join('')}</div></div><p class="teach small k-steps" aria-live="polite">Drag a card, or tap it and then its path.</p>`;
      const svg = $<SVGSVGElement>('.k-lay .tl'), line = $('.k-steps'), hand = [...body.querySelectorAll<HTMLElement>('.k-hand button')], cardEl = (k: string) => hand.find((c) => c.dataset.k === k)!, spot = (k: string) => svg.querySelector<SVGGElement>(`.ly[data-k="${k}"]`)!;
      x.cards.forEach((k) => { const [a, b] = climb(k); spot(k).setAttribute('aria-label', `The path between ${sphere(a).name} and ${sphere(b).name}`); });
      const hold = (k: typeof held) => { held = k; hand.forEach((c) => { const on = c.dataset.k === k; c.classList.toggle('held', on); c.setAttribute('aria-pressed', String(on)); }); svg.classList.toggle('choosing', k != null); };
      const drop = (k: NonNullable<typeof held>, on: string) => {
        if (locked || !left.includes(k) || !left.some((m) => m === on)) return;
        if (k !== on) { slips++; lost++; sfx.wrong(); slip(spot(on)); line.textContent = `Not there. ${arcanum(k)} joins two other lamps.`; if (lost > 1) spot(k).classList.add('hint'); return; }
        lost = 0; left = left.filter((m) => m !== k); hold(null); const g = spot(k), [a, b] = climb(k); g.classList.remove('hint'); g.classList.add('full'); g.removeAttribute('tabindex'); g.insertAdjacentHTML('beforeend', `<image href="tarot/${cardOf(k)}.webp" x="${-LAID.w / 2}" y="${-LAID.h / 2}" width="${LAID.w}" height="${LAID.h}" preserveAspectRatio="xMidYMid slice"/>`);
        svg.querySelector(`[data-p="${LETTERS[k].n}"]`)!.classList.add('lit'); cardEl(k).classList.add('gone'); cardEl(k).setAttribute('disabled', ''); line.textContent = `${arcanum(k)} joins ${sphere(a).name} and ${sphere(b).name}.`;
        if (left.length) { sfx.right(Math.min(8, x.cards.length - left.length)); sparks(g.querySelector('rect')!, LETTERS[k].hue); } else { line.textContent = ''; answered(x, slips < 2, (slips < 2 ? '' : TWICE) + x.why, g.querySelector('rect'), LETTERS[k].hue); }
      };
      const near = (cx: number, cy: number) => { const q = svg.getBoundingClientRect(), z = FRAME.w / q.width, px = (cx - q.left) * z, py = (cy - q.top) * z + top, d = left.map((k) => ({ k, d: Math.hypot(PLACES[k][0] - px, PLACES[k][1] - py) })).sort((a, b) => a.d - b.d)[0]; return d && d.d < 34 ? d.k : null; };
      svg.addEventListener('click', (e) => { if (locked) return; const k = near(e.clientX, e.clientY); if (!k) return; if (held == null) { slip($('.k-hand')); line.textContent = 'Choose a card first.'; return; } drop(held, k); });
      svg.querySelectorAll<SVGGElement>('.ly').forEach((g) => g.addEventListener('keydown', (e) => { if (e.key !== 'Enter' && e.key !== ' ') return; e.preventDefault(); e.stopPropagation(); if (held != null) drop(held, g.dataset.k!); else line.textContent = 'Choose a card first.'; }));
      hand.forEach((c) => {
        const k = c.dataset.k as NonNullable<typeof held>; let from: [number, number] | null = null, moved = false; const clear = () => svg.querySelectorAll('.over').forEach((g) => g.classList.remove('over'));
        c.addEventListener('pointerdown', (e) => { if (locked) return; from = [e.clientX, e.clientY]; moved = false; c.setPointerCapture(e.pointerId); });
        c.addEventListener('pointermove', (e) => { if (!from || locked) return; const dx = e.clientX - from[0], dy = e.clientY - from[1]; if (!moved && Math.hypot(dx, dy) < 8) return; if (!moved) { moved = true; hold(k); c.classList.add('drag'); } c.style.transform = `translate(${dx}px, ${dy}px) scale(.62)`; clear(); const s = near(e.clientX, e.clientY); if (s) spot(s).classList.add('over'); });
        const up = (e: PointerEvent) => { if (!from) return; from = null; c.classList.remove('drag'); c.style.transform = ''; clear(); if (moved && e.type === 'pointerup') { const s = near(e.clientX, e.clientY); if (s) drop(k, s); hold(null); } };
        c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
        c.addEventListener('click', () => { if (locked || moved) { moved = false; return; } sfx.tap(); hold(held === k ? null : k); });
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
    if (e.key === 'Enter' && next && !(e.target as Element).closest?.('button, [role=button]')) { e.preventDefault(); next(); return; }
    if (!locked) keys?.(e);
  };
  document.addEventListener('keydown', key);
  function stop() { stopped = true; document.removeEventListener('keydown', key); timers.forEach((t) => clearTimeout(t)); delete host.dataset.ans; }
  setBar(0); show(queue[0]);
  return stop;
}
