// The Deck: one card at a time on a pile, each in weather made from what it stands for. Swiping throws the
// top card aside and the next card's weather floods the page; scrolling down sets the card to one side and
// brings up its reading, its place on the wheel of the year and where its planet stands today.
import '@fontsource/cinzel/latin-400.css';
import '@fontsource/cinzel/latin-500.css';
import '@fontsource/cinzel/latin-600.css';
import '@fontsource/inter/latin-400.css';
import '@fontsource/inter/latin-500.css';
import '@fontsource/inter/latin-600.css';
import './deck.css';
import '../pageHeader.css';
import { cardInfo, treeWhy, type CardInfo } from '../cards';
import { DECK, SIGNS, BODIES, ELEMENT_QUALITIES, formatDegree, signOf, type Element } from '../correspondences';
import { cardText, cardTextReversed, BODY_TEXT, SIGN_TEXT } from '../lore';
import { geo, speed, type BodyId } from '../ephemeris';
import { Atmosphere, MATTER, type Signature, type Mode } from './atmosphere';
import { card as cardSize } from './scenes';
import { elementSigil, bodySigil, signSigil, constellation, dial, tree } from './sigils';
import type { Orb } from './orb';

const EVERY = DECK.map((c) => c.slug);
// arriving from the Tarot page with ?g=wands (or major, cups, swords, pentacles) deals only that part of the pack
const group = new URLSearchParams(location.search).get('g') ?? '', inGroup = EVERY.filter((s) => s.startsWith(group + '-'));
const SLUGS = inGroup.length && (!EVERY.includes(location.hash.slice(1)) || inGroup.includes(location.hash.slice(1))) ? inGroup : EVERY;

/** What each planet brings to a card's weather: the colour of its light, its pace, and how it moves alone. */
const PLANET: Partial<Record<BodyId, { tint: string; tempo: number; mode: Mode; element: Element }>> = {
  sun: { tint: '255,200,96', tempo: 1, mode: 'Fixed', element: 'Fire' },
  moon: { tint: '200,214,255', tempo: 0.8, mode: 'Mutable', element: 'Water' },
  mercury: { tint: '236,222,150', tempo: 1.7, mode: 'Mutable', element: 'Air' },
  venus: { tint: '140,232,170', tempo: 0.9, mode: 'Fixed', element: 'Earth' },
  mars: { tint: '255,64,36', tempo: 1.35, mode: 'Cardinal', element: 'Fire' },
  jupiter: { tint: '120,136,255', tempo: 0.7, mode: 'Mutable', element: 'Air' },
  saturn: { tint: '150,128,214', tempo: 0.45, mode: 'Fixed', element: 'Earth' },
  uranus: { tint: '150,232,236', tempo: 1.2, mode: 'Mutable', element: 'Air' },
  neptune: { tint: '90,124,255', tempo: 0.6, mode: 'Mutable', element: 'Water' },
  pluto: { tint: '190,130,150', tempo: 0.5, mode: 'Fixed', element: 'Fire' },
};
const CLASSIC: BodyId[] = ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn'];

/** sign: the card's own sign, or for a court card the sign most of its thirty degrees lie in. */
interface Entry { slug: string; info: CardInfo; element: Element; mode: Mode; sign?: number; sig: Signature }
function entry(slug: string): Entry {
  const info = cardInfo(slug), p = info.body ? PLANET[info.body] : undefined;
  const signIx = info.sign ?? (info.kind === 'court' && info.range ? Math.floor(((info.range[0] + 20) % 360) / 30) : undefined), sign = signIx != null ? SIGNS[signIx] : null;
  const element = info.element ?? sign?.element ?? p?.element ?? 'Fire';
  const mode: Mode = info.kind === 'page' ? 'Fixed' : sign?.modality ?? p?.mode ?? 'Cardinal';
  const n = Number(slug.split('-')[1]), major = slug.startsWith('major');
  const force = major ? 8 : n === 1 ? 5 : n === 11 ? 4 : n > 11 ? 7 : n;
  return { slug, info, element, mode, sign: signIx, sig: { element, planet: p?.tint ?? null, tempo: p?.tempo ?? 1, mode, force, special: major ? n : n > 10 ? 100 + n : null } };
}

