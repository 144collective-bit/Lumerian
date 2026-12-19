// The Quantum page: the explorer. Eight stages of the geometry of the vacuum, grown from one point. Each stage
// plays its growth and holds; the slider scrubs it by hand; any part of the shape can be chosen to open its card;
// and four tabs go deeper into the stage: the geometry, Haramein's physics, the traditions in Lumerian's library,
// and the symbols as each tradition reads them. The shape is scene.ts; the words are content.ts.
import '@fontsource/cinzel/latin-400.css';
import '@fontsource/cinzel/latin-500.css';
import '@fontsource/inter/latin-400.css';
import '@fontsource/inter/latin-600.css';
import './quantum.css';
import '../pageHeader.css';
import { STAGES, PARTS, TABS, type Tab, type Link, type PartKind } from './content';
import type { QuantumScene, Pick } from './scene';
import { PATHS } from '../cards';
import { SPHERES as SEPHIROTH } from '../kabbalah/spheres';
import { PATH_TEXTS } from '../kabbalah/paths';

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const $ = <T extends HTMLElement = HTMLElement>(s: string) => document.querySelector<T>(s)!;
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
/** how long each stage takes to grow when played, in seconds */
const GROW = [10, 9, 8.5, 11, 17, 11, 9, 11];
// The shape and three.js (about 160 kB) come after the page: the words, the stages and the panel show at once,
// and the download starts here, before anything else runs, so it is not waiting on them either.
const sceneCode = import('./scene');

// ---- the page ----
document.querySelector('.app')!.innerHTML = `
  <header class="top">
    <a class="lbl back" href="./">← Lumerian</a>
    <div class="title"><p class="lbl">The geometry of the vacuum · eight stages from one point</p><h1>Quantum</h1></div>
    <a class="lbl side" href="quantum/black-whole.html">The Black Whole course ›</a>
  </header>
  <main class="stage">
    <section class="vis" aria-label="The shape. Drag to turn it; choose any part to open it.">
      <canvas class="gl"></canvas>
      <div class="ov chip lbl st-chip"><i></i><span></span></div>
      <div class="ov count" aria-live="polite"></div>
      <p class="ov cap" aria-live="polite"></p>
      <div class="ov ring" hidden></div>
      <div class="ov tip lbl" hidden></div>
      <div class="ov bar">
        <button class="ctl play" aria-label="Play this stage"><svg viewBox="0 0 24 24"><path class="pl" d="M9 6v12M15 6v12"/><path class="pa" d="M8 5.5v13l11-6.5z"/></svg></button>
        <input class="grow" type="range" min="0" max="1000" value="0" aria-label="How far this stage has grown" />
        <button class="ctl flatv" aria-pressed="false" title="Look straight down the diagonal"><svg viewBox="0 0 24 24"><path d="M12 3l8 4.6v8.8L12 21l-8-4.6V7.6z"/><path d="M12 3v18M4 7.6l16 8.8M20 7.6L4 16.4"/></svg></button>
        <div class="lay-w"><button class="ctl lay" aria-expanded="false" title="Layers"><svg viewBox="0 0 24 24"><path d="M12 4l9 5-9 5-9-5z"/><path d="M3 14l9 5 9-5"/></svg></button><div class="layers" hidden></div></div>
      </div>
    </section>
    <aside class="panel" aria-live="polite"></aside>
  </main>
  <nav class="stages" aria-label="The eight stages"></nav>`;

const canvas = $<HTMLCanvasElement>('.gl'), vis = $('.vis'), panel = $('.panel');
/** the shape: set once scene.ts has loaded; until then every use of it below is skipped */
let scene!: QuantumScene;

let stage = 0, playing = !still, tab: Tab = 'geometry';
const grow = $<HTMLInputElement>('.grow'), playBtn = $('.play');

// ---- the stages along the foot ----
$('.stages').innerHTML = `<button class="nav prev" aria-label="Previous stage"><svg viewBox="0 0 24 12"><path d="M6 1L1 6l5 5M1 6h23"/></svg></button><ol>${STAGES.map((s, i) => `<li><button data-s="${i}"><span class="rn">${s.n}</span><span class="nm">${esc(s.name)}</span></button></li>`).join('')}</ol><button class="nav next" aria-label="Next stage"><svg viewBox="0 0 24 12"><path d="M18 1l5 5-5 5M23 6H0"/></svg></button>`;
const stageBtns = [...document.querySelectorAll<HTMLButtonElement>('.stages ol button')];

