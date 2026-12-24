// The one quiet movement in each door's picture: light running round the Magician's infinity sign, leaves drifting by
// the wand, drops falling by the cup, a glint along the blade and a slow shine across the coin. Drawn on a small canvas
// over the picture, in the picture's own 240 × 320 box. hall.ts calls draw() for each door in sight.
const TAU = Math.PI * 2, W = 240, H = 320;
type G = CanvasRenderingContext2D;
export type Draw = (g: G, t: number) => void;
const frac = (x: number) => x - Math.floor(x), ease = (k: number) => k * k * (3 - 2 * k);

export function glow(g: G, x: number, y: number, r: number, col: string, a: number) {
  if (a <= 0.004) return; const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(${col},${a})`); q.addColorStop(0.35, `rgba(${col},${a * 0.4})`); q.addColorStop(1, `rgba(${col},0)`); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2);
}
/** Light travelling round the figure of eight, with a short tail. */
export function infinity(g: G, t: number, X = 126, Y = 77.5, R = 24, turn = 0) {
  g.save(); g.translate(X, Y); g.rotate(turn); g.translate(-X, -Y); glow(g, X, Y, 38, '255,214,130', 0.13 + 0.04 * Math.sin(t * 0.9));
  for (let i = 0; i < 16; i++) { const u = t * 0.85 - i * 0.055, s = Math.sin(u), c = Math.cos(u), d = 1 + s * s; glow(g, X + (R * c) / d, Y + (R * 1.02 * s * c) / d, 4.6 - i * 0.16, '255,244,206', 0.5 * (1 - i / 16)); }
  g.restore();
}
/** Drops like those on the card, each falling slowly on its own line. */
const DROPS: [number, number][] = [[49, 0], [57, 0.55], [163, 0.3], [168, 0.8], [118, 0.15], [140, 0.65]];
function drops(g: G, t: number) {
  DROPS.forEach(([x, o], i) => {
    const k = frac(t * 0.085 + o), low = i > 3, y0 = low ? 236 : 122, y1 = low ? 300 : i < 2 ? 165 : 158, y = y0 + (y1 - y0) * k * (0.6 + 0.4 * k), a = Math.min(1, Math.sin(Math.PI * k) * 2.2);
    g.save(); g.translate(x, y); g.globalAlpha = a; g.beginPath(); g.moveTo(-0.6, -4.8); g.bezierCurveTo(1, -2.4, 3.1, -0.6, 2.6, 1.7); g.bezierCurveTo(2.1, 3.9, -2, 4, -2.6, 1.6); g.bezierCurveTo(-3, -0.4, -0.7, -1.8, -0.6, -4.8); g.fillStyle = '#8fc4ec'; g.fill(); g.strokeStyle = '#261828'; g.lineWidth = 1; g.stroke(); g.restore();
  });
}
/** A glint that climbs the blade every seven seconds and catches at the point. */
function blade(g: G, t: number) {
  const k = frac(t / 7) * 7 / 2.2; if (k >= 1) return; const p = ease(k), x = 133.5 + 2.2 * p, y = 196 - 184 * p, a = Math.sin(Math.PI * k);
  g.save(); g.beginPath(); g.moveTo(130.5, 200); g.lineTo(141, 200); g.lineTo(142, 14); g.lineTo(136.5, 6); g.lineTo(131.5, 14); g.closePath(); g.clip(); glow(g, x, y, 26, '255,255,255', a * 0.85); g.restore();
}
/** A band of light that crosses the coin every eight seconds. */
function coin(g: G, t: number) {
  const k = frac(t / 8) * 8 / 3; if (k >= 1) return; const x = 90 + 150 * ease(k), q = g.createLinearGradient(x - 20, 0, x + 20, 14), a = 0.55 * Math.sin(Math.PI * k);
  q.addColorStop(0, 'rgba(255,250,220,0)'); q.addColorStop(0.5, `rgba(255,250,220,${a})`); q.addColorStop(1, 'rgba(255,250,220,0)');
  g.save(); g.beginPath(); g.arc(COIN[0], COIN[1], COIN[2], 0, TAU); g.clip(); g.beginPath(); g.rect(90, 40, 150, 107); g.clip(); g.fillStyle = q; g.fillRect(80, 40, 160, 130); g.restore();
}
const COIN = [155.5, 116, 58];
const DRAW: Record<string, Draw | undefined> = { major: (g, t) => infinity(g, t), cups: drops, swords: blade, pentacles: coin };

export class DoorLife {
  private stage: HTMLElement; private loose: HTMLElement | null; private cv: HTMLCanvasElement; private g: G;
  constructor(private id: string, art: HTMLElement, private lite: boolean, private more: Record<string, Draw | undefined> = {}) { this.stage = art.querySelector<HTMLElement>('.stage, .ua')!; this.loose = art.querySelector<HTMLElement>('.loose'); this.cv = art.querySelector('canvas')!; this.g = this.cv.getContext('2d')!; }
  draw(t: number) {
    const w = this.stage.clientWidth; if (!w) return;
    if (this.loose) this.loose.style.transform = `translate3d(${((Math.sin(t * 0.5) * 1.6 * w) / W).toFixed(2)}px,${((Math.sin(t * 0.37 + 1) * 2.4 * w) / W).toFixed(2)}px,0) rotate(${(Math.sin(t * 0.43) * 0.8).toFixed(3)}deg)`;
    const fx = DRAW[this.id] ?? this.more[this.id]; if (!fx) return;
    const d = Math.min(this.lite ? 1.75 : 2, devicePixelRatio || 1), cw = Math.round(w * d), ch = Math.round((w * d * H) / W), k = cw / W; if (cw !== this.cv.width || ch !== this.cv.height) { this.cv.width = cw; this.cv.height = ch; }
    this.g.setTransform(k, 0, 0, k, 0, 0); this.g.clearRect(0, 0, W, H); fx(this.g, t);
  }
}
