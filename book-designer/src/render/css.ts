import type { Book, Fill, TextStyle } from '../model/types';
import { fontStack } from './fonts';
import { DEFAULT_DESIGN } from '../model/defaults';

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
  const chapLabel = st['chapter-label'] ?? label;
  const small = st.small ?? body;
  const d = book.design ?? DEFAULT_DESIGN;
  rules.push(`
.flow{${styleDecl(body)};hyphens:auto;overflow-wrap:break-word;hyphenate-limit-chars:6 3 3;font-kerning:normal;font-variant-ligatures:common-ligatures;orphans:2;widows:2;text-rendering:optimizeLegibility${d.oldstyleNums ? ';font-variant-numeric:oldstyle-nums proportional-nums' : ''}}
.flow p{margin:0}
.flow p+p{text-indent:${body.indent}em}
${body.indent ? '' : `.flow p+p{margin-top:${Math.max(body.spaceAfter, 2)}mm}`}
.flow-head{padding-top:${(textHeightMm * d.chapterSink).toFixed(1)}mm;margin-bottom:${chapter.spaceAfter}mm;break-inside:avoid}
.flow-orn{color:${label.color};text-align:center;margin-top:${(chapter.spaceAfter * 0.5).toFixed(1)}mm;line-height:0}
.flow-head .flow-label{${styleDecl(chapLabel)};margin:0 0 ${chapLabel.spaceAfter}mm}
.flow-head h1{${styleDecl(chapter)};margin:0}
.flow h2,.flow h3{${styleDecl(heading)};margin:${heading.spaceBefore}mm 0 ${heading.spaceAfter}mm;break-after:avoid}
.flow h3{font-size:${Math.max(heading.sizePt * 0.85, body.sizePt)}pt}
.flow h2+p,.flow h3+p,.flow figure+p,.flow hr+p,.flow blockquote+p,.flow .scene-break+p,.flow .verse+p,.flow .c+p,.flow table+p,.flow ul+p,.flow ol+p{text-indent:0}
.flow .scene-break{text-align:center;margin:${Math.max(body.sizePt * 0.42, 4).toFixed(1)}mm 0;color:${label.color};text-indent:0;break-after:avoid;line-height:1}
.flow .sb-rule span{display:inline-block;width:18mm;border-top:0.25mm solid currentColor;vertical-align:middle}
.flow .sb-asterism{font-size:1.1em}
.flow .sb-bullets{font-size:0.8em}
.flow .c,.flow p.c{text-align:center;text-indent:0}
.flow .r{text-align:right;text-indent:0}
.flow .verse{margin:4mm 0 4mm 8mm;break-inside:avoid;text-align:left;hyphens:manual}
.flow .verse p{text-indent:0!important;margin:0 0 3mm}
.flow .verse .i1{padding-left:1.5em}.flow .verse .i2{padding-left:3em}.flow .verse .i3{padding-left:4.5em}
.flow table{border-collapse:collapse;margin:4mm auto;font-size:0.9em;break-inside:avoid}
.flow td,.flow th{border-bottom:0.2mm solid #0003;padding:1mm 2mm;text-align:left;vertical-align:top}
.flow dl{margin:3mm 0}.flow dt{font-weight:700;break-after:avoid}.flow dd{margin:0 0 2mm 6mm}
.flow sup{font-size:0.65em;line-height:0;vertical-align:0.6em}
.flow p.ind{text-indent:${body.indent}em}
.flow .fn-store{display:none}
.flow .fn-spacer{display:inline-flex;flex-direction:column;justify-content:flex-end;width:100%;vertical-align:top;text-indent:0;line-height:normal}
.flow .fn-spacer.fn-block{display:flex;break-after:column}
.flow .fn-area{display:block;padding-top:3mm;font-family:${fontStack(body.font)};font-size:${(body.sizePt * 0.8).toFixed(2)}pt;line-height:1.3;font-style:normal;font-weight:400;letter-spacing:0;text-indent:0;text-align:${body.align === 'justify' ? 'justify' : 'left'};font-variant:normal}
.flow .fn-rule{display:block;width:22%;border-top:0.2mm solid currentColor;opacity:0.55;margin:0 0 1.6mm}
.flow .fn{display:block;margin-top:0.8mm;text-indent:0}
.flow .fn-n{font-size:0.72em;vertical-align:0.45em;line-height:0;margin-right:0.3em}
.flow .fn-cont{margin-top:0}
.flow .fn-runs{text-align-last:${body.align === 'justify' ? 'justify' : 'auto'}}
.flow .en-n{font-weight:600;margin-right:0.35em}
.flow .ix-cols{columns:2;column-gap:6mm;column-fill:balance;orphans:1;widows:1}
.flow.flow-index .flow-body .ix-cols p{margin:0;padding-left:1.2em;text-indent:-1.2em;text-align:left;hyphens:manual;break-inside:avoid}
.flow.flow-index .flow-body .ix-cols p.ix-s{padding-left:2.4em}
.flow .ix-l{white-space:nowrap}
.flow.flow-index .flow-body .ix-cols p.ix-letter{${styleDecl(heading)};font-size:${Math.max(body.sizePt, heading.sizePt * 0.8).toFixed(1)}pt;padding:0;text-indent:0;margin:4mm 0 1.2mm;break-after:avoid}
.flow.flow-index .flow-body .ix-cols p.ix-letter:first-child{margin-top:0}
.flow .sc{font-variant-caps:all-small-caps;letter-spacing:0.04em}
.flow.flow-small .flow-body{${styleDecl(small)};font-size:${Math.max(small.sizePt, body.sizePt * 0.8).toFixed(1)}pt}
.flow.flow-small .flow-body p+p{text-indent:0;margin-top:1.5mm}
.flow.flow-small ol,.flow.flow-small ul{padding-left:5mm}.flow.flow-small li{margin-bottom:1.5mm}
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
${d.leadSmallCaps ? `.flow.dropcap .flow-body>p:first-child::first-line{font-variant-caps:small-caps;letter-spacing:0.05em}` : ''}
.toc-num{min-width:9mm;flex:none}
.toc-part{margin-top:5mm!important;font-variant-caps:all-small-caps;letter-spacing:0.12em;justify-content:center}
`);
  return rules.join('\n');
}
