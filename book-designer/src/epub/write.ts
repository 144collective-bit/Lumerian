import { strToU8, zipSync, type Zippable } from 'fflate';
import { marked } from 'marked';
import { DEFAULT_DESIGN } from '../model/defaults';
import { matterOf } from '../model/matter';
import type { Book, DesignPage, FlowSection, PageEntry, SectionRole, TextStyle } from '../model/types';
import { fontStack } from '../render/fonts';
import { ornamentSvg } from '../render/ornaments';
import { fullTitle, volumeName } from '../model/volumes';
import { getBlob } from '../store/db';
import { computeLayout, type BookLayout } from '../render/layout';
import { resolveProfile } from '../profiles';
import { indexGroups, indexHtml, indexSection, indexTerms, markIndex, slugOf, termMatcher } from '../model/indexing';
import { endnotesMarkdown, hasNotes, parseNotes, sectionNotes, withRefs } from '../model/notes';

/**
 * Writes a book as a reflowable EPUB 3: the same order and section roles as
 * the print book, the house style as a stylesheet, its fonts embedded, and a
 * contents page, landmarks and an NCX for older readers.
 */

const EPUB_TYPE: Partial<Record<SectionRole, string>> = {
  'half-title': 'halftitlepage',
  title: 'titlepage',
  copyright: 'copyright-page',
  dedication: 'dedication',
  epigraph: 'epigraph',
  contents: 'toc',
  foreword: 'foreword',
  preface: 'preface',
  introduction: 'introduction',
  acknowledgements: 'acknowledgments',
  prologue: 'prologue',
  part: 'part',
  chapter: 'chapter',
  interlude: 'chapter',
  epilogue: 'epilogue',
  afterword: 'afterword',
  appendix: 'appendix',
  notes: 'endnotes',
  glossary: 'glossary',
  bibliography: 'bibliography',
  index: 'index',
  colophon: 'colophon',
};

const XHTML_NS = 'http://www.w3.org/1999/xhtml';
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

/** HTML (as the browser parses it) → well-formed XHTML. */
function toXhtml(html: string): string {
  const doc = new DOMParser().parseFromString(`<!DOCTYPE html><html><body>${html}</body></html>`, 'text/html');
  const ser = new XMLSerializer();
  return [...doc.body.childNodes].map((n) => ser.serializeToString(n)).join('').replace(/ xmlns="http:\/\/www\.w3\.org\/1999\/xhtml"/g, '');
}

/** An index mark in the ebook: just an anchor to link to. */
function tidyIx(sp: Element): void {
  sp.setAttribute('id', `ix-${sp.getAttribute('data-k')}`);
  sp.removeAttribute('class');
  sp.removeAttribute('data-ix');
  sp.removeAttribute('data-k');
}

function svgInline(id: string, cls: string): string {
  const { viewBox, inner } = ornamentSvg(id, 1.4);
  return `<span class="${cls}"><svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" fill="none" role="presentation">${inner}</svg></span>`;
}

const EXT: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/gif': 'gif', 'image/webp': 'webp', 'image/svg+xml': 'svg' };

interface Doc {
  id: string;
  href: string;
  title: string;
  body: string;
  matter: 'frontmatter' | 'bodymatter' | 'backmatter';
  svg: boolean;
  role?: SectionRole;
  inToc: boolean;
  part: boolean;
}

/** Plain text of a text element's HTML. */
function textOf(html: string): string {
  return new DOMParser().parseFromString(html, 'text/html').body.textContent?.trim() ?? '';
}

