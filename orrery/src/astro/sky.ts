// The true-scale 3D solar system. One scene unit is one kilometre. Positions are worked out in double precision
// and the world is drawn relative to the body in focus (a floating origin), so a 10 km moon beside Saturn and the
// orbit of Sedna, 900 au out, both render without jitter. Markers and labels are drawn on a 2D canvas above.
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { type Body, type Kind, type Track, DATA, byId, val, TEXTURE, AU } from './data';
import { type V3, POLE, helioPos, orbitPath, enginePath, jdOf, trackPos, TDB_UT } from './orbits';

const D2R = Math.PI / 180;
const EPS = 23.4392911 * D2R;
function poleVec(id: string): THREE.Vector3 {
  const p = POLE[id] ?? [270, 66.56];
  const a = p[0] * D2R, d = p[1] * D2R;
  const x = Math.cos(d) * Math.cos(a), y = Math.cos(d) * Math.sin(a), z = Math.sin(d);
  // equatorial -> ecliptic, then ecliptic (x, y, z) -> scene (x, z, -y) so the ecliptic is the scene's floor
  const ye = y * Math.cos(EPS) + z * Math.sin(EPS), ze = -y * Math.sin(EPS) + z * Math.cos(EPS);
  return new THREE.Vector3(x, ze, -ye).normalize();
}
const toScene = (v: V3, out: THREE.Vector3) => out.set(v[0], v[2], -v[1]);
/** Moons that turn once per orbit, so one face is always towards their planet (its prime meridian, by definition). */
const LOCKED = new Set(['moon', 'phobos', 'deimos', 'io', 'europa', 'ganymede', 'callisto', 'amalthea', 'mimas', 'enceladus', 'tethys',
  'dione', 'rhea', 'titan', 'iapetus', 'miranda', 'ariel', 'umbriel', 'titania', 'oberon', 'triton', 'proteus']);
/** Pairs locked to each other: Pluto and Charon face one another. */
const FACES: Record<string, string> = { pluto: 'charon', charon: 'pluto' };
const qInv = new THREE.Quaternion();

export const GROUPS: { id: string; label: string; kinds: Kind[] }[] = [
  { id: 'planets', label: 'Planets', kinds: ['star', 'planet'] },
  { id: 'dwarfs', label: 'Dwarf planets', kinds: ['dwarf'] },
  { id: 'moons', label: 'Moons', kinds: ['moon'] },
  { id: 'asteroids', label: 'Asteroids', kinds: ['asteroid'] },
  { id: 'comets', label: 'Comets', kinds: ['comet', 'interstellar'] },
  { id: 'distant', label: 'Centaurs & TNOs', kinds: ['centaur', 'tno'] },
  { id: 'craft', label: 'Spacecraft', kinds: ['craft'] },
];
const groupOf = (k: Kind) => GROUPS.find((g) => g.kinds.includes(k))!.id;
/** The kinds of line in the sky, each switched on and off on its own: an orbit per group of bodies, spacecraft
 *  paths (with their close passes) and the loops of craft in orbit. A chosen body's lines show whatever is off. */
export const LINES: { id: string; label: string }[] = [
  { id: 'planets', label: 'Planet orbits' }, { id: 'dwarfs', label: 'Dwarf planet orbits' }, { id: 'moons', label: 'Moon orbits' },
  { id: 'asteroids', label: 'Asteroid orbits' }, { id: 'comets', label: 'Comet orbits' }, { id: 'distant', label: 'Centaur & TNO orbits' },
  { id: 'craft', label: 'Spacecraft paths' }, { id: 'loops', label: 'Spacecraft orbits (loops)' },
];
/** Names shown at first: planets, dwarf planets and moons (small moons are named only clear of their planet); the
 *  crowded asteroid, comet, distant-body and spacecraft names start off. A chosen body is always named. */
export const NAMES_DEFAULT = ['planets', 'dwarfs', 'moons'];
/** On at first: only the planets' and dwarf planets' orbits, so the sky starts uncluttered. */
export const LINES_DEFAULT = ['planets', 'dwarfs'];
const PRIORITY: Record<Kind, number> = { star: 0, planet: 1, dwarf: 2, moon: 4, tno: 3, centaur: 3, asteroid: 3, comet: 3, interstellar: 3, craft: 3 };

