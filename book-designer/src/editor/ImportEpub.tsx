import { useMemo, useRef, useState } from 'preact/hooks';
import { buildBook, estimateLength, type BuildOptions } from '../epub/build';
import { analyseEpub, arrange, suggestLabels, type EpubPlan, type PlanItem } from '../epub/plan';
import { HOUSE_STYLES, type HouseStyle } from '../model/houseStyles';
import { chapterLabel, ROLE_LIST, ROLES } from '../model/matter';
import type { BookDesign, Matter, SectionRole } from '../model/types';
import { resolveProfile, sizePresets } from '../profiles';
import { fontStack } from '../render/fonts';
import { ornamentSvg } from '../render/ornaments';
import { saveBook } from '../store/db';

/**
 * EPUB formatter: read an ebook, review how its sections were recognised and
 * arranged, pick a house style, and build an arranged, editable print book.
 */

const MATTER_LABEL: Record<Matter, string> = { front: 'Front matter', body: 'Main text', back: 'Back matter' };

const LABEL_OPTIONS: { value: BookDesign['chapterLabel'] | 'house'; label: string }[] = [
  { value: 'house', label: 'House style default' },
  { value: 'chapter-words', label: 'Chapter One' },
  { value: 'chapter-number', label: 'Chapter 1' },
  { value: 'words', label: 'One' },
  { value: 'number', label: '1' },
  { value: 'roman', label: 'I' },
  { value: 'none', label: 'No chapter numbers' },
];

function StyleCard({ hs, on, onPick, sample }: { hs: HouseStyle; on: boolean; onPick: () => void; sample: { title: string; text: string } }) {
  const s = (id: string) => ({ ...hs.styles.body, ...hs.styles[id] });
  const css = (id: string, scale = 1) => {
    const st = s(id);
    return {
      fontFamily: fontStack(st.font ?? 'EB Garamond'),
      fontSize: `${(st.sizePt ?? 12) * 0.95 * scale}px`,
      letterSpacing: `${st.tracking ?? 0}em`,
      fontWeight: st.weight ?? 400,
      fontStyle: st.italic ? 'italic' : 'normal',
      textTransform: st.uppercase ? ('uppercase' as const) : ('none' as const),
      color: st.color,
      textAlign: st.align,
      lineHeight: st.leading ?? 1.3,
    };
  };
  const orn = hs.design.chapterOrnament ? ornamentSvg(hs.design.chapterOrnament, 1.4) : null;
  const label = chapterLabel(1, hs.design.chapterLabel);
  const body = s('body');
  const labelCss = css('chapter-label', hs.design.chapterLabel === 'number' ? 0.6 : 1);
  return (
    <button type="button" class={`hs-card${on ? ' on' : ''}`} onClick={onPick}>
      <span class="hs-page" style={{ background: '#fdfcf8' }}>
        <span style={{ display: 'block', height: `${hs.design.chapterSink * 70}px` }} />
        {label && <span style={{ ...labelCss, display: 'block', marginBottom: '3px' }}>{label}</span>}
        <span style={{ ...css('chapter', 0.75), display: 'block' }}>{sample.title}</span>
        {orn && (
          <span style={{ display: 'block', textAlign: 'center', color: hs.styles['chapter-label']?.color, margin: '4px 0 2px' }}>
            <svg viewBox={orn.viewBox} style={{ width: '22px', height: 'auto' }} fill="none" dangerouslySetInnerHTML={{ __html: orn.inner }} />
          </span>
        )}
        <span class={`hs-text${hs.design.dropCaps ? ' dc' : ''}`} style={{ ...css('body', 0.62), display: 'block', marginTop: '7px', textAlign: body.align === 'justify' ? 'justify' : 'left', ['--dc' as string]: hs.styles['chapter-label']?.color, ['--dcf' as string]: fontStack(s('chapter').font ?? 'EB Garamond') }}>
          {hs.design.leadSmallCaps ? <span style={{ fontVariantCaps: 'small-caps', letterSpacing: '0.04em' }}>{sample.text.slice(0, 38)}</span> : sample.text.slice(0, 38)}
          {sample.text.slice(38)}
        </span>
      </span>
      <span class="hs-name">
        <b>{hs.name}</b>
        <small>{hs.blurb}</small>
        <span class="hs-sw">
          {hs.swatches.map((c) => (
            <i style={{ background: c }} />
          ))}
        </span>
      </span>
    </button>
  );
}

