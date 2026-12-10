// The written pages: one per body (its measured values, each with the source it came from), the sortable table
// of every body, and the Discovery and Missions pages.
import { type Body, type Fact, type Kind, DATA, byId, childrenOf, val, isEst, measured, esc, fmtNum, fmtFact, fmtDays, fmtKm, lightTime, KIND_NAME, KIND_PLURAL, AU, CRAFT } from './data';
import { helioPos, jdOf, dist, trackPos, altitude, TDB_UT } from './orbits';
import { lineup, scatter, popBars, moonDecades, missionCounts } from './charts';

/** Footnotes: each source gets a number the first time a value from it is shown. */
class Notes {
  list: string[] = [];
  ref(f: Fact): string {
    const src = f[2]; let n = this.list.indexOf(src);
    if (n < 0) { this.list.push(src); n = this.list.length - 1; }
    const tip = f[3] ? ` title="${esc(f[3])}"` : '';
    return `<sup class="fn"><a href="#src-${n + 1}"${tip}>${n + 1}</a></sup>`;
  }
  src(src: string) { return this.ref([0, null, src, null]); }
  html() {
    return `<ol class="sources">${this.list.map((s, i) => {
      const so = DATA.sources[s] ?? { title: s, url: null, retrieved: '' };
      const t = so.url ? `<a href="${esc(so.url)}" target="_blank" rel="noopener">${esc(so.title)}</a>` : esc(so.title);
      return `<li id="src-${i + 1}">${t}${so.retrieved ? ` <span class="dim">· retrieved ${esc(so.retrieved)}</span>` : ''}</li>`;
    }).join('')}</ol>`;
  }
}

type Row = [key: string, label: string, fmt?: (v: number, f: Fact) => string];
const hoursOrDays = (h: number) => {
  const a = Math.abs(h), dir = h < 0 ? ' <span class="dim">(retrograde)</span>' : '';
  return (a < 48 ? `${fmtNum(a, 6)} hours` : `${fmtNum(a / 24, 6)} days`) + dir;
};
const PHYSICAL: Row[] = [
  ['r', 'Mean radius'], ['req', 'Equatorial radius'], ['mass', 'Mass'], ['mass_lt', 'Mass (upper limit)'], ['gm', 'GM (gravitational parameter)'],
  ['rho', 'Bulk density'], ['g', 'Surface gravity'], ['vesc', 'Escape velocity'],
  ['rot', 'Sidereal rotation period', (v) => hoursOrDays(v)], ['day', 'Length of day (solar)', (v) => hoursOrDays(v)],
  ['obl', 'Axial tilt (obliquity)'], ['alb', 'Geometric albedo'], ['v10', 'Visual magnitude V(1,0)'], ['H', 'Absolute magnitude H'],
  ['absmag', 'Absolute magnitude'], ['temp', 'Mean temperature'], ['teff', 'Effective (surface) temperature'], ['tcore', 'Core temperature'],
  ['pres', 'Surface pressure'], ['lum', 'Luminosity'], ['spectral', 'Spectral type'], ['magfield', 'Global magnetic field'], ['rings', 'Ring system'],
  ['moons', 'Known moons'],
];
const ORBITAL: Row[] = [
  ['a_au', 'Semi-major axis'], ['a_km', 'Semi-major axis (from its planet)'], ['q_au', 'Perihelion'], ['Q_au', 'Aphelion'],
  ['e', 'Eccentricity'], ['i', 'Inclination'], ['P', 'Orbital period', (v) => fmtDays(v)], ['vorb', 'Mean orbital speed'],
  ['vstar', 'Speed relative to nearby stars'],
];

function table(b: Body, rows: Row[], notes: Notes): string {
  const out: string[] = [];
  for (const [k, label, fmt] of rows) {
    const f = b.f[k]; if (!f) continue;
    let v = fmt && typeof f[0] === 'number' ? fmt(f[0], f) : fmtFact(k, f, DATA.units);
    if (fmt && f[1]) v += ` <span class="pm">± ${fmtNum(f[1], 2)}</span>`;
    if (k === 'i' && b.kind === 'moon' && typeof f[0] === 'number' && f[0] > 90) v += ' <span class="dim">(retrograde)</span>';
    if (/^[aqQ]_au$/.test(k) && typeof f[0] === 'number') v += ` <span class="dim">· ${fmtNum((f[0] * AU) / 1e6, 4)} million km</span>`;
    if (k === 'a_km' && typeof f[0] === 'number') {
      const pr = val(byId.get(b.parent!), 'r'); if (pr) v += ` <span class="dim">· ${fmtNum(f[0] / pr, 3)} planet radii</span>`;
    }
    if (k === 'moons' && b.id === 'saturn') v += ' <span class="dim">(more are announced each year)</span>';
    out.push(`<tr><th>${label}</th><td>${v}${notes.ref(f)}</td></tr>`);
  }
  if (b.txt) for (const [k, t] of Object.entries(b.txt)) {
    const label = { extent: 'Dimensions (three axes)', specB: 'Spectral type (Bus)', specT: 'Spectral type (Tholen)' }[k] ?? k;
    if (rows === PHYSICAL) out.push(`<tr><th>${label}</th><td>${esc(t[0])}${notes.ref([0, null, t[1], t[2]])}</td></tr>`);
  }
  return out.length ? `<table class="facts">${out.join('')}</table>` : '';
}

