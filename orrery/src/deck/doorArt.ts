// The pictures on the five doors: gilded, jewelled objects, each in a scene of its own. They are modelled and lit in
// scripts/door-art and baked to layers, so the parts can move against each other; doorLife.ts moves them and draws the
// fire, water and light between and over them.

export interface Layer { file: string; /** How far it shifts as the door sways: behind is negative, near is positive. */ depth: number; move?: 'coin' | 'orrery' | 'star' | 'drop' }
/** Each picture's layers from the back, with `fx` marking where the back canvas goes. */
export const LAYERS: Record<string, { fx: number; layers: Layer[] }> = {
  major: { fx: 1, layers: [{ file: 'major-orrery', depth: -2, move: 'orrery' }, { file: 'major-wreath', depth: 1 }, { file: 'major-star', depth: 3, move: 'star' }] },
  wands: { fx: 1, layers: [{ file: 'wands-scene', depth: -3 }, { file: 'wands-wand', depth: 2 }] },
  cups: { fx: 1, layers: [{ file: 'cups-scene', depth: -3 }, { file: 'cups-cup', depth: 2 }, { file: 'cups-drop', depth: 3, move: 'drop' }] },
  swords: { fx: 1, layers: [{ file: 'swords-scene', depth: -3 }, { file: 'swords-sword', depth: 2 }] },
  pentacles: { fx: 1, layers: [{ file: 'pentacles-scene', depth: -3 }, { file: 'pentacles-coin', depth: 0, move: 'coin' }, { file: 'pentacles-vine', depth: 3 }] },
};
const layer = (l: Layer) => `<picture class="ly" data-depth="${l.depth}"${l.move ? ` data-move="${l.move}"` : ''}><source media="(min-width: 900px)" srcset="doors/${l.file}.webp"><img src="doors/${l.file}-s.webp" alt="" width="240" height="320" decoding="async" draggable="false"></picture>`;
export function doorArt(id: string) {
  const { fx, layers } = LAYERS[id];
  return `<span class="stage" aria-hidden="true">${layers.slice(0, fx).map(layer).join('')}<canvas class="fx"></canvas>${layers.slice(fx).map(layer).join('')}<canvas class="fx"></canvas></span>`;
}
