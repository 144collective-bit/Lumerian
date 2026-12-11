// Charts, drawn as SVG. Series colours come from --s1…--s5 (validated for colour-blind separation on the dark
// surface); every series also has its own marker shape and a legend, so identity never rests on colour alone.
import { type Body, DATA, byId, val, esc, fmtNum, KIND_NAME } from './data';
import { AXES } from './pages';

export const tip = (() => {
  let el: HTMLDivElement | undefined;
  return {
    show(html: string, x: number, y: number) {
      if (!el) { el = document.createElement('div'); el.className = 'tip'; el.setAttribute('role', 'tooltip'); document.body.appendChild(el); }
      el.innerHTML = html; el.style.display = 'block';
      const w = el.offsetWidth, h = el.offsetHeight;
      el.style.left = `${Math.min(innerWidth - w - 8, Math.max(8, x + 14))}px`; el.style.top = `${Math.max(8, y - h - 12)}px`;
    },
    hide() { if (el) el.style.display = 'none'; },
  };
})();
function hoverable(root: Element, html: (el: SVGElement) => string | undefined) {
  root.addEventListener('pointermove', (e) => {
    const t = (e.target as Element).closest<SVGElement>('[data-tip]');
    const h = t && html(t); h ? tip.show(h, (e as PointerEvent).clientX, (e as PointerEvent).clientY) : tip.hide();
  });
  root.addEventListener('pointerleave', () => tip.hide());
}

/** A bar with square ends on its baseline and a 4px rounded data end. dir: 'r' grows right, 'u' grows up. */
function bar(x: number, y: number, w: number, h: number, cls: string, dir: 'r' | 'u' | 'none', extra = ''): string {
  const r = Math.min(4, w / 2, h / 2), f = (n: number) => +n.toFixed(1);
  const d = dir === 'r'
    ? `M${f(x)} ${f(y)}H${f(x + w - r)}A${r} ${r} 0 0 1 ${f(x + w)} ${f(y + r)}V${f(y + h - r)}A${r} ${r} 0 0 1 ${f(x + w - r)} ${f(y + h)}H${f(x)}Z`
    : dir === 'u'
      ? `M${f(x)} ${f(y + h)}V${f(y + r)}A${r} ${r} 0 0 1 ${f(x + r)} ${f(y)}H${f(x + w - r)}A${r} ${r} 0 0 1 ${f(x + w)} ${f(y + r)}V${f(y + h)}Z`
      : `M${f(x)} ${f(y)}H${f(x + w)}V${f(y + h)}H${f(x)}Z`;
  return `<path d="${d}" class="${cls}"${extra}/>`;
}

