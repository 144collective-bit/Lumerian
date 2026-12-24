// The five doors' pictures as models. Each returns its layers, back to front; every layer is baked to its own picture.
import { THREE, V, TAU, rad, reseed, rnd, paint, mat, mesh, group, many, ball, ring, tube, stone, leaf, sprig, rose, lathe, extrude, starShape, crescent, cutStar, cloud, peak, seg, ribbon } from './kit.js';

/** Fine lines cut along a star's faces. */
const etched = () => paint(512, 512, (g, w, h) => { g.strokeStyle = '#4a4a4a'; g.lineWidth = 3; for (let i = 1; i < 11; i++) { g.beginPath(); g.moveTo(w * 0.06, h * (0.05 + i * 0.075)); g.lineTo(w * (0.98 - i * 0.03), h * (0.004 + i * 0.012)); g.stroke(); } });
/** Scrolling foliage, for bands of engraving. */
const scrolls = (g, y, h, n, w, dark = '#3c3c3c') => { g.strokeStyle = dark; g.lineWidth = h * 0.07; const p = w / n; for (let i = 0; i < n; i++) { const x = p * (i + 0.5), s = i % 2 ? 1 : -1; g.beginPath(); for (let k = 0; k <= 60; k++) { const a = k / 60 * 4.4 * Math.PI * 0.62, r = h * 0.4 * (1 - k / 72); const px = x + Math.cos(a * s) * r, py = y + h / 2 + Math.sin(a * s) * r * 0.95; k ? g.lineTo(px, py) : g.moveTo(px, py); } g.stroke(); for (const q of [0.3, 1.5, 2.8]) { g.beginPath(); g.ellipse(x + Math.cos(q * 2) * h * 0.46, y + h / 2 + Math.sin(q * 2) * h * 0.36, h * 0.12, h * 0.05, q, 0, TAU); g.fillStyle = dark; g.fill(); } } };

/** Gold with its own light, for things too small to catch any. */
const lit = () => mat.pale({ emissive: 0xffc860, emissiveIntensity: 0.75 });

function major() {
  reseed(11);
  const vio = [mat.enamel(0x5a3bd0), mat.gold(), mat.enamel(0x3b2a9c), mat.rose()];
  const at = (d, k = 1) => V(Math.sin(rad(d)) * 92 * k, Math.cos(rad(d)) * 130 * k, 0);
  const wreath = [ring(mat.gold(), 1, 0.018)]; wreath[0].scale.set(92, 130, 70);
  for (const s of [1, -1]) many(24, (i) => { const d = 171 - i * 6.9, p = at(d * s), t = at((d - 2) * s).sub(at((d + 2) * s)), a = (Math.atan2(t.y, t.x) * 180) / Math.PI; for (const o of [1, -1]) wreath.push(leaf(vio[(i + (o > 0 ? 0 : 1)) % 4], p.x, p.y, 2 + o * 2 + (i % 2) * 2, a + o * s * 33, 27 + rnd() * 4, { roll: o * s * 0.35 + rnd() * 0.3 })); if (i % 3 === 1) wreath.push(ball(mat.pearl(), p.x, p.y, 8, 3)); });
  const silk = mat.enamel(0x6a40d8, { roughness: 0.42, clearcoat: 0.5 }), bow = (y, f) => group([[1, -1].map((s) => [
    ribbon([V(s * 2, 0, 3), V(s * 14, 13 * f, 9), V(s * 31, 14 * f, 7), V(s * 36, 2 * f, 3), V(s * 24, -6 * f, 1), V(s * 2, -1, 4)], (t) => 2.6 + 4.4 * Math.sin(Math.PI * t), silk, (t) => s * (0.5 + 2.2 * t)),
    ribbon([V(0, -1 * f, 0), V(s * 11, -10 * f, 5), V(s * 21, -15 * f, 2), V(s * 32, -26 * f, 5), V(s * 44, -26 * f, 2)], (t) => 3 + 2.6 * t, silk, (t) => s * 1.1 * Math.sin(t * 7))]), stone(0xffc65a, 0, 0, 12, 7)], [0, y, 12]);
  wreath.push(bow(129, 1), bow(-130, -1));
  // the orrery's rings, with worlds on them
  const worlds = [], orbit = (R, rx, ry, w, m) => { const r = ring(m, R, w, [0, 0, -14], [rx, ry, 0]); worlds.push(r); return (deg) => V(Math.cos(rad(deg)) * R, Math.sin(rad(deg)) * R, 0).applyEuler(new THREE.Euler(rx, ry, 0)).add(V(0, 0, -14)); };
  const o1 = orbit(80, 1.12, 0.35, 0.8, mat.gold()), o2 = orbit(76, 1.0, -0.6, 0.7, mat.pale()); orbit(66, 0, 0, 1.5, mat.gold()); orbit(61, 0, 0, 0.5, mat.pale());
  many(44, (i) => { const a = (i / 44) * TAU, L = i % 2 ? 2.4 : 4.6; worlds.push(mesh(new THREE.ConeGeometry(0.9, L * 2, 8), mat.pale(), [Math.cos(a) * (67 + L), Math.sin(a) * (67 + L), -14], [0, 0, a - Math.PI / 2])); });
  const put = (p, r, c, belt) => { worlds.push(ball(mat.enamel(c), p.x, p.y, p.z + 4, r)); if (belt) worlds.push(ring(mat.pale(), r * 1.7, r * 0.17, [p.x, p.y, p.z + 4], [1.15, 0.35, 0])); };
  put(o1(20), 7, 0x2f7fe8); put(o1(202), 5.5, 0xe0533a); put(o2(150), 7.5, 0xe9b75a, true); put(o2(332), 5, 0xb9a4ff);
  const e = etched(), G = (o) => mat.gold({ bumpMap: e, bumpScale: 2, roughness: 0.2, ...o });
  const star = [cutStar(16, 52, 20, 5, mat.enamel(0x4b2fc0, { flatShading: true }), rad(11.25), -4), cutStar(4, 64, 15, 10, G({ color: 0xd98a4e }), rad(45), -2), cutStar(4, 100, 17, 12, G({ color: 0xffc95e }), 0, 0)];
  many(4, (i) => { const a = (i * TAU) / 4, b = a + TAU / 8; star.push(ball(mat.pearl(), Math.cos(a) * 100, Math.sin(a) * 100, 0, 2.6), stone([0xff5a4a, 0x46b8ff, 0x62e08a, 0xffd050][i], Math.cos(b) * 38, Math.sin(b) * 38, 9, 3.6)); });
  star.push(mesh(new THREE.CylinderGeometry(23, 24, 9, 90), mat.gold(), [0, 0, 24], [Math.PI / 2, 0, 0]), ring(mat.pale(), 22.5, 1.9, [0, 0, 29]), ring(mat.gold(), 15.6, 1.1, [0, 0, 30.5]));
  many(22, (i) => { const a = (i / 22) * TAU; star.push(ball(i % 2 ? mat.pearl() : mat.gem(0xff6a8a, { flatShading: false }), Math.cos(a) * 19, Math.sin(a) * 19, 29.5, 1.75)); });
  star.push(mesh(new THREE.SphereGeometry(30, 60, 30, 0, TAU, 0, 0.54), mat.enamel(0x2a1a86, { roughness: 0.12 }), [0, 0, 5.4], [Math.PI / 2, 0, 0]));
  const c = extrude(crescent(9.4), 1.4, mat.pale(), 0.7); c.position.set(-1.6, 0, 33.5); c.rotation.z = rad(-24); const s2 = extrude(starShape(5, 4.4, 1.8), 1, mat.pearl(), 0.4); s2.position.set(5.2, 2.6, 34); star.push(c, s2);
  // constellations in the corners
  const sky = [], figs = [[[-112, 150], [-96, 138], [-100, 120], [-84, 146]], [[112, 148], [98, 150], [92, 132], [108, 120]], [[-112, -146], [-100, -128], [-90, -148], [-112, -112]], [[112, -118], [98, -132], [110, -150], [88, -148]]];
  for (const f of figs) f.forEach(([x, y], i) => { const n = f[i + 1]; sky.push(cutStar(i % 2 ? 4 : 8, i % 2 ? 5 : 6.5, 1.9, 2.4, lit(), 0, 0)); sky[sky.length - 1].position.set(x, y, -20); if (n) sky.push(seg(V(x, y, -22), V(n[0], n[1], -22), 0.35)); });
  many(26, () => { const a = rnd() * TAU, k = 1.05 + rnd() * 0.2; const x = Math.cos(a) * 118 * k, y = Math.sin(a) * 158 * k; if (Math.abs(x) < 117 && Math.abs(y) < 157) sky.push(ball(lit(), x, y, -22, 0.7 + rnd() * 0.7)); });
  return { wreath: group([...wreath, ...sky]), orrery: group(worlds), star: group(star) };
}

