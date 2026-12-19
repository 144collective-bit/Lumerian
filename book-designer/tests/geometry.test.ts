import { describe, expect, it } from 'vitest';
import { coverGeometry, effectiveDpi, interiorMargins, interiorQuietRect, pixelsNeeded, requiredSpineQuiet } from '../src/geometry';
import { splitChapters, migrate } from '../src/model/migrate';
import { newBook } from '../src/model/defaults';
import { COVER_TEMPLATES, TEMPLATES, templateCtx } from '../src/model/templates';
import { getProfile, resolveProfile, sizePresets } from '../src/profiles';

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
    expect(ch[1].body).toContain('## Part');
    expect(ch[2].body.trim()).toBe('Second.');
  });
});

describe('page sizes', () => {
  it('keeps the printer board overhang on custom sizes', () => {
    const sq = resolveProfile(ylp.id, { w: 210, h: 210 });
    expect(sq.trim).toEqual({ w: 210, h: 210 });
    expect(sq.cover.board).toEqual({ w: 215, h: 216 });
    expect(sq.bleed).toBe(ylp.bleed);
    expect(resolveProfile(ylp.id, { w: 210, h: 297 })).toBe(ylp);
  });

  it('marks only the template size as verified', () => {
    expect(sizePresets.filter((s) => s.verified).map((s) => s.trim ?? ylp.trim)).toEqual([{ w: 210, h: 297 }]);
  });
});

describe('layouts', () => {
  const book = newBook({ profileId: ylp.id });
  const W = ylp.trim.w;
  const H = ylp.trim.h;
  const quietText = (els: { type: string; x: number; y: number; w: number; h: number }[], side: 'left' | 'right', offset = 0) =>
    els
      .filter((e) => e.type === 'text' || e.type === 'toc')
      .every((e) => {
        const x = e.x - offset;
        const spine = side === 'left' ? W - (x + e.w) : x;
        const outer = side === 'left' ? x : W - (x + e.w);
        return spine >= 7 - 0.01 && outer >= 5 - 0.01 && e.y >= 5 - 0.01 && H - (e.y + e.h) >= 5 - 0.01;
      });

  for (const t of TEMPLATES) {
    it(`“${t.name}” keeps text out of the quiet area`, () => {
      for (const side of t.spread ? (['left'] as const) : (['left', 'right'] as const)) {
        const r = t.build(templateCtx(book, ylp, book.margins, side));
        expect(quietText(r.elements, side)).toBe(true);
        if (t.spread) {
          expect(r.right).toBeTruthy();
          expect(quietText(r.right!.elements, 'right')).toBe(true);
        }
      }
    });
  }

  it('builds every cover with text inside the safe areas', () => {
    const g = coverGeometry(ylp, 10);
    const safes = [g.frontSafe, g.backSafe, g.spineSafe].map((r) => ({ ...r, x: r.x - 3, y: r.y - 3 }));
    for (const t of COVER_TEMPLATES) {
      const r = t.build(book, ylp, 10);
      for (const e of r.elements.filter((x) => x.type === 'text')) {
        const inside = safes.some((s) => e.x >= s.x - 0.3 && e.y >= s.y - 0.3 && e.x + e.w <= s.x + s.w + 0.3 && e.y + e.h <= s.y + s.h + 0.3);
        expect(inside, `${t.name}: ${e.name ?? e.id}`).toBe(true);
      }
    }
  });
});

describe('saved books', () => {
  it('converts a first-version project', () => {
    const b = migrate({ meta: { title: 'Old' }, text: '# One\n\nHello.\n\n# Two\n\nWorld.', matter: { titlePage: true } });
    expect(b.version).toBe(2);
    expect(b.meta.title).toBe('Old');
    expect(b.pages.filter((p) => p.type === 'flow').map((p) => (p.type === 'flow' ? p.title : ''))).toEqual(['One', 'Two']);
  });
});