function ReviewRow({ it, index, count, onChange, onMove, open, onOpen }: { it: PlanItem; index: number; count: number; onChange: (p: Partial<PlanItem>) => void; onMove: (d: -1 | 1) => void; open: boolean; onOpen: () => void }) {
  return (
    <div class={`rv-row${it.include ? '' : ' off'}${open ? ' open' : ''}`}>
      <input type="checkbox" checked={it.include} title={it.include ? 'Leave out' : 'Keep'} onChange={(e) => onChange({ include: e.currentTarget.checked })} />
      <select
        value={it.role}
        onChange={(e) => {
          const role = e.currentTarget.value as SectionRole;
          onChange({ role, matter: role === 'other' ? it.matter : ROLES[role].matter });
        }}
      >
        {ROLE_LIST.map((r) => (
          <option value={r}>{ROLES[r].label}</option>
        ))}
      </select>
      <input class="rv-title" value={it.title} placeholder={it.role === 'chapter' ? '(numbered only)' : ROLES[it.role].label} onInput={(e) => onChange({ title: e.currentTarget.value })} />
      <span class="rv-words" title={`${it.words} words${it.images ? `, ${it.images} picture(s)` : ''}`}>
        {it.words >= 1000 ? `${(it.words / 1000).toFixed(1)}k` : it.words}
        {it.images ? ' ▣' : ''}
      </span>
      <span class="rv-tools">
        <button type="button" class="ghost" disabled={index === 0} onClick={() => onMove(-1)} title="Move up">
          ↑
        </button>
        <button type="button" class="ghost" disabled={index === count - 1} onClick={() => onMove(1)} title="Move down">
          ↓
        </button>
        <button type="button" class="ghost" onClick={onOpen} title="Show the start of this section">
          {open ? '▾' : '▸'}
        </button>
      </span>
      {open && (
        <div class="rv-more">
          <p>{it.excerpt || <i>No text.</i>}</p>
          <small>
            {it.source} · {it.note}
            {it.number !== null ? ` · numbered ${it.number} in the ebook` : ''}
          </small>
          <label>
            Place in{' '}
            <select value={it.matter} onChange={(e) => onChange({ matter: e.currentTarget.value as Matter })}>
              <option value="front">Front matter</option>
              <option value="body">Main text</option>
              <option value="back">Back matter</option>
            </select>
          </label>
        </div>
      )}
    </div>
  );
}

