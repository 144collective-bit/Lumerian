// Natal chart screen: entry form, 2D wheel with transits or a second chart, and lists.
import { hc } from './fmt';
import { ask, toast } from './modal';
import { call } from './rpc';
import { patterns, type TimelineHit } from './compute';
import { BODIES, SIGNS, signOf, formatDegree } from './correspondences';
import { norm360, ASPECT_TYPES, type BodyId } from './ephemeris';
import { aspectKeyHtml, aspectMeaning } from './aspect-key';
import { meeting, ELEMENT_LORE } from './alchemy';
import {
  buildChart, natalAspects, transitAspects, synastryAspects, natalPoints, progressed, loadStore, saveStore, searchPlaces, zonedToUtc, HOUSE_SYSTEMS,
  type Birth, type Chart, type ChartAspect, type Place, type Store, type HouseSystem,
} from './natal';
import { starHits, declinations, parallels, midpoints } from './tools';

interface Hooks { goTo(ms: number): void; overlay(chart: Chart | null): void; close(): void; systemChanged(system: HouseSystem): void; back(): void }

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
const hex = (c: number) => '#' + c.toString(16).padStart(6, '0');
const POINT_NAMES: Record<string, { glyph: string; name: string }> = { asc: { glyph: 'AC', name: 'Ascendant' }, mc: { glyph: 'MC', name: 'Midheaven' } };
const label = (id: string) => POINT_NAMES[id] ?? BODIES[id as BodyId];
const fmtDate = (ms: number) => new Date(ms).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });

/** Nudge crowded glyphs apart so they stay readable; returns display longitudes. */
export function spread(lons: number[], minGap: number): number[] {
  const order = lons.map((lon, i) => ({ lon, i })).sort((a, b) => a.lon - b.lon);
  const out = order.map((o) => o.lon);
  for (let pass = 0; pass < 60; pass++) {
    let moved = false;
    for (let k = 0; k < out.length; k++) {
      const j = (k + 1) % out.length;
      const gap = norm360(out[j] - out[k]);
      if (out.length > 1 && gap < minGap) { const push = (minGap - gap) / 2; out[k] = norm360(out[k] - push); out[j] = norm360(out[j] + push); moved = true; }
    }
    if (!moved) break;
  }
  const result: number[] = [];
  order.forEach((o, k) => { result[o.i] = out[k]; });
  return result;
}

