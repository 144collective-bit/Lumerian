import { useEffect, useRef, useState } from 'preact/hooks';
import { picturePdf, type PdfPage } from '../model/pdf';
import type { Book, Element } from '../model/types';
import type { PrinterProfile } from '../profiles';
import { bake, isNeutral } from '../render/assets';
import { spreads, type BookLayout } from '../render/layout';
import { download } from '../store/bundle';
import { activeEntry, book, layout, notify, profile, view } from '../store/state';
import { Field, Seg, Toggle } from './controls';
import { Modal } from './dialogs';
import { PageRange, pagesTyped } from './PageRange';
import { asFile, coverDrawing, pageDrawing, paint, type Drawing } from './pictures';
import { fileName } from './saving';
import { FrontCover, CoverThumb, PageThumb } from './Thumb';
import { dialog } from './ui';

/** A long job that says how far it is and can be stopped, as it is when its dialog closes. */
function useJob() {
  const [at, setAt] = useState<{ done: number; of: number } | null>(null), stop = useRef(false), gone = useRef(false);
  useEffect(() => () => void (stop.current = gone.current = true), []);
  const run = async (of: number, job: (step: () => boolean) => Promise<void>) => {
    stop.current = false;
    let done = 0;
    setAt({ done, of });
    try {
      await job(() => (gone.current || setAt({ done: ++done, of }), !stop.current));
    } catch (err) {
      notify((err as Error).message || 'That did not work. Try fewer pages.', 'error');
    } finally {
      if (!gone.current) setAt(null);
    }
  };
  return { at, run, stopped: () => stop.current, stop: () => (stop.current = true) };
}

function Progress({ at, what }: { at: { done: number; of: number }; what: string }) {
  return (
    <div class="job" role="status">
      <span>{at.of > 1 ? `${what} ${Math.min(at.done + 1, at.of)} of ${at.of}` : 'Drawing…'}</span>
      <progress value={at.done} max={at.of} />
    </div>
  );
}

/** Colour changes are worked into full-size pictures first, as they are for print. */
const ready = (b: Book, els: readonly Element[]) =>
  Promise.all(els.map((e) => (e.type === 'image' && e.assetId && b.assets[e.assetId] && !isNeutral(e.adjust) ? bake(b.assets[e.assetId], e.adjust) : null)));

const DPI = 25.4;

// ---------- pages as pictures ----------

type What = 'page' | 'spread' | 'front' | 'cover' | 'some';

export function PicturesDialog() {
  const b = book.value!, p = profile.value!, l = layout.value, job = useJob(), onCover = view.value.kind === 'cover';
  const [what, setWhat] = useState<What>(onCover ? 'front' : 'page'), [size, setSize] = useState<'screen' | 'print'>('screen'), [type, setType] = useState<'jpg' | 'png'>('jpg'), [typed, setTyped] = useState('');
  if (!l) return null;
  const v = view.value, pair = v.kind === 'spread' ? spreads(l)[v.index] : undefined, two = [pair?.left, pair?.right].filter((x) => x && !x.blank).map((x) => x!);
  const first = l.firstPage[activeEntry.value ?? ''] ?? 0, one = two.find((x) => x.entryId === activeEntry.value) ?? two[0] ?? l.pages[first];
  const some = pagesTyped(typed)?.filter((i) => !l.pages[i].blank) ?? [];
  const n = what === 'some' ? some.length : 1;
  const save = () =>
    job.run(n, async (step) => {
      const mode = size === 'print' ? 'print' : 'proof', cover = what === 'front' || what === 'cover';
      const tall = cover ? p.cover.board.h : p.trim.h, scale = size === 'print' ? 300 / DPI : 1800 / tall;
      const els = (i: number) => {
        const e = b.pages[l.pages[i].entryIndex];
        return e?.type === 'design' ? e.elements : [];
      };
      const draw = async (d: Drawing[]) => asFile(await paint(b, d, scale), type === 'jpg' ? 'image/jpeg' : 'image/png'), name = fileName(b);
      if (cover) {
        if (mode === 'print') await ready(b, b.cover.elements);
        const file = await draw([coverDrawing(b, p, what === 'front' ? 'front' : 'whole', mode)]);
        if (!job.stopped()) await download(file, `${name}-cover.${type}`);
      } else if (what === 'some') {
        const files: Record<string, Uint8Array> = {}, wide = String(l.pages.length).length;
        for (const i of some) {
          if (mode === 'print') await ready(b, els(i));
          files[`${name}-${String(i + 1).padStart(wide, '0')}.${type}`] = new Uint8Array(await (await draw([pageDrawing(b, p, l, l.pages[i], mode)])).arrayBuffer());
          if (!step()) return;
        }
        const { zipSync } = await import('fflate');
        await download(new Blob([zipSync(files, { level: 0 }) as Uint8Array<ArrayBuffer>], { type: 'application/zip' }), `${name}-pages.zip`);
      } else {
        const pages = what === 'page' ? [one] : two;
        if (mode === 'print') for (const x of pages) await ready(b, els(x.index));
        const file = await draw(pages.map((x) => pageDrawing(b, p, l, x, mode)));
        if (!job.stopped()) await download(file, `${name}-page-${pages.map((x) => x.index + 1).join('-')}.${type}`);
      }
      if (job.stopped()) return;
      notify(what === 'some' ? `${n} pictures saved, in one zip file` : 'Picture saved', 'ok');
      dialog.value = null;
    });
  return (
    <Modal
      title="Save as pictures"
      class="tool"
      foot={job.at
        ? <><Progress at={job.at} what="Page" /><button type="button" onClick={job.stop}>Stop</button></>
        : <><span class="hint">{size === 'print' ? '300 dots an inch, from the full-size pictures' : 'About 1,800 dots tall, for screens and messages'}</span><button type="button" class="primary" disabled={!n} onClick={save}>Save {what === 'some' && n > 1 ? `${n} pictures` : 'picture'}</button></>}
    >
      <div class="pic-show">
        {what === 'front' ? <FrontCover book={b} profile={p} width={150} /> : what === 'cover' ? <CoverThumb book={b} profile={p} width={320} />
          : (what === 'page' ? [one] : what === 'spread' ? two : some.slice(0, 3).map((i) => l.pages[i])).map((x) => <PageThumb key={x.index} book={b} profile={p} layout={l} page={x} width={150} />)}
      </div>
      <Field label="Picture of">
        <Seg<What> value={what} onChange={setWhat} options={[...(two.length ? [{ value: 'page' as const, label: `Page ${one.index + 1}` }] : []), ...(two.length > 1 ? [{ value: 'spread' as const, label: 'Both pages' }] : []), { value: 'some', label: 'Some pages' }, { value: 'front', label: 'Front cover' }, { value: 'cover', label: 'Whole cover' }]} />
      </Field>
      {what === 'some' && <PageRange value={typed} onChange={setTyped} />}
      <div class="row">
        <Field label="Size">
          <Seg value={size} onChange={setSize} options={[{ value: 'screen', label: 'Screen' }, { value: 'print', label: 'Print' }]} />
        </Field>
        <Field label="Kind">
          <Seg value={type} onChange={setType} options={[{ value: 'jpg', label: 'JPG', title: 'Smaller: best for sharing' }, { value: 'png', label: 'PNG', title: 'Exact, and much larger' }]} />
        </Field>
      </div>
    </Modal>
  );
}

