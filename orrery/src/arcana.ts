// The Arcana sheet: browse the deck, lay out spreads, walk the Tree of Life, follow the Great Work.
import { cardElement, dignities, ELEMENTS, ELEMENT_LORE } from './alchemy';
import { SPREADS, spreadGrid, spreadName } from './spreads';
import { geo, type BodyId } from './ephemeris';
import { BODIES, SIGNS, DECK, signOf, decanOf, formatDegree, tarotOpts, tiesOf, ELEMENT_GLYPH, type TarotCard, type Tie, type Element } from './correspondences';
import { cardInfo, courtFor, pathWhy, sephirahWhy, treeWhy, SEPHIROTH, PATHS, type CardInfo } from './cards';
import { call } from './rpc';
import { hc } from './fmt';
import { toast } from './modal';
import { morph } from './motion';
import { isStarred, toggleStar } from './profile';
import { cardText, cardTextReversed } from './lore';

interface Hooks { select(id: BodyId): void; selectSign(index: number): void; goTo(ms: number): void; journal(day: Date, line: string): void }

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
const PLANETS: BodyId[] = ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto'];
const name = (c: TarotCard) => (tarotOpts.gdTitles && cardInfo(c.slug).gdTitle ? cardInfo(c.slug).gdTitle! : c.title);

/** The letter each path carries, in order of the trumps (Aleph for The Fool … Tau for The World). */
/** A small element mark that opens the Alchemy wheel at that element. */
const elBadge = (e: Element | null) => (e ? `<a class="el-badge el-${e}" href="#p=alchemy&amp;g=wheel/${e.toLowerCase()}" title="${e} on the elements wheel">${ELEMENT_GLYPH[e]} ${e}</a>` : '');
const HEBREW = ['א', 'ב', 'ג', 'ד', 'ה', 'ו', 'ז', 'ח', 'ט', 'י', 'כ', 'ל', 'מ', 'נ', 'ס', 'ע', 'פ', 'צ', 'ק', 'ר', 'ש', 'ת'];
/** Where along its path a badge sits (0–1) when the midpoint would collide with another path's. */
const BADGE_AT: Record<number, number> = { 2: 0.37, 4: 0.42, 6: 0.42, 14: 0.3, 17: 0.55, 19: 0.55 };

export const OPERATIONS = [
  'Burning the matter down to ash, so that what is false is consumed.', 'The fluid thickens and takes on form.', 'The volatile is caught and made stable.',
  'The solid is returned to water and loosened.', 'A slow, steady heat ripens the matter.', 'Vapour rises and falls; the essence is drawn off pure.',
  'The body is raised to spirit and refined.', 'The subtle is divided from the gross.', 'The hard is softened like wax, made ready to receive.',
  'New life is quickened in the dead matter.', 'The power of the Stone is increased many times over.', 'The Stone is cast upon base metal, and the Work is complete.',
];

// ---- spreads ----
interface Reading { t: number; spread: string; question: string; cards: { slug: string; rev: boolean }[]; sky: string }
const loadReadings = (): Reading[] => { try { return JSON.parse(localStorage.getItem('orrery.readings') ?? '[]') ?? []; } catch { return []; } };

// Gaskell quotations for the trumps, shared with the panels' index
interface Quote { h: string; d: string }
let quotes: Record<string, Quote[]> | null = null;

export class Arcana {
  tab: 'cards' | 'spreads' | 'tree' | 'work' = 'cards';
  private filter = 'major';
  private detail: string | null = null;
  private reading: Reading | null = null;
  private picked = 0;
  private reversals = true;
  private date = new Date();
  private live = '';
  private nextStage: { sign: number; t: number } | null = null;
  private stageKey = '';
  private treeSel: { path?: number; seph?: number } | null = null;

