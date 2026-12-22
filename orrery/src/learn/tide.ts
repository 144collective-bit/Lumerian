// The great cup in "Rising tide": water poured in with each right answer, a little spilt with each slip.
import type { Feed } from './flame';

interface Drop { x: number; y: number; vx: number; vy: number; r: number }

export function tide(host: HTMLElement, still: boolean): Feed {
  const cv = document.createElement('canvas'); cv.className = 'pyre'; cv.setAttribute('aria-hidden', 'true'); host.prepend(cv);
  const g = cv.getContext('2d'), drops: Drop[] = [];
  let k = 0.1, shown = 0.1, pour = 0, slosh = 0.3, last = 0, raf = 0, W = 0, H = 0;
  /** The cup's measures: middle, half width at the rim, where the rim and the bottom of the bowl lie, and its foot. */
  const cup = () => { const tall = Math.min(230, innerHeight * 0.255), rx = Math.min(W * 0.4, tall * 0.72), top = H - tall - 12; return { x: W / 2, rx, top, low: top + tall * 0.68, foot: H - 14, tall }; };
  const bowl = (c: ReturnType<typeof cup>, inset = 0) => { g!.beginPath(); g!.moveTo(c.x - c.rx + inset, c.top); g!.bezierCurveTo(c.x - c.rx + inset, c.top + (c.low - c.top) * 0.75, c.x - c.rx * 0.42, c.low - inset, c.x, c.low - inset); g!.bezierCurveTo(c.x + c.rx * 0.42, c.low - inset, c.x + c.rx - inset, c.top + (c.low - c.top) * 0.75, c.x + c.rx - inset, c.top); };
  function draw(t: number) {
    if (!g) return; const c = cup(), rim = c.rx * 0.13, level = c.low - (c.low - c.top) * (0.03 + 0.95 * shown); g.clearRect(0, 0, W, H);
    // the far side of the rim, then the glass-dark bowl
    bowl(c); g.fillStyle = 'rgba(8,14,30,.72)'; g.fill(); g.lineWidth = 2; g.strokeStyle = 'rgba(214,170,92,.7)'; g.beginPath(); g.ellipse(c.x, c.top, c.rx, rim, 0, Math.PI, Math.PI * 2); g.stroke();
    // the water, two waves deep
    g.save(); bowl(c, 3); g.lineTo(c.x + c.rx - 3, c.top - 14); g.lineTo(c.x - c.rx + 3, c.top - 14); g.closePath(); g.clip();
    for (const [i, tone] of ['rgba(38,96,190,.85)', 'rgba(84,176,255,.8)'].entries()) {
      const a = (still ? 0 : 1.5 + slosh * 9) * (i ? 1 : 1.3), y0 = level - (i ? 0 : 4); g.beginPath(); g.moveTo(c.x - c.rx, H);
      for (let x = c.x - c.rx; x <= c.x + c.rx; x += 6) g.lineTo(x, y0 + Math.sin(x / 26 + t / (i ? 420 : 560) + i * 2) * a);
      g.lineTo(c.x + c.rx, H); g.closePath(); const w = g.createLinearGradient(0, level - 8, 0, c.low); w.addColorStop(0, tone); w.addColorStop(1, 'rgba(16,40,110,.95)'); g.fillStyle = w; g.fill();
    }
    g.restore();
    if (pour > 0) { const w = 5 + 9 * Math.min(1, pour * 2), s = g.createLinearGradient(0, 0, 0, level); s.addColorStop(0, 'rgba(150,214,255,0)'); s.addColorStop(0.35, 'rgba(150,214,255,.75)'); s.addColorStop(1, 'rgba(214,240,255,.95)'); g.fillStyle = s; g.beginPath(); g.moveTo(c.x - w * 0.6, 0); g.lineTo(c.x + w * 0.6, 0); g.lineTo(c.x + w * 0.4 + Math.sin(t / 60) * 1.5, level); g.lineTo(c.x - w * 0.4 + Math.sin(t / 70) * 1.5, level); g.fill(); }
    g.fillStyle = 'rgba(150,210,255,.9)'; for (const d of drops) { g.beginPath(); g.arc(d.x, d.y, d.r, 0, 7); g.fill(); }
    // the gold: near rim, bowl, stem, knot and foot
    const gold = g.createLinearGradient(c.x - c.rx, 0, c.x + c.rx, 0); for (const [at, tone] of [[0, '#a8742c'], [0.3, '#ffe9b0'], [0.55, '#d9a24a'], [0.8, '#fff0c4'], [1, '#9c6a26']] as const) gold.addColorStop(at, tone);
    g.strokeStyle = gold; g.fillStyle = gold; g.lineWidth = 3.5; g.shadowColor = 'rgba(255,214,130,.55)'; g.shadowBlur = 8 + 20 * Math.max(0, shown - 0.6);
    bowl(c); g.stroke(); g.beginPath(); g.ellipse(c.x, c.top, c.rx, rim, 0, 0, Math.PI); g.stroke(); g.shadowBlur = 0;
    const s = c.rx * 0.07, f = c.rx * 0.46, mid = (c.low + c.foot) / 2;
    g.beginPath(); g.moveTo(c.x - s, c.low - 1); g.lineTo(c.x + s, c.low - 1); g.quadraticCurveTo(c.x + s * 0.8, c.foot - 10, c.x + f, c.foot - 2); g.quadraticCurveTo(c.x, c.foot + 9, c.x - f, c.foot - 2); g.quadraticCurveTo(c.x - s * 0.8, c.foot - 10, c.x - s, c.low - 1); g.fill();
    g.beginPath(); g.ellipse(c.x, mid - 4, s * 2, s * 1.2, 0, 0, 7); g.fill();
  }
  const splash = (n: number, wide: number, up: number) => { const c = cup(); for (let i = 0; i < n; i++) { const side = Math.random() < 0.5 ? -1 : 1; drops.push({ x: c.x + side * (wide ? c.rx * (0.92 + Math.random() * 0.1) : Math.random() * c.rx * 0.3), y: wide ? c.top : c.low - (c.low - c.top) * shown, vx: side * (20 + Math.random() * 90), vy: -up * (0.5 + Math.random() * 0.6), r: 1.5 + Math.random() * 2.6 }); } };
  function frame(t: number) {
    raf = requestAnimationFrame(frame); const dt = Math.min(0.05, (t - (last || t)) / 1000); last = t;
    shown += (k - shown) * Math.min(1, dt * 3.2); pour = Math.max(0, pour - dt); slosh = Math.max(0.12, slosh - dt * 0.7);
    if (k >= 1 && drops.length < 90) splash(2, 1, 70);   // brimful, and running over
    for (let i = drops.length - 1; i >= 0; i--) { const d = drops[i]; d.vy += 620 * dt; d.x += d.vx * dt; d.y += d.vy * dt; if (d.y > H + 8) { drops[i] = drops[drops.length - 1]; drops.pop(); } }
    draw(t);
  }
  const size = () => { const d = Math.min(2, devicePixelRatio || 1); W = cv.clientWidth; H = cv.clientHeight; cv.width = Math.round(W * d); cv.height = Math.round(H * d); g?.setTransform(d, 0, 0, d, 0, 0); if (still) draw(0); };
  size(); addEventListener('resize', size); if (!still) raf = requestAnimationFrame(frame);
  return {
    set(v) { k = Math.max(0, Math.min(1, v)); if (still) { shown = k; draw(0); } },
    leap() { if (still) return; pour = 0.6; slosh = Math.min(1, slosh + 0.45); splash(7, 0, 190); },
    slip() { if (still) return; slosh = 1; splash(16, 1, 170); },
    stop() { cancelAnimationFrame(raf); removeEventListener('resize', size); cv.remove(); },
  };
}
