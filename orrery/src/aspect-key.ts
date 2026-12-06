// A small key to the colours of the aspect lines, for the 3D sky and the chart wheel.
import { activeTypes } from './ephemeris';

const MEANS: Record<number, string> = {
  0: 'merging, intensity', 60: 'opportunity, ease with effort', 90: 'tension, friction that drives', 120: 'harmony, natural flow', 180: 'pull between two, a need to balance',
  30: 'a slight adjustment', 45: 'mild friction', 72: 'talent, creativity', 135: 'mild friction', 150: 'awkward fit, adjustment',
};
/** A few words on what an aspect means, by its angle. */
export const aspectMeaning = (angle: number) => MEANS[angle] ?? '';
const hex = (c: number) => '#' + c.toString(16).padStart(6, '0');
/** The aspects in use, each with its line colour, glyph, name and a few words on what it means. */
export function aspectKeyHtml(extra = ''): string {
  return `<ul class="ak-list">${activeTypes().map((a) => `<li><i class="ak-line" style="background:${hex(a.color)}" aria-hidden="true"></i><span class="ak-g" aria-hidden="true">${a.glyph}</span> ${a.name} <small>${MEANS[a.angle] ?? ''}</small></li>`).join('')}${extra}</ul>`;
}
