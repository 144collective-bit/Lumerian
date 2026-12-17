// A card's planet, turning in its own light beside the card. One small three.js scene, loaded only when a
// card with a planet is first shown, and stopped whenever it is out of sight.
import * as THREE from 'three';
import type { BodyId } from '../ephemeris';

const TEX: Partial<Record<BodyId, string>> = { sun: 'sun', moon: 'moon', mercury: 'mercury', venus: 'venus', mars: 'mars', jupiter: 'jupiter', saturn: 'saturn', uranus: 'uranus', neptune: 'neptune', pluto: 'pluto' };
/** Seconds for one turn, so Mercury spins briskly and Saturn hardly seems to move. */
const TURN: Partial<Record<BodyId, number>> = { sun: 60, moon: 90, mercury: 26, venus: 70, mars: 36, jupiter: 44, saturn: 80 };

export class Orb {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
  private globe: THREE.Mesh;
  private ring: THREE.Mesh | null = null;
  private tilt = new THREE.Group();
  private loader = new THREE.TextureLoader();
  private raf = 0; private last = 0; private period = 40; private size = 0;
  private still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  /** 1 upright, -1 reversed: the planet turns the other way and its light comes from below. */
  turn = 1;
  private sun = new THREE.DirectionalLight(0xffffff, 2.6);

  constructor(private canvas: HTMLCanvasElement, private lite: boolean) {
    this.renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: !lite, powerPreference: 'low-power' });
    this.renderer.setPixelRatio(Math.min(lite ? 1.5 : 2, devicePixelRatio || 1));
    this.camera.position.set(0, 0, 7.2);
    const seg = lite ? 40 : 72;
    this.globe = new THREE.Mesh(new THREE.SphereGeometry(1, seg, seg / 2), new THREE.MeshStandardMaterial({ roughness: 0.92, metalness: 0 }));
    this.tilt.add(this.globe); this.scene.add(this.tilt);
    this.sun.position.set(-3, 2.2, 3.4);
    this.scene.add(this.sun, new THREE.AmbientLight(0xffffff, 0.07));
    new ResizeObserver(() => this.fit()).observe(canvas);
  }

  private fit() {
    const s = this.canvas.clientWidth; if (!s || s === this.size) return;
    this.size = s; this.renderer.setSize(s, s, false); this.draw(0);
  }

  /** Shows a planet. Resolves once its surface has loaded, so the caller can fade it in. */
  async show(id: BodyId): Promise<void> {
    const name = TEX[id]; if (!name) return;
    this.period = TURN[id] ?? 50;
    const map = await this.loader.loadAsync(`textures/${name}.jpg`);
    map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
    const mat = this.globe.material as THREE.MeshStandardMaterial;
    mat.map?.dispose(); mat.map = map;
    // the Sun is its own light
    mat.emissiveMap = id === 'sun' ? map : null; mat.emissive.set(id === 'sun' ? 0xffffff : 0x000000); mat.needsUpdate = true;
    if (this.ring) { this.tilt.remove(this.ring); this.ring.geometry.dispose(); this.ring = null; }
    this.tilt.rotation.set(0.32, 0, id === 'saturn' ? -0.34 : -0.12);
    this.globe.scale.setScalar(id === 'saturn' ? 0.74 : 1.18);
    if (id === 'saturn') {
      const tex = await this.loader.loadAsync('textures/saturn_ring.png'); tex.colorSpace = THREE.SRGBColorSpace;
      const geo = new THREE.RingGeometry(0.92, 1.72, this.lite ? 64 : 128, 1), pos = geo.attributes.position, uv = geo.attributes.uv, v = new THREE.Vector3();
      // the ring's picture runs from its inner edge to its outer one
      for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i); uv.setXY(i, (v.length() - 0.92) / 0.8, 0.5); }
      this.ring = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.DoubleSide, opacity: 0.92, depthWrite: false }));
      this.ring.rotation.x = Math.PI / 2 - 0.12;
      this.tilt.add(this.ring);
    }
    this.fit(); this.draw(0); this.start();
  }

  start() {
    if (this.still || this.raf) return;
    const tick = (ms: number) => {
      if (document.hidden || !this.canvas.isConnected || this.canvas.dataset.on !== '1') { this.raf = 0; return; }
      this.raf = requestAnimationFrame(tick);
      const dt = Math.min(0.05, (ms - (this.last || ms)) / 1000); this.last = ms;
      this.draw(dt);
    };
    this.last = 0; this.raf = requestAnimationFrame(tick);
  }

  private draw(dt: number) {
    this.globe.rotation.y += (dt / this.period) * Math.PI * 2 * this.turn;
    this.sun.position.y += (2.2 * this.turn - this.sun.position.y) * Math.min(1, dt * 3 || 1);
    this.renderer.render(this.scene, this.camera);
  }
}
