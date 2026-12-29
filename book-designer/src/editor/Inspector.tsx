import type { Draft } from 'immer';
import { units, type Edge } from '../model/arrange';
import { NEUTRAL_ADJUST } from '../model/defaults';
import { leafMmOf, paperName, PAPERS, setSpine, spineBreakdown, spineFor, spineSpecOf } from '../model/spine';
import type { Book, DesignPage, Element, FlowSection, ImageElement, ShapeElement, SpineSpec, TextElement, TocElement } from '../model/types';
import { ORNAMENTS, ornamentSvg } from '../render/ornaments';
import { placedDpi } from '../render/views';
import { activeEntry, book, cropping, editingText, entryById, layout, profile, selectedElements, selection, update, view } from '../store/state';
import { alignSelected, copyLook, deleteEntry, deleteSelected, duplicateEntry, duplicateSelected, groupSelected, lineUpSelected, pasteLook, reorder, sideOfEntry, spaceSelected, ungroupSelected, unlinkChosen, updateSelected } from './actions';
import { ColorField, Field, FillField, Icon, Num, Row, Section, Seg, Select, Slider, Toggle } from './controls';
import { RepeatNote } from './ToolDialogs';
import { ask, copiedLook, dialog, flowEditor, MOD, oversetIds, painting, panel } from './ui';

export function Inspector() {
  const els = selectedElements.value;
  const v = view.value;
  if (els.length) return <ElementInspector els={els} />;
  if (v.kind === 'cover') return <CoverInspector />;
  const entry = entryById(activeEntry.value);
  if (entry?.type === 'flow') return <FlowInspector entry={entry} />;
  if (entry?.type === 'design') return <PageInspector entry={entry} />;
  return (
    <div class="inspector empty">
      <p>Select a page or an item on the page to change it.</p>
      <p class="hint">Double-click text to type, double-click a picture to crop it.</p>
    </div>
  );
}

function updateEntry<T extends DesignPage | FlowSection>(id: string, fn: (e: Draft<T>) => void, coalesce?: string) {
  update(
    (d) => {
      const e = d.pages.find((p) => p.id === id);
      if (e) fn(e as Draft<T>);
    },
    { coalesce: coalesce && `${id}:${coalesce}` },
  );
}

function PageInspector({ entry }: { entry: DesignPage }) {
  const l = layout.value;
  const first = l?.firstPage[entry.id];
  return (
    <div class="inspector">
      <div class="insp-title">
        <b>{entry.name || 'Page'}</b>
        <span>{first !== undefined ? `Page ${first + 1}, ${first % 2 ? 'left-hand' : 'right-hand'}` : ''}</span>
      </div>
      <Section title="Page">
        <Field label="Name">
          <input value={entry.name} placeholder="Used in running heads" onInput={(e) => updateEntry<DesignPage>(entry.id, (p) => void (p.name = (e.currentTarget as HTMLInputElement).value), 'name')} />
        </Field>
        <Field label="Background" wide>
          <FillField value={entry.background} allowNone={false} onChange={(f) => updateEntry<DesignPage>(entry.id, (p) => void (p.background = f), 'bg')} />
        </Field>
        <Toggle value={entry.chrome.folio} label="Page number" onChange={(x) => updateEntry<DesignPage>(entry.id, (p) => void (p.chrome.folio = x))} />
        <Toggle value={entry.chrome.header} label="Running head" onChange={(x) => updateEntry<DesignPage>(entry.id, (p) => void (p.chrome.header = x))} />
        <Field label="Contents entry">
          <input value={entry.tocTitle ?? ''} placeholder="Not listed" onInput={(e) => updateEntry<DesignPage>(entry.id, (p) => void (p.tocTitle = (e.currentTarget as HTMLInputElement).value || undefined), 'toc')} />
        </Field>
      </Section>
      <Section title="Actions">
        <div class="btn-grid">
          <button type="button" onClick={() => (panel.value = 'layouts')}>
            <Icon name="layout" /> Change layout
          </button>
          <button type="button" onClick={() => duplicateEntry(entry.id)}>
            <Icon name="copy" /> Duplicate
          </button>
          <button type="button" onClick={() => (dialog.value = 'save-layout')} title="Keep this page as a layout, to use again">
            <Icon name="save" /> Save as layout
          </button>
          <button type="button" onClick={() => (dialog.value = 'pictures')} title="Save this page as an image">
            <Icon name="image" /> Save as picture
          </button>
          <button type="button" class="danger" onClick={async () => (await ask('Delete this page?', 'Delete page', true)) && deleteEntry(entry.id)}>
            <Icon name="trash" /> Delete page
          </button>
        </div>
      </Section>
    </div>
  );
}

