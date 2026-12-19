// Offline support. The worker in public/sw.js keeps every page and its code when it is installed; this also hands it
// what the first visit had already loaded (the Moon, the cards on show, the sky tables) before the worker was running,
// so those open offline without a second visit.
export function registerOffline(): void {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
  navigator.serviceWorker.register('sw.js').catch(() => { /* offline support is optional */ });
  if (navigator.serviceWorker.controller) return;   // a later visit: the worker already sees every request
  navigator.serviceWorker.ready.then((reg) => {
    const urls = performance.getEntriesByType('resource').map((e) => e.name).filter((u) => u.startsWith(location.origin));
    reg.active?.postMessage({ keep: urls });
  }).catch(() => { /* as above */ });
}
