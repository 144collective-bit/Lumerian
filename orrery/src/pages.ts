// Pages beyond the orrery itself, reached from the menu beside the title. Home is the orrery; each
// other page is a full-screen sheet of its own with a short introduction and doors into the parts
// of the app that belong to it. More pages are added to PAGES as they are written.

import { menuIcon, type MenuIconId } from './menuIcons';

/** 'start' is the home page; 'home' is the orrery itself (Sky), whose UI the rest of the app is built around. */
export type PageId = 'start' | 'home' | 'astrology' | 'tarot' | 'alchemy' | 'day' | 'planet';

/** Where a door leads: a sheet (and a tab within it), or a view of the orrery. */
export type Door = { sheet: 'today' | 'sky' | 'calendar' | 'arcana' | 'me'; tab?: string } | { view: '3d' | '2d' };
interface Tile { title: string; text: string; glyph: string; to: Door }
interface Page { id: PageId; title: string; glyph: string; blurb: string; intro: string[]; tiles: Tile[] }

/** The newer parts, each on a page of its own, listed in the menu with its emblem. */
const SUBJECTS: [MenuIconId, string, string][] = [
  ['kabbalah', 'Kabbalah', 'The Tree of Life, its spheres and paths'],
  ['mysticism', 'Mysticism', 'The inner way, east and west · coming soon'],
  ['quantum', 'Quantum', 'The geometry of the vacuum'],
];

export const PAGES: Page[] = [
  { id: 'start', title: 'Home', glyph: '⌂', blurb: 'Your day, and the way into everything', intro: [], tiles: [] },
  { id: 'home', title: 'Sky', glyph: '☉', blurb: 'The 3D orrery: the solar system now', intro: [], tiles: [] },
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
      { title: 'Chart wheel', glyph: '◎', text: 'The sky right now as an astrologer draws it: signs, houses and aspects on one wheel.', to: { view: '2d' } },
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
  {
    id: 'alchemy', title: 'Alchemy', glyph: '🜂', blurb: 'The elements, and how they tie astrology and tarot together',
    intro: [
      'Alchemy is the art of transformation: turning lead into gold in the furnace, and a divided self into a whole one. Its alphabet is the four elements, Fire, Air, Water and Earth, and the same four run through every sign of the zodiac and every suit of the tarot.',
      'Start with the wheel below. Each element sits between the two qualities it is made of, and tapping it shows its signs, its suit and court cards, its trump and the planets in it now. The book then follows the elements into the three principles, the seven metals, the stages of the Great Work and the cards.',
    ],
    tiles: [
      { title: 'The Great Work now', glyph: '◉', text: 'Which of the twelve operations each planet is working, sign by sign.', to: { sheet: 'arcana', tab: 'work' } },
      { title: 'Today’s alchemy', glyph: '☽', text: 'The Moon’s element, the Sun’s stage of the Work and a question for the day.', to: { sheet: 'today' } },
      { title: 'My chart', glyph: '◉', text: 'Your birth chart: the planets whose elements make your balance.', to: { sheet: 'me', tab: 'me' } },
      { title: 'The deck', glyph: '♠︎', text: 'Every card with its element, planet or sign.', to: { sheet: 'arcana', tab: 'cards' } },
    ],
  },
];

const REDUCED = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export type BookId = 'astrology' | 'tarot' | 'alchemy';
const isBook = (id: PageId): id is BookId => id === 'astrology' || id === 'tarot' || id === 'alchemy';

interface Hooks { open(door: Door): void; changed(page: PageId): void; day(el: HTMLElement, key: string): void; planet(el: HTMLElement, id: string): void; guide(el: HTMLElement, book: BookId, path: string): void; start(el: HTMLElement): void }

export class Pages {
  page: PageId = 'start';
  /** The day shown on the date page (YYYY-MM-DD). */
  day = '';
  /** The body shown on the planet page ("mars"). */
  planet = '';
  /** The place in the guide shown on the Astrology or Tarot page ("" is its front page). */
  path = '';
  private menu: HTMLElement;
  private button: HTMLButtonElement;
  private host: HTMLElement;
  private menuTimer = 0;