// ---- layers ----
$('.layers').addEventListener('change', (e) => { if (!scene) return; const el = e.target as HTMLInputElement; scene.layers[el.dataset.l as keyof typeof scene.layers] = el.checked; });
$('.lay').onclick = () => { const l = $('.layers'); l.hidden = !l.hidden; $('.lay').setAttribute('aria-expanded', String(!l.hidden)); };
$('.flatv').onclick = () => { if (!scene) return; scene.flatView = !scene.flatView; $('.flatv').setAttribute('aria-pressed', String(scene.flatView)); };

// ---- the panel ----
const linkHtml = (l: Link) => `<a class="lk" href="${esc(l.href)}"><b>${esc(l.label)}</b>${l.under ? `<small>${esc(l.under)}</small>` : ''}<span aria-hidden="true">›</span></a>`;
function partCard(p: Pick): string {
  if (p.kind === 'sephirah') {
    const s = SEPHIROTH[p.i];
    return card(`${s.n}. ${s.name} · ${s.meaning}`, s.kicker, [s.body[0]], [{ from: 'Heaven', text: s.heaven[1] }, { from: 'Archangel', text: s.archangel[0] }, ...(p.i === 5 ? [{ from: 'On the Flower', text: 'At the singularity: the centre of everything grown so far.' }] : [])], [{ href: `kabbalah.html#${s.id}`, label: `${s.name} in Lumerian’s Kabbalah`, under: s.titles }], s.he);
  }
  if (p.kind === 'path') {
    const pt = PATHS[p.i], t = PATH_TEXTS.find((x) => x.n === p.i)!, a = SEPHIROTH[pt.from - 1], b = SEPHIROTH[pt.to - 1];
    return card(`Path ${pt.path} · ${t.letter}`, `${t.means} · from ${a.name} to ${b.name}`, [t.body[0]], [{ from: 'Sepher Yetzirah', text: t.intelligence }], [{ href: `kabbalah.html#${t.id}`, label: `${t.letter} in Lumerian’s Kabbalah` }], t.he);
  }
  const d = PARTS[p.kind];
  return card(d.title, d.kicker, d.text, d.symbols ?? [], d.links ?? []);
}
function card(title: string, kicker: string, text: string[], symbols: { from: string; text: string }[], links: Link[], he = '') {
  return `<article class="part"><header><p class="lbl">Chosen</p><button class="x" aria-label="Close">×</button></header>
    <h3>${he ? `<span class="he" lang="he">${esc(he)}</span>` : ''}${esc(title)}</h3>${kicker ? `<p class="kick">${esc(kicker)}</p>` : ''}
    ${text.map((x) => `<p>${esc(x)}</p>`).join('')}
    ${symbols.length ? `<dl>${symbols.map((s) => `<div><dt>${esc(s.from)}</dt><dd>${esc(s.text)}</dd></div>`).join('')}</dl>` : ''}
    ${links.length ? `<div class="lks">${links.map(linkHtml).join('')}</div>` : ''}</article>`;
}
function renderPanel() {
  const s = STAGES[stage], sel = scene?.selected;
  panel.innerHTML = `<header class="ph"><span class="rn">${s.n}</span><div><p class="lbl">${esc(s.kicker)}</p><h2>${esc(s.name)}</h2></div></header>
    <p class="intro">${esc(s.intro)}</p>
    <ul class="facts">${s.facts.map((f) => `<li>${esc(f)}</li>`).join('')}</ul>
    ${sel ? partCard(sel) : `<p class="hint lbl">Choose any part of the shape to open it</p>`}
    <div class="tabs" role="tablist">${TABS.map(([id, name]) => `<button role="tab" data-t="${id}" aria-selected="${id === tab}">${name}</button>`).join('')}</div>
    <div class="deeper" role="tabpanel">${s.deeper[tab].map((b) => `<section>${b.title ? `<h4>${esc(b.title)}</h4>` : ''}<p>${esc(b.text)}</p>${b.links?.length ? `<div class="lks">${b.links.map(linkHtml).join('')}</div>` : ''}</section>`).join('')}</div>
    <footer class="pf">${stage < 7 ? `<button class="go next-st">Next · ${esc(STAGES[stage + 1].name)} ›</button>` : `<button class="go next-st">Begin again from the singularity ›</button>`}</footer>`;
}
panel.addEventListener('click', (e) => {
  const t = e.target as HTMLElement;
  const tb = t.closest<HTMLElement>('[data-t]'); if (tb) { tab = tb.dataset.t as Tab; renderPanel(); return; }
  if (t.closest('.x')) { scene.selected = null; renderPanel(); return; }
  if (t.closest('.next-st')) goStage(stage < 7 ? stage + 1 : 0);
});

