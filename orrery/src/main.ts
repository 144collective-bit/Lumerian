import '@fontsource/cinzel/latin-400.css';
import { registerOffline, bindOfflineLine } from './offline';
import '@fontsource/cinzel/latin-500.css';
import '@fontsource/cinzel/latin-600.css';
import '@fontsource/inter/latin-400.css';
import '@fontsource/inter/latin-500.css';
import '@fontsource/inter/latin-600.css';
// The rest of the faces the page names. Each file is fetched only when text on screen uses it: Cormorant Garamond
// before the chosen typeface is applied, Space Grotesk in the Neon style.
import '@fontsource/cormorant-garamond/latin-400.css';
import '@fontsource/cormorant-garamond/latin-500.css';
import '@fontsource/cormorant-garamond/latin-600.css';
import '@fontsource/cormorant-garamond/latin-400-italic.css';
import '@fontsource/space-grotesk/latin-400.css';
import '@fontsource/space-grotesk/latin-500.css';
import '@fontsource/space-grotesk/latin-600.css';
import './style.css';
import './dashboard.css';
import './homeCards.css';
import { ALL_IDS, MINOR_IDS } from './bodies';
import { FlatSky } from './flat-sky';
import type { Orrery } from './scene';
import { lazySky, type LazySky } from './lazy-sky';
import { Panel } from './panel';
import { aspects, astro, ayanamsa, setOrbs, ASPECT_TYPES, DEFAULT_ORBS, type BodyId } from './ephemeris';
import { BODIES, DECK, ELEMENT_GLYPH, signOf } from './correspondences';
import { geo } from './ephemeris';
import { ELEMENT_LORE } from './alchemy';
import { ChartView, spread } from './chart';
import { TodaySheet, SkySheet, setHtml, type Ctx } from './sheets';
import { CalendarView, DayPage, keyOf } from './calendar';
import { searchPlaces, housesFor, HOUSE_SYSTEMS, transitAspects, type Place, type Chart, type HouseSystem } from './natal';
import { FIXED_STARS, starLon } from './tools';
import { ask, notice, toast } from './modal';
import { ui } from './fmt';
import { Account } from './sync';
import { Arcana } from './arcana';
import { morph, initTilt } from './motion';
import { FACES, applyFace } from './fonts';
import { Alerts, downloadIcs } from './alerts';
import { startReminders } from './remind';
import { resetGlance } from './cal/glance';
import { CalendarPage } from './cal/page';
import { startEventReminders, resetReminders } from './cal/remind';
import { aspectKeyHtml } from './aspect-key';
import { ProfileSheet, loadProfile } from './profile';
import { Pages, PAGES, type PageId, type Door } from './pages';
import { GuideView } from './guide';
import { Home } from './home';
import { initShortcuts } from './shortcuts';
import { PlanetPage } from './planet-page';
import { initDayAccent } from './day-accent';
initDayAccent();
import './ephemeris-data';
import { onEphemerisBlock } from './ephemeris';
import { tarotOpts } from './correspondences';
import { natalPoints, loadStore } from './natal';
import { myPoints } from './prompts';
import { arrowsAcross } from './focusReturn';
import { splashLeaves } from './splash';

const $ = <T extends HTMLElement>(sel: string) => document.querySelector<T>(sel)!;
const DAY = 86400000;
const narrow = window.matchMedia('(max-width: 720px)');
const store = {
  get<T>(key: string, fallback: T): T { try { return JSON.parse(localStorage.getItem(key) ?? 'null') ?? fallback; } catch { return fallback; } },
  set(key: string, value: unknown) { try { if (value === null) localStorage.removeItem(key); else localStorage.setItem(key, JSON.stringify(value)); } catch { /* storage unavailable */ } },
};

