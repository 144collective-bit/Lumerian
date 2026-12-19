import type { ComponentChildren } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { packBook, download, fileSafe } from '../store/bundle';
import { saveBook } from '../store/db';
import { book, goToEntry, layout, markLoaded, notify, profile, select, view } from '../store/state';
import { Icon } from './controls';
import { measureOverset, preflight, type Issue } from './preflight';
import { dialog, oversetIds } from './ui';
import { fullTitle } from '../model/volumes';

export function Modal({ title, children, wide, foot }: { title: string; children: ComponentChildren; wide?: boolean; foot?: ComponentChildren }) {
  const close = () => (dialog.value = null);
  return (
    <div class="modal-back" onClick={close}>
      <div class={`modal${wide ? ' wide' : ''}`} onClick={(e) => e.stopPropagation()} role="dialog" aria-label={title}>
        <header>
          <h2>{title}</h2>
          <button type="button" class="x" onClick={close} aria-label="Close">
            ×
          </button>
        </header>
        <div class="modal-body">{children}</div>
        {foot && <footer class="modal-foot">{foot}</footer>}
      </div>
    </div>
  );
}

/** Runs the print checks on the whole book. Cheap ones run live for the top-bar badge. */
export function usePreflight(deep: boolean): Issue[] | null {
  const b = book.value;
  const p = profile.value;
  const l = layout.value;
  const [issues, setIssues] = useState<Issue[] | null>(null);
  // The live badge uses the canvas's own overflow marks; the full check measures every page.
  const visibleOver = deep ? null : oversetIds.value;
  useEffect(() => {
    if (!b || !p || !l) return;
    let live = true;
    const t = setTimeout(async () => {
      const over = deep ? await measureOverset(b) : visibleOver!;
      if (live) setIssues(preflight(b, p, l, over));
    }, deep ? 0 : 600);
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, [b, p, l, deep, visibleOver]);
  return issues;
}

function goTo(issue: Issue) {
  const t = issue.target;
  if (!t) return;
  if (t.kind === 'cover') {
    view.value = { kind: 'cover' };
    select('cover', t.elementId ? [t.elementId] : []);
  } else {
    goToEntry(t.entryId);
    select(t.entryId, t.elementId ? [t.elementId] : []);
  }
  dialog.value = null;
}

export function PreflightDialog() {
  const issues = usePreflight(true);
  const counts = { error: 0, warn: 0, info: 0 };
  issues?.forEach((i) => counts[i.level]++);
  return (
    <Modal
      title="Print check"
      wide
      foot={
        <>
          <span class="hint">{issues ? (counts.error ? 'Fix the red items before sending to print.' : counts.warn ? 'No blockers. Look over the amber items.' : 'Ready for print.') : 'Checking…'}</span>
          <button type="button" class="primary" onClick={() => (dialog.value = 'export')}>
            <Icon name="export" /> Export
          </button>
        </>
      }
    >
      {!issues ? (
        <p class="hint">Checking every page…</p>
      ) : (
        <>
          <div class="pf-summary">
            <span class="pf error">{counts.error} must fix</span>
            <span class="pf warn">{counts.warn} to check</span>
            <span class="pf info">{counts.info} notes</span>
          </div>
          <ul class="issues">
            {issues.map((i, n) => (
              <li key={n} class={`issue ${i.level}`}>
                <span class="dot" />
                <div>
                  <div class="i-text">{i.text}</div>
                  <div class="i-where">{i.where}</div>
                </div>
                {i.target && (
                  <button type="button" class="link" onClick={() => goTo(i)}>
                    Show
                  </button>
                )}
              </li>
            ))}
          </ul>
        </>
      )}
    </Modal>
  );
}

export function ExportDialog() {
  const b = book.value;
  const p = profile.value;
  const l = layout.value;
  const [busy, setBusy] = useState(false);
  if (!b || !p) return null;
  const open = async (mode: 'interior' | 'cover') => {
    await saveBook(b);
    markLoaded(b);
    window.open(`print.html?book=${encodeURIComponent(b.id)}&mode=${mode}&autoprint=1`, '_blank');
  };
  const pack = async () => {
    setBusy(true);
    try {
      download(await packBook(b), `${fileSafe(fullTitle(b.meta) || 'book')}.bookpack`);
      notify('Book file saved', 'ok');
    } finally {
      setBusy(false);
    }
  };
  const epub = async () => {
    setBusy(true);
    try {
      const { writeEpub } = await import('../epub/write');
      download(await writeEpub(b, layout.peek() ?? undefined), `${fileSafe(fullTitle(b.meta) || 'book')}.epub`);
      notify('EPUB saved', 'ok');
    } catch (err) {
      notify(`Could not write the EPUB: ${(err as Error).message}`, 'error');
    } finally {
      setBusy(false);
    }
  };
  const name = fileSafe(fullTitle(b.meta) || 'book');
  // Outlining every glyph of a novel makes a file of hundreds of MB; keep fonts embedded for text-heavy books.
  const words = b.pages.reduce((n, e) => n + (e.type === 'flow' ? e.markdown.split(/\s+/).length : 0), 0);
  const textHeavy = words > 15000;
  return (
    <Modal title="Export" wide>
      <div class="export-grid">
        <section>
          <h3>Quick PDF from the browser</h3>
          <p class="hint">A print view opens in a new tab with the print dialog. Choose:</p>
          <ol class="steps">
            <li>
              Destination <b>Save as PDF</b>
            </li>
            <li>
              Margins <b>None</b>, scale <b>100%</b>
            </li>
            <li>
              Tick <b>Background graphics</b>
            </li>
          </ol>
          <div class="btn-row">
            <button type="button" class="primary" onClick={() => open('interior')}>
              Interior PDF ({l?.pages.length ?? '…'} pages)
            </button>
            <button type="button" class="primary" onClick={() => open('cover')}>
              Cover PDF
            </button>
          </div>
          <p class="hint">Good for proofs. These PDFs are RGB and have no trim box.</p>
        </section>
        <section>
          <h3>Print-ready PDF ({p.printer})</h3>
          <p class="hint">
            The exporter writes {p.output.colour} PDFs with trim and bleed boxes, outlined fonts and optional crop marks. Save the book file, then run in the <code>book-designer</code> folder:
          </p>
          <pre class="cmd">npm run export -- {name}.bookpack --cmyk{textHeavy ? ' --keep-fonts' : ''}</pre>
          {textHeavy && (
            <p class="hint">
              <code>--keep-fonts</code> embeds the fonts instead of outlining them: outlined text would make this book's PDF hundreds of MB. Most printers accept embedded fonts; leave it off if yours insists on outlines.
            </p>
          )}
          <p class="hint">
            Add <code>--marks</code> for crop marks, <code>--only cover</code> or <code>--only interior</code> for one file. PDFs land in <code>out/</code>.
          </p>
          <div class="btn-row">
            <button type="button" disabled={busy} onClick={pack}>
              {busy ? 'Packing…' : 'Save book file (.bookpack)'}
            </button>
          </div>
          <p class="hint">The book file holds the layout and every picture at full size. It is also your backup: open it from the library on any computer.</p>
        </section>
        <section class="export-wide">
          <h3>Ebook (EPUB 3)</h3>
          <p class="hint">
            A reflowable ebook in the same order and house style: chapter openings, drop caps, scene breaks, a linked contents, landmarks and the fonts embedded. Pages and page numbers are left to the reader's
            device. Design pages become simple pages: title, copyright, dedication, parts and pictures.
          </p>
          <div class="btn-row">
            <button type="button" disabled={busy} onClick={epub}>
              {busy ? 'Working…' : 'Save EPUB'}
            </button>
          </div>
        </section>
      </div>
    </Modal>
  );
}

const SHORTCUTS: [string, string][] = [
  ['Double-click', 'Edit text · crop a picture · open a chapter'],
  ['Del / Backspace', 'Delete selection'],
  ['Arrows', 'Nudge 0.5 mm (Shift: 5 mm)'],
  ['Ctrl Z / Ctrl Shift Z', 'Undo / redo'],
  ['Ctrl D', 'Duplicate'],
  ['Ctrl C / Ctrl V', 'Copy / paste (also between pages)'],
  ['Ctrl A', 'Select everything on the page'],
  ['[ and ]', 'Send backward / bring forward'],
  ['Page Up / Page Down', 'Previous / next spread'],
  ['Esc', 'Stop editing, cropping or selecting'],
  ['Alt while dragging', 'Turn off snapping'],
  ['Shift while resizing', 'Keep proportions'],
  ['Shift while rotating', '15° steps'],
  ['Ctrl + wheel', 'Zoom'],
  ['Wheel while cropping', 'Zoom the picture'],
  ['G', 'Show or hide guides'],
  ['P', 'Preview without guides'],
  ['?', 'This list'],
];

export function ShortcutsDialog() {
  return (
    <Modal title="Keyboard & mouse">
      <dl class="keys">
        {SHORTCUTS.map(([k, v]) => (
          <>
            <dt>{k}</dt>
            <dd>{v}</dd>
          </>
        ))}
      </dl>
    </Modal>
  );
}
