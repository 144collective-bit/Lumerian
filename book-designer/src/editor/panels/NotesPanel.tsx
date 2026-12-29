import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import type { Pin } from '../../model/types';
import { book, goToEntry, goToPage, layout, view } from '../../store/state';
import { addPin, deletePin, pinPage, setPin } from '../actions';
import { Icon, Toggle } from '../controls';
import { activePin } from '../ui';

/** A page's notes in the order they are read, with their numbers (Canvas draws the same numbers on the page). */
export const pinsOn = (pins: readonly Pin[] | undefined, on: string) => (pins ?? []).filter((n) => n.on === on);

export function goToPin(n: Pin) {
  activePin.value = n.id;
  const page = pinPage(n);
  if (n.on === 'cover') view.value = { kind: 'cover' };
  else if (page !== null) {
    goToEntry(n.on);
    goToPage(page);
  }
}

function Note({ n, number }: { n: Pin; number: number }) {
  const area = useRef<HTMLTextAreaElement>(null), box = useRef<HTMLLIElement>(null), on = activePin.value === n.id;
  const page = pinPage(n);
  useLayoutEffect(() => {
    if (!on) return;
    box.current?.scrollIntoView({ block: 'nearest' });
    if (!n.text) area.current?.focus();
  }, [on]);
  const fit = () => {
    const a = area.current;
    if (!a) return;
    a.style.height = 'auto';
    a.style.height = `${a.scrollHeight + 2}px`;
  };
  useEffect(fit, [n.text]);
  return (
    <li ref={box} class={`note${on ? ' on' : ''}${n.done ? ' done' : ''}`}>
      <input type="checkbox" checked={Boolean(n.done)} aria-label={n.done ? 'Not done after all' : 'Done'} title={n.done ? 'Not done after all' : 'Tick off'} onChange={(e) => setPin(n.id, (q) => void (q.done = e.currentTarget.checked))} />
      <div class="note-body">
        <textarea ref={area} rows={1} value={n.text} placeholder="Write a note" aria-label="Note" onFocus={() => activePin.value !== n.id && goToPin(n)} onInput={(e) => setPin(n.id, (q) => void (q.text = e.currentTarget.value), `pin:${n.id}`)} />
        <button type="button" class="link" onClick={() => goToPin(n)}>
          <i class="pin-dot">{number}</i>
          {page === null ? 'Cover' : `Page ${page + 1}`}
        </button>
      </div>
      <button type="button" class="ghost note-del" title="Delete note" onClick={() => deletePin(n.id)}>
        <Icon name="trash" />
      </button>
    </li>
  );
}

export function NotesPanel() {
  const b = book.value, [showDone, setShowDone] = useState(true);
  if (!b || !layout.value) return null;
  // a page can go with its notes still in a book opened from an older copy
  const pins = (b.pins ?? []).filter((n) => n.on === 'cover' || b.pages.some((p) => p.id === n.on));
  const order = (n: Pin) => pinPage(n) ?? -1;
  const list = [...pins].filter((n) => showDone || !n.done).sort((a, z) => order(a) - order(z) || a.made - z.made);
  const left = pins.filter((n) => !n.done).length;
  return (
    <div class="panel-body notes-panel">
      <div class="panel-actions">
        <button type="button" class="primary" onClick={addPin} title="Note on this page (N)">
          <Icon name="pin" /> Note on this page
        </button>
      </div>
      <p class="hint pad">
        {pins.length ? `${left} to do${pins.length > left ? `, ${pins.length - left} done` : ''}. ` : 'Pin reminders to any page and tick them off as you go. '}
        Notes never print.
      </p>
      <ul class="notes">
        {list.map((n) => (
          <Note key={n.id} n={n} number={pinsOn(b.pins, n.on).indexOf(n) + 1} />
        ))}
      </ul>
      {pins.length > left && (
        <div class="pad">
          <Toggle label="Show the ones that are done" value={showDone} onChange={setShowDone} />
        </div>
      )}
    </div>
  );
}
