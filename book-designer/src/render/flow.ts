import { marked } from 'marked';
import { escapeHtml } from '../model/defaults';
import type { Book, FlowSection } from '../model/types';
import { assetUrl } from './assets';

/** Width between columns when a chapter is laid out as a row of page-sized columns. */
export const FLOW_GAP_MM = 20;

/**
 * Markdown → the HTML for one chapter. Pictures written as ![caption](asset:ID)
 * become figures sized from the image's own proportions, so the layout does not
 * depend on images having loaded.
 */
export function flowHtml(section: FlowSection, book: Book, textW: number, textH: number): string {
  const doc = new DOMParser().parseFromString(`<div>${marked.parse(section.markdown, { async: false })}</div>`, 'text/html');
  const root = doc.body.firstElementChild!;
  root.querySelectorAll('img').forEach((img) => {
    const src = img.getAttribute('src') ?? '';
    const caption = img.getAttribute('alt') ?? '';
    const asset = src.startsWith('asset:') ? book.assets[src.slice(6)] : undefined;
    const figure = doc.createElement('figure');
    const pic = doc.createElement('img');
    if (asset) {
      let w = textW;
      let h = (textW * asset.h) / asset.w;
      const maxH = textH * 0.62;
      if (h > maxH) {
        w = (w * maxH) / h;
        h = maxH;
      }
      pic.setAttribute('style', `width:${w.toFixed(2)}mm;height:${h.toFixed(2)}mm`);
      pic.setAttribute('src', assetUrl(asset.id) ?? '');
      pic.setAttribute('data-asset', asset.id);
    } else {
      pic.setAttribute('style', `width:${textW}mm;height:${(textW * 0.6).toFixed(2)}mm;background:#ddd`);
      if (src && !src.startsWith('asset:')) pic.setAttribute('src', src);
    }
    pic.setAttribute('alt', caption);
    figure.appendChild(pic);
    if (caption) {
      const fc = doc.createElement('figcaption');
      fc.textContent = caption;
      figure.appendChild(fc);
    }
    // A picture alone in its paragraph replaces the paragraph.
    const parent = img.parentElement!;
    if (parent.tagName === 'P' && parent.childNodes.length === 1) parent.replaceWith(figure);
    else img.replaceWith(figure);
  });

  const head =
    section.showTitle && section.title
      ? `<header class="flow-head">${section.label ? `<p class="flow-label">${escapeHtml(section.label)}</p>` : ''}<h1>${escapeHtml(section.title)}</h1></header>`
      : '';
  return `${head}<div class="flow-body">${root.innerHTML}</div>`;
}

/** Assets a chapter's Markdown refers to. */
export function flowAssetIds(markdown: string): string[] {
  return [...markdown.matchAll(/\(asset:([\w-]+)\)/g)].map((m) => m[1]);
}
