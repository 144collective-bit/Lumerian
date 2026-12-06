// The home page's daily readout, worked out from the real sky: the strongest transits to your chart, the
// Moon's passage through your houses, and a forecast for your Sun sign from the day's planets and aspects.
import { geo, aspects, moonInfo, type BodyId } from './ephemeris';
import { SIGNS, BODIES, signOf, type Sign } from './correspondences';
import { transitAspects, houseOf, type Chart, type ChartAspect } from './natal';
import { transitReading, TRANSIT_BRINGS } from './lore';
import { meeting, ELEMENT_LORE } from './alchemy';
import { aspectMeaning } from './aspect-key';

/** What each house is about, for a line of text. */
export const HOUSE_TOPIC = ['', 'yourself, your body and how you come across', 'money, possessions and what you value', 'conversations, errands, siblings and neighbours',
  'home, family and your roots', 'pleasure, romance, creativity and play', 'work, health and daily routines', 'partners and one-to-one relationships',
  'shared resources, intimacy and change', 'travel, study and the bigger picture', 'career, ambition and your public face', 'friends, groups and your hopes', 'rest, solitude and what goes on behind the scenes'];
/** What the Moon asks for in each house: a few words to follow "a day for". */
const MOON_DAY = ['', 'tending to yourself and how you feel in your body', 'sorting out money and enjoying what you have', 'talking, writing and getting about locally',
  'home, family and a little nesting', 'fun, creativity and following your heart', 'catching up on tasks and looking after your health', 'time with a partner or close friend',
  'deep conversations and letting go of what you no longer need', 'learning something new or seeing further', 'your work and how you are seen', 'friends, groups and plans for the future', 'rest, reflection and time alone'];
export const ordinal = (n: number) => `${n}${['th', 'st', 'nd', 'rd'][n % 10 > 3 || [11, 12, 13].includes(n % 100) ? 0 : n % 10]}`;
/** A natal point's name, for text. */
export const pointName = (id: string) => (id === 'asc' ? 'Ascendant' : id === 'mc' ? 'Midheaven' : BODIES[id as BodyId]?.name ?? id);
const theName = (id: BodyId) => (id === 'sun' || id === 'moon' ? `the ${BODIES[id].name}` : BODIES[id].name);
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
const ASPECT_VERB: Record<number, string> = { 0: 'meets', 60: 'sextiles', 90: 'squares', 120: 'trines', 180: 'opposes' };

/** How much a transit counts today: the slower and closer, the more; the Moon's are brief. */
const WEIGHT: Partial<Record<BodyId, number>> = { moon: 0.55, sun: 1, mercury: 0.9, venus: 0.95, mars: 1.05, jupiter: 1.15, saturn: 1.25, uranus: 1.15, neptune: 1.1, pluto: 1.15, chiron: 0.8 };
const POINT: Record<string, number> = { sun: 1.2, moon: 1.15, asc: 1.1, mc: 1.05 };
export interface DayTransit { a: ChartAspect; score: number; headline: string; text: string }
/** Today's transits to the chart, strongest first, each with its reading. */
export function dayTransits(chart: Chart, date: Date): DayTransit[] {
  return transitAspects(chart, date).aspects
    .filter((x) => !x.type.minor && WEIGHT[x.a as BodyId])
    .map((x) => {
      const r = transitReading(x.a, x.b, x.type.angle);
      const score = (WEIGHT[x.a as BodyId] ?? 1) * (POINT[x.b] ?? 1) * (1 - x.orb / (x.type.orb * (x.a === 'moon' ? 0.35 : 0.5)));
      return r ? { a: x, score, headline: r.headline, text: r.text } : null;
    })
    .filter((x): x is DayTransit => !!x && x.score > 0)
    .sort((p, q) => q.score - p.score);
}

