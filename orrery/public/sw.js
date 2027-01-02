// Offline support: the app shell is fetched fresh when online and served from cache when not;
// textures, card images and data are cached the first time they are used.
const CACHE = 'orrery-v189';

// On install, keep every page, every script and style they load (following each script's imports, so the guide and the
// other parts loaded on demand work offline too), and the Library's catalogue and covers, so either page opens offline
// even if it was never visited (chapters are kept as they are read).
// tests/offline.test.ts checks this list against the pages vite builds
const PAGES = ['./', 'deck.html', 'tarot.html', 'suit.html', 'learn.html', 'wheel.html', 'profile.html', 'hermetics.html', 'hermetics-temple.html', 'alchemy.html', 'astrology.html', 'kabbalah.html', 'tree.html', 'work.html', 'mysticism.html', 'quantum.html', 'library.html', 'quantum/black-whole.html', 'quantum/singularity.html'];
const refs = (text, re) => [...text.matchAll(re)].map((m) => m[1]);
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then(async (c) => {
    const queue = [], seen = new Set();
    for (const page of PAGES) {
      try {
        const res = await fetch(page, { cache: 'no-cache' }); if (!res.ok) continue;
        await c.put(page, res.clone());
        queue.push(...refs(await res.text(), /(?:src|href)="(?:\.{0,2}\/)?(assets\/[^"]+\.(?:js|css))"/g));
      } catch { /* precaching is a bonus: the pages still cache as they are used */ }
    }
    while (queue.length) {
      const url = queue.shift(); if (seen.has(url)) continue; seen.add(url);
      try {
        const res = await fetch(url); if (!res.ok) continue;
        await c.put(url, res.clone());
        if (url.endsWith('.js')) queue.push(...refs(await res.text(), /(?:\.\/|assets\/)([\w-]+\.(?:js|css))\b/g).map((f) => `assets/${f}`));
        // the fonts a style sheet names, so the pages keep their lettering offline (woff2 only: every browser with a
        // service worker reads it, and the older woff copies would double the download)
        if (url.endsWith('.css')) queue.push(...refs(await res.text(), /url\(["']?(?:\.?\/)?(?:assets\/)?([\w.-]+\.woff2)["']?\)/g).map((f) => `assets/${f}`));
      } catch { /* as above */ }
    }
    // all 78 cards (about 2.2 MB), the Moon on a phone, the planet globes and the planets' surfaces with Saturn's ring
    // (about 1.1 MB: the planet pages, the deck's turning planet and Astrology's balls), so a spread, the deck and the
    // pages a first visit did not open still show their pictures offline; the large HD faces and the 3D sky's extra
    // textures are kept as they are seen
    const two = (n) => String(n).padStart(2, '0');
    const cards = [...Array.from({ length: 22 }, (_, i) => `major-${two(i)}`),
      ...['wands', 'cups', 'swords', 'pentacles'].flatMap((s) => Array.from({ length: 14 }, (_, i) => `${s}-${two(i + 1)}`))];
    const planets = ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto', 'rock'];
    try { await c.addAll([...cards.map((x) => `tarot/${x}.webp`), 'textures/moon-640.jpg', 'textures/globes.webp', ...['lead', 'tin', 'iron', 'copper', 'quicksilver', 'silver', 'gold'].map((x) => `metals/${x}.webp`), ...['fire', 'water', 'air', 'earth', 'spirit', 'sulphur', 'mercury', 'salt', 'empty'].map((x) => `flasks/${x}.webp`), ...['fire', 'water', 'air', 'earth', 'aether', 'sulphur', 'mercury', 'salt', 'lead', 'tin', 'iron', 'copper', 'quicksilver', 'silver', 'gold'].map((x) => `signs/${x}.webp`), ...['bare', 'lit', 'bare-small', 'lit-small', 'lead', 'tin', 'iron', 'copper', 'quicksilver', 'silver', 'gold'].map((x) => `wheel/${x}.webp`), ...['raw', 'black', 'white', 'yellow', 'red'].flatMap((x) => [`stages/${x}.webp`, `stages/stone-${x}.webp`]), ...['calcination', 'congelation', 'fixation', 'dissolution', 'digestion', 'distillation'].map((x) => `ops/${x}.webp`)]); } catch { /* as above */ }
    try { await c.addAll([...planets.map((x) => `textures/${x}.jpg`), 'textures/saturn_ring.png']); } catch { /* as above */ }
    // the pictures on the Tarot page's doors, in the small size (the large ones are kept as they are seen)
    const doors = ['major', 'wands', 'wands-loose', 'cups', 'swords', 'swords-loose', 'pentacles'];
    // and the Path's unit drawings: each in gold line, and those the doors do not have in colour
    const figures = ['star', 'fool', 'strength', 'moon', 'wheel', 'queen', 'hanged', 'world'], lines = [...figures, 'wands', 'cups', 'swords', 'pentacles'];
    try { await c.addAll([...[...doors, ...figures].map((x) => `doors/${x}-s.webp`), ...lines.map((x) => `doors/${x}-l.webp`), ...lines.map((x) => `medals/${x}.webp`)]); } catch { /* as above */ }
    // the temple's rooms, in the small size (the large ones are kept as they are seen)
    try { await c.addAll(['gate', 'hall', 'black', 'wall'].map((x) => `temple/${x}-s.webp`)); } catch { /* as above */ }
    // the Library's books as Home shows them: each one's cover and spine
    const books = ['hall', 'bullinger', 'isis1', 'isis2', 'kjv1', 'kjv2'];
    try { await c.addAll(books.flatMap((x) => [`library/bindings/${x}-s.webp`, `library/bindings/${x}-sp.webp`])); } catch { /* as above */ }
    try {
      const res = await fetch('library/index.json'); if (!res.ok) throw 0;
      await c.put('library/index.json', res.clone());
      await c.addAll([...new Set(refs(await res.text(), /"cover":"([^"]+)"/g))]);   // addAll refuses a repeated URL (the Isis volumes share one)
    } catch { /* as above */ }
  }).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

// what a first visit loaded before this worker was running, sent by the page (src/offline.ts): kept like anything
// fetched later, so it opens offline without a second visit
self.addEventListener('message', (e) => {
  const urls = Array.isArray(e.data?.keep) ? e.data.keep : [];
  const mine = urls.filter((u) => typeof u === 'string' && new URL(u).origin === self.location.origin && !/\/sw\.js$/.test(u)).slice(0, 300);
  e.waitUntil(caches.open(CACHE).then((c) => Promise.all(mine.map((u) => c.match(u, { ignoreVary: true }).then((hit) => hit || fetch(u).then((res) => { if (res.ok) return c.put(u, res); }).catch(() => {}))))));
});

// a tapped alert opens what it is about: the open app is brought forward and told where to go, or the app is opened there
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const url = e.notification.data?.url, hash = typeof url === 'string' && url.startsWith('#p=') ? url : '';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
    const app = list.find((c) => pageFor(new URL(c.url).pathname) === './');
    if (app) { if (hash) app.postMessage({ open: hash }); return app.focus(); }
    return self.clients.openWindow(new URL('./' + hash, self.registration.scope).href);
  }));
});

// the cached page a navigation falls back to offline: the page of that name, else the orrery
const pageFor = (path) => PAGES.find((p) => p !== './' && path.endsWith('/' + p)) || './';

// ignoreVary: a server may send Vary: Origin, and a module script is requested with an Origin header the copy cached on
// install was not, so a strict match would miss it offline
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
  const immutable = /\/(assets|textures|temple|tarot|doors|medals|metals|flasks|stages|wheel|signs|ops|icons|data\/ephem|library\/img)\//.test(url.pathname) || fonts; // ephemeris blocks only change with a new cache name
  if (immutable) e.respondWith(caches.match(req, { ignoreVary: true }).then((hit) => hit || fresh()).catch(() => {
    // a moving picture not yet seen: offline, the still one kept at install stands in for it
    if (url.pathname.endsWith('-live.webp')) return caches.match(url.href.replace('-live.webp', '.webp'), { ignoreVary: true }).then((hit) => hit || Response.error());
    return Response.error();
  }));
  // offline: a cached copy, else for a page the cached copy of that page (the orrery's for anything unknown); never
  // an HTML page in place of a missing data file, which would be read as broken data
  else e.respondWith(fresh().catch(() => caches.match(req, { ignoreSearch: req.mode === 'navigate', ignoreVary: true }).then((hit) => hit
    || (req.mode === 'navigate' ? caches.match(pageFor(url.pathname), { ignoreVary: true }) : Response.error()))));
});