const $ = <T extends HTMLElement | SVGElement = HTMLElement>(s: string) => document.querySelector<T>(s)!;
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const mod = (a: number, n: number) => ((a % n) + n) % n;
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

const cards = SLUGS.map(entry);
const root = document.documentElement, stack = $<HTMLElement>('.stack'), read = $<HTMLElement>('.read');
const atmo = new Atmosphere($<HTMLCanvasElement>('.atmo'));
const wantIndex = location.hash === '#index';
let cur = Math.max(0, SLUGS.indexOf(location.hash.slice(1))), reversed = false, orb: Orb | null = null, showing = 0;

// ---- the pile --------------------------------------------------------------------------------------------
stack.innerHTML = cards.map((c, i) => `<div class="card" data-i="${i}" style="--r:${((i * 37) % 9) - 4}"><div class="face"><img data-hd="tarot/hd/${c.slug}.webp" data-low="tarot/${c.slug}.webp" alt="${esc(c.info.card.title)}" draggable="false"/></div></div>`).join('');
const els = [...stack.querySelectorAll<HTMLElement>('.card')];
// offline, or on a slow line that drops it, an HD face that will not load falls back to the ordinary card, which the
// offline worker always keeps
stack.addEventListener('error', (e) => {
  const im = e.target as HTMLImageElement, low = im.dataset?.low;
  if (im.tagName === 'IMG' && low && !im.src.endsWith(low)) im.src = low;
}, true);
// a card without a large picture yet shows its small one
stack.querySelectorAll('img').forEach((im) => im.addEventListener('error', () => { if (im.dataset.low) { im.src = im.dataset.low; delete im.dataset.low; } }));

// the sharp picture of the card on top comes at once; those behind it and either side show their small ones until the
// page has loaded, so on a slow connection the first card is not kept waiting
let settled = document.readyState === 'complete';
if (!settled) window.addEventListener('load', () => { settled = true; window.setTimeout(place, 400); }, { once: true });

function place() {
  els.forEach((el, i) => {
    const d = mod(i - cur, cards.length);
    el.dataset.d = d === cards.length - 1 ? 'gone' : String(Math.min(d, 3));
    // only the cards near the top of the pile have their pictures fetched
    const im = el.firstElementChild!.firstElementChild as HTMLImageElement;
    const near = d <= 2 || d >= cards.length - 2;
    if (im.dataset.hd && (d === 0 || (settled && near))) { im.src = im.dataset.hd; delete im.dataset.hd; }
    else if (near && !im.getAttribute('src') && im.dataset.low) im.src = im.dataset.low;
    el.style.zIndex = String(cards.length - d);
    el.classList.toggle('rev', d === 0 && reversed);
    el.setAttribute('aria-hidden', String(d !== 0));
  });
}

/** Tells the weather where the card is, so the light pools behind it and the flood starts there. */
function aim() {
  const r = stack.getBoundingClientRect();
  atmo.cx = (r.left + r.width / 2) / innerWidth; atmo.cy = (r.top + r.height / 2) / innerHeight;
  cardSize.w = r.width; cardSize.h = r.height;
}

// ---- what stands around the card ---------------------------------------------------------------------------
function nameHtml({ info }: Entry) {
  const words = (reversed ? info.reversed : info.upright).split(' · ');
  return `<p class="num lbl"><span>${esc(info.card.numeral)}</span>${reversed ? '<em>Reversed</em>' : ''}</p>
    <h1><span class="mask"><span>${esc(info.card.title)}</span></span></h1>
    ${info.card.subtitle ? `<p class="sub"><span class="mask"><span>${esc(info.card.subtitle)}</span></span></p>` : ''}
    <ul class="keys">${words.map((w, i) => `<li style="--i:${i}">${esc(w)}</li>`).join('')}</ul>`;
}

