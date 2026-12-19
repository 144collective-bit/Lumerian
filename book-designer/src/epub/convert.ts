import { resolvePath, typesOf, type Block } from './read';

/**
 * EPUB XHTML → the Markdown a flowing chapter stores. Paragraph text becomes
 * Markdown; verse, tables and centred lines become small HTML blocks the
 * chapter renderer styles.
 */

export interface ConvertCtx {
  /** Asset id for an image path inside the EPUB, or null when the image is missing. */
  imageId(path: string): string | null;
  /** Image paths used, filled in while converting. */
  used: Set<string>;
  /** Markdown for a note reference (`[^n3]`), or null to set it as a plain superscript. */
  noteref?(el: Element, file: string): string | null;
  /** Whether an element is a note's own text, which goes with its reference instead. */
  isNote?(el: Element): boolean;
}

const HEAD = /^h[1-6]$/;

function isMarker(el: Element): boolean {
  const t = typesOf(el);
  return t.includes('pagebreak') || /\bpage-?num|\bpagenum\b|\bpageno\b/i.test(el.getAttribute('class') ?? '');
}

function isBacklink(el: Element): boolean {
  const t = typesOf(el);
  if (t.includes('backlink') || t.includes('footnote-backlink')) return true;
  const txt = (el.textContent ?? '').trim();
  return el.localName === 'a' && /^(↩︎?|↑|\^|back|return)$/i.test(txt);
}

const NOTE_LABEL = /^[[(]?\s*(\d{1,3}|[a-z]|[ivxl]{1,6}|[*†‡§¶‖]+)\s*[\])]?$/i;

export function isNoteref(el: Element): boolean {
  const t = typesOf(el);
  if (t.includes('noteref') || t.includes('doc-noteref')) return true;
  if (el.localName !== 'a' || !/#/.test(el.getAttribute('href') ?? '')) return false;
  if (el.parentElement?.localName === 'sup') return true;
  if (/\b(noteref|fnref|footnote-?ref|fnanchor|footnote-link|ftnref|note-?link|footnote-anchor)\b/i.test(el.getAttribute('class') ?? '')) return true;
  const txt = (el.textContent ?? '').trim();
  // A bare number or mark in brackets, or a link wrapping a superscript.
  if (el.children.length === 1 && el.firstElementChild!.localName === 'sup' && NOTE_LABEL.test(txt)) return true;
  return /^\[\s*\d{1,3}\s*\]$|^[*†‡§]+$/.test(txt);
}

/**
 * The element holding a note's text, from the element its reference points
 * at: the note itself, or the paragraph or list item around a bare anchor.
 */
export function noteBody(target: Element): Element | null {
  const name = target.localName;
  if (HEAD.test(name) || name === 'body' || name === 'html') return null;
  if (name === 'dt') return target.nextElementSibling?.localName === 'dd' ? target.nextElementSibling : null;
  if (/^(li|aside|dd|p|div|section|blockquote|tr|td)$/.test(name) || /footnote|endnote|rearnote|^note$/.test(typesOf(target).join(' '))) {
    return name === 'section' && target.querySelector('h1,h2,h3,h4,h5,h6') && (target.textContent ?? '').length > 4000 ? null : target;
  }
  return target.closest('li, aside, dd, p, div') ;
}

/** A note's text as one line of Markdown, without its number or the link back. */
export function noteMarkdown(el: Element, ctx: ConvertCtx, file: string): string {
  const c = el.cloneNode(true) as Element;
  // The note's own label at its start: a link back, or a number.
  const lead = [...c.querySelectorAll('a, sup, span, b, strong')].find((d) => {
    const before = c.ownerDocument.createRange();
    before.setStart(c, 0);
    before.setEndBefore(d);
    return !(before.toString() ?? '').trim();
  });
  const label = (lead?.textContent ?? '').trim().replace(/\.$/, '');
  if (lead && (isBacklink(lead) || (/^(a|sup)$/.test(lead.localName) ? NOTE_LABEL.test(label) : /^[[(]?\d{1,3}[\])]?$/.test(label)))) lead.remove();
  c.querySelectorAll('*').forEach((d) => {
    if (isBacklink(d) || (d.localName === 'a' && typesOf(d).includes('backlink'))) d.remove();
  });
  const noRefs: ConvertCtx = { ...ctx, noteref: undefined };
  const parts: string[] = [];
  const kids = c.querySelectorAll(':scope > p, :scope > div, :scope > blockquote');
  if (kids.length) kids.forEach((k) => parts.push([...k.childNodes].map((n) => inline(n, 'md', noRefs, file)).join('')));
  else parts.push([...c.childNodes].map((n) => inline(n, 'md', noRefs, file)).join(''));
  return parts
    .map((p) => p.replace(/\s+/g, ' ').trim())
    .filter(Boolean)
    .join(' ')
    .replace(/^(\\\[\s*\d{1,3}\s*\\\]|\(\d{1,3}\)|\d{1,3}[.)]|[*†‡§]+)\s+/, '')
    .trim();
}

