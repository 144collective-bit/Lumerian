import { useEffect, useLayoutEffect, useRef } from 'preact/hooks';
import type { Hit } from '../../model/find';
import { book, layout } from '../../store/state';
import { chosenHit, finding, findOptions, goToHit, hits, replaceEvery, replaceHit } from '../finding';
import { Icon, Toggle } from '../controls';
import { ask } from '../ui';

const SHOWN = 400;
const KIND: Partial<Record<Hit['kind'], string>> = { contents: 'name in the contents', title: 'chapter title', label: 'chapter label' };

export function FindPanel() {
  const b = book.value, l = layout.value, list = hits.value, at = chosenHit.value, { words, by } = finding.value;
  const input = useRef<HTMLInputElement>(null), rows = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => input.current?.select(), []);
  useEffect(() => rows.current?.querySelector('.on')?.scrollIntoView({ block: 'nearest' }), [at]);
  if (!b) return null;
  const look = (patch: Partial<typeof finding.value>) => {
    finding.value = { ...finding.value, ...patch };
    if ('words' in patch) chosenHit.value = -1;
  };
  const where = (scope: string) => {
    if (scope === 'cover') return 'Cover';
    const first = l?.firstPage[scope], e = b.pages.find((p) => p.id === scope);
    return e?.type === 'flow' ? e.title || 'Chapter' : first === undefined ? 'Page' : `Page ${first + 1}`;
  };
  const places = new Set(list.map((h) => h.scope)).size;
  return (
    <div class="panel-body find-panel">
      <form
        class="find-form"
        onSubmit={(e) => {
          e.preventDefault();
          goToHit(at + 1);
        }}
      >
        <input
          ref={input}
          type="search"
          value={words}
          placeholder="Find in the book"
          aria-label="Find in the book"
          onInput={(e) => look({ words: e.currentTarget.value })}
          onKeyDown={(e) => {
            if (e.key !== 'Enter' || !e.shiftKey) return;
            e.preventDefault();
            goToHit(at - 1);
          }}
        />
        <input type="text" value={by} placeholder="Replace with" aria-label="Replace with" onInput={(e) => look({ by: e.currentTarget.value })} />
        <div class="toggles">
          <Toggle label="Match case" value={findOptions.value.matchCase} onChange={(matchCase) => ((findOptions.value = { ...findOptions.value, matchCase }), (chosenHit.value = -1))} />
          <Toggle label="Whole words" value={findOptions.value.wholeWord} onChange={(wholeWord) => ((findOptions.value = { ...findOptions.value, wholeWord }), (chosenHit.value = -1))} />
        </div>
        <div class="find-acts">
          <button type="button" disabled={!list.length} onClick={replaceHit} title={at < 0 ? 'Show the first match, then replace it' : 'Replace this match and show the next'}>
            Replace
          </button>
          <button
            type="button"
            disabled={!list.length}
            onClick={async () => {
              if (by.trim() || (await ask(`Take out “${words}” in all ${list.length} places? Undo puts it back.`, 'Take it out', true))) replaceEvery();
            }}
          >
            Replace all
          </button>
          <span class="spacer" />
          <button type="button" class="ghost" disabled={!list.length} onClick={() => goToHit(at < 0 ? -1 : at - 1)} title="Previous match (Shift+Enter)">
            <Icon name="up" />
          </button>
          <button type="button" class="ghost" disabled={!list.length} onClick={() => goToHit(at + 1)} title="Next match (Enter)">
            <Icon name="down" />
          </button>
        </div>
      </form>
      <p class="hint pad" role="status">
        {!words.trim()
          ? 'Looks through every page, chapter, contents entry and the cover.'
          : !list.length
            ? `“${words}” is not in the book.`
            : `${at >= 0 ? `${at + 1} of ` : ''}${list.length.toLocaleString()} ${list.length === 1 ? 'match' : 'matches'} in ${places} ${places === 1 ? 'place' : 'places'}`}
      </p>
      <div class="hits" ref={rows}>
        {list.slice(0, SHOWN).map((h, i) => (
          <>
            {(i === 0 || list[i - 1].scope !== h.scope) && <h4>{where(h.scope)}</h4>}
            <button type="button" class={`hit${i === at ? ' on' : ''}`} onClick={() => goToHit(i)}>
              <span>
                {h.before.length > 22 ? `…${h.before.slice(-22)}` : h.before}
                <mark>{h.match}</mark>
                {h.after}
              </span>
              {KIND[h.kind] && <small>{KIND[h.kind]}</small>}
            </button>
          </>
        ))}
        {list.length > SHOWN && <p class="hint">The first {SHOWN} are listed. Next goes through them all.</p>}
      </div>
    </div>
  );
}
