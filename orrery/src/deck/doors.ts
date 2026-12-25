// The five parts of the pack, each with the weather that stands for it: the Tarot page's doors and their opening pages.
import type { Element } from '../correspondences';
import type { Signature } from './atmosphere';

export interface Door { id: string; name: string; kicker: string; line: string; count: string; mark: string; sig: Signature }
const suit = (id: string, name: string, element: Element, line: string, tempo: number): Door => ({
  id, name, kicker: element, line, count: '14 cards · Ace to King', mark: element,
  sig: { element, planet: null, tempo, mode: 'Cardinal', force: 7, special: null },
});
export const DOORS: Door[] = [
  { id: 'major', name: 'Major Arcana', kicker: 'Spirit', line: 'The twenty-two trumps: the great turns of a life', count: '22 cards · Fool to World', mark: 'Spirit',
    sig: { element: 'Air', planet: '176,140,255', tempo: 0.7, mode: 'Fixed', force: 8, special: null } },
  suit('wands', 'Wands', 'Fire', 'Will, drive and the spark that starts things', 1.1),
  suit('cups', 'Cups', 'Water', 'Feeling, love and what moves under the surface', 0.8),
  suit('swords', 'Swords', 'Air', 'Mind, truth and the edge that divides', 1.25),
  suit('pentacles', 'Pentacles', 'Earth', 'Body, work and what is built to last', 0.6),
];
