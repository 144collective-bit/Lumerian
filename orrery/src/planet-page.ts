// The planet page (#p=planet&id=mars), opened from the planet tiles on Home: one body as it stands now. Its place,
// speed and dignity; every aspect it is making, with how close each is and when it is exact; its transits to your
// chart; its cycle (when it entered its sign, when it leaves, its stations and the exact aspects ahead); and its
// meaning, cards, alchemy, astronomy and the books that speak of it.
import { TINT } from './planetTint';
import { geo, helio, speed, moonInfo, aspects, declination, activeTypes, isPoint, ASPECT_TYPES, type Aspect, type BodyId } from './ephemeris';
import { BODIES, SIGNS, ELEMENT_GLYPH, signOf, decanOf, formatDegree, dignity, dignityLabel, cardsForBody } from './correspondences';
import { BODY_TEXT, ASPECT_TEXT } from './lore';
import { buildChart, loadStore, houseOf, transitAspects, natalPoints, TRANSIT_BODIES, type Chart, type ChartAspect } from './natal';
import { loadProfile } from './profile';
import { HOUSE_TOPIC, ordinal, pointName } from './daily';
import { starHits } from './tools';
import { hc } from './fmt';
import { call } from './rpc';
import { nextEclipses, eclipseWeek, eclipseName, eclipseIcon, type Eclipse } from './eclipses';
import {
  carouselHtml, syncCarousel, stepCarousel, row, elLink, mapLink, period, loadVault, loadSky, vaultData, skyData,
  library, quotes, GUIDE_BODY, guideLink, hexc, exactTime,
} from './panel';

/** The bodies with a page, in the order the page steps through them: the ten planets, then Chiron and the Nodes. */
export const PLANET_ORDER: BodyId[] = ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto', 'chiron', 'node', 'snode'];
const isNode = (id: BodyId) => id === 'node' || id === 'snode';
/** what an eclipse is, as each of the bodies it is made of sees it; only these pages have an "Eclipses" section */
const ECLIPSE_NOTE: Partial<Record<BodyId, string>> = {
  sun: 'A solar eclipse is a New Moon close to the Nodes: the Moon passes in front of the Sun.',
  moon: 'A lunar eclipse is a Full Moon close to the Nodes: the Moon passes through the Earth’s shadow.',
  node: 'Eclipses come in pairs about every six months, when the New and Full Moons fall close to the Nodes.',
  snode: 'Eclipses come in pairs about every six months, when the New and Full Moons fall close to the Nodes.',
};
export const isPlanetPage = (id: string): id is BodyId => (PLANET_ORDER as string[]).includes(id);