// ---- moving between stages ----
function goStage(i: number, push = true) {
  stage = Math.max(0, Math.min(7, i));
  if (scene) { scene.stage = stage; scene.k = still ? 1 : 0; scene.selected = null; scene.hover = null; }
  setPlaying(!still);
  stageBtns.forEach((b, j) => { b.classList.toggle('on', j === stage); b.classList.toggle('done', j < stage); b.setAttribute('aria-current', j === stage ? 'step' : 'false'); });
  stageBtns[stage].scrollIntoView({ block: 'nearest', inline: 'center', behavior: still ? 'auto' : 'smooth' });
  $('.st-chip span').textContent = `Stage ${STAGES[stage].n} · ${STAGES[stage].name}`;
  if (push) history.replaceState(null, '', `#${STAGES[stage].id}`);
  renderPanel(); panel.scrollTop = 0;
}
function setPlaying(p: boolean) { playing = p; playBtn.classList.toggle('paused', !p); playBtn.setAttribute('aria-label', p ? 'Pause' : 'Play this stage'); }
playBtn.onclick = () => { if (!scene) return; if (!playing && scene.k >= 1) scene.k = 0; setPlaying(!playing); };
grow.addEventListener('input', () => { if (!scene) return; setPlaying(false); scene.k = +grow.value / 1000; });
$('.stages').addEventListener('click', (e) => {
  const t = e.target as HTMLElement, b = t.closest<HTMLElement>('[data-s]');
  if (b) goStage(+b.dataset.s!); else if (t.closest('.prev')) goStage(stage - 1); else if (t.closest('.next')) goStage(stage + 1);
});
addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey || (e.target as HTMLElement).closest('input')) return;
  if (e.key === 'ArrowRight') goStage(stage + 1); else if (e.key === 'ArrowLeft') goStage(stage - 1);
  else if (/^[1-8]$/.test(e.key)) goStage(+e.key - 1);
  else if (e.key === ' ') { e.preventDefault(); playBtn.click(); }
  else if (e.key === 'Escape') { if (scene) scene.selected = null; renderPanel(); }
});

