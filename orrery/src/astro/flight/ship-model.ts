// The Lumen LX-01: an original long-range ship, built entirely in code (no model files to download). Forward is -Z,
// up is +Y, one unit is one metre, about 128 m nose to engines. Its plating, seams, relief, window lights and name
// are painted on canvases at load. Three levels of detail: the full ship close up, a lighter one at mid range, and a
// glint of light far off.
import * as THREE from 'three';

let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

/** Hull plating: colour, roughness, relief (as a normal map) and lit windows, all from one layout of plates. */
function hullMaps() {
  seed = 7;
  const W = 2048, H = 2048;
  const mk = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return [c, c.getContext('2d')!] as const; };
  const [cc, g] = mk(), [rc, gr] = mk(), [hc, gh] = mk(), [ec, ge] = mk();
  g.fillStyle = '#e9e6df'; g.fillRect(0, 0, W, H);
  gr.fillStyle = '#808080'; gr.fillRect(0, 0, W, H);
  gh.fillStyle = '#808080'; gh.fillRect(0, 0, W, H);
  ge.fillStyle = '#000'; ge.fillRect(0, 0, W, H);
  // rows of plates along the hull (the canvas's x runs round the hull, y along it), staggered like brickwork
  const rows = 46, ph = H / rows;
  for (let y = 0; y < rows; y++) {
    let x = -rnd() * 120;
    while (x < W) {
      const pw = 60 + rnd() * 130, t = 224 + rnd() * 20, y0 = y * ph;
      g.fillStyle = `rgb(${t},${t - 2},${t - 7})`; g.fillRect(x, y0, pw, ph);
      const r = rnd();
      if (r < 0.06) { g.fillStyle = '#8b8f98'; g.fillRect(x + 4, y0 + 4, pw - 8, ph - 8); gr.fillStyle = '#5a5a5a'; gr.fillRect(x + 4, y0 + 4, pw - 8, ph - 8); gh.fillStyle = '#6a6a6a'; gh.fillRect(x + 4, y0 + 4, pw - 8, ph - 8); }
      else if (r < 0.1) { g.fillStyle = '#c9a45c'; g.fillRect(x + 5, y0 + 5, pw - 10, ph - 10); gr.fillStyle = '#383838'; gr.fillRect(x + 5, y0 + 5, pw - 10, ph - 10); }
      else if (r < 0.13) { // a recessed hatch with a handle
        gh.fillStyle = '#5c5c5c'; gh.fillRect(x + 8, y0 + 6, pw * 0.5, ph - 12);
        g.strokeStyle = 'rgba(40,44,52,.6)'; g.lineWidth = 1.4; g.strokeRect(x + 8, y0 + 6, pw * 0.5, ph - 12);
        g.fillStyle = '#3c414c'; g.fillRect(x + 12, y0 + ph / 2 - 2, 10, 4);
      }
      g.strokeStyle = 'rgba(40,44,52,.55)'; g.lineWidth = 1.6; g.strokeRect(x, y0, pw, ph);
      gr.strokeStyle = '#b4b4b4'; gr.lineWidth = 2; gr.strokeRect(x, y0, pw, ph);
      gh.strokeStyle = '#3a3a3a'; gh.lineWidth = 2.4; gh.strokeRect(x, y0, pw, ph);
      if (rnd() < 0.35) { g.fillStyle = 'rgba(60,64,72,.5)'; gh.fillStyle = '#9a9a9a'; for (let k = 8; k < pw - 6; k += 9) { g.fillRect(x + k, y0 + 4, 2, 2); gh.fillRect(x + k, y0 + 4, 2, 2); } }
      x += pw;
    }
  }
  // the gold stripe along each flank
  for (const u of [0.25, 0.75]) { g.fillStyle = '#b8914a'; g.fillRect(u * W - 5, 0, 10, H); gh.fillStyle = '#909090'; gh.fillRect(u * W - 5, 0, 10, H); }
  // the name along both flanks, read from the side (rotated to run along the hull)
  for (const [u, rot] of [[0.25 - 0.03, -Math.PI / 2], [0.75 + 0.03, Math.PI / 2]] as const) {
    g.save(); g.translate(u * W, H * 0.62); g.rotate(rot);
    g.fillStyle = '#1f2430'; g.font = '700 54px Inter, Helvetica, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('L U M E N    L X - 0 1', 0, 0); g.restore();
  }
  // windows: warm lit strips along the forward half of each flank, and their dark frames
  for (const u of [0.31, 0.69, 0.35, 0.65]) {
    for (let v = 0.2; v < 0.56; v += 0.012) {
      if (rnd() < 0.18) continue;
      const x = u * W, y = H * (1 - v);
      g.fillStyle = '#1b2230'; g.fillRect(x - 7, y - 5, 14, 10);
      ge.fillStyle = rnd() < 0.8 ? '#ffd9a0' : '#9fd0ff'; ge.fillRect(x - 5, y - 3, 10, 6);
    }
  }
  // hazard ticks round the nose
  for (let k = 0; k < 64; k++) { g.fillStyle = k % 2 ? '#20242c' : '#d1a646'; g.fillRect(k * (W / 64), H - 30, W / 64, 10); }

  // relief: a normal map worked out from the height canvas
  const S = 1024, hd = document.createElement('canvas'); hd.width = hd.height = S;
  const hx = hd.getContext('2d')!; hx.drawImage(hc, 0, 0, S, S);
  const src = hx.getImageData(0, 0, S, S).data, out = hx.createImageData(S, S), o = out.data;
  const h = (x: number, y: number) => src[(((y + S) % S) * S + ((x + S) % S)) * 4] / 255;
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const dx = (h(x + 1, y) - h(x - 1, y)) * 3, dy = (h(x, y + 1) - h(x, y - 1)) * 3, l = Math.hypot(dx, dy, 1), i = (y * S + x) * 4;
    o[i] = (-dx / l * 0.5 + 0.5) * 255; o[i + 1] = (dy / l * 0.5 + 0.5) * 255; o[i + 2] = (1 / l * 0.5 + 0.5) * 255; o[i + 3] = 255;
  }
  hx.putImageData(out, 0, 0);

  const tex = (c: HTMLCanvasElement, srgb = false) => { const t = new THREE.CanvasTexture(c); t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
  return { map: tex(cc, true), rough: tex(rc), normal: tex(hd), emissive: tex(ec, true) };
}

