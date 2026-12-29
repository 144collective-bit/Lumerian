import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { compareBooks, type Part } from '../model/compare';
import type { Book } from '../model/types';
import { resolveProfile, type PrinterProfile } from '../profiles';
import { bookCss } from '../render/css';
import { computeLayout, type BookLayout } from '../render/layout';
import { book, goToEntry, layout, notify, profile, select, view } from '../store/state';
import { versionBook, versionsOf, type VersionInfo } from '../store/versions';
import { picturesOf, restorePage } from './actions';
import { Icon } from './controls';
import { nameOf } from './Overview';
import { CoverThumb, PageThumb } from './Thumb';
import { ask, comparing, fullView, question } from './ui';
import { day } from './VersionsDialog';

export async function openCompare(v: VersionInfo) {
  const was = await versionBook(v.id);
  await picturesOf(was);
  comparing.value = { id: v.id, name: v.name, was };
  fullView.value = 'compare';
}

const leave = () => ((fullView.value = null), (comparing.value = null));

/** Long stretches that did not change are cut down to the words around a change. */
function Words({ parts }: { parts: Part[] }) {
  const AROUND = 70;
  return (
    <p class="cmp-words">
      {parts.map(([how, w], i) => {
        if (how === 'out') return <del key={i}>{w}</del>;
        if (how === 'in') return <ins key={i}>{w}</ins>;
        const first = i === 0, last = i === parts.length - 1;
        if (w.length < AROUND * 2.4) return <span key={i}>{w}</span>;
        return <span key={i}>{first ? '' : w.slice(0, AROUND).replace(/\S*$/, '')}<i>…</i>{last ? '' : w.slice(-AROUND).replace(/^\S*/, '')}</span>;
      })}
    </p>
  );
}

function Side({ b, p, l, id, label, width, then }: { then?: boolean; b: Book; p: PrinterProfile; l: BookLayout | null; id: string; label: string; width: number }) {
  const first = l?.firstPage[id], page = first === undefined ? undefined : l!.pages[first];
  return (
    <figure class={`cmp-side${then ? ' then' : ''}`}>
      {id === 'cover' ? <CoverThumb book={b} profile={p} width={width} /> : page && l ? <PageThumb book={b} profile={p} layout={l} page={page} width={width} lazy="500px" /> : <div class="cmp-none" style={{ width: `${width}px`, height: `${(width * p.trim.h) / p.trim.w}px` }}>Not there</div>}
      <figcaption>{label}{id !== 'cover' && first !== undefined && <>, page {first + 1}</>}</figcaption>
    </figure>
  );
}