function sigsHtml({ info, element, mode, sign }: Entry) {
  const it = (svg: string, k: string, v: string, i: number) => `<div class="sig" style="--n:${i}">${svg}<small>${k}</small><b>${v}</b></div>`;
  let i = 0, s = it(elementSigil(element), 'Element', element, i++);
  if (info.body) s += it(bodySigil(info.body), info.kind === 'decan' ? 'Ruler' : 'Planet', BODIES[info.body].name, i++);
  if (sign != null) s += it(signSigil(sign), 'Sign', SIGNS[sign].name, i++);
  return s + `<div class="sig word" style="--n:${i}"><i class="mode ${mode.toLowerCase()}"><u></u><u></u><u></u></i><small>Motion</small><b>${mode}</b></div>`;
}

async function emblem(c: Entry) {
  const my = ++showing, box = $<HTMLElement>('.emblem'), cn = $<HTMLElement>('.cn-box'), canvas = $<HTMLCanvasElement>('.orb'), big = $<HTMLElement>('.el-big');
  box.classList.remove('on'); canvas.dataset.on = '0'; canvas.parentElement!.dataset.kind = c.sign != null ? 'both' : 'planet';
  box.dataset.kind = c.info.body ? (c.sign != null ? 'both' : 'planet') : c.sign != null ? 'sign' : 'element';
  big.innerHTML = c.info.body || c.sign != null ? '' : elementSigil(c.element);
  const [svg] = await Promise.all([
    c.sign != null ? constellation(c.sign).catch(() => '') : Promise.resolve(''),
    c.info.body ? (async () => {
      try {
        orb ??= new (await import('./orb')).Orb(canvas, atmo.lite);
        if (my === showing) { await orb.show(c.info.body!); orb.turn = reversed ? -1 : 1; }
      } catch { /* no WebGL: the sigils and the weather still carry the planet */ }
    })() : Promise.resolve(),
  ]);
  if (my !== showing) return;
  cn.innerHTML = svg;
  canvas.dataset.on = c.info.body ? '1' : '0'; orb?.start();
  requestAnimationFrame(() => box.classList.add('on'));
}

// ---- the reading -------------------------------------------------------------------------------------------
const day = (d: Date) => d.toLocaleDateString(undefined, { day: 'numeric', month: 'long' });
const inArc = (lon: number, [a, b]: [number, number]) => mod(lon - a, 360) < mod(b - a, 360);
/** The days each year when the Sun crosses a stretch of the zodiac. */
function sunCrosses([a, b]: [number, number]): string {
  const y = new Date().getFullYear(); let from: Date | null = null, to: Date | null = null, was = inArc(geo('sun', new Date(y, 0, 1, 12)).lon, [a, b]);
  for (let i = 1; i < 368; i++) {
    const d = new Date(y, 0, 1 + i, 12), is = inArc(geo('sun', d).lon, [a, b]);
    if (is && !was) from = d; if (!is && was) to = new Date(y, 0, i, 12);
    was = is;
  }
  return from && to ? `${day(from)} to ${day(to)}` : '';
}

