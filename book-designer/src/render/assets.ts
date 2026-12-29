import { signal } from '@preact/signals';
import type { Asset, ImageAdjust } from '../model/types';

/**
 * Image URLs for rendering. In the browser, image files live in IndexedDB and
 * are served as object URLs; the command-line exporter serves them over HTTP.
 */
const urls = new Map<string, string>();
const previews = new Map<string, string>();
const baked = new Map<string, string>();
/** The file behind each address given out. */
const files = new Map<string, Blob>();
export const blobAt = (url: string) => files.get(url);
const give = (blob: Blob) => {
  const url = URL.createObjectURL(blob);
  files.set(url, blob);
  return url;
};
const takeBack = (url: string) => {
  URL.revokeObjectURL(url);
  files.delete(url);
};
let httpBase: string | null = null;

/** Bumped whenever a new image URL becomes available, so views re-render. */
export const assetsVersion = signal(0);
/** While a book's pictures are being made ready: how many are done, of how many. Null when none are. */
export const assetsProgress = signal<{ done: number; of: number } | null>(null);

export function useHttpAssets(base: string) {
  httpBase = base;
}

/** Full-resolution URL, or a screen-sized preview for the editor when one exists. */
export function assetUrl(id: string | null | undefined, quality: 'full' | 'preview' = 'full'): string | undefined {
  if (!id) return undefined;
  if (httpBase) return httpBase + encodeURIComponent(id);
  return (quality === 'preview' && previews.get(id)) || urls.get(id);
}

export function registerPreview(id: string, blob: Blob, quiet = false) {
  const old = previews.get(id);
  if (old) takeBack(old);
  previews.set(id, give(blob));
  if (!quiet) assetsVersion.value++;
}

/**
 * A downscaled copy (longest side `max` px) for fast on-screen editing. With the picture's size known, the
 * browser is asked for the small bitmap directly, so a large picture's full pixels are not kept for the canvas.
 */
export async function makePreview(blob: Blob, type: string, max = 1800, size?: { w: number; h: number }): Promise<Blob> {
  const small = size && Math.max(size.w, size.h) > max ? { resizeWidth: Math.max(1, Math.round((size.w * max) / Math.max(size.w, size.h))), resizeHeight: Math.max(1, Math.round((size.h * max) / Math.max(size.w, size.h))), resizeQuality: 'high' as const } : undefined;
  const bmp = await createImageBitmap(blob, small ?? {}).catch(() => createImageBitmap(blob));
  const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(bmp.width * k));
  c.height = Math.max(1, Math.round(bmp.height * k));
  c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height);
  bmp.close();
  const alpha = /png|webp|gif|svg/.test(type);
  return new Promise((r) => c.toBlob((b) => r(b!), alpha ? 'image/png' : 'image/jpeg', 0.85));
}

export function registerBlob(id: string, blob: Blob, quiet = false): string {
  const old = urls.get(id);
  if (old) takeBack(old);
  const url = give(blob);
  urls.set(id, url);
  if (!quiet) assetsVersion.value++;
  return url;
}

export const hasPreview = (id: string) => previews.has(id);

export function hasUrl(id: string): boolean {
  return Boolean(httpBase) || urls.has(id);
}

export function isNeutral(a: ImageAdjust): boolean {
  return a.brightness === 1 && a.contrast === 1 && a.saturation === 1 && a.grayscale === 0 && a.sepia === 0;
}

export function filterCss(a: ImageAdjust): string {
  if (isNeutral(a)) return 'none';
  return `brightness(${a.brightness}) contrast(${a.contrast}) saturate(${a.saturation}) grayscale(${a.grayscale}) sepia(${a.sepia})`;
}

const bakeKey = (id: string, a: ImageAdjust) => `${id}|${filterCss(a)}`;

export function bakedUrl(id: string, a: ImageAdjust): string | undefined {
  return baked.get(bakeKey(id, a));
}

/**
 * Apply colour adjustments to the full-resolution pixels before printing,
 * so the PDF holds an ordinary image rather than a browser filter effect.
 */
export async function bake(asset: Asset, a: ImageAdjust): Promise<void> {
  const key = bakeKey(asset.id, a);
  const src = assetUrl(asset.id);
  if (baked.has(key) || !src || isNeutral(a)) return;
  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.src = src;
  await img.decode();
  const canvas = document.createElement('canvas');
  canvas.width = img.naturalWidth;
  canvas.height = img.naturalHeight;
  const ctx = canvas.getContext('2d')!;
  ctx.filter = filterCss(a);
  ctx.drawImage(img, 0, 0);
  const opaque = !/png|webp|gif|svg/.test(asset.type);
  const blob = await new Promise<Blob>((r) => canvas.toBlob((b) => r(b!), opaque ? 'image/jpeg' : 'image/png', 0.95));
  baked.set(key, give(blob));
}

/** Read an image file's pixel size. */
export async function imageSize(blob: Blob): Promise<{ w: number; h: number }> {
  const bmp = await createImageBitmap(blob);
  const size = { w: bmp.width, h: bmp.height };
  bmp.close();
  return size;
}
