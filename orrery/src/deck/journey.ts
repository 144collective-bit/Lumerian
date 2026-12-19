// A stage of the Great Work as a journey (the stage pages of src/deck/elements.ts). The reader goes down through the
// stage in eleven milestones, along a winding gold path with a light walking it, while beside the words the
// philosophers' egg sits over its furnace and the matter in it changes as they read: lead-grey going black, rotting
// and then shimmering in the peacock's tail; washed white under falling dew; yellowing as the dawn comes up through
// it; fired red until the Stone forms in it. Each stage starts where the last one ended, so the four read as one Work.
// The words are all of the stage's guide (src/guide/alchemy-stages.ts); the pictures are in ./emblems.ts.
import { STAGE_GUIDES, type StageGuide } from '../guide/alchemy-stages';
import { DECK } from '../correspondences';
import { stone } from '../stone';
import { stoneSvg, stoneLayers } from './stages';
import { EMBLEMS, OPERATIONS, opKey } from './emblems';

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

/** The images of each stage, in the order its guide lists them. */
const PICTURES = [
  ['crow', 'blacksun', 'wolf', 'skull', 'dragon', 'dunghill'],
  ['dove', 'swan', 'luna', 'dew', 'lily', 'peacock'],
  ['dawn', 'cock', 'eagle', 'flower', 'rider', 'leaven'],
  ['king', 'rebis', 'phoenix', 'pelican', 'lion', 'ouroboros'],
];
/** The milestones on the way down through a stage. */
const MILES = ['The threshold', 'Into the vessel', 'The operations', 'The images', 'Signs on the road', 'Working with it', 'Pitfalls', 'In the cards', 'In the sky', 'Questions to carry', 'The way on'];
/** What the matter in the egg is doing, a fifth of the way at a time. */
const STATES = [
  ['The matter goes in, grey as lead', 'Calcining: burned down to ash', 'Putrefying: rotting in its own moisture', 'The raven’s head: black all through', 'The peacock’s tail: every colour on the black'],
  ['Black, from the night before', 'Washing: dew on the black earth', 'Grey, and lightening', 'White foliated earth', 'Shining white: the white stone'],
  ['White, and waiting', 'The ferment goes in', 'Straw-yellow, ripening', 'Citrine: the dawn in the glass', 'Gold, deepening towards red'],
  ['Gold, under the full fire', 'Orange, then crimson', 'Fixed: it no longer flies', 'The red stone', 'Projected: lead into gold'],
];

