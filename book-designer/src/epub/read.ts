import { unzipSync } from 'fflate';

/**
 * Reads an EPUB (2 or 3) into its metadata, images and a list of raw sections:
 * runs of block elements cut at the book's own table of contents. Works in the
 * browser (DOMParser).
 */

export const OPS_NS = 'http://www.idpf.org/2007/ops';

export interface EpubMeta {
  title: string;
  subtitle: string;
  author: string;
  publisher: string;
  date: string;
  isbn: string;
  language: string;
  description: string;
  rights: string;
}

export interface TocNode {
  title: string;
  file: string;
  frag: string;
  depth: number;
  children: TocNode[];
  parent: TocNode | null;
}

export interface Block {
  el: Element;
  file: string;
}

export interface RawSection {
  tocTitle: string;
  depth: number;
  /** epub:type values (and DPUB-ARIA roles) of the elements enclosing the start, innermost first. */
  types: string[];
  file: string;
  blocks: Block[];
  /** In the TOC at all (or found only by reading the spine). */
  inToc: boolean;
  /** Has TOC children that were folded into it. */
  linear: boolean;
  /** A heading whose sub-entries were split out as sections of their own: a part or division. */
  container: boolean;
}

export interface EpubImage {
  path: string;
  type: string;
  data: Uint8Array;
}

export interface EpubDoc {
  meta: EpubMeta;
  coverPath: string | null;
  sections: RawSection[];
  images: Map<string, EpubImage>;
  /** Spine documents, for the writer's "keep" and for diagnostics. */
  spine: string[];
  /** The element a link points at, e.g. a note from its reference. */
  target(href: string, fromFile: string): Element | null;
}

const dec = new TextDecoder('utf-8');

export function resolvePath(base: string, rel: string): string {
  if (/^[a-z]+:/i.test(rel)) return rel;
  let r = rel.split('#')[0];
  try {
    r = decodeURIComponent(r);
  } catch {
    /* keep as is */
  }
  const parts = base.split('/').slice(0, -1);
  for (const seg of r.split('/')) {
    if (seg === '..') parts.pop();
    else if (seg && seg !== '.') parts.push(seg);
  }
  return parts.join('/');
}

function parseXml(text: string): Document {
  const doc = new DOMParser().parseFromString(text, 'application/xml');
  return doc;
}

/** XHTML first; documents that are not well-formed XML are read as HTML. */
export function parseXhtml(text: string): Document {
  const x = new DOMParser().parseFromString(text, 'application/xhtml+xml');
  if (!x.getElementsByTagName('parsererror').length && x.querySelector('body')) return x;
  return new DOMParser().parseFromString(text, 'text/html');
}

const byLocal = (root: Document | Element, name: string): Element[] => [...root.getElementsByTagNameNS('*', name)];
const firstLocal = (root: Document | Element, name: string): Element | undefined => byLocal(root, name)[0];
const text = (el: Element | undefined | null) => (el?.textContent ?? '').replace(/\s+/g, ' ').trim();

/** epub:type values and doc-* roles of one element. */
export function typesOf(el: Element): string[] {
  const t = el.getAttribute('epub:type') ?? el.getAttributeNS(OPS_NS, 'type') ?? '';
  const role = (el.getAttribute('role') ?? '').replace(/^doc-/, '');
  return [...t.split(/\s+/), ...role.split(/\s+/)].filter(Boolean).map((s) => s.toLowerCase());
}

