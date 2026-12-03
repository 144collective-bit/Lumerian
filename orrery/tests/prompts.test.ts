import { describe, it, expect } from 'vitest';
import { DECK, BODIES, SIGNS } from '../src/correspondences';
import { cardPrompt, eventPrompt, transitPrompt, journalPrompts } from '../src/prompts';
import { eventsFor } from '../src/compute';
import type { BodyId } from '../src/ephemeris';

describe('journal prompts', () => {
  it('every card has a question', () => {
    for (const c of DECK) {
      const p = cardPrompt(c);
      expect(p.startsWith(c.title + ': ')).toBe(true);
      expect(p.endsWith('?')).toBe(true);
      expect(p).not.toMatch(/undefined/);
    }
  });

  it('every sign change, station, lunation and eclipse in a year has a prompt', () => {
    const ev = eventsFor(Date.UTC(2026, 0, 1), 365, false);
    const kinds = new Set<string>();
    for (const e of ev) {
      const p = eventPrompt(e);
      if (e.kind !== 'aspect' || /square|trine|sextile|opposition|conjunction/.test(e.text)) expect(p, e.text).toBeTruthy();
      if (p) { expect(p).not.toMatch(/undefined/); expect(p.trim().endsWith('?')).toBe(true); kinds.add(e.kind); }
    }
    expect([...kinds].sort()).toEqual(['aspect', 'eclipse', 'ingress', 'lunation', 'station']);
  });

  it('reads well for the events it was written for', () => {
    expect(eventPrompt({ t: 0, kind: 'ingress', body: 'venus', glyphs: '', text: 'Venus enters Scorpio' }))
      .toBe('Venus enters Scorpio. Where in love and what you value do you want to go deeper?');
    expect(eventPrompt({ t: 0, kind: 'station', body: 'mercury', glyphs: '', text: 'Mercury turns retrograde in Sagittarius' }))
      .toBe('Mercury turns retrograde in Sagittarius. What in your thinking and conversations is asking to be revisited rather than pushed forward?');
    expect(transitPrompt({ t: 0, a: 'saturn', b: 'sun', angle: 90 }))
      .toBe('Saturn square your Sun: testing your sense of self. Where do you feel the pressure, and what would you do about it?');
  });

  it('every transit to every natal point has a prompt', () => {
    const transiting: BodyId[] = ['sun', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto', 'chiron'];
    const natal = [...Object.keys(BODIES).filter((id) => id !== 'earth'), 'asc', 'mc'];
    let n = 0;
    for (const a of transiting) for (const b of natal) for (const angle of [0, 60, 90, 120, 180]) {
      const p = transitPrompt({ t: 0, a, b, angle });
      if (p) { n++; expect(p).not.toMatch(/undefined/); }
    }
    expect(n).toBeGreaterThan(500);
  });

  it('puts the strongest event first and always ends with the Moon and the card', () => {
    const card = DECK[0], date = new Date(Date.UTC(2026, 11, 4, 12));
    const list = journalPrompts(date, [
      { t: 0, kind: 'aspect', body: 'mercury', glyphs: '', text: 'Mercury square Jupiter' },
      { t: 0, kind: 'ingress', body: 'venus', glyphs: '', text: 'Venus enters Scorpio' },
    ], [], card);
    expect(list[0]).toMatch(/^Venus enters Scorpio/);
    expect(list[1]).toMatch(/^Mercury square Jupiter/);
    expect(list[list.length - 2]).toMatch(/^The Moon is in (\w+)\./);
    expect(SIGNS.some((s) => list[list.length - 2].includes(s.name))).toBe(true);
    expect(list[list.length - 1]).toBe(cardPrompt(card));
  });
});

describe('sky aspect prompts', () => {
  it('pair two short areas of life', () => {
    expect(eventPrompt({ t: 0, kind: 'aspect', body: 'mars', glyphs: '', text: 'Mars square Uranus' }))
      .toBe('Mars square Uranus. Where are your drive and your freedom pulling against each other, and what would ease it?');
  });
});
