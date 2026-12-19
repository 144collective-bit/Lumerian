// The Quantum explorer's 3D scene: the structure of src/quantum/geometry.ts grown stage by stage. A stage's growth
// is k in 0…1, set by the slider or played; earlier stages stand complete and later ones are not yet there. Lines are
// fat lines (crisp, fogged with depth) under a light bloom. Every part that can be chosen has an anchor, projected to
// the screen each frame, so a tap picks the nearest part within reach.
import * as THREE from 'three';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import {
  VE, VE_EDGES, STARS, SUB, SMALL, SQUARES, SPHERES, SPHERE_R, BOUNDARY_R, FLOWER, FLOWER_BOUND, FRUIT, FRUIT_R, METATRON, HEXAGRAM,
  TREE, DAATH, A, MATRIX_2D, FLAT_RIGHT, FLAT_UP, AXIS, TET_PAIRS, veTriangle, veSquare, add, sub, mul, unit, type V3, type V2,
} from './geometry';
import type { PartKind } from './content';
import { PATHS } from '../cards';
import { SPHERES as SEPHIROTH } from '../kabbalah/spheres';

export interface Layers { ve: boolean; gold: boolean; violet: boolean; grid: boolean; figures: boolean; tree: boolean; torus: boolean }
export const LAYER_NAMES: [keyof Layers, string, string][] = [
  ['ve', 'Vector equilibrium', 'c'], ['gold', 'Gold · radiation', 'g'], ['violet', 'Violet · gravity', 'v'], ['grid', '64 grid', 'c'],
  ['figures', 'Spheres & figures', 'c'], ['tree', 'Tree of Life', 'g'], ['torus', 'Boundary & torus', 'v'],
];
export interface Pick { kind: PartKind; i: number; x: number; y: number }

const cl = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const eio = (x: number) => (x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const eoExpo = (x: number) => (x >= 1 ? 1 : 1 - Math.pow(2, -10 * x));
/** eased progress of g through [a, b] */
const seg = (g: number, a: number, b: number, f = eio) => f(cl((g - a) / (b - a)));
const v3 = (p: V2): V3 => [p[0], p[1], 0];
// lavender for the structure, as the Quantum pages are; gold and deep violet for the two polarities
const C = { cyan: 0xc4adff, cyan2: 0xf4ecff, gold: 0xf6ce6e, gold2: 0xffecbe, violet: 0x9d5cff, violet2: 0xd9c2ff, white: 0xffffff, square: 0x8fd8ff };
// The horn torus (ring radius = tube radius), sized to sit exactly in the boundary: its equator touches the sphere through
// the eight gold points, and it shares the grid's axis and centre.
const TR = BOUNDARY_R / 2;
/** its rings of latitude, at the heights of the grid's layers across the axis (±2/√3) and at the equator */
const TOR_V = (() => { const a = Math.asin(2 / Math.sqrt(3) / TR); return [0, a, Math.PI - a, Math.PI + a, 2 * Math.PI - a]; })();
const tp = (u: number, v: number): V3 => [(TR + TR * Math.cos(v)) * Math.cos(u), TR * Math.sin(v), (TR + TR * Math.cos(v)) * Math.sin(u)];
const d2 = (a: V3, b: V3) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;
/** the 14 faces of the vector equilibrium, for Stage I: their edges and the way each faces */
const FACES: { n: V3; e: [V3, V3][]; tri: boolean }[] = [
  ...STARS.map((st) => { const t = veTriangle(st.o); return { n: unit(st.o), e: [[t[0], t[1]], [t[1], t[2]], [t[2], t[0]]] as [V3, V3][], tri: true }; }),
  ...SQUARES.map((c) => { const q = veSquare(c), e: [V3, V3][] = []; for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) if (Math.abs(d2(q[i], q[j]) - 2) < 1e-9) e.push([q[i], q[j]]); return { n: c, e, tri: false }; }),
];
/** where each sephirah comes in from in Stage VI: the pillars from their sides, the middle from above or below, Tiphareth from nowhere */
const SEPH_FROM: V2[] = TREE.map(([x, y], i) => (Math.abs(x) > 1e-6 ? [Math.sign(x), 0] : i === 5 ? [0, 0] : [0, Math.sign(y)]) as V2);
/** With (1, 1, 1) turned to point up, the turn about it that puts the grid's mirror plane x = y across the line of sight. */
const GRID_SQUARE = (() => { const m = new THREE.Vector3(1, -1, 0).normalize().applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(...AXIS), new THREE.Vector3(0, 1, 0))); return Math.atan2(m.z, m.x); })();
/** how far the matrix's points reach on the flat view */
const DOTS_R = Math.max(...MATRIX_2D.map((q) => Math.hypot(q[0], q[1])));
function rng(seed: number) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

/** Fat line segments rewritten every frame; push(a, b, k) draws a segment k of the way. */
class Segs {
  arr: Float32Array; geo = new LineSegmentsGeometry(); mat: LineMaterial; obj: LineSegments2; n = 0; ext = 0;
  constructor(private cap: number, color: number, public width: number, parent: THREE.Object3D, mats: LineMaterial[]) {
    this.arr = new Float32Array(cap * 6); this.geo.setPositions(this.arr);
    this.mat = new LineMaterial({ color, linewidth: width, transparent: true, opacity: 1, depthWrite: false, depthTest: false });
    this.mat.fog = true; mats.push(this.mat); this.mat.userData.w = width;
    this.obj = new LineSegments2(this.geo, this.mat); this.obj.frustumCulled = false; parent.add(this.obj);
  }
  begin() { this.n = 0; this.ext = 0; return this; }
  push(a: V3, b: V3, k = 1) {
    if (k <= 0 || this.n >= this.cap) return; const i = this.n * 6, A = this.arr;
    A[i] = a[0]; A[i + 1] = a[1]; A[i + 2] = a[2]; A[i + 3] = a[0] + (b[0] - a[0]) * k; A[i + 4] = a[1] + (b[1] - a[1]) * k; A[i + 5] = a[2] + (b[2] - a[2]) * k; this.n++;
    this.ext = Math.max(this.ext, Math.hypot(A[i], A[i + 1], A[i + 2]), Math.hypot(A[i + 3], A[i + 4], A[i + 5]));
  }
  circle(c: V2, r: number, k = 1, n = 120, start = Math.PI / 2) {
    const m = Math.ceil(n * k);
    for (let i = 0; i < m; i++) { const a0 = start + (i / n) * Math.PI * 2, a1 = start + (Math.min(i + 1, n * k) / n) * Math.PI * 2; this.push([c[0] + Math.cos(a0) * r, c[1] + Math.sin(a0) * r, 0], [c[0] + Math.cos(a1) * r, c[1] + Math.sin(a1) * r, 0]); }
  }
  end(op = 1) {
    this.geo.instanceCount = this.n; (this.geo.attributes.instanceStart as THREE.InterleavedBufferAttribute).data.needsUpdate = true;
    this.mat.opacity = op; this.obj.visible = this.n > 0 && op > .003;
  }
  /** how far this reaches from the centre, if it can be seen */
  reach() { return this.obj.visible && this.mat.opacity > .02 ? this.ext : 0; }
}

function glowTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d')!, gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.08, 'rgba(246,238,255,.95)'); gr.addColorStop(.25, 'rgba(206,176,255,.35)'); gr.addColorStop(.6, 'rgba(186,112,255,.07)'); gr.addColorStop(1, 'rgba(186,112,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function dotTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d')!, gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.35, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}
function fresnel(color: number, rim: number) {
  return new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color(color) }, uOp: { value: 1 }, uRim: { value: rim } },
    vertexShader: 'varying vec3 vN; varying vec3 vV; void main(){ vec4 mv = modelViewMatrix * vec4(position,1.); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'uniform vec3 uColor; uniform float uOp; uniform float uRim; varying vec3 vN; varying vec3 vV; void main(){ float f = 1. - abs(dot(normalize(vN), normalize(vV))); float a = pow(f, uRim) * .95 + .045; gl_FragColor = vec4(uColor * a * uOp, 1.); }',
    transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, side: THREE.DoubleSide,
  });
}

export class QuantumScene {
  stage = 0; k = 0; flatView = false; autoTurn = true; holding = false;
  layers: Layers = { ve: true, gold: true, violet: true, grid: true, figures: true, tree: true, torus: true };
  hover: Pick | null = null; selected: Pick | null = null;
  anchors: Pick[] = [];
  yaw = .6; pitch = .42; zoom = 1;
  private renderer: THREE.WebGLRenderer; private composer: EffectComposer; private bloom: UnrealBloomPass;
  private scene = new THREE.Scene(); private camera = new THREE.PerspectiveCamera(34, 1, .05, 3000);
  private world = new THREE.Group(); private flatG = new THREE.Group(); private spin = new THREE.Group();
  private mats: LineMaterial[] = [];
  private sFaceT: Segs; private sFaceS: Segs; private sFlash: Segs; private sSmU: Segs; private sSmD: Segs; private sCore: Segs; private worldSegs: Segs[]; private flatSegs: Segs[];
  private sVec: Segs; private sVE: Segs; private sU: Segs; private sD: Segs; private sSub: Segs; private sHL: Segs; private sHLflat: Segs; private sHLspin: Segs;
  private sFoL: Segs; private sFruit: Segs; private sMet: Segs; private sHexG: Segs; private sHexV: Segs; private sTreeP: Segs; private sTreeR: Segs; private sTorU: Segs; private sTorL: Segs;
  private core: THREE.Sprite; private nodeMat: THREE.SpriteMaterial; private spheres: THREE.Mesh[]; private boundary: THREE.Mesh;
  private dots: THREE.Sprite[]; private seph: THREE.Sprite[]; private daath: THREE.Sprite; private octaves: LineSegments2[];
  private particles: THREE.Points; private pPos: Float32Array; private pCol: Float32Array; private pData: { p: number; u: number; s: number; top: boolean; j: number }[];
  private stars: THREE.Points;
  private aDiag = 0; private aUp = 0; private ortho = 0; private R = 0; private turnGate = 0; private gridTurn = NaN; private frame = { cx: 1, cy: 1, r: 1 }; private time = 0; private last = 0; private w = 1; private h = 1;
  private qDiag: THREE.Quaternion; private qAlignUp: THREE.Quaternion;

