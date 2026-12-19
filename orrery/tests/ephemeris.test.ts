// Reference checks: if any of these move, the sky the app shows has changed.
import { describe, it, expect } from 'vitest';
import { geo, speed, aspects, planetaryHour, voidOfCourse, nextIngress, norm360, astro } from '../src/ephemeris';
import { buildChart, zonedToUtc, houseOf } from '../src/natal';
import { eventsFor, patterns, solarReturn } from '../src/compute';
import { decanOf, dignity, signOf, DECK } from '../src/correspondences';

const J2000 = new Date('2000-01-01T12:00:00Z');
const near = (got: number, want: number, tol: number) => expect(Math.abs(((got - want + 540) % 360) - 180), `${got} vs ${want}`).toBeLessThan(tol);

describe('positions', () => {
  it('matches the published J2000 sky', () => {
    near(geo('sun', J2000).lon, 280.37, 0.05);     // 10°22' Capricorn
    near(geo('moon', J2000).lon, 223.32, 0.1);     // 13°19' Scorpio
    near(geo('saturn', J2000).lon, 40.4, 0.1);     // 10°24' Taurus
    near(geo('pluto', J2000).lon, 251.45, 0.1);    // 11°27' Sagittarius
    near(geo('chiron', J2000).lon, 251.87, 0.2);   // 11°52' Sagittarius
  });
  it('knows retrogrades', () => {
    expect(speed('saturn', J2000)).toBeLessThan(0);
    expect(speed('sun', J2000)).toBeGreaterThan(0.9);
  });
  it('puts asteroids at opposition on the right days', () => {
    const elong = (id: 'ceres' | 'vesta', d: string) => norm360(geo(id, new Date(d)).lon - geo('sun', new Date(d)).lon);
    near(elong('ceres', '2025-10-02T12:00:00Z'), 180, 1);
    near(elong('vesta', '2025-05-02T12:00:00Z'), 180, 1);
  });
  it('keeps the true node within two degrees of the mean node', () => {
    const mean = geo('node', J2000).lon;
    astro.trueNode = true; const tru = geo('node', J2000).lon; astro.trueNode = false;
    near(tru, mean, 2); expect(tru).not.toBe(mean);
  });
  it('finds Pluto entering Pisces in March 2043', () => {
    const r = nextIngress('pluto', new Date('2042-06-01T00:00:00Z'))!;
    expect(r.sign).toBe(11); expect(r.date.toISOString().slice(0, 7)).toBe('2043-03');
  });
});

describe('charts', () => {
  const utc = zonedToUtc('2000-01-01', '12:00', 'Europe/London');
  const chart = buildChart({ id: 't', name: 't', date: '2000-01-01', time: '12:00', place: 'London', lat: 51.5, lon: -0.1278, tz: 'Europe/London', utc }, 'placidus');
  it('converts local time with daylight saving', () => {
    expect(new Date(zonedToUtc('1985-07-04', '09:30', 'America/New_York')).toISOString()).toBe('1985-07-04T13:30:00.000Z');
    expect(new Date(zonedToUtc('1985-01-04', '09:30', 'America/New_York')).toISOString()).toBe('1985-01-04T14:30:00.000Z');
  });
  it('gives the J2000 London angles', () => { near(chart.asc!, 24.0, 0.2); near(chart.mc!, 279.5, 0.2); });
  it('orders Placidus cusps and assigns houses', () => {
    for (let i = 0; i < 12; i++) expect(norm360(chart.cusps![(i + 1) % 12] - chart.cusps![i])).toBeLessThan(90);
    expect(houseOf(chart.asc! + 1, chart.cusps!)).toBe(1);
    expect(chart.placements.find((p) => p.id === 'sun')!.house).toBe(10);
  });
  it('falls back to whole signs in the polar summer', () => {
    const c = buildChart({ id: 'p', name: 'p', date: '1990-06-21', time: '03:00', place: 'Tromso', lat: 69.65, lon: 18.96, tz: 'Europe/Oslo', utc: zonedToUtc('1990-06-21', '03:00', 'Europe/Oslo') }, 'placidus');
    expect(c.system).toBe('whole'); expect(c.systemNote).toBeTruthy();
  });
});

