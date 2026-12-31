// The weather behind a card. Each card has a signature made from what it stands for: its element is the
// matter (embers, water-light, moving air, dust and crystal), its planet the colour of the light and the
// tempo, its sign the way things move (cardinal surges outward, fixed hangs still, mutable swirls), and its
// number how much of it there is. A few trumps add a scene of their own on top. When the card changes, the
// new weather floods out from behind the card over the old; when the card is reversed, the weather turns
// over with it.
import type { Element } from '../correspondences';
import { scene, DARK } from './scenes';

export type Mode = 'Cardinal' | 'Fixed' | 'Mutable';
/** A trump's number, for the trumps' own scenes; null for the rest of the deck. */
export type Special = number | null;
export interface Signature {
  element: Element;
  /** The planet's colour as "r,g,b", if the card has a planet. */
  planet: string | null;
  /** 0.4 (Saturn) to 1.8 (Mercury): how fast everything moves. */
  tempo: number;
  mode: Mode;
  /** 1 to 10: how full the air is. */
  force: number;
  special: Special;
}

/** [deep, body, light] for each element, as "r,g,b". */
export const MATTER: Record<Element, [string, string, string]> = {
  Fire: ['46,8,4', '255,96,48', '255,190,96'],
  Water: ['3,14,44', '44,120,255', '90,232,220'],
  Air: ['7,12,44', '140,176,255', '255,232,184'],
  Earth: ['12,16,7', '112,176,96', '214,172,96'],
};

interface P { x: number; y: number; vx: number; vy: number; s: number; a: number; ph: number; life: number; kind: number }
interface Bolt { pts: [number, number][]; at: number; branch: [number, number][][] }

const TAU = Math.PI * 2;
const rnd = (a: number, b: number) => a + Math.random() * (b - a);

/** The Moon as a lit globe, drawn once from the app's map of it and then reused every frame. */
let moonDisc: HTMLCanvasElement | null = null, moonAsked = false;
function askMoon() {
  if (moonAsked) return; moonAsked = true;
  const img = new Image();
  img.onload = () => {
    const tw = 1024, th = 512, src = document.createElement('canvas'); src.width = tw; src.height = th;
    const sg = src.getContext('2d', { willReadFrequently: true })!; sg.drawImage(img, 0, 0, tw, th);
    const map = sg.getImageData(0, 0, tw, th).data, S = 640, out = document.createElement('canvas'); out.width = out.height = S;
    const og = out.getContext('2d')!, px = og.createImageData(S, S), L = [-0.5, -0.4, 0.768];
    for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
      const x = (i + 0.5) / (S / 2) - 1, y = (j + 0.5) / (S / 2) - 1, rr = x * x + y * y; if (rr > 1) continue;
      const z = Math.sqrt(1 - rr), u = 0.5 + Math.atan2(x, z) / TAU, v = 0.5 + Math.asin(y) / Math.PI;
      const m = ((Math.min(th - 1, v * th) | 0) * tw + (Math.min(tw - 1, u * tw) | 0)) * 4, o = (j * S + i) * 4;
      // lit from the upper left, with the far limb falling into earthshine
      const lit = 0.1 + 1.15 * Math.pow(Math.max(0, x * L[0] + y * L[1] + z * L[2]), 0.75);
      px.data[o] = Math.min(255, map[m] * lit * 1.06); px.data[o + 1] = Math.min(255, map[m + 1] * lit * 1.08); px.data[o + 2] = Math.min(255, map[m + 2] * lit * 1.2);
      px.data[o + 3] = 255 * Math.min(1, (1 - Math.sqrt(rr)) * S * 0.5);
    }
    og.putImageData(px, 0, 0); moonDisc = out;
  };
  img.src = 'textures/moon.jpg';
}

export class Weather {
  private ps: P[] = [];
  private bolts: Bolt[] = [];
  private nextBolt = 400;
  private flash = 0;
  /** 1 upright, -1 reversed; eased. */
  turn = 1;

  constructor(readonly sig: Signature, private lite: boolean) { if (sig.special === 18) askMoon(); }

  private count(w: number, h: number) {
    const area = (w * h) / (1280 * 800), per = { Fire: 170, Water: 70, Air: 110, Earth: 120 }[this.sig.element];
    return Math.round(per * Math.min(1.6, Math.max(0.45, area)) * (0.35 + this.sig.force * 0.085) * (this.lite ? 0.45 : 1));
  }