// ───────────────────────────────── the vessel ─────────────────────────────────
type RGB = [number, number, number];
const EGG = 'M100 44 C130 44 148 104 148 152 C148 198 128 224 100 224 C72 224 52 198 52 152 C52 104 70 44 100 44 Z';
const hash = (i: number) => { const s = Math.sin(i * 12.9898 + 4.1) * 43758.5453; return s - Math.floor(s); };
function vesselSvg(): string {
  const st = stone(100, 176, 26), rays = Array.from({ length: 24 }, (_, k) => { const a = (k / 24) * Math.PI * 2, r0 = 86, r1 = k % 2 ? 108 : 124;
    return `M${(100 + Math.cos(a) * r0).toFixed(1)} ${(140 + Math.sin(a) * r0).toFixed(1)} L${(100 + Math.cos(a) * r1).toFixed(1)} ${(140 + Math.sin(a) * r1).toFixed(1)}`; }).join(' ');
  const bubbles = Array.from({ length: 11 }, (_, k) => `<circle class="jv-b" cx="${(66 + hash(k) * 68).toFixed(1)}" cy="218" r="${(1.6 + hash(k + 20) * 2.6).toFixed(1)}" style="animation-duration:${(3 + hash(k + 40) * 3).toFixed(2)}s;animation-delay:-${(hash(k + 60) * 6).toFixed(2)}s"/>`).join('');
  const drops = Array.from({ length: 6 }, (_, k) => { const x = 70 + hash(k + 80) * 60; return `<path class="jv-d" d="M${x.toFixed(1)} 62 C${(x - 2.6).toFixed(1)} 67 ${(x - 2.6).toFixed(1)} 70 ${x.toFixed(1)} 70 C${(x + 2.6).toFixed(1)} 70 ${(x + 2.6).toFixed(1)} 67 ${x.toFixed(1)} 62 Z" style="animation-duration:${(2 + hash(k + 90) * 1.6).toFixed(2)}s;animation-delay:-${(hash(k + 100) * 3).toFixed(2)}s"/>`; }).join('');
  const vapour = Array.from({ length: 6 }, (_, k) => `<circle class="jv-v" cx="${(70 + hash(k + 120) * 60).toFixed(1)}" cy="124" r="${(8 + hash(k + 130) * 8).toFixed(1)}" style="animation-duration:${(4 + hash(k + 140) * 3).toFixed(2)}s;animation-delay:-${(hash(k + 150) * 6).toFixed(2)}s"/>`).join('');
  const smoke = Array.from({ length: 4 }, (_, k) => `<circle class="jv-s" cx="${(64 + k * 24).toFixed(1)}" cy="${(80 + hash(k + 160) * 30).toFixed(1)}" r="${(22 + hash(k + 170) * 10).toFixed(1)}" style="animation-delay:-${(k * 2.3).toFixed(2)}s"/>`).join('');
  const wave = (k: number) => `M40 128 Q70 ${128 + k} 100 128 T160 128 L160 232 L40 232 Z`;
  const flame = (x: number, s: number, k: number) => `<g class="jv-fl" style="animation-delay:-${(k * 0.3).toFixed(1)}s;transform-origin:${x}px 300px"><path d="M${x} 300 C${x - 9 * s} ${300 - 9 * s} ${x - 7 * s} ${300 - 18 * s} ${x} ${300 - 30 * s} C${x + 7 * s} ${300 - 18 * s} ${x + 9 * s} ${300 - 9 * s} ${x} 300 Z"/><path class="core" d="M${x} 299 C${x - 3.5 * s} ${296 - 4 * s} ${x - 3.5 * s} ${296 - 9 * s} ${x} ${296 - 15 * s} C${x + 3.5 * s} ${296 - 9 * s} ${x + 3.5 * s} ${296 - 4 * s} ${x} 299 Z"/></g>`;
  const ln = (dd: string, i: number, cls = 'd') => `<path class="${cls}" d="${dd}" pathLength="1" style="--i:${i}"/>`;
  return `<svg class="jv-svg" viewBox="0 0 200 300" aria-hidden="true">
    <defs>
      <clipPath id="jv-egg"><path d="${EGG}"/></clipPath>
      <radialGradient id="jv-glow"><stop offset="0" style="stop-color:rgb(var(--glow));stop-opacity:.9"/><stop offset=".45" style="stop-color:rgb(var(--glow));stop-opacity:.25"/><stop offset="1" style="stop-color:rgb(var(--glow));stop-opacity:0"/></radialGradient>
      <linearGradient id="jv-iris" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2fe0c0"/><stop offset=".3" stop-color="#3a6bff"/><stop offset=".55" stop-color="#c04dff"/><stop offset=".8" stop-color="#ffd35a"/><stop offset="1" stop-color="#2fe0c0"/>${still ? '' : '<animateTransform attributeName="gradientTransform" type="rotate" from="0 .5 .5" to="360 .5 .5" dur="7s" repeatCount="indefinite"/>'}</linearGradient>
    </defs>
    <circle class="jv-halo" cx="100" cy="140" r="130" fill="url(#jv-glow)"/>
    <path class="jv-rays" d="${rays}"/>
    <g class="jv-fire">${flame(90, 1, 0)}${flame(100, 1.35, 1)}${flame(110, 1, 2)}</g>
    <g class="jv-furn">${ln('M56 300 L56 236 L144 236 L144 300', 0)}${ln('M82 300 L82 276 Q100 258 118 276 L118 300', 1)}${ln('M56 252 L144 252 M56 268 L82 268 M118 268 L144 268 M78 236 L78 252 M100 236 L100 252 M122 236 L122 252 M68 252 L68 268 M132 252 L132 268 M68 284 L82 284 M118 284 L132 284', 2, 'd faint')}${ln('M74 216 L66 236 M126 216 L134 236 M100 224 L100 236', 2)}</g>
    <g clip-path="url(#jv-egg)">
      <rect x="40" y="36" width="120" height="196" fill="rgba(4,3,3,.72)"/>
      <g class="jv-smoke">${smoke}</g>
      <g class="jv-vap">${vapour}</g>
      <path class="jv-liq" d="${wave(-6)}">${still ? '' : `<animate attributeName="d" values="${wave(-6)};${wave(6)};${wave(-6)}" dur="4.5s" repeatCount="indefinite"/>`}</path>
      <rect class="jv-iris" x="40" y="118" width="120" height="114" fill="url(#jv-iris)"/>
      <g class="jv-bub">${bubbles}</g>
      <g class="jv-drop">${drops}</g>
      <g class="jv-stone">${[st.outer, st.tri, st.square, st.inner].map((p) => `<path d="${p}"/>`).join('')}</g>
      <rect x="64" y="60" width="9" height="140" rx="4.5" fill="rgba(255,255,255,.07)"/>
    </g>
    <g class="jv-glass">${ln(EGG, 1)}${ln('M92 46 L92 20 M108 46 L108 20', 2)}${ln('M86 20 L114 20 L114 12 L86 12 Z', 3)}</g>
    <circle class="jv-seal" cx="100" cy="16" r="4"/>
  </svg>`;
}
const smooth = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const bump = (a: number, b: number, c: number, e: number, x: number) => smooth(a, b, x) * (1 - smooth(c, e, x));
function ramp(stops: [number, RGB][], p: number): RGB {
  for (let k = 1; k < stops.length; k++) if (p <= stops[k][0]) { const [a, ca] = stops[k - 1], [b, cb] = stops[k], t = (p - a) / (b - a || 1); return [0, 1, 2].map((j) => ca[j] + (cb[j] - ca[j]) * t) as RGB; }
  return stops[stops.length - 1][1];
}
interface VesselState { mat: RGB; glow: RGB; glowA: number; fire: number; smoke: number; bub: number; vap: number; drop: number; iris: number; stone: number; rays: number }
/** What the egg holds at each point of a stage, p from 0 to 1: the end of one stage is the start of the next. */
const VESSEL: ((p: number) => VesselState)[] = [
  (p) => ({ mat: ramp([[0, [132, 126, 120]], [0.3, [84, 76, 76]], [0.6, [36, 30, 36]], [0.85, [14, 12, 16]], [1, [14, 12, 16]]], p), glow: [96, 84, 120], glowA: 0.28 + p * 0.1,
    fire: 0.95 - smooth(0.15, 0.45, p) * 0.45, smoke: bump(0.05, 0.25, 0.55, 0.8, p), bub: bump(0.3, 0.45, 0.75, 0.88, p), vap: 0, drop: 0, iris: smooth(0.8, 0.95, p), stone: 0, rays: 0 }),
  (p) => ({ mat: ramp([[0, [14, 12, 16]], [0.3, [70, 70, 78]], [0.65, [186, 192, 206]], [1, [244, 248, 255]]], p), glow: [206, 222, 255], glowA: 0.2 + smooth(0.2, 1, p) * 0.55,
    fire: 0.42, smoke: 0, bub: 0.15, vap: bump(0.3, 0.5, 0.85, 1, p) * 0.8, drop: bump(0.05, 0.2, 0.75, 0.92, p), iris: 1 - smooth(0, 0.16, p), stone: 0, rays: 0 }),
  (p) => ({ mat: ramp([[0, [244, 248, 255]], [0.35, [246, 236, 196]], [0.7, [244, 212, 120]], [1, [240, 186, 64]]], p), glow: [255, 204, 92], glowA: 0.35 + p * 0.45,
    fire: 0.7, smoke: 0, bub: bump(0.1, 0.25, 0.65, 0.85, p), vap: 0.35, drop: 0, iris: 0, stone: smooth(0.75, 1, p) * 0.25, rays: smooth(0.3, 0.9, p) }),
  (p) => ({ mat: ramp([[0, [240, 186, 64]], [0.35, [240, 120, 46]], [0.7, [206, 46, 30]], [1, [160, 18, 22]]], p), glow: [255, 70, 36], glowA: 0.5 + p * 0.4,
    fire: 1, smoke: 0, bub: 0.2 * (1 - smooth(0.3, 0.6, p)), vap: 0.15, drop: 0, iris: 0, stone: 0.25 + smooth(0.3, 0.7, p) * 0.75, rays: 0.3 + p * 0.3 }),
];

