import { useMemo, useState } from 'preact/hooks';
import { coloursOf, countColour, readColour } from '../model/colours';
import { pagesWith } from '../model/repeat';
import { activeEntry, book, entryById, layout, notify, selectedElements, selection, view } from '../store/state';
import { changeColour, removeRepeats, repeatChosen, saveAsLayout } from './actions';
import { ColorField, Field, Icon, Seg, Toggle } from './controls';
import { Modal } from './dialogs';
import { nameOf } from './Overview';
import { entriesAt, PageRange, pagesTyped } from './PageRange';
import { ask, dialog, focusFirst, panel } from './ui';

const close = () => (dialog.value = null);
const pagesHere = () => {
  const l = layout.value, id = activeEntry.value;
  return id && l ? `${(l.firstPage[id] ?? 0) + 1}` : '';
};

// ---------- change a colour all over ----------

export function ColoursDialog() {
  const b = book.value!, all = useMemo(() => coloursOf(b), [b]);
  const chosen = selectedElements.value[0], own = chosen && (chosen.type === 'text' ? (chosen.color ?? b.styles[chosen.styleId]?.color) : chosen.type === 'shape' && chosen.fill.type === 'solid' ? chosen.fill.color : undefined);
  const [from, setFrom] = useState(() => readColour(own)?.[0] ?? all[0]?.rgb ?? ''), [to, setTo] = useState(from);
  const [where, setWhere] = useState<'all' | 'here' | 'some'>('all'), [typed, setTyped] = useState(pagesHere);
  const [more, setMore] = useState(false);
  const cover = view.value.kind === 'cover', here = cover ? 'cover' : activeEntry.value ?? '';
  const places = where === 'some' ? pagesTyped(typed) : null;
  const only = where === 'all' ? undefined : where === 'here' ? new Set([here]) : entriesAt(places ?? []);
  const n = from ? countColour(b, from, only) : 0, target = readColour(to)?.[0], ready = n > 0 && target && target !== from;
  const list = more ? all : all.slice(0, 36);
  return (
    <Modal
      title="Change a colour"
      class="tool"
      foot={
        <>
          <span class="hint">{n ? `In ${n.toLocaleString()} ${n === 1 ? 'place' : 'places'}` : 'Not on those pages'}</span>
          <button type="button" class="primary" disabled={!ready} onClick={() => changeColour(from, to, only) && setFrom(target!)}>
            Change {n > 1 ? `all ${n.toLocaleString()}` : 'it'}
          </button>
        </>
      }
    >
      <div>
        <span class="lbl">The colour to change, most used first</span>
        <div class="col-pick" role="listbox" aria-label="Colours in the book">
          {list.map((c) => (
            <button type="button" key={c.rgb} role="option" aria-selected={c.rgb === from} class={c.rgb === from ? 'on' : ''} style={{ background: c.rgb }} title={`${c.rgb}, ${c.count} ${c.count === 1 ? 'place' : 'places'}`} onClick={() => (setFrom(c.rgb), setTo(c.rgb))} />
          ))}
        </div>
        {all.length > 36 && <button type="button" class="link" onClick={() => setMore(!more)}>{more ? 'Show fewer' : `Show all ${all.length}`}</button>}
      </div>
      <div class="col-swap">
        <i style={{ background: from }} />
        <Icon name="right" />
        <ColorField value={to} onChange={setTo} />
      </div>
      <Field label="Where">
        <Seg value={where} onChange={setWhere} options={[{ value: 'all', label: 'Whole book' }, { value: 'here', label: cover ? 'The cover' : 'This page' }, { value: 'some', label: 'Some pages' }]} />
      </Field>
      {where === 'some' && <PageRange value={typed} onChange={setTyped} />}
      <p class="hint">{where === 'all' ? 'Changes the pages, the cover, the text styles and your swatches. Pictures keep their colours.' : 'The text styles stay as they are, so chapter text keeps its colour. Pictures keep theirs too.'}</p>
    </Modal>
  );
}

// ---------- one item on many pages ----------

