import type { ComponentChildren } from 'preact';
import { useState } from 'preact/hooks';
import type { Fill } from '../model/types';
import { FONT_LIST, fontStack } from '../render/fonts';
import { book, update } from '../store/state';

export function Section({ title, children, open = true, actions }: { title: string; children: ComponentChildren; open?: boolean; actions?: ComponentChildren }) {
  const [isOpen, setOpen] = useState(open);
  return (
    <section class={`sec${isOpen ? ' open' : ''}`}>
      <header onClick={() => setOpen(!isOpen)}>
        <span class="chev">▸</span>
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
  const input = (
    <span class="num">
      <input
        type="number"
        value={Number.isFinite(value) ? +value.toFixed(2) : ''}
        step={step}
        min={min}
        max={max}
        onInput={(e) => {
          const v = parseFloat((e.currentTarget as HTMLInputElement).value);
          if (Number.isFinite(v)) onChange(min !== undefined ? Math.max(min, max !== undefined ? Math.min(max, v) : v) : v);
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
      <input type="range" min={min} max={max} step={step} value={value} onInput={(e) => onChange(parseFloat((e.currentTarget as HTMLInputElement).value))} />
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
        <input class="alpha" type="range" min={0} max={1} step={0.05} value={a} title={`Opacity ${Math.round(a * 100)}%`} onInput={(e) => onChange(joinAlpha(rgb, parseFloat((e.currentTarget as HTMLInputElement).value)))} />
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
  };
  return (
    <svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d={paths[name] ?? ''} />
    </svg>
  );
}
