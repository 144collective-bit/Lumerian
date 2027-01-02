// The temple as still pictures: the gate, the hall, the black chamber, and the plain lit wall that stands for every room without a picture of its own yet.
// A line drawing always lies underneath, so a picture that is missing, slow or offline leaves something meant to be seen.
export type Still = 'gate' | 'hall' | 'black' | 'wall';
/** A star of seven points in an oval, drawn in one line: on a wall it is round, and on a floor it lies flat. */
const star = (x: number, y: number, w: number, h: number) => `<ellipse cx="${x}" cy="${y}" rx="${w}" ry="${h}"/><path d="M${[0, 3, 6, 2, 5, 1, 4].map((i) => { const a = (-90 + (i * 360) / 7) * (Math.PI / 180); return `${(x + w * Math.cos(a)).toFixed(1)} ${(y + h * Math.sin(a)).toFixed(1)}`; }).join('L')}Z"/>`;
const DRAWN: Record<Still, string> = {
  // two towers, a door between them with the winged disc above, and the star of seven far inside
  gate: `<path d="M14 166L26 34H112L118 166M306 166L294 34H208L202 166M22 34H116M204 34H298M118 62H202M118 74H202"/><path d="M132 166V88H188V166"/><circle cx="160" cy="68" r="5"/><path d="M153 68C140 62 130 64 122 66M167 68C180 62 190 64 198 66"/><g class="glow">${star(160, 124, 19, 19)}</g><path class="faint" d="M132 166L112 180M188 166L208 180M0 166H320M40 58V150M62 58V150M84 58V150M236 58V150M258 58V150M280 58V150"/>`,
  // pillars going away on both sides, an open roof, and the star of seven on the floor
  hall: `<path d="M0 12L118 58H202L320 12M118 58V122H202V58M0 176L118 122M320 176L202 122"/><path d="M22 22V166M52 33V152M22 30H52M82 45V138M100 52V130M82 50H100M298 22V166M268 33V152M298 30H268M238 45V138M220 52V130M238 50H220"/><g class="glow">${star(160, 148, 74, 21)}</g><path class="faint" d="M160 20V96"/><circle cx="160" cy="104" r="8"/>`,
  // the black sun between two pillars, and the stone on its stand in the round pool
  black: `<path d="M118 12V104M134 12V100M188 12V100M204 12V104"/><g class="glow"><circle cx="161" cy="45" r="21"/><circle cx="161" cy="45" r="15"/><path d="M161 24V29M161 61V66M140 45H145M177 45H182M146 30L150 34M172 56L176 60M176 30L172 34M150 56L146 60"/><ellipse cx="158" cy="141" rx="117" ry="38"/></g><ellipse cx="158" cy="136" rx="92" ry="31"/><path d="M152 103L159 99L166 103L167 114L159 121L151 114ZM152 121H166V138H152Z"/><path class="faint" d="M0 116C40 100 90 100 118 100M320 116C280 100 230 100 204 100"/>`,
  // courses of stone, the joints of each between those of the next
  wall: `<path class="faint" d="M0 36H320M0 72H320M0 108H320M0 144H320M70 0V36M180 0V36M280 0V36M30 36V72M130 36V72M240 36V72M80 72V108M190 72V108M290 72V108M40 108V144M140 108V144M250 108V144M90 144V180M200 144V180"/>`,
};
const missing = new Set<Still>();
const under = (k: Still) => `<svg viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${DRAWN[k]}</svg>`;
export const stillHtml = (k: Still, small = false) => `<span class="w-still${small ? ' small' : ''}">${under(k)}${missing.has(k) ? '' : `<img src="temple/${k}-s.webp" alt="" data-still="${k}" decoding="async" draggable="false"/>`}</span>`;
/** The picture as the room itself, filling its box: the large one where the screen can show it, and the small one kept for offline. */
export const sceneStill = (k: Still) => `${under(k)}${missing.has(k) ? '' : `<img src="temple/${k}-s.webp" srcset="temple/${k}-s.webp 800w, temple/${k}.webp 1600w" sizes="(min-width: 1000px) 100vw, max(100vw, 100vh)" alt="" data-still="${k}" fetchpriority="high" decoding="async" draggable="false"/>`}`;
// an image's error does not bubble, so it is caught on the way down. Without the large picture the small one is tried; without that the
// drawing is left, and the picture is not asked for again
if (typeof document !== 'undefined') document.addEventListener('error', (e) => { const i = e.target; if (!(i instanceof HTMLImageElement) || !i.dataset.still) return; if (i.srcset) { i.removeAttribute('srcset'); return; } missing.add(i.dataset.still as Still); i.remove(); }, true);
