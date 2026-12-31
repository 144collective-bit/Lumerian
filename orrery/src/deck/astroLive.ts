// What the Astrology page's cards say about this moment. Plain sentences worked out from the planets' places, kept
// apart from the page so they can be tested on a known sky.
import { BODIES, signOf } from '../correspondences';
import type { BodyId } from '../ephemeris';

export interface At { id: BodyId; lon: number; retro: boolean }
export interface Near { a: string; b: string; name: string; orb: number }
const name = (id: string) => (id === 'asc' ? 'rising sign' : id === 'mc' ? 'Midheaven' : BODIES[id as BodyId]?.name ?? id);
export const the = (id: string) => (id === 'sun' || id === 'moon' ? 'the ' : '') + name(id);
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
export const list = (xs: string[]) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);
const VERB: Record<string, string> = { Conjunction: 'meets', Sextile: 'helps', Square: 'presses on', Trine: 'flows with', Opposition: 'faces' };
const ORD = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth', 'eleventh', 'twelfth'];
/** How far from exact, in degrees; under a tenth is as good as exact. */
export const off = (orb: number) => (orb < 0.1 ? 'exact now' : `${orb.toFixed(1)}° from exact`);

export const signsLine = (sky: At[]) => { const s = (id: string) => signOf(sky.find((p) => p.id === id)!.lon).name; return `Sun in ${s('sun')}, Moon in ${s('moon')}`; };
export const planetsLine = (sky: At[]) => { const r = sky.filter((p) => p.retro).map((p) => name(p.id)); return !r.length ? 'All ten moving forwards' : r.length > 3 ? `${r.length} planets moving backwards` : `Moving backwards: ${list(r)}`; };
export const aspectsLine = (near: Near[]) => { const n = near[0]; return n ? `${cap(the(n.a))} ${n.name.toLowerCase()} ${the(n.b)}, ${off(n.orb)}` : 'No close angles just now'; };
export const housesLine = (moonHouse: number | null) => (moonHouse ? `The Moon is in your ${ORD[moonHouse - 1]} house` : 'All twelve rise and set each day');
export const chartLine = (near: Near[]) => { const n = near[0]; return n ? `${cap(the(n.a))} ${VERB[n.name] ?? 'touches'} your ${name(n.b)}` : 'A quiet sky for you today'; };

/** The aspects of one kind in the sky, closest first, said shortly. */
export const kindLine = (near: Near[], kind: string) => { const k = near.filter((n) => n.name === kind); return k.length ? `${name(k[0].a)} and ${name(k[0].b)}${k.length > 1 ? `, and ${k.length - 1} more` : ''}` : 'None today'; };