/** What changed between a saved version and the book now, page by page. */
export function Compare() {
  const c = comparing.value, b = book.value, p = profile.value, l = layout.value, root = useRef<HTMLDivElement>(null);
  const [old, setOld] = useState<{ of: Book; l: BookLayout } | null>(null), [all, setAll] = useState<VersionInfo[]>([]);
  const wasProfile = useMemo(() => c && resolveProfile(c.was.profileId, c.was.customTrim), [c]);
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    root.current?.focus({ preventScroll: true });
    if (b) versionsOf(b.id).then(setAll, () => {});
    // on the document: putting a page back takes its button, and the focus with it
    const key = (e: KeyboardEvent) => e.key === 'Escape' && !question.value && (e.stopPropagation(), leave());
    document.addEventListener('keydown', key);
    return () => {
      document.removeEventListener('keydown', key);
      if (before?.isConnected) before.focus({ preventScroll: true });
    };
  }, []);
  useEffect(() => {
    let live = true;
    if (c && wasProfile) computeLayout(c.was, wasProfile, 0, true).then((x) => live && setOld({ of: c.was, l: x }), () => {});
    return () => void (live = false);
  }, [c]);
  const changes = useMemo(() => (c && b ? compareBooks(c.was, b) : null), [c, b]);
  if (!c || !b || !p || !wasProfile || !changes) return null;
  const oldLayout = old?.of === c.was ? old.l : null;
  const HOW = { changed: 'Changed', added: 'New page', removed: 'Taken out', moved: 'Moved' }, n = changes.pages.length;
  const words = changes.pages.reduce((t, x) => t + x.words.reduce((s, w) => s + w.filter(([h, z]) => h !== 'same' && z.trim()).length, 0), 0);
  return (
    <div class="full compare" ref={root} tabIndex={-1} role="dialog" aria-label="What changed">
      <header class="full-head">
        <h2>What changed</h2>
        <label class="full-opt">
          Since
          <select
            value={c.id}
            onChange={(e) => {
              const v = all.find((x) => x.id === e.currentTarget.value);
              if (v) openCompare(v).catch((err) => notify((err as Error).message, 'error'));
            }}
          >
            {!all.some((v) => v.id === c.id) && <option value={c.id}>{c.name}</option>}
            {all.map((v) => <option key={v.id} value={v.id}>{v.name} ({day(v.at)})</option>)}
          </select>
        </label>
        <span class="hint" role="status">{n || changes.book.length ? `${n} ${n === 1 ? 'page' : 'pages'} changed${words ? `, ${words.toLocaleString()} ${words === 1 ? 'change' : 'changes'} to the words` : ''}` : ''}</span>
        <span class="spacer" />
        <button type="button" class="x" aria-label="Close" title="Close (Esc)" onClick={leave}>
          <Icon name="close" />
        </button>
      </header>
      {/* the old pages wear their own text styles, not the book's of now */}
      {oldLayout && <style>{`.cmp-side.then{${bookCss(c.was, wasProfile.trim.h - oldLayout.margins.top - oldLayout.margins.bottom)}}`}</style>}
      <div class="cmp-list">
        {!n && !changes.book.length && <p class="cmp-empty">Nothing has changed since “{c.name}”.</p>}
        {changes.book.length > 0 && (
          <section class="cmp-book">
            <h3>Whole book</h3>
            <ul>{changes.book.map((x) => <li key={x}>{x}</li>)}</ul>
          </section>
        )}
        {changes.pages.map((x) => {
          const now = b.pages.find((q) => q.id === x.id), was = c.was.pages.find((q) => q.id === x.id), cover = x.id === 'cover', first = l?.firstPage[x.id], width = cover ? 250 : 150;
          const name = cover ? 'Cover' : nameOf(now ?? was) || (first !== undefined ? `Page ${first + 1}` : 'Page');
          return (
            <section class="cmp-page" key={x.id}>
              <div class="cmp-pair">
                {x.how !== 'added' && <Side b={c.was} p={wasProfile} l={oldLayout} id={x.id} then label="Then" width={width} />}
                {x.how !== 'removed' && <Side b={b} p={p} l={l} id={x.id} label="Now" width={width} />}
              </div>
              <div class="cmp-what">
                <h3>{name} <small class={x.how}>{HOW[x.how]}</small></h3>
                {x.words.map((w, i) => <Words key={i} parts={w} />)}
                {x.other.length > 0 && <ul>{x.other.map((o) => <li key={o}>{o}</li>)}</ul>}
                <div class="cmp-acts">
                  {x.how !== 'removed' && (
                    <button
                      type="button"
                      onClick={() => {
                        leave();
                        if (cover) (view.value = { kind: 'cover' }), select('cover', []);
                        else goToEntry(x.id), select(x.id, []);
                      }}
                    >
                      Go to it
                    </button>
                  )}
                  {(x.how === 'changed' || x.how === 'removed') && (
                    <button type="button" onClick={async () => (await ask(`Put ${cover ? 'the cover' : 'this page'} back as it was in “${c.name}”? The rest of the book stays as it is now.`, 'Put it back')) && restorePage(c.was, x.id)}>
                      <Icon name="undo" /> Put {cover ? 'the cover' : 'this page'} back
                    </button>
                  )}
                </div>
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
