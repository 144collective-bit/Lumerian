import { geo, helio, speed, moonInfo, isPoint, aspects, declination, PERIOD_DAYS, ASPECT_TYPES, type BodyId, type AspectType } from './ephemeris';
import { starHits } from './tools';
import { hc } from './fmt';
import { BODY_TEXT, SIGN_TEXT, ASPECT_TEXT, transitReading } from './lore';
import { call } from './rpc';
import { BODIES, SIGNS, ELEMENT_GLYPH, ELEMENT_QUALITIES, signOf, decanOf, formatDegree, dignity, cardsForBody, cardsForSign, type Linked, type Element } from './correspondences';

const AU_KM = 149597870.7;
const fmtDate = (d: Date) => d.toLocaleString(undefined, { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', ...hc() });
/** An element, linked to its place on the Alchemy book's wheel. */
export const elLink = (e: Element) => `<a class="el-badge el-${e}" href="#p=alchemy&amp;g=wheel/${e.toLowerCase()}" title="${e} on the elements wheel">${ELEMENT_GLYPH[e]} ${e}</a>`;
/** A link to the Alchemy book's connection map, opened on this planet or sign. */
export const mapLink = (ref: string, name: string) => `<p class="guide-more"><a href="#p=alchemy&amp;g=map/${ref}" aria-label="See ${name} on the connection map">✺ On the connection map ›</a></p>`;
export const row = (k: string, v: string | undefined) => (v ? `<div class="row"><dt>${k}</dt><dd>${v}</dd></div>` : '');
const SIGN_DATES = ['21 Mar – 19 Apr', '20 Apr – 20 May', '21 May – 20 Jun', '21 Jun – 22 Jul', '23 Jul – 22 Aug', '23 Aug – 22 Sep', '23 Sep – 22 Oct', '23 Oct – 21 Nov', '22 Nov – 21 Dec', '22 Dec – 19 Jan', '20 Jan – 18 Feb', '19 Feb – 20 Mar'];

/** A swipeable row of every connected card, one in focus at a time. */
export function carouselHtml(items: Linked[]): string {
  const slides = items.map(({ card, role, why }, i) => `<li class="slide${i === 0 ? ' active' : ''}" style="--i:${Math.min(i, 6)}" data-i="${i}" data-slug="${card.slug}" data-role="${esc(role)}" data-title="${esc(card.title)}" data-sub="${esc(card.subtitle ?? '')}" data-meaning="${esc(card.meaning)}" data-note="${esc(why)}">
      <button class="card-flip tilt" aria-label="${esc(role)}: ${esc(card.title)}. Turn the card over"><span class="card-inner">
        <span class="card-face drawn foil"><span class="num">${card.numeral}</span><span class="ct">${card.title}</span><img src="tarot/${card.slug}.webp" alt="${esc(card.title)}" loading="lazy" onerror="this.remove()"></span>
        <span class="card-face card-back"><span class="num">${card.numeral}</span><span class="cm">${card.meaning.split(' · ').join('<br>')}</span><span class="ct">${card.title}${card.subtitle ? `<br><i>${card.subtitle}</i>` : ''}</span></span>
      </span></button></li>`).join('');
  const first = items[0];
  return `<div class="carousel" data-n="${items.length}">
    <ul class="track" tabindex="0" aria-label="Connected tarot cards">${slides}</ul>
    <button class="car-btn prev" data-car="-1" aria-label="Previous card" disabled>‹</button><button class="car-btn next" data-car="1" aria-label="Next card">›</button>
    <div class="car-dots" aria-hidden="true">${items.map((_, i) => `<i class="${i === 0 ? 'on' : ''}"></i>`).join('')}</div>
    <div class="car-cap" aria-live="polite">${captionHtml(first.role, first.card.title, first.card.subtitle ?? '', first.card.meaning, first.why, 0, items.length)}</div>
    <div class="btn-row centre"><button data-page>Open the card\u2019s page</button></div>
  </div>`;
}
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
function captionHtml(role: string, title: string, sub: string, meaning: string, note: string, i: number, n: number): string {
  // the explanation of the link comes first; the card's own keywords follow, smaller
  return `<p class="car-role">${esc(role)} <span>${i + 1} / ${n}</span></p><p class="state">${esc(title)}${sub ? ` <small>${esc(sub)}</small>` : ''}</p><p class="why">${esc(note)}</p><p class="keys">${esc(meaning)}</p>`;
}

/** Keep the focused slide, dots, arrows and caption in step with the scroll position. */
export function syncCarousel(track: HTMLElement) {
  const car = track.closest<HTMLElement>('.carousel');
  if (!car) return;
  const mid = track.scrollLeft + track.clientWidth / 2;
  const slides = [...track.querySelectorAll<HTMLElement>('.slide')];
  let best = 0, bestD = Infinity;
  slides.forEach((s, i) => { const d = Math.abs(s.offsetLeft + s.offsetWidth / 2 - mid); if (d < bestD) { bestD = d; best = i; } });
  if (slides[best].classList.contains('active')) return;
  slides.forEach((s, i) => { s.classList.toggle('active', i === best); if (i !== best) s.querySelector('.card-flip')?.classList.remove('flipped'); });
  car.querySelectorAll('.car-dots i').forEach((d, i) => d.classList.toggle('on', i === best));
  (car.querySelector('.prev') as HTMLButtonElement).disabled = best === 0;
  (car.querySelector('.next') as HTMLButtonElement).disabled = best === slides.length - 1;
  const d = slides[best].dataset;
  const cap = car.querySelector<HTMLElement>('.car-cap')!;
  cap.innerHTML = captionHtml(d.role!, d.title!, d.sub!, d.meaning!, d.note!, best, slides.length);
  cap.animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'ease-out' });
}
export function stepCarousel(car: HTMLElement, by: number) {
  const track = car.querySelector<HTMLElement>('.track')!, slides = [...track.querySelectorAll<HTMLElement>('.slide')];
  const now = slides.findIndex((s) => s.classList.contains('active'));
  const target = slides[Math.max(0, Math.min(slides.length - 1, now + by))];
  track.scrollTo({ left: target.offsetLeft + target.offsetWidth / 2 - track.clientWidth / 2, behavior: 'smooth' });
}

