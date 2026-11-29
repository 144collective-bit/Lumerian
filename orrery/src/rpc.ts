// Calls into the calculation worker; falls back to running inline if workers are unavailable.
import type { Api } from './compute';
import { astro } from './ephemeris';

let worker: Worker | null = null;
let seq = 0;
const pending = new Map<number, { resolve: (v: unknown) => void; reject: (e: Error) => void }>();
try {
  worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
  worker.onmessage = (e: MessageEvent<{ id: number; result?: unknown; error?: string }>) => {
    const p = pending.get(e.data.id);
    if (!p) return;
    pending.delete(e.data.id);
    if (e.data.error) p.reject(new Error(e.data.error)); else p.resolve(e.data.result);
  };
  worker.onerror = () => { worker = null; for (const p of pending.values()) p.reject(new Error('worker failed')); pending.clear(); };
} catch {
  worker = null;
}

export function call<K extends keyof Api>(fn: K, ...args: Parameters<Api[K]>): Promise<ReturnType<Api[K]>> {
  if (!worker) {
    return import('./compute').then((m) => (m.api[fn] as (...a: unknown[]) => unknown)(...args) as ReturnType<Api[K]>);
  }
  const id = ++seq;
  return new Promise((resolve, reject) => {
    pending.set(id, { resolve: resolve as (v: unknown) => void, reject });
    worker!.postMessage({ id, fn, args, opts: { trueNode: astro.trueNode, zodiac: astro.zodiac } });
  });
}
