import type { ComponentChildren } from 'preact';
import { useRef, useState } from 'preact/hooks';
import type { Fill } from '../model/types';
import { FONT_LIST, fontStack } from '../render/fonts';
import { book, update } from '../store/state';

export function Section({ title, children, open = true, actions }: { title: string; children: ComponentChildren; open?: boolean; actions?: ComponentChildren }) {
  const [isOpen, setOpen] = useState(open);
  return (
    <section class={`sec${isOpen ? ' open' : ''}`}>
      <header onClick={() => setOpen(!isOpen)}>
        <span class="chev"><Icon name="chev" /></span>
        <h3>{title}</h3>
        <div class="sec-actions" onClick={(e) => e.stopPropagation()}>
          {actions}
        </div>
      </header>
      {isOpen && <div class="sec-body">{children}</div>}
    </section>
  );
}

export function Field({ label, children, hint, wide }: { label: string; children: ComponentChildren; hint?: string; wide?: boolean }) {
  return (
    <label class={`field${wide ? ' wide' : ''}`} title={hint}>
      <span class="lbl">{label}</span>
      {children}
    </label>
  );
}

export function Row({ children }: { children: ComponentChildren }) {
  return <div class="row">{children}</div>;
}

/** Tidy a number for a field: no float noise, at most two decimals. */
const show = (v: number) => (Number.isFinite(v) ? String(+v.toFixed(2)) : '');

/**
 * A number field. Typing is free (decimals, minus, a blank while you think);
 * the value is used as soon as it reads as a number, and tidied when you leave.
 * Up and Down step it, Shift steps ten times as far.
 */
export function Num({
  value,
  onChange,
  step = 1,
  min,
  max,
  unit,
  label,
}: {
  value: number;
  onChange: (v: number) => void;
  step?: number;
  min?: number;
  max?: number;
  unit?: string;
  label?: string;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  // The last value this field set: if the value moves on from it (a drag on the page), the draft gives way.
  const sent = useRef<number | null>(null);
  const clamp = (v: number) => Math.min(max ?? Infinity, Math.max(min ?? -Infinity, v));
  const send = (v: number) => {
    sent.current = v;
    onChange(v);
  };
  const commit = (text: string) => {
    const v = parseFloat(text.replace(',', '.'));
    if (Number.isFinite(v)) send(clamp(v));
  };
  const current = draft !== null && sent.current !== null && Math.abs(value - sent.current) < 1e-6 ? draft : show(value);
  const input = (
    <span class="num">
      <input
        type="text"
        inputMode="decimal"
        autoComplete="off"
        spellcheck={false}
        value={current}
        onFocus={(e) => {
          sent.current = value;
          setDraft(show(value));
          e.currentTarget.select();
        }}
        onBlur={() => setDraft(null)}
        onInput={(e) => {
          const t = e.currentTarget.value;
          setDraft(t);
          commit(t);
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.currentTarget.blur();
            return;
          }
          if (e.key === 'Escape') {
            setDraft(null);
            e.currentTarget.blur();
            return;
          }
          if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
          e.preventDefault();
          const base = parseFloat(current.replace(',', '.'));
          const by = (e.shiftKey ? 10 : 1) * step * (e.key === 'ArrowUp' ? 1 : -1);
          const next = clamp(+((Number.isFinite(base) ? base : 0) + by).toFixed(4));
          setDraft(show(next));
          send(next);
        }}
      />
      {unit && <i>{unit}</i>}
    </span>
  );
  return label ? <Field label={label}>{input}</Field> : input;
}

export function Slider({ value, onChange, min, max, step, label, format }: { value: number; onChange: (v: number) => void; min: number; max: number; step: number; label: string; format?: (v: number) => string }) {
  return (
    <label class="slider">
      <span class="lbl">
        {label} <b>{format ? format(value) : value}</b>
      </span>
      <input type="range" min={min} max={max} step={step} value={value} style={{ '--p': `${((value - min) / (max - min || 1)) * 100}%` }} onInput={(e) => onChange(parseFloat((e.currentTarget as HTMLInputElement).value))} />
    </label>
  );
}

