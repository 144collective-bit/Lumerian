// A badge as a struck medallion: bronze, silver, gold, or the dark metal of a secret, each with its own edge. The metals
// are gradients shared by every coin on the page, kept in one hidden drawing (metals()).
import type { Badge } from '../achievements';
import { EMBLEMS } from './emblems';

export type Tier = 'bronze' | 'silver' | 'gold' | 'secret';
export const tierOf = (b: Badge): Tier => (b.secret ? 'secret' : b.tier ?? 'bronze');
/** How a badge is struck. Astrology's are cold metals: blue steel in place of bronze, and starlight in place of gold. Kabbalah's finest are cut from violet crystal. The Library's are bindings: calf, oxblood, and a dark hide under full gilt. */
export type Look = Tier | 'steel' | 'star' | 'crystal' | 'calf' | 'oxblood' | 'gilt';
type Cut = Tier | 'crystal';
const BINDING = { bronze: 'calf', silver: 'oxblood', gold: 'gilt' } as const;
export const lookOf = (b: Badge): Look => { const t = tierOf(b); if (t === 'gold' && b.id.startsWith('tree-')) return 'crystal'; if (b.id.startsWith('lib-') && t !== 'secret') return BINDING[t]; return !b.id.startsWith('sky-') ? t : t === 'bronze' ? 'steel' : t === 'gold' ? 'star' : t; };
const shapeOf = (k: Look): Cut => (k === 'steel' || k === 'calf' ? 'bronze' : k === 'oxblood' ? 'silver' : k === 'star' || k === 'gilt' ? 'gold' : k);
export const LOOK_NAME: Record<Look, string> = { bronze: 'Bronze', silver: 'Silver', gold: 'Gold', secret: 'Secret', steel: 'Steel', star: 'Starlight', crystal: 'Crystal', calf: 'Calf and gilt', oxblood: 'Oxblood and gilt', gilt: 'Full gilt' };

