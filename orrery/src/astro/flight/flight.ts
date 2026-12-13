// Flying the Lumen through the true-scale solar system. The ship becomes the floating origin, so a 128 m hull and a
// planet 400 million km away render together without jitter. Each frame: steer, ease the speed along the log scale,
// hold it under the braking limit for whatever lies ahead, sweep the path for collisions, move, and keep the ship's
// place relative to the nearest world, so a parked ship rides along with it.
import * as THREE from 'three';
import type { Sky } from '../sky';
import { poleEcl, type V3 } from '../orbits';
import { byId } from '../data';
import { buildShip, animateShip, type Ship } from './ship-model';
import { WarpFx } from './warp-fx';
import { Hud, type HudState } from './hud';
import { Input } from './input';
import { RelativityFx } from './relativity-fx';
import { betaView, clockRate, inWarp, Clocks } from './relativity';
import {
  Runner, byMission, CATS, CRAFT_R, setSaturnPole, loadRecords, saveRecords, merge, better, fmtBest, totalStars, rankOf, MAX_STARS, type World,
} from './missions';
import {
  C, VMAX, speedOf, throttleOf, stepGear, easeSpeed, speedCap, sweep, clearance, arrived, cruiseFor, eta, standoff, TAU,
  fmtDur, fmtDist, type Obstacle,
} from './physics';

const toScene = (v: V3, out = new THREE.Vector3()) => out.set(v[0], v[2], -v[1]);
const fromScene = (s: THREE.Vector3): V3 => [s.x, -s.z, s.y];
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const len = (a: V3) => Math.hypot(a[0], a[1], a[2]);
const scale = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];

/** Bodies the Tab key steps through: the Sun, planets, dwarf planets and the larger moons. */
const TAB_KINDS = new Set(['star', 'planet', 'dwarf']);
const STEER_RATE = 0.9, TURN_RATE = 1.6;   // radians a second: by hand, and on the autopilot

setSaturnPole(poleEcl('saturn'));

export interface FlightOptions { onLeave: () => void; onTarget?: (id?: string) => void }

export class Flight {
  active = false;
  pos: V3 = [0, 0, 0]; q = new THREE.Quaternion(); v = 0; u = 0;
  anchor = 'sun'; private off: V3 = [0, 0, 0];
  target?: string; auto: HudState['auto'] = 'off'; view: 'chase' | 'cockpit' = 'chase';
  private ship: Ship; private fx = new WarpFx(); private hud: Hud; private input?: Input;
  private camOff = new THREE.Vector3(); private bank = 0; private hudAt = 0; private note?: string; private noteT = 0; private t0 = performance.now();
  private still = matchMedia('(prefers-reduced-motion: reduce)');
  private saved?: { near: number; fov: number }; private cruiseV = 0;
  /** Relativity mode: off by default, remembered between visits. relB is the β the sky is drawn for, eased so the
   *  sky settles rather than snaps when the mode is switched or the speed jumps. */
  /** The mission being flown, if any; its target is the ship's target. */
  mission?: Runner; private missionDone = false;
  /** Warp effects (the star streaks and the gold bubble about the hull): off by default for a clean view, remembered. */
  warpFx = false;
  rel = false; private relB = 0; private relFx: RelativityFx; private clocks = new Clocks();

  constructor(private sky: Sky, private opt: FlightOptions) {
    const stars = (sky.stars.material as THREE.MeshBasicMaterial).map;
    let env: THREE.Texture | undefined;
    try { if (stars?.image) env = new THREE.PMREMGenerator(sky.renderer).fromEquirectangular(stars).texture; } catch { /* no reflections */ }
    this.ship = buildShip(env);
    this.relFx = new RelativityFx(sky.stars);
    try { this.rel = localStorage.getItem('lumen.relativity') === '1'; this.warpFx = localStorage.getItem('lumen.warpfx') === '1'; } catch { /* private mode */ }
    this.ship.root.visible = false; this.fx.group.visible = false;
    sky.scene.add(this.ship.root, this.fx.group);
    this.hud = new Hud({
      view: (v) => this.setView(v), autopilot: () => this.toggleAuto(), brake: () => this.brake(), leave: () => this.leave(), relativity: () => this.toggleRel(), warp: () => this.toggleWarp(),
      retry: () => { if (this.mission) this.startMission(this.mission.def.id); },
      free: () => this.endMission(),
      stick: (x, y) => this.input?.setStick(x, y), throttle: (u) => { this.u = u; this.handBack(); },
    });
  }

