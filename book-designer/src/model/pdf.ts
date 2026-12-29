/** A plain PDF whose every page is one picture: for reading on a screen, not for the printer. */
export interface PdfPage {
  jpeg: Uint8Array<ArrayBuffer>;
  /** The picture's size in pixels, and the page's in millimetres. */
  px: { w: number; h: number };
  mm: { w: number; h: number };
  /** What a reader shows as the page's number. */
  label?: string;
}

const PT = 72 / 25.4;
/** Text as a PDF writes it, whatever letters it has. */
const words = (s: string) => `<FEFF${[...Array(s.length)].map((_, i) => s.charCodeAt(i).toString(16).padStart(4, '0')).join('').toUpperCase()}>`;

export function picturePdf(pages: PdfPage[], info: { title: string; author: string }): Blob {
  const parts: (Uint8Array<ArrayBuffer> | string)[] = [], starts: number[] = [], enc = new TextEncoder();
  let at = 0;
  const put = (x: Uint8Array<ArrayBuffer> | string) => (parts.push(x), (at += typeof x === 'string' ? enc.encode(x).length : x.length));
  const obj = (n: number, body: () => void) => ((starts[n] = at), put(`${n} 0 obj\n`), body(), put('\nendobj\n'));
  put('%PDF-1.4\n%\u00e2\u00e3\u00cf\u00d3\n');
  // 1 the catalogue, 2 the list of pages, 3 the details; then for each page its page, its drawing and its picture
  obj(1, () => put(`<< /Type /Catalog /Pages 2 0 R /PageLayout /TwoPageRight${pages.some((p) => p.label) ? ` /PageLabels << /Nums [${pages.map((p, i) => `${i} << /P ${words(p.label ?? `${i + 1}`)} >>`).join(' ')}] >>` : ''} >>`));
  obj(2, () => put(`<< /Type /Pages /Count ${pages.length} /Kids [${pages.map((_, i) => `${4 + i * 3} 0 R`).join(' ')}] >>`));
  obj(3, () => put(`<< /Title ${words(info.title)} /Author ${words(info.author)} >>`));
  pages.forEach((p, i) => {
    const n = 4 + i * 3, w = (p.mm.w * PT).toFixed(2), h = (p.mm.h * PT).toFixed(2), draw = `q ${w} 0 0 ${h} 0 0 cm /P Do Q`;
    obj(n, () => put(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${w} ${h}] /Resources << /XObject << /P ${n + 2} 0 R >> >> /Contents ${n + 1} 0 R >>`));
    obj(n + 1, () => put(`<< /Length ${draw.length} >>\nstream\n${draw}\nendstream`));
    obj(n + 2, () => {
      put(`<< /Type /XObject /Subtype /Image /Width ${p.px.w} /Height ${p.px.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${p.jpeg.length} >>\nstream\n`);
      put(p.jpeg);
      put('\nendstream');
    });
  });
  const table = at, count = 4 + pages.length * 3;
  put(`xref\n0 ${count}\n0000000000 65535 f \n${starts.slice(1).map((s) => `${String(s).padStart(10, '0')} 00000 n \n`).join('')}`);
  put(`trailer\n<< /Size ${count} /Root 1 0 R /Info 3 0 R >>\nstartxref\n${table}\n%%EOF\n`);
  return new Blob(parts, { type: 'application/pdf' });
}
