// The ages timeline: where the March equinox point has stood among the constellations, and where it is going.
// Boundaries are the years the equinox crosses the IAU constellation borders (after Meeus); the sign ring itself
// never moves, which is the point the picture makes.

/** The constellation the March equinox point stands in, by year (negative = BCE, astronomical years). */
export const AGES: { name: string; glyph: string; from: number; to: number }[] = [
  { name: 'Taurus', glyph: '♉\uFE0E', from: -4500, to: -1865 },
  { name: 'Aries', glyph: '♈\uFE0E', from: -1865, to: -67 },
  { name: 'Pisces', glyph: '♓\uFE0E', from: -67, to: 2597 },
  { name: 'Aquarius', glyph: '♒\uFE0E', from: 2597, to: 4900 },
];

const START = -2500, END = 3500;
const yearLabel = (y: number) => (y <= 0 ? `${1 - y} BCE` : `${y} CE`);

/** The age the equinox point is in at `year`. */
export const ageAt = (year: number) => AGES.find((a) => year >= a.from && year < a.to) ?? null;

/** SVG timeline of the ages, with today marked and the current tropical-sidereal gap. */
export function agesTimeline(now: Date, gap: number): string {
  const W = 340, x0 = 14, x1 = W - 14, y = 62;
  const X = (yr: number) => x0 + ((Math.min(END, Math.max(START, yr)) - START) / (END - START)) * (x1 - x0);
  const year = now.getUTCFullYear(), here = ageAt(year);
  const bands = AGES.map((a) => {
    const l = X(a.from), r = X(a.to);
    if (r <= x0 || l >= x1) return '';
    const mid = (l + r) / 2;
    return `<rect class="ag-band${a === here ? ' on' : ''}" x="${l.toFixed(1)}" y="${y - 14}" width="${(r - l).toFixed(1)}" height="28"/>`
      + `<text class="ag-name" x="${mid.toFixed(1)}" y="${y + 4}">${a.glyph} ${a.name}</text>`;
  }).join('');
  const ticks = AGES.slice(1).filter((a) => a.from > START && a.from < END).map((a) => {
    const x = X(a.from);
    return `<line class="ag-tick" x1="${x.toFixed(1)}" y1="${y - 18}" x2="${x.toFixed(1)}" y2="${y + 18}"/><text class="ag-yr" x="${x.toFixed(1)}" y="${y + 32}">${yearLabel(a.from)}</text>`;
  }).join('');
  const marks: [number, string][] = [[-129, 'Hipparchus'], [285, 'Ring and stars matched']];
  const notes = marks.map(([yr, t], k) => {
    const x = X(yr), ty = y - 26 - k * 12;
    return `<line class="ag-pin" x1="${x.toFixed(1)}" y1="${ty + 3}" x2="${x.toFixed(1)}" y2="${y - 14}"/><text class="ag-note" x="${x.toFixed(1)}" y="${ty}">${t}</text>`;
  }).join('');
  const nx = X(year);
  const nowMark = `<line class="ag-now" x1="${nx.toFixed(1)}" y1="${y - 18}" x2="${nx.toFixed(1)}" y2="${y + 18}"/><circle class="ag-dot" cx="${nx.toFixed(1)}" cy="${y + 24}" r="3"/><text class="ag-nowt" x="${nx.toFixed(1)}" y="${y + 50}">Now · stars ${gap.toFixed(1)}° off the ring</text>`;
  return `<svg class="ag-line" viewBox="0 0 ${W} 120" role="img" aria-label="The March equinox point has moved from Taurus through Aries into Pisces, and reaches Aquarius around ${yearLabel(2597)}. ${here ? `It is in ${here.name} now.` : ''}">${bands}${ticks}${notes}${nowMark}</svg>`;
}
