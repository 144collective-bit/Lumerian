import { get as idbGet } from 'idb-keyval';
import { useEffect, useRef, useState } from 'preact/hooks';
import { uid } from '../model/defaults';
import { migrate } from '../model/migrate';
import { sizePresets } from '../profiles';
import { blankBook, starterBook } from '../sample/starter';
import { unpackBook } from '../store/bundle';
import { deleteBook, listBooks, loadBook, saveBook, type BookSummary } from '../store/db';
import { Icon } from './controls';
import { ImportEpubDialog } from './ImportEpub';

const open = (id: string) => (location.hash = `#/book/${id}`);

function when(t: number) {
  const d = (Date.now() - t) / 1000;
  if (d < 60) return 'just now';
  if (d < 3600) return `${Math.round(d / 60)} min ago`;
  if (d < 86400) return `${Math.round(d / 3600)} h ago`;
  return new Date(t).toLocaleDateString();
}

function NewBookDialog({ onClose }: { onClose: () => void }) {
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [size, setSize] = useState(0);
  const [kind, setKind] = useState<'starter' | 'blank'>('starter');
  const [progress, setProgress] = useState<string | null>(null);
  const preset = sizePresets[size];
  const create = async () => {
    const o = { title: title.trim() || 'Untitled Book', author: author.trim(), profileId: preset.profileId, customTrim: preset.trim };
    setProgress('Setting up…');
    try {
      const b = kind === 'starter' ? await starterBook(o, setProgress) : blankBook(o);
      await saveBook(b);
      open(b.id);
    } catch (err) {
      setProgress(`Could not create the book: ${(err as Error).message}`);
    }
  };
  return (
    <div class="modal-back" onClick={() => !progress && onClose()}>
      <form
        class="modal"
        onClick={(e) => e.stopPropagation()}
        onSubmit={(e) => {
          e.preventDefault();
          create();
        }}
      >
        <header>
          <h2>New book</h2>
          <button type="button" class="x" onClick={onClose} disabled={!!progress}>
            ×
          </button>
        </header>
        <div class="modal-body">
          <label class="field">
            <span>Title</span>
            <input autoFocus value={title} placeholder="Untitled Book" onInput={(e) => setTitle(e.currentTarget.value)} />
          </label>
          <label class="field">
            <span>Author</span>
            <input value={author} onInput={(e) => setAuthor(e.currentTarget.value)} />
          </label>
          <div class="field">
            <span>Size</span>
            <div class="size-list">
              {sizePresets.map((s, i) => {
                const t = s.trim ?? { w: 210, h: 297 };
                const k = 34 / Math.max(t.w, t.h);
                return (
                  <label key={s.label} class={`size${i === size ? ' on' : ''}`}>
                    <input type="radio" name="size" checked={i === size} onChange={() => setSize(i)} />
                    <span class="size-box">
                      <span class="size-shape" style={{ width: `${t.w * k}px`, height: `${t.h * k}px` }} />
                    </span>
                    <span class="size-text">
                      <b>{s.label}</b>
                      <small class={s.verified ? 'ok' : 'warn'}>{s.verified ? '✓ ' : ''}{s.note}</small>
                    </span>
                  </label>
                );
              })}
            </div>
          </div>
          <div class="field">
            <span>Start with</span>
            <div class="kind-pick">
              <button type="button" class={kind === 'starter' ? 'on' : ''} onClick={() => setKind('starter')}>
                <b>Illustrated sample</b>
                <small>A finished 12-page sample with pictures, spreads, chapters and a wrap cover to edit or learn from.</small>
              </button>
              <button type="button" class={kind === 'blank' ? 'on' : ''} onClick={() => setKind('blank')}>
                <b>Blank book</b>
                <small>Title page, copyright page, one picture page and a cover.</small>
              </button>
            </div>
          </div>
        </div>
        <footer class="modal-foot">
          <span class="hint">{progress}</span>
          <button type="submit" class="primary" disabled={!!progress}>
            Create book
          </button>
        </footer>
      </form>
    </div>
  );
}

