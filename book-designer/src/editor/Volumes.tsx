import { Icon } from './controls';
import { useMemo, useState } from 'preact/hooks';
import { fitBookText } from '../epub/build';
import { matterOf, roman } from '../model/matter';
import type { PageEntry } from '../model/types';
import { autoVolumes, bookUnits, EVERY_VOLUME, maxVolumePages, splitBook, volumeName, volumeRanges, widenGutter, type VolumeUnit } from '../model/volumes';
import { computeLayout } from '../render/layout';
import { saveBook } from '../store/db';
import { book, layout, profile } from '../store/state';
import { Modal } from './dialogs';
import { dialog, goToBook } from './ui';

export interface PlannerUnit extends VolumeUnit {
  label: string;
}

export interface VolumePlan {
  count: number;
  splits: number[];
  /** Follow the suggestion as the book changes, until the user moves something. */
  auto: boolean;
}

/**
 * The volume list: how many volumes and where each begins, with each one's
 * length. Starts from the suggestion; any change takes it over by hand.
 */
export function VolumePlanner({
  units,
  plan,
  suggested,
  onChange,
  estimate,
  maxPages,
}: {
  units: PlannerUnit[];
  plan: VolumePlan;
  suggested: { count: number; splits: number[] };
  onChange: (p: VolumePlan) => void;
  estimate: (range: [number, number], v: number, of: number) => { pages: number; tooLong: boolean };
  maxPages: number;
}) {
  const starts = units.map((u, i) => i > 0 && u.canStart);
  const most = Math.min(8, starts.filter(Boolean).length + 1);
  const ranges = volumeRanges(plan.splits, units.length);
  const setCount = (count: number) => {
    // An even split for the new count; the user can move the starts after.
    const even = autoVolumes(units, () => false, count);
    onChange({ count: even.count, splits: even.splits, auto: false });
  };
  const moveStart = (s: number, to: number) => {
    const splits = [...plan.splits];
    splits[s] = to;
    onChange({ ...plan, splits, auto: false });
  };
  return (
    <div class="vol-plan">
      <div class="vol-head">
        <label class="field">
          <span>Volumes</span>
          <select value={plan.count} onChange={(e) => setCount(Number(e.currentTarget.value))}>
            {Array.from({ length: most }, (_, i) => i + 1).map((k) => (
              <option value={k}>{k === 1 ? 'One book' : `${k} volumes`}</option>
            ))}
          </select>
        </label>
        {plan.auto ? (
          <span class="tag-ok" title="The fewest volumes that fit the printer's rule, balanced at chapter and part breaks">
            <Icon name="check" /> Suggested
          </span>
        ) : (
          <button type="button" onClick={() => onChange({ ...suggested, auto: true })} title="Use the fewest volumes that fit the printer's rule, balanced at chapter and part breaks">
            Use suggestion ({suggested.count === 1 ? 'one book' : `${suggested.count} volumes`})
          </button>
        )}
        <span class="hint">Keep each under about {maxPages.toLocaleString()} pages at this size.</span>
      </div>
      {plan.count > 1 && (
        <ol class="vol-list">
          {ranges.map(([a, b], v) => {
            const est = estimate([a, b], v, ranges.length);
            const lo = v === 0 ? 0 : (plan.splits[v - 2] ?? 0) + 1;
            const hi = v === 0 ? 0 : (plan.splits[v] ?? units.length) - 1;
            return (
              <li class={est.tooLong ? 'bad' : ''}>
                <b>{volumeName(v + 1)}</b>
                {v === 0 ? (
                  <span class="vol-from">begins at {units[0]?.label}</span>
                ) : (
                  <span class="vol-from">
                    begins at{' '}
                    <select value={a} onChange={(e) => moveStart(v - 1, Number(e.currentTarget.value))}>
                      {units.map((u, i) => (i >= lo && i <= hi && starts[i] ? <option value={i}>{u.label}</option> : null))}
                    </select>
                  </span>
                )}
                <span class="vol-len">
                  {b - a} {b - a === 1 ? 'section' : 'sections'} · about {est.pages.toLocaleString()} pages{est.tooLong ? ' · too long' : ''}
                </span>
              </li>
            );
          })}
        </ol>
      )}
      {plan.count > 1 && (
        <p class="hint">
          Each volume gets its own half-title, title page ({volumeName(2)}…), copyright page and contents. The dedication and other front matter stay in {volumeName(1)}; the back matter goes in{' '}
          {volumeName(plan.count)}. Chapter numbers carry on from one volume to the next; page numbers start again at 1.
        </p>
      )}
    </div>
  );
}

/** A short name for an entry in the volume list. */
export function entryLabel(e: PageEntry): string {
  if (e.type === 'flow') return [e.label, e.title].filter(Boolean).join(': ') || 'Untitled section';
  return e.tocTitle || e.name || 'Page';
}

