import type { PageInstance } from '../render/layout';
import { layout, previewMode, showGuides, view, zoom } from '../store/state';
import { Icon } from './controls';
import { fitZoom, MOD, rulers, stepZoom, toggleRulers } from './ui';

const ZOOMS = [0, 0.5, 0.75, 1, 1.5, 2];

function ZoomControl() {
  const z = zoom.value, pct = Math.round((z || fitZoom.value) * 100);
  return (
    <div class="zoom" role="group" aria-label="Zoom">
      <button type="button" title={`Zoom out (${MOD} −)`} onClick={() => (zoom.value = stepZoom(z, -1))}>
        <Icon name="minus" />
      </button>
      <select
        title="Zoom"
        aria-label="Zoom"
        value={String(ZOOMS.includes(z) ? z : 'custom')}
        onChange={(e) => {
          const v = e.currentTarget.value;
          if (v !== 'custom') zoom.value = +v;
        }}
      >
        {!ZOOMS.includes(z) && <option value="custom">{pct}%</option>}
        {ZOOMS.map((v) => (
          <option key={v} value={v}>
            {v ? `${v * 100}%` : `Fit, ${Math.round(fitZoom.value * 100)}%`}
          </option>
        ))}
      </select>
      <button type="button" title={`Zoom in (${MOD} +)`} onClick={() => (zoom.value = stepZoom(z, 1))}>
        <Icon name="plus" />
      </button>
    </div>
  );
}

/** Under the pages: turning to another spread, zoom, guides and the preview. */
export function StageBar({ index, count, left, right }: { index: number; count: number; left?: PageInstance; right?: PageInstance }) {
  const cover = view.value.kind === 'cover', go = (i: number) => (view.value = i < 0 ? { kind: 'cover' } : { kind: 'spread', index: i });
  const from = (left ?? right)?.index ?? 0, to = (right ?? left)?.index ?? 0;
  return (
    <div class="spread-nav">
      <button type="button" disabled={cover} onClick={() => go(index - 1)} title="Previous spread (Page Up)">
        <Icon name="left" />
      </button>
      <span class="sn-where">{cover ? 'Cover' : `${from === to ? from + 1 : `${from + 1}–${to + 1}`} of ${layout.value?.pages.length ?? 0}`}</span>
      <button type="button" disabled={!cover && index >= count - 1} onClick={() => go(cover ? 0 : index + 1)} title="Next spread (Page Down)">
        <Icon name="right" />
      </button>
      <i class="sn-sep" />
      <ZoomControl />
      <i class="sn-sep" />
      <button type="button" class={showGuides.value ? 'on' : ''} aria-pressed={showGuides.value} title="Guides (G)" onClick={() => (showGuides.value = !showGuides.value)}>
        <Icon name="grid" />
      </button>
      <button type="button" class={`sn-ruler${rulers.value ? ' on' : ''}`} aria-pressed={rulers.value} title="Rulers and your own lines (L)" onClick={toggleRulers}>
        <Icon name="ruler" />
      </button>
      <button type="button" class={previewMode.value ? 'on' : ''} aria-pressed={previewMode.value} title="Preview as printed (P)" onClick={() => (previewMode.value = !previewMode.value)}>
        <Icon name="eye" />
      </button>
    </div>
  );
}