describe('timing', () => {
  it('gives the right planetary hour', () => {
    const h = planetaryHour(new Date('2026-11-26T12:00:00Z'), 51.5, 0)!; // a Thursday, seventh hour of the day
    expect(h.dayRuler).toBe('jupiter'); expect(h.index).toBe(6); expect(h.hourRuler).toBe('saturn');
  });
  it('finds lunations, the solstice and stations', () => {
    const ev = eventsFor(Date.UTC(2026, 10, 29), 40);
    const has = (text: string, day: string) => ev.some((e) => e.text === text && new Date(e.t).toISOString().startsWith(day));
    expect(has('Sun enters Capricorn', '2026-12-21')).toBe(true);
    expect(has('New Moon in Sagittarius', '2026-12-09')).toBe(true);
    expect(has('Full Moon in Cancer', '2026-12-24')).toBe(true);
    expect(ev.some((e) => e.kind === 'station' && e.text.startsWith('Saturn turns direct'))).toBe(true);
  });
  it('reports the void-of-course Moon consistently', () => {
    const v = voidOfCourse(new Date('2026-11-26T12:00:00Z'))!;
    expect(v.ends.getTime()).toBeGreaterThan(Date.UTC(2026, 10, 26, 12));
    if (!v.voidNow) expect(v.begins!.getTime()).toBeLessThan(v.ends.getTime());
  });
  it('finds a solar return near the birthday', () => {
    const ms = solarReturn(280.37, Date.UTC(2027, 0, 1) - 4 * 86400000)!;
    expect(new Date(ms).toISOString().slice(0, 10)).toMatch(/^202[67]-(12-31|01-01)$/);
  });
});

describe('correspondences', () => {
  it('follows the Golden Dawn decans', () => {
    expect(decanOf(5).card.title).toBe('2 of Wands'); expect(decanOf(5).ruler).toBe('mars');
    expect(decanOf(355).card.title).toBe('10 of Cups'); expect(decanOf(355).ruler).toBe('mars');
    expect(decanOf(225).card.title).toBe('6 of Cups'); expect(decanOf(225).ruler).toBe('sun');
  });
  it('knows dignities', () => {
    expect(dignity('sun', 4)).toMatch(/^Domicile/); expect(dignity('saturn', 0)).toMatch(/^Fall/);
    expect(dignity('venus', 11)).toMatch(/^Exaltation/); expect(dignity('mars', 6)).toMatch(/^Detriment/);
    expect(signOf(359.9).name).toBe('Pisces');
  });
  it('has a full deck of 78 distinct cards', () => { expect(DECK.length).toBe(78); expect(new Set(DECK.map((c) => c.slug)).size).toBe(78); });
  it('recognises chart patterns', () => {
    const p = patterns([{ id: 'a', lon: 10 }, { id: 'b', lon: 130 }, { id: 'c', lon: 250 }, { id: 'd', lon: 190 }, { id: 'e', lon: 100 }]);
    expect(p.map((x) => x.name)).toEqual(expect.arrayContaining(['Grand trine', 'T-square']));
  });
  it('lists aspects tightest first', () => { const a = aspects(J2000); for (let i = 1; i < a.length; i++) expect(a[i].orb).toBeGreaterThanOrEqual(a[i - 1].orb); });
});

import { housesFor, HOUSE_SYSTEMS, arabicParts } from '../src/natal';
import { starHits, starLon, FIXED_STARS, declinations, parallels, midpoints } from '../src/tools';
import { declination, ayanamsa, setOrbs, DEFAULT_ORBS } from '../src/ephemeris';

