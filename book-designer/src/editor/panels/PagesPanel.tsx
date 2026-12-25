import { useState } from 'preact/hooks';
import { spreads, type PageInstance } from '../../render/layout';
import { activeEntry, book, layout, profile, select, view } from '../../store/state';
import { addChapter, moveEntry } from '../actions';
import { Icon } from '../controls';
import { CoverThumb, PageThumb } from '../Thumb';
import { dialog } from '../ui';

interface Row {
  spreadIndex: number;
  left?: PageInstance;
  right?: PageInstance;
  /** A run of chapter spreads shown as one row. */
  chapter?: { id: string; title: string; from: number; to: number };
}

export function PagesPanel() {
  const b = book.value;
  const p = profile.value;
  const l = layout.value;
  const [dragId, setDragId] = useState<string | null>(null);
  const [dropId, setDropId] = useState<string | null>(null);
  if (!b || !p || !l) return null;
  const v = view.value;

  const rows: Row[] = [];
  spreads(l).forEach((s, i) => {
    const ids = [s.left, s.right].filter((x) => x && !x.blank).map((x) => b.pages[x!.entryIndex]);
    const flow = ids.length && ids.every((e) => e.type === 'flow' && e.id === ids[0].id) ? ids[0] : null;
    const prev = rows[rows.length - 1];
    if (flow && prev?.chapter?.id === flow.id) {
      prev.chapter.to = (s.right ?? s.left)!.index + 1;
      return;
    }
    rows.push({
      spreadIndex: i,
      left: s.left,
      right: s.right,
      chapter: flow && flow.type === 'flow' ? { id: flow.id, title: flow.title || 'Untitled chapter', from: (s.left ?? s.right)!.index + 1, to: (s.right ?? s.left)!.index + 1 } : undefined,
    });
  });

  const entryOf = (inst?: PageInstance) => (inst && !inst.blank ? b.pages[inst.entryIndex] : null);
  const open = (spreadIndex: number, inst?: PageInstance) => {
    view.value = { kind: 'spread', index: spreadIndex };
    const e = entryOf(inst);
    if (e) {
      activeEntry.value = e.id;
      select(e.id, []);
    }
  };

  const thumb = (row: Row, inst?: PageInstance) => {
    if (!inst) return <div class="thumb-gap" />;
    const e = entryOf(inst);
    const active = e && activeEntry.value === e.id;
    return (
      <div
        class={`pthumb${active ? ' active' : ''}${dropId && e?.id === dropId ? ' drop' : ''}${inst.blank ? ' blank' : ''}`}
        draggable={Boolean(e)}
        onDragStart={(ev) => {
          if (!e) return;
          ev.dataTransfer!.setData('application/x-entry', e.id);
          ev.dataTransfer!.effectAllowed = 'move';
          setDragId(e.id);
        }}
        onDragEnd={() => {
          setDragId(null);
          setDropId(null);
        }}
        onDragOver={(ev) => {
          if (!dragId || !e || e.id === dragId) return;
          ev.preventDefault();
          setDropId(e.id);
        }}
        onDrop={(ev) => {
          ev.preventDefault();
          const id = ev.dataTransfer!.getData('application/x-entry');
          if (id && e && id !== e.id) moveEntry(id, e.id);
          setDropId(null);
        }}
        onClick={(ev) => {
          ev.stopPropagation();
          open(row.spreadIndex, inst);
        }}
        title={inst.blank ? 'Blank page added so the next chapter starts on the right' : e?.type === 'flow' ? `Chapter: ${e.title}` : e?.name || `Page ${inst.index + 1}`}
      >
        <PageThumb book={b} profile={p} layout={l} page={inst} width={68} lazy />
        <span class="pnum">{inst.index + 1}</span>
      </div>
    );
  };

  return (
    <div class="panel-body pages-panel">
      <div class="panel-actions">
        <button type="button" class="primary" onClick={() => (dialog.value = 'add-page')}>
          <Icon name="plus" /> Page
        </button>
        <button type="button" onClick={() => addChapter()}>
          <Icon name="text" /> Chapter
        </button>
      </div>
      <div class={`cover-row${v.kind === 'cover' ? ' active' : ''}`} onClick={() => ((view.value = { kind: 'cover' }), select('cover', []))}>
        <CoverThumb book={b} profile={p} width={150} />
        <span>Cover</span>
      </div>
      <div class="spread-list">
        {rows.map((row) => (
          <div class={`srow${v.kind === 'spread' && (v.index === row.spreadIndex || (row.chapter && v.index >= row.spreadIndex && v.index <= row.spreadIndex + Math.floor((row.chapter.to - row.chapter.from) / 2))) ? ' current' : ''}`}>
            <div class="spair">
              {thumb(row, row.left)}
              {thumb(row, row.right)}
            </div>
            {row.chapter && (
              <div class="chap-tag" onClick={() => open(row.spreadIndex, row.right ?? row.left)}>
                <b>{row.chapter.title}</b> · pages {row.chapter.from}–{row.chapter.to}
              </div>
            )}
          </div>
        ))}
      </div>
      <p class="hint pad">Drag pages to reorder them. Pages pair into spreads: page 1 is on the right.</p>
    </div>
  );
}
