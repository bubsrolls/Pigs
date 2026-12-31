// Works offline: use the newest version when online, the saved copy when not.
const CACHE = 'pigs-v1';
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'icon-180.png', 'icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE)
    .then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))
    .then(() => self.skipWaiting()));
});

// github.io sites share one cache store, so only clear this app's old caches.
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith('pigs-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const saved = await cache.match(e.request, { ignoreSearch: true });
    const fresh = fetch(e.request, { cache: 'no-cache' }).then(async r => {
      if (r.ok) await cache.put(e.request, r.clone());
      return r;
    });
    e.waitUntil(fresh.catch(() => {}));
    if (!saved) return fresh;
    // Don't make people wait on a weak signal.
    const wait = new Promise(ok => setTimeout(() => ok(saved), 2500));
    return Promise.race([fresh.then(r => r.ok ? r : saved).catch(() => saved), wait]);
  })());
});