  // ---------------------------------------------------------------- entering and leaving

  /** Take the helm where the camera is, facing what it faces; with a target, set off for it on the autopilot. */
  enter(target?: string) {
    if (this.active) { if (target) { this.setTarget(target); this.auto = 'turn'; } return; }
    const s = this.sky, cam = s.camera;
    this.pos = add(s.origin, fromScene(cam.position));
    this.q.copy(cam.quaternion);
    // never start inside a world: step back out along the line from its centre
    for (const o of this.obstacles()) {
      const c = clearance(this.pos, o);
      if (c < 0) { const d = sub(this.pos, o.pos), l = len(d) || 1; this.pos = add(o.pos, scale(d, (standoff(o.r) * 1.5) / l)); }
    }
    this.v = 0; this.u = 0; this.auto = 'off'; this.note = undefined;
    this.reanchor();
    this.saved = { near: cam.near, fov: cam.fov };
    cam.near = 1e-4; cam.updateProjectionMatrix();
    this.camOff.set(0, 0.034, 0.19).applyQuaternion(this.q);
    s.controls.enabled = false;
    this.input = new Input(s.renderer.domElement, {
      gear: (d) => { this.u = stepGear(this.u, d); this.handBack(); }, throttle: (u) => { this.u = u; },
      brake: () => this.brake(), autopilot: () => this.toggleAuto(), view: () => this.setView(this.view === 'chase' ? 'cockpit' : 'chase'),
      target: (d) => this.cycleTarget(d), leave: () => this.leave(), steered: () => this.handBack(), relativity: () => this.toggleRel(), warp: () => this.toggleWarp(),
    });
    this.active = true; this.ship.root.visible = true; this.fx.group.visible = true; this.clocks.reset();
    this.hud.show(true); this.hud.rank(rankOf(totalStars(loadRecords())).name);
    if (target) { this.setTarget(target); this.auto = 'turn'; }
  }

  /** Step out of the ship into the usual view, centred on the world nearest to where it stopped. */
  leave() {
    if (!this.active) return;
    const s = this.sky, cam = s.camera;
    this.active = false; this.input?.dispose(); this.input = undefined;
    this.ship.root.visible = false; this.fx.group.visible = false; this.hud.show(false);
    this.mission = undefined; this.hud.mission(undefined);
    this.relB = 0; this.relFx.set(0, this.relFx.uniforms.uDir.value);
    // the camera keeps its place: centre on the nearest world, seen from where the camera is now
    const near = this.nearest();
    const focus = near && near.free < 5e8 ? near.o.id : this.anchor;
    const fp = s.byObj.get(focus)!.pos;
    s.focus = focus;
    const camWorld = add(this.pos, fromScene(cam.position));
    cam.position.copy(toScene(sub(camWorld, fp)));
    if (this.saved) { cam.near = this.saved.near; cam.fov = this.saved.fov; cam.updateProjectionMatrix(); }
    cam.up.set(0, 1, 0); cam.lookAt(0, 0, 0);
    s.controls.enabled = true; s.controls.target.set(0, 0, 0); s.controls.update();
    this.opt.onLeave();
  }

  setView(v: 'chase' | 'cockpit') { this.view = v; for (const p of [this.ship.full]) { p.canopyGlass.visible = v === 'chase'; (p.canopyGlass.userData.frame as THREE.Object3D).visible = v === 'chase'; } }
  brake() { this.u = 0; this.auto = this.auto === 'parked' ? 'parked' : 'off'; }
  /** Switch relativity mode, and remember it. */
  toggleRel() {
    this.rel = !this.rel; this.hudAt = 0;
    try { localStorage.setItem('lumen.relativity', this.rel ? '1' : '0'); } catch { /* private mode */ }
    this.hud.say(this.rel ? 'Relativity on' : 'Relativity off');
  }
  /** Switch the warp effects, and remember it. */
  toggleWarp() {
    this.warpFx = !this.warpFx; this.hudAt = 0;
    try { localStorage.setItem('lumen.warpfx', this.warpFx ? '1' : '0'); } catch { /* private mode */ }
    this.hud.say(this.warpFx ? 'Warp effects on' : 'Warp effects off: clean view');
  }

