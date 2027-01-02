// The grand doors at the top of Home: Tarot, Hermetics, Astrology, Kabbalah, Mysticism and Quantum, each a living
// window in the look of its own page. Tarot is weather behind a fan of cards; the others have scenes of their own
// (src/doorScenes.ts): Hermetics, kept here under its old name, alchemy, the squared circle turning from lead to gold through the four stages of the Work,
// Astrology a brass astrolabe whose rete turns under the night, Kabbalah the Tree lit from above, Mysticism the eye
// in drifting mist, looking about, and Quantum the vector equilibrium folding and unfolding. Choosing one lets its
// look flood the screen before its page opens.
import { SIGNS } from './correspondences';
import type { Weather } from './deck/atmosphere';
import { soonFig } from './soon/figures';
import { stone } from './stone';
import { geo } from './ephemeris';

const TAU = Math.PI * 2;
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const lite = matchMedia('(max-width: 760px), (pointer: coarse)').matches || (navigator.hardwareConcurrency ?? 8) <= 4;
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const P = (deg: number, r: number) => { const a = (deg * Math.PI) / 180; return `${(Math.cos(a) * r).toFixed(1)} ${(Math.sin(a) * r).toFixed(1)}`; };
const ln = (d: string, i = 0, style = '') => `<path class="ln" d="${d}" pathLength="1" style="--i:${i};${style}"/>`;

/** Alchemy's sign, the squared circle (src/stone.ts), four times over: in lead, silver, gold leaf and red gold. The
 *  scene behind it sets how much of each shows (--ag, --au, --ru) as the Work goes from the black to the red. */
function stoneFig(): string {
  const st = stone(0, 0, 90), parts = [st.outer, st.tri, st.square, st.inner];
  const layer = (cls: string) => `<g class="${cls}">${parts.map((d, i) => ln(d, i * 0.8)).join('')}</g>`;
  const ruby = `<linearGradient id="gd-ruby" gradientUnits="userSpaceOnUse" x1="-90" y1="-90" x2="90" y2="90"><stop offset="0" stop-color="#b8321a"/><stop offset=".35" stop-color="#ff6a3a"/><stop offset=".5" stop-color="#ffc58a"/><stop offset=".65" stop-color="#ff6a3a"/><stop offset="1" stop-color="#9c2410"/>${still ? '' : '<animateTransform attributeName="gradientTransform" type="translate" from="-80 -80" to="100 100" dur="5s" repeatCount="indefinite"/>'}</linearGradient>`;
  return `<svg class="gd-fig gd-stone" viewBox="-104 -104 208 208" role="img" aria-label="The squared circle, the sign of the Stone"><defs>${ruby}</defs>${layer('lead')}${layer('silver')}${layer('gold')}${layer('ruby')}</svg><span class="gd-stage" aria-hidden="true"></span>`;
}

