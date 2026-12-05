// Offline support: the app shell is fetched fresh when online and served from cache when not;
// textures, card images and data are cached the first time they are used.
const CACHE = 'orrery-v38';

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const fonts = url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com';
  if (url.origin !== self.location.origin && !fonts) return; // place lookups and anything else go straight to the network
  const fresh = () => fetch(req).then((res) => {
    if (res.ok || res.type === 'opaque') { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
    return res;
  });
  const immutable = /\/(assets|textures|tarot|icons|data\/ephem|library\/img)\//.test(url.pathname) || fonts; // ephemeris blocks only change with a new cache name
  if (immutable) e.respondWith(caches.match(req).then((hit) => hit || fresh()));
  else e.respondWith(fresh().catch(() => caches.match(req).then((hit) => hit || caches.match('./'))));
});