const EARTH = () => byId.get('earth')!;
function glance(b: Body, when: Date): string {
  const items: string[] = [];
  const r = val(b, 'r'), m = val(b, 'mass'), g = val(b, 'g');
  const rel = (x: number, y: number) => (x / y >= 0.01 ? `${fmtNum(x / y, 3)}×` : x / y >= 1e-5 ? `1/${fmtNum(y / x, 3)}` : `${fmtNum(x / y, 2)}×`);
  if (r && b.id !== 'earth') items.push(`<div><b>${isEst(b, 'r') ? '≈ ' : ''}${rel(r, val(EARTH(), 'r')!)}</b><span>Earth's width${isEst(b, 'r') ? ' (estimate)' : ''}</span></div>`);
  if (m && b.id !== 'earth') items.push(`<div><b>${rel(m, val(EARTH(), 'mass')!)}</b><span>Earth's mass</span></div>`);
  if (g && b.id !== 'earth' && b.kind !== 'star') items.push(`<div><b>${fmtNum(g / 9.80665, 3)} g</b><span>surface gravity</span></div>`);
  if (b.id !== 'sun' && (b.orb || b.parent === 'sun' || b.kind === 'planet')) {
    const jd = jdOf(when), look = (id: string) => byId.get(id);
    const p = helioPos(b, jd, look), e = helioPos(EARTH(), jd, look);
    const ds = Math.hypot(...p), de = dist(p, e);
    items.push(`<div><b>${fmtKm(ds)}</b><span>from the Sun ${nowOr(when)} · light ${lightTime(ds)}</span></div>`);
    if (b.id !== 'earth') items.push(`<div><b>${fmtKm(de)}</b><span>from Earth ${nowOr(when)} · light ${lightTime(de)}</span></div>`);
    // sunlight falls off with the square of distance; the 3D view lights every body fully so its surface shows
    const k = (AU / ds) ** 2;
    if (b.id !== 'earth' && ds > 1.6 * AU) items.push(`<div><b>1/${fmtNum(1 / k, 3)}</b><span>of Earth's sunlight; the 3D view shows it as if fully lit</span></div>`);
    else if (b.id !== 'earth' && ds < 0.8 * AU) items.push(`<div><b>${fmtNum(k, 3)}×</b><span>Earth's sunlight</span></div>`);
  }
  return items.length ? `<div class="glance">${items.join('')}</div>` : '';
}

