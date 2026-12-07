import { describe, it, expect } from 'vitest';
import { flatInput, flatWheelSvg, FLAT_BODIES } from '../src/flat-sky';
import { buildChart, type Birth } from '../src/natal';

const date = new Date('2026-12-07T20:00:00Z'), london = { lat: 51.5, lon: -0.12 };

describe('flat chart wheel', () => {
  it('gathers every body, the houses and the aspects', () => {
    const d = flatInput(date, london, 'placidus');
    expect(d.points.map((p) => p.id)).toEqual(FLAT_BODIES);
    expect(d.houses?.cusps).toHaveLength(12);
    expect(d.lines.length).toBeGreaterThan(0);
    expect(d.transits).toBe(false);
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
  it('every aspect line has a tap strip naming it', () => {
    const d = flatInput(date, london, 'placidus'), svg = flatWheelSvg(d);
    expect(svg.match(/class="fw-asp-hit"/g)).toHaveLength(d.lines.length);
    expect(svg).toContain('data-kind="sky"');
  });
  it('with your chart: natal planets inside, transit lines, natal houses', () => {
    const birth: Birth = { id: 'c1', name: 'Me', date: '1985-07-04', time: '12:00', lat: 40.71, lon: -74.0, tz: 'America/New_York', place: 'New York', utc: Date.UTC(1985, 6, 4, 16, 0) } as Birth;
    const chart = buildChart(birth, 'placidus');
    const d = flatInput(date, london, 'placidus', chart, 'natal');
    expect(d.transits).toBe(true);
    expect(d.natal!.length).toBeGreaterThan(9);
    expect(d.houses!.asc).toBeCloseTo(chart.asc!, 6);
    const svg = flatWheelSvg(d);
    expect(svg.match(/class="fw-natal"/g)).toHaveLength(d.natal!.length);
    expect(svg).toContain('data-kind="transit"');
    expect(svg).toContain('with your chart inside');
  });
  it('houses off draws none', () => {
    expect(flatWheelSvg(flatInput(date, london, 'placidus', null, 'off'))).not.toContain('fw-num');
  });
});