/** The house a longitude falls in: the chart's own houses, or (no birth time) whole signs counted from the Sun's sign. */
function houseIn(lon: number, chart: Chart): { n: number; solar: boolean } {
  if (chart.cusps) return { n: houseOf(lon, chart.cusps), solar: false };
  const sun = chart.placements.find((p) => p.id === 'sun')!.lon;
  return { n: ((Math.floor(lon / 30) - Math.floor(sun / 30) + 12) % 12) + 1, solar: true };
}
export interface MoonDay { sign: Sign; phase: string; house: number; solar: boolean; text: string; illum: number }
/** Where the Moon is passing through the chart today, and what that asks for. */
export function moonDay(chart: Chart, date: Date): MoonDay {
  const lon = geo('moon', date).lon, sign = signOf(lon), m = moonInfo(date), h = houseIn(lon, chart);
  const text = `The Moon is in ${sign.name}, passing through your ${ordinal(h.n)} ${h.solar ? 'solar ' : ''}house of ${HOUSE_TOPIC[h.n]}: a day for ${MOON_DAY[h.n]}. ${m.name}${m.angle < 180 ? ', growing' : ', waning'}: ${m.angle < 180 ? 'a time to build and begin' : 'a time to finish, sort and release'}.`;
  return { sign, phase: m.name, house: h.n, solar: h.solar, text, illum: m.illum };
}

/** The solar house a longitude falls in for a Sun sign: the sign itself is the 1st. */
const solarHouse = (lon: number, sign: Sign) => ((Math.floor(lon / 30) - SIGNS.indexOf(sign) + 12) % 12) + 1;
export interface Forecast { sign: Sign; lines: string[] }
/** A forecast for a Sun sign, from the real sky today: the Moon, the closest aspect, and planets in the sign. */
export function signForecast(sign: Sign, date: Date): Forecast {
  const lines: string[] = [];
  const moon = geo('moon', date).lon, ms = signOf(moon), mh = solarHouse(moon, sign), meet = meeting(sign.element, ms.element);
  const tone = meet === 'same' ? 'which suits you: it speaks your element' : meet === 'friendly' ? 'a friendly element for you' : meet === 'neutral' ? 'an element you meet halfway' : 'an element that asks you to stretch';
  lines.push(`The Moon in ${ms.name} lights your ${ordinal(mh)} house of ${HOUSE_TOPIC[mh]}: a day for ${MOON_DAY[mh]}. It is ${ms.element}, ${tone}.`);
  const sky = aspects(date).filter((a) => a.a !== 'moon' && a.b !== 'moon' && !a.type.minor && BODIES[a.a].kind !== 'point' && BODIES[a.b].kind !== 'point').sort((p, q) => p.orb - q.orb)[0];
  if (sky) {
    const ha = solarHouse(geo(sky.a, date).lon, sign), hb = solarHouse(geo(sky.b, date).lon, sign);
    lines.push(`${cap(theName(sky.a))} ${ASPECT_VERB[sky.type.angle]} ${theName(sky.b)} (${sky.orb.toFixed(1)}° from exact): ${aspectMeaning(sky.type.angle)}, between your ${ordinal(ha)} house of ${HOUSE_TOPIC[ha].split(',')[0]} and your ${ordinal(hb)} of ${HOUSE_TOPIC[hb].split(',')[0]}.`);
  }
  const here = (['sun', 'mercury', 'venus', 'mars', 'jupiter', 'saturn'] as BodyId[]).filter((id) => signOf(geo(id, date).lon) === sign);
  if (here.length) lines.push(`${here.map((id) => cap(theName(id))).join(' and ')} ${here.length === 1 ? 'is' : 'are'} in ${sign.name} with you, bringing ${here.map((id) => TRANSIT_BRINGS[id].brings.split(',')[0]).join(' and ')}.`);
  else {
    const sun = signOf(geo('sun', date).lon), sh = solarHouse(geo('sun', date).lon, sign);
    lines.push(`The Sun is in ${sun.name}, your ${ordinal(sh)} house this month: the season puts ${HOUSE_TOPIC[sh].split(',')[0]} in the light.`);
  }
  lines.push(`Your element, ${sign.element}, ${ELEMENT_LORE[sign.element].verb}.`);
  return { sign, lines };
}