function cssFor(book: Book): string {
  const st = book.styles;
  const d = book.design ?? DEFAULT_DESIGN;
  const body = st.body;
  const rel = (s: TextStyle | undefined, min = 0.6) => (s ? Math.max(min, s.sizePt / body.sizePt).toFixed(3) : '1');
  const decl = (s: TextStyle | undefined, size = true) =>
    s
      ? [
          `font-family:${fontStack(s.font)}`,
          size ? `font-size:${rel(s)}em` : '',
          `line-height:${s.leading}`,
          s.tracking ? `letter-spacing:${s.tracking}em` : '',
          `font-weight:${s.weight === 700 ? 'bold' : 'normal'}`,
          `font-style:${s.italic ? 'italic' : 'normal'}`,
          s.uppercase ? 'text-transform:uppercase' : '',
          `color:${s.color}`,
          `text-align:${s.align}`,
        ]
          .filter(Boolean)
          .join(';')
      : '';
  const label = st['chapter-label'] ?? st.label;
  const accent = label?.color ?? '#000';
  return `
body{${decl(body, false)};margin:0 4%;hyphens:auto;-webkit-hyphens:auto;widows:2;orphans:2;font-kerning:normal${d.oldstyleNums ? ';font-variant-numeric:oldstyle-nums' : ''}}
p{margin:0;text-indent:${body.indent}em}
${body.indent ? '' : `p{margin-top:0.6em}`}
h1,h2,h3{page-break-after:avoid;break-after:avoid;hyphens:manual;-webkit-hyphens:manual}
.chapter-head{margin:${(d.chapterSink * 18).toFixed(1)}em 0 ${Math.min(2.2, (st.chapter?.spaceAfter ?? 10) / 7).toFixed(2)}em;text-align:${st.chapter?.align ?? 'center'};page-break-inside:avoid}
.chapter-head .label{display:block;${decl(label)};margin:0 0 0.4em}
.chapter-head h1,.part h1{${decl(st.chapter)};margin:0}
.chapter-head .orn,.part .orn{display:block;text-align:center;color:${accent};margin:0.8em 0 0}
.orn svg{width:2.4em;height:1.2em}
.chapter-head + p,.chapter-head + .text > p:first-child{text-indent:0}
.text > p:first-child{text-indent:0}
h2{${decl(st.heading)};margin:1.4em 0 0.5em}
h3{${decl(st.heading)};font-size:${Math.max(0.9, Number(rel(st.heading)) * 0.85).toFixed(2)}em;margin:1.2em 0 0.4em}
h2 + p,h3 + p,.scene + p,blockquote + p,figure + p,.verse + p,.c + p,ul + p,ol + p,table + p{text-indent:0}
.dropcap .text > p:first-child::first-letter{float:left;font-size:3.3em;line-height:0.85;margin:0.04em 0.08em 0 0;color:${accent};font-family:${fontStack(st.chapter?.font ?? body.font)}}
${d.leadSmallCaps ? `.dropcap .text > p:first-child::first-line{font-variant:small-caps;letter-spacing:0.04em}` : ''}
.scene{text-align:center;text-indent:0;margin:1em 0;color:${accent}}
.scene svg{width:2.2em;height:1.1em}
.scene .rule{display:inline-block;width:4em;border-top:1px solid ${accent};vertical-align:middle}
blockquote{${decl(st.quote)};font-size:${Math.min(1.1, Number(rel(st.quote))).toFixed(2)}em;margin:1em 1.5em}
blockquote p{text-indent:0;margin-bottom:0.5em}
.verse{margin:1em 0 1em 1.5em;text-align:left;hyphens:manual;-webkit-hyphens:manual}
.verse p{text-indent:0;margin:0 0 0.8em}
.verse .i1{padding-left:1.5em}.verse .i2{padding-left:3em}.verse .i3{padding-left:4.5em}
.c{text-align:center;text-indent:0}.r{text-align:right;text-indent:0}
.index p{margin:0;padding-left:1.2em;text-indent:-1.2em;text-align:left;hyphens:manual;-webkit-hyphens:manual}
.index p.ix-s{padding-left:2.4em}
.index p.ix-letter{padding:0;text-indent:0;margin:1.2em 0 0.3em;font-weight:600}
.index a{color:inherit;text-decoration:none}
.index .ix-e a,.index .ix-s a{border-bottom:1px dotted #0004}
a.noteref{vertical-align:super;font-size:0.68em;line-height:0;text-decoration:none;color:inherit;padding:0 0.05em}
aside.footnote{font-size:0.82em;line-height:1.35;margin:0.6em 0 0;padding-top:0.3em;border-top:1px solid #0002}
aside.footnote + aside.footnote{border-top:0;padding-top:0}
aside.footnote p,aside.endnote p{text-indent:0;margin:0}
aside.footnote a,aside.endnote a{text-decoration:none;color:inherit}
aside.endnote{margin:0 0 0.7em}
aside.endnote a{font-weight:600;margin-right:0.2em}
.sc{font-variant:small-caps}
sup{font-size:0.65em;line-height:0;vertical-align:super}
figure{margin:1.2em 0;text-align:center;page-break-inside:avoid}
figure img,.picture img{max-width:100%;max-height:90vh}
figcaption{${decl(st.caption)};margin-top:0.4em}
table{border-collapse:collapse;margin:1em auto;font-size:0.9em}
td,th{border-bottom:1px solid #8884;padding:0.2em 0.5em;text-align:left;vertical-align:top}
dt{font-weight:bold}dd{margin:0 0 0.5em 1.5em}
ul,ol{margin:0.8em 0;padding-left:1.6em}
.small{font-size:${rel(st.small, 0.75)}em}
.small li{margin-bottom:0.4em}
.half-title{${decl(st.label)};font-size:1.2em;text-align:center;margin-top:30%}
.title-page{text-align:center;margin-top:18%}
.title-page h1{${decl(st.title)};font-size:${Math.min(2.4, Number(rel(st.title))).toFixed(2)}em;margin:0 0 0.4em}
.title-page .subtitle{${decl(st.subtitle)};text-indent:0}
.volume{${decl(st['chapter-label'] ?? st.label)};text-align:center;text-indent:0;margin:0.6em 0 1.2em}
.title-page .author{${decl(st.label)};font-size:1.1em;margin-top:2em;text-indent:0}
.title-page .publisher{${decl(st.label)};margin-top:6em;text-indent:0}
.copyright{${decl(st.small)};margin-top:40%}
.copyright p{text-indent:0;margin-bottom:0.5em}
.dedication,.epigraph{text-align:center;margin:25% 10% 0}
.dedication p{${decl(st.subtitle)};text-indent:0}
.epigraph p{font-style:italic;text-indent:0;margin-bottom:0.5em}
.part{text-align:center;margin-top:30%}
.part .label{display:block;${decl(label)};margin-bottom:0.6em}
.toc ol{list-style:none;padding:0;margin:1.5em 0}
.toc li{margin:0 0 0.5em}
.toc a{text-decoration:none;color:inherit}
.toc .num{display:inline-block;min-width:2.4em;color:${accent}}
.toc .toc-part{margin-top:1em;font-variant:small-caps;letter-spacing:0.08em}
.toc h1{${decl(st.chapter)};margin:${(d.chapterSink * 10).toFixed(1)}em 0 1em}
.picture{text-align:center;margin:0;padding:0}
.picture p{text-indent:0;text-align:center}
`;
}

