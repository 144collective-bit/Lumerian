// Offline support. The worker in public/sw.js keeps every page and its code when it is installed, with all the cards
// and the planets' pictures; this also hands it what the first visit had already loaded (the Moon, the cards on show,
// the sky tables) before the worker was running, so those open offline without a second visit. It says once, the
// first time everything is saved on a device, that the app is ready offline, and Settings › Offline shows how far it is.

/** What the worker saves at install, as it lists them: 78 cards, and ten planets, Chiron's rock and Saturn's ring.
 *  tests/offline.test.ts checks these against public/sw.js. */
export const CARD_COUNT = 78;
export const PLANET_FILES = 12;
const CARD = /\/tarot\/[a-z]+-\d\d\.webp$/;
const PLANET = /\/textures\/(sun|moon|mercury|venus|mars|jupiter|saturn|uranus|neptune|pluto|rock)\.jpg$|\/textures\/saturn_ring\.png$/;
const NOTED = 'orrery.offlineReady';

export interface OfflineState { state: 'off' | 'saving' | 'partial' | 'ready'; cards: number; planets: number }

/** Counts what the newest of the app's caches holds. */
export async function offlineState(): Promise<OfflineState> {
  const none: OfflineState = { state: 'off', cards: 0, planets: 0 };
  if (!('serviceWorker' in navigator) || !('caches' in window)) return none;
  try {
    const reg = await navigator.serviceWorker.getRegistration();
    if (!reg) return none;
    if (!reg.active) return { ...none, state: 'saving' };
    const names = (await caches.keys()).filter((k) => /^orrery-v\d+$/.test(k)).sort((a, b) => Number(b.slice(8)) - Number(a.slice(8)));
    if (!names.length) return { ...none, state: 'saving' };
    const urls = (await (await caches.open(names[0])).keys()).map((r) => new URL(r.url).pathname);
    const cards = urls.filter((u) => CARD.test(u)).length, planets = urls.filter((u) => PLANET.test(u)).length;
    const ready = cards >= CARD_COUNT && planets >= PLANET_FILES;
    return { state: ready ? 'ready' : reg.installing ? 'saving' : 'partial', cards, planets };
  } catch { return none; }
}

/** The words for Settings › Offline. */
export function offlineWords(s: OfflineState): string {
  if (s.state === 'ready') return `Ready offline. All ${CARD_COUNT} cards, the planets’ pictures and every page are saved on this device, so the app opens without a connection. Library chapters are kept as you read them.`;
  if (s.state === 'saving') return 'Saving for offline use. On a first visit this takes a moment.';
  if (s.state === 'partial') return `Partly saved: ${s.cards} of ${CARD_COUNT} cards and ${s.planets} of ${PLANET_FILES} planet pictures. The rest are saved as you open them, or on your next visit.`;
  return 'Offline use is not available in this browser, or in a private window.';
}

/** Starts the worker. `ready` is called the first time everything is saved on a device, and once it has finished
 *  (it may wait for a quiet moment to say so) it is not called again there. */
export function registerOffline(ready?: () => void | Promise<void>): void {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
  navigator.serviceWorker.register('sw.js').catch(() => { /* offline support is optional */ });
  const first = !navigator.serviceWorker.controller;   // a later visit: the worker already sees every request
  navigator.serviceWorker.ready.then(async (reg) => {
    if (first) {
      const urls = performance.getEntriesByType('resource').map((e) => e.name).filter((u) => u.startsWith(location.origin));
      reg.active?.postMessage({ keep: urls });
    }
    if (!ready || seen()) return;
    if ((await offlineState()).state !== 'ready') return;
    await ready();
    try { localStorage.setItem(NOTED, '1'); } catch { /* storage unavailable */ }
  }).catch(() => { /* as above */ });
}

const seen = () => { try { return localStorage.getItem(NOTED) === '1'; } catch { return true; } };

/** Keeps a line of text in step with the offline state: filled now and whenever its section is opened. */
export function bindOfflineLine(line: HTMLElement) {
  const fill = () => void offlineState().then((s) => { line.textContent = offlineWords(s); line.dataset.state = s.state; });
  fill();
  line.closest('details')?.addEventListener('toggle', (e) => { if ((e.currentTarget as HTMLDetailsElement).open) fill(); });
  navigator.serviceWorker?.ready.then(fill).catch(() => { /* as above */ });
}
