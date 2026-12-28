import { useEffect } from 'preact/hooks';
import { assetsProgress } from '../render/assets';
import { spreads } from '../render/layout';
import {
  activeEntry,
  book,
  canRedo,
  canUndo,
  cropping,
  editingText,
  elementsOf,
  layout,
  layoutBusy,
  previewMode,
  redo,
  saveState,
  select,
  selection,
  showGuides,
  toast,
  undo,
  update,
  view,
  zoom,
} from '../store/state';
import { copySelected, deleteSelected, duplicateSelected, nudge, paste, reorder, uploadImages } from './actions';
import { Canvas } from './Canvas';
import { Icon } from './controls';
import { ExportDialog, PreflightDialog, ShortcutsDialog, usePreflight } from './dialogs';
import { FlowEditor } from './FlowEditor';
import { Inspector } from './Inspector';
import { BookPanel } from './panels/BookPanel';
import { ImagesPanel } from './panels/ImagesPanel';
import { InsertPanel } from './panels/InsertPanel';
import { AddPageDialog, LayoutsPanel } from './panels/LayoutsPanel';
import { PagesPanel } from './panels/PagesPanel';
import { StylesPanel } from './panels/StylesPanel';
import { dialog, fitZoom, flowEditor, goToBook, panel, question, stepZoom, type PanelId } from './ui';
import { storageKept } from '../store/shelf';
import { VolumesDialog } from './Volumes';
import { IndexDialog } from './IndexDialog';

const TABS: { id: PanelId; label: string; icon: string }[] = [
  { id: 'pages', label: 'Pages', icon: 'pages' },
  { id: 'layouts', label: 'Layouts', icon: 'layout' },
  { id: 'images', label: 'Images', icon: 'image' },
  { id: 'insert', label: 'Insert', icon: 'shape' },
  { id: 'styles', label: 'Styles', icon: 'style' },
  { id: 'book', label: 'Book', icon: 'book' },
];

const ZOOMS = [0, 0.5, 0.75, 1, 1.5, 2];

function ZoomControl() {
  const z = zoom.value;
  const pct = Math.round((z || fitZoom.value) * 100);
  return (
    <div class="zoom" role="group" aria-label="Zoom">
      <button type="button" class="ghost" title="Zoom out (Ctrl −)" onClick={() => (zoom.value = stepZoom(z, -1))}>
        <Icon name="minus" />
      </button>
      <select title="Zoom" value={String(ZOOMS.includes(z) ? z : 'custom')} onChange={(e) => {
        const v = e.currentTarget.value;
        if (v !== 'custom') zoom.value = +v;
      }}>
        {!ZOOMS.includes(z) && <option value="custom">{pct}%</option>}
        {ZOOMS.map((v) => (
          <option key={v} value={v}>
            {v ? `${v * 100}%` : `Fit · ${Math.round(fitZoom.value * 100)}%`}
          </option>
        ))}
      </select>
      <button type="button" class="ghost" title="Zoom in (Ctrl +)" onClick={() => (zoom.value = stepZoom(z, 1))}>
        <Icon name="plus" />
      </button>
    </div>
  );
}

