// A stage of the Great Work as a journey (the stage pages of src/deck/elements.ts). The reader goes down through the
// stage in eleven milestones, along a winding gold path with a light walking it, while beside the words the
// closed vessel stands over its fire and the matter in it changes as they read: lead-grey going black, rotting
// and then shimmering in the peacock's tail; washed white under falling dew; yellowing as the dawn comes up through
// it; fired red until the Stone is made. Each stage starts where the last one ended, so the four read as one Work.
// The words are all of the stage's guide (src/guide/alchemy-stages.ts); the pictures are in ./emblems.ts.
import { STAGE_GUIDES, type StageGuide } from '../guide/alchemy-stages';
import { DECK } from '../correspondences';
import { eggPic, stonePic } from '../work/vessels';
import { STAGES as VESSELS } from '../work/facts';
import { EMBLEMS, OPERATIONS, opKey } from './emblems';

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];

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
/** The bottle of the stage before, and over it, coming through as the reader goes down, this stage's own. Both stand in
 *  the same place, so only the matter in the glass is seen to change; behind it is its light, and under it the fire. */
function vesselHtml(i: number): string {
  const was = i ? VESSELS[i - 1] : 'raw', now = VESSELS[i];
  return `<div class="jv-pot"><i class="jv-halo"></i><i class="jv-fire"></i><span class="jv-was">${eggPic(was)}</span><span class="jv-now">${eggPic(now, true)}</span><i class="jv-iris"></i>
    <span class="jv-rock"><span class="jv-was">${stonePic(was)}</span><span class="jv-now">${stonePic(now)}</span></span></div>`;
}
const smooth = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
interface VesselState { now: number; glow: string; glowA: number; fire: number; iris: number }
/** What the bottle holds at each point of a stage, p from 0 to 1: the end of one stage is the start of the next. */
const VESSEL: ((p: number) => VesselState)[] = [
  (p) => ({ now: smooth(0.08, 0.7, p), glow: '96,84,120', glowA: 0.4 + p * 0.1, fire: 0.95 - smooth(0.15, 0.45, p) * 0.45, iris: smooth(0.8, 0.95, p) }),
  (p) => ({ now: smooth(0.15, 0.85, p), glow: '206,222,255', glowA: 0.2 + smooth(0.2, 1, p) * 0.4, fire: 0.42, iris: 1 - smooth(0, 0.16, p) }),
  (p) => ({ now: smooth(0.12, 0.8, p), glow: '255,204,92', glowA: 0.3 + p * 0.35, fire: 0.7, iris: 0 }),
  (p) => ({ now: smooth(0.1, 0.72, p), glow: '255,70,36', glowA: 0.4 + p * 0.35, fire: 1, iris: 0 }),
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
      + panel('The four stages of the Work', `<div class="arts four">${stages.map((o, k) => `<button class="art${k === i ? ' here' : ''}" data-to="${o.id}" style="--el:${o.el};--el2:${o.el2}">${eggPic(VESSELS[k])}<b>${o.name}</b><small class="lbl">${esc(STAGE_GUIDES[k].english)}</small></button>`).join('')}</div>
        <p class="opp">Black, white, yellow, red: the matter dies, is washed, dawns and is made whole, and the wheel turns again.</p>`),
  ];
  return `<div class="journey" data-stage="${i}">
    <aside class="jv" aria-hidden="true"><div class="jv-box">${vesselHtml(i)}</div>
      <div class="jv-cap"><p class="lbl jv-ch">Milestone I · ${MILES[0]}</p><p class="jv-st">${STATES[i][0]}</p><div class="jv-bar"><i></i></div></div></aside>
    <div class="jr"><svg class="jr-path" aria-hidden="true"><path class="jr-base"/><path class="jr-lit"/><g class="jr-nodes"></g><circle class="jr-walk" r="4.5"/></svg>${chapters.map((x, k) => ch(k, x)).join('')}</div>
  </div>`;
}

/** Sets the journey going: the path and its walker follow the scroll, and the vessel follows the path. Returns the way to stop it. */
export function mountJourney(view: HTMLElement): () => void {
  const root = view.querySelector<HTMLElement>('.journey'); if (!root) return () => {};
  const stage = Number(root.dataset.stage), jr = root.querySelector<HTMLElement>('.jr')!, path = jr.querySelector<SVGSVGElement>('.jr-path')!;
  const base = path.querySelector<SVGPathElement>('.jr-base')!, lit = path.querySelector<SVGPathElement>('.jr-lit')!, nodes = path.querySelector<SVGGElement>('.jr-nodes')!, walk = path.querySelector<SVGCircleElement>('.jr-walk')!;
  const vessel = root.querySelector<HTMLElement>('.jv-pot')!, chLbl = root.querySelector<HTMLElement>('.jv-ch')!, stLbl = root.querySelector<HTMLElement>('.jv-st')!, bar = root.querySelector<HTMLElement>('.jv-bar i')!;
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
    const p = H ? y / H : 0, v = VESSEL[stage](p);
    const set = (k: string, val: string) => { if (vessel.style.getPropertyValue(k) !== val) vessel.style.setProperty(k, val); };
    set('--now', v.now.toFixed(3)); set('--glow', v.glow); set('--glowA', v.glowA.toFixed(3)); set('--fire', v.fire.toFixed(3)); set('--iris', (v.iris * 0.6).toFixed(3));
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