export const hexc = (c: number) => '#' + c.toString(16).padStart(6, '0');
const sepDeg = (x: number, y: number) => { const d = Math.abs((((x - y) % 360) + 360) % 360); return d > 180 ? 360 - d : d; };
/** The aspect two bodies are forming now, if any (the closest one within orb). */
function aspectBetween(a: BodyId, b: BodyId, date: Date): AspectType | null {
  const hit = aspects(date).find((x) => (x.a === a && x.b === b) || (x.a === b && x.b === a));
  if (hit) return hit.type;
  const s = sepDeg(geo(a, date).lon, geo(b, date).lon);
  return ASPECT_TYPES.filter((t) => !t.minor).reduce<AspectType | null>((best, t) => (Math.abs(s - t.angle) <= t.orb && (!best || Math.abs(s - t.angle) < Math.abs(s - best.angle)) ? t : best), null);
}
/** When the separation of two bodies passes exactly through `angle`, searching forward (applying) or back. */
export function exactTime(a: BodyId, b: BodyId, angle: number, date: Date, forward: boolean): number | null {
  return exactWhen((ms) => geo(a, new Date(ms)).lon - geo(b, new Date(ms)).lon, angle, a === 'moon' || b === 'moon', date, forward);
}
const NATURE: Partial<Record<BodyId, string>> = { sun: 'the Sun\u2019s will and vitality', moon: 'the Moon\u2019s feelings and instincts', mercury: 'Mercury\u2019s mind and speech', venus: 'Venus\u2019s love and taste', mars: 'Mars\u2019s drive and courage',
  jupiter: 'Jupiter\u2019s growth and faith', saturn: 'Saturn\u2019s limits and duty', uranus: 'Uranus\u2019s urge to break free', neptune: 'Neptune\u2019s dreams and longing', pluto: 'Pluto\u2019s power to transform',
  chiron: 'Chiron\u2019s old wound and its healing', node: 'the North Node\u2019s direction of growth' };
export const natureOf = (id: BodyId) => NATURE[id] ?? BODIES[id].name;

/** Transits use half the usual orb (a third less again for the Moon), as in the natal sheet. */
const transitFactor = (id: BodyId) => (id === 'moon' ? 0.35 : 0.5);
function transitType(body: BodyId, natalLon: number, date: Date): AspectType | null {
  const s = sepDeg(geo(body, date).lon, natalLon), f = transitFactor(body);
  return ASPECT_TYPES.filter((t) => !t.minor).reduce<AspectType | null>((best, t) => (Math.abs(s - t.angle) <= t.orb * f && (!best || Math.abs(s - t.angle) < Math.abs(s - best.angle)) ? t : best), null);
}
const natalName = (id: string) => (id === 'asc' ? 'Ascendant' : id === 'mc' ? 'Midheaven' : BODIES[id as BodyId]?.name ?? id);
const natalGlyph = (id: string) => (id === 'asc' ? 'AC' : id === 'mc' ? 'MC' : BODIES[id as BodyId]?.glyph ?? '');
const wrap180 = (x: number) => ((((x + 180) % 360) + 360) % 360) - 180;
/**
 * When the aspect is exact, searching forward or back. `diff` is the signed difference of the two longitudes.
 * The search follows the signed difference through each target (+angle and −angle), as the sky calendar does:
 * the unsigned separation never changes sign at a conjunction or opposition, so it cannot find those.
 */
export function exactWhen(diff: (ms: number) => number, angle: number, fast: boolean, date: Date, forward: boolean): number | null {
  const step = (fast ? 1 / 24 : 0.5) * 86400000 * (forward ? 1 : -1), limit = fast ? 4 * 24 : 2 * 400;
  const targets = angle === 0 || angle === 180 ? [angle] : [angle, -angle];
  const g = (ms: number, T: number) => wrap180(diff(ms) - T);
  let t0 = date.getTime();
  for (let i = 0; i < limit; i++) {
    const t1 = t0 + step;
    for (const T of targets) {
      const g0 = g(t0, T), g1 = g(t1, T);
      if (g0 === 0) return t0;
      if (g0 * g1 > 0 || Math.abs(g0) > 25 || Math.abs(g1) > 25) continue;   // no crossing, or the wrap at ±180
      let lo = t0, hi = t1, glo = g0;
      for (let k = 0; k < 40; k++) { const mid = (lo + hi) / 2, gm = g(mid, T); if (glo * gm > 0) { lo = mid; glo = gm; } else hi = mid; }
      return (lo + hi) / 2;
    }
    t0 = t1;
  }
  return null;
}