function wands() {
  reseed(23);
  const noise = (a, y) => Math.sin(a * 5 + y * 0.09 + Math.sin(y * 0.05) * 2) * 0.5 + Math.sin(a * 11 - y * 0.16 + Math.sin(a * 3 + y * 0.03) * 2.4) * 0.34 + Math.sin(a * 23 + y * 0.3) * 0.14;
  const bark = paint(1024, 2048, (g, w, h) => { for (let i = 0; i < 1500; i++) { const x = rnd() * w, y = rnd() * h, L = 60 + rnd() * 260, v = rnd() < 0.62 ? 20 + rnd() * 60 : 170 + rnd() * 70; g.strokeStyle = `rgba(${v | 0},${v | 0},${v | 0},.5)`; g.lineWidth = 1 + rnd() * 5; g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + 14 * (rnd() - 0.5), y + L * 0.3, x + 22 * (rnd() - 0.5), y + L * 0.6, x + 10 * (rnd() - 0.5), y + L); g.stroke(); } });
  const tint = paint(512, 1024, (g, w, h) => { g.fillStyle = '#8a4a1e'; g.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { g.strokeStyle = ['#5a2a0c', '#b8703a', '#3c1a06', '#d8985a'][(rnd() * 4) | 0] + '88'; g.lineWidth = 1 + rnd() * 4; const x = rnd() * w, y = rnd() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 8 * (rnd() - 0.5), y + 40 + rnd() * 160); g.stroke(); } }, { colour: true });
  const wood = new THREE.MeshPhysicalMaterial({ map: tint, bumpMap: bark, bumpScale: 5, roughness: 0.5, metalness: 0.15, clearcoat: 0.55, clearcoatRoughness: 0.3 });
  bark.repeat.set(3, 1); tint.repeat.set(3, 1); [bark, tint].forEach((t) => { t.rotation = Math.PI / 2; });
  const path = [V(3, -146, 0), V(-3, -96, 0), V(3, -40, 0), V(-2, 14, 0), V(0, 62, 0)], c = new THREE.CatmullRomCurve3(path);
  const all = [tube(c, (t, a) => (15.5 - t * 3.4 + 1.5 * Math.sin(t * 21)) * (1 + 0.075 * noise(a, t * 200)), wood, { seg: 420, round: 96 })];
  // cut boughs
  for (const [x, y, s] of [[11, 2, 1], [-11, -52, -1], [12, -104, 1]]) { all.push(tube([V(x * 0.4, y - 8, 4), V(x + s * 6, y - 1, 8), V(x + s * 12, y + 10, 9)], (t, a) => (6.4 - t * 1.4) * (1 + 0.06 * noise(a, t * 60 + y)), wood, { seg: 60, round: 40 }), mesh(new THREE.CylinderGeometry(4.8, 4.8, 0.8, 40), mat.enamel(0xe9b878, { roughness: 0.6, clearcoat: 0.2 }), [x + s * 12.2, y + 10.4, 9], [0.25, 0, -s * 0.5]), mesh(new THREE.TorusGeometry(2.6, 0.32, 8, 40), mat.rose(), [x + s * 12.4, y + 11, 9.2], [Math.PI / 2 + 0.25, -s * 0.5, 0])); }
  // a gold vine climbing round it, in leaf
  const turn = 3.4, helix = (t) => { const p = c.getPoint(t), a = t * TAU * turn + 0.6, R = 17.5 - t * 3; return V(p.x + Math.cos(a) * R, p.y, Math.sin(a) * R); };
  all.push(tube(many(90, (i) => helix(0.05 + 0.85 * i / 89)), (t) => 1.9 - t * 0.5, mat.gold(), { seg: 420, round: 12 }));
  const L = [mat.enamel(0x2f8a3c), mat.enamel(0xd9641c), mat.enamel(0x6fae2c), mat.enamel(0xb52a16)];
  many(19, (i) => { const t = 0.07 + i * 0.043, p = helix(t), s = p.x >= 0 ? 1 : -1; if (p.z > -9) all.push(leaf(L[i % 4], p.x, p.y, p.z + 2, s > 0 ? 34 + rnd() * 26 : 146 - rnd() * 26, 19 + rnd() * 6)); });
  const shoots = [[14, 6, 1, 0], [-13, -22, -1, 1], [15, -70, 1, 2], [-14, -86, -1, 3], [-12, 24, -1, 0], [14, -122, 1, 1]];
  shoots.forEach(([x, y, s, k]) => all.push(sprig([V(x * 0.6, y, 4), V(x + s * 12, y + 6, 10), V(x + s * 26, y + 20, 8), V(x + s * 32, y + 38, 4)], [L[k], L[(k + 1) % 4], L[(k + 2) % 4]], { n: 7, len: 25, from: 0.28 }), ball(mat.gem(0xff4a22, { flatShading: false }), x + s * 21, y + 9, 14, 3), ball(mat.gem(0xff4a22, { flatShading: false }), x + s * 26, y + 12, 13, 2.3)));
  // collars set with rubies
  const band = paint(1024, 128, (g, w, h) => { scrolls(g, 14, 100, 16, w); g.fillStyle = '#e0e0e0'; g.fillRect(0, 0, w, 9); g.fillRect(0, h - 9, w, 9); });
  for (const [y, x] of [[-30, 2], [-118, 0]]) { all.push(lathe([[16.6, y - 7.500], [18.4, y - 6], [17.6, y - 4], [17.8, y + 4], [18.4, y + 6], [16.6, y + 7.500]], mat.gold({ bumpMap: band, bumpScale: 3 }))); all[all.length - 1].position.x = x; all.push(stone(0xff2f1a, x, y, 18, 5.2), stone(0xffa21f, x + 11.4, y, 13.4, 3, { tilt: 0.7 }), stone(0xffa21f, x - 11.4, y, 13.4, 3, { tilt: -0.7 })); }
  // the head: gold leaves opening like a flower, holding a stone of fire
  all.push(lathe([[10, 46], [15, 49], [13.500, 53], [12, 57], [15.5, 61], [13, 65]], mat.gold({ bumpMap: band, bumpScale: 2 })));
  many(16, (i) => { const a = (i / 16) * TAU; all.push(ball(mat.pearl(), Math.cos(a) * 15.4, 61, Math.sin(a) * 15.4, 1.7)); });
  const claw = (a, H, out, m, l) => { const q = leaf(m, 0, 0, 0, 90, l, { roll: 0, pitch: 0 }); const g = group([q], [0, 0, 0], [out, 0, 0]); return group([g], [Math.sin(a) * 9, H, Math.cos(a) * 9], [0, a, 0]); };
  many(8, (i) => all.push(claw((i / 8) * TAU + 0.39, 61, 0.86, mat.gold(), 34), claw((i / 8) * TAU, 63, 0.42, i % 2 ? mat.rose() : mat.enamel(0xc43a12), 36)));
  all.push(mesh(new THREE.IcosahedronGeometry(13, 1), mat.gem(0xff7a1c, { emissiveIntensity: 1.5 }), [0, 80, 0], [0.3, 0.4, 0]));
  // the crag it stands in
  const rock = new THREE.MeshPhysicalMaterial({ color: 0x4a2418, roughness: 0.75, metalness: 0.3, flatShading: true, bumpMap: bark, bumpScale: 2 });
  many(15, (i) => { const x = (i - 7) * 10.500, k = 1 - Math.abs(i - 7) / 8.5; all.push(mesh(new THREE.DodecahedronGeometry(9 + 7 * k * (0.7 + rnd() * 0.6), 0), rock, [x, -151 + k * 7, -10 + rnd() * 18 + (i % 2) * 8], [rnd() * 3, rnd() * 3, rnd() * 3], [1, 1.1, 0.8])); });
  many(7, (i) => all.push(mesh(new THREE.OctahedronGeometry(2.6 + rnd() * 2.8, 0), mat.gem([0xff4a22, 0xffa21f][i % 2], { emissiveIntensity: 0.6 }), [(i - 3) * 19 + rnd() * 6, -141 + rnd() * 4 - Math.abs(i - 3) * 2.4, 19], [0.3, rnd(), 0.2 * (i - 3)], [0.8, 1.7, 0.8])));
  const sun = [ring(mat.gold(), 47, 2.2, [0, 82, -60]), ring(mat.pale(), 42, 0.8, [0, 82, -60]), mesh(new THREE.CircleGeometry(46, 90), mat.enamel(0xb8330c, { roughness: 0.25 }), [0, 82, -62])];
  many(24, (i) => { const a = (i / 24) * TAU, big = i % 2 === 0, r = big ? 5 : 3.4, R = big ? 76 : 64, w = (t) => (big ? 0 : 3.4 * Math.sin(t * 6.3)); const ray = tube(many(20, (k) => { const t = k / 19, q = 50 + (R - 50) * t; return V(Math.cos(a) * q - Math.sin(a) * w(t), 82 + Math.sin(a) * q + Math.cos(a) * w(t), -60); }), (t) => r * (1 - t) + 0.25, big ? mat.gold() : mat.rose(), { seg: 40, round: 4, flat: 0.5 }); sun.push(ray); });
  many(30, (i) => { const a = (i / 30) * TAU; sun.push(seg(V(Math.cos(a) * 17, 82 + Math.sin(a) * 17, -61), V(Math.cos(a) * 41, 82 + Math.sin(a) * 41, -61), 0.4)); });
  const E1 = mat.enamel(0x9a3412, { flatShading: true, roughness: 0.45 }), E2 = mat.enamel(0x5e1c0c, { flatShading: true, roughness: 0.45 }), snow = mat.gold({ roughness: 0.32 });
  const land = [peak(-74, -138, -90, 120, 118, E2, snow), peak(82, -138, -84, 110, 96, E2, snow), peak(-98, -142, -62, 84, 66, E1, snow), peak(50, -144, -58, 92, 60, E1, snow), peak(108, -142, -54, 60, 50, E1, snow), peak(-40, -146, -50, 70, 40, E1, snow)];
  return { scene: group([...sun, ...land]), wand: group(all) };
}

