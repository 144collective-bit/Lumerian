// The Moon drawn at its true phase, and a poster of the day's sky to keep or share.
import { geo, speed, moonInfo, aspects, type BodyId } from './ephemeris';
import { BODIES, SIGNS, signOf, formatDegree, type TarotCard } from './correspondences';

/** The lit part of the Moon as an SVG path: `angle` runs 0 (new) → 180 (full) → 360. Drawn as seen from the northern hemisphere. */
function litPath(angle: number, cx: number, cy: number, r: number): { d: string; flip: boolean } {
  const waning = angle > 180, a = waning ? 360 - angle : angle;
  const rx = Math.abs(Math.cos((a * Math.PI) / 180)) * r;
  return { d: `M ${cx} ${cy - r} A ${r} ${r} 0 0 1 ${cx} ${cy + r} A ${rx.toFixed(2)} ${r} 0 0 ${a < 90 ? 0 : 1} ${cx} ${cy - r} Z`, flip: waning };
}
export function moonSvg(angle: number): string {
  const { d, flip } = litPath(angle, 50, 50, 44);
  return `<svg class="moon-disc" viewBox="0 0 100 100" role="img" aria-label="The Moon's phase"><defs><radialGradient id="mlit" cx="40%" cy="35%"><stop offset="0" stop-color="#fffaf0"/><stop offset="1" stop-color="#cfc6b2"/></radialGradient></defs>
    <circle cx="50" cy="50" r="44" class="md-dark"/><path d="${d}" fill="url(#mlit)" ${flip ? 'transform="translate(100 0) scale(-1 1)"' : ''}/>
    <g class="md-seas" ${''}><circle cx="38" cy="36" r="9"/><circle cx="58" cy="30" r="6"/><circle cx="60" cy="56" r="11"/><circle cx="36" cy="62" r="6"/></g><circle cx="50" cy="50" r="44" class="md-rim"/><circle cx="50" cy="50" r="48.5" class="md-ring"/></svg>`;
}

const PLANETS: BodyId[] = ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto'];
const tok = (name: string, fallback: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback;
let TITLE = "'Newsreader', Georgia, serif", BODY = "'Inter', system-ui, sans-serif";
const SYM = "'Noto Sans Symbols 2', 'Segoe UI Symbol', 'Apple Symbols', 'DejaVu Sans', sans-serif";
let GOLD = '#d6b26a', BRIGHT = '#f3dfae', INK = '#ece6d6', DIM = '#979aa6';
const plain = (g: string) => g.replace(/︎|️/g, '') + '︎';

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((res) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = src; });
}