export function period(id: BodyId): string {
  const d = PERIOD_DAYS[id];
  return d < 800 ? `${d.toFixed(1)} days` : `${(d / 365.25).toFixed(1)} years`;
}

// Quotations from the vault's Gaskell dictionary, loaded once on first use.
interface Quote { h: string; d: string; p: string }
interface Vault { body: Record<string, Quote[]>; sign: Record<string, Quote[]>; element: Record<string, Quote[]> }
let vault: Vault | null = null, vaultLoading: Promise<void> | null = null;
export function loadVault(then: () => void) {
  if (vault) return;
  vaultLoading ??= fetch('data/vault.json').then((r) => r.json()).then((v: Vault) => { vault = v; }).catch(() => { vault = { body: {}, sign: {}, element: {} }; });
  void vaultLoading.then(then);
}
/** The Gaskell quotations and Library chapters, once loaded (null until then). */
export const vaultData = () => vault;
export const skyData = () => sky;
/** Chapters of the Library that speak of each sign and body, built by scripts/build-library-sky.mjs. */
interface SkyLink { b: string; c: string; p: number; t: string; s: string; x: string }
let sky: { sign: Record<string, SkyLink[]>; body: Record<string, SkyLink[]> } | null = null, skyLoading: Promise<void> | null = null;
export function loadSky(then: () => void) {
  if (sky) return;
  skyLoading ??= fetch('library/sky.json').then((r) => r.json()).then((v) => { sky = v; }).catch(() => { sky = { sign: {}, body: {} }; });
  void skyLoading.then(then);
}
/** Chapters where two bodies are spoken of together, for the aspect and transit panels, keyed "a|b" (alphabetical). */
let skyPairs: Record<string, SkyLink[]> | null = null, pairsLoading: Promise<void> | null = null;
function loadPairs(then: () => void) {
  if (skyPairs) { then(); return; }
  pairsLoading ??= fetch('library/sky-pairs.json').then((r) => r.json()).then((v) => { skyPairs = v; }).catch(() => { skyPairs = {}; });
  void pairsLoading.then(then);
}
const pairKey = (a: string, b: string) => [a === 'snode' ? 'node' : a, b === 'snode' ? 'node' : b].sort().join('|');
/** "From the Library": each chapter as a link that opens the Library's reader at the passage. */
export const library = (list: SkyLink[] | undefined, name: string, sub = `${name} in the books`) => (list?.length
  ? `<h3>From the Library <small>${sub}</small></h3><div class="lib-links">${list.map((l) => `<a class="lib-link" href="library.html#b=${l.b}&c=${l.c}&p=${l.p}"><span class="lib-src">${esc(l.s)} · ${esc(l.t)}</span><span class="lib-x">${esc(l.x)}</span><span class="lib-go" aria-hidden="true">Read ›</span></a>`).join('')}</div>`
  : '');
export const quotes = (list: Quote[] | undefined) => (list ?? []).map((q) => `<blockquote><b>${q.h.toLowerCase().replace(/(^|[\s(-])\w/g, (m) => m.toUpperCase())}</b><p>${q.d}</p></blockquote>`).join('');

/** The guide entry for each body that has one (the South Node is covered by the Nodes entry). */
export const GUIDE_BODY: Partial<Record<BodyId, string>> = { sun: 'sun', moon: 'moon', mercury: 'mercury', venus: 'venus', mars: 'mars', jupiter: 'jupiter', saturn: 'saturn', uranus: 'uranus', neptune: 'neptune', pluto: 'pluto', chiron: 'chiron', node: 'node', snode: 'node', lilith: 'lilith', ceres: 'asteroids', pallas: 'asteroids', juno: 'asteroids', vesta: 'asteroids' };
export const guideLink = (path: string, name: string) => (path ? `<p class="guide-more"><a href="#p=astrology&g=${path}" data-guide="${path}" aria-label="Read more about ${name} in the guide">Read more in the guide ›</a></p>` : '');

export class Panel {
  private id: BodyId | null = null;
  private sign: number | null = null;
  private pair: { a: BodyId; b: BodyId } | null = null;   // an aspect between two bodies
  private transit: { body: BodyId; natal: string; lon: number; owner: string } | null = null;   // a transit to a natal point
  private exactKey = '';
  private cache: Record<string, string> = {};
  private eventsAt = NaN;
  private eventsFor: BodyId | null = null;
  onClose: () => void = () => {};
  onPick: (id: BodyId) => void = () => {};
  onCard: (slug: string) => void = () => {};
  /** Open the Astrology guide at a path such as "planets/mars". */
  onGuide: (path: string, from: { body?: BodyId; sign?: number }) => void = () => {};
  onGoTo: (ms: number) => void = () => {};
  private lastDate = new Date();
  /** Redraw from scratch after a display option has changed. */
  redraw() { this.cache = {}; this.refresh(this.lastDate); }
  get isOpen() { return this.id !== null || this.sign !== null || this.pair !== null || this.transit !== null; }
  get isAspect() { return this.pair !== null || this.transit !== null; }
  get bodyId() { return this.id; }

