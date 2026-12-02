// Pages beyond the orrery itself, reached from the menu beside the title. Home is the orrery; each
// other page is a full-screen sheet of its own with a short introduction and doors into the parts
// of the app that belong to it. More pages are added to PAGES as they are written.
import { geo } from './ephemeris';
import { BODIES, signOf } from './correspondences';

export type PageId = 'home' | 'astrology' | 'tarot' | 'day';

/** Where a door leads: a sheet (and a tab within it), or a view of the orrery. */
export type Door = { sheet: 'today' | 'sky' | 'calendar' | 'arcana' | 'me'; tab?: string } | { view: 'helio' | 'geo' };
interface Tile { title: string; text: string; glyph: string; to: Door }
interface Page { id: PageId; title: string; glyph: string; blurb: string; intro: string[]; tiles: Tile[] }

export const PAGES: Page[] = [
  { id: 'home', title: 'Home', glyph: '☉', blurb: 'The orrery: the solar system now', intro: [], tiles: [] },
  {
    id: 'astrology', title: 'Astrology', glyph: '♈︎', blurb: 'The sky, your chart and its transits',
    intro: [
      'Astrology reads the sky as a language: ten planets moving through twelve signs, meeting one another at the angles called aspects, and touching the points of the sky as it stood when you were born.',
      'Every position here is calculated live and checked against the Swiss Ephemeris, the reference professional astrologers use, to within a second of arc for the planets.',
    ],
    tiles: [
      { title: 'The sky now', glyph: '☉', text: 'Every planet’s sign, degree, speed and house, updated as you watch.', to: { sheet: 'sky', tab: 'positions' } },
      { title: 'Aspects', glyph: '△', text: 'The angles the planets make to one another, with orbs and whether they are applying.', to: { sheet: 'sky', tab: 'aspects' } },
      { title: 'Today', glyph: '☽', text: 'The Moon’s phase and sign, the day’s events and your journal.', to: { sheet: 'today' } },
      { title: 'My chart', glyph: '◉', text: 'Your birth chart, your Sun, Moon and Rising, and what is coming up.', to: { sheet: 'me', tab: 'me' } },
      { title: 'My transits', glyph: '♄', text: 'When the moving planets reach your chart, with a reading for each.', to: { sheet: 'me', tab: 'transits' } },
      { title: 'Calendar', glyph: '☷', text: 'Sign changes, stations, New and Full Moons and eclipses, month by month.', to: { sheet: 'calendar' } },
      { title: 'Dignities', glyph: '♛︎', text: 'Rulership, exaltation, triplicity, term and face for each planet.', to: { sheet: 'sky', tab: 'dignities' } },
      { title: 'Fixed stars', glyph: '✦', text: 'The royal stars and the bright ones, and the planets that meet them.', to: { sheet: 'sky', tab: 'stars' } },
      { title: 'Earth-centred view', glyph: '♁', text: 'See the planets as astrology sees them, circling the Earth.', to: { view: 'geo' } },
    ],
  },
  {
    id: 'tarot', title: 'Tarot', glyph: '✦', blurb: 'The deck, spreads and the Tree of Life',
    intro: [
      'The tarot is seventy-eight cards: twenty-two Major Arcana for the great turns of a life, and fifty-six Minor Arcana for its days, in four suits that answer to the four elements.',
      'Here every card carries its astrology, its place on the Tree of Life and its alchemy, as the Golden Dawn set them out, so the cards and the sky can be read together.',
    ],
    tiles: [
      { title: 'The deck', glyph: '♠︎', text: 'All seventy-eight cards, upright and reversed, with their correspondences.', to: { sheet: 'arcana', tab: 'cards' } },
      { title: 'Spreads', glyph: '☷', text: 'Draw one card, three, or a Celtic Cross, and keep the reading.', to: { sheet: 'arcana', tab: 'spreads' } },
      { title: 'Tree of Life', glyph: '◎', text: 'The ten spheres and twenty-two paths, and the card on each path.', to: { sheet: 'arcana', tab: 'tree' } },
      { title: 'The Great Work', glyph: '⚗︎', text: 'The alchemical stages, and the cards and planets that belong to them.', to: { sheet: 'arcana', tab: 'work' } },
      { title: 'My readings', glyph: '★', text: 'Your saved readings and starred cards.', to: { sheet: 'me', tab: 'readings' } },
    ],
  },
];

const PHASES = ['New Moon', 'Waxing crescent', 'First quarter', 'Waxing gibbous', 'Full Moon', 'Waning gibbous', 'Last quarter', 'Waning crescent'];

interface Hooks { now(): Date; open(door: Door): void; changed(page: PageId): void; day(el: HTMLElement, key: string): void }

export class Pages {
  page: PageId = 'home';
  /** The day shown on the date page (YYYY-MM-DD). */
  day = '';
  private menu: HTMLElement;
  private button: HTMLButtonElement;
  private host: HTMLElement;