/** Plain text without page markers or note numbers. */
export function cleanText(el: Element): string {
  const c = el.cloneNode(true) as Element;
  c.querySelectorAll('*').forEach((d) => {
    if (isMarker(d) || isNoteref(d) || isBacklink(d)) d.remove();
  });
  return (c.textContent ?? '').replace(/\s+/g, ' ').trim();
}

const escMd = (s: string) => s.replace(/[\\`*_[\]<>|]/g, '\\$&');
const escHtml = (s: string) => s.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]!);

type Mode = 'md' | 'html';

function wrap(inner: string, open: string, close: string, mdMark: string | null, mode: Mode): string {
  const t = inner.trim();
  if (!t) return inner;
  const lead = inner.match(/^\s*/)![0];
  const trail = inner.match(/\s*$/)![0];
  // Markdown emphasis can fail next to punctuation; use tags there.
  const safe = mdMark !== null && mode === 'md' && /^[\p{L}\p{N}]/u.test(t) && /[\p{L}\p{N}]$/u.test(t);
  return safe ? `${lead}${mdMark}${t}${mdMark}${trail}` : `${lead}${open}${t}${close}${trail}`;
}

function inline(node: Node, mode: Mode, ctx: ConvertCtx, file: string): string {
  if (node.nodeType === 3) {
    const s = (node.textContent ?? '').replace(/\s+/g, ' ');
    return mode === 'md' ? escMd(s) : escHtml(s);
  }
  if (node.nodeType !== 1) return '';
  const el = node as Element;
  const kids = () => [...el.childNodes].map((c) => inline(c, mode, ctx, file)).join('');
  if (isMarker(el) || isBacklink(el)) return '';
  if (ctx.isNote?.(el)) return '';
  if (ctx.noteref && (isNoteref(el) || (el.localName === 'sup' && el.children.length === 1 && isNoteref(el.firstElementChild!) && !(el.textContent ?? '').replace(el.firstElementChild!.textContent ?? '', '').trim()))) {
    const ref = isNoteref(el) ? el : el.firstElementChild!;
    const md = ctx.noteref(ref, file);
    if (md) return md;
  }
  if (isNoteref(el)) return `<sup>${escHtml(cleanText(el) || (el.textContent ?? '').trim())}</sup>`;
  const cls = el.getAttribute('class') ?? '';
  switch (el.localName) {
    case 'em':
    case 'i':
    case 'cite':
    case 'dfn':
    case 'var':
      return wrap(kids(), '<em>', '</em>', '*', mode);
    case 'strong':
    case 'b':
      return wrap(kids(), '<strong>', '</strong>', '**', mode);
    case 'br':
      return '<br>';
    case 'sup':
      return `<sup>${kids().trim()}</sup>`;
    case 'sub':
      return `<sub>${kids().trim()}</sub>`;
    case 'q':
      return `“${kids()}”`;
    case 'img':
    case 'image':
    case 'svg':
      return imageMd(el, ctx, file);
    case 'script':
    case 'style':
      return '';
    case 'span':
      if (/\b(small-?caps|smcap|sc)\b/i.test(cls)) return `<span class="sc">${kids()}</span>`;
      if (/\bi([1-6])\b|indent-?([1-6])/.test(cls)) {
        const n = Math.min(3, Number(cls.match(/\bi([1-6])\b|indent-?([1-6])/)!.slice(1).find(Boolean)));
        return `<span class="i${n}">${kids()}</span>`;
      }
      return kids();
    default:
      return kids();
  }
}

/** ![caption](asset:ID) for an img, an svg wrapping an image, or nothing. */
function imageMd(el: Element, ctx: ConvertCtx, file: string, caption = ''): string {
  const img = el.localName === 'svg' ? el.querySelector('image') : el;
  if (!img) return '';
  const href = img.getAttribute('src') ?? img.getAttribute('href') ?? img.getAttribute('xlink:href') ?? img.getAttributeNS('http://www.w3.org/1999/xlink', 'href') ?? '';
  if (!href) return '';
  const path = resolvePath(file, href);
  const id = ctx.imageId(path);
  if (!id) return '';
  ctx.used.add(path);
  const alt = (caption || img.getAttribute('alt') || '').replace(/\s+/g, ' ').trim();
  return `![${alt.replace(/[[\]]/g, '')}](asset:${id})`;
}

const tidy = (s: string) => s.replace(/[ \t]+/g, ' ').replace(/\s*<br>\s*/g, '<br>').replace(/^(<br>)+|(<br>)+$/g, '').trim();

function startEscape(s: string): string {
  return s.replace(/^(\d+)([.)])(\s)/, '$1\\$2$3').replace(/^([#>+=-])/, '\\$1');
}

function isVerse(el: Element): boolean {
  const t = typesOf(el);
  if (t.some((x) => /z3998:(poem|verse|song|hymn|lyrics)/.test(x))) return true;
  if (/\b(poem|verse|stanza|poetry|lyrics?|linegroup|lg)\b/i.test(el.getAttribute('class') ?? '')) return true;
  return false;
}

function verseHtml(el: Element, ctx: ConvertCtx, file: string): string {
  const stanzas = [...el.querySelectorAll('p, div.stanza, div.linegroup, div[class~="lg"]')].filter((s) => !s.querySelector('p, div.stanza'));
  const groups = stanzas.length ? stanzas : [el];
  const ps = groups
    .map((g) => {
      // Lines are often spans or divs each ending in a break; make every line end in exactly one break.
      const parts: string[] = [];
      for (const c of [...g.childNodes]) {
        if (c.nodeType === 1 && ['div', 'span'].includes((c as Element).localName) && !isMarker(c as Element) && g.querySelectorAll(':scope > span, :scope > div').length > 1) {
          parts.push(inline(c, 'html', ctx, file).replace(/(<br>\s*)+$/, '') + '<br>');
        } else parts.push(inline(c, 'html', ctx, file));
      }
      const line = tidy(parts.join(''));
      return line ? `<p>${line}</p>` : '';
    })
    .filter(Boolean);
  return ps.length ? `<div class="verse">${ps.join('')}</div>` : '';
}

function rawHtml(el: Element, ctx: ConvertCtx, file: string): string {
  const keepAttr = new Set(['colspan', 'rowspan']);
  const out = (n: Node): string => {
    if (n.nodeType === 3) return escHtml((n.textContent ?? '').replace(/\s+/g, ' '));
    if (n.nodeType !== 1) return '';
    const e = n as Element;
    if (isMarker(e) || isBacklink(e)) return '';
    const name = e.localName;
    if (['table', 'thead', 'tbody', 'tfoot', 'tr', 'td', 'th', 'caption', 'dl', 'dt', 'dd', 'p'].includes(name)) {
      const attrs = [...e.attributes].filter((a) => keepAttr.has(a.name)).map((a) => ` ${a.name}="${escHtml(a.value)}"`).join('');
      return `<${name}${attrs}>${[...e.childNodes].map(out).join('')}</${name}>`;
    }
    return inline(e, 'html', ctx, file);
  };
  return out(el).replace(/\n/g, ' ');
}

const SCENE = /^\s*(([*·•∗✱⁂.]|&#?\w+;)\s*){1,5}\s*$|^\s*(\*\s*){3,}$/;

/** One block → Markdown. `level` maps the source's heading levels onto ## and ###. */
function block(el: Element, ctx: ConvertCtx, file: string, topLevel: number): string {
  const name = el.localName;
  if (isMarker(el) || ctx.isNote?.(el)) return '';
  if (name === 'hr') return '---';
  if (HEAD.test(name) || name === 'hgroup' || name === 'header') {
    const t = name === 'hgroup' || name === 'header' ? headingTexts(el).join(': ') : cleanText(el);
    if (!t) return '';
    const lvl = HEAD.test(name) ? Number(name[1]) : topLevel;
    return `${lvl <= topLevel ? '##' : '###'} ${escMd(t)}`;
  }
  if (name === 'blockquote') {
    if (isVerse(el) || [...el.querySelectorAll('br')].length >= 2) return verseHtml(el, ctx, file);
    const inner = childBlocks(el, ctx, file, topLevel);
    return inner
      .split('\n')
      .map((l) => (l ? `> ${l}` : '>'))
      .join('\n');
  }
  if (name === 'figure') {
    const cap = el.querySelector('figcaption');
    const caption = cap ? cleanText(cap) : '';
    const imgs = [...el.querySelectorAll('img, svg')].filter((i) => i.localName === 'img' || i.querySelector('image'));
    const md = imgs.map((i, k) => imageMd(i, ctx, file, k === imgs.length - 1 ? caption : '')).filter(Boolean);
    if (md.length) return md.join('\n\n');
    return caption ? `<p class="c">${escHtml(caption)}</p>` : '';
  }
  if (name === 'img' || name === 'svg') return imageMd(el, ctx, file);
  if (name === 'ul' || name === 'ol') return list(el, ctx, file, 0);
  if (name === 'table' || name === 'dl') return rawHtml(el, ctx, file);
  if (name === 'pre') {
    const lines = (el.textContent ?? '').split('\n').map((l) => escHtml(l.trimEnd()));
    return `<div class="verse"><p>${lines.join('<br>')}</p></div>`;
  }
  if (isVerse(el)) return verseHtml(el, ctx, file);
  if (['section', 'article', 'div', 'aside', 'nav', 'body', 'main', 'footer'].includes(name) && el.querySelector('p,h1,h2,h3,h4,h5,h6,blockquote,ul,ol,table,figure,hr,div')) return childBlocks(el, ctx, file, topLevel);

  // A paragraph.
  const only = el.querySelector('img, svg');
  const text = cleanText(el);
  if (!text && only) return [...el.querySelectorAll('img, svg')].map((i) => imageMd(i, ctx, file)).filter(Boolean).join('\n\n');
  if (!text) return '';
  if (SCENE.test(text) && text.length < 16) return '---';
  const cls = `${el.getAttribute('class') ?? ''} ${el.getAttribute('style') ?? ''}`;
  if ([...el.querySelectorAll('br')].length >= 3 && text.length / ([...el.querySelectorAll('br')].length + 1) < 60) return verseHtml(el, ctx, file);
  if (/\b(center|centered|centre|text-center|c|tac|center-text)\b|text-align:\s*center/i.test(cls) || name === 'center') return `<p class="c">${tidy(inline(el, 'html', ctx, file))}</p>`;
  if (/\b(right|text-right|signature|attribution|tar)\b|text-align:\s*right/i.test(cls)) return `<p class="r">${tidy(inline(el, 'html', ctx, file))}</p>`;
  return startEscape(tidy([...el.childNodes].map((c) => inline(c, 'md', ctx, file)).join('')));
}

function childBlocks(el: Element, ctx: ConvertCtx, file: string, topLevel: number): string {
  const out: string[] = [];
  let loose: Node[] = [];
  const flush = () => {
    const s = tidy(loose.map((n) => inline(n, 'md', ctx, file)).join(''));
    if (s) out.push(startEscape(s));
    loose = [];
  };
  for (const c of [...el.childNodes]) {
    if (c.nodeType === 1 && /^(p|div|h[1-6]|blockquote|ul|ol|dl|table|figure|hr|pre|section|hgroup|header|aside|footer|center|address)$/.test((c as Element).localName)) {
      flush();
      const s = block(c as Element, ctx, file, topLevel);
      if (s) out.push(s);
    } else loose.push(c);
  }
  flush();
  return out.join('\n\n');
}

function list(el: Element, ctx: ConvertCtx, file: string, depth: number): string {
  const ordered = el.localName === 'ol';
  const start = Number(el.getAttribute('start') ?? 1) || 1;
  const pad = '   '.repeat(depth);
  const items = [...el.children].filter((li) => li.localName === 'li');
  if (ctx.isNote && items.length && items.every((li) => ctx.isNote!(li))) return '';
  return items
    .map((li, i) => {
      const parts: string[] = [];
      const sub: string[] = [];
      let loose: Node[] = [];
      const flush = () => {
        const s = tidy(loose.map((n) => inline(n, 'md', ctx, file)).join(''));
        if (s) parts.push(s);
        loose = [];
      };
      for (const c of [...li.childNodes]) {
        const n = c.nodeType === 1 ? (c as Element).localName : '';
        if (n === 'ul' || n === 'ol') {
          flush();
          sub.push(list(c as Element, ctx, file, depth + 1));
        } else if (n === 'p' || n === 'div' || n === 'blockquote') {
          flush();
          const s = tidy([...c.childNodes].map((k) => inline(k, 'md', ctx, file)).join(''));
          if (s) parts.push(s);
        } else loose.push(c);
      }
      flush();
      const marker = ordered ? `${start + i}.` : '-';
      const body = parts.join('<br>') || '&#160;';
      return `${pad}${marker} ${body}${sub.length ? `\n${sub.join('\n')}` : ''}`;
    })
    .join('\n');
}

/** The separate lines of a heading group, without page markers. */
export function headingTexts(el: Element): string[] {
  if (HEAD.test(el.localName)) return [cleanText(el)].filter(Boolean);
  const out: string[] = [];
  for (const c of [...el.children]) {
    if (isMarker(c)) continue;
    if (c.localName === 'hgroup' || c.localName === 'header' || c.localName === 'div') out.push(...headingTexts(c));
    else if (!c.querySelector('img') || cleanText(c)) {
      const t = cleanText(c);
      if (t) out.push(t);
    }
  }
  return out;
}

/** Take the headings off the top of a section. */
export function takeHeadings(blocks: Block[]): { headings: string[]; rest: Block[] } {
  const headings: string[] = [];
  let i = 0;
  for (; i < blocks.length && headings.length < 3; i++) {
    const el = blocks[i].el;
    const n = el.localName;
    if (HEAD.test(n) || n === 'hgroup' || (n === 'header' && !el.querySelector('p ~ p, ul, ol, table'))) {
      headings.push(...headingTexts(el));
      continue;
    }
    break;
  }
  return { headings, rest: blocks.slice(i) };
}

/** Lowest heading level used in the body, to become ##. */
function topHeading(blocks: Block[]): number {
  let top = 6;
  for (const b of blocks) {
    const list = HEAD.test(b.el.localName) ? [b.el] : [...b.el.querySelectorAll('h1,h2,h3,h4,h5,h6')];
    for (const h of list) top = Math.min(top, Number(h.localName[1]));
  }
  return top;
}

export function blocksToMarkdown(blocks: Block[], ctx: ConvertCtx): string {
  const top = topHeading(blocks);
  const parts = blocks.map((b) => block(b.el, ctx, b.file, top)).filter(Boolean);
  // No scene break at the very start or end, and never two in a row.
  const out: string[] = [];
  for (const p of parts) {
    if (p === '---' && (!out.length || out[out.length - 1] === '---')) continue;
    out.push(p);
  }
  while (out[out.length - 1] === '---') out.pop();
  return out.join('\n\n');
}

export function blocksText(blocks: Block[], max = 4000): string {
  let s = '';
  for (const b of blocks) {
    if (s.length > max) break;
    s += cleanText(b.el) + '\n';
  }
  return s;
}

export const countWords = (s: string) => (s.match(/[\p{L}\p{N}’']+/gu) ?? []).length;