/** Circles to one scale, standing on a line. When the Sun leads, only the edge of it fits: it is 10× Jupiter. */
export function lineup(list: Body[]): string {
  const W = 1000, H = 330, base = 250, pad = 16;
  const rs = list.map((b) => val(b, 'r')!);
  const sunCut = list[0]?.id === 'sun', sliver = sunCut ? 70 : 0;
  const rest = sunCut ? rs.slice(1) : rs;
  const avail = W - sliver - pad * (rest.length + 1);
  const scale = Math.min(avail / rest.reduce((s, r) => s + 2 * r, 0), (base - 24) / (2 * Math.max(...rest)));
  let x = sliver + pad;
  const parts: string[] = [];
  list.forEach((b, i) => {
    const r = rs[i] * scale;
    const cx = sunCut && i === 0 ? sliver - r : x + r;
    if (!(sunCut && i === 0)) x += 2 * r + pad;
    parts.push(`<g data-tip="${b.id}" tabindex="0" role="link" aria-label="${esc(b.name)}, radius ${fmtNum(rs[i], 4)} km"><circle cx="${cx.toFixed(2)}" cy="${(sunCut && i === 0 ? base / 2 : base - r).toFixed(2)}" r="${Math.max(0.7, r).toFixed(2)}" class="lu-body${sunCut && i === 0 ? ' cut' : ''}"/></g>`);
    const lx = sunCut && i === 0 ? 8 : cx;
    parts.push(`<text x="${lx.toFixed(1)}" y="${base + 22 + (sunCut && i === 0 ? 0 : (i % 2) * 15)}" class="lu-name${sunCut && i === 0 ? ' on-sun' : ''}" text-anchor="${sunCut && i === 0 ? 'start' : 'middle'}">${esc(b.name)}</text>`);
  });
  setTimeout(() => {
    document.querySelectorAll<SVGElement>('.lineup svg').forEach((svg) => {
      if (svg.dataset.wired) return; svg.dataset.wired = '1';
      hoverable(svg, (el) => { const b = byId.get(el.dataset.tip!)!; return `<b>${esc(b.name)}</b><br>radius ${fmtNum(val(b, 'r')!, 5)} km`; });
      svg.addEventListener('click', (e) => { const g = (e.target as Element).closest<SVGElement>('[data-tip]'); if (g) location.hash = `#/body/${g.dataset.tip}`; });
    });
  });
  // a scale bar of a round length, 60 to 160 units long
  const raw = 110 / scale, mag = 10 ** Math.floor(Math.log10(raw));
  const km = [1, 2, 5, 10].map((k) => k * mag).reduce((a, b) => (Math.abs(b * scale - 110) < Math.abs(a * scale - 110) ? b : a));
  const bar = `<g class="scalebar"><line x1="${W - 12 - km * scale}" x2="${W - 12}" y1="${H - 14}" y2="${H - 14}"/><line x1="${W - 12 - km * scale}" x2="${W - 12 - km * scale}" y1="${H - 19}" y2="${H - 9}"/><line x1="${W - 12}" x2="${W - 12}" y1="${H - 19}" y2="${H - 9}"/><text x="${W - 12 - (km * scale) / 2}" y="${H - 24}" class="tick" text-anchor="middle">${fmtNum(km, 2)} km</text></g>`;
  return `<svg viewBox="0 0 ${W} ${H}" class="chart" role="img" aria-label="${esc(list.map((b) => b.name).join(', '))}, drawn to scale"><line x1="0" x2="${W}" y1="${base}" y2="${base}" class="axis"/>${parts.join('')}${bar}</svg>`;
}

const GROUPS = [
  { id: 'major', label: 'Planets and dwarf planets', test: (b: Body) => b.kind === 'planet' || b.kind === 'dwarf', shape: 'circle' },
  { id: 'moon', label: 'Moons', test: (b: Body) => b.kind === 'moon', shape: 'square' },
  { id: 'small', label: 'Asteroids, comets, centaurs and TNOs', test: (b: Body) => !['planet', 'dwarf', 'moon', 'star'].includes(b.kind), shape: 'diamond' },
];
function shape(s: string, x: number, y: number, cls: string, attrs: string) {
  if (s === 'circle') return `<circle cx="${x}" cy="${y}" r="4.5" class="${cls}" ${attrs}/>`;
  if (s === 'square') return `<rect x="${x - 4}" y="${y - 4}" width="8" height="8" rx="1.5" class="${cls}" ${attrs}/>`;
  return `<path d="M${x} ${y - 5.2}L${x + 5.2} ${y}L${x} ${y + 5.2}L${x - 5.2} ${y}Z" class="${cls}" ${attrs}/>`;
}