const METAL: Record<Look | 'iron', { rim: string[]; face: [string, string, string] }> = {
  bronze: { rim: ['#ffe6cb', '#c98350', '#6b3819', '#f0b07c', '#7c4421', '#ffd9b0'], face: ['#c27b48', '#7f4522', '#47220d'] },
  silver: { rim: ['#ffffff', '#b3bdcd', '#566074', '#eef3fb', '#697488', '#ffffff'], face: ['#a5b0c4', '#5f6a7e', '#2b3240'] },
  gold: { rim: ['#fffce6', '#f5c94f', '#8f5b0b', '#ffeca6', '#a86f0d', '#fff6c4'], face: ['#eab33a', '#a8700f', '#5a3403'] },
  secret: { rim: ['#f4d9ff', '#8458ea', '#1c1146', '#5fd6e4', '#43248f', '#ffc4f0'], face: ['#573a9c', '#2a1859', '#0c0620'] },
  steel: { rim: ['#dbe6ff', '#7488b8', '#26345c', '#a9bbe6', '#34456f', '#c9d8ff'], face: ['#6b7fae', '#35456f', '#141c38'] },
  star: { rim: ['#ffffff', '#cddcff', '#6f83d8', '#ffffff', '#8a9cf0', '#f3e9ff'], face: ['#dfe7ff', '#8fa2ee', '#36429c'] },
  crystal: { rim: ['#ffffff', '#cfa8ff', '#8b3dff', '#f6e8ff', '#9a55ff', '#ffe6ff'], face: ['#c88bff', '#8a3cf5', '#4a12b0'] },
  calf: { rim: ['#ffe9b8', '#c9964a', '#5e3812', '#f0c67c', '#7a4c1c', '#ffe2a4'], face: ['#a8703c', '#6e4320', '#3a2010'] },
  oxblood: { rim: ['#fff0c2', '#d9a848', '#6b430e', '#f7d587', '#8a5a14', '#ffe9ae'], face: ['#9a2f33', '#5f151c', '#2e070c'] },
  gilt: { rim: ['#fffce6', '#f5c94f', '#8f5b0b', '#ffeca6', '#a86f0d', '#fff6c4'], face: ['#5a3320', '#2f180e', '#130805'] },
  iron: { rim: ['#5b5e6d', '#333642', '#191b23', '#474a58', '#22242d', '#565968'], face: ['#2b2e39', '#1b1d26', '#0e0f15'] },
};
const at = (deg: number, r: number) => `${(60 + Math.sin((deg * Math.PI) / 180) * r).toFixed(1)} ${(60 - Math.cos((deg * Math.PI) / 180) * r).toFixed(1)}`;
const around = (n: number, r: (deg: number) => number) => `M${Array.from({ length: n }, (_, i) => at((360 / n) * i, r((360 / n) * i))).join('L')}Z`;
const wave = (deg: number, k: number) => Math.cos((deg * k * Math.PI) / 180);
/** The edge of each metal: round, scalloped, rayed, an eight-lobed one for secrets, and the cut facets of crystal. */
const EDGE: Record<Cut, string> = {
  crystal: around(24, (d) => (Math.round(d / 15) % 2 ? 54 : 58)),
  bronze: around(90, () => 55), silver: around(168, (d) => 53 + 3.2 * Math.abs(wave(d, 7))), gold: around(56, (d) => (Math.round(d / (360 / 56)) % 2 ? 52.5 : 57.5)), secret: around(144, (d) => 53.5 + 3.2 * wave(d, 8)),
};
const ring = (r: number, w: number, extra: string) => `<circle cx="60" cy="60" r="${r}" fill="none" stroke-width="${w}" ${extra}/>`;
/** What runs round inside the edge: beads, a rope, dashes and jewels, or stars. A dash of no length with a round end is a bead. */
/** The facets of a crystal's edge, each catching the light a little differently. */
const facets = Array.from({ length: 24 }, (_, i) => { const a = i * 15, r = (k: number) => (k % 2 ? 54 : 58), up = i % 2; return `<path class="${up ? 'fc' : 'fc dk'}" d="M${at(a, r(i))}L${at(a + 15, r(i + 1))}L${at(a + (up ? 15 : 0), 44)}Z" opacity="${[0.62, 0.3, 0.42, 0.2, 0.5, 0.26][i % 6]}"/>`; }).join('');
const DECOR: Record<Cut, string> = {
  crystal: facets + ring(44.6, 1, 'class="hi"'),
  bronze: ring(48.5, 2.6, 'class="hi" stroke-linecap="round" stroke-dasharray="0 6.349"'),
  silver: ring(48.5, 4, 'class="hi" stroke-dasharray="1.6 3.479" opacity=".85"') + ring(45.6, 0.7, 'class="hi" opacity=".7"'),
  gold: ring(48, 1, 'class="hi"') + ring(48, 3.4, 'class="hi" stroke-linecap="round" stroke-dasharray="0 7.540"') + [0, 90, 180, 270].map((d) => { const [x, y] = at(d, 48).split(' '); return `<g transform="translate(${x} ${y}) rotate(45)"><rect class="gem" x="-3.4" y="-3.4" width="6.800" height="6.800" rx="1"/><path class="gem-l" d="M-2.200 1V-2.200H1"/></g>`; }).join(''),
  secret: ring(48, 1, 'class="hi" opacity=".5"') + Array.from({ length: 8 }, (_, i) => { const [x, y] = at(i * 45 + 22.5, 48).split(' '); return `<path class="hi-f" transform="translate(${x} ${y})" d="M0-4L1.100-1.100L4 0L1.100 1.100L0 4L-1.100 1.100L-4 0L-1.100-1.100Z"/>`; }).join(''),
};

