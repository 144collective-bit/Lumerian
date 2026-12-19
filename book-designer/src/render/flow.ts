import { marked } from 'marked';
import { escapeHtml } from '../model/defaults';
import type { Book, FlowSection } from '../model/types';
import { assetUrl } from './assets';
import { DEFAULT_DESIGN } from '../model/defaults';
import { ornamentSvg } from './ornaments';
import { chapterMarkdown, type NoteInfo } from '../model/notes';
import { indexTerms, markIndex, termMatcher } from '../model/indexing';

/** Width between columns when a chapter is laid out as a row of page-sized columns. */
export const FLOW_GAP_MM = 20;

/**
 * Markdown → the HTML for one chapter. Pictures written as ![caption](asset:ID)
 * become figures sized from the image's own proportions, so the layout does not
 * depend on images having loaded.
 */
export function flowHtml(section: FlowSection, book: Book, textW: number, textH: number, prepared = chapterMarkdown(section, book)): string {
  const doc = new DOMParser().parseFromString(`<div>${marked.parse(prepared.markdown, { async: false })}</div>`, 'text/html');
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

  const design = book.design ?? DEFAULT_DESIGN;
  const svg = (id: string, w: number) => {
    const { viewBox, inner } = ornamentSvg(id, 1.4);
    return `<svg viewBox="${viewBox}" style="width:${w}mm;height:auto;overflow:visible" fill="none" aria-hidden="true">${inner}</svg>`;
  };
  // Scene breaks in the book's chosen mark.
  root.querySelectorAll('hr').forEach((hr) => {
    const div = doc.createElement('div');
    div.className = `scene-break sb-${design.sceneBreak}`;
    div.innerHTML =
      design.sceneBreak === 'ornament' ? svg(design.sceneOrnament, 14) : design.sceneBreak === 'asterism' ? '⁂' : design.sceneBreak === 'bullets' ? '•&#8195;•&#8195;•' : design.sceneBreak === 'rule' ? '<span></span>' : '&#160;';
    hr.replaceWith(div);
  });

  const hasHead = section.showTitle && (section.title || section.label);
  const head = hasHead
    ? `<header class="flow-head">${section.label ? `<p class="flow-label">${escapeHtml(section.label)}</p>` : ''}${section.title ? `<h1>${escapeHtml(section.title)}</h1>` : ''}${
        design.chapterOrnament && section.dropCap ? `<div class="flow-orn">${svg(design.chapterOrnament, 16)}</div>` : ''
      }</header>`
    : '';
  const foot = prepared.notes.filter((n) => n.kind === 'foot');
  const store = doc.createElement('div');
  store.className = 'fn-store';
  store.innerHTML = foot.map(footnoteHtml).join('');
  // Index terms, numbered through the text and then its footnotes.
  const terms = indexTerms(book);
  if (terms.length && section.generated !== 'index') markIndex(store, termMatcher(terms), markIndex(root, termMatcher(terms)));
  const body = section.generated === 'index' ? `<div class="ix-cols">${root.innerHTML}</div>` : root.innerHTML;
  return `${head}<div class="flow-body">${body}</div>${foot.length ? store.outerHTML : ''}`;
}

/** One footnote as set at the foot of the page. */
export function footnoteHtml(n: NoteInfo): string {
  return `<span class="fn" data-fn="${n.n}"><span class="fn-n">${n.n}</span>${marked.parseInline(n.text, { async: false })}</span>`;
}

/** Class names for a chapter's text: drop cap and small text. */
export function flowClass(section: FlowSection): string {
  return `flow${section.dropCap ? ' dropcap' : ''}${section.small ? ' flow-small' : ''}${section.generated === 'index' ? ' flow-index' : ''}`;
}

/** Assets a chapter's Markdown refers to. */
export function flowAssetIds(markdown: string): string[] {
  return [...markdown.matchAll(/\(asset:([\w-]+)\)/g)].map((m) => m[1]);
}
