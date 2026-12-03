// The spreads the app can lay out. `at` places each position on a grid as [column, row]
// (1-based); a position may sit on a half step. The Celtic Cross keeps its own traditional layout.
export interface Spread { id: string; name: string; positions: string[]; cols: number; at: [number, number][] }

export const SPREADS: Spread[] = [
  { id: 'one', name: 'One card', cols: 1, positions: ['The card for this moment'], at: [[1, 1]] },
  { id: 'three', name: 'Three cards', cols: 3, positions: ['Past', 'Present', 'Future'], at: [[1, 1], [2, 1], [3, 1]] },
  { id: 'mbs', name: 'Mind, body, spirit', cols: 3, positions: ['Mind', 'Body', 'Spirit'], at: [[1, 1], [2, 1], [3, 1]] },
  { id: 'choice', name: 'Two paths', cols: 3, positions: ['Where you stand', 'The first path', 'Where the first path leads', 'The second path', 'Where the second path leads'],
    at: [[2, 3], [1, 2], [1, 1], [3, 2], [3, 1]] },
  { id: 'cross', name: 'Five-card cross', cols: 3, positions: ['The matter', 'What helps', 'What hinders', 'The root', 'The outcome'], at: [[2, 2], [1, 2], [3, 2], [2, 3], [2, 1]] },
  { id: 'elements', name: 'Four elements', cols: 3, positions: ['Fire: your will', 'Water: your heart', 'Air: your mind', 'Earth: your body and means', 'Spirit: what joins them'],
    at: [[2, 1], [1, 2], [3, 2], [2, 3], [2, 2]] },
  { id: 'horseshoe', name: 'Horseshoe', cols: 7, positions: ['The past', 'The present', 'Hidden influences', 'The obstacle', 'Those around you', 'The advice', 'The outcome'],
    at: [[1, 1], [2, 2], [3, 3], [4, 3.5], [5, 3], [6, 2], [7, 1]] },
  { id: 'relationship', name: 'Relationship', cols: 3, positions: ['You', 'The other person', 'What joins you', 'What divides you', 'What you need', 'What they need', 'Where it is heading'],
    at: [[1, 2], [3, 2], [2, 1.5], [2, 2.5], [1, 3], [3, 3], [2, 4]] },
  { id: 'celtic', name: 'Celtic Cross', cols: 4, positions: ['The heart of the matter', 'What crosses you', 'The foundation', 'The recent past', 'What crowns you', 'The near future', 'Yourself', 'Your surroundings', 'Hopes and fears', 'The outcome'], at: [] },
  { id: 'tree', name: 'Tree of Life', cols: 3, positions: ['Kether: the highest aim', 'Chokmah: the driving force', 'Binah: the form it takes', 'Chesed: what helps and expands', 'Geburah: what must be cut away', 'Tiphareth: the heart of the matter', 'Netzach: what you desire', 'Hod: what you think', 'Yesod: what lies beneath', 'Malkuth: the outcome in the world'],
    at: [[2, 1], [3, 1.5], [1, 1.5], [3, 2.5], [1, 2.5], [2, 3], [3, 3.5], [1, 3.5], [2, 4], [2, 5]] },
  { id: 'houses', name: 'Twelve houses', cols: 4, positions: ['1st house: yourself', '2nd house: money and worth', '3rd house: mind and messages', '4th house: home and roots', '5th house: joy and creation', '6th house: work and health', '7th house: partners', '8th house: what is shared and what changes', '9th house: journeys and beliefs', '10th house: calling and standing', '11th house: friends and hopes', '12th house: what is hidden'],
    at: [[1, 3], [1, 4], [2, 4], [3, 4], [4, 4], [4, 3], [4, 2], [4, 1], [3, 1], [2, 1], [1, 1], [1, 2]] },
  { id: 'year', name: 'The year ahead', cols: 4, positions: ['The first month', 'The second month', 'The third month', 'The fourth month', 'The fifth month', 'The sixth month', 'The seventh month', 'The eighth month', 'The ninth month', 'The tenth month', 'The eleventh month', 'The twelfth month', 'The theme of the year'],
    at: [[1, 1], [2, 1], [3, 1], [4, 1], [4, 2], [4, 3], [4, 4], [3, 4], [2, 4], [1, 4], [1, 3], [1, 2], [2.5, 2.5]] },
];
export const spreadName = (id: string) => SPREADS.find((s) => s.id === id)?.name ?? id;

/** A spread's layout as a grid: `cell` draws each place and is handed the style that puts it there. */
export function spreadGrid(s: Spread, cell: (k: number, place: string) => string, cls = ''): string {
  if (!s.at.length) return `<div class="spread spread-${s.id} ${cls}">${s.positions.map((_, k) => cell(k, '')).join('')}</div>`;
  const place = (k: number) => { const [c, r] = s.at[k]; return `grid-column:${Math.round((c - 1) * 2) + 1} / span 2;grid-row:${Math.round((r - 1) * 2) + 1} / span 2;`; };
  return `<div class="spread sp-grid sp-${s.id} ${cls}" style="--cols:${s.cols}">${s.positions.map((_, k) => cell(k, place(k))).join('')}</div>`;
}