// ───────────────────────────────── the page ─────────────────────────────────
export interface StageLink { id: string; name: string; el: string; el2: string }
const panel = (h: string, inner: string, cls = '') => `<article class="panel ${cls}"><header><h3>${esc(h)}</h3></header>${inner}</article>`;
const dl = (rows: [string, string][], cls: string) => `<dl class="${cls}">${rows.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>`;
const list = (tag: 'ul' | 'ol', rows: string[], cls: string) => `<${tag} class="${cls}">${rows.map((r) => `<li>${esc(r)}</li>`).join('')}</${tag}>`;

/** The journey through stage i, from the threshold to the way on into the next. */
export function journeyHtml(i: number, stages: StageLink[]): string {
  const s: StageGuide = STAGE_GUIDES[i], next = stages[(i + 1) % 4];
  const ch = (k: number, inner: string) => `<section class="jr-ch"><header class="jr-mile"><p class="lbl">Milestone ${ROMAN[k]}</p><h2>${MILES[k]}</h2></header>${inner}</section>`;
  const chapters = [
    panel('At a glance', `${dl(s.facts, 'facts')}<p class="opp">Its old Greek name is ${esc(s.greek)}: one of the four colours the first alchemists counted, black, white, yellow and red.</p>`)
      + panel('Its saying', `<blockquote class="motto"><p class="la">${esc(s.motto.text)}</p><p>${esc(s.motto.english)}</p><cite class="lbl">${esc(s.motto.from)}</cite></blockquote>`, 'quote'),
    s.body.map((b) => panel(b.h ?? s.name, b.p.map((p) => `<p>${esc(p)}</p>`).join(''), 'prose')).join(''),
    panel('The work done in the vessel', `<ol class="opflow">${s.operations.map(([t, w], k) => `<li class="op-c" style="--k:${k}"><div class="op-v">${OPERATIONS[opKey(t)] ?? ''}</div><div class="op-t"><b><span>${k + 1}</span>${esc(t)}</b><p>${esc(w)}</p></div></li>`).join('')}</ol>`),
    panel('What the alchemists drew', `<div class="embs">${s.images.map(([t, w], k) => `<figure class="emb-c" style="--k:${k}">${EMBLEMS[PICTURES[i][k]] ?? ''}<figcaption><b>${esc(t)}</b><span>${esc(w)}</span></figcaption></figure>`).join('')}</div>`),
    panel('How you know you are in it', list('ul', s.signs, 'ticks')),
    panel('Steps you can take', list('ol', s.practices, 'steps')),
    panel('What goes wrong', dl(s.traps, 'ops traps')),
    panel('Its cards', `<div class="cardrow">${s.cards.map(([slug, why]) => { const c = DECK.find((x) => x.slug === slug);
      return `<a class="tcard" href="deck.html#${slug}"><img src="tarot/${slug}.webp" alt="" loading="lazy"/><span><b>${esc(c?.title ?? slug)}</b><small>${esc(why)}</small></span></a>`; }).join('')}</div>`),
    panel('Where it shows in the sky', s.sky.map((p) => `<p>${esc(p)}</p>`).join(''), 'prose'),
    panel('Questions to sit with', list('ol', s.prompts, 'asks')),
    panel('How it ends', `<p>${esc(s.ends)}</p><p class="opp"><button data-to="${next.id}">${i === 3 ? 'And again, from the dark: Nigredo ›' : `On to ${next.name}, ${STAGE_GUIDES[i + 1].english.toLowerCase()} ›`}</button></p>`, 'prose')
      + panel('The four stages of the Work', `<div class="arts four">${stages.map((o, k) => `<button class="art${k === i ? ' here' : ''}" data-to="${o.id}" style="--el:${o.el};--el2:${o.el2}">${stoneSvg(stoneLayers(k))}<b>${o.name}</b><small class="lbl">${esc(STAGE_GUIDES[k].english)}</small></button>`).join('')}</div>
        <p class="opp">Black, white, yellow, red: the matter dies, is washed, dawns and is made whole, and the wheel turns again.</p>`),
  ];
  return `<div class="journey" data-stage="${i}">
    <aside class="jv" aria-hidden="true"><div class="jv-box">${vesselSvg()}</div>
      <div class="jv-cap"><p class="lbl jv-ch">Milestone I · ${MILES[0]}</p><p class="jv-st">${STATES[i][0]}</p><div class="jv-bar"><i></i></div></div></aside>
    <div class="jr"><svg class="jr-path" aria-hidden="true"><path class="jr-base"/><path class="jr-lit"/><g class="jr-nodes"></g><circle class="jr-walk" r="4.5"/></svg>${chapters.map((x, k) => ch(k, x)).join('')}</div>
  </div>`;
}