  constructor(private canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.scene.background = new THREE.Color(0x05030c);
    this.scene.fog = new THREE.Fog(0x05030c, 8, 20);
    this.scene.add(this.world, this.flatG, this.spin);
    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), .24, .2, .5);
    this.composer.addPass(this.bloom); this.composer.addPass(new OutputPass());

    // looking down (1,1,1): the flat view's right, up and axis become the screen's x, y and z
    const m = new THREE.Matrix4().set(...FLAT_RIGHT, 0, ...FLAT_UP, 0, ...AXIS, 0, 0, 0, 0, 1);
    this.qDiag = new THREE.Quaternion().setFromRotationMatrix(m);
    this.qAlignUp = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(...AXIS), new THREE.Vector3(0, 1, 0));

    const M = this.mats, W = this.world, F = this.flatG;
    this.sVec = new Segs(12, C.cyan2, 1.9, W, M); this.sVE = new Segs(24, C.cyan, 2, W, M);
    this.sU = new Segs(48, C.gold, 1.8, W, M); this.sD = new Segs(48, C.violet, 1.8, W, M); this.sSub = new Segs(SUB.length, C.cyan2, 1, W, M);
    this.sFoL = new Segs(20 * 120, C.cyan, 1.4, F, M); this.sFruit = new Segs(13 * 120, C.gold, 1.5, F, M); this.sMet = new Segs(78, C.cyan2, .9, F, M);
    this.sHexG = new Segs(3, C.gold, 2.2, F, M); this.sHexV = new Segs(3, C.violet, 2.2, F, M);
    this.sTreeP = new Segs(22, C.gold2, 2, F, M); this.sTreeR = new Segs(11 * 72, C.cyan2, 1.2, F, M);
    this.sTorU = new Segs(26 * 24 + 3 * 64, C.cyan, .8, this.spin, M); this.sTorL = new Segs(26 * 24 + 2 * 64, C.cyan, .8, this.spin, M);
    this.sFaceT = new Segs(24, C.cyan2, 2, W, M); this.sFaceS = new Segs(24, C.square, 2, W, M); this.sFlash = new Segs(24, C.white, 2.4, W, M);
    this.sSmU = new Segs(32 * 6, C.gold, 1.4, W, M); this.sSmD = new Segs(32 * 6, C.violet, 1.4, W, M); this.sCore = new Segs(8 * 6, C.white, 1.6, W, M);
    this.worldSegs = [this.sVec, this.sVE, this.sU, this.sD, this.sSub, this.sFaceT, this.sFaceS, this.sFlash, this.sSmU, this.sSmD, this.sCore];
    this.flatSegs = [this.sFoL, this.sFruit, this.sMet, this.sHexG, this.sHexV, this.sTreeP, this.sTreeR];
    this.sHL = new Segs(64, C.white, 3, W, M); this.sHLflat = new Segs(2 * 120, C.white, 3, F, M); this.sHLspin = new Segs(4 * 120, C.white, 3, this.spin, M);

    const glow = glowTexture(), dot = dotTexture();
    const sprite = (color: number, parent: THREE.Object3D) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, color, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, transparent: true })); parent.add(s); return s; };
    this.core = sprite(C.white, this.scene);
    this.nodeMat = new THREE.SpriteMaterial({ map: glow, color: C.cyan2, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, transparent: true });
    for (const v of VE) { const s = new THREE.Sprite(this.nodeMat); s.position.set(...v); s.scale.setScalar(.2); W.add(s); }
    const sphGeo = new THREE.SphereGeometry(SPHERE_R, 64, 40);
    this.spheres = SPHERES.map((p) => { const m = new THREE.Mesh(sphGeo, fresnel(C.cyan2, 3)); m.position.set(...p); W.add(m); return m; });
    this.boundary = new THREE.Mesh(new THREE.SphereGeometry(1, 96, 64), fresnel(C.violet, 4)); this.spin.add(this.boundary);
    this.dots = MATRIX_2D.map((q) => { const s = sprite(C.white, F); s.position.set(q[0], q[1], 0); s.scale.setScalar(.16); (s.material as THREE.SpriteMaterial).fog = false; return s; });
    this.seph = TREE.map((q, i) => { const c = SEPHIROTH[i].king[1].split(',').map(Number); const s = sprite(new THREE.Color(`rgb(${c.join(',')})`).getHex(), F); s.position.set(q[0], q[1], 0); return s; });
    this.daath = sprite(C.violet2, F); this.daath.position.set(DAATH[0], DAATH[1], 0);

    // the whole grid, drawn once, for the octaves
    const full = new Segs(24 + 96 + SUB.length, C.cyan, 1.1, this.scene, M); full.begin();
    for (const [a, b] of VE_EDGES) full.push(a, b);
    for (const s of STARS) for (const [i, j] of TET_PAIRS) { full.push(s.U[i], s.U[j]); full.push(s.D[i], s.D[j]); }
    for (const e of SUB) if (!e.core) full.push(e.a, e.b);
    full.end(1); this.scene.remove(full.obj);
    this.octaves = [8, 4, 2, .5, .25, .125].map((k) => {
      const mat = full.mat.clone(); M.push(mat); mat.color.set(k > 1 ? C.cyan : C.violet2);
      const o = new LineSegments2(full.geo, mat); o.frustumCulled = false; o.scale.setScalar(k); o.userData.k = k; W.add(o); return o;
    });

    // the double torus, as its upper and lower halves, which come together in Stage VII
    this.sTorU.begin(); this.sTorL.begin();
    for (let i = 0; i < 26; i++) { const u = (i / 26) * Math.PI * 2; for (let k = 0; k < 48; k++) (k < 24 ? this.sTorU : this.sTorL).push(tp(u, (k / 48) * Math.PI * 2), tp(u, ((k + 1) / 48) * Math.PI * 2)); }
    for (const v of TOR_V) for (let k = 0; k < 64; k++) (v < Math.PI ? this.sTorU : this.sTorL).push(tp((k / 64) * Math.PI * 2, v), tp(((k + 1) / 64) * Math.PI * 2, v));
    this.sTorU.end(0); this.sTorL.end(0);
    const NP = 1500, r = rng(17); this.pPos = new Float32Array(NP * 3); this.pCol = new Float32Array(NP * 3);
    this.pData = Array.from({ length: NP }, (_, i) => ({ p: r(), u: r() * Math.PI * 2, s: .6 + r() * .8, top: i % 2 === 0, j: (r() - .5) * .12 }));
    const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(this.pPos, 3)); pg.setAttribute('color', new THREE.BufferAttribute(this.pCol, 3));
    this.particles = new THREE.Points(pg, new THREE.PointsMaterial({ size: .12, map: dot, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false }));
    this.particles.frustumCulled = false; this.spin.add(this.particles);

    { const r2 = rng(5), n = 1800, p = new Float32Array(n * 3), c = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) { const z = r2() * 2 - 1, a = r2() * Math.PI * 2, s = Math.sqrt(1 - z * z), R = 300 + r2() * 300, w = .25 + r2() * .55, tint = r2();
        p.set([s * Math.cos(a) * R, z * R, s * Math.sin(a) * R], i * 3); c.set(tint < .15 ? [w, w * .85, w * .55] : tint < .45 ? [w * .8, w * .62, w] : [w * .86, w * .84, w], i * 3); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('color', new THREE.BufferAttribute(c, 3));
      this.stars = new THREE.Points(g, new THREE.PointsMaterial({ fog: false, size: 1.6, map: dot, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
      this.scene.add(this.stars); }
  }

  resize(w: number, h: number) {
    if (!w || !h) return; this.w = w; this.h = h;
    const dpr = Math.min(2, devicePixelRatio || 1);
    this.renderer.setPixelRatio(dpr); this.renderer.setSize(w, h, false); this.composer.setPixelRatio(dpr); this.composer.setSize(w, h);
    this.bloom.resolution.set(w / 2, h / 2);
    this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
    const lw = cl(Math.min(w, h * 1.3) / 820, .62, 1.15);
    for (const m of this.mats) { m.resolution.set(w * dpr, h * dpr); m.linewidth = (m.userData.w ?? 1.1) * lw; }
  }

  /** progress of stage i: complete before the current stage, k during it, not begun after */
  private g(i: number) { return i < this.stage ? 1 : i > this.stage ? 0 : this.k; }
  /** how far small tetrahedron sm has slid home in stage IV (0 apart, 1 in place) */
  private slid(sm: { t: number }) { const tt = Math.max(0, sm.t); return seg(this.g(3), .26 + tt * .42, .4 + tt * .42); }

  /** Where the picture may go, in canvas pixels: a circle clear of the words and controls laid over it. */
  setFrame(cx: number, cy: number, r: number) { this.frame = { cx, cy, r }; }

  render(now: number) {
    const dt = this.last ? Math.min(.1, (now - this.last) / 1000) : 0; this.last = now; this.time += dt;
    const s = this.stage, k = this.k, L = this.layers, t = this.time;
    const g0 = this.g(0), g1 = this.g(1), g2 = this.g(2), g3 = this.g(3), g4 = this.g(4), g5 = this.g(5), g6 = this.g(6);
    const ease = 1 - Math.exp(-dt * 3.2);

    // ---- stage VIII: octaves out and in, the collapse, the return ----
    const k7 = s === 7 ? k : 0, out7 = seg(k7, 0, .35), in7 = seg(k7, .35, .72), dive = seg(k7, .45, .66), col7 = seg(k7, .74, .92);
    const fade7 = 1 - col7, scale = Math.max(1e-4, 1 - col7);
    this.world.scale.setScalar(scale); this.spin.scale.setScalar(scale);

    // ---- where the shape faces: it holds still while a stage builds, and turns once the stage is whole ----
    const wantDiag = this.flatView || (s === 3 && k > .9) || s === 4 || s === 5 ? 1 : 0;
    // from Stage VII on, a long lens: parallel rings and layers stay parallel on screen, so the torus and grid read as one figure on one axis
    const wantOrtho = this.flatView || (s === 4 && k > .12) || s === 5 ? 1 : s >= 6 ? .5 : 0;
    const wantUp = s >= 6 && !this.flatView ? 1 : 0;
    this.aDiag += (wantDiag - this.aDiag) * ease; this.ortho += (wantOrtho - this.ortho) * ease; this.aUp += (wantUp - this.aUp) * ease;
    this.turnGate += ((s === 6 ? 0 : s >= 7 || k >= .97 ? 1 : 0) - this.turnGate) * (1 - Math.exp(-dt * 1.2));
    if (this.autoTurn) this.yaw += dt * .14 * this.turnGate;
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(this.pitch, this.yaw, 0, 'XYZ'));
    q.slerp(this.qDiag, eio(cl(this.aDiag)));
    // In Stage VII the grid stands on the torus's axis and comes to rest facing square on, with a mirror plane of the grid
    // across the line of sight, so its left and right halves match about the shared axis. Dragging turns it; it settles
    // on the nearest such angle (every 60°).
    const raw = this.yaw * 1.4, sixth = Math.PI / 3, gridTo = s === 6 ? GRID_SQUARE + Math.round((raw - GRID_SQUARE) / sixth) * sixth : raw;
    if (Number.isNaN(this.gridTurn)) this.gridTurn = gridTo;
    this.gridTurn = this.holding && s === 6 ? raw : this.gridTurn + (gridTo - this.gridTurn) * ease;
    const qUp = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), this.gridTurn).multiply(this.qAlignUp).premultiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), .36 + (this.pitch - .42) * .5));
    q.slerp(qUp, eio(cl(this.aUp)));
    this.world.quaternion.copy(q);
    this.spin.quaternion.setFromAxisAngle(new THREE.Vector3(1, 0, 0), .36 + (this.pitch - .42) * .5);

    // While stages I–IV build, what came before steps back to a ghost so the new pieces stand out, then comes back
    // when they are all in place.
    const ghost = s >= 1 && s <= 3 ? 1 - .64 * seg(k, .03, .14) * (1 - seg(k, .86, .97)) : 1;
    const dimFig = s === 4 ? 1 - .8 * seg(k, 0, .2) : s === 5 ? .16 : 1;
    const keep = dimFig * fade7 * (1 - .6 * dive);
    const later = (1 - .2 * seg(g3, 0, .3)) * (1 - .45 * seg(g6, .45, .7)) * keep;
    const flash = this.sFlash.begin();

    // ---- I: twelve vectors, then the 8 triangles and 6 squares, apart, closing into the vector equilibrium ----
    const kPoint = seg(g0, 0, .08), kVec = seg(g0, .08, .28, eoExpo), kClose = seg(g0, .82, .94);
    this.sVec.begin(); if (L.ve) for (const v of VE) this.sVec.push([0, 0, 0], v, kVec);
    this.sVec.end(.9 * (1 - .45 * kClose) * (1 - .5 * g1) * (1 - seg(g2, .3, .6)) * (s === 1 ? ghost : 1) * keep);
    this.sFaceT.begin(); this.sFaceS.begin();
    if (L.ve && s === 0) FACES.forEach((f, i) => {
      const a = seg(k, .28 + i * .012, .42 + i * .012), sl = seg(k, .44 + i * .018, .6 + i * .018); if (a <= 0) return;
      const off = mul(f.n, 1.15 * (1 - sl)), S = f.tri ? this.sFaceT : this.sFaceS;
      for (const [p, r] of f.e) S.push(add(p, off), add(r, off), a);
    });
    const faceOp = (1 - seg(k, .88, .98)) * keep; this.sFaceT.end(faceOp); this.sFaceS.end(faceOp);
    this.sVE.begin(); if (L.ve) for (const [a, b] of VE_EDGES) this.sVE.push(a, b);
    this.sVE.end(kClose * (1 - .3 * seg(g3, 0, .3)) * (s >= 1 && s <= 3 ? ghost : 1) * keep);
    this.nodeMat.opacity = L.ve ? .75 * kVec * (1 - .6 * seg(g1, .1, .4)) * keep : 0;

    // ---- II: eight gold tetrahedra, each held apart over its triangle, then set down so its middle triangle is that triangle ----
    this.sU.begin();
    if (L.gold && g1 > 0) STARS.forEach((st, i) => {
      const a = seg(g1, .06 + i * .025, .26 + i * .025), sl = seg(g1, .34 + i * .045, .56 + i * .045); if (a <= 0) return;
      const off = mul(unit(st.o), 1.6 * (1 - sl));
      for (const [x, y] of TET_PAIRS) this.sU.push(add(st.U[x], off), add(st.U[y], off), a);
      if (s === 1) { const m = veTriangle(st.o); for (let j = 0; j < 3; j++) flash.push(add(m[j], off), add(m[(j + 1) % 3], off), a); }
    });
    this.sU.end(later * (s === 2 || s === 3 ? ghost : 1));

    // ---- III: eight violet tetrahedra, pointing in, each pushed home through its gold partner until its point is the singularity ----
    this.sD.begin();
    if (L.violet && g2 > 0) STARS.forEach((st, i) => {
      const a = seg(g2, .06 + i * .025, .26 + i * .025), sl = seg(g2, .32 + i * .045, .54 + i * .045); if (a <= 0) return;
      const off = mul(unit(st.o), 2 * (1 - sl));
      for (const [x, y] of TET_PAIRS) this.sD.push(add(st.D[x], off), add(st.D[y], off), a);
      if (s === 2 && sl < 1) flash.push(add(st.D[0], off), [0, 0, 0], a);
    });
    this.sD.end(later * (s === 3 ? ghost : 1));

    // ---- IV: the 64 small tetrahedra, drawn apart from their star's heart, closing in from the centre outward ----
    this.sSmU.begin(); this.sSmD.begin(); this.sCore.begin();
    if (L.grid && s === 3) {
      const a = seg(k, .04, .22);
      for (const sm of SMALL) {
        const off = mul(sub(sm.c, STARS[sm.star].o), 1.1 * (1 - this.slid(sm))), P = [sm.P, ...sm.M].map((p) => add(p, off));
        const S = sm.core ? this.sCore : sm.gold ? this.sSmU : this.sSmD;
        for (const [x, y] of TET_PAIRS) S.push(P[x], P[y], a);
      }
    }
    const smOp = (1 - seg(k, .88, .98)) * keep; this.sSmU.end(smOp); this.sSmD.end(smOp); this.sCore.end(smOp);
    this.sSub.begin(); if (L.grid) for (const e of SUB) if (!e.core) this.sSub.push(e.a, e.b, s === 3 ? seg(k, .7 + e.t * .1, .8 + e.t * .1) : g3);
    this.sSub.end(.55 * (1 - .45 * seg(g6, .45, .7)) * keep);
    

    // ---- V: spheres, then the flat figures on the matrix's points, one at a time ----
    const k4 = g4, fig = L.figures ? 1 : 0, gone5 = 1 - seg(g5, 0, .18), gone6 = 1 - seg(g6, 0, .15);
    const kSph = seg(k4, 0, .12, eoExpo), sphOut = seg(k4, .22, .3);
    // the centre sphere first, then the twelve, each drawn in along its vector until it touches the centre one
    this.spheres.forEach((m, i) => {
      const a = i ? seg(k4, .03 + i * .005, .08 + i * .005, eoExpo) : kSph, sl = i ? seg(k4, .06 + i * .006, .16 + i * .006) : 1, o = a * (1 - sphOut) * fig;
      const p = SPHERES[i], off = i ? mul(unit(p), 1.3 * (1 - sl)) : [0, 0, 0] as V3;
      m.position.set(...add(p, off)); m.scale.setScalar(Math.max(.001, a)); (m.material as THREE.ShaderMaterial).uniforms.uOp.value = .3 * o; m.visible = o > .003;
    });
    const kDots = (s === 4 ? seg(k4, .12, .2) * (1 - .55 * seg(k4, .4, .5)) : s === 5 ? .22 : 0) * (fig || (s === 5 && L.tree) ? 1 : 0) * gone6;
    for (const sp of this.dots) { sp.material.opacity = .8 * kDots; sp.visible = kDots > .003; }
    const kCirc = seg(k4, .22, .3), kGrow = seg(k4, .3, .4), kOuter = seg(k4, .4, .5), folFade = 1 - .74 * seg(k4, .55, .62);
    this.sFoL.begin();
    if (fig) { let o6 = 0; for (const f of FLOWER) { if (f.sphere) { if (kCirc > 0) this.sFoL.circle(f.c, lerp(SPHERE_R, A, kGrow)); } else this.sFoL.circle(f.c, A, cl(kOuter * 1.6 - (o6++) * .1)); } this.sFoL.circle([0, 0], FLOWER_BOUND, kOuter); }
    this.sFoL.end(kCirc * folFade * (s === 5 ? lerp(1, 1.6, seg(g5, 0, .2)) : 1) * gone6);
    const kFruit = seg(k4, .55, .65), kMet = seg(k4, .65, .82), kHex = seg(k4, .85, .97);
    this.sFruit.begin(); if (fig && kFruit > 0) FRUIT.forEach((c, i) => { const sl = seg(k4, .57 + i * .004, .64 + i * .004); this.sFruit.circle(scale2(c, 1 + .7 * (1 - sl)), FRUIT_R, cl(kFruit * 2.5 - i * .04)); }); this.sFruit.end(.9 * (1 - .6 * kMet) * gone5 * gone6);
    this.sMet.begin(); if (fig) METATRON.forEach(([a, b], i) => this.sMet.push(v3(a), v3(b), cl(kMet * 78 / 9 - i / 9))); this.sMet.end(.75 * (1 - .6 * kHex) * gone5 * gone6);
    this.sHexG.begin(); this.sHexV.begin();
    // the two triangles of the star come apart, gold from above and violet from below, and close into one figure
    const hexIn = seg(k4, .85, .97), hexA = seg(k4, .82, .87), hg = (p: V2, dy: number): V3 => [p[0], p[1] + dy * (1 - hexIn), 0];
    if (fig) for (let i = 0; i < 3; i++) { this.sHexG.push(hg(HEXAGRAM[0][i], 1.1), hg(HEXAGRAM[0][(i + 1) % 3], 1.1), hexA); this.sHexV.push(hg(HEXAGRAM[1][i], -1.1), hg(HEXAGRAM[1][(i + 1) % 3], -1.1), hexA); }
    this.sHexG.end(gone5 * gone6); this.sHexV.end(gone5 * gone6);

    // ---- VI: the Tree of Life on the Flower ----
    const tree = L.tree ? 1 : 0;
    // each sphere comes in from its own side (the pillars from left and right, the middle from above or below) and lands on its point
    const sephAt = TREE.map((p, i) => add2(p, scale2(SEPH_FROM[i], 1.1 * (1 - seg(g5, .12 + i * .03, .3 + i * .03)))));
    this.seph.forEach((sp, i) => { const o = seg(g5, .06 + i * .03, .14 + i * .03) * tree * gone6; sp.material.opacity = o; sp.scale.setScalar(.42 + .04 * Math.sin(t * 1.6 + i)); sp.position.set(sephAt[i][0], sephAt[i][1], 0); sp.visible = o > .003; });
    const kD = seg(g5, .78, .88) * tree * gone6; this.daath.material.opacity = .55 * kD; this.daath.scale.setScalar(.3); this.daath.visible = kD > .003;
    this.sTreeR.begin(); if (tree) sephAt.forEach((p, i) => this.sTreeR.circle(p, A * .3, seg(g5, .06 + i * .03, .2 + i * .03), 72));
    if (tree && kD > 0) { const n = 18; for (let i = 0; i < n; i += 2) { const a0 = (i / n) * Math.PI * 2, a1 = ((i + 1) / n) * Math.PI * 2; this.sTreeR.push([DAATH[0] + Math.cos(a0) * A * .24, DAATH[1] + Math.sin(a0) * A * .24, 0], [DAATH[0] + Math.cos(a1) * A * .24, DAATH[1] + Math.sin(a1) * A * .24, 0]); } }
    this.sTreeR.end(.85 * gone6);
    this.sTreeP.begin(); if (tree) PATHS.forEach((p, i) => { const a = TREE[p.from - 1], b = TREE[p.to - 1], kk = seg(g5, .55 + i * .01, .67 + i * .01); const u = unit2(sub2(b, a)), r = A * .3; this.sTreeP.push(v3(add2(a, scale2(u, r))), v3(sub2(b, scale2(u, r))), kk); });
    this.sTreeP.end(.9 * gone6);
    // the Flower steps back behind the Tree
    if (s === 5) this.sFoL.mat.opacity *= lerp(1, .3, seg(g5, .05, .3));

    // ---- VII: the boundary, then spin ----
    // the boundary closes in from outside until it rests on the eight gold points; then the two halves of the torus meet at the centre
    const leave7 = 1 - seg(k7, 0, .12), torus = L.torus ? 1 : 0, kB = seg(g6, .08, .2) * torus, kBin = seg(g6, .12, .36), kTor = seg(g6, .36, .44) * torus, kTin = seg(g6, .42, .62), kFlow = seg(g6, .6, .78) * torus;
    this.boundary.scale.setScalar(Math.max(.001, BOUNDARY_R * lerp(1.45, 1, kBin)));
    (this.boundary.material as THREE.ShaderMaterial).uniforms.uOp.value = .5 * kB * fade7 * leave7; this.boundary.visible = kB * leave7 > .003;
    this.sTorU.end(.22 * kTor * fade7 * leave7); this.sTorL.end(.22 * kTor * fade7 * leave7);
    this.sTorU.obj.position.y = 1.6 * (1 - kTin); this.sTorL.obj.position.y = -1.6 * (1 - kTin);
    if (s === 6 && kB > 0) for (const st of STARS) flash.push(mul(st.U[0], .94), mul(st.U[0], 1.06), kBin);
    const fl = kFlow * fade7 * leave7; this.particles.visible = fl > .003;
    if (this.particles.visible) {
      const ca = new THREE.Color(C.cyan2), cb = new THREE.Color(C.gold2);
      this.pData.forEach((p, i) => {
        const ph = (p.p + t * .085 * p.s) % 1, q2 = this.flowAt(p, ph, t), c = p.top ? ca : cb, w = fl * (.55 + .4 * Math.sin(ph * Math.PI));
        this.pPos.set(q2, i * 3); this.pCol[i * 3] = c.r * w; this.pCol[i * 3 + 1] = c.g * w; this.pCol[i * 3 + 2] = c.b * w;
      });
      const pa = this.particles.geometry.attributes; pa.position.needsUpdate = true; pa.color.needsUpdate = true;
    }

    flash.end(.85 * (s === 1 ? 1 - seg(k, .86, .96) : s === 2 ? 1 : s === 6 ? 1 - seg(k, .4, .5) : 0) * keep);

    // ---- VIII: the same grid an octave up and down ----
    for (const o of this.octaves) {
      // each octave starts as the grid itself and grows (or shrinks) to its own size, so it is plainly the same grid
      const ok = o.userData.k as number, n = Math.round(Math.abs(Math.log2(ok))), big = ok > 1;
      // the larger ones fold back into the grid before the smaller ones grow inside it, so every octave stays in frame
      const grow = big ? seg(k7, .02 + (n - 1) * .1, .14 + (n - 1) * .1) * (1 - seg(k7, .36, .46)) : seg(k7, .4 + (n - 1) * .07, .5 + (n - 1) * .07);
      o.scale.setScalar(Math.pow(ok, grow));
      const show = (big ? seg(k7, (n - 1) * .1, .04 + (n - 1) * .1) * (1 - seg(k7, .42, .47)) : seg(k7, .38 + (n - 1) * .07, .44 + (n - 1) * .07) * (1 - seg(k7, .72, .8))) * Math.max(.25, grow);
      const mat = o.material as LineMaterial; mat.opacity = show * (big ? .5 / Math.sqrt(o.userData.k) : .5); o.visible = mat.opacity > .003;
    }

    // ---- the camera: fitted to everything now drawn, inside the frame left clear of the words ----
    // It pulls back at once when pieces reach further out, and comes in slowly once they have slotted home.
    const reachNow = s === 7 ? BOUNDARY_R + .15 : Math.max(1.55, this.reach() * 1.03);
    if (!this.R) this.R = reachNow;
    this.R += (reachNow - this.R) * (1 - Math.exp(-dt * (reachNow > this.R ? 10 : 1.1)));
    const fov = lerp(34, 2.5, eio(cl(this.ortho))), fr = this.frame;
    this.camera.fov = fov;
    this.camera.setViewOffset(this.w, this.h, this.w / 2 - fr.cx, this.h / 2 - fr.cy, this.w, this.h);
    const focal = this.h / 2 / Math.tan((fov * Math.PI) / 360), fit = Math.max(.1, fr.r * .94);
    let d = this.R * Math.sqrt(1 + (focal / fit) ** 2) * this.zoom;
    // in Stage VIII the camera keeps pace with the largest octave as it grows and folds back, so it is always whole
    const dolly = s === 7 ? Math.max(1, ...this.octaves.map((o) => (o.userData.k > 1 ? o.scale.x : 1))) : 1; d *= dolly;
    this.camera.position.set(0, 0, d); this.camera.lookAt(0, 0, 0);
    // farther lines sink into the dark, so the near side of the shape reads in front
    { const r = this.R * dolly * Math.max(scale, .3), fog = this.scene.fog as THREE.Fog; fog.near = Math.max(.1, d - r * .35); fog.far = d + r * 2.1; }
    this.camera.near = Math.max(.05, d / 200); this.camera.far = d * 4 + 3000; this.camera.updateProjectionMatrix();
    this.stars.visible = this.ortho < .6; this.stars.rotation.y = t * .004;

    // ---- the singularity ----
    const meet = seg(g2, .55, .85), flareIn = s === 2 ? Math.sin(Math.PI * seg(k, .7, .95, (x) => x)) * .5 : 0, flare = Math.sin(Math.PI * seg(k7, .74, 1, (x) => x));
    const vh = d * Math.tan((fov * Math.PI) / 360) / Math.tan((34 * Math.PI) / 360);
    const cs = ((.55 + .08 * Math.sin(t * 2.2)) * kPoint + .45 * meet * (1 - .6 * seg(g3, 0, .3))) * (1 - .35 * seg(g3, 0, .3) * (1 - col7)) * (1 - .8 * (out7 * (1 - in7))) + 1.1 * flare + flareIn;
    this.core.scale.setScalar(Math.max(.001, cs * .62 * (vh / 9)));
    this.core.material.opacity = .85 * cl(kPoint + flare) * (s === 5 && L.tree ? .4 : 1);
    this.bloom.strength = .24 + .2 * flare;

    this.highlight();
    this.composer.render();
    this.place();
  }

  /** how far from the centre anything drawn now reaches, in the shape's own units */
  private reach() {
    const sc = this.world.scale.x;
    let r = Math.max(...this.worldSegs.map((g) => g.reach())) * sc;
    if (this.nodeMat.opacity > .02) r = Math.max(r, Math.SQRT2 * sc);
    for (const m of this.spheres) if (m.visible) r = Math.max(r, (m.position.length() + SPHERE_R * m.scale.x) * sc);
    r = Math.max(r, ...this.flatSegs.map((g) => g.reach()));
    for (const sp of this.seph) if (sp.visible) r = Math.max(r, Math.hypot(sp.position.x, sp.position.y) + .2);
    if (this.dots[0].visible) r = Math.max(r, DOTS_R);
    if (this.boundary.visible) r = Math.max(r, this.boundary.scale.x * sc);
    if (this.sTorU.obj.visible || this.particles.visible) r = Math.max(r, (2 * TR + Math.abs(this.sTorU.obj.position.y)) * sc);
    return r;
  }

  private flowAt(d: { u: number; top: boolean; j: number }, p: number, t: number): V3 {
    const dir = d.top ? 1 : -1, u = d.u + dir * (t * .5 + p * 2.6);
    let q: V3; if (p < .74) q = tp(u, lerp(0, Math.PI, p / .74) + d.j); else { const r = 2 * TR * ((p - .74) / .26); q = [r * Math.cos(u), d.j * 1.4, r * Math.sin(u)]; }
    if (!d.top) q[1] = -q[1]; return q;
  }

  // ---- what can be chosen ----
  /** each part's anchor: where it is, and which space it lives in */
  private partAnchors(): { kind: PartKind; i: number; p: V3; space: 'world' | 'flat' | 'spin' }[] {
    const s = this.stage, k = this.k, L = this.layers, out: { kind: PartKind; i: number; p: V3; space: 'world' | 'flat' | 'spin' }[] = [];
    const W = (kind: PartKind, i: number, p: V3) => out.push({ kind, i, p, space: 'world' }), Fl = (kind: PartKind, i: number, p: V2) => out.push({ kind, i, p: v3(p), space: 'flat' });
    if (s !== 5) W('singularity', 0, [0, 0, 0]);
    if (s === 0) { if (L.ve) { if (k > .3) VE.forEach((v, i) => W('vector', i, mul(v, .6))); if (k > .86) { STARS.forEach((st, i) => W('triangle', i, mul(st.o, 2 / 3))); SQUARES.forEach((c, i) => W('square', i, c)); } } }
    if (s === 1) { if (L.gold && k > .9) STARS.forEach((st, i) => W('gold', i, st.U[0])); if (L.ve) STARS.forEach((st, i) => W('triangle', i, mul(st.o, 2 / 3))); }
    if (s === 2) { if (L.violet && k > .9) STARS.forEach((st, i) => W('violet', i, mul(st.o, 4 / 3))); if (L.gold) STARS.forEach((st, i) => W('gold', i, st.U[0])); if (k > .9) STARS.forEach((st, i) => W('star', i, st.o)); }
    if (s === 3 && L.grid) { SMALL.forEach((sm, i) => { if (this.slid(sm) >= 1) W(sm.core ? 'core' : 'small', i, sm.c); }); if (k > .85) STARS.forEach((st, i) => W('octahedron', i, st.o)); }
    if (s === 4 && L.figures) {
      if (k < .26) SPHERES.forEach((p, i) => { if (i) W('sphere', i, p); });
      else if (k < .55) FLOWER.forEach((f, i) => { if (f.ring) Fl('circle', i, f.c); });
      else { FRUIT.forEach((c, i) => { if (i && i < 7) Fl('fruit', i, c); }); if (k > .82) HEXAGRAM.flat().forEach((c, i) => Fl('hexagram', i, c)); else FRUIT.slice(7).forEach((c, i) => Fl('fruit', i + 7, c)); }
    }
    if (s === 5 && L.tree) { TREE.forEach((p, i) => { if (k > .3 + i * .03) Fl('sephirah', i, p); }); if (k > .8) { PATHS.forEach((pt, i) => Fl('path', i, mid2(TREE[pt.from - 1], TREE[pt.to - 1]))); Fl('daath', 0, DAATH); } }
    if (s === 6 && L.torus) {
      if (k > .4) out.push({ kind: 'boundary', i: 0, p: [BOUNDARY_R * .72, BOUNDARY_R * .62, 0], space: 'spin' });
      if (k > .55) { out.push({ kind: 'pole', i: 0, p: [0, TR * .9, 0], space: 'spin' }, { kind: 'pole', i: 1, p: [0, -TR * .9, 0], space: 'spin' }); for (let i = 0; i < 4; i++) out.push({ kind: 'equator', i, p: [Math.cos(i * Math.PI / 2) * 2 * TR, 0, Math.sin(i * Math.PI / 2) * 2 * TR], space: 'spin' }); }
    }
    if (s === 7) { const big = k < .42; STARS.forEach((st, i) => W('octave', i, mul(st.U[0], big ? 2 : .5))); }
    return out;
  }
  private place() {
    const v = new THREE.Vector3(), list: Pick[] = [];
    this.world.updateMatrixWorld(); this.spin.updateMatrixWorld(); this.flatG.updateMatrixWorld();
    for (const a of this.partAnchors()) {
      v.set(...a.p); (a.space === 'world' ? this.world : a.space === 'spin' ? this.spin : this.flatG).localToWorld(v); v.project(this.camera);
      if (v.z > 1) continue;
      list.push({ kind: a.kind, i: a.i, x: (v.x * .5 + .5) * this.w, y: (-v.y * .5 + .5) * this.h });
    }
    this.anchors = list;
    if (this.hover) this.hover = list.find((p) => p.kind === this.hover!.kind && p.i === this.hover!.i) ?? null;
    if (this.selected) this.selected = list.find((p) => p.kind === this.selected!.kind && p.i === this.selected!.i) ?? this.selected;
  }
  pick(x: number, y: number, reach = 26): Pick | null {
    let best: Pick | null = null, bd = reach * reach;
    for (const a of this.anchors) { const d = (a.x - x) ** 2 + (a.y - y) ** 2; if (d < bd) { bd = d; best = a; } }
    return best;
  }
  /** the chosen part, redrawn in white */
  private highlight() {
    const h = this.selected ?? this.hover, W = this.sHL.begin(), F = this.sHLflat.begin(), S = this.sHLspin.begin();
    if (h) {
      const st = STARS[h.i], tet = (P: V3[]) => { for (const [i, j] of TET_PAIRS) W.push(P[i], P[j]); };
      switch (h.kind) {
        case 'vector': W.push([0, 0, 0], VE[h.i]); break;
        case 'triangle': { const t = veTriangle(st.o); W.push(t[0], t[1]); W.push(t[1], t[2]); W.push(t[2], t[0]); break; }
        case 'square': { const q = veSquare(SQUARES[h.i]); for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) if (Math.abs(sqd(q[i], q[j]) - 2) < 1e-9) W.push(q[i], q[j]); break; }
        case 'gold': tet(st.U); break;
        case 'violet': tet(st.D); break;
        case 'star': tet(st.U); tet(st.D); break;
        case 'octahedron': { const ov = SQUARES.map((e) => add(st.o, e)); for (let i = 0; i < 6; i++) for (let j = i + 1; j < 6; j++) if (Math.abs(sqd(ov[i], ov[j]) - 2) < 1e-9) W.push(ov[i], ov[j]); break; }
        case 'core': case 'small': { const sm = SMALL[h.i]; tet([sm.P, ...sm.M]); break; }
        case 'octave': { const k = this.k < .42 ? 2 : .5; tet(st.U.map((p) => mul(p, k))); tet(st.D.map((p) => mul(p, k))); break; }
        case 'circle': F.circle(FLOWER[h.i].c, A); break;
        case 'fruit': F.circle(FRUIT[h.i], FRUIT_R); break;
        case 'hexagram': { const tri = HEXAGRAM[h.i % 2]; for (let i = 0; i < 3; i++) F.push(v3(tri[i]), v3(tri[(i + 1) % 3])); break; }
        case 'sephirah': F.circle(TREE[h.i], A * .36); break;
        case 'path': { const p = PATHS[h.i]; F.push(v3(TREE[p.from - 1]), v3(TREE[p.to - 1])); break; }
        case 'daath': F.circle(DAATH, A * .3); break;
        case 'boundary': for (let i = 0; i < 3; i++) { const n = 96; for (let j = 0; j < n; j++) { const a0 = (j / n) * Math.PI * 2, a1 = ((j + 1) / n) * Math.PI * 2, R = BOUNDARY_R, rot = (p: V3): V3 => (i === 0 ? p : i === 1 ? [p[0], p[2], p[1]] : [p[2], p[1], p[0]]); S.push(rot([Math.cos(a0) * R, Math.sin(a0) * R, 0]), rot([Math.cos(a1) * R, Math.sin(a1) * R, 0])); } } break;
        case 'pole': { const y = h.i ? -1 : 1; for (let j = 0; j < 48; j++) S.push(tp((j / 48) * Math.PI * 2, y * TOR_V[1]), tp(((j + 1) / 48) * Math.PI * 2, y * TOR_V[1])); break; }
        case 'equator': for (let j = 0; j < 96; j++) S.push(tp((j / 96) * Math.PI * 2, 0), tp(((j + 1) / 96) * Math.PI * 2, 0)); break;
        case 'sphere': F.circle(([0, 0] as V2), 0); break;
        default: break;
      }
    }
    const pulse = .75 + .25 * Math.sin(this.time * 4);
    W.end(.9 * pulse); F.end(.9 * pulse); S.end(.7 * pulse);
    for (const [i, m] of this.spheres.entries()) if (h?.kind === 'sphere' && h.i === i) (m.material as THREE.ShaderMaterial).uniforms.uOp.value = .8;
  }
  /** how many of the 64 are drawn so far */
  count64() { return this.stage < 3 ? 0 : this.stage > 3 ? 64 : SMALL.filter((s) => this.slid(s) >= 1).length; }
  dispose() { this.renderer.dispose(); }
}

const sqd = (a: V3, b: V3) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;
const sub2 = (a: V2, b: V2): V2 => [a[0] - b[0], a[1] - b[1]];
const add2 = (a: V2, b: V2): V2 => [a[0] + b[0], a[1] + b[1]];
const scale2 = (a: V2, k: number): V2 => [a[0] * k, a[1] * k];
const unit2 = (a: V2): V2 => scale2(a, 1 / Math.hypot(a[0], a[1]));
const mid2 = (a: V2, b: V2): V2 => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
