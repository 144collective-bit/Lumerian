import type { Book, Fill, TextStyle } from '../model/types';
import { fontStack } from './fonts';

export function fillCss(fill: Fill | undefined): string {
  if (!fill) return 'transparent';
  switch (fill.type) {
    case 'solid':
      return fill.color;
    case 'linear':
      return `linear-gradient(${fill.angle}deg, ${fill.from}, ${fill.to})`;
    case 'radial':
      return `radial-gradient(circle at center, ${fill.from}, ${fill.to})`;
    default:
      return 'transparent';
  }
}

/** The main colour of a fill, for ornaments and swatch previews. */
export function fillColor(fill: Fill): string {
  if (fill.type === 'solid') return fill.color;
  if (fill.type === 'linear' || fill.type === 'radial') return fill.from;
  return 'transparent';
}

export function styleDecl(s: TextStyle): string {
  return [
    `font-family:${fontStack(s.font)}`,
    `font-size:${s.sizePt}pt`,
    `line-height:${s.leading}`,
    `letter-spacing:${s.tracking}em`,
    `font-weight:${s.weight}`,
    `font-style:${s.italic ? 'italic' : 'normal'}`,
    `text-transform:${s.uppercase ? 'uppercase' : 'none'}`,
    `color:${s.color}`,
    `text-align:${s.align}`,
  ].join(';');
}

/**
 * One stylesheet for a book: a class per text style (used by text boxes) and
 * the rules for flowing chapters, which map Markdown tags onto the styles.
 */
export function bookCss(book: Book, textHeightMm: number): string {
  const st = book.styles;
  const rules: string[] = [];
  for (const s of Object.values(st)) {
    rules.push(`.ts-${s.id}{${styleDecl(s)}}`);
    rules.push(`.ts-${s.id} p{margin:0 0 ${s.spaceAfter}mm}`);
    rules.push(`.ts-${s.id} p:last-child{margin-bottom:0}`);
    if (s.indent) rules.push(`.ts-${s.id} p+p{text-indent:${s.indent}em;margin-top:${-s.spaceAfter}mm}`);
  }
  const body = st.body;
  const heading = st.heading ?? body;
  const caption = st.caption ?? body;
  const quote = st.quote ?? body;
  const chapter = st.chapter ?? heading;
  const label = st.label ?? caption;
  rules.push(`
.flow{${styleDecl(body)};hyphens:auto;font-kerning:normal;font-variant-ligatures:common-ligatures;orphans:2;widows:2}
.flow p{margin:0}
.flow p+p{text-indent:${body.indent}em}
${body.indent ? '' : `.flow p+p{margin-top:${Math.max(body.spaceAfter, 2)}mm}`}
.flow-head{padding-top:${(textHeightMm * 0.16).toFixed(1)}mm;margin-bottom:${chapter.spaceAfter}mm;break-inside:avoid}
.flow-head .flow-label{${styleDecl(label)};margin:0 0 ${label.spaceAfter}mm}
.flow-head h1{${styleDecl(chapter)};margin:0}
.flow h2,.flow h3{${styleDecl(heading)};margin:${heading.spaceBefore}mm 0 ${heading.spaceAfter}mm;break-after:avoid}
.flow h3{font-size:${Math.max(heading.sizePt * 0.85, body.sizePt)}pt}
.flow h2+p,.flow h3+p,.flow figure+p,.flow hr+p,.flow blockquote+p{text-indent:0}
.flow blockquote{${styleDecl(quote)};margin:6mm 4mm;break-inside:avoid}
.flow blockquote p{text-indent:0!important}
.flow figure{margin:5mm 0;break-inside:avoid;text-align:center}
.flow figure img{display:block;margin:0 auto;object-fit:contain}
.flow figcaption{${styleDecl(caption)};margin-top:${caption.spaceBefore}mm;text-indent:0}
.flow hr{border:0;height:auto;margin:5mm 0;text-align:center;break-after:avoid}
.flow hr::after{content:"\\2022\\2003\\2022\\2003\\2022";color:${label.color};font-size:0.8em}
.flow ul,.flow ol{margin:3mm 0;padding-left:6mm}
.flow.dropcap .flow-body>p:first-child::first-letter{font-family:${fontStack(chapter.font)};float:left;font-size:3.55em;line-height:0.82;padding:0.07em 0.08em 0 0;color:${label.color};text-indent:0}
.flow .flow-body>p:first-child{text-indent:0}
`);
  return rules.join('\n');
}
