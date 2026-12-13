// Lumerian Astronomy: the solar system as measured. Wires the 3D view, the sheet that shows a body's page,
// the section pages and the address (#/body/saturn, #/compare, …) together.
import '@fontsource/inter/latin-300.css';
import '@fontsource/inter/latin-400.css';
import '@fontsource/inter/latin-500.css';
import '@fontsource/inter/latin-600.css';
import '@fontsource/cinzel/latin-400.css';
import '@fontsource/cinzel/latin-500.css';
import './astro.css';
import './flight/flight.css';
import { applyStyle, onStyleChange } from '../library/style';
import { load, loadCraft, loadOrbitIndex, type OrbitEntry, loadOrbitsNear, DATA, CRAFT, byId, esc, fmtKm, fmtNum, lightTime, val } from './data';
import { TDB_UT, jdOf } from './orbits';
import { TOURS, type Tour, type TourCtx } from './tours';
import { Sky, GROUPS, LINES, LINES_DEFAULT, NAMES_DEFAULT } from './sky';
import { Timeline, msOfTdb, type MissionEvent } from './timeline';
import { tip } from './charts';
import type { Flight } from './flight/flight';
import type { Examine } from './examine/examine';
import { ORDER } from './examine/bodies';
import { flightsPage, wireFlights } from './flights-page';
import { bodyPage, craftPage, bodiesPage, wireTable, comparePage, wireCompare, discoveryPage, wireDiscovery, missionsPage, wireMissions } from './pages';

applyStyle();
onStyleChange(() => {});

const EXAMINE_IDS: readonly string[] = ORDER;
const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!;