export function ImportEpubDialog({ onClose }: { onClose: () => void }) {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [plan, setPlan] = useState<EpubPlan | null>(null);
  const [items, setItems] = useState<PlanItem[]>([]);
  const [openKey, setOpenKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [gen, setGen] = useState({ halfTitle: true, titlePage: true, copyright: true, contents: true });
  const [style, setStyle] = useState('classic');
  const [size, setSize] = useState(0);
  const [labels, setLabels] = useState<BookDesign['chapterLabel'] | 'house'>('house');
  const [cover, setCover] = useState<'designed' | 'epub-art'>('designed');
  const [meta, setMeta] = useState({ title: '', subtitle: '', author: '', publisher: '', year: '', isbn: '', language: 'en', description: '' });
  const file = useRef<HTMLInputElement>(null);

  const read = async (f: File) => {
    setError(null);
    setBusy('Reading the ebook…');
    try {
      await new Promise((r) => setTimeout(r, 30));
      const p = analyseEpub(new Uint8Array(await f.arrayBuffer()), f.name);
      setPlan(p);
      setItems(p.items);
      setMeta({ title: p.meta.title, subtitle: p.meta.subtitle, author: p.meta.author, publisher: p.meta.publisher, year: p.meta.date || String(new Date().getFullYear()), isbn: p.meta.isbn, language: p.meta.language, description: p.meta.description });
      if (suggestLabels(p.items) === 'none') setLabels('none');
      setStep(2);
    } catch (err) {
      setError(`Could not read “${f.name}”: ${(err as Error).message}`);
    }
    setBusy(null);
  };

  const change = (key: string, p: Partial<PlanItem>) => setItems((list) => list.map((i) => (i.key === key ? { ...i, ...p } : i)));
  const move = (index: number, d: -1 | 1) =>
    setItems((list) => {
      const next = [...list];
      const [it] = next.splice(index, 1);
      const to = index + d;
      // Moving across a matter boundary changes where it belongs.
      const neighbour = list[to];
      next.splice(to, 0, neighbour && neighbour.matter !== it.matter ? { ...it, matter: neighbour.matter } : it);
      return next;
    });

  const kept = items.filter((i) => i.include);
  const counts = {
    front: kept.filter((i) => i.matter === 'front').length,
    chapters: kept.filter((i) => i.matter === 'body' && i.role !== 'part').length,
    parts: kept.filter((i) => i.role === 'part').length,
    back: kept.filter((i) => i.matter === 'back').length,
    out: items.length - kept.length,
    words: kept.reduce((n, i) => n + i.words, 0),
  };
  const hasCopyright = kept.some((i) => i.role === 'copyright');
  const sample = useMemo(() => {
    const ch = items.find((i) => i.include && i.matter === 'body' && i.role === 'chapter' && i.title) ?? items.find((i) => i.include && i.role === 'chapter' && i.title) ?? items.find((i) => i.include && i.matter === 'body');
    const text = (ch?.excerpt ?? 'It was a bright cold day in April, and the clocks were striking thirteen.').replace(/^[^A-Za-z“"‘']+/, '');
    return { title: ch?.title || 'The First Chapter', text: text.slice(0, 150) + (text.length > 150 ? '…' : '') };
  }, [items]);

  const length = useMemo(() => {
    const hs = HOUSE_STYLES.find((h) => h.id === style)!;
    const preset = sizePresets[size];
    return estimateLength(hs, resolveProfile(preset.profileId, preset.trim), kept);
  }, [style, size, items]);

  const build = async () => {
    if (!plan) return;
    const hs = HOUSE_STYLES.find((h) => h.id === style)!;
    const preset = sizePresets[size];
    const opts: BuildOptions = {
      houseStyle: style,
      profileId: preset.profileId,
      customTrim: preset.trim,
      chapterLabel: labels === 'house' ? hs.design.chapterLabel : labels,
      meta: { ...meta, title: meta.title.trim() || 'Untitled Book' },
      ...gen,
      copyright: gen.copyright && !hasCopyright,
      cover,
    };
    setBusy('Arranging the book…');
    try {
      const b = await buildBook(plan, items, opts, setBusy);
      setBusy('Saving…');
      await saveBook(b);
      location.hash = `#/book/${b.id}`;
    } catch (err) {
      setError(`Could not build the book: ${(err as Error).message}`);
      setBusy(null);
    }
  };

  const groups: Matter[] = ['front', 'body', 'back'];
  return (
    <div class="modal-back" onClick={() => !busy && step === 1 && onClose()}>
      <div class="modal wide epub-wiz" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Format an EPUB">
        <header>
          <h2>Format an EPUB</h2>
          <ol class="wiz-steps">
            <li class={step === 1 ? 'on' : ''}>Ebook</li>
            <li class={step === 2 ? 'on' : ''}>Arrange</li>
            <li class={step === 3 ? 'on' : ''}>Style</li>
          </ol>
          <button type="button" class="x" onClick={onClose} disabled={!!busy} aria-label="Close">
            ×
          </button>
        </header>

        {step === 1 && (
          <div class="modal-body">
            <button
              type="button"
              class="epub-drop"
              onClick={() => file.current?.click()}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                const f = e.dataTransfer?.files[0];
                if (f) read(f);
              }}
            >
              <b>Choose an EPUB file</b>
              <span>or drop it here</span>
            </button>
            <input ref={file} type="file" accept=".epub,application/epub+zip" hidden onChange={(e) => {
              const f = e.currentTarget.files?.[0];
              if (f) read(f);
              e.currentTarget.value = '';
            }} />
            <ul class="steps">
              <li><b>Arrange.</b> Sections are recognised from the ebook's markup, contents and headings, then put in publisher order: half-title, title, copyright, dedication, contents, foreword… the chapters… afterword, notes, index.</li>
              <li><b>Review.</b> Rename, reorder, leave out or re-label anything before the book is built.</li>
              <li><b>Style.</b> Pick a house style. Chapters open on right-hand pages, front matter is numbered i, ii, iii and the text from 1.</li>
              <li><b>Edit and export.</b> The result is an ordinary book here: edit it, check it, then export print PDFs or a restyled EPUB.</li>
            </ul>
            <p class="hint">EPUBs with DRM cannot be read. The ebook is read in this browser and not uploaded anywhere.</p>
            {error && <p class="warn-box">{error}</p>}
          </div>
        )}

        {step === 2 && plan && (
          <div class="modal-body">
            <div class="rv-summary">
              <span class="pf info">{counts.front} front</span>
              {counts.parts > 0 && <span class="pf info">{counts.parts} parts</span>}
              <span class="pf info">{counts.chapters} in the main text</span>
              <span class="pf info">{counts.back} back</span>
              {counts.out > 0 && <span class="pf warn">{counts.out} left out</span>}
              <span class="spacer" />
              <span class="hint">{counts.words.toLocaleString()} words</span>
              <button type="button" onClick={() => setItems(arrange(items))} title="Sort into the standard order of a published book">
                Publisher order
              </button>
            </div>
            <div class="rv-list">
              {groups.map((g) => {
                const rows = items.map((it, i) => ({ it, i })).filter(({ it }) => it.matter === g);
                return (
                  <div class="rv-group">
                    <h3>{MATTER_LABEL[g]}</h3>
                    {g === 'front' && (
                      <div class="rv-gen">
                        <label><input type="checkbox" checked={gen.halfTitle} onChange={(e) => setGen({ ...gen, halfTitle: e.currentTarget.checked })} /> Half-title</label>
                        <label><input type="checkbox" checked={gen.titlePage} onChange={(e) => setGen({ ...gen, titlePage: e.currentTarget.checked })} /> Title page</label>
                        <label title={hasCopyright ? 'The ebook has its own copyright page' : ''}>
                          <input type="checkbox" checked={gen.copyright || hasCopyright} disabled={hasCopyright} onChange={(e) => setGen({ ...gen, copyright: e.currentTarget.checked })} /> Copyright page{hasCopyright ? ' (from the ebook)' : ''}
                        </label>
                        <label><input type="checkbox" checked={gen.contents} onChange={(e) => setGen({ ...gen, contents: e.currentTarget.checked })} /> Contents</label>
                        <small>made fresh in the chosen style</small>
                      </div>
                    )}
                    {rows.length === 0 && <p class="hint">Nothing here.</p>}
                    {rows.map(({ it, i }) => (
                      <ReviewRow key={it.key} it={it} index={i} count={items.length} onChange={(p) => change(it.key, p)} onMove={(d) => move(i, d)} open={openKey === it.key} onOpen={() => setOpenKey(openKey === it.key ? null : it.key)} />
                    ))}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {step === 3 && plan && (
          <div class="modal-body">
            {length.tooLong && (
              <p class="warn-box">
                At about {length.pages.toLocaleString()} pages, this printer asks for a gutter of about {length.gutter} mm (it adds 1 mm for every 10 pages), more than the page can give. Pick a house style with
                smaller type, or split it into volumes: on the Arrange step, leave out the second half, then format the ebook again for volume two.
              </p>
            )}
            <div class="hs-grid">
              {HOUSE_STYLES.map((hs) => (
                <StyleCard hs={hs} on={style === hs.id} onPick={() => setStyle(hs.id)} sample={sample} />
              ))}
            </div>
            <div class="wiz-cols">
              <div class="wiz-col">
                <label class="field">
                  <span>Title</span>
                  <input value={meta.title} onInput={(e) => setMeta({ ...meta, title: e.currentTarget.value })} />
                </label>
                <label class="field">
                  <span>Subtitle</span>
                  <input value={meta.subtitle} onInput={(e) => setMeta({ ...meta, subtitle: e.currentTarget.value })} />
                </label>
                <label class="field">
                  <span>Author</span>
                  <input value={meta.author} onInput={(e) => setMeta({ ...meta, author: e.currentTarget.value })} />
                </label>
                <div class="row2">
                  <label class="field">
                    <span>Publisher</span>
                    <input value={meta.publisher} onInput={(e) => setMeta({ ...meta, publisher: e.currentTarget.value })} />
                  </label>
                  <label class="field">
                    <span>Year</span>
                    <input value={meta.year} onInput={(e) => setMeta({ ...meta, year: e.currentTarget.value })} />
                  </label>
                </div>
                <label class="field">
                  <span>ISBN for the print edition</span>
                  <input value={meta.isbn} placeholder="An ebook ISBN cannot be reused in print" onInput={(e) => setMeta({ ...meta, isbn: e.currentTarget.value })} />
                </label>
              </div>
              <div class="wiz-col">
                <label class="field">
                  <span>Size</span>
                  <select value={size} onChange={(e) => setSize(Number(e.currentTarget.value))}>
                    {sizePresets.map((s, i) => (
                      <option value={i}>
                        {s.label}
                        {s.verified ? ' ✓' : ''}
                      </option>
                    ))}
                  </select>
                </label>
                <label class="field">
                  <span>Chapter numbers</span>
                  <select value={labels} onChange={(e) => setLabels(e.currentTarget.value as typeof labels)}>
                    {LABEL_OPTIONS.map((o) => (
                      <option value={o.value}>{o.label}</option>
                    ))}
                  </select>
                </label>
                <div class="field">
                  <span>Cover</span>
                  <div class="seg">
                    <button type="button" class={cover === 'designed' ? 'on' : ''} onClick={() => setCover('designed')}>
                      Designed in the house style
                    </button>
                    <button type="button" class={cover === 'epub-art' ? 'on' : ''} disabled={!plan.coverPath} onClick={() => setCover('epub-art')} title={plan.coverPath ? '' : 'This ebook has no cover picture'}>
                      Use the ebook's cover art
                    </button>
                  </div>
                </div>
                <label class="field">
                  <span>Back-cover description</span>
                  <textarea rows={4} value={meta.description} onInput={(e) => setMeta({ ...meta, description: e.currentTarget.value })} />
                </label>
              </div>
            </div>
            {error && <p class="warn-box">{error}</p>}
          </div>
        )}

        <footer class="modal-foot">
          <span class="hint">{busy ?? (plan ? `${plan.fileName} · ${items.length} sections found${step === 3 ? ` · about ${length.pages.toLocaleString()} pages` : ''}` : '')}</span>
          <span class="btn-row">
            {step > 1 && (
              <button type="button" disabled={!!busy} onClick={() => setStep((step - 1) as 1 | 2)}>
                Back
              </button>
            )}
            {step === 2 && (
              <button type="button" class="primary" disabled={!kept.length} onClick={() => setStep(3)}>
                Next: style
              </button>
            )}
            {step === 3 && (
              <button type="button" class="primary" disabled={!!busy} onClick={build}>
                Format book
              </button>
            )}
          </span>
        </footer>
      </div>
    </div>
  );
}
