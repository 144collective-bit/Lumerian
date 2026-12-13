// The globe behind the Examine page: one body, lit and slowly turning, large enough to fill the screen, over the
// Milky Way. A second, small renderer paints the still portraits used for the bodies either side.
import * as THREE from 'three';
import { TEXTURE, val, byId } from '../data';

/** Colour of the thin glow at the limb, for bodies with an atmosphere worth showing. */
const AIR: Record<string, [number, number]> = {
  earth: [0x6fb2ff, 1], venus: [0xf3d9a0, 0.9], mars: [0xe9a27a, 0.45], titan: [0xe8b06a, 1], jupiter: [0xe8d6b8, 0.35],
  saturn: [0xecdcb0, 0.35], uranus: [0xa8e6ef, 0.7], neptune: [0x6d8dff, 0.8], pluto: [0xb9c6e0, 0.25], triton: [0xc6d4ec, 0.2],
};
const LIGHT = new THREE.Vector3(-1.3, 0.45, 0.9).normalize();

const loader = new THREE.TextureLoader();
const cache = new Map<string, Promise<THREE.Texture>>();
const base = () => new URL('textures/', document.baseURI);
export function texture(file: string): Promise<THREE.Texture> {
  let p = cache.get(file);
  if (!p) {
    p = new Promise((ok, no) => loader.load(new URL(file, base()).href, (t) => { t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; ok(t); }, undefined, no));
    cache.set(file, p);
  }
  return p;
}

function halo(): THREE.Texture {
  const s = 256, cv = document.createElement('canvas'); cv.width = cv.height = s;
  const g = cv.getContext('2d')!, gr = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  gr.addColorStop(0, 'rgba(255,240,210,.9)'); gr.addColorStop(0.22, 'rgba(255,214,150,.35)'); gr.addColorStop(0.5, 'rgba(255,190,120,.08)'); gr.addColorStop(1, 'rgba(255,190,120,0)');
  g.fillStyle = gr; g.fillRect(0, 0, s, s);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}

