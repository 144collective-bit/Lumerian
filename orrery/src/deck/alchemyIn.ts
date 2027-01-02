// What the pages behind the Hermetics front page show at their head and between their words (elements.ts): the jewel that was tapped,
// large, or a stage's own vessel; the same jewels small on every card that leads to another page; and the ring of the
// twelve signs with a metal's planet standing where it is today, and where it stood at the reader's birth.
import { SIGNS, BODIES, type Element } from '../correspondences';
import { MATTER } from './atmosphere';
import type { BodyId } from '../ephemeris';
import { eggPic, stonePic } from '../work/vessels';
import type { Stage } from '../work/facts';

/** A sign's jewel as a small still picture. */
export const gem = (k: string) => `<img class="gem" src="signs/${k}.webp" alt="" width="560" height="560" loading="lazy" decoding="async" draggable="false"/>`;
/** The jewel at the head of its page: a sharp picture that turns a little and catches the light, for a loop this large would be soft.
 *  The glint's mask has its whole address, as one in a property is looked for beside the stylesheet, which the build puts in a folder. */
export const jewelHero = (k: string) => `<span class="hero jewel"><span class="h-in"><img class="h-pic" src="signs/${k}.webp" srcset="signs/${k}.webp 560w, signs/big/${k}.webp 960w" sizes="(max-width: 600px) 74vw, 400px" alt="" width="960" height="960" decoding="async" draggable="false"/><i class="h-glint" style="--m:url(${new URL(`signs/${k}.webp`, document.baseURI).href})"><u></u></i></span></span>`;
/** A stage's vessel with its Stone beside it: the sharp still, and over its glass only, the matter moving. */
export const vesselHero = (k: Stage) => `<span class="hero egg">${eggPic(k)}<span class="h-move">${eggPic(k, true)}</span><i class="h-rock">${stonePic(k)}</i></span>`;

const place = (lon: number, r: number) => { const a = (lon * Math.PI) / 180; return [(100 - r * Math.cos(a)).toFixed(2), (100 + r * Math.sin(a)).toFixed(2)]; };
/** The twelve signs in their elements' colours, the planet's own sign alight, with the metal's jewel at the centre. */
export function skyRing(body: BodyId, lon: number, metal: string, natal: number | null = null): string {
  const at = (l: number, r: number) => place(l, r).join(' '), now = Math.floor((((lon % 360) + 360) % 360) / 30), name = BODIES[body].name;
  const cells = SIGNS.map((s, i) => { const [x, y] = place(i * 30 + 15, 83), a = i * 30 + 1, b = i * 30 + 29;
    return `<g class="rg-s${i === now ? ' on' : ''}" style="--el:${MATTER[s.element as Element][1]};--el2:${MATTER[s.element as Element][2]}"><path d="M${at(a, 96)} A96 96 0 0 0 ${at(b, 96)} L${at(b, 70)} A70 70 0 0 1 ${at(a, 70)} Z"/><text x="${x}" y="${y}">${s.glyph}\ufe0e</text></g>`; }).join('');
  const bead = (l: number, cls: string) => { const [x, y] = place(l, 58); return `<g class="${cls}"><path d="M${at(l, 70)} L${at(l, 65)}"/><circle cx="${x}" cy="${y}" r="8.5"/><text x="${x}" y="${y}">${BODIES[body].glyph}\ufe0e</text></g>`; };
  return `<figure class="ring"><div class="rg-box"><svg viewBox="0 0 200 200" role="img" aria-label="${name} on the ring of the twelve signs, in ${SIGNS[now].name} today${natal === null ? '' : `, and in ${SIGNS[Math.floor((((natal % 360) + 360) % 360) / 30)].name} at your birth`}">${cells}${natal === null ? '' : bead(natal, 'rg-me')}${bead(lon, 'rg-now')}</svg>${gem(metal)}</div>
    <figcaption><span><i class="now"></i>Today</span>${natal === null ? '' : '<span><i class="me"></i>At your birth</span>'}</figcaption></figure>`;
}

/** The jewel at the head turns towards the pointer. Gives back what stops it. */
export function mountHero(view: HTMLElement, still: boolean): void {
  const pic = view.querySelector<HTMLImageElement>('.h-pic'); // with no line the large picture may not be there: the small one is kept
  pic?.addEventListener('error', () => { if (pic.srcset) pic.removeAttribute('srcset'); }, { once: true });
  const head = view.querySelector<HTMLElement>('.el-stage'), hero = view.querySelector<HTMLElement>('.hero.jewel'); if (!head || !hero || still) return;
  head.addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse') return; const r = hero.getBoundingClientRect(), k = (v: number) => Math.max(-1, Math.min(1, v));
    hero.style.setProperty('--ry', `${(k((e.clientX - r.left - r.width / 2) / 500) * 14).toFixed(1)}deg`); hero.style.setProperty('--rx', `${(k((e.clientY - r.top - r.height / 2) / 500) * -10).toFixed(1)}deg`); });
  head.addEventListener('pointerleave', () => { hero.style.removeProperty('--rx'); hero.style.removeProperty('--ry'); });
}
