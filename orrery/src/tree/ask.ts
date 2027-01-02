// The small picture above a question of the Tree: whatever the question itself names, and never what it asks for. Where the
// answer is a sphere, an unlit lamp stands there, and takes the sphere's colour once the question has been answered.
import { hueOf, lampSvg, signSvg } from './lamps';
import { LETTERS, LETTER_IDS, cardOf, letterSvg } from './letters';
import { SPHERES, type Ex } from './course';
import { pillarArt, sceneSmall } from './scenes';

type Choice = Extract<Ex, { t: 'choice' }>;
const lamp = (n: number) => `<span class="ka-l" style="--c:${hueOf(n)}">${lampSvg(n)}</span>`;
/** Clear glass with a pale rim: nothing in it hints at the colour to come. */
const UNLIT = '<svg class="lmp" viewBox="3 3 42 42"><circle cx="24" cy="24" r="20" fill="url(#tl-glass)" stroke="rgb(206,210,255)" stroke-width="1.2"/><text x="24" y="31.5">?</text></svg>';
const unlit = (n: number) => `<span class="ka-l ka-x" style="--c:${hueOf(n)}">${UNLIT}${lampSvg(n)}</span>`;
const round = (inside: string) => `<span class="ka-r">${inside}</span>`;
const GAP = '<svg viewBox="0 0 40 40" aria-hidden="true"><circle class="ka-gap" cx="20" cy="20" r="14"/></svg>';
/** The pictures for a question, side by side, or nothing where the question or its answers are pictures already. `unit` is the one being learned. */
export function askArt(x: Choice, unit: string | null): string {
  if (x.card || x.rune || x.final || x.fig || x.opts[0].card || x.opts[0].bare) return '';
  const said = (w: string) => new RegExp(`\\b${w}\\b`).test(x.ask), right = x.opts[x.a], to = right.lamp ?? SPHERES.find((s) => s.name === right.label)?.n, named = SPHERES.filter((s) => said(s.name)).map((s) => s.n);
  const wrap = (s: string) => `<div class="k-ask" aria-hidden="true">${s}</div>`;
  if (x.quote) return to ? wrap(unlit(to)) : '';
  if (x.lt && named.length === 2) return wrap(`${lamp(named[0])}<img src="tarot/${cardOf(x.lt)}.webp" alt=""/>${lamp(named[1])}`);
  if (/ on her card /.test(x.ask)) return wrap('<img src="tarot/major-02.webp" alt=""/>');
  const pillar = /Middle Pillar/.test(x.ask) ? 'middle' : /black pillar|Pillar of Severity/.test(x.ask) ? 'severity' : /white pillar|Pillar of Mercy/.test(x.ask) ? 'mercy' : null;
  if (pillar) return wrap(round(pillarArt(pillar)));
  if (named.length || to) return wrap([...named.map(lamp), ...(to && !named.includes(to) ? [unlit(to)] : [])].join('<i></i>'));
  if (/Daath|the gap/.test(x.ask)) return wrap(round(GAP));
  const rune = LETTER_IDS.find((k) => said(LETTERS[k].name)); if (rune) return x.opts.some((o) => o.rune === rune) ? '' : wrap(round(letterSvg(rune)));
  const sign = LETTER_IDS.find((k) => said(LETTERS[k].of)); if (sign) return x.opts.some((o) => o.sign === LETTERS[sign].sign) ? '' : wrap(round(signSvg(LETTERS[sign].sign)));
  // the unit's own picture, unless what is asked could be counted or read in it
  return unit && !/How many/.test(x.ask) && !x.opts.some((o) => o.rune) ? wrap(`<span class="ka-u">${sceneSmall(unit, true)}</span>`) : '';
}