/** Draw the day's sky as a 1080 × 1350 poster. */
export async function drawPoster(date: Date, card: TarotCard, stage: { name: string; n: number }): Promise<HTMLCanvasElement> {
  GOLD = tok('--gold', GOLD); BRIGHT = tok('--gold-bright', BRIGHT); INK = tok('--ink', INK); DIM = tok('--dim', DIM); // and in the colours of the style in use
  const mono = document.documentElement.dataset.theme === 'lumerian';
  TITLE = tok('--title', TITLE); BODY = tok('--serif', BODY); // the poster is set in the reader's chosen typeface
  const W = 1080, H = 1350, c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d')!;
  try { await Promise.all([document.fonts.load(`500 40px ${TITLE}`), document.fonts.load(`400 24px ${BODY}`), document.fonts.load(`500 24px ${BODY}`)]); } catch { /* system fonts will do */ }
  const img = await loadImage(`tarot/${card.slug}.jpg`);

  // ink and stars
  const bg = x.createRadialGradient(W / 2, 430, 60, W / 2, 560, 1050);
  if (mono) { bg.addColorStop(0, '#141414'); bg.addColorStop(0.55, '#050505'); bg.addColorStop(1, '#000000'); }
  else { bg.addColorStop(0, '#111a30'); bg.addColorStop(0.55, '#070b16'); bg.addColorStop(1, '#03050a'); }
  x.fillStyle = bg; x.fillRect(0, 0, W, H);
  let seed = date.getFullYear() * 372 + date.getMonth() * 31 + date.getDate();
  const rnd = () => (seed = (seed * 16807 + 11) % 2147483647) / 2147483647;
  for (let k = 0; k < 420; k++) { const r = rnd() * rnd() * 2.1 + 0.3; x.globalAlpha = 0.15 + rnd() * 0.6; x.fillStyle = rnd() > 0.85 ? BRIGHT : mono ? '#ffffff' : '#dfe6f5'; x.beginPath(); x.arc(rnd() * W, rnd() * H, r, 0, 7); x.fill(); }
  x.globalAlpha = 1;

  // plate marks
  x.strokeStyle = GOLD; x.lineWidth = 2; x.strokeRect(36, 36, W - 72, H - 72);
  x.globalAlpha = 0.45; x.lineWidth = 1; x.strokeRect(50, 50, W - 100, H - 100); x.globalAlpha = 1;
  const diamond = (cx: number, cy: number, s: number) => { x.save(); x.translate(cx, cy); x.rotate(Math.PI / 4); x.fillStyle = mono ? '#000000' : '#070b16'; x.fillRect(-s, -s, 2 * s, 2 * s); x.strokeStyle = GOLD; x.lineWidth = 1.5; x.strokeRect(-s, -s, 2 * s, 2 * s); x.restore(); };
  const rule = (y: number, a = 110, b = W - 110) => { x.strokeStyle = GOLD; x.globalAlpha = 0.4; x.lineWidth = 1; x.beginPath(); x.moveTo(a, y); x.lineTo(b, y); x.stroke(); x.globalAlpha = 1; diamond((a + b) / 2, y, 6); };
  for (const [cx, cy] of [[36, 36], [W - 36, 36], [36, H - 36], [W - 36, H - 36]]) diamond(cx, cy, 7);

  const text = (s: string, px: number, py: number, font: string, fill: string, align: CanvasTextAlign = 'left', spacing = 0) => {
    x.font = font; x.fillStyle = fill; x.textAlign = align; (x as unknown as { letterSpacing: string }).letterSpacing = `${spacing}px`; x.fillText(s, px, py);
  };

  // masthead
  text('LUMERIAN ORRERY', W / 2 + 6, 122, `500 30px ${TITLE}`, BRIGHT, 'center', 12);
  text(date.toLocaleDateString(undefined, { weekday: 'long' }).toUpperCase(), W / 2 + 4, 196, `500 19px ${BODY}`, GOLD, 'center', 8);
  text(date.toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' }), W / 2, 272, `500 76px ${TITLE}`, INK, 'center');
  rule(318);

  // the Moon
  const m = moonInfo(date), mx = 250, my = 520, mr = 118;
  x.fillStyle = '#141a2a'; x.beginPath(); x.arc(mx, my, mr, 0, 7); x.fill();
  const lit = litPath(m.angle, 0, 0, mr);
  x.save(); x.translate(mx, my); if (lit.flip) x.scale(-1, 1);
  const lg = x.createRadialGradient(-mr * 0.25, -mr * 0.3, 10, 0, 0, mr); lg.addColorStop(0, '#fffaf0'); lg.addColorStop(1, '#c9bfa9');
  x.fillStyle = lg; x.shadowColor = 'rgba(255,240,200,0.5)'; x.shadowBlur = 40; x.fill(new Path2D(lit.d)); x.restore(); x.shadowBlur = 0;
  x.save(); x.beginPath(); x.arc(mx, my, mr, 0, 7); x.clip(); x.fillStyle = 'rgba(60,60,80,0.13)';
  for (const [dx, dy, r] of [[-0.27, -0.32, 0.2], [0.18, -0.45, 0.14], [0.23, 0.14, 0.25], [-0.32, 0.27, 0.14]]) { x.beginPath(); x.arc(mx + dx * mr, my + dy * mr, r * mr, 0, 7); x.fill(); }
  x.restore();
  x.strokeStyle = GOLD; x.globalAlpha = 0.5; x.lineWidth = 1; x.beginPath(); x.arc(mx, my, mr + 14, 0, 7); x.stroke(); x.globalAlpha = 1;
  const ms = signOf(geo('moon', date).lon), ss = signOf(geo('sun', date).lon);
  text(m.name, mx, my + mr + 70, `500 40px ${TITLE}`, INK, 'center');
  text(`${(m.illum * 100).toFixed(0)}% lit · in ${ms.name}`, mx, my + mr + 106, `400 22px ${BODY}`, DIM, 'center');

  // card of the day
  const cw = 236, ch = 414, cx = W - 250 - cw / 2, cy = 352;
  x.save(); x.translate(cx + cw / 2, cy + ch / 2); x.rotate(0.035);
  x.shadowColor = 'rgba(0,0,0,0.7)'; x.shadowBlur = 50; x.shadowOffsetY = 20; x.fillStyle = '#0b0f1a'; x.fillRect(-cw / 2, -ch / 2, cw, ch); x.shadowColor = 'transparent';
  if (img) x.drawImage(img, -cw / 2, -ch / 2, cw, ch);
  x.strokeStyle = GOLD; x.lineWidth = 3; x.strokeRect(-cw / 2, -ch / 2, cw, ch); x.restore();
  text('CARD OF THE DAY', cx + cw / 2 + 3, cy + ch + 52, `500 17px ${BODY}`, GOLD, 'center', 6);
  text(card.title, cx + cw / 2, cy + ch + 94, `500 38px ${TITLE}`, INK, 'center');

  rule(912);
  // positions, in two columns
  text(`Sun in ${ss.name}  ·  Moon in ${ms.name}`, W / 2, 972, `500 42px ${TITLE}`, BRIGHT, 'center');
  PLANETS.forEach((id, k) => {
    const lon = geo(id, date).lon, s = signOf(lon), col = k % 2, row = Math.floor(k / 2), px = col ? 580 : 130, py = 1040 + row * 44;
    const rx = id !== 'sun' && id !== 'moon' && speed(id, date) < 0;
    text(plain(BODIES[id].glyph), px + 14, py, `400 27px ${SYM}`, GOLD, 'center');
    text(BODIES[id].name, px + 44, py, `500 23px ${BODY}`, INK);
    text(`${formatDegree(lon)} ${s.name}${rx ? '  ℞' : ''}`, px + 370, py, `400 23px ${BODY}`, rx ? (mono ? '#ffffff' : '#ff9b7d') : DIM, 'right');
  });
  const a = aspects(date)[0];
  const foot = `${stage.name}, stage ${stage.n} of the Great Work${a ? `  ·  ${BODIES[a.a].name} ${a.type.name.toLowerCase()} ${BODIES[a.b].name}` : ''}`;
  text(foot, W / 2, 1272, `500 italic 27px ${TITLE}`, INK, 'center');
  text('LUMERIAN-ORRERY.VERCEL.APP', W / 2 + 3, 1304, `500 14px ${BODY}`, GOLD, 'center', 5);
  return c;
}

/** Hand the poster to the system share sheet where there is one, otherwise save it. Resolves to what happened. */
export async function sharePoster(canvas: HTMLCanvasElement, date: Date): Promise<'shared' | 'saved' | 'cancelled'> {
  const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/png'));
  if (!blob) throw new Error('no image');
  const name = `lumerian-sky-${date.toISOString().slice(0, 10)}.png`, file = new File([blob], name, { type: 'image/png' });
  if (navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file], title: 'The sky today' }); return 'shared'; }
    catch (e) { if ((e as Error).name === 'AbortError') return 'cancelled'; }
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  return 'saved';
}
