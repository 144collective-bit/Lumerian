// What speed looks like: star streaks that lengthen and thicken with the drive, recycled about the camera. They are a
// picture of speed, not a measure of it (at 1000c real stars would not move at all across a solar system).
import * as THREE from 'three';

const N = 2400, SPAN = 3000;   // streaks, and the depth of the box they live in (metres, before the km scale)

export class WarpFx {
  group = new THREE.Group();
  private pos: Float32Array; private seed: Float32Array; private lines: THREE.LineSegments;
  private mat: THREE.LineBasicMaterial;

  constructor() {
    this.pos = new Float32Array(N * 6); this.seed = new Float32Array(N * 4);
    const col = new Float32Array(N * 6);
    for (let i = 0; i < N; i++) {
      const a = Math.random() * Math.PI * 2, r = 40 + Math.random() ** 0.6 * 900;
      this.seed.set([Math.cos(a) * r, Math.sin(a) * r, -SPAN + Math.random() * SPAN * 1.1, 0.5 + Math.random()], i * 4);
      const c = new THREE.Color().setHSL(Math.random() < 0.25 ? 0.11 : 0.58 + Math.random() * 0.06, 0.7, 0.78);
      col.set([c.r, c.g, c.b, 0, 0, 0], i * 6);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    this.mat = new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
    this.lines = new THREE.LineSegments(g, this.mat); this.lines.frustumCulled = false;
    this.group.add(this.lines); this.group.scale.setScalar(0.001);
  }

  /** level 0 to 1 (how far into warp), dt in seconds; with `still`, streaks fade in but do not move. */
  update(level: number, dt: number, still: boolean) {
    this.mat.opacity = Math.min(1, level * 1.4);
    this.lines.visible = level > 0.01;
    if (!this.lines.visible) return;
    const speed = still ? 0 : 400 + level * 9000, L = 20 + level * 320;
    for (let i = 0; i < N; i++) {
      const s = i * 4;
      let z = this.seed[s + 2] + speed * dt * this.seed[s + 3];
      if (z > 200) z -= SPAN * 1.1;
      this.seed[s + 2] = z;
      const x = this.seed[s], y = this.seed[s + 1], o = i * 6;
      this.pos[o] = x; this.pos[o + 1] = y; this.pos[o + 2] = z;
      this.pos[o + 3] = x; this.pos[o + 4] = y; this.pos[o + 5] = z - L * this.seed[s + 3];
    }
    (this.lines.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
  }

  dispose() { this.lines.geometry.dispose(); this.mat.dispose(); }
}