export function Library() {
  const [books, setBooks] = useState<BookSummary[] | null>(null);
  const [creating, setCreating] = useState(false);
  const [formatting, setFormatting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const file = useRef<HTMLInputElement>(null);

  const refresh = async () => setBooks(await listBooks());
  useEffect(() => {
    (async () => {
      // Bring a first-version project across once.
      const old = await idbGet('book-designer:project');
      if (old && !(await idbGet('book-designer:migrated'))) {
        const b = { ...migrate(old), id: uid('b'), updated: Date.now() };
        await saveBook(b);
        const { set } = await import('idb-keyval');
        await set('book-designer:migrated', b.id);
      }
      refresh();
    })();
  }, []);

  const importFile = async (f: File) => {
    setError(null);
    if (/\.epub$/i.test(f.name)) {
      setFormatting(true);
      return;
    }
    try {
      const b = await unpackBook(f);
      await saveBook(b);
      open(b.id);
    } catch (err) {
      setError(`Could not open “${f.name}”: ${(err as Error).message}`);
    }
  };

  const duplicate = async (id: string) => {
    const b = await loadBook(id);
    if (!b) return;
    await saveBook({ ...b, id: uid('b'), meta: { ...b.meta, title: `${b.meta.title} (copy)` }, updated: Date.now() });
    refresh();
  };

  const remove = async (s: BookSummary) => {
    if (!confirm(`Delete “${s.title || 'Untitled'}”? Pictures only this book uses are deleted too. This cannot be undone.`)) return;
    await deleteBook(s.id);
    refresh();
  };

  return (
    <div
      class="library"
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        const f = e.dataTransfer?.files[0];
        if (f) importFile(f);
      }}
    >
      <header class="lib-head">
        <div>
          <h1>Book Designer</h1>
          <p>Full-colour illustrated books, ready for print.</p>
        </div>
        <div class="lib-actions">
          <button type="button" onClick={() => file.current?.click()}>
            Open book file…
          </button>
          <button type="button" onClick={() => setFormatting(true)} title="Turn an ebook into a print book in a house style">
            <Icon name="book" /> Format an EPUB…
          </button>
          <button type="button" class="primary" onClick={() => setCreating(true)}>
            <Icon name="plus" /> New book
          </button>
          <input ref={file} type="file" accept=".bookpack,.zip,.json,.epub,application/zip,application/json,application/epub+zip" hidden onChange={(e) => {
            const f = e.currentTarget.files?.[0];
            if (f) importFile(f);
            e.currentTarget.value = '';
          }} />
        </div>
      </header>
      {error && <p class="warn-box">{error}</p>}
      {books === null ? (
        <p class="hint">Loading…</p>
      ) : (
        <div class="shelf">
          <button type="button" class="book-card new" onClick={() => setCreating(true)}>
            <span class="plus">+</span>
            <span>New book</span>
          </button>
          <button type="button" class="book-card new" onClick={() => setFormatting(true)}>
            <span class="plus">❦</span>
            <span>Format an EPUB</span>
          </button>
          {books.map((s) => {
            const t = s.customTrim ?? { w: 210, h: 297 };
            return (
              <div class="book-card" key={s.id}>
                <button type="button" class="cover-art" style={{ background: s.cover, aspectRatio: `${t.w} / ${t.h}` }} onClick={() => open(s.id)} title="Open">
                  <span class="ct">{s.title || 'Untitled'}</span>
                  {s.author && <span class="ca">{s.author}</span>}
                </button>
                <div class="card-meta">
                  <b>{s.title || 'Untitled'}</b>
                  <small>
                    {t.w}×{t.h} mm · edited {when(s.updated)}
                  </small>
                </div>
                <div class="card-tools">
                  <button type="button" class="ghost" title="Duplicate" onClick={() => duplicate(s.id)}>
                    <Icon name="copy" />
                  </button>
                  <button type="button" class="ghost danger" title="Delete" onClick={() => remove(s)}>
                    <Icon name="trash" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
      <p class="hint lib-foot">Books are saved in this browser. Use Export → Save book file to back one up or move it to another computer.</p>
      {creating && <NewBookDialog onClose={() => setCreating(false)} />}
      {formatting && <ImportEpubDialog onClose={() => setFormatting(false)} />}
    </div>
  );
}
