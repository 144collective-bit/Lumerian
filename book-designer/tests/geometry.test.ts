import { describe, expect, it } from 'vitest';
import { coverGeometry, effectiveDpi, interiorMargins, interiorQuietRect, pixelsNeeded, requiredSpineQuiet } from '../src/geometry';
import { splitChapters } from '../src/interior';
import { getProfile } from '../src/profiles';

const ylp = getProfile('ylp-a4-hardback');

describe('YouLovePrint A4 hardback cover', () => {
  it('matches the template flat size with the default 10 mm spine', () => {
    const g = coverGeometry(ylp, 10);
    expect(g.width).toBe(480);
    expect(g.height).toBe(343);
    // Template TrimBox: 8.5 pt (3 mm) inset, 474 × 337 mm.
    expect(g.trim).toEqual({ x: 3, y: 3, w: 474, h: 337 });
  });

  it('places back board, spine and front board side by side inside the wrap', () => {
    const g = coverGeometry(ylp, 10);
    expect(g.back).toEqual({ x: 20, y: 20, w: 215, h: 303 });
    expect(g.spineRect).toEqual({ x: 235, y: 20, w: 10, h: 303 });
    expect(g.front).toEqual({ x: 245, y: 20, w: 215, h: 303 });
    // 5 mm wraparound no-text zone plus 5 mm quiet area.
    expect(g.frontSafe).toEqual({ x: 255, y: 30, w: 195, h: 283 });
  });

  it('grows only in width as the spine widens', () => {
    const g = coverGeometry(ylp, 24.5);
    expect(g.width).toBe(494.5);
    expect(g.height).toBe(343);
  });
});

describe('YouLovePrint A4 hardback interior', () => {
  it('needs 7 mm from the spine plus 1 mm per 10 pages', () => {
    expect(requiredSpineQuiet(ylp, 0)).toBe(7);
    expect(requiredSpineQuiet(ylp, 9)).toBe(7);
    expect(requiredSpineQuiet(ylp, 10)).toBe(8);
    expect(requiredSpineQuiet(ylp, 125)).toBe(19);
  });

  it('mirrors the spine-side quiet area on left and right pages', () => {
    const left = interiorQuietRect(ylp, 'left', 0);
    const right = interiorQuietRect(ylp, 'right', 0);
    // Sheet is 216 × 303 with bleed; trim starts 3 mm in.
    expect(left).toEqual({ x: 8, y: 8, w: 198, h: 287 });
    expect(right).toEqual({ x: 10, y: 8, w: 198, h: 287 });
  });

  it('raises margins that fall inside the quiet area', () => {
    const { margins, raised } = interiorMargins(ylp, { top: 3, bottom: 20, outside: 4, inside: 10 }, 60);
    expect(margins).toEqual({ top: 5, bottom: 20, outside: 5, inside: 13 });
    expect(raised.sort()).toEqual(['inside', 'outside', 'top']);
  });
});

describe('images', () => {
  it('works out effective dpi for an image covering an area', () => {
    // A 300 dpi A4 image is 2480 × 3508 px.
    expect(Math.round(effectiveDpi(2480, 3508, 210, 297))).toBe(300);
    expect(pixelsNeeded(210, 297, 300)).toEqual({ w: 2481, h: 3508 });
  });
});

describe('manuscript', () => {
  it('splits chapters at level-one headings', () => {
    const ch = splitChapters('Opening words.\n\n# One\n\nFirst.\n\n## Part\n\nMore.\n\n# Two\nSecond.');
    expect(ch.map((c) => c.title)).toEqual(['', 'One', 'Two']);
    expect(ch[1].html).toContain('<h2>Part</h2>');
    expect(ch[2].html).toContain('<p>Second.</p>');
  });
});