describe('astrologer tools', () => {
  it('draws every house system with ordered cusps and shared angles', () => {
    for (const lat of [51.5, -33.9, 10]) for (const h of HOUSE_SYSTEMS) {
      const r = housesFor(J2000, lat, -0.13, h.id);
      for (let i = 0; i < 12; i++) expect(norm360(r.cusps[(i + 1) % 12] - r.cusps[i]), `${h.name} at ${lat}`).toBeLessThan(120);
      if (h.id !== 'whole') near(r.cusps[0], r.asc, 0.001);
      if (!['whole', 'equal'].includes(h.id)) near(r.cusps[9], r.mc, 0.001);
    }
  });
  it('makes the quadrant systems agree at the equator', () => {
    const p = housesFor(J2000, 0.01, 0, 'placidus').cusps;
    for (const id of ['koch', 'regiomontanus'] as const) housesFor(J2000, 0.01, 0, id).cusps.forEach((c, i) => near(c, p[i], 0.1));
  });
  it('shifts positions by the ayanamsa in the sidereal zodiac', () => {
    const trop = geo('sun', J2000).lon;
    astro.zodiac = 'lahiri';
    near(ayanamsa(J2000), 23.853, 0.01); near(geo('sun', J2000).lon, trop - 23.853, 0.01); near(housesFor(J2000, 51.5, -0.1278, 'placidus').asc, 0.15, 0.2);
    astro.zodiac = 'tropical';
    expect(ayanamsa(J2000)).toBe(0);
  });
  it('adds minor aspects only when asked and respects orbs', () => {
    const majors = aspects(J2000).length;
    astro.minor = true; expect(aspects(J2000).length).toBeGreaterThan(majors); astro.minor = false;
    setOrbs({ 0: 1, 60: 1, 90: 1, 120: 1, 180: 1 }); expect(aspects(J2000).length).toBeLessThan(majors); setOrbs(DEFAULT_ORBS);
    expect(aspects(J2000).length).toBe(majors);
  });
  it('computes the Arabic Parts for day and night', () => {
    const day = arabicParts(24, 280.4, 223.3);   // Sun above the horizon
    expect(day.day).toBe(true); near(day.fortune, 326.9, 0.01); near(day.spirit, 81.1, 0.01);
    const night = arabicParts(24, 100, 223.3);
    expect(night.day).toBe(false); near(night.fortune, 24 + 100 - 223.3, 0.01);
  });
  it('places fixed stars and finds conjunctions', () => {
    near(starLon(FIXED_STARS.find((s) => s.name === 'Regulus')!, new Date('2011-12-01')), 150.0, 0.05); // Regulus reached 0° Virgo in late 2011
    const hits = starHits([{ id: 'x', lon: 149.9 }], J2000);
    expect(hits[0].star).toBe('Regulus'); expect(hits[0].orb).toBeLessThan(0.1);
  });
  it('gives the Sun its solstice declination and flags parallels', () => {
    near(declination('sun', new Date('2026-12-21T20:50:00Z')), -23.436 + 360, 0.01);
    near(declination('sun', new Date('2026-03-20T14:46:00Z')), 0, 0.02);
    expect(parallels([{ id: 'sun', dec: 10, oob: false }, { id: 'moon', dec: -10.4, oob: false }])[0].contra).toBe(true);
    expect(declinations(J2000).length).toBe(11);
  });
  it('finds midpoints across the short arc', () => {
    const m = midpoints([{ id: 'a', lon: 350 }, { id: 'b', lon: 10 }, { id: 'c', lon: 90.5 }])[0];
    near(m.lon, 0, 0.001); expect(m.hits[0].id).toBe('c');
  });
});

import reference from './reference.json';

describe('against the Swiss Ephemeris', () => {
  // tests/reference.json holds house cusps computed with the Swiss Ephemeris for six births
  // spread over both hemispheres, and star longitudes derived from the star catalogue.
  for (const system of ['placidus', 'koch', 'regiomontanus', 'porphyry', 'equal'] as const) {
    it(`matches ${system} house cusps`, () => {
      for (const c of reference.houses) {
        const mine = housesFor(new Date(c.utc), c.lat, c.lon, system).cusps;
        mine.forEach((cusp, i) => near(cusp, c[system][i], 0.02));
      }
    });
  }
  // fixed stars are checked against the Swiss Ephemeris catalogue in accuracy.test.ts
});

import { existsSync } from 'node:fs';
import { courtOf, cardsForBody, cardsForSign, SIGNS, BODIES } from '../src/correspondences';

