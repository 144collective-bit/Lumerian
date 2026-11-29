import { api, setOptions } from './compute';

self.onmessage = (e: MessageEvent<{ id: number; fn: keyof typeof api; args: unknown[]; opts: { trueNode: boolean; zodiac: 'tropical' | 'lahiri' | 'fagan' } }>) => {
  const { id, fn, args, opts } = e.data;
  try {
    setOptions(opts);
    const result = (api[fn] as (...a: unknown[]) => unknown)(...args);
    (self as unknown as Worker).postMessage({ id, result });
  } catch (err) {
    (self as unknown as Worker).postMessage({ id, error: String(err) });
  }
};