const ROMAN_H = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
/** An aspect line on the wheel: between two natal points, or (cross) from the outer ring to a natal point. */
interface WheelLine { a: ChartAspect; cross: boolean }
const lineKey = (l: WheelLine) => `${l.cross ? 'x' : 'n'}:${l.a.a}:${l.a.b}:${l.a.type.angle}`;
function wheelSvg(chart: Chart, outer: { id: BodyId; lon: number }[], lines: WheelLine[], picked = ''): string {
  const base = chart.asc ?? 0, C = 250;
  const pt = (lon: number, r: number) => {
    const th = ((180 + lon - base) * Math.PI) / 180;
    return [C + r * Math.cos(th), C - r * Math.sin(th)] as const;
  };
  const line = (lon: number, r1: number, r2: number, cls: string) => {
    const [x1, y1] = pt(lon, r1), [x2, y2] = pt(lon, r2);
    return `<line class="${cls}" x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}"/>`;
  };
  const text = (lon: number, r: number, cls: string, s: string) => {
    const [x, y] = pt(lon, r);
    return `<text class="${cls}" x="${x.toFixed(1)}" y="${y.toFixed(1)}">${s}</text>`;
  };
  // an engraved plate: a soft ground, doubled rules, element-tinted signs and a scale graduated to the degree
  const wedge = (a: number, b: number, r1: number, r2: number, cls: string) => {
    const [x1, y1] = pt(a, r2), [x2, y2] = pt(b, r2), [x3, y3] = pt(b, r1), [x4, y4] = pt(a, r1);
    return `<path class="${cls}" d="M${x1.toFixed(1)} ${y1.toFixed(1)}A${r2} ${r2} 0 0 0 ${x2.toFixed(1)} ${y2.toFixed(1)}L${x3.toFixed(1)} ${y3.toFixed(1)}A${r1} ${r1} 0 0 1 ${x4.toFixed(1)} ${y4.toFixed(1)}Z"/>`;
  };
  let g = `<defs><radialGradient id="w-ground" cx="50%" cy="50%" r="50%"><stop offset="0" class="w-g0"/><stop offset="0.72" class="w-g1"/><stop offset="1" class="w-g2"/></radialGradient></defs>
    <circle class="w-plate" cx="250" cy="250" r="246" fill="url(#w-ground)"/><circle class="w-fine" cx="250" cy="250" r="246"/><circle class="w-ring" cx="250" cy="250" r="240"/>
    <circle class="w-ring" cx="250" cy="250" r="216"/><circle class="w-fine" cx="250" cy="250" r="213"/><circle class="w-ring" cx="250" cy="250" r="186"/><circle class="w-inner" cx="250" cy="250" r="100"/><circle class="w-dots" cx="250" cy="250" r="95"/>`;
  SIGNS.forEach((s, i) => { g += wedge(i * 30, i * 30 + 30, 186, 213, `w-wedge el-${s.element}`) + line(i * 30, 186, 216, 'w-div') + text(i * 30 + 15, 200, `w-sign el-${s.element}`, s.glyph); });
  for (let d = 0; d < 360; d++) g += line(d, 186, d % 10 === 0 ? 193 : d % 5 === 0 ? 190.5 : 188, d % 5 === 0 ? 'w-tick' : 'w-tick w-min');
  if (chart.cusps) {
    chart.cusps.forEach((c, i) => {
      g += line(c, 100, 186, 'w-cusp');
      const span = norm360(chart.cusps![(i + 1) % 12] - c);
      g += text(c + span / 2, 113, 'w-house', ROMAN_H[i]);
    });
  }
  if (chart.asc !== null && chart.mc !== null) {
    for (const [lon, name] of [[chart.asc, 'AC'], [chart.asc + 180, 'DC'], [chart.mc, 'MC'], [chart.mc + 180, 'IC']] as const) {
      const [dx, dy] = pt(lon, 243);
      g += line(lon, 100, 240, 'w-angle') + `<rect class="w-pin" x="${(dx - 3).toFixed(1)}" y="${(dy - 3).toFixed(1)}" width="6" height="6" transform="rotate(45 ${dx.toFixed(1)} ${dy.toFixed(1)})"/>` + text(lon, 257, 'w-axis', name);
    }
  }
  let hits = '';
  lines.forEach((l, k) => {
    const a = l.a, on = lineKey(l) === picked;
    // a cross line runs from the outer planet's mark on the zodiac band to the natal point inside
    const [x1, y1] = pt(a.aLon, l.cross ? 186 : 100), [x2, y2] = pt(a.bLon, 100), xy = `x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}"`;
    g += `<line class="w-asp${l.cross ? ' w-cross' : ''}${on ? ' on' : ''}" data-k="${k}" ${xy} stroke="${hex(a.type.color)}" stroke-opacity="${(0.25 + 0.6 * (1 - a.orb / a.type.orb)).toFixed(2)}" stroke-width="1"${l.cross ? ' stroke-dasharray="4 3"' : ''}/>`;
    // a wide, invisible line over each one, drawn last, so a tap anywhere near it explains it
    hits += `<line class="w-hit" data-act="asp" data-k="${k}" ${xy}><title>${label(a.a).name} ${a.type.name.toLowerCase()} ${label(a.b).name}</title></line>`;
  });
  const natalShown = spread(chart.placements.map((p) => p.lon), 8.5);
  chart.placements.forEach((p, i) => {
    g += line(p.lon, 180, 186, 'w-mark') + text(natalShown[i], 160, 'w-natal', BODIES[p.id].glyph) + (p.retro ? text(natalShown[i], 140, 'w-rx', '℞') : '');
  });
  const outerShown = spread(outer.map((t) => t.lon), 7);
  outer.forEach((t, i) => { g += line(t.lon, 216, 220, 'w-tmark') + text(outerShown[i], 229, 'w-transit', BODIES[t.id].glyph); });
  return `<svg class="wheel${picked ? ' asp-picked' : ''}" viewBox="-22 -22 544 544" role="img" aria-label="Natal chart wheel">${g}${hits}</svg>`;
}

/** Save the wheel as a PNG, with the page styles baked in. */
async function exportWheel(svg: SVGSVGElement, name: string) {
  const clone = svg.cloneNode(true) as SVGSVGElement;
  const src = [...svg.querySelectorAll<SVGElement>('*')], dst = [...clone.querySelectorAll<SVGElement>('*')];
  const props = ['stroke', 'stroke-opacity', 'stroke-width', 'stroke-dasharray', 'stroke-linecap', 'fill', 'fill-opacity', 'stop-color', 'stop-opacity', 'font-style', 'font-size', 'font-family', 'font-weight', 'text-anchor', 'dominant-baseline', 'letter-spacing'];
  src.forEach((el, i) => { const cs = getComputedStyle(el); dst[i].setAttribute('style', props.map((p) => `${p}:${cs.getPropertyValue(p)}`).join(';')); });
  const bg = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
  bg.setAttribute('x', '-22'); bg.setAttribute('y', '-22'); bg.setAttribute('width', '544'); bg.setAttribute('height', '544');
  bg.setAttribute('fill', getComputedStyle(document.body).backgroundColor);
  clone.insertBefore(bg, clone.firstChild);
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg'); clone.setAttribute('width', '1400'); clone.setAttribute('height', '1400');
  const img = new Image();
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(clone));
  await img.decode();
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = 1400;
  canvas.getContext('2d')!.drawImage(img, 0, 0);
  const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/png'));
  if (!blob) throw new Error('no image');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = `${name.replace(/[^\w-]+/g, '-')}-chart.png`; a.click();
  URL.revokeObjectURL(a.href);
}

