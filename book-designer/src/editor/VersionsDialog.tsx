import { useEffect, useState } from 'preact/hooks';
import { keepVersions } from '../store/keeping';
import { book, layout, notify } from '../store/state';
import { deleteVersion, renameVersion, saveVersion, versionsOf, type VersionInfo } from '../store/versions';
import { restoreVersion } from './actions';
import { openCompare } from './Compare';
import { Icon, Toggle } from './controls';
import { Modal } from './dialogs';
import { ask, dialog, focusFirst } from './ui';

export const day = (t: number) => {
  const d = new Date(t), today = new Date();
  const time = d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
  return d.toDateString() === today.toDateString() ? `Today, ${time}` : `${d.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: d.getFullYear() === today.getFullYear() ? undefined : 'numeric' })}, ${time}`;
};

export function VersionsDialog() {
  const b = book.value!, [name, setName] = useState(''), [list, setList] = useState<VersionInfo[] | null>(null), [busy, setBusy] = useState(false);
  const refresh = async () => setList(await versionsOf(b.id));
  useEffect(() => void refresh(), []);
  const attempt = async (job: () => Promise<unknown>) => {
    setBusy(true);
    try {
      await job();
      await refresh();
      return true;
    } catch {
      notify('This browser could not do that with the version. Save the book file (Export) to keep a copy.', 'error');
      return false;
    } finally {
      setBusy(false);
    }
  };
  return (
    <Modal title="Saved versions" class="versions">
      <form
        class="ver-new"
        onSubmit={(e) => {
          e.preventDefault();
          attempt(async () => {
            await saveVersion(b, name.trim() || `Version of ${new Date().toLocaleDateString(undefined, { day: 'numeric', month: 'long' })}`);
            setName('');
          });
        }}
      >
        <input ref={focusFirst} value={name} placeholder="Name it, such as “Before edits”" aria-label="Name for this version" onInput={(e) => setName(e.currentTarget.value)} />
        <button type="submit" class="primary" disabled={busy}>
          Save version
        </button>
      </form>
      <p class="hint">Your work saves itself as you go. A version is a copy to come back to, or to compare with. Versions stay in this browser.</p>
      <div>
        <Toggle label="Keep versions while I work" value={keepVersions.value} onChange={(v) => (keepVersions.value = v)} />
        <p class="hint ver-how">One when you start and one every half hour. The last six stay, and the last of each day for two weeks. Give one a new name to keep it for good.</p>
      </div>
      {list && !list.length && <p class="ver-none">No versions saved yet.</p>}
      <ul class="ver-list">
        {list?.map((v) => (
          <li key={v.id}>
            <div class="ver-what">
              <input value={v.name} aria-label="Version name" onChange={(e) => attempt(() => renameVersion(v, e.currentTarget.value.trim() || v.name))} />
              <small>
                {day(v.at)}, {v.pages} {v.pages === 1 ? 'page or chapter' : 'pages and chapters'}
              </small>
            </div>
            <button
              type="button"
              disabled={busy}
              title="See what changed since this version"
              onClick={async () => {
                if (await attempt(() => openCompare(v))) dialog.value = null;
              }}
            >
              Compare
            </button>
            <button
              type="button"
              disabled={busy || !layout.value}
              title="Put the whole book back as it was in this version"
              onClick={async () => {
                if (!(await ask(`Go back to “${v.name}”? The book as it is now is saved as a version first.`, 'Go back'))) return;
                if (await attempt(() => restoreVersion(v))) dialog.value = null;
              }}
            >
              Go back
            </button>
            <button type="button" class="ghost danger" title="Delete version" disabled={busy} onClick={async () => (await ask(`Delete the version “${v.name}”? This cannot be undone.`, 'Delete version', true)) && attempt(() => deleteVersion(v.id))}>
              <Icon name="trash" />
            </button>
          </li>
        ))}
      </ul>
    </Modal>
  );
}
