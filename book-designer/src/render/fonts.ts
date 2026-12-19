/* Bundled open-licence fonts (SIL OFL via Fontsource). The browser downloads a font only when a page uses it. */
import '@fontsource/eb-garamond/400.css';
import '@fontsource/eb-garamond/400-italic.css';
import '@fontsource/eb-garamond/700.css';
import '@fontsource/eb-garamond/700-italic.css';
import '@fontsource/cormorant-garamond/400.css';
import '@fontsource/cormorant-garamond/400-italic.css';
import '@fontsource/cormorant-garamond/700.css';
import '@fontsource/cormorant-garamond/700-italic.css';
import '@fontsource/crimson-pro/400.css';
import '@fontsource/crimson-pro/400-italic.css';
import '@fontsource/crimson-pro/700.css';
import '@fontsource/crimson-pro/700-italic.css';
import '@fontsource/lora/400.css';
import '@fontsource/lora/400-italic.css';
import '@fontsource/lora/700.css';
import '@fontsource/lora/700-italic.css';
import '@fontsource/libre-baskerville/400.css';
import '@fontsource/libre-baskerville/400-italic.css';
import '@fontsource/libre-baskerville/700.css';
import '@fontsource/libre-baskerville/700-italic.css';
import '@fontsource/fraunces/400.css';
import '@fontsource/fraunces/400-italic.css';
import '@fontsource/fraunces/700.css';
import '@fontsource/fraunces/700-italic.css';
import '@fontsource/cinzel/400.css';
import '@fontsource/cinzel/700.css';
import '@fontsource/cinzel-decorative/400.css';
import '@fontsource/cinzel-decorative/700.css';
import '@fontsource/playfair-display/400.css';
import '@fontsource/playfair-display/400-italic.css';
import '@fontsource/playfair-display/700.css';
import '@fontsource/playfair-display/700-italic.css';
import '@fontsource/marcellus/400.css';
import '@fontsource/dm-serif-display/400.css';
import '@fontsource/dm-serif-display/400-italic.css';
import '@fontsource/im-fell-english/400.css';
import '@fontsource/im-fell-english/400-italic.css';
import '@fontsource/inter/400.css';
import '@fontsource/inter/400-italic.css';
import '@fontsource/inter/700.css';
import '@fontsource/inter/700-italic.css';
import '@fontsource/josefin-sans/400.css';
import '@fontsource/josefin-sans/400-italic.css';
import '@fontsource/josefin-sans/700.css';
import '@fontsource/josefin-sans/700-italic.css';
import '@fontsource/nunito/400.css';
import '@fontsource/nunito/400-italic.css';
import '@fontsource/nunito/700.css';
import '@fontsource/nunito/700-italic.css';
import '@fontsource/fredoka/400.css';
import '@fontsource/fredoka/700.css';
import '@fontsource/patrick-hand/400.css';

export interface FontInfo {
  name: string;
  category: 'Book serif' | 'Display' | 'Sans' | 'Rounded' | 'Handwritten';
  italic: boolean;
  bold: boolean;
}

export const FONT_LIST: FontInfo[] = [
  { name: 'EB Garamond', category: 'Book serif', italic: true, bold: true },
  { name: 'Cormorant Garamond', category: 'Book serif', italic: true, bold: true },
  { name: 'Crimson Pro', category: 'Book serif', italic: true, bold: true },
  { name: 'Lora', category: 'Book serif', italic: true, bold: true },
  { name: 'Libre Baskerville', category: 'Book serif', italic: true, bold: true },
  { name: 'Fraunces', category: 'Book serif', italic: true, bold: true },
  { name: 'Cinzel', category: 'Display', italic: false, bold: true },
  { name: 'Cinzel Decorative', category: 'Display', italic: false, bold: true },
  { name: 'Playfair Display', category: 'Display', italic: true, bold: true },
  { name: 'Marcellus', category: 'Display', italic: false, bold: false },
  { name: 'DM Serif Display', category: 'Display', italic: true, bold: false },
  { name: 'IM Fell English', category: 'Display', italic: true, bold: false },
  { name: 'Inter', category: 'Sans', italic: true, bold: true },
  { name: 'Josefin Sans', category: 'Sans', italic: true, bold: true },
  { name: 'Nunito', category: 'Rounded', italic: true, bold: true },
  { name: 'Fredoka', category: 'Rounded', italic: false, bold: true },
  { name: 'Patrick Hand', category: 'Handwritten', italic: false, bold: false },
];

const fallback: Record<FontInfo['category'], string> = {
  'Book serif': 'Georgia, serif',
  Display: 'Georgia, serif',
  Sans: 'Arial, sans-serif',
  Rounded: 'Arial, sans-serif',
  Handwritten: 'cursive',
};

export function fontStack(name: string): string {
  const f = FONT_LIST.find((x) => x.name === name);
  return `'${name}', ${f ? fallback[f.category] : 'serif'}`;
}

/** Ask the browser to load every face a book uses, so measuring and printing see the real fonts. */
export async function loadFonts(names: Iterable<string>): Promise<void> {
  const jobs: Promise<unknown>[] = [];
  for (const name of new Set(names)) {
    const f = FONT_LIST.find((x) => x.name === name);
    if (!f) continue;
    jobs.push(document.fonts.load(`400 16px '${name}'`));
    if (f.bold) jobs.push(document.fonts.load(`700 16px '${name}'`));
    if (f.italic) jobs.push(document.fonts.load(`italic 400 16px '${name}'`));
  }
  await Promise.allSettled(jobs);
  await document.fonts.ready;
}