function readHtml(c: Entry): string {
  const { info, element, mode } = c, now = new Date(), sign = c.sign != null ? SIGNS[c.sign] : null, decan = info.kind === 'decan', court = info.kind === 'court';
  const range: [number, number] | undefined = info.range ?? (info.sign != null ? [info.sign * 30, info.sign * 30 + 30] : undefined);
  const lons = (info.body && !CLASSIC.includes(info.body) ? [...CLASSIC, info.body] : CLASSIC).map((id) => ({ id, lon: geo(id, now).lon }));
  const lit = range ? undefined : SIGNS.flatMap((s, i) => ((!info.body || info.kind === 'element') && s.element === element ? [[i * 30, i * 30 + 30] as [number, number]] : []));
  const inside = lons.filter((m) => (range ? inArc(m.lon, range) : lit!.some((r) => inArc(m.lon, r))));
  const marks = lons.filter((m) => m.id === info.body || inside.includes(m)).map((m) => ({ ...m, hot: inside.includes(m) || (!range && m.id === info.body) }));

  // where the card's planet is today, and who is standing in its degrees
  const sky: string[] = [];
  if (info.body) {
    const lon = geo(info.body, now).lon, b = BODIES[info.body], retro = info.body !== 'sun' && info.body !== 'moon' && speed(info.body, now) < 0;
    sky.push(`<b>${b.name}</b>${info.kind === 'decan' ? ', this card’s ruler,' : ''} is at ${formatDegree(lon)} ${signOf(lon).name} today${retro ? ', moving retrograde' : ''}${range && inArc(lon, range) ? ': inside the card’s own degrees, so the card is at full strength' : ''}.`);
  }
  if (range || lit?.length) {
    const others = inside.filter((m) => m.id !== info.body).map((m) => BODIES[m.id].name), where = decan ? 'these ten degrees' : court ? 'its thirty degrees' : sign ? sign.name : `the ${element.toLowerCase()} signs`;
    sky.push(others.length ? `In ${where} right now: <b>${others.join(', ')}</b>.` : `No ${info.body ? 'other ' : ''}planet stands in ${where} today.`);
  }
  if (range) { const when = sunCrosses(range); if (when) sky.push(`The Sun crosses ${decan ? 'this decan' : court ? 'them' : sign!.name} each year from <b>${when}</b>.`); }

  // what the card is made of, each part with its sigil and what it brings to the scene behind the card
  const ELEMENT_TEXT: Record<Element, string> = {
    Fire: 'Fire is will: the urge to act, to begin, to burn through what stands in the way. The Wands are its suit.',
    Water: 'Water is feeling: love, memory, dream and everything that moves beneath the surface. The Cups are its suit.',
    Air: 'Air is mind: thought, speech, truth and the cut of a clear decision. The Swords are its suit.',
    Earth: 'Earth is the body of things: work, money, health and whatever can be held and built. The Pentacles are its suit.',
  };
  const SCENE: Record<Element, string> = { Fire: 'the flames and the rising embers', Water: 'the swell, the rings and the light through water', Air: 'the cloud, the wind’s arcs and the first light', Earth: 'the rock, the strata and the falling dust' };
  const MOTION: Record<Mode, string> = { Cardinal: 'Cardinal signs begin things. Here everything pushes outward from the card.', Fixed: 'Fixed signs hold. Here everything slows, hangs and gathers weight.', Mutable: 'Mutable signs change and let go. Here everything turns about the card.' };
  const part = (svg: string, k: string, name: string, text: string, scene: string) => `<section class="part">${svg}<div><p class="lbl">${k}</p><h3>${name}</h3><p>${esc(text)}</p><p class="scene">${esc(scene)}</p></div></section>`;
  let parts = part(elementSigil(element), `Element · ${ELEMENT_QUALITIES[element]}`, element, ELEMENT_TEXT[element], `In the scene: ${SCENE[element]}.`);
  if (info.body) parts += part(bodySigil(info.body), info.kind === 'decan' ? 'Ruling planet' : 'Planet', BODIES[info.body].name, BODY_TEXT[info.body], `In the scene: the colour of the light, and the pace. ${{ saturn: 'Saturn is the slowest, so this is the stillest of scenes.', mercury: 'Mercury is the quickest, so everything here moves fast.', mars: 'Mars drives it hard.' }[info.body as string] ?? ''}`);
  if (sign) parts += part(signSigil(c.sign!), `${court ? 'Mostly in' : 'Sign'} · ${sign.modality.toLowerCase()} ${sign.element.toLowerCase()}`, sign.name, SIGN_TEXT[c.sign!], 'In the scene: its constellation, traced star to star beside the card.');
  parts += part(`<i class="mode ${mode.toLowerCase()}"><u></u><u></u><u></u></i>`, 'Motion', mode, MOTION[mode], '');

  const tree2: [string, string][] = [];
  if (info.path) tree2.push(['Path', `${info.path.path}, the letter ${info.path.letter}`]);
  if (info.sephirah) tree2.push(['Sphere', `${info.sephirah.n}. ${info.sephirah.name} (${info.sephirah.meaning})`]);
  if (info.world) tree2.push(['World', info.world]);
  if (info.gdTitle) tree2.push(['Old title', info.gdTitle]);
  const rows = (r: [string, string][]) => `<dl>${r.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>`;
  const side = (rev: boolean) => `<div class="say${rev === reversed ? ' on' : ''}" data-side="${rev ? 'rev' : 'up'}">
      <ul class="chips">${(rev ? info.reversed : info.upright).split(' · ').map((w) => `<li>${esc(w)}</li>`).join('')}</ul>
      <p class="lead">${esc(rev ? cardTextReversed(c.slug) : cardText(c.slug))}</p></div>`;
  const wheelTitle = decan ? 'Its ten degrees of the year' : court ? 'Its thirty degrees of the year' : sign ? 'Its sign on the wheel' : info.body ? 'Its planet on the wheel' : 'Its signs on the wheel';

  return `<header class="r-head"><p class="lbl">${esc(info.card.numeral)} · ${esc(info.attribution)}</p><h2>${esc(info.card.title)}</h2>${info.card.subtitle ? `<p class="r-sub">${esc(info.card.subtitle)}</p>` : ''}</header>
    <article class="panel p-mean">
      <header><h2>The meaning</h2><div class="seg" role="group" aria-label="Which way up"><button data-side="up" aria-pressed="${!reversed}">Upright</button><button data-side="rev" aria-pressed="${reversed}">Reversed</button></div></header>
      ${side(false)}${side(true)}
    </article>
    <article class="panel p-made">
      <header><h2>What it is made of</h2><p class="lbl">${esc(info.attribution)}</p></header>
      <div class="parts">${parts}</div>
    </article>
    <article class="panel p-wheel">
      <header><h2>${wheelTitle}</h2><p class="lbl">${now.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}</p></header>
      <div class="made">${dial({ range, lit, marks })}<div class="sky">${sky.map((t) => `<p>${t}</p>`).join('')}<p class="key lbl"><span><i class="k1"></i>The card’s degrees</span><span><i class="k2"></i>Planets today</span></p></div></div>
    </article>
    <article class="panel p-tree">
      <header><h2>On the Tree of Life</h2></header>
      <div class="made">${tree(info.sephirah?.n, info.path?.path)}<div>${rows(tree2)}<p>${esc(treeWhy(info))}</p></div></div>
    </article>
    <nav class="more"><a class="main" href="./#card=${c.slug}">Detailed view ›</a><a class="quiet" href="./#p=tarot">The Tarot guide</a></nav>
    <p class="end lbl">Swipe the card, or use ← →, for the next</p>`;
}