export function bodyPage(b: Body, when: Date): string {
  const notes = new Notes();
  const parent = b.parent && b.parent !== 'sun' ? byId.get(b.parent) : undefined;
  const sub = [KIND_NAME[b.kind] + (parent ? ` of <a href="#/body/${parent.id}">${esc(parent.name)}</a>` : ''), b.cls && b.kind !== 'moon' ? esc(b.cls) : '',
    b.numeral ? esc(b.numeral) : '', b.alt ? esc(b.alt) : '', b.des && b.des !== b.name ? esc(b.des) : '', b.neo ? 'Near-Earth object' : '', b.pha ? 'Potentially hazardous' : '']
    .filter(Boolean).join(' · ');
  const phys = table(b, PHYSICAL, notes), orb = table(b, ORBITAL, notes);
  const sections: string[] = [];
  sections.push(glance(b, when));
  if (phys) sections.push(`<section><h3>Physical</h3>${phys}</section>`);
  else sections.push(`<section><h3>Physical</h3><p class="dim">No size or mass has been measured for this body in the JPL tables. Most of the smaller moons are known only as points of light: their sizes are estimated from brightness, not measured.</p></section>`);
  const mf = b.orb?.mean?.frame ?? (b.kind === 'moon' ? b.orb?.frame : undefined);
  const orbNote = b.orb?.frame === 'helio' ? ' <small>JPL orbit solution, ecliptic J2000</small>'
    : mf ? ` <small>mean elements, ${mf === 'laplace' ? 'local Laplace plane' : mf === 'equ' || mf === 'equatorial' ? "planet's equator" : 'ecliptic'}</small>` : '';
  const orbFoot = b.orb?.src === 'horizons-sb' ? `Elements from ${esc(b.orb.sbdb?.ref ?? 'the SBDB')}, epoch JD ${b.orb.sbdb?.epoch}. The 3D view places ${esc(b.name)} from its osculating orbit on JD ${b.orb.epoch} from JPL Horizons${notes.src('horizons-sb')}, as a two-body orbit: most exact near that date.`
    : b.orb?.frame === 'helio' ? `${esc(b.orb.ref ?? '')}, epoch JD ${b.orb.epoch}`
    : b.orb?.src === 'horizons' ? `Mean elements from JPL's ${esc(b.orb.mean?.ref ?? '')} ephemeris. The 3D view places ${esc(b.name)} from its osculating orbit about ${esc(byId.get(b.parent!)?.name ?? '')} on JD ${b.orb.epoch} from JPL Horizons${notes.src('horizons')}, so it is most exact near that date.`
    : b.orb?.ref ? esc(b.orb.ref) : '';
  if (orb) sections.push(`<section><h3>Orbit${orbNote}</h3>${orb}${orbFoot ? `<p class="dim small">${orbFoot}</p>` : ''}</section>`);
  if (b.atm) sections.push(`<section><h3>${b.kind === 'star' ? 'Composition of the photosphere' : 'Atmosphere'}</h3><pre class="atm">${esc(b.atm.text)}</pre><p class="dim small">As given in the fact sheet${notes.src(b.atm.src)}</p></section>`);
  const kids = (childrenOf.get(b.id) ?? []).filter((k) => k.kind === 'moon').sort((x, y) => (x.orb?.a ?? 0) - (y.orb?.a ?? 0));
  if (kids.length) {
    sections.push(`<section><h3>Moons <small>${kids.length} with known orbits, nearest first</small></h3><div class="scroll"><table class="list"><thead><tr><th>Name</th><th>Radius</th><th>Distance</th><th>Period</th><th>Orbit</th><th>Found</th></tr></thead><tbody>${kids.map((k) => {
      const r = val(k, 'r'), i = k.orb?.i ?? 0;
      return `<tr data-go="${k.id}"><td><a href="#/body/${k.id}">${esc(k.name)}</a></td><td>${r ? fmtNum(r, 3) + ' km' : '<span class="dim">—</span>'}</td><td>${k.orb?.a ? fmtNum(k.orb.a, 3) + ' km' : ''}</td><td>${k.orb?.P ? fmtDays(k.orb.P) : ''}</td><td>${i > 90 ? 'retrograde' : 'prograde'}</td><td>${k.disc?.year ?? ''}</td></tr>`;
    }).join('')}</tbody></table></div><p class="dim small">Orbits from JPL's mean elements${notes.src('jpl-sat-elem')}; sizes from JPL's physical parameters${notes.src('jpl-sat-phys')}, or from published spacecraft and telescope measurements (see each moon), where they have been measured.</p></section>`);
  }
  if (b.disc) {
    const d = b.disc;
    const line = [d.date ? fmtDate(d.date) : d.year, d.by ? `by ${esc(d.by)}` : '', d.where ? `at ${esc(d.where)}` : ''].filter(Boolean).join(' ');
    sections.push(`<section><h3>Discovery</h3>${line ? `<p>${line}${notes.ref([0, null, d.src, d.ref ?? null])}</p>` : ''}${d.text && !line ? `<p>${esc(d.text)}${notes.ref([0, null, d.src, null])}</p>` : d.text && d.src === 'curated' ? `<p>${esc(d.text)}</p>` : ''}${d.cite ? `<p class="dim small">${esc(d.cite)}</p>` : ''}</section>`);
  }
  if (b.arc?.first) sections.push(`<section><h3>Observed</h3><p>${b.arc.nobs ? `${fmtNum(b.arc.nobs, 6)} observations` : 'Observed'} from ${esc(b.arc.first)} to ${esc(b.arc.last)}, used in JPL's orbit solution.</p></section>`);
  const ms = DATA.missions.flatMap((m) => m.targets.filter((t) => t.body === b.id).map((t) => ({ m, t }))).sort((x, y) => x.t.year - y.t.year);
  if (ms.length) sections.push(`<section><h3>Visited by spacecraft</h3><ul class="missions">${ms.map(({ m, t }) => `<li><span class="yr">${t.year}${t.planned ? '<i>planned</i>' : ''}</span><span><b>${craftFor(m.name) ? `<a href="#/body/${craftFor(m.name)!.id}">${esc(m.name)}</a>` : esc(m.name)}</b> <span class="dim">${esc(m.agency)} · ${esc(t.type)}${m.crewed ? ' · crewed' : ''}</span>${t.note ? `<br>${esc(t.note)}` : ''}</span></li>`).join('')}</ul><p class="dim small">Compiled from mission records${notes.src('curated')}</p></section>`);
  else if (b.kind !== 'star' && b.id !== 'earth') sections.push(`<section><h3>Visited by spacecraft</h3><p class="dim">No spacecraft has visited ${esc(b.name)}. What is known comes from telescopes${b.kind === 'moon' ? ' and passing spacecraft' : ''}.</p></section>`);
  sections.push(`<section><h3>Sources</h3>${notes.html()}<p class="dim small">Hover a footnote to see the reference the source gives for that value. Values marked derived are worked out here from the other values.</p></section>`);
  return `<header class="b-head"><p class="kicker">${sub}</p><h2>${esc(b.name)}</h2></header>${sections.join('')}`;
}