function FlowInspector({ entry }: { entry: FlowSection }) {
  const l = layout.value;
  const pages = l?.flows[entry.id]?.count ?? 0;
  const first = l?.firstPage[entry.id];
  const set = (fn: (e: Draft<FlowSection>) => void, k?: string) => updateEntry<FlowSection>(entry.id, fn, k);
  return (
    <div class="inspector">
      <div class="insp-title">
        <b>Text chapter</b>
        <span>
          {pages} page{pages === 1 ? '' : 's'}
          {first !== undefined ? `, from page ${first + 1}` : ''}
        </span>
      </div>
      <button type="button" class="primary wide" onClick={() => (flowEditor.value = entry.id)}>
        <Icon name="text" /> Write &amp; edit text
      </button>
      <Section title="Chapter">
        <Field label="Title">
          <input value={entry.title} onInput={(e) => set((p) => void (p.title = (e.currentTarget as HTMLInputElement).value), 'title')} />
        </Field>
        <Field label="Label above title">
          <input value={entry.label} placeholder="e.g. Chapter 1" onInput={(e) => set((p) => void (p.label = (e.currentTarget as HTMLInputElement).value), 'label')} />
        </Field>
        <Toggle value={entry.showTitle} label="Show chapter heading" onChange={(x) => set((p) => void (p.showTitle = x))} />
        <Toggle value={entry.dropCap} label="Drop cap" onChange={(x) => set((p) => void (p.dropCap = x))} />
        <Toggle value={entry.startOnRight} label="Start on a right-hand page" onChange={(x) => set((p) => void (p.startOnRight = x))} />
        <Toggle value={entry.inToc} label="List in contents" onChange={(x) => set((p) => void (p.inToc = x))} />
        <Toggle value={entry.chrome.folio} label="Page numbers" onChange={(x) => set((p) => void (p.chrome.folio = x))} />
        <Toggle value={entry.chrome.header} label="Running heads" onChange={(x) => set((p) => void (p.chrome.header = x))} />
        <Field label="Background" wide>
          <FillField value={entry.background} allowNone={false} onChange={(f) => set((p) => void (p.background = f), 'bg')} />
        </Field>
        <p class="hint">Fonts and sizes for chapter text come from the Styles panel (Body, Chapter title, Heading, Caption, Pull quote).</p>
      </Section>
      <Section title="Actions">
        <div class="btn-grid">
          <button type="button" onClick={() => duplicateEntry(entry.id)}>
            <Icon name="copy" /> Duplicate
          </button>
          <button type="button" class="danger" onClick={async () => (await ask('Delete this chapter and its text?', 'Delete chapter', true)) && deleteEntry(entry.id)}>
            <Icon name="trash" /> Delete chapter
          </button>
        </div>
      </Section>
    </div>
  );
}

