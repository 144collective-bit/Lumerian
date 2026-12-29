import type { Draft } from 'immer';
import { useState } from 'preact/hooks';
import { uid } from '../../model/defaults';
import type { TextStyle } from '../../model/types';
import { FONT_LIST, fontStack } from '../../render/fonts';
import { applyHouseStyle, HOUSE_STYLES, relabel } from '../../model/houseStyles';
import { DEFAULT_DESIGN } from '../../model/defaults';
import type { BookDesign } from '../../model/types';
import { book, profile, update } from '../../store/state';
import { dialog } from '../ui';
import { ColorField, Field, FontPicker, Icon, Num, Row, Section, Seg, Select, Toggle } from '../controls';

const LABELS: { value: BookDesign['chapterLabel']; label: string }[] = [
  { value: 'chapter-words', label: 'Chapter One' },
  { value: 'chapter-number', label: 'Chapter 1' },
  { value: 'words', label: 'One' },
  { value: 'number', label: '1' },
  { value: 'roman', label: 'I' },
  { value: 'none', label: 'None' },
];

/** Whole-book typography: house styles and how chapters open. */
function DesignSections() {
  const b = book.value!;
  const p = profile.value;
  const d = b.design ?? DEFAULT_DESIGN;
  const setD = (fn: (x: BookDesign) => void) =>
    update((draft) => {
      draft.design = { ...(draft.design ?? DEFAULT_DESIGN) };
      fn(draft.design);
      relabel(draft as never);
    });
  return (
    <>
      <Section title="House style">
        <p class="hint">Restyles the whole book: fonts, sizes, chapter openings, scene breaks, margins and page numbers. Undo puts it back.</p>
        <div class="hs-mini">
          {HOUSE_STYLES.map((hs) => (
            <button type="button" class={d.houseStyle === hs.id ? 'on' : ''} title={hs.blurb} onClick={() => p && update((draft) => applyHouseStyle(draft as never, hs, p))}>
              <b style={{ fontFamily: fontStack(hs.styles.chapter?.font ?? 'EB Garamond'), color: hs.styles.chapter?.color }}>{hs.name}</b>
              <span>
                {hs.swatches.slice(0, 4).map((c) => (
                  <i style={{ background: c }} />
                ))}
              </span>
            </button>
          ))}
        </div>
      </Section>
      <Section title="Chapter openings" open={false}>
        <Field label="Chapter numbers">
          <Select value={d.chapterLabel} options={LABELS} onChange={(v) => setD((x) => void (x.chapterLabel = v))} />
        </Field>
        <Toggle label="Drop caps" value={d.dropCaps} onChange={(v) => setD((x) => void (x.dropCaps = v))} />
        <Toggle label="First line in small capitals" value={d.leadSmallCaps} onChange={(v) => setD((x) => void (x.leadSmallCaps = v))} />
        <Toggle label="Old-style figures" value={d.oldstyleNums} onChange={(v) => setD((x) => void (x.oldstyleNums = v))} />
        <Field label="Space above chapter titles">
          <Num label="" unit="%" step={1} min={0} max={50} value={Math.round(d.chapterSink * 100)} onChange={(v) => setD((x) => void (x.chapterSink = v / 100))} />
        </Field>
        <Field label="Scene breaks">
          <Seg
            value={d.sceneBreak}
            options={[
              { value: 'asterism', label: '⁂' },
              { value: 'bullets', label: '• • •' },
              { value: 'ornament', label: '❦', title: 'Ornament' },
              { value: 'rule', label: '—' },
              { value: 'space', label: 'Space' },
            ]}
            onChange={(v) => setD((x) => void (x.sceneBreak = v))}
          />
        </Field>
        <Field label="Left-hand running head">
          <Seg value={d.versoHead} options={[{ value: 'title', label: 'Book title' }, { value: 'author', label: 'Author' }]} onChange={(v) => setD((x) => void (x.versoHead = v))} />
        </Field>
      </Section>
    </>
  );
}

const PAIRINGS: { name: string; heading: string; body: string }[] = [
  { name: 'Classical', heading: 'Cinzel', body: 'EB Garamond' },
  { name: 'Elegant', heading: 'Playfair Display', body: 'Lora' },
  { name: 'Literary', heading: 'Cormorant Garamond', body: 'Crimson Pro' },
  { name: 'Old world', heading: 'IM Fell English', body: 'Libre Baskerville' },
  { name: 'Modern', heading: 'Josefin Sans', body: 'Fraunces' },
  { name: 'Children', heading: 'Fredoka', body: 'Nunito' },
];

