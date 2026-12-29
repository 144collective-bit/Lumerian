import { readPages } from '../model/repeat';
import { book, layout } from '../store/state';
import { Field } from './controls';

/** The pages typed, as places in the book from 0. Null when it cannot be read. */
export const pagesTyped = (text: string) => readPages(text, layout.value?.pages.length ?? 0)?.map((n) => n - 1) ?? null;
/** The ids of the pages and chapters at some places in the book. */
export const entriesAt = (places: number[]) => new Set(places.flatMap((i) => {
  const at = layout.value?.pages[i];
  return at && !at.blank ? [book.value!.pages[at.entryIndex].id] : [];
}));

export function PageRange({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const bad = value.trim() !== '' && !pagesTyped(value);
  return (
    <Field label={`Pages, from 1 to ${layout.value?.pages.length ?? 0}`}>
      <input value={value} placeholder="Such as 4-9, 12" aria-invalid={bad} onInput={(e) => onChange(e.currentTarget.value)} />
      {bad && <small class="bad-note">Write page numbers, such as 4-9, 12</small>}
    </Field>
  );
}