export function metals() {
  if (document.getElementById('md-metals')) return;
  const el = document.createElement('div'); el.id = 'md-metals'; el.setAttribute('aria-hidden', 'true');
  el.innerHTML = `<svg width="0" height="0"><defs>${Object.entries(METAL).map(([k, m]) => `<linearGradient id="md-r-${k}" x1=".1" y1="0" x2=".9" y2="1">${m.rim.map((c, i) => `<stop offset="${[0, 0.22, 0.45, 0.6, 0.8, 1][i]}" stop-color="${c}"/>`).join('')}</linearGradient><linearGradient id="md-i-${k}" x1=".9" y1="1" x2=".1" y2="0">${m.rim.map((c, i) => `<stop offset="${[0, 0.22, 0.45, 0.6, 0.8, 1][i]}" stop-color="${c}"/>`).join('')}</linearGradient><radialGradient id="md-f-${k}" cx=".36" cy=".28" r=".85">${m.face.map((c, i) => `<stop offset="${i / 2}" stop-color="${c}"/>`).join('')}</radialGradient>`).join('')}</defs></svg>`;
  document.body.append(el);
}

/** The coin itself, without the emblem's movement unless its wrapper asks for it. `back` puts words where the emblem goes. */
export function coin(look: Look, emblem: string, on: boolean, back?: string): string {
  const m = on ? look : 'iron', tier = shapeOf(look);
  return `<svg class="md-c" viewBox="0 0 120 120" aria-hidden="true"><path d="${EDGE[tier]}" fill="url(#md-r-${m})" stroke="#000" stroke-opacity=".45" stroke-width=".8"/><circle cx="60" cy="60" r="51.500" fill="url(#md-i-${m})"/>${DECOR[tier]}
    <circle cx="60" cy="60" r="43.500" fill="url(#md-r-${m})"/><circle cx="60" cy="60" r="41.500" fill="url(#md-f-${m})"/><circle class="rays" cx="60" cy="60" r="21" fill="none" stroke-width="41" stroke-dasharray=".8 2.499"/><circle cx="60" cy="60" r="40.600" fill="none" stroke="#000" stroke-opacity=".4" stroke-width="1.800"/>
    ${back ?? `<g transform="translate(60 60) scale(1.1)"><g class="em lo" transform="translate(.9 1.300)">${emblem}</g><g class="em up">${emblem}</g></g>`}</svg>`;
}
const CIRC = 2 * Math.PI * 57;
export interface MedalState { on: boolean; hide?: boolean; at?: [number, number] | null }
export function medal(b: Badge, s: MedalState): string {
  const t = lookOf(b), part = !s.on && !s.hide && s.at && s.at[1] > 1 ? Math.min(1, s.at[0] / s.at[1]) : null;
  return `<span class="md ${t}${s.on ? ' on' : ' off'}" aria-hidden="true">${coin(t, EMBLEMS[s.hide ? '?' : b.id] ?? EMBLEMS['?'], s.on)}${s.on ? '<i class="md-sheen"></i>' : ''}${part !== null ? `<svg class="md-p" viewBox="0 0 120 120"><circle cx="60" cy="60" r="57"/><circle class="v" cx="60" cy="60" r="57" stroke-dasharray="${(CIRC * part).toFixed(1)} 999"${part ? '' : ' opacity="0"'}/></svg>` : ''}</span>`;
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
/** One badge of a collection: the coin and its name, a button that opens it. `date` is the day it was earned, when known. */
export function badgeItem(b: Badge, s: MedalState & { date?: string | null; fresh?: boolean }, i = 0): string {
  const name = s.hide ? 'A secret' : b.name, how = s.hide ? 'You will know it when it happens' : b.how, part = !s.on && !s.hide && s.at && s.at[1] > 1 ? `${Math.min(s.at[0], s.at[1])} of ${s.at[1]}` : '';
  return `<li class="bdg${s.on ? ' on' : ''}${s.fresh ? ' fresh' : ''}" style="--i:${i}"><button type="button" data-badge="${b.id}"${s.on ? ' data-on' : ''}${s.hide ? ' data-hide' : ''}${s.date ? ` data-date="${esc(s.date)}"` : ''}${part ? ` data-part="${part}"` : ''}>${medal(b, s)}<b>${esc(name)}</b><small>${esc(how)}</small>${part ? `<em>${part}</em>` : ''}<span class="bdg-sr">${s.on ? `, ${LOOK_NAME[lookOf(b)]}, earned` : ', not earned yet'}</span></button></li>`;
}