/** Spine width: from the page count and paper, or fixed (the printer's own figure). */
function SpineSection({ pages }: { pages: number }) {
  const b = book.value!;
  const p = profile.value!;
  const spec = spineSpecOf(b, p);
  const calc = spineBreakdown(pages, spec, p);
  // Every change re-fits the cover to the new width in the same undo step.
  const setSpec = (next: SpineSpec, coalesce?: string) =>
    update(
      (d) => {
        d.cover.spineSpec = next;
        if (next.mode === 'auto' && pages) setSpine(d as Book, p, spineFor(pages, next, p));
      },
      { coalesce },
    );
  return (
    <Section title="Spine">
      <Field label="Width">
        <Seg
          value={spec.mode}
          options={[
            { value: 'auto', label: 'From page count', title: 'Follows the page count and paper as the book changes' },
            { value: 'fixed', label: 'Fixed', title: "Keep a width you set, e.g. the printer's own figure" },
          ]}
          onChange={(mode) => setSpec({ ...spec, mode })}
        />
      </Field>
      {spec.mode === 'auto' ? (
        <>
          <Field label="Paper">
            <select value={spec.paper} onChange={(e) => setSpec({ ...spec, paper: e.currentTarget.value, leafMm: spec.leafMm ?? leafMmOf(spec, p) })}>
              {PAPERS.map((x) => (
                <option value={x.id}>{x.name}</option>
              ))}
              <option value="custom">Custom thickness…</option>
            </select>
          </Field>
          {spec.paper === 'custom' && (
            <Num label="One leaf (2 pages)" unit="mm" step={0.005} min={0.03} value={leafMmOf(spec, p)} onChange={(v) => setSpec({ ...spec, leafMm: Math.round(v * 1000) / 1000 }, 'leaf')} />
          )}
          <div class="spine-readout">
            <b>{b.cover.spine} mm</b>
            <span>
              {pages} pages = {calc.leaves} leaves × {calc.leafMm} mm = {calc.block} mm, + {calc.caseAllowance} mm for the case
              {calc.atMinimum ? `, raised to the ${p.cover.spineCalc.minimum} mm minimum` : ''}
            </span>
          </div>
        </>
      ) : (
        <>
          <Num
            label="Spine width"
            unit="mm"
            step={0.5}
            min={0}
            value={b.cover.spine}
            onChange={(w) => update((d) => setSpine(d as Book, p, w), { coalesce: 'spine' })}
          />
          {pages > 0 && Math.abs(calc.width - b.cover.spine) > Math.max(2, calc.width * 0.15) && (
            <p class="warn-box">
              {pages} pages on {paperName(spec, p)} come to about {calc.width} mm. Check the page count, or the figure from the printer.
            </p>
          )}
        </>
      )}
      <p class="hint">
        Paper thicknesses are {p.printer}'s own, read in December 2026. To check the width, use the calculator on its order page for {pages + (pages % 2)} pages, then choose Fixed and enter it. The front, spine lettering and wraparound art move with the spine.
      </p>
    </Section>
  );
}

function CoverInspector() {
  const b = book.value!;
  const p = profile.value!;
  const pages = layout.value?.pages.length ?? 0;
  return (
    <div class="inspector">
      <div class="insp-title">
        <b>Cover</b>
        <span>hardback wrap</span>
      </div>
      <SpineSection pages={pages} />
      <Section title="Background">
        <FillField value={b.cover.background} allowNone={false} onChange={(f) => update((d) => void (d.cover.background = f), { coalesce: 'cover-bg' })} />
      </Section>
      <p class="hint pad">Pick a ready-made cover in the Layouts panel. Add pictures, text and ornaments from the left.</p>
    </div>
  );
}