  // ---------------------------------------------------------------- missions

  private world(): World {
    const s = this.sky;
    return { pos: (id) => s.byObj.get(id)?.pos, r: (id) => s.byObj.get(id)?.r ?? 0, name: (id) => byId.get(id)?.name ?? id };
  }

  /** Start (or restart) a mission: the ship is put beside its starting body, at rest, facing the way to go. */
  startMission(id: string) {
    const def = byMission.get(id); if (!def) return;
    if (!this.active) this.enter();
    const s = this.sky, w = this.world(), sb = s.byObj.get(def.start)!, r = sb.r ?? 0, sp = sb.pos;
    const unit = (a: V3) => scale(a, 1 / (len(a) || 1));
    const sun = s.byObj.get('sun')!.pos;
    let at: V3, face: V3;
    if (def.goal.kind === 'ring') {
      // above Saturn's north pole, looking down at the Cassini Division on the sunlit side
      const p = poleEcl('saturn'), toSun = sub(sun, sp), e = unit(sub(toSun, scale(p, toSun[0] * p[0] + toSun[1] * p[1] + toSun[2] * p[2])));
      at = add(sp, scale(p, standoff(r) + 2 * r)); face = unit(sub(add(sp, scale(e, 119900)), at));
    } else {
      // beside the start, on the side facing the first target (or facing away from the Sun, for open space)
      const first = def.goal.kind === 'seq' || def.goal.kind === 'set' ? new Runner(def, w, sp).target : undefined;
      const dir = first ? unit(sub(w.pos(first)!, sp)) : def.start === 'sun' ? [1, 0, 0] as V3 : unit(sub(sp, sun));
      at = add(sp, scale(dir, standoff(r) + 2 * r)); face = dir;
    }
    this.pos = at; this.v = 0; this.u = 0; this.auto = 'off'; this.note = undefined;
    this.q.setFromUnitVectors(new THREE.Vector3(0, 0, -1), toScene(face).normalize());
    this.camOff.set(0, 0.034, 0.19).applyQuaternion(this.q);
    this.reanchor();
    if (def.rel) this.rel = true;
    this.clocks.reset();
    this.mission = new Runner(def, w, at); this.missionDone = false;
    this.setTarget(this.mission.target);
    this.hud.mission({ kind: CATS.find((c) => c.id === def.cat)!.label.replace(/s$/, ''), title: def.title, criteria: this.mission.criteria });
    this.hud.rank(rankOf(totalStars(loadRecords())).name);
    this.hudAt = 0;
  }
  /** Stop flying the mission and carry on freely. */
  endMission() {
    this.mission = undefined; this.missionDone = false; this.hud.mission(undefined);
    if (location.hash.startsWith('#/fly/mission')) history.replaceState(null, '', '#/fly');
  }
  private missionStep(dt: number) {
    const m = this.mission; if (!m) return;
    const p = m.step({ dt, v: this.v, pos: this.pos });
    if (p.target !== this.target && p.target) this.setTarget(p.target);
    if (this.hudAt === 0 || performance.now() - this.hudAt > 100) this.hud.missionUpdate(p, m.times);
    if ((p.phase === 'done' || p.phase === 'failed') && !this.missionDone) {
      this.missionDone = true; this.u = 0;
      const recs = loadRecords(), prev = recs[m.def.id], res = p.result!;
      const before = rankOf(totalStars(recs)).name;
      recs[m.def.id] = merge(m.def, prev, res); saveRecords(recs);
      const total = totalStars(recs), rank = rankOf(total).name;
      const newBest = !res.failed && (!prev || Number.isNaN(prev.best) || better(m.def, res.value, prev.best));
      this.hud.missionUpdate(p, m.times);
      this.hud.result({
        title: m.def.title, kind: m.def.cat, stars: res.failed ? 0 : res.stars, text: res.text, failed: res.failed,
        best: prev && !Number.isNaN(prev.best) ? fmtBest(m.def, prev.best) : undefined, newBest, rank, total, max: MAX_STARS, rankUp: rank !== before,
      });
      this.hud.rank(rank);
    }
  }

