// What a card's weather is made of: its element, its planet's light and pace, its sign's motion and its number.
// Shared by the Deck, which shows one card at a time, and the Path, where answering brings a card's weather in.
import { cardInfo, type CardInfo } from '../cards';
import { SIGNS, type Element } from '../correspondences';
import type { BodyId } from '../ephemeris';
import type { Signature, Mode } from './atmosphere';

/** What each planet brings to a card's weather: the colour of its light, its pace, and how it moves alone. */
const PLANET: Partial<Record<BodyId, { tint: string; tempo: number; mode: Mode; element: Element }>> = {
  sun: { tint: '255,200,96', tempo: 1, mode: 'Fixed', element: 'Fire' },
  moon: { tint: '200,214,255', tempo: 0.8, mode: 'Mutable', element: 'Water' },
  mercury: { tint: '236,222,150', tempo: 1.7, mode: 'Mutable', element: 'Air' },
  venus: { tint: '140,232,170', tempo: 0.9, mode: 'Fixed', element: 'Earth' },
  mars: { tint: '255,64,36', tempo: 1.35, mode: 'Cardinal', element: 'Fire' },
  jupiter: { tint: '120,136,255', tempo: 0.7, mode: 'Mutable', element: 'Air' },
  saturn: { tint: '150,128,214', tempo: 0.45, mode: 'Fixed', element: 'Earth' },
  uranus: { tint: '150,232,236', tempo: 1.2, mode: 'Mutable', element: 'Air' },
  neptune: { tint: '90,124,255', tempo: 0.6, mode: 'Mutable', element: 'Water' },
  pluto: { tint: '190,130,150', tempo: 0.5, mode: 'Fixed', element: 'Fire' },
};
export const CLASSIC: BodyId[] = ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn'];

/** sign: the card's own sign, or for a court card the sign most of its thirty degrees lie in. */
export interface Entry { slug: string; info: CardInfo; element: Element; mode: Mode; sign?: number; sig: Signature }
export function entry(slug: string): Entry {
  const info = cardInfo(slug), p = info.body ? PLANET[info.body] : undefined;
  const signIx = info.sign ?? (info.kind === 'court' && info.range ? Math.floor(((info.range[0] + 20) % 360) / 30) : undefined), sign = signIx != null ? SIGNS[signIx] : null;
  const element = info.element ?? sign?.element ?? p?.element ?? 'Fire';
  const mode: Mode = info.kind === 'page' ? 'Fixed' : sign?.modality ?? p?.mode ?? 'Cardinal';
  const n = Number(slug.split('-')[1]), major = slug.startsWith('major');
  const force = major ? 8 : n === 1 ? 5 : n === 11 ? 4 : n > 11 ? 7 : n;
  return { slug, info, element, mode, sign: signIx, sig: { element, planet: p?.tint ?? null, tempo: p?.tempo ?? 1, mode, force, special: major ? n : n > 10 ? 100 + n : null } };
}
