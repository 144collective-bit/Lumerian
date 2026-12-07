// The ages timeline: where the March equinox point has stood among the constellations, and where it is going.
// Boundaries are the years the equinox crosses the IAU constellation borders (after Meeus: 1865 BCE, 68 BCE, 2597 CE); the sign ring itself
// never moves, which is the point the picture makes. The reader can drag through the centuries or press Play.
import { ayanamsa } from '../ephemeris';

/** The constellation the March equinox point stands in, by year (negative = BCE, astronomical years). */
export const AGES: { name: string; glyph: string; from: number; to: number }[] = [
  { name: 'Taurus', glyph: '♉︎', from: -4500, to: -1864 },
  { name: 'Aries', glyph: '♈︎', from: -1864, to: -67 },
  { name: 'Pisces', glyph: '♓︎', from: -67, to: 2597 },
  { name: 'Aquarius', glyph: '♒︎', from: 2597, to: 4900 },
];

export const START = -2500, END = 3500;
const W = 340, X0 = 14, X1 = W - 14, Y = 62;
export const yearLabel = (y: number) => (y <= 0 ? `${1 - y} BCE` : `${y} CE`);

/** The age the equinox point is in at `year`. */
export const ageAt = (year: number) => AGES.find((a) => year >= a.from && year < a.to) ?? null;

/** How far the stars stand off the tropical ring in a given year (Lahiri), in degrees. */
export function gapIn(year: number): number {
  const d = new Date(Date.UTC(2000, 2, 20, 12)); d.setUTCFullYear(year);
  return ayanamsa(d, 'lahiri');
}
/** The gap in words: which way, and how far. */
export const gapText = (g: number) => (Math.abs(g) < 0.5 ? 'ring and stars lined up' : g > 0 ? `stars ${g.toFixed(1)}° off the ring` : `stars ${(-g).toFixed(1)}° the other way`);

const X = (yr: number) => X0 + ((Math.min(END, Math.max(START, yr)) - START) / (END - START)) * (X1 - X0);
/** The year under a point on the drawing, as a fraction across it. */
export const yearAtFrac = (f: number) => Math.round(START + ((f * W - X0) / (X1 - X0)) * (END - START));

/** SVG timeline of the ages with a marker at `year`; `now` is today's year, for the label. */
export function agesTimeline(year: number, now: number): string {
  const here = ageAt(year), gap = gapIn(year);
  const bands = AGES.map((a) => {
    const l = X(a.from), r = X(a.to);
    if (r <= X0 || l >= X1) return '';
    return `<rect class="ag-band${a === here ? ' on' : ''}" x="${l.toFixed(1)}" y="${Y - 14}" width="${(r - l).toFixed(1)}" height="28"/>`
      + `<text class="ag-name" x="${((l + r) / 2).toFixed(1)}" y="${Y + 4}">${a.glyph} ${a.name}</text>`;
  }).join('');
  const ticks = AGES.slice(1).filter((a) => a.from > START && a.from < END).map((a) => {
    const x = X(a.from);
    return `<line class="ag-tick" x1="${x.toFixed(1)}" y1="${Y - 18}" x2="${x.toFixed(1)}" y2="${Y + 18}"/><text class="ag-yr" x="${x.toFixed(1)}" y="${Y + 32}">${yearLabel(a.from)}</text>`;
  }).join('');
  const marks: [number, string][] = [[-129, 'Hipparchus'], [285, 'Ring and stars matched']];
  const notes = marks.map(([yr, t], k) => {
    const x = X(yr), ty = Y - 26 - k * 12;
    return `<line class="ag-pin" x1="${x.toFixed(1)}" y1="${ty + 3}" x2="${x.toFixed(1)}" y2="${Y - 14}"/><text class="ag-note" x="${x.toFixed(1)}" y="${ty}">${t}</text>`;
  }).join('');
  const nx = X(year), anchor = nx < 80 ? 'start' : nx > W - 80 ? 'end' : 'middle';
  const label = `${Math.abs(year - now) < 5 ? 'Now' : yearLabel(year)} · ${gapText(gap)}`;
  const nowMark = `<line class="ag-now" x1="${nx.toFixed(1)}" y1="${Y - 18}" x2="${nx.toFixed(1)}" y2="${Y + 18}"/><circle class="ag-dot" cx="${nx.toFixed(1)}" cy="${Y + 24}" r="3"/><text class="ag-nowt" text-anchor="${anchor}" x="${nx.toFixed(1)}" y="${Y + 50}">${label}</text>`;
  return `<svg class="ag-line" viewBox="0 0 ${W} 120" role="img" aria-label="The March equinox point has moved from Taurus through Aries into Pisces, and reaches Aquarius around ${yearLabel(2597)}. In ${yearLabel(year)} it is in ${here?.name ?? 'another constellation'}, ${gapText(gap)}.">${bands}${ticks}${notes}${nowMark}</svg>`;
}