function cups() {
  reseed(37);
  const tilt = rad(13), up = 0;
  const rel = paint(4096, 1024, (g, w, h) => { // the bowl's engraving, from its foot (bottom of the picture) to its lip
    g.fillStyle = '#e8e8e8'; g.fillRect(0, h * 0.13, w, 8); g.fillRect(0, h * 0.36, w, 8); scrolls(g, h * 0.03, h * 0.1, 40, w, '#383838'); scrolls(g, h * 0.39, h * 0.17, 22, w, '#303030'); g.strokeStyle = '#3a3a3a'; g.lineWidth = 5; for (let i = 0; i < 16; i++) { const x = (i + 0.5) * w / 16; for (const k of [0.25, 0.5, 0.75]) { g.beginPath(); g.ellipse(x, h * 0.98, w / 34 * k * 1.7, h * 0.36 * (0.5 + k * 0.5), 0, Math.PI, TAU); g.stroke(); } g.beginPath(); g.moveTo(x, h * 0.98); g.lineTo(x, h * 0.66); g.stroke(); } });
  const G = mat.gold({ bumpMap: rel, bumpScale: 5, roughness: 0.2, side: THREE.DoubleSide });
  const cup = [lathe([[7, -52], [12, -46], [30, -36], [47, -18], [56, 4], [60, 28], [62, 44], [64.500, 47], [63, 50], [60, 49], [57.5, 40], [54, 20]], G, { lobes: 16, depth: 0.075, where: (y) => Math.max(0, Math.min(1, (-4 - y) / 14)) })];
  cup.push(ring(mat.pale(), 62.8, 2.1, [0, 48.5, 0], [Math.PI / 2, 0, 0]), ring(mat.pale(), 58.6, 1.1, [0, 9, 0], [Math.PI / 2, 0, 0]), ring(mat.pale(), 61.2, 1.1, [0, 29, 0], [Math.PI / 2, 0, 0]));
  // a band of blue enamel, with sapphires and pearls
  cup.push(lathe([[58.4, 10.5], [60.4, 19], [61.2, 27.5]], mat.enamel(0x0c3fae, { roughness: 0.15 }))); many(20, (i) => { const a = (i / 20) * TAU + 0.157, R = 60.8, x = Math.sin(a) * R, z = Math.cos(a) * R; if (z > -5) cup.push(i % 2 ? ball(mat.pearl(), x, 19, z, 3.3) : stone([0x1f8cff, 0x57e0ff][(i / 2) % 2], x, 19, z, 6, { tilt: a, sy: 1.15 })); });
  many(72, (i) => { const a = (i / 72) * TAU; if (Math.cos(a) > -0.1) cup.push(ball(mat.pale(), Math.sin(a) * 62.6, 34, Math.cos(a) * 62.6, 1.25)); });
  // stem, knop and foot
  const fl = mat.gold({ roughness: 0.2 });
  cup.push(lathe([[9, -50], [6.500, -56], [6, -62], [9.500, -65], [6.500, -68]], fl), lathe([[6, -66], [15, -71], [19.500, -78], [15, -85], [6, -90]], fl, { lobes: 14, depth: 0.16 }), ring(mat.pale(), 20, 1.3, [0, -78, 0], [Math.PI / 2, 0, 0]), lathe([[6.500, -88], [6, -95], [9, -101], [17, -108], [33, -115], [45, -121], [48, -126], [47, -130], [43, -131]], mat.gold({ bumpMap: rel, bumpScale: 3 }), { lobes: 12, depth: 0.07, where: (y) => Math.max(0, Math.min(1, (-100 - y) / 12)) }));
  many(7, (i) => { const a = (i - 3) * 0.45; cup.push(stone(0x2aa0ff, Math.sin(a) * 20.4, -78, Math.cos(a) * 20.4, 3.6, { tilt: a })); });
  many(48, (i) => { const a = (i / 48) * TAU; if (Math.cos(a) > -0.1) cup.push(ball(mat.pearl(), Math.sin(a) * 48, -126, Math.cos(a) * 48, 1.7)); }); many(6, (i) => { const a = (i - 2.5) * 0.52; cup.push(stone([0x57e0ff, 0x1f8cff][i % 2], Math.sin(a) * 33, -113, Math.cos(a) * 33 + 1, 3.4, { tilt: a })); });
  // the water in it
  const wav = paint(1024, 1024, (g, w) => { for (let i = 0; i < 26; i++) { const v = i % 2 ? 200 : 60; g.strokeStyle = `rgb(${v},${v},${v})`; g.lineWidth = 12; g.beginPath(); for (let k = 0; k <= 120; k++) { const a = k / 120 * TAU, r = i * 21 + 7 * Math.sin(a * 5 + i); const x = w / 2 + Math.cos(a) * r, y = w / 2 + Math.sin(a) * r; k ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); } });
  const water = (c = 0x2a9cf0, o = {}) => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.06, metalness: 0.35, clearcoat: 1, bumpMap: wav, bumpScale: 5, emissive: 0x0a4aa0, emissiveIntensity: 0.55, ...o });
  cup.push(mesh(new THREE.CircleGeometry(60.5, 120), water(), [0, 47, 0], [-Math.PI / 2, 0, 0]));
  // the pool, with lilies on it
  const pool = [mesh(new THREE.CircleGeometry(112, 160), water(0x0f5cc0, { bumpScale: 9 }), [0, -128, 0], [-Math.PI / 2, 0, 0])];
  const pad = (x, z, r, a) => { const s = new THREE.Shape(); s.moveTo(0, 0); s.absarc(0, 0, r, 0.25, TAU - 0.25, false); const p = extrude(s, 0.5, mat.enamel(0x1f7a4a), 0.5); p.rotation.set(-Math.PI / 2, 0, a); p.position.set(x, -127, z); const e = ring(mat.pale(), r, 0.7, [x, -125.6, z], [Math.PI / 2, 0, 0]); return [p, e, many(7, (i) => mesh(new THREE.CylinderGeometry(0.25, 0.5, r * 0.9, 6), mat.pale(), [x + Math.cos(a + 0.6 + i * 0.82) * r * 0.48, -125.6, z - Math.sin(a + 0.6 + i * 0.82) * r * 0.48], [0, a + 0.6 + i * 0.82, Math.PI / 2]))]; };
  const lotus = (x, z, r, c1, c2) => { const out = [ball(mat.gold(), 0, r * 0.3, 0, r * 0.2)]; [[8, 1.12, 1.02], [8, 0.78, 0.98], [6, 0.42, 0.86]].forEach(([n, open, l], k) => many(n, (i) => { const q = leaf(k === 0 ? c1 : c2, 0, 0, 0, 90, r * l, { roll: 0, pitch: -0.05, veins: false }), a = (i / n) * TAU + k * 0.39; q.scale.y *= 1.5; out.push(group([group([q], [0, 0, 0], [open, 0, 0])], [Math.sin(a) * r * 0.1, 0, Math.cos(a) * r * 0.1], [0, a, 0])); })); return group(out, [x, -126, z]); };
  const P1 = mat.enamel(0xff8fd0, { metalness: 0, emissive: 0xd04a9a, emissiveIntensity: 0.35 }), P2 = mat.enamel(0xffe0f2, { metalness: 0, emissive: 0xff9ad0, emissiveIntensity: 0.3 }), B1 = mat.enamel(0x7a8cff, { metalness: 0, emissive: 0x3a4ae0, emissiveIntensity: 0.4 }), B2 = mat.enamel(0xe0ecff, { metalness: 0, emissive: 0x8ab4ff, emissiveIntensity: 0.3 });
  pool.push(pad(-78, 40, 17, 0.8), pad(70, 60, 19, 2.4), pad(-40, 82, 13, 3.6), pad(92, 18, 12, 1.2), pad(24, 92, 12, 5), lotus(-70, 54, 23, P1, P2), lotus(73, 60, 25, P1, P2), lotus(-22, 84, 15, B1, B2), lotus(38, 86, 13, B1, B2), lotus(100, 14, 13, B1, B2), lotus(-101, 12, 14, B1, B2));
  // four falls, each a skein of bright threads that parts and breaks as it drops
  const glass = (o, e = 0.4) => new THREE.MeshPhysicalMaterial({ color: 0xb8e6ff, roughness: 0.03, metalness: 0.25, clearcoat: 1, transparent: true, opacity: o, emissive: 0x3a9cf0, emissiveIntensity: e, depthWrite: false });
  const falls = []; const fall = (x, z, out, w, n) => { const s = Math.sign(x); many(n, (i) => { const u = (i / (n - 1)) * 2 - 1, o = out * (1 + rnd() * 0.16 - 0.08), wob = rnd() * 6, dx = u * w, end = rnd() < 0.3 ? 0.5 + rnd() * 0.4 : 1, Z = z + u * 7, y = (t) => 48.5 - 176 * Math.pow(t, 1.75) * end;
    falls.push(tube(many(26, (k) => { const t = k / 25; return V(x * 0.95 + dx * 0.45 * (1 - t) + s * o * Math.sqrt(1 - (1 - Math.min(1, t * 1.25)) ** 2) + dx * (0.5 + t * 0.55) + Math.sin(t * 9 + wob) * 0.9 * t, y(t), Z + t * 9); }), (t) => (0.75 + rnd() * 0.02 + 0.75 * Math.abs(Math.sin(t * 13 + wob * 2))) * (end < 1 ? 1.5 * (1 - t) + 0.15 : 1), glass(i % 3 ? 0.5 : 0.85, i % 3 ? 0.35 : 0.7), { seg: 130, round: 8 })); });
    many(16, () => { const t = 0.3 + rnd() * 0.66, r = 0.7 + rnd() * 1.4; falls.push(mesh(new THREE.SphereGeometry(r, 12, 10), glass(0.9, 0.7), [x * 0.95 + s * out + (rnd() - 0.5) * w * 4.4, 48 - 176 * Math.pow(t, 1.75), z + 14], [0, 0, 0], [0.8, 1.5, 0.8])); });
    many(3, (k) => falls.push(ring(glass(0.75, 0.8), 7 + k * 6, 0.7, [x * 0.95 + s * out, -126, z + 9], [Math.PI / 2, 0, 0]))); };
  fall(56, 24, 25, 6.5, 22); fall(-56, 24, 25, 6.5, 22); fall(40, 46, 20, 3, 9); fall(-40, 46, 20, 3, 9);
  // a great drop, hung over it, with a moon in its heart
  const drop = [lathe([[0.1, 33], [2.5, 26], [8, 14], [13.500, 3], [15, -6], [11.500, -15], [5, -19.5], [0.1, -20.5]], new THREE.MeshPhysicalMaterial({ color: 0x7fd0ff, roughness: 0.02, metalness: 0.15, clearcoat: 1, transparent: true, opacity: 0.55, emissive: 0x2a86e0, emissiveIntensity: 0.5 }))]; const mo = extrude(crescent(8), 1.5, mat.pale({ emissive: 0xffd890, emissiveIntensity: 0.35 }), 0.7); mo.rotation.z = rad(-24); mo.position.set(-1, -5, 2); drop.push(mo);
  // the moon behind, among clouds
  const C = [mat.enamel(0x2c66d8), mat.enamel(0x1b3fa8), mat.enamel(0x8fb8ff)], moon = [ring(mat.gold(), 62, 2, [0, 84, -70]), ring(mat.pale(), 57, 0.6, [0, 84, -70]), mesh(new THREE.CircleGeometry(61, 100), mat.enamel(0x123a9c, { roughness: 0.22 }), [0, 84, -73])];
  many(16, (i) => { const a = (i / 16) * TAU; moon.push(i % 2 ? ball(mat.pearl(), Math.cos(a) * 62, 84 + Math.sin(a) * 62, -67, 2.6) : seg(V(Math.cos(a) * 66, 84 + Math.sin(a) * 66, -70), V(Math.cos(a) * 77, 84 + Math.sin(a) * 77, -70), 0.7)); }); many(20, (i) => { const a = i * 2.4, r = 14 + i * 2.1, q = cutStar(4, 2.6 + (i % 3), 0.9, 1, lit()); q.position.set(Math.cos(a) * r, 84 + Math.sin(a) * r, -71); moon.push(q); });
  moon.push(cloud(-72, 66, -50, 84, 42, C), cloud(74, 74, -50, 82, 40, C));
  return { scene: group(moon), cup: group([group([...cup, ...pool, ...falls], [0, up - 8, 0], [tilt, 0, 0])]), drop: group(drop, [0, 104, 40]) };
}