  constructor(private el: HTMLElement, private tabs: HTMLElement, private hooks: Hooks) {
    tabs.addEventListener('click', (e) => {
      const b = (e.target as HTMLElement).closest<HTMLElement>('button[data-tab]');
      if (b) this.show(b.dataset.tab as Arcana['tab']);
    });
    el.addEventListener('click', (e) => this.onClick(e));
    el.addEventListener('keydown', (e) => { const g = (e.target as HTMLElement).closest?.('g[role="button"]'); if (g && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); this.onClick(e); } });
    el.addEventListener('change', (e) => { const t = e.target as HTMLInputElement; if (t.id === 'reversals') this.reversals = t.checked; });
    fetch('data/vault.json').then((r) => r.json()).then((v) => { quotes = v.card ?? {}; if (this.detail) this.render(); }).catch(() => { quotes = {}; });
  }

  show(tab: Arcana['tab']) {
    this.tab = tab; this.detail = null;
    this.tabs.querySelectorAll('button').forEach((b) => b.classList.toggle('active', b.dataset.tab === tab));
    this.render();
  }
  /** Open one card's page (from a panel carousel, a spread or the Tree). */
  openCard(slug: string) {
    this.tab = 'cards'; this.detail = slug;
    this.tabs.querySelectorAll('button').forEach((b) => b.classList.toggle('active', b.dataset.tab === 'cards'));
    this.render();
    this.el.scrollTop = 0;
  }
  /** Open a saved reading by its place in the list (newest first). */
  openReading(index: number) {
    const r = loadReadings()[index]; if (!r) return;
    this.tab = 'spreads'; this.detail = null; this.reading = r; this.picked = 0;
    this.tabs.querySelectorAll('button').forEach((b) => b.classList.toggle('active', b.dataset.tab === 'spreads'));
    this.render(); this.el.scrollTop = 0;
  }
  /** Redraw after an option such as the court convention has changed. */
  rerender() { this.render(); }

  refresh(date: Date) {
    this.date = date;
    const key = this.tab + (this.detail ?? '') + PLANETS.map((id) => Math.floor(geo(id, date).lon)).join();
    if (key !== this.live) { this.live = key; if (this.tab === 'tree' || this.tab === 'work' || this.tab === 'cards') this.renderLive(); }
  }

  // ---------- what is active in the sky ----------
  /** For each card, the planets that are standing on it now. */
  private active(): Map<string, BodyId[]> {
    const m = new Map<string, BodyId[]>();
    const add = (slug: string, id: BodyId) => m.set(slug, [...(m.get(slug) ?? []), id]);
    for (const id of PLANETS) {
      const lon = geo(id, this.date).lon;
      add(signOf(lon).card.slug, id); add(decanOf(lon).card.slug, id); add(courtFor(lon).slug, id);
    }
    return m;
  }

  private thumb(c: TarotCard, here: BodyId[] | undefined, rev = false): string {
    return `<button class="thumb${rev ? ' rev' : ''}" data-card="${c.slug}" aria-label="${esc(c.title)}"><img src="tarot/${c.slug}.webp" alt="" loading="lazy"><span>${esc(c.title)}</span>${here?.length ? `<i>${here.map((id) => BODIES[id].glyph).join('')}</i>` : ''}</button>`;
  }

  // ---------- rendering ----------
  private render() {
    this.live = '';
    if (this.tab === 'cards') this.el.innerHTML = this.detail ? this.detailHtml(cardInfo(this.detail)) : this.gridHtml();
    else if (this.tab === 'spreads') this.el.innerHTML = this.spreadsHtml();
    else if (this.tab === 'tree') this.el.innerHTML = `<p class="note">The planets sit on their spheres; the twenty-two trumps are the paths between. A path lights up when planets stand in its sign. Tap a sphere or a path to see why it holds what it does.</p><div data-s="tree"></div><div data-s="tree-info" aria-live="polite"></div><ul class="rows" data-s="tree-list"></ul>`;
    else this.el.innerHTML = `<div data-s="work"></div>`;
    this.renderLive();
  }

  private renderLive() {
    const part = (n: string) => this.el.querySelector<HTMLElement>(`[data-s="${n}"]`);
    if (this.tab === 'tree' && part('tree')) { part('tree')!.innerHTML = this.treeSvg(); part('tree-info')!.innerHTML = this.treeInfo(); part('tree-list')!.innerHTML = this.treeList(); }
    else if (this.tab === 'work' && part('work')) part('work')!.innerHTML = this.workHtml();
    else if (this.tab === 'cards' && this.detail && part('now')) part('now')!.innerHTML = this.nowHtml(cardInfo(this.detail));
    else if (this.tab === 'cards' && !this.detail && part('grid')) part('grid')!.innerHTML = this.gridCards();
  }

  private gridHtml(): string {
    const chips = [['major', 'Trumps'], ['wands', 'Wands'], ['cups', 'Cups'], ['swords', 'Swords'], ['pentacles', 'Pentacles'], ['now', 'In the sky now']];
    return `<div class="btn-row" style="margin:0 0 12px"><button data-tarot-page>✦ Open the Tarot page ›</button></div><div class="chips filter">${chips.map(([k, l]) => `<button class="chip${this.filter === k ? ' on' : ''}" data-filter="${k}">${l}</button>`).join('')}</div><div class="grid" data-s="grid">${this.gridCards()}</div>`;
  }
  private gridCards(): string {
    const act = this.active();
    const list = this.filter === 'now' ? DECK.filter((c) => act.has(c.slug) || PLANETS.some((id) => BODIES[id].card?.slug === c.slug)) : DECK.filter((c) => c.slug.startsWith(this.filter));
    return list.map((c) => this.thumb(c, act.get(c.slug))).join('');
  }

  /** Where the planets are, for working out a card's ties at a given moment. */
  private lons(d: Date): Partial<Record<BodyId, number>> {
    return Object.fromEntries(PLANETS.map((id) => [id, geo(id, d).lon]));
  }
  private tieRow(t: Tie): string {
    const who = t.body ? BODIES[t.body] : SIGNS[t.sign!], target = t.body && t.body !== 'earth' ? `data-body="${t.body}"` : t.sign !== undefined ? `data-sign="${t.sign}"` : 'disabled';
    return `<li><button class="tie" ${target}><span class="ev-g">${who.glyph}</span><span class="ev-t"><b>${esc(who.name)}</b> <small>${esc(t.role)}</small><em>${esc(t.why)}</em></span></button></li>`;
  }
  /** The sentence that says what a card is, before anything about today's sky. */
  private essence(i: CardInfo): string {
    const first = tiesOf(i.card.slug, Object.fromEntries(PLANETS.map((id) => [id, undefined]))).find((t) => !t.live);
    if (i.kind === 'page' && i.card.slug !== 'pentacles-11') return `The ${i.card.title} is ${i.attribution}.`;
    return first?.why ?? `${i.attribution}.`;
  }

  private nowHtml(i: CardInfo): string {
    const d = this.date, pos = (id: BodyId) => { const l = geo(id, d).lon; return `${formatDegree(l)} ${signOf(l).name}`; };
    const live = tiesOf(i.card.slug, this.lons(d)).filter((t) => t.live);
    const open = '';
    if (i.kind === 'planet' || (i.kind === 'element' && i.body)) {
      const b = BODIES[i.body!], at = pos(i.body!);
      return `<ul class="rows ties"><li><button class="tie" data-body="${i.body}"><span class="ev-g">${b.glyph}</span><span class="ev-t"><b>${b.name}</b> <small>at ${at}</small><em>${esc(i.card.title)} is ${i.kind === 'planet' ? '' : 'in modern use '}${b.name}\u2019s card, so it travels with the planet, which is now at ${at}.</em></span></button></li>${live.map((t) => this.tieRow(t)).join('')}</ul>`;
    }
    if (live.length) return `<ul class="rows ties">${live.map((t) => this.tieRow(t)).join('')}</ul>${open}`;
    if (i.kind === 'sign') return `<p class="note">No planets are in ${SIGNS[i.sign!].name} at the moment.</p>${open}`;
    if (i.kind === 'decan' || i.kind === 'court') return `<p class="note">No planets stand in these degrees at the moment.</p>`;
    return `<p class="note">This card stands for an element as a whole, so it has no single place in the zodiac.</p>`;
  }

  private detailHtml(i: CardInfo): string {
    const c = i.card, q = quotes?.[c.slug] ?? [], essence = this.essence(i);
    const opens = (i.body && i.body !== 'earth' ? `<button data-body="${i.body}">${BODIES[i.body].glyph} Open ${BODIES[i.body].name}</button>` : '') + (i.sign !== undefined ? `<button data-sign="${i.sign}">${SIGNS[i.sign].glyph} Open ${SIGNS[i.sign].name}</button>` : '');
    const ties = tiesOf(c.slug, Object.fromEntries(PLANETS.map((id) => [id, undefined]))).filter((t) => t.why !== essence);
    const tree = i.path
      ? `Path ${i.path.path}, the letter ${i.path.letter}, joining ${SEPHIROTH[i.path.from - 1].name} and ${SEPHIROTH[i.path.to - 1].name}`
      : i.sephirah ? `${i.sephirah.name} (${i.sephirah.meaning}) in ${i.world}` : '';
    return `<button class="back" data-back>‹ All cards</button>
      <div class="card-page"><span class="foil foil-wrap"><img src="tarot/${c.slug}.webp" alt="${esc(c.title)}"></span>
        <div><h3 class="cp-title">${esc(c.title)}<button class="star${isStarred(c.slug) ? ' on' : ''}" data-star="${c.slug}" aria-pressed="${isStarred(c.slug)}" aria-label="Star this card">${isStarred(c.slug) ? '★' : '☆'}</button></h3>${i.gdTitle ? `<p class="gd">${esc(i.gdTitle)}</p>` : c.subtitle ? `<p class="gd">${esc(c.subtitle)}</p>` : ''}
          <p class="attr">${esc(i.attribution)}</p>${elBadge(cardElement(c.slug))}<div class="btn-row"><button data-deck="${c.slug}">See it in the Deck ›</button></div></div></div>
      <section><h3>The card</h3><p class="lore">${esc(cardText(c.slug))}</p></section>
      <section><h3>Attribution</h3><p class="why">${esc(essence)}</p>${opens ? `<div class="btn-row">${opens}</div>` : ''}</section>
      <section><h3>Upright</h3><p class="state keyline">${esc(i.upright)}</p></section>
      <section><h3>Reversed</h3><p class="state dim keyline">${esc(i.reversed)}</p><p class="lore">${esc(cardTextReversed(c.slug))}</p></section>
      <section><h3>In the sky now</h3><div data-s="now">${this.nowHtml(i)}</div></section>
      ${ties.length ? `<section><h3>How it is connected <small>${ties.length}</small></h3><ul class="rows ties">${ties.map((t) => this.tieRow(t)).join('')}</ul></section>` : ''}
      ${tree ? `<section><h3>On the Tree of Life</h3><p class="why">${esc(treeWhy(i))}</p><div class="btn-row"><button data-tab-go="tree" data-tree-sel="${i.path ? 'p' + PATHS.indexOf(i.path) : 's' + i.sephirah!.n}">Show it on the Tree</button></div></section>` : ''}
      ${q.length ? `<section><h3>From Gaskell’s Dictionary</h3>${q.map((x) => `<blockquote><b>${esc(x.h.toLowerCase().replace(/(^|[\s(-])\w/g, (m) => m.toUpperCase()))}</b><p>${esc(x.d)}</p></blockquote>`).join('')}</section>` : ''}`;
  }

  // ---------- spreads ----------
  private spreadsHtml(): string {
    const r = this.reading, past = loadReadings();
    let html = `<p class="note">Hold a question in mind, then draw. Each reading is saved on this device with the sky at that moment.</p>
      <input id="question" type="text" maxlength="120" placeholder="Your question (optional)" value="${esc(r?.question ?? '')}">
      <label class="switch"><input type="checkbox" id="reversals" ${this.reversals ? 'checked' : ''}><span>Include reversed cards</span></label>
      <div class="btn-row draw-row">${SPREADS.map((s) => `<button data-draw="${s.id}" class="${r?.spread === s.id ? 'primary' : ''}">${s.name} <small>${s.positions.length}</small></button>`).join('')}</div>`;
    if (r) {
      const sp = SPREADS.find((s) => s.id === r.spread) ?? SPREADS[0], c = r.cards[this.picked], info = cardInfo(c.slug);
      const card = (k: number, place: string) => { const x = r.cards[k]; return `<button class="pos p${k + 1}${k === this.picked ? ' on' : ''}${x.rev ? ' rev' : ''}" data-pick="${k}" style="${place}animation-delay:${k * 90}ms" aria-label="${esc(sp.positions[k])}"><img src="tarot/${x.slug}.webp" alt=""><b>${k + 1}</b></button>`; };
      html += `${spreadGrid(sp, card)}
        <div class="car-cap"><p class="car-role">${this.picked + 1}. ${esc(sp.positions[this.picked])}</p><p class="state">${esc(name(info.card))}${c.rev ? ' <small>reversed</small>' : ''}</p>
          <p>${esc(c.rev ? info.reversed : info.upright)}</p><p class="lore">${esc(cardText(c.slug))}</p>${c.rev ? `<p class="lore rev-lore">${esc(cardTextReversed(c.slug))}</p>` : ''}<p class="why">${esc(this.essence(info))}</p>${this.dignityHtml(r.cards.map((x) => x.slug), this.picked, sp.positions)}${this.drawnSky(info, r.t)}
          <div class="btn-row centre"><button data-card="${c.slug}">Open the card</button><button data-go="${r.t}">View this sky</button></div></div>
        ${this.balanceHtml(r.cards.map((x) => x.slug))}${this.asAlchemy(r.cards.map((x) => x.slug), sp.positions)}<p class="legend-line centre">${esc(r.sky)}</p>`;
    }
    if (past.length) html += `<section><h3>Past readings</h3><ul class="rows past">${past.slice(0, 12).map((x, k) => `<li><button data-reading="${k}"><span class="ev-t"><b>${new Date(x.t).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', ...hc() })}</b> ${esc(spreadName(x.spread))}${x.question ? ': ' + esc(x.question) : ''}</span></button></li>`).join('')}</ul></section>`;
    return html;
  }

  /** The picked card's elemental dignity: how the cards laid either side of it strengthen or weaken it. */
  private dignityHtml(slugs: string[], k: number, positions: string[]): string {
    if (slugs.length < 2) return '';
    const d = dignities(slugs)[k], HOW = { same: 'the same element, strengthening it', friendly: 'a friendly element, supporting it', neutral: 'a neutral element', contrary: 'a contrary element, weakening it' };
    const near = d.by.map((x) => `${k > x.k ? 'Before it' : 'After it'}, ${esc(name(cardInfo(slugs[x.k]).card))} (${x.k + 1}. ${esc(positions[x.k] ?? '')}) is ${cardElement(slugs[x.k]) ?? 'a planet’s card'}: ${d.element && cardElement(slugs[x.k]) ? HOW[x.how] : 'no effect'}.`).join(' ');
    return `<div class="dignity"><p>${elBadge(d.element)} <b>${d.label[0].toUpperCase() + d.label.slice(1)}</b></p>${d.element ? `<p class="note">${near}</p>` : ''}
      <p class="legend-line"><a href="#p=alchemy&amp;g=tarot/dignities">Elemental dignities ›</a></p></div>`;
  }
  /** The elements of a whole reading: which leads, and which is missing. */
  private balanceHtml(slugs: string[]): string {
    if (slugs.length < 3) return '';
    const count = { Fire: 0, Air: 0, Water: 0, Earth: 0 } as Record<Element, number>;
    for (const s of slugs) { const e = cardElement(s); if (e) count[e]++; }
    const lead = ELEMENTS.slice().sort((a, b) => count[b] - count[a])[0], none = ELEMENTS.filter((e) => !count[e]);
    return `<section class="reading-els"><h3>Elements in this reading</h3><p class="els-row">${ELEMENTS.map((e) => `<span class="el-chip el-${e}${count[e] ? '' : ' off'}">${ELEMENT_GLYPH[e]} ${e} <b>${count[e]}</b></span>`).join('')}</p>
      <p class="note">${count[lead] ? `${lead} leads: ${esc(ELEMENT_LORE[lead].gift)}.` : ''}${none.length ? ` No ${none.join(' or ')}: ${esc(none.map((e) => ELEMENT_LORE[e].gift.split(',')[0]).join(', '))} may be what the question is missing.` : ''}</p></section>`;
  }

  /** The whole reading retold as alchemy: each card's element at work, the stage the balance suggests, and a practice. */
  private asAlchemy(slugs: string[], positions: string[]): string {
    if (slugs.length < 2) return '';
    const els = slugs.map(cardElement), count = { Fire: 0, Air: 0, Water: 0, Earth: 0 } as Record<Element, number>;
    for (const e of els) if (e) count[e]++;
    const lead = ELEMENTS.slice().sort((a, b) => count[b] - count[a])[0], missing = ELEMENTS.find((e) => !count[e]);
    const STAGE: Record<Element, [string, string, string]> = {
      Earth: ['nigredo', 'Nigredo, the blackening', 'The matter is heavy and real: the Work begins with what is stuck, slow or unfinished. Do not hurry it.'],
      Water: ['albedo', 'Albedo, the whitening', 'Feeling is washing the matter clean: let it be felt through before anything is decided.'],
      Air: ['citrinitas', 'Citrinitas, the yellowing', 'Understanding is dawning: name what you now see, and test it against the facts.'],
      Fire: ['rubedo', 'Rubedo, the reddening', 'The will is ready to act: what is understood can now be made real.'],
    };
    const [stageId, stageName, stageText] = STAGE[lead];
    const lines = slugs.map((slug, k) => {
      const e = els[k], c = cardInfo(slug).card;
      return `<li><b>${k + 1}. ${esc(positions[k] ?? '')}</b>: ${esc(name(c))} ${e ? `${elBadge(e)} ${esc(ELEMENT_LORE[e].verb)}` : '— a planet’s card, the catalyst that works on all four'}</li>`;
    }).join('');
    return `<details class="as-alchemy"><summary>Read this spread as alchemy</summary>
      <ol class="alc-lines">${lines}</ol>
      <p><b>The stage it suggests:</b> <a href="#p=alchemy&amp;g=work/${stageId}">${stageName}</a>, because ${lead} leads. ${esc(stageText)}</p>
      <p class="alc-prompt">${missing ? `To complete the Work, bring in ${missing}: ${esc(ELEMENT_LORE[missing].bring[0].toLowerCase())}.` : `All four elements are here: the Work has what it needs. ${esc(ELEMENT_LORE[lead].prompts[0])}`}</p></details>`;
  }

  /** Which planets stood on a card at the moment a reading was drawn. */
  private drawnSky(i: CardInfo, t: number): string {
    const d = new Date(t), at = (id: BodyId) => { const l = geo(id, d).lon; return `${BODIES[id].name} at ${formatDegree(l)} ${signOf(l).name}`; };
    const ids = [...new Set(tiesOf(i.card.slug, this.lons(d)).filter((x) => x.live).map((x) => x.body!))];
    const list = (a: string[]) => (a.length > 1 ? `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}` : a[0]);
    if (ids.length) return `<p class="note">When this was drawn, ${esc(list(ids.map(at)))} stood on this card, so it speaks with the sky behind it.</p>`;
    if (i.body && (i.kind === 'planet' || i.kind === 'element')) return `<p class="note">When this was drawn, its planet was ${esc(at(i.body))}.</p>`;
    return `<p class="note">No planet stood on this card when it was drawn.</p>`;
  }

  /** Lay out a spread from outside the sheet (the guide's "Draw this spread"). */
  drawSpread(id: string) {
    this.tab = 'spreads'; this.detail = null;
    this.tabs.querySelectorAll('button').forEach((b) => b.classList.toggle('active', b.dataset.tab === 'spreads'));
    this.draw(id);
  }
  private draw(id: string) {
    const sp = SPREADS.find((s) => s.id === id) ?? SPREADS[0]; id = sp.id;
    const order = DECK.map((c) => c.slug), rnd = new Uint32Array(order.length + sp.positions.length);
    crypto.getRandomValues(rnd);
    for (let i = order.length - 1; i > 0; i--) { const j = rnd[i] % (i + 1); [order[i], order[j]] = [order[j], order[i]]; }
    const d = this.date, sun = signOf(geo('sun', d).lon), moon = signOf(geo('moon', d).lon);
    const question = (this.el.querySelector<HTMLInputElement>('#question')?.value ?? '').trim();
    this.reading = { t: d.getTime(), spread: id, question, sky: `Drawn with the Sun in ${sun.name} and the Moon in ${moon.name}`,
      cards: sp.positions.map((_, k) => ({ slug: order[k], rev: this.reversals && rnd[order.length + k] % 2 === 1 })) };
    this.picked = 0;
    try { localStorage.setItem('orrery.readings', JSON.stringify([this.reading, ...loadReadings()].slice(0, 50))); } catch { /* storage unavailable */ }
    this.hooks.journal(d, `${sp.name}${question ? ` (${question})` : ''}: ${this.reading.cards.map((c) => cardInfo(c.slug).card.title + (c.rev ? ' reversed' : '')).join(', ')}.`);
    this.render();
    toast('Reading saved to your journal');
  }

  // ---------- Tree of Life ----------
  private pathState(n: number) {
    const info = cardInfo(`major-${String(n).padStart(2, '0')}`);
    const here = info.kind === 'sign' ? PLANETS.filter((id) => Math.floor(geo(id, this.date).lon / 30) === info.sign) : [];
    return { info, here };
  }
  private treeSvg(): string {
    // the ground of the plate: three pillars, the veiled sphere Daath, and a doubled border
    let g = `<rect class="tframe" x="3" y="3" width="294" height="548" rx="10"/><rect class="tframe fine" x="7" y="7" width="286" height="540" rx="7"/>`;
    for (const [x, name] of [[50, 'Severity'], [150, 'Mildness'], [250, 'Mercy']] as const) g += `<line class="tpillar" x1="${x}" y1="22" x2="${x}" y2="520"/><text class="tpillar-n" x="${x}" y="536">${name}</text>`;
    g += `<circle class="tdaath" cx="150" cy="146" r="20"/><text class="tpillar-n" x="150" y="146">Daath</text>`;
    let badges = '';
    PATHS.forEach((p, n) => {
      const a = SEPHIROTH[p.from - 1], b = SEPHIROTH[p.to - 1], { info, here } = this.pathState(n);
      // badges sit off the midpoint where paths would otherwise cross at the same spot
      const f = BADGE_AT[n] ?? 0.5, mx = a.x + (b.x - a.x) * f, my = a.y + (b.y - a.y) * f;
      const cls = (info.kind === 'planet' ? 'planet' : here.length ? 'lit' : '') + (this.treeSel?.path === n ? ' sel' : '');
      const attrs = `data-path="${n}" tabindex="0" role="button" aria-label="Path ${p.path}, ${info.card.title}"`;
      g += `<g class="tpath ${cls}" ${attrs}><line class="bed" x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}"/><line class="core" x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}"/><line class="hit" x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}"/></g>`;
      badges += `<g class="tbadge ${cls}" data-path="${n}"><circle cx="${mx.toFixed(1)}" cy="${my.toFixed(1)}" r="9.5"/><text x="${mx.toFixed(1)}" y="${(my - 2.6).toFixed(1)}" class="theb">${HEBREW[n]}</text><text x="${mx.toFixed(1)}" y="${(my + 4.4).toFixed(1)}" class="tnum">${info.card.numeral}</text>
        ${here.length ? `<text x="${mx.toFixed(1)}" y="${(my + 16).toFixed(1)}" class="tglyph">${here.map((id) => BODIES[id].glyph).join('')}</text>` : ''}</g>`;
    });
    g += badges;
    for (const s of SEPHIROTH) {
      const where = s.body && s.body !== 'earth' ? signOf(geo(s.body, this.date).lon) : null;
      g += `<g class="seph${this.treeSel?.seph === s.n ? ' sel' : ''}" data-seph="${s.n}" tabindex="0" role="button" aria-label="${s.name}, ${s.sphere}"><circle class="halo" cx="${s.x}" cy="${s.y}" r="30.5"/><circle cx="${s.x}" cy="${s.y}" r="27"/><circle class="in" cx="${s.x}" cy="${s.y}" r="24"/>
        <text x="${s.x}" y="${s.y - 9}" class="sglyph">${s.body ? BODIES[s.body].glyph : s.n === 1 ? '✦' : '✶'}</text><text x="${s.x}" y="${s.y + 5.5}" class="sname">${s.name}</text>
        <text x="${s.x}" y="${s.y + 16}" class="swhere">${where ? where.glyph + ' ' + formatDegree(geo(s.body!, this.date).lon) : s.sphere}</text></g>`;
    }
    return `<svg class="tree" viewBox="0 0 300 554" role="img" aria-label="The Tree of Life with today's planets">${g}</svg>`;
  }
  /** The explanation for whichever path or sphere has been tapped. */
  private treeInfo(): string {
    const sel = this.treeSel, d = this.date, at = (id: BodyId) => { const l = geo(id, d).lon; return `${formatDegree(l)} ${signOf(l).name}`; };
    const list = (a: string[]) => (a.length > 1 ? `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}` : a[0]);
    const Nm = (id: BodyId) => (id === 'sun' || id === 'moon' ? 'The ' : '') + BODIES[id].name;
    if (!sel) return '';
    if (sel.path !== undefined) {
      const { info, here } = this.pathState(sel.path), p = PATHS[sel.path];
      const now = info.kind === 'sign' ? (here.length ? `${list(here.map((id) => BODIES[id].name))} ${here.length > 1 ? 'are' : 'is'} in ${SIGNS[info.sign!].name} now, which is why this path is lit.` : `No planet is in ${SIGNS[info.sign!].name} now, so the path is unlit.`)
        : info.body ? `${Nm(info.body)} is at ${at(info.body)} now.` : '';
      return `<div class="stage tree-info"><p class="car-role">Path ${p.path} · ${p.letter}</p><p class="headline">${esc(info.card.title)}</p><p>${esc(pathWhy(sel.path))}</p>${now ? `<p class="note">${esc(now)}</p>` : ''}
        <div class="btn-row"><button data-card="${info.card.slug}">Open the card</button>${info.kind === 'sign' ? `<button data-sign="${info.sign}">${SIGNS[info.sign!].glyph} Open ${SIGNS[info.sign!].name}</button>` : info.body ? `<button data-body="${info.body}">${BODIES[info.body].glyph} Open ${BODIES[info.body].name}</button>` : ''}</div></div>`;
    }
    const s = SEPHIROTH[sel.seph! - 1], planet = s.body && s.body !== 'earth' ? s.body : null;
    const cards = DECK.filter((c) => !c.slug.startsWith('major') && cardInfo(c.slug).sephirah?.n === s.n);
    return `<div class="stage tree-info"><p class="car-role">Sphere ${s.n} · ${esc(s.sphere)}</p><p class="headline">${s.name}</p><p>${esc(sephirahWhy(s.n))}</p>${planet ? `<p class="note">${Nm(planet)} is at ${at(planet)} now.</p>` : ''}
      <div class="chips">${cards.map((c) => `<button class="chip" data-card="${c.slug}">${esc(c.title)}</button>`).join('')}</div>
      ${planet ? `<div class="btn-row"><button data-body="${planet}">${BODIES[planet].glyph} Open ${BODIES[planet].name}</button></div>` : ''}</div>`;
  }
  private pickTree(sel: { path?: number; seph?: number }) {
    this.treeSel = sel; this.live = ''; this.renderLive();
    this.el.querySelector('.tree-info')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }
  private treeList(): string {
    return PATHS.map((p, n) => ({ p, ...this.pathState(n) })).filter((x) => x.here.length).map(({ p, info, here }) =>
      `<li><button data-card="${info.card.slug}"><span class="ev-g">${here.map((id) => BODIES[id].glyph).join(' ')}</span><span class="ev-t">${esc(info.card.title)} · ${p.letter}, path ${p.path}</span><span class="p">${SIGNS[info.sign!].name}</span></button></li>`).join('');
  }

  // ---------- the Great Work ----------
  private workHtml(): string {
    const d = this.date, lon = geo('sun', d).lon, stage = Math.floor(lon / 30), s = SIGNS[stage];
    const key = `${stage}`;
    if (key !== this.stageKey) {
      this.stageKey = key; this.nextStage = null;
      call('ahead', 'sun', d.getTime()).then((r) => { if (this.stageKey === key && r.ing) { this.nextStage = { sign: r.ing.sign, t: r.ing.t }; this.live = ''; this.renderLive(); } }).catch(() => { /* optional */ });
    }
    const by = (i: number) => PLANETS.filter((id) => Math.floor(geo(id, d).lon / 30) === i);
    return `<p class="note">The alchemists set the twelve operations of the Work against the signs. The Sun walks through all twelve each year; every planet is working one of them now.</p>
      <div class="stage"><p class="car-role">Stage ${stage + 1} of 12 · Sun in ${s.name}</p><p class="headline">${s.process}</p><p>${OPERATIONS[stage]}</p>
        <div class="meter" aria-hidden="true"><i style="width:${(((lon % 30) / 30) * 100).toFixed(1)}%"></i></div>
        ${this.nextStage ? `<p class="legend-line">Next: ${SIGNS[this.nextStage.sign].process}, ${new Date(this.nextStage.t).toLocaleDateString(undefined, { day: 'numeric', month: 'long' })}</p>` : ''}</div>
      <ol class="work">${SIGNS.map((sg, i) => `<li class="${i === stage ? 'on' : ''}"><button data-sign="${i}"><span class="wn">${i + 1}</span><span class="wt"><b>${sg.process}</b> <small>${sg.glyph} ${sg.name}</small><em>${OPERATIONS[i]}</em></span><span class="g">${by(i).map((id) => BODIES[id].glyph).join(' ')}</span></button></li>`).join('')}</ol>`;
  }

  // ---------- events ----------
  private onClick(e: Event) {
    const t = e.target as HTMLElement, hit = (sel: string) => t.closest<HTMLElement>(sel);
    let x: HTMLElement | null;
    if ((x = hit('[data-star]'))) { const on = toggleStar(x.dataset.star!); x.classList.toggle('on', on); x.textContent = on ? '★' : '☆'; x.setAttribute('aria-pressed', String(on)); toast(on ? 'Starred: find it under Me, Readings' : 'Removed from your starred cards'); }
    else if (hit('[data-back]')) { this.detail = null; this.render(); }
    else if ((x = hit('[data-filter]'))) { this.filter = x.dataset.filter!; this.render(); }
    else if ((x = hit('[data-draw]'))) this.draw(x.dataset.draw!);
    else if ((x = hit('[data-pick]'))) { this.picked = Number(x.dataset.pick); const top = this.el.scrollTop; this.render(); this.el.scrollTop = top; this.el.querySelectorAll<HTMLElement>('.pos').forEach((p) => { p.style.animation = 'none'; }); }
    else if ((x = hit('[data-reading]'))) { this.reading = loadReadings()[Number(x.dataset.reading)]; this.picked = 0; this.render(); this.el.scrollTop = 0; }
    else if ((x = hit('[data-go]'))) this.hooks.goTo(Number(x.dataset.go));
    else if ((x = hit('[data-tab-go]'))) { const k = x.dataset.treeSel; if (k) this.treeSel = k[0] === 'p' ? { path: Number(k.slice(1)) } : { seph: Number(k.slice(1)) }; this.show(x.dataset.tabGo as Arcana['tab']); }
    else if ((x = hit('[data-path]'))) this.pickTree({ path: Number(x.dataset.path) });
    else if ((x = hit('[data-seph]'))) this.pickTree({ seph: Number(x.dataset.seph) });
    else if ((x = hit('[data-body]'))) this.hooks.select(x.dataset.body as BodyId);
    else if ((x = hit('[data-sign]'))) this.hooks.selectSign(Number(x.dataset.sign));
    else if (hit('[data-tarot-page]')) location.href = 'tarot.html';
    else if ((x = hit('[data-deck]'))) location.href = `deck.html#${x.dataset.deck}`;
    else if ((x = hit('[data-card]'))) { const slug = x.dataset.card!; morph(x.querySelector<HTMLElement>('img'), () => this.openCard(slug), () => this.el.querySelector<HTMLElement>('.card-page .foil-wrap')); }
  }
}