function readMeta(opf: Document): EpubMeta {
  const md = firstLocal(opf, 'metadata')!;
  const all = (n: string) => (md ? byLocal(md, n) : []);
  const refines = new Map<string, Element[]>();
  for (const m of all('meta')) {
    const r = m.getAttribute('refines');
    if (r) refines.set(r.slice(1), [...(refines.get(r.slice(1)) ?? []), m]);
  }
  const refined = (el: Element, prop: string) => (refines.get(el.getAttribute('id') ?? '') ?? []).find((m) => m.getAttribute('property') === prop)?.textContent?.trim();

  // Titles: EPUB 3 marks main and subtitle with title-type.
  let title = '';
  let subtitle = '';
  for (const t of all('title')) {
    const type = refined(t, 'title-type');
    if (type === 'subtitle') subtitle ||= text(t);
    else if (type === 'main' || !title) title = type === 'main' ? text(t) : title || text(t);
  }
  if (!subtitle && /:\s/.test(title) && title.length > 40) {
    const [a, ...b] = title.split(/:\s/);
    title = a;
    subtitle = b.join(': ');
  }
  const creators = all('creator').filter((c) => {
    const role = refined(c, 'role') ?? c.getAttributeNS('http://www.idpf.org/2007/opf', 'role') ?? c.getAttribute('opf:role');
    return !role || role === 'aut';
  });
  const author = creators.map(text).filter(Boolean).join(' & ');
  const ids = all('identifier').map(text);
  const isbn = (ids.find((i) => /97[89][\d-]{10,}/.test(i.replace(/^urn:isbn:/i, ''))) ?? '').replace(/^urn:isbn:/i, '');
  const date = text(all('date')[0]);
  const descEl = all('description')[0];
  let description = descEl?.textContent ?? '';
  if (/<\w+/.test(description)) description = new DOMParser().parseFromString(description, 'text/html').body.textContent ?? '';
  return {
    title,
    subtitle,
    author,
    publisher: text(all('publisher')[0]),
    date: (date.match(/\d{4}/) ?? [''])[0],
    isbn,
    language: text(all('language')[0]) || 'en',
    description: description.replace(/\s+/g, ' ').trim(),
    rights: text(all('rights')[0]),
  };
}

function navToc(doc: Document, navPath: string): TocNode[] {
  const navs = byLocal(doc, 'nav');
  const nav = navs.find((n) => typesOf(n).includes('toc')) ?? navs[0];
  if (!nav) return [];
  const walk = (ol: Element, depth: number, parent: TocNode | null): TocNode[] =>
    [...ol.children]
      .filter((li) => li.localName === 'li')
      .map((li) => {
        const a = [...li.children].find((c) => c.localName === 'a' || c.localName === 'span');
        const href = a?.getAttribute('href') ?? '';
        const node: TocNode = { title: text(a), file: href ? resolvePath(navPath, href) : '', frag: href.split('#')[1] ?? '', depth, children: [], parent };
        const sub = [...li.children].find((c) => c.localName === 'ol');
        if (sub) node.children = walk(sub, depth + 1, node);
        return node;
      });
  const ol = [...nav.children].find((c) => c.localName === 'ol') ?? firstLocal(nav, 'ol');
  return ol ? walk(ol, 0, null) : [];
}

function ncxToc(doc: Document, ncxPath: string): TocNode[] {
  const map = firstLocal(doc, 'navMap');
  if (!map) return [];
  const walk = (el: Element, depth: number, parent: TocNode | null): TocNode[] =>
    [...el.children]
      .filter((c) => c.localName === 'navPoint')
      .map((np) => {
        const label = text(firstLocal(np, 'text'));
        const src = [...np.children].find((c) => c.localName === 'content')?.getAttribute('src') ?? '';
        const node: TocNode = { title: label, file: resolvePath(ncxPath, src), frag: src.split('#')[1] ?? '', depth, children: [], parent };
        node.children = walk(np, depth + 1, node);
        return node;
      });
  return walk(map, 0, null);
}

const flatten = (nodes: TocNode[]): TocNode[] => nodes.flatMap((n) => [n, ...flatten(n.children)]);

// ---------- blocks ----------

const BLOCK = new Set(['p', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'blockquote', 'ul', 'ol', 'dl', 'table', 'figure', 'hr', 'pre', 'hgroup', 'header', 'img', 'svg', 'address', 'center']);
const CONTAINER = new Set(['body', 'section', 'article', 'div', 'aside', 'main', 'nav', 'footer', 'span', 'a']);
const SKIP = new Set(['script', 'style', 'head', 'title', 'link', 'meta']);
const HAS_BLOCK = 'p,h1,h2,h3,h4,h5,h6,blockquote,ul,ol,dl,table,figure,hr,pre,hgroup,header,section,article,div,img,svg,aside,nav';

interface WalkBlock extends Block {
  ids: string[];
  /** Containers entered just before this block, outermost first. */
  opens: Element[];
}

