import { Backdrop, CloseX } from '../dialogs';
import { useEffect } from 'preact/hooks';
import { asTemplate } from '../../model/ownLayouts';
import { dropLayout, loadLayouts, ownLayouts } from '../../store/layouts';
import { carryOver, COVER_TEMPLATES, TEMPLATES, type PageTemplate } from '../../model/templates';
import { activeEntry, book, entryById, layout, profile, view } from '../../store/state';
import { addPage, applyCoverTemplate, applyTemplateToPage, bringPictures, currentDesignPage, sideOfEntry } from '../actions';
import { Icon } from '../controls';
import { CoverThumb, TemplatePreview } from '../Thumb';
import { ask, dialog } from '../ui';

export function TemplateGallery({ onPick, onAdd, width = 132 }: { onPick?: (t: PageTemplate) => void; onAdd?: (t: PageTemplate) => void; width?: number }) {
  const b = book.value;
  const p = profile.value;
  const l = layout.value;
  const own = ownLayouts.value;
  useEffect(() => void loadLayouts().then(() => ownLayouts.value.forEach((x) => bringPictures(asTemplate(x)))).catch(() => {}), [own.length]);
  if (!b || !p || !l) return null;
  const all = [...own.map(asTemplate), ...TEMPLATES], groups = [...new Set(all.map((t) => t.group))];
  return (
    <div class="gallery">
      {groups.map((g) => (
        <div class="gal-group">
          <h4>{g}</h4>
          <div class="gal-grid">
            {all.filter((t) => t.group === g).map((t) => (
              <div key={t.id} class={`tpl${t.spread ? ' spread' : ''}`}>
                <button type="button" class="tpl-main" title={onPick ? `Apply “${t.name}” to this page` : `Add a “${t.name}” page`} onClick={() => (onPick ?? onAdd)?.(t)}>
                  <TemplatePreview template={t} book={b} profile={p} margins={l.margins} width={t.spread ? width * 2 + 8 : width} />
                  <span>{t.name}</span>
                </button>
                {onPick && onAdd && (
                  <button type="button" class="tpl-add" title="Add as a new page" onClick={() => onAdd(t)}>
                    <Icon name="plus" />
                  </button>
                )}
                {g === 'Yours' && (
                  <button type="button" class="tpl-del" title="Delete this layout" onClick={async () => (await ask(`Delete your layout “${t.name}”? Pages made from it stay as they are.`, 'Delete layout', true)) && dropLayout(t.id.slice(4))}>
                    <Icon name="trash" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

export function LayoutsPanel() {
  const v = view.value;
  if (v.kind === 'cover') {
    const b = book.value!;
    const p = profile.value!;
    return (
      <div class="panel-body">
        <p class="hint pad">Choose a cover design. Your pictures and text carry over where they fit.</p>
        <div class="cover-tpls">
          {COVER_TEMPLATES.map((t) => {
            const r = t.build(b, p, b.cover.spine);
            const preview = { ...b, cover: { ...b.cover, background: r.background, elements: carryOver(b.cover.elements, r.elements) } };
            return (
              <button type="button" class="cover-tpl" onClick={async () => (await ask(`Switch the cover to “${t.name}”?`, 'Switch cover')) && applyCoverTemplate(t.id)}>
                <CoverThumb book={preview} profile={p} width={268} />
                <span>{t.name}</span>
              </button>
            );
          })}
        </div>
      </div>
    );
  }
  const active = entryById(activeEntry.value);
  const page = active?.type === 'design' ? active : currentDesignPage();
  return (
    <div class="panel-body">
      <p class="hint pad">
        {page
          ? `Click a layout to apply it to page ${(layout.value?.firstPage[page.id] ?? 0) + 1} (${sideOfEntry(page.id)}-hand). Your pictures and text move into the new layout. Use + to add it as a new page instead.`
          : 'Click a layout to add it as a new page after the current one.'}
      </p>
      <TemplateGallery
        width={120}
        onPick={page ? (t) => applyTemplateToPage(page.id, t) : undefined}
        onAdd={(t) => addPage(t)}
      />
    </div>
  );
}

export function AddPageDialog() {
  return (
    <Backdrop onClose={() => (dialog.value = null)}>
      <div class="modal wide add-page" role="dialog" aria-modal="true" aria-label="Add a page">
        <header>
          <h2>Add a page</h2>
          <CloseX onClick={() => (dialog.value = null)} />
        </header>
        <p class="hint">The new page goes after the page you are on. Spreads take two pages and start on a left-hand page.</p>
        <TemplateGallery
          width={140}
          onAdd={(t) => {
            addPage(t);
            dialog.value = null;
          }}
        />
      </div>
    </Backdrop>
  );
}
