import { useRef, useState } from 'preact/hooks';
import { assetUrl } from '../render/assets';
import { book, checkpoint, entryById, layout, notify, update } from '../store/state';
import { Icon, Toggle } from './controls';
import { dialog, flowEditor } from './ui';
import { CloseX } from './dialogs';
import { parseNotes } from '../model/notes';
import { addIndexSection, findStrings, indexTerms, newTerm } from '../model/indexing';

/** Side drawer for writing a flowing text chapter in Markdown. */
export function FlowEditor() {
  const id = flowEditor.value;
  const b = book.value;
  const entry = entryById(id);
  const ta = useRef<HTMLTextAreaElement>(null);
  const file = useRef<HTMLInputElement>(null);
  const [picking, setPicking] = useState(false);
  if (!b || !entry || entry.type !== 'flow') return null;
  const pages = layout.value?.flows[entry.id]?.count ?? 0;
  const words = entry.markdown.split(/\s+/).filter((w) => /\w/.test(w)).length;

  const setMd = (md: string, coalesce = true) => update((d) => {
    const e = d.pages.find((p) => p.id === entry.id);
    if (e?.type === 'flow') e.markdown = md;
  }, coalesce ? { coalesce: `md:${entry.id}` } : {});

  /** Wrap the selection, or put a line prefix on each selected line. */
  const apply = (kind: 'bold' | 'italic' | 'h2' | 'h3' | 'quote' | 'break' | 'list', ) => {
    const t = ta.current;
    if (!t) return;
    const { selectionStart: s, selectionEnd: e, value: v } = t;
    let next = v;
    let caret = [s, e];
    if (kind === 'bold' || kind === 'italic') {
      const mark = kind === 'bold' ? '**' : '*';
      const sel = v.slice(s, e) || (kind === 'bold' ? 'bold text' : 'italic text');
      next = v.slice(0, s) + mark + sel + mark + v.slice(e);
      caret = [s + mark.length, s + mark.length + sel.length];
    } else if (kind === 'break') {
      const ins = `${s && v[s - 1] !== '\n' ? '\n' : ''}\n---\n\n`;
      next = v.slice(0, s) + ins + v.slice(e);
      caret = [s + ins.length, s + ins.length];
    } else {
      const prefix = { h2: '## ', h3: '### ', quote: '> ', list: '- ' }[kind];
      const ls = v.lastIndexOf('\n', s - 1) + 1;
      const block = v.slice(ls, e);
      const lines = block.split('\n').map((l) => (l.startsWith(prefix) ? l.slice(prefix.length) : prefix + l.replace(/^(#{1,6} |> |- )/, '')));
      next = v.slice(0, ls) + lines.join('\n') + v.slice(e);
      caret = [ls, ls + lines.join('\n').length];
    }
    checkpoint();
    setMd(next, false);
    requestAnimationFrame(() => {
      t.focus();
      t.setSelectionRange(caret[0], caret[1]);
    });
  };

  /** A note reference at the caret, and its note at the end of the chapter, ready to type. */
  const insertNote = () => {
    const t = ta.current;
    const v = entry.markdown;
    const at = t ? t.selectionEnd : v.length;
    const used = new Set([...parseNotes(v).defs.keys(), ...[...v.matchAll(/\[\^([^\]\s]+)\]/g)].map((m) => m[1])]);
    let k = 1;
    while (used.has(String(k))) k++;
    // After the word, before any punctuation that follows it.
    let pos = at;
    while (pos < v.length && /[.,;:!?’”)]/.test(v[pos])) pos++;
    const ref = `[^${k}]`;
    const body = v.slice(0, pos) + ref + v.slice(pos);
    const def = `[^${k}]: `;
    const next = `${body.trimEnd()}\n\n${def}`;
    checkpoint();
    setMd(next, false);
    requestAnimationFrame(() => {
      if (!t) return;
      t.focus();
      t.setSelectionRange(next.length, next.length);
      t.scrollTop = t.scrollHeight;
    });
  };

  /** The selected words as an index term. */
  const indexSelection = () => {
    const t = ta.current;
    const sel = t ? t.value.slice(t.selectionStart, t.selectionEnd).replace(/[*_[\]#>]/g, '').replace(/\s+/g, ' ').trim().replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}.]+$/gu, '') : '';
    if (!sel || sel.length > 80) return notify('Select a word or name in the text first, then click Index.', 'error');
    const have = indexTerms(b).find((x) => findStrings(x).some((f) => f.toLowerCase() === sel.toLowerCase()));
    if (have) return notify(`“${sel}” is in the index already.`);
    update((d) => {
      d.index ??= { terms: [] };
      d.index.terms.unshift(newTerm({ heading: sel }));
      addIndexSection(d);
    });
    notify(`“${sel}” added to the index. Book tab → Index to add subentries or cross-references.`, 'ok');
  };

  const insertImage = (assetId: string) => {
    const t = ta.current;
    const a = b.assets[assetId];
    const v = entry.markdown;
    const s = t?.selectionStart ?? v.length;
    const ins = `\n\n![${a?.name.replace(/\.[^.]+$/, '').replace(/[[\]]/g, '') ?? 'Caption'}](asset:${assetId})\n\n`;
    checkpoint();
    setMd(v.slice(0, s) + ins + v.slice(s), false);
    setPicking(false);
  };

  const importFile = async (f: File) => {
    const text = await f.text();
    checkpoint();
    setMd(entry.markdown.trim() ? `${entry.markdown.trimEnd()}\n\n${text}` : text, false);
  };

  const set = <K extends 'title' | 'label' | 'showTitle' | 'startOnRight' | 'dropCap' | 'inToc'>(k: K, v: (typeof entry)[K]) =>
    update((d) => {
      const e = d.pages.find((p) => p.id === entry.id);
      if (e?.type === 'flow') (e as any)[k] = v;
    }, { coalesce: `flow:${k}:${entry.id}` });

  const assets = Object.values(b.assets);
  return (
    <aside class="flow-drawer">
      <header>
        <div class="fd-title">
          <input class="label-in" placeholder="Label (e.g. Chapter One)" value={entry.label} onInput={(e) => set('label', e.currentTarget.value)} />
          <input class="title-in" placeholder="Chapter title" value={entry.title} onInput={(e) => set('title', e.currentTarget.value)} />
        </div>
        <CloseX onClick={() => (flowEditor.value = null)} />
      </header>
      {!entry.generated && (
      <div class="fd-tools">
        <span class="fd-group">
          <button type="button" class="ghost tt-b" title="Bold (Ctrl+B)" onClick={() => apply('bold')}><b>B</b></button>
          <button type="button" class="ghost tt-i" title="Italic (Ctrl+I)" onClick={() => apply('italic')}><i>I</i></button>
        </span>
        <span class="fd-group">
          <button type="button" class="ghost" title="Section heading" onClick={() => apply('h2')}>H2</button>
          <button type="button" class="ghost" title="Small heading" onClick={() => apply('h3')}>H3</button>
          <button type="button" class="ghost fd-glyph" title="Quotation" onClick={() => apply('quote')}>“</button>
          <button type="button" class="ghost" title="List" onClick={() => apply('list')}><Icon name="list" /></button>
          <button type="button" class="ghost fd-glyph" title="Scene break" onClick={() => apply('break')}>⁂</button>
        </span>
        <span class="fd-group">
          <button type="button" class="ghost" title="Footnote: a number here and the note at the end of the chapter, ready to type" onClick={insertNote}>
            <sup class="fd-sup">1</sup> Note
          </button>
          <button type="button" class="ghost" title="Add the selected words to the index" onClick={indexSelection}>
            <Icon name="tag" /> Index
          </button>
          <button type="button" title="Insert a picture from the library" class={`ghost${picking ? ' on' : ''}`} onClick={() => setPicking(!picking)}>
            <Icon name="image" /> Picture
          </button>
        </span>
        <span class="spacer" />
        <button type="button" class="ghost" title="Import text from a .md or .txt file" aria-label="Import text" onClick={() => file.current?.click()}><Icon name="file" /></button>
        <input ref={file} type="file" accept=".md,.markdown,.txt,text/plain,text/markdown" hidden onChange={(e) => {
          const f = e.currentTarget.files?.[0];
          if (f) importFile(f);
          e.currentTarget.value = '';
        }} />
      </div>
      )}
      {picking && (
        <div class="fd-pick">
          {assets.length ? (
            assets.map((a) => (
              <button type="button" key={a.id} title={a.name} onClick={() => insertImage(a.id)}>
                <img src={assetUrl(a.id, 'preview')} alt="" />
              </button>
            ))
          ) : (
            <p class="hint">Upload pictures in the Images tab first.</p>
          )}
        </div>
      )}
      {entry.generated === 'endnotes' ? (
        <div class="fd-generated">
          <p>
            <b>Made from your notes.</b> This section gathers the long notes from every chapter, under the chapter they belong to, and keeps itself up to date.
          </p>
          <p>To change a note, edit it in its chapter. To change what counts as long, or to set every note at the foot of the page, use Notes in the Book tab.</p>
        </div>
      ) : entry.generated === 'index' ? (
        <div class="fd-generated">
          <p>
            <b>Made from your index terms.</b> The designer finds each term in the text and prints its page numbers here, in two columns, and keeps them up to date as the pages move.
          </p>
          <p>
            To add a term, select it in a chapter and click Index, or open the index list.
          </p>
          <button type="button" onClick={() => (dialog.value = 'index')}>Edit the index…</button>
        </div>
      ) : (
      <textarea
        ref={ta}
        spellcheck
        value={entry.markdown}
        placeholder={'Start writing…\n\nA blank line starts a new paragraph.\n## Heading for a section\n> A quotation\n---  for a scene break'}
        onInput={(e) => setMd(e.currentTarget.value)}
        onKeyDown={(e) => {
          if ((e.ctrlKey || e.metaKey) && (e.key === 'b' || e.key === 'i')) {
            e.preventDefault();
            apply(e.key === 'b' ? 'bold' : 'italic');
          }
          if (e.key === 'Escape') flowEditor.value = null;
          e.stopPropagation();
        }}
      />
      )}
      <footer>
        <div class="fd-opts">
          <Toggle label="Show title" value={entry.showTitle} onChange={(v) => set('showTitle', v)} />
          <Toggle label="Drop cap" value={entry.dropCap} onChange={(v) => set('dropCap', v)} />
          <Toggle label="Start on right" value={entry.startOnRight} onChange={(v) => set('startOnRight', v)} />
          <Toggle label="In contents" value={entry.inToc} onChange={(v) => set('inToc', v)} />
        </div>
        <span class="fd-count">
          {words.toLocaleString()} words · {pages} {pages === 1 ? 'page' : 'pages'}
        </span>
      </footer>
    </aside>
  );
}