const seen = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) { e.target.classList.add('in'); seen.unobserve(e.target); } }, { threshold: 0.18 });

// ---- showing a card ----------------------------------------------------------------------------------------
function show(first = false) {
  const c = cards[cur], [, body, light] = MATTER[c.element];
  place();
  root.style.setProperty('--el', body); root.style.setProperty('--el2', light); root.style.setProperty('--pl', c.sig.planet ?? light);
  root.dataset.element = c.element.toLowerCase();
  $('.count').textContent = `${String(cur + 1).padStart(2, '0')} / ${String(cards.length).padStart(2, '0')}`;
  document.title = `${c.info.card.title} · Lumerian Deck`;
  history.replaceState(null, '', `#${c.slug}`);
  aim(); atmo.turn = reversed ? -1 : 1; atmo.set(c.sig, first);
  // the card throws a ring as its weather floods out
  if (!first) { stack.classList.remove('pulse'); void stack.offsetWidth; stack.classList.add('pulse'); }

  const name = $<HTMLElement>('.name'), sigs = $<HTMLElement>('.sigs'), flip = $<HTMLElement>('.flip');
  for (const el of [name, sigs]) el.classList.remove('on');
  name.innerHTML = nameHtml(c); sigs.innerHTML = sigsHtml(c);
  $('.em-cap').textContent = c.info.attribution;
  flip.setAttribute('aria-pressed', String(reversed)); flip.querySelector('span')!.textContent = reversed ? 'Upright' : 'Reverse';
  // two frames, so the new words start from their hidden state and then arrive
  requestAnimationFrame(() => requestAnimationFrame(() => { name.classList.add('on'); sigs.classList.add('on'); }));
  read.innerHTML = readHtml(c);
  read.querySelectorAll('.panel').forEach((p) => seen.observe(p));
  void emblem(c);
}