  private spawn(w: number, h: number, anywhere: boolean): P {
    const e = this.sig.element, up = this.turn >= 0;
    const p: P = { x: rnd(0, w), y: rnd(0, h), vx: 0, vy: 0, s: 1, a: 1, ph: rnd(0, TAU), life: rnd(0.3, 1), kind: Math.random() < 0.2 ? 1 : 0 };
    if (e === 'Fire') { p.y = anywhere ? rnd(0, h) : up ? h + 10 : -10; p.vy = -rnd(40, 150); p.vx = rnd(-12, 12); p.s = rnd(0.8, 2.8); }
    else if (e === 'Water') { p.y = anywhere ? rnd(0, h) : up ? h + 10 : -10; p.vy = -rnd(6, 26); p.vx = rnd(-4, 4); p.s = rnd(1.5, 5); }
    else if (e === 'Air') { p.x = anywhere ? rnd(0, w) : -40; p.vx = rnd(30, 120); p.vy = rnd(-6, 6); p.s = rnd(20, 110); }
    else { p.y = anywhere ? rnd(0, h) : up ? -10 : h + 10; p.vy = rnd(4, 22); p.vx = rnd(-5, 5); p.s = rnd(0.6, 2); }
    return p;
  }

  /** Draws one frame. (cx, cy) is the middle of the card; t and dt are in seconds. */
  draw(g: CanvasRenderingContext2D, w: number, h: number, cx: number, cy: number, t: number, dt: number, target: number) {
    this.turn += (target - this.turn) * Math.min(1, dt * 3.2);
    const { sig } = this, [deep, body, light] = MATTER[sig.element], tint = sig.planet ?? body;
    const dim = 0.62 + 0.38 * Math.max(0, this.turn), k = sig.tempo, R = Math.hypot(w, h);

    // the ground of it: night, then the element pooling behind the card, then the planet's light across it
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
    g.fillStyle = `rgb(${deep})`; g.fillRect(0, 0, w, h);
    const pool = g.createRadialGradient(cx, cy, 0, cx, cy, R * 0.62);
    pool.addColorStop(0, `rgba(${body},${0.42 * dim})`); pool.addColorStop(0.45, `rgba(${body},${0.12 * dim})`); pool.addColorStop(1, `rgba(${deep},0)`);
    g.fillStyle = pool; g.fillRect(0, 0, w, h);
    g.globalCompositeOperation = 'lighter';
    const sway = sig.mode === 'Fixed' ? 0.02 : sig.mode === 'Cardinal' ? 0.1 : 0.2;
    for (let i = 0; i < 3; i++) {
      const a = t * 0.07 * k * (i % 2 ? -1 : 1) + i * 2.1, bx = cx + Math.cos(a) * w * (0.28 + sway * i), by = cy + Math.sin(a * 1.3) * h * (0.22 + sway * i) * this.turn;
      const glow = g.createRadialGradient(bx, by, 0, bx, by, R * (0.3 + 0.05 * i)), col = i === 1 ? light : tint;
      glow.addColorStop(0, `rgba(${col},${(i === 0 ? 0.3 : 0.16) * dim})`); glow.addColorStop(1, `rgba(${col},0)`);
      g.fillStyle = glow; g.fillRect(0, 0, w, h);
    }

    const dark = sig.special != null ? DARK[sig.special] : 0;
    if (dark) { g.globalCompositeOperation = 'source-over'; g.fillStyle = `rgba(4,3,6,${dark})`; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'lighter'; }
    if (sig.special === 18) this.moonrise(g, w, h, cx, cy, t, dim);
    else if (sig.special != null && sig.special !== 16) {
      // a trump's own scene; reversed, it is turned over about the card with everything else
      g.save(); g.translate(0, cy); g.scale(1, Math.abs(this.turn) < 0.02 ? 0.02 : this.turn); g.translate(0, -cy);
      scene(sig.special, { g, w, h, cx, cy, t, dim, lite: this.lite, body, light, tint });
      g.restore(); g.globalCompositeOperation = 'lighter';
    }
    this.matter(g, w, h, cx, cy, t, dt, dim);
    if (sig.special === 16) this.storm(g, w, h, cx, cy, t, dt);

    // the edges fall away, so the card and the words hold the middle
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
    const vig = g.createRadialGradient(cx, cy, R * 0.18, cx, cy, R * 0.72);
    vig.addColorStop(0, 'rgba(0,0,0,0)'); vig.addColorStop(1, `rgba(0,0,0,${0.62 + 0.2 * (1 - dim)})`);
    g.fillStyle = vig; g.fillRect(0, 0, w, h);
    if (this.flash > 0.01) { g.fillStyle = `rgba(255,236,224,${this.flash * 0.5})`; g.fillRect(0, 0, w, h); this.flash *= Math.pow(0.0008, dt); }
  }

