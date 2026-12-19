import type { CoverGeometry, Rect } from './geometry';
import { interiorMargins, interiorQuietRect, requiredSpineQuiet } from './geometry';
import type { PrinterProfile } from './profiles';
import type { Margins } from './geometry';

/** Guide colours, matching the printer's template legend. */
export const GUIDE = {
  bleed: '#2c6e8a',
  quiet: '#5fcbe0',
  trim: '#e0245e',
  wraparound: '#0d1b2a',
  insideWrap: '#e0a72b',
  spine: '#bfeaf0',
  fold: '#f08c00',
  text: '#7a7a7a',
};

const r2 = (n: number) => +n.toFixed(3);
const rectPath = (r: Rect) => `M${r2(r.x)} ${r2(r.y)}h${r2(r.w)}v${r2(r.h)}h${r2(-r.w)}z`;
const ring = (outer: Rect, inner: Rect, fill: string, opacity = 0.5) =>
  `<path d="${rectPath(outer)}${rectPath(inner)}" fill="${fill}" fill-opacity="${opacity}" fill-rule="evenodd"/>`;
const inset = (r: Rect, d: number): Rect => ({ x: r.x + d, y: r.y + d, w: r.w - 2 * d, h: r.h - 2 * d });
const label = (x: number, y: number, text: string, colour: string, size = 2.6, anchor = 'middle') =>
  `<text x="${r2(x)}" y="${r2(y)}" fill="${colour}" font-size="${size}" font-family="Inter, Arial, sans-serif" font-weight="600" letter-spacing="0.3" text-anchor="${anchor}">${text}</text>`;

function svg(w: number, h: number, body: string): string {
  return `<svg class="guides" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${r2(w)} ${r2(h)}"
    style="position:absolute;left:0;top:0;width:${r2(w)}mm;height:${r2(h)}mm;pointer-events:none;z-index:50">${body}</svg>`;
}

export function interiorGuides(
  profile: PrinterProfile,
  side: 'left' | 'right',
  pages: number,
  wanted: Margins,
): string {
  const { trim, bleed } = profile;
  const sheet: Rect = { x: 0, y: 0, w: trim.w + 2 * bleed, h: trim.h + 2 * bleed };
  const trimRect = inset(sheet, bleed);
  const quiet = interiorQuietRect(profile, side, pages);
  const { margins } = interiorMargins(profile, wanted, pages);
  const left = side === 'left' ? margins.outside : margins.inside;
  const right = side === 'left' ? margins.inside : margins.outside;
  const text: Rect = {
    x: bleed + left,
    y: bleed + margins.top,
    w: trim.w - left - right,
    h: trim.h - margins.top - margins.bottom,
  };
  const foldX = side === 'left' ? trimRect.x + trimRect.w : trimRect.x;
  const spineQuiet = requiredSpineQuiet(profile, pages);
  return svg(
    sheet.w,
    sheet.h,
    [
      ring(sheet, trimRect, GUIDE.bleed, 0.55),
      ring(trimRect, quiet, GUIDE.quiet, 0.35),
      `<rect x="${r2(text.x)}" y="${r2(text.y)}" width="${r2(text.w)}" height="${r2(text.h)}" fill="none" stroke="${GUIDE.text}" stroke-width="0.25" stroke-dasharray="0.6 0.8"/>`,
      `<rect x="${r2(trimRect.x)}" y="${r2(trimRect.y)}" width="${r2(trimRect.w)}" height="${r2(trimRect.h)}" fill="none" stroke="${GUIDE.trim}" stroke-width="0.35" stroke-dasharray="2 1.2"/>`,
      `<line x1="${r2(foldX)}" y1="0" x2="${r2(foldX)}" y2="${r2(sheet.h)}" stroke="${GUIDE.fold}" stroke-width="0.5" stroke-dasharray="2.5 1.2"/>`,
      label(sheet.w / 2, bleed + 3.6, `QUIET ${profile.interior.quiet.top} MM`, GUIDE.bleed, 2.2),
      // Vertical label centred in the spine-side quiet band.
      `<g transform="translate(${r2(side === 'left' ? foldX - spineQuiet / 2 + 0.8 : foldX + spineQuiet / 2 + 0.8)} ${r2(sheet.h / 2)}) rotate(-90)">${label(0, 0, `SPINE QUIET ${spineQuiet} MM`, GUIDE.bleed, 2.2)}</g>`,
    ].join(''),
  );
}

export function coverGuides(profile: PrinterProfile, g: CoverGeometry): string {
  const sheet: Rect = { x: 0, y: 0, w: g.width, h: g.height };
  const boards: Rect = { x: g.back.x, y: g.back.y, w: g.front.x + g.front.w - g.back.x, h: g.back.h };
  const nt = profile.cover.wraparoundNoText;
  const q = profile.cover.quiet;
  const parts = [
    ring(sheet, g.trim, GUIDE.bleed, 0.6),
    ring(g.trim, boards, GUIDE.insideWrap, 0.5),
    `<rect x="${r2(g.spineRect.x)}" y="${r2(g.spineRect.y)}" width="${r2(g.spineRect.w)}" height="${r2(g.spineRect.h)}" fill="${GUIDE.spine}" fill-opacity="0.35"/>`,
  ];
  for (const panel of [g.back, g.front]) {
    parts.push(ring(panel, inset(panel, nt), GUIDE.wraparound, 0.55));
    parts.push(ring(inset(panel, nt), inset(panel, nt + q), GUIDE.quiet, 0.4));
  }
  parts.push(
    `<rect x="${r2(g.trim.x)}" y="${r2(g.trim.y)}" width="${r2(g.trim.w)}" height="${r2(g.trim.h)}" fill="none" stroke="${GUIDE.trim}" stroke-width="0.5" stroke-dasharray="3 1.6"/>`,
  );
  for (const x of [g.spineRect.x, g.spineRect.x + g.spineRect.w]) {
    parts.push(`<line x1="${r2(x)}" y1="0" x2="${r2(x)}" y2="${r2(g.height)}" stroke="${GUIDE.fold}" stroke-width="0.5" stroke-dasharray="3 1.6"/>`);
  }
  const labelY = g.back.y + nt + q + 6;
  parts.push(
    label(g.back.x + g.back.w / 2, labelY, 'BACK COVER', GUIDE.quiet, 4),
    label(g.front.x + g.front.w / 2, labelY, 'FRONT COVER', GUIDE.quiet, 4),
    label(g.width / 2, g.trim.y + 6, `SPINE ${g.spine} MM`, GUIDE.wraparound, 3),
    label(g.width / 2, g.height - g.trim.y - 4, `INSIDE WRAP ${profile.cover.insideWrap} MM · BLEED ${profile.bleed} MM`, GUIDE.wraparound, 3),
  );
  return svg(g.width, g.height, parts.join(''));
}