function go(step: number) { cur = mod(cur + step, cards.length); reversed = false; show(); }

/** Turns the card over where it lies; its weather turns over with it. */
function turnOver(to = !reversed) {
  if (to === reversed) return;
  reversed = to; place();
  atmo.turn = reversed ? -1 : 1; if (orb) orb.turn = atmo.turn; atmo.nudge();
  const c = cards[cur], name = $<HTMLElement>('.name'), flip = $<HTMLElement>('.flip');
  name.classList.remove('on'); name.innerHTML = nameHtml(c);
  requestAnimationFrame(() => requestAnimationFrame(() => name.classList.add('on')));
  flip.setAttribute('aria-pressed', String(reversed)); flip.querySelector('span')!.textContent = reversed ? 'Upright' : 'Reverse';
  root.classList.toggle('reversed', reversed);
  read.querySelectorAll<HTMLElement>('.say').forEach((s) => s.classList.toggle('on', (s.dataset.side === 'rev') === reversed));
  read.querySelectorAll<HTMLElement>('.seg button').forEach((b) => b.setAttribute('aria-pressed', String((b.dataset.side === 'rev') === reversed)));
}

// ---- hands -------------------------------------------------------------------------------------------------
// every card at once, to jump to any of them
const index = $<HTMLElement>('.index');
function openIndex(open: boolean) {
  if (open && !index.childElementCount) {
    const groups: [string, string][] = [['The Trumps', 'major'], ['Wands · Fire', 'wands'], ['Cups · Water', 'cups'], ['Swords · Air', 'swords'], ['Pentacles · Earth', 'pentacles']];
    index.innerHTML = `<div class="ix-bar"><span class="lbl">${cards.length < EVERY.length ? `These ${cards.length} cards` : `All ${cards.length} cards`}</span><button class="lbl" data-close>Close</button></div>` + groups.filter(([, suit]) => cards.some((c) => c.slug.startsWith(suit))).map(([name, suit]) => `<h2>${name}</h2><div class="ix-grid">${cards.map((c, i) => (c.slug.startsWith(suit) ? `<button data-go="${i}"><img src="tarot/${c.slug}.webp" alt="" loading="lazy"/><span>${esc(c.info.card.title)}</span></button>` : '')).join('')}</div>`).join('') + (cards.length < EVERY.length ? '<p class="ix-more"><a class="lbl" href="deck.html#index">See all 78 cards ›</a></p>' : '');
  }
  index.hidden = !open; document.body.classList.toggle('indexing', open);
  if (open) index.querySelector<HTMLElement>(`[data-go="${cur}"]`)?.scrollIntoView({ block: 'center' });
}
$('.all').addEventListener('click', () => openIndex(true));
// a draw: the pile riffles, then one card comes up, and about one time in three it comes up reversed
let drawing = false;
$('.draw').addEventListener('click', () => {
  if (drawing) return; drawing = true;
  scrollTo({ top: 0, behavior: still ? 'auto' : 'smooth' }); stack.classList.add('shuffle');
  setTimeout(() => {
    stack.classList.remove('shuffle');
    let next = cur; while (next === cur) next = Math.floor(Math.random() * cards.length);
    const rev = Math.random() < 0.3;
    cur = next; reversed = false; root.classList.remove('reversed'); show();
    setTimeout(() => { if (rev) turnOver(true); drawing = false; }, still ? 0 : 1100);
  }, still ? 0 : 950);
});
index.addEventListener('click', (e) => {
  const b = (e.target as HTMLElement).closest<HTMLElement>('[data-go], [data-close]'); if (!b) return;
  openIndex(false);
  if (b.dataset.go) { cur = Number(b.dataset.go); reversed = false; root.classList.remove('reversed'); scrollTo(0, 0); show(); }
});
addEventListener('hashchange', () => { const h = location.hash.slice(1), i = SLUGS.indexOf(h); if (i < 0 && (EVERY.includes(h) || h === 'index')) { location.replace(`deck.html#${h}`); location.reload(); return; } if (i >= 0 && i !== cur) { cur = i; reversed = false; show(); } });
$('.nav.next').addEventListener('click', () => go(1));
$('.nav.prev').addEventListener('click', () => go(-1));
$('.flip').addEventListener('click', () => turnOver());
read.addEventListener('click', (e) => { const b = (e.target as HTMLElement).closest<HTMLElement>('.seg button'); if (b) turnOver(b.dataset.side === 'rev'); });
addEventListener('keydown', (e) => {
  if (!index.hidden) { if (e.key === 'Escape') openIndex(false); return; }
  if (e.key === 'ArrowRight') go(1); else if (e.key === 'ArrowLeft') go(-1); else if (e.key === 'r' || e.key === 'R') turnOver();
});

