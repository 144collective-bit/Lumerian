// The bodies that can be examined up close: every one drawn from an image of its surface, in order outward
// from the Sun, each planet followed by its moons. One line about each, and the live line under it.
import * as A from 'astronomy-engine';
import { byId, type Body } from '../data';

export const ORDER = [
  'sun', 'mercury', 'venus', 'earth', 'moon', 'mars', 'vesta', 'ceres',
  'jupiter', 'io', 'europa', 'ganymede', 'callisto',
  'saturn', 'enceladus', 'tethys', 'dione', 'rhea', 'titan', 'iapetus',
  'uranus', 'neptune', 'triton', 'pluto', 'charon',
] as const;
export type ExamineId = (typeof ORDER)[number];

export const LEDE: Record<ExamineId, string> = {
  sun: 'The star at the centre, holding almost all of the mass in the solar system.',
  mercury: 'The smallest planet and the closest to the Sun; its year lasts 88 days.',
  venus: 'The hottest planet, under clouds of sulfuric acid. It spins backwards, and more slowly than it orbits.',
  earth: 'Our home, and the only world known to hold life and liquid water on its surface.',
  moon: 'Earth’s companion, always turning the same face towards us.',
  mars: 'The red desert world, home to Olympus Mons, the tallest volcano known.',
  vesta: 'The brightest asteroid seen from Earth, with a crater at its south pole nearly as wide as Vesta itself.',
  ceres: 'The largest body in the asteroid belt, and the only dwarf planet in the inner solar system.',
  jupiter: 'The largest planet, more than twice the mass of all the others together. Its Great Red Spot is a storm wider than Earth.',
  io: 'The most volcanically active world known, kneaded by Jupiter’s tides.',
  europa: 'A shell of ice over a global salt-water ocean, one of the likeliest places to look for life.',
  ganymede: 'The largest moon in the solar system, wider than the planet Mercury.',
  callisto: 'One of the most heavily cratered surfaces known, little changed for billions of years.',
  saturn: 'The ringed planet, so light for its size that its average density is less than water’s.',
  enceladus: 'A small icy moon that sprays its hidden ocean into space from cracks near its south pole.',
  tethys: 'An icy moon marked by Odysseus, a crater about two fifths as wide as Tethys itself.',
  dione: 'An icy moon streaked with bright cliffs of ice, once thought to be frost.',
  rhea: 'Saturn’s second-largest moon, a cold ball of ice and rock.',
  titan: 'The only moon with a thick atmosphere, and the only world besides Earth with lakes and seas on its surface.',
  iapetus: 'A two-toned moon, one side dark as coal and the other bright as snow, with a ridge along its equator.',
  uranus: 'An ice giant tipped on its side, rolling round the Sun once every 84 years.',
  neptune: 'The farthest planet, with the fastest winds measured in the solar system.',
  triton: 'A moon that orbits backwards, probably captured from the Kuiper belt, with plumes of nitrogen.',
  pluto: 'A dwarf planet of the Kuiper belt, with a vast heart-shaped plain of nitrogen ice.',
  charon: 'Pluto’s largest moon, half its width. The two keep the same faces turned to each other.',
};

/** The entry in the astrology guide (the orrery's own page), where there is one. */
export const GUIDE: Partial<Record<ExamineId, string>> = {
  sun: 'planets/sun', moon: 'planets/moon', mercury: 'planets/mercury', venus: 'planets/venus', mars: 'planets/mars',
  jupiter: 'planets/jupiter', saturn: 'planets/saturn', uranus: 'planets/uranus', neptune: 'planets/neptune', pluto: 'planets/pluto',
  ceres: 'planets/asteroids', vesta: 'planets/asteroids',
};

const PARENT_NAME: Record<string, string> = { earth: 'Earth', jupiter: 'Jupiter', saturn: 'Saturn', neptune: 'Neptune', pluto: 'Pluto' };

export function eyebrow(b: Body): string {
  if (b.id === 'moon') return 'Earth’s moon';
  if (b.kind === 'moon') return `Moon of ${PARENT_NAME[b.parent ?? ''] ?? b.parent}`;
  return ({ star: 'Star', planet: 'Planet', dwarf: 'Dwarf planet', asteroid: 'Asteroid' } as Record<string, string>)[b.kind] ?? b.kind;
}

const SIGNS = ['Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo', 'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces'];
const GLYPH = ['♈', '♉', '♊', '♋', '♌', '♍', '♎', '♏', '♐', '♑', '♒', '♓'];
const ENGINE: Record<string, A.Body> = {
  sun: A.Body.Sun, moon: A.Body.Moon, mercury: A.Body.Mercury, venus: A.Body.Venus, mars: A.Body.Mars, jupiter: A.Body.Jupiter,
  saturn: A.Body.Saturn, uranus: A.Body.Uranus, neptune: A.Body.Neptune, pluto: A.Body.Pluto,
};
const sign = (lon: number) => { const k = Math.floor((((lon % 360) + 360) % 360) / 30); return `<span class="ex-glyph">${GLYPH[k]}︎</span> ${SIGNS[k]}`; };
const au = (v: number) => (v < 0.1 ? `${Math.round(v * 149597870.7).toLocaleString('en-GB')} km` : `${v.toFixed(v < 10 ? 2 : 1)} au`);

/** Where it is in the zodiac today, and how far from us: the line that ties the body to the chart. */
export function liveLine(id: ExamineId, when = new Date()): string {
  const geo = (e: A.Body) => { const v = A.GeoVector(e, when, true); return { lon: A.Ecliptic(v).elon, d: v.Length() }; };
  if (id === 'earth') return `Seen from here, the Sun is in ${sign(geo(A.Body.Sun).lon)} today`;
  const own = ENGINE[id];
  if (own !== undefined) { const g = geo(own); return `Now in ${sign(g.lon)} · ${au(g.d)} from Earth`; }
  const b = byId.get(id), host = b?.parent && ENGINE[b.parent];
  if (host !== undefined && host) { const g = geo(host); return `With ${PARENT_NAME[b!.parent!]} in ${sign(g.lon)} · ${au(g.d)} from Earth`; }
  return 'Orbits the Sun between Mars and Jupiter, in the main asteroid belt';
}