// ---------------------------------------------------------------- a spacecraft
/** The spacecraft that flew a mission, where its path is in the data. */
export const craftFor = (mission: string) => CRAFT.find((c) => c.craft!.mission === mission);
/** "now" when the clock shows the present, otherwise the date it shows. */
const nowOr = (when: Date) => (Math.abs(when.getTime() - Date.now()) < 864e5 ? 'now' : `on ${fmtDate(when.toISOString().slice(0, 10))}`);
const jdDate = (jd: number) => new Date((jd - 2440587.5) * 864e5).toISOString().slice(0, 10);

export function craftPage(b: Body, when: Date): string {
  const c = b.craft!, t = c.track, notes = new Notes(), jd = jdOf(when), look = (id: string) => byId.get(id);
  const before = jd < t.jd[0], after = jd > t.to;
  const items: string[] = [];
  if (before) items.push(`<div><b>Not yet launched</b><span>launch ${fmtDate(c.launch)}</span></div>`);
  else if (after) items.push(`<div><b>Path ends</b><span>${c.end ? fmtDate(c.end) : `Horizons holds it to ${fmtDate(jdDate(t.to))}`}</span></div>`);
  else {
    const p = helioPos(b, jd, look), e = helioPos(EARTH(), jd, look);
    const a = trackPos(t, jd - 0.01), z = trackPos(t, jd + 0.01);
    const speed = dist(a, z) / 0.02 / 86400;
    const ds = Math.hypot(...p), de = dist(p, e);
    items.push(`<div><b>${fmtKm(ds)}</b><span>from the Sun ${nowOr(when)} · light ${lightTime(ds)}</span></div>`);
    items.push(`<div><b>${fmtKm(de)}</b><span>from Earth ${nowOr(when)} · light ${lightTime(de)}</span></div>`);
    items.push(`<div><b>${fmtNum(speed, 3)} km/s</b><span>speed around the Sun</span></div>`);
    // the nearest planet, dwarf planet or large moon
    let near: Body | undefined, nd = Infinity;
    for (const o of DATA.bodies) {
      if (!(o.kind === 'planet' || o.kind === 'dwarf' || (o.kind === 'moon' && (val(o, 'r') ?? 0) > 200) || o.kind === 'star')) continue;
      const d = dist(helioPos(o, jd, look), p); if (d < nd) { nd = d; near = o; }
    }
    if (near) items.push(`<div><b>${fmtKm(nd)}</b><span>from <a href="#/body/${near.id}">${esc(near.name)}</a>, the nearest large body</span></div>`);
  }
  const m = DATA.missions.find((x) => x.name === c.mission);
  const sections = [`<div class="glance">${items.join('')}</div>`, `<section><p>${esc(c.note)}</p></section>`];
  if (m) sections.push(`<section><h3>Mission</h3><ul class="missions">${m.targets.slice().sort((x, y) => x.year - y.year).map((tg) => {
    const tb = byId.get(tg.body);
    return `<li><span class="yr">${tg.year}${tg.planned ? '<i>planned</i>' : ''}</span><span><a href="#/body/${tg.body}">${esc(tb?.name ?? tg.body)}</a> <span class="dim">${esc(tg.type)}</span>${tg.note ? `<br>${esc(tg.note)}` : ''}</span></li>`;
  }).join('')}</ul><p class="dim small">Compiled from mission records${notes.src('curated')}</p></section>`);
  if (c.flybys.length) sections.push(`<section><h3>Close passes <small>closest approach, from JPL Horizons</small></h3><ul class="missions">${c.flybys.map((f) => {
    const tb = byId.get(f.body), r = val(tb, 'r'), when = new Date((f.ca - 2440587.5) * 864e5 - TDB_UT * 1000);
    const at = `${when.getUTCDate()} ${MONTHS[when.getUTCMonth()]} ${when.getUTCFullYear()}, ${when.toISOString().slice(11, 16)} UTC`;
    const h = tb ? altitude(tb, trackPos(f.track, f.ca)) : NaN;
    const alt = r && h > 0 ? ` · ${fmtKm(h)} above the ${tb!.f.req && tb!.kind === 'planet' && (val(tb, 'r') ?? 0) > 20000 ? 'cloud tops' : 'surface'}` : '';
    return `<li><span class="yr">${when.getUTCFullYear()}</span><span><a href="#/body/${f.body}">${esc(tb?.name ?? f.body)}</a> <span class="dim">${at}</span><br>${fmtKm(f.dist)} from the centre${alt} <button class="btn small" data-watch="${b.id}|${f.body}|${f.ca}|${f.dist}">Watch</button></span></li>`;
  }).join('')}</ul><p class="dim small">Near each pass the path is drawn relative to the body, from positions every 10 seconds around closest approach${notes.src('horizons-craft')}, so it lines up with the body as drawn.</p></section>`);
  const future = t.to > jdOf(new Date()) ? ' Positions after today are the path planned for it.' : '';
  sections.push(`<section><h3>Path</h3><table class="facts">
    <tr><th>Launched</th><td>${fmtDate(c.launch)}</td></tr>
    ${c.end ? `<tr><th>Mission ended</th><td>${fmtDate(c.end)}</td></tr>` : ''}
    <tr><th>Horizons positions</th><td>${fmtDate(jdDate(t.from))} to ${fmtDate(jdDate(t.to))}${notes.ref([0, null, 'horizons-craft', `${c.hname}`])}</td></tr>
    <tr><th>Horizons ID</th><td>${esc(c.horizons)}</td></tr></table>
    <p class="dim small">Positions around the Sun were taken once a day from JPL Horizons and kept wherever they are needed: the 3D view follows the curve through them, within 2,000 km of every daily position (or 1 part in 50,000 of the distance from the Sun, if larger). Fast passes of a few hours fall between daily positions, so the closest approaches of a flyby are smoothed.${future}</p></section>`);
  sections.push(`<section><h3>Sources</h3>${notes.html()}</section>`);
  return `<header class="b-head"><p class="kicker">Spacecraft · ${esc(c.agency)}</p><h2>${esc(b.name)}</h2></header>${sections.join('')}`;
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const fmtDate = (s: string) => { const [y, m, d] = s.split('-').map(Number); return `${d} ${MONTHS[m - 1]} ${y}`; };

// ---------------------------------------------------------------- the table of every body
const COLS: { k: string; label: string; get: (b: Body) => number | string | undefined; fmt?: (v: number, b: Body) => string }[] = [
  { k: 'name', label: 'Name', get: (b) => b.name },
  { k: 'kind', label: 'Type', get: (b) => KIND_NAME[b.kind] },
  { k: 'parent', label: 'Orbits', get: (b) => byId.get(b.parent ?? '')?.name ?? '' },
  { k: 'r', label: 'Radius (km)', get: (b) => val(b, 'r'), fmt: (v, b) => (isEst(b, 'r') ? `≈ ${fmtNum(v, 2)}` : fmtNum(v, 4)) },
  { k: 'mass', label: 'Mass (kg)', get: (b) => val(b, 'mass'), fmt: (v) => fmtNum(v, 3) },
  { k: 'rho', label: 'Density (g/cm³)', get: (b) => val(b, 'rho'), fmt: (v) => fmtNum(v, 3) },
  { k: 'a', label: 'Distance (a)', get: (b) => val(b, 'a_au') ?? (val(b, 'a_km') !== undefined ? val(b, 'a_km')! / AU : undefined), fmt: (v) => (v < 0.05 ? fmtNum(v * AU, 3) + ' km' : fmtNum(v, 4) + ' au') },
  { k: 'P', label: 'Period', get: (b) => val(b, 'P'), fmt: (v) => fmtDays(v) },
  { k: 'e', label: 'Ecc.', get: (b) => val(b, 'e'), fmt: (v) => fmtNum(v, 3) },
  { k: 'i', label: 'Incl. (°)', get: (b) => val(b, 'i'), fmt: (v) => fmtNum(v, 3) },
  { k: 'disc', label: 'Found', get: (b) => b.disc?.year },
];
export const KIND_ORDER: Kind[] = ['star', 'planet', 'dwarf', 'moon', 'asteroid', 'comet', 'centaur', 'tno', 'interstellar'];

export function bodiesPage(): string {
  const counts = KIND_ORDER.map((k) => [k, DATA.bodies.filter((b) => b.kind === k).length] as const);
  return `<div class="page-in">
    <header class="p-head"><p class="kicker">Every body in this collection</p><h2>Bodies</h2>
    <p class="lede">${DATA.bodies.length} bodies with their measured values, from JPL and NASA. Sort by any column; choose a row to open its page.</p></header>
    <div class="filters" role="toolbar" aria-label="Filter the table">
      <input type="search" class="t-search" placeholder="Search by name or designation" aria-label="Search bodies" />
      <div class="chips">${counts.map(([k, n]) => `<button class="chip on" data-kind="${k}" aria-pressed="true">${KIND_PLURAL[k]} <span class="dim">${n}</span></button>`).join('')}</div>
      <button class="btn" data-act="csv">Download CSV</button>
    </div>
    <div class="scroll"><table class="list big"><thead><tr>${COLS.map((c) => `<th data-sort="${c.k}" tabindex="0" role="columnheader" aria-sort="none"${c.fmt || c.k === 'disc' ? ' class="n"' : ''}>${c.label}</th>`).join('')}</tr></thead><tbody></tbody></table></div>
    <p class="dim small">Radius is the mean radius. Distance is the semi-major axis: from the Sun for planets and small bodies, from the planet for moons. A dash means the value has not been measured.</p>
  </div>`;
}

export function wireTable(root: HTMLElement) {
  const tbody = root.querySelector('tbody')!, search = root.querySelector<HTMLInputElement>('.t-search')!;
  let sortK = '', dir = 1;
  const on = new Set(KIND_ORDER);
  const rows = () => {
    const q = search.value.trim().toLowerCase();
    let list = DATA.bodies.filter((b) => on.has(b.kind) && (!q || b.name.toLowerCase().includes(q) || (b.des ?? '').toLowerCase().includes(q) || (b.alt ?? '').toLowerCase().includes(q)));
    if (sortK) {
      const c = COLS.find((x) => x.k === sortK)!;
      list = [...list].sort((a, b) => {
        const x = c.get(a), y = c.get(b);
        if (x === undefined || x === '') return 1; if (y === undefined || y === '') return -1;
        return (typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y))) * dir;
      });
    }
    return list;
  };
  const render = () => {
    const list = rows();
    tbody.innerHTML = list.map((b) => `<tr data-go="${b.id}" tabindex="0">${COLS.map((c) => {
      const v = c.get(b);
      if (c.k === 'name') return `<td><a href="#/body/${b.id}">${esc(v)}</a></td>`;
      return `<td${c.fmt || c.k === 'disc' ? ' class="n"' : ''}>${v === undefined || v === '' ? '<span class="dim">—</span>' : typeof v === 'number' && c.fmt ? c.fmt(v, b) : esc(v)}</td>`;
    }).join('')}</tr>`).join('');
  };
  root.querySelector('thead')!.addEventListener('click', (e) => {
    const th = (e.target as HTMLElement).closest<HTMLElement>('th[data-sort]'); if (!th) return;
    const k = th.dataset.sort!; dir = sortK === k ? -dir : 1; sortK = k;
    root.querySelectorAll('th[data-sort]').forEach((x) => x.setAttribute('aria-sort', 'none'));
    th.setAttribute('aria-sort', dir > 0 ? 'ascending' : 'descending'); render();
  });
  root.querySelector('thead')!.addEventListener('keydown', (e) => { if ((e as KeyboardEvent).key === 'Enter') ((e.target as HTMLElement).click()); });
  root.querySelector('.chips')!.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('[data-kind]'); if (!b) return;
    const k = b.dataset.kind as Kind; on.has(k) ? on.delete(k) : on.add(k);
    b.classList.toggle('on', on.has(k)); b.setAttribute('aria-pressed', String(on.has(k))); render();
  });
  search.addEventListener('input', render);
  tbody.addEventListener('click', (e) => { const tr = (e.target as HTMLElement).closest<HTMLElement>('tr[data-go]'); if (tr && !(e.target as HTMLElement).closest('a')) location.hash = `#/body/${tr.dataset.go}`; });
  tbody.addEventListener('keydown', (e) => { const tr = (e.target as HTMLElement).closest<HTMLElement>('tr[data-go]'); if (tr && (e as KeyboardEvent).key === 'Enter') location.hash = `#/body/${tr.dataset.go}`; });
  root.querySelector('[data-act="csv"]')!.addEventListener('click', () => {
    const keys = ['r', 'req', 'mass', 'gm', 'rho', 'g', 'vesc', 'rot', 'obl', 'alb', 'H', 'temp', 'pres', 'a_au', 'a_km', 'q_au', 'Q_au', 'e', 'i', 'P'];
    const head = ['id', 'name', 'type', 'orbits', 'designation', ...keys.map((k) => `${k}${DATA.units[k] ? ` (${DATA.units[k]})` : ''}`), ...keys.map((k) => `${k} source`), 'discovered', 'discoverer'];
    const q = (s: unknown) => { const t = String(s ?? ''); return /[",\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t; };
    const lines = [head.map(q).join(',')].concat(rows().map((b) => [b.id, b.name, KIND_NAME[b.kind], byId.get(b.parent ?? '')?.name ?? '', b.des ?? b.alt ?? '',
      ...keys.map((k) => (b.f[k] ? b.f[k][0] : '')), ...keys.map((k) => (b.f[k] ? DATA.sources[b.f[k][2]]?.title ?? b.f[k][2] : '')),
      b.disc?.date ?? b.disc?.year ?? '', b.disc?.by ?? ''].map(q).join(',')));
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([lines.join('\n')], { type: 'text/csv' })); a.download = `solar-system-bodies-${DATA.built}.csv`; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });
  render();
}