describe('tarot connections', () => {
  it('has an image for every card in the deck', () => { for (const c of DECK) { expect(existsSync(`public/tarot/${c.slug}.webp`), c.slug).toBe(true); expect(existsSync(`public/tarot/hd/${c.slug}.webp`), c.slug).toBe(true); } });
  it('gives the Golden Dawn trumps to the planets and signs', () => {
    const planet = { sun: 'The Sun', moon: 'The High Priestess', mercury: 'The Magician', venus: 'The Empress', mars: 'The Tower', jupiter: 'Wheel of Fortune', saturn: 'The World' };
    for (const [id, title] of Object.entries(planet)) expect(BODIES[id as 'sun'].card!.title).toBe(title);
    expect(SIGNS.map((s) => s.card.title)).toEqual(['The Emperor', 'The Hierophant', 'The Lovers', 'The Chariot', 'Strength', 'The Hermit', 'Justice', 'Death', 'Temperance', 'The Devil', 'The Star', 'The Moon']);
    expect(SIGNS[4].card.slug).toBe('major-08'); expect(SIGNS[6].card.slug).toBe('major-11'); // Strength VIII, Justice XI
  });
  it('assigns the court cards by Book T, 20° to 20°', () => {
    expect(courtOf(0).title).toBe('Queen of Wands'); expect(courtOf(19.9).title).toBe('Queen of Wands');
    expect(courtOf(20).title).toBe('King of Pentacles'); expect(courtOf(55).title).toBe('Knight of Swords');
    expect(courtOf(95).title).toBe('Queen of Cups'); expect(courtOf(125).title).toBe('King of Wands');
    expect(courtOf(245).title).toBe('Knight of Wands'); expect(courtOf(305).title).toBe('King of Swords');
    expect(courtOf(335).title).toBe('Knight of Cups'); expect(courtOf(355).title).toBe('Queen of Wands');
    // each court's first two decans share its suit; the first ten degrees belong to the suit before
    for (let s = 0; s < 12; s++) expect(courtOf(s * 30 + 25).slug.split('-')[0]).toBe(decanOf(((s + 1) % 12) * 30 + 5).card.slug.split('-')[0]);
  });
  it('lists every card a planet is tied to', () => {
    const mars = cardsForBody('mars', 5).map((l) => `${l.role}: ${l.card.title}`);
    expect(mars).toEqual(expect.arrayContaining(['Mars’s trump: The Tower', 'In Aries now: The Emperor', 'Rules Aries: The Emperor', 'Rules Scorpio: Death', 'Exalted in Capricorn: The Devil',
      'Court card of this degree: Queen of Wands', 'Rules the first decan of Aries: 2 of Wands', 'Rules the third decan of Pisces: 10 of Cups']));
    // the 36 decans are shared out among the seven classical planets
    const decans = (['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn'] as const).map((id) => cardsForBody(id, null).filter((l) => l.role.startsWith('Rules the')).length);
    expect(decans.reduce((a, b) => a + b)).toBe(36); expect(Math.max(...decans)).toBe(6); expect(Math.min(...decans)).toBe(5);
    expect(cardsForBody('chiron', 100).map((l) => l.card.title)).toEqual(['The Chariot', '3 of Cups', 'Queen of Cups']) // 10° Cancer: second decan;
  });
  it('lists every card a sign is tied to', () => {
    const leo = cardsForSign(4).map((l) => `${l.role}: ${l.card.title}`);
    expect(leo).toEqual(['Leo’s trump: Strength', 'Ruler: Sun: The Sun', 'First decan, 0°–10°: 5 of Wands', 'Second decan, 10°–20°: 6 of Wands', 'Third decan, 20°–30°: 7 of Wands',
      'Court card, 0°–20°: King of Wands', 'Court card, 20°–30°: Knight of Pentacles', 'Element of Fire: Judgement', 'Root of Fire: Ace of Wands']);
    expect(cardsForSign(7).map((l) => l.card.title)).toEqual(expect.arrayContaining(['Death', 'The Tower', 'Judgement', 'The Hanged Man', 'Ace of Cups']));
  });
});

import { cardInfo, PATHS, SEPHIROTH } from '../src/cards';
import { tarotOpts } from '../src/correspondences';