interface Obj {
  b: Body; pos: V3; rel: THREE.Vector3; r?: number; mesh?: THREE.Object3D; spin?: THREE.Object3D; line?: THREE.Line;
  lineSize: number; screen?: { x: number; y: number; rpx: number; vis: boolean };
  lineT?: Float64Array;   // spacecraft: the time of each vertex of the path, so only the path flown so far is drawn
  fly?: { body: string; line: THREE.Line; t: Float64Array; from: number; to: number }[];   // spacecraft: close passes, drawn about the body
  orb?: { body: string; line: THREE.Line; t: Float64Array; from: number; to: number; trail: number }[];   // spacecraft: years in orbit, drawn about the planet
}
/** How much of a craft's path in orbit is drawn behind it: enough for a loop or more of Juno's 53-day orbits. */
const ORBIT_TRAIL = 60;
/** Draw a path up to the vertex before `count`, then on to `tip` (where the craft is now, in the line's frame), so the
 *  line ends at the craft rather than at the last sample: the vertex borrowed for the tip is put back the next time. */
function drawTo(line: THREE.Line, count: number, tip: THREE.Vector3, start = 0) {
  const a = line.geometry.attributes.position as THREE.BufferAttribute, u = line.userData as { k?: number; x?: number; y?: number; z?: number };
  if (u.k !== undefined) { a.setXYZ(u.k, u.x!, u.y!, u.z!); u.k = undefined; }
  if (count > 0 && count < a.count) {
    u.k = count; u.x = a.getX(count); u.y = a.getY(count); u.z = a.getZ(count);
    a.setXYZ(count, tip.x - line.position.x, tip.y - line.position.y, tip.z - line.position.z);
    count++;
  }
  a.needsUpdate = true;
  line.geometry.setDrawRange(start, Math.max(0, count - start));
}
/** The index of the first time in a sorted list after jd. */
function after(t: Float64Array, jd: number) {
  let lo = 0, hi = t.length;
  while (lo < hi) { const m = (lo + hi) >> 1; if (t[m] <= jd) lo = m + 1; else hi = m; }
  return lo;
}

/** A path drawn as the cubic through a track's samples, `sub` pieces per span, with the time (JD, UT) of each vertex. */
function trackLine(t: Track, sub: number): { pos: Float32Array; times: Float64Array; size: number } {
  const n = t.jd.length, pos: number[] = [], times: number[] = [], v = new THREE.Vector3();
  let size = 0;
  for (let k = 0; k < n; k++) {
    const steps = k < n - 1 ? sub : 1;
    for (let q = 0; q < steps; q++) {
      const jd = k < n - 1 ? t.jd[k] + ((t.jd[k + 1] - t.jd[k]) * q) / sub : t.jd[k];
      const p = trackPos(t, jd);
      toScene(p, v); pos.push(v.x, v.y, v.z); times.push(jd - TDB_UT / 86400); size = Math.max(size, Math.hypot(p[0], p[1], p[2]));
    }
  }
  return { pos: new Float32Array(pos), times: Float64Array.from(times), size };
}

export interface SkyOptions { onSelect: (id: string) => void; onFrame?: (s: Sky) => void }

export class Sky {
  renderer: THREE.WebGLRenderer; scene = new THREE.Scene(); camera: THREE.PerspectiveCamera; controls: OrbitControls;
  overlay: HTMLCanvasElement; ctx: CanvasRenderingContext2D;
  objs: Obj[] = []; byObj = new Map<string, Obj>();
  focus = 'sun'; private focusPos: V3 = [0, 0, 0];
  private fly?: { from: string; fromPos: V3; to: string; t0: number; d0: number; d1: number; dur: number };
  time = Date.now(); rate = 1; paused = false; private last = performance.now();
  trueSize = true; show = new Set(GROUPS.map((g) => g.id)); lines = new Set(LINES_DEFAULT); names = new Set(NAMES_DEFAULT);
  selected?: string; private hover?: string; private placed: { id: string; x: number; y: number }[] = [];
  private sunLight = new THREE.PointLight(0xffffff, 3.2, 0, 0); private lineJd = 0;
  private jd = 0;
  stars: THREE.Mesh; private tint = '';
  /** While the ship is flown, it runs each frame and its position becomes the origin of the view. */
  pilot?: { active: boolean; step(dt: number): V3 }; private loader = new THREE.TextureLoader(); private texBase: URL;

