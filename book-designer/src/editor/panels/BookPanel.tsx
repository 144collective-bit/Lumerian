import { useRef } from 'preact/hooks';
import { book, layout, profile, update } from '../../store/state';
import { addChapter } from '../actions';
import { Field, Icon, Num, Row, Section, Seg } from '../controls';
import { dialog } from '../ui';
import { roman } from '../../model/matter';
import { volumeName } from '../../model/volumes';
import { indexSection, indexTerms } from '../../model/indexing';
import { addEndnotes, endnotesSection, footMaxWords, longNoteCount, noteCount, removeEndnotes } from '../../model/notes';

export function BookPanel() {
  const b = book.value;
  const p = profile.value;
  const l = layout.value;
  const md = useRef<HTMLInputElement>(null);
  if (!b || !p) return null;
  const meta = (k: 'title' | 'subtitle' | 'author' | 'publisher' | 'year' | 'isbn') => (
    <Field label={{ title: 'Title', subtitle: 'Subtitle', author: 'Author', publisher: 'Publisher', year: 'Year', isbn: 'ISBN' }[k]}>
      <input value={b.meta[k]} onInput={(e) => update((d) => void (d.meta[k] = (e.currentTarget as HTMLInputElement).value), { coalesce: `meta:${k}` })} />
    </Field>
  );
  const pages = l?.pages.length ?? 0;
  return (
    <div class="panel-body">
      <Section title="Details">
        {meta('title')}
        {meta('subtitle')}
        {meta('author')}
        <Row>
          {meta('publisher')}
          {meta('year')}
        </Row>
        {meta('isbn')}
        <Row>
          <Field label="Language" hint="Used to hyphenate text, e.g. en, en-GB, fr">
            <input value={b.meta.language ?? 'en'} onInput={(e) => update((d) => void (d.meta.language = (e.currentTarget as HTMLInputElement).value), { coalesce: 'meta:lang' })} />
          </Field>
        </Row>
        <Field label="Description (back cover, ebook)">
          <textarea rows={4} value={b.meta.description ?? ''} onInput={(e) => update((d) => void (d.meta.description = (e.currentTarget as HTMLTextAreaElement).value), { coalesce: 'meta:desc' })} />
        </Field>
        <p class="hint">Title pages and covers made from layouts take these when created. Running heads use the title.</p>
      </Section>
      <Section title="Size & printer">
        <dl class="facts">
          <dt>Page</dt>
          <dd>
            {p.trim.w} × {p.trim.h} mm
          </dd>
          <dt>Printer</dt>
          <dd>
            {p.printer} · {p.name}
          </dd>
          <dt>Bleed</dt>
          <dd>{p.bleed} mm all round</dd>
          <dt>Pages</dt>
          <dd>
            {pages}
            {pages % 2 ? ' (odd: a blank last page will be added)' : ''}
          </dd>
          <dt>Spine quiet area</dt>
          <dd>{l?.requiredSpine ?? '–'} mm at this page count</dd>
        </dl>
        {b.meta.volume && b.meta.volume.of > 1 && (
          <p class="hint">
            {volumeName(b.meta.volume.n)} of {roman(b.meta.volume.of)}.
          </p>
        )}
        {l?.gutterShort ? <p class="warn-box">Too long for the printer's gutter rule at this size: split it into volumes, or use smaller type.</p> : null}
        <button type="button" onClick={() => (dialog.value = 'volumes')} title="Make a book for each volume; this one stays as it is">
          Split into volumes…
        </button>
        {b.customTrim && <p class="warn-box">This size uses YouLovePrint's A4 hardback rules on a different page size. Check the size, bleed and cover wrap with the printer before ordering.</p>}
      </Section>
      <Section title="Margins">
        <p class="hint">Text chapters and new layouts use these, in mm from the trim edge. Anything under the printer's quiet area is raised automatically.</p>
        <Row>
          <Num label="Top" unit="mm" step={0.5} min={0} value={b.margins.top} onChange={(v) => update((d) => void (d.margins.top = v), { coalesce: 'm-top' })} />
          <Num label="Bottom" unit="mm" step={0.5} min={0} value={b.margins.bottom} onChange={(v) => update((d) => void (d.margins.bottom = v), { coalesce: 'm-bottom' })} />
        </Row>
        <Row>
          <Num label="Outside" unit="mm" step={0.5} min={0} value={b.margins.outside} onChange={(v) => update((d) => void (d.margins.outside = v), { coalesce: 'm-out' })} />
          <Num label="Inside (gutter)" unit="mm" step={0.5} min={0} value={b.margins.inside} onChange={(v) => update((d) => void (d.margins.inside = v), { coalesce: 'm-in' })} />
        </Row>
        {l?.raised.length ? <p class="warn-box">Raised to the printer's minimum: {l.raised.join(', ')}.</p> : null}
      </Section>
      <Section title="Page numbers">
        <Field label="Front matter">
          <Seg
            value={b.numbering.frontMatter ?? 'continuous'}
            options={[
              { value: 'roman', label: 'Roman (i, ii…)', title: 'Publisher style: front matter in roman numerals, the main text starts again at 1' },
              { value: 'continuous', label: 'Continuous' },
            ]}
            onChange={(v) => update((d) => void (d.numbering.frontMatter = v))}
          />
        </Field>
        {b.numbering.frontMatter !== 'roman' && (
          <Num label="Number 1 is printed on page" step={1} min={1} value={b.numbering.startAt} onChange={(v) => update((d) => void (d.numbering.startAt = Math.round(v)), { coalesce: 'num' })} />
        )}
        <Field label="Position">
          <Seg
            value={b.numbering.position}
            options={[
              { value: 'outside', label: 'Outside corner' },
              { value: 'center', label: 'Centre' },
            ]}
            onChange={(v) => update((d) => void (d.numbering.position = v))}
          />
        </Field>
      </Section>
      <NotesSection />
      <IndexSection />
      <Section title="Manuscript">
        <p class="hint">Import a Markdown or plain-text manuscript. Each “# Heading” becomes a chapter.</p>
        <button type="button" onClick={() => md.current?.click()}>
          <Icon name="text" /> Import chapters…
        </button>
        <input
          ref={md}
          type="file"
          accept=".md,.markdown,.txt,text/plain,text/markdown"
          hidden
          onChange={async (e) => {
            const f = (e.currentTarget as HTMLInputElement).files?.[0];
            if (f) addChapter(await f.text());
            (e.currentTarget as HTMLInputElement).value = '';
          }}
        />
      </Section>
      <Section title="Finish">
        <div class="btn-grid">
          <button type="button" onClick={() => (dialog.value = 'preflight')}>
            <Icon name="check" /> Check for print
          </button>
          <button type="button" class="primary" onClick={() => (dialog.value = 'export')}>
            <Icon name="export" /> Export
          </button>
        </div>
      </Section>
    </div>
  );
}

/** Footnotes and endnotes: where long notes go, and how long is long. */
function NotesSection() {
  const b = book.value!;
  const count = noteCount(b);
  const back = Boolean(endnotesSection(b));
  const long = back ? longNoteCount(b) : 0;
  return (
    <Section title="Notes" open={count > 0}>
      <p class="hint">
        {count ? `${count} note${count === 1 ? '' : 's'} in the book. ` : ''}Add one with the Footnote button in a chapter, or type [^1] where it belongs and “[^1]: The note.” on a line of its own. Notes are numbered 1, 2, 3 in each chapter.
      </p>
      <Field label="Long notes go">
        <Seg
          value={back ? 'back' : 'foot'}
          options={[
            { value: 'back', label: 'To a Notes section', title: 'Short notes at the foot of the page; long ones in a Notes section at the back, under their chapter' },
            { value: 'foot', label: 'At the foot too', title: 'Every note at the foot of its page; a long one runs on to the next page' },
          ]}
          onChange={(v) => update((d) => void (v === 'back' ? addEndnotes(d) : removeEndnotes(d)))}
        />
      </Field>
      {back && (
        <>
          <Num label="Long means more than this many words" step={5} min={5} value={footMaxWords(b)} onChange={(v) => update((d) => void (d.notes = { footMaxWords: Math.max(5, Math.round(v)) }), { coalesce: 'note-words' })} />
          <p class="hint">{long ? `${long} long note${long === 1 ? ' goes' : 's go'} to the Notes section.` : 'No note is that long, so the Notes section takes no pages.'}</p>
        </>
      )}
    </Section>
  );
}

function IndexSection() {
  const b = book.value!;
  const l = layout.value;
  const n = indexTerms(b).length;
  const sec = indexSection(b);
  const pages = sec ? (l?.flows[sec.id]?.count ?? 0) : 0;
  return (
    <Section title="Index">
      <p class="hint">
        {n
          ? `${n} term${n === 1 ? '' : 's'}${sec ? (pages ? `; the index takes ${pages} page${pages === 1 ? '' : 's'} at the back.` : '; none found in the text yet.') : '; not printed (no Index section).'}`
          : 'List the names and subjects to index; the designer finds them in the text and prints their page numbers in a two-column index at the back.'}
      </p>
      <button type="button" onClick={() => (dialog.value = 'index')}>
        <Icon name="text" /> {n ? 'Edit the index…' : 'Make an index…'}
      </button>
    </Section>
  );
}
