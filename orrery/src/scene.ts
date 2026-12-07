import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { CSS2DRenderer, CSS2DObject } from 'three/examples/jsm/renderers/CSS2DRenderer.js';
import { helio, geo, jupiterMoons, isPoint, PERIOD_DAYS, type BodyId, type Vec } from './ephemeris';
import { BODIES, SIGNS, decanOf } from './correspondences';
import { glowTexture, glyphTexture, textTexture, raysTexture, streakTexture } from './textures';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
/** The last touch of a camera: a little colour fringing and darkening toward the corners, and fine grain. (Lens flare is off.) */
const LENS = {
  uniforms: { tDiffuse: { value: null }, time: { value: 0 }, sunUv: { value: new THREE.Vector2(0.5, 0.5) }, sunVis: { value: 0 }, aspect: { value: 1 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform sampler2D tDiffuse; uniform float time; uniform float sunVis; uniform float aspect; uniform vec2 sunUv; varying vec2 vUv;
    float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233)) + time) * 43758.5453); }
    void main(){
      vec2 c = vUv - 0.5; float r2 = dot(c, c);
      vec2 o = c * r2 * 0.006;
      vec3 col = vec3(texture2D(tDiffuse, vUv - o).r, texture2D(tDiffuse, vUv).g, texture2D(tDiffuse, vUv + o).b);
      col *= 1.0 - smoothstep(0.1, 0.75, r2) * 0.55;
      col += (hash(gl_FragCoord.xy) - 0.5) * (0.0035 + 0.03 * dot(col, vec3(0.3333)));
      gl_FragColor = vec4(max(col, 0.0), 1.0);
    }`,
};
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

export type { Mode } from './bodies';
import type { Mode } from './bodies';
const ORIGIN = new THREE.Vector3();

const GOLD = 0xc9a45c;
const DAY = 86400000;
/** Distances are compressed so the whole system fits on screen; directions are true. */
const scaleAU = (d: number) => 14 * Math.pow(d, 0.45);
const toScene = (v: Vec, out = new THREE.Vector3()) => out.set(v[0], v[2], -v[1]);
const MOON_DIST = 2.4, POINT_DIST = 3.7, RING_R = 94;

interface Visual { r: number; tilt?: number; spin?: number; image: string; color: number }
const VISUALS: Partial<Record<BodyId, Visual>> = {
  sun: { r: 3.2, color: 0xffd27a, spin: 0.02, image: 'sun' },
  mercury: { r: 0.45, color: 0x9c9388, spin: 0.01, image: 'mercury' },
  venus: { r: 0.75, color: 0xe6c88a, spin: -0.005, tilt: 3, image: 'venus' },
  earth: { r: 0.8, color: 0x4f7fd0, spin: 0.25, tilt: 23.4, image: 'earth' },
  moon: { r: 0.26, color: 0xbdbdbd, spin: 0.01, image: 'moon' },
  mars: { r: 0.55, color: 0xc1552f, spin: 0.24, tilt: 25.2, image: 'mars' },
  jupiter: { r: 1.9, color: 0xd9b38c, spin: 0.6, tilt: 3.1, image: 'jupiter' },
  saturn: { r: 1.55, color: 0xe3cf9c, spin: 0.55, tilt: 26.7, image: 'saturn' },
  uranus: { r: 1.1, color: 0x9fdde0, spin: -0.35, tilt: 97.8, image: 'uranus' },
  neptune: { r: 1.05, color: 0x4a6fe0, spin: 0.37, tilt: 28.3, image: 'neptune' },
  pluto: { r: 0.34, color: 0xc7a98c, spin: 0.04, tilt: 120, image: 'ice' },
  chiron: { r: 0.22, color: 0x8f8a82, image: 'ice' },
  ceres: { r: 0.26, color: 0xa39c92, image: 'rock' },
  pallas: { r: 0.2, color: 0x9a968f, image: 'rock' },
  juno: { r: 0.2, color: 0xa8998a, image: 'rock' },
  vesta: { r: 0.21, color: 0xb5ada2, image: 'rock' },
};
import { MINOR_IDS, ALL_IDS } from './bodies';
export { MINOR_IDS, ALL_IDS };

// World-space helpers shared by the custom shaders
const WORLD_VERT = 'varying vec2 vUv; varying vec3 vWN; varying vec3 vWP; void main(){ vUv = uv; vWN = normalize(mat3(modelMatrix) * normal); vec4 wp = modelMatrix * vec4(position, 1.0); vWP = wp.xyz; gl_Position = projectionMatrix * viewMatrix * wp; }';
const OUT = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';


interface BodyObj {
  id: BodyId; group: THREE.Group; mesh?: THREE.Mesh; radius: number;
  target: THREE.Vector3; from: THREE.Vector3; label: CSS2DObject; labelEl: HTMLElement;
  path?: THREE.Line; ringMark?: THREE.Sprite; spin: number;
}

export class Orrery {
  onSelect: (id: BodyId | null) => void = () => {};
  mode: Mode = 'helio';
  private renderer: THREE.WebGLRenderer;
  private labels: CSS2DRenderer;
  private scene = new THREE.Scene();
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private bodies = new Map<BodyId, BodyObj>();
  private sunLight = new THREE.PointLight(0xfff2dd, 3.2, 0, 0);
  private belt!: THREE.Points;
  private moons: THREE.Mesh[] = [];
  private titan!: THREE.Mesh;
  private moonOrbit!: THREE.LineLoop;
  private transition = 1;
  private lastPosTime = NaN;
  private pathTime = NaN;
  private pathBuiltAt = 0;
  private selected: BodyId | null = null;
  /** A camera move: the pivot glides from where it was onto its anchor while the distance eases. */
  private fly: { t: number; dur: number; fromDist: number; toDist: number; offset: THREE.Vector3 } | null = null;
  /** How far the pivot still sits from the thing it follows; eased away each frame so it never snaps. */
  private followOffset = new THREE.Vector3();
  private zoomTo: number | null = null;   // smooth mouse-wheel zoom
  private spin = 0;                        // auto-rotate speed, eased in after the view has been idle
  private idleSince = 0;
  private shift = { x: 0, y: 0 };
  private shiftTo = { x: 0, y: 0 };   // the picture slides toward this rather than jumping when a panel opens
  private pathsOn = true;
  private theme = { accent: GOLD, bg: 0x05040a };
  private sky = new THREE.Group();
  private figures = new THREE.Group();
  /** The names on the ecliptic constellations, tappable. */
  private constLabels: THREE.Sprite[] = [];
  /** A constellation's name was tapped. */
  onSelectConstellation: (name: string) => void = () => {};
  private aspectLines!: THREE.LineSegments;
  private natal = new THREE.Group();          // natal planets and houses, drawn outside the ring labels
  private ring = new THREE.Group();           // the zodiac and everything attached to it; turned for the sidereal zodiac
  private ringExtras = new THREE.Group();     // optional label layers
  private ringMats: { color: THREE.Color }[] = [];
  private ringOpts: Record<string, boolean> = { modes: true, elements: false, names: true, decans: false, degrees: false, stars: false };
  private ringOuter = RING_R + 5;
  private ringRot = 0;
  private stars: { name: string; lon: number }[] = [];
  private natalPoints: { glyph: string; lon: number; shown: number }[] | null = null;
  private houses: { cusps: number[]; axes: { label: string; lon: number }[] } | null = null;
  private accented: { color: THREE.Color }[] = [];
  private coarse = window.matchMedia('(pointer: coarse)').matches;
  private aspectList: { a: BodyId; b: BodyId; color: number; strength: number }[] = [];
  private aspectShown = new Map<string, { a: BodyId; b: BodyId; color: number; s: number; target: number }>();
  private composer: EffectComposer | null = null;
  private bloom: UnrealBloomPass | null = null;
  private lens: ShaderPass | null = null;
  private lensWanted = true;
  private sunRays: THREE.Sprite | null = null;
  private sunNdc = new THREE.Vector3();
  private glowWanted = true;
  private glowAuto = true;
  private pixelRatio = Math.min(window.devicePixelRatio, 2);
  private frameAvg = 16; private frameCount = 0;
  private uniforms = { sunPos: { value: new THREE.Vector3() }, time: { value: 0 }, saturnPos: { value: new THREE.Vector3() } };
  private clouds: THREE.Mesh | null = null;
  private faintFigures: THREE.LineSegments | null = null;
  private pulse!: THREE.Sprite;
  private hidden = new Set<BodyId>(MINOR_IDS);
  private intro: { t: number; from: THREE.Vector3; to: THREE.Vector3 } | null = null;
  private introStart: number | undefined;
  onSelectSign: (index: number) => void = () => {};
  /** Called when an aspect line is tapped. */
  onSelectAspect: (a: BodyId, b: BodyId) => void = () => {};
  private pickedAspect: { a: BodyId; b: BodyId } | null = null;
  private transitLines!: THREE.LineSegments;
  private transitList: { body: BodyId; natal: string; natalLon: number; color: number; strength: number }[] = [];
  private pickedTransit: { body: BodyId; natal: string } | null = null;
  /** Fires when the view moves off-centre (panned) or returns, so the page can offer a Recentre button. */
  onOffCentre: (off: boolean) => void = () => {};
  private dragging = false;
  private following = true;      // camera tracks the selected body
  private recentring = false;    // camera is easing back to the Sun or Earth
  private dragFrom = new THREE.Vector3();
  private offCentre = false;
  private frame = 0;

  constructor(private host: HTMLElement) {
    const w = host.clientWidth, h = host.clientHeight;
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(this.pixelRatio);
    this.renderer.setSize(w, h);
    this.renderer.setClearColor(0x05040a);
    host.appendChild(this.renderer.domElement);

    this.labels = new CSS2DRenderer();
    this.labels.setSize(w, h);
    this.labels.domElement.className = 'label-layer';
    host.appendChild(this.labels.domElement);

    this.camera = new THREE.PerspectiveCamera(45, w / h, 0.05, 3000);
    const portrait = Math.max(1, (h / w) * 0.95);
    const homePos = new THREE.Vector3(0, 68 * portrait, 122 * portrait);
    this.camera.position.copy(homePos);
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      // opening sequence: sweep down into the system
      this.intro = { t: 0, from: new THREE.Vector3(-140 * portrait, 300 * portrait, 460 * portrait), to: homePos };
      this.camera.position.copy(this.intro.from);
    }

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.rotateSpeed = this.coarse ? 0.75 : 0.6;
    this.controls.panSpeed = 0.8;
    // left button pans, right button orbits (the reverse of the OrbitControls default); touch is unchanged
    this.controls.mouseButtons = { LEFT: THREE.MOUSE.PAN, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.ROTATE };
    this.controls.zoomSpeed = 0.9;
    this.controls.minDistance = 1.2;
    this.controls.maxDistance = 520;
    this.controls.autoRotate = true;
    this.controls.autoRotateSpeed = 0;
    this.spin = 0.12;
    this.controls.addEventListener('start', () => {
      this.controls.autoRotate = false; this.spin = 0; this.controls.autoRotateSpeed = 0;
      this.stopFly(); this.zoomTo = null; this.intro = null; this.idleSince = performance.now(); this.dragging = true; this.dragFrom.copy(this.controls.target);
    });
    // a drag that moved the pivot was a pan: leave the view where the person put it
    this.controls.addEventListener('end', () => {
      this.dragging = false;
      if (this.dragFrom.distanceTo(this.controls.target) > 0.002 * this.camera.position.distanceTo(this.controls.target)) { this.following = false; this.recentring = false; }
      else this.syncOffset();
    });
    // the mouse wheel zooms smoothly toward a goal instead of jumping a step at a time
    this.renderer.domElement.addEventListener('wheel', (e) => {
      e.preventDefault(); e.stopImmediatePropagation();
      this.intro = null; this.controls.autoRotate = false; this.spin = 0; this.idleSince = performance.now();
      this.stopFly(); // a wheel turn takes over from any glide in progress
      const now = this.zoomTo ?? this.camera.position.distanceTo(this.controls.target);
      const step = Math.max(-0.5, Math.min(0.5, (e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY) * 0.0016));
      this.zoomTo = THREE.MathUtils.clamp(now * Math.exp(step), this.controls.minDistance, this.controls.maxDistance);
    }, { passive: false, capture: true });

    this.scene.add(new THREE.AmbientLight(0x8890b0, 0.28));
    this.scene.add(this.sunLight);
    void this.buildStars();
    this.buildAspectLines();
    this.buildZodiac();
    this.buildBodies();
    this.buildBelt();
    this.buildPulse();
    this.buildComposer();
    this.attachPicking();
    window.addEventListener('resize', () => this.resize());
  }

  // ---------- construction ----------

  /** Real stars and constellation figures (J2000 catalogue), placed on the ecliptic frame. */
  private async buildStars() {
    this.scene.add(this.sky);
    const R = 900, eps = THREE.MathUtils.degToRad(23.4392911), ce = Math.cos(eps), se = Math.sin(eps);
    const place = (raDeg: number, decDeg: number, r = R) => {
      const a = THREE.MathUtils.degToRad(raDeg), d = THREE.MathUtils.degToRad(decDeg);
      const x = Math.cos(d) * Math.cos(a), y = Math.cos(d) * Math.sin(a), z = Math.sin(d);
      return new THREE.Vector3(x, -y * se + z * ce, -(y * ce + z * se)).multiplyScalar(r);
    };
    let data: { stars: number[]; lines: Record<string, number[][][]> };
    try {
      data = await (await fetch('data/sky.json')).json();
    } catch {
      return;
    }
    const buckets = [{ max: 2.2, size: 3.4 }, { max: 3.6, size: 2.4 }, { max: 4.8, size: 1.7 }, { max: 9, size: 1.1 }];
    const pos: number[][] = buckets.map(() => []), col: number[][] = buckets.map(() => []);
    for (let i = 0; i < data.stars.length; i += 4) {
      const [ra, dec, mag, bv] = data.stars.slice(i, i + 4);
      const b = buckets.findIndex((k) => mag <= k.max), v = place(ra, dec);
      const t = THREE.MathUtils.clamp((bv + 0.3) / 1.8, 0, 1);
      const lum = THREE.MathUtils.clamp(1.15 - mag * 0.13, 0.3, 1);
      pos[b].push(v.x, v.y, v.z);
      col[b].push(lum * (0.72 + 0.28 * t), lum * (0.82 + 0.06 * t - 0.2 * t * t), lum * (1 - 0.5 * t));
    }
    buckets.forEach((k, b) => {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos[b], 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(col[b], 3));
      this.sky.add(new THREE.Points(g, new THREE.PointsMaterial({ size: k.size, sizeAttenuation: false, vertexColors: true })));
    });

    try { await document.fonts.ready; } catch { /* fall back to a system serif */ }
    const zodiac: Record<string, string> = { Ari: 'Aries', Tau: 'Taurus', Gem: 'Gemini', Cnc: 'Cancer', Leo: 'Leo', Vir: 'Virgo', Lib: 'Libra', Sco: 'Scorpius', Sgr: 'Sagittarius', Cap: 'Capricornus', Aqr: 'Aquarius', Psc: 'Pisces' };
    // Ophiuchus is not a sign, but the Sun crosses its stars too (the IAU boundaries reach the ecliptic)
    zodiac.Oph = 'Ophiuchus';
    const faint: number[] = [], bright: number[] = [];
    for (const [id, segs] of Object.entries(data.lines)) {
      const out = zodiac[id] ? bright : faint;
      const centre = new THREE.Vector3(); let n = 0;
      for (const seg of segs) {
        for (let k = 0; k + 1 < seg.length; k++) {
          const a = place(seg[k][0], seg[k][1], R - 2), b = place(seg[k + 1][0], seg[k + 1][1], R - 2);
          out.push(a.x, a.y, a.z, b.x, b.y, b.z);
          centre.add(a); n++;
        }
      }
      if (zodiac[id] && n) {
        const label = new THREE.Sprite(new THREE.SpriteMaterial({ map: textTexture(zodiac[id].toUpperCase(), '#ffffff'), transparent: true, depthWrite: false, opacity: 0.6 }));
        this.accented.push(label.material);
        label.position.copy(centre.normalize().multiplyScalar(R - 4));
        label.scale.set(150, 37.5, 1);
        label.userData.constellation = zodiac[id];
        this.constLabels.push(label);
        this.figures.add(label);
      }
    }
    const lines = (arr: number[], color: number, opacity: number) => {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3));
      return new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color, transparent: true, opacity, depthWrite: false }));
    };
    const zodiacLines = lines(bright, 0xffffff, 0.36);
    this.accented.push(zodiacLines.material as THREE.LineBasicMaterial);
    this.faintFigures = lines(faint, 0x7f93c9, 0.12);
    this.faintFigures.visible = this.allFigures;
    this.figures.add(this.faintFigures, zodiacLines);
    this.buildMilkyWay(place);
    this.setTheme(this.theme);
    this.sky.add(this.figures);
  }

  /** Milky Way panorama (galactic coordinates) wrapped onto the sky in its true orientation. */
  private buildMilkyWay(place: (raDeg: number, decDeg: number, r?: number) => THREE.Vector3) {
    const G = [[-0.0548755604, 0.4941094279, -0.867666149], [-0.8734370902, -0.44482963, -0.1980763734], [-0.4838350155, 0.7469822445, 0.4559837762]];
    const nl = 64, nb = 32, pos: number[] = [], uv: number[] = [], idx: number[] = [];
    for (let j = 0; j <= nb; j++) for (let i = 0; i <= nl; i++) {
      const l = THREE.MathUtils.degToRad(-180 + (360 * i) / nl), b = THREE.MathUtils.degToRad(-90 + (180 * j) / nb);
      const g = [Math.cos(b) * Math.cos(l), Math.cos(b) * Math.sin(l), Math.sin(b)];
      const e = G.map((r) => r[0] * g[0] + r[1] * g[1] + r[2] * g[2]);
      const v = place(THREE.MathUtils.radToDeg(Math.atan2(e[1], e[0])), THREE.MathUtils.radToDeg(Math.asin(e[2])), 1400);
      pos.push(v.x, v.y, v.z); uv.push(1 - i / nl, 1 - j / nb);
    }
    for (let j = 0; j < nb; j++) for (let i = 0; i < nl; i++) { const a = j * (nl + 1) + i, c = a + nl + 1; idx.push(a, c, a + 1, a + 1, c, c + 1); }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
    const map = new THREE.TextureLoader().load('textures/milkyway.jpg'); map.colorSpace = THREE.SRGBColorSpace;
    const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map, side: THREE.DoubleSide, depthWrite: false, color: new THREE.Color(1.5, 1.5, 1.65) }));
    mesh.renderOrder = -10;
    this.sky.add(mesh);
  }

  private buildPulse() {
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const ctx = c.getContext('2d')!;
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(128, 128, 120, 0, Math.PI * 2); ctx.stroke();
    const m = new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending });
    this.accented.push(m);
    this.pulse = new THREE.Sprite(m);
    this.pulse.visible = false;
    this.scene.add(this.pulse);
  }

  private buildComposer() {
    const w = this.host.clientWidth, h = this.host.clientHeight;
    try {
      const target = new THREE.WebGLRenderTarget(w * this.pixelRatio, h * this.pixelRatio, { type: THREE.HalfFloatType, samples: 4 });
      this.composer = new EffectComposer(this.renderer, target);
      this.composer.setPixelRatio(this.pixelRatio);
      this.composer.setSize(w, h);
      this.composer.addPass(new RenderPass(this.scene, this.camera));
      this.bloom = new UnrealBloomPass(new THREE.Vector2(w, h), 0.42, 0.6, 0.9);
      this.composer.addPass(this.bloom);
      this.lens = new ShaderPass(LENS);
      this.composer.addPass(this.lens);
      this.composer.addPass(new OutputPass());
    } catch {
      this.composer = null;
    }
  }

  /** Cinematic glow: on, off, or (auto) on until the device proves too slow for it. */
  setGlow(on: boolean, auto = false) { this.glowWanted = on; this.glowAuto = auto; }
  /** The camera-lens finish: grain, vignette, fringing and flare. */
  setLens(on: boolean) { this.lensWanted = on; }
  get glowActive() { return this.glowWanted && !this.lite && !!this.composer; }
  /** Lite mode, for older phones: one pixel per screen pixel, no glow or lens, no moving cloud layer. */
  private lite = false;
  /** Called once if the device stays slow with quality already down, to suggest Lite mode. */
  onSlow: (() => void) | null = null;
  private slowTold = false;
  setLite(on: boolean) {
    this.lite = on;
    this.pixelRatio = on ? 1 : Math.min(window.devicePixelRatio, 2);
    this.renderer.setPixelRatio(this.pixelRatio);
    if (this.clouds) this.clouds.visible = !on;
    this.resize();
  }

  setMinorVisible(v: boolean) {
    for (const id of MINOR_IDS) { if (v) this.hidden.delete(id); else this.hidden.add(id); }
    for (const b of this.bodies.values()) if (MINOR_IDS.includes(b.id)) { b.group.visible = v; if (b.ringMark) b.ringMark.visible = v && this.mode === 'geo'; }
    this.pathTime = NaN;
    if (!v && this.selected && MINOR_IDS.includes(this.selected)) this.select(null);
  }
  setAllFiguresVisible(v: boolean) { this.allFigures = v; if (this.faintFigures) this.faintFigures.visible = v; }
  private allFigures = false;

  private buildAspectLines() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(80 * 6), 3));
    g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(80 * 6), 3));
    g.setDrawRange(0, 0);
    this.aspectLines = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false }));
    this.aspectLines.frustumCulled = false;
    this.scene.add(this.aspectLines);
    // transits to the natal chart: dashed, from the moving planet to the natal point on the ring
    const tg = new THREE.BufferGeometry();
    tg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(40 * 6), 3));
    tg.setAttribute('color', new THREE.BufferAttribute(new Float32Array(40 * 6), 3));
    tg.setDrawRange(0, 0);
    this.transitLines = new THREE.LineSegments(tg, new THREE.LineDashedMaterial({ vertexColors: true, transparent: true, opacity: 0.75, dashSize: 1.1, gapSize: 0.8, depthWrite: false }));
    this.transitLines.frustumCulled = false;
    this.scene.add(this.transitLines);
  }

  /** Transits to the natal chart to draw: a moving body, the natal point's longitude (zodiac in use), colour and strength. */
  setTransitAspects(list: { body: BodyId; natal: string; natalLon: number; color: number; strength: number }[]) { this.transitList = list.slice(0, 40); }
  setTransitsVisible(v: boolean) { this.transitLines.visible = v; }
  /** Called when a transit line is tapped. */
  onSelectTransit: (body: BodyId, natal: string) => void = () => {};
  private natalAnchor(lon: number, out: THREE.Vector3) { return this.ring.localToWorld(out.copy(this.at(lon, this.ringOuter + 0.5))); }
  private updateTransitLines() {
    const g = this.transitLines.geometry, pos = g.attributes.position as THREE.BufferAttribute, col = g.attributes.color as THREE.BufferAttribute;
    if (!this.transitLines.visible || !this.natalPoints) { g.setDrawRange(0, 0); return; }
    const c = new THREE.Color(), end = new THREE.Vector3(), pick = this.pickedTransit;
    let i = 0;
    for (const t of this.transitList) {
      if (this.hidden.has(t.body)) continue;
      const a = this.bodies.get(t.body)!.group.position; this.natalAnchor(t.natalLon, end);
      pos.setXYZ(i * 2, a.x, a.y, a.z); pos.setXYZ(i * 2 + 1, end.x, end.y, end.z);
      const lit = pick ? (pick.body === t.body && pick.natal === t.natal ? 1.4 : 0.2) : this.pickedAspect ? 0.25 : 1;
      c.set(t.color).multiplyScalar((0.25 + 0.75 * t.strength) * lit);
      col.setXYZ(i * 2, c.r, c.g, c.b); col.setXYZ(i * 2 + 1, c.r, c.g, c.b);
      i++;
    }
    pos.needsUpdate = true; col.needsUpdate = true; g.setDrawRange(0, i * 2);
    this.transitLines.computeLineDistances();
  }
  /** Light one transit line and dim the rest, or (null) return them all to normal. */
  highlightTransit(body: BodyId | null, natal?: string) { this.pickedTransit = body && natal ? { body, natal } : null; }

  /** Aspects to draw as lines between bodies; strength 0..1 sets brightness. */
  setAspects(list: { a: BodyId; b: BodyId; color: number; strength: number }[]) { this.aspectList = list.slice(0, 80); }
  /** Light one aspect line and dim the rest, or (null) return them all to normal. */
  highlightAspect(a: BodyId | null, b?: BodyId) { this.pickedAspect = a && b ? { a, b } : null; }
  private clear(group: THREE.Group) {
    for (const child of [...group.children]) {
      group.remove(child);
      const o = child as THREE.Sprite | THREE.LineSegments;
      const m = o.material as THREE.SpriteMaterial | THREE.LineBasicMaterial;
      (m as THREE.SpriteMaterial).map?.dispose(); m.dispose();
      if ('geometry' in o && !(o instanceof THREE.Sprite)) o.geometry.dispose();
    }
  }
  private at(lon: number, r: number) { const a = THREE.MathUtils.degToRad(lon); return new THREE.Vector3(Math.cos(a) * r, 0, -Math.sin(a) * r); }

  /** Redraw the lettering around the ring after the typeface has changed. */
  redrawText() { this.rebuildRing(); this.rebuildOverlay(); }
  /** Switch one of the label layers around the zodiac on or off. */
  setRingLayer(name: string, on: boolean) { this.ringOpts[name] = on; this.rebuildRing(); }
  /** Fixed stars to mark on the ring (longitudes in the zodiac in use). */
  setStars(stars: { name: string; lon: number }[]) { this.stars = stars; if (this.ringOpts.stars) this.rebuildRing(); }
  /** Turn the whole zodiac against the sky: 0 for tropical, the ayanamsa for sidereal. */
  setRingRotation(deg: number) { this.ringRot = deg; this.ring.rotation.y = THREE.MathUtils.degToRad(deg); }

  /** The label layers stack outward from the band, so switching one off closes the gap. */
  private rebuildRing() {
    this.clear(this.ringExtras);
    this.ringMats = [];
    const o = this.ringOpts, seg: number[] = [];
    const label = (text: string, lon: number, r: number, w: number, tint: number | null = null, opacity = 0.9, lift = 0) => {
      const m = new THREE.SpriteMaterial({ map: textTexture(text, '#ffffff'), transparent: true, depthWrite: false, opacity });
      if (tint === null) this.ringMats.push(m); else m.color.set(tint);
      const sp = new THREE.Sprite(m);
      sp.position.copy(this.at(lon, r)).setY(lift); sp.scale.set(w, w / 4, 1);
      this.ringExtras.add(sp);
    };
    const tick = (lon: number, r1: number, r2: number) => { const a = this.at(lon, r1), b = this.at(lon, r2); seg.push(a.x, a.y, a.z, b.x, b.y, b.z); };
    const tints: Record<string, number> = { Fire: 0xf08a62, Earth: 0x9dc56a, Air: 0xecd77c, Water: 0x6fb0ee };
    let r = RING_R + 4.6;
    if (o.degrees) { for (let d = 0; d < 360; d += 10) label(String(d % 30), d, r + 1.2, 13, null, 0.9); r += 3.4; }
    if (o.decans) {
      for (let d = 0; d < 360; d += 10) {
        tick(d, r, r + (d % 30 === 0 ? 4.6 : 3.2));
        const glyph = new THREE.Sprite(new THREE.SpriteMaterial({ map: glyphTexture(BODIES[decanOf(d + 5).ruler].glyph, '#ffffff'), transparent: true, depthWrite: false, opacity: 0.85 }));
        this.ringMats.push(glyph.material);
        glyph.position.copy(this.at(d + 5, r + 2)); glyph.scale.setScalar(3.6);
        this.ringExtras.add(glyph);
      }
      r += 5;
    }
    if (o.stars && this.stars.length) { for (const st of this.stars) { tick(st.lon, r - 0.4, r + 1); label('✶ ' + st.name, st.lon, r + 2.6, 18, 0xfff1c9, 1); } r += 5.4; }
    // The three text labels step outward and downward together, so they stay apart whether the ring
    // is seen from above or nearly edge-on.
    const text = [o.names, o.elements, o.modes].filter(Boolean).length;
    let step = 0;
    const lift = () => (text - 1 - step++) * 4;
    if (o.names) { const y = lift(); SIGNS.forEach((sg, i) => label(sg.name.toUpperCase(), i * 30 + 15, r + 2.2, 25, null, 1, y)); r += 3.8; }
    if (o.elements) { const y = lift(); SIGNS.forEach((sg, i) => label(`${sg.element}  ${BODIES[sg.ruler].glyph}`, i * 30 + 15, r + 2.2, 21, tints[sg.element], 1, y)); r += 3.8; }
    if (o.modes) { const y = lift(); SIGNS.forEach((sg, i) => label(sg.modality.toUpperCase(), i * 30 + 15, r + 2.2, 20, null, 0.95, y)); r += 4; }
    if (seg.length) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(seg, 3));
      const m = new THREE.LineBasicMaterial({ transparent: true, opacity: 0.5, depthWrite: false });
      this.ringMats.push(m);
      this.ringExtras.add(new THREE.LineSegments(g, m));
    }
    this.ringOuter = r;
    for (const m of this.ringMats) m.color.set(this.theme.accent);
    this.rebuildOverlay();
  }

  /** Natal planets to mark outside the ring; null to clear. */
  setNatal(points: { glyph: string; lon: number; shown: number }[] | null) { this.natalPoints = points; this.rebuildOverlay(); }
  /** House cusps and angles to draw across and outside the ring; null to clear. */
  setHouses(h: { cusps: number[]; axes: { label: string; lon: number }[] } | null) { this.houses = h; this.rebuildOverlay(); }

  private rebuildOverlay() {
    this.clear(this.natal);
    const base = this.ringOuter, seg: number[] = [], CY = '#8fd3d8';
    const sprite = (tex: THREE.Texture, lon: number, r: number, w: number, h = w) => {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
      sp.position.copy(this.at(lon, r)); sp.scale.set(w, h, 1); this.natal.add(sp);
    };
    const push = (lon: number, r1: number, r2: number) => { const a = this.at(lon, r1), b = this.at(lon, r2); seg.push(a.x, a.y, a.z, b.x, b.y, b.z); };
    let r = base;
    if (this.natalPoints) {
      for (const p of this.natalPoints) { push(p.lon, RING_R + 4, RING_R + 5.4); push(p.lon, r, r + 1); sprite(glyphTexture(p.glyph, CY), p.shown, r + 3.8, 6.6); }
      r += 7;
    }
    if (this.houses) {
      this.houses.cusps.forEach((c, i) => {
        push(c, RING_R - 4, r + 6);
        const span = (((this.houses!.cusps[(i + 1) % 12] - c) % 360) + 360) % 360;
        sprite(textTexture(String(i + 1), CY), c + span / 2, r + 4, 30, 7.5);
      });
      for (const a of this.houses.axes) { push(a.lon, RING_R - 12, r + 10); sprite(textTexture(a.label, '#eafcfd'), a.lon, r + 13, 34, 8.5); }
    }
    if (!seg.length) return;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(seg, 3));
    this.natal.add(new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0x8fd3d8, transparent: true, opacity: 0.5, depthWrite: false })));
  }

  setPathsVisible(v: boolean) { this.pathsOn = v; this.moonOrbit.visible = v; }
  setLabelsVisible(v: boolean) { this.labels.domElement.style.display = v ? '' : 'none'; }
  /** Recolour the scene furniture to match the interface style. */
  setTheme(t: { accent: number; bg: number }) {
    this.theme = t;
    this.renderer.setClearColor(t.bg);
    for (const m of this.accented) m.color.set(t.accent);
    for (const m of this.ringMats) m.color.set(t.accent);
  }
  setAspectsVisible(v: boolean) { this.aspectLines.visible = v; }
  setFiguresVisible(v: boolean) { this.figures.visible = v; }

  private updateAspectLines(dt: number) {
    if (!this.aspectLines.visible) return;
    // each line eases toward its strength, so aspects fade in and out instead of popping
    for (const e of this.aspectShown.values()) e.target = 0;
    for (const a of this.aspectList) {
      if (this.hidden.has(a.a) || this.hidden.has(a.b)) continue;
      const key = a.a + a.b + a.color;
      const e = this.aspectShown.get(key);
      if (e) e.target = a.strength; else this.aspectShown.set(key, { a: a.a, b: a.b, color: a.color, s: 0, target: a.strength });
    }
    const pos = this.aspectLines.geometry.attributes.position as THREE.BufferAttribute;
    const col = this.aspectLines.geometry.attributes.color as THREE.BufferAttribute;
    const c = new THREE.Color();
    let i = 0;
    for (const [key, e] of this.aspectShown) {
      e.s += (e.target - e.s) * Math.min(1, dt * 2.5);
      if (e.target === 0 && e.s < 0.01) { this.aspectShown.delete(key); continue; }
      if (i >= 80) continue;
      const a = this.bodies.get(e.a)!.group.position, b = this.bodies.get(e.b)!.group.position;
      pos.setXYZ(i * 2, a.x, a.y, a.z); pos.setXYZ(i * 2 + 1, b.x, b.y, b.z);
      const lit = this.pickedAspect ? ((e.a === this.pickedAspect.a && e.b === this.pickedAspect.b) || (e.a === this.pickedAspect.b && e.b === this.pickedAspect.a) ? 1.35 : 0.22) : 1;
      c.set(e.color).multiplyScalar((0.12 + 0.88 * e.s) * lit);
      col.setXYZ(i * 2, c.r, c.g, c.b); col.setXYZ(i * 2 + 1, c.r, c.g, c.b);
      i++;
    }
    pos.needsUpdate = true; col.needsUpdate = true;
    this.aspectLines.geometry.setDrawRange(0, i * 2);
  }

  private buildZodiac() {
    const group = new THREE.Group();
    const elementTint: Record<string, number> = { Fire: 0xd9603a, Earth: 0x7d9a4e, Air: 0xd9c56a, Water: 0x4a7fc0 };
    const seg = (2 * Math.PI) / 12;
    SIGNS.forEach((sign, i) => {
      // RingGeometry lies in XY; rotating -90deg about X puts theta counter-clockwise seen from north
      const band = new THREE.Mesh(
        new THREE.RingGeometry(RING_R - 4, RING_R + 4, 24, 1, i * seg + 0.004, seg - 0.008),
        new THREE.MeshBasicMaterial({ color: elementTint[sign.element], transparent: true, opacity: 0.055, side: THREE.DoubleSide, depthWrite: false }),
      );
      band.rotation.x = -Math.PI / 2;
      group.add(band);
      const mid = (i + 0.5) * seg;
      const glyph = new THREE.Sprite(new THREE.SpriteMaterial({ map: glyphTexture(sign.glyph, '#ffffff'), transparent: true, depthWrite: false }));
      this.accented.push(glyph.material);
      glyph.position.set(Math.cos(mid) * RING_R, 0, -Math.sin(mid) * RING_R);
      glyph.scale.setScalar(5.2);
      group.add(glyph);
    });
    const pts: number[] = [];
    for (let d = 0; d < 360; d += 10) {
      const a = (d * Math.PI) / 180, inner = d % 30 === 0 ? RING_R - 4 : RING_R + 3;
      pts.push(Math.cos(a) * inner, 0, -Math.sin(a) * inner, Math.cos(a) * (RING_R + 4), 0, -Math.sin(a) * (RING_R + 4));
    }
    // a scale graduated to the degree, as on an engraved instrument
    const fine: number[] = [];
    for (let d = 0; d < 360; d++) {
      if (d % 10 === 0) continue;
      const a = (d * Math.PI) / 180, inner = RING_R + (d % 5 === 0 ? 2.9 : 3.5);
      fine.push(Math.cos(a) * inner, 0, -Math.sin(a) * inner, Math.cos(a) * (RING_R + 4), 0, -Math.sin(a) * (RING_R + 4));
    }
    const fineGeo = new THREE.BufferGeometry();
    fineGeo.setAttribute('position', new THREE.Float32BufferAttribute(fine, 3));
    const fineMat = new THREE.LineBasicMaterial({ color: GOLD, transparent: true, opacity: 0.3 });
    this.accented.push(fineMat);
    group.add(new THREE.LineSegments(fineGeo, fineMat));
    const ticks = new THREE.BufferGeometry();
    ticks.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    const tickMat = new THREE.LineBasicMaterial({ color: GOLD, transparent: true, opacity: 0.55 });
    this.accented.push(tickMat);
    group.add(new THREE.LineSegments(ticks, tickMat));
    for (const r of [RING_R - 4, RING_R + 4, RING_R - 4.7, RING_R + 4.7]) {
      const circle = new THREE.BufferGeometry().setFromPoints(
        Array.from({ length: 181 }, (_, k) => new THREE.Vector3(Math.cos((k / 180) * 2 * Math.PI) * r, 0, Math.sin((k / 180) * 2 * Math.PI) * r)));
      const m = new THREE.LineBasicMaterial({ color: GOLD, transparent: true, opacity: Math.abs(r - RING_R) > 4.2 ? 0.22 : 0.5 });
      this.accented.push(m);
      group.add(new THREE.Line(circle, m));
    }
    group.add(this.ringExtras, this.natal);
    this.ring = group;
    this.scene.add(group);
    this.rebuildRing();
  }

  private buildBodies() {
    const loader = new THREE.TextureLoader();
    for (const id of ALL_IDS) {
      const lore = BODIES[id], vis = VISUALS[id];
      const group = new THREE.Group();
      let mesh: THREE.Mesh | undefined;
      let radius = 0.3;
      if (vis) {
        radius = vis.r;
        const geom = new THREE.SphereGeometry(vis.r, 64, 40);
        const tex = (name: string, ext = 'jpg') => { const t = loader.load(`textures/${name}.${ext}`); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
        let mat: THREE.Material;
        if (id === 'sun') {
          const map = tex('sun'); map.wrapS = THREE.RepeatWrapping;
          // two drifting samples of the surface give a slow churn
          mat = new THREE.ShaderMaterial({
            uniforms: { map: { value: map }, time: this.uniforms.time },
            vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
            fragmentShader: `uniform sampler2D map; uniform float time; varying vec2 vUv;
              void main(){ vec3 a = texture2D(map, vUv + vec2(time * 0.004, 0.0)).rgb; vec3 b = texture2D(map, vec2(vUv.x * 1.0 - time * 0.006 + 0.37, vUv.y)).rgb;
                float k = 0.5 + 0.5 * sin(time * 0.35 + vUv.y * 9.0 + vUv.x * 14.0);
                vec3 c = mix(a, b, k) * 1.9 + vec3(0.25, 0.1, 0.0); gl_FragColor = vec4(c, 1.0); ${OUT} }`,
          });
          const glow = new THREE.Sprite(new THREE.SpriteMaterial({
            map: glowTexture('rgba(255,236,190,0.9)', 'rgba(255,170,60,0.32)'), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
          glow.scale.setScalar(vis.r * 6.5);
          group.add(glow);
          this.sunRays = new THREE.Sprite(new THREE.SpriteMaterial({ map: raysTexture(), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.22 }));
          this.sunRays.scale.setScalar(vis.r * 8.5);
          group.add(this.sunRays);
          const streak = new THREE.Sprite(new THREE.SpriteMaterial({ map: streakTexture(), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.12 }));
          streak.scale.set(vis.r * 9, vis.r * 1.15, 1);
          streak.visible = false; // lens flare is switched off
          group.add(streak);
        } else if (id === 'earth') {
          // day side lit by the Sun, city lights on the night side
          mat = new THREE.ShaderMaterial({
            uniforms: { dayMap: { value: tex('earth') }, nightMap: { value: tex('earth_night') }, sunPos: this.uniforms.sunPos },
            vertexShader: WORLD_VERT,
            fragmentShader: `uniform sampler2D dayMap; uniform sampler2D nightMap; uniform vec3 sunPos; varying vec2 vUv; varying vec3 vWN; varying vec3 vWP;
              void main(){ float d = dot(normalize(vWN), normalize(sunPos - vWP));
                vec3 day = texture2D(dayMap, vUv).rgb * (clamp(d, 0.0, 1.0) * 1.25 + 0.03);
                vec3 night = texture2D(nightMap, vUv).rgb * smoothstep(0.12, -0.2, d) * 1.6;
                float rim = pow(1.0 - max(dot(normalize(vWN), normalize(cameraPosition - vWP)), 0.0), 3.0);
                vec3 air = vec3(0.3, 0.55, 1.0) * rim * (0.12 + 0.9 * smoothstep(-0.25, 0.5, d));
                gl_FragColor = vec4(day + night + air, 1.0); ${OUT} }`,
          });
        } else {
          mat = new THREE.MeshStandardMaterial({ roughness: 0.95, metalness: 0, map: tex(vis.image) });
        }
        mesh = new THREE.Mesh(geom, mat);
        mesh.rotation.order = 'ZYX';
        mesh.rotation.z = THREE.MathUtils.degToRad(vis.tilt ?? 0);
        group.add(mesh);
        if (id === 'earth') {
          const cl = loader.load('textures/earth_clouds.jpg');
          this.clouds = new THREE.Mesh(new THREE.SphereGeometry(vis.r * 1.012, 64, 40),
            new THREE.MeshStandardMaterial({ color: 0xffffff, alphaMap: cl, transparent: true, depthWrite: false, roughness: 1 }));
          this.clouds.visible = !this.lite;
          mesh.add(this.clouds);
        }
        const air: Partial<Record<BodyId, number>> = { venus: 0xffe2a8, earth: 0x6fb3ff, mars: 0xff9a6a, jupiter: 0xf2d2a8, saturn: 0xf3e2b3, uranus: 0xaef0f2, neptune: 0x6f9bff };
        if (air[id]) {
          group.add(new THREE.Mesh(new THREE.SphereGeometry(vis.r * 1.045, 48, 32), new THREE.ShaderMaterial({
            uniforms: { c: { value: new THREE.Color(air[id]) } },
            vertexShader: 'varying vec3 vN; varying vec3 vV; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
            fragmentShader: 'uniform vec3 c; varying vec3 vN; varying vec3 vV; void main(){ float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), 2.6); gl_FragColor = vec4(c, f * 0.4); }',
            transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
          })));
        }
        if (id === 'saturn') {
          const inner = vis.r * 1.25, outer = vis.r * 2.3;
          const rg = new THREE.RingGeometry(inner, outer, 96, 1);
          const p = rg.attributes.position, uv = rg.attributes.uv;
          for (let i = 0; i < p.count; i++) uv.setXY(i, (Math.hypot(p.getX(i), p.getY(i)) - inner) / (outer - inner), 0.5);
          const ringMap = loader.load('textures/saturn_ring.png'); ringMap.colorSpace = THREE.SRGBColorSpace;
          // rings fall into the planet's shadow on the side away from the Sun
          const ring = new THREE.Mesh(rg, new THREE.ShaderMaterial({
            uniforms: { map: { value: ringMap }, sunPos: this.uniforms.sunPos, planetPos: this.uniforms.saturnPos, planetR: { value: vis.r } },
            vertexShader: WORLD_VERT,
            fragmentShader: `uniform sampler2D map; uniform vec3 sunPos; uniform vec3 planetPos; uniform float planetR; varying vec2 vUv; varying vec3 vWP;
              void main(){ vec4 t = texture2D(map, vec2(vUv.x, 0.5)); vec3 dir = normalize(sunPos - vWP); vec3 oc = vWP - planetPos;
                float b = dot(oc, dir); float disc = b * b - (dot(oc, oc) - planetR * planetR);
                float lit = (disc > 0.0 && -b - sqrt(disc) > 0.0) ? 0.16 : 1.0;
                gl_FragColor = vec4(t.rgb * lit * 1.1, t.a * 0.95); ${OUT} }`,
            transparent: true, side: THREE.DoubleSide, depthWrite: false,
          }));
          ring.rotation.x = -Math.PI / 2;
          const tiltG = new THREE.Group(); tiltG.rotation.z = mesh.rotation.z; tiltG.add(ring);
          group.add(tiltG);
        }
      } else {
        const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glyphTexture(lore.glyph, '#d8c9f0'), transparent: true, depthWrite: false, opacity: 0.0 }));
        group.add(sp); // invisible anchor; the label carries the glyph
      }

      const el = document.createElement('button');
      el.className = `label kind-${lore.kind}${['sun', 'mercury', 'venus', 'earth', 'moon', 'mars'].includes(id) ? ' inner' : ''}`;
      el.innerHTML = `<span class="g">${lore.glyph}</span><span class="n">${lore.name}</span>`;
      el.dataset.id = id;
      el.addEventListener('click', (e) => { e.stopPropagation(); this.select(id); });
      const label = new CSS2DObject(el);
      label.center.set(0.5, 1);
      label.position.set(0, radius * 1.15 + 0.15, 0);
      if (!vis) { label.center.set(0.5, 0.5); label.position.set(0, 0, 0); }
      group.add(label);

      const obj: BodyObj = { id, group, mesh, radius, target: new THREE.Vector3(), from: new THREE.Vector3(), label, labelEl: el, spin: vis?.spin ?? 0 };
      if (id !== 'earth') {
        obj.ringMark = new THREE.Sprite(new THREE.SpriteMaterial({ map: glyphTexture(lore.glyph, '#ffffff'), transparent: true, depthWrite: false }));
        this.accented.push(obj.ringMark.material);
        obj.ringMark.scale.setScalar(3);
        obj.ringMark.visible = false;
        this.scene.add(obj.ringMark);
      }
      if (vis && id !== 'moon') {
        const mat = new THREE.LineBasicMaterial({ color: vis.color, transparent: true, opacity: lore.kind === 'minor' ? 0.3 : 0.62, vertexColors: true });
        obj.path = new THREE.Line(new THREE.BufferGeometry(), mat);
        obj.path.frustumCulled = false;
        this.scene.add(obj.path);
      }
      this.scene.add(group);
      this.bodies.set(id, obj);
    }

    // Moon's orbit ring, carried with Earth
    const circle = new THREE.BufferGeometry().setFromPoints(
      Array.from({ length: 96 }, (_, k) => new THREE.Vector3(Math.cos((k / 96) * 2 * Math.PI) * MOON_DIST, 0, Math.sin((k / 96) * 2 * Math.PI) * MOON_DIST)));
    this.moonOrbit = new THREE.LineLoop(circle, new THREE.LineBasicMaterial({ color: 0xbdbdbd, transparent: true, opacity: 0.35 }));
    this.scene.add(this.moonOrbit);

    // Major moons: visual detail only
    const moonMat = (c: number) => new THREE.MeshStandardMaterial({ color: c, roughness: 1 });
    [0xd8c36a, 0xcfc4ad, 0x9c8f80, 0x6f665c].forEach((c, i) => {
      const m = new THREE.Mesh(new THREE.SphereGeometry([0.13, 0.11, 0.17, 0.16][i], 16, 12), moonMat(c));
      this.moons.push(m); this.scene.add(m);
    });
    this.titan = new THREE.Mesh(new THREE.SphereGeometry(0.17, 16, 12), moonMat(0xd9a45a));
    this.scene.add(this.titan);
  }

  private buildBelt() {
    const n = 2600, pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const a = 2.1 + Math.random() * 1.2 + (Math.random() - 0.5) * 0.3, th = Math.random() * 2 * Math.PI, r = scaleAU(a);
      pos.set([Math.cos(th) * r, (Math.random() - 0.5) * 1.6, Math.sin(th) * r], i * 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    this.belt = new THREE.Points(g, new THREE.PointsMaterial({ color: 0x9a8a72, size: 1.1, sizeAttenuation: false, transparent: true, opacity: 0.26, depthWrite: false }));
    this.scene.add(this.belt);
  }

  private attachPicking() {
    const dom = this.renderer.domElement;
    let down: { x: number; y: number } | null = null;
    dom.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY }; });
    dom.addEventListener('pointerup', (e) => {
      if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6) return;
      const rect = dom.getBoundingClientRect();
      const ndc = new THREE.Vector2(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
      const ray = new THREE.Raycaster(); ray.setFromCamera(ndc, this.camera);
      let best: BodyId | null = null, bestD = Infinity;
      // on touch screens labels let gestures through to the sky (style.css), so a tap on one is caught here
      if (this.coarse) {
        for (const l of document.querySelectorAll<HTMLElement>('.label[data-id]')) {
          const r = l.getBoundingClientRect();
          if (!r.width || l.style.display === 'none' || getComputedStyle(l).visibility === 'hidden' || Number(getComputedStyle(l).opacity) < 0.05) continue;
          const d = Math.hypot(e.clientX - (r.left + r.width / 2), e.clientY - (r.top + r.height / 2));
          if (e.clientX >= r.left - 4 && e.clientX <= r.right + 4 && e.clientY >= r.top - 4 && e.clientY <= r.bottom + 4 && d < bestD) { best = l.dataset.id as BodyId; bestD = d; }
        }
        if (best && !this.hidden.has(best)) { this.select(best); return; }
        best = null; bestD = Infinity;
      }
      for (const b of this.bodies.values()) {
        if (this.hidden.has(b.id)) continue;
        const p = b.group.position, camD = p.distanceTo(this.camera.position);
        const hit = Math.max(b.radius * 1.25, camD * (this.coarse ? 0.034 : 0.018));
        if (ray.ray.distanceSqToPoint(p) < hit * hit && camD < bestD) { best = b.id; bestD = camD; }
      }
      if (best) { this.select(best); return; }
      // next, an aspect line passing close to the tap (measured on screen, so thin lines are still easy to hit)
      if (this.aspectLines.visible) {
        const px = e.clientX - rect.left, py = e.clientY - rect.top, A = new THREE.Vector3(), B = new THREE.Vector3();
        const toScreen = (v: THREE.Vector3) => ({ x: (v.x * 0.5 + 0.5) * rect.width, y: (-v.y * 0.5 + 0.5) * rect.height, z: v.z });
        let pick: { a: BodyId; b: BodyId } | null = null, pickD = this.coarse ? 16 : 9;
        for (const ln of this.aspectShown.values()) {
          if (ln.s < 0.2 || this.hidden.has(ln.a) || this.hidden.has(ln.b)) continue;
          const p = toScreen(A.copy(this.bodies.get(ln.a)!.group.position).project(this.camera)), q = toScreen(B.copy(this.bodies.get(ln.b)!.group.position).project(this.camera));
          if (p.z > 1 || q.z > 1) continue;
          const dx = q.x - p.x, dy = q.y - p.y, len2 = dx * dx + dy * dy || 1;
          const t = Math.max(0, Math.min(1, ((px - p.x) * dx + (py - p.y) * dy) / len2));
          const d = Math.hypot(px - (p.x + t * dx), py - (p.y + t * dy));
          if (d < pickD) { pickD = d; pick = { a: ln.a, b: ln.b }; }
        }
        if (pick) { this.onSelectAspect(pick.a, pick.b); return; }
      }
      // then a line from a transiting planet to a natal point on the ring
      if (this.transitLines.visible && this.natalPoints) {
        const px = e.clientX - rect.left, py = e.clientY - rect.top, A = new THREE.Vector3(), B = new THREE.Vector3();
        const toScreen = (v: THREE.Vector3) => ({ x: (v.x * 0.5 + 0.5) * rect.width, y: (-v.y * 0.5 + 0.5) * rect.height, z: v.z });
        let pick: { body: BodyId; natal: string } | null = null, pickD = this.coarse ? 16 : 9;
        for (const t of this.transitList) {
          if (this.hidden.has(t.body)) continue;
          const p = toScreen(A.copy(this.bodies.get(t.body)!.group.position).project(this.camera)), q = toScreen(this.natalAnchor(t.natalLon, B).project(this.camera));
          if (p.z > 1 || q.z > 1) continue;
          const dx = q.x - p.x, dy = q.y - p.y, len2 = dx * dx + dy * dy || 1, u = Math.max(0, Math.min(1, ((px - p.x) * dx + (py - p.y) * dy) / len2));
          const d = Math.hypot(px - (p.x + u * dx), py - (p.y + u * dy));
          if (d < pickD) { pickD = d; pick = { body: t.body, natal: t.natal }; }
        }
        if (pick) { this.onSelectTransit(pick.body, pick.natal); return; }
      }
      // otherwise, a tap on the zodiac band opens that sign
      const hit = new THREE.Vector3();
      if (ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hit)) {
        const r = Math.hypot(hit.x, hit.z);
        if (r > RING_R - 5 && r < RING_R + 5) { this.onSelectSign(Math.floor((((Math.atan2(-hit.z, hit.x) * 180) / Math.PI - this.ringRot + 720) % 360) / 30)); return; }
      }
      // last, a constellation's name among the stars
      if (this.figures.visible && this.constLabels.length) {
        const got = ray.intersectObjects(this.constLabels, false)[0];
        if (got) this.onSelectConstellation(got.object.userData.constellation as string);
      }
    });
  }

  // ---------- positions ----------

  private computeTargets(date: Date) {
    const earthH = helio('earth', date);
    const centre: Vec = this.mode === 'helio' ? [0, 0, 0] : earthH;
    const place = (h: Vec, out: THREE.Vector3) => {
      const rel: Vec = [h[0] - centre[0], h[1] - centre[1], h[2] - centre[2]];
      const d = Math.hypot(rel[0], rel[1], rel[2]);
      if (d < 1e-9) return out.set(0, 0, 0);
      return toScene(rel, out).multiplyScalar(scaleAU(d) / d);
    };
    const earthPos = place(earthH, new THREE.Vector3());
    for (const b of this.bodies.values()) {
      if (isPoint(b.id)) {
        const a = THREE.MathUtils.degToRad(geo(b.id, date).lonTrop);
        b.target.set(Math.cos(a) * POINT_DIST, 0, -Math.sin(a) * POINT_DIST).add(earthPos);
      } else if (b.id === 'moon') {
        const m = helio('moon', date);
        toScene([m[0] - earthH[0], m[1] - earthH[1], m[2] - earthH[2]], b.target).normalize().multiplyScalar(MOON_DIST).add(earthPos);
      } else place(helio(b.id, date), b.target);
    }
  }

  private pathPoint(id: BodyId, date: Date, out: THREE.Vector3) {
    const h = helio(id, date, true);
    if (this.mode === 'geo') {
      const e = helio('earth', date, true);
      h[0] -= e[0]; h[1] -= e[1]; h[2] -= e[2];
    }
    const d = Math.hypot(h[0], h[1], h[2]);
    return d < 1e-9 ? out.set(0, 0, 0) : toScene(h, out).multiplyScalar(scaleAU(d) / d);
  }

  /** Helio: one full orbit. Geo: the recent apparent path, which shows retrograde loops. */
  private buildPaths(date: Date) {
    const v = new THREE.Vector3(), c = new THREE.Color();
    for (const b of this.bodies.values()) {
      if (!b.path) continue;
      const helioMode = this.mode === 'helio';
      b.path.visible = !(b.id === 'sun' && helioMode) && !(b.id === 'earth' && !helioMode) && !this.hidden.has(b.id);
      if (!b.path.visible) continue;
      const P = PERIOD_DAYS[b.id];
      const span = helioMode ? P : Math.min(Math.max(P, 365.25), 730);
      const n = helioMode ? (P > 20000 ? 160 : 220) : 260;
      const pos = new Float32Array((n + 1) * 3), col = new Float32Array((n + 1) * 3);
      for (let k = 0; k <= n; k++) {
        const f = k / n;
        // k = n is "now"; earlier samples trail behind
        this.pathPoint(b.id, new Date(date.getTime() - (1 - f) * span * DAY), v);
        pos.set([v.x, v.y, v.z], k * 3);
        const fade = helioMode ? 0.16 + 0.84 * Math.pow(f, 2.4) : Math.pow(f, 1.5); // the orbit brightens toward the planet, like a comet's trail
        c.setRGB(fade, fade, fade);
        col.set([c.r, c.g, c.b], k * 3);
      }
      b.path.geometry.dispose();
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      g.setAttribute('color', new THREE.BufferAttribute(col, 3));
      b.path.geometry = g;
    }
    this.pathTime = date.getTime();
    this.pathBuiltAt = performance.now();
  }

  // ---------- public API ----------

  setMode(mode: Mode) {
    if (mode === this.mode) return;
    this.mode = mode;
    for (const b of this.bodies.values()) b.from.copy(b.group.position);
    this.transition = 0;
    this.lastPosTime = NaN;
    this.pathTime = NaN;
    this.belt.visible = mode === 'helio';
    for (const b of this.bodies.values()) if (b.ringMark) b.ringMark.visible = mode === 'geo' && !this.hidden.has(b.id);
  }

  select(id: BodyId | null) {
    this.intro = null;
    this.following = true;
    this.selected = id;
    for (const b of this.bodies.values()) b.labelEl.classList.toggle('selected', b.id === id);
    if (id) {
      const b = this.bodies.get(id)!;
      const dist = this.camera.position.distanceTo(this.controls.target);
      // on tall phone screens the body needs more room to fit the width
      const tall = Math.max(1, (this.host.clientHeight / this.host.clientWidth) * 0.8);
      this.startFly(b.group.position, dist, Math.max(b.radius * 7, 4.5) * tall, 1.5);
      this.controls.autoRotate = false; this.spin = 0;
      this.idleSince = performance.now();
    }
    this.onSelect(id);
  }

  /** Step back to the whole-system view. */
  /** Return to the selected body, or to the centre of the system. */
  recentre() {
    const d = this.camera.position.distanceTo(this.controls.target);
    if (this.selected) { this.following = true; this.startFly(this.bodies.get(this.selected)!.group.position, d, d, 1.1); }
    else { this.recentring = true; this.startFly(ORIGIN, d, d, 1.1); }
  }

  /** Begin a glide of the pivot onto `anchor`, easing the camera distance from `from` to `to` over `dur` seconds. */
  private startFly(anchor: THREE.Vector3, from: number, to: number, dur: number) {
    this.zoomTo = null;
    this.fly = { t: 0, dur, fromDist: from, toDist: to, offset: this.controls.target.clone().sub(anchor) };
  }
  /** Stop a glide part-way: whatever distance is left is then eased away by the follow. */
  private stopFly() { if (this.fly) { this.fly = null; this.syncOffset(); } }
  private anchor(): THREE.Vector3 | null {
    if (this.selected && this.following) return this.bodies.get(this.selected)!.group.position;
    return this.recentring ? ORIGIN : null;
  }
  private syncOffset() { const a = this.anchor(); if (a) this.followOffset.copy(this.controls.target).sub(a); }

  home() {
    this.recentring = true;
    this.selected = null;
    for (const b of this.bodies.values()) b.labelEl.classList.remove('selected');
    this.startFly(ORIGIN, this.camera.position.distanceTo(this.controls.target), 140 * Math.max(1, (this.host.clientHeight / this.host.clientWidth) * 0.95), 1.8);
  }

  update(date: Date, dt: number) {
    const t = date.getTime();
    const moving = this.transition < 1;
    if (isNaN(this.lastPosTime) || Math.abs(t - this.lastPosTime) > 400) {
      this.computeTargets(date);
      this.lastPosTime = t;
      this.updateSatellites(date);
    }
    if (moving) this.transition = Math.min(1, this.transition + dt / 1.4);
    const e = this.transition, ease = e < 0.5 ? 4 * e * e * e : 1 - Math.pow(-2 * e + 2, 3) / 2;
    for (const b of this.bodies.values()) {
      if (moving) b.group.position.lerpVectors(b.from, b.target, ease); else b.group.position.copy(b.target);
      if (b.mesh) b.mesh.rotation.y += b.spin * dt;
      if (b.ringMark?.visible) {
        const p = b.group.position, earth = this.bodies.get('earth')!.group.position;
        const a = Math.atan2(-(p.z - earth.z), p.x - earth.x);
        b.ringMark.position.set(Math.cos(a) * (RING_R - 7), 0, -Math.sin(a) * (RING_R - 7));
      }
    }
    const sun = this.bodies.get('sun')!, earth = this.bodies.get('earth')!;
    const sunScale = this.mode === 'geo' ? 0.6 : 1;
    sun.group.scale.setScalar(THREE.MathUtils.lerp(sun.group.scale.x, sunScale, Math.min(1, dt * 3)));
    this.labels.domElement.classList.toggle('far', this.camera.position.distanceTo(this.controls.target) > 45);
    this.sunLight.position.copy(sun.group.position);
    this.uniforms.sunPos.value.copy(sun.group.position);
    this.uniforms.saturnPos.value.copy(this.bodies.get('saturn')!.group.position);
    this.uniforms.time.value += dt;
    if (this.clouds) this.clouds.rotation.y += dt * 0.012;
    const sel = this.selected ? this.bodies.get(this.selected) : null;
    this.pulse.visible = !!sel;
    if (sel) {
      const k = (this.uniforms.time.value * 0.4) % 1;
      this.pulse.position.copy(sel.group.position);
      this.pulse.scale.setScalar(Math.max(sel.radius, 0.35) * (2.5 + k * 0.8));
      (this.pulse.material as THREE.SpriteMaterial).opacity = 0.13 * (1 - k);
    }
    this.tune(dt);
    if (++this.frame % 10 === 0) this.declutter();
    this.moonOrbit.position.copy(earth.group.position);
    this.belt.rotation.y = ((t / DAY) / 1680) * 2 * Math.PI;
    // precession: the stars drift against the tropical zodiac by about 1.4 degrees a century
    this.sky.rotation.y = THREE.MathUtils.degToRad(1.3969713 * ((t / DAY + 2440587.5 - 2451545) / 36525));
    this.updateAspectLines(dt);
    this.updateTransitLines();

    // paths: rebuild after a mode change, or when simulated time has moved far enough
    const drift = Math.abs(t - this.pathTime) / DAY;
    const limit = this.mode === 'geo' ? 2 : 3650;
    if (isNaN(this.pathTime) ? this.transition > 0.5 || !moving : drift > limit && performance.now() - this.pathBuiltAt > 250) this.buildPaths(date);
    for (const b of this.bodies.values()) if (b.path) (b.path.material as THREE.LineBasicMaterial).opacity = (BODIES[b.id].kind === 'minor' ? 0.2 : 0.4) * (isNaN(this.pathTime) || !this.pathsOn ? 0.0 : 1);

    this.updateCamera(dt);
  }

  private updateSatellites(date: Date) {
    const jm = jupiterMoons(date), v = new THREE.Vector3();
    const jup = this.bodies.get('jupiter')!.target, sat = this.bodies.get('saturn')!.target;
    jm.forEach((m, i) => { this.moons[i].position.copy(toScene(m, v).normalize().multiplyScalar(2.7 + i * 0.6)).add(jup); });
    const a = ((date.getTime() / DAY) / 15.945) * 2 * Math.PI;
    this.titan.position.set(Math.cos(a) * 4.4, 0, -Math.sin(a) * 4.4).add(sat);
  }

  /** Hide labels that would sit on top of a more important one, so glyphs never pile up. */
  private declutter() {
    const order: BodyId[] = ['sun', 'jupiter', 'saturn', 'earth', 'mars', 'venus', 'mercury', 'uranus', 'neptune', 'moon', 'pluto', 'chiron', 'ceres', 'vesta', 'juno', 'pallas', 'node', 'snode', 'lilith'];
    if (this.selected) { order.splice(order.indexOf(this.selected), 1); order.unshift(this.selected); }
    const w = this.host.clientWidth / 2, h = this.host.clientHeight / 2, placed: [number, number][] = [], v = new THREE.Vector3();
    for (const id of order) {
      const b = this.bodies.get(id)!;
      if (this.hidden.has(id)) continue;
      v.copy(b.group.position).project(this.camera);
      const x = v.x * w, y = v.y * h;
      const clash = v.z < 1 && placed.some(([px, py]) => Math.abs(px - x) < 24 && Math.abs(py - y) < 20);
      b.labelEl.classList.toggle('crowded', clash);
      if (!clash && v.z < 1) placed.push([x, y]);
    }
  }

  /** Step quality down if the device cannot hold a smooth frame rate. */
  private tune(dt: number) {
    this.frameAvg += (dt * 1000 - this.frameAvg) * 0.05;
    if (++this.frameCount < 150) return;
    this.frameCount = 0;
    if (this.frameAvg < 30 || this.lite) return;
    if (this.glowAuto && this.glowWanted) { this.glowWanted = false; return; }
    if (this.pixelRatio <= 1 && this.frameAvg > 45 && !this.slowTold) { this.slowTold = true; this.onSlow?.(); return; }
    if (this.pixelRatio > 1) { this.pixelRatio = Math.max(1, this.pixelRatio - 0.5); this.renderer.setPixelRatio(this.pixelRatio); this.resize(); }
  }

  private updateCamera(dt: number) {
    if (this.intro) {
      // timed by the wall clock, so the sweep takes the same few seconds however slow the device
      this.introStart ??= performance.now();
      this.intro.t = Math.min(1, (performance.now() - this.introStart) / 3400);
      const e = 1 - Math.pow(1 - this.intro.t, 3);
      this.camera.position.lerpVectors(this.intro.from, this.intro.to, e);
      this.controls.target.set(0, 0, 0);
      this.camera.lookAt(0, 0, 0);
      if (this.intro.t >= 1) this.intro = null;
      return;
    }
    const ease = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
    const anchor = this.anchor();
    let e = 1;
    if (this.fly) { this.fly.t = Math.min(1, this.fly.t + dt / this.fly.dur); e = ease(this.fly.t); }
    if (!this.dragging && anchor) {
      // the pivot sits on its anchor plus an offset that shrinks to nothing; camera and pivot move together, so the framing is kept
      if (this.fly) this.followOffset.copy(this.fly.offset).multiplyScalar(1 - e);
      else this.followOffset.multiplyScalar(Math.exp(-dt * 6));
      const want = anchor.clone().add(this.followOffset), delta = want.sub(this.controls.target);
      this.controls.target.add(delta);
      this.camera.position.add(delta);
      if (this.recentring && !this.fly && this.followOffset.length() < 0.02) this.recentring = false;
    }
    if (this.controls.target.length() > 170) this.controls.target.setLength(170); // panning cannot leave the system behind
    const off = this.selected ? !this.following : this.controls.target.length() > 2.5 && !this.recentring;
    if (off !== this.offCentre) { this.offCentre = off; this.onOffCentre(off); }
    const toward = this.camera.position.clone().sub(this.controls.target);
    if (this.fly) {
      this.camera.position.copy(this.controls.target).add(toward.setLength(THREE.MathUtils.lerp(this.fly.fromDist, this.fly.toDist, e)));
      if (this.fly.t >= 1) { this.fly = null; this.followOffset.set(0, 0, 0); if (this.recentring && !this.selected) this.recentring = false; }
    } else if (this.zoomTo !== null) {
      const d = toward.length(), next = d + (this.zoomTo - d) * (1 - Math.exp(-dt * 10));
      this.camera.position.copy(this.controls.target).add(toward.setLength(next));
      if (Math.abs(this.zoomTo - next) < this.zoomTo * 0.002) this.zoomTo = null;
    }
    // damping and auto-rotation are kept the same whatever the frame rate
    this.controls.dampingFactor = 1 - Math.pow(1 - 0.08, Math.max(dt, 1 / 240) * 60);
    if (!this.selected && !this.offCentre && !this.dragging && performance.now() - this.idleSince > 30000) { this.controls.autoRotate = true; this.spin = Math.min(0.12, this.spin + dt * 0.03); }
    this.controls.autoRotateSpeed = this.spin;
    this.controls.update(dt);
    const dx = this.shiftTo.x - this.shift.x, dy = this.shiftTo.y - this.shift.y;
    if (dx || dy) {
      const k = 1 - Math.exp(-dt * 7);
      this.shift.x = Math.abs(dx) < 1e-4 ? this.shiftTo.x : this.shift.x + dx * k;
      this.shift.y = Math.abs(dy) < 1e-4 ? this.shiftTo.y : this.shift.y + dy * k;
      this.applyShift();
    }
  }

  /** Keep the focused body clear of an open panel: shift the picture by a fraction of the viewport. */
  setViewShift(xFrac: number, yFrac: number) {
    this.shiftTo = { x: xFrac, y: yFrac };
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { this.shift = { ...this.shiftTo }; this.applyShift(); }
  }

  private applyShift() {
    const w = this.host.clientWidth, h = this.host.clientHeight;
    if (this.shift.x === 0 && this.shift.y === 0) this.camera.clearViewOffset();
    else this.camera.setViewOffset(w, h, w * this.shift.x, h * this.shift.y, w, h);
  }

  render() {
    // always through the composer when it exists, so colours blend the same with glow on or off
    if (this.sunRays) this.sunRays.material.rotation = this.uniforms.time.value * 0.012;
    if (this.composer && this.lens) {
      this.lens.enabled = this.lensWanted && this.glowWanted && !this.lite;
      if (this.lens.enabled) {
        const u = this.lens.uniforms, n = this.sunNdc.copy(this.bodies.get('sun')!.group.position).project(this.camera);
        u.time.value = this.uniforms.time.value % 97; u.aspect.value = this.camera.aspect;
        u.sunUv.value.set(n.x * 0.5 + 0.5, n.y * 0.5 + 0.5);
        const on = n.z < 1 && Math.abs(n.x) < 1.15 && Math.abs(n.y) < 1.15 ? 1 : 0;
        u.sunVis.value += (on - u.sunVis.value) * 0.08;
      }
    }
    if (this.composer) { this.bloom!.enabled = this.glowWanted && !this.lite; this.composer.render(); } else this.renderer.render(this.scene, this.camera);
    this.labels.render(this.scene, this.camera);
  }

  private resize() {
    const w = this.host.clientWidth, h = this.host.clientHeight;
    this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h); this.labels.setSize(w, h);
    if (this.composer) { this.composer.setPixelRatio(this.pixelRatio); this.composer.setSize(w, h); }
    this.applyShift();
  }
}
