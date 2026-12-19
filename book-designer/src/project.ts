import { get, set } from 'idb-keyval';
import { defaultProfileId } from './profiles';
import type { Margins } from './geometry';
import { sampleText } from './sample';

export const FONTS = {
  'EB Garamond': "'EB Garamond', Georgia, serif",
  'Cormorant Garamond': "'Cormorant Garamond', Georgia, serif",
  Cinzel: "'Cinzel', 'Times New Roman', serif",
  Inter: "'Inter', Arial, sans-serif",
} as const;
export type FontName = keyof typeof FONTS;

export interface Project {
  version: 1;
  profileId: string;
  meta: {
    title: string;
    subtitle: string;
    author: string;
    publisher: string;
    year: string;
    isbn: string;
    copyright: string;
    dedication: string;
  };
  /** Markdown. Each `# Heading` starts a new chapter. */
  text: string;
  matter: {
    halfTitle: boolean;
    titlePage: boolean;
    copyrightPage: boolean;
    dedication: boolean;
    toc: boolean;
  };
  typography: {
    bodyFont: FontName;
    headingFont: FontName;
    fontSizePt: number;
    leading: number;
    justify: boolean;
    indentFirstLine: boolean;
    dropCaps: boolean;
    chapterOnRecto: boolean;
    runningHeads: boolean;
    folios: boolean;
    margins: Margins;
    ink: string;
    accent: string;
  };
  cover: {
    spineMm: number;
    background: string;
    ink: string;
    accent: string;
    titleFont: FontName;
    bodyFont: FontName;
    titleSizePt: number;
    /** Data URL, or empty. */
    image: string;
    imageMode: 'none' | 'front' | 'wrap';
    imageDim: number;
    backBlurb: string;
    spineText: string;
    barcodeBox: boolean;
    frame: boolean;
  };
}

export function defaultProject(): Project {
  return {
    version: 1,
    profileId: defaultProfileId,
    meta: {
      title: 'The Lumerian Codex',
      subtitle: 'A Book of Stars, Symbols and Sources',
      author: '144 Collective',
      publisher: 'Lumerian',
      year: String(new Date().getFullYear()),
      isbn: '',
      copyright: 'All rights reserved.',
      dedication: 'For the seekers.',
    },
    text: sampleText,
    matter: { halfTitle: true, titlePage: true, copyrightPage: true, dedication: true, toc: true },
    typography: {
      bodyFont: 'EB Garamond',
      headingFont: 'Cinzel',
      fontSizePt: 12,
      leading: 1.45,
      justify: true,
      indentFirstLine: true,
      dropCaps: true,
      chapterOnRecto: true,
      runningHeads: true,
      folios: true,
      // A4 hardback: generous gutter so text clears the binding.
      margins: { top: 22, bottom: 26, outside: 20, inside: 25 },
      ink: '#1c1a17',
      accent: '#8a6a2f',
    },
    cover: {
      spineMm: 10,
      background: '#14122b',
      ink: '#f3ead7',
      accent: '#c9a45c',
      titleFont: 'Cinzel',
      bodyFont: 'EB Garamond',
      titleSizePt: 44,
      image: '',
      imageMode: 'none',
      imageDim: 0.35,
      backBlurb:
        'A companion to the Lumerian library: the stars, the symbols and the sources that hold them together, gathered into one volume.',
      spineText: '',
      barcodeBox: true,
      frame: true,
    },
  };
}

const KEY = 'book-designer:project';

/** Fill in fields an older saved project may lack. */
export function normalise(input: Partial<Project>): Project {
  const d = defaultProject();
  return {
    ...d,
    ...input,
    meta: { ...d.meta, ...input.meta },
    matter: { ...d.matter, ...input.matter },
    typography: {
      ...d.typography,
      ...input.typography,
      margins: { ...d.typography.margins, ...input.typography?.margins },
    },
    cover: { ...d.cover, ...input.cover },
    version: 1,
  };
}

declare global {
  interface Window {
    /** Set by the command-line exporter so the print view needs no browser storage. */
    __BOOK__?: Partial<Project>;
  }
}

export async function loadProject(): Promise<Project> {
  if (window.__BOOK__) return normalise(window.__BOOK__);
  const saved = await get<Partial<Project>>(KEY);
  return saved ? normalise(saved) : defaultProject();
}

export async function saveProject(project: Project): Promise<void> {
  await set(KEY, project);
}