// ---------------------------------------------------------------- compare
export const LINEUPS: Record<string, { label: string; ids: string[] }> = {
  planets: { label: 'The Sun and the planets', ids: ['sun', 'jupiter', 'saturn', 'uranus', 'neptune', 'earth', 'venus', 'mars', 'mercury'] },
  worlds: { label: 'Planets and the largest moons', ids: ['earth', 'venus', 'mars', 'ganymede', 'titan', 'mercury', 'callisto', 'io', 'moon', 'europa', 'triton'] },
  dwarfs: { label: 'Dwarf planets and the Moon', ids: ['moon', 'eris', 'pluto', 'makemake', 'haumea', 'charon', 'ceres', 'varuna', 'chariklo'] },
  visited: { label: 'Asteroids and comets visited by spacecraft', ids: ['vesta', 'psyche', 'lutetia', 'mathilde', 'ida', 'eros', 'gaspra', 'halley', 'tempel-1', 'toutatis', 'steins', 'annefrank', 'wild-2', 'churyumov-gerasimenko', 'ryugu', 'bennu', 'didymos', 'itokawa'] },
};
export const AXES: Record<string, { label: string; get: (b: Body) => number | undefined }> = {
  r: { label: 'Mean radius (km, measured)', get: (b) => measured(b, 'r') },
  mass: { label: 'Mass (kg)', get: (b) => val(b, 'mass') },
  rho: { label: 'Bulk density (g/cm³)', get: (b) => val(b, 'rho') },
  g: { label: 'Surface gravity (m/s²)', get: (b) => val(b, 'g') },
  a: { label: 'Distance from the Sun (au)', get: (b) => (b.kind === 'moon' ? val(byId.get(b.parent!), 'a_au') : val(b, 'a_au')) },
  P: { label: 'Orbital period (days)', get: (b) => val(b, 'P') },
  e: { label: 'Eccentricity', get: (b) => val(b, 'e') },
  i: { label: 'Inclination (°)', get: (b) => val(b, 'i') },
  alb: { label: 'Geometric albedo', get: (b) => val(b, 'alb') },
  rot: { label: 'Rotation period (hours)', get: (b) => { const v = val(b, 'rot'); return v === undefined ? undefined : Math.abs(v); } },
};

