// Bakes a model: many exposures under a wandering light, added up, so shadows and edges come out soft; then a pass for
// how open to the sky each point is, which darkens the hollows of the gold.
import { THREE, rnd, reseed } from './kit.js';
import { MODELS, RIM } from './models.js';

const cam = new THREE.PerspectiveCamera(14, 0.75, 400, 2400); cam.position.z = 160 / Math.tan(((14 / 2) * Math.PI) / 180);
function surroundings(r, rim) {
  const s = new THREE.Scene(), box = (c, i, p, d) => { const m = new THREE.Mesh(new THREE.BoxGeometry(...d), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i) })); m.position.set(...p); m.lookAt(0, 0, 0); s.add(m); };
  s.add(new THREE.Mesh(new THREE.SphereGeometry(40, 32, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color(rim).multiplyScalar(0.06).add(new THREE.Color(0x4a3a2c)), side: THREE.BackSide })));
  box(0xfff0d8, 17, [-14, 15, 15], [9, 9, 0.2]); box(0xffe2b8, 7, [16, 7, 13], [3.4, 13, 0.2]); box(0xffffff, 9, [0, 21, 3], [15, 4, 0.2]); box(0xffecd0, 2.6, [-19, 3, 9], [7, 26, 0.2]); box(0xffd9a8, 0.9, [19, 0, 8], [6, 24, 0.2]); box(0xffeedd, 1.1, [-3, 6, 22], [13, 9, 0.2]); box(rim, 7, [15, -11, -7], [10, 10, 0.2]); box(rim, 5, [-16, -9, -5], [8, 12, 0.2]); box(0xffd9a0, 1.6, [-3, -18, 13], [20, 7, 0.2]); box(0xfff6e8, 4, [-21, 1, 3], [1.4, 18, 0.2]);
  const p = new THREE.PMREMGenerator(r), t = p.fromScene(s, 0.012).texture; p.dispose(); return t;
}
window.bake = async (name, layer, W, H, N) => {
  const r = new THREE.WebGLRenderer({ alpha: true }); r.setClearColor(0, 0); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene(), env = surroundings(r, RIM[name]), model = MODELS[name]()[layer]; scene.add(model); reseed(5);
  const lamp = new THREE.DirectionalLight(0xffeed2, 2.4), back = new THREE.DirectionalLight(RIM[name], 1.6); lamp.castShadow = true; lamp.shadow.mapSize.set(1536, 1536); Object.assign(lamp.shadow.camera, { left: -190, right: 190, top: 190, bottom: -190, near: 10, far: 1200 }); lamp.shadow.bias = -0.0006; lamp.shadow.normalBias = 0.6; back.position.set(200, -160, -200); scene.add(lamp, lamp.target, back);
  const rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.FloatType, samples: 0 }), buf = new Float32Array(W * H * 4), sum = new Float32Array(W * H * 4), open = new Float32Array(W * H), white = new THREE.MeshLambertMaterial({ color: 0xffffff, side: THREE.DoubleSide }), clear = [];
  model.traverse((m) => { if (m.isMesh && m.material.transparent) clear.push(m); });
  for (let k = 0; k < N; k++) {
    cam.setViewOffset(W, H, rnd() - 0.5, rnd() - 0.5, W, H);
    scene.environment = env; scene.environmentIntensity = 0.92; scene.overrideMaterial = null; back.visible = true; clear.forEach((m) => { m.visible = true; }); lamp.intensity = 2.4; lamp.position.set(-240 + rnd() * 150, 300 + rnd() * 150, 420 + rnd() * 120);
    r.setRenderTarget(rt); r.clear(); r.render(scene, cam); r.readRenderTargetPixels(rt, 0, 0, W, H, buf); for (let i = 0; i < buf.length; i++) sum[i] += Math.min(buf[i], 14);
    scene.environment = null; scene.overrideMaterial = white; back.visible = false; clear.forEach((m) => { m.visible = false; }); lamp.intensity = Math.PI; const a = rnd() * 6.283, z = 0.25 + 0.75 * rnd(), q = Math.sqrt(1 - z * z); lamp.position.set(Math.cos(a) * q * 600, Math.sin(a) * q * 600 + 80, z * 600);
    r.clear(); r.render(scene, cam); r.readRenderTargetPixels(rt, 0, 0, W, H, buf); for (let i = 0; i < W * H; i++) open[i] += buf[i * 4 + 3] ? buf[i * 4] : 0.62;
  }
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), im = g.createImageData(W, H), film = (x) => { x *= 0.86; const y = (x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14); return y <= 0.0031308 ? 12.92 * y : 1.055 * Math.pow(Math.min(1, y), 1 / 2.4) - 0.055; };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = ((H - 1 - y) * W + x), o = (y * W + x) * 4, a = Math.min(1, sum[i * 4 + 3] / N); if (a < 0.004) continue; const s = Math.min(1, 0.2 + 1.24 * (open[i] / N)); for (let k = 0; k < 3; k++) im.data[o + k] = 255 * film(((sum[i * 4 + k] / N) / a) * s); im.data[o + 3] = 255 * a; }
  g.putImageData(im, 0, 0); r.dispose(); r.forceContextLoss(); return c.toDataURL('image/png');
};
window.layers = Object.fromEntries(Object.keys(MODELS).map((k) => [k, Object.keys(MODELS[k]())]));
window.ready = true;
