import './styles/editor.css';
import { coverImageRect } from './cover';
import { coverGeometry, effectiveDpi, pixelsNeeded } from './geometry';
import type { RenderStatus } from './print';
import { getProfile } from './profiles';
import { FONTS, loadProject, normalise, saveProject, type Project } from './project';

type View = 'interior' | 'cover';

let project: Project;
let view: View = 'interior';
let lastStatus: Partial<Record<View, RenderStatus>> = {};
let imageSize: { w: number; h: number } | null = null;

const $ = <T extends HTMLElement = HTMLElement>(sel: string) => document.querySelector<T>(sel)!;
const frames = $('#frames');
const guides = $<HTMLInputElement>('#guides');
const zoom = $<HTMLSelectElement>('#zoom');

// ---------- binding form fields to the project ----------

function getPath(obj: unknown, path: string): unknown {
  return path.split('.').reduce<any>((o, k) => o?.[k], obj);
}
function setPath(obj: any, path: string, value: unknown) {
  const keys = path.split('.');
  const last = keys.pop()!;
  keys.reduce((o, k) => o[k], obj)[last] = value;
}

function fillForm() {
  document.querySelectorAll<HTMLSelectElement>('select[data-fonts]').forEach((sel) => {
    if (!sel.options.length) sel.innerHTML = Object.keys(FONTS).map((f) => `<option>${f}</option>`).join('');
  });
  document.querySelectorAll<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>('[data-bind]').forEach((el) => {
    const v = getPath(project, el.dataset.bind!);
    if (el instanceof HTMLInputElement && el.type === 'checkbox') el.checked = Boolean(v);
    else el.value = String(v ?? '');
  });
  $('#profile-name').textContent = `· ${getProfile(project.profileId).printer} ${getProfile(project.profileId).name}`;
}

function readField(el: HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement): unknown {
  if (el instanceof HTMLInputElement) {
    if (el.type === 'checkbox') return el.checked;
    if (el.type === 'number' || el.type === 'range') return el.value === '' ? 0 : Number(el.value);
  }
  return el.value;
}

document.addEventListener('input', (e) => {
  const el = e.target as HTMLInputElement;
  if (!el.dataset?.bind) return;
  setPath(project, el.dataset.bind, readField(el));
  // Typing in a long text area re-lays the whole book, so wait a little longer.
  changed(el.tagName === 'TEXTAREA' ? 900 : 350);
});

// ---------- saving and re-rendering ----------

let timer: number | undefined;
function changed(delay = 350) {
  clearTimeout(timer);
  timer = window.setTimeout(async () => {
    await saveProject(project);
    render();
  }, delay);
  updateChecks();
}

/**
 * Render into a fresh iframe and swap it in once it reports back, so the
 * old preview stays on screen while the new one lays out.
 */
function render() {
  const url = new URL('print.html', location.href);
  url.searchParams.set('mode', view);
  url.searchParams.set('preview', '1');
  if (guides.checked) url.searchParams.set('guides', '1');
  if (Number(zoom.value) > 0) url.searchParams.set('zoom', zoom.value);
  const frame = document.createElement('iframe');
  frame.className = 'loading';
  frame.src = url.toString();
  frames.appendChild(frame);
  frames.classList.add('busy');
}

window.addEventListener('message', (e: MessageEvent) => {
  if (e.origin !== location.origin || e.data?.type !== 'book-rendered') return;
  const frame = [...frames.querySelectorAll('iframe')].find((f) => f.contentWindow === e.source);
  if (!frame) return;
  const all = [...frames.querySelectorAll('iframe')];
  // Ignore stale renders that finish after a newer one started.
  if (all.indexOf(frame) !== all.length - 1) {
    frame.remove();
    return;
  }
  const old = frames.querySelector<HTMLIFrameElement>('iframe:not(.loading)');
  const scroll = old?.contentWindow ? old.contentWindow.scrollY / Math.max(1, old.contentDocument!.documentElement.scrollHeight) : 0;
  all.filter((f) => f !== frame).forEach((f) => f.remove());
  frame.classList.remove('loading');
  frames.classList.remove('busy');
  const doc = frame.contentDocument;
  if (doc && scroll) frame.contentWindow!.scrollTo(0, scroll * doc.documentElement.scrollHeight);
  const status = e.data.status as RenderStatus;
  lastStatus[status.mode] = status;
  updateChecks();
});

// ---------- print checks ----------