  constructor(masthead: HTMLElement, private hooks: Hooks) {
    this.button = document.createElement('button');
    this.button.id = 'menu-btn';
    this.button.setAttribute('aria-label', 'Menu');
    this.button.setAttribute('aria-haspopup', 'true');
    this.button.setAttribute('aria-expanded', 'false');
    this.button.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 9.25h14M5 14.75h14"/></svg>';
    masthead.prepend(this.button);
    // the header gains a glass backdrop once a page scrolls, so its text never sits on top of content
    document.addEventListener('scroll', (e) => {
      const t = e.target;
      if (!(t instanceof HTMLElement) || !t.classList.contains('page')) return;
      document.body.classList.toggle('scrolled', t.scrollTop > 8);
    }, { capture: true, passive: true });

    this.menu = document.createElement('nav');
    this.menu.id = 'menu';
    this.menu.setAttribute('aria-label', 'Pages');
    this.menu.hidden = true;
    // Tarot and Alchemy leave for their own pages, the five doors; the old guides are still at #p=tarot and #p=alchemy and are linked from there
    this.menu.innerHTML = PAGES.map((p) => `<a ${p.id === 'tarot' || p.id === 'alchemy' || p.id === 'astrology' ? `href="${p.id}.html"` : `href="#${p.id === 'start' ? '' : p.id === 'home' ? 'p=sky' : `p=${p.id}`}" data-page="${p.id}"`}><span class="mg">${p.glyph}</span><span><b>${p.title}</b><small>${p.blurb}</small></span></a>`).join('')
      + SUBJECTS.map(([id, title, blurb]) => `<a href="${id}.html" class="menu-subj"><span class="mg mg-${id}">${menuIcon(id)}</span><span><b>${title}</b><small>${blurb}</small></span></a>`).join('')
      + '<a href="library.html" class="menu-out"><span class="mg">❦</span><span><b>Library</b><small>Hall, Bullinger and Blavatsky, to read</small></span></a>'
      + '<a href="astronomy.html" class="menu-out"><span class="mg">☉</span><span><b>Astronomy</b><small>The solar system as measured: NASA and JPL data, true scale</small></span></a>';
    document.body.appendChild(this.menu);

    this.host = document.createElement('div');
    this.host.id = 'pages';
    this.host.innerHTML = PAGES.filter((p) => p.id !== 'home').map((p) => this.pageHtml(p)).join('') + '<section class="page" id="page-day" aria-label="Day" hidden></section><section class="page" id="page-planet" aria-label="Planet" hidden></section>';
    document.body.appendChild(this.host);

    this.button.addEventListener('click', (e) => { e.stopPropagation(); this.toggleMenu(); });
    this.menu.addEventListener('click', (e) => {
      // only the menu's own links: <body> carries data-page too, so a bare [data-page] would catch the Library link
      const a = (e.target as HTMLElement).closest<HTMLElement>('a[data-page]'); if (!a) return;
      e.preventDefault(); this.toggleMenu(false); this.go(a.dataset.page as PageId, true);
    });
    this.host.addEventListener('click', (e) => {
      const t = (e.target as HTMLElement).closest<HTMLElement>('[data-door]'); if (!t) return;
      const page = PAGES.find((p) => p.id === this.page)!, tile = page.tiles[Number(t.dataset.door)];
      this.go('home', true);
      this.hooks.open(tile.to);
    });
    document.addEventListener('click', (e) => { if (!this.menu.hidden && !this.menu.classList.contains('closing') && !this.menu.contains(e.target as Node)) this.toggleMenu(false); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !this.menu.hidden && !this.menu.classList.contains('closing')) { this.toggleMenu(false); this.button.focus(); } });
  }

  private pageHtml(p: Page): string {
    return `<section class="page" id="page-${p.id}" aria-label="${p.title}" hidden><div class="page-in guide"></div></section>`;
  }

  /** Lets a page fade back under the next one instead of vanishing. */
  private leave(el: HTMLElement) {
    el.classList.add('leaving');
    window.setTimeout(() => el.classList.remove('leaving'), 360);
  }

  toggleMenu(open = this.menu.hidden === true || this.menu.classList.contains('closing')) {
    window.clearTimeout(this.menuTimer);
    this.menu.classList.remove('closing');
    if (open) this.menu.hidden = false;
    else if (!this.menu.hidden && !REDUCED()) { this.menu.classList.add('closing'); this.menuTimer = window.setTimeout(() => { this.menu.hidden = true; this.menu.classList.remove('closing'); }, 180); }
    else this.menu.hidden = true;
    this.button.setAttribute('aria-expanded', String(open));
    this.button.classList.toggle('on', open);
    this.button.setAttribute('aria-label', open ? 'Close menu' : 'Menu');
    this.button.querySelector('path')!.setAttribute('d', open ? 'M6 6l12 12M18 6L6 18' : 'M4 7h16M4 12h16M4 17h16');
    if (open) this.menu.querySelector<HTMLElement>(`[data-page="${this.page}"]`)?.focus();
  }

  /** The page's part of the address: "p=sky", "p=tarot", "p=tarot&g=majors/major-16", "p=day&d=2026-12-02", "p=planet&id=mars", or nothing for Home. */
  hashPart(): string { return this.page === 'start' ? '' : this.page === 'home' ? 'p=sky' : this.page === 'day' ? `p=day&d=${this.day}` : this.page === 'planet' ? `p=planet&id=${this.planet}` : `p=${this.page}${this.path ? `&g=${this.path}` : ''}`; }

  /** Shows a page. `arg` is the date for the date page, or the place in the guide for Astrology and Tarot. `push` adds a history entry, so the back button returns to the page before. */
  go(id: PageId, push = false, arg = '') {
    if ((id as string) === 'sky') id = 'home';
    if (id !== 'day' && id !== 'planet' && !PAGES.some((p) => p.id === id)) id = 'start';
    if (id === 'planet' && !/^[a-z]+$/.test(arg)) arg = 'sun';
    const book = isBook(id);
    if (book && !/^[a-z0-9-]*(\/[a-z0-9-]+)?$/.test(arg)) arg = '';
    const changed = id !== this.page || (id === 'day' && arg !== this.day) || (id === 'planet' && arg !== this.planet) || (book && arg !== this.path);
    this.page = id;
    if (id === 'day') this.day = arg;
    if (id === 'planet') this.planet = arg;
    this.path = book ? arg : '';
    for (const el of this.host.querySelectorAll<HTMLElement>('.page')) {
      const on = el.id === `page-${id}`;
      if (!on && !el.hidden && changed && !REDUCED()) this.leave(el);
      el.hidden = !on;
      if (on) el.classList.remove('leaving');
      if (!on) continue;
      if (id === 'day') { if (changed || !el.innerHTML) this.hooks.day(el, arg); this.day = el.dataset.day ?? arg; }
      else if (id === 'planet') { this.hooks.planet(el, arg); this.planet = el.dataset.planet ?? arg; }
      else if (isBook(id) && (changed || !el.dataset.drawn)) { el.dataset.drawn = '1'; this.hooks.guide(el, id, arg); }
      else if (id === 'start') this.hooks.start(el);
      if (changed) el.scrollTop = 0;
    }
    this.menu.querySelectorAll<HTMLElement>('[data-page]').forEach((a) => { if (a.dataset.page === id) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    document.body.classList.toggle('page-open', id !== 'home');
    document.body.dataset.page = id;
    document.body.classList.remove('scrolled');
    if (changed) {
      if (push) { const h = this.hashPart(); history.pushState(null, '', location.pathname + location.search + (h ? '#' + h : '')); }
      this.hooks.changed(id);
    }
  }
}
