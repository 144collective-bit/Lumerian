// A scene of its own for each of the trumps (and, numbered 111 to 114, for the four ranks of the court), drawn over the card's elemental weather and behind its drifting
// matter. Each takes the picture on the card and sets it loose on the whole page: the Hermit's lantern in the
// dark, the Wheel turning behind the card, the Sun's disc, the World's wreath. The Tower and the Moon are in
// atmosphere.ts, because they keep state of their own.

/** The card's size on screen in pixels, kept up to date by the page so a scene can frame the card. */
export const card = { w: 300, h: 527 };
/** How far each trump's sky is darkened before its scene is drawn, 0 to 1. */
export const DARK: Record<number, number> = { 2: 0.5, 9: 0.78, 13: 0.8, 15: 0.82, 16: 0.8, 17: 0.6, 21: 0.45, 7: 0.4, 12: 0.25 };

export interface Ctx { g: CanvasRenderingContext2D; w: number; h: number; cx: number; cy: number; t: number; dim: number; lite: boolean; body: string; light: string; tint: string }
const TAU = Math.PI * 2;
const hash = (i: number) => { const s = Math.sin(i * 12.9898 + 4.1) * 43758.5453; return s - Math.floor(s); };

function glow(g: CanvasRenderingContext2D, x: number, y: number, r: number, col: string, a: number) {
  const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(${col},${a})`); q.addColorStop(1, `rgba(${col},0)`);
  g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2);
}
function rays(g: CanvasRenderingContext2D, x: number, y: number, n: number, len: number, wide: number, rot: number, col: string, a: number, from = 0, to = TAU) {
  const q = g.createRadialGradient(x, y, 0, x, y, len); q.addColorStop(0, `rgba(${col},${a})`); q.addColorStop(1, `rgba(${col},0)`); g.fillStyle = q;
  for (let i = 0; i < n; i++) { const an = from + ((to - from) * i) / n + rot; g.beginPath(); g.moveTo(x, y); g.arc(x, y, len * (i % 2 ? 0.72 : 1), an - wide, an + wide); g.closePath(); g.fill(); }
}
function star(g: CanvasRenderingContext2D, x: number, y: number, r: number, points: number, inner: number, rot: number, col: string, a: number) {
  g.fillStyle = `rgba(${col},${a})`; g.beginPath();
  for (let i = 0; i < points * 2; i++) { const an = rot + (i * Math.PI) / points, q = i % 2 ? r * inner : r; g.lineTo(x + Math.cos(an) * q, y + Math.sin(an) * q); }
  g.closePath(); g.fill();
}
/** The figure eight that stands over the Magician and Strength. */
function lemniscate(g: CanvasRenderingContext2D, x: number, y: number, r: number, t: number, col: string, a: number) {
  const at = (u: number): [number, number] => { const s = Math.sin(u), c = Math.cos(u), d = 1 + s * s; return [x + (r * c) / d, y + (r * s * c) / d]; };
  g.strokeStyle = `rgba(${col},${a})`; g.lineWidth = 2; g.beginPath();
  for (let i = 0; i <= 64; i++) { const [px, py] = at((i / 64) * TAU); if (i) g.lineTo(px, py); else g.moveTo(px, py); }
  g.stroke();
  const [bx, by] = at(t * 0.9); glow(g, bx, by, r * 0.3, '255,255,255', a);
}
function pillar(g: CanvasRenderingContext2D, x: number, wd: number, h: number, fill: string, edge: string) {
  g.globalCompositeOperation = 'source-over'; g.fillStyle = fill; g.fillRect(x - wd / 2, 0, wd, h);
  g.globalCompositeOperation = 'lighter'; g.fillStyle = edge; g.fillRect(x - wd / 2, 0, 1.5, h); g.fillRect(x + wd / 2 - 1.5, 0, 1.5, h);
  for (let i = 1; i < 6; i++) g.fillRect(x - wd / 2 + (wd * i) / 6, 0, 0.6, h);
}
/** Things falling (or, with a negative speed, rising) across the whole page, each on its own track. */
function fall(c: Ctx, n: number, speed: number, drift: number, draw: (x: number, y: number, i: number) => void) {
  for (let i = 0; i < (c.lite ? n * 0.5 : n); i++) {
    const f = (((hash(i) + c.t * speed * (0.6 + hash(i + 50) * 0.8)) % 1) + 1) % 1;
    draw(hash(i + 9) * c.w + Math.sin(c.t * 0.7 + i) * drift, f * (c.h + 40) - 20, i);
  }
}
function peaks(g: CanvasRenderingContext2D, w: number, y: number, H: number, n: number, seed: number, fill: string, edge: string) {
  g.globalCompositeOperation = 'source-over'; g.beginPath(); g.moveTo(0, y);
  for (let i = 0; i <= n; i++) g.lineTo((i / n) * w, y - H * (i % 2 ? 0.4 + 0.6 * hash(i + seed) : 0.12 * hash(i + seed + 7)));
  g.lineTo(w, y); g.closePath(); g.fillStyle = fill; g.fill();
  g.globalCompositeOperation = 'lighter'; g.strokeStyle = edge; g.lineWidth = 1; g.stroke();
}

export function scene(n: number, c: Ctx) {
  const { g, w, h, cx, cy, t, dim, body, light, tint } = c, S = Math.min(w, h), cw = card.w, ch = card.h, top = cy - ch / 2, bot = cy + ch / 2;
  g.globalCompositeOperation = 'lighter'; g.lineCap = 'round'; g.lineJoin = 'round';
  switch (n) {
    case 0: { // The Fool: the white sun behind him, the edge under his foot, and the long drop of open air
      const sx = Math.max(w * 0.14, cx - cw * 1.55), sy = Math.max(h * 0.1, top - ch * 0.02); // up and to the left, clear of the planet on the card's other shoulder
      glow(g, sx, sy, S * 0.7, '255,246,210', 0.42 * dim); rays(g, sx, sy, 24, S * 0.6, 0.03, t * 0.03, '255,250,225', 0.2 * dim);
      g.fillStyle = `rgba(255,252,240,${0.9 * dim})`; g.beginPath(); g.arc(sx, sy, S * 0.07, 0, TAU); g.fill();
      g.globalCompositeOperation = 'source-over'; g.fillStyle = 'rgba(8,10,24,0.86)'; g.beginPath();
      g.moveTo(0, h); g.lineTo(0, cy + ch * 0.1); g.lineTo(cx - cw * 0.9, cy + ch * 0.2); g.lineTo(cx - cw * 0.1, bot - ch * 0.06); g.lineTo(cx + cw * 0.16, bot + ch * 0.05); g.lineTo(cx - cw * 0.05, h); g.closePath(); g.fill();
      g.globalCompositeOperation = 'lighter'; g.strokeStyle = `rgba(${light},${0.5 * dim})`; g.lineWidth = 1.2; g.beginPath(); g.moveTo(0, cy + ch * 0.1); g.lineTo(cx - cw * 0.9, cy + ch * 0.2); g.lineTo(cx - cw * 0.1, bot - ch * 0.06); g.lineTo(cx + cw * 0.16, bot + ch * 0.05); g.stroke();
      fall(c, 40, -0.05, 26, (x, y, i) => { g.fillStyle = `rgba(255,255,255,${(0.3 + 0.4 * hash(i)) * dim})`; g.save(); g.translate(x, y); g.rotate(t * 0.6 + i); g.fillRect(-4, -1, 8, 2); g.restore(); });
      break;
    }
    case 1: { // The Magician: as above, so below, with the four elements answering his hand
      const beam = g.createLinearGradient(cx - cw * 0.5, 0, cx + cw * 0.5, 0); beam.addColorStop(0, `rgba(${light},0)`); beam.addColorStop(0.5, `rgba(${light},${0.34 * dim})`); beam.addColorStop(1, `rgba(${light},0)`);
      g.fillStyle = beam; g.fillRect(cx - cw * 0.5, 0, cw, h);
      lemniscate(g, cx, top - Math.min(46, top * 0.5), cw * 0.42, t, '255,246,200', 0.9 * dim);
      ['255,80,40', '60,140,255', '250,226,120', '110,200,100'].forEach((col, i) => {
        const a = t * 0.35 + (i * TAU) / 4, x = cx + Math.cos(a) * cw * 1.25, y = cy + Math.sin(a) * ch * 0.62;
        glow(g, x, y, S * 0.11, col, 0.8 * dim); g.fillStyle = `rgba(255,255,255,${0.9 * dim})`; g.beginPath(); g.arc(x, y, 3, 0, TAU); g.fill();
        g.strokeStyle = `rgba(${col},${0.25 * dim})`; g.lineWidth = 1; g.beginPath(); g.ellipse(cx, cy, cw * 1.25, ch * 0.62, 0, a - 0.9, a); g.stroke();
      });
      break;
    }
    case 2: { // The High Priestess: the black pillar and the white, the veil between, and the Moon at her feet
      const pw = cw * 0.34, px = Math.min(cw * 1.02, w * 0.42);
      pillar(g, cx - px, pw, h, 'rgba(2,3,8,0.94)', `rgba(${light},${0.3 * dim})`); pillar(g, cx + px, pw, h, `rgba(214,222,246,${0.34 * dim})`, `rgba(255,255,255,${0.5 * dim})`);
      g.strokeStyle = `rgba(${light},${0.09 * dim})`; g.lineWidth = 1; g.beginPath();
      for (let i = 0; i < 26; i++) { const x0 = cx - px + pw / 2 + ((px * 2 - pw) * i) / 25; g.moveTo(x0, 0); for (let y = 0; y <= h; y += 30) g.lineTo(x0 + Math.sin(y * 0.012 + t * 0.5 + i * 0.4) * 7, y); }
      g.stroke();
      const my = bot + Math.min(60, (h - bot) * 0.5); glow(g, cx, my, cw * 0.9, '200,214,255', 0.4 * dim);
      g.strokeStyle = `rgba(226,234,255,${0.9 * dim})`; g.lineWidth = 2.4; g.beginPath(); g.arc(cx, my - cw * 0.18, cw * 0.26, 0.15 * Math.PI, 0.85 * Math.PI); g.stroke();
      break;
    }
    case 3: { // The Empress: ripe wheat at her feet, twelve stars for a crown, petals on the air
      for (let i = 0; i < 12; i++) { const a = Math.PI * (1.12 + (0.76 * i) / 11), x = cx + Math.cos(a) * cw * 1.15, y = top + ch * 0.3 + Math.sin(a) * ch * 0.5; star(g, x, y, 7 + 3 * Math.sin(t * 1.4 + i), 6, 0.45, t * 0.2, '255,244,200', (0.6 + 0.4 * Math.sin(t * 1.4 + i)) * dim); glow(g, x, y, 26, light, 0.3 * dim); }
      g.lineWidth = 1.4;
      for (let i = 0, m = c.lite ? 40 : 90; i < m; i++) {
        const x0 = (i / m) * w + hash(i) * 12, H = h * (0.16 + 0.16 * hash(i + 3)), sway = Math.sin(t * 0.8 + x0 * 0.01) * 16 + Math.sin(t * 1.7 + i) * 4, x1 = x0 + sway, y1 = h - H;
        g.strokeStyle = `rgba(${i % 3 ? '230,190,90' : '160,200,90'},${(0.3 + 0.3 * hash(i + 8)) * dim})`; g.beginPath(); g.moveTo(x0, h); g.quadraticCurveTo(x0, h - H * 0.5, x1, y1); g.stroke();
        g.fillStyle = `rgba(250,214,120,${0.6 * dim})`; g.beginPath(); g.ellipse(x1, y1, 2.2, 8, sway * 0.02, 0, TAU); g.fill();
      }
      fall(c, 26, 0.03, 30, (x, y, i) => { g.fillStyle = `rgba(255,150,170,${0.5 * dim})`; g.beginPath(); g.ellipse(x, y, 4, 2.2, t + i, 0, TAU); g.fill(); });
      break;
    }
    case 4: { // The Emperor: red rock, a stone throne squared behind him, and a hard sun coming up
      glow(g, cx, bot, S * 0.6, '255,90,40', 0.4 * dim); g.fillStyle = `rgba(255,150,90,${0.7 * dim})`; g.beginPath(); g.arc(cx, bot + ch * 0.02, cw * 0.95, Math.PI, TAU); g.fill();
      peaks(g, w, h, h * 0.52, 9, 4, 'rgba(46,8,6,0.9)', `rgba(255,120,70,${0.5 * dim})`); peaks(g, w, h, h * 0.3, 13, 40, 'rgba(18,3,3,0.94)', `rgba(255,160,100,${0.4 * dim})`);
      // the throne: a tall stepped back that rises out of the rock and fades into it, with a ram's horn on each post
      const tw = cw * 0.74, ty = top - ch * 0.16, st = cw * 0.16, back = () => {
        g.beginPath(); g.moveTo(cx - tw, bot + ch * 0.2); g.lineTo(cx - tw, ty + st * 2); g.lineTo(cx - tw + st, ty + st * 2); g.lineTo(cx - tw + st, ty + st); g.lineTo(cx - tw + st * 2, ty + st); g.lineTo(cx - tw + st * 2, ty);
        g.lineTo(cx + tw - st * 2, ty); g.lineTo(cx + tw - st * 2, ty + st); g.lineTo(cx + tw - st, ty + st); g.lineTo(cx + tw - st, ty + st * 2); g.lineTo(cx + tw, ty + st * 2); g.lineTo(cx + tw, bot + ch * 0.2);
      };
      const stone = g.createLinearGradient(0, ty, 0, bot + ch * 0.2); stone.addColorStop(0, 'rgba(40,30,32,0.86)'); stone.addColorStop(0.7, 'rgba(34,14,12,0.6)'); stone.addColorStop(1, 'rgba(34,14,12,0)');
      g.globalCompositeOperation = 'source-over'; back(); g.fillStyle = stone; g.fill();
      const rim = g.createLinearGradient(0, ty, 0, bot + ch * 0.2); rim.addColorStop(0, `rgba(${light},${0.75 * dim})`); rim.addColorStop(0.75, `rgba(${light},${0.2 * dim})`); rim.addColorStop(1, `rgba(${light},0)`);
      g.globalCompositeOperation = 'lighter'; back(); g.strokeStyle = rim; g.lineWidth = 1.5; g.stroke();
      for (const sx of [-1, 1]) {
        const hx = cx + sx * (tw + st * 0.1), hy = ty + st * 2;
        g.strokeStyle = `rgba(${light},${0.7 * dim})`; g.lineWidth = 1.8; g.beginPath();
        for (let a = 0; a < 10; a += 0.2) { const r = cw * 0.02 + a * cw * 0.012, x = hx + sx * Math.cos(a + 1.6) * r, y = hy + Math.sin(a + 1.6) * r; if (a) g.lineTo(x, y); else g.moveTo(x, y); }
        g.stroke(); glow(g, hx, hy, cw * 0.2, '255,170,110', 0.3 * dim);
      }
      break;
    }
    case 5: { // The Hierophant: the vault of a great church, light coming down the nave, and the triple cross
      const shaft = g.createLinearGradient(0, 0, 0, h); shaft.addColorStop(0, `rgba(255,236,190,${0.5 * dim})`); shaft.addColorStop(1, 'rgba(255,236,190,0)');
      g.fillStyle = shaft; g.beginPath(); g.moveTo(cx - cw * 0.2, 0); g.lineTo(cx + cw * 0.2, 0); g.lineTo(cx + cw * 1.3, h); g.lineTo(cx - cw * 1.3, h); g.closePath(); g.fill();
      g.lineWidth = 1.6;
      for (let i = -3; i <= 3; i++) {
        const span = Math.max(cw * 1.5, w * 0.24), x0 = cx + i * span - span / 2, x1 = x0 + span, base = h * 0.92, spring = h * 0.34, apex = spring - span * 0.62;
        g.strokeStyle = `rgba(${light},${(0.42 - Math.abs(i) * 0.08) * dim})`; g.beginPath(); g.moveTo(x0, base); g.lineTo(x0, spring); g.quadraticCurveTo(x0, apex + span * 0.14, (x0 + x1) / 2, apex); g.quadraticCurveTo(x1, apex + span * 0.14, x1, spring); g.lineTo(x1, base); g.stroke();
        g.beginPath(); g.moveTo(x0 + span * 0.12, base); g.lineTo(x0 + span * 0.12, spring); g.quadraticCurveTo(x0 + span * 0.12, apex + span * 0.3, (x0 + x1) / 2, apex + span * 0.16); g.quadraticCurveTo(x1 - span * 0.12, apex + span * 0.3, x1 - span * 0.12, spring); g.lineTo(x1 - span * 0.12, base); g.stroke();
      }
      const ty = Math.max(30, top - 54); g.strokeStyle = `rgba(255,240,200,${0.9 * dim})`; g.lineWidth = 2.4; g.beginPath(); g.moveTo(cx, ty - 22); g.lineTo(cx, ty + 30);
      [[-16, 9], [-6, 15], [4, 21]].forEach(([dy, half]) => { g.moveTo(cx - half, ty + dy); g.lineTo(cx + half, ty + dy); }); g.stroke(); glow(g, cx, ty, 70, '255,230,170', 0.4 * dim);
      break;
    }
    case 6: { // The Lovers: the angel's sun overhead, and two lights that keep circling each other
      const ay = Math.max(10, top - ch * 0.12); glow(g, cx, ay, S * 0.62, '255,226,150', 0.5 * dim); rays(g, cx, ay, 22, S * 0.75, 0.035, Math.sin(t * 0.2) * 0.04, '255,236,180', 0.24 * dim, 0.06 * Math.PI, 0.94 * Math.PI);
      const a = t * 0.45, rx = cw * 1.2, ry = ch * 0.34, p = [[cx + Math.cos(a) * rx, cy + Math.sin(a) * ry, '255,110,140'], [cx - Math.cos(a) * rx, cy - Math.sin(a) * ry, '110,170,255']] as const;
      g.strokeStyle = `rgba(255,255,255,${0.16 * dim})`; g.lineWidth = 1; g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, 0, TAU); g.stroke();
      for (const [x, y, col] of p) { glow(g, x, y, S * 0.2, col, 0.75 * dim); g.fillStyle = `rgba(255,255,255,${0.95 * dim})`; g.beginPath(); g.arc(x, y, 4, 0, TAU); g.fill(); for (let k = 1; k < 14; k++) { const b = a - k * 0.07 * (col === p[0][2] ? 1 : 1), s = col === p[0][2] ? 1 : -1; g.fillStyle = `rgba(${col},${(0.4 - k * 0.028) * dim})`; g.beginPath(); g.arc(cx + s * Math.cos(b) * rx, cy + s * Math.sin(b) * ry, 3 - k * 0.15, 0, TAU); g.fill(); } }
      break;
    }
    case 7: { // The Chariot: a canopy of stars overhead and the whole world streaming past
      for (let i = 0; i < (c.lite ? 50 : 110); i++) { const x = hash(i) * w, y = hash(i + 20) * h * 0.5, tw = 0.4 + 0.6 * Math.abs(Math.sin(t * (0.8 + hash(i + 3)) + i)); star(g, x, y, 1.5 + 4 * hash(i + 7), 4, 0.3, 0, '230,240,255', tw * 0.8 * dim); }
      g.lineWidth = 1.4;
      for (let i = 0, m = c.lite ? 40 : 90; i < m; i++) {
        const y = h * (0.3 + 0.7 * hash(i + 2)), sp = 0.5 + hash(i + 5) * 0.9, f = (hash(i) + t * sp) % 1, side = i % 2 ? 1 : -1, x = cx + side * (cw * 0.6 + f * (w * 0.5 + 100)), len = 40 + 200 * f;
        const tail = g.createLinearGradient(x, y, x - side * len, y); tail.addColorStop(0, `rgba(${i % 4 ? light : tint},${0.55 * f * dim})`); tail.addColorStop(1, `rgba(${light},0)`);
        g.strokeStyle = tail; g.beginPath(); g.moveTo(x, y); g.lineTo(x - side * len, y); g.stroke();
      }
      // the two sphinxes that pull it, as a matched pair of moons: one light, one dark, each lit along its outer edge
      const mr = cw * 0.17, my = bot - ch * 0.12;
      for (const sd of [-1, 1]) {
        const mx = cx + sd * (cw * 0.5 + mr * 1.9);
        glow(g, mx, my, mr * 2.6, sd < 0 ? '235,242,255' : light, (sd < 0 ? 0.4 : 0.22) * dim);
        const face = g.createRadialGradient(mx + sd * mr * 0.5, my - mr * 0.3, mr * 0.1, mx, my, mr);
        if (sd < 0) { face.addColorStop(0, `rgba(255,255,255,${0.95 * dim})`); face.addColorStop(1, `rgba(170,190,230,${0.85 * dim})`); }
        else { face.addColorStop(0, 'rgba(26,34,60,0.95)'); face.addColorStop(1, 'rgba(2,4,12,0.95)'); }
        g.globalCompositeOperation = 'source-over'; g.fillStyle = face; g.beginPath(); g.arc(mx, my, mr, 0, TAU); g.fill();
        g.globalCompositeOperation = 'lighter'; g.strokeStyle = `rgba(${light},${(sd < 0 ? 0.3 : 0.85) * dim})`; g.lineWidth = 1.6; g.beginPath(); g.arc(mx, my, mr, sd < 0 ? 0 : -1.9, sd < 0 ? TAU : 1.1); g.stroke();
      }
      break;
    }
    case 8: { // Strength: a mane of gold that breathes, and the figure eight over her head
      const pulse = 0.9 + 0.1 * Math.sin(t * 1.2);
      rays(g, cx, cy, 44, S * 0.8 * pulse, 0.034, t * 0.02, '255,190,70', 0.3 * dim); rays(g, cx, cy, 30, S * 0.56 * pulse, 0.05, -t * 0.03, '255,230,150', 0.3 * dim); glow(g, cx, cy, S * 0.5, '255,170,50', 0.4 * dim);
      lemniscate(g, cx, top - Math.min(44, top * 0.5), cw * 0.4, t, '255,250,220', 0.9 * dim);
      break;
    }
    case 9: { // The Hermit: night on the mountain, snow coming down, and one lantern with a star in it
      peaks(g, w, h, h * 0.42, 7, 11, 'rgba(14,18,30,0.96)', `rgba(190,206,240,${0.4 * dim})`); peaks(g, w, h, h * 0.2, 11, 30, 'rgba(4,6,12,0.98)', `rgba(220,230,255,${0.3 * dim})`);
      fall(c, 110, 0.035, 18, (x, y, i) => { g.fillStyle = `rgba(230,238,255,${(0.25 + 0.5 * hash(i + 1)) * dim})`; g.beginPath(); g.arc(x, y, 0.8 + 1.6 * hash(i + 2), 0, TAU); g.fill(); });
      const lx = cx - cw * 0.92, ly = top + ch * 0.3, fl = 0.86 + 0.14 * Math.sin(t * 7) * Math.sin(t * 2.3);
      glow(g, lx, ly, S * 0.62, '255,214,130', 0.34 * fl * dim); glow(g, lx, ly, S * 0.2, '255,236,180', 0.7 * fl * dim); rays(g, lx, ly, 6, S * 0.4, 0.02, t * 0.05, '255,240,200', 0.4 * fl * dim);
      star(g, lx, ly, 15, 3, 0.5, -Math.PI / 2, '255,250,225', dim); star(g, lx, ly, 15, 3, 0.5, Math.PI / 2, '255,250,225', dim);
      g.strokeStyle = `rgba(255,230,170,${0.7 * dim})`; g.lineWidth = 1.4; g.strokeRect(lx - 13, ly - 20, 26, 40); g.beginPath(); g.moveTo(lx, ly - 20); g.lineTo(lx, ly - 44); g.stroke();
      break;
    }
    case 10: { // The Wheel of Fortune: the wheel itself, turning behind the card, with the four watchers in the corners
      const R0 = Math.max(cw * 1.15, S * 0.44), a = t * 0.12;
      glow(g, cx, cy, R0 * 1.5, tint, 0.3 * dim); g.lineWidth = 2;
      [1, 0.8, 0.52].forEach((f, i) => { g.strokeStyle = `rgba(${i === 1 ? '255,255,255' : light},${(0.6 - i * 0.12) * dim})`; g.beginPath(); g.arc(cx, cy, R0 * f, 0, TAU); g.stroke(); });
      g.strokeStyle = `rgba(${light},${0.5 * dim})`; g.beginPath(); for (let i = 0; i < 8; i++) { const an = a + (i * TAU) / 8; g.moveTo(cx + Math.cos(an) * R0 * 0.52, cy + Math.sin(an) * R0 * 0.52); g.lineTo(cx + Math.cos(an) * R0, cy + Math.sin(an) * R0); } g.stroke();
      for (let i = 0; i < 8; i++) { const an = a + (i * TAU) / 8 + TAU / 16, x = cx + Math.cos(an) * R0 * 0.9, y = cy + Math.sin(an) * R0 * 0.9; star(g, x, y, 8, 4, 0.36, an, '255,244,210', 0.9 * dim); glow(g, x, y, 30, light, 0.5 * dim); }
      g.lineWidth = 1; g.strokeStyle = `rgba(${tint},${0.5 * dim})`; g.beginPath(); for (let i = 0; i < 72; i++) { const an = -a * 1.6 + (i * TAU) / 72, r1 = R0 * (i % 6 ? 1.06 : 1.12); g.moveTo(cx + Math.cos(an) * R0 * 1.02, cy + Math.sin(an) * R0 * 1.02); g.lineTo(cx + Math.cos(an) * r1, cy + Math.sin(an) * r1); } g.stroke();
      [[0, 0, '255,200,90'], [w, 0, '120,170,255'], [0, h, '120,210,120'], [w, h, '255,110,70']].forEach(([x, y, col], i) => glow(g, x as number, y as number, S * 0.36, col as string, (0.3 + 0.12 * Math.sin(t + i * 1.6)) * dim));
      break;
    }
    case 11: { // Justice: two pillars, the sword's upright line, and a pair of scales that never quite stop
      const px = Math.min(cw * 1.02, w * 0.42); pillar(g, cx - px, cw * 0.3, h, 'rgba(40,36,60,0.8)', `rgba(${light},${0.4 * dim})`); pillar(g, cx + px, cw * 0.3, h, 'rgba(40,36,60,0.8)', `rgba(${light},${0.4 * dim})`);
      const sw = g.createLinearGradient(cx - 14, 0, cx + 14, 0); sw.addColorStop(0, 'rgba(255,255,255,0)'); sw.addColorStop(0.5, `rgba(255,255,255,${0.7 * dim})`); sw.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = sw; g.fillRect(cx - 14, 0, 28, h);
      const by = Math.max(26, top - 40), tip = Math.sin(t * 0.7) * 0.06, half = Math.min(cw * 1.35, w * 0.46), ex = Math.cos(tip) * half, ey = Math.sin(tip) * half;
      g.strokeStyle = `rgba(255,236,190,${0.95 * dim})`; g.lineWidth = 2.2; g.beginPath(); g.moveTo(cx - ex, by - ey); g.lineTo(cx + ex, by + ey); g.stroke(); glow(g, cx, by, 40, '255,236,190', 0.6 * dim);
      for (const s of [-1, 1]) { const x = cx + s * ex, y = by + s * ey, drop = ch * 0.34; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 30, y + drop); g.moveTo(x, y); g.lineTo(x + 30, y + drop); g.stroke(); g.lineWidth = 2; g.beginPath(); g.arc(x, y + drop, 30, 0, Math.PI); g.stroke(); glow(g, x, y + drop + 8, 44, light, 0.4 * dim); }
      break;
    }
    case 12: { // The Hanged Man: the living tree he hangs from, the halo round his head, and rain that falls upward
      g.strokeStyle = `rgba(150,220,170,${0.7 * dim})`; g.lineWidth = 5; g.beginPath(); g.moveTo(cx - cw * 1.5, Math.max(16, top - 30)); g.lineTo(cx + cw * 1.5, Math.max(16, top - 30)); g.moveTo(cx - cw * 1.1, 0); g.lineTo(cx - cw * 1.1, h); g.moveTo(cx + cw * 1.1, 0); g.lineTo(cx + cw * 1.1, h); g.stroke();
      for (let i = 0; i < 14; i++) { const x = cx - cw * 1.5 + (cw * 3 * i) / 13, y = Math.max(16, top - 30); g.fillStyle = `rgba(140,230,150,${0.6 * dim})`; g.beginPath(); g.ellipse(x, y - 9 * (i % 2 ? 1 : -1), 4, 9, 0.5 * (i % 2 ? 1 : -1), 0, TAU); g.fill(); }
      const hy = bot - ch * 0.2, pulse = 0.85 + 0.15 * Math.sin(t * 1.1); glow(g, cx, hy, cw * 1.5 * pulse, '255,236,150', 0.6 * dim); rays(g, cx, hy, 28, cw * 1.7 * pulse, 0.03, t * 0.04, '255,240,170', 0.3 * dim);
      g.lineWidth = 1.2; fall(c, 80, -0.09, 4, (x, y, i) => { g.strokeStyle = `rgba(${light},${(0.2 + 0.3 * hash(i)) * dim})`; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 16 + 20 * hash(i + 4)); g.stroke(); });
      break;
    }
    case 13: { // Death: a black field, the sun coming up between two towers, and ash coming down like snow
      const hy = Math.min(h * 0.72, bot - ch * 0.1); glow(g, cx, hy, S * 0.6, '255,214,150', 0.5 * dim);
      g.fillStyle = `rgba(255,240,205,${0.95 * dim})`; g.beginPath(); g.arc(cx, hy, cw * 0.62, Math.PI, TAU); g.fill(); rays(g, cx, hy, 16, S * 0.7, 0.02, 0, '255,236,190', 0.22 * dim, Math.PI, TAU);
      g.globalCompositeOperation = 'source-over'; g.fillStyle = 'rgba(2,2,4,0.96)'; g.fillRect(0, hy, w, h - hy);
      for (const s of [-1, 1]) { const x = cx + s * Math.min(cw * 1.5, w * 0.44), tw = cw * 0.34; g.fillRect(x - tw / 2, hy - ch * 0.5, tw, ch * 0.5); g.beginPath(); g.moveTo(x - tw / 2 - 5, hy - ch * 0.5); g.lineTo(x, hy - ch * 0.62); g.lineTo(x + tw / 2 + 5, hy - ch * 0.5); g.fill(); }
      g.globalCompositeOperation = 'lighter'; g.fillStyle = `rgba(255,236,200,${0.5 * dim})`; g.fillRect(0, hy, w, 1);
      fall(c, 120, 0.03, 22, (x, y, i) => { g.fillStyle = `rgba(210,210,220,${(0.2 + 0.4 * hash(i)) * dim})`; g.save(); g.translate(x, y); g.rotate(t * 0.4 + i); g.fillRect(-2.5, -1, 5, 2); g.restore(); });
      const rx = cx + cw * 0.95, ry = top + ch * 0.2; glow(g, rx, ry, 60, '255,255,255', 0.34 * dim); for (let i = 0; i < 5; i++) { const a = t * 0.1 + (i * TAU) / 5; g.fillStyle = `rgba(255,255,255,${0.85 * dim})`; g.beginPath(); g.ellipse(rx + Math.cos(a) * 9, ry + Math.sin(a) * 9, 9, 6.5, a, 0, TAU); g.fill(); }
      break;
    }
    case 14: { // Temperance: the rainbow over her, and the water passing between the two cups without a drop lost
      const ry = cy + ch * 0.1, r0 = Math.max(cw * 1.3, S * 0.5); ['255,90,90', '255,170,80', '255,236,120', '120,220,140', '110,170,255', '170,130,255'].forEach((col, i) => { g.strokeStyle = `rgba(${col},${0.34 * dim})`; g.lineWidth = 9; g.beginPath(); g.arc(cx, ry, r0 - i * 10, Math.PI * 1.04, Math.PI * 1.96); g.stroke(); });
      const x0 = cx - cw * 1.15, y0 = cy + ch * 0.24, x1 = cx + cw * 1.15, y1 = cy - ch * 0.2, at = (u: number): [number, number] => [x0 + (x1 - x0) * u, y0 + (y1 - y0) * u + Math.sin(u * Math.PI * 3 + t * 2) * 12];
      g.strokeStyle = `rgba(150,210,255,${0.5 * dim})`; g.lineWidth = 5; g.beginPath(); for (let i = 0; i <= 40; i++) { const [x, y] = at(i / 40); if (i) g.lineTo(x, y); else g.moveTo(x, y); } g.stroke();
      for (let i = 0; i < 16; i++) { const [x, y] = at((i / 16 + t * 0.16) % 1); glow(g, x, y, 16, '230,244,255', 0.8 * dim); }
      for (const [x, y] of [[x0, y0], [x1, y1]]) { glow(g, x, y, 70, '255,226,150', 0.6 * dim); g.strokeStyle = `rgba(255,236,180,${0.9 * dim})`; g.lineWidth = 2; g.beginPath(); g.moveTo(x - 16, y - 16); g.lineTo(x - 9, y + 14); g.lineTo(x + 9, y + 14); g.lineTo(x + 16, y - 16); g.stroke(); }
      break;
    }
    case 15: { // The Devil: the star turned upside down, the loose chains, and a red light from under the floor
      glow(g, cx, h, S * 0.9, '255,40,20', (0.5 + 0.08 * Math.sin(t * 3)) * dim);
      const r0 = Math.max(cw * 1.25, S * 0.42), pt = (i: number): [number, number] => { const a = Math.PI / 2 + (i * 2 * TAU) / 5; return [cx + Math.cos(a) * r0, cy + Math.sin(a) * r0]; };
      g.strokeStyle = `rgba(255,60,40,${(0.6 + 0.2 * Math.sin(t * 1.5)) * dim})`; g.lineWidth = 2; g.beginPath(); for (let i = 0; i <= 5; i++) { const [x, y] = pt(i); if (i) g.lineTo(x, y); else g.moveTo(x, y); } g.stroke(); g.lineWidth = 1; g.beginPath(); g.arc(cx, cy, r0, 0, TAU); g.stroke();
      for (const s of [-1, 1]) for (let i = 0; i <= 26; i++) { const u = i / 26, x = cx + s * (w * 0.5 - (w * 0.5 - cw * 0.4) * u), y = u * (bot - 10) + Math.sin(u * Math.PI) * (h * 0.2 + Math.sin(t * 0.8 + s) * 10); g.strokeStyle = `rgba(190,170,170,${0.6 * dim})`; g.lineWidth = 1.6; g.beginPath(); g.ellipse(x, y, 7, 4, (i % 2 ? 0 : Math.PI / 2) + s * u, 0, TAU); g.stroke(); }
      break;
    }
    case 17: { // The Star: one great star and seven small ones over still water, and the water poured back
      const sy = Math.max(S * 0.1, top - ch * 0.02), big = cw * 0.5 * (0.94 + 0.06 * Math.sin(t * 1.3));
      glow(g, cx, sy, S * 0.6, '200,224,255', 0.4 * dim); rays(g, cx, sy, 8, S * 0.9, 0.012, t * 0.02, '255,255,255', 0.5 * dim); star(g, cx, sy, big, 8, 0.36, t * 0.02, '255,250,220', dim);
      for (let i = 0; i < 7; i++) { const a = Math.PI * (1.05 + (0.9 * i) / 6), x = cx + Math.cos(a) * Math.max(cw * 1.3, w * 0.36), y = sy + ch * 0.2 + Math.sin(a) * ch * 0.3, tw = 0.6 + 0.4 * Math.sin(t * 1.7 + i * 2); star(g, x, y, 13 * tw, 8, 0.36, 0, '255,255,255', tw * dim); glow(g, x, y, 40, '190,214,255', 0.4 * tw * dim); }
      for (const s of [-1, 1]) { const px = cx + s * cw * 1.05, py = Math.min(h - 40, bot + 6); g.strokeStyle = `rgba(190,224,255,${0.5 * dim})`; g.lineWidth = 2; g.beginPath(); g.moveTo(cx + s * cw * 0.5, cy + ch * 0.1); g.quadraticCurveTo(px, cy + ch * 0.1, px, py); g.stroke(); for (let k = 0; k < 4; k++) { const f = (t * 0.25 + k / 4) % 1; g.strokeStyle = `rgba(200,230,255,${0.6 * (1 - f) * dim})`; g.lineWidth = 1.4; g.beginPath(); g.ellipse(px, py, f * cw * 0.8, f * cw * 0.22, 0, 0, TAU); g.stroke(); } }
      break;
    }
    case 19: { // The Sun: the disc itself behind the card, straight rays and wavy ones by turns, and gold on the air
      const r0 = Math.max(cw * 0.95, S * 0.3); glow(g, cx, cy, S * 1.1, '255,200,70', 0.5 * dim);
      rays(g, cx, cy, 22, S * 1.1, 0.05, t * 0.04, '255,226,120', 0.4 * dim); rays(g, cx, cy, 22, S * 0.8, 0.028, t * 0.04 + TAU / 44, '255,250,210', 0.4 * dim);
      const d = g.createRadialGradient(cx, cy, r0 * 0.2, cx, cy, r0); d.addColorStop(0, `rgba(255,252,224,${dim})`); d.addColorStop(0.8, `rgba(255,214,90,${0.95 * dim})`); d.addColorStop(1, `rgba(255,160,40,${0.7 * dim})`);
      g.globalCompositeOperation = 'source-over'; g.fillStyle = d; g.beginPath(); g.arc(cx, cy, r0, 0, TAU); g.fill(); g.globalCompositeOperation = 'lighter';
      fall(c, 70, -0.04, 20, (x, y, i) => { const tw = 0.5 + 0.5 * Math.sin(t * 2 + i); g.fillStyle = `rgba(255,236,150,${0.7 * tw * dim})`; g.beginPath(); g.arc(x, y, 1 + 2 * hash(i + 2), 0, TAU); g.fill(); });
      break;
    }
    case 20: { // Judgement: the trumpet's light from overhead, its call ringing down, and everything below rising to it
      const cone = g.createLinearGradient(0, 0, 0, h); cone.addColorStop(0, `rgba(255,240,200,${0.7 * dim})`); cone.addColorStop(1, 'rgba(255,220,160,0)');
      g.fillStyle = cone; g.beginPath(); g.moveTo(cx - 20, 0); g.lineTo(cx + 20, 0); g.lineTo(cx + Math.max(cw * 2, w * 0.5), h); g.lineTo(cx - Math.max(cw * 2, w * 0.5), h); g.closePath(); g.fill(); glow(g, cx, 0, S * 0.6, '255,236,180', 0.6 * dim);
      for (let k = 0; k < 6; k++) { const f = (t * 0.22 + k / 6) % 1; g.strokeStyle = `rgba(255,246,220,${0.6 * (1 - f) * dim})`; g.lineWidth = 3 * (1 - f) + 0.6; g.beginPath(); g.arc(cx, -20, f * h * 1.1 + 30, Math.PI * 0.2, Math.PI * 0.8); g.stroke(); }
      const bx = cx + cw * 0.95, by = top + ch * 0.16; g.fillStyle = `rgba(255,255,255,${0.22 * dim})`; g.fillRect(bx - 22, by - 22, 44, 44); g.fillStyle = `rgba(255,60,50,${0.9 * dim})`; g.fillRect(bx - 22, by - 4, 44, 8); g.fillRect(bx - 4, by - 22, 8, 44);
      g.lineWidth = 1.6; fall(c, 90, -0.12, 6, (x, y, i) => { g.strokeStyle = `rgba(${i % 3 ? light : '255,250,230'},${(0.3 + 0.4 * hash(i)) * dim})`; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 20 + 30 * hash(i + 4)); g.stroke(); });
      break;
    }
    case 111: { // a Page: a first star over a bare horizon, and one green shoot coming up to meet it
      const hy = Math.min(h * 0.8, bot + (h - bot) * 0.3), sx = cx + cw * 0.95, sy = top + ch * 0.1, tw = 0.8 + 0.2 * Math.sin(t * 2);
      g.fillStyle = `rgba(${light},${0.5 * dim})`; g.fillRect(0, hy, w, 1); glow(g, cx, hy, S * 0.7, body, 0.3 * dim);
      glow(g, sx, sy, S * 0.3, light, 0.5 * tw * dim); rays(g, sx, sy, 4, S * 0.34, 0.012, 0, '255,255,255', 0.7 * tw * dim); star(g, sx, sy, 12 * tw, 4, 0.3, 0, '255,255,255', dim);
      for (const s of [-1, 1]) for (let i = 0; i < 5; i++) {
        const x0 = cx + s * (cw * 0.8 + i * cw * 0.34), grow = 0.6 + 0.4 * Math.sin(t * 0.5 + i * 1.3 + s), H = ch * (0.16 + 0.07 * hash(i + s * 9)) * grow, sway = Math.sin(t * 0.9 + i + s) * 8;
        g.strokeStyle = `rgba(150,226,130,${0.8 * dim})`; g.lineWidth = 1.8; g.beginPath(); g.moveTo(x0, hy); g.quadraticCurveTo(x0, hy - H * 0.6, x0 + sway, hy - H); g.stroke();
        for (const l of [-1, 1]) { g.fillStyle = `rgba(170,236,140,${0.75 * dim})`; g.beginPath(); g.ellipse(x0 + sway + l * 7, hy - H + 3, 8, 3.4, l * -0.6, 0, TAU); g.fill(); }
      }
      break;
    }
    case 112: { // a Knight: the charge, with the ground streaming under him and his lance of light ahead
      g.lineWidth = 1.6;
      for (let i = 0, m = c.lite ? 50 : 120; i < m; i++) {
        const y = h * hash(i + 2), sp = 0.5 + hash(i + 5) * 1.1, f = (hash(i) + t * sp) % 1, x = w * 1.2 - f * w * 1.5, len = 60 + 260 * hash(i + 7), low = y > bot - ch * 0.2 ? 1.5 : 1;
        const tail = g.createLinearGradient(x, y, x + len, y); tail.addColorStop(0, `rgba(${i % 4 ? light : '255,255,255'},${0.5 * low * dim * (i % 3 ? 0.5 : 1)})`); tail.addColorStop(1, `rgba(${body},0)`);
        g.strokeStyle = tail; g.beginPath(); g.moveTo(x, y); g.lineTo(x + len, y); g.stroke();
      }
      const lx0 = cx - cw * 1.7, ly0 = cy + ch * 0.2, lx1 = cx + cw * 1.9, ly1 = cy - ch * 0.42, pulse = 0.8 + 0.2 * Math.sin(t * 3);
      g.strokeStyle = `rgba(255,250,230,${0.9 * dim})`; g.lineWidth = 2.4; g.beginPath(); g.moveTo(lx0, ly0); g.lineTo(lx1, ly1); g.stroke();
      glow(g, lx1, ly1, S * 0.22 * pulse, light, 0.8 * dim); star(g, lx1, ly1, 14 * pulse, 4, 0.3, Math.atan2(ly1 - ly0, lx1 - lx0), '255,255,255', dim);
      fall(c, 30, 0.2, 0, (x, y, i) => { g.fillStyle = `rgba(${light},${0.5 * hash(i) * dim})`; g.beginPath(); g.arc(w - ((x + t * 300 * (0.5 + hash(i))) % w), bot + hash(i + 3) * (h - bot), 1.6, 0, TAU); g.fill(); });
      break;
    }
    case 113: { // a Queen: the high-backed throne, her crown of seven stars, and still water at her feet
      const tw = cw * 1.5, ty = top - ch * 0.16;
      g.globalCompositeOperation = 'source-over'; g.fillStyle = 'rgba(8,8,16,0.6)'; g.beginPath(); g.moveTo(cx - tw / 2, bot + ch * 0.1); g.lineTo(cx - tw / 2, cy - ch * 0.1); g.quadraticCurveTo(cx - tw / 2, ty, cx, ty - ch * 0.08); g.quadraticCurveTo(cx + tw / 2, ty, cx + tw / 2, cy - ch * 0.1); g.lineTo(cx + tw / 2, bot + ch * 0.1); g.closePath(); g.fill();
      g.globalCompositeOperation = 'lighter'; g.strokeStyle = `rgba(${light},${0.7 * dim})`; g.lineWidth = 1.6; g.stroke(); glow(g, cx, cy, S * 0.6, body, 0.3 * dim);
      for (let i = 0; i < 7; i++) { const a = Math.PI * (1.18 + (0.64 * i) / 6), x = cx + Math.cos(a) * tw * 0.62, y = ty + ch * 0.2 + Math.sin(a) * ch * 0.34, k = 0.7 + 0.3 * Math.sin(t * 1.5 + i * 1.1), big = i === 3 ? 1.7 : 1; star(g, x, y, 9 * k * big, 5, 0.42, -Math.PI / 2, '255,250,225', k * dim); glow(g, x, y, 34 * big, light, 0.5 * k * dim); }
      const py = Math.min(h - 26, bot + (h - bot) * 0.55); for (let k = 0; k < 5; k++) { const f = (t * 0.12 + k / 5) % 1; g.strokeStyle = `rgba(${light},${0.5 * (1 - f) * dim})`; g.lineWidth = 1.4; g.beginPath(); g.ellipse(cx, py, f * w * 0.5, f * w * 0.08, 0, 0, TAU); g.stroke(); }
      break;
    }
    case 114: { // a King: pillars, a squared throne of stone, and the crown's rays standing over his head
      const px = Math.min(cw * 1.3, w * 0.45); pillar(g, cx - px, cw * 0.26, h, 'rgba(10,10,16,0.82)', `rgba(${light},${0.5 * dim})`); pillar(g, cx + px, cw * 0.26, h, 'rgba(10,10,16,0.82)', `rgba(${light},${0.5 * dim})`);
      const tw = cw * 1.7, ty = top - ch * 0.12;
      g.globalCompositeOperation = 'source-over'; g.fillStyle = 'rgba(10,10,18,0.66)'; g.fillRect(cx - tw / 2, ty, tw, bot + ch * 0.12 - ty); g.fillRect(cx - tw * 0.36, ty - ch * 0.06, tw * 0.72, ch * 0.06);
      g.globalCompositeOperation = 'lighter'; g.strokeStyle = `rgba(${light},${0.7 * dim})`; g.lineWidth = 1.6; g.strokeRect(cx - tw / 2, ty, tw, bot + ch * 0.12 - ty); g.strokeRect(cx - tw * 0.36, ty - ch * 0.06, tw * 0.72, ch * 0.06);
      const cyy = Math.max(34, ty - ch * 0.1), pulse = 0.9 + 0.1 * Math.sin(t * 1.3); glow(g, cx, cyy, S * 0.4, '255,220,130', 0.5 * dim); rays(g, cx, cyy + 10, 9, S * 0.5 * pulse, 0.03, 0, '255,230,150', 0.4 * dim, Math.PI * 1.08, Math.PI * 2.02);
      g.strokeStyle = `rgba(255,236,170,${dim})`; g.lineWidth = 2.6; g.beginPath(); const hw = cw * 0.34; g.moveTo(cx - hw, cyy + 14); for (let i = 0; i <= 8; i++) g.lineTo(cx - hw + (hw * 2 * i) / 8, cyy + (i % 2 ? -14 - (i === 4 ? 0 : 0) : 6) - (i === 4 ? 10 : 0)); g.lineTo(cx + hw, cyy + 14); g.closePath(); g.stroke();
      break;
    }
    case 21: { // The World: the wreath about the dancer, turning, and the four living creatures at the corners of the sky
      for (let i = 0; i < (c.lite ? 60 : 140); i++) { const tw = 0.4 + 0.6 * Math.abs(Math.sin(t * (0.5 + hash(i + 3)) + i)); g.fillStyle = `rgba(230,236,255,${tw * 0.7 * dim})`; g.fillRect(hash(i) * w, hash(i + 20) * h, 1.4, 1.4); }
      const rx = cw * 1.02, ry = ch * 0.66, m = 64; glow(g, cx, cy, ry * 1.4, tint, 0.3 * dim);
      for (let i = 0; i < m; i++) { const a = t * 0.08 + (i * TAU) / m, x = cx + Math.cos(a) * rx, y = cy + Math.sin(a) * ry, tan = Math.atan2(Math.cos(a) * ry, -Math.sin(a) * rx); for (const s of [-1, 1]) { g.fillStyle = `rgba(${i % 4 ? '90,200,110' : '200,236,140'},${0.75 * dim})`; g.beginPath(); g.ellipse(x + Math.cos(tan + s * 1.2) * 7, y + Math.sin(tan + s * 1.2) * 7, 9, 3.6, tan + s * 0.6, 0, TAU); g.fill(); } }
      for (const a of [-Math.PI / 2, Math.PI / 2]) { const x = cx + Math.cos(a) * rx, y = cy + Math.sin(a) * ry; g.strokeStyle = `rgba(255,90,90,${0.9 * dim})`; g.lineWidth = 2.4; g.beginPath(); g.moveTo(x - 12, y - 6); g.lineTo(x + 12, y + 6); g.moveTo(x - 12, y + 6); g.lineTo(x + 12, y - 6); g.stroke(); }
      [[0, 0, '150,190,255'], [w, 0, '255,214,120'], [0, h, '130,214,130'], [w, h, '255,120,80']].forEach(([x, y, col], i) => { glow(g, x as number, y as number, S * 0.42, col as string, (0.4 + 0.12 * Math.sin(t * 0.8 + i * 1.6)) * dim); rays(g, x as number, y as number, 10, S * 0.5, 0.02, t * 0.03 * (i % 2 ? 1 : -1), col as string, 0.2 * dim); });
      break;
    }
  }
}
