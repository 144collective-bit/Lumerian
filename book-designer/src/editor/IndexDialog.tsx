import { useMemo, useState } from 'preact/hooks';
import { addIndexSection, compareTerms, findStrings, indexSection, indexTerms, locators, newTerm, removeIndexSection, suggestNames, termsFromLines } from '../model/indexing';
import type { IndexTerm } from '../model/types';
import { book, goToEntry, layout, notify, update } from '../store/state';
import { Modal } from './dialogs';
import { Icon } from './controls';
import { dialog } from './ui';

/** Most page references a heading should carry before it is broken into subentries (Chicago 16.124). */
export const MANY_REFS = 25;

/**
 * The index: a list of terms the designer finds in the text, each a heading
 * or a subentry, with the words to look for and its cross-references. Page
 * numbers come from the layout and update as the book changes.
 */
export function IndexDialog() {
  const b = book.value;
  const l = layout.value;
  const [filter, setFilter] = useState('');
  const [panel, setPanel] = useState<null | 'suggest' | 'paste'>(null);
  const [paste, setPaste] = useState('');
  const suggestions = useMemo(() => (b && panel === 'suggest' ? suggestNames(b) : []), [panel, b?.index, b?.pages]);
  // Alphabetical, as the index reads, with new blank terms on top. Sorted when terms come and go, not while one is typed.
  const count = b ? indexTerms(b).length : 0;
  const order = useMemo(() => {
    const list = b ? [...indexTerms(b)] : [];
    list.sort((x, y) => (x.heading.trim() ? 1 : 0) - (y.heading.trim() ? 1 : 0) || compareTerms(x.heading, y.heading) || compareTerms(x.sub ?? '', y.sub ?? ''));
    return new Map(list.map((t, i) => [t.id, i]));
  }, [count]);
  if (!b) return null;
  const terms = [...indexTerms(b)].sort((x, y) => (order.get(x.id) ?? -1) - (order.get(y.id) ?? -1));
  const section = indexSection(b);
  const ixPages = section ? (l?.flows[section.id]?.count ?? 0) : 0;
  const ixFirst = section ? l?.firstPage[section.id] : undefined;

  const edit = (id: string, patch: Partial<IndexTerm>, field: string) =>
    update(
      (d) => {
        const t = d.index?.terms.find((x) => x.id === id);
        if (t) Object.assign(t, patch);
      },
      { coalesce: `ix:${id}:${field}` },
    );
  const add = (list: IndexTerm[]) => {
    if (!list.length) return;
    update((d) => {
      d.index ??= { terms: [] };
      d.index.terms.unshift(...list);
      addIndexSection(d);
    });
  };
  const remove = (id: string) => update((d) => void (d.index && (d.index.terms = d.index.terms.filter((t) => t.id !== id))));

  const q = filter.trim().toLowerCase();
  const shown = q ? terms.filter((t) => `${t.heading} ${t.sub ?? ''} ${t.find.join(' ')}`.toLowerCase().includes(q)) : terms;
  const notFound = terms.filter((t) => !t.see && findStrings(t).length && l?.index && !(l.index[t.id]?.length)).length;

  return (
    <Modal
      title="Index"
      wide
      foot={
        <>
          <span class="hint">
            {terms.length ? `${terms.length} term${terms.length === 1 ? '' : 's'}` : 'No terms yet'}
            {section && ixPages ? ` · the index takes ${ixPages} page${ixPages === 1 ? '' : 's'} from page ${l?.labels[ixFirst!] ?? (ixFirst ?? 0) + 1}` : ''}
            {notFound ? ` · ${notFound} not found in the text` : ''}
          </span>
          <span class="spacer" />
          {section && ixPages > 0 && (
            <button
              type="button"
              onClick={() => {
                dialog.value = null;
                goToEntry(section.id);
              }}
            >
              Show the index
            </button>
          )}
          <button type="button" class="primary" onClick={() => (dialog.value = null)}>
            Done
          </button>
        </>
      }
    >
      <p class="hint ix-intro">
        Each term is found wherever its words appear in the text, and the index lists those pages, joining runs into ranges (45–48). A search with a capital letter matches that capital (“Rat”, not “rat”); one in lower case matches either. Plurals and possessives are found too.
      </p>
      <div class="ix-bar">
        <button type="button" onClick={() => add([newTerm({ heading: 'New term' })])}>
          + Term
        </button>
        <button type="button" class={panel === 'suggest' ? 'on' : ''} onClick={() => setPanel(panel === 'suggest' ? null : 'suggest')} title="Names that turn up again and again in the text">
          Suggest names
        </button>
        <button type="button" class={panel === 'paste' ? 'on' : ''} onClick={() => setPanel(panel === 'paste' ? null : 'paste')}>
          Add a list…
        </button>
        <span class="spacer" />
        <input class="ix-filter" type="search" placeholder="Filter terms" value={filter} onInput={(e) => setFilter(e.currentTarget.value)} />
        <label class="ix-print" title="Print the index as a section at the back of the book">
          <input type="checkbox" checked={Boolean(section)} onChange={(e) => update((d) => void (e.currentTarget.checked ? addIndexSection(d) : removeIndexSection(d)))} /> Index section in the book
        </label>
      </div>

      {panel === 'suggest' && (
        <div class="ix-panel">
          {suggestions.length ? (
            <>
              <p class="hint">Click a name to add it. The number is how often it appears.</p>
              <div class="ix-chips">
                {suggestions.map((s) => (
                  <button type="button" key={s.name} onClick={() => add([newTerm({ heading: s.name })])}>
                    {s.name} <small>{s.count}</small>
                  </button>
                ))}
              </div>
              <button type="button" onClick={() => add(suggestions.map((s) => newTerm({ heading: s.name })))}>
                Add all {suggestions.length}
              </button>
            </>
          ) : (
            <p class="hint">No more names stand out: every name used three times or more is in the index already.</p>
          )}
        </div>
      )}
      {panel === 'paste' && (
        <div class="ix-panel">
          <p class="hint">One term a line. “Heading &gt; subentry” for a subentry, e.g. “Toad &gt; and motorcars”.</p>
          <textarea rows={5} value={paste} onInput={(e) => setPaste(e.currentTarget.value)} placeholder={'Badger, Mr.\nToad\nToad > and motorcars\nWild Wood'} />
          <button
            type="button"
            disabled={!paste.trim()}
            onClick={() => {
              const list = termsFromLines(paste);
              add(list);
              setPaste('');
              setPanel(null);
              notify(`${list.length} term${list.length === 1 ? '' : 's'} added`, 'ok');
            }}
          >
            Add these
          </button>
        </div>
      )}

      {terms.length > 0 ? (
        <div class="ix-table">
          <div class="ix-row ix-headrow">
            <span>Heading</span>
            <span>Subentry</span>
            <span title="Words to find, separated by commas. Empty: the subentry, or else the heading">Find</span>
            <span>Cross-reference</span>
            <span>Pages</span>
            <span />
          </div>
          {shown.map((t) => (
            <TermRow key={t.id} t={t} hits={l?.index?.[t.id]} onEdit={(p, f) => edit(t.id, p, f)} onRemove={() => remove(t.id)} />
          ))}
        </div>
      ) : (
        <p class="ix-empty">Add terms by hand, from the names the book uses most, or from a list. Select words in a chapter’s text and click Index to add them from there.</p>
      )}
    </Modal>
  );
}

