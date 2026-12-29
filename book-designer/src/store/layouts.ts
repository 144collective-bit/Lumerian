import { signal } from '@preact/signals';
import type { OwnLayout } from '../model/ownLayouts';
import { shelf } from './shelf';

/** Page layouts of your own, kept in this browser for every book (model/ownLayouts.ts). */
const kept = shelf('book-designer-layouts', 'layouts');

export const ownLayouts = signal<OwnLayout[]>([]);
let read: Promise<void> | null = null;

export const loadLayouts = () => (read ??= kept.values<OwnLayout>().then((all) => void (ownLayouts.value = all.sort((a, b) => b.at - a.at))));

export async function keepLayout(l: OwnLayout) {
  await loadLayouts();
  await kept.set(l.id, l);
  ownLayouts.value = [l, ...ownLayouts.value.filter((x) => x.id !== l.id)].sort((a, b) => b.at - a.at);
}
export async function dropLayout(id: string) {
  await kept.del(id);
  ownLayouts.value = ownLayouts.value.filter((l) => l.id !== id);
}
/** Pictures any layout holds, which must outlive the book they came from. */
export const layoutPictures = async () => (await kept.values<OwnLayout>()).flatMap((l) => Object.keys(l.assets));
