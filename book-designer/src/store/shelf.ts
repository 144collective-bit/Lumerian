import { signal } from '@preact/signals';
import { createStore, del, get, keys, set, values, type UseStore } from 'idb-keyval';

/** False once the browser has refused to store anything: books then last only as long as the page is open. */
export const storageKept = signal(true);

/** A named store in the browser's database, or in memory where the browser allows none (a private window, a strict frame). */
export function shelf(db: string, name: string) {
  const memory = new Map<string, unknown>();
  const opened: Promise<UseStore | null> = (async () => {
    try {
      const store = createStore(db, name);
      await keys(store);
      return store;
    } catch {
      storageKept.value = false;
      return null;
    }
  })();
  return {
    get: async <T>(id: string): Promise<T | undefined> => { const s = await opened; return s ? get<T>(id, s) : (memory.get(id) as T | undefined); },
    set: async (id: string, v: unknown): Promise<void> => { const s = await opened; if (s) await set(id, v, s); else memory.set(id, v); },
    del: async (id: string): Promise<void> => { const s = await opened; if (s) await del(id, s); else memory.delete(id); },
    keys: async (): Promise<IDBValidKey[]> => { const s = await opened; return s ? keys(s) : [...memory.keys()]; },
    values: async <T>(): Promise<T[]> => { const s = await opened; return s ? values<T>(s) : ([...memory.values()] as T[]); },
  };
}