function TermRow({ t, hits, onEdit, onRemove }: { t: IndexTerm; hits?: Parameters<typeof locators>[0]; onEdit: (p: Partial<IndexTerm>, field: string) => void; onRemove: () => void }) {
  const kind = t.see !== undefined ? 'see' : 'also';
  const locs = hits ? locators(hits) : null;
  const finds = findStrings(t);
  const pages = t.see?.trim() ? (
    <span class="hint">→ <em>See</em> {t.see}</span>
  ) : !locs ? (
    <span class="hint">…</span>
  ) : locs.length ? (
    <span title={locs.map((x) => x.text).join(', ')} class={locs.length > MANY_REFS ? 'ix-many' : ''}>
      {locs.slice(0, 6).map((x) => x.text).join(', ')}
      {locs.length > 6 ? ` … (${locs.length})` : ''}
    </span>
  ) : (
    <span class="ix-none">{finds.length ? 'not found' : 'nothing to find'}</span>
  );
  return (
    <div class="ix-row">
      <input value={t.heading} onInput={(e) => onEdit({ heading: e.currentTarget.value }, 'h')} placeholder="Heading" />
      <input value={t.sub ?? ''} onInput={(e) => onEdit({ sub: e.currentTarget.value || undefined }, 's')} placeholder="—" />
      <input value={t.find.join(', ')} onInput={(e) => onEdit({ find: e.currentTarget.value.split(',').map((x) => x.trim()).filter(Boolean) }, 'f')} placeholder={finds.join(', ') || '—'} />
      <span class="ix-xref">
        <select
          value={kind}
          disabled={Boolean(t.sub)}
          onChange={(e) => {
            const text = (kind === 'see' ? t.see : t.seeAlso) ?? '';
            onEdit(e.currentTarget.value === 'see' ? { see: text, seeAlso: undefined } : { seeAlso: text || undefined, see: undefined }, 'k');
          }}
        >
          <option value="also">see also</option>
          <option value="see">see</option>
        </select>
        <input
          value={(kind === 'see' ? t.see : t.seeAlso) ?? ''}
          disabled={Boolean(t.sub)}
          placeholder={t.sub ? '' : 'Other; headings'}
          onInput={(e) => onEdit(kind === 'see' ? { see: e.currentTarget.value } : { seeAlso: e.currentTarget.value || undefined }, 'x')}
        />
      </span>
      <span class="ix-pages">{pages}</span>
      <button type="button" class="ghost ix-del" title="Remove this term" onClick={onRemove}>
        <Icon name="close" />
      </button>
    </div>
  );
}
