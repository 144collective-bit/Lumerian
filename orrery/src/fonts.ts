// Typeface pairings the reader can choose between. Engraved is the default and is in the first download;
// the others are fetched when they are previewed or chosen.
const SANS = "'Inter', system-ui, -apple-system, 'Segoe UI', sans-serif";
const css = (list: (() => Promise<unknown>)[]) => () => Promise.all(list.map((f) => f())).then(() => undefined);

export interface Face {
  id: string; name: string; note: string;
  title: string; body: string;
  /** x-height the titles are scaled to ('none' leaves the face at its own size), weight, and extra letter-spacing in em */
  adj: string; weight: number; track: number;
  /** body type scale, where the text face runs small or large */
  scale?: number;
  preview: () => Promise<void>; load: () => Promise<void>;
}

export const FACES: Face[] = [
  { id: 'engraved', name: 'Engraved', note: 'Carved capitals', title: `'Cinzel', Georgia, serif`, body: SANS, adj: 'none', weight: 500, track: 0.03,
    preview: async () => {}, load: async () => {} }, // in the first download
  { id: 'book', name: 'Bookish', note: 'Serif for titles and text', title: `'Newsreader', Georgia, serif`, body: `'Newsreader', Georgia, serif`, adj: 'none', weight: 500, track: 0, scale: 1.07,
    preview: css([() => import('@fontsource/newsreader/latin-500.css')]),
    load: css([() => import('@fontsource/newsreader/latin-400.css'), () => import('@fontsource/newsreader/latin-500.css'), () => import('@fontsource/newsreader/latin-600.css'), () => import('@fontsource/newsreader/latin-400-italic.css')]) },
  { id: 'garamond', name: 'Garamond', note: 'Classical serif titles', title: `'Cormorant Garamond', Georgia, serif`, body: SANS, adj: '0.5', weight: 500, track: 0,
    preview: css([() => import('@fontsource/cormorant-garamond/latin-500.css')]),
    load: css([() => import('@fontsource/cormorant-garamond/latin-400.css'), () => import('@fontsource/cormorant-garamond/latin-500.css'), () => import('@fontsource/cormorant-garamond/latin-600.css'), () => import('@fontsource/cormorant-garamond/latin-500-italic.css')]) },
  { id: 'inscription', name: 'Inscription', note: 'Roman lettering, calm and clear', title: `'Marcellus', Georgia, serif`, body: SANS, adj: 'none', weight: 400, track: 0.01,
    preview: css([() => import('@fontsource/marcellus/latin-400.css')]), load: css([() => import('@fontsource/marcellus/latin-400.css')]) },
  { id: 'modern', name: 'Modern serif', note: 'Soft, contemporary', title: `'Fraunces', Georgia, serif`, body: SANS, adj: 'none', weight: 500, track: -0.005,
    preview: css([() => import('@fontsource/fraunces/latin-500.css')]),
    load: css([() => import('@fontsource/fraunces/latin-400.css'), () => import('@fontsource/fraunces/latin-500.css'), () => import('@fontsource/fraunces/latin-600.css'), () => import('@fontsource/fraunces/latin-500-italic.css')]) },
  { id: 'clean', name: 'Clean', note: 'Sans-serif throughout', title: SANS, body: SANS, adj: 'none', weight: 600, track: 0,
    preview: async () => {}, load: async () => {} },
];

/** Set the typeface tokens on the page. Resolves once the face has arrived, so text drawn into the 3D scene can be redrawn. */
export async function applyFace(id: string): Promise<Face> {
  const f = FACES.find((x) => x.id === id) ?? FACES.find((x) => x.id === 'engraved')!, s = document.documentElement.style;
  try { await f.load(); } catch { /* offline: the fallback serif stands in */ }
  s.setProperty('--title', f.title); s.setProperty('--tadj', f.adj); s.setProperty('--tw', String(f.weight)); s.setProperty('--ttrack', `${f.track}em`);
  s.setProperty('--serif', f.body); s.setProperty('--bscale', String(f.scale ?? 1));
  document.documentElement.dataset.face = f.id;
  return f;
}