  constructor(host: HTMLElement, private opt: SkyOptions) {
    this.texBase = new URL('textures/', document.baseURI);
    this.renderer = new THREE.WebGLRenderer({ antialias: true, logarithmicDepthBuffer: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    host.appendChild(this.renderer.domElement);
    this.overlay = document.createElement('canvas'); this.overlay.className = 'sky-overlay'; host.appendChild(this.overlay);
    this.ctx = this.overlay.getContext('2d')!;
    this.camera = new THREE.PerspectiveCamera(45, 1, 1e-3, 1e14);
    this.camera.position.set(0, 3.2e8, 7.5e8);
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    Object.assign(this.controls, { enableDamping: true, dampingFactor: 0.08, enablePan: false, zoomSpeed: 1.4, rotateSpeed: 0.6, maxDistance: 2.5e11 });
    this.scene.add(new THREE.AmbientLight(0xffffff, 0.06), this.sunLight);
    const stars = this.loader.load(new URL('milkyway.jpg', this.texBase).href); stars.colorSpace = THREE.SRGBColorSpace;
    this.stars = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), new THREE.MeshBasicMaterial({ map: stars, side: THREE.BackSide, depthWrite: false, color: 0x6a6a6a }));
    this.stars.renderOrder = -1; this.scene.add(this.stars);
    for (const b of DATA.bodies) this.add(b);
    this.buildOrbits(jdOf(new Date(this.time)));
    this.resize(); addEventListener('resize', () => this.resize());
    this.pointer();
    this.renderer.setAnimationLoop(() => this.frame());
  }