function ElementInspector({ els }: { els: Element[] }) {
  const el = els[0];
  const multi = els.length > 1;
  const scope = selection.value.scope;
  const side = scope === 'cover' ? 'right' : sideOfEntry(scope);
  const set = (fn: (e: Draft<Element>) => void, key?: string) => updateSelected(fn, key && `${el.id}:${key}`);
  const typeName = multi ? `${els.length} items` : { image: 'Picture', text: 'Text box', shape: el.type === 'shape' && el.shape === 'ornament' ? 'Ornament' : 'Shape', toc: 'Contents list' }[el.type];
  return (
    <div class="inspector">
      <div class="insp-title">
        <b>{typeName}</b>
        <div class="insp-tools">
          <button type="button" title="Bring forward (])" onClick={() => reorder('up')}>
            <Icon name="up" />
          </button>
          <button type="button" title="Send backward ([)" onClick={() => reorder('down')}>
            <Icon name="down" />
          </button>
          <button type="button" title={el.locked ? 'Unlock' : 'Lock in place'} onClick={() => set((e) => void (e.locked = !el.locked))}>
            <Icon name={el.locked ? 'lock' : 'unlock'} />
          </button>
          <button type="button" class={painting.value ? 'on' : ''} title={`Copy look (${MOD}+Alt+C): then click the items to give it to`} onClick={() => (painting.value ? (painting.value = false) : copyLook())}>
            <Icon name="brush" />
          </button>
          <button type="button" title="Duplicate (Ctrl+D)" onClick={() => duplicateSelected()}>
            <Icon name="copy" />
          </button>
          <button type="button" title="Delete (Del)" class="danger" onClick={deleteSelected}>
            <Icon name="trash" />
          </button>
        </div>
      </div>

      {copiedLook.value && !painting.value && (
        <button type="button" class="wide" onClick={() => pasteLook()} title={`${MOD}+Alt+V`}>
          <Icon name="brush" /> Paste look
        </button>
      )}

      {multi && <TogetherSection els={els} />}
      {el.type === 'image' && !multi && <ImageSection el={el} set={set} />}
      {el.type === 'text' && !multi && <TextSection el={el} set={set} />}
      {el.type === 'shape' && !multi && <ShapeSection el={el} set={set} />}
      {el.type === 'toc' && !multi && <TocSection el={el} set={set} />}

      {!multi && scope !== 'cover' && (
        <Section title="Repeat on pages" open={Boolean(el.repeat)} key={el.repeat ? 'repeated' : 'one'}>
          {el.repeat ? (
            <RepeatNote id={el.repeat.id} onUnlink={unlinkChosen} />
          ) : (
            <>
              <p class="hint">Put this item on other pages too, and change them all from any one.</p>
              <button type="button" class="wide" onClick={() => (dialog.value = 'repeat')}>
                <Icon name="repeat" /> Choose pages
              </button>
            </>
          )}
        </Section>
      )}

      <Section title={multi ? 'Place on the page' : 'Position and size'}>
        {!multi && (
          <>
            <Row>
              <Num label="X" unit="mm" step={0.5} value={el.x} onChange={(x) => set((e) => void (e.x = x), 'x')} />
              <Num label="Y" unit="mm" step={0.5} value={el.y} onChange={(y) => set((e) => void (e.y = y), 'y')} />
            </Row>
            <Row>
              <Num label="Width" unit="mm" step={0.5} min={1} value={el.w} onChange={(w) => set((e) => void (e.w = w), 'w')} />
              <Num label="Height" unit="mm" step={0.5} min={1} value={el.h} onChange={(h) => set((e) => void (e.h = h), 'h')} />
            </Row>
            <Row>
              <Num label="Rotate" unit="°" step={1} value={el.rotation} onChange={(r) => set((e) => void (e.rotation = r), 'rot')} />
              <Num label="Opacity" unit="%" step={5} min={0} max={100} value={Math.round(el.opacity * 100)} onChange={(o) => set((e) => void (e.opacity = o / 100), 'op')} />
            </Row>
          </>
        )}
        <div class="align-grid">
          <button type="button" title="Align left" onClick={() => alignSelected('left')}><Icon name="al-left" /></button>
          <button type="button" title="Centre across" onClick={() => alignSelected('hcenter')}><Icon name="al-hcenter" /></button>
          <button type="button" title="Align right" onClick={() => alignSelected('right')}><Icon name="al-right" /></button>
          <button type="button" title="Align top" onClick={() => alignSelected('top')}><Icon name="al-top" /></button>
          <button type="button" title="Centre up and down" onClick={() => alignSelected('vcenter')}><Icon name="al-vcenter" /></button>
          <button type="button" title="Align bottom" onClick={() => alignSelected('bottom')}><Icon name="al-bottom" /></button>
        </div>
        <div class="btn-grid">
          <button type="button" onClick={() => alignSelected('bleed')} title="Fill the whole page out to the bleed edge">
            Fill page to bleed
          </button>
          <button type="button" onClick={() => alignSelected('margins')} title="Fit inside the page margins">
            Fit to margins
          </button>
          {side === 'left' && scope !== 'cover' && (
            <button type="button" onClick={() => alignSelected('spread')} title="Stretch across both pages of the spread">
              Fill spread
            </button>
          )}
        </div>
      </Section>
    </div>
  );
}

