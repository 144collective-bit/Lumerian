// The Arcana sheet: browse the deck, lay out spreads, walk the Tree of Life, follow the Great Work.
import { geo, type BodyId } from './ephemeris';
import { BODIES, SIGNS, DECK, signOf, decanOf, formatDegree, tarotOpts, type TarotCard } from './correspondences';
import { cardInfo, courtFor, SEPHIROTH, PATHS, type CardInfo } from './cards';
import { call } from './rpc';
import { hc } from './fmt';
import { toast } from './modal';

interface Hooks { select(id: BodyId): void; selectSign(index: number): void; goTo(ms: number): void; journal(day: Date, line: string): void }

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
const PLANETS: BodyId[] = ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto'];
const name = (c: TarotCard) => (tarotOpts.gdTitles && cardInfo(c.slug).gdTitle ? cardInfo(c.slug).gdTitle! : c.title);

export const OPERATIONS = [
  'Burning the matter down to ash, so that what is false is consumed.', 'The fluid thickens and takes on form.', 'The volatile is caught and made stable.',
  'The solid is returned to water and loosened.', 'A slow, steady heat ripens the matter.', 'Vapour rises and falls; the essence is drawn off pure.',
  'The body is raised to spirit and refined.', 'The subtle is divided from the gross.', 'The hard is softened like wax, made ready to receive.',
  'New life is quickened in the dead matter.', 'The power of the Stone is increased many times over.', 'The Stone is cast upon base metal, and the Work is complete.',
];