  constructor(private el: HTMLElement) {
    el.addEventListener('click', (e) => {
      const t = e.target as HTMLElement;
      const pick = t.closest<HTMLElement>('[data-body]');
      const arrow = t.closest<HTMLElement>('[data-car]'), slide = t.closest<HTMLElement>('.slide');
      const more = t.closest<HTMLElement>('[data-guide]');
      if (more) { e.preventDefault(); this.onGuide(more.dataset.guide!, this.id ? { body: this.id } : { sign: this.sign ?? 0 }); return; }
      const page = t.closest<HTMLElement>('.carousel [data-page]'); // the panel itself sits inside the home page, which carries data-page too
      if (page) { this.onCard(page.closest('.carousel')!.querySelector<HTMLElement>('.slide.active')!.dataset.slug!); return; }
      const exact = t.closest<HTMLElement>('[data-go-exact]');
      if (exact) { this.onGoTo(Number(exact.dataset.goExact)); return; }
      if (t.closest('.close')) this.onClose();
      else if (pick) this.onPick(pick.dataset.body as BodyId);
      else if (arrow) stepCarousel(arrow.closest<HTMLElement>('.carousel')!, Number(arrow.dataset.car));
      // a tap on a neighbouring card brings it to the centre; a tap on the centre card turns it over
      else if (slide && !slide.classList.contains('active')) stepCarousel(slide.closest<HTMLElement>('.carousel')!, Number(slide.dataset.i) - Number(slide.parentElement!.querySelector<HTMLElement>('.slide.active')!.dataset.i));
      else t.closest('.card-flip')?.classList.toggle('flipped');
    });
    // scroll events do not bubble, so they are caught on the way down
    el.addEventListener('scroll', (e) => { const t = e.target as HTMLElement; if (t.classList?.contains('track')) requestAnimationFrame(() => syncCarousel(t)); }, true);
    el.addEventListener('keydown', (e) => {
      const track = (e.target as HTMLElement).closest?.('.track');
      if (track && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) { e.preventDefault(); stepCarousel(track.closest<HTMLElement>('.carousel')!, e.key === 'ArrowLeft' ? -1 : 1); }
    });
  }

  private shell(glyph: string, title: string, blurb: string, sections: string[]) {
    this.cache = {};
    // the close button sits in the header, which stays at the top of a phone's panel as it scrolls
    this.el.innerHTML = `<header class="grab-zone"><button class="close" aria-label="Close">×</button><span class="big-glyph">${glyph}</span><div><h2>${title}</h2><p class="blurb">${blurb}</p></div></header>
      ${sections.map((s) => `<section data-s="${s}"></section>`).join('')}`;
    this.el.scrollTop = 0;
    this.el.classList.add('open');
    document.body.classList.add('panel-open');
  }

  open(id: BodyId | null, date: Date) {
    this.id = id; this.sign = null; this.pair = null; this.transit = null; this.eventsAt = NaN;
    if (!id) { this.el.classList.remove('open'); document.body.classList.remove('panel-open'); return; }
    const lore = BODIES[id];
    this.shell(lore.glyph, lore.name, lore.blurb, ['about', 'position', 'tarot', 'aspects', 'alchemy', 'lore', 'vault', 'library', 'astro', 'events']);
    this.set('about', `<p class="lore">${BODY_TEXT[id]}</p>${guideLink(GUIDE_BODY[id] ? `planets/${GUIDE_BODY[id]}` : '', lore.name)}`);
    this.refresh(date);
  }

  openSign(index: number, date: Date) {
    this.id = null; this.sign = index; this.pair = null; this.transit = null;
    const s = SIGNS[index];
    this.shell(s.glyph, s.name, `${s.modality} ${s.element} · ${SIGN_DATES[index]}`, ['about', 'position', 'tarot', 'decans', 'alchemy', 'vault', 'library']);
    this.set('about', `<p class="lore">${SIGN_TEXT[index]}</p>${guideLink(`signs/${s.name.toLowerCase()}`, s.name)}`);
    this.refresh(date);
  }

  /** Open the panel on the aspect currently formed between two bodies. */
  openAspect(a: BodyId, b: BodyId, date: Date) {
    const type = aspectBetween(a, b, date);
    if (!type) return;
    this.id = null; this.sign = null; this.pair = { a, b }; this.transit = null; this.exactKey = '';
    const A = BODIES[a], B = BODIES[b];
    this.shell(`<span class="pair-glyph" style="color:${hexc(type.color)}">${type.glyph}</span>`, `${A.name} ${type.name.toLowerCase()} ${B.name}`, ASPECT_TEXT[type.angle]?.key ?? type.name, ['about', 'pair', 'aspect', 'exact', 'tarot', 'library']);
    this.set('about', `<p class="lore">${ASPECT_TEXT[type.angle]?.text ?? ''} Here it joins ${natureOf(a)} with ${natureOf(b)}.</p>`);
    this.pairLibrary(a, b);
    this.refresh(date);
  }

