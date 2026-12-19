import { describe, expect, it } from 'vitest';
import { requiredSpineQuiet } from '../src/geometry';
import { designPage, flowSection, newBook, para, textEl, tocEl } from '../src/model/defaults';
import { applyHouseStyle, HOUSE_STYLES } from '../src/model/houseStyles';
import { COVER_TEMPLATES, templateById, templateCtx } from '../src/model/templates';
import type { Book, DesignPage, PageEntry, TextElement } from '../src/model/types';
import { autoVolumes, balanceSplits, fullTitle, markVolume, maxVolumePages, splitBook, volumeRanges, type VolumeUnit } from '../src/model/volumes';
import { getProfile } from '../src/profiles';

const profile = getProfile('ylp-a4-hardback-portrait')!;
const u = (weight: number, preferStart = false, canStart = true): VolumeUnit => ({ weight, canStart, preferStart });
const loads = (units: VolumeUnit[], splits: number[]) => volumeRanges(splits, units.length).map(([a, b]) => units.slice(a, b).reduce((n, x) => n + x.weight, 0));

describe('choosing where volumes begin', () => {
  it('balances the volumes', () => {
    const units = Array.from({ length: 12 }, () => u(10));
    expect(balanceSplits(units, 2)).toEqual([6]);
    expect(balanceSplits(units, 3)).toEqual([4, 8]);
    expect(balanceSplits(units, 1)).toEqual([]);
  });

  it('handles uneven chapters', () => {
    const units = [u(50), u(10), u(10), u(10), u(10), u(10)];
    const s = balanceSplits(units, 2);
    expect(s).toEqual([1]);
    expect(Math.max(...loads(units, s))).toBe(50);
  });

  it('only begins a volume where it may', () => {
    const units = [u(10), u(10), u(10), u(10, false, false), u(10), u(10)];
    const s = balanceSplits(units, 2);
    expect(s).not.toContain(3);
    expect(s.length).toBe(1);
  });

  it('moves to the start of a part when it costs little', () => {
    const units = [u(10), u(10), u(10), u(10, true), u(10), u(10), u(10), u(10)];
    // Beginning at the part (30 / 50) would make one volume far longer: it stays even.
    expect(balanceSplits(units, 2)).toEqual([4]);
    // Here the part start (140 / 160) is within 8% of even (150 / 150): it moves.
    const near = Array.from({ length: 30 }, (_, i) => u(10, i === 14));
    expect(balanceSplits(near, 2)).toEqual([14]);
  });

  it('suggests the fewest volumes that fit', () => {
    const units = Array.from({ length: 30 }, () => u(30));
    const r = autoVolumes(units, (splits) => loads(units, splits).every((x) => x <= 350));
    expect(r.count).toBe(3);
    expect(loads(units, r.splits)).toEqual([300, 300, 300]);
  });

  it('keeps each volume under the printer gutter limit', () => {
    const max = maxVolumePages(profile);
    expect(requiredSpineQuiet(profile, max)).toBeLessThanOrEqual(profile.trim.w * 0.2);
    expect(requiredSpineQuiet(profile, max + 1)).toBeGreaterThan(profile.trim.w * 0.2);
  });
});

function longBook(): Book {
  const b = newBook({ profileId: profile.id, meta: { title: 'The Long Voyage', subtitle: '', author: 'A. Writer', publisher: '', year: '1851', isbn: '' } });
  applyHouseStyle(b, HOUSE_STYLES[0], profile);
  b.margins.inside = 20;
  const ctx = (side: 'left' | 'right') => templateCtx(b, profile, b.margins, side);
  const front: PageEntry[] = [
    designPage({ name: 'Half-title', role: 'half-title', matter: 'front', startOnRight: true, elements: templateById('half-title')!.build(ctx('right')).elements }),
    designPage({ name: 'Title page', role: 'title', matter: 'front', startOnRight: true, elements: templateById('title-page')!.build(ctx('right')).elements }),
    designPage({ name: 'Copyright', role: 'copyright', matter: 'front', elements: templateById('copyright')!.build(ctx('left')).elements }),
    designPage({ name: 'Dedication', role: 'dedication', matter: 'front', startOnRight: true, elements: [textEl({ x: 30, y: 60, w: 150, h: 20 }, para('For Ishmael'), 'subtitle')] }),
    designPage({ name: 'Contents', role: 'contents', matter: 'front', startOnRight: true, elements: [tocEl({ x: 20, y: 40, w: 170, h: 200 }, { range: { from: 0, count: 99 } })] }),
    flowSection({ title: 'Preface', role: 'preface', matter: 'front', markdown: 'Words.' }),
  ];
  const body: PageEntry[] = [];
  for (let p = 1; p <= 2; p++) {
    body.push(designPage({ name: `Part ${p}`, role: 'part', matter: 'body', startOnRight: true, tocTitle: `Part ${p}` }));
    for (let c = 1; c <= 10; c++) body.push(flowSection({ title: `Chapter ${(p - 1) * 10 + c}`, number: (p - 1) * 10 + c, role: 'chapter', matter: 'body', markdown: 'Text.' }));
  }
  const back: PageEntry[] = [flowSection({ title: 'Notes', role: 'notes', matter: 'back', markdown: 'Notes.' })];
  b.pages = [...front, ...body, ...back];
  b.cover = { spine: 10, ...COVER_TEMPLATES[0].build(b, profile, 10) };
  return b;
}