async function start() {
  try { await load(); await loadCraft(); }
  catch { document.body.insertAdjacentHTML('beforeend', '<p class="fail">The astronomy data could not be loaded.</p>'); return; }

  const sky = new Sky($('#sky'), { onSelect: (id) => { if (flight?.active) flight.setTarget(id); else location.hash = `#/body/${id}`; }, onFrame: (s) => readout(s) });
  // ---- the ship: built the first time it is flown (its plating is painted at load)
  let flight: Flight | undefined;
  async function fly(target?: string, mission?: string) {
    if (!flight) {
      const { Flight } = await import('./flight/flight');
      flight = new Flight(sky, { onLeave: () => { if (location.hash.startsWith('#/fly')) location.hash = '#/'; } });
      sky.pilot = flight;
    }
    if (mission) flight.startMission(mission);
    else flight.enter(target && byId.get(target) ? target : undefined);
  }
  (window as unknown as { sky: Sky }).sky = sky;   // for the console
  sky.addCraft(CRAFT);
  // a tour step may have been written before the in-orbit paths arrived: write it again with them
  // each orbiter's paths are fetched when the clock comes within two months of its time in orbit
  const orbitsNow = () => void loadOrbitsNear(jdOf(new Date(sky.time))).then((list) => {
    if (!list.length) return;
    sky.addOrbits(list);
    if (tour) $('.tour .t-text').textContent = tour.t.steps[tour.k].text();
  });
  let orbitIdx: OrbitEntry[] = [];
  void loadOrbitIndex().then((list) => { orbitIdx = list; orbitsNow(); setInterval(orbitsNow, 1000); });

  // ---- layers
  $('.groups').innerHTML = GROUPS.map((g) => `<label class="tog"><input type="checkbox" data-group="${g.id}" checked /> ${g.label}</label>`).join('');
  $('.groups').addEventListener('change', (e) => {
    const i = e.target as HTMLInputElement; i.checked ? sky.show.add(i.dataset.group!) : sky.show.delete(i.dataset.group!);
  });
  document.querySelectorAll<HTMLInputElement>('[data-opt]').forEach((i) => i.addEventListener('change', () => { (sky as unknown as Record<string, boolean>)[i.dataset.opt!] = i.checked; }));
  document.querySelectorAll<HTMLElement>('[data-size]').forEach((b) => b.addEventListener('click', () => {
    sky.trueSize = b.dataset.size === 'true';
    document.querySelectorAll('[data-size]').forEach((x) => x.setAttribute('aria-checked', String(x === b)));
  }));

  // lines in the sky: a drop-down of switches, one per kind, remembered between visits
  const LINES_KEY = 'astro.lines';
  try { const saved = JSON.parse(localStorage.getItem(LINES_KEY) ?? 'null'); if (Array.isArray(saved)) sky.lines = new Set(saved.filter((x) => LINES.some((l) => l.id === x))); } catch { /* storage unavailable */ }
  const linesList = $('.lines-list');
  const showLines = () => {
    linesList.innerHTML = LINES.map((l) => `<label class="tog"><input type="checkbox" data-line="${l.id}"${sky.lines.has(l.id) ? ' checked' : ''} /> ${l.label}</label>`).join('');
    $('.lines-n').textContent = `${sky.lines.size} of ${LINES.length}`;
    try { localStorage.setItem(LINES_KEY, JSON.stringify([...sky.lines])); } catch { /* storage unavailable */ }
  };
  showLines();
  linesList.addEventListener('change', (e) => {
    const i = e.target as HTMLInputElement; i.checked ? sky.lines.add(i.dataset.line!) : sky.lines.delete(i.dataset.line!); showLines();
  });
  document.querySelectorAll<HTMLElement>('[data-lines]').forEach((b) => b.addEventListener('click', () => {
    const k = b.dataset.lines;
    sky.lines = new Set(k === 'all' ? LINES.map((l) => l.id) : k === 'none' ? [] : LINES_DEFAULT); showLines();
  }));

  // on screen: panels and names, each switched on and off, remembered between visits; at first the clock, and the
  // names of planets, dwarf planets and moons
  const PANELS = [{ id: 'clock', label: 'Clock and time controls' }, { id: 'timeline', label: 'Mission timeline' }, { id: 'readout', label: 'Scale and distance' }, { id: 'hint', label: 'Help hint' }];
  const PANELS_DEFAULT = ['clock', 'timeline'], SCREEN_KEY = 'astro.screen';
  let panels = new Set(PANELS_DEFAULT), layersClosed = false;
  try {
    const saved = JSON.parse(localStorage.getItem(SCREEN_KEY) ?? 'null');
    if (saved && Array.isArray(saved.panels) && Array.isArray(saved.names)) {
      panels = new Set(saved.panels.filter((x: string) => PANELS.some((p) => p.id === x)));
      if (!saved.v) panels.add('timeline');   // saved before the timeline existed
      sky.names = new Set(saved.names.filter((x: string) => GROUPS.some((g) => g.id === x)));
      layersClosed = !!saved.layersClosed;
    }
  } catch { /* storage unavailable */ }
  const showScreen = () => {
    $('.panels-list').innerHTML = PANELS.map((p) => `<label class="tog"><input type="checkbox" data-panel="${p.id}"${panels.has(p.id) ? ' checked' : ''} /> ${p.label}</label>`).join('');
    $('.names-list').innerHTML = GROUPS.map((g) => `<label class="tog"><input type="checkbox" data-name="${g.id}"${sky.names.has(g.id) ? ' checked' : ''} /> ${g.label}</label>`).join('');
    for (const p of PANELS) document.body.classList.toggle(`no-${p.id}`, !panels.has(p.id));
    $('.screen-n').textContent = `${panels.size + sky.names.size} of ${PANELS.length + GROUPS.length}`;
    try { localStorage.setItem(SCREEN_KEY, JSON.stringify({ v: 2, panels: [...panels], names: [...sky.names], layersClosed })); } catch { /* storage unavailable */ }
  };
  showScreen();
  $('.screen-dd').addEventListener('change', (e) => {
    const i = e.target as HTMLInputElement, set = i.dataset.panel ? panels : i.dataset.name ? sky.names : undefined, id = i.dataset.panel ?? i.dataset.name;
    if (!set || !id) return;
    i.checked ? set.add(id) : set.delete(id); showScreen();
  });
  document.querySelectorAll<HTMLElement>('[data-screen]').forEach((b) => b.addEventListener('click', () => {
    const k = b.dataset.screen;
    panels = new Set(k === 'all' ? PANELS.map((p) => p.id) : k === 'none' ? [] : PANELS_DEFAULT);
    sky.names = new Set(k === 'all' ? GROUPS.map((g) => g.id) : k === 'none' ? [] : NAMES_DEFAULT);
    showScreen();
  }));

  // the Layers button opens the panel on a phone, and folds it away on a wide screen (where it starts open)
  const lb = $('[data-act="layers"]'), narrow = matchMedia('(max-width: 820px)');
  const layersState = () => lb.setAttribute('aria-expanded', String(narrow.matches ? document.body.classList.contains('layers-open') : !layersClosed));
  document.body.classList.toggle('layers-closed', layersClosed); layersState();
  narrow.addEventListener('change', layersState);
  lb.addEventListener('click', () => {
    if (narrow.matches) document.body.classList.toggle('layers-open');
    else { layersClosed = !layersClosed; document.body.classList.toggle('layers-closed', layersClosed); showScreen(); }
    layersState();
  });

  // ---- find
  $('#body-list').innerHTML = [...DATA.bodies, ...CRAFT].map((b) => `<option value="${esc(b.name)}">${esc(b.des && b.des !== b.name ? b.des : '')}</option>`).join('');
  const find = $<HTMLInputElement>('.find input');
  const go = () => {
    const q = find.value.trim().toLowerCase(); if (!q) return;
    const all = [...DATA.bodies, ...CRAFT];
    const b = all.find((x) => x.name.toLowerCase() === q) ?? all.find((x) => x.name.toLowerCase().startsWith(q) || (x.des ?? '').toLowerCase().includes(q));
    if (b) { location.hash = `#/body/${b.id}`; find.value = ''; find.blur(); }
  };
  find.addEventListener('change', go); find.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); });

  // ---- time
  const rateSel = $<HTMLSelectElement>('[data-t="rate"]'), pause = $('[data-t="pause"]'), back = $('[data-t="back"]');
  let dir = 1;
  sky.rate = +rateSel.value;
  const setRate = () => { sky.rate = dir * +rateSel.value; back.classList.toggle('on', dir < 0); };
  rateSel.addEventListener('change', setRate);
  back.addEventListener('click', () => { dir = -dir; setRate(); });
  pause.addEventListener('click', () => { sky.paused = !sky.paused; pause.textContent = sky.paused ? '▶' : '❚❚'; pause.setAttribute('aria-label', sky.paused ? 'Play' : 'Pause'); });
  $('[data-t="now"]').addEventListener('click', () => { sky.setTime(Date.now()); dir = 1; rateSel.value = '1'; setRate(); });
  $<HTMLInputElement>('[data-t="date"]').addEventListener('change', (e) => {
    const v = (e.target as HTMLInputElement).value; if (v) sky.setTime(Date.parse(v + 'T12:00:00Z'));
  });

  // ---- time set from elsewhere (a pass, a tour): any pace, shown in the menu as its own entry
  function at(ms: number, rate: number, label = 'Tour pace') {
    sky.setTime(ms);
    const known = [...rateSel.options].find((o) => !o.dataset.pass && +o.value === rate);
    let opt = rateSel.querySelector<HTMLOptionElement>('option[data-pass]');
    if (known) { opt?.remove(); rateSel.value = known.value; }
    else {
      if (!opt) { opt = document.createElement('option'); opt.dataset.pass = ''; rateSel.append(opt); }
      opt.textContent = label; opt.value = String(rate); rateSel.value = opt.value;
    }
    dir = 1; setRate();
    if (sky.paused) pause.click();
  }
  /** Play a close pass: start a little before closest approach, at a pace that crosses it in about 20 seconds. */
  function playPass(craft: string, body: string, ca?: number): number {
    const all = byId.get(craft)!.craft!.flybys.filter((x) => x.body === body);
    const f = all.find((x) => ca === undefined || Math.abs(x.ca - ca) < 1e-3) ?? all[0];
    const k = f.track.jd.findIndex((j) => j >= f.ca), i = Math.max(0, k) * 3;
    const speed = Math.hypot(f.track.v[i], f.track.v[i + 1], f.track.v[i + 2]) / 86400;   // km/s
    const span = Math.min((8 * f.dist) / Math.max(speed, 1e-4), 4 * 86400);              // seconds to cross 8 × the distance, within the window
    at((f.ca - 2440587.5) * 864e5 - TDB_UT * 1000 - (span / 2) * 1000, Math.max(1, span / 20), 'Flyby pace');
    sky.selected = craft;
    sky.goTo(body, false, Math.max(f.dist * 5, (val(byId.get(body), 'r') ?? 0) * 6));
    return 22;
  }

  // ---- the mission timeline: choosing a mark sets the clock to it and turns the view there
  const pickEvent = (e: MissionEvent) => {
    stopTour();
    const b = byId.get(e.craft)!, c = b.craft!, last = orbitIdx.filter((o) => o.craft === e.craft).pop();
    if (e.kind === 'flyby') playPass(e.craft, e.body!, e.ca);
    else if (e.kind === 'launch') {
      at(Math.max(e.ms, msOfTdb(c.track.from)) + 864e5, 86400);
      sky.goTo(e.craft);
    } else {
      at(e.kind === 'arrive' ? e.ms : e.ms - 2 * 864e5, 3600);
      sky.goTo(e.body ?? last?.body ?? e.craft);
    }
    if (location.hash !== `#/body/${e.craft}`) { skipGo = true; location.hash = `#/body/${e.craft}`; }
    else { const top = sheetIn.scrollTop; sheetIn.innerHTML = craftPage(b, new Date(sky.time)); sheetIn.scrollTop = top; }
    sky.selected = e.craft;
  };
  let skipGo = false;
  const timeline = new Timeline($('.tl'), () => orbitIdx, pickEvent, tip);

  // ---- guided tours
  const tourEl = $('.tour'), tMenu = $('.tours-menu'), tBtn = $('[data-act="tours"]'), tBar = $<HTMLElement>('.tour .t-bar b');
  tMenu.innerHTML = TOURS.map((t) => `<button data-start="${t.id}"><b>${esc(t.title)}</b><small>${esc(t.blurb)}</small></button>`).join('');
  tBtn.addEventListener('click', () => { tMenu.hidden = !tMenu.hidden; tBtn.setAttribute('aria-expanded', String(!tMenu.hidden)); });
  let tour: { t: Tour; k: number; until: number; len: number } | undefined, tourTimer = 0;
  const ctx: TourCtx = { sky, at, pass: playPass };
  function showStep(k: number) {
    if (!tour) return;
    tour.k = Math.max(0, Math.min(tour.t.steps.length - 1, k));
    const s = tour.t.steps[tour.k];
    // the address names the tour and step, so it can be shared; replaced, so Back leaves the tour in one go
    const here = `#/tour/${tour.t.id}/${tour.k + 1}`;
    if (location.hash !== here) { history.replaceState(null, '', here); route(); }
    const secs = s.run(ctx);
    tour.len = secs * 1000; tour.until = performance.now() + tour.len;
    $('.tour .t-name').textContent = tour.t.title; $('.tour .t-step').textContent = `${tour.k + 1} of ${tour.t.steps.length}`;
    $('.tour .t-title').textContent = s.title; $('.tour .t-text').textContent = s.text();
    $('[data-tour="next"]').textContent = tour.k === tour.t.steps.length - 1 ? 'Finish' : 'Next';
  }
  function startTour(id: string, step = 0) {
    const t = TOURS.find((x) => x.id === id); if (!t) return;
    tMenu.hidden = true; tBtn.setAttribute('aria-expanded', 'false'); document.body.classList.remove('layers-open');
    tour = { t, k: 0, until: 0, len: 1 }; tourEl.hidden = false; document.body.classList.add('touring');
    showStep(step);
    clearInterval(tourTimer);
    tourTimer = window.setInterval(() => {
      if (!tour) return;
      const left = tour.until - performance.now();
      tBar.style.width = `${Math.min(100, 100 * (1 - left / tour.len))}%`;
      if (left <= 0) { if (tour.k < tour.t.steps.length - 1) showStep(tour.k + 1); else stopTour(); }
    }, 200);
  }
  function stopTour() {
    if (!tour) return;
    tour = undefined; clearInterval(tourTimer); tourEl.hidden = true; document.body.classList.remove('touring');
    if (location.hash.startsWith('#/tour/')) history.replaceState(null, '', '#/');
  }
  async function shareTour() {
    if (!tour) return;
    const url = location.href, btn = $('[data-tour="share"]');
    try {
      if (navigator.share && matchMedia('(pointer: coarse)').matches) await navigator.share({ title: tour.t.title, url });
      else { await navigator.clipboard.writeText(url); btn.textContent = 'Link copied'; setTimeout(() => { btn.textContent = 'Share'; }, 1800); }
    } catch { /* the share sheet was closed */ }
  }
  tMenu.addEventListener('click', (e) => { const b = (e.target as HTMLElement).closest<HTMLElement>('[data-start]'); if (b) startTour(b.dataset.start!); });
  tourEl.addEventListener('click', (e) => {
    const a = (e.target as HTMLElement).closest<HTMLElement>('[data-tour]')?.dataset.tour; if (!a || !tour) return;
    if (a === 'stop') stopTour();
    else if (a === 'share') void shareTour();
    else if (a === 'prev') showStep(tour.k - 1);
    else if (tour.k === tour.t.steps.length - 1) stopTour(); else showStep(tour.k + 1);
  });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && tour) stopTour(); });

  // ---- readout: the date, what is in view, and a scale bar
  const dateEl = $('.clock .date'), timeEl = $('.clock .time'), viewEl = $('.readout .view'), barI = $('.readout .bar i'), barS = $('.readout .bar span');
  let lastTxt = '';
  function readout(s: Sky) {
    const d = new Date(s.time);
    const ds = d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
    const ts = d.toISOString().slice(11, 16) + ' UTC';
    const f = byId.get(s.focus)!, km = s.viewDistance, kmPerPx = km / s.pxPerRad;
    const raw = 120 * kmPerPx, mag = 10 ** Math.floor(Math.log10(raw));
    const len = [1, 2, 5].map((k) => k * mag).reduce((a, b) => (Math.abs(b / kmPerPx - 120) < Math.abs(a / kmPerPx - 120) ? b : a));
    const txt = `${ds}|${ts}|${f.name}|${fmtKm(km)}|${len}`;
    timeline.update(s.selected, s.time);
    if (txt === lastTxt) return; lastTxt = txt;
    dateEl.textContent = ds; timeEl.textContent = ts;
    viewEl.innerHTML = `Centred on <b>${esc(f.name)}</b>, seen from ${fmtKm(km)} away <span class="dim">· light takes ${lightTime(km)}</span>`;
    barI.style.width = `${len / kmPerPx}px`; barS.textContent = fmtKm(len);
  }

  // ---- the section tabs: on a narrow screen they scroll sideways, fading at whichever end has more, and the chosen
  // one is brought into view
  const tabsEl = $('.tabs');
  const tabFades = () => {
    const max = tabsEl.scrollWidth - tabsEl.clientWidth;
    tabsEl.classList.toggle('fade-l', tabsEl.scrollLeft > 2);
    tabsEl.classList.toggle('fade-r', max > 2 && tabsEl.scrollLeft < max - 2);
  };
  const showTab = () => {
    const a = tabsEl.querySelector<HTMLElement>('[aria-current]');
    if (a && tabsEl.scrollWidth > tabsEl.clientWidth) tabsEl.scrollTo({ left: a.offsetLeft - (tabsEl.clientWidth - a.offsetWidth) / 2, behavior: firstRoute ? 'auto' : 'smooth' });
    tabFades();
  };
  tabsEl.addEventListener('scroll', tabFades, { passive: true });
  addEventListener('resize', tabFades);

  const sheet = $('.sheet'), sheetIn = $('.sheet-in'), page = $<HTMLElement>('main.page');
  $('[data-act="close"]').addEventListener('click', () => { location.hash = '#/'; });
  $('[data-act="center"]').addEventListener('click', () => { const id = location.hash.split('/')[2]; if (id) sky.goTo(id); });
  $('[data-act="examine"]').addEventListener('click', () => { const id = location.hash.split('/')[2]; if (id) location.hash = `#/examine/${id}`; });
  $('[data-act="flyto"]').addEventListener('click', () => { const id = location.hash.split('/')[2]; if (id) location.hash = `#/fly/${id}`; });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && !sheet.hidden) location.hash = '#/'; });
  sheetIn.addEventListener('click', (e) => {
    // watch a close pass: start a little before closest approach, at a pace that crosses it in about 20 seconds
    const w = (e.target as HTMLElement).closest<HTMLElement>('[data-watch]');
    if (w) {
      const [craft, body, ca] = w.dataset.watch!.split('|');
      stopTour(); playPass(craft, body, Number(ca));
      // the page's distances are for the time shown: redraw it for the new time, keeping its place
      const top = sheetIn.scrollTop; sheetIn.innerHTML = craftPage(byId.get(craft)!, new Date(sky.time)); sheetIn.scrollTop = top;
      return;
    }
    const tr = (e.target as HTMLElement).closest<HTMLElement>('tr[data-go]');
    if (tr && !(e.target as HTMLElement).closest('a')) location.hash = `#/body/${tr.dataset.go}`;
  });
  // ---- Examine: one body full screen, built the first time it is opened; the sky stops drawing while it is shown
  let examine: Examine | undefined;
  async function openExamine(id?: string) {
    if (!examine) {
      const { Examine } = await import('./examine/examine');
      examine = new Examine(document.body, {
        fly: (b) => `#/fly/${b}`, guide: (p) => `./#p=astrology&g=${p}`,
        onShow: (b) => {
          if (location.hash !== `#/examine/${b}`) history.replaceState(null, '', `#/examine/${b}`);
          document.title = `${byId.get(b)?.name ?? b} · Examine · Lumerian Astronomy`;
        },
      });
    } else if (examine.el.hidden) { examine.el.hidden = false; examine.entrance(); }
    if (!location.hash.startsWith('#/examine')) return;   // left again while it was loading
    sky.sleep(true);
    examine.show(id && EXAMINE_IDS.includes(id) ? id : examine.current ?? 'earth');
    examine.el.focus({ preventScroll: true });
  }

  let firstRoute = true;
  function route() {
    const [, sec = '', id] = location.hash.replace(/^#/, '').split('/');
    const tab = sec === 'body' || sec === '' || sec === 'tour' || sec === 'fly' ? 'sky' : sec;
    if (tab !== 'examine' && examine && !examine.el.hidden) { examine.el.hidden = true; sky.sleep(false); }
    document.querySelectorAll<HTMLElement>('[data-tab]').forEach((a) => a.toggleAttribute('aria-current', a.dataset.tab === tab));
    showTab();
    document.body.dataset.tab = tab;
    if (sec === 'fly') {
      stopTour(); sheet.hidden = true; page.hidden = true;
      const mission = id === 'mission' ? location.hash.split('/')[3] : undefined;
      void fly(mission ? undefined : id, mission);
      document.title = 'Flying the Lumen · Lumerian Astronomy'; firstRoute = false; return;
    }
    if (flight?.active) flight.leave();
    if (tab === 'examine') {
      stopTour(); sheet.hidden = true; page.hidden = true;
      void openExamine(id);
      firstRoute = false; return;
    }
    if (tab === 'sky') {
      page.hidden = true; sky.renderer.domElement.style.visibility = '';
      if (sec === 'body' && byId.get(id)) {
        const b = byId.get(id)!;
        sheetIn.innerHTML = b.kind === 'craft' ? craftPage(b, new Date(sky.time)) : bodyPage(b, new Date(sky.time)); sheet.hidden = false; sheetIn.scrollTop = 0;
        $('[data-act="examine"]').hidden = !EXAMINE_IDS.includes(id);
        sky.selected = id; if (!skipGo) sky.goTo(id, firstRoute);
        skipGo = false;
        document.title = `${b.name} · Lumerian Astronomy`;
      } else {
        sheet.hidden = true;
        if (!document.body.classList.contains('touring')) sky.selected = undefined;   // a tour keeps its craft picked out
        if (firstRoute) sky.goTo('sun', true);
        document.title = 'Lumerian Astronomy · The Solar System, Measured';
        // a shared tour link: #/tour/<id>/<step>
        if (sec === 'tour' && TOURS.some((t) => t.id === id)) {
          const step = (Number(location.hash.split('/')[3]) || 1) - 1;
          if (tour?.t.id !== id) startTour(id, step); else if (tour.k !== step) showStep(step);
        }
        if (tour) document.title = `${tour.t.title} · Lumerian Astronomy`;
      }
    } else {
      sheet.hidden = true;
      const pages: Record<string, [() => string, (r: HTMLElement) => void]> = {
        bodies: [bodiesPage, wireTable], compare: [comparePage, wireCompare], discovery: [discoveryPage, wireDiscovery], missions: [missionsPage, wireMissions], flights: [flightsPage, wireFlights],
      };
      const p = pages[tab] ?? pages.bodies;
      page.innerHTML = p[0](); page.hidden = false; page.scrollTop = 0; p[1](page);
      page.focus({ preventScroll: true });
      document.title = `${tab[0].toUpperCase() + tab.slice(1)} · Lumerian Astronomy`;
    }
    firstRoute = false;
  }
  addEventListener('hashchange', route);
  route();
  if (!location.hash || location.hash === '#/') {
    // open on the whole system seen at an angle
    sky.camera.position.set(0, 2.2e9, 6.2e9).setLength(7.5e9);
  }
  void fmtNum;
}
start();