  private matter(g: CanvasRenderingContext2D, w: number, h: number, cx: number, cy: number, t: number, dt: number, dim: number) {
    const { sig } = this, [deep, body, light] = MATTER[sig.element], tint = sig.planet ?? light, k = sig.tempo, e = sig.element;
    const want = this.count(w, h);
    while (this.ps.length < want) this.ps.push(this.spawn(w, h, true));
    if (this.ps.length > want) this.ps.length = want;

    // the element's own large gesture, behind its particles
    g.globalCompositeOperation = 'lighter';
    if (e === 'Water') {
      // light through moving water: slow bands that cross and brighten where they meet
      g.lineWidth = 2;
      for (let i = 0; i < (this.lite ? 5 : 9); i++) {
        const y0 = ((i / 9) * h * 1.2 + t * 12 * k * this.turn) % (h * 1.2) - h * 0.1;
        g.strokeStyle = `rgba(${i % 3 ? body : light},${0.17 * dim})`; g.beginPath();
        for (let x = -20; x <= w + 20; x += 24) { const y = y0 + Math.sin(x * 0.008 + t * 0.5 * k + i) * 26 + Math.sin(x * 0.021 - t * 0.33 * k + i * 2) * 12; if (x < 0) g.moveTo(x, y); else g.lineTo(x, y); }
        g.stroke();
      }
    } else if (e === 'Air') {
      // cloud drifting across at its own heights
      for (let i = 0; i < (this.lite ? 4 : 7); i++) {
        const x = (((i * 0.23 + t * 0.009 * k * (1 + (i % 3) * 0.5)) % 1.5) - 0.25) * w, y = h * (0.1 + ((i * 0.37) % 0.82)), r = w * (0.24 + (i % 3) * 0.07);
        const cloud = g.createRadialGradient(x, y, 0, x, y, r);
        cloud.addColorStop(0, `rgba(${i % 2 ? light : body},${0.16 * dim})`); cloud.addColorStop(1, `rgba(${body},0)`);
        g.save(); g.translate(0, y); g.scale(1, 0.3); g.translate(0, -y); g.fillStyle = cloud; g.fillRect(x - r, y - r, r * 2, r * 2); g.restore();
      }
    } else if (e === 'Earth') {
      // the ground's own glow, low on the page
      const y = this.turn >= 0 ? h : 0, ground = g.createRadialGradient(cx, y, 0, cx, y, w * 0.7);
      ground.addColorStop(0, `rgba(${light},${0.2 * dim})`); ground.addColorStop(1, `rgba(${light},0)`);
      g.fillStyle = ground; g.fillRect(0, 0, w, h);
      // and its rock: two ridges of crystal along the floor, their edges catching the light
      const d = this.turn >= 0 ? -1 : 1;
      for (let L = 1; L >= 0; L--) {
        const n = Math.max(5, Math.round(w / (L ? 190 : 110))) | 1, H = h * (L ? 0.24 : 0.13) * (0.7 + sig.force * 0.04), peak = (i: number) => (i % 2 ? 0.45 + 0.55 * Math.abs(Math.sin(i * 12.9898 + L * 4.1)) : 0.16 * Math.abs(Math.sin(i * 7.3 + L)));
        g.globalCompositeOperation = 'source-over'; g.beginPath(); g.moveTo(0, y);
        for (let i = 0; i <= n; i++) g.lineTo((i / n) * w, y + d * H * peak(i));
        g.lineTo(w, y); g.closePath();
        g.fillStyle = L ? `rgba(${deep},0.72)` : 'rgba(3,5,2,0.9)'; g.fill();
        g.globalCompositeOperation = 'lighter'; g.lineWidth = 1; g.strokeStyle = `rgba(${light},${(L ? 0.2 : 0.36) * dim})`; g.stroke();
        g.strokeStyle = `rgba(${tint},${0.12 * dim})`; g.beginPath();
        for (let i = 1; i <= n; i += 2) { const x = (i / n) * w; g.moveTo(x, y + d * H * peak(i)); g.lineTo(x + (w / n) * 0.3, y); }
        g.stroke();
        // a glint running along the ridge
        const gi = 1 + 2 * (Math.floor(t * 0.5 * k + L * 3) % Math.floor(n / 2)), gx = (gi / n) * w, gy = y + d * H * peak(gi), ga = Math.pow(Math.max(0, Math.sin(t * 0.5 * k * Math.PI)), 2) * dim;
        const glint = g.createRadialGradient(gx, gy, 0, gx, gy, 34); glint.addColorStop(0, `rgba(255,255,255,${0.8 * ga})`); glint.addColorStop(0.2, `rgba(${light},${0.4 * ga})`); glint.addColorStop(1, `rgba(${light},0)`);
        g.fillStyle = glint; g.fillRect(gx - 34, gy - 34, 68, 68);
      }
    } else {
      // heat from below, and tongues of flame along the floor
      const y = this.turn >= 0 ? h : 0, d = this.turn >= 0 ? -1 : 1;
      for (let L = 0; L < 3; L++) {
        const amp = h * (0.36 - L * 0.08) * (0.55 + sig.force * 0.07), sp = (1.3 + L * 0.7) * k, lick = g.createLinearGradient(0, y, 0, y + d * amp * 0.98);
        lick.addColorStop(0, `rgba(${L === 2 ? '255,238,190' : L ? light : body},${(0.5 - L * 0.08) * dim})`); lick.addColorStop(1, `rgba(${body},0)`);
        g.fillStyle = lick; g.beginPath(); g.moveTo(0, y);
        for (let x = 0; x <= w + 12; x += 12) g.lineTo(x, y + d * amp * (0.3 + 0.7 * Math.pow(0.5 + 0.5 * (Math.sin(x * 0.019 + t * sp + L * 2) * 0.5 + Math.sin(x * 0.043 - t * sp * 1.3 + L) * 0.3 + Math.sin(x * 0.087 + t * sp * 2.1) * 0.2), 1.6)));
        g.lineTo(w, y); g.closePath(); g.fill();
      }
      const heat = g.createRadialGradient(cx, y, 0, cx, y, w * 0.6);
      heat.addColorStop(0, `rgba(${body},${(0.3 + 0.06 * Math.sin(t * 3 * k)) * dim})`); heat.addColorStop(1, `rgba(${body},0)`);
      g.fillStyle = heat; g.fillRect(0, 0, w, h);
    }

    const R = Math.hypot(w, h);
    g.globalCompositeOperation = 'lighter';
    if (e === 'Fire') {
      // rays thrown out from behind the card, turning slowly
      const n = this.lite ? 12 : 20;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU + t * 0.05 * k, wide = 0.04 + 0.03 * Math.sin(i * 5.3), len = R * (0.36 + 0.2 * Math.sin(t * 0.9 * k + i * 2.4)), ray = g.createRadialGradient(cx, cy, 0, cx, cy, len);
        ray.addColorStop(0, `rgba(${light},${0.26 * dim})`); ray.addColorStop(1, `rgba(${body},0)`);
        g.fillStyle = ray; g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, len, a - wide, a + wide); g.closePath(); g.fill();
      }
    } else if (e === 'Water') {
      // rings spreading over the surface from where the card stands
      for (let i = 0; i < 5; i++) {
        const f = (t * 0.06 * k + i / 5) % 1, r = f * R * 0.66;
        g.strokeStyle = `rgba(${i % 2 ? light : tint},${0.4 * (1 - f) * (1 - f) * dim})`; g.lineWidth = 1 + 4 * (1 - f);
        g.beginPath(); g.ellipse(cx, cy, r, r * 0.4, 0, 0, TAU); g.stroke();
      }
      // and the swell rolling in along the floor
      const y = this.turn >= 0 ? h : 0, d = this.turn >= 0 ? -1 : 1;
      for (let L = 2; L >= 0; L--) {
        const amp = h * (0.1 + L * 0.055) * (0.6 + sig.force * 0.05), sp = (0.5 + L * 0.2) * k, at = (x: number) => y + d * amp * (0.62 + 0.38 * (Math.sin(x * 0.006 + t * sp + L * 2) * 0.6 + Math.sin(x * 0.015 - t * sp * 1.4 + L) * 0.4));
        g.globalCompositeOperation = 'source-over'; g.fillStyle = `rgba(${deep},${0.5 - L * 0.08})`; g.beginPath(); g.moveTo(0, y);
        for (let x = 0; x <= w + 16; x += 16) g.lineTo(x, at(x));
        g.lineTo(w, y); g.closePath(); g.fill();
        g.globalCompositeOperation = 'lighter'; g.strokeStyle = `rgba(${L ? body : light},${(0.5 - L * 0.12) * dim})`; g.lineWidth = L ? 1 : 1.6; g.beginPath();
        for (let x = 0; x <= w + 16; x += 16) { if (x) g.lineTo(x, at(x)); else g.moveTo(x, at(x)); }
        g.stroke();
      }
    } else if (e === 'Air') {
      // the wind's own turning: arcs wheeling round the card at different speeds
      for (let i = 0; i < (this.lite ? 6 : 10); i++) {
        const r = R * (0.12 + i * 0.05), a0 = t * (0.22 + i * 0.035) * k * (i % 2 ? 1 : -1) + i * 1.9;
        g.strokeStyle = `rgba(${i % 3 ? body : light},${0.3 * dim})`; g.lineWidth = i % 3 ? 1 : 1.8;
        g.beginPath(); g.arc(cx, cy, r, a0, a0 + 0.9 + 0.6 * Math.sin(i * 2.2)); g.stroke();
      }
      // first light along the horizon
      const y = this.turn >= 0 ? h : 0, dawn = g.createLinearGradient(0, y, 0, y + (this.turn >= 0 ? -1 : 1) * h * 0.4);
      dawn.addColorStop(0, `rgba(${light},${0.3 * dim})`); dawn.addColorStop(1, `rgba(${light},0)`);
      g.fillStyle = dawn; g.fillRect(0, 0, w, h);
    } else {
      // squares within squares about the card: earth holds its shape
      for (let i = 0; i < 4; i++) {
        const r = R * (0.17 + i * 0.075), a = Math.PI / 4 + (i % 2 ? -1 : 1) * t * 0.02 * k + i * 0.12;
        g.strokeStyle = `rgba(${i % 2 ? tint : light},${(0.3 - i * 0.05) * dim})`; g.lineWidth = 1; g.beginPath();
        for (let c = 0; c < 4; c++) { const x = cx + Math.cos(a + c * TAU / 4) * r, yy = cy + Math.sin(a + c * TAU / 4) * r; if (c) g.lineTo(x, yy); else g.moveTo(x, yy); }
        g.closePath(); g.stroke();
      }
      // the strata of the ground, line under line
      for (let i = 0; i < 7; i++) {
        const y0 = (this.turn >= 0 ? h * (0.58 + i * 0.05) : h * (0.42 - i * 0.05));
        g.strokeStyle = `rgba(${light},${(0.05 + i * 0.018) * dim})`; g.beginPath();
        for (let x = 0; x <= w + 20; x += 20) { const yy = y0 + Math.sin(x * 0.004 + i * 1.3 + t * 0.05 * k) * 22 + Math.sin(x * 0.013 + i) * 8; if (x) g.lineTo(x, yy); else g.moveTo(x, yy); }
        g.stroke();
      }
    }
    if (e === 'Air' || e === 'Water') {
      // shafts of light leaning down through it
      for (let i = 0; i < 4; i++) {
        const x = ((i * 0.31 + t * 0.012 * k) % 1.3 - 0.15) * w, a = (e === 'Air' ? 0.07 : 0.05) * dim * (0.6 + 0.4 * Math.sin(t * 0.4 * k + i * 1.7));
        const beam = g.createLinearGradient(x, 0, x + w * 0.16, 0);
        beam.addColorStop(0, `rgba(${light},0)`); beam.addColorStop(0.5, `rgba(${light},${a})`); beam.addColorStop(1, `rgba(${light},0)`);
        g.save(); g.transform(1, 0, -0.42 * this.turn, 1, 0, 0); g.fillStyle = beam; g.fillRect(x - w * 0.2, 0, w * 0.6, h); g.restore();
      }
    }
    for (let i = 0; i < this.ps.length; i++) {
      const p = this.ps[i];
      // the sign's motion: cardinal pushes out from the card, mutable turns about it, fixed barely moves
      let ax = 0, ay = 0; const dx = p.x - cx, dy = p.y - cy, d = Math.hypot(dx, dy) + 1;
      if (sig.mode === 'Cardinal') { ax = (dx / d) * 26; ay = (dy / d) * 26; }
      else if (sig.mode === 'Mutable') { ax = (-dy / d) * 34 + Math.sin(t * 0.7 + p.ph) * 12; ay = (dx / d) * 34; }
      const still = sig.mode === 'Fixed' ? 0.4 : 1;
      p.x += (p.vx * still + ax + Math.sin(t * 1.3 + p.ph) * (e === 'Fire' ? 14 : 5)) * dt * k;
      p.y += (p.vy * still * this.turn + ay) * dt * k;
      p.life -= dt * (e === 'Fire' ? 0.1 : 0.05) * k;
      const out = p.x < -140 || p.x > w + 140 || p.y < -60 || p.y > h + 60 || p.life <= 0;
      if (out) { this.ps[i] = this.spawn(w, h, false); continue; }

      const tw = 0.6 + 0.4 * Math.sin(t * (e === 'Fire' ? 9 : 2.2) * k + p.ph);
      if (e === 'Fire') {
        const a = Math.min(1, p.life * 1.6) * tw * dim;
        g.fillStyle = `rgba(${p.kind ? '255,240,210' : p.life > 0.55 ? light : body},${a})`;
        g.beginPath(); g.arc(p.x, p.y, p.s, 0, TAU); g.fill();
        g.fillStyle = `rgba(${body},${a * 0.16})`; g.beginPath(); g.arc(p.x, p.y, p.s * 4, 0, TAU); g.fill();
        if (p.kind) { g.strokeStyle = `rgba(${light},${a * 0.5})`; g.lineWidth = p.s * 0.8; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - p.vx * 0.12, p.y - p.vy * 0.12 * this.turn); g.stroke(); }
      } else if (e === 'Water') {
        g.strokeStyle = `rgba(${p.kind ? light : tint},${0.34 * tw * dim})`; g.lineWidth = 1;
        g.beginPath(); g.arc(p.x, p.y, p.s, 0, TAU); g.stroke();
        g.fillStyle = `rgba(255,255,255,${0.3 * tw * dim})`; g.beginPath(); g.arc(p.x - p.s * 0.3, p.y - p.s * 0.3, p.s * 0.22, 0, TAU); g.fill();
      } else if (e === 'Air') {
        const a = 0.42 * tw * dim, tail = g.createLinearGradient(p.x - p.s, p.y, p.x, p.y);
        tail.addColorStop(0, `rgba(${body},0)`); tail.addColorStop(1, `rgba(${p.kind ? light : body},${a})`);
        g.strokeStyle = tail; g.lineWidth = p.kind ? 1.6 : 1; g.beginPath(); g.moveTo(p.x - p.s, p.y); g.lineTo(p.x, p.y); g.stroke();
      } else if (p.kind) {
        // a crystal catching the light: a four-pointed glint
        const a = Math.max(0, Math.sin(t * 1.6 * k + p.ph)) * dim, r = p.s * 5;
        g.strokeStyle = `rgba(${light},${a})`; g.lineWidth = 1;
        g.beginPath(); g.moveTo(p.x - r, p.y); g.lineTo(p.x + r, p.y); g.moveTo(p.x, p.y - r); g.lineTo(p.x, p.y + r); g.stroke();
        g.fillStyle = `rgba(255,255,255,${a})`; g.beginPath(); g.arc(p.x, p.y, 1.1, 0, TAU); g.fill();
      } else {
        g.fillStyle = `rgba(${tint},${0.5 * tw * dim})`; g.fillRect(p.x, p.y, p.s, p.s);
      }
    }
  }

  /** The Moon: the disc itself, high and huge, with its light lying on the water. */
  private moonrise(g: CanvasRenderingContext2D, w: number, h: number, cx: number, cy: number, t: number, dim: number) {
    // the card stands against the disc, so the Moon is bigger than the card on any screen
    const up = this.turn >= 0, r = w < 700 ? w * 0.56 : Math.min(w, h) * 0.36, my = cy - this.turn * h * 0.06;
    g.globalCompositeOperation = 'lighter';
    const halo = g.createRadialGradient(cx, my, r * 0.6, cx, my, r * 3.4);
    halo.addColorStop(0, `rgba(206,220,255,${0.42 * dim})`); halo.addColorStop(0.3, `rgba(150,176,255,${0.14 * dim})`); halo.addColorStop(1, 'rgba(120,150,255,0)');
    g.fillStyle = halo; g.fillRect(0, 0, w, h);
    g.globalCompositeOperation = 'source-over';
    if (moonDisc) {
      g.globalAlpha = 0.96 * dim; g.save(); g.translate(cx, my); if (!up) g.rotate(Math.PI); g.drawImage(moonDisc, -r, -r, r * 2, r * 2); g.restore(); g.globalAlpha = 1;
    } else { g.fillStyle = `rgba(200,208,236,${0.5 * dim})`; g.beginPath(); g.arc(cx, my, r, 0, TAU); g.fill(); }
    // thin cloud crossing its face
    g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 3; i++) {
      const x = cx + (((t * 0.012 * (1 + i * 0.4) + i * 0.37) % 1) - 0.5) * r * 5, y = my + (i - 1) * r * 0.5, cr = r * (0.9 + i * 0.2), veil = g.createRadialGradient(x, y, 0, x, y, cr);
      veil.addColorStop(0, `rgba(170,190,255,${0.13 * dim})`); veil.addColorStop(1, 'rgba(150,170,255,0)');
      g.save(); g.translate(0, y); g.scale(1, 0.22); g.translate(0, -y); g.fillStyle = veil; g.fillRect(x - cr, y - cr, cr * 2, cr * 2); g.restore();
    }
    // the sea under it: a horizon, and the Moon's road of broken light coming toward us
    g.globalCompositeOperation = 'lighter';
    const dir = up ? 1 : -1, y0 = up ? Math.max(h * 0.6, my + r * 0.82) : Math.min(h * 0.4, my - r * 0.82), deep = up ? h - y0 : y0;
    const line = g.createLinearGradient(0, 0, w, 0); line.addColorStop(0, 'rgba(180,200,255,0)'); line.addColorStop(0.5, `rgba(200,216,255,${0.4 * dim})`); line.addColorStop(1, 'rgba(180,200,255,0)');
    g.fillStyle = line; g.fillRect(0, y0, w, 1);
    for (let i = 0; i < (this.lite ? 60 : 110); i++) {
      const f = (i * 0.618034) % 1, y = y0 + dir * f * f * deep, half = (6 + f * 46) * (0.6 + 0.4 * Math.sin(i * 3.1)), spread = r * 0.34 + f * w * 0.24;
      const x = cx + Math.sin(i * 12.9898) * spread + Math.sin(t * 0.6 + i) * 6, a = (0.1 + 0.3 * Math.pow(Math.max(0, Math.sin(t * (0.8 + (i % 5) * 0.22) + i * 1.7)), 3)) * (1 - f * 0.5) * dim;
      g.fillStyle = `rgba(210,224,255,${a})`; g.fillRect(x - half, y, half * 2, 1.4);
    }
  }

  /** The Tower: lightning that forks down the sky, and what it shakes loose. */
  private storm(g: CanvasRenderingContext2D, w: number, h: number, cx: number, cy: number, t: number, dt: number) {
    this.nextBolt -= dt * 1000;
    if (this.nextBolt <= 0) {
      const x0 = cx + rnd(-w * 0.4, w * 0.4), down = this.turn >= 0, y0 = down ? -10 : h + 10, y1 = cy + rnd(-h * 0.1, h * 0.25);
      const walk = (x: number, y: number, yEnd: number, step: number): [number, number][] => {
        const pts: [number, number][] = [[x, y]];
        while (down ? y < yEnd : y > yEnd) { y += (down ? 1 : -1) * rnd(step * 0.5, step); x += rnd(-step, step) * 0.9; pts.push([x, y]); }
        return pts;
      };
      const pts = walk(x0, y0, y1, 34), branch: [number, number][][] = [];
      for (let i = 2; i < pts.length - 1; i += 2) if (Math.random() < 0.5) branch.push(walk(pts[i][0], pts[i][1], pts[i][1] + (down ? 1 : -1) * rnd(60, 170), 20));
      this.bolts.push({ pts, at: t, branch }); this.flash = 1;
      this.nextBolt = rnd(700, 2600) / this.sig.tempo * (this.lite ? 1.4 : 1);
    }
    // the thunderhead, rolling in overhead and lit from inside when it strikes
    g.globalCompositeOperation = 'lighter';
    const sky = this.turn >= 0 ? 0 : h;
    for (let i = 0; i < 6; i++) {
      const x = (((i * 0.21 + t * 0.014 * (1 + (i % 3) * 0.5)) % 1.4) - 0.2) * w, y = sky + (this.turn >= 0 ? 1 : -1) * h * (0.02 + (i % 3) * 0.07), r = w * (0.26 + (i % 2) * 0.1);
      const cloud = g.createRadialGradient(x, y, 0, x, y, r);
      cloud.addColorStop(0, `rgba(150,34,22,${0.26 + this.flash * 0.5})`); cloud.addColorStop(1, 'rgba(120,20,14,0)');
      g.save(); g.translate(0, y); g.scale(1, 0.42); g.translate(0, -y); g.fillStyle = cloud; g.fillRect(x - r, y - r, r * 2, r * 2); g.restore();
    }
    // rain driven across the whole sky
    g.strokeStyle = 'rgba(255,176,160,0.2)'; g.lineWidth = 1; g.beginPath();
    for (let i = 0, n = this.lite ? 50 : 120, dn = this.turn >= 0 ? 1 : -1; i < n; i++) {
      const f = (i * 0.618034 + t * (1.5 + (i % 5) * 0.22)) % 1, y = (dn > 0 ? 0 : h) + dn * (f * h * 1.2 - h * 0.1), x = ((i * 0.754877) % 1) * w * 1.4 - f * h * 0.3;
      g.moveTo(x, y); g.lineTo(x - 13, y + dn * 50);
    }
    g.stroke();
    g.lineJoin = 'round'; g.lineCap = 'round';
    this.bolts = this.bolts.filter((b) => t - b.at < 0.55);
    for (const b of this.bolts) {
      const age = (t - b.at) / 0.55, a = (1 - age) * (0.7 + 0.3 * Math.sin(age * 60));
      const line = (pts: [number, number][], wide: number) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.lineWidth = wide; g.stroke(); };
      g.strokeStyle = `rgba(255,70,40,${a * 0.14})`; line(b.pts, 44);
      g.strokeStyle = `rgba(255,90,60,${a * 0.4})`; line(b.pts, 14);
      g.strokeStyle = `rgba(255,240,228,${a})`; line(b.pts, 3.2);
      g.strokeStyle = `rgba(255,200,180,${a * 0.7})`; for (const br of b.branch) line(br, 1.5);
    }
  }
}

