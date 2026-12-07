import { describe, it, expect } from 'vitest';
import { flatInput, flatWheelSvg, FLAT_BODIES } from '../src/flat-sky';

const date = new Date('2026-12-07T20:00:00Z'), london = { lat: 51.5, lon: -0.12 };

describe('flat chart wheel', () => {
  it('gathers every body, the houses and the aspects', () => {
    const d = flatInput(date, london, 'placidus');
    expect(d.points.map((p) => p.id)).toEqual(FLAT_BODIES);
    expect(d.houses?.cusps).toHaveLength(12);
    expect(d.aspects.length).toBeGreaterThan(0);
  });
  it('draws all twelve signs, the planets and twelve house numbers', () => {
    const svg = flatWheelSvg(flatInput(date, london, 'placidus'));
    for (const s of ['ARIES', 'TAURUS', 'PISCES']) expect(svg).toContain(`>${s}<`);
    expect(svg.match(/class="fw-pl"/g)).toHaveLength(FLAT_BODIES.length);
    expect(svg.match(/class="fw-num"/g)).toHaveLength(12);
    expect(svg).toContain('>AC<'); expect(svg).toContain('>MC<');
  });
  it('puts the Ascendant at the left', () => {
    const d = flatInput(date, london, 'placidus');
    const m = flatWheelSvg(d).match(/class="fw-ax" x="([\d.]+)" y="([\d.]+)">AC</)!;
    expect(Number(m[1])).toBeLessThan(150); expect(Math.abs(Number(m[2]) - 500)).toBeLessThan(1);
  });
  it('works without a place: no houses, Aries at the left', () => {
    const d = flatInput(date, null, 'placidus');
    expect(d.houses).toBeNull();
    const svg = flatWheelSvg(d);
    expect(svg).not.toContain('fw-num');
    expect(svg).toContain('>ARIES<');
  });
});
