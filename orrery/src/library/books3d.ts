// The books of the shelf as real ones: boards, a rounded spine, a block of aged pages, cloth or leather and gold that
// catch a lamp. It draws beneath the page's own flat books (shelf.ts), which stay in place, unseen, to be clicked,
// dragged and read out; if 3D cannot be had, or a picture fails to come, they are simply shown instead.
// Lengths are in tape heights (1 = --H). In a book's own space the spine faces +z and the front cover +x.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

const P = 1400;                 // the shelf's CSS perspective, matched exactly
const T = 0.21, D = 0.6;        // thickness and depth, as shelf.ts stands them
const BOARD = 0.012, SQ = 0.013, JOINT = 0.016;
const BANDS = [0.135, 0.265, 0.74, 0.86];       // as in scripts/bindings-page.js
const CLOTH = new Set(['bullinger', 'isis1', 'isis2']);
/** how far a turned book is held back from facing squarely, so that its spine and its thickness show */
export const TURN = 13;

const loader = new THREE.TextureLoader();
const load = (url: string) => loader.loadAsync(url);

/** Give a shape its picture by where each point lies. */
function mapUv(g: THREE.BufferGeometry, uv: (x: number, y: number, z: number) => [number, number]) {
  const p = g.attributes.position, a = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) { const [u, v] = uv(p.getX(i), p.getY(i), p.getZ(i)); a[i * 2] = u; a[i * 2 + 1] = v; }
  g.setAttribute('uv', new THREE.BufferAttribute(a, 2));
  return g;
}

/** One board, its corners a little round and its edges eased. */
function board(h: number, side: 1 | -1) {
  const z0 = -D / 2, z1 = D / 2 - JOINT, r = 0.008, e = 0.0025, y = h / 2, s = new THREE.Shape();
  s.moveTo(z0 + r, -y); s.lineTo(z1, -y); s.lineTo(z1, y); s.lineTo(z0 + r, y); s.quadraticCurveTo(z0, y, z0, y - r); s.lineTo(z0, -y + r); s.quadraticCurveTo(z0, -y, z0 + r, -y);
  const g = new THREE.ExtrudeGeometry(s, { depth: BOARD - 2 * e, bevelEnabled: true, bevelThickness: e, bevelSize: e, bevelOffset: -e, bevelSegments: 2, curveSegments: 5 });
  // drawn in x,y and pushed out along z: turn it so that it lies in z,y and is thick in x
  g.applyMatrix4(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, 1, 0), new THREE.Vector3(-1, 0, 0)));
  g.translate(side > 0 ? T / 2 - e : -T / 2 + BOARD - e, 0, 0);
  return mapUv(g, (_x, py, z) => [(z1 - z) / (z1 - z0), py / h + 0.5]);
}