export function comparePage(): string {
  return `<div class="page-in">
    <header class="p-head"><p class="kicker">Side by side, to scale</p><h2>Compare</h2>
    <p class="lede">Sizes drawn to one scale, and any two measured quantities plotted against each other.</p></header>
    <section class="card"><div class="card-head"><h3>Line-up</h3>
      <div class="seg" role="radiogroup" aria-label="Which bodies">${Object.entries(LINEUPS).map(([k, l], i) => `<button role="radio" aria-checked="${i === 0}" data-lineup="${k}">${l.label}</button>`).join('')}</div></div>
      <div class="lineup"></div><p class="dim small">Circles are drawn from each body's mean radius, all at the same scale. Most small bodies are far from round; their dimensions are on their pages.</p></section>
    <section class="card"><div class="card-head"><h3>Plot</h3>
      <label>Across <select data-axis="x">${Object.entries(AXES).map(([k, a]) => `<option value="${k}"${k === 'r' ? ' selected' : ''}>${a.label}</option>`).join('')}</select></label>
      <label>Up <select data-axis="y">${Object.entries(AXES).map(([k, a]) => `<option value="${k}"${k === 'rho' ? ' selected' : ''}>${a.label}</option>`).join('')}</select></label></div>
      <div class="scatter"></div><p class="dim small scatter-note"></p></section>
  </div>`;
}