export function Toggle({ value, onChange, label }: { value: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <label class="toggle">
      <input type="checkbox" checked={value} onChange={(e) => onChange((e.currentTarget as HTMLInputElement).checked)} />
      <span>{label}</span>
    </label>
  );
}

export function Seg<T extends string>({ value, options, onChange }: { value: T; options: { value: T; label: ComponentChildren; title?: string }[]; onChange: (v: T) => void }) {
  return (
    <div class="seg">
      {options.map((o) => (
        <button type="button" title={o.title} class={o.value === value ? 'on' : ''} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Select<T extends string>({ value, options, onChange }: { value: T; options: { value: T; label: string }[]; onChange: (v: T) => void }) {
  return (
    <select value={value} onChange={(e) => onChange((e.currentTarget as HTMLSelectElement).value as T)}>
      {options.map((o) => (
        <option value={o.value}>{o.label}</option>
      ))}
    </select>
  );
}

export function FontPicker({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const groups = [...new Set(FONT_LIST.map((f) => f.category))];
  return (
    <select value={value} style={{ fontFamily: fontStack(value) }} onChange={(e) => onChange((e.currentTarget as HTMLSelectElement).value)}>
      {groups.map((g) => (
        <optgroup label={g}>
          {FONT_LIST.filter((f) => f.category === g).map((f) => (
            <option value={f.name} style={{ fontFamily: fontStack(f.name) }}>
              {f.name}
            </option>
          ))}
        </optgroup>
      ))}
    </select>
  );
}

/** Split #rrggbbaa into colour and alpha. */
function splitAlpha(c: string): [string, number] {
  if (/^#[0-9a-f]{8}$/i.test(c)) return [c.slice(0, 7), parseInt(c.slice(7), 16) / 255];
  if (/^#[0-9a-f]{3}$/i.test(c)) return [`#${c[1]}${c[1]}${c[2]}${c[2]}${c[3]}${c[3]}`, 1];
  return [c, 1];
}
function joinAlpha(c: string, a: number): string {
  return a >= 0.999 ? c : c + Math.round(a * 255).toString(16).padStart(2, '0');
}

export function ColorField({ value, onChange, alpha = false }: { value: string; onChange: (v: string) => void; alpha?: boolean }) {
  const [rgb, a] = splitAlpha(value);
  const swatches = book.value?.swatches ?? [];
  const [open, setOpen] = useState(false);
  return (
    <div class="color">
      <div class="color-main">
        <button type="button" class="chip" style={{ background: value }} onClick={() => setOpen(!open)} title="Swatches" />
        <input type="color" value={rgb} onInput={(e) => onChange(joinAlpha((e.currentTarget as HTMLInputElement).value, a))} title="Custom colour" />
        <input class="hex" value={value} onChange={(e) => onChange((e.currentTarget as HTMLInputElement).value.trim())} spellcheck={false} />
      </div>
      {alpha && (
        <input class="alpha" type="range" min={0} max={1} step={0.05} value={a} style={{ '--p': `${a * 100}%` }} title={`Opacity ${Math.round(a * 100)}%`} onInput={(e) => onChange(joinAlpha(rgb, parseFloat((e.currentTarget as HTMLInputElement).value)))} />
      )}
      {open && (
        <div class="swatches">
          {swatches.map((s) => (
            <button
              type="button"
              style={{ background: s }}
              title={s}
              onClick={() => {
                onChange(joinAlpha(s, a));
                setOpen(false);
              }}
            />
          ))}
          <button
            type="button"
            class="add"
            title="Save this colour as a swatch"
            onClick={() =>
              update((d) => {
                if (!d.swatches.includes(rgb)) d.swatches.push(rgb);
              })
            }
          >
            +
          </button>
        </div>
      )}
    </div>
  );
}

export function FillField({ value, onChange, allowNone = true }: { value: Fill; onChange: (f: Fill) => void; allowNone?: boolean }) {
  const first = value.type === 'solid' ? value.color : value.type === 'none' ? '#ffffff' : value.from;
  const second = value.type === 'linear' || value.type === 'radial' ? value.to : '#14122b';
  const opts = [
    ...(allowNone ? [{ value: 'none' as const, label: 'None' }] : []),
    { value: 'solid' as const, label: 'Colour' },
    { value: 'linear' as const, label: 'Gradient' },
    { value: 'radial' as const, label: 'Glow' },
  ];
  return (
    <div class="fill">
      <Seg
        value={value.type}
        options={opts}
        onChange={(t) => {
          if (t === 'none') onChange({ type: 'none' });
          else if (t === 'solid') onChange({ type: 'solid', color: first });
          else if (t === 'linear') onChange({ type: 'linear', angle: 180, from: first, to: second });
          else onChange({ type: 'radial', from: first, to: second });
        }}
      />
      {value.type === 'solid' && <ColorField value={value.color} alpha onChange={(c) => onChange({ type: 'solid', color: c })} />}
      {(value.type === 'linear' || value.type === 'radial') && (
        <>
          <ColorField value={value.from} alpha onChange={(c) => onChange({ ...value, from: c })} />
          <ColorField value={value.to} alpha onChange={(c) => onChange({ ...value, to: c })} />
          {value.type === 'linear' && <Slider label="Angle" min={0} max={360} step={5} value={value.angle} format={(v) => `${v}°`} onChange={(v) => onChange({ ...value, angle: v })} />}
        </>
      )}
    </div>
  );
}

export function Icon({ name }: { name: string }) {
  const paths: Record<string, string> = {
    find: 'M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13zM20 20l-4.8-4.8',
    ruler: 'M3.5 8.5h17v7h-17zM7.5 8.5v3M11 8.5v4M14.5 8.5v3M18 8.5v4',
    words: 'M3 16.5l4.5-12 4.5 12M4.7 12.5h5.6M12.5 17.5l3 3 5.5-7',
    drop: 'M12 3.5s6 6.2 6 10.7a6 6 0 0 1-12 0c0-4.5 6-10.7 6-10.7z',
    repeat: 'M4 4h9v9H4zM11 16.5V20h9v-9h-3.5',
    overview: 'M4 4h6.5v6.5H4zM13.5 4H20v6.5h-6.5zM4 13.5h6.5V20H4zM13.5 13.5H20V20h-6.5z',
    read: 'M12 6.5C10 5 7 4.5 3.5 4.5v13c3.5 0 6.5.5 8.5 2 2-1.5 5-2 8.5-2v-13c-3.5 0-6.5.5-8.5 2zM12 6.5v13',
    history: 'M4 12a8 8 0 1 0 2.6-5.9L4 8.5M4 4v4.5h4.5M12 8v4.5l3 1.8',
    sun: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4',
    moon: 'M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z',
    pin: 'M12 21s-6.5-5.7-6.5-11a6.5 6.5 0 0 1 13 0c0 5.3-6.5 11-6.5 11zM12 7.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z',
    brush: 'M19.5 4.5L10 14M19.5 4.5a1.8 1.8 0 0 0-2.5 0L8.5 12.5l3 3 8-8.5a1.8 1.8 0 0 0 0-2.5zM8.5 12.7c-2.7 0-3.5 1.8-3.5 3.8 0 1.5-.8 2.5-2 3 3.5 1 8.5.5 8.5-4',
    group: 'M4 7V4h3M17 4h3v3M20 17v3h-3M7 20H4v-3M7.5 7.5h6v6h-6zM10.5 13.5v3h6v-6h-3',
    ungroup: 'M4 4h8v8H4zM12 12h8v8h-8z',
    'space-x': 'M4 4v16M20 4v16M9.5 8h5v8h-5z',
    'space-y': 'M4 4h16M4 20h16M8 9.5h8v5H8z',
    expand: 'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5',
    undo: 'M9 14L4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3',
    redo: 'M15 14l5-5-5-5M20 9H10a6 6 0 0 0 0 12h3',
    trash: 'M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3',
    copy: 'M8 8h12v12H8zM4 16V4h12',
    up: 'M12 19V5M5 12l7-7 7 7',
    down: 'M12 5v14M5 12l7 7 7-7',
    lock: 'M6 11h12v10H6zM8 11V7a4 4 0 0 1 8 0v4',
    unlock: 'M6 11h12v10H6zM8 11V7a4 4 0 0 1 7.5-2',
    plus: 'M12 5v14M5 12h14',
    image: 'M3 5h18v14H3zM3 16l5-5 4 4 3-3 6 6M15 9.5a1.5 1.5 0 1 0 0-.01',
    text: 'M5 6V4h14v2M12 4v16M9 20h6',
    shape: 'M4 4h9v9H4zM17 11a4 4 0 1 1 0 8 4 4 0 0 1 0-8',
    layout: 'M3 4h18v16H3zM3 10h18M10 10v10',
    pages: 'M6 3h9l4 4v14H6zM15 3v4h4',
    style: 'M4 20l4-1L19 8l-3-3L5 16zM14 7l3 3',
    book: 'M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM4 19V5',
    check: 'M5 12l5 5 9-10',
    export: 'M12 3v12M7 8l5-5 5 5M5 15v5h14v-5',
    eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6',
    grid: 'M4 4h16v16H4zM4 12h16M12 4v16',
    left: 'M15 5l-7 7 7 7',
    right: 'M9 5l7 7-7 7',
    home: 'M3 11l9-8 9 8M5 9v11h14V9',
    crop: 'M6 2v16h16M2 6h16v16',
    flip: 'M12 3v18M8 7L3 12l5 5M16 7l5 5-5 5',
    help: 'M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.7v.5M12 17.5v.01',
    close: 'M6 6l12 12M18 6L6 18',
    chev: 'M9 6l6 6-6 6',
    minus: 'M5 12h14',
    'zoom-in': 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM20 20l-4-4M8 11h6M11 8v6',
    'zoom-out': 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM20 20l-4-4M8 11h6',
    'txt-left': 'M4 6h16M4 10h10M4 14h16M4 18h10',
    'txt-center': 'M4 6h16M7 10h10M4 14h16M7 18h10',
    'txt-right': 'M4 6h16M10 10h10M4 14h16M10 18h10',
    'txt-justify': 'M4 6h16M4 10h16M4 14h16M4 18h16',
    'al-left': 'M4 3v18M8 7h12v4H8zM8 14h7v4H8z',
    'al-hcenter': 'M12 3v18M6 7h12v4H6zM8.5 14h7v4h-7z',
    'al-right': 'M20 3v18M4 7h12v4H4zM9 14h7v4H9z',
    'al-top': 'M3 4h18M7 8h4v12H7zM14 8h4v7h-4z',
    'al-vcenter': 'M3 12h18M7 6h4v12H7zM14 8.5h4v7h-4z',
    'al-bottom': 'M3 20h18M7 4h4v12H7zM14 9h4v7h-4z',
    quote: 'M7 7h4v5c0 3-1.5 4.5-4 5M14 7h4v5c0 3-1.5 4.5-4 5',
    list: 'M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01',
    'scene-break': 'M12 6.5h.01M7.5 16h.01M16.5 16h.01',
    note: 'M5 4h14v16H5zM8 8h8M8 12h8M8 16h4',
    tag: 'M3 12V4h8l9 9-8 8zM7.5 8h.01',
    file: 'M6 3h8l4 4v14H6zM14 3v4h4M9 13h6M9 17h6',
    toc: 'M4 6h10M4 12h10M4 18h10M17 6h3M17 12h3M17 18h3',
    first: 'M18 5l-7 7 7 7M7 5v14',
    last: 'M6 5l7 7-7 7M17 5v14',
    print: 'M7 9V3h10v6M7 17H4v-8h16v8h-3M7 14h10v7H7z',
    ebook: 'M5 3h12a2 2 0 0 1 2 2v16H7a2 2 0 0 1-2-2zM5 19a2 2 0 0 1 2-2h12',
    save: 'M5 3h11l3 3v15H5zM8 3v6h8V3M8 21v-7h8v7',
    info: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 11v5M12 8h.01',
    warn: 'M12 4l9 16H3zM12 10v4M12 17h.01',
    alert: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 8v5M12 16h.01',
  };
  return (
    <svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d={paths[name] ?? ''} />
    </svg>
  );
}
