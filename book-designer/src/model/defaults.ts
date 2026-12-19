import { defaultProfileId } from '../profiles';
import type {
  Book,
  BookDesign,
  DesignPage,
  Fill,
  FlowSection,
  ImageAdjust,
  ImageElement,
  ShapeElement,
  TextElement,
  TextStyle,
  TocElement,
} from './types';

export function uid(prefix = ''): string {
  return prefix + Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-4);
}

export const NO_FILL: Fill = { type: 'none' };
export const solid = (color: string): Fill => ({ type: 'solid', color });
export const NEUTRAL_ADJUST: ImageAdjust = { brightness: 1, contrast: 1, saturation: 1, grayscale: 0, sepia: 0 };

const style = (s: Partial<TextStyle> & Pick<TextStyle, 'id' | 'name'>): TextStyle => ({
  font: 'EB Garamond',
  sizePt: 12,
  leading: 1.45,
  tracking: 0,
  weight: 400,
  italic: false,
  uppercase: false,
  color: '#1d1b18',
  align: 'left',
  spaceBefore: 0,
  spaceAfter: 0,
  indent: 0,
  ...s,
});

/** The style set every new book starts with. Flow chapters use body, chapter, heading, caption and quote. */
export function defaultStyles(): Record<string, TextStyle> {
  const list = [
    style({ id: 'title', name: 'Title', font: 'Cinzel', sizePt: 40, leading: 1.12, tracking: 0.05, align: 'center' }),
    style({ id: 'subtitle', name: 'Subtitle', sizePt: 16, leading: 1.3, italic: true, align: 'center' }),
    style({ id: 'chapter', name: 'Chapter title', font: 'Cinzel', sizePt: 24, leading: 1.2, tracking: 0.04, align: 'center', spaceAfter: 12 }),
    style({ id: 'label', name: 'Label', font: 'Cinzel', sizePt: 9, tracking: 0.24, uppercase: true, color: '#8a6a2f', align: 'center', spaceAfter: 4 }),
    style({ id: 'heading', name: 'Heading', font: 'Cinzel', sizePt: 14, leading: 1.25, tracking: 0.05, spaceBefore: 5, spaceAfter: 2 }),
    style({ id: 'body', name: 'Body', sizePt: 12, leading: 1.45, align: 'justify', indent: 1.4 }),
    style({ id: 'lead', name: 'Large text', sizePt: 18, leading: 1.4 }),
    style({ id: 'caption', name: 'Caption', sizePt: 9.5, leading: 1.35, italic: true, color: '#5b5247', align: 'center', spaceBefore: 2 }),
    style({ id: 'quote', name: 'Pull quote', font: 'Cormorant Garamond', sizePt: 22, leading: 1.3, italic: true, align: 'center' }),
    style({ id: 'small', name: 'Small print', font: 'Inter', sizePt: 7.5, leading: 1.5, color: '#4a4540' }),
    style({ id: 'running', name: 'Running head', font: 'Cinzel', sizePt: 7.5, tracking: 0.18, uppercase: true, color: '#8a6a2f' }),
    style({ id: 'folio', name: 'Page number', sizePt: 10 }),
  ];
  return Object.fromEntries(list.map((s) => [s.id, s]));
}

/** The typographic treatment of books made before house styles. */
export const DEFAULT_DESIGN: BookDesign = {
  houseStyle: 'custom',
  chapterSink: 0.16,
  chapterLabel: 'chapter-number',
  chapterOrnament: null,
  leadSmallCaps: false,
  dropCaps: true,
  sceneBreak: 'bullets',
  sceneOrnament: 'stars3',
  versoHead: 'title',
  oldstyleNums: false,
};

export const DEFAULT_SWATCHES = [
  '#14122b', '#2b2357', '#4b3f8f', '#1f4d5c', '#2f7d6d', '#c9a45c', '#8a6a2f',
  '#b4452f', '#e8c4a0', '#f3ead7', '#fbf8f1', '#1d1b18', '#ffffff', '#000000',
];

export function newBook(init: Partial<Book> = {}): Book {
  return {
    version: 2,
    id: uid('b'),
    profileId: defaultProfileId,
    meta: { title: 'Untitled Book', subtitle: '', author: '', publisher: '', year: String(new Date().getFullYear()), isbn: '' },
    styles: defaultStyles(),
    swatches: [...DEFAULT_SWATCHES],
    margins: { top: 20, bottom: 24, outside: 18, inside: 22 },
    numbering: { startAt: 1, position: 'outside' },
    pages: [],
    cover: { spine: 10, background: solid('#14122b'), elements: [] },
    assets: {},
    updated: Date.now(),
    ...init,
  };
}

export function designPage(init: Partial<DesignPage> = {}): DesignPage {
  return {
    id: uid('p'),
    type: 'design',
    name: '',
    background: solid('#ffffff'),
    elements: [],
    chrome: { folio: false, header: false },
    ...init,
  };
}

export function flowSection(init: Partial<FlowSection> = {}): FlowSection {
  return {
    id: uid('f'),
    type: 'flow',
    title: 'New chapter',
    markdown: '',
    showTitle: true,
    label: '',
    startOnRight: true,
    dropCap: true,
    background: solid('#ffffff'),
    chrome: { folio: true, header: true },
    inToc: true,
    ...init,
  };
}

type Box = { x: number; y: number; w: number; h: number };

export function imageEl(box: Box, init: Partial<ImageElement> = {}): ImageElement {
  return {
    id: uid('e'),
    type: 'image',
    ...box,
    rotation: 0,
    opacity: 1,
    assetId: null,
    fit: 'cover',
    zoom: 1,
    panX: 0,
    panY: 0,
    flipX: false,
    adjust: { ...NEUTRAL_ADJUST },
    radius: 0,
    border: { width: 0, color: '#c9a45c' },
    ...init,
  };
}

export function textEl(box: Box, html: string, styleId = 'body', init: Partial<TextElement> = {}): TextElement {
  return {
    id: uid('e'),
    type: 'text',
    ...box,
    rotation: 0,
    opacity: 1,
    html,
    styleId,
    valign: 'top',
    padding: 0,
    fill: NO_FILL,
    ...init,
  };
}

export function shapeEl(box: Box, init: Partial<ShapeElement> = {}): ShapeElement {
  return {
    id: uid('e'),
    type: 'shape',
    ...box,
    rotation: 0,
    opacity: 1,
    shape: 'rect',
    fill: solid('#c9a45c'),
    stroke: { width: 0, color: '#8a6a2f' },
    radius: 0,
    ...init,
  };
}

export function tocEl(box: Box, init: Partial<TocElement> = {}): TocElement {
  return { id: uid('e'), type: 'toc', ...box, rotation: 0, opacity: 1, styleId: 'body', leader: true, ...init };
}

/** Plain text → the HTML a text element stores. */
export function para(text: string): string {
  return text
    .split(/\n\s*\n/)
    .map((p) => `<p>${escapeHtml(p).replace(/\n/g, '<br>')}</p>`)
    .join('');
}

export function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
}
