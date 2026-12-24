// What every door picture is made with: gold, enamel, stones and wood, and the shapes they share.
// One unit is one unit of the drawing's 240 × 320 box, with 0,0 at its centre and y upwards.
import * as THREE from 'three';
export { THREE };
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const TAU = Math.PI * 2, rad = (d) => (d * Math.PI) / 180;
let seed = 7; export const reseed = (n) => { seed = n; };
export const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
/** A texture painted on a canvas: heights for engraving, or colours. */
export function paint(w, h, draw, { repeat = [1, 1], colour = false } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.fillStyle = '#808080'; g.fillRect(0, 0, w, h); g.lineCap = 'round'; draw(g, w, h);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); t.anisotropy = 8; if (colour) t.colorSpace = THREE.SRGBColorSpace; return t;
}
const grain = paint(512, 512, (g, w, h) => { for (let i = 0; i < 9000; i++) { const v = 110 + rnd() * 40 | 0; g.fillStyle = `rgba(${v},${v},${v},.5)`; g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 3, 1 + rnd() * 3); } });
const M = (o) => new THREE.MeshPhysicalMaterial(o);
export const mat = {
  gold: (o = {}) => M({ color: 0xf0ae3c, metalness: 1, roughness: 0.24, bumpMap: grain, bumpScale: 0.25, ...o }),
  pale: (o = {}) => M({ color: 0xffdf9a, metalness: 1, roughness: 0.2, ...o }),
  rose: (o = {}) => M({ color: 0xd98a52, metalness: 1, roughness: 0.28, ...o }),
  steel: (o = {}) => M({ color: 0xcfdcf6, metalness: 1, roughness: 0.17, ...o }),
  enamel: (c, o = {}) => M({ color: c, metalness: 0.25, roughness: 0.34, clearcoat: 1, clearcoatRoughness: 0.08, side: THREE.DoubleSide, ...o }),
  gem: (c, o = {}) => M({ color: c, metalness: 0.72, roughness: 0.05, clearcoat: 1, clearcoatRoughness: 0, flatShading: true, emissive: c, emissiveIntensity: 0.22, ...o }),
  pearl: (o = {}) => M({ color: 0xf6efe6, metalness: 0.1, roughness: 0.2, clearcoat: 1, sheen: 1, sheenColor: new THREE.Color(0xd8c8ff), iridescence: 0.7, iridescenceIOR: 1.5, ...o }),
};
export const mesh = (geo, m, p = [0, 0, 0], r = [0, 0, 0], s = 1) => { const x = new THREE.Mesh(geo, m); x.position.set(...p); x.rotation.set(...r); if (Array.isArray(s)) x.scale.set(...s); else x.scale.setScalar(s); x.castShadow = x.receiveShadow = !m.transparent; return x; };
export const group = (kids, p = [0, 0, 0], r = [0, 0, 0], s = 1) => { const g = new THREE.Group(); g.add(...kids.flat(9).filter(Boolean)); g.position.set(...p); g.rotation.set(...r); if (Array.isArray(s)) g.scale.set(...s); else g.scale.setScalar(s); return g; };
export const many = (n, fn) => Array.from({ length: n }, (_, i) => fn(i));
export const ball = (m, x, y, z, r) => mesh(new THREE.SphereGeometry(r, 28, 20), m, [x, y, z]);
export const ring = (m, R, r, p = [0, 0, 0], rot = [0, 0, 0]) => mesh(new THREE.TorusGeometry(R, r, 16, 180), m, p, rot);
/** A tube along points; `w` gives its thickness along the way. */
export function tube(pts, w, m, { seg = 120, round = 14, flat = 1, bend } = {}) {
  const curve = Array.isArray(pts) ? new THREE.CatmullRomCurve3(pts) : pts, geo = new THREE.TubeGeometry(curve, seg, 1, round, false), P = geo.attributes.position, fr = curve.getSpacedPoints(seg);
  for (let i = 0; i <= seg; i++) for (let j = 0; j <= round; j++) { const k = i * (round + 1) + j, c = fr[i], t = i / seg, a = (j / round) * TAU, q = typeof w === 'function' ? w(t, a) : w; P.setXYZ(k, c.x + (P.getX(k) - c.x) * q, c.y + (P.getY(k) - c.y) * q, c.z + (P.getZ(k) - c.z) * q * flat); if (bend) bend(P, k, t, a); }
  geo.computeVertexNormals();
  return mesh(geo, m);
}
/** A cut stone in a claw setting, facing the viewer. */
export function stone(colour, x, y, z, r, { sides = 8, sx = 1, sy = 1, rot = 0, set = true, tilt = 0 } = {}) {
  const top = new THREE.CylinderGeometry(r * 0.56, r, r * 0.46, sides, 1), low = new THREE.CylinderGeometry(r, r * 0.86, r * 0.16, sides, 1); const m = mat.gem(colour);
  return group([mesh(top, m, [0, 0, r * 0.3], [Math.PI / 2, 0, 0]), mesh(low, m, [0, 0, 0], [Math.PI / 2, 0, 0]), set && ring(mat.pale(), r * 1.06, r * 0.17), set && many(4, (i) => ball(mat.pale(), Math.cos(i * TAU / 4 + 0.78) * r * 1.02, Math.sin(i * TAU / 4 + 0.78) * r * 1.02, r * 0.26, r * 0.15))], [x, y, z], [0, tilt, rot], [sx, sy, 1]);
}
// ---------- leaves: an enamelled blade, edged and veined in gold ----------
const LW = (u) => 0.27 * Math.pow(Math.sin(Math.PI * Math.pow(u, 0.78)), 0.9);
const LZ = (u, v) => 0.12 * Math.sin(u * 2.6) - 0.16 * Math.abs(v) * LW(u) / 0.27 * -1 + 0.03 * Math.sin(u * 17) * v * v;
const leafGeo = (() => { const g = new THREE.PlaneGeometry(1, 2, 36, 14), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const u = P.getX(i) + 0.5, v = P.getY(i); P.setXYZ(i, u, v * LW(u), LZ(u, v)); } g.computeVertexNormals(); return g; })();
const strand = (pts, r, seg = 40) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), seg, r, 7, false);
const leafGold = [strand([...many(15, (i) => { const u = i / 14; return V(u, LW(u), LZ(u, 1)); }), ...many(14, (i) => { const u = (13 - i) / 14; return V(u, -LW(u), LZ(u, -1)); })], 0.02, 110), strand(many(9, (i) => V(-0.06 + i / 8.4, 0, LZ(Math.max(0, i / 8.4), 0) + 0.012)), 0.021), ...many(4, (i) => [1, -1].map((s) => strand(many(4, (k) => { const u = 0.2 + i * 0.165 + k * 0.045, v = s * k * 0.28; return V(u, v * LW(u), LZ(u, v) + 0.008); }), 0.0085, 8))).flat()];
export function leaf(m, x, y, z, deg, len, { roll = rnd() * 0.9 - 0.45, pitch = rnd() * 0.5 - 0.1, edge = mat.pale(), veins = true } = {}) {
  const inner = group([mesh(leafGeo, m), (veins ? leafGold : leafGold.slice(0, 1)).map((g) => mesh(g, edge))], [0, 0, 0], [roll, -pitch, 0]); return group([inner], [x, y, z], [0, 0, rad(deg)], len);
}
/** Leaves set along a curve, on alternate sides, pointing on their way. */
export function sprig(pts, mats, { n = 8, len = 22, from = 0.1, spread = 48, stem = 1.1, m = mat.gold(), end = true } = {}) {
  const c = new THREE.CatmullRomCurve3(pts), out = [tube(c, (t) => stem * (1.25 - t * 0.75), m, { seg: 80, round: 10 })];
  for (let i = 0; i < n; i++) { const t = from + (1 - from) * (i / Math.max(1, n - 1)), p = c.getPoint(t), d = c.getTangent(t), a = (Math.atan2(d.y, d.x) * 180) / Math.PI, last = end && i === n - 1; out.push(leaf(mats[i % mats.length], p.x, p.y, p.z + 1 + (i % 3), a + (last ? 0 : (i % 2 ? 1 : -1) * spread), len * (1 - t * 0.22) * (0.9 + rnd() * 0.2))); }
  return group(out);
}
/** A rose: petals wound about a bud. */
export function rose(m, x, y, z, r, { edge = mat.pale({ roughness: 0.3 }), rx = -0.25, ry = 0, rows = [[3, 0.3, 0.2], [4, 0.5, 0.5], [5, 0.74, 0.86], [6, 1, 1.18]] } = {}) {
  const petal = (open) => { const N = 14, g = new THREE.PlaneGeometry(1, 1, N, N), P = g.attributes.position, f = (a, b) => { const w = Math.sin(Math.PI * (0.16 + b * 0.62)) * 0.66, cup = 0.62 * (1 - open * 0.62), x = a * w, y = b * (1 - 0.1 * a * a * 4); return V(x * 1.15, y * (0.35 + open * 0.62), y * (0.92 - open * 0.62) - x * x * cup * -1.1 - Math.pow(b, 5) * 0.2 * open); }; for (let i = 0; i < P.count; i++) { const q = f(P.getX(i) * 2 * 0.98, P.getY(i) + 0.5); P.setXYZ(i, q.x, q.y, q.z); } g.computeVertexNormals(); const rim = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(many(15, (i) => f(-0.98 + (1.96 * i) / 14, 1))), 40, 0.017, 6, false); return [g, rim]; };
  const parts = [ball(m, 0, 0, r * 0.32, r * 0.17)];
  rows.forEach(([n, size, open], k) => { const [g, rim] = petal(Math.min(1, open)); many(n, (i) => { const a = (i / n) * TAU + k * 0.7, q = group([mesh(g, m), mesh(rim, edge)], [Math.cos(a) * r * 0.06 * k, Math.sin(a) * r * 0.06 * k, r * (0.1 - k * 0.07)], [0, 0, a - Math.PI / 2], r * size); parts.push(q); }); });
  return group(parts, [x, y, z], [rx, ry, 0]);
}
/** Turned on a lathe, from [radius, height] pairs; `lobes` flutes it. */
export function lathe(pairs, m, { lobes = 0, depth = 0, where = () => 1, seg = 240, smooth = 160 } = {}) {
  if (pairs[0][1] > pairs[pairs.length - 1][1]) pairs = [...pairs].reverse();   // always upwards, so its outside faces out
  const c = new THREE.CatmullRomCurve3(pairs.map(([r, y]) => V(r, y, 0)), false, 'centripetal'), g = new THREE.LatheGeometry(c.getPoints(smooth).map((p) => new THREE.Vector2(Math.max(0.01, p.x), p.y)), seg);
  if (lobes) { const P = g.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i), y = P.getY(i), k = 1 + depth * where(y) * (Math.abs(Math.cos((Math.atan2(z, x) * lobes) / 2)) - 0.5); P.setX(i, x * k); P.setZ(i, z * k); } g.computeVertexNormals(); }
  return mesh(g, m);
}
export const extrude = (path, depth, m, bevel = 1) => { const g = new THREE.ExtrudeGeometry(path, { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 5, curveSegments: 30 }); return mesh(g, m); };
export function starShape(n, R, r, off = Math.PI / 2) { const s = new THREE.Shape(); for (let i = 0; i <= n * 2; i++) { const a = off + (i * Math.PI) / n, q = i % 2 ? r : R; i ? s.lineTo(Math.cos(a) * q, Math.sin(a) * q) : s.moveTo(Math.cos(a) * q, Math.sin(a) * q); } return s; }
export function crescent(R) { const s = new THREE.Shape(); s.absarc(0, 0, R, rad(48), rad(312), false); s.absarc(R * 0.46, 0, R * 0.78, rad(288), rad(72), true); return s; }
/** A star cut like a stone: ridges from the middle to every tip, valleys between, etched along each face. */
export function cutStar(n, R, r, h, m, off = 0, low = 0) {
  const pos = [], uv = []; for (let i = 0; i < n; i++) { const a = (i / n) * TAU + off + Math.PI / 2; for (const s of [1, -1]) { const b = a + (s * Math.PI) / n, tip = [Math.cos(a) * R, Math.sin(a) * R, low], val = [Math.cos(b) * r, Math.sin(b) * r, low], top = [0, 0, h]; pos.push(...(s > 0 ? [...top, ...tip, ...val] : [...top, ...val, ...tip])); uv.push(...(s > 0 ? [0, 0, 1, 0, 0.1, 1] : [0, 0, 0.1, 1, 1, 0])); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); return mesh(g, m);
}
/** Gilded cloud: overlapping scallops, each edged in gold and curled within. */
export function cloud(x, y, z, w, h, mats, rows = 3) {
  const out = [], gold = mat.pale();
  // rows from the back forwards: the back ones stand highest in the middle, the front ones run low and wide
  for (let r = 0; r < rows; r++) { const f = r / Math.max(1, rows - 1), W = w * (0.62 + 0.38 * f), R0 = h * (0.4 - 0.1 * f), n = Math.max(2, Math.round(W / (R0 * 1.25)));
    many(n, (i) => { const a = (i / (n - 1)) * 2 - 1, arch = 1 - a * a, R = R0 * (0.7 + 0.42 * arch + rnd() * 0.1), px = x + a * (W * 0.5 - R0 * 0.7), py = y + h * (0.34 - 0.62 * f) + arch * h * (0.2 - 0.12 * f), pz = z + r * 12 + arch * 4 + (i % 2) * 2, d = a < 0 ? -1 : 1;
      out.push(mesh(new THREE.SphereGeometry(R, 40, 28), mats[(r + (i % 3 === 1 ? 1 : 0)) % mats.length], [px, py, pz], [0, 0, 0], [1, 1, 0.22]), ring(gold, R, R * 0.05, [px, py, pz + 0.5]), ring(gold, R * 0.82, R * 0.018, [px, py, pz + R * 0.13]), tube(many(30, (k) => { const q = k / 29, an = Math.PI / 2 + d * (0.9 - q * TAU * 1.05), rr = R * (0.62 - q * 0.44); return V(px + Math.cos(an) * rr, py + R * 0.08 + Math.sin(an) * rr, pz + R * 0.22 * Math.sqrt(1 - (rr / R) ** 2) + 0.3); }), (t) => R * 0.036 * (1.2 - t * 0.5), gold, { seg: 70, round: 7 })); }); }
  return group(out);
}
/** A gilded mountain: a crooked ridge from peak to foot, one side in light, snow at the top. */
export function peak(x, y, z, w, h, m, snow) {
  const N = 6, ridge = many(N + 1, (i) => { const t = i / N; return V(x + (i % 2 ? 1 : -1) * w * 0.05 * t + w * 0.06 * t, y + h * (1 - t), z + 26 * t); }), side = (s) => many(N + 1, (i) => { const t = i / N; return V(x + s * w * 0.5 * (t + (i % 2 && i < N ? 0.05 : 0)), y + h * (1 - t) - (i % 2 ? h * 0.02 : 0), z - 8); }), out = [];
  for (const s of [-1, 1]) { const e = side(s); for (const [m2, from, to] of [[snow, 0, 2], [m, 2, N]]) { const pos = []; for (let i = from; i < to; i++) { const q = s < 0 ? [ridge[i], e[i], e[i + 1], ridge[i], e[i + 1], ridge[i + 1]] : [ridge[i], e[i + 1], e[i], ridge[i], ridge[i + 1], e[i + 1]]; q.forEach((v) => pos.push(v.x, v.y, v.z)); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array((pos.length / 3) * 2).fill(0), 2)); g.computeVertexNormals(); out.push(mesh(g, m2)); }
    for (let i = 0; i < N; i++) out.push(seg(e[i], e[i + 1], 0.75)); many(4, (k) => out.push(seg(ridge[k + 2], e[k + 2].clone().lerp(ridge[k + 2], 0.35).add(V(0, -h * 0.07, 3)), 0.4))); }
  for (let i = 0; i < N; i++) out.push(seg(ridge[i], ridge[i + 1], 0.65)); return group(out);
}
/** A straight gold wire. */
export function seg(a, b, r, m = mat.pale()) { const d = b.clone().sub(a), x = mesh(new THREE.CylinderGeometry(r, r, d.length(), 8), m); x.position.copy(a).addScaledVector(d, 0.5); x.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); return x; }
/** A flat ribbon along points, folding as it goes. */
export function ribbon(pts, w, m, turn) {
  const c = new THREE.CatmullRomCurve3(pts), N = 90, W = 8, g = new THREE.PlaneGeometry(1, 1, N, W), P = g.attributes.position, at = (t, v) => { const p = c.getPoint(t), d = c.getTangent(t), n = V(-d.y, d.x, 0).normalize(), a = turn(t); return p.addScaledVector(n, v * w(t) * Math.cos(a)).add(V(0, 0, v * w(t) * Math.sin(a) + (1 - v * v) * 1.6)); };
  for (let i = 0; i < P.count; i++) { const q = at(P.getX(i) + 0.5, P.getY(i) * 2); P.setXYZ(i, q.x, q.y, q.z); } g.computeVertexNormals();
  return group([mesh(g, m), [1, -1].map((s) => tube(many(50, (i) => at(i / 49, s)), 0.55, mat.pale(), { seg: 100, round: 6 }))]);
}