// Astrology's astrolabe, made as one is: a plate engraved for latitude 51.5° north in the stereographic projection
// (the tropics, the equator, and the circles of altitude round the zenith), and over it the rete, the pierced brass
// star map that turns: the ecliptic, pointers for bright stars, and today's Sun on the ecliptic. A rule lies over all.
const RE = 56.4, LAT = 51.5, OBL = 23.44, rad = (d: number) => (d * Math.PI) / 180, f1 = (n: number) => n.toFixed(1);
/** Where a point of the sky (right ascension and declination, in degrees) falls on the plate. */
const plate = (ra: number, dec: number) => { const r = RE * Math.tan(rad((90 - dec) / 2)); return [r * Math.sin(rad(ra)), -r * Math.cos(rad(ra))] as const; };
const fromEcliptic = (lon: number) => { const l = rad(lon), e = rad(OBL); return { ra: (Math.atan2(Math.cos(e) * Math.sin(l), Math.cos(l)) * 180) / Math.PI, dec: (Math.asin(Math.sin(e) * Math.sin(l)) * 180) / Math.PI }; };
const STARS: [number, number][] = [[68.98, 16.5], [101.3, -16.7], [152.1, 12], [201.3, -11.2], [213.9, 19.2], [279.2, 38.8], [297.7, 8.9], [79.2, 46], [310.4, 45.3], [114.8, 5.2]];
function astrolabe(): string {
  const B = 'url(#gd-brass)', ink = 'rgba(46,28,6,.8)';
  // the limb: a ring of brass marked every 5° and the twelve signs round it
  let limbMarks = '';
  for (let k = 0; k < 72; k++) { const a = k * 5, r0 = k % 6 ? 97 : 93.5; limbMarks += `M${P(a, r0)} L${P(a, 100)} `; }
  const glyphs = SIGNS.map((sg, k) => { const [x, y] = P(-90 - (k * 30 + 15), 89.6).split(' '); return `<text x="${x}" y="${y}">${sg.glyph}</text>`; }).join('');
  // the plate: tropics and equator, the meridian and the east-west line, and circles of altitude every 10°
  let alm = '';
  for (let a = 0; a < 90; a += 10) {
    const y1 = -RE * Math.tan(rad((90 - (LAT + 90 - a)) / 2)), y2 = -RE * Math.tan(rad((90 - (LAT - 90 + a)) / 2));
    alm += `<circle cx="0" cy="${f1((y1 + y2) / 2)}" r="${f1(Math.abs(y1 - y2) / 2)}"/>`;
  }
  const zen = -RE * Math.tan(rad((90 - LAT) / 2));
  const engraved = `<g clip-path="url(#gd-plate)" class="eng"><circle r="${f1(RE * Math.tan(rad((90 - OBL) / 2)))}"/><circle r="${RE}"/>${alm}<path d="M0 -84 V84 M-84 0 H84"/><circle class="zen" cy="${f1(zen)}" r="1.6"/></g>`;
  // the rete: the ecliptic, cut into the twelve signs, star pointers, cross-bars and a hub
  const ec = [0, 90, 180, 270].map((l) => { const q = fromEcliptic(l); return plate(q.ra, q.dec); });
  const ecx = (ec[1][0] + ec[3][0]) / 2, ecy = (ec[1][1] + ec[3][1]) / 2, ecr = Math.hypot(ec[1][0] - ec[3][0], ec[1][1] - ec[3][1]) / 2;
  let ticks = '';
  for (let k = 0; k < 36; k++) { const q = fromEcliptic(k * 10), [x, y] = plate(q.ra, q.dec), dx = x - ecx, dy = y - ecy, d = Math.hypot(dx, dy), l = k % 3 ? 2.6 : 5.4; ticks += `M${f1(x)} ${f1(y)} L${f1(x - (dx / d) * l)} ${f1(y - (dy / d) * l)} `; }
  const pointers = STARS.map(([ra, dec]) => {
    const [x, y] = plate(ra, dec), d = Math.hypot(x, y) || 1, ux = x / d, uy = y / d, bx = x - ux * 11, by = y - uy * 11, nx = -uy * 2.3, ny = ux * 2.3;
    return `<path class="ptr" d="M${f1(x)} ${f1(y)} L${f1(bx + nx)} ${f1(by + ny)} Q${f1(bx - ux * 3)} ${f1(by - uy * 3)} ${f1(bx - nx)} ${f1(by - ny)} Z"/><circle class="star" cx="${f1(x)}" cy="${f1(y)}" r="1.5"/>`;
  }).join('');
  const sunAt = fromEcliptic(geo('sun', new Date()).lon), [sx, sy] = plate(sunAt.ra, sunAt.dec);
  const rete = `<g class="rete"><circle r="81" class="rr"/><circle cx="${f1(ecx)}" cy="${f1(ecy)}" r="${f1(ecr - 3.4)}" class="ecl"/><circle cx="${f1(ecx)}" cy="${f1(ecy)}" r="${f1(ecr - 6.6)}" class="ecl-in"/>
    <path class="bar" d="M0 -80 V80 M-80 0 H80"/><path class="tk" d="${ticks}"/>${pointers}<circle class="hub" r="6"/>
    <g class="sun"><circle cx="${f1(sx)}" cy="${f1(sy)}" r="7" class="halo"/><circle cx="${f1(sx)}" cy="${f1(sy)}" r="3.6" class="disc"/></g></g>`;
  const rule = `<g class="rule"><path d="M-95 -1.6 L95 -1.6 L99 0 L95 1.6 L-95 1.6 L-99 0 Z"/><circle r="3.4" class="pin"/></g>`;
  const sheen = still ? '' : '<animateTransform attributeName="gradientTransform" type="translate" from="-60 -60" to="150 150" dur="6s" repeatCount="indefinite"/>';
  return `<svg class="gd-astro" viewBox="-104 -104 208 208" role="img" aria-label="A brass astrolabe, its star map turning, with today’s Sun on the ecliptic"><defs>
    <linearGradient id="gd-brass" gradientUnits="userSpaceOnUse" x1="-104" y1="-104" x2="104" y2="104"><stop offset="0" stop-color="#6b4e1f"/><stop offset=".3" stop-color="#b58a42"/><stop offset=".45" stop-color="#f3d79c"/><stop offset=".52" stop-color="#fff1cc"/><stop offset=".6" stop-color="#d1a65a"/><stop offset=".8" stop-color="#94702f"/><stop offset="1" stop-color="#5e4318"/>${sheen}</linearGradient>
    <radialGradient id="gd-plate-fill" cx="0" cy="-20" r="110" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#18235e"/><stop offset="1" stop-color="#060a22"/></radialGradient>
    <clipPath id="gd-plate"><circle r="84"/></clipPath></defs>
    <circle cx="0" cy="-118" r="6.5" class="shackle" style="stroke:${B}"/><path d="M-15 -95 Q-15 -110 0 -112 Q15 -110 15 -95 Z" style="fill:${B}"/><circle cy="-104" r="2.4" style="fill:${ink}"/>
    <path d="M0 -100 A100 100 0 1 1 -.01 -100 Z M0 -84 A84 84 0 1 0 .01 -84 Z" style="fill:${B};fill-rule:evenodd"/>
    <path d="${limbMarks}" style="stroke:${ink};stroke-width:.7"/><g class="lg">${glyphs}</g><circle r="84" style="fill:url(#gd-plate-fill);stroke:${ink};stroke-width:1.2"/>
    ${engraved}${rete}${rule}</svg>`;
}
const LEAF = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs><linearGradient id="gd-leaf" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="160" y2="110" spreadMethod="repeat">
  <stop offset="0" stop-color="#b98a30"/><stop offset=".22" stop-color="#e6bd5c"/><stop offset=".4" stop-color="#ffe89a"/><stop offset=".5" stop-color="#fff"/><stop offset=".6" stop-color="#ffe89a"/><stop offset=".78" stop-color="#e6bd5c"/><stop offset="1" stop-color="#b98a30"/>
  ${still ? '' : '<animateTransform attributeName="gradientTransform" type="translate" from="0 0" to="160 110" dur="4.5s" repeatCount="indefinite"/>'}</linearGradient></defs></svg>`;

export interface GrandHints { tarot: string; hermetics: string; astrology: string; kabbalah: string }
/** The six doors. */
export function grandHtml(hints: GrandHints): string {
  const door = (id: string, n: number, emb: string, over: string, name: string, line: string, foot: string) => `<a class="gd gd-${id}" href="${name.toLowerCase()}.html" data-grand="${id}" style="--n:${n}">
    <canvas class="gd-c" aria-hidden="true"></canvas><span class="gd-emb">${emb}</span>
    <span class="gd-txt"><small>${over}</small><b>${name}</b><i>${line}</i><small class="gd-foot">${esc(foot)}</small></span><span class="gd-enter" aria-hidden="true">Enter ›</span></a>`;
  const fan = ['major-18', 'major-19', 'major-17'];
  return `<nav class="g-doors" aria-label="Tarot, Hermetics, Astrology, Kabbalah, Mysticism and Quantum">
    ${door('tarot', 0, `<span class="gd-fan">${fan.map((s) => `<img src="tarot/${s}.webp" alt="" draggable="false" loading="lazy" decoding="async"/>`).join('')}</span>`, 'Seventy-eight cards', 'Tarot', 'Every card under its own weather', hints.tarot)}
    ${door('alchemy', 1, `${LEAF}${stoneFig()}`, 'An old temple · room by room', 'Hermetics', 'Alchemy, told by Hermes', hints.hermetics)}
    ${door('astrology', 2, astrolabe(), 'The sky · and how to read it', 'Astrology', 'Signs, planets, houses and aspects', hints.astrology)}
    ${door('kabbalah', 3, soonFig('kabbalah', 'gd-fig gd-soon gd-open'), 'The Tree of Life · and its paths', 'Kabbalah', 'Ten spheres, twenty-two paths, one light', hints.kabbalah)}
    ${door('mysticism', 4, soonFig('mysticism', 'gd-fig gd-soon'), 'The inner way · east and west', 'Mysticism', 'The direct meeting with the sacred', 'Coming soon')}
    ${door('quantum', 5, '<span class="gd-jit" role="img" aria-label="The vector equilibrium, folding into the octahedron and back"></span>', 'The geometry of the vacuum', 'Quantum', 'From one point to the Flower and the Tree', 'Eight stages to explore')}</nav>`;
}

const LOOK: Record<string, { fill: string; lip: string; glow: string }> = {
  tarot: { fill: '#05060d', lip: '236,226,255', glow: '176,140,255' },
  alchemy: { fill: '#050403', lip: '255,240,200', glow: '214,170,84' },
  astrology: { fill: '#04050f', lip: '236,240,255', glow: '150,170,255' },
  kabbalah: { fill: '#03040e', lip: '255,240,200', glow: '236,190,96' },
  mysticism: { fill: '#020a08', lip: '214,255,240', glow: '40,214,170' },
  quantum: { fill: '#05030c', lip: '244,236,255', glow: '186,112,255' },
};
let wired = false;
/** Starts the scenes behind the doors and the flood from whichever door is chosen. `root` is Home; `shown` says whether it is on show. */
export function wireGrand(root: HTMLElement, shown: () => boolean) {
  if (wired) return; wired = true;
  let weather: Weather | null = null, card: { w: number; h: number } | null = null, raf = 0, last = 0, t = 0;
  let going: { id: string; href: string; x: number; y: number; k: number; rays: number[][] } | null = null, fc: HTMLCanvasElement | null = null;
  void Promise.all([import('./deck/atmosphere'), import('./deck/scenes')]).then(([a, s]) => {
    weather = new a.Weather({ element: 'Air', planet: '176,140,255', tempo: 0.7, mode: 'Fixed', force: 8, special: 17 }, lite); card = s.card; start();
  });
  let scenes: typeof import('./doorScenes') | null = null;
  void import('./doorScenes').then((m) => { scenes = m; start(); });
  // where the pointer was last, for the eye on Mysticism's door to follow
  const ptr = { x: 0, y: 0, at: -1e9 }, look = { x: 0, y: 0 };
  const seen = (e: PointerEvent) => { ptr.x = e.clientX; ptr.y = e.clientY; ptr.at = performance.now(); };
  addEventListener('pointermove', seen, { passive: true }); addEventListener('pointerdown', seen, { passive: true });
  const put = (el: HTMLElement | SVGElement, k: string, v: string) => { if (el.style.getPropertyValue(k) !== v) el.style.setProperty(k, v); };
  /** Alchemy: how much of the sign shows in lead, silver and gold, its glow, and the name of the stage. */
  function dressStone(door: HTMLElement, T: number) {
    const svg = door.querySelector<SVGElement>('.gd-stone'); if (!svg || !scenes) return;
    const { i, w } = scenes.alchemyStage(T), S = scenes.STAGES;
    put(svg, '--ag', Math.min(1, w[1] + w[2] * 0.35).toFixed(2)); put(svg, '--au', Math.min(1, w[2] * 0.8 + w[3]).toFixed(2)); put(svg, '--ru', (w[3] * 0.62).toFixed(2));
    put(svg, '--sa', S.reduce((a, st, k) => a + st.strength * w[k], 0).toFixed(2));
    put(svg, '--sg', [0, 1, 2].map((c) => Math.round(S.reduce((a, st, k) => a + st.glow[c] * w[k], 0))).join(','));
    const label = door.querySelector('.gd-stage'), txt = `${S[i].name} · ${S[i].line}`;
    if (label && label.textContent !== txt) label.textContent = txt;
  }
  /** Mysticism: the pupil looks towards the pointer while it moves, and about the room when it does not. Returns where it is. */
  function lookAbout(door: HTMLElement, emb: DOMRect, dt: number, T: number) {
    const u = emb.width / 208, ex = emb.left + emb.width / 2 - 0.5 * u, ey = emb.top + emb.height / 2 - 9.3 * u, k = (v: number) => Math.max(-1, Math.min(1, v));
    let tx: number, ty: number;
    if (performance.now() - ptr.at < 5000) { tx = k((ptr.x - ex) / 220); ty = k((ptr.y - ey) / 160); }
    else { tx = Math.tanh(3 * Math.sin(T * 0.31)) * 0.85; ty = Math.tanh(2 * Math.sin(T * 0.47 + 1)) * 0.6; }
    const ease = Math.min(1, dt * 5); look.x += (tx - look.x) * ease; look.y += (ty - look.y) * ease;
    door.querySelector('.look')?.setAttribute('transform', `translate(${(look.x * 9).toFixed(2)} ${(look.y * 2.3).toFixed(2)})`);
    return { x: ex + look.x * 9 * u, y: ey + look.y * 2.3 * u };
  }
  function frame(ms: number) {
    const dt = still ? 0 : Math.min(0.05, (ms - (last || ms)) / 1000); last = ms; t += dt;
    if (!going) for (const c of root.querySelectorAll<HTMLCanvasElement>('.gd-c')) {
      const door = c.parentElement as HTMLElement, id = door.dataset.grand!, r = c.getBoundingClientRect();
      if (r.width < 2 || (!still && (r.bottom < 0 || r.top > innerHeight))) continue;   // drawn only while on screen
      if (id === 'tarot' ? !(weather && card) : !scenes) continue;
      const dpr = Math.min(lite ? 1 : 1.5, devicePixelRatio || 1), W = Math.round(r.width * dpr), H = Math.round(r.height * dpr);
      if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
      const g = c.getContext('2d')!;
      g.setTransform(dpr, 0, 0, dpr, 0, 0); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
      if (id === 'tarot') { // the weather in Tarot's window
        const f = door.querySelector('.gd-fan')!.getBoundingClientRect();
        card!.w = f.width * 0.62; card!.h = f.height;
        weather!.draw(g, r.width, r.height, f.left + f.width / 2 - r.left, f.top + f.height / 2 - r.top, t, dt, 1);
        continue;
      }
      const emb = door.querySelector('.gd-emb')!.getBoundingClientRect(), T = still ? (id === 'alchemy' ? scenes!.STILL_T : 0) : t;
      let eye: { x: number; y: number } | undefined;
      if (id === 'alchemy') dressStone(door, T);
      else if (id === 'astrology') { // the rete turns once in four minutes, the rule the other way a little faster
        // in steps of a third of a degree, so the brass is redrawn only when it has visibly moved
        const step = (a: number) => `rotate(${((Math.round(a * 3) / 3) % 360).toFixed(2)})`, rete = door.querySelector('.rete'), rule = door.querySelector('.rule');
        if (rete && rete.getAttribute('transform') !== step(T * 1.5)) rete.setAttribute('transform', step(T * 1.5));
        if (rule && rule.getAttribute('transform') !== step(38 - T * 4.2)) rule.setAttribute('transform', step(38 - T * 4.2));
      } else if (id === 'mysticism') { const e = lookAbout(door, emb, dt, T); eye = { x: e.x - r.left, y: e.y - r.top }; }
      g.clearRect(0, 0, r.width, r.height);
      scenes!.SCENES[id]?.({ g, w: r.width, h: r.height, cx: emb.left + emb.width / 2 - r.left, cy: emb.top + emb.height / 2 - r.top, size: emb.width, t: T, dt, lite, eye });
    }
    if (going && fc) flood(dt);
  }
  function flood(dt: number) {
    const f = going!, g = fc!.getContext('2d')!, w = innerWidth, h = innerHeight, dpr = Math.min(1.5, devicePixelRatio || 1), look = LOOK[f.id];
    if (fc!.width !== Math.round(w * dpr)) { fc!.width = Math.round(w * dpr); fc!.height = Math.round(h * dpr); }
    f.k = Math.min(1, f.k + (dt || 0.05) / 1.1);
    const e = f.k * f.k * (3 - 2 * f.k), R = e * Math.hypot(Math.max(f.x, w - f.x), Math.max(f.y, h - f.y)) * 1.06, fade = 1 - f.k * f.k;
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
    g.save(); g.beginPath(); g.arc(f.x, f.y, R, 0, TAU); g.clip();
    g.fillStyle = look.fill; g.fillRect(0, 0, w, h);
    if (f.id === 'tarot' && weather && card) { card.w = Math.min(300, w * 0.62); card.h = card.w * 1.7576; weather.draw(g, w, h, w * 0.5, h * 0.42, t, dt, 1); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; }
    else if (f.id === 'kabbalah' || f.id === 'mysticism') { // golden light from the Crown above, or the eye's green light rising from below
      const up = f.id === 'kabbalah', cy = up ? -h * 0.05 : h * 0.95, glow = g.createRadialGradient(w / 2, cy, 0, w / 2, cy, Math.hypot(w, h) * 0.7);
      glow.addColorStop(0, up ? 'rgba(255,234,186,.3)' : 'rgba(150,250,200,.28)'); glow.addColorStop(0.35, up ? 'rgba(50,72,190,.16)' : 'rgba(40,190,170,.13)'); glow.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = glow; g.fillRect(0, 0, w, h); }
    else if (f.id === 'alchemy') { const warm = g.createRadialGradient(w / 2, h * 0.36, 0, w / 2, h * 0.36, Math.hypot(w, h) * 0.5); warm.addColorStop(0, 'rgba(214,170,84,.3)'); warm.addColorStop(0.4, 'rgba(120,80,30,.12)'); warm.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = warm; g.fillRect(0, 0, w, h); }
    else { g.globalCompositeOperation = 'lighter'; g.lineCap = 'round'; // stars drawn out into streaks as the night rushes past
      const ray = f.id === 'quantum' ? '220,190,255' : '206,218,255';
      for (const [a, at, br] of f.rays) { const r0 = R * at, r1 = r0 + R * 0.16 * br; g.strokeStyle = `rgba(${ray},${0.5 * br * (1 - e * 0.6)})`; g.lineWidth = 0.6 + br; g.beginPath(); g.moveTo(f.x + Math.cos(a) * r0, f.y + Math.sin(a) * r0); g.lineTo(f.x + Math.cos(a) * r1, f.y + Math.sin(a) * r1); g.stroke(); } }
    g.restore(); g.globalCompositeOperation = 'lighter';
    const lip = g.createRadialGradient(f.x, f.y, Math.max(0, R - 160), f.x, f.y, R + 28);
    lip.addColorStop(0, `rgba(${look.glow},0)`); lip.addColorStop(0.72, `rgba(${look.glow},${0.4 * fade})`); lip.addColorStop(0.85, `rgba(${look.lip},${0.95 * fade})`); lip.addColorStop(1, `rgba(${look.glow},0)`);
    g.fillStyle = lip; g.fillRect(0, 0, w, h);
    if (f.k >= 1) { const href = f.href; going = null; location.href = href; }
  }
  function start() {
    if (raf) return;
    if (still) { frame(performance.now()); return; }
    const tick = (ms: number) => {
      if (document.hidden || (!shown() && !going)) { raf = 0; return; }
      raf = requestAnimationFrame(tick);
      if (!going && ms - last < (lite ? 40 : 30)) return;
      frame(ms);
    };
    raf = requestAnimationFrame(tick);
  }
  root.addEventListener('click', (e) => {
    const a = (e.target as HTMLElement).closest<HTMLAnchorElement>('a[data-grand]'); if (!a || e.metaKey || e.ctrlKey || e.shiftKey || still) return;
    e.preventDefault(); if (going) return;
    const r = a.getBoundingClientRect();
    if (!fc) { fc = document.createElement('canvas'); fc.className = 'gd-flood'; fc.setAttribute('aria-hidden', 'true'); document.body.append(fc); }
    fc.hidden = false; a.classList.add('chosen');
    going = { id: a.dataset.grand!, href: a.getAttribute('href')!, x: e.clientX || r.left + r.width / 2, y: e.clientY || r.top + r.height / 2, k: 0, rays: Array.from({ length: 90 }, () => [Math.random() * TAU, 0.12 + Math.random() * 0.7, 0.3 + Math.random() * 0.7]) };
    start();
  });
  // coming back with the browser's Back button: the flood is put away and the doors are as they were
  addEventListener('pageshow', (e) => { if (!e.persisted) return; going = null; if (fc) { fc.hidden = true; fc.getContext('2d')!.clearRect(0, 0, fc.width, fc.height); } root.querySelectorAll('.gd.chosen').forEach((x) => x.classList.remove('chosen')); start(); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) start(); });
  new MutationObserver(() => start()).observe(root, { attributes: true, attributeFilter: ['hidden', 'class'] });
  // with motion reduced the scenes are drawn once, so again whenever Home redraws its doors
  if (still) new MutationObserver((list) => { if (list.some((m) => [...m.addedNodes].some((n) => n instanceof Element && n.querySelector('.gd-c')))) start(); }).observe(root, { childList: true, subtree: true });
  wireGrand.wake = start;
}
/** Starts the doors' weather again after Home has been away. */
wireGrand.wake = () => {};