  private refreshAspect(a: BodyId, b: BodyId, date: Date) {
    const type = aspectBetween(a, b, date);
    if (!type) { this.set('aspect', '<p class="note">These two planets have moved out of aspect at this moment.</p>'); return; }
    const la = geo(a, date).lon, lb = geo(b, date).lon, s = sepDeg(la, lb), orb = Math.abs(s - type.angle);
    // from the motion at this instant, as in the aspect list
    const t0 = date.getTime(), gap = (ms: number) => Math.abs(sepDeg(geo(a, new Date(ms)).lon, geo(b, new Date(ms)).lon) - type.angle);
    const applying = gap(t0 + 300000) < gap(t0 - 300000);
    const chip = (id: BodyId, lon: number) => { const sg = signOf(lon), rx = !isPoint(id) && id !== 'sun' && id !== 'moon' && speed(id, date) < 0;
      return `<button class="big3" data-body="${id}"><span class="g">${BODIES[id].glyph}</span><b>${BODIES[id].name}</b><span class="s">${sg.glyph} ${sg.name} <small>${formatDegree(lon)}${rx ? ' ℞' : ''}</small></span></button>`; };
    this.set('pair', `<div class="big3-row two">${chip(a, la)}${chip(b, lb)}</div>`);
    this.set('aspect', `<h3>The aspect</h3><dl>${row('Aspect', `<span style="color:${hexc(type.color)}">${type.glyph}</span> ${type.name}, ${type.angle}°`)}${row('Separation', `${s.toFixed(2)}°`)}
      ${row('Orb', `${orb.toFixed(2)}° of ${type.orb}° allowed`)}${row('Direction', applying ? 'Applying: growing stronger, moving toward exact' : 'Separating: past exact, slowly fading')}</dl>
      <div class="meter" aria-hidden="true"><i style="width:${Math.max(4, (1 - orb / type.orb) * 100).toFixed(0)}%"></i></div><p class="note">The bar shows how close it is to exact.</p>`);
    // when it is (or was) exact: searched once per opening, as the planets barely move between frames
    const key = `${a}${b}${type.angle}${Math.floor(date.getTime() / 3600000)}`;
    if (key !== this.exactKey) {
      this.exactKey = key;
      const t = exactTime(a, b, type.angle, date, applying);
      this.set('exact', `<h3>${applying ? 'Exact' : 'Was exact'}</h3>${t
        ? `<p>${new Date(t).toLocaleString(undefined, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', ...hc() })}</p><div class="btn-row"><button data-go-exact="${t}">Go to that moment</button></div>`
        : '<p class="note">Not within the search window: these planets are moving very slowly relative to each other.</p>'}`);
    }
    const linked: Linked[] = [];
    for (const [id, lon] of [[a, la], [b, lb]] as [BodyId, number][]) {
      const all = cardsForBody(id, lon);
      const own = all.find((l) => /\u2019s trump$/.test(l.role)), dec = all.find((l) => /decan .* now$/.test(l.role));
      if (own) linked.push(own); if (dec) linked.push(dec);
    }
    if (linked.length) this.set('tarot', `<h3>Tarot <small>the cards of both planets</small></h3>${carouselHtml(linked)}`);
  }

  /** Open the panel on a transit: a moving body in aspect to a point of a natal chart. */
  openTransit(body: BodyId, natal: string, natalLon: number, owner: string, date: Date) {
    this.id = null; this.sign = null; this.pair = null; this.transit = { body, natal, lon: natalLon, owner }; this.exactKey = '';
    const type = transitType(body, natalLon, date);
    if (!type) return;
    this.shell(`<span class="pair-glyph" style="color:${hexc(type.color)}">${type.glyph}</span>`, `${BODIES[body].name} ${type.name.toLowerCase()} natal ${natalName(natal)}`,
      `A transit to ${owner === 'me' ? 'your' : owner + '\u2019s'} chart · ${ASPECT_TEXT[type.angle]?.key ?? type.name}`, ['about', 'pair', 'aspect', 'exact', 'tarot', 'library']);
    this.pairLibrary(body, natal);
    const reading = transitReading(body, natal, type.angle);
    const whose = owner === 'me' ? 'your' : owner + '\u2019s';
    this.set('about', reading
      ? `<p class="car-role">${reading.headline}</p><p class="lore">${reading.text}</p>${owner === 'me' ? '' : `<p class="note">Read for ${owner}\u2019s chart.</p>`}`
      : `<p class="lore">${ASPECT_TEXT[type.angle]?.text ?? ''} It touches ${whose} natal ${natalName(natal)}.</p>`);
    this.refresh(date);
  }

  private refreshTransit(date: Date) {
    const { body, natal, lon: nl } = this.transit!, type = transitType(body, nl, date);
    if (!type) { this.set('aspect', '<p class="note">This transit has moved out of orb at this moment.</p>'); return; }
    const tl = geo(body, date).lon, s = sepDeg(tl, nl), orb = Math.abs(s - type.angle), t0 = date.getTime();
    const gap = (ms: number) => Math.abs(sepDeg(geo(body, new Date(ms)).lon, nl) - type.angle), applying = gap(t0 + 300000) < gap(t0 - 300000);
    const rx = !isPoint(body) && body !== 'sun' && body !== 'moon' && speed(body, date) < 0, ts = signOf(tl), ns = signOf(nl);
    this.set('pair', `<div class="big3-row two"><button class="big3" data-body="${body}"><span class="g">${BODIES[body].glyph}</span><b>${BODIES[body].name} now</b><span class="s">${ts.glyph} ${ts.name} <small>${formatDegree(tl)}${rx ? ' ℞' : ''}</small></span></button>
      <div class="big3"><span class="g">${natalGlyph(natal)}</span><b>Natal ${natalName(natal)}</b><span class="s">${ns.glyph} ${ns.name} <small>${formatDegree(nl)}</small></span></div></div>`);
    this.set('aspect', `<h3>The transit</h3><dl>${row('Aspect', `<span style="color:${hexc(type.color)}">${type.glyph}</span> ${type.name}, ${type.angle}°`)}${row('Separation', `${s.toFixed(2)}°`)}
      ${row('Orb', `${orb.toFixed(2)}° of ${(type.orb * transitFactor(body)).toFixed(1)}° allowed for transits`)}${row('Direction', applying ? 'Applying: growing stronger, moving toward exact' : 'Separating: past exact, slowly fading')}</dl>
      <div class="meter" aria-hidden="true"><i style="width:${Math.max(4, (1 - orb / (type.orb * transitFactor(body))) * 100).toFixed(0)}%"></i></div>`);
    const key = `${body}${natal}${type.angle}${Math.floor(t0 / 3600000)}`;
    if (key !== this.exactKey) {
      this.exactKey = key;
      const t = exactWhen((ms) => geo(body, new Date(ms)).lon - nl, type.angle, body === 'moon', date, applying);
      this.set('exact', `<h3>${applying ? 'Exact' : 'Was exact'}</h3>${t
        ? `<p>${new Date(t).toLocaleString(undefined, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', ...hc() })}</p><div class="btn-row"><button data-go-exact="${t}">Go to that moment</button></div>`
        : '<p class="note">Not within the search window.</p>'}`);
    }
    const linked: Linked[] = [];
    const own = (id: BodyId, lon: number) => cardsForBody(id, lon).find((l) => /\u2019s trump$/.test(l.role));
    const a = own(body, tl), b = natal in BODIES ? own(natal as BodyId, nl) : null;
    if (a) linked.push(a); if (b && b.card.slug !== a?.card.slug) linked.push(b);
    if (linked.length) this.set('tarot', `<h3>Tarot <small>the transiting and natal planets\u2019 cards</small></h3>${carouselHtml(linked)}`);
  }

  /** Passages where the two bodies of an aspect or transit are spoken of together; for a body and itself,
   *  or a body and the Ascendant or Midheaven, the body's own chapters. */
  private pairLibrary(a: BodyId, b: string) {
    const still = () => (this.pair?.a === a && this.pair.b === b) || (this.transit?.body === a && this.transit.natal === b);
    const same = pairKey(a, b).split('|');
    if (!(b in BODIES) || same[0] === same[1]) {
      loadSky(() => { if (still()) this.set('library', library(sky?.body[a], BODIES[a].name)); });
      if (sky) this.set('library', library(sky.body[a], BODIES[a].name));
      return;
    }
    loadPairs(() => { if (still()) this.set('library', library(skyPairs?.[pairKey(a, b)], '', `${BODIES[a].name} and ${natalName(b)} together in the books`)); });
  }

  private set(section: string, html: string) {
    if (this.cache[section] === html) return;
    this.cache[section] = html;
    const s = this.el.querySelector(`[data-s="${section}"]`);
    if (s) s.innerHTML = html;
  }

  refresh(date: Date) {
    this.lastDate = date;
    if (this.transit) this.refreshTransit(date);
    else if (this.pair) this.refreshAspect(this.pair.a, this.pair.b, date);
    else if (this.sign !== null) this.refreshSign(this.sign, date);
    else if (this.id) this.refreshBody(this.id, date);
  }

  private refreshSign(index: number, date: Date) {
    const s = SIGNS[index], opp = SIGNS[(index + 6) % 12];
    const here = (Object.keys(BODIES) as BodyId[]).filter((id) => id !== 'earth' && id !== 'snode' && Math.floor(geo(id, date).lon / 30) === index);
    this.set('position', `<h3>In ${s.name} now</h3>${here.length
      ? `<div class="chips">${here.map((id) => `<button class="chip" data-body="${id}">${BODIES[id].glyph} ${BODIES[id].name} ${formatDegree(geo(id, date).lon)}</button>`).join('')}</div>`
      : '<p class="note">No planets are in this sign at the moment.</p>'}`);
    const linked = cardsForSign(index);
    this.set('tarot', `<h3>Tarot <small>${linked.length} connected cards · swipe, tap to turn</small></h3>${carouselHtml(linked)}`);
    this.set('decans', `<h3>Decans</h3><dl>${[0, 1, 2].map((k) => { const d = decanOf(index * 30 + k * 10 + 5); return row(`${k * 10}°–${k * 10 + 10}°`, `${BODIES[d.ruler].glyph} ${BODIES[d.ruler].name} · ${d.card.title}, ${d.card.subtitle}`); }).join('')}</dl>`);
    this.set('alchemy', `<h3>Correspondences</h3><dl>
      ${row('Element', `${elLink(s.element)} — ${ELEMENT_QUALITIES[s.element]}`)}
      ${row('Mode', s.modality)}${row('Operation', s.process)}
      ${row('Ruler', `${BODIES[s.ruler].glyph} ${BODIES[s.ruler].name}${s.modernRuler ? ` · modern ${BODIES[s.modernRuler].glyph} ${BODIES[s.modernRuler].name}` : ''}`)}
      ${row('Exaltation', s.exalt ? `${BODIES[s.exalt].glyph} ${BODIES[s.exalt].name}` : undefined)}
      ${row('Detriment', `${BODIES[opp.ruler].glyph} ${BODIES[opp.ruler].name}`)}${row('Fall', opp.exalt ? `${BODIES[opp.exalt].glyph} ${BODIES[opp.exalt].name}` : undefined)}
      ${row('Hebrew letter', s.letter)}${row('Opposite sign', `${opp.glyph} ${opp.name}`)}</dl>${mapLink(`s-${index}`, s.name)}`);
    loadVault(() => { if (this.sign === index) this.refreshSign(index, date); });
    const q = quotes(vault?.sign[s.name]) + quotes(vault?.element[s.element]);
    this.set('vault', q ? `<h3>From Gaskell’s Dictionary</h3>${q}` : '');
    loadSky(() => { if (this.sign === index) this.refreshSign(index, date); });
    this.set('library', library(sky?.sign[s.name], s.name));
  }

  private refreshBody(id: BodyId, date: Date) {
    const lore = BODIES[id];
    loadVault(() => { if (this.id === id) this.refreshBody(id, date); });

    if (id === 'earth') {
      const d = Math.hypot(...helio('earth', date));
      this.set('position', `<p class="note">Astrology is drawn from Earth’s point of view, so Earth itself holds no sign. Switch to 2D to see the sky from here as a chart wheel.</p>`);
      { const linked = cardsForBody('earth', null); this.set('tarot', `<h3>Tarot <small>${linked.length} connected cards · swipe, tap to turn</small></h3>${carouselHtml(linked)}`); }
      this.set('lore', `<h3>Correspondences</h3><dl>${row('Element', `${elLink('Earth')} — ${ELEMENT_QUALITIES.Earth}`)}${row('Sephirah', lore.sephirah)}${row('Deities', lore.deities)}</dl>`);
      this.set('vault', vault?.body.earth?.length ? `<h3>From Gaskell’s Dictionary</h3>${quotes(vault.body.earth)}` : '');
      this.set('astro', `<h3>Astronomy</h3><dl>${row('Distance from Sun', `${d.toFixed(4)} AU · ${(d * AU_KM / 1e6).toFixed(1)} million km`)}${row('Orbital period', period(id))}</dl>`);
      return;
    }

    const g = geo(id, date);
    const sign = signOf(g.lon), signIndex = SIGNS.indexOf(sign), decan = decanOf(g.lon);
    const v = speed(id, date);
    const retro = v < 0 && id !== 'node' && id !== 'snode';
    const dig = dignity(id, signIndex);

    this.set('position', `
      <div class="placement"><span class="sign-glyph">${sign.glyph}</span>
        <div><div class="deg">${formatDegree(g.lon)} <b>${sign.name}</b>${retro ? ' <span class="rx" title="Retrograde">℞</span>' : ''}</div>
        <div class="sub">${decan.ordinal} decan · ruled by ${BODIES[sign.ruler].glyph} ${BODIES[sign.ruler].name}</div></div></div>
      <div class="chips"><span class="chip el-${sign.element}">${ELEMENT_GLYPH[sign.element]} ${sign.element}</span><span class="chip">${sign.modality}</span>
        <span class="chip ${retro ? 'rx' : ''}">${retro ? '℞ Retrograde' : id === 'node' || id === 'snode' ? 'Always backward' : 'Direct'}</span><span class="chip">${Math.abs(v).toFixed(v > 2 || v < -2 ? 2 : 3)}°/day</span></div>
      ${dig ? `<p class="dignity">${dig}</p>` : ''}`);

    const linked = cardsForBody(id, g.lon);
    this.set('tarot', `<h3>Tarot <small>${linked.length} connected cards · swipe, tap to turn</small></h3>${carouselHtml(linked)}
      ${lore.card ? '' : '<p class="note">The Golden Dawn gave this body no trump of its own. These are the cards of the sign, decan and degree it is in now.</p>'}`);

    const mine = aspects(date).filter((a) => a.a === id || a.b === id);
    this.set('aspects', mine.length ? `<h3>Aspects</h3><dl>${mine.map((a) => {
      const otherId = a.a === id ? a.b : a.a, other = BODIES[otherId];
      return `<div class="row"><dt><span class="el" style="color:#${a.type.color.toString(16).padStart(6, '0')}">${a.type.glyph}</span> ${a.type.name}</dt><dd><button class="inline" data-body="${otherId}">${other.glyph} ${other.name}</button> · ${a.orb.toFixed(1)}° ${a.applying ? 'applying' : 'separating'}</dd></div>`;
    }).join('')}</dl>` : '');

    this.set('alchemy', `<h3>Alchemy</h3><dl>
      ${row('Element', `${elLink(sign.element)} — ${ELEMENT_QUALITIES[sign.element]}`)}
      ${row('Operation', `${sign.process} <i>(the work of ${sign.name})</i>`)}
      ${row('Metal', lore.metal)}${row('Principle', lore.principle)}
      ${row('Sign ruler', `${BODIES[sign.ruler].glyph} ${BODIES[sign.ruler].name}${sign.modernRuler ? ` · modern ${BODIES[sign.modernRuler].glyph} ${BODIES[sign.modernRuler].name}` : ''}`)}</dl>${['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn'].includes(id) ? mapLink(`p-${id}`, BODIES[id].name) : ''}`);

    const star = starHits([{ id, lon: g.lon }], date, 1.5)[0];
    const loreRows = row('Fixed star', star ? `✶ ${star.star} · ${star.orb.toFixed(1)}° <i>(${star.nature})</i>` : undefined) + row('Day', lore.day) + row('Colour', lore.colour) + row('Sephirah', lore.sephirah) + row('Hebrew letter', lore.letter) + row('Deities', lore.deities);
    this.set('lore', loreRows ? `<h3>Correspondences</h3><dl>${loreRows}</dl>` : '');
    const q = quotes(vault?.body[id]) + quotes(vault?.sign[sign.name]?.slice(0, 1));
    this.set('vault', q ? `<h3>From Gaskell’s Dictionary</h3>${q}` : '');
    loadSky(() => { if (this.id === id) this.refreshBody(id, date); });
    this.set('library', library(sky?.body[id], lore.name));

    if (isPoint(id)) {
      this.set('astro', `<h3>Astronomy</h3><p class="note">A calculated point of the Moon’s orbit, not a physical body. One circuit of the zodiac takes ${period(id)}.</p>`);
    } else {
      const hs = id === 'sun' ? 0 : Math.hypot(...helio(id, date));
      const lightMin = g.dist * 8.316746;
      let moonRows = '';
      if (id === 'moon') {
        const m = moonInfo(date);
        moonRows = row('Phase', `${m.name} · ${(m.illum * 100).toFixed(0)}% lit`) + row('Next New Moon', m.nextNew ? fmtDate(m.nextNew) : '') + row('Next Full Moon', m.nextFull ? fmtDate(m.nextFull) : '');
      }
      this.set('astro', `<h3>Astronomy</h3><dl>${moonRows}
        ${row('From Earth', id === 'moon' ? `${Math.round(g.dist * AU_KM).toLocaleString()} km` : `${g.dist.toFixed(3)} AU · ${(g.dist * AU_KM / 1e6).toFixed(1)} million km`)}
        ${id === 'sun' || id === 'moon' ? '' : row('From Sun', `${hs.toFixed(3)} AU`)}
        ${row('Declination', (() => { const d = declination(id, date); return `${Math.abs(d).toFixed(2)}° ${d >= 0 ? 'N' : 'S'}`; })())}
        ${row('Light travel time', lightMin < 1 ? `${(lightMin * 60).toFixed(2)} s` : lightMin < 90 ? `${lightMin.toFixed(1)} min` : `${(lightMin / 60).toFixed(2)} h`)}
        ${row(id === 'sun' ? 'Zodiac circuit' : 'Orbital period', period(id))}</dl>`);
    }

    // Upcoming events are searched for in the background worker and refreshed when the date moves on.
    const t = date.getTime();
    if (this.eventsFor !== id || isNaN(this.eventsAt) || Math.abs(t - this.eventsAt) > 86400000) {
      if (this.eventsFor !== id || isNaN(this.eventsAt)) this.set('events', `<h3>Ahead</h3><p class="note">Calculating…</p>`);
      this.eventsFor = id; this.eventsAt = t;
      call('ahead', id, t).then((r) => {
        if (this.id !== id) return;
        this.set('events', `<h3>Ahead</h3><dl>
          ${r.ing ? row('Next sign change', `${SIGNS[r.ing.sign].glyph} ${SIGNS[r.ing.sign].name} · ${fmtDate(new Date(r.ing.t))}`) : ''}
          ${r.st ? row(r.st.retro ? 'Turns retrograde' : 'Turns direct', fmtDate(new Date(r.st.t))) : ''}</dl>`);
      }).catch(() => this.set('events', ''));
    }
  }
}
