// The pictures on the five doors: the Magician and the four Aces from the 1909 Rider-Waite deck, traced from scans of
// Pamela Colman Smith's drawings by scripts/door-art/trace_cards.py, with the line cleaned and the colour laid in again.
// doorLife.ts gives each one its single quiet movement.

/** Each picture's layers; a second one holds what floats free of the hand. */
export const LAYERS: Record<string, string[]> = { major: ['major'], wands: ['wands', 'wands-loose'], cups: ['cups'], swords: ['swords', 'swords-loose'], pentacles: ['pentacles'] };
const layer = (f: string) => `<picture class="ly${f.endsWith('loose') ? ' loose' : ''}"><source media="(min-width: 900px)" srcset="doors/${f}.webp"><img src="doors/${f}-s.webp" alt="" width="240" height="320" decoding="async" draggable="false"></picture>`;
export const doorArt = (id: string) => `<span class="stage" aria-hidden="true">${LAYERS[id].map(layer).join('')}<canvas class="fx"></canvas></span>`;
/** The same picture for a page of its own: the large size at any width, or the small one if that cannot be loaded. */
export const wholeArt = (id: string) => `<span class="stage" aria-hidden="true">${LAYERS[id].map((f) => `<img class="ly${f.endsWith('loose') ? ' loose' : ''}" src="doors/${f}.webp" data-low="doors/${f}-s.webp" alt="" width="720" height="960" decoding="async" draggable="false">`).join('')}<canvas class="fx"></canvas></span>`;