export function wireCompare(root: HTMLElement) {
  const lu = root.querySelector<HTMLElement>('.lineup')!;
  const drawLineup = (k: string) => { lu.innerHTML = lineup(LINEUPS[k].ids.map((id) => byId.get(id)!).filter((b) => b && measured(b, 'r'))); };
  root.querySelector('.seg')!.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('[data-lineup]'); if (!b) return;
    root.querySelectorAll('[data-lineup]').forEach((x) => x.setAttribute('aria-checked', String(x === b))); drawLineup(b.dataset.lineup!);
  });
  drawLineup('planets');
  const sc = root.querySelector<HTMLElement>('.scatter')!, note = root.querySelector<HTMLElement>('.scatter-note')!;
  const xs = root.querySelector<HTMLSelectElement>('[data-axis="x"]')!, ys = root.querySelector<HTMLSelectElement>('[data-axis="y"]')!;
  const draw = () => { const r = scatter(sc, xs.value, ys.value); note.textContent = r; };
  xs.addEventListener('change', draw); ys.addEventListener('change', draw);
  draw();
}

// ---------------------------------------------------------------- discovery
export function discoveryPage(): string {
  const t = DATA.totals, moons = DATA.bodies.filter((b) => b.kind === 'moon').length;
  const firsts = DATA.bodies.filter((b) => b.kind !== 'moon' && b.disc?.year).sort((a, b) => a.disc!.year! - b.disc!.year!);
  return `<div class="page-in">
    <header class="p-head"><p class="kicker">How much is known, and when it was found</p><h2>Discovery</h2>
    <p class="lede">Counts of known bodies come from a live query of JPL's Small-Body Database, made on ${esc(DATA.built)}.</p></header>
    <div class="heroes">
      <div><b>${fmtNum(t.asteroids, 7)}</b><span>known asteroids</span></div>
      <div><b>${fmtNum(t.comets, 6)}</b><span>known comets</span></div>
      <div><b>${moons}</b><span>moons with known orbits</span></div>
      <div><b>${fmtNum(t['near-Earth objects'], 6)}</b><span>near-Earth objects</span></div>
    </div>
    <section class="card"><div class="card-head"><h3>Known small bodies by orbit</h3></div><div class="pop"></div>
      <p class="dim small">Logarithmic scale: each step along is ten times the last. Classes as JPL defines them; a body is counted once.</p></section>
    <section class="card"><div class="card-head"><h3>Moons found, by decade</h3></div><div class="decades"></div>
      <p class="dim small">Year of discovery from JPL's satellite discovery table. Earth's Moon is left out. Most moons found since 2000 are a few kilometres across, caught by large telescopes on Earth.</p></section>
    <section class="card"><div class="card-head"><h3>Timeline</h3></div>
      <ol class="timeline">${firsts.map((b) => `<li><span class="yr">${b.disc!.year}</span><span><a href="#/body/${b.id}">${esc(b.name)}</a> <span class="dim">${KIND_NAME[b.kind].toLowerCase()}${b.disc!.by ? ` · ${esc(b.disc!.by)}` : ''}${b.disc!.where ? `, ${esc(b.disc!.where)}` : ''}</span></span></li>`).join('')}</ol></section>
  </div>`;
}
export function wireDiscovery(root: HTMLElement) {
  root.querySelector<HTMLElement>('.pop')!.innerHTML = popBars();
  moonDecades(root.querySelector<HTMLElement>('.decades')!);
}

