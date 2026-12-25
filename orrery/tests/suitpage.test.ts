import { describe, it, expect } from 'vitest';
import { SUIT_TEXT, slugsOf } from '../src/deck/suitText';
import { DOORS } from '../src/deck/doors';
import { DECK } from '../src/correspondences';
import { UNITS, SAY_ALL } from '../src/learn/course';

describe('the opening pages of the suits', () => {
  it('has one for every door', () => expect(Object.keys(SUIT_TEXT).sort()).toEqual(DOORS.map((d) => d.id).sort()));
  for (const [id, t] of Object.entries(SUIT_TEXT)) {
    it(`${id}: the story shows every card once, in order, each with its caption`, () => {
      const told = t.beats.flatMap((b) => slugsOf(id, b.from, b.to));
      expect(told).toEqual(DECK.map((c) => c.slug).filter((s) => s.startsWith(`${id}-`)));
      for (const s of told) expect(SAY_ALL[s], s).toBeTruthy();
    });
    it(`${id}: has six facts and units that exist`, () => { expect(t.facts).toHaveLength(6); for (const u of t.units) expect(UNITS.some((x) => x.id === u)).toBe(true); });
  }
});