/** Split the open book into volume books. The book itself stays as it is. */
export function VolumesDialog() {
  const b = book.value;
  const p = profile.value;
  const l = layout.value;
  const [busy, setBusy] = useState<string | null>(null);
  const counts = useMemo(() => {
    const m = new Map<string, number>();
    for (const pg of l?.pages ?? []) if (pg.entryId && !pg.blank) m.set(pg.entryId, (m.get(pg.entryId) ?? 0) + 1);
    return m;
  }, [l]);
  const pagesOf = (e: PageEntry) => counts.get(e.id) ?? 1;
  const { units, first } = useMemo(() => (b ? bookUnits(b, pagesOf) : { units: [], first: [] }), [b, counts]);
  const labelled: PlannerUnit[] = units.map((u, i) => ({ ...u, label: entryLabel(b!.pages[first[i]]) }));
  const maxPages = p ? maxVolumePages(p) : Infinity;
  const frontAll = b ? b.pages.filter((e) => matterOf(e) === 'front').reduce((n, e) => n + pagesOf(e), 0) : 0;
  const frontEvery = b ? b.pages.filter((e) => matterOf(e) === 'front' && EVERY_VOLUME.includes(e.role ?? '')).reduce((n, e) => n + pagesOf(e), 0) : 0;
  const backAll = b ? b.pages.filter((e) => matterOf(e) === 'back').reduce((n, e) => n + pagesOf(e), 0) : 0;
  const estimate = ([a, z]: [number, number], v: number, of: number) => {
    const pages = units.slice(a, z).reduce((n, u) => n + u.weight, 0) + (v === 0 ? frontAll : frontEvery) + (v === of - 1 ? backAll : 0);
    // Blank versos before right-hand openings add a few pages.
    const total = Math.ceil(pages * 1.04);
    return { pages: total, tooLong: total > maxPages };
  };
  const fits = (splits: number[]) => volumeRanges(splits, units.length).every((r, v, all) => !estimate(r, v, all.length).tooLong);
  const suggested = useMemo(() => autoVolumes(units, fits), [units, maxPages]);
  const [plan, setPlan] = useState<VolumePlan>({ ...suggested, auto: true });
  const current = plan.auto ? { ...suggested, auto: true } : plan;
  if (!b || !p || !l) return null;

  const make = async () => {
    setBusy('Making the volumes…');
    try {
      const vols = splitBook(b, p, current.splits, pagesOf);
      for (const [i, v] of vols.entries()) {
        setBusy(`Setting ${volumeName(i + 1)} of ${roman(vols.length)}…`);
        // Lay the volume out: its narrower or wider text block changes its
        // length, and the printer's gutter follows the real page count.
        for (let round = 0; round < 3; round++) {
          const vl = await computeLayout(v, p, 0, true);
          const n = new Map<string, number>();
          for (const pg of vl.pages) if (pg.entryId && !pg.blank) n.set(pg.entryId, (n.get(pg.entryId) ?? 0) + 1);
          if (!widenGutter(v, p, vl.requiredSpine, (e) => n.get(e.id) ?? 1)) break;
        }
        await fitBookText(v, p);
        await saveBook(v);
      }
      dialog.value = null;
      goToBook(vols[0].id);
    } catch (err) {
      setBusy(`Could not split the book: ${(err as Error).message}`);
    }
  };

  return (
    <Modal
      title="Split into volumes"
      wide
      foot={
        <>
          <span class="hint">{busy ?? `This book: ${l.pages.length.toLocaleString()} pages. It is kept as it is; the volumes are new books in the library.`}</span>
          <span class="btn-row">
            <button type="button" onClick={() => (dialog.value = null)}>
              Cancel
            </button>
            <button type="button" class="primary" disabled={current.count < 2 || (!!busy && !busy.startsWith('Could'))} onClick={make}>
              {current.count < 2 ? 'Choose 2 or more volumes' : `Make ${current.count} books`}
            </button>
          </span>
        </>
      }
    >
      {l.gutterShort ? (
        <p class="warn-box">
          At {l.pages.length.toLocaleString()} pages the printer asks for a {l.gutterShort} mm gutter, more than the page can give. Split it so each volume stays under about {maxPages.toLocaleString()} pages.
        </p>
      ) : (
        <p class="hint">The printer's gutter grows 1 mm for every 10 pages. Shorter volumes keep a comfortable gutter and are easier to hold and read.</p>
      )}
      {units.length < 2 ? <p class="warn-box">This book has fewer than two chapters in its main text, so there is nothing to split.</p> : <VolumePlanner units={labelled} plan={current} suggested={suggested} onChange={setPlan} estimate={estimate} maxPages={maxPages} />}
    </Modal>
  );
}
