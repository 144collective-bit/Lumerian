import { effect, signal } from '@preact/signals';
import type { Book } from '../model/types';
import { remember, remembered } from './remember';
import { storageKept } from './shelf';
import { book, steps } from './state';
import { deleteVersion, saveVersion, thinOut, versionsOf } from './versions';

/** Looking after the work in the background: versions by the clock, and a reminder to save the book file. */
export const keepVersions = signal(remembered('keep-versions', true));
export const remindBackup = signal(remembered('remind-backup', true));
effect(() => remember('keep-versions', keepVersions.value));
effect(() => remember('remind-backup', remindBackup.value));

// ---------- versions by the clock ----------

const EVERY = 30 * 60_000;
let opened: Book | null = null, last = 0, busy = false;

/** The book has just been opened: the first change after this keeps a version of it as it is now. */
export function startKeeping(b: Book) {
  opened = b;
  last = 0;
}

async function keep(b: Book, at: number) {
  busy = true;
  try {
    const mine = await versionsOf(b.id);
    // opened and closed again, or saved by hand just now: there is a version of this already
    if (!mine.some((v) => v.updated === b.updated)) await saveVersion(b, 'Kept while you worked', 'timed', at);
    for (const id of thinOut(await versionsOf(b.id), Date.now())) await deleteVersion(id);
  } catch { /* the browser is full or keeps nothing: the reminder to save the book file covers it */ } finally {
    busy = false;
  }
}

effect(() => {
  const b = book.value;
  if (!b || !keepVersions.value || busy || !opened || opened.id !== b.id || b.updated === opened.updated) return;
  const now = Date.now();
  if (!last) {
    last = now;
    void keep(opened, Math.min(opened.updated, now));
  } else if (now - last > EVERY) {
    last = now;
    void keep(b, now);
  }
});

// ---------- the book file ----------

/** For each book: when its file was last saved, and how many changes there have been since. */
type Backups = Record<string, { at?: number; changes: number }>;
export const backups = signal<Backups>(remembered<Backups>('backups', {}));
let writing: ReturnType<typeof setTimeout> | undefined;
effect(() => {
  const all = backups.value;
  clearTimeout(writing);
  writing = setTimeout(() => remember('backups', all), 800);
});

export const backupOf = (id: string) => backups.value[id] ?? { changes: 0 };
export function backedUp(id: string) {
  backups.value = { ...backups.value, [id]: { at: Date.now(), changes: 0 } };
  nudge.value = false;
}

/** Whether to show the reminder now. */
export const nudge = signal(false);
let nudgedAt = 0;
const AFTER = 40, AGAIN = 45 * 60_000;
export function later() {
  nudge.value = false;
  nudgedAt = Date.now();
}

steps.subscribe((n) => {
  const b = book.peek();
  if (!n || !b) return;
  const was = backupOf(b.id), changes = was.changes + 1;
  backups.value = { ...backups.value, [b.id]: { ...was, changes } };
  // with nothing kept in the browser, the file is the only copy
  if (remindBackup.peek() && changes >= (storageKept.peek() ? AFTER : 15) && Date.now() - nudgedAt > AGAIN) nudge.value = true;
});