/** Several items chosen: hold them together, line them up with each other, or space them out. */
function TogetherSection({ els }: { els: Element[] }) {
  const grouped = els.some((e) => e.group), one = grouped && new Set(els.map((e) => e.group)).size === 1, n = units(els).length;
  const lines: [Edge, string][] = [['left', 'Line up left sides'], ['hcenter', 'Line up centres'], ['right', 'Line up right sides'], ['top', 'Line up tops'], ['vcenter', 'Line up middles'], ['bottom', 'Line up bottoms']];
  return (
    <Section title="Together">
      <div class="btn-grid">
        {!one && (
          <button type="button" onClick={groupSelected} title={`${MOD}+G`}>
            <Icon name="group" /> Group
          </button>
        )}
        {grouped && (
          <button type="button" onClick={ungroupSelected} title={`${MOD}+Shift+G`}>
            <Icon name="ungroup" /> Ungroup
          </button>
        )}
      </div>
      {n > 1 && (
        <>
          <span class="lbl">Line up with each other</span>
          <div class="align-grid">
            {lines.map(([how, title]) => (
              <button type="button" key={how} title={title} onClick={() => lineUpSelected(how)}>
                <Icon name={`al-${how}`} />
              </button>
            ))}
          </div>
          <span class="lbl">Space evenly{n < 3 ? ' (three or more items)' : ''}</span>
          <div class="btn-grid">
            <button type="button" disabled={n < 3} onClick={() => spaceSelected('x')}>
              <Icon name="space-x" /> Across
            </button>
            <button type="button" disabled={n < 3} onClick={() => spaceSelected('y')}>
              <Icon name="space-y" /> Down
            </button>
          </div>
        </>
      )}
      {one && <p class="hint">These move as one. {MOD} click picks a single item out of the group.</p>}
    </Section>
  );
}

type SetFn = (fn: (e: Draft<Element>) => void, key?: string) => void;

function ImageSection({ el, set }: { el: ImageElement; set: SetFn }) {
  const b = book.value!;
  const a = el.assetId ? b.assets[el.assetId] : undefined;
  const dpi = placedDpi(el, b);
  const minDpi = profile.value?.output.minDpi ?? 300;
  const img = (fn: (e: Draft<ImageElement>) => void, k?: string) => set((e) => e.type === 'image' && fn(e as Draft<ImageElement>), k);
  return (
    <>
      <Section title="Picture">
        {a ? (
          <div class={`dpi ${dpi !== null && dpi < minDpi ? (dpi < minDpi / 2 ? 'bad' : 'warn') : 'good'}`}>
            <b>{a.name}</b>
            <span>
              {a.soft ? (
                <>{a.w} × {a.h} px, soft on purpose, so not checked for sharpness</>
              ) : (
                <>
                  {a.w} × {a.h} px, <strong>{Math.round(dpi ?? 0)} dpi</strong> at this size {dpi !== null && dpi < minDpi ? `(printer needs ${minDpi})` : '✓'}
                </>
              )}
            </span>
          </div>
        ) : (
          <p class="hint">Empty picture frame. Drag an image onto it, or pick one in the Images panel.</p>
        )}
        <div class="btn-grid">
          <button type="button" onClick={() => (panel.value = 'images')}>
            <Icon name="image" /> {a ? 'Replace' : 'Choose'} image
          </button>
          {a && (
            <button type="button" class={cropping.value === el.id ? 'on' : ''} onClick={() => (cropping.value = cropping.value === el.id ? null : el.id)}>
              <Icon name="crop" /> {cropping.value === el.id ? 'Done cropping' : 'Crop & position'}
            </button>
          )}
        </div>
        <Field label="Fit">
          <Seg
            value={el.fit}
            options={[
              { value: 'cover', label: 'Fill frame' },
              { value: 'contain', label: 'Show whole' },
            ]}
            onChange={(f) => img((e) => void (e.fit = f))}
          />
        </Field>
        <Slider label="Zoom" min={1} max={5} step={0.02} value={el.zoom} format={(x) => `${Math.round(x * 100)}%`} onChange={(z) => img((e) => void (e.zoom = z), 'zoom')} />
        <Slider label="Move across" min={-1} max={1} step={0.01} value={el.panX} format={(x) => `${Math.round(x * 100)}`} onChange={(x) => img((e) => void (e.panX = x), 'panx')} />
        <Slider label="Move up/down" min={-1} max={1} step={0.01} value={el.panY} format={(x) => `${Math.round(x * 100)}`} onChange={(y) => img((e) => void (e.panY = y), 'pany')} />
        <Toggle value={el.flipX} label="Mirror" onChange={(x) => img((e) => void (e.flipX = x))} />
      </Section>
      <Section title="Adjust colour" open={false} actions={<button type="button" class="link" onClick={() => img((e) => void (e.adjust = { ...NEUTRAL_ADJUST }))}>Reset</button>}>
        <Slider label="Brightness" min={0.4} max={1.6} step={0.01} value={el.adjust.brightness} format={(x) => `${Math.round(x * 100)}%`} onChange={(x) => img((e) => void (e.adjust.brightness = x), 'br')} />
        <Slider label="Contrast" min={0.4} max={1.6} step={0.01} value={el.adjust.contrast} format={(x) => `${Math.round(x * 100)}%`} onChange={(x) => img((e) => void (e.adjust.contrast = x), 'ct')} />
        <Slider label="Saturation" min={0} max={2} step={0.01} value={el.adjust.saturation} format={(x) => `${Math.round(x * 100)}%`} onChange={(x) => img((e) => void (e.adjust.saturation = x), 'sat')} />
        <Slider label="Black & white" min={0} max={1} step={0.01} value={el.adjust.grayscale} format={(x) => `${Math.round(x * 100)}%`} onChange={(x) => img((e) => void (e.adjust.grayscale = x), 'gr')} />
        <Slider label="Sepia" min={0} max={1} step={0.01} value={el.adjust.sepia} format={(x) => `${Math.round(x * 100)}%`} onChange={(x) => img((e) => void (e.adjust.sepia = x), 'sep')} />
      </Section>
      <Section title="Frame" open={false}>
        <Slider label="Rounded corners" min={0} max={Math.min(el.w, el.h) / 2} step={0.5} value={el.radius} format={(x) => `${x} mm`} onChange={(x) => img((e) => void (e.radius = x), 'rad')} />
        <Slider label="Border" min={0} max={6} step={0.1} value={el.border.width} format={(x) => `${x} mm`} onChange={(x) => img((e) => void (e.border.width = x), 'bw')} />
        {el.border.width > 0 && <ColorField value={el.border.color} onChange={(c) => img((e) => void (e.border.color = c), 'bc')} />}
      </Section>
    </>
  );
}