/** Text of an element without page-number markers inside it. */
function textWithoutMarkers(el: Element): string {
  const t = text(el);
  if (t.length > 40) return t; // a page marker never makes a long block empty
  const c = el.cloneNode(true) as Element;
  c.querySelectorAll('*').forEach((d) => isPageMarker(d) && d.remove());
  return text(c);
}

function isPageMarker(el: Element): boolean {
  return typesOf(el).includes('pagebreak') || /\bpage-?num|\bpagenum\b|\bpageno\b/i.test(el.getAttribute('class') ?? '');
}

/** Flatten a document body into blocks, noting the ids that start at each. */
function walkBlocks(body: Element, file: string, wanted: Set<string>): WalkBlock[] {
  const out: WalkBlock[] = [];
  let pendingIds: string[] = [];
  let pendingOpens: Element[] = [];
  let loose: Node[] = [];

  const idsIn = (el: Element): string[] => {
    const ids: string[] = [];
    if (el.id && wanted.has(el.id)) ids.push(el.id);
    for (const d of el.querySelectorAll('[id]')) if (wanted.has(d.id)) ids.push(d.id);
    return ids;
  };
  const emit = (el: Element) => {
    out.push({ el, file, ids: [...pendingIds, ...idsIn(el)], opens: pendingOpens });
    pendingIds = [];
    pendingOpens = [];
  };
  const flushLoose = () => {
    if (!loose.length) return;
    const meaningful = loose.some((n) => (n.nodeType === 3 ? n.textContent!.trim() : n.nodeType === 1 && (text(n as Element) || (n as Element).querySelector('img'))));
    if (meaningful) {
      const p = body.ownerDocument.createElementNS(body.namespaceURI, 'p');
      for (const n of loose) p.appendChild(n.cloneNode(true));
      emit(p);
    }
    loose = [];
  };
  const visit = (el: Element) => {
    const name = el.localName;
    if (SKIP.has(name) || isPageMarker(el)) {
      if (el.id && wanted.has(el.id)) pendingIds.push(el.id);
      return;
    }
    const isContainer = CONTAINER.has(name) && (name === 'body' || name === 'section' || name === 'article' || name === 'nav' || el.querySelector(HAS_BLOCK));
    if (isContainer) {
      flushLoose();
      if (el.id && wanted.has(el.id)) pendingIds.push(el.id);
      if (name !== 'body') pendingOpens.push(el);
      for (const c of [...el.childNodes]) {
        if (c.nodeType === 1) visit(c as Element);
        else if (c.nodeType === 3 && c.textContent!.trim()) loose.push(c);
      }
      flushLoose();
      return;
    }
    if (BLOCK.has(name) || (CONTAINER.has(name) && name !== 'span' && name !== 'a')) {
      flushLoose();
      if (name === 'svg' && !el.querySelector('image') && !text(el)) return;
      if (!textWithoutMarkers(el) && !el.querySelector('img,image,svg') && name !== 'hr') {
        // Empty anchors such as <a id="ch1"/> mark where the next block starts.
        pendingIds.push(...idsIn(el));
        return;
      }
      emit(el);
      return;
    }
    // Inline content sitting directly in a container.
    loose.push(el);
  };
  visit(body);
  flushLoose();
  return out;
}

// ---------- reading ----------

