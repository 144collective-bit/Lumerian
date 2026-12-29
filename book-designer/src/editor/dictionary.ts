import { signal } from '@preact/signals';
import type { Speller } from '../model/spelling';
import { remember, remembered } from '../store/remember';
import { book } from '../store/state';

/** English as it is spelt in Britain, or in America. The dictionaries are loaded when first asked for. */
export type English = 'gb' | 'us';
const chosen = signal<English | null>(remembered<English | null>('english', null));
export const english = () => chosen.value ?? (/^en-us/i.test(book.value?.meta.language ?? '') ? 'us' : 'gb');
export const setEnglish = (e: English) => (remember('english', e), (chosen.value = e));

const loaded = new Map<English, Promise<Speller>>();
export function dictionary(e: English): Promise<Speller> {
  if (!loaded.has(e)) {
    const [aff, dic] = e === 'us'
      ? [import('../../node_modules/dictionary-en/index.aff?raw'), import('../../node_modules/dictionary-en/index.dic?raw')]
      : [import('../../node_modules/dictionary-en-gb/index.aff?raw'), import('../../node_modules/dictionary-en-gb/index.dic?raw')];
    const job = Promise.all([import('nspell'), aff, dic]).then(([n, a, d]) => n.default(a.default, d.default));
    // a failed load can be tried again
    job.catch(() => loaded.delete(e));
    loaded.set(e, job);
  }
  return loaded.get(e)!;
}