function bell(r0: number, r1: number, len: number, segs = 48) {
  const pts: THREE.Vector2[] = [];
  for (let i = 0; i <= 16; i++) { const t = i / 16; pts.push(new THREE.Vector2(r0 + (r1 - r0) * t ** 1.8, t * len)); }
  return new THREE.LatheGeometry(pts, segs);
}

function canvasTex(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
export const GLOW = canvasTex(128, 128, (g) => {
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.2, 'rgba(190,230,255,.7)'); r.addColorStop(0.5, 'rgba(110,170,255,.18)'); r.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = r; g.fillRect(0, 0, 128, 128);
});
const JET = canvasTex(4, 128, (g) => {
  const r = g.createLinearGradient(0, 0, 0, 128);
  r.addColorStop(0, 'rgba(0,0,0,0)'); r.addColorStop(0.6, 'rgba(120,180,255,.25)'); r.addColorStop(1, 'rgba(220,240,255,.8)');
  g.fillStyle = r; g.fillRect(0, 0, 4, 128);
});

export interface ShipParts { rings: THREE.Object3D[]; plumes: THREE.Object3D[]; cores: THREE.Mesh[]; warpMat: THREE.MeshBasicMaterial; bubble: THREE.Mesh; strobes: THREE.Object3D[]; canopyGlass: THREE.Mesh; mats: THREE.Material[] }

