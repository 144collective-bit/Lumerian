import type { ComponentChildren } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { remindBackup } from '../store/keeping';
import { saveBook } from '../store/db';
import { book, goToEntry, layout, markLoaded, notify, profile, select, view } from '../store/state';
import { lastSaved } from './BackupNudge';
import { Icon, Toggle } from './controls';
import { fileName, saveBookFile, saveEpub, saveWords, saving } from './saving';
import { measureOverset, preflight, type Issue } from './preflight';
import { HOSTED } from '../hosted';
import { dialog, MOD, oversetIds, question } from './ui';

/** Open dialogs, innermost last: Escape closes only the top one. */
const openDialogs: (() => boolean)[] = [];

/**
 * The dimmed layer behind a dialog. It closes on a click that starts and ends
 * outside the dialog (not when a text selection is dragged out of it), and on
 * Escape, even from inside a field. Focus moves into the dialog and comes back
 * when it closes.
 */
export function Backdrop({ onClose, canClose = true, children }: { onClose: () => void; canClose?: boolean; children: ComponentChildren }) {
  const ref = useRef<HTMLDivElement>(null);
  const downOnBack = useRef(false);
  const live = useRef({ onClose, canClose });
  live.current = { onClose, canClose };
  // taken before anything in the dialog asks for the focus
  const had = useRef(document.activeElement as HTMLElement | null);
  useEffect(() => {
    const before = had.current;
    const tryClose = () => {
      if (!live.current.canClose) return false;
      live.current.onClose();
      return true;
    };
    openDialogs.push(tryClose);
    const key = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || openDialogs[openDialogs.length - 1] !== tryClose) return;
      // A select or a picker open inside the dialog takes Escape first.
      if ((e.target as HTMLElement)?.tagName === 'SELECT') return;
      e.preventDefault();
      e.stopPropagation();
      tryClose();
    };
    document.addEventListener('keydown', key, true);
    // Focus the dialog unless something in it asked for focus already.
    const box = ref.current?.firstElementChild as HTMLElement | null;
    if (box && !box.contains(document.activeElement)) {
      box.tabIndex = -1;
      box.focus({ preventScroll: true });
    }
    return () => {
      document.removeEventListener('keydown', key, true);
      openDialogs.splice(openDialogs.indexOf(tryClose), 1);
      if (before?.isConnected) before.focus({ preventScroll: true });
    };
  }, []);
  return (
    <div
      class="modal-back"
      ref={ref}
      onPointerDown={(e) => (downOnBack.current = e.target === e.currentTarget)}
      onClick={(e) => {
        if (e.target === e.currentTarget && downOnBack.current && canClose) onClose();
        downOnBack.current = false;
      }}
    >
      {children}
    </div>
  );
}

/** The close button in a dialog's header. */
export function CloseX({ onClick, disabled }: { onClick: () => void; disabled?: boolean }) {
  return (
    <button type="button" class="x" onClick={onClick} disabled={disabled} aria-label="Close" title="Close (Esc)">
      <Icon name="close" />
    </button>
  );
}

export function Modal({ title, children, wide, foot, class: cls }: { title: string; children: ComponentChildren; wide?: boolean; foot?: ComponentChildren; class?: string }) {
  const close = () => (dialog.value = null);
  return (
    <Backdrop onClose={close}>
      <div class={`modal${wide ? ' wide' : ''}${cls ? ` ${cls}` : ''}`} role="dialog" aria-modal="true" aria-label={title}>
        <header>
          <h2>{title}</h2>
          <CloseX onClick={close} />
        </header>
        <div class="modal-body">{children}</div>
        {foot && <footer class="modal-foot">{foot}</footer>}
      </div>
    </Backdrop>
  );
}

