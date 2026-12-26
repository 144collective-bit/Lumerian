import { describe, expect, it } from 'vitest';
import { LIGHT, aspectFig, aspectsFig, chartFig, gy, houseFig, modeFig, orbitFig, plate, spread, yearFig, zodiacFig } from '../src/deck/atlas';
import { HOUSE_ART } from '../src/deck/houseArt';
import { SIGNS } from '../src/correspondences';

const sky = Object.keys(LIGHT).map((id, i) => ({ id, lon: (i * 3 + 355) % 360 }));
const gaps = (at: number[]) => { const s = at.map((x) => ((x % 360) + 360) % 360).sort((a, b) => a - b); return s.map((x, i) => (i + 1 < s.length ? s[i + 1] : s[0] + 360) - x); };

describe('the Astrology page: its drawings', () => {
  it('moves planets that crowd together apart, even across the start of Aries, and leaves the rest alone', () => {
    expect(Math.min(...gaps(spread(sky.map((p) => p.lon), 14)))).toBeGreaterThan(13.5);
    expect(spread([10, 100, 200], 14)).toEqual([10, 100, 200]);
    const two = spread([359, 1], 14); expect(two[0]).toBeCloseTo(353, 0); expect(two[1]).toBeCloseTo(7, 0);
    expect(spread([], 14)).toEqual([]); expect(spread([50], 14)).toEqual([50]);
  });
  it('draws every instrument without a broken number', () => {
    const all = [zodiacFig(), orbitFig(), houseFig(), aspectsFig(() => '1,2,3'), plate('Leo'), chartFig(sky, null, null, [], 'Now'), chartFig(sky, 137.2, SIGNS.map((_, i) => 137.2 + i * 30), [{ aLon: 3, bLon: 183, col: '1,2,3' }], 'Mine'),
      ...[0, 60, 90, 120, 180].map(aspectFig), ...SIGNS.map((_, i) => yearFig(i, ['sun', 'moon', 'mars'], sky)), ...SIGNS.map((_, i) => modeFig(i)), ...HOUSE_ART.map((a, i) => houseFig(i + 1, a))];
    for (const a of all) { expect(a.length).toBeGreaterThan(300); expect(a).not.toMatch(/NaN|undefined|Infinity/); }
  });
  it('has a stroke for every sign, planet and aspect, so none falls back to a letter', () => {
    for (const k of [...SIGNS.map((s) => s.name), ...Object.keys(LIGHT), 'conjunction', 'sextile', 'square', 'trine', 'opposition']) expect(gy(k)).toMatch(/ d="M[^"]{8,}"/);
  });
  it('lights one house at a time, and each house has its own picture', () => {
    expect(HOUSE_ART).toHaveLength(12); expect(new Set(HOUSE_ART).size).toBe(12); for (const a of HOUSE_ART) expect(a).not.toMatch(/NaN|undefined/);
    expect(houseFig(4, HOUSE_ART[3]).match(/class="bd lit"/g)).toHaveLength(1); expect(houseFig(4, HOUSE_ART[3])).toContain('House 4 on the wheel');
  });
});