// ---------------------------------------------------------------- missions
export function missionsPage(): string {
  const list = [...DATA.missions].sort((a, b) => a.launch - b.launch);
  const decades = [...new Set(list.map((m) => Math.floor(m.launch / 10) * 10))];
  return `<div class="page-in">
    <header class="p-head"><p class="kicker">Spacecraft sent to other worlds</p><h2>Missions</h2>
    <p class="lede">${list.length} missions that reached, or are on their way to, the bodies here: firsts, every visit to a small body, and the outer-planet flybys. Earth-orbiting observatories are not listed.</p></header>
    <section class="card"><div class="card-head"><h3>Most visited <small>among the missions listed here</small></h3></div><div class="mcount"></div></section>
    ${decades.map((d) => `<section class="card"><div class="card-head"><h3>${d}s</h3></div><ul class="missions">${list.filter((m) => Math.floor(m.launch / 10) * 10 === d).map((m) => `
      <li><span class="yr">${m.launch}</span><span><b>${craftFor(m.name) ? `<a href="#/body/${craftFor(m.name)!.id}">${esc(m.name)}</a>` : esc(m.name)}</b> <span class="dim">${esc(m.agency)}${m.crewed ? ' · crewed' : ''}</span><br>
      ${m.targets.map((t) => `<a class="tchip${t.planned ? ' planned' : ''}" href="#/body/${t.body}">${esc(byId.get(t.body)?.name ?? t.body)} <span class="dim">${esc(t.type)} ${t.year}${t.planned ? ', planned' : ''}</span></a>`).join(' ')}
      ${m.targets.filter((t) => t.note).map((t) => `<br><span class="note">${esc(t.note!)}</span>`).join('')}</span></li>`).join('')}</ul></section>`).join('')}
    <p class="dim small">Compiled by hand from mission records (scripts/astro-curated.json). Years are the year of arrival or encounter. Dates marked planned were the schedule when this was compiled and may since have happened.</p>
  </div>`;
}
export function wireMissions(root: HTMLElement) { root.querySelector<HTMLElement>('.mcount')!.innerHTML = missionCounts(); }