// ---- choosing parts, turning, zooming ----
const tip = $('.tip'), ring = $('.ring');
let drag: { x: number; y: number; yaw: number; pitch: number; moved: boolean } | null = null, resumeTurn = 0;
const pinch = new Map<number, { x: number; y: number }>(); let pinchD = 0;
const local = (e: PointerEvent) => { const r = vis.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
canvas.addEventListener('pointerdown', (e) => {
  if (!scene) return;
  pinch.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pinch.size === 2) { const [a, b] = [...pinch.values()]; pinchD = Math.hypot(a.x - b.x, a.y - b.y); drag = null; return; }
  drag = { x: e.clientX, y: e.clientY, yaw: scene.yaw, pitch: scene.pitch, moved: false }; canvas.setPointerCapture(e.pointerId); scene.holding = true;
});
canvas.addEventListener('pointermove', (e) => {
  if (pinch.has(e.pointerId)) pinch.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pinch.size === 2) { const [a, b] = [...pinch.values()], d = Math.hypot(a.x - b.x, a.y - b.y); if (pinchD) scene.zoom = Math.min(2.2, Math.max(.45, scene.zoom * (pinchD / d))); pinchD = d; return; }
  if (drag) {
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (Math.hypot(dx, dy) > 5) { drag.moved = true; scene.autoTurn = false; }
    if (drag.moved) { scene.yaw = drag.yaw + dx * .008; scene.pitch = Math.max(-1.1, Math.min(1.1, drag.pitch + dy * .006)); }
    return;
  }
  if (e.pointerType === 'mouse' && scene) { const [x, y] = local(e); scene.hover = scene.pick(x, y); }
});
const release = (e: PointerEvent) => {
  pinch.delete(e.pointerId); if (pinch.size < 2) pinchD = 0;
  if (drag && !drag.moved) { const [x, y] = local(e); scene.selected = scene.pick(x, y, e.pointerType === 'mouse' ? 26 : 34); renderPanel(); if (scene.selected && matchMedia('(max-width: 880px)').matches) panel.querySelector('.part')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
  if (drag?.moved) { clearTimeout(resumeTurn); resumeTurn = window.setTimeout(() => { if (!still) scene.autoTurn = true; }, 6000); }
  drag = null; scene.holding = false;
};
canvas.addEventListener('pointerup', release); canvas.addEventListener('pointercancel', release);
canvas.addEventListener('pointerleave', () => { if (scene) scene.hover = null; });
canvas.addEventListener('wheel', (e) => { if (!scene) return; e.preventDefault(); scene.zoom = Math.min(2.2, Math.max(.45, scene.zoom * Math.exp(e.deltaY * .0012))); }, { passive: false });

// ---- the words on the picture ----
const CAPS: [number, number, string][][] = [
  [[0, .08, 'singularity'], [.08, .28, '12 vectors'], [.28, .46, '8 triangles · 6 squares'], [.46, .84, 'each face finds its place'], [.84, 1.01, 'vector equilibrium']],
  [[0, .3, 'a gold tetrahedron over each triangle'], [.3, .88, 'its middle triangle sets down on the face'], [.88, 1.01, '8 tetrahedra · radiation']],
  [[0, .3, 'violet tetrahedra, pointing in'], [.3, .72, 'through the gold, to the centre'], [.72, 1.01, '8 star tetrahedra']],
  [[0, .26, 'each star splits into eight'], [.26, .7, 'closing in from the centre'], [.7, .88, 'an octahedron at every heart'], [.88, 1.01, '64 tetrahedra']],
  [[0, .17, 'twelve spheres close around one'], [.17, .22, 'the points of the matrix'], [.22, .3, '13 circles, on the points'], [.3, .4, 'each through its neighbours’ centres'], [.4, .55, 'flower of life'], [.55, .65, 'fruit of life'], [.65, .82, 'metatron’s cube'], [.82, .97, 'gold from above, violet from below'], [.97, 1.01, 'the star tetrahedron, in two dimensions']],
  [[0, .55, 'ten spheres find their points'], [.55, .88, 'twenty-two paths'], [.88, 1.01, 'tiphareth at the singularity']],
  [[0, .36, 'the boundary closes on the gold points'], [.36, .62, 'two tori meet at the centre'], [.62, .8, 'spin · counter-spin'], [.8, 1.01, 'the double torus']],
  [[0, .38, 'an octave up'], [.38, .72, 'an octave down'], [.72, 1.01, 'singularity']],
];
let capNow = '', capT = 0;
function caption(k: number) {
  const c = CAPS[stage].find(([a, b]) => k >= a && k < b)?.[2] ?? '';
  if (c === capNow) return; capNow = c; const el = $('.cap'); el.classList.remove('on');
  clearTimeout(capT); capT = window.setTimeout(() => { el.textContent = c; if (c) el.classList.add('on'); }, 320);
}
let countNow = '';
function counts(k: number) {
  const r = (a: number, b: number) => Math.round(Math.min(1, Math.max(0, (k - a) / (b - a))) * 1);
  /** how many of n pieces are home, the i-th landing at a + i·step */
  const landed = (n: number, a: number, step: number) => Math.max(0, Math.min(n, Math.floor((k - a) / step) + 1));
  const rows: [string, string | number][] = [
    [['vectors', 12 * r(.08, .2)], ['faces', landed(14, .6, .018)], ['edges', 24 * r(.82, .9)]],
    [['tetrahedra out', landed(8, .56, .045)]],
    [['star tetrahedra', landed(8, .54, .045)]],
    [['tetrahedra', scene.count64()]],
    [['circles', k < .22 ? 0 : k < .55 ? 13 + Math.round(6 * Math.min(1, Math.max(0, (k - .4) / .1))) : 13], ['lines', Math.round(78 * Math.min(1, Math.max(0, (k - .65) / .17)))]],
    [['spheres', landed(10, .3, .03)], ['paths', Math.round(22 * Math.min(1, Math.max(0, (k - .55) / .33)))]],
    [],
    [['octave', k < .38 ? `+${Math.round(3 * Math.min(1, k / .35))}` : k < .72 ? ((n) => (n > 0 ? `+${n}` : String(n).replace('-', '−')))(Math.round(3 - 6 * Math.min(1, (k - .35) / .37))) : '0']],
  ][stage] as [string, string | number][];
  const h = rows.map(([a, b]) => `<div>${a}<b>${b}</b></div>`).join('');
  if (h !== countNow) { countNow = h; $('.count').innerHTML = h; fitFrame(); }
}

// ---- the frame: the largest circle on the picture that the words and controls laid over it leave clear ----
// The shape is fitted into that circle, so no part of it ever runs under the stage chip, the counts, the caption or
// the controls, or off the edge, on any screen.
function fitFrame() {
  const W = vis.clientWidth, H = vis.clientHeight, vr = vis.getBoundingClientRect(), pad = 8;
  if (!W || !H) return;
  const box = (el: HTMLElement) => { const r = el.getBoundingClientRect(); return [r.left - vr.left - pad, r.top - vr.top - pad, r.right - vr.left + pad, r.bottom - vr.top + pad]; };
  const cap = $('.cap'), lh = parseFloat(getComputedStyle(cap).fontSize) * 1.3, lines = W < 620 ? 2 : 1;
  const capTop = H - parseFloat(getComputedStyle(cap).bottom) - lh * lines - pad;
  const blocks = [box($('.st-chip')), box($('.count')), [0, capTop, W, H]];
  const cx = W / 2; let best = { cy: H / 2, r: 0 };
  for (let cy = 20; cy < capTop; cy += 2) {
    let r = Math.min(cx, W - cx, cy, capTop - cy) - 6;
    for (const [x0, y0, x1, y1] of blocks) r = Math.min(r, Math.hypot(Math.max(x0 - cx, 0, cx - x1), Math.max(y0 - cy, 0, cy - y1)));
    if (r > best.r) best = { cy, r };
  }
  scene.setFrame(cx, best.cy, Math.max(40, best.r));
}

// ---- the loop ----
let last = performance.now();
function frame(now: number) {
  requestAnimationFrame(frame);
  if (document.hidden) { last = now; return; }
  const dt = Math.min(.1, (now - last) / 1000); last = now;
  if (playing) { scene.k = Math.min(1, scene.k + dt / GROW[stage]); if (scene.k >= 1) setPlaying(false); }
  if (document.activeElement !== grow) grow.value = String(Math.round(scene.k * 1000));
  scene.render(now);
  caption(scene.k); counts(scene.k);
  // the ring and the tip over the chosen or hovered part
  const h = scene.selected ?? scene.hover;
  ring.hidden = !h; if (h) { ring.style.translate = `${h.x}px ${h.y}px`; ring.classList.toggle('sel', !!scene.selected); }
  const hv = scene.hover; tip.hidden = !hv || hv === scene.selected;
  if (hv) { tip.style.translate = `${hv.x + 16}px ${hv.y - 30}px`; tip.textContent = hv.kind === 'sephirah' ? SEPHIROTH[hv.i].name : hv.kind === 'path' ? `Path ${PATHS[hv.i].path} · ${PATHS[hv.i].letter}` : PARTS[hv.kind as PartKind].title; }
  canvas.style.cursor = hv ? 'pointer' : 'grab';
}
const byHash = STAGES.findIndex((s) => s.id === location.hash.slice(1));
goStage(byHash >= 0 ? byHash : 0, false);
const noShape = (why: string) => vis.insertAdjacentHTML('beforeend', `<p class="nogl">${why}</p>`);
sceneCode.then(({ QuantumScene, LAYER_NAMES }) => {
  try { scene = new QuantumScene(canvas); }
  catch { noShape('The explorer needs WebGL, which this browser has turned off.'); return; }
  $('.layers').innerHTML = LAYER_NAMES.map(([k, name, c]) => `<label class="${c}"><input type="checkbox" data-l="${k}" checked /><i></i>${esc(name)}</label>`).join('');
  scene.stage = stage; scene.k = still ? 1 : 0; setPlaying(!still);
  if (still) scene.autoTurn = false;
  new ResizeObserver(() => { scene.resize(vis.clientWidth, vis.clientHeight); fitFrame(); }).observe(vis);
  scene.resize(vis.clientWidth, vis.clientHeight); fitFrame();
  vis.classList.add('ready');
  last = performance.now(); requestAnimationFrame(frame);
  if (new URLSearchParams(location.search).has('debug')) (window as unknown as { quantum: unknown }).quantum = { scene, goStage };
}, () => noShape('The shape could not load. Check the connection and reload the page.'));
addEventListener('hashchange', () => { const i = STAGES.findIndex((s) => s.id === location.hash.slice(1)); if (i >= 0 && i !== stage) goStage(i, false); });