/** A soft ring of light just outside the limb; the inner part is hidden behind the sphere. */
function rim(): THREE.Texture {
  const s = 512, cv = document.createElement('canvas'); cv.width = cv.height = s;
  const g = cv.getContext('2d')!, r = s / 2, gr = g.createRadialGradient(r, r, 0, r, r, r);
  // the sprite is 1.3 radii across: the limb is at 1 / 1.3 of its half-width
  const limb = 1 / 1.3;
  gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(limb - 0.02, 'rgba(255,255,255,.0)'); gr.addColorStop(limb, 'rgba(255,255,255,.55)');
  gr.addColorStop(limb + 0.05, 'rgba(255,255,255,.14)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, s, s);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}
let rimTex: THREE.Texture | undefined;

/** The Sun's limb is darker and redder than its centre. */
function limbMaterial() {
  return new THREE.ShaderMaterial({
    vertexShader: 'varying vec3 n; varying vec3 v; void main(){ n = normalize(normalMatrix * normal); vec4 p = modelViewMatrix * vec4(position,1.); v = normalize(-p.xyz); gl_Position = projectionMatrix * p; }',
    fragmentShader: 'varying vec3 n; varying vec3 v; void main(){ float mu = clamp(dot(n, v), 0., 1.); gl_FragColor = vec4(vec3(.35,.08,0.), (1. - pow(mu, .55)) * .9); }',
    transparent: true, depthWrite: false,
  });
}

function airMaterial(color: number, strength: number) {
  return new THREE.ShaderMaterial({
    uniforms: { c: { value: new THREE.Color(color) }, k: { value: strength }, l: { value: LIGHT } },
    vertexShader: 'varying vec3 n; varying vec3 v; void main(){ n = normalize(normalMatrix * normal); vec4 p = modelViewMatrix * vec4(position,1.); v = normalize(-p.xyz); gl_Position = projectionMatrix * p; }',
    fragmentShader: 'uniform vec3 c; uniform float k; uniform vec3 l; varying vec3 n; varying vec3 v; void main(){ float f = pow(1. - abs(dot(n, v)), 3.2); float lit = smoothstep(-.35, .6, dot(n, l)); gl_FragColor = vec4(c, f * k * (.25 + .75 * lit)); }',
    transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.FrontSide,
  });
}

/** One body built as a group: the sphere, and its clouds, rings, glow or halo. */
async function build(id: string): Promise<{ group: THREE.Group; spin: THREE.Object3D; clouds?: THREE.Object3D }> {
  const b = byId.get(id);
  const map = await texture(TEXTURE[id]);
  const group = new THREE.Group(), tilt = new THREE.Group(), spin = new THREE.Group();
  group.add(tilt); tilt.add(spin);
  tilt.rotation.z = -THREE.MathUtils.degToRad(Math.min(val(b, 'obl') ?? 0, 180));
  const geo = new THREE.SphereGeometry(1, 128, 64);
  const mat = id === 'sun' ? new THREE.MeshBasicMaterial({ map, color: 0xffe2b8, toneMapped: false }) : new THREE.MeshStandardMaterial({ map, roughness: 1, metalness: 0 });
  spin.add(new THREE.Mesh(geo, mat));
  if (id === 'sun') group.add(new THREE.Mesh(new THREE.SphereGeometry(1.002, 96, 48), limbMaterial()));
  // seen a little from above the equator, so poles and rings are not edge-on
  tilt.rotation.x = id === 'saturn' ? 0.42 : 0.18;
  let clouds: THREE.Object3D | undefined;
  if (id === 'earth') {
    const cm = await texture('earth_clouds.jpg');
    clouds = new THREE.Mesh(new THREE.SphereGeometry(1.008, 96, 48), new THREE.MeshStandardMaterial({ color: 0xffffff, alphaMap: cm, transparent: true, depthWrite: false, roughness: 1 }));
    tilt.add(clouds);
  }
  if (id === 'saturn') {
    const inner = 74500 / 58232, outer = 140220 / 58232;
    const rg = new THREE.RingGeometry(inner, outer, 256, 1);
    const uv = rg.attributes.uv as THREE.BufferAttribute, pos = rg.attributes.position as THREE.BufferAttribute;
    for (let k = 0; k < pos.count; k++) uv.setXY(k, (Math.hypot(pos.getX(k), pos.getY(k)) - inner) / (outer - inner), 0.5);
    const ring = new THREE.Mesh(rg, new THREE.MeshBasicMaterial({ map: await texture('saturn_ring.png'), color: 0xcfc6b4, transparent: true, side: THREE.DoubleSide, depthWrite: false }));
    ring.rotation.x = -Math.PI / 2; tilt.add(ring);
  }
  if (AIR[id]) {
    const [c, k] = AIR[id];
    group.add(new THREE.Mesh(new THREE.SphereGeometry(1.004, 96, 48), airMaterial(c, k)));
    rimTex ??= rim();
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: rimTex, color: c, opacity: Math.min(1, k * 0.9), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    glow.scale.setScalar(2.6); glow.position.z = -0.4; group.add(glow);
  }
  if (id === 'sun') {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: halo(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
    s.scale.setScalar(5); s.material.toneMapped = false; s.position.z = -0.5; group.add(s);
  }
  return { group, spin, clouds };
}

function lights(scene: THREE.Scene) {
  const sun = new THREE.DirectionalLight(0xfff6ea, 3.1); sun.position.copy(LIGHT);
  scene.add(sun, new THREE.AmbientLight(0x8090b0, 0.12));
}

/** How big and where: the globe sits low and large, so its upper limb rises behind the title. */
export function framing(w: number, h: number) {
  if (w < 580 || h < 620) return { d: Math.min(w * 1.18, h * 0.66), cy: h * 0.64 };
  if (w < 1031) return { d: Math.min(w * 0.9, h * 0.74), cy: h * 0.6 };
  return { d: Math.min(h * 0.92, w * 0.62), cy: h * 0.57 };
}

export class Globe {
  readonly renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  private body?: { id: string; group: THREE.Group; spin: THREE.Object3D; clouds?: THREE.Object3D };
  private stars: THREE.Mesh;
  private grow = 1; private yaw = 0; private pitch = 0; private vYaw = 0;
  private last = performance.now(); private still: boolean;
  private want = '';

  constructor(private canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping; this.renderer.toneMappingExposure = 1.05;
    lights(this.scene);
    this.stars = new THREE.Mesh(new THREE.SphereGeometry(40, 48, 24), new THREE.MeshBasicMaterial({ side: THREE.BackSide, depthWrite: false, color: 0x5a5a5a }));
    this.scene.add(this.stars);
    void texture('milkyway.jpg').then((t) => { (this.stars.material as THREE.MeshBasicMaterial).map = t; (this.stars.material as THREE.MeshBasicMaterial).needsUpdate = true; });
    this.still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.drag();
    new ResizeObserver(() => this.resize()).observe(canvas);
    this.resize();
    const tick = () => { requestAnimationFrame(tick); if (!document.hidden && this.canvas.offsetWidth) this.frame(); else this.last = performance.now(); };
    requestAnimationFrame(tick);
  }

  /** Start fetching a body's surface on intent (hover or focus), before it is chosen. */
  prefetch(id: string) { return texture(TEXTURE[id]).catch(() => undefined); }

  /** Swap to another body: fade out, change, fade back in while it grows the last few percent. */
  async show(id: string): Promise<void> {
    this.want = id;
    const built = await build(id);
    if (this.want !== id) return;
    const swap = () => {
      if (this.body) this.scene.remove(this.body.group);
      this.body = { id, ...built }; this.scene.add(built.group);
      this.grow = this.still ? 1 : 0.94; this.yaw = 0; this.vYaw = 0; this.pitch = 0;
      this.place(); this.canvas.classList.remove('ex-out');
    };
    if (!this.body || this.still) { swap(); return; }
    this.canvas.classList.add('ex-out');
    await new Promise((r) => setTimeout(r, 220));
    if (this.want === id) swap();
  }

  private resize() {
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight;
    if (!w || !h) return;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
    this.place();
  }

  /** Set the camera's distance so the globe is `d` pixels across, then lower it to its centre line. */
  private place() {
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight;
    if (!w || !h || !this.body) return;
    const f = framing(w, h), cy = f.cy, d = this.body.id === 'saturn' ? f.d * 0.52 : f.d, t = Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2));
    const dist = h / (d * t);
    this.camera.position.set(0, 0, dist); this.camera.lookAt(0, 0, 0);
    this.body.group.position.y = -((cy - h / 2) / h) * 2 * dist * t;
  }

  private drag() {
    let x0 = 0, y0 = 0, down = false, lastX = 0, lastT = 0;
    this.canvas.addEventListener('pointerdown', (e) => { down = true; x0 = lastX = e.clientX; y0 = e.clientY; lastT = performance.now(); this.canvas.setPointerCapture(e.pointerId); });
    this.canvas.addEventListener('pointermove', (e) => {
      if (!down) return;
      const k = 3 / Math.max(this.canvas.clientWidth, 1);
      this.yaw += (e.clientX - x0) * k * 1.6; this.pitch = THREE.MathUtils.clamp(this.pitch + (e.clientY - y0) * k, -0.6, 0.6);
      const now = performance.now(); this.vYaw = ((e.clientX - lastX) * k * 1.6) / Math.max((now - lastT) / 1000, 0.008);
      x0 = lastX = e.clientX; y0 = e.clientY; lastT = now;
    });
    const up = () => { down = false; };
    this.canvas.addEventListener('pointerup', up); this.canvas.addEventListener('pointercancel', up);
  }

  private frame() {
    const now = performance.now(), dt = Math.min((now - this.last) / 1000, 0.1); this.last = now;
    if (this.body) {
      if (!this.still) {
        this.body.spin.rotation.y += dt * (this.body.id === 'sun' ? 0.05 : 0.09);
        if (this.body.clouds) this.body.clouds.rotation.y += dt * 0.105;
        this.grow += (1 - this.grow) * Math.min(1, dt * 2.2);
      }
      this.yaw += this.vYaw * dt; this.vYaw *= Math.exp(-dt * 2.5);
      this.body.group.rotation.set(this.pitch, this.yaw, 0);
      this.body.group.scale.setScalar(this.grow);
      this.stars.rotation.y = -this.yaw * 0.08 + now * 0.000004;
    }
    this.renderer.render(this.scene, this.camera);
  }
}

/** Still portraits of the bodies for the side slots, painted once each by a small renderer of their own. */
export class Portraits {
  private renderer?: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  private done = new Map<string, Promise<string>>();
  constructor(private px = 320) { lights(this.scene); }

  get(id: string): Promise<string> {
    let p = this.done.get(id);
    if (!p) { p = this.paint(id); this.done.set(id, p); }
    return p;
  }

  private async paint(id: string): Promise<string> {
    const { group, spin } = await build(id);
    if (!this.renderer) {
      const cv = document.createElement('canvas');
      this.renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, preserveDrawingBuffer: true });
      this.renderer.setSize(this.px, this.px, false); this.renderer.outputColorSpace = THREE.SRGBColorSpace;
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping; this.renderer.toneMappingExposure = 1.05;
    }
    const ring = id === 'saturn';
    // the frame is a little wider than the sphere, so the limb glow and Saturn's rings are not cut
    const half = ring ? 2.5 : id === 'sun' ? 1.45 : 1.1, t = Math.tan(THREE.MathUtils.degToRad(15));
    this.camera.position.set(0, 0, half / t + 1); this.camera.lookAt(0, 0, 0);
    if (ring) group.rotation.x = 0.42;
    spin.rotation.y = 0.6;
    this.scene.add(group);
    this.renderer.render(this.scene, this.camera);
    const url = this.renderer.domElement.toDataURL('image/png');
    this.scene.remove(group);
    return url;
  }
}