export class Atmosphere {
  private g: CanvasRenderingContext2D;
  private now: Weather | null = null;
  private old: Weather | null = null;
  private flood = 1;          // 0 → 1 as the new weather spreads from the card
  private w = 0; private h = 0; private dpr = 1;
  private raf = 0; private last = 0; private t = 0;
  private still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  readonly lite = matchMedia('(max-width: 760px), (pointer: coarse)').matches || (navigator.hardwareConcurrency ?? 8) <= 4;
  /** Where the card is, as fractions of the screen. */
  cx = 0.5; cy = 0.42;
  /** 1 upright, -1 reversed. */
  turn = 1;
  /** 0 to 1: how far the reader has scrolled into the words; the weather dims to let them be read. */
  hush = 0;
  /** Set while a page covers the weather: the last picture stays and nothing more is drawn. */
  private rest = false;
  pause(on: boolean) { if (on === this.rest) return; this.rest = on; if (!on) this.start(); }

  constructor(private canvas: HTMLCanvasElement) {
    this.g = canvas.getContext('2d', { alpha: false })!;
    new ResizeObserver(() => { this.size(); if (this.still || this.rest) this.frame(performance.now()); }).observe(canvas);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) this.start(); });
  }

  /** Changes the weather. The new one floods out from behind the card. */
  set(sig: Signature, instant = false) {
    this.old = instant || this.still ? null : this.now;
    this.now = new Weather(sig, this.lite);
    this.flood = this.old ? 0 : 1;
    this.start();
  }

  start() {
    this.size();
    if (this.still) { this.frame(performance.now()); return; }
    if (this.raf) return;
    const tick = (ms: number) => {
      if (document.hidden || this.rest || !this.canvas.isConnected) { this.raf = 0; return; }
      this.raf = requestAnimationFrame(tick);
      if (this.lite && ms - this.last < 30) return;
      this.frame(ms);
    };
    this.raf = requestAnimationFrame(tick);
  }

  /** Redraws once, for a page that is standing still. */
  nudge() { if (this.still) this.frame(performance.now()); }

  private size() {
    const c = this.canvas, w = c.clientWidth, h = c.clientHeight; if (!w || !h) return;
    const dpr = Math.min(this.lite ? 1.25 : 1.5, window.devicePixelRatio || 1);
    if (w === this.w && h === this.h && dpr === this.dpr) return;
    this.w = w; this.h = h; this.dpr = dpr; c.width = Math.round(w * dpr); c.height = Math.round(h * dpr);
  }

  private frame(ms: number) {
    const { g, w, h } = this; if (!w || !this.now) return;
    const dt = this.still ? 0 : Math.min(0.05, (ms - (this.last || ms)) / 1000); this.last = ms; this.t += dt;
    const cx = this.cx * w, cy = this.cy * h;
    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    if (this.old && this.flood < 1) {
      this.flood = Math.min(1, this.flood + dt / 1.35);
      const k = 1 - Math.pow(1 - this.flood, 3), r = k * Math.hypot(Math.max(cx, w - cx), Math.max(cy, h - cy)) * 1.06;
      this.old.draw(g, w, h, cx, cy, this.t, dt, this.turn);
      g.save(); g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.clip();
      this.now.draw(g, w, h, cx, cy, this.t, dt, this.turn);
      g.restore();
      // the lip of the flood, bright where the new weather meets the old
      g.globalCompositeOperation = 'lighter';
      const [, body, light] = MATTER[this.now.sig.element], fade = 1 - this.flood * this.flood, edge = g.createRadialGradient(cx, cy, Math.max(0, r - 150), cx, cy, r + 30);
      edge.addColorStop(0, `rgba(${body},0)`); edge.addColorStop(0.7, `rgba(${body},${0.5 * fade})`); edge.addColorStop(0.83, `rgba(${light},${0.95 * fade})`); edge.addColorStop(0.86, `rgba(255,255,255,${0.8 * fade})`); edge.addColorStop(1, `rgba(${body},0)`);
      g.fillStyle = edge; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'source-over';
      if (this.flood >= 1) this.old = null;
    } else {
      this.now.draw(g, w, h, cx, cy, this.t, dt, this.turn);
    }
    if (this.hush > 0.01) { g.globalCompositeOperation = 'source-over'; g.fillStyle = `rgba(2,3,6,${0.5 * this.hush})`; g.fillRect(0, 0, w, h); }
  }
}