function TextSection({ el, set }: { el: TextElement; set: SetFn }) {
  const b = book.value!;
  const txt = (fn: (e: Draft<TextElement>) => void, k?: string) => set((e) => e.type === 'text' && fn(e as Draft<TextElement>), k);
  const style = b.styles[el.styleId];
  const over = oversetIds.value.has(el.id);
  return (
    <Section title="Text">
      {over && <p class="warn-box">The text does not fit. Make the box bigger or the text smaller.</p>}
      <button type="button" class="wide" onClick={() => (editingText.value = el.id)}>
        <Icon name="text" /> Edit text
      </button>
      <Field label="Style">
        <Select value={el.styleId} options={Object.values(b.styles).map((s) => ({ value: s.id, label: s.name }))} onChange={(id) => txt((e) => void (e.styleId = id))} />
      </Field>
      <Row>
        <Num label="Size" unit="pt" step={0.5} min={4} value={el.sizePt ?? style?.sizePt ?? 12} onChange={(s) => txt((e) => void (e.sizePt = s), 'size')} />
        <Field label="Colour">
          <ColorField value={el.color ?? style?.color ?? '#000000'} onChange={(c) => txt((e) => void (e.color = c), 'color')} />
        </Field>
      </Row>
      <Field label="Align">
        <Seg
          value={el.align ?? style?.align ?? 'left'}
          options={[
            { value: 'left', label: <Icon name="txt-left" />, title: 'Left' },
            { value: 'center', label: <Icon name="txt-center" />, title: 'Centre' },
            { value: 'right', label: <Icon name="txt-right" />, title: 'Right' },
            { value: 'justify', label: <Icon name="txt-justify" />, title: 'Justify' },
          ]}
          onChange={(a) => txt((e) => void (e.align = a))}
        />
      </Field>
      <Field label="Vertical">
        <Seg
          value={el.valign}
          options={[
            { value: 'top', label: 'Top' },
            { value: 'middle', label: 'Middle' },
            { value: 'bottom', label: 'Bottom' },
          ]}
          onChange={(a) => txt((e) => void (e.valign = a))}
        />
      </Field>
      <Toggle value={Boolean(el.vertical)} label="Vertical text (spines)" onChange={(x) => txt((e) => void (e.vertical = x))} />
      <Field label="Panel behind text" wide>
        <FillField value={el.fill} onChange={(f) => txt((e) => void (e.fill = f), 'fill')} />
      </Field>
      {el.fill.type !== 'none' && <Slider label="Padding" min={0} max={20} step={0.5} value={el.padding} format={(x) => `${x} mm`} onChange={(x) => txt((e) => void (e.padding = x), 'pad')} />}
      {(el.sizePt || el.color || el.align) && (
        <button type="button" class="link" onClick={() => txt((e) => void (delete e.sizePt, delete e.color, delete e.align))}>
          Reset to style
        </button>
      )}
    </Section>
  );
}