/** The full ship. With `lite`, the fine detail (greebles, radiator fins, emitters, plating maps) is left off. */
function build(lite: boolean): { group: THREE.Group; parts: ShipParts } {
  const ship = new THREE.Group();
  const maps = lite ? undefined : hullMaps();
  const M = {
    hull: new THREE.MeshPhysicalMaterial(maps ? { map: maps.map, roughnessMap: maps.rough, normalMap: maps.normal, normalScale: new THREE.Vector2(0.6, 0.6), emissiveMap: maps.emissive, emissive: 0xffffff, emissiveIntensity: 1.4, roughness: 0.55, metalness: 0.15, clearcoat: 0.6, clearcoatRoughness: 0.25 } : { color: 0xe4e1da, roughness: 0.55, metalness: 0.15 }),
    dark: new THREE.MeshPhysicalMaterial({ color: 0x2a2f38, roughness: 0.4, metalness: 0.85 }),
    steel: new THREE.MeshPhysicalMaterial({ color: 0x8d939c, roughness: 0.32, metalness: 0.95, side: THREE.DoubleSide }),
    gold: new THREE.MeshPhysicalMaterial({ color: 0xd9b872, roughness: 0.22, metalness: 1, clearcoat: 0.3 }),
    foil: new THREE.MeshPhysicalMaterial({ color: 0xc89a3c, roughness: 0.45, metalness: 1 }),
    glass: new THREE.MeshPhysicalMaterial({ color: 0x0a1424, roughness: 0.05, metalness: 0.2, clearcoat: 1, clearcoatRoughness: 0.02, emissive: 0x16305a, emissiveIntensity: 0.35 }),
    glow: new THREE.MeshBasicMaterial({ color: 0x3f8fe0, toneMapped: false }),
    warp: new THREE.MeshBasicMaterial({ color: 0xffd58a, toneMapped: false, transparent: true, opacity: 0.9 }),
    radiator: new THREE.MeshPhysicalMaterial({ color: 0x3b4250, roughness: 0.6, metalness: 0.6 }),
    wing: new THREE.MeshPhysicalMaterial({ color: 0xe4e1da, roughness: 0.5, metalness: 0.15, clearcoat: 0.4 }),
  };
  const add = <T extends THREE.Object3D>(o: T) => { ship.add(o); return o; };

  // hull: a lathed spindle flattened into a blade
  const prof = [[0, -64], [1.2, -60], [3.2, -54], [5.4, -46], [7.4, -34], [8.6, -20], [9.1, -4], [8.9, 12], [8.2, 28], [7.2, 42], [6.4, 52], [5.6, 58]].map(([r, z]) => new THREE.Vector2(r, z));
  const hullGeo = new THREE.LatheGeometry(prof, lite ? 32 : 96); hullGeo.rotateX(Math.PI / 2);
  add(new THREE.Mesh(hullGeo, M.hull)).scale.set(1.35, 0.72, 1);
  const cap = add(new THREE.Mesh(new THREE.CircleGeometry(5.6, 48), M.dark)); cap.position.z = 58; cap.scale.set(1.35, 0.72, 1);

  // swept wings, wingtip pods and navigation lights (red to port, green to starboard)
  const strobes: THREE.Object3D[] = [];
  for (const s of [-1, 1]) {
    const sh = new THREE.Shape(); sh.moveTo(0, -26); sh.lineTo(26, 18); sh.lineTo(27.5, 30); sh.lineTo(20, 32); sh.lineTo(0, 30); sh.closePath();
    const wg = new THREE.ExtrudeGeometry(sh, { depth: 0.7, bevelEnabled: !lite, bevelThickness: 0.25, bevelSize: 0.35, bevelSegments: 2 });
    wg.rotateX(Math.PI / 2); wg.translate(0, 0.35, 0);
    const w = add(new THREE.Mesh(wg, M.wing)); w.scale.x = s; w.position.set(s * 8.5, -1.2, 6); w.rotation.z = s * -0.06;
    const pod = add(new THREE.Mesh(new THREE.CapsuleGeometry(0.9, 9, 6, 16), M.steel)); pod.rotation.x = Math.PI / 2; pod.position.set(s * 35.5, -1.2, 31);
    const nav = add(new THREE.Mesh(new THREE.SphereGeometry(0.55, 12, 8), new THREE.MeshBasicMaterial({ color: s < 0 ? 0xff3344 : 0x33ff88, toneMapped: false }))); nav.position.set(s * 35.5, -1.2, 25.5);
    if (!lite) {
      const halo = add(new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color: s < 0 ? 0xff4455 : 0x44ff99, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })));
      halo.position.copy(nav.position); halo.scale.setScalar(4);
      // a gold leading edge, laid along the wing's front
      const a = new THREE.Vector3(s * 8.5, -0.85, 6 - 26), b = new THREE.Vector3(s * 34.5, -0.85 - s * 0 - 1.6, 6 + 18), mid = a.clone().add(b).multiplyScalar(0.5);
      const edge = add(new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, a.distanceTo(b), 10), M.gold));
      edge.position.copy(mid); edge.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
      for (const v of [1, -1]) {
        const rad = add(new THREE.Mesh(new THREE.BoxGeometry(0.35, 7, 22), M.radiator)); rad.position.set(s * 10.5, v * 4.2, 34); rad.rotation.z = s * v * 0.5;
        for (let k = 0; k < 9; k++) { const fin = add(new THREE.Mesh(new THREE.BoxGeometry(0.5, 6.6, 0.25), M.foil)); fin.position.set(s * 10.5, v * 4.2, 24 + k * 2.5); fin.rotation.z = s * v * 0.5; }
      }
    }
  }

  // bridge: a dark glass canopy with a gold frame and ribs, set into a raised dorsal spine
  const spine = add(new THREE.Mesh(new THREE.CapsuleGeometry(3.2, 34, 8, lite ? 12 : 32), M.hull)); spine.rotation.x = Math.PI / 2; spine.scale.set(1, 0.55, 1); spine.position.set(0, 5.6, -8);
  const canopyGlass = add(new THREE.Mesh(new THREE.SphereGeometry(3.4, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2), M.glass)); canopyGlass.scale.set(1, 0.62, 2.6); canopyGlass.position.set(0, 6.9, -27);
  const frame = add(new THREE.Mesh(new THREE.TorusGeometry(3.42, 0.16, 8, 48, Math.PI), M.gold)); frame.rotation.y = Math.PI / 2; frame.scale.set(2.6, 0.62, 1); frame.position.set(0, 6.9, -27); canopyGlass.userData.frame = frame;
  if (!lite) for (const z of [-33, -27, -21]) { const rib = add(new THREE.Mesh(new THREE.TorusGeometry(3.42, 0.09, 6, 32, Math.PI), M.dark)); rib.scale.set(1, 0.62, 1); rib.position.set(0, 6.9, z); }

  // warp drive: two counter-rotating gold halo rings on struts, with a glowing inner band and field emitters
  const rings: THREE.Object3D[] = [];
  for (const [z, rr] of [[-2, 19], [24, 17]]) {
    const g = new THREE.Group(); g.position.z = z;
    g.add(new THREE.Mesh(new THREE.TorusGeometry(rr, 1.05, lite ? 8 : 20, lite ? 48 : 160), M.gold));
    g.add(new THREE.Mesh(new THREE.TorusGeometry(rr - 0.9, 0.32, 8, lite ? 48 : 160), M.warp));
    if (!lite) for (let k = 0; k < 24; k++) {
      const a = (k / 24) * Math.PI * 2, e = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.6, 2.6), M.dark);
      e.position.set(Math.cos(a) * (rr + 0.9), Math.sin(a) * (rr + 0.9), 0); e.rotation.z = a; g.add(e);
    }
    for (let k = 0; k < 4; k++) {
      const a = Math.PI / 4 + (k * Math.PI) / 2, l = rr - 6.5;
      const st = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.75, l, 10), M.steel);
      st.position.set(Math.cos(a) * (6.5 + l / 2), Math.sin(a) * (6.5 + l / 2) * 0.85, 0); st.rotation.z = a - Math.PI / 2; g.add(st);
    }
    add(g); rings.push(g);
  }

  // engines: three bells, hot cores, a glow and a jet each that scale with thrust
  const plumes: THREE.Object3D[] = [], cores: THREE.Mesh[] = [];
  for (const [x, y, s] of [[0, 2.2, 1.15], [-4.6, -1.6, 0.95], [4.6, -1.6, 0.95]]) {
    const b = add(new THREE.Mesh(bell(1.7 * s, 3.3 * s, 7 * s, lite ? 16 : 48), M.steel)); b.rotation.x = Math.PI / 2; b.position.set(x, y, 57);
    if (!lite) { const collar = add(new THREE.Mesh(new THREE.TorusGeometry(1.8 * s, 0.35, 8, 32), M.gold)); collar.position.set(x, y, 57.2); }
    const core = add(new THREE.Mesh(new THREE.CircleGeometry(2.9 * s, 32), M.glow)); core.position.set(x, y, 63.2 - (1 - s) * 2); cores.push(core);
    const pl = add(new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color: 0x8fd0ff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })));
    pl.position.set(x, y, 64.5); pl.scale.setScalar(10 * s); plumes.push(pl);
    const jet = add(new THREE.Mesh(new THREE.CylinderGeometry(0.2 * s, 2.2 * s, 18 * s, 24, 1, true), new THREE.MeshBasicMaterial({ map: JET, color: 0x9fd8ff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })));
    jet.rotation.x = Math.PI / 2; jet.position.set(x, y, 64 + 9 * s); jet.userData.jet = 18 * s; plumes.push(jet);
  }

  if (!lite) {
    // thruster quads, mast, dish, sensor blisters, keel, strobe
    const rcs = (x: number, y: number, z: number) => {
      const q = add(new THREE.Group()); q.position.set(x, y, z); q.add(new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.6, 1.6), M.dark));
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.45, 10, 1, true), M.steel); n.position.set(dx * 1.05, dy * 1.05, 0); n.rotation.z = dx ? -dx * Math.PI / 2 : dy < 0 ? Math.PI : 0; q.add(n); }
    };
    rcs(9.6, 3.0, -30); rcs(-9.6, 3.0, -30); rcs(8.8, 2.6, 46); rcs(-8.8, 2.6, 46);
    add(new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.2, 7, 8), M.steel)).position.set(0, 9.5, 8);
    const dish = add(new THREE.Mesh(new THREE.SphereGeometry(2.2, 32, 12, 0, Math.PI * 2, 0, 0.9), M.steel)); dish.position.set(0, 6.2, 16); dish.rotation.x = -0.9;
    for (const [x, z] of [[3.5, -12], [-3.5, -12], [5, 20], [-5, 20], [0, 34]]) { const bl = add(new THREE.Mesh(new THREE.SphereGeometry(1.1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), M.dark)); bl.position.set(x, 5.4, z); bl.scale.y = 0.5; }
    const strobe = add(new THREE.Mesh(new THREE.SphereGeometry(0.4, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }))); strobe.position.set(0, 13, 8); strobes.push(strobe);
    add(new THREE.Mesh(new THREE.BoxGeometry(0.8, 5, 30), M.dark)).position.set(0, -6.5, 30);
    // a console under the canopy, seen from the cockpit
    const desk = add(new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.3, 1.4), M.dark)); desk.position.set(0, 5.75, -31.2); desk.rotation.x = 0.3;
    for (const [x, c] of [[-1.15, 0x2a6fb0], [0, 0xd9b872], [1.15, 0x2a6fb0]] as const) {
      const screen = add(new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.55), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.55, toneMapped: false })));
      screen.position.set(x, 5.93, -31.15); screen.rotation.x = -Math.PI / 2 + 0.3;
    }
  }

  // the warp field: a faint gold bubble about the hull, seen only at speed
  const bubble = add(new THREE.Mesh(new THREE.SphereGeometry(48, 48, 24), new THREE.MeshBasicMaterial({ color: 0xf3dcaa, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, side: THREE.BackSide, depthWrite: false, toneMapped: false })));
  bubble.scale.set(0.7, 0.55, 1.7);

  return { group: ship, parts: { rings, plumes, cores, warpMat: M.warp, bubble, strobes, canopyGlass, mats: Object.values(M) } };
}