  private handBack() { if (this.auto === 'turn' || this.auto === 'cruise' || this.auto === 'arrive') { this.auto = 'off'; this.u = throttleOf(this.v); } }
  toggleAuto() {
    if (this.mission && !this.missionDone) { this.hud.say('The autopilot is off on missions: fly it by hand'); this.note = 'Autopilot is off on missions'; this.noteT = 2; return; }
    if (!this.target) { this.cycleTarget(1); if (!this.target) return; }
    this.auto = this.auto === 'off' || this.auto === 'parked' ? 'turn' : 'off';
    if (this.auto === 'off') this.u = throttleOf(this.v);
  }

  setTarget(id?: string) {
    if (id && !this.sky.byObj.has(id)) return;
    this.target = id; this.sky.selected = id;
    if (this.auto !== 'off') this.auto = id ? 'turn' : 'off';
    this.opt.onTarget?.(id);
  }
  private cycleTarget(dir: 1 | -1) {
    const list = this.sky.objs.filter((o) => TAB_KINDS.has(o.b.kind) || (o.b.kind === 'moon' && (o.r ?? 0) > 500))
      .map((o) => ({ id: o.b.id, d: len(sub(o.pos, this.pos)) })).sort((a, b) => a.d - b.d).map((x) => x.id);
    if (!list.length) return;
    const k = this.target ? list.indexOf(this.target) : -1;
    this.setTarget(list[(k + dir + list.length) % list.length]);
  }

  // ---------------------------------------------------------------- the frame

  private obstacles(): Obstacle[] {
    const out: Obstacle[] = [];
    for (const o of this.sky.objs) if (o.r && o.b.kind !== 'craft') out.push({ id: o.b.id, pos: o.pos, r: o.r });
    // a spacecraft being sought is given a berth, so the ship brakes for it and can stop beside it
    const t = this.target ? this.sky.byObj.get(this.target) : undefined;
    if (t && t.b.kind === 'craft') out.push({ id: t.b.id, pos: t.pos, r: CRAFT_R });
    return out;
  }
  private nearest() {
    let best: { o: Obstacle; free: number } | undefined;
    for (const o of this.obstacles()) { const f = clearance(this.pos, o); if (!best || f < best.free) best = { o, free: f }; }
    return best;
  }
  /** The world whose neighbourhood the ship is in (within 300 of its radii and its own sphere of planets), else the Sun. */
  private reanchor() {
    let id = 'sun', best = Infinity;
    for (const o of this.obstacles()) {
      if (o.id === 'sun' || o.r < 100) continue;
      const d = len(sub(o.pos, this.pos)); if (d < o.r * 300 && d / o.r < best) { best = d / o.r; id = o.id; }
    }
    if (this.auto === 'parked' && this.target) id = this.target;
    this.anchor = id; this.off = sub(this.pos, this.sky.byObj.get(id)!.pos);
  }

