import { signal } from '@preact/signals';
import { useEffect, useRef, useState } from 'preact/hooks';
import { spreads, type PageInstance } from '../render/layout';
import { activeEntry, book, layout, profile, select, view } from '../store/state';
import { moveEntries } from './actions';
import { Icon, Seg } from './controls';
import { CoverThumb, PageThumb } from './Thumb';
import { dialog, fullView } from './ui';
import type { PageEntry } from '../model/types';

const SIZES = { small: 62, medium: 96, large: 150 } as const;
const size = signal<keyof typeof SIZES>('medium');
/** What a drag takes along: both facing pages, so the spreads after them stay whole, or one page. */
const taking = signal<'spread' | 'page'>('spread');

export const nameOf = (e: PageEntry | null | undefined) => (!e ? '' : e.type === 'flow' ? e.title || 'Untitled chapter' : e.name || e.tocTitle || '');

/** Every page of the book on one screen: click to open one, drag to change the order. */
export function Overview() {
  const b = book.value, p = profile.value, l = layout.value;
  const root = useRef<HTMLDivElement>(null), [drag, setDrag] = useState<string[] | null>(null), [drop, setDrop] = useState<{ spread: number; after: boolean } | null>(null);
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null, here = root.current?.querySelector<HTMLElement>('.ov-spread.here');
    here?.scrollIntoView({ block: 'center' });
    (here?.querySelector<HTMLElement>('button') ?? root.current)?.focus({ preventScroll: true });
    return () => before?.isConnected && before.focus({ preventScroll: true });
  }, []);
  if (!b || !p || !l) return null;
  const w = SIZES[size.value], all = spreads(l), v = view.value;
  const entryOf = (i?: PageInstance) => (i && !i.blank ? b.pages[i.entryIndex] : null);
  const entriesOf = (k: number) => [...new Set([all[k]?.left, all[k]?.right].map((i) => entryOf(i)?.id).filter(Boolean))] as string[];
  const open = (k: number, inst?: PageInstance) => {
    view.value = { kind: 'spread', index: k };
    const e = entryOf(inst);
    if (e) {
      activeEntry.value = e.id;
      select(e.id, []);
    }
    fullView.value = null;
  };
  /** The page a move to this side of a spread goes before; null for the end of the book. */
  const before = (k: number, after: boolean, moving: string[]) => {
    const ids = entriesOf(k), at = after ? b.pages.findIndex((x) => x.id === ids[ids.length - 1]) + 1 : b.pages.findIndex((x) => x.id === ids[0]);
    return b.pages.slice(at).find((x) => !moving.includes(x.id))?.id ?? null;
  };
  const step = (k: number, id: string, by: 1 | -1) => {
    const moving = taking.value === 'spread' ? entriesOf(k) : [id];
    if (taking.value === 'spread') {
      if (all[k + by]) moveEntries(moving, before(k + by, by > 0, moving));
      return;
    }
    const at = b.pages.findIndex((x) => x.id === id);
    if (at + by < 0 || at + by >= b.pages.length) return;
    moveEntries(moving, b.pages[by > 0 ? at + 2 : at - 1]?.id ?? null);
  };
  const page = (k: number, inst: PageInstance | undefined, side: string) => {
    if (!inst) return <span class="ov-gap" style={{ width: `${w}px` }} key={side} />;
    const e = entryOf(inst), pins = (b.pins ?? []).filter((n) => !n.done && n.on === e?.id && (n.sub ?? 0) === (e?.type === 'flow' ? inst.sub : 0)).length;
    return (
      <button
        type="button"
        key={e ? `${e.id}-${inst.sub}` : `blank-${inst.index}`}
        class={`ov-page${inst.blank ? ' blank' : ''}`}
        disabled={inst.blank}
        draggable={Boolean(e)}
        aria-label={`Page ${inst.index + 1}${e ? `, ${nameOf(e)}` : ', blank'}`}
        title={nameOf(e)}
        onClick={() => open(k, inst)}
        onKeyDown={(ev) => {
          if (!ev.altKey || !e || (ev.key !== 'ArrowLeft' && ev.key !== 'ArrowRight')) return;
          ev.preventDefault();
          step(k, e.id, ev.key === 'ArrowLeft' ? -1 : 1);
        }}
        onDragStart={(ev) => {
          if (!e) return;
          ev.dataTransfer!.setData('application/x-entry', e.id);
          ev.dataTransfer!.effectAllowed = 'move';
          setDrag(taking.value === 'spread' ? entriesOf(k) : [e.id]);
        }}
        onDragEnd={() => (setDrag(null), setDrop(null))}
      >
        <PageThumb book={b} profile={p} layout={l} page={inst} width={w} lazy="300px" />
        {pins > 0 && <i class="ov-pins" title={`${pins} ${pins === 1 ? 'note' : 'notes'} to do`}>{pins}</i>}
      </button>
    );
  };
  return (
    <div
      class="full overview"
      ref={root}
      tabIndex={-1}
      role="dialog"
      aria-label="All pages"
      onKeyDown={(e) => {
        if (e.key !== 'Escape' || dialog.value) return;
        e.stopPropagation();
        fullView.value = null;
      }}
    >
      <header class="full-head">
        <h2>All pages</h2>
        <span class="hint">{l.pages.length} pages. Click one to open it, or drag to change the order.</span>
        <span class="spacer" />
        <label class="full-opt">
          Move
          <Seg value={taking.value} onChange={(t) => (taking.value = t)} options={[{ value: 'spread', label: 'Facing pages', title: 'Both facing pages move together, so the spreads after them stay whole' }, { value: 'page', label: 'One page', title: 'One page moves; every page after it changes sides' }]} />
        </label>
        <label class="full-opt">
          Size
          <Seg value={size.value} onChange={(s) => (size.value = s)} options={[{ value: 'small', label: 'S', title: 'Small' }, { value: 'medium', label: 'M', title: 'Medium' }, { value: 'large', label: 'L', title: 'Large' }]} />
        </label>
        <button type="button" class="x" aria-label="Close" title="Close (Esc)" onClick={() => (fullView.value = null)}>
          <Icon name="close" />
        </button>
      </header>
      <div class="ov-grid">
        <div class={`ov-spread${v.kind === 'cover' ? ' here' : ''}`}>
          <button type="button" class="ov-page" title="Cover" onClick={() => ((view.value = { kind: 'cover' }), select('cover', []), (fullView.value = null))}>
            <CoverThumb book={b} profile={p} width={w * 2} />
          </button>
          <span class="ov-cap">Cover</span>
        </div>
        {all.map((s, k) => {
          const ids = entriesOf(k), first = (s.left ?? s.right)!.index + 1, last = (s.right ?? s.left)!.index + 1;
          return (
            <div
              key={ids.join('+') + (s.left ?? s.right)!.sub}
              class={`ov-spread${v.kind === 'spread' && v.index === k ? ' here' : ''}${drag && ids.some((id) => drag.includes(id)) ? ' moving' : ''}${drop?.spread === k ? (drop.after ? ' drop-after' : ' drop-before') : ''}`}
              onDragOver={(e) => {
                if (!drag || ids.every((id) => drag.includes(id))) return;
                e.preventDefault();
                const r = e.currentTarget.getBoundingClientRect(), after = e.clientX > r.left + r.width / 2;
                if (drop?.spread !== k || drop.after !== after) setDrop({ spread: k, after });
              }}
              onDragLeave={(e) => !e.currentTarget.contains(e.relatedTarget as Node) && setDrop(null)}
              onDrop={(e) => {
                e.preventDefault();
                e.stopPropagation();
                if (drag && drop) moveEntries(drag, before(drop.spread, drop.after, drag));
                setDrag(null);
                setDrop(null);
              }}
            >
              <div class="ov-pair">
                {page(k, s.left, 'l')}
                {page(k, s.right, 'r')}
              </div>
              <span class="ov-cap" style={first === last ? (s.right ? { paddingLeft: `${w}px` } : { paddingRight: `${w}px` }) : undefined}>{first === last ? first : `${first}–${last}`}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
