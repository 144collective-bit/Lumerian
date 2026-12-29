import type { Element, Fill, ImageAdjust, TextElement } from './types';

/** How an item looks, without its words, picture, size or place: what "Copy look" carries from one item to others. */
export interface Look {
  from: 'text' | 'image' | 'shape' | 'ornament' | 'line' | 'toc';
  opacity: number;
  type?: Pick<TextElement, 'styleId' | 'align' | 'color' | 'sizePt'> & { valign?: TextElement['valign'] };
  fill?: Fill;
  padding?: number;
  frame?: { width: number; color: string; double?: boolean };
  radius?: number;
  adjust?: ImageAdjust;
}

export function lookOf(el: Element): Look {
  const base = { opacity: el.opacity };
  switch (el.type) {
    case 'text':
      return { ...base, from: 'text', type: { styleId: el.styleId, align: el.align, color: el.color, sizePt: el.sizePt, valign: el.valign }, fill: { ...el.fill }, padding: el.padding };
    case 'toc':
      return { ...base, from: 'toc', type: { styleId: el.styleId, color: el.color } };
    case 'image':
      return { ...base, from: 'image', frame: { ...el.border }, radius: el.radius, adjust: { ...el.adjust } };
    case 'shape':
      if (el.shape === 'ornament') return { ...base, from: 'ornament', fill: { ...el.fill }, frame: { ...el.stroke } };
      if (el.shape === 'line') return { ...base, from: 'line', frame: { ...el.stroke } };
      return { ...base, from: 'shape', fill: { ...el.fill }, frame: { ...el.stroke, double: el.double }, radius: el.radius };
  }
}

const set = <T extends object, K extends keyof T>(o: T, k: K, v: T[K] | undefined) => void (v === undefined ? delete o[k] : (o[k] = v));

/** Give an item a look. It takes the parts it has: a picture takes a box's frame but not its type. Changes `el`. */
export function giveLook(el: Element, l: Look): void {
  el.opacity = l.opacity;
  if (el.type === 'text') {
    if (l.type) {
      el.styleId = l.type.styleId;
      set(el, 'color', l.type.color);
      if (l.from === 'text') {
        set(el, 'align', l.type.align);
        set(el, 'sizePt', l.type.sizePt);
        el.valign = l.type.valign ?? el.valign;
      }
    }
    // an ornament's colour is ink, not a panel to put behind words
    if (l.fill && l.from !== 'ornament') el.fill = { ...l.fill };
    if (l.padding !== undefined) el.padding = l.padding;
  } else if (el.type === 'toc') {
    if (l.type) {
      el.styleId = l.type.styleId;
      set(el, 'color', l.type.color);
    }
  } else if (el.type === 'image') {
    if (l.frame && l.from !== 'ornament') el.border = { width: l.frame.width, color: l.frame.color };
    if (l.radius !== undefined) el.radius = Math.min(l.radius, Math.min(el.w, el.h) / 2);
    if (l.adjust) el.adjust = { ...l.adjust };
  } else {
    const alike = (el.shape === 'ornament') === (l.from === 'ornament');
    if (l.fill && el.shape !== 'line' && !(el.shape === 'ornament' && l.fill.type === 'none')) el.fill = { ...l.fill };
    if (l.frame && alike) {
      el.stroke = { width: l.frame.width, color: l.frame.color };
      if (el.shape === 'rect' && l.from === 'shape') set(el, 'double', l.frame.double);
    }
    if (l.radius !== undefined && el.shape === 'rect') el.radius = Math.min(l.radius, Math.min(el.w, el.h) / 2);
  }
}
