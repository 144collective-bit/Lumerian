// Pages beyond the orrery itself, reached from the menu beside the title. Home is the orrery; each
// other page is a full-screen sheet of its own with a short introduction and doors into the parts
// of the app that belong to it. More pages are added to PAGES as they are written.

import { menuIcon, type MenuIconId } from './menuIcons';

/** 'start' is the home page; 'home' is the orrery itself (Sky), whose UI the rest of the app is built around. */
export type PageId = 'start' | 'home' | 'astrology' | 'tarot' | 'alchemy' | 'day' | 'planet' | 'calendar';

/** Where a door leads: a sheet (and a tab within it), or a view of the orrery. */
export type Door = { sheet: 'today' | 'sky' | 'calendar' | 'arcana' | 'me'; tab?: string } | { view: '3d' | '2d' };
interface Tile { title: string; text: string; glyph: string; to: Door }
interface Page { id: PageId; title: string; glyph: string; blurb: string; intro: string[]; tiles: Tile[] }

/** The menu: two groups, each place with its emblem and one line. `page` marks a page of this app's own (Home and
 *  Sky), opened in place; the rest are pages of their own. */
interface MenuItem { icon: MenuIconId; title: string; line: string; href: string; page?: PageId }
const MENU: [string, MenuItem[]][] = [
  ['Today', [
    { icon: 'home', title: 'Home', line: 'Your day, and the way in', href: '#', page: 'start' },
    { icon: 'sky', title: 'Sky', line: 'The solar system, live in 3D', href: '#p=sky', page: 'home' },
    { icon: 'calendar', title: 'Calendar', line: 'Your days, the Moon and your chart', href: '#p=calendar', page: 'calendar' },
  ]],
  ['Subjects', [
    { icon: 'astrology', title: 'Astrology', line: 'Signs, planets and your chart', href: 'astrology.html' },
    { icon: 'tarot', title: 'Tarot', line: 'The deck, spreads and readings', href: 'tarot.html' },
    { icon: 'alchemy', title: 'Alchemy', line: 'The elements and the Great Work', href: 'alchemy.html' },
    { icon: 'kabbalah', title: 'Kabbalah', line: 'The Tree of Life and its paths', href: 'kabbalah.html' },
    { icon: 'mysticism', title: 'Mysticism', line: 'The inner way · coming soon', href: 'mysticism.html' },
    { icon: 'quantum', title: 'Quantum', line: 'The geometry of the vacuum', href: 'quantum.html' },
    { icon: 'library', title: 'Library', line: 'Hall, Bullinger and Blavatsky', href: 'library.html' },
  ]],
];
const menuHtml = () => MENU.map(([label, items], g) => `<p class="menu-h${g ? '' : ' first'}" aria-hidden="true">${label}</p>`
  + items.map((m) => `<a href="${m.href}"${m.page ? ` data-page="${m.page}"` : ''}><span class="mg mg-${m.icon}">${menuIcon(m.icon)}</span><span><b>${m.title}</b><small>${m.line}</small></span></a>`).join('')).join('');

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

interface Hooks { open(door: Door): void; changed(page: PageId): void; day(el: HTMLElement, key: string): void; planet(el: HTMLElement, id: string, section: string): void; guide(el: HTMLElement, book: BookId, path: string): void; start(el: HTMLElement): void; calendar(el: HTMLElement, arg: string): string }

export class Pages {
  page: PageId = 'start';
  /** The day shown on the date page (YYYY-MM-DD). */
  day = '';
  /** The body shown on the planet page ("mars"). */
  planet = '';
  /** The section of the planet page it was opened at ("exact"), or empty for the top. */
  section = '';
  /** The place in the guide shown on the Astrology or Tarot page ("" is its front page). */
  path = '';
  /** The calendar's view and day ("month/2026-12-20"). */
  cal = '';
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
    // Home and Sky open in place; the subjects leave for their own pages (the old Tarot and Alchemy guides are still at
    // #p=tarot and #p=alchemy and are linked from there)
    this.menu.innerHTML = menuHtml();
    document.body.appendChild(this.menu);

