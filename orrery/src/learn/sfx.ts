// The Path's sounds, made on the spot: soft bells for right, a low tone for wrong, a swell for a new level. With each
// comes a touch of vibration, on phones that have it. One switch quiets both.
const KEY = 'orrery.learn.quiet';
let ctx: AudioContext | null = null, out: GainNode | null = null;
let quiet = (() => { try { return localStorage.getItem(KEY) === '1'; } catch { return false; } })();
export const isQuiet = () => quiet;
export function setQuiet(q: boolean) { quiet = q; try { localStorage.setItem(KEY, q ? '1' : '0'); } catch { /* storage unavailable */ } }

function audio(): AudioContext | null {
  if (quiet) return null;
  try {
    if (!ctx) { ctx = new AudioContext(); out = ctx.createGain(); out.gain.value = 0.5; out.connect(ctx.destination); }
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch { return null; }
}
function note(freq: number, at: number, long: number, loud: number, type: OscillatorType = 'sine', to?: number) {
  const c = audio(); if (!c || !out) return;
  const t = c.currentTime + at, o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + long);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(loud, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + long);
  o.connect(g); g.connect(out); o.start(t); o.stop(t + long + 0.05);
}
/** A bell: a tone with two quieter ones above it that die away sooner. */
const bell = (f: number, at = 0, loud = 0.22) => { note(f, at, 1.3, loud); note(f * 2.01, at, 0.8, loud * 0.4); note(f * 3.98, at, 0.35, loud * 0.16); };
const buzz = (p: number | number[]) => { if (!quiet) try { navigator.vibrate?.(p); } catch { /* not allowed here */ } };
const SCALE = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51];

export const sfx = {
  /** Climbs the scale as a run of right answers grows. */
  right(run: number) { const f = SCALE[Math.min(SCALE.length - 1, Math.max(0, run - 1))]; bell(f); bell(f * 1.5, 0.09, 0.13); buzz(12); },
  wrong() { note(196, 0, 0.5, 0.2, 'triangle', 138); buzz([28, 40, 28]); },
  tap() { note(1400, 0, 0.05, 0.05); buzz(6); },
  /** The four suits' own sounds: a flame catching, a word poured in, a blade, a coin. */
  flare() { note(170, 0, 0.45, 0.1, 'triangle', 760); }, pour() { note(720, 0, 0.16, 0.09, 'sine', 260); note(1180, 0.08, 0.2, 0.06, 'sine', 520); }, slash() { note(3200, 0, 0.17, 0.05, 'triangle', 420); buzz(18); }, coin() { note(2093, 0, 0.5, 0.06); note(3136, 0.05, 0.7, 0.05); },
  turn() { note(260, 0, 0.22, 0.07, 'triangle', 620); },
  done() { [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => bell(f, i * 0.11, 0.17)); buzz([14, 50, 24]); },
  /** A badge being struck, `at` seconds from now: the hammer, the ring of the metal, then a chord. */
  strike(at = 0) { note(92, at, 0.5, 0.4, 'triangle', 44); note(2093, at, 0.9, 0.09); note(3322, at, 0.6, 0.05); note(4699, at, 0.35, 0.03); [392, 523.25, 659.25, 783.99, 1046.5].forEach((f, i) => bell(f, at + 0.3 + i * 0.12, 0.15)); buzz([0, Math.round(at * 1000), 45, 70, 18, 50, 12]); },
  level() { note(130.8, 0, 2.6, 0.16, 'triangle', 261.6); [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98].forEach((f, i) => bell(f, 0.35 + i * 0.13, 0.16)); buzz([20, 60, 20, 60, 60]); },
};
