import { describe, it, expect } from 'vitest';
import { ELEMENTS, opposite, neighbours, courtRankOf, balanceOf, strongest, weakest, dayAlchemy, qualities, cardElement, meeting, dignities } from '../src/alchemy';
import { decanOf } from '../src/correspondences';
import { PRINCIPLE_ARTICLES } from '../src/guide/alchemy';
import { MAKERS, wheel, pickElement, connectionMap, dignityDemo, alchemyAct } from '../src/guide/alchemy-view';
import { resolve } from '../src/guide/index';

describe('the elements', () => {
  it('pairs opposites that share no quality, and neighbours that share one', () => {
    expect(opposite('Fire')).toBe('Water');
    expect(opposite('Air')).toBe('Earth');
    expect(neighbours('Fire').map((n) => n.to).sort()).toEqual(['Air', 'Earth']);
    expect(neighbours('Fire').find((n) => n.to === 'Air')!.keeps).toBe('heat');
    expect(qualities('Earth')).toBe('cold and dry');
  });
  it('gives each element its court rank (Knights fiery, Queens watery, Kings airy, Pages earthy)', () => {
    expect(ELEMENTS.map(courtRankOf)).toEqual([12, 14, 13, 11]);
  });
  it('weighs a chart by element', () => {
    const b = balanceOf([{ id: 'sun', lon: 5 }, { id: 'moon', lon: 95 }, { id: 'asc', lon: 100 }, { id: 'pluto', lon: 200 }]);
    expect(b.score.Fire).toBe(3); expect(b.score.Water).toBe(6); expect(b.score.Air).toBe(0.5); expect(b.score.Earth).toBe(0);
    expect(strongest(b)).toBe('Water'); expect(weakest(b)).toBe('Earth');
  });
  it('names the element of the day from the Moon', () => {
    const d = dayAlchemy(new Date('2026-12-05T12:00:00Z'));
    expect(ELEMENTS).toContain(d.element);
    expect(d.moonSign.element).toBe(d.element);
    expect(d.prompt.endsWith('?') || d.prompt.endsWith('.')).toBe(true);
  });
});

describe('the alchemy page', () => {
  it('draws the wheel with all four elements', () => {
    const html = wheel(new Date('2026-12-05T12:00:00Z'));
    for (const e of ELEMENTS) expect(html).toContain(`data-alc="el:${e}"`);
  });
  it('asks quiz questions with one right answer among distinct options', () => {
    for (const make of MAKERS) for (let k = 0; k < 60; k++) {
      const q = make();
      expect(new Set(q.options).size, q.options.join('|')).toBe(q.options.length);
      expect(q.options.length, q.ask).toBeGreaterThanOrEqual(3);
      expect(q.right).toBeGreaterThanOrEqual(0);
      expect(q.why.length).toBeGreaterThan(10);
    }
  });
});

describe('the elements of the cards', () => {
  it('gives each card its element', () => {
    expect(cardElement('wands-05')).toBe('Fire');
    expect(cardElement('cups-12')).toBe('Water');
    expect(cardElement('swords-01')).toBe('Air');
    expect(cardElement('pentacles-14')).toBe('Earth');
    expect(cardElement('major-00')).toBe('Air');   // the Fool, Aleph
    expect(cardElement('major-12')).toBe('Water'); // the Hanged Man, Mem
    expect(cardElement('major-20')).toBe('Fire');  // Judgement, Shin
    expect(cardElement('major-21')).toBe('Earth'); // the World
    expect(cardElement('major-04')).toBe('Fire');  // the Emperor, Aries
    expect(cardElement('major-17')).toBe('Air');   // the Star, Aquarius
    expect(cardElement('major-01')).toBeNull();    // the Magician, Mercury
  });
  it('meets elements as the Golden Dawn does', () => {
    expect(meeting('Fire', 'Fire')).toBe('same');
    expect(meeting('Fire', 'Air')).toBe('friendly');
    expect(meeting('Water', 'Earth')).toBe('friendly');
    expect(meeting('Fire', 'Earth')).toBe('neutral');
    expect(meeting('Air', 'Water')).toBe('neutral');
    expect(meeting('Fire', 'Water')).toBe('contrary');
    expect(meeting('Air', 'Earth')).toBe('contrary');
  });
  it('weighs each card by its neighbours', () => {
    const d = dignities(['cups-02', 'wands-03', 'cups-04']);
    expect(d[1].label).toBe('ill dignified');          // Fire between two Waters
    expect(d[0].label).toBe('weakened');               // one contrary neighbour
    expect(dignities(['wands-02', 'wands-03', 'swords-04'])[1].label).toBe('strongly dignified');
    expect(dignities(['wands-02', 'major-01'])[1].element).toBeNull();
    expect(dignities(['wands-02', 'major-01'])[0].label).toBe('neither helped nor hindered');
  });
});

