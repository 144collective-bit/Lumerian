// The mission timeline's events: worked out from craft.json and the orbit index, so check them against the
// mission dates NASA and ESA publish.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { decodeCraft, type Body, type OrbitEntry } from '../src/astro/data';
import { craftEvents, span } from '../src/astro/timeline';

const read = (f: string) => JSON.parse(readFileSync(new URL(`../public/data/${f}`, import.meta.url), 'utf8'));
const craft = new Map<string, Body>(read('craft.json').craft.map((c: Parameters<typeof decodeCraft>[0]) => { const b = decodeCraft(c); return [b.id, b]; }));
const index: OrbitEntry[] = read('craft-orbits.json').orbits;
const day = (ms: number) => new Date(ms).toISOString().slice(0, 10);
const events = (id: string) => craftEvents(craft.get(id)!, index).map((e) => `${e.kind} ${e.body ?? ''} ${day(e.ms)}`.replace('  ', ' '));

describe('mission timeline', () => {
  it('lists MESSENGER from launch to impact, with its six flybys', () => {
    expect(events('messenger')).toEqual([
      'launch 2004-08-03', 'flyby earth 2005-08-02', 'flyby venus 2006-10-24', 'flyby venus 2007-06-05',
      'flyby mercury 2008-01-14', 'flyby mercury 2008-10-06', 'flyby mercury 2009-09-29',
      'arrive mercury 2011-03-18', 'end 2015-04-30',
    ]);
  });
  it('marks Dawn leaving Vesta for Ceres', () => {
    expect(events('dawn')).toEqual(['launch 2007-09-27', 'flyby mars 2009-02-18', 'arrive vesta 2011-07-16', 'leave vesta 2012-09-05', 'arrive ceres 2015-03-06']);
  });
  it('gives every orbiter its arrival date, not the start of its path', () => {
    for (const o of index) expect(o.arrive, `${o.craft} ${o.body}`).toBeGreaterThan(o.from);
    expect(events('juno-craft').filter((e) => e.startsWith('arrive'))).toEqual(['arrive jupiter 2016-07-05']);
    // Juno's pass of Jupiter on arrival is the arrival, so it is not marked twice
    expect(events('juno-craft').some((e) => e.startsWith('flyby jupiter'))).toBe(false);
  });
  it('keeps every event inside the span drawn', () => {
    for (const b of craft.values()) {
      const ev = craftEvents(b, index), [a, z] = span(ev, b, Date.parse('2026-12-07'));
      for (const e of ev) { expect(e.ms).toBeGreaterThan(a); expect(e.ms).toBeLessThan(z); }
    }
  });
});
