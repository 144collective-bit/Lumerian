// Lumerian Astronomy: the solar system as measured. Wires the 3D view, the sheet that shows a body's page,
// the section pages and the address (#/body/saturn, #/compare, …) together.
import '@fontsource/inter/latin-500.css';
import '@fontsource/inter/latin-600.css';
import '@fontsource/cinzel/latin-500.css';
import './astro.css';
import { applyStyle, onStyleChange } from '../library/style';
import { load, loadCraft, DATA, CRAFT, byId, esc, fmtKm, fmtNum, lightTime, val } from './data';
import { TDB_UT } from './orbits';
import { Sky, GROUPS } from './sky';
import { bodyPage, craftPage, bodiesPage, wireTable, comparePage, wireCompare, discoveryPage, wireDiscovery, missionsPage, wireMissions } from './pages';

applyStyle();
onStyleChange(() => {});

const $ = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!;

async function start() {
  try { await load(); await loadCraft(); }
  catch { document.body.insertAdjacentHTML('beforeend', '<p class="fail">The astronomy data could not be loaded.</p>'); return; }

  const sky = new Sky($('#sky'), { onSelect: (id) => { location.hash = `#/body/${id}`; }, onFrame: (s) => readout(s) });
  (window as unknown as { sky: Sky }).sky = sky;   // for the console
  sky.addCraft(CRAFT);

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

  const lb = $('[data-act="layers"]');
  lb.addEventListener('click', () => { const on = document.body.classList.toggle('layers-open'); lb.setAttribute('aria-expanded', String(on)); });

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
    if (txt === lastTxt) return; lastTxt = txt;
    dateEl.textContent = ds; timeEl.textContent = ts;
    viewEl.innerHTML = `Centred on <b>${esc(f.name)}</b>, seen from ${fmtKm(km)} away <span class="dim">· light takes ${lightTime(km)}</span>`;
    barI.style.width = `${len / kmPerPx}px`; barS.textContent = fmtKm(len);
  }

  // ---- routing
  const sheet = $('.sheet'), sheetIn = $('.sheet-in'), page = $<HTMLElement>('main.page');
  $('[data-act="close"]').addEventListener('click', () => { location.hash = '#/'; });
  $('[data-act="center"]').addEventListener('click', () => { const id = location.hash.split('/')[2]; if (id) sky.goTo(id); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && !sheet.hidden) location.hash = '#/'; });
  sheetIn.addEventListener('click', (e) => {
    // watch a close pass: start a little before closest approach, at a pace that crosses it in about 20 seconds
    const w = (e.target as HTMLElement).closest<HTMLElement>('[data-watch]');
    if (w) {
      const [craft, body, ca, d] = w.dataset.watch!.split('|'), c = byId.get(craft)!.craft!, f = c.flybys.find((x) => x.body === body)!;
      const k = f.track.jd.findIndex((j) => j >= +ca), i = Math.max(0, k) * 3;
      const speed = Math.hypot(f.track.v[i], f.track.v[i + 1], f.track.v[i + 2]) / 86400;   // km/s
      const span = (8 * +d) / Math.max(speed, 0.1);                                        // seconds to cross 8 × the distance
      sky.setTime((+ca - 2440587.5) * 864e5 - TDB_UT * 1000 - (span / 2) * 1000);
      let opt = rateSel.querySelector<HTMLOptionElement>('option[data-pass]');
      if (!opt) { opt = document.createElement('option'); opt.dataset.pass = ''; opt.textContent = 'Flyby pace'; rateSel.append(opt); }
      opt.value = String(Math.max(1, span / 20)); rateSel.value = opt.value; dir = 1; setRate();
      if (sky.paused) pause.click();
      sky.goTo(body, false, Math.max(+d * 5, (val(byId.get(body), 'r') ?? 0) * 6));
      // the page's distances are for the time shown: redraw it for the new time, keeping its place
      const top = sheetIn.scrollTop; sheetIn.innerHTML = craftPage(byId.get(craft)!, new Date(sky.time)); sheetIn.scrollTop = top;
      return;
    }
    const tr = (e.target as HTMLElement).closest<HTMLElement>('tr[data-go]');
    if (tr && !(e.target as HTMLElement).closest('a')) location.hash = `#/body/${tr.dataset.go}`;
  });
  let firstRoute = true;
  function route() {
    const [, sec = '', id] = location.hash.replace(/^#/, '').split('/');
    const tab = sec === 'body' || sec === '' ? 'sky' : sec;
    document.querySelectorAll<HTMLElement>('[data-tab]').forEach((a) => a.toggleAttribute('aria-current', a.dataset.tab === tab));
    document.body.dataset.tab = tab;
    if (tab === 'sky') {
      page.hidden = true; sky.renderer.domElement.style.visibility = '';
      if (sec === 'body' && byId.get(id)) {
        const b = byId.get(id)!;
        sheetIn.innerHTML = b.kind === 'craft' ? craftPage(b, new Date(sky.time)) : bodyPage(b, new Date(sky.time)); sheet.hidden = false; sheetIn.scrollTop = 0;
        sky.selected = id; sky.goTo(id, firstRoute);
        document.title = `${b.name} · Lumerian Astronomy`;
      } else {
        sheet.hidden = true; sky.selected = undefined;
        if (firstRoute) sky.goTo('sun', true);
        document.title = 'Lumerian Astronomy · The Solar System, Measured';
      }
    } else {
      sheet.hidden = true;
      const pages: Record<string, [() => string, (r: HTMLElement) => void]> = {
        bodies: [bodiesPage, wireTable], compare: [comparePage, wireCompare], discovery: [discoveryPage, wireDiscovery], missions: [missionsPage, wireMissions],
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