describe('the metal pages', () => {
  const CARD = /(Two|Three|Four|Five|Six|Seven|Eight|Nine|Ten)( and (Two|Three|Four|Five|Six|Seven|Eight|Nine|Ten))? of (Wands|Cups|Swords|Pentacles)/g;
  const N: Record<string, number> = { Two: 2, Three: 3, Four: 4, Five: 5, Six: 6, Seven: 7, Eight: 8, Nine: 9, Ten: 10 };
  const PLANET: Record<string, string> = { lead: 'saturn', tin: 'jupiter', iron: 'mars', gold: 'sun', copper: 'venus', quicksilver: 'mercury', silver: 'moon' };
  it('names every decan its planet rules, and no other', () => {
    for (const [id, planet] of Object.entries(PLANET)) {
      const a = PRINCIPLE_ARTICLES.find((x) => x.id === id)!;
      const text = a.body.flatMap((b) => b.p).join(' '), sentence = text.slice(text.indexOf('decans of'));
      const named = new Set<string>();
      for (const m of sentence.slice(0, sentence.indexOf('.')).matchAll(CARD)) {
        for (const n of [m[1], m[3]].filter(Boolean)) named.add(`${m[4].toLowerCase()}-${String(N[n]).padStart(2, '0')}`);
      }
      const ruled = new Set(Array.from({ length: 36 }, (_, i) => decanOf(i * 10 + 5)).filter((d) => d.ruler === planet).map((d) => d.card.slug));
      expect([...named].sort(), id).toEqual([...ruled].sort());
    }
  });
});

describe('links to the wheel', () => {
  it('opens the wheel on the element a link names', () => {
    pickElement('water');
    expect(wheel(new Date(Date.UTC(2026, 0, 1)))).toContain('data-alc="el:Water" role="button" tabindex="0" aria-pressed="true"');
    pickElement('nonsense');
    expect(wheel(new Date(Date.UTC(2026, 0, 1)))).toContain('data-alc="el:Water" role="button" tabindex="0" aria-pressed="true"');
    pickElement('Fire');
  });
});

describe('the connection map, dignities by hand and the three lenses', () => {
  it('lights Mars’s two signs and their elements, and links its metal', () => {
    const html = connectionMap();
    expect(html).toContain('data-alc="map:p-sun"');
    const root = { querySelector: () => null } as unknown as HTMLElement;
    alchemyAct(root, 'map:p-mars', new Date());
    const after = connectionMap();
    expect(after).toContain('metals/iron');
    expect(after).toContain('signs/aries');
    expect(after).toContain('signs/scorpio');
    expect(after).toMatch(/class="mn sg on" data-alc="map:s-0"/);   // Aries
    expect(after).toMatch(/class="mn sg on" data-alc="map:s-7"/);   // Scorpio
    expect(after).not.toMatch(/class="mn sg on" data-alc="map:s-1"/);
  });
  it('scores the demo’s middle card', () => {
    expect(dignityDemo()).toContain('ill dignified'); // the Three of Wands between two Cups
  });
  it('gives each element and metal a lens in all three arts, with links that resolve', () => {
    for (const path of ['elements/fire', 'elements/water', 'metals/lead', 'metals/gold']) {
      const n = resolve(`alchemy/${path}`)!.node;
      expect(n.lenses, path).toBeTruthy();
      for (const k of ['astrology', 'tarot', 'alchemy'] as const) {
        expect(n.lenses![k].length, `${path} ${k}`).toBeGreaterThan(0);
        for (const [, p] of n.lenses![k]) if (p) expect(resolve(p), `${path} → ${p}`).toBeTruthy();
      }
    }
  });
});