// dragging the top card sideways: past a third of its width, or a quick flick, it goes
let drag: { id: number; x: number; y: number; t: number; el: HTMLElement; live: boolean } | null = null;
stack.addEventListener('pointerdown', (e) => {
  const el = els[cur]; if (!el.contains(e.target as Node) || (e.pointerType === 'mouse' && e.button)) return;
  drag = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now(), el, live: false };
});
addEventListener('pointermove', (e) => {
  if (!drag || e.pointerId !== drag.id) return;
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
  if (!drag.live) { if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(dy)) return; drag.live = true; drag.el.classList.add('held'); stack.setPointerCapture(drag.id); }
  drag.el.style.transform = `translate(${dx}px, ${dx * dx * -0.0004}px) rotate(${dx * 0.045}deg)`;
});
const drop = (e: PointerEvent) => {
  if (!drag || e.pointerId !== drag.id) return;
  const { el, live } = drag, dx = e.clientX - drag.x, fast = Math.abs(dx) / (performance.now() - drag.t) > 0.5;
  drag = null; if (!live) return;
  el.classList.remove('held'); el.style.transform = '';
  if (Math.abs(dx) > el.offsetWidth / 3 || (fast && Math.abs(dx) > 30)) go(dx < 0 ? 1 : -1);
};
addEventListener('pointerup', drop); addEventListener('pointercancel', drop);
// a sideways push on a trackpad does the same
let wheelAt = 0;
addEventListener('wheel', (e) => {
  if (Math.abs(e.deltaX) < 30 || Math.abs(e.deltaX) < Math.abs(e.deltaY) * 1.5 || performance.now() - wheelAt < 650) return;
  wheelAt = performance.now(); go(e.deltaX > 0 ? 1 : -1);
}, { passive: true });

// scrolling down sets the card aside and hushes the weather behind the words
let ticking = false;
const onScroll = () => {
  if (ticking) return; ticking = true;
  requestAnimationFrame(() => {
    ticking = false;
    const p = Math.min(1, scrollY / (innerHeight * 0.62));
    root.style.setProperty('--p', p.toFixed(3)); root.classList.toggle('reading', p > 0.5);
    atmo.hush = p; aim(); atmo.nudge();
  });
};
addEventListener('scroll', onScroll, { passive: true });
addEventListener('resize', () => { onScroll(); });

show(true); onScroll();
if (wantIndex) openIndex(true);
// the deal: the cards arrive one on another, then the page settles around them
if (still) document.body.classList.remove('dealing');
else setTimeout(() => document.body.classList.remove('dealing'), 60);