  constructor(masthead: HTMLElement, private hooks: Hooks) {
    this.button = document.createElement('button');
    this.button.id = 'menu-btn';
    this.button.setAttribute('aria-label', 'Menu');
    this.button.setAttribute('aria-haspopup', 'true');
    this.button.setAttribute('aria-expanded', 'false');
    this.button.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>';
    masthead.prepend(this.button);

    this.menu = document.createElement('nav');
    this.menu.id = 'menu';
    this.menu.setAttribute('aria-label', 'Pages');
    this.menu.hidden = true;
    this.menu.innerHTML = PAGES.map((p) => `<a href="#p=${p.id}" data-page="${p.id}"><span class="mg">${p.glyph}</span><span><b>${p.title}</b><small>${p.blurb}</small></span></a>`).join('');
    document.body.appendChild(this.menu);

    this.host = document.createElement('div');
    this.host.id = 'pages';
    this.host.innerHTML = PAGES.filter((p) => p.id !== 'home').map((p) => this.pageHtml(p)).join('') + '<section class="page" id="page-day" aria-label="Day" hidden></section>';
    document.body.appendChild(this.host);

    this.button.addEventListener('click', (e) => { e.stopPropagation(); this.toggleMenu(); });
    this.menu.addEventListener('click', (e) => {
      const a = (e.target as HTMLElement).closest<HTMLElement>('[data-page]'); if (!a) return;
      e.preventDefault(); this.toggleMenu(false); this.go(a.dataset.page as PageId, true);
    });
    this.host.addEventListener('click', (e) => {
      const t = (e.target as HTMLElement).closest<HTMLElement>('[data-door]'); if (!t) return;
      const page = PAGES.find((p) => p.id === this.page)!, tile = page.tiles[Number(t.dataset.door)];
      this.go('home', true);
      this.hooks.open(tile.to);
    });
    document.addEventListener('click', (e) => { if (!this.menu.hidden && !this.menu.contains(e.target as Node)) this.toggleMenu(false); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !this.menu.hidden) { this.toggleMenu(false); this.button.focus(); } });
  }

  private pageHtml(p: Page): string {
    return `<section class="page" id="page-${p.id}" aria-label="${p.title}" hidden>
      <div class="page-in">
        <p class="page-glyph" aria-hidden="true">${p.glyph}</p>
        <h2>${p.title}</h2>
        <p class="page-live" data-live="${p.id}"></p>
        ${p.intro.map((x) => `<p class="page-intro">${x}</p>`).join('')}
        <div class="tiles">${p.tiles.map((t, i) => `<button class="tile" data-door="${i}"><span class="tg" aria-hidden="true">${t.glyph}</span><b>${t.title}</b><span>${t.text}</span></button>`).join('')}</div>
        <p class="page-more">More is being written for this page.</p>
      </div></section>`;
  }

  toggleMenu(open = this.menu.hidden === true) {
    this.menu.hidden = !open;
    this.button.setAttribute('aria-expanded', String(open));
    this.button.classList.toggle('on', open);
    this.button.setAttribute('aria-label', open ? 'Close menu' : 'Menu');
    this.button.querySelector('path')!.setAttribute('d', open ? 'M6 6l12 12M18 6L6 18' : 'M4 7h16M4 12h16M4 17h16');
    if (open) this.menu.querySelector<HTMLElement>(`[data-page="${this.page}"]`)?.focus();
  }

  /** The page's part of the address: "p=tarot", "p=day&d=2026-12-02", or nothing for Home. */
  hashPart(): string { return this.page === 'home' ? '' : this.page === 'day' ? `p=day&d=${this.day}` : `p=${this.page}`; }

  /** Shows a page (for the date page, `day` is the date). `push` adds a history entry, so the back button returns to the page before. */
  go(id: PageId, push = false, day = '') {
    if (id !== 'day' && !PAGES.some((p) => p.id === id)) id = 'home';
    const changed = id !== this.page || (id === 'day' && day !== this.day);
    this.page = id;
    if (id === 'day') this.day = day;
    for (const el of this.host.querySelectorAll<HTMLElement>('.page')) {
      const on = el.id === `page-${id}`;
      el.hidden = !on;
      if (!on) continue;
      if (id === 'day') { if (changed || !el.innerHTML) this.hooks.day(el, day); this.day = el.dataset.day ?? day; }
      else this.live(el);
      if (changed) el.scrollTop = 0;
    }
    this.menu.querySelectorAll<HTMLElement>('[data-page]').forEach((a) => { if (a.dataset.page === id) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    document.body.classList.toggle('page-open', id !== 'home');
    document.body.dataset.page = id;
    if (changed) {
      if (push) { const h = this.hashPart(); history.pushState(null, '', location.pathname + location.search + (h ? '#' + h : '')); }
      this.hooks.changed(id);
    }
  }

  /** A line of the sky as it is now, at the head of the Astrology page. */
  private live(el: HTMLElement) {
    const line = el.querySelector<HTMLElement>('[data-live]'); if (!line) return;
    if (line.dataset.live !== 'astrology') { line.remove(); return; }
    try {
      const d = this.hooks.now(), sun = geo('sun', d).lon, moon = geo('moon', d).lon, s = signOf(sun), m = signOf(moon);
      const phase = PHASES[Math.floor((((moon - sun) % 360 + 360) % 360 + 22.5) / 45) % 8];
      line.textContent = `Now: ${BODIES.sun.glyph} Sun in ${s.name} · ${BODIES.moon.glyph} Moon in ${m.name} · ${phase}`;
    } catch { line.textContent = ''; }
  }
}