function swords() {
  reseed(53);
  // the blade: a long diamond with a hollow down it, etched and inlaid
  const etch = paint(512, 4096, (g, w, h) => { g.strokeStyle = '#2c2c2c'; g.lineWidth = 9; const n = 22; for (let i = 0; i < n; i++) { const y = h * 0.04 + i * h * 0.042, s = i % 2 ? 1 : -1; g.beginPath(); for (let k = 0; k <= 50; k++) { const a = k / 50 * 8, r = 62 * (1 - k / 58); const x = w / 2 + s * 40 + Math.cos(a * s) * r, q = y + 70 + Math.sin(a) * r; k ? g.lineTo(x, q) : g.moveTo(x, q); } g.stroke(); } });
  const blade = (() => { const N = 200, pos = [], uv = [], idx = [], prof = (t) => { const w = t > 0.88 ? 14.500 * Math.pow((1 - t) / 0.12, 0.72) : 14.500 + (1 - t) * 1.4, z = 5.2 * Math.min(1, w / 14); return [[-w, 0], [-w * 0.44, z], [-w * 0.3, z * 0.55], [0, z * 0.4], [w * 0.3, z * 0.55], [w * 0.44, z], [w, 0]]; };
    for (let i = 0; i <= N; i++) { const t = i / N, y = -76 + t * 232; for (const [x, z] of prof(t)) { pos.push(x, y, z); uv.push(0.5 + x / 32, t); } } for (let i = 0; i < N; i++) for (let k = 0; k < 6; k++) { const a = i * 7 + k; idx.push(a, a + 1, a + 7, a + 1, a + 8, a + 7); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); const f = g.toNonIndexed(); f.computeVertexNormals(); return f; })();
  // the steel itself is folded: long wandering bands, light and dark, with a bright ground edge
  const folds = paint(512, 4096, (g, w, h) => { g.fillStyle = '#b4c4e8'; g.fillRect(0, 0, w, h); for (let i = 0; i < 46; i++) { g.strokeStyle = i % 2 ? 'rgba(238,244,255,.55)' : 'rgba(70,92,150,.5)'; g.lineWidth = 3 + rnd() * 8; const x0 = (i / 45) * w, f = 5 + rnd() * 3, o = rnd() * 6; g.beginPath(); for (let y = 0; y <= h; y += 16) { const x = x0 + 15 * Math.sin(y / h * f * 9 + o) + 9 * Math.sin(y / h * 61 + i * 0.7); y ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); } const e = g.createLinearGradient(0, 0, w, 0); for (const [k, c] of [[0.03, 'rgba(255,255,255,1)'], [0.11, 'rgba(255,255,255,.75)'], [0.14, 'rgba(40,56,110,.45)'], [0.3, 'rgba(60,80,140,0)'], [0.7, 'rgba(60,80,140,0)'], [0.86, 'rgba(40,56,110,.45)'], [0.89, 'rgba(255,255,255,.75)'], [0.97, 'rgba(255,255,255,1)']]) e.addColorStop(k, c); g.fillStyle = e; g.fillRect(0, 0, w, h); }, { colour: true });
  const all = [mesh(blade, mat.steel({ color: 0xffffff, map: folds, bumpMap: etch, bumpScale: 2.4, side: THREE.DoubleSide }))];
  many(13, (i) => { const y = -58 + i * 10.4, d = extrude(starShape(i % 3 === 1 ? 4 : 2, i % 3 === 1 ? 3.6 : 4.2, 1.1), 0.5, mat.pale(), 0.3); d.position.set(0, y, 2.4); all.push(d); });
  // the crown, open to let it through
  const fil = paint(2048, 256, (g, w, h) => scrolls(g, h * 0.16, h * 0.7, 28, w, '#303030')), cr = [lathe([[45, -10], [47.500, -8], [46.4, -5], [46.8, 5], [48, 8], [45.500, 10], [43.500, 5], [43, -5], [45, -10]], mat.gold({ bumpMap: fil, bumpScale: 3, side: THREE.DoubleSide })), ring(mat.pale(), 47.6, 1.5, [0, -8, 0], [Math.PI / 2, 0, 0]), ring(mat.pale(), 47.8, 1.5, [0, 8, 0], [Math.PI / 2, 0, 0])];
  const fleur = (() => { const s = new THREE.Shape(); s.moveTo(-9, 0); s.bezierCurveTo(-7, 8, -14, 12, -13, 19); s.bezierCurveTo(-11, 22, -6, 20, -5, 14); s.bezierCurveTo(-5, 20, -7, 26, 0, 36); s.bezierCurveTo(7, 26, 5, 20, 5, 14); s.bezierCurveTo(6, 20, 11, 22, 13, 19); s.bezierCurveTo(14, 12, 7, 8, 9, 0); s.closePath(); return s; })();
  many(10, (i) => { const a = (i / 10) * TAU, big = i % 2 === 0, f = extrude(fleur, 1.6, mat.gold(), 1), k = big ? 1.05 : 0.68; const inlay = extrude(fleur, 0.4, mat.enamel(0x1c3fc8, { roughness: 0.14 }), 0.3); inlay.scale.set(0.66, 0.74, 1); inlay.position.set(0, 3.5, 2.6); cr.push(group([group([f, inlay, stone([0x3f7bff, 0xff3f6a][(i / 2) % 2 | 0], 0, 14 * 1, 3.6, big ? 4 : 3.2), ball(mat.pearl(), 0, 38, 1, big ? 4 : 3.6)], [0, 8, 0], [0.24, 0, 0], k)], [Math.sin(a) * 46, 0, Math.cos(a) * 46], [0, a, 0])); });
  many(20, (i) => { const a = (i / 20) * TAU, x = Math.sin(a) * 47.6, z = Math.cos(a) * 47.6; if (z > -8) cr.push(i % 2 ? ball(mat.pearl(), x, 0, z, 2.7) : stone([0x3f7bff, 0xff3f6a, 0x8fd0ff][(i / 2) % 3], x, 0, z, 4.8, { tilt: a, sides: i % 4 ? 8 : 4 })); });
  cr.push(tube(many(60, (i) => { const a = (i / 59) * TAU; return V(Math.sin(a) * 42, -7, Math.cos(a) * 42); }), 5, mat.enamel(0x2434a8, { roughness: 0.8, clearcoat: 0, sheen: 1, sheenColor: new THREE.Color(0x8aa0ff) }), { seg: 160 }));
  all.push(group(cr, [0, 72, 0], [rad(15), 0, 0], 0.98));
  // laurel and olive, hung from it
  const A = [mat.enamel(0x3358d8), mat.gold(), mat.enamel(0x8fa8f0), mat.steel({ color: 0xbfd0ff })];
  for (const s of [1, -1]) all.push(sprig([V(s * 45, 66, 24), V(s * 66, 48, 20), V(s * 78, 14, 14), V(s * 74, -24, 12), V(s * 56, -50, 12)], s > 0 ? A : [A[1], A[2], A[0], A[3]], { n: 19, len: 27, from: 0.08, spread: 46, stem: 1.6 }), many(7, (i) => ball(i % 2 ? mat.pearl() : mat.gem(0xff3f6a, { flatShading: false }), s * [62, 73, 80, 79, 76, 69, 60][i], [50, 32, 14, -4, -20, -36, -46][i], 24, i % 2 ? 3 : 2.5)));
  // guard, grip and pommel
  const q = (s) => [tube([V(0, -80, 0), V(s * 20, -78, 0), V(s * 42, -86, 0), V(s * 62, -84, 0), V(s * 74, -74, 0), V(s * 76, -63, 0), V(s * 68, -59, 1), V(s * 63, -66, 3), V(s * 69, -70, 4)], (t, a) => (7.6 - t * 4) * (1 + 0.1 * Math.sin(t * 60)) * (t > 0.95 ? 1.25 : 1), mat.gold(), { seg: 300, round: 26 }), leaf(mat.enamel(0x2f55e0), s * 14, -79, 7, s > 0 ? -8 : 188, 34, { roll: 0, pitch: 0 }), stone(0x8fd0ff, s * 52, -86, 6.5, 3.4), stone(0xff3f6a, s * 12, -80, 9.6, 3)];
  all.push(q(1), q(-1), mesh(new THREE.CylinderGeometry(15, 15, 11, 8), mat.gold({ bumpMap: fil }), [0, -80, 0], [Math.PI / 2, rad(22.5), 0], [1, 1, 1.15]), ring(mat.pale(), 12.4, 1.4, [0, -80, 6]), stone(0x2f6bff, 0, -80, 6, 9.4, { sides: 10, sy: 1.1 }));
  all.push(lathe([[7.8, -92], [8.6, -108], [8, -126], [7, -138]], mat.enamel(0x18246e, { roughness: 0.6, clearcoat: 0.3 }))); for (const o of [0, Math.PI]) all.push(tube(many(120, (i) => { const t = i / 119, a = t * TAU * 5 + o; return V(Math.cos(a) * 8.6, -93 - t * 44, Math.sin(a) * 8.6); }), 1, o ? mat.pale() : mat.gold(), { seg: 500, round: 8 }));
  all.push(ring(mat.gold(), 8.4, 2, [0, -92, 0], [Math.PI / 2, 0, 0]), ring(mat.gold(), 7.4, 1.8, [0, -138, 0], [Math.PI / 2, 0, 0]), lathe([[5, -138], [11, -142], [13.500, -149], [9, -156], [2, -159]], mat.gold(), { lobes: 12, depth: 0.14 }), stone(0xff3f6a, 0, -149, 12.4, 5.4));
  // peaks behind, clouds at their feet, and rays about the crown
  const C = [mat.enamel(0x5f7fe6), mat.enamel(0x2f48b8), mat.enamel(0xc4d4ff)], E1 = mat.enamel(0x3a55c4, { flatShading: true, roughness: 0.45 }), E2 = mat.enamel(0x1d2c7c, { flatShading: true, roughness: 0.45 }), snow = mat.enamel(0xe4ecff, { flatShading: true, roughness: 0.4 });
  const scene = [peak(-70, -130, -100, 130, 150, E2, snow), peak(78, -130, -96, 120, 128, E2, snow), peak(-104, -132, -76, 80, 92, E1, snow), peak(36, -134, -80, 84, 84, E2, snow), peak(108, -132, -70, 74, 78, E1, snow)];
  many(28, (i) => { const a = (i / 28) * TAU + 0.11, L = i % 2 ? 30 : 48; if (Math.sin(a) > -0.75) scene.push(tube([V(Math.cos(a) * 60, 84 + Math.sin(a) * 60, -90), V(Math.cos(a) * (60 + L), 84 + Math.sin(a) * (60 + L), -90)], (t) => 1.5 * (1 - t) + 0.15, mat.pale(), { seg: 12, round: 6 })); });
  scene.push(ring(mat.pale(), 56, 0.8, [0, 84, -92]), cloud(-66, -112, -40, 112, 50, C), cloud(68, -108, -40, 108, 52, C));
  return { scene: group(scene), sword: group([...all, cloud(-60, -142, 24, 100, 34, C, 2), cloud(62, -143, 24, 100, 33, C, 2)]) };
}