  /** Run one frame; returns the ship's position, which the sky uses as its origin. */
  step(dt: number): V3 {
    const s = this.sky, still = this.still.matches;
    // ride along with the world nearby
    this.pos = add(s.byObj.get(this.anchor)!.pos, this.off);
    const obs = this.obstacles();
    const fwdS = new THREE.Vector3(0, 0, -1).applyQuaternion(this.q), fwd = fromScene(fwdS);

    // steering: by hand, or turning towards the target on the autopilot
    const st = this.input?.read() ?? { pitch: 0, yaw: 0, roll: 0 };
    const tgt = this.target ? s.byObj.get(this.target) : undefined;
    if (tgt && (this.auto === 'turn' || this.auto === 'cruise' || this.auto === 'arrive')) {
      let aim = sub(tgt.pos, this.pos); const dist = len(aim); aim = scale(aim, 1 / (dist || 1));
      // a world in the way: lean the aim past it
      const cap = speedCap(this.pos, aim, obs);
      if (cap.by && cap.by !== this.target) {
        const b = obs.find((o) => o.id === cap.by)!, away = sub(this.pos, b.pos), along = away[0] * aim[0] + away[1] * aim[1] + away[2] * aim[2];
        const perp = sub(away, scale(aim, along)), pl = len(perp);
        if (pl > 0 && clearance(this.pos, b) < standoff(b.r) * 4) aim = scale(add(aim, scale(perp, 1.2 / pl)), 1);
      }
      const want = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(new THREE.Vector3(), toScene(aim), new THREE.Vector3(0, 1, 0).applyQuaternion(this.q)));
      const ang = this.q.angleTo(want);
      this.q.rotateTowards(want, TURN_RATE * dt);
      if (this.auto === 'turn' && ang < 0.05) { this.auto = 'cruise'; this.cruiseV = 0; }
    } else {
      const k = STEER_RATE * dt;
      this.q.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(st.pitch * k, st.yaw * k, st.roll * k * 1.4, 'XYZ'))).normalize();
    }
    this.bank += (st.yaw * 0.35 - this.bank) * Math.min(1, dt * 4);

    // speed: the throttle, or the autopilot's cruise, eased along the log scale, then held under the braking limit
    let want = speedOf(this.u);
    let tFree = Infinity;
    // a world is approached to a viewing distance (about three radii out), so it sits whole in the window
    if (tgt) tFree = tgt.r ? clearance(this.pos, { id: tgt.b.id, pos: tgt.pos, r: tgt.r }) - tgt.r * 2 : len(sub(tgt.pos, this.pos)) - 2;
    if (this.auto === 'turn') want = Math.min(this.v, 1);
    else if (this.auto === 'cruise' || this.auto === 'arrive') {
      // the cruise speed is set as the trip starts; the braking limit then brings the ship in
      if (!this.cruiseV) this.cruiseV = cruiseFor(tFree);
      want = this.cruiseV;
    }
    else if (this.auto === 'parked') want = 0;
    const before = this.v;
    this.v = easeSpeed(this.v, want, dt);
    const cap = speedCap(this.pos, fwd, obs);
    this.noteT -= dt; if (this.noteT <= 0) this.note = undefined;
    if (this.v > cap.cap) {
      this.v = cap.cap;
      const nm = byId.get(cap.by!)?.name ?? cap.by;
      // held almost still with a world dead ahead: say so, so the pilot steers round it rather than waiting
      this.note = cap.cap < 1 && cap.by !== this.target && speedOf(this.u) > 1 ? `${nm} is in the way: steer around it` : `Braking for ${nm}`;
      if (this.auto === 'cruise' && cap.by === this.target) this.auto = 'arrive';
    }
    // the autopilot also eases into its parking point, a little short of the braking shell
    if ((this.auto === 'cruise' || this.auto === 'arrive') && Number.isFinite(tFree)) {
      const lim = Math.max(0.5, tFree / TAU);
      if (this.v > lim) { this.v = lim; this.auto = 'arrive'; this.note = `Arriving at ${tgt!.b.name}`; }
    }
    // move, never through a world
    const swept = sweep(this.pos, fwd, this.v * dt, obs);
    this.pos = add(this.pos, scale(fwd, swept.dist));
    if (swept.hit && swept.dist < this.v * dt * 0.999) {
      // a glancing blow: slide along the world's stand-off sphere (nudged a touch outward) instead of stopping dead
      const b = obs.find((o) => o.id === swept.hit)!, n0 = sub(this.pos, b.pos), n = scale(n0, 1 / (len(n0) || 1));
      const tan = sub(fwd, scale(n, fwd[0] * n[0] + fwd[1] * n[1] + fwd[2] * n[2])), tl = len(tan);
      if (tl > 0.5) {
        const dir = add(scale(tan, 1 / tl), scale(n, 0.02)), dl = len(dir), d = scale(dir, 1 / dl);
        const s2 = sweep(this.pos, d, (this.v * dt - swept.dist) * tl, obs);
        this.pos = add(this.pos, scale(d, s2.dist));
      } else this.v = Math.min(this.v, swept.dist / Math.max(dt, 1e-3));
    }
    if (tgt && (this.auto === 'cruise' || this.auto === 'arrive') && arrived(tFree, tgt.r ?? 0)) { this.auto = 'parked'; this.v = 0; this.u = 0; }
    if (this.auto === 'turn' && this.v > 1) this.v = easeSpeed(this.v, 1, dt);
    this.reanchor();
    if (before < C && this.v >= C && !still) this.hud.flash();
    this.missionStep(dt);
    if (this.rel && before < C && this.v >= C) this.hud.say('Warp bubble formed: the ship clock now runs with Earth\'s');
    if (this.v === 0 && this.u === 0 && this.auto === 'off' && !this.note && this.target && tFree < standoff(tgt?.r ?? 0) * 3) this.note = `Holding near ${tgt!.b.name}`;

    // the ship at the origin; the camera behind it or on the bridge
    const level = this.v <= 0.1 * C ? 0 : Math.min(1, Math.log10(this.v / (0.1 * C)) / Math.log10(VMAX / (0.1 * C)));
    this.ship.root.position.set(0, 0, 0);
    this.ship.root.quaternion.copy(this.q).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), this.bank));
    const cam = s.camera, up = new THREE.Vector3(0, 1, 0).applyQuaternion(this.q);
    if (this.view === 'chase') {
      const back = Math.max(1, 1.25 / Math.max(0.4, cam.aspect));
      const want = new THREE.Vector3(0, 0.034 * back, (0.19 + level * 0.03) * back).applyQuaternion(this.q);
      this.camOff.lerp(want, 1 - Math.exp(-dt * (still ? 20 : 5)));
      cam.position.copy(this.camOff); cam.up.copy(up);
      cam.lookAt(new THREE.Vector3(0, 0.006, -0.06).applyQuaternion(this.q));
    } else {
      cam.position.set(0, 0.0079, -0.0262).applyQuaternion(this.ship.root.quaternion);
      cam.quaternion.copy(this.ship.root.quaternion).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.06, 0, 0)));
      this.camOff.copy(cam.position);
    }
    const fov = (this.view === 'chase' ? 45 : 68) + (still ? 0 : level * (this.view === 'chase' ? 27 : 14));
    if (Math.abs(cam.fov - fov) > 0.05) { cam.fov += (fov - cam.fov) * Math.min(1, dt * 4); cam.updateProjectionMatrix(); }
    this.fx.group.position.copy(cam.position); this.fx.group.quaternion.copy(this.q);
    // with relativity on, the streaks give way below light speed so the true view shows; the warp bubble brings them back
    this.fx.update(!this.warpFx || (this.rel && this.v < C) ? 0 : level, dt, still);
    // relativity: the sky seen from the moving ship, and the two clocks
    this.clocks.tick(dt, this.v);
    const bWant = this.rel ? betaView(this.v) : 0;
    this.relB += (bWant - this.relB) * (1 - Math.exp(-dt * (still ? 30 : 3)));
    if (Math.abs(this.relB - bWant) < 1e-4) this.relB = bWant;
    this.relFx.set(this.relB, new THREE.Vector3(0, 0, -1).applyQuaternion(this.q));
    const thrust = this.auto === 'parked' || this.v === 0 ? 0 : Math.max(0.15, throttleOf(this.v));
    animateShip(this.ship, (performance.now() - this.t0) / 1000, level, thrust, still, this.warpFx);
    s.focus = this.anchor;

    const now = performance.now();
    if (now - this.hudAt > 100) { this.hudAt = now; this.hud.update(this.hudState(tFree, obs)); }
    return this.pos;
  }

  private hudState(tFree: number, obs: Obstacle[]): HudState {
    const tgt = this.target ? this.sky.byObj.get(this.target) : undefined;
    const near = this.nearest();
    const sunD = len(sub(this.sky.byObj.get('sun')!.pos, this.pos)) - 696000;
    const tEta = tgt && this.auto !== 'turn' && this.v > 1 ? eta(Math.max(0, tFree), this.v, Math.max(1, standoff(tgt.r ?? 0) * 0.02)) : Infinity;
    void obs;
    return {
      speed: this.v, u: this.u, target: tgt?.b.name, auto: this.auto, view: this.view, note: this.note,
      dist: tgt ? fmtDist(Math.max(0, len(sub(tgt.pos, this.pos)) - (tgt.r ?? 0))) : undefined,
      eta: tgt ? (this.auto === 'parked' ? 'Arrived' : fmtDur(tEta)) : undefined,
      lightLabel: tgt ? `Light from here to ${tgt.b.name}` : 'Light from the Sun to here',
      lightTime: fmtDur((tgt ? Math.max(0, tFree) : sunD) / C),
      youTime: tgt ? (this.auto === 'parked' ? 'Arrived' : fmtDur(tEta)) : this.v ? fmtDur(sunD / this.v) : '—',
      warpFx: this.warpFx,
      rel: this.rel ? { beta: this.relB, rate: clockRate(this.v), warp: inWarp(this.v), ship: this.clocks.ship, home: this.clocks.home } : undefined,
      nearest: near ? `${byId.get(near.o.id)?.name ?? near.o.id} · ${fmtDist(Math.max(0, near.free + standoff(near.o.r) - near.o.r))}` : '—',
    };
  }
}