export function readEpub(bytes: Uint8Array): EpubDoc {
  const files = unzipSync(bytes);
  const str = (p: string) => (files[p] ? dec.decode(files[p]) : '');
  const docs = new Map<string, Document>();
  const docOf = (path: string) => {
    let d = docs.get(path);
    if (!d && files[path]) docs.set(path, (d = parseXhtml(str(path))));
    return d ?? null;
  };
  const container = parseXml(str('META-INF/container.xml'));
  const opfPath = firstLocal(container, 'rootfile')?.getAttribute('full-path') ?? Object.keys(files).find((f) => f.endsWith('.opf'));
  if (!opfPath || !files[opfPath]) throw new Error('This file is not an EPUB: no package document was found.');
  const opf = parseXml(str(opfPath));
  const meta = readMeta(opf);

  const manifest = new Map<string, { href: string; type: string; props: string }>();
  for (const it of byLocal(opf, 'item')) {
    manifest.set(it.getAttribute('id') ?? '', { href: resolvePath(opfPath, it.getAttribute('href') ?? ''), type: it.getAttribute('media-type') ?? '', props: it.getAttribute('properties') ?? '' });
  }
  const spineEl = firstLocal(opf, 'spine');
  const spineRefs = spineEl ? byLocal(spineEl, 'itemref') : [];
  const spine = spineRefs.map((r) => ({ path: manifest.get(r.getAttribute('idref') ?? '')?.href ?? '', linear: r.getAttribute('linear') !== 'no' })).filter((s) => s.path && files[s.path]);

  // Cover image.
  let coverPath: string | null = null;
  for (const it of manifest.values()) if (it.props.split(/\s+/).includes('cover-image')) coverPath = it.href;
  if (!coverPath) {
    const id = byLocal(opf, 'meta').find((m) => m.getAttribute('name') === 'cover')?.getAttribute('content');
    if (id && manifest.get(id)?.type.startsWith('image/')) coverPath = manifest.get(id)!.href;
  }

  // Images.
  const images = new Map<string, EpubImage>();
  for (const it of manifest.values()) if (it.type.startsWith('image/') && files[it.href]) images.set(it.href, { path: it.href, type: it.type, data: files[it.href] });

  // Table of contents: EPUB 3 nav, else the NCX.
  let toc: TocNode[] = [];
  const navItem = [...manifest.values()].find((m) => m.props.split(/\s+/).includes('nav'));
  if (navItem && files[navItem.href]) toc = navToc(parseXhtml(str(navItem.href)), navItem.href);
  if (!toc.length) {
    const ncxId = spineEl?.getAttribute('toc');
    const ncx = (ncxId && manifest.get(ncxId)) || [...manifest.values()].find((m) => m.type === 'application/x-dtbncx+xml');
    if (ncx && files[ncx.href]) toc = ncxToc(parseXml(str(ncx.href)), ncx.href);
  }
  const nodes = flatten(toc).filter((n) => n.file);
  const navPath = navItem?.href;

  // Cut every spine document into blocks.
  const pieces: { node: TocNode | null; blocks: WalkBlock[]; file: string; fileStart: boolean; nav?: boolean }[] = [];
  for (const { path } of spine) {
    if (path === navPath) {
      // The nav document is the old contents page; keep it as one piece so it can be recognised and dropped.
      const doc = parseXhtml(str(path));
      const body = doc.querySelector('body');
      if (body) pieces.push({ node: null, blocks: [{ el: body, file: path, ids: [], opens: [] }], file: path, fileStart: true, nav: true });
      continue;
    }
    const here = nodes.filter((n) => n.file === path);
    const wanted = new Set(here.map((n) => n.frag).filter(Boolean));
    const doc = docOf(path)!;
    const body = doc.querySelector('body') ?? doc.documentElement;
    const blocks = walkBlocks(body, path, wanted);
    const atStart = here.filter((n) => !n.frag || (blocks[0]?.ids.includes(n.frag) ?? false));
    let cur: (typeof pieces)[number] = { node: null, blocks: [], file: path, fileStart: true };
    const startNodes = (ns: TocNode[], fileStart: boolean) => {
      // Several entries can point at one place (a part and its first chapter): shallowest first.
      const sorted = [...ns].sort((a, b) => a.depth - b.depth);
      for (let i = 0; i < sorted.length; i++) {
        if (cur.blocks.length || cur.node) pieces.push(cur);
        cur = { node: sorted[i], blocks: [], file: path, fileStart: fileStart && i === 0 };
      }
    };
    startNodes(atStart, true);
    for (const [i, b] of blocks.entries()) {
      if (i > 0) {
        const starting = here.filter((n) => n.frag && b.ids.includes(n.frag));
        if (starting.length) startNodes(starting, false);
      }
      cur.blocks.push(b);
    }
    if (cur.blocks.length || cur.node) pieces.push(cur);
  }

  // Decide how deep to split: an entry with little text of its own before its
  // first sub-entry (a part title, a section divider) has its sub-entries split
  // out; an entry with real text keeps its sub-entries as headings inside it.
  const words = (bs: Block[]) => bs.reduce((n, b) => n + (b.el.textContent ?? '').split(/\s+/).filter(Boolean).length, 0);
  const pieceOf = new Map<TocNode, (typeof pieces)[number]>();
  for (const p of pieces) if (p.node) pieceOf.set(p.node, p);
  const subtreeWords = (n: TocNode): number => words(pieceOf.get(n)?.blocks ?? []) + n.children.reduce((s, c) => s + subtreeWords(c), 0);
  const split = new Set<TocNode>();
  const containers = new Set<TocNode>();
  const decide = (n: TocNode) => {
    split.add(n);
    if (!n.children.length) return;
    const first = pieceOf.get(n)?.blocks[0];
    // A section marked as a chapter keeps its sub-sections as headings.
    if (first && enclosingTypes(first.el, first.opens).slice(0, 3).includes('chapter')) return;
    const own = words(pieceOf.get(n)?.blocks ?? []);
    const avgChild = n.children.reduce((s, c) => s + subtreeWords(c), 0) / n.children.length;
    if (own < 150 && avgChild >= 400) {
      containers.add(n);
      n.children.forEach(decide);
    }
  };
  toc.forEach(decide);

  const sections: RawSection[] = [];
  let sawBody = false;
  for (const p of pieces) {
    const first = p.blocks[0];
    const types = p.nav ? ['toc'] : first ? enclosingTypes(first.el, first.opens) : [];
    const isSplit = p.node ? split.has(p.node) : true;
    const prev = sections[sections.length - 1];
    if (p.node && !isSplit && prev) {
      prev.blocks.push(...p.blocks);
      prev.linear = true;
      continue;
    }
    if (!p.node && prev && sawBody && p.fileStart) {
      // A file the contents does not list: a continuation (an ebook split one
      // chapter across files) unless it opens with a heading or a section type.
      const startsNew = first && (/^h[1-6]$|^hgroup$|^header$/.test(first.el.localName) || types.some((t) => STRUCTURAL.has(t)));
      if (!startsNew) {
        prev.blocks.push(...p.blocks);
        continue;
      }
    }
    if (!p.node && !p.fileStart && prev) {
      prev.blocks.push(...p.blocks);
      continue;
    }
    if (types.includes('chapter') || types.includes('bodymatter')) sawBody = true;
    sections.push({ tocTitle: p.node?.title ?? '', depth: p.node?.depth ?? 0, types, file: p.file, blocks: p.blocks, inToc: Boolean(p.node), linear: false, container: Boolean(p.node && containers.has(p.node)) });
  }
  const target = (href: string, fromFile: string) => {
    const hash = href.indexOf('#');
    if (hash < 0) return null;
    const path = hash === 0 ? fromFile : resolvePath(fromFile, href.slice(0, hash));
    const id = decodeURIComponent(href.slice(hash + 1));
    const d = docOf(path);
    if (!d || !id) return null;
    return d.getElementById(id) ?? d.querySelector(`[id="${CSS.escape(id)}"], a[name="${CSS.escape(id)}"]`);
  };
  return { meta, coverPath, sections, images, spine: spine.map((s) => s.path), target };
}

const STRUCTURAL = new Set([
  'chapter', 'part', 'volume', 'division', 'preface', 'foreword', 'introduction', 'prologue', 'epilogue', 'afterword', 'conclusion', 'appendix',
  'dedication', 'epigraph', 'acknowledgments', 'acknowledgements', 'bibliography', 'glossary', 'index', 'endnotes', 'footnotes', 'rearnotes', 'colophon',
  'copyright-page', 'imprint', 'titlepage', 'halftitlepage', 'toc', 'cover', 'loi', 'lot',
]);

/** Types of the block and every element around it, innermost first. */
function enclosingTypes(el: Element, opens: Element[]): string[] {
  const out: string[] = [];
  const push = (e: Element) => {
    for (const t of typesOf(e)) if (!out.includes(t)) out.push(t);
  };
  push(el);
  for (const o of [...opens].reverse()) push(o);
  for (let e = el.parentElement; e; e = e.parentElement) push(e);
  return out;
}