/** Sets the journey going: the path and its walker follow the scroll, and the vessel follows the path. Returns the way to stop it. */
export function mountJourney(view: HTMLElement): () => void {
  const root = view.querySelector<HTMLElement>('.journey'); if (!root) return () => {};
  const stage = Number(root.dataset.stage), jr = root.querySelector<HTMLElement>('.jr')!, path = jr.querySelector<SVGSVGElement>('.jr-path')!;
  const base = path.querySelector<SVGPathElement>('.jr-base')!, lit = path.querySelector<SVGPathElement>('.jr-lit')!, nodes = path.querySelector<SVGGElement>('.jr-nodes')!, walk = path.querySelector<SVGCircleElement>('.jr-walk')!;
  const vessel = root.querySelector<SVGSVGElement>('.jv-svg')!, chLbl = root.querySelector<HTMLElement>('.jv-ch')!, stLbl = root.querySelector<HTMLElement>('.jv-st')!, bar = root.querySelector<HTMLElement>('.jv-bar i')!;
  let pts: { x: number; y: number }[] = [], len = 0, H = 0, raf = 0, lastKey = '';

  function layout() {
    const wide = innerWidth >= 900, gw = wide ? 64 : 30, xs = wide ? [13, 51] : [9, 21];
    H = jr.offsetHeight;
    pts = [...jr.querySelectorAll<HTMLElement>('.jr-mile')].map((m, k) => ({ x: xs[k % 2], y: m.offsetTop + (wide ? 30 : 24) }));
    let dd = `M${xs[1]} 0`, px = xs[1], py = 0;
    for (const p of [...pts, { x: xs[pts.length % 2], y: H - 4 }]) { const my = (py + p.y) / 2; dd += ` C${px} ${my.toFixed(1)} ${p.x} ${my.toFixed(1)} ${p.x} ${p.y.toFixed(1)}`; px = p.x; py = p.y; }
    path.setAttribute('width', String(gw)); path.setAttribute('height', String(H)); path.setAttribute('viewBox', `0 0 ${gw} ${H}`);
    base.setAttribute('d', dd); lit.setAttribute('d', dd);
    len = lit.getTotalLength(); lit.style.strokeDasharray = `${len} ${len}`;
    const r = wide ? 11 : 8.5;
    nodes.innerHTML = pts.map((p, k) => `<g class="jr-n"><circle cx="${p.x}" cy="${p.y.toFixed(1)}" r="${r}"/><text x="${p.x}" y="${(p.y + r * 0.34).toFixed(1)}" text-anchor="middle" style="font-size:${wide ? 8 : 6.5}px">${ROMAN[k]}</text></g>`).join('');
    lastKey = ''; update();
  }
  function update() {
    raf = 0; if (!len) return;
    const y = Math.max(0, Math.min(H, innerHeight * 0.46 - jr.getBoundingClientRect().top));
    let lo = 0, hi = len;
    for (let k = 0; k < 16; k++) { const m = (lo + hi) / 2; if (lit.getPointAtLength(m).y < y) lo = m; else hi = m; }
    lit.style.strokeDashoffset = String(len - lo);
    const pt = lit.getPointAtLength(lo); walk.setAttribute('cx', pt.x.toFixed(1)); walk.setAttribute('cy', pt.y.toFixed(1));
    let at = 0; [...nodes.children].forEach((n, k) => { const on = y >= pts[k].y - 1; n.classList.toggle('on', on); if (on) at = k; });
    const p = H ? y / H : 0, v = VESSEL[stage](p), mix = (c: RGB, w: number) => c.map((x) => Math.round(x + (255 - x) * w)).join(',');
    const set = (k: string, val: string) => { if (vessel.style.getPropertyValue(k) !== val) vessel.style.setProperty(k, val); };
    set('--mat', v.mat.map(Math.round).join(',')); set('--mat2', mix(v.mat, 0.45)); set('--glow', v.glow.join(','));
    set('--glowA', v.glowA.toFixed(3)); set('--fire', v.fire.toFixed(3)); set('--smoke', v.smoke.toFixed(3)); set('--bub', v.bub.toFixed(3)); set('--vap', v.vap.toFixed(3));
    set('--drop', v.drop.toFixed(3)); set('--iris', (v.iris * 0.55).toFixed(3)); set('--stone', v.stone.toFixed(3)); set('--rays', v.rays.toFixed(3));
    bar.style.transform = `scaleX(${p.toFixed(4)})`;
    const key = `${at}|${Math.min(4, Math.floor(p * 5))}`;
    if (key !== lastKey) { lastKey = key; chLbl.textContent = `Milestone ${ROMAN[at]} · ${MILES[at]}`; stLbl.textContent = STATES[stage][Math.min(4, Math.floor(p * 5))]; }
  }
  const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
  let resizing = 0;
  const ro = new ResizeObserver(() => { cancelAnimationFrame(resizing); resizing = requestAnimationFrame(layout); });
  ro.observe(jr);
  addEventListener('scroll', onScroll, { passive: true });
  requestAnimationFrame(layout);
  return () => { removeEventListener('scroll', onScroll); ro.disconnect(); cancelAnimationFrame(raf); cancelAnimationFrame(resizing); };
}
