// Draws relativity on the sky: patches the star sphere's material so each pixel samples the rest-frame sky at its
// aberrated direction, tinted by the Doppler shift and scaled by beaming. At β = 0 the shader takes the original path.
// The Milky Way picture is soft, so a field of point stars (made up, but with the spread of colours real stars have)
// shows the effect sharply: each is moved, recoloured and brightened in the vertex shader by the same formulas.
import * as THREE from 'three';
import { SKY_GLSL } from './relativity';

const N_STARS = 4200;

/** A seeded generator, so the star field is the same every visit. */
function rng(seed: number) { return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

function starField(u: RelativityFx['uniforms']): THREE.Points {
  const r = rng(1977), pos = new Float32Array(N_STARS * 3), temp = new Float32Array(N_STARS), mag = new Float32Array(N_STARS);
  for (let i = 0; i < N_STARS; i++) {
    const z = r() * 2 - 1, a = r() * Math.PI * 2, s = Math.sqrt(1 - z * z);
    pos.set([s * Math.cos(a), z, s * Math.sin(a)], i * 3);
    // most naked-eye stars are K and G giants and A to B dwarfs: 3500 K to 12 000 K, a few hotter
    const k = r(); temp[i] = k < 0.35 ? 3400 + r() * 1800 : k < 0.75 ? 5200 + r() * 2300 : k < 0.95 ? 7500 + r() * 4500 : 12000 + r() * 18000;
    mag[i] = 0.25 + 0.75 * r() ** 3;   // a few bright, many faint
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('temp', new THREE.BufferAttribute(temp, 1));
  g.setAttribute('mag', new THREE.BufferAttribute(mag, 1));
  const m = new THREE.ShaderMaterial({
    uniforms: { ...u, uPx: { value: 1 } }, transparent: false, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */ `
${SKY_GLSL}
uniform float uPx;
attribute float temp; attribute float mag;
varying vec3 vCol; varying float vA;
void main() {
  // rest direction to seen direction: cos θ' = (cos θ + β) / (1 + β cos θ)
  vec3 r = normalize(position);
  float c = dot(r, uDir); vec3 p = r - uDir * c; float pl = length(p);
  float cs = (c + uBeta) / (1.0 + uBeta * c);
  vec3 d = pl < 1e-5 ? r : uDir * cs + (p / pl) * sqrt(max(0.0, 1.0 - cs * cs));
  float gm = inversesqrt(max(1e-12, 1.0 - uBeta * uBeta));
  float D = gm * (1.0 + uBeta * c);                 // the same factor as 1 / (γ (1 − β cos θ'))
  vCol = relBB(temp * D);
  float flux = min(6.0, D * D * D) * mag;            // a point source's flux goes as D³
  vA = clamp(flux, 0.0, 1.0) * smoothstep(0.15, 0.35, D) * smoothstep(0.0, 0.04, uBeta);
  gl_PointSize = uPx * (1.2 + 2.6 * sqrt(min(flux, 6.0)));
  gl_Position = projectionMatrix * modelViewMatrix * vec4(d, 1.0);
}`,
    fragmentShader: /* glsl */ `
varying vec3 vCol; varying float vA;
void main() {
  float q = length(gl_PointCoord - 0.5) * 2.0;
  float a = vA * smoothstep(1.0, 0.0, q) * (0.55 + 0.45 * smoothstep(0.5, 0.0, q));
  if (a < 0.003) discard;
  gl_FragColor = vec4(vCol * a, a);
}`,
  });
  const pts = new THREE.Points(g, m); // drawn with the opaque pass, after the sky sphere (-1) and before every world, which then paints over it
  pts.frustumCulled = false; pts.renderOrder = -0.5; pts.visible = false;
  return pts;
}

export class RelativityFx {
  readonly uniforms = { uBeta: { value: 0 }, uDir: { value: new THREE.Vector3(0, 0, -1) } };
  private mat: THREE.MeshBasicMaterial; private patched = false; readonly points: THREE.Points;

  constructor(private stars: THREE.Mesh) {
    this.mat = stars.material as THREE.MeshBasicMaterial;
    this.points = starField(this.uniforms);
    stars.parent?.add(this.points);
  }

  private patch() {
    if (this.patched) return; this.patched = true;
    const u = this.uniforms;
    this.mat.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, u);
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vRelDir;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvRelDir = position;');
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', `#include <common>\nvarying vec3 vRelDir;\n${SKY_GLSL}`)
        .replace('#include <map_fragment>', /* glsl */ `
#ifdef USE_MAP
  vec4 sampledDiffuseColor;
  if (uBeta > 1e-4) {
    vec3 rd = normalize(vRelDir), sd = relSample(rd);
    // the sphere's own uv layout: u from the azimuth about +y, v from the polar angle
    vec2 uv = vec2(fract(atan(sd.z, -sd.x) / 6.28318530718), 1.0 - acos(clamp(sd.y, -1.0, 1.0)) / 3.14159265359);
    vec2 gx = dFdx(uv), gy = dFdy(uv); gx.x -= round(gx.x); gy.x -= round(gy.x);
    sampledDiffuseColor = textureGrad(map, uv, gx, gy);
    sampledDiffuseColor.rgb *= relTint(rd);
  } else {
    sampledDiffuseColor = texture2D(map, vMapUv);
  }
  diffuseColor *= sampledDiffuseColor;
#endif`);
    };
    this.mat.customProgramCacheKey = () => 'relativity-sky';
    this.mat.needsUpdate = true;
  }

  /** Set β and the direction of motion (a unit vector in scene space). */
  set(beta: number, dir: THREE.Vector3) {
    if (beta > 1e-4) this.patch();
    this.uniforms.uBeta.value = beta; this.uniforms.uDir.value.copy(dir);
    // the star field rides with the sky sphere, around the camera
    this.points.visible = beta > 1e-3;
    this.points.position.copy(this.stars.position); this.points.scale.copy(this.stars.scale);
    (this.points.material as THREE.ShaderMaterial).uniforms.uPx.value = Math.min(2, devicePixelRatio || 1);
  }
}
