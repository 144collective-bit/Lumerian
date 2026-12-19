/**
 * Procedural sample illustrations, painted on a canvas at print resolution so a
 * new illustrated book opens with real full-colour artwork to work with.
 */

function rng(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Ctx = CanvasRenderingContext2D;

function canvas(w: number, h: number): [HTMLCanvasElement, Ctx] {
  const c = document.createElement('canvas');
  c.width = Math.round(w);
  c.height = Math.round(h);
  return [c, c.getContext('2d')!];
}

function stars(ctx: Ctx, w: number, h: number, count: number, rand: () => number, scale: number) {
  for (let i = 0; i < count; i++) {
    const x = rand() * w;
    const y = rand() * h;
    const r = (rand() ** 3 * 2.2 + 0.4) * scale;
    const a = 0.35 + rand() * 0.65;
    ctx.fillStyle = `rgba(255,${235 + rand() * 20},${210 + rand() * 45},${a})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let i = 0; i < count / 120; i++) {
    const x = rand() * w;
    const y = rand() * h;
    const r = (6 + rand() * 14) * scale;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r * 4);
    g.addColorStop(0, 'rgba(255,250,235,0.95)');
    g.addColorStop(0.12, 'rgba(255,240,210,0.5)');
    g.addColorStop(1, 'rgba(255,240,210,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - r * 4, y - r * 4, r * 8, r * 8);
    ctx.strokeStyle = 'rgba(255,245,225,0.55)';
    ctx.lineWidth = scale * 1.2;
    ctx.beginPath();
    ctx.moveTo(x - r * 3, y);
    ctx.lineTo(x + r * 3, y);
    ctx.moveTo(x, y - r * 3);
    ctx.lineTo(x, y + r * 3);
    ctx.stroke();
  }
}

function glow(ctx: Ctx, x: number, y: number, r: number, color: string, alpha: number) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color.replace('A', String(alpha)));
  g.addColorStop(1, color.replace('A', '0'));
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
}

export function nebula(w: number, h: number, seed = 7): HTMLCanvasElement {
  const [c, ctx] = canvas(w, h);
  const rand = rng(seed);
  const s = Math.max(w, h) / 3000;
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, '#0b0a1f');
  bg.addColorStop(0.5, '#15123a');
  bg.addColorStop(1, '#071a26');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);
  ctx.globalCompositeOperation = 'lighter';
  const palette = ['rgba(120,60,200,A)', 'rgba(40,150,170,A)', 'rgba(200,70,140,A)', 'rgba(230,170,90,A)', 'rgba(70,90,220,A)'];
  for (let i = 0; i < 70; i++) {
    const t = i / 70;
    const x = w * (0.1 + 0.8 * t + (rand() - 0.5) * 0.35);
    const y = h * (0.5 + Math.sin(t * Math.PI * 2.2 + 0.6) * 0.22 + (rand() - 0.5) * 0.3);
    glow(ctx, x, y, (180 + rand() * 520) * s, palette[Math.floor(rand() * palette.length)], 0.05 + rand() * 0.1);
  }
  ctx.globalCompositeOperation = 'source-over';
  stars(ctx, w, h, 2600, rand, s);
  return c;
}

export function mandala(w: number, h: number): HTMLCanvasElement {
  const [c, ctx] = canvas(w, h);
  const cx = w / 2;
  const cy = h / 2;
  const R = Math.min(w, h) * 0.42;
  const s = Math.min(w, h) / 2000;
  const bg = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(w, h) * 0.7);
  bg.addColorStop(0, '#2b2357');
  bg.addColorStop(0.6, '#16133a');
  bg.addColorStop(1, '#0a0920');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);
  stars(ctx, w, h, 900, rng(3), s);
  glow(ctx, cx, cy, R * 1.25, 'rgba(230,180,90,A)', 0.28);
  const gold = '#e2bd6b';
  ctx.strokeStyle = gold;
  ctx.fillStyle = gold;
  ctx.lineCap = 'round';
  // rays
  for (let i = 0; i < 72; i++) {
    const a = (i / 72) * Math.PI * 2;
    const long = i % 2 === 0;
    ctx.lineWidth = (long ? 5 : 2.5) * s;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * R * 0.56, cy + Math.sin(a) * R * 0.56);
    ctx.lineTo(cx + Math.cos(a) * R * (long ? 0.98 : 0.86), cy + Math.sin(a) * R * (long ? 0.98 : 0.86));
    ctx.stroke();
  }
  // twelve petals
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(a);
    ctx.lineWidth = 4 * s;
    ctx.beginPath();
    ctx.moveTo(R * 0.2, 0);
    ctx.quadraticCurveTo(R * 0.36, R * 0.12, R * 0.52, 0);
    ctx.quadraticCurveTo(R * 0.36, -R * 0.12, R * 0.2, 0);
    ctx.stroke();
    ctx.restore();
  }
  for (const [r, lw] of [
    [0.56, 6],
    [0.6, 2],
    [0.2, 5],
    [1.04, 3],
  ]) {
    ctx.lineWidth = lw * s;
    ctx.beginPath();
    ctx.arc(cx, cy, R * r, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(cx, cy, R * 0.07, 0, Math.PI * 2);
  ctx.fill();
  // zodiac dots
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + Math.PI / 12;
    ctx.beginPath();
    ctx.arc(cx + Math.cos(a) * R * 1.12, cy + Math.sin(a) * R * 1.12, 10 * s, 0, Math.PI * 2);
    ctx.fill();
  }
  return c;
}

export function moonPhases(w: number, h: number): HTMLCanvasElement {
  const [c, ctx] = canvas(w, h);
  const s = w / 2400;
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#0c1230');
  bg.addColorStop(1, '#2a3f6e');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);
  stars(ctx, w, h * 0.8, 700, rng(11), s);
  const n = 7;
  const r = Math.min(w / (n * 2.6), h * 0.17);
  for (let i = 0; i < n; i++) {
    const x = (w / (n + 1)) * (i + 1);
    const y = h * 0.4 - Math.sin((i / (n - 1)) * Math.PI) * h * 0.12;
    glow(ctx, x, y, r * 2.2, 'rgba(240,230,200,A)', 0.18);
    ctx.fillStyle = '#1b2446';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    // lit part: phase from new (0) to full (3) back to new
    const phase = i / (n - 1); // 0..1
    const k = Math.cos(phase * Math.PI * 2); // 1 new, -1 full
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.clip();
    ctx.fillStyle = '#f2e6c4';
    ctx.beginPath();
    if (phase <= 0.5) {
      ctx.arc(x, y, r, -Math.PI / 2, Math.PI / 2);
      ctx.ellipse(x, y, Math.abs(k) * r, r, 0, Math.PI / 2, -Math.PI / 2, k < 0);
    } else {
      ctx.arc(x, y, r, Math.PI / 2, -Math.PI / 2);
      ctx.ellipse(x, y, Math.abs(k) * r, r, 0, -Math.PI / 2, Math.PI / 2, k < 0);
    }
    ctx.fill();
    ctx.restore();
  }
  // hills
  const hills = ['#18224a', '#111a3a', '#0b1129'];
  hills.forEach((col, j) => {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(0, h);
    const base = h * (0.72 + j * 0.08);
    for (let x = 0; x <= w; x += w / 60) ctx.lineTo(x, base - Math.sin(x / w * Math.PI * (2 + j) + j) * h * 0.06 - Math.sin(x / w * 17 + j * 3) * h * 0.01);
    ctx.lineTo(w, h);
    ctx.fill();
  });
  return c;
}

export function starChart(w: number, h: number): HTMLCanvasElement {
  const [c, ctx] = canvas(w, h);
  const rand = rng(21);
  const s = Math.max(w, h) / 3000;
  const bg = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, Math.max(w, h) * 0.75);
  bg.addColorStop(0, '#1b2d5c');
  bg.addColorStop(1, '#091231');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = 'rgba(201,164,92,0.35)';
  ctx.lineWidth = 2 * s;
  const cx = w / 2;
  const cy = h * 0.45;
  for (let r = 1; r <= 6; r++) {
    ctx.beginPath();
    ctx.arc(cx, cy, (Math.min(w, h) / 12) * r, 0, Math.PI * 2);
    ctx.stroke();
  }
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(a) * w, cy + Math.sin(a) * w);
    ctx.stroke();
  }
  stars(ctx, w, h, 1400, rand, s);
  // constellations
  ctx.lineWidth = 3 * s;
  for (let k = 0; k < 9; k++) {
    const ox = rand() * w * 0.8 + w * 0.1;
    const oy = rand() * h * 0.8 + h * 0.1;
    const pts: [number, number][] = [];
    let x = ox;
    let y = oy;
    for (let i = 0; i < 4 + Math.floor(rand() * 4); i++) {
      pts.push([x, y]);
      x += (rand() - 0.5) * 420 * s;
      y += (rand() - 0.5) * 420 * s;
    }
    ctx.strokeStyle = 'rgba(226,189,107,0.8)';
    ctx.beginPath();
    pts.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
    ctx.stroke();
    for (const [px, py] of pts) {
      glow(ctx, px, py, 34 * s, 'rgba(255,240,200,A)', 0.8);
      ctx.fillStyle = '#fff6dd';
      ctx.beginPath();
      ctx.arc(px, py, 7 * s, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  return c;
}

export function dawn(w: number, h: number): HTMLCanvasElement {
  const [c, ctx] = canvas(w, h);
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#2b2357');
  sky.addColorStop(0.35, '#7b4a8f');
  sky.addColorStop(0.58, '#e07a5f');
  sky.addColorStop(0.75, '#f2c38b');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);
  stars(ctx, w, h * 0.3, 300, rng(5), w / 3000);
  const sunY = h * 0.66;
  glow(ctx, w * 0.5, sunY, w * 0.6, 'rgba(255,214,150,A)', 0.55);
  ctx.fillStyle = '#fff1cf';
  ctx.beginPath();
  ctx.arc(w * 0.5, sunY, w * 0.11, 0, Math.PI * 2);
  ctx.fill();
  const layers = ['#9a5a7d', '#6e3f72', '#4a2f63', '#2e2250', '#1b1638'];
  layers.forEach((col, j) => {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(0, h);
    const base = h * (0.66 + j * 0.07);
    for (let x = 0; x <= w; x += w / 80) {
      ctx.lineTo(x, base - Math.abs(Math.sin((x / w) * Math.PI * (1.5 + j * 0.7) + j * 1.7)) * h * (0.12 - j * 0.015));
    }
    ctx.lineTo(w, h);
    ctx.fill();
  });
  return c;
}

export function toBlob(c: HTMLCanvasElement, quality = 0.9): Promise<Blob> {
  return new Promise((res) => c.toBlob((b) => res(b!), 'image/jpeg', quality));
}