/** The question `ask()` put, if any. */
export function ConfirmDialog() {
  const q = question.value;
  if (!q) return null;
  return (
    <Backdrop key={q.text} onClose={() => q.answer(false)}>
      <div class="modal ask" role="alertdialog" aria-modal="true" aria-label={q.text}>
        <div class="modal-body">
          <p>{q.text}</p>
        </div>
        <footer class="modal-foot">
          <button type="button" onClick={() => q.answer(false)}>
            Cancel
          </button>
          <button type="button" class={q.danger ? 'danger' : 'primary'} onClick={() => q.answer(true)}>
            {q.yes}
          </button>
        </footer>
      </div>
    </Backdrop>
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

const LEVEL_ICON = { error: 'alert', warn: 'warn', info: 'info' } as const;
const LEVEL_ORDER = { error: 0, warn: 1, info: 2 } as const;

export function PreflightDialog() {
  const issues = usePreflight(true);
  const counts = { error: 0, warn: 0, info: 0 };
  issues?.forEach((i) => counts[i.level]++);
  const sorted = issues ? [...issues].sort((x, y) => LEVEL_ORDER[x.level] - LEVEL_ORDER[y.level]) : null;
  const state = !issues ? 'busy' : counts.error ? 'bad' : counts.warn ? 'warn' : 'good';
  const head = {
    busy: ['Checking every page…', 'Measuring text, pictures and the cover against the printer’s rules.'],
    bad: [`${counts.error} ${counts.error === 1 ? 'problem' : 'problems'} to fix before print`, 'Red items would print wrongly or not at all. Click Show to go to each one.'],
    warn: ['No blockers', `${counts.warn} ${counts.warn === 1 ? 'thing' : 'things'} to look over before you send the files.`],
    good: ['Ready for print', 'Nothing will be cut off, lost in the binding or printed blurry.'],
  }[state];
  return (
    <Modal
      title="Print check"
      wide
      foot={
        <>
          <span class="hint">Checked against {profile.value?.printer ?? 'the printer'}’s template.</span>
          <button type="button" class="primary" onClick={() => (dialog.value = 'export')}>
            <Icon name="export" /> Export
          </button>
        </>
      }
    >
      <div class={`pf-head ${state}`}>
        <span class="pf-icon">{state === 'busy' ? <span class="busy on" /> : <Icon name={state === 'good' ? 'check' : state === 'warn' ? 'warn' : 'alert'} />}</span>
        <div>
          <b>{head[0]}</b>
          <span>{head[1]}</span>
        </div>
        {issues && (
          <div class="pf-summary">
            <span class={`pf error${counts.error ? '' : ' zero'}`}>{counts.error} must fix</span>
            <span class={`pf warn${counts.warn ? '' : ' zero'}`}>{counts.warn} to check</span>
            <span class={`pf info${counts.info ? '' : ' zero'}`}>{counts.info} {counts.info === 1 ? 'note' : 'notes'}</span>
          </div>
        )}
      </div>
      {sorted && sorted.length > 0 && (
        <ul class="issues">
          {sorted.map((i, n) => (
            <li key={n} class={`issue ${i.level}`}>
              <span class="i-icon">
                <Icon name={LEVEL_ICON[i.level]} />
              </span>
              <div>
                <div class="i-text">{i.text}</div>
                <div class="i-where">{i.where}</div>
              </div>
              {i.target && (
                <button type="button" class="i-go" onClick={() => goTo(i)}>
                  Show <Icon name="right" />
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </Modal>
  );
}

function CopyCommand({ text }: { text: string }) {
  const [done, setDone] = useState(false);
  return (
    <div class="cmd">
      <code>{text}</code>
      <button
        type="button"
        class="ghost"
        title="Copy the command"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(text);
            setDone(true);
            setTimeout(() => setDone(false), 1500);
          } catch {
            notify('Select the command and copy it with Ctrl+C.', 'error');
          }
        }}
      >
        <Icon name={done ? 'check' : 'copy'} /> {done ? 'Copied' : 'Copy'}
      </button>
    </div>
  );
}

export function ExportDialog() {
  const b = book.value;
  const p = profile.value;
  const l = layout.value;
  const busy = saving.value;
  if (!b || !p) return null;
  const open = async (mode: 'interior' | 'cover') => {
    await saveBook(b);
    markLoaded(b);
    window.open(`print.html?book=${encodeURIComponent(b.id)}&mode=${mode}&autoprint=1`, '_blank');
  };
  const name = fileName(b);
  // Outlining every glyph of a novel makes a file of hundreds of MB; keep fonts embedded for text-heavy books.
  const words = b.pages.reduce((n, e) => n + (e.type === 'flow' ? e.markdown.split(/\s+/).length : 0), 0);
  const textHeavy = words > 15000;
  const pages = l?.pages.length;
  return (
    <Modal title="Export" wide class="export">
      <div class="export-grid">
        <section class="ex-card">
          <span class="ex-icon"><Icon name="save" /></span>
          <h3>Book file</h3>
          <p class="hint">The layout and every picture at full size, in one file. It is your backup: open it from the library on any computer.</p>
          <div class="ex-actions">
            <button type="button" class="primary" disabled={!!busy} onClick={saveBookFile}>
              {busy === 'pack' ? 'Packing…' : 'Save book file'}
            </button>
          </div>
          <p class="ex-note">{lastSaved(b.id)}</p>
          <Toggle label="Remind me after many changes" value={remindBackup.value} onChange={(v) => (remindBackup.value = v)} />
        </section>
        <section class="ex-card">
          <span class="ex-icon"><Icon name="print" /></span>
          <h3>Quick proof PDF</h3>
          <p class="hint">A small PDF of the whole book, or some pages, to read and send. It is made here, with nothing to install.</p>
          <div class="ex-actions">
            <button type="button" class="primary" onClick={() => (dialog.value = 'proof')}>
              Make a proof
            </button>
          </div>
          {HOSTED ? (
            <p class="ex-note">For reading and checking, not for the printer.</p>
          ) : (
            <p class="ex-note">
              For sharp type, open the print view (<button type="button" class="link" onClick={() => open('interior')}>{pages ? `${pages} pages` : 'pages'}</button>, <button type="button" class="link" onClick={() => open('cover')}>cover</button>) and choose <b>Save as PDF</b>, margins <b>None</b>, and <b>Background graphics</b>.
            </p>
          )}
        </section>
        <section class="ex-card">
          <span class="ex-icon"><Icon name="export" /></span>
          <h3>Print-ready PDF</h3>
          <p class="hint">
            {p.output.colour} files for {p.printer}, with trim and bleed boxes and {textHeavy ? 'the fonts embedded' : 'outlined fonts'}. Save the book file, then run this in the <code>book-designer</code> folder:
          </p>
          <CopyCommand text={`npm run export -- ${name}.bookpack${HOSTED ? '.zip' : ''} --cmyk${textHeavy ? ' --keep-fonts' : ''}`} />
          <p class="ex-note">
            {textHeavy ? (
              <>
                <code>--keep-fonts</code> keeps this long book’s PDF small; leave it off if the printer insists on outlines.{' '}
              </>
            ) : null}
            Add <code>--marks</code> for crop marks, or <code>--only cover</code>. Files land in <code>out/</code>.
          </p>
        </section>
        <section class="ex-card">
          <span class="ex-icon"><Icon name="ebook" /></span>
          <h3>Ebook</h3>
          <p class="hint">
            An EPUB 3 in the same order and house style: chapter openings, drop caps, scene breaks, footnotes, a linked contents and index, and the fonts embedded. Readers set their own pages.
          </p>
          <div class="ex-actions">
            <button type="button" class="primary" disabled={!!busy} onClick={saveEpub}>
              {busy === 'epub' ? 'Writing…' : 'Save EPUB'}
            </button>
          </div>
          <p class="ex-note">Design pages become simple pages: title, copyright, dedication, parts and pictures.</p>
        </section>
        <section class="ex-card">
          <span class="ex-icon"><Icon name="words" /></span>
          <h3>Words only</h3>
          <p class="hint">All the words in one Word file, page by page, for a proofreader to mark up.</p>
          <div class="ex-actions">
            <button type="button" class="primary" disabled={!!busy} onClick={saveWords}>
              {busy === 'word' ? 'Writing…' : 'Save Word file'}
            </button>
          </div>
          <p class="ex-note">Changes made in that file do not come back by themselves. Find a place here from its page number, and change it there.</p>
        </section>
        <section class="ex-card">
          <span class="ex-icon"><Icon name="image" /></span>
          <h3>Pictures</h3>
          <p class="hint">A page, both facing pages or the cover as an image, for a post, a shop or a message.</p>
          <div class="ex-actions">
            <button type="button" class="primary" onClick={() => (dialog.value = 'pictures')}>
              Choose pages
            </button>
          </div>
          <p class="ex-note">JPG or PNG, for screens or at print size.</p>
        </section>
      </div>
    </Modal>
  );
}

type Keys = string[][];
const SHORTCUTS: { group: string; items: [Keys | string, string][] }[] = [
  {
    group: 'Editing',
    items: [
      ['Double-click', 'Edit text, crop a picture or open a chapter'],
      [[['Del'], ['Backspace']], 'Delete the selection'],
      [[['←', '→', '↑', '↓']], 'Nudge 0.5 mm, or 5 mm with Shift'],
      [[[MOD, 'Z'], [MOD, 'Shift', 'Z']], 'Undo, redo'],
      [[[MOD, 'D']], 'Duplicate'],
      [[[MOD, 'C'], [MOD, 'V']], 'Copy, paste, also between pages'],
      [[[MOD, 'Alt', 'C'], [MOD, 'Alt', 'V']], 'Copy a look, paste it: colours, type and frame'],
      [[[MOD, 'G'], [MOD, 'Shift', 'G']], 'Group, ungroup'],
      [[[MOD, 'A']], 'Select everything on the page'],
      [[['['], [']']], 'Send backward, bring forward (Shift: to the back or front)'],
      [[['Esc']], 'Stop editing, cropping or selecting, or close a dialog'],
    ],
  },
  {
    group: 'With the mouse',
    items: [
      ['Drag on the page', 'Choose everything the box touches, when it starts on the background'],
      [['Shift click'].map((k) => [k]), 'Add an item to those chosen, or take it out'],
      [[MOD + ' click'].map((k) => [k]), 'Choose one item inside a group'],
      [[['Alt']], 'While dragging: no snapping'],
      [[['Shift']], 'While resizing: keep proportions. While rotating: 15° steps. While dragging a box: add to those chosen'],
      ['Wheel while cropping', 'Zoom the picture'],
    ],
  },
  {
    group: 'Moving around',
    items: [
      [[[MOD, 'K'], ['/']], 'Search: go to a page or do anything by name'],
      [[[MOD, 'F']], 'Find and replace in the whole book'],
      [[['O']], 'See all pages'],
      [[['R']], 'Read the book, full screen'],
      [[['N']], 'Pin a note to this page'],
      [[[MOD, 'S']], 'Saved versions'],
      [[['Page Up'], ['Page Down']], 'Previous, next spread'],
      [[['Home'], ['End']], 'First, last spread'],
      [[[MOD, '+'], [MOD, '−']], 'Zoom in, out (or ' + MOD + ' + wheel)'],
      [[[MOD, '0'], [MOD, '1']], 'Fit the spread, actual size'],
      [[['G']], 'Show or hide guides'],
      [[['L']], 'Rulers, and your own lines'],
      [[['P']], 'Preview as printed'],
      [[['?']], 'This list'],
    ],
  },
];

export function ShortcutsDialog() {
  return (
    <Modal title="Keyboard & mouse" class="keys-modal">
      {SHORTCUTS.map((g) => (
        <section class="keys-group">
          <h3>{g.group}</h3>
          <dl class="keys">
            {g.items.map(([k, v]) => (
              <>
                <dt>
                  {typeof k === 'string'
                    ? k
                    : k.map((combo, i) => (
                        <>
                          {i > 0 && <span class="k-or">/</span>}
                          {combo.map((key) => (
                            <kbd>{key}</kbd>
                          ))}
                        </>
                      ))}
                </dt>
                <dd>{v}</dd>
              </>
            ))}
          </dl>
        </section>
      ))}
    </Modal>
  );
}
