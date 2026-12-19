import { marked } from 'marked';
import type { Margins } from './geometry';
import { getProfile } from './profiles';
import { FONTS, type Project } from './project';

export function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
}

function cssString(s: string): string {
  return '"' + s.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, ' ') + '"';
}

export interface Chapter {
  id: string;
  title: string;
  html: string;
}

/** Split the manuscript at each `# Heading`. Text before the first heading becomes an untitled opening section. */
export function splitChapters(markdown: string): Chapter[] {
  const parts = markdown.replace(/\r\n/g, '\n').split(/^# +/m);
  const chapters: Chapter[] = [];
  parts.forEach((part, i) => {
    if (i === 0) {
      if (part.trim()) chapters.push({ id: 'ch-0', title: '', html: marked.parse(part, { async: false }) as string });
      return;
    }
    const nl = part.indexOf('\n');
    const title = (nl === -1 ? part : part.slice(0, nl)).trim();
    const body = nl === -1 ? '' : part.slice(nl + 1);
    chapters.push({ id: `ch-${chapters.length + 1}`, title, html: marked.parse(body, { async: false }) as string });
  });
  return chapters;
}

export function interiorHtml(project: Project): string {
  const { meta, matter } = project;
  const t = escapeHtml(meta.title);
  const out: string[] = [];

  if (matter.halfTitle) {
    out.push(`<section class="fm half-title"><p class="ht-title">${t}</p></section>`);
    // The back of the half-title is left blank.
  }
  if (matter.titlePage) {
    out.push(`<section class="fm title-page">
      <div class="tp-top">
        <h1 class="tp-title">${t}</h1>
        ${meta.subtitle ? `<p class="tp-subtitle">${escapeHtml(meta.subtitle)}</p>` : ''}
        <div class="tp-rule"></div>
        <p class="tp-author">${escapeHtml(meta.author)}</p>
      </div>
      ${meta.publisher ? `<p class="tp-publisher">${escapeHtml(meta.publisher)}</p>` : ''}
    </section>`);
  }
  if (matter.copyrightPage) {
    const lines = [
      `Copyright © ${escapeHtml(meta.year)} ${escapeHtml(meta.author)}`,
      escapeHtml(meta.copyright),
      meta.isbn ? `ISBN ${escapeHtml(meta.isbn)}` : '',
      meta.publisher ? `Published by ${escapeHtml(meta.publisher)}` : '',
    ].filter(Boolean);
    out.push(`<section class="fm copyright-page"><div class="cp-text">${lines.map((l) => `<p>${l}</p>`).join('')}</div></section>`);
  }
  if (matter.dedication && meta.dedication.trim()) {
    out.push(`<section class="fm dedication"><p>${escapeHtml(meta.dedication)}</p></section>`);
  }

  const chapters = splitChapters(project.text);
  if (matter.toc && chapters.some((c) => c.title)) {
    const items = chapters
      .filter((c) => c.title)
      .map((c) => `<li><a class="toc-link" href="#${c.id}">${escapeHtml(c.title)}</a></li>`)
      .join('');
    out.push(`<section class="fm toc"><h2 class="toc-title">Contents</h2><ol>${items}</ol></section>`);
  }

  let n = 0;
  chapters.forEach((c, i) => {
    const num = c.title ? ++n : 0;
    const head = c.title
      ? `<header class="chapter-head"><p class="chapter-num">Chapter ${num}</p><h1 class="chapter-title">${escapeHtml(c.title)}</h1></header>`
      : '';
    out.push(`<section class="chapter${i === 0 ? ' first-chapter' : ''}" id="${c.id}">${head}<div class="chapter-body">${c.html}</div></section>`);
  });

  return `<div class="book">${out.join('\n')}</div>`;
}

/** Paged-media stylesheet. `margins` must already honour the printer's quiet areas. */
export function interiorCss(project: Project, margins: Margins): string {
  const profile = getProfile(project.profileId);
  const ty = project.typography;
  const body = FONTS[ty.bodyFont];
  const head = FONTS[ty.headingFont];
  const m = margins;
  const textHeight = profile.trim.h - m.top - m.bottom;
  const recto = ty.chapterOnRecto ? 'right' : 'page';
  const noBoxes = `@top-left { content: none } @top-center { content: none } @top-right { content: none }
    @bottom-left { content: none } @bottom-center { content: none } @bottom-right { content: none }`;
  const box = `font-family: ${head}; font-size: 7.5pt; letter-spacing: 0.18em; text-transform: uppercase; color: ${ty.accent};`;
  const folio = `font-family: ${body}; font-size: 10pt; color: ${ty.ink};`;

  return `
@page {
  size: ${profile.trim.w}mm ${profile.trim.h}mm;
  bleed: ${profile.bleed}mm;
  margin: ${m.top}mm ${m.outside}mm ${m.bottom}mm ${m.inside}mm;
}
@page :left {
  margin-left: ${m.outside}mm;
  margin-right: ${m.inside}mm;
  ${ty.runningHeads ? `@top-left { content: ${cssString(project.meta.title)}; ${box} }` : ''}
  ${ty.folios ? `@bottom-left { content: counter(page); ${folio} }` : ''}
}
@page :right {
  margin-left: ${m.inside}mm;
  margin-right: ${m.outside}mm;
  ${ty.runningHeads ? `@top-right { content: string(chapter); ${box} }` : ''}
  ${ty.folios ? `@bottom-right { content: counter(page); ${folio} }` : ''}
}
@page front { ${noBoxes} }
@page front:left { ${noBoxes} }
@page front:right { ${noBoxes} }
@page chapter:first { @top-left { content: none } @top-right { content: none } }
@page :blank { ${noBoxes} }

.book {
  font-family: ${body};
  font-size: ${ty.fontSizePt}pt;
  line-height: ${ty.leading};
  color: ${ty.ink};
  hyphens: auto;
  font-kerning: normal;
  font-variant-ligatures: common-ligatures;
}
.book p { margin: 0; orphans: 2; widows: 2; text-align: ${ty.justify ? 'justify' : 'left'}; }
${ty.indentFirstLine ? '.book p + p { text-indent: 1.4em; }' : '.book p + p { margin-top: 0.7em; }'}
.book img { max-width: 100%; display: block; margin: 1em auto; }
.book blockquote { margin: 1em 2em; font-style: italic; }
.book hr { border: 0; margin: 1.1em 0; text-align: center; height: auto; break-after: avoid; }
.book hr::after { content: "\\2022\\2003\\2022\\2003\\2022"; color: ${ty.accent}; font-size: 0.8em; }
.book hr + p { text-indent: 0; }
.book h2, .book h3 {
  font-family: ${head};
  font-weight: 400;
  color: ${ty.ink};
  letter-spacing: 0.06em;
  line-height: 1.25;
  break-after: avoid;
  margin: 1.5em 0 0.6em;
}
.book h2 { font-size: 1.15em; }
.book h3 { font-size: 1em; font-style: italic; letter-spacing: 0; font-family: ${body}; }
.book h2 + p, .book h3 + p { text-indent: 0; }

.fm { page: front; break-before: page; }
.fm.title-page, .fm.half-title, .fm.dedication, .fm.toc { break-before: right; }
.half-title { text-align: center; padding-top: ${(textHeight * 0.28).toFixed(1)}mm; }
.ht-title { font-family: ${head}; font-size: 15pt; letter-spacing: 0.14em; text-transform: uppercase; text-align: center !important; }
.title-page {
  height: ${textHeight}mm;
  display: flex; flex-direction: column; justify-content: space-between; text-align: center;
}
.tp-top { padding-top: ${(textHeight * 0.16).toFixed(1)}mm; }
.tp-title { font-family: ${head}; font-weight: 400; font-size: 30pt; line-height: 1.15; letter-spacing: 0.06em; margin: 0; }
.tp-subtitle { font-style: italic; font-size: 14pt; margin-top: 6mm !important; text-align: center !important; }
.tp-rule { width: 28mm; height: 0; border-top: 0.6pt solid ${ty.accent}; margin: 12mm auto; }
.tp-author { font-family: ${head}; font-size: 13pt; letter-spacing: 0.16em; text-transform: uppercase; text-align: center !important; }
.tp-publisher { font-family: ${head}; font-size: 9pt; letter-spacing: 0.2em; text-transform: uppercase; color: ${ty.accent}; text-align: center !important; }
.copyright-page { height: ${textHeight}mm; display: flex; flex-direction: column; justify-content: flex-end; }
.cp-text p { font-size: 8.5pt; line-height: 1.5; text-indent: 0 !important; text-align: left !important; }
.dedication { padding-top: ${(textHeight * 0.3).toFixed(1)}mm; }
.dedication p { text-align: center !important; font-style: italic; }
.toc-title { font-family: ${head}; font-weight: 400; font-size: 16pt; letter-spacing: 0.14em; text-transform: uppercase; text-align: center; margin: ${(textHeight * 0.1).toFixed(1)}mm 0 14mm; }
.toc ol { list-style: none; padding: 0; margin: 0; }
.toc li { margin: 0 0 4mm; }
.toc-link { color: inherit; text-decoration: none; display: flex; }
.toc-link::after { content: target-counter(attr(href), page); margin-left: auto; padding-left: 4mm; }

.chapter { page: chapter; break-before: ${recto}; }
.chapter.first-chapter { counter-reset: page 1; }
.chapter-head { text-align: center; padding-top: ${(textHeight * 0.17).toFixed(1)}mm; margin-bottom: 14mm; }
.chapter-num { font-family: ${head}; font-size: 9pt; letter-spacing: 0.24em; text-transform: uppercase; color: ${ty.accent}; text-align: center !important; margin-bottom: 4mm !important; }
.chapter-title { font-family: ${head}; font-weight: 400; font-size: 22pt; line-height: 1.2; letter-spacing: 0.05em; margin: 0; string-set: chapter content(text); }
.chapter-body > p:first-child { text-indent: 0; }
${
  ty.dropCaps
    ? `.chapter-head + .chapter-body > p:first-child::first-letter {
  font-family: ${head}; float: left; font-size: 3.55em; line-height: 0.82; padding: 0.07em 0.08em 0 0; color: ${ty.accent};
}`
    : ''
}
`;
}