// ---------- quick proof ----------

async function drawProof(b: Book, p: PrinterProfile, l: BookLayout, at: number[], cover: boolean, clear: boolean, step: () => boolean): Promise<Blob | null> {
  const scale = (clear ? 160 : 100) / DPI, pages: (PdfPage & { label: string })[] = [], trim = { w: p.trim.w, h: p.trim.h };
  const add = async (d: Drawing | null, mm: { w: number; h: number }, label: string) => {
    let c: HTMLCanvasElement;
    if (d) c = await paint(b, [d], scale);
    else {
      c = Object.assign(document.createElement('canvas'), { width: 8, height: 8 });
      const x = c.getContext('2d')!;
      x.fillStyle = '#fff';
      x.fillRect(0, 0, 8, 8);
    }
    pages.push({ jpeg: new Uint8Array(await (await asFile(c, 'image/jpeg', clear ? 0.86 : 0.8)).arrayBuffer()), px: { w: c.width, h: c.height }, mm, label });
    c.width = 0;
  };
  if (cover) {
    await add(coverDrawing(b, p, 'front', 'proof'), p.cover.board, 'Cover');
    if (!step()) return null;
    // so that page 1 is a right-hand page in a two-page view, as it is in the book
    await add(null, trim, 'Inside cover');
  }
  for (const i of at) {
    await add(l.pages[i].blank ? null : pageDrawing(b, p, l, l.pages[i], 'proof'), trim, `${i + 1}`);
    if (!step()) return null;
  }
  if (cover) {
    if ((pages.length + 1) % 2) await add(null, trim, 'Inside cover');
    await add(coverDrawing(b, p, 'back', 'proof'), p.cover.board, 'Back cover');
    step();
  }
  return picturePdf(pages, { title: b.meta.title, author: b.meta.author });
}

export function ProofDialog() {
  const b = book.value!, p = profile.value!, l = layout.value, job = useJob();
  const [where, setWhere] = useState<'all' | 'some'>('all'), [typed, setTyped] = useState(''), [cover, setCover] = useState(true), [clear, setClear] = useState(false);
  if (!l) return null;
  const at = where === 'all' ? l.pages.map((x) => x.index) : (pagesTyped(typed) ?? []), withCover = cover && where === 'all';
  const save = () =>
    job.run(at.length + (withCover ? 2 : 0), async (step) => {
      const pdf = await drawProof(b, p, l, at, withCover, clear, step);
      if (!pdf || job.stopped()) return;
      await download(pdf, `${fileName(b)}-proof.pdf`);
      notify(`Proof saved, ${Math.max(0.1, pdf.size / 1e6).toFixed(1)} MB`, 'ok');
      dialog.value = null;
    });
  return (
    <Modal
      title="Quick proof PDF"
      class="tool"
      foot={job.at
        ? <><Progress at={job.at} what="Page" /><button type="button" onClick={job.stop}>Stop</button></>
        : <><span class="hint">{at.length} {at.length === 1 ? 'page' : 'pages'}{withCover ? ' and the cover' : ''}</span><button type="button" class="primary" disabled={!at.length} onClick={save}>Save PDF</button></>}
    >
      <p class="hint">A small PDF to read, send and mark up. Each page is a picture, cut to its finished size. It is not for the printer.</p>
      <Field label="Pages">
        <Seg value={where} onChange={setWhere} options={[{ value: 'all', label: `Whole book, ${l.pages.length}` }, { value: 'some', label: 'Some pages' }]} />
      </Field>
      {where === 'some' ? <PageRange value={typed} onChange={setTyped} /> : <Toggle label="With the cover" value={cover} onChange={setCover} />}
      <Field label="Quality">
        <Seg value={clear ? 'clear' : 'small'} onChange={(v) => setClear(v === 'clear')} options={[{ value: 'small', label: 'Small file' }, { value: 'clear', label: 'Clearer small type' }]} />
      </Field>
      {at.length > 60 && !job.at && <p class="hint">A long book takes a few minutes. Keep this window open while it works.</p>}
    </Modal>
  );
}