describe('making volume books', () => {
  const pagesOf = (e: PageEntry) => (e.type === 'flow' ? (e.role === 'chapter' ? 20 : 4) : 1);

  it('splits at the part, repeats the right front matter and carries chapter numbers on', () => {
    const b = longBook();
    const vols = splitBook(b, profile, [10], pagesOf);
    expect(vols.length).toBe(2);
    const [one, two] = vols;
    expect(one.id).not.toBe(b.id);
    expect(one.meta.volume).toEqual({ n: 1, of: 2 });
    expect(two.meta.volume).toEqual({ n: 2, of: 2 });
    const roles = (x: Book) => x.pages.map((e) => e.role);
    expect(roles(one).slice(0, 6)).toEqual(['half-title', 'title', 'copyright', 'dedication', 'contents', 'preface']);
    expect(roles(two).slice(0, 4)).toEqual(['half-title', 'title', 'copyright', 'contents']);
    expect(roles(two)[4]).toBe('part');
    expect(roles(one)).not.toContain('notes');
    expect(roles(two).at(-1)).toBe('notes');
    const chapters = (x: Book) => x.pages.filter((e) => e.type === 'flow' && e.role === 'chapter').map((e) => (e.type === 'flow' ? e.number : 0));
    expect(chapters(one)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    expect(chapters(two)[0]).toBe(11);
    // The original is untouched.
    expect(b.meta.volume).toBeUndefined();
    expect(b.pages.length).toBe(6 + 22 + 1);
  });

  it('puts the volume on the title page, copyright page, cover and spine', () => {
    const [, two] = splitBook(longBook(), profile, [10], pagesOf);
    const title = two.pages.find((e) => e.role === 'title') as DesignPage;
    const vol = title.elements.find((e) => e.type === 'text' && e.name === 'Volume') as TextElement;
    expect(vol.html).toContain('Volume II');
    const head = title.elements.find((e) => e.type === 'text' && e.styleId === 'title')!;
    const author = title.elements.find((e) => e.type === 'text' && e.html.includes('A. Writer'))!;
    expect(vol.y).toBeGreaterThanOrEqual(head.y + head.h);
    expect(author.y).toBeGreaterThanOrEqual(vol.y + vol.h);
    const copy = two.pages.find((e) => e.role === 'copyright') as DesignPage;
    expect(copy.elements.some((e) => e.type === 'text' && e.html.includes('Volume II of II'))).toBe(true);
    expect(two.cover.elements.some((e) => e.type === 'text' && e.name === 'Volume' && e.html.includes('Volume II'))).toBe(true);
    expect(two.cover.elements.find((e) => e.type === 'text' && e.name === 'Spine')!.type === 'text' && (two.cover.elements.find((e) => e.type === 'text' && e.name === 'Spine') as TextElement).html).toContain('Vol. II');
    expect(fullTitle(two.meta)).toBe('The Long Voyage, Volume II');
  });

  it('makes each volume its own contents, and widens the gutter with refitted pages', () => {
    const [one, two] = splitBook(longBook(), profile, [10], pagesOf);
    for (const v of [one, two]) {
      const toc = v.pages.filter((e) => e.role === 'contents');
      expect(toc.length).toBeGreaterThan(0);
      expect(v.pages.indexOf(toc[0])).toBeGreaterThan(v.pages.findIndex((e) => e.role === 'copyright'));
    }
    // About 210 pages a volume needs more than the 20 mm the book had.
    const need = requiredSpineQuiet(profile, 210);
    expect(one.margins.inside).toBeGreaterThanOrEqual(need);
    const title = one.pages.find((e) => e.role === 'title') as DesignPage;
    for (const el of title.elements) expect(el.x).toBeGreaterThanOrEqual(one.margins.inside - 0.01);
  });

  it('marks a single book as nothing special', () => {
    const b = longBook();
    markVolume(b, 1, 1);
    expect(fullTitle(b.meta)).toBe('The Long Voyage');
    expect(b.cover.elements.some((e) => e.type === 'text' && e.name === 'Volume')).toBe(false);
  });
});
