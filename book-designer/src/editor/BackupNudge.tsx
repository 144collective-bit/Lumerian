import { backupOf, later, nudge } from '../store/keeping';
import { book } from '../store/state';
import { Icon } from './controls';
import { saveBookFile, saving } from './saving';
import { day } from './VersionsDialog';

/** When a book's file was last saved, in words. */
export const lastSaved = (id: string) => {
  const { at, changes } = backupOf(id);
  return at ? `Last saved ${day(at)}${changes ? `, ${changes.toLocaleString()} ${changes === 1 ? 'change' : 'changes'} ago` : ', and nothing has changed since'}.` : 'Not saved from this browser yet.';
};

/** A quiet word after many changes: the browser's copy is the only one until the book file is saved. */
export function BackupNudge() {
  const b = book.value;
  if (!b || !nudge.value) return null;
  const { at, changes } = backupOf(b.id);
  return (
    <div class="nudge" role="status">
      <Icon name="save" />
      <span>{changes.toLocaleString()} changes {at ? 'since you last saved the book file' : 'and no book file saved yet'}. It is your backup.</span>
      <button type="button" class="primary" disabled={Boolean(saving.value)} onClick={saveBookFile}>{saving.value === 'pack' ? 'Packing…' : 'Save book file'}</button>
      <button type="button" class="ghost" onClick={later}>Later</button>
    </div>
  );
}
