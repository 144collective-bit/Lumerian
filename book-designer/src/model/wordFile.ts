import { strToU8, zipSync } from 'fflate';
import { marked } from 'marked';
import type { Book, Element, TextElement } from './types';

/** The book's words as a Word document, page by page, for reading and marking up away from the designer. */
interface Run { text: string; b: boolean; i: boolean; u: boolean; br?: boolean }
interface Para { runs: Run[]; style?: string }

const NAMED: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: '\u00a0' };
const decode = (s: string) => s.replace(/&(?:#(x?)([0-9a-f]+)|(\w+));/gi, (m, hex, num, name) => (num ? String.fromCodePoint(parseInt(num, hex ? 16 : 10)) : (NAMED[name?.toLowerCase()] ?? m)));

/** Paragraphs of simple HTML: what a text box holds, or what a chapter's writing makes. */
export function parasOf(html: string): Para[] {
  const out: Para[] = [], on = { b: 0, i: 0, u: 0 };
  let p: Para = { runs: [] }, item = '';
  const end = () => {
    if (p.runs.some((r) => r.text.trim())) out.push(p);
    p = { runs: [] };
  };
  for (const [s] of html.matchAll(/<[^>]*>|[^<]+/g)) {
    if (s[0] !== '<') {
      const text = decode(s).replace(/[ \t\r\n]+/g, ' ');
      if (item && text.trim()) p.runs.push({ text: item, b: false, i: false, u: false }), (item = '');
      if (text && (p.runs.length || text.trim())) p.runs.push({ text, b: on.b > 0, i: on.i > 0, u: on.u > 0 });
      continue;
    }
    const [, close, tag] = /^<(\/?)\s*([a-z0-9]+)/i.exec(s) ?? ['', '', ''], t = tag.toLowerCase(), d = close ? -1 : 1;
    if (t === 'br') p.runs.push({ text: '', b: false, i: false, u: false, br: true });
    else if (t === 'strong' || t === 'b') on.b += d;
    else if (t === 'em' || t === 'i') on.i += d;
    else if (t === 'u') on.u += d;
    else if (/^(p|div|li|h[1-6]|blockquote|figure|figcaption|tr|hr|ul|ol|section)$/.test(t)) {
      end();
      if (!close && t === 'li') item = '• ';
      if (!close && /^h[1-6]$/.test(t)) p.style = 'Heading3';
    }
  }
  end();
  return out;
}

interface Box { x: number; y: number; w: number; h: number }
/** Boxes in the order they are read: split where a clear gap runs right across, top part first, or down between columns, left part first. */
export function readingOrder<T extends Box>(boxes: T[]): T[] {
  if (boxes.length < 2) return boxes;
  const cut = (from: 'x' | 'y', size: 'w' | 'h'): { parts: [T[], T[]]; gap: number } | null => {
    const s = [...boxes].sort((a, b) => a[from] - b[from]);
    let reach = -Infinity, best: [number, number] | null = null;
    s.forEach((b, i) => {
      if (i && b[from] - reach > (best?.[1] ?? -1)) best = [i, b[from] - reach];
      reach = Math.max(reach, b[from] + b[size]);
    });
    return best ? { parts: [s.slice(0, best[0]), s.slice(best[0])], gap: best[1] } : null;
  };
  // boxes often touch or overlap by a hair, so a gap may be a little less than nothing
  const down = cut('y', 'h'), across = cut('x', 'w');
  // two columns stand well apart; a label beside its words does not
  const parts = (down && across && across.gap > down.gap + 3 ? across : (down ?? across))?.parts;
  return parts ? [...readingOrder(parts[0]), ...readingOrder(parts[1])] : [...boxes].sort((a, b) => a.y - b.y || a.x - b.x);
}

const esc = (s: string) => s.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u2028\u2029]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const run = (r: Run) =>
  r.br ? '<w:r><w:br/></w:r>' : `<w:r>${r.b || r.i || r.u ? `<w:rPr>${r.b ? '<w:b/>' : ''}${r.i ? '<w:i/>' : ''}${r.u ? '<w:u w:val="single"/>' : ''}</w:rPr>` : ''}<w:t xml:space="preserve">${esc(r.text)}</w:t></w:r>`;
const para = (p: Para) => `<w:p>${p.style ? `<w:pPr><w:pStyle w:val="${p.style}"/></w:pPr>` : ''}${p.runs.map(run).join('')}</w:p>`;
const line = (text: string, style: string): Para => ({ style, runs: [{ text, b: false, i: false, u: false }] });

const styleXml = (id: string, name: string, size: number, more: string, before: number, after: number) =>
  `<w:style w:type="paragraph" w:styleId="${id}"><w:name w:val="${name}"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:pPr><w:keepNext/><w:spacing w:before="${before}" w:after="${after}"/>${/^Heading(\d)/.test(id) ? `<w:outlineLvl w:val="${+id.slice(7) - 1}"/>` : ''}</w:pPr><w:rPr>${more}<w:sz w:val="${size * 2}"/></w:rPr></w:style>`;
const STYLES = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Georgia" w:hAnsi="Georgia" w:cs="Georgia"/><w:sz w:val="22"/><w:lang w:val="LANG"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="120" w:line="300" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style>${styleXml('Title', 'Title', 26, '', 0, 80)}${styleXml('Heading1', 'heading 1', 18, '<w:b/>', 480, 160)}${styleXml('Heading2', 'heading 2', 13, '<w:color w:val="7A6A45"/>', 400, 100)}${styleXml('Heading3', 'heading 3', 13, '<w:b/>', 200, 60)}</w:styles>`;

/** `pageOf` gives the number of the page an entry starts on, from 1. */
export function wordFile(book: Book, pageOf: (id: string) => number | undefined): Blob {
  const out: Para[] = [line(book.meta.title || 'Untitled book', 'Title'), ...parasOf('<p><i>Every page’s words, in reading order. Numbers that stand alone, such as page numbers, are left out.</i></p>')], base = book.styles.body?.sizePt ?? 11;
  const boxes = (els: readonly Element[]) => {
    const all = readingOrder(els.filter((e): e is TextElement => e.type === 'text'));
    for (const e of all) {
      // a marker, a page number: nothing to proofread
      if (/^[\d\s.,:–-]*$/.test(decode(e.html.replace(/<[^>]*>/g, ' ')))) continue;
      const big = (e.sizePt ?? book.styles[e.styleId]?.sizePt ?? base) >= base * 1.35, ps = parasOf(e.html);
      out.push(...(big && ps.length === 1 ? ps.map((p) => ({ ...p, style: 'Heading3' })) : ps));
    }
    return all.length;
  };
  for (const p of book.pages) {
    const n = pageOf(p.id), name = p.type === 'flow' ? p.title : p.name || p.tocTitle || '', start = out.length;
    if (p.type === 'flow') {
      if (p.generated) continue;
      out.push(line([p.label, p.title].filter(Boolean).join(': ') || 'Chapter', 'Heading1'), ...parasOf(marked.parse(p.markdown.replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1'), { async: false })));
    } else {
      out.push(line(`${n ? `Page ${n}` : 'Page'}${name ? `, ${name}` : ''}`, 'Heading2'));
      if (!boxes(p.elements)) out.length = start;
    }
  }
  const at = out.length;
  out.push(line('Cover', 'Heading1'));
  if (!boxes(book.cover.elements)) out.length = at;
  const doc = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${out.map(para).join('')}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440" w:header="708" w:footer="708" w:gutter="0"/></w:sectPr></w:body></w:document>`;
  const files = {
    '[Content_Types].xml': `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/></Types>`,
    '_rels/.rels': `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>`,
    'word/_rels/document.xml.rels': `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`,
    'word/document.xml': doc,
    'word/styles.xml': STYLES.replace('LANG', book.meta.language || 'en-GB'),
  };
  return new Blob([zipSync(Object.fromEntries(Object.entries(files).map(([k, v]) => [k, strToU8(v)]))) as Uint8Array<ArrayBuffer>], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
}