export class ChartView {
  private store: Store = loadStore();
  private chart: Chart | null = null;
  private other: Chart | null = null;     // second chart on the outer ring (synastry)
  private outerId = 'sky';
  private editing: Birth | 'new' | null = null;
  private place: Place | null = null;
  private results: Place[] = [];
  private message = '';
  private lastLive = '';
  private timelineKey = '';
  private returnKey = '';
  open = false;
  /** Show the Part of Fortune and Part of Spirit among the placements. */
  showParts = false;
  get system(): HouseSystem { return this.store.system; }
  setSystem(system: HouseSystem) { this.store.system = system; this.persist(); this.rebuild(); if (this.open && !this.editing) this.render(); }

  constructor(private el: HTMLElement, private hooks: Hooks) {
    this.rebuild();
    el.addEventListener('click', (e) => void this.onClick(e));
    el.addEventListener('change', (e) => this.onChange(e));
    el.addEventListener('submit', (e) => { e.preventDefault(); this.save(); });
    el.addEventListener('input', (e) => {
      if ((e.target as HTMLInputElement).name !== 'q') return;
      clearTimeout(this.searchTimer);
      this.searchTimer = window.setTimeout(() => void this.lookUp(true), 400); // results appear as you type
    });
    el.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && (e.target as HTMLInputElement).name === 'q') { e.preventDefault(); clearTimeout(this.searchTimer); void this.lookUp(false); }
    });
  }

  private get active(): Birth | null { return this.store.charts.find((c) => c.id === this.store.active) ?? null; }

  private rebuild() {
    const b = this.active;
    this.chart = b ? buildChart(b, this.store.system) : null;
    const o = this.store.charts.find((c) => c.id === this.outerId && c.id !== b?.id);
    if (!o) this.outerId = 'sky';
    this.other = o ? buildChart(o, this.store.system) : null;
    this.timelineKey = ''; this.returnKey = '';
    this.hooks.overlay(this.chart);
  }

  /** Read the saved charts again, after something outside this sheet (the welcome) has added one. */
  reload() { this.store = loadStore(); this.rebuild(); if (this.open && !this.editing) this.render(); }

  /** Open the sheet on one saved chart, or on the form for a new one. */
  showChart(id: string | 'new') {
    this.store = loadStore();
    if (id === 'new') { this.editing = 'new'; this.place = null; this.results = []; this.message = ''; }
    else if (this.store.charts.some((c) => c.id === id)) { this.store.active = id; this.editing = null; this.persist(); }
    this.rebuild(); if (this.open) this.render();
  }
  /** Make a chart the active one (for transits, alerts and the ring) without opening the sheet. */
  setActive(id: string | null) {
    this.store = loadStore();
    if (!id || !this.store.charts.some((c) => c.id === id)) return;
    this.store.active = id; this.persist(); this.rebuild(); if (this.open && !this.editing) this.render();
  }

  /** Recalculate after a setting that affects positions has changed. */
  recalc() { this.rebuild(); if (this.open && !this.editing) this.render(); }

  toggle(open = !this.open) {
    const was = this.open;
    this.open = open;
    this.el.classList.toggle('open', open);
    document.body.classList.toggle('natal-open', open);
    if (open && !was) { this.store = loadStore(); this.rebuild(); if (!this.store.charts.length) this.editing = 'new'; this.render(); }
  }

  private persist() {
    if (!saveStore(this.store)) this.message = 'This browser is not allowing storage, so charts will not be kept after you leave.';
  }

  // ---------- rendering ----------

  private render() {
    const head = `<header class="grab-zone"><button class="back" data-act="back">‹ Me</button><h2>Natal Chart</h2><button class="close" data-act="close" aria-label="Close">×</button></header>`;
    if (this.editing) { this.el.innerHTML = head + this.formHtml(); return; }
    const c = this.chart!;
    const options = this.store.charts.map((b) => `<option value="${b.id}" ${b.id === this.store.active ? 'selected' : ''}>${esc(b.name)}</option>`).join('');
    const others = this.store.charts.filter((b) => b.id !== this.store.active);
    const when = new Date(c.birth.utc).toLocaleString(undefined, { timeZone: c.birth.tz, day: 'numeric', month: 'long', year: 'numeric', ...(c.birth.time ? { hour: '2-digit', minute: '2-digit', ...hc() } : {}) });
    const pats = patterns(c.placements.filter((p) => !['node', 'lilith', 'chiron'].includes(p.id)).map((p) => ({ id: p.id, lon: p.lon }))).slice(0, 5);
    this.el.innerHTML = head + `
      <div class="chart-bar">
        <select data-act="pick" aria-label="Saved charts">${options}</select>
        <button data-act="new">New</button><button data-act="edit">Edit</button><button data-act="delete">Delete</button>
      </div>
      <p class="born">${esc(when)}${c.birth.time ? '' : ' (time unknown)'} · ${esc(c.birth.place)}</p>
      <div class="seg">
        <label class="outer-pick grow">Houses
          <select data-act="system" aria-label="House system">${HOUSE_SYSTEMS.map((h) => `<option value="${h.id}" ${h.id === this.store.system ? 'selected' : ''}>${h.name}</option>`).join('')}</select>
        </label>
        <button data-act="birthsky" class="link">View the birth sky in 3D</button>
      </div>
      <label class="outer-pick">Outer ring
        <select data-act="outer"><option value="sky">The sky at the orrery’s time (transits)</option>${others.map((b) => `<option value="${b.id}" ${b.id === this.outerId ? 'selected' : ''}>${esc(b.name)} (synastry)</option>`).join('')}</select>
      </label>
      ${c.systemNote ? `<p class="note">${c.systemNote}</p>` : ''}${this.message ? `<p class="note warn">${this.message}</p>` : ''}
      <div data-s="wheel"></div>
      <p class="key"><span class="k-natal">●</span> ${esc(c.birth.name)}, inner · <span class="k-transit">●</span> <span data-s="outer-name"></span>, outer</p>
      <p class="asp-note" data-s="asp-note" aria-live="polite"></p>
      <details class="aspect-key in-chart"><summary>What the line colours mean</summary>${aspectKeyHtml('<li class="ak-note">Solid lines join your own planets; dashed lines come from the outer ring. Brighter lines are closer to exact. Tap a line to read it.</li>')}</details>
      <div class="btn-row centre"><button data-act="png">Save wheel as image</button></div>
      <section><h3>Placements</h3>${this.placementsHtml(c)}</section>
      ${pats.length ? `<section><h3>Chart patterns</h3>${pats.map((p) => `<p class="pattern"><b>${p.name}</b> ${p.bodies.map((b) => BODIES[b as BodyId].glyph).join(' ')}</p>`).join('')}</section>` : ''}
      <section><h3>Balance</h3>${this.balanceHtml(c)}</section>
      ${this.toolsHtml(c)}
      <section data-s="cross"></section>
      <section><h3>Natal aspects</h3>${this.aspectsHtml(natalAspects(c).slice(0, 16), '')}</section>
      <section><h3>Transits ahead <small>next 12 months, slower planets</small></h3><ul class="rows" data-s="timeline"><li class="legend">Calculating…</li></ul></section>
      <section><h3>Solar return</h3><div data-s="return"><p class="note">Calculating…</p></div></section>
      <section><h3>Progressed <small>to the orrery’s date</small></h3><div data-s="progressed"></div></section>`;
    this.lastLive = '';
  }

  private placementsHtml(c: Chart): string {
    const row = (glyph: string, name: string, lon: number, house: string, rx = false) => {
      const s = signOf(lon);
      return `<tr><td class="g">${glyph}</td><td>${name}</td><td><span class="sg el-${s.element}">${s.glyph}</span> ${formatDegree(lon)} ${s.name}${rx ? ' <span class="rx">℞</span>' : ''}</td><td class="h">${house}</td></tr>`;
    };
    let rows = '';
    if (c.asc !== null && c.mc !== null) rows += row('AC', 'Ascendant', c.asc, '1') + row('MC', 'Midheaven', c.mc, c.cusps ? String(this.houseNum(c, c.mc)) : '');
    rows += c.placements.map((p) => row(BODIES[p.id].glyph, BODIES[p.id].name, p.lon, p.house ? String(p.house) : '—', p.retro)).join('');
    if (this.showParts && c.parts && c.cusps) rows += row('⊗', `Part of Fortune <small>${c.parts.day ? 'day' : 'night'} birth</small>`, c.parts.fortune, String(this.houseNum(c, c.parts.fortune))) + row('⊕', 'Part of Spirit', c.parts.spirit, String(this.houseNum(c, c.parts.spirit)));
    return `<table><thead><tr><th></th><th></th><th>Position</th><th class="h">House</th></tr></thead><tbody>${rows}</tbody></table>`;
  }

  /** How the ten planets are spread across the elements and modes. */
  private balanceHtml(c: Chart): string {
    const ten = c.placements.filter((p) => !['chiron', 'node', 'lilith'].includes(p.id));
    const bar = (name: string, cls: string, ids: BodyId[]) => `<div class="bal"><span>${name}</span><div class="meter"><i class="${cls}" style="width:${ids.length * 10}%"></i></div><span class="g">${ids.map((id) => BODIES[id].glyph).join(' ')}</span></div>`;
    const by = <K extends string>(keys: K[], pick: (lon: number) => K) => keys.map((k) => [k, ten.filter((p) => pick(p.lon) === k).map((p) => p.id)] as const);
    return by(['Fire', 'Earth', 'Air', 'Water'], (l) => signOf(l).element).map(([k, ids]) => bar(k, `bg-${k}`, ids)).join('')
      + '<div class="bal-gap"></div>' + by(['Cardinal', 'Fixed', 'Mutable'], (l) => signOf(l).modality).map(([k, ids]) => bar(k, '', ids)).join('');
  }

  /** Fixed stars, parallels and activated midpoints at birth. */
  private toolsHtml(c: Chart): string {
    const date = new Date(c.birth.utc), pts = natalPoints(c);
    const stars = starHits(pts, date, 1.5), par = c.birth.time ? parallels(declinations(date)) : parallels(declinations(date).filter((d) => d.id !== 'moon'));
    const mids = midpoints(pts.filter((p) => p.id !== 'chiron')).filter((m) => m.hits.length).flatMap((m) => m.hits.map((h) => ({ m, h }))).sort((x, y) => x.h.orb - y.h.orb).slice(0, 12);
    const li = (glyphs: string, text: string, orb: string) => `<li><span class="ev-g">${glyphs}</span><span>${text}</span><span class="p">${orb}</span></li>`;
    let html = '';
    if (stars.length) html += `<section><h3>Fixed stars</h3><ul class="asp3">${stars.map((h) => li(`${label(h.id).glyph} ☌ ✶`, `${label(h.id).name} with ${h.star} <small>${h.nature}</small>`, h.orb.toFixed(1) + '°')).join('')}</ul></section>`;
    if (par.length) html += `<section><h3>Parallels</h3><ul class="asp3">${par.map((p) => li(`${BODIES[p.a].glyph} ${p.contra ? '#' : '∥'} ${BODIES[p.b].glyph}`, `${BODIES[p.a].name} ${p.contra ? 'contra-parallel' : 'parallel'} ${BODIES[p.b].name}`, p.orb.toFixed(2) + '°')).join('')}</ul></section>`;
    if (mids.length) html += `<section><h3>Midpoints</h3><ul class="asp3">${mids.map(({ m, h }) => li(`${label(h.id).glyph} = ${label(m.a).glyph}/${label(m.b).glyph}`, `${label(h.id).name} on ${label(m.a).name}/${label(m.b).name}`, h.orb.toFixed(1) + '°')).join('')}</ul></section>`;
    return html;
  }

  private houseNum(c: Chart, lon: number): number {
    for (let i = 0; i < 12; i++) if (norm360(lon - c.cusps![i]) < norm360(c.cusps![(i + 1) % 12] - c.cusps![i])) return i + 1;
    return 1;
  }

  /** `toward` names what the second point belongs to: '' (same chart), 'natal', or another person's name. */
  private aspectsHtml(list: ChartAspect[], toward: string): string {
    if (!list.length) return `<p class="note">No major aspects are in range${toward ? ' at this moment' : ''}.</p>`;
    return `<ul class="asp">${list.map((a) => `<li><span class="g ${toward ? 'k-transit' : ''}">${label(a.a).glyph}</span><span class="ag" style="color:${hex(a.type.color)}">${a.type.glyph}</span><span class="g">${label(a.b).glyph}</span>
      <span>${label(a.a).name} ${a.type.name.toLowerCase()} ${toward ? toward + ' ' : ''}${label(a.b).name}</span><span class="p">${a.orb.toFixed(1)}°</span></li>`).join('')}</ul>`;
  }

  private formHtml(): string {
    const b = this.editing === 'new' ? null : this.editing;
    const place = this.place;
    return `<form class="birth-form" novalidate>
      <p class="note">Charts are kept on this device. Searching for a city sends only the place name to Open-Meteo.</p>
      <label>Name<input name="name" required maxlength="40" value="${b ? esc(b.name) : ''}" placeholder="Whose chart is this?"></label>
      <div class="two">
        <label>Birth date<input name="date" type="date" required min="1900-01-01" max="2100-12-31" value="${b?.date ?? ''}"></label>
        <label>Local time<input name="time" type="time" value="${b?.time ?? ''}"></label>
      </div>
      <label class="check"><input name="unknown" type="checkbox" ${b && !b.time ? 'checked' : ''}> Birth time unknown</label>
      <label>Birthplace
        <span class="search"><input name="q" type="search" placeholder="Start typing a city or town" autocomplete="off" autocapitalize="words" enterkeyhint="search"><button type="button" data-act="search">Search</button></span>
      </label>
      <div data-s="places">${this.placesHtml()}</div>
      ${place ? `<p class="chosen">✓ ${esc(place.label)} · ${Math.abs(place.lat).toFixed(2)}°${place.lat >= 0 ? 'N' : 'S'}, ${Math.abs(place.lon).toFixed(2)}°${place.lon >= 0 ? 'E' : 'W'} · ${esc(place.tz)}</p>` : ''}
      <p class="note warn" data-s="form-msg">${this.message}</p>
      <div class="actions"><button type="submit" class="primary">Cast chart</button>${this.store.charts.length ? '<button type="button" data-act="cancel">Cancel</button>' : ''}</div>
    </form>`;
  }

  private placesHtml(): string {
    return this.results.length ? `<ul class="places">${this.results.map((r, i) => `<li><button type="button" data-act="place" data-i="${i}">${esc(r.label)}</button></li>`).join('')}</ul>` : '';
  }

  /** Look a place up without redrawing the form, so typing is never interrupted. */
  private async lookUp(quiet: boolean) {
    const input = this.el.querySelector<HTMLInputElement>('input[name="q"]');
    if (!input) return;
    const q = input.value.trim(), ticket = ++this.searchTicket;
    const show = (msg: string) => {
      const list = this.el.querySelector('[data-s="places"]'), m = this.el.querySelector('[data-s="form-msg"]');
      if (list) list.innerHTML = this.placesHtml();
      if (m) m.textContent = msg;
      this.message = msg;
    };
    if (q.length < 2) { this.results = []; show(quiet ? '' : 'Type at least two letters of the place name.'); return; }
    if (!quiet) show('Searching…');
    try {
      const found = await searchPlaces(q);
      if (ticket !== this.searchTicket) return; // a newer search has started
      this.results = found;
      show(found.length ? '' : quiet ? '' : 'No places found with that name. Try a nearby larger town.');
    } catch {
      if (ticket !== this.searchTicket) return;
      this.results = []; show('The place lookup could not be reached. Check the connection and try again.');
    }
  }
  private searchTicket = 0;
  private searchTimer = 0;

  /** Called on the UI tick: everything that follows the orrery clock. */
  refresh(date: Date) {
    if (!this.open || this.editing || !this.chart) return;
    const c = this.chart, part = (n: string) => this.el.querySelector<HTMLElement>(`[data-s="${n}"]`);
    const t = transitAspects(c, date);
    const key = this.outerId + t.transits.map((x) => x.lon.toFixed(2)).join();
    if (key !== this.lastLive) {
      this.lastLive = key;
      const outer = this.other ? this.other.placements.map((p) => ({ id: p.id, lon: p.lon })) : t.transits;
      const cross = (this.other ? synastryAspects(this.other, c) : t.aspects).slice(0, 10);
      this.wheelLines = [...natalAspects(c).slice(0, 24).map((a) => ({ a, cross: false })), ...cross.map((a) => ({ a, cross: true }))];
      // a line picked before the sky moved stays picked, if it is still there
      if (!this.wheelLines.some((l) => lineKey(l) === this.pickedLine)) this.pickedLine = '';
      part('wheel')!.innerHTML = wheelSvg(c, outer, this.wheelLines, this.pickedLine);
      this.noteAspect();
      part('outer-name')!.textContent = this.other ? this.other.birth.name : 'the sky at the orrery’s time';
      part('cross')!.innerHTML = this.other
        ? `<h3>Between the charts</h3>${this.aspectsHtml(synastryAspects(this.other, c).slice(0, 18), esc(c.birth.name) + '’s')}`
        : `<h3>Transits now</h3>${this.aspectsHtml(t.aspects.slice(0, 14), 'natal')}`;
      const prog = progressed(c.birth, date);
      part('progressed')!.innerHTML = `<table><tbody>${prog.map((p) => { const s = signOf(p.lon); return `<tr><td class="g">${BODIES[p.id].glyph}</td><td>${BODIES[p.id].name}</td><td><span class="sg el-${s.element}">${s.glyph}</span> ${formatDegree(p.lon)} ${s.name}</td></tr>`; }).join('')}</tbody></table>`;
    }
    // slower searches run in the background, once per chart and day
    const day = new Date(date); day.setHours(0, 0, 0, 0);
    const tk = c.birth.id + this.store.system + day.getTime();
    if (tk !== this.timelineKey) {
      this.timelineKey = tk;
      call('timeline', natalPoints(c), day.getTime(), 365).then((hits: TimelineHit[]) => {
        if (this.timelineKey !== tk) return;
        const el = part('timeline'); if (!el) return;
        el.innerHTML = hits.slice(0, 40).map((h) => { const type = ASPECT_TYPES.find((a) => a.angle === h.angle)!; return `<li><button data-go="${h.t}"><span class="ev-g" style="color:${hex(type.color)}">${BODIES[h.a].glyph} ${type.glyph} ${label(h.b).glyph}</span><span class="ev-t">${BODIES[h.a].name} ${type.name.toLowerCase()} natal ${label(h.b).name}</span><span class="p">${fmtDate(h.t)}</span></button></li>`; }).join('')
          || '<li class="legend">No exact transits from the slower planets in the next year.</li>';
      }).catch(() => { /* leave the placeholder */ });
    }
    // the next solar return after the orrery's date
    const [, m, d] = c.birth.date.split('-').map(Number);
    const year = date.getFullYear() + (date.getTime() > Date.UTC(date.getFullYear(), m - 1, d) + 2 * 86400000 ? 1 : 0), rk = c.birth.id + year;
    if (rk !== this.returnKey) {
      this.returnKey = rk;
      const sun = c.placements.find((p) => p.id === 'sun')!.lon;
      call('solarReturn', sun, Date.UTC(year, m - 1, d) - 4 * 86400000).then((ms) => {
        if (this.returnKey !== rk) return;
        const el = part('return'); if (!el) return;
        el.innerHTML = ms ? `<p>The Sun returns to its birth position on <b>${new Date(ms).toLocaleString(undefined, { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit', ...hc() })}</b>.</p><div class="btn-row"><button data-go="${ms}">View the ${year} return sky</button></div>` : '<p class="note">Not found for this year.</p>';
      }).catch(() => { /* leave the placeholder */ });
    }
  }

  // ---------- events ----------

  private keepForm(): Record<string, string> {
    const f = this.el.querySelector('form');
    const out: Record<string, string> = {};
    if (f) new FormData(f).forEach((v, k) => { out[k] = String(v); });
    return out;
  }
  private restoreForm(v: Record<string, string>) {
    const f = this.el.querySelector('form');
    if (!f) return;
    for (const [k, val] of Object.entries(v)) {
      const input = f.elements.namedItem(k) as HTMLInputElement | null;
      if (!input) continue;
      if (input.type === 'checkbox') input.checked = true; else input.value = val;
    }
    if (!('unknown' in v)) (f.elements.namedItem('unknown') as HTMLInputElement).checked = false;
  }
  private rerenderForm() { const v = this.keepForm(); this.render(); this.restoreForm(v); }

  private wheelLines: WheelLine[] = [];
  private pickedLine = '';
  /** Light one aspect line on the wheel and say what it is; a second tap on it clears it. */
  private explainAspect(k: number) {
    const svg = this.el.querySelector('svg.wheel'), l = this.wheelLines[k];
    if (!svg || !l) return;
    this.pickedLine = this.pickedLine === lineKey(l) ? '' : lineKey(l);
    svg.classList.toggle('asp-picked', !!this.pickedLine);
    svg.querySelectorAll('.w-asp').forEach((x) => { const m = this.wheelLines[Number((x as SVGElement).dataset.k)]; x.classList.toggle('on', !!m && lineKey(m) === this.pickedLine); });
    this.noteAspect();
  }
  /** The words under the wheel for the picked line: who, which aspect, how close, and how its elements meet. */
  private noteAspect() {
    const note = this.el.querySelector<HTMLElement>('[data-s="asp-note"]'), l = this.wheelLines.find((x) => lineKey(x) === this.pickedLine);
    if (!note) return;
    if (!l) { note.innerHTML = ''; return; }
    const a = l.a, A = label(a.a), B = label(a.b), id = a.type.name.toLowerCase(), major = !a.type.minor;
    const who = !l.cross ? `${A.glyph} ${esc(A.name)}` : this.other ? `${esc(this.other.birth.name)}’s ${A.glyph} ${esc(A.name)}` : `Transiting ${A.glyph} ${esc(A.name)}`;
    const ea = signOf(a.aLon).element, eb = signOf(a.bLon).element, m = meeting(ea, eb);
    const els = m === 'same' ? `Both in ${ea}: one language.` : `${ea} and ${eb} ${m === 'friendly' ? `share the active quality (${ELEMENT_LORE[ea].hot ? 'hot' : 'cold'}), so they understand each other` : m === 'neutral' ? `share only ${ELEMENT_LORE[ea].wet ? 'wetness' : 'dryness'}, so they meet halfway` : 'share no quality, so one has to change to meet the other'}.`;
    const mean = aspectMeaning(a.type.angle);
    note.innerHTML = `<span class="ak-line" style="background:${hex(a.type.color)}" aria-hidden="true"></span> <b>${who} ${a.type.glyph} ${l.cross ? 'natal ' : ''}${B.glyph} ${esc(B.name)}</b>: a ${id}, ${a.orb.toFixed(1)}° from exact. ${mean ? esc(mean[0].toUpperCase() + mean.slice(1)) + '.' : ''}
      <br><small>${els} <a href="#p=alchemy&amp;g=elements/aspects">The aspects in the elements ›</a>${major ? ` · <a href="#p=astrology&amp;g=aspects/${id}">About the ${id} ›</a>` : ''}</small>`;
  }

  private async onClick(e: Event) {
    const go = (e.target as HTMLElement).closest<HTMLElement>('[data-go]');
    if (go) { this.hooks.goTo(Number(go.dataset.go)); return; }
    const t = (e.target as HTMLElement).closest<HTMLElement>('[data-act]');
    if (!t || t.tagName === 'SELECT') return;
    const act = t.dataset.act;
    if (act === 'asp') { this.explainAspect(Number(t.dataset.k)); return; }
    if (act === 'close') this.hooks.close();
    else if (act === 'back') this.hooks.back();
    else if (act === 'new') { this.editing = 'new'; this.place = null; this.results = []; this.message = ''; this.render(); }
    else if (act === 'edit' && this.active) {
      const b = this.active; this.editing = b; this.place = { label: b.place, lat: b.lat, lon: b.lon, tz: b.tz }; this.results = []; this.message = ''; this.render();
    } else if (act === 'cancel') { this.editing = null; this.message = ''; this.render(); }
    else if (act === 'delete' && this.active) {
      if (!(await ask(`Delete the chart "${this.active.name}"? This cannot be undone.`, 'Delete'))) return;
      const gone = this.store.active;
      this.store.charts = this.store.charts.filter((c) => c.id !== gone);
      // if it was your own chart, it is no longer: the Me sheet then asks again, or takes a single remaining chart as yours
      try { const p = JSON.parse(localStorage.getItem('orrery.profile') ?? 'null'); if (p && p.me === gone) { p.me = null; localStorage.setItem('orrery.profile', JSON.stringify(p)); } } catch { /* storage unavailable */ }
      this.store.active = this.store.charts[0]?.id ?? null;
      this.persist(); this.rebuild();
      if (!this.store.charts.length) this.editing = 'new';
      this.render();
    } else if (act === 'birthsky' && this.chart) this.hooks.goTo(this.chart.birth.utc);
    else if (act === 'png' && this.chart) {
      const svg = this.el.querySelector<SVGSVGElement>('svg.wheel');
      if (svg) exportWheel(svg, this.chart.birth.name).then(() => toast('Wheel saved to your downloads')).catch(() => toast('The image could not be made on this device'));
    } else if (act === 'search') { await this.lookUp(false); }
    else if (act === 'place') { this.place = this.results[Number(t.dataset.i)]; this.results = []; this.message = ''; this.rerenderForm(); }
  }

  private onChange(e: Event) {
    const t = e.target as HTMLSelectElement;
    if (t.dataset.act === 'pick') { this.store.active = t.value; this.persist(); this.rebuild(); this.render(); }
    else if (t.dataset.act === 'outer') { this.outerId = t.value; this.rebuild(); this.lastLive = ''; }
    else if (t.dataset.act === 'system') { this.setSystem(t.value as HouseSystem); this.hooks.systemChanged(this.store.system); }
  }

  private save() {
    const v = this.keepForm();
    const unknown = 'unknown' in v;
    const fail = (m: string) => { this.message = m; this.rerenderForm(); };
    if (!v.name?.trim()) return fail('Give the chart a name.');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(v.date ?? '')) return fail('Enter the birth date.');
    if (!unknown && !/^\d{2}:\d{2}/.test(v.time ?? '')) return fail('Enter the birth time, or tick "Birth time unknown".');
    if (!this.place) return fail('Search for the birthplace and choose it from the list.');
    const time = unknown ? null : v.time.slice(0, 5);
    let utc: number;
    try { utc = zonedToUtc(v.date, time ?? '12:00', this.place.tz); } catch { return fail('That time zone is not known to this browser.'); }
    if (!isFinite(utc)) return fail('That date could not be read.');
    const prior = this.editing !== 'new' ? this.editing : null;
    const birth: Birth = { id: prior?.id ?? Date.now().toString(36), name: v.name.trim(), date: v.date, time, place: this.place.label, lat: this.place.lat, lon: this.place.lon, tz: this.place.tz, utc };
    this.store.charts = prior ? this.store.charts.map((c) => (c.id === birth.id ? birth : c)) : [...this.store.charts, birth];
    this.store.active = birth.id;
    this.editing = null; this.message = '';
    this.persist(); this.rebuild(); this.render();
  }
}