function TopBar() {
  const b = book.value!;
  const issues = usePreflight(false);
  const errors = issues?.filter((i) => i.level === 'error').length ?? 0;
  const warns = issues?.filter((i) => i.level === 'warn').length ?? 0;
  return (
    <header class="topbar">
      <button type="button" class="ghost" title="All books" onClick={() => goToBook(null)}>
        <Icon name="home" />
      </button>
      <input
        class="book-title"
        value={b.meta.title}
        placeholder="Untitled book"
        aria-label="Book title"
        onInput={(e) => update((d) => void (d.meta.title = e.currentTarget.value), { coalesce: 'meta:title' })}
      />
      <span class={`save ${saveState.value}`} title={!storageKept.value ? 'This browser is not storing books: save the book file before you close the page' : saveState.value === 'saved' ? 'Every change is saved in this browser' : 'Saving your changes'}>
        <i />
        {saveState.value === 'saved' ? 'Saved' : saveState.value === 'saving' ? 'Saving…' : 'Edited'}
      </span>
      <span class="tb-sep" />
      <div class="tb-group">
        <button type="button" class="ghost" title="Undo (Ctrl+Z)" disabled={!canUndo.value} onClick={undo}>
          <Icon name="undo" />
        </button>
        <button type="button" class="ghost" title="Redo (Ctrl+Shift+Z)" disabled={!canRedo.value} onClick={redo}>
          <Icon name="redo" />
        </button>
      </div>
      <span class="spacer" />
      <ZoomControl />
      <span class="tb-sep" />
      <div class="tb-group">
        <button type="button" class={`ghost${showGuides.value ? ' on' : ''}`} title="Guides (G)" onClick={() => (showGuides.value = !showGuides.value)}>
          <Icon name="grid" />
        </button>
        <button type="button" class={`ghost${previewMode.value ? ' on' : ''}`} title="Preview as printed (P)" onClick={() => (previewMode.value = !previewMode.value)}>
          <Icon name="eye" />
        </button>
        <button type="button" class="ghost" title="Keyboard shortcuts (?)" onClick={() => (dialog.value = 'shortcuts')}>
          <Icon name="help" />
        </button>
      </div>
      <span class="tb-sep" />
      <button type="button" class={`check-btn${errors ? ' bad' : warns ? ' warn' : ' good'}`} onClick={() => (dialog.value = 'preflight')} title="Check the book for print problems">
        <Icon name="check" /> Print check
        {issues && (errors || warns) ? <span class="badge">{errors || warns}</span> : null}
      </button>
      <button type="button" class="primary" onClick={() => (dialog.value = 'export')}>
        <Icon name="export" /> Export
      </button>
      <span class={`busy${layoutBusy.value ? ' on' : ''}`} title="Laying out pages" aria-hidden={!layoutBusy.value} />
    </header>
  );
}

function isTyping(t: EventTarget | null) {
  const el = t as HTMLElement | null;
  return !!el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName));
}

function onKey(e: KeyboardEvent) {
  if (isTyping(e.target) || !book.value || question.value) return;
  const mod = e.ctrlKey || e.metaKey;
  const k = e.key;
  const sel = selection.value;
  const has = sel.ids.length > 0;
  const go = (fn: () => void) => {
    e.preventDefault();
    fn();
  };
  if (mod && k.toLowerCase() === 'z') return go(e.shiftKey ? redo : undo);
  if (mod && k.toLowerCase() === 'y') return go(redo);
  if (mod && k.toLowerCase() === 'd' && has) return go(() => duplicateSelected());
  if (mod && k.toLowerCase() === 'c' && has) return go(copySelected);
  if (mod && k.toLowerCase() === 'v') return go(paste);
  if (mod && (k === '=' || k === '+')) return go(() => (zoom.value = stepZoom(zoom.value, 1)));
  if (mod && (k === '-' || k === '_')) return go(() => (zoom.value = stepZoom(zoom.value, -1)));
  if (mod && k === '0') return go(() => (zoom.value = 0));
  if (mod && k === '1') return go(() => (zoom.value = 1));
  if (mod && k.toLowerCase() === 'a') {
    const scope = view.value.kind === 'cover' ? 'cover' : sel.scope || activeEntry.value;
    const els = scope ? elementsOf(scope) : undefined;
    if (scope && els) return go(() => select(scope, els.filter((x) => !x.locked).map((x) => x.id)));
    return;
  }
  if (mod) return;
  if ((k === 'Delete' || k === 'Backspace') && has) return go(deleteSelected);
  if (k.startsWith('Arrow') && has) {
    const s = e.shiftKey ? 5 : 0.5;
    const d = { ArrowLeft: [-s, 0], ArrowRight: [s, 0], ArrowUp: [0, -s], ArrowDown: [0, s] }[k]!;
    return go(() => nudge(d[0], d[1]));
  }
  if (k === 'Escape') {
    if (dialog.value) return go(() => (dialog.value = null));
    if (flowEditor.value) return go(() => (flowEditor.value = null));
    if (cropping.value) return go(() => (cropping.value = null));
    if (editingText.value) return go(() => (editingText.value = null));
    if (has) return go(() => select(sel.scope, []));
    return;
  }
  if (k === '[' && has) return go(() => reorder(e.shiftKey ? 'bottom' : 'down'));
  if (k === ']' && has) return go(() => reorder(e.shiftKey ? 'top' : 'up'));
  if (k === 'PageUp' || k === 'PageDown') {
    const n = layout.value ? spreads(layout.value).length : 0;
    const v = view.value;
    return go(() => {
      if (k === 'PageUp') view.value = v.kind === 'cover' ? v : v.index === 0 ? { kind: 'cover' } : { kind: 'spread', index: v.index - 1 };
      else view.value = v.kind === 'cover' ? { kind: 'spread', index: 0 } : { kind: 'spread', index: Math.min(n - 1, v.index + 1) };
      select('', []);
    });
  }
  if (k === 'Home' || k === 'End') {
    const n = layout.value ? spreads(layout.value).length : 0;
    return go(() => {
      view.value = k === 'Home' ? { kind: 'spread', index: 0 } : { kind: 'spread', index: Math.max(0, n - 1) };
      select('', []);
    });
  }
  if (k === 'g' || k === 'G') return go(() => (showGuides.value = !showGuides.value));
  if (k === 'p' || k === 'P') return go(() => (previewMode.value = !previewMode.value));
  if (k === '?') return go(() => (dialog.value = 'shortcuts'));
}