    this.host = document.createElement('div');
    this.host.id = 'pages';
    this.host.innerHTML = PAGES.filter((p) => p.id !== 'home').map((p) => this.pageHtml(p)).join('') + '<section class="page" id="page-day" aria-label="Day" hidden></section><section class="page" id="page-planet" aria-label="Planet" hidden></section><section class="page" id="page-calendar" aria-label="Calendar" hidden></section>';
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
      // the Calendar door opens the full Calendar page; the dock's Calendar button keeps the quick month sheet
      if ('sheet' in tile.to && tile.to.sheet === 'calendar') { this.go('calendar', true); return; }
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

  /** The page's part of the address: "p=sky", "p=tarot", "p=tarot&g=majors/major-16", "p=day&d=2026-12-02", "p=planet&id=mars" (with "&s=exact" when opened at a section),
   *  "p=calendar&cv=week&d=2026-12-20", or nothing for Home. */
  hashPart(): string {
    if (this.page === 'calendar') { const [v, d] = this.cal.split('/'); return `p=calendar${v ? `&cv=${v}` : ''}${d ? `&d=${d}` : ''}`; }
    return this.page === 'start' ? '' : this.page === 'home' ? 'p=sky' : this.page === 'day' ? `p=day&d=${this.day}` : this.page === 'planet' ? `p=planet&id=${this.planet}${this.section ? `&s=${this.section}` : ''}` : `p=${this.page}${this.path ? `&g=${this.path}` : ''}`;
  }

  /** Where the day page was opened from, when that was within the app, and how far that page was scrolled. */
  private under: { page: PageId; top: number } | null = null;
  /** Leaves the day page: back to where it was opened, or to its month when the address led straight to it. */
  closeDay() { if (this.under) history.back(); else this.go('calendar', false, `month/${this.day}`); }

  /** Shows a page. `arg` is the date for the date page, or the place in the guide for Astrology and Tarot. `push` adds a history entry, so the back button returns to the page before. */
  go(id: PageId, push = false, arg = '') {
    if ((id as string) === 'sky') id = 'home';
    if (id !== 'day' && id !== 'planet' && id !== 'calendar' && !PAGES.some((p) => p.id === id)) id = 'start';
    // the planet page's arg is the body, and the section it opens at after a slash ("sun/exact")
    if (id === 'planet' && !/^[a-z]+(\/[a-z]+)?$/.test(arg)) arg = 'sun';
    const [body, section = ''] = id === 'planet' ? arg.split('/') : [arg];
    const book = isBook(id);
    if (book && !/^[a-z0-9-]*(\/[a-z0-9-]+)?$/.test(arg)) arg = '';
    const from = this.page, changed = id !== this.page || (id === 'day' && arg !== this.day) || (id === 'planet' && (body !== this.planet || section !== this.section)) || (book && arg !== this.path) || (id === 'calendar' && !!arg && arg !== this.cal);
    // a day opened from another page: closing it goes back there, to the same place on it
    if (id === 'day' && from !== 'day') this.under = push ? { page: from, top: this.host.querySelector<HTMLElement>(`#page-${from}`)?.scrollTop ?? 0 } : null;
    const back = from === 'day' && !push && this.under?.page === id ? this.under.top : 0;
    this.page = id;
    if (id === 'day') this.day = arg;
    if (id === 'planet') { this.planet = body; this.section = section; }
    this.path = book ? arg : '';
    for (const el of this.host.querySelectorAll<HTMLElement>('.page')) {
      const on = el.id === `page-${id}`;
      if (!on && !el.hidden && changed && !REDUCED()) this.leave(el);
      el.hidden = !on;
      if (on) el.classList.remove('leaving');
      if (!on) continue;
      if (id === 'day') { if (changed || !el.innerHTML) this.hooks.day(el, arg); this.day = el.dataset.day ?? arg; }
      else if (id === 'planet') { this.hooks.planet(el, body, section); this.planet = el.dataset.planet ?? body; this.section = el.dataset.section ?? ''; }
      else if (isBook(id) && (changed || !el.dataset.drawn)) { el.dataset.drawn = '1'; this.hooks.guide(el, id, arg); }
      else if (id === 'calendar') this.cal = this.hooks.calendar(el, arg);
      else if (id === 'start') this.hooks.start(el);
      if (changed) el.scrollTop = back;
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