/** Two measured quantities against each other; log axes where the values span more than a hundredfold. */
export function scatter(host: HTMLElement, xk: string, yk: string): string {
  const X = AXES[xk], Y = AXES[yk];
  const pts = DATA.bodies.map((b) => ({ b, x: X.get(b), y: Y.get(b) })).filter((p) => p.x !== undefined && p.y !== undefined && p.b.kind !== 'star') as { b: Body; x: number; y: number }[];
  const W = 1000, H = 520, L = 78, R = 20, T = 20, B = 58;
  if (pts.length < 2) { host.innerHTML = '<p class="dim">Too few bodies have both values measured.</p>'; return ''; }
  const axis = (vals: number[], lo: number, hi: number) => {
    const pos = vals.filter((v) => v > 0), mn = Math.min(...vals), mx = Math.max(...vals);
    const log = mn > 0 && mx / mn > 100;
    const a = log ? Math.log10(Math.min(...pos)) : Math.min(0, mn), b = log ? Math.log10(mx) : mx;
    const pa = log ? Math.floor(a) : a, pb = log ? Math.ceil(b) : b + (b - a) * 0.04 || 1;
    const map = (v: number) => lo + (((log ? Math.log10(v) : v) - pa) / (pb - pa)) * (hi - lo);
    const ticks: number[] = [];
    if (log) { const step = Math.max(1, Math.ceil((pb - pa) / 8)); for (let e = pa; e <= pb; e += step) ticks.push(10 ** e); }
    else { const raw = (pb - pa) / 6, mag = 10 ** Math.floor(Math.log10(raw)), st = [1, 2, 2.5, 5, 10].map((s) => s * mag).find((s) => s >= raw)!; for (let v = Math.ceil(pa / st) * st; v <= pb + 1e-9; v += st) ticks.push(+v.toPrecision(10)); }
    return { map, ticks, log };
  };
  const ax = axis(pts.map((p) => p.x), L, W - R), ay = axis(pts.map((p) => p.y), H - B, T);
  const tickLabel = (v: number, log: boolean) => (log ? (v >= 1e4 || v < 1e-2 ? `10${supStr(Math.round(Math.log10(v)))}` : fmtNum(v, 2)) : fmtNum(v, 3));
  const grid = ax.ticks.map((t) => `<line x1="${ax.map(t)}" x2="${ax.map(t)}" y1="${T}" y2="${H - B}" class="grid"/><text x="${ax.map(t)}" y="${H - B + 18}" class="tick" text-anchor="middle">${tickLabel(t, ax.log)}</text>`).join('')
    + ay.ticks.map((t) => `<line x1="${L}" x2="${W - R}" y1="${ay.map(t)}" y2="${ay.map(t)}" class="grid"/><text x="${L - 8}" y="${ay.map(t) + 4}" class="tick" text-anchor="end">${tickLabel(t, ay.log)}</text>`).join('');
  const marks = GROUPS.map((g, gi) => pts.filter((p) => g.test(p.b)).map((p) => shape(g.shape, +ax.map(p.x).toFixed(1), +ay.map(p.y).toFixed(1), `pt s${gi + 1}`, `data-tip="${p.b.id}"`)).join('')).join('');
  // name the bodies that stand out: the planets, and the extremes on either axis
  const named = new Set<string>(pts.filter((p) => p.b.kind === 'planet').map((p) => p.b.id));
  for (const k of ['x', 'y'] as const) { const s = [...pts].sort((a, b) => a[k] - b[k]); [s[0], s[s.length - 1]].forEach((p) => named.add(p.b.id)); }
  const labels = pts.filter((p) => named.has(p.b.id)).map((p) => `<text x="${ax.map(p.x) + 8}" y="${ay.map(p.y) - 7}" class="pt-name">${esc(p.b.name)}</text>`).join('');
  const legend = GROUPS.map((g, gi) => `<span class="lg"><svg width="14" height="14" viewBox="-7 -7 14 14">${shape(g.shape, 0, 0, `pt s${gi + 1}`, '')}</svg>${g.label} <span class="dim">${pts.filter((p) => g.test(p.b)).length}</span></span>`).join('');
  host.innerHTML = `<div class="legend">${legend}</div><svg viewBox="0 0 ${W} ${H}" class="chart" role="img" aria-label="${esc(Y.label)} against ${esc(X.label)} for ${pts.length} bodies">
    ${grid}<line x1="${L}" x2="${W - R}" y1="${H - B}" y2="${H - B}" class="axis"/>
    <text x="${(L + W - R) / 2}" y="${H - 14}" class="ax-title" text-anchor="middle">${esc(X.label)}${ax.log ? ' · log scale' : ''}</text>
    <text transform="translate(18 ${(T + H - B) / 2}) rotate(-90)" class="ax-title" text-anchor="middle">${esc(Y.label)}${ay.log ? ' · log scale' : ''}</text>
    ${marks}${labels}</svg>`;
  const svg = host.querySelector('svg')!;
  hoverable(svg, (el) => {
    const b = byId.get(el.dataset.tip!)!; const p = pts.find((q) => q.b === b)!;
    return `<b>${esc(b.name)}</b> <span class="dim">${KIND_NAME[b.kind].toLowerCase()}</span><br>${esc(X.label)}: ${fmtNum(p.x, 4)}<br>${esc(Y.label)}: ${fmtNum(p.y, 4)}`;
  });
  svg.addEventListener('click', (e) => { const g = (e.target as Element).closest<SVGElement>('[data-tip]'); if (g) location.hash = `#/body/${g.dataset.tip}`; });
  return `${pts.length} of ${DATA.bodies.length} bodies have both values. Choose a point to open its page.`;
}
const supStr = (n: number) => (n < 0 ? '⁻' : '') + String(Math.abs(n)).split('').map((d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[+d]).join('');

/** Known small bodies by orbit class: one series, so one colour; log scale with the count written on each bar. */
export function popBars(host: HTMLElement) {
  const rows = DATA.populations.filter((p) => p.n > 0);
  const W = 1000, rowH = 26, L = 270, R = 90, H = rows.length * rowH + 30;
  const mx = Math.log10(Math.max(...rows.map((r) => r.n)));
  const x = (n: number) => L + (Math.log10(Math.max(1, n)) / Math.ceil(mx)) * (W - L - R);
  const ticks = Array.from({ length: Math.ceil(mx) + 1 }, (_, e) => 10 ** e);
  const svg = `<svg viewBox="0 0 ${W} ${H}" class="chart" role="img" aria-label="Known small bodies by orbit class">
    ${ticks.map((t) => `<line x1="${x(t)}" x2="${x(t)}" y1="0" y2="${H - 24}" class="grid"/><text x="${x(t)}" y="${H - 6}" class="tick" text-anchor="middle">${fmtNum(t, 1)}</text>`).join('')}
    ${rows.map((r, i) => { const y = i * rowH + 4; return `<g data-tip="${r.code}"><text x="${L - 10}" y="${y + 13}" class="bar-name" text-anchor="end">${esc(r.name)}</text>
      <rect x="${L}" y="${y}" width="${W - L}" height="${rowH - 3}" class="hit"/>
      ${bar(L, y + 3, Math.max(2, x(r.n) - L), rowH - 9, `bar ${r.comet ? 's2 hatch' : 's1'}`, 'r')}
      <text x="${x(r.n) + 6}" y="${y + 13}" class="bar-val">${fmtNum(r.n, 7)}</text></g>`; }).join('')}
  </svg>`;
  host.innerHTML = `<div class="legend"><span class="lg"><i class="sw s1"></i>Asteroids</span><span class="lg"><i class="sw s2 hatch"></i>Comets</span></div>${svg}`;
  hoverable(host.querySelector('svg')!, (el) => {
    const r = rows.find((q) => q.code === el.dataset.tip); if (!r) return;
    return `<b>${esc(r.name)}</b><br>${fmtNum(r.n, 7)} known ${r.comet ? 'comets' : 'objects'}`;
  });
}

/** Moons found per decade, stacked by planet (fixed order, fixed colours). */
export function moonDecades(host: HTMLElement) {
  const SER = [{ id: 'jupiter', label: 'Jupiter' }, { id: 'saturn', label: 'Saturn' }, { id: 'uranus', label: 'Uranus' }, { id: 'neptune', label: 'Neptune' }, { id: 'other', label: 'Mars and Pluto' }];
  const moons = DATA.bodies.filter((b) => b.kind === 'moon' && b.disc?.year && b.id !== 'moon');
  const d0 = Math.floor(Math.min(...moons.map((m) => m.disc!.year!)) / 10) * 10, d1 = Math.floor(Math.max(...moons.map((m) => m.disc!.year!)) / 10) * 10;
  const decades: number[] = []; for (let d = d0; d <= d1; d += 10) decades.push(d);
  const ser = (m: Body) => (['jupiter', 'saturn', 'uranus', 'neptune'].includes(m.parent!) ? m.parent! : 'other');
  const cnt = decades.map((d) => SER.map((s) => moons.filter((m) => Math.floor(m.disc!.year! / 10) * 10 === d && ser(m) === s.id).length));
  const tot = cnt.map((c) => c.reduce((a, b) => a + b, 0)), mx = Math.max(...tot);
  const W = 1000, H = 340, L = 44, R = 10, T = 14, B = 40, bw = (W - L - R) / decades.length;
  const y = (v: number) => H - B - (v / mx) * (H - B - T);
  const step = mx > 150 ? 50 : mx > 60 ? 20 : 10;
  const gt: number[] = []; for (let v = 0; v <= mx; v += step) gt.push(v);
  const bars = decades.map((d, i) => {
    let acc = 0;
    const top = cnt[i].reduce((t, n, si) => (n ? si : t), -1);
    return cnt[i].map((n, si) => {
      if (!n) return '';
      const y0 = y(acc), y1 = y(acc + n); acc += n;
      return bar(L + i * bw + 2, y1 + 1, bw - 4, Math.max(1, y0 - y1 - 2), `bar s${si + 1}`, si === top ? 'u' : 'none', ` data-tip="${i}"`);
    }).join('') + (tot[i] ? `<text x="${L + i * bw + bw / 2}" y="${y(tot[i]) - 5}" class="bar-val" text-anchor="middle">${tot[i] >= 3 || decades.length < 30 ? tot[i] : ''}</text>` : '');
  }).join('');
  const xl = decades.map((d, i) => (d % 50 === 0 ? `<text x="${L + i * bw + bw / 2}" y="${H - B + 18}" class="tick" text-anchor="middle">${d}s</text>` : '')).join('');
  host.innerHTML = `<div class="legend">${SER.map((s, i) => `<span class="lg"><i class="sw s${i + 1}"></i>${s.label}</span>`).join('')}</div>
  <svg viewBox="0 0 ${W} ${H}" class="chart" role="img" aria-label="Moons discovered per decade, by planet">
    ${gt.map((v) => `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" class="grid"/><text x="${L - 6}" y="${y(v) + 4}" class="tick" text-anchor="end">${v}</text>`).join('')}
    <line x1="${L}" x2="${W - R}" y1="${H - B}" y2="${H - B}" class="axis"/>${bars}${xl}</svg>`;
  hoverable(host.querySelector('svg')!, (el) => {
    const i = +el.dataset.tip!; if (!tot[i]) return;
    return `<b>${decades[i]}s</b> · ${tot[i]} moons<br>${SER.map((s, si) => (cnt[i][si] ? `${s.label}: ${cnt[i][si]}` : '')).filter(Boolean).join('<br>')}`;
  });
}

/** How many missions have gone to each body (arrivals and encounters, planned ones apart). */
export function missionCounts(host: HTMLElement) {
  const m = new Map<string, { done: number; planned: number }>();
  for (const ms of DATA.missions) for (const t of new Map(ms.targets.map((t) => [t.body, t])).values()) {
    const c = m.get(t.body) ?? { done: 0, planned: 0 }; t.planned ? c.planned++ : c.done++; m.set(t.body, c);
  }
  const rows = [...m.entries()].sort((a, b) => b[1].done + b[1].planned - (a[1].done + a[1].planned)).slice(0, 14);
  const W = 1000, rowH = 26, L = 150, R = 50, H = rows.length * rowH + 6;
  const mx = Math.max(...rows.map(([, c]) => c.done + c.planned));
  const x = (n: number) => (n / mx) * (W - L - R);
  host.innerHTML = `<div class="legend"><span class="lg"><i class="sw s1"></i>Arrived</span><span class="lg"><i class="sw s2 hatch"></i>Planned</span></div>
  <svg viewBox="0 0 ${W} ${H}" class="chart" role="img" aria-label="Missions per body">${rows.map(([id, c], i) => {
    const y = i * rowH + 3;
    return `<a href="#/body/${id}" data-tip="${id}"><rect x="0" y="${y}" width="${W}" height="${rowH - 3}" class="hit"/><text x="${L - 10}" y="${y + 14}" class="bar-name" text-anchor="end">${esc(byId.get(id)?.name ?? id)}</text>
      ${c.done ? bar(L, y + 3, Math.max(2, x(c.done) - (c.planned ? 1 : 0)), rowH - 9, 'bar s1', c.planned ? 'none' : 'r') : ''}
      ${c.planned ? bar(L + x(c.done) + (c.done ? 1 : 0), y + 3, Math.max(2, x(c.planned) - (c.done ? 1 : 0)), rowH - 9, 'bar s2 hatch', 'r') : ''}
      <text x="${L + x(c.done + c.planned) + 6}" y="${y + 14}" class="bar-val">${c.done}${c.planned ? ` + ${c.planned}` : ''}</text></a>`;
  }).join('')}</svg><p class="dim small">Counted from the missions listed below, one per mission per body.</p>`;
  hoverable(host.querySelector('svg')!, (el) => {
    const c = m.get(el.dataset.tip!); if (!c) return;
    return `<b>${esc(byId.get(el.dataset.tip!)?.name ?? el.dataset.tip!)}</b><br>Arrived: ${c.done}${c.planned ? `<br>Planned: ${c.planned}` : ''}`;
  });
}