export function RepeatDialog() {
  const b = book.value!, l = layout.value, el = selectedElements.value[0], scope = selection.value.scope;
  const now = el?.repeat ? pagesWith(b, el.repeat.id) : [];
  const [where, setWhere] = useState<'all' | 'left' | 'right' | 'some'>(now.length ? 'some' : 'all');
  const [typed, setTyped] = useState(() => now.map((id) => (l?.firstPage[id] ?? 0) + 1).join(', ')), [mirror, setMirror] = useState(true), [behind, setBehind] = useState(false);
  if (!l || !el || scope === 'cover' || !entryById(scope)) return null;
  const at = where === 'some' ? pagesTyped(typed) ?? [] : l.pages.filter((p) => where === 'all' || p.side === where).map((p) => p.index);
  const ids = [...entriesAt(at)].filter((id) => entryById(id)?.type === 'design'), others = ids.filter((id) => id !== scope).length;
  const both = new Set(at.map((i) => l.pages[i]?.side)).size > 1 || where === 'some';
  return (
    <Modal
      title="Repeat on pages"
      class="tool"
      foot={
        <>
          <span class="hint">{others ? `This page and ${others} more` : 'No other pages chosen'}</span>
          <button type="button" class="primary" disabled={!others && !now.length} onClick={() => (repeatChosen(at, { mirror, behind }), close())}>
            {now.length ? 'Update pages' : 'Repeat it'}
          </button>
        </>
      }
    >
      <p class="hint">The same item on each page. Move it, resize it or change it on one page and it changes on all of them.</p>
      <Field label="Pages">
        <Seg value={where} onChange={setWhere} options={[{ value: 'all', label: 'Every page' }, { value: 'left', label: 'Left-hand' }, { value: 'right', label: 'Right-hand' }, { value: 'some', label: 'Some pages' }]} />
      </Field>
      {where === 'some' && <PageRange value={typed} onChange={setTyped} />}
      <Field label="Place it">
        <Seg value={behind ? 'behind' : 'front'} onChange={(v) => setBehind(v === 'behind')} options={[{ value: 'front', label: 'In front' }, { value: 'behind', label: 'Behind the words', title: 'In front of the page’s background picture, behind everything else' }]} />
      </Field>
      {both && <Toggle label="Mirror it on facing pages, so it keeps to the outside or inside edge" value={mirror} onChange={setMirror} />}
      {b.pages.some((p) => p.type === 'flow') && <p class="hint">Text chapters are left out: their pages come and go with the words.</p>}
    </Modal>
  );
}

/** What the settings of a repeated item offer. */
export function RepeatNote({ id, onUnlink }: { id: string; onUnlink: () => void }) {
  const n = pagesWith(book.value!, id).length;
  return (
    <>
      <p class="hint">The same item is on {n} {n === 1 ? 'page' : 'pages'}. A change here is made on all of them.</p>
      <div class="btn-grid">
        <button type="button" onClick={() => (dialog.value = 'repeat')}>Choose pages</button>
        <button type="button" title="Keep this one, on its own" onClick={onUnlink}>Unlink this one</button>
        <button type="button" class="danger" onClick={async () => (await ask(`Take this item off all ${n} pages?`, 'Take it off', true)) && removeRepeats(id)}>Take off all pages</button>
      </div>
    </>
  );
}

// ---------- layouts of your own ----------

export function SaveLayoutDialog() {
  const b = book.value!, l = layout.value, id = activeEntry.value, page = entryById(id);
  const at = id && l ? l.firstPage[id] : undefined, here = at === undefined ? undefined : l!.pages[at];
  const other = here && l!.pages[here.side === 'left' ? here.index + 1 : here.index - 1], facing = other && !other.blank ? b.pages[other.entryIndex] : undefined;
  const pair = facing?.type === 'design' && facing.id !== id;
  const [name, setName] = useState(nameOf(page)), [both, setBoth] = useState(false), [pictures, setPictures] = useState(true), [busy, setBusy] = useState(false);
  if (page?.type !== 'design') return null;
  const ids = both && pair ? (here!.side === 'left' ? [page.id, facing!.id] : [facing!.id, page.id]) : [page.id];
  const save = async () => {
    setBusy(true);
    try {
      await saveAsLayout(ids, name.trim() || 'My layout', pictures);
      panel.value = 'layouts';
      close();
      notify('Kept in Layouts, under Yours, for any book in this browser.', 'ok');
    } catch {
      setBusy(false);
      notify('This browser could not keep the layout. There may be no room left.', 'error');
    }
  };
  return (
    <Modal title="Save as a layout" class="tool" foot={<><span class="hint">Your page stays as it is.</span><button type="button" class="primary" disabled={busy} onClick={save}>Save layout</button></>}>
      <form onSubmit={(e) => (e.preventDefault(), void save())}>
        <Field label="Name">
          <input ref={focusFirst} value={name} placeholder="My layout" onInput={(e) => setName(e.currentTarget.value)} />
        </Field>
      </form>
      {pair && (
        <Field label="Take">
          <Seg value={both ? 'both' : 'one'} onChange={(v) => setBoth(v === 'both')} options={[{ value: 'one', label: 'This page' }, { value: 'both', label: 'Both facing pages' }]} />
        </Field>
      )}
      <Toggle label="Keep its pictures" value={pictures} onChange={setPictures} />
      <p class="hint">{pictures ? 'New pages made from it start with these pictures and words.' : 'New pages made from it have empty picture frames, ready for others.'} In a book of another size it is scaled to fit.</p>
    </Modal>
  );
}