/** The whole figure: the drawing, a slider through the centuries, and Play / Now. */
export function agesFigure(now: Date): string {
  const y = now.getUTCFullYear();
  return `<figure class="g-figure ag-fig" data-ages-now="${y}"><div class="ag-draw" data-ages-drag>${agesTimeline(y, y)}</div>
    <div class="ag-ctl"><button type="button" class="ag-btn" data-ages-act="play" aria-label="Play through the ages">▶ Play</button>
    <input type="range" class="ag-range" data-ages min="${START}" max="${END}" step="10" value="${y}" aria-label="Year" aria-valuetext="${yearLabel(y)}">
    <button type="button" class="ag-btn" data-ages-act="now">Now</button></div>
    <figcaption>Drag through the centuries. The sign ring stays put; the March equinox drifts back through the constellations.</figcaption></figure>`;
}

const playing = new WeakMap<HTMLElement, number>();
const stop = (fig: HTMLElement) => {
  const h = playing.get(fig); if (h !== undefined) cancelAnimationFrame(h);
  playing.delete(fig);
  const b = fig.querySelector<HTMLElement>('[data-ages-act="play"]'); if (b) b.textContent = '▶ Play';
};
/** Move the figure to a year. */
export function agesSet(fig: HTMLElement, year: number) {
  const now = Number(fig.dataset.agesNow), y = Math.min(END, Math.max(START, Math.round(year / 10) * 10));
  fig.querySelector('.ag-draw')!.innerHTML = agesTimeline(y, now);
  const r = fig.querySelector<HTMLInputElement>('[data-ages]')!;
  r.value = String(y); r.setAttribute('aria-valuetext', `${yearLabel(y)}, ${ageAt(y)?.name ?? ''}`);
}
/** The reader moved the slider, dragged the drawing or pressed a button. */
export function agesAct(fig: HTMLElement, act: 'input' | 'play' | 'now' | 'stop', year?: number) {
  if (act === 'stop') return stop(fig);
  if (act === 'input') { stop(fig); return agesSet(fig, year!); }
  if (act === 'now') { stop(fig); return agesSet(fig, Number(fig.dataset.agesNow)); }
  if (playing.has(fig)) return stop(fig);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const from = Number(fig.querySelector<HTMLInputElement>('[data-ages]')!.value), start = from >= END - 50 ? START : from;
  const span = END - start, ms = (span / (END - START)) * 9000, t0 = performance.now();
  fig.querySelector<HTMLElement>('[data-ages-act="play"]')!.textContent = '❚❚ Pause';
  let last = -1;
  const step = (t: number) => {
    const f = Math.min(1, (t - t0) / ms);
    const y = reduce ? start + Math.floor(f * 6) * (span / 6) : start + f * span;
    if (Math.round(y / 10) !== last) { last = Math.round(y / 10); agesSet(fig, y); }
    if (f < 1 && fig.isConnected) playing.set(fig, requestAnimationFrame(step)); else stop(fig);
  };
  playing.set(fig, requestAnimationFrame(step));
}
