// Relativity mode: how the sky looks and how the ship's clock runs at speed. Below the speed of light these are the
// special-relativistic results: aberration crowds the stars forward, the Doppler factor shifts their colour and
// beaming brightens them ahead and dims them behind, and the ship's clock runs slow by the Lorentz factor.
// Special relativity has no answer above c, so there the ship is taken to ride a warp bubble (in the manner of
// Alcubierre's metric): the ship sits still in flat space inside it, so its clock runs with the clock far away,
// and the view is held at its near-light look rather than growing without bound.
import { C } from './physics';

/** The highest speed, as a fraction of c, the visual effects are drawn for. Held there inside the warp bubble. */
export const BETA_VIEW = 0.99;
/** The highest β the clock is figured for below c, so γ stays finite (γ ≈ 70.7) as the ship nears light speed. */
const BETA_CLOCK = 0.9999;

/** The β the sky is drawn for at speed v (km/s): v/c, held at BETA_VIEW from there up through warp. */
export const betaView = (v: number) => Math.max(0, Math.min(BETA_VIEW, v / C));
/** The Lorentz factor for β. */
export const gamma = (b: number) => 1 / Math.sqrt(1 - Math.min(b * b, 1 - 1e-12));
/** Whether the ship is in its warp bubble: at or above the speed of light. */
export const inWarp = (v: number) => v >= C;
/** How many seconds pass far away for each second aboard at speed v: γ below c, 1 inside the warp bubble. */
export const clockRate = (v: number) => (inWarp(v) ? 1 : gamma(Math.min(BETA_CLOCK, Math.max(0, v / C))));

/** Aberration. A star at angle θ from the direction of motion in the rest frame is seen at θ' aboard, where
 *  cos θ' = (cos θ + β) / (1 + β cos θ). */
export const aberrate = (cosRest: number, b: number) => (cosRest + b) / (1 + b * cosRest);
/** The inverse: the rest-frame angle of a star seen at θ' aboard. This is what the sky shader samples by. */
export const unaberrate = (cosSeen: number, b: number) => (cosSeen - b) / (1 - b * cosSeen);
/** The Doppler factor for light seen at θ' from the direction of motion: D = 1 / (γ (1 − β cos θ')). Frequencies are
 *  multiplied by D, so a star's colour temperature becomes D·T. */
export const doppler = (cosSeen: number, b: number) => 1 / (gamma(b) * (1 - b * cosSeen));
/** Beaming: surface brightness scales as D⁴ (a D³ for each photon's rate and energy and the solid angle, D⁴ in all for
 *  a surface), drawn with a ceiling so the sky ahead glows instead of burning out. */
export const beam = (d: number, max = 8) => Math.min(max, d ** 4);

/** The colour of a black body at T kelvin as linear-ish RGB in 0…1, brightest channel 1 (Tanner Helland's fit to the
 *  CIE colour of Planck spectra, 1000 K to 40 000 K; clamped outside). The sky shader carries the same fit. */
export function blackbody(T: number): [number, number, number] {
  const t = Math.max(1000, Math.min(40000, T)) / 100;
  const r = t <= 66 ? 255 : 329.698727446 * (t - 60) ** -0.1332047592;
  const g = t <= 66 ? 99.4708025861 * Math.log(t) - 161.1195681661 : 288.1221695283 * (t - 60) ** -0.0755148492;
  const b = t >= 66 ? 255 : t <= 19 ? 0 : 138.5177312231 * Math.log(t - 10) - 305.0447927307;
  const c = (x: number) => Math.max(0, Math.min(255, x)) / 255;
  return [c(r), c(g), c(b)];
}

/** The colour temperature the sky texture is taken to have at rest: starlight averages near this. */
export const SKY_T = 6500;

/** A running clock: 42 s, 3:10, 1:02:07. */
export function fmtClock(s: number): string {
  const t = Math.floor(Math.max(0, s)), h = Math.floor(t / 3600), m = Math.floor((t % 3600) / 60), x = t % 60;
  const p = (n: number) => String(n).padStart(2, '0');
  return h ? `${h}:${p(m)}:${p(x)}` : m ? `${m}:${p(x)}` : `${x} s`;
}

/** A clock pair: time aboard and time far away since the flight began. */
export class Clocks {
  ship = 0; home = 0;
  tick(dt: number, v: number) { this.home += dt; this.ship += dt / clockRate(v); }
  reset() { this.ship = 0; this.home = 0; }
}

/** GLSL for the sky sphere: given the seen direction, the unit direction of motion and β, the direction to sample the
 *  rest-frame sky at, and the tint and gain to draw it with. Mirrors the functions above. */
export const SKY_GLSL = /* glsl */ `
uniform float uBeta;
uniform vec3 uDir;
vec3 relBB(float T) {
  float t = clamp(T, 1000.0, 40000.0) / 100.0;
  float r = t <= 66.0 ? 255.0 : 329.698727446 * pow(t - 60.0, -0.1332047592);
  float g = t <= 66.0 ? 99.4708025861 * log(t) - 161.1195681661 : 288.1221695283 * pow(t - 60.0, -0.0755148492);
  float b = t >= 66.0 ? 255.0 : (t <= 19.0 ? 0.0 : 138.5177312231 * log(t - 10.0) - 305.0447927307);
  return clamp(vec3(r, g, b), 0.0, 255.0) / 255.0;
}
// the rest-frame direction to sample for a seen direction d
vec3 relSample(vec3 d) {
  float c = dot(d, uDir);
  vec3 p = d - uDir * c; float pl = length(p);
  if (pl < 1e-5) return d;
  float cr = (c - uBeta) / (1.0 - uBeta * c);
  return uDir * cr + (p / pl) * sqrt(max(0.0, 1.0 - cr * cr));
}
// the colour and brightness multiplier for light seen along d
vec3 relTint(vec3 d) {
  float c = dot(d, uDir);
  float gm = inversesqrt(max(1e-12, 1.0 - uBeta * uBeta));
  float D = 1.0 / (gm * (1.0 - uBeta * c));
  vec3 tint = relBB(${SKY_T.toFixed(1)} * D) / relBB(${SKY_T.toFixed(1)});
  float gain = min(16.0, D * D * D * D);
  // fade below the visible: light shifted under ~1000 K is drawn as black rather than clamped to a red glow
  gain *= smoothstep(0.08, 0.2, D);
  return tint * gain;
}`;