export interface Ship { root: THREE.Group; full: ShipParts; mid: ShipParts; glint: THREE.Sprite }

/** The ship at three levels of detail, sized in kilometres (the scene's unit). */
export function buildShip(env?: THREE.Texture): Ship {
  const full = build(false), mid = build(true);
  // far off, a glint of fixed size on screen (the LOD's distances are in the scene's km: the root is scaled to km)
  const glint = new THREE.Sprite(new THREE.SpriteMaterial({ map: GLOW, color: 0xffeed0, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: false }));
  glint.scale.setScalar(0.03 * 1000);
  const lod = new THREE.LOD();
  lod.addLevel(full.group, 0); lod.addLevel(mid.group, 2.5); lod.addLevel(glint, 25);
  for (const p of [full, mid]) for (const m of p.parts.mats) if (env && m instanceof THREE.MeshPhysicalMaterial) { m.envMap = env; m.envMapIntensity = 0.9; }
  const root = new THREE.Group(); root.add(lod); root.scale.setScalar(0.001);   // metres to km
  root.name = 'Lumen LX-01';
  return { root, full: full.parts, mid: mid.parts, glint };
}

/** Spin the warp rings and scale the glow with the drive level (0 to 1) and thrust (0 to 1); `bubble` shows the gold field about the hull. */
export function animateShip(s: Ship, t: number, warp: number, thrust: number, still = false, bubble = true) {
  for (const p of [s.full, s.mid]) {
    const spin = still ? 0.15 : 0.3 + warp * 2.4;
    p.rings[0].rotation.z = t * spin; p.rings[1].rotation.z = -t * spin;
    p.warpMat.opacity = 0.25 + warp * 0.75; p.warpMat.color.setHSL(0.11, 1, 0.5 + warp * 0.35);
    for (const pl of p.plumes) {
      (pl as THREE.Mesh).visible = thrust > 0.01;
      ((pl as THREE.Mesh).material as THREE.Material).opacity = 0.2 + thrust * 0.8;
      if (pl.userData.jet) pl.scale.set(1, 0.3 + thrust * 1.3, 1);
    }
    for (const c of p.cores) (c.material as THREE.MeshBasicMaterial).color.setRGB(0.03 + thrust * 0.24, 0.06 + thrust * 0.54, 0.1 + thrust * 0.85);
    p.bubble.visible = bubble; (p.bubble.material as THREE.MeshBasicMaterial).opacity = warp * 0.06;
    for (const st of p.strobes) st.visible = (t % 1.2) < 0.08;
  }
}