  private add(b: Body) {
    const r = val(b, 'r');
    const o: Obj = { b, pos: [0, 0, 0], rel: new THREE.Vector3(), r, lineSize: 0 };
    if (r) {
      const tex = TEXTURE[b.id];
      const detail = b.kind === 'star' || b.kind === 'planet' ? 64 : r > 100 ? 32 : 16;
      const geo = new THREE.SphereGeometry(r, detail, detail / 2);
      let mat: THREE.Material;
      if (b.id === 'sun') {
        const t = this.loader.load(new URL(tex, this.texBase).href); t.colorSpace = THREE.SRGBColorSpace;
        mat = new THREE.MeshBasicMaterial({ map: t, color: 0xfff4e0 });
      } else if (tex) {
        const t = this.loader.load(new URL(tex, this.texBase).href); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
        mat = new THREE.MeshLambertMaterial({ map: t });
      } else {
        const icy = (val(b, 'rho') ?? 2) < 1.7 || b.kind === 'tno' || b.kind === 'comet';
        const t = this.loader.load(new URL(icy ? 'ice.jpg' : 'rock.jpg', this.texBase).href); t.colorSpace = THREE.SRGBColorSpace;
        const alb = val(b, 'alb');
        const g = alb ? Math.min(1, 0.25 + alb * 1.2) : 0.75;
        mat = new THREE.MeshLambertMaterial({ map: t, color: new THREE.Color(g, g, g) });
      }
      const spin = new THREE.Mesh(geo, mat);
      const holder = new THREE.Group(); holder.add(spin);
      // turn the body so its rotation axis points at its pole; the texture's north is +y
      holder.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), poleVec(b.id));
      if (b.id === 'saturn') {
        const inner = 74500, outer = 140220;
        const rg = new THREE.RingGeometry(inner, outer, 160, 1);
        const uv = rg.attributes.uv as THREE.BufferAttribute, pos = rg.attributes.position as THREE.BufferAttribute;
        for (let k = 0; k < pos.count; k++) { const d = Math.hypot(pos.getX(k), pos.getY(k)); uv.setXY(k, (d - inner) / (outer - inner), 0.5); }
        const t = this.loader.load(new URL('saturn_ring.png', this.texBase).href); t.colorSpace = THREE.SRGBColorSpace;
        const ring = new THREE.Mesh(rg, new THREE.MeshBasicMaterial({ map: t, transparent: true, side: THREE.DoubleSide, opacity: 0.95, depthWrite: false }));
        ring.rotation.x = -Math.PI / 2; holder.add(ring);
      }
      if (b.id === 'sun') {
        const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow(), color: 0xffe7b0, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
        halo.scale.setScalar(r * 9); holder.add(halo);
      }
      o.mesh = holder; o.spin = spin; this.scene.add(holder);
    }
    this.objs.push(o); this.byObj.set(b.id, o);
  }

  /** Spacecraft, once their paths have loaded: a marker each and the path flown, drawn as the cubic between samples. */
  addCraft(list: Body[]) {
    for (const b of list) {
      if (this.byObj.has(b.id)) continue;
      this.add(b);
      const o = this.byObj.get(b.id)!;
      const mk = (pos: Float32Array) => this.mkLine(pos);
      const main = trackLine(b.craft!.track, 4);
      o.line = mk(main.pos); o.lineSize = main.size; o.lineT = main.times;
      // close passes: drawn about the body, in kilometres from it, so they hold steady however close the view
      o.fly = b.craft!.flybys.map((f) => {
        const l = trackLine(f.track, 48);
        return { body: f.body, line: mk(l.pos), t: l.times, from: l.times[0], to: l.times[l.times.length - 1] };
      });
    }
  }

  private mkLine(pos: Float32Array) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const l = new THREE.Line(g, new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.3, depthWrite: false }));
    l.frustumCulled = false; this.scene.add(l); return l;
  }

  /** Paths in orbit about a planet, once their file has loaded: drawn about the planet, in km from it. */
  addOrbits(list: Body[]) {
    for (const b of list) {
      const o = this.byObj.get(b.id); if (!o) continue;
      o.orb = b.craft!.orbits.map((x) => {
        const l = trackLine(x.track, 6);
        // the last 60 days of loops, or the last ten where they are short (MESSENGER went round Mercury twice a day)
        const t = x.track, r = (k: number) => Math.hypot(t.p[k * 3], t.p[k * 3 + 1], t.p[k * 3 + 2]);
        let loops = 0;
        for (let k = 1; k < t.jd.length - 1; k++) if (r(k) < r(k - 1) && r(k) <= r(k + 1)) loops++;
        const trail = Math.min(ORBIT_TRAIL, Math.max(1, (10 * (t.to - t.from)) / Math.max(1, loops)));
        return { body: x.body, line: this.mkLine(l.pos), t: l.times, from: l.times[0], to: l.times[l.times.length - 1], trail };
      });
    }
  }

  /** Whether a spacecraft is flying at the time shown: launched, and within the path Horizons holds. */
  private active(o: Obj) {
    const c = o.b.craft; if (!c) return true;
    return this.jd >= c.track.jd[0] && this.jd <= c.track.to;
  }

  private buildOrbits(jd: number) {
    this.lineJd = jd;
    for (const o of this.objs) {
      const b = o.b; if (b.id === 'sun') continue;
      let pts: V3[] | undefined;
      const parent = byId.get(b.parent ?? 'sun')!;
      const P = val(b, 'P');
      if ((b.kind === 'planet' || b.id === 'pluto') && P) pts = enginePath(b, jd, P, parent, (id) => byId.get(id), b.id === 'pluto' ? 720 : 360);
      else if (b.orb) pts = orbitPath(b.orb, jd, b.parent, b.kind === 'moon' ? 128 : 360, 120);
      if (!pts) continue;
      const arr = new Float32Array(pts.length * 3); const v = new THREE.Vector3();
      let size = 0;
      pts.forEach((p, k) => { toScene(p, v); arr.set([v.x, v.y, v.z], k * 3); size = Math.max(size, Math.hypot(p[0], p[1], p[2])); });
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(arr, 3));
      const m = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.2, depthWrite: false });
      if (o.line) { this.scene.remove(o.line); o.line.geometry.dispose(); }
      o.line = new THREE.Line(g, m); o.line.frustumCulled = false; o.lineSize = size; this.scene.add(o.line);
    }
  }

  private resize() {
    const w = innerWidth, h = innerHeight;
    this.renderer.setSize(w, h); this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
    const dpr = Math.min(devicePixelRatio, 2);
    this.overlay.width = w * dpr; this.overlay.height = h * dpr; this.overlay.style.width = w + 'px'; this.overlay.style.height = h + 'px';
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  /** Pixels per kilometre at a distance of one kilometre: screen size of a thing = this × size / distance. */
  get pxPerRad() { return innerHeight / 2 / Math.tan((this.camera.fov * D2R) / 2); }

  /** Fly to a body and keep it in the middle. */
  goTo(id: string, instant = false, distance?: number) {
    const o = this.byObj.get(id); if (!o) return;
    const r = o.r ?? 0;
    const kids = DATA.bodies.filter((x) => x.parent === id && x.orb?.a).map((x) => x.orb!.a!);
    const sys = id === 'sun' ? 6e9 : kids.length ? Math.min(...kids.slice(0, 8).sort((a, b) => b - a)) * 1.6 : 0;
    const want = distance ?? Math.max(r * 4.5, Math.min(sys || Infinity, r * 60), r ? 0 : o.b.kind === 'moon' ? 2e4 : 4e6);
    const d0 = this.camera.position.length();
    if (instant) { this.focus = id; this.camera.position.setLength(want); this.fly = undefined; return; }
    this.fly = { from: this.focus, fromPos: [...this.focusPos], to: id, t0: performance.now(), d0, d1: want, dur: 1900 };
    this.focus = id;
  }

  setTime(ms: number) { this.time = ms; }

  /** Stop drawing while another full-screen view covers the sky (the clock keeps its place), and start again. */
  sleep(on: boolean) {
    if (on) this.renderer.setAnimationLoop(null);
    else { this.last = performance.now(); this.renderer.setAnimationLoop(() => this.frame()); }
  }

  private frame() {
    const now = performance.now(), dt = Math.min(0.25, (now - this.last) / 1000); this.last = now;
    if (!this.paused) this.time += dt * 1000 * this.rate;
    const jd = jdOf(new Date(this.time)); this.jd = jd;
    if (Math.abs(jd - this.lineJd) > 730) this.buildOrbits(jd);
    const lookup = (id: string) => byId.get(id);
    for (const o of this.objs) o.pos = helioPos(o.b, jd, lookup);

    // the focus, gliding during a flight; or the ship, while it is flown
    const target = this.byObj.get(this.focus)!.pos;
    if (this.pilot?.active) { this.fly = undefined; this.focusPos = this.pilot.step(dt); }
    else if (this.fly) {
      const k = Math.min(1, (now - this.fly.t0) / this.fly.dur), e = k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2;
      const from = this.byObj.get(this.fly.from)?.pos ?? this.fly.fromPos;
      this.focusPos = [from[0] + (target[0] - from[0]) * e, from[1] + (target[1] - from[1]) * e, from[2] + (target[2] - from[2]) * e];
      const d = Math.exp(Math.log(this.fly.d0) + (Math.log(this.fly.d1) - Math.log(this.fly.d0)) * e);
      this.camera.position.setLength(d);
      if (k >= 1) this.fly = undefined;
    } else this.focusPos = target;
    if (!this.pilot?.active) {
      const fo = this.byObj.get(this.focus)!;
      this.controls.minDistance = (fo.r ?? 1) * 1.05;
      this.controls.update();
    }

    const camD = this.camera.position.length(), px = this.pxPerRad, camPos = this.camera.position;
    const tmp = new THREE.Vector3();
    for (const o of this.objs) {
      toScene([o.pos[0] - this.focusPos[0], o.pos[1] - this.focusPos[1], o.pos[2] - this.focusPos[2]], o.rel);
      const vis = this.show.has(groupOf(o.b.kind));
      if (o.mesh) {
        o.mesh.position.copy(o.rel); o.mesh.visible = vis;
        const d = Math.max(1e-6, tmp.copy(o.rel).sub(camPos).length());
        const s = this.trueSize ? 1 : Math.max(1, (3.5 * d) / px / o.r!);
        o.mesh.scale.setScalar(s);
        const rot = val(o.b, 'rot');
        const face = FACES[o.b.id] ?? (LOCKED.has(o.b.id) ? o.b.parent : undefined), to = face && this.byObj.get(face);
        if (to && o.spin) {
          // a tidally locked moon keeps its prime meridian (the middle of its map) towards its planet: turn the
          // direction of the planet into the body's own frame and point the map's middle (+x) at it
          toScene([to.pos[0] - o.pos[0], to.pos[1] - o.pos[1], to.pos[2] - o.pos[2]], tmp).applyQuaternion(qInv.copy(o.mesh.quaternion).invert());
          o.spin.rotation.y = Math.atan2(-tmp.z, tmp.x);
        } else if (rot && o.spin) o.spin.rotation.y = ((this.time / 3.6e6 / rot) % 1) * 2 * Math.PI;
      }
      if (o.line) {
        const par = this.byObj.get(o.b.parent ?? 'sun')!;
        o.line.position.copy(par.rel);
        const d = Math.max(1, tmp.copy(par.rel).sub(camPos).length());
        const sizePx = (o.lineSize / d) * px;
        const isSel = this.selected === o.b.id;
        const groupOn = vis && (isSel || this.lines.has(groupOf(o.b.kind)));
        // an orbit far larger than the screen only crosses it as stray straight lines: leave it out unless chosen
        // a spacecraft's long path is left out close in, where a flyby's own path (below) takes over
        o.line.visible = groupOn && ((sizePx > 6 && sizePx < innerHeight * (o.lineT && isSel ? 40 : 5)) || (isSel && !o.lineT));
        if (o.lineT) {
          // a spacecraft's path is drawn up to where it is now
          let lo = 0, hi = o.lineT.length;
          while (lo < hi) { const m = (lo + hi) >> 1; if (o.lineT[m] <= jd) lo = m + 1; else hi = m; }
          drawTo(o.line, lo, o.rel);
          if (lo < 1) o.line.visible = false;
          // during a close pass its own path, drawn about the body, replaces the long one
          if (o.fly?.some((f) => jd > f.from && jd < f.to)) o.line.visible = false;
        }
        for (const f of o.fly ?? []) {
          const inWin = groupOn && jd >= f.from && jd <= f.to + 30;   // a pass stays drawn for a month after
          f.line.visible = inWin;
          if (!inWin) continue;
          f.line.position.copy(this.byObj.get(f.body)!.rel);
          let lo = 0, hi = f.t.length;
          while (lo < hi) { const m = (lo + hi) >> 1; if (f.t[m] <= jd) lo = m + 1; else hi = m; }
          drawTo(f.line, lo, o.rel);
          (f.line.material as THREE.LineBasicMaterial).opacity = isSel ? 0.85 : 0.45;
        }
        // in orbit about a planet: the last few loops, drawn about the planet up to the craft
        for (const f of o.orb ?? []) {
          const inWin = vis && (isSel || this.lines.has('loops')) && jd >= f.from && jd <= f.to + 1;
          f.line.visible = inWin;
          if (!inWin) continue;
          const planet = this.byObj.get(f.body)!;
          f.line.position.copy(planet.rel);
          drawTo(f.line, after(f.t, jd), o.rel, after(f.t, jd - f.trail));
          // near the planet the daily path only cuts across the loops: leave it to this one
          if (o.line && tmp.copy(planet.rel).sub(camPos).length() < 3e8) o.line.visible = false;
          (f.line.material as THREE.LineBasicMaterial).opacity = isSel ? 0.7 : 0.3;
        }
        const base = o.b.kind === 'planet' ? 0.32 : o.b.kind === 'craft' ? 0.34 : o.b.kind === 'moon' ? (o.r ? 0.22 : 0.07) : 0.16;
        (o.line.material as THREE.LineBasicMaterial).opacity = isSel ? 0.8 : base * Math.min(1, (sizePx - 6) / 40);
      }
    }
    // the Sun's light sits at the Sun; the star sphere rides with the camera
    this.sunLight.position.copy(this.byObj.get('sun')!.rel);
    this.stars.position.copy(camPos); this.stars.scale.setScalar(Math.max(1e3, camD * 50));
    this.renderer.render(this.scene, this.camera);
    this.draw();
    this.opt.onFrame?.(this);
  }

  /** Markers and labels, decluttered: a body is marked only where it does not crowd a more important one. */
  private draw() {
    const c = this.ctx, w = innerWidth, h = innerHeight, px = this.pxPerRad;
    c.clearRect(0, 0, w, h);
    const ink = getComputedStyle(document.documentElement).getPropertyValue('--ink').trim() || '#fff';
    const tint = getComputedStyle(document.documentElement).getPropertyValue('--sky-tint').trim();
    if (tint && tint !== this.tint) { this.tint = tint; (this.stars.material as THREE.MeshBasicMaterial).color.set(tint); }
    const v = new THREE.Vector3(), camPos = this.camera.position;
    const list: { o: Obj; x: number; y: number; rpx: number; pr: number }[] = [];
    for (const o of this.objs) {
      o.screen = undefined;
      if (!this.show.has(groupOf(o.b.kind)) || !this.active(o)) continue;
      v.copy(o.rel).project(this.camera);
      if (v.z > 1 || v.z < -1) continue;
      const x = (v.x * 0.5 + 0.5) * w, y = (-v.y * 0.5 + 0.5) * h;
      if (x < -50 || y < -50 || x > w + 50 || y > h + 50) continue;
      const d = v.copy(o.rel).sub(camPos).length();
      const scale = o.mesh ? o.mesh.scale.x : 1;
      const rpx = o.r ? (o.r * scale * px) / d : 0;
      let pr = PRIORITY[o.b.kind];
      if (o.b.kind === 'moon' && (o.r ?? 0) > 500) pr = 2.5;
      if (o.b.id === this.selected || o.b.id === this.focus) pr = -1;
      list.push({ o, x, y, rpx, pr });
    }
    list.sort((a, b) => a.pr - b.pr || b.rpx - a.rpx);
    const dots: { x: number; y: number }[] = [], boxes: [number, number, number, number][] = [];
    // names never sit under the glass panels (header, layers, clock, data sheet), where they would show through as clutter
    const panels: [number, number, number, number][] = [];
    for (const el of document.querySelectorAll<HTMLElement>('.surface')) {
      if (!el.offsetParent && getComputedStyle(el).position !== 'fixed') continue;
      const r = el.getBoundingClientRect();
      if (r.width && r.height) panels.push([r.left, r.top, r.right, r.bottom]);
    }
    this.placed = [];
    c.font = '500 11.5px Inter, system-ui, sans-serif'; c.textBaseline = 'middle';
    for (const it of list) {
      const { o, x, y, rpx } = it;
      // a moon is marked once it stands clear of its planet on screen
      if (o.b.kind === 'moon') {
        const p = this.byObj.get(o.b.parent!)!.screen;
        if (p && Math.hypot(p.x - x, p.y - y) < Math.max(10, p.rpx + 6) && it.pr >= 0) continue;
      }
      if (it.pr >= 0 && dots.some((d) => Math.hypot(d.x - x, d.y - y) < 7)) continue;
      dots.push({ x, y });
      o.screen = { x, y, rpx, vis: true };
      this.placed.push({ id: o.b.id, x, y });
      const strong = o.b.id === this.selected || o.b.id === this.hover;
      c.globalAlpha = strong ? 1 : o.b.kind === 'moon' || it.pr >= 3 ? 0.72 : 0.92;
      c.strokeStyle = ink; c.fillStyle = ink; c.lineWidth = 1.2;
      if (rpx < 3) mark(c, o.b.kind, x, y);
      if (strong && rpx < 60) { c.lineWidth = 1; c.beginPath(); c.arc(x, y, Math.max(7, rpx + 5), 0, 7); c.stroke(); }
      if (!this.names.has(groupOf(o.b.kind)) && !strong) continue;
      // the many small moons known only as points of light are named once they stand well clear of their planet
      if (!strong && o.b.kind === 'moon' && !o.r) {
        const p = this.byObj.get(o.b.parent!)!.screen;
        if (p && Math.hypot(p.x - x, p.y - y) - p.rpx < 140) continue;
      }
      const label = o.b.name, tw = c.measureText(label).width;
      const lx = x + Math.max(7, rpx + 5), box: [number, number, number, number] = [lx - 2, y - 8, lx + tw + 2, y + 8];
      const hits = (b: [number, number, number, number]) => box[0] < b[2] && box[2] > b[0] && box[1] < b[3] && box[3] > b[1];
      if (panels.some(hits) || (!strong && boxes.some(hits))) continue;
      boxes.push(box);
      c.shadowColor = 'rgba(0,0,0,.9)'; c.shadowBlur = 4;
      c.fillText(label, lx, y); c.shadowBlur = 0;
    }
    c.globalAlpha = 1;
  }

  private pointer() {
    const el = this.renderer.domElement;
    let down: { x: number; y: number; t: number } | undefined;
    const pick = (e: PointerEvent) => {
      let best: string | undefined, bd = 16;
      for (const p of this.placed) { const d = Math.hypot(p.x - e.clientX, p.y - e.clientY); if (d < bd) { bd = d; best = p.id; } }
      return best;
    };
    el.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY, t: performance.now() }; this.fly = undefined; });
    el.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') { this.hover = pick(e); el.style.cursor = this.hover ? 'pointer' : 'grab'; } });
    el.addEventListener('pointerup', (e) => {
      if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6 || performance.now() - down.t > 600) return;
      const id = pick(e); if (id) this.opt.onSelect(id);
    });
  }

  /** The point the view is drawn about (heliocentric km): the body in focus, or the ship. */
  get origin(): V3 { return [...this.focusPos]; }

  /** The camera's distance from the body in focus, in km. */
  get viewDistance() { return this.camera.position.length(); }
}