describe('the deck in depth', () => {
  it('describes all 78 cards', () => {
    for (const c of DECK) { const i = cardInfo(c.slug); expect(i.upright.length, c.slug).toBeGreaterThan(5); expect(i.reversed.length, c.slug).toBeGreaterThan(5); expect(i.attribution, c.slug).toBeTruthy(); }
  });
  it('places the trumps on the paths of the Tree', () => {
    expect(PATHS.length).toBe(22); expect(SEPHIROTH.length).toBe(10);
    const tower = cardInfo('major-16'); expect(tower.kind).toBe('planet'); expect(tower.body).toBe('mars'); expect(tower.path!.letter).toBe('Peh'); expect(tower.path!.path).toBe(27);
    expect(cardInfo('major-00').path!.letter).toBe('Aleph'); expect(cardInfo('major-21').path!.letter).toBe('Tau');
    expect(cardInfo('major-08').sign).toBe(4); expect(cardInfo('major-11').sign).toBe(6);
    expect(new Set(PATHS.map((p) => `${Math.min(p.from, p.to)}-${Math.max(p.from, p.to)}`)).size).toBe(22);
  });
  it('agrees with the decan table for every numbered card', () => {
    for (let d = 0; d < 36; d++) { const card = decanOf(d * 10 + 5).card, i = cardInfo(card.slug); expect(i.decan, card.slug).toBe(d); expect(i.body).toBe(decanOf(d * 10 + 5).ruler); }
    expect(cardInfo('cups-06').attribution).toBe('Sun in Scorpio: second decan, 10°–20°');
    expect(cardInfo('wands-10').sephirah!.name).toBe('Malkuth'); expect(cardInfo('swords-01').sephirah!.name).toBe('Kether');
  });
  it('places the court cards, under either convention', () => {
    expect(cardInfo('wands-13').attribution).toBe('20° Pisces to 20° Aries');
    expect(cardInfo('pentacles-14').attribution).toBe('20° Aries to 20° Taurus'); expect(cardInfo('swords-12').attribution).toBe('20° Taurus to 20° Gemini');
    for (const c of DECK.filter((x) => /^(wands|cups|swords|pentacles)-(12|13|14)$/.test(x.slug))) { const i = cardInfo(c.slug); expect(courtOf(i.range![0] + 15).slug, c.slug).toBe(c.slug); }
    tarotOpts.knightsFixed = true;
    expect(courtOf(25).title).toBe('Knight of Pentacles'); expect(cardInfo('pentacles-12').attribution).toBe('20° Aries to 20° Taurus'); expect(courtOf(0).title).toBe('Queen of Wands');
    tarotOpts.knightsFixed = false;
  });
});

import { moonInfo } from '../src/ephemeris';
describe('moon phase names', () => {
  it('names the phase by where the Moon is in its cycle', () => {
    expect(moonInfo(new Date('2026-12-09T00:52:00Z')).name).toBe('New Moon');
    expect(moonInfo(new Date('2026-12-24T01:28:00Z')).name).toBe('Full Moon');
    expect(moonInfo(new Date('2026-11-29T12:00:00Z')).name).toBe('Waning Gibbous');
    expect(moonInfo(new Date('2026-12-13T12:00:00Z')).name).toBe('Waxing Crescent');
    expect(moonInfo(new Date('2026-12-28T12:00:00Z')).name).toBe('Waning Gibbous');
  });
});

describe('why each card is connected', () => {
  it('explains a planet’s cards in terms of the planet', () => {
    const mars = Object.fromEntries(cardsForBody('mars', 151.43).map((l) => [l.role, l.why]));
    expect(mars['Mars’s trump']).toBe('The Tower is Mars’s own card: the Golden Dawn assigns this trump to the planet Mars.');
    expect(mars['In Virgo now']).toContain('Mars is at 1°25′ Virgo. The Hermit is the trump of Virgo');
    expect(mars['First decan of Virgo now']).toBe('The 8 of Pentacles is the Sun in Virgo: the first decan, 0°–10° Virgo, which the Sun rules. Mars at 1°25′ Virgo is passing through those degrees now.');
    expect(mars['Court card of this degree']).toBe('The Knight of Pentacles governs 20° Leo to 20° Virgo. Mars at 1°25′ Virgo falls inside that span.');
    expect(mars['Rules the third decan of Pisces']).toBe('The 10 of Cups is Mars in Pisces: the third decan, 20°–30° Pisces, which Mars rules.');
    expect(mars['Exalted in Capricorn']).toContain('Mars is exalted in Capricorn');
    expect(cardsForBody('sun', 247.6)[1].why).toContain('The Sun is at 7°36′ Sagittarius');
    expect(cardsForBody('pluto', 303.5)[0].why).toContain('Modern practice gives Judgement to Pluto');
  });
  it('explains a sign’s cards in terms of the sign', () => {
    const sco = Object.fromEntries(cardsForSign(7).map((l) => [l.role, l.why]));
    expect(sco['Second decan, 10°–20°']).toBe('The 6 of Cups is the Sun in Scorpio: the second decan, 10°–20° Scorpio, which the Sun rules.');
    expect(sco['Court card, 20°–30°']).toBe('The Knight of Wands governs 20° Scorpio to 20° Sagittarius, so it holds the last ten degrees of Scorpio.');
    expect(sco['Element of Water']).toContain('Scorpio is a Water sign');
    expect(cardsForSign(4)[1].why).toBe('The Sun rules Leo, and The Sun is the Sun’s trump.');
    for (let i = 0; i < 12; i++) for (const l of cardsForSign(i)) expect(l.why.length, l.role).toBeGreaterThan(30);
  });
});