function start(lazy: LazySky) {
  const orrery: Orrery = lazy.orrery;
  const panel = new Panel($('#panel'));

  // ---- saved preferences (this device only) ----
  interface Prefs { knightsFixed: boolean; gdTitles: boolean; theme: string; face: string; lumerianDefault: boolean; engravedDefault: boolean; layers: Record<string, boolean>; h24: boolean; trueNode: boolean; toured: boolean;
    ring: Record<string, boolean>; houses: 'off' | 'sky' | 'natal'; zodiac: typeof astro.zodiac; sidereal?: 'lahiri' | 'fagan'; view?: '3d' | '2d'; flatNatal?: boolean; minor: boolean; parts: boolean; orbs: Record<number, number> }
  const prefs: Prefs = { knightsFixed: false, gdTitles: false, theme: 'lumerian', face: 'engraved', lumerianDefault: false, engravedDefault: false, layers: {}, h24: false, trueNode: false, toured: false, ring: {}, houses: 'sky', zodiac: 'tropical', minor: false, parts: false, orbs: {},
    ...store.get<Partial<Prefs>>('orrery.prefs', {}) };
  const savePrefs = () => store.set('orrery.prefs', prefs);
  // once only: visitors from before Lumerian became the default are moved to it, and can change back in Settings
  if (!prefs.lumerianDefault) { prefs.theme = 'lumerian'; prefs.lumerianDefault = true; savePrefs(); }
  // likewise for the Engraved typeface, the other half of the standard look
  if (!prefs.engravedDefault) { prefs.face = 'engraved'; prefs.engravedDefault = true; savePrefs(); }
  ui.h24 = prefs.h24;
  astro.trueNode = prefs.trueNode;
  astro.zodiac = prefs.zodiac;
  astro.minor = prefs.minor;
  setOrbs(prefs.orbs);
  tarotOpts.knightsFixed = prefs.knightsFixed; tarotOpts.gdTitles = prefs.gdTitles;

  // ---- simulated clock: live, paused, or running at a chosen rate ----
  let live = true;
  let rate = 1;          // simulated seconds per real second
  let simTime = Date.now();
  let forceUi = true;
  const now = () => new Date(simTime);

  // ---- sheets and dock ----
  type SheetName = 'today' | 'sky' | 'calendar' | 'arcana' | 'me' | 'natal' | 'settings';
  const sheetEls: Record<SheetName, HTMLElement> = {
    today: $('#sheet-today'), sky: $('#sheet-sky'), calendar: $('#sheet-calendar'), arcana: $('#sheet-arcana'), me: $('#sheet-me'), natal: $('#natal'), settings: $('#sheet-settings'),
  };
  const dock = $('#dock'), dockInd = $('.dock-ind'), timeBtn = $('#time-btn'), timeBar = $('#time-bar');
  const dockButtons = [...dock.querySelectorAll<HTMLButtonElement>('button[data-sheet]')];
  let sheet: SheetName | null = null;

  function moveIndicator() {
    const b = dockButtons.find((x) => x.dataset.sheet === (sheet === 'natal' ? 'me' : sheet)); // charts open from Me, so Me stays lit
    dockInd.classList.toggle('on', !!b);
    if (b) { dockInd.style.width = `${b.offsetWidth}px`; dockInd.style.transform = `translateX(${b.offsetLeft}px)`; }
  }
  function setSheet(name: SheetName | null) {
    if (name && narrow.matches && panel.isOpen) panel.onClose();
    sheet = name;
    for (const [k, el] of Object.entries(sheetEls)) {
      if (k !== name) el.classList.remove('tall');
      if (k !== 'natal') el.classList.toggle('open', k === name);
      if (k === name) el.dataset.seen = '1';   // its pictures load from the first opening on (see .sheet in style.css)
      el.toggleAttribute('inert', k !== name);
    }
    chartView.toggle(name === 'natal');
    if (name === 'me') { profile.refresh(now()); profile.render(); }
    dockButtons.forEach((b) => { const on = b.dataset.sheet === (name === 'natal' ? 'me' : name); b.classList.toggle('active', on); b.setAttribute('aria-pressed', String(on)); });
    document.body.classList.toggle('sheet-open', !!name);
    moveIndicator();
    forceUi = true;
  }
  const tick = () => { try { navigator.vibrate?.(8); } catch { /* no haptics */ } };
  dockButtons.forEach((b) => b.addEventListener('click', () => { tick(); if (pages.page !== 'home') pages.go('home', true); setSheet(sheet === b.dataset.sheet ? null : (b.dataset.sheet as SheetName)); }));
  document.querySelectorAll<HTMLElement>('[data-close]').forEach((b) => b.addEventListener('click', () => setSheet(null)));

  // ---- pages, from the menu beside the title ----
  let startWelcome = () => {};
  let calPageRef: CalendarPage | null = null;
  const pages = new Pages($('#masthead'), {
    open: (door) => openDoor(door),
    changed: (id) => {
      if (id === 'home') void lazy.load(); // the 3D scene loads the first time Sky is opened
      if (id !== 'home') { setSheet(null); if (panel.isOpen) panel.onClose(); setTimeBar(false); }
      else if (dayFrom) { const back = dayFrom; dayFrom = null; setSheet(back); } // back from a date page to where it was opened
      if (id === 'home' && !prefs.toured && !document.getElementById('welcome')) window.setTimeout(() => { if (!prefs.toured && pages.page === 'home') showTour(0); }, 900); // the tour is of the Sky, so it waits for the first visit
      if (id === 'home') {
        // Back from the guide returns to the planet or sign panel it was opened from
        const from = guideFrom; guideFrom = null;
        if (from && viaBack) { if (from.body) orrery.select(from.body); else if (from.sign !== undefined) orrery.onSelectSign(from.sign); }
      }
      syncLink(); forceUi = true;
    },
    day: (_el, key) => dayPageRef?.show(key),
    planet: (_el, id, section) => planetPageRef?.show(id, section),
    guide: (el, book, path) => guide.render(el, book, path),
    start: (el) => home.render(el),
    calendar: (_el, arg) => { calPageRef?.show(arg); return calPageRef?.arg ?? arg; },
  });
  const openDoor = (door: Door) => {
    if ('view' in door) { setSheet(null); setView(door.view); return; }
    setSheet(door.sheet);
    const tabs = door.sheet === 'sky' ? '#sky-tabs' : door.sheet === 'arcana' ? '#arcana-tabs' : door.sheet === 'me' ? '#me-tabs' : '';
    if (tabs && door.tab) document.querySelector<HTMLElement>(`${tabs} [data-tab="${door.tab}"]`)?.click();
  };
  const home = new Home({
    open: (door) => { pages.go('home', true); openDoor(door); },
    sky: () => pages.go('home', true),
    book: (book, path = '') => pages.go(book, true, path),
    openChart: () => { pages.go('home', true); setSheet('natal'); },
    welcome: () => startWelcome(),
    planet: (id, section) => pages.go('planet', true, section ? `${id}/${section}` : id),
    calendar: (arg, editor) => { pages.go('calendar', true, arg); if (editor) calPageRef?.openEditor(editor.id, editor.date); },
    day: (key) => pages.go('day', true, key),
    eventsChanged: () => { calendar.redraw(); calPageRef?.refresh(); resetReminders(); },
  });
  initShortcuts({
    home: () => { if (pages.page !== 'start') pages.go('start', true); },
    sheet: (name) => dockButtons.find((b) => b.dataset.sheet === name)?.click(),
    jump: (id) => { if (pages.page !== 'start') return false; home.jump(id); return true; },
  });
  // a planet's own page, opened from its tile on Home; every link out of it leads into the sky
  const planetPageRef: PlanetPage | null = new PlanetPage($('#page-planet'), {
    now: () => new Date(), // Home shows the sky as it is now, so the page opened from it does too
    go: (id) => pages.go('planet', false, id), // stepping between planets replaces the address, so Back returns to Home
    home: () => pages.go('start', true),
    sky: (id) => { pages.go('home', true); orrery.select(id); },
    aspect: (a, b) => { pages.go('home', true); orrery.onSelectAspect(a, b); },
    transit: (body, natal, lon, owner) => { pages.go('home', true); openTransitPanel(body, natal, lon, owner, true); },
    guide: (path) => pages.go('astrology', true, path),
    card: (slug) => { pages.go('home', true); setSheet('arcana'); arcana.openCard(slug); },
    welcome: () => startWelcome(),
  });
  const front = (id: 'astrology' | 'tarot' | 'alchemy') => PAGES.find((p) => p.id === id)!;
  const guide = new GuideView({
    now: () => now(),
    nav: (book, path) => pages.go(book, true, path),
    select: (id) => { pages.go('home', true); orrery.select(id); },
    openSign: (i) => { pages.go('home', true); orrery.onSelectSign(i); },
    openCard: (slug) => { pages.go('home', true); setSheet('arcana'); arcana.openCard(slug); },
    draw: (id) => { pages.go('home', true); setSheet('arcana'); arcana.drawSpread(id); },
    door: (sheet) => { pages.go('home', true); setSheet(sheet as SheetName); },
  }, { astrology: front('astrology'), tarot: front('tarot'), alchemy: front('alchemy') });
  for (const b of ['astrology', 'tarot', 'alchemy'] as const) guide.attach($(`#page-${b}`), b);
  let dayPageRef: DayPage | null = null;
  let guideFrom: { body?: BodyId; sign?: number } | null = null, viaBack = false;
  window.addEventListener('resize', moveIndicator);

  function setTimeBar(open: boolean) {
    timeBar.classList.toggle('open', open);
    timeBar.toggleAttribute('inert', !open);
    timeBtn.classList.toggle('active', open);
    timeBtn.setAttribute('aria-pressed', String(open));
  }
  timeBtn.addEventListener('click', () => setTimeBar(!timeBar.classList.contains('open')));

  // ---- planet and sign panel ----
  function shiftView(open: boolean) {
    if (!open) orrery.setViewShift(0, 0);
    else if (narrow.matches) orrery.setViewShift(0, 0.24);
    else orrery.setViewShift(Math.min(0.2, 200 / window.innerWidth), 0);
  }
  orrery.onSelect = (id) => {
    orrery.highlightAspect(null); orrery.highlightTransit(null);
    if (id && narrow.matches && sheet) setSheet(null);
    panel.open(id, now());
    $('#panel').toggleAttribute('inert', !id);
    shiftView(!!id);
    forceUi = true;
  };
  // a constellation's name among the stars opens the guide on signs and constellations
  orrery.onSelectConstellation = () => { location.hash = '#p=astrology&g=cycles/precession'; };
  orrery.onSelectSign = (index) => {
    if (narrow.matches && sheet) setSheet(null);
    orrery.select(null);
    panel.openSign(index, now());
    $('#panel').removeAttribute('inert');
  };
  panel.onClose = () => {
    orrery.highlightAspect(null); orrery.highlightTransit(null);
    if (panel.isAspect) { panel.open(null, now()); $('#panel').setAttribute('inert', ''); shiftView(false); forceUi = true; return; } // an aspect leaves the view where it was
    orrery.home(); panel.open(null, now()); $('#panel').setAttribute('inert', ''); shiftView(false); forceUi = true; };
  panel.onPick = (id) => orrery.select(id);
  panel.onGuide = (path, from) => { pages.go('astrology', true, path); guideFrom = from; }; // set after the page change, which closes the panel
  panel.onGoTo = (ms) => { goTo(ms); setTimeBar(true); };
  orrery.onSelectAspect = (a, b) => {
    if (narrow.matches && sheet) setSheet(null);
    orrery.highlightTransit(null); orrery.highlightAspect(a, b);
    panel.openAspect(a, b, now());
    $('#panel').removeAttribute('inert');
    shiftView(true);
    forceUi = true;
  };
  panel.onCard = (slug) => morph(document.querySelector<HTMLElement>('#panel .slide.active .card-face.drawn'), () => { if (narrow.matches) panel.onClose(); setSheet('arcana'); arcana.openCard(slug); }, () => document.querySelector<HTMLElement>('#arcana .card-page .foil-wrap'));
  initTilt();
  const recentre = $('#recentre');
  orrery.onOffCentre = (off) => { recentre.hidden = !off; };
  recentre.addEventListener('click', () => orrery.recentre());
  window.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (!$('#coach').hidden) endTour(); else if (sheet) setSheet(null); else panel.onClose();
  });

  /** On phones, sheets can be dragged down by their header to dismiss. */
  function draggable(el: HTMLElement, close: () => void) {
    let startY = 0, dy = 0, active = false;
    el.addEventListener('pointerdown', (e) => {
      if (!narrow.matches || !(e.target as HTMLElement).closest('header') || (e.target as HTMLElement).closest('button, select, input')) return;
      active = true; startY = e.clientY; dy = 0; el.style.transition = 'none';
      el.setPointerCapture(e.pointerId);
    });
    el.addEventListener('pointermove', (e) => {
      if (!active) return;
      dy = e.clientY - startY;
      el.style.transform = `translateY(${Math.max(dy, -24)}px)`;
    });
    // drag up for a taller sheet, down to shrink it again or dismiss it
    const end = () => {
      if (!active) return;
      active = false; el.style.transition = ''; el.style.transform = '';
      if (dy < -50) el.classList.add('tall');
      else if (dy > 80) { if (el.classList.contains('tall')) el.classList.remove('tall'); else close(); }
    };
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);
  }
  for (const el of Object.values(sheetEls)) draggable(el, () => setSheet(null));
  draggable($('#panel'), () => panel.onClose());

  // ---- 3D or 2D: the orrery, or the sky now as a flat chart wheel ----
  const viewButtons = document.querySelectorAll<HTMLButtonElement>('#view-toggle button');
  const flatEl = $('#flat-sky'), flatSky = new FlatSky(flatEl);
  flatSky.onSelect = (id) => orrery.select(id);
  flatSky.onSelectSign = (i) => orrery.onSelectSign(i);
  flatSky.onSelectAspect = (a, b) => orrery.onSelectAspect(a, b);
  flatSky.onSelectTransit = (body, natal) => orrery.onSelectTransit(body, natal);
  flatSky.showNatal = !!prefs.flatNatal;
  flatSky.onNatalToggle = (on) => { prefs.flatNatal = on; savePrefs(); forceUi = true; };
  let flat = false;
  function setView(v: '3d' | '2d') {
    flat = v === '2d';
    prefs.view = v; savePrefs();
    flatEl.hidden = !flat;
    document.body.classList.toggle('flat', flat);
    viewButtons.forEach((x) => { const on = x.dataset.view === v; x.classList.toggle('active', on); x.setAttribute('aria-pressed', String(on)); });
    if (flat) flatSky.invalidate();
    forceUi = true;
  }
  viewButtons.forEach((b) => b.addEventListener('click', () => setView(b.dataset.view as '3d' | '2d')));

  // ---- settings: style, scene, astrology ----
  const THEMES = [
    { id: 'lumerian', name: 'Lumerian', note: 'Black and white', accent: 0xffffff, bg: 0x000000, swatch: ['#000000', '#ffffff', '#9a9a9a'] },
    { id: 'observatory', name: 'Atlas', note: 'Gold on ink', accent: 0xd6b26a, bg: 0x04060c, swatch: ['#0a0e19', '#d6b26a', '#ece6d6'] },
    { id: 'alchemical', name: 'Alchemical', note: 'Gold, serif', accent: 0xc9a45c, bg: 0x05040a, swatch: ['#0c0a12', '#c9a45c', '#e9dfc8'] },
    { id: 'neon', name: 'Neon', note: 'Violet, cyan', accent: 0xc79bff, bg: 0x06030d, swatch: ['#120a22', '#c084fc', '#5ef2ff'] },
  ];
  const themeList = $('#theme-list');
  function applyTheme(id: string, animate = false) {
    const t = THEMES.find((x) => x.id === id) ?? THEMES[0];
    prefs.theme = t.id;
    const root = document.documentElement;
    if (animate) { root.classList.add('theme-anim'); window.setTimeout(() => root.classList.remove('theme-anim'), 500); }
    root.dataset.theme = t.id;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', '#' + t.bg.toString(16).padStart(6, '0'));
    orrery.setTheme(t);
    themeList.querySelectorAll('button').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.theme === t.id)));
    requestAnimationFrame(moveIndicator);
  }
  themeList.innerHTML = THEMES.map((t) => `<button role="radio" data-theme="${t.id}" aria-checked="false">
    <span class="swatch" style="background:${t.swatch[0]}"><i style="background:${t.swatch[1]}"></i><i style="background:${t.swatch[2]}"></i></span>
    <span class="tn">${t.name}</span><span class="td">${t.note}</span></button>`).join('');
  themeList.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('button[data-theme]');
    if (b) { applyTheme(b.dataset.theme!, true); savePrefs(); }
  });
  applyTheme(prefs.theme);

  // typeface: independent of the colour style
  const faceList = $('#face-list');
  faceList.innerHTML = FACES.map((f) => `<button role="radio" data-face="${f.id}" aria-checked="false"><b style="font-family:${f.title.replace(/"/g, "'")}">${f.name}</b><span>${f.note}</span></button>`).join('');
  const setFace = (id: string) => {
    faceList.querySelectorAll('button').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.face === id)));
    void applyFace(id).then((f) => { prefs.face = f.id; orrery.redrawText(); requestAnimationFrame(moveIndicator); });
  };
  faceList.addEventListener('click', (e) => { const b = (e.target as HTMLElement).closest<HTMLElement>('button[data-face]'); if (b) { setFace(b.dataset.face!); prefs.face = b.dataset.face!; savePrefs(); } });
  // the samples are drawn in their own faces the first time the Style section is on show
  let sampled = false;
  const sample = () => { if (!sampled) { sampled = true; FACES.forEach((f) => void f.preview().catch(() => { /* offline */ })); } };
  $('#sheet-settings').addEventListener('pointerenter', sample, { once: true });
  document.querySelector('[data-sheet="settings"]')?.addEventListener('click', sample);
  setFace(prefs.face);

  let minorOn = false;
  const layerSetters: Record<string, (on: boolean, chosen: boolean) => void> = {
    aspects: (on) => orrery.setAspectsVisible(on), transits: (on) => orrery.setTransitsVisible(on), figures: (on) => orrery.setFiguresVisible(on),
    allFigures: (on) => orrery.setAllFiguresVisible(on), paths: (on) => orrery.setPathsVisible(on),
    labels: (on) => orrery.setLabelsVisible(on), minor: (on) => { minorOn = on; orrery.setMinorVisible(on); },
    lens: (on) => orrery.setLens(on),
    lite: (on) => orrery.setLite(on),
    glow: (on, chosen) => orrery.setGlow(on, !chosen), // until someone chooses, the scene may switch glow off by itself
  };
  document.querySelectorAll<HTMLInputElement>('input[data-layer]').forEach((box) => {
    const key = box.dataset.layer!;
    if (key in prefs.layers) box.checked = prefs.layers[key];
    layerSetters[key](box.checked, key in prefs.layers);
    box.addEventListener('change', () => { prefs.layers[key] = box.checked; layerSetters[key](box.checked, true); savePrefs(); forceUi = true; });
  });
  orrery.onSlow = () => { if (!prefs.layers.lite) notice('The 3D sky is running slowly here. Settings › Scene › Lite mode can help.'); };
  startReminders();
  const h24 = $<HTMLInputElement>('#h24'), trueNode = $<HTMLInputElement>('#true-node');
  h24.checked = prefs.h24; trueNode.checked = prefs.trueNode;
  h24.addEventListener('change', () => { prefs.h24 = ui.h24 = h24.checked; savePrefs(); today.invalidate(); calendar.redraw(); calPageRef?.refresh(); if (pages.page === 'day') dayPageRef?.show(pages.day); forceUi = true; });
  trueNode.addEventListener('change', () => { prefs.trueNode = astro.trueNode = trueNode.checked; savePrefs(); recalcAll(); });
  $('#home-btn').addEventListener('click', () => { panel.onClose(); setSheet(null); });

  // ---- location (for planetary hours) ----
  let loc = store.get<{ lat: number; lon: number; label?: string } | null>('orrery.loc', null);
  let locMsg = '', locResults: Place[] = [];
  const coords = (l: { lat: number; lon: number }) => `${Math.abs(l.lat).toFixed(2)}°${l.lat >= 0 ? 'N' : 'S'}, ${Math.abs(l.lon).toFixed(2)}°${l.lon >= 0 ? 'E' : 'W'}`;
  const locBox = $('#loc-box');
  locBox.innerHTML = `<p class="loc-now"></p>
    <div class="search"><input type="search" placeholder="Start typing a city or town" aria-label="Search for a city" autocomplete="off" autocapitalize="words" enterkeyhint="search"><button data-act="loc-search">Search</button></div>
    <div data-s="results"></div><p class="note warn" data-s="msg"></p><div class="btn-row" data-s="buttons"></div>`;
  const locInput = locBox.querySelector('input')!;
  /** Only the parts that changed are redrawn, so the search box keeps its focus while typing. */
  function renderLoc() {
    locBox.querySelector('.loc-now')!.textContent = loc ? `${loc.label ? loc.label + ' · ' : ''}${coords(loc)}` : 'No location set';
    locBox.querySelector('[data-s="results"]')!.innerHTML = locResults.length ? `<ul class="places">${locResults.map((r, i) => `<li><button data-act="loc-pick" data-i="${i}">${r.label}</button></li>`).join('')}</ul>` : '';
    locBox.querySelector('[data-s="msg"]')!.textContent = locMsg;
    locBox.querySelector('[data-s="buttons"]')!.innerHTML = `<button data-act="locate">Use my location</button>${loc ? '<button data-act="clearloc">Clear</button>' : ''}`;
    forceUi = true;
  }
  function setLoc(next: typeof loc) { loc = next; locMsg = ''; locResults = []; locInput.value = ''; store.set('orrery.loc', next); renderLoc(); applyOverlay(); calPageRef?.invalidate(); }
  let locTicket = 0, locTimer = 0;
  async function searchLoc(quiet: boolean) {
    const q = locInput.value.trim(), ticket = ++locTicket;
    if (q.length < 2) { locResults = []; locMsg = quiet ? '' : 'Type at least two letters of the place name.'; renderLoc(); return; }
    if (!quiet) { locMsg = 'Searching…'; renderLoc(); }
    try {
      const found = await searchPlaces(q);
      if (ticket !== locTicket) return;
      locResults = found; locMsg = found.length || quiet ? '' : 'No places found with that name.';
    } catch {
      if (ticket !== locTicket) return;
      locResults = []; locMsg = 'The place lookup could not be reached. Check the connection and try again.';
    }
    renderLoc();
  }
  locInput.addEventListener('input', () => { clearTimeout(locTimer); locTimer = window.setTimeout(() => void searchLoc(true), 400); });
  locInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); clearTimeout(locTimer); void searchLoc(false); } });
  locBox.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('[data-act]');
    const act = b?.dataset.act;
    if (act === 'loc-search') void searchLoc(false);
    else if (act === 'loc-pick') { const p = locResults[Number(b!.dataset.i)]; setLoc({ lat: p.lat, lon: p.lon, label: p.label }); }
    else if (act === 'clearloc') setLoc(null);
    else if (act === 'locate') {
      if (!navigator.geolocation) { locMsg = 'This browser cannot share a location. Search for a city instead.'; renderLoc(); return; }
      locMsg = 'Finding your location…'; renderLoc();
      navigator.geolocation.getCurrentPosition(
        (p) => setLoc({ lat: p.coords.latitude, lon: p.coords.longitude }),
        () => { locMsg = 'Location was not shared. You can search for a city instead.'; renderLoc(); },
        { timeout: 15000 });
    }
  });

  // ---- time machine ----
  const rateButtons = document.querySelectorAll<HTMLButtonElement>('#time-bar button[data-rate]');
  const datePick = $<HTMLInputElement>('#date-pick');
  datePick.min = '1000-01-01T00:00'; datePick.max = '3999-12-31T23:59';
  function setRate(r: number) {
    rate = r;
    live = r === 1;
    if (live) simTime = Date.now();
    rateButtons.forEach((x) => x.classList.toggle('active', Number(x.dataset.rate) === r));
    timeBtn.classList.toggle('away', !live);
    forceUi = true;
  }
  // the years the sky can be shown in: beyond them the outer planets' theory slows to seconds a frame, and dates before
  // the year 1000 break the calendar's four-digit keys
  const MIN_T = Date.UTC(1000, 0, 1), MAX_T = Date.UTC(3999, 11, 31, 23, 59);
  let warnedRange = false;
  function clampTime(ms: number): number {
    const c = Math.min(MAX_T, Math.max(MIN_T, ms));
    if (c !== ms && !warnedRange) { warnedRange = true; toast('The orrery shows the years 1000 to 3999'); window.setTimeout(() => { warnedRange = false; }, 4000); }
    return c;
  }
  function goTo(ms: number) { setRate(0); simTime = clampTime(ms); today.invalidate(); forceUi = true; }
  rateButtons.forEach((b) => b.addEventListener('click', () => setRate(Number(b.dataset.rate))));
  document.querySelectorAll<HTMLButtonElement>('#time-bar button[data-step]').forEach((b) => b.addEventListener('click', () => {
    const sign = b.dataset.step![0] === '-' ? -1 : 1, unit = b.dataset.step!.slice(1);
    const d = now();
    // a month or a year on keeps the day where it can: Jan 31 + 1 month is Feb 28 (or 29), not Mar 3
    if (unit === 'y' || unit === 'mo') {
      const day = d.getDate(); d.setDate(1);
      if (unit === 'y') d.setFullYear(d.getFullYear() + sign); else d.setMonth(d.getMonth() + sign);
      d.setDate(Math.min(day, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()));
    }
    else d.setTime(d.getTime() + sign * (unit === 'd' ? DAY : 3600000));
    goTo(d.getTime());
  }));
  datePick.addEventListener('change', () => { const t = new Date(datePick.value).getTime(); if (!isNaN(t)) goTo(t); });
  const pad = (n: number) => String(n).padStart(2, '0');
  const toLocalInput = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;

  // ---- what is drawn on the zodiac ring ----
  let activeChart: Chart | null = null;
  let alertsReload = () => {};
  let alertsRef: Alerts | null = null;
  let skyAsc = NaN;
  const ringOn = (key: string, fallback: boolean) => (key in prefs.ring ? prefs.ring[key] : fallback);
  /** Natal planets and house cusps on the ring, according to the settings. */
  function applyOverlay() {
    const c = activeChart;
    if (c && ringOn('natal', true)) {
      const shown = spread(c.placements.map((p) => p.lon), 3.2);
      orrery.setNatal(c.placements.map((p, i) => ({ glyph: BODIES[p.id].glyph, lon: p.lon, shown: shown[i] })));
    } else orrery.setNatal(null);
    skyAsc = NaN;
    if (prefs.houses === 'natal' && c?.cusps && c.asc !== null && c.mc !== null) orrery.setHouses({ cusps: c.cusps, axes: [{ label: 'AC', lon: c.asc }, { label: 'MC', lon: c.mc }] });
    else if (prefs.houses !== 'sky') orrery.setHouses(null);
    const note = prefs.houses === 'sky' && !loc ? 'Set a location below to draw the houses for the sky now.'
      : prefs.houses === 'natal' && !c?.cusps ? 'Cast a natal chart with a birth time to draw its houses.' : '';
    $('#houses-note').textContent = note;
    forceUi = true;
  }
  /** Houses for the orrery's moment turn with the Earth, so they are redrawn as the Ascendant moves. */
  function refreshSkyHouses(date: Date) {
    if (prefs.houses !== 'sky') return;
    if (!loc) { if (!isNaN(skyAsc)) { skyAsc = NaN; orrery.setHouses(null); } return; }
    const h = housesFor(date, loc.lat, loc.lon, chartView.system);
    if (!isNaN(skyAsc) && Math.abs(((h.asc - skyAsc + 540) % 360) - 180) < 0.25) return;
    skyAsc = h.asc;
    orrery.setHouses({ cusps: h.cusps, axes: [{ label: 'AC', lon: h.asc }, { label: 'MC', lon: h.mc }] });
  }
  const refreshStars = () => orrery.setStars(FIXED_STARS.map((s) => ({ name: s.name, lon: starLon(s, now()) })));

  // ---- natal charts ----
  const chartView = new ChartView($('#natal'), {
    goTo(ms) { goTo(ms); setTimeBar(true); if (narrow.matches) setSheet(null); },
    close() { setSheet(null); },
    back() { setSheet('me'); },
    overlay(chart) { activeChart = chart; applyOverlay(); alertsReload(); },
    systemChanged(system) { houseSystem.value = system; applyOverlay(); forceUi = true; },
  });
  chartView.showParts = prefs.parts;

  // ---- sheet contents ----
  const ctx: Ctx = {
    goTo: (ms) => { goTo(ms); setTimeBar(true); },
    select: (id) => orrery.select(id),
    loc: () => loc,
    isLive: () => live,
    hidden: (id) => !minorOn && MINOR_IDS.includes(id),
    houses: (date) => (loc ? housesFor(date, loc.lat, loc.lon, chartView.system) : null),
    parts: () => prefs.parts,
  };
  const today = new TodaySheet($('#today'), $('#today-title'), ctx);
  const sky = new SkySheet({ positions: $('#sky-list'), aspects: $('#aspect-list'), dignities: $('#dignity-list'), declination: $('#decl-list'), midpoints: $('#mid-list'), stars: $('#star-list') }, $('#sky-tabs'), ALL_IDS.filter((id) => id !== 'earth'), ctx, () => { forceUi = true; });
  /** Where to return when the date page is left with the back button. */
  let dayFrom: SheetName | null = null;
  const leaveDay = () => { dayFrom = null; if (pages.page !== 'home') pages.go('home', true); };
  function openTransitAt(ms: number, body: BodyId, natal: string) {
    goTo(ms); setTimeBar(true);
    if (narrow.matches) setSheet(null);
    // these lists (Me, the calendar, the date page) are all of your own transits: open them on your chart, whichever chart is on show
    requestAnimationFrame(() => { // the sky is redrawn at that moment first
      const pt = myPoints()?.find((p) => p.id === natal); if (!pt) return;
      openTransitPanel(body, natal, pt.lon, 'me', activeChart?.birth.id === loadProfile().me);
    });
  }
  const calendar = new CalendarView($('#calendar'), $('#cal-filter'), {
    goTo: (ms) => { goTo(ms); setTimeBar(true); if (narrow.matches) setSheet(null); },
    openDay: (key) => { dayFrom = 'calendar'; pages.go('day', true, key); },
    openTransitAt,
    openFull: (key) => pages.go('calendar', true, `month/${key}`),
  });
  $('#ics-btn').addEventListener('click', () => { const ev = calendar.visible(); if (ev.length) { const n = downloadIcs(ev); toast(`${n} events saved as a calendar file`); } });
  const arcana = new Arcana($('#arcana'), $('#arcana-tabs'), {
    select: (id) => orrery.select(id),
    selectSign: (i) => orrery.onSelectSign(i),
    goTo: (ms) => { goTo(ms); setTimeBar(true); },
    journal(day, line) {
      const key = `${day.getFullYear()}-${pad(day.getMonth() + 1)}-${pad(day.getDate())}`, j = store.get<Record<string, string>>('orrery.journal', {});
      j[key] = (j[key] ? j[key].trimEnd() + '\n' : '') + line;
      store.set('orrery.journal', j); today.reloadJournal();
    },
  });
  arcana.show('cards');

  // ---- the person's own profile ----
  const profile = new ProfileSheet($('#me'), $('#me-tabs'), {
    goTo: (ms) => { goTo(ms); setTimeBar(true); if (narrow.matches) setSheet(null); },
    openChart: (id) => { setSheet('natal'); chartView.showChart(id); },
    setMe: (id) => { if (id) chartView.setActive(id); },
    openReading: (i) => { setSheet('arcana'); arcana.openReading(i); },
    openCard: (slug) => { setSheet('arcana'); arcana.openCard(slug); },
    openAccount: () => {
      setSheet('settings');
      const d = $('#account').closest('details'); if (d) { d.open = true; requestAnimationFrame(() => d.scrollIntoView({ block: 'start', behavior: 'smooth' })); }
    },
    openTransitAt,
    openDay: (ms) => { dayFrom = 'me'; pages.go('day', true, keyOf(new Date(ms))); },
    openCalendar: () => pages.go('calendar', true),
    journalChanged: () => { today.reloadJournal(); calendar.redraw(); calPageRef?.refresh(); },
    signedIn: () => account.user,
    transitAlerts: () => alertsRef?.transitsOn() ?? false,
    enableTransitAlerts: async () => alertsRef?.enableTransits() ?? false,
  });
  document.addEventListener('orrery:sign', (e) => orrery.onSelectSign((e as CustomEvent<number>).detail));

  // ---- the date page, opened from the calendar, the journal and Today ----
  const dayPage = new DayPage($('#page-day'), {
    goTo: (ms) => { leaveDay(); goTo(ms); setTimeBar(true); },
    openDay: (key) => pages.go('day', false, key), // stepping day by day replaces the address, so Back returns to where the page was opened
    openTransitAt: (ms, body, natal) => { leaveDay(); openTransitAt(ms, body, natal); },
    openCard: (slug) => { leaveDay(); setSheet('arcana'); arcana.openCard(slug); },
    openReading: (i) => { leaveDay(); setSheet('arcana'); arcana.openReading(i); },
    openMonth: (key) => pages.go('calendar', true, `month/${key}`),
    openHours: (key) => pages.go('calendar', true, `day/${key}`),
    editEvent: (id, key) => { pages.go('calendar', true, `month/${key}`); calPageRef?.openEditor(id, key); },
    eventsChanged: () => { calendar.redraw(); calPageRef?.refresh(); resetReminders(); },
    journalChanged: () => { today.reloadJournal(); calendar.redraw(); calPageRef?.refresh(); },
    signedIn: () => !!account.user,
    close: () => pages.closeDay(),
  });
  dayPageRef = dayPage;

  // ---- the Calendar page: the person's own events and everything the app knows about time ----
  const calPage = new CalendarPage($('#page-calendar'), {
    goTo: (ms) => { pages.go('home', true); goTo(ms); setTimeBar(true); },
    openDay: (key) => pages.go('day', true, key),
    openTransitAt: (ms, body, natal) => { pages.go('home', true); openTransitAt(ms, body, natal); },
    openPlanet: (arg) => pages.go('planet', true, arg),
    openCard: (slug) => { pages.go('home', true); setSheet('arcana'); arcana.openCard(slug); },
    openReading: (i) => { pages.go('home', true); setSheet('arcana'); arcana.openReading(i); },
    welcome: () => { pages.go('home', true); setSheet('natal'); },
    place: () => (loc ? { lat: loc.lat, lon: loc.lon } : null),
    // each move in the calendar (a view, a step, Today) is a step in the history, so Back retraces it
    changed: () => {
      if (pages.page !== 'calendar' || calPage.arg === pages.cal) { syncLink(); return; }
      pages.cal = calPage.arg;
      history.pushState(null, '', location.pathname + location.search + linkFor());
    },
    eventsChanged: () => { calendar.redraw(); if (pages.page === 'day') dayPage.show(pages.day); resetReminders(); },
  });
  calPageRef = calPage;
  startEventReminders((hash) => openHash(hash));
  document.addEventListener('orrery:day', (e) => { dayFrom = 'today'; pages.go('day', true, (e as CustomEvent<string>).detail); });
  // the calendar glance in the Today sheet: its month opens the Calendar there, "+ Add" opens its editor
  document.addEventListener('orrery:calendar', (e) => {
    const g = (e as CustomEvent<{ open?: string; add?: string }>).detail; dayFrom = 'today';
    pages.go('calendar', true, g.add ? `month/${g.add}` : g.open); if (g.add) calPageRef?.openEditor(null, g.add);
  });
  { const me = loadProfile().me; if (me) chartView.setActive(me); } // transits, alerts and the ring follow your own chart

  /** Transits to the active chart, drawn as dashed lines (the tighter ones only, as with the sky's own aspects). */
  function refreshTransitLines(date: Date) {
    if (!activeChart) { orrery.setTransitAspects([]); return; }
    orrery.setTransitAspects(transitAspects(activeChart, date).aspects.filter((a) => a.orb <= a.type.orb * (a.a === 'moon' ? 0.35 : 0.5) * 0.7)
      .map((a) => ({ body: a.a as BodyId, natal: a.b, natalLon: a.bLon, color: a.type.color, strength: 1 - a.orb / (a.type.orb * (a.a === 'moon' ? 0.35 : 0.5)) })));
  }
  function openTransitPanel(body: BodyId, natal: string, lon: number, owner: string, onShow: boolean) {
    if (narrow.matches && sheet) setSheet(null);
    orrery.highlightAspect(null); orrery.highlightTransit(onShow ? body : null, natal);
    panel.openTransit(body, natal, lon, owner, now());
    $('#panel').removeAttribute('inert'); shiftView(true); forceUi = true;
  }
  orrery.onSelectTransit = (body, natal) => {
    if (!activeChart) return;
    const pt = natalPoints(activeChart).find((p) => p.id === natal); if (!pt) return;
    openTransitPanel(body, natal, pt.lon, activeChart.birth.id === loadProfile().me ? 'me' : activeChart.birth.name, true);
  };

  function refreshAspectLines(date: Date) {
    // only the tighter aspects are drawn in 3D, so the scene stays readable; the Sky sheet lists them all
    orrery.setAspects(aspects(date).filter((a) => a.orb <= a.type.orb * 0.5).map((a) => ({ a: a.a, b: a.b, color: a.type.color, strength: 1 - a.orb / (a.type.orb * 0.5) })));
  }

  // ---- clock and shareable address ----
  const clock = $('#clock');
  function refreshClock(date: Date) {
    const d = date.toLocaleDateString(undefined, narrow.matches ? { day: 'numeric', month: 'short', year: 'numeric' } : { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' });
    const t = date.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit', second: live ? '2-digit' : undefined, ...(ui.h24 ? { hourCycle: 'h23' as const } : {}) });
    setHtml(clock, `${d} · ${t} <span class="tag ${live ? 'live' : ''}">${live ? 'live' : rate === 0 ? 'paused' : 'time travelling'}</span>`);
    if (document.activeElement !== datePick) datePick.value = toLocalInput(date);
    refreshDayElement(date);
  }
  // ---- the element of the day: the Moon's, under the clock; a tap opens Today's alchemy ----
  const dayEl = $('#day-el');
  // the key to the aspect lines' colours: on the orrery only, and only while aspect or transit lines are shown
  const akey = $<HTMLDetailsElement>('#aspect-key');
  let akeyFor = '';
  const refreshAspectKey = () => {
    const lines = (prefs.layers.aspects ?? true) || (prefs.layers.transits ?? true);
    akey.hidden = pages.page !== 'home' || !lines;
    const k = `${astro.minor}|${astro.zodiac}`;
    if (akeyFor === k) return;
    akeyFor = k;
    // the ring shows the zodiac in use; the stars behind are where they really are, so in the tropical
    // zodiac they sit about one sign off (precession), and the key says so rather than leave it a puzzle
    const drift = astro.zodiac === 'tropical'
      ? 'The ring shows the tropical signs; the constellations behind it have drifted about 24° (precession), so each sits roughly one sign along.'
      : 'The ring shows the sidereal signs, lined up with the constellations behind it.';
    akey.querySelector('div')!.innerHTML = aspectKeyHtml(`<li class="ak-note">Lines join planets in aspect now; dashed lines run from today’s planets to your chart. Brighter means closer to exact. Tap a line to read it.</li><li class="ak-note">${drift} <a href="#p=astrology&amp;g=cycles/precession" data-book="astrology" data-g="cycles/precession">Why ›</a></li>`);
  };
  let dayElKey = '';
  function refreshDayElement(date: Date) {
    dayEl.hidden = pages.page !== 'home';   // on the orrery only: the guide pages scroll beneath the masthead
    refreshAspectKey();
    contRead.hidden = !contShown || pages.page !== 'home';
    const sign = signOf(geo('moon', date).lon), e = sign.element, k = e + sign.name;
    if (k === dayElKey) return;
    dayElKey = k;
    dayEl.className = `el-badge el-${e}`;
    dayEl.innerHTML = `<span aria-hidden="true">${ELEMENT_GLYPH[e]}</span> ${e} day`;
    dayEl.setAttribute('aria-label', `A ${e} day: the Moon is in ${sign.name}. ${ELEMENT_LORE[e].verb}. Open today’s alchemy`);
    dayEl.title = `Moon in ${sign.name}: ${ELEMENT_LORE[e].verb}`;
  }
  const esc = (x: string) => x.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
  // ---- continue reading: the Library chapter last open, if it was read lately and not finished ----
  const contRead = $('#continue-read');
  let contShown = false;
  async function refreshContinue() {
    try {
      const lib = JSON.parse(localStorage.getItem('orrery.library') ?? 'null') as { last?: { b: string; c: string } | null; pos?: Record<string, { p: number; f: number; t: number }> } | null;
      const last = lib?.last, pl = last ? lib?.pos?.[`${last.b}/${last.c}`] : undefined;
      if (!last || !pl || pl.f > 0.97 || Date.now() - pl.t > 21 * 864e5) { contShown = false; contRead.hidden = true; return; }
      const index = await (await fetch('library/index.json')).json() as { books: { id: string; short: string; chapters: { id: string; title: string }[] }[] };
      const book = index.books.find((x) => x.id === last.b), ch = book?.chapters.find((x) => x.id === last.c);
      if (!book || !ch) return;
      contRead.className = 'el-badge cont-read';
      contRead.setAttribute('href', `library.html#b=${encodeURIComponent(last.b)}&c=${encodeURIComponent(last.c)}&p=${pl.p}`);
      contRead.innerHTML = `<span aria-hidden="true">❧</span> Continue: ${esc(ch.title.length > 34 ? ch.title.slice(0, 32) + '…' : ch.title)} <small>${Math.round(pl.f * 100)}%</small>`;
      contRead.setAttribute('aria-label', `Continue reading ${ch.title}, ${book.short}, ${Math.round(pl.f * 100)}% read`);
      contShown = true; contRead.hidden = pages.page !== 'home';
    } catch { /* offline with nothing cached: no link */ }
  }
  void refreshContinue();
  window.addEventListener('storage', (e) => { if (e.key === 'orrery.library') void refreshContinue(); });
  dayEl.addEventListener('click', () => {
    if (pages.page !== 'home') pages.go('home', true);
    setSheet('today');
    requestAnimationFrame(() => document.querySelector('#sheet-today [data-s="work"]')?.closest('section')?.scrollIntoView({ block: 'start', behavior: 'smooth' }));
  });
  /** The page an address asks for: links from before the home page, with only a time, view or planet, mean the orrery. */
  // the planet page's body and, after a slash, the section it was opened at ("sun/exact")
  const planetArg = (q: URLSearchParams) => { const id = q.get('id') ?? '', s = q.get('s') ?? ''; return id && s ? `${id}/${s}` : id; };
  /** The argument of the page an address asks for: the day, the place in a guide, the planet, or the calendar's view and day ("week/2026-12-20"). */
  const argOf = (q: URLSearchParams) => (q.get('p') === 'calendar' ? `${q.get('cv') ?? ''}/${q.get('d') ?? ''}` : q.get('d') ?? q.get('g') ?? planetArg(q));
  const pageOf = (q: URLSearchParams): PageId => (q.get('p') ?? (q.has('t') || q.has('v') || q.has('b') || q.has('card') || q.has('work') || q.has('chart') ? 'home' : 'start')) as PageId;
  /** The address always describes what is on screen, so it can be copied and shared. */
  function linkFor(): string {
    const parts: string[] = [];
    if (pages.hashPart()) parts.push(pages.hashPart());
    if (!live) parts.push('t=' + new Date(Math.round(simTime / 60000) * 60000).toISOString().slice(0, 16) + 'Z');
    if (flat) parts.push('v=2d');
    if (panel.bodyId) parts.push('b=' + panel.bodyId);
    return parts.length ? '#' + parts.join('&') : '';
  }
  function syncLink() {
    const want = linkFor();
    if (rate !== 0 && rate !== 1) return; // not while time is playing
    if (location.hash !== want) history.replaceState(null, '', location.pathname + location.search + want);
  }
  function readLink() {
    const p = new URLSearchParams(location.hash.slice(1));
    pages.go(pageOf(p), false, argOf(p));
    const t = p.get('t') ? Date.parse(p.get('t')!) : NaN;
    if (!isNaN(t)) { goTo(t); setTimeBar(true); }
    if (p.get('v') === '2d') setView('2d');
    const b = p.get('b') as BodyId | null;
    if (b && b in BODIES) window.setTimeout(() => orrery.select(b), 3800);
    // the Deck's "full card page" link lands here: straight to that card's page in Arcana
    const c = p.get('card');
    if (c && DECK.some((k) => k.slug === c)) { setSheet('arcana'); arcana.openCard(c); }
    // and the Hermetics page's "Great Work" link: the twelve operations as the planets are working them now
    if (p.has('work')) { setSheet('arcana'); arcana.show('work'); }
    // and the Kabbalah page's Tree of Life link
    if (p.has('tree')) { setSheet('arcana'); arcana.show('tree'); }
    // and the Astrology page's "my chart" links: the birth chart, or the form to cast one
    if (p.has('chart')) { if (loadStore().charts.length) setSheet('natal'); else startWelcome(); }
  }
  $('#share-btn').addEventListener('click', async () => {
    syncLink();
    const url = location.href;
    try {
      if (navigator.share && narrow.matches) await navigator.share({ title: 'Lumerian', url });
      else { await navigator.clipboard.writeText(url); toast('Link copied'); }
    } catch { $('#data-msg').textContent = url; }
  });

  // ---- backup ----
  const KEYS = ['orrery.prefs', 'orrery.charts', 'orrery.journal', 'orrery.loc', 'orrery.readings', 'orrery.alerts', 'orrery.profile', 'orrery.library', 'orrery.progress', 'orrery.remind'];
  $('#export-btn').addEventListener('click', () => {
    const data: Record<string, unknown> = { app: 'lumerian-orrery', version: 1, saved: new Date().toISOString() };
    for (const k of KEYS) data[k] = store.get(k, null);
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
    a.download = `lumerian-orrery-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
    toast('Backup saved to your downloads');
  });
  const importFile = $<HTMLInputElement>('#import-file');
  $('#import-btn').addEventListener('click', () => importFile.click());
  importFile.addEventListener('change', async () => {
    const file = importFile.files?.[0];
    importFile.value = '';
    if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      if (data?.app !== 'lumerian-orrery') throw new Error('not a backup');
      if (!(await ask('Replace the charts, journal, location and preferences on this device with the ones in this backup?', 'Replace'))) return;
      for (const k of KEYS) if (k in data) store.set(k, data[k]);
      location.reload();
    } catch { $('#data-msg').textContent = 'That file is not a Lumerian backup.'; }
  });

  // ---- first-visit tips ----
  const TOUR: { text: string; target?: string }[] = [
    { text: 'Tap any planet to open its sign, tarot and alchemy. Tap the zodiac band to open a sign, or an aspect line to read that aspect. On a touch screen, drag to orbit and pinch to zoom; with a mouse, right-drag to orbit, left-drag to pan and scroll to zoom.' },
    { text: 'Today is your daily briefing: the Moon, the planetary hour, what is exact soon, and a card for the day.', target: '[data-sheet="today"]' },
    { text: 'Sky lists every position, aspect and dignity. Calendar shows the next 90 days; tap an event to travel to it.', target: '[data-sheet="sky"], [data-sheet="calendar"]' },
    { text: 'Arcana holds the whole deck, spreads, the Tree of Life and the Great Work. Me keeps your chart, journal, calendar and readings together.', target: '[data-sheet="arcana"], [data-sheet="me"]' },
    { text: 'Time travel by hour, day, month or year. Settings holds the styles, scene options and backups.', target: '#time-btn, [data-sheet="settings"]' },
  ];
  const coach = $('#coach');
  let tourStep = 0;
  function showTour(step: number) {
    tourStep = step;
    dock.querySelectorAll('.hint').forEach((b) => b.classList.remove('hint'));
    const s = TOUR[step];
    $('#coach-text').textContent = s.text;
    $('#coach-dots').innerHTML = TOUR.map((_, i) => `<i class="${i === step ? 'on' : ''}"></i>`).join('');
    $('#coach-next').textContent = step === TOUR.length - 1 ? 'Done' : 'Next';
    if (s.target) dock.querySelectorAll(s.target).forEach((b) => b.classList.add('hint'));
    coach.hidden = false;
  }
  function endTour() {
    coach.hidden = true;
    dock.querySelectorAll('.hint').forEach((b) => b.classList.remove('hint'));
    prefs.toured = true; savePrefs();
  }
  $('#coach-next').addEventListener('click', () => (tourStep === TOUR.length - 1 ? endTour() : showTour(tourStep + 1)));
  $('#coach-skip').addEventListener('click', endTour);
  $('#tips-btn').addEventListener('click', () => { setSheet(null); showTour(0); });
  // a first visit opens with the welcome (name, birth data, sign-in), and the tour follows it
  let welcoming = false;
  try { welcoming = !localStorage.getItem('orrery.onboarded') && !prefs.toured && !(JSON.parse(localStorage.getItem('orrery.charts') ?? '{}')?.charts?.length); } catch { /* storage unavailable */ }
  if (!prefs.toured && !welcoming && pages.page === 'home') window.setTimeout(() => { if (pages.page === 'home') showTour(0); }, 4200);

  // ---- settings: zodiac ring and astrology ----
  document.querySelectorAll<HTMLInputElement>('input[data-ring]').forEach((box) => {
    const key = box.dataset.ring!;
    box.checked = ringOn(key, box.checked);
    if (key !== 'natal') orrery.setRingLayer(key, box.checked);
    box.addEventListener('change', () => {
      prefs.ring[key] = box.checked; savePrefs();
      if (key === 'natal') applyOverlay(); else orrery.setRingLayer(key, box.checked);
      markPreset();
    });
  });
  // presets set every ring layer at once
  const PRESETS: Record<string, { ring: Record<string, boolean>; houses: Prefs['houses'] }> = {
    minimal: { ring: { modes: false, elements: false, names: false, decans: false, degrees: false, stars: false, natal: false }, houses: 'off' },
    standard: { ring: { modes: true, elements: false, names: true, decans: false, degrees: false, stars: false, natal: true }, houses: 'sky' },
    astrologer: { ring: { modes: true, elements: true, names: true, decans: true, degrees: true, stars: true, natal: true }, houses: 'sky' },
  };
  const presetButtons = document.querySelectorAll<HTMLButtonElement>('[data-preset]');
  function markPreset() {
    const current = JSON.stringify([Object.fromEntries(Object.keys(PRESETS.standard.ring).map((k) => [k, ringOn(k, PRESETS.standard.ring[k])])), prefs.houses === 'natal' ? 'sky' : prefs.houses]);
    presetButtons.forEach((b) => { const p = PRESETS[b.dataset.preset!]; b.classList.toggle('active', JSON.stringify([p.ring, p.houses]) === current); });
  }
  presetButtons.forEach((b) => b.addEventListener('click', () => {
    const p = PRESETS[b.dataset.preset!];
    prefs.ring = { ...p.ring }; prefs.houses = p.houses; savePrefs();
    document.querySelectorAll<HTMLInputElement>('input[data-ring]').forEach((box) => { box.checked = p.ring[box.dataset.ring!]; if (box.dataset.ring !== 'natal') orrery.setRingLayer(box.dataset.ring!, box.checked); });
    housesSrc.value = p.houses; applyOverlay(); markPreset();
  }));
  const housesSrc = $<HTMLSelectElement>('#houses-src'), zodiac = $<HTMLSelectElement>('#zodiac'), houseSystem = $<HTMLSelectElement>('#house-system');
  housesSrc.value = prefs.houses;
  housesSrc.addEventListener('change', () => { prefs.houses = housesSrc.value as Prefs['houses']; savePrefs(); applyOverlay(); markPreset(); });
  markPreset();
  houseSystem.innerHTML = HOUSE_SYSTEMS.map((h) => `<option value="${h.id}">${h.name}</option>`).join('');
  houseSystem.value = chartView.system;
  houseSystem.addEventListener('change', () => { chartView.setSystem(houseSystem.value as HouseSystem); applyOverlay(); });
  /** Anything that changes how positions are expressed needs every sheet recalculated. */
  function recalcAll() { chartView.recalc(); profile.invalidate(); today.invalidate(); calendar.invalidate(); calPageRef?.invalidate(); resetReminders(); resetGlance(); refreshStars(); applyOverlay(); forceUi = true; }
  // once the Swiss Ephemeris tables arrive, everything that shows Chiron, the asteroids, the node or Lilith is redrawn
  let blockTimer = 0;
  onEphemerisBlock(() => { clearTimeout(blockTimer); blockTimer = window.setTimeout(() => { recalcAll(); panel.redraw(); }, 150); });
  zodiac.value = prefs.zodiac;
  // the quick switch on Sky: tropical, or back to whichever sidereal zodiac was last chosen
  const zButtons = document.querySelectorAll<HTMLButtonElement>('#zodiac-toggle button');
  const showZodiac = () => zButtons.forEach((b) => { const on = (b.dataset.z === 'tropical') === (prefs.zodiac === 'tropical'); b.classList.toggle('active', on); b.setAttribute('aria-pressed', String(on)); });
  const setZodiac = (z: Prefs['zodiac']) => {
    if (z !== 'tropical') prefs.sidereal = z;
    prefs.zodiac = astro.zodiac = z; zodiac.value = z; savePrefs(); recalcAll(); showZodiac();
  };
  zodiac.addEventListener('change', () => setZodiac(zodiac.value as Prefs['zodiac']));
  zButtons.forEach((b) => b.addEventListener('click', () => setZodiac(b.dataset.z === 'tropical' ? 'tropical' : prefs.sidereal ?? 'lahiri')));
  showZodiac();
  const minor = $<HTMLInputElement>('#minor'), parts = $<HTMLInputElement>('#parts');
  minor.checked = prefs.minor; parts.checked = prefs.parts;
  minor.addEventListener('change', () => { prefs.minor = astro.minor = minor.checked; savePrefs(); recalcAll(); });
  parts.addEventListener('change', () => { prefs.parts = chartView.showParts = parts.checked; savePrefs(); recalcAll(); });

  // orbs: one slider for each major aspect and one for the minors together
  const orbBox = $('#orbs');
  function renderOrbs() {
    const majors = ASPECT_TYPES.filter((a) => !a.minor);
    orbBox.innerHTML = majors.map((a) => `<label class="orb"><span>${a.glyph} ${a.name}</span><input type="range" min="1" max="12" step="0.5" value="${a.orb}" data-angle="${a.angle}"><output>${a.orb}°</output></label>`).join('')
      + `<label class="orb"><span>Minor aspects</span><input type="range" min="0.5" max="4" step="0.5" value="${ASPECT_TYPES.find((a) => a.angle === 30)!.orb}" data-angle="minor"><output>${ASPECT_TYPES.find((a) => a.angle === 30)!.orb}°</output></label>`;
  }
  orbBox.addEventListener('input', (e) => {
    const input = e.target as HTMLInputElement, v = Number(input.value);
    if (input.dataset.angle === 'minor') for (const a of ASPECT_TYPES.filter((x) => x.minor)) prefs.orbs[a.angle] = a.angle === 150 ? v + 1 : v;
    else prefs.orbs[Number(input.dataset.angle)] = v;
    (input.nextElementSibling as HTMLOutputElement).textContent = v + '°';
    setOrbs(prefs.orbs); savePrefs(); chartView.recalc(); forceUi = true;
  });
  $('#orbs-reset').addEventListener('click', () => { prefs.orbs = {}; setOrbs(DEFAULT_ORBS); savePrefs(); renderOrbs(); chartView.recalc(); forceUi = true; });
  renderOrbs();
  refreshStars();
  const account = new Account($('#account'));
  startWelcome = () => void import('./onboard').then(({ Welcome }) => new Welcome({
    sendLink: (email) => account.sendLink(email),
    signedIn: () => account.user,
    done: (made) => {
      if (made) { chartView.reload(); profile.invalidate(); if (pages.page === 'start') pages.go('start'); }
      if (made && pages.page !== 'start') profile.show('me');
      if (!prefs.toured && pages.page !== 'start') window.setTimeout(() => showTour(0), 900);
    },
  }));
  if (welcoming) startWelcome();
  // a tapped alert opens the part of the app it is about ("#p=planet&id=sun&s=eclipse")
  const openHash = (hash: string) => { const q = new URLSearchParams(hash.replace(/^#/, '')); setSheet(null); pages.go(pageOf(q), true, argOf(q)); };
  const alerts = new Alerts($('#alerts'), () => myPoints(), openHash); // alerts say "your": they follow your own chart, not the one on show
  navigator.serviceWorker?.addEventListener('message', (e) => { const h = e.data?.open; if (typeof h === 'string' && h.startsWith('#p=')) openHash(h); });
  alertsReload = () => { alerts.reload(); void profile.checkBadge(); };
  alertsRef = alerts;
  // the dock's Me button shows how many transits to your chart are exact in the next two days
  window.setTimeout(() => void profile.checkBadge(), 6000);
  window.setInterval(() => void profile.checkBadge(), 30 * 60000);
  const knights = $<HTMLInputElement>('#knights-fixed'), gd = $<HTMLInputElement>('#gd-titles');
  knights.checked = prefs.knightsFixed; gd.checked = prefs.gdTitles;
  knights.addEventListener('change', () => { prefs.knightsFixed = tarotOpts.knightsFixed = knights.checked; savePrefs(); arcana.rerender(); panel.redraw(); forceUi = true; });
  gd.addEventListener('change', () => { prefs.gdTitles = tarotOpts.gdTitles = gd.checked; savePrefs(); arcana.rerender(); panel.redraw(); forceUi = true; });

  setSheet(null);
  setTimeBar(false);
  $('#panel').setAttribute('inert', '');
  renderLoc();
  if (prefs.view === '2d') setView('2d');
  readLink();
  // the back button moves between pages
  window.addEventListener('popstate', () => {
    const q = new URLSearchParams(location.hash.slice(1)); viaBack = true;
    try { pages.go(pageOf(q), false, argOf(q)); } finally { viaBack = false; }
    // a time typed into the address bar is taken up too, rather than written over with the old one
    const t = q.get('t') ? Date.parse(q.get('t')!) : NaN;
    if (!isNaN(t) && Math.abs(t - simTime) > 60000) { goTo(t); setTimeBar(true); }
  });
  window.setTimeout(() => document.body.classList.add('ready'), 2600);
  window.setTimeout(() => document.getElementById('splash')?.classList.add('gone'), splashLeaves - performance.now()); // the interface arrives as the opening sweep settles

  // ---- main loop ----
  let last = performance.now(), lastUi = 0, lastDay = '', lastDraw = 0;
  function frame(t: number) {
    // the first frame's timestamp can predate start-up on a slow device, so never step backwards
    const dt = Math.max(0, Math.min(0.1, (t - last) / 1000));
    last = t;
    simTime = live ? Date.now() : simTime + rate * dt * 1000;
    if (!live && (simTime < MIN_T || simTime > MAX_T)) { simTime = clampTime(simTime); setRate(0); }
    const date = now();
    if (pages.page !== 'start') orrery.update(date, dt);
    // a full-screen page covers the sky: draw it about once a second there, not sixty times, to spare a phone's battery
    // and on a phone, while a sheet covers most of it, about 30 times a second, which leaves a slow phone time to scroll the sheet
    // on the home page the sky is not drawn at all, which leaves an older phone free for the page's own animation
    const every = pages.page === 'start' ? Infinity : pages.page !== 'home' ? 1000 : (sheet && narrow.matches) || prefs.layers.lite ? 32 : 0;
    if (t - lastDraw >= every && !(flat && pages.page === 'home')) { lastDraw = t; orrery.render(); }
    if (forceUi || t - lastUi > (live || rate === 0 ? 1000 : 250)) {
      const flash = !forceUi && rate <= 1;
      lastUi = t; forceUi = false;
      refreshClock(date);
      refreshAspectLines(date);
      refreshTransitLines(date);
      orrery.setRingRotation(ayanamsa(date));
      refreshSkyHouses(date);
      if (flat && pages.page === 'home') flatSky.update(date, loc, chartView.system, astro.zodiac, activeChart, prefs.houses);
      if (sheet === 'sky') sky.refresh(date, flash);
      if (sheet === 'today') today.refresh(date);
      if (sheet === 'calendar') calendar.refresh(date);
      if (sheet === 'arcana') arcana.refresh(date);
      panel.refresh(date);
      chartView.refresh(date);
      syncLink();
      const day = date.toDateString();
      if (day !== lastDay) { lastDay = day; }
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  // handle for debugging and automated checks
  (window as unknown as Record<string, unknown>).orrery = orrery;
}

const lazy = lazySky($('#scene'), () => { $('#nogl').hidden = false; });
start(lazy);
// fetch the 3D code while the reader is on Home, without starting it, so Sky opens at once
const idle = (window as unknown as { requestIdleCallback?: (f: () => void, o?: { timeout: number }) => void }).requestIdleCallback;
window.setTimeout(() => { if (!lazy.loaded()) (idle ?? ((f: () => void) => f()))(() => lazy.prefetch(), { timeout: 4000 }); }, 2500);

// the first time it is all saved, say so, once nothing else is asking for attention: the splash, the welcome and the tips
const quiet = () => { const s = document.getElementById('splash'); return (!s || s.classList.contains('gone')) && !document.getElementById('welcome') && $('#coach').hidden; };
const whenQuiet = () => new Promise<void>((done) => { const t = window.setInterval(() => { if (quiet()) { window.clearInterval(t); window.setTimeout(done, 1200); } }, 1000); });
window.addEventListener('load', () => registerOffline(async () => { await whenQuiet(); notice('Ready offline · all 78 cards and the planets are saved on this device', 6000); }));
bindOfflineLine($('#offline-state'));
arrowsAcross('.gd');