/** Does a unicode-range (in any of the ways browsers write it) cover basic Latin? */
function coversLatin(range: string): boolean {
  const has = (cp: number) =>
    range.split(',').some((part) => {
      const m = part.trim().match(/^U\+([0-9A-F?]+)(?:-([0-9A-F]+))?$/i);
      if (!m) return false;
      const lo = parseInt(m[1].replace(/\?/g, '0'), 16);
      const hi = m[2] ? parseInt(m[2], 16) : m[1].includes('?') ? parseInt(m[1].replace(/\?/g, 'F'), 16) : lo;
      return cp >= lo && cp <= hi;
    });
  return has(0x41) && has(0xe9);
}

interface FontFile {
  family: string;
  weight: string;
  style: string;
  url: string;
}

/** The latin @font-face files the browser has for the book's fonts. */
function fontFiles(families: Set<string>): FontFile[] {
  const out: FontFile[] = [];
  const seen = new Set<string>();
  for (const sheet of [...document.styleSheets]) {
    let rules: CSSRuleList;
    try {
      rules = sheet.cssRules;
    } catch {
      continue;
    }
    for (const r of [...rules]) {
      if (!(r instanceof CSSFontFaceRule)) continue;
      const family = r.style.getPropertyValue('font-family').replace(/["']/g, '').trim();
      if (!families.has(family)) continue;
      const range = r.style.getPropertyValue('unicode-range');
      if (range && !coversLatin(range)) continue; // the latin subset only
      const src = r.style.getPropertyValue('src');
      const url = src.match(/url\(["']?([^"')]+\.woff2)["']?\)/)?.[1];
      if (!url) continue;
      const weight = r.style.getPropertyValue('font-weight') || '400';
      const style = r.style.getPropertyValue('font-style') || 'normal';
      const key = `${family}|${weight}|${style}`;
      if (seen.has(key)) continue;
      seen.add(key);
      out.push({ family, weight, style, url: new URL(url, sheet.href ?? location.href).href });
    }
  }
  return out;
}

/** Draw a simple ebook cover in the house colours with the book's own fonts. */
async function drawCover(book: Book): Promise<Blob> {
  const W = 1600;
  const H = 2400;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d')!;
  const bg = book.cover.background.type === 'solid' ? book.cover.background.color : book.cover.background.type === 'none' ? '#14122b' : book.cover.background.from;
  g.fillStyle = bg;
  g.fillRect(0, 0, W, H);
  const texts = book.cover.elements.filter((e) => e.type === 'text');
  const ink = (texts.find((t) => t.type === 'text' && t.styleId === 'title') as { color?: string } | undefined)?.color ?? '#f3ead7';
  const accentEl = book.cover.elements.find((e) => e.type === 'shape' && e.shape === 'ornament');
  const accent = accentEl && accentEl.type === 'shape' ? accentEl.stroke.color : ink;
  const title = book.styles.title;
  // Frame.
  g.strokeStyle = accent;
  g.lineWidth = 4;
  g.strokeRect(90, 90, W - 180, H - 180);
  g.lineWidth = 2;
  g.strokeRect(110, 110, W - 220, H - 220);
  const wrap = (text: string, font: string, maxW: number): string[] => {
    g.font = font;
    const words = text.split(/\s+/);
    const lines: string[] = [];
    let line = '';
    for (const w of words) {
      const t = line ? `${line} ${w}` : w;
      if (g.measureText(t).width > maxW && line) {
        lines.push(line);
        line = w;
      } else line = t;
    }
    if (line) lines.push(line);
    return lines;
  };
  const tt = title.uppercase ? book.meta.title.toUpperCase() : book.meta.title;
  let size = 150;
  let lines = wrap(tt, `${title.weight} ${size}px ${fontStack(title.font)}`, W - 360);
  while (lines.length > 4 && size > 70) {
    size -= 10;
    lines = wrap(tt, `${title.weight} ${size}px ${fontStack(title.font)}`, W - 360);
  }
  g.fillStyle = ink;
  g.textAlign = 'center';
  g.textBaseline = 'alphabetic';
  let y = 520;
  g.font = `${title.weight} ${size}px ${fontStack(title.font)}`;
  for (const l of lines) {
    g.fillText(l, W / 2, y);
    y += size * 1.15;
  }
  if (book.meta.subtitle) {
    const st = book.styles.subtitle;
    g.font = `italic 64px ${fontStack(st.font)}`;
    for (const l of wrap(book.meta.subtitle, g.font, W - 400)) {
      y += 20;
      g.fillText(l, W / 2, y + 40);
      y += 76;
    }
  }
  const vol = book.meta.volume && book.meta.volume.of > 1 ? volumeName(book.meta.volume.n) : '';
  if (vol) {
    const label = book.styles.label;
    g.font = `${label.weight} 60px ${fontStack(label.font)}`;
    g.fillStyle = accent;
    y += 30;
    g.fillText(label.uppercase ? vol.toUpperCase() : vol, W / 2, y + 40);
    y += 80;
    g.fillStyle = ink;
  }
  // Ornament.
  const orn = accentEl && accentEl.type === 'shape' ? accentEl.ornament : 'sun';
  const { viewBox, inner } = ornamentSvg(orn ?? 'sun', 1.4);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" width="400" height="400" fill="none" style="color:${accent}" color="${accent}">${inner.replace(/currentColor/g, accent)}</svg>`;
  try {
    const img = new Image();
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
    await img.decode();
    g.drawImage(img, W / 2 - 200, H * 0.52, 400, 400);
  } catch {
    /* no ornament */
  }
  const label = book.styles.label;
  g.fillStyle = accent;
  const author = label.uppercase ? book.meta.author.toUpperCase() : book.meta.author;
  // Shrink a long author line until it fits inside the frame.
  let as = 64;
  const setAuthorFont = () => {
    g.font = `${label.weight} ${as}px ${fontStack(label.font)}`;
    if ('letterSpacing' in g) (g as unknown as { letterSpacing: string }).letterSpacing = `${label.tracking * as}px`;
  };
  setAuthorFont();
  while (g.measureText(author).width > W - 320 && as > 28) {
    as -= 4;
    setAuthorFont();
  }
  g.fillText(author, W / 2, H - 300);
  return new Promise((r) => c.toBlob((b) => r(b!), 'image/jpeg', 0.9));
}

export async function writeEpub(book: Book, laidOut?: BookLayout): Promise<Blob> {
  // An index needs the print pages its references point to.
  const terms = indexTerms(book);
  const ixSec = indexSection(book);
  const layout = terms.length && ixSec ? (laidOut?.index ? laidOut : await computeLayout(book, resolveProfile(book.profileId, book.customTrim))) : undefined;
  const matcher = terms.length ? termMatcher(terms) : null;
  const DOC = (entryId: string) => `__doc_${entryId}__`;
  const d = book.design ?? DEFAULT_DESIGN;
  const files: Zippable = {};
  const manifest: { id: string; href: string; type: string; props?: string }[] = [];
  const lang = book.meta.language || 'en';

  // ---------- pictures ----------
  const usedAssets = new Set<string>();
  const imgHref = new Map<string, string>();
  const noteAsset = (id: string | null | undefined) => {
    if (id && book.assets[id]) usedAssets.add(id);
  };
  for (const e of book.pages) {
    if (e.type === 'flow') for (const m of e.markdown.matchAll(/\(asset:([\w-]+)\)/g)) noteAsset(m[1]);
    else for (const el of e.elements) if (el.type === 'image') noteAsset(el.assetId);
  }
  for (const id of usedAssets) {
    const a = book.assets[id];
    const blob = (await getBlob(`preview:${id}`)) ?? (await getBlob(id));
    if (!blob) continue;
    const type = blob.type || a.type;
    const href = `images/${id}.${EXT[type] ?? 'jpg'}`;
    files[`OEBPS/${href}`] = [new Uint8Array(await blob.arrayBuffer()), { level: 0 }];
    manifest.push({ id: `img-${id}`, href, type: EXT[type] ? type : 'image/jpeg' });
    imgHref.set(id, `../${href}`);
  }
  // The cover: the front artwork if the cover has one, else one drawn in the house style.
  const coverBlob = await drawCover(book);
  files['OEBPS/images/cover.jpg'] = [new Uint8Array(await coverBlob.arrayBuffer()), { level: 0 }];
  manifest.push({ id: 'cover-image', href: 'images/cover.jpg', type: 'image/jpeg', props: 'cover-image' });

  // ---------- documents ----------
  const docs: Doc[] = [];
  let n = 0;
  const sceneMark = () =>
    d.sceneBreak === 'ornament'
      ? svgInline(d.sceneOrnament, 'scene-o')
      : d.sceneBreak === 'asterism'
        ? '⁂'
        : d.sceneBreak === 'bullets'
          ? '•&#8195;•&#8195;•'
          : d.sceneBreak === 'rule'
            ? '<span class="rule"></span>'
            : '&#160;';
  const addDoc = (e: PageEntry, title: string, inner: string, opts: Partial<Doc> = {}) => {
    n++;
    const id = `d${String(n).padStart(3, '0')}`;
    const m = matterOf(e);
    docs.push({ id, href: `text/${id}.xhtml`, title, body: inner, matter: m === 'front' ? 'frontmatter' : m === 'back' ? 'backmatter' : 'bodymatter', svg: inner.includes('<svg'), role: e.role, inToc: false, part: false, ...opts });
  };

  let contentsAt = -1;
  // Notes: short ones pop up from their reference (EPUB 3 footnotes, kept at
  // the end of the chapter), long ones link to the Notes section and back.
  const chapterHref = new Map<string, string>();
  const inline = (md: string) => marked.parseInline(md, { async: false }) as string;
  const ENDNOTES = '__endnotes_doc__';
  for (const e of book.pages) {
    if (e.type === 'flow') {
      const f = e as FlowSection;
      const href = `d${String(n + 1).padStart(3, '0')}.xhtml`;
      chapterHref.set(f.id, href);
      let md = f.markdown;
      let footnotes = '';
      if (f.generated === 'index') {
        if (!layout?.index) continue;
        const groups = indexGroups(terms, layout.index);
        if (!groups.length) continue;
        const slugs = new Set(groups.flatMap((g) => g.entries.map((x) => x.slug)));
        md = `<section role="doc-index" class="index">${indexHtml(
          groups,
          inline,
          (l) => `<a href="${DOC(l.first.entryId)}#ix-${l.first.k}">${l.text}</a>`,
          (h, text) => (slugs.has(slugOf(h)) ? `<a href="#${slugOf(h)}">${text}</a>` : text),
          (x) => x.slug,
        )}</section>`;
      } else if (f.generated === 'endnotes') {
        md = endnotesMarkdown(
          book,
          (sec, note) =>
            `<aside epub:type="endnote" id="en-${sec.id}-${note.n}" class="endnote"><p><a href="${chapterHref.get(sec.id)}#enref-${note.n}" role="doc-backlink">${note.n}.</a> ${inline(note.text)}</p></aside>`,
        );
        if (!md.trim()) continue;
      } else if (hasNotes(md)) {
        const parsed = parseNotes(md);
        const notes = sectionNotes(f, book, parsed);
        const seen = new Set<number>();
        md = withRefs(parsed, notes, (note) => {
          const first = !seen.has(note.n);
          seen.add(note.n);
          const id = first ? ` id="${note.kind === 'foot' ? 'fnref' : 'enref'}-${note.n}"` : '';
          const to = note.kind === 'foot' ? `#fn-${note.n}` : `${ENDNOTES}#en-${f.id}-${note.n}`;
          return `<a epub:type="noteref" role="doc-noteref"${id} href="${to}" class="noteref">${note.n}</a>`;
        });
        footnotes = notes
          .filter((note) => note.kind === 'foot')
          .map((note) => `<aside epub:type="footnote" role="doc-footnote" id="fn-${note.n}" class="footnote"><p><a href="#fnref-${note.n}" role="doc-backlink">${note.n}</a> ${inline(note.text)}</p></aside>`)
          .join('');
      }
      const html = marked.parse(md, { async: false }) as string;
      const dom = new DOMParser().parseFromString(`<div>${html}</div>`, 'text/html').body.firstElementChild!;
      dom.querySelectorAll('img').forEach((img) => {
        const src = img.getAttribute('src') ?? '';
        const id = src.startsWith('asset:') ? src.slice(6) : '';
        const href = imgHref.get(id);
        if (!href) {
          img.remove();
          return;
        }
        const fig = dom.ownerDocument.createElement('figure');
        const pic = dom.ownerDocument.createElement('img');
        pic.setAttribute('src', href);
        pic.setAttribute('alt', img.getAttribute('alt') ?? '');
        fig.appendChild(pic);
        if (img.getAttribute('alt')) {
          const cap = dom.ownerDocument.createElement('figcaption');
          cap.textContent = img.getAttribute('alt');
          fig.appendChild(cap);
        }
        const parent = img.parentElement!;
        if (parent.tagName === 'P' && parent.childNodes.length === 1) parent.replaceWith(fig);
        else img.replaceWith(fig);
      });
      dom.querySelectorAll('hr').forEach((hr) => {
        const div = dom.ownerDocument.createElement('div');
        div.className = 'scene';
        div.setAttribute('role', 'separator');
        div.innerHTML = sceneMark();
        hr.replaceWith(div);
      });
      // Index terms, numbered as in print so the index can link to each one.
      let footHtml = footnotes;
      if (matcher && f.generated !== 'index') {
        const k = markIndex(dom, matcher);
        if (footnotes) {
          const fd = new DOMParser().parseFromString(`<div>${footnotes}</div>`, 'text/html').body.firstElementChild!;
          markIndex(fd, matcher, k);
          footHtml = fd.innerHTML;
        }
        for (const root of [dom]) root.querySelectorAll('span.ix').forEach((sp) => tidyIx(sp));
        footHtml = footHtml.replace(/<span class="ix" data-ix="[^"]*" data-k="(\d+)">/g, '<span id="ix-$1">');
      }
      dom.querySelectorAll('h1').forEach((h) => {
        const h2 = dom.ownerDocument.createElement('h2');
        h2.innerHTML = h.innerHTML;
        h.replaceWith(h2);
      });
      const titleText = f.title || f.label;
      const head =
        f.showTitle && (f.title || f.label)
          ? `<header class="chapter-head">${f.title ? `${f.label ? `<span class="label">${esc(f.label)}</span>` : ''}<h1>${esc(f.title)}</h1>` : `<h1>${esc(f.label)}</h1>`}${
              d.chapterOrnament && f.dropCap ? svgInline(d.chapterOrnament, 'orn') : ''
            }</header>`
          : '';
      const cls = [f.dropCap ? 'dropcap' : '', f.small ? 'small' : ''].filter(Boolean).join(' ');
      addDoc(e, titleText || 'Section', `${head}<div class="text">${toXhtml(dom.innerHTML)}</div>${footHtml ? toXhtml(footHtml) : ''}`, { inToc: f.inToc && Boolean(titleText), role: f.role ?? 'chapter' });
      if (cls) docs[docs.length - 1].body = `<div class="${cls}">${docs[docs.length - 1].body}</div>`;
      continue;
    }
    const p = e as DesignPage;
    const volLine = book.meta.volume && book.meta.volume.of > 1 ? `<p class="volume">${esc(volumeName(book.meta.volume.n))}</p>` : '';
    const texts = p.elements.filter((el) => el.type === 'text');
    const textHtml = texts.map((t) => (t.type === 'text' ? toXhtml(t.html) : '')).join('');
    switch (p.role) {
      case 'half-title':
        addDoc(p, book.meta.title, `<p class="half-title">${esc(book.meta.title)}</p>${volLine}`);
        break;
      case 'title':
        addDoc(
          p,
          book.meta.title,
          `<div class="title-page"><h1>${esc(book.meta.title)}</h1>${volLine}${book.meta.subtitle ? `<p class="subtitle">${esc(book.meta.subtitle)}</p>` : ''}${book.meta.author ? `<p class="author">${esc(book.meta.author)}</p>` : ''}${book.meta.publisher ? `<p class="publisher">${esc(book.meta.publisher)}</p>` : ''}</div>`,
        );
        break;
      case 'copyright':
        addDoc(p, 'Copyright', `<div class="copyright">${textHtml}</div>`);
        break;
      case 'dedication':
      case 'epigraph':
        addDoc(p, p.role === 'dedication' ? 'Dedication' : 'Epigraph', `<div class="${p.role}">${textHtml}</div>`);
        break;
      case 'contents':
        if (contentsAt < 0) contentsAt = docs.length;
        break; // made from the list of documents below
      case 'part': {
        const label = texts.find((t) => t.type === 'text' && t.styleId === 'chapter-label');
        const title = texts.find((t) => t.type === 'text' && t.styleId === 'chapter');
        const lab = label && label.type === 'text' ? textOf(label.html) : '';
        const tit = title && title.type === 'text' ? textOf(title.html) : '';
        addDoc(p, p.tocTitle || lab, `<div class="part">${lab ? `<span class="label">${esc(lab)}</span>` : ''}${tit ? `<h1>${esc(tit)}</h1>` : `<h1>${esc(lab)}</h1>`}${d.chapterOrnament ? svgInline(d.chapterOrnament, 'orn') : ''}</div>`, { inToc: true, part: true });
        break;
      }
      default: {
        const pics = p.elements.filter((el) => el.type === 'image' && el.assetId && imgHref.has(el.assetId));
        if (!pics.length && !textHtml.trim()) break; // blank or decoration only
        const img = pics.map((el) => (el.type === 'image' ? `<p><img src="${imgHref.get(el.assetId!)}" alt="" /></p>` : '')).join('');
        addDoc(p, p.tocTitle || p.name || 'Page', `<div class="picture">${img}${textHtml}</div>`, { inToc: Boolean(p.tocTitle) });
      }
    }
  }

  // Links from the index into the text, now that every chapter has its file.
  for (const x of docs)
    if (x.body.includes('__doc_')) x.body = x.body.replace(/__doc_([\w-]+)__/g, (_, id: string) => (chapterHref.get(id) === x.href.replace('text/', '') ? '' : (chapterHref.get(id) ?? '')));

  // Links to the Notes section, now that it has a place.
  const notesSection = book.pages.find((e) => e.type === 'flow' && e.generated === 'endnotes');
  const notesHref = notesSection ? chapterHref.get(notesSection.id) : undefined;
  const notesHere = docs.some((x) => x.href === `text/${notesHref}`);
  for (const x of docs) if (x.body.includes(ENDNOTES)) x.body = x.body.split(ENDNOTES).join(notesHere ? notesHref! : '');

  // ---------- contents ----------
  const tocDocs = docs.filter((x) => x.inToc);
  const listItems = (hrefBase: string) => {
    const out: string[] = [];
    let open = false;
    for (const t of tocDocs) {
      const a = `<a href="${hrefBase}${t.href}">${esc(t.title)}</a>`;
      if (t.part) {
        if (open) out.push('</ol></li>');
        out.push(`<li class="toc-part">${a}<ol>`);
        open = true;
      } else out.push(`<li>${a}</li>`);
    }
    if (open) out.push('</ol></li>');
    // A part with nothing under it cannot hold an empty list.
    return out.join('').replace(/<ol><\/ol>/g, '');
  };
  const firstBody = docs.find((x) => x.matter === 'bodymatter');
  const navBody = `<nav epub:type="toc" id="toc" class="toc"><h1>Contents</h1><ol>${listItems('')}</ol></nav>
<nav epub:type="landmarks" hidden=""><h2>Landmarks</h2><ol>${contentsAt >= 0 ? '<li><a epub:type="toc" href="nav.xhtml#toc">Contents</a></li>' : ''}${firstBody ? `<li><a epub:type="bodymatter" href="${firstBody.href}">Start reading</a></li>` : ''}</ol></nav>`;

  const page = (title: string, body: string, bodyType: string) =>
    `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE html>
<html xmlns="${XHTML_NS}" xmlns:epub="http://www.idpf.org/2007/ops" lang="${esc(lang)}" xml:lang="${esc(lang)}">
<head>
<meta charset="UTF-8" />
<title>${esc(title)}</title>
<link rel="stylesheet" type="text/css" href="${bodyType === 'nav' ? '' : '../'}css/book.css" />
</head>
<body${bodyType === 'nav' ? '' : ` epub:type="${bodyType}"`}>
${body}
</body>
</html>`;

  for (const x of docs) {
    const t = x.role && EPUB_TYPE[x.role] ? ` epub:type="${EPUB_TYPE[x.role]}"` : '';
    const lbl = x.part || x.title ? ` aria-label="${esc(x.title)}"` : '';
    files[`OEBPS/${x.href}`] = strToU8(page(x.title, `<section id="${x.id}"${t}${lbl}>${x.body}</section>`, x.matter));
    manifest.push({ id: x.id, href: x.href, type: 'application/xhtml+xml', props: x.svg ? 'svg' : undefined });
  }
  files['OEBPS/nav.xhtml'] = strToU8(page('Contents', navBody, 'nav'));
  manifest.push({ id: 'nav', href: 'nav.xhtml', type: 'application/xhtml+xml', props: 'nav' });

  // NCX for EPUB 2 reading systems.
  const uid = `urn:uuid:${crypto.randomUUID()}`;
  let order = 0;
  const ncxPoints = tocDocs.map((t) => `<navPoint id="np${++order}" playOrder="${order}"><navLabel><text>${esc(t.title)}</text></navLabel><content src="${t.href}"/></navPoint>`).join('\n');
  files['OEBPS/toc.ncx'] = strToU8(`<?xml version="1.0" encoding="UTF-8"?>
<ncx xmlns="http://www.daisy.org/z3986/2005/ncx/" version="2005-1">
<head><meta name="dtb:uid" content="${uid}"/><meta name="dtb:depth" content="1"/><meta name="dtb:totalPageCount" content="0"/><meta name="dtb:maxPageNumber" content="0"/></head>
<docTitle><text>${esc(fullTitle(book.meta))}</text></docTitle>
<navMap>
${ncxPoints}
</navMap>
</ncx>`);
  manifest.push({ id: 'ncx', href: 'toc.ncx', type: 'application/x-dtbncx+xml' });

  // ---------- fonts and stylesheet ----------
  const families = new Set(Object.values(book.styles).map((s) => s.font));
  const faces: string[] = [];
  let fi = 0;
  for (const f of fontFiles(families)) {
    try {
      const res = await fetch(f.url);
      if (!res.ok) continue;
      const href = `fonts/f${fi++}.woff2`;
      files[`OEBPS/${href}`] = [new Uint8Array(await res.arrayBuffer()), { level: 0 }];
      manifest.push({ id: `font${fi}`, href, type: 'font/woff2' });
      faces.push(`@font-face{font-family:'${f.family}';font-weight:${f.weight};font-style:${f.style};src:url(../${href}) format('woff2')}`);
    } catch {
      /* the reader's own fonts stand in */
    }
  }
  files['OEBPS/css/book.css'] = strToU8(`${faces.join('\n')}\n${cssFor(book)}`);
  manifest.push({ id: 'css', href: 'css/book.css', type: 'text/css' });

  // ---------- package ----------
  const spineIds = docs.map((x) => x.id);
  spineIds.splice(contentsAt >= 0 ? docs.slice(0, contentsAt).length : spineIds.length, 0, 'nav');
  const modified = new Date().toISOString().replace(/\.\d+Z$/, 'Z');
  const m = book.meta;
  const opf = `<?xml version="1.0" encoding="UTF-8"?>
<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="uid" xml:lang="${esc(lang)}">
<metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
<dc:identifier id="uid">${uid}</dc:identifier>
<dc:title>${esc(fullTitle(m) || 'Untitled')}</dc:title>
${m.volume && m.volume.of > 1 ? `<meta property="belongs-to-collection" id="set">${esc(m.title)}</meta>\n<meta refines="#set" property="collection-type">set</meta>\n<meta refines="#set" property="group-position">${m.volume.n}</meta>` : ''}
<dc:language>${esc(lang)}</dc:language>
${m.author ? `<dc:creator id="author">${esc(m.author)}</dc:creator>\n<meta refines="#author" property="role" scheme="marc:relators">aut</meta>` : ''}
${m.publisher ? `<dc:publisher>${esc(m.publisher)}</dc:publisher>` : ''}
${/^\d{4}$/.test(m.year) ? `<dc:date>${m.year}</dc:date>` : ''}
${m.description ? `<dc:description>${esc(m.description)}</dc:description>` : ''}
<meta property="dcterms:modified">${modified}</meta>
<meta name="cover" content="cover-image"/>
</metadata>
<manifest>
${manifest.map((x) => `<item id="${x.id}" href="${x.href}" media-type="${x.type}"${x.props ? ` properties="${x.props}"` : ''}/>`).join('\n')}
</manifest>
<spine toc="ncx">
${spineIds.map((id) => `<itemref idref="${id}"/>`).join('\n')}
</spine>
</package>`;
  files['OEBPS/content.opf'] = strToU8(opf);
  files['META-INF/container.xml'] = strToU8(`<?xml version="1.0" encoding="UTF-8"?>
<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles></container>`);

  // mimetype first and stored, as the EPUB container requires.
  const ordered: Zippable = { mimetype: [strToU8('application/epub+zip'), { level: 0 }] };
  for (const [k, v] of Object.entries(files)) ordered[k] = v;
  const zip = zipSync(ordered, { level: 9 });
  return new Blob([zip as BlobPart], { type: 'application/epub+zip' });
}