import { tiesOf } from '../src/correspondences';
describe('a card seen from its own side', () => {
  it('leads with the defining attribution', () => {
    expect(tiesOf('major-04', {})[0]).toMatchObject({ sign: 0, role: 'Aries’s trump' });
    expect(tiesOf('major-16', { mars: undefined })[0]).toMatchObject({ body: 'mars' });
    expect(tiesOf('pentacles-08', { sun: undefined })[0].why).toContain('The 8 of Pentacles is the Sun in Virgo');
    expect(tiesOf('major-00', { uranus: undefined }).map((t) => t.sign ?? t.body)).toEqual(['uranus', 2, 6, 10, 10]);
  });
  it('marks the planets standing on the card now', () => {
    const live = tiesOf('major-09', { mars: 151.43, sun: 247.6, mercury: undefined }).filter((t) => t.live);
    expect(live.map((t) => t.body)).toEqual(['mars']);
    expect(tiesOf('pentacles-12', { mars: 151.43 }).some((t) => t.live && t.role === 'Court card of this degree')).toBe(true);
  });
  it('never repeats a reason', () => {
    for (const slug of ['major-04', 'wands-02', 'cups-13', 'swords-01']) { const w = tiesOf(slug, { sun: 10, mars: 20 }).map((t) => t.why); expect(new Set(w).size).toBe(w.length); expect(w.length).toBeGreaterThan(0); }
  });
});

import { pathWhy, sephirahWhy, treeWhy, cardInfo as ci } from '../src/cards';
describe('the Tree of Life explains itself', () => {
  it('ties each path to its letter', () => {
    expect(pathWhy(4)).toBe('Path 15 joins Chokmah (Wisdom) and Tiphareth (Beauty) and carries the Hebrew letter Heh. Heh is one of the twelve simple letters, which belong to the twelve signs. Heh is Aries, so The Emperor, the trump of Aries, lies on this path.');
    expect(pathWhy(16)).toContain('Peh is Mars, so The Tower, Mars’s trump');
    expect(pathWhy(19)).toContain('Resh is the Sun, so The Sun, the Sun’s trump');
    expect(pathWhy(0)).toContain('Aleph is Air, so The Fool, the trump of elemental Air, lies on this path. Modern practice also gives this trump to Uranus.');
    const kinds = Array.from({ length: 22 }, (_, n) => (/double/.test(pathWhy(n)) ? 'd' : /simple/.test(pathWhy(n)) ? 's' : 'm')).join('');
    expect(kinds.split('d').length - 1).toBe(7); expect(kinds.split('s').length - 1).toBe(12);
  });
  it('places planets and cards on the spheres', () => {
    expect(sephirahWhy(5)).toContain('Mars takes its place here. The four Fives belong to it.');
    expect(sephirahWhy(1)).toContain('The four Aces belong to it, as the roots of the four elements.');
    expect(sephirahWhy(6)).toContain('So do the four Kings');
    expect(treeWhy(ci('pentacles-08'))).toBe('The number cards follow the ten spheres in order, so every Eight belongs to Hod (Splendour), the eighth sphere. Pentacles are the suit of Assiah, the world of action.');
    expect(treeWhy(ci('swords-06'))).toContain('every Six belongs to Tiphareth');
    expect(treeWhy(ci('cups-01'))).toContain('every Ace belongs to Kether');
    expect(treeWhy(ci('cups-13'))).toContain('Queens, the watery part of each suit, belong to Binah');
    expect(treeWhy(ci('wands-14'))).toContain('Kings here stand for the Golden Dawn’s Princes, the airy part of each suit, and belong to Tiphareth');
    expect(treeWhy(ci('wands-12'))).toContain('Knights, the fiery part of each suit, belong to Chokmah');
  });
});