/** A small mark whose shape says what kind of body it is, so identity never rests on colour. */
function mark(c: CanvasRenderingContext2D, k: Kind, x: number, y: number) {
  c.beginPath();
  switch (k) {
    case 'star': case 'planet': c.arc(x, y, 3.2, 0, 7); c.fill(); break;
    case 'dwarf': c.arc(x, y, 3, 0, 7); c.stroke(); c.beginPath(); c.arc(x, y, 1.2, 0, 7); c.fill(); break;
    case 'moon': c.arc(x, y, 1.8, 0, 7); c.fill(); break;
    case 'asteroid': c.moveTo(x, y - 3); c.lineTo(x + 3, y); c.lineTo(x, y + 3); c.lineTo(x - 3, y); c.closePath(); c.fill(); break;
    case 'craft': c.moveTo(x - 3.5, y); c.lineTo(x + 3.5, y); c.moveTo(x, y - 3.5); c.lineTo(x, y + 3.5); c.stroke(); break;
    case 'comet': case 'interstellar': c.moveTo(x, y - 3.4); c.lineTo(x + 3, y + 2.4); c.lineTo(x - 3, y + 2.4); c.closePath(); c.stroke(); break;
    default: c.rect(x - 2.5, y - 2.5, 5, 5); c.stroke();
  }
}

function glow(): THREE.Texture {
  const s = 128, cv = document.createElement('canvas'); cv.width = cv.height = s;
  const g = cv.getContext('2d')!, gr = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  gr.addColorStop(0, 'rgba(255,255,255,.55)'); gr.addColorStop(0.2, 'rgba(255,240,210,.18)'); gr.addColorStop(1, 'rgba(255,240,210,0)');
  g.fillStyle = gr; g.fillRect(0, 0, s, s);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export { AU };
