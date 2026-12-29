import { render, type VNode } from 'preact';
import { coverGeometry, type Rect } from '../geometry';
import type { Book } from '../model/types';
import type { PrinterProfile } from '../profiles';
import { blobAt } from '../render/assets';
import baseCss from '../render/base.css?inline';
import type { BookLayout, PageInstance } from '../render/layout';
import { CoverView, PageView, type RenderMode } from '../render/views';

/**
 * Pages drawn as pictures, in the browser and with nothing else. A page is set out off screen as print sets it out,
 * written into an SVG picture with its fonts and images inside, and that is painted on a canvas.
 */
const PX = 96 / 25.4;

const dataUrl = (b: Blob) => new Promise<string>((done, fail) => {
  const r = new FileReader();
  r.onload = () => done(r.result as string);
  r.onerror = () => fail(r.error);
  r.readAsDataURL(b);
});

// ---------- fonts ----------

const fontFiles = new Map<string, Promise<string>>();
const bare = (s: string) => s.replace(/["']/g, '').trim();
const weightOf = (w: string) => ({ normal: '400', bold: '700' })[w] ?? w;
const rangeOf = (r: string) => (r || 'U+0-10FFFF').replace(/\s+/g, '').toUpperCase().replace(/U\+0+(?=[0-9A-F])/g, 'U+');

/** The font faces the pages in the document have used, with their files inside. Called once the pages are set out. */
async function usedFaces(families: Set<string>): Promise<string> {
  const live = new Set([...document.fonts].filter((f) => f.status === 'loaded').map((f) => [bare(f.family), weightOf(f.weight), f.style, rangeOf(f.unicodeRange)].join('|')));
  const jobs: Promise<string>[] = [];
  for (const sheet of document.styleSheets) {
    let rules: CSSRuleList;
    try {
      rules = sheet.cssRules;
    } catch {
      continue;
    }
    for (const rule of rules) {
      if (!(rule instanceof CSSFontFaceRule)) continue;
      const s = rule.style, family = bare(s.getPropertyValue('font-family')), weight = weightOf(s.getPropertyValue('font-weight')), style = s.getPropertyValue('font-style') || 'normal', range = s.getPropertyValue('unicode-range');
      if (!families.has(family) || !live.has([family, weight, style, rangeOf(range)].join('|'))) continue;
      const src = /url\(["']?([^"')]+)["']?\)/.exec(s.getPropertyValue('src'))?.[1];
      if (!src) continue;
      const url = new URL(src, sheet.href ?? document.baseURI).href;
      if (!fontFiles.has(url)) fontFiles.set(url, fetch(url).then((r) => (r.ok ? r.blob() : Promise.reject(new Error('A font could not be read.')))).then(dataUrl));
      jobs.push(fontFiles.get(url)!.then((d) => `@font-face{font-family:'${family}';font-weight:${weight};font-style:${style};${range ? `unicode-range:${range};` : ''}src:url(${d})}`));
    }
  }
  return (await Promise.all(jobs)).join('\n');
}

// ---------- drawing ----------

export interface Drawing {
  /** The sheet to draw, `sheet` mm in size, and the part of it wanted. */
  view: VNode;
  sheet: { w: number; h: number };
  crop: Rect;
}

/** Paint sheets side by side on one canvas, `scale` pixels to the millimetre. */
export async function paint(book: Book, drawings: Drawing[], scale: number): Promise<HTMLCanvasElement> {
  const host = document.createElement('div');
  host.style.cssText = 'position:fixed;left:-30000px;top:0;contain:layout';
  document.body.appendChild(host);
  try {
    render(<>{drawings.map((d) => <div style={{ width: `${d.sheet.w}mm`, height: `${d.sheet.h}mm` }}>{d.view}</div>)}</>, host);
    await new Promise((r) => setTimeout(r));
    // a font face is fetched when the page is laid out with it
    void host.offsetHeight;
    await document.fonts.ready;
    const families = new Set(Object.values(book.styles).map((s) => s.font));
    const css = `${await usedFaces(families)}\n${baseCss}\n${document.getElementById('book-css')?.textContent ?? ''}`;
    await Promise.all([...host.querySelectorAll('img')].map(async (img) => {
      const blob = blobAt(img.src);
      if (blob) img.src = await dataUrl(blob);
    }));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(drawings.reduce((w, d) => w + d.crop.w, 0) * scale);
    canvas.height = Math.round(Math.max(...drawings.map((d) => d.crop.h)) * scale);
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    let left = 0;
    for (const [i, d] of drawings.entries()) {
      const body = new XMLSerializer().serializeToString(host.children[i]), w = Math.round((left + d.crop.w) * scale) - Math.round(left * scale), h = Math.round(d.crop.h * scale);
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${d.crop.x * PX} ${d.crop.y * PX} ${d.crop.w * PX} ${d.crop.h * PX}"><style>${css.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</style><foreignObject x="0" y="0" width="${d.sheet.w * PX}" height="${d.sheet.h * PX}">${body}</foreignObject></svg>`;
      const img = new Image();
      // from a blob: address a browser would not let the canvas be read again
      img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
      await img.decode();
      ctx.drawImage(img, Math.round(left * scale), 0, w, h);
      left += d.crop.w;
    }
    return canvas;
  } finally {
    render(null, host);
    host.remove();
  }
}

export function pageDrawing(book: Book, profile: PrinterProfile, layout: BookLayout, page: PageInstance, mode: RenderMode): Drawing {
  const b = profile.bleed, { w, h } = profile.trim;
  return { view: <PageView book={book} profile={profile} layout={layout} page={page} mode={mode} />, sheet: { w: w + 2 * b, h: h + 2 * b }, crop: { x: b, y: b, w, h } };
}

export function coverDrawing(book: Book, profile: PrinterProfile, part: 'front' | 'back' | 'whole', mode: RenderMode): Drawing {
  const g = coverGeometry(profile, book.cover.spine);
  const crop = part === 'whole' ? { x: g.back.x, y: g.back.y, w: g.front.x + g.front.w - g.back.x, h: g.back.h } : g[part];
  return { view: <CoverView book={book} profile={profile} mode={mode} />, sheet: { w: g.width, h: g.height }, crop };
}

export const asFile = (c: HTMLCanvasElement, type: 'image/jpeg' | 'image/png', quality = 0.92) =>
  new Promise<Blob>((done, fail) => c.toBlob((b) => (b ? done(b) : fail(new Error('This picture is too big for the browser. Choose a smaller size.'))), type, quality));