import { BODY_TEXT, SIGN_TEXT, cardText, cardTextReversed } from '../src/lore';
import { DECK as FULL_DECK } from '../src/correspondences';
describe('the longer descriptions', () => {
  it('cover every body, sign and card', () => {
    for (const id of Object.keys(BODIES)) expect(BODY_TEXT[id as keyof typeof BODY_TEXT]?.length, id).toBeGreaterThan(120);
    expect(SIGN_TEXT).toHaveLength(12);
    SIGNS.forEach((s, i) => expect(SIGN_TEXT[i].startsWith(s.name), s.name).toBe(true));
    expect(FULL_DECK).toHaveLength(78);
    for (const c of FULL_DECK) { const r = cardTextReversed(c.slug); expect(r.startsWith('Reversed, '), c.slug).toBe(true); expect(r, c.slug).toContain(c.title.replace(/^(\d+) of /, (_, n) => ['', '', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'][Number(n)] + ' of ')); }
    for (const c of FULL_DECK) { const t = cardText(c.slug); expect(t.length, c.slug).toBeGreaterThan(80); expect(t, c.slug).toContain(c.title.replace(/^(\d+) of /, (_, n) => ['', '', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'][Number(n)] + ' of ')); }
  });
});

import { exactTime } from '../src/panel';
describe('when an aspect is exact', () => {
  it('agrees with the sky calendar', () => {
    const from = Date.UTC(2026, 10, 29), ev = eventsFor(from, 3).find((e) => e.kind === 'aspect' && /Sun trine Saturn/.test(e.text))!;
    expect(ev).toBeTruthy();
    const fwd = exactTime('sun', 'saturn', 120, new Date(from), true)!, back = exactTime('sun', 'saturn', 120, new Date(from + 3 * 864e5), false)!;
    expect(Math.abs(fwd - ev.t)).toBeLessThan(10 * 60e3);
    expect(Math.abs(back - ev.t)).toBeLessThan(10 * 60e3);
  });
});

import { transitReading, TRANSIT_BRINGS, NATAL_MEANS } from '../src/lore';
describe('transit readings', () => {
  it('exist for every transiting body, natal point and major aspect', () => {
    for (const b of Object.keys(TRANSIT_BRINGS)) for (const n of Object.keys(NATAL_MEANS)) for (const a of [0, 60, 90, 120, 180]) {
      const r = transitReading(b, n, a)!;
      expect(r.headline.length, `${b} ${n} ${a}`).toBeGreaterThan(8);
      expect(r.text).not.toMatch(/undefined|\s\s|\.\./);
    }
    expect(transitReading('saturn', 'sun', 90)!.text).toBe('Saturn brings limits, responsibility, delay and the demand to make things real. Here it presses against your sense of self, your vitality and what you are here to do, creating friction that asks for a decision or an effort. The pressure is uncomfortable but productive: act rather than wait. Saturn’s transits work over months, often in three passes; what is built under them lasts.');
    expect(transitReading('jupiter', 'venus', 120)!.headline).toBe('Expanding your relationships');
  });
});

import { exactWhen } from '../src/panel';
describe('when a transit is exact', () => {
  it('finds conjunctions and oppositions, which the unsigned separation never crosses', () => {
    const now = Date.UTC(2026, 11, 5);
    for (const [body, ahead, angle] of [['sun', 3, 0], ['sun', 9, 180], ['moon', 1.2, 0], ['moon', 2.5, 180], ['mars', 6, 0], ['pluto', 40, 90], ['saturn', 12, 120]] as const) {
      const target = now + ahead * 864e5, nl = ((geo(body, new Date(target)).lon - angle) % 360 + 360) % 360;
      const t = exactWhen((ms) => geo(body, new Date(ms)).lon - nl, angle, body === 'moon', new Date(now), true);
      expect(t, `${body} ${angle}`).not.toBeNull();
      expect(Math.abs(t! - target) / 3600000, `${body} ${angle}`).toBeLessThan(body === 'pluto' || body === 'saturn' ? 48 : 1);
    }
  });
});
