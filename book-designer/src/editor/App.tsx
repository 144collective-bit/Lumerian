import { useEffect, useState } from 'preact/hooks';
import { migrate } from '../model/migrate';
import { loadBook, loadAssetUrls } from '../store/db';
import { activeEntry, book, layout, markLoaded, notify, resetHistory, select, view } from '../store/state';
import { startKeeping } from '../store/keeping';
import { Editor } from './Editor';
import { Library } from './Library';
import { fullTitle } from '../model/volumes';
import { ConfirmDialog } from './dialogs';
import './theme';
import { dialog, flowEditor, fullView, goToBook, painting, question, route } from './ui';

function readHash() {
  const m = location.hash.match(/^#(?:\/book\/|book-)([\w-]+)/);
  question.value?.answer(false);
  route.value = m ? { screen: 'editor', id: m[1] } : { screen: 'library' };
}

async function openBook(id: string): Promise<boolean> {
  const stored = await loadBook(id);
  if (!stored) return false;
  const b = migrate(stored);
  const missing = await loadAssetUrls(b, true);
  layout.value = null;
  view.value = { kind: 'spread', index: 0 };
  select('', []);
  activeEntry.value = b.pages[0]?.id ?? null;
  dialog.value = null;
  flowEditor.value = null;
  fullView.value = null;
  painting.value = false;
  book.value = b;
  markLoaded(b);
  resetHistory();
  startKeeping(b);
  document.title = `${fullTitle(b.meta) || 'Untitled'} · Book Designer`;
  if (missing.length) notify(`${missing.length} picture${missing.length > 1 ? 's are' : ' is'} missing from this browser. Open the book file to restore them.`, 'error');
  return true;
}

export function App() {
  return (
    <>
      <Screen />
      <ConfirmDialog />
    </>
  );
}

function Screen() {
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    readHash();
    addEventListener('hashchange', readHash);
    return () => removeEventListener('hashchange', readHash);
  }, []);
  const r = route.value;
  const id = r.screen === 'editor' ? r.id : null;
  useEffect(() => {
    setFailed(false);
    if (!id) {
      book.value = null;
      layout.value = null;
      document.title = 'Book Designer';
      return;
    }
    if (book.value?.id === id) return;
    openBook(id).then((ok) => !ok && setFailed(true));
  }, [id]);
  if (!id) return <Library />;
  if (failed)
    return (
      <div class="loading">
        <p>This book is not in this browser.</p>
        <button type="button" class="primary" onClick={() => goToBook(null)}>
          Back to books
        </button>
      </div>
    );
  return <Editor />;
}
