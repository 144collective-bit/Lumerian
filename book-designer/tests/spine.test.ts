import { describe, expect, it } from 'vitest';
import { coverGeometry } from '../src/geometry';
import { newBook } from '../src/model/defaults';
import { setSpine, syncSpine, spineBreakdown, spineFor, spineSpecOf, spineTextSize, wantedSpine } from '../src/model/spine';
import { COVER_TEMPLATES } from '../src/model/templates';
import type { Book, TextElement } from '../src/model/types';
import { getProfile } from '../src/profiles';

const profile = getProfile('ylp-a4-hardback');
const silk150 = { mode: 'auto' as const, paper: 'silk-150' };

describe('spine width from the page count', () => {
  it('adds the pages and the case', () => {
    const c = spineBreakdown(300, silk150, profile);
    expect(c.leaves).toBe(150);
    expect(c.block).toBe(18.3);
    expect(c.width).toBe(23.3);
  });

  it('counts an odd last page as a whole leaf ', () => {
    expect(spineBreakdown(301, silk150, profile).leaves).toBe(151);
    expect(spineFor(176, { mode: 'auto', paper: 'uncoated-80' }, profile)).toBe(13.8);
    expect(spineFor(177, { mode: 'auto', paper: 'uncoated-80' }, profile)).toBe(13.9);
  });

  it("agrees with the calculator on the printer's order page", () => {
    expect(spineFor(192, silk150, profile)).toBe(16.71);
    expect(spineFor(192, { mode: 'auto', paper: 'silk-170' }, profile)).toBe(18.25);
    expect(spineFor(400, { mode: 'auto', paper: 'custom', leafMm: 0.207 }, profile)).toBe(46.4);
  });

  it('never goes under the binding minimum', () => {
    const c = spineBreakdown(0, silk150, profile);
    expect(c.width).toBe(profile.cover.spineCalc.minimum);
  });

  it('takes a custom paper thickness', () => {
    expect(spineFor(200, { mode: 'auto', paper: 'custom', leafMm: 0.2 }, profile)).toBe(25);
  });

  it('stays automatic once the spine has moved off the default', () => {
    const b = newBook({ profileId: profile.id });
    expect(syncSpine(b, profile, 300)).toBe(true);
    expect(b.cover.spine).toBe(23.3);
    expect(spineSpecOf(b, profile).mode).toBe('auto');
    expect(syncSpine(b, profile, 300)).toBe(false);
    expect(syncSpine(b, profile, 200)).toBe(true);
    expect(b.cover.spine).toBe(17.2);
  });

  it('treats older books as fixed unless still at the default', () => {
    const b = newBook({ profileId: profile.id });
    expect(spineSpecOf(b, profile).mode).toBe('auto');
    b.cover.spine = 14;
    expect(spineSpecOf(b, profile).mode).toBe('fixed');
    expect(wantedSpine(b, profile, 300)).toBe(14);
    b.cover.spineSpec = { mode: 'auto', paper: 'silk-150' };
    expect(wantedSpine(b, profile, 300)).toBe(23.3);
  });
});

describe('re-fitting the cover', () => {
  const book = (): Book => {
    const b = newBook({ profileId: profile.id, meta: { title: 'Spines', subtitle: '', author: 'A. Writer', publisher: '', year: '2026', isbn: '' } });
    b.cover = { spine: 10, ...COVER_TEMPLATES.find((t) => t.id === 'classic')!.build(b, profile, 10) };
    return b;
  };

  it('moves the front, keeps the back and fits the spine lettering', () => {
    const b = book();
    const before = structuredClone(b.cover.elements);
    setSpine(b, profile, 25.5);
    expect(b.cover.spine).toBe(25.5);
    const g = coverGeometry(profile, 25.5);
    const spineX = g.spineRect.x - profile.bleed;
    b.cover.elements.forEach((el, i) => {
      const was = before[i];
      if (el.type === 'text' && el.name === 'Spine') {
        expect(el.x).toBeCloseTo(spineX);
        expect(el.w).toBeCloseTo(25.5);
        expect(el.sizePt).toBe(spineTextSize(25.5));
      } else if (was.x > spineX) expect(el.x).toBeCloseTo(was.x + 15.5);
      else expect(el.x).toBeCloseTo(was.x);
    });
    // A thin spine brings the lettering down so it still fits across.
    setSpine(b, profile, 6);
    const spine = b.cover.elements.find((e) => e.type === 'text' && e.name === 'Spine') as TextElement;
    expect(spine.sizePt).toBe(spineTextSize(6));
    expect(spine.w).toBeCloseTo(6);
  });

  it('stretches full-wrap art across the new spine', () => {
    const b = newBook({ profileId: profile.id });
    b.cover = { spine: 10, ...COVER_TEMPLATES.find((t) => t.id === 'wrap-art')!.build(b, profile, 10) };
    const wrap = b.cover.elements.find((e) => e.type === 'image')!;
    const w0 = wrap.w;
    setSpine(b, profile, 20);
    expect(b.cover.elements.find((e) => e.id === wrap.id)!.w).toBeCloseTo(w0 + 10);
  });

  it('keeps a hand-set lettering size when the spine grows', () => {
    const b = book();
    const spine = b.cover.elements.find((e) => e.type === 'text' && e.name === 'Spine') as TextElement;
    spine.sizePt = 9;
    setSpine(b, profile, 30);
    expect((b.cover.elements.find((e) => e.id === spine.id) as TextElement).sizePt).toBe(9);
  });
});