function ShapeSection({ el, set }: { el: ShapeElement; set: SetFn }) {
  const sh = (fn: (e: Draft<ShapeElement>) => void, k?: string) => set((e) => e.type === 'shape' && fn(e as Draft<ShapeElement>), k);
  return (
    <Section title={el.shape === 'ornament' ? 'Ornament' : 'Shape'}>
      {el.shape === 'ornament' ? (
        <div class="orn-grid small">
          {ORNAMENTS.map((o) => {
            const { viewBox, inner } = ornamentSvg(o.id, 1.6);
            return (
              <button type="button" class={el.ornament === o.id ? 'on' : ''} title={o.name} onClick={() => sh((e) => void (e.ornament = o.id))}>
                <svg viewBox={viewBox} dangerouslySetInnerHTML={{ __html: inner }} />
              </button>
            );
          })}
        </div>
      ) : (
        <Field label="Shape">
          <Seg
            value={el.shape}
            options={[
              { value: 'rect', label: 'Box' },
              { value: 'ellipse', label: 'Oval' },
              { value: 'line', label: 'Line' },
            ]}
            onChange={(s) => sh((e) => void (e.shape = s))}
          />
        </Field>
      )}
      {el.shape !== 'line' && (
        <Field label={el.shape === 'ornament' ? 'Colour' : 'Fill'} wide>
          <FillField value={el.fill} onChange={(f) => sh((e) => void (e.fill = f), 'fill')} />
        </Field>
      )}
      <Slider
        label={el.shape === 'ornament' ? 'Line weight' : 'Outline'}
        min={0}
        max={el.shape === 'ornament' ? 6 : 5}
        step={0.1}
        value={el.stroke.width}
        format={(x) => (el.shape === 'ornament' ? `${x}` : `${x} mm`)}
        onChange={(x) => sh((e) => void (e.stroke.width = x), 'sw')}
      />
      {el.shape !== 'ornament' && el.stroke.width > 0 && <ColorField value={el.stroke.color} onChange={(c) => sh((e) => void (e.stroke.color = c), 'sc')} />}
      {el.shape === 'rect' && (
        <>
          <Slider label="Rounded corners" min={0} max={Math.min(el.w, el.h) / 2} step={0.5} value={el.radius} format={(x) => `${x} mm`} onChange={(x) => sh((e) => void (e.radius = x), 'rad')} />
          <Toggle value={Boolean(el.double)} label="Double line frame" onChange={(x) => sh((e) => void (e.double = x))} />
        </>
      )}
    </Section>
  );
}

function TocSection({ el, set }: { el: TocElement; set: SetFn }) {
  const b = book.value!;
  const t = (fn: (e: Draft<TocElement>) => void, k?: string) => set((e) => e.type === 'toc' && fn(e as Draft<TocElement>), k);
  return (
    <Section title="Contents">
      <p class="hint">Lists every text chapter, and any page given a contents entry, with its page number.</p>
      <Field label="Style">
        <Select value={el.styleId} options={Object.values(b.styles).map((s) => ({ value: s.id, label: s.name }))} onChange={(id) => t((e) => void (e.styleId = id))} />
      </Field>
      <Toggle value={el.leader} label="Dotted leaders" onChange={(x) => t((e) => void (e.leader = x))} />
      <Field label="Colour">
        <ColorField value={el.color ?? b.styles[el.styleId]?.color ?? '#000'} onChange={(c) => t((e) => void (e.color = c), 'c')} />
      </Field>
    </Section>
  );
}