/** The spine: a shallow curve from joint to joint, swelling over the cords beneath the leather. */
function spine(h: number, bands: boolean) {
  // the curve in plan, walked in even steps so that the lettering is not stretched
  const fine = Array.from({ length: 401 }, (_, i) => { const a = Math.PI * (i / 400), c = Math.cos(a), n = 0.62; return [-Math.sign(c) * Math.abs(c) ** n * (T / 2 + 0.001), Math.max(0, Math.sin(a)) ** n]; });
  const far = [0]; for (let i = 1; i <= 400; i++) far.push(far[i - 1] + Math.hypot(fine[i][0] - fine[i - 1][0], (fine[i][1] - fine[i - 1][1]) * 0.04));
  const walk = (u: number) => { let i = 1; while (i < 400 && far[i] < u * far[400]) i++; const k = (u * far[400] - far[i - 1]) / (far[i] - far[i - 1]); return [fine[i - 1][0] + (fine[i][0] - fine[i - 1][0]) * k, fine[i - 1][1] + (fine[i][1] - fine[i - 1][1]) * k]; };
  const nu = 36, plan = Array.from({ length: nu + 1 }, (_, i) => walk(i / nu)), nv = bands ? 220 : 8, pos: number[] = [], uv: number[] = [], idx: number[] = [];
  for (let j = 0; j <= nv; j++) {
    const v = j / nv, cord = bands ? BANDS.reduce((s, b) => s + Math.exp(-(((v - b) / 0.0085) ** 4)), 0) * 0.0075 : 0;
    const cap = 0.006 * (Math.exp(-v * 90) + Math.exp(-(1 - v) * 90));
    for (let i = 0; i <= nu; i++) {
      const [x, out] = plan[i];
      pos.push(x, (0.5 - v) * h, D / 2 - JOINT - 0.004 + out * (0.04 + cord - cap)); uv.push(i / nu, 1 - v);
      if (i < nu && j < nv) { const k = j * (nu + 1) + i; idx.push(k, k + nu + 1, k + 1, k + 1, k + nu + 1, k + nu + 2); }
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}

/** The cut edges of the pages, a line for each few leaves. */
function pagesPicture() {
  const c = Object.assign(document.createElement('canvas'), { width: 256, height: 64 }), g = c.getContext('2d')!;
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  g.fillStyle = '#cdb78d'; g.fillRect(0, 0, 256, 64);
  for (let x = 0; x < 256; x++) { const k = rnd(); g.fillStyle = k < 0.5 ? `rgba(70,46,20,${(0.1 + k * 0.7).toFixed(2)})` : `rgba(255,240,206,${((k - 0.5) * 0.7).toFixed(2)})`; g.fillRect(x, 0, 1, 64); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
  return t;
}

interface Vol { g: THREE.Group; twin: THREE.Group; mats: THREE.MeshStandardMaterial[] }
export interface Pose { x: number; y: number; z: number; rx: number; ry: number; shade: number; shown: boolean }

export class Books3D {
  readonly canvas = document.createElement('canvas');
  private r: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private cam = new THREE.PerspectiveCamera();
  private vols: Vol[] = [];
  private lamp = new THREE.SpotLight('#ffe2b8', 1, 0, 0.62, 0.8, 0);
  private rim = new THREE.DirectionalLight('#9db4ff', 0.5);
  private floor: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshStandardMaterial>;
  private H = 400;
  /** pixels drawn for each of the page's, at most: 1 where 2 proved slow */
  sharp = 2;
  private mirror = new THREE.Matrix4();
  onlost: () => void = () => {};

  constructor(host: HTMLElement) {
    this.r = new THREE.WebGLRenderer({ canvas: this.canvas, alpha: true, antialias: true, powerPreference: 'low-power' });
    this.r.toneMapping = THREE.ACESFilmicToneMapping; this.r.toneMappingExposure = 1.1;
    this.r.shadowMap.enabled = true; this.r.shadowMap.type = THREE.PCFShadowMap;
    this.canvas.className = 'books3d'; this.canvas.setAttribute('aria-hidden', 'true');
    host.before(this.canvas);
    this.canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.onlost(); });
    const pm = new THREE.PMREMGenerator(this.r); this.scene.environment = pm.fromScene(new RoomEnvironment(), 0.03).texture; this.scene.environmentIntensity = 0.34; pm.dispose();
    this.lamp.castShadow = true; this.lamp.shadow.mapSize.set(1024, 1024); this.lamp.shadow.radius = 5; this.lamp.shadow.bias = -0.0006;
    this.scene.add(this.lamp, this.lamp.target, this.rim);
    // the shelf's top: dark and polished, solid enough to dull what it reflects, and gone before its edges
    const c = Object.assign(document.createElement('canvas'), { width: 128, height: 128 }), g = c.getContext('2d')!, gr = g.createRadialGradient(64, 64, 8, 64, 64, 64);
    gr.addColorStop(0, '#fff'); gr.addColorStop(0.55, '#aaa'); gr.addColorStop(1, '#000'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    this.floor = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshStandardMaterial({ color: '#060505', roughness: 0.7, envMapIntensity: 0.15, transparent: true, opacity: 0.55, alphaMap: new THREE.CanvasTexture(c), depthWrite: false }));
    this.floor.receiveShadow = true; this.floor.renderOrder = 1; this.scene.add(this.floor);
  }

  /** Bind the books; resolves once every picture has come and the first of them could be drawn. */
  async bind(ids: string[], heights: number[], base = 'library/bindings/') {
    const pages = pagesPicture(), aniso = Math.min(8, this.r.capabilities.getMaxAnisotropy());
    const skin = async (id: string, part: string) => {
      const [map, d] = await Promise.all([load(`${base}${id}-${part}.webp`), load(`${base}${id}-${part}-d.webp`)]);
      map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = aniso;
      // the left half of the grey picture is the relief, the right half the gold
      const half = (o: number) => { const t = d.clone(); t.repeat.set(0.498, 1); t.offset.set(o + 0.001, 0); t.anisotropy = aniso; return t; };
      const cloth = CLOTH.has(id);
      const m = new THREE.MeshStandardMaterial({ map, bumpMap: half(0), bumpScale: cloth ? 1.1 : 1.6, metalnessMap: half(0.5), metalness: 1, roughness: cloth ? 0.88 : 0.58 });
      // where there is gold it is smooth as well as metal
      m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.3, metalnessFactor);'); };
      return m;
    };
    this.vols = await Promise.all(ids.map(async (id, i) => {
      const h = heights[i], [cv, sp, plain] = await Promise.all([skin(id, 'cover'), skin(id, 'spine'), load(`${base}${id}-back.webp`)]);
      plain.colorSpace = THREE.SRGBColorSpace; plain.anisotropy = aniso;
      // the back is the same cloth or leather, untooled
      const bk = new THREE.MeshStandardMaterial({ map: plain, roughness: 0.8 });
      const leaf = new THREE.MeshStandardMaterial({ map: pages, roughness: 0.95 });
      const block = new THREE.BoxGeometry(T - 2 * BOARD, h - 2 * SQ, D - SQ - 0.03); block.translate(0, 0, (SQ - 0.03) / 2);
      mapUv(block, (x, y) => [x / T + 0.5, y]);
      const back = board(h, -1);
      const parts: [THREE.BufferGeometry, THREE.MeshStandardMaterial][] = [[board(h, 1), cv], [back, bk], [spine(h, !CLOTH.has(id)), sp], [block, leaf]];
      // what the shelf reflects: the foot of the book only, dim, and gone within a hand's height
      const dull = (mat: THREE.MeshStandardMaterial, tall: number) => {
        const q = mat.clone(); q.metalness = 0; q.metalnessMap = null; q.bumpMap = null; q.roughness = 1; q.onBeforeCompile = (s) => {
          s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vUp;').replace('#include <begin_vertex>', `#include <begin_vertex>\nvUp = position.y + ${(tall / 2).toFixed(4)};`);
          s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vUp;').replace('#include <opaque_fragment>', 'float fall = 1.0 - smoothstep(0.0, 0.055, vUp); if (fall <= 0.004) discard; outgoingLight *= 0.7 * fall;\n#include <opaque_fragment>');
        }; q.customProgramCacheKey = () => `dull${tall}`; return q;
      };
      const g = new THREE.Group(), twin = new THREE.Group();
      for (const [geo, mat] of parts) { const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; m.position.y = (1 - h) / -2; m.renderOrder = 2; g.add(m); const q = new THREE.Mesh(geo, dull(mat, h)); q.position.copy(m.position); q.renderOrder = 0; twin.add(q); }
      g.matrixAutoUpdate = twin.matrixAutoUpdate = false; this.scene.add(g, twin);
      return { g, twin, mats: [cv, sp, bk, leaf] };
    }));
    await this.r.compileAsync(this.scene, this.cam);
  }

  /** Fit the window: cy is where the middle of the shelf is, down the page. */
  size(W: number, h: number, cy: number, H: number) {
    this.H = H; this.r.setPixelRatio(Math.min(this.sharp, devicePixelRatio)); this.r.setSize(W, h, false);
    const n = 50, k = n / P;
    this.cam.projectionMatrix.makePerspective((-W / 2) * k, (W / 2) * k, cy * k, -(h - cy) * k, n, 9000); this.cam.projectionMatrixInverse.copy(this.cam.projectionMatrix).invert();
    this.cam.position.set(0, 0, P); this.cam.updateMatrixWorld();
    // the shelf's own rule sets a book lower the farther off it is, so they stand on one gently sloping plane
    const tilt = Math.atan((0.21 * H) / P), y0 = -H * 0.5 - H * 0.034;
    this.floor.position.set(0, y0 - 0.21 * H * 0.6, -H * 0.6 * 1.4); this.floor.position.y = y0 + this.floor.position.z * Math.tan(tilt); this.floor.rotation.x = -Math.PI / 2 - tilt; this.floor.scale.set(H * 4.6, H * 3.2, 1);
    const nrm = new THREE.Vector3(0, Math.cos(tilt), -Math.sin(tilt)), d = -(y0 * nrm.y);
    const { x, y, z } = nrm;
    this.mirror.set(1 - 2 * x * x, -2 * x * y, -2 * x * z, -2 * x * d, -2 * x * y, 1 - 2 * y * y, -2 * y * z, -2 * y * d, -2 * x * z, -2 * y * z, 1 - 2 * z * z, -2 * z * d, 0, 0, 0, 1);
    this.lamp.position.set(-H * 0.75, H * 2.1, H * 2.3); this.lamp.target.position.set(H * 0.15, -H * 0.1, -H * 0.2); this.lamp.angle = 0.62; this.lamp.intensity = 3.4;
    this.lamp.shadow.camera.near = H * 0.8; this.lamp.shadow.camera.far = H * 7; this.lamp.shadow.camera.updateProjectionMatrix(); this.lamp.shadow.normalBias = H * 0.004;
    this.rim.position.set(H * 2, H, -H);
  }

  private m = new THREE.Matrix4(); private e = new THREE.Euler();
  draw(poses: Pose[]) {
    const H = this.H, rad = Math.PI / 180;
    poses.forEach((p, i) => {
      const v = this.vols[i]; if (!v) return;
      v.g.visible = v.twin.visible = p.shown; if (!p.shown) return;
      // CSS measures y downward, so turns about x run the other way
      v.g.matrix.makeRotationFromEuler(this.e.set(-p.rx * rad, p.ry * rad, 0, 'XYZ')).scale(new THREE.Vector3(H, H, H)).setPosition(p.x, -p.y, p.z);
      v.twin.matrix.multiplyMatrices(this.mirror, this.m.copy(v.g.matrix));
      const k = 1 - p.shade; for (const [j, m] of v.mats.entries()) m.color.setScalar(j === 3 ? 0.8 * k : k);
    });
    this.r.render(this.scene, this.cam);
  }
  /** One book on its own, as a picture on a clear ground, for the contents page and Home (scripts/build-bindings.mjs). */
  portrait(i: number, ry = -66, w = 660, h = 880) {
    this.size(w, h, h / 2, h * 0.88); this.floor.visible = false;
    this.vols.forEach((v, k) => { v.g.visible = k === i; });
    const pose = { x: 0, y: 0, z: 0, rx: 0, ry, shade: 0, shown: false };
    this.vols.forEach((v) => { for (const m of v.twin.children) m.visible = false; });
    this.draw(this.vols.map((_, k) => ({ ...pose, shown: k === i })));
    return this.canvas.toDataURL('image/webp', 0.86);
  }
  dispose() { this.r.dispose(); this.canvas.remove(); this.vols = []; }
}