function updateChecks() {
  const profile = getProfile(project.profileId);
  const g = coverGeometry(profile, project.cover.spineMm);
  const s = lastStatus.interior;
  const items: { level: 'ok' | 'warn' | 'info'; text: string }[] = [];

  items.push({
    level: 'info',
    text: `Page ${profile.trim.w} × ${profile.trim.h} mm, bleed ${profile.bleed} mm · cover flat ${+g.width.toFixed(1)} × ${+g.height.toFixed(1)} mm`,
  });
  if (s) {
    items.push({ level: 'info', text: `${s.pages} interior pages` });
    if (s.raised?.length) {
      items.push({ level: 'warn', text: `Raised to the printer minimum: ${s.raised.join(', ')} margin` });
    }
    items.push({
      level: 'ok',
      text: `Gutter ${s.margins?.inside} mm ≥ spine quiet ${s.requiredSpineQuiet} mm (7 mm + 1 mm per 10 pages)`,
    });
    if (s.pages % 2) items.push({ level: 'info', text: 'Odd page count: books print in pairs of pages, so expect a blank last page.' });
  }
  if (project.cover.spineMm < 6) {
    items.push({ level: 'warn', text: `Spine ${project.cover.spineMm} mm is narrow for spine text.` });
  }

  const imgRect = project.cover.image ? coverImageRect(g, project.cover.imageMode) : null;
  const imageHint = $('#image-hint');
  if (imgRect && imageSize) {
    const dpi = Math.round(effectiveDpi(imageSize.w, imageSize.h, imgRect.w, imgRect.h));
    const need = pixelsNeeded(imgRect.w, imgRect.h, profile.output.minDpi);
    const ok = dpi >= profile.output.minDpi;
    imageHint.textContent = `${imageSize.w} × ${imageSize.h} px → ${dpi} dpi here. ${profile.output.minDpi} dpi needs at least ${need.w} × ${need.h} px.`;
    items.push({ level: ok ? 'ok' : 'warn', text: `Cover image ${dpi} dpi${ok ? '' : ` (printer needs ${profile.output.minDpi})`}` });
  } else {
    const front = coverImageRect(g, 'front')!;
    const wrap = coverImageRect(g, 'wrap')!;
    const nf = pixelsNeeded(front.w, front.h, profile.output.minDpi);
    const nw = pixelsNeeded(wrap.w, wrap.h, profile.output.minDpi);
    imageHint.textContent = `At ${profile.output.minDpi} dpi: front only needs ${nf.w} × ${nf.h} px, full wrap ${nw.w} × ${nw.h} px.`;
  }

  const pages = s?.pages ?? 0;
  $('#spine-hint').textContent =
    `Default ${profile.cover.defaultSpine} mm. The spine grows with page count: enter the width from ${profile.printer}'s Spine Width Calculator` +
    (pages ? ` for ${pages + (pages % 2)} pages.` : '.');

  items.push({ level: 'info', text: `Printer wants ${profile.output.colour}, ${profile.output.pdfStandard}, fonts outlined: use npm run export -- --cmyk` });

  $('#checks').innerHTML = items.map((i) => `<span class="chk ${i.level}">${i.text}</span>`).join('');
}

// ---------- toolbar ----------

document.querySelectorAll<HTMLButtonElement>('[data-view]').forEach((btn) =>
  btn.addEventListener('click', () => {
    view = btn.dataset.view as View;
    document.querySelectorAll('[data-view]').forEach((b) => b.classList.toggle('on', b === btn));
    render();
  }),
);
guides.addEventListener('change', render);
zoom.addEventListener('change', render);

$('#save').addEventListener('click', () => {
  const blob = new Blob([JSON.stringify(project, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `${project.meta.title.replace(/[^\w-]+/g, '-').replace(/^-|-$/g, '').toLowerCase() || 'book'}.book.json`;
  a.click();
  URL.revokeObjectURL(a.href);
});

const openFile = $<HTMLInputElement>('#open-file');
$('#open').addEventListener('click', () => openFile.click());
openFile.addEventListener('change', async () => {
  const file = openFile.files?.[0];
  if (!file) return;
  try {
    project = normalise(JSON.parse(await file.text()));
    await afterProjectLoaded();
  } catch (err) {
    alert(`That file is not a book project: ${err}`);
  }
  openFile.value = '';
});

const mdFile = $<HTMLInputElement>('#import-md-file');
$('#import-md').addEventListener('click', () => mdFile.click());
mdFile.addEventListener('change', async () => {
  const file = mdFile.files?.[0];
  if (!file) return;
  project.text = await file.text();
  fillForm();
  changed(0);
  mdFile.value = '';
});

const imgFile = $<HTMLInputElement>('#cover-image-file');
$('#cover-image').addEventListener('click', () => imgFile.click());
imgFile.addEventListener('change', () => {
  const file = imgFile.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = async () => {
    project.cover.image = String(reader.result);
    if (project.cover.imageMode === 'none') project.cover.imageMode = 'front';
    await measureImage();
    fillForm();
    changed(0);
  };
  reader.readAsDataURL(file);
  imgFile.value = '';
});
$('#cover-image-clear').addEventListener('click', () => {
  project.cover.image = '';
  imageSize = null;
  changed(0);
});

function measureImage(): Promise<void> {
  imageSize = null;
  if (!project.cover.image) return Promise.resolve();
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      imageSize = { w: img.naturalWidth, h: img.naturalHeight };
      resolve();
    };
    img.onerror = () => resolve();
    img.src = project.cover.image;
  });
}

const dialog = $<HTMLDialogElement>('#export-dialog');
$('#export').addEventListener('click', () => dialog.showModal());
dialog.addEventListener('close', async () => {
  const what = dialog.returnValue;
  if (what !== 'interior' && what !== 'cover') return;
  clearTimeout(timer);
  await saveProject(project);
  window.open(`print.html?mode=${what}&autoprint=1`, '_blank');
});

async function afterProjectLoaded() {
  lastStatus = {};
  await measureImage();
  fillForm();
  await saveProject(project);
  updateChecks();
  render();
}

(async () => {
  project = await loadProject();
  await afterProjectLoaded();
})();