export function StylesPanel() {
  const b = book.value;
  const [open, setOpen] = useState<string | null>('body');
  if (!b) return null;
  const set = (id: string, fn: (s: Draft<TextStyle>) => void, k: string) => update((d) => d.styles[id] && fn(d.styles[id]), { coalesce: `style:${id}:${k}` });
  const applyPairing = (heading: string, body: string) =>
    update((d) => {
      for (const s of Object.values(d.styles)) {
        if (['title', 'chapter', 'label', 'heading', 'running'].includes(s.id)) s.font = heading;
        else if (['body', 'lead', 'caption', 'subtitle', 'folio', 'quote'].includes(s.id)) s.font = body;
      }
    });
  return (
    <div class="panel-body">
      <DesignSections />
      <Section title="Font pairings" open={false}>
        <div class="pairings">
          {PAIRINGS.filter((pr) => FONT_LIST.some((f) => f.name === pr.heading)).map((pr) => (
            <button type="button" onClick={() => applyPairing(pr.heading, pr.body)} title={`${pr.heading} with ${pr.body}`}>
              <b style={{ fontFamily: fontStack(pr.heading) }}>{pr.name}</b>
              <span style={{ fontFamily: fontStack(pr.body) }}>
                {pr.heading} with {pr.body}
              </span>
            </button>
          ))}
        </div>
      </Section>
      <Section
        title="Text styles"
        actions={
          <button
            type="button"
            class="link"
            onClick={() => {
              const id = uid('s');
              update((d) => void (d.styles[id] = { ...structuredClone(b.styles.body), id, name: 'New style', indent: 0, align: 'left' }));
              setOpen(id);
            }}
          >
            + New
          </button>
        }
      >
        <p class="hint">Change a style and every text box and chapter using it updates.</p>
        {Object.values(b.styles).map((s) => (
          <div class={`style-item${open === s.id ? ' open' : ''}`}>
            <button type="button" class="style-head" onClick={() => setOpen(open === s.id ? null : s.id)}>
              <span style={{ fontFamily: fontStack(s.font), fontStyle: s.italic ? 'italic' : 'normal', fontWeight: s.weight, textTransform: s.uppercase ? 'uppercase' : 'none', letterSpacing: `${s.tracking}em` }}>{s.name}</span>
              <i>
                <b class="style-dot" style={{ background: s.color }} title={`Colour ${s.color}`} />
                {s.font} {s.sizePt}pt
              </i>
            </button>
            {open === s.id && (
              <div class="style-body">
                <Field label="Name">
                  <input value={s.name} onInput={(e) => set(s.id, (x) => void (x.name = (e.currentTarget as HTMLInputElement).value), 'name')} />
                </Field>
                <Field label="Font">
                  <FontPicker value={s.font} onChange={(f) => set(s.id, (x) => void (x.font = f), 'font')} />
                </Field>
                <Row>
                  <Num label="Size" unit="pt" step={0.5} min={4} value={s.sizePt} onChange={(v) => set(s.id, (x) => void (x.sizePt = v), 'size')} />
                  <Num label="Line spacing" step={0.05} min={0.8} max={3} value={s.leading} onChange={(v) => set(s.id, (x) => void (x.leading = v), 'lead')} />
                </Row>
                <Row>
                  <Num label="Letter spacing" unit="em" step={0.01} value={s.tracking} onChange={(v) => set(s.id, (x) => void (x.tracking = v), 'track')} />
                  <Num label="Indent" unit="em" step={0.1} min={0} value={s.indent} onChange={(v) => set(s.id, (x) => void (x.indent = v), 'indent')} />
                </Row>
                <Row>
                  <Num label="Space before" unit="mm" step={0.5} min={0} value={s.spaceBefore} onChange={(v) => set(s.id, (x) => void (x.spaceBefore = v), 'sb')} />
                  <Num label="Space after" unit="mm" step={0.5} min={0} value={s.spaceAfter} onChange={(v) => set(s.id, (x) => void (x.spaceAfter = v), 'sa')} />
                </Row>
                <Field label="Colour">
                  <ColorField value={s.color} onChange={(c) => set(s.id, (x) => void (x.color = c), 'color')} />
                </Field>
                <Field label="Align">
                  <Seg
                    value={s.align}
                    options={[
                      { value: 'left', label: 'Left' },
                      { value: 'center', label: 'Centre' },
                      { value: 'right', label: 'Right' },
                      { value: 'justify', label: 'Justify' },
                    ]}
                    onChange={(a) => set(s.id, (x) => void (x.align = a), 'align')}
                  />
                </Field>
                <div class="toggles">
                  <Toggle value={s.weight === 700} label="Bold" onChange={(v) => set(s.id, (x) => void (x.weight = v ? 700 : 400), 'bold')} />
                  <Toggle value={s.italic} label="Italic" onChange={(v) => set(s.id, (x) => void (x.italic = v), 'italic')} />
                  <Toggle value={s.uppercase} label="Capitals" onChange={(v) => set(s.id, (x) => void (x.uppercase = v), 'caps')} />
                </div>
              </div>
            )}
          </div>
        ))}
      </Section>
      <Section title="Swatches">
        <p class="hint">Your book's colours. They appear in every colour picker.</p>
        <div class="swatch-edit">
          {b.swatches.map((c, i) => (
            <span class="sw" style={{ background: c }} title={c}>
              <button type="button" onClick={() => update((d) => void d.swatches.splice(i, 1))} title="Remove">
                ×
              </button>
            </span>
          ))}
          <label class="sw add" title="Add a colour">
            +
            <input type="color" onChange={(e) => update((d) => void d.swatches.push((e.currentTarget as HTMLInputElement).value))} />
          </label>
        </div>
        <button type="button" class="wide" onClick={() => (dialog.value = 'colours')}>
          <Icon name="drop" /> Change a colour all over
        </button>
      </Section>
    </div>
  );
}
