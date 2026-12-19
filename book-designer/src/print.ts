import '@fontsource/eb-garamond/400.css';
import '@fontsource/eb-garamond/400-italic.css';
import '@fontsource/eb-garamond/500.css';
import '@fontsource/cormorant-garamond/400.css';
import '@fontsource/cormorant-garamond/400-italic.css';
import '@fontsource/cinzel/400.css';
import '@fontsource/cinzel/600.css';
import '@fontsource/inter/400.css';
import '@fontsource/inter/600.css';
import './styles/print-screen.css';

import { Previewer } from 'pagedjs';
import { coverHtml } from './cover';
import { interiorMargins, requiredSpineQuiet, type Margins } from './geometry';
import { coverGuides, interiorGuides } from './guides';
import { interiorCss, interiorHtml } from './interior';
import { getProfile } from './profiles';
import { loadProject, type Project } from './project';

/** What the print view reports to the editor and the exporter once it has finished. */
export interface RenderStatus {
  mode: 'interior' | 'cover';
  pages: number;
  /** Interior margins actually used, after the printer minimums were applied. */
  margins?: Margins;
  /** Margins that had to be raised to meet the printer's quiet areas. */
  raised?: string[];
  requiredSpineQuiet?: number;
  /** Finished size of one page (interior) or the flat cover, in mm. */
  trimMm?: { w: number; h: number };
  bleedMm?: number;
  error?: string;
}

declare global {
  interface Window {
    __BOOK_STATUS__?: RenderStatus;
  }
}

const params = new URLSearchParams(location.search);
const mode = params.get('mode') === 'cover' ? 'cover' : 'interior';
const showGuides = params.get('guides') === '1';
const preview = params.get('preview') === '1';
const autoprint = params.get('autoprint') === '1';

document.documentElement.classList.toggle('preview', preview);
document.documentElement.lang = 'en';

function finish(status: RenderStatus) {
  window.__BOOK_STATUS__ = status;
  window.parent?.postMessage({ type: 'book-rendered', status }, location.origin);
  if (preview) fitToWidth();
  if (autoprint && !status.error) setTimeout(() => window.print(), 300);
}

function removePagedStyles() {
  document.querySelectorAll('style[data-pagedjs-inserted-styles]').forEach((el) => el.remove());
}

async function renderInterior(project: Project, root: HTMLElement): Promise<RenderStatus> {
  const profile = getProfile(project.profileId);
  const content = interiorHtml(project);
  // The spine-side quiet area grows with page count, and the page count depends
  // on the margins, so lay out until the gutter is wide enough for the result.
  let assumedPages = 0;
  for (let pass = 0; pass < 4; pass++) {
    const { margins, raised } = interiorMargins(profile, project.typography.margins, assumedPages);
    removePagedStyles();
    root.innerHTML = '';
    const flow = await new Previewer().preview(content, [{ [location.href]: interiorCss(project, margins) }], root);
    const pages = flow.total;
    const needed = requiredSpineQuiet(profile, pages);
    if (margins.inside >= needed || pass === 3) {
      if (showGuides) {
        root.querySelectorAll<HTMLElement>('.pagedjs_page').forEach((page) => {
          const side = page.classList.contains('pagedjs_left_page') ? 'left' : 'right';
          const sheet = page.querySelector<HTMLElement>('.pagedjs_sheet') ?? page;
          sheet.insertAdjacentHTML('beforeend', interiorGuides(profile, side, pages, project.typography.margins));
        });
      }
      return {
        mode: 'interior',
        pages,
        margins,
        trimMm: profile.trim,
        bleedMm: profile.bleed,         raised: interiorMargins(profile, project.typography.margins, pages).raised,
        requiredSpineQuiet: needed,
      };
    }
    assumedPages = pages;
  }
  throw new Error('unreachable');
}

function renderCover(project: Project, root: HTMLElement): RenderStatus {
  const profile = getProfile(project.profileId);
  const { html, css, geometry } = coverHtml(project);
  const style = document.createElement('style');
  style.textContent = css;
  document.head.appendChild(style);
  root.innerHTML = `<div class="cover-sheet">${html}${showGuides ? coverGuides(profile, geometry) : ''}</div>`;
  return { mode: 'cover', pages: 1, trimMm: { w: geometry.trim.w, h: geometry.trim.h }, bleedMm: profile.bleed };
}

/** In the editor preview, scale the pages to the width of the frame. */
function fitToWidth() {
  const root = document.getElementById('book')!;
  const target = root.querySelector<HTMLElement>('.pagedjs_pages, .cover-sheet');
  if (!target) return;
  target.style.zoom = '1';
  const zoomParam = Number(params.get('zoom'));
  const natural = target.scrollWidth;
  const fit = (window.innerWidth - 48) / natural;
  target.style.zoom = String(zoomParam > 0 ? zoomParam : Math.min(1, fit));
}

async function main() {
  const root = document.getElementById('book')!;
  try {
    const project = await loadProject();
    document.title = `${project.meta.title} — ${mode}`;
    await document.fonts.ready;
    const status = mode === 'cover' ? renderCover(project, root) : await renderInterior(project, root);
    await document.fonts.ready;
    await Promise.all(
      [...document.images].map((img) => (img.complete ? null : new Promise((r) => img.addEventListener('load', r, { once: true })))),
    );
    finish(status);
  } catch (err) {
    console.error(err);
    root.textContent = `Could not render: ${String(err)}`;
    finish({ mode, pages: 0, error: String(err) });
  }
}

window.addEventListener('resize', () => preview && fitToWidth());
main();
