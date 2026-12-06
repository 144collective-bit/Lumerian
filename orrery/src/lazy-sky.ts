// The 3D orrery is the heaviest part of the app (three.js alone is about 600 kB), and Home does not need
// it. This stands in for the scene until Sky is first opened: it keeps the callbacks the app sets and the
// latest of each call made to it, then hands them all to the real scene once it has loaded.
import type { Orrery } from './scene';
import type { Mode } from './bodies';

/** Calls that only make sense on a scene already drawn: a fresh scene does not need them replayed. */
const SKIP = new Set(['update', 'render', 'recentre', 'redrawText', 'home']);

export interface LazySky { orrery: Orrery; load(): Promise<Orrery | null>; prefetch(): void; loaded(): boolean }

export function lazySky(host: HTMLElement, failed: () => void): LazySky {
  let real: Orrery | null = null, loading: Promise<Orrery | null> | null = null, mode: Mode = 'helio';
  const props = new Map<PropertyKey, unknown>();       // callbacks and fields set on the scene (onSelect, onSlow…)
  const calls = new Map<PropertyKey, unknown[]>();     // the latest arguments of each method called, in call order
  const fake = new Proxy({} as Orrery, {
    get(_t, k) {
      if (real) { const v = (real as unknown as Record<PropertyKey, unknown>)[k]; return typeof v === 'function' ? (v as (...a: unknown[]) => unknown).bind(real) : v; }
      if (k === 'mode') return mode;
      if (props.has(k)) return props.get(k);
      if (typeof k !== 'string' || k === 'then') return undefined;
      return (...args: unknown[]) => {
        if (k === 'setMode') mode = args[0] as Mode;
        if (SKIP.has(k)) return undefined;
        calls.delete(k); calls.set(k, args);
        return undefined;
      };
    },
    set(_t, k, v) { props.set(k, v); if (real) (real as unknown as Record<PropertyKey, unknown>)[k] = v; return true; },
  });
  const importScene = () => import('./scene');
  return {
    orrery: fake,
    loaded: () => !!real,
    prefetch() { void importScene().catch(() => { /* fetched again when Sky opens */ }); },
    load() {
      if (loading) return loading;
      loading = importScene().then(({ Orrery }) => {
        let o: Orrery;
        try { o = new Orrery(host); } catch { failed(); return null; }
        for (const [k, v] of props) (o as unknown as Record<PropertyKey, unknown>)[k] = v;
        for (const [k, args] of calls) ((o as unknown as Record<PropertyKey, (...a: unknown[]) => unknown>)[k as string])?.(...args);
        calls.clear(); real = o;
        if (import.meta.env.DEV) (window as unknown as { __orrery: Orrery }).__orrery = o; // for local testing only
        return o;
      }, () => { loading = null; return null; }); // offline before it was cached: try again next time
      return loading;
    },
  };
}