// ---- spreads ----
interface Spread { id: string; name: string; positions: string[] }
const SPREADS: Spread[] = [
  { id: 'one', name: 'One card', positions: ['The card for this moment'] },
  { id: 'three', name: 'Three cards', positions: ['Past', 'Present', 'Future'] },
  { id: 'celtic', name: 'Celtic Cross', positions: ['The heart of the matter', 'What crosses you', 'The foundation', 'The recent past', 'What crowns you', 'The near future', 'Yourself', 'Your surroundings', 'Hopes and fears', 'The outcome'] },
];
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

  constructor(private el: HTMLElement, private tabs: HTMLElement, private hooks: Hooks) {
    tabs.addEventListener('click', (e) => {
      const b = (e.target as HTMLElement).closest<HTMLElement>('button[data-tab]');
      if (b) this.show(b.dataset.tab as Arcana['tab']);
    });
    el.addEventListener('click', (e) => this.onClick(e));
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
    return `<button class="thumb${rev ? ' rev' : ''}" data-card="${c.slug}" aria-label="${esc(c.title)}"><img src="tarot/${c.slug}.jpg" alt="" loading="lazy"><span>${esc(c.title)}</span>${here?.length ? `<i>${here.map((id) => BODIES[id].glyph).join('')}</i>` : ''}</button>`;
  }

  // ---------- rendering ----------
  private render() {
    this.live = '';
    if (this.tab === 'cards') this.el.innerHTML = this.detail ? this.detailHtml(cardInfo(this.detail)) : this.gridHtml();
    else if (this.tab === 'spreads') this.el.innerHTML = this.spreadsHtml();
    else if (this.tab === 'tree') this.el.innerHTML = `<p class="note">The planets sit on their spheres; the twenty-two trumps are the paths between. A path lights up when planets stand in its sign. Tap a sphere or a path.</p><div data-s="tree"></div><ul class="rows" data-s="tree-list"></ul>`;
    else this.el.innerHTML = `<div data-s="work"></div>`;
    this.renderLive();
  }

  private renderLive() {
    const part = (n: string) => this.el.querySelector<HTMLElement>(`[data-s="${n}"]`);
    if (this.tab === 'tree' && part('tree')) { part('tree')!.innerHTML = this.treeSvg(); part('tree-list')!.innerHTML = this.treeList(); }
    else if (this.tab === 'work' && part('work')) part('work')!.innerHTML = this.workHtml();
    else if (this.tab === 'cards' && this.detail && part('now')) part('now')!.innerHTML = this.nowHtml(cardInfo(this.detail));
    else if (this.tab === 'cards' && !this.detail && part('grid')) part('grid')!.innerHTML = this.gridCards();
  }

  private gridHtml(): string {
    const chips = [['major', 'Trumps'], ['wands', 'Wands'], ['cups', 'Cups'], ['swords', 'Swords'], ['pentacles', 'Pentacles'], ['now', 'In the sky now']];
    return `<div class="chips filter">${chips.map(([k, l]) => `<button class="chip${this.filter === k ? ' on' : ''}" data-filter="${k}">${l}</button>`).join('')}</div><div class="grid" data-s="grid">${this.gridCards()}</div>`;
  }
  private gridCards(): string {
    const act = this.active();
    const list = this.filter === 'now' ? DECK.filter((c) => act.has(c.slug) || PLANETS.some((id) => BODIES[id].card?.slug === c.slug)) : DECK.filter((c) => c.slug.startsWith(this.filter));
    return list.map((c) => this.thumb(c, act.get(c.slug))).join('');
  }

  private nowHtml(i: CardInfo): string {
    const d = this.date, pos = (id: BodyId) => { const l = geo(id, d).lon; return `${formatDegree(l)} ${signOf(l).name}`; };
    const inRange = (a: number, b: number) => PLANETS.filter((id) => { const l = geo(id, d).lon; return a < b ? l >= a && l < b : l >= a || l < b; });
    const list = (ids: BodyId[], empty: string) => (ids.length ? `<div class="chips">${ids.map((id) => `<button class="chip" data-body="${id}">${BODIES[id].glyph} ${BODIES[id].name} ${pos(id)}</button>`).join('')}</div>` : `<p class="note">${empty}</p>`);
    if (i.kind === 'planet' || (i.kind === 'element' && i.body)) return `<div class="chips"><button class="chip" data-body="${i.body}">${BODIES[i.body!].glyph} ${BODIES[i.body!].name} is at ${pos(i.body!)}</button></div>`;
    if (i.kind === 'sign') return list(inRange(i.sign! * 30, i.sign! * 30 + 30), `No planets are in ${SIGNS[i.sign!].name} at the moment.`) + `<div class="btn-row"><button data-sign="${i.sign}">Open ${SIGNS[i.sign!].name}</button></div>`;
    if (i.kind === 'decan' || i.kind === 'court') return list(inRange(i.range![0], i.range![1]), 'No planets stand in these degrees at the moment.');
    return `<p class="note">This card stands for an element as a whole, so it has no single place in the zodiac.</p>`;
  }

  private detailHtml(i: CardInfo): string {
    const c = i.card, q = quotes?.[c.slug] ?? [];
    const tree = i.path
      ? `Path ${i.path.path}, the letter ${i.path.letter}, joining ${SEPHIROTH[i.path.from - 1].name} and ${SEPHIROTH[i.path.to - 1].name}`
      : i.sephirah ? `${i.sephirah.name} (${i.sephirah.meaning}) in ${i.world}` : '';
    return `<button class="back" data-back>‹ All cards</button>
      <div class="card-page"><img class="${''}" src="tarot/${c.slug}.jpg" alt="${esc(c.title)}">
        <div><h3 class="cp-title">${esc(c.title)}</h3>${i.gdTitle ? `<p class="gd">${esc(i.gdTitle)}</p>` : c.subtitle ? `<p class="gd">${esc(c.subtitle)}</p>` : ''}
          <p class="attr">${esc(i.attribution)}</p></div></div>
      <section><h3>Upright</h3><p class="state">${esc(i.upright)}</p></section>
      <section><h3>Reversed</h3><p class="state dim">${esc(i.reversed)}</p></section>
      <section><h3>In the sky now</h3><div data-s="now">${this.nowHtml(i)}</div></section>
      ${tree ? `<section><h3>On the Tree of Life</h3><p>${esc(tree)}.</p><div class="btn-row"><button data-tab-go="tree">Show the Tree</button></div></section>` : ''}
      ${q.length ? `<section><h3>From Gaskell’s Dictionary</h3>${q.map((x) => `<blockquote><b>${esc(x.h.toLowerCase().replace(/(^|[\s(-])\w/g, (m) => m.toUpperCase()))}</b><p>${esc(x.d)}</p></blockquote>`).join('')}</section>` : ''}`;
  }

  // ---------- spreads ----------
  private spreadsHtml(): string {
    const r = this.reading, past = loadReadings();
    let html = `<p class="note">Hold a question in mind, then draw. Each reading is saved on this device with the sky at that moment.</p>
      <input id="question" type="text" maxlength="120" placeholder="Your question (optional)" value="${esc(r?.question ?? '')}">
      <label class="switch"><input type="checkbox" id="reversals" ${this.reversals ? 'checked' : ''}><span>Include reversed cards</span></label>
      <div class="btn-row">${SPREADS.map((s) => `<button data-draw="${s.id}" class="${r?.spread === s.id ? 'primary' : ''}">${s.name}</button>`).join('')}</div>`;
    if (r) {
      const sp = SPREADS.find((s) => s.id === r.spread)!, c = r.cards[this.picked], info = cardInfo(c.slug);
      html += `<div class="spread spread-${sp.id}">${r.cards.map((x, k) => `<button class="pos p${k + 1}${k === this.picked ? ' on' : ''}${x.rev ? ' rev' : ''}" data-pick="${k}" style="animation-delay:${k * 90}ms" aria-label="${esc(sp.positions[k])}"><img src="tarot/${x.slug}.jpg" alt=""><b>${k + 1}</b></button>`).join('')}</div>
        <div class="car-cap"><p class="car-role">${this.picked + 1}. ${esc(sp.positions[this.picked])}</p><p class="state">${esc(name(info.card))}${c.rev ? ' <small>reversed</small>' : ''}</p>
          <p>${esc(c.rev ? info.reversed : info.upright)}</p><p class="note">${esc(info.attribution)}</p>
          <div class="btn-row centre"><button data-card="${c.slug}">Open the card</button><button data-go="${r.t}">View this sky</button></div></div>
        <p class="legend-line centre">${esc(r.sky)}</p>`;
    }
    if (past.length) html += `<section><h3>Past readings</h3><ul class="rows past">${past.slice(0, 12).map((x, k) => `<li><button data-reading="${k}"><span class="ev-t"><b>${new Date(x.t).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', ...hc() })}</b> ${esc(SPREADS.find((s) => s.id === x.spread)!.name)}${x.question ? ': ' + esc(x.question) : ''}</span></button></li>`).join('')}</ul></section>`;
    return html;
  }

  private draw(id: string) {
    const sp = SPREADS.find((s) => s.id === id)!;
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
    let g = '';
    PATHS.forEach((p, n) => {
      const a = SEPHIROTH[p.from - 1], b = SEPHIROTH[p.to - 1], { info, here } = this.pathState(n);
      const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, cls = info.kind === 'planet' ? 'planet' : here.length ? 'lit' : '';
      g += `<g class="tpath ${cls}" data-card="${info.card.slug}" tabindex="0" role="button" aria-label="Path ${p.path}, ${info.card.title}"><line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}"/><line class="hit" x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}"/>
        <text x="${mx}" y="${my}" class="tnum">${info.card.numeral}</text>${here.length ? `<text x="${mx}" y="${my + 12}" class="tglyph">${here.map((id) => BODIES[id].glyph).join('')}</text>` : ''}</g>`;
    });
    for (const s of SEPHIROTH) {
      const where = s.body && s.body !== 'earth' ? signOf(geo(s.body, this.date).lon) : null;
      g += `<g class="seph" ${s.body ? `data-body="${s.body}" tabindex="0" role="button"` : ''} aria-label="${s.name}, ${s.sphere}"><circle cx="${s.x}" cy="${s.y}" r="27"/>
        <text x="${s.x}" y="${s.y - 8}" class="sglyph">${s.body ? BODIES[s.body].glyph : s.n === 1 ? '✦' : '✶'}</text><text x="${s.x}" y="${s.y + 7}" class="sname">${s.name}</text>
        <text x="${s.x}" y="${s.y + 18}" class="swhere">${where ? where.glyph + ' ' + formatDegree(geo(s.body!, this.date).lon) : s.sphere}</text></g>`;
    }
    return `<svg class="tree" viewBox="0 0 300 524" role="img" aria-label="The Tree of Life with today's planets">${g}</svg>`;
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
    if (hit('[data-back]')) { this.detail = null; this.render(); }
    else if ((x = hit('[data-filter]'))) { this.filter = x.dataset.filter!; this.render(); }
    else if ((x = hit('[data-draw]'))) this.draw(x.dataset.draw!);
    else if ((x = hit('[data-pick]'))) { this.picked = Number(x.dataset.pick); const top = this.el.scrollTop; this.render(); this.el.scrollTop = top; this.el.querySelectorAll<HTMLElement>('.pos').forEach((p) => { p.style.animation = 'none'; }); }
    else if ((x = hit('[data-reading]'))) { this.reading = loadReadings()[Number(x.dataset.reading)]; this.picked = 0; this.render(); this.el.scrollTop = 0; }
    else if ((x = hit('[data-go]'))) this.hooks.goTo(Number(x.dataset.go));
    else if ((x = hit('[data-tab-go]'))) this.show(x.dataset.tabGo as Arcana['tab']);
    else if ((x = hit('[data-body]'))) this.hooks.select(x.dataset.body as BodyId);
    else if ((x = hit('[data-sign]'))) this.hooks.selectSign(Number(x.dataset.sign));
    else if ((x = hit('[data-card]'))) this.openCard(x.dataset.card!);
  }
}
