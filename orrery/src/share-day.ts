// Today as a picture to share: the headline of the day, the wheel with your chart, and the Moon, the
// element and the card, in Home's look (black, Inter, the day's accent). 1080 × 1350, the shape a feed
// shows whole.
import { SkyWheel, type NatalPoint } from './backdrop';

export interface DayCard {
  date: Date; name: string; accent: string; hue: string; element: string;
  kicker: string; headline: string; detail: string;
  moon: string; card: string;
  natal: NatalPoint[]; asc: number | null; cusps: number[] | null;
}

const FONT = "'Inter', system-ui, -apple-system, sans-serif";

/** Splits `text` into lines no wider than `max` in the context's current font. */
function wrap(x: CanvasRenderingContext2D, text: string, max: number): string[] {
  const out: string[] = []; let line = '';
  for (const w of text.split(/\s+/)) {
    const t = line ? `${line} ${w}` : w;
    if (x.measureText(t).width > max && line) { out.push(line); line = w; } else line = t;
  }
  if (line) out.push(line);
  return out;
}

export async function drawDayCard(d: DayCard): Promise<HTMLCanvasElement> {
  const W = 1080, H = 1350, c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d')!;
  // the headline is set in the reader's Lettering (Engraved capitals by default), like the app's headings
  const TITLE = getComputedStyle(document.documentElement).getPropertyValue('--title').trim() || FONT;
  try { await document.fonts.load(`500 70px ${TITLE}`); } catch { /* falls back */ }
  try { await Promise.all([document.fonts.load(`300 72px ${FONT}`), document.fonts.load(`600 28px ${FONT}`), document.fonts.load(`400 28px ${FONT}`)]); } catch { /* system fonts will do */ }
  const acc = `rgb(${d.accent})`;
  x.fillStyle = '#000'; x.fillRect(0, 0, W, H);
  // a soft glow of the day's colour behind the wheel
  const g = x.createRadialGradient(W / 2, 800, 40, W / 2, 800, 620);
  g.addColorStop(0, `rgba(${d.accent},0.16)`); g.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = g; x.fillRect(0, 0, W, H);

  const text = (s: string, px: number, py: number, font: string, fill: string, align: CanvasTextAlign = 'left') => { x.font = font; x.fillStyle = fill; x.textAlign = align; x.fillText(s, px, py); };
  const M = 84;
  // top line: the mark and the date
  x.fillStyle = `rgb(${d.hue})`; x.beginPath(); x.arc(M + 10, 96, 10, 0, 7); x.fill();
  text('LUMERIAN ORRERY', M + 34, 106, `600 26px ${TITLE}`, '#fff');
  text(d.date.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' }), W - M, 106, `400 28px ${FONT}`, 'rgba(255,255,255,0.55)', 'right');

  // the headline
  text(d.kicker.toUpperCase(), M, 200, `600 22px ${FONT}`, 'rgba(255,255,255,0.5)');
  x.font = `500 70px ${TITLE}`;
  const all = wrap(x, d.headline, W - 2 * M), lines = all.slice(0, 2);
  if (all.length > 2) lines[1] = lines[1].replace(/[\s,.;:]*\S*$/, '') + '…';
  lines.forEach((l, i) => text(l, M, 286 + i * 84, `500 70px ${TITLE}`, '#fff'));
  const after = 286 + (lines.length - 1) * 84;
  if (d.detail) text(d.detail, M, after + 58, `500 28px ${FONT}`, acc);

  // the wheel
  const wy = after + (d.detail ? 100 : 60), size = Math.min(780, H - 180 - wy);
  const wheel = SkyWheel.still(size, d.accent, d.natal, d.asc, d.cusps);
  x.drawImage(wheel, (W - size) / 2, wy, size, size);

  // three facts in pills along the foot
  const pills = [d.moon, `${d.element} day`, d.card];
  x.font = `500 25px ${FONT}`;
  const pad = 26, gap = 14, widths = pills.map((p) => x.measureText(p).width + pad * 2);
  let total = widths.reduce((a, b) => a + b, 0) + gap * (pills.length - 1);
  let scale = 1; if (total > W - 2 * M) { scale = (W - 2 * M) / total; total = W - 2 * M; }
  let px = (W - total) / 2; const py = H - 150;
  pills.forEach((p, i) => {
    const w = widths[i] * scale, hl = i === 1;
    x.fillStyle = hl ? `rgba(${d.accent},0.16)` : 'rgba(255,255,255,0.07)';
    x.beginPath(); x.roundRect(px, py, w, 58, 29); x.fill();
    x.save(); x.translate(px + w / 2, py + 38); x.scale(scale, 1);
    text(p, 0, 0, `500 25px ${FONT}`, hl ? acc : 'rgba(255,255,255,0.85)', 'center'); x.restore();
    px += w + gap;
  });
  text(d.name ? `${d.name}’s sky · lumerian-orrery.vercel.app` : 'lumerian-orrery.vercel.app', W / 2, H - 46, `400 20px ${FONT}`, 'rgba(255,255,255,0.35)', 'center');
  return c;
}