export function Editor() {
  useEffect(() => {
    window.addEventListener('keydown', onKey);
    // Pictures dropped anywhere outside the page go into the library.
    const over = (e: DragEvent) => {
      if (e.dataTransfer?.types.includes('Files')) e.preventDefault();
    };
    const drop = async (e: DragEvent) => {
      if (e.defaultPrevented || !e.dataTransfer?.files.length) return;
      e.preventDefault();
      const ids = await uploadImages(e.dataTransfer.files);
      if (ids.length) panel.value = 'images';
    };
    window.addEventListener('dragover', over);
    window.addEventListener('drop', drop);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('dragover', over);
      window.removeEventListener('drop', drop);
    };
  }, []);

  if (!book.value) {
    const n = assetsProgress.value;
    return (
      <div class="loading">
        <span>Opening book…</span>
        {n && <span class="loading-note">Making the pictures ready: {n.done} of {n.of}</span>}
      </div>
    );
  }
  const P = { pages: PagesPanel, layouts: LayoutsPanel, images: ImagesPanel, insert: InsertPanel, styles: StylesPanel, book: BookPanel }[panel.value];
  const d = dialog.value;
  const t = toast.value;
  return (
    <div class={`editor${previewMode.value ? ' previewing' : ''}`}>
      <TopBar />
      <nav class="tabs" aria-label="Tools">
        {TABS.map((tab) => (
          <button type="button" key={tab.id} class={panel.value === tab.id ? 'on' : ''} onClick={() => (panel.value = tab.id)} title={tab.label}>
            <Icon name={tab.icon} />
            <span>{tab.label}</span>
          </button>
        ))}
      </nav>
      <aside class="left">
        <P />
      </aside>
      <main class="center">
        <Canvas />
        {flowEditor.value && <FlowEditor />}
      </main>
      <aside class="right">
        <Inspector />
      </aside>
      {d === 'preflight' && <PreflightDialog />}
      {d === 'export' && <ExportDialog />}
      {d === 'shortcuts' && <ShortcutsDialog />}
      {d === 'add-page' && <AddPageDialog />}
      {d === 'volumes' && <VolumesDialog />}
      {d === 'index' && <IndexDialog />}
      {t && <div class={`toast ${t.kind ?? ''}`}>{t.text}</div>}
    </div>
  );
}

