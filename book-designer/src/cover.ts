import { coverGeometry, type CoverGeometry, type Rect } from './geometry';
import { escapeHtml } from './interior';
import { getProfile } from './profiles';
import { FONTS, type Project } from './project';

const mm = (v: number) => `${+v.toFixed(3)}mm`;
const place = (r: Rect) => `left:${mm(r.x)};top:${mm(r.y)};width:${mm(r.w)};height:${mm(r.h)};`;

/** Area the cover image fills, by mode. */
export function coverImageRect(g: CoverGeometry, mode: Project['cover']['imageMode']): Rect | null {
  if (mode === 'wrap') return { x: 0, y: 0, w: g.width, h: g.height };
  if (mode === 'front') {
    const x = g.front.x;
    return { x, y: 0, w: g.width - x, h: g.height };
  }
  return null;
}

/** A small emblem: circle with a point at its centre, ringed by twelve rays. */
function emblem(colour: string): string {
  const rays = Array.from({ length: 12 }, (_, i) => {
    const a = (i * Math.PI) / 6;
    const [x1, y1, x2, y2] = [50 + 30 * Math.cos(a), 50 + 30 * Math.sin(a), 50 + 44 * Math.cos(a), 50 + 44 * Math.sin(a)];
    return `<line x1="${x1.toFixed(2)}" y1="${y1.toFixed(2)}" x2="${x2.toFixed(2)}" y2="${y2.toFixed(2)}"/>`;
  }).join('');
  return `<svg viewBox="0 0 100 100" class="emblem" aria-hidden="true">
    <g fill="none" stroke="${colour}" stroke-width="1.4" stroke-linecap="round">
      <circle cx="50" cy="50" r="22"/>${rays}
    </g><circle cx="50" cy="50" r="3.2" fill="${colour}"/></svg>`;
}

export function coverHtml(project: Project): { html: string; css: string; geometry: CoverGeometry } {
  const profile = getProfile(project.profileId);
  const c = project.cover;
  const g = coverGeometry(profile, c.spineMm);
  const title = escapeHtml(project.meta.title);
  const imgRect = c.image ? coverImageRect(g, c.imageMode) : null;
  const spineLabel = escapeHtml(c.spineText.trim() || `${project.meta.title}   ·   ${project.meta.author}`);
  // Spine type must fit across the spine with room either side of the fold.
  const spineFontMm = Math.max(0, Math.min(5.5, c.spineMm * 0.42));
  const blurb = c.backBlurb
    .split(/\n\s*\n/)
    .filter((p) => p.trim())
    .map((p) => `<p>${escapeHtml(p.trim())}</p>`)
    .join('');
  const barcode = { w: 50, h: 30 };
  const barcodeRect: Rect = {
    x: g.backSafe.x + g.backSafe.w - barcode.w,
    y: g.backSafe.y + g.backSafe.h - barcode.h,
    ...barcode,
  };

  const html = `<div class="cover">
  <div class="layer" style="${place({ x: 0, y: 0, w: g.width, h: g.height })}background:${c.background}"></div>
  ${
    imgRect
      ? `<img class="layer cover-img" src="${c.image}" alt="" style="${place(imgRect)}">
         <div class="layer" style="${place(imgRect)}background:${c.background};opacity:${c.imageDim}"></div>`
      : ''
  }
  <div class="panel back" style="${place(g.backSafe)}">
    <div class="blurb">${blurb}</div>
    <p class="back-author">${escapeHtml(project.meta.author)}</p>
  </div>
  ${
    c.barcodeBox
      ? `<div class="barcode" style="${place(barcodeRect)}">${project.meta.isbn ? `<span>ISBN ${escapeHtml(project.meta.isbn)}</span>` : ''}</div>`
      : ''
  }
  <div class="spine-text" style="${place(g.spineSafe)}"><span>${spineLabel}</span></div>
  ${c.frame ? `<div class="frame" style="${place(g.frontSafe)}"></div>` : ''}
  <div class="panel front" style="${place(g.frontSafe)}">
    <div class="front-top">
      <h1 class="front-title">${title}</h1>
      ${project.meta.subtitle ? `<p class="front-subtitle">${escapeHtml(project.meta.subtitle)}</p>` : ''}
    </div>
    ${emblem(c.accent)}
    <p class="front-author">${escapeHtml(project.meta.author)}</p>
  </div>
</div>`;

  const head = FONTS[c.titleFont];
  const body = FONTS[c.bodyFont];
  const css = `
@page { size: ${mm(g.width)} ${mm(g.height)}; margin: 0; }
html, body { margin: 0; padding: 0; }
.cover {
  position: relative; overflow: hidden;
  width: ${mm(g.width)}; height: ${mm(g.height)};
  color: ${c.ink}; font-family: ${body};
  -webkit-print-color-adjust: exact; print-color-adjust: exact;
}
.cover .layer { position: absolute; display: block; }
.cover .cover-img { object-fit: cover; }
.cover .panel { position: absolute; box-sizing: border-box; display: flex; flex-direction: column; }
.cover .front { align-items: center; justify-content: space-between; text-align: center; padding: 16mm 10mm 14mm; }
.cover .front-title { font-family: ${head}; font-weight: 400; font-size: ${c.titleSizePt}pt; line-height: 1.12; letter-spacing: 0.05em; margin: 0; }
.cover .front-subtitle { font-style: italic; font-size: 15pt; margin: 7mm 0 0; color: ${c.ink}; opacity: 0.9; }
.cover .emblem { width: 46mm; height: 46mm; }
.cover .front-author { font-family: ${head}; font-size: 15pt; letter-spacing: 0.2em; text-transform: uppercase; color: ${c.accent}; margin: 0; }
.cover .frame { position: absolute; box-sizing: border-box; border: 0.8mm solid ${c.accent}; outline: 0.3mm solid ${c.accent}; outline-offset: -2.4mm; }
.cover .back { padding: 22mm 12mm 40mm; justify-content: flex-start; }
.cover .blurb p { font-size: 13pt; line-height: 1.55; margin: 0 0 1em; }
.cover .back-author { font-family: ${head}; letter-spacing: 0.18em; text-transform: uppercase; color: ${c.accent}; font-size: 10pt; margin-top: 6mm; }
.cover .barcode { position: absolute; background: #fff; color: #000; display: flex; align-items: flex-end; justify-content: center; font: 7pt/1 ${FONTS.Inter}; padding-bottom: 2mm; box-sizing: border-box; }
.cover .spine-text { position: absolute; display: flex; align-items: center; justify-content: center; }
.cover .spine-text span {
  writing-mode: vertical-rl; white-space: nowrap;
  font-family: ${head}; font-size: ${mm(spineFontMm)}; letter-spacing: 0.14em; text-transform: uppercase; color: ${c.ink};
}
`;
  return { html, css, geometry: g };
}