function pentacles() {
  reseed(71);
  const Y = 18, g1 = paint(2048, 2048, (g, w) => { g.translate(w / 2, w / 2); g.lineWidth = 4.500; for (let i = 0; i < 90; i++) { g.strokeStyle = i % 2 ? '#d0d0d0' : '#404040'; g.beginPath(); for (let k = 0; k <= 60; k++) { const r = k / 60 * w * 0.5, a = (i / 90) * TAU + 0.2 * Math.sin(k / 60 * 9); k ? g.lineTo(Math.cos(a) * r, Math.sin(a) * r) : g.moveTo(0, 0); } g.stroke(); } });
  const rim = paint(4096, 256, (g, w, h) => scrolls(g, h * 0.1, h * 0.8, 44, w, '#2c2c2c')), G = mat.gold();
  const coin = [], disc = (r, z0, z1, m) => mesh(new THREE.CylinderGeometry(r, r, z1 - z0, 200), m, [0, 0, (z0 + z1) / 2], [Math.PI / 2, 0, 0]);
  coin.push(disc(92, -6, 3, G)); const turned = (pairs, m) => { const l = lathe(pairs, m, { smooth: 90 }); l.rotation.x = Math.PI / 2; return l; };
  coin.push(turned([[95, -5], [96, 0], [95, 5], [92, 7.4], [89, 6], [88, 3]], G), turned([[88, 3], [87, 3.4], [72, 3.4], [71, 5.6], [69, 6.4], [67, 5.4], [66, 1]], mat.gold({ bumpMap: rim, bumpScale: 4 })));
  many(120, (i) => { const a = (i / 120) * TAU; coin.push(mesh(new THREE.CapsuleGeometry(1.1, 5, 4, 8), mat.pale(), [Math.cos(a) * 95.6, Math.sin(a) * 95.6, 0], [0, Math.PI / 2, 0]), i % 2 ? null : ball(mat.pale(), Math.cos(a) * 88.4, Math.sin(a) * 88.4, 6, 1.5)); });
  many(20, (i) => { const a = (i / 20) * TAU + Math.PI / 2 + TAU / 40; coin.push(i % 2 ? stone([0x35c46a, 0xffa030][(i >> 1) % 2], Math.cos(a) * 79.500, Math.sin(a) * 79.500, 4.4, 3.7) : ball(mat.pearl(), Math.cos(a) * 79.500, Math.sin(a) * 79.500, 4.6, 2.7)); });
  coin.push(mesh(new THREE.CircleGeometry(68, 160), mat.enamel(0x0c5a2c, { bumpMap: g1, bumpScale: 6, roughness: 0.2, metalness: 0.45 }), [0, 0, 3.2]), ring(mat.pale(), 62, 0.7, [0, 0, 3.6]));
  // the woven star
  const pt = (i) => V(Math.cos(Math.PI / 2 - (i * TAU) / 5) * 60, Math.sin(Math.PI / 2 - (i * TAU) / 5) * 60, 0);
  many(5, (i) => { const a = pt(i), b = pt(i + 2), dir = b.clone().sub(a), z = (t) => 8 + 2.7 * (Math.exp(-(((t - 0.382) / 0.085) ** 2)) - Math.exp(-(((t - 0.618) / 0.085) ** 2))), line = (o, dz) => many(60, (k) => { const t = k / 59, n = V(-dir.y, dir.x, 0).normalize().multiplyScalar(o); return a.clone().addScaledVector(dir, t).add(n).add(V(0, 0, z(t) + dz)); }); coin.push(tube(line(0, 0), 4.6, mat.gold({ roughness: 0.16 }), { seg: 200, round: 18, flat: 0.55 }), tube(line(3.7, 0.9), 0.85, mat.pale(), { seg: 200, round: 8 }), tube(line(-3.7, 0.9), 0.85, mat.pale(), { seg: 200, round: 8 })); });
  many(5, (i) => { const p = pt(i), c = [0xe9ddff, 0x2f8cff, 0xff4a22, 0x35c46a, 0xffd23f][i]; coin.push(mesh(new THREE.CylinderGeometry(8.6, 9.2, 6, 60), G, [p.x, p.y, 9.500], [Math.PI / 2, 0, 0]), stone(c, p.x, p.y, 12.5, 6)); const a = Math.PI / 2 - ((i + 0.5) * TAU) / 5, L = mat.enamel(0x7fbf3a); for (const [d, l] of [[0, 19], [36, 15], [-36, 15]]) coin.push(leaf(d ? mat.gold() : L, Math.cos(a) * 34, Math.sin(a) * 34, 4.5, (a * 180) / Math.PI + d, l, { roll: 0, pitch: 0.05 })); });
  coin.push(cutStar(12, 20, 9, 13, mat.pale({ flatShading: true }), 0, 6), stone(0x35c46a, 0, 0, 13.4, 6.4, { sides: 10 }));
  // the garden
  const L = [mat.enamel(0x2f8a3c), mat.enamel(0x17602c), mat.enamel(0x7fae2c), mat.enamel(0x3f9a4a)], vine = [], red = mat.enamel(0xc8142c, { metalness: 0.05, roughness: 0.4 }), blush = mat.enamel(0xf29a8a, { metalness: 0.05, roughness: 0.4 }), cream = mat.enamel(0xffe9c4, { metalness: 0.05, roughness: 0.4 });
  for (const s of [1, -1]) {
    vine.push(sprig([V(0, -136, 0), V(s * 48, -134, 4), V(s * 88, -104, 6), V(s * 104, -52, 2), V(s * 108, 0, -4), V(s * 98, 52, -8)], L, { n: 22, len: 31, from: 0.12, spread: 50, stem: 2.4 }), sprig([V(s * 22, -138, 6), V(s * 56, -116, 12), V(s * 76, -88, 14), V(s * 96, -78, 10)], [L[2], L[0], L[3]], { n: 9, len: 25, from: 0.15, stem: 1.5 }));
    for (const [x, y, t] of [[94, -24, 1], [66, -96, -1]]) vine.push(tube(many(50, (i) => { const a = i / 49 * TAU * 2.4 * t, r = 9 * (1 - i / 60); return V(s * (x + Math.cos(a) * r), y + Math.sin(a) * r, 12); }), 0.8, mat.gold(), { seg: 200, round: 8 }));
    many(17, (i) => { const row = i < 5 ? 0 : i < 9 ? 1 : i < 12 ? 2 : i < 14 ? 3 : 4, col = [i, i - 5, i - 9, i - 12, i - 14][row], n = [5, 4, 3, 2, 3][row]; if (row < 4) vine.push(ball(mat.gem([0x7a1fa8, 0x9a2f8a, 0x5a1a90][i % 3], { flatShading: false, metalness: 0.35, roughness: 0.12, emissiveIntensity: 0.12 }), s * 92 + (col - (n - 1) / 2) * 7.6 + rnd() * 1.6, -68 - row * 6.6 + rnd() * 2, 20 + rnd() * 7, 5.1)); });
    vine.push(rose(blush, s * 43, -122, 16, 21, { ry: s * 0.3 }), rose(cream, s * 74, -128, 10, 13, { ry: s * 0.4 }), rose(red, s * 104, -30, 10, 11, { ry: s * 0.4 }));
  }
  vine.push(rose(red, 0, -122, 26, 30));
  const arch = [], top = (x) => 40 + Math.sqrt(Math.max(0, 1 - (x / 112) ** 2)) * 112;
  for (const R of [112, 104]) arch.push(tube([V(-R, -150, -60), V(-R, -60, -60), ...many(31, (i) => { const a = Math.PI - (i / 30) * Math.PI; return V(Math.cos(a) * R, 40 + Math.sin(a) * R, -60); }), V(R, -60, -60), V(R, -150, -60)], 1.7, mat.gold(), { seg: 300, round: 10 }));
  for (let k = -16; k <= 16; k++) for (const s of [1, -1]) { let a = null; for (let i = 0; i <= 90; i++) { const y = -150 + i * 3.4, x = k * 17 + s * (y + 150) * 0.6 - s * 90, inside = Math.abs(x) < 104 && (y < 40 || Math.hypot(x, y - 40) < 104); if (inside && !a) a = V(x, y, -64); else if (!inside && a) { arch.push(seg(a, V(x, y, -64), 0.6, mat.gold())); a = null; } } }
  many(26, (i) => { const a = 0.12 + (i / 25) * (Math.PI - 0.24); arch.push(leaf(L[i % 4], Math.cos(a) * 108, 40 + Math.sin(a) * 108, -52, (a * 180) / Math.PI + (i % 2 ? 60 : -120) + 30, 24)); });
  for (const [x, r, m] of [[0, 15, red], [-34, 11, cream], [34, 11, cream], [-64, 13, blush], [64, 13, blush], [-90, 10, red], [90, 10, red]]) arch.push(rose(m, x, top(x) - 5, -42, r));
  return { scene: group(arch), vine: group(vine), coin: group(coin, [0, 6, 0]) };
}
export const MODELS = { major, wands, cups, swords, pentacles };
/** The colour of the light that comes from behind and below, by suit. */
export const RIM = { major: 0x8a6cff, wands: 0xff6a24, cups: 0x9c94ff, swords: 0x90a4ff, pentacles: 0xc8c060 };