export interface PlanetHooks {
  now(): Date;
  /** Show another body's page in place of this one. */
  go(id: BodyId): void;
  /** Leave for the 3D sky with the body selected. */
  sky(id: BodyId): void;
  /** Leave for the 3D sky with the aspect between two bodies open. */
  aspect(a: BodyId, b: BodyId): void;
  /** Leave for the 3D sky with a transit to a chart open (`owner` is "me" or the chart's name). */
  transit(body: BodyId, natal: string, natalLon: number, owner: string): void;
  home(): void;
  guide(path: string, body: BodyId): void;
  card(slug: string): void;
  welcome(): void;
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
const AU_KM = 149597870.7;
/** The short names of the sections, for the row that jumps between them. */
const JUMP: Record<string, string> = { position: 'Position', cycle: 'Ahead & behind', eclipse: 'Eclipses', aspects: 'Aspects', natal: 'Your chart', exact: 'Exact ahead', about: 'About', tarot: 'Tarot', alchemy: 'Alchemy', astro: 'Astronomy', lore: 'Correspondences', vault: 'Gaskell', library: 'Library' };
const OBLIQUITY = 23.44;
/** Mean daily motion along the zodiac, to say whether a body is running fast or slow. */
const MEAN_SPEED: Record<string, number> = {
  sun: 0.9856, moon: 13.176, mercury: 0.9856, venus: 0.9856, mars: 0.524, jupiter: 0.0831, saturn: 0.0335, uranus: 0.0117, neptune: 0.006, pluto: 0.004,
  chiron: 0.0195, node: 0.0529, snode: 0.0529,
};
const KIND: Record<string, string> = { luminary: 'Luminary', planet: 'Classical planet', modern: 'Outer planet', minor: 'Minor body', point: 'Point', earth: 'Earth' };
const KIND_OF: Partial<Record<BodyId, string>> = { chiron: 'Centaur · between Saturn and Uranus', node: 'Lunar node · where the Moon crosses the ecliptic northward', snode: 'Lunar node · where the Moon crosses the ecliptic southward' };

const fmtDay = (ms: number) => new Date(ms).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
const fmtWhen = (ms: number) => new Date(ms).toLocaleString(undefined, { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', ...hc() });
const fmtFull = (ms: number) => new Date(ms).toLocaleString(undefined, { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', ...hc() });
/** "in 3 days", "2 months ago": how far a moment is from now. */
function rel(ms: number, now: number): string {
  const d = (ms - now) / 864e5, a = Math.abs(d);
  const v = a < 1 / 24 ? `${Math.max(1, Math.round(a * 1440))} min` : a < 1.5 ? `${Math.round(a * 24)} h` : a < 60 ? `${Math.round(a)} days` : a < 730 ? `${Math.round(a / 30.44)} months` : `${(a / 365.25).toFixed(1)} years`;
  return d >= 0 ? `in ${v}` : `${v} ago`;
}
const signDeg = (lon: number) => { const s = signOf(lon); return `${formatDegree(lon)} ${s.glyph}\u2009${s.name}`; };
const isRetro = (id: BodyId, date: Date) => id !== 'sun' && id !== 'moon' && !isNode(id) && speed(id, date) < 0;
/** The signs a body rules, as "Aries and Scorpio". */
/** "the Sun", "the North Node", "Mars". */
const cap = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);
const the = (id: BodyId) => (id === 'sun' || id === 'moon' || isNode(id) ? 'the ' : '') + BODIES[id].name;
function rules(id: BodyId): string {
  const r = SIGNS.filter((s) => s.ruler === id || s.modernRuler === id).map((s) => s.name);
  return r.length ? `ruler of ${r.join(' and ')}` : '';
}

type Cycle = Awaited<ReturnType<typeof call<'cycle'>>>;

/** The aspects a body is making now. The South Node is not among the aspected bodies: it is always opposite the
 *  North Node, so each of the North Node's aspects at angle A is one of the South Node's at 180° − A, with the same orb. */
export function aspectsOf(id: BodyId, date: Date): Aspect[] {
  if (id !== 'snode') return aspects(date).filter((a) => a.a === id || a.b === id);
  const types = activeTypes();
  return aspects(date).filter((a) => a.a === 'node' || a.b === 'node').flatMap((a) => {
    const type = types.find((t) => t.angle === 180 - a.type.angle);
    return type && a.orb <= type.orb ? [{ ...a, a: 'snode' as BodyId, b: a.a === 'node' ? a.b : a.a, type }] : [];
  });
}
/** Transits of a body to a chart; the Nodes are not among the usual transiting bodies, so theirs are found here, at half orb. */
function transitsOf(id: BodyId, chart: Chart, date: Date): ChartAspect[] {
  if (TRANSIT_BODIES.includes(id)) return transitAspects(chart, date).aspects.filter((a) => a.a === id);
  const lon = geo(id, date).lon, out: ChartAspect[] = [];
  for (const n of natalPoints(chart)) {
    const d = Math.abs((((lon - n.lon) % 360) + 360) % 360), s = d > 180 ? 360 - d : d;
    for (const type of activeTypes()) { const orb = Math.abs(s - type.angle); if (orb <= type.orb * 0.5) { out.push({ a: id, b: n.id, aLon: lon, bLon: n.lon, type, orb }); break; } }
  }
  return out;
}
/** The Moon's path crossing the Sun's, for the Nodes, which are points and have no globe: the node shown is marked. */
function nodeDiagram(id: BodyId): string {
  const north = id === 'node';
  return `<svg class="pl-nodes" viewBox="-80 -80 160 160"><circle r="70" class="ecl"/><ellipse rx="70" ry="22" class="orbit" transform="rotate(-18)"/><circle r="9" class="earth"/>
    <g class="pt${north ? ' on' : ''}" transform="translate(-66.6 21.6)"><circle r="${north ? 7 : 4}"/></g><g class="pt${north ? '' : ' on'}" transform="translate(66.6 -21.6)"><circle r="${north ? 4 : 7}"/></g>
    <text x="-66.6" y="44" class="lbl${north ? ' on' : ''}">☊</text><text x="66.6" y="-32" class="lbl${north ? '' : ' on'}">☋</text></svg>`;
}

export class PlanetPage {
  id: BodyId = 'sun';
  private cache: Record<string, string> = {};
  private cycleFor = '';
  private cycleData: Cycle | null = null;
  private exactKey = '';
  private exactTimes = new Map<string, number | null>();
  private timer = 0;
  private slide = 0;
  private jumpKey = '';
  private jumpRaf = 0;
  /** The section the page was opened at, scrolled to once it has drawn ("exact"); empty once there. */
  private pending = '';

  constructor(private el: HTMLElement, private hooks: PlanetHooks) {
    el.addEventListener('click', (e) => this.click(e));
    el.addEventListener('scroll', (e) => { const t = e.target as HTMLElement; if (t.classList?.contains('track')) requestAnimationFrame(() => syncCarousel(t)); }, true);
    el.addEventListener('scroll', () => { cancelAnimationFrame(this.jumpRaf); this.jumpRaf = requestAnimationFrame(() => this.markJump()); }, { passive: true });
    el.addEventListener('keydown', (e) => {
      const track = (e.target as HTMLElement).closest?.('.track');
      if (track && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) { e.preventDefault(); stepCarousel(track.closest<HTMLElement>('.carousel')!, e.key === 'ArrowLeft' ? -1 : 1); }
    });
    // the arrow keys step through the planets when nothing on the page has taken them
    document.addEventListener('keydown', (e) => {
      if (el.hidden || e.defaultPrevented || e.altKey || e.metaKey || e.ctrlKey) return;
      if ((e.target as HTMLElement).closest?.('input, textarea, select, .track, [contenteditable]')) return;
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); this.step(e.key === 'ArrowLeft' ? -1 : 1); }
    });
    this.swipes();
  }

  private click(e: Event) {
    const t = e.target as HTMLElement, hit = (s: string) => t.closest<HTMLElement>(s);
    let x: HTMLElement | null;
    if ((x = hit('[data-jump]'))) { this.pending = ''; this.jumpTo(x.dataset.jump!, true); return; }
    if ((x = hit('[data-pl-step]'))) this.step(Number(x.dataset.plStep));
    else if ((x = hit('[data-pl-go]'))) { const id = x.dataset.plGo as BodyId; if (id !== this.id) { this.slide = PLANET_ORDER.indexOf(id) > PLANET_ORDER.indexOf(this.id) ? 1 : -1; this.hooks.go(id); } }
    else if (hit('[data-pl-sky]')) this.hooks.sky(this.id);
    else if ((x = hit('[data-pl-asp]'))) { const [a, b] = x.dataset.plAsp!.split('|') as BodyId[]; this.hooks.aspect(a, b); }
    else if ((x = hit('[data-pl-transit]'))) { const [b, n, lon, ...who] = x.dataset.plTransit!.split('|'); this.hooks.transit(b as BodyId, n, Number(lon), who.join('|')); }
    else if (hit('[data-pl-home]')) this.hooks.home();
    else if (hit('[data-pl-cast]')) this.hooks.welcome();
    else if ((x = hit('[data-guide]'))) { e.preventDefault(); this.hooks.guide(x.dataset.guide!, this.id); }
    else if ((x = hit('.carousel [data-page]'))) this.hooks.card(x.closest('.carousel')!.querySelector<HTMLElement>('.slide.active')!.dataset.slug!);
    else if ((x = hit('[data-car]'))) stepCarousel(x.closest<HTMLElement>('.carousel')!, Number(x.dataset.car));
    else if ((x = hit('.slide')) && !x.classList.contains('active')) stepCarousel(x.closest<HTMLElement>('.carousel')!, Number(x.dataset.i) - Number(x.parentElement!.querySelector<HTMLElement>('.slide.active')!.dataset.i));
    else hit('.card-flip')?.classList.toggle('flipped');
  }

  private step(dir: number) {
    const i = PLANET_ORDER.indexOf(this.id), n = PLANET_ORDER.length;
    this.slide = dir;
    this.hooks.go(PLANET_ORDER[(i + dir + n) % n]);
    try { navigator.vibrate?.(6); } catch { /* no haptics */ }
  }

  /** Swiping left or right on the hero moves to the next or previous body. */
  private swipes() {
    let x0 = 0, y0 = 0, on = false;
    this.el.addEventListener('touchstart', (e) => {
      on = e.touches.length === 1 && !!(e.target as HTMLElement).closest('.pl-hero'); if (!on) return;
      x0 = e.touches[0].clientX; y0 = e.touches[0].clientY;
    }, { passive: true });
    this.el.addEventListener('touchend', (e) => {
      if (!on) return; on = false;
      const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0;
      if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) this.step(dx < 0 ? 1 : -1);
    }, { passive: true });
  }

  private myChart(): Chart | null {
    const p = loadProfile(), store = loadStore();
    const b = store.charts.find((c) => c.id === p.me) ?? (store.charts.length === 1 ? store.charts[0] : null);
    try { return b ? buildChart(b, store.system) : null; } catch { return null; }
  }

  /** Scrolls to a section and moves focus to its heading, so a screen reader or keyboard carries on from there. */
  private jumpTo(key: string, smooth: boolean) {
    const sec = this.el.querySelector<HTMLElement>(`[data-s="${key}"]`); if (!sec || sec.hidden) return;
    sec.scrollIntoView({ behavior: smooth && !matchMedia('(prefers-reduced-motion: reduce)').matches ? 'smooth' : 'auto', block: 'start' });
    const h = sec.querySelector<HTMLElement>('h3'); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); }
  }

  /** Goes to the section the page was opened at once it has something in it. "Exact ahead" and "Ahead & behind" are
   *  worked out in the background, so this waits for them; with no exact aspect ahead it falls back to the aspects now. */
  private tryPending() {
    const key = this.pending; if (!key) return;
    const sec = this.el.querySelector<HTMLElement>(`[data-s="${key}"]`);
    const ready = this.cache[key] !== undefined || (key !== 'cycle' && key !== 'exact');
    if (!sec || !ready) return;
    if (!this.cache[key] && key !== 'aspects' && this.cache[key] !== undefined) { this.pending = 'aspects'; this.tryPending(); return; }
    this.pending = '';
    // after the page has laid out (and after the page change has put it back at the top)
    requestAnimationFrame(() => requestAnimationFrame(() => {
      this.jumpTo(key, false);
      // the aspects above can grow a line once their exact times are found; settle on the section again if nothing moved it
      const top = this.el.scrollTop; window.setTimeout(() => { if (this.el.scrollTop === top && !this.el.hidden) sec.scrollIntoView({ block: 'start' }); }, 700);
    }));
  }

  /** Draws the page for a body, at the top or at one of its sections ("exact"). Called each time the page is shown. */
  show(id: string, section = '') {
    if (!isPlanetPage(id)) id = 'sun';
    const body = id as BodyId, changed = body !== this.id || !this.el.innerHTML;
    this.id = body; this.el.dataset.planet = body;
    this.pending = JUMP[section] ? section : ''; this.el.dataset.section = this.pending;
    window.clearInterval(this.timer);
    // the positions are redrawn each minute while the page is open
    this.timer = window.setInterval(() => { if (this.el.hidden) { window.clearInterval(this.timer); return; } this.refresh(); }, 60000);
    if (!changed) { this.refresh(); this.tryPending(); return; }
    const lore = BODIES[body], i = PLANET_ORDER.indexOf(body), n = PLANET_ORDER.length;
    const prev = BODIES[PLANET_ORDER[(i - 1 + n) % n]], next = BODIES[PLANET_ORDER[(i + 1) % n]];
    this.cache = {}; this.exactKey = ''; this.exactTimes.clear();
    const sub = KIND_OF[body] ?? [KIND[lore.kind], rules(body)].filter(Boolean).join(' · ');
    this.el.innerHTML = `<div class="page-in pl-page${this.slide ? (this.slide > 0 ? ' from-right' : ' from-left') : ''}" style="--pl:${TINT[body]}">
      <div class="pl-top"><button class="pl-back" data-pl-home aria-label="Back to Home">‹ Home</button></div>
      <nav class="pl-strip" aria-label="Planets">${PLANET_ORDER.map((p) => `<button data-pl-go="${p}" class="${p === body ? 'on' : ''}" aria-label="${BODIES[p].name}"${p === body ? ' aria-current="page"' : ''} title="${BODIES[p].name}">${BODIES[p].glyph}</button>`).join('')}</nav>
      <header class="pl-hero">
        <button class="pl-arrow" data-pl-step="-1" aria-label="Previous: ${prev.name}">‹</button>
        <div class="pl-globe-wrap" aria-hidden="true">${isNode(body) ? nodeDiagram(body) : `${body === 'saturn' ? '<div class="pl-ring back"></div>' : ''}<div class="pl-globe pl-${body}" style="background-image:url(textures/${body === 'chiron' ? 'rock' : body}.jpg)"></div>`}${body === 'saturn' ? '<div class="pl-ring front"></div>' : ''}${body === 'moon' ? phaseShade(moonInfo(this.hooks.now()).angle) : ''}</div>
        <div class="pl-head">
          <p class="pl-kind">${esc(sub)}</p>
          <h2><span class="pl-g" aria-hidden="true">${lore.glyph}</span>${lore.name}</h2>
          <p class="pl-blurb">${esc(lore.blurb)}</p>
          <div data-s="at"></div>
        </div>
        <button class="pl-arrow" data-pl-step="1" aria-label="Next: ${next.name}">›</button>
      </header>
      <div class="btn-row centre pl-acts"><button data-pl-sky>See ${the(body)} in the 3D sky</button></div>
      <nav class="pl-jump" aria-label="Sections of this page"></nav>
      <div class="pl-grid">
        <section class="pl-card" data-s="position"></section>
        <section class="pl-card" data-s="cycle"><h3>Ahead &amp; behind</h3><p class="note">Calculating…</p></section>
        <section class="pl-card" data-s="eclipse" hidden></section>
        <section class="pl-card wide" data-s="aspects"></section>
        <section class="pl-card wide" data-s="natal"></section>
        <section class="pl-card wide" data-s="exact"></section>
        <section class="pl-card wide" data-s="about"></section>
        <section class="pl-card wide" data-s="tarot"></section>
        <section class="pl-card" data-s="alchemy"></section>
        <section class="pl-card" data-s="astro"></section>
        <section class="pl-card" data-s="lore"></section>
        <section class="pl-card" data-s="vault"></section>
        <section class="pl-card wide" data-s="library"></section>
      </div></div>`;
    this.slide = 0; this.jumpKey = '';
    this.drawStatic();
    this.refresh();
  }

  private set(section: string, html: string) {
    if (this.cache[section] === html) return;
    this.cache[section] = html;
    const s = this.el.querySelector<HTMLElement>(`[data-s="${section}"]`);
    if (s) { s.innerHTML = html; s.hidden = !html; }
    this.drawJumps();
    if (section === this.pending) this.tryPending();
  }

  /** The row of section names under the hero, kept in step with the sections that have something to show. */
  private drawJumps() {
    const bar = this.el.querySelector<HTMLElement>('.pl-jump'); if (!bar) return;
    const secs = [...this.el.querySelectorAll<HTMLElement>('.pl-grid [data-s]')].filter((x) => !x.hidden && x.querySelector('h3') && JUMP[x.dataset.s!]);
    const key = secs.map((x) => x.dataset.s).join(' ');
    if (key === this.jumpKey) return;
    this.jumpKey = key;
    bar.innerHTML = secs.map((x) => `<button data-jump="${x.dataset.s}">${JUMP[x.dataset.s!]}</button>`).join('');
    this.markJump();
  }

  /** Light the name of the section being read. */
  private markJump() {
    const bar = this.el.querySelector<HTMLElement>('.pl-jump'); if (!bar || !bar.children.length) return;
    const line = bar.getBoundingClientRect().bottom + 16; // a jumped-to section rests 12px under the bar, give or take a fraction
    let on = '';
    for (const b of bar.querySelectorAll<HTMLElement>('[data-jump]')) { const sec = this.el.querySelector<HTMLElement>(`[data-s="${b.dataset.jump}"]`); if (sec && sec.getBoundingClientRect().top <= line) on = b.dataset.jump!; }
    for (const b of bar.querySelectorAll<HTMLElement>('[data-jump]')) {
      const lit = b.dataset.jump === on; if (b.classList.contains('on') === lit) continue;
      b.classList.toggle('on', lit); if (lit) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current');
      if (lit) bar.scrollTo({ left: b.offsetLeft - (bar.clientWidth - b.offsetWidth) / 2, behavior: 'smooth' });
    }
  }

  /** The parts that do not move with the minutes: meaning, cards, correspondences and the books. */
  private drawStatic() {
    const id = this.id, lore = BODIES[id], date = this.hooks.now(), lon = geo(id, date).lon, sign = signOf(lon);
    this.set('about', `<h3>About ${the(id)}</h3><p class="lore">${BODY_TEXT[id]}</p>${guideLink(GUIDE_BODY[id] ? `planets/${GUIDE_BODY[id]}` : '', lore.name)}`);
    const linked = cardsForBody(id, lon);
    this.set('tarot', `<h3>Tarot <small>${linked.length} connected cards · swipe, tap to turn</small></h3>${carouselHtml(linked)}`);
    this.set('alchemy', `<h3>Alchemy</h3><dl>
      ${row('Element now', `${elLink(sign.element)}`)}
      ${row('Operation', `${sign.process} <i>(the work of ${sign.name})</i>`)}
      ${row('Metal', lore.metal)}${row('Principle', lore.principle)}</dl>${['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn'].includes(id) ? mapLink(`p-${id}`, lore.name) : ''}`);
    const loreRows = row('Day', lore.day) + row('Colour', lore.colour) + row('Sephirah', lore.sephirah) + row('Hebrew letter', lore.letter) + row('Deities', lore.deities);
    this.set('lore', loreRows ? `<h3>Correspondences</h3><dl>${loreRows}</dl>` : '');
    loadVault(() => { if (this.id === id) this.drawBooks(); });
    loadSky(() => { if (this.id === id) this.drawBooks(); });
    this.drawBooks();
  }

  private drawBooks() {
    const id = this.id, sign = signOf(geo(id, this.hooks.now()).lon), v = vaultData(), sky = skyData();
    const q = quotes(v?.body[id]) + quotes(v?.sign[sign.name]?.slice(0, 1));
    this.set('vault', q ? `<h3>From Gaskell’s Dictionary</h3>${q}` : '');
    this.set('library', library(sky?.body[id], BODIES[id].name));
  }

  /** Everything that moves: place, speed, aspects, transits and the cycle. */
  refresh() {
    if (this.el.hidden) return;
    const id = this.id, date = this.hooks.now(), now = date.getTime();
    const g = geo(id, date), sign = signOf(g.lon), si = SIGNS.indexOf(sign), decan = decanOf(g.lon), v = speed(id, date), rx = isRetro(id, date);
    const ratio = Math.abs(v) / MEAN_SPEED[id], pace = ratio < 0.12 ? 'Stationary' : ratio < 0.75 ? 'Slow' : ratio > 1.25 ? 'Fast' : 'Average pace';
    const dig = dignity(id, si), decl = declination(id, date), chart = this.myChart();
    const house = chart?.cusps ? houseOf(g.lon, chart.cusps) : null;

    this.set('at', `<p class="pl-at"><span class="pl-sg" aria-hidden="true">${sign.glyph}</span><span class="deg">${formatDegree(g.lon)} <b>${sign.name}</b>${rx ? ' <span class="rx" title="Retrograde">℞</span>' : ''}</span></p>
      <div class="chips"><span class="chip el-${sign.element}">${ELEMENT_GLYPH[sign.element]} ${sign.element}</span><span class="chip">${sign.modality}</span>
        <span class="chip${rx ? ' rx' : ''}">${isNode(id) ? (v < 0 ? 'Moving backward, as usual' : 'Briefly forward') : rx ? '℞ Retrograde' : 'Direct'}</span><span class="chip">${dignityLabel(id, si)}</span>${house ? `<span class="chip">Your ${ordinal(house)} house</span>` : ''}</div>`);

    const star = starHits([{ id, lon: g.lon }], date, 1.5)[0];
    this.set('position', `<h3>Position &amp; motion</h3><dl>
      ${row('Place', `${formatDegree(g.lon)} ${sign.glyph} ${sign.name} <small>(${g.lon.toFixed(2)}° of the zodiac)</small>`)}
      ${row('Decan', `${decan.ordinal} of ${sign.name} · ${BODIES[decan.ruler].glyph} ${BODIES[decan.ruler].name} · ${esc(decan.card.title)}`)}
      ${row('Sign ruler', `<button class="inline" data-pl-go="${sign.ruler}">${BODIES[sign.ruler].glyph} ${BODIES[sign.ruler].name}</button>${sign.modernRuler ? ` · modern <button class="inline" data-pl-go="${sign.modernRuler}">${BODIES[sign.modernRuler].glyph} ${BODIES[sign.modernRuler].name}</button>` : ''}`)}
      ${row('Motion', `${isNode(id) ? (v < 0 ? 'Backward' : 'Forward') : rx ? 'Retrograde' : 'Direct'}, ${Math.abs(v).toFixed(Math.abs(v) >= 2 ? 2 : Math.abs(v) >= 0.1 ? 3 : 4)}° a day`)}
      ${row('Pace', `${pace} <small>(${Math.round(ratio * 100)}% of its mean ${MEAN_SPEED[id] >= 0.1 ? MEAN_SPEED[id].toFixed(2) : MEAN_SPEED[id].toFixed(4)}°/day)</small>`)}
      ${row('Declination', `${Math.abs(decl).toFixed(2)}° ${decl >= 0 ? 'N' : 'S'}${Math.abs(decl) > OBLIQUITY ? ' · <b>out of bounds</b>' : ''}`)}
      ${row('Latitude', id === 'sun' || isPoint(id) ? undefined : `${Math.abs(g.lat).toFixed(2)}° ${g.lat >= 0 ? 'N' : 'S'} of the ecliptic`)}
      ${row('Fixed star', star ? `✶ ${star.star} · ${star.orb.toFixed(1)}° <i>(${star.nature})</i>` : undefined)}
      </dl>${dig ? `<p class="dignity">${dig}</p>` : ''}
      ${Math.abs(decl) > OBLIQUITY ? '<p class="note">Out of bounds: farther north or south than the Sun ever goes, said to act unconventionally, beyond the usual rules.</p>' : ''}`);

    // aspects to the other bodies now
    const mine = aspectsOf(id, date).sort((a, b) => a.orb / a.type.orb - b.orb / b.type.orb);
    const key = mine.map((a) => `${a.a}${a.b}${a.type.angle}${a.applying ? 1 : 0}`).join(',') + Math.floor(now / 3600000);
    if (key !== this.exactKey) { this.exactKey = key; this.exactTimes.clear(); window.setTimeout(() => this.findExact(key, mine.map((a) => ({ a: a.a, b: a.b, angle: a.type.angle, applying: a.applying }))), 30); }
    this.set('aspects', `<h3>Aspects now <small>${mine.length ? `${mine.length} with the other planets · tap one to see it in the sky` : ''}</small></h3>${mine.length ? `<ul class="pl-asps">${mine.map((a) => {
      const other = a.a === id ? a.b : a.a, ol = geo(other, date).lon, strength = Math.max(4, (1 - a.orb / a.type.orb) * 100), k = `${a.a}|${a.b}`, ex = this.exactTimes.get(k);
      return `<li><button class="pl-asp" data-pl-asp="${a.a}|${a.b}">
        <span class="pl-ag" style="color:${hexc(a.type.color)}" aria-hidden="true">${a.type.glyph}</span>
        <span class="pl-at2"><b>${a.type.name} ${BODIES[other].glyph} ${BODIES[other].name}</b><small>${BODIES[other].name} at ${signDeg(ol)}${isRetro(other, date) ? ' ℞' : ''} · ${esc(ASPECT_TEXT[a.type.angle]?.key ?? '')}</small>
          <span class="meter" aria-hidden="true"><i style="width:${strength.toFixed(0)}%"></i></span>
          <small class="pl-orb">Orb ${a.orb.toFixed(2)}° of ${a.type.orb}° · ${a.applying ? 'applying, growing stronger' : 'separating, fading'}${ex === undefined ? '' : ex === null ? '' : ` · ${a.applying ? 'exact' : 'was exact'} ${fmtWhen(ex)}`}</small></span>
        <span class="pl-chev" aria-hidden="true">›</span></button></li>`;
    }).join('')}</ul>` : `<p class="note">${cap(the(id))} makes no major aspect to another planet at the moment.</p>`}`);

    // transits to your own chart
    if (!chart) this.set('natal', `<h3>In your chart</h3><p class="note">Add your birth details to see where ${the(id)} falls in your chart and what it is touching there.</p><div class="btn-row"><button data-pl-cast>Cast your chart</button></div>`);
    else {
      const nn = chart.placements.find((p) => p.id === 'node');
      const natal = id === 'snode' ? (nn ? { lon: (nn.lon + 180) % 360 } : undefined) : chart.placements.find((p) => p.id === id);
      const hits = transitsOf(id, chart, date).sort((a, b) => a.orb - b.orb);
      const nh = natal && chart.cusps ? houseOf(natal.lon, chart.cusps) : null, owner = chart.birth.id === loadProfile().me ? 'me' : chart.birth.name;
      this.set('natal', `<h3>In your chart <small>${esc(chart.birth.name)}</small></h3><dl>
        ${natal ? row(`Natal ${BODIES[id].name}`, `${signDeg(natal.lon)}${nh ? ` · ${ordinal(nh)} house` : ''}`) : ''}
        ${house ? row('Transiting', `your ${ordinal(house)} house, of ${HOUSE_TOPIC[house]}`) : row('Houses', '<small>Add a birth time to see houses.</small>')}</dl>
        ${hits.length ? `<ul class="pl-asps">${hits.map((a) => `<li><button class="pl-asp" data-pl-transit="${id}|${a.b}|${a.bLon}|${esc(owner)}">
          <span class="pl-ag" style="color:${hexc(a.type.color)}" aria-hidden="true">${a.type.glyph}</span>
          <span class="pl-at2"><b>${a.type.name} your ${pointName(a.b)}</b><small>Natal ${pointName(a.b)} at ${signDeg(a.bLon)} · orb ${a.orb.toFixed(2)}°</small></span><span class="pl-chev" aria-hidden="true">›</span></button></li>`).join('')}</ul>`
        : `<p class="note">${cap(the(id))} is not touching any point of your chart right now.</p>`}`);
    }

    this.drawAstro(date);
    this.set('eclipse', ECLIPSE_NOTE[id] ? this.eclipseHtml(date) : '');
    this.loadCycle(now);
  }

  /** When each current aspect is (or was) exact, worked out one at a time after the page has drawn. */
  private findExact(key: string, list: { a: BodyId; b: BodyId; angle: number; applying: boolean }[]) {
    const next = list.shift();
    if (!next || key !== this.exactKey || this.el.hidden) { if (!next && key === this.exactKey) { delete this.cache.aspects; this.refresh(); } return; }
    this.exactTimes.set(`${next.a}|${next.b}`, exactTime(next.a, next.b, next.angle, this.hooks.now(), next.applying));
    window.setTimeout(() => this.findExact(key, list), 0);
  }

  private drawAstro(date: Date) {
    const id = this.id, g = geo(id, date), lightMin = g.dist * 8.316746;
    if (isNode(id)) {
      this.set('astro', `<h3>Astronomy</h3><p class="note">Not a body but a point: one of the two places where the Moon’s orbit, tilted about 5° to the Sun’s path, crosses it. Eclipses happen only when a New or Full Moon falls near the Nodes.</p>
        <dl>${row('Circuit of the zodiac', `${period(id)}, moving backward`)}${row('Opposite', `<button class="inline" data-pl-go="${id === 'node' ? 'snode' : 'node'}">${BODIES[id === 'node' ? 'snode' : 'node'].glyph} ${BODIES[id === 'node' ? 'snode' : 'node'].name}</button> at ${signDeg(geo(id === 'node' ? 'snode' : 'node', date).lon)}`)}</dl>`);
      return;
    }
    let moonRows = '';
    if (id === 'moon') {
      const m = moonInfo(date);
      moonRows = row('Phase', `${m.name} · ${(m.illum * 100).toFixed(0)}% lit`) + row('Next New Moon', m.nextNew ? fmtFull(m.nextNew.getTime()) : '') + row('Next Full Moon', m.nextFull ? fmtFull(m.nextFull.getTime()) : '');
    }
    const hs = id === 'sun' ? 0 : Math.hypot(...helio(id, date));
    this.set('astro', `<h3>Astronomy</h3><dl>${moonRows}
      ${row('From Earth', id === 'moon' ? `${Math.round(g.dist * AU_KM).toLocaleString()} km` : `${g.dist.toFixed(3)} AU · ${(g.dist * AU_KM / 1e6).toFixed(1)} million km`)}
      ${id === 'sun' || id === 'moon' ? '' : row('From the Sun', `${hs.toFixed(3)} AU`)}
      ${row('Light time', lightMin < 1 ? `${(lightMin * 60).toFixed(2)} s` : lightMin < 90 ? `${lightMin.toFixed(1)} min` : `${(lightMin / 60).toFixed(2)} h`)}
      ${row(id === 'sun' ? 'Zodiac circuit' : 'Orbital period', period(id))}</dl>`);
  }

  /** The next solar and lunar eclipses, soonest first, with the Node each falls near; gold in eclipse week. */
  private eclipseHtml(date: Date): string {
    const now = date.getTime(), { solar, lunar } = nextEclipses(date), week = eclipseWeek(date);
    const near = (e: Eclipse) => { const d = ((e.lon - geo('node', new Date(e.at)).lon) % 360 + 360) % 360; return d < 90 || d > 270 ? BODIES.node : BODIES.snode; };
    const rows = [solar, lunar].sort((a, b) => a.at - b.at).map((e) => { const n = near(e);
      return row(`${eclipseIcon(e.solar)} ${eclipseName(e).replace(/ eclipse$/, '')}`, `${fmtFull(e.at)} at ${signDeg(e.lon)} <small>${e.at <= now ? 'today' : rel(e.at, now)} · near the ${n.glyph}\u2009${n.name}</small>`); });
    const head = week ? `<p class="pl-ecl-now">${eclipseIcon(week.solar)} Eclipse week: ${eclipseName(week).toLowerCase()} in ${signOf(week.lon).name} ${week.at <= now ? 'today' : rel(week.at, now)}</p>` : '';
    return `<h3>Eclipses</h3>${head}<dl>${rows.join('')}</dl><p class="note">${ECLIPSE_NOTE[this.id]}</p>`;
  }

  /** The cycle is searched for in the background worker, once a day per body (every hour for the Moon). */
  private loadCycle(now: number) {
    const id = this.id, key = `${id}:${Math.floor(now / (id === 'moon' ? 3600000 : 864e5))}`;
    if (key === this.cycleFor) { if (this.cycleData) this.drawCycle(this.cycleData, now); return; }
    this.cycleFor = key; this.cycleData = null;
    call('cycle', id, now).then((c) => { if (this.cycleFor !== key) return; this.cycleData = c; this.drawCycle(c, now); })
      .catch(() => { if (this.cycleFor === key) this.set('cycle', ''); });
  }

  private drawCycle(c: Cycle, now: number) {
    const id = this.id, name = BODIES[id].name, sign = signOf(geo(id, new Date(now)).lon);
    const parts: string[] = [];
    if (c.entered && c.leaves) {
      const frac = Math.min(1, Math.max(0, (now - c.entered.t) / (c.leaves.t - c.entered.t)));
      parts.push(`<div class="pl-span"><div class="pl-span-ends"><span>${sign.glyph} ${sign.name}</span><span>${SIGNS[c.leaves.sign].glyph} ${SIGNS[c.leaves.sign].name}</span></div>
        <div class="meter" aria-hidden="true"><i style="width:${(frac * 100).toFixed(0)}%"></i></div>
        <p class="note">${Math.round(frac * 100)}% of its time in ${sign.name}${isNode(id) ? '. The Nodes move backward through the zodiac, so the sign before comes next' : c.leaves.sign !== (SIGNS.indexOf(sign) + 1) % 12 ? ` (it backs into ${SIGNS[c.leaves.sign].name} next)` : ''}.</p></div>`);
    }
    const rows: string[] = [];
    if (c.entered) rows.push(row(`Entered ${sign.name}`, `${fmtDay(c.entered.t)} <small>${rel(c.entered.t, now)}</small>`));
    if (c.leaves) rows.push(row(`Enters ${SIGNS[c.leaves.sign].name}`, `${fmtFull(c.leaves.t)} <small>${rel(c.leaves.t, now)}</small>`));
    const rx = isRetro(id, new Date(now)), [s1, s2] = c.stations;
    if (id === 'sun' || id === 'moon') rows.push(row('Stations', `<small>The ${name} never turns retrograde.</small>`));
    else if (isNode(id)) rows.push(row('Direction', '<small>Always backward on average, about one sign every 18½ months; the true Node wobbles briefly forward now and then.</small>'));
    else if (rx) {
      if (c.lastStation) rows.push(row('Retrograde since', `${fmtDay(c.lastStation.t)} at ${signDeg(c.lastStation.lon)}`));
      if (s1) rows.push(row('Turns direct', `${fmtFull(s1.t)} at ${signDeg(s1.lon)} <small>${rel(s1.t, now)}</small>`));
    } else {
      if (c.lastStation) rows.push(row('Direct since', `${fmtDay(c.lastStation.t)} at ${signDeg(c.lastStation.lon)}`));
      if (s1) rows.push(row('Next retrograde', `${fmtFull(s1.t)} at ${signDeg(s1.lon)} <small>${rel(s1.t, now)}</small>`));
      if (s2) rows.push(row('Direct again', `${fmtDay(s2.t)} at ${signDeg(s2.lon)}`));
    }
    this.set('cycle', `<h3>Ahead &amp; behind</h3>${parts.join('')}<dl>${rows.join('')}</dl>${rx && s1 ? '<p class="note">A retrograde is the time to review, revisit and redo what this planet governs, rather than to start it fresh.</p>' : ''}`);
    const ahead = c.exact.filter((x) => x.t > now);
    this.set('exact', ahead.length ? `<h3>Exact aspects ahead <small>the next ${c.days} days</small></h3><ul class="rows pl-ahead">${ahead.map((x) => { const type = ASPECT_TYPES.find((a) => a.angle === x.angle)!;
      return `<li><button data-pl-go="${x.b}"><span class="ev-g" aria-hidden="true" style="color:${hexc(type.color)}">${BODIES[id].glyph} ${type.glyph} ${BODIES[x.b].glyph}</span><span class="ev-t">${cap(the(id))} ${VERB[x.angle]} ${the(x.b)}<small>${rel(x.t, now)}</small></span><span class="ev-d">${fmtWhen(x.t)}</span></button></li>`; }).join('')}</ul>` : '');
  }
}

/** Tonight's shadow on the Moon's globe: a dark disc with the lit part cut out of it. */
function phaseShade(angle: number): string {
  const r = 22, waxing = angle < 180, f = Math.cos((angle * Math.PI) / 180), rx = Math.abs(f) * r;
  const lit = `M22 0 A${r} ${r} 0 0 ${waxing ? 1 : 0} 22 44 A${rx.toFixed(2)} ${r} 0 0 ${f > 0 ? (waxing ? 0 : 1) : (waxing ? 1 : 0)} 22 0Z`;
  return `<svg class="pl-phase" viewBox="0 0 44 44"><defs><mask id="pl-lit"><rect width="44" height="44" fill="#fff"/><path d="${lit}" fill="#000"/></mask></defs><circle cx="22" cy="22" r="22.4" fill="rgba(3,4,12,.9)" mask="url(#pl-lit)"/></svg>`;
}
const VERB: Record<number, string> = { 0: 'meets', 60: 'sextiles', 90: 'squares', 120: 'trines', 180: 'opposes' };
